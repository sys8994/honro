import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {makeNewMap} from '../editor/map-size-dialog.mjs';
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
  for(const [key,value] of Object.entries({width:150,height:70,playInset:8,cell:2,
    title:'골짜기',tileset:'dirt',initialHeight:3,startTerrain:'flat',...overrides}))data.set(key,value);
  return data;
}

test('metric map creation preserves the exact playable margins and accepts terrain starting options',()=>{
  const flat=makeNewMap(form());
  assert.deepEqual(flat.grid,{width:75,height:35,cellMeters:2,origin:[0,0]});
  assert.deepEqual(flat.playBounds,[8,8,142,62]);
  assert.deepEqual([...new Set(flat.terrain.heights)],[3]);
  assert.deepEqual([...new Set(flat.terrain.materials)],['dirt']);
  const custom=makeNewMap(form({width:151,height:73}));
  assert.equal(custom.grid.width*custom.grid.cellMeters,151);
  assert.equal(custom.grid.height*custom.grid.cellMeters,73);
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
