import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {integrateWorld,sweepCapsule} from '../src/world3d-combat.mjs';
import {worldCoordinates} from '../src/world3d-coordinates.mjs';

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
  const read=name=>JSON.parse(readFileSync(new URL('../data/'+name,import.meta.url),'utf8'));
  const map=read('yeonmok.json'),packet=read('yeonmok-world3d.json');
  const world=worldCoordinates(map,packet);
  const a=world.toWorld(400,500),b={...a,z:a.z+10};
  assert.deepEqual(world.toLegacy(b),world.toLegacy(a));
  near(world.scale,112.5);
});
