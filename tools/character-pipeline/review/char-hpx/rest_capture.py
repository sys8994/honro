import argparse
from base64 import b64decode
import json
import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

cli=argparse.ArgumentParser()
cli.add_argument('url'); cli.add_argument('out',type=Path)
cli.add_argument('--seconds',type=float,default=65)
cli.add_argument('--diagnostics',action='store_true')
cli.add_argument('--stepped',action='store_true')
args=cli.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(Path(os.environ.get('CHAR_HPX_REPO',Path.cwd()))/'topview/tests'))
from ui3a_review import press, settle_rest

if args.stepped:
    sys.path.insert(0,os.environ['CHAR_HPX_PRIOR'])
    from native_presentation import CLOCK

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    options=dict(viewport={'width':1040,'height':720},device_scale_factor=.65,record_video_dir=args.out)
    context=browser.new_context(**options)
    if args.diagnostics:
        context.add_init_script('''window.__charHpxRest={frames:[],marks:{},pose(entry){
          return Object.fromEntries(['head','neck_01','spine_01','spine_02','pelvis','Bow','Nock'].map(name=>{
            const b=entry.rig.getObjectByName(name);return [name,b&&[...b.quaternion.toArray(),...b.position.toArray()]];
          }));
        }};''')
    page=context.new_page()
    page.set_default_timeout(85000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    def shot(name):
        page.screenshot(path=args.out/(name+'.jpg'),quality=94,timeout=85000)
    def mark(name):
        if args.diagnostics:
            page.evaluate('(n)=>__charHpxRest.marks[n]=performance.now()',name)
    def capture_gesture(scene):
        control='[data-action=dialogue-next]:visible' if scene=='arrival' else '.rest-talk-bubble'
        box=page.locator(control).first.bounding_box()
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        cdp=context.new_cdp_session(page)
        page.evaluate(CLOCK)
        try:
            page.wait_for_function('presentationClock.ready()',polling=40,timeout=12000)
            page.evaluate('presentationClock.pause()')
            page.mouse.click(x,y)
            fps,frames=24,53
            with TemporaryDirectory(prefix='char-hpx-dialogue-') as temporary:
                folder=Path(temporary)
                for index in range(frames):
                    page.evaluate('delta=>presentationClock.advance(delta)',1000/fps)
                    png=cdp.send('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})
                    (folder/f'{index:03d}.png').write_bytes(b64decode(png['data']))
                subprocess.run(['ffmpeg','-y','-v','error','-framerate',str(fps),'-i',str(folder/'%03d.png'),
                                '-c:v','libx264','-threads','2','-crf','16','-pix_fmt','yuv420p',
                                str(args.out/(scene+'-native-24fps.mp4'))],check=True)
                for index in (0,12,24,42,52):
                    (args.out/f'{scene}-frame-{index:03d}.png').write_bytes((folder/f'{index:03d}.png').read_bytes())
        finally:
            cdp.detach()
            page.evaluate('window.presentationClock?.resume()')
    try:
        page.goto(args.url,wait_until='domcontentloaded',timeout=90000)
        page.wait_for_function("window.HonroApp?.screen==='title'",timeout=240000)
        print('Title ready',flush=True)
        press(page,'.title-actions [data-action=rest]',False)
        opening=page.locator('#campaign-opening button[aria-label*="건너뛰기"]')
        page.wait_for_function("document.querySelector('#campaign-opening')||HonroApp.screen==='rest'")
        if opening.count():
            page.wait_for_function("document.querySelector('#campaign-opening').dataset.endingBeat!==undefined")
            page.wait_for_timeout(750)
            box=opening.bounding_box(); page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
            page.mouse.down();page.wait_for_selector('.rest-screen');page.mouse.up()
        page.wait_for_selector('.ui2-rest-view[data-ready=true]',timeout=100000)
        mark('inn-ready');shot('01-arrival')
        if args.stepped:
            page.wait_for_function("HonroApp.dialogue?.id==='rest-interlude-v1-1-tavern'")
            capture_gesture('arrival')
        settle_rest(page)
        print('Inn reached and first dialogue completed',flush=True)
        mark('seated-idle');shot('02-idle')
        if args.stepped:
            mark('diagnostic-start');capture_gesture('optional');mark('diagnostic-end')
            settle_rest(page)
        for n in range(2):
            mark(f'talk-{n}')
            press(page,'.rest-talk-bubble',False)
            page.wait_for_timeout(1600)
            shot(f'0{3+n}-talk-{n}')
            settle_rest(page)
            page.wait_for_timeout(1400)
        mark('after-dialogue');shot('05-after-dialogue')
        page.wait_for_timeout(args.seconds*1000)
        mark('idle-end');shot('06-idle-end')
    finally:
        context_video=page.video
        data=page.evaluate('window.__charHpxRest&&{frames:__charHpxRest.frames,marks:__charHpxRest.marks,seat:__charHpxRest.seat}')
        (args.out/'trace.json').write_text(json.dumps({'data':data,'errors':errors},ensure_ascii=False)+'\n')
        context.close()
        context_video.save_as(args.out/'inn.webm')
        browser.close()
    if errors: raise RuntimeError(errors)
