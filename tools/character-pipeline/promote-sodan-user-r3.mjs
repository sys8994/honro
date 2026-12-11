// User-approved 2026-12-11 Sodan F03 R3 soft skin release. Reproduce exact HCE export, then sample runtime metadata from that asset.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {THREE} from '../../topview/characters/world-api.mjs';
import {parseModel,readGlb,sha256} from './face-lite-glb.mjs';
import {materializeR3,R3_SOURCE_HASH,R3_DERIVED_HASH} from '../../topview/face-editor/sodan-surface-r3.mjs';
import {softenSodanSkin,SOFT_TONE_HASH} from '../../topview/face-editor/sodan-skin-tone.mjs';
import {bakeF03Glb} from '../../topview/face-editor/sodan-f03.mjs';
import {SODAN_USER_PRESET} from '../../topview/face-editor/sodan-user-preset.mjs';

const root=new URL('../../',import.meta.url);
const source='art/characters3d/sodan/f03-r6/user-face-20261211.json';
const model='art/characters3d/sodan/f03-r6/sodan-user-surface-r2.glb';
const asset='topview/assets/characters3d/sodan.glb';
const manifestPath='topview/assets/characters3d/manifest.json';
const read=path=>readFile(new URL(path,root));
const write=(path,data)=>writeFile(new URL(path,root),data);
const expected='d267a716b903c4f0e8f1afe074fa945edb3b7eee068a0a089da1d77f83927201';
const [presetBytes,base,oldBytes,manifestBytes]=await Promise.all([read(source),read(model),read(asset),read(manifestPath)]);
assert.deepEqual(JSON.parse(presetBytes).parameters,SODAN_USER_PRESET);
assert.equal(sha256(base),R3_SOURCE_HASH);
const surface=materializeR3(base);assert.equal(sha256(surface),R3_DERIVED_HASH);
const toned=softenSodanSkin(surface);assert.equal(sha256(toned),SOFT_TONE_HASH);
const final=Buffer.from(bakeF03Glb(toned,SODAN_USER_PRESET));assert.equal(sha256(final),expected);
const manifest=JSON.parse(manifestBytes),old=manifest.sodan;
assert.equal(sha256(oldBytes),old.glbSha256);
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
assert(durationDiff<.043,'Unexpected change to motion duration');
const pointNames=['pelvis','head','foot_l','foot_r',...Object.values(names)];
let maxPoseDelta=0;
for(const name of newClips.keys())for(const phase of [0,.25,.5,.75,.999]){
 const a=p.sample(name,phase,()=>pointNames.map(n=>p.point(n))),b=s.sample(name,phase,()=>pointNames.map(n=>s.point(n)));
 for(let i=0;i<a.length;i++)maxPoseDelta=Math.max(maxPoseDelta,a[i].distanceTo(b[i]));
}
const triangles=doc.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+doc.accessors[p.indices].count/3,0);
const oldBounds=previous.scene, newBounds=next.scene;
previous.scene.updateMatrixWorld(true);next.scene.updateMatrixWorld(true);
assert.equal(doc.animations.length,52);assert.equal(doc.skins[0].joints.length,67);
const geometry={...old.geometry,sockets:{...old.geometry.sockets,source:asset,sha256:expected,stowed,casts}};
manifest.sodan={...old,variant:'sodan-f03-user-r3-soft-tone-20261211',source,model,sha256:sha256(presetBytes),glbSha256:expected,triangles,clips:Object.fromEntries(next.animations.map(c=>[c.name,c.duration])),locomotion:{...old.locomotion,start:{...old.locomotion.start,travelM},feet},geometry};
await write(asset,final);
await write(manifestPath,JSON.stringify(manifest,null,2)+'\n');
execFileSync(process.execPath,['topview/tools/sample-actor-geometry.mjs','--model','sodan'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['topview/tools/build-actor-geometry.mjs','--check'],{cwd:root,stdio:'inherit'});
console.log(JSON.stringify({approvedSha:expected,triangles,oldTriangles:old.triangles,clipCount:newClips.size,rigJoints:doc.skins[0].joints.length,durationDiff,maxPoseDelta,travelM,oldTravelM:old.locomotion.start.travelM,casts,stowed,feet},null,2));
