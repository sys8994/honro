/** Generate release markers and the shipped clip/skin contract from a caster GLB. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {GLTFLoader,MeshoptDecoder,THREE} from '../../topview/characters/world-api.mjs';

const id=process.argv[2];
const card=new URL(`../../art/characters3d/${id}/character.json`,import.meta.url);
const {casting}=JSON.parse(await readFile(card,'utf8'));
const root=new URL('../../',import.meta.url);
const assetPath=`topview/assets/characters3d/${id}.glb`;
const sourcePath=`art/characters3d/${id}/${id}.blend`;
const manifestFile=new URL('topview/assets/characters3d/manifest.json',root);
const [bytes,blend,manifestText]=await Promise.all([
  readFile(new URL(assetPath,root)),readFile(new URL(sourcePath,root)),readFile(manifestFile,'utf8'),
]);
const hash=buffer=>createHash('sha256').update(buffer).digest('hex');
const decoded=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
const data=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
const {scene,animations}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data,'');
const clips=new Map(animations.map(clip=>[clip.name,clip]));
const mixer=new THREE.AnimationMixer(scene);
const vector=new THREE.Vector3();
const round=value=>Number(value.toFixed(6));
const coordinates=vec=>vec.toArray().map(round);
const bone=name=>{
  const object=scene.getObjectByName(name);
  assert(object,`Missing ${id} socket ${name}`);
  return object;
};
const point=name=>bone(name).getWorldPosition(new THREE.Vector3());
const sample=(name,phase,read)=>{
  const clip=clips.get(name);
  assert(clip,`Missing ${id} clip ${name}`);
  const action=mixer.clipAction(clip).reset().setLoop(THREE.LoopOnce,1).play();
  action.time=clip.duration*Math.min(phase,.999999);
  mixer.update(0);
  scene.updateMatrixWorld(true);
  const result=read();
  action.stop();
  return result;
};
const casts=Object.fromEntries(Object.entries(casting.releases).map(([clip,{phase,socket}])=>{
  const origin=sample(clip,phase,()=>coordinates(point(socket)));
  const trace=Array.from({length:5},(_,i)=>sample(clip,Math.max(0,phase-.16)+.08*i,
    ()=>coordinates(point(socket))));
  assert(origin.every(Number.isFinite)&&origin[2]>.05,`Bad ${id}/${clip} release marker`);
  const release=new THREE.Vector3(...origin);
  assert(trace.some(sample=>release.distanceTo(new THREE.Vector3(...sample))>.025),
    `Release joint is static in ${id}/${clip}`);
  return [clip,{clip,phase,socket,origin,trace}];
}));
const names=casting.sockets;
const stowed=sample('Idle',0,()=>Object.fromEntries(
  Object.entries(names).map(([key,socket])=>[key,coordinates(point(socket))]),
));
const feet=sample('Idle',0,()=>Object.fromEntries(['l','r'].map(side=>{
  const foot=bone(`foot_${side}`);
  const vertices=[];
  scene.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const index=mesh.skeleton.bones.indexOf(foot);
    const {skinIndex,skinWeight,position}=mesh.geometry.attributes;
    for(let i=0;i<position.count;i++){
      if(skinIndex.getX(i)===index&&skinWeight.getX(i)>.65){
        mesh.getVertexPosition(i,vector);
        vertices.push(mesh.localToWorld(vector.clone()));
      }
    }
  });
  assert(vertices.length,`No skinned sole for ${id} ${side}`);
  const floor=Math.min(...vertices.map(value=>value.y));
  const sole=vertices.filter(value=>value.y<floor+.014).sort((a,b)=>a.z-b.z);
  const count=Math.max(1,Math.floor(sole.length*.22));
  const marker=section=>coordinates(foot.worldToLocal(section.reduce((sum,v)=>sum.add(v),new THREE.Vector3())
    .multiplyScalar(1/section.length)));
  return [side,{heel:marker(sole.slice(0,count)),toe:marker(sole.slice(-count))}];
})));
const stride=casting.locomotion.strideM;
const join=casting.locomotion.join;
const startAt=sample('Idle',0,()=>point('foot_r').z);
const startEnd=sample('Walk',join,()=>point('foot_r').z);
const travelM=round(startAt-startEnd);
assert(travelM>.04,`Invalid stride acquisition for ${id}: ${travelM}`);
const contacts={Idle:{l:[[0,1,0,1]],r:[[0,1,0,1]]},
  Walk:{l:[[0,.56,.115,.30]],r:[[.50,1.06,.615,.80]]},
  Start:{l:[[0,.04,0,.04],[.82,1,.85,1]],r:[[0,.74,0,.74]]},
  LandSoft:{l:[[.16,1,.23,1]],r:[[.16,1,.23,1]]},
  LandHard:{l:[[.16,1,.23,1]],r:[[.16,1,.23,1]]}};
const stops=Array.from({length:12},(_,i)=>({
  clip:`Stop${String(i).padStart(2,'0')}`,walkPhase:Math.round(i*32/12)/32,
}));
const glbSha256=hash(bytes);
const manifest=JSON.parse(manifestText);
const {geometry,locomotion:existingGait}=manifest[id];
const retainedGait=process.argv.includes('--keep-gait');
if(retainedGait)assert(existingGait.run,'Missing the retained run gait receipt');
const triangles=decoded.meshes.flatMap(mesh=>mesh.primitives)
  .reduce((total,primitive)=>total+decoded.accessors[primitive.indices].count/3,0);
assert.equal(decoded.skins.length,1,'Release must share a single skin');
const optionalStaff=names.staffFoot?{staffContacts:{Idle:[[0,1]],Walk:[[0,.49],[.94,1]]}}:{};
manifest[id]={
  source:sourcePath,model:sourcePath,glb:assetPath,sha256:hash(blend),glbSha256,triangles,
  clips:Object.fromEntries(animations.map(clip=>[clip.name,clip.duration])),
  caster:{version:1},
  locomotion:retainedGait?existingGait:{version:1,strideM:stride,start:{travelM,walkPhase:join},stops,feet,contacts,
    turn:{left:'TurnLeft',right:'TurnRight'}},
  geometry:{...geometry,asset:assetPath,sockets:{source:assetPath,sha256:glbSha256,
    axes:'glTF +Y up, +Z forward; metres from actor foot',names,stowed,casts,...optionalStaff}},
};
await writeFile(manifestFile,JSON.stringify(manifest,null,2)+'\n');
console.log(`${id}: ${triangles} triangles, ${animations.length} clips, ${bytes.length} bytes, ${glbSha256}`);
