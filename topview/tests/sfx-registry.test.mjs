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
