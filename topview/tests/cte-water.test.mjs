import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {buildCtePacket, loadCteMap, previewCteFlood, serializeCteMap} from '../src/cte/map.mjs';
import {WATER_DEPTH_LIMIT} from '../src/cte/water.mjs';

const catalog=JSON.parse(readFileSync(new URL('../editable/terrain/doodads.json',import.meta.url),'utf8'));

function map(width,height,heights,origin=[0,0]) {
  return {schemaVersion:1,mapId:'water-check',waterPolicy:'depth',grid:{width,height,cellMeters:1,origin},
    terrain:{surfaceId:'ground',heights,materials:Array(width*height).fill('dirt'),
      voidMask:Array(width*height).fill(false),cliffEdges:[],splitVertices:[]},
    water:[],entities:[],structures:[],locations:[]};
}

const add = (source,id,fill)=>{
  const {seed,level,cells,halves}=fill;
  source.water.push({id,seed,level,cells,halves,flow:[.6,-.3]});
};

test('Flood uses the wet part of shared edges, crossing a saddle only above its exact terrain height',()=>{
  const source=map(4,2,[2,2,2,2,2,2,-1,.3,-.6,2,2,2,2,2,2]);
  const terrain=structuredClone(source.terrain);
  const left=previewCteFlood(source,{x:1,y:1},0);
  const right=previewCteFlood(source,{x:3,y:1},0);
  assert.ok(left.area>right.area);
  assert.ok(!left.halves.some(ref=>right.halves.some(other=>ref.join()===other.join())));
  const saddle=previewCteFlood(source,{x:1,y:1},.3);
  assert.ok(!saddle.halves.some(ref=>right.halves.some(other=>ref.join()===other.join())));
  const overflow=previewCteFlood(source,{x:1,y:1},.31);
  assert.ok(overflow.halves.length>left.halves.length);
  assert.ok(right.halves.every(ref=>overflow.halves.some(other=>ref.join()===other.join())));
  assert.equal(overflow.openEdges.length,0);
  assert.deepEqual(source.terrain,terrain);
  assert.deepEqual(source.water,[]);
  assert.throws(()=>previewCteFlood(source,{x:2,y:1},0),/수위 아래/);
});

test('Opposite wet triangles can own the same cell at two levels without sharing wet area',()=>{
  const source=map(1,1,[1,-1,-1,1],[3,5]);
  const a=previewCteFlood(source,{x:3.85,y:5.15},.25),b=previewCteFlood(source,{x:3.15,y:5.85},-.25);
  assert.deepEqual(a.halves,[[0,0,0]]);
  assert.deepEqual(b.halves,[[0,0,1]]);
  assert.equal(a.openEdges.length,2);
  assert.deepEqual(a.cells,b.cells);
  add(source,'first',a); add(source,'second',b);
  const withOwners=previewCteFlood(source,a.seed,a.level,{excludeId:'first'});
  assert.deepEqual(withOwners.contacts,[]);
  assert.deepEqual(previewCteFlood(source,a.seed,a.level).contacts,
    [{id:'first',kind:'overlap',level:.25,differentLevel:false}]);
  const above=previewCteFlood(source,a.seed,1.01);
  assert.equal(above.halves.length,2);
  assert.ok(above.contacts.some(row=>row.id==='second'&&row.kind==='overlap'&&row.differentLevel));
  const packet=buildCtePacket(loadCteMap(serializeCteMap(source)),{},{draft:true});
  assert.deepEqual(packet.diagnostics,[]);
  assert.equal(packet.cte.waterDepthLimit,WATER_DEPTH_LIMIT);
  assert.deepEqual([...packet.editorWaters.values()].map(row=>[...row.triangleMembers]),[[0],[1]]);
  const fields=Array.from({length:packet.surfaceFields.water.length/4},(_,i)=>packet.surfaceFields.water.slice(i*4,i*4+4));
  assert.ok(fields.every(([material,x,y])=>material===2&&x===.6&&y===-.3));
  assert.ok(fields.some(field=>field[3]>WATER_DEPTH_LIMIT));
  assert.ok(packet.cte.deepWater.every(region=>region.points.every(p=>p.length===3)));
});

test('Void diagonals and authored cliffs stay closed, including at an exact split edge pick',()=>{
  const voids=map(2,2,Array(9).fill(-1));
  voids.terrain.voidMask=[false,true,true,false];
  assert.equal(previewCteFlood(voids,{x:.4,y:.4},0).halves.length,2);
  assert.throws(()=>previewCteFlood(voids,{x:1.5,y:.5},0),/수위 아래/);

  const cliff=map(2,1,Array(6).fill(-1));
  cliff.terrain.cliffEdges=[{axis:'y',x:1,y:0}];
  add(cliff,'left',previewCteFlood(cliff,{x:.5,y:.5},0));
  const right=previewCteFlood(cliff,{x:1.5,y:.5},0);
  assert.deepEqual(right.cells,[[1,0]]);
  assert.deepEqual(right.contacts,[{id:'left',kind:'cliff',level:0,differentLevel:false}]);
  add(cliff,'right',right);
  assert.doesNotThrow(()=>buildCtePacket(cliff));
  cliff.terrain.splitVertices=[{x:1,y:0,cellX:0,cellY:0,z:1},{x:1,y:1,cellX:0,cellY:0,z:1}];
  assert.throws(()=>previewCteFlood(cliff,{x:1,y:.5},0),/수위 아래/);
  const lower=previewCteFlood(cliff,{x:1,y:.5,triangle:[1,0,1]},0);
  assert.deepEqual(lower.seed,{x:1,y:.5,triangle:[1,0,1]});
  assert.deepEqual(lower.cells,[[1,0]]);
});

test('Fixed wet membership keeps a useful draft after terrain edits, with separate conflict diagnostics',()=>{
  const source=map(4,2,[2,2,2,2,2,2,-1,.3,-.6,2,2,2,2,2,2]);
  const fill=previewCteFlood(source,{x:1,y:1},0);
  add(source,'pool',fill);
  assert.doesNotThrow(()=>buildCtePacket(source));
  source.terrain.heights[7]=-.2;
  const draft=buildCtePacket(source,{},{draft:true});
  assert.match(draft.diagnostics[0].message,/leaks into unassigned triangle/);
  assert.equal(draft.editorWaters.get('pool').wetFaces.size,fill.halves.length);
  assert.throws(()=>buildCtePacket(source),/leaks into unassigned triangle/);
  const refill=previewCteFlood(source,fill.seed,0,{excludeId:'pool'});
  assert.ok(refill.halves.length>fill.halves.length);
  assert.deepEqual(refill.contacts,[]);
  source.water=[];
  add(source,'pool',refill);
  assert.doesNotThrow(()=>buildCtePacket(source));
  source.terrain.heights[6]=.2;
  assert.ok(buildCtePacket(source,{},{draft:true}).diagnostics.some(row=>/seed is dry/.test(row.message)));
});

test('Draft rejects true ownership overlap and incompatible levels along a continuous edge',()=>{
  const source=map(1,1,[-1,-1,-1,-1]);
  add(source,'first',{seed:{x:.8,y:.2},level:.1,cells:[[0,0]],halves:[[0,0,0]]});
  add(source,'second',{seed:{x:.2,y:.8},level:-.1,cells:[[0,0]],halves:[[0,0,1]]});
  assert.throws(()=>buildCtePacket(source),/different water levels require a cliff/);
  source.water[1].halves.push([0,0,0]);
  const draft=buildCtePacket(source,{},{draft:true});
  assert.ok(draft.diagnostics.some(row=>row.id==='second'&&/overlaps first/.test(row.message)));
  assert.equal(draft.editorWaters.get('second').wetFaces.size,1);
  assert.equal(draft.collision.surfaces.filter(row=>row.kind==='water').length,2);
});

test('Shallow water keeps the ground walkable while registered Doodads still need a dry foundation',()=>{
  const source=map(8,8,Array(81).fill(-.3));
  source.terrain.materials.fill('grass');
  add(source,'ford',previewCteFlood(source,{x:1.4,y:1.6},0));
  source.entities=[{id:'actor',kind:'unit',surfaceId:'ground',x:1.4,y:1.6,radius:.2},
    {id:'pine',kind:'doodad',surfaceId:'ground',asset:'pine_a',x:5,y:5},
    {id:'tower',kind:'doodad',surfaceId:'ground',asset:'lookout',x:2,y:5,editorBuilding:true}];
  const draft=buildCtePacket(source,catalog,{draft:true});
  assert.deepEqual(draft.placements.map(p=>p.id),['actor']);
  assert.equal(draft.placements[0].z,-.3);
  assert.ok(['pine','tower'].every(id=>draft.diagnostics.some(row=>row.id===id&&/must be dry/.test(row.message))));
});
