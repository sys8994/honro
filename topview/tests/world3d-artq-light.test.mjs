import assert from 'node:assert/strict';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {createCampfireFlame} from '../src/world3d-artq-effects.mjs';
import {bridgeLantern} from '../src/world3d-artq-light.mjs';
import {dressShrine} from '../src/world3d-artq-shrine.mjs';
import {readWorldLook} from '../src/world3d-look.mjs';

test('ART-Q uses one finite-range shadowed lamp only in the low-light look', ()=>{
  const world=new THREE.Scene();
  const anchor={flame:new THREE.Vector3(20,1.03,14),road:new THREE.Vector3(19.8,0,14.5),scale:[1.18,1.18,1.18]};
  const lamp=bridgeLantern(world,anchor,'shadow',false);
  const clock={entry:()=>({}),minutes:()=>930};
  const scene={reducedMotion:{matches:false}};
  const afternoon=readWorldLook(clock,scene,{round:1},null,true);
  assert.equal(afternoon.minutes,930);
  lamp.update(afternoon.left.practical);
  assert.equal(world.children.length,0);
  const night=readWorldLook(clock,scene,{round:1},'night',true);
  lamp.update(night.left.practical);
  assert.deepEqual(lamp.stats(),{method:'shadow',active:true,lights:1,radius:3.6,shadowSize:256});
  const spot=world.getObjectByName('Bridge lantern local light');
  assert.ok(spot.position.toArray().every(Number.isFinite));
  assert.equal(spot.shadow.autoUpdate,false);
  assert.equal(spot.shadow.needsUpdate,true);
  assert.equal(spot.decay,2);
  lamp.update(0);
  assert.equal(world.children.length,0);
});

test('shrine infill is inside the original frame and remains visual-only', ()=>{
  const scene=new THREE.Scene();
  const at=new THREE.Vector3(16,0,24);
  dressShrine(scene,new Map([['여행자 사당',{transform:{at,scale:[1,1,1],yaw:0}}]]));
  const [infill]=scene.children;
  assert.ok(infill?.isMesh);
  assert.deepEqual(infill.position.toArray(),at.toArray());
  infill.geometry.computeBoundingBox();
  const bounds=infill.geometry.boundingBox;
  assert.ok(bounds.max.z<.86&&bounds.min.z>=.73&&bounds.max.y<2.227&&bounds.min.y>.31);
  assert.equal(new THREE.Raycaster(new THREE.Vector3(16,1.2,28),new THREE.Vector3(0,0,-1))
    .intersectObject(infill).length,0);
});

// The new campfire is the shared ART-Q fold asset, not a billboard or a
// stack of camera-facing sprites. It owns one mesh and one material; the
// clock only evolves rooted tongues and cannot change shadow participation.
test('rest fire uses bounded rooted 3D folds and a persistent non-billboard clock',()=>{
  const {mesh,update}=createCampfireFlame(),g=mesh.geometry,m=mesh.material;
  g.computeBoundingBox();const span=g.boundingBox.getSize(new THREE.Vector3());
  assert(span.x>.40&&span.z>.40&&span.y>.85);
  assert(g.index.count/3<1200&&g.index.count/3>300);
  assert(g.getAttribute('alpha').array.some(value=>value===0));
  assert.equal(mesh.castShadow,false);assert.equal(mesh.receiveShadow,false);
  assert.equal(m.transparent,true);assert.equal(m.depthWrite,false);assert.equal(m.forceSinglePass,true);
  const rotation=mesh.quaternion.clone();update(1.5);assert.equal(m.uniforms.uAge.value,1.5);
  update(27);assert.equal(m.uniforms.uAge.value,27);assert(mesh.visible);
  assert(mesh.quaternion.equals(rotation));assert(!mesh.children.length);
  g.dispose();m.dispose();
});
