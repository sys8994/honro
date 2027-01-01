import './no-pictures.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {cloneSkeleton,GLTFLoader,MeshoptDecoder,THREE} from '../characters/world-api.mjs';
import {poseSeoloAim,restoreSeoloAim,seoloAimDirection,seoloLaunchAnchor,seoloLaunchDirection} from '../src/seolo-archery.mjs';
import {loadWorldActors} from '../src/world3d-actors.mjs';
import {arrowShaftLength} from '../src/world3d-vfx-scale.mjs';
import {seoloAimWeight,seoloDrawPhase,seoloHoldPhase,seoloLaunchPose} from '../src/seolo-launch.mjs';
import {poseSeoloLowReady,restoreCutscenePose,seoloCanCarryLow,setCutscenePose,tavernSeatPose,tavernStandPose} from '../src/cutscene-poses.mjs';
import {applySeoloFootContact} from '../src/seolo-foot-contact.mjs';
import {MotionPose} from '../src/motion-pose.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';

const assets=new URL('../assets/characters3d/',import.meta.url);
const manifest=JSON.parse(await readFile(new URL('manifest.json',assets),'utf8')).seolo;
const bytes=await readFile(new URL('seolo.glb',assets));
const source=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
// These Node pose tests need bone and animation payloads, not image decoding.
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .register(()=>({name:'HeadlessPoseTextures',loadTexture:()=>Promise.resolve(new THREE.Texture())}))
  .parseAsync(source,'');

test('a passive preview can pose Seolo without a launch skill',()=>{
  const engine={aimElevation:()=>assert.fail('No selected skill in the passive preview')};
  for(const skill of [undefined,{id:'AP01',passive:true}]){
    const axis=seoloAimDirection(engine,{angle:90},skill);
    assert.ok(axis.distanceTo(new THREE.Vector3(0,0,-1))<1e-9);
  }
});

test('the live actor holds full power without cycling and lets down the bow while still aiming',async t=>{
  const originalFetch=globalThis.fetch;let library;
  try{
    globalThis.fetch=async()=>new Response(JSON.stringify({seolo:manifest}));
    library=await loadWorldActors(new URL('https://fixture.invalid/'),null,[]);
  }finally{globalThis.fetch=originalFetch;}
  const actors=library.create(new THREE.Group(),{scale:112.5},{forward:(x,y)=>({x,y})});
  t.after(()=>actors.dispose());
  actors.models.set('seolo',{...gltf,clips:new Map(gltf.animations.map(clip=>[clip.name,clip]))});
  const u={id:'p-archer',cls:'archer',side:0,x:0,y:36,h:72,r:26,hp:365,maxHp:365,angle:0,tvHeading:{x:1,y:0}};
  const skill={id:'A01',color:'#e0c48e'},support=()=>({z:0,landable:true,kind:'ground',normal:{x:0,y:0,z:1}});
  const e={b:{honroStage:1,active:u.id,units:[u],projectiles:[]},active:u,stance:{current:()=>null},usesHybridAim:true,canAct:()=>true,
    actorWorld:()=>({x:0,y:0,z:0}),combat3d:{support},aimElevation:()=>({angle:-6}),
    projectileOrigin:()=>({xyz:{x:0,y:0,z:1}})};
  const aimRoot=new THREE.Group();aimRoot.rotation.y=Math.PI/2;
  e.seoloLaunchState=(_actor,_skill,_angle,power)=>{
    const sample=launchAt(aimRoot,-6,power);
    return {...sample,xyz:xyz(sample.tip),nock:xyz(sample.nock),axis:xyz(sample.axis)};
  };
  const scene={aimMode:()=>true,uiBlocked:()=>false,reducedMotion:{matches:false}};
  let clock=0;t.mock.method(performance,'now',()=>clock);
  let reference,previousWrist;
  for(let frame=0;frame<=7*30;frame++){
    clock=frame/30*1000;
    const charging=frame>=1;
    actors.update(e,1/30,charging,frame/30,scene,null,null,{skill,power:Math.min(1,(frame-1)/12)});
    const entry=actors.entries.get(u.id);
    const wrist=entry.rig.getObjectByName('hand_l').quaternion.clone().normalize();
    if(previousWrist&&frame<=15){
      const angle=THREE.MathUtils.radToDeg(previousWrist.angleTo(wrist));
      assert.ok(angle<53,`fast aim-to-charge changes the wrist ${angle.toFixed(2)}° on frame ${frame}`);
    }
    previousWrist=wrist;
    if(frame<19)continue;
    assert.equal(entry.sample.clip,'Hold');assert.equal(entry.sample.phase,seoloHoldPhase);
    if(frame<30)continue;
    const points=['pelvis','head','hand_l','hand_r','foot_l','foot_r'].map(name=>point(entry.rig,name));
    if(!reference)reference=points;
    else for(let i=0;i<points.length;i++)assert(points[i].distanceTo(reference[i])<1e-7,`full-power bone ${i} moved at ${frame/30}s`);
  }
  const entry=actors.entries.get(u.id);
  assert.ok(point(entry.rig,'SeoloArrowTip').distanceTo(launchAt(aimRoot,-6,1).tip)<1e-5,
    'the Hold clip must keep the shaft on the launch socket');
  let wrist=point(entry.rig,'hand_l');
  for(let frame=211;frame<=240;frame++){
    clock=frame/30*1000;
    actors.update(e,1/30,false,frame/30,scene,null,null,{skill,power:0});
    const next=point(entry.rig,'hand_l');
    assert.ok(wrist.distanceTo(next)<.12,`let-down popped on frame ${frame}`);
    wrist=next;
  }
  assert.equal(entry.sample.clip,'Draw');
  assert.equal(entry.sample.phase,.61);

  // Display frames can arrive late while input charge still uses real time.
  scene.aimMode=()=>false;
  actors.update(e,.06,false,8.8,scene,null,null,{skill,power:0});
  scene.aimMode=()=>true;
  let previous=entry.rig.getObjectByName('hand_l').quaternion.clone().normalize();
  for(const [i,power] of [.137,.69,.825,1,1,1,1,1].entries()){
    actors.update(e,.06,true,9+i*.06,scene,null,null,{skill,power});
    const wrist=entry.rig.getObjectByName('hand_l').quaternion.clone().normalize();
    const angle=THREE.MathUtils.radToDeg(previous.angleTo(wrist));
    assert.ok(angle<71,`60 ms aim-to-charge crossed the wrist arc by ${angle.toFixed(2)}° on frame ${i}`);
    previous=wrist;
  }
});

test('the aim elbow stays on its authored side through pitch and azimuth crossings',()=>{
  const rig=cloneSkeleton(gltf.scene),root=new THREE.Group();root.add(rig);
  const entry={root,rig},mixer=new THREE.AnimationMixer(rig);
  const hold=mixer.clipAction(clip('Hold')).play();
  hold.time=hold.getClip().duration*seoloHoldPhase;mixer.update(0);
  for(const inputs of [
    Array.from({length:31},(_,index)=>({pitch:-32+index*.5,yaw:2.33})),
    Array.from({length:145},(_,index)=>({pitch:-25,yaw:index*Math.PI/72})),
  ]){
    let previous;
    for(const {pitch,yaw} of inputs){
      root.rotation.y=Math.atan2(Math.sin(yaw),Math.cos(yaw));
      const launch=launchAt(root,pitch,1);
      poseSeoloAim(entry,{axis:launch.axis,weight:1,pull:1,release:null,showArrow:true,launch,lock:true});
      const elbow=rig.getObjectByName('lowerarm_l');
      const local=root.worldToLocal(point(rig,elbow.name)),rotation=elbow.quaternion.clone().normalize();
      if(previous){
        assert.ok(local.distanceTo(previous.local)<.02,`elbow moved at pitch ${pitch}, yaw ${yaw}`);
        assert.ok(rotation.angleTo(previous.rotation)<.12,`elbow flipped at pitch ${pitch}, yaw ${yaw}`);
      }
      previous={local,rotation};
      restoreSeoloAim(entry);
    }
  }
});

test('the preview uses the selected skill definition for its default launch pitch',()=>{
  const skill={id:'A09'},actor={angle:0};
  const engine={worldLaunchModel:(_actor,definition)=>{
      assert.equal(definition,skill);
      return {policy:{altitude:60}};
    }};
  const axis=seoloAimDirection(engine,actor,skill);
  assert.ok(axis.distanceTo(new THREE.Vector3(.5,Math.sqrt(3)/2,0))<1e-9);
});

test('the live aim uses the user elevation for the selected skill',()=>{
  const actor={angle:0},skill={id:'A09'};
  const engine={aimElevation:(unit,definition)=>{
    assert.equal(unit,actor);
    assert.equal(definition,skill);
    return {angle:80};
  }};
  const axis=seoloAimDirection(engine,actor,skill);
  assert.ok(Math.abs(axis.y-Math.sin(THREE.MathUtils.degToRad(80)))<1e-9);
});

const point=(rig,name)=>rig.getObjectByName(name).getWorldPosition(new THREE.Vector3());
const xyz=v=>({x:v.x,y:v.z,z:v.y});
const clip=name=>THREE.AnimationClip.findByName(gltf.animations,name);

function launchAt(root,pitch,draw,form='arc',obstruction=null){
  const r=THREE.MathUtils.degToRad(pitch),yaw=root.rotation.y;
  const axis=new THREE.Vector3(Math.sin(yaw)*Math.cos(r),Math.sin(r),Math.cos(yaw)*Math.cos(r));
  const socket=seoloLaunchPose({pitch,draw,form});
  const nock=root.localToWorld(new THREE.Vector3(socket.side,socket.up,socket.forward));
  const tip=nock.clone().addScaledVector(axis,socket.length);
  return seoloLaunchAnchor({xyz:xyz(tip),nock:xyz(nock),axis:xyz(axis),length:socket.length,draw,obstruction});
}

test('aim wrist and grip are actor-local across the non-origin yaw and pitch boundaries',()=>{
  const rig=cloneSkeleton(gltf.scene),root=new THREE.Group();root.add(rig);
  const entry={root,rig},mixer=new THREE.AnimationMixer(rig);
  function sample(draw,pitch,yaw,away){
    const phase=seoloDrawPhase(draw),hold=draw===1;
    mixer.stopAllAction();
    const action=mixer.clipAction(clip(hold?'Hold':'Draw')).play();
    action.time=action.getClip().duration*(hold?seoloHoldPhase:phase);
    mixer.update(0);
    root.position.set(away?30:0,0,away?20:0);
    root.rotation.y=THREE.MathUtils.degToRad(yaw+90);
    const launch=launchAt(root,pitch,draw);
    poseSeoloAim(entry,{axis:launch.axis,weight:seoloAimWeight(phase),pull:draw,release:null,showArrow:true,launch,lock:true});
    const local=['hand_l','SeoloBowGrip'].map(name=>({
      p:root.worldToLocal(point(rig,name)),
      q:root.quaternion.clone().invert().multiply(rig.getObjectByName(name).getWorldQuaternion(new THREE.Quaternion())).normalize()
    }));
    restoreSeoloAim(entry);
    return local;
  }
  const origin=sample(.975,-30,135.75,false);
  for(const yaw of [135.75,136]){
    sample(.975,-30,yaw,true).forEach(({p,q},i)=>{
      assert.ok(p.distanceTo(origin[i].p)<.0001);
      assert.ok(THREE.MathUtils.radToDeg(q.angleTo(origin[i].q))<.05);
    });
  }
  for(const [draw,pitch] of [[.55,-24],[.975,-11],[1,-15.5]]){
    const [a]=sample(draw,pitch,180,true),[b]=sample(draw,pitch+.27,180,true);
    assert.ok(a.p.distanceTo(b.p)<.005&&THREE.MathUtils.radToDeg(a.q.angleTo(b.q))<1);
  }
});

test('the renderer projects a single supplied launch state into scene axes',()=>{
  const state={xyz:{x:3,y:5,z:6},nock:{x:3,y:5,z:5.376},axis:{x:0,y:0,z:1},draw:1,length:arrowShaftLength.arc};
  const launch=seoloLaunchAnchor(state);
  assert.deepEqual(launch.tip.toArray(),[3,6,5]);
  assert.deepEqual(launch.nock.toArray(),[3,5.376,5]);
  assert.deepEqual(launch.axis.toArray(),[0,1,0]);
  assert.equal(launch.length,arrowShaftLength.arc);
  assert.equal(seoloLaunchAnchor(null),null);
});

test('release model registers the embedded motion and the authoring sources',async()=>{
  assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.glbSha256);
  const blend=await readFile(new URL('../../'+manifest.model,import.meta.url));
  assert.equal(createHash('sha256').update(blend).digest('hex'),manifest.sha256);
  const loaded=Object.fromEntries(gltf.animations.map(clip=>[clip.name,clip.duration]));
  assert.deepEqual(Object.keys(loaded).sort(),Object.keys(manifest.clips).sort());
  for(const [name,duration] of Object.entries(manifest.clips))assert.ok(Math.abs(loaded[name]-duration)<1e-4,name);
  assert.ok(gltf.scene.getObjectByName('SeoloQuiverSocket'));
  assert.ok(gltf.scene.getObjectByName('SeoloCharmSocket'));
  assert.ok(!gltf.scene.getObjectByName('IK hand.L'));
});

test('Seolo grips both bow and string across direct and high-arc aiming',()=>{
  const root=new THREE.Group(),rig=gltf.scene;
  root.add(rig);
  const entry={root,rig};
  const mixer=new THREE.AnimationMixer(rig);
  const action=mixer.clipAction(gltf.animations.find(clip=>clip.name==='Hold')).play();
  for(const horizontal of [.12,1.2,3.3]){
    root.rotation.y=horizontal;
    for(const degrees of [-60,-50,-40,-30,-20,0,25,40,60,75,80]){
      const pitch=THREE.MathUtils.degToRad(degrees);
      const axis=seoloLaunchDirection({vx:Math.sin(horizontal)*Math.cos(pitch),
        vy:Math.cos(horizontal)*Math.cos(pitch),vz:Math.sin(pitch)});
      action.time=.23;
      mixer.update(0);
      const feet=['foot_l','foot_r'].map(name=>rig.getObjectByName(name));
      const planted=feet.map(foot=>foot.getWorldPosition(new THREE.Vector3()));
      const pose=poseSeoloAim(entry,{axis,weight:1,pull:1,release:null,showArrow:true});
      for(const [i,foot] of feet.entries())assert.ok(foot.getWorldPosition(new THREE.Vector3()).distanceTo(planted[i])<.001);
      assert.ok(pose.leftGrip.distanceTo(pose.bowGrip)<.001);
      assert.ok(pose.rightGrip.distanceTo(pose.nock)<.001);
      const shaft=pose.tip.clone().sub(pose.tail);
      assert.ok(shaft.angleTo(axis)<.01);
      assert.ok(new THREE.Line3(pose.tail,pose.tip).closestPointToPoint(pose.shelf,true,new THREE.Vector3())
        .distanceTo(pose.shelf)<.002);
      restoreSeoloAim(entry);
      poseSeoloAim(entry,{axis,weight:1,pull:1,release:.18,showArrow:false});
      assert.equal(rig.getObjectByName('SeoloArrow').visible,false);
      restoreSeoloAim(entry);
    }
  }
  action.stop();
  for(const name of ['Idle','Start','Walk','Run','AirLoop','LandHard']){
    const idle=mixer.clipAction(gltf.animations.find(clip=>clip.name===name)).play();
    idle.time=idle.getClip().duration*.5;
    mixer.update(0);
    assert.ok(rig.getObjectByName('Arrow').scale.length()<.001,name);
    idle.stop();
  }
});

test('the released pose-derived tip agrees across pitch, drawing power, yaw, body scale and shaft form',()=>{
  const root=new THREE.Group(),rig=gltf.scene,entry={root,rig},mixer=new THREE.AnimationMixer(rig);
  root.position.set(1.8,.7,-2.1);
  root.add(rig);
  for(const yaw of [.12,1.2,3.3]){
    root.rotation.y=yaw;
    for(const pitch of [-60,-55,-50,-45,-40,-35,-30,-20,-7,0,18,25,32,40,53,60,75,78,80]){
      for(const [form,scale] of [['precision',1],['heavy',.90],['arc',1.12]]){
        root.scale.setScalar(scale);
        for(const draw of [0,.17,.53,.79,.99,1]){
          const phase=seoloDrawPhase(draw);
          const action=mixer.clipAction(clip(draw===1?'Hold':'Draw')).reset().play();
          action.time=action.getClip().duration*(draw===1?.72:phase);
          mixer.update(0);
          const launch=launchAt(root,pitch,draw,form);
          const {axis}=launch,pull=THREE.MathUtils.smoothstep(phase,.60,1);
          const weight=seoloAimWeight(phase);
          const feet=['foot_l','foot_r'].map(name=>point(rig,name));
          const original=poseSeoloAim(entry,{axis,weight,pull,release:null,showArrow:true});
          const label=`yaw ${yaw}, pitch ${pitch}, ${form}, draw ${draw}`;
          assert.ok(original.rightGrip.distanceTo(launch.nock)<.048,'small source fit '+label);
          restoreSeoloAim(entry);
          const pose=poseSeoloAim(entry,{axis,launch,weight,pull,release:null,showArrow:true,lock:true});
          assert.ok(pose.tip.distanceTo(launch.tip)<.001,'tip '+label);
          assert.ok(Math.abs(pose.tip.distanceTo(pose.tail)-launch.length)<.001,'shaft length '+label);
          assert.ok(pose.tip.clone().sub(pose.tail).angleTo(axis)<.01,'direction '+label);
          assert.ok(pose.leftGrip.distanceTo(pose.bowGrip)<.001,'grip '+label);
          assert.ok(pose.rightGrip.distanceTo(pose.nock)<.001,'string '+label);
          assert.ok(new THREE.Line3(pose.tail,pose.tip).closestPointToPoint(pose.shelf,true,new THREE.Vector3())
            .distanceTo(pose.shelf)<.002,'shelf '+label);
          assert.ok(feet[0].distanceTo(point(rig,'foot_l'))<.001&&feet[1].distanceTo(point(rig,'foot_r'))<.001,'feet '+label);
          restoreSeoloAim(entry);
          action.stop();
        }
      }
    }
  }
});

test('a shaft carried from the quiver leaves the string at the bow',()=>{
  const root=new THREE.Group(),rig=gltf.scene,entry={root,rig},mixer=new THREE.AnimationMixer(rig);
  root.add(rig);
  const draw=mixer.clipAction(clip('Draw')).play();
  const phase=.375,launch=launchAt(root,80,0);
  draw.time=draw.getClip().duration*phase;
  mixer.update(0);
  poseSeoloAim(entry,{axis:launch.axis,weight:seoloAimWeight(phase),pull:0,release:null,showArrow:true,carry:true});
  assert.ok(rig.getObjectByName('SeoloArrow').visible);
  assert.ok(Math.abs(point(rig,'SeoloStringNock').distanceTo(point(rig,'SeoloBowShelf'))-.09)<1e-5);
  assert.ok(point(rig,'SeoloStringNock').distanceTo(point(rig,'SeoloDrawContact'))>.12);
  restoreSeoloAim(entry);
  draw.stop();
});

test('the authored hidden arrow stays finite during a high-arc release',()=>{
  const root=new THREE.Group(),rig=gltf.scene,entry={root,rig},mixer=new THREE.AnimationMixer(rig);
  root.add(rig);
  const clip=gltf.animations.find(clip=>clip.name==='Release'),action=mixer.clipAction(clip).play();
  const arrow=rig.getObjectByName('Arrow'),arrowMesh=rig.getObjectByName('SeoloArrow');
  const pitch=THREE.MathUtils.degToRad(80),axis=new THREE.Vector3(0,Math.sin(pitch),Math.cos(pitch));
  const launch=launchAt(root,80,1);
  for(const phase of [.03,.38,.64,.88]){
    action.time=clip.duration*phase;
    mixer.update(0);
    arrow.updateMatrix();
    const authored=arrow.matrix.clone();
    const weight=1-THREE.MathUtils.smoothstep(phase,.28,.90);
    poseSeoloAim(entry,{axis,launch,weight,pull:1,release:phase,showArrow:false});
    assert.equal(arrowMesh.visible,false);
    arrow.updateWorldMatrix(true,false);
    assert.ok(arrow.matrixWorld.elements.every(Number.isFinite));
    assert.ok(arrow.matrix.equals(authored));
    restoreSeoloAim(entry);
  }
  action.stop();
});

test('an occluded weapon takes the compact ready pose without a far-side shaft or ground penetration',()=>{
  const root=new THREE.Group(),rig=gltf.scene,entry={root,rig},mixer=new THREE.AnimationMixer(rig);
  root.add(rig);
  const action=mixer.clipAction(clip('Draw')).play();
  for(const pitch of [-20,25,80]){
    action.time=action.getClip().duration*.43;
    mixer.update(0);
    const launch=launchAt(root,pitch,1,'arc',{t:.2});
    const before=point(rig,'pelvis');
    const pose=poseSeoloAim(entry,{axis:launch.axis,launch,weight:.26,pull:0,release:null,showArrow:false});
    assert.equal(pose.tip,undefined);
    assert.ok(point(rig,'pelvis').equals(before));
    root.updateMatrixWorld(true);
    let lowest=Infinity;
    const vertex=new THREE.Vector3();
    rig.traverse(mesh=>{
      if(!mesh.isSkinnedMesh)return;
      for(let i=0;i<mesh.geometry.attributes.position.count;i++){
        mesh.getVertexPosition(i,vertex).applyMatrix4(mesh.matrixWorld);
        lowest=Math.min(lowest,vertex.y);
      }
    });
    assert.ok(lowest>-.005,`Skinned costume touches the support plane at ${lowest}m`);
    restoreSeoloAim(entry);
  }
  action.stop();
});

test('Draw, Hold and Release share the socket without a new drop or a discontinuity at initial release',async t=>{
  const originalFetch=globalThis.fetch;
  let library;
  try{
    globalThis.fetch=async()=>new Response(JSON.stringify({seolo:manifest}));
    library=await loadWorldActors(new URL('https://fixture.invalid/'),null,[]);
  }finally{globalThis.fetch=originalFetch;}
  const actors=library.create(new THREE.Group(),{},{});
  t.after(()=>actors.dispose());
  actors.models.set('seolo',{...gltf,clips:new Map(gltf.animations.map(clip=>[clip.name,clip]))});
  const entry=actors.createEntry({id:'p-archer'},'seolo'),pelvis=entry.rig.getObjectByName('pelvis');
  const pitch=THREE.MathUtils.degToRad(80),axis=new THREE.Vector3(0,Math.sin(pitch),Math.cos(pitch));

  const sample=(clip,phase,seconds)=>{
    actors.setPose(entry,{clip,phase,active:true},seconds,true);
    const releasing=clip==='Release';
    const launch=launchAt(entry.root,80,clip==='Draw'?.95:1);
    const posed=poseSeoloAim(entry,{axis,launch,pull:1,weight:1,release:releasing?phase:null,showArrow:!releasing,lock:true});
    if(!releasing)assert.ok(posed.tip.distanceTo(launch.tip)<.001);
    return pelvis.getWorldPosition(new THREE.Vector3()).y;
  };
  const draw=sample('Draw',.98,30);
  assert.ok(Math.abs(sample('Hold',.01,30+1/60)-draw)<.015);
  const hold=sample('Hold',.55,30+.25);
  assert.ok(Math.abs(sample('Release',.03,30+.25+1/60)-hold)<.015);
});

test('a shared scene gesture is applied once across a clip transition',async t=>{
  const saved=globalThis.fetch;
  let library;
  try{
    globalThis.fetch=async()=>new Response(JSON.stringify({seolo:manifest}));
    library=await loadWorldActors(new URL('https://fixture.invalid/'),null,[]);
  }finally{globalThis.fetch=saved;}
  const actors=library.create(new THREE.Group(),{},{});
  t.after(()=>actors.dispose());
  actors.models.set('seolo',{...gltf,clips:new Map(gltf.animations.map(clip=>[clip.name,clip]))});
  const entry=actors.createEntry({id:'p-archer'},'seolo');
  const head=entry.rig.getObjectByName('head');
  const layers={gestures:[{name:'testify',weight:.65,rest:0,additive:{head:[.24,.14,0]}}]};
  actors.setPose(entry,{clip:'Walk',phase:.24,active:true},3,layers);
  const previous=head.quaternion.clone().normalize();
  const idle={clip:'Idle',phase:0,active:true};
  actors.setPose(entry,idle,3+1/60,layers);
  const gap=previous.angleTo(head.quaternion.clone().normalize());
  assert.ok(gap<1e-5,`head changed ${THREE.MathUtils.radToDeg(gap).toFixed(3)}° on the transition boundary`);
  const first=head.quaternion.toArray();
  actors.setPose(entry,idle,3+1/60,layers);
  assert.deepEqual(head.quaternion.toArray(),first,'same clip, time and gesture yield the same pose');
});

test('fixed-phase Seolo restores base, ground contact, seated gesture and equipment in reverse order',async t=>{
  const originalFetch=globalThis.fetch;
  let library;
  try{
    globalThis.fetch=async()=>new Response(JSON.stringify({seolo:manifest}));
    library=await loadWorldActors(new URL('https://fixture.invalid/'),null,[]);
  }finally{globalThis.fetch=originalFetch;}
  const actors=library.create(new THREE.Group(),{},{});
  t.after(()=>actors.dispose());
  actors.models.set('seolo',{...gltf,clips:new Map(gltf.animations.map(clip=>[clip.name,clip]))});
  const entry=actors.createEntry({id:'p-archer'},'seolo');
  const sample=()=>entry.poseNodes.map(bone=>[bone.position.clone(),bone.quaternion.clone(),bone.scale.clone()]);
  const equal=(first,second)=>{
    for(const [i,[position,rotation,scale]] of first.entries()){
      assert.ok(position.distanceTo(second[i][0])<1e-7,entry.poseNodes[i].name);
      assert.ok(rotation.normalize().angleTo(second[i][1].normalize())<1e-6,entry.poseNodes[i].name);
      assert.ok(scale.distanceTo(second[i][2])<1e-7,entry.poseNodes[i].name);
    }
  };
  const subject={clip:'Idle',phase:.13,active:true,footContact:true};
  const support=()=>({landable:true,z:.035,normal:{x:0,y:0,z:1}});
  const apply=()=>{
    applySeoloFootContact(entry,subject,manifest.locomotion,2,support);
    assert.equal(entry.seoloFoot.applied,true);
    setCutscenePose(entry,'resolve',.36,1,true,{head:[.075,.03,0]});
    // A second modifier in the same layer also touches the head and limb.
    setCutscenePose(entry,'testify',.2,0,false,{head:[.021,0,.02]});
  };
  actors.setPose(entry,subject,2);
  const base=sample();
  apply();
  const posed=sample();
  // The nod used to live on the skull alone. Check the same excursion
  // relative to the chest, and reject either rigid segment.
  const joint=(sample,name)=>sample[entry.poseNodes.findIndex(b=>b.name===name)][1].clone().normalize();
  const gaze=s=>joint(s,'neck_01').multiply(joint(s,'head'));
  const angle=gaze(base).angleTo(gaze(posed));
  assert.ok(angle>.05);
  for(const name of ['neck_01','head']){
    const part=joint(base,name).angleTo(joint(posed,name));
    assert.ok(part>.25*angle&&part<.75*angle,name);
  }
  for(let i=0;i<1000;i++){
    actors.setPose(entry,subject,2);
    equal(base,sample());
    apply();
    equal(posed,sample());
  }
  actors.restorePose(entry);
  equal(base,sample());
  for(const [i,id] of ['Take01','Take02','Take03'].entries()){
    const hz=[15,30,60][i],take=actors.createEntry({id},'seolo');
    const head=take.rig.getObjectByName('head');
    for(let frame=0;frame<=hz;frame++){
      const time=frame/hz;
      actors.setPose(take,subject,time);
      setCutscenePose(take,'resolve',time*.36,1,true,{head:[time*.075,time*.03,0]});
    }
    actors.setPose(entry,subject,1);
    setCutscenePose(entry,'resolve',.36,1,true,{head:[.075,.03,0]});
    const actual=head.quaternion.clone().normalize();
    const expected=entry.rig.getObjectByName('head').quaternion.clone().normalize();
    assert.ok(actual.angleTo(expected)<1e-6,`${hz} Hz`);
  }

  // At the end of a 39-cm daybed, its top is the seated support and the
  // lower terrain in front is a separate surface for the two boots.
  actors.setPose(entry,{...subject,lowReady:true},3);
  poseSeoloLowReady(entry);
  const idleGuard=sample();
  actors.setPose(entry,{clip:'Start',phase:0,active:true,lowReady:true},3+1/60);
  poseSeoloLowReady(entry);
  equal(idleGuard,sample());
  actors.restorePose(entry);

  const bed={x:0,y:0,z:0,rotation:0,visual:{act1Model:{scale:1,solid:[1.58,.83,.39]}}};
  const seat=tavernSeatPose(bed,{x:.52,z:.30},Math.PI/2,x=>({z:x>.79?0:.39}));
  assert.ok(seat,'both boots reach the lower floor in front of the bed');
  entry.root.position.set(.52,.39,.30);
  entry.root.rotation.y=Math.PI/2;
  actors.setPose(entry,subject,4);
  setCutscenePose(entry,'resolve',0,1,true,null,seat);
  assert.ok(point(entry.rig,'pelvis').distanceTo(seat.hip)<1e-5);
  assert.ok(point(entry.rig,'foot_l').distanceTo(seat.feet[0])<1e-4);
  assert.ok(point(entry.rig,'foot_r').distanceTo(seat.feet[1])<1e-4);
  entry.root.position.copy(seat.feet[0]).lerp(seat.feet[1],.5);
  entry.root.position.y=0;
  let firstHip,lastHip;
  for(let frame=0;frame<=160;frame++){
    actors.setPose(entry,subject,4);
    tavernStandPose(entry,seat,frame/60);
    const pelvis=point(entry.rig,'pelvis');
    firstHip??=pelvis;
    lastHip=pelvis;
    for(const [i,bone] of ['foot_l','foot_r'].entries())
      assert.ok(point(entry.rig,bone).distanceTo(seat.feet[i])<.002,`rise foot ${bone} frame ${frame}`);
  }
  assert.ok(firstHip.distanceTo(seat.hip)<.002);
  assert.ok(lastHip.y-firstHip.y>.35,'pelvis rises from the daybed');
  entry.root.position.set(.52,.39,.30);
  actors.setPose(entry,subject,4);
  setCutscenePose(entry,'resolve',0,1,true,null,seat);
  const restingHand=point(entry.rig,'hand_r');
  actors.setPose(entry,subject,4);
  setCutscenePose(entry,'resolve',.78,1,true,null,seat);
  assert.ok(point(entry.rig,'hand_r').y-restingHand.y>.12,'the speaking wrist leaves the thigh');
  assert.ok(point(entry.rig,'pelvis').distanceTo(seat.hip)<1e-5,'the gesturing actor keeps seated support');
  const watch={lookAt:seat.hip.clone().add(new THREE.Vector3(2,.42,.4)),head:[.06,0,0]};
  actors.setPose(entry,subject,4);
  setCutscenePose(entry,'resolve',0,1,true,watch,seat);
  const looking=sample();
  for(let frame=0;frame<60;frame++){
    actors.setPose(entry,subject,4);
    setCutscenePose(entry,'resolve',0,1,true,watch,seat);
    equal(looking,sample());
  }
});

test('Seolo low ready follows gait without touching the feet or drawing the string',()=>{
  const rig=cloneSkeleton(gltf.scene),root=new THREE.Group();
  root.add(rig);
  const mixer=new THREE.AnimationMixer(rig),entry={rig,root,kind:'seolo',model:gltf};
  const read=names=>names.map(name=>point(rig,name));
  for(const clip of ['Idle','Start','Walk','Run','Stop01','TurnLeft','Draw','Hold','Release','Cancel','Recover','Hurt','JumpStart']){
    assert.equal(seoloCanCarryLow(clip),!['Draw','Hold','Release','Cancel','Recover','Hurt','JumpStart'].includes(clip));
    if(!seoloCanCarryLow(clip))continue;
    const action=mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations,clip)).play();
    for(const phase of [.05,.22,.48,.73,.97]){
      action.time=action.getClip().duration*phase;
      mixer.update(0);
      const names=['SeoloBowGrip','SeoloBowUp','Nock','hand_l','foot_l','foot_r','pelvis'];
      const before=read(names);
      poseSeoloLowReady(entry);
      const after=read(names);
      assert.ok(after[0].z-before[0].z>.115,`${clip} grip moves into the guard`);
      assert.ok(after[0].y<1.15,`${clip} grip stays low`);
      assert.ok(Math.abs(after[0].distanceTo(after[2])-before[0].distanceTo(before[2]))<1e-6,'string does not pull');
      assert.ok(Math.abs(after[0].distanceTo(after[3])-before[0].distanceTo(before[3]))<1e-6,'grip stays with the wrist');
      for(let i=4;i<names.length;i++)assert.ok(after[i].distanceTo(before[i])<1e-6,names[i]);
      restoreCutscenePose(entry);
      for(const [i,pos] of read(names).entries())assert.ok(pos.distanceTo(before[i])<1e-6,names[i]);
    }
    action.stop();
  }
});

test('the innkeeper follows the seated guest while retaining the sampled standing support',async()=>{
  const file=await readFile(new URL('village_woman.glb',assets));
  const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register(()=>({name:'HeadlessPoseTextures',loadTexture:()=>Promise.resolve(new THREE.Texture())}))
    .parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
  const rig=cloneSkeleton(model.scene);
  const boundHead=model.scene.getObjectByName('head').getWorldQuaternion(new THREE.Quaternion());
  const entry={root:rig,rig,model,kind:'village_woman'};
  const idle=THREE.AnimationClip.findByName(model.animations,'Idle');
  const mixer=new THREE.AnimationMixer(rig);
  mixer.clipAction(idle).play();
  mixer.update(idle.duration*.42);
  const boots=['bootL','bootR'].map(name=>point(rig,name));
  const head=rig.getObjectByName('head'),base=head.quaternion.clone();
  const guest=new THREE.Vector3(0,.93,1.30);
  setCutscenePose(entry,'point',.67,0,false,{lookAt:guest,standingLean:.08,eyeHeight:.10});
  const seen=new THREE.Vector3(0,0,1).applyQuaternion(boundHead.invert())
    .applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()));
  const ray=guest.clone().sub(point(rig,'head')).add(new THREE.Vector3(0,-.10,0)).normalize();
  assert.ok(seen.angleTo(ray)<1e-6);
  assert.ok(Math.abs(point(rig,'head').z-point(rig,'core').z)<.06);
  for(const [i,name] of ['bootL','bootR'].entries())assert.ok(boots[i].distanceTo(point(rig,name))<1e-6);
  restoreCutscenePose(entry);
  assert.ok(base.normalize().angleTo(head.quaternion.clone().normalize())<1e-6);
});

test('live aim preserves hand anatomy, contacts and restoration at direct and steep pitches',()=>{
  const rig=cloneSkeleton(gltf.scene),root=new THREE.Group();root.add(rig);
  const entry={root,rig},mixer=new THREE.AnimationMixer(rig);
  const hold=mixer.clipAction(gltf.animations.find(c=>c.name==='Hold')).play();hold.time=.25;mixer.update(0);
  const position=n=>rig.getObjectByName(n).getWorldPosition(new THREE.Vector3());
  const saved=new Map();rig.traverse(n=>{if(n.isBone)saved.set(n,n.quaternion.clone());});
  for(const degrees of [-60,-30,0,40,60,80]){
    const pitch=degrees*Math.PI/180,axis=new THREE.Vector3(0,Math.sin(pitch),Math.cos(pitch));
    const result=poseSeoloAim(entry,{axis,weight:1,pull:1,release:null,showArrow:true});
    for(const side of ['l','r']){
      const wrist=position('hand_'+side),forearm=wrist.clone().sub(position('lowerarm_'+side));
      const palm=position('middle_01_'+side).sub(wrist);
      assert(forearm.angleTo(palm)<=35.01*Math.PI/180,`${degrees} ${side} wrist`);
      for(const name of ['index','middle','ring','pinky']){
        const a=position(name+'_01_'+side),b=position(name+'_02_'+side),c=position(name+'_03_'+side);
        assert(b.clone().sub(a).angleTo(c.sub(b))<=100.01*Math.PI/180,`${degrees} ${name} ${side}`);
      }
    }
    assert(result.leftGrip.distanceTo(result.bowGrip)<.001);
    assert(result.rightGrip.distanceTo(result.nock)<.001);
    restoreSeoloAim(entry);
    for(const [bone,rotation] of saved)assert.deepEqual(bone.quaternion.toArray(),rotation.toArray(),`${bone.name} leaked`);
  }
});

const foldedGrade=[[-3,-.36],[.40,0],[.41,.157],[1.2,.19],[1.9,.25],[2.18,.09],[3.5,.45],[8,0]];
function gaitSupport(grade){
  const surfaces=grade.slice(1).map(([next,height],i)=>{
    const [start,base]=grade[i],id='grade-'+i;
    return {id,surfaceId:id,kind:'ground',material:'grass',landable:true,
      points:[-4,start,base,4,start,base,-4,next,height,4,start,base,4,next,height,-4,next,height]};
  });
  return buildWorldCollision({bounds:[-4,-3,4,8],collision:{version:1,surfaces}}).support;
}

test('a real Seolo gait transfers hip load continuously across a folded slope and two treads',()=>{
  const support=gaitSupport(foldedGrade);
  const rig=cloneSkeleton(gltf.scene),root=new THREE.Group(),motionPose=new MotionPose(rig,true);
  root.add(rig);
  const entry={root,rig,motionPose},walk=gltf.animations.find(clip=>clip.name==='Walk');
  const {locomotion}=manifest;
  let previous,lowest=0;
  for(let frame=0;frame<190;frame++){
    const time=frame/60,meters=time*1.4,y=-.3+meters;
    root.position.set(0,support(0,y,1).z,y);
    const phase=(meters/locomotion.strideM)%1;
    const subject={clip:'Walk',phase,footContact:true};
    const sample=()=>{
      motionPose.seek(walk,phase*walk.duration);
      const base=point(rig,'head').y;
      applySeoloFootContact(entry,subject,locomotion,time,support);
      return point(rig,'head').y-base;
    };
    const lift=sample();
    if(previous!==undefined)assert.ok(Math.abs(lift-previous)<.021,
      `head displaced by the support solve by ${Math.abs(lift-previous).toFixed(4)} m at frame ${frame}`);
    assert.ok(Math.abs(sample()-lift)<1e-6,'drawing the same foot contact twice preserves the pose');
    previous=lift;
    lowest=Math.min(lowest,lift);
  }
  assert.ok(lowest<-.025,'the retained stance still loads the hips');
});

for(const [name,clip,grade] of [
  ['Walk to Stop','Stop05',foldedGrade],
  ['grounded to airborne','JumpStart',[[-3,-.14],[0,.06],[.7,.5],[1.35,.15],[1.95,.46],[4,.61],[8,.85]]],
]){
  test(`Seolo keeps hip correction continuous from ${name}`,()=>{
    const support=gaitSupport(grade),rig=cloneSkeleton(gltf.scene),root=new THREE.Group();
    root.add(rig);
    const motionPose=new MotionPose(rig,true),entry={root,rig,motionPose};
    const {locomotion}=manifest,walk=gltf.animations.find(row=>row.name==='Walk');
    const sample=(subject,time,terrain)=>{
      const action=gltf.animations.find(row=>row.name===subject.clip);
      motionPose.composeBase(action,subject.phase,time,{transition:.13,loop:subject.clip==='Walk'});
      const head=point(rig,'head').y,boot=rig.getObjectByName('foot_l');
      const authoredAnkle=boot.quaternion.toArray();
      applySeoloFootContact(entry,subject,locomotion,time,terrain);
      if(!subject.footContact)assert.deepEqual(boot.quaternion.toArray(),authoredAnkle);
      return point(rig,'head').y-head;
    };
    let frame=0,prior=0;
    for(;frame<190&&prior>-.035;frame++){
      const meters=frame/60*1.4,y=-.3+meters;
      root.position.set(0,support(0,y,1).z,y);
      prior=sample({clip:'Walk',phase:(meters/locomotion.strideM)%1,footContact:true},frame/60,support);
    }
    assert.ok(prior<-.035,`expected loaded hips, got ${prior}`);
    const airborne=clip==='JumpStart',stopped={clip,phase:0,footContact:!airborne};
    const noSupport=()=>assert.fail('released boots must not query terrain');
    const terrain=airborne?noSupport:support;
    const released=sample(stopped,frame/60,terrain);
    assert.ok(Math.abs(released-prior)<.021,`head correction jumped ${Math.abs(released-prior).toFixed(4)} m`);
    assert.notEqual(released,0,'carry the hip correction into the next pose');
    if(airborne)assert.equal(entry.seoloFoot.legs.some(leg=>leg.planted),false);
    assert.ok(Math.abs(sample(stopped,frame/60,terrain)-released)<1e-6,'same display time does not consume residual lift');
    let last=released;
    for(let i=1;i<=8;i++){
      const next={clip:airborne?'JumpStart':i<5?clip:'Idle',phase:i/8,footContact:!airborne};
      const lift=sample(next,(frame+i)/60,terrain);
      assert.ok(Math.abs(lift-last)<.021,'the next pose continues the same hip correction');
      last=lift;
    }
    if(airborne)assert.equal(entry.seoloFoot.lift,0);
  });
}
