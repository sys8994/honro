"""Sequential, same-content verification on a built checkout. See GPO_3_REPORT.ko.md."""
import argparse
from contextlib import contextmanager
from functools import partial
import hashlib
import io
import json
from pathlib import Path
import subprocess
from threading import Thread
import time

from playwright.sync_api import sync_playwright
from genesis_bench import PROBE as CONTROLS, exercise, require_device
from gpo_bench import BenchServer, Local, PROBE, ROOT, phases

BEFORE = '97b19b1e9fb1669dabca0cc6dcc63a9c0582b19e'
AFTER = '9d4f5d4cb41f89e0a41f207451612ac9e7908576'
VERIFIED = '101f6762faf926decfa821b84390821f446f7dc7'
GPO2 = 'a4b48b10c0ab86ccfd9834802f1595631798aa86'
SEED = 'let seedGPO=6578;Math.random=()=>((seedGPO=Math.imul(1664525,seedGPO)+1013904223>>>0)/4294967296)'
CASES = {'A': ('high', 0, 0), 'B': ('high', 0, 0), 'C': ('high', 30, 0),
         'D': ('high', 30, 1), 'E': ('medium', 30, 1), 'F': ('low', 30, 1),
         'K': ('medium', 30, 0), 'N': ('low', 30, 0),
         'M': ('medium', 0, 0), 'L': ('low', 0, 0)}


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def previous_renderer():
    # Override only changed rendering and input modules, never chapter data.
    files = ('engine', 'install', 'frame-pacing', 'world3d-light', 'world3d-view', 'world3d-actors', 'rebirth/act2/cave',
             'world3d-prop-batches', 'rebirth/act2/runtime', 'rebirth/index',
             'rebirth/grass', 'rebirth/cover', 'rebirth/pipeline', 'rebirth/shadow-filter', 'rebirth/people')
    paths = ['topview/src/'+name+'.mjs' for name in files]
    changed = git('diff', '--name-only', VERIFIED, '--', *paths).decode().splitlines()
    if changed:
        raise RuntimeError('Review rendering changes before using --gpo2: '+', '.join(changed))
    return {'/'+path: git('show', GPO2+':'+path) for path in paths}


def original_renderer():
    # Roll back only the GPO delta. Keep the installed LANDSCAPE data, modules,
    # asset hashes and manifest. Refuse to discard another change on these paths.
    paths = git('diff', '--name-only', BEFORE, AFTER, '--', 'topview/src').decode().splitlines()
    # Legacy A predates the asynchronous field generators. A newer
    # campaign cannot mix those APIs. Retain the historical guard.
    changes = git('diff', '--name-only', 'adc38559671dd62c705639b2221c2fa74d632153', '--', *paths).decode().splitlines()
    if changes:
        raise RuntimeError('Review new renderer overlap before using A: '+', '.join(changes))
    overlay = previous_renderer()
    for path in paths:
        if git('ls-tree', BEFORE, path):
            overlay['/'+path] = git('show', BEFORE+':'+path)
    # Keep the chapter teardown bug fix on both sides of a multi-stage run.
    index = '/topview/src/rebirth/index.mjs'
    overlay[index] = overlay[index].replace(b'kit&&!chapter&&createSpans(packet,ground,kit.binder)',
                                            b'kit&&!chapter?createSpans(packet,ground,kit.binder):null')
    manifest = json.loads((ROOT/'topview/generated/native.json').read_bytes())
    current = next(s for s in manifest['modules'] if '/native-main.' in s)
    if (ROOT/current).read_bytes() != git('show', AFTER+':shared/runtime/main.js'):
        raise RuntimeError('Review new main loop before using A')
    main = git('show', BEFORE+':shared/runtime/main.js')
    digest = hashlib.sha256(main).hexdigest()
    name = 'topview/generated/native-main.'+digest[:16]+'.mjs'
    manifest['modules'][manifest['modules'].index(current)] = name

    def relink(o):
        if isinstance(o, list):
            for v in o:
                relink(v)
        elif isinstance(o, dict):
            if o.get('path') == current:
                o.update(path=name, sha256=digest, bytes=len(main))
            else:
                for v in o.values():
                    relink(v)
    relink(manifest)
    overlay['/'+name] = main
    overlay['/topview/generated/native.json'] = json.dumps(manifest).encode()
    return overlay


@contextmanager
def serve(overlay=None):
    class Handler(Local):
        def send_head(self):
            path = self.path.split('?')[0]
            if not overlay or path not in overlay:
                return super().send_head()
            data = overlay[path]
            self.send_response(200)
            self.send_header('Content-Type', self.guess_type(path))
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            return io.BytesIO(data)
    with BenchServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT))) as http:
        thread = Thread(target=http.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{http.server_port}/'
        finally:
            http.shutdown()
            thread.join()


def start(pw, mobile=False, unlocked=False):
    b = pw.chromium.launch(channel='chrome', headless=True, args=[
        '--enable-gpu', '--enable-webgl-draft-extensions', '--window-size=1280,800',
        *(['--disable-frame-rate-limit'] if unlocked else [])])
    gpu = b.new_browser_cdp_session().send('SystemInfo.getInfo')['gpu']['auxAttributes']['glRenderer']
    require_device(gpu)
    print(b.version, gpu, flush=True)
    p = b.new_page(viewport=dict(width=844, height=390) if mobile else dict(width=1240, height=680),
                   device_scale_factor=2 if mobile else 1.5, has_touch=mobile, is_mobile=mobile)
    p.set_default_timeout(150000)
    p.add_init_script('window.__REBIRTH_DEV=true')
    p.on('pageerror', lambda e: print('error', e, flush=True))
    p.on('console', lambda m: print(m.text[:450], flush=True) if m.type=='error' else None)
    return b, p


def launch(p, stage):
    p.evaluate('stage=>{const a=g1.a;if(a.engine)a.stopBattle();a.launch(stage)}', stage)
    p.wait_for_function("""stage=>{const a=g1.a;
      if(a.engine?.b.honroStage!==stage||a.sceneEntry||!a.scene?.worldStats?.frame)return false;
      if(a.dialogue)HonroStory.finish(a);
      return !a.dialogue&&a.canInput()&&!a.scene.priorityCamera}""", arg=stage)
    p.wait_for_timeout(800)
    info = p.evaluate("""()=>{const {device,film,width,height,shadowSize,lookMinutes,weather}=g1.a.scene.worldStats;
      return {device,film,width,height,shadowSize,lookMinutes,weather}}""")
    require_device(info['device'])
    if (info['film']['width'],info['film']['height']) != (info['width'],info['height']):
        raise RuntimeError('Internal resolution changed')
    return info


def boot(p, url, stage=1, flags='&fps=0&idle=0', probe=True):
    p.goto(url+'#rbscale=1&tex=1&msaa=0'+flags, wait_until='domcontentloaded')
    p.wait_for_function("window.HonroApp?.screen==='title' && document.querySelector('.title-dss')?.dataset.dssPhase==='idle'")
    p.evaluate(CONTROLS)
    if probe:
        p.evaluate(PROBE)
    p.evaluate("g1.a.setDebugMode(true)")
    return launch(p, stage)


def aim(p):
    p.evaluate('g1.a.tvFirstPerson=false')
    p.keyboard.press('z')
    p.wait_for_function('g1.a.scene.aimMode()')
    p.evaluate('g1.aim(161,6)')
    p.wait_for_function('!!g1.a.scene.xyzPreview?.prediction')
    p.wait_for_timeout(900)


def focus(p):
    p.evaluate("""()=>document.querySelector('#battlecanvas').dispatchEvent(
        new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse',button:2}))""")
    p.wait_for_function('g1.a.scene.firstPersonView()')
    p.wait_for_timeout(900)


def setting(p, key):
    if key == 'A':
        if p.evaluate('!!g1.a.scene.pacer'):
            raise RuntimeError('GPO loop still installed on baseline')
        return
    p.evaluate("""async ([q,f,i])=>{
      const {setGraphics}=await import('./topview/src/graphics-settings.mjs');
      for(const [k,v] of Object.entries({quality:q,fps:f,idle:i}))setGraphics(k,String(v));
    }""", CASES[key])


def trace(p):
    session = p.context.new_cdp_session(p)
    session.send('Performance.enable', {'timeDomain': 'threadTicks'})
    return session


def cpu(session):
    metrics = session.send('Performance.getMetrics')['metrics']
    return 1000*next(m['value'] for m in metrics if m['name']=='ThreadTime')


def window(p, session, name, action):
    p.evaluate('g1.drain()')
    t = cpu(session)
    p.evaluate('label=>g1.mark(label)', name)
    action()
    p.evaluate('g1.mark("end")')
    work = cpu(session)-t
    p.wait_for_timeout(240)
    # Wait outside the marks for outstanding GPU queries (including a deep
    # queue when running Chrome without display synchronisation).
    if not getattr(p,'no_gpu_timer',False):
        p.wait_for_function("""()=>{
          const {rows,marks}=g1.meter(),from=marks[0].t,until=marks.at(-1).t;
          return rows.every(r=>r.at<from||r.at>=until||r.gpuMs!=null);
        }""", timeout=4000)
    data = p.evaluate('g1.drain()')
    stats = phases(**data)[name]
    if not stats['submitted']:
        raise RuntimeError('No submitted frames: '+name)
    if stats['gpuSamples'] != stats['submitted'] and not getattr(p,'no_gpu_timer',False):
        raise RuntimeError(('Incomplete timer window', name, stats['gpuSamples'], stats['submitted']))
    stats.update(cpuPerSecond=work/stats['seconds'], cpuPerSubmit=work/stats['submitted'])
    return stats


def record(path, row):
    with path.open('a', encoding='utf8') as f:
        print(json.dumps(row, ensure_ascii=False), file=f)
    s = row['stats']
    print(row['case'],row['stage'],row['phase'],round(s['fps'],2),s['gpuMs'],
          round(s['cpuPerSecond']),round(s['gpuMsPerSecond'] or 0),flush=True)


def compare(pw, path, cases, runs, stages, unlocked=False, previous=False, focus_only=False, entry=None):
    with serve(original_renderer() if cases==['A'] else previous_renderer() if previous else None) as url:
        b,p=start(pw,unlocked=unlocked)
        processes=b.new_browser_cdp_session().send('SystemInfo.getProcessInfo')['processInfo']
        print('GPU process', [v['id'] for v in processes if v['type'].lower()=='gpu'],flush=True)
        p.add_init_script(SEED)
        session=trace(p)
        try:
            for index,stage in enumerate(stages):
                info = launch(p, stage) if index else boot(p, url, stage)
                if (info['width'],info['height'],info['shadowSize']) != (1860,1020,2048):
                    raise RuntimeError(info)
                p.wait_for_timeout(2600)
                yaw={26:17,32:-178}.get(stage,161)
                views={}
                for phase in (('focus',) if unlocked or focus_only else ('idle','focus','pan')):
                    if phase=='focus':
                        if entry:
                            setting(p,entry)
                            p.wait_for_timeout(900)
                            for name,act in [('firstAim',aim),('firstZoom',focus)]:
                                stats=window(p,session,name,lambda:act(p))
                                record(path.with_suffix('.entry.jsonl'),dict(case=entry,stage=stage,phase=name,
                                       previous=previous,time=time.time(),stats=stats))
                        else:
                            aim(p)
                            focus(p)
                    if phase=='pan':
                        p.evaluate('yaw=>g1.aim(yaw-1,6)',yaw)
                        p.wait_for_timeout(250)
                    for rep in range(runs):
                        offset=(rep//2)%len(cases)
                        order=cases[offset:]+cases[:offset]
                        for case in (order if rep%2==0 else order[::-1]):
                            setting(p,case)
                            if phase!='idle':
                                p.evaluate('yaw=>g1.aim(yaw,6)',yaw)
                            rest=phase in ('idle','focus') and CASES[case][2]
                            p.wait_for_timeout(3200 if rest else 900)
                            if case!='A':
                                q,cap,idle=CASES[case]
                                status=p.evaluate('()=>{const s=g1.a.scene;return [s.worldStats.film.quality,s.pacer.settings,s.pacer.sleeping]}')
                                if status!=[q,dict(fps=cap,idle=bool(idle)),bool(rest and (phase=='idle' or not previous))]:
                                    raise RuntimeError((case,phase,status))
                            lens=p.evaluate("""()=>{const s=g1.a.scene.artilleryDisplay;
                              return [s.position.toArray(),s.rotation.toArray(),s.fov]}""")
                            pose=[*lens[0],*lens[1],lens[2]]
                            if any(abs(x-y)>1e-5 for x,y in zip(pose,views.setdefault(phase,pose))):
                                raise RuntimeError(('Lens moved',stage,phase,lens))
                            def action():
                                if phase=='pan':
                                    p.evaluate("""yaw=>new Promise(resolve=>{
                                      const t=performance.now();
                                      requestAnimationFrame(function sweep(){
                                        const u=Math.min(1,(performance.now()-t)/4000);
                                        const wave=Math.sin(2*Math.PI*u);
                                        g1.aim(yaw+27*wave,6+5*wave);
                                        if(u<1)requestAnimationFrame(sweep);else resolve();
                                      })
                                    })""",yaw)
                                else:
                                    p.wait_for_timeout(3800)
                            stats=window(p,session,phase,action)
                            record(path,dict(case=case,stage=stage,phase=phase,rep=rep,info=info,previous=previous,time=time.time(),
                                             browser=b.version,unlocked=unlocked,lens=lens,stats=stats))
        finally:
            b.close()


def memory(p, session):
    p.evaluate('g1.drain()')
    session.send('HeapProfiler.collectGarbage')
    resources=p.evaluate("""()=>{
      const {live,peak,lost,retired}=HonroTopview.rls(),r=__rb.renderer.info;
      if(live!==1||peak!==1||lost)throw Error('WebGL context lifecycle');
      return {live,peak,lost,retired,...r.memory,programs:r.programs.length}
    }""")
    return dict(**resources,**session.send('Runtime.getHeapUsage'))


def play(p,session,path,case,stage,rep,started,info,load_ms):
    def section(name,action):
        stats=window(p,session,name,action)
        record(path,dict(case=case,stage=stage,phase=name,rep=rep,stats=stats,time=time.time(),
                         elapsed=time.monotonic()-started,**meta))
        meta.clear()
    ev=p.evaluate
    meta=dict(info=info,loadMs=load_ms,heap=memory(p,session))
    p.wait_for_timeout(3800)
    section('idle',lambda:p.wait_for_timeout(10000))
    def travel():
        meta['sleeping']=ev('g1.a.scene.pacer.sleeping')
        foot='g1.a.engine.actorWorld(g1.a.engine.active)'
        meta['from']=ev(foot)
        p.keyboard.down('w')
        try:
            p.wait_for_timeout(600)
        finally:
            p.keyboard.up('w')
        meta['to']=ev(foot)
        if ev('g1.a.scene.pacer.sleeping'):
            raise RuntimeError('Failed to wake')
        p.mouse.move(622,340)
        p.mouse.wheel(0,-120)
        ev("""()=>new Promise(resolve=>{
          let last=0;
          const t=performance.now();
          requestAnimationFrame(function step(){
            const u=Math.min(1,(performance.now()-t)/6500);
            const dx=185*Math.sin(2*Math.PI*u);
            g1.a.scene.orbitCamera(dx-last,0);
            last=dx;
            if(u<1)requestAnimationFrame(step);else resolve();
          });
        })""")
        p.mouse.wheel(0,120)
    section('move',travel)
    def turn(ms):
        ev("""ms=>new Promise(resolve=>{
          const t=performance.now();
          requestAnimationFrame(function step(){
            const u=Math.min(1,(performance.now()-t)/ms);
            g1.aim(161+34*Math.sin(4*Math.PI*u),6+6*Math.sin(8*Math.PI*u));
            if(u<1)requestAnimationFrame(step);else resolve();
          });
        })""",ms)
    section('firstAim',lambda:aim(p))
    section('shoulder',lambda:turn(8000))
    section('firstZoom',lambda:focus(p))
    section('focus',lambda:p.wait_for_timeout(8000))
    section('pan',lambda:turn(15000))
    def cycle():
        for key in {'B':'MLB','D':'EFD','F':'DEF','N':'CKN'}[case]:
            setting(p,key)
            p.wait_for_timeout(1100)
            if ev('g1.a.scene.worldStats.film.quality')!=CASES[key][0]:
                raise RuntimeError('Quality did not change')
    section('switch',cycle)
    # Inject a reproducible close dust burst via the normal blast and effect
    # paths. This is separate from the projectile fired via Space below.
    if stage==1:
        def blast():
            meta['visibleMs']=ev("""()=>{
              const {a}=g1,e=a.engine,u=e.active,xyz=e.actorWorld(u);
              const r=161*Math.PI/180;
              xyz.x+=4*Math.cos(r);xyz.y-=4*Math.sin(r);xyz.z+=1.85;
              const shot={skill:'M01',skillRank:1,owner:u.id,xyz,x:u.x,y:u.y,color:'#f97d42',mode:'fire'};
              e.blast(shot.x,shot.y,155,0,shot.owner,0,shot);
              const begin=performance.now();
              return new Promise(resolve=>requestAnimationFrame(function watch(){
                const age=performance.now()-begin;
                if(age<6000&&a.scene.projectiles3d.hasMajorEffect(e.b))requestAnimationFrame(watch);
                else resolve(age);
              }));
            }""")
            p.wait_for_timeout(2500)
        section('blast',blast)
    def charge():
        ev('g1.aim(0,6)')
        p.keyboard.down('Space')
        p.wait_for_function('g1.a.spatialCharge?.power>=.50',timeout=5000)
        ev("""()=>{
          const {a}=g1,e=a.engine,shot=a.spatialCharge,fire=e.fire;
          g1.release=null;
          e.fire=function(...args){
            e.fire=fire;
            g1.release={power:args[2],same:shot.rendered&&shot.power===args[2]&&
              shot.angle===args[1]&&shot.elevation===args[5]&&shot.presentedLaunch===args[7]};
            return fire.apply(this,args);
          };
        }""")
    section('charge',charge)
    def fire():
        p.keyboard.up('Space')
        meta['release']=ev('g1.release')
        if not meta['release'] or not meta['release']['same']:
            raise RuntimeError('Fire did not match painted aim and gauge')
        p.wait_for_function('!g1.a.charging&&g1.a.engine.b.shot>0',timeout=5000)
        meta['flight']=ev('g1.a.engine.b.projectiles.length')
        p.wait_for_timeout(10000)
        meta['result']=ev("""()=>{const {shot,side,phase,round}=g1.a.engine.b;
          return {shot,side,phase,round}}""")
    section('fire',fire)


@contextmanager
def device(pw,url,android):
    if not android:
        b,p=start(pw)
        try:
            yield b,p,url
        finally:
            b.close()
        return
    # Use fresh ports on a single connected device and a separate tab.
    def adb(*args):
        return subprocess.check_output(['adb',*args],text=True).strip()
    if adb('get-state')!='device':
        raise RuntimeError('An authorised Android device with Chrome open is required')
    port=adb('forward','tcp:0','localabstract:chrome_devtools_remote')
    try:
        http=adb('reverse','tcp:0','tcp:'+url.rstrip('/').split(':')[-1])
        try:
            b=pw.chromium.connect_over_cdp('http://127.0.0.1:'+port)
            p=b.contexts[0].new_page()
            try:
                p.set_default_timeout(180000)
                p.add_init_script('window.__REBIRTH_DEV=true')
                yield b,p,'http://127.0.0.1:'+http+'/'
            finally:
                p.close()
        finally:
            adb('reverse','--remove','tcp:'+http)
    finally:
        adb('forward','--remove','tcp:'+port)


def soak(pw,path,case,seconds,stages,journey=True,previous=False,android=False):
    with serve(previous_renderer() if previous else None) as local,device(pw,local,android) as (b,p,url):
        p.add_init_script(SEED)
        errors=[]
        p.on('pageerror',lambda error:errors.append(str(error)))
        p.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
        quality,cap,idle=CASES[case]
        flags=f'&fps={cap}&idle={idle}&quality={quality}'
        if not android:
            processes=b.new_browser_cdp_session().send('SystemInfo.getProcessInfo')['processInfo']
            print('GPU process', [v['id'] for v in processes if v['type'].lower()=='gpu'],flush=True)
        started=time.monotonic()
        try:
            if journey:
                baseline=exercise(p,url,'journey',0,flags=flags,probe=PROBE)
                baseline['stats']=phases(**p.evaluate('g1.drain()'))
                for key in ('frames','marks','url'):
                    del baseline[key]
                path.with_suffix('.journey.json').write_text(json.dumps(baseline),encoding='utf8')
                print('journey',baseline['outcome'],flush=True)
                p.goto('about:blank')
            session=trace(p)
            rep=0
            while rep==0 or time.monotonic()-started<seconds:
                stage=stages[rep%len(stages)]
                ts=time.monotonic()
                print('launch',stage,round(ts-started),flush=True)
                info=launch(p,stage) if rep else boot(p,url,stage,flags)
                print('ready',stage,round(time.monotonic()-started),flush=True)
                if android:
                    print('Battery',stage,subprocess.check_output(['adb','shell','dumpsys','battery'],text=True),flush=True)
                if not rep:
                    setting(p,case)
                    if android:
                        p.no_gpu_timer=p.evaluate("!__rb.renderer.getContext().getExtension('EXT_disjoint_timer_query_webgl2')")
                        print('Android',info,'no_gpu_timer',p.no_gpu_timer,flush=True)
                play(p,session,path,case,stage,rep,started,info,1000*(time.monotonic()-ts)-800)
                if errors:
                    raise RuntimeError(errors)
                rep+=1
            print('done',rep,time.monotonic()-started,memory(p,session),flush=True)
        finally:
            if android:
                print('Device',subprocess.check_output(['adb','shell','dumpsys','battery'],text=True),flush=True)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path)
    cli.add_argument('--cases',default='BCDEFML')
    cli.add_argument('--runs',type=int,default=3)
    cli.add_argument('--stages',nargs='+',type=int)
    cli.add_argument('--soak',choices=['B','D','N','F'])
    cli.add_argument('--seconds',type=int,default=1200)
    cli.add_argument('--skip-journey',action='store_true')
    cli.add_argument('--android',action='store_true',help='Soak on one authorised USB debugging device with Chrome open')
    cli.add_argument('--gpo2',action='store_true',help='Load the rendering code before GPO-3')
    cli.add_argument('--focus-only',action='store_true',help='Only stationary aim, using normal browser refresh and selected game caps')
    cli.add_argument('--entry-case',choices=list(CASES)[1:],help='Record first sight transitions separately in this setting')
    cli.add_argument('--unlocked',action='store_true',help='Diagnostic focus only, uncapped browser RAF')
    args=cli.parse_args()
    if args.android and not args.soak:
        cli.error('--android requires --soak')
    if args.out.exists() or any(args.out.with_suffix(s).exists() for s in ['.journey.json','.entry.jsonl']):
        cli.error('Choose a fresh result path')
    if (args.runs<1 or args.seconds<1 or not args.cases or set(args.cases)-CASES.keys()
            or len(set(args.cases))!=len(args.cases)):
        cli.error('Check runs, seconds and case IDs')
    if args.unlocked and (args.soak or set(args.cases)-set('ABML')):
        cli.error('Use --cases BML or ABML for unlocked focus')
    with sync_playwright() as pw:
        if args.soak:
            soak(pw,args.out,args.soak,args.seconds,args.stages or [1,26,32,14,37],not args.skip_journey,args.gpo2,args.android)
        else:
            if 'A' in args.cases:
                compare(pw,args.out,['A'],args.runs,args.stages or [1],args.unlocked,focus_only=args.focus_only)
            current=[key for key in args.cases if key!='A']
            if current:
                compare(pw,args.out,current,args.runs,args.stages or [1],args.unlocked,args.gpo2,args.focus_only,args.entry_case)


if __name__=='__main__':
    main()
