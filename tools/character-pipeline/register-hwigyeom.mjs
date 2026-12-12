// Run after sample_hwigyeom and the death/HPX sampler. Preserve R3 for old JSON.
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {HWIGYEOM_ID,hwigyeomBasis,hwigyeomPayload,readHwigyeom} from '../../topview/face-editor/hwigyeom-runtime.mjs';
import {readGlb,sha256} from './face-lite-glb.mjs';
const root=new URL('../../',import.meta.url);
const read=p=>readFile(new URL(p,root));
const write=(p,json)=>writeFile(new URL(p,root),JSON.stringify(json,null,2)+'\n');
const mp='topview/assets/characters3d/manifest.json',cp='topview/face-editor/candidates.json';
const catalog=JSON.parse(await read(cp)),m=JSON.parse(await read(mp)).hwigyeom;
const bytes=await read(m.glb),hash=sha256(bytes),{doc,parts}=readHwigyeom(bytes);
assert.equal(m.glbSha256,hash);assert.equal(m.geometry.sockets.sha256,hash);
assert.equal(m.geometry.downed.source.sha256,hash);
const old=catalog.hwigyeom.legacy??catalog.hwigyeom;
assert.equal(old.id,'hwigyeom-surface-continuity-r3');
assert.equal(sha256(await read('topview/face-editor/'+old.asset)),old.glbSha256);
const first=catalog.hwigyeom.priorRuntime??catalog.hwigyeom;
const priorRuntime={id:first.id,evaluatorVersion:first.evaluatorVersion,runtime:true,
 asset:'candidates/hwigyeom-mint-1.glb',source:'topview/face-editor/candidates/hwigyeom-mint-1.glb',
 sourceKind:'glb',glbSha256:first.glbSha256,sourceSha256:first.glbSha256,clips:first.clips};
assert.equal(sha256(await read(priorRuntime.source)),first.glbSha256);
assert.equal(hwigyeomBasis(priorRuntime,sha256(Buffer.from(hwigyeomPayload(priorRuntime)))).basisHash,
 JSON.parse(await read('art/characters3d/hwigyeom/release-mint.json')).basisHash);
const c=catalog.hwigyeom={id:HWIGYEOM_ID,evaluatorVersion:old.evaluatorVersion,runtime:true,
 asset:'../assets/characters3d/hwigyeom.glb',source:m.glb,sourceKind:'glb',glbSha256:hash,
 sourceSha256:hash,clips:m.clips,priorRuntime,legacy:old};
const basis=hwigyeomBasis(c,sha256(Buffer.from(hwigyeomPayload(c))));
const src=await readFile(process.argv[2]);
assert.equal(sha256(src),"07e83e5cdf41d4193292afad10194b7a62b6ab003a084af6442597704e4d0283");
const baseline=readGlb(src),release=readGlb(bytes);
const view=(g,i)=>{
 const v=g.document.bufferViews[i];return g.bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);
};
for(const key of ['nodes','skins','animations'])assert.deepEqual(doc[key],baseline.document[key],key);
const streams=new Set([doc.skins[0].inverseBindMatrices]);
for(const a of doc.animations)for(const s of a.samplers){streams.add(s.input);streams.add(s.output);}
for(const i of streams){
 const a=baseline.document.accessors[i],b=doc.accessors[i];
 assert.deepEqual({...a,bufferView:b.bufferView},b);
 assert.deepEqual(view(baseline,a.bufferView),view(release,b.bufferView));
}
const receipt={variant:m.variant,model:m.glb,sha256:hash,bytes:bytes.length,triangles:m.triangles,
 baseCommit:'70be51adcbbaaf4a534df9d0137a2f3842e88ff2',baseGLBSha256:'d9cafb523751b38bc13284f03ee2367005d50913c8e5e39bdaca62f3d2b482d8',
 donor:{publisher:'Mint',url:'https://mint.gg/free-3d-models/southeast-asian-man-head',license:'CC0-1.0',
 sha256:'99eaebe9f5c562ec2be0c8a818e8b482b5410fad5338778e50bceab5caf6268b',used:['upper head geometry','UV','edited diffuse'],excluded:['shirt','lower bust','normal','ORM']},
 previous:{commit:'8ab37483f5a235dd77c5b53b9ea2c93ec6954267',sha256:first.glbSha256},
 gat:{brimRadiusMm:250,opacity:.76,cordRadiusMm:1.39},source:'tools/character-pipeline/hwigyeom_head.py',candidateId:c.id,basisHash:basis.basisHash,
 controls:basis.controls.map(c=>c.id),editableVertices:Object.fromEntries(parts.map(p=>[p.kind,p.positions.length/3])),
 clips:doc.animations.length,channels:doc.animations.reduce((n,c)=>n+c.channels.length,0),joints:doc.skins[0].joints.length,verifiedMotionAndBindAccessors:streams.size};
await write(m.source,receipt);
await write(cp,catalog);
console.log(receipt);
