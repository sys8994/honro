import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Bone, BufferAttribute, BufferGeometry, MeshStandardMaterial, Scene, Skeleton, SkinnedMesh, Vector3} from 'three';
import {cpuSkin} from './skin-cpu.mjs';

test('CPU skinning matches the bound skeleton through rotation, different weights and actor relocation',()=>{
  const source=new BufferGeometry();
  source.setAttribute('position',new BufferAttribute(new Float32Array([1,2,3,-2,3,-1]),3));
  source.setAttribute('normal',new BufferAttribute(new Float32Array([1,0,0,0,1,0]),3));
  source.setAttribute('skinIndex',new BufferAttribute(new Uint16Array([0,1,0,0,1,0,0,0]),4));
  source.setAttribute('skinWeight',new BufferAttribute(new Float32Array([.4,.6,0,0,1,0,0,0]),4));
  source.setIndex([0,1,0]);
  const scene=new Scene(),mesh=new SkinnedMesh(source,new MeshStandardMaterial());
  const first=new Bone(),second=new Bone();
  second.position.set(1,2,-1);first.add(second);mesh.add(first);scene.add(mesh);
  mesh.position.set(5,2,1);scene.updateMatrixWorld(true);
  mesh.bind(new Skeleton([first,second]));
  first.rotation.y=.3;second.rotation.z=-.4;second.position.x+=.5;
  mesh.position.z+=3;mesh.rotation.y=-.7;scene.updateMatrixWorld(true);
  const expected=[];
  for(let i=0;i<2;i++)expected.push(mesh.getVertexPosition(i,new Vector3()));
  const skin=cpuSkin(mesh);
  skin.update();
  for(let i=0;i<2;i++){
    const value=new Vector3().fromBufferAttribute(mesh.geometry.attributes.position,i);
    assert.ok(value.distanceTo(expected[i])<1e-6);
  }
  assert.equal(mesh.geometry.index,source.index);
  skin.dispose();
  assert.equal(source.index.count,3);
});
