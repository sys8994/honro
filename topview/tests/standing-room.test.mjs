import assert from 'node:assert/strict';
import {test} from 'node:test';
import {crowded,standClear} from '../src/cte/standing-room.mjs';

// Level ground, one legacy unit to a centimetre; the engine's own search is a straight line.
const scale=100,cell=80;
const body=(id,x,y,extra={})=>({id,x:x*scale,y:y*scale,r:28,hp:10,moveLeft:640,...extra});
function field(units){
  const asked=[];
  return {asked,b:{units},walkRouteReceipts:new Map(),worldBodies:{get:()=>null},
    combat3d:{scale,toWorld:(x,y)=>({x:x/scale,y:y/scale,z:0}),toLegacy:p=>({x:p.x*scale,y:p.y*scale})},
    actorWorld:u=>({x:u.x/scale,y:u.y/scale,z:0}),
    *walkRouteSteps(u,p){asked.push(p);yield;return [{x:p.x,y:p.y}];}};
}
const run=steps=>{let row;do row=steps.next();while(!row.done);return row.value;};
const legacy=(x,y)=>({x:x*scale,y:y*scale});
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)/scale;

test('a way that ends on free ground is left as it was',()=>{
  const prey=body('p-archer',10,0,{r:20}),beast=body('a',5,0),path=[legacy(9,0)],e=field([prey,beast]);
  assert.equal(run(standClear(e,cell,beast,prey,path)),path);
  assert.equal(e.asked.length,0);
});

test('a pack that sets out together takes places beside one another',()=>{
  const prey=body('p-archer',10,0,{r:20}),pack=[0,1,2,3,4].map(i=>body('h'+i,5,i*.9-1.8)),e=field([prey,...pack]);
  for(const beast of pack){
    beast.tvPath=run(standClear(e,cell,beast,prey,[legacy(9,0)]));
    assert.ok(beast.tvPath.length,beast.id+' found a place');
  }
  const ends=pack.map(b=>b.tvPath.at(-1));
  for(const [i,a] of ends.entries())for(const b of ends.slice(i+1))assert.ok(gap(a,b)>=.8,`${JSON.stringify(a)} ${JSON.stringify(b)}`);
});

test('a long way is judged where this turn\'s breath ends',()=>{
  const prey=body('p-archer',30,0,{r:20}),first=body('a',6.4,0,{moveLeft:0}),second=body('b',0,0),e=field([prey,first,second]);
  const way=run(standClear(e,cell,second,prey,[legacy(29,0)]));
  assert.ok(gap(way.at(-1),first)>=.8&&way.at(-1).x<first.x,'waits a step behind whoever stands there');
});

test('a post on the ground may be walked to like a person',()=>{
  const guard=body('npc',0,0),other=body('a',5,0,{moveLeft:0}),post=legacy(5,0),e=field([guard,other]);
  assert.ok(gap(run(standClear(e,cell,guard,post,[legacy(5,0)])).at(-1),other)>=.8);
});

test('nobody bites from on top of another',()=>{
  const prey=body('p-archer',10,0,{r:20}),a=body('a',9,0),b=body('b',9.1,.1),e=field([prey,a,b]);
  assert.equal(crowded(e,a,prey),true);
  b.y=1.2*scale;
  assert.equal(crowded(e,a,prey),false);
});
