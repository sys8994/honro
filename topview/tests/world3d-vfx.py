"""Capture and measure the actual Full 3D Yeonmok projectile renderer."""
import argparse
import json
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--base',required=True)
parser.add_argument('--out',type=Path,required=True)
parser.add_argument('--helpers',type=Path,default=Path(__file__).parent)
parser.add_argument('--cases',default='A01,A15,M01,M06,M02,M04,M11,M07,S04,S09,S12,O01,O16')
parser.add_argument('--view',choices=['candidate','baseline'],default='candidate')
parser.add_argument('--night',action='store_true')
parser.add_argument('--rotate',type=float,default=0)
parser.add_argument('--zoom',type=float,default=1.32)
parser.add_argument('--bench',action='store_true')
parser.add_argument('--video',action='store_true')
parser.add_argument('--fast',type=int,default=1)
parser.add_argument('--population',type=int,default=7)
args=parser.parse_args()
sys.path.insert(0,str(args.helpers))
from native_entry import enter_chapter
from world3d_review import ready

args.out.mkdir(parents=True,exist_ok=True)
script=Path(__file__).with_suffix('.js').read_text(encoding='utf-8')
args_url=f'?vfx={int(args.view=="candidate")}'
if args.night:
    args_url+='&look=night'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=[
        '--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader',
        '--disk-cache-size=2097152','--disable-gpu-shader-disk-cache',
    ])
    video={'record_video_dir':args.out,'record_video_size':{'width':760,'height':490}} if args.video else {}
    page=browser.new_page(viewport={'width':1180,'height':760},**video)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('console',lambda event:errors.append(event.text) if event.type in ('error','warning') and ('THREE' in event.text or 'projectile models unavailable' in event.text or 'Error:' in event.text) else None)
    page.goto(args.base+args_url,wait_until='domcontentloaded')
    enter_chapter(page)
    ready(page)
    try:
        page.wait_for_function('HonroApp.scene?.worldStats?.frame > 0',timeout=16000)
    except Exception as error:
        raise RuntimeError(errors[:8]) from error
    page.evaluate(script)
    result={}
    for skill in args.cases.split(','):
        setup=page.evaluate('([id,o])=>vfxStage(id,o)',[skill,{'population':args.population,'rotate':args.rotate,'zoom':args.zoom,'watch':True}])
        assert setup['assets']==(args.view=='candidate'),(setup,errors)
        n=round(setup['frame']*120)
        samples=[]
        start=page.evaluate('performance.now()')
        if args.bench:
            # Camera and actor population are identical between the two render paths.
            # Tick with fixed substeps and sample presentation at the same simulated ages.
            page.evaluate('n=>vfxTrial.step(n)',n)
            samples=page.evaluate('''async fast=>{
              const frames=[];
              let previous;
              for(let i=0;i<13;i++){
                const now=await new Promise(requestAnimationFrame);
                vfxTrial.step(fast*2);
                const f=vfxTrial.draw(1/60);
                if(previous!==undefined)frames.push({...f,interval:now-previous});
                previous=now;
              }
              return frames;
            }''',args.fast)
        elif args.video:
            # Replay live simulation positions through the native renderer at review speed.
            # Images are taken separately, with the video recorder disabled.
            samples=page.evaluate('''async n=>{
              const frames=[];
              for(let i=0;i<n+45;i+=4){
                await new Promise(requestAnimationFrame);
                vfxTrial.step(Math.min(4,n+45-i));
                frames.push(vfxTrial.draw(1/30));
              }
              return frames;
            }''',n)
        else:
            partial=page.evaluate('''n=>{
              const live=[];
              for(let i=0;i<n;i+=4){vfxTrial.step(Math.min(4,n-i));live.push(vfxTrial.draw(1/30));}
              return live;
            }''',n)
            samples=partial
            # The fixture stops the native frame callback. Keep presenting the
            # held simulation frame so the compositor can service the screenshot.
            page.evaluate('window.vfxCapture=setInterval(()=>vfxTrial.draw(0),150)')
            try:
                page.screenshot(path=args.out/f'{skill}.jpg',type='jpeg',quality=86,timeout=60000)
            finally:
                page.evaluate('clearInterval(window.vfxCapture)')
        capture=page.evaluate('vfxTrial.receipt()')
        # Finish from the same actual cast to compare damage, terrain contacts and RNG.
        terminal=page.evaluate('()=>{vfxTrial.step(440);return vfxTrial.receipt();}')
        result[skill]={'setup':setup,'capture':capture,'terminal':terminal,'samples':samples,
                       'wallMs':page.evaluate('performance.now()')-start}
        print(skill,setup['assets'],len(capture['trace']),len(terminal['contacts']),flush=True)
    video_handle=page.video
    page.context.close()
    if video_handle:
        path=video_handle.path()
        os.replace(path,args.out/'flight.webm')
    browser.close()
    (args.out/'receipt.json').write_text(json.dumps({'cases':result,'errors':errors,'view':args.view,'population':args.population,'fast':args.fast},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    assert not errors,errors
