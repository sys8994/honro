"""Measure Genesis CPU preparation or compare accelerated Chrome runs on localhost."""
import argparse
import json
import math
import platform
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


def require_device(name):
    renderer = (name or '').strip().lower()
    emulation = ('swiftshader', 'llvmpipe', 'softpipe', 'basic render', 'warp', 'software',
                 'lavapipe', 'virtualbox', 'virgl', 'vmware', 'swift shader')
    if renderer in ('', 'webkit webgl', 'unknown', 'angle', 'default') or any(t in renderer for t in emulation):
        raise RuntimeError(f'Physical GPU not confirmed: {name}')


def hardware(browser, page):
    gpu = browser.new_browser_cdp_session().send('SystemInfo.getInfo')['gpu']
    angle = gpu['auxAttributes'].get('glRenderer')
    status = gpu['featureStatus'].get('webgl2', gpu['featureStatus'].get('webgl', ''))
    if not status.startswith('enabled') or 'software' in status:
        raise RuntimeError(f'WebGL acceleration unavailable: {status}, {angle}')
    require_device(angle)
    context = page.evaluate("""()=>{
      const gl=document.createElement('canvas').getContext('webgl2',{
        powerPreference:'high-performance', failIfMajorPerformanceCaveat:true});
      if(!gl)return null;
      const info=gl.getExtension('WEBGL_debug_renderer_info');
      const device=info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return device;
    }""")
    require_device(context)
    return dict(os=platform.platform(), browser=browser.version, angle=angle,
                webgl=status, context=context, devices=gpu['devices'])


def summary(intervals):
    if not intervals:
        return {'frames': 0}
    if any(dt <= 0 or not math.isfinite(dt) for dt in intervals):
        raise ValueError('Invalid frame interval')
    ordered = sorted(intervals)
    return dict(frames=len(ordered), fps=1000*len(ordered)/sum(ordered),
                p95=ordered[math.ceil(.95*len(ordered))-1], p99=ordered[math.ceil(.99*len(ordered))-1],
                maximum=ordered[-1], stall_ms=sum(x for x in ordered if x >= 100),
                stalls100=sum(x >= 100 for x in ordered))


PROBE = """()=>{
  const a=HonroApp, marks=[], frames=[], samples=[];
  let stopped=false;
  const hidden=()=>{if(document.hidden)g1.hidden=true};
  document.addEventListener('visibilitychange',hidden);
  function mark(name){marks.push({name,t:performance.now()})}
  function frame(){
    if(stopped)return;
    frames.push(performance.now());
    const s=a.scene,w=s?.worldStats,d=s?.artilleryDisplay;
    if(w&&a.screen==='battle')samples.push([frames.length-1,w.frame,w.submitMs,w.frameWorkMs,
      w.totalCalls,w.totalTriangles,w.shadowTriangles,w.guideMs,w.projectileVisualMs,w.width,w.height,
      w.film?.samples,w.shadowSize,d?.fov,d?.position.x,d?.position.y,d?.position.z,
      d?.rotation.x,d?.rotation.y,d?.rotation.z,d?.rotation.w]);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  function aim(angle,elevation){
    const e=a.engine,r=angle*Math.PI/180;
    e.face(e.active,Math.cos(r),-Math.sin(r));
    e.setAimElevation(e.active,HONRO_CORE.SKILLS[a.selected],elevation);
    a.power=.55;
  }
  function sweep([name,ms]){
    mark(name);
    const t=performance.now();
    return new Promise(resolve=>requestAnimationFrame(function step(){
      const elapsed=performance.now()-t, phase=2*Math.PI*elapsed/ms;
      aim(161+27*Math.sin(phase),10+9*Math.sin(phase));
      if(elapsed<ms)requestAnimationFrame(step);
      else resolve();
    }));
  }
  function stop(){
    stopped=true;document.removeEventListener('visibilitychange',hidden);
    return {marks,frames,samples,hidden:g1.hidden};
  }
  window.g1={a,marks,frames,mark,aim,sweep,stop,hidden:document.hidden};
}"""


def prepare(page, url):
    """CPU preparation only. Hold both fields without creating a renderer."""
    blank = url + 'prepare.html'
    page.route(blank, lambda route: route.fulfill(content_type='text/html', body='<link rel="icon" href="data:,">'))
    page.goto(blank)
    page.unroute(blank)
    cdp = page.context.new_cdp_session(page)

    def heap():
        cdp.send('HeapProfiler.collectGarbage')
        return cdp.send('Runtime.getHeapUsage')

    page.evaluate("""async()=>{
      const load=path=>import('./topview/src/'+path+'.mjs');
      const {openRebirth}=await load('rebirth/index'),{buildWorldCollision}=await load('world3d-collision');
      const {cteCampaignMap}=await load('cte/campaign-placement'),{createWorldCombat}=await load('world3d-combat');
      const {cteTerrainFinish}=await load('cte/terrain-finish'),{THREE}=await import('./topview/characters/world-api.mjs');
      const {cteCampaignPacketPath}=await load('cte/campaign-pilot');
      window.fields=[];
      window.enterField=async stage=>{
        const t=performance.now(),data=await fetch('./topview/'+cteCampaignPacketPath(stage));
        if(!data.ok)throw Error(data.status+' '+data.url);
        const packet=await new Response(data.body.pipeThrough(new DecompressionStream('gzip'))).json();
        const j=performance.now(),collision=buildWorldCollision(packet);
        const map=cteCampaignMap(packet,packet.campaign.manifest,collision),spatial=createWorldCombat(map,packet,collision);
        const h=performance.now(),rb=await openRebirth(packet),r=performance.now();
        const finish=cteTerrainFinish(packet),g=performance.now();
        rb.terrain.finish(finish);
        const a=performance.now(),before=collision.stats.expanded,group=new THREE.Group();
        const key=collision.sampleSupport?'sampleSupport':'support',original=collision[key];
        let probes=0;
        collision[key]=(...args)=>{probes++;return original(...args)};
        rb.terrain.dress(group,spatial,[]);
        const d=performance.now();
        fields.push({rb,spatial,group});
        return {stage,json:j-t,hpx:h-j,art:r-h,cte:g-r,ground:a-g,dress:d-a,all:d-t,
          before,expanded:collision.stats.expanded,probes};
      };
    }""")
    result = dict(url=url, route='prepare', start=heap(), fields=[])
    for stage in (1, 2):
        field = page.evaluate('enterField', stage)
        field['afterGC'] = heap()
        result['fields'].append(field)
    result['layers'] = page.evaluate("""()=>{
      const [[a,b],[x,y]]=fields.map(({rb})=>rb.terrain.textures);
      const layers={independent:a!==x&&b!==y&&a.source!==x.source&&b.source!==y.source,
        sharedPixels:a.image.data===x.image.data&&b.image.data===y.image.data};
      for(const {rb} of fields)rb.dispose();
      fields.length=0;
      return layers;
    }""")
    result['released'] = heap()
    return result


# Instrument only the pilot. Never stall a measured frame to read a timer.
GPU_TIMER = """()=>{
  const scene=g1.a.scene,gl=document.querySelector('canvas.tv-world3d').getContext('webgl2');
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if(!ext||!gl.getQuery(ext.TIME_ELAPSED_EXT,ext.QUERY_COUNTER_BITS_EXT))return;
  const pending=[],draw=scene.render;
  gl.getParameter(ext.GPU_DISJOINT_EXT);
  scene.render=function(...args){
    if(pending.length>=4096)return draw.apply(this,args);
    const q=gl.createQuery();
    if(!q)return draw.apply(this,args);
    pending.push([g1.marks.at(-1)?.name,q]);
    gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
    try{return draw.apply(this,args);}finally{gl.endQuery(ext.TIME_ELAPSED_EXT);}
  };
  g1.readTimers=()=>{
    scene.render=draw;
    const rows=[];
    for(const [phase,q] of pending){
      if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){
        const ns=gl.getQueryParameter(q,gl.QUERY_RESULT);
        if(ns>0&&Number.isFinite(ns))rows.push([phase,ns/1e6]);
      }
      gl.deleteQuery(q);
    }
    return gl.getParameter(ext.GPU_DISJOINT_EXT)||gl.isContextLost()?null:rows;
  };
}"""


def exercise(page, url, route, msaa, defaults=False):
    ev, wait = page.evaluate, page.wait_for_function
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append([r.status, r.url]) if r.status >= 400 else None)
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.set_default_timeout(180000)
    page.add_init_script('performance.setResourceTimingBufferSize(4096)')
    page.goto(url if defaults else f'{url}#rbscale=1&tex=1&msaa={msaa}', wait_until='domcontentloaded')
    wait("window.HonroApp?.screen==='title' && document.querySelector('.title-dss')?.dataset.dssPhase==='idle'")
    title_ms = ev('performance.now()')
    ev(PROBE)

    def mark(name):
        ev('name=>g1.mark(name)', name)

    def battle(stage, first=False):
        wait("""stage=>{const a=g1.a;
          if(a.engine?.b.honroStage!==stage||a.sceneEntry||!a.scene?.worldStats?.frame)return false;
          if(a.dialogue)HonroStory.finish(a);
          return !a.dialogue&&a.canInput()&&!a.scene.priorityCamera}""", arg=stage)
        if first:
            mark('hud')
        info = ev("""()=>{
          const {device,film,width,height,shadowSize,lookMinutes,weather,elevationRevision}=g1.a.scene.worldStats;
          const canvases=document.querySelectorAll('canvas.tv-world3d');
          if(canvases.length!==1)throw Error('Unexpected world canvas count');
          const gl=canvases[0].getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
          if(gl.isContextLost()||!ext)throw Error('Unconfirmed scene context');
          return {device,film,width,height,shadowSize,lookMinutes,weather,elevationRevision,
            drawing:[gl.drawingBufferWidth,gl.drawingBufferHeight],context:gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
            dpr:devicePixelRatio,screen:[innerWidth,innerHeight]};
        }""")
        require_device(info['device'])
        if info['device'] != info['context'] or info['drawing'] != [info['width'], info['height']]:
            raise RuntimeError(f'Unexpected game device or drawing buffer: {info}')
        film = info['film']
        if not film or film['passes'] != 17:
            raise RuntimeError(f'Incomplete render: {info}')
        if not defaults and (info['drawing'], film['width'], film['height'], film['scale'],
                             film['tex'], film['samples']) != ([1860, 1020], 1860, 1020, 1, 1, msaa):
            raise RuntimeError(f'Unexpected quality: {info}')
        if not defaults and stage == 1 and info['shadowSize'] != 2048:
            raise RuntimeError(f'Unexpected shadow: {info}')
        return info

    def snapshot():
        stats = ev('HonroTopview.rls()')
        if stats['live'] != 1 or stats['peak'] != 1 or stats['lost']:
            raise RuntimeError(f'Context lifecycle: {stats}')
        cdp.send('HeapProfiler.collectGarbage')
        return dict(renderer=stats, afterGC=cdp.send('Runtime.getHeapUsage'))

    if route == 'journey':
        mark('new')
        page.locator('.title-actions [data-action=rest]').click()
        wait("document.querySelector('#campaign-opening')?.dataset.endingBeat!==undefined || g1.a.screen==='rest'")
        skip = page.locator('#campaign-opening button[aria-label*="건너뛰기"]')
        if skip.count():
            page.wait_for_timeout(750)
            skip.hover()
            page.mouse.down()
            try:
                page.wait_for_selector('.rest-screen')
            finally:
                page.mouse.up()
        wait("g1.a.ui2Rest?.view.dataset.ready==='true' && !g1.a.sceneEntry")
        mark('rest')
        wait("""()=>{const a=g1.a;if(a.dialogue)HonroStory.finish(a);
          return !a.dialogue&&performance.now()>=(a.journeyInputAfter||0)&&HonroTopview.restReady(a)}""")
        mark('departure')
        page.locator('.rest-world-object[data-rest-object=departure] [data-action=rest-departure]').click()
        page.wait_for_selector('.ui2-rest-view[data-departing]')
        page.keyboard.down('w')
        try:
            wait("g1.a.screen==='battle'")
        finally:
            page.keyboard.up('w')
    else:
        ev("g1.a.setDebugMode(true)")
        mark('direct')
        ev('()=>{g1.a.launch(1)}')
    quality = battle(1, first=True)
    if defaults:
        ev(GPU_TIMER)
    page.wait_for_timeout(1400)
    mark('firstZ')
    page.keyboard.press('z')
    wait('g1.a.scene.aimMode()')
    ev('g1.aim(0,6)')
    wait('g1.a.scene.xyzPreview?.prediction')
    ev("""()=>{g1.mark('charge');
      if(g1.a.selected!=='A01'||!g1.a.beginCharge())throw Error('A01 charge')}""")
    wait("g1.a.spatialCharge?.power>=.50")
    # Paint the exact gauge and aim passed to releaseCharge, independent of RAF cadence.
    ev("""()=>{const a=g1.a;
      a.power=.55;a.renderBattleFrame(a.engine,0,0,false);
      if(a.spatialCharge.power!==.55)throw Error('A01 gauge');
      g1.mark('fire');a.releaseCharge()}""")
    wait("g1.a.engine.b.shot>0 && !g1.a.engine.b.projectiles.length")
    mark('enemy')
    wait('g1.a.engine.b.round>=2')
    battle(1)
    mark('turn')
    outcome = ev("""()=>{const e=g1.a.engine,b=e.b;return {shot:b.shot,round:b.round,
      hp:b.units.map(u=>u.hp),rng:b.rng,foot:e.actorWorld(e.active),skill:b.lastShots?.['p-archer']?.skill}}""")
    if outcome['shot'] != 1 or outcome['round'] != 2:
        raise RuntimeError(f'Unexpected turn: {outcome}')
    if not ev('g1.a.scene.aimMode()'):
        page.keyboard.press('z')
        wait('g1.a.scene.aimMode()')
    ev('g1.aim(161,10)')
    page.wait_for_timeout(650)
    mark('fixedShoulder')
    page.wait_for_timeout(3000)
    for name, duration in [('shoulder1', 4600), ('shoulder2', 4600)]:
        ev('g1.sweep', [name, duration])
    ev("""()=>{g1.mark('switch');document.querySelector('#battlecanvas').dispatchEvent(
      new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse',button:2}))}""")
    wait("g1.a.scene.firstPersonView()")
    ev('g1.aim(161,10)')
    page.wait_for_timeout(650)
    mark('fixedFirstPerson')
    page.wait_for_timeout(3000)
    for name in ('firstPerson1', 'firstPerson2'):
        ev('g1.sweep', [name, 3800])
    mark('end')
    trace = ev('g1.stop()')
    marks, frames = trace['marks'], trace['frames']
    timers = ev('g1.readTimers?.()') if defaults else None
    if trace['hidden'] or not frames:
        raise RuntimeError('Invalid or background run')
    hud = next(m['t'] for m in marks if m['name']=='hud')
    if not defaults and any(s[9:13] != [1860, 1020, msaa, 2048] for s in trace['samples']
                            if frames[s[0]] >= hud):
        raise RuntimeError('Quality changed during run')
    timings = ev('''()=>({
      startup:performance.getEntriesByType('mark').filter(m=>m.name.startsWith('honro-')).map(m=>[m.name,m.startTime]),
      requests:performance.getEntriesByType('resource').filter(r=>r.name.startsWith(location.origin+'/'))
        .map(r=>[new URL(r.name).pathname,r.startTime,r.responseStart,r.responseEnd,r.transferSize])
    })''')
    phases = {}
    for start, end in zip(marks, marks[1:]):
        dt = [b-a for a, b in zip(frames, frames[1:]) if start['t'] < b <= end['t']]
        phases[start['name']] = dict(ms=end['t']-start['t'], **summary(dt))
    for phase in ('fixedShoulder', 'shoulder1', 'shoulder2', 'fixedFirstPerson', 'firstPerson1', 'firstPerson2'):
        start, end = next((m['t'], n['t']) for m,n in zip(marks, marks[1:]) if m['name'] == phase)
        seen = [s for s in trace['samples'] if start < frames[s[0]] <= end]
        rotations = {tuple(s[17:]) for s in seen if all(v is not None for v in s[13:])}
        if len({s[1] for s in seen}) < 2 or len(rotations) < (1 if phase.startswith('fixed') else 2):
            raise RuntimeError(f'Missing scene frames or stationary sweep: {phase}')
    first_input = hud-marks[0]['t']
    samples = [dict(stage=1, **snapshot())]
    if route == 'direct' and not defaults:
        for stage in (2, 1, 2, 5, 10):
            ev('stage=>{g1.a.stopBattle();g1.a.launch(stage)}', stage)
            sample_quality = battle(stage)
            samples.append(dict(stage=stage, quality=sample_quality, **snapshot()))
    if errors:
        raise RuntimeError(errors)
    return dict(url=url, route=route, title_ms=title_ms, quality=quality, outcome=outcome, phases=phases,
                first_input_ms=first_input, samples=samples, frames=frames, marks=marks, gpu_ms=timers,
                timings=timings, render=trace['samples'],
                columns='rafIndex frame submitMs workMs calls triangles shadowTriangles guideMs vfxMs width height msaa shadowSize fov x y z qx qy qz qw')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out', type=Path)
    cli.add_argument('urls', nargs='*', help='Locally served preview roots, including trailing slash')
    cli.add_argument('--runs', type=int, default=3)
    cli.add_argument('--route', choices=['journey', 'direct', 'prepare'], default='direct')
    cli.add_argument('--msaa', type=int, choices=[0, 4], default=0)
    cli.add_argument('--chrome', help='Optional Chrome executable path')
    cli.add_argument('--preflight', action='store_true')
    cli.add_argument('--defaults', action='store_true', help='Pilot with game defaults and optional GPU timers')
    args = cli.parse_args()
    if not args.preflight and not args.urls:
        cli.error('Supply one or more local preview URLs')
    launch = dict(executable_path=args.chrome) if args.chrome else dict(channel='chrome')
    cpu_only = args.route == 'prepare'
    if args.runs < 1:
        cli.error('At least one run is required')
    for url in args.urls:
        if not url.endswith('/') or urlsplit(url).hostname not in ('localhost', '127.0.0.1', '::1'):
            cli.error('Use isolated localhost builds only')
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        if args.preflight:
            with pw.chromium.launch(**launch, headless=False) as browser:
                result = hardware(browser, browser.new_page())
                (args.out / 'hardware.json').write_text(json.dumps(result, indent=2), encoding='utf-8')
                print(result, flush=True)
            sys.exit(0)
        for run in range(args.runs):
            for i in (reversed(range(len(args.urls))) if run % 2 else range(len(args.urls))):
                browser = pw.chromium.launch(**launch, headless=cpu_only, args=['--window-size=1280,800'])
                try:
                    if cpu_only:
                        result = prepare(browser.new_page(), args.urls[i])
                        label = 'prepare'
                    else:
                        probe = browser.new_page()
                        gpu = hardware(browser, probe)
                        probe.close()
                        page = browser.new_page(viewport={'width': 1240, 'height': 680}, device_scale_factor=1.5)
                        result = exercise(page, args.urls[i], args.route, args.msaa, args.defaults)
                        result.update(hardware=gpu)
                        label = 'defaults' if args.defaults else f'{args.route}-msaa{args.msaa}'
                    result.update(browser=browser.version)
                    dest = args.out / f'{label}-{run+1}-{i+1}.json'
                    dest.write_text(json.dumps(result, indent=2), encoding='utf-8')
                    print(dest, result.get('quality'), result.get('outcome', result.get('layers')), flush=True)
                finally:
                    browser.close()
