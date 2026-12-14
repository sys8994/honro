import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {buildCore} from '../../game/engine/build.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {createWorldCombat,withWorldCombat} from '../src/world3d-combat.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {compileFile} from '../tools/cte-map-cli.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {frictionAt} from '../src/hpx-parameters.mjs';
import {followEncounter,observeEncounter} from '../src/encounter-camera.mjs';

const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,`${actual} vs ${expected}`);

// Keep the original native grid budget as well as the independently
// measured CTE-A v3 budget on v4 terrain. Both snapshots precede the first command.
// Each pair limits the worst round and total ticks with two live reloads.
for(const {fixture,limits,grid} of [
  {fixture:'start',grid:true,limits:[[4,491,963],[.75,1611,3267]]},
  {fixture:'v4',grid:false,limits:[[4,514,993],[.75,1620,3482]]},
])test('the actual first-field hillside pack keeps moving across turns and reaches a real bite / '+fixture,async t=>{
  const base=JSON.parse(gunzipSync(await readFile(new URL('./fixtures/act1-01-native-ai-'+fixture+'.json.gz',import.meta.url))));
  const current=JSON.parse(gunzipSync(await readFile(new URL('../data/cte-act1-01-world3d.json.gz',import.meta.url))));
  const packet=grid?await compileFile(new URL('../editable/cte/act1-01/final.hmap.json',import.meta.url),undefined,
    {referenceGridForTests:true}):current;
  if(grid)packet.campaign.manifest=current.campaign.manifest;
  assert.equal(base.tvElevationRevision,packet.elevationRevision,'recapture native actors on the published terrain');
  const map=cteCampaignMap(packet,packet.campaign.manifest),world=createWorldCombat(map,packet),space=terrainSpace(map,world);
  const originalSkills={...C.SKILLS},originalWorld=globalThis.HonroWorld;
  const native={HONRO_CORE:C,HONRO_BALANCE:JSON.parse(await readFile('game/config/balance.json','utf8'))};
  vm.runInNewContext(await readFile('shared/runtime/world.js','utf8'),native);
  // HPX can kill a pack member during this fixture. Use the campaign's
  // normal defeat hook, including contribution accounting.
  for(const name of ['contribution-xp','progression']){
    vm.runInNewContext(await readFile('shared/runtime/'+name+'.js','utf8'),native);
  }
  const prior=globalThis.HonroProgression;
  globalThis.HonroProgression=native.HonroProgression;
  globalThis.HonroWorld=native.HonroWorld;
  try{
    const Engine=spatialEngine(C,space,{},world);
    for(const id of ['watch-1-pine-2-1','foe-1-cluster']){
      const b=structuredClone(base),u=b.units.find(u=>u.id===id),hero=b.units.find(u=>u.side===0),events=[];
      hero.hp=hero.maxHp=10000;u.awake=true;
      const e=new Engine(b,event=>events.push(event));let damage=0;
      for(let round=1;round<=6;round++){
        Object.assign(b,{active:id,side:1,phase:'enemy',turnAge:.5,round,queue:[id],projectiles:[]});
        Object.assign(u,{acted:false,moveLeft:u.maxMove});delete u.aiAim;delete u.tvPath;
        const start={...e.actorWorld(u)},hp=hero.hp;
        for(let tick=0;tick<420;tick++){
          e.planningBudget(4);e.tick(1/30);e.planningBudget();
          if(b.active!==id||['aim','transition'].includes(b.phase))break;
        }
        const end=e.actorWorld(u),hit=hp-hero.hp;damage+=hit;
        assert(Math.hypot(end.x-start.x,end.y-start.y)>.5||hit>0,`${id} made neither movement nor damage in turn ${round}`);
      }
      assert(damage>0,`${id} never reached its victim`);
      assert.equal(events.filter(event=>event.type==='enemyStall').length,0,`${id} fell back to the three-second guard`);
    }
    // The grouped run uses three original actors, the real hillside and the
    // entire saved collision population. The budget stress run has the same inputs.
    const ids=['watch-1-pine-2-1','foe-1-cluster','foe-2'];
    let clock=0;
    t.mock.method(performance,'now',()=>clock+=.25);
    for(const [budget,deadline,total] of limits){
      const b=structuredClone(base),group=ids.map(id=>b.units.find(u=>u.id===id));
      const hero=b.units.find(u=>u.side===0),events=[];
      hero.hp=hero.maxHp=10000;
      for(const u of group){u.hp=u.maxHp=10000;u.awake=true;}
      let e=new Engine(b,event=>events.push(event)),concurrent=0,savedMotion=false,savedPlan=false;
      const savedPhases=new Set();
      let ticks=0;
      for(let round=1;round<=6;round++){
        Object.assign(b,{active:ids[0],side:1,phase:'enemy',turnAge:.5,round,queue:[...ids],projectiles:[],
          enemyTurn:{version:1,groups:[{members:[...ids],solo:false}],cursor:0,
            actions:ids.map(owner=>({owner,state:'ready'})),next:0,completed:[],review:0,startShot:b.shot,delivered:[]}});
        for(const u of group){u.acted=false;u.moveLeft=u.maxMove;delete u.aiAim;delete u.tvPath;}
        for(let tick=0;tick<deadline&&!group.every(u=>u.acted);tick++){
          ticks++;
          const before=group.map(u=>({...e.actorWorld(u)}));
          e.planningBudget(budget);e.tick(1/30);e.planningBudget();
          concurrent=Math.max(concurrent,group.filter((u,i)=>{
            const at=e.actorWorld(u);
            return Math.hypot(at.x-before[i].x,at.y-before[i].y)>.006;
          }).length);
          const actions=b.enemyTurn?.actions??[];
          const moving=!savedMotion&&group.some(u=>u.tvPath?.length&&u.moving>.01);
          const planning=!savedPlan&&actions.some(a=>a.navigation?.phase==='route');
          if(moving||planning){
            const snapshot=JSON.parse(JSON.stringify(b));
            assert(C.validEnemyTurn(snapshot),`invalid live native snapshot at ${budget}ms`);
            const restored=new Engine(snapshot,event=>events.push(event));
            // Keep the original battle reference used by the per-round setup.
            Object.assign(b,restored.b);restored.b=b;e=restored;
            for(let i=0;i<ids.length;i++)group[i]=b.units.find(u=>u.id===ids[i]);
            savedMotion||=moving;savedPlan||=planning;
          }
          for(const a of actions)if(a.navigation)savedPhases.add(a.navigation.phase);
        }
        assert(group.every(u=>u.acted),`a group member missed its own action boundary at ${budget}ms in round ${round}`);
      }
      assert.ok(ticks<=total,`unexpected planning work at ${budget}ms: ${ticks} ticks`);
      assert.equal(concurrent,3);
      assert(savedMotion&&savedPlan);
      assert(hero.hp>0&&e.unit(hero.id).hp<10000,`the actual terrain group never reached a real attack at ${budget}ms`);
      const stalls=events.filter(event=>event.type==='enemyStall');
      assert.equal(stalls.length,0,`native group timeout at ${budget}ms: ${JSON.stringify(stalls)}`);
      assert.ok(savedPhases.has('aim'));
    }
  }finally{
    for(const id of Object.keys(C.SKILLS))delete C.SKILLS[id];Object.assign(C.SKILLS,originalSkills);
    globalThis.HonroProgression=prior;
    globalThis.HonroWorld=originalWorld;
  }
});

test('the public native movement adapter uses the exact common source without a Pages-excluded import',async()=>{
  const common=await readFile('shared/engine/src/movementBudget.mjs','utf8');
  const published=await readFile('topview/src/movement-budget.mjs','utf8');
  assert.equal(published,'// Generated from shared/engine/src/movementBudget.mjs by topview/build.mjs.\n'+common);
  const adapter=await readFile('topview/src/engine.mjs','utf8');
  assert(adapter.includes("from './movement-budget.mjs'"));
  assert(!adapter.includes("from '../../shared/"));
});

function fixture({physical=true,material='path',grade=0,core=C,enemy={},obstacles=[]}={}){
  const floor={id:'ground',surfaceId:'ground',kind:'ground',material,level:0,landable:true,
    points:[-300,-300,300*grade,300,-300,-300*grade,-300,300,300*grade,
      -300,300,300*grade,300,-300,-300*grade,300,300,-300*grade]};
  const collision=buildWorldCollision({bounds:[-300,-300,300,300],collision:{version:1,surfaces:[floor,...obstacles]}});
  const scale=112.5,world={collision,scale,step:1/30,support:collision.support,
    toWorld:(x,y,extra=0,surfaceId,ceiling=Infinity)=>{
      const wx=x/scale,wy=y/scale;
      const floor=collision.support(wx,wy,ceiling,face=>face.landable&&(!surfaceId||face.surfaceId===surfaceId));
      return {x:wx,y:wy,z:(floor?.z??0)+extra};
    },toLegacy:p=>({x:p.x*scale,y:p.y*scale})};
  world.wrapEngine=physical?(Base,core,terrain)=>withWorldCombat(Base,core,terrain,world):Base=>Base;
  const space={legal:()=>true,nearest:()=>null,route:(from,to)=>[to]};
  const Engine=spatialEngine(core,space,{},world),b=core.createBattle(1,core.defaults(),'practice');
  const u=core.makeUnit('knight',1,0,36,{id:'enemy',hp:10000,maxHp:10000,loadout:['S01'],awake:true,...enemy});
  const target=core.makeUnit('archer',0,700,36,{id:'hero',hp:10000,maxHp:10000});
  Object.assign(b,{honroTopview:true,practiceCombat:true,active:u.id,side:1,phase:'enemy',queue:[u.id],
    units:[u,target],projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
  const events=[],e=new Engine(b,event=>events.push(event));
  return {e,b,u,target,events,Engine};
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
  const code=gunzipSync(await readFile(new URL('./fixtures/core.c88adff0f9d34480.mjs.gz',import.meta.url))).toString('utf8');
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

test('an enemy with no decision or physical progress leaves its action after three seconds',()=>{
  const {e,b,events}=fixture();
  e.enemyAction=()=>{};
  for(let tick=0;tick<154;tick++)e.tick(1/30);
  assert.notEqual(b.phase,'enemy','a motion or planner wait held the active enemy forever');
  assert.equal(events.filter(event=>event.type==='enemyStall').length,1);
});

test('foreground time ends an idle enemy within three real seconds at ten FPS',()=>{
  const {e,b,u,events}=fixture();
  e.enemyAction=()=>{};
  let accumulated=0,now=0;
  e.observeEnemyDecisionWall(now,true);e.tick(0);
  while(b.phase==='enemy'&&now<6000){
    now+=100;e.observeEnemyDecisionWall(now,true);
    accumulated+=.06;
    while(accumulated>=1/30){e.tick(1/30);accumulated-=1/30;}
  }
  assert.equal(now,3000);
  const stall=events.find(event=>event.type==='enemyStall');
  assert.equal(stall?.clock,'wall');near(stall.wallIdle,3);
  assert.ok(stall.elapsed>=3-1e-8,'the active clock must include time between simulation steps');
  assert.equal(b.phase,'review');
  for(let tick=0;tick<75&&b.active===u.id;tick++)e.tick(1/30);
  assert.notEqual(b.active,u.id,'a quiescent review must hand off to the next real actor');
  assert.equal(b.phase,'aim');
});

test('paused foreground time and a new action cannot inherit a wall deadline',()=>{
  const {e,b,events}=fixture();e.enemyAction=()=>{};e.tick(0);
  e.observeEnemyDecisionWall(0,true);e.observeEnemyDecisionWall(1000,true);
  e.observeEnemyDecisionWall(61000,false);e.observeEnemyDecisionWall(62000,true);
  e.observeEnemyDecisionWall(63500,true);
  assert.equal(b.phase,'enemy');
  b.round++;delete b.enemyTurn;e.tick(0);
  e.observeEnemyDecisionWall(66000,true);e.observeEnemyDecisionWall(68000,true);
  assert.equal(b.phase,'enemy');
  e.observeEnemyDecisionWall(69000,true);
  assert.equal(b.phase,'review');
  assert.equal(events.filter(event=>event.type==='enemyStall').length,1);
});

test('newly observed HPX progress cannot be charged again as an idle render interval',()=>{
  const {e,b,u,events}=fixture(),goal={x:225,y:0};
  e.enemyAction=()=>{};u.tvPath=[goal];e.worldBodies.get(u);e.observeEnemyDecisionWall(0,true);
  for(let tick=0;tick<18;tick++){
    e.walkVector(u,goal.x-u.x,goal.y,1/30,goal);e.worldBodies.advance(1/30);
  }
  assert.ok(e.actorWorld(u).x>.5,'the real motor must have advanced the body');
  e.observeEnemyDecisionWall(10000,true);
  assert.equal(b.phase,'enemy','a newly observed advance must discard the idle interval');
  assert.equal(events.filter(event=>event.type==='enemyStall').length,0);
  e.observeEnemyDecisionWall(12000,true);assert.equal(b.phase,'enemy');
  e.observeEnemyDecisionWall(13000,true);assert.equal(b.phase,'review');
});

test('changing only candidate skills or targets cannot restart the three-second guard',()=>{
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
  const {e,b,u,target,events}=fixture({material:'ice',grade});
  e.enemyAction=()=>{};
  assert.equal(e.grounded(target),true,'other actors must start on the actual slope, not above it');
  e.worldBodies.get(u).velocity={x:.2,y:0,z:-.2*grade};
  for(let tick=0;tick<154;tick++)e.tick(1/30);
  assert.ok(e.actorWorld(u).x>.5,'the fixture must reproduce actual low-speed travel');
  assert.notEqual(b.phase,'enemy');
  assert.equal(events.filter(event=>event.type==='enemyStall').length,1);
});

test('a real low-speed slope settles safely after a wall timeout and advances the turn',()=>{
  const sample=fixture(),grip=sample.e.worldBodies.profile(sample.u).grip;
  const grade=frictionAt({material:'ice'},grip)[1];
  const {e,b,u,events}=fixture({material:'ice',grade});
  e.enemyAction=()=>{};
  const mass=e.worldBodies.profile(u).mass;
  e.worldBodies.impulse(u,{x:.2*mass,y:0,z:-.2*grade*mass});
  const receipt=JSON.parse(JSON.stringify(e.worldBodies.motionState(u).impulse));
  e.observeEnemyDecisionWall(0,true);
  for(let frame=1;frame<=50;frame++){
    e.observeEnemyDecisionWall(frame*100,true);e.tick(1/30);
  }
  assert.equal(events.find(event=>event.type==='enemyStall')?.clock,'wall');
  assert.equal(b.phase,'review');
  const at=e.actorWorld(u).x;
  assert.ok(at>.2,'the low-speed drift must be real physics');
  assert.ok(Math.hypot(...Object.values(u.hpx.velocity))>.1,'the guard cannot erase the physical velocity');
  assert.deepEqual(JSON.parse(JSON.stringify(e.worldBodies.motionState(u).impulse)),receipt);
  // .2m/s exceeds ordinary passive entry. Preserve HPX's existing six-second
  // slow-motion recovery and its review; do not force an earlier physics stop.
  let settledTicks=0;
  for(;settledTicks<270&&b.active===u.id;settledTicks++)e.tick(1/30);
  assert.notEqual(b.active,u.id,JSON.stringify({phase:b.phase,settledTicks,busy:e.settleBusy(),
    velocity:u.hpx.velocity,passive:u.hpx.passive,stalled:u.hpx.stalled}));
  assert.ok(e.actorWorld(u).x>at,'real safe drift continues during settlement');
  assert.deepEqual(JSON.parse(JSON.stringify(e.worldBodies.motionState(u).impulse)),receipt);
  assert.ok(C.validate({...C.defaults(),saved:structuredClone(b)}).saved);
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

test('dense intermediate route points do not brake or idle a grounded enemy at every step',t=>{
  function walk(count){
    const {e,u}=fixture();e.worldBodies.advance(1/30);
    const scale=e.combat3d.scale,length=4,before=u.moveLeft;
    u.tvPath=Array.from({length:count},(_,i)=>({x:(i+1)*length/count*scale,y:0}));
    let ticks=0;const speeds=[];
    while(u.tvPath?.length&&ticks++<450){
      const p=e.actorWorld(u);
      assert.equal(e.travelToward(u,u.tvPath.at(-1),1/30),true);
      e.worldBodies.advance(1/30);
      if(p.x>.5&&p.x<3.5){const v=e.worldBodies.motionState(u).velocity;speeds.push(Math.hypot(v.x,v.y));}
    }
    assert(Math.abs(e.actorWorld(u).x-length)<.06);
    assert(before-u.moveLeft>3.8*scale&&before-u.moveLeft<4.2*scale);
    return {seconds:ticks/30,minSpeed:Math.min(...speeds),maxSpeed:Math.max(...speeds)};
  }
  const straight=walk(1),dense=walk(16);t.diagnostic(JSON.stringify({straight,dense}));
  assert(dense.seconds<=straight.seconds+.15,JSON.stringify({straight,dense}));
  assert(dense.minSpeed>=straight.minSpeed*.8,'intermediate points introduced a braking dip');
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

test('continuous enemy routing still respects a real wall and turns around its corner',()=>{
  const wall={id:'wall',kind:'rock',landable:false,points:[
    1.8,-.5,0,1.8,1,0,1.8,-.5,3,1.8,-.5,3,1.8,1,0,1.8,1,3]};
  const {e,u}=fixture({obstacles:[wall]}),scale=e.combat3d.scale;
  e.worldBodies.advance(1/30);
  u.tvPath=[[1.1,0],[1.1,1.7],[3,1.7]].map(([x,y])=>({x:x*scale,y:y*scale}));
  let ticks=0;
  while(u.tvPath?.length&&ticks++<240){
    e.travelToward(u,u.tvPath.at(-1),1/30);e.worldBodies.advance(1/30);
    const p=e.actorWorld(u);
    assert(!(p.x>1.6&&p.y<1.15),'root cut through the blocking corner');
  }
  assert(ticks<240);assert(Math.hypot(e.actorWorld(u).x-3,e.actorWorld(u).y-1.7)<.06);
});

test('a partial movement path continues before spending attack probes',()=>{
  const {e,b,u,target}=fixture();let probes=0;
  e.worldAttackPlan={actor:u,round:b.round,phase:'move',partial:true,routeSegments:0,
    moveRange:1,moveReposition:false,probes:0,repositions:0,restarts:0};
  e.worldAttackSteps=function*(){probes++;return null;};
  e.worldEnemyAction(u,target,[C.SKILLS.S01]);
  assert.equal(probes,0);assert.equal(e.worldAttackPlan.phase,'route');
  assert.equal(e.worldAttackPlan.routeSegments,1);
});

test('the three-second decision guard preserves a real long fall and its later impact',()=>{
  const {e,b,u,events}=fixture();
  e.enemyAction=()=>{};
  e.worldBodies.place(u,{x:0,y:0,z:200});
  e.observeEnemyDecisionWall(0,true);
  for(let tick=0;tick<160;tick++){e.observeEnemyDecisionWall((tick+1)*1000/30,true);e.tick(1/30);}
  assert.equal(b.phase,'enemy');
  assert.ok(e.actorWorld(u).z>10);
  assert.equal(events.filter(event=>event.type==='enemyStall').length,0);
});

test('wall decision timeout leaves a committed real projectile and volley intact',()=>{
  const {e,b,u,target,events}=fixture();
  Object.assign(b,{active:target.id,side:0,phase:'aim'});
  assert.equal(e.fire('A01',0,.6,false,undefined,0),true);
  const shot=b.projectiles[0];
  b.volley={template:structuredClone(shot),remaining:1,elapsed:0,interval:.5,index:0,angle:0,power:.6};
  const payload=JSON.stringify({projectiles:b.projectiles,volley:b.volley});
  for(let second=0;second<=10;second++)e.observeEnemyDecisionWall(second*1000,true);
  assert.equal(b.phase,'flight','a committed attack is outside decision idling');
  assert.equal(JSON.stringify({projectiles:b.projectiles,volley:b.volley}),payload);
  Object.assign(b,{active:u.id,side:1,phase:'enemy',queue:[u.id]});
  for(let second=11;second<=16;second++)e.observeEnemyDecisionWall(second*1000,true);
  assert.equal(b.phase,'review');
  assert.equal(events.filter(event=>event.type==='enemyStall').length,1);
  assert.equal(JSON.stringify({projectiles:b.projectiles,volley:b.volley}),payload);
});

test('a telegraphed bite hits its selected nearby hero instead of retargeting a distant knight',()=>{
  const previous=C.SKILLS.HBM01;
  C.SKILLS.HBM01={...C.SKILLS.S01,id:'HBM01',mode:'beastBite',enemyOnly:true,cost:0,damage:32,radius:24};
  try{
    for(const stage of [1,3]){
      const {e,b,u,target}=fixture({enemy:{honroType:'beast',honroVariant:'hound',r:32,h:88,loadout:['HBM01']}});
      b.honroStage=stage;
      const far=C.makeUnit('knight',0,0,0,{id:'far-knight',hp:10000,maxHp:10000});b.units.push(far);
      e.worldBodies.place(u,{x:0,y:0,z:0},true);u.tvHeading={x:1,y:0};
      e.worldBodies.place(target,{x:.85,y:0,z:0},true);
      e.worldBodies.place(far,{x:2,y:0,z:0},true);
      const hp=target.hp;let committed;
      for(let i=0;i<120&&target.hp===hp;i++){
        e.tick(1/30);
        if(u.aiAim){assert.equal(u.aiAim.target,target.id);assert.equal(u.aiAim.targetId,undefined);}
        if(u.beastAction)committed=u.beastAction.target;
      }
      assert.equal(committed,target.id,JSON.stringify({stage,phase:b.phase,active:b.active,kit:u.loadout,aim:u.aiAim,intent:u.intent,dead:u.dead}));assert(target.hp<hp,'the actual bite missed the selected adjacent body');
      assert.equal(far.hp,far.maxHp);
    }
  }finally{if(previous)C.SKILLS.HBM01=previous;else delete C.SKILLS.HBM01;}
});

test('an unrelated settling actor cannot invalidate an already telegraphed shot',()=>{
  const {e,b,u,target}=fixture();
  const extra=C.makeUnit('mage',1,1000,1000,{id:'settling'});b.units.push(extra);
  const key=e.worldAttackKey(u,target);
  extra.x+=100;
  assert(e.worldAttackStale(u,target,key));
  assert.equal(e.worldAimStale(u,target,key),false);
  e.worldBodies.place(target,{x:12,y:0,z:0},true);
  assert.equal(e.worldAimStale(u,target,key),true,'a genuinely moved target still requires a new solution');
});

function denseEnemyFixture(n){
  const f=fixture({enemy:{id:'enemy'}}),{e,b}=f;
  const make=(side,i)=>C.makeUnit('archer',side,side===1?0:290,36+85*i,{
    id:(side===1?'foe-':'hero-')+i,awake:true,aggroUntil:99,hp:10000,maxHp:10000,
    moveLeft:0,maxMove:0,fixed:true,loadout:[side===1?'A02':'A01'],
  });
  const enemies=Array.from({length:n},(_,i)=>make(1,i)),heroes=enemies.map((_,i)=>make(0,i));
  Object.assign(b,{units:[...enemies,...heroes],active:heroes[0].id,side:0,phase:'transition',
    turnAge:.2,queue:[],enemyLimit:n});
  return {...f,enemies,heroes,Engine:e.constructor};
}

function stepUntil(e,done,limit=600){
  for(let i=0;i<limit&&!done();i++)e.tick();
  assert.ok(done(),'battle did not reach the expected boundary');
}

test('12 capped candidates launch concurrently on one HPX clock and close one enemy team turn',()=>{
  const {e,b,enemies,events}=denseEnemyFixture(12),finished=[];
  e.onEnemyActorBoundary=id=>{assert.equal(b.projectiles.length,0);finished.push(id);};
  stepUntil(e,()=>new Set(b.projectiles.map(p=>p.owner)).size===12);
  assert.equal(b.enemyTurn.groups.length,1);
  assert.equal(new Set(b.projectiles.map(p=>p.shot)).size,12);
  assert.equal(b.phase,'enemy');
  stepUntil(e,()=>b.teamEnds[1]===1);
  assert.equal(b.shot,12);assert.equal(finished.length,12);
  assert.equal(new Set(finished).size,12);
  assert.ok(enemies.every(u=>u.acted));
  assert.equal(events.filter(ev=>ev.type==='enemyStall').length,0);
});

test('one actor finishing or dying cannot remove another actor’s volley, and simultaneous flight reloads',()=>{
  const {e,b,enemies,Engine}=denseEnemyFixture(3);
  stepUntil(e,()=>new Set(b.projectiles.map(p=>p.owner)).size===3);
  const [short,volley,dead]=enemies;
  // AP01 is a player passive. Supply its real queue payload to exercise the
  // common release path concurrently without changing enemy progression.
  for(const u of [volley,dead])e.groupAction(u).volley={
    template:structuredClone(b.projectiles.find(p=>p.owner===u.id)),remaining:1,
    elapsed:0,interval:.5,index:0,angle:u.angle,power:u.lastPower,
  };
  for(const p of [...b.projectiles])if(p.owner===short.id)e.remove(p);
  const committed=b.projectiles.find(p=>p.owner===dead.id);
  dead.dead=true;dead.hp=0;
  e.tick();
  assert.equal(e.groupAction(short).state,'done');
  assert.ok(e.groupAction(volley).volley);
  assert.equal(e.groupAction(dead).volley,undefined);
  assert.ok(b.projectiles.includes(committed),'a released projectile must survive its owner');
  const saved=JSON.parse(JSON.stringify(b));
  assert.ok(C.validEnemyTurn(saved));
  assert.ok(C.validate({...C.defaults(),saved}).saved.enemyTurn);
  const damaged=structuredClone(saved);damaged.enemyTurn.actions[1].shot=damaged.enemyTurn.actions[0].shot;
  assert.equal(C.validEnemyTurn(damaged),false);
  const resumed=new Engine(saved),closed=[];
  resumed.onEnemyActorBoundary=id=>{closed.push(id);};
  for(const engine of [e,resumed])stepUntil(engine,()=>engine.b.teamEnds[1]===1);
  assert.equal(b.shot,resumed.b.shot);
  assert.equal(b.nextId,resumed.b.nextId);
  assert.equal(b.rng,resumed.b.rng);
  assert.deepEqual(b.units.map(u=>[u.hp,u.focus,u.acted]),resumed.b.units.map(u=>[u.hp,u.focus,u.acted]));
  assert.equal(closed.length,3);
});

test('a native long projectile frames its actual approach before HPX damage',t=>{
  let clock=0;
  t.mock.method(performance,'now',()=>clock);
  const {e,b,enemies,heroes,events}=denseEnemyFixture(2),[u]=enemies,[target]=heroes;
  e.worldBodies.place(u,{x:0,y:0,z:0},true);
  e.worldBodies.place(target,{x:18,y:0,z:0},true);
  e.worldBodies.place(enemies[1],{x:0,y:4,z:0},true);
  e.worldBodies.place(heroes[1],{x:18,y:4,z:0},true);
  const aim=e.bestShot(u,C.SKILLS.A02,target);
  assert.ok(aim.reachable);
  const ids=enemies.map(u=>u.id);
  Object.assign(b,{side:1,phase:'enemy',active:u.id,queue:ids,turnAge:.5,
    enemyTurn:{version:1,groups:[{members:ids,solo:false}],cursor:0,next:0,review:0,completed:[],
      actions:ids.map(owner=>({owner,state:'ready'}))}});
  // A single real shot in this group isolates the relationship between a
  // common camera shot and the actual HPX arrival. Its peer can still move.
  enemies[1].loadout=[];
  const scene={x:0,y:0,scale:30,viewYaw:0,viewPitch:1,reducedMotion:{matches:false},
    get cx(){return this.x;},get cy(){return this.y;},get zoomLevel(){return this.scale;},
    currentLens:()=>({elevation:0}),
    fieldCoverage(points){
      return {coverage:points.filter(p=>Math.abs(p.world.x-this.cx)<5).length/points.length,occluded:false};
    },
    frameCutscene(points,zoom){return {x:points[0].world.x,y:0,z:0,zoom};}};
  const projection={forward:(x,y)=>({x,y}),inverse:(x,y)=>({x,y})};
  e.onEvent=ev=>{events.push(ev);observeEncounter(scene,e,ev);};
  followEncounter(scene,e,projection,300,220);
  assert.ok(e.fireFor(u,'A02',aim.angle,aim.power,true,undefined,target));
  const unchecked=new e.constructor(JSON.parse(JSON.stringify(b)));
  const other=unchecked.unit(target.id),hp=target.hp;
  let framed=false;
  for(let i=1;i<=100&&target.hp===hp;i++){
    clock=i*1000/30;
    e.tick(1/30);unchecked.tick(1/30);
    followEncounter(scene,e,projection,300,220);
    if(target.hp===hp&&Math.abs(scene.cx-18)<5)framed=true;
  }
  assert.ok(framed);
  assert.ok(target.hp<hp);
  assert.deepEqual([other.hp,unchecked.b.shot,unchecked.b.rng], [target.hp,b.shot,b.rng]);
  const damage=events.find(ev=>ev.name==='worldDamage'&&ev.hit.targetId===target.id);
  assert.equal(damage.hit.owner,u.id);
});

test('group resume delivers only the remaining actor boundaries and validates attack ownership',()=>{
  const {e,b,enemies,Engine}=denseEnemyFixture(3),delivered=[];
  e.onEnemyActorBoundary=id=>{delivered.push(id);return delivered.length===1;};
  stepUntil(e,()=>b.enemyTurn?.actions.some(a=>a.state==='flight'));
  const inFlight=JSON.parse(JSON.stringify(b));
  assert.ok(C.validEnemyTurn(inFlight));
  const altered=structuredClone(inFlight);
  const projectile=altered.projectiles[0];
  projectile.owner=enemies.find(u=>u.id!==projectile.owner).id;
  assert.equal(C.validEnemyTurn(altered),false);
  const mislabeled=structuredClone(inFlight);
  mislabeled.units.find(u=>u.id===enemies[0].id).honroMidboss=true;
  assert.equal(C.validEnemyTurn(mislabeled),false);
  const missing=structuredClone(inFlight);
  missing.queue.shift();
  assert.equal(C.validEnemyTurn(missing),false);
  stepUntil(e,()=>delivered.length===1);
  const boundary=JSON.parse(JSON.stringify(b));
  assert.ok(C.validEnemyTurn(boundary));
  assert.deepEqual(boundary.enemyTurn.delivered,delivered);
  const duplicate=structuredClone(boundary);
  duplicate.enemyTurn.completed.push(delivered[0]);
  assert.equal(C.validEnemyTurn(duplicate),false);
  const resumed=new Engine(boundary);
  resumed.onEnemyActorBoundary=id=>{delivered.push(id);};
  stepUntil(resumed,()=>resumed.b.teamEnds[1]===1);
  assert.equal(new Set(delivered).size,3);
  assert.equal(delivered.length,3);
  assert.equal(resumed.b.shot,3);
});

test('resuming a charged probe and a committed aim preserves the remaining budget and shot',t=>{
  let clock=0;
  t.mock.method(performance,'now',()=>++clock);
  const {e,b,enemies,heroes,Engine}=denseEnemyFixture(3),actor=enemies[0],target=heroes[0];
  stepUntil(e,()=>b.enemyTurn?.actions.length===3);
  function splitProbe(engine){
    engine.aiPredictSteps=function*(u,skill,angle,power,victim){
      yield; // Pause a successful candidate midway through the prediction.
      return {unit:victim.id,damage:32};
    };
  }
  splitProbe(e);
  const advance=(engine,condition)=>{
    for(let tick=0;tick<1000&&!condition();tick++){
      engine.planningBudget(1);
      engine.worldEnemyAction(engine.unit(actor.id),engine.unit(target.id),[C.SKILLS.A02]);
      engine.planningBudget();
    }
    assert.ok(condition());
  };
  advance(e,()=>!!e.groupAction(actor)?.navigation?.probe);
  const working=JSON.parse(JSON.stringify(b)),pending=e.groupAction(actor).navigation;
  assert.ok(C.validEnemyTurn(working));
  const resumed=new Engine(working),u=resumed.unit(actor.id);
  splitProbe(resumed);
  advance(resumed,()=>!!u.aiAim);
  assert.equal(resumed.groupAction(u).navigation.probes,pending.probes);
  const aim=JSON.parse(JSON.stringify(working)),committed={...u.aiAim};
  assert.ok(C.validEnemyTurn(aim));
  const restored=new Engine(aim);
  assert.deepEqual(restored.unit(u.id).aiAim,committed);
  for(const engine of [resumed,restored])stepUntil(engine,()=>engine.b.teamEnds[1]===1);
  assert.deepEqual([aim.rng,aim.shot,aim.nextId], [working.rng,working.shot,working.nextId]);
  assert.deepEqual(aim.units.map(u=>[u.hp,u.focus]),working.units.map(u=>[u.hp,u.focus]));
});

test('shared planning denial grants the next actor first access without tripping the idle guard',()=>{
  const {e,b,enemies,events}=denseEnemyFixture(3);
  stepUntil(e,()=>b.enemyTurn?.actions.length===3);
  for(let tick=0;tick<195;tick++){
    e.planningBudget(0);e.tick(1/30);e.planningBudget();
  }
  assert.ok(enemies.every(u=>!u.acted&&e.groupPlanningState(u)==='waiting'));
  assert.equal(events.filter(event=>event.type==='enemyStall').length,0);
  stepUntil(e,()=>b.teamEnds[1]===1);
  assert.equal(b.shot,3);
});

test('a legacy solo flight completes once before the remaining saved queue groups',()=>{
  const {e,b,enemies,Engine}=denseEnemyFixture(3);
  Object.assign(b,{side:1,phase:'enemy',active:enemies[0].id,queue:enemies.map(u=>u.id)});
  assert.ok(e.fire('A02',0,.5,true));
  const resumed=new Engine(JSON.parse(JSON.stringify(b))),closed=[];
  resumed.onEnemyActorBoundary=id=>{closed.push(id);};
  resumed.tick();
  assert.equal(resumed.b.enemyTurn.groups[0].solo,true);
  assert.equal(resumed.b.enemyTurn.groups[1].members.length,2);
  stepUntil(resumed,()=>resumed.b.teamEnds[1]===1);
  assert.equal(closed[0],enemies[0].id);
  assert.equal(new Set(closed).size,3);
  assert.equal(resumed.b.shot,3);
});

test('group construction prefers local XYZ, preserves elite candidates, and caps forced merges',()=>{
  function groups(xs,zs=[],solo=false){
    const {e,b,enemies}=denseEnemyFixture(xs.length);
    enemies.forEach((u,i)=>{
      const at={x:xs[i],y:0,z:0};
      e.worldBodies.place(u,at,true);
      u.group=1;u.elite=true;
      if(solo&&i===0)u.actionPolicy='solo';
    });
    const position=e.enemyPosition.bind(e);
    if(zs.length)e.enemyPosition=u=>({...position(u),z:zs[enemies.indexOf(u)]});
    stepUntil(e,()=>!!b.enemyTurn);
    return b.enemyTurn.groups;
  }
  assert.deepEqual(groups([0,1,2,3,4,5,6,7,8,9]).map(g=>g.members.length),[10]);
  assert.deepEqual(groups([0,1,2,3,4,5,45,46,47,48]).map(g=>g.members.length).sort(),[4,6]);
  assert.equal(groups([0,1,2,40,41,42,80,81,82,83]).length,3);
  assert.equal(groups([0,2,40,42,80,82,120,122]).length,3);
  assert.deepEqual(groups([0,1,2,3],[0,0,20,20]).map(g=>g.members.length).sort(),[2,2]);
  assert.equal(groups([0,1,2,3],[],true).filter(g=>g.solo).length,1);
});

test('walking, a committed bite and an independent ranged attack overlap in HPX',()=>{
  const previous=C.SKILLS.HBM01;
  C.SKILLS.HBM01={...C.SKILLS.S01,id:'HBM01',mode:'beastBite',enemyOnly:true,cost:0,damage:32,radius:24};
  try{
    const {e,b,enemies,heroes}=denseEnemyFixture(3);
    const [shooter,biter,walker]=enemies;
    Object.assign(biter,{honroType:'beast',honroVariant:'hound',r:32,h:88,loadout:['HBM01']});
    Object.assign(walker,{fixed:false,moveLeft:600,maxMove:600});
    for(const [u,x,y] of [
      [shooter,0,0],[heroes[0],4,0],[biter,0,5],[heroes[1],.85,5],[walker,0,16],[heroes[2],9,16],
    ])e.worldBodies.place(u,{x,y,z:0},true);
    stepUntil(e,()=>!!biter.beastAction&&b.projectiles.some(p=>p.owner===shooter.id)&&e.actorWorld(walker).x>.02);
    const hp=heroes[1].hp;
    stepUntil(e,()=>heroes[1].hp<hp);
    assert.equal(biter.beastAction.target,heroes[1].id);
    stepUntil(e,()=>b.teamEnds[1]===1);
    assert.ok(enemies.every(u=>u.acted));
  }finally{if(previous)C.SKILLS.HBM01=previous;else delete C.SKILLS.HBM01;}
});

test('endless shared planning denial exhausts the saved turn budget and completes each actor once',()=>{
  const {e,b,enemies,events,Engine}=denseEnemyFixture(3),closed=[];
  stepUntil(e,()=>b.enemyTurn?.actions.length===3);
  for(let tick=0;tick<990;tick++){e.planningBudget(0);e.tick(1/30);}
  const saved=JSON.parse(JSON.stringify(b));
  assert.ok(C.validEnemyTurn(saved));
  assert.ok(saved.enemyTurn.actions.every(a=>a.clock.age>=30));
  const restored=new Engine(saved,event=>events.push(event));
  restored.onEnemyActorBoundary=id=>closed.push(id);
  for(let i=0;i<960&&saved.phase!=='aim';i++){restored.planningBudget(0);restored.tick(1/30);}
  assert.equal(saved.phase,'aim');
  assert.equal(saved.teamEnds[1],1);
  assert.deepEqual(closed.slice().sort(),enemies.map(u=>u.id).sort());
  assert.equal(events.filter(event=>event.reason==='planning-deadline').length,3);
});

test('a non-terminating owned shot and a remaining settle flag do not block the final group',()=>{
  const {e,b,enemies,events}=denseEnemyFixture(3),closed=[];
  e.onEnemyActorBoundary=id=>closed.push(id);
  stepUntil(e,()=>b.enemyTurn?.actions.length===3&&b.enemyTurn.actions.every(a=>a.state==='flight'));
  const shot=b.enemyTurn.actions[0].shot;
  const projectile=e.stepProjectile.bind(e);
  e.stepProjectile=(p,dt)=>{if(p.shot!==shot)projectile(p,dt);};
  stepUntil(e,()=>!b.enemyTurn?.actions.some(a=>a.shot!==shot&&a.state==='flight'));
  assert.ok(b.projectiles.some(p=>p.shot===shot));
  const hp=b.units.find(u=>u.side===0).hp;
  e.settleBusy=()=>true;
  stepUntil(e,()=>b.phase==='aim',1500);
  assert.equal(b.units.find(u=>u.side===0).hp,hp);
  assert.deepEqual(closed.slice().sort(),enemies.map(u=>u.id).sort());
  assert.equal(events.filter(ev=>ev.reason==='flight-deadline').length,1);
  assert.equal(events.filter(ev=>ev.reason==='group-settle-deadline').length,1);
});

test('a solo actor in an orphaned review and the following team both finish',()=>{
  const {e,b,u,events}=fixture(),closed=[];
  e.onEnemyActorBoundary=id=>closed.push(id);
  e.enemyAction=()=>{b.phase='review';b.visualReview=true;b.reviewLeft=1;};
  e.settleBusy=()=>true;
  stepUntil(e,()=>b.phase==='aim',1400);
  assert.equal(b.teamEnds[1],1);
  assert.deepEqual(closed,[u.id]);
  assert.equal(events.filter(ev=>ev.reason==='review-deadline').length,1);
});

test('allied casts overlap, authored NPCs act solo, and a resumed group delivers each boundary once',async()=>{
  const {b,Engine,target,u}=fixture();
  target.x=700;target.y=36;u.x=350;u.y=36;
  const ids=['ally-mage-a','ally-mage-b','npc-damheo'];
  const allies=ids.map((id,i)=>C.makeUnit('mage',2,0,36+i*44,{
    id,fixed:true,honroAlly:true,allyRole:'daoist',hp:300,maxHp:300,loadout:['M01'],
  }));
  b.units.push(...allies);
  b.honroState={combatLog:[],allyQueue:{ids,index:0,returnActive:target.id,phase:'begin',elapsed:0}};
  b.honroCounters={allyActions:0};
  Object.assign(b,{active:target.id,phase:'ally',side:0,queue:[]});
  const scope={HONRO_CORE:C,HonroProgression:{recordHeal(){},shieldAdded(){}}};
  vm.runInNewContext(await readFile('shared/runtime/world.js','utf8'),scope);
  vm.runInNewContext(await readFile('shared/runtime/allies.js','utf8'),scope);
  const attach=(engine,closed)=>{
    scope.HonroAllies.attach({event(){}},engine);
    engine.onAllyActorBoundary=id=>{closed.push(id);};
    return engine;
  };
  const closed=[],engine=attach(new Engine(b),closed);
  stepUntil(engine,()=>new Set(b.projectiles.map(p=>p.owner)).size===2,900);
  assert.deepEqual(b.allyTurn.groups.map(group=>group.solo),[false,true]);
  assert.deepEqual(b.allyTurn.groups[1].members,['npc-damheo']);
  assert.equal(b.units.find(u=>u.id==='npc-damheo').actionPolicy,'solo');
  const snapshot=JSON.parse(JSON.stringify(b));
  assert.ok(C.validAllyTurn(snapshot));
  assert.ok(C.validate({...C.defaults(),saved:snapshot}).saved);
  const restored=attach(new Engine(snapshot),closed);
  stepUntil(restored,()=>snapshot.phase==='transition',1200);
  assert.deepEqual(closed.slice(0,2).sort(),ids.slice(0,2));
  assert.equal(closed[2],ids[2]);
  const log=snapshot.honroState.combatLog.map(row=>row.actor);
  assert.deepEqual(log.slice(0,2).sort(),ids.slice(0,2));
  assert.equal(log[2],ids[2]);
  assert.equal(snapshot.honroCounters.allyActions,3);
  assert.equal(snapshot.teamEnds[0],1);
  assert.equal(snapshot.active,target.id);
  assert.equal(snapshot.honroState.allyQueue,null);
});

test('the old allied review queue resumes without repeating a committed role action',async()=>{
  const {b,Engine,target}=fixture();
  const id='npc-yeonsil',ally=C.makeUnit('knight',2,50,36,{id,fixed:true,honroAlly:true,allyRole:'healer'});
  b.units.push(ally);
  Object.assign(b,{side:0,phase:'ally',active:id,queue:[],honroState:{
    combatLog:[{round:b.round,actor:id,action:'heal',target:target.id}],
    allyQueue:{ids:[id],index:0,returnActive:target.id,phase:'after',elapsed:.1,started:true},
  },honroCounters:{allyActions:1}});
  const scope={HONRO_CORE:C,HonroWorld:{allyActionPolicy:()=> 'solo'}};
  vm.runInNewContext(await readFile('shared/runtime/allies.js','utf8'),scope);
  const engine=new Engine(JSON.parse(JSON.stringify(b))),closed=[];
  scope.HonroAllies.attach({event(){}},engine);
  engine.onAllyActorBoundary=id=>{closed.push(id);};
  stepUntil(engine,()=>engine.b.phase==='transition');
  assert.deepEqual(closed,[id]);
  assert.equal(engine.b.honroCounters.allyActions,1);
  assert.equal(engine.b.honroState.combatLog.length,1);
});

test('the enemy group calls no member decision before presentation, and resumes together',()=>{
  const {e,b,enemies}=denseEnemyFixture(3),calls=[];
  let cameraReady=false;
  e.onAutomatedGroupEntry=entry=>{
    assert.deepEqual(entry.members,enemies.map(u=>u.id));
    return cameraReady;
  };
  const decide=e.enemyAction.bind(e);
  e.enemyAction=u=>{calls.push(u.id);decide(u);};
  stepUntil(e,()=>b.enemyTurn?.entry?.elapsed>0);
  for(let tick=0;tick<12;tick++)e.tick();
  assert.equal(b.shot,0);assert.deepEqual(calls,[]);
  cameraReady=true;
  e.tick();
  assert.equal(b.enemyTurn.entry.passed,true);
  assert.deepEqual(calls,enemies.map(u=>u.id));
  stepUntil(e,()=>b.phase==='aim');
  assert.equal(b.shot,3);
});

test('a saved entry with no ready callback expires without a per-actor barrier',()=>{
  const {e,b,Engine}=denseEnemyFixture(3);
  e.onAutomatedGroupEntry=()=>false;
  stepUntil(e,()=>b.enemyTurn?.entry?.elapsed>=.4);
  const saved=JSON.parse(JSON.stringify(b));
  assert.ok(C.validEnemyTurn(saved));
  const restored=new Engine(saved);
  restored.onAutomatedGroupEntry=()=>false;
  stepUntil(restored,()=>saved.enemyTurn?.entry?.passed,17);
  assert.equal(saved.enemyTurn.entry.elapsed,.9);
  stepUntil(restored,()=>saved.phase==='aim');
  assert.equal(saved.shot,3);
});

test('disposing the presentation callback lets the next ready group act immediately',()=>{
  const {e,b}=denseEnemyFixture(3);
  e.onAutomatedGroupEntry=()=>false;
  stepUntil(e,()=>b.enemyTurn?.entry?.elapsed>0);
  e.onAutomatedGroupEntry=undefined;
  e.tick();
  assert.equal(b.enemyTurn.entry.passed,true);
});
