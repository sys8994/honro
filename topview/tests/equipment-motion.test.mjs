import assert from 'node:assert/strict';
import {test} from 'node:test';
import {monsterCore,arena} from '../../tests/monster-effects-helpers.mjs';
const {C}=await monsterCore();
const near=(a,b,t=.001)=>assert.ok(Math.abs(a-b)<t,`${a} vs ${b}`);

test('equipment ground motion retains real XY path, occupancy, and unavailable actor checks',()=>{
  const q=arena(C),{hero:u}=q,at={x:u.x,y:u.y};
  const path=C.gearGroundPath(q.e,u,120,75);
  assert.ok(path.length>2);near(path[0].x,at.x);near(path[0].y,at.y);
  near(path.at(-1).x,at.x+120);near(path.at(-1).y,at.y+75);
  q.place(q.friend,at.x+60,at.y-u.h*.5+37.5);
  assert.equal(C.gearGroundPath(q.e,u,120,75).length,0,'a real actor blocks the swept path');
  for(const flags of [{dead:true},{fixed:true},{eaterCapturedBy:'caster'},{carriedBy:1},{summonFloating:true}]){
    const r=arena(C);Object.assign(r.hero,flags);
    assert.equal(C.gearGroundPath(r.e,r.hero,120,0).length,0);
  }
});

test('equipment path rejects a current CTE collision wall and actual play boundary',()=>{
  const q=arena(C),u=q.hero;
  q.setCover([{id:'wall',kind:'prop',surfaceId:'wall',material:'stone',landable:false,
    points:[6.3,5,0,6.3,9,0,6.3,9,3,6.3,5,0,6.3,9,3,6.3,5,3]}]);
  assert.equal(C.gearGroundPath(q.e,u,120,0).length,0);
  assert.equal(C.gearGroundPath(q.e,u,-800,0).length,0);
});

test('equipment motion advances through HPX, consumes its path, and remains save-valid',()=>{
  const q=arena(C),u=q.hero,from={x:u.x,y:u.y};
  assert.equal(C.gearMove(q.e,u,120,75),true);
  near(u.x,from.x);near(u.y,from.y);
  const points=JSON.parse(JSON.stringify(u.equipmentState.motion.points));
  for(let i=0;i<300&&u.equipmentState.motion;i++)q.e.stepUnits(1/30);
  assert.equal(u.equipmentState.motion,undefined);
  assert.ok(Math.hypot(u.x-from.x,u.y-from.y)>130,'motion really traverses the requested diagonal');
  const requested={x:points.at(-1).x-from.x,y:points.at(-1).y-from.y};
  near((u.y-from.y)/(u.x-from.x),requested.y/requested.x,.02);
  const body=q.e.worldBodies.get(u);
  near(body.position.x*q.world.scale,u.x);
  near(body.position.y*q.world.scale,u.y-u.h*.5);
  const p=C.defaults();p.saved=JSON.parse(JSON.stringify(q.b));
  const restored=C.validate(p).saved;
  assert.ok(restored);near(restored.units.find(v=>v.id===u.id).x,u.x);
});
