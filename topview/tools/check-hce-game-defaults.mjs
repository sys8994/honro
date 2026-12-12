import {hwigyeomBasis,readHwigyeom,bakeHwigyeom,hwigyeomPayload} from '../face-editor/hwigyeom-runtime.mjs';
// Joint release gate. HCE's default appearance must come from the shipping asset.
// The one remaining historical editor is explicitly pinned migration debt, not
// permission to ship either side of a new visual revision independently.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {readSeoloRuntimeGlb} from '../face-editor/seolo-runtime.mjs';
import {bakeF03Glb} from '../face-editor/sodan-f03.mjs';
import {SODAN_USER_PRESET} from '../face-editor/sodan-user-preset.mjs';

const root=new URL('../../',import.meta.url);
const read=p=>readFile(new URL(p,root));
const sha=b=>createHash('sha256').update(b).digest('hex');
function chunks(b){const n=b.readUInt32LE(12);return {doc:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n)};}
const pending=Object.freeze({
 damheo:['49c63cd1f68cfc9a45a1c7694cb52dc9776e50d7d6fece9c66e77e782bc0f0ae','57e9308c34953c68747d2a00ea7fd4ab0b2547968e626682f52f6d638f2cd067']
});
export async function checkHceGameDefaults(){
 const catalog=JSON.parse(await read('topview/face-editor/candidates.json')),game=JSON.parse(await read('topview/assets/characters3d/manifest.json'));
 const receipt={};
 for(const id of ['seolo','hwigyeom','damheo','sodan']){
  const c=catalog[id],m=game[id],shipping=await read(m.glb);assert.equal(sha(shipping),m.glbSha256,id+' shipping manifest hash');
  if(c.runtime){
   assert.equal(new URL(c.asset,new URL('topview/face-editor/',root)).href,new URL(m.glb,root).href,id+' must share the same runtime URL');
   assert.equal(c.glbSha256,m.glbSha256,id+' HCE and runtime hashes');assert.equal(c.sourceSha256,m.glbSha256,id+' source hash');
   if(id==='hwigyeom'){
    const basis=hwigyeomBasis(c,sha(Buffer.from(hwigyeomPayload(c))));
    const parsed=readHwigyeom(shipping);
    assert.ok(parsed.parts.some(p=>p.kind==='brim'));
    const first=c.priorRuntime;
    assert.equal(sha(await read(first.source)),first.glbSha256);
    assert.equal(hwigyeomBasis(first,sha(Buffer.from(hwigyeomPayload(first)))).archivedHwigyeom,true);
    assert.ok(parsed.parts.find(p=>p.kind==='hair').extras.nape.length);
    assert.equal(sha(bakeHwigyeom(shipping,Object.fromEntries(basis.controls.map(x=>[x.id,0])))),c.glbSha256,'Hwigyeom reset GLB');
   }
   if(id==='seolo'){const parsed=readSeoloRuntimeGlb(shipping);assert.equal(parsed.parts.find(x=>x.kind==='hair').position.values.length/3,c.hairCount??8653,'Seolo HCE hair layout');assert.equal(!!parsed.parts.find(x=>x.kind==='hair').napeMorph,!!c.napeControl,'Seolo HCE nape control registration');}
   receipt[id]='exact same GLB';continue;
  }
  if(id==='sodan'&&c.finishAsset){
   const base=await read('topview/face-editor/'+c.finishAsset);assert.equal(sha(base),c.finishSha256);
   const preset=JSON.parse(await read(m.source));assert.deepEqual(preset.parameters,SODAN_USER_PRESET);
   const approved=chunks(Buffer.from(bakeF03Glb(base,SODAN_USER_PRESET))),actual=chunks(shipping);
   for(const key of ['meshes','skins','materials','images','textures'])assert.deepEqual(actual.doc[key],approved.doc[key],id+' default appearance '+key);
   assert.deepEqual(actual.bin.subarray(0,approved.bin.length),approved.bin,id+' evaluated default geometry/material/skin bytes');
   receipt[id]='same evaluated default appearance; original shipping animation package';continue;
  }
  assert(pending[id],id+' has no synchronized HCE default');
  assert.deepEqual([m.glbSha256,c.glbSha256],pending[id],id+' historical mismatch changed: synchronize editor and game before release');
  assert.equal(sha(await read('topview/face-editor/'+c.asset)),c.glbSha256);
  receipt[id]='unchanged historical editor; synchronization debt';
 }
 return receipt;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(await checkHceGameDefaults());
