"""Run from a repo served at localhost:3045. Use --companions for M2-B and --pixels for real WebGL samples."""
import base64
import json
import os
import sys
from itertools import groupby, pairwise
from math import acos, degrees, dist
from pathlib import Path
from playwright.sync_api import sync_playwright

companions = '--companions' in sys.argv
out = Path('_local/r5') / ('companions' if companions else 'seolo') / ('pixels' if '--pixels' in sys.argv else 'projection')
out.mkdir(parents=True, exist_ok=True)
errors = []


def instrument(route):
    # Observe the final camera after projection shifts. Rasterize only requested frames.
    response = route.fetch()
    source = response.text()
    marker = 'lighting.render(camera,actors,'
    assert source.count(marker) == 1
    route.fulfill(response=response, body=source.replace(marker, 'if(!window.r5Probe || window.r5Probe(camera,screen,focusActor)) '+marker))


def image(name, url):
    (out / (name+'.png')).write_bytes(base64.b64decode(url.split(',')[1]))


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM', '/usr/bin/chromium'), args=[
        '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width': 768, 'height': 432})
    page.set_default_timeout(240000)
    page.on('pageerror', lambda exc: errors.append(exc.stack))
    page.route('**/world3d-view.mjs*', instrument)
    page.goto('http://127.0.0.1:3045/', wait_until='domcontentloaded')
    page.wait_for_function("window.HonroApp?.screen==='title'")
    page.evaluate("HonroApp.startTraining('archer','A01')")
    page.wait_for_function("HonroApp.engine?.usesWorldCombat&&HonroApp.scene?.worldStats?.frame>0")
    page.evaluate("()=>{HonroApp.frame=()=>{}; if(HonroApp.modal.classList.contains('open'))HonroApp.close()}")
    page.expose_function('r5image', image)
    page.set_viewport_size({'width': 1920, 'height': 1080})
    frames = page.evaluate(Path(__file__).with_suffix('.js').read_text(), dict(pixels='--pixels' in sys.argv, companions=companions))
    browser.close()
(out / 'frames.json').write_text(json.dumps(frames))
assert not errors, errors
groups = {name: list(rows) for name, rows in groupby(frames, key=lambda f: f['name'])}


def displacement(a, b, key='hand'):
    return dist([a[key][k] for k in 'xy'], [b[key][k] for k in 'xy'])


def turn(a, b):
    return degrees(2*acos(min(1, abs(sum(x*y for x, y in zip(a, b))))))


def travel(rows, key):
    points = [(r[key]['x'], r[key]['y']) for r in rows]
    v = [(x1-x, y1-y) for (x, y), (x1, y1) in pairwise(points)]
    lengths = [dist(a, b) for a, b in pairwise(points)]
    reversals = sum(x*u+y*w < -1e-8 for (x, y), (u, w) in pairwise(v))
    return (max(lengths), rows[1+lengths.index(max(lengths))]['i'], sum(lengths),
            dist(points[0], points[-1]), reversals, max(dist(a, b) for a, b in pairwise(v)))


if companions:
    for name, rows in groups.items():
        if name.startswith('walk'):
            clips = {r['clip'] for r in rows}
            assert {'Run', 'JumpStart', 'Fall', 'LandSoft', 'Idle'} <= clips, (name, clips)
            assert rows[-1]['clip'] == 'Idle'
            assert all(a['time'] <= b['time'] for a, b in pairwise(rows))
            assert all(dist(r['root'], r['hpx']) < 1e-6 for r in rows[-10:])
            land = next(i for i, r in enumerate(rows) if r['clip'] == 'LandSoft')
            planted = [r for r in rows[land:] if dist(r['root'], r['hpx']) < 1e-6]
            heights = [min(r['soles']) for r in planted]
            assert min(heights) >= -1e-6, (name, min(heights))
            print(name, 'landing closest sole range m', min(heights), max(heights))
            if name == 'walkM04':
                # The same grasp until the return clip opens the fingers.
                gaps = [dist(r['right']['world'], r['tool']['world']) for r in rows[169:175]]
                assert max(gaps)-min(gaps) < .001, gaps
            if name == 'walkS09':
                grip = next(i for i, r in enumerate(rows[100:], 100) if r.get('owner') == 'hand_r')
                assert rows[grip-1]['lens'] and rows[grip]['lens']
            for key in ['hand', 'right', 'leftFoot', 'rightFoot']:
                print(name, key, 'peak m/frame', max((dist(a[key]['world'], b[key]['world']), b['i'])
                                                     for a, b in pairwise(rows)))
            continue
        held = rows[:81]
        assert all(r['view'] == 'focus' and r['tool']['visible'] for r in held), name
        assert all(not r.get('submitted') for r in rows[81:])
        if name != 'S05':
            assert dist(held[-1]['fire'], held[-1]['guide']) < 1e-6, name
        if name not in ('S05', 'S01'):
            peak = max((dist(r['tool']['world'], r['guide']), r['i']) for r in held)
            assert peak[0] < .0001, (name, peak)
            if name != 'M01':
                assert all(dist(r['tool']['world'], r['submitted']) < 1e-6 for r in held)
            print(name, 'socket vs guide m/frame', peak)
        print(name, 'peak/frame/travel/net/reversals/dv', travel(held, 'tool'))
    sys.exit(0)


for r in frames:
    at = (r['name'], r['i'])
    if '-fire' in r['name'] and r['i'] > 2:
        continue  # the camera has departed with the shot
    # A09 at 80 degrees crops the wrist pivot. The fist, grip and shaft remain visible.
    if r['pitch'] == 80:
        assert r['fist']['visible'] and r['mid']['visible'], at
    if r['pitch'] != 80:
        assert r['hand']['visible'], at
    assert r['grip']['visible'], at
    assert r['poseDraw'] == r['contactDraw'], at
    assert r['arrow'] != r['blocked'] and r['gap'] < .001, at
    if r['arrow']:
        assert max(r['support'], r['nock'], r['tail'], r['contact']) < .001, at
        if r['power'] is not None and r['poseDraw'] == r['draw']:
            assert r['tip'] < .001, at
    if r['power'] is not None:
        assert r['power'] == r['submission'] == r['draw'], at

for name in ['ordinary', 'direct', 'turn', 'turnDirect', 'left', 'leftDirect', 'away']:
    rows = groups[name]
    peak = max((displacement(rows[0], r, k), r['i'], k) for r in rows for k in ['hand', 'grip'])
    print(name, 'max px, frame, joint', peak)
    assert peak[0] <= .5 and all(r['side'] == (-1 if name.startswith('left') else 1) for r in rows)
    for a, b in pairwise(rows):
        if a['yaw'] != b['yaw']:
            assert a['axis'] != b['axis'] and dist(a['lens'], b['lens']) > .001

for a, b in zip(groups['origin'], groups['away']):
    for k in ['hand', 'grip']:
        assert dist(a[k]['pos'], b[k]['pos']) < .0001 and turn(a[k]['rot'], b[k]['rot']) < .05

for draw in ['0.55', '0.975', '1']:
    a, b, c = groups['pitch'+draw]
    steps = [displacement(a, b)] + [r['jump'] for r in groups['bisect'+draw]]
    print(draw, 'pitch px', steps[0], steps[-1])
    assert max(steps[0], displacement(b, c)) < 1 and all(y < x for x, y in pairwise(steps))
    assert turn(a['hand']['rot'], b['hand']['rot']) < 1

roof = groups['roof']
assert all(r['blocked'] == (r['pitch'] == 38.8) for r in roof)
assert roof[15]['fold'] == 1 and roof[-1]['fold'] == 0 and displacement(roof[0], roof[-1]) < .5
assert groups['charge'][-1]['clip'] == 'Hold' and groups['charge'][-1]['draw'] == 1
assert groups['shoulder'][-1]['view'] != 'focus' and groups['focus'][-1]['view'] == 'focus'
# The destination changes immediately, while the lens is still behind the actor.
assert not groups['shoulder'][-1]['armsOnly'] and not groups['focus'][0]['armsOnly']
assert groups['focus'][-1]['armsOnly']
assert displacement(groups['charge'][0], groups['focus'][-1]) < .5
for names in [('charge', 'cancel', 'again', 'return'), ('roof',), ('focus', 'tap')]:
    samples = [r for n in names for r in groups[n]]
    peak = max((displacement(a, b), b['name'], b['i']) for a, b in pairwise(samples))
    print(names, 'max step px, segment, frame', peak)
assert displacement(*groups['charge'][:2]) <= .5
assert displacement(groups['focus'][-1], groups['tap'][0]) <= .5
assert all(a['poseDraw'] <= b['poseDraw'] for a, b in pairwise(groups['charge']))
assert all(a['poseDraw'] > b['poseDraw'] for a, b in pairwise(groups['cancel']))
# A new press during let-down keeps the unfinished draw but resets actual power.
for prev, press in [(groups['cancel'][-1], groups['again'][0]), tuple(groups['A01-0-right-retry1'][1:3])]:
    assert 0 < press['poseDraw'] < prev['poseDraw'] and press['submission'] == 0
    assert displacement(prev, press) < 30
assert all(displacement(a, b) < 30 for a, b in pairwise(roof))


for name, rows in groups.items():
    if name.endswith('-hold'):
        cap = next(i for i, r in enumerate(rows) if r['power'] == 1)
        end = rows[cap:]
        assert len(end) >= 16 and all(r['clip'] == 'Hold' for r in end)
        assert all(r['mid']['visible'] and r['end']['visible'] for r in end)
        for k in ['hand', 'grip', 'mid', 'end']:
            assert travel(end, k)[2] < .001, (name, k)
        assert max(dist(r['eye'], end[0]['eye']) for r in end) < 1e-6
        rows = rows[cap-15:]
    elif '-retry' in name:
        wait = int(name[-1])
        press = rows[wait+1]
        assert press['submission'] == 0 < press['poseDraw'] < rows[wait]['poseDraw']
        # All five histories must trace the same let-down until overtaken by the new pull.
        ref = groups[name[:-1]+'5']
        for a, b in zip(rows, ref):
            if a['power'] and a['power'] >= b['poseDraw']:
                break
            assert max(displacement(a, b, k) for k in ('hand', 'grip', 'mid')) < .001, (name, a['i'])
        assert rows[-1]['poseDraw'] == rows[-1]['power']
    elif '-fire' in name:
        assert rows[2]['release']['draw'] == rows[2]['power']
        assert rows[3]['clip'] == 'Release' and not rows[3]['arrow']
        held, flying = rows[2]['end'], rows[3]['flight']
        assert dist(held['world'], flying['world']) < .001, name
        print(name, 'handoff px', dist((held['x'], held['y']), (flying['x'], flying['y'])))
        assert dist(rows[2]['grip']['world'], rows[3]['grip']['world']) < .01
        continue
    else:
        continue
    print(name, 'peak/frame/travel/net/reversals/dv', {k: travel(rows, k) for k in ('hand', 'grip', 'mid')})

if '--pixels' in sys.argv:
    from PIL import Image, ImageChops, ImageStat
    for name in ['ordinary', 'away', 'pitch0.975', 'roof', 'charge', 'A09-80-left-retry1', 'A01-0-right-hold']:
        by_index = {r['i']: r for r in groups[name]}
        if name.endswith('-hold'):
            full = next(i for i, r in by_index.items() if r['power'] == 1)
            pairs = [(full, full+1), (full, full+8)]
        else:
            pairs = [(1, 2), (2, 3)] if name.endswith('retry1') else [(0, 1), (1, 2)]
        for i, j in pairs:
            with Image.open(out / f'{name}-{i}.png') as a, Image.open(out / f'{name}-{j}.png') as b:
                delta = ImageChops.difference(a.convert('RGB'), b.convert('RGB'))
            for key in ['hand', 'grip']:
                point = by_index[i][key]
                x, y = round(point['x']), round(point['y'])
                patch = delta.crop((x-48, y-48, x+48, y+48))
                print(name, i, j, key, 'mean |RGB delta|', round(sum(ImageStat.Stat(patch).mean)/3, 2))
