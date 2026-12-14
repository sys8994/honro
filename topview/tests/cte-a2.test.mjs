import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createMap,transformMap,copyTerrain,pasteTerrain} from '../editor/terrain-edit.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {fitMapSize} from '../editor/map-size.mjs';
import {coveredGround} from '../editor/terrain-coverage.mjs';
import {normalizeMapDraftPlan} from '../editor/map-draft-plan.mjs';
import {draftTerrain} from '../editor/map-draft-terrain.mjs';
import {buildCtePacket,cteWaterGeometry,loadCteMap,serializeCteMap} from '../src/cte/map.mjs';
import {upstreamField,curvedSheet} from '../src/cte/fall-flow.mjs';

const flat=()=>createMap({width:32,height:24,cellMeters:1,initialHeight:0});
const commit=map=>buildCtePacket(map);
test('A2 free surfaces cover the original brush cells and survive HMAP and draft commits',()=>{
  const map=flat(),before=serializeCteMap(map),p=commit(map);
  const ground=p.collision.surfaces.find(s=>s.kind==='ground');
  assert.ok(ground.triangleIds.length<=.3*32*24*2);
  const areas=new Float64Array(32*24);
  let spans=0;
  for(const [i,id] of ground.triangleIds.entries()){
    const face=[0,3,6].map(k=>{
      const [x,y,z]=ground.points.slice(i*9+k,i*9+k+3);
      return {x,y,z};
    });
    const cells=new Set();
    for(const [cell,[a,b,c]] of coveredGround(face,id,map.grid)){
      areas[cell]+=Math.abs((b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y))/2;
      cells.add(cell);
    }
    if(cells.size>1)spans++;
  }
  assert.ok(spans>0&&areas.every(a=>Math.abs(a-1)<1e-7));
  assert.equal(serializeCteMap(map),before);
  assert.deepEqual(commit(loadCteMap(before)),p);
  const draft=buildCtePacket(map,{}, {draft:true,cache:{}});
  assert.deepEqual(draft.collision,p.collision);
  assert.deepEqual(draft.surfaces,p.surfaces);
});

test('A2 MapPlan retains the world stroke when rotating, pasting and resizing',()=>{
  const plan=normalizeMapDraftPlan({mapId:'a2-drawing',grid:{width:36,height:32,cellMeters:1},
    terrain:{preset:'plain',range:0},features:[
      {id:'cliff-cut',kind:'cliff',points:[[3,9],[13,12],[24,8]],width:7,dropRange:[4,7]}]});
  const map=createMap({...plan.grid,id:plan.mapId,initialHeight:plan.terrain.base});
  draftTerrain(map,plan,{},{protectedAt:()=>false});
  const guides=m=>m.terrain.cliffEdges.map(e=>e.guide).filter(Boolean);
  assert.ok(guides(map).length>10);
  assert.ok(commit(map).cte.chart.length>0);
  assert.deepEqual(guides(transformMap(map,'rotateCW')),guides(map).map(g=>g.map(([x,y])=>[32-y,x])));
  const enlarged=fitMapSize(map,72,64,'top-left').map;
  assert.deepEqual(guides(enlarged)[0],guides(map)[0].map(g=>g.map(n=>n*2)));
  const copy=copyTerrain(map,{x:0,y:0,width:36,height:32});
  const blank=createMap({width:40,height:36,cellMeters:1});
  pasteTerrain(blank,copy,3,2);
  assert.deepEqual(guides(blank),guides(map).map(g=>g.map(([x,y])=>[x+3,y+2])));
  assert.ok(commit(blank).cte.chart.length>0);
});

const drop=(id,x,dx,z=1)=>({id,spans:[{top:[[x,0,z],[x,1,z]],bottom:[[x,0,0],[x,1,0]],flow:[dx,0]}]});
test('A2 current follows wet adjacency to competing outlets and respects depth and dry gaps',()=>{
  const geometry=cteWaterGeometry(flat()),halves=[];
  for(let x=0;x<12;x++)if(x!==8)halves.push([x,0,0],[x,0,1]);
  const field=level=>upstreamField(geometry,{water:[{id:'lake',level,halves}],
    outlets:['left','right'].map(id=>({id,from:'lake'})),falls:[drop('left',0,-1,level),drop('right',8,1,level)]});
  const flow=field(1),v=x=>flow(x*2,[x,0,1]);
  assert.ok(v(1).flow[0]<0&&v(7).flow[0]>0);
  assert.ok(v(0).speed>v(1).speed&&v(1).speed>v(3).speed);
  assert.ok(field(.1)(2,[1,0,.1]).speed<v(1).speed);
  assert.equal(v(9),undefined);
});

test('downstream rails round once, keep their offset and land on the sloping receiver',()=>{
  for(const m of [.4,.8,1,1.6])for(const height of [.35,6,64])for(const dx of [1,-1]){
    const geometry={grid:{cellMeters:m}},fall=drop('free',4,dx,height);
    const rows=[{points:[[1,-2,-.3],[7,-2,.3],[4,4,0]]}];
    const sample=(more=[],structures=[])=>curvedSheet(fall,geometry,null,()=>({rows:[...rows,...more],structures}));
    const result=sample(),r=Math.min(.32*m,.48*.45*height);
    assert.deepEqual(result,sample());
    const points=result.pieces.flatMap(r=>r.points).filter(p=>p[1]===0).sort((a,b)=>a[4]-b[4]);
    const first=points.find(p=>p[2]<height);
    assert.ok(height-first[2]<Math.abs(first[0]-4)*.2);
    for(const [i,p] of points.entries())if(i){
      assert.ok((p[0]-points[i-1][0])*dx>=-1e-8&&p[2]<=points[i-1][2]+1e-8);
    }
    for(const p of [points.at(-1),points.filter(p=>p[2]>height/2).at(-1)])
      assert.ok(Math.abs(p[0]-4-dx*r)<1e-7);
    const [{x,y,z}]=result.parts[0].impacts;
    assert.ok(Math.abs(x-4-dx*r)<1e-7&&y===.5&&Math.abs(z-dx*r*.1)<1e-7);
    const wall=4+dx*r*.6;
    for(const stopped of [
      sample([{kind:'terrainBody',solid:true,points:[[wall,-1,.1],[wall,2,.1],[wall,1,.2]]}]),
      sample([], [{kind:'bridge',start:[wall,-1],end:[wall,2],width:r*.1}])
    ]){
      const [{x}]=stopped.parts[0].impacts;
      assert.ok((x-4)*dx>0&&(x-wall)*dx<0);
    }
  }
});

test('A2 column pruning keeps both windings, boundary supports and swept contacts',()=>{
  const p=commit(flat()),reference=buildWorldCollision({...p,cte:{...p.cte,adaptiveVersion:undefined}});
  const indexed=buildWorldCollision(p);
  let removed=0;
  for(let i=0;i<1000;i++){
    const x=(i*7.13)%32,y=(i*3.27)%24;
    const a={x,y,z:1},b={x:x+.4,y:y-.6,z:-1};
    removed+=reference.faces(x,y,x,y).length-indexed.faces(x,y,x,y).length;
    assert.deepEqual(indexed.support(x,y),reference.support(x,y));
    assert.deepEqual(indexed.sweep(a,b,.24),reference.sweep(a,b,.24));
    assert.deepEqual(indexed.sweep(b,a,.1),reference.sweep(b,a,.1));
  }
  assert.ok(removed>0);
});

test('A2 layered support cache retains recent samples at rollover and evicts old ones',()=>{
  const p=commit(flat());
  p.cte.terrainBodyIds=['layered-fixture'];
  const collision=buildWorldCollision(p);
  let calls=0;
  const movement=createCteMovement(p,{...collision,supportSpans(...args){
    calls++;
    return collision.supportSpans(...args);
  }});
  const probe=i=>movement.surfaceAt(2+(i%256)/32,3+Math.floor(i/256)/32);
  const first=probe(0);
  for(let i=1;i<16383;i++)probe(i);
  const recent=probe(16383);
  assert.equal(calls,16384);
  probe(16384);
  assert.deepEqual(probe(16383),recent);
  assert.equal(calls,16385);
  assert.deepEqual(probe(0),first);
  assert.equal(calls,16386);
});

test('A3 editor invalidates evaluated regions and reuses unchanged rock after a local edit',async()=>{
  const {makeTerrainBody}=await import('../src/cte/terrain-sculpt.mjs');
  const map=flat(),cache={};
  map.terrainBodies=[makeTerrainBody('rock',[16,12,5],[2,2,1])];
  const compile=()=>{
    const adaptiveStats=[];
    const p=buildCtePacket(map,{}, {draft:true,cache,adaptiveStats});
    assert.deepEqual(p,buildCtePacket(map,{}, {draft:true}));
    return adaptiveStats.filter(r=>r.region!=='protected');
  };
  assert.ok(compile().every(r=>!r.reused));
  assert.ok(compile().every(r=>r.reused));
  map.terrain.heights[0]+=.25;
  const edited=compile();
  assert.ok(edited.some(r=>r.kind==='ground'&&!r.reused));
  assert.ok(edited.some(r=>r.kind==='terrainBody'&&r.reused));
  map.terrain.heights[0]-=.25;
  compile();
});

test('A4 repaint keeps untouched patches and matches cold evaluation across rock, dirt and undo',()=>{
  const map=flat(),cache={};
  const t=map.terrain;
  for(let i=0;i<t.heights.length;i++)t.heights[i]=.4*Math.sin(i*.24);
  t.materials.fill('rock');
  const draw=()=>{
    const draft=buildCtePacket(map,{}, {draft:true,cache});
    assert.deepEqual(draft,buildCtePacket(map,{}, {draft:true}));
    return cache.paint.surface;
  };
  const initial=draw(),i=8*32+6;
  t.materials[i]='dirt';
  const painted=draw();
  assert.equal(painted[600],initial[600]);
  assert.notEqual(painted[i+1],initial[i+1]);
  (t.visualMaterials??={})[i]='cave-sediment';
  draw();
  delete t.visualMaterials[i];
  t.materials[i]='rock';
  assert.deepEqual(draw(),initial);
  t.surfaceSeed=78;
  assert.notEqual(draw()[600],initial[600]);
});
