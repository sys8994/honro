import test from 'node:test';
import assert from 'node:assert/strict';
import {trackStance,stanceSwitch,stanceStow,stanceMotion,stanceLooks,STANCE_SWITCH_SECONDS,STANCE_STOW_SECONDS} from '../src/stance-presence.mjs';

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

test('only 담허 puts the tool away; the others shift their grip', ()=>{
  const s=trackStance(trackStance(null,'u',null,0),'u','blood',1);
  for(const kind of ['hwigyeom','seolo','sodan']){
    let maxStow=0,maxGrip=0;
    for(let t=1;t<3;t+=.01){const m=stanceMotion(kind,s,t);if(!m)continue;maxStow=Math.max(maxStow,m.stow);maxGrip=Math.max(maxGrip,m.regrip);}
    assert.ok(maxStow<.2,kind+' keeps the weapon in hand');
    assert.ok(maxGrip>.99,kind+' turns the grip');
  }
  assert.equal(stanceMotion('hwigyeom',s,2),null,'a regrip is short');
  assert.equal(stanceMotion('damheo',s,1+STANCE_STOW_SECONDS*.48).stow,1);
});
