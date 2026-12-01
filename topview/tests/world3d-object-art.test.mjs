import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {objectArt} from '../src/world3d-object-art.mjs';

const glbBytes=name=>readFileSync(new URL(`../assets/world3d/props/${name}.glb`,import.meta.url));

function glb(name){
  const data=glbBytes(name);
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

test('ART-Q render-only props stay inside their established envelopes',()=>{
  const read=(data,part)=>data.accessors[part.attributes.POSITION];
  for(const [before,after,parts] of [['pine-compact','pine-canopy-q',[1]],['pine-compact','pine-canopy-q2',[1]],
      ['rock','rock-q',[0,1,2]],['rock','rock-q2',[0,1,2]]]){
    const base=glb(before), next=glb(after);
    const originals=parts.flatMap(i=>base.meshes[i].primitives);
    const [replacement]=next.meshes[0].primitives;
    const candidate=read(next,replacement);
    for(let axis=0;axis<3;axis++){
      const minimum=Math.min(...originals.map(part=>read(base,part).min[axis]));
      const maximum=Math.max(...originals.map(part=>read(base,part).max[axis]));
      assert.ok(candidate.min[axis]>=minimum-1e-6,after);
      assert.ok(candidate.max[axis]<=maximum+1e-6,after);
    }
    assert.ok(candidate.count<originals.reduce((sum,p)=>sum+base.accessors[p.indices].count,0),after);
    assert.equal(next.meshes[0].primitives.length,1);
  }
  assert.deepEqual(objectArt(''),{pine:'q2',rock:true,finish:true,q2:true,rockMaps:true});
  assert.deepEqual(objectArt('?artq2=0'),{pine:'q',rock:true,finish:true,q2:false,rockMaps:false});
  assert.deepEqual(objectArt('?artq2RockPbr=0'),{pine:'q2',rock:true,finish:true,q2:true,rockMaps:false});
  for(const query of ['?artq=0','?artqProps=0']){
    assert.deepEqual(objectArt(query),{pine:'hybrid',rock:false,finish:true,q2:false,rockMaps:false});
  }
});

test('ART-Q2 preserves the needle geometry and limits new rock triangles to the weathering budget',()=>{
  const geometryBytes=(name)=>{
    const data=glbBytes(name);
    const header=glb(name);
    const image=header.bufferViews[header.images[0].bufferView];
    const start=28+data.readUInt32LE(12);
    return data.subarray(start,start+image.byteOffset);
  };
  assert.deepEqual(geometryBytes('pine-canopy-q'),geometryBytes('pine-canopy-q2'));
  const old=glb('rock-q'), next=glb('rock-q2');
  assert.equal(old.accessors[old.meshes[0].primitives[0].attributes.POSITION].count/3,101);
  assert.equal(next.accessors[next.meshes[0].primitives[0].attributes.POSITION].count/3,129);
});

test('the Three raycaster still reaches the invisible instanced canopy used for selection',()=>{
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),1);
  mesh.visible=false;
  mesh.setMatrixAt(0,new THREE.Matrix4());
  mesh.updateMatrixWorld();
  const cast=new THREE.Raycaster(new THREE.Vector3(0,0,3),new THREE.Vector3(0,0,-1));
  assert.equal(cast.intersectObject(mesh)[0]?.instanceId,0);
});
