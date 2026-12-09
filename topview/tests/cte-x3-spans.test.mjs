import test from 'node:test';
import assert from 'node:assert/strict';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';

// Two disconnected solid shelves with the same body ID. Exact outward
// triangles, no heightmap floor. The production CTE compiler is not used
// for this focused collision/movement contract fixture.
function box(id,lo,hi){
  const [x,y,z]=lo,[X,Y,Z]=hi;
  const v=[[x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]];
  return [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]].map((q,i)=>({
    kind:'terrainBody',id,surfaceId:id,landable:i===1,material:'rock',
    points:[q[0],q[1],q[2],q[0],q[2],q[3]].flatMap(k=>v[k])
  }));
}
function fixture(){
  const packet={bounds:[0,0,10,10],collision:{version:1,surfaces:[
    ...box('stack',[2,2,0],[8,8,1]),...box('stack',[2,2,4],[8,8,5])
  ]},cte:{grid:{width:10,height:10,cellMeters:1,origin:[0,0]},terrainSurfaceId:'ground',
    terrainBodyIds:['stack'],voidMask:Array(100).fill(true),links:[],cliffs:[],placements:[]}};
  const collision=buildWorldCollision(packet),movement=createCteMovement(packet,collision);
  return {collision,movement};
}
test('X3 column enumerates two actual free-space floors of the same ID',()=>{
  const {collision:c}=fixture(),spans=c.supportSpans(5,5);
  assert.deepEqual(spans.map(s=>s.z),[1,5]);
  assert.notEqual(spans[0].spanId,spans[1].spanId);
  assert.equal(spans[0].ceilingZ,4);
  assert.equal(spans[0].clearance,3);
  assert.equal(spans[1].ceilingZ,Infinity);
  assert.equal(c.support(5,5,2).z,1);
  assert.equal(c.support(5,5).z,5);
  assert.equal(c.solidAt({x:5,y:5,z:2}),false);
  assert.equal(c.solidAt({x:5,y:5,z:4.5}),true);
  assert.equal(c.sweep({x:5,y:5,z:2},{x:5,y:5,z:6}).point.z,4);
  assert.deepEqual(c.supportSpans(1,1),[]);
});
test('X3 movement uses real body footprint rather than underlying void and cannot snap to another layer',()=>{
  const {movement:m}=fixture(),at=(x,y,z)=>m.surfaceAt(x,y,z,'stack');
  const a=at(4,4,2),b=at(4,4,6),c=at(6,4,2),d=at(6,4,6);
  const opts={bodyHeight:1.75,bodyRadius:.2};
  assert.ok(m.canStand(a,.2,undefined,false,undefined,false,opts));
  assert.ok(m.canStand(b,.2,undefined,false,undefined,false,opts));
  assert.equal(m.canStand(at(2.05,4,2),.2,undefined,false,undefined,false,opts),false);
  assert.ok(m.walk(a,c,.2,opts).complete);
  assert.ok(m.walk(b,d,.2,opts).complete);
  assert.equal(m.walk(a,b,.2,opts).complete,false);
  assert.equal(m.walk(a,d,.2,opts).complete,false);
  assert.equal(m.walk(b,c,.2,opts).complete,false);
  assert.equal(m.route(a,b,.2,{...opts,maxVisited:8}).points.length,0);
  assert.equal(m.route(a,d,.2,{...opts,maxVisited:8}).points.length,0);
  assert.ok(m.route(a,c,.2,opts).points.length);
});
