import test from 'node:test';
import assert from 'node:assert/strict';
import {toolSwap,trackStance,stanceSwitch,stanceStow,stanceMotion,stanceLooks,STANCE_SWITCH_SECONDS,STANCE_STOW_SECONDS} from '../src/stance-presence.mjs';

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

test('a change of art under the same aim puts one tool away before the next is taken out', ()=>{
  let s=toolSwap(null,'damheo','GourdDraw',0),last=0;
  assert.equal(s.stow,0,'the first aim draws as it always did');
  const seen=[];
  for(let t=1;t<2.2;t+=1/60){
    s=toolSwap(s,'damheo','StakeDraw',t);seen.push(s);
    assert.ok(Math.abs(s.stow-last)<.12,'the arm does not jump');last=s.stow;
  }
  const turn=seen.findIndex(x=>x.clip==='StakeDraw');
  assert.equal(seen[turn].stow,1,'the tool changes only once it is put away');
  assert.equal(seen[turn-1].clip,'GourdDraw');
  assert.equal(s.stow,0);assert.equal(s.clip,'StakeDraw');
  // Changed back halfway down: on from where the hand is.
  s=toolSwap(toolSwap(null,'damheo','GourdDraw',0),'damheo','StakeDraw',1);s=toolSwap(s,'damheo','StakeDraw',1.2);
  const back=toolSwap(s,'damheo','GourdDraw',1.2);
  assert.ok(Math.abs(back.stow-s.stow)<1e-6);
  assert.equal(toolSwap(s,'seolo','Draw',2).stow,0,'others keep what they hold');
});
