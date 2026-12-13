// Run from the repository root with the original release directory and the
// reviewed output of char-final.mjs. Check the protected data before writing.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {THREE as T} from '../../topview/characters/world-api.mjs';
import {parseModel,readGlb,sha256} from './face-lite-glb.mjs';
import {neutralSodanGlb,bakeF03Glb} from '../../topview/face-editor/sodan-f03.mjs';
import {SODAN_USER_PRESET} from '../../topview/face-editor/sodan-user-preset.mjs';
import {seoloRuntimePayload} from '../../topview/face-editor/seolo-runtime.mjs';
import {hwigyeomPayload} from '../../topview/face-editor/hwigyeom-runtime.mjs';
import {damheoRuntimePayload} from '../../topview/face-editor/damheo-runtime.mjs';

const [input,output,mode]=process.argv.slice(2),polish=mode==='--polish';
assert(!mode||polish);
const baseCommit=polish?'34c5867f08f489271840f08f38e645b8ab5a6d1e':'6c760cc3b18edaef818d0b271e371e852ebd52fa';
const manifestPath='topview/assets/characters3d/manifest.json',catalogPath='topview/face-editor/candidates.json';
const manifest=JSON.parse(await readFile(manifestPath)),catalog=JSON.parse(await readFile(catalogPath));
const json=x=>JSON.stringify(x,null,2)+'\n';
function view(raw,i){
 const v=raw.document.bufferViews[i],b=v.extensions?.EXT_meshopt_compression??v;
 assert.equal(b.buffer,0);
 const offset=b.byteOffset??0;
 return raw.bin.subarray(offset,offset+b.byteLength);
}
function stream(raw,i){
 const {bufferView,...format}=raw.document.accessors[i];
 // A single Seolo view contains curves from several unrelated clips.
 const v=raw.document.bufferViews[bufferView],bytes=view(raw,bufferView);
 if(v.extensions?.EXT_meshopt_compression)return {format,hash:sha256(bytes)};
 const width={5126:4,5125:4,5123:2,5122:2,5121:1,5120:1}[format.componentType]*
  {SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[format.type];
 const start=format.byteOffset??0,end=start+(format.count-1)*(v.byteStride??width)+width;
 assert(end<=bytes.length);
 return {format,hash:sha256(bytes.subarray(start,end))};
}
function verify(id,old,next){
 const a=old.document,b=next.document;
 const skeleton=d=>d.nodes.map(({mesh,skin,...node})=>node);
 assert.deepEqual(skeleton(b),skeleton(a));
 assert.deepEqual(b.materials,a.materials);
 assert.deepEqual(b.textures,a.textures);
 assert.deepEqual(b.images.map(im=>sha256(view(next,im.bufferView))),a.images.map(im=>sha256(view(old,im.bufferView))));
 const skins=r=>r.document.skins.map(s=>({...s,inverseBindMatrices:stream(r,s.inverseBindMatrices)}));
 assert.deepEqual(skins(next),skins(old));
 const faces={seolo:[2,2,3],damheo:[11,b.meshes.findIndex(m=>m.name==='Head | donor'),0],hwigyeom:[0,0,4],sodan:[4,4,2,4]};
 const [first,after,...parts]=faces[id],before=polish?after:first;
 for(const pi of parts){
  const p=a.meshes[before].primitives[pi],q=b.meshes[after].primitives[pi];
  assert.equal(p.material,q.material);
  assert.deepEqual(stream(old,p.indices),stream(next,q.indices));
  for(const k of Object.keys(p.attributes)){
   if(!polish||id!=='seolo'||!['POSITION','NORMAL','WEIGHTS_0'].includes(k)){
    assert.deepEqual(stream(old,p.attributes[k]),stream(next,q.attributes[k]));
    continue;
   }
   // The nape is part of the donor skin. Allow only the posterior strip.
   const attr=(r,i)=>view(r,r.document.accessors[i].bufferView);
   const u=attr(old,p.attributes[k]),v=attr(next,q.attributes[k]),pos=attr(old,p.attributes.POSITION);
   const stride=k==='WEIGHTS_0'?16:12;
   assert.equal(u.length,v.length);
   for(let i=0;i<u.length/stride;i++){
    if(u.subarray(i*stride,i*stride+stride).equals(v.subarray(i*stride,i*stride+stride)))continue;
    const y=pos.readFloatLE(i*12+4)*1157.043099+620.95686;
    assert(y>1490&&y<1606&&pos.readFloatLE(i*12+8)*1157.043099+238.67818< -17&&
     Math.abs(pos.readFloatLE(i*12)*1157.043099+.01684)<66,'Seolo portrait modified');
   }
  }
 }
 const morphs=r=>r.document.meshes.flatMap(m=>m.primitives.flatMap(p=>
  (p.targets??[]).map(t=>Object.entries(t).map(([name,i])=>[name,stream(r,i)]))));
 assert.deepEqual(morphs(next),morphs(old));
 let same=0,changes=0;
 assert.equal(a.animations.length,b.animations.length);
 for(const [i,clip] of b.animations.entries()){
  const prior=a.animations[i];
  assert.equal(clip.name,prior.name);
  assert.deepEqual(clip.channels,prior.channels);
  assert.equal(clip.samplers.length,prior.samplers.length);
  for(const [j,s] of clip.samplers.entries()){
   const t=prior.samplers[j];
   assert.equal(s.interpolation,t.interpolation);
   const targets=clip.channels.filter(c=>c.sampler===j).map(c=>c.target);
   if(polish&&targets.length===1&&targets[0].path==='rotation'){
    const name=b.nodes[targets[0].node].name;
    const side=id==='hwigyeom'||name.endsWith('_r');
    const finger=/^(index|middle|ring|pinky|thumb)_0[123]_[lr]$/.test(name);
    const arm=/^upperarm_[lr]$/.test(name)&&/^(Idle|Walk|Run|Start|(?:Run)?Stop\d*|TurnLeft|TurnRight)$/.test(clip.name);
    if(side&&(finger||arm)){
     const x=stream(old,t.output),y=stream(next,s.output);
     if(arm)assert.deepEqual(stream(old,t.input),stream(next,s.input));
     if(x.hash!==y.hash){changes++;continue;}
    }
   }
   assert.deepEqual(stream(old,t.input),stream(next,s.input));
   const edit=!polish&&['seolo','damheo'].includes(id)&&clip.name==='Idle'&&targets.length===1&&
    targets[0].path==='rotation'&&b.nodes[targets[0].node].name==='upperarm_r';
   const x=stream(old,t.output),y=stream(next,s.output);
   if(edit){assert.deepEqual(x.format,y.format);assert.notEqual(x.hash,y.hash);changes++;}
   else{assert.deepEqual(x,y);same++;}
  }
 }
 if(polish){
  assert(changes>0);
  return {identicalSamplerOutputs:same,adjustedSamplerOutputs:changes};
 }
 assert.equal(changes,Number(['seolo','damheo'].includes(id)));
 return {identicalSamplerOutputs:same,adjusted:changes?['Idle.upperarm_r.rotation']:[]};
}
function stats(bytes,d){
 const ps=d.meshes.flatMap(m=>m.primitives);
 return {bytes:bytes.length,primitives:ps.length,vertices:ps.reduce((n,p)=>n+d.accessors[p.attributes.POSITION].count,0),
  triangles:ps.reduce((n,p)=>n+d.accessors[p.indices].count/3,0)};
}
async function stowed(bytes,entry){
 const {scene,animations}=await parseModel(bytes);
 const mixer=new T.AnimationMixer(scene);
 mixer.clipAction(animations.find(clip=>clip.name==='Idle')).play();
 mixer.update(0);scene.updateMatrixWorld(true);
 const {casting}=JSON.parse(await readFile('art/characters3d/damheo/character.json'));
 for(const [k,name] of Object.entries(casting.sockets)){
  const p=scene.getObjectByName(name).getWorldPosition(new T.Vector3()).toArray().map(v=>+v.toFixed(6));
  if(['palm','totem'].includes(k))entry.geometry.sockets.stowed[k]=p;
  else assert.deepEqual(entry.geometry.sockets.stowed[k],p);
 }
}
const pending=new Map();
for(const id of ['seolo','damheo','hwigyeom','sodan']){
 const m=manifest[id],c=catalog[id],oldBytes=await readFile(join(input,id+'.glb')),next=await readFile(join(output,id+'.glb'));
 const prior=readGlb(oldBytes),raw=readGlb(next),d=raw.document,inputSha256=sha256(oldBytes),hash=sha256(next);
 const inputs=JSON.parse(execFileSync('git',['show',baseCommit+':'+manifestPath]))[id];
 assert.equal(inputs.glbSha256,inputSha256);
 assert([inputSha256,hash].includes(m.glbSha256)&&m.glbSha256===sha256(await readFile(m.glb)),'Concurrent release');
 const record='art/characters3d/'+id+(polish?'/release-polish.json':'/release-char-final.json');
 const receipt={character:id,baseCommit,inputSha256,previousSource:inputs.source,
  source:polish?'tools/character-pipeline/character-polish.mjs':'tools/character-pipeline/char-final.mjs',glb:m.glb,sha256:hash,
  before:stats(oldBytes,prior.document),after:stats(next,d),clips:d.animations.length,joints:d.skins[0].joints.length,
  ...verify(id,prior,raw)};
 Object.assign(m,{variant:id+(polish?'-char-final-polish':'-char-final-p1'),triangles:receipt.after.triangles,glbSha256:hash});
 if(id==='sodan'){
  const neutral=neutralSodanGlb(next);
  assert.equal(sha256(bakeF03Glb(neutral,SODAN_USER_PRESET)),hash);
  assert.deepEqual(JSON.parse(await readFile(m.source)).parameters,SODAN_USER_PRESET);
  Object.assign(c,{finishSha256:hash,neutralSha256:sha256(neutral)});
  receipt.neutralSha256=c.neutralSha256;
 }else{
  m.source=record;m.sha256=hash;
  Object.assign(c,{glbSha256:hash,sourceSha256:hash});
  if(id==='seolo')c.hairCount=d.accessors[d.meshes[2].primitives[1].attributes.POSITION].count;
  if(id==='damheo'&&!polish)await stowed(next,m);
  const payload={seolo:seoloRuntimePayload,damheo:damheoRuntimePayload,hwigyeom:hwigyeomPayload}[id];
  receipt.basisHash=sha256(Buffer.from(payload(c)));
 }
 if(inputs.geometry.sockets?.sha256)m.geometry.sockets.sha256=hash;
 pending.set(m.glb,next);pending.set(record,json(receipt));console.log(id,receipt.after);
}
pending.set(manifestPath,json(manifest));pending.set(catalogPath,json(catalog));
for(const [file,data] of pending)await writeFile(file,data);
const run=(...args)=>execFileSync(process.execPath,args,{maxBuffer:16*1024*1024});
for(const id of ['seolo','damheo','hwigyeom','sodan'])run('topview/tools/sample-actor-geometry.mjs','--model',id);
const table='topview/src/seolo-launch-sockets.mjs',sampled=run('tools/character-pipeline/sample_seolo_launch.mjs',manifest.seolo.glb);
const withoutHash=s=>s.toString().replace(/[a-f0-9]{64}/g,'HASH');
assert.equal(withoutHash(sampled),withoutHash(await readFile(table)));
await writeFile(table,sampled);
run('topview/tools/build-actor-geometry.mjs','--check');
