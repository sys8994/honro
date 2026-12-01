import assert from 'node:assert/strict';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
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
