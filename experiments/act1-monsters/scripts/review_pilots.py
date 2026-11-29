"""Capture real field units at matched camera and motion phases for visual review."""
import argparse
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import json
from pathlib import Path
import random
import threading

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]


class Quiet(SimpleHTTPRequestHandler):
    def __init__(self,*args,glbs=None,**kwargs):
        self.glbs=glbs
        super().__init__(*args,**kwargs)

    def translate_path(self,path):
        actual=Path(super().translate_path(path))
        if self.glbs and actual.parent==ROOT/'topview/assets/characters3d':
            candidate=self.glbs/actual.name
            if candidate.is_file():return str(candidate)
        return str(actual)

    def log_message(self, *args):
        pass


def capture(page, output, label, baseline):
    page.evaluate("""baseline=>{
      const c=HonroTopview.characterBench, render=c.art.bind(c);
      window.honroPilot={handles:c.handles.bind(c),creature:c.creature.bind(c),case:null};
      if(baseline){c.handles=u=>u.side!==1&&window.honroPilot.handles(u);
        c.art=id=>HonroApp.engine.unit(id)?.side===1?undefined:render(id);}
      c.creature=function(u,...args){
        const pose=window.honroPilot.creature(u,...args), current=window.honroPilot.case;
        return current?.id===u.id?{...pose,clip:current.clip,phase:current.phase}:pose;
      }
    }""", baseline)
    cases = [('Idle',0), ('Walk',.08), ('Walk',.33), ('Walk',.58), ('Walk',.83), ('Attack',.36)]
    result = []
    for model in ('hound','crow'):
        unit = page.evaluate("""async name=>{
          const {actorKind}=await import(new URL('topview/src/body.mjs',document.baseURI));
          return HonroApp.engine.b.units.find(u=>u.side===1&&actorKind(u)===name).id;
        }""", model)
        for index,(clip,phase) in enumerate(cases):
            page.evaluate("""({id,clip,phase,index,baseline})=>{
              const s=HonroApp.scene,e=HonroApp.engine,u=e.unit(id),p=HonroTopview.projection.forward(u.x,u.y-u.h/2);
              s.pan(0,0,true);s.manual=true;s.placeCamera(p.x,p.y-18,index===0?1.7:1.19);
              window.honroPilot.case={id,clip,phase}; u.tvHeading={x:-1,y:0};
              if(baseline){u.tvStride=42*index;u.moving=clip==='Walk'?10:0;u.anim=clip==='Attack'?2:0;}
            }""",dict(id=unit,clip=clip,phase=phase,index=index,baseline=baseline))
            if not baseline:
                page.wait_for_function("""([id,clip,phase])=>{const a=HonroTopview.characterBench.clip(id);
                    return a?.name===clip&&Math.abs(a.phase-phase)<.001;}""",arg=[unit,clip,phase])
            else:page.wait_for_timeout(160)
            out=output/f'{label}-{model}-{index}.png'
            page.locator('#battlecanvas').screenshot(path=out)
            info=page.evaluate("""id=>{
              const a=HonroApp.scene.visibleActors.find(v=>v.u.id===id),s=HonroApp.scene,l=s.currentLens();
              const [m,,b,d,x,y]=a.matrix,k=l.screen(m*a.at.x+b*a.at.y+x,d*a.at.y+y);
              return {key:a.art.key,x:k.x,y:k.y,k:s.zoomLevel};
            }""",unit)
            result.append(dict(model=model,label=label,id=unit,clip=clip,phase=phase,**info))
    return result


def boards(output, results):
    for model in ('hound','crow'):
        width,height=240,149
        sheet=Image.new('RGB',(2*(width+10)+10,6*(height+25)+10),'#363c36')
        pen=ImageDraw.Draw(sheet)
        for j,label in enumerate('AB'):
            matched=[r for r in results if r['model']==model and r['label']==label]
            for i,row in enumerate(matched):
                pic=Image.open(output/f'{label}-{model}-{i}.png')
                x=round(row['x']-width/2); y=round(row['y']-101)
                cx,cy=10+j*(width+10),8+i*(height+25)
                sheet.paste(pic.crop((x,y,x+width,y+height)),(cx,cy+16))
                pen.text((cx,cy),f"{label}   {row['clip']} {row['phase']:.2f}  {row['k']}x",fill='white')
        sheet.save(output/(model+'.jpg'),quality=94,subsampling=0)


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('out',type=Path)
    ap.add_argument('--glb-dir',type=Path)
    args=ap.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    modes=[True,False]
    random.Random(4).shuffle(modes)
    http=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=ROOT,glbs=args.glb_dir))
    threading.Thread(target=http.serve_forever,daemon=True).start()
    result=[]
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=[
                '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            for label,baseline in zip('AB',modes):
                context=browser.new_context(viewport={'width':1180,'height':760},reduced_motion='reduce')
                page=context.new_page()
                errors=[]
                page.on('pageerror',lambda exc:(errors.append(str(exc)),print(exc,flush=True)))
                page.goto(f'http://127.0.0.1:{http.server_port}/?characterPerf=adaptive',wait_until='domcontentloaded')
                page.wait_for_function('!!window.HonroApp?.profile',timeout=45000)
                page.evaluate('HonroApp.launch(1)')
                page.wait_for_function('!!window.HonroApp?.scene?.currentLens&&!!window.HonroTopview?.characterBench',timeout=60000)
                for _ in range(20):
                    skip=page.locator('[data-action=dialogue-skip]:visible')
                    if not skip.count():break
                    skip.first.click(force=True)
                page.mouse.move(35,122)
                result.extend(capture(page,args.out,label,baseline))
                if errors:raise RuntimeError(errors)
                context.close()
            browser.close()
    finally:
        http.shutdown()
    boards(args.out,result)
    (args.out/'captures.json').write_text(json.dumps(result,indent=2))


if __name__=='__main__':
    main()
