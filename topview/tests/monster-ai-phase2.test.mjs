import test from 'node:test';
import assert from 'node:assert/strict';
import {C,arena,encounter,groupTurn,answer} from './monster-ai-fixture.mjs';

test('a target vertically clear of the published burst or lane escapes without a hit',()=>{
  for(const id of ['bridgeWarden','naruWarden','HSH02','HWD02']){
    const q=encounter(id),{e,b,hero,foe}=q;
    groupTurn(q);answer(q);
    e.worldBodies.place(hero,{x:12.5,y:12,z:3.6},true);
    b.round++;foe.acted=false;Object.assign(b,{phase:"enemy",side:1,active:foe.id,turnAge:.5});
    e.enemyAction(foe);
    assert.equal(hero.hp,hero.maxHp,id);
  }
});

test('a support link cannot cross a rock wall or a separated high ledge',()=>{
  for(const high of [false,true,null]){
    const walls=high!==false?[]:[{id:'stone',kind:'rock',material:'rock',surfaceId:'stone',landable:false,
      points:[11,2,0,11,22,0,11,2,4,11,2,4,11,22,0,11,22,4]}];
    const {e,foe,b,hero}=arena('shade',walls);
    const mate=structuredClone(foe);mate.id='mate';delete mate.hpx;b.units.push(mate);
    e.worldBodies.place(mate,{x:12,y:12,z:high?6:0},true);
    foe.honroMonsterVariant='captain';
    b.round=1;mate.acted=false;
    assert.equal(e.tryEnemySpecialAction(foe,hero),high===null);
    assert.equal(!!mate.shield,high===null);
  }
});

test('yard sight, one round memory, return and hit wake preserve the same actor',()=>{
  const q=arena('shade'),{e,b,hero,foe,map}=q;
  map.actorSites={};b.tvCteCampaign=true;b.honroStage=7;
  foe.tvBehavior={mind:'tactical',mission:'defend',radius:8};
  const place=(x,z=0)=>e.worldBodies.place(hero,{x,y:12,z},true);
  place(14,6);e.refreshActivation();assert(!foe.awake);
  place(14);e.refreshActivation();assert(foe.awake);
  place(21);e.refreshActivation();assert(foe.awake);
  place(24);b.round++;e.refreshActivation();assert(foe.awake);
  e.worldBodies.place(foe,{x:13,y:12,z:0},true);
  foe.hp=103;b.round++;e.refreshActivation();assert(foe.tvDuty.returning);
  groupTurn(q);
  assert(e.actorWorld(foe).x<11.2);assert.equal(foe.hp,103);
  assert(!foe.awake);
  foe.aggroUntil=b.round+2;e.refreshActivation();assert(foe.awake);
});
test('event wait excludes an actor before grouping, then hold fires without pathfinding',()=>{
  const q=arena('crow'),{e,b,foe,map,events}=q;
  map.actorSites={};b.tvCteCampaign=true;b.honroState={flags:{}};
  foe.tvBehavior={mission:'wait',trigger:'flag',flag:'open',after:'hold'};
  e.refreshActivation();assert(!e.combatEnemies().includes(foe));
  b.honroState.flags.open=true;e.refreshActivation();assert(e.combatEnemies().includes(foe));
  const shots=b.shot;groupTurn(q);
  assert(b.shot>shots);assert(!events.some(v=>v.type==='enemyRoute'));
});
