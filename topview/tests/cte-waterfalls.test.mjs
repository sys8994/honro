import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createMap,createTerrainStroke} from '../editor/terrain-edit.mjs';
import {buildCtePacket} from '../src/cte/map.mjs';
import {nearestWaterfallCandidate,traceWaterfall,validateWaterfall,waterfallCandidates} from '../src/cte/waterfalls.mjs';

const region=(id,level,...cells)=>({id,level,members:new Set(cells)});
const stub=(cliffs,heights)=>{
  const edges=new Map(cliffs.map(([id,cells,ends,horizontal])=>[id,{id,cells,ends,horizontal}]));
  return {edges,corner:(x,y,c)=>[x,y,heights[c](x,y)]};
};

test('waterfall candidates require the correct half on each flank and clip to the lower wet edge and upper crest',()=>{
  const geometry=stub([
    ['wet',[0,1],[[0,1],[1,1]],true],
    ['covered',[2,3],[[1,1],[2,1]],true],
    ['wrong-fan',[4,5],[[2,1],[3,1]],true],
    ['submerged-crest',[6,7],[[3,1],[4,1]],true]
  ],[()=>6,x=>x,()=>10,()=>0,()=>6,()=>0,()=>.1,()=>0]);
  const high=region('high',6.2,0,2,4,6),low=region('low',.5,1,3,5,7);
  high.triangleMembers=new Set([1,5,8,13]);
  low.triangleMembers=new Set([2,6,10,14]);
  const choices=waterfallCandidates(geometry,new Map([['high',high],['low',low]]));
  assert.equal(choices.length,1);
  const [edge]=choices;
  assert.deepEqual(edge.start,[0,1]);
  assert.ok(Math.abs(edge.end[0]-.5)<1e-6);
  assert.deepEqual(edge.normal,[0,1]);
  assert.equal(nearestWaterfallCandidate(choices,[.8,1.4]),null);
  assert.throws(()=>traceWaterfall(choices,[0,1],[.8,1],{maxDistance:.1}),/같은 두 수역/);
});

test('two clicks along a real bend retain its corner and strict paths cannot take a diagonal shortcut',()=>{
  const geometry=stub([
    ['west',[0,1],[[0,1],[1,1]],true],
    ['east',[2,1],[[1,1],[1,2]],false]
  ],[()=>9,()=>0,()=>9]);
  const choices=waterfallCandidates(geometry,new Map([['high',region('high',9.2,0,2)],['low',region('low',.2,1)]]));
  const traced=traceWaterfall(choices,[.25,1.03],[1.03,1.8]);
  assert.deepEqual(traced.lip,[[.25,1],[1,1],[1,1.8]]);
  assert.equal(traced.upperZ-traced.lowerZ,9);
  const row={id:'fall-bend',...traced};
  const rendered=validateWaterfall(row,choices);
  assert.equal(rendered.curtain.length,2*18);
  assert.deepEqual(rendered.segments.map(s=>s.normal),[[0,1],[1,0]]);
  assert.throws(()=>validateWaterfall({...row,lip:[row.start,row.end]},choices),/폭포 너비 전체/);
  assert.throws(()=>validateWaterfall(row,choices,{falls:[rendered]}),/기존 낙수/);
  const deck={kind:'deck',start:[.7,.5],endZ:[2,2],dir:[0,1],across:[1,0],width:.6,length:1};
  assert.throws(()=>validateWaterfall(row,choices,{links:[deck]}),/교량/);
  assert.equal(validateWaterfall(row,choices,{links:[{...deck,endZ:[12,12]}]}).segments.length,2);
});

test('curtain heights follow shallow and tall drops rather than world altitude',()=>{
  for(const drop of [.18,6,9,12]){
    const bottom=-3.4,crest=bottom+drop/2;
    const geometry=stub([['lip',[0,1],[[0,1],[1,1]],true]],[()=>crest,()=>bottom-.2]);
    const choices=waterfallCandidates(geometry,new Map([
      ['upper',region('upper',bottom+drop,0)],['lower',region('lower',bottom,1)]
    ]));
    const trace=traceWaterfall(choices,[.1,1],[.9,1]);
    assert.ok(Math.abs(trace.upperZ-trace.lowerZ-drop)<1e-8);
    const {curtain}=validateWaterfall({id:'fall',...trace},choices);
    assert.equal(curtain[1],bottom);
    assert.equal(curtain[7],bottom+drop);
  }
});

test('three authored levels compile linked fall surfaces, and lowering one source preserves its invalid row',()=>{
  const map=createMap({width:7,height:7,cellMeters:1});
  map.waterPolicy='depth';
  const terrace=(inside,level)=>{
    const stamp=createTerrainStroke(map);
    stamp.apply(inside,{tool:'cliff',level});
    stamp.finish();
  };
  const square=(lo,hi)=>Array.from({length:(hi-lo)**2},(_,i)=>[lo+i%(hi-lo),lo+Math.floor(i/(hi-lo))]);
  const outer=square(0,7),middle=square(1,6),upper=square(2,5);
  const outside=(cells,lo,hi)=>cells.filter(([x,y])=>x<lo||x>=hi||y<lo||y>=hi);
  terrace(middle,3);
  terrace(upper,12);
  map.water=[
    {id:'pool-high',level:12.2,flow:[0,-.5],cells:upper},
    {id:'pool-mid',level:3.2,flow:[-.35,0],cells:outside(middle,2,5)},
    {id:'pool-low',level:.2,flow:[0,.2],cells:outside(outer,1,6)}
  ];
  const packet=buildCtePacket(map,{}, {draft:true}),can=packet.editorWaterfallCandidates;
  assert.deepEqual(packet.diagnostics,[]);
  for(const [id,from,to,start,end] of [
    ['fall-high','pool-high','pool-mid',[2.3,2],[3.8,2]],
    ['fall-mid','pool-mid','pool-low',[1.2,1],[1,2.4]]
  ]){
    const traced=traceWaterfall(can,start,end,{from,to});
    map.structures.push({id,kind:'waterfall',from,to,start:traced.start,end:traced.end,lip:traced.lip});
  }
  const valid=buildCtePacket(map);
  assert.deepEqual(valid.falls.map(fall=>fall.segments[0].upperZ-fall.segments[0].lowerZ),[9,3]);
  assert.deepEqual(valid.falls[1].segments[0].end,[1,1]);
  assert.deepEqual(valid.falls[1].segments[1].start,[1,1]);
  const collision=valid.collision.surfaces.filter(row=>row.kind==='water'&&row.id.startsWith('fall'));
  assert.deepEqual(collision.map(row=>row.landable),[false,false]);
  map.water[0].level=11.8;
  const revised=buildCtePacket(map,{}, {draft:true});
  assert.equal(revised.falls.length,1);
  assert.ok(revised.diagnostics.some(issue=>issue.id==='fall-high'));
  assert.equal(map.structures[0].from,'pool-high');
});
