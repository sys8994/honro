import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {terrainArt} from '../src/world3d-surface-art.mjs';
import {buildWorldTerrain} from '../src/world3d-terrain.mjs';
import {buildWorldEnvironment,environmentInstances} from '../src/world3d-environment.mjs';

const read=name=>JSON.parse(readFileSync(new URL(`../data/${name}.json`,import.meta.url)));
const map=read('yeonmok'),packet=read('yeonmok-world3d'), art=terrainArt('');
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
  assert.deepEqual(stats,{stones:a.rocks.length,tufts:a.tufts.length,toeTriangles:a.toes.length/9});
  assert.ok(a.toes.length>0);
  assert.equal(decoration.children.filter(mesh=>mesh.isInstancedMesh).length,2);
  assert.ok(decoration.children.every(mesh=>!mesh.castShadow));
  assert.ok(decoration.children.every(mesh=>!terrain.occlusion.includes(mesh)&&!terrain.ground.includes(mesh)));
  terrain.dispose();
});
