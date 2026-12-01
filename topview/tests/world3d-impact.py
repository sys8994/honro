"""Capture genuine hit frames from Yeonmok's public 3D practice entry."""
import argparse
import json
import os
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright

cli=argparse.ArgumentParser(description=__doc__)
cli.add_argument('--base',required=True)
cli.add_argument('--out',type=Path,required=True)
cli.add_argument('--cases',default='ground,wall,air,ice,bolt,sky,burst,spirit,arrow,iron,sword,stake,qi,melee,spread')
cli.add_argument('--baseline',action='store_true')
cli.add_argument('--vfx5',action='store_true',help='Compare with the VFX-4 presentation using the same cast')
cli.add_argument('--rank',type=int,choices=range(1,9))
cli.add_argument('--vfx4',action='store_true',help='Compare with the integrated VFX-3 renderer and no camera impact')
cli.add_argument('--no-shake',action='store_true')
cli.add_argument('--look',choices=['night','noon','cave'])
cli.add_argument('--vfx3',action='store_true',help='Compare with the integrated VFX-2 renderer')
cli.add_argument('--night',action='store_true')
cli.add_argument('--rotate',type=float,default=0)
cli.add_argument('--zoom',type=float,default=1.66)
cli.add_argument('--population',type=int,default=7)
cli.add_argument('--bench',action='store_true')
cli.add_argument('--video',action='store_true')
cli.add_argument('--encoder',default=os.environ.get('FFMPEG','ffmpeg'))
args=cli.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
if args.vfx5:
    url=args.base+('?vfx5=0' if args.baseline else '?vfx5=1')
    if args.no_shake:url+='&shake=0'
elif args.vfx4:
    url=args.base+('?vfx4=0&shake=0' if args.baseline else '?vfx4=1')
    if args.no_shake and not args.baseline:
        url+='&shake=0'
elif args.vfx3:
    url=args.base+('?vfx3=0' if args.baseline else '?vfx3=1')
else:
    url=args.base+'?vfx3=0'+('&impact=baseline' if args.baseline else '')
if args.night or args.look:
    url+='&look='+('night' if args.night else args.look)

def picture(page, path=None):
    return page.screenshot(path=path,type='jpeg',quality=84,timeout=30000)

with sync_playwright() as pw:
    flags=['--use-angle=d3d11'] if os.name=='nt' else []
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=[
        '--disk-cache-size=2097152','--disable-gpu-shader-disk-cache',*flags])
    page=browser.new_page(viewport={'width':1180,'height':760})
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.on('console',lambda event:errors.append(event.text) if event.type=='error' and 'THREE' in event.text else None)
    page.goto(url,wait_until='domcontentloaded')
    page.locator('.honro-title [data-action=training]').click(timeout=60000)
    page.wait_for_function('HonroApp.scene?.worldStats.frame>1',timeout=60000)
    page.locator('[data-training-action=apply]').click(timeout=30000)
    here=Path(__file__).parent
    for script in ('world3d-vfx.js','world3d-impact-cases.js'):
        page.evaluate((here/script).read_text(encoding='utf8'))

    writer=None
    if args.video:
        writer=subprocess.Popen([args.encoder,'-hide_banner','-loglevel','error','-y',
            '-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','pipe:0',
            '-vf','scale=960:618','-c:v','libvpx','-b:v','1400k','-an',
            str(args.out/'impact.webm')],stdin=subprocess.PIPE,
            creationflags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0)

    result={}
    for name in args.cases.split(','):
        setup=page.evaluate('o=>stageImpact(...o)',[name,args.population,args.rotate,args.zoom,args.rank])
        # Locate the first genuine contact or melee hit, then replay the same cast.
        mark={'step':setup['startAt'],'fixedSample':True} if 'startAt' in setup else page.evaluate('''anchor=>{
          const find=()=>anchor?vfxTrial.impactEvents.find(e=>e.name===anchor):
            vfxTrial.contactDetails[0]??vfxTrial.impactEvents[0];
          for(let i=0;i<480&&!find();i++)vfxTrial.step(1);
          return find();}''',setup.get('anchor'))
        assert mark,(name,errors)
        if args.bench:
            page.evaluate("()=>{for(let i=0;i<6;i++){vfxTrial.step(10);vfxTrial.draw(1/12);}}")
        page.evaluate('o=>stageImpact(...o)',[name,args.population,args.rotate,args.zoom,args.rank])
        capture=[]
        frame=mark['step']+1
        if args.bench:
            capture=page.evaluate('''async ({mark,linger})=>{
              const frames=[],queries=[];
              // Same async timer used by the existing Radeon world renderer comparison.
              const gl=document.querySelector('.tv-world3d').getContext('webgl2');
              const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
              const read=()=>{
                if(!timer)return;
                if(gl.getParameter(timer.GPU_DISJOINT_EXT)){
                  for(const [query] of queries.splice(0))gl.deleteQuery(query);
                  return;
                }
                while(queries.length&&gl.getQueryParameter(queries[0][0],gl.QUERY_RESULT_AVAILABLE)){
                  const [query,frame]=queries.shift();
                  frame.gpu=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;
                  gl.deleteQuery(query);
                }
              };
              const preroll=Math.max(0,mark-24);
              for(let i=0;i<preroll;i+=6){const n=Math.min(6,preroll-i);vfxTrial.step(n);vfxTrial.draw(n/120);}
              let last;
              for(let i=preroll;i<mark+linger;i+=2){
                const stamp=await new Promise(requestAnimationFrame);
                const before=performance.now();
                vfxTrial.step(2);
                const simulation=performance.now()-before;
                read();
                const query=timer&&last!==undefined&&frames.length%4===0&&queries.length<6?gl.createQuery():null;
                if(query)gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
                const f={step:i+2,...vfxTrial.draw(1/60),simulation,interval:stamp-last};
                if(query){gl.endQuery(timer.TIME_ELAPSED_EXT);queries.push([query,f]);}
                if(last!==undefined)frames.push(f);
                last=stamp;
              }
              vfxTrial.step(420);
              for(let i=0;i<6&&queries.length;i++){await new Promise(requestAnimationFrame);read();}
              for(const [query] of queries)gl.deleteQuery(query);
              return frames;
            }''',{'mark':frame,'linger':setup['linger']})
        elif writer:
            start=max(0,frame-42)
            page.evaluate('n=>{vfxTrial.step(n);vfxTrial.draw(0)}',start)
            for tick in range(start,frame+min(setup['linger'],149),5):
                if tick!=start:
                    page.evaluate('()=>{vfxTrial.step(5);vfxTrial.draw(1/24)}')
                writer.stdin.write(picture(page))
            page.evaluate('vfxTrial.step(440)')
        else:
            last=0
            for label,offset in setup['stills']:
                tick=max(0,frame+offset)
                page.evaluate('''count=>{for(let i=0;i<count;i+=2){
                  const n=Math.min(2,count-i);vfxTrial.step(n);vfxTrial.draw(n/120);}}
                ''',tick-last)
                page.evaluate('window.holdImpact=setInterval(()=>vfxTrial.draw(0),125)')
                try:
                    picture(page,args.out/f'{label}.jpg')
                    capture.append({'label':label,'step':tick,
                                    **page.evaluate('()=>({vfx:vfxTrial.stat().flightVfx,trace:vfxTrial.trace()})')})
                finally:
                    page.evaluate('clearInterval(window.holdImpact)')
                last=tick
            page.evaluate('vfxTrial.step(440)')
        result[name]={'setup':setup,'first':mark,'terminal':page.evaluate('impactReceipt()'),'samples':capture}
        print(name,mark.get('target'),mark['step'],len(result[name]['terminal']['fx']),flush=True)
    if writer:
        writer.stdin.close()
        assert writer.wait(timeout=40)==0
    data={'baseline':args.baseline,'night':args.night,'population':args.population,
          'viewport':[1180,760],'dpr':1,'rank':args.rank,'cases':result,'errors':errors}
    (args.out/'receipt.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    browser.close()
    assert not errors,errors
