import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE} from '../characters/world-api.mjs';
import {worldPropBatches} from '../src/world3d-prop-batches.mjs';

const wood=new THREE.MeshStandardMaterial({name:'A2_wood',vertexColors:true}),clay=new THREE.MeshStandardMaterial({name:'A2_clay'});
wood.userData.gather=clay.userData.gather=true;
const part=(name,material,size,depth=1)=>{
  const model=new THREE.Mesh(new THREE.BoxGeometry(...size,depth,depth,depth),material);
  model.name=name;model.updateMatrixWorld(true);
  return {model,material};
};
const house=(size,detail)=>{
  const tiers=[[part('body',wood,size,detail),part('body 2',clay,size),part('roof',wood,[size[0],.3,size[2]])],[part('body',wood,size),part('roof',wood,[size[0],.3,size[2]])]];
  tiers.pixels=[40];
  return tiers;
};
const kinds={a:house([4,3,3],3),b:house([6,5,3],4),c:house([3,2,2],2)};
const describe=(map,terrain,{asset,x,y,turn=0})=>({transform:{key:asset,at:new THREE.Vector3(x,0,y),yaw:turn,scale:[1,1,1]},tiers:kinds[asset],shadow:kinds[asset][1]});
const lens=(x=0,z=30,to=0)=>{const c=new THREE.PerspectiveCamera(50,1.6,.1,300);c.position.set(x,8,z);c.lookAt(to,2,0);c.updateMatrixWorld();c.updateProjectionMatrix();return c;};
const lots=group=>group.children.filter(m=>m.isBatchedMesh);
const draw=(group,camera)=>{for(const m of lots(group))m.onBeforeRender({getRenderTarget:()=>null},null,camera);return Object.fromEntries(lots(group).map(m=>[m.material.name,m._multiDrawCount]));};
const drawn=mesh=>[...mesh._indirectTexture.image.data.subarray(0,mesh._multiDrawCount)];
const at=(mesh,id)=>new THREE.Vector3().setFromMatrixPosition(mesh.getMatrixAt(id,new THREE.Matrix4()));

test('different houses of one material go out together, nearest first, and keep tiers, casters and edits',async()=>{
  const group=new THREE.Group(),props=worldPropBatches(group,describe,{shadows:true}),terrain={};
  const rows=[{id:'1',asset:'a',x:0,y:0},{id:'2',asset:'b',x:9,y:-4},{id:'3',asset:'c',x:-8,y:4},{id:'4',asset:'a',x:0,y:200}];
  const map={cell:1,objects:rows};
  await props.setMap(map,terrain);
  const camera=lens();
  props.updateCamera(camera,800);
  assert.equal(lots(group).length,2);
  // Three stand in sight (the fourth is behind the lens): body and roof of each in wood, one wall each in clay.
  assert.deepEqual(draw(group,camera),{A2_wood:6,A2_clay:3});
  const woods=lots(group).find(m=>m.material.name==='A2_wood');
  assert.deepEqual(drawn(woods).map(id=>at(woods,id).x),[-8,-8,0,0,9,9]);
  // The casters stay draws of their own.
  assert.ok(group.children.some(m=>m.isInstancedMesh&&m.name.endsWith('shadow')));
  // From afar the plain tier: no clay left.
  const far=lens(0,290);
  props.updateCamera(far,200);
  assert.deepEqual(draw(group,far),{A2_wood:8,A2_clay:0});
  props.updateCamera(camera,800);
  // Somebody steps in: the roof is open for the eye.
  props.revealRoom('1',true);
  assert.equal(draw(group,camera).A2_wood,5);
  props.revealRoom('1',false);
  // A wall falls and is gone; a neighbour moves; a new kind arrives.
  props.pose('1',new THREE.Matrix4(),true,false,false,true);
  assert.equal(draw(group,camera).A2_wood,4);
  await props.updateObjects(map,terrain,{upsert:[{...rows[1],x:5}],remove:['3']});
  assert.deepEqual(drawn(woods).length&&draw(group,camera),{A2_wood:2,A2_clay:1});
  assert.ok(drawn(woods).every(id=>at(woods,id).x===5));
  props.dispose();
  assert.equal(lots(group).length,0);
});

test('things set out by the dozen stay instances, and burnt timber keeps its stain',async()=>{
  const group=new THREE.Group(),props=worldPropBatches(group,describe,{shadows:true});
  const many=Array.from({length:30},(_,i)=>({id:'m'+i,asset:'c',x:i*3-45,y:0}));
  await props.setMap({cell:1,objects:[...many,{id:'h',asset:'a',x:0,y:6}]},{});
  const camera=lens();
  props.updateCamera(camera,800);
  assert.deepEqual(draw(group,camera),{A2_wood:2,A2_clay:1});
  assert.ok(group.children.some(m=>m.isInstancedMesh&&!m.name.endsWith('shadow')&&m.count>4));
  props.scorch('h','oil');
  const woods=lots(group).find(m=>m.material.name==='A2_wood'),colour=new THREE.Color();
  woods.getColorAt(drawn(woods)[0],colour);
  assert.ok(colour.r<.9);
  props.dispose();
});
