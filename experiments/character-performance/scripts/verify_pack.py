"""Boot the independent static package, leave the stage and resume it."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import shutil
import sys
import threading

from playwright.sync_api import sync_playwright
from benchmark import BASE_FLAGS, SW_FLAGS, VIEW, REPO

sys.path.insert(0,str(REPO/'topview/tests'))
from native_entry import enter_chapter


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass


def enter(page):
    enter_chapter(page)
    while page.locator('[data-action="dialogue-next"]:visible').count():
        page.locator('[data-action="dialogue-next"]:visible').first.click()
    page.wait_for_function('HonroApp.canInput()&&!document.querySelector("#turn-banner:not([hidden])")')


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('package',type=Path)
    parser.add_argument('out',type=Path)
    parser.add_argument('--path',default='balanced')
    args=parser.parse_args();args.out.mkdir(exist_ok=True,parents=True)
    http=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(args.package.resolve())))
    threading.Thread(target=http.serve_forever,daemon=True).start()
    root=f'http://127.0.0.1:{http.server_port}/'
    try:
        with sync_playwright() as playwright:
            browser=playwright.chromium.launch(executable_path=shutil.which('chromium'),args=BASE_FLAGS+SW_FLAGS)
            report={}
            ctx=browser.new_context(viewport=VIEW,device_scale_factor=1)
            page=ctx.new_page();errors=[];failures=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('response',lambda r:failures.append(r.url) if r.status>=400 else None)
            page.goto(root+'?characterPerf='+args.path)
            enter(page)
            page.wait_for_function("HonroTopview.characterBench.atlas.entries.has('p-archer')")
            report['before']=page.evaluate('HonroTopview.characterBench.stats()')
            if args.path=='adaptive':
                device=report['before']['device']
                assert device['skinning']==('cpu' if 'SwiftShader' in device['renderer'] else 'gpu'),device
            original=page.evaluate('''()=>{const s=HonroApp.scene,u=HonroApp.engine.unit('p-archer');
                return {x:s.cx,y:s.cy,zoom:s.zoomLevel,foot:[u.x,u.y]};}''')
            panel=page.locator('#minimap').bounding_box()
            page.mouse.click(panel['x']+.88*panel['width'],panel['y']+.2*panel['height'])
            page.wait_for_function("!HonroTopview.characterBench.present.has('p-archer')&&HonroTopview.characterBench.atlas.lastStats.count===0")
            report['outOfView']=page.evaluate('HonroTopview.characterBench.stats()')
            page.evaluate('(o)=>HonroApp.scene.placeCamera(o.x,o.y,o.zoom)',original)
            page.wait_for_function("HonroTopview.characterBench.clip('p-archer')?.name==='Idle'")
            report['backInView']=page.evaluate('''()=>{const b=HonroTopview.characterBench,u=HonroApp.engine.unit('p-archer');
                return {actual:b.clip(u.id).phase,current:b.present.get(u.id).phase,foot:[u.x,u.y]};}''')
            delta=abs(report['backInView']['actual']-report['backInView']['current'])
            assert min(delta,1-delta)<.15 and report['backInView']['foot']==original['foot'],report['backInView']
            page.locator('[data-action="pause"]').first.click()
            page.locator('#modal [data-action="rest"]:visible').click()
            page.locator('#modal [data-action="confirm-journey-launch"]:visible').click()
            page.wait_for_function("HonroApp.screen==='rest'&&HonroTopview.characterBench.atlas.lastStats.retained===0")
            report['rest']=page.evaluate('HonroTopview.characterBench.stats()')
            page.wait_for_function('performance.now()>=(HonroApp.journeyInputAfter||0)')
            page.locator('[data-action="journey-enter"]:visible').first.click()
            page.wait_for_function("HonroApp.screen==='battle'&&HonroTopview.characterBench.atlas.entries.has('p-archer')")
            report['after']=page.evaluate('HonroTopview.characterBench.stats()')
            page.screenshot(path=str(args.out/'package-resume.png'))
            assert not errors and not failures,(errors,failures)
            assert report['rest']['retained']==0 and report['after']['retained']==1,report
            ctx.close()
            # The default URL exercises the production switch with no profile/test flags.
            ctx=browser.new_context(viewport=VIEW,device_scale_factor=1)
            page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(root)
            enter(page)
            page.wait_for_function("HonroApp.scene.visibleActors.find(v=>v.u.id==='p-archer')?.art.key?.startsWith('3d|')")
            report['default']=page.evaluate('''()=>({stage:HonroApp.engine.b.honroStage, model:HonroApp.scene.visibleActors.find(v=>v.u.id==='p-archer').art.key,
                zoom:HonroApp.scene.zoomLevel,hasBenchmark:!!HonroTopview.characterBench})''')
            assert not report['default']['hasBenchmark'] and not errors,errors
            page.screenshot(path=str(args.out/'package-default.png'))
            ctx.close();browser.close()
            (args.out/'package.json').write_text(json.dumps(report,indent=2)+'\n')
            print(report['default'],'live nodes',report['before']['nodes'],'after leaving',report['rest']['nodes'])
    finally:
        http.shutdown()


if __name__=='__main__':
    main()
