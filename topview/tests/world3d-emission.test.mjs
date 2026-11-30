import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE} from '../characters/world-api.mjs';
import {floorGlow,glowLife,skillGlow} from '../src/world3d-emission.mjs';

const floor = (name, h) => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([-2,h,-2,0,h,2,2,h,-2],3));
  const mesh = new THREE.Mesh(geometry);
  mesh.name=name;
  return mesh;
};

test('the lantern footprint keeps only real receivers at this level and stops short of walls', ()=>{
  const ground=[floor('path',0),floor('grass',1.5),floor('bridgeSupport',.02),floor('water',.03)];
  const surf=[{id:'wall',kind:'wall',points:[.8,-2,0,.8,2,0,.8,-2,2]}];
  const pass=floorGlow(new THREE.Vector3(),1.36,ground,surf,'lamp');
  assert.equal(pass.geometry.getAttribute('position').count,3);
  assert.equal(pass.material.uniforms.radius.value,.755);
  assert.equal(pass.material.depthWrite,false);
  assert.equal(pass.material.depthTest,true);
  assert.equal(pass.castShadow,false);
  assert.equal(floorGlow(new THREE.Vector3(.76,0,0),1.36,ground,surf,'lamp'),null);
});

test('visual receipts require finite XYZ, end on a timer, and never emit a Light', ()=>{
  const p={x:4,y:8,z:2}, q={x:4.1,y:8.2,z:5.2};
  assert.equal(skillGlow('thunder',p),null);
  assert.equal(skillGlow('frost',{...p,z:NaN}),null);
  const bolt=skillGlow('thunder',p,q);
  assert.deepEqual(bolt.group.position.toArray(),[4,2,8]);
  bolt.update(-1,false);
  assert.equal(bolt.group.visible,false);
  bolt.update(.14,false);
  assert.equal(bolt.group.visible,true);
  bolt.group.traverse(o=>{
    assert.ok(!o.isLight&&!o.castShadow);
    if(o.isMesh)assert.equal(o.material.depthTest,true);
  });
  bolt.update(glowLife.thunder,false);
  assert.equal(bolt.group.visible,false);
});
