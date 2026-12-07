/** Update the shipped actor contract with an authored gait receipt from Blender. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {GLTFLoader,MeshoptDecoder,THREE} from '../../topview/characters/world-api.mjs';

const [actor,receipt]=process.argv.slice(2);
assert(receipt&&['seolo','damheo','hwigyeom','sodan'].includes(actor),
  'Usage: node tools/character-pipeline/sample_hero_finish.mjs ACTOR GAIT.json');
const root=new URL('../../',import.meta.url);
const assetPath=`topview/assets/characters3d/${actor}.glb`;
const sourcePath=`art/characters3d/${actor}/${actor}.blend`;
const file=new URL('topview/assets/characters3d/manifest.json',root);
const [bytes,source,previous,gaitText]=await Promise.all([
  readFile(new URL(assetPath,root)),readFile(new URL(sourcePath,root)),readFile(file,'utf8'),readFile(receipt,'utf8'),
]);
const hash=data=>createHash('sha256').update(data).digest('hex');
const manifest=JSON.parse(previous),{staffPalm,staffRunPalm=staffPalm,...gait}=JSON.parse(gaitText);
const entry=manifest[actor],document=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .register(()=>({name:'HeadlessPoseTextures',loadTexture:()=>Promise.resolve(new THREE.Texture())}));
const {scene,animations}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const clips=Object.fromEntries(animations.map(clip=>[clip.name,clip.duration]));
const mixer=new THREE.AnimationMixer(scene);
const feet=entry.locomotion.feet;
const poses={};
const vector=new THREE.Vector3();
assert.equal(document.skins.length,1);
for(const [name,stride] of [['Walk',gait.strideM],['Run',gait.run.strideM]]){
  const clip=animations.find(row=>row.name===name),idle=animations.find(row=>row.name==='Idle');
  assert(clip&&idle);
  const idleAction=mixer.clipAction(idle).play();
  mixer.update(0);scene.updateMatrixWorld(true);
  const feetAtRest=Object.fromEntries(['l','r'].map(side=>[side,scene.getObjectByName('foot_'+side).getWorldQuaternion(new THREE.Quaternion())]));
  idleAction.stop();

  const action=mixer.clipAction(clip).play();
  poses[name]={};
  for(const side of ['l','r']){
    const foot=scene.getObjectByName('foot_'+side);
    const [from,to,heelEnd,toeStart]=gait.contacts[name][side][0];
    const heel=new THREE.Vector3().fromArray(feet[side].heel);
    const toe=new THREE.Vector3().fromArray(feet[side].toe);
    const mid=heel.clone().lerp(toe,.5);
    const samples=[];
    for(let i=0;i<=14;i++){
      const phase=from+(to-from)*(.12+.76*i/14);
      action.time=clip.duration*(phase%1);
      mixer.update(0);scene.updateMatrixWorld(true);
      const pivot=vector.copy(heel).lerp(toe,THREE.MathUtils.smoothstep(phase,heelEnd,toeStart));
      const rest=pivot.clone().sub(mid).applyQuaternion(feetAtRest[side]);
      const world=foot.localToWorld(pivot);
      samples.push({phase,back:world.z-rest.z,x:world.x-rest.x,y:world.y});
    }
    const a=samples[0],b=samples.at(-1);
    const observed=(a.back-b.back)/(b.phase-a.phase);
    const planted=samples.map(s=>s.back+stride*s.phase);
    const residual=Math.max(...planted)-Math.min(...planted);
    assert(Math.abs(observed-stride)<.24,`${actor} ${name} ${side}: ${observed.toFixed(3)} m vs ${stride} m`);
    poses[name][side]={strideM:+observed.toFixed(3),plantedDriftM:+residual.toFixed(3)};
  }
  action.stop();
}
for(const stop of [...gait.stops,...gait.run.stops])assert(clips[stop.clip],stop.clip);
const grip={};
if(staffPalm){
  const hand=scene.getObjectByName('hand_l'),staff=scene.getObjectByName('StaffGrip');
  for(const name of ['Idle','Walk','Run']){
    const palm=new THREE.Vector3().fromArray(name==='Run'?staffRunPalm:staffPalm);
    const action=mixer.clipAction(animations.find(clip=>clip.name===name)).play();
    let maximum=0;
    for(let frame=0;frame<100;frame++){
      action.time=action.getClip().duration*frame/100;
      mixer.update(0);scene.updateMatrixWorld(true);
      const error=staff.getWorldPosition(vector).distanceTo(hand.localToWorld(palm.clone()));
      maximum=Math.max(maximum,error);
    }
    action.stop();
    assert(maximum<.020,`${actor} ${name}: staff grip drifts ${maximum.toFixed(3)} m`);
    grip[name]=+maximum.toFixed(4);
  }
}
const {contacts:oldContacts,...oldGait}=entry.locomotion;
entry.locomotion={...oldGait,...gait,contacts:{...oldContacts,...gait.contacts}};
entry.clips=clips;
entry.triangles=document.meshes.flatMap(mesh=>mesh.primitives)
  .reduce((total,primitive)=>total+document.accessors[primitive.indices].count/3,0);
entry.sha256=hash(source);
entry.glbSha256=hash(bytes);
entry.geometry.asset=assetPath;
await writeFile(file,JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({actor,triangles:entry.triangles,clips:animations.length,bytes:bytes.length,support:poses,
  ...(staffPalm?{staffGripDriftM:grip}:{})},null,2));
