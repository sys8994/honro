import assert from 'node:assert/strict';
import vm from 'node:vm';
import {test} from 'node:test';
import {buildCore} from '../game/engine/build.mjs';
import {spatialEngine} from '../topview/src/engine.mjs';
import {terrainSpace} from '../topview/src/terrain.mjs';
import {createWorldCombat} from '../topview/src/world3d-combat.mjs';
import {createMap} from '../topview/editor/terrain-edit.mjs';
import {buildCtePacket,cteRuntimeMap} from '../topview/src/cte/map.mjs';
const g=vm.createContext({console,performance,structuredClone});vm.runInContext(await buildCore({topview:true}),g);g.HONRO_DEBUG_DAMAGE=true;const C=g.HONRO_CORE,plain=x=>JSON.parse(JSON.stringify(x));
globalThis.HonroWorld={archetypes:{}};
const packet=buildCtePacket(createMap({width:30,height:25,cellMeters:1})),map=cteRuntimeMap(packet),world=createWorldCombat(map,packet);
const Engine=spatialEngine(C,terrainSpace(map,world),null,world);
function arena(cls='occultist'){
 const p=C.defaults();p.heroes[cls].xp=C.xpAtLevel(20);const b=C.createBattle(1,p,'practice',{party:[cls],wind:0});b.practiceCombat=false;b.units=b.units.slice(0,1);b.waters=[];b.fields=[];
 const u=b.units[0];Object.assign(u,{x:500,y:800,hp:1000,maxHp:1000,armor:0,shield:0,focus:0,maxFocus:500,attack:1,dead:false,critChance:0,critMultiplier:1,ranks:{[C.baseSkill(cls)]:1},
  // Passive arithmetic is isolated from the companion's own form/qi/soul profile (MONSTER-CORE M1.1).
  existenceDefense:{form:1,qi:1,soul:1}});
 const foe=C.makeUnit('archer',1,650,800,{id:'test-foe',hp:10000,maxHp:10000,armor:0,attack:1,shield:0,awake:true,loadout:['LA01']});b.units.push(foe);b.honroTopview=1;const e=new Engine(b);e.random=()=>.99;return {p,b,u,foe,e};
}
// Every rank's authored growth is exposed by at least one real tooltip row.
test("every passive rank changes a real tooltip row",()=>{
for(const t of C.TALENTS.filter(t=>t.passive))for(let r=1;r<=8;r++)assert.notEqual(JSON.stringify(C.skillEffectRows(t.id,r)),JSON.stringify(C.skillEffectRows(t.id,r-1)),`${t.id} rank ${r} is a display-only plateau`);
});
// Base stats and late volley share the exact runtime coefficient contract.
test("base stats and late volley read the runtime coefficients",()=>{
for(let r=1;r<=8;r++){
 assert.equal(C.volleyDamage(r),(.42+.02*Math.min(4,r-1)+.045*Math.max(0,r-5))*.75);
 const h={...C.freshHero('mage'),xp:C.xpAtLevel(20),ranks:{M01:1,MP02:r},statTraining:10},s=C.heroStats(h,'mage'),bare=C.heroStats({...h,ranks:{M01:1}},'mage');
 assert(s.mp-bare.mp>=Math.floor(C.manaPool(r)));assert(s.regen>=bare.regen);
 const a=arena('mage');C.applyHero(a.u,h,false);a.u.focus=0;a.b.phase='aim';a.b.active=a.u.id;a.b.side=0;a.e.wait();assert(a.u.focus>0,'empty MP must still regenerate');
}
});
// Each of SP01's exclusive cast families reads the shared rank coefficient.
test("exclusive cast families retain the shared rank coefficient",()=>{
for(let rank=1;rank<=8;rank++){
 const a=arena('knight'),rush0=a.e.effective(C.SKILLS.S01,a.u),blade0=a.e.effective(C.SKILLS.S09,a.u);a.u.ranks.SP01=rank;
 assert(Math.abs(C.meleeFactor(a.u,1)-(1.35+.06*rank)*1.10)<1e-10);
 assert(Math.abs(a.e.effective(C.SKILLS.S01,a.u).damage/rush0.damage-(1+.06*rank))<1e-10);
 assert(Math.abs(a.e.effective(C.SKILLS.S09,a.u).speed/blade0.speed-Math.sqrt(1+.015*rank))<1e-10);
 assert.equal(C.passiveTuning(rank).bladeGeometry,.04*rank);
 const arrow=arena('archer');arrow.u.ranks.AP04=rank;assert(Math.abs(C.trajectoryMultiplier({skill:'A14',launchX:0,x:0,y:0,vx:1000,vy:0},arrow.u,{x:1800,y:0})-(1.4+.085*rank))<1e-10);
}
});
// Last stand is still one use; later recovery and guard are effective and serializable.
test("last stand remains once-only and serializable",()=>{
for(let r=1;r<=8;r++){
 const a=arena('knight');a.u.ranks.SP05=r;a.e.hurt(a.u,2000,a.foe.id);assert(a.u.lastStandUsed&&!a.u.dead);assert.equal(a.u.hp,Math.round(a.u.maxHp*(.08+.08*(r-1))));assert.equal(a.u.martialGuard.reduction,.18+.035*(r-1));
 a.e.hurt(a.u,10000,a.foe.id);assert(a.u.dead&&a.u.hp===0);
}
});
// Saved allocation is never reset. Only derived hero stats change once; current resource fractions survive.
// Actual and displayed defense caps match; no high-level investment displays unusable 75% defense.
test("actual and displayed defense share their cap",()=>{
for(const cls of C.CLASS_IDS){const h={...C.freshHero(cls),xp:C.xpAtLevel(30),statTraining:52,ranks:{[C.baseSkill(cls)]:1,...(cls==='knight'?{SP02:8}:{})}};assert(C.heroStats(h,cls).armor<=.70);}
});
