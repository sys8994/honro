import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {GLTFLoader,MeshoptDecoder,THREE} from '../characters/world-api.mjs';
import {poseSeoloAim,restoreSeoloAim,seoloAimDirection,seoloLaunchAnchor,seoloLaunchDirection} from '../src/seolo-archery.mjs';
import {loadWorldActors} from '../src/world3d-actors.mjs';
import {arrowShaftLength} from '../src/world3d-vfx-scale.mjs';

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

test('the guide origin is used as the held tip and noncombat previews can fall back to the engine origin',()=>{
  const unit={angle:40},skill={cls:'archer',branch:'drop'};
  const origin={x:3,y:5,z:6},fromGuide=seoloLaunchAnchor(undefined,unit,skill,origin);
  const engine={projectileOrigin:(actor,skillDefinition,angle)=>{
    assert.equal(actor,unit);
    assert.equal(skillDefinition,skill);
    assert.equal(angle,unit.angle);
    return {xyz:origin};
  }};
  assert.deepEqual(fromGuide.tip.toArray(),[3,6,5]);
  assert.equal(fromGuide.length,arrowShaftLength.arc);
  assert.deepEqual(seoloLaunchAnchor(engine,unit,skill),fromGuide);
  assert.equal(seoloLaunchAnchor(engine,unit,{...skill,passive:true}),null);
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
    for(const degrees of [-20,0,25,40,60,75,80]){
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

test('Seolo can hold the real launch tip at every reference elevation, including a near wall',()=>{
  const root=new THREE.Group(),rig=gltf.scene,entry={root,rig},mixer=new THREE.AnimationMixer(rig);
  root.position.set(1.8,.7,-2.1);
  root.add(rig);
  const action=mixer.clipAction(gltf.animations.find(clip=>clip.name==='Hold')).play();
  const point=name=>rig.getObjectByName(name).getWorldPosition(new THREE.Vector3());
  for(const yaw of [.12,1.2,3.3]){
    root.rotation.y=yaw;
    const bearing=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));
    for(const pitch of [-20,0,25,40,60,75,80]){
      const angle=THREE.MathUtils.degToRad(pitch);
      const axis=bearing.clone().multiplyScalar(Math.cos(angle)).setY(Math.sin(angle));
      const skill={cls:'archer',branch:pitch>=40?'drop':'distance'};
      for(const clearance of [.55,.20]){
        const tip=root.position.clone().addScaledVector(bearing,clearance).add(new THREE.Vector3(0,1.26,0));
        const launch=seoloLaunchAnchor(undefined,{},skill,{x:tip.x,y:tip.z,z:tip.y});
        for(const pull of [.02,.53,1]){
          action.time=.23;
          mixer.update(0);
          const feet=['foot_l','foot_r'].map(point);
          const pose=poseSeoloAim(entry,{axis,launch,weight:1,pull,release:null,showArrow:true});
          const label=`yaw ${yaw}, pitch ${pitch}, clearance ${clearance}, pull ${pull}`;
          assert.ok(pose.tip.distanceTo(launch.tip)<.001,'tip '+label);
          assert.ok(Math.abs(pose.tip.distanceTo(pose.tail)-launch.length)<.001,'shaft length '+label);
          assert.ok(pose.tip.clone().sub(pose.tail).angleTo(axis)<.01,'direction '+label);
          assert.ok(pose.leftGrip.distanceTo(pose.bowGrip)<.001,'grip '+label);
          assert.ok(pose.rightGrip.distanceTo(pose.nock)<.001,'string '+label);
          assert.ok(new THREE.Line3(pose.tail,pose.tip).closestPointToPoint(pose.shelf,true,new THREE.Vector3())
            .distanceTo(pose.shelf)<.002,'shelf '+label);
          assert.ok(feet[0].distanceTo(point('foot_l'))<.001&&feet[1].distanceTo(point('foot_r'))<.001,'feet '+label);
          restoreSeoloAim(entry);
        }
      }
    }
  }
  action.stop();
});

test('the authored hidden arrow stays finite during a high-arc release',()=>{
  const root=new THREE.Group(),rig=gltf.scene,entry={root,rig},mixer=new THREE.AnimationMixer(rig);
  root.add(rig);
  const clip=gltf.animations.find(clip=>clip.name==='Release'),action=mixer.clipAction(clip).play();
  const arrow=rig.getObjectByName('Arrow'),arrowMesh=rig.getObjectByName('SeoloArrow');
  const pitch=THREE.MathUtils.degToRad(80),axis=new THREE.Vector3(0,Math.sin(pitch),Math.cos(pitch));
  const launch=seoloLaunchAnchor(undefined,{}, {cls:'archer',branch:'drop'},{x:0,y:.55,z:1.26});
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

test('near-wall high arc retains the tip and keeps the braced costume above the support plane',()=>{
  const root=new THREE.Group(),rig=gltf.scene,entry={root,rig},mixer=new THREE.AnimationMixer(rig);
  root.add(rig);
  const clip=gltf.animations.find(clip=>clip.name==='Hold'),action=mixer.clipAction(clip).play();
  const pitch=THREE.MathUtils.degToRad(80),axis=new THREE.Vector3(0,Math.sin(pitch),Math.cos(pitch));
  const vertex=new THREE.Vector3();
  for(const clearance of [.20,.396]){
    action.time=clip.duration*.42;
    mixer.update(0);
    const launch=seoloLaunchAnchor(undefined,{}, {cls:'archer',branch:'drop'},{x:0,y:clearance,z:1.26});
    const pose=poseSeoloAim(entry,{axis,launch,weight:1,pull:1,release:null,showArrow:true});
    assert.ok(pose.tip.distanceTo(launch.tip)<.001);
    root.updateMatrixWorld(true);
    let lowest=Infinity;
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

test('Draw, Hold and Release blend the high-arc brace without applying crouch twice',async t=>{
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
  const launch=seoloLaunchAnchor(undefined,{}, {cls:'archer',branch:'drop'},{x:0,y:.55,z:1.26});
  const sample=(clip,phase,seconds)=>{
    actors.setPose(entry,{clip,phase,active:true},seconds,true);
    const releasing=clip==='Release';
    const posed=poseSeoloAim(entry,{axis,launch,pull:1,weight:1,release:releasing?phase:null,showArrow:!releasing});
    if(!releasing)assert.ok(posed.tip.distanceTo(launch.tip)<.001);
    return pelvis.getWorldPosition(new THREE.Vector3()).y;
  };
  const draw=sample('Draw',.98,30);
  assert.ok(Math.abs(sample('Hold',.01,30+1/60)-draw)<.015);
  const hold=sample('Hold',.55,30+.25);
  assert.ok(Math.abs(sample('Release',.03,30+.25+1/60)-hold)<.015);
});
