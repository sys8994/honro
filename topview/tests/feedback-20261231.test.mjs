// Play feedback of 2026-12-31: whom a foe looks at, what the lens opens, the order of the party.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {at,enemyTurn,field,read} from './enemy-field-fixture.mjs';
import {C} from './monster-ai-fixture.mjs';
import {bodyHidden} from '../src/world3d-camera-cutaway.mjs';

const off=(q,u,v)=>{
  const a=at(q,u),b=at(q,v),d=Math.hypot(b.x-a.x,b.y-a.y),h=u.tvHeading;
  return Math.acos(Math.min(1,((b.x-a.x)*h.x+(b.y-a.y)*h.y)/d))*180/Math.PI;
};

test('a foe looks at whom it attacks, an escort as much as a companion, and ends its turn facing them',()=>{
  // The companion stands nearer; the order is to go for the escort on the other side.
  const q=field([['hound',12,12]],{heroes:[['archer',15,12],['mage',4,12]]});
  const escort=q.party[1];
  Object.assign(escort,{side:2,honroAlly:true,honroCivilian:true});
  Object.assign(q.foe,{honroTargetId:escort.id,honroTargetUntil:99});
  enemyTurn(q,2);
  assert.equal(q.foe.tvPrey,escort.id);
  assert.equal(q.e.preyOf(q.foe),escort);
  assert.ok(off(q,q.foe,escort)<1,'the body rests toward the escort');
  // Turned away by a rush, it comes back to its prey when the action ends.
  q.e.face(q.foe,0,1);q.e.facePrey(q.foe);
  assert.ok(off(q,q.foe,escort)<1);
  // An announced blow keeps the way it was aimed.
  q.e.face(q.foe,0,1);q.foe.honroMonsterWindup={};q.e.facePrey(q.foe);
  assert.ok(off(q,q.foe,escort)>45);
  delete q.foe.honroMonsterWindup;
  // Once the prey is gone the eyes go to whoever is left.
  escort.dead=true;escort.hp=0;
  assert.equal(q.e.preyOf(q.foe),q.hero);
});

test('the lens opens a hole only for a body that is really lost',()=>{
  const eye={x:0,y:-5,z:3},foot={x:0,y:0,z:0};
  assert.equal(bodyHidden(()=>false,eye,foot,1.7),false);
  assert.equal(bodyHidden(()=>true,eye,foot,1.7),true);
  assert.equal(bodyHidden(p=>Math.abs(p.x)<.1,eye,foot,1.7),false,'a post before the middle');
  assert.equal(bodyHidden(p=>p.z<1.2,eye,foot,1.7),true,'a wall to the chest, only the head over it');
  assert.equal(bodyHidden(p=>p.z<.8,eye,foot,1.7),false,'a low wall');
});

test('a new order moves the people shown and leaves the others where they were',()=>{
  const context={HONRO_CORE:C,HONRO_CONTENT:{hero:{}}};context.globalThis=context;
  vm.runInNewContext(read('shared/runtime/player-turn-order.js'),context);
  const O=context.HonroPlayerTurnOrder,[a,b,c,d]=C.DEFAULT_PLAYER_TURN_ORDER;
  const profile={playerTurnOrder:[a,b,c,d],recruited:[a,c,d]};
  assert.deepEqual([...O.reordered(profile,d,a)],[d,b,a,c]);
  let saved=0;const app={screen:'camp',profile,persist(){saved++;}};
  assert.equal(O.commit(app,O.reordered(profile,d,a)),true);
  assert.equal(O.commit(app,O.order(profile)),false);
  assert.equal(saved,1);
});

test('the eye view and the shoulder view draw one and the same guide, never thinner',async()=>{
  const view=(await import('node:fs')).readFileSync(new URL('../src/world3d-view.mjs',import.meta.url),'utf8');
  const look=view.slice(view.indexOf('const ribbon='),view.indexOf('guideStyle='));
  for(const key of ['width','minAngle','alpha','shade'])assert.equal((look.match(new RegExp(key+':[^,}]*','g'))??[]).some(v=>v.includes('focus')),false,key);
});
