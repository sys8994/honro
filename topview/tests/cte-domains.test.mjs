import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {buildCtePacket,cteBounds,cteRuntimeMap,loadCteMap,serializeCteMap} from '../src/cte/map.mjs';
import {createWorldCombat,withWorldCombat} from '../src/world3d-combat.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {createMap,resizeMap,setMapBounds,transformMap} from '../editor/terrain-edit.mjs';

const catalog=JSON.parse(await readFile(new URL('../editable/terrain/doodads.json',import.meta.url)));

test('new maps have explicit playable bounds and old maps retain the whole terrain fallback',()=>{
  const map=createMap({width:18,height:14,cellMeters:1,playInset:[4,3,5,3]});
  assert.deepEqual(cteBounds(map),{terrainBounds:[0,0,18,14],playBounds:[4,3,13,11],
    cameraBounds:[4,3,13,11],cameraExplicit:false});
  const manual=setMapBounds(map,{cameraBounds:[-.5,1,15,15]});
  assert.equal(map.environment.cameraBounds,undefined);
  assert.deepEqual(buildCtePacket(loadCteMap(serializeCteMap(manual))).cameraBounds,[-.5,1,15,15]);
  assert.deepEqual(cteBounds(setMapBounds(manual,{cameraBounds:null})).cameraBounds,map.playBounds);
  assert.throws(()=>setMapBounds(map,{playBounds:[-1,0,10,10]}),/playBounds/);
  const legacy=structuredClone(map);delete legacy.playBounds;
  assert.deepEqual(buildCtePacket(legacy).cte.playBounds,[0,0,18,14]);
  assert.deepEqual(resizeMap(legacy,20,14).map.playBounds,[0,0,18,14]);
});

test('resize keeps world extents, reports a clipped play rectangle, and requires a choice after a full crop',()=>{
  const source=createMap({width:12,height:10,cellMeters:1,playBounds:[2,2,5,6],cameraBounds:[1,1,8,9]});
  source.locations.push({id:'note',name:'조작 예제',note:'높은 둑 유지',rect:{x:3,y:3,width:5,height:3}});
  const wider=resizeMap(source,14,12,'center');
  assert.deepEqual(wider.newBounds,[-1,-1,13,11]);
  assert.deepEqual(wider.map.playBounds,[2,2,5,6]);
  assert.deepEqual(wider.map.environment.cameraBounds,[1,1,8,9]);
  assert.deepEqual(resizeMap(source,14,12,'center',{expandPlayBounds:true}).map.playBounds,[1,1,6,7]);
  const clipped=resizeMap(source,8,7,'bottom-right');
  assert.deepEqual(clipped.playBoundsChange,{before:[2,2,5,6],after:[4,3,5,6],requiresReset:false});
  assert.equal(clipped.map.locations[0].note,'높은 둑 유지');
  const cropped=resizeMap(source,6,10,'top-right');
  assert.equal(cropped.playBoundsChange.requiresReset,true);
  assert.throws(()=>buildCtePacket(cropped.map),/playBounds/);
  const reset=resizeMap(source,6,10,'top-right',{playBounds:[7,1,11,9]});
  assert.deepEqual(buildCtePacket(reset.map).cte.playBounds,[7,1,11,9]);
  const rotated=transformMap(source,'rotateCW');
  assert.deepEqual(rotated.playBounds,[4,2,8,5]);
  assert.deepEqual(rotated.environment.cameraBounds,[1,1,9,8]);
  assert.deepEqual(transformMap(source,'mirrorX').playBounds,source.playBounds);
});

test('exterior props, links, and notes compile while all playable footprints remain inside play',()=>{
  const map=createMap({width:18,height:14,cellMeters:1,playBounds:[4,3,13,11]});
  for(let y=0;y<=14;y++)for(const x of [15,16])map.terrain.heights[y*19+x]=-1;
  map.locations.push({id:'outside-note',name:'외곽',note:'돌과 나무 위치',rect:{x:.2,y:3,width:2,height:1}});
  map.structures.push({id:'outside-link',kind:'bridge',start:[14,10],end:[17,10],width:.8});
  const row=(id,x,y,options)=>({id,x,y,surfaceId:'ground',...options});
  map.entities.push(row('exterior-pine',2,5,{kind:'doodad',asset:'pine_a'}),
    row('decorative-hut',2.1,9,{kind:'doodad',asset:'hut'}),
    row('exterior-stone',13.24,5,{kind:'doodad',asset:'rock_small'}),
    row('hunter-edge',4.1,8,{kind:'unit',asset:'seolo',radius:.2}),
    row('crow-outside',3,3.5,{kind:'unit',asset:'crow',airborne:true,z:2,radius:.26}),
    row('active-hut-outside',15,4,{kind:'doodad',asset:'hut',editorBuilding:true}));
  const draft=buildCtePacket(map,catalog,{draft:true});
  assert.deepEqual(draft.placements.map(x=>x.id),['exterior-pine','decorative-hut','exterior-stone']);
  assert.deepEqual(draft.diagnostics.map(x=>x.id),['hunter-edge','crow-outside','active-hut-outside']);
  assert.ok(draft.diagnostics.every(x=>/outside play bounds/.test(x.message)));
  assert.deepEqual(draft.cte.links.map(x=>x.id),['outside-link']);
  const movement=draft.editorMovement,point=movement.surfaceAt(12.65,5);
  assert.equal(movement.withinPlay(point,.25),true);
  assert.match(movement.standIssue(point,.25),/exterior-stone/);
});

test('walking, body flight and new summons stop at Play Bounds while shots hit physical exterior terrain',async()=>{
  const map=createMap({width:18,height:14,cellMeters:1,playBounds:[4,3,13,11]});
  map.entities.push({id:'outer-rock',x:15,y:7,surfaceId:'ground',kind:'doodad',asset:'rock_small'});
  const packet=buildCtePacket(map,catalog),runtime=cteRuntimeMap(packet);
  const world=createWorldCombat(runtime,packet),space=terrainSpace(runtime,world);
  const movement=world.movement;
  const ground=movement.surfaceAt(14,7);
  assert.equal(ground.kind,'ground');
  assert.equal(movement.canStand(ground),false);
  const walk=movement.walk(movement.surfaceAt(12,7),ground,.25);
  assert.equal(walk.complete,false);
  assert.ok(Math.abs(walk.point.x-12.75)<1e-4);
  const a=world.toLegacy({x:12,y:7}),b=world.toLegacy({x:14,y:7});
  assert.ok(space.boundary(a,b,0));
  assert.equal(space.boundary(a,b,0,true),null);
  class Base {
    constructor(){this.b={units:[],projectiles:[],zones:[]};}
    createZone(p,kind){this.b.zones.push({kind,at:p.xyz});}
  }
  const engine=new (withWorldCombat(Base,{},space,world))();
  assert.equal(engine.simulationStep,1/30);
  const cast=(x,z)=>({xyz:{x,y:7,z}});
  // Legacy r no longer defines the HPX hull. Compare the fallback and
  // all four playable bodies with their published metre-scale envelopes.
  const models=JSON.parse(await readFile(new URL('../assets/characters3d/manifest.json',import.meta.url)));
  for(const kind of ['possessed','seolo','damheo','hwigyeom','sodan']){
    const actor=kind==='possessed'?{r:.25*world.scale}:{partyKind:kind};
    const body=engine.bodyFlightCollision(actor,cast(12,1.4),cast(14,1.4));
    assert.equal(body.worldSurface.kind,'boundary',kind);
    assert.equal(body.xyz.x,13-models[kind].geometry.envelope[2],kind);
  }
  assert.equal(engine.summonGround(cast(14,1.4),.25*world.scale,true),null);
  assert.equal(engine.summonGround(cast(14,.1),.25*world.scale,false),null);
  assert.ok(engine.summonGround(cast(12,1.4),.25*world.scale,true));
  engine.createZone(cast(14,.1),'frost');
  engine.createZone(cast(12,.1),'frost');
  assert.deepEqual(engine.b.zones,[{kind:'frost',at:cast(12,.1).xyz}]);
  assert.equal(engine.spatialFrostAnchor(cast(14,.1)),undefined);
  assert.ok(engine.spatialFrostAnchor(cast(12,.1)));
  const shot=engine.collision(cast(12,.45),cast(16,.45),.03*world.scale,'archer',[],false,[],true,true);
  assert.equal(shot.worldSurface.id,'outer-rock');
  assert.ok(shot.xyz.x>13);
});
