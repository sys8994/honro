"""Capture Seolo motion through standard game controls and report exact asset identity."""

from argparse import ArgumentParser, ArgumentTypeError
from contextlib import contextmanager, nullcontext
from hashlib import sha256
import json
import math
import os
from pathlib import Path
import sys
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen

from playwright.sync_api import sync_playwright

from native_recording import record
from native_presentation import render_release


RUNTIME_IDENTITY = ('topview/src/engine.mjs', 'topview/src/world3d-view.mjs', 'topview/src/seolo-archery.mjs',
                    'topview/src/seolo-launch.mjs', 'topview/src/seolo-launch-sockets.mjs',
                    'topview/src/world3d-actors.mjs', 'topview/src/world3d-combat.mjs',
                    'topview/src/world3d-projectiles.mjs', 'topview/generated/native.json')


def sample(value):
    try:
        elevation, yaw = value.split(":", 1)
        angles = float(elevation), float(yaw)
        if not all(math.isfinite(angle) for angle in angles):
            raise ValueError('angles must be finite')
        return angles
    except ValueError as e:
        raise ArgumentTypeError("Enter an elevation and yaw separated by a colon") from e


def fetch(base, path):
    request = Request(urljoin(base, path), headers={"Cache-Control": "no-cache"})
    with urlopen(request, timeout=70) as response:
        return response.read()


def verify_origin(base, expected):
    path = "topview/assets/characters3d/manifest.json"
    payload = fetch(base, path)
    entry = json.loads(payload)["seolo"]
    asset_path = entry["glb"]
    versioned = f"{asset_path}?v={expected[:12]}"
    actual = sha256(fetch(base, versioned)).hexdigest()
    if not (actual == expected == entry["glbSha256"]):
        raise ValueError(f"Model fetch {actual}, manifest {entry['glbSha256']}, expected {expected}")
    return {"manifestSha256": sha256(payload).hexdigest(), "servedGlbSha256": actual,
            "url": urljoin(base, versioned), "path": asset_path}


def open_game(page, args):
    from ui3a_review import enter_rest, settle_rest
    from world3d_review import ready

    ordinary_wait = page.wait_for_function

    def boot_wait(expression, **kwargs):
        if expression == "window.HonroApp?.screen==='title'":
            kwargs["timeout"] = 240000
        return ordinary_wait(expression, **kwargs)

    page.wait_for_function = boot_wait
    try:
        enter_rest(page, args.base)
    except Exception:
        if page.evaluate("window.HonroApp?.screen") != "rest":
            raise
        settle_rest(page)
    finally:
        page.wait_for_function = ordinary_wait
    page.screenshot(path=args.out / "tavern.jpg", quality=92)

    if args.case == "stage-01":
        page.locator('.rest-world-object[data-rest-object=departure] [data-action=journey-enter]').click()
        page.locator('.ui2-rest-view[data-departing]').wait_for(timeout=60000)
        skip = page.locator('.ui2-rest-skip:visible')
        skip.wait_for(timeout=25000)
        box = skip.bounding_box()
        page.mouse.move(box['x'] + box['width']/2, box['y'] + box['height']/2)
        page.mouse.down()
        try:
            page.wait_for_function("HonroApp.screen==='battle'", timeout=60000)
        finally:
            page.mouse.up()
        ready(page)
    else:
        page.locator('.rest-world-object[data-rest-object=practice] button').click()
        page.locator('.maintenance-training-dialog').wait_for(timeout=55000)
        if args.skill == "A01":
            page.locator('[data-training-action="close"]').click()
        else:
            choose_skill(page, args.skill)
    page.wait_for_function("id=>HonroApp.canInput() && HonroApp.selected===id && HonroApp.scene.worldStats?.frame>0",
                           arg=args.skill, timeout=75000)
    page.wait_for_function("sha=>HonroApp.scene.actors3d.manifest.seolo.glbSha256===sha",
                           arg=args.expected_glb, timeout=40000)


def choose_skill(page, skill):
    branch = page.evaluate("id=>HONRO_CORE.TALENT_MAP[id]?.branch??-1", skill)
    page.locator(f'[data-training-action="branch"][data-value="{branch}"]').click()
    page.locator(f'[data-training-action="skill"][data-value="{skill}"]').click()
    page.locator('[data-training-action="apply"]').click()


def place_wall(page):
    return page.evaluate("""() => {
      const {engine} = HonroApp, actor = engine.active, world = engine.combat3d;
      const {x,y} = {x:22,y:11.63}, floor = world.support(x,y,Infinity,point=>point.landable);
      if (!floor) throw Error('Practice wall fixture support is missing');
      const foot = world.toLegacy({x,y,z:floor.z},floor);
      if (!HonroTopview.space.legal(foot,actor.r)) throw Error('Practice wall fixture is not legal');
      Object.assign(actor,{x:foot.x,y:foot.y+actor.h*.5,tvCteSupport:foot,angle:90,tvHeading:{x:0,y:-1}});
      return {placement:'prepared legal Practice wall position',foot:engine.actorWorld(actor),
        source:'cte-lab-world3d',expectedSurface:'cliff:x:13:7'};
    }""")


def live_conditions(page):
    return page.evaluate("""() => {
      const {engine:e, profile, scene, selected} = HonroApp, u=e.active;
      const skill=HONRO_CORE.SKILLS[selected];
      return {actor:u.id, stage:e.b.honroStage, campaign:e.b.tvCteCampaign, round:e.b.round,
        stand:e.actorWorld(u), skill:selected, elevation:e.aimElevation(u,skill), yaw:u.angle,
        ranks:u.ranks, equipmentIds:u.equipmentIds, rng:e.b.rng,
        settings:{autoView:profile.settings.aim3dAutoView, flightCamera:profile.settings.aim3dFlightCamera,
          aimScale:profile.settings.aimTurnScale}, camera:{manual:scene.manual, zoom:scene.zoomLevel},
        manifest:e===HonroApp.engine&&scene.actors3d.manifest.seolo.glbSha256};
    }""")


def canvas_drag(page, dx, dy, orbit=False):
    canvas = page.locator('#battlecanvas').bounding_box()
    start = (canvas['x'] + canvas['width']*.50 - dx*.5, canvas['y'] + canvas['height']*.40 - dy*.5)
    page.mouse.move(*start)
    if orbit:
        page.keyboard.down('Control')
    try:
        page.mouse.down()
        page.mouse.move(start[0] + dx, start[1] + dy, steps=max(2, math.ceil(max(abs(dx), abs(dy))/28)))
        page.mouse.up()
    finally:
        if orbit:
            page.keyboard.up('Control')


def frame_native_camera(page, camera):
    if camera == "default":
        return
    if page.evaluate('HonroApp.scene.aim3dHud()?.view') != 'tactical':
        page.keyboard.press('v')
    page.wait_for_function("HonroApp.scene.aim3dHud()?.view==='tactical'")
    # Standard Ctrl-orbit establishes manual camera ownership. Pan once before
    # engaging Aim Lock, when the same drag is still a camera input.
    canvas_drag(page, 176, -50, orbit=True)
    canvas = page.locator('#battlecanvas').bounding_box()
    actor_screen = """() => {
      const {engine, scene} = HonroApp, foot = engine.actorWorld(engine.active);
      const screen = scene.screenXYZ({...foot, z:foot.z+.78});
      return [screen.x, screen.y];
    }"""
    x, y = page.evaluate(actor_screen)
    if 0 < x < canvas['width'] and 0 < y < canvas['height']:
        page.mouse.move(canvas['x'] + x, canvas['y'] + y)
        page.mouse.wheel(0, -470)
    barrier = page.evaluate('HonroApp.ui1?.footer?.getBoundingClientRect().top ?? innerHeight')
    visible_height = min(canvas['height'], barrier - canvas['y'])
    # The canvas extends behind the action deck. Center on its exposed area.
    for _ in range(4):
        x, y = page.evaluate(actor_screen)
        dx = canvas['width']*.54 - x
        dy = visible_height*.57 - y
        if abs(dx)+abs(dy) <= 12:
            break
        canvas_drag(page, max(-75, min(75, dx*.5)), max(-58, min(58, dy*.5)))
        page.wait_for_timeout(100)
    page.wait_for_function("HonroApp.scene.fieldCameraOwner==='manual'", timeout=10000)


def enter_aim(page, camera):
    lock = page.locator('#move-lock')
    if lock.get_attribute('aria-pressed') != 'true':
        lock.click()
    page.wait_for_function('HonroApp.scene.aimMode() && !!HonroApp.scene.xyzPreview', timeout=25000)
    if camera == 'manual-tactical' and page.evaluate('HonroApp.scene.aim3dHud()?.view') != 'tactical':
        page.keyboard.press('v')
        page.wait_for_function("HonroApp.scene.aim3dHud()?.view==='tactical' && HonroApp.scene.fieldCameraOwner==='manual'", timeout=12000)


def aim(page, elevation, yaw):
    for _ in range(4):
        info = live_conditions(page)
        limits = info['elevation']
        if not limits['min'] <= elevation <= limits['max']:
            raise ValueError(f"{info['skill']} has elevation range {limits['min']} to {limits['max']}")
        yaw_error = (info['yaw'] - yaw + 180) % 360 - 180
        error = elevation - limits['angle']
        if elevation in (limits['min'], limits['max']) and error:
            key = 'ArrowUp' if elevation == limits['max'] else 'ArrowDown'
            page.keyboard.down(key)
            try:
                page.wait_for_function('value=>HonroApp.scene.aim3dHud()?.elevation===value', arg=elevation, timeout=28000)
            finally:
                page.keyboard.up(key)
            error = 0
        if abs(yaw_error) <= .18 and abs(error) <= .18:
            return live_conditions(page)
        gain = .27 * (info['settings']['aimScale'] or 1)
        canvas_drag(page, math.trunc(max(-260, min(260, yaw_error/gain))),
                    math.trunc(max(-225, min(225, -error/gain))))
        page.wait_for_timeout(100)
    info = live_conditions(page)
    if abs(info['elevation']['angle'] - elevation) <= .31 and abs((info['yaw'] - yaw + 180) % 360 - 180) <= .31:
        return info
    raise RuntimeError(f"Normal aim drag did not reach {(elevation, yaw)}: {info}")


def mark(page, label):
    page.evaluate("label=>seoloEvidence.markers.push({label,t:performance.now()})", label)


def hold(page, keyboard=False):
    if keyboard:
        page.keyboard.down('Space')
    else:
        fire = page.locator('#fire').bounding_box()
        page.mouse.move(fire['x'] + fire['width']/2, fire['y'] + fire['height']/2)
        page.mouse.down()
    page.wait_for_function('HonroApp.spatialCharge?.power>.995', timeout=19000)
    page.wait_for_function("""() => {
      const frame=seoloEvidence.frames.at(-1);
      return frame?.power>.995 && (frame.clip==='Hold' && frame.arrow || frame.obstructed && frame.clip==='Draw');
    }""", timeout=20000)


@contextmanager
def keep_native_camera_gesture(page):
    """Hold the existing camera gesture while firing with the Space shortcut."""
    box = page.locator('#battlecanvas').bounding_box()
    page.mouse.move(box['x'] + box['width']*.49, box['y'] + box['height']*.51)
    page.keyboard.down('Control')
    page.mouse.down()
    try:
        page.wait_for_function('HonroAttackCamera.status(HonroApp.scene).gesture', timeout=10000)
        yield
    finally:
        page.mouse.up()
        page.keyboard.up('Control')


def wait_clip(page, marker, name, minimum):
    page.wait_for_function("""({marker,name,minimum}) => {
      const start=seoloEvidence.markers.findLast(record=>record.label===marker);
      return seoloEvidence.frames.some(frame=>frame.t>=start?.t && frame.clip===name && frame.phase>=minimum);
    }""", arg={'marker': marker, 'name': name, 'minimum': minimum}, timeout=28000)


def wait_stowed_idle(page, marker):
    page.wait_for_function("""marker => {
      const start=seoloEvidence.markers.findLast(record=>record.label===marker);
      const letdown=seoloEvidence.frames.find(frame=>frame.t>=start?.t && frame.clip==='Cancel' && frame.phase>=.85);
      return !!letdown && seoloEvidence.frames.some(frame=>frame.t>letdown.t && frame.clip==='Idle' && !frame.arrow);
    }""", arg=marker, timeout=35000)


def exercise(page, args, label, elevation, yaw, cancel=False, video=True):
    enter_aim(page, args.camera)
    observed = aim(page, elevation, yaw)
    target = args.out / f"{label}.mp4"
    keyboard_fire = args.camera == 'manual-tactical' and not cancel
    with record(page, target) if video else nullcontext():
        mark(page, f"{label}:start")
        hold(page, keyboard_fire)
        mark(page, f"{label}:held")
        page.screenshot(path=args.out / f"{label}-hold.jpg", quality=94)
        if cancel:
            page.keyboard.press('z')
            page.mouse.up()
            page.wait_for_function('!HonroApp.charging')
            with keep_native_camera_gesture(page) if video and args.camera == 'manual-tactical' else nullcontext():
                wait_clip(page, f"{label}:held", 'Cancel', .85 if video else .74)
                page.screenshot(path=args.out / f"{label}-letdown.jpg", quality=94)
                if video:
                    wait_stowed_idle(page, f"{label}:held")
                    page.screenshot(path=args.out / f"{label}-stowed-idle.jpg", quality=94)
                    page.wait_for_timeout(450)
        else:
            with keep_native_camera_gesture(page) if keyboard_fire else nullcontext():
                if keyboard_fire:
                    page.keyboard.up('Space')
                else:
                    page.mouse.up()
                page.wait_for_function('seoloEvidence.launches.length===1', timeout=22000)
                wait_clip(page, f"{label}:held", 'Recover', .30)
                page.screenshot(path=args.out / f"{label}-recovery.jpg", quality=94)
                if args.case == 'wall':
                    page.wait_for_function("seoloEvidence.contacts.some(contact=>contact.hit?.kind==='cliff')", timeout=18000)
        mark(page, f"{label}:end")
    return {'case': label, 'requested': {'yaw': yaw, 'elevation': elevation}, 'observed': observed}


def exercise_diagnostic(page, args):
    enter_aim(page, args.camera)
    elevation, yaw = args.release
    observed = aim(page, elevation, yaw)
    hold(page, keyboard=True)
    with keep_native_camera_gesture(page):
        render_release(page, args.out)
    if page.evaluate('seoloEvidence.launches.length') != 1:
        raise RuntimeError('Stepped native diagnostic must record one ordinary shot')
    return {'case': 'diagnostic-presentation', 'requested': {'yaw': yaw, 'elevation': elevation}, 'observed': observed}


def capture(args):
    sys.path.insert(0, str(args.repo / 'topview/tests'))
    exact = verify_origin(args.base, args.expected_glb)
    responses, runtime, errors, conditions = [], {}, [], []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM', '/usr/bin/chromium'),
            args=['--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width': args.width, 'height': args.height})
        page.on('pageerror', lambda error: errors.append(str(error)))
        def loaded(response):
            if not response.ok:
                return
            path = urlsplit(response.url).path
            if path.endswith('/' + exact['path']):
                responses.append(response)
            if path == urlsplit(args.base).path:
                runtime['index.html'] = response
            for module in RUNTIME_IDENTITY:
                if path.endswith('/' + module):
                    runtime[module] = response

        page.on('response', loaded)
        page.set_default_timeout(65000)
        try:
            open_game(page, args)
            print(f'Opened {args.case} with {args.skill}', flush=True)
            matching = [response for response in responses if response.url == exact['url']]
            if not matching:
                raise ValueError(f"The rendered browser never loaded {exact['url']}")
            actual = sha256(matching[0].body()).hexdigest()
            if actual != args.expected_glb:
                raise ValueError(f"Browser loaded GLB {actual}, expected {args.expected_glb}")
            exact['browserGlbSha256'] = actual
            exact['loadedRuntimeSha256'] = {name: sha256(response.body()).hexdigest() for name, response in sorted(runtime.items())}
            if args.runtime_receipt:
                expected_runtime = json.loads(args.runtime_receipt.read_text())
                if exact['manifestSha256'] != expected_runtime['manifestSha256']:
                    raise ValueError('Browser origin manifest differs from the reviewed release receipt')
                drift = [name for name, digest in expected_runtime['runtimeFiles'].items()
                         if exact['loadedRuntimeSha256'].get(name) != digest]
                if drift:
                    raise ValueError(f'Browser runtime bytes differ from the reviewed commit: {drift}')
            if args.case == 'wall':
                conditions.append({'case': 'fixture', 'observed': place_wall(page)})
            frame_native_camera(page, args.camera)
            print(f'Framed {args.camera} through native controls', flush=True)
            page.evaluate(Path(__file__).with_name('native-trace.js').read_text())
            conditions.append({'case': 'entry', 'observed': live_conditions(page)})
            for index, (elevation, yaw) in enumerate(args.sample):
                conditions.append(exercise(page, args, f'sample-{index:02d}', elevation, yaw, cancel=True, video=False))
            if args.cancel:
                conditions.append(exercise(page, args, 'cancel', *args.cancel, cancel=True))
            if args.diagnostic_clock:
                conditions.append(exercise_diagnostic(page, args))
            elif args.release:
                conditions.append(exercise(page, args, 'release', *args.release))
            if errors or page.evaluate('HonroApp.lastError'):
                raise RuntimeError(f"Browser or game errors during capture: {errors}")
        except Exception as e:
            conditions.append({'failure': str(e)})
            try:
                page.screenshot(path=args.out / 'failure.jpg', quality=90, timeout=12000)
            except Exception:
                pass
            raise
        finally:
            trace = page.evaluate('window.seoloEvidence ?? null')
            clock = 'stepped-diagnostic' if args.diagnostic_clock else 'browser-wall-clock'
            receipt = {'mode': args.case, 'camera': args.camera, 'clock': clock, 'base': args.base, 'identity': exact,
                       'conditions': conditions, 'pageErrors': errors, 'trace': trace}
            (args.out / 'live.json').write_text(json.dumps(receipt, indent=2, ensure_ascii=False) + '\n')
            browser.close()


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--base', required=True)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--repo', type=Path, default=Path.cwd())
    parser.add_argument('--expected-glb', required=True)
    parser.add_argument('--runtime-receipt', type=Path, help='Verify the browser-proven runtime hashes against the release receipt')
    parser.add_argument('--case', choices=['practice', 'stage-01', 'wall'], default='practice')
    parser.add_argument('--skill', default='A01')
    parser.add_argument('--camera', choices=['default', 'manual-tactical'], default='default')
    parser.add_argument('--sample', action='append', type=sample, default=[])
    parser.add_argument('--cancel', type=sample)
    parser.add_argument('--release', type=sample)
    parser.add_argument('--diagnostic-clock', action='store_true', help='Step presentation at 24 Hz during a normal Space release')
    parser.add_argument('--width', type=int, default=1000)
    parser.add_argument('--height', type=int, default=700)
    args = parser.parse_args()
    if args.case == 'stage-01' and args.skill != 'A01':
        parser.error('Stage 01 starts with A01')
    if args.case == 'wall' and (args.skill != 'A01' or args.release != (-20, 90)):
        parser.error('The prepared wall route uses --skill A01 --release=-20:90')
    if not (args.cancel or args.release or args.sample):
        parser.error('At least one aim sample, cancellation or launch is required')
    if args.diagnostic_clock and (not args.release or args.cancel or args.sample or args.camera != 'manual-tactical'):
        parser.error('Stepped diagnostic accepts only a manual-tactical release')
    if len(args.expected_glb) != 64 or any(char not in '0123456789abcdef' for char in args.expected_glb):
        parser.error('Expected full 64-digit lowercase model SHA-256')
    args.base = args.base.rstrip('/') + '/'
    args.out.mkdir(parents=True, exist_ok=True)
    capture(args)
