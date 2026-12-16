import test from 'node:test';
import assert from 'node:assert/strict';
import {trackStance,stanceSwitch,stanceStow,stanceLooks,STANCE_SWITCH_SECONDS,STANCE_STOW_SECONDS} from '../src/stance-presence.mjs';

test('a stance switch plays only for the same companion and ends cleanly', ()=>{
  let s=trackStance(null,'p-knight',null,10);
  assert.equal(stanceSwitch(s,10),null);
  s=trackStance(s,'p-knight','blood',11);
  assert.equal(s.from,null);assert.equal(s.id,'blood');
  assert.equal(stanceSwitch(s,11),0);
  assert.equal(stanceStow(s,11+STANCE_STOW_SECONDS*.48).stow,1,'the weapon is fully put away midway');
  assert.equal(stanceStow(s,11+STANCE_STOW_SECONDS*.3).from,null,'and the body holds the stance it left until then');
  assert.equal(stanceStow(s,11+STANCE_STOW_SECONDS),null,'and taken out again at the end');
  assert.equal(STANCE_SWITCH_SECONDS<STANCE_STOW_SECONDS,true);
  assert.equal(trackStance(s,'p-knight','blood',12),s,'no change keeps the state');
  const other=trackStance(s,'p-archer','focus',12);
  assert.equal(stanceSwitch(other,12),null,'a new companion shows its stance at once');
});

test('every companion stance has a strong guide colour distinct from the others', ()=>{
  const colours=Object.values(stanceLooks).map(l=>l.guide);
  assert.equal(new Set(colours).size,4);
  for(const look of Object.values(stanceLooks))assert.ok(look.name.length===2);
});
