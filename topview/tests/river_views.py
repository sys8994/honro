"""Capture identical normal-zoom field views. Actor placement isolates the ritual, mission state uses its owner."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('--base',required=True)
ap.add_argument('--out',type=Path,required=True)
ap.add_argument('--motion',action='store_true',help='Record real timed frames of each spill state in the running field.')
ap.add_argument('--review',action='store_true',help='Match the wide desktop composition and capture moving falls twice.')
args=ap.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
report={}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    for chapter in [2,5]:
        p=browser.new_page(viewport={'width':1664 if args.review else 1360,'height':900 if args.review else 1050},device_scale_factor=1)
        p.goto(args.base,wait_until='domcontentloaded')
        p.wait_for_function('!!window.HonroApp?.profile')
        p.evaluate("""async n=>{const a=HonroApp;await HonroCampaignLoader.ensureStage(n);for(let i=1;i<n;i++)a.profile.cleared[i]={visits:1};a.launch(n);}""",chapter)
        p.wait_for_function(f'HonroApp.engine?.b?.honroTopview===1&&HonroApp.stage.id==={chapter}')
        p.wait_for_function("""()=>{const a=HonroApp;if(a.dialogue){HonroStoryStaging.skipMotion?.(a);HonroStory.finish(a,false);}return a.canInput()&&!HonroStory.turnPaused(a)}""")
        p.wait_for_function("!document.querySelector('#turn-banner:not([hidden]),#equipment-acquired:not([hidden])')")
        if chapter==2:
            p.evaluate('wide=>{const s=HonroApp.scene;s.placeCamera(s.cx,s.cy,wide?1.42:1.70);s.centerAt(wide?1630:1060,2670,true);s.manual=true;}',args.review)
            p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            p.wait_for_function("()=>[...document.querySelectorAll('.tv-bank-tile')].some(e=>e.style.backgroundImage.includes('bank-'))")
            report['river']=p.evaluate('()=>({camera:[HonroApp.scene.cx,HonroApp.scene.cy],zoom:HonroApp.scene.zoomLevel})')
            p.screenshot(path=str(args.out/'river-support.jpg'),type='jpeg',quality=85)
        else:
            p.evaluate("""wideReview=>{const a=HonroApp,e=a.engine,s=HonroTopview.space,h=e.unit('p-archer'),m=e.unit('p-mage'),g=s.point('upperShot'),r=e.b.honroMarkers.find(v=>v.action==='ritual');
                Object.assign(h,{x:g.x,y:g.y+h.h/2});Object.assign(m,{x:r.x+20,y:r.y+m.h/2});
                window.restoreView=(wide=false)=>{const s=a.scene;s.zoom((wide?1.19:wideReview?1.42:1.70)/s.zoomLevel,s.viewport.w/2,s.viewport.h/2,true);s.centerAt(wideReview?4900:5010,wideReview?1700:1530,true);s.manual=true;};
                restoreView();
            }""",args.review)
            for mode in ['closed','held']:
                if mode=='held':
                    result=p.evaluate("""()=>{const a=HonroApp,e=a.engine,b=e.b,u=e.unit('p-mage'),r=b.honroMarkers.find(m=>m.action==='ritual');a.turnNotice=null;b.active=u.id;b.phase='aim';b.side=0;b.transition=0;b.turnAge=1;u.acted=false;u.stun=0;u.stunnedRound=-1;
                        const ready=HonroInteractions.eligibility(a,r);if(!ready.ok)throw Error(ready.reason);
                        const used=HonroInteractions.use(a,r);if(a.dialogue)HonroStory.finish(a,false);return {used,holder:b.honroState.ritual?.holderId};}""")
                    assert result['used'] and result['holder']=='p-mage',result
                p.wait_for_function(f"HonroApp.scene.fallOpening==={1 if mode=='held' else 0}")
                p.wait_for_function("""()=>{const a=HonroApp;if(a.dialogue){HonroStoryStaging.skipMotion?.(a);HonroStory.finish(a,false);return false;}return !HonroStory.turnPaused(a)}""")
                # Allow native equipment notices to complete without touching the DOM.
                p.wait_for_function("""()=>![...document.querySelectorAll('#equipment-acquired,.toast,.honro-toast')].some(n=>n.offsetHeight&&getComputedStyle(n).opacity>.05)""")
                # The ordinary interaction queues its spoken reply after the turn
                # change. Settle both the model and the rendered dialogue control.
                p.wait_for_timeout(500)
                for _ in range(12):
                    button=p.locator('[data-action=dialogue-skip]:visible')
                    if button.count():button.first.click(force=True)
                    elif not p.evaluate('!!HonroApp.dialogue'):break
                    p.wait_for_timeout(100)
                p.wait_for_function("""()=>!HonroApp.dialogue&&!document.querySelector('[data-action=dialogue-skip]')?.getClientRects().length""")
                p.evaluate('restoreView()')
                p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
                report[mode]=p.evaluate("""()=>{const a=HonroApp,s=a.scene,b=a.engine.b;const origin=s.screenPoint(b.tvWaterCourses.center.x,b.tvWaterCourses.center.y);return {origin,viewport:s.viewport,camera:[s.cx,s.cy],zoom:s.zoomLevel,held:!!b.honroState.ritual?.active,curtain:s.fallOpening};}""")
                p.screenshot(path=str(args.out/f'waterfall-{mode}.jpg'),type='jpeg',quality=85)
                if args.review:
                    start=p.evaluate('HonroApp.scene.time')
                    p.wait_for_function('t=>HonroApp.scene.time>t+.24',arg=start)
                    p.screenshot(path=str(args.out/f'waterfall-{mode}-motion.jpg'),type='jpeg',quality=85)
                    report[mode]['dt']=p.evaluate('HonroApp.scene.time')-start
                if args.motion:
                    import io
                    from PIL import Image
                    info=report[mode];origin=info['origin'];vp=info['viewport']
                    left=max(0,int(origin['x']-280));top=max(0,int(origin['y']-375))
                    clip={'x':left,'y':top,'width':min(575,vp['w']-left),'height':min(710,vp['h']-top)}
                    frames=[];stamps=[]
                    for _ in range(17):
                        stamps.append(p.evaluate('HonroApp.scene.time'))
                        im=Image.open(io.BytesIO(p.screenshot(clip=clip,type='png'))).convert('RGB')
                        im.thumbnail((400,495),Image.Resampling.LANCZOS);frames.append(im)
                    ms=[max(18,round((b-a)*1000)) for a,b in zip(stamps,stamps[1:])]
                    frames[0].save(args.out/f'{mode}-running.webp',save_all=True,append_images=frames[1:],duration=ms+[ms[-1]],loop=0,quality=75,method=4)
                    report[mode]['frameTimes']=stamps
            p.evaluate('restoreView(true)')
            p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            p.screenshot(path=str(args.out/'waterfall-basin.jpg'),type='jpeg',quality=85)
            assert report['closed']['camera']==report['held']['camera'],report
        p.close()
    browser.close()
(args.out/'views.json').write_text(json.dumps(report,indent=2)+'\n')
