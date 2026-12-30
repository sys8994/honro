// The first pass: felled logs an arrow lets go, and the lamps that heal.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import catalog from '../editable/terrain/doodads.json' with {type:'json'};
import {PASS} from '../src/rebirth/m1/pass.mjs';
import {hasLamps,lampCount,lampLit,LAMP_REACH,litLamps,logDamage,placeLamps,restingLogs,rollingLogs} from '../src/rebirth/m1/pass-rules.mjs';

const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};
const pile=PASS.logs[0]?.id,[near,far]=PASS.lamps.map(l=>l.id),STEP=1/30;

// A pad with the stack, a slope down to the east, a flat, and a drop at x=32.
function field(units,{place=true}={}){
  const width=40,height=18,source=createMap({width,height,cellMeters:1,material:'path'});
  for(let y=0;y<=height;y++)for(let x=0;x<=width;x++)
    source.terrain.heights[y*(width+1)+x]=x<=9?8:x<=23?8-(x-9)*.38:x<=31?2.68:-6;
  if(place)source.entities.push({kind:'doodad',id:pile,asset:'log-pile',x:7,y:9,surfaceId:'ground',rotation:Math.atan2(1,0)},
    {kind:'doodad',id:near,asset:'pass-lamp',x:4,y:4,surfaceId:'ground'},{kind:'doodad',id:far,asset:'pass-lamp',x:4,y:15,surfaceId:'ground'});
  const packet=buildCtePacket(source,catalog),map=cteRuntimeMap(packet),w=createWorldCombat(map,packet);
  const space=terrainSpace(map,w),Engine=spatialEngine(C,space,{},w);
  const cast=units.map(({id,side=1,x,y=9,hp=2000,cls=side?'knight':'archer'})=>{
    const floor=w.movement.surfaceAt(x,y),loc=w.toLegacy(floor,floor);
    const u=C.makeUnit(cls,side,loc.x,loc.y,{id,focus:1e4,maxFocus:1e4,hp,maxHp:hp,loadout:[side?'S01':'A01'],ranks:{A01:1},critChance:0});
    u.y+=u.h*.5;u.tvCteSupport=loc;return u;
  });
  const b=Object.assign(C.createBattle(1,C.defaults(),'practice'),{honroTopview:true,phase:'aim',wind:0,side:0,active:cast[0].id,
    width:space.width,height:space.height,units:cast,projectiles:[],zones:[],stakes:[],fields:[],drafts:[],physics:C.makePhysics()});
  return {b,w,Engine,e:new Engine(b,()=>{})};
}
const archer={id:'p-archer',side:0,x:2.5};
const at=(e,u)=>{const p=e.actorWorld(u);return [p.x,p.y,p.z];};
function play(units,{seconds=14,then}={}){
  const f=field(units),{b,e}=f;
  assert.ok(e.fire('A01',0,.5,false,undefined,-4));
  let t=0,freed,held=true;
  for(;t<seconds&&(b.phase==='flight'||!freed);t+=STEP){
    e.tick(STEP);
    if(!freed&&b.m1?.logs?.[pile])freed=t;
    if(rollingLogs(b).length&&b.phase!=='flight')held=false;
    then?.(f,t);
  }
  return {...f,t,freed,held};
}

test('an ordinary arrow frees the stack, the logs run downhill and the turn waits for them',()=>{
  const {b,freed,held,t}=play([archer,{id:'far',x:38,y:2}]);
  assert.ok(freed!==undefined&&freed<1.5);
  assert.ok(held);
  assert.ok(t-freed<8);
  const rest=restingLogs(b,pile);
  assert.equal(rest.length,PASS.logs[0].count);
  const run=rest.map(r=>r?r[0]-7:40).sort((a,c)=>c-a);
  assert.ok(run[2]>8,`three logs well down the chute: ${run.map(v=>v.toFixed(1))}`);
  assert.equal(rollingLogs(b).length,0);
  assert.deepEqual(b.sceneryDamage.map(d=>d.id),[pile]);
  assert.equal(b.sceneryDamage[0].owner,archer.id);
  assert.equal(b.m1.logs[pile].owner,archer.id);
});

test('the same shot gives the same roll to the last digit',()=>{
  const cast=[archer,{id:'a',x:14},{id:'c',x:18,y:9.8}],[one,two]=[play(cast),play(cast)];
  assert.deepEqual(one.b.m1,two.b.m1);
  assert.equal(one.t,two.t);
  for(const [i,u] of one.b.units.entries()){assert.equal(u.hp,two.b.units[i].hp);assert.deepEqual(u.hpx.position,two.b.units[i].hpx.position);}
});

test('foes in the way are hurt and carried down the slope, to the credit of the archer',()=>{
  const {b,e}=play([archer,{id:'a',x:14},{id:'aside',x:14,y:1.5},{id:'weak',x:17,hp:40}]);
  const [,a,aside,weak]=b.units;
  assert.ok(a.hp<2000-120&&a.hp>=2000-195,`${a.hp}`);
  assert.ok(at(e,a)[0]>15);
  assert.equal(aside.hp,2000);
  assert.ok(weak.dead);
  assert.equal(b.kills,1);
});

test('a log does not roll away beneath a standing beast',()=>{
  const f=field([archer,{id:'boss',x:14}]),{b,e}=f,boss=b.units[1];
  Object.assign(boss,{honroType:'beast',honroVariant:'stag',monsterKind:'stag',h:116,r:38,elite:true,tvCteActorScale:1.45});
  assert.ok(e.fire('A01',0,.5,false,undefined,-4));
  for(let t=0;t<9;t+=STEP)e.tick(STEP);
  assert.ok(boss.hp<=2000-120,`${boss.hp}`);
});

test('a foe on the brink goes over it',()=>{
  const {b,e}=play([archer,{id:'edge',x:30.4,y:8}]),[x,,z]=at(e,b.units[1]);
  assert.ok(x>31&&z<-5,`${x} ${z}`);
  assert.ok(b.units[1].hp<2000-195);   // the fall is its own hurt
});

test('a hero in the chute takes the same impact cap and can die',()=>{
  for(const hp of [365,60]){
    const {b}=play([archer,{id:'p-friend',side:0,x:14,hp,cls:'knight'},{id:'far',x:38,y:2}]);
    const u=b.units[1];
    assert.ok(u.hp<hp&&u.hp>=hp-195,`${u.hp}/${hp}`);
    assert.equal(!!u.dead,hp===60);
    assert.equal(b.kills||0,0);
  }
  assert.equal(logDamage(1),0);
  assert.ok(logDamage(4)<logDamage(6));
});

test('the guide stops on the stack and never lets it go',()=>{
  const {b,e,w}=field([archer,{id:'a',x:14}]),before=JSON.stringify(b);
  const seen=e.predict(e.active,C.SKILLS.A01,0,.5,undefined,true,false,-4);
  assert.ok(Math.abs(seen.firstContact.xyz.x-6.4)<1.2,`${seen.firstContact.xyz.x}`);
  assert.equal(JSON.stringify(b),before);
  assert.ok(!w.scenery.broken.has(pile));
  // Even a clone that carries a loose stack stands still.
  const copy=structuredClone(b);copy.sceneryDamage=[{id:pile,yaw:0}];
  const {Engine}=field([archer]),ghost=new Engine(copy,()=>{});
  ghost.previewing=true;
  for(let i=0;i<30;i++)ghost.stepWorldBodies(STEP);
  assert.equal(copy.m1,undefined);
  assert.equal(ghost.settleBusy(),false);
});

test('a saved battle keeps the logs where they lay and hurts nobody again',()=>{
  const {b}=play([archer,{id:'a',x:14}]),saved=JSON.parse(JSON.stringify(b)),{Engine,w}=field([archer,{id:'a',x:14}]);
  const e=new Engine(saved,()=>{}),rest=structuredClone(saved.m1),hp=saved.units.map(u=>u.hp);
  assert.equal(e.settleBusy(),false);
  for(let i=0;i<45;i++)e.tick(STEP);
  assert.deepEqual(saved.m1,rest);
  assert.deepEqual(saved.units.map(u=>u.hp),hp);
  assert.ok(w.scenery.broken.has(pile));
  assert.ok(!w.collision.sweep({x:3,y:9,z:8.4},{x:9,y:9,z:8.4},0,f=>f.id===pile));
  // A new battle has the stack roped again.
  const next=field([archer]);
  assert.ok(next.w.collision.sweep({x:3,y:9,z:8.4},{x:9,y:9,z:8.4},0,f=>f.kind==='prop'));
  assert.equal(next.b.m1,undefined);
});

test('a lamp takes the place of a rest marker and catches when a hero comes near',()=>{
  const {b,e}=field([{...archer,x:9,y:4}]),markers=()=>[{id:'marker-0',type:'start'},{id:'marker-2',type:'rest',label:'x'},{id:'marker-4',type:'rest',label:'x'}];
  b.honroMarkers=markers();b.honroStage=1;
  placeLamps(b,{anchors:{}});
  assert.deepEqual(b.honroMarkers,markers());
  assert.ok(!hasLamps(b));
  placeLamps(b,{anchors:{[near]:{},[far]:{}}});
  assert.deepEqual(b.honroMarkers.map(m=>m.id),['marker-0',near,far]);
  assert.equal(lampCount(b),0);
  e.stepWorldBodies(STEP);
  assert.ok(!b.honroMarkers.some(m=>m.honroPending));
  const u=b.units[0],floor=e.world?.support?.(4+LAMP_REACH*.8,4,99)??{z:8};
  e.worldBodies.place(u,{x:4+LAMP_REACH*.8,y:4,z:floor.z},true);
  e.previewing=true;e.stepWorldBodies(STEP);e.previewing=false;
  assert.ok(!b.honroMarkers.some(m=>m.honroPending));
  e.stepWorldBodies(STEP);
  assert.deepEqual(b.honroMarkers.filter(m=>m.honroPending).map(m=>m.id),[near]);
  // The mission's rest rule heals and closes the marker; that is the flame.
  b.honroMarkers.find(m=>m.id===near).collected=true;
  const saved=JSON.parse(JSON.stringify(b));
  assert.deepEqual(litLamps(saved),[near]);
  assert.ok(lampLit(saved,near)&&!lampLit(saved,far));
});

test('a map without the pass has no pass rules',()=>{
  const {w}=field([archer],{place:false});
  assert.equal(w.pass,null);
});
