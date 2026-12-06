"""Record one actual practice skill through the production camp and UI.

Requires existing Python Playwright, Chromium and system ffmpeg/ffprobe with
libx264. No dependency is installed automatically. No engine tick, grounded
override, projectile/target placement, rank/profile assignment, or render clock
replacement is used. CDP JPEG timestamps retain wall-clock pace. Software
rendering and silent evidence do not establish hardware, speed or audio PASS.
The output remains VISUAL_PENDING until its real frames/video are inspected.
"""
import argparse
import base64
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import time

from playwright.sync_api import sync_playwright


def press(page, selector):
    page.locator(selector).first.click(timeout=60000)


def settle_story(page):
    for _ in range(160):
        before = page.evaluate("()=>{const d=HonroApp.dialogue;return d?JSON.stringify([d.id,d.title,d.index,d.lines[0]?.[1],d.lines[d.index]?.[2]?.rowId]):null;}")
        if before is None:
            break
        press(page, '[data-action=dialogue-next]:visible:enabled,.ui1-cinematic-actions button:visible:enabled')
        page.wait_for_function("before=>{const d=HonroApp.dialogue;return !d||JSON.stringify([d.id,d.title,d.index,d.lines[0]?.[1],d.lines[d.index]?.[2]?.rowId])!==before;}", arg=before)
    else:
        raise AssertionError('Actual story cursor did not finish')
    page.wait_for_function("!HonroApp.dialogue&&performance.now()>=(HonroApp.journeyInputAfter||0)")


def rest_ready(page):
    page.wait_for_function("()=>{const a=HonroApp,r=a.ui2Rest;return a.screen==='rest'&&r?.view.dataset.ready==='true'&&a.root.contains(r.view)&&r.renderer&&!r.renderer.released&&!r.controls.targets.inert;}", timeout=240000, polling=250)
    settle_story(page)


def enter_root_rest03(page, base):
    page.goto(base, wait_until='domcontentloaded', timeout=90000)
    page.wait_for_function("window.HonroApp?.screen==='title'", timeout=180000)
    if not page.evaluate('HonroApp.debugMode'):
        press(page, '.honro-title [data-action=settings]')
        press(page, '[data-action=settings-page][data-id=records]')
        press(page, '[data-action=settings-page][data-id=debug]')
        page.locator('#debug-mode-setting').check()
        page.wait_for_function("HonroApp.debugMode&&HonroApp.screen==='title'")
    # A supplied storage state is an actual previous debug-context export.
    # A fresh debug run reaches the book through its normal first camp.
    action = page.locator('.title-actions [data-action=rest]:enabled')
    if action.count():
        action.first.click()
    else:
        press(page, '.title-actions [data-action=debug-opening]:enabled')
    page.wait_for_function("document.getElementById('campaign-opening')||HonroApp.screen==='rest'", timeout=180000)
    if page.locator('#campaign-opening').count():
        skip = page.locator('#campaign-opening button[aria-label*="건너뛰기"]')
        skip.wait_for(timeout=60000)
        page.wait_for_function("document.getElementById('campaign-opening').dataset.endingBeat!==undefined")
        box = skip.bounding_box()
        page.mouse.move(box['x'] + box['width']/2, box['y'] + box['height']/2)
        page.mouse.down()
        try:
            page.wait_for_function("HonroApp.screen==='rest'", timeout=180000)
        finally:
            page.mouse.up()
    rest_ready(page)
    if page.evaluate('HonroApp.ui2Rest.stage') != 3:
        press(page, '.rest-screen [data-action=journey-book]')
        press(page, '[data-action=journey-select][data-id="3"]')
        press(page, '[data-action=journey-travel][data-id="3"]')
        rest_ready(page)
    assert page.evaluate('HonroApp.ui2Rest.stage') == 3


def choose_skill(page, skill, rank, out):
    page.wait_for_selector('.training-dialog', timeout=180000)
    crew = page.locator('[data-training-action=hero]').evaluate_all('nodes=>nodes.map(n=>({id:n.dataset.value,disabled:n.disabled}))')
    assert {r['id'] for r in crew} == {'archer','mage','knight','occultist'} and not any(r['disabled'] for r in crew), crew
    page.screenshot(path=str(out/'02a-four-hero-picker.png'))
    selected = []
    for cls in ['archer','mage','knight','occultist']:
        press(page, '[data-training-action=hero][data-value="'+cls+'"]')
        assert page.locator('[data-training-action=hero][data-value="'+cls+'"]').get_attribute('aria-pressed') == 'true'
        selected.append(cls)
    cls, branch = page.evaluate('id=>[HONRO_CORE.SKILLS[id].cls,HONRO_CORE.TALENT_MAP[id]?.branch??-1]', skill)
    press(page, '[data-training-action=hero][data-value="'+cls+'"]')
    press(page, '[data-training-action=branch][data-value="'+str(branch)+'"]')
    press(page, '[data-training-action=skill][data-value="'+skill+'"]')
    meter = page.locator('.ui3b-practice-rank meter')
    if meter.count():
        while int(meter.get_attribute('value')) != rank:
            delta = 1 if int(meter.get_attribute('value')) < rank else -1
            press(page, '[data-training-action=rank-step][data-value="'+str(delta)+'"]')
    else:
        press(page, '[data-training-action=rank][data-value="'+str(rank)+'"]')
    press(page, '[data-training-action=apply]')
    page.wait_for_function("id=>HonroApp.selected===id&&HonroApp.trainingSkill===id&&HonroApp.canInput()&&HonroApp.engine.grounded(HonroApp.engine.active)&&HonroApp.scene.worldStats.frame>1", arg=skill, timeout=240000, polling=150)
    return selected


OBSERVER = """()=>{
 const a=HonroApp,e=a.engine,s=a.scene,copy=value=>JSON.parse(JSON.stringify(value));
 const audit=window.skillUiCapture={timeOrigin:performance.timeOrigin,start:performance.now(),events:[],frames:[],j:[],done:false};
 const original=e.onEvent;
 const wrapped=function(ev){const result=original.call(this,ev);
   if(ev.type==='fx'&&['worldSkillShape','worldDamage','worldImpact','eaterSwallow','eaterRelease'].includes(ev.name))
     audit.events.push({at:performance.now(),event:copy(ev)});
   return result;};
 e.onEvent=wrapped;
 const originalJ=e.onAttackImpulse,j=function(event){originalJ?.call(this,event);audit.j.push({at:performance.now(),event:copy(event)});};
 e.onAttackImpulse=j;
 const sample=()=>{if(audit.done)return;
   const effects=s.projectiles3d.effects.filter(v=>v.worldShape).map(v=>({kind:v.worldShape.kind,age:v.age,life:v.life}));
   audit.frames.push({at:performance.now(),frame:s.worldStats.frame,phase:e.b.phase,shot:e.b.shot,power:a.power,charging:a.charging,
     projectiles:e.b.projectiles.map(p=>({id:p.id,skill:p.skill,mode:p.mode,xyz:p.xyz&&copy(p.xyz)})),effects,
     captured:e.b.units.filter(u=>u.eaterCapturedBy).map(u=>({id:u.id,by:u.eaterCapturedBy})),
     preview:s.pred?{kind:s.pred.spatialShape?.kind,radius:s.pred.radius,affected:s.pred.affected}:null});
   if(audit.frames.length>8192){audit.done=true;audit.error='Observer bound exceeded';return;}
   audit.raf=requestAnimationFrame(sample);};
 audit.cleanup=()=>{audit.done=true;cancelAnimationFrame(audit.raf);
   if(e.onEvent===wrapped)e.onEvent=original;if(e.onAttackImpulse===j)e.onAttackImpulse=originalJ;};
 audit.raf=requestAnimationFrame(sample);
 return {timeOrigin:audit.timeOrigin,start:audit.start};
}"""


def actual_state(page):
    return page.evaluate("""()=>{const a=HonroApp,e=a.engine,s=a.scene,
      l=s.currentLens(),d=s.artilleryDisplay,r=s.canvas.getBoundingClientRect();
      const camera=d&&{owner:s.artilleryTransition?'artillery-transition':s.artilleryPose?.kind??s.fieldCameraOwner,
        eye:d.position.toArray(),target:d.position.clone().set(0,0,-d.depth).applyQuaternion(d.rotation).add(d.position).toArray(),
        fov:d.fov,zoom:s.zoomLevel,aspect:r.width/r.height,viewport:{left:r.left,top:r.top,width:r.width,height:r.height},
        lens:{cx:l.cx,cy:l.cy,k:l.k,w:l.w,h:l.h,pitch:l.pitch,yaw:l.yaw}};return {
      selected:a.selected,training:a.training,mode:e.b.mode,phase:e.b.phase,shot:e.b.shot,
      active:e.active.id,cls:e.active.cls,power:a.power,lastPower:e.active.lastPower,angle:e.active.angle,
      elevation:e.aimElevation(e.active,HONRO_CORE.SKILLS[a.selected]),grounded:e.grounded(e.active),
      camera,preview:s.pred&&JSON.parse(JSON.stringify(s.pred)),
      targets:e.b.units.filter(u=>u.side===1).map(u=>({id:u.id,station:u.honroTrainingStation,hp:u.hp,shield:u.shield,dead:u.dead,eaterCapturedBy:u.eaterCapturedBy})),
      summons:e.b.units.filter(u=>u.summoned).map(u=>({id:u.id,kind:u.summonKind,owner:u.summonOwner,
        captureCount:u.eaterCaptureCount,captureRadius:u.eaterCaptureRadius,expires:u.summonExpires})),
      world:s.worldStats};}""")


def encode_video(out, frames, ffmpeg):
    if len(frames) < 2:
        raise AssertionError('At least two real displayed frames are required')
    ffprobe = shutil.which('ffprobe')
    if not ffprobe:
        raise RuntimeError('Required timestamp verifier ffprobe is missing; no dependency is installed automatically')
    delays = [b['timestamp']-a['timestamp'] for a,b in zip(frames,frames[1:])]
    if any(not math.isfinite(d) or d <= 0 for d in delays):
        raise AssertionError('Non-monotone screencast timestamps cannot establish normal playback time')
    relative = [frame['timestamp']-frames[0]['timestamp'] for frame in frames]
    ticks = [round(stamp*1000) for stamp in relative]
    if any(b <= a for a,b in zip(ticks,ticks[1:])):
        raise AssertionError('Displayed frames cannot be represented distinctly at the 1 ms video timebase')
    lines = ['ffconcat version 1.0']
    for index, frame in enumerate(frames):
        # JPEG otherwise supplies a 25 Hz timebase, which drops/rounds genuine
        # CDP samples. Quantize absolute PTS once so per-gap rounding cannot drift.
        lines += ["file '"+frame['file']+"'", 'option framerate 1000']
        if index+1 < len(frames):
            lines += ['duration '+format((ticks[index+1]-ticks[index])/1000,'.3f')]
    # The last observed frame has one timebase tick. An invented median hold or
    # duplicate final JPEG would extend a recording beyond its observed endpoint.
    (out/'capture.ffconcat').write_text('\n'.join(lines)+'\n')
    subprocess.run([ffmpeg,'-hide_banner','-loglevel','error','-y','-threads','1','-filter_threads','1','-safe','0','-f','concat','-i',str(out/'capture.ffconcat'),
                    '-fps_mode','vfr','-enc_time_base','1:1000','-c:v','libx264','-preset','ultrafast','-threads','1',
                    '-pix_fmt','yuv420p','-video_track_timescale','1000','-movflags','+faststart','-an',str(out/'actual-skill.mp4')], check=True)
    probe = json.loads(subprocess.check_output([ffprobe,'-v','error','-threads','1','-select_streams','v:0',
                    '-show_entries','frame=best_effort_timestamp_time:stream=time_base,nb_frames:format=duration',
                    '-of','json',str(out/'actual-skill.mp4')],text=True))
    pts = [float(frame['best_effort_timestamp_time']) for frame in probe['frames']]
    if len(pts) != len(frames):
        raise AssertionError(f'Encoded {len(pts)} frames for {len(frames)} real displayed frames')
    errors = [actual-expected for actual,expected in zip(pts,relative)]
    if max(abs(error) for error in errors) > .000500001:
        raise AssertionError('Encoded frame PTS differs from its original timestamp by more than half a 1 ms tick')
    duration = float(probe['format']['duration'])
    expected_end = (ticks[-1]+1)/1000
    if abs(duration-expected_end) > .001:
        raise AssertionError('Encoded duration does not preserve the observed endpoint plus its final 1 ms sample')
    timing = {'status':'PTS_VERIFIED','timebaseSeconds':.001,'sourceFrames':len(frames),'encodedFrames':len(pts),
              'sourceSpanSeconds':relative[-1],'encodedLastPtsSeconds':pts[-1],
              'encodedDurationSeconds':duration,'expectedEndSeconds':expected_end,
              'maxFramePtsErrorSeconds':max(abs(error) for error in errors),
              'finalSampleDurationSeconds':.001,
              'frames':[{'index':i,'file':frame['file'],'sourceRelativeSeconds':relative[i],
                         'encodedPtsSeconds':pts[i],'errorSeconds':errors[i]} for i,frame in enumerate(frames)]}
    (out/'video-timing.json').write_text(json.dumps(timing,indent=2)+'\n')
    return timing


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--base',default='http://localhost:3000/')
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--entry',choices=['root','rest03'],default='root')
    p.add_argument('--cdp',help='Attach only to a root-prepared actual chapter03 camp; requires --entry rest03')
    p.add_argument('--storage-state',type=Path,help='Unedited storage_state exported by an actual isolated debug run')
    p.add_argument('--backend',choices=['native','swiftshader'],default='native')
    p.add_argument('--skill',choices=['M11','O16','O14'],default='M11')
    p.add_argument('--rank',type=int,choices=range(1,9),default=1)
    p.add_argument('--release-power',type=float,default=1.0,help='Release the real held Space input after reaching this charge; no power value is assigned')
    p.add_argument('--target',help='Existing actual practice target id; no actor is added or moved')
    args=p.parse_args()
    if not .05<=args.release_power<=1:p.error('--release-power must be between .05 and 1')
    if args.cdp and args.entry!='rest03':p.error('--cdp requires the already prepared rest03 entry')
    if args.entry=='rest03' and not args.cdp:p.error('--entry rest03 requires --cdp')
    if (args.out/'report.json').exists():p.error('--out must be a fresh recording directory; existing evidence is preserved')
    args.out.mkdir(parents=True,exist_ok=True);(args.out/'frames').mkdir(exist_ok=True)
    ffmpeg=shutil.which('ffmpeg')
    if not ffmpeg:raise RuntimeError('Required video encoder ffmpeg is missing; no dependency is installed automatically')
    if not shutil.which('ffprobe'):raise RuntimeError('Required timestamp verifier ffprobe is missing; no dependency is installed automatically')
    enc=subprocess.run([ffmpeg,'-hide_banner','-encoders'],capture_output=True,text=True,check=True)
    if 'libx264' not in enc.stdout:raise RuntimeError('Required ffmpeg libx264 encoder is unavailable')
    report={'status':'STARTED','visualReview':'PENDING','scope':'Official debug UI -> actual03camp -> actual practice button -> four hero choices -> one actual UI cast',
      'skill':args.skill,'rank':args.rank,'releasePowerRequested':args.release_power,'errors':[],'limits':['No hardware/frame-rate/audio acceptance from software rendering or silent evidence video.',
      'The debug chapter selection is navigation; it does not prove normal recruitment, growth, or the chapter01 journey.',
      'No engine/grounded/tick/render overrides or fabricated units, terrain, resources or skill ranks are used.',
      'Every JPEG/video must be opened before a final visual verdict; a no-damage cast is recorded honestly.']}
    context=None;browser=None;attached=False;page=None;cdp=None;frames=[]
    with sync_playwright() as pw:
        try:
            if args.cdp:
                browser=pw.chromium.connect_over_cdp(args.cdp);attached=True
                pages=[t for c in browser.contexts for t in c.pages if t.url.startswith(args.base)]
                if len(pages)!=1:raise AssertionError('Choose exactly one actual root camp tab before attaching')
                page=pages[0];context=page.context
            else:
                flags=['--no-sandbox','--disable-dev-shm-usage']
                if args.backend=='swiftshader':flags+=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
                browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=flags)
                context=browser.new_context(viewport={'width':960,'height':640},device_scale_factor=1,
                    **({'storage_state':str(args.storage_state)} if args.storage_state else {}))
                page=context.new_page()
            page.set_default_timeout(90000)
            page.on('pageerror',lambda error:report['errors'].append(str(error)))
            if args.entry=='root':enter_root_rest03(page,args.base)
            else:
                rest_ready(page)
                assert page.evaluate('HonroApp.ui2Rest.stage===3')
            page.screenshot(path=str(args.out/'01-actual-rest03.png'))
            press(page,'.rest-screen [data-action=training]')
            report['crewSelections']=choose_skill(page,args.skill,args.rank,args.out)
            page.screenshot(path=str(args.out/'02-actual-practice.png'))
            report['manifest']=page.evaluate("async()=>await(await fetch('topview/generated/native.json')).json()")
            report['sourceHashes']=page.evaluate("""async paths=>Object.fromEntries(await Promise.all(paths.map(async path=>{
              const response=await fetch(path);if(!response.ok)throw Error('Source fingerprint HTTP '+response.status+' '+path);
              const hash=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
              return[path,[...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,'0')).join('')];})))""",
                [v for v in report['manifest']['modules'] if '/core.' in v or '/native-main.' in v]+
                ['topview/src/install.mjs','topview/src/world3d-combat.mjs','topview/src/flight.mjs',
                 'topview/src/world3d-skill-geometry.mjs','topview/src/world3d-projectiles.mjs','topview/src/world3d-vfx-ink.mjs'])
            report['backend']=page.evaluate("""()=>{const gl=document.querySelector('.tv-world3d')?.getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');return {renderer:gl&&gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),vendor:gl&&gl.getParameter(ext?.UNMASKED_VENDOR_WEBGL??gl.VENDOR)};}""")
            report['before']=actual_state(page)
            if page.evaluate("HonroApp.profile.settings.aim3dPcAim==='fps'"):
                raise AssertionError('Select drag aiming through the actual practice controls UI before this tactical capture')
            report['observer']=page.evaluate(OBSERVER)
            cdp=context.new_cdp_session(page)
            def frame(event):
                stamp=event['metadata'].get('timestamp')
                if not isinstance(stamp,(int,float)):raise AssertionError('Actual frame timestamp missing')
                if not frames or stamp>frames[-1]['timestamp']:
                    name='frames/'+str(len(frames)).zfill(6)+'.jpg'
                    (args.out/name).write_bytes(base64.b64decode(event['data']))
                    frames.append({'file':name,'timestamp':stamp,'receivedMonotonic':time.monotonic(),'metadata':event['metadata']})
                cdp.send('Page.screencastFrameAck',{'sessionId':event['sessionId']})
            cdp.on('Page.screencastFrame',frame)
            cdp.send('Page.startScreencast',{'format':'jpeg','quality':88,'everyNthFrame':1})
            press(page,'#move-lock')
            page.wait_for_function("HonroApp.fieldInputMode()==='aim'")
            if page.evaluate('HonroApp.scene.artilleryView'):page.keyboard.press('KeyV')
            page.wait_for_function('!HonroApp.scene.artilleryView&&!HonroApp.scene.artilleryTransition')
            target=page.evaluate("""id=>{const a=HonroApp,e=a.engine,s=a.scene,box=s.canvas.getBoundingClientRect(),from=e.aimWorld(e.active);
              return e.b.units.filter(u=>u.side===1&&!u.dead&&(!id||u.id===id)).map(u=>{
                const q=e.aimWorld(u),p=s.screenXYZ(q);return {id:u.id,station:u.honroTrainingStation,distance:Math.hypot(q.x-from.x,q.y-from.y,q.z-from.z),x:box.left+p.x,y:box.top+p.y,
                  visible:p.depth>.1&&p.x>30&&p.x<box.width-30&&p.y>90&&p.y<box.height-180};
              }).filter(q=>q.visible&&q.distance>2&&q.distance<17).sort((a,b)=>a.distance-b.distance)[0]??null;}""",args.target)
            report['aimedTarget']=target
            if args.target and not target:raise AssertionError('Requested existing target is outside the visible actual aiming area')
            if target:page.mouse.click(target['x'],target['y'])
            page.keyboard.down('Space')
            released=False
            try:
                page.wait_for_function('power=>HonroApp.charging&&HonroApp.power>=power',arg=min(args.release_power,.98),timeout=30000)
                if args.release_power < .98:
                    # A screenshot/evaluation round trip while Space is held can
                    # fill the charge on a slow renderer. Release the real input
                    # first; inspect its committed lastPower and raw CDP frame.
                    page.keyboard.up('Space')
                    released=True
                    report['atReleaseTiming']='After real keyup; lastPower is the actual committed shot'
                    report['atRelease']=actual_state(page)
                else:
                    page.wait_for_function('!!HonroApp.scene.pred',timeout=30000)
                    page.screenshot(path=str(args.out/'03-actual-full-charge-guide.png'))
                    report['atRelease']=actual_state(page)
            finally:
                if not released:page.keyboard.up('Space')
            page.wait_for_function('before=>HonroApp.engine.b.shot>before',arg=report['before']['shot'],timeout=30000)
            if args.skill=='M11':
                page.wait_for_function("skillUiCapture.events.some(r=>r.event.name==='worldSkillShape')",timeout=120000)
                actual=page.evaluate("JSON.parse(skillUiCapture.events.find(r=>r.event.name==='worldSkillShape').event.text)")
                if actual['kind']!='ricochet':raise AssertionError('The actual cast did not reach a valid reflection: '+actual['kind'])
                page.wait_for_function("skillUiCapture.frames.some(r=>r.effects.some(f=>f.kind==='ricochet'&&f.age>=1.05))",timeout=90000)
            else:
                page.wait_for_function('HonroApp.engine.b.projectiles.length===0',timeout=120000)
                page.wait_for_timeout(1600)
            report['after']=actual_state(page)
            page.screenshot(path=str(args.out/'04-after-actual-cast.png'))
            page.wait_for_timeout(700)
            cdp.send('Page.stopScreencast')
            report['observed']=page.evaluate("()=>{const a=skillUiCapture;a.cleanup();return {timeOrigin:a.timeOrigin,start:a.start,events:a.events,frames:a.frames,j:a.j,error:a.error};}")
            before={u['id']:u['hp']+(u['shield'] or 0) for u in report['before']['targets']}
            report['actualDamage']=[{'id':u['id'],'loss':before[u['id']]-u['hp']-(u['shield'] or 0)} for u in report['after']['targets'] if before.get(u['id'],0)>u['hp']+(u['shield'] or 0)]
            report['actualCapture']=[{'id':u['id'],'by':u['eaterCapturedBy']} for u in report['after']['targets'] if u.get('eaterCapturedBy')]
            report['status']='RECORDED_VISUAL_PENDING'
            if report['errors']:raise AssertionError(report['errors'])
        except Exception as error:
            report['status']='FAIL';report['failure']=str(error)
            if page:
                try:
                    page.screenshot(path=str(args.out/'failure.png'),timeout=20000)
                    report['failureState']=page.evaluate("({screen:HonroApp?.screen,phase:HonroApp?.engine?.b.phase,modal:HonroApp?.modalKind,lastError:HonroApp?.lastError})")
                except Exception as diagnostic:report['diagnostic']=str(diagnostic)
            raise
        finally:
            if page:
                try:page.evaluate('window.skillUiCapture?.cleanup?.()')
                except Exception:pass
            if cdp:
                try:cdp.send('Page.stopScreencast');cdp.detach()
                except Exception:pass
            report['displayedFrames']=frames
            (args.out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
            if browser and not attached:browser.close()
    try:
        report['videoTiming']=encode_video(args.out,frames,ffmpeg)
    except Exception as error:
        report['status']='FRAMES_RECORDED_VIDEO_FAILED';report['videoFailure']=str(error)
        (args.out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        raise
    # Choose an unedited original frame near the actual full-shape render age.
    observed=report['observed']
    if args.release_power < .98:
        aimed=[f for f in observed['frames'] if f['phase']=='aim' and f.get('charging')]
        if aimed:
            mark=aimed[-1];epoch=(observed['timeOrigin']+mark['at'])/1000
            preceding=[f for f in frames if f['timestamp']<=epoch]
            if preceding:
                selected=preceding[-1]
                report['preReleaseFrame']={'file':selected['file'],'alignmentSeconds':epoch-selected['timestamp'],'actualRenderSample':mark}
                shutil.copyfile(args.out/selected['file'],args.out/'03-observed-pre-release.jpg')
    shape_frames=[f for f in observed['frames'] if any(e['kind']=='ricochet' and 1.05<=e['age']<1.3 for e in f['effects'])]
    if shape_frames:
        mark=min(shape_frames,key=lambda f:min(abs(e['age']-1.10) for e in f['effects'] if e['kind']=='ricochet'))
        epoch=(observed['timeOrigin']+mark['at'])/1000
        selected=min(frames,key=lambda f:abs(f['timestamp']-epoch))
        report['whiteCurveFrame']={'file':selected['file'],'alignmentSeconds':abs(selected['timestamp']-epoch),'actualRenderSample':mark}
        if abs(selected['timestamp']-epoch)<.5:
            shutil.copyfile(args.out/selected['file'],args.out/'white-curve-actual.jpg')
        else:
            report['whiteCurveFrame']['status']='TIMESTAMP_ALIGNMENT_PENDING'
    (args.out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    # Retain source frames as well as a timestamp-preserving video for direct review.
    (args.out/'REVIEW_REQUIRED.txt').write_text('Open actual-skill.mp4 and the original JPEG frames. This driver does not declare visual PASS.\n')
    print(json.dumps({'status':report['status'],'frames':len(frames),'damage':report.get('actualDamage'),'video':str(args.out/'actual-skill.mp4')},ensure_ascii=False))


if __name__=='__main__':
    main()
