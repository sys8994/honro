import assert from 'node:assert/strict';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {propShadowLayer,worldPropBatches} from '../src/world3d-prop-batches.mjs';

const part=tier=>{
  const model=new THREE.Mesh(new THREE.BoxGeometry(2,5,2),new THREE.MeshStandardMaterial());
  model.name='Pine tier '+tier;
  return {model,material:model.material};
};
const tiers=[0,1,2,3].map(n=>[part(n)]);
const describe=(map,terrain,row)=>({
  transform:{
    key:'pine',at:new THREE.Vector3(row.x*map.cell,2.5,row.y*map.cell),yaw:0,scale:[1,1,1],
  },
  tiers,shadow:tiers[2],
});
const row=(id,x,y=0)=>({id,asset:'pine_a',x,y});
const map=objects=>({objects,cell:1});

test('incremental slots stay stable, compact cleanly and write only touched ranges',async()=>{
  const group=new THREE.Group(),terrain={};
  const props=worldPropBatches(group,describe);
  const objects=map([row('a',2),row('b',5),row('c',8),row('d',26)]);
  await props.setMap(objects,terrain);
  const [first,otherSector]=group.children;
  assert.deepEqual(first.userData.objectIds,['a','b','c']);
  assert.equal(props.stats().sectors,2);
  first.instanceMatrix.clearUpdateRanges();
  const stamp=props.stats();
  await props.updateObjects(objects,terrain,{upsert:[row('b',6)]});
  assert.equal(group.children[0],first);
  assert.equal(group.children[1],otherSector);
  assert.deepEqual(first.instanceMatrix.updateRanges,[{start:16,count:16}]);
  assert.equal(props.stats().slotWrites-stamp.slotWrites,1);
  first.instanceMatrix.clearUpdateRanges();
  await props.updateObjects(objects,terrain,{remove:['a']});
  assert.deepEqual(first.userData.objectIds,['c','b']);
  assert.deepEqual(first.instanceMatrix.updateRanges,[{start:0,count:16}]);
  const matrix=new THREE.Matrix4();
  first.getMatrixAt(0,matrix);
  assert.equal(matrix.elements[12],8);
  for(let n=0;n<7;n++)await props.updateObjects(objects,terrain,{upsert:[row('n'+n,1+n)]});
  const grown=group.children.find(mesh=>mesh.userData.objectIds.includes('c'));
  assert.deepEqual(grown.userData.objectIds,['c','b','n0','n1','n2','n3','n4','n5','n6']);
  assert.equal(grown.count,9);
  assert.equal(props.stats().meshExpansions,1);
  const ray=new THREE.Ray(new THREE.Vector3(8,2.5,10),new THREE.Vector3(0,0,-1));
  assert.equal(props.pick(ray)?.id,'c');
  assert.equal(props.pick(ray,.1),null);
  assert.ok(props.stats().pickCandidates<props.stats().instances);
  props.dispose();
  assert.equal(group.children.length,0);
});

test('camera scale changes visual LOD and culling with a stable separate shadow caster',async()=>{
  const group=new THREE.Group(),terrain={};
  const props=worldPropBatches(group,describe,{shadows:true});
  await props.setMap(map([row('a',0),row('b',144)]),terrain);
  const casters=group.children.filter(mesh=>mesh.castShadow);
  assert.equal(casters.length,2);
  assert.ok(casters.every(mesh=>mesh.layers.mask===1<<propShadowLayer));
  const camera=new THREE.OrthographicCamera(-20,20,20,-20,.1,200);
  camera.position.set(0,2.5,75);
  camera.lookAt(0,2.5,0);
  props.updateCamera(camera,600);
  assert.deepEqual(props.stats().lodCounts,[1,1,0,0]);
  assert.equal(props.stats().visibleBatches,1);
  camera.zoom=1.5;
  camera.updateProjectionMatrix();
  props.updateCamera(camera,600);
  assert.deepEqual(props.stats().lodCounts,[1,1,0,0]);
  camera.zoom=2;
  camera.updateProjectionMatrix();
  props.updateCamera(camera,600);
  assert.deepEqual(props.stats().lodCounts,[2,0,0,0]);
  assert.ok(casters.every(mesh=>mesh.parent===group));
  const perspective=new THREE.PerspectiveCamera(45,1,.1,200);
  perspective.position.set(0,2.5,105);
  perspective.lookAt(0,2.5,0);
  props.updateCamera(perspective,240);
  assert.deepEqual(props.stats().lodCounts,[1,0,0,1]);
  const ray=new THREE.Ray(new THREE.Vector3(0,2.5,10),new THREE.Vector3(0,0,-1));
  assert.equal(props.pick(ray)?.id,'a');
  let disposedBuffers=0;
  for(const mesh of group.children)mesh.addEventListener('dispose',()=>disposedBuffers++);
  props.releaseGpu();
  assert.equal(disposedBuffers,group.children.length);
  assert.deepEqual(props.stats().lodCounts,[1,0,0,1]);
  assert.equal(props.pick(ray)?.id,'a');
});

test('a structure bounds hit does not block a clear ray through its opening',async()=>{
  const group=new THREE.Group();
  function beam([x,y,z],[w,h,d]){
    const model=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial());
    model.position.set(x,y,z);
    model.updateMatrixWorld(true);
    return {model,material:model.material};
  }
  const gate=[
    beam([-1.6,1.8,0],[.55,3.6,.9]),
    beam([1.6,1.8,0],[.55,3.6,.9]),
    beam([0,3.65,0],[3.75,.55,1.1]),
  ];
  const props=worldPropBatches(group,()=>({
    transform:{key:'ruin_gate',at:new THREE.Vector3(),yaw:0,scale:[1,1,1]},
    tiers:[gate],shadow:gate,
  }));
  await props.setMap(map([{id:'gate',asset:'ruin_gate',x:0,y:0}]),{});
  const ray=new THREE.Ray(new THREE.Vector3(0,1.6,8),new THREE.Vector3(0,0,-1));
  assert.equal(props.pick(ray),null);
  assert.equal(props.stats().pickCandidates,1);
  ray.origin.x=1.6;
  assert.equal(props.pick(ray)?.id,'gate');
  ray.origin.set(0,3.65,8);
  assert.equal(props.pick(ray)?.id,'gate');
});

test('late async completion after scene disposal cannot repopulate a group',async()=>{
  let unblock,started;
  const gate=new Promise(resolve=>{unblock=resolve;});
  const ready=new Promise(resolve=>{started=resolve;});
  const group=new THREE.Group();
  const props=worldPropBatches(group,async(...args)=>{
    started();
    await gate;
    return describe(...args);
  });
  const apply=props.setMap(map([row('a',0)]),{});
  await ready;
  props.dispose();
  unblock();
  await apply;
  assert.equal(props.instances,0);
  assert.equal(group.children.length,0);
});
