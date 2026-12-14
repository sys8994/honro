import assert from 'node:assert/strict';
import test from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {worldResources} from '../src/world3d-renderer.mjs';

test('one release per shared upload, retaining CPU sources for re-entry',()=>{
  const group=new THREE.Group(),geometry=new THREE.BoxGeometry();
  const image={width:64,height:32},texture=new THREE.Texture(image);
  const first=new THREE.MeshBasicMaterial({map:texture});
  const second=new THREE.ShaderMaterial({uniforms:{atlas:{value:texture}}});
  const instance=new THREE.InstancedMesh(geometry,first,2);
  group.add(new THREE.Mesh(geometry,[first,second]),instance);
  const disposed=[];
  for(const resource of [geometry,texture,first,second,instance]){
    resource.addEventListener('dispose',()=>disposed.push(resource));
  }
  const stats=worldResources(group);
  assert.equal(stats.rgbaBytes,Math.round(64*32*4*4/3));
  assert.equal(stats.attributeBytes,24*(3+3+2)*4+36*2);
  assert.equal(disposed.length,0);
  worldResources(group,true);
  assert.equal(disposed.length,5);
  assert.equal(new Set(disposed).size,5);
  assert.equal(texture.image,image);
  assert.deepEqual(worldResources(group),stats);
});
