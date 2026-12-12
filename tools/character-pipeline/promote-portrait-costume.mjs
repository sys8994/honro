// Assemble both releases from pinned inputs. The Sodan face stays in the
// same 31-control basis. Use her original compressed game animation tracks.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {readGlb,sha256} from './face-lite-glb.mjs';
import {keepShippedMotion} from './sodan-shipped-motion.mjs';
import {neutralSodanGlb,bakeF03Glb} from '../../topview/face-editor/sodan-f03.mjs';
import {SODAN_USER_PRESET} from '../../topview/face-editor/sodan-user-preset.mjs';
import {seoloRuntimePayload} from '../../topview/face-editor/seolo-runtime.mjs';
const [inputs,output]=process.argv.slice(2);
const stamp='20261213',mp='topview/assets/characters3d/manifest.json',cp='topview/face-editor/candidates.json';
const manifest=JSON.parse(await readFile(mp)),catalog=JSON.parse(await readFile(cp));
const json=x=>JSON.stringify(x,null,2)+'\n';
const pending=new Map();
function bytes(asset,i){
 const v=asset.document.bufferViews[asset.document.accessors[i].bufferView];
 const b=v.extensions?.EXT_meshopt_compression??v;
 assert.equal(b.buffer,0);
 const start=b.byteOffset??0;
 return asset.bin.subarray(start,start+b.byteLength);
}
for(const id of ['seolo','sodan']){
 const m=manifest[id],c=catalog[id],oldBytes=await readFile(join(inputs,id+'.glb')),previous=readGlb(oldBytes);
 const oldHash=sha256(oldBytes);
 assert.equal(oldHash,id==='seolo'?'e5446616db13e5bffc4cf3aa1602fce38983ded255b1e3af077f3c0bcbd40222':'872b77a84231ed8a7b4443a7f287db928f20d22274b28c13881a129d8b92e59e');
 const seolo=id==='seolo';
 const prepared=await readFile(join(output,seolo?'seolo.glb':'finish.glb'));
 const next=seolo?prepared:keepShippedMotion(Buffer.from(bakeF03Glb(prepared,SODAN_USER_PRESET)),oldBytes);
 const hash=sha256(next),raw=readGlb(next),d=raw.document,o=previous.document;
 assert([oldHash,hash].includes(sha256(await readFile(m.glb))),'Competing character update');
 assert([oldHash,hash].includes(m.glbSha256));
 assert.deepEqual(d.nodes,o.nodes);
 assert.deepEqual(d.skins,o.skins);
 assert.deepEqual(bytes(raw,d.skins[0].inverseBindMatrices),bytes(previous,o.skins[0].inverseBindMatrices));
 let streams=0;
 assert.equal(d.animations.length,o.animations.length);
 for(const [i,clip] of d.animations.entries()){
   const prior=o.animations[i];
   assert.equal(clip.name,prior.name);
   assert.deepEqual(clip.channels,prior.channels);
   assert.equal(clip.samplers.length,prior.samplers.length);
   for(const [j,s] of clip.samplers.entries()){
     assert.equal(s.interpolation,prior.samplers[j].interpolation);
     for(const k of ['input','output']){
       assert.deepEqual(bytes(raw,s[k]),bytes(previous,prior.samplers[j][k]));
       streams++;
     }
   }
 }
 for(const [mesh,part] of seolo?[[2,1],[2,3]]:[[4,2],[4,4]]){
   const p=d.meshes[mesh].primitives[part],q=o.meshes[mesh].primitives[part];
   assert.deepEqual(bytes(raw,p.indices),bytes(previous,q.indices));
   for(const k of ['JOINTS_0','WEIGHTS_0','TEXCOORD_0',...(seolo?[]:['POSITION','NORMAL'])]){
     if(q.attributes[k]!==undefined)assert.deepEqual(bytes(raw,p.attributes[k]),bytes(previous,q.attributes[k]));
   }
 }
 const record='art/characters3d/'+id+'/release-portrait-'+stamp+'.json';
 const receipt={character:id,baseCommit:'b85dcd483e8e5e7c3b999cc7d0e505d68d4cd34f',inputSha256:oldHash,
  portrait:'art/portraits/approved-v1/'+(seolo?'seoro':'sodan')+'.png',
  sheet:'tools/party-forge/references/260916_'+(seolo?'설오':'소단')+'_캐릭터시트.png',
  source:'tools/character-pipeline/portrait_costume.py',glb:m.glb,sha256:hash,bytes:next.length,
  triangles:d.meshes.flatMap(x=>x.primitives).reduce((n,p)=>n+d.accessors[p.indices].count/3,0),
  clips:d.animations.length,joints:d.skins[0].joints.length,matchingSamplerStreams:streams};
 Object.assign(m,{variant:id+'-portrait-'+stamp,model:m.glb,triangles:receipt.triangles,glbSha256:hash});
 if(seolo){
   m.sha256=hash;m.source=record;
   Object.assign(c,{glbSha256:hash,sourceSha256:hash,portraitRevision:1});
   receipt.basisHash=sha256(Buffer.from(seoloRuntimePayload(c)));
   receipt.previousSource='art/characters3d/seolo/release-adjustable-nape-20261212.json';
 }else{
   const neutral=neutralSodanGlb(next);
   assert.equal(sha256(bakeF03Glb(neutral,SODAN_USER_PRESET)),hash,'Exact game export');
   assert.deepEqual(JSON.parse(await readFile(m.source)).parameters,SODAN_USER_PRESET);
   Object.assign(c,{finishAsset:'../assets/characters3d/sodan.glb',embeddedNeutral:true,finishSha256:hash,neutralSha256:sha256(neutral),clips:m.clips});
   m.geometry.sockets.sha256=hash;
   receipt.preset=m.source;receipt.neutralSha256=c.neutralSha256;
 }
 pending.set(m.glb,next);pending.set(record,json(receipt));console.log(receipt);
}
pending.set(mp,json(manifest));pending.set(cp,json(catalog));
for(const [name,data] of pending)await writeFile(name,data);
const run=(...args)=>execFileSync(process.execPath,args,{maxBuffer:16*1024*1024});
for(const id of ['seolo','sodan'])run('topview/tools/sample-actor-geometry.mjs','--model',id);
const table='topview/src/seolo-launch-sockets.mjs';
const sampled=run('tools/character-pipeline/sample_seolo_launch.mjs',manifest.seolo.glb);
const withoutHash=s=>s.toString().replace(/[a-f0-9]{64}/g,'HASH');
assert.equal(withoutHash(sampled),withoutHash(await readFile(table)));
await writeFile(table,sampled);
run('topview/tools/build-actor-geometry.mjs','--check');
