// A view of the travelling party and everyone they meet. Share the very same
// model library, motion packs, grips, skins and layered pose sampler as GENESIS.
// An actor's movement/action clock comes from the valley, never from the rig.
import {THREE} from '../../characters/world-api.mjs';
import {loadWorldActors} from '../world3d-actors.mjs';
import {playable} from '../character-motion.mjs';
import {seoloAimWeight,seoloDrawPhase,seoloDrawPose} from '../seolo-launch.mjs';
import {applySeoloFootContact} from '../seolo-foot-contact.mjs';
import {hwigyeomAimPose,hwigyeomPose,hwigyeomReturnPhase} from '../hwigyeom-motion.mjs';
import {setBladeGlow} from '../hwigyeom-blade.mjs';
import {staffCastOrigin,staffReach} from '../caster-motion.mjs';
import {speechOf} from '../human-face.mjs';
import {rebirthCast} from '../rebirth/people.mjs';
import {BeastBreath} from '../rebirth/m1/beasts.mjs';
import {Regard} from '../rebirth/act1/regard.mjs';
import {folk,handsAt,poseFolk} from '../rebirth/act1/folk.mjs';
import {createPatient} from '../rebirth/act1/patient.mjs';
import {CARRIED} from '../litter-haul.mjs';
import {refuges} from './events.mjs';
import {bowOrigin} from './cast-origin.mjs';

const base=new URL('../../',import.meta.url);
const first=['seolo','jumo','woodcutter','hound','stag','stag_lord'];
const skills={seolo:'A01',damheo:'M01',hwigyeom:'S09',sodan:'O01'};
const {clamp,smoothstep,lerp}=THREE.MathUtils;
const lerpPoint=p=>new THREE.Vector3(p.x,p.y,p.z);
const loop=(entry,clip,t)=>({clip,phase:(t/entry.model.clips.get(clip).duration+entry.stagger)%1});

function aimBow(e,u,draw,layers,release=null){
  const {pitch=0,yaw=0}=u,drawPhase=seoloDrawPhase(draw);
  const phase=release===null?e.raise*drawPhase:drawPhase;
  const {nock,length}=bowOrigin(u.x,u.y,u.z,yaw,pitch,draw);
  const weight=release===null?seoloAimWeight(phase):1-.45*smoothstep(release,.18,1);
  const onString=release===null&&phase>=.53;
  layers.aim={
    axis:new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)),
    weight,pull:smoothstep(phase,.60,1),release,
    carry:release===null&&phase<.53,showArrow:release===null&&phase>=.14,
    lock:onString&&e.raise===1,lockWeight:onString?smoothstep(e.raise,.58,1):0,
    launch:{nock:lerpPoint(nock),length}
  };
  if(release!==null)return {clip:'Release',phase:release};
  return {clip:'Draw',phase,...seoloDrawPose(phase)};
}

// Feed the existing dive's take-off, descending cut and landing from the
// movement clock. Ground contact alone starts the landing and recovery.
function dive(e,u,def,time,support){
  if(!u.leap&&!e.flight)return;
  if(u.action==='aim'||u.action==='talk'||u.action==='dead'){
    e.flight=null;return;
  }
  if(u.leap&&e.flight?.land)e.flight=null;
  const flight=e.flight??={takeoff:{at:time}};
  const {takeoff}=flight;
  if(!u.leap&&!flight.land)flight.land={at:time};
  const {land}=flight;
  const action={skill:'S04',phase:land?'contact':'release',at:(land??takeoff).at};
  const floor=support?.(u.x,u.z,u.y+.5)?.z??u.y,vy=u.vy??0;
  const fall=(vy+Math.sqrt(vy*vy+38*Math.max(0,u.y-floor)))/19;
  const motion={time,action,takeoff,land,rush:!land,ground:!!land,locomoting:u.speed>.15};
  const pose=hwigyeomPose(flight,u,motion,def.clips,def.geometry.sockets,{time,fall},time);
  if(!pose)e.flight=null;
  return pose;
}

// Start the follow-through at the original cast/contact marker. The interval
// for returning a drawn sword is independent of how soon the next step starts.
function heroPose(actors,e,u,time,dt,travel,layers){
  const {kind,action}=u,phase=clamp(u.phase??0,0,1),air=action==='jump'||!!u.leap;
  const def=actors.manifest[kind],sockets=def.geometry.sockets;
  const moving=action==='run',aiming=action==='aim',firing=action==='shoot'||action==='attack';
  const casting=aiming||firing;
  const step=actors.groundedPose({airborne:air,jumping:air,landing:1},e.stride,def.locomotion,def.clips,
    moving?'walk':'idle',casting||action==='hurt'||action==='dead'||action==='talk',time,travel,
    {atWorld:{z:u.y},verticalVelocity:u.vy},Math.PI-u.yaw);
  if(kind==='hwigyeom'&&(u.leap||e.flight)){
    const cut=dive(e,u,def,time,layers.contact.support);
    if(cut){
      e.swordPhase=e.recover=undefined;
      e.raise=0;
      return cut;
    }
  }
  if(aiming){
    e.raise=Math.min(1,(e.raise??0)+dt/.29);
    e.draw=phase;
    if(kind==='seolo')return aimBow(e,u,phase,layers);
    const draw=(.8+.2*phase)*e.raise;
    if(kind==='damheo'){
      layers.staffCast=staffCastOrigin(def.geometry,staffReach(draw,.8));
      return {clip:'WaveDraw',phase:draw};
    }
    if(kind==='hwigyeom'){
      e.swordPhase=draw;
      e.leapAim=u.leapAim;
      return u.leapAim?hwigyeomAimPose('RushDraw',draw,'S04'):hwigyeomAimPose('WaveDraw',draw,skills.hwigyeom);
    }
    return {clip:'Draw',phase:draw};
  }
  e.raise=0;
  if(firing){
    if(kind==='seolo')return aimBow(e,u,e.draw??0,layers,phase);
    if(kind==='hwigyeom'){
      e.swordPhase=0;
      e.recover=0;
      return {clip:'Wave',phase:lerp(sockets.markers.Wave.phase,1,phase),swordDeadline:0};
    }
    const marker=kind==='damheo'?sockets.casts.WaveCast:sockets.casts.BellRite;
    if(kind==='damheo')layers.staffCast=staffCastOrigin(def.geometry,1-smoothstep(phase,0,.85));
    return {clip:marker.clip,phase:lerp(marker.phase,1,phase),castContact:true};
  }
  if(!step){e.swordPhase=e.recover=undefined;return null;}
  if(kind==='hwigyeom'&&!air){
    let pose;
    if(e.swordPhase>0){
      const draw=e.leapAim?'RushDraw':'WaveDraw',skill=e.leapAim?'S04':skills.hwigyeom;
      e.swordPhase=hwigyeomReturnPhase(draw,e.swordPhase,skill,e.model.clips,dt);
      pose=hwigyeomAimPose(draw,e.swordPhase,skill);
    }else if(e.recover<1){
      e.recover=Math.min(1,e.recover+dt/def.clips.WaveRecover);
      pose={clip:'WaveRecover',phase:e.recover};
    }
    if(pose){
      if(!moving)return pose;
      return {...step,sheathes:true,blend:{name:pose.clip,phase:pose.phase,amount:1}};
    }
  }
  if(!air&&sockets?.staffContacts)layers.staff={sockets,support:layers.contact.support};
  return step;
}

function bodyPose(actors,e,u,time,dt,travel,layers){
  const {kind,action}=u,phase=clamp(u.phase??0,0,1);
  const clips=e.model.clips;
  if(playable.has(kind)){
    const hero=heroPose(actors,e,u,time,dt,travel,layers);
    if(hero)return hero;
  }
  if(action==='dead'&&clips.has('Death'))return {clip:'Death',phase};
  if(action==='hurt'&&clips.has('Hurt'))return {clip:'Hurt',phase};
  if(action==='talk'&&clips.has('Talk'))return loop(e,'Talk',time);
  if(action==='aim'&&clips.has('Prepare'))return {clip:'Prepare',phase};
  if((action==='attack'||action==='shoot')&&clips.has('Attack'))return {clip:'Attack',phase};
  if(action==='run'&&clips.has('Walk')){
    // Quadrupeds in pursuit can cross several metres in a second. The G1
    // short walk becomes a bound, without playing a dozen cycles per second.
    const stride=actors.strideMeters(kind)*e.root.scale.y;
    const delta=kind==='crow'?dt/clips.get('Walk').duration:Math.min(travel/stride,dt*3.6);
    e.gait=((e.gait??e.stagger)+delta)%1;
    return {clip:'Walk',phase:e.gait};
  }
  return loop(e,'Idle',time);
}

function settle(e,phase,geometry){
  const down=geometry?.downed;
  if(!down)return;
  const samples=down.groundOffsets;
  let dy=down.groundOffset??0;
  if(samples?.length){
    const at=phase*(samples.length-1),i=Math.floor(at);
    dy=lerp(samples[i],samples[Math.ceil(at)],at-i);
  }
  e.root.position.y+=dy*e.root.scale.y*(dy<0?smoothstep(phase,0,.35):1);
}

// The original draw and cast clips are planted. Keep those clips from the
// pelvis up, including weapon contact. Sample the same character's actual
// gait on the legs, in the direction of travel. A backward step plays the
// cycle in reverse, so it never turns the knees away from the torso.
const axis=new THREE.Vector3(),rot=new THREE.Quaternion(),correction=new THREE.Quaternion();
function gaitTracks(e,clip){
  const pelvis=e.rig.getObjectByName('pelvis');
  const sample=name=>clip.tracks.find(track=>track.name===name+'.quaternion').createInterpolant();
  const legs=[];
  for(const side of ['l','r'])for(const part of ['thigh','calf','foot','ball']){
    const name=part+'_'+side;
    legs.push({node:e.rig.getObjectByName(name),hip:part==='thigh',track:sample(name)});
  }
  return {pelvis,hips:sample('pelvis'),legs};
}
function strideDuringCast(e,u,dt,travel,authored,time,support){
  const moving=(u.action==='aim'||u.action==='shoot'||e.flight)&&u.speed>.15&&u.grounded!==false;
  if(!moving&&!e.stepWeight)return;
  e.stepWeight=clamp((e.stepWeight??0)+(moving?1:-1)*dt*7,0,1);
  if(!e.stepWeight)return;
  if(moving)e.stepRun=authored.run&&u.speed>authored.run.enterMps;
  const running=e.stepRun;
  const clip=e.model.clips.get(running?'Run':'Walk'),cycle=running?authored.run:authored;
  const key=running?'castRun':'castWalk';
  const {pelvis,hips,legs}=e[key]??=gaitTracks(e,clip);
  const delta=u.yaw-(u.face??u.yaw),direction=Math.cos(delta)<0?-1:1;
  const turn=Math.atan2(Math.sin(delta)*direction,Math.abs(Math.cos(delta)));
  const yaw=e.stepYaw??0;
  e.stepYaw=yaw+clamp(clamp(turn,-.92,.92)-yaw,-dt*12,dt*12);
  e.stepPhase=THREE.MathUtils.euclideanModulo((e.stepPhase??e.stride.walkPhase??0)+direction*travel/cycle.strideM,1);
  const at=e.stepPhase*clip.duration;
  axis.set(0,1,0).applyQuaternion(pelvis.parent.getWorldQuaternion(rot).invert());
  correction.copy(pelvis.quaternion).invert()
    .multiply(rot.setFromAxisAngle(axis,e.stepYaw)).multiply(rot.fromArray(hips.evaluate(at)));
  for(const {node,hip,track} of legs){
    rot.fromArray(track.evaluate(at));
    if(hip)rot.premultiply(correction);
    node.quaternion.slerp(rot,e.stepWeight);
  }
  // The pelvis already bears this frame's load. Refit the changed legs to
  // the same support at the same instant, keeping the cast sockets fixed.
  const lower=e.castContact??={root:e.root,rig:e.rig,motionPose:{transition:true}};
  axis.copy(pelvis.position);
  lower.seoloFoot=e.seoloFoot;
  applySeoloFootContact(lower,{clip:clip.name,phase:e.stepPhase,footContact:true},authored,time,support);
  pelvis.position.copy(axis);
}

function animate(actors,e,u,time,camera,travel,support,screenHeight){
  const {action,kind,lookAt}=u,dt=Math.min(.15,e.elapsed);
  const hero=playable.has(kind),def=actors.manifest[kind];
  const layers=hero?{contact:{locomotion:def.locomotion,time,support}}:{};
  const pose=bodyPose(actors,e,u,time,dt,travel,layers);
  e.root.rotation.y=pose.visualYaw??Math.PI-u.yaw;
  if(hero){
    pose.active=true;
    layers.contact.subject={...pose,footContact:!u.leap&&action!=='jump'&&action!=='dead'};
  }
  if(action==='dead')settle(e,pose.phase,def.geometry);
  const line=action==='talk'?u.line:null;
  if(line!==e.line){e.line=line;e.saidAt=time;}
  if(line||lookAt)layers.face={target:lookAt,speech:speechOf(line),spokenAt:e.saidAt};
  actors.setPose(e,pose,time,layers);
  if(hero)strideDuringCast(e,u,dt,travel,def.locomotion,time,support);

  if(e.humanFace)e.humanFace.detail(camera,screenHeight);
  if(e.signature){
    const aiming=action==='aim',power=aiming?u.phase??0:null;
    const diving=kind==='hwigyeom'&&(u.leapAim||e.flight);
    e.signature.update({skill:u.skill??(diving?'S04':skills[kind]),aiming,power,branch:0,arrow:!!layers.aim?.showArrow,
      cast:action==='attack'||action==='shoot',wave:kind==='hwigyeom'&&!diving},dt,time,false);
    if(e.bladeGlow)setBladeGlow(e.bladeGlow,power??0,time);
  }
  if(folk[kind])poseFolk(e,{state:u.state,seconds:time,stride:pose.clip==='Walk'?pose.phase:null});
  const feedback=u.hit>0?'hurt':null;
  if(e.beast){
    const awake=u.awake??(action!=='idle'&&action!=='dead');
    e.beast.attend(e,time,{aware:awake,on:lookAt,dt,clip:pose.clip,at:e.stagger*.7});
    e.beast.pose(e,time,e.sample,false);
    e.beast.update(e,{awake,dead:action==='dead'},{time,dt,camera,height:screenHeight,
      clip:pose.clip,phase:pose.phase,breath:actors.beastBreath,feedback});
  }else Regard.of(e,kind)?.pose(e,time,{on:lookAt,clip:pose.clip,dt});
  actors.setFeedback(e,feedback);
  e.elapsed=e.travel=0;
  e.prior=action;
}

// Both frames in act1/rites run along local +Z. The two people stand on
// different ground. Pitch the poles between them, then put all four hands
// on the actual poles, even if one bearer is outside the camera frustum.
function bearers(actors,height){
  let load;
  function haul(object,t,time){
    const wounded=t.asset==='field_stretcher';
    if(wounded){
      const model=actors.models.get(CARRIED);
      if(model){
        if(!object.userData.patient){
          object.userData.patient=createPatient(model);
          object.add(object.userData.patient);
        }
        object.userData.patient.userData.breathe(time);
      }else actors.requestMissing(CARRIED);
    }
    const sign=wounded?-1:1,span=wounded?1.42:1.60;
    object.rotation.set(0,sign*Math.PI/2,0,'YXZ');
    if(t.key!=='escort')return;
    const front=height(t.x+sign*span,t.z),rear=height(t.x-sign*span,t.z);
    const y=wounded?.31:.34,x=wounded?.413:.466;
    const pitch=Math.atan2(rear-front,2*span);
    object.rotation.x=pitch;
    object.position.y=(front+rear)*.5+.94-y*Math.cos(pitch)+.013*Math.sin(time*8);
    object.position.x=t.x-sign*y*Math.sin(pitch);
    object.updateMatrix();
    load={object,x,y,span};
  }
  const left=new THREE.Vector3(),right=new THREE.Vector3();
  function hold(){
    if(!load)return;
    const {object,x,y,span}=load;
    for(const id of ['localfront','localrear']){
      const actor=actors.entries.get(id);
      if(!actor?.root.visible)continue;
      const z=id==='localfront'?span:-span;
      handsAt(actor,left.set(x,y+.052,z).applyMatrix4(object.matrix),right.set(-x,y+.052,z).applyMatrix4(object.matrix));
    }
    load=null;
  }
  return {haul,hold};
}

// Keep the title independent of future party members' motion packs. A
// restored game waits for the whole visible cast and unlocked heroes. Loads
// requested by a new arrival share the library's pending request.
export async function createCast(scene,height,initialKinds=[]){
  const ready=new Set([...first,...initialKinds]);
  if(ready.has('nowi'))ready.add(CARRIED);
  const library=await loadWorldActors(base,{finish:true},[...ready],new Set(Object.keys(rebirthCast)));
  const group=new THREE.Group();
  group.name='동행과 길 위의 사람들';
  scene.add(group);
  const actors=library.create(group);
  const {haul,hold}=bearers(actors,height);
  actors.beastBreath=new BeastBreath(group);
  const frustum=new THREE.Frustum(),view=new THREE.Matrix4(),bounds=new THREE.Sphere();
  const support=height&&(function surface(x,z,ceiling){
    const y=height(x,z);
    return y<=ceiling?{z:y,landable:true}:null;
  });
  let frame=0,disposed=false;
  // The civilians are dressed on demand by the shared library. Prepare
  // them before the player reaches a conversation or rings the north bell.
  const castAhead=[
    first,['damheo','boar','crow','yeonsil','folk-deoksu','folk-chilbok'],
    ['hwigyeom','drowned','ghost','folk-aunt'],['village_healer',...refuges],
    [],['nowi',CARRIED,'possessed'],['folk-boy','folk-woli','shade'],
    ['warden'],['sodan','summon_lantern']
  ];
  const later=castAhead.flat();
  let previous=-1;
  function prefetch(){
    if(disposed)return;
    while(later.length&&library.models.has(later[0]))later.shift();
    if(!later.length)return;
    const next=()=>{
      if(!disposed)library.ensure(later.shift()).then(prefetch,prefetch);
    };
    if(globalThis.requestIdleCallback)requestIdleCallback(next,{timeout:2000});
    else setTimeout(next,250);
  }
  function update(entities,dt,time,camera,progress=0){
    ++frame;
    if(previous!==progress){
      previous=progress;
      for(const i of [progress,progress+1]){
        for(const kind of castAhead[i]??[])if(!library.models.has(kind))actors.requestMissing(kind);
      }
    }
    if(frame===1)prefetch();
    const screenHeight=globalThis.innerHeight??720;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const u of entities){
      const {kind,x,y,z,scale=1}=u,id=String(u.id);
      if(!library.models.has(kind)){actors.requestMissing(kind);continue;}
      let e=actors.entries.get(id);
      if(e&&e.kind!==kind){actors.remove(id,e);e=null;}
      bounds.center.set(x,y+scale,z);
      bounds.radius=2.5*scale;
      const distance=bounds.center.distanceTo(camera.position);
      // Keep shoulders and adjacent shadows just outside the player camera.
      if(distance>9&&!frustum.intersectsSphere(bounds))continue;
      if(!e){
        e=actors.createEntry({id},kind);
        e.stride={};e.elapsed=e.travel=0;
      }
      const last=e.root.position;
      const travel=e.shown===frame-1?Math.hypot(last.x-x,last.z-z):0;
      e.shown=frame;e.hidden=0;
      e.root.visible=true;
      e.root.scale.setScalar(scale);
      last.set(x,y,z);
      e.travel+=travel;
      e.elapsed+=dt;
      // Far silhouettes use the native coat LOD. Keep root travel continuous
      // while sampling distant bones less often; react to a hit immediately.
      const interval=distance>42?1/12:distance>23?1/22:0;
      if(!e.signature&&u.action!=='dead'&&e.prior===u.action&&e.elapsed<interval&&
        (e.feedback==='hurt')===(u.hit>0))continue;
      animate(actors,e,u,time,camera,e.travel,support,screenHeight);
    }
    for(const [id,e] of actors.entries){
      if(e.shown===frame)continue;
      e.root.visible=false;
      e.hidden=(e.hidden??0)+dt;
      if(e.signature?.thread?.mesh)e.signature.thread.mesh.visible=false;
      if(e.hidden>2)actors.remove(id,e);
    }
    hold();
    actors.beastBreath.update(time,screenHeight);
  }
  return {update,haul,library,entry:id=>actors.entries.get(id),prepare:kinds=>Promise.all(kinds.map(library.ensure)),dispose(){
    disposed=true;actors.dispose();group.removeFromParent();
  }};
}
