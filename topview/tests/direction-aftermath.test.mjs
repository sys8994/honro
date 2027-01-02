// DIR-1: a fight is over when nobody is being hunted any more, and the scene
// after it starts from where everyone really stands.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {field,scale} from './enemy-field-fixture.mjs';
import {installAftermath} from '../src/aftermath.mjs';
import {terrainSpace} from '../src/terrain.mjs';

function open(rows,options){
  const q=field(rows,options);q.b.tvCteCampaign=true;q.b.sceneVersion=1;globalThis.HonroApp={engine:q.e};
  const product={space:q.e.terrain??terrainSpace(q.map,q.e.combat3d),storyPlace(app,u,from,to){q.placed={u,from,to};u.x=from.x;u.y=from.y+u.h*.5;q.b.sceneVersion++;}};
  installAftermath(product);
  q.hunters=(helpless=[q.hero],fighters=[])=>product.huntersOf(q.b,helpless,fighters).map(u=>u.id);
  q.move=(u,x,y)=>{u.x=x*scale;u.y=y*scale+u.h*.5;u.z=0;u.surfaceId=undefined;q.b.sceneVersion++;};
  q.product=product;return q;
}
const walker='hound';

test('a foe on the heels of the helpless holds the scene, one across the country does not',()=>{
  const q=open([[walker,19,12],[walker,29,24]]);
  const [close]=q.foes;q.foes[1].maxMove=scale*2;
  assert.deepEqual(q.hunters(),[close.id]);
});
test('a fighter has to be clear of one enemy turn, the helpless of two',()=>{
  const q=open([[walker,16,12]]),reach=(q.foe.maxMove||0)/scale;
  assert.ok(reach>1);
  q.move(q.foe,16,12);q.move(q.hero,16,2);
  const gap=10;q.foe.maxMove=(gap-3)*scale/1.5;
  assert.deepEqual(q.hunters([],[q.hero]),[]);
  q.b.sceneVersion++;
  assert.deepEqual(q.hunters([q.hero]),[q.foe.id]);
});
test('a stun holds for the turns it takes: enough for a fighter to leave, too short to lay a bier down',()=>{
  const q=open([[walker,16,12]]),f=q.foe;q.move(f,19,12);f.stun=1;
  assert.deepEqual(q.hunters([],[q.hero]),[]);assert.deepEqual(q.hunters([q.hero]),[f.id]);
  f.stun=2;assert.deepEqual(q.hunters([q.hero]),[]);
  f.stun=0;f.enthrall={actions:1};assert.deepEqual(q.hunters([q.hero]),[f.id]);f.enthrall.actions=2;assert.deepEqual(q.hunters([q.hero]),[]);
});
test('a long stun, capture, charm, surrender and a sleeper slipped past settle it without a kill',()=>{
  const q=open([[walker,19,12]]),f=q.foe;
  for(const [on,off] of [[()=>f.stun=2,()=>f.stun=0],[()=>f.awake=false,()=>f.awake=true],[()=>f.eaterCapturedBy='p-archer',()=>f.eaterCapturedBy=null],
    [()=>f.enthrall={actions:3},()=>f.enthrall=null],[()=>f.honroSubdued=true,()=>f.honroSubdued=false],[()=>f.dead=true,()=>f.dead=false]]){
    on();assert.deepEqual(q.hunters(),[]);off();assert.deepEqual(q.hunters(),[f.id]);
  }
});
test('one pushed out of reach lets the scene begin, and holds it again on coming back',()=>{
  const q=open([[walker,19,12]]);q.foe.maxMove=scale*3;
  assert.equal(q.hunters().length,1);q.move(q.foe,29,24);assert.equal(q.hunters().length,0);q.move(q.foe,19,12);assert.equal(q.hunters().length,1);
});
test('a wall it cannot pass is worth what it is',()=>{
  const q=open([[walker,19,12]]),space=q.product.space;
  q.product.space={...space,plan:()=>({points:[],cost:0,unreachable:true})};
  assert.deepEqual(q.hunters(),[]);
});
test('asking twice about the same ground costs nothing',()=>{
  const q=open([[walker,19,12]]),plan=q.product.space.plan;let asked=0;
  q.product.space={...q.product.space,plan:(...a)=>{asked++;return plan(...a);}};
  q.hunters();const first=asked;for(let i=0;i<50;i++)q.hunters();
  assert.ok(first>0);assert.equal(asked,first);
});
test('awake is not coming: a keeper minds its place, a besieger its gate, a sentry its post, a blow on its way still falls',()=>{
  const q=open([[walker,19,12]]),f=q.foe,here=q.e.actorWorld(f),post=(mission,more={})=>{f.tvBehavior={mission,radius:3,...more};f.tvDuty={mission,home:here,center:{...here}};q.b.sceneVersion++;};
  const go=x=>{q.e.worldBodies.place(q.hero,{x,y:12,z:0},true);q.b.sceneVersion++;};
  post('defend');go(24);f.awake=true;
  assert.deepEqual(q.hunters(),[f.id],'inside the ring it keeps, four metres past it included');
  go(11);assert.deepEqual(q.hunters(),[],'outside it the keeper goes home');
  f.honroMonsterWindup={};assert.deepEqual(q.hunters(),[f.id]);delete f.honroMonsterWindup;
  go(18);q.hero.honroCivilian=true;assert.deepEqual(q.hunters(),[]);delete q.hero.honroCivilian;
  go(13);post('hunt');assert.deepEqual(q.hunters(),[f.id]);
  post('hold');assert.deepEqual(q.hunters(),[],'one that never leaves its post cannot reach six metres with its teeth');
});
test('within a run they come from where they stand, from further off from behind the last thing that hid them',()=>{
  const q=open([[walker,29,24]]),app={engine:q.e},u=q.hero,to={x:24*scale,y:12*scale,z:0};
  q.move(u,23,12);assert.equal(q.product.sceneJoin(app,u,to),null);
  q.move(u,12,12);const near=q.product.sceneJoin(app,u,to);
  assert.ok(near.pace*3.3>=12*scale,'never more than about three seconds');assert.equal(q.placed,undefined,'nobody is moved');
  const gap=()=>Math.hypot(q.placed.from.x-q.placed.to.x,q.placed.from.y-q.placed.to.y)/scale;
  q.move(u,2,12);assert.ok(q.product.sceneJoin(app,u,to));assert.ok(Math.abs(gap()-9)<.6,String(gap()));assert.ok(q.placed.from.x<to.x,'the side they came from');
  const sweep=q.e.sweepTerrain;q.e.sweepTerrain=(a,b)=>Math.abs(a.x-b.x)>11;
  q.move(u,2,12);q.product.sceneJoin(app,u,to);assert.ok(gap()>11&&gap()<13,String(gap()));q.e.sweepTerrain=sweep;
});
