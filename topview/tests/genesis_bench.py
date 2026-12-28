"""Measure Genesis CPU preparation or compare accelerated Chrome runs on localhost."""
import argparse
import json
import math
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


def require_device(name):
    if not name or name == 'WebKit WebGL' or any(tag in name.lower() for tag in (
            'swiftshader', 'llvmpipe', 'softpipe', 'basic render', 'warp', 'software rasterizer')):
        raise RuntimeError(f'Physical GPU not confirmed: {name}')


def summary(intervals):
    if not intervals:
        return {'frames': 0}
    ordered = sorted(intervals)
    return dict(frames=len(ordered), fps=1000*len(ordered)/sum(ordered),
                p95=ordered[math.ceil(.95*len(ordered))-1], maximum=ordered[-1],
                stalls100=sum(x >= 100 for x in ordered))


PROBE = """()=>{
  const a=HonroApp, marks=[], frames=[];
  function mark(name){marks.push({name,t:performance.now()})}
  function frame(){
    frames.push(performance.now());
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
  window.g1={a,marks,frames,mark,aim,sweep};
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


def exercise(page, url, route, msaa, *, flags='', probe=None):
    ev, wait = page.evaluate, page.wait_for_function
    cdp = page.context.new_cdp_session(page)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append([r.status, r.url]) if r.status >= 400 else None)
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.set_default_timeout(180000)
    page.goto(f'{url}#rbscale=1&tex=1&msaa={msaa}{flags}', wait_until='domcontentloaded')
    wait("window.HonroApp?.screen==='title' && document.querySelector('.title-dss')?.dataset.dssPhase==='idle'")
    title_ms = ev('performance.now()')
    ev(PROBE)
    if probe:
        ev(probe)

    def mark(name):
        ev('name=>g1.mark(name)', name)

    def battle(stage):
        wait("""stage=>{const a=g1.a;
          if(a.engine?.b.honroStage!==stage||a.sceneEntry||!a.scene?.worldStats?.frame)return false;
          if(a.dialogue)HonroStory.finish(a);
          return !a.dialogue&&a.canInput()&&!a.scene.priorityCamera}""", arg=stage)
        info = ev("""()=>{const {device,film,width,height,shadowSize,lookMinutes,weather}=g1.a.scene.worldStats;
          return {device,film,width,height,shadowSize,lookMinutes,weather}}""")
        require_device(info['device'])
        film = info['film']
        if (info['width'], info['height'], film['width'], film['height'], info['shadowSize'], film['scale'], film['tex'],
                film['samples'], film['passes']) != (1860, 1020, 1860, 1020, 2048, 1, 1, msaa, 17):
            raise RuntimeError(f'Unexpected quality: {info}')
        return info

    def snapshot():
        stats = ev('HonroTopview.rls()')
        if stats['live'] != 1 or stats['peak'] != 1 or stats['lost']:
            raise RuntimeError(f'Context lifecycle: {stats}')
        cdp.send('HeapProfiler.collectGarbage')
        return dict(renderer=stats, afterGC=cdp.send('Runtime.getHeapUsage'))

    if route == 'journey':
        mark('new')
        page.locator('.title-actions [data-action=rest]:enabled').click()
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
        # The first tavern conversation now starts the walk itself. Its
        # hidden departure control is detached on arrival at the pass.
        walking = page.locator('.ui2-rest-view[data-departing]').count() > 0
        if probe and not walking:
            mark('innSettle')
            page.wait_for_timeout(3200)
            mark('inn')
            page.wait_for_timeout(5000)
        mark('departure')
        if walking:
            wait("g1.a.screen==='battle'")
        else:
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
    quality = battle(1)
    mark('hud')
    page.wait_for_timeout(1400)
    if probe:
        mark('settle')
        page.wait_for_timeout(3200)
        mark('idle')
        page.wait_for_timeout(5000)
        mark('wake')
        page.mouse.move(662, 360)
        page.wait_for_timeout(350)
        ev('g1.orbit')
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
    for name, duration in [('warm', 3000), ('shoulder1', 4600), ('shoulder2', 4600)]:
        ev('g1.sweep', [name, duration])
    ev("""()=>{g1.mark('switch');document.querySelector('#battlecanvas').dispatchEvent(
      new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse',button:2}))}""")
    wait("g1.a.scene.firstPersonView()")
    for name in ('firstPerson1', 'firstPerson2'):
        ev('g1.sweep', [name, 3800])
    mark('end')
    marks, frames = ev('[g1.marks,g1.frames]')
    phases = {}
    for start, end in zip(marks, marks[1:]):
        dt = [b-a for a, b in zip(frames, frames[1:]) if start['t'] < b <= end['t']]
        phases[start['name']] = dict(ms=end['t']-start['t'], **summary(dt))
    samples = [snapshot()]
    if route == 'direct':
        for stage in (2, 1, 2):
            ev('stage=>{g1.a.stopBattle();g1.a.launch(stage)}', stage)
            battle(stage)
            if probe and len(samples) == 1:
                mark('waterSettle')
                page.wait_for_timeout(3200)
                mark('water')
                page.wait_for_timeout(5000)
                mark('waterEnd')
            samples.append(snapshot())
    if errors:
        raise RuntimeError(errors)
    return dict(url=url, route=route, title_ms=title_ms, quality=quality, outcome=outcome, phases=phases,
                samples=samples, frames=frames, marks=marks)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out', type=Path)
    cli.add_argument('urls', nargs='+', help='Locally served preview roots, including trailing slash')
    cli.add_argument('--runs', type=int, default=3)
    cli.add_argument('--route', choices=['journey', 'direct', 'prepare'], default='direct')
    cli.add_argument('--msaa', type=int, choices=[0, 4], default=0)
    cli.add_argument('--chrome', help='Optional Chrome executable path')
    args = cli.parse_args()
    launch = dict(executable_path=args.chrome) if args.chrome else dict(channel='chrome')
    cpu_only = args.route == 'prepare'
    if args.runs < 1:
        cli.error('At least one run is required')
    for url in args.urls:
        if not url.endswith('/') or urlsplit(url).hostname not in ('localhost', '127.0.0.1', '::1'):
            cli.error('Use isolated localhost builds only')
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        for run in range(args.runs):
            for i in (reversed(range(len(args.urls))) if run % 2 else range(len(args.urls))):
                browser = pw.chromium.launch(**launch, headless=cpu_only, args=['--window-size=1280,800'])
                try:
                    if cpu_only:
                        result = prepare(browser.new_page(), args.urls[i])
                        label = 'prepare'
                    else:
                        gpu = browser.new_browser_cdp_session().send('SystemInfo.getInfo')['gpu']
                        require_device(gpu['auxAttributes'].get('glRenderer'))
                        page = browser.new_page(viewport={'width': 1240, 'height': 680}, device_scale_factor=1.5)
                        result = exercise(page, args.urls[i], args.route, args.msaa)
                        result.update(devices=gpu['devices'])
                        label = f'{args.route}-msaa{args.msaa}'
                    result.update(browser=browser.version)
                    dest = args.out / f'{label}-{run+1}-{i+1}.json'
                    dest.write_text(json.dumps(result, indent=2), encoding='utf-8')
                    print(dest, result.get('quality'), result.get('outcome', result.get('layers')), flush=True)
                finally:
                    browser.close()
