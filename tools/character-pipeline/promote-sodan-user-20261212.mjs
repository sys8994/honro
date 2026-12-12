import {keepShippedMotion} from './sodan-shipped-motion.mjs';
// 2026-12-12 approved coefficient update and repaired head surface.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {THREE} from '../../topview/characters/world-api.mjs';
import {parseModel,readGlb,sha256} from './face-lite-glb.mjs';
import {bakeF03Glb} from '../../topview/face-editor/sodan-f03.mjs';
import {SODAN_USER_PRESET} from '../../topview/face-editor/sodan-user-preset.mjs';

const root=new URL('../../',import.meta.url);
const source='art/characters3d/sodan/f03-r6/user-face-20261212.json';
const model='topview/face-editor/candidates/sodan-user-finish-20261212.glb';
const asset='topview/assets/characters3d/sodan.glb';
const manifestPath='topview/assets/characters3d/manifest.json';
const read=path=>readFile(new URL(path,root));
const write=(path,data)=>writeFile(new URL(path,root),data);
const catalog=JSON.parse(await read('topview/face-editor/candidates.json')).sodan;
const [presetBytes,base,oldBytes,manifestBytes]=await Promise.all([read(source),read(model),Promise.resolve(execFileSync('git',['show','12f5b27f54f8786620e48e591a241f051cb7b292:'+asset],{cwd:root,maxBuffer:32*1024*1024})),read(manifestPath)]);
assert.deepEqual(JSON.parse(presetBytes).parameters,SODAN_USER_PRESET);
assert.equal(sha256(base),catalog.finishSha256);
const approved=Buffer.from(bakeF03Glb(base,SODAN_USER_PRESET)),expected=sha256(approved);
const final=keepShippedMotion(approved,oldBytes),shippingHash=sha256(final);
const manifest=JSON.parse(manifestBytes),old=manifest.sodan;
assert.equal(sha256(oldBytes),'090bca3c0f55d61bf0049366f7279974299f64af2432d72377f7103b4546e4b1');
assert([sha256(oldBytes),shippingHash,'a483e40eee48c0afc2c77b59974285a6d1aba479f0e4d1e676fbea4a57e75c38'].includes(old.glbSha256),'Unexpected competing Sodan asset');
const [previous,next]=await Promise.all([parseModel(oldBytes),parseModel(final)]);
const clipMap=m=>new Map(m.animations.map(c=>[c.name,c]));
const oldClips=clipMap(previous),newClips=clipMap(next);
assert.deepEqual([...oldClips.keys()].sort(),[...newClips.keys()].sort(),'52 original clip names');
const doc=readGlb(final).document,oldDoc=readGlb(oldBytes).document;
const jointNames=d=>d.skins[0].joints.map(i=>d.nodes[i].name).sort();
assert.deepEqual(jointNames(doc),jointNames(oldDoc),'shipped joint names');
const coord=v=>v.toArray().map(x=>Number(x.toFixed(6)));
function sampler(gltf){
 const mixer=new THREE.AnimationMixer(gltf.scene),clips=clipMap(gltf);
 const point=name=>{const n=gltf.scene.getObjectByName(name);assert(n,'Missing rig node '+name);return n.getWorldPosition(new THREE.Vector3());};
 function sample(name,phase,read){
  const clip=clips.get(name),action=mixer.clipAction(clip).reset().setLoop(THREE.LoopOnce,1).play();
  action.time=clip.duration*Math.min(phase,.999999);mixer.update(0);gltf.scene.updateMatrixWorld(true);
  const result=read();action.stop();return result;
 }
 return {sample,point};
}
const s=sampler(next),p=sampler(previous),names=old.geometry.sockets.names;
const casts=Object.fromEntries(Object.entries(old.geometry.sockets.casts).map(([key,c])=>{
 const origin=s.sample(c.clip,c.phase,()=>coord(s.point(c.socket)));
 const trace=Array.from({length:5},(_,i)=>s.sample(c.clip,Math.max(0,c.phase-.16)+.08*i,()=>coord(s.point(c.socket))));
 assert(origin.every(Number.isFinite)&&origin[2]>.05,'Invalid caster origin '+key);
 assert(trace.some(v=>new THREE.Vector3(...v).distanceTo(new THREE.Vector3(...origin))>.025),'Static caster '+key);
 return [key,{...c,origin,trace}];
}));
const stowed=s.sample('Idle',0,()=>Object.fromEntries(Object.entries(names).map(([key,name])=>[key,coord(s.point(name))])));
const feet=s.sample('Idle',0,()=>Object.fromEntries(['l','r'].map(side=>{
 const foot=next.scene.getObjectByName('foot_'+side),vertices=[];
 assert(foot);
 next.scene.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const i=mesh.skeleton.bones.indexOf(foot),a=mesh.geometry.attributes;
  if(i<0)return;
  for(let j=0;j<a.position.count;j++)if(a.skinIndex.getX(j)===i&&a.skinWeight.getX(j)>.65)vertices.push(mesh.localToWorld(mesh.getVertexPosition(j,new THREE.Vector3())));
 });
 assert(vertices.length,'No sole '+side);
 const floor=Math.min(...vertices.map(v=>v.y)),sole=vertices.filter(v=>v.y<floor+.014).sort((a,b)=>a.z-b.z),count=Math.max(1,Math.floor(sole.length*.22));
 const marker=section=>coord(foot.worldToLocal(section.reduce((sum,v)=>sum.add(v),new THREE.Vector3()).multiplyScalar(1/section.length)));
 return [side,{heel:marker(sole.slice(0,count)),toe:marker(sole.slice(-count))}];
})));
const join=old.locomotion.start.walkPhase;
const travelM=Number((s.sample('Idle',0,()=>s.point('foot_r').z)-s.sample('Walk',join,()=>s.point('foot_r').z)).toFixed(6));
assert(travelM>.04,'Invalid stride acquisition');
const durationDiff=Math.max(...[...newClips].map(([name,c])=>Math.abs(c.duration-oldClips.get(name).duration)));
assert(durationDiff<1e-6,'Original motion duration drifted');
const pointNames=['pelvis','head','foot_l','foot_r',...Object.values(names)];
let maxPoseDelta=0,maxBodyPoseDelta=0;
for(const name of newClips.keys())for(const phase of [0,.25,.5,.75,.999]){
 const a=p.sample(name,phase,()=>pointNames.map(n=>p.point(n))),b=s.sample(name,phase,()=>pointNames.map(n=>s.point(n)));
 for(let i=0;i<a.length;i++){const delta=a[i].distanceTo(b[i]);maxPoseDelta=Math.max(maxPoseDelta,delta);if(i<4)maxBodyPoseDelta=Math.max(maxBodyPoseDelta,delta);}
}
const triangles=doc.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+doc.accessors[p.indices].count/3,0);
assert(maxBodyPoseDelta<.003,'Original torso/head/foot pose drift '+maxBodyPoseDelta);
previous.scene.updateMatrixWorld(true);next.scene.updateMatrixWorld(true);
assert.equal(doc.animations.length,52);assert.equal(doc.skins[0].joints.length,67);
const geometry={...old.geometry,sockets:{...old.geometry.sockets,source:asset,sha256:shippingHash,stowed,casts}};
manifest.sodan={...old,variant:'sodan-f03-user-finish-20261212',source,model,sha256:sha256(presetBytes),glbSha256:shippingHash,triangles,clips:Object.fromEntries(next.animations.map(c=>[c.name,c.duration])),locomotion:{...old.locomotion,start:{...old.locomotion.start,travelM},feet},geometry};
await write(asset,final);
await write(manifestPath,JSON.stringify(manifest,null,2)+'\n');
execFileSync(process.execPath,['topview/tools/sample-actor-geometry.mjs','--model','sodan'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['topview/tools/build-actor-geometry.mjs','--check'],{cwd:root,stdio:'inherit'});
console.log(JSON.stringify({approvedSha:expected,shippingSha:shippingHash,triangles,oldTriangles:old.triangles,clipCount:newClips.size,rigJoints:doc.skins[0].joints.length,durationDiff,maxPoseDelta,maxBodyPoseDelta,travelM,oldTravelM:old.locomotion.start.travelM,casts,stowed,feet},null,2));
