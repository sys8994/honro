"""Capture and measure the actual Full 3D Yeonmok projectile renderer."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--base',required=True)
parser.add_argument('--out',type=Path,required=True)
parser.add_argument('--helpers',type=Path,default=Path(__file__).parent)
parser.add_argument('--cases',default='A01,A15,M01,M06,M02,M04,M11,M07,M12,S04,S09,S12,O01,O16')
parser.add_argument('--view',choices=['candidate','baseline'],default='candidate')
parser.add_argument('--night',action='store_true')
parser.add_argument('--rotate',type=float,default=0)
parser.add_argument('--zoom',type=float,default=1.32)
parser.add_argument('--bench',action='store_true')
parser.add_argument('--temporal',action='store_true')
parser.add_argument('--damage',action='store_true')
parser.add_argument('--gpu',action='store_true',help='Use the native GPU if Chromium exposes it')
parser.add_argument('--video',action='store_true')
parser.add_argument('--encoder',default=os.environ.get('FFMPEG','ffmpeg'))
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
    render_flags=(['--use-angle=d3d11'] if os.name=='nt' else []) if args.gpu else [
        '--use-angle=swiftshader','--enable-unsafe-swiftshader']
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=[
        '--no-sandbox','--disk-cache-size=2097152','--disable-gpu-shader-disk-cache',*render_flags,
    ])
    page=browser.new_page(viewport={'width':1180,'height':760})
    writer=None
    if args.video:
        writer=subprocess.Popen([args.encoder,'-hide_banner','-loglevel','error','-y',
            '-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','pipe:0',
            '-vf','scale=960:618','-an','-c:v','libvpx','-b:v','1150k',
            str(args.out/'flight.webm')], stdin=subprocess.PIPE,
            creationflags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0)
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
        setup=page.evaluate('([id,o])=>vfxStage(id,o)',[skill,{'population':args.population,'rotate':args.rotate,'zoom':args.zoom,'watch':True,'damage':args.damage}])
        assert setup['assets']==(args.view=='candidate'),(setup,errors)
        n=round(setup['frame']*120)
        samples=[]
        start=page.evaluate('performance.now()')
        if args.bench:
            # Camera and actor population are identical between the two render paths.
            # Tick with fixed substeps and sample presentation at the same simulated ages.
            page.evaluate('''n=>{for(let i=0;i<n;i+=12){
              const steps=Math.min(12,n-i);vfxTrial.step(steps);vfxTrial.draw(steps/120);
            }}''',n)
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
        elif writer:
            # Each encoded frame comes from the native game canvas and HUD. Fixed-step
            # playback avoids timing jitter in the software-rendered capture.
            for frame in range(0,n+(65 if skill=='O01' else 33),5):
                if frame:
                    samples.append(page.evaluate('()=>{vfxTrial.step(5);return vfxTrial.draw(1/24);}'))
                else:
                    samples.append(page.evaluate('vfxTrial.draw(0)'))
                writer.stdin.write(page.screenshot(type='jpeg',quality=80))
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
    temporal=page.evaluate('vfxTemporal()') if args.temporal else None
    if writer:
        writer.stdin.close()
        if writer.wait(timeout=30):
            raise RuntimeError('The native frame encoder failed')
    browser.close()
    (args.out/'receipt.json').write_text(json.dumps({'cases':result,'errors':errors,'view':args.view,'population':args.population,'fast':args.fast,'temporal':temporal},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    assert not errors,errors
