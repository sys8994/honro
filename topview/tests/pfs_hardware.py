"""Play the PFS hardware sequence in an isolated Chrome window without GL overrides or forced GC."""
import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright


PROBE = """
window.framesPfs = [];
window.eventsPfs = [];
window.markPfs = name => {
  window.phasePfs = name;
  eventsPfs.push([performance.now(), name]);
};
markPfs('title');
new PerformanceObserver(list => {
  for (const e of list.getEntries()) {
    if (['keydown', 'pointerdown'].includes(e.name))
      eventsPfs.push([e.startTime, e.name, e.processingStart, e.duration]);
  }
}).observe({type:'event',durationThreshold:16});
function samplePfs() {
  const t = performance.now(), app = window.HonroApp;
  const rest = app?.screen === 'rest' && app.ui2Rest?.renderer?.stats();
  const last = framesPfs.at(-1);
  if (last) {
    last.dt = t - last.t;
    if (rest) last.restFrame = rest.frames;
    if (app?.scene) last.work = app.scene.worldStats?.frameWorkMs;
  }
  framesPfs.push({t, phase:phasePfs});
  requestAnimationFrame(samplePfs);
}
requestAnimationFrame(samplePfs);
window.aimPfs = (angle, elevation=0) => {
  const app=HonroApp, e=app.engine, r=angle*Math.PI/180;
  e.face(e.active,Math.cos(r),-Math.sin(r));
  e.setAimElevation(e.active,HONRO_CORE.SKILLS[app.selected],elevation);
  app.power=.5;
};
"""


def exercise(page, args):
    ev, wait = page.evaluate, page.wait_for_function
    errors, snapshots, outcomes = [], [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script(PROBE)
    page.set_default_timeout(90000)
    page.goto(args.base, wait_until='domcontentloaded')
    wait("window.HonroApp?.screen==='title' && document.querySelector('.title-dss')?.dataset.dssPhase==='idle'")
    ev("()=>{window.a=HonroApp; a.setDebugMode(true)}")

    def mark(name):
        ev("name=>markPfs(name)", name)

    def sample(name, ms, action=''):
        ev("""([name,ms])=>new Promise(resolve=>{
          markPfs(name);
          const start=performance.now();
          let i=0;
          function run(){
            if(performance.now()-start>=ms)return resolve();
            """ + action + """;
            i++;requestAnimationFrame(run);
          }
          run();
        })""", [name, ms])

    def snapshot():
        state = ev('HonroTopview.rls()')
        snapshots.append([ev('performance.now()'), state])
        assert state['live'] == state['peak'] == 1 and not state['lost'], state
        assert not errors, errors

    def settle():
        for _ in range(24):
            if not ev('()=>{if(!a.dialogue)return false; HonroStory.finish(a);return true}'):
                break
            page.wait_for_timeout(150)

    def rest():
        wait("a.screen==='rest' && a.ui2Rest?.view.dataset.ready==='true' && !a.sceneEntry")
        settle()
        wait("!a.dialogue && !a.modal.classList.contains('open') && performance.now()>=(a.journeyInputAfter||0)")
        assert ev('a.ui2Rest.stage===3')
        snapshot()

    def enter_aim():
        if not ev('a.scene.aimMode()'):
            page.keyboard.press('z')
        wait('a.scene.aimMode()')

    snapshot()
    mark('load5')
    ev('a.launch(5)')
    wait("a.engine?.b.honroStage===5 && !a.sceneEntry && a.scene?.worldStats?.frame>0")
    device = ev('a.scene.worldStats.device')
    print(device, flush=True)
    if not device or device == 'WebKit WebGL' or any(s in device.lower() for s in
            ('swiftshader', 'llvmpipe', 'basic render', 'warp', 'software rasterizer')):
        raise RuntimeError('Physical GPU not confirmed')
    mark('dialog5')
    settle()
    wait('a.canInput() && !a.scene.priorityCamera')
    mark('Z')
    enter_aim()
    ev("""()=>{aimPfs(90);markPfs('first');
      document.querySelector('#battlecanvas').dispatchEvent(
        new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse',button:2}));
    }""")
    wait('a.scene.firstPersonView()')
    for i, angle in enumerate([90, 20, 0, 20, 0]):
        sample(f'aim{i}', 900, f'aimPfs({angle})')
        hits = ev('a.scene.xyzPreview.prediction.highlighted')
        assert ('p-mage' in hits) == (angle == 0), hits
    sample('sweep', 4000, 'aimPfs(12*Math.sin(i*.095),3*Math.sin(i*.08))')
    snapshot()
    if args.long:
        sample('focus', 15000, 'aimPfs(2*Math.sin(i*.03),Math.cos(i*.07))')
        sample('pan', 10000, 'aimPfs(70*Math.sin(i*.02),9*Math.sin(i*.04))')

    mark('load3')
    ev("""()=>{a.stopBattle();a.prepareDebugCamp();HonroRestJourney.showBook(a,3);
      document.querySelector('[data-action=journey-travel][data-id="3"]').click()}""")
    rest()
    sample('idle', 5000)
    sample('orbit', 6000, 'a.ui2Rest.renderer.orbit(Math.sin(i*.054)*4,Math.cos(i*.054)*2)')
    if args.long:
        sample('hold', 20000)
        sample('turn', 20000, 'a.ui2Rest.renderer.orbit(Math.sin(i*.02)*6,Math.cos(i*.012)*4)')

    for n in range(args.cycles):
        mark(f'loadP{n}')
        ev("a.startTraining('mage','M13')")
        page.locator('[data-training-action=apply]').click()
        wait("a.canInput() && a.selected==='M13'")
        snapshot()
        ev("""()=>{const e=a.engine,fx=e.fx;
          e.fx=function(...args){
            if(args[0]==='fireBloom')eventsPfs.push([performance.now(),'fireBloom']);
            return fx.apply(this,args);
          };
        }""")
        mark(f'PZ{n}')
        enter_aim()
        ev('()=>aimPfs(26.9,45)')
        page.wait_for_timeout(450)
        mark(f'charge{n}')
        # Keep the sampled pose and the charge on the same input tick.
        charge = ev("""()=>{aimPfs(26.9,45);
          return [a.beginCharge(),a.spatialCharge?.angle,a.spatialCharge?.elevation]}""")
        assert charge == [True, 26.9, 45], charge
        wait('a.spatialCharge?.power>=.62')
        ev("s=>{markPfs(s);a.spatialCharge.power=.64;a.releaseCharge()}", f'fire{n}')
        wait("a.engine.b.shot>0 && a.canInput() && a.engine.b.phase==='aim'")
        mark(f'return{n}')
        outcome = ev("""()=>{const b=a.engine.b;
          return {shot:b.shot,skill:b.lastShots['p-mage']?.skill,rng:b.rng,
            hp:b.units.map(u=>u.hp),target:b.units.find(u=>u.id==='foe-0').hp,
            blooms:eventsPfs.filter(e=>e[1]==='fireBloom').length};
        }""")
        assert outcome['skill'] == 'M13' and outcome['target'] == 0 and outcome['blooms'] == 8*(n+1), outcome
        if outcomes:
            assert (outcome['hp'], outcome['rng']) == (outcomes[0]['hp'], outcomes[0]['rng']), outcome
        outcomes.append(outcome)
        page.keyboard.press('Escape')
        page.locator('[data-action=practice-return]').click()
        rest()
        sample(f'back{n}', 3000)
        print(n+1, outcome['rng'], flush=True)
    mark('end')
    assert not errors, errors
    return dict(device=device, snapshots=snapshots, outcomes=outcomes,
                frames=ev('framesPfs'), events=ev('eventsPfs'))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', help='Root URL including trailing slash')
    parser.add_argument('out', type=Path)
    parser.add_argument('--cycles', type=int, default=2)
    parser.add_argument('--long', action='store_true')
    options = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=False, args=['--window-size=1280,800'])
        result = exercise(browser.new_page(viewport={'width':1240,'height':680}, device_scale_factor=1.5), options)
        result['browser'] = browser.version
        browser.close()
    options.out.parent.mkdir(parents=True, exist_ok=True)
    options.out.write_text(json.dumps(result), encoding='utf-8')
