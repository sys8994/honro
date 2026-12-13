import {hwigyeomBasis,readHwigyeom,bakeHwigyeom,hwigyeomPayload} from '../face-editor/hwigyeom-runtime.mjs';
// Joint release gate. HCE's default appearance must come from the shipping asset.
// All four heroes are synchronized; any future mismatch must be pinned here as
// explicit debt, never shipped on one side alone.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {readSeoloRuntimeGlb} from '../face-editor/seolo-runtime.mjs';
import {bakeDamheoRuntimeGlb,damheoRuntimeBasis,damheoRuntimePayload,readDamheoRuntimeGlb} from '../face-editor/damheo-runtime.mjs';
import {neutralSodanGlb,bakeF03Glb} from '../face-editor/sodan-f03.mjs';
import {SODAN_USER_PRESET} from '../face-editor/sodan-user-preset.mjs';

const root=new URL('../../',import.meta.url);
const read=p=>readFile(new URL(p,root));
const sha=b=>createHash('sha256').update(b).digest('hex');
const pending=Object.freeze({});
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
   if(id==='damheo'){
    const basis=damheoRuntimeBasis(c,sha(Buffer.from(damheoRuntimePayload(c))));
    assert.equal(readDamheoRuntimeGlb(shipping).parts.length,4,'Damheo HCE surfaces');
    assert.equal(sha(bakeDamheoRuntimeGlb(shipping,Object.fromEntries(basis.controls.map(x=>[x.id,0])))),c.glbSha256,'Damheo reset GLB');
    assert.deepEqual(c.clips,m.clips,'Damheo HCE clips');
    assert.equal(sha(await read('topview/face-editor/'+c.legacy.asset)),c.legacy.glbSha256,'Damheo previous editor kept');
   }
   if(id==='seolo'){const parsed=readSeoloRuntimeGlb(shipping);assert.equal(parsed.parts.find(x=>x.kind==='hair').position.values.length/3,c.hairCount??8653,'Seolo HCE hair layout');assert.equal(!!parsed.parts.find(x=>x.kind==='hair').napeMorph,!!c.napeControl,'Seolo HCE nape control registration');}
   receipt[id]='exact same GLB';continue;
  }
  if(id==='sodan'&&c.finishAsset){
   assert.equal(new URL(c.finishAsset,new URL('topview/face-editor/',root)).href,new URL(m.glb,root).href,'Sodan shipping URL');
   assert.equal(c.embeddedNeutral,true);
   assert.equal(c.finishSha256,m.glbSha256);
   assert.deepEqual(c.clips,m.clips);
   const preset=JSON.parse(await read(m.source));assert.deepEqual(preset.parameters,SODAN_USER_PRESET);
   const neutral=neutralSodanGlb(shipping);
   assert.equal(sha(neutral),c.neutralSha256);
   assert.equal(sha(bakeF03Glb(neutral,SODAN_USER_PRESET)),m.glbSha256,'Sodan preset must reproduce entire shipping GLB');
   receipt[id]='exact same GLB';continue;
  }
  assert(pending[id],id+' has no synchronized HCE default');
  assert.deepEqual([m.glbSha256,c.glbSha256],pending[id],id+' historical mismatch changed: synchronize editor and game before release');
  assert.equal(sha(await read('topview/face-editor/'+c.asset)),c.glbSha256);
  receipt[id]='unchanged historical editor; synchronization debt';
 }
 return receipt;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(await checkHceGameDefaults());
