import test from 'node:test';
import assert from 'node:assert/strict';
import {meshTerrainBody,makeTerrainBody,previewTerrainSculpt,applyTerrainSculpt,faceKey} from '../src/cte/terrain-sculpt.mjs';
import {createCteX2Lab} from '../editor/terrain-sculpt-lab.mjs';
import {buildCtePacket,serializeCteMap,loadCteMap,cteRuntimeMap} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {cteTerrainFinish} from '../src/cte/terrain-finish.mjs';

const cut={tool:'push',center:[3.4,7,2.8],direction:[1,0,0],normal:[-1,0,0],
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
  watertight(emitted);
  assert.ok(emitted.length<fromBodies.length);
  const original=new Set(fromBodies.flat(1).map(k));
  assert.ok(emitted.every(face=>face.every(v=>original.has(k(v)))));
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
  assert.ok(floor&&roof&&floor.landable&&roof.landable&&Math.abs(floor.z-1)<.05&&roof.z-floor.z>4,JSON.stringify({floor,roof}));
  const movement=createCteMovement(packet,collision);
  const start=movement.surfaceAt(5,7,2.1,'tunnel'),goal=movement.surfaceAt(9,7,2.1,'tunnel');
  assert.ok(start&&goal);
  assert.ok(movement.walk(start,goal,.15,{bodyHeight:1.75,bodyRadius:.2}).complete);
  console.log('X2 CTE geometry',JSON.stringify({triangles:collision.stats.triangles,floor,roof,wall:wall.point,ceiling:ceiling.point}));
});

test('X2 disjoint components can be split and joined within the same local body',()=>{
  const base=makeTerrainBody('split',[5,5,5],[2,1,1],{step:.25,margin:2});
  const op={...cut,center:[5,3.9,5],direction:[0,1,0],normal:[0,-1,0],radius:1.2,depth:2.3};
  const split=applyTerrainSculpt(base,op);
  const makeCollision=body=>buildWorldCollision({collision:{version:1,surfaces:[{kind:'terrainBody',id:'split',landable:false,points:meshTerrainBody(body).flat(2)}]},bounds:[0,0,10,10]});
  function components(faces){
    const parents=new Map(),find=k=>{if(!parents.has(k))parents.set(k,k);while(parents.get(k)!==k)k=parents.get(k);return k;};
    for(const f of faces){const [a,b,c]=f.map(k);parents.set(find(b),find(a));parents.set(find(c),find(a));}
    return new Set([...parents.keys()].map(find)).size;
  }
  assert.equal(components(meshTerrainBody(split)),2);
  const c=makeCollision(split);
  assert.equal(c.solidAt(xyz(5,5,5)),false);
  assert.equal(c.solidAt(xyz(3.4,5,5)),true);
  assert.equal(c.solidAt(xyz(6.6,5,5)),true);
  watertight(meshTerrainBody(split));
  const join=applyTerrainSculpt(split,{...op,tool:'pull',center:[5,5,5],direction:[1,0,0],radius:.7,depth:1.7});
  // Restore the gap in two directions using the same evaluator.
  const joined=applyTerrainSculpt(join,{...op,tool:'pull',center:[5,5,5],direction:[-1,0,0],radius:.7,depth:1.7});
  assert.equal(makeCollision(joined).solidAt(xyz(5,5,5)),true);
  watertight(meshTerrainBody(joined));assert.equal(components(meshTerrainBody(joined)),1);
});
test('X2 actual HPX world walks on the closed tunnel floor',async()=>{
  const {createWorldCombat,sweepCapsule}=await import('../src/world3d-combat.mjs');
  const {createWorldBodies}=await import('../src/hpx-world.mjs');
  const packet=buildCtePacket(createCteX2Lab()),world=createWorldCombat(cteRuntimeMap(packet),packet);
  const start=world.movement.surfaceAt(5,7,2.1,'tunnel'),goal=world.movement.surfaceAt(9,7,2.1,'tunnel');
  assert.ok(start&&goal);
  const q=world.toLegacy(start,start);
  const u={id:'x2-seolo',cls:'archer',x:q.x,y:q.y+50,h:100,side:0,moveLeft:3000,maxHp:100,hp:100,walkSpeed:220};
  const host={b:{honroStage:1,units:[u],projectiles:[]},combat3d:world,authoredActorWorld:()=>start,
    actorShape:(_u,p)=>({x:p.x,y:p.y,low:p.z+.26,high:p.z+1.52,radius:.24}),
    sweepTerrain:(...a)=>world.collision.sweep(...a),face(){},emit(){},fx(){},hurt(unit,n){unit.hp-=n;},landUnit(unit){unit.jumping=false;}};
  const bodies=createWorldBodies(host,{passiveRank:()=>0,gearWallContact(){},gearJumpCost:(_b,_u,c)=>c,equipmentActor:()=>false},world,()=>false,sweepCapsule);
  for(let frames=0;frames<300;frames++){
    const at=bodies.get(u).position;
    if(Math.hypot(at.x-goal.x,at.y-goal.y)<.12)break;
    const from=world.toLegacy(at,u.hpx.ground??true),to=world.toLegacy(goal,goal);
    bodies.orderMotion(u,to.x-from.x,to.y-from.y,1/30,to,1.5);bodies.advance(1/30);
  }
  for(let i=0;i<45;i++)bodies.advance(1/30);
  const at=bodies.get(u).position;
  assert.ok(at.x>8.7&&Math.abs(at.y-goal.y)<.35&&u.hpx.ground,JSON.stringify(at));
  assert.ok(Math.abs(at.z-start.z)<.05,JSON.stringify(at));
  const shape=host.actorShape(u,at);
  const wall=bodies.sweepActor(shape,at,{...at,y:10});
  const ceiling=bodies.sweepActor(shape,at,{...at,z:at.z+5});
  assert.ok(wall&&wall.normal.y<-.5,JSON.stringify(wall));
  assert.ok(ceiling&&ceiling.normal.z<-.5,JSON.stringify(ceiling));
  console.log('X2 HPX tunnel walking / swept actor wall and ceiling',JSON.stringify({at,wall:wall.point,ceiling:ceiling.point}));
});
