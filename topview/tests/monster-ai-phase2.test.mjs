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

function peer(q,unit,p){
  const clone=structuredClone(unit);clone.id=unit.id+'-other';delete clone.hpx;
  q.b.units.push(clone);q.e.worldBodies.place(clone,p,true);
  return clone;
}

test('the selected single and clustered attacks actually launch, including the bat cry',()=>{
  for(const kind of ['crow','bat'])for(const cluster of [false,true]){
    const q=arena(kind),{e,b,foe,hero}=q;
    e.worldBodies.place(hero,{x:15,y:12,z:0},true);
    if(cluster)peer(q,hero,{x:15,y:12.86,z:0});
    const shots=b.shot;
    groupTurn(q);
    const id=kind==='crow'?cluster?'HCW02':'HCW01':cluster?'HBT01':'HBT02';
    assert.equal(foe.tvLastAttack?.skill,id,foe.intent);
    assert(b.shot>shots);
  }
});

test('knot has one named target, one re-entry and one turn of life',()=>{
  const q=encounter('HSH02'),{e,b,foe,hero}=q;
  b.tvCteCampaign=true;
  groupTurn(q);answer(q);
  e.worldBodies.place(hero,{x:15,y:14,z:0},true);
  b.round++;groupTurn(q);
  assert(foe.knotTrap);assert(!hero.enemySoftBind);
  delete b.enemyTurn;
  Object.assign(b,{active:hero.id,phase:'aim',side:0,queue:[hero.id],turnAge:.5});
  hero.acted=false;
  e.worldBodies.place(hero,{x:12.5,y:12,z:0},true);e.tick(1/30);
  assert(!foe.knotTrap);assert.equal(hero.enemySoftBind?.factor,.55);
  e.finishAction(true);assert(!hero.enemySoftBind);
});

test('mourner shields and restores only a wounded neighbour, with a finite reserve',()=>{
  const q=encounter('mourner'),{b,e,hero,foe}=q;b.tvCteCampaign=true;
  const mate=peer(q,foe,{x:10,y:14,z:0});mate.hp=100;
  for(let i=0;i<2;i++){
    const hp=mate.hp;
    groupTurn(q);assert(mate.hp>hp&&mate.hp<=hp+28);assert(mate.shield>0&&mate.shield<=32);
    mate.shield=0;b.round+=3;
  }
  const before=mate.hp;groupTurn(q);assert.equal(mate.hp,before);
  assert(foe.honroMonsterWindup);
});
