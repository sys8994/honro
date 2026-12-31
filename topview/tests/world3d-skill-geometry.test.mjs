import {wavePlan,waveSlices,waveShellSlices,directionFrame as waveFrame} from '../src/world3d-skill-geometry.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {advanceRicochet,curveContact,tetraContact,validTetra} from '../src/world3d-skill-geometry.mjs';

const q=(x,y,z)=>({x,y,z});
const quad=(a,b,c,d)=>[a,b,c,a,c,d].flatMap(({x,y,z})=>[x,y,z]);
const wall=(x,id)=>({id,kind:'wall',landable:false,
  points:quad(q(x,-4,0),q(x,4,0),q(x,4,3),q(x,-4,3))});
const collision=(...surfaces)=>buildWorldCollision({bounds:[-20,-10,20,10],collision:{version:1,surfaces}});

test('three-dimensional flight resolves exactly N real reflections and preserves their velocity receipts',()=>{
  const world=collision(wall(-.6,'west'),wall(.6,'east'));
  for(const count of [1,2,3]){
    let at={...q(0,0,1.2),vx:15,vy:0,vz:2},motion;
    const state={version:3,travelled:0,reflectionCount:count};
    for(let tick=0;tick<100&&!motion?.done;tick++){
      motion=advanceRicochet(state,at,1/30,world);
      assert.equal(motion.invalid,false);assert.equal(motion.expired,false);
      at=motion.at;
    }
    assert.equal(motion.done,true);
    assert.equal(state.reflections.length,count);
    assert.ok(state.terminalContact,'N+1 terminal contact must exist');
    assert.ok(state.terminalContact.time>=state.reflections.at(-1).time);
    assert.ok(state.samples.length>count+2);
    assert.ok(Math.abs(at.z-1.2)>.001);
    for(const {normal,incoming,outgoing} of state.reflections){
      const dot=incoming.x*normal.x+incoming.y*normal.y+incoming.z*normal.z;
      for(const axis of ['x','y','z'])assert.ok(Math.abs(outgoing[axis]-(incoming[axis]-2*dot*normal[axis]))<1e-9);
    }
  }
});

test('legacy v2 range expiry cannot trigger an attack; new casts have no distance expiry',()=>{
  const state={version:2,distance:.25,travelled:0,reflectionCount:1};
  const step=advanceRicochet(state,{...q(0,0,2),vx:15,vy:0,vz:0},1/30,collision(wall(10,'far')));
  assert.equal(step.done,false);assert.equal(step.expired,true);
  assert.equal(state.reflections.length,0);
  assert.ok(step.at.z<2);
  const live={version:3,travelled:0,reflectionCount:1};
  const flight=advanceRicochet(live,{...q(0,0,2),vx:15,vy:0,vz:0},1/30,collision(wall(10,'far')));
  assert.equal(flight.expired,false);assert.equal(flight.done,false);
  assert.ok(live.travelled>.25);
});

test('a floor contact reflects vertical velocity and finite elevated surfaces keep their true normal',()=>{
  const floor={id:'floor',kind:'ground',landable:true,
    points:quad(q(-10,-10,0),q(10,-10,0),q(10,10,0),q(-10,10,0))};
  const world=collision(floor),state={version:3,travelled:0,reflectionCount:1};
  let at={...q(0,0,1),vx:3,vy:0,vz:-2},motion;
  for(let i=0;i<60&&!motion?.done;i++){
    motion=advanceRicochet(state,at,1/30,world);at=motion.at;
    assert.equal(motion.invalid,false);
  }
  assert.equal(motion.done,true);
  assert.ok(Math.abs(at.z)<1e-7);
  assert.ok(state.reflections[0].incoming.z<0&&state.reflections[0].outgoing.z>0);
  assert.ok(state.terminalContact.incoming.z<0);
});

test('curved path contact differs from its chord and the straight return retains real occlusion',()=>{
  const arc=Array.from({length:41},(_,i)=>q(i/10,0,1+.4*i/10-.1*(i/10)**2));
  const segments=arc.slice(1).map((p,i)=>[arc[i],p]);
  const actor=(x,z)=>({x,y:0,low:z,high:z,radius:.025});
  assert.equal(curveContact(segments,actor(2,1.4),.1,()=>true),true);
  assert.equal(curveContact([[arc[0],arc.at(-1)]],actor(2,1.4),.1,()=>true),false);
  assert.equal(curveContact(segments,actor(2,1),.1,()=>true),false);
  assert.equal(curveContact(segments,actor(2,1.4),.1,()=>false),false);
  const slab=collision(wall(-.5,'slab'),wall(.5,'slab'),{id:'slab',kind:'wall',landable:false,
    points:quad(q(-.5,-4,2),q(.5,-4,2),q(.5,4,2),q(-.5,4,2))});
  const sections=slab.freeSegments(q(3,0,.9),q(-3,0,.9));
  assert.deepEqual(sections.map(row=>row.map(p=>p.x)),[[3,.5],[-.5,-3]]);
  assert.equal(curveContact(sections,actor(-1,.9),.3,()=>true),true);
  assert.equal(curveContact(sections,actor(0,.9),.3,()=>true),false);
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


test('M11 ordinary flat-ground low/high power and high aim reach the second real contact',()=>{
  const floor={id:'floor',kind:'ground',landable:true,points:quad(q(-90,-90,0),q(90,-90,0),q(90,90,0),q(-90,90,0))};
  const world=buildWorldCollision({bounds:[-90,-90,90,90],collision:{version:1,surfaces:[floor]}});
  for(const speed of [6,15])for(const angle of [-30,0,13,40]){
    let at={...q(0,0,.9),vx:speed*Math.cos(angle*Math.PI/180),vy:0,vz:speed*Math.sin(angle*Math.PI/180)},motion;
    const state={version:3,travelled:0,reflectionCount:1};
    const contacts=[];
    for(let i=0;i<360&&!motion?.done;i++){
      motion=advanceRicochet(state,at,1/30,world,h=>contacts.push(h));at=motion.at;
      assert.equal(motion.invalid,false);assert.equal(motion.expired,false);
    }
    assert.equal(motion.done,true,`${speed}/${angle}`);assert.equal(contacts.length,2);assert.equal(state.reflections.length,1);
    assert.equal(contacts[1].terminal,true);assert.ok(state.terminalContact.incoming.z<0);
    assert.ok(Math.abs(at.z)<1e-6);
  }
});


test('wave front duration depends on XYZ distance, not path sampling density; all geometry advances on the same 50m/s clock',()=>{
  const a={x:0,y:0,z:0},b={x:3,y:0,z:4},c={x:6,y:0,z:8};
  const coarse={kind:'ricochet',width:.3,outbound:[[a,c]],returning:[[c,a]]};
  const fine={...coarse,outbound:[[a,b],[b,c]]};
  assert.ok(Math.abs(wavePlan(coarse).duration-.4)<1e-8);
  assert.equal(wavePlan(fine).duration,wavePlan(coarse).duration);
  const rows=waveSlices(fine,.05,.15);assert.equal(rows.length,2);
  assert.deepEqual(rows[0].a,{x:1.5,y:0,z:2});
  assert.deepEqual(rows[1].b,{x:4.5,y:0,z:6});
  assert.ok(waveSlices(fine,.2,.3).every(r=>r.group==='returning'));
  const ring={kind:'ringShell',at:a,radius:5,yaw:Math.PI,pitch:.25,startAngle:0,frame:waveFrame({x:1,y:0,z:0})};
  // 동심파는 중심에서 껍질까지 부풀고, 원호파는 가운데에서 양끝으로 번진다.
  assert.ok(Math.abs(wavePlan(ring).duration-5/18)<1e-8);
  const arc={...ring,kind:'arcShell'};
  assert.ok(Math.abs(wavePlan(arc).duration-Math.PI/10)<1e-8);
  assert.equal(waveShellSlices(arc,0,.05).length,2);
});
