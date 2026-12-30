import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import {C,arena,encounter,groupTurn,answer} from './monster-ai-fixture.mjs';
import {canonPattern} from '../../tests/monster-effects-helpers.mjs';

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

test('strike one of those held by the same thing and it lets go of all of them',()=>{
  const q=arena('crow'),{e,b,foe,map}=q;
  map.actorSites={};b.tvCteCampaign=true;b.honroState={flags:{}};
  foe.tvBehavior={mission:'wait',trigger:'flag',flag:'open',alarm:'strand'};
  const mate=peer(q,foe,{x:12,y:16,z:0});
  e.refreshActivation();assert(!foe.awake&&!mate.awake);
  mate.aggroUntil=b.round+2;e.refreshActivation();assert(foe.awake&&mate.awake);
});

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
  // MONSTER-CORE M2: the amount is the mourner's own 곡소리 power, not a share of the ally's maxHp.
  const power=e.effective(C.SKILLS.HMO01,foe).damage;
  for(let i=0;i<2;i++){
    const hp=mate.hp;
    groupTurn(q);assert.equal(mate.hp,Math.min(mate.maxHp,hp+Math.round(power)));assert.equal(mate.shield,Math.round(power*.6));
    mate.shield=0;b.round+=3;
  }
  const before=mate.hp;groupTurn(q);assert.equal(mate.hp,before);
  assert(foe.honroMonsterWindup);
});

function nativePattern(id,d){
  const q=encounter(id),{e,b,hero,foe,map}=q;
  b.tvCteCampaign=true;map.actorSites={};
  b.honroState={stage8Bier:{completedOnce:1,status:'settled',originActualPose:{x:0,y:0}}};
  e.worldBodies.place(hero,{x:10+d,y:12,z:0},true);
  foe.elite=true;
  return q;
}
function release(q){
  answer(q);q.b.round++;groupTurn(q);
}
for(const [id,meters,move] of [
  ['bridgeWarden',1.8,'tremor'],['bridgeWarden',3.5,'sweep'],['bridgeWarden',7,'fall'],
  ['naruWarden',1.7,'push'],['naruWarden',3,'sweep'],
  ['bier',3,'wail'],['bier',7,'fall'],['sodanOmen',4,undefined],
  ['bierRepair',3,'fall'],['geuseundae',2,undefined],
  ...['mourner','volley','boar','lantern'].flatMap(id=>[[id,2,'strike'],[id,id==='boar'?1.55:5,'volley']])
])test(id+' '+(move??'base')+' publishes, saves and lands only after response',()=>{
  const q=nativePattern(id,meters);
  groupTurn(q);
  const w=q.foe.honroMonsterWindup;
  assert(w,q.foe.intent);assert.equal(w.move,move);
  assert(q.events.some(v=>v.fieldAudio?.phase==='prepare'&&v.fieldAudio.skill===(move??id)));
  for(const dodge of [false,true]){
    const e=new q.Engine(JSON.parse(JSON.stringify(q.b))),b=e.b,hero=e.unit(q.hero.id),foe=e.unit(q.foe.id);
    assert.equal(foe.honroMonsterWindup?.serial,w.serial);
    const r={e,b,hero,foe};answer(r);
    // The body its bite belongs to, for the ordinary turn after a miss.
    if(dodge&&['geuseundae','boar'].includes(id))foe.honroVariant=id==='boar'?'boar':'hound';
    if(dodge)e.worldBodies.place(hero,{x:12,y:18,z:0},true);
    q.events.length=0;b.round++;groupTurn(r);
    // Dodged, an elite drops the blow and spends the turn on an ordinary one.
    if(dodge)assert(!foe.honroMonsterWindup||foe.honroMonsterWindup.serial!==w.serial);
    else assert(hero.hp<hero.maxHp,foe.intent);
    if(!dodge&&['push','wail','tremor'].includes(move))assert(hero.hpx.velocity.x>0);
    if(dodge)assert.equal(foe.honroMonsterState.cooldown,1);
  }
});
test('a bridge pulse cannot jump onto a body in air or across a lost support',()=>{
  for(const airborne of [true,false]){
    const q=nativePattern('bridgeWarden',1.5),{e,hero}=q;
    groupTurn(q);answer(q);
    if(airborne)e.worldBodies.place(hero,{x:11.5,y:12,z:.8},true);
    else e.connectedSupport=()=>false;
    q.b.round++;Object.assign(q.b,{phase:'enemy',side:1,active:q.foe.id,turnAge:.5});
    q.foe.acted=false;e.enemyAction(q.foe);
    assert.equal(hero.hp,hero.maxHp);
  }
});
test('only a settled procession permits repair, interruption or finite healing',()=>{
  for(const interrupt of [true,false]){
    const q=nativePattern('bierRepair',2.5),{b,e,hero,foe}=q;
    const boss=peer(q,foe,{x:10,y:15,z:0});boss.honroType='bier';boss.id='boss';boss.hp=900;
    groupTurn(q);assert.equal(foe.honroMonsterWindup.shape,'repair');
    if(interrupt){foe.elite=false;e.hurt(foe,35,hero.id,true);}
    release(q);assert.equal(boss.hp,interrupt?900:970);
  }
  const q=nativePattern('bier',3);q.b.honroState.stage8Bier.completedOnce=0;
  assert(!q.e.tryEnemySpecialAction(q.foe,q.hero));
});
test('a ghost link can be severed, and cooperation never releases an old curse',()=>{
  for(const action of ['hit','sever','coop']){
    const q=nativePattern('sodanOmen',3),{e,b,hero,foe}=q;
    const ghost=peer(q,foe,{x:10,y:14,z:0});ghost.honroType='ghost';
    groupTurn(q);assert.equal(foe.honroMonsterWindup?.linked,ghost.id);
    if(action==='sever')e.hurt(ghost,40,hero.id,true);
    if(action==='coop')b.honroState.sodanCoop=true;
    release(q);assert.equal(!!hero.honroMonsterCondition,action==='hit');
    assert.equal(!!ghost.honroMonsterState.omen,action==='hit');
  }
});
test('three connected receiver flames merge with conserved current HP, or are interrupted',()=>{
  for(const interrupt of [false,true]){
    const q=nativePattern('dokkaebibul',3),{e,hero,foe}=q;
    foe.honroMonsterGroup='receiver-fires';
    const a=peer(q,foe,{x:10,y:14,z:0}),b=peer(q,a,{x:11.5,y:14,z:0});b.hp=400;
    groupTurn(q);assert.equal(foe.honroMonsterWindup?.linked,a.id);
    if(interrupt)e.hurt(a,40,hero.id,true);
    release(q);assert.equal(foe.hp,interrupt?2000:4400);
    assert.equal(!!a.honroMonsterState.mergedInto,!interrupt);
  }
});

test('an elite hound calls only a visible member of its pack',()=>{
  const q=nativePattern('volley',2),{foe}=q;
  Object.assign(foe,{honroVariant:'hound',honroType:'beast',honroCluster:'pine',monsterKind:'hound',loadout:['HBM01']});
  const stranger=peer(q,foe,{x:10,y:11,z:0});
  stranger.honroCluster='road';stranger.hp=stranger.maxHp*.5;
  const pack=peer(q,stranger,{x:10,y:14,z:0});
  pack.honroCluster='pine';
  // MONSTER-CORE M2: an unhurt pack is not worth a howl; the hound attacks instead.
  pack.hp=pack.maxHp;groupTurn(q);
  assert.notEqual(foe.intent,'낮은 울음');assert(!pack.shield);
  q.foe.honroMonsterWindup=undefined;q.foe.honroMonsterState={};q.b.round+=3;
  pack.hp=pack.maxHp*.7;groupTurn(q);
  assert.equal(foe.intent,'낮은 울음');
  assert.equal(pack.shield,Math.round(q.e.effective(C.SKILLS.HBM01,foe).damage*.6),'the shield is the hound bite power');
  assert(!stranger.shield);
});

test('a stag reserves its sweep for a cluster and a boar needs an open run',()=>{
  for(const kind of ['stag','boar']){
    const q=nativePattern(kind,kind==='stag'?2:1),{foe,e,hero}=q;
    foe.elite=false;
    assert(!e.tryEnemySpecialAction(foe,hero));
    const other=kind==='stag'&&peer(q,hero,{x:12,y:13,z:0});
    if(!other) e.worldBodies.place(hero,{x:12,y:12,z:0},true);
    groupTurn(q);
    assert.equal(foe.honroMonsterWindup?.shape,'lane');
    answer(q);
    if(other)answer({...q,hero:other});
    q.b.round++;groupTurn(q);
    assert(hero.hp<hero.maxHp,kind+' '+foe.intent);
  }
});

function patrol(kind,from,walls=[],height=1.15){
  const q=arena(kind,walls),{e,b,hero,foe,map}=q;
  map.actorSites={};b.tvCteCampaign=true;b.honroStage=7;
  foe.tvBehavior={mission:'defend',mind:'tactical',radius:8};
  e.worldBodies.place(foe,{x:10,y:12,z:height},true);
  e.worldBodies.place(hero,{x:8,y:12,z:0},true);
  e.refreshActivation();assert(foe.awake);
  e.worldBodies.place(foe,from,true);
  e.worldBodies.place(hero,{x:26,y:12,z:0},true);
  b.round+=2;
  return q;
}

for(const [kind,x,z] of [['lantern',14,4.15],['crow',10,5],['bat',10,1.15],['shade',14,0]]){
  test('defender returns on its own motor and stays out of eight queues '+kind,()=>{
    const home=kind==='shade'?0:kind==='bat'?4.15:1.15;
    const q=patrol(kind,{x,y:12,z},[],home),{e,b,foe,events,scale}=q;
    let turns=0,unpaid=0;
    for(let i=0;i<8;i++,b.round++){
      e.refreshActivation();
      if(!e.combatEnemies().includes(foe))continue;
      turns++;
      const start={...e.actorWorld(foe)};
      groupTurn(q,15);
      const p=e.actorWorld(foe);
      unpaid=Math.max(unpaid,Math.hypot(p.x-start.x,p.y-start.y,p.z-start.z)*scale-(foe.maxMove-foe.moveLeft));
    }
    const p=e.actorWorld(foe);
    assert(Math.hypot(p.x-10,p.y-12,p.z-home)<=1,JSON.stringify({p,turns}));
    assert.equal(turns,1);
    assert(unpaid<=1,String(unpaid));
    assert(!events.some(v=>v.type==='enemyStall'));
  });
}

const ridge=height=>({id:'ridge',kind:'rock',material:'rock',surfaceId:'ridge',landable:false,
  points:[12,2,0,12,22,0,12,2,height,12,2,height,12,22,0,12,22,height]});

test('flight home crosses above rock before descending, paying over multiple turns',()=>{
  const q=patrol('lantern',{x:14,y:12,z:4.15},[ridge(3.6)]),{e,b,foe,scale}=q;
  foe.maxMove=1.6*scale;
  let turns=0;
  for(;turns<8;turns++,b.round++){
    e.refreshActivation();
    if(!foe.awake)break;
    const a={...e.actorWorld(foe)};
    groupTurn(q);
    const p=e.actorWorld(foe);
    assert(Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z)<=1.61);
    if(p.x>=12)assert(p.z>=3.6);
  }
  const p=e.actorWorld(foe);
  assert(turns>2&&turns<8&&Math.hypot(p.x-10,p.y-12,p.z-1.15)<=1,JSON.stringify({turns,p}));
});

test('blocked return rests until the scene, displaced body or alarm changes',()=>{
  const q=patrol('lantern',{x:14,y:12,z:4.15},[ridge(9)]),{e,b,foe}=q;
  e.refreshActivation();groupTurn(q);
  for(let i=0;i<8;i++,b.round++){
    e.refreshActivation();assert(!e.combatEnemies().includes(foe));
  }
  b.sceneVersion=(b.sceneVersion??0)+1;
  e.refreshActivation();assert(foe.tvDuty.returning);groupTurn(q);
  foe.aggroUntil=b.round;
  e.refreshActivation();assert(foe.awake&&!foe.tvDuty.returning);
  b.round+=3;e.refreshActivation();assert(foe.tvDuty.returning);groupTurn(q);
  e.worldBodies.place(foe,{x:10,y:12,z:3},true);
  e.refreshActivation();assert(foe.tvDuty.returning);groupTurn(q);
  b.round++;e.refreshActivation();assert(!foe.awake);
});

test('a low divider between equal flight levels needs a paid climb and descent',()=>{
  const q=patrol('crow',{x:14,y:12,z:1.15},[ridge(2)]),{e,b,foe}=q;
  let peak=0;
  const step=e.stepWorldBodies.bind(e);
  e.stepWorldBodies=dt=>{step(dt);peak=Math.max(peak,e.actorWorld(foe).z);};
  for(let i=0;i<6;i++,b.round++){
    e.refreshActivation();
    if(foe.awake)groupTurn(q);
  }
  const p=e.actorWorld(foe);
  assert(peak>2&&Math.hypot(p.x-10,p.y-12,p.z-1.15)<=1,JSON.stringify({p,peak}));
});

test('cancelling an unfinished return drops its iterator, path and attack plan',()=>{
  const {e,foe}=patrol('lantern',{x:14,y:12,z:4.15});
  e.refreshActivation();e.planningBudget(0);e.returnHome(foe);
  assert(e.returnSteps.has(foe));
  e.clearAutomatedIntent(foe);
  assert(!e.returnSteps.has(foe)&&!foe.tvPath&&!e.worldAttackPlans.has(foe));
});

test('a normal sentry with a covered primary fires on an open alternative unless ordered',()=>{
  const wall={id:'screen',kind:'rock',material:'rock',surfaceId:'screen',landable:false,
    points:[11,2,0,11,22,0,11,2,10,11,2,10,11,22,0,11,22,10]};
  for(const mode of ['covered','ordered','sliding']){
    const ordered=mode==='ordered';
    const q=arena('human',[wall]),{e,b,hero,foe,map}=q;
    map.actorSites={};b.tvCteCampaign=true;b.difficulty='normal';
    foe.tvBehavior={mission:'hold',mind:'tactical'};
    e.worldBodies.place(hero,{x:12.5,y:12,z:0},true);
    const other=peer(q,hero,{x:5,y:12,z:0});
    if(ordered){foe.honroTargetId=hero.id;foe.honroTargetUntil=b.round+1;}
    e.refreshActivation();assert.equal(C.targetFor(e,foe),hero);
    if(mode==='sliding'){
      // Move only the first victim between three slices of the shot planner.
      const work=e.continuePlanning.bind(e);
      let n=0;
      e.continuePlanning=it=>{
        if(n>=3)return work(it);
        const result=it.next();
        e.worldBodies.place(hero,{x:12.5+.2*++n,y:12,z:0},true);
        if(result.done)return result;
      };
    }
    const shots=b.shot;
    groupTurn(q,15);
    assert.equal(b.shot-shots,ordered?0:1,foe.intent);
    assert.equal(other.hp<other.maxHp,!ordered);
    assert.equal(hero.hp,hero.maxHp);
  }
});

for(const sealed of [false,true])test('ground return makes progress or rests at a sealed wall · '+sealed,()=>{
  const q=patrol('shade',{x:12.76,y:12.25,z:0},[],0),{e,b,foe,scale,events}=q;
  for(let i=sealed?-10:0;i<=(sealed?21:10);i++){
    const post=C.makeUnit('knight',1,12*scale,(8.25+i*.75)*scale,{id:'wall'+i,
      honroType:'questTarget',fixed:true,honroObjectiveTarget:true,hp:100,maxHp:100});
    b.units.push(post);
    e.worldBodies.place(post,{x:12,y:8.25+i*.75,z:0},true);
  }
  e.refreshActivation();assert(foe.tvDuty.returning);
  groupTurn(q,15);
  assert(!events.some(v=>v.type==='enemyStall'));
  assert.equal(events.filter(v=>v.type==='enemyRoute').length,1);
  b.round++;e.refreshActivation();
  if(!sealed){
    // The far end of the detour lies beyond a single turn's movement.
    assert(e.actorWorld(foe).x<12);
    if(foe.awake){groupTurn(q,15);b.round++;e.refreshActivation();}
    const p=e.actorWorld(foe);
    assert(Math.hypot(p.x-10,p.y-12,p.z)<=1);
    assert(!events.some(v=>v.type==='enemyStall'));
  }else assert(e.actorWorld(foe).x>12);
  assert(!foe.awake);
});

test('mud push keeps the published direction if the victim sidesteps inside its area',()=>{
  for(const y of [11,13]){
    const q=nativePattern('naruWarden',1.25),{e,b,hero,foe}=q;
    groupTurn(q);assert.equal(foe.honroMonsterWindup.move,'push');
    answer(q);e.worldBodies.place(hero,{x:10.85,y,z:0},true);
    b.round++;groupTurn(q);
    assert(hero.hp<hero.maxHp);
    const v=hero.hpx.velocity;
    assert(v.x>0&&Math.abs(v.y)<.001,JSON.stringify(v));
  }
});

test('wind and procession both damage, but displace a hero once in either group order',()=>{
  let damage;
  for(const reverse of [false,true]){
    const q=encounter('HWD02'),{hero,foe,e,map,b}=q;
    map.actorSites={};b.tvCteCampaign=true;b.honroStage=8;
    b.honroState={stage8Bier:{completedOnce:1,status:'settled'}};
    const mate=peer(q,hero,{x:12.5,y:12.9,z:0}),bier=peer(q,foe,{x:10,y:12.9,z:0});
    delete bier.honroMonsterEffectSkill;
    bier.id='boss';canonPattern(C,bier,'bier');
    Object.assign(foe,{honroTargetId:hero.id,honroTargetUntil:50});
    Object.assign(bier,{honroTargetId:mate.id,honroTargetUntil:50});
    groupTurn(q);groupTurn({...q,foe:bier});
    assert.equal(foe.enemyEffectCast.target,hero.id);
    assert.equal(bier.honroMonsterWindup.move,'wail');
    answer(q);answer({...q,hero:mate});
    let pushes=0;
    e.onAttackImpulse=v=>{if(v.target===hero.id&&v.coupling>0)pushes++;};
    b.round++;groupTurn(q,30,reverse?[bier,foe]:[foe,bier]);
    assert.equal(pushes,1);
    assert(hero.hp<hero.maxHp);
    damage??=hero.maxHp-hero.hp;
    assert.equal(hero.maxHp-hero.hp,damage);
  }
});

function stag(){
  const q=encounter('stag'),{b,foe,map}=q;
  b.tvCteCampaign=true;map.actorSites={};foe.elite=true;foe.honroVariant='stag';foe.honroType='beast';foe.maxMove=550;
  return q;
}
test('a leading stag strikes whoever it can reach, however often it is hit',()=>{
  const q=stag(),{b,e,hero,foe}=q;
  for(let i=0;i<4;i++){
    e.hurt(foe,20,hero.id,true);foe.hp=foe.maxHp;
    const hp=hero.hp;b.round++;groupTurn(q);
    assert(hero.hp<hp,`turn ${i} · ${foe.intent}`);
  }
});
test('a leading stag announces a blow only out of reach, and hunts whoever walks out of it',()=>{
  const q=stag(),{b,e,hero,foe}=q;
  e.worldBodies.place(hero,{x:17.6,y:12,z:0},true);
  groupTurn(q);
  assert.equal(foe.honroMonsterWindup?.kind,'stag',foe.intent);
  answer(q);e.hurt(foe,20,hero.id,true);
  assert(foe.honroMonsterWindup);
  const at=e.actorWorld(foe);
  e.worldBodies.place(hero,{x:at.x,y:at.y+3,z:0},true);
  const hp=hero.hp;b.round++;groupTurn(q);
  assert(hero.hp<hp,foe.intent);
});

test('allies take a turn only when one of them has something to do in it',()=>{
  const scope=Object.assign(Object.create(globalThis),{HONRO_CORE:C});
  vm.runInNewContext(readFileSync('shared/runtime/allies.js','utf8'),Object.assign(scope,{globalThis:scope}));
  for(const [near,expected] of [[false,false],[true,true]]){
    const q=arena('hound'),{e,b,hero,foe,scale}=q;
    const man=C.makeUnit('knight',2,(near?12:27)*scale,12*scale,{id:'npc-woodcutter',fixed:true,honroAlly:true,allyRole:'scout',hp:300,maxHp:300,shield:0,loadout:['S01','S09']});
    man.y+=man.h*.5;b.units.push(man);e.worldBodies.get(man);foe.awake=true;
    b.honroState={combatLog:[]};b.honroCounters={allyActions:0};
    Object.assign(b,{side:0,phase:'aim',active:hero.id});
    scope.HonroAllies.attach({event(){}},e);
    e.completeTeamTransition();
    assert.equal(b.phase==='ally',expected,`${b.phase}`);
    assert.equal(man.shield,expected?0:34);
  }
});
