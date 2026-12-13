import {test} from 'node:test';
import assert from 'node:assert/strict';
import {C} from './skill-preview-fixture.mjs';
import {validate} from '../../tools/sfx/registry-check.mjs';
import {skillAudioSources} from '../../shared/build.mjs';

test('the audit rejects gaps, orphan assets, unknown references, silent conflicts and accidental sharing',async()=>{
  const bank=await skillAudioSources(),check=()=>validate(C,bank);
  assert(check().size>0);
  function reject(obj,key,value,why){
    const old=obj[key];
    try{
      if(value===undefined)delete obj[key];else obj[key]=value;
      assert.throws(check,why);
    }finally{
      if(old===undefined)delete obj[key];else obj[key]=old;
    }
  }
  const p=C.PLAYER_SKILL_AUDIO;
  reject(p,'A05',undefined,/active skills/);
  reject(bank,'ghostAsset',{},/orphan bank/);
  reject(bank,'bow_release',undefined,/unknown asset/);
  reject(p.A05.events.launch,'recipe','unknown',/unknown recipe/);
  reject(p.A05,'quiet',{hit:'conflict'},/contradictory silence/);
  reject(C.SFX_RECIPES,'bow.speed',C.SFX_RECIPES['bow.distance'],/unintended shared/);
  reject(p.O01.events.launch,'policy','contact',/lost single bell/);
  assert(check().size>0);
});

test('every active gesture has an audible contour, independent of charge and faction',()=>{
  const ids=Object.keys(C.PLAYER_SKILL_AUDIO),identities=new Set();
  assert.deepEqual(Object.keys(C.GESTURES).sort(),ids.sort());
  for(const skill of ids){
    const phase=C.gesturePhase(skill);
    const resolve=rank=>C.skillAudioCue({skill,phase,rank,strength:.5});
    const a=resolve(1),b=resolve(8);
    assert(a.hz!==b.hz,skill+' rank');
    assert(a.tail!==C.skillAudioCue({skill,phase,rank:1,strength:1}).tail,skill+' strength');
    const key=[a.asset,a.tail,a.eq,a.hz].join('/');
    assert(!identities.has(key),skill+' duplicate gesture');identities.add(key);
  }
  assert.equal(new Set(['A01','M01','S00','O01'].map(id=>C.chargeTone(id,.8).eq)).size,4);
});

import {receipt,required,identityIssues,regionReady,sceneReview} from '../../tools/sfx/review.mjs';
import {ENVIRONMENT_SFX as env} from '../src/ui2-rest-audio.mjs';
import {act1Cutscenes} from '../src/act1-cutscenes.mjs';

test('removing a start, flight, reflection, scene or region reopens review',()=>{
  const key='M11.reflect';
  const trace={receipts:new Set([key]),started:new Set([key]),confirmed:new Set(),merged:new Set()};
  assert(receipt(trace,key));trace.started.delete(key);assert(!receipt(trace,key));
  const p=structuredClone(C.PLAYER_SKILL_AUDIO.M11),mode=C.SKILLS.M11.mode;
  assert.deepEqual(required(p,mode),[]);
  delete p.events.reflect;delete p.events.flight;
  assert.deepEqual(required(p,mode),['flight','reflect']);
  assert.equal(identityIssues(C).size,0);
  const bad={...C,skillAudioCue:e=>C.skillAudioCue({...e,skill:e.skill==='A01'?'A02':e.skill})};
  assert(identityIssues(bad).has('A01'));
  assert(regionReady(env,3));
  assert(!regionReady({...env,regions:{}},3));
  assert(sceneReview(C,'03-2',act1Cutscenes['03-2']));
  assert(!sceneReview(C,'03-2',{beats:[]}));
  assert(!sceneReview(C,'11-1',{beats:[]}));
  assert(!sceneReview(C,'05-3',{beats:[{sound:'absent'}]}));
  assert(sceneReview(C,'02-2',act1Cutscenes['02-2']));
});
