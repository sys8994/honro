import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {objectArt} from '../src/world3d-object-art.mjs';

function glb(name){
  const data=readFileSync(new URL(`../assets/world3d/props/${name}.glb`,import.meta.url));
  return JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));
}

test('both canopy derivatives fit the registered local envelope and reduce the pine triangle budget',()=>{
  const original=glb('pine-compact');
  const base=original.meshes[1].primitives[0];
  const bounds=original.accessors[base.attributes.POSITION];
  const originalTriangles=original.accessors[base.indices].count/3;
  for(const [kind,parts] of [['mesh',1],['hybrid',2]]){
    const candidate=glb('pine-canopy-'+kind);
    assert.equal(candidate.nodes[0].name,'pine_needle_cohorts');
    assert.equal(candidate.meshes[0].primitives.length,parts);
    assert.deepEqual(Object.keys(candidate.nodes[0]).sort(),['mesh','name']);
    let triangles=0;
    for(const primitive of candidate.meshes[0].primitives){
      const position=candidate.accessors[primitive.attributes.POSITION];
      for(let i=0;i<3;i++){
        assert.ok(position.min[i]>=bounds.min[i]&&position.max[i]<=bounds.max[i],kind);
      }
      triangles+=position.count/3;
    }
    assert.ok(triangles<originalTriangles,kind);
    if(kind==='hybrid')assert.equal(candidate.materials[1].alphaMode,'MASK');
    else assert.equal(candidate.textures,undefined);
  }
  assert.equal(objectArt('?art4=0'),null);
});

test('the Three raycaster still reaches the invisible instanced canopy used for selection',()=>{
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),1);
  mesh.visible=false;
  mesh.setMatrixAt(0,new THREE.Matrix4());
  mesh.updateMatrixWorld();
  const cast=new THREE.Raycaster(new THREE.Vector3(0,0,3),new THREE.Vector3(0,0,-1));
  assert.equal(cast.intersectObject(mesh)[0]?.instanceId,0);
});
