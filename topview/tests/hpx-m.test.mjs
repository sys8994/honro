import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {buildCore} from '../../game/engine/build.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {withWorldCombat} from '../src/world3d-combat.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {applyBodyImpulse,makeBody,stepBody} from '../src/hpx-body.mjs';

const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
const enemyEffects=vm.runInThisContext('load("enemyEffects")');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};
const xyz=(x,y,z)=>({x,y,z});
const near=(a,b,epsilon=1e-6)=>assert.ok(Math.abs(a-b)<epsilon,`${a} vs ${b}`);
const floor={id:'ground',surfaceId:'ground',kind:'ground',material:'grass',level:0,landable:true,points:[
  -90,-90,0,90,-90,0,-90,90,0,-90,90,0,90,-90,0,90,90,0]};
function fixture(id,{kind='human',rank=1,cover,targetAt=4,hp=2000,passive=3,saved}={}){
  const collision=buildWorldCollision({bounds:[-90,-90,90,90],collision:{version:1,surfaces:cover?[floor,cover]:[floor]}});
  const scale=112.5,world={collision,scale,step:1/30,support:collision.support,
    toWorld:(x,y)=>xyz(x/scale,y/scale,0),toLegacy:p=>({x:p.x*scale,y:p.y*scale})};
  world.wrapEngine=(Base,core,terrain)=>withWorldCombat(Base,core,terrain,world);
  const Engine=spatialEngine(C,{legal:()=>true,nearest:()=>null},{},world);
  const skill=C.SKILLS[id],b=saved??C.createBattle(1,C.defaults(),'practice');
  if(!saved){
    const owner=C.makeUnit(skill.cls,0,0,0,{id:'hero',loadout:passive?[id,'OP01']:[id],ranks:{[id]:rank,OP01:passive},
      focus:1000,maxFocus:1000,critChance:0});
    const target=C.makeUnit('mage',1,targetAt*scale,0,{id:'target',honroVariant:kind,role:'fire',
      hp,maxHp:hp,armor:0,awake:true});
    owner.y=owner.h*.5;target.y=target.h*.5;
    Object.assign(b,{honroTopview:true,active:owner.id,side:0,phase:'aim',units:[owner,target],
      projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
  }
  const events=[],e=new Engine(b,ev=>events.push(ev));
  e.random=()=>.99;
  return {e,b,owner:e.unit('hero'),target:e.unit('target'),events};
}
function cast(f,id,pitch=0,power=.6){
  assert.equal(f.e.fire(id,0,power,false,undefined,pitch),true);
  for(let i=0;i<300&&f.b.projectiles.length;i++){
    for(const p of [...f.b.projectiles])f.e.stepProjectile(p,f.e.simulationStep);
  }
  assert.equal(f.b.projectiles.length,0);
}

test('O04 actual damage and impulse share one v1.3 snapshot for each defense and rank',()=>{
  for(const rank of [1,8])for(const kind of ['human','ghost']){
    const f=fixture('O04',{kind,rank}),{e,target}=f;
    const start=e.actorWorld(target),hp=target.hp;
    cast(f,'O04');
    const hit=e.worldBodies.motionState(target).impulse;
    assert.ok(target.hp<hp,`O04 did not damage ${kind}`);
    assert.equal(hit.skill,'O04');
    const expected=(kind==='human'?.6472:.994)*150*(1+.025*(rank-1));
    near(Math.hypot(hit.vector.x,hit.vector.y,hit.vector.z),expected);
    for(let i=0;i<90;i++)e.worldBodies.advance(1/30);
    const end=e.actorWorld(target),d=Math.hypot(end.x-start.x,end.y-start.y);
    console.log(`O04 ${kind} rank ${rank}: ${expected.toFixed(3)} N·s, ${d.toFixed(4)} m (active recovery)`);
    const minimum=kind==='human'?.12:rank===8?1.5:1;
    assert.ok(d>=minimum,`${kind} rank ${rank}: ${d} m`);
    const passive=makeBody(xyz(start.x,start.y,start.z));
    const profile=e.worldBodies.profile(target);
    applyBodyImpulse(passive,profile,xyz(expected,0,0));
    const world=e.combat3d.collision;
    for(let i=0;i<90;i++)stepBody(passive,profile,{support:world.support,sweep:(a,b)=>world.sweep(a,b)},1/30);
    const reference=kind==='human'?(rank===8?.273:.197):(rank===8?1.997:1.446);
    near(passive.position.x-start.x,reference,.025);
  }
});

test('damage clamps a zero-response hit while HPX preserves its exact zero impulse',()=>{
  const f=fixture('O04');
  f.target.existenceDefense={form:0,qi:0,soul:0};
  const hp=f.target.hp,entries=[];
  const receive=f.e.resolvedHit.bind(f.e);
  f.e.resolvedHit=(...args)=>{
    entries.push(args[6]);
    return receive(...args);
  };
  cast(f,'O04');
  assert.ok(f.target.hp<hp);
  assert.equal(entries.length,1);
  assert.equal(entries[0].coupling,0);
  assert.equal(f.e.worldBodies.motionState(f.target).impulse,undefined);
});

test('a terminal O06–O10 contact creates one paper and delivers zero impulse',()=>{
  for(const id of ['O06','O07','O08','O09','O10']){
    const f=fixture(id,{hp:id==='O09'?10:2000});
    cast(f,id);
    const rows=f.target.hpx.lodged;
    assert.equal(rows?.length,1,id);
    assert.equal(rows[0].attachment.target,f.target.id);
    assert.equal(rows[0].attachment.skill,id);
    assert.equal(f.e.worldBodies.motionState(f.target).impulse,undefined);
    if(id==='O09')assert.ok(f.target.enthrall);
    const {saved}=C.validate({...C.defaults(),saved:JSON.parse(JSON.stringify(f.b))});
    assert.ok(saved,`${id} save was rejected`);
    const resumed=fixture(id,{saved});
    assert.deepEqual(resumed.target.hpx.lodged,JSON.parse(JSON.stringify(rows)));
    assert.equal(resumed.e.worldBodies.motionState(resumed.target).impulse,undefined);
  }
});

test('OP01 uses the actual terrain anchor, consumes once and leaves the paper across Continue',()=>{
  const f=fixture('O06',{targetAt:12});
  cast(f,'O06',-20);
  const rows=f.b.lodgedTerrain;
  assert.equal(rows.length,1);
  const [trap]=f.b.occultTraps;
  assert.equal(rows[0].attachment.trapId,trap.id);
  assert.deepEqual(rows[0].xyz,JSON.parse(JSON.stringify(trap.worldAnchor)));
  const {e,b,target}=fixture('O06',{saved:JSON.parse(JSON.stringify(f.b))});
  e.worldBodies.place(target,rows[0].xyz,true);
  const hp=target.hp;
  e.tickOccult();
  assert.ok(target.hp<hp);
  assert.equal(b.occultTraps.length,0);
  const spent=target.hp;
  e.tickOccult();
  assert.equal(target.hp,spent);
  assert.equal(b.lodgedTerrain.length,1);
  assert.equal(e.worldBodies.motionState(target).impulse,undefined);
});

test('terrain paper survives OP01 expiry, and ineligible techniques and loadouts leave inert paper',()=>{
  for(const [id,passive,eligible] of [['O06',0,false],['O07',3,true],['O08',3,true],['O09',3,false],['O10',3,false]]){
    const {b,e,...other}=fixture(id,{targetAt:12,passive});
    cast({b,e,...other},id,-20);
    assert.equal(b.lodgedTerrain?.length,1,id);
    assert.equal(!!b.lodgedTerrain[0].attachment.trapId,eligible,id);
    if(!eligible)continue;
    b.round=b.occultTraps[0].expires+1;
    e.tickOccult();
    assert.equal(b.occultTraps.length,0);
    assert.equal(b.lodgedTerrain.length,1);
  }
});

test('the paper stays with a corpse through movement, later impulse and Continue',()=>{
  const {b,e,owner,target}=fixture('O06',{hp:200});
  cast({b,e},'O06');
  const anchor=JSON.stringify(target.hpx.lodged);
  e.hurt(target,1000,owner.id,false,undefined,undefined,'environment');
  assert.equal(target.dead,true);
  const start=e.actorWorld(target);
  e.worldBodies.impulse(target,xyz(160,0,0));
  for(let i=0;i<80;i++)e.worldBodies.advance(1/30);
  assert.ok(e.actorWorld(target).x>start.x+.1);
  assert.equal(JSON.stringify(target.hpx.lodged),anchor);
  const {saved}=C.validate({...C.defaults(),saved:JSON.parse(JSON.stringify(b))});
  const resumed=fixture('O06',{saved});
  assert.equal(resumed.target.dead,true);
  assert.equal(JSON.stringify(resumed.target.hpx.lodged),anchor);
  assert.equal(resumed.e.worldBodies.motionState(resumed.target).impulse,undefined);
});

test('a trap on the lower surface does not reach an actor on a deck at the same XY',()=>{
  const open=fixture('O06',{targetAt:12});
  cast(open,'O06',-20);
  const {x,y}=open.b.occultTraps[0].worldAnchor;
  const a=x-.18,b=x+.65,c=y-.65,d=y+.65,z=.22;
  const cover={id:'deck',surfaceId:'deck',kind:'deck',material:'wood',landable:true,
    points:[a,c,z,b,c,z,a,d,z,a,d,z,b,c,z,b,d,z]};
  const lower=fixture('O06',{targetAt:12,cover});
  cast(lower,'O06',-20);
  const [trap]=lower.b.occultTraps;
  near(trap.worldAnchor.z,0);
  lower.e.worldBodies.place(lower.target,{...trap.worldAnchor,z},true);
  const hp=lower.target.hp;
  lower.e.tickOccult();
  assert.equal(lower.target.hp,hp);
  assert.equal(lower.b.occultTraps.length,1);
  lower.e.worldBodies.place(lower.target,trap.worldAnchor,true);
  lower.e.tickOccult();
  assert.ok(lower.target.hp<hp);
  assert.equal(lower.b.occultTraps.length,0);
});

test('a sword contact can use the lower body under an obstruction, with full-height cover and reverse sectors intact',()=>{
  const barrier=(low,high)=>({id:'obstruction',kind:'rock',landable:false,points:[
    1.17,-1,low,1.17,1,low,1.17,-1,high,1.17,-1,high,1.17,1,low,1.17,1,high]});
  const low=fixture('S00',{targetAt:1.35,cover:barrier(.48,2.25)});
  const wall=fixture('S00',{targetAt:1.35,cover:barrier(0,2.25)});
  const blade=(f,angle=0)=>f.e.spatialMeleeContact(f.owner,f.target,150,angle,Math.PI/4);
  assert.equal(blade(low),true);
  assert.equal(blade(wall),false);
  assert.equal(blade(low,Math.PI),false);
  const {e,target}=low;
  const hull=e.actorShape(target),hit=e.attackShape(target,hull,true).parts[0];
  near(hit.radius,(hull.radius+.12)*1.2);
  near(hit.low,hull.footZ);
});

test('the melee clock records prepare, exact strike timing and recovery from the actual cast',()=>{
  const f=fixture('S00',{targetAt:.9});
  assert.equal(f.e.fire('S00',0,.4),true);
  for(let i=0;i<15;i++)f.e.tick(f.e.simulationStep);
  const actions=f.events.filter(e=>e.type==='actorAction').map(e=>e.action);
  assert.deepEqual(actions.map(a=>a.phase),['prepare','contact','recovery']);
  assert.equal(actions[1].elapsed,.075);
  assert.equal(actions[1].stroke,0);
  assert.equal(f.e.worldBodies.motionState(f.owner).action.phase,'recovery');
});

test('an observed A1 warning keeps its saved footprint and resolves through native HPX',async()=>{
  vm.runInThisContext(await readFile('shared/runtime/world.js','utf8'));
  for(const skill of ['HSH02','HWD02']){
    const f=fixture('A01',{passive:0}),{b,e,owner:hero,target:caster}=f;
    b.honroMonsterEffectsRevision=1;
    Object.assign(caster,{honroMonsterEffectSkill:skill,loadout:[skill],focus:1000,maxFocus:1000});
    Object.assign(b,{active:caster.id,side:1,phase:'enemy'});
    assert.equal(enemyEffects.prepareEnemyEffect(e,caster,skill,hero,0,.5),true);
    const warning=JSON.parse(JSON.stringify(caster.enemyEffectCast));
    assert.ok(warning.impact.xyz);
    const resumed=fixture('A01',{saved:JSON.parse(JSON.stringify(b))});
    assert.deepEqual(resumed.target.enemyEffectCast,warning);
    Object.assign(b,{active:hero.id,side:0,phase:'aim'});
    hero.acted=false;
    assert.equal(e.observeEnemyEffectWarning(caster.id,warning.serial),true);
    e.wait();e.finishAction(true);
    assert.equal(caster.enemyEffectCast.responded,true);
    hero.shield=0; // Explicit unshielded hit fixture, not a natural battle claim.
    const hp=hero.hp,start=e.actorWorld(hero);
    b.teamEnds[0]=warning.createdTeamEnd+1;
    Object.assign(b,{active:caster.id,side:1,phase:'enemy'});caster.acted=false;
    assert.equal(enemyEffects.resolveEnemyEffect(e,caster),true);
    assert.ok(hero.hp<hp,skill+' damage');
    assert.equal(caster.enemyEffectCast,undefined);
    assert.equal(hero.enemyPush,undefined);
    assert.deepEqual(e.actorWorld(hero),start,'the hit changes momentum, not position');
    const impulse=e.worldBodies.motionState(hero).impulse;
    assert.equal(impulse?.skill,skill);
    assert.ok(Math.hypot(impulse.vector.x,impulse.vector.y,impulse.vector.z)>0);
    for(let i=0;i<30;i++)e.worldBodies.advance(1/30);
    assert.ok(Math.hypot(e.actorWorld(hero).x-start.x,e.actorWorld(hero).y-start.y)>.01,skill+' physical response');
    if(skill==='HSH02')assert.equal(hero.enemySoftBind?.factor,.55);
    const after=hero.hp;
    assert.equal(enemyEffects.resolveEnemyEffect(e,caster),false);
    assert.equal(hero.hp,after,'a resolved warning cannot repeat');
  }
});
