import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {localBasis} from '../../tools/character-pipeline/hce-assets.mjs';
import {bundleOf,commitParameters,draftScopes,migrateV7Bundle,newSession,visitHistory} from '../face-editor/state.mjs';

test('CHAR-FINAL accepts both prior four-hero drafts and preserves redo, locks and visited heroes',async()=>{
 const ids=['seolo','damheo','hwigyeom','sodan'];
 const bases=new Map(await Promise.all(ids.map(async id=>[id,await localBasis(id)])));
 const prior=[
  ['60bbce6b64ebba2971445cec25c87b3153bdd25c17f3a43bc0f78c95db84e643','181b8793d7220a2b1170976c85fa24218393286aad6c417fa77016c8b795e07c'],
  ['086a8ba3c8eadbadb657b85c7dfbd535ed15a8962a8e3558cb8e4f034f759513','f60990e6cceac6d930760b5aa27fe6659e72263f91b7db1b1624d648b3ae5e68'],
  ['6a5bae0643f84eed103dba4cdfb98b7e948e35cc906f9daec40433a5b4d5cd09','54a09687854b3840422878e01cba4ab2b329ac944791145d5c6ec3f889602c70']
 ];
 const sessions=new Map(ids.map((id,i)=>{
  const basis=bases.get(id),key=basis.controls[0].id;
  let s=newSession(basis,i);
  if(i<3){
   s=commitParameters({...s,lockedIds:[basis.controls[1].id]},{...s.parameters,[key]:.24},'adjust');
   s=visitHistory(commitParameters(s,{...s.parameters,[key]:-.15},'adjust'),1);
  }
  return [id,s];
 }));
 const expected=bundleOf(sessions,'seolo',new Set(ids.slice(0,3))),old=structuredClone(expected);
 for(const [i,[baseAssetHash,basisHash]] of prior.entries())Object.assign(old.sessions[ids[i]],{baseAssetHash,basisHash});
 const scope=s=>'seolo-runtime-'+s.seolo.baseAssetHash+':hwigyeom-'+s.hwigyeom.baseAssetHash+':damheo-'+s.damheo.baseAssetHash;
 const current=scope(expected.sessions),previous=scope(old.sessions);
 const phase1=structuredClone(expected);
 for(const id of ids.slice(0,3)){
  const path=new URL('../../art/characters3d/'+id+'/release-char-final.json',import.meta.url);
  const {sha256:baseAssetHash,basisHash}=JSON.parse(await readFile(path));
  Object.assign(phase1.sessions[id],{baseAssetHash,basisHash});
 }
 const polished=JSON.parse(await readFile(new URL('../../art/characters3d/seolo/release-nape-seam-20261216.json',import.meta.url))).source;
 const last=structuredClone(expected);
 for(const id of ids.slice(0,3)){
  const path=new URL('../../art/characters3d/'+id+'/release-character-opt.json',import.meta.url);
  const {inputSha256:baseAssetHash,previousBasisHash:basisHash}=JSON.parse(await readFile(path));
  Object.assign(last.sessions[id],{baseAssetHash,basisHash});
 }
 const drape=structuredClone(expected);
 for(const id of ['damheo','hwigyeom']){
  const {inputSha256:baseAssetHash,previousBasisHash:basisHash}=JSON.parse(await readFile(new URL('../../art/characters3d/'+id+'/release-coat-drape.json',import.meta.url)));
  Object.assign(drape.sessions[id],{baseAssetHash,basisHash});
 }
 assert.deepEqual(migrateV7Bundle(drape,bases),expected);
 // His chosen brow and mouth became the model's own: an older draft has them taken off, and a chosen face comes out plain.
 const {face}=JSON.parse(await readFile(new URL('../../art/characters3d/seolo/release-field-fit.json',import.meta.url))),fitted=structuredClone(expected);
 const limits=new Map(bases.get('seolo').controls.map(c=>[c.id,c]));
 for(const {parameters} of [...new Set([fitted.sessions.seolo,...fitted.sessions.seolo.history].map(row=>row.parameters))].map(parameters=>({parameters})))for(const [id,value] of Object.entries(face)){
  const {min=-1,max=1}=limits.get(id);
  if(parameters[id])parameters[id]=Math.round(Math.max(min,Math.min(max,parameters[id]-value))*1e4)/1e4;
 }
 const cervical=JSON.parse(await readFile(new URL('../../art/characters3d/seolo/release-cervical.json',import.meta.url)));
 // Before his clothes were cut closer (release-field-fit.json).
 const cut=structuredClone(drape);
 Object.assign(cut.sessions.seolo,{baseAssetHash:cervical.sha256,basisHash:cervical.basisHash});
 assert.deepEqual(migrateV7Bundle(cut,bases),fitted);
 const opt=structuredClone(drape);
 Object.assign(opt.sessions.seolo,{baseAssetHash:cervical.inputSha256,basisHash:cervical.previousBasisHash});
 assert.deepEqual(migrateV7Bundle(opt,bases),fitted);
 const beforeOpt=scope(last.sessions),beforeSeam=beforeOpt.replace(last.sessions.seolo.baseAssetHash,polished);
 assert.deepEqual(migrateV7Bundle(last,bases),fitted);
 // Repainted faces and the robe's lining, newest first: every set of heroes that was ever current is looked up.
 const since=draftScopes(bases,current).slice(1,3);
 for(const old of since)assert.ok(old.startsWith('seolo-runtime-'+expected.sessions.seolo.baseAssetHash)&&old!==current);
 assert.deepEqual(draftScopes(bases,current),[current,...since,scope(drape.sessions),scope(cut.sessions),scope(opt.sessions),beforeOpt,beforeSeam,scope(phase1.sessions),previous,previous.replace(prior[0][0],bases.get('seolo').compatiblePortrait.baseAssetHash)]);
 assert.deepEqual(migrateV7Bundle(phase1,bases),fitted);
 assert.deepEqual(migrateV7Bundle(old,bases),fitted);
 for(const bundle of [last,phase1,old])for(const id of ids.slice(0,3)){
  const forged=structuredClone(bundle);
  forged.sessions[id].basisHash=bases.get(id).basisHash;
  assert.throws(()=>migrateV7Bundle(forged,bases));
 }
 assert.equal(scope(old.sessions),previous);
 let chosen=newSession(bases.get('seolo'),1);
 chosen=commitParameters(chosen,{...chosen.parameters,...face},'adjust');
 const {seolo}=migrateV7Bundle({...cut,sessions:{...cut.sessions,seolo:{...chosen,baseAssetHash:cervical.sha256,basisHash:cervical.basisHash}}},bases).sessions;
 for(const id of Object.keys(face))assert.equal(seolo.parameters[id],0,id);
});
