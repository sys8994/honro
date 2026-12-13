import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isDeepStrictEqual} from 'node:util';
import {localCandidate,localBasis,loadGeometry,read} from '../../tools/character-pipeline/hce-assets.mjs';
import {parseModel,sha256} from '../../tools/character-pipeline/face-lite-glb.mjs';
import {newSession,zeroParameters,validateSession,commitParameters} from '../face-editor/state.mjs';
import {bakeHwigyeom,readHwigyeom,deformHwigyeom} from '../face-editor/hwigyeom-runtime.mjs';
import {hwigyeomEditor} from '../face-editor/hwigyeom-runtime-view.mjs';
import {checkHceGameDefaults} from '../tools/check-hce-game-defaults.mjs';

const basis=await localBasis('hwigyeom'),candidate=await localCandidate('hwigyeom');
const bytes=await read(candidate.source),original=readHwigyeom(bytes),zero=zeroParameters(basis);
const opacity=({doc},part)=>doc.materials[doc.meshes[0].primitives[part.primitive].material].pbrMetallicRoughness.baseColorFactor[3];

test('Hwigyeom starts on the game asset and legacy R3 stays separate',async()=>{
 assert(basis.runtimeHwigyeom);
 assert.equal(sha256(bytes),basis.baseAssetHash);
 assert.equal((await checkHceGameDefaults()).hwigyeom,'exact same GLB');
 assert.deepEqual(Buffer.from(bakeHwigyeom(bytes,zero)),bytes);
 const old=await localBasis('hwigyeom',{hwigyeomLegacy:true}),prior=newSession(old,1);
 assert.notEqual(old.basisHash,basis.basisHash);
 assert.throws(()=>validateSession(prior,basis));
 assert.deepEqual(validateSession(prior,old),prior);
});

test('every Hwigyeom control changes its actual surface or material in both directions',()=>{
 for(const {id} of basis.controls)for(const value of [-1,1]){
  let changed=false;
  for(const part of original.parts){
   const r=deformHwigyeom(part,{[id]:value});
   assert(r.minAreaRatio>.1,id);
   if(r.changed)changed ||= r.maxMm>.05 || (part.kind==='beard'&&
     (!isDeepStrictEqual(part.uv,r.uv)||Math.abs(opacity(original,part)-r.opacity)>.01));
  }
  assert(changed,id+' '+value);
 }
});

test('Hwigyeom preview, session round trip and GLB agree, including beard UV and alpha',async()=>{
 const p={...zero,jawWidth:.6,eyeOpeningHeight:.55,browAngle:-.48,beardDensity:-.72,beardWidth:.56,
  beardLength:.35,mustache:-.2,sideburnLength:-.52,napeLength:.62,gatWidth:.4,knotHeight:.35};
 const session=commitParameters(newSession(basis,1),p,'adjust');
 assert.deepEqual(validateSession(JSON.parse(JSON.stringify(session)),basis),session);
 const editor=hwigyeomEditor(await loadGeometry(bytes),bytes),buffers=editor.createBuffer();
 const r=editor.evaluate(buffers,p),baked=readHwigyeom(bakeHwigyeom(bytes,p));
 for(const [i,part] of baked.parts.entries()){
  const {geometry:g,opacity:a}=r.edited[i];
  assert.deepEqual(g.attributes.position.array,part.positions,part.kind);
  assert.deepEqual(g.attributes.normal.array,part.normals,part.kind);
  if(part.kind==='beard'){
   assert.deepEqual(g.attributes.uv.array,part.uv);
   assert.equal(opacity(baked,part),a);
  }
 }
 const reset=editor.evaluate(buffers,zero,['hair','hat','beard']);
 for(const [i,e] of editor.meshes.entries()){
  assert.equal(reset.edited[i].geometry,e.base);
  assert.equal(reset.edited[i].visible,e.kind==='face');
 }
 for(const key of ['nodes','skins','animations','images','textures'])assert.deepEqual(baked.doc[key],original.doc[key]);
 assert.deepEqual(original.bin,readHwigyeom(bytes).bin);
});

test('first donor remains editable and keeps its original JSON identity',async()=>{
 const first=await localBasis('hwigyeom',{hwigyeomPrior:true});
 assert(first.archivedHwigyeom);
 assert.equal(first.basisHash,'4f9d6f18523be6c5d4688bc46cea18579fef2366e604550745a348749bba3ef9');
 const session=newSession(first,5);
 assert.throws(()=>validateSession(session,basis));
 assert.deepEqual(validateSession(session,first),session);
 const prior=await read(candidate.priorRuntime.source);
 assert.equal(sha256(prior),first.baseAssetHash);
 assert.deepEqual(Buffer.from(bakeHwigyeom(prior,zeroParameters(first))),prior);
 const old=readHwigyeom(prior);
 // Removing the bun and packing the new hand poses renumbers accessors.
 assert.equal(original.parts.some(p=>p.kind==='bun'),false);
 assert.equal(old.parts.some(p=>p.kind==='bun'),true);
 assert.deepEqual(original.doc.nodes,old.doc.nodes);
 const skins=({doc,bin})=>doc.skins.map(({inverseBindMatrices,...skin})=>{
  const {bufferView,...format}=doc.accessors[inverseBindMatrices];
  const {byteOffset=0,byteLength}=doc.bufferViews[bufferView];
  return {...skin,format,data:bin.slice(byteOffset,byteOffset+byteLength)};
 });
 assert.deepEqual(skins(original),skins(old));
 const [before,after]=await Promise.all([prior,bytes].map(b=>parseModel(b)));
 assert.deepEqual(after.animations.map(c=>c.name),before.animations.map(c=>c.name));
 for(const [j,clip] of after.animations.entries()){
  const source=before.animations[j];
  assert.equal(clip.duration,source.duration);
  assert.equal(clip.tracks.length,source.tracks.length);
  for(const [i,t] of clip.tracks.entries()){
   const prev=source.tracks[i];
   assert.equal(t.name,prev.name);
   assert.equal(t.getInterpolation(),prev.getInterpolation());
   if(/^(index|middle|ring|pinky|thumb)_0[123]_[lr]\.quaternion$/.test(t.name))continue;
   assert.deepEqual(t.times,prev.times);
   if(/^upperarm_[lr]\.quaternion$/.test(t.name)&&/^(Idle|Walk|Run|Start|(?:Run)?Stop\d*|TurnLeft|TurnRight)$/.test(clip.name))continue;
   assert.deepEqual(t.values,prev.values,clip.name+' '+t.name);
  }
 }
});

test('single translucent gat brim tracks its bound edge, never scales the hanging loop',()=>{
 const {doc,parts}=original,brim=parts.find(p=>p.kind==='brim'),hat=parts.find(p=>p.kind==='gat');
 const m=doc.materials[doc.meshes[0].primitives[brim.primitive].material];
 assert.equal(m.alphaMode,'BLEND');assert.equal(m.doubleSided,true);
 assert.equal(m.pbrMetallicRoughness.baseColorFactor[3],.76);
 const extent=p=>{
  let r=0;
  for(let i=0;i<p.length;i+=3)r=Math.max(r,Math.hypot(p[i]*982.350528+35.4788,p[i+2]*982.350528-133.34767));
  return r;
 };
 for(const gatWidth of [-1,0,1]){
  const sheet=deformHwigyeom(brim,{gatWidth}),trim=deformHwigyeom(hat,{gatWidth});
  assert(Math.abs(extent(sheet.positions)-250*(1+.095*gatWidth))<.05);
  assert(Math.abs(extent(sheet.positions)-extent(trim.positions))<1);
  for(let i=0;i<hat.positions.length;i+=3){
   if(hat.positions[i+1]*982.350528+984.44368<1700)
    for(let j=i;j<i+3;j++)assert.equal(trim.positions[j],hat.positions[j]);
  }
 }
});
