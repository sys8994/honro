import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {spatialEngine} from '../src/engine.mjs';

// Prediction answers and scheduling are controlled fixtures. The CTE engine,
// activation, alternative choice, probe limits and stale-plan exits are real.
test('XYZ enemy can wake at ranged distance and use a reachable alternative',async()=>{
  const g=vm.createContext({console,performance,structuredClone});
  vm.runInContext(await buildCore({topview:true}),g);
  const C=g.HONRO_CORE;
  globalThis.HonroWorld={archetypes:{}};
  const packet=buildCtePacket(createMap({width:30,height:25,cellMeters:1}));
  const map=cteRuntimeMap(packet),world=createWorldCombat(map,packet);
  const Engine=spatialEngine(C,terrainSpace(map,world),null,world);
  const battle=C.createBattle(1,C.defaults(),'practice',{party:['archer'],wind:0});
  const ally=C.makeUnit('archer',0,1050,100,{id:'ally',hp:100});
  const foe=C.makeUnit('archer',1,0,100,{id:'foe',hp:100,focus:100,moveLeft:0,loadout:['first','second']});
  for(const id of ['first','second'])C.SKILLS[id]={...C.SKILLS.LA01,id,name:id,mode:'arrow'};
  Object.assign(battle,{units:[ally,foe],honroTopview:1,honroStage:1,tvCteCampaign:'cte-act1',active:foe.id,side:1,phase:'enemy',turnAge:.5});
  const engine=new Engine(battle);
  foe.loadout=['first','second'];
  engine.planningKey=()=>null;engine.planningStale=()=>false;
  engine.finishAction=()=>{engine.finished=true;};
  engine.continuePlanning=steps=>{let next=steps.next();while(!next.done)next=steps.next();return next;};
  engine.refreshActivation();
  assert.deepEqual(engine.combatEnemies(),[foe]);
  ally.x=650;
  const attempts=[];
  engine.worldShotSteps=function*(_u,s){attempts.push(s.id);yield;return {angle:0,power:.6,reachable:s.id==='second'};};
  const drain=engine.continuePlanning;
  // Navigation now has its own scheduling step, even with no movement left.
  // Yield only in the ballistic search these checks control.
  const advance=steps=>engine.worldAttackPlan?.phase==='route'?drain(steps):void steps.next();
  engine.continuePlanning=advance;
  engine.enemyAction();
  assert.deepEqual(attempts,['first']);
  assert.equal(foe.aiAim,undefined);
  engine.continuePlanning=drain;
  engine.enemyAction();
  assert.deepEqual(attempts,['first','second']);
  assert.equal(foe.aiAim?.skill,'second');

  delete foe.aiAim;
  engine.worldAttackPlan=null;
  let probes=0;
  engine.worldShotSteps=function*(_u,_s,_target,takeProbe){while(takeProbe()){probes++;yield;}return null;};
  engine.enemyAction();
  assert.equal(probes,5);
  assert.equal(engine.finished,true);

  engine.finished=false;
  engine.worldAttackPlan=null; // The test finishAction hook bypasses normal plan cleanup.
  engine.continuePlanning=advance;
  let generation=0;
  engine.planningKey=()=>generation;
  engine.planningStale=key=>key!==generation;
  probes=0;
  for(;generation<4;generation++)engine.enemyAction();
  assert.equal(probes,3);
  assert.equal(engine.finished,true);
});

// The old MAP-3 case also protected civilian encounter isolation. Keep that
// behavior in the current CTE engine rather than retaining its retired map.
test('CTE stage 07 captives cannot wake distant household encounters',async()=>{
  const g=vm.createContext({console,performance,structuredClone});
  vm.runInContext(await buildCore({topview:true}),g);
  const C=g.HONRO_CORE;
  globalThis.HonroWorld={archetypes:{}};
  const packet=buildCtePacket(createMap({width:40,height:25,cellMeters:1}));
  const map=cteRuntimeMap(packet),world=createWorldCombat(map,packet);
  const Engine=spatialEngine(C,terrainSpace(map,world),null,world);
  const hero=C.makeUnit('archer',0,300,500,{id:'hero',hp:600});
  const resident=C.makeUnit('archer',2,3000,500,{id:'resident',hp:600,honroCivilian:true,honroAlly:true});
  const foe=C.makeUnit('archer',1,2860,500,{id:'foe',hp:600,aggroUntil:0,awake:false});
  const battle=C.createBattle(1,C.defaults(),'practice',{party:['archer'],wind:0});
  Object.assign(battle,{units:[hero,resident,foe],honroTopview:1,honroStage:7,tvCteCampaign:'cte-act1',round:1});
  const engine=new Engine(battle);
  engine.refreshActivation();
  assert.equal(foe.awake,false);
  assert.deepEqual(engine.combatEnemies(),[]);
  hero.x=resident.x;hero.y=resident.y;
  engine.refreshActivation();
  assert.equal(foe.awake,true);
  assert.deepEqual(engine.combatEnemies(),[foe]);
});
