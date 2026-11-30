import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {advanceRicochet,bandContact,tetraContact,validTetra} from '../src/world3d-skill-geometry.mjs';

const q=(x,y,z)=>({x,y,z});
const quad=(a,b,c,d)=>[a,b,c,a,c,d].flatMap(({x,y,z})=>[x,y,z]);
const wall=(x,id)=>({id,kind:'wall',landable:false,
  points:quad(q(x,-4,0),q(x,4,0),q(x,4,3),q(x,-4,3))});
const collision=(...surfaces)=>buildWorldCollision({bounds:[-20,-10,20,10],collision:{version:1,surfaces}});

test('a narrow corridor allows all distance-budget reflections without vertical drift',()=>{
  const world=collision(wall(-.6,'west'),wall(.6,'east'));
  let at={...q(0,0,.9),vx:15,vy:0,vz:0},done=false,reflections=0;
  const state={distance:15.7,travelled:0,vertices:[q(0,0,.9)]};
  for(let i=0;i<40&&!done;i++){
    const step=advanceRicochet(state,at,.08,world,()=>reflections++);
    assert.equal(step.invalid,false);
    at=step.at;done=step.done;
    assert.equal(at.z,.9);assert.equal(at.vz,0);assert.equal(Math.abs(at.vx),15);
  }
  assert.equal(done,true);
  assert.ok(reflections>12);
  assert.ok(Math.abs(state.travelled-state.distance)<1e-7);
});

test('the return line resumes beyond a solid slab and applies the launch height band',()=>{
  const slab=collision(wall(-.5,'slab'),wall(.5,'slab'),{id:'slab',kind:'wall',landable:false,
    points:quad(q(-.5,-4,2),q(.5,-4,2),q(.5,4,2),q(-.5,4,2))});
  const sections=slab.freeSegments(q(3,0,.9),q(-3,0,.9));
  assert.deepEqual(sections.map(row=>row.map(p=>p.x)),[[3,.5],[-.5,-3]]);
  const shape=(x,low=.1)=>({x,y:0,low,high:low+1,radius:.15,grounded:true});
  assert.ok(bandContact(sections,shape(-1),0,.3,()=>true));
  assert.equal(bandContact(sections,shape(0),0,.3,()=>true),false);
  assert.equal(bandContact(sections,shape(-1,1.5),0,.3,()=>true),false);
  assert.equal(bandContact(sections,shape(-1),0,.3,()=>false),false);
});

test('tetrahedral edges outrank finite faces and do not fill the interior',()=>{
  const shape={vertices:[q(0,0,0),q(4,0,0),q(0,4,0),q(0,0,4)],edgeWidth:.36,faceWidth:.24};
  const hit=(x,y,z)=>tetraContact(shape,{x,y,low:z,high:z,radius:.035},()=>true);
  assert.ok(validTetra(shape.vertices));
  assert.equal(hit(1,0,0),1);
  assert.equal(hit(.02,.02,.02),1);
  assert.equal(hit(1,1,.07),.45);
  assert.equal(hit(.75,.75,.75),0);
  assert.equal(hit(3,3,0),0);
  assert.equal(validTetra([q(0,0,0),q(1,0,0),q(0,1,0),q(2,2,0)]),false);
});
