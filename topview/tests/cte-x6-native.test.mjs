// CTE-X6 (WORLDCRAFT Phase 1): the native engine on the composite specimen.
// Placement and save by real support, enemy pursuit between floors, aim preview
// against the live projectile, and the tactical occluder gate. Fixture pattern
// follows cte-x3-native; nothing here inspects routes, layers or solutions.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {createCteX6Lab,x6Axis} from './fixtures/cte-x6-lab.mjs';

const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};
const packet=buildCtePacket(createCteX6Lab({cast:false})),map=cteRuntimeMap(packet);
const world=createWorldCombat(map,packet),space=terrainSpace(map,world);
const Engine=spatialEngine(C,space,{},world);
const ax=x6Axis(18);
const archTop=world.movement.surfaceAt(ax,18,Infinity,'x6-arch');
const underArch=world.movement.surfaceAt(ax-4,18,6);
const archAbove=world.movement.surfaceAt(ax-4,18,Infinity,'x6-arch');
const gorge=world.movement.surfaceAt(x6Axis(34)-5.5,34,6);
const chamber=world.movement.surfaceAt(30,34,6);
const rimAbove=world.movement.surfaceAt(30,34);
assert.ok(archTop&&underArch&&archAbove&&gorge&&chamber&&rimAbove&&archAbove.z-underArch.z>8&&rimAbove.z-chamber.z>10);

function fixture(playerFloor,enemyFloor){
  const make=(cls,side,id,floor,extra={})=>{
    const loc=world.toLegacy(floor,floor),u=C.makeUnit(cls,side,loc.x,loc.y,{id,...extra});
    u.y+=u.h*.5;u.tvCteSupport=loc;return u;
  };
  const hero=make('archer',0,'p-archer',playerFloor,{loadout:['A01'],ranks:{A01:1},focus:10000,maxFocus:10000,critChance:0});
  const foe=make('knight',1,'x6-foe',enemyFloor,{hp:2000,maxHp:2000,armor:0,awake:true,loadout:['S01']});
  const b=C.createBattle(1,C.defaults(),'practice');
  Object.assign(b,{honroTopview:true,active:hero.id,side:0,phase:'aim',units:[hero,foe],projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
  // The runtime sets the battle size from the map. The shared save validator
  // caps it at 12000 x 6500 legacy px; this 96 x 72 m specimen is 10800 x 8100,
  // so the fixture uses the cap for height (see the P1 report, remaining limits).
  b.width=space.width;b.height=Math.min(space.height,6500);
  const e=new Engine(b,()=>{});
  return {e,b,hero:e.unit(hero.id),foe:e.unit(foe.id)};
}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

test('X6 native placement on rock and in the cave, melee isolation, and real save restoration',()=>{
  for(const [low,high] of [[underArch,archAbove],[chamber,rimAbove]]){
    const {e,b,hero,foe}=fixture(low,high);
    assert.ok(gap(e.actorWorld(hero),low)<.005&&gap(e.actorWorld(foe),high)<.005);
    assert.equal(e.spatialMeleeAllows(hero,foe),false,'same XY, different floor: no melee through rock');
    const a=world.toLegacy(low,low),z=world.toLegacy(high,high);
    assert.equal(space.walk(a,z,hero.r).complete,false);
    const saved=C.validate({...C.defaults(),saved:JSON.parse(JSON.stringify(b))}).saved;
    assert.ok(saved,'real save validator accepts composite supports');
    const restored=new Engine(saved,()=>{});
    for(const [id,floor] of [[hero.id,low],[foe.id,high]]){
      const u=restored.unit(id),ground=restored.worldBodies.get(u).ground;
      assert.ok(gap(restored.actorWorld(u),floor)<.005);
      assert.equal(ground.surfaceId,floor.surfaceId);
      assert.ok(Math.abs(ground.z-floor.z)<.005);
    }
  }
});

test('X6 native enemy on the arch plans the real way down and its motor follows it',()=>{
  const {e,b,hero,foe}=fixture(gorge,archTop);
  foe.moveLeft=foe.maxMove;
  const start=performance.now();
  assert.ok(e.beginWorldEnemyMove(foe,hero,1,false),'AI must plan a physical path to the gorge floor');
  const ms=performance.now()-start,planned=foe.tvPath.length,end=foe.tvPath.at(-1);
  assert.ok(end.z<archTop.z+1.5,'first leg stays on real support');
  const target=world.toLegacy(gorge,gorge);
  let frames=0,replans=1,lowest=archTop.z;
  for(;frames<9000;frames++){
    const at=e.actorWorld(foe);lowest=Math.min(lowest,at.z);
    if(at.z<3&&Math.hypot(at.x-gorge.x,at.y-gorge.y)<6)break;
    if(foe.moveLeft<3){foe.moveLeft=foe.maxMove;b.round++;}
    if(!foe.tvPath?.length){assert.ok(e.beginWorldEnemyMove(foe,hero,1,false),'AI replans the remaining way');replans++;}
    e.travelToward(foe,target,1/30);
    e.worldBodies.advance(1/30);
  }
  const at=e.actorWorld(foe);
  console.log('X6 native AI descent',JSON.stringify({planned,firstPlanMs:+ms.toFixed(0),frames,replans,at}));
  assert.ok(at.z<3&&Math.hypot(at.x-gorge.x,at.y-gorge.y)<6,'native motor walked rim, ramp and floor: '+JSON.stringify(at));
});

test('X6 native aim preview and the live projectile stop on the same rock; the floor above is protected',()=>{
  for(const [label,low,high] of [['arch underside',underArch,archAbove],['cave roof',chamber,rimAbove]]){
    const {e,b,hero,foe}=fixture(low,high),hp=foe.hp,skill='A01',pitch=78,power=.8;
    const prediction=e.predict(hero,C.SKILLS[skill],0,power,undefined,true,false,pitch);
    assert.ok(prediction.firstContact?.xyz,label+': preview reports the real first terrain contact');
    let hit;
    e.onWorldContact=(p,h)=>{if(!hit&&h.terrain)hit=h;};
    assert.equal(e.fire(skill,0,power,false,undefined,pitch),true);
    for(let i=0;i<400&&b.projectiles.length;i++)for(const p of [...b.projectiles])e.stepProjectile(p,1/30);
    assert.ok(hit?.xyz,label+': live projectile terrain contact');
    const delta=gap(hit.xyz,prediction.firstContact.xyz);
    console.log('X6 native shot',label,JSON.stringify({predicted:prediction.firstContact.xyz,delta}));
    assert.ok(delta<1e-5,label+' preview and live contact differ by '+delta);
    assert.ok(hit.xyz.z>low.z+1&&hit.xyz.z<high.z,label+': stopped by the ceiling between the two floors');
    assert.equal(foe.hp,hp,label+': actor above is not hit through solid rock');
  }
});

test('X6 tactical occluder gate sees embedded rock and the cave roof, and stays off in the open',async()=>{
  const {tacticalCutawayTarget}=await import('../src/world3d-camera-cutaway.mjs');
  // Camera position is Three.js space: x, height, y.
  const eye=(p,rise)=>({x:p.x,y:p.z+rise,z:p.y+5});
  assert.ok(tacticalCutawayTarget(world.collision,eye(underArch,22),underArch,1.75,.24)?.tactical,'actor under the arch');
  assert.ok(tacticalCutawayTarget(world.collision,eye(chamber,24),chamber,1.75,.24)?.tactical,'actor in the cave');
  assert.equal(tacticalCutawayTarget(world.collision,eye(archTop,12),archTop,1.75,.24),null,'actor on top of the arch is in plain view');
});
