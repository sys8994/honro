"""Capture the chapter through its own title, inputs, compositor, and camera."""
import argparse
import base64
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import io
import json
from pathlib import Path
import shutil
import sys
import threading

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
REPO=ROOT.parents[1]
sys.path.insert(0,str(REPO/'topview/tests'))
from native_entry import enter_chapter

VIEW={'width':1180,'height':760}
INPUTS={'S':('ArrowDown',),'SW':('ArrowDown','ArrowLeft'),'W':('ArrowLeft',),
        'NW':('ArrowUp','ArrowLeft'),'N':('ArrowUp',),'NE':('ArrowUp','ArrowRight'),
        'E':('ArrowRight',),'SE':('ArrowDown','ArrowRight')}
READ='''()=>{
 const a=HonroApp,e=a.engine,s=a.scene,b=e.b,u=e.unit('p-archer'),p=HonroTopview.projection;
 const item=s.visibleActors.find(x=>x.u.id===u.id),rect=s.canvas.getBoundingClientRect();
 const v=s.screenPoint(u.x,u.y-u.h/2);
 return {id:u.id,stage:b.honroStage,revision:b.tvTerrainRevision,walkSpeed:u.walkSpeed,move:u.moveLeft,round:b.round,
  x:u.x,y:u.y-u.h/2,stride:u.tvStride||0,moving:u.moving,shot:b.shot||0,attack:u.anim||0,charge:!!a.charging,
  worldX:p.forward(1,0),worldY:p.forward(0,1),heroFoot:{x:v.x+rect.left,y:v.y+rect.top},
  zoom:s.zoomLevel,camera:{x:s.cx,y:s.cy},viewport:{w:rect.width,h:rect.height},
  chapter:a.screen,heading:u.tvHeading,look:item?.art?.key||null,
  transition:item?.art?.animationLabel||null,
  layer:item?.art?.art.toDataURL().split(',')[1]};
}'''


class Overlay(SimpleHTTPRequestHandler):
    def __init__(self,*args,overlay=None,**kwargs):
        self.overlay=overlay
        super().__init__(*args,directory=str(REPO),**kwargs)

    def translate_path(self,path):
        original=super().translate_path(path)
        if not self.overlay:
            return original
        rel=Path(original).relative_to(REPO)
        guess=self.overlay/rel
        return str(guess) if guess.is_file() else original

    def log_message(self,*args):
        pass


def server(overlay=None):
    res=ThreadingHTTPServer(('127.0.0.1',0),partial(Overlay,overlay=overlay))
    threading.Thread(target=res.serve_forever,daemon=True).start()
    return res


def recover_context(browser,url):
    context=browser.new_context(viewport=VIEW,device_scale_factor=1)
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url,wait_until='domcontentloaded')
    enter_chapter(page)
    for _ in range(24):
        n=page.locator('[data-action=dialogue-next]:visible')
        if not n.count():break
        n.first.click()
    page.wait_for_function("HonroApp.canInput() && HonroApp.scene.visibleActors.some(v=>v.u.id==='p-archer')",timeout=30000)
    return context,page,errors


def record(page,dest,name,screenshot=True):
    data=page.evaluate(READ)
    layer=data.pop('layer')
    layer=Image.open(io.BytesIO(base64.b64decode(layer))).convert('RGBA')
    layer.save(dest/(name+'-actor.png'))
    box=layer.getchannel('A').point(lambda a:255 if a>=78 else 0).getbbox()
    data['actorAlphaBounds']=box
    data['wholeActorHeightCssPx']=round((box[3]-box[1])/1.6*data['zoom'],1)
    if screenshot:
        path=dest/(name+'.png')
        page.screenshot(path=str(path))
        x=round(data['heroFoot']['x']);y=round(data['heroFoot']['y'])
        with Image.open(path) as full:
            full.crop((x-184,y-164,x+184,y+73)).save(dest/(name+'-crop.png'))
    return data


def aim(page,direction):
    dx=('E' in direction)-('W' in direction)
    dy=('S' in direction)-('N' in direction)
    state=page.evaluate(READ)
    p=state['heroFoot']
    page.keyboard.down('Shift')
    page.mouse.click(p['x']+118*dx,p['y']+118*dy)
    page.keyboard.up('Shift')
    page.wait_for_timeout(82)


def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('directory',type=Path)
    cli.add_argument('--overlay',type=Path)
    cli.add_argument('--mode',choices=['ink','matte','material'],default='material')
    cli.add_argument('--move',action='store_true')
    args=cli.parse_args()
    out=args.directory
    out.mkdir(exist_ok=True,parents=True)
    http=server(args.overlay)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
        context,page,errors=recover_context(browser,f'http://127.0.0.1:{http.server_port}/?seoloShape={args.mode}')
        info={'default':record(page,out,'default')}
        aim(page,'SE')
        info['defaultSE']=record(page,out,'default-se')
        foot=info['defaultSE']['heroFoot']
        page.mouse.move(foot['x'],foot['y'])
        page.mouse.wheel(0,2400)
        page.wait_for_function("Math.abs(HonroApp.scene.zoomLevel-1.19)<.001")
        page.mouse.move(600,260)
        info['far']=record(page,out,'far')
        if args.move:
            page.mouse.move(foot['x'],foot['y'])
            page.mouse.wheel(0,-356.674943939)
            page.wait_for_timeout(150)
            page.mouse.move(600,260)
            page.keyboard.down('ArrowRight')
            page.wait_for_timeout(330)
            info['moveE']=record(page,out,'move-e')
            page.keyboard.up('ArrowRight')
            page.wait_for_timeout(230)
            info['stopE']=record(page,out,'stop-e')
        info['errors']=errors
        (out/'field.json').write_text(json.dumps(info,indent=2))
        print({k:(v['look'],v['walkSpeed'],v['zoom'],v['wholeActorHeightCssPx'],v['worldX'],v['worldY']) for k,v in info.items() if k!='errors'})
        assert not errors,errors
        context.close()
        browser.close()
    http.shutdown()


if __name__=='__main__':
    main()
