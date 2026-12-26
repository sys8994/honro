// Realtime exploration on the real packet of chapter 15 (REALTIME_EXPLORATION_01).
import test from 'node:test';
import assert from 'node:assert/strict';
import {openStage} from '../tools/check-footing.mjs';
import {C} from './monster-ai-fixture.mjs';
import {Exploration,EXPLORE_STEP,RUN} from '../src/exploration.mjs';
import {cloudTerrace} from '../src/exploration-places.mjs';

const classes=['archer','mage','knight','occultist'],w=await openStage(15),{e,b}=w,M=112.5;
const heroes=[w.u,...classes.slice(1).map(cls=>{
  const u=C.makeUnit(cls,0,w.u.x,w.u.y,{id:'p-'+cls,level:12});
  C.migrateMovementBudget?.(u);b.units.push(u);return u;
})];
let seen=()=>false;
const x=new Exploration(e,{heroes,places:cloudTerrace.places,seen:p=>seen(p)});
const tick=x.tick.bind(x);let slowest=0,planned=0;x.tick=dt=>{const t=performance.now(),plan=[...x.company.values()].some(g=>g.state==='plan');tick(dt);slowest=Math.max(slowest,performance.now()-t);planned+=plan;};
const pos=()=>x.foot(),flat=(a,q)=>Math.hypot(a.x-q.x,a.y-q.y);
const put=(px,py,z)=>{const u=x.active;delete u.hpx;w.world.support(px,py,z);const f=w.world.support(px,py,z);
  e.placeWorldActor(u,{xyz:{x:f.x,y:f.y,z:f.z}},true);u.jumping=false;x.trail.length=0;x.jumpWanted=0;x.input={x:0,y:0};run(.4);};
const run=(seconds,dx=0,dy=0,dt=EXPLORE_STEP,each)=>{
  const n=Math.hypot(dx,dy)||1;x.input={x:dx/n,y:dy/n};
  for(let i=0,k=Math.round(seconds/dt);i<k;i++){x.tick(dt);each?.();}
};
// The road as a player's hand takes it: straight for the next point, always at a run.
const road=[[85,56],[84,52.6],[81.5,50],[78,46.4],[71.5,42.4],[65.2,40],[60.6,38.3],[55.4,37],[46.6,35.6],[43,37.2],[37.9,36.2],[29.6,38],[27.8,39.4]];
function travel(points,dt=EXPLORE_STEP,each){
  let time=0,air=0;
  for(const [px,py] of points)for(let i=0;flat(pos(),{x:px,y:py})>.45;i++){
    if(i*dt>12)return {stuck:[px,py],at:pos()};
    run(dt,px-pos().x,py-pos().y,dt,each);time+=dt;if(!x.active.hpx.ground)air++;
  }
  return {time,air:air*dt};
}

test('the whole road from the crack to the pavilion and back is run without a stop',()=>{
  put(85.6,60,9.98);
  const there=travel(road),back=travel([...road].reverse());
  console.log('  there',there,'back',back,pos());
  assert.ok(!there.stuck&&!back.stuck);
  assert.ok(x.active.moveLeft>1e5,'no budget is spent');
  assert.equal(b.round,1);assert.equal(b.side,0);
});

test('frames of 24 to 144 a second cover the same ground and leap the same arc',()=>{
  const step=EXPLORE_STEP,rows=[];
  for(const fps of [24,30,60,144]){
    put(60,37.8,13);
    const from={...pos()};let acc=0,ticks=0,leap=null,landed=null;
    x.input={x:-1,y:-.1};
    // The game's own loop: real frames, fixed physics.
    for(let t=0;t<2.6;t+=1/fps){
      acc+=1/fps;
      while(acc>=step-1e-9&&ticks<150){if(ticks===48)x.jump();x.tick(step);acc-=step;ticks++;
        if(x.active.jumping&&!leap)leap={...pos()};
        if(leap&&!landed&&!x.active.jumping)landed={...pos()};
      }
    }
    while(ticks<150){x.tick(step);ticks++;}
    rows.push({fps,run:flat(from,pos()),leap:flat(leap,landed)});
  }
  console.log('  ',rows);
  for(const row of rows){assert.ok(Math.abs(row.run-rows[0].run)<.02);assert.ok(Math.abs(row.leap-rows[0].leap)<.02);}
});

test('four people change in a run, a leap and a standstill without a mark on the body',()=>{
  const track=change=>{
    put(60,37.8,13);const rows=[];
    for(let i=0;i<150;i++){
      x.input=i<120?{x:-1,y:-.1}:{x:0,y:0};
      if(i===40)x.jump();
      if(change&&i%7===3)assert.ok(x.switchTo(classes[(classes.indexOf(x.active.cls)+1)%4]));
      x.tick();rows.push({...pos(),jumping:x.active.jumping,vx:x.active.hpx.velocity.x});
      assert.equal(heroes.filter(u=>!u.honroVisualOnly).length,1);
      assert.equal(heroes.filter(u=>u.hpx).length,1);
    }
    return rows;
  };
  x.switchTo('archer');
  const one=track(false),four=track(true);
  const apart=Math.max(...one.map((p,i)=>Math.hypot(p.x-four[i].x,p.y-four[i].y)));
  console.log('   furthest apart',apart.toFixed(3),'m');
  // How high each of them leaps is his own, so a landing may come a step
  // sooner; the ground covered is the same.
  assert.ok(apart<.15);
  assert.ok(four.some(p=>p.jumping)&&!four.at(-1).jumping);
});

test('the narrow bridge is turned about on, and an exchange there keeps its floor',()=>{
  put(63,39.2,13);
  for(let i=0;i<8;i++){run(.35,i%2?1:-1,i%2?.36:-.36);x.switchTo(classes[i%4]);run(.02);}
  assert.ok(x.active.hpx.ground&&pos().z>11.8,JSON.stringify(pos()));
});

test('a fall into the clouds is a real fall and ends on the last footing, unhurt',()=>{
  put(43.4,37,13);run(3);
  const safe={...pos()};
  x.active.hpx.position={x:36.5,y:44,z:9};x.active.hpx.ground=null;
  let low=Infinity;run(5,0,0,EXPLORE_STEP,()=>{low=Math.min(low,pos().z);});
  assert.ok(low<5&&flat(pos(),safe)<.05,JSON.stringify({low,at:pos(),safe}));
  assert.equal(x.active.hp,x.active.maxHp);
});

test('others come by the same road, stand by, never hold the player up, and go unseen',()=>{
  for(const u of heroes)if(u!==x.active)u.honroVisualOnly=true;
  x.company.clear();x.dwell.clear();x.nextGuest=0;
  put(71,41.6,12.9);
  travel(road.slice(5,10));run(14);
  assert.equal(x.company.size,cloudTerrace.places[0].after.length);
  for(const [u,guest] of x.company){
    console.log('  ',u.cls,guest.state,guest.arrived,flat(x.foot(u),guest.spot).toFixed(2));
    assert.ok(guest.arrived&&flat(x.foot(u),guest.spot)<.6,u.cls);
  }
  console.log('   slowest step',slowest.toFixed(1),'ms, steps spent looking for a road',planned);
  // Through them and back.
  const [first]=x.company.keys(),at={...x.foot(first)};
  assert.ok(!travel([[at.x,at.y],[43,37.2]]).stuck);
  // One in sight is taken where he stands; the other stays behind as company.
  const was=x.active,there={...x.foot(first)};
  seen=()=>true;assert.ok(x.switchTo(first.cls));seen=()=>false;
  assert.equal(x.active,first);assert.ok(flat(pos(),there)<.01);
  assert.ok(x.company.has(was)&&!x.company.has(first)&&!was.honroVisualOnly);
  run(1,0,-1);assert.ok(flat(pos(),there)>1);
  travel([[46.6,35.6],[55.4,37],[60.6,38.3],[65.2,40],[71,41.6]]);run(2);
  assert.equal(x.company.size,0);
  assert.equal(heroes.filter(u=>!u.honroVisualOnly).length,1);
});

test('the pavilion has its own company, and a second visit starts over',()=>{
  travel(road.slice(5));run(16);
  const here=[...x.company].filter(([,g])=>g.place.id==='pavilion');
  assert.equal(here.length,cloudTerrace.places[1].after.length);
  for(const [u,guest] of x.company){console.log('  ',u.cls,guest.state,guest.arrived,flat(x.foot(u),guest.spot).toFixed(2));assert.ok(guest.arrived&&flat(x.foot(u),guest.spot)<.6,u.cls);}
});
