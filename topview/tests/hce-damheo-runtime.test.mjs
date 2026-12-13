import assert from 'node:assert/strict';
import {test} from 'node:test';
import {localCandidate,localBasis,loadGeometry,read} from '../../tools/character-pipeline/hce-assets.mjs';
import {sha256,readGlb} from '../../tools/character-pipeline/face-lite-glb.mjs';
import {newSession,zeroParameters,validateSession,commitParameters} from '../face-editor/state.mjs';
import {bakeDamheoRuntimeGlb,readDamheoRuntimeGlb,deformDamheo} from '../face-editor/damheo-runtime.mjs';
import {damheoRuntimeEditor} from '../face-editor/damheo-runtime-view.mjs';
import {checkHceGameDefaults} from '../tools/check-hce-game-defaults.mjs';

const basis=await localBasis('damheo'),c=await localCandidate('damheo'),bytes=await read(c.source),original=readDamheoRuntimeGlb(bytes);
const zero=zeroParameters(basis);
const manifest=JSON.parse(await read('topview/assets/characters3d/manifest.json')).damheo;
test('published Damheo default is exactly the game GLB; the R3 editor keeps its own identity',async()=>{
 assert(basis.runtimeDamheo);assert.equal(sha256(bytes),c.glbSha256);assert.equal(c.glbSha256,manifest.glbSha256);
 assert.deepEqual(Buffer.from(bakeDamheoRuntimeGlb(bytes,zero)),bytes);
 const old=await localBasis('damheo',{damheoLegacy:true});assert.notEqual(old.basisHash,basis.basisHash);assert.equal(old.baseAssetHash,c.legacy.glbSha256);
 assert.throws(()=>validateSession(newSession(old,1),basis));assert.equal(validateSession(newSession(old,1),old).candidateId,old.candidateId);
 const receipt=await checkHceGameDefaults();assert.equal(receipt.damheo,'exact same GLB');
});
test('every Damheo slider moves real geometry both ways without folding; rig, clips and textures stay identical',()=>{
 const raw=readGlb(bytes);
 for(const ctrl of basis.controls){
  for(const value of [-1,1]){
   const p={...zero,[ctrl.id]:value};let moved=0;
   for(const part of original.parts){
    let r;try{r=deformDamheo(part.position.values,part.normal.values,part.indices,p,part.kind);}catch(e){throw Error(ctrl.id+' '+value+' '+part.kind+': '+e.message,{cause:e});}
    if(r.changed){moved=Math.max(moved,r.maxMm);assert(r.minAreaRatio>.1,ctrl.id+' area '+part.kind);}
   }
   assert(moved>.05,ctrl.id+' response');assert(moved<12,ctrl.id+' stays a small adjustment');
  }
 }
 const p={...zero,eyeOpeningWidth:.4,eyeOpeningHeight:-.5,browAngle:.35,mouthCorner:.5,beardLength:.6,knotHeight:.5};
 const edited=Buffer.from(bakeDamheoRuntimeGlb(bytes,p)),out=readGlb(edited);
 assert.notEqual(sha256(edited),sha256(bytes));
 for(const key of ['nodes','skins','animations','materials','textures','images','meshes'])assert.deepEqual(out.document[key],raw.document[key],key);
 const masked=Buffer.from(out.bin);for(const part of original.parts)for(const a of [part.position,part.normal]){const view=raw.document.bufferViews[a.a.bufferView];const off=view.byteOffset??0;raw.bin.copy(masked,off,off,off+view.byteLength);}
 assert.deepEqual(masked,raw.bin,'protected binary bytes');
 const session=commitParameters(newSession(basis,42),p,'adjust');assert.deepEqual(validateSession(JSON.parse(JSON.stringify(session)),basis),session);
});
test('the beard follows the chin instead of tearing from it',()=>{
 const face=original.parts.find(x=>x.kind==='face'),beard=original.parts.find(x=>x.kind==='beard');
 for(const id of ['chinHeight','chinDepth','faceLength']){
  const p={...zero,[id]:1},f=deformDamheo(face.position.values,face.normal.values,face.indices,p,'face'),b=deformDamheo(beard.position.values,beard.normal.values,beard.indices,p,'beard');
  // Chin point (front-most face vertex near 1447 mm) and the beard's lowest tip move together.
  let chin=-1,tip=-1;
  for(let i=0;i<face.position.values.length;i+=3){const y=face.position.values[i+1];if(Math.abs(face.position.values[i])<.006&&Math.abs(y-1.447)<.006&&(chin<0||face.position.values[i+2]>face.position.values[chin+2]))chin=i;}
  for(let i=0;i<beard.position.values.length;i+=3)if(tip<0||beard.position.values[i+1]<beard.position.values[tip+1])tip=i;
  const move=(r,src,i)=>[0,1,2].map(k=>r.positions[i+k]-src.position.values[i+k]);
  const a=move(f,face,chin),d=move(b,beard,tip);
  assert(Math.hypot(a[0]-d[0],a[1]-d[1],a[2]-d[2])<.0008,id+' chin/beard drift');
 }
});
test('real Three.js preview matches the edited GLB, and reset restores the shipping geometry',async()=>{
 const model=await loadGeometry(bytes),editor=damheoRuntimeEditor(model),p={...zero,eyeOpeningHeight:.6,browAngle:.35,mouthCorner:-.4,hairVolume:.4,beardLength:.5};
 const r=editor.evaluate(editor.createBuffer(),p),baked=readDamheoRuntimeGlb(bakeDamheoRuntimeGlb(bytes,p));
 for(const [i,e] of editor.meshes.entries()){
  const part=baked.parts.find(x=>x.kind===e.kind);
  assert.deepEqual(r.edited[i].geometry.attributes.position.array,part.position.values);
  assert.deepEqual(r.edited[i].geometry.attributes.normal.array,part.normal.values);
 }
 const reset=editor.evaluate(editor.createBuffer(),zero);
 for(const [i,e] of editor.meshes.entries())assert.equal(reset.edited[i].geometry,e.base);
});
