import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {createCteX3CaveLab} from '../editor/terrain-x3-labs.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {terrainSpace} from '../src/terrain.mjs';

const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};
const packet=buildCtePacket(createCteX3CaveLab()),map=cteRuntimeMap(packet);
const world=createWorldCombat(map,packet),space=terrainSpace(map,world);
const Engine=spatialEngine(C,space,{},world);
const low=world.movement.surfaceAt(8,8,1,'ground');
const high=world.movement.surfaceAt(21.5,5.8,7,'ground');
const above=world.movement.surfaceAt(8,8,7,'ground');
assert.ok(low&&high&&above&&above.z-low.z>3);

function fixture(playerFloor,enemyFloor){
  const make=(cls,side,id,floor,extra={})=>{
    const loc=world.toLegacy(floor,floor),u=C.makeUnit(cls,side,loc.x,loc.y,{id,...extra});
    u.y+=u.h*.5;u.tvCteSupport=loc;return u;
  };
  const hero=make('archer',0,'p-archer',playerFloor,{loadout:['A01'],ranks:{A01:1},focus:10000,maxFocus:10000,critChance:0});
  const foe=make('knight',1,'x3-foe',enemyFloor,{hp:2000,maxHp:2000,armor:0,awake:true,loadout:['S01']});
  const b=C.createBattle(1,C.defaults(),'practice');
  Object.assign(b,{honroTopview:true,active:hero.id,side:0,phase:'aim',units:[hero,foe],projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
  const e=new Engine(b,()=>{});
  return {e,b,hero:e.unit(hero.id),foe:e.unit(foe.id)};
}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

test('X3 native layered placement, melee isolation and actual save restoration',()=>{
  const {e,b,hero,foe}=fixture(low,above);
  assert.ok(gap(e.actorWorld(hero),low)<.005);
  assert.ok(gap(e.actorWorld(foe),above)<.005);
  const a=world.toLegacy(low,low),z=world.toLegacy(above,above);
  assert.equal(space.walk(a,z,hero.r).complete,false,'direct same-XY layer switch forbidden');
  const place=space.free(a,hero.r,false,[foe]);
  assert.ok(place&&Math.hypot(place.x-a.x,place.y-a.y)<.005&&Math.abs(place.z-low.z)<.005);
  assert.equal(e.spatialMeleeAllows(hero,foe),false);
  const saved=C.validate({...C.defaults(),saved:JSON.parse(JSON.stringify(b))}).saved;
  assert.ok(saved,'real save validator accepts layered contacts');
  const restored=new Engine(saved,()=>{});
  for(const [id,floor] of [[hero.id,low],[foe.id,above]]){
    const u=restored.unit(id);
    assert.ok(gap(restored.actorWorld(u),floor)<.005);
    assert.equal(restored.worldBodies.get(u).ground.surfaceId,floor.surfaceId);
    assert.ok(Math.abs(restored.worldBodies.get(u).ground.z-floor.z)<.005);
  }
});

test('X3 native enemy planner follows the actual cross-layer passage',()=>{
  const {e,b,hero,foe}=fixture(high,low);
  foe.moveLeft=foe.maxMove;
  const start=performance.now();
  assert.ok(e.beginWorldEnemyMove(foe,hero,1,false),'AI must plan a physical path to the roof');
  assert.ok(foe.tvPath?.length);
  assert.ok(foe.tvPath.at(-1).z>6,'AI route ends on the real target layer');
  const planned=foe.tvPath.length,ms=performance.now()-start;
  const target=world.toLegacy(high,high);
  for(let i=0;i<1800;i++){
    if(e.actorWorld(foe).z>6.2)break;
    if(foe.moveLeft<3){foe.moveLeft=foe.maxMove;b.round++;}
    if(!foe.tvPath?.length){assert.ok(e.beginWorldEnemyMove(foe,hero,1,false),'AI replans remaining path');}
    e.travelToward(foe,target,1/30);
    e.worldBodies.advance(1/30);
  }
  const at=e.actorWorld(foe);
  console.log('X3 native AI path',JSON.stringify({planned,ms,at}));
  assert.ok(at.z>6.2,'native motor reached the upper layer: '+JSON.stringify(at));
});

test('X3 native aim and real projectile hit the same solid terrain; roof target is protected',()=>{
  const {e,b,hero,foe}=fixture(low,above),hp=foe.hp,skill='A01',pitch=55,power=.8;
  const prediction=e.predict(hero,C.SKILLS[skill],0,power,undefined,true,false,pitch);
  assert.ok(prediction.firstContact?.xyz,'preview must report real first terrain contact');
  let hit;
  e.onWorldContact=(p,h)=>{if(!hit&&h.terrain)hit=h;};
  assert.equal(e.fire(skill,0,power,false,undefined,pitch),true);
  assert.deepEqual(b.projectiles[0].launchXYZ,prediction.points[0].xyz);
  for(let i=0;i<400&&b.projectiles.length;i++)for(const p of [...b.projectiles])e.stepProjectile(p,1/30);
  assert.ok(hit?.xyz,'native projectile terrain contact');
  const delta=gap(hit.xyz,prediction.firstContact.xyz);
  console.log('X3 native shot',JSON.stringify({predicted:prediction.firstContact.xyz,actual:hit.xyz,delta}));
  assert.ok(delta<1e-5);
  assert.equal(foe.hp,hp,'roof actor is not hit through solid rock');
});
