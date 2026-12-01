"""Exercise the live AIM-3D input and shared preview/fire contract in Yeonmok."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright
from native_entry import enter_chapter
from world3d_review import ready


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', required=True)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--hz', type=int, choices=(60, 30))
    parser.add_argument('--mobile', action='store_true')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM', '/usr/bin/chromium'), args=[
            '--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        viewport = {'width': 844 if args.mobile else 990, 'height': 480 if args.mobile else 610}
        page = browser.new_page(viewport=viewport, is_mobile=args.mobile, has_touch=args.mobile)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(args.base, wait_until='domcontentloaded')
        enter_chapter(page, args.mobile)
        ready(page)
        page.wait_for_function('HonroApp.canInput() && HonroApp.scene?.worldStats?.frame>0', timeout=45000)
        page.evaluate('''hz=>{
          const {engine:e}=HonroApp;
          if(hz)e.combat3d.step=1/hz;
          window.trajProof={requests:0,shots:[],contacts:[]};
          const predict=e.predict,fire=e.fire;
          e.predict=function(...args){trajProof.requests++;return predict.apply(this,args);};
          e.fire=function(id,angle,power,ai,order,elevation){
            const displayed=HonroApp.scene.xyzPreview,actor=this.active;
            const accepted=fire.call(this,id,angle,power,ai,order,elevation);
            if(accepted&&!ai&&actor.side===0){
              const p=this.b.projectiles.find(p=>p.owner===actor.id);
              trajProof.shots.push({id,angle,power,elevation,origin:p?.xyz,shot:p?.id,displayed});
            }
            return accepted;
          };
          e.onWorldContact=(p,h)=>{
            if(p.id===trajProof.shots.at(-1)?.shot)trajProof.contacts.push({id:h.unit?.id??h.worldSurface?.id,xyz:h.xyz});
          };
        }''', args.hz)

        def frame_samples(count):
            return page.evaluate('''count=>new Promise(resolve=>{
              let prior;
              const samples=[];
              function sample(now){
                const {guideMs,projectileVisualMs,frameWorkMs,triangles,calls}=HonroApp.scene.worldStats;
                if(prior!==undefined)samples.push({frameMs:now-prior,guideMs,projectileVisualMs,frameWorkMs,triangles,calls});
                prior=now;
                if(samples.length===count)resolve(samples);
                else requestAnimationFrame(sample);
              }
              requestAnimationFrame(sample);
            })''', count)

        cdp = page.context.new_cdp_session(page) if args.mobile else None
        def touch(event, at):
            cdp.send('Input.dispatchTouchEvent', {'type': event, 'touchPoints': [at] if at else []})

        def pad(dx,dy,until,arg):
            box = page.locator('#joystick').bounding_box()
            point = {'x': box['x']+box['width']/2, 'y': box['y']+box['height']/2}
            touch('touchStart', point)
            touch('touchMove', {'x': point['x']+dx, 'y': point['y']+dy})
            try:
                page.wait_for_function(until, arg=arg)
            finally:
                touch('touchEnd', None)

        def toggle_aim():
            if args.mobile:
                page.locator('[data-lock]').tap()
            else:
                page.keyboard.press('z')

        move_frames = frame_samples(22)
        foot = page.evaluate('HonroApp.engine.actorWorld(HonroApp.engine.active)')
        moved='foot=>{const {engine:e}=HonroApp,q=e.actorWorld(e.active);return q.x!==foot.x||q.y!==foot.y;}'
        if args.mobile:
            pad(19,-12,moved,foot)
        else:
            page.keyboard.down('w');page.keyboard.down('d')
            try:
                page.wait_for_function(moved, arg=foot)
            finally:
                page.keyboard.up('d');page.keyboard.up('w')
        assert page.evaluate('trajProof.requests===0 && !HonroApp.scene.pred && !HonroApp.scene.projectiles3d.guideLines.visible'), 'MOVE predicted a shot'
        toggle_aim()
        page.wait_for_function('!!HonroApp.scene.pred?.points?.length')
        initial = page.evaluate('''()=>({angle:HonroApp.scene.xyzPreview.angle,elevation:HonroApp.scene.xyzPreview.elevation})''')
        aimed='start=>{const p=HonroApp.scene.xyzPreview;return p&&p.angle!==start.angle&&p.elevation!==start.elevation;}'
        if args.mobile:
            pad(-15,-15,aimed,initial)
        else:
            page.keyboard.down('ArrowLeft');page.keyboard.down('ArrowUp')
            try:
                page.wait_for_function(aimed, arg=initial)
            finally:
                page.keyboard.up('ArrowUp');page.keyboard.up('ArrowLeft')
        aim_frames = frame_samples(22)
        calls = page.evaluate('trajProof.requests')
        if args.mobile:
            page.locator('#aim3d-view').tap()
        else:
            page.keyboard.press('v')
        frame_samples(5)
        assert calls == page.evaluate('trajProof.requests'), 'A camera-only toggle recomputed ballistics'
        toggle_aim()
        page.wait_for_function('!HonroApp.scene.pred && !HonroApp.scene.projectiles3d.guideLines.visible')
        assert calls == page.evaluate('trajProof.requests'), 'Leaving AIM computed a shot'
        toggle_aim()
        page.wait_for_function('!!HonroApp.scene.xyzPreview')
        page.evaluate("""()=>{
          const app=HonroApp,frame=app.frame;let last=0;
          app.frame=function(now){
            if(this.charging&&now-last<130){requestAnimationFrame(t=>this.frame(t));return;}
            last=now;return frame.call(this,now);
          };
        }""")
        if args.mobile:
            box = page.locator('#fire').bounding_box()
            touch('touchStart', {'x': box['x']+box['width']/2, 'y': box['y']+box['height']/2})
            page.wait_for_function('HonroApp.spatialCharge?.rendered && HonroApp.spatialCharge.power>.08')
            touch('touchEnd', None)
        else:
            page.locator('#fire').click()
        page.wait_for_function('trajProof.shots.length===1 && trajProof.contacts.length>0', timeout=30000)
        shot, contact, health = page.evaluate('''()=>{
          const {angle,power,elevation,origin,shot,displayed}=trajProof.shots[0];
          return [{angle,power,elevation,origin,shot,preview:{angle:displayed.angle,power:displayed.power,
            elevation:displayed.elevation,origin:displayed.prediction.points[0].xyz,
            contact:displayed.prediction.firstContact.xyz}},trajProof.contacts[0],
            {lastError:HonroApp.lastError,crash:HonroApp.crashShown}];
        }''')
        assert not errors and not any(health.values()), (errors,health)
        for field in ('angle','power','elevation'):
            assert shot[field]==shot['preview'][field], shot
        for axis in 'xyz':
            assert abs(shot['origin'][axis]-shot['preview']['origin'][axis])<1e-7, shot
            assert abs(contact['xyz'][axis]-shot['preview']['contact'][axis])<1e-7, (shot,contact)
        result={'step':page.evaluate('HonroApp.engine.simulationStep'),'touch':args.mobile,'moveCalls':0,'cameraCalls':0,
                'moveFrames':move_frames,'aimFrames':aim_frames,'shot':shot,'contact':contact,'health':health}
        (args.out / ('touch.json' if args.mobile else 'desktop.json')).write_text(json.dumps(result, indent=2)+'\n')
        print(json.dumps({key:result[key] for key in ('step','touch','moveCalls','cameraCalls','contact')},ensure_ascii=False))
        browser.close()


if __name__=='__main__':
    main()
