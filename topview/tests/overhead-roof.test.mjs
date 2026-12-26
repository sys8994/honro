import test from 'node:test';
import assert from 'node:assert/strict';
import {createMap} from '../editor/terrain-edit.mjs';
import {makeTerrainBody} from '../src/cte/terrain-sculpt.mjs';
import {buildCtePacket,loadCteMap,serializeCteMap} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {openSky,sightHidden,tacticalArmReach} from '../src/world3d-camera-cutaway.mjs';

// A hall of 48 x 40 m under 18 m of air, with a skylight cut through its roof.
function hall(overhead=true){
  const map=createMap({id:'overhead-roof',title:'천장',width:60,height:52,cellMeters:1,initialHeight:0,material:'rock'});
  const roof=makeTerrainBody('roof',[30,26,22],[25,21,4],{shape:'box',step:1.4,margin:3});
  roof.embed=true;if(overhead)roof.overhead=true;
  roof.ops.push({tool:'push',shape:'circle',center:[40,26,18],direction:[0,0,1],normal:[0,0,-1],radius:4,depth:11,softness:.15,randomness:.1,seed:3,variationMeters:2,allowThrough:true});
  map.terrainBodies=[roof];
  map.entities.push({id:'u1',kind:'unit',asset:'seolo',team:'player',x:14,y:26,surfaceId:'ground',radius:.19});
  return map;
}
const packet=buildCtePacket(hall()),collision=buildWorldCollision(packet),movement=createCteMovement(packet,collision);

test('nothing stands on a cave roof, and the floor below it is found without a ceiling or a layer name',()=>{
  assert.deepEqual(packet.cte.overheadBodyIds,['roof']);
  const floor=collision.support(14,26,Infinity,f=>f.landable);
  assert.equal(floor.surfaceId,'ground');assert.equal(floor.z,0);
  assert.equal(packet.placements[0].surfaceId,'ground');assert.equal(packet.placements[0].z,0);
  const spans=collision.supportSpans(14,26);
  assert.deepEqual(spans.map(s=>s.surfaceId),['ground']);
  assert.ok(spans[0].clearance>16&&spans[0].clearance<20);
  const opt={bodyHeight:1.75,bodyRadius:.2},a=movement.surfaceAt(14,26),b=movement.surfaceAt(24,20);
  assert.equal(movement.standIssue(a,.2,undefined,false,undefined,false,opt),undefined);
  assert.ok(movement.route(a,b,.2,opt).points.length);
  assert.equal(movement.surfaceAt(14,26,Infinity,'roof'),undefined);
});

test('the roof still stops shots and bodies from both sides, and is drawn',()=>{
  const up=collision.sweep({x:14,y:26,z:2},{x:14,y:26,z:40}),down=collision.sweep({x:14,y:26,z:40},{x:14,y:26,z:2},.2);
  assert.equal(up.id,'roof');assert.ok(up.normal.z<0);
  assert.equal(down.id,'roof');assert.equal(!!down.landable,false);
  assert.equal(collision.solidAt({x:14,y:26,z:22}),true);
  assert.ok(packet.surfaces.bodyRock.length>9000);
  // Light and arrows pass the skylight.
  assert.ok(!collision.sweep({x:40,y:26,z:2},{x:40,y:26,z:60}));
});

test('the flag survives the map file and is refused on anything but embedded rock',()=>{
  const again=loadCteMap(serializeCteMap(hall()));
  assert.equal(again.terrainBodies[0].overhead,true);
  const wrong=hall();wrong.terrainBodies[0]=Object.assign(makeTerrainBody('roof',[30,26,22],[4,4,3],{step:.5}),{overhead:true});
  assert.throws(()=>buildCtePacket(wrong),/overhead must be true/);
  const plain=buildCtePacket(hall(false));
  assert.equal(plain.cte.overheadBodyIds,undefined);
  assert.equal(buildWorldCollision(plain).support(14,26,Infinity,f=>f.landable).surfaceId,'roof');
});

test('a cave roof never shortens the tactical arm: the sight window opens it instead',()=>{
  const rad=Math.PI/180;
  for(const [x,y] of [[14,26],[50,40]])for(const pitch of [42,60,80])for(const d of [16,34,60]){
    const start={x,y,z:.35},end={x,y:y+Math.cos(pitch*rad)*d,z:.35+Math.sin(pitch*rad)*d};
    assert.equal(tacticalArmReach(collision,start,end),1);
  }
  const body={x:14,y:26,z:1};
  assert.equal(sightHidden(collision,{x:14,y:31,z:8},[body]),false,'an eye below the ceiling needs no window');
  assert.equal(sightHidden(collision,{x:14,y:44,z:40},[body]),true,'from above the roof it does');
  assert.equal(sightHidden(collision,{x:14,y:30,z:22},[body]),true,'and from inside the rock');
  assert.equal(sightHidden(collision,{x:40,y:27,z:60},[{x:40,y:26,z:1}]),false,'through the skylight the floor is in plain view');
  // Eighteen metres up is still a roof here; the usual 8 m test would call it sky.
  assert.equal(openSky(collision,{x:14,y:26,z:.35}),true);
  assert.equal(openSky(collision,{x:14,y:26,z:.35},400),false);
});
