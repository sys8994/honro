import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {heroes} from '../face-editor/catalog.mjs';
import {f03Basis,f03BasisPayload,f03R6Basis,f03R6BasisPayload,f03R2Basis} from '../face-editor/sodan-f03.mjs';
import {SODAN_USER_PRESET,SODAN_R6_BASIS_HASH} from '../face-editor/sodan-user-preset.mjs';
import {applySodanUserDefault,newSession,commitParameters,visitHistory,validateSession,
  bundleOf,bundleText,validateBundle,migrateV7Session,migrateV7Bundle} from '../face-editor/state.mjs';
import {readDraft,writeDraft} from '../face-editor/session-store.mjs';
import {localBasis} from '../../tools/character-pipeline/hce-assets.mjs';

const source=JSON.parse(await readFile(new URL('../../art/characters3d/sodan/f03-r6/user-face-20261211.json',import.meta.url),'utf8'));
const latest=JSON.parse(await readFile(new URL('../../art/characters3d/sodan/f03-r6/user-face-20261212.json',import.meta.url),'utf8'));
const digest=text=>createHash('sha256').update(text).digest('hex');
const basis=f03Basis(digest(f03BasisPayload()));
const prior=f03R6Basis(digest(f03R6BasisPayload()));
const otherIds=Object.keys(heroes).filter(id=>id!=='sodan');
const bases=new Map([['sodan',basis],...await Promise.all(otherIds.map(async id=>[id,await localBasis(id)]))]);

test('the user default is exactly the 31 uploaded values, while unvisited heroes stay initial',()=>{
  assert.deepEqual(SODAN_USER_PRESET,latest.parameters);
  assert.equal(validateSession(latest,basis),latest);
  assert.equal(latest.history.length,30);
  assert.equal(Object.keys(SODAN_USER_PRESET).length,31);
  assert.equal(prior.basisHash,SODAN_R6_BASIS_HASH);
  assert.equal(validateSession(source,prior),source);
  const sessions=new Map([...bases].map(([id,b])=>[id,newSession(b,27)]));
  const before=new Map(sessions);
  const initial=sessions.get('sodan');
  assert.ok(Object.values(initial.parameters).every(value=>value===0));
  const result=applySodanUserDefault(initial,basis);
  sessions.set('sodan',result);
  assert.deepEqual(result.parameters,latest.parameters);
  assert.equal(result.mode,'adjust');
  assert.deepEqual(result.activeGroups,['headAll']);
  assert.equal(result.history.length,2);
  assert.deepEqual(visitHistory(result,0).parameters,initial.parameters);
  for(const id of otherIds)assert.equal(sessions.get(id),before.get(id),id);
  const bundle=bundleOf(sessions,'sodan',new Set(['sodan']));
  assert.deepEqual(JSON.parse(bundleText(bundle,bases)),bundle);
});

test('restoring the user default respects locks and records a reversible edit',()=>{
  const initial=newSession(basis,21);
  const changed=commitParameters({...initial,lockedIds:['noseBridge']},
    {...initial.parameters,noseBridge:.25,mouthHeight:-.4},'adjust');
  const restored=applySodanUserDefault(changed,basis);
  assert.deepEqual(restored.parameters,{...SODAN_USER_PRESET,noseBridge:.25});
  assert.deepEqual(restored.lockedIds,['noseBridge']);
  assert.equal(restored.history.length,changed.history.length+1);
  assert.deepEqual(visitHistory(restored,changed.cursor).parameters,changed.parameters);
  assert.equal(validateSession(restored,basis),restored);
  assert.equal(applySodanUserDefault(restored,basis).history.length,restored.history.length);
  assert.throws(()=>applySodanUserDefault(newSession(prior,21),prior));
});

test('R6 import preserves all 97 edits and rejects forged old source identities',()=>{
  const before=structuredClone(source);
  assert.equal(source.history.length,97);
  const migrated=migrateV7Session(source,basis);
  assert.deepEqual(migrated,{...source,candidateId:basis.candidateId,
    baseAssetHash:basis.baseAssetHash,basisHash:basis.basisHash});
  assert.deepEqual(source,before);
  assert.equal(validateSession(migrated,basis),migrated);
  assert.equal(migrateV7Session(migrated,basis),migrated);
  for(const key of ['baseAssetHash','basisHash','candidateId'])
    assert.throws(()=>migrateV7Session({...source,[key]:'unrelated-source'},basis),key);
  const locked=structuredClone(source);
  locked.lockedIds=['noseBridge','eyeSpacing'];
  locked.history[locked.cursor].lockedIds=[...locked.lockedIds];
  const lockedMigration=migrateV7Session(locked,basis);
  assert.deepEqual(lockedMigration.lockedIds,locked.lockedIds);
  assert.deepEqual(lockedMigration.history,locked.history);
  assert.deepEqual(lockedMigration.parameters,locked.parameters);
});

test('a four-character R6 import changes only Sodan source identity',()=>{
  const sessions=new Map([['sodan',source],...otherIds.map((id,i)=>{
    const b=bases.get(id),initial=newSession(b,i+10);
    const control=b.controls.find(c=>!c.discrete&&(c.min??-1)<=.2&&(c.max??1)>=.2);
    assert.ok(control,id);
    return [id,commitParameters({...initial,lockedIds:[control.id]},
      {...initial.parameters,[control.id]:.2},'adjust')];
  })]);
  const oldBases=new Map(bases);oldBases.set('sodan',prior);
  const bundle=bundleOf(sessions,'sodan',new Set(Object.keys(heroes)));
  validateBundle(bundle,oldBases);
  const migrated=migrateV7Bundle(bundle,bases);
  for(const id of otherIds)assert.equal(migrated.sessions[id],bundle.sessions[id],id);
  assert.deepEqual(migrated.visited,bundle.visited);
  assert.equal(migrated.sessions.sodan.history.length,97);
  assert.deepEqual(JSON.parse(bundleText(migrated,bases)),migrated);
  const forged=structuredClone(bundle);
  forged.sessions.sodan.basisHash='wrong-old-basis';
  assert.throws(()=>migrateV7Bundle(forged,bases));
});

function memoryStore(){
  const values=new Map();
  return {values,transaction(){
    const transaction={objectStore(){return {
      get(key){const request={};queueMicrotask(()=>{request.result=values.get(key);request.onsuccess();});return request;},
      put(value,key){values.set(key,value);queueMicrotask(()=>transaction.oncomplete());}
    };}};
    return transaction;
  }};
}

test('new default drafts leave R6, V7 and legacy drafts readable in their own routes',async()=>{
  const db=memoryStore();
  db.values.set('four-characters-sodan-f03-r6','saved R6 edits');
  await writeDraft(db,'saved V7 edits',false);
  await writeDraft(db,'saved legacy edits',true);
  await writeDraft(db,'new user default');
  assert.equal(await readDraft(db),'new user default');
  assert.equal(await readDraft(db,'f03'),'new user default');
  assert.equal(await readDraft(db,'r6'),'saved R6 edits');
  assert.equal(await readDraft(db,'v7'),'saved V7 edits');
  assert.equal(await readDraft(db,'legacy'),'saved legacy edits');
  assert.equal(await readDraft(db,false),'saved V7 edits');
  assert.equal(await readDraft(db,true),'saved legacy edits');
  assert.equal(db.values.size,4);
});

test('R2 drafts migrate with history and locks intact',()=>{
  const previous=f03R2Basis('bdbf4512951e0c0a21dc82a6f42b504b56c2748a7916f990cd3bc1bc89e68c63');
  const initial=applySodanUserDefault(newSession(previous,42),previous);
  const edited=commitParameters({...initial,lockedIds:['noseBridge']},{...initial.parameters,chinWidth:.2},'adjust');
  const next=migrateV7Session(edited,basis);
  assert.deepEqual(next,{...edited,candidateId:basis.candidateId,baseAssetHash:basis.baseAssetHash,basisHash:basis.basisHash});
  assert.throws(()=>migrateV7Session({...edited,baseAssetHash:'forged'},basis));
});

test('first R3 preflight drafts migrate to final R3 surface without losing coefficients',()=>{
  const previous={...basis,basisHash:'5191157163f728235e1a7b96f0e578e5a5ae00fdbde8a8a3a589727c7481175a'};
  const initial=applySodanUserDefault(newSession(previous,43),previous);
  const next=migrateV7Session(initial,basis);assert.deepEqual(next,{...initial,basisHash:basis.basisHash});
});
