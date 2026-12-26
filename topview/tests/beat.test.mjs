import assert from 'node:assert/strict';
import {test} from 'node:test';
import {keepBeat,marching,onBeat,rouseCompany} from '../src/cte/beat.mjs';

// Level ground, a hundred legacy units to the metre; a step is a straight line.
const m=100,cell=100;
const toward=(e,u,to,budget)=>{
  const dx=to.x-u.x,dy=to.y-u.y,d=Math.hypot(dx,dy),n=Math.min(d,budget);
  if(n<1e-6)return 0;
  u.tvHeading={x:dx/d,y:dy/d};u.x+=dx/d*n;u.y+=dy/d*n;return n;
};
globalThis.HonroTopview={stride:toward,follow:toward};
const anchors={west:{x:10,y:10},east:{x:50,y:10},gate:{x:30,y:30}};
const beat={line:['west','east'],ties:{'post-w':0,'post-e':1},slack:12,stride:8,pace:2,home:['gate'],homeStride:10,homePace:2,reach:6,
  company:{light:[4,.4],mourner:[-4,0]},call:'let-go',after:'hunt'};
const map={cell,anchors,actorSites:{},beats:{bier:beat}};
const body=(id,x,y,extra={})=>({id,x:x*m,y:y*m,r:50,h:0,hp:10,...extra});
function field(hero=[90,90]){
  const units=[body('p-archer',...hero,{r:20,side:0}),body('bier',30,10,{side:1,tvDuty:{mission:'wait'}}),
    body('light',34,10,{side:1,tvDuty:{mission:'wait'}}),body('mourner',26,10,{side:1,tvDuty:{mission:'wait'}}),
    body('post-w',10,10),body('post-e',50,10)];
  const e={b:{round:1,units,honroState:{flags:{}}},combat3d:{scale:m},simulationStep:1/60,ended:0,
    unit:id=>units.find(u=>u.id===id),heroesAlive:()=>units.filter(u=>u.side===0&&u.hp>0),
    walkOrigin:u=>({x:u.x,y:u.y}),awarenessPoint:u=>({x:u.x/m,y:u.y/m,z:1}),sweepTerrain:()=>undefined,
    finishAction(){this.ended++;}};
  return e;
}
const at=(e,id)=>[e.unit(id).x/m,e.unit(id).y/m];
function turn(e,round){
  e.b.round=round;const was=e.ended;let ticks=0;
  while(e.ended===was&&keepBeat(e,e.unit('bier'),map))assert(++ticks<900,'a turn ends by itself');
  return ticks;
}
const near=(a,b,by,what)=>assert(Math.abs(a-b)<=by,`${what}: ${a} vs ${b}`);

test('tied at both ends it goes to and fro and turns short of the posts',()=>{
  const e=field(),xs=[];
  for(let r=1;r<=14;r++){turn(e,r);xs.push(at(e,'bier')[0]);}
  assert(Math.max(...xs)<=47.1&&Math.min(...xs)>=12.9,xs.map(x=>x.toFixed(1)).join(' '));
  assert(Math.max(...xs)>45&&Math.min(...xs)<15,'it uses the whole line');
  for(const [i,x] of xs.entries())if(i)assert(Math.abs(x-xs[i-1])<=beat.stride+.2);
});

test('its company keeps its places and comes round when it turns',()=>{
  const e=field();
  for(let r=1;r<=14;r++){
    turn(e,r);const u=e.unit('bier'),x=at(e,'bier')[0],way=u.tvBeat.way;
    if(x<16||x>44)continue;
    near(at(e,'light')[0],x+4*way,3.2,'the light goes in front, round '+r);
    near(at(e,'mourner')[0],x-4*way,3.2,'the mourner behind, round '+r);
  }
});

test('one post left holds it within reach of itself',()=>{
  const e=field();e.unit('post-w').hp=0;
  for(let r=1;r<=5;r++)turn(e,r);
  assert(at(e,'bier')[0]>=50-beat.slack-.2);
});

test('cut loose it goes home with everybody after it, and there it hunts',()=>{
  const e=field(),u=e.unit('bier');e.unit('post-w').hp=e.unit('post-e').hp=0;
  for(let r=1;r<=6&&onBeat(map,u);r++)turn(e,r);
  assert.equal(onBeat(map,u),false);
  const [x,y]=at(e,'bier');near(x,30,.5,'east');near(y,30,.5,'south');
  assert.equal(u.tvDuty.mission,'hunt');assert.equal(e.b.honroState.flags['let-go'],true);
  for(const id of ['light','mourner'])assert(Math.hypot(at(e,id)[0]-x,at(e,id)[1]-y)<7,id+' came along');
});

test('somebody before it makes it stand and leaves the turn to its own arts',()=>{
  const e=field([33.5,10]),u=e.unit('bier');
  assert.equal(keepBeat(e,u,map),false);
  assert.equal(marching(u),false);
  e.unit('p-archer').x=90*m;e.b.round=2;
  assert.equal(keepBeat(e,u,map),true);assert.equal(marching(u),true);
});

test('the company lets go when somebody comes near any of them, not before',()=>{
  const e=field(),point=(x,y)=>[{x,y,z:1}],flags=e.b.honroState.flags;
  rouseCompany(e,map,point(60,40));assert.equal(flags['let-go'],undefined);
  rouseCompany(e,map,point(26,13));assert.equal(flags['let-go'],true);
});

test('a walk that is saved half way goes on from there',()=>{
  const e=field(),u=e.unit('bier');turn(e,1);
  for(let i=0;i<60;i++){e.b.round=2;keepBeat(e,u,map);}
  const again=JSON.parse(JSON.stringify(e.b.units)),f=field();f.b.units.splice(0,9,...again);f.b.round=2;
  turn(e,2);turn(f,2);
  assert.deepEqual(at(f,'bier').map(v=>+v.toFixed(3)),at(e,'bier').map(v=>+v.toFixed(3)));
});
