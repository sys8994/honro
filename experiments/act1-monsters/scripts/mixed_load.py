"""Measure native Act I frames and per-actor output on the real 8th field."""
import argparse
import importlib.util
import json
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright
from verify_field import wait_play

ROOT=Path(__file__).resolve().parents[3]
spec=importlib.util.spec_from_file_location('render_bench',ROOT/'experiments/render-architecture/scripts/bench.py')
bench=importlib.util.module_from_spec(spec)
spec.loader.exec_module(bench)

ROSTER="""count=>{
 const a=HonroApp,e=a.engine,b=e.b,s=a.scene,spec=HonroTopview.space,projection=HonroTopview.projection;
 const start=spec.point('courtyard'),map=projection.forward(start.x,start.y);
 s.pan(0,0,true);s.manual=true;s.placeCamera(map.x,map.y,1.19);
 const view=s.currentLens().view,spots=[];
 for(let y=view.y+92;y<view.bottom-60;y+=36){
   for(let x=view.x+58;x<view.right-58;x+=46){
     const p=projection.inverse(x,y);
     if(spec.legal(p,42)&&spec.supportAt?.(p)?.id!=='s8-west-walk')spots.push(p);
   }
 }
 if(spots.length<count)throw Error('Only '+spots.length+' test positions fit');
 const atIds=b.units.filter(u=>u.side===0&&!u.summoned).slice(0,3);
 const actors=b.units.filter(u=>u.side===1&&!u.honroObjectiveTarget);
 const chosen=[...atIds];
 for(let i=0;i<count-atIds.length;i++){
   const u=structuredClone(actors[i%actors.length]);
   u.id='qa-act1-'+i;u.moving=0;u.aiAim=null;u.honroMonsterWindup=null;
   u.moveLeft=Math.max(200,u.moveLeft??0);
   chosen.push(u);
 }
 chosen.forEach((u,i)=>{
   const p=spots[i];u.x=p.x;u.y=p.y+u.h/2;u.tvHeading={x:i%3?1:-1,y:i%5===0?1:0};
 });
 b.units=chosen;
 window.fixtureWalk=chosen.filter((u,i)=>i%6===0&&!u.fixed);
 const tick=e.tick;
 e.tick=function(dt){
   for(const u of window.fixtureWalk){
     if(!u.dead)e.walkVector(u,u.tvHeading.x,.12,dt);
   }
   return tick.call(this,dt);
 };
 return {layout:'legal ground fixture',units:chosen.map(u=>u.id),home:atIds.length,kindCount:new Set(chosen.map(v=>v.honroType)).size};
}"""


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base')
    parser.add_argument('out',type=Path)
    parser.add_argument('--counts',type=int,nargs='+',default=[24,48])
    parser.add_argument('--reps',type=int,default=2)
    parser.add_argument('--gpu',choices=['swift','default'],default='swift')
    parser.add_argument('--browser',default=shutil.which('chromium'))
    parser.add_argument('--headed',action='store_true')
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    flags=bench.BASE_FLAGS+(bench.SW_FLAGS if args.gpu=='swift' else [])
    report={'flags':flags,'runs':[]}
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.browser,headless=not args.headed,args=flags)
        report['gpu']=browser.new_browser_cdp_session().send('SystemInfo.getInfo')['gpu']
        for count in [0,*args.counts]:
            context=browser.new_context(viewport={'width':1180,'height':760},device_scale_factor=1)
            page=context.new_page()
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(args.base,wait_until='domcontentloaded')
            page.wait_for_function('!!window.HonroApp?.profile',timeout=60000)
            page.evaluate("""async ()=>{const a=HonroApp;await HonroCampaignLoader.ensureStage(8);
              for(let i=1;i<8;i++)a.profile.cleared[i]={visits:1};a.launch(8);}""")
            page.wait_for_function('()=>window.HonroApp?.engine?.b.honroStage===8',timeout=60000)
            wait_play(page)
            page.mouse.move(150,175)
            fixture=page.evaluate(ROSTER,count) if count else {'layout':'authored positions'}
            page.wait_for_function("""n=>{const c=HonroTopview.characterBench;
               return c.subjects.length>0&&(!n||c.subjects.length===n)&&c.subjects.every(s=>s.entry);}""",arg=count)
            actual=page.evaluate('HonroTopview.characterBench.subjects.length')
            for rep in range(args.reps):
                page.wait_for_timeout(1600)
                raw=page.evaluate(bench.MEASURE,[4300,True])
                summary=bench.summarize(raw,actual)
                report['runs'].append(dict(count=actual,requested=count,fixture=fixture,rep=rep+1,summary=summary,raw=raw))
                (args.out/'raw.json').write_text(json.dumps(report,indent=2)+'\n')
                print(fixture['layout'],actual,rep+1,summary['fps'],summary['activeHz'],summary['poseAgeMs'],flush=True)
            assert not errors,errors
            page.screenshot(path=args.out/('authored.png' if count==0 else f'{count}.png'))
            context.close()
        browser.close()


if __name__=='__main__':
    main()
