// Pursuit across disconnected floors (act1-02 west pine plateau over the
// river valley). The guided route search must answer "no walking way" from its
// finished flood at once, not by spending its bounded search every turn.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildCtePacket} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';

const read=async path=>JSON.parse(await readFile(new URL('../editable/'+path,import.meta.url),'utf8'));
const packet=buildCtePacket(await read('cte/act1-02/final.hmap.json'),await read('terrain/doodads.json'));
const movement=createCteMovement(packet,buildWorldCollision(packet));
const options={bodyHeight:1,bodyRadius:.3,maxVisited:1200,allowPartial:true,guide:true};

test('a plateau pack proves the valley out of walking reach without the bounded search',()=>{
  const plateau=movement.surfaceAt(29.9,78.9,20);
  for(const [x,y] of [[44,90],[60,90],[66,93]]){
    const valley=movement.surfaceAt(x,y,5),diagnostics={};
    const route=movement.route(plateau,valley,.3,{...options,diagnostics});
    assert.ok(route.unreachable&&!route.points.length,`${x},${y}`);
    assert.equal(diagnostics.visited,0);
    assert.equal(diagnostics.guide.exhausted,true);
    // The same question from the other side has the same answer.
    assert.ok(movement.route(valley,plateau,.3,options).unreachable||!movement.route(valley,plateau,.3,options).points.length);
  }
});

test('a reachable goal on the same plateau is still routed by the guided search',()=>{
  const dog=movement.surfaceAt(29.9,78.9,20),archer=movement.surfaceAt(25.25,92.1,20);
  const route=movement.route(dog,archer,.3,options);
  assert.ok(!route.unreachable&&route.points.length);
  let at=dog;
  for(const p of route.points){assert.ok(movement.walk(at,p,.3,{bodyHeight:1,bodyRadius:.3}).complete);at=p;}
});

test('a completed flood excludes another goal only until scenery changes',()=>{
  movement.sceneryChanged();
  const start=movement.surfaceAt(29.9,78.9,20);
  for(const [x,y,cache] of [[60,90,'cold'],[60,90,'goal'],[66,93,'component']]){
    const diagnostics={};
    const result=movement.route(start,movement.surfaceAt(x,y,5),.3,{...options,diagnostics});
    assert(result.unreachable);
    assert.equal(diagnostics.cache,cache);
    assert.equal(diagnostics.visited,0);
    if(cache!=='cold')assert.equal(diagnostics.expanded,0);
  }
  movement.sceneryChanged();
  const diagnostics={};
  movement.route(start,movement.surfaceAt(66,93,5),.3,{...options,diagnostics});
  assert.equal(diagnostics.cache,'cold');
  assert(diagnostics.expanded>0);
});

test('a shallow search neither proves disconnection nor poisons a later guide',()=>{
  movement.sceneryChanged();
  const from=movement.surfaceAt(29.9,78.9,20),to=movement.surfaceAt(60,90,5),diagnostics={};
  const short=movement.route(from,to,.3,{...options,guideLimit:128,diagnostics});
  assert(short.limited&&!short.unreachable);
  assert.equal(diagnostics.expanded,128);
  assert(movement.route(from,to,.3,options).unreachable);
});

test('equal planning slices resume a guide until the same plateau can be reached',()=>{
  movement.sceneryChanged();
  const from=movement.surfaceAt(29.9,78.9,20),to=movement.surfaceAt(25.25,92.1,20);
  let route;
  for(let i=0;i<64;i++){
    const diagnostics={};
    route=movement.route(from,to,.3,{...options,guideLimit:128,diagnostics});
    assert(!route.unreachable);
    if(route.points.length)break;
    assert(route.limited&&diagnostics.expanded>0&&diagnostics.expanded<=128,JSON.stringify(diagnostics));
  }
  assert(route.points.length>0);
  let at=from;
  for(const p of route.points){
    assert(movement.walk(at,p,.3,{bodyHeight:1,bodyRadius:.3}).complete);
    at=p;
  }
  assert(Math.hypot(at.x-to.x,at.y-to.y,at.z-to.z)<.01);
});
