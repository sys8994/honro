import argparse
import json
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path.cwd() / 'topview/tests'))
sys.path.insert(0, str(Path.cwd() / 'tools/character-pipeline/review'))
from capture_q3_native import recording
from ui3a_review import enter_rest, settle_rest
from world3d_review import ready

parser=argparse.ArgumentParser()
parser.add_argument('--base',required=True)
parser.add_argument('--out',type=Path,required=True)
parser.add_argument('--current',action='store_true')
parser.add_argument('--video',action='store_true')
parser.add_argument('--skill',default='A01')
parser.add_argument('--expected-glb', required=True)
parser.add_argument('--battle',action='store_true',help='Use real Stage 01 encounter with the starting A01 skill')
parser.add_argument('--wall-fixture',action='store_true',help='Seed the documented Practice wall position, then use ordinary shot input')
parser.add_argument('--profile-view',action='store_true',help='Orbit the native artillery camera with Ctrl-drag before charge')
parser.add_argument('--upper-cancel',action='store_true',help='Exercise cancel at the upper test elevation')
args=parser.parse_args()
if args.battle and (args.wall_fixture or args.skill!='A01'):
    parser.error('The ordinary Stage 01 battle uses starting A01 and a separate Practice wall fixture')
args.out.mkdir(parents=True,exist_ok=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    context=browser.new_context(viewport={'width':800,'height':540}, record_video_dir=args.out if args.video else None)
    page=context.new_page()
    page.set_default_timeout(100000)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('requestfailed',lambda request:print('Network request failed',request.url,request.failure,flush=True))
    page.on('console',lambda message:print('Browser error',message.text,flush=True) if message.type=='error' else None)
    original_wait=page.wait_for_function
    def wait_for_title(expression, **kwargs):
        if expression=="window.HonroApp?.screen==='title'":
            kwargs['timeout']=240000
            print('Waiting for official title to finish booting',flush=True)
        return original_wait(expression, **kwargs)
    page.wait_for_function=wait_for_title
    try:
        enter_rest(page,args.base)
    except Exception as failure:
        state=page.evaluate("()=>({screen:window.HonroApp?.screen,dss:document.querySelector('.title-dss')?.dataset.dssState,marks:performance.getEntriesByType('mark').map(x=>x.name), failed:document.querySelector('.title-status')?.textContent})")
        print('Initial entry wait',str(failure).splitlines()[0],state,flush=True)
        if state['screen']=='rest':
            print('Waiting for the already-open normal tavern to settle',flush=True)
            settle_rest(page)
        else:
            try:
                page.screenshot(path=args.out/'startup-failure.png',timeout=20000)
            except Exception as capture_error:
                print('Could not save startup still',str(capture_error).splitlines()[0],flush=True)
            raise
    print('Entered the official Stage 01 tavern',flush=True)
    page.wait_for_timeout(1250)
    page.screenshot(path=args.out/'tavern.jpg',quality=94)
    if args.battle:
        page.locator('.rest-world-object[data-rest-object=departure] [data-action=journey-enter]').click()
        page.locator('.ui2-rest-view[data-departing]').wait_for(timeout=60000)
        skip_button=page.locator('.ui2-rest-skip:visible')
        skip_button.wait_for(timeout=25000)
        skip=skip_button.bounding_box()
        page.mouse.move(skip['x']+skip['width']/2,skip['y']+skip['height']/2)
        page.mouse.down()
        page.wait_for_function("HonroApp.screen==='battle'",timeout=60000)
        page.mouse.up()
        ready(page)
    else:
        page.locator('.rest-world-object[data-rest-object=practice] button').click()
        page.locator('.maintenance-training-dialog').wait_for(timeout=55000)
        if args.skill!='A01':
            branch=page.evaluate('(id)=>HONRO_CORE.TALENT_MAP[id]?.branch??-1',args.skill)
            page.locator(f'[data-training-action="branch"][data-value="{branch}"]').click()
            page.locator(f'[data-training-action="skill"][data-value="{args.skill}"]').click()
            page.locator('[data-training-action="apply"]').click()
        else:
            page.locator('[data-training-action="close"]').click()
    page.wait_for_function('id=>HonroApp.canInput() && HonroApp.selected===id && HonroApp.scene.worldStats?.frame>0',arg=args.skill,timeout=75000)
    if args.expected_glb:
        page.wait_for_function('hash=>HonroApp.scene.actors3d.manifest.seolo.glbSha256===hash',arg=args.expected_glb,timeout=40000)
    page.evaluate('''()=>{
      const {engine,scene}=HonroApp;
      window.archeryProof={shots:[],frames:[],flight:[],contacts:[]};
      const contact=engine.onWorldContact;
      engine.onWorldContact=function(projectile,hit){
        if(projectile.owner==='p-archer')archeryProof.contacts.push({
          id:projectile.id,at:hit.xyz,kind:hit.worldSurface?.kind,
          surface:hit.worldSurface?.id,unit:hit.unit?.id,physical:{...projectile.xyz}
        });
        return contact?.call(this,projectile,hit);
      };
      const projectiles=scene.projectiles3d, draw=projectiles.shot;
      projectiles.shot=function(p,...args){
        const models=this.models, added=[];
        for(const name of ['precision','heavy','arc','arrow'])if(models[name]){
          const base=models[name].add;
          models[name].add=function(matrix,...rows){
            const tip={x:matrix.elements[12],y:matrix.elements[14],z:matrix.elements[13]};
            if(p.owner==='p-archer'&&p.xyz.life<=.100001)
              archeryProof.flight.push({tip,physics:{...p.xyz},guide:archeryProof.shots.at(-1)?.guide,
                trail:this.history?.rows.get(p.id)?.head??projectiles.history?.rows.get(p.id)?.head,id:p.id});
            return base.call(this,matrix,...rows);
          };
          added.push(()=>models[name].add=base);
        }
        try{return draw.call(this,p,...args);}finally{for(const restore of added)restore();}
      };
      const emit=engine.emit;
      engine.emit=function(type,event,...args){
        if(type==='topviewActorLaunch'){
          const shot=event.projectile??this.b.projectiles.find(q=>q.owner===event.id)?.xyz;
          const guide=scene.pred?.points?.map(q=>({at:q.xyz,age:q.age})).filter(q=>q.at&&q.age<=.100001);
          archeryProof.shots.push({id:event.id,projectile:shot?{...shot}:null,guide,previous:archeryProof.frames.at(-1),shot:this.b.shot});
        }
        return emit.call(this,type,event,...args);
      };
      const actors=scene.actors3d,update=actors.update;
      actors.update=function(e,...args){
        const result=update.call(this,e,...args);
        const unit=e.active,entry=unit&&this.entries.get(unit.id);
        const rig=entry?.archeryRig;
        function point(node){return node?.getWorldPosition(node.position.clone());}
        if(entry?.kind==='seolo'&&entry.sample){
          const keys=['head','pelvis','leftArm','leftElbow','leftHand','rightArm','rightElbow','rightHand',
            'grip','rightContact','nock','bowUp','foot_l','foot_r'];
          const nativeNames={pelvis:'pelvis',rightArm:'upperarm_r',rightElbow:'lowerarm_r',rightHand:'hand_r',foot_l:'foot_l',foot_r:'foot_r'};
          const landmarks=rig&&Object.fromEntries(keys.map(key=>{
            const p=point(rig[key]??entry.rig.getObjectByName(nativeNames[key]??key));
            return [key,p&&{x:p.x,y:p.z,z:p.y}];
          }));
          const a=point(rig?.arrowNock),b=point(rig?.arrowTip),grip=point(rig?.grip),hand=point(rig?.leftContact);
          const right=point(rig?.rightContact),nock=point(rig?.nock);
          const aim=entry.seoloDirection;
          const anchor=entry.seoloAnchor?.tip;
          const tip=b?.clone();
          const angle=a&&b&&aim?b.sub(a).angleTo(aim)*180/Math.PI:null;
          const visualPitch=aim?Math.atan2(aim.y,Math.hypot(aim.x,aim.z))*180/Math.PI:null;
          const arrow=rig?.arrowMesh;
          archeryProof.frames.push({t:performance.now(),clip:entry.sample.clip,phase:entry.sample.phase,
            yaw:entry.root.rotation.y,shot:e.b.shot,elevation:e.aimElevation(unit,HONRO_CORE.SKILLS[HonroApp.selected])?.angle,
            power:HonroApp.spatialCharge?.power,arrow:arrow?.visible,angle,visualPitch,
            grip:grip?.distanceTo(hand),nock:right?.distanceTo(nock),
            tip:tip&&{x:tip.x,y:tip.z,z:tip.y},origin:anchor&&{x:anchor.x,y:anchor.z,z:anchor.y},
            launchOffset:tip&&anchor&&tip.distanceTo(anchor),
            landmarks, cameraMode:scene.aim3dHud()?.view,
            flight:e.b.projectiles.filter(p=>p.owner===unit.id&&p.shot===e.b.shot).length});
        }
        return result;
      };
    }''')
    def toggle_aim():
        page.wait_for_function('HonroApp.scene.playerCanInput?.()',timeout=25000)
        page.locator('#move-lock').click()
    def gate_aim():
        try:
            page.wait_for_function('HonroApp.scene.aimMode() && !!HonroApp.scene.xyzPreview',timeout=18000)
        except Exception:
            print(page.evaluate("""()=>({screen:HonroApp.screen,mode:HonroApp.training,selected:HonroApp.selected,
              lock:HonroApp.engine.b.tvMoveLocked,can:HonroApp.canInput(),blocked:HonroApp.scene.uiBlocked(),
              fps:HonroApp.scene.fpsAimLocked,sceneMode:HonroApp.scene.aimMode(),frame:HonroApp.scene.worldStats?.frame,
              lastError:HonroApp.lastError,dialogue:HonroApp.dialogue?.id,console:window.archeryProof.frames.slice(-2)})"""),flush=True)
            page.screenshot(path=args.out/'blocked.jpg',quality=90)
            raise
    toggle_aim()
    gate_aim()
    limits=page.evaluate('''()=>HonroApp.engine.aimElevation(HonroApp.engine.active,HONRO_CORE.SKILLS[HonroApp.selected])''')

    def elevation(key,value):
        page.keyboard.down(key)
        try:
            page.wait_for_function('value=>HonroApp.scene.aim3dHud()?.elevation===value',arg=value,timeout=45000)
        except Exception:
            print(page.evaluate('''()=>({hud:HonroApp.scene.aim3dHud(),active:HonroApp.engine.active.angle,
               choice:HonroApp.selected,phase:HonroApp.engine.b.phase,blocked:HonroApp.scene.uiBlocked(),
               shot:HonroApp.engine.b.shot,d:HonroApp.dialogue?.id,lastError:HonroApp.lastError})'''),flush=True)
            raise
        finally:
            page.keyboard.up(key)

    def hold():
        fire=page.locator('#fire')
        fire.scroll_into_view_if_needed()
        box=fire.bounding_box()
        page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
        page.mouse.down()
        page.wait_for_function('HonroApp.spatialCharge?.power>.97',timeout=12000)
        page.wait_for_timeout(110)

    def orbit_if_requested():
        if not args.profile_view:
            return
        box=page.locator('#battlecanvas').bounding_box()
        x,y=box['x']+box['width']*.28,box['y']+box['height']*.40
        page.mouse.move(x,y)
        page.keyboard.down('Control')
        try:
            page.mouse.down()
            page.mouse.move(x+225,y,steps=9)
            page.mouse.up()
        finally:
            page.keyboard.up('Control')
        page.wait_for_function('HonroApp.scene.artilleryObserver!=null',timeout=8000)
        page.wait_for_timeout(400)

    fixture=None
    if args.wall_fixture:
        fixture=page.evaluate('''()=>{
          const e=HonroApp.engine,u=e.active,w=e.combat3d,space=HonroTopview.space;
          const wall={x:22,y:11.63},floor=w.support(wall.x,wall.y,Infinity,p=>p.landable);
          if(!floor)throw Error('Practice wall fixture support is missing');
          const at={...wall,z:floor.z},foot=w.toLegacy(at,floor);
          if(!space.legal(foot,u.r))throw Error('Invalid native wall support '+JSON.stringify(at));
          Object.assign(u,{x:foot.x,y:foot.y+u.h*.5,tvCteSupport:foot,angle:90,tvHeading:{x:0,y:-1}});
          return {placement:'prepared Practice position',actor:e.actorWorld(u),radius:u.r/w.scale};
        }''')
        elevation('ArrowDown',limits['min'])
        with recording(page,args.out/'wall-shot.mp4'):
            hold()
            page.screenshot(path=args.out/'wall-at-draw.jpg',quality=94)
            page.mouse.up()
            page.wait_for_function('archeryProof.shots.length===1',timeout=20000)
            page.wait_for_function("archeryProof.contacts.some(c=>c.kind==='cliff')",timeout=24000)
            page.wait_for_timeout(400)
        page.screenshot(path=args.out/'wall-contact.jpg',quality=94)
    else:
        if args.upper_cancel:
            elevation('ArrowUp',limits['max'])
        else:
            elevation('ArrowDown',limits['min'])
        orbit_if_requested()
        with recording(page,args.out/'aim-cancel.mp4'):
            hold()
            page.screenshot(path=args.out/'lower-aim.jpg',quality=94)
            page.keyboard.press('z')
            page.mouse.up()
            page.wait_for_function('!HonroApp.charging')
            page.wait_for_function("archeryProof.frames.some(f=>f.clip==='Cancel' && f.phase>.74)",timeout=28000)
            page.screenshot(path=args.out/'cancel-letdown.jpg',quality=94)
        toggle_aim()
        gate_aim()
        facing=page.evaluate('HonroApp.engine.active.angle')
        page.keyboard.down('ArrowLeft')
        try:
            page.wait_for_function('before=>Math.abs(HonroApp.engine.active.angle-before)>8',arg=facing,timeout=14000)
        finally:
            page.keyboard.up('ArrowLeft')
        elevation('ArrowUp',limits['max'])
        orbit_if_requested()
        with recording(page,args.out/'aim-release.mp4'):
            page.wait_for_timeout(350)
            hold()
            page.screenshot(path=args.out/'upper-aim.jpg',quality=94)
            page.mouse.up()
            page.wait_for_function('archeryProof.shots.length===1',timeout=20000)
            page.wait_for_function("archeryProof.frames.some(f=>f.shot>0 && f.clip==='Recover' && f.phase>.3)",timeout=28000)
            page.screenshot(path=args.out/'release-followthrough.jpg',quality=94)
            page.wait_for_timeout(450)
    proof=page.evaluate('''()=>({...archeryProof,
      health:{error:HonroApp.lastError,stage:HonroApp.engine.b.honroStage,round:HonroApp.engine.b.round,asset:HonroApp.scene.actors3d.manifest.seolo.glbSha256},
      mode:HonroApp.engine.b.tvCteCampaign})''')
    mode='native-stage-01' if args.battle else 'native-practice-wall-fixture' if fixture else 'native-practice'
    proof.update(limits=limits,pageErrors=errors,skill=args.skill,mode=mode,base=args.base,fixture=fixture,
                 camera='native artillery profile orbit' if args.profile_view else 'ordinary native camera')

    (args.out/'live.json').write_text(json.dumps(proof,indent=2)+'\n')
    assert len(proof['shots'])==1 and not errors and not proof['health']['error'],proof['shots']
    assert proof['shots'][0]['projectile']
    if args.current:
        frames=proof['frames']
        held=[f for f in frames if f['clip']=='Hold' and f.get('arrow')]
        angles={limits['min']} if fixture else {limits['min'],limits['max']}
        assert {f['elevation'] for f in held}>=angles,held[-5:]
        assert all(f['angle']<.15 and f['grip']<.001 and f['nock']<.001 for f in held)
        assert all(f['visualPitch'] is not None and abs(f['visualPitch']-f['elevation'])<.0001 for f in held),held[-5:]
        if fixture:
            assert any(contact['kind']=='cliff' for contact in proof['contacts'])
        else:
            assert any(f['clip']=='Cancel' and not f['flight'] for f in frames)
        released=[f for f in frames if f['clip']=='Release' and f['shot']==proof['shots'][0]['shot']]
        assert released and not any(f.get('arrow') for f in released),released
        assert all(f['launchOffset']<.001 for f in held),held[-5:]
    print('Normal entry',proof['mode'],'limits',limits,'shots',proof['shots'], 'sampled',len(proof['frames']),flush=True)
    context.close()
    browser.close()
