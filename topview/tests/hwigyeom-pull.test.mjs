import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {spatialEngine} from '../src/engine.mjs';
import {S10_PULL_GROWTH,s10PullCharge} from '../src/hpx-attacks.mjs';
import {withWorldCombat} from '../src/world3d-combat.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';

// 견인참 S10 (2026-12-17): HPX pull impulse opposite the blade velocity,
// constant magnitude growing with 경지, bosses included (mass decides).
const root=new URL('../../',import.meta.url);
const native=JSON.parse(await readFile(new URL('topview/generated/native.json',root)));
globalThis.HonroTopview={world3d:true};
await import(new URL(native.modules.find(path=>path.startsWith('topview/generated/core.')),root));
const C=globalThis.HONRO_CORE;
globalThis.HonroWorld={archetypes:{}};

const scale=112.5;
const tri=(id,kind,landable,[x0,y0,x1,y1],z0,z1=z0)=>({id,kind,level:0,landable,points:[
  x0,y0,z0, x1,y0,z1, x0,y1,z0, x0,y1,z0, x1,y0,z1, x1,y1,z1]});
const flat=[tri('ground','grass',true,[-90,-90,90,90],0)];

function fixture({rank=1,type='archer',flags={},surfaces=flat,at={x:5,y:0},from={x:0,y:0}}={}){
  const collision=buildWorldCollision({bounds:[-90,-90,90,90],collision:{version:1,surfaces}});
  const world={...collision,collision,scale,step:1/30,
    toWorld:(x,y)=>({x:x/scale,y:y/scale,z:0}),toLegacy:p=>({x:p.x*scale,y:p.y*scale})};
  const space={legal:()=>true,nearest:()=>null,walk:(a,b)=>({point:b,distance:0})};
  world.wrapEngine=(Base,core,terrain)=>withWorldCombat(Base,core,terrain,world);
  const Engine=spatialEngine(C,space,{},world);
  const b=C.createBattle(1,C.defaults(),'practice');
  const actor=C.makeUnit('knight',0,from.x*scale,from.y*scale,{id:'p-knight',name:'휘겸',loadout:['S10'],
    ranks:{S10:rank},focus:10000,maxFocus:10000,angle:0});
  actor.y+=actor.h*.5;
  const target=C.makeUnit(type,1,at.x*scale,at.y*scale,{id:'target',hp:50000,maxHp:50000,...flags});
  target.y+=target.h*.5;
  Object.assign(b,{honroTopview:true,active:actor.id,phase:'aim',side:0,units:[actor,target],
    projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:{...C.makePhysics(),gravity:{x:0,y:0}}});
  const events=[],e=new Engine(b,ev=>events.push(ev),true);
  return {e,actor:e.unit(actor.id),target:e.unit(target.id),events};
}

function cast(f,{angle=0,power=.6,pitch=0}={}){
  const {e,actor,target}=f;
  const before=e.actorWorld(target);
  actor.tvAimElevation={skill:'S10',angle:pitch};
  const impulses=[];
  e.onAttackImpulse=row=>impulses.push(row);
  assert.ok(e.fire('S10',angle,power,false,undefined,pitch),'S10 did not fire');
  const p=e.b.projectiles[0];
  for(let i=0;i<600&&e.b.projectiles.includes(p);i++)e.stepProjectile(p,e.simulationStep);
  for(let i=0;i<240;i++)e.worldBodies.advance(e.simulationStep);
  const after=e.actorWorld(target);
  return {before,after,impulses,toward:before.x-after.x,lift:Math.max(0,...[after.z-before.z])};
}

test('S10 pulls opposite its contact velocity with a constant, 경지-scaled impulse',()=>{
  const far={x:7,y:0};
  const heavy={honroType:'warden'};
  const r1=cast(fixture({rank:1,at:far,flags:heavy}),{power:.85}),r1fast=cast(fixture({rank:1,at:far,flags:heavy}),{power:1});
  const r8=cast(fixture({rank:8,at:far,flags:heavy}),{power:.85});
  for(const r of [r1,r1fast,r8])assert.equal(r.impulses.length,1,JSON.stringify(r.impulses));
  const j=r=>Math.hypot(r.impulses[0].base.x,r.impulses[0].base.y,r.impulses[0].base.z);
  // Blade speed itself does not matter; only the charge factor (×0.9~1.1) does.
  assert.ok(Math.abs(j(r1)/s10PullCharge(.85)-j(r1fast)/s10PullCharge(1))<1e-6,'Pull depends on blade speed');
  assert.ok(j(r1fast)>j(r1),'Charge does not strengthen the pull');
  assert.ok(Math.abs(j(r8)/j(r1)-(1+7*S10_PULL_GROWTH))<1e-6);
  assert.ok(r1.impulses[0].base.x<0,'Pull is not toward the caster');
  assert.ok(r1.toward>.8&&r8.toward>r1.toward,'Target was not drawn in '+JSON.stringify({r1:r1.toward,r8:r8.toward}));
});

test('S10 drags a 155 kg boar 4~7 m at 1경지 (2026-12-17 사용자 기준)',()=>{
  for(const power of [.85,1]){
    const f=fixture({rank:1,flags:{honroType:'boar'},at:{x:7,y:0}});
    const r=cast(f,{power});
    assert.ok(f.e.worldBodies.profile(f.target).mass>150);
    assert.ok(r.toward>=4&&r.toward<=7,'Boar pull '+r.toward);
  }
});

test('S10 reels a light body to the caster instead of flinging it past',()=>{
  const f=fixture({rank:8,type:'archer',flags:{honroType:'hound'}});
  const r=cast(f);
  assert.equal(r.impulses.length,1);
  const mass=f.e.worldBodies.profile(f.target).mass,j=r.impulses[0].final;
  assert.ok(mass<60&&Math.hypot(j.x,j.y,j.z)<480*1.42*.9,'Light body was not capped '+JSON.stringify({mass,j}));
  assert.ok(r.after.x>0&&r.toward>3.5,'Hound did not arrive in front of the caster '+JSON.stringify(r.after));
});

test('S10 has no boss exemption: heavy bodies resist only through mass',()=>{
  const light=cast(fixture({type:'archer'}));
  const boss=cast(fixture({type:'archer',flags:{boss:1}}));
  assert.equal(boss.impulses.length,1,'Boss received no pull impulse');
  assert.ok(boss.impulses[0].final.x<0);
  assert.ok(boss.toward>1.5&&Math.abs(boss.toward-light.toward)<.5,'Boss flag alone changed the pull '+JSON.stringify([boss.toward,light.toward]));
  const warden=cast(fixture({type:'archer',flags:{id:'midboss-stage6'}}));
  assert.equal(warden.impulses.length,1);
  assert.ok(warden.toward<.1,'A 2200 kg body should barely move');
});

test('B안: a descending blade lifts its target, a rising one presses it down',()=>{
  const down=cast(fixture({at:{x:23.5,y:0}}),{pitch:20,power:1});
  const rise=cast(fixture({at:{x:3,y:0}}),{pitch:10,power:1});
  assert.ok(down.impulses[0].base.z>0&&rise.impulses[0].base.z<0,JSON.stringify([down.impulses,rise.impulses]));
  assert.ok(down.toward>rise.toward,'Lifted body should slide less on the ground');
});

test('S10 hook VFX follows the reversed blade path and stays out of forecasts',()=>{
  const f=fixture();
  const r=cast(f);
  const hook=f.events.filter(ev=>ev.name==='worldSkillShape').map(ev=>JSON.parse(ev.text)).find(s=>s.kind==='bladeHook');
  assert.ok(hook,'No bladeHook shape');
  assert.ok(hook.axis.x<-.9&&hook.length>=.8,JSON.stringify(hook));
  assert.ok(r.impulses.length===1);
});

test('S10 across a chasm drags the target over the edge',()=>{
  // Caster ledge x<2, chasm 2..4 (floor 6 m below), target ledge x>4.
  const surfaces=[tri('near','grass',true,[-90,-90,2,90],0),tri('pit','grass',true,[2,-90,4,90],-6),
    tri('far','grass',true,[4,-90,90,90],0)];
  const f=fixture({rank:4,surfaces,at:{x:5,y:0}});
  const r=cast(f,{power:.6});
  assert.equal(r.impulses.length,1);
  assert.ok(r.after.z<-4,'Target was not pulled into the chasm '+JSON.stringify(r.after));
});

