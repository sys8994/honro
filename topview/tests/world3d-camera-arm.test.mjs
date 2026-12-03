import assert from 'node:assert/strict';
import test from 'node:test';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {artilleryArm,cameraArm} from '../src/world3d-view.mjs';
import {createCameraCutaway} from '../src/world3d-camera-cutaway.mjs';
import {THREE} from '../characters/world-api.mjs';

function field(surfaces){
  return buildWorldCollision({bounds:[0,0,10,10],collision:{version:1,surfaces}});
}
const floor={id:'floor',kind:'ground',landable:true,points:[0,0,0,10,0,0,0,10,0]};
const wall=x=>({id:'cliff',kind:'cliff',landable:false,points:[x,0,0,x,10,0,x,0,8,x,10,0,x,10,8,x,0,8]});

test('rear and chase eyes can cross a field edge or corner',()=>{
  const collision=field([floor]), engine={sweepTerrain:collision.sweep};
  const start={x:.8,y:.65,z:1.35};
  for(const arm of [4.75,8.075,3.05]){
    const eye=cameraArm(engine,start,-Math.PI*.75,arm,.65,1.45,1.1);
    assert.ok(eye.x<0&&eye.z<0);
  }
  assert.ok(cameraArm(engine,start,0,4.75,.65,1.45,1.45).z>start.y);
  assert.ok(cameraArm(engine,start,Math.PI/2,4.75,0,1.45,1.45).x>start.x);
  assert.equal(collision.support(-1,-1),undefined);
  assert.equal(cameraArm(engine,start,NaN,4.75,.65,1.45,1.45),null);
});

test('real cliffs still shorten the arm or block an unsafe eye',()=>{
  const start={x:2,y:3,z:1.35};
  const near=field([floor,wall(2.6)]),far=field([floor,wall(5)]);
  assert.equal(cameraArm({sweepTerrain:near.sweep},start,Math.PI/2,4.75,0,1.45,1.45),null);
  const eye=cameraArm({sweepTerrain:far.sweep},start,Math.PI/2,4.75,0,1.45,1.45);
  assert.ok(eye.x>4&&eye.x<4.74);
});

test('rear view prefers a cleared shoulder and can use a render-only eye beyond a close cliff',()=>{
  const start={x:2,y:3,z:1.35},yaw=Math.PI/2,arms=[[4.75,.5,1.45],[4.75,-3,2.1]];
  const shortWall={...wall(2.6),points:[2.6,0,0,2.6,2.88,0,2.6,0,8,2.6,2.88,0,2.6,2.88,8,2.6,0,8]};
  const corner=field([floor,shortWall]);
  const clear=artilleryArm({sweepTerrain:corner.sweep},start,yaw,arms,1.45);
  assert.ok(clear.safe.z>start.y&&clear.safe.y>clear.preferred.y);

  const near=field([floor,wall(2.6)]);
  const fallback=artilleryArm({sweepTerrain:near.sweep},start,yaw,arms,1.45);
  assert.equal(fallback.safe,null);
  const end={x:fallback.preferred.x,y:fallback.preferred.z,z:fallback.preferred.y};
  assert.equal(near.sweep(start,end).id,'cliff');
  assert.ok(end.x>2.6);
});

test('the cutaway leaves the actor floor, forward terrain and off-axis instances opaque',()=>{
  const mask=createCameraCutaway();
  const eye=new THREE.Vector3(0,2,-5),target={point:new THREE.Vector3(0,1.35,0),floor:.12,yaw:Math.PI};
  mask.update(eye,target,1,1,.2,false);
  assert.ok(mask.faded(0,1.6,-2));
  for(const [x,y,z] of [[0,0,-2],[0,1.4,.3],[0,2,-6],[3,1.6,-2]])assert.equal(mask.faded(x,y,z),false);
  mask.update(eye,target,1,0,.2,false);
  assert.equal(mask.faded(1.35,2,-4.6),false);
  mask.update(eye,null);
  assert.equal(mask.faded(0,1.6,-2),false);
});
