import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {spatialEngine} from '../src/engine.mjs';
import {seoloArrowForm,seoloLaunchPose} from '../src/seolo-launch.mjs';
import {withWorldCombat} from '../src/world3d-combat.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';

const root=new URL('../../',import.meta.url);
const native=JSON.parse(await readFile(new URL('topview/generated/native.json',root)));
globalThis.HonroTopview={world3d:true};
await import(new URL(native.modules.find(path=>path.startsWith('topview/generated/core.')),root));
const C=globalThis.HONRO_CORE;
globalThis.HonroWorld={archetypes:{}};

const same=(a,b,precision=1e-9)=>assert.ok(a&&b&&Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<precision,{a,b});
const xyz=({x,y,z})=>({x,y,z});
const floor={id:'ground',kind:'ground',level:0,landable:true,points:[
  -90,-90,0, 90,-90,0, -90,90,0, -90,90,0, 90,-90,0, 90,90,0]};
const wall={id:'close-wall',kind:'rock',level:0,landable:false,points:[
  .32,-2,0, .32,2,0, .32,-2,4, .32,-2,4, .32,2,0, .32,2,4]};
const sideWall={id:'side-wall',kind:'rock',level:0,landable:false,points:[
  -2,.09,0, 2,.09,0, -2,.09,4, -2,.09,4, 2,.09,0, 2,.09,4]};
const roof={id:'overhead-beam',kind:'roof',level:0,landable:false,points:[
  -2,-2,1.89, 2,-2,1.89, -2,2,1.89, -2,2,1.89, 2,-2,1.89, 2,2,1.89]};

function fixture(id,{cover,enemy,volley,aim}={}){
  const surfaces=cover?[floor,cover]:[floor];
  const collision=buildWorldCollision({bounds:[-90,-90,90,90],collision:{version:1,surfaces}}),scale=112.5;
  const world={...collision,collision,scale,step:1/30,
    toWorld:(x,y)=>({x:x/scale,y:y/scale,z:0}),toLegacy:p=>({x:p.x*scale,y:p.y*scale})};
  const space={legal:()=>true,nearest:()=>null};
  world.wrapEngine=(Base,core,terrain)=>withWorldCombat(Base,core,terrain,world);
  const Engine=spatialEngine(C,space,{},world);
  const b=C.createBattle(1,C.defaults(),'practice'),s=C.SKILLS[id];
  const actor=C.makeUnit('archer',0,0,0,{id:'seolo',name:'설오',loadout:[id],
    ranks:{[id]:8,...(volley?{AP01:8}:null)},focus:10000,maxFocus:10000,angle:0});
  actor.y=actor.h*.5;
  if(aim!==undefined)actor.tvAimElevation={skill:id,angle:aim};
  let target;
  if(enemy){
    target=C.makeUnit('mage',1,enemy.x*scale,enemy.y*scale,{id:'target',hp:5000,maxHp:5000});
    target.y+=target.h*.5;
  }
  Object.assign(b,{honroTopview:true,active:actor.id,phase:'aim',side:0,units:target?[actor,target]:[actor],
    projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
  const events=[],e=new Engine(b,ev=>events.push(ev),true);
  return {e,actor:e.unit(actor.id),target:target&&e.unit(target.id),s,events,Engine};
}

function finish(e,p){
  const hits=[];
  e.onWorldContact=(q,h)=>{if(q===p)hits.push(h);};
  for(let i=0;i<400&&e.b.projectiles.includes(p);i++)e.stepProjectile(p,e.simulationStep);
  assert.ok(!e.b.projectiles.includes(p),'Fixture projectile did not settle');
  return {first:hits[0],endpoint:xyz(p.xyz)};
}

test('authored tip, shaft direction, forecast, committed flight and event share exact XYZ at every supported pitch',()=>{
  for(const [id,pitch,angle,power] of [
    ['A01',-20,35,.14],['A01',0,-90,0],['A01',25,166,1],['A09',40,-137,.4],
    ['A09',53,35,.58],['A09',60,0,1],['A09',75,90,.41],['A09',80,0,1],['A05',14,20,.23],
  ]){
    const {e,actor,s,events}=fixture(id,{aim:pitch});
    const state=e.seoloLaunchState(actor,s,angle,power);
    // The guide/shot nock is the full-draw pose at every power (2026-12-19).
    const source=seoloLaunchPose({pitch,draw:1,form:seoloArrowForm(s)});
    const yaw=-angle*Math.PI/180,altitude=pitch*Math.PI/180;
    const dir={x:Math.cos(yaw),y:Math.sin(yaw)};
    assert.equal(state.length,source.length);
    same(state.nock,{x:source.forward*dir.x+source.side*dir.y,y:source.forward*dir.y-source.side*dir.x,z:source.up});
    same(state.axis,{x:dir.x*Math.cos(altitude),y:dir.y*Math.cos(altitude),z:Math.sin(altitude)});
    same(state.xyz,{x:state.nock.x+state.axis.x*source.length,y:state.nock.y+state.axis.y*source.length,z:state.nock.z+state.axis.z*source.length});
    assert.equal(state.obstruction,null);
    const saved=JSON.stringify(e.b),pred=e.predict(actor,s,angle,power,undefined,true,false,pitch);
    assert.equal(JSON.stringify(e.b),saved);
    assert.deepEqual(pred.launchState,state);
    same(pred.points[0].xyz,state.xyz);
    assert.ok(e.fire(id,angle,power,false,undefined,pitch));
    const p=e.b.projectiles[0],event=events.find(ev=>ev.type==='topviewActorLaunch');
    assert.deepEqual(event.projectile.launchState,state);
    same(p.xyz,state.xyz);
    same(p.launchXYZ,state.xyz);
    const speed=Math.hypot(p.xyz.vx,p.xyz.vy,p.xyz.vz);
    same(state.axis,{x:p.xyz.vx/speed,y:p.xyz.vy/speed,z:p.xyz.vz/speed});
    const actual=finish(e,p);
    same(actual.first.xyz,pred.firstContact.xyz);
    same(actual.endpoint,pred.xyz);
  }
});

test('shaft, body-to-nock and overhead obstruction resolve at the accessible face across saves',()=>{
  for(const [id,pitch,cover] of [['A01',0,wall],['A01',0,sideWall],['A09',80,roof]]){
    const {e,actor,s,Engine}=fixture(id,{cover,aim:pitch});
    const angle=0,power=1,state=e.seoloLaunchState(actor,s,angle,power);
    assert.equal(state.obstruction?.id,cover.id);
    const pred=e.predict(actor,s,angle,power,undefined,true,false,pitch);
    assert.deepEqual(pred.launchState,state);
    same(pred.firstContact.xyz,state.obstruction);
    assert.ok(e.fire(id,angle,power,false,undefined,pitch));
    const shot=e.b.projectiles[0];
    same(shot.xyz,state.xyz);
    const saved=JSON.parse(JSON.stringify(e.b));
    assert.deepEqual(saved.projectiles[0].launchObstruction,JSON.parse(JSON.stringify(state.obstruction)));
    const restored=new Engine(saved),copy=restored.b.projectiles[0];
    for(const [trial,p] of [[e,shot],[restored,copy]]){
      const traced=[];
      trial.onWorldFlight=(_p,q)=>traced.push(q);
      const actual=finish(trial,p);
      assert.equal(actual.first.worldSurface.id,cover.id);
      same(actual.first.xyz,state.obstruction);
      same(actual.endpoint,pred.xyz);
      same(p.launchXYZ,state.xyz);
      assert.equal(p.launchObstruction,undefined);
      for(const point of traced)same(point,state.obstruction);
    }
  }
});

test('a split starts its children at the split position and keeps their separate behavior',()=>{
  const {e,actor,s}=fixture('A15',{aim:54});
  const angle=45,power=.65,pitch=54;
  const launch=e.seoloLaunchState(actor,s,angle,power);
  assert.ok(e.fire(s.id,angle,power,false,undefined,pitch));
  const p=e.b.projectiles[0];
  same(p.xyz,launch.xyz);
  for(let i=0;i<200&&e.b.projectiles.includes(p);i++)e.stepProjectile(p,e.simulationStep);
  const children=e.b.projectiles.filter(q=>q.worldArrow==='seek');
  assert.equal(children.length,7);
  for(const child of children){
    assert.equal(e.projectileLaunchState(child),undefined);
    assert.equal(child.launchObstruction,undefined);
    assert.ok(Math.abs(Math.hypot(child.xyz.x-p.xyz.x,child.xyz.y-p.xyz.y,child.xyz.z-p.xyz.z)-.065)<1e-8);
  }
});

test('spread and repeated shots use their own yaw and height without altering the representative guide',()=>{
  const {e,actor,s}=fixture('A04',{volley:true,aim:15});
  const angle=50,power=.54,pitch=15;
  const pred=e.predict(actor,s,angle,power,undefined,true,false,pitch);
  assert.ok(e.fire(s.id,angle,power,false,undefined,pitch));
  const roots=[...e.b.projectiles],center=roots[Math.floor(roots.length/2)];
  assert.ok(roots.length>1);
  assert.deepEqual(e.projectileLaunchState(center),pred.launchState);
  function verify(shot){
    const state=e.projectileLaunchState(shot);
    // 2026-12-17: scattered arrows also vary their draw by at most 8%.
    if(shot===center)assert.equal(state.draw,power);
    else assert.ok(Math.abs(state.draw/power-1)<=.08+1e-9,`draw ${state.draw}`);
    const model=e.seoloLaunchState(actor,s,state.angle,state.draw,state.pitch-pitch,{elevation:pitch});
    assert.deepEqual(model,state);
    same(shot.launchXYZ,state.xyz);
  }
  roots.forEach(verify);
  e.stepVolley(e.b.volley.interval+.01);
  const repeat=e.b.projectiles.filter(p=>p.followup);
  assert.ok(repeat.length);
  repeat.forEach(verify);
});

test('AI refines a Seolo candidate with the pose at its own charge and default elevation',()=>{
  const {e,actor,target,s}=fixture('A01',{enemy:{x:9,y:3},aim:25});
  const candidate=e.bestShot(actor,s,target);
  assert.ok(candidate.reachable);
  const posed=e.seoloLaunchState(actor,s,candidate.angle,candidate.power,0,{elevation:e.worldLaunchModel(actor,s).policy.altitude});
  assert.deepEqual(candidate.hit.launchState,posed);
  assert.ok(e.fire(s.id,candidate.angle,candidate.power,true));
  const shot=e.b.projectiles[0];
  assert.deepEqual(e.projectileLaunchState(shot),posed);
  assert.equal(finish(e,shot).first.unit.id,target.id);
});

test('focus snapshot survives Continue and carries through scatter and passive volleys',()=>{
  const {e,actor,s,Engine}=fixture('A04',{aim:14,volley:true});
  const angle=20,power=.62,pitch=14;
  const preview=e.predict(actor,s,angle,power,undefined,true,false,pitch);
  assert.equal(e.stance.toggle(actor),true);
  const locked=e.stance.snapshot(e.b,actor,s);
  assert.equal(locked.criticalBonus,.15);
  assert.equal(actor.stanceMoveDebt,undefined,'arming and preview are free');
  assert.equal(e.fire(s.id,angle,power,false,undefined,pitch,locked),true);
  const roots=e.b.projectiles;
  assert.ok(roots.length>1);
  assert.deepEqual(actor.stanceMoveDebt,{pending:true});
  const center=roots[Math.floor(roots.length/2)];
  same(center.launchXYZ,preview.launchState.xyz);
  const normal={...center,stanceCast:undefined};
  const plain=C.critProfile(normal,actor),focused=C.critProfile(center,actor);
  assert.ok(Math.abs(focused.chance-plain.chance-.15)<1e-9);
  assert.equal(focused.multiplier,plain.multiplier);
  assert.equal(C.critProfile({...center,skill:'A99',preparedRank:8},{...actor,critChance:.79}).chance,.80);
  assert.ok(roots.every(p=>p.stanceCast?.id==='focus'));

  const saved=JSON.parse(JSON.stringify(e.b));
  const restored=new Engine(saved),u=restored.active;
  assert.deepEqual(u.stanceMoveDebt,{pending:true});
  assert.deepEqual(restored.b.volley.template.stanceCast,locked);
  restored.stepVolley(1);
  assert.ok(restored.b.projectiles.some(p=>p.followup&&p.stanceCast?.id==='focus'));
  assert.deepEqual(u.stanceMoveDebt,{pending:true},'extra projectiles never commit a second cost');
});

test('focus debt skips stunned turns, charges only a real cast and retains the nominal move budget',()=>{
  const {e,actor,s,Engine}=fixture('A01',{enemy:{x:30,y:5}});
  const move=actor.maxMove;
  e.stance.toggle(actor);
  const locked=e.stance.snapshot(e.b,actor,s);
  assert.equal(e.fire('A99',0,.4,false,undefined,0,locked),false);
  assert.equal(actor.stanceMoveDebt,undefined);
  assert.equal(e.fire(s.id,0,.5,false,undefined,0,locked),true);
  actor.stun=1;
  e.newRound();
  assert.deepEqual(actor.stanceMoveDebt,{pending:true});
  assert.equal(actor.acted,true);
  e.newRound();
  assert.equal(actor.acted,false);
  assert.equal(actor.moveLeft,move*.75);
  assert.equal(actor.maxMove,move);
  assert.equal(e.movementCapacity(actor),move*.75);
  const restored=new Engine(JSON.parse(JSON.stringify(e.b)));
  const u=restored.unit(actor.id);
  assert.deepEqual(u.stanceMoveDebt,{active:true});
  assert.equal(u.moveLeft,move*.75);
  restored.finishAction(true,u);
  assert.equal(u.stanceMoveDebt,undefined);
});

test('A10 and a stale focus lock leave no movement debt',()=>{
  const prepare=fixture('A10'),plain=fixture('A01');
  for(const {e,actor,s} of [prepare,plain]){
    e.stance.toggle(actor);
    if(s.id==='A10')assert.equal(e.stance.snapshot(e.b,actor,s),null);
    assert.equal(e.fire(s.id,0,.5,false,undefined,0,null),s.id==='A10');
    assert.equal(actor.stanceMoveDebt,undefined);
    assert.ok(e.b.projectiles.every(p=>!p.stanceCast));
  }
});
