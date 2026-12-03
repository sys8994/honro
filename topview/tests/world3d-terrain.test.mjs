import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {buildWorldTerrain} from '../src/world3d-terrain.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {cteTerrainFinish} from '../src/cte/terrain-finish.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {terrainSpace} from '../src/terrain.mjs';

const json=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
const map=json('yeonmok'), packet=json('yeonmok-world3d');
const landscape=new THREE.Group();
const space=terrainSpace(map),world=buildWorldTerrain(map,packet,landscape);
const close=(a,b,limit=1.e-4)=>assert.ok(Math.abs(a-b)<limit,a+' and '+b+' differ');
const legacy=([x,y])=>({x:x*map.cell/map.tileWidth,y:y*map.cell/map.tileHeight});
const ray=new THREE.Raycaster();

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
  assert.equal(finish.steep.positions.length/9,8);
  assert.equal((finish.steep.positions.length+finish.ground.positions.length)/9,30);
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

function surfaceAt(x,y){
  const p=world.position(x,y);
  ray.set(new THREE.Vector3(p.x,8,p.z),new THREE.Vector3(0,-1,0));
  const hit=ray.intersectObjects(world.ground,false)[0];
  assert.ok(hit,JSON.stringify({x,y,p}));
  close(hit.point.y,p.y);
  const at=world.legacy(hit.point);
  close(at.x,x,.002);
  close(at.y,y,.002);
  return p;
}

test('Yeonmok field anchors have legacy XY precision and 3D support',()=>{
  const names=['start','p-archer','witness','marker-7'];
  const heights=names.map(name=>{
    const {x,y}=space.point(name);
    return surfaceAt(x,y).y;
  });
  assert.ok(heights.includes(0));
  assert.ok(heights.at(-1)>0 && heights.at(-1)<1.5);
  const summit=legacy([1654,95]);
  close(surfaceAt(summit.x,summit.y).y,1.5);
});

test('Both decks, their approaches, and the two grade connections share the playable field',()=>{
  assert.equal(packet.bridges.length,2);
  assert.equal(packet.connectors.length,2);
  for(const link of [...packet.bridges,...packet.connectors]){
    const [a,b]=link.axis;
    let before=0;
    for(const t of [.031,.143,.257,.416,.574,.714,.851,.969]){
      const point=legacy([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
      assert.ok(space.legal(point,5),link.id);
      const {y}=surfaceAt(point.x,point.y);
      assert.ok(y>=before,link.id);
      before=y;
    }
  }
});

test('A different visual compilation cannot use the wrong 3D package',()=>{
  assert.throws(()=>buildWorldTerrain({...map,meta:{...map.meta,visualHash:'stale'}},packet,new THREE.Group()),/Tiled/);
});

test('Rock profiles and stream fields are continuous, directional vertex data',()=>{
  for(const [name,positions] of Object.entries(packet.surfaces)){
    const fields=packet.surfaceFields[name];
    assert.equal(fields.length,positions.length/3*4,name);
    for(let i=0;i<fields.length;i++){
      const signed=name==='water'&&[1,2].includes(i%4);
      assert.ok(fields[i]>=(signed?-1:0)&&fields[i]<=1,name);
    }
  }
  assert.equal(packet.surfaceUVs.cliff.length,packet.surfaces.cliff.length/3*2);
  assert.ok(packet.surfaces.cliff.length/9>400);
  const water=packet.surfaceFields.water;
  const flow=water.filter((_,i)=>i%4===1);
  assert.ok(Math.min(...flow)<-.2&&Math.max(...flow)>.2);
  const depth=water.filter((_,i)=>i%4===3);
  assert.ok(Math.min(...depth)===0&&Math.max(...depth)>.9);
});

test('Ramp shoulders blend into land and bank sections stay below the creek plane',()=>{
  const rampWeights=packet.surfaceFields.ramp.filter((_,i)=>i%4===3);
  assert.deepEqual([...new Set(rampWeights)].sort(),[0,.76,1]);

  const bank=landscape.getObjectByName('bank');
  const water=packet.surfaces.water;
  const above=new THREE.Vector3(0,3,0),down=new THREE.Vector3(0,-1,0);
  for(let i=0;i<water.length;i+=9){
    const x=(water[i]+water[i+3]+water[i+6])/3;
    const z=(water[i+2]+water[i+5]+water[i+8])/3;
    ray.set(above.set(x,3,z),down);
    const hit=ray.intersectObject(bank,false)[0];
    assert.ok(!hit||hit.point.y<=water[i+1]+1.e-4,`bank overlaps water (${x}, ${z})`);
  }
});

test('The visible creek is one surface per cross-section and wakes stay local',()=>{
  const water=packet.surfaces.water, impacts=packet.surfaceEffects.water;
  assert.equal(impacts.length,water.length/3);
  assert.ok(impacts.every(value=>value>=0&&value<=1));
  assert.ok(impacts.filter(value=>value===0).length>impacts.length*.7);
  for(const {axis} of packet.bridges){
    const center=legacy([(axis[0][0]+axis[1][0])/2,(axis[0][1]+axis[1][1])/2]);
    const pier=world.position(center.x,center.y);
    assert.ok(impacts.some((wake,i)=>wake>.55&&Math.hypot(water[i*3]-pier.x,water[i*3+2]-pier.z)<.7));
  }
  for(let z=.173;z<map.height*packet.metersPerCell;z+=.284){
    const intervals=[];
    for(let i=0;i<water.length;i+=9){
      const crossings=[];
      for(let j=0;j<9;j+=3){
        const a=i+j,b=i+(j+3)%9;
        const start=water[a+2],end=water[b+2];
        if((start>z)===(end>z))continue;
        crossings.push(water[a]+(water[b]-water[a])*(z-start)/(end-start));
      }
      if(crossings.length===2)intervals.push(crossings.sort((a,b)=>a-b));
    }
    intervals.sort((a,b)=>a[0]-b[0]);
    let [left,right]=intervals[0];
    for(const [a,b] of intervals.slice(1)){
      close(a,right,.004);  // tolerance for metrical serialization at nearly parallel edges
      right=b;
    }
    assert.ok(right-left>.4,`creek pinches shut at ${z}`);
  }
});

test('Raised ridges and the exterior have no open cut at the perspective camera',()=>{
  const width=1180,height=637,fov=38,pitch=44*Math.PI/180;
  const camera=new THREE.PerspectiveCamera(fov,width/height,.08,200);
  for(const [x,y,zoom] of [[1624,185,1.70],[1660,200,1.19],[995,296,1.19]]){
    const p=legacy([x,y]),focus=world.position(p.x,p.y);
    const distance=height/(2*Math.tan(fov*Math.PI/360)*zoom*40);
    camera.position.set(focus.x,focus.y+Math.sin(pitch)*distance,focus.z+Math.cos(pitch)*distance);
    camera.lookAt(focus);
    camera.updateMatrixWorld();
    for(const px of [13,80,320,590,940,1100,1140,1160,1175])for(const py of [27,65,155,300,340,380,435,600]){
      ray.setFromCamera(new THREE.Vector2(px/width*2-1,1-py/height*2),camera);
      assert.ok(ray.intersectObject(landscape,true).length,JSON.stringify({x,y,zoom,px,py}));
    }
  }
});
