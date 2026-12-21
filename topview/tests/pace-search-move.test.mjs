// PACE 1 (2026-12-18): hero movement +15% and 수색 (search) rules, enforced
// by the engine itself. Same native engine as the campaign; no rendering.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {spatialEngine} from '../src/engine.mjs';

// enemyEffects is internal to the core bundle; expose it for the bind tests only.
const C=vm.runInThisContext((await buildCore({topview:true})).replace('globalThis.HONRO_CORE={',"globalThis.HONRO_CORE={...load('enemyEffects'),")+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};

function battle(){
  const space={legal:()=>true,nearest:()=>null,route:(from,to)=>[to]};
  const Engine=spatialEngine(C,space,{},{wrapEngine:B=>B,scale:112.5});
  const b=C.createBattle(1,C.defaults(),'practice');
  const hero=C.makeUnit('archer',0,0,36,{id:'hero',loadout:['A01'],focus:500,maxFocus:500});
  const foe=C.makeUnit('knight',1,4000,36,{id:'foe',hp:10000,maxHp:10000,awake:true});
  C.applyHero(hero,b.heroes.archer,true);
  Object.assign(b,{honroTopview:true,active:hero.id,side:0,phase:'aim',queue:[],units:[hero,foe],
    projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,items:{heal:2,focus:1,ward:0,cleanse:0},physics:C.makePhysics()});
  const e=new Engine(b,()=>{});
  e.grounded=()=>true;
  return {e,b,hero,foe,Engine};
}

test('heroes walk 15% farther per turn; monsters keep their budget',()=>{
  const h=C.defaults().heroes.archer,stats=C.heroStats(h,'archer');
  // archer level 1: 1100 base, ordinary scale 1.30, hero scale 1.15
  assert.ok(Math.abs(stats.move-1100*C.MOVEMENT_BUDGET_SCALE*1.15)<1e-6,String(stats.move));
  assert.equal(C.HERO_MOVEMENT_SCALE,1.15);
  const foe=C.makeUnit('knight',1,0,0,{maxMove:600,moveLeft:600});
  C.setMovementBudget(foe,600);
  assert.equal(foe.maxMove,600*C.MOVEMENT_BUDGET_SCALE,'monsters are not given the hero increase');
});

test('search grants the missing half of capacity once and keeps what was spent',()=>{
  const {e,hero}=battle(),cap=e.movementCapacity(hero);
  hero.moveLeft=cap*.6;                     // 40% already walked
  assert.equal(e.searchReason(hero),'');
  assert.equal(e.beginSearch(),'');
  assert.ok(Math.abs(hero.moveLeft-(cap*.6+cap*.6))<1e-6,'1.6x total minus the spent part');
  assert.ok(Math.abs(e.movementCapacity(hero)-cap*1.6)<1e-6);
  const left=hero.moveLeft;
  assert.notEqual(e.beginSearch(),'','a second choice is refused');
  assert.equal(hero.moveLeft,left,'no second grant');
});

test('search forbids attacks, skills, items, stance and gates; 방어 only ends the turn',()=>{
  const {e,b,hero}=battle();
  assert.equal(e.beginSearch(),'');
  assert.equal(e.fire('A01',30,.6),false,'no attack');
  assert.equal(b.projectiles.length,0);
  assert.equal(e.item('heal'),false,'no consumable');
  assert.equal(b.items.heal,2);
  assert.equal(e.stance.available(hero),undefined,'no stance');
  assert.equal(e.canAim(),false,'no aim mode');
  const shield=hero.shield,focus=hero.focus;
  let finished;e.finishAction=reviewed=>{finished=reviewed;};
  e.wait();
  assert.equal(finished,true,'방어 just ends the turn');
  assert.equal(hero.shield,shield,'no free ward');
  assert.equal(hero.focus,focus,'no free focus');
});

test('search cannot follow 이탈보 or a pending follow-up, nor an acted hero',()=>{
  for(const flag of [{retreat:true},{meleeFollow:'ready'},{acted:true}]){
    const {e,hero}=battle();Object.assign(hero,flag);
    assert.notEqual(e.searchReason(hero),'',JSON.stringify(flag));
    assert.notEqual(e.beginSearch(),'');
    assert.equal(hero.search,undefined);
  }
});

test('search survives save/resume and is released at the next round',()=>{
  const {e,b,hero,Engine}=battle(),cap=e.movementCapacity(hero);
  e.beginSearch();
  const saved=JSON.parse(JSON.stringify(b)),resumed=new Engine(saved,()=>{});
  resumed.grounded=()=>true;
  const again=saved.units.find(u=>u.id==='hero');
  assert.equal(again.search,true);
  assert.equal(resumed.fire('A01',30,.6),false,'a reload cannot reopen attacks');
  assert.notEqual(resumed.beginSearch(),'','a reload cannot grant again');
  e.newRound();
  assert.equal(hero.search,undefined);
  assert.ok(Math.abs(hero.moveLeft-cap)<1e-6,'ordinary capacity next turn');
});

test('capacity refunds cannot clip a chosen search',()=>{
  const {e,hero}=battle(),cap=e.movementCapacity(hero);
  e.beginSearch();
  hero.moveLeft=cap*1.2;
  hero.enemySoftBind={withheld:cap*.2,started:true,factor:.5};
  C.releaseEnemySoftBind?.(hero);
  if(C.releaseEnemySoftBind)assert.ok(hero.moveLeft>cap,'release keeps the search budget');
  assert.ok(hero.moveLeft<=cap*1.6+1e-6);
});

test('PACE reach: 호리병 +21%, 진목 +12%, 돌격 +8%; Seolo arrows untouched',()=>{
  const reach=id=>{const p=C.spatialPolicy(C.SKILLS[id]);return p.speedMax**2/p.gravity;};
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
  near(reach('M06'),13.25**2*1.21/9.81);
  near(reach('M02'),13.6**2*1.21/9.81);
  near(reach('M07'),13.1**2*1.06**2/9.81);
  near(reach('S04'),(9.2*1.06)**2/(9.81*.89*.925));
  near(reach('A01'),26**2/9.81);
  near(reach('A14'),31**2/9.81);
});

test('PACE 1-3: the ledger is a step, the stage ends on a safe withdrawal to Hwigyeom',async()=>{
  const {campaignQuestConditions}=await import('../src/cte/quest-progress.mjs');
  const field={markers:[{id:'ledger',action:'ledger'}],objects:[],events:[]};
  const phases=campaignQuestConditions({objective:'ledger'},field,0,6);
  assert.deepEqual(phases.map(p=>p.map(s=>s.type)),[['collect'],['withdraw']]);
  assert.deepEqual(phases[1][0].ref,{kind:'actor',id:'npc-hwigyeom'});
  assert.ok(!phases.flat().some(s=>s.type==='wait'),'no two-turn settle after the ledger');
});

test('PACE 2: search never loosens 속박, enemy soft binds or monster holds',()=>{
  for(const restrict of [
    u=>{u.bound=1;},
    u=>{u.enemySoftBind={sourceId:'foe',attackId:'a',remainingActions:1,factor:.55,appliedRound:1,started:true,withheld:100};},
    u=>{u.honroMonsterCondition={kind:'attachment',source:'foe',serial:1,expiry:2,factor:.68};},
  ]){
    const {e,hero}=battle();restrict(hero);
    const left=hero.moveLeft;
    assert.match(e.searchReason(hero),/묶인/);
    assert.notEqual(e.beginSearch(),'');
    assert.equal(hero.search,undefined);assert.equal(hero.moveLeft,left,'no extra budget while restricted');
  }
});

test('PACE 2: a cap that lands after search uses the same rule, and its refund keeps the search scale',()=>{
  const {e,hero}=battle();
  assert.equal(e.beginSearch(),'');
  const full=hero.moveLeft;
  hero.enemySoftBind={sourceId:'foe',attackId:'a',remainingActions:1,factor:.55,appliedRound:1,started:false,withheld:0};
  C.enemyEffectMovementBudget(hero);
  assert.ok(Math.abs(hero.moveLeft-hero.maxMove*.55)<1e-6,'soft bind caps the searched budget like an ordinary one');
  C.releaseEnemySoftBind(hero);
  assert.ok(Math.abs(hero.moveLeft-full)<1e-6,'release refunds up to the searched capacity, never beyond');
  assert.ok(hero.moveLeft<=e.movementCapacity(hero)+1e-6);
});
