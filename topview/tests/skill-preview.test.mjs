import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {buildCore} from '../../game/engine/build.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {installSpatialPreviews} from '../src/world3d-skill-preview.mjs';

// The renderer/DOM are inert; the production setup, native engine, trajectories,
// passive triggers and applied/unlearned controls run against the real preview field.
vm.runInThisContext(await buildCore({topview:true}));
const C=globalThis.HONRO_CORE;
globalThis.HonroTopview={world3d:true};
vm.runInThisContext(await readFile(new URL('../../shared/runtime/world.js',import.meta.url),'utf8'));
globalThis.MutationObserver=class{observe(){}disconnect(){}};
globalThis.document={createElement:()=>({dataset:{},setAttribute(){},remove(){},append(){}})};
vm.runInThisContext(await readFile(new URL('../../shared/runtime/skill-preview.js',import.meta.url),'utf8'));
const read=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const map=await read('../data/yeonmok.json'),packet=await read('../data/yeonmok-world3d-hybrid.json');
const world=createWorldCombat(map,packet),space=terrainSpace(map,world);
const field={spatial:world,space,Engine:spatialEngine(C,space,null,world),Scene:{createSkillPreview:()=>({
  reset(){},event(){},dispose(){},draw(){return{};},effectsPlaying(){return false;}
})}};
const api=globalThis.HonroSkillPreview;
installSpatialPreviews(globalThis,async()=>field);
const canvas={isConnected:true,after(){},closest(){return null;}};

for(const id of Object.keys(api.passiveScenarios))test(id+' comparison uses native physics and an otherwise identical unlearned control',async()=>{
  const profile=C.defaults(),hero=profile.heroes[C.SKILLS[id].cls];
  hero.xp=C.xpAtLevel(10);hero.ranks[id]=3;
  const app={profile,root:{contains:()=>false},modal:{}};
  const original=JSON.stringify(profile);
  const p=api.setup(app,id,hero,canvas);
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.ok(p.e?.usesWorldCombat&&p.e.worldBodies);
  assert.ok(p.control.e.usesWorldCombat&&p.control.e.worldBodies);
  assert.equal(p.hero.ranks[id],3);assert.equal(p.control.hero.ranks[id],0);
  const before=JSON.stringify(p.b);
  const observed=structuredClone(p.metrics);
  p.e.predict(p.hero,p.skill,p.aim.angle,p.aim.power);
  assert.equal(JSON.stringify(p.b),before,'observation hooks must not mutate the live battle during prediction');
  assert.deepEqual(p.metrics,observed,'prediction must not count demo damage or casts');
  p.hold=true;
  for(let i=0;i<720;i++)api.tick(app,p,1/30);
  if(['AP01','AP02','AP03','AP04','MP01','MP02','SP01','SP04','OP02','OP05'].includes(id))
    assert.ok(p.metrics.damage>0&&p.control.metrics.damage>0,'both real attacks hit');
  if(id==='AP01')assert.ok(p.metrics.followups.size>p.control.metrics.followups.size);
  else if(id==='AP02'){
    assert.ok(p.hero.critChance>p.control.hero.critChance);
    assert.ok(p.hero.critMultiplier>p.control.hero.critMultiplier);
  }
  else if(id==='AP03')assert.ok(p.metrics.retreat>p.control.metrics.retreat);
  else if(id==='MP02'){
    assert.ok(p.hero.maxFocus>p.control.hero.maxFocus);
    assert.ok(p.hero.regen>p.control.hero.regen);
    assert.ok(p.b.round>=2&&p.control.b.round>=2);
  }
  else if(id==='SP01')assert.ok(p.metrics.damage>p.control.metrics.damage);
  else if(id==='SP02')assert.ok(p.hero.maxHp>p.control.hero.maxHp&&p.hero.hp>p.control.hero.hp);
  else if(id==='SP03'){
    assert.ok(p.metrics.jump>p.control.metrics.jump);
    assert.equal(p.jumpCost,p.e.worldBodies.jumpCost(p.hero));
    assert.equal(p.control.jumpCost,p.control.e.worldBodies.jumpCost(p.control.hero));
  }
  else if(id==='SP04')assert.ok(p.metrics.harmony&&p.metrics.casts.filter(c=>c.side===0).length===4);
  else if(id==='SP05')assert.ok(p.metrics.lastStand&&p.hero.hp>0&&p.control.hero.dead);
  else if(id==='OP01')assert.ok(p.metrics.traps>0&&p.metrics.curse>0&&!p.control.metrics.traps);
  else if(id==='OP02')assert.ok(p.metrics.summons>0&&p.metrics.hits.some(h=>String(h.source).startsWith('summon')));
  else if(id==='OP03')assert.ok(p.metrics.sharedDamage>0&&p.hero.hp>p.control.hero.hp);
  else if(id==='OP04')assert.ok(p.metrics.expiry>0&&p.metrics.expiryRecovered>0&&!p.control.metrics.expiry);
  else if(id==='OP05')assert.ok(p.metrics.remnants===3&&p.metrics.soulBoost&&!p.control.metrics.soulBoost);
  else if(id==='AP05')assert.ok(p.metrics.damage>p.control.metrics.damage);
  else if(id==='MP03')assert.ok(p.metrics.refund>0&&!p.control.metrics.refund);
  else if(id==='MP04')assert.ok(p.metrics.shield>p.control.metrics.shield);
  else if(id==='MP05')assert.ok(p.metrics.effectBoost>0&&!p.control.metrics.effectBoost);
  assert.equal(JSON.stringify(profile),original,'comparison never mutates the player profile');
  assert.ok(api.replay(p));
  assert.equal(p.age,0);assert.equal(p.control.age,0);assert.equal(p.jumped,false);
  api.updateRank(p,{...hero,ranks:{...hero.ranks,[id]:5}});
  assert.equal(p.hero.ranks[id],5);assert.equal(p.control.hero.ranks[id],0);
  api.release(p);
});

for(const id of [...new Set([...C.CLASS_IDS.map(C.baseSkill),...C.TALENTS.filter(t=>!C.SKILLS[t.id].passive).map(t=>t.id)])])
test(id+' active preview uses the native engine without changing the profile',async()=>{
  const profile=C.defaults(),hero=profile.heroes[C.SKILLS[id].cls];hero.xp=C.xpAtLevel(16);hero.ranks[id]=3;
  const before=JSON.stringify(profile),app={profile,root:{contains:()=>false},modal:{}};
  const p=api.setup(app,id,hero,canvas);await new Promise(resolve=>setTimeout(resolve,0));
  assert.ok(p.e?.usesWorldCombat&&p.e.worldBodies,id);
  p.hold=true;
  for(let i=0;i<720;i++)api.tick(app,p,1/30);
  assert.ok(p.fired,id+' really fires');
  assert.ok(p.b.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.x)&&Number.isFinite(u.y)));
  assert.equal(JSON.stringify(profile),before);api.release(p);
});
