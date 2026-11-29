"""Inspect the real viewport, minimap drag and map seams at every camera stop."""
import argparse
import base64
import json
import os
import subprocess
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright
from review_campaign_terrain import open_stage

cli = argparse.ArgumentParser()
cli.add_argument('--base', required=True)
cli.add_argument('--out', required=True, type=Path)
cli.add_argument('--baseline', action='store_true', help='Collect before images on the old lens.')
cli.add_argument('--motion', action='store_true', help='Save a continuous public minimap drag as MP4.')
args = cli.parse_args()
args.out.mkdir(parents=True, exist_ok=True)

devices = {'desktop': (1120, 720), 'portrait': (390, 844), 'landscape': (844, 390)}
stops = {'center': (.5, .5), 'north-west': (.014, .014), 'north': (.5, .014),
         'north-east': (.986, .014), 'east': (.986, .5), 'south-east': (.986, .986),
         'south': (.5, .986), 'south-west': (.014, .986), 'west': (.014, .5)}
cases = [('desktop', 2), ('desktop', 7), ('desktop', 10), ('portrait', 5), ('landscape', 2)]
pending = """async ()=>{
  await new Promise(requestAnimationFrame);
  const s=HonroApp.scene,l=s.currentLens(),m=HonroTopview.space.map;
  const W=m.width*m.tileWidth,H=m.height*m.tileHeight,pane=document.querySelector('.tv-ground-map');
  const density=parseFloat(pane.style.width)/W;
  const extent=[...pane.querySelectorAll('.tv-field-exterior:not([hidden])')].map(el=>[
    parseFloat(el.style.left)/density,(parseFloat(el.style.left)+parseFloat(el.style.width))/density
  ]);
  const translate=pt=>{
    const {x,y}=s.world(pt.x,pt.y,26);return s.screenPoint(x,y,26);
  };
  return {viewport:[l.w,l.h],optical:l.opticalX,center:[s.cx,s.cy],zoom:l.k,strength:l.strength,
    corners:l.corners,covered:l.corners.every(p=>p.y>=-.001&&p.y<=H+.001&&
      (p.x>=-.001&&p.x<=W+.001||extent.some(([left,right])=>p.x>=left&&p.x<=right))),
    inverseError:Math.max(...l.corners.map(p=>{const u=l.screen(p.x,p.y),v=translate(u);return Math.hypot(u.x-v.x,u.y-v.y);})),
    apron:extent,minimapClip:[l.view.x<-.01,l.view.right>W+.01],range:[W,H]};
}"""
report = {}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM', '/usr/bin/chromium'),
                                 args=['--no-sandbox'])
    for device, stage in cases:
        w, h = devices[device]
        page = browser.new_page(viewport={'width': w, 'height': h}, is_mobile=device != 'desktop',
                                has_touch=device != 'desktop', device_scale_factor=1)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        open_stage(page, args.base, stage)
        mini = page.locator('#minimap').bounding_box()
        coords = {key: (mini['x']+u*mini['width'], mini['y']+v*mini['height'])
                  for key, (u, v) in stops.items()}
        stem = f'{device}-{stage:02}'
        modes = [('off', 1.25), ('default', .04), ('strong', .04), ('strong', 1.25), ('strong', 3)]
        report[stem] = {}
        for lens, zoom in modes:
            page.evaluate("""([mode,zoom])=>{
              const s=HonroApp.scene;
              HonroTopview.perspectiveStrength=mode==='default'?undefined:mode;
              s.storyFrame=null;s.storyTween=null;s.goalFocus=null;s.manual=true;
              const m=HonroTopview.space.map;s.placeCamera(m.width*m.tileWidth/2,m.height*m.tileHeight/2,zoom);
            }""", [lens, zoom])
            frames = report[stem][f'{lens}/{zoom}'] = {}
            for side, point in coords.items():
                if device == 'desktop':
                    page.mouse.click(*point)
                else:
                    page.touchscreen.tap(*point)
                row = frames[side] = page.evaluate(pending)
                if not args.baseline:
                    assert row['optical'] == row['viewport'][0]/2 and row['covered'], (stem, side, row)
                    assert row['inverseError'] < .001, (stem, side, row)
                if lens == 'strong' and zoom == .04:
                    if not args.baseline and stage == 2 and side in ('west', 'east'):
                        alpha = page.evaluate('''side=>{
                          const edge=document.querySelector(`[data-edge=${side}]`);
                          const context=edge.getContext('2d'),x=side==='west'?edge.width-30:30;
                          return context.getImageData(x,690,1,1).data[3];
                        }''',side)
                        assert alpha==0, (stem, side, 'river cap', alpha)
                    page.wait_for_timeout(85)
                    page.screenshot(path=args.out/f'{stem}-{side}.jpg', quality=81)
            assert frames['west']['center'][0] < frames['center']['center'][0] < frames['east']['center'][0]
            assert frames['north']['center'][1] <= frames['center']['center'][1] <= frames['south']['center'][1]
        if args.motion and device == 'desktop' and stage == 2:
            page.evaluate("""()=>{const s=HonroApp.scene;
                s.placeCamera(s.cx,s.cy,s.cameraLimits(s.cx,s.cy,.04).min);
            }""")
            session = page.context.new_cdp_session(page)
            with tempfile.TemporaryDirectory() as tmp:
                folder = Path(tmp)
                times = []
                def frame(event):
                    (folder/f'{len(times):04}.jpg').write_bytes(base64.b64decode(event['data']))
                    times.append(event['metadata']['timestamp'])
                    session.send('Page.screencastFrameAck', {'sessionId': event['sessionId']})
                session.on('Page.screencastFrame', frame)
                session.send('Page.startScreencast', {'format': 'jpeg', 'quality': 77, 'maxWidth': 870})
                start = coords['center']
                page.mouse.move(*start)
                page.mouse.down()
                track = []
                for stop in ['west', 'north-west', 'north', 'north-east', 'east',
                             'south-east', 'south', 'south-west', 'west', 'center']:
                    end = coords[stop]
                    for step in range(1, 9):
                        t = step/8
                        page.mouse.move(*(a+(b-a)*t for a, b in zip(start, end)))
                        page.wait_for_timeout(24)
                    track.append(page.evaluate(pending))
                    start = end
                page.mouse.up()
                session.send('Page.stopScreencast')
                session.remove_listener('Page.screencastFrame', frame)
                assert len(times) >= 35, len(times)
                if not args.baseline:
                    assert all(p['optical'] == w/2 and p['covered'] for p in track), track
                report[stem]['continuousDrag'] = track
                listing = ''.join(f"file '{i:04}.jpg'\nduration {max(.014,times[i+1]-t) if i+1<len(times) else .06:.4f}\n"
                                  for i, t in enumerate(times))
                (folder/'frames.txt').write_text(listing+f"file '{len(times)-1:04}.jpg'\n")
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i',
                                'frames.txt', '-vf', 'fps=24,scale=trunc(iw/2)*2:trunc(ih/2)*2',
                                '-c:v', 'libx264', '-crf', '24', '-pix_fmt', 'yuv420p',
                                '-movflags', '+faststart', str((args.out/'minimap-pan.mp4').resolve())],
                               cwd=folder, check=True)
            session.detach()
        assert not errors, errors
        print(stem, 'bounds verified' if not args.baseline else 'baseline captured', flush=True)
        page.close()
    browser.close()
(args.out/'edges.json').write_text(json.dumps(report, indent=2)+'\n')
