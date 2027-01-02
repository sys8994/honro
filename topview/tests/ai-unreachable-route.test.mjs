// Pursuit across disconnected floors: a pine plateau over a river valley, cliffs
// on every side. The guided route search must answer "no walking way" from its
// finished flood at once, not by spending its bounded search every turn.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMap} from '../editor/terrain-edit.mjs';
import {makeTerrainBody} from '../src/cte/terrain-sculpt.mjs';
import {buildCtePacket} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';

// Top at 14 m, valley at 3 m. A scar across the top leaves one gap at its east
// end, so that whoever walks from north to south has to go round.
const source=createMap({id:'plateau-over-valley',width:90,height:110,cellMeters:1});
for(let y=0;y<=110;y++)for(let x=0;x<=90;x++){
  const top=x>=8&&x<=26&&y>=70&&y<=92,scar=top&&y>=80&&y<=82&&x<=20;
  source.terrain.heights[y*91+x]=top&&!scar?14:3;
}
source.terrainBodies=[makeTerrainBody('valley-rock',[70,30,4],[2,2,2])]; // the guide belongs to maps with rock bodies
const packet=buildCtePacket(source);
const movement=createCteMovement(packet,buildWorldCollision(packet));
const options={bodyHeight:1,bodyRadius:.3,maxVisited:1200,allowPartial:true,guide:true};

test('a plateau pack proves the valley out of walking reach without the bounded search',()=>{
  const plateau=movement.surfaceAt(12,74,20);
  for(const [x,y] of [[48,90],[60,90],[66,93]]){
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
  const dog=movement.surfaceAt(12,74,20),archer=movement.surfaceAt(12,88,20);
  const route=movement.route(dog,archer,.3,options);
  assert.ok(!route.unreachable&&route.points.length);
  let at=dog;
  for(const p of route.points){assert.ok(movement.walk(at,p,.3,{bodyHeight:1,bodyRadius:.3}).complete);at=p;}
});

test('a completed flood excludes another goal only until scenery changes',()=>{
  movement.sceneryChanged();
  const start=movement.surfaceAt(12,74,20);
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
  const from=movement.surfaceAt(12,74,20),to=movement.surfaceAt(60,90,5),diagnostics={};
  const short=movement.route(from,to,.3,{...options,guideLimit:128,diagnostics});
  assert(short.limited&&!short.unreachable);
  assert.equal(diagnostics.expanded,128);
  assert(movement.route(from,to,.3,options).unreachable);
});

test('equal planning slices resume a guide until the same plateau can be reached',()=>{
  movement.sceneryChanged();
  const from=movement.surfaceAt(12,74,20),to=movement.surfaceAt(12,88,20);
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

test('a longest acceptable way only saves the search beyond it; the answer within it is the same',()=>{
  const from=movement.surfaceAt(12,74,20),base={bodyHeight:1,bodyRadius:.3};
  let inside=0,outside=0;
  for(const [x,y] of [[12,88],[22,88],[10,78],[16,84],[24,76]])for(const maxCost of [6,12,18,24,40]){
    const full={},bound={},to=movement.surfaceAt(x,y,20);
    const a=movement.route(from,to,.3,{...base,diagnostics:full}),b=movement.route(from,to,.3,{...base,maxCost,diagnostics:bound});
    const reach=a.points.length>0&&a.cost<=maxCost;
    assert.equal(b.points.length>0&&b.cost<=maxCost,reach,`${x},${y} ${maxCost}`);
    if(reach){inside++;assert.ok(Math.abs(a.cost-b.cost)<1e-6);}else outside++;
    assert.ok((bound.visited??0)<=(full.visited??0));
  }
  assert.ok(inside>4&&outside>4,`${inside}/${outside}`);
});
