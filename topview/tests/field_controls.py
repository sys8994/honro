"""Exercise the real display toggle, Tab, a pan, a blocked hero gesture and portrait zoom."""
import argparse
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from review_campaign_terrain import open_stage

cli=argparse.ArgumentParser()
cli.add_argument('--base',required=True)
cli.add_argument('--out',required=True,type=Path)
cli.add_argument('--timing',action='store_true',help='Measure the three views sequentially, with no other browser running.')
cli.add_argument('--timing-stage',type=int,choices=(1,5),default=1)
cli.add_argument('--dpr',type=float,default=1)
args=cli.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
results={}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1120,'height':720},device_scale_factor=args.dpr)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    open_stage(page,args.base,10)
    page.evaluate('HonroMenuUI.settings(HonroApp)')
    page.locator('[data-action=settings-page][data-id=screen]').click()
    checkbox=page.locator('#tv-perspective')
    assert checkbox.is_checked()
    checkbox.uncheck()
    assert page.evaluate('HonroApp.scene.strength')==0
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroApp?.profile')
    page.evaluate("HonroMenuUI.settings(HonroApp,'screen')")
    assert not checkbox.is_checked()
    checkbox.check()
    page.reload(wait_until='domcontentloaded')
    open_stage(page,args.base,10)
    assert page.evaluate('HonroApp.scene.strength')>0
    results['settings']='persisted off and on across reload'
    def state():
        return page.evaluate("""()=>{const a=HonroApp,s=a.scene,u=a.engine.active,p=HonroTopview.projection.forward(u.x,u.y-u.h/2);
          return {id:u.id,manual:s.manual,cx:s.cx,cy:s.cy,zoom:s.zoomLevel,dist:Math.hypot(p.x-s.cx,p.y-32-s.cy),bounds:s.currentLens().corners}}""")
    canvas=page.evaluate('HonroApp.scene.canvas.getBoundingClientRect().toJSON()')
    x,y=canvas['x']+canvas['width']*.5,canvas['y']+canvas['height']*.57
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x-250,y-45,steps=7);page.mouse.up()
    before=state()
    assert before['manual'],before
    page.keyboard.press('Tab')
    page.wait_for_function('id=>HonroApp.engine.b.active!==id&&!HonroApp.scene.manual',arg=before['id'])
    page.wait_for_timeout(650)
    after=state()
    assert abs(after['zoom']-before['zoom'])<.001 and [after['cx'],after['cy']]!=[before['cx'],before['cy']]
    results['panTab']=[before,after]
    page.screenshot(path=args.out/'party-tab.jpg',quality=83)
    # A camera drag already in progress keeps its landmark until the finger or
    # button lifts. The newly selected hero then takes ownership once.
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+90,y+15,steps=5)
    held=state();assert held['manual']
    page.keyboard.press('Tab')
    page.wait_for_function('id=>HonroApp.engine.b.active!==id',arg=held['id'])
    assert state()['manual']
    page.mouse.up()
    page.wait_for_function('!HonroApp.scene.manual')
    resumed=state()
    assert abs(resumed['zoom']-held['zoom'])<.001
    results['heldPanTab']=[held['id'],resumed['id']]
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x-95,y,steps=4);page.mouse.up()
    beforeGuard=state();assert beforeGuard['manual']
    page.locator('[data-action=defend]:visible').first.click()
    page.wait_for_function("id=>{const e=HonroApp.engine;return e.b.side===0&&e.b.phase==='aim'&&e.b.active!==id&&!HonroApp.scene.manual}",arg=beforeGuard['id'])
    results['nextAction']=[beforeGuard['id'],state()['id']]
    if args.timing:
        for device,(w,h) in {'desktop':(1120,720),'portrait':(390,844),'landscape':(844,390)}.items():
            page.set_viewport_size({'width':w,'height':h})
            open_stage(page,args.base,args.timing_stage)
            camera=page.evaluate("""()=>{const s=HonroApp.scene,n=s.zoomLevel;s.placeCamera(s.cx,s.cy,.05);const min=s.zoomLevel;s.placeCamera(s.cx,s.cy,n);return {normal:n,min,view:s.viewport}}""")
            results[device]=dict(camera=camera)
            for mode in ['off','medium','strong']:
                page.evaluate("m=>{HonroTopview.perspectiveStrength=m;HonroApp.scene.pan(0,0);}",mode)
                samples=page.evaluate("""async ()=>{const s=HonroApp.scene,origin=HonroApp.engine.b.honroStage===5?[1750,420]:[815,625],z=s.zoomLevel;
                  let last,intervals=[];for(let i=0;i<136;i++){
                    s.placeCamera(origin[0]+65*Math.sin(i/22),origin[1]+20*Math.cos(i/22),z);
                    const now=await new Promise(requestAnimationFrame);
                    if(i>=16)intervals.push(now-last);last=now;
                  }intervals.sort((a,b)=>a-b);return {n:intervals.length,pixelRatio:devicePixelRatio,rendererRatio:s.viewport.d,p50:intervals[60],p95:intervals[114],max:intervals.at(-1)};}""")
                results[device][mode]=samples
                print(device,mode,samples,flush=True)
                (args.out/'controls.json').write_text(json.dumps(results,indent=2))
    results['pageErrors']=errors
    (args.out/'controls.json').write_text(json.dumps(results,indent=2))
    assert not errors,errors
