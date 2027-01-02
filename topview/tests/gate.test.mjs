// The sealed door of 1-8: its weight, the hands on the rope and the wheel the
// rope runs over decide where it stands, and nothing else does.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {engineOn,field,scale} from './enemy-field-fixture.mjs';
import {gateReading,readGate} from '../src/cte/gate.mjs';

const CREW=8,tick=1/60;
function open(ajar=.16){
  const rows=Array.from({length:CREW},(_,i)=>['hound',15+(i%2?.95:-.95),8+Math.floor(i/2)*1.75+(20-8-5.25)*ajar]);
  const q=field([...rows,['hound',26,20]],{heroes:[['archer',4,20]]}),{b,map}=q,stand=(id,x,y)=>map.anchors[id]={x:x*scale/map.cell,y:y*scale/map.cell,z:0,surfaceId:q.hero.surfaceId};
  map.anchors={...map.anchors};
  stand('door',15,3);stand('sill',15,4.4);stand('from',15,8);stand('to',15,20);
  for(const [id,x,y] of [['wheel',20,2],['rope',18,6]]){const u=C.makeUnit('knight',1,x*scale,y*scale,{id,hp:60,maxHp:60});Object.assign(u,{honroObjectiveTarget:true});b.units.push(u);}
  const crew=q.foes.slice(0,CREW),other=q.foes[CREW];
  map.gate={door:'door',threshold:'sill',from:'from',to:'to',wheel:'wheel',rope:'rope',crew:crew.map(u=>u.id),least:4,ajar,lift:4.5,rounds:7,rush:[other.id],rushAt:.5};
  map.campaignPlacement={origin:[0,0],unitsPerMeter:scale};
  const e=engineOn(map,q.packet,b,q.events);
  for(const u of b.units)e.worldBodies.get(u);
  b.side=0;b.phase='aim';b.honroState??={};
  const gate=e.combat3d.gate??null,step=(n=1)=>{for(let i=0;i<n;i++)(gate??e.combat3d).step(e,tick);};
  return {...q,e,crew,other,gate,step,read:()=>gateReading(b,map),unit:id=>b.units.find(u=>u.id===id)};
}
const {C}=await import('./monster-ai-fixture.mjs');
const heard=(q,name)=>q.events.some(v=>v.name==='gate'&&v.event===name||v.detail?.event===name);

test('held by all its hands, the door stays where it was left',()=>{
  const q=open();assert.ok(q.gate,'the world keeps the door');
  q.step(120);assert.equal(q.read().open,.16);assert.equal(q.read().done,false);assert.equal(q.read().lost,false);
});
for(const id of ['rope','wheel'])test(`without the ${id} it comes down for good, whoever is left`,()=>{
  const q=open();q.step();q.unit(id).hp=0;q.unit(id).dead=true;q.step(120);
  const r=q.read();assert.equal(r.open,0);assert.ok(r.done);assert.equal(r.crew,CREW);
});
test('too few hands cannot hold it; enough can, and it slips a little for each one lost',()=>{
  const q=open();q.step();
  for(const u of q.crew.slice(0,4)){u.hp=0;u.dead=true;}
  q.step();const held=q.read();assert.ok(held.open>0&&held.open<.16&&!held.falling);
  q.crew[4].hp=0;q.crew[4].dead=true;q.step(120);assert.equal(q.read().open,0);assert.ok(q.read().done);
});
test('hands only knocked off the rope let go of it too, but can come back',()=>{
  const q=open();q.step();
  for(const u of q.crew.slice(0,5))u.stun=2;
  q.step(120);const r=q.read();assert.equal(r.open,0);assert.equal(r.spent,false);assert.equal(r.done,false);
});
test('a door all the way up is a lost one',()=>{const q=open();q.step();q.b.honroState.gate.open=1;assert.ok(q.read().lost);});
test('a chapter whose door nobody could hold is refused',()=>{
  const notes=[],site={actorSites:{w:{kind:'target'},r:{kind:'target'},a:{level:3},b:{level:3}}};
  const row={door:'d',threshold:'t',from:'f',to:'z',wheel:'w',rope:'r',crew:['a','b'],least:2,ajar:.1,lift:4,rounds:6,rush:[],rushAt:.4};
  readGate({...site,gate:row},{anchor(){},bad:(at)=>notes.push(at)});assert.deepEqual(notes,['gate']);
});
