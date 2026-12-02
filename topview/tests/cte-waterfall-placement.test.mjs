import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createMap,createTerrainStroke} from '../editor/terrain-edit.mjs';
import {fitWaterfall} from '../editor/waterfall-fit.mjs';
import {buildCtePacket,cteTerrainTopology,previewCteFlood} from '../src/cte/map.mjs';

const map=()=>createMap({width:24,height:20,cellMeters:1});
const near=(actual,wanted)=>assert.ok(Math.abs(actual-wanted)<1e-7,`${actual} != ${wanted}`);
const row={id:'new-fall',kind:'waterfall',start:[7.5,10.5],end:[16.5,10.5],width:2.4,drop:1.6};
const fit=(source,request=row)=>fitWaterfall(source,request,buildCtePacket(source,{},{draft:true}));
const waterById=(source,id)=>source.water.find(region=>region.id===id);

function addPond(source,x,id,level) {
  const cells=Array.from({length:25},(_,i)=>[x+i%5,8+Math.floor(i/5)]);
  createTerrainStroke(source).apply(cells,{tool:'cliff',level:level-.4});
  const fill=previewCteFlood(source,{x:x+1.5,y:9.5},level);
  source.water.push({id,level,flow:[0,0],cells:fill.cells,halves:fill.halves,seed:fill.seed});
}

test('two click positions choose upper and lower pools, width, drop, and dry raised banks',()=>{
  const source=map(),before=structuredClone(source);
  for(const request of [row,{...row,start:row.end,end:row.start}]){
    const {map:next,row:fitted}=fit(source,request);
    const [fall]=buildCtePacket(next).falls;
    assert.deepEqual(fitted.upperPoint,request.start);
    assert.deepEqual(fitted.lowerPoint,request.end);
    const upper=waterById(next,fitted.from),lower=waterById(next,fitted.to);
    near(upper.level-lower.level,row.drop);
    assert.ok(upper.cells.some(([x,y])=>x===Math.floor(request.start[0])&&y===10));
    assert.ok(lower.cells.some(([x,y])=>x===Math.floor(request.end[0])&&y===10));
    near(fall.segments.reduce((width,s)=>width+Math.hypot(s.end[0]-s.start[0],s.end[1]-s.start[1]),0),row.width);
    assert.ok(fall.segments.every(s=>s.normal[0]===Math.sign(request.end[0]-request.start[0])));
    const topology=cteTerrainTopology(next);
    const wet=new Set(next.water.flatMap(region=>region.cells.map(p=>p.join(','))));
    for(const region of [upper,lower])for(const [x,y] of region.cells){
      for(const [a,b] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
        if(wet.has(`${a},${b}`))continue;
        const cell=topology.cell(a,b);
        for(const [u,v] of [[a,b],[a+1,b],[a,b+1],[a+1,b+1]])
          assert.ok(topology.corner(u,v,cell)[2]>region.level);
      }
    }
    assert.equal(next.terrain.heights[0],0);
  }
  assert.deepEqual(source,before);
});

test('the selected existing upper pool fixes the downstream level and retains its ID',()=>{
  const source=map();
  addPond(source,5,'upstream',2.5);
  addPond(source,15,'other-level',-.4);
  const {map:next,row:fitted}=fit(source);
  assert.equal(fitted.from,'upstream');
  assert.equal(waterById(next,fitted.from).level,2.5);
  near(waterById(next,fitted.to).level,.9);
  assert.equal(waterById(next,'other-level').level,-.4);
  assert.ok(waterById(next,'other-level').cells.some(([x,y])=>x===19&&y===12));
  assert.equal(buildCtePacket(next).falls.length,1);
});

test('a downstream-only existing pool fixes the lower level and raises the upper pool',()=>{
  const source=map();
  addPond(source,15,'downstream',-.4);
  const {map:next,row:fitted}=fit(source);
  assert.equal(fitted.to,'downstream');
  assert.equal(waterById(next,fitted.to).level,-.4);
  near(waterById(next,fitted.from).level,1.2);
  assert.equal(buildCtePacket(next).falls.length,1);
});
