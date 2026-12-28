import {sceneryMotion} from '../world3d-scenery.mjs';
import {roadsides} from './trails.mjs';
import {directActorPose,focusActorPose,steadyLaunch,sightAnchor,spatialEffect} from '../direct-field.mjs';
import {artilleryCameraPitch} from '../tactical-camera.mjs';
import {CameraImpacts} from '../world3d-camera-impact.mjs';
import {lanterns} from './watch.mjs';
import {THREE as T} from '../../characters/world-api.mjs';
import {openRenderer} from '../world3d-renderer.mjs';
import {createFlame,createEmbers} from '../rebirth/fire.mjs';
import {landscape,loadVillage,height,support} from './land.mjs';
import {createCast} from './cast.mjs';
import {lighting} from './sky.mjs';
import {fires,finds,emptyBier,spot} from './events.mjs';
import {placeSecrets} from './tale-props.mjs';
import {bearing,clamp,dist,polar,sites,heroes} from './atlas.mjs';
import {column,clear} from './contact.mjs';
import {C,field,scenePoint} from './field.mjs';
import {WorldProjectiles} from '../world3d-projectiles.mjs';
import {stanceLook} from '../stance-presence.mjs';
import {launchBand} from '../actor-geometry.mjs';
import {worldAimPreview} from '../world3d-overlay.mjs';
import {loadFlightModels} from '../world3d-vfx-models.mjs';

const vec=()=>new T.Vector3();
const up=new T.Vector3(0,1,0);
const colors=[0xffad50,0x8fefdf,0xd8edff,0xff5361];
const put=(object,p,y=0)=>object.position.set(p.x,p.y+y,p.z);
// Test both shoulders. A wide gat can hide a child's face even when the
// terrain gives the camera a clear line of sight.
function shoulder(people,speaker,direction,lift){
  let best=-Infinity,choice;
  for(const turn of [-.55,.55,-.91,.91,-.22,.22,-1.27,1.27]){
    const angle=direction+turn,eye={...polar(speaker,angle,-2.8),y:speaker.y+lift+.12};
    let score=1-Math.abs(Math.abs(turn)-.55)*.4;
    if(!clear(speaker,eye,lift,0)||column(eye.x,eye.y,eye.z,.15)||eye.y<height(eye.x,eye.z)+.2)score-=6;
    for(const u of people){
      if(u===speaker||u.dead)continue;
      const dx=u.x-speaker.x,dz=u.z-speaker.z;
      const along=-dx*Math.sin(angle)+dz*Math.cos(angle);
      if(along<.04||along>3.05)continue;
      const across=Math.abs(dx*Math.cos(angle)+dz*Math.sin(angle));
      const space=(u.kind==='hwigyeom'?.81:.48)+.1*(2.8-along);
      score-=Math.max(0,space-across)*4;
    }
    if(score>best){best=score;choice=angle;}
    if(best===1)break;
  }
  return choice;
}
function cameraRig(camera){
  let zoom=0,talk=0;
  return (g,people,dt,time,title,range,tilt)=>{
    const s=g.s,p=s.p,k=1-Math.exp(-dt*11);
    zoom+=((g.raised?1:0)-zoom)*k;
    const speaker=g.line&&people.find(u=>u.name===g.line[0]);
    talk+=((speaker?1:0)-talk)*k;
    const a=vec().copy(p);a.y+=1.42;
    const degrees=g.fight.elevation?.angle;
    const elevation=Number.isFinite(degrees)?degrees*Math.PI/180:p.pitch;
    let yaw=p.yaw,angle=tilt*(1-zoom)-elevation*zoom;
    let arm=range*(4.5-1.5*zoom);
    let side=.34+zoom*.46;
    if(title){yaw=-.25+Math.sin(time*.068)*.09;angle=.095;arm=5.6;side=-2.1;}
    else if(g.overview&&!s.dialogue){
      yaw=g.overview.yaw;angle=g.overview.tilt;arm=g.overview.range;side=0;
      a.x+=g.overview.x;a.z+=g.overview.z;
    }else if(speaker){
      const other=speaker.listener?people.find(u=>u.id===speaker.listener):people.find(u=>u!==speaker&&u.name&&(speaker.id==='hero'||u.id==='hero'));
      const close=other&&dist(speaker,other)<6;
      const direction=close?bearing(other,speaker):speaker.yaw+Math.PI;
      const lift=speaker.listener||speaker.state==='halt'?.90:1.23*(speaker.scale??1);
      const delta=shoulder(people,speaker,direction,lift)-yaw;
      yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*talk;
      a.lerp(vec().copy(speaker).addScaledVector(up,lift),talk);
      side*=1-talk;angle+=(.04-angle)*talk;arm+=(2.8-arm)*talk;
    }
    const across=new T.Vector3(Math.cos(yaw),0,Math.sin(yaw));
    const sight=new T.Vector3(Math.sin(yaw)*Math.cos(angle),-Math.sin(angle),-Math.cos(yaw)*Math.cos(angle));
    const wanted=vec().copy(a).addScaledVector(sight,-arm).addScaledVector(across,side);
    // Pull the camera in before the first obstruction instead of slicing a hill.
    const pos=vec(),samples=Math.ceil(arm/.16);
    for(let i=1;i<=samples;i++){
      pos.lerpVectors(a,wanted,i/samples);
      if(pos.y<height(pos.x,pos.z)+.2||column(pos.x,pos.y,pos.z,.13)){
        wanted.lerpVectors(a,wanted,Math.max(.06,(i-1)/samples));break;
      }
    }
    camera.position.copy(wanted);
    const aim=a.clone().addScaledVector(sight,zoom*10+(1-zoom)*1.7);
    if(title)aim.addScaledVector(across,-2.9);
    else aim.addScaledVector(across,side*.7);
    camera.lookAt(aim);
    camera.fov=(camera.aspect<.92?70:57)-zoom*11-talk*14;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
  };
}

function art(scene,kit,cast){
  const stock=new Map(),lights=[new T.PointLight(0xff9945,0,10),new T.PointLight(0xff5e28,0,7)];
  scene.add(...lights);
  function exhibit(key,asset,p,heading=0,size=1){
    let obj=stock.get(key);
    if(!obj){
      obj=kit.unit(asset)??kit.body(asset);
      if(!obj)throw Error('소품을 찾지 못했습니다 · '+asset);
      obj.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true;});
      obj.scale.multiplyScalar(size);scene.add(obj);stock.set(key,obj);
    }
    obj.visible=true;put(obj,p);obj.rotation.y=heading;
    return obj;
  }
  const torches=fires.map((p,i)=>{
    const hearth=exhibit('fire'+i,'campfire',p);
    const flame=createFlame(o=>o),embers=createEmbers(o=>o);
    flame.mesh.position.y=.16;hearth.add(flame.mesh,embers.mesh);
    return {hearth,flame,embers,p};
  });
  const post=spot(0,3,-5),lamp=exhibit('lamp','pass_lamp',post);
  const wick=createFlame(o=>o,{width:.23,height:.4});
  wick.mesh.position.y=1.3;lamp.add(wick.mesh);
  const lanternFire=lanterns.map(()=>createFlame(o=>o,{width:.34,height:.55}));
  for(const flame of lanternFire)scene.add(flame.mesh);
  return (g,time)=>{
    const s=g.s,p=s.p,q=s.quest;
    for(const obj of stock.values())obj.visible=false;
    let near=Infinity;
    for(const {hearth,p:fire,flame,embers} of torches){
      const d=dist(p,fire);
      hearth.visible=d<55;
      if(!hearth.visible)continue;
      flame.update(time);embers.update(time);
      if(d<near){near=d;put(lights[0],fire,.88);}
    }
    lights[0].intensity=near<20?28+2*Math.sin(time*10)+Math.cos(time*17):0;
    lamp.visible=dist(p,post)<55;wick.mesh.visible=s.progress>0||!!q.flags[0];wick.update(time);
    if(s.progress===7&&q.started&&dist(p,sites[7])<55){
      const b=emptyBier(s);exhibit('empty','village_bier',b,b.yaw);
    }
    for(const t of roadsides){
      if(dist(t,p)>88)continue;
      if(s.trails.done.includes(t.index))exhibit('trail'+t.index,'campfire',t.marker);
      else if(dist(t,p)<52)exhibit('trailStart'+t.index,'offering_altar',t.marker,0,.86);
      for(const l of t.lamps)if(s.trails.lit.includes(l.index)){
        // Retire each hit target to the cairn beside its lane. No decorative
        // lamp should appear between the archer and the next live target.
        const pos=t.job==='range'?{...l,z:l.z+3.15}:l;
        exhibit('lit'+l.index,'pass_lamp',pos);
      }
    }
    for(const t of g.targets){
      if(dist(t,p)>(t.trail!=null?86:54))continue;
      if(t.asset&&t.key!=='light'&&t.watch==null){
        const obj=exhibit(t.asset+t.index,t.asset,t,0,
          t.asset==='jangseung_v1'?2.7:t.asset==='binding_wood'?1.7:1);
        if(t.key==='escort'||t.key==='lift')cast.haul(obj,t,time);
      }
      if(t.key==='shot'&&t.watch==null){
        const knot=exhibit((t.trail!=null?'signal':'knot')+t.index,'soul_knot_wine',t,time*.3,.85);
        knot.position.y+=t.h*.46;
      }
    }

    const light=lights[1],target=g.goal;
    light.intensity=0;
    if(target?.key==='shot'&&dist(p,target)<38){
      put(light,target,target.h*.6);light.intensity=8+Math.sin(time*4)*2;
    }else if(lamp.visible&&wick.mesh.visible){
      put(light,post,1.6);light.intensity=14+Math.cos(time*6);
    }
    for(const [j,t] of lanterns.entries()){
      const flame=lanternFire[j];
      const near=dist(p,t)<44;
      if(near)exhibit('watch'+j,'pass_lamp',t);
      flame.mesh.visible=near&&s.watch.lit.includes(j);
      if(flame.mesh.visible){put(flame.mesh,t,1.3);flame.update(time);}
    }
  };
}

function effects(scene){
  const sphere=new T.SphereGeometry(1,8,6),ring=new T.RingGeometry(.93,1,64),streak=new T.CylinderGeometry(.035,.008,1,6);
  const pool=new Map(),sparks=[],impacts=[];
  function take(geometry,color,opacity=1){
    const key=geometry.id+':'+color+':'+opacity;
    let batch=pool.get(key);
    if(!batch){
      const material=new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1,toneMapped:false});
      const mesh=new T.InstancedMesh(geometry,material,512);
      mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);pool.set(key,mesh);batch=mesh;
    }
    return batch;
  }
  const obj=new T.Object3D();
  function draw(batch,p,y,r,h=r,axis=null){
    if(batch.count>=512)return;
    put(obj,p,y);obj.scale.set(r,h,r);obj.quaternion.identity();
    if(axis)obj.quaternion.setFromUnitVectors(up,axis);
    else if(batch.geometry===ring)obj.rotation.x=-Math.PI*.5;
    obj.updateMatrix();batch.setMatrixAt(batch.count++,obj.matrix);
  }
  function pulse({kind,pos,value}){
    const color=({burst:colors[value],claw:0xd44735,depart:0x8fe3ed,free:0xffc057,find:0xfee18b,
      heal:0x93efd5,swap:colors[value],level:0xffc66c,rest:0xf6c167,water:0x83bbeb,splash:0x83bbeb})[kind];
    if(!color)return;
    if(kind==='burst'||kind==='claw'){
      const foot=support(pos.x,pos.z,pos.y+.3);
      impacts.push({color,x:pos.x,y:Math.max(foot,pos.y-.8),z:pos.z,r:pos.radius||value||1,age:0});
    }
    const rise=['depart','swap','free','heal','find'].includes(kind);
    for(let j=0;j<23;j++){
      const v=vec().randomDirection().multiplyScalar(1+Math.random()*(rise?1:5));
      v.y=Math.abs(v.y);
      sparks.push({pos:vec().copy(pos),v,age:0,color,rise});
    }
  }
  function update(g,dt,time){
    for(const m of pool.values())m.count=0;
    const s=g.s;
    for(const e of g.near)if(e.intent){
      const t=e.intent;
      draw(take(ring,0xff5a40,.85),t,.1,t.r,t.r);
      draw(take(ring,0xffa067,.64),t,.12,t.r*(1-t.left/t.time));
    }
    for(let i=impacts.length-1;i>=0;i--){
      const w=impacts[i];w.age+=dt;
      const f=w.age/.36;
      if(f>=1){impacts.splice(i,1);continue;}
      draw(take(ring,w.color,f>.6?.22:.58),w,.12+.27*f,w.r*(1-(1-f)**2));
      if(f<.4)draw(take(sphere,w.color,.28),w,.15,Math.min(1.7,w.r)*(.4+f));
    }
    for(let i=sparks.length-1;i>=0;i--){
      const f=sparks[i];f.age+=dt;
      if(f.age>.85){sparks.splice(i,1);continue;}
      f.pos.addScaledVector(f.v,dt);if(!f.rise)f.v.y-=9.8*dt;
      draw(take(sphere,f.color,.85),f.pos,f.rise?.7:0,(.85-f.age)*.07);
    }
    if(s.progress===9&&s.quest.started){
      for(let k=0;k<90;k++){
        const p=polar(sites[8],k*2*Math.PI/90,12);
        draw(take(sphere,0xf9c8a4,.8),{...p,y:height(p.x,p.z)},.16+.06*Math.sin(time*2+k),.09);
      }
    }
    for(const m of pool.values()){m.visible=m.count>0;if(m.count)m.instanceMatrix.needsUpdate=true;}
  }
  return {pulse,update};
}

export async function world(canvas,pause,initialKinds=[],effectsAudio){
  const camera=new T.PerspectiveCamera(57,1,.055,1600),scene=new T.Scene(),rig=cameraRig(camera);
  const fx=effects(scene);
  let sky,last,keepsakes,scenery;
  function resize(){
    const width=innerWidth,height=innerHeight;
    camera.aspect=width/height;
    slot.renderer.setPixelRatio(Math.min(2,devicePixelRatio));
    slot.renderer.setSize(width,height,false);
  }
  const slot=openRenderer(canvas,'realtime-act1',{
    pause,dispose(){scenery?.dispose();keepsakes?.dispose();sky?.dispose();slot.release();},
    rebind(renderer){resize();sky.rebind(renderer);},
    refresh(){if(last)draw(...last);return slot.ready();}
  });
  resize();addEventListener('resize',resize);
  const [terrain,cast,kit,light,models]=await Promise.all([
    landscape(scene),createCast(scene,(x,z)=>support(x,z),initialKinds),loadVillage(),lighting(scene,slot.renderer),loadFlightModels()]);
  sky=light;
  scenery=sceneryMotion(scene,field().world,terrain.props);
  const group=new T.Group();scene.add(group);
  const actors=cast.library.create(group,field().world,field().projection);
  const flights=new WorldProjectiles(scene,field().world,field().world.scale,models);
  const stage={canvas,reducedMotion:matchMedia('(prefers-reduced-motion:reduce)'),playerCanInput:()=>true,
    omitActor:u=>!!u.fieldTarget,firstPersonView:()=>stage.focus,aimMode:()=>stage.aiming};
  const impacts=new CameraImpacts();
  Object.assign(stage,{actors3d:actors,directActorPose,focusActorPose,steadyLaunch});
  let battle;
  const rad=Math.PI/180;
  function follow(f,frame,range,dt,focus,shoulder,now){
    const {u,e,skill}=f,foot=e.actorWorld(u);
    const yaw=frame.angle*rad-Math.PI/2;
    const target=clamp(artilleryCameraPitch(frame.elevation??0)+frame.directPitch*.22*rad,-35*rad,55*rad);
    stage.pitch=T.MathUtils.lerp(stage.pitch??target,target,Math.min(1,16*dt));
    stage.directZoom=range;
    let pose=stage.directActorPose(e,foot,yaw,stage.pitch,frame.directPhase,shoulder);
    if(focus)pose=stage.focusActorPose(e,u,foot,pose,yaw,frame);
    if(pose.cutaway&&pose.view!=='focus'){
      const base=pose.focus.point,arm=pose.position.distanceTo(base);
      const hit=e.sweepTerrain({x:base.x,y:base.z,z:base.y},{x:pose.position.x,y:pose.position.z,z:pose.position.y},.25);
      if(hit&&arm>.01)pose.position.lerpVectors(base,pose.position,Math.max(.03,(hit.t??1)-.12/arm));
    }
    if(camera.position.distanceTo(pose.position)>12){
      stage.blend=null;stage.view=null;
    }
    if(pose.view!==stage.view&&!stage.reducedMotion.matches&&stage.view&&stage.view!=='focus'&&pose.view!=='focus'){
      stage.blend={pos:camera.position.clone(),q:camera.quaternion.clone(),time:now};
    }
    stage.view=pose.view;camera.position.copy(pose.position);
    camera.fov=pose.fov;camera.lookAt(pose.look);
    if(stage.blend){
      const t=clamp((now-stage.blend.time)/.21),a=t*t*(3-2*t);
      if(t<1&&!focus){camera.position.lerp(stage.blend.pos,1-a);camera.quaternion.slerp(stage.blend.q,1-a);}
      else stage.blend=null;
    }
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    sightAnchor(camera,pose,null);
    const tool=pose.view==='focus'&&actors.focusTool(u.id);
    if(tool)f.presentedLaunch={unit:u.id,skill:skill.id,xyz:stage.steadyLaunch(e,u,skill,tool,foot,frame),foot};
    else stage.launchHold=stage.launchRest=null;
  }
  function pulse(message){
    if(message.kind!=='engine')return fx.pulse(message);
    const {event,engine}=message;
    if(event.type!=='fx'||!engine||event.damage>0&&event.targetId)return;
    if(event.name==='sceneryImpact')return scenery.react(engine.b,event.hits);
    if(event.name==='hpxImpulse')return impacts.recordImpulse(event,engine.b);
    const receipt=spatialEffect(event,engine,engine.combat3d);
    impacts.record(receipt,engine.b);
    if(receipt.name!=='worldLanding')flights.record(receipt,engine);
  }
  keepsakes=await placeSecrets(scene,finds,kit);
  const props=art(scene,kit,cast);
  function draw(g,dt,time,title,range,tilt){
    last=[g,0,time,title,range,tilt];
    const people=g.entities(),s=g.s;
    const f=g.fight,{e,b,u,skill}=f;
    if(battle!==b){
      if(battle)flights.effects.length=0;
      stage.xyzPreview=null;stage.view=stage.pitch=stage.blend=null;battle=b;impacts.bind(b);
    }
    const fieldView=!title&&!s.dialogue;
    const aiming=g.raised=fieldView&&!g.overview&&e.canAim()&&(s.aim||s.idle>=.5||g.firstPerson);
    const focus=!!(aiming&&g.firstPerson);
    if(!fieldView||g.overview){
      stage.view=stage.blend=null;
      rig(g,people,dt,time,title,range,tilt);
    }
    group.visible=fieldView;
    const travelers=people.filter(v=>v.id!=='hero'&&!e.unit(v.id));
    cast.update(fieldView?travelers:people,dt,time,camera,s.progress);
    f.presentedLaunch=null;
    if(fieldView){
      f.aimStride=actors.strideMeters(heroes[s.active].kind);
      f.angle();
      Object.assign(stage,{focus,aiming,viewport:{w:innerWidth,h:innerHeight}});
      const power=f.power;
      const input={skill,power,charging:s.aim,pressAge:s.chargeTime,angle:u.angle,elevation:f.elevation?.angle,fallbackSkill:C.SKILLS.A01,
        guidePower:e.canAfford(skill,u,power)?power:0,aiming,focus,direct:!g.overview,directPhase:aiming?'aim':'move',
        shoulder:s.controls?.shoulder,directYaw:-s.p.yaw,directPitch:s.p.viewPitch??0,stanceCast:s.aim?f.cast:undefined};
      const frame=actors.aimFrame(e,input,time,dt);
      const resolve=()=>{
        if(!g.overview)follow(f,frame,range,dt,focus,input.shoulder,time);
        if(s.aim)f.presented={angle:frame.angle,power:input.power,elevation:frame.elevation,origin:f.presentedLaunch};
        const pred=worldAimPreview(stage,e,frame,!aiming,f.presentedLaunch);
        return pred?.highlighted??pred?.affected;
      };
      const marks=focus?null:resolve();
      stage.aimWalk=s.aim&&s.p.grounded&&s.p.speed>.12?
        {reverse:Math.cos(s.p.face-s.p.yaw)<0,weight:clamp(s.p.speed/1.45,0,1)}:null;
      actors.update(e,dt,s.aim,time,stage,camera,marks,frame,focus?resolve:null);
      if(focus&&!f.presentedLaunch&&!actors.entries.has(u.id))resolve();
      f.prediction=stage.pred;f.preview=stage.xyzPreview;
      const stance=f.stance?.id,style=stanceLook(stance),color=C.CLASSES[u.cls].color;
      const lift=u.cls==='knight'&&skill.branch==='rush'?launchBand.rush:0;
      const ribbon=stage.pred?.insufficientFocus?null:style?
        {color:style.guide,core:style.core,width:focus?.045:.07,minAngle:.0065,alpha:.88,flow:true,overArms:focus}:
        focus?{color,width:.024,minAngle:.0036,alpha:.55,flow:false,overArms:true}:null;
      flights.guideStyle={stance,lift,ribbon,key:[stance,lift,ribbon?.color,ribbon?.width].join('|')};
      flights.update(e,stage.pred,stage.pred?.insufficientFocus?'#bd6863':style?.guide??color,dt,time,skill,
        stage.reducedMotion.matches,camera,actors.entries,dt);
    }
    flights.group.visible=fieldView;
    scenery.update(b,fieldView?dt:0,camera,effectsAudio);
    terrain.update(time,s.p,s.progress,s.progress>4||s.progress===4&&!!s.quest.flags[0],camera);
    props(g,time);fx.update(g,dt,time);
    sky.update(s,dt,camera,time);

    keepsakes.update?.(s,time,cast,people,camera);
    const restore=focus?actors.focusView(u.id,camera):null;
    const offset=impacts.sample(dt,{w:innerWidth,h:innerHeight},q=>{
      const a=vec().copy(scenePoint(q)).applyMatrix4(camera.matrixWorldInverse),depth=-a.z;
      a.applyMatrix4(camera.projectionMatrix);
      return {x:(a.x+1)*innerWidth*.5,y:(1-a.y)*innerHeight*.5,depth};
    },stage.reducedMotion.matches||!fieldView||s.aim||!!g.overview||s.p.speed>.2);
    const lens=camera.projectionMatrix.elements,x=lens[8],y=lens[9];
    try{
      lens[8]-=2*offset.x/innerWidth;lens[9]+=2*offset.y/innerHeight;
      sky.render(camera);
    }finally{lens[8]=x;lens[9]=y;restore?.();}
    slot.present();
  }
  return {draw,camera,pulse,ok:()=>slot.state==='active'};
}
