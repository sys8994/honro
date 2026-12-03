import assert from 'node:assert/strict';
import test from 'node:test';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {cameraArm,rearArtilleryEye} from '../src/world3d-view.mjs';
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
  const rear=rearArtilleryEye(engine,start,-Math.PI*.75);
  assert.ok(rear.position.x<0&&rear.position.z<0&&!rear.cutaway);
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

test('rear aim keeps the same lens across obstacles and mirrors only the shoulder offset',()=>{
  const start={x:2,y:3,z:1.35},yaw=Math.PI/2;
  const clear=rearArtilleryEye({sweepTerrain:field([floor]).sweep},start,yaw);
  assert.equal(clear.cutaway,false);
  for(const x of [2.6,5]){
    const near=field([floor,wall(x)]),e={sweepTerrain:near.sweep};
    const right=rearArtilleryEye(e,start,yaw,undefined,'right');
    const left=rearArtilleryEye(e,start,yaw,undefined,'left');
    assert.equal(right.cutaway,true);
    assert.equal(left.cutaway,true);
    assert.deepEqual(right.position,clear.position);
    assert.ok(right.position.x>x);
    assert.equal(left.position.x,right.position.x);
    assert.equal(left.position.y,right.position.y);
    assert.ok(Math.abs(left.position.z+right.position.z-2*start.y)<1e-10);
  }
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
