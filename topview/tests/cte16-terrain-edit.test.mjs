import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buildCtePacket,cteTerrainTopology,previewCteFlood} from '../src/cte/map.mjs';
import {copyTerrain,createMap,createTerrainStroke,generateTerrain,pasteTerrain,resizeMap,transformMap,
  transformTerrainSelection} from '../editor/terrain-edit.mjs';
import {mapHistory,translateItem} from '../editor/document.mjs';

const corners=(source,x,y)=>{
  const topo=cteTerrainTopology(source),c=topo.cell(x,y);
  return [[x,y],[x+1,y],[x+1,y+1],[x,y+1]].map(p=>topo.corner(...p,c));
};

test('Moving a newly authored waterfall translates shared lip endpoints exactly once',()=>{
  const start=[2,3],end=[4,6];
  const row={start,end,lip:[start,[4,3],end],from:'upper',to:'lower'};
  const moved=translateItem(row,10,-2);
  assert.deepEqual(moved.lip,[[12,1],[14,1],[14,4]]);
  assert.deepEqual(moved.start,moved.lip[0]);
  assert.deepEqual(moved.end,moved.lip.at(-1));
  assert.deepEqual(row.lip,[[2,3],[4,3],[4,6]]);
});

test('new map defaults drive anchored resize without moving retained world geometry',()=>{
  const map=createMap({width:8,height:6,cellMeters:1,tileset:'yeonmok',material:'dirt',initialHeight:1.25});
  map.grid.origin=[10,20];
  map.playBounds=[10,20,18,26];
  map.environment.cameraBounds=[5,15,22,30];
  map.locations.push({id:'loc-1',name:'둑',note:'두 줄\nKeep me',rect:{x:11,y:21,width:4,height:3},other:'보존'});
  map.water.push({id:'creek',level:3,flow:[0,1],cells:[[2,3],[3,3],[4,3],[5,3]],
    halves:[[2,3,0],[3,3,0],[4,3,0],[5,3,0]],seed:{x:12.7,y:23.2,triangle:[2,3,0]}});
  map.structures.push({id:'ramp-1',kind:'ramp',start:[13,23],end:[15,23],width:1.1});
  map.entities.push({id:'actor',kind:'unit',x:15,y:23,surfaceId:'ramp-1'});
  createTerrainStroke(map).apply([[3,0]],{tool:'cliff',level:4});
  const before=structuredClone(map);
  const larger=resizeMap(map,9,9,'center');
  assert.deepEqual(larger.map.grid.origin,[9,18]);
  assert.deepEqual(larger.oldBounds,[10,20,18,26]);
  assert.deepEqual(larger.newBounds,[9,18,18,27]);
  // CTE1.7 keeps established world domains when extending terrain alone.
  assert.deepEqual(larger.map.playBounds,map.playBounds);
  assert.deepEqual(larger.map.environment.cameraBounds,map.environment.cameraBounds);
  assert.deepEqual(resizeMap(map,9,9,'center',{expandPlayBounds:true}).map.playBounds,larger.newBounds);
  assert.deepEqual(corners(larger.map,4,2),corners(map,3,0));
  assert.deepEqual(corners(larger.map,3,2),corners(map,2,0));
  assert.equal(larger.map.terrain.heights[0],1.25);
  assert.equal(larger.map.terrain.materials[0],'dirt');
  assert.deepEqual(larger.map.water[0].seed,{x:12.7,y:23.2,triangle:[3,5,0]});
  const smaller=resizeMap(map,4,4,'bottom-right');
  assert.deepEqual(smaller.map.grid.origin,[14,22]);
  assert.equal(smaller.removedCells,32);
  assert.deepEqual(smaller.map.locations[0],{...map.locations[0],rect:{x:14,y:22,width:1,height:2}});
  assert.deepEqual(smaller.map.water[0].halves,[[0,1,0],[1,1,0]]);
  assert.deepEqual(smaller.changes.water,[{id:'creek',kind:'cropped'},{id:'creek',kind:'seed'}]);
  assert.deepEqual(smaller.changes.structures,[{id:'ramp-1',kind:'removed'}]);
  assert.deepEqual(smaller.changes.entities,[{id:'actor',kind:'removed'}]);
  assert.deepEqual(map,before);
  const history=mapHistory(),edited=smaller.map,expected=structuredClone(edited);
  history.reset();history.commit(map,edited,'크기 변경');
  history.undo(edited);assert.deepEqual(edited,map);
  history.redo(edited);assert.deepEqual(edited,expected);
});

test('seeded terrain has four distinct correlated forms and selection edits preserve cliff fans',()=>{
  const map=createMap({width:34,height:27,initialHeight:2});
  createTerrainStroke(map).apply([[16,13]],{tool:'cliff',level:5});
  const before=structuredClone(map),options={seed:14473,base:10,range:12,correlation:18,detail:40};
  const presets=['rolling','ridged','valley','mixed'];
  const variants=presets.map(preset=>generateTerrain(map,{...options,preset}));
  assert.deepEqual(variants[0],generateTerrain(map,options));
  assert.notDeepEqual(variants[0].terrain.heights,generateTerrain(map,{...options,seed:14474}).terrain.heights);
  assert.equal(new Set(variants.map(v=>JSON.stringify(v.terrain.heights))).size,4);
  for(const variant of variants){
    const z=variant.terrain.heights;
    assert.equal(Math.min(...z),4);assert.equal(Math.max(...z),16);
    assert.deepEqual(variant.terrain.cliffEdges,map.terrain.cliffEdges);
    assert.deepEqual(variant.terrain.materials,map.terrain.materials);
  }
  const heights=variants[0].terrain.heights;
  const difference=span=>heights.slice(0,34-span).reduce((sum,h,i)=>sum+Math.abs(h-heights[i+span]),0)/(34-span);
  assert.ok(difference(1)<difference(6)*.5);
  const rect={x:10,y:9,width:12,height:10};
  const partial=generateTerrain(map,{...options,rect,preset:'valley',mode:'add'});
  assert.deepEqual(corners(partial,9,13),corners(map,9,13));
  assert.deepEqual(corners(partial,20,8),corners(map,20,8));
  const high=corners(partial,16,13)[0][2],low=corners(partial,15,13)[1][2];
  assert.ok(Math.abs(high-low-3)<1e-8);
  assert.deepEqual(partial.authoring.randomSurface.rect,rect);
  assert.deepEqual(map,before);
});

test('copy and transforms reproject wet halves and retain seeds, waterfall links and extra data',()=>{
  const map=createMap({width:10,height:8,cellMeters:1,initialHeight:2});
  map.terrain.voidMask.fill(true);
  map.terrain.voidMask[2*10+2]=false;
  map.terrain.voidMask[2*10+4]=false;
  map.terrain.heights[2*11+3]=0;
  map.terrain.heights[2*11+5]=-1;
  for(const [id,x,level] of [['upper',2,1],['lower',4,.5]]){
    const flood=previewCteFlood(map,{x:x+.85,y:2.1,triangle:[x,2,0]},level);
    map.water.push({id,level,flow:[1,.25],cells:flood.cells,halves:flood.halves,
      seed:{...flood.seed,triangle:[x,2,0],remark:'keep'},extra:true});
  }
  assert.deepEqual(map.water.map(row=>row.halves),[[[2,2,0]],[[4,2,0]]]);
  const draft=structuredClone(map);
  assert.throws(()=>createTerrainStroke(draft).apply([[2,2]],{tool:'eraseWater'}),/배수/);
  assert.deepEqual(draft,map);
  const notes=[];
  const rotated=transformMap(map,'rotateCW',{onWaterRemap:ids=>notes.push(...ids)});
  assert.deepEqual(notes,['upper','lower']);
  assert.deepEqual(rotated.water[0].halves,[[5,2,0],[5,2,1]]);
  assert.deepEqual(rotated.water[0].flow,[-.25,1]);
  assert.equal(rotated.water[0].seed.remark,'keep');
  assert.ok(buildCtePacket(rotated).surfaces.water.length>0);
  map.structures.push({id:'falls-1',kind:'waterfall',from:'upper',to:'lower',start:[2.4,2.3],end:[3.7,2.5],
    lip:[[2.4,2.3],[3.7,2.3],[3.7,2.5]],comment:'keep'});
  const clip=copyTerrain(map,{x:1,y:1,width:5,height:3});
  assert.equal(clip.structures[0].id,'falls-1');
  const flipped=transformTerrainSelection(map,{x:1,y:1,width:5,height:3},'flipX').map;
  assert.equal(flipped.structures[0].id,'falls-1');
  assert.equal(flipped.structures[0].from,'upper');
  assert.deepEqual(flipped.structures[0].lip,[[4.6,2.3],[3.3,2.3],[3.3,2.5]]);
  const target=createMap({width:10,height:8,cellMeters:1,initialHeight:2});
  pasteTerrain(target,clip,3,3,.25);
  assert.equal(target.water[0].level,1.25);
  assert.deepEqual(target.water[0].halves,[[4,4,0]]);
  assert.deepEqual(target.water[0].seed.triangle,[4,4,0]);
  assert.equal(target.structures[0].from,target.water[0].id);
  assert.equal(target.structures[0].to,target.water[1].id);
  assert.ok(Math.abs(target.structures[0].lip[1][0]-5.7)<1e-8);
  assert.equal(target.structures[0].comment,'keep');
});

test('a diagonal-changing transform keeps both former water owners and exposes new contact',()=>{
  const map=createMap({width:4,height:4,cellMeters:1,initialHeight:3});
  map.terrain.voidMask.fill(true);
  map.terrain.voidMask[1*4+1]=false;
  map.terrain.heights[1*5+2]=0;
  map.terrain.heights[2*5+1]=0;
  for(const [id,x,y,level] of [['one',1.9,1.05,1],['two',1.05,1.9,.8]]){
    const fill=previewCteFlood(map,{x,y},level);
    map.water.push({id,level,flow:[0,0],cells:fill.cells,halves:fill.halves,seed:fill.seed});
  }
  assert.equal(buildCtePacket(map).surfaces.water.length,18);
  const reflected=transformMap(map,'flipX');
  assert.deepEqual(reflected.water.map(r=>r.id),['one','two']);
  assert.ok(reflected.water.every(r=>r.halves.length===1));
  assert.notDeepEqual(reflected.water[0].halves,reflected.water[1].halves);
  const draft=buildCtePacket(reflected,{}, {draft:true});
  assert.ok(draft.diagnostics.some(d=>d.message.includes('different water levels')));
});
