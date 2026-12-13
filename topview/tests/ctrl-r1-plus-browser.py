"""Narrow representative capture for CTRL-R1+: one practice field, no campaign clear."""
import argparse, json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument('--base',required=True)
p.add_argument('--out',type=Path,required=True)
p.add_argument('--remaining',action='store_true')
args=p.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
results={}
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=False,executable_path=os.getenv('CHROMIUM') or None,args=[
        '--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    context=browser.new_context(viewport={'width':960,'height':620} if args.remaining else {'width':1180,'height':760})
    context.add_init_script("localStorage.setItem('honro-control-style','direct')")
    page=context.new_page()
    page.set_default_timeout(60000)
    page.on('pageerror',lambda e:errors.append(e.stack or str(e)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' and ('THREE.WebGLProgram' in msg.text or 'Shader Error' in msg.text) else None)
    try:
        page.goto(args.base,wait_until='domcontentloaded')
        page.wait_for_function("window.HonroApp?.screen==='title'",timeout=90000)
        # The first chapter tavern intentionally has no practice object.
        # Use the same production training entry method as the rest action,
        # on this isolated title profile, to avoid an unrelated campaign clear.
        page.evaluate("HonroApp.startTraining()")
        print('native practice requested',flush=True)
        page.wait_for_selector('.training-dialog',timeout=60000)
        page.wait_for_function("HonroApp.engine?.usesWorldCombat&&HonroApp.scene?.worldStats?.frame>0",timeout=60000)
        def switch(cls,skill):
            page.locator(f'[data-training-action=hero][data-value="{cls}"]').first.click()
            branch=page.evaluate("id=>HONRO_CORE.TALENT_MAP[id]?.branch??-1",skill)
            page.locator(f'[data-training-action=branch][data-value="{branch}"]').first.click()
            page.locator(f'[data-training-action=skill][data-value="{skill}"]').first.click()
            page.locator('[data-training-action=apply]').first.click()
            page.wait_for_function("cls=>HonroApp.canInput()&&HonroApp.engine.active.cls===cls",arg=cls,timeout=30000)
        def center():
            b=page.locator('#battlecanvas').bounding_box()
            return b['x']+b['width']*.5,b['y']+b['height']*.48
        def acquire():
            if not page.evaluate('!!HonroApp.scene.fpsAimLocked'):
                page.mouse.click(*center())
            page.wait_for_function('HonroApp.scene.fpsAimLocked',timeout=60000)
        def capture(name):
            page.wait_for_timeout(500)
            page.screenshot(path=args.out/(name+'.jpg'),quality=65,timeout=30000)
        def stance():
            return page.evaluate("HonroApp.engine.stance.current(HonroApp.engine.active)?.id??null")
        def state():
            return page.evaluate("""()=>{const a=HonroApp,e=a.engine,s=a.scene,u=e.active;
                return {angle:u.angle,viewYaw:s.directYaw(),viewPitch:s.directPitch(),stance:e.stance.current(u)?.id??null,
                phase:s.directPhase(),locked:!!s.fpsAimLocked,shot:e.b.shot,charging:!!a.charging,
                pose:s.artilleryPose?.view,move:u.moveLeft};}""")
        def path_points():
            return page.evaluate("""()=>{const s=HonroApp.scene,ps=s.xyzPreview?.prediction?.points??[];
                return ps.filter(p=>p.xyz).map(p=>s.screenXYZ(p.xyz)).filter(p=>p.depth>.08).map(p=>[p.x,p.y]);}""")
        print('native practice mounted',flush=True)
        switch('archer','A01')
        page.wait_for_function('HonroApp.scene.directView()')
        acquire()
        page.wait_for_function("HonroApp.scene.directPhase()==='aim'")
        if not args.remaining:
            print('ordinary aim ready',flush=True)
            capture('01-ordinary')
            ordinary=state()
            results['ordinary']={'state':ordinary,'path':path_points()}
            # Right click changes the lens alone; Q owns the stance.
            page.mouse.down(button='right'); page.mouse.up(button='right')
            page.wait_for_function("HonroApp.scene.firstPersonView()&&HonroApp.scene.artilleryPose?.view==='focus'")
            assert stance() is None
            page.keyboard.press('KeyQ')
            page.wait_for_function("HonroApp.engine.stance.current(HonroApp.engine.active)?.id==='focus'")
            print('focus ready',flush=True)
            capture('02-focus')
            focused=state()
            results['focus']={'state':focused,'path':path_points()}
            assert focused['angle']==ordinary['angle'] and focused['shot']==ordinary['shot']
            # Same real XYZ guide, projected through each ordinary/focus lens.
            paths=[results[k]['path'] for k in ('ordinary','focus')]
            assert all(len(p)>2 for p in paths),results
            dx=[p[len(p)//2][0]-p[0][0] for p in paths]
            results['trajectoryDx']=dx
            assert abs(dx[0])<3 or dx[0]*dx[1]>0,dx
            # A second real tab changes browser focus; no synthetic blur or lock events.
            other=context.new_page()
            other.bring_to_front()
            page.wait_for_function('!HonroApp.scene.fpsAimLocked',timeout=60000)
            page.bring_to_front()
            acquire()
            after=state()
            results['reacquire']={'before':focused,'after':after}
            print('real tab reacquired',flush=True)
            assert after['shot']==focused['shot'] and not after['charging'] and after['stance']==focused['stance']
            assert after['angle']==focused['angle'] and after['viewYaw']==focused['viewYaw'] and after['viewPitch']==focused['viewPitch']
            other.close()
            if stance()=='focus': page.keyboard.press('KeyQ')
            if page.evaluate('HonroApp.scene.firstPersonView()'): page.mouse.down(button='right'); page.mouse.up(button='right')
        # Measure the real engine's phase clock; wall time is not reliable on
        # software-rendered CI. No simulated input or direct phase setter.
        page.evaluate("""()=>{const s=HonroApp.scene,advance=s.advanceDirectPhase;
          window.ctrlPhaseTimings=[];let elapsed=0;
          s.advanceDirectPhase=function(dt,moved,driving){
            const old=s.directPhase(),valid=!s.uiBlocked()&&!document.hidden;
            if(moved||driving||HonroApp.engine.active?.jumping)elapsed=0;
            else if(old==='move'&&valid)elapsed+=dt;
            const result=advance.call(s,dt,moved,driving);
            if(old==='move'&&s.directPhase()==='aim'){ctrlPhaseTimings.push({elapsed,dt});elapsed=0;}
            return result;
          };
        }""")
        results['movement']={}
        for key in ['a','d','s']:
            before=state()
            page.keyboard.down(key)
            try:
                page.wait_for_function("m=>HonroApp.engine.active.moveLeft<m",arg=before['move'],timeout=60000)
                page.wait_for_function("""()=>{const a=HonroApp,e=a.engine,u=e.active,
                  r=e.worldBodies.motionState(u),entry=a.scene.actors3d.entries.get(u.id);
                  return r?.ground&&r.locomoting&&r.command?.heading&&['Walk','Run','Start'].includes(entry?.sample?.clip)
                    &&Math.cos(entry.root.rotation.y-Math.atan2(r.command.heading.x,r.command.heading.y))>.72;}""",timeout=60000)
                results['movement'][key]=page.evaluate("""()=>{const a=HonroApp,e=a.engine,u=e.active,
                    entry=a.scene.actors3d.entries.get(u.id),r=e.worldBodies.motionState(u);
                    return {angle:u.angle,bodyYaw:entry?.root.rotation.y,clip:entry?.sample?.clip,
                    command:r?.command?.heading,velocity:r?.velocity,ground:!!r?.ground,phase:a.scene.directPhase()};}""")
                assert results['movement'][key]['angle']==before['angle'],results['movement'][key]
                if key=='s': page.screenshot(path=args.out/'03-walk.jpg',quality=65)
            finally: page.keyboard.up(key)
            page.wait_for_function("HonroApp.scene.directPhase()==='aim'",timeout=60000)
        print('movement verified',flush=True)
        results['phaseTimings']=page.evaluate('ctrlPhaseTimings')
        assert len(results['phaseTimings'])>=3 and all(1.2-1e-5<=t['elapsed']<=1.2+t['dt']+.04 for t in results['phaseTimings']),results['phaseTimings']
        page.keyboard.press('Escape')
        page.locator('[data-training-action=open]').first.click()
        switch('occultist','O01')
        acquire()
        page.wait_for_function("HonroApp.scene.directPhase()==='aim'")
        page.wait_for_function("""()=>HonroApp.engine.b.units.filter(u=>u.honroTrainingStation==='spirit'&&
            HonroApp.scene.actors3d.entries.has(u.id)).length===2""")
        def spirits():
            return page.evaluate("""()=>HonroApp.engine.b.units.filter(u=>u.honroTrainingStation==='spirit').map(u=>
                ({id:u.id,kind:u.honroType,hidden:u.spiritHidden,feedback:HonroApp.scene.actors3d.entries.get(u.id)?.feedback,aura:!!HonroApp.scene.actors3d.entries.get(u.id)?.root.getObjectByName('spirit-sight-aura')?.visible}))""")
        capture('04-sight-off')
        results['sightOff']=spirits()
        page.keyboard.press('KeyQ')
        page.wait_for_function('HonroApp.scene.spiritViewing===true')
        print('spirit sight active',flush=True)
        capture('05-sight-on')
        results['sightOn']=spirits()
        assert all(u['feedback']=='sightSpirit' and u['aura'] for u in results['sightOn']),results
        assert all(u['feedback']=='concealed' and not u['aura'] for u in results['sightOff']),results
        assert not errors,errors
    finally:
        results['pageErrors']=errors
        try: results['lastState']=page.evaluate("()=>({screen:HonroApp.screen,phase:HonroApp.scene?.directPhase?.(),input:HonroApp.canInput(),controls:HonroTopview.controls,notice:HonroApp.lastError?.stack??HonroApp.lastError??null})")
        except Exception: pass
        (args.out/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
        print(json.dumps(results,ensure_ascii=False),flush=True)
        browser.close()
