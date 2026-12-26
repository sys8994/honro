import assert from 'node:assert/strict';
import test from 'node:test';
import {C} from './monster-ai-fixture.mjs';
import {actorIdentity} from '../src/actor-geometry.mjs';
import {CTE_ACTORS} from '../src/cte/editor-actors.mjs';
import {at,enemyTurn,field,flatGap,manifest} from './enemy-field-fixture.mjs';

const kinds={sealGuard:'seal_guard',sealArcher:'seal_archer',ledgerGhost:'paper_shade',drowned:'drowned',taerok:'taerok'};

test('the company that shut the valley: canon rows, own bodies, own clips',()=>{
  for(const [kind,body] of Object.entries(kinds)){
    const row=C.MONSTER_KINDS[kind],stats=C.monsterStats(kind,16),u=HonroWorld.createEnemy({units:[]},{kind,level:16,x:0,y:0});
    assert.deepEqual([u.name,u.maxHp,u.attack,[...u.loadout]],[row.name,stats.hp,stats.attack,[...row.skills]],kind);
    for(const id of row.skills)assert.ok(C.SKILLS[id],kind+' '+id);
    const {model,physicalProfile}=actorIdentity(u,21);
    assert.deepEqual([model,physicalProfile],[body,kind]);
    for(const clip of ['Idle','Walk','Prepare','Attack','Recover','Hurt','Death'])assert.ok(manifest[model].clips[clip]>0,model+' '+clip);
    assert.equal(CTE_ACTORS[kind].name,row.name);
  }
});

test('a shield covers the front until its bearer has rushed',()=>{
  const q=field([['sealGuard',12,12,16]],{heroes:[['archer',16.5,12]],stage:21}),{foe,hero}=q;
  foe.tvHeading={x:1,y:0};
  const zone=front=>C.hitZoneFor(foe,{delivery:'direct',height:.5,front,exposed:false}).zone;
  assert.deepEqual([zone(1),zone(-1),zone(0)],['C','A','A']);
  const from=at(q,hero).x;let rushed=false;
  for(let round=1;round<6&&!rushed;round++){enemyTurn(q,round);rushed=(foe.honroMonsterState?.exposedUntil??0)>q.b.teamEnds[0]-1;}
  assert.ok(rushed,'the rush ends off balance');
  assert.equal(C.hitZoneFor(foe,{delivery:'direct',height:.5,front:1,exposed:true}).zone,'A');
  assert.ok(at(q,hero).x>from-.2,'nobody is pulled toward the shield');
});

test('a wet rope draws its catch in',()=>{
  const q=field([['drowned',12,12,16]],{heroes:[['archer',15.6,12]],stage:25}),{foe,hero}=q;
  for(let round=1;round<5&&!foe.honroMonsterWindup;round++)enemyTurn(q,round);
  assert.equal(foe.honroMonsterWindup?.kind,'drowned');
  const x=at(q,hero).x;enemyTurn(q,6);
  assert.ok(at(q,hero).x<x-.3,'drawn '+(x-at(q,hero).x));
});

test('Han Taerok commands while a bow answers and comes himself when none does',()=>{
  const q=field([['taerok',8,12,18],['sealArcher',6,14,16]],{heroes:[['archer',14,12]],stage:29}),[lord,bow]=q.foes;
  const alone={...q,foes:[lord]};
  for(let round=1;round<4&&!lord.honroMonsterWindup;round++)enemyTurn(alone,round);
  assert.equal(lord.honroMonsterWindup?.move,'order');
  q.e.hurt(bow,99999,q.hero.id,true);assert.ok(bow.dead);
  const gap=flatGap(at(q,lord),at(q,q.hero));let sweep=false;
  for(let round=5;round<14&&!sweep;round++){enemyTurn(alone,round);sweep=lord.honroMonsterWindup?.move==='sweep';}
  assert.ok(sweep||flatGap(at(q,lord),at(q,q.hero))<gap-2,'he walks in');
  assert.notEqual(lord.honroMonsterWindup?.move,'order');
  q.e.hurt(lord,99999,q.hero.id,true);assert.equal(lord.dead,true,'and he can be killed at any time');
});
