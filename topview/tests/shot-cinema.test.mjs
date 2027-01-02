import test from 'node:test';import assert from 'node:assert/strict';
import {brink,expiry,flightFrame,settle,shotPace} from '../src/shot-cinema.mjs';
import {RESULT} from '../src/shot-director.mjs';

test('the followed shot slows for the blow and is back to full pace while the result is shown',()=>{
  const shot={option:'chase',phase:'chase',clock:.6,near:true};
  for(let i=0;i<40;i++)shotPace(shot,1/60);
  assert.ok(shot.pace<.5);
  Object.assign(shot,{phase:'after',slow:true,near:false,stay:0});
  // The result is counted in slowed time and seen for about half a second.
  let seconds=0,left=RESULT.plain;while(left>0){left-=shotPace(shot,1/60)/60;shot.stay+=1/60;seconds+=1/60;}
  assert.ok(seconds>.35&&seconds<=.7,String(seconds));
  for(let i=0;i<40;i++){shotPace(shot,1/60);shot.stay+=1/60;}
  assert.ok(shot.pace>.97);
});
test('a volley, a gathering or a wave is never slowed while the rest is on its way',()=>{
  for(const phase of ['stand','after'])assert.equal(shotPace({option:'chase',phase,clock:.6,near:false,slow:false,stay:0},1/60),1);
});
test('a near miss cannot hold time back for long',()=>{
  const shot={option:'chase',phase:'chase',clock:.6,near:true};
  for(let i=0;i<180;i++)shotPace(shot,1/60);
  assert.ok(shot.pace>.95);
});
test('other views, a character in flight and reduced motion keep ordinary time',()=>{
  for(const extra of [{option:'tactical'},{followActor:true},{plain:true}])
    assert.equal(shotPace({option:'chase',phase:'after',slow:true,stay:0,...extra},1/60),1);
});
test('the coming hit is found on bodies and ground, and only just before it',()=>{
  const point={x:0,y:0,z:2,vx:20,vy:0,vz:0},none=()=>null;
  assert.ok(Math.abs(brink(point,{sweep:none,bodies:[{x:4,y:.2,z:2,reach:.6}]})-.2)<.01);
  assert.equal(brink(point,{sweep:none,bodies:[{x:20,y:0,z:2,reach:.6},{x:-3,y:0,z:2,reach:.6},{x:4,y:3,z:2,reach:.6}]}),null);
  assert.ok(brink(point,{sweep:()=>({t:.5}),bodies:[]})>0);
});
test('the lens opens out over the flight and looks down on the fall',()=>{
  const start=flightFrame({clock:.05,speed:20,vx:18,vy:0,vz:8}),fall=flightFrame({clock:1.4,speed:22,vx:18,vy:0,vz:-13});
  assert.ok(fall.back>start.back&&fall.rise>start.rise);
});
test('the watcher arrives without a jerk',()=>{
  const state={at:{x:0,y:0,z:0},v:{x:8,y:0,z:0}},goal={x:3,y:0,z:0};let last=0,jump=0;
  for(let i=0;i<240;i++){const x=settle(state,goal,1/60,4).x;jump=Math.max(jump,Math.abs(x-last));last=x;}
  assert.ok(Math.abs(last-3)<.01&&jump<.2);
});
test('a flight that ends by its own clock is foreseen, and one without a clock never is',()=>{
  assert.ok(Math.abs(expiry({mode:'spiritConverge',planar:{mode:'spiritConverge',seconds:1.1},flightAge:.4})-.7)<1e-9);
  assert.equal(expiry({mode:'arrow'}),Infinity);
  // A plan left over from before the shot changed its way of flying says nothing.
  assert.equal(expiry({mode:'spiritConverge',planar:{mode:'arrow',seconds:1}}),Infinity);
});
