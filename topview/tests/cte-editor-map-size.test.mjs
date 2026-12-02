import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {DEFAULT_CELL_METERS,makeNewMap,newMapContent} from '../editor/map-size-dialog.mjs';
import {fitMapSize} from '../editor/map-size.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket} from '../src/cte/map.mjs';

const read=async file=>JSON.parse(await readFile(new URL(file,import.meta.url),'utf8'));
const [lab,catalog]=await Promise.all([
  read('../editable/cte/cte-lab.hmap.json'),
  read('../editable/terrain/doodads.json')
]);

function form(overrides={}) {
  const data=new FormData();
  for(const [key,value] of Object.entries({width:150,height:70,playInset:8,cell:DEFAULT_CELL_METERS,
    title:'골짜기',tileset:'dirt',initialHeight:3,startTerrain:'flat',...overrides}))data.set(key,value);
  return data;
}

test('metric map creation preserves the exact playable margins and accepts terrain starting options',()=>{
  const flat=makeNewMap(form());
  assert.deepEqual(flat.grid,{width:150,height:70,cellMeters:1,origin:[0,0]});
  assert.match(newMapContent(),/name="cell"[^>]*value="1"/);
  assert.deepEqual(flat.playBounds,[8,8,142,62]);
  assert.deepEqual([...new Set(flat.terrain.heights)],[3]);
  assert.deepEqual([...new Set(flat.terrain.materials)],['dirt']);
  const custom=makeNewMap(form({width:151,height:73,cell:2}));
  assert.deepEqual(custom.grid,{width:76,height:37,cellMeters:2,origin:[0,0]});
  assert.throws(()=>makeNewMap(form({playInset:35})),/플레이 여백/);

  const preset=makeNewMap(form({startTerrain:'preset',preset:'valley'}));
  assert.equal(preset.authoring.randomSurface.preset,'valley');
  assert.notDeepEqual(preset.terrain.heights,flat.terrain.heights);
  const generated=form({startTerrain:'random'});
  assert.deepEqual(makeNewMap(generated,42),makeNewMap(generated,42));
  assert.notDeepEqual(makeNewMap(generated,42).terrain.heights,makeNewMap(generated,43).terrain.heights);
});

test('rectangular fitting preserves the authored height field, materials, bounds and location notes',()=>{
  const before=createMap({width:12,height:8,cellMeters:2,playInset:1,initialHeight:0});
  for(let y=0;y<=8;y++)for(let x=0;x<=12;x++)
    before.terrain.heights[y*13+x]=x/2+y;
  before.terrain.materials[7]='path';
  before.locations.push({id:'review',name:'검수',note:'원본 메모',rect:{x:4,y:4,width:4,height:4}});
  const original=structuredClone(before);
  const result=fitMapSize(before,24,4,'top-left');
  assert.deepEqual(before,original);
  assert.deepEqual(result.newBounds,[0,0,48,8]);
  assert.deepEqual(result.map.playBounds,[4,1,44,7]);
  assert.equal(result.map.terrain.heights[25*2+12],7);
  assert.deepEqual(result.map.locations[0],{...before.locations[0],rect:{x:8,y:2,width:8,height:2}});
  assert.equal(result.removedCells,0);
  buildCtePacket(result.map,catalog);
});

test('exact scaling keeps legacy Lab cliff fans, two water levels and executable bridges',()=>{
  const result=fitMapSize(lab,64,50,'top-left');
  const packet=buildCtePacket(result.map,catalog);
  assert.deepEqual(result.map.water.map(({level})=>level),lab.water.map(({level})=>level));
  assert.ok(result.map.terrain.splitVertices.length>=lab.terrain.splitVertices.length);
  assert.equal(packet.cte.links.length,2);
  assert.equal(packet.falls.length,1);
  assert.deepEqual(packet.placements.map(({id})=>id),lab.entities.map(({id})=>id));
});

test('changing cell size interpolates triangle heights and keeps the same extent and world coordinates',()=>{
  const original=createMap({width:40,height:30,cellMeters:1});
  original.grid.origin=[7,-4];
  original.playBounds=[9,-2,45,24];
  original.environment.cameraBounds=[7,-4,47,26];
  const {heights,materials,voidMask}=original.terrain;
  heights[3*41+11]=2;
  heights[4*41+10]=4;
  heights[4*41+11]=8;
  materials[3*40+10]='path';
  voidMask[18*40+17]=true;
  original.locations.push({id:'keep',name:'위치',note:'메모',rect:{x:10.2,y:7.1,width:4.6,height:3.5}});
  original.entities.push({id:'p-archer',kind:'unit',asset:'seolo',team:'player',x:11.25,y:1.5,
    rotation:.35,radius:.28,surfaceId:original.terrain.surfaceId});
  const source=structuredClone(original);
  const result=fitMapSize(source,80,60,'bottom-right',{cellMeters:.5});
  assert.deepEqual(source,original);
  assert.deepEqual(result.map.grid,{width:80,height:60,cellMeters:.5,origin:[7,-4]});
  assert.deepEqual(result.newBounds,result.oldBounds);
  assert.deepEqual(result.map.playBounds,source.playBounds);
  assert.deepEqual(result.map.environment.cameraBounds,source.environment.cameraBounds);
  assert.deepEqual(result.map.entities,source.entities);
  assert.deepEqual(result.map.locations,source.locations);
  assert.equal(result.map.terrain.heights[7*81+21],4);
  assert.equal(result.map.terrain.materials[6*80+20],'path');
  assert.equal(result.map.terrain.voidMask.filter(Boolean).length,4);
  assert.deepEqual(fitMapSize(result.map,40,30,'center',{cellMeters:1}).map,source);
  const snapped=fitMapSize(source,67,50,'center',{cellMeters:.6});
  assert.equal(snapped.map.grid.cellMeters,.6);
  const [left,top,right,bottom]=snapped.newBounds;
  assert.ok(Math.abs(right-left-40.2)<1e-8);
  assert.ok(Math.abs((left+right)/2-27)<1e-8);
  assert.equal(bottom-top,30);
});

test('refining the grid preserves cliff faces, water levels and a specified connector drop',()=>{
  const source=structuredClone(lab),row=source.structures.find(row=>row.kind==='stairs');
  [row.start,row.end]=[row.end,row.start];
  row.drop=1.05;
  const before=buildCtePacket(source,catalog);
  const {width,height,cellMeters}=source.grid;
  const {map,warnings}=fitMapSize(source,width*2,height*2,'center',{cellMeters:cellMeters/2});
  const after=buildCtePacket(map,catalog);
  assert.deepEqual(warnings,[]);
  assert.deepEqual(map.structures,source.structures);
  assert.deepEqual(map.water.map(({id,level,flow})=>({id,level,flow})),
    source.water.map(({id,level,flow})=>({id,level,flow})));
  assert.deepEqual(after.cte.links,before.cte.links);
  assert.equal(after.falls.length,before.falls.length);
  assert.deepEqual(after.placements.map(({id})=>id),before.placements.map(({id})=>id));
});
