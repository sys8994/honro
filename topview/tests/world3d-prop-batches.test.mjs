import assert from 'node:assert/strict';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {createCameraCutaway} from '../src/world3d-camera-cutaway.mjs';
import {propShadowLayer,worldPropBatches} from '../src/world3d-prop-batches.mjs';
import {vegetationCoefficients} from '../src/world3d-vegetation-deform.mjs';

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
  const objects=map([row('a',2),row('b',5),row('c',8),row('d',98)]);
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
  const revision=group.userData.shadowRevision;
  assert.ok(revision>0);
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
  const warm=new THREE.Group();
  props.prepareLods(warm,true);
  assert.deepEqual(warm.children.map(mesh=>mesh.material.id),[tiers[2][0].material.id]);
  assert.ok(warm.children.every(mesh=>mesh.count===0));
  const ray=new THREE.Ray(new THREE.Vector3(0,2.5,10),new THREE.Vector3(0,0,-1));
  assert.equal(props.pick(ray)?.id,'a');
  let disposedBuffers=0;
  for(const mesh of group.children)mesh.addEventListener('dispose',()=>disposedBuffers++);
  props.releaseGpu();
  assert.equal(disposedBuffers,group.children.length);
  assert.deepEqual(props.stats().lodCounts,[1,0,0,1]);
  assert.equal(props.pick(ray)?.id,'a');
  assert.equal(group.userData.shadowRevision,revision);
  await props.updateObjects(map([row('a',0)]),terrain,{remove:['b']});
  assert.ok(group.userData.shadowRevision>revision);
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

test('cutaway filters each proxy intersection while still finding subsequent opaque cover',async()=>{
  const group=new THREE.Group();
  const props=worldPropBatches(group,(...args)=>{
    const description=describe(...args);
    return {...description,kind:'rock'};
  });
  await props.setMap(map([row('front',0),row('back',0,-4)]),{});
  const caster=new THREE.Raycaster(new THREE.Vector3(0,2.2,8),new THREE.Vector3(0,0,-1));
  const {ray}=caster;
  assert.equal(props.pick(ray)?.id,'front');
  const exit=props.pick(ray,20,p=>p.z<0);
  assert.equal(exit.id,'front');
  assert.ok(exit.point.z<0);
  assert.equal(props.pick(ray,20,p=>p.z< -2)?.id,'back');
  const visible=hits=>hits.find(hit=>hit.point.z< -2);
  assert.equal(props.visualOccluded(caster,visible,9.5),false);
  assert.equal(props.visualOccluded(caster,visible,20),true);
});

test('deformation updates only touched attributes and survives swap, growth and cutaway LOD transitions',async()=>{
  const group=new THREE.Group(),terrain={};
  const source=tiers[0][0].material;
  const original=source.onBeforeCompile,key=source.customProgramCacheKey();
  source.onBeforeCompile=shader=>{shader.uniforms.sourceHook={value:1};};
  try{
    const props=worldPropBatches(group,(map,terrain,entity)=>({
      ...describe(map,terrain,entity),kind:'pine',coefficients:vegetationCoefficients('pine',entity),
    }),{shadows:true});
    const variant=(n,tint)=>({...row(String(n),n),cteAnchor:{
      vegetationPose:{normal:{x:1,y:0,z:0},embed:.05},
      variation:{profile:'red-pine',version:1,seed:n,strength:1,parameters:{bend:.44,tint}},
    }});
    const objects=map(Array.from({length:8},(_,n)=>variant(n,n*.1)));
    await props.setMap(objects,terrain);
    const install=createCameraCutaway().install;
    props.installCutaway(install);
    const first=group.children.find(mesh=>!mesh.castShadow);
    const shader={vertexShader:'#include <begin_vertex>\n#include <project_vertex>',
      fragmentShader:'#include <color_fragment>\n#include <alphatest_fragment>',uniforms:{}};
    first.material.onBeforeCompile(shader);
    assert.equal(shader.uniforms.sourceHook.value,1);
    assert.match(shader.vertexShader,/honroVegFrame/);
    assert.match(shader.vertexShader,/vCutWorld/);
    assert.match(first.material.customProgramCacheKey(),/vegetation:pine:color\|camera-cutaway/);
    assert.notEqual(first.material,source);
    assert.ok(!source.customProgramCacheKey().includes('camera-cutaway'));
    assert.match(group.children.find(mesh=>mesh.castShadow).customDepthMaterial.customProgramCacheKey(),/vegetation:pine:depth/);

    first.instanceMatrix.clearUpdateRanges();
    const {propDeform,propContact}=first.geometry.attributes;
    propDeform.clearUpdateRanges();
    propContact.clearUpdateRanges();
    await props.updateObjects(objects,terrain,{upsert:[variant(3,-.8)]});
    assert.deepEqual(first.instanceMatrix.updateRanges,[]);
    assert.deepEqual(propDeform.updateRanges,[]);
    assert.deepEqual(propContact.updateRanges,[{start:12,count:4}]);
    assert.equal(propContact.array[15],Math.fround(-.8));
    await props.updateObjects(objects,terrain,{upsert:[variant(8,.7)]});
    const grown=group.children.find(mesh=>!mesh.castShadow);
    assert.notEqual(grown,first);
    assert.equal(grown.material,first.material);
    assert.equal(grown.geometry.getAttribute('position'),first.geometry.getAttribute('position'));
    assert.equal(grown.geometry.attributes.propContact.array[15],Math.fround(-.8));
    await props.updateObjects(objects,terrain,{remove:['0']});
    assert.equal(grown.userData.objectIds[0],'8');
    assert.equal(grown.geometry.attributes.propContact.array[3],Math.fround(.7));

    const camera=new THREE.OrthographicCamera(-30,30,30,-30,.1,200);
    camera.position.set(0,2.5,75);
    camera.lookAt(0,2.5,0);
    props.updateCamera(camera,100);
    const moved=group.children.find(mesh=>!mesh.castShadow&&mesh.count);
    assert.notEqual(moved,grown);
    assert.match(moved.material.customProgramCacheKey(),/\|camera-cutaway/);
    const slot=moved.userData.objectIds.indexOf('3');
    assert.equal(moved.geometry.attributes.propContact.array[slot*4+3],Math.fround(-.8));
    assert.equal(props.stats().deformedInstances,8);
    props.dispose();
  }finally{
    source.onBeforeCompile=original;
    assert.equal(source.customProgramCacheKey(),key);
  }
});

test('a tree that changes its level of detail and comes back keeps its own lean and height on the card',async()=>{
  const group=new THREE.Group(),card=new Map();
  const props=worldPropBatches(group,(map,terrain,entity)=>({
    ...describe(map,terrain,entity),kind:'pine',coefficients:vegetationCoefficients('pine',entity),
  }));
  const tree=(id,x,bend,trunkExtension)=>({...row(id,x),cteAnchor:{
    trunkExtension,variation:{profile:'red-pine',version:1,seed:1,strength:1,parameters:{bend}},
  }});
  await props.setMap(map([tree('near',1,.5,3),tree('far',15,-.3,1)]),{});
  // The card takes a new buffer whole and afterwards only the ranges announced for it.
  function draw(){
    for(const {geometry,count,visible} of group.children)if(visible)for(const name of ['propDeform','propContact']){
      const attribute=geometry.attributes[name];
      let held=card.get(attribute);
      if(!held)card.set(attribute,held={array:attribute.array.slice(),version:attribute.version});
      else if(held.version!==attribute.version){
        for(const {start,count:length} of attribute.updateRanges)held.array.set(attribute.array.subarray(start,start+length),start);
        held.version=attribute.version;
      }
      attribute.onUploadCallback();
      assert.deepEqual([...held.array.subarray(0,count*4)],[...attribute.array.subarray(0,count*4)],name);
    }
  }
  const camera=new THREE.PerspectiveCamera(50,1,.1,400),seen=[];
  // One end, the other end, back again, then both from afar: the first tree
  // enters the second level just before its neighbour leaves it.
  for(const x of [-23,39,-23,-45]){
    camera.position.set(x,2.5,0);camera.lookAt(8,2.5,0);
    props.updateCamera(camera,700);draw();
    seen.push(group.children.filter(m=>m.visible).map(m=>m.userData.objectIds.join('+')+' '+m.name.at(-1)).sort().join(', '));
  }
  assert.deepEqual(seen,['far 1, near 0','far 0, near 1','far 1, near 0','far+near 1']);
  props.dispose();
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

test('a broken instance stays down across LOD and shadow changes until a new battle',async()=>{
  const group=new THREE.Group(),props=worldPropBatches(group,describe,{shadows:true});
  await props.setMap(map([row('pine',0),row('neighbor',4)]),{});
  const camera=new THREE.PerspectiveCamera(45,1,.1,200);
  const tilt=new THREE.Matrix4().makeRotationZ(-1.2);
  const revision=group.userData.shadowRevision;
  props.pose('pine',tilt,true);props.flushMotion();
  assert.ok(group.userData.shadowRevision>revision);
  const entry=props.instance('pine'),seen=new Set(),m=new THREE.Matrix4();
  for(const z of [6,115,6]){
    camera.position.set(0,2.5,z);camera.lookAt(0,2.5,0);
    props.updateCamera(camera,480);seen.add(entry.tier);
    for(const batch of [...entry.visual,...entry.casters]){
      batch.mesh.getMatrixAt(batch.slots.get('pine'),m);
      assert.ok(Math.abs(m.elements[1]+Math.sin(1.2))<1e-6);
    }
  }
  assert.ok(seen.size>1);
  const ray=new THREE.Ray(new THREE.Vector3(0,2.5,10),new THREE.Vector3(0,0,-1));
  assert.ok(!props.pick(ray));
  props.pose('pine',null);props.flushMotion();
  assert.equal(props.pick(ray)?.id,'pine');
  assert.ok(!props.instance('neighbor').delta);
  props.dispose();
});

test('heat stains and settled carbon are local to an instance and follow packed slots',async()=>{
  const group=new THREE.Group(),props=worldPropBatches(group,describe);
  const objects=map([row('a',2),row('b',5),row('c',8)]);
  await props.setMap(objects,{});
  const mesh=group.children[0],color=new THREE.Color();
  const red=i=>{mesh.getColorAt(i,color);return color.r;};
  props.scorch('c','tree');
  assert.equal(red(0),1);assert.equal(red(1),1);assert.ok(red(2)<.6);
  await props.updateObjects(objects,{},{remove:['a']});
  assert.ok(red(0)<.6);assert.equal(red(1),1);
  props.scorch('c',null);
  assert.equal(red(0),1);
  props.pose('c',new THREE.Matrix4(),true,false,true);
  assert.ok(red(0)<.15);assert.equal(red(1),1);
  props.pose('c',null);assert.equal(red(0),1);
  props.dispose();
});

test('replacement debris retires only its source from both passes and a new battle restores it',async()=>{
  const group=new THREE.Group(),props=worldPropBatches(group,describe,{shadows:true});
  await props.setMap(map([row('a',2),row('b',5)]),{});
  const original=props.stats();
  for(let i=0;i<2;i++){
    props.pose('a',null,true,false,false,true);
    props.flushMotion();
    assert.equal(props.stats().triangles,original.triangles/2);
    assert.equal(props.stats().shadowTriangles,original.shadowTriangles/2);
    for(const mesh of group.children)assert.deepEqual(mesh.userData.objectIds,['b']);
    props.scorch('a','tree');
    props.pose('a',null);props.flushMotion();
    assert.equal(props.stats().triangles,original.triangles);
    assert.equal(props.stats().shadowTriangles,original.shadowTriangles);
  }
  props.dispose();
});

test('preparing the deployed LOD materials neither changes slots nor allocates instance uploads',async()=>{
  const group=new THREE.Group(),sample=new THREE.Group();
  const props=worldPropBatches(group,describe);
  await props.setMap(map([row('a',1),row('b',3)]),{});
  const before=props.stats();
  props.prepareLods(sample);
  assert.deepEqual(props.stats(),before);
  assert.deepEqual(sample.children.map(o=>o.material),tiers.map(([part])=>part.material));
  assert.ok(sample.children.every(o=>o.isInstancedMesh&&o.instanceMatrix.array.length===0));
  props.dispose();
});

test('pine colour trims only an invisible suffix for this lens, preserving depth, picking and slots',async()=>{
  const group=new THREE.Group(),parts=[0,1,2,3].map(i=>[part(i)]);
  for(const [p] of parts)p.material.name='RB_bark_pine';
  const props=worldPropBatches(group,(...args)=>({...describe(...args),kind:'pine',tiers:parts,shadow:parts[2]}),{shadows:true});
  await props.setMap(map([row('a',2),row('b',15)]),{});
  const mesh=props.instance('a').visual[0].mesh;
  const camera=new THREE.PerspectiveCamera(45,1,.08,100);
  const renderer={getRenderTarget:()=>null};
  const version=mesh.instanceMatrix.version;
  for(const [x,visible] of [[2,1],[15,2],[-5,0]]){
    camera.position.set(x,2.5,5);
    camera.updateMatrixWorld();
    mesh.onBeforeRender(renderer,group,camera);
    assert.equal(mesh.count,visible);
    mesh.onAfterRender(renderer,group,camera);
    assert.equal(mesh.count,2);
    assert.deepEqual(mesh.userData.objectIds,['a','b']);
    assert.equal(mesh.instanceMatrix.version,version);
  }
  renderer.honroWarmTarget=null;
  mesh.onBeforeRender(renderer,group,camera);
  assert.equal(mesh.count,2);
  mesh.onAfterRender(renderer,group,camera);
  assert.equal(props.pick(new THREE.Ray(new THREE.Vector3(15,2.5,10),new THREE.Vector3(0,0,-1)))?.id,'b');
  props.dispose();
});
