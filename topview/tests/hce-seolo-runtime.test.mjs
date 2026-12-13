import assert from 'node:assert/strict';
import {test} from 'node:test';
import {localCandidate,localBasis,loadGeometry,read} from '../../tools/character-pipeline/hce-assets.mjs';
import {sha256,readGlb} from '../../tools/character-pipeline/face-lite-glb.mjs';
import {newSession,zeroParameters,validateSession,commitParameters,migrateV7Session} from '../face-editor/state.mjs';
import {bakeSeoloRuntimeGlb,readSeoloRuntimeGlb,deformSeolo} from '../face-editor/seolo-runtime.mjs';
import {seoloRuntimeEditor} from '../face-editor/seolo-runtime-view.mjs';
import {checkHceGameDefaults} from '../tools/check-hce-game-defaults.mjs';

const basis=await localBasis('seolo'),c=await localCandidate('seolo'),bytes=await read(c.source),original=readSeoloRuntimeGlb(bytes);
const zero=zeroParameters(basis);
test('published Seolo default is exactly the game GLB, and old topology has a separate identity',async()=>{
 assert(basis.runtimeSeolo);assert.equal(sha256(bytes),c.glbSha256);assert.equal(basis.baseAssetHash,c.glbSha256);
 assert.deepEqual(Buffer.from(bakeSeoloRuntimeGlb(bytes,zero)),bytes);
 const old=await localBasis('seolo',{seoloLegacy:true});assert.notEqual(old.basisHash,basis.basisHash);
 assert.throws(()=>validateSession(newSession(old,1),basis));assert.equal(validateSession(newSession(old,1),old).candidateId,old.candidateId);
 const receipt=await checkHceGameDefaults();assert.equal(receipt.seolo,'exact same GLB');
});
test('every R6 slider changes real geometry in both directions; exported rig and unaffected primitives remain identical',()=>{
 const raw=readGlb(bytes);
 for(const ctrl of basis.controls){
  for(const value of [-1,1]){
   const p={...zero,[ctrl.id]:value},kind=ctrl.group==='hair'?'hair':'face',part=original.parts.find(x=>x.kind===kind);
   let r;try{r=deformSeolo(part.position.values,part.normal.values,part.indices,p,kind,part.napeMorph);}catch(e){throw Error(ctrl.id+' '+value+': '+e.message,{cause:e});}
   assert(r.changed&&r.maxMm>.05,ctrl.id+' response');assert(r.minAreaRatio>.1,ctrl.id+' area');
  }
 }
 const p={...zero,eyeOpeningWidth:.4,eyeOpeningHeight:.5,browAngle:.35,mouthCorner:-.5,fringeLength:.4};
 const edited=Buffer.from(bakeSeoloRuntimeGlb(bytes,p)),out=readGlb(edited);
 assert.notEqual(sha256(edited),sha256(bytes));
 for(const key of ['nodes','skins','animations','materials','textures','images'])assert.deepEqual(out.document[key],raw.document[key],key);
 const masked=Buffer.from(out.bin);for(const part of original.parts)for(const a of [part.position,part.normal]){const view=raw.document.bufferViews[a.a.bufferView];const off=view.byteOffset??0;raw.bin.copy(masked,off,off,off+view.byteLength);}
 assert.deepEqual(masked,raw.bin,'protected binary bytes');
 const session=commitParameters(newSession(basis,42),p,'adjust');assert.deepEqual(validateSession(JSON.parse(JSON.stringify(session)),basis),session);
});
test('real Three.js preview matches actual edited GLB positions/normals, and reset restores original geometry',async()=>{
 const model=await loadGeometry(bytes),editor=seoloRuntimeEditor(model),p={...zero,eyeOpeningHeight:.6,browAngle:.35,mouthCorner:-.4,hairVolume:.4,...(zero.napeLength!==undefined?{napeLength:.6}:{})};
 const r=editor.evaluate(editor.createBuffer(),p),baked=readSeoloRuntimeGlb(bakeSeoloRuntimeGlb(bytes,p));
 for(const [i,e] of editor.meshes.entries()){
  const part=baked.parts.find(x=>x.kind===e.kind);
  assert.deepEqual(r.edited[i].geometry.attributes.position.array,part.position.values);
  assert.deepEqual(r.edited[i].geometry.attributes.normal.array,part.normal.values);
 }
 const reset=editor.evaluate(editor.createBuffer(),zero);
 for(const [i,e] of editor.meshes.entries())assert.equal(reset.edited[i].geometry,e.base);
});

test('latest Seolo nape keeps new runtime hair layout and prior R6 compatibility',async()=>{
 const old=await localBasis('seolo',{seoloPrior:true});assert.equal(old.layout.hairCount,8653);assert.equal(basis.layout.hairCount,c.hairCount??8653);assert.equal(original.parts.find(x=>x.kind==='hair').position.values.length/3,basis.layout.hairCount);
});


test('rear hair length really changes 15 mm each way and preserves face, neck and other hair',()=>{
 if(!c.napeControl)return;
 const hair=original.parts.find(x=>x.kind==='hair'),face=original.parts.find(x=>x.kind==='face'),morph=hair.napeMorph;
 const tip=morph.long.find(row=>row[2]===-12964);
 assert.ok(tip);
 const mid=tip[0]*3+1, movable=new Set([...morph.long,...morph.short].map(row=>row[0]));
 assert.equal(hair.napeMorph.rangeMm,15);
 assert.equal(basis.controls.find(x=>x.id==='napeLength').group,'hair');
 for(const v of [-1,-.5,.5,1]){
  const edited=readSeoloRuntimeGlb(bakeSeoloRuntimeGlb(bytes,{...zero,napeLength:v})),h=edited.parts.find(x=>x.kind==='hair');
  assert.ok(Math.abs((h.position.values[mid]-hair.position.values[mid])*1.1570430994033813*1000+v*15)<.03);
  assert.deepEqual(edited.parts[0].position.values,face.position.values);
  for(let k=0;k<h.position.values.length;k++)if(!movable.has(Math.floor(k/3))){
   assert.equal(h.position.values[k],hair.position.values[k]);
   assert.equal(h.normal.values[k],hair.normal.values[k]);
  }
 }
});

test('only the matching December 12 Seolo control identity can carry edits to the new portrait',()=>{
 const old={...basis,...basis.compatiblePortrait};
 const state=commitParameters(newSession(old,18),{...zero,napeLength:.32,eyeOpeningWidth:.18},'adjust');
 const original=structuredClone(state);
 const upgraded=migrateV7Session(state,basis);
 assert.deepEqual(upgraded.history,state.history);
 assert.deepEqual(upgraded.parameters,state.parameters);
 assert.equal(upgraded.baseAssetHash,c.glbSha256);
 assert.notEqual(upgraded.baseAssetHash,old.baseAssetHash);
 assert.deepEqual(state,original);
 assert.throws(()=>migrateV7Session({...state,basisHash:basis.basisHash},basis));
 assert.throws(()=>migrateV7Session({...state,baseAssetHash:'0'.repeat(64)},basis));
});
