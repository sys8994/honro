import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCtePacket,serializeCteMap,loadCteMap,cteRevisionPayload} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {createCteX3MixedLab,createCteX3CaveLab,createCteX3FloatingLab} from '../editor/terrain-x3-labs.mjs';
import {faceKey} from '../src/cte/terrain-sculpt.mjs';

const p=(x,y,z)=>({x,y,z}),key=p=>p.map(n=>Math.round(n*1e8)).join(',');
function faces(packet){
  return packet.collision.surfaces.filter(s=>s.kind==='terrainBody'||s.kind==='ground').flatMap(s=>{
    const rows=[];for(let i=0;i<s.points.length;i+=9)rows.push([s.points.slice(i,i+3),s.points.slice(i+3,i+6),s.points.slice(i+6,i+9)]);
    return rows;
  });
}
function assertSeam(packet){
  const edges=new Map(),[x0,y0,x1,y1]=packet.bounds;
  for(const f of faces(packet))for(let i=0;i<3;i++){
    const a=f[i],b=f[(i+1)%3],k=[key(a),key(b)].sort().join('|'),row=edges.get(k)??{a,b,n:0,balance:0};
    row.n++;row.balance+=key(a)<key(b)?1:-1;edges.set(k,row);
  }
  for(const {a,b,n,balance} of edges.values()){
    const outside=n===1&&((a[0]===b[0]&&(a[0]===x0||a[0]===x1))||(a[1]===b[1]&&(a[1]===y0||a[1]===y1)));
    assert.ok(outside||n===2&&balance===0,JSON.stringify({a,b,n,balance}));
  }
}
test('X3 mixed region uses one Boolean geometry and exact outer edge incidence',()=>{
  const source=createCteX3MixedLab(),packet=buildCtePacket(source),c=buildWorldCollision(packet),m=createCteMovement(packet,c);
  assertSeam(packet);
  assert.deepEqual(buildCtePacket(loadCteMap(serializeCteMap(source))),packet);
  assert.ok(c.support(5,6).z<-2);
  assert.equal(c.solidAt(p(5,6,-1)),false);
  assert.equal(c.solidAt(p(3,6,-1)),true);
  assert.ok(c.support(8,6).z>1);
  assert.equal(c.sweep(p(8,6,-.1),p(8,6,.5)),undefined,'no internal ground/body face');
  const render=packet.surfaces.bodyRock,renderKeys=[];
  for(let i=0;i<render.length;i+=9)renderKeys.push(faceKey([0,3,6].map(j=>[render[i+j],render[i+j+2],render[i+j+1]])));
  const bodyFaces=packet.collision.surfaces.filter(s=>s.kind==='terrainBody').flatMap(s=>{
    const rows=[];for(let i=0;i<s.points.length;i+=9)rows.push(faceKey([s.points.slice(i,i+3),s.points.slice(i+3,i+6),s.points.slice(i+6,i+9)]));return rows;
  });
  assert.deepEqual(renderKeys.sort(),bodyFaces.sort());
  const a=m.surfaceAt(1.5,3.5),b=m.surfaceAt(3.5,3.5),opts={bodyHeight:1.75,bodyRadius:.2};
  assert.ok(m.walk(a,b,.15,opts).complete);
  assert.ok(m.walk(b,a,.15,opts).complete);
  const next=structuredClone(source);next.terrain.volumeSculpt.ops[0].depth=2.6;
  assert.notDeepEqual(cteRevisionPayload(buildCtePacket(next)),cteRevisionPayload(packet));
  console.log('X3 mixed compile',JSON.stringify({triangles:c.stats.triangles,region:packet.cte.volumeRegion}));
});
test('X3 rejects unsupported combinations and unsafely small/boundary geometry',()=>{
  const make=()=>createCteX3MixedLab();
  for(const alter of [s=>s.terrain.volumeSculpt.ops[0].radius=.2,s=>s.terrain.volumeSculpt.ops[0].center=[2.1,6,0],
    s=>s.terrain.materials[3*12+3]='path',s=>s.terrainBodies[0].ops.push(s.terrain.volumeSculpt.ops[0]),
    s=>s.terrain.volumeSculpt.bodyIds=[],s=>s.terrain.voidMask[3*12+3]=true]){
    const s=make();alter(s);assert.throws(()=>buildCtePacket(s),/CTE-X3 height region/);
  }
});
test('X3 cave fixture has actual roof, free interior and terrain stalactite',()=>{
  const packet=buildCtePacket(createCteX3CaveLab()),c=buildWorldCollision(packet);
  assertSeam(packet);
  const spans=c.supportSpans(10,7.5,f=>f.landable);
  assert.ok(spans.length>=2);
  assert.ok(spans[0].clearance>1.75);
  assert.ok(spans.at(-1).z>6);
  assert.equal(c.solidAt(p(10,7.5,1.8)),false);
  assert.ok(c.sweep(p(10,7.5,1.8),p(10,7.5,5)));
  assert.ok(c.supportSpans(10,9)[0].clearance<spans[0].clearance);
  console.log('X3 cave compile',JSON.stringify({triangles:c.stats.triangles,region:packet.cte.volumeRegion,spans}));
});
test('X3 floating fixture has no synthetic floor, and separate real support surfaces',()=>{
  const packet=buildCtePacket(createCteX3FloatingLab()),c=buildWorldCollision(packet),m=createCteMovement(packet,c);
  assert.ok(!packet.collision.surfaces.some(s=>s.kind==='ground'));
  const spans=c.supportSpans(6,8);
  assert.deepEqual(spans.map(s=>s.surfaceId),['lower-island','upper-island']);
  assert.equal(c.support(10,8),undefined);
  assert.equal(c.solidAt(p(6,8,1)),false);
  assert.equal(m.walk(spans[0],spans[1],.15).complete,false);
  console.log('X3 floating compile',JSON.stringify({triangles:c.stats.triangles,spans}));
});
