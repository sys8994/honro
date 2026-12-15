import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {actorKind} from '../src/body.mjs';
import {MotionPose} from '../src/motion-pose.mjs';
import {ActorMotion,kindOf,visualHeading} from '../src/character-motion.mjs';
import {actorBaseScale,actorGeometry,actorIdentity,actorVisualScale,chooseDeathPose,corpseHeading,downedActorShape,ordinaryAirborneActor} from '../src/actor-geometry.mjs';
import {actorGeometryMetadata} from '../src/actor-geometry-data.mjs';
import {actorPhysicalProfile} from '../src/hpx-parameters.mjs';
import {CTE_ACTORS} from '../src/cte/editor-actors.mjs';
import {buildActorGeometry} from '../tools/build-actor-geometry.mjs';
import {LodgedProjectiles} from '../src/world3d-vfx-lodged.mjs';
import {THREE,GLTFLoader,MeshoptDecoder,cloneSkeleton} from '../characters/world-api.mjs';

test('four enemy professions retain their asset, geometry and physics through allegiance changes',()=>{
  for(const [cls,type] of [['archer','crow'],['mage','ghost'],['knight','possessed'],['occultist','shade']]){
    const unit={id:'foe-'+cls,name:'설오',side:1,cls,honroType:type,h:80,r:22,tvHeading:{x:1,y:0}};
    const before={model:actorKind(unit),motion:kindOf(unit),geometry:actorGeometry(unit),
      profile:actorPhysicalProfile(unit,{flying:type==='crow'})};
    unit.side=0;unit.enthrall={owner:'p-occultist'};
    assert.equal(actorKind(unit),before.model,cls);
    assert.equal(kindOf(unit),before.motion,cls);
    assert.deepEqual(actorGeometry(unit),before.geometry,cls);
    assert.deepEqual(actorPhysicalProfile(unit,{flying:type==='crow'}),before.profile,cls);
    unit.side=1;delete unit.enthrall;
    assert.equal(kindOf(unit),before.model);
    assert.equal(actorIdentity(unit).hero,false);
  }
});

test('authored actors and editor aliases resolve without allegiance-based hero guesses',async()=>{
  await buildActorGeometry({check:true});
  for(const actor of Object.values(CTE_ACTORS)){
    const unit={id:'editor-'+actor.id,tvCteActorModel:actor.model};
    const identity=actorIdentity(unit);
    assert.ok(identity.geometry.root,actor.id);
    assert.ok(identity.geometry.sockets.source,actor.id);
    assert.equal(actorGeometryMetadata[identity.model],identity.geometry);
  }
  for(const [stage,model] of [[2,'funeral_bier'],[4,'refuge_gate'],[6,'field_stretcher']]){
    assert.equal(actorIdentity({id:'objective'},stage).model,model);
  }
  assert.equal(actorIdentity({id:'boss'},8).model,'empty_bier');
  assert.equal(actorIdentity({id:'boss'},10).model,'sodan');
  assert.equal(actorIdentity({id:'p-archer',side:1,cls:'mage'}).model,'seolo');
  assert.equal(actorIdentity({id:'p0',side:0,cls:'archer'}).model,'seolo');
  assert.equal(actorIdentity({id:'custom',side:1,partyKind:'hwigyeom'}).model,'hwigyeom');
  assert.equal(actorIdentity({id:'custom',side:0,cls:'archer',role:'bow'}).model,'possessed');
  assert.throws(()=>actorIdentity({id:'missing',honroType:'unregistered-kind'}),/Missing HPX actor profile/);
});

test('ordinary flight mass and linear visual scale are independent, including enthralled and dead actors',()=>{
  const masses={bat:20,crow:30,lantern:40,resonance:55,echo:28,bellCluster:105,monkVessel:75,dokkaebibul:40};
  for(const [type,baseMass] of Object.entries(masses)){
    const unit={id:'foe-'+type,side:1,honroType:type,h:80,r:22};
    assert.equal(ordinaryAirborneActor(unit),true,type);
    assert.equal(actorVisualScale(unit),.8,type);
    assert.equal(actorPhysicalProfile(unit,{flying:true}).mass,baseMass*1.3,type);
    unit.side=0;unit.enthrall={owner:'p-occultist'};unit.dead=true;
    assert.equal(actorVisualScale(unit),.8,type);
    assert.equal(actorPhysicalProfile(unit,{flying:false}).mass,baseMass*1.3,type);
    unit.boss=1;
    assert.equal(actorVisualScale(unit),1,type);
    assert.equal(actorPhysicalProfile(unit,{flying:false}).mass,baseMass,type);
  }
  const giant={id:'giant-crow',honroType:'crow',honroMonsterVariant:'giant',h:120};
  assert.equal(actorBaseScale(giant),1.5);
  assert.ok(Math.abs(actorVisualScale(giant)-1.2)<1e-12);
  assert.equal(actorPhysicalProfile(giant,{flying:true}).mass,30*1.3*1.5**2.2);
  const summon={id:'summon',summoned:true,summonKind:'lantern'};
  assert.equal(actorVisualScale(summon),1);
  assert.equal(actorPhysicalProfile(summon,{flying:true}).mass,35);
});

test('death direction is deterministic and every presentation heading reads the saved pose',()=>{
  const unit={id:'foe',dead:true,tvHeading:{x:1,y:0},hpx:{}};
  for(const vector of [{x:1,y:0},{x:0,y:1},{x:0,y:-1}]){
    const pose=chooseDeathPose(unit,{x:0,y:0},{vector},'session');
    unit.hpx.deathPose=pose;
    assert.equal(pose.fall.x,vector.x);
    assert.equal(pose.fall.y,vector.y);
    assert.deepEqual(corpseHeading(unit),pose.heading);
    assert.deepEqual(visualHeading(unit,null,null,-1),pose.heading);
    assert.deepEqual(JSON.parse(JSON.stringify(unit)).hpx.deathPose,pose);
  }
  const poses=new Set();
  for(let i=0;i<24;i++){
    const body={...unit,id:'foe-'+i};
    const pose=chooseDeathPose(body,{x:0,y:0},null,'session');
    assert.deepEqual(chooseDeathPose(body,{x:0,y:0},null,'session'),pose);
    poses.add(pose.variant);
  }
  assert.deepEqual([...poses].sort(),['back','left','right']);
});

test('a new corpse turns once from its live heading and both proxy and display use the saved current angle',()=>{
  for(const [model,airborne] of [['possessed',false],['hound',false],['crow',true]]){
    const unit={id:model,dead:true,tvCteActorModel:model,tvHeading:{x:0,y:1},hpx:{}};
    const choice=chooseDeathPose(unit,{x:0,y:0},{x:1,y:0},'stage-01');
    unit.hpx.deathPose={...choice,at:2,onGround:!airborne,...(airborne?{landedAt:3}:{})};
    unit.hpx.motion={death:{at:2,onGround:!airborne},...(airborne?{land:{at:3}}:{})};
    const resumed=JSON.parse(JSON.stringify(unit)),starts=airborne?3:2;
    assert.deepEqual(corpseHeading(unit,2),unit.tvHeading);
    const middle=corpseHeading(unit,starts+.17);
    assert.notDeepEqual(middle,choice.heading);
    assert.deepEqual(visualHeading(resumed,null,null,-1,starts+.17),middle);
    const shape=downedActorShape(resumed,{x:0,y:0,z:0},1,1,starts+.17);
    const [x,y]=actorGeometry(unit).downed.parts[0];
    assert.ok(Math.abs(shape.parts[0].x-(x*middle.y+y*middle.x))<1e-8);
    assert.ok(Math.abs(shape.parts[0].y-(-x*middle.x+y*middle.y))<1e-8);
    assert.deepEqual(corpseHeading(resumed,starts+.40),choice.heading);
    resumed.hpx.motion.land={at:5};
    assert.deepEqual(corpseHeading(resumed,5),choice.heading,'a later landing does not restart the turn');
  }
});

test('sampled Death geometry maps each asset down axis to physical fall and keeps its proxy above the sole',async()=>{
  for(const [model,metadata] of Object.entries(actorGeometryMetadata)){
    if(!metadata.downed)continue;
    const bytes=await readFile(new URL('../../'+metadata.asset,import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),metadata.downed.source.sha256,model);
    const unit={id:'posed-'+model,tvCteActorModel:model,dead:true,hpx:{},tvHeading:{x:1,y:0}};
    unit.hpx.deathPose=chooseDeathPose(unit,{x:0,y:1},null,'session');
    const heading=corpseHeading(unit),[x,y]=metadata.downAxis;
    assert.ok(Math.abs(x*heading.y+y*heading.x)<2e-6,model+' fall X');
    assert.ok(Math.abs(-x*heading.x+y*heading.y-1)<2e-6,model+' fall Y');
    const shape=downedActorShape(unit,{x:3,y:4,z:2});
    assert.ok(shape.parts.every(part=>part.low-part.radius>=2-1e-6),model+' solid-side floor');
  }
});

test('a real crow rig retains its paper surface after death, rotation, scale and Continue',async()=>{
  const bytes=await readFile(new URL('../assets/characters3d/crow.glb',import.meta.url));
  const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
  const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer,'');
  function entry(){
    const rig=cloneSkeleton(model.scene),root=new THREE.Group();
    root.add(rig);root.scale.setScalar(.8);
    const meshes=[];
    rig.traverse(part=>{if(part.isMesh)meshes.push({part,material:part.material});});
    return {kind:'crow',root,rig,meshes,mixer:new THREE.AnimationMixer(rig)};
  }
  function sample(actor,phase,yaw){
    const clip=model.animations.find(c=>c.name==='Death');
    const action=actor.mixer.clipAction(clip).reset().play();
    action.time=phase*clip.duration;
    actor.mixer.update(0);
    actor.root.rotation.y=yaw;
    actor.root.position.set(2,.4,3);
    actor.root.updateWorldMatrix(true,true);
  }
  const actor=entry();sample(actor,0,0);
  const attachment={kind:'charm',id:7,owner:'p-occultist',target:'crow',round:1,
    normal:{x:0,y:1,z:0},localNormal:{x:0,y:1,z:0},anchorPoint:{x:0,y:0,z:.5}};
  const receipt={attachment,xyz:{x:2,y:3,z:.9}};
  const lodged=new LodgedProjectiles();lodged.add(receipt,true);
  const row=lodged.rows.get(7);lodged.bind(row,actor);
  assert.ok(attachment.presentation?.bone,'the shipped rig must supply a stable skin anchor');
  sample(actor,.999,Math.PI/2);
  const expected=new THREE.Matrix4().copy(row.anchor.matrixWorld).multiply(row.local);
  const resumedActor=entry();sample(resumedActor,.999,Math.PI/2);
  const resumed=new LodgedProjectiles();resumed.add(JSON.parse(JSON.stringify(receipt)),true);
  const resumedRow=resumed.rows.get(7);resumed.bind(resumedRow,resumedActor);
  const actual=new THREE.Matrix4().copy(resumedRow.anchor.matrixWorld).multiply(resumedRow.local);
  assert.ok(actual.elements.every((value,i)=>Math.abs(value-expected.elements[i])<1e-10));
  const lateReceipt=JSON.parse(JSON.stringify(receipt));
  delete lateReceipt.attachment.presentation;
  lateReceipt.attachment.id=8;
  lateReceipt.attachment.anchorPoint.z=2;
  const late=new LodgedProjectiles();late.add(lateReceipt,true);
  const lateRow=late.rows.get(8);late.bind(lateRow,resumedActor);
  const surface=new THREE.Vector3().setFromMatrixPosition(
    new THREE.Matrix4().copy(lateRow.anchor.matrixWorld).multiply(lateRow.local));
  assert.ok(new THREE.Box3().setFromObject(resumedActor.root,true).expandByScalar(.01).containsPoint(surface),
    'first visibility after death must project the saved contact onto the current real skin');
});

test('death presentation uses HPX receipts when an actor first becomes visible after landing',()=>{
  const manifest={ghost:{clips:{Idle:1,Death:1},strideM:.7}};
  const projection={forward:(x,y)=>({x,y})};
  const unit={id:'ghost',dead:true,h:80,r:22,tvHeading:{x:1,y:0}};
  const hpx={time:4,ground:{},velocity:{x:0,y:0,z:0},gait:0,airborne:false,
    death:{at:1,onGround:false},land:{at:3.5,energy:1},sleep:true};
  const sampled=[];
  for(const fps of [15,30,60]){
    const motion=new ActorMotion(manifest);
    let result;
    for(let i=0;i<=fps/2;i++){
      hpx.time=4+i/fps;
      result=motion.creature(unit,'ghost',projection,hpx.time,'other',null,{hpx,yaw:0});
    }
    sampled.push(result.phase);
  }
  assert.deepEqual(sampled,[1,1,1]);
  const late=new ActorMotion(manifest);
  hpx.time=4;
  const result=late.creature(unit,'ghost',projection,4,'other',null,{hpx,yaw:0});
  assert.equal(result.clip,'Death');
  assert.equal(result.phase,.77);
});


test('authored Draw reaches the bow and clears the sheath without a wrist flip',async()=>{
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register(()=>({name:'TestDrawTextures',loadTexture:()=>Promise.resolve(new THREE.Texture())}));
  for(const [id,start,end,joint,maxTurn,maxTravel] of [
    ['seolo',1,9,'lowerarm_l',38,.15],
    ['hwigyeom',15,20,'hand_r',46,.23],
  ]){
    const bytes=await readFile(new URL(`../assets/characters3d/${id}.glb`,import.meta.url));
    const {scene,animations}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
    const sampler=new MotionPose(scene,true),clip=animations.find(row=>row.name==='Draw');
    const checked=scene.getObjectByName(joint),wrist=scene.getObjectByName('hand_r');
    const before=new THREE.Quaternion(),position=new THREE.Vector3(),current=new THREE.Vector3();
    for(let frame=start;frame<=end;frame++){
      sampler.seek(clip,frame/24);
      assert.ok(Math.abs(checked.quaternion.lengthSq()-1)<.001,`${id} ${joint} frame ${frame}`);
      wrist.getWorldPosition(current);
      if(frame>start){
        assert.ok(THREE.MathUtils.radToDeg(before.angleTo(checked.quaternion.clone().normalize()))<maxTurn,
          `${id} ${joint} frame ${frame} turns through the other side of the joint`);
        assert.ok(position.distanceTo(current)<maxTravel,`${id} wrist lurch at Draw frame ${frame}`);
      }
      before.copy(checked.quaternion).normalize();
      position.copy(current);
    }
  }
});

test('light monsters follow actual flight, links, interruption and HPX receipts',async()=>{
  const {manifest}=await import('../../tools/motion-audit/clips.mjs');
  const m=new ActorMotion(manifest),projection={forward:(x,y)=>({x,y})};
  const u={id:'mob',honroType:'mourner',x:0,y:0,h:65,hpx:{},side:1};
  const scene={lastEngine:{unit:()=>u,b:{hpxClock:{time:2},honroStage:5}}};
  function event(data,entry){
    m.recordMotion(scene,{id:u.id,type:'monsterPattern',...data},5);
    return m.signalledMotion(m.motions.get(scene),u,manifest[kindOf(u)].clips,5.7,entry,2.09);
  }
  const launch={type:'topviewActorLaunch',projectile:{vx:3,vy:-2}};
  const wail=event({...launch,skill:'HMO01'});
  assert.equal(wail.name,'Wail');
  assert.deepEqual(wail.heading,{x:3,y:-2});
  assert.ok(Math.abs(wail.phase-.09/manifest.mourner.clips.Wail)<1e-6);
  assert.equal(event({phase:'link'}).name,'Wail');
  assert.equal(event({...launch,skill:'HMO02'}).name,'Attack');
  Object.assign(u,{honroType:'beast',honroVariant:'hound',honroMonsterSpecies:'muyeo'});
  assert.equal(kindOf(u),'medium');
  assert.equal(event({phase:'link'}).name,'Attack');
  const interrupted=event({phase:'recover'},{clip:'Prepare',phase:.6});
  assert.equal(interrupted.name,'Prepare');
  assert.ok(Math.abs(interrupted.phase-.4)<1e-6);
  assert.equal(m.signalledMotion(m.motions.get(scene),u,manifest.medium.clips,6,null,2.4),null);
  Object.assign(u,{honroType:'human',honroVariant:'human',honroMonsterSpecies:undefined,aiAim:{age:.225}});
  assert.equal(kindOf(u),'possessed');
  const hpx={time:2,ground:{},locomoting:false};
  const sample=signal=>m.creature(u,'possessed',projection,2,null,signal,{hpx,time:2});
  assert.equal(sample().clip,'Prepare');
  assert.equal(sample().phase,.5);
  delete u.aiAim;
  u.honroMonsterVariant='giant';
  hpx.locomoting=true;
  hpx.gait=manifest.possessed.strideM*actorVisualScale(u)*.25;
  assert.equal(sample().clip,'Walk');
  assert.ok(Math.abs(sample().phase-.25)<1e-6);
  hpx.locomoting=false;
  const attack=event({...launch,skill:'LA01'});
  assert.equal(sample(attack).clip,'Attack');
  hpx.impulse={at:1.98,sequence:2,before:{x:0,y:0,z:0},after:{x:2,y:1,z:0}};
  assert.equal(sample(attack).clip,'Hurt');
  u.dead=true;
  assert.equal(sample(attack).clip,'Death');
});

test('an old monster attachment reprojects once from the saved surface on a new bind',async()=>{
  const {loadActor}=await import('../../tools/motion-audit/clips.mjs');
  const {scene:rig}=await loadActor('possessed'),root=new THREE.Group();
  root.add(rig);
  const entry={kind:'possessed',bindVersion:'light1',root,rig,
    meshes:[{part:rig.getObjectByProperty('isSkinnedMesh',true)}]};
  const saved={kind:'charm',id:8,target:'mob',anchorPoint:{x:0,y:0,z:1},
    normal:{x:0,y:1,z:0},localNormal:{x:0,y:1,z:0},presentation:{
      model:entry.kind,bone:'head',local:new THREE.Matrix4().makeTranslation(99,0,0).toArray()}};
  function bind(attachment){
    const store=new LodgedProjectiles();
    store.add({attachment,xyz:{x:0,y:0,z:1}},true);
    const row=store.rows.get(8);
    store.bind(row,entry);
    return row;
  }
  const first=bind(saved);
  assert.equal(saved.presentation.bindVersion,entry.bindVersion);
  assert.ok(Math.abs(first.local.elements[12])<1);
  assert.deepEqual(saved.anchorPoint,{x:0,y:0,z:1});
  const resumed=JSON.parse(JSON.stringify(saved));
  rig.getObjectByName('hips').position.x+=.5;
  assert.deepEqual(bind(resumed).local.elements,first.local.elements);
});
