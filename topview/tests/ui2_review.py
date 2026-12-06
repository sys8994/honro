"""Inspect the compact HUD, Act 1 rest scene, and original skill-preview error."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

from native_entry import enter_capture

VIEWS = {'portrait': (390, 844), 'short': (667, 333), 'narrow': (333, 592)}


def watch(page):
    events = {'consoleErrors': [], 'pageErrors': []}

    def console(message):
        if message.type == 'error' and message.text not in events['consoleErrors']:
            events['consoleErrors'].append(message.text)

    page.on('console', console)
    page.on('pageerror', lambda error: events['pageErrors'].append(str(error)))
    return events


def record_health(page, events):
    events.update(page.evaluate("""()=>({
      lastError:HonroApp.lastError??null,crashShown:HonroApp.crashShown??false,
      crashNotice:!document.querySelector('#notice')?.hidden&&document.querySelector('#notice').textContent.includes('오류 기록')
    })"""))
    assert not any(events.values()), events


def hanja_labels(page, selector):
    return page.evaluate("""selector=>[...document.querySelectorAll(selector)].flatMap(node=>
      [node.innerText||'',node.getAttribute('aria-label')||''].filter(s=>/\\p{Script=Han}/u.test(s))
    )""", selector)


def layout(page, args, name):
    width, height = VIEWS[name]
    events = watch(page)
    page.goto(args.base, wait_until='domcontentloaded')
    enter_capture(page)
    page.wait_for_function('HonroApp.canInput() && HonroApp.scene.worldStats.frame>1')
    # Hold the same four actors and four skills across generations without changing campaign data.
    page.evaluate("""()=>{
      const a=HonroApp,e=a.engine,u=e.active;
      u.loadout=['A01','A02','A03','A04'];
      for(const [i,cls] of ['mage','knight','occultist'].entries())e.b.units.push(
        HONRO_CORE.makeUnit(cls,0,u.x+(i+1)*20,u.y,{
          id:'ui-test-'+cls,acted:i===1,dead:i===2,hp:i===2?0:190,maxHp:390
        }));
      a.updateHUD(true);
    }""")
    page.wait_for_function("""()=>{
      const slots=[...document.querySelectorAll('#combat-skills button[data-skill]')];
      return slots.length===4 && slots.every(slot=>[...slot.querySelectorAll('img')].every(img=>img.complete&&img.naturalWidth>0));
    }""")
    metrics = page.evaluate("""()=>{
      const deck=document.querySelector('#battle-bottom'),hint=deck.querySelector('.ui1-hint');
      const clicks=[...deck.querySelectorAll('#hero-switches button,#combat-skills button,#fire,#move-lock,#joystick,[data-action=defend],.status-trigger')];
      const rect=n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};};
      const heightWithHint=deck.offsetHeight;
      const hide=hint.hidden;hint.hidden=true;
      const heightWithoutHint=deck.offsetHeight;hint.hidden=hide;
      return {deck:rect(deck),canvas:rect(document.querySelector('#battlecanvas')),
        party:deck.querySelector('#hero-switches').children.length,slots:deck.querySelector('#combat-skills').children.length,
        heightWithHint,heightWithoutHint,actorPortraits:deck.querySelectorAll('.ui1-portrait').length,
        vitals:[...deck.querySelectorAll('[data-vital]')].map(n=>{
          const bar=rect(n.querySelector('.meter')),values=[...n.querySelectorAll('label>span')].map(rect);
          return {id:n.dataset.vital,width:bar.width,unclipped:values.every(v=>v.x>=bar.x&&v.x+v.width<=bar.x+bar.width)};
        }),
        controls:clicks.map(n=>{
          const box=rect(n),hit=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);
          return {id:n.id||n.getAttribute('aria-label')||n.dataset.action,...box,reachable:n.disabled||n.contains(hit)};
        })};
    }""")
    assert metrics['party'] == metrics['slots'] == 4, metrics
    assert metrics['actorPortraits'] == 0 and metrics['heightWithHint'] == metrics['heightWithoutHint'], metrics
    assert metrics['deck']['height'] <= (100 if name == 'short' else 116), metrics
    assert metrics['canvas']['width'] == width and metrics['canvas']['height'] == height, metrics
    assert all(v['unclipped'] for v in metrics['vitals']), metrics['vitals']
    for b in metrics['controls']:
        assert min(b['width'], b['height']) >= 43.8, b
        assert b['x'] >= 0 and b['x']+b['width'] <= width+.5 and b['y']+b['height'] <= height+.5, b
        assert b['reachable'], b
    assert not hanja_labels(page, '.battle-head,[data-ui-phase] .player-chip')
    page.screenshot(path=args.out/f'{name}-battle.jpg', quality=86)
    record_health(page, events)
    return {'viewport':[width,height], **metrics, **events}


def flow(page, args, touch):
    events = watch(page)
    shots = []

    def press(selector):
        item = page.locator(selector).first
        (item.tap if touch else item.click)()

    def screen(label):
        page.screenshot(path=args.out/f'{args.view}-{label}.jpg',quality=86)
        shots.append(label)
        print(args.view,label,flush=True)

    def settle():
        for _ in range(26):
            if not page.evaluate('!!HonroApp.dialogue'):
                return
            control = page.locator('[data-action=dialogue-next]:visible:enabled')
            if control.count():
                press('[data-action=dialogue-next]:visible:enabled')
            else:
                page.wait_for_timeout(180)
        raise AssertionError('Rest dialogue did not finish')

    page.goto(args.base, wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroApp && typeof HonroScene.prototype.terrainSkirt==="function"')
    press('.title-actions [data-action=rest]')
    opening = page.locator('#campaign-opening button[aria-label*="건너뛰기"]')
    opening.wait_for()
    box=opening.bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    if touch:
        cdp=page.context.new_cdp_session(page)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    else:
        page.mouse.move(x,y);page.mouse.down()
    page.wait_for_selector('.rest-screen')
    if touch:
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:
        page.mouse.up()
    page.wait_for_selector('.ui2-rest-view[data-ready=true]')
    settle()
    assert not page.locator('#modal.open').count()
    assert not page.locator('.rest-world,#battle-bottom').count()
    assert page.evaluate('!!document.querySelector(".ui2-rest-canvas").getContext("webgl2") && HonroApp.engine===null')
    assert not hanja_labels(page, '.rest-location,.rest-actions,.ui1-act-title')
    screen('rest')

    press('.ui2-rest .rest-person[data-action=rest-talk]')
    page.wait_for_function("HonroApp.dialogue?.restClass==='archer'")
    assert not hanja_labels(page, '.story-speaker-name,.story-actions,.narration-actions')
    screen('talk')
    settle()
    # The camp sheet reveals the same live 3D canvas, including after a native re-render.
    page.evaluate('window.reviewRestCanvas=document.querySelector(".ui2-rest-canvas")')
    press('.ui2-rest .rest-fire')
    page.wait_for_selector('.ui2-camp-layer')
    assert page.evaluate('window.reviewRestCanvas===document.querySelector(".ui2-camp-layer .ui2-rest-canvas")')
    screen('camp')
    press('.camp-view-tabs button:has-text("장비")')
    press('[data-action=equipment-slot]')
    press('.equipment-bag-item')
    page.wait_for_selector('[data-equipment-detail]')
    assert not hanja_labels(page, '.equipment-panel')
    assert page.evaluate("""()=>{
      const item=Object.values(HONRO_CORE.EQUIPMENT_MAP).find(entry=>entry.effectCategory==='unique');
      return HonroEquipmentUI.card(item.itemId,false).includes('>✦</span>');
    }""")
    screen('equipment')
    press('[data-action=equipment-detail-close]')
    press('.equipment-bag-item')
    press('[data-action=equipment-equip]')
    page.wait_for_function('!!HonroApp.profile.equipment.equippedByClass.archer.personal')
    press('.equipment-bag-item')
    press('[data-action=equipment-remove]')
    page.wait_for_function('!HonroApp.profile.equipment.equippedByClass.archer.personal')
    record_health(page, events)

    press('.camp-view-tabs button:has-text("기예")')
    press('.equipped-panel [data-action=slot]')
    page.wait_for_function('HonroApp.preview?.spatial && HonroApp.preview.fired && !!HonroApp.preview.stats')
    screen('skill')
    page.keyboard.press('Escape')
    page.wait_for_selector('#modal.open', state='detached')
    record_health(page, events)

    # Exercise the real planar preview path that raised the original terrainSkirt exception.
    page.evaluate("""()=>{
      const api=HonroSkillPreview,setup=api.setup;
      api.setup=function(...args){
        const product=HonroTopview,world=product.world3d;
        product.world3d=false;
        try{return setup.apply(this,args);}
        finally{product.world3d=world;api.setup=setup;}
      };
    }""")
    press('.equipped-panel [data-action=slot]')
    page.wait_for_function('HonroApp.preview?.scene?.skillPreview && HonroApp.preview.fired && HonroApp.preview.age>1.1')
    screen('legacy-preview')
    page.keyboard.press('Escape')
    page.wait_for_selector('#modal.open', state='detached')
    record_health(page, events)

    press('.camp-screen .top [data-action=rest]')
    page.wait_for_selector('.ui2-rest-view[data-ready=true]')
    settle()
    press('.rest-screen-controls [data-action=settings]')
    page.wait_for_selector('#modal.open .menu-fixed')
    assert not hanja_labels(page, '#modal .menu-fixed,#modal button')
    screen('settings')
    page.keyboard.press('Escape')
    page.wait_for_selector('#modal.open',state='detached')
    press('[data-action=journey-book]')
    page.wait_for_selector('.journey-screen')
    assert not hanja_labels(page, '.journey-acts,.journey-detail')
    screen('journey')
    press('.journey-screen [data-action=rest]')
    page.wait_for_selector('.ui2-rest-view[data-ready=true]')
    settle()
    page.wait_for_function('performance.now()>=(HonroApp.journeyInputAfter||0)')
    press('.rest-actions [data-action=journey-enter]')
    page.wait_for_function('HonroApp.engine?.usesWorldCombat && HonroApp.scene?.worldStats.frame>0')
    settle()
    assert not page.locator('.ui2-rest-canvas').count()
    # A terminal fixture exercises the real result view without a chapter clear.
    page.evaluate("""()=>{const a=HonroApp;a.engine.b.phase='lost';a.engine.b.winnerReason='동행을 지키지 못했다.';a.outcome(true);}""")
    page.wait_for_selector('#modal.open .result')
    assert not hanja_labels(page, '#modal .result')
    assert page.locator('.result-title').evaluate('''node=>{
      const style=getComputedStyle(node);
      return node.clientHeight <= parseFloat(style.lineHeight)+1;
    }''')
    screen('result')
    record_health(page, events)
    return {'screens':shots, **events}


def preview_modes(page, args):
    events = watch(page)
    page.goto(args.base, wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroApp && HonroTopview.world3d')
    checked = {}
    passive_ids = page.evaluate('Object.keys(HonroSkillPreview.passiveScenarios)')
    for id in ['A01', 'M02', 'S03', 'O06', *passive_ids]:
        # Use the game's detail view. A fresh profile has locked passives.
        page.evaluate('id=>HonroApp.talent(id)', id)
        page.wait_for_function('''id=>{
          const p=HonroApp.preview;
          return p?.id===id&&p.spatial&&p.fired&&p.stats?.actors>0&&p.stats.sceneTriangles>100;
        }''', arg=id)
        checked[id] = page.evaluate('''()=>{
          const p=HonroApp.preview;
          return {mode:p.passive?'comparison':'xyz',actors:p.stats.actors,triangles:p.stats.sceneTriangles,
            native:!!p.e?.worldBodies,control:p.passive?!!p.control?.e?.worldBodies:null,
            headless:p.passive?!(p.scene||p.control?.scene):null};
        }''')
        assert checked[id]['native'], checked[id]
        if checked[id]['mode'] == 'comparison':
            assert checked[id]['headless'] and checked[id]['control'], checked[id]
            assert page.locator('.preview-observation').inner_text() != ''
        if id in ['AP01', 'SP03', 'OP01']:
            page.wait_for_function('''id=>{
              const p=HonroApp.preview,metrics=p?.metrics;
              return p?.id===id&&metrics&&(id==='AP01'?metrics.followups.size>0:id==='SP03'?metrics.jump>0:metrics.traps>0);
            }''', arg=id)
        if id in ['A01', 'AP01', 'SP03', 'OP01']:
            page.screenshot(path=args.out/f'preview-{id}.jpg',quality=86)
        page.keyboard.press('Escape')
        page.wait_for_selector('#modal.open', state='detached')
        record_health(page, events)
    return {'previews':checked, **events}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',required=True)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--view',choices=(*VIEWS,'desktop'),default='portrait')
    modes=parser.add_mutually_exclusive_group()
    modes.add_argument('--layout',action='store_true')
    modes.add_argument('--previews',action='store_true')
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    touch=args.view!='desktop'
    width,height=VIEWS.get(args.view,(1140,720))
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
             args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        context=browser.new_context(viewport={'width':width,'height':height}, has_touch=touch, is_mobile=touch,
                                    reduced_motion='reduce',device_scale_factor=1)
        page=context.new_page()
        page.set_default_timeout(65000)
        try:
            if args.layout:
                result=layout(page,args,args.view)
            elif args.previews:
                result=preview_modes(page,args)
            else:
                result=flow(page,args,touch)
        except Exception:
            page.screenshot(path=args.out/f'{args.view}-failed.jpg',quality=82)
            print(page.evaluate("()=>({screen:HonroApp?.screen,modal:HonroApp?.modalKind,lastError:HonroApp?.lastError,crash:HonroApp?.crashShown})"),flush=True)
            raise
        finally:
            browser.close()
    mode='layout' if args.layout else 'previews' if args.previews else 'flow'
    (args.out/f'{args.view}-{mode}.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(result,ensure_ascii=False),flush=True)


if __name__=='__main__':
    main()
