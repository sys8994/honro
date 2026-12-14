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
function fixture(lazy=false){
  const packet={bounds:[0,0,10,10],collision:{version:1,surfaces:[
    ...box('stack',[2,2,0],[8,8,1]),...box('stack',[2,2,4],[8,8,5])
  ]},cte:{grid:{width:10,height:10,cellMeters:1,origin:[0,0]},terrainSurfaceId:'ground',
    terrainBodyIds:['stack'],voidMask:Array(100).fill(true),links:[],cliffs:[],placements:[]}};
  if(lazy)packet.campaign={manifest:{}};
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

test('X3 production compiler: X2 tunnel support, island over void and source round-trip',async()=>{
  const {createCteX2Lab}=await import('../editor/terrain-sculpt-lab.mjs');
  const {buildCtePacket,serializeCteMap,loadCteMap}=await import('../src/cte/map.mjs');
  const map=createCteX2Lab();
  map.entities.push({id:'x3-island-probe',kind:'unit',asset:'seolo',team:'player',x:18,y:7,surfaceId:'island',ceiling:8,radius:.15});
  const packet=buildCtePacket(map),c=buildWorldCollision(packet),m=createCteMovement(packet,c);
  assert.deepEqual(buildCtePacket(loadCteMap(serializeCteMap(map))),packet);
  const spans=c.supportSpans(7,7,f=>f.kind==='terrainBody'&&f.surfaceId==='tunnel');
  assert.equal(spans.length,2);
  assert.ok(spans[0].clearance>1.75);
  const a=m.surfaceAt(5,7,2.1,'tunnel'),b=m.surfaceAt(9,7,2.1,'tunnel');
  const island=m.surfaceAt(18,7,8,'island'),roof=m.surfaceAt(5,7,Infinity,'tunnel');
  const opts={bodyHeight:1.75,bodyRadius:.2};
  assert.ok(a&&b&&island&&roof);
  assert.ok(m.canStand(island,.15,undefined,false,undefined,false,opts));
  assert.ok(m.walk(a,b,.15,opts).complete);
  assert.equal(m.walk(a,roof,.15,opts).complete,false);
  assert.ok(packet.placements.some(p=>p.id==='x3-island-probe'&&Math.abs(p.z-island.z)<1e-7));
  console.log('X3 X2-packet span/geometry',JSON.stringify({triangles:c.stats.triangles,spans,island}));
});

test('X3 support continuation crosses actual seams but not a tiny empty gap',()=>{
  function make(gap){
    const packet={bounds:[0,0,10,10],collision:{version:1,surfaces:[
      ...box('left',[1,2,0],[5,8,1]),...box('right',[5+gap,2,0],[9,8,1])
    ]},cte:{grid:{width:10,height:10,cellMeters:1,origin:[0,0]},terrainSurfaceId:'ground',
      terrainBodyIds:['left','right'],voidMask:Array(100).fill(true),links:[],cliffs:[],placements:[]}};
    const c=buildWorldCollision(packet);return {c,m:createCteMovement(packet,c)};
  }
  const joined=make(0),a=joined.m.surfaceAt(4.9,5,2,'left');
  assert.equal(joined.m.supportNear(a,5.1,5)?.surfaceId,'right');
  const gap=make(.01),b=gap.m.surfaceAt(4.9,5,2,'left');
  assert.equal(gap.m.supportNear(b,5.1,5),undefined);
  assert.equal(gap.m.walk(b,gap.m.surfaceAt(5.1,5,2,'right'),0).complete,false);
  const {movement:m}=fixture();
  assert.equal(m.walk(m.surfaceAt(5,5,2,'stack'),{x:5,y:5,z:5},.1).complete,false);
});

test('lazy layer selection preserves coplanar edges and vertical hit identity',()=>{
  const {collision:eager}=fixture(),{collision:lazy}=fixture(true);
  for(const x of [2,5,8,5]){
    const p={x,y:x,z:2},q={...p,z:6};
    for(const c of [lazy,eager])assert.equal(c.support(x,x,2).z,1);
    assert.deepEqual(lazy.supportSpans(x,x),eager.supportSpans(x,x));
    assert.deepEqual(lazy.sweep(p,q),eager.sweep(p,q));
    assert.deepEqual(lazy.freeSegments(q,p),eager.freeSegments(q,p));
  }
});
