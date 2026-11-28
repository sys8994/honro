"""Exercise original story/attack/AI camera ownership and touch selection on the topview field."""
import argparse
import json
import os
from pathlib import Path
from time import monotonic
from playwright.sync_api import sync_playwright

cli=argparse.ArgumentParser()
cli.add_argument('--base',required=True)
cli.add_argument('--out',type=Path,required=True)
args=cli.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
report={'setup':'Isolated prerequisite clears, native chapter launch, actual touch controls. Reduced motion enables frame-exact sampling.'}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':844,'height':480},is_mobile=True,has_touch=True,reduced_motion='reduce')
    page.set_default_timeout(18000)
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    def persist():
        (args.out/'camera.json').write_text(json.dumps({**report,'errors':errors},indent=2,ensure_ascii=False)+'\n')
    def launch(stage):
        page.goto(args.base,wait_until='domcontentloaded')
        page.wait_for_function('!!window.HonroApp?.profile')
        page.evaluate('''async id=>{const a=HonroApp;await HonroCampaignLoader.ensureStage(id);
            for(let i=1;i<id;++i)a.profile.cleared[i]={visits:1};
            a.launch(id);}''',stage)
        page.wait_for_function('id=>HonroApp.engine?.b.honroStage===id && !!HonroApp.scene?.viewport',arg=stage)
    def dismiss():
        while page.locator('[data-action=dialogue-next]:visible').count():page.locator('[data-action=dialogue-next]:visible').first.tap()
    def point_for(id):
        return page.evaluate('''async id=>{
            const a=HonroApp,s=a.scene,u=a.engine.unit(id);s.centerAt(u.x,u.y-u.h/2);
            await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
            const p=s.screenPoint(u.x,u.y-u.h/2),z=s.zoomLevel,r=s.canvas.getBoundingClientRect();
            for(let h=8;h<72;h+=2)for(let x=-4;x<=4;x+=2){
                const xy={x:p.x+x*z,y:p.y-h*z};
                if(s.pickScreenUnit(xy,0)?.id===id&&document.elementFromPoint(r.left+xy.x,r.top+xy.y)===s.canvas)return [r.left+xy.x,r.top+xy.y];
            }
            throw Error('Cannot tap body of '+id);}''',id)
    launch(2)
    page.wait_for_function("!!HonroApp.scene.storyFrameReport")
    frames=[]
    while page.locator('[data-action=dialogue-next]:visible').count():
        page.wait_for_timeout(70)
        frame=page.evaluate('''()=>{const s=HonroApp.scene,r=s.storyFrameReport;if(!r)return null;
            const p=r.boxes.map(b=>s.screenPoint(b.x+b.w/2,b.y+b.h/2));
            const rect=r.rect;
            return {id:r.id,targets:r.targets,center:[s.x,s.y],boxes:p,safe:rect,
                visible:p.every(v=>v.x>=0&&v.x<=s.viewport.w&&v.y>=0&&v.y<=s.viewport.h),
                inSafeArea:p.every(v=>v.x>=rect.x&&v.x<=rect.x+rect.w&&v.y>=rect.y&&v.y<=rect.y+rect.h)};}''')
        if frame:frames.append(frame)
        page.locator('[data-action=dialogue-next]:visible').first.tap()
    report['entryDialogue']=frames
    persist()
    assert len(frames)>=2 and all(q['visible'] and q['inSafeArea'] for q in frames),frames
    assert len({tuple(round(n/50) for n in q['center']) for q in frames})>1,frames
    page.wait_for_function("HonroApp.canInput()&&!HonroStory.turnPaused(HonroApp)")
    page.wait_for_function("!document.querySelector('#turn-banner:not([hidden]),#equipment-acquired:not([hidden])')")
    ally=page.evaluate("HonroApp.engine.b.units.find(u=>u.honroAlly&&!u.dead).id")
    point_for(ally)
    color=page.evaluate('''id=>{const s=HonroApp.scene,v=s.visibleActors.find(v=>v.u.id===id),xy=s.screenPoint(v.u.x,v.u.y-v.u.h/2),zoom=s.zoomLevel,d=s.viewport.d;
        return [...s.ctx.getImageData(Math.floor((xy.x-10*zoom)*d),Math.floor((xy.y-(v.body.size+v.body.lift+4.5)*zoom)*d),1,1).data].slice(0,3);}''',ally)
    assert color==[223,185,82],(ally,color)
    report['alliedHP']={'id':ally,'rgb':color}
    page.screenshot(path=args.out/'ally-hp.jpg',quality=83)
    # Observe the original actor/team transitions without modifying the engine, camera, or rounds.
    page.evaluate('''()=>{const a=HonroApp,e=a.engine,s=a.scene,rows={},travel={};window.followSamples=rows;window.followTravel=travel;
        function observe(){
            if(!a.engine||a.engine!==e)return;
            const b=e.b,u=e.active,pr=HonroTopview.projection;
            if(!s.manual&&!s.storyFrame&&!s.storyTween&&!s.goalFocus&&!HonroReinforcementCamera.active(s)&&u){
                const missile=b.projectiles.find(p=>!p.child)||b.projectiles[0];
                const key=missile?'missile':b.phase==='ally'?'ally':b.phase==='enemy'?'enemy':b.phase==='aim'?'hero':null;
                const v=s.visibleActors.find(v=>v.u===u);
                const pt=missile?pr.forward(missile.x,missile.y):pr.forward(u.x,u.y-u.h/2);
                if(key&&(missile||v)){
                    pt.y-=missile?26:v.body.size*.51;
                    const dims=pr.forward(HonroTopview.space.width,HonroTopview.space.height),hw=s.viewport.w/(s.zoomLevel*2),hh=s.viewport.h/(s.zoomLevel*2);
                    const distance=Math.hypot(s.cx-Math.max(hw,Math.min(dims.x-hw,pt.x)),s.cy-Math.max(hh,Math.min(dims.y-hh,pt.y)))*s.zoomLevel;
                    if(distance<4){
                        const r=travel[key]??={frames:0,first:[s.cx,s.cy],spanPx:0};
                        r.frames++;r.spanPx=Math.max(r.spanPx,Math.hypot(s.cx-r.first[0],s.cy-r.first[1])*s.zoomLevel);
                    }
                    if(!rows[key]||rows[key].errorPx>distance)rows[key]={active:u.id,projectile:missile?.owner||null,center:[s.x,s.y],errorPx:+distance.toFixed(2)};
                }
            }
            requestAnimationFrame(observe);
        }observe();}''')
    # Fire from the manual inspection camera. An accepted action should resume tracking.
    fire=page.locator('#fire').bounding_box()
    x,y=fire['x']+fire['width']/2,fire['y']+fire['height']/2
    cdp=page.context.new_cdp_session(page)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    page.wait_for_function('HonroApp.charging')
    page.wait_for_timeout(320)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    limit=monotonic()+75
    while monotonic()<limit:
        dismiss()
        rows=page.evaluate('followSamples')
        if all(k in rows and rows[k]['errorPx']<4 for k in ['hero','missile','enemy','ally']) and page.evaluate('(followTravel.missile?.spanPx||0)>10'):break
        if page.evaluate('HonroApp.canInput()'):page.locator('[data-action=defend]:visible').first.tap()
        page.wait_for_timeout(110)
    report['liveFollow']=page.evaluate('followSamples');report['trackedMovement']=page.evaluate('followTravel');persist()
    assert report['trackedMovement']['missile']['spanPx']>10,report['trackedMovement']
    for k in ['hero','missile','enemy','ally']:assert k in rows and rows[k]['errorPx']<4,(k,rows)
    launch(10);dismiss()
    page.wait_for_function("HonroApp.canInput()&&!HonroStory.turnPaused(HonroApp)")
    page.wait_for_function("!document.querySelector('#turn-banner:not([hidden]),#equipment-acquired:not([hidden])')")
    old,new=page.evaluate("()=>{const e=HonroApp.engine;return [e.b.active,e.heroesAlive().find(v=>v.id!==e.b.active&&!v.acted).id];}")
    pt=point_for(new)
    moved=page.evaluate('()=>HonroApp.engine.heroesAlive().map(u=>[u.id,u.x,u.y,u.moveLeft])')
    page.touchscreen.tap(*pt)
    page.wait_for_function("id=>HonroApp.engine.b.active===id&&HonroApp.scene.inspectUnitId===id",arg=new)
    assert moved==page.evaluate('()=>HonroApp.engine.heroesAlive().map(u=>[u.id,u.x,u.y,u.moveLeft])')
    report['partyTap']={'from':old,'to':new,'positionsAndMovementUnchanged':True}
    persist()
    assert not errors,errors
    browser.close()
