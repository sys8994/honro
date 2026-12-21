"""Real F input must match the defend button and respect combat/UI input gates."""
import json
from pathlib import Path
import sys,subprocess
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"topview/tests"))
from playwright.sync_api import sync_playwright
from browser_support import ROOT, browser_path, serve_game
from ui3a_review import press,hold_departure_skip,settle_rest
import runpy
editor_helpers=runpy.run_path(str(ROOT/"topview/tests/cte17-browser.py"))

OUT = ROOT / '_local/reports/defend-shortcut'
OUT.mkdir(parents=True, exist_ok=True)
checks, errors = [], []

def check(name, ok, detail=None):
    assert ok, (name, detail)
    checks.append({'name':name, 'detail':detail})
    print('PASS', name, flush=True)

# Freeze only the test clock. Restore the same native engine, actor objects and
# HPX bodies between comparisons; all button/keyboard gates and defend are real.
SETUP = r'''()=>{const a=HonroApp,e=a.engine,b=e.b,seed=window.defendSeed;
 a.frame=()=>{};a.profile.settings.music=false;a.profile.settings.sound=false;a.updateAudio();
 if(a.dialogue)HonroStory.finish(a,false);
 const restored=structuredClone(seed.battle);
 for(const key of Object.keys(b))delete b[key];Object.assign(b,restored);
 b.units=seed.units.map((u,i)=>{for(const key of Object.keys(u))delete u[key];return Object.assign(u,restored.units[i]);});
 for(const u of b.units)e.worldBodies.place(u,seed.feet[u.id],true);
 a.dialogue=null;a.turnNotice=null;a.done=false;a.close();a.cancelInput();
 e.worldAttackPlan=null;e.enemyPlanning.clear();
 const u=e.active;u.hp=Math.floor(u.maxHp*.5);u.focus=0;u.shield=0;window.defendUnit=u.id;
 const cv=document.querySelector('#battlecanvas');cv.tabIndex=0;cv.focus();a.scene.syncAim3d();a.updateHUD(true);
 a.renderBattleFrame(e,0,0,false);return a.canInput();}'''
STATE = '''()=>{const a=HonroApp,e=a.engine,b=e.b,u=e.unit(window.defendUnit);return {hp:u.hp,focus:u.focus,shield:u.shield,
 shieldUntil:u.shieldUntil,acted:u.acted,phase:b.phase,side:b.side,active:b.active,round:b.round,shot:b.shot,projectiles:b.projectiles.length};}'''

with serve_game() as host, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=browser_path(),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for shell in (['CTE Playtest'] if '--editor-only' in sys.argv else ['Game','CTE Playtest']):
        owner = browser.new_page(has_touch=True,viewport={'width':1440,'height':900})
        owner.on('pageerror', lambda e: errors.append(str(e)))
        owner.on('response',lambda response:errors.append(str(response.status)+' '+response.url) if response.status>=400 else None)
        if shell=='CTE Playtest':
            ed=editor_helpers['Editor'](owner,host)
            # A flat two-actor field isolates the input contract from the lab's
            # unrelated falling/flying targets. Import and F5 compilation are real.
            source=OUT/'controls.hmap.json'
            subprocess.run(['node','--input-type=module','-e',
              "import {createMap} from './topview/editor/terrain-edit.mjs';import fs from 'node:fs';"
              "const m=createMap({id:'controls',width:20,height:20,cellMeters:1.6});"
              "m.entities=[{id:'player',kind:'unit',asset:'seolo',team:'player',surfaceId:m.terrain.surfaceId,radius:21/112.5,x:8,y:12},"
              "{id:'enemy',kind:'unit',asset:'hound',team:'enemy',surfaceId:m.terrain.surfaceId,radius:32/112.5,x:12,y:12}];"
              "fs.writeFileSync(process.argv[1],JSON.stringify(m));",str(source)],cwd=ROOT,check=True)
            ed.import_map(source)
            try:
                _,page=editor_helpers['open_battle'](ed)
            except Exception:
                print(json.dumps({'editor':owner.locator('body').inner_text()[-1800:],'frames':[{ 'url':f.url,'text':f.locator('body').inner_text()[-1000:]} for f in owner.frames],'errors':errors},ensure_ascii=False),flush=True)
                raise
        else:
            page=owner
            page.goto(host+'/',wait_until='domcontentloaded',timeout=90000)
            page.wait_for_function("window.HonroApp?.screen==='title'",timeout=90000)
            if '--field-only' in sys.argv:
                # Isolate battle input on software WebGL, where the camp's
                # animated controls may exceed the Playwright stability timeout.
                page.evaluate('async()=>{await HonroCampaignLoader.ensureStage(1);HonroApp.launch(1)}')
            else:
                press(page,'.title-actions [data-action=rest]')
                for _ in range(70):
                    if page.evaluate("HonroApp.screen==='rest'"):break
                    page.keyboard.press('Space');page.wait_for_timeout(350)
                settle_rest(page)
                press(page,'.rest-world-object[data-rest-object=departure] [data-action=journey-enter]')
                hold_departure_skip(page)
            page.wait_for_function('HonroApp.scene?.worldStats?.frame>=2',timeout=90000)
            if '--field-only' in sys.argv:
                page.wait_for_function('''()=>{const a=HonroApp;
                  if(a.dialogue){HonroStoryStaging.skipMotion?.(a);HonroStory.finish(a,false)}
                  return a.canInput()&&!HonroStory.turnPaused(a)}''',timeout=90000)
            for _ in range(18):
                if not page.evaluate('!!HonroApp.dialogue'):break
                press(page,'[data-action=dialogue-next]:visible:enabled,.ui1-cinematic-actions button:visible:enabled')
            page.wait_for_function('HonroApp.canInput()',timeout=90000)
        # Wait for the entry camera to release aim before freezing its clock.
        page.wait_for_function('HonroApp.canInput()&&!HonroApp.scene.priorityCamera',timeout=90000)
        page.evaluate('''()=>{const a=HonroApp,e=a.engine;a.frame=()=>{};
          window.defendSeed={battle:structuredClone(e.b),units:e.b.units.slice(),feet:Object.fromEntries(e.b.units.map(u=>[u.id,e.actorWorld(u)]))};}''')

        def reset():
            assert page.evaluate(SETUP), shell+' setup must allow a real action'

        def shortcuts():
            return page.evaluate("""()=>{const a=HonroApp;a.scene.syncAim3d();a.updateHUD();
                return a.ui1.hud.keys.inert?{}:Object.fromEntries([...a.ui1.hud.keys.children].map(n=>[n.firstChild.textContent,n.lastChild.textContent]))}""")

        reset()
        initial = page.evaluate(STATE)
        # A hybrid device can use the original touch actions, then return
        # to a keyboard and mouse with the same actor and battle.
        page.dispatch_event('#battle-bottom','pointerdown',{'pointerType':'touch'})
        defend = page.locator('[data-action="defend"]')
        check(shell+': button advertises the shortcut',defend.get_attribute('aria-keyshortcuts')=='F')
        defend.tap()
        button = page.evaluate(STATE)
        page.dispatch_event('#battle-bottom','pointerdown',{'pointerType':'mouse'})
        check(shell+': desktop releases virtual controls',not page.locator('#joystick,#fire,[data-action=defend]').count())
        check(shell+': button grants defense and recovery',button['shield']>0 and button['hp']>initial['hp'] and button['focus']>initial['focus'])
        reset()
        owner.keyboard.press('f')
        check(shell+': F has the same combat outcome as clicking defend',page.evaluate(STATE)==button,page.evaluate(STATE))
        page.evaluate('HonroApp.renderBattleFrame(HonroApp.engine,0,0,false)')
        page.locator('#battlecanvas').screenshot(path=str(OUT/(shell.replace(' ','-')+'-defend.png')))
        ended = page.evaluate('''()=>{const e=HonroApp.engine;for(let i=0;i<120&&e.b.phase==='review';i++)e.tick(e.simulationStep);
          return{acted:e.unit(window.defendUnit).acted,phase:e.b.phase,canInput:HonroApp.canInput()};}''')
        check(shell+': the normal review advances and ends this character action',ended['acted'] and ended['phase']!='review',ended)

        reset()
        owner.keyboard.down('f')
        reset()  # Keep the physical key held while the next eligible action appears.
        before = page.evaluate(STATE)
        owner.keyboard.down('f')
        check(shell+': holding F cannot defend again on an eligible action',page.evaluate(STATE)==before)
        owner.keyboard.up('f')

        for target in ['input','textarea','select','contenteditable']:
            reset()
            page.evaluate('''kind=>{const el=document.createElement(kind==='contenteditable'?'div':kind);el.id='key-input-test';
              if(kind==='contenteditable')el.contentEditable='true';if(kind==='select')el.innerHTML='<option>test</option>';
              document.body.append(el);el.focus();}''',target)
            before=page.evaluate(STATE)
            owner.keyboard.press('f')
            check(shell+': F in '+target+' does not spend an action',page.evaluate(STATE)==before)
            page.evaluate('document.querySelector("#key-input-test").remove()')

        for key in ['Control+f','Alt+f','Meta+f']:
            reset()
            before=page.evaluate(STATE)
            owner.keyboard.press(key)
            check(shell+': '+key+' is not a defend command',page.evaluate(STATE)==before)

        reset()
        camera={'휠':'확대·축소','Ctrl+드래그':'회전','Esc':'일시정지'}
        move={**camera,'WASD / 방향키':'이동','드래그':'화면 이동'}
        ready={**move,'Space':'도약','Z':'조준','R':'수색','F':'수비'}
        check(shell+': movement actions',shortcuts()==ready,shortcuts())
        owner.keyboard.press('z')
        aim={**ready,'WASD / 방향키':'조준','드래그':'조준','Space':'충전','Z':'조준 해제','우클릭':'1인칭','Q':'집중 태세'}
        check(shell+': artillery includes search and stance',shortcuts()==aim,shortcuts())
        owner.keyboard.press('q')
        check(shell+': stance can be released',shortcuts().get('Q')=='태세 해제')
        owner.keyboard.press('q')
        page.evaluate('HonroApp.engine.active.moveLeft=0')
        owner.keyboard.press('z')
        check(shell+': exhausted movement hides walking and jump',
              shortcuts()=={**camera,'드래그':'화면 이동','Z':'조준','R':'수색','F':'수비'},shortcuts())
        owner.keyboard.press('z')
        owner.keyboard.down('Space')
        page.evaluate('HonroApp.engine.active.bound=1')
        owner.keyboard.press('r')
        check(shell+': unavailable search stays out of the HUD',
              'R' not in shortcuts() and page.evaluate('HonroApp.charging&&!HonroApp.engine.active.search'))
        owner.keyboard.press('Escape')
        owner.keyboard.up('Space')
        page.evaluate('HonroApp.engine.active.bound=0')
        owner.keyboard.press('r')
        check(shell+': search gives up firing and defense',
              page.evaluate('!!HonroApp.engine.active.search') and shortcuts()=={**camera,'WASD / 방향키':'이동','Space':'도약','F':'차례 마치기'},shortcuts())

        reset()
        owner.keyboard.press('z')
        owner.keyboard.down('Space')
        check(shell+': charge fixture uses actual Space input',page.evaluate('HonroApp.charging'))
        check(shell+': charge still permits cancellation, search and defense',
              shortcuts()=={**ready,'WASD / 방향키':'조준','드래그':'조준','Space':'놓아 발사','Z':'조준 해제','Esc':'취소'},shortcuts())
        owner.keyboard.press('f')
        owner.keyboard.up('Space')
        charge=page.evaluate('({charging:HonroApp.charging,keys:HonroApp.keys.size,state:('+STATE+')()})')
        check(shell+': F cancels charge without a late shot on Space release',not charge['charging'] and charge['keys']==0 and charge['state']['projectiles']==0 and charge['state']['shield']>0,charge)

        for block in ['modal','dialogue','enemy']:
            reset()
            page.evaluate('''kind=>{const a=HonroApp;if(kind==='modal')a.pause();
              else if(kind==='dialogue')HonroStory.start(a,[['설오','잠시 기다리자.']],{title:'단축키 확인'});
              else{a.engine.b.phase='enemy';a.engine.b.side=1;}}''',block)
            before=page.evaluate(STATE)
            owner.keyboard.press('f')
            check(shell+': '+block+' blocks defense',page.evaluate(STATE)==before)
            check(shell+': '+block+' has no defense hint','F' not in shortcuts())
            check(shell+': '+block+' has no active skill key',
                  not page.locator('#combat-skills .key:visible').count())

        reset()
        page.evaluate('HonroApp.engine.active.retreat=true')
        before=page.evaluate(STATE)
        owner.keyboard.press('f')
        retreat=page.evaluate(STATE)
        check(shell+': retreat ends without granting defense or recovery',retreat['acted'] and all(retreat[k]==before[k] for k in ['hp','focus','shield']),retreat)
        owner.close()
    browser.close()

check('No browser errors',not errors,errors)
(OUT/'report.json').write_text(json.dumps({'checks':checks,'errors':errors},ensure_ascii=False,indent=2),encoding='utf-8')
print('DEFEND SHORTCUT PASS',len(checks))
