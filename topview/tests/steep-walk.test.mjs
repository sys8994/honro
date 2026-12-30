import assert from 'node:assert/strict';
import test from 'node:test';
import {loadWorldActors} from '../src/world3d-actors.mjs';
import {ActorMotion} from '../src/character-motion.mjs';

// On a steep way down HPX lets the feet off the ground for a tick or two at
// every other stride. The runner used to freeze, flinch as if struck, stand
// idle and set off again, all within a tenth of a second.
const slope={kind:'ground',surfaceId:'ground',material:'grass',z:0,normal:{x:0,y:.5,z:.866}};
const air=time=>({time,ground:null,airborne:true,flying:false,locomoting:false,forced:false,velocity:{x:0,y:-2,z:-2.2},airAt:time});
const walk=time=>({time,ground:slope,airborne:false,flying:false,locomoting:true,forced:false,velocity:{x:0,y:-2,z:-1.15}});
let World;
test.before(async()=>{
  const fetch=globalThis.fetch;globalThis.fetch=async()=>Response.json({});
  try{World={prototype:Object.getPrototypeOf((await loadWorldActors(new URL('https://fixture.invalid/'),null,[])).create({add(){}},{},{}))};}finally{globalThis.fetch=fetch;}
});
const bridge=(entry,hpx,u={},height=0)=>{World.prototype.bridgeSupport.call({},entry,u,hpx,height);return hpx;};

test('a stride that leaves the slope for an instant stays a stride, its landing too',()=>{
  const entry={},tick=1/30;
  bridge(entry,walk(1));
  for(let i=1;i<4;i++){const hpx=bridge(entry,air(1+i*tick));assert.ok(hpx.locomoting&&hpx.ground&&!hpx.airborne,`tick ${i}`);}
  const down=()=>({...walk(1+4*tick),locomoting:false});
  assert.ok(bridge(entry,down()).locomoting,'the landing tick');
  assert.ok(bridge(entry,down()).locomoting,'the same tick drawn twice');
  assert.equal(bridge(entry,{...down(),time:1+5*tick}).locomoting,false,'a body that then stands, stands');
});
test('a real fall, a jump and a blow are never taken for a stride',()=>{
  const from=()=>{const entry={};bridge(entry,walk(1));return entry;};
  assert.ok(bridge(from(),{...air(1.05),velocity:{x:0,y:-2,z:-4.6}}).airborne,'faster than the slope and a small step');
  assert.ok(bridge(from(),air(1.5)).airborne,'too long');
  assert.ok(bridge(from(),air(1.05),{},.6).airborne,'the ground is far below');
  assert.ok(bridge(from(),{...air(1.05),forced:true}).airborne);
  assert.ok(bridge(from(),{...air(1.05),jump:{at:1.04}}).airborne);
});
test('the legs keep going at the pace of the body while it is off the ground',()=>{
  const entry={},gait=t=>World.prototype.bridgedGait.call({},entry,t);
  bridge(entry,walk(1));gait(1);assert.equal(gait(1.02),0,'on the ground HPX counts');
  bridge(entry,air(1.03));const start=gait(1.03),later=gait(1.06);
  assert.ok(later-start>.05&&later-start<.09,`${later-start}`);
  bridge(entry,walk(1.09));const back=gait(1.09);assert.equal(gait(1.12),back);
});
test('a foot that meets the ground softly is not a blow; a hard or caused one is',()=>{
  const clips={Idle:3,Walk:1,Hurt:.6,Stagger:.6,Fall:.5},motion=new ActorMotion({seolo:{clips,geometry:{}}});
  const pose=impact=>{motion.playerState.clear();
    const u={id:'p',side:0,anim:0,x:0,y:0},hpx={time:1.1,airborne:true,locomoting:false,ground:null,forced:false,velocity:{x:0,y:-1,z:-1},gait:0,
      impact:{at:1.05,sequence:9,normal:{x:0,y:.5,z:.8},before:{x:0,y:-2,z:-1.5},after:{x:0,y:-1.8,z:-1.1},surfaceId:'ground',...impact}};
    return motion.player(u,'seolo',{forward:(x,y)=>({x,y})},1.1,false,'p',null,1,{hpx,time:1.1,yaw:0}).clip;};
  assert.equal(pose({speed:.45}),'Fall');
  assert.equal(pose({speed:3}),'Hurt');
  assert.equal(pose({speed:.45,cause:{owner:'e'}}),'Hurt');
});
