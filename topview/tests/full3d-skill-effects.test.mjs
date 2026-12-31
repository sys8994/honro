import assert from 'node:assert/strict';
import vm from 'node:vm';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {buildCore} from '../../game/engine/build.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {withWorldCombat} from '../src/world3d-combat.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';

// Production simulation on a deterministic floor. These fixtures do not establish
// browser presentation or normal campaign play.
const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};
const scale=C.COMBAT_UNITS_PER_METER;
const copy=value=>JSON.parse(JSON.stringify(value));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} vs ${b}`);
const floor={id:'ground',surfaceId:'ground',kind:'ground',material:'grass',level:0,landable:true,
  points:[-90,-90,0,90,-90,0,-90,90,0,-90,90,0,90,-90,0,90,90,0]};
const wall={id:'wall',surfaceId:'wall',kind:'rock',material:'rock',landable:false,
  points:[8,-20,0,8,20,0,8,-20,5,8,-20,5,8,20,0,8,20,5]};

function fixture(id,{rank=1,kind='stag',targetAt=4,cover,saved,core=C}={}){
  const collision=buildWorldCollision({bounds:[-90,-90,90,90],
    collision:{version:1,surfaces:cover?[floor,cover]:[floor]}});
  const world={collision,scale,step:1/30,support:collision.support,
    toWorld:(x,y)=>({x:x/scale,y:y/scale,z:0}),
    toLegacy:p=>({x:p.x*scale,y:p.y*scale})};
  world.wrapEngine=(Base,core,terrain)=>withWorldCombat(Base,core,terrain,world);
  const space={legal:()=>true,nearest:()=>null};
  const Engine=spatialEngine(core,space,{},world);
  const b=saved??C.createBattle(1,C.defaults(),'practice');
  const ownerId='p-'+C.SKILLS[id].cls;
  if(!saved){
    const owner=C.makeUnit(C.SKILLS[id].cls,0,0,0,{id:ownerId,loadout:[id],ranks:{[id]:rank},
      focus:10000,maxFocus:10000,critChance:0});
    owner.y=owner.h*.5;
    const target=C.makeUnit('knight',1,targetAt*scale,0,{id:'target',honroVariant:kind,
      hp:2000,maxHp:2000,armor:0,awake:true});
    target.y=target.h*.5;
    Object.assign(b,{honroTopview:true,active:owner.id,side:0,phase:'aim',units:[owner,target],
      projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
  }
  const events=[];
  const e=new Engine(b,event=>events.push(event));
  return {e,b,owner:e.unit(ownerId),target:e.unit('target'),events};
}

function finish(e,{physics=false}={}){
  const frames=[];
  for(let tick=0;tick<400&&e.b.projectiles.length;tick++){
    for(const p of [...e.b.projectiles])e.stepProjectile(p,1/30);
    if(physics)e.stepWorldBodies(1/30);
    frames.push(e.b.projectiles.map(p=>({id:p.id,mode:p.mode,at:copy(p.xyz),age:p.age})));
  }
  assert.equal(e.b.projectiles.length,0,'All finite projectiles must finish');
  return frames;
}

function actorAt(f,id,x,y,{side=1,boss=false,height=0}={}){
  const u=C.makeUnit('knight',side,x*scale,y*scale,{id,honroVariant:'human',hp:2000,maxHp:2000,
    armor:0,awake:true,...(boss?{boss:1}:{})});
  u.y+=u.h*.5;
  f.b.units.push(u);
  const body=f.e.worldBodies.get(u);
  if(height){body.position.z=height;body.ground=null;u.airborne=true;}
  return u;
}

test('O16 children share the representative hit allowance for ground animals and high torso contacts',()=>{
  const rows=[];
  for(const rank of [1,8])for(const [kind,pitch] of [['stag',0],['boar',6],['hound',6],['human',7],['ghost',-8]]){
    const f=fixture('O16',{rank,kind}),{e,b,target}=f;
    let rootTarget;
    const impact=e.impact.bind(e),receipts=[];
    const impulses=[];
    let hitContext;
    const resolved=e.resolvedHit.bind(e);
    e.resolvedHit=(...args)=>{
      const previous=hitContext;
      hitContext={p:args[4],direct:args[3]};
      try{return resolved(...args);}finally{hitContext=previous;}
    };
    e.onAttackImpulse=trace=>{
      if(hitContext?.p?.mode==='convergeSpirit')impulses.push({...trace,id:hitContext.p.id,
        direct:hitContext.direct,count:hitContext.p.hpxChildCount});
    };
    e.impact=(p,h)=>{if(p.mode==='spiritConverge')rootTarget=h.unit?.id;return impact(p,h);};
    const hurt=e.hurt.bind(e);
    e.hurt=(u,amount,owner,direct,p,...rest)=>{
      const before=u.hp;
      const result=hurt(u,amount,owner,direct,p,...rest);
      if(p?.mode==='convergeSpirit')receipts.push({id:p.id,target:u.id,direct,loss:before-u.hp});
      return result;
    };
    assert.equal(e.fire('O16',0,.6,false,undefined,pitch),true);
    const frames=finish(e);
    assert.equal(rootTarget,target.id,`${kind} representative contact`);
    assert.ok(target.hp<2000,`${kind} rank ${rank} actual child damage`);
    const children=new Set(frames.flatMap(frame=>frame.filter(p=>p.mode==='convergeSpirit').map(p=>p.id)));
    assert.equal(children.size,10+Math.floor(rank/2));
    const hits=receipts.filter(row=>row.target===target.id&&row.loss>0);
    assert.ok(hits.length>0);
    const perEvent=new Set();
    for(const row of hits){
      const key=`${row.id}/${row.direct}`;
      assert.equal(perEvent.has(key),false,'One path hit and one terminal hit per child');
      perEvent.add(key);
    }
    assert.ok(hits.length<=children.size*2);
    assert.ok(impulses.some(row=>!row.direct),'Actual terminal impulse');
    const growth=1+.025*(rank-1),spent=new Map();
    for(const row of impulses){
      assert.equal(row.count,children.size);
      const magnitude=Math.hypot(row.base.x,row.base.y,row.base.z);
      const limit=(row.direct?90:60)/row.count*growth;
      assert.ok(magnitude<=limit+1e-7,'60/40 child impulse budget');
      const dot=row.attack.form*row.defense.form+row.attack.qi*row.defense.qi+row.attack.soul*row.defense.soul;
      near(row.coupling,dot);
      near(row.final.x,row.base.x*dot);near(row.final.y,row.base.y*dot);near(row.final.z,row.base.z*dot);
      spent.set(row.id,(spent.get(row.id)??0)+magnitude);
    }
    assert.ok([...spent.values()].every(value=>value<=150/children.size*growth+1e-7));
    rows.push({rank,kind,children:children.size,hpLoss:2000-target.hp,pass:impulses.filter(row=>row.direct).length,
      terminal:impulses.filter(row=>!row.direct).length,baseImpulse:[...spent.values()].reduce((sum,value)=>sum+value,0)});
    assert.equal(b.phase,'flight','The fixture advances projectiles without replacing the action gate');
  }
  assert.ok(rows.some(row=>row.pass>0),'At least one actual curve pass exercises the directional receipt');
  console.log('O16 actual child damage and impulse',JSON.stringify(rows));
});

test('O16 forecast and save restore preserve actual curve damage and independent child identities',()=>{
  for(const rank of [1,8]){
    const f=fixture('O16',{rank}),{e,owner,target}=f;
    const before=JSON.stringify(f.b);
    const predicted=e.predict(owner,C.SKILLS.O16,0,.6,target,true,false,0);
    assert.equal(JSON.stringify(f.b),before,'Forecast is isolated');
    assert.ok(predicted.affected.includes(target.id));
    assert.equal(e.fire('O16',0,.6,false,undefined,0),true);
    for(let tick=0;tick<100&&!f.b.projectiles.some(p=>p.mode==='convergeSpirit');tick++)
      for(const p of [...f.b.projectiles])e.stepProjectile(p,1/30);
    for(let tick=0;tick<7;tick++)for(const p of [...f.b.projectiles])e.stepProjectile(p,1/30);
    const snapshot=copy(f.b),curves=copy(snapshot.projectiles.map(p=>p.curve));
    const resumed=fixture('O16',{rank,saved:copy(snapshot)});
    assert.deepEqual(copy(resumed.b.projectiles.map(p=>p.curve)),curves);
    finish(e);finish(resumed.e);
    assert.equal(resumed.target.hp,target.hp);
    near(predicted.damage,2000-target.hp);
  }
});

test('O14 rank 1 through 8 captures inside the expanded bound and preserves its primary-blast floor',()=>{
  const rows=[];
  for(let rank=1;rank<=8;rank++){
    const f=fixture('O14',{rank,targetAt:40}),at={x:6,y:8,z:0};
    const radius=C.eaterCaptureRadius(rank),old=200+15*rank;
    const mage=fixture('M13',{rank,targetAt:40});
    const blast=mage.e.effective(C.SKILLS.M13,mage.owner).radius;
    near(radius,Math.max(old*1.2,blast));
    const inside=actorAt(f,'inside',at.x+(radius+20)/scale-.02,at.y);
    const outside=actorAt(f,'outside',at.x+(radius+20)/scale+.02,at.y);
    // Boundary includes the actual target proxy radius, as in normal capture.
    inside.r=outside.r=20;
    const eater=f.e.spawnSummon(f.owner,'eater',at.x*scale,at.y*scale,1,rank,false,undefined,'O14',{xyz:at});
    assert.ok(eater);
    near(eater.eaterCaptureRadius,radius);
    assert.equal(inside.eaterCapturedBy,eater.id);
    assert.equal(outside.eaterCapturedBy,undefined);
    assert.equal(eater.summonExpires-f.b.round+1,[2,2,2,3,3,3,4,4][rank-1]);
    rows.push({rank,captureMeters:radius/scale,primaryM13Meters:blast/scale});
  }
  console.log('O14/M13 actual capture radii',JSON.stringify(rows));
});

test('O14 excludes wall, height and boss targets and restores capture without repeating it',()=>{
  const f=fixture('O14',{rank:8,targetAt:40,cover:wall}),at={x:7,y:8,z:0};
  const inside=actorAt(f,'inside',6,8),behind=actorAt(f,'behind',9,8);
  const high=actorAt(f,'high',6.5,8,{height:3}),boss=actorAt(f,'boss',6.5,8.5,{boss:true});
  const eater=f.e.spawnSummon(f.owner,'eater',at.x*scale,at.y*scale,1,8,false,undefined,'O14',{xyz:at});
  assert.equal(inside.eaterCapturedBy,eater.id);
  for(const u of [behind,high,boss])assert.equal(u.eaterCapturedBy,undefined,u.id);
  const saved=copy(f.b),resumed=fixture('O14',{rank:8,cover:wall,saved});
  const stored=resumed.e.unit(eater.id),late=actorAt(resumed,'late',6.3,8.2);
  resumed.e.tickOccult();
  assert.equal(late.eaterCapturedBy,undefined);
  assert.equal(stored.eaterCaptureCount,eater.eaterCaptureCount);
  const captive=resumed.e.unit(inside.id),before=captive.hp;
  const bodyBefore=copy(captive.hpx);
  resumed.e.hurt(stored,10,resumed.owner.id,false);
  assert.ok(captive.hp<before,'Actual eater HP loss transfers to the captured target');
  assert.deepEqual(copy(captive.hpx),bodyBefore,'HP transfer preserves the captured physical state');
  assert.equal(resumed.e.worldBodies.motionState(captive),null,'Captured actors do not run a physical action');
});

test('every new stake cast has exactly one extra turn and two metres on both effective radii',()=>{
  for(const id of ['M07','M08','M09','M10','M99'])for(let rank=1;rank<=8;rank++){
    const f=fixture(id,{rank,targetAt:40});
    assert.equal(f.e.fire(id,0,.4,false,undefined,-30),true,id);
    assert.ok(f.b.projectiles.every(p=>p.stakeRangeRevision===2));
    const inFlight=copy(f.b);
    assert.ok(inFlight,`${id} new cast snapshot validation`);
    assert.ok(inFlight.projectiles.every(p=>p.stakeRangeRevision===2));
    finish(f.e);
    assert.equal(f.b.stakes.length,id==='M09'?2:1,`${id} rank ${rank}`);
    for(const z of f.b.stakes){
      assert.equal(z.rangeRevision,2);
      const legacy={...z};delete legacy.rangeRevision;
      const actual=C.stakeRanges(f.e,z),prior=C.stakeRanges(f.e,legacy);
      near(actual.trigger-prior.trigger,2*scale);
      near(actual.effect-prior.effect,2*scale);
      const oldDuration=(id==='M09'?6:id==='M10'?4:2)+rank-1;
      assert.equal(z.expires-f.b.round,oldDuration+1);
      const expiry=z.expires;
      for(let reload=0;reload<3;reload++){
        const saved=copy(f.b);
        assert.ok(saved,`${id} planted simulation state`);
        const again=fixture(id,{rank,saved});
        const restored=again.b.stakes.find(stake=>stake.id===z.id);
        assert.equal(restored.expires,expiry);
        assert.deepEqual(C.stakeRanges(again.e,restored),actual);
      }
    }
  }
});

test('stake gear and passive growth are applied before the two-metre addition',()=>{
  for(const id of ['M07','M08','M09','M10','M99']){
    const f=fixture(id,{rank:8,targetAt:40});
    f.owner.ranks.MP01=8;
    const z={id:91,skill:id,owner:f.owner.id,side:0,x:0,y:0,rank:8,damage:10,shot:1,effectBoost:.15};
    const old=C.stakeRanges(f.e,z),current=C.stakeRanges(f.e,{...z,rangeRevision:2});
    near(current.trigger-old.trigger,2*scale);
    near(current.effect-old.effect,2*scale);
    if(id==='M08')near(C.lureRadius(f.e,{...z,rangeRevision:2})-C.lureRadius(f.e,z),2*scale);
  }
});

test('saved legacy stakes and in-flight casts retain their previous radius and remaining expiry',()=>{
  for(const id of ['M07','M09','M99']){
    const f=fixture(id,{rank:1,targetAt:40});
    assert.equal(f.e.fire(id,0,.4,false,undefined,-30),true);
    for(const p of f.b.projectiles)delete p.stakeRangeRevision;
    const resumed=fixture(id,{saved:copy(f.b)});
    finish(resumed.e);
    for(const z of resumed.b.stakes){
      assert.equal(z.rangeRevision,undefined);
      const old=(id==='M09'?6:2);
      assert.equal(z.expires-resumed.b.round,old);
      const ranges=C.stakeRanges(resumed.e,z),expiry=z.expires;
      for(let reload=0;reload<3;reload++){
        const again=fixture(id,{saved:copy(resumed.b)});
        assert.equal(again.b.stakes.find(stake=>stake.id===z.id).expires,expiry);
        assert.deepEqual(C.stakeRanges(again.e,z),ranges);
      }
    }
  }
});

test('a new gate activates from the expanded radius while an authored passage keeps its boundary',()=>{
  const f=fixture('M09',{targetAt:40});
  const gate={id:91,skill:'M09',owner:f.owner.id,side:0,x:0,y:0,rank:1,damage:0,shot:1,
    expires:f.b.round+7,rangeRevision:2};
  f.b.stakes=[gate,{...gate,id:92,x:12*scale}];
  f.owner.x=2*scale;
  assert.equal(f.e.gateCandidate()?.id,gate.id);
  for(const z of f.b.stakes){delete z.rangeRevision;z.authoredPassage=true;}
  assert.equal(f.e.gateCandidate(),undefined);
  near(C.gateActivationRadius(gate),55);
});

test('expanded blast, recovery and lure stakes perform their actual effect beyond the previous boundary',()=>{
  for(const id of ['M07','M10','M08']){
    const f=fixture(id,{targetAt:40});
    assert.equal(f.e.fire(id,0,.4,false,undefined,-30),true);
    finish(f.e);
    const z=f.b.stakes[0],ranges=C.stakeRanges(f.e,z);
    const radius=id==='M08'?ranges.effect:ranges.trigger;
    const u=actorAt(f,'boundary',z.x/scale+radius/scale-.08,z.y/scale,{side:id==='M10'?0:1});
    u.hp=500;
    f.b.side=u.side;
    f.b.phase=u.side===1?'enemy':'aim';
    if(id==='M08'){
      assert.equal(C.lureStakeFor(f.e,u)?.id,z.id);
      assert.equal(C.lureStakeFor(f.e,{...u,boss:1}),undefined);
    }else{
      const before=u.hp;
      C.tickRedesign(f.e,1/30);
      assert.ok(id==='M10'?u.hp>before:u.hp<before,id+' actual effect at new boundary');
      const after=u.hp;
      C.tickRedesign(f.e,1/30);
      assert.equal(u.hp,after,id+' per-round ledger');
    }
    f.b.round=z.expires;
    C.tickRedesign(f.e,1/30);
    assert.equal(f.b.stakes.some(row=>row.id===z.id),false,id+' actual expiry');
  }
});

test('harmful stakes never trigger on, damage or freeze allies and allied escorts',()=>{
  for(const id of ['M07','M08','M99']){
    const f=fixture(id,{targetAt:40});
    assert.equal(f.e.fire(id,0,.4,false,undefined,-30),true);
    finish(f.e);
    const z=f.b.stakes[0],ranges=C.stakeRanges(f.e,z);
    const ally=actorAt(f,'ally',z.x/scale+.2,z.y/scale,{side:0});
    const escort=actorAt(f,'escort',z.x/scale-.2,z.y/scale,{side:2});escort.honroAlly=true;
    for(const u of [ally,escort]){u.hp=500;u.moveLeft=u.maxMove;}
    f.b.side=0;f.b.phase='aim';
    for(let i=0;i<3;i++)C.tickRedesign(f.e,1/30);
    for(const u of [ally,escort]){
      assert.equal(u.hp,500,id+' must not hurt '+u.id);
      assert.equal(u.moveLeft,u.maxMove,id+' must not freeze '+u.id);
      assert.equal(u.slowed,undefined,id+' must not slow '+u.id);
      assert.equal(C.lureStakeFor(f.e,u),undefined);
    }
    assert.equal(z.active??false,false,id+' ally presence does not arm containment');
    assert.equal(z.lastTriggerRound,undefined,id+' ally presence does not trigger');
    // A foe in the same spot still receives the effect, and the blast spares allies.
    const foe=actorAt(f,'foe',z.x/scale+(id==='M08'?ranges.trigger/scale-.08:.1),z.y/scale);foe.hp=500;
    f.b.side=1;f.b.phase='enemy';
    C.tickRedesign(f.e,1/30);
    assert.ok(foe.hp<500,id+' still affects foes');
    for(const u of [ally,escort])assert.equal(u.hp,500,id+' foe trigger spares '+u.id);
  }
});

test('expanded containment activates and charges its boundary hit once at the new radius',()=>{
  const f=fixture('M99',{targetAt:40});
  assert.equal(f.e.fire('M99',0,.4,false,undefined,-30),true);
  finish(f.e);
  const z=f.b.stakes[0],ranges=C.stakeRanges(f.e,z);
  const u=actorAt(f,'boundary',z.x/scale+ranges.trigger/scale-.08,z.y/scale);
  f.b.side=1;f.b.phase='enemy';
  C.tickRedesign(f.e,1/30);
  assert.equal(z.active,true);
  assert.ok(u.hp<2000);
  const hp=u.hp,budget=u.moveLeft;
  C.tickRedesign(f.e,1/30);
  assert.equal(u.hp,hp);
  assert.equal(u.moveLeft,budget);
  u.existenceDefense={form:1,qi:.72,soul:.52};
  const expected=C.existenceContact(C.attackForSkill(C.SKILLS.M99),u);
  const hurt=f.e.hurt.bind(f.e),impulses=[];
  f.e.hurt=(target,...args)=>{
    const contact=hurt(target,...args);
    // A post-hit state change must not replace this hit's defense snapshot.
    target.existenceDefense={form:0,qi:0,soul:0};
    return contact;
  };
  f.e.onAttackImpulse=receipt=>impulses.push(receipt);
  const body=f.e.worldBodies.get(u);
  body.position.x=z.xyz.x+ranges.effect/scale+.15;
  u.x=body.position.x*scale;
  C.tickRedesign(f.e,1/30);
  assert.ok(u.hp<hp,'Crossing the expanded boundary delivers damage');
  assert.equal(impulses.length,1,'One boundary impulse');
  assert.deepEqual(impulses[0].defense,expected.defense);
  near(impulses[0].coupling,expected.coupling);
  const after=u.hp;
  C.tickRedesign(f.e,1/30);
  assert.equal(u.hp,after,'One boundary hit per actor and team turn');
});

function attackReceipts(e){
  const rows=[],resolved=e.resolvedHit.bind(e);let event;
  e.resolvedHit=(...args)=>{
    const previous=event,p=args[4];
    event={direct:args[3],secondary:!!p?.secondary,count:p?.equipment?.finishCount,
      returning:!!p?.equipment?.returning,pierces:p?.pierces,velocity:p?.xyz&&{x:p.xyz.vx,y:p.xyz.vy,z:p.xyz.vz}};
    try{return resolved(...args);}finally{event=previous;}
  };
  e.onAttackImpulse=receipt=>rows.push({...copy(receipt),event:copy(event)});
  return rows;
}

test('captured pierce equipment shares only the terminal budget and survives a mid-pierce Continue',()=>{
  const f=fixture('A02',{rank:8,kind:'human',targetAt:4});
  for(let n=0;n<6;n++)actorAt(f,'pierce-'+n,4.5+n*.45,0);
  actorAt(f,'finish-ring',6.1,.8);
  f.owner.equipmentIds=['itm_se_07'];
  const rows=attackReceipts(f.e);
  assert.equal(f.e.fire('A02',0,.6,false,undefined,0),true);
  f.owner.equipmentIds=[];
  const p=f.b.projectiles[0];
  for(let n=0;n<120&&p.pierces<3;n++)f.e.stepProjectile(p,1/30);
  assert.equal(p.pierces,3);
  const start=rows.length,saved=copy(f.b);
  assert.ok(saved,'A real mid-pierce save must be accepted');
  const resumed=fixture('A02',{saved}),continued=attackReceipts(resumed.e);
  finish(f.e);finish(resumed.e);
  assert.deepEqual(continued,rows.slice(start),'Continue preserves the remaining budget and captured gear');
  assert.deepEqual(resumed.b.units.map(u=>[u.id,u.hp]),f.b.units.map(u=>[u.id,u.hp]));
  const direct=rows.filter(r=>!r.event.secondary),terminal=direct.at(-1),secondary=rows.filter(r=>r.event.secondary);
  console.log('Captured pierce actual contacts',JSON.stringify({hits:p.hit,pierces:p.pierces,rows:rows.map(r=>({target:r.target,event:r.event,base:r.base}))}));
  assert.equal(direct.length,6,'Five pass events and one terminal event');
  assert.ok(secondary.length>=2,'The actual finisher must hit multiple separate targets');
  const count=secondary[0].event.count;
  assert.ok(count>=secondary.length);
  const speed=Math.hypot(...Object.values(terminal.event.velocity));
  const residualMass=10.44*.85**5*1.175;
  const remaining=.5*speed*residualMass/(1+residualMass*f.e.worldBodies.profile(f.e.unit(terminal.target)).invMass);
  near(Math.hypot(...Object.values(terminal.base)),remaining*.75);
  for(const row of secondary){
    assert.equal(row.event.count,count,'All victims share the same frozen eligible count');
    assert.ok(Math.hypot(...Object.values(row.base))<=remaining*.25/count+1e-7);
    near(Math.hypot(...Object.values(row.final)),Math.hypot(...Object.values(row.base))*row.coupling);
  }
  assert.ok(Math.hypot(...Object.values(terminal.base))+secondary.reduce((n,r)=>n+Math.hypot(...Object.values(r.base)),0)<=remaining+1e-7,
    'The finisher never adds a second terminal budget');
  assert.equal(f.b.projectiles.length,0);
  const late=fixture('A02',{rank:8,kind:'human',targetAt:4}),lateRows=attackReceipts(late.e);
  for(let n=0;n<6;n++)actorAt(late,'pierce-'+n,4.5+n*.45,0);
  assert.equal(late.e.fire('A02',0,.6,false,undefined,0),true);
  late.owner.equipmentIds=['itm_se_07'];
  finish(late.e);
  assert.equal(lateRows.filter(r=>r.event.secondary).length,0,'Equipping after release cannot create a new finisher');
  const last=lateRows.at(-1),velocity=Math.hypot(...Object.values(last.event.velocity));
  near(Math.hypot(...Object.values(last.base)),velocity*remaining/speed);
});

test('the original wide pierce fixture keeps its real contacts and damage under the new budget policy',()=>{
  const current=fixture('A02',{rank:8,kind:'human',targetAt:4});
  for(let n=0;n<6;n++)actorAt(current,'pierce-'+n,4.7+n*.7,0);
  actorAt(current,'finish-ring',7.1,.8);
  current.owner.equipmentIds=['itm_se_07'];
  // This is the adapter's existing no-helper compatibility boundary, not an
  // invented historic build. Only the new impulse allocation is disabled.
  const baseline=fixture('A02',{saved:copy(current.b),core:{...C,gearAttackImpulse:undefined}});
  const run=f=>{
    const contacts=[],impact=f.e.impact.bind(f.e);
    f.e.impact=(p,h)=>{contacts.push({unit:h.unit?.id,surface:h.worldSurface?.id,xyz:copy(h.xyz),velocity:copy(h.velocity)});return impact(p,h);};
    assert.equal(f.e.fire('A02',0,.6,false,undefined,0),true);
    f.owner.equipmentIds=[];
    const p=f.b.projectiles[0];finish(f.e);
    return {ids:p.hit,pierces:p.pierces,at:copy(p.xyz),contacts,hp:f.b.units.map(u=>[u.id,u.hp])};
  };
  const before=run(baseline),after=run(current);
  assert.deepEqual(after,before,'Impulse allocation cannot change the stationary hit geometry or damage');
  // 2026-12-19: the shot leaves from the full-draw nock at every power, a
  // little higher than the old draw .6 nock, so the line also meets pierce-4.
  assert.equal(after.ids.length,6,'The wide fixture has six real actor contacts in both policies');
  assert.deepEqual(after.contacts.filter(c=>c.unit).map(c=>c.unit),after.ids,'Every counted hit is an actual actor contact');
  console.log('Original wide pierce parity',JSON.stringify(after));
});

test('a real spirit equipment return uses 40 N seconds once and preserves its exclusion through Continue',()=>{
  const f=fixture('O01',{rank:8,kind:'human',targetAt:40});
  const prior=actorAt(f,'prior-blast',3.12,-.33);
  const item=C.EQUIPMENT_ITEMS.find(i=>i.effectId==='so_basic');
  assert.ok(item);f.owner.equipmentIds=[item.itemId];
  assert.equal(f.e.fire('O01',0,.6,false,undefined,-20),true);
  f.owner.equipmentIds=['itm_co_17'];
  let child;
  for(let n=0;n<120&&!child;n++){
    for(const p of [...f.b.projectiles])if(f.b.projectiles.includes(p))f.e.stepProjectile(p,1/30);
    child=f.b.projectiles.find(p=>p.equipment?.returning);
  }
  assert.ok(child,'The actual terrain impact must create the return');
  f.e.ensureWorldFlight(child);
  assert.ok(prior.hp<prior.maxHp,'The first burst must hit an off-axis victim');
  assert.ok(child.hit.includes(prior.id),'A return excludes the real burst victims');
  const at=f.e.advanceProjectile(child,.15).xyz;
  for(const target of [prior,f.target]){
    const body=f.e.worldBodies.get(target);
    target.x=at.x*scale;target.y=at.y*scale+target.h*.5;
    Object.assign(body.position,{x:at.x,y:at.y,z:Math.max(0,at.z-.7)});
  }
  const priorHp=prior.hp;
  const saved=copy(f.b);
  assert.ok(saved,'The actual return flight must be a valid save');
  const resumed=fixture('O01',{saved}),live=attackReceipts(f.e),continued=attackReceipts(resumed.e);
  finish(f.e);finish(resumed.e);
  assert.deepEqual(continued,live,'The return keeps its captured gear and hit exclusions');
  assert.equal(prior.hp,priorHp,'The burst victim cannot be struck again on return');
  assert.ok(f.target.hp<f.target.maxHp,'The new target receives actual return damage');
  assert.equal(live.length,1);
  assert.equal(live[0].event.returning,true);
  near(Math.hypot(...Object.values(live[0].base)),40*1.175);
  near(Math.hypot(...Object.values(live[0].final)),40*1.175*live[0].coupling);
  assert.deepEqual(live[0].attack,C.playerAttackForSkill(C.SKILLS.O01),'Equipping a different item after cast does not convert the frozen attack');
});

test('the LM05 marker produces a meteor that delivers the registered impulse',()=>{
  const seed=fixture('LM05',{kind:'human',targetAt:40});
  assert.equal(seed.e.fire('LM05',0,.6,true),true);
  const saved=copy(seed.b);
  const f=fixture('LM05',{saved}),rows=attackReceipts(f.e);let meteor;
  for(let n=0;n<240&&!meteor;n++){
    for(const p of [...f.b.projectiles])f.e.stepProjectile(p,1/30);
    meteor=f.b.projectiles.find(p=>p.mode==='meteor');
  }
  assert.ok(meteor,'The existing marker controller must produce a meteor');
  f.e.ensureWorldFlight(meteor);
  f.e.placeWorldActor(f.target,{xyz:{x:meteor.xyz.x+.1,y:meteor.xyz.y,z:0}},true);
  finish(f.e);
  assert.ok(f.target.hp<f.target.maxHp);
  assert.equal(rows.length,1);
  assert.equal(rows[0].origin.skill,'LM05');
  assert.ok(Math.hypot(...Object.values(rows[0].base))>0);
  near(Math.hypot(...Object.values(rows[0].final)),Math.hypot(...Object.values(rows[0].base))*rows[0].coupling);
});

test('the real delayed legacy zone bursts from its saved world anchor with the same damage snapshot',()=>{
  const f=fixture('LM07',{kind:'human',targetAt:40});
  assert.equal(f.e.fire('LM07',0,.6,true),true);finish(f.e);
  assert.equal(f.b.zones.length,1);
  const z=f.b.zones[0];
  assert.ok(z.worldAnchor);
  f.e.placeWorldActor(f.target,{xyz:{x:z.worldAnchor.x+.1,y:z.worldAnchor.y,z:0}},true);
  const saved=copy(f.b);
  const resumed=fixture('LM07',{saved}),rows=attackReceipts(resumed.e),zone=resumed.b.zones[0];
  resumed.b.teamEnds[zone.triggerSide]=zone.triggerCount;
  resumed.e.triggerDelays(zone.triggerSide);
  assert.ok(resumed.target.hp<resumed.target.maxHp);
  assert.equal(rows.length,1);
  assert.equal(rows[0].origin.skill,'LM07');
  assert.ok(Math.hypot(...Object.values(rows[0].base))>0,'The burst uses its remote zone anchor, not the caster');
  assert.deepEqual(rows[0].attack,C.attackForSkill(C.SKILLS.LM07));
  near(Math.hypot(...Object.values(rows[0].final)),Math.hypot(...Object.values(rows[0].base))*rows[0].coupling);
  resumed.e.triggerDelays(zone.triggerSide);
  assert.equal(rows.length,1,'A consumed delay is not replayed');
});

test('the real legacy host controller gives its stalker the registered stalker budget without changing attribution',()=>{
  const f=fixture('LO15',{kind:'human',targetAt:40});f.b.practiceCombat=true;
  assert.equal(f.e.fire('LO15',0,.6,true),true);finish(f.e);
  const stalker=f.b.units.find(u=>u.summonKind==='stalker');
  assert.ok(stalker);
  const at=f.e.actorWorld(stalker);
  f.e.placeWorldActor(f.target,{xyz:{x:at.x+.45,y:at.y,z:0}},true);
  const rows=attackReceipts(f.e);
  assert.equal(f.e.runSummonTurn(f.owner.id),2);
  for(let n=0;n<400&&f.b.summonTurn;n++){
    f.e.stepSummonTurn(1/30);f.e.stepWorldBodies(1/30);
    for(const p of [...f.b.projectiles])f.e.stepProjectile(p,1/30);
  }
  assert.ok(f.target.hp<f.target.maxHp);
  const hit=rows.find(r=>r.origin.owner===stalker.id);
  assert.ok(hit,'The actual stalker melee must deliver an impulse');
  assert.equal(hit.origin.skill,'LO15','The spawning skill keeps its reporting and contribution identity');
  assert.deepEqual(hit.attack,C.ATTACK_EXISTENCE.O11,'The raw stalker supplies the actual attack vector');
  near(Math.hypot(...Object.values(hit.base)),60);
  near(Math.hypot(...Object.values(hit.final)),60*hit.coupling);
});

test('authored monster registration preserves zero spread, player casts, saved flights and captured NPC techniques',async()=>{
  const playerIds=['A01','M01','S00','O01'],players=[];
  const launch=f=>{
    assert.equal(f.e.fire(f.owner.loadout[0],0,.6,false,undefined,0),true);
    return {phase:f.b.phase,rolls:copy(f.b.damageSequence),projectiles:f.b.projectiles.map(p=>({skill:p.skill,mode:p.mode,
      damage:p.damage,damageRoll:p.damageRoll,xyz:copy(p.xyz),planar:copy(p.planar)})),
      melee:f.owner.meleeAction&&{skill:f.owner.meleeAction.skill,damage:f.owner.meleeAction.damage,range:f.owner.meleeAction.range}};
  };
  for(const id of playerIds){const f=fixture(id,{kind:'human',targetAt:40}),initial=copy(f.b);players.push({id,initial,before:launch(f)});}
  vm.runInThisContext(await readFile(new URL('../../shared/runtime/world.js',import.meta.url),'utf8'));
  const native=JSON.parse(await readFile(new URL('../generated/native.json',import.meta.url),'utf8'));
  const project=JSON.parse(await readFile(new URL('../../'+native.project,import.meta.url),'utf8'));
  const packets=await Promise.all(project.stages.map(async file=>JSON.parse(await readFile(new URL('../../'+file,import.meta.url),'utf8'))));
  // Bodies that strike with themselves release no projectile: act2-enemies.test.mjs.
  const monsters=Object.values(C.SKILLS).filter(s=>/^H/.test(s.id)&&!/^beast/.test(s.mode));
  assert.equal(monsters.length,18);
  assert.equal(Object.values(C.SKILLS).filter(s=>!s.passive&&!s.enemyOnly).length,64,'NPC registration does not add player techniques');
  for(const row of players)assert.deepEqual(launch(fixture(row.id,{saved:copy(row.initial)})),row.before,'Player phase, damage, roll and launch remain unchanged');
  const evidence=[];
  for(const s of monsters){
    assert.equal(s.enemyOnly,true);assert.equal(C.damageSpread(s),0,'The previous resolved zero spread is explicit');
    const authored=Object.entries(globalThis.HonroWorld.archetypes).find(([,d])=>d.skills.includes(s.id));
    const historical=packets.flatMap(p=>p.units).find(u=>u.side===1&&u.loadout?.includes(s.id));
    assert.ok(authored||historical,'A registered archetype or actual historical project record owns this NPC skill');
    // Legacy beast-only records have an explicit 'beast' actor alias. Fresh
    // hound/boar/stag records migrate to HBM; this exercises the preserved HBR
    // receiver, not a claim that fresh beasts still choose root projectiles.
    const [kind,def]=authored??[historical.honroType,
      {role:historical.role,look:historical.honroType,h:historical.h,r:historical.r,flying:historical.fixed}];
    const f=fixture(s.id,{kind:'human',targetAt:40});
    Object.assign(f.owner,{id:'registered-npc',side:1,cls:s.cls,role:def.role,honroVariant:kind,honroType:def.look,
      h:def.h,r:def.r,partyKind:undefined,fixed:!!def.flying});
    C.configureExistenceDefense(f.b,f.owner);
    f.e.placeWorldActor(f.owner,{xyz:{x:0,y:0,z:def.flying?1:0}},true);
    f.target.side=0;
    Object.assign(f.b,{active:f.owner.id,side:1,phase:'enemy',queue:[f.owner.id],practiceCombat:true});
    f.owner.aiAim={skill:s.id,angle:0,power:.6,age:C.ENEMY_AIM_TELEGRAPH+.1,targetId:f.target.id};
    const sequence=copy(f.b.damageSequence);
    C.Engine.prototype.enemyAction.call(f.e);
    assert.ok(f.b.projectiles.length,s.id+' real telegraphed enemy controller release');
    assert.equal(f.b.projectiles[0].damageRoll,1);
    assert.deepEqual(f.b.damageSequence,sequence,'A zero-spread NPC attack consumes no damage sample');
    const saved=copy(f.b);
    const resumed=fixture(s.id,{saved});
    const liveFrames=finish(f.e),restoredFrames=finish(resumed.e);
    assert.deepEqual(restoredFrames,liveFrames,'Saved NPC flight keeps its mode and actual trajectory');
    assert.deepEqual(resumed.b.units.map(u=>[u.id,u.hp]),f.b.units.map(u=>[u.id,u.hp]));
    const captured=fixture('O09',{kind,targetAt:4});
    Object.assign(captured.target,{cls:s.cls,loadout:[s.id],ranks:{[s.id]:1},hp:10});
    const model=captured.e.worldLaunchModel(captured.owner,C.SKILLS.O09),from=captured.e.projectileOrigin(captured.owner,C.SKILLS.O09,0,.6,0).xyz;
    const target=captured.e.aimWorld(captured.target),distance=Math.hypot(target.x-from.x,target.y-from.y);
    const speed=model.speedMin+(model.speedMax-model.speedMin)*.6,time=distance/speed;
    // Aim at the actual species envelope, compensating its ordinary flight
    // gravity. A flat human-height shot can legitimately miss a flying species.
    const pitch=Math.atan2(target.z-from.z+.5*model.policy.gravity*time*time,distance)*180/Math.PI;
    assert.equal(captured.e.fire('O09',0,.6,false,undefined,pitch),true);finish(captured.e);
    assert.equal(captured.target.side,0,s.id+' real capture');assert.ok(captured.target.enthrall);
    const convertedSave=copy(captured.b);
    const converted=fixture('O09',{saved:convertedSave});
    assert.deepEqual(converted.target.loadout,[s.id],'Conversion and Continue preserve the authored NPC technique');
    Object.assign(converted.b,{active:converted.target.id,side:0,phase:'aim'});
    const convertedSequence=copy(converted.b.damageSequence);
    assert.equal(converted.e.fire(s.id,0,.6,true),true,'The converted NPC can still use its original AI attack');
    assert.equal(converted.b.projectiles[0].skill,s.id);
    assert.equal(converted.b.projectiles[0].damageRoll,1);
    assert.deepEqual(converted.b.damageSequence,convertedSequence);
    evidence.push({skill:s.id,source:authored?'archetype':'historical project record',spread:C.damageSpread(s),save:true,capture:true,pitch});
  }
  const b=C.createBattle(1,C.defaults(),'practice');C.initializeDamageSequence(b);
  for(const id of ['HBM01','HBM02','HBM03']){
    assert.equal(C.damageSpread(C.SKILLS[id]),.10,'Existing beast spread is preserved');
    const index=b.damageSequence.index,roll=C.rollDamage(b,C.SKILLS[id]);
    assert.ok(roll>=.9&&roll<=1.1);assert.equal(b.damageSequence.index,index+1);
  }
  console.log('Registered NPC save and capture',JSON.stringify(evidence));
});

test('weighted shots and installed stakes use the same cast spec for prediction, impact, and Continue',()=>{
  for(const id of ['M01','M02','M03','M04','M05','M06','M07','M08','M09','M10','M11','M12','M13','M14','M15','M99']){
    const f=fixture(id,{targetAt:40,cover:id==='M11'?wall:undefined}),{e,b,owner}=f;
    const s=C.SKILLS[id],power=.6,pitch=id==='M12'?45:-20;
    const normal=e.castSpecification(owner,s,power),normalElevation=e.aimElevation(owner,s);
    assert.equal(e.stance.toggle(owner),true);
    const spec=e.castSpecification(owner,s,power),elevation=e.aimElevation(owner,s);
    assert.equal(spec.stance.id,'weight');
    near(spec.effect,.9);near(spec.area,1.2);near(spec.width,1.5);near(spec.range,.9);
    near(spec.ki,normal.ki);
    if(elevation)near(elevation.max,normalElevation.max*.9);
    const prediction=e.predict(owner,s,0,power,undefined,true,false,pitch,spec);
    assert.equal(e.fire(id,0,power,false,undefined,pitch,spec.stance),true,id);
    const root=b.projectiles[0];
    assert.deepEqual(root.castSpec,spec,id);
    assert.ok(!e.stance.current(owner),id);
    if(root.launchXYZ)assert.deepEqual(prediction.points[0].xyz,root.launchXYZ,id);
    if(id==='M01')near(e.policyFor(root).radius,C.spatialPolicy(s).radius*1.2);
    const saved=copy(b);
    assert.deepEqual(saved.projectiles[0].castSpec,spec,id);
    const continued=fixture(id,{cover:id==='M11'?wall:undefined,saved});
    finish(continued.e);
    const shape=continued.events.findLast(event=>event.name==='worldSkillShape');
    if(prediction.spatialShape)assert.deepEqual(JSON.parse(shape.text),prediction.spatialShape,id);
    if(s.branch==='stake'){
      assert.ok(continued.b.stakes.length,id);
      for(const stake of continued.b.stakes){
        assert.deepEqual(stake.castSpec,spec,id);
        const live=C.stakeRanges(continued.e,stake),plain=C.stakeRanges(continued.e,{...stake,castSpec:undefined});
        near(live.trigger,plain.trigger*1.2);near(live.effect,plain.effect*1.2);
      }
    }
  }
});

test('blood and life slash commit the cast once, including gear substitution and melee Continue',()=>{
  for(const rank of [1,8])for(const blood of [false,true])for(const gear of [false,true]){
    const f=fixture('S02',{rank,kind:'human',targetAt:1.1}),{e,b,owner,target}=f,s=C.SKILLS.S02;
    owner.hp=320;owner.maxHp=400;
    if(gear)owner.equipmentIds=['itm_hw_06'];
    if(blood)e.stance.toggle(owner);
    const spec=e.castSpecification(owner,s,.5),cb=blood?16:0,cs=Math.floor((320-cb)/3);
    const hp=cb+cs-(gear?Math.floor(cs/2):0);
    const focus=owner.focus;
    const base=e.effective(s,owner).damage;
    assert.deepEqual(spec.life,{blood:cb,sacrifice:cs,hp,substituteKi:gear?Math.floor(cs/2)*C.equipmentParam(owner,'hw_life','focusPerHp',0):0});
    near(spec.effect,1+(8+.5*(rank-1))*(cb+cs)/400);
    const prediction=e.predict(owner,s,0,.5,target,true,false,undefined,spec);
    assert.ok(prediction.affected.includes(target.id));
    assert.equal(owner.hp,320);
    assert.equal(e.fire(s.id,0,.5,false,undefined,undefined,spec.stance),true);
    assert.equal(owner.hp,320-hp);
    near(owner.focus,focus-spec.ki-spec.life.substituteKi);
    assert.deepEqual(owner.meleeAction.castSpec,spec);
    near(owner.meleeAction.damage,base*spec.effect);
    const restored=fixture('S02',{saved:copy(b)});
    for(let i=0;i<20;i++){C.tickWarrior(e,1/30);C.tickWarrior(restored.e,1/30);}
    assert.ok(target.hp<target.maxHp);
    near(restored.target.hp,target.hp);near(restored.owner.hp,owner.hp);
  }
  const f=fixture('S07',{rank:8,kind:'human',targetAt:1}),{e,owner,target}=f,s=C.SKILLS.S07;
  owner.hp=owner.maxHp=400;
  e.stance.toggle(owner);
  const locked=e.stance.snapshot(e.b,owner,s);
  e.stance.leaveAim(owner);
  assert.equal(e.fire(s.id,0,.7,false,undefined,undefined,locked),false);
  assert.equal(owner.hp,400);
  e.stance.toggle(owner);
  assert.equal(e.fire(s.id,0,.7),true);
  for(let i=0;i<40;i++)C.tickWarrior(e,1/30);
  assert.equal(owner.hp,380);
  assert.ok(target.hp<target.maxHp);
});

test('Sodan recognizes spirits while moving, carries the vector through Continue, and inherits the correct exceptions',()=>{
  const vectors=[];
  for(const sight of [false,true]){
    const f=fixture('O01',{kind:'human',targetAt:4}),{e,b,owner,target}=f;
    Object.assign(target,{spiritHidden:true,existenceDefense:{form:0,qi:0,soul:1}});
    assert.equal(e.playerSpiritVisible(target),false);
    if(sight)e.stance.toggle(owner);
    e.stance.leaveAim(owner);
    assert.equal(e.playerSpiritVisible(target),sight);
    assert.equal(e.guidanceTarget(owner,target),sight);
    const s=C.SKILLS.O01,spec=e.castSpecification(owner,s,.6);
    assert.equal(spec.existence.form,sight?0:.10);
    near(spec.existence.qi,sight?.05:.15);near(spec.existence.soul,sight?.95:.75);
    if(sight){
      const charm=e.castSpecification(owner,C.SKILLS.O08).existence;
      near(charm.form,.02);near(charm.qi,.24);near(charm.soul,.74);
      const summon=C.SKILLS.O12;
      assert.deepEqual(e.castSpecification(owner,summon).existence,C.attackForSkill(summon));
      assert.equal(target.manifested,undefined);
    }
    assert.equal(e.fire(s.id,0,.6,false,undefined,0,spec.stance),true);
    e.stance.clear();
    const restored=fixture('O01',{saved:copy(b)});
    const root=restored.b.projectiles[0];
    assert.equal(restored.e.playerSpiritVisible(restored.target),false);
    assert.equal(restored.e.guidanceTarget(restored.owner,restored.target,false,root),sight);
    assert.deepEqual(root.existenceAttack,spec.existence);
    finish(restored.e);
    assert.ok(restored.target.hp<target.maxHp,'Concealment does not prevent actual impacts');
    vectors.push(target.maxHp-restored.target.hp);
    restored.target.manifested=true;
    assert.equal(restored.e.playerSpiritVisible(restored.target),true);
  }
  assert.ok(Math.abs(vectors[1]-vectors[0]*.95/.75)<1.5, vectors.join('/'));
});

test('a real O08 charm manifests a hidden spirit for the party independently of the caster stance',()=>{
  const f=fixture('O08',{kind:'human',targetAt:2}),{e,b,owner,target}=f;
  target.spiritHidden=true;
  e.stance.toggle(owner);
  assert.equal(e.fire('O08',0,.5,false,undefined,-15),true);
  finish(e);
  e.stance.clear();
  assert.ok(target.hp<target.maxHp);
  assert.equal(target.manifested,true);
  assert.equal(target.revealSpiritToParty,true);
  assert.ok(target.formDamageTakenBonus>0);
  assert.equal(e.playerSpiritVisible(target),true);
  b.round=target.manifestedUntil+1;
  e.tickCurses();
  assert.equal(e.playerSpiritVisible(target),false);
});

test('SFX reads actual successful releases, never the predicted or rejected shot',()=>{
  const presets=new Set();
  for(const id of ['A14','A05','A09']){
    const pitches=new Set(),tails=new Set();
    for(const rank of [1,4,8])for(const power of [0,.5,1]){
      const {e,owner,events}=fixture(id,{rank});
      e.predict(owner,C.SKILLS[id],0,power);
      assert(!events.some(ev=>ev.type==='sound'));
      assert(e.fire(id,0,power));
      const release=events.filter(ev=>ev.skillAudio?.phase==='launch');
      assert.equal(release.length,1);
      const signal=release[0].skillAudio,cue=C.skillAudioCue(signal);
      assert.equal(signal.rank,rank);assert.equal(signal.strength,power);
      assert.equal(cue.asset,'bow_release');
      near(cue.gain,.95*C.trimGain(C.SKILL_AUDIO_TRIM_DB.bow_release));
      presets.add(cue.recipe);pitches.add(cue.hz);tails.add(cue.tail);
      assert(!e.fire(id,0,power));
      assert.equal(events.filter(ev=>ev.skillAudio?.phase==='launch').length,1);
    }
    assert.equal(pitches.size,3);assert.equal(tails.size,3);
  }
  assert.equal(presets.size,3);
});

test('only a real A15 child fan emits one split, A05 carries its actual hit speed and target',()=>{
  for(const id of ['A15','A05']){
    const {e,events}=fixture(id,{rank:4});
    assert(e.fire(id,0,1,false,undefined,0));
    finish(e);
    const signals=events.map(ev=>ev.skillAudio).filter(Boolean);
    if(id==='A15')assert.equal(signals.filter(x=>x.phase==='split').length,1);
    else{
      const hit=signals.find(x=>x.phase==='hit');
      assert(hit?.speed>0&&hit.targetKind==='stag'&&Number.isFinite(hit.point.z));
      assert(C.skillAudioCue(hit).db>0);
    }
  }
});

test('flight follows only the released root through updates and termination, never a reload',()=>{
  for(const id of ['A09','A11']){
    const {e,b,events}=fixture(id,{targetAt:25});
    assert(e.fire(id,0,1,false,undefined,46));
    const resumed=fixture(id,{saved:copy(b)});
    finish(resumed.e);finish(e);
    const flights=list=>list.map(ev=>ev.skillAudio).filter(ev=>ev?.phase==='flight');
    const live=flights(events);
    assert.equal(flights(resumed.events).length,0);
    assert.equal(live[0]?.state,'start');
    assert.equal(live.at(-1)?.state,'stop');
    assert(live.slice(1,-1).length>0&&live.slice(1,-1).every(x=>x.state==='update'));
    assert(live.every(x=>x.target===live[0].target&&Number.isFinite(x.speed)));
  }
});

test('HPX exact contact receipts, no audible solver support or duplicate HP damage',()=>{
  for(const kind of ['landing','wall']){
    const {e,owner,events}=fixture('A01',{targetAt:-10,cover:wall});
    const body=e.worldBodies.get(owner);
    for(let i=0;i<12;i++)e.stepWorldBodies(1/30);
    assert(!events.some(x=>x.contactAudio));
    body.ground=null;body.quiet=0;
    body.position.z=kind==='wall'?2:6;
    body.velocity.x=kind==='wall'?19:0;
    body.velocity.z=kind==='wall'?0:-9;
    for(let i=0;i<65;i++)e.stepWorldBodies(1/30);
    const impacts=events.filter(x=>x.contactAudio).map(x=>x.contactAudio);
    assert.equal(impacts[0]?.kind,kind);
    assert.equal(impacts[0].material,kind==='wall'?'rock':'grass');
    assert(impacts[0].energy>2&&impacts[0].speed>0);
    assert.equal(C.contactAudioCue(impacts[0]).recipe,kind==='wall'?'body.wall':'body.land');
    assert(!events.some(x=>x.type==='sound'&&x.name==='hit'));
    if(kind==='wall')assert(impacts.some(x=>x.kind==='landing'));
    assert.equal(impacts.length,new Set(impacts.map(x=>x.key)).size);
  }
});

test('HPX pair audio reads the shared impulse once, independent of two damage reports',()=>{
  const {e,owner,target,events}=fixture('A01',{targetAt:3});
  const a=e.worldBodies.get(owner);
  a.ground=null;a.position.z=.1;a.quiet=0;a.velocity.x=15;a.cause={owner:owner.id,skill:'A05',shot:1};
  for(let i=0;i<12;i++)e.stepWorldBodies(1/30);
  const pairs=events.filter(x=>x.contactAudio?.kind==='pair');
  assert.equal(pairs.length,1);assert(pairs[0].contactAudio.actor.includes(target.id));
  assert(pairs[0].contactAudio.energy>=2);
  assert(!events.some(x=>x.type==='sound'&&x.name==='hit'));
});

test('same arrow, material by real body instead of party, guards and speed independently',()=>{
  const cue=(targetKind,extra={})=>C.skillAudioCue({skill:'A05',phase:'hit',speed:9,targetKind,...extra});
  const assets=['seolo','stag','binding_post','mourner','hwigyeom','ghost','crow'].map(k=>cue(k).asset);
  assert.equal(new Set(assets).size,7);
  assert.deepEqual(cue('stag',{side:0}),cue('stag',{side:1}));
  assert(cue('stag',{speed:12}).db>cue('stag',{speed:5}).db);
  assert.equal(cue('seolo',{material:'guard'}).asset,'sword_parry');
});

test('HPX-RE terrain blocks the flow and the first material contact at both display rates',()=>{
  function simulate(fps,cover){
    const {e,b,owner,target}=fixture('A05',{kind:'boar',targetAt:9,cover});
    b.rng=777;
    const field=e.worldBodies.addWind({x:7,y:0,z:0},{owner:owner.id,skill:'A05',shot:10},{speed:30});
    assert.ok(e.fire('A05',0,1,false,undefined,-3));
    const p=b.projectiles[0],phases=[];
    let time=0;
    for(let frame=0;frame<fps*7;frame++){
      time+=1/fps;
      while(time>=1/30){
        e.tick(1/30);
        time-=1/30;
        if(phases.at(-1)!==b.phase)phases.push(b.phase);
      }
    }
    assert.equal(field.age,105);assert.equal(b.hpxWinds,undefined);
    assert.ok(phases.includes('review'));assert.equal(b.phase,'aim');
    if(cover){
      assert.ok(p.xyz.x<=8);assert.equal(target.hp,2000);assert.equal(target.hpx.transfers,undefined);
    }else{
      assert.ok(target.hpx.transfers.some(r=>r.seconds>0));
      assert.ok(target.hp<2000);
    }
    return {hit:p.xyz,phases,hp:target.hp,J:target.hpx.transfers,end:target.hpx.position};
  }
  for(const cover of [wall,undefined])assert.deepEqual(simulate(30,cover),simulate(60,cover));
});

test('HPX-RE a real cascade spends normal energy once per body, then a wall takes the remainder',()=>{
  for(const pair of [true,false]){
    const f=fixture('A01',{kind:'human',targetAt:6,cover:wall}),{e,owner,target}=f;
    const other=pair?actorAt(f,'second',7.15,0):null;
    const mass=e.worldBodies.profile(target).mass,initial=.5*mass*42**2;
    const impacts=[];
    const receive=e.worldPairImpact.bind(e),strike=e.worldBodyImpact.bind(e);
    e.worldPairImpact=(a,b,hit,...rest)=>{
      impacts.push({a,b,hit});return receive(a,b,hit,...rest);
    };
    e.worldBodyImpact=(a,hit,energy,impact,...rest)=>{
      if(hit.normal.x<-.9)impacts.push({a,hit:impact});
      return strike(a,hit,energy,impact,...rest);
    };
    const hp=target.hp,second=other?.hp;
    e.worldBodies.impulse(target,{x:mass*42,y:0,z:0},{owner:owner.id,skill:'A01',shot:9});
    for(let i=0;i<45;i++)e.stepWorldBodies(1/30);
    const loss=impacts.reduce((sum,{hit,b})=>sum+hit.joules*(b?2:1),0);
    assert.ok(loss<=initial+1e-5&&loss>initial*.65);
    assert.ok(impacts.some(t=>!t.b));
    assert.equal(impacts.some(t=>t.b),pair);
    for(const u of [target,other].filter(Boolean)){
      const expected=impacts.filter(t=>t.a===u||t.b===u).reduce((d,{hit})=>{
        const q=Math.max(0,hit.joules-39.24*mass);
        return d+Math.round(.015*q/Math.sqrt(1+q/12000));
      },0);
      assert.equal((u===target?hp:second)-u.hp,expected);
      assert.ok(expected>0);
    }
  }
});

test('HPX-RE chain arrow subtracts the very exit vector used for its next leg',()=>{
  const f=fixture('A03',{kind:'human'}),{e,target}=f;
  const other=actorAt(f,'next',5.3,1.3);
  const hits=[],impulses=[];
  e.onWorldContact=(p,h)=>{if(h.unit)hits.push(h);};
  e.onAttackImpulse=row=>impulses.push(row);
  assert.ok(e.fire('A03',0,.9,false,undefined,-6));
  finish(e);
  assert.deepEqual(impulses.map(r=>r.target),[target.id,other.id]);
  const exit=hits[0].hpxOutgoing;
  assert.ok(exit.y>0&&Math.hypot(exit.x,exit.y,exit.z)<=Math.hypot(...Object.values(hits[0].velocity))+1e-7);
  const first=impulses[0],mu=8.35/(1+8.35*e.worldBodies.profile(target).invMass);
  for(const axis of ['x','y','z'])near(first.base[axis],.5*mu*(hits[0].velocity[axis]-.72*exit[axis]));
  near(impulses[1].material.mass,8.35*.72);
});
