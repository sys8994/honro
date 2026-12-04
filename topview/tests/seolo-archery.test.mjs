import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {GLTFLoader,MeshoptDecoder,THREE} from '../characters/world-api.mjs';
import {poseSeoloAim,restoreSeoloAim,seoloAimDirection,seoloLaunchDirection} from '../src/seolo-archery.mjs';

const assets=new URL('../assets/characters3d/',import.meta.url);
const manifest=JSON.parse(await readFile(new URL('manifest.json',assets),'utf8')).seolo;
const bytes=await readFile(new URL('seolo.glb',assets));
const source=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(source,'');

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
