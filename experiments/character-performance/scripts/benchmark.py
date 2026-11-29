"""Profile normal Yeonmok frames and deterministic visual load without GPU fences."""
import argparse
import json
from pathlib import Path
import platform
import shutil
import statistics
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parents[1]
sys.path.insert(0, str(ROOT.parent / 'seolo-field/scripts'))
from field_evidence import VIEW, recover_context, server

BASE_FLAGS = ['--no-sandbox', '--disable-dev-shm-usage']
SW_FLAGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
HISTORIC_FLAGS = ['--disable-accelerated-2d-canvas', '--disable-gpu-compositing']

MEASURE = '''([duration,warm,minFrames])=>new Promise(resolve=>{
  const app=HonroApp,stage=app.scene,study=HonroTopview.characterBench,native=stage.render,appFrame=app.frame;
  const intervals=[],samples=[],gpu=[],long=[],appTimes=[];
  const observer=PerformanceObserver.supportedEntryTypes.includes('longtask')?
    new PerformanceObserver(list=>{if(start!==null)for(const r of list.getEntries())if(r.startTime>=start)long.push(r.duration);}):null;
  observer?.observe({type:'longtask'});
  let start=null,last=0,firstSerial=0;
  const before=performance.now(),heap=()=>performance.memory?.usedJSHeapSize??null;
  let firstHeap;
  app.frame=function(...args){
    const time=performance.now(),value=appFrame.apply(this,args);
    if(start!==null)appTimes.push(performance.now()-time);
    return value;
  };
  stage.render=function(...args){
    const time=performance.now();
    const value=native.apply(this,args);
    const total=performance.now()-time;
    const s=study.stats();
    if(start!==null){
      samples.push({total,poseMs:s.poseMs,setupMs:s.setupMs,submitMs:s.submitMs,
        publishMs:s.publishMs,artMs:s.artMs,artWrites:s.artWrites,passes:s.passes,poses:s.poses,
        renderWallMs:s.renderWallMs,latencyMs:s.latencyMs,queuedMs:s.queuedMs,rasterized:s.rasterized,heap:heap()});
      gpu.push(...s.gpuSamples);
    }
    return value;
  };
  function frame(at){
    if(at-before<warm){requestAnimationFrame(frame);return;}
    if(start===null){start=last=at;firstSerial=study.atlas.serial;firstHeap=heap();requestAnimationFrame(frame);return;}
    intervals.push(at-last);last=at;
    if((at-start<duration||intervals.length<minFrames)&&at-start<24000){requestAnimationFrame(frame);return;}
    stage.render=native;
    app.frame=appFrame;
    observer?.disconnect();
    const stats=study.stats(),finalHeap=heap();
    resolve({wall:at-start,intervals,samples,gpu,long,appTimes,stats,serialDelta:stats.serial-firstSerial,
      battleUnits:HonroApp.engine.b.units.length,zoom:stage.zoomLevel,heapBefore:firstHeap,heapAfter:finalHeap});
  }
  requestAnimationFrame(frame);
})'''


def quantile(values, p):
    seq=sorted(values)
    idx=(len(seq)-1)*p
    lo=int(idx)
    return seq[lo]+(seq[min(lo+1,len(seq)-1)]-seq[lo])*(idx-lo)


def rounded(values,p=.5):
    return round(quantile(values,p),3) if values else None


def summary(runs):
    out={}
    for run in runs:
        key=f"{run['path']}:{run['case']}:{run['count']}"
        out.setdefault(key,[]).append(run)
    return {key:summary_group(group) for key,group in out.items()}


def summary_group(group):
    frames=[x for run in group for x in run['intervals']]
    samples=[x for run in group for x in run['samples']]
    gpu=[x for run in group for x in run['gpu']]
    last=group[-1]['stats']
    return dict(median=rounded(frames),p95=rounded(frames,.95),p99=rounded(frames,.99),fps=round(1000/statistics.mean(frames),2),
        samples=len(frames),reps=len(group),actualModels=last['count'],draws=last['calls'],triangles=last['triangles'],
        sceneNodes=last['nodes'],bones=last['bones'],skins=last['skins'],surface=last['surface'],memory=last['memory'],
        medCpu={k:rounded([s[k] for s in samples if s.get(k) is not None]) for k in
                ('total','poseMs','setupMs','submitMs','publishMs','artMs','artWrites','poses','passes','renderWallMs','latencyMs','queuedMs','rasterized')},
        p95Cpu=rounded([s['total'] for s in samples],.95),gpuMedian=rounded(gpu),gpuSamples=len(gpu),
        cpuAppMedian=rounded([t for run in group for t in run.get('appTimes',[])]),
        cpuAppP95=rounded([t for run in group for t in run.get('appTimes',[])],.95),
        heapRangeBytes=[min(heaps),max(heaps)] if (heaps:=[s['heap'] for s in samples if s.get('heap') is not None]) else None,
        longTasks=sum(len(run['long']) for run in group),poseAtlasFps=round(sum(r['serialDelta'] for r in group)*1000/sum(r['wall'] for r in group),2))


def plans(case,count):
    plans={
        'walk':{},'static':{'frozen':True},'idle':{'clip':'Idle'},'same':{'model':'seolo'},
        'far':{},'ungraded':{'shadows':False,'grade':False},'lite':{'material':'lite'},
        'offscreen':{'placement':'offscreen'},'combat-load':{'keepHero':True,'clip':'Skill'},
        'mixed-action':{'clip':'Idle','mixMotion':True},
    }
    return {'count':count,**plans[case]}


def select_zoom(page,far):
    page.evaluate("(z)=>{const s=HonroApp.scene;s.placeCamera(s.cx,s.cy,z);}",1.19 if far else 1.70)
    page.wait_for_function('(z)=>Math.abs(HonroApp.scene.zoomLevel-z)<.001',arg=1.19 if far else 1.70)


def measure(args):
    args.output.mkdir(exist_ok=True,parents=True)
    flags=BASE_FLAGS+(SW_FLAGS if args.gpu!='default' else [])+(HISTORIC_FLAGS if args.gpu=='historic' else [])
    doc=dict(platform=platform.platform(),viewport=VIEW,dpr=1,flags=flags,cpuQuota=Path('/sys/fs/cgroup/cpu.max').read_text().strip() if Path('/sys/fs/cgroup/cpu.max').is_file() else None,runs=[])
    http=server()
    try:
        with sync_playwright() as playwright:
            browser=playwright.chromium.launch(executable_path=shutil.which('chromium'),args=flags)
            doc['chromium']=browser.version
            sysinfo=browser.new_browser_cdp_session().send('SystemInfo.getInfo').get('gpu',{})
            doc['systemGPU']={k:sysinfo.get(k) for k in ('devices','featureStatus')}
            for path in args.paths:
                context,page,errors=recover_context(browser,f'http://127.0.0.1:{http.server_port}/?characterPerf={path}')
                page.wait_for_function("!document.querySelector('#turn-banner:not([hidden])')")
                page.mouse.move(85,174)
                if args.shots:
                    for far in (False,True):
                        select_zoom(page,far)
                        page.evaluate("()=>HonroTopview.characterBench.set({count:4,clip:'Walk',phase:.36,bearing:7})")
                        page.wait_for_function('''()=>{const b=HonroTopview.characterBench;return b.present.size===4&&
                            (!b.atlas.worker||b.atlas.readyPlan===b.atlas.plan)&&[...b.present.values()].every(s=>s.entry);}''')
                        page.screenshot(path=str(args.output/f'{path}-{1.19 if far else 1.70}.png'))
                for case in args.cases:
                    select_zoom(page,case=='far')
                    for count in args.counts:
                        if count==0 and case!='walk':continue
                        if count==0 and case=='combat-load':continue
                        plan=plans(case,count)
                        page.evaluate('(plan)=>HonroTopview.characterBench.set(plan)',plan)
                        expected=count//2+count%2 if case=='offscreen' and count>4 else count
                        page.wait_for_function('''n=>{const b=HonroTopview.characterBench;return b.present.size===n&&
                            (n===0||!b.atlas.worker||b.atlas.readyPlan===b.atlas.plan)&&
                            [...b.present.values()].every(s=>s.entry);}''',arg=expected)
                        for rep in range(args.reps):
                            data=page.evaluate(MEASURE,[args.ms,args.warm,args.min_frames])
                            assert data['stats']['count']==expected,(path,case,count,data['stats'])
                            assert len(data['samples'])>1 and len(data['intervals'])>=args.min_frames,(path,case,count)
                            data.update(path=path,case=case,count=count,rep=rep+1)
                            doc['runs'].append(data)
                            totals=summary_group([data])
                            print(path,case,count,rep+1,totals['fps'],totals['median'],totals['p95'],totals['medCpu'],flush=True)
                            (args.output/'raw.json').write_text(json.dumps(doc,indent=2)+'\n')
                            (args.output/'summary.json').write_text(json.dumps(summary(doc['runs']),indent=2)+'\n')
                assert not errors,errors
                context.close()
            browser.close()
    finally:
        http.shutdown()


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    parser.add_argument('--paths',nargs='+',default=['copy','bitmap'])
    parser.add_argument('--cases',nargs='+',default=['walk'],choices=['walk','static','idle','same','far','ungraded','lite','offscreen','combat-load','mixed-action'])
    parser.add_argument('--counts',nargs='+',type=int,default=[0,1,4,12,24,48])
    parser.add_argument('--reps',type=int,default=3)
    parser.add_argument('--ms',type=int,default=2100)
    parser.add_argument('--warm',type=int,default=1000)
    parser.add_argument('--min-frames',type=int,default=20)
    parser.add_argument('--gpu',choices=('historic','software','default'),default='historic')
    parser.add_argument('--shots',action='store_true')
    measure(parser.parse_args())


if __name__=='__main__':
    main()
