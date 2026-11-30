import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {buildWorldTerrain} from '../src/world3d-terrain.mjs';
import {terrainSpace} from '../src/terrain.mjs';

const json=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
const map=json('yeonmok'), packet=json('yeonmok-world3d');
const landscape=new THREE.Group();
const space=terrainSpace(map),world=buildWorldTerrain(map,packet,landscape);
const close=(a,b,limit=1.e-4)=>assert.ok(Math.abs(a-b)<limit,a+' and '+b+' differ');
const legacy=([x,y])=>({x:x*map.cell/map.tileWidth,y:y*map.cell/map.tileHeight});
const ray=new THREE.Raycaster();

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
