import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {terrainArt} from '../src/world3d-surface-art.mjs';
import {buildWorldTerrain} from '../src/world3d-terrain.mjs';
import {buildWorldEnvironment,environmentInstances} from '../src/world3d-environment.mjs';

const read=name=>JSON.parse(readFileSync(new URL(`../data/${name}.json`,import.meta.url)));
const map=read('yeonmok'),packet=JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/yeonmok-world3d.json.gz',import.meta.url)))), art=terrainArt('');
const positions=mesh=>mesh.geometry.getAttribute('position').array;

test('the visual cliff moves without changing any M2 aim, ground or unit occluder geometry',()=>{
  const original=new THREE.Group(), changed=new THREE.Group();
  const source=JSON.stringify(packet);
  const a=buildWorldTerrain(map,packet,original);
  const b=buildWorldTerrain(map,packet,changed,art);
  for(const key of ['ground','water','occlusion']){
    assert.deepEqual(b[key].map(p=>p.name),a[key].map(p=>p.name),key);
    for(let i=0;i<a[key].length;i++){
      assert.deepEqual(positions(b[key][i]),positions(a[key][i]),key+':'+a[key][i].name);
    }
  }
  const visible=changed.getObjectByName('cliff'), proxy=b.occlusion.find(p=>p.name==='cliff');
  assert.notEqual(visible,proxy);
  assert.equal(proxy.parent,null);
  assert.equal(JSON.stringify(packet),source);
  const base=positions(proxy),skin=positions(visible);
  let max=0;
  for(let i=0;i<base.length;i+=3){
    max=Math.max(max,Math.hypot(skin[i]-base[i],skin[i+1]-base[i+1],skin[i+2]-base[i+2]));
  }
  assert.ok(max>.06&&max<.21,max);
  a.dispose();
  b.dispose();
});

test('passage finish follows authored surfaces and preserves their ray proxies',()=>{
  const authored=new THREE.Group(), skinned=new THREE.Group();
  const baseline=buildWorldTerrain(map,packet,authored,{...art,materialFinish:false});
  const improved=buildWorldTerrain(map,packet,skinned,{...art,materialFinish:true});
  const area=geometry=>{
    const a=new THREE.Vector3(), ab=new THREE.Vector3(), ac=new THREE.Vector3();
    const points=geometry.getAttribute('position');
    let sum=0;
    for(let i=0;i<points.count;i+=3){
      a.fromBufferAttribute(points,i);
      ab.fromBufferAttribute(points,i+1).sub(a);
      ac.fromBufferAttribute(points,i+2).sub(a);
      sum+=ab.cross(ac).length()*.5;
    }
    return sum;
  };
  for(const key of ['ramp','stairs','riser','pathEdge']){
    const pool=key==='riser'?'occlusion':'ground';
    const old=baseline[pool].find(mesh=>mesh.name===key);
    const proxy=improved[pool].find(mesh=>mesh.name===key);
    const skin=skinned.getObjectByName(key);
    assert.notEqual(skin,proxy);
    assert.equal(proxy.parent,null);
    assert.deepEqual(positions(proxy),positions(old));
    assert.equal(skin.material.vertexColors,key!=='pathEdge');
    if(key!=='pathEdge')assert.equal(skin.geometry.getAttribute('color').count,positions(skin).length/3);
    if(key==='pathEdge'){
      const stop=packet.connectors.find(link=>link.kind==='ramp').sides[0];
      const [left,right]=stop.map(([x,z])=>[x/map.tileWidth*packet.metersPerCell,z/map.tileHeight*packet.metersPerCell]);
      const coverage=mesh=>{
        const points=mesh.geometry.getAttribute('position');
        const weights=mesh.geometry.getAttribute('terrainField');
        let max=0;
        for(let i=0;i<points.count;i++){
          const x=points.getX(i);
          if(points.getY(i)===0&&Math.abs(points.getZ(i)-left[1])<.0001&&x>=left[0]-.0001&&x<=right[0]+.0001){
            max=Math.max(max,weights.getW(i));
          }
        }
        return max;
      };
      assert.equal(coverage(proxy),0);
      assert.ok(coverage(skin)>.70);
      assert.equal(positions(skin).length-positions(proxy).length,2*9);
    }
    if(key==='ramp'){
      const stone=skin.geometry.getAttribute('connectorStone');
      assert.equal(stone.count,positions(skin).length/3);
      assert.ok(stone.array.some(value=>value>.8));
    }
    proxy.geometry.computeBoundingBox();
    skin.geometry.computeBoundingBox();
    assert.ok(skin.geometry.boundingBox.equals(proxy.geometry.boundingBox));
    assert.ok(Math.abs(area(proxy.geometry)-area(skin.geometry))<.0001);
  }
  baseline.dispose();
  improved.dispose();
});


test('scattered weathering is deterministic, bounded and owned by an independent render group',()=>{
  const terrain=buildWorldTerrain(map,packet,new THREE.Group());
  const placed=new Map(map.objects.map(o=>[o.id,{asset:o.asset,
    transform:{at:terrain.position(o.x*map.cell,o.y*map.cell)}}]));
  const a=environmentInstances(map,packet,placed), b=environmentInstances(map,packet,placed);
  assert.deepEqual(a,b);
  assert.ok(a.rocks.length>10&&a.tufts.length>10);
  for(const [x,,z,,h] of a.rocks.concat(a.tufts)){
    assert.ok(x>=packet.bounds[0]&&x<=packet.bounds[2]&&z>=packet.bounds[1]&&z<=packet.bounds[3]);
    assert.ok(h<.38,h);
  }
  const decoration=new THREE.Group();
  const stats=buildWorldEnvironment(map,packet,{placed},decoration);
  assert.deepEqual(stats,{stones:a.rocks.length,tufts:a.tufts.length});
  assert.equal(decoration.children.length,2);
  const improved=environmentInstances(map,packet,placed,true);
  assert.deepEqual(improved,environmentInstances(map,packet,placed,true));
  assert.deepEqual(improved.tufts,a.tufts);
  const slate=improved.rocks.filter(rock=>rock.length>8);
  assert.ok(slate.length>0&&slate.length<=48);
  for(const slateStone of slate){
    const [, , , width, height, depth, , , yaw]=slateStone;
    assert.ok(width<.64&&height>0&&height<.22&&depth<.41);
    assert.ok(Number.isFinite(yaw));
  }
  const talus=new THREE.Group();
  const enhanced=buildWorldEnvironment(map,packet,{placed},talus,true);
  assert.equal(enhanced.stones,a.rocks.length+slate.length);
  assert.equal(talus.children.length,decoration.children.length);
  assert.ok(decoration.children.every(mesh=>mesh.isInstancedMesh&&!mesh.castShadow));
  assert.ok(decoration.children.every(mesh=>!terrain.occlusion.includes(mesh)&&!terrain.ground.includes(mesh)));
  terrain.dispose();
});

test('the Hybrid ramp finish uses the same triangle planes as movement and aiming',()=>{
  const hybrid=read('yeonmok-world3d-hybrid'), group=new THREE.Group();
  const field=buildWorldTerrain(map,hybrid,group,art);
  const proxy=field.ground.find(mesh=>mesh.name==='ramp'), display=group.getObjectByName('ramp');
  const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  const surface=new THREE.Mesh(proxy.geometry,material);
  const points=display.geometry.attributes.position, point=new THREE.Vector3();
  const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
  assert.ok(points.count>proxy.geometry.attributes.position.count);
  for(let i=0;i<points.count;i+=3){
    point.set(
      (points.getX(i)+points.getX(i+1)+points.getX(i+2))/3,
      (points.getY(i)+points.getY(i+1)+points.getY(i+2))/3,
      (points.getZ(i)+points.getZ(i+1)+points.getZ(i+2))/3
    );
    ray.ray.origin.set(point.x,point.y+.005,point.z);
    const [hit]=ray.intersectObject(surface);
    assert.ok(hit&&Math.abs(hit.point.y-point.y)<1e-5);
  }
  assert.equal(proxy.parent,null);
  assert.equal(display.geometry.attributes.connectorStone.count,points.count);
  material.dispose();
  field.dispose();
});

test('Hybrid cliff weathering pins connected vertices and leaves the aim proxy intact',()=>{
  const hybrid=read('yeonmok-world3d-hybrid'), group=new THREE.Group();
  const field=buildWorldTerrain(map,hybrid,group,art);
  const proxy=field.occlusion.find(mesh=>mesh.name==='cliff'), display=group.getObjectByName('cliff');
  const physical=positions(proxy), beauty=positions(display), joined=new Set();
  const key=(xyz,i)=>[0,1,2].map(j=>Math.round(xyz[i+j]*1e4)).join(',');
  for(const [kind,xyz] of Object.entries(hybrid.surfaces)){
    if(kind==='cliff'||kind==='valley')continue;
    for(let i=0;i<xyz.length;i+=3)joined.add(key(xyz,i));
  }
  let largest=0, pins=0;
  for(let i=0;i<physical.length;i+=3){
    const distance=Math.hypot(...[0,1,2].map(j=>physical[i+j]-beauty[i+j]));
    if(joined.has(key(physical,i))){assert.equal(distance,0);pins++;}
    largest=Math.max(largest,distance);
  }
  assert.ok(pins>0&&largest>.025&&largest<.101,{pins,largest});
  assert.equal(proxy.parent,null);
  field.dispose();
});
