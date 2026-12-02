import assert from 'node:assert/strict';
import test from 'node:test';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {cameraArm} from '../src/world3d-view.mjs';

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
