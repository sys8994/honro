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
// The HCE candidate was re-exported, so clip durations and poses drift from the shipping motion set.
 // Preserve the currently shipped 52 animations exactly, by joint index and original compressed animation views.
function keepShippedMotion(approved,shipped){
 const {document:d,bin}=readGlb(approved),{document:o,bin:ob}=readGlb(shipped);
 assert.equal(d.skins.length,1);assert.equal(o.skins.length,1);
 const nj=d.skins[0].joints,oj=o.skins[0].joints;
 assert.deepEqual(nj.map(i=>d.nodes[i].name),oj.map(i=>o.nodes[i].name));
 const map=new Map(oj.map((i,k)=>[i,nj[k]])),jointNames=new Set(nj.map(i=>d.nodes[i].name));
 for(let i=0;i<d.nodes.length;i++)if(!nj.includes(i)&&jointNames.has(d.nodes[i].name))d.nodes[i].name+='Mesh_'+i;
 const parent=(j,i)=>j.nodes.find(n=>n.children?.includes(i))?.name;
 for(const [i,j] of map)assert.equal(parent(o,i),parent(d,j),'Rig parent '+o.nodes[i].name);
 // The approved face/body candidate has an authoring-only 0.96948 scale on the common armature parent.
 // Restore the existing game's root transform so the identical motion tracks retain their world scale.
 assert.equal(d.scenes[0].nodes.length,1);assert.equal(o.scenes[0].nodes.length,1);
 const arm=d.nodes[d.scenes[0].nodes[0]],oldArm=o.nodes[o.scenes[0].nodes[0]];
 assert.equal(arm.name,oldArm.name);assert.equal(arm.name,'sodan | Armature');
 for(const key of ['translation','rotation','scale','matrix']){
  if(oldArm[key]===undefined)delete arm[key];else arm[key]=structuredClone(oldArm[key]);
 }
 const chunks=[bin],views=new Map(),accessors=new Map();let size=bin.length,fallback=0;
 function append(spec){
  assert.equal(spec.buffer,0);const off=spec.byteOffset??0;
  const padding=(4-size%4)%4;if(padding){chunks.push(Buffer.alloc(padding));size+=padding;}
  spec.byteOffset=size;chunks.push(ob.subarray(off,off+spec.byteLength));size+=spec.byteLength;
 }
 function accessor(i){
  if(accessors.has(i))return accessors.get(i);
  const a=structuredClone(o.accessors[i]);assert(!a.sparse);const source=a.bufferView;
  if(!views.has(source)){
   const v=structuredClone(o.bufferViews[source]),compression=v.extensions?.EXT_meshopt_compression;
   if(compression){assert.equal(v.buffer,1);fallback=(fallback+3)&~3;v.byteOffset=fallback;fallback+=v.byteLength;append(compression);}
   else append(v);
   views.set(source,d.bufferViews.push(v)-1);
  }
  a.bufferView=views.get(source);const id=d.accessors.push(a)-1;accessors.set(i,id);return id;
 }
 d.animations=structuredClone(o.animations);
 for(const clip of d.animations){
  for(const c of clip.channels){assert(map.has(c.target.node));c.target.node=map.get(c.target.node);}
  for(const s of clip.samplers){s.input=accessor(s.input);s.output=accessor(s.output);}
 }
 const pad=(4-size%4)%4;if(pad){chunks.push(Buffer.alloc(pad));size+=pad;}
 d.buffers[0].byteLength=size;
 assert(fallback>0);d.buffers.push({...structuredClone(o.buffers[1]),byteLength:fallback});
 d.extensionsUsed=[...new Set([...(d.extensionsUsed??[]),...(o.extensionsUsed??[])])];
 d.extensionsRequired=[...new Set([...(d.extensionsRequired??[]),...(o.extensionsRequired??[])])];
 const json=Buffer.from(JSON.stringify(d)),padded=(json.length+3)&~3,head=Buffer.alloc(20),jh=Buffer.alloc(padded,32),bh=Buffer.alloc(8);
 head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+padded+size,8);head.writeUInt32LE(padded,12);head.write('JSON',16);
 json.copy(jh);bh.writeUInt32LE(size);bh.write('BIN\0',4);
 const out=Buffer.concat([head,jh,bh,...chunks]),parsed=readGlb(out);
 assert.deepEqual(parsed.bin.subarray(0,bin.length),bin,'Approved geometry, skin, texture, and material bytes unchanged');
 for(const key of ['meshes','skins','materials','images','textures'])assert.deepEqual(parsed.document[key],d[key]);
 return out;
}

const expected='d267a716b903c4f0e8f1afe074fa945edb3b7eee068a0a089da1d77f83927201';
const [presetBytes,base,oldBytes,manifestBytes]=await Promise.all([read(source),read(model),Promise.resolve(execFileSync('git',['show','12f5b27f54f8786620e48e591a241f051cb7b292:'+asset],{cwd:root,maxBuffer:32*1024*1024})),read(manifestPath)]);
assert.deepEqual(JSON.parse(presetBytes).parameters,SODAN_USER_PRESET);
assert.equal(sha256(base),R3_SOURCE_HASH);
const surface=materializeR3(base);assert.equal(sha256(surface),R3_DERIVED_HASH);
const toned=softenSodanSkin(surface);assert.equal(sha256(toned),SOFT_TONE_HASH);
const approved=Buffer.from(bakeF03Glb(toned,SODAN_USER_PRESET));assert.equal(sha256(approved),expected);
const final=keepShippedMotion(approved,oldBytes),shippingHash=sha256(final);
const manifest=JSON.parse(manifestBytes),old=manifest.sodan;
assert.equal(sha256(oldBytes),'090bca3c0f55d61bf0049366f7279974299f64af2432d72377f7103b4546e4b1');
assert([sha256(oldBytes),shippingHash].includes(old.glbSha256),'Unexpected competing Sodan asset');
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
manifest.sodan={...old,variant:'sodan-f03-user-r3-soft-tone-20261211',source,model,sha256:sha256(presetBytes),glbSha256:shippingHash,triangles,clips:Object.fromEntries(next.animations.map(c=>[c.name,c.duration])),locomotion:{...old.locomotion,start:{...old.locomotion.start,travelM},feet},geometry};
await write(asset,final);
await write(manifestPath,JSON.stringify(manifest,null,2)+'\n');
execFileSync(process.execPath,['topview/tools/sample-actor-geometry.mjs','--model','sodan'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['topview/tools/build-actor-geometry.mjs','--check'],{cwd:root,stdio:'inherit'});
console.log(JSON.stringify({approvedSha:expected,shippingSha:shippingHash,triangles,oldTriangles:old.triangles,clipCount:newClips.size,rigJoints:doc.skins[0].joints.length,durationDiff,maxPoseDelta,maxBodyPoseDelta,travelM,oldTravelM:old.locomotion.start.travelM,casts,stowed,feet},null,2));
