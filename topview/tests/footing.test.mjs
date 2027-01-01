// A player on foot: stairs, cracks, corners, falls out of the chapter
// (HPX body plan, "걷는 발"; TERRAIN-PLAY 2026-12-26). The real packet of stage 16.
import test from 'node:test';
import assert from 'node:assert/strict';
import {openStage} from '../tools/check-footing.mjs';

const w=await openStage(16),{u,e}=w,walk=(dx,dy,n)=>{let air=0;for(let i=0;i<n;i++){w.step(dx,dy);if(!u.hpx.ground)air++;}return air;};
const far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

test('the pavilion is climbed and left by plain walking, on the ground all the way',()=>{
  for(const y of [39.1,39.6,39.9]){
    w.put(27.8,y,14);walk(0,0,3);
    assert.equal(walk(-1,0,45),0,'lane '+y);
    assert.ok(Math.abs(w.pos().z-14.3)<.02&&w.pos().x<25.3,JSON.stringify(w.pos()));
  }
  w.put(25,39.6,14.4);walk(1,0,75);
  assert.ok(w.pos().x>27&&w.pos().z<13.7&&u.hpx.ground);
});

test('a stair costs its horizontal metres, as level ground does',()=>{
  const spend=(x,y,z)=>{w.put(x,y,z);const from={...w.pos()},had=u.moveLeft;for(let i=0;i<45;i++){e.walkVector(u,-1,0,1/30);e.stepWorldBodies(1/30);}return (had-u.moveLeft)/far(from,w.pos());};
  assert.ok(Math.abs(spend(27.8,39.6,14)-spend(30,39.6,14))<4);
});

test('a riser higher than a stride stays a wall for the feet and a jump leaves and lands cleanly',()=>{
  // The pavilion's low rail stands 1.1 m over its plinth, under the eaves.
  w.put(27.4,40.6,13.6);walk(-1,0,30);
  assert.ok(w.pos().z<13.8);
  u.moveLeft=900;const foot=w.pos().z;assert.ok(e.worldBodies.jump(u));
  let top=foot;for(let i=0;i<20;i++){w.step(-1,-.2);top=Math.max(top,w.pos().z);}
  walk(0,0,15);
  assert.ok(top>foot+.6,`${foot} -> ${top}`);
  assert.ok(u.hpx.ground&&!u.jumping);
});

test('a jump asked while the feet slip off a stair corner is not lost',()=>{
  for(const y of [39.95,40,40.05]){
    let slipped=0;
    for(let at=8;at<44;at+=3){
      w.put(27.4,y,13.6);walk(-1,0,at);
      if(!u.hpx.ground)slipped++;
      assert.ok(e.worldBodies.canJump(u)&&e.worldBodies.jump(u),y+' tick '+at);
      assert.equal(e.worldBodies.canJump(u),false,'and never twice');
    }
    assert.ok(slipped>0);
  }
});

test('a body squeezed between two stones walks out of them whichever way it is driven',()=>{
  for(let k=0;k<8;k++){
    w.put(25.91,38.96,13.5);walk(0,0,6);
    const from={...w.pos()},a=k*Math.PI/4;walk(Math.cos(a),Math.sin(a),30);
    assert.ok(far(from,w.pos())>.2,'heading '+k*45);
  }
});

test('a leap into the clouds is a real fall, then costs a quarter and ends on the last footing',()=>{
  w.put(28.2,39.6,14);walk(0,0,20);
  for(let i=0;i<600&&!w.world.reachable?.ready;i++)w.step(0,0);
  const safe={...u.hpx.safe},hp=u.hp;
  w.place(36.5,38.3,9);
  let low=Infinity;for(let i=0;i<240;i++){w.step(0,0);low=Math.min(low,w.pos().z);}
  assert.ok(low<safe.z-7,'it falls for real');
  assert.ok(far(w.pos(),safe)<.02&&Math.abs(w.pos().z-safe.z)<.02);
  assert.equal(u.hp,hp-Math.ceil(u.maxHp*.25));
  assert.ok(u.hpx.ground&&!u.jumping&&!e.bodyBusy?.(u));
  u.moveLeft=900;assert.ok(e.worldBodies.jump(u));
  for(let i=0;i<60;i++)w.step(0,0);
  assert.ok(u.hpx.ground&&!u.jumping,'and jumps and lands again');
});

test('an older save that kept the bottom of the clouds as its footing is brought back to the chapter',()=>{
  const p=w.world.support(36.5,42,0);
  w.place(p.x,p.y,p.z);u.hpx.safe={...w.pos()};
  for(let i=0;i<60;i++)w.step(0,0);
  assert.ok(w.world.reachable.holds(w.pos()),JSON.stringify(w.pos()));
  assert.ok(u.hpx.ground&&!u.jumping);
});

test('a planned route and a pushed body take no stair of their own accord',()=>{
  w.put(27.8,39.6,14);
  e.worldBodies.applyImpulse?.(u,{x:-300,y:0,z:0});
  for(let i=0;i<20;i++)w.step(0,0);
  assert.ok(!u.hpx.step);
});

test('a stone flight whose lip stands a finger over the paving is walked up along its whole width',async()=>{
  const hall=await openStage(28);
  for(const x of [65,66,67.3]){
    hall.put(x,44,7.4);for(let i=0;i<3;i++)hall.step(0,0);
    for(let i=0;i<110;i++)hall.step(0,-1);
    assert.ok(hall.pos().z>9&&hall.u.hpx.ground,x+': '+JSON.stringify(hall.pos()));
  }
});

test('low logs laid across a way are stepped over, both ways, without a jump',async()=>{
  const trough=await openStage(18),way=[[62,67.4],[63.2,71],[64.1,74.8],[65,77.3],[66,80.4]];
  for(const line of [way,way.toReversed()]){
    trough.put(line[0][0],line[0][1],trough.pos().z+3);for(let i=0;i<40;i++)trough.step(0,0);
    for(const [x,y] of line.slice(1)){
      for(let i=0;i<150&&Math.hypot(trough.pos().x-x,trough.pos().y-y)>.4;i++){const p=trough.pos(),d=Math.hypot(x-p.x,y-p.y);trough.step((x-p.x)/d,(y-p.y)/d);}
      assert.ok(Math.hypot(trough.pos().x-x,trough.pos().y-y)<=.4,JSON.stringify([x,y,trough.pos()]));
    }
  }
});

test('a log is not stepped over when it is too high or when the ground is gone behind it',async()=>{
  const {createFooting,stepHeight}=await import('../src/hpx-footing.mjs'),shape={radius:.187,high:1.55,origin:{z:0}};
  assert.ok(stepHeight(shape)>.4);
  // A round log from x=1 to x=1.2, `top` high, on ground that lies at `behind` beyond it.
  const step=(top,behind)=>{
    const land=x=>x<1.3?0:behind,support=(x,y,z)=>x>.8&&x<1.4&&top<z?{x,y,z:top,normal:{x:0,y:0,z:1},landable:false}:{x,y,z:land(x),normal:{x:0,y:0,z:1},landable:true};
    const sweep=(s,a,b)=>{for(let i=1;i<=40;i++){const t=i/40,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;if(x>.813&&x<1.387&&z<top)return {t,normal:{x:-1,y:0,z:0},faceNormal:{x:-1,y:0,z:0},landable:false,kind:'prop'};}return null;};
    const feet=createFooting({support,sweep,solid:()=>false,deep:()=>false});
    return feet.stride({ground:{},position:{x:.78,y:0,z:0}},shape,{x:3,y:0},1/30);
  };
  assert.ok(step(.2,0)?.to.x>1.38);
  assert.equal(step(.6,0),null);
  assert.equal(step(.2,-2),null);
});

test('after stopping exactly at the low stone deck rim the motor can start again',()=>{
  w.put(64.99528185063,39.91297490843,12.501);
  walk(0,0,15);
  const start={...w.pos()};
  walk(-1,-.36,20);
  assert.ok(u.hpx.ground&&w.pos().x<64&&w.pos().z>12.5,JSON.stringify([start,w.pos()]));
});
