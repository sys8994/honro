"""Actual game HPX capture. No source or physics changes. Test overrides are manifest in receipts."""
import argparse
from base64 import b64decode
from collections import Counter
from hashlib import sha256
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys
import time
from types import SimpleNamespace
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

HERE=Path(__file__).parent
ROOT=Path(os.environ.get('CHAR_HPX_REPO',Path.cwd()))
PRIOR=Path(os.environ.get('CHAR_HPX_PRIOR','/workspace/scratch/q3-v31/evidence'))
sys.path[:0]=[str(PRIOR),str(ROOT/'topview/tests')]
spec=importlib.util.spec_from_file_location('native_entry',PRIOR/'capture-native.py')
entry=importlib.util.module_from_spec(spec)
spec.loader.exec_module(entry)
from native_presentation import CLOCK

FIXTURES = {
    'jump': "",
    'jump-hud': "",
    'archery': "",
    'walk-jump': "",
    'ledge': """() => {
        const {engine}=HonroApp, actor=engine.active;
        const w=engine.combat3d, x=2.6, y=11.56;
        const lower=w.support(x,y,Infinity,face=>face.landable);
        const upper=w.support(x,10.86,Infinity,face=>face.landable);
        if(!lower||!upper||Math.abs(upper.z-lower.z-1.05)>.08)throw Error('Native Lab 1.05 m lip not found');
        engine.placeWorldActor(actor,{xyz:{x,y,z:lower.z}},true);
        return {source:'existing Lab cliff edge, native jump then HPX orderMotion toward lip',
          lower:{x,y,z:lower.z},upper:{x,y:10.86,z:upper.z}};
    }""",
    'cliff': """() => {
        const {engine}=HonroApp,actor=engine.active;
        const w=engine.combat3d,x=21.80,y=10.86;
        const upper=w.support(x,y,Infinity,face=>face.landable);
        const lower=w.support(x,12.4,Infinity,face=>face.landable);
        if(!upper||!lower||upper.z-lower.z<2.5)throw Error('Native Lab cliff not found');
        engine.placeWorldActor(actor,{xyz:{x,y,z:upper.z}},true);
        return {source:'existing Lab cliff, HPX orderMotion across support boundary only',
          upper:{x,y,z:upper.z},lower:{x,y:12.4,z:lower.z}};
    }""",
    'drop': """() => {
        const {engine}=HonroApp, actor=engine.active, foot=engine.actorWorld(actor);
        const floor=engine.combat3d.support(foot.x,foot.y,foot.z+.1, face=>face.landable);
        if(!floor)throw Error('No actual CTE floor at the fixture foot');
        const position={x:foot.x,y:foot.y,z:floor.z+3.4};
        if(!engine.placeWorldActor(actor,{xyz:position},true))throw Error('Could not stage hard drop');
        return {source:'placeWorldActor above starting CTE floor',position,floor:floor.z,surface:floor.surfaceId};
    }""",
    'air-impulse': """() => {
        const {engine}=HonroApp, actor=engine.active, foot=engine.actorWorld(actor);
        const kick={x:180,y:0,z:305};
        const source={owner:'fixture-external',skill:'A07',shot:1};
        engine.hurt(actor,9,source.owner,true,undefined,undefined,'environment',source.skill,source);
        engine.worldBodies.impulse(actor,kick,source);
        return {source:'actual engine hurt and worldBodies.impulse',foot,kick};
    }""",
    'ground-impulse': """() => {
        const {engine}=HonroApp, actor=engine.active, foot=engine.actorWorld(actor);
        const kick={x:170,y:0,z:0};
        const source={owner:'fixture-external',skill:'A07',shot:1};
        engine.hurt(actor,9,source.owner,true,undefined,undefined,'environment',source.skill,source);
        engine.worldBodies.impulse(actor,kick,source);
        return {source:'actual engine hurt and horizontal worldBodies.impulse',foot,kick};
    }""",
    'skid': """async () => {
        const {engine,scene}=HonroApp, actor=engine.active, start=engine.actorWorld(actor), w=engine.combat3d;
        const {frictionAt}=await import(new URL('topview/src/hpx-parameters.mjs',document.baseURI));
        const profile=engine.worldBodies.profile(actor);
        const [xmin,ymin,xmax,ymax]=w.collision.bounds;
        const occupied=engine.b.units.filter(u=>u!==actor&&!u.dead).map(u=>engine.actorWorld(u));
        const viable=[];
        for(let x=xmin+1; x<xmax-1; x+=.35)for(let y=ymin+1;y<ymax-1;y+=.35){
          const f=w.support(x,y,Infinity,face=>face.landable);
          if(!f||f.kind!=='slope'&&f.kind!=='ground'||f.material==='water')continue;
          const [mu]=frictionAt(f,profile.grip), n=f.normal;
          const slope=Math.hypot(n.x,n.y)/n.z;
          if(slope<mu+.07||slope>1.7)continue;
          const dx=n.x/n.z,dy=n.y/n.z;
          const down=w.support(x+dx,y+dy,f.z+1,face=>face.landable);
          const low=w.support(x+2*dx,y+2*dy,f.z+1,face=>face.landable);
          if(!down||!low||down.z>=f.z-.25||low.z>=down.z-.25)continue;
          if(occupied.some(p=>Math.min(Math.hypot(p.x-x,p.y-y),Math.hypot(p.x-low.x,p.y-low.y))<3.2))continue;
          viable.push({f,x,y,z:f.z,d:Math.hypot(x-start.x,y-start.y), mu,slope});
        }
        viable.sort((a,b)=>a.d-b.d);
        const location=viable[0];
        if(!location)throw Error('No sustained slippery natural slope found');
        const p={x:location.x,y:location.y,z:location.z};
        engine.placeWorldActor(actor,{xyz:p},true);
        return {source:'position on native sloped CTE support',position:p,n:location.f.normal,surface:location.f.surfaceId,
          material:location.f.material,mu:location.mu,slope:location.slope};
    }""",
    'corpse': """() => {
        const {engine}=HonroApp, hero=engine.active, foot=engine.actorWorld(hero);
        const actor=structuredClone(hero);
        Object.assign(actor,{id:'hpx-diagnostic-companion',name:'설오',acted:true});
        engine.b.units.push(actor);
        const position={x:foot.x+.90,y:foot.y+.15,z:foot.z+1.75};
        engine.placeWorldActor(actor,{xyz:position},true);
        hpxEvidence.actorId=actor.id;
        const source={owner:hero.id,skill:'A07',shot:1};
        engine.hurt(actor,actor.hp+999,source.owner,true,undefined,undefined,'environment',source.skill,source);
        if(!actor.dead)throw Error('HPX copy did not enter native dead state');
        return {source:'temporary copy of existing Seolo, then actual engine fatal hurt in air',position,actor:actor.id};
    }""",
}

def clip_counts(frames):
    return Counter(frame['clip'] for frame in frames if frame.get('clip'))

FOCUS="""({point,zoom,yaw}) => {
  if(!point)return null;
  const {engine,scene}=HonroApp, legacy=engine.combat3d.toLegacy(point, false);
  const xy=HonroTopview.projection.forward(legacy.x,legacy.y);
  scene.manual=true;
  HonroAttackCamera?.manual(scene);
  if(Number.isFinite(yaw))scene.viewYaw=yaw;
  scene.placeCamera(xy.x,xy.y,zoom);
  if(!hpxEvidence.hasCameraHook){
    hpxEvidence.hasCameraHook=true;
    const prepareFrame=scene.prepareFrame;
    scene.prepareFrame=function(...args){
      const result=prepareFrame.apply(this,args);
      const focus=hpxEvidence.positionCamera;
      if(focus){
        this.artilleryTrackingZ=focus.z;
        if(focus.yaw!==null)this.viewYaw=focus.yaw;
        this.placeCamera(focus.x,focus.y,focus.zoom);
      }
      return result;
    };
  }
  const camera={x:scene.cx,y:scene.cy,zoom:scene.zoomLevel,z:point.z,yaw};
  hpxEvidence.positionCamera=camera;
  return camera;
}"""

def fixture_focus(page,case,setup):
    point=(setup.get('position') or setup.get('foot') or setup.get('lower')).copy()
    zoom=2.0
    yaw=None
    if case=='ledge':
        point={'x':2.6,'y':11.45,'z':.95}
    elif case=='cliff':
        point={'x':21.32,'y':12.2,'z':3.85}
        zoom=.82
    elif case=='drop':
        point['z']-=1.15
        zoom=1.25
    elif case=='corpse':
        point['z']-=.6
        point['x']+=.4
        zoom=1.55
    elif case=='air-impulse':
        point['x']+=.95
        point['z']+=.95
        zoom=1.84
    elif case=='ground-impulse':
        point['z']+=.72
        point['x']+=.15
    elif case=='skid':
        point['x']+=setup['n']['x']*1.3
        point['y']+=setup['n']['y']*1.3
        point['z']+=.18
        yaw=.34
    return page.evaluate(FOCUS,{'point':point,'zoom':zoom,'yaw':yaw})

def step_case(page,out,case,fps,seconds,early_arrow_release=False):
    frames=[]
    cdp=page.context.new_cdp_session(page)
    page.evaluate(CLOCK)
    try:
        page.wait_for_function('presentationClock.ready()',polling=40,timeout=15000)
        page.evaluate('presentationClock.pause()')
        folder=out/'frames'
        folder.mkdir(exist_ok=True)
        repeats=round(seconds*fps)
        setup=None
        bow_released=False
        held_frames=0
        for index in range(repeats):
            if index==2 and case in ('jump','jump-hud','walk-jump','ledge'):
                if case=='jump-hud':
                    box=page.locator('#jump').bounding_box()
                    if not box: raise RuntimeError('Native 도약 HUD is not visible')
                    page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
                else:
                    page.keyboard.press('Control')
            elif index==1 and FIXTURES[case]:
                setup=page.evaluate(FIXTURES[case])
                setup['camera']=fixture_focus(page,case,setup)
            elif index==5 and case=='walk-jump':
                page.keyboard.down('KeyD')
            elif index==24 and case=='walk-jump':
                page.keyboard.up('KeyD')
            elif index==39 and case=='corpse':
                page.evaluate("""() => {
                  const {engine}=HonroApp, corpse=engine.unit(hpxEvidence.actorId);
                  engine.worldBodies.impulse(corpse,{x:145,y:-65,z:120},{owner:engine.active.id,skill:'A07',shot:2});
                }""")
            elif case=='archery':
                if index==13:
                    page.keyboard.down('Space')
                if index>19 and not bow_released:
                    ready=page.evaluate("""early=>{
                      if(early)return HonroApp.spatialCharge?.power>=.995;
                      const pose=hpxEvidence.frames.at(-1);
                      return pose?.arrow&&pose.clip==='Hold'&&pose.renderedLaunch?.draw>=.999999&&
                        HonroApp.spatialCharge?.power>=.999999;
                    }""",early_arrow_release)
                    held_frames=held_frames+1 if ready else 0
                    if held_frames>=(1 if early_arrow_release else 5):
                        page.keyboard.up('Space')
                        bow_released=True
            if case in ('ledge','cliff') and index in (2,28 if case=='ledge' else 22):
                order={'x':0,'y':-1 if case=='ledge' else 1} if index==2 else None
                page.evaluate('value=>hpxEvidence.order=value',order)
            callbacks=page.evaluate('dt=>presentationClock.advance(dt)',1000/fps)
            if callbacks<1: raise RuntimeError('No native frame was scheduled')
            state=page.evaluate('hpxEvidence.frames.at(-1) ?? hpxEvidence.sample()')
            screenshot=cdp.send('Page.captureScreenshot',{'format':'jpeg','quality':93,'captureBeyondViewport':False})
            (folder/f'{index:03d}.jpg').write_bytes(b64decode(screenshot['data']))
            frames.append({**state,'frame':index,'relativeSeconds':index/fps})
            if index%15==0:
                print(f'{case} {index+1}/{repeats}: {state.get("clip")} {state.get("xyz")}',flush=True)
    finally:
        cdp.detach()
        page.evaluate('window.presentationClock?.resume()')
        page.evaluate("""() => {
          hpxEvidence.positionCamera=null;
          hpxEvidence.order=null;
          HonroApp.scene.artilleryTrackingZ=undefined;
        }""")
    subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate',str(fps),'-i',str(folder/'%03d.jpg'),
                    '-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-threads','2','-c:v','libx264','-preset','fast',
                    '-crf','17','-pix_fmt','yuv420p','-movflags','faststart',str(out/'motion.mp4')],check=True)
    return {'mode':'native browser and engine at fixed presentation cadence; ordinary Control when applicable',
            'fixture':setup,'captureRate':fps,'frameCount':len(frames),'visibleFull':sum(bool((r.get('bounds') or {}).get('full')) for r in frames),
            'clips':clip_counts(frames),'frames':frames}

def open_once(page, cli, actual, out):
    args=SimpleNamespace(base=cli.base,out=out,case=cli.entry,skill=cli.skill,expected_glb=actual)
    if cli.direct:
        if cli.entry!='stage-01':raise ValueError('Direct fixture applies only to Stage 01')
        from native_entry import enter_capture
        from world3d_review import ready
        page.goto(cli.base,wait_until='domcontentloaded')
        page.wait_for_function("window.HonroApp?.screen==='title'",timeout=240000)
        enter_capture(page)
        ready(page)
        page.wait_for_function('HonroApp.canInput() && HonroApp.engine.usesWorldPhysics')
    else:
        entry.open_game(page,args)
    print('ordinary HPX scene loaded',flush=True)
    page.evaluate("""() => {
      const {settings}=HonroApp.profile;
      settings.playerSpeed=1;
      settings.speed=1;
    }""")
    if not cli.default_camera:
        entry.frame_native_camera(page,'manual-tactical')
        if cli.zoom_out:
            canvas=page.locator('#battlecanvas').bounding_box()
            page.mouse.move(canvas['x']+canvas['width']*.53,canvas['y']+canvas['height']*.44)
            page.mouse.wheel(0,cli.zoom_out)
            page.wait_for_timeout(160)
    page.wait_for_function('!!HonroApp.engine.active?.hpx?.ground')
    state=page.evaluate((HERE/'trace.js').read_text())
    print('setup',json.dumps(state),flush=True)

def browser_case(page, cli, out):
    if cli.real:
        start=time.monotonic()-cli.video_origin
        page.wait_for_timeout(320)
        if cli.case=='jump-hud':
            page.locator('#jump').click()
        else:
            page.keyboard.press('Control')
        page.wait_for_function("""() => {
          const jump=hpxEvidence.events.findLast(e=>e.type==='jump'&&e.accepted);
          if(!jump)return false;
          const state=hpxEvidence.frames.at(-1);
          return state?.grounded&&state.land?.at>jump.after.time&&state.time>state.land.at+.42;
        }""",polling=60,timeout=35000)
        page.wait_for_timeout(350)
        stop=time.monotonic()-cli.video_origin
        cli.video_slices.append((out/'motion.mp4',start,stop))
        mode={'mode':'ordinary title/game and control, stock unmodified animation and engine wall clock',
              'videoClock':'Chromium video, wall-clock trim using browser creation and input bracket',
              'wallSeconds':stop-start}
    else:
        if cli.case=='archery':
            if not page.evaluate('HonroApp.scene.aimMode()'):
                page.keyboard.press('z')
            page.wait_for_function('HonroApp.scene.aimMode()')
            yaw=entry.live_conditions(page)['yaw']
            entry.aim(page,cli.archery_elevation,yaw)
        mode=step_case(page,out,cli.case,cli.fps,cli.seconds,cli.early_arrow_release)
        if cli.case=='archery':
            mode.update(elevationTarget=cli.archery_elevation,earlyArrowRelease=cli.early_arrow_release)
    data=page.evaluate("""() => ({events:hpxEvidence.events,inputs:hpxEvidence.inputs,timeOrigin:hpxEvidence.timeOrigin,nativeTrace:hpxEvidence.frames})""")
    if cli.case in ('jump','jump-hud','ledge','walk-jump') and not any(event['type']=='jump' and event['accepted'] for event in data['events']):
        raise RuntimeError('Native jump was not accepted')
    if cli.case=='archery' and not any(event['type']=='topviewActorLaunch' for event in data['events']):
        raise RuntimeError('Native archery launch was not accepted')
    return {**mode,**data}

def main():
    arg=argparse.ArgumentParser()
    arg.add_argument('--base',default='http://127.0.0.1:8893/')
    arg.add_argument('--entry',choices=['practice','stage-01'],default='practice')
    arg.add_argument('--skill',default='A01')
    arg.add_argument('--out',type=Path,required=True)
    arg.add_argument('--case',choices=FIXTURES,default='jump')
    arg.add_argument('--fps',type=int,default=30)
    arg.add_argument('--seconds',type=float,default=1.65)
    arg.add_argument('--default-camera',action='store_true')
    arg.add_argument('--real',action='store_true')
    arg.add_argument('--record-jump',action='store_true')
    arg.add_argument('--archery-elevation',type=float,default=80)
    arg.add_argument('--early-arrow-release',action='store_true')
    arg.add_argument('--direct',action='store_true')
    arg.add_argument('--batch',nargs='+',choices=FIXTURES)
    arg.add_argument('--zoom-out',type=int,default=180)
    arg.add_argument('--width',type=int,default=900)
    arg.add_argument('--height',type=int,default=660)
    arg.add_argument('--dpr',type=float,default=.67)
    cli=arg.parse_args()
    cli.out.mkdir(parents=True,exist_ok=True)
    cli.base=cli.base.rstrip('/')+'/'
    base_path=urlsplit(cli.base).path
    manifest=entry.fetch(cli.base,'topview/assets/characters3d/manifest.json')
    expected=json.loads(manifest)['seolo']['glbSha256']
    wanted={'topview/assets/characters3d/seolo.glb','topview/assets/characters3d/manifest.json','topview/src/character-motion.mjs',
            'topview/src/world3d-actors.mjs','topview/src/hpx-world.mjs','topview/src/hpx-body.mjs','topview/src/engine.mjs',
            'topview/src/seolo-archery.mjs','topview/src/seolo-launch.mjs','topview/src/seolo-launch-sockets.mjs',
            'topview/data/cte-lab-world3d.json.gz','topview/data/cte-act1-01-world3d.json.gz',
            'topview/generated/native.json',''}
    hashes={}
    errors=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),
                                  args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        options={'viewport':{'width':cli.width,'height':cli.height},'device_scale_factor':cli.dpr}
        if cli.real or cli.record_jump:
            options.update({'record_video_dir':cli.out/'original-recording',
                            'record_video_size':{'width':cli.width,'height':cli.height}})
        context=browser.new_context(**options)
        cli.video_slices=[]
        cli.video_origin=time.monotonic()
        page=context.new_page()
        page.set_default_timeout(65000)
        def received(response):
            path=urlsplit(response.url).path.removeprefix(base_path).lstrip('/')
            if path in wanted and path not in hashes and response.ok:
                hashes[path]=sha256(response.body()).hexdigest()
        page.on('response',received)
        page.on('pageerror',lambda e:errors.append(str(e)))
        try:
            open_once(page,cli,expected,cli.out)
            if cli.batch:
                initial=page.evaluate('hpxEvidence.sample()')
                batch=cli.batch
                base=cli.out
                result={'batch':{}}
                if cli.record_jump:
                    original=cli.real
                    real_out=base/'ordinary-jump'
                    real_out.mkdir(exist_ok=True)
                    cli.real=True
                    try:
                        actual=browser_case(page,cli,real_out)
                        actual.update({'case':'jump','source':cli.base,'entry':cli.entry,'hashes':hashes,
                                       'expectedGLB':expected,'errors':errors[:]})
                        (real_out/'receipt.json').write_text(json.dumps(actual,ensure_ascii=False,indent=2)+'\n')
                    except Exception as exc:
                        print(f'Screencast: {exc}',flush=True)
                    finally:
                        cli.real=original
                for case in batch:
                    cli.case=case
                    case_out=base/case
                    case_out.mkdir(exist_ok=True)
                    page.evaluate("""start=>{
                      const {engine}=HonroApp,actor=engine.active;
                      engine.b.units=engine.b.units.filter(u=>u.id!=='hpx-diagnostic-companion');
                      hpxEvidence.actorId=actor.id;
                      engine.placeWorldActor(actor,{xyz:start.xyz},true);
                      Object.assign(actor,{hp:start.hp,moveLeft:start.moveLeft,jumping:false,airborne:false});
                      hpxEvidence.frames.length=hpxEvidence.events.length=hpxEvidence.inputs.length=0;
                    }""",initial)
                    try:
                        detail=browser_case(page,cli,case_out)
                    except Exception as exc:
                        detail={'error':str(exc)}
                    detail.update({'case':case,'browser':browser.version,'source':cli.base,'entry':cli.entry,
                                   'hashes':hashes,'expectedGLB':expected,'errors':errors[:],
                                   'entryOrigin':'direct existing loader in isolated profile' if cli.direct else 'ordinary title, opening, tavern and controls'})
                    (case_out/'receipt.json').write_text(json.dumps(detail,ensure_ascii=False,indent=2)+'\n')
                    result['batch'][case]={key:detail.get(key) for key in ('case','mode','frameCount','visibleFull','clips','fixture','errors','error')}
                    print(json.dumps(result['batch'][case],ensure_ascii=False),flush=True)
            else:
                result=browser_case(page,cli,cli.out)
        except Exception as exc:
            result={'error':str(exc)}
            try: result['nativeTrace']=page.evaluate('window.hpxEvidence?.frames ?? []')
            except Exception: pass
            raise
        finally:
            result.update({'browser':browser.version,'source':cli.base,'entry':cli.entry,
                           'case':cli.case,'hashes':hashes,'expectedGLB':expected,'errors':errors})
            (cli.out/'receipt.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
            full_capture=page.video if cli.video_slices else None
            context.close()
            if full_capture:
                raw=Path(full_capture.path())
                for trimmed,start,stop in cli.video_slices:
                    subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',f'{start:.3f}','-i',str(raw),
                      '-t',f'{stop-start:.3f}','-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2',
                      '-threads','2','-c:v','libx264','-pix_fmt','yuv420p','-movflags','faststart',str(trimmed)],check=True)
            browser.close()
    print(json.dumps({k:result.get(k) for k in ('case','mode','frameCount','visibleFull','clips','fixture','errors')},ensure_ascii=False),flush=True)

if __name__=='__main__': main()
