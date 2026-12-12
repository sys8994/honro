import test from 'node:test';
import assert from 'node:assert/strict';
import {createMap} from '../editor/terrain-edit.mjs';
import {makeTerrainBody} from '../src/cte/terrain-sculpt.mjs';
import {buildCtePacket} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';

// WORLDCRAFT embedded rock: a closed body may pierce the heightmap. A slope
// that runs into a flat rock deck must be walkable across the intersection
// curve, ground buried in rock is never a floor, and the ground under the deck
// stays a separate lower layer.
function lab({path}={}){
  const W=40,H=30,map=createMap({id:'cte-embed-lab',title:'embed',width:W,height:H,cellMeters:1,initialHeight:0,material:'rock'});
  for(let y=0;y<=H;y++)for(let x=0;x<=W;x++)map.terrain.heights[y*(W+1)+x]=Math.max(0,8-.4*x);
  if(path)for(const [x,y] of path)map.terrain.materials[y*W+x]='path';
  const deck=makeTerrainBody('deck',[20,15,3.5],[12,1.5,.5]);
  const spire=makeTerrainBody('spire',[30,24,5],[3,3,8],{shape:'ellipsoid',step:.5});
  map.terrainBodies=[{...deck,embed:true},{...spire,embed:true}];
  return map;
}

test('embedded bodies compile, bury ground and keep separate layers',()=>{
  const packet=buildCtePacket(lab());
  assert.deepEqual(packet.cte.embeddedBodyIds,['deck','spire']);
  const collision=buildWorldCollision(packet),movement=createCteMovement(packet,collision);
  // Inside the deck footprint where the ground lies between the deck's faces.
  const mid=collision.supportSpans(11.5,15,f=>f.kind==='terrainBody'||f.kind==='ground');
  assert.deepEqual(mid.map(s=>s.surfaceId),['deck']);
  // Farther out the ground is below the deck: two layers.
  const two=collision.supportSpans(25,15,f=>f.kind==='terrainBody'||f.kind==='ground');
  assert.deepEqual(two.map(s=>s.surfaceId),['ground','deck']);
  assert.ok(two[1].z-two[0].z>2.5);
  // Spire base buries the ground column.
  const spire=collision.supportSpans(30,24,f=>f.kind==='terrainBody'||f.kind==='ground');
  assert.deepEqual(spire.map(s=>s.surfaceId),['spire']);
  // Walk from the slope onto the deck across the intersection curve, and back.
  const slope=movement.surfaceAt(6,15,Infinity,'ground'),top=movement.surfaceAt(20,15,Infinity,'deck');
  assert.ok(slope&&top&&Math.abs(top.z-4)<.05,JSON.stringify({slope,top}));
  const r=.2,opt={bodyHeight:1.75,bodyRadius:r};
  assert.ok(movement.walk(slope,top,r,opt).complete,'slope to deck');
  assert.ok(movement.walk(top,slope,r,opt).complete,'deck to slope');
  // The lower layer under the deck is reachable only from the lower ground.
  const under=movement.surfaceAt(24,15,top.z-.5,'ground'),low=movement.surfaceAt(24,20,Infinity,'ground');
  assert.ok(under&&low&&under.z<1.2);
  assert.ok(movement.walk(low,under,r,opt).complete,'under the deck');
  assert.ok(!movement.walk(top,under,r,opt).complete,'no drop through the deck');
});

test('embedded bodies refuse protected ground without headroom and buried placements',()=>{
  assert.doesNotThrow(()=>buildCtePacket(lab({path:[[25,15]]})));
  assert.throws(()=>buildCtePacket(lab({path:[[11,15]]})),/clear protected ground/);
  const buried=lab();
  buried.entities.push({id:'stuck',kind:'unit',asset:'seolo',team:'player',x:30,y:24,surfaceId:'ground',radius:.19});
  assert.throws(()=>buildCtePacket(buried),/invalid support/);
  const ontop=lab();
  ontop.entities.push({id:'perch',kind:'unit',asset:'seolo',team:'player',x:30,y:24,surfaceId:'spire',radius:.19});
  const packet=buildCtePacket(ontop),unit=packet.placements.find(p=>p.id==='perch');
  assert.ok(unit.z>10,JSON.stringify(unit));
});
