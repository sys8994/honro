import assert from 'node:assert/strict';
import test from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {buildWorldTerrain} from '../src/world3d-terrain.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {cteTerrainFinish,rockNormals} from '../src/cte/terrain-finish.mjs';
import {cteWaterGeometry} from '../src/cte/map.mjs';
import {createMap} from '../editor/terrain-edit.mjs';

const close=(a,b,limit=1.e-4)=>assert.ok(Math.abs(a-b)<limit,a+' and '+b+' differ');

test('body normals share a tilted bed and keep the perpendicular break independent',()=>{
  const p=[0,0,0, 0,0,2, 2,0,0, 0,0,0, 2,0,0, 0,.25,-2, 0,0,0, 0,2,0, 0,0,2];
  const n=rockNormals(p);
  for(let k=0;k<3;k++)close(n[k],n[9+k]);
  assert.ok(n[2]>0&&n[1]>.98);
  close(n[18],1);
});

test('CTE material fields blend in world XY and steep finishes keep the ground support',()=>{
  const source=createMap({width:4,height:4,cellMeters:1});
  for(let y=0;y<=4;y++)for(let x=3;x<=4;x++)source.terrain.heights[y*5+x]=3;
  for(let y=0;y<4;y++){
    source.terrain.materials[y*4+1]='path';
    source.terrain.materials[y*4+2]='rock';
    source.terrain.cliffEdges.push({axis:'y',x:1,y});
  }
  source.terrain.voidMask[15]=true;
  const packet=buildCtePacket(source);
  const finish=cteTerrainFinish(packet);
  assert.deepEqual([...finish.paint.slice(0,16).filter((_,i)=>i%4<2)],[1,2,2,1,4,0,1,0]);
  assert.equal(finish.paint[15*4],0,'void cell has no material weight');
  const count=material=>packet.collision.surfaces.filter(s=>s.kind==='ground'&&(!material||s.material===material))
    .reduce((n,s)=>n+s.points.length/9,0);
  assert.ok(count('rock')>8,'exposed rock carries real fractured facets');
  assert.equal(finish.steep.indices.length/3,count('rock'));
  assert.equal((finish.steep.indices.length+finish.ground.indices.length)/3,count());
  assert.ok(finish.ground.positions.length/3<finish.ground.indices.length);
  const collision=buildWorldCollision(packet);
  const support=collision.support(2.5,1.5,Infinity,face=>face.landable);
  assert.equal(support.kind,'ground');
  const group=new THREE.Group();
  const terrain=buildWorldTerrain(cteRuntimeMap(packet),packet,group);
  const steep=group.getObjectByName('cteSteep');
  assert.ok(terrain.ground.includes(steep));
  assert.equal(steep.material.side,THREE.DoubleSide,'steep ground uses the cliff finish');
  const sample=new THREE.Raycaster(new THREE.Vector3(2.5,8,1.5),new THREE.Vector3(0,-1,0));
  close(sample.intersectObjects(terrain.ground,false)[0].point.y,support.z);
  terrain.dispose();
});

test('CTE ground shares area-weighted normals across material and steep finishes, with separate cliff fans',()=>{
  const source=createMap({width:2,height:1,cellMeters:1});
  source.terrain.heights=[0,0,3,0,0,3];
  source.terrain.materials=['grass','rock'];
  const normals=(source,x)=>{
    const finish=cteTerrainFinish(buildCtePacket(source));
    return [finish.ground,finish.steep].map(({positions,normals})=>{
      const i=positions.findIndex((v,i)=>i%3===0&&v===x&&positions[i+2]===0);
      assert.ok(i>=0);
      return normals.slice(i,i+3);
    });
  };
  const [grass,rock]=normals(source,1);
  assert.deepEqual(grass,rock);
  assert.ok(grass[0]<-.1&&grass[1]>.4);
  source.terrain.cliffEdges=[{axis:'y',x:1,y:0}];
  const [flat,separate]=normals(source,1);
  assert.deepEqual(flat,[0,1,0]);
  close(separate[0],-3/Math.sqrt(10));
});

test('CTE contextual paint samples all eight directions with wall and void connectivity',()=>{
  const source=createMap({width:4,height:4,cellMeters:1,material:'grass'});
  const {materials,cliffEdges,voidMask}=source.terrain;
  materials[0]='rock';
  materials[2]='dirt';
  materials[10]='path';
  cliffEdges.push({axis:'y',x:1,y:1},{axis:'x',x:1,y:1});
  voidMask[6]=true;
  const origin=[...source.grid.origin],heightfield=[...source.terrain.heights];
  const texture=()=>cteTerrainFinish(buildCtePacket(source)).paint;
  const pixel=(paint,x,y)=>[...paint.slice((y*4+x)*4,(y*4+x+1)*4)];
  let paint=texture();
  assert.deepEqual(pixel(paint,1,1),[1,5,0b11100000,0],
    'the NW and NE diagonal routes are both blocked, while SE connects through the south');
  assert.deepEqual(pixel(paint,2,1),[0,0,0,0],'void never supplies material');
  assert.equal(pixel(paint,0,3)[3],1,'a pure region does not need neighboring texture reads');
  cliffEdges.pop();
  paint=texture();
  assert.deepEqual(pixel(paint,1,1),[1,1,0b11100111,0],
    'opening one cardinal edge admits both actually connected northern diagonals');
  assert.deepEqual(source.grid.origin,origin);
  assert.deepEqual(source.terrain.heights,heightfield);
});

test('the curved surface bounds source error and holds protected paths with render/physics parity',()=>{
  const source=createMap({width:7,height:5,cellMeters:1});
  source.terrain.heights=source.terrain.heights.map((_,i)=>[0,.2,.8,1.5,1.5,.6,.25,0][i%8]);
  source.terrain.materials[16]='path';
  const authored=cteWaterGeometry(source);
  const packet=buildCtePacket(source),world=buildWorldCollision(packet);
  const group=new THREE.Group(),terrain=buildWorldTerrain(cteRuntimeMap(packet),packet,group);
  const evaluator=buildWorldCollision(buildCtePacket(source,{}, {referenceGridForTests:true}));
  for(const face of authored.cells.flat())for(const [x,y,z] of face){
    close(evaluator.support(x,y)?.z,z,1e-6);
    close(world.support(x,y)?.z,z,.05+1e-6);
  }
  assert.ok(Math.abs(world.support(1.5,1.5).z-.5)>.01);
  close(world.support(2.5,2.5).z,1.15,1e-6);
  for(let y=.125;y<5;y+=.375)for(let x=.125;x<7;x+=.375){
    const ray=new THREE.Raycaster(new THREE.Vector3(x,8,y),new THREE.Vector3(0,-1,0));
    close(ray.intersectObjects(terrain.ground,false)[0].point.y,world.support(x,y)?.z,1e-6);
  }
  terrain.dispose();
});
