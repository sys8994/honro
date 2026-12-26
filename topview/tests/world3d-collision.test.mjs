import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {projectGroundPath} from '../src/world3d-projectiles.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';

const point = (x,y,z) => ({x,y,z});
const close = (a,b,tolerance=1.e-5) => assert.ok(Math.abs(a-b)<tolerance,`${a} differs from ${b}`);
const read = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`,import.meta.url)));
const packet = read('yeonmok-world3d-hybrid'), map = read('yeonmok');
const world = buildWorldCollision(packet);
const wall = (x,id) => ({kind:'wall',id,landable:false,points:[x,-1,-1,x,1,-1,x,1,1,x,-1,-1,x,1,1,x,-1,1]});

test('continuous sweep selects the first incoming face and returns both points in metre XYZ',()=>{
  const field=buildWorldCollision({bounds:[0,-2,120,2],collision:{version:1,surfaces:[wall(10,'later'),wall(5,'first')]}});
  const p=point(0,0,0), end=point(120,0,0);
  const hit=field.sweep(p,end,.15);
  assert.equal(hit.id,'first');
  close(hit.t,4.85/120); close(hit.x,4.85); close(hit.point.x,5);
  close(hit.normal.x,-1); close(hit.normal.y,0); close(hit.normal.z,0);
  assert.equal(field.sweep(p,end,.15,triangle=>triangle.id!=='first').id,'later');
  assert.equal(field.sweep(hit,p,.15),undefined);
  const reverse=field.sweep(end,p,.15);
  assert.equal(reverse.id,'later'); close(reverse.normal.x,1);
});

test('finite swept radius reaches a grazing edge and vertex without thickening a missing face',()=>{
  const field=buildWorldCollision({bounds:[0,-2,10,2],collision:{version:1,surfaces:[wall(5,'wall')]}});
  const edge=field.sweep(point(0,1.04,0),point(10,1.04,0),.1);
  assert.ok(edge);
  close(edge.x,5-Math.sqrt(.1**2-.04**2));
  close(edge.point.y,1); close(edge.normal.y,.4);
  const vertex=field.sweep(point(0,1.04,1.04),point(10,1.04,1.04),.1);
  assert.ok(vertex); close(vertex.x,5-Math.sqrt(.1**2-2*.04**2));
  close(vertex.point.y,1); close(vertex.point.z,1);
  assert.equal(field.sweep(point(0,1.12,0),point(10,1.12,0),.1),undefined);
});
test('long diagonal occlusion includes grazing edges with the same radius as contact',()=>{
  const shifted=(x,y,id)=>{
    const face=wall(x,id);
    return {...face,points:face.points.map((n,i)=>i%3===1?n+y:n)};
  };
  const field=buildWorldCollision({bounds:[0,0,24,24],collision:{version:1,surfaces:[
    shifted(0,24,'off-path-left'),shifted(12,13.1,'edge'),shifted(24,0,'off-path-right'),
  ]}});
  const a=point(0,0,0),b=point(24,24,0);
  for(const [first,last] of [[a,b],[b,a]]){
    assert.equal(field.occluded(first,last),false);
    assert.equal(field.occluded(first,last,.15),true);
    assert.equal(field.sweep(first,last,.15).id,'edge');
    assert.equal(field.occluded(first,last,.15,t=>t.id!=='edge'),false);
  }
});

function deckSample(deck,t,side=0) {
  const [[a,b],[c,d]]=deck.sides;
  const at=(axis,s)=>axis[0]+(axis[1]-axis[0])*s;
  const [x,y]=[0,1].map(i=>at([at([a[i],b[i]],.5+side/2),at([c[i],d[i]],.5+side/2)],t));
  return [x*packet.metersPerCell/map.tileWidth,y*packet.metersPerCell/map.tileHeight];
}

test('both Yeonmok crossings keep separate deck support, rails, piers, and creek clearance',()=>{
  assert.equal(packet.bridges.length,2);
  for(const [index,deck] of packet.bridges.entries()){
    const [x,y]=deckSample(deck,.36);
    const deckTop=world.support(x,y), water=world.support(x,y,-.26);
    assert.equal(deckTop.kind,'deck'); assert.equal(deckTop.id,deck.id); assert.ok(deckTop.landable);
    close(deckTop.z,.025);
    assert.equal(water.kind,'water'); assert.equal(water.landable,false); close(water.z,-.34);
    const deckHit=world.sweep(point(x,y,2),point(x,y,-1),.02);
    assert.equal(deckHit.kind,'deck'); close(deckHit.z,.045); close(deckHit.point.z,.025);
    assert.ok(deckHit.landable);
    const fromBelow=world.sweep(point(x,y,-.305),point(x,y,.12),.015);
    assert.equal(fromBelow.kind,'deck'); close(fromBelow.normal.z,-1);
    assert.equal(fromBelow.landable,false);
    assert.equal(world.sweep(point(x-.08,y,-.3),point(x+.08,y,-.3),.015),undefined);
    const [rx,ry]=deckSample(deck,.36,-1.5);
    const railZ=index===0 ? .65 : .375;
    const rail=world.sweep(point(rx,ry,railZ),point(x,y,railZ),.03,triangle=>triangle.id===deck.id);
    assert.equal(rail.kind,'rail'); assert.equal(rail.landable,false);
    const [px,py]=deckSample(deck,.5);
    assert.equal(world.sweep(point(px-.62,py,-.25),point(px+.62,py,-.25),.01,triangle=>triangle.kind==='pier').kind,'pier');
  }
});

test('the aim projection separates cliffs and the water beneath both bridge decks',()=>{
  const step=projectGroundPath([point(4.6,13,2),point(4.6,6,2)],world.support);
  assert.ok(step.some(([a])=>a.z<.1)&&step.some(([a])=>a.z>1.5));
  assert.ok(step.every(([a,b])=>Math.abs(a.z-b.z)<.13));
  const stairs=packet.connectors.find(q=>q.kind==='stairs');
  const risers=projectGroundPath([point(...deckSample(stairs,.02),2),point(...deckSample(stairs,.98),2)],world.support);
  assert.ok(risers.length>0&&new Set(risers.map(([a])=>a.z.toFixed(2))).size>5);
  assert.ok(risers.every(([a,b])=>Math.abs(a.z-b.z)<.13));
  for(const deck of packet.bridges){
    const a=deckSample(deck,.33),b=deckSample(deck,.39);
    const upper=projectGroundPath([point(...a,.75),point(...b,.75)],world.support);
    const lower=projectGroundPath([point(...a,-.05),point(...b,-.05)],world.support);
    assert.ok(upper.length&&upper.every(segment=>segment.every(p=>Math.abs(p.z-.085)<1e-5)));
    assert.ok(lower.length&&lower.every(segment=>segment.every(p=>Math.abs(p.z+.28)<1e-5)));
  }
});

test('authored tiers and cliff faces use different heights, with clearance above the crest',()=>{
  const lower=world.support(4.6,13), higher=world.support(4.6,6);
  assert.equal(lower.kind,'ground'); close(lower.z,.04375);
  assert.equal(higher.kind,'ground'); close(higher.z,1.6125);
  const cliff=world.sweep(point(4.6,13,.65),point(4.6,6,.65),.03);
  assert.equal(cliff.kind,'cliff'); assert.ok(cliff.normal.y>0);
  assert.equal(world.sweep(point(4.6,13,1.90),point(4.6,6,1.90),.03),undefined);
  const landing=world.sweep(point(4.6,6,2.5),point(4.6,6,-.5),.03);
  assert.equal(landing.kind,'ground');
  close(landing.point.z,world.support(landing.point.x,landing.point.y).z);
});

test('authored rocks and tree trunks shield low shots while canopy and foliage are explicitly visual',()=>{
  const rock=map.objects.find(o=>o.id==='산길 전석');
  const x=rock.x*packet.metersPerCell, y=rock.y*packet.metersPerCell;
  const cross=(z,accept)=>world.sweep(point(x-2,y,z),point(x+2,y,z),.04,accept);
  assert.equal(cross(.44,triangle=>triangle.id===rock.id).kind,'rock');
  assert.equal(cross(2,triangle=>triangle.id===rock.id),undefined);
  const tree=map.objects.find(o=>o.id==='wood-1-0');
  const tx=tree.x*packet.metersPerCell, ty=tree.y*packet.metersPerCell;
  assert.equal(world.sweep(point(tx-1,ty,.7),point(tx+1,ty,.7),.04,triangle=>triangle.id===tree.id).kind,'trunk');
  assert.ok(packet.collision.nonColliding.some(entry=>entry.id===tree.id&&entry.part==='canopy'));
  for(const shrub of map.objects.filter(o=>o.asset==='shrub')){
    assert.ok(packet.collision.nonColliding.some(entry=>entry.id===shrub.id&&entry.part==='all'));
    assert.ok(!packet.collision.surfaces.some(shape=>shape.id===shrub.id));
  }
  assert.ok(world.stats.triangles < Object.values(packet.surfaces).reduce((n,points)=>n+points.length/9,0)/2);
  assert.throws(()=>buildWorldCollision({...packet,collision:undefined}),/missing the baked M2/);
});

test('sculpted bedrock identifies exact coplanar edges even when nearby vertices share a lookup bucket',()=>{
  const edges=gap=>{
    const points=[0,0,0,1,0,0,0,1,0, 1,0,gap,1,1,gap,0,1,gap];
    const c=buildWorldCollision({cte:{terrainBodyIds:['bed']},collision:{version:1,surfaces:[
      {kind:'terrainBody',id:'bed',surfaceId:'bed',landable:true,points}]}});
    return [...c.faces(0,0,1,1)].map(face=>face.planarEdges??0).sort();
  };
  assert.deepEqual(edges(0),[2,4]);
  assert.deepEqual(edges(1e-7),[0,0]);
});

test('campaign cells share one exact face and preserve sweep order across lazy expansion',()=>{
  const surface={kind:'ground',id:'floor',level:1,surfaceId:'s',material:'rock',landable:true,
    points:[0,0,.123456789012,2,0,.123456789012,0,2,.123456789012,
      0,2,.123456789012,2,0,.123456789012,2,2,.123456789012],triangleIds:['x','y']};
  const data={cte:{terrainBodyIds:['body']},collision:{version:1,surfaces:[surface,wall(3,'rail')]}};
  const eager=buildWorldCollision(data),lazy=buildWorldCollision({...data,campaign:{manifest:{}}});
  assert.equal(lazy.stats.expanded,0);
  for(const x of [-1,0,.1,1,1.999999999,2,2+1e-9,2+1e-7]){
    assert.deepEqual(lazy.sampleSupport(x,1),eager.support(x,1));
  }
  assert.equal(lazy.stats.expanded,0);
  const face=lazy.faces(.1,.1,.2,.2)[0];
  assert.equal(lazy.stats.expanded,2);
  assert.equal(lazy.faces(1,1,1,1)[0],face);
  assert.equal(face.planarEdges,2);
  for(const x of [.1,1,1.999999999]){
    assert.deepEqual(lazy.support(x,1),eager.support(x,1));
    assert.deepEqual(lazy.supportSpans(x,1),eager.supportSpans(x,1));
    const a=point(x,1,2),b=point(x,1,-1);
    assert.deepEqual(lazy.sweep(a,b,.13),eager.sweep(a,b,.13));
  }
  assert.deepEqual([...lazy.faces(-1,-1,4,4)],[...eager.faces(-1,-1,4,4)]);
});

test('Act 1 cliff, water and return paths match eager packets in either traversal order',()=>{
  const packet=JSON.parse(gunzipSync(readFileSync(new URL('../data/cte-act1-05-world3d.json.gz',import.meta.url))));
  const eager=buildWorldCollision({...packet,campaign:undefined}),lazy=buildWorldCollision(packet);
  assert.equal(lazy.stats.expanded,0);
  const [x,y,X,Y]=packet.cameraBounds;
  let seed=404;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
  const sample=()=>point(x+random()*(X-x),y+random()*(Y-y),random()*18-3);
  const paths=Array.from({length:80},(_,i)=>{
    const a=sample(),b=i%10?point(a.x+2,a.y-2,-3):sample();
    return [a,b,i%3?.18:0];
  });
  const probe=(c,[a,b,r])=>[c.support(a.x,a.y),c.supportSpans(a.x,a.y),c.solidAt(a),
    c.sweep(a,b,r),c.occluded(a,b),c.freeSegments(a,b)];
  const results=paths.map(path=>probe(eager,path));
  paths.forEach(([a],i)=>assert.deepEqual(lazy.sampleSupport(a.x,a.y),results[i][0]));
  assert.equal(lazy.stats.expanded,0);
  paths.forEach((path,i)=>assert.deepEqual(probe(lazy,path),results[i]));
  paths.forEach(([a],i)=>assert.deepEqual(lazy.sampleSupport(a.x,a.y),results[i][0]));
  const expanded=lazy.stats.expanded;
  assert.ok(expanded>0&&expanded<lazy.stats.triangles);
  for(let i=paths.length-1;i>=0;i--)assert.deepEqual(probe(lazy,paths[i]),results[i]);
  assert.equal(lazy.stats.expanded,expanded);
});

test('diagonal free segments include cell corners without expanding remote obstacles',()=>{
  const packet={bounds:[0,0,32,32],cte:{},campaign:{manifest:{}},collision:{version:1,surfaces:[
    ...[8,12,16,24].map(x=>({...wall(x,'wall-'+x),points:wall(x).points.map((v,i)=>i%3===1?v+x:v)})),
    ...[16,24,28].map(x=>wall(x,'remote-'+x))
  ]}};
  const c=buildWorldCollision(packet),a=point(1,1,0),b=point(31,31,0);
  const segments=c.freeSegments(a,b);
  assert.deepEqual(segments.map(([from])=>Math.round(from.x)),[1,8,12,16,24]);
  assert.equal(c.freeSegments(b,a).length,5);
  assert.ok(c.stats.expanded<c.stats.triangles);
});

test('whoever stands exactly under the outline of a crown is not inside it',()=>{
  // Two caps meet in the edge y=0: one looks up, the other down, both end at the same height there.
  const roof={kind:'prop',id:'crown',surfaceId:'crown',landable:false,points:[
    -1,0,3, 1,0,3, 0,1,4,
    1,0,3, -1,0,3, 0,1,2.5]};
  const field=buildWorldCollision({bounds:[-4,-4,4,4],collision:{version:1,surfaces:[roof]}});
  assert.equal(field.solidAt(point(0,0,1)),false,'under the edge');
  assert.equal(field.solidAt(point(0,.4,1)),false,'under the crown');
  assert.equal(field.solidAt(point(0,.4,3)),true,'within it');
});
