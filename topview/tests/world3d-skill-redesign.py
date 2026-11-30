"""Exercise priority skill casts on the existing Yeonmok collision and browser runtime."""
import argparse
import json
import os
from pathlib import Path
from playwright.sync_api import TimeoutError as PlaywrightTimeout, sync_playwright
from native_entry import enter_chapter
from world3d_review import ready

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--base', required=True)
parser.add_argument('--out', type=Path, required=True)
parser.add_argument('--waves', action='store_true')
parser.add_argument('--expansion', action='store_true')
parser.add_argument('--equipment', action='store_true')
parser.add_argument('--input', choices=['keyboard','touch'])
parser.add_argument('--xy', action='store_true')
parser.add_argument('--capture', action='store_true')
parser.add_argument('--skill-q', action='store_true')
parser.add_argument('--q-evidence', action='store_true')
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=[
        '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    ])
    video = {'record_video_dir': args.out / 'video'} if args.capture else {}
    touch = args.input == 'touch'
    viewport = {'width': 412, 'height': 820} if touch else {'width': 1180, 'height': 760}
    context = browser.new_context(viewport=viewport, is_mobile=touch, has_touch=touch, **video)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(args.base, wait_until='domcontentloaded')
    enter_chapter(page, mobile=touch)
    ready(page)
    if args.xy:
        result = page.evaluate('''()=>{
            const {engine:live}=HonroApp,C=HONRO_CORE,cases={};
            for(const id of ['A09','M11','M12','S05']){
                const b=structuredClone(live.b),u=b.units.find(u=>u.side===0);
                const s=C.SKILLS[id],e=new live.constructor(b);e.grounded=()=>true;
                Object.assign(u,{cls:s.cls,loadout:[id],ranks:{[id]:1},focus:10000,maxFocus:10000,
                    cooldowns:{},acted:false,airborne:false});
                Object.assign(b,{active:u.id,side:0,phase:'aim',mode:'practice',projectiles:[]});
                const fired=e.fire(id,0,.38),p=b.projectiles[0];
                const states={A09:()=>s.name==='전로시'&&p?.mode==='turnArrow'&&!p.worldArc,
                    M11:()=>p?.reflectionVersion===1&&!p.worldSkill,
                    M12:()=>s.name==='삼재파'&&p?.mode==='waveTriangle'&&!p.worldSkill,
                    S05:()=>u.meleeAction?.skill===id&&!u.meleeAction.worldSpin};
                cases[id]={pass:!!fired&&!e.usesWorldCombat&&states[id](),mode:p?.mode||s.mode,name:s.name,
                    error:'Legacy cast or presentation did not match the XY mode'};
            }
            return {cases};
        }''')
    else:
        page.wait_for_function('HonroApp.scene?.world3d && HonroApp.scene.worldStats.frame > 0')
        page.evaluate('([waves,capture,expansion,equipment])=>{window.worldSkillIncludeWaves=waves;window.worldSkillCapture=capture;window.worldSkillExpansion=expansion;window.worldSkillEquipment=equipment;}',
                      [args.waves,args.capture or bool(args.input),args.expansion,args.equipment])
        page.evaluate('(enabled)=>window.worldSkillQ=enabled', args.skill_q or args.q_evidence)
        result = page.evaluate(Path(__file__).with_name('world3d-skill-redesign.js').read_text(encoding='utf-8'))
    (args.out / 'priority.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    if args.input:
        page.evaluate("window.stageSkillEvidence('A09')")
        page.wait_for_function('HonroApp.canInput()')
        button = page.locator('#fire')
        button.wait_for()
        if touch:
            rect = button.bounding_box()
            input_session = context.new_cdp_session(page)
            input_session.send('Input.dispatchTouchEvent', {'type':'touchStart',
                'touchPoints':[{'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2}]})
        else:
            page.locator('#battlecanvas').focus()
            page.keyboard.down('Space')
        page.wait_for_function('HonroApp.spatialCharge?.power > .2')
        page.screenshot(path=args.out / ('A09-'+args.input+'-charge.png'))
        if touch:
            input_session.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
        else:
            page.keyboard.up('Space')
        page.wait_for_function('HonroApp.engine.b.projectiles.some(p=>p.skill==="A09"&&p.worldArc)')
        result['input'] = page.evaluate('''()=>({
            shot:HonroApp.engine.b.shot, plannedTurn:!!HonroApp.scene.plannedTurn,
            revision:HonroApp.engine.b.tvElevationRevision ?? null
        })''')
        assert not result['input']['plannedTurn']
        page.screenshot(path=args.out / ('A09-'+args.input+'-release.png'))
        page.evaluate("window.stageSkillEvidence('A09')")
        page.wait_for_function('HonroApp.canInput() && HonroApp.scene.xyzPreview?.power > .1')
        quick = page.evaluate('''()=>{
            const app=HonroApp,engine=app.engine,id=engine.active.id;
            const started=app.beginCharge();app.releaseCharge();
            return {started,guide:app.scene.xyzPreview?.power,shot:engine.b.lastShots[id]?.power,
                arc:!!engine.b.projectiles[0]?.worldArc,plannedTurn:!!app.scene.plannedTurn};
        }''')
        assert quick=={'started':True,'guide':0,'shot':0,'arc':True,'plannedTurn':False},quick
        result['input']['beforeFirstFrame']=quick
    if args.capture:
        clips = []
        for id in ('A09', 'M11', 'M12', 'S05'):
            staged = page.evaluate('id=>window.stageSkillEvidence(id)', id)
            page.wait_for_function('HonroApp.scene.pred !== null')
            page.screenshot(path=args.out / (id+'-aim.png'))
            start = page.evaluate('performance.now()')
            fired = page.evaluate('([id,angle,power])=>HonroApp.engine.fire(id,angle,power)',[id,staged['angle'],staged['power']])
            assert fired, id
            if id == 'A09':
                page.wait_for_function('HonroApp.engine.b.projectiles.some(p=>p.worldArc&&p.age>.34)')
            else:
                page.wait_for_function('window.attackShapeReceipt')
            page.screenshot(path=args.out / (id+'-cast.png'))
            page.wait_for_timeout(450)
            clips.append({'skill':id,'startMs':start,'endMs':page.evaluate('performance.now()')})
        result['capture'] = clips
        context.close()
        result['video'] = str(page.video.path())
    if args.q_evidence:
        evidence = {}
        clips = [('M11-weak','aim'),('M11-weak','cast'),('M11-strong','aim'),('M11-strong','cast'),
                 ('M12','partial'),('M12','cast'),('M12','rotated'),('A09','arc'),('A09','cast'),
                 ('S05','cast'),('O16','cast'),('S04-high','cast'),('S04-low','cast'),
                 ('S10','aim'),('S10','cast'),('M03','cast'),('M14','cast')]
        for skill, phase in clips:
            receipt = page.evaluate('([skill,phase])=>stageSkillQFrame(skill,phase==="rotated"?"cast":phase,phase==="rotated")',
                                    [skill,phase])
            if receipt:
                path = f'{skill}-{phase}.jpg'
                page.screenshot(path=args.out / path, type='jpeg', quality=85)
                evidence[path] = receipt
        result['evidence'] = evidence
        if page.evaluate('typeof window.stageTetraSave === "function"'):
            expected = page.evaluate('stageTetraSave()')
            page.reload(wait_until='domcontentloaded')
            page.wait_for_selector('.honro-title [data-action=continue]')
            page.evaluate("""()=>{
              const a=HonroApp,m=a.mount;
              a.mount=function(...args){
                const ok=m.apply(this,args),e=this.engine,b=e.b,p=b.projectiles[0];
                window.tetraResume={active:b.active,shot:b.shot,cost:b.cast?.cost,paid:e.active.focus,id:p?.id,
                  landed:p?.worldSkill?.children.filter(c=>c.landed).length,receipts:[],damage:[]};
                const emit=e.onEvent;
                e.onEvent=ev=>{
                  if(ev.name==='worldSkillShape'&&ev.text)tetraResume.receipts.push(JSON.parse(ev.text));
                  return emit(ev);
                };
                const hurt=e.hurt.bind(e);
                e.hurt=(u,amount,...args)=>{tetraResume.damage.push({id:u.id,amount});return hurt(u,amount,...args);};
                return ok;
              };
            }""")
            page.locator('.honro-title [data-action=continue]').first.click()
            try:
                page.wait_for_function('window.tetraResume?.receipts.length>=1', timeout=16000)
            except PlaywrightTimeout:
                details = page.evaluate('''()=>{const a=HonroApp,b=a.engine?.b;return {
                  receipt:window.tetraResume||null, screen:a.screen, phase:b?.phase, stage:b?.honroStage,
                  projectiles:b?.projectiles.map(p=>({id:p.id,skill:p.skill,age:p.age})),
                  profileStage:a.profile.honroBattle?.honroStage, dialogue:!!a.dialogue,
                  order:b?.honroState?.phase, done:a.done, notices:document.querySelector('#notice')?.textContent
                };}''')
                (args.out / 'reload-diagnostic.json').write_text(json.dumps(details,ensure_ascii=False,indent=2),encoding='utf-8')
                raise AssertionError((details,errors))
            actual = page.evaluate('tetraResume')
            for key in ('active','shot','cost','paid','id','landed'):
                assert actual[key] == expected[key], (actual,expected)
            assert len(actual['receipts']) == 1 and actual['receipts'][0]['vertices'] == expected['vertices'], actual
            assert actual['damage'][:2] == [{'id':'preview0','amount':100},{'id':'preview1','amount':45}], actual
            result['reload'] = {'expected':expected,'actual':actual}
    result['browserErrors'] = errors
    (args.out / 'priority.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    failed = {name: case['error'] for name, case in result['cases'].items() if not case['pass']}
    print(json.dumps({'failed': failed, 'passed': len(result['cases'])-len(failed), 'errors': errors}, ensure_ascii=False))
    if failed or errors:
        raise SystemExit(1)
