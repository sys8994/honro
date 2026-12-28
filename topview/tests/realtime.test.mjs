import test from 'node:test';
import assert from 'node:assert/strict';
import {C,arena} from './monster-ai-fixture.mjs';
import {Realtime} from '../src/realtime.mjs';

const step=1/30;
function field(kind='hound',at={x:7,y:12}){
  const q=arena(kind),{e,b,hero,foe,scale}=q;
  const mate=C.makeUnit('knight',0,14*scale,12*scale,{id:'p-knight',hp:2000,maxHp:2000,loadout:['S00']});
  mate.y+=mate.h*.5;b.units.push(mate);
  const place=(u,x,y)=>e.worldBodies.place(u,{x,y,z:0},true);
  e.worldBodies.get(mate);place(foe,at.x,at.y);place(hero,14,12);
  hero.loadout=['O01'];hero.ranks={O01:1};
  b.practiceCombat=false;b.mode='campaign';
  for(let i=0;i<10;i++)e.stepWorldBodies(step);
  const seen=[],rt=new Realtime(e,{onExchange:x=>seen.push(x.to.id)});
  const run=(seconds,each)=>{for(let i=0;i<seconds/step;i++){each?.(i*step);e.tick(step);}};
  const pos=u=>e.worldBodies.get(u).position;
  return {...q,rt,mate,run,pos,seen,gap:()=>Math.hypot(pos(hero).x-pos(foe).x,pos(hero).y-pos(foe).y)};
}
const shoot=({e},u=e.active)=>e.fire('O01',180,.6,false,undefined,8);

test('시전과 회복은 턴 없이 이어진다',()=>{
  const q=field('hound',{x:26,y:22}),{e,b}=q;
  q.foe.awake=false;
  assert.ok(shoot(q));
  assert.equal(shoot(q),false,'a second cast waits for the recovery');
  const x=q.pos(q.hero).x;
  q.run(.4,()=>e.moveVector(1,0,step));
  assert.ok(q.pos(q.hero).x>x+.2,'the hero walks through the recovery');
  q.run(.8);
  assert.ok(shoot(q));
  assert.equal(b.phase,'aim');assert.equal(b.side,0);assert.equal(b.round,1);
});

test('적은 주인공이 움직이는 동안 다가와 공격하고, 맞은 뒤에도 제 속도로 걷는다',()=>{
  const q=field(),{b,hero,foe}=q,hp=hero.hp,far=q.gap();
  q.run(1);
  const body=foe.hpx,near=q.gap();
  assert.ok(near<far-1,'closes in at once');
  // Knocked while walking: the turn game would now make every step wait for a full rest.
  body.cause={owner:hero.id,skill:'O01',shot:1};
  q.run(.7);
  assert.ok(near-q.gap()>.6,`keeps its pace (${(near-q.gap()).toFixed(2)} m)`);
  q.run(8);
  assert.ok(hero.hp<hp,'attacks land in the same time as the hero acts');
  assert.equal(b.phase,'aim');
});

test('교체는 자리와 걸음을 잇고, 벤치의 동료는 맞지 않는다',()=>{
  const q=field('hound',{x:26,y:22}),{e,b,mate,hero,rt}=q;
  q.foe.awake=false;
  const at={...q.pos(hero)};
  assert.ok(e.select(mate.id));
  assert.equal(b.active,mate.id);
  assert.ok(Math.hypot(q.pos(mate).x-at.x,q.pos(mate).y-at.y)<.05);
  assert.ok(hero.eaterCapturedBy&&!mate.eaterCapturedBy);
  assert.equal(e.select(hero.id),false,'exchanges have a pause');
  q.run(1.3);
  assert.ok(e.select(hero.id));
  assert.deepEqual(q.seen,['p-knight','p-occultist']);
  assert.equal(rt.active,hero);
});

test('쓰러지면 다음 동료가 곁에서 잇고, 모두 쓰러지면 진다',()=>{
  const q=field('hound',{x:26,y:22}),{e,b,mate,hero}=q;
  q.foe.awake=false;
  e.hurt(hero,1e5,q.foe.id);q.run(.2);
  assert.equal(b.active,mate.id);assert.equal(b.phase,'aim');
  e.hurt(mate,1e5,q.foe.id);q.run(1);
  assert.equal(b.phase,'lost');
});

test('박자는 회차 규칙을 세되 하던 행동을 끊지 않는다',()=>{
  const q=field('hound',{x:26,y:22}),{b,hero,foe}=q;
  foe.awake=false;
  hero.focus=10;
  const angle=hero.angle;
  q.run(9.2);
  assert.equal(b.round,2);assert.equal(b.phase,'aim');assert.equal(b.active,hero.id);
  assert.equal(hero.angle,angle);
  assert.ok(Math.abs(hero.focus-10-hero.regen*9.2/9)<hero.regen*.05,'one round of 기력 per beat, not two');
  hero.stun=1;q.run(3);assert.equal(hero.stun,0);
});

test('주민은 주인공이 도울 수 있는 거리에서만 표적이 된다',()=>{
  const q=field('hound',{x:26,y:22}),{e,b,scale}=q;
  const guest=C.makeUnit('mage',2,26*scale,22*scale,{id:'npc',hp:220,maxHp:220,honroAlly:true});
  guest.y+=guest.h*.5;b.units.push(guest);e.worldBodies.place(guest,{x:27,y:22,z:0},true);
  q.run(6);
  assert.equal(guest.hp,220);assert.ok(guest.honroSheltered);
  e.worldBodies.place(q.hero,{x:24,y:20,z:0},true);q.run(.2);
  assert.equal(guest.honroSheltered,false);
});
