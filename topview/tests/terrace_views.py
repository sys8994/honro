"""Run a disposable native chapter, capture a named field coordinate at play scale."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser()
ap.add_argument('base');ap.add_argument('stage');ap.add_argument('x',type=float);ap.add_argument('y',type=float);ap.add_argument('out',type=Path);ap.add_argument('--motion',action='store_true');ap.add_argument('--input',action='store_true')
ap.add_argument('--pan-void',action='store_true')
ap.add_argument('--walk-stair',action='store_true')
a=ap.parse_args()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':800});page.on('pageerror',lambda e:print('page error',e,flush=True))
    lab=a.stage=='lab';stage=2 if lab else int(a.stage)
    page.goto(a.base+('?field=terrain-lab' if lab else ''),wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroApp?.profile')
    page.evaluate('''async n=>{const a=HonroApp;await HonroCampaignLoader.ensureStage(n);for(let i=1;i<n;i++)a.profile.cleared[i]={visits:1};a.launch(n)}''',stage)
    page.wait_for_function('HonroApp.engine?.b?.honroTopview===1')
    page.wait_for_function("()=>{const a=HonroApp;if(a.dialogue){HonroStoryStaging.skipMotion?.(a);HonroStory.finish(a,false)}return a.canInput()&&!HonroStory.turnPaused(a)}")
    page.wait_for_function("!document.querySelector('#turn-banner:not([hidden]),#equipment-acquired:not([hidden])')")
    state=page.evaluate('''()=>({source:HonroTopview.space.map.meta.source,hp:HonroApp.engine.b.units[0].hp,stage:HonroApp.stage.id})''')
    if a.walk_stair:
        state['walk']=page.evaluate("""()=>{const a=HonroApp,s=HonroTopview.space,u=a.engine.active,j=s.map.relief.connectors.find(q=>q.kind==='stairs'),[px,py]=j.axis[1];const to={x:px*s.map.cell/s.map.tileWidth,y:py*s.map.cell/s.map.tileHeight},from={x:u.x,y:u.y-u.h/2};const vp=a.scene.screenPoint(to.x,to.y),back=a.scene.world(vp.x,vp.y);return {to,from,vp,clickError:Math.hypot(back.x-to.x,back.y-to.y),route:s.route(from,to,u.r),budget:u.moveLeft}}""")
        info=state['walk'];assert info['route'] and info['clickError']<.01,info
        page.mouse.click(info['vp']['x'],info['vp']['y'],button='right')
        page.wait_for_function("p=>{const u=HonroApp.engine.active;return Math.hypot(u.x-p.x,u.y-u.h/2-p.y)<14}",arg=info['to'],timeout=12000)
        info['arrived']=page.evaluate("()=>{const u=HonroApp.engine.active;return [u.x,u.y-u.h/2,u.moveLeft]}")
    if a.input:
        foot="()=>{const u=HonroApp.engine.unit('p-archer');return [u.x,u.y,u.moveLeft]}"
        state['before']=page.evaluate(foot)
        page.keyboard.down('ArrowRight');page.wait_for_timeout(450);page.keyboard.up('ArrowRight')
        state['after']=page.evaluate(foot)
        assert state['after'][:2]!=state['before'][:2],state
        aim=page.evaluate("()=>{const a=HonroApp,u=a.engine.active;return a.scene.screenPoint(u.x-690,u.y+410)}")
        page.keyboard.down('Shift');page.mouse.click(aim['x'],aim['y']);page.keyboard.up('Shift')
        page.evaluate("""()=>{window.fired=[];const e=HonroApp.engine,orig=e.fire;e.fire=function(...args){const ok=orig.apply(this,args);window.lastRelease=[ok,args,this.b.projectiles.length];return ok};function observe(){const p=HonroApp.engine.b.projectiles[0];if(p)fired.push(p.x);requestAnimationFrame(observe)}observe()}""")
        fire=page.locator('#fire').bounding_box();page.mouse.move(fire['x']+fire['width']/2,fire['y']+fire['height']/2)
        page.mouse.down();page.wait_for_timeout(280);page.mouse.up()
        print(page.evaluate('({last:window.lastRelease,shots:fired.length,can:HonroApp.canInput(),dir:HonroApp.engine.active.angle,dialog:!!HonroApp.dialogue})'),flush=True)
        page.wait_for_function('window.fired.length>1',timeout=5000)
        state['flightX']=page.evaluate('[fired[0],fired.at(-1)]')
    page.evaluate('''([x,y])=>{const s=HonroApp.scene;s.manual=true;s.placeCamera(x,y,1.15)}''',[a.x,a.y])
    page.wait_for_function("()=>[...document.querySelectorAll('.tv-bank-tile')].some(e=>e.style.backgroundImage.includes('/bank-'))")
    page.wait_for_timeout(450)
    a.out.parent.mkdir(exist_ok=True,parents=True);page.screenshot(path=str(a.out),quality=83)
    if a.pan_void:
        measure="""()=>{const el=[...document.querySelectorAll('.tv-ground-map div')].find(n=>n.style.backgroundImage.includes('valley-depth'));return {clip:el.parentElement.style.clipPath,offset:el.style.transform,pose:[HonroApp.scene.cx,HonroApp.scene.cy]}}"""
        before=page.evaluate(measure);page.evaluate('HonroApp.scene.pan(115,-57,true)')
        page.wait_for_function("t=>{const e=[...document.querySelectorAll('.tv-ground-map div')].find(n=>n.style.backgroundImage.includes('valley-depth'));return e.style.transform!==t}",arg=before['offset'])
        after=page.evaluate(measure);assert before['clip']==after['clip'] and after['offset']!=before['offset']
        state['parallax']={'before':before['offset'],'after':after['offset'],'maskStable':True}
        page.screenshot(path=str(a.out.with_stem(a.out.stem+'-pan')),quality=83)
    if a.motion:
        page.wait_for_timeout(360);page.screenshot(path=str(a.out.with_stem(a.out.stem+'-next')),quality=83)
    state['camera']=page.evaluate('[HonroApp.scene.cx,HonroApp.scene.cy,HonroApp.scene.zoomLevel]')
    a.out.with_suffix('.json').write_text(json.dumps(state));print(state)
    browser.close()
