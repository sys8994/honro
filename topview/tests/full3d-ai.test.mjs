import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {buildCore} from '../../game/engine/build.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {withWorldCombat} from '../src/world3d-combat.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {frictionAt} from '../src/hpx-parameters.mjs';

const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,`${actual} vs ${expected}`);

function fixture({physical=true,material='path',grade=0,core=C,enemy={}}={}){
  const floor={id:'ground',surfaceId:'ground',kind:'ground',material,level:0,landable:true,
    points:[-300,-300,300*grade,300,-300,-300*grade,-300,300,300*grade,
      -300,300,300*grade,300,-300,-300*grade,300,300,-300*grade]};
  const collision=buildWorldCollision({bounds:[-300,-300,300,300],collision:{version:1,surfaces:[floor]}});
  const scale=112.5,world={collision,scale,step:1/30,support:collision.support,
    toWorld:(x,y)=>({x:x/scale,y:y/scale,z:0}),toLegacy:p=>({x:p.x*scale,y:p.y*scale})};
  world.wrapEngine=physical?(Base,core,terrain)=>withWorldCombat(Base,core,terrain,world):Base=>Base;
  const space={legal:()=>true,nearest:()=>null,route:(from,to)=>[to]};
  const Engine=spatialEngine(core,space,{},world),b=core.createBattle(1,core.defaults(),'practice');
  const u=core.makeUnit('knight',1,0,36,{id:'enemy',hp:10000,maxHp:10000,loadout:['S01'],awake:true,...enemy});
  const target=core.makeUnit('archer',0,700,36,{id:'hero',hp:10000,maxHp:10000});
  Object.assign(b,{honroTopview:true,practiceCombat:true,active:u.id,side:1,phase:'enemy',queue:[u.id],
    units:[u,target],projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
  const events=[],e=new Engine(b,event=>events.push(event));
  return {e,b,u,target,events};
}

test('a queued HPX command cannot consume a waypoint before the actual foot arrives',()=>{
  const {e,u}=fixture({physical:false}),goal={x:8,y:0};
  e.worldBodies={orderMotion:()=>8};
  u.tvPath=[goal];
  assert.equal(e.travelToward(u,goal,1/30),true);
  assert.equal(u.tvPath.length,1,'requested distance was treated as achieved movement');
  u.x=8;
  assert.equal(e.travelToward(u,goal,1/30),true);
  assert.equal(u.tvPath.length,0);
});

test('a waypoint crossed by the actual committed foot segment completes without oscillating',()=>{
  const {e,u}=fixture({physical:false}),goal={x:225,y:0};
  e.worldBodies={orderMotion:()=>8};u.tvPath=[goal];
  assert.equal(e.travelToward(u,goal,1/30),true);
  assert.equal(u.tvPath.length,1);
  u.x=240;
  assert.equal(e.travelToward(u,goal,1/30),true);
  assert.equal(u.tvPath.length,0,'the actual foot crossed the waypoint between fixed ticks');
});

test('a physical settle gap is not charged as failed commanded walking',()=>{
  const {e,u}=fixture({physical:false}),goal={x:225,y:0},motion={tick:1};
  e.worldBodies={orderMotion:()=>8,motionState:()=>motion,cancelMotion:()=>{}};
  u.tvPath=[goal];e.aiClock=0;
  assert.equal(e.travelToward(u,goal,1/30),true);
  e.aiClock=10;
  assert.equal(e.travelToward(u,goal,1/30),true,'no motor command ran while the bodies were settling');
  for(let i=0;i<16;i++){
    motion.tick++;motion.command={tick:motion.tick,requested:.08,achieved:0,blocked:0};
    e.travelToward(u,goal,1/30);
  }
  assert.equal(u.tvPath,undefined,'sustained real command failures still yield to an alternative action');
});

test('unobserved motion across multiple physics ticks cannot invent a waypoint crossing',()=>{
  const {e,u}=fixture({physical:false}),goal={x:225,y:0},motion={tick:1};
  e.worldBodies={orderMotion:()=>8,motionState:()=>motion};u.tvPath=[goal];
  assert.equal(e.travelToward(u,goal,1/30),true);
  motion.tick=10;u.x=240;
  assert.equal(e.travelToward(u,goal,1/30),true);
  assert.equal(u.tvPath.length,1,'a multi-tick curve or fall is not the committed straight foot segment');
});

test('a converted enemy keeps its ordinary stride while actual party actors retain their stride',()=>{
  const {e,u,target}=fixture({physical:false});
  e.worldBodies={orderMotion:(actor,dx,dy,dt,waypoint,factor)=>factor};
  assert.equal(e.walkVector(u,1,0,1/30),1);
  u.side=0;u.enthrall={owner:target.id,turns:2};
  assert.equal(e.walkVector(u,1,0,1/30),1);
  assert.equal(e.walkVector(target,1,0,1/30),1.5);
});

test('a quadruped can use a real melee opportunity before pushing its root through the target hull',()=>{
  const previous=C.SKILLS.HBM01;
  const skill=C.SKILLS.HBM01={...C.SKILLS.S01,id:'HBM01',mode:'beastBite',cost:0,damage:32,radius:24};
  try{
    const {e,b,u,target}=fixture({enemy:{honroVariant:'hound',honroType:'beast',r:32,h:88,loadout:['HBM01']}});
    e.worldBodies.place(target,{x:1.05,y:0,z:0},true);
    u.tvHeading={x:1,y:0};u.tvPath=[{x:112.5,y:0,surfaceId:'ground'}];
    assert.ok(e.spatialBeastGap(u,target)<C.beastReach(u)+C.beastTravelCap(u));
    e.worldAttackPlan={actor:u,round:b.round,phase:'move',probes:0,repositions:0,restarts:0};
    e.tryEnemySpecialAction=()=>false;
    e.worldEnemyAction(u,target,[skill]);
    assert.equal(u.tvPath,undefined);
    assert.equal(u.aiAim?.skill,'HBM01','an actual reachable bite should leave the movement planner');
  }finally{if(previous)C.SKILLS.HBM01=previous;else delete C.SKILLS.HBM01;}
});

test('gate interaction shares the current radius and accepts an older core without that helper',()=>{
  for(const current of [true,false]){
    const core={...C};if(!current)delete core.gateActivationRadius;
    const {e,b,target}=fixture({physical:false,core});
    Object.assign(b,{active:target.id,side:0,phase:'aim'});
    const radius=current?C.gateActivationRadius({rangeRevision:2}):C.GATE_ACTIVATION_RADIUS;
    b.stakes=[{id:1,skill:'M09',side:0,x:target.x+radius-1,y:0,expires:9,rangeRevision:2},
      {id:2,skill:'M09',side:0,x:target.x+radius+500,y:0,expires:9,rangeRevision:2}];
    assert.equal(e.gateCandidate()?.id,1);
    b.stakes[0].x+=2;
    assert.equal(e.gateCandidate(),undefined);
  }
});

test('all four hero stats and ordinary actor budgets gain thirty percent once',()=>{
  const expected={mage:1120,archer:1100,knight:1210,occultist:1150};
  for(const cls of C.CLASS_IDS){
    const hero=C.freshHero(cls),stats=C.heroStats(hero,cls);
    near(stats.move,expected[cls]*1.3);
    const u=C.makeUnit(cls,0,0,0);
    C.applyHero(u,hero,true);
    near(u.maxMove,stats.move);
    u.moveLeft=stats.move*.4;
    for(let i=0;i<3;i++)C.applyHero(u,hero,false,'equipment');
    near(u.maxMove,stats.move);
    near(u.moveLeft,stats.move*.4);
  }
  for(const side of [1,2]){
    const u=C.makeUnit('knight',side,0,0,{maxMove:550,moveLeft:220});
    near(u.maxMove,715);
    near(u.moveLeft,286);
  }
  near(C.FLY_MOVE_BUDGET,364);
});

test('changing real movement equipment never recharges the remaining turn budget',()=>{
  const hero=C.freshHero('archer'),u=C.makeUnit('archer',0,0,0);
  C.applyHero(u,hero,true);u.moveLeft=420;
  for(let i=0;i<3;i++){
    C.applyHero(u,{...hero,equipmentIds:['itm_se_02']},false,'equipment');
    near(u.maxMove,1100*1.03*1.3);
    near(u.moveLeft,420);
    C.applyHero(u,{...hero,equipmentIds:[]},false,'equipment');
    near(u.maxMove,1430);near(u.moveLeft,420);
  }
});

test('fixed structures and authored nonmoving objectives keep their movement contract',()=>{
  const u=C.makeUnit('knight',2,0,0,{fixed:true,honroCivilian:true,maxMove:0,moveLeft:0});
  near(u.maxMove,0);near(u.moveLeft,0);
  C.migrateMovementBudget(u);
  near(u.maxMove,0);near(u.moveLeft,0);
  const escort=C.makeUnit('knight',2,0,0,{fixed:false,honroObjectiveTarget:true,maxMove:900,moveLeft:360});
  near(escort.maxMove,1170);near(escort.moveLeft,468);
  const controlled=C.makeUnit('archer',1,0,0,{maxMove:550,moveLeft:220});
  controlled.side=0;controlled.enthrall={owner:'hero',turns:2};
  C.migrateMovementBudget(controlled);
  near(controlled.maxMove,715);near(controlled.moveLeft,286);
});

test('fixed flight slots use the authored mobility registry and preserve grounded sentries and bosses',()=>{
  const previous=globalThis.HonroWorld.archetypes;
  try{
    globalThis.HonroWorld.archetypes={futureAir:{flying:true},device:{stationary:true}};
    for(const kind of ['futureAir','device']){
      const u=C.makeUnit('knight',1,0,0,{fixed:true,honroVariant:kind,maxMove:550,moveLeft:220});
      near(u.maxMove,kind==='futureAir'?715:550);
      near(u.moveLeft,kind==='futureAir'?286:220);
    }
    for(const extra of [{groundedSentry:true},{boss:1},{honroMidboss:true},{honroFinalBoss:true}]){
      const u=C.makeUnit('mage',1,0,0,{fixed:true,honroVariant:'futureAir',maxMove:550,moveLeft:220,...extra});
      near(u.maxMove,550);near(u.moveLeft,220);
    }
  }finally{globalThis.HonroWorld.archetypes=previous;}
});

test('resuming an old movement budget preserves its used fraction through three continuations',()=>{
  const {e,b,u}=fixture();
  delete u.movementBudgetRevision;
  u.maxMove=550;u.moveLeft=220;
  const Engine=e.constructor;
  let resumed=b;
  for(let i=0;i<3;i++){
    resumed=JSON.parse(JSON.stringify(resumed));
    const saved=C.validate({...C.defaults(),saved:resumed}).saved;
    assert.ok(saved,'the real save validator rejected a movement migration');
    resumed=saved;
    new Engine(resumed);
    near(resumed.units[0].maxMove,715);
    near(resumed.units[0].moveLeft,286);
  }
});

test('the real frozen native core gains the same budget once through a new adapter and three continuations',async()=>{
  const code=await readFile(new URL('../generated/core.c88adff0f9d34480.mjs',import.meta.url),'utf8');
  const old=vm.runInNewContext(code+'\nHONRO_CORE;',{console,performance,structuredClone});
  assert.equal(old.migrateMovementBudget,undefined,'this fixture must use the protected old native core');
  let {e,b,u}=fixture({physical:false,core:old,enemy:{maxMove:550,moveLeft:220}});
  near(u.maxMove,715);near(u.moveLeft,286);
  const Engine=e.constructor;
  for(let i=0;i<3;i++){
    b=old.validate({...old.defaults(),saved:structuredClone(b)}).saved;
    assert.ok(b);e=new Engine(b);u=b.units[0];
    near(u.maxMove,715);near(u.moveLeft,286);
  }
  const spawned=old.makeUnit('knight',1,100,36,{id:'legacy-reinforcement',maxMove:550,moveLeft:220});
  assert.equal(spawned.movementBudgetRevision,undefined);
  b.units.push(spawned);e.enemyAction=()=>{};e.tick(0);
  near(spawned.maxMove,715);near(spawned.moveLeft,286);
});

test('a saved HPX clock accepts valid ownership counters and rejects malformed time',()=>{
  const {b}=fixture();
  const saved=clock=>C.validate({...C.defaults(),saved:{...structuredClone(b),hpxClock:clock}}).saved;
  assert.ok(saved({version:1,time:12.5,tick:375,sequence:9}));
  for(const clock of [{version:2,time:0,tick:0,sequence:0},{version:1,time:-1,tick:0,sequence:0},
    {version:1,time:0,tick:1.5,sequence:0},{version:1,time:0,tick:0,sequence:-1}])assert.throws(()=>saved(clock),/세이브 형식/);
});

test('an enemy with no decision or physical progress leaves its action after five seconds',()=>{
  const {e,b,events}=fixture();
  e.enemyAction=()=>{};
  for(let tick=0;tick<154;tick++)e.tick(1/30);
  assert.notEqual(b.phase,'enemy','a motion or planner wait held the active enemy forever');
  assert.equal(events.filter(event=>event.type==='enemyStall').length,1);
});

test('changing only candidate skills or targets cannot restart the five-second guard',()=>{
  const {e,b,u,target,events}=fixture();
  let choices=0;
  e.enemyAction=()=>{u.aiAim={skill:++choices%2?'S01':'S09',targetId:target.id,age:0,power:.5,angle:0};};
  for(let tick=0;tick<154;tick++)e.tick(1/30);
  assert.ok(choices>20,'the fixture must exercise repeated decisions');
  assert.notEqual(b.phase,'enemy');
  assert.equal(events.filter(event=>event.type==='enemyStall').length,1);
});

test('a different action projectile and volley cannot exempt an idle actor or be destroyed by its guard',()=>{
  const {e,b,u,target,events}=fixture();
  Object.assign(b,{active:target.id,side:0,phase:'aim'});
  assert.equal(e.fire('A01',0,.6,false,undefined,0),true);
  const shot=b.projectiles[0];
  assert.equal(shot.owner,target.id);
  b.volley={template:structuredClone(shot),remaining:1,elapsed:0,interval:.5,index:0,angle:0,power:.6};
  const before=JSON.stringify({projectiles:b.projectiles,volley:b.volley});
  Object.assign(b,{active:u.id,side:1,phase:'enemy',queue:[u.id]});
  for(let tick=0;tick<152;tick++)e.observeEnemyDecision(1/30);
  assert.notEqual(b.phase,'enemy');
  assert.equal(events.filter(event=>event.type==='enemyStall').length,1);
  assert.equal(JSON.stringify({projectiles:b.projectiles,volley:b.volley}),before);
});

test('small real slope drift cannot reset the enemy decision guard indefinitely',()=>{
  const sample=fixture(),grip=sample.e.worldBodies.profile(sample.u).grip;
  const grade=frictionAt({material:'ice'},grip)[1];
  const {e,b,u,events}=fixture({material:'ice',grade});
  e.enemyAction=()=>{};
  e.worldBodies.get(u).velocity={x:.2,y:0,z:-.2*grade};
  for(let tick=0;tick<154;tick++)e.tick(1/30);
  assert.ok(e.actorWorld(u).x>.5,'the fixture must reproduce actual low-speed travel');
  assert.notEqual(b.phase,'enemy');
  assert.equal(events.filter(event=>event.type==='enemyStall').length,1);
});

test('real HPX feet reach their waypoint with only achieved movement charged',()=>{
  const {e,u}=fixture(),goal={x:225,y:0},before=u.moveLeft;
  u.tvPath=[goal];
  let ticks=0;
  while(u.tvPath?.length&&ticks++<150){
    e.aiClock=(e.aiClock??0)+1/30;
    assert.equal(e.travelToward(u,goal,1/30),true);
    if(u.tvPath?.length)e.worldBodies.advance(1/30);
  }
  assert.ok(ticks<150,'a clear waypoint never completed');
  assert.ok(Math.abs(e.actorWorld(u).x-2)<.05,JSON.stringify({at:e.actorWorld(u),ticks,spent:before-u.moveLeft}));
  assert.ok(before-u.moveLeft>215&&before-u.moveLeft<235);
});

test('a cancelled stalled intent leaves its real impulse and falling body intact',()=>{
  const {e,u}=fixture();
  const body=e.worldBodies.get(u);
  body.velocity={x:3,y:.5,z:2};
  const before={...body.velocity},position={...body.position};
  e.worldBodies.orderMotion(u,100,0,1/30,undefined,1);
  e.worldBodies.cancelMotion(u);
  assert.deepEqual(body.velocity,before);
  assert.deepEqual(body.position,position);
});

test('the five-second decision guard preserves a real long fall and its later impact',()=>{
  const {e,b,u,events}=fixture();
  e.enemyAction=()=>{};
  e.worldBodies.place(u,{x:0,y:0,z:200});
  for(let tick=0;tick<160;tick++)e.tick(1/30);
  assert.equal(b.phase,'enemy');
  assert.ok(e.actorWorld(u).z>10);
  assert.equal(events.filter(event=>event.type==='enemyStall').length,0);
});
