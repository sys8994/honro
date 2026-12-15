import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import catalog from '../editable/terrain/doodads.json' with {type:'json'};
import {sceneryRows} from '../src/hpx-scenery.mjs';

const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};

function scene(asset,style,skill='A01'){
  const source=createMap({width:20,height:14,cellMeters:1,material:'path'});
  if(style)source.fences=[{id:'wing',style,curve:true,points:[[7,1],[8,5],[8,9],[7,13]]}];
  if(skill==='M13')source.entities.push({id:'herb',kind:'doodad',asset:'fern',x:7,y:7.5,surfaceId:'ground'});
  if(asset)source.entities.push({kind:'doodad',asset,id:'subject',x:8,y:7,surfaceId:'ground'});
  const packet=buildCtePacket(source,catalog),map=cteRuntimeMap(packet),w=createWorldCombat(map,packet);
  const space=terrainSpace(map,w),Engine=spatialEngine(C,space,{},w);
  const units=[4,13].map((x,i)=>{
    const floor=w.movement.surfaceAt(x,7),loc=w.toLegacy(floor,floor);
    const u=C.makeUnit(i?'knight':C.SKILLS[skill].cls,i,loc.x,loc.y,{id:i?'enemy':'p-'+C.SKILLS[skill].cls,focus:1e4,maxFocus:1e4,
      hp:2000,maxHp:2000,loadout:[i?'S01':skill],ranks:{[skill]:1},critChance:0});
    u.y+=u.h*.5;u.tvCteSupport=loc;return u;
  });
  const b=Object.assign(C.createBattle(1,C.defaults(),'practice'),{
    honroTopview:true,phase:'aim',wind:0,side:0,active:units[0].id,width:space.width,height:space.height,
    units,projectiles:[],zones:[],stakes:[],fields:[],drafts:[],physics:C.makePhysics()});
  const events=[],fresh=structuredClone(b);
  const e=new Engine(b,event=>{if(event.name==='sceneryImpact')events.push(...event.hits);});
  function blast(skill,id=1,damage=1){
    const xyz={x:7.69,y:7,z:.25},pos=w.toLegacy(xyz);
    const p={...pos,xyz,id,owner:b.active,skill,skillRank:1,mode:'blast',damage,blast:w.scale*1.6};
    e.blast(p.x,p.y,p.blast,damage,p.owner,false,p);
  }
  const ray=(y=7,z=.38)=>w.collision.sweep({x:5,y,z},{x:11,y,z},0,f=>f.kind==='prop');
  return {b,w,e,Engine,fresh,events,blast,ray,rows:sceneryRows(packet)};
}

test('single impulse thresholds, preview isolation, restoration, lodged arrows and a fresh battle',()=>{
  const {w,b,e,Engine,fresh,events,blast,ray}=scene('pine_a');
  assert.equal(ray().id,'subject');
  const hit={scenery:'subject',id:5,trapId:22};
  b.lodgedTerrain=[{attachment:hit}];b.occultTraps=[{id:22}];
  blast('M01',1,5000);blast('M01',1,5000);
  assert.equal(events.length,1);
  assert.equal(events[0].destroy,false);
  assert.ok(!b.sceneryDamage);
  blast('M01',2);
  assert.equal(events.length,2);
  e.previewing=true;blast('M13',3);e.previewing=false;
  assert.equal(ray().id,'subject');
  blast('M13',3);
  assert.equal(b.sceneryDamage.length,1);
  assert.ok(!ray()&&!b.occultTraps.length&&!b.lodgedTerrain.length);
  const saved=JSON.parse(JSON.stringify(b));
  assert.deepEqual(Object.keys(saved.sceneryDamage[0]),['id','yaw']);
  new Engine(fresh,()=>{});assert.ok(ray());
  new Engine(saved,()=>{});assert.ok(!ray());
});

for(const style of ['stockade','brush','fieldstone'])test(style+' opens a local arc in both the walker and the projectile grid',()=>{
  const {w,b,e,blast,ray,rows}=scene(null,style),m=w.movement;
  const walk=()=>m.walk(m.surfaceAt(6,7),m.surfaceAt(10,7),.22).complete;
  assert.ok(!walk()&&ray());
  const neighbor=rows.find(row=>row.y>9);
  const at=y=>w.collision.sweep({x:5,y,z:.41},{x:11,y,z:.41},0,f=>f.kind==='prop');
  const intact=at(neighbor.y).id;
  blast('M13');
  assert.ok(b.sceneryDamage.length<=3&&b.sceneryDamage.length>=1);
  assert.equal(at(neighbor.y)?.id,intact);
  assert.ok(!ray()&&walk());
  if(style!=='stockade')return;
  const hero=e.unit(b.active),forecast=e.predict(hero,C.SKILLS.A01,0,.8,undefined,true,false,0);
  let point;
  e.onWorldContact=(_,h)=>{point??=h.xyz;};
  assert.ok(e.fire('A01',0,.8,false,undefined,0));
  for(let i=0;i<120&&b.projectiles.length;i++)for(const p of [...b.projectiles])e.stepProjectile(p,1/30);
  assert.ok(point?.x>9&&Math.abs(forecast.firstContact.xyz.x-point.x)<1e-5);
});

test('HPX loses a broken rock support and settles on the ground below',()=>{
  const {e,w,b,blast}=scene('schist'),u=e.unit(b.active),floor=Array.from({length:81},(_,i)=>
    w.support(7.6+i%9*.1,6.6+Math.floor(i/9)*.1,Infinity,f=>f.landable)).find(f=>f?.id==='subject');
  assert.equal(floor.id,'subject');
  e.worldBodies.place(u,floor,true);
  assert.equal(u.hpx.ground?.id,'subject');
  blast('M13');
  assert.ok(!u.hpx.ground);
  for(let i=0;i<75;i++)e.stepWorldBodies(1/30);
  assert.equal(u.hpx.ground?.kind,'ground');
  assert.ok(Math.abs(u.hpx.position.z)<.02);
});

test('a forced body collision transfers the normal impulse to a fence',()=>{
  const {e,b,events}=scene(null,'brush');
  const u=e.unit(b.active);
  e.worldBodies.place(u,{x:7,y:7,z:0},true);
  e.worldBodies.impulse(u,{x:840,y:0,z:0},{owner:'enemy',skill:'A05'});
  for(let i=0;i<15;i++)e.stepWorldBodies(1/30);
  assert.ok(events.some(h=>h.family==='brush'&&h.destroy));
});

test('source material chooses local building damage, scattered props, and protected bedrock',()=>{
  for(const asset of ['rock_small','cargo_sack','cargo_basket','cargo_crate','firewood-stack','stone_lantern','seonang-cairn','cave-jar','hut','rock_large','bedrock']){
    const {w,b,events,blast,rows}=scene(asset);
    const solid=()=>[...w.collision.faces(5,4,11,10)].some(f=>f.id==='subject');
    assert.ok(solid(),asset);
    blast('M13');
    assert.ok(events.length,asset);
    assert.equal(solid(),['hut','rock_large','bedrock'].includes(asset),asset);
    assert.equal(!!b.sceneryDamage,Number.isFinite(rows[0].limit),asset);
  }
});


test('a real fire gourd detonates on the predicted section once and displaces nearby foliage',()=>{
  const {e,b,events,w}=scene(null,'stockade','M13'),owner=e.unit(b.active);
  const s=C.SKILLS.M13,pred=e.predict(owner,s,0,.75,undefined,true,false,0);
  assert.ok(!b.sceneryDamage&&!w.scenery.broken.size);
  assert.ok(e.fire('M13',0,.75,false,undefined,0));
  const root=b.projectiles[0];
  let hit;
  e.onWorldContact=(_,h)=>{hit??=h;};
  for(let i=0;i<60&&!events.length;i++)e.stepProjectile(root,1/30);
  assert.ok(hit?.worldSurface?.id.startsWith('wing/'),JSON.stringify(hit?.xyz));
  assert.ok(Math.abs(hit.xyz.x-pred.firstContact.xyz.x)<1e-5);
  assert.ok(events.some(h=>h.id==='herb'&&!h.destroy));
  assert.equal(events.filter(h=>h.id===hit.worldSurface.id).length,1);
  assert.equal(events.find(h=>h.id===hit.worldSurface.id).destroy,true);
});

test('a sword contact uses the stroke band and never the opposite side',()=>{
  const {e,b,events}=scene(null,'brush','S03'),u=e.unit(b.active);
  u.meleeAction={skill:'S03',range:620,angle:Math.PI,span:1.1,elevation:0};
  const marker={phase:'contact',skill:'S03',stroke:0};
  e.actionMarker(u,marker);assert.equal(events.length,0);
  u.meleeAction.angle=0;e.actionMarker(u,marker);
  assert.ok(events.some(h=>h.destroy));
});
