import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import test from 'node:test';
import {createWorldCombat,integrateWorld,sweepCapsule} from '../src/world3d-combat.mjs';
import {inverseBallistics} from '../src/inverse-ballistics.mjs';

const near=(actual,expected,margin=1e-9)=>assert.ok(Math.abs(actual-expected)<=margin,{actual,expected});
const vector=(x,y,z)=>({x,y,z});

test('three axes integrate independently including wind, drag and actual gravity',()=>{
  const start=vector(2,3,4),speed=vector(10,-2,6),force=vector(.8,-.2,-9.81);
  const air=integrateWorld(start,speed,force,0,.5);
  near(air.x,7.1);near(air.y,1.975);near(air.z,5.77375);near(air.vz,1.095);
  const full=integrateWorld(start,speed,force,.35,.5);
  const half=integrateWorld(start,speed,force,.35,.25);
  const second=integrateWorld(half,vector(half.vx,half.vy,half.vz),force,.35,.25);
  for(const key of ['x','y','z','vx','vy','vz'])near(full[key],second[key]);
});

test('swept radius finds closest torso and respects a genuine overhead gap',()=>{
  const actor={x:4,y:1,low:.47,high:1.28,radius:.24};
  const hit=sweepCapsule(vector(0,1,.8),vector(21,1,.8),actor,.04);
  assert.ok(hit);
  near(hit.x,3.72);near(hit.t,3.72/21);near(hit.normal.x,-1);
  assert.equal(sweepCapsule(vector(0,1,1.57),vector(21,1,1.57),actor,.04),null);
  const high={...actor,low:2,high:2.8};
  assert.equal(sweepCapsule(vector(0,1,.8),vector(21,1,.8),high,.04),null);
  const descent=sweepCapsule(vector(4,1,3.4),vector(4,1,-.1),actor);
  assert.ok(descent);
  near(descent.z,1.52);near(descent.normal.z,1);
});

test('combat altitude does not alter the inverse mapping of an airborne world position',()=>{
  const packet=JSON.parse(gunzipSync(readFileSync(new URL('../data/cte-act1-01-world3d.json.gz',import.meta.url))));
  const map=cteCampaignMap(packet,packet.campaign.manifest);
  const world=createWorldCombat(map,packet);
  const a=world.toWorld(400,500),b={...a,z:a.z+10};
  assert.deepEqual(world.toLegacy(b),world.toLegacy(a));
  near(world.scale,112.5);
});

test('fixed elevation inverse agrees with the runtime integrator under drag and XY wind',()=>{
  for(const [drag,acceleration,altitude,heading,speed,time] of [
    [0,vector(0,0,-9.81),.32,.21,11,.85],
    [0,vector(0,0,-9.81),.65,-1.4,9,1.3],
    [1e-9,vector(0,0,-9.81),.3,2.8,13,1.2],
    [.32,vector(0,0,-9.81),.4,-2.6,14,1.15],
    [.4,vector(0,3.2,-9.81),.24,.15,15,1.25],
    [.22,vector(3.4,0,-3.8),.25,0,9,.9],
    [.18,vector(-2.4,0,-1.2),-.3,0,8,1.55],
    [.12,vector(.6,-.5,2),-.28,-.8,10,.72],
    [.38,vector(0,0,0),.24,1.5,9,1.3],
  ]){
    const velocity=vector(speed*Math.cos(altitude)*Math.cos(heading),speed*Math.cos(altitude)*Math.sin(heading),speed*Math.sin(altitude));
    let goal=vector(0,0,0),v=velocity;
    for(let i=0;i<120;i++){
      const next=integrateWorld(goal,v,acceleration,drag,time/120);
      goal=vector(next.x,next.y,next.z);v=vector(next.vx,next.vy,next.vz);
    }
    const result=inverseBallistics(goal,acceleration,drag,altitude,speed,speed,2);
    assert.ok(result.solutions.length,{drag,acceleration,goal,altitude,speed,time});
    assert.ok(result.evaluations<=24);
    const [shot]=result.solutions;
    near(shot.time,time,1e-7);
    near(shot.speed,speed,1e-7);
    near(shot.heading,heading,1e-7);
  }
});

test('inverse rejects intercepts beyond time, elevation or speed constraints',()=>{
  const g=vector(0,0,-9.81);
  for(const [goal,drag,angle,lo,hi,time] of [
    [vector(0,0,1),0,.15,5,12,3],
    [vector(2,0,5),.25,.15,5,12,3],
    [vector(2,0,0),.25,.15,5,12,.1],
    [vector(6,0,0),.25,.45,1,2,3],
    [vector(2,0,1),-.25,.15,5,12,3],
    [vector(2,0,1),.25,Math.PI/2,5,12,3],
  ])assert.deepEqual(inverseBallistics(goal,g,drag,angle,lo,hi,time).solutions,[]);
});
