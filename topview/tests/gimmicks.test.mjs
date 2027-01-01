// The few laws one shot lets go, on a bare field and in every chapter.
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
import {readFileSync} from 'node:fs';
import placed from '../editable/cte/gimmicks.json' with {type:'json'};
import {belongs,fieldLevel,GIMMICKS,growth,SETTING} from '../src/gimmicks/kinds.mjs';

const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};
const STEP=1/30;
function field(units,things){
  const width=40,height=18,source=createMap({width,height,cellMeters:1,material:'path'});
  for(let i=0;i<source.terrain.heights.length;i++)source.terrain.heights[i]=4;
  for(const [asset,x,y=9,rotation=0,id=asset] of things)source.entities.push({kind:'doodad',id,asset,x,y,surfaceId:'ground',rotation});
  const packet=buildCtePacket(source,catalog),map=cteRuntimeMap(packet),w=createWorldCombat(map,packet);
  const space=terrainSpace(map,w),Engine=spatialEngine(C,space,{},w),seen=[];
  const cast=units.map(({id,side=1,x,y=9,hp=2000,cls=side?'knight':'archer'})=>{
    const floor=w.movement.surfaceAt(x,y),loc=w.toLegacy(floor,floor);
    const u=C.makeUnit(cls,side,loc.x,loc.y,{id,focus:1e4,maxFocus:1e4,hp,maxHp:hp,loadout:[side?'S01':'A01'],ranks:{A01:1},critChance:0});
    u.y+=u.h*.5;u.tvCteSupport=loc;return u;
  });
  const b=Object.assign(C.createBattle(1,C.defaults(),'practice'),{honroTopview:true,phase:'aim',wind:0,side:0,active:cast[0].id,
    width:space.width,height:space.height,units:cast,projectiles:[],zones:[],stakes:[],fields:[],drafts:[],physics:C.makePhysics()});
  return {b,w,Engine,seen,e:new Engine(b,(...a)=>seen.push(a))};
}
const archer={id:'p-archer',side:0,x:2.5};
const at=(e,id)=>e.actorWorld(e.b.units.find(u=>u.id===id));
const lost=(b,id)=>{const u=b.units.find(u=>u.id===id);return u.maxHp-u.hp;};
function play(units,things,{pitch=0,power=.6,seconds=12}={}){
  const f=field(units,things),{b,e}=f;
  assert.ok(e.fire('A01',0,power,false,pitch)!==false);
  let t=0,held=true;
  for(;t<seconds;t+=STEP){
    e.tick(STEP);
    if(Object.values(b.gimmicks??{}).some(g=>!g.done)&&b.phase!=='flight')held=false;
    if(t>1&&b.phase!=='flight')break;
  }
  return {...f,t,held};
}
test('a bowshot at the load brings it down on whoever stands under it, and nobody else',()=>{
  // The load hangs 1.05 m along the frame; the archer aims at it.
  const {b,e,held}=play([archer,{id:'under',x:11.05,y:9.3},{id:'far',x:16,y:13}],[['trap-load',10,9,Math.PI/2]],{pitch:13});
  assert.deepEqual(b.sceneryDamage.map(d=>d.id),['trap-load']);
  assert.ok(lost(b,'under')>=100,`${lost(b,'under')}`);
  assert.equal(lost(b,'far'),0);
  assert.ok(held);
  assert.deepEqual(b.gimmicks,{'trap-load':{done:true}});
  void e;
});
test('a broken bough comes down out of its tree on whoever stands under it',()=>{
  const {b}=play([archer,{id:'under',x:11.05,y:9.3},{id:'far',x:16,y:13}],[['trap-snag',10,9,Math.PI/2]],{pitch:10});
  assert.deepEqual(b.sceneryDamage.map(d=>d.id),['trap-snag']);
  assert.ok(lost(b,'under')>=100,`${lost(b,'under')}`);
  assert.equal(lost(b,'far'),0);
});
for(const asset of ['trap-deadwood','trap-column'])test(asset+' lies down along the push and hurts along its length',()=>{
  // The arrow leaves the bow hand, left of the archer's middle: this is where it meets the trunk squarely.
  const {b}=play([archer,{id:'behind',x:13.4},{id:'aside',x:12,y:13}],[[asset,10,9.4]]);
  assert.ok(b.sceneryDamage[0].fall.length>2.8);
  assert.ok(lost(b,'behind')>=60,`${lost(b,'behind')}`);
  assert.equal(lost(b,'aside'),0);
});
test('oil jars burst, burn and let the next thing go',()=>{
  const {b}=play([archer,{id:'near',x:11.6},{id:'far',x:20}],[['trap-oil',10],['trap-deadwood',12,10.4]],{pitch:-7});
  assert.ok(lost(b,'near')>=45,`${lost(b,'near')}`);
  assert.equal(lost(b,'far'),0);
  assert.ok(b.embers?.length>0||b.sceneryDamage.length>1);
  assert.deepEqual(b.sceneryDamage.map(d=>d.id).sort(),['trap-deadwood','trap-oil']);
});
test('the bell takes the next step from those who hear it',()=>{
  const {b}=play([archer,{id:'near',x:14.5,y:10.5},{id:'deaf',x:30}],[['trap-bell',10,9,Math.PI/2]],{pitch:13});
  assert.deepEqual(b.sceneryDamage.map(d=>d.id),['trap-bell']);
  assert.equal(lost(b,'near'),0);
  assert.equal(b.units.find(u=>u.id==='near').honroMonsterState?.recovery,true);
  assert.ok(!b.units.find(u=>u.id==='deaf').honroMonsterState?.recovery);
});
test('aiming previews never let anything go',()=>{
  const {b,e}=field([archer,{id:'a',x:11.6}],[['trap-oil',10]]);
  e.predictShot?.('A01',0,.6);
  assert.equal(b.sceneryDamage?.length??0,0);
  assert.equal(b.gimmicks,undefined);
});
test('what fell before a save stays fallen and strikes nobody again',()=>{
  const {b,w,Engine}=play([archer,{id:'near',x:11.6}],[['trap-oil',10]],{pitch:-7});
  assert.ok(lost(b,'near')>0);
  const saved=JSON.parse(JSON.stringify(b)),hurt=lost(b,'near'),again=new Engine(saved,()=>{});
  for(let i=0;i<60;i++)w.gimmicks.step(again,STEP);
  assert.equal(lost(saved,'near'),hurt);
  assert.equal(w.gimmicks.busy(saved),false);
});
test('damage follows the field’s own monsters and nothing else',()=>{
  assert.equal(growth(1),1);
  assert.equal(growth(6),2);
  assert.equal(fieldLevel({campaign:{manifest:{actorSites:{a:{kind:'hound',level:4},b:{kind:'boar',level:4,elite:true},c:{kind:'crow',level:3},d:{kind:'crow',level:4}}}}}),4);
  assert.equal(fieldLevel({}),1);
  assert.ok(Object.values(GIMMICKS).every(k=>!('stage' in k)));
});

test('each stands where such a thing would be, and none in the middle of a road',()=>{
  for(const [map,rows] of Object.entries(placed)){
    const {entities,grid:g,terrain}=JSON.parse(readFileSync(new URL(`../editable/cte/${map}/final.hmap.json`,import.meta.url),'utf8')),[ox,oy]=g.origin??[0,0];
    for(const r of rows){
      assert.ok(belongs(r.asset,r,entities,SETTING[r.asset].open),`${map} ${r.id}`);
      if(!/oil|boulder|log/.test(r.asset))assert.notEqual(terrain.materials[Math.floor((r.y-oy)/g.cellMeters)*g.width+Math.floor((r.x-ox)/g.cellMeters)],'path',`${map} ${r.id}`);
    }
  }
});
