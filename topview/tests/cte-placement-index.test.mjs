import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,previewCteFlood,resolveCtePlacement} from '../src/cte/map.mjs';
import {createCtePlacementIndex,placementOverlaps} from '../src/cte/movement.mjs';

const catalog=JSON.parse(await readFile(new URL('../editable/terrain/doodads.json',import.meta.url)));
const rock=(id,x,y)=>({id,x,y,kind:'doodad',asset:'rock_small',surfaceId:'ground'});
const ring=(x,y)=>[{x,y},{x:x+1,y},{x:x+1,y:y+1},{x,y:y+1}];

test('the placement hash retains brute-force order and covers all rings, large objects and grid seams',()=>{
  const rows=Array.from({length:500},(_,i)=>({
    id:String(i),x:(i%23-11)*3.5,y:(Math.floor(i/23)-12)*3.5,radius:.75,
    ...(i%3===0?{foundations:[ring((i%23-11)*3.5,Math.floor(i/23)*3.5-44)]}:{})
  }));
  rows.unshift({id:'large',x:-4,y:4,radius:1000});
  rows.push({id:'seam',x:14,y:19,radius:.4,foundations:[ring(-5,3),ring(-1,4)]});
  const index=createCtePlacementIndex(rows);
  for(let i=0;i<rows.length;i+=2){
    const shape={x:i%19-9,y:i%27-13,radius:1.15};
    const checked=index.query(shape);
    assert.ok(checked.length<12);
    assert.deepEqual(checked.filter(row=>placementOverlaps(shape,row)),
      rows.filter(row=>placementOverlaps(shape,row)));
  }
  const point={x:-4+1e-8,y:3.5,radius:0};
  assert.deepEqual(index.query(point).filter(row=>placementOverlaps(point,row)),
    rows.filter(row=>placementOverlaps(point,row)));
  assert.equal(index.queryBounds(-2000,-2000,2000,2000).length,rows.length);
  const moved={...rows[0],x:4000};
  index.add(moved);
  index.remove('seam');
  assert.equal(index.get('large'),moved);
  assert.equal(index.query(point).some(row=>row.id==='large'||row.id==='seam'),false);
});

test('strict and draft placement keep the first overlap, including distinct support levels',()=>{
  const map=createMap({width:30,height:24,cellMeters:1});
  const early=rock('early',5,6),late=rock('late',5.1,6.2),overlap=rock('overlap',5.2,6);
  map.entities.push(early,{id:'air',x:5.2,y:6,kind:'unit',asset:'crow',surfaceId:'ground',airborne:true,z:3},late,overlap);
  const draft=buildCtePacket(map,catalog,{draft:true}), index=createCtePlacementIndex(draft.placements);
  assert.deepEqual(draft.placements.map(row=>row.id),['early','air']);
  assert.deepEqual(draft.diagnostics.map(row=>row.message),[
    'late: footprint overlaps early at (5.1, 6.2)','overlap: footprint overlaps early at (5.2, 6)'
  ]);
  assert.throws(()=>buildCtePacket(map,catalog),/late: footprint overlaps early/);
  const common={collision:draft.editorCollision,movement:draft.editorSupportMovement,doodads:catalog};
  for(const options of [{placements:draft.placements},{placementIndex:index}])
    assert.throws(()=>resolveCtePlacement(overlap,{...common,...options}),/footprint overlaps early/);
});

test('terrain drafts retain distant supports, refresh nearby heights and keep strict-equivalent diagnostics',()=>{
  const map=createMap({width:26,height:24,cellMeters:1});
  map.entities.push(rock('near',5.4,5.4),rock('far',18.4,18.4));
  const cache={};
  const compile=()=>{
    const packet=buildCtePacket(map,catalog,{draft:true,cache});
    assert.deepEqual(packet,buildCtePacket(map,catalog,{draft:true}));
    return packet;
  };
  const original=compile();
  map.terrain.heights[5*27+5]+=.1;
  const changed=compile();
  assert.notEqual(changed.placements[0].z,original.placements[0].z);
  assert.equal(changed.placements[1],original.placements[1]);
  assert.equal(cache.stats.placementSupports.runs,3);
  assert.equal(cache.stats.placementSupports.hits,1);
  map.terrain.voidMask[5*26+5]=true;
  const voided=compile();
  assert.equal(voided.diagnostics[0].id,'near');
  assert.equal(voided.placements[0],original.placements[1]);
});

test('a flood level change refreshes depth-sensitive actors without reanchoring submerged props',()=>{
  const map=createMap({width:9,height:8,cellMeters:1,initialHeight:-.4});
  const water=previewCteFlood(map,{x:3,y:3},0);
  map.water.push({id:'pool',level:0,cells:water.cells,halves:water.halves,seed:water.seed,flow:[0,0]});
  map.entities.push(rock('wet-rock',3.2,3.2),
    {id:'hero',kind:'unit',asset:'seolo',x:5.2,y:3.2,surfaceId:'ground'});
  const cache={}, original=buildCtePacket(map,catalog,{draft:true,cache});
  assert.equal(original.placements.length,2);
  map.water[0].level=.25;
  const changed=buildCtePacket(map,catalog,{draft:true,cache});
  assert.deepEqual(changed,buildCtePacket(map,catalog,{draft:true}));
  assert.equal(changed.placements[0],original.placements[0]);
  assert.equal(changed.placements[0].z,-.4);
  assert.match(changed.diagnostics[0].message,/hero: water exceeds the walk depth/);
});
