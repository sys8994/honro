import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,previewCteFlood} from '../src/cte/map.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';

function fill(source,x,y,level) {
  const {seed,cells,halves}=previewCteFlood(source,{x,y},level);
  source.water.push({id:'pool',seed,cells,halves,level,flow:[0,0]});
  return source;
}

function movementFor(source) {
  const packet=buildCtePacket(source);
  return createCteMovement(packet,buildWorldCollision(packet));
}

test('Legacy water stays blocked, while a 0.50m footprint is a usable submerged ground support',()=>{
  for(const depth of [.49,.50,.51]){
    const map=fill(createMap({width:4,height:4,cellMeters:1,initialHeight:-depth}),1.4,1.6,0);
    const movement=movementFor(map),start=movement.surfaceAt(1.4,1.6),goal=movement.surfaceAt(2.4,1.6);
    assert.equal(movement.waterDepth(start),depth);
    assert.equal(start.kind,'ground');
    assert.equal(start.z,-depth);
    assert.equal(movement.canStand(start,.25),depth<=.5);
    assert.equal(movement.walk(start,goal,.25).complete,depth<=.5);
    assert.equal(movement.walk(start,goal,.25).cost,depth<=.5?1:0);
    if(depth===.49){
      delete map.waterPolicy;
      delete map.water[0].seed;
      delete map.water[0].halves;
      const legacy=movementFor(map);
      assert.equal(legacy.waterDepthLimit,undefined);
      assert.match(legacy.standIssue(legacy.surfaceAt(1.4,1.6),.25),/touches water/);
    }
  }
});

test('A thin deep strip blocks a grazing footprint and cannot be skipped in a walk or route',()=>{
  const width=12,map=createMap({width,height:8,cellMeters:.4,initialHeight:-.45});
  for(let y=0;y<=8;y++)map.terrain.heights[y*(width+1)+7]=-.503;
  fill(map,1,1,0);
  const movement=movementFor(map),at=(x,y=1.4)=>movement.surfaceAt(x,y);
  const near=at(2.74);
  assert.ok(movement.waterDepth(near)<.5);
  assert.equal(movement.standIssue(near,0),undefined);
  assert.match(movement.standIssue(near,.06),/footprint touches deep water pool/);
  const from=at(2.1),to=at(3.52);
  for(const radius of [0,.12]){
    assert.equal(movement.canStand(from,radius),true);
    assert.equal(movement.canStand(to,radius),true);
    const walk=movement.walk(from,to,radius);
    assert.ok(!walk.complete&&walk.point.x<2.8);
    assert.deepEqual(movement.route(from,to,radius),{points:[],cost:Infinity});
  }
});

test('A dry deck remains walkable above a flooded non-walkable channel',()=>{
  const width=9,map=createMap({width,height:6,cellMeters:1,initialHeight:1});
  for(let y=0;y<=6;y++)for(let x=3;x<=6;x++)map.terrain.heights[y*(width+1)+x]=-1;
  fill(map,4.5,3,0);
  map.structures.push({id:'deck',kind:'bridge',start:[2,3],end:[7,3],width:1});
  const movement=movementFor(map);
  const upper=movement.surfaceAt(4.5,3),bottom=movement.surfaceAt(4.5,3,0);
  assert.equal(upper.surfaceId,'deck');
  assert.equal(movement.waterDepth(upper),0);
  assert.equal(movement.canStand(upper,.18),true);
  assert.equal(bottom.surfaceId,map.terrain.surfaceId);
  assert.equal(movement.waterDepth(bottom),1);
  assert.equal(movement.canStand(bottom,.18),false);
  assert.equal(movement.walk(movement.surfaceAt(1.6,3),movement.surfaceAt(7.4,3),.18).complete,true);
});
