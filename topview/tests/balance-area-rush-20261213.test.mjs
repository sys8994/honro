import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {attackImpulse} from '../src/hpx-attacks.mjs';
import {elevationBounds} from '../src/world3d-combat.mjs';
import {RUSH_IMPACT_ALLOWANCE,RUSH_IMPACT_SHARE} from '../src/hpx-world.mjs';
import {impactDamage} from '../src/hpx-body.mjs';

// 2026-12-13 user balance: Full 3D spreads monsters out, so player area attacks
// reach farther, Hwigyeom's rushes carry farther and steeper, and A05's knockback
// grows faster with its 경지.
const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
const near=(a,b,eps=1e-9)=>assert.ok(Math.abs(a-b)<=eps,`${a} vs ${b}`);

test('blast-radius area skills cast 25% wider for the player, not for monsters',()=>{
  for(const [id,cls] of [['M06','mage'],['M04','mage'],['O02','occultist'],['S04','knight']]){
    const s=C.SKILLS[id],hero=C.makeUnit(cls,0,0,0,{ranks:{[id]:1}}),foe=C.makeUnit(cls,1,0,0,{});
    const e=Object.create(C.Engine.prototype);e.b={honroMonsterReworkRevision:0,units:[]};
    const mine=e.effective(s,hero).radius,theirs=e.effective(s,foe).radius;
    near(mine/theirs,C.FULL3D_AREA_SCALE*(cls==='mage'&&s.branch==='gourd'?C.MAGE_AREA_SCALE:1),1e-6);
  }
  assert.equal(C.FULL3D_AREA_SCALE,1.25);
  assert.equal(C.full3dAreaScale('A01'),1);
  near(C.CHAIN_ARROW_REACH,325);near(C.BREAK_ARROW_SHOCK_RADIUS,87.5);
  near(C.waveArcDimensions(1).radius,187.5);near(C.baguaRadius(1),275);
});

test('every sword art reaches 20% then 30% farther (2026-12-15) and the wide arcs another 20%',()=>{
  const u=C.makeUnit('knight',0,0,0,{ranks:{}});
  near(C.MELEE_REACH_SCALE,.96*1.3);near(C.SKILLS.S00.radius,180*.96*1.3);
  // Shaped arts are measured at the charge where the shape factor is neutral (power 2/7 -> x1.0).
  const neutral=(1-.9)/(1.25-.9);
  near(C.meleeRange(u,C.SKILLS.S03,neutral)/C.SKILLS.S03.radius,1.2,1e-9);
  // 내리참은 횡참 계열 사거리에 1.2배를 한 번 더 받는다.
  near(C.meleeRange(u,C.SKILLS.S05,0)/C.SKILLS.S05.radius,1.2*1.2,1e-9);
  near(C.meleeRange(u,C.SKILLS.S00,neutral),C.SKILLS.S00.radius);
});

test('sword charge trades a short wide cut for a long narrow one, with attack up and an opening',()=>{
  const u=C.makeUnit('knight',0,0,0,{ranks:{}}),deg=r=>r*180/Math.PI;
  for(const id of ['S00','S03','S07']){
    const s=C.SKILLS[id],quick=C.meleeRange(u,s,0),full=C.meleeRange(u,s,1);
    near(full/quick,1.25/.9,1e-9,`${id} range`);
    near(C.meleeSpan(u,s,0)/C.meleeSpan(u,s,1),1.35/.65,1e-9,`${id} span`);
  }
  near(deg(C.meleeSpan(u,C.SKILLS.S03,0)),48*1.35,1e-9);near(deg(C.meleeSpan(u,C.SKILLS.S03,1)),48*.65,1e-9);
  // Spin, counter and life arts keep their old shape.
  near(C.meleeRange(u,C.SKILLS.S05,1)/C.meleeRange(u,C.SKILLS.S05,0),1.23,1e-9);
  near(deg(C.meleeSpan(u,C.SKILLS.S08,1)-C.meleeSpan(u,C.SKILLS.S08,0)),10,1e-9);
  near(C.meleeFactor(u,0),.88);near(C.meleeFactor(u,1),1.35*1.10,1e-9);near(C.meleeFactor(u,.5),(.88+.235)*1.05,1e-9);
  near(C.swordChargeGuard(0),.12);near(C.swordChargeGuard(1),-.05);near(C.swordChargeGuard(.6),-.03,1e-9);
  near(C.HWIGYEOM_ARMOR_SCALE,1.10);
  const foe=C.makeUnit('knight',1,0,0,{ranks:{}});
  near(C.meleeRange(foe,C.SKILLS.S03,1)/C.meleeRange(foe,C.SKILLS.S03,0),1.23,1e-9,'monsters keep the old curve');
  near(C.meleeFactor(foe,1),1.35);
});

test('Hwigyeom base defense is 10% higher than the shared knight curve',()=>{
  const d=C.defaults(),h=Array.isArray(d.heroes)?d.heroes[2]:d.heroes.hwigyeom??d.heroes.knight;
  assert.ok(h,'Hwigyeom progress exists');
  const stats=C.heroStats(h,'knight');
  near(stats.armor,Math.min(.7,(.22+(stats.level-1)*.008)*1.10),1e-9);
});

test('Hwigyeom rushes carry at least 24% farther and aim -45..45 degrees',()=>{
  const flat=(v,g,deg)=>v*v*Math.sin(2*deg*Math.PI/180)/g;
  for(const [id,old] of [['S04',9.2],['S06',9.5]]){
    const p=C.spatialPolicy(C.SKILLS[id]);
    assert.ok(flat(p.speedMax,p.gravity,p.altitude)/flat(old,9.81,p.altitude)>=1.24,id);
    assert.ok(p.speedMax/old<=1.07,`${id} lands only slightly faster`);
  }
  const s15=C.spatialPolicy(C.SKILLS.S15);
  assert.ok(s15.speedMax*s15.trigger/(12*.82)>=1.24);
  for(const id of ['S04','S06','S13','S15'])assert.deepEqual(elevationBounds[id],[-45,45]);
  assert.deepEqual(elevationBounds.S01,[0,0],'질주참은 지면을 달린다');
  const leap=C.spatialPolicy(C.SKILLS.S13);
  for(const [rank,metres] of [[1,10],[8,16]])near(C.crossfallRule(rank).distance,metres);
  assert.ok(leap.gravity>0);
  for(const id of ['S00','S02','S03','S07','S08'])assert.deepEqual(elevationBounds[id],[-35,35]);
});

test('A05 knockback grows 6% per 경지',()=>{
  const input={skill:'A05',attack:{mode:'arrow',xyz:{vx:12,vy:3,vz:4}},unitAt:{x:2,y:0,z:0},ownerAt:{x:0,y:0,z:0}};
  const one=attackImpulse({...input,rank:1}),eight=attackImpulse({...input,rank:8});
  near(eight.x/one.x,1.42);
});

test('a rush landing forgives 20 J/kg and then takes half the impact damage',()=>{
  assert.equal(RUSH_IMPACT_ALLOWANCE,20);assert.equal(RUSH_IMPACT_SHARE,.5);
  // A 6 m drop (about 59 J/kg plus run-up) that used to cost a quarter of max HP.
  const energy=39.24+.25*156.96;
  assert.equal(impactDamage(1000,energy),285);
  assert.equal(impactDamage(1000,energy-RUSH_IMPACT_ALLOWANCE,RUSH_IMPACT_SHARE),89);
});

test('a pitched sword art tilts its band: a far target at chest reach leaves a steep slash',async()=>{
  const {spatialEngine}=await import('../src/engine.mjs');
  const {withWorldCombat}=await import('../src/world3d-combat.mjs');
  const {buildWorldCollision}=await import('../src/world3d-collision.mjs');
  globalThis.HonroTopview={world3d:true};globalThis.HonroWorld??={archetypes:{}};
  const floor={id:'ground',kind:'ground',material:'grass',landable:true,points:[-90,-90,0,90,-90,0,-90,90,0,-90,90,0,90,-90,0,90,90,0]};
  const collision=buildWorldCollision({bounds:[-90,-90,90,90],collision:{version:1,surfaces:[floor]}});
  const scale=112.5,world={collision,scale,step:1/30,support:collision.support,
    toWorld:(x,y)=>({x:x/scale,y:y/scale,z:0}),toLegacy:p=>({x:p.x*scale,y:p.y*scale})};
  world.wrapEngine=(Base,core,terrain)=>withWorldCombat(Base,core,terrain,world);
  const Engine=spatialEngine(C,{legal:()=>true,nearest:()=>null},{},world);
  const b=C.createBattle(1,C.defaults(),'practice');
  const hero=C.makeUnit('knight',0,0,0,{id:'hero',loadout:['S03'],ranks:{S03:1},focus:1e4,maxFocus:1e4});
  const range=C.meleeRange(hero,C.SKILLS.S03,0);
  const target=C.makeUnit('mage',1,range,0,{id:'target',hp:1e4,maxHp:1e4,awake:true});
  hero.y=hero.h*.5;target.y=target.h*.5;
  Object.assign(b,{honroTopview:true,active:hero.id,side:0,phase:'aim',units:[hero,target],projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
  const e=new Engine(b,()=>{});
  const span=C.meleeSpan(hero,C.SKILLS.S03,0);
  assert.equal(e.spatialMeleeContact(hero,target,range,0,span,0),true);
  assert.equal(e.spatialMeleeContact(hero,target,range,0,span,35),false);
  assert.deepEqual(e.aimElevation(hero,C.SKILLS.S03),{min:-35,max:35,default:0,angle:0});
  const pred=e.predict(hero,C.SKILLS.S03,0,0,undefined,true,false,35);
  assert.equal(pred.spatialShape.elevation,35);assert.deepEqual(pred.affected,[]);
  assert.equal(e.fire('S03',0,0,false,20),true);
  assert.equal(hero.meleeAction?.elevation,20,'the cast carries its slash pitch into the strike');
  assert.ok(Math.abs(hero.martialGuard.reduction-C.swordChargeGuard(hero.lastPower))<1e-9,'the cut leaves its charge guard or opening');
});
