// R6 promotion: keep the existing shipping skeleton motion and socket tracks,
// validate their evaluated world positions, and compact unreferenced review payloads.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {THREE,MeshoptDecoder} from '../../topview/characters/world-api.mjs';
import {parseModel,readGlb,sha256} from './face-lite-glb.mjs';
const root=new URL('../../',import.meta.url);
const asset='topview/assets/characters3d/seolo.glb';
const manifestPath='topview/assets/characters3d/manifest.json';
const provenance='art/characters3d/seolo/release-r6.json';
const read=p=>readFile(new URL(p,root)),write=(p,b)=>writeFile(new URL(p,root),b);
const [input,baseline,reportPath]=process.argv.slice(2);
assert(input&&baseline&&reportPath,'Usage: node promote-seolo-r6.mjs <R6> <shipping baseline> <report>');
const [candidate,oldBytes,manifestBytes]=await Promise.all([readFile(input),readFile(baseline),read(manifestPath)]);
const manifest=JSON.parse(manifestBytes),old=manifest.seolo;
assert.equal(sha256(oldBytes),old.glbSha256,'Refuse stale shipping baseline');
const {document:d,bin}=readGlb(candidate),{document:o,bin:ob}=readGlb(oldBytes);
assert.equal(d.skins.length,1);assert.equal(o.skins.length,1);
const names=(g)=>g.skins[0].joints.map(i=>g.nodes[i].name);
assert.deepEqual(names(d),names(o));assert.equal(names(d).length,60);
const parent=(g,i)=>g.nodes.find(n=>n.children?.includes(i))?.name;
const map=new Map();
for(let i=0;i<o.nodes.length;i++){
 const a=o.nodes[i],choices=d.nodes.map((n,k)=>[n,k]).filter(([n,k])=>n.name===a.name&&parent(d,k)===parent(o,i));
 if(choices.length===1)map.set(i,choices[0][1]);
}
for(const i of o.skins[0].joints)assert(map.has(i),'Missing or renamed joint '+o.nodes[i].name);
assert.deepEqual(o.scenes[0].nodes.map(i=>o.nodes[i].name),d.scenes[0].nodes.map(i=>d.nodes[i].name));
const oldArm=o.nodes[o.scenes[0].nodes[0]],arm=d.nodes[d.scenes[0].nodes[0]];
for(const key of ['translation','rotation','scale','matrix']){
 if(oldArm[key]===undefined)delete arm[key];else arm[key]=structuredClone(oldArm[key]);
}
await MeshoptDecoder.ready;
const chunks=[bin];let offset=bin.length;
function add(data){let pad=(4-offset%4)%4;if(pad){chunks.push(Buffer.alloc(pad));offset+=pad;}const off=offset;chunks.push(Buffer.from(data));offset+=data.length;return off;}
const views=new Map(),accessors=new Map();
function accessor(i){
 if(accessors.has(i))return accessors.get(i);
 const a=structuredClone(o.accessors[i]);assert(!a.sparse);
 if(!views.has(a.bufferView)){
  const v=structuredClone(o.bufferViews[a.bufferView]),e=v.extensions?.EXT_meshopt_compression;
  let raw;
  if(e){assert.equal(e.buffer,0);raw=new Uint8Array(e.count*e.byteStride);MeshoptDecoder.decodeGltfBuffer(raw,e.count,e.byteStride,ob.subarray(e.byteOffset??0,(e.byteOffset??0)+e.byteLength),e.mode,e.filter??'NONE');delete v.extensions.EXT_meshopt_compression;if(!Object.keys(v.extensions).length)delete v.extensions;}
  else {assert.equal(v.buffer,0);raw=ob.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);}
  v.buffer=0;v.byteOffset=add(raw);v.byteLength=raw.length;
  views.set(a.bufferView,d.bufferViews.push(v)-1);
 }
 a.bufferView=views.get(a.bufferView);const id=d.accessors.push(a)-1;accessors.set(i,id);return id;
}
d.animations=structuredClone(o.animations);
for(const clip of d.animations){
 for(const c of clip.channels){assert(map.has(c.target.node),'Unmapped animation node '+o.nodes[c.target.node].name);c.target.node=map.get(c.target.node);}
 for(const s of clip.samplers){s.input=accessor(s.input);s.output=accessor(s.output);}
}
const merged=Buffer.concat(chunks);
// Remove unreachable review accessors, texture images and buffer views while
// leaving actual geometry, texture bytes, skin weights and animation data exact.
function compact(g,source){
 const ai=new Set(),mi=new Set(),ti=new Set(),ii=new Set(),si=new Set(),bi=new Set();
 for(const m of g.meshes)for(const p of m.primitives){
  ai.add(p.indices);for(const v of Object.values(p.attributes))ai.add(v);for(const t of p.targets??[])for(const v of Object.values(t))ai.add(v);mi.add(p.material);
 }
 for(const s of g.skins)ai.add(s.inverseBindMatrices);
 for(const a of g.animations)for(const s of a.samplers){ai.add(s.input);ai.add(s.output);}
 const materialTextures=(m,fn)=>{
  for(const [obj,k] of [[m,'normalTexture'],[m,'occlusionTexture'],[m,'emissiveTexture'],[m.pbrMetallicRoughness??{},'baseColorTexture'],[m.pbrMetallicRoughness??{},'metallicRoughnessTexture']])if(obj[k])fn(obj[k]);
 };
 for(const i of mi)materialTextures(g.materials[i],v=>ti.add(v.index));
 for(const i of ti){let t=g.textures[i];ii.add(t.source);if(t.sampler!==undefined)si.add(t.sampler);}
 for(const i of ai){const a=g.accessors[i];assert(!a.sparse);bi.add(a.bufferView);}
 for(const i of ii)bi.add(g.images[i].bufferView);
 const remap=(key,set)=>{const ids=[...set].sort((a,b)=>a-b),map=new Map(ids.map((id,i)=>[id,i]));g[key]=ids.map(i=>g[key][i]);return map;};
 const am=remap('accessors',ai),mm=remap('materials',mi),tm=remap('textures',ti),im=remap('images',ii),sm=remap('samplers',si),bm=remap('bufferViews',bi);
 for(const m of g.meshes)for(const p of m.primitives){p.indices=am.get(p.indices);p.material=mm.get(p.material);for(const k of Object.keys(p.attributes))p.attributes[k]=am.get(p.attributes[k]);for(const t of p.targets??[])for(const k of Object.keys(t))t[k]=am.get(t[k]);}
 for(const s of g.skins)s.inverseBindMatrices=am.get(s.inverseBindMatrices);
 for(const a of g.animations)for(const s of a.samplers){s.input=am.get(s.input);s.output=am.get(s.output);}
 for(const m of g.materials)materialTextures(m,v=>{v.index=tm.get(v.index);});
 for(const t of g.textures){t.source=im.get(t.source);if(t.sampler!==undefined)t.sampler=sm.get(t.sampler);}
 for(const a of g.accessors)a.bufferView=bm.get(a.bufferView);
 for(const i of g.images)i.bufferView=bm.get(i.bufferView);
 const out=[];let n=0;
 for(const v of g.bufferViews){assert.equal(v.buffer,0);assert(!v.extensions?.EXT_meshopt_compression);let p=(4-n%4)%4;if(p){out.push(Buffer.alloc(p));n+=p;}const raw=source.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);assert.equal(raw.length,v.byteLength);v.byteOffset=n;out.push(raw);n+=raw.length;}
 const p=(4-n%4)%4;if(p){out.push(Buffer.alloc(p));n+=p;}
 g.buffers=[{byteLength:n}];g.extensionsUsed=(g.extensionsUsed??[]).filter(e=>e!=='EXT_meshopt_compression');g.extensionsRequired=(g.extensionsRequired??[]).filter(e=>e!=='EXT_meshopt_compression');if(!g.samplers.length)delete g.samplers;
 g.asset.extras={...g.asset.extras,honroReview:'Seolo donor R6 release; user test'};
 const jb=Buffer.from(JSON.stringify(g)),size=(jb.length+3)&~3,head=Buffer.alloc(20),j=Buffer.alloc(size,32),bh=Buffer.alloc(8);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+size+n,8);head.writeUInt32LE(size,12);head.write('JSON',16);jb.copy(j);bh.writeUInt32LE(n);bh.write('BIN\0',4);return Buffer.concat([head,j,bh,...out]);
}
const final=compact(d,merged);
const [previous,next]=await Promise.all([parseModel(oldBytes),parseModel(final)]);
const clipMap=m=>new Map(m.animations.map(c=>[c.name,c]));
const oc=clipMap(previous),nc=clipMap(next);
assert.deepEqual([...oc.keys()].sort(),[...nc.keys()].sort());assert.equal(nc.size,42);
let trackCount=0;
for(const [name,c] of nc){
 const original=oc.get(name);assert.equal(c.duration,original.duration,name);
 assert.equal(c.tracks.length,original.tracks.length,name);
 for(let i=0;i<c.tracks.length;i++){
  const a=c.tracks[i],b=original.tracks[i];assert.equal(a.name,b.name);
  assert.deepEqual(a.times,b.times);assert.deepEqual(a.values,b.values);trackCount++;
 }
}
function sampler(gltf){
 const mixer=new THREE.AnimationMixer(gltf.scene),clips=clipMap(gltf);
 const point=name=>{const n=gltf.scene.getObjectByName(name);assert(n,'Missing rig node '+name);return n.getWorldPosition(new THREE.Vector3());};
 return {sample(name,phase,points){
  const clip=clips.get(name),a=mixer.clipAction(clip).reset().setLoop(THREE.LoopOnce,1).play();a.time=clip.duration*Math.min(phase,.999999);mixer.update(0);gltf.scene.updateMatrixWorld(true);const r=points.map(point);a.stop();return r;
 }};
}
const p=sampler(previous),s=sampler(next),points=['pelvis','foot_l','foot_r','hand_l','hand_r','neck_01','SeoloBowGrip','SeoloArrowNock','SeoloArrowTip','SeoloGripContact','SeoloDrawContact','head','follow_hair'];
let bodyDelta=0,headDelta=0;
for(const name of nc.keys())for(const phase of [0,.25,.5,.75,.999]){
 const a=p.sample(name,phase,points),b=s.sample(name,phase,points);
 for(let i=0;i<a.length;i++){let v=a[i].distanceTo(b[i]);if(i<11)bodyDelta=Math.max(bodyDelta,v);else headDelta=Math.max(headDelta,v);}
}
assert(bodyDelta<.003,'Unrelated body/socket drift '+bodyDelta);
assert(headDelta<.040,'Head/hair shift exceeds intended correction '+headDelta);
// Verify all vertices, triangle indices, normalized weights and bound bone indices.
let meshes=0,vertices=0,triangles=0,maxWeightError=0;
next.scene.traverse(m=>{if(!m.isMesh)return;meshes++;const a=m.geometry.attributes,n=a.position.count;vertices+=n;triangles+=(m.geometry.index?.count??n)/3;
 for(let i=0;i<n;i++){assert(Number.isFinite(a.position.getX(i))&&Number.isFinite(a.position.getY(i))&&Number.isFinite(a.position.getZ(i)));if(m.isSkinnedMesh){const w=a.skinWeight,j=a.skinIndex;let sum=0;for(const [weight,index] of [[w.getX(i),j.getX(i)],[w.getY(i),j.getY(i)],[w.getZ(i),j.getZ(i)],[w.getW(i),j.getW(i)]]){assert(weight>=0&&index>=0&&index<m.skeleton.bones.length);sum+=weight;}maxWeightError=Math.max(maxWeightError,Math.abs(sum-1));}}
 if(m.geometry.index)for(let i=0;i<m.geometry.index.count;i++)assert(m.geometry.index.getX(i)<n);
});
assert(maxWeightError<.012,'Skin normalization '+maxWeightError);
const hash=sha256(final),release={variant:'seolo-donor-r6-20261212',baseGameSHA256:sha256(oldBytes),sourceR5Commit:'c838132767e78ffb6f5d1c89793001849c465183',sourceR5SHA256:'fea9d27232678481e91d3b483d236d85f2e7ac338028a35f9e688386264add53',sourceR5Path:'art/characters3d/seolo/donor-review/seolo-donor-r5.glb',candidateSHA256:sha256(candidate),shippingSHA256:hash,bytes:final.length,triangles,vertices,meshes,trackCount,joints:names(d).length,clips:nc.size,maxUnrelatedBodyAndSocketDeltaM:bodyDelta,maxHeadHairDeltaM:headDelta,maxWeightError,donor:'Mint East Asian Man Head (CC0 1.0)',source:'tools/character-pipeline/tune_seolo_r6.py'};
const receipt=JSON.stringify(release,null,2)+'\n';
await write(asset,final);await write(provenance,receipt);
manifest.seolo={...old,variant:release.variant,source:provenance,model:asset,sha256:sha256(Buffer.from(receipt)),glbSha256:hash,triangles,clips:Object.fromEntries(next.animations.map(c=>[c.name,c.duration]))};
await write(manifestPath,JSON.stringify(manifest,null,2)+'\n');
execFileSync(process.execPath,['topview/tools/sample-actor-geometry.mjs','--model','seolo'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['topview/tools/build-actor-geometry.mjs','--check'],{cwd:root,stdio:'inherit'});
const sockets=execFileSync(process.execPath,['tools/character-pipeline/sample_seolo_launch.mjs',asset],{cwd:root,maxBuffer:10*1024*1024});
await write('topview/src/seolo-launch-sockets.mjs',sockets);
await writeFile(reportPath,receipt);
console.log(receipt);
