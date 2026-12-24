import assert from 'node:assert/strict';
import {test} from 'node:test';
import {faceDeployment,summonHeading} from '../src/deploy-facing.mjs';

globalThis.HonroWorld??={archetypes:{}};
const hero=(id,cls,x,y)=>({id,cls,side:0,x,y:y+30,h:60,r:18,facing:1,tvHeading:{x:1,y:0}});
const angle=h=>Math.atan2(h.y,h.x);

test('fresh deployment looks along the road toward the quest goal',()=>{
  const units=[hero('p-archer','archer',0,0),hero('p-knight','knight',60,40)];
  const b={mode:'campaign',units};
  // The road leaves north (−y) first, then bends east to the goal.
  const e={b,combat3d:{scale:100},unit:id=>units.find(u=>u.id===id),
    walkOrigin:u=>({x:u.x,y:u.y-u.h/2}),
    *walkRouteSteps(u){const o=this.walkOrigin(u);return [{x:o.x,y:o.y-300},{x:o.x,y:o.y-700},{x:o.x+4000,y:o.y-700}];}};
  const n=faceDeployment({engine:e},{targets:[{x:4000,y:-700,primary:true}]});
  assert.equal(n,2);
  for(const u of units)assert.ok(Math.abs(angle(u.tvHeading)+Math.PI/2)<.05,JSON.stringify(u.tvHeading));
  // Up the screen is 90° to the aim: it opens on what they look at.
  for(const u of units)assert.ok(Math.abs(u.angle-90)<3,'aims '+u.angle);
});

test('without a goal the party faces the nearest foe, and saves are not touched',()=>{
  const units=[hero('p-mage','mage',0,0),{id:'foe',side:1,x:-900,y:30,h:60,r:18}];
  const e={b:{mode:'campaign',units},combat3d:{scale:100},unit:()=>null};
  faceDeployment({engine:e},null);
  assert.ok(units[0].tvHeading.x<-.99);
  assert.equal(units[0].facing,-1);
  const practice={b:{mode:'practice',units:[hero('p-mage','mage',0,0)]}};
  assert.equal(faceDeployment({engine:practice},null),0);
});

test('summons keep the throw line with a varied turn per spirit',()=>{
  const owner=hero('p-occultist','occultist',0,0);
  const headings=[1,2,3,4,5,6].map(n=>summonHeading(owner,{id:'summon-'+n,x:800,y:30,h:60}));
  for(const h of headings){
    assert.ok(Math.abs(Math.hypot(h.x,h.y)-1)<1e-9);
    assert.ok(Math.abs(angle(h))<=.63,'within the throw cone');
  }
  assert.ok(new Set(headings.map(h=>h.x.toFixed(3))).size>=5,'not one shared facing');
  assert.deepEqual(summonHeading(owner,{id:'summon-3',x:800,y:30,h:60}),headings[2]);
});

test('closing a dialogue reuses only an unchanged deployment direction',()=>{
  const u=hero('p-archer','archer',50,50),cache=new WeakMap();
  let calls=0;
  const b={mode:'campaign',units:[u]},app={engine:{b,*walkRouteSteps(){calls++;return [];}}};
  const target={x:450,y:200},quest={targets:[target]};
  faceDeployment(app,quest,cache);
  const first=u.tvHeading;
  u.tvHeading={x:0,y:1};
  faceDeployment(app,quest,cache);
  assert.equal(calls,1);
  assert.deepEqual(u.tvHeading,first);
  u.x++;faceDeployment(app,quest,cache);
  target.y++;faceDeployment(app,quest,cache);
  b.sceneryDamage=[{id:'a'}];faceDeployment(app,quest,cache);
  assert.equal(calls,4);
});
