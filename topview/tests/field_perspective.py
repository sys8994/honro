"""Inspect native fields at fixed camera positions, four lenses and three viewports."""
import argparse
import base64
import subprocess
import tempfile
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from review_campaign_terrain import open_stage

cli=argparse.ArgumentParser()
cli.add_argument('--base',required=True)
cli.add_argument('--out',type=Path,required=True)
cli.add_argument('--stages',nargs='+',type=int,default=[1,2,5,6,10])
cli.add_argument('--device',choices=['desktop','portrait','landscape'],default='desktop')
cli.add_argument('--motion',action='store_true',help='Record actual desktop drag gestures as a timestamped MP4 (requires ffmpeg).')
args=cli.parse_args()
size={'desktop':(1120,720),'landscape':(844,390),'portrait':(390,844)}[args.device]
sites={1:(820,640),2:(1160,655),5:(1795,410),6:(1040,490),10:(1255,367)}
args.out.mkdir(parents=True,exist_ok=True)
rows=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(zip(('width','height'),size)),has_touch=args.device!='desktop',is_mobile=args.device!='desktop')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    for stage in args.stages:
        open_stage(page,args.base,stage)
        for mode in ('off','weak','medium','strong'):
            x,y=sites[stage]
            sample=page.evaluate("""async ([mode,x,y])=>{
              const a=HonroApp,s=a.scene,t=HonroTopview,axis=t.projection;
              t.perspectiveStrength=mode;s.manual=true;s.goalFocus=null;s.storyFrame=null;s.storyTween=null;
              s.placeCamera(x,y,1.25);const m=t.space.map,large=m.objects.filter(o=>o.height>90&&!o.deck);
              window.inspectedObject=large.sort((a,b)=>Math.hypot(a.x*m.tileWidth-x,a.y*m.tileHeight-y)-Math.hypot(b.x*m.tileWidth-x,b.y*m.tileHeight-y))[0];
              await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
              const l=s.currentLens(),cx=s.cx,cy=s.cy,q=.35*l.h/l.k;
              const lane=[l.screen(cx,cy-q),l.screen(cx,cy+q)];
              const roundTrip=[0,26,92].flatMap(z=>[[38,24],[l.w*.5,l.h*.5],[l.w-18,l.h-25]].map(([x,y])=>{
                const v=s.world(x,y,z),p=s.screenPoint(v.x,v.y,z);return Math.hypot(x-p.x,y-p.y);
              }));
              const pane=document.querySelector('.tv-ground-map'),box=pane.parentElement.getBoundingClientRect();
              const density=parseFloat(pane.style.width)/(m.width*m.tileWidth);
              // Measure actual DOM layout. getComputedStyle serializes small
              // perspective coefficients with too few digits to zoom them back up.
              const probe=document.createElement('i');probe.style.cssText='position:absolute;width:0;height:0;pointer-events:none';pane.append(probe);
              const compositorError=Math.max(...l.corners.map(v=>{
                probe.style.left=v.x*density+'px';probe.style.top=v.y*density+'px';
                const css=probe.getBoundingClientRect(),screen=l.screen(v.x,v.y);
                return Math.hypot(css.x-box.x-screen.x,css.y-box.y-screen.y);
              }));probe.remove();
              const W=m.width*m.tileWidth,H=m.height*m.tileHeight;
              const extents=[...pane.querySelectorAll('.tv-field-exterior:not([hidden])')].map(side=>[
                parseFloat(side.style.left)/density,(parseFloat(side.style.left)+parseFloat(side.style.width))/density]);
              const bounds=l.corners.every(c=>c.y>=-.0001&&c.y<=H+.0001&&
                (c.x>=-.0001&&c.x<=W+.0001||extents.some(([min,max])=>c.x>=min&&c.x<=max)));
              if(l.opticalX!==l.w/2)throw Error('Optical center moved at a map edge');
              return {prop:window.inspectedObject?.asset,scale:lane[1].scale/lane[0].scale,roundTrip:Math.max(...roundTrip),bounds,compositorError,zoom:s.zoomLevel,targets:s.activeTargets,
                domMatrix:document.querySelector('.tv-ground-map').style.transform};
            }""",[mode,x,y])
            page.wait_for_timeout(330)
            stem=f'{args.device}-{stage:02}-{mode}'
            page.screenshot(path=args.out/(stem+'.jpg'),quality=83)
            track=[]
            for step in range(1,4):
                # Same physical landmarks from successive camera positions.
                page.evaluate('([x,y])=>HonroApp.scene.placeCamera(x,y,1.25)',[x+step*38,y+step*7])
                page.wait_for_timeout(65)
                if mode in ('off','strong'):
                    page.screenshot(path=args.out/(stem+f'-pan{step}.jpg'),quality=74)
                track.append(page.evaluate("""()=>{const s=HonroApp.scene,m=HonroTopview.space.map,o=window.inspectedObject;
                  const at={x:o.x*m.tileWidth,y:o.y*m.tileHeight},l=s.currentLens(),t=s.sceneryMatrix(at,o,l);
                  return [l.screen(at.x,at.y),l.screen(at.x-t[2]*o.height,at.y-t[3]*o.height)];}"""))
            rows.append(dict(stage=stage,mode=mode,device=args.device,pan=track,**sample))
            assert sample['roundTrip']<.001 and sample['bounds'] and sample['compositorError']<.1, sample
        if args.motion:
            session=page.context.new_cdp_session(page)
            with tempfile.TemporaryDirectory() as temp:
                work=Path(temp)
                times=[]
                def capture(ev):
                    (work/f'{len(times):05}.jpg').write_bytes(base64.b64decode(ev['data']))
                    times.append(ev['metadata']['timestamp'])
                    session.send('Page.screencastFrameAck',{'sessionId':ev['sessionId']})
                session.on('Page.screencastFrame',capture)
                session.send('Page.startScreencast',{'format':'jpeg','quality':80,'maxWidth':900,'everyNthFrame':1})
                for mode in ('off','weak','medium','strong'):
                    page.evaluate("([m,x,y])=>{HonroTopview.perspectiveStrength=m;HonroApp.scene.placeCamera(x,y,1.25)}",[mode,*sites[stage]])
                    page.wait_for_timeout(180)
                    page.mouse.move(650,390);page.mouse.down()
                    for i in range(1,26):
                        page.mouse.move(650-i*6,390+i*1.3);page.wait_for_timeout(20)
                    page.mouse.up();page.wait_for_timeout(170)
                session.send('Page.stopScreencast')
                session.remove_listener('Page.screencastFrame',capture)
                assert len(times)>24,times
                lines=[]
                for i,t in enumerate(times):
                    lines.extend([f"file '{i:05}.jpg'",f"duration {max(.008,times[i+1]-t) if i+1<len(times) else .1:.5f}"])
                lines.append(f"file '{len(times)-1:05}.jpg'")
                (work/'frames.txt').write_text('\n'.join(lines))
                subprocess.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-i','frames.txt','-vf','fps=24,scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-crf','24','-pix_fmt','yuv420p','-movflags','+faststart',str((args.out/f'pan-{stage:02}.mp4').resolve())],check=True,cwd=work)
            session.detach()
        print(args.device,stage,'four poses inspected',flush=True)
    (args.out/(args.device+'.json')).write_text(json.dumps(dict(rows=rows,errors=errors),ensure_ascii=False))
    assert not errors,errors
