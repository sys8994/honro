import test from 'node:test';
import assert from 'node:assert/strict';
import {meshTerrainBody,makeTerrainBody,previewTerrainSculpt,applyTerrainSculpt,faceKey} from '../src/cte/terrain-sculpt.mjs';
import {createCteX2Lab} from '../editor/terrain-sculpt-lab.mjs';
import {buildCtePacket,serializeCteMap,loadCteMap,cteRuntimeMap} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {cteTerrainFinish} from '../src/cte/terrain-finish.mjs';

const cut={tool:'push',center:[3.4,7,2.1],direction:[1,0,0],normal:[-1,0,0],
  radius:1.8,depth:7.9,shape:'square',softness:.35,randomness:0,seed:314159,variationMeters:2,allowThrough:true};
const xyz=(x,y,z)=>({x,y,z});
const k=p=>p.map(v=>Math.round(v*1e8)).join(',');
function watertight(faces){
  const edges=new Map();
  for(const f of faces)for(let i=0;i<3;i++){
    const a=k(f[i]),b=k(f[(i+1)%3]);
    assert.notEqual(a,b);
    const key=[a,b].sort().join('|'),[count,balance]=edges.get(key)??[0,0];
    edges.set(key,[count+1,balance+(a<b?1:-1)]);
  }
  for(const [key,[count,balance]] of edges)assert.ok(count===2&&balance===0,'nonmanifold '+key+' '+count+' '+balance);
}
test('X2 local CSG is deterministic, watertight and protects reverse surface',()=>{
  const base=makeTerrainBody('test',[7,7,3.2],[3.6,3.2,3.2]);
  const before=meshTerrainBody(base);
  const p=previewTerrainSculpt(base,cut,before);
  assert.ok(p.removed.length&&p.added.length&&!p.blocked);
  assert.ok(previewTerrainSculpt(base,{...cut,allowThrough:false},before).blocked);
  assert.throws(()=>applyTerrainSculpt(base,{...cut,allowThrough:false}));
  assert.deepEqual(p.after,meshTerrainBody(applyTerrainSculpt(base,cut)));
  watertight(before);watertight(p.after);
  const shallow={...cut,depth:.6,allowThrough:false,randomness:.7};
  const n=previewTerrainSculpt(base,shallow,before);
  assert.ok(!n.blocked&&n.added.length);
  assert.deepEqual(n.after,previewTerrainSculpt(base,shallow,before).after);
  assert.notDeepEqual(n.after,previewTerrainSculpt(base,{...shallow,seed:314160},before).after);
  assert.notDeepEqual(n.after,previewTerrainSculpt(base,{...shallow,randomness:.2},before).after);
  const pull={...cut,tool:'pull',center:[7,7,6.4],direction:[0,0,1],normal:[0,0,1],depth:1,radius:1,allowThrough:false};
  const pulled=previewTerrainSculpt(base,pull,before);
  assert.ok(!pulled.blocked&&pulled.added.length);watertight(pulled.after);
  console.log('X2 CSG triangles',before.length,p.after.length,pulled.after.length);
});

test('X2 actual CTE packet emits same closed body triangles; hole and island are free space',()=>{
  const source=createCteX2Lab(),packet=buildCtePacket(source),collision=buildWorldCollision(packet);
  const again=buildCtePacket(loadCteMap(serializeCteMap(source)));
  assert.deepEqual(again,packet);
  const finish=cteTerrainFinish(packet);
  assert.ok(finish.ground.positions.length||finish.steep.positions.length);
  const fromBodies=source.terrainBodies.flatMap(b=>meshTerrainBody(b));
  const emitted=packet.collision.surfaces.filter(s=>s.kind==='terrainBody').flatMap(s=>{
    const faces=[];for(let i=0;i<s.points.length;i+=9)faces.push([s.points.slice(i,i+3),s.points.slice(i+3,i+6),s.points.slice(i+6,i+9)]);return faces;
  });
  assert.deepEqual(emitted.map(faceKey).sort(),fromBodies.map(faceKey).sort());
  const bodyRender=packet.surfaces.bodyRock,renderKeys=[];
  for(let i=0;i<bodyRender.length;i+=9){const a=[0,3,6].map(j=>[bodyRender[i+j],bodyRender[i+j+2],bodyRender[i+j+1]]);renderKeys.push(faceKey(a));}
  assert.deepEqual(renderKeys.sort(),emitted.map(faceKey).sort());
  assert.equal(collision.solidAt(xyz(7,7,2.1)),false);
  assert.equal(collision.solidAt(xyz(7,7,5)),true);
  assert.equal(collision.solidAt(xyz(18,7,6)),true);
  assert.equal(collision.solidAt(xyz(18,7,3)),false);
  assert.equal(collision.support(18,7,3),undefined);
  const body=f=>f.kind==='terrainBody';
  assert.equal(collision.sweep(xyz(2,7,2.1),xyz(12,7,2.1),.15,body),undefined);
  const wall=collision.sweep(xyz(7,7,2.1),xyz(7,10,2.1),.2,body);
  const ceiling=collision.sweep(xyz(7,7,2.1),xyz(7,7,5),.2,body);
  assert.ok(wall&&wall.normal.y<-.7);assert.ok(ceiling&&ceiling.normal.z<-.7);
  const floor=collision.support(7,7,2.1,body),roof=collision.support(7,7,Infinity,body);
  assert.ok(floor&&roof&&floor.landable&&roof.landable&&roof.z-floor.z>4,JSON.stringify({floor,roof}));
  const movement=createCteMovement(packet,collision);
  const start=movement.surfaceAt(5,7,2.1,'tunnel'),goal=movement.surfaceAt(9,7,2.1,'tunnel');
  assert.ok(start&&goal);
  assert.ok(movement.walk(start,goal,.15,{bodyHeight:1.75,bodyRadius:.2}).complete);
  console.log('X2 CTE geometry',JSON.stringify({triangles:collision.stats.triangles,floor,roof,wall:wall.point,ceiling:ceiling.point}));
});
