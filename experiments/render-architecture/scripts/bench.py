"""Isolate the world and atlas renderers, then profile the native chapter."""
import argparse
import json
from pathlib import Path
import shutil
import sys

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
REPO=ROOT.parents[1]
sys.path.insert(0,str(ROOT.parent/'character-performance/scripts'))
from benchmark import BASE_FLAGS, SW_FLAGS, HISTORIC_FLAGS, recover_context, server, rounded

MEASURE="""([ms,native])=>new Promise(resolve=>{
 const b=native?HonroTopview.characterBench:null,scene=native?HonroApp.scene:null;
 const stamps=new Map(),events=[],intervals=[],gpu=[],cpu=[],ages=[],gaps=[];
 let shots=0,echoes=0;
 const old=scene?.render;
 let start=null,last=null,first=null;
 if(scene)scene.render=function(...args){
   const begin=performance.now(),result=old.apply(this,args);
   if(start==null)return result;
   const clock=performance.now(),s=b.stats();
   cpu.push({frameMs:clock-begin,poseMs:s.poseMs,gpuSubmitMs:s.submitMs,inboxMs:s.queuedMs,publishMs:s.publishMs,
     renderWallMs:s.renderWallMs,latencyMs:s.latencyMs,skinMs:s.cpuSkinMs,artMs:s.artMs,passes:s.passes});
   gpu.push(...s.gpuSamples);
   for(const [id,c] of b.present){
     const e=c.entry;if(!e)continue;
     shots++;ages.push(clock-e.sampledAt*1000);
     const duplicate=stamps.get(id)===e.stamp;if(duplicate)echoes++;
     stamps.set(id,e.stamp);
     const phase=Math.abs(c.phase-e.phase),loop=c.clip==='Idle'||c.clip==='Walk';
     if(c.clip===e.clip)gaps.push(loop?Math.min(phase,1-phase):phase);
     if(!duplicate)events.push({id,at:clock,age:clock-e.sampledAt*1000,clip:e.clip,phase:e.phase,state:c.clip,
       afterReady:e.readyAt==null?null:Math.max(0,clock-e.readyAt)});
   }
   return result;
 };
 function step(t){
   if(start===null){
     start=last=t;first=native?b.atlas.serial:bench.reset();
     if(native)for(const [id,subject] of b.present)if(subject.entry)stamps.set(id,subject.entry.stamp);
     requestAnimationFrame(step);return;
   }
   intervals.push(t-last);last=t;
   const s=native?null:bench.stats();
   if(s){events.push(...s.presentation);ages.push(...s.ageSamples);gpu.push(...s.gpuSamples);shots=s.shots;echoes=s.echoes;cpu.push({
     poseMs:s.poseMs??s.setupMs,gpuSubmitMs:s.submitMs,inboxMs:s.queuedMs,publishMs:s.publishMs,
     renderWallMs:s.renderWallMs,latencyMs:s.latencyMs,skinMs:s.cpuSkinMs,passes:s.passes});}
   if(t-start<ms){requestAnimationFrame(step);return;}
   if(scene)scene.render=old;
   resolve({wall:t-start,intervals,events,gpu,cpu,ages,gaps,shots,echoes,
     generated:(native?b.atlas.serial:s.completed)-first,last:native?b.stats():s,
     heap:performance.memory?.usedJSHeapSize??null,
     request:native&&b.atlas.lastRequest?{actors:b.atlas.lastRequest.subjects.length,
       live:b.atlas.lastRequest.live.length,jsonBytes:new TextEncoder().encode(JSON.stringify(b.atlas.lastRequest)).length,
       pending:b.atlas.pending}:null});
 }
 requestAnimationFrame(step);
})"""


def summarize(data,count):
    freqs={}
    for row in data['events']:
        freqs[row['id']]=freqs.get(row['id'],0)+1
    active={row['id'] for row in data['events'] if row['clip']!='Idle'}
    rates=[freqs.get(i,0)*1000/data['wall'] for i in freqs]
    rates.extend([0]*(count-len(rates)))
    return {
        'fps':round(1000*len(data['intervals'])/data['wall'],2),
        'frameMs':[rounded(data['intervals'],v) for v in (.5,.95,.99)],
        'batchesHz':round(1000*data['generated']/data['wall'],2),
        'actorHz':rounded(rates),
        'activeHz':rounded([freqs[i]*1000/data['wall'] for i in active]),
        'poseAgeMs':[rounded([e['age'] for e in data['events'] if e['age'] is not None],v) for v in (.5,.95)],
        'phaseGap':rounded(data.get('gaps',[]),.95),
        'displayAgeP95':rounded([x for x in data.get('ages',[]) if x is not None],.95),
        'bitmapToPaintP95':rounded([x['afterReady'] for x in data['events'] if x.get('afterReady') is not None],.95),
        'repeatFraction':round(data.get('echoes',0)/data['shots'],3) if data.get('shots') else None,
        'gpuMs':rounded(data['gpu']),
        'cpuMs':{k:rounded([e[k] for e in data['cpu'] if e.get(k) is not None]) for k in data['cpu'][0]} if data['cpu'] else {},
    }


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('out',type=Path)
    ap.add_argument('--paths',nargs='+',default=['A','B','C'])
    ap.add_argument('--counts',nargs='+',type=int,default=[24])
    ap.add_argument('--scenarios',nargs='+',default=['walk'])
    ap.add_argument('--reps',type=int,default=3)
    ap.add_argument('--ms',type=int,default=3100)
    ap.add_argument('--warm',type=int,default=1400)
    ap.add_argument('--gpu',choices=['default','swift'],default='swift')
    args=ap.parse_args();args.out.mkdir(parents=True,exist_ok=True)
    flags=BASE_FLAGS+(SW_FLAGS+HISTORIC_FLAGS if args.gpu=='swift' else [])
    data={'flags':flags,'runs':[]}
    http=server()
    url=f'http://127.0.0.1:{http.server_port}'
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=flags)
            dev=browser.new_browser_cdp_session()
            info=dev.send('SystemInfo.getInfo')
            data['device']=info.get('gpu');data['browser']=browser.version
            for path in args.paths:
                native=path in ('C','C-cpu')
                if native:
                    cx,page,errors=recover_context(browser,url+'/?characterPerf='+('cpu-test' if path=='C-cpu' else 'balanced'))
                    page.wait_for_function("!document.querySelector('#turn-banner:not([hidden])')")
                    page.mouse.move(30,120)
                else:
                    cx=browser.new_context(viewport={'width':1180,'height':760},device_scale_factor=1)
                    page=cx.new_page();errors=[]
                    page.on('pageerror',lambda e:(errors.append(str(e)),print(e,flush=True)))
                    page.goto(url+'/experiments/render-architecture/bench.html?mode='+path)
                    page.wait_for_function('!!window.bench')
                for scenario in args.scenarios:
                    for count in args.counts:
                        if native:
                            page.evaluate("v=>HonroTopview.characterBench.set(v)",dict(count=count,clip='Idle' if scenario=='mixed' else 'Walk',mixMotion=scenario=='mixed',frozen=scenario=='static',model='seolo' if scenario=='single' else 'mix'))
                            page.wait_for_function("n=>HonroTopview.characterBench.subjects.length===n&&HonroTopview.characterBench.subjects.every(s=>s.entry)",arg=count)
                        else:
                            page.evaluate('v=>bench.set(v)',dict(count=count,scenario=scenario,single=scenario=='single'))
                            page.wait_for_function('bench.stats().ready')
                        for rep in range(args.reps):
                            page.wait_for_timeout(args.warm)
                            raw=page.evaluate(MEASURE,[args.ms,native])
                            result=summarize(raw,count)
                            print(path,scenario,count,rep,result,flush=True)
                            data['runs'].append(dict(path=path,scenario=scenario,count=count,rep=rep,summary=result,raw=raw))
                            (args.out/'raw.json').write_text(json.dumps(data))
                        if scenario=='static' and count in (4,24):
                            page.screenshot(path=str(args.out/f'{path}-{count}.png'))
                assert not errors,errors
                cx.close()
            browser.close()
    finally:
        http.shutdown()


if __name__=='__main__':main()
