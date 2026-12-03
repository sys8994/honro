"""Capture the actual CTE viewport. The motion is an art review, not campaign runtime."""
import argparse
import base64
import json
import math
import os
from pathlib import Path
import runpy
import subprocess
import tempfile

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[5]
HARNESS = runpy.run_path(str(ROOT / 'topview/tests/map-draft-browser.py'))
VIEW_HOOK = '''
  let reviewFire,reviewFireLight;
  window.honroTavernReview={
    ready:()=>actorRenderer?.entries.has('review-seolo')&&actorRenderer?.entries.has('review-innkeeper')&&
      propControllers.some(controller=>controller.stats().instances>0),
    async fire(at,lanterns){
      const {reviewCampfire}=await import('../src/ui2-rest.mjs');
      const group=new THREE.Group();group.position.set(at[0],at[2],at[1]);group.scale.setScalar(.81);scene.add(group);
      reviewFire=reviewCampfire(group,value=>value);
      group.traverse(node=>{if(node.isPointLight)reviewFireLight=node;});
      for(const [x,y,z] of lanterns){
        const light=new THREE.PointLight(0xffad66,2.3,2.65,2);
        light.position.set(x,z,y);scene.add(light);
      }
    },
    capture(pose,actor,clock,measure){
      setOverlay({domain:null});
      marks.visible=false;
      target.fromArray(pose.target);
      ({span,yaw,pitch}=pose);
      updateCamera();
      if(actor){
        const entry=actorRenderer.entries.get('review-seolo');
        entry.root.position.set(actor.at[0],actor.at[2],actor.at[1]);
        entry.root.rotation.y=actor.heading;
        actorRenderer.setPose(entry,{clip:actor.walk?'Walk':'Idle',phase:actor.walk?actor.phase:clock%1,active:true},clock);
      }
      reviewFire?.(clock,false);
      if(reviewFireLight)reviewFireLight.intensity*=.68;
      if(frame)cancelAnimationFrame(frame);
      draw(clock*1000);
      const eye={x:camera.position.x,y:camera.position.z,z:camera.position.y};
      const subjects={};
      for(const id of measure?['review-seolo','review-innkeeper']:[]){
        const root=actorRenderer.entries.get(id).root;
        const samples=[.85,1.48].map(height=>{
          const p=new THREE.Vector3(root.position.x,root.position.y+height,root.position.z);
          const gap=p.distanceTo(camera.position),ray=new THREE.Ray(camera.position.clone(),p.clone().sub(camera.position).normalize());
          const point={x:p.x,y:p.z,z:p.y};
          const blocker=propControllers.map(controller=>controller.pick(ray,gap-.20)).filter(Boolean)
            .sort((a,b)=>a.distance-b.distance)[0]?.id;
          const land=collision.sweep(eye,point,.02,null);
          const v=p.project(camera);
          return {blocker:blocker??(land?.t<.97?land.id:null),inside:Math.abs(v.x)<.96&&Math.abs(v.y)<.96&&Math.abs(v.z)<1};
        });
        subjects[id]=samples;
      }
      return {jpeg:canvas.toDataURL('image/jpeg',.91).split(',')[1],eye,subjects,canvas:[canvas.width,canvas.height]};
    }
  };
'''


def point_at(samples, lengths, distance):
    distance = max(0, min(distance, lengths[-1]))
    for i in range(1, len(samples)):
        if lengths[i] >= distance:
            t = (distance - lengths[i - 1]) / (lengths[i] - lengths[i - 1])
            return [a + (b - a) * t for a, b in zip(samples[i - 1], samples[i])]
    return samples[-1]


def ease(t):
    t = max(0, min(1, t))
    return t * t * (3 - 2 * t)


def pose_at(art, samples, lengths, seconds):
    speed = art['departure']['reviewSpeed']
    d = min(lengths[-1], max(0, seconds - .8) * speed)
    at = point_at(samples, lengths, d)
    a = point_at(samples, lengths, d - .40)
    b = point_at(samples, lengths, d + .50)
    u = d / lengths[-1]
    initial = art['camera']['desktop']
    ahead = point_at(samples, lengths, d + 1.25)
    blend, lift = ease(u / .24), ease((u - .11) / .89)
    follow = [at[0] * .62 + ahead[0] * .38, at[2] + .95, at[1] * .68 + ahead[1] * .32]
    pose = {'target': [x + (y - x) * blend for x, y in zip(initial['target'], follow)],
            'span': initial['span'] + 10.4 * lift, 'yaw': initial['yaw'] * (1 - lift),
            'pitch': initial['pitch'] + (.768 - initial['pitch']) * lift}
    woman = art['sockets']['innkeeper']
    idle_turn = math.atan2(woman[0] - at[0], woman[1] - at[1])
    direction = math.atan2(b[0] - a[0], b[1] - a[1])
    delta = math.atan2(math.sin(direction-idle_turn), math.cos(direction-idle_turn))
    actor = {'at': at, 'heading': idle_turn + delta * ease((seconds-.38)/.55),
             'walk': 0 < d < lengths[-1], 'phase': (d / (speed * art['departure']['reviewWalkPeriod'])) % 1}
    return pose, actor


def run(args):
    art = json.loads((args.directory / 'tavern-art.receipt.json').read_text())
    samples = art['departure']['samples']
    lengths = [0]
    for a, b in zip(samples,samples[1:]):
        lengths.append(lengths[-1] + math.dist(a,b))
    report = {'scope':'Stock HONRO CTE viewport, actors and rest fire with review-only camera/pose/light sockets.',
              'packetRevision':art['packetRevision'],'movement':'Prevalidated CTE support samples animated for visual review.',
              'runtime':'Campaign transition and UI are owned separately.','captures':{},'frames':[]}
    with sync_playwright() as tool:
        browser = tool.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
            args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)

        def intercept(route):
            response=route.fetch()
            code=response.text()
            if route.request.url.endswith('/editor/viewport.mjs'):
                key='  return {setMap,updateEntities,stats,'
                assert code.count(key)==1
                code=code.replace(key,VIEW_HOOK+key)
            else:
                code+='\nexport {campfire as reviewCampfire};\n'
            route.fulfill(response=response,body=code)

        page.route('**/topview/editor/viewport.mjs',intercept)
        page.route('**/topview/src/ui2-rest.mjs',intercept)
        ed=HARNESS['Editor'](page,args.base,args.directory)
        ed.import_map(args.directory/'final.hmap.json')
        report['editorIssues']=ed.status()['issues']
        assert not report['editorIssues'],report['editorIssues']
        ed.import_map(args.directory/'preview.hmap.json')
        assert not ed.status()['issues'],ed.status()['issues']
        HARNESS['clear_grid'](ed)
        ed.key('Escape')
        page.mouse.move(4,4)
        if page.locator('[data-eye=locations]').get_attribute('data-visible')=='true':
            ed.click('[data-eye=locations]')
        page.wait_for_function('window.honroTavernReview?.ready()',timeout=45000)
        page.evaluate('([at,lanterns])=>honroTavernReview.fire(at,lanterns)',
                      [art['sockets']['fire'],art['sockets']['lanternLightCenters']])

        def render(path,pose,actor,clock,measure=True):
            frame=page.evaluate('args=>honroTavernReview.capture(...args)',[pose,actor,clock,measure])
            path.write_bytes(base64.b64decode(frame.pop('jpeg')))
            return {'pose':pose,'actor':actor,'seconds':round(clock,3),**frame}

        def still(name,clock,override=None):
            pose,actor=pose_at(art,samples,lengths,clock)
            report['captures'][name]=render(args.directory/f'{name}.jpg',override or pose,actor,clock)

        for name,seconds in [('01-tavern-low',0),('02-yard-departure',2.7),('03-forest-turn',5.9),
                             ('04-tactical-arrival',.8+art['departure']['secondsAtReviewSpeed'])]:
            still(name,seconds)
        page.set_viewport_size({'width':760,'height':1120})
        ed.settle()
        still('05-tavern-portrait',0,art['camera']['portrait'])
        if not args.stills_only:
            fps=12
            page.set_viewport_size({'width':1100,'height':692})
            ed.settle()
            with tempfile.TemporaryDirectory(prefix='honro-tavern-') as temp:
                temp=Path(temp)
                full=.8+art['departure']['secondsAtReviewSpeed']+.5
                for i in range(math.ceil(full*fps)):
                    clock=i/fps
                    pose,actor=pose_at(art,samples,lengths,clock)
                    report['frames'].append(render(temp/f'{i:04}.jpg',pose,actor,clock,i%3==0))
                subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate',str(fps),
                    '-i',str(temp/'%04d.jpg'),'-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-crf','21',
                    '-pix_fmt','yuv420p','-movflags','+faststart',str(args.directory/'tavern-to-pass.mp4')],check=True)
        report['browser']=browser.version
        report['pageErrors']=ed.errors
        (args.directory/'browser-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        assert not ed.errors,ed.errors
        browser.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path)
    parser.add_argument('--base',default='http://127.0.0.1:3811')
    parser.add_argument('--stills-only',action='store_true')
    run(parser.parse_args())
