import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {autoSurface,createTerrainStamp,previewTerrainStamp,readStampLibrary,writeStampLibrary} from '../editor/stamp-surface.mjs';
import {createMap,createTerrainStroke} from '../editor/terrain-edit.mjs';
import {buildCtePacket,cteTerrainTopology,previewCteFlood} from '../src/cte/map.mjs';

const priorWatershed=()=>JSON.parse(readFileSync(new URL('../evidence/cte16/watershed.hmap.json',import.meta.url),'utf8'));
const vertices=(map,x,y)=>{
  const geo=cteTerrainTopology(map),cell=geo.cell(x,y);
  return [[x,y],[x+1,y],[x+1,y+1],[x,y+1]].map(p=>geo.corner(...p,cell)[2]);
};
const set=(map,x,y,z)=>map.terrain.heights[y*(map.grid.width+1)+x]=z;
const wet=(map,id,x,y,level)=>{
  const {seed,cells,halves}=previewCteFlood(map,{x,y},level);
  map.water.push({id,level,seed,cells,halves,flow:[0,0]});
};

test('A named stamp serializes its terrain only and resamples a scaled, rotated preview without touching shared vertices',()=>{
  const map=createMap({width:10,height:8,cellMeters:1,initialHeight:1});
  set(map,4,3,3);set(map,4,4,5);set(map,5,4,3);
  map.terrain.materials[4*10+4]='rock';
  map.locations.push({id:'loc-1',name:'Keep',rect:{x:2,y:2,width:1,height:1},note:'Keep source note'});
  const original=structuredClone(map);
  const stamp=createTerrainStamp(map,{x:2,y:2,width:6,height:4},{name:'능선'});
  assert.match(stamp.thumbnail,/^data:image\/svg\+xml,/);
  assert.deepEqual(stamp.source.locations,[]);
  const loaded=readStampLibrary(writeStampLibrary([stamp]))[0];
  assert.deepEqual(loaded,stamp);
  assert.throws(()=>readStampLibrary(writeStampLibrary([stamp,stamp])),/중복/);
  const target=createMap({width:20,height:18,cellMeters:1,initialHeight:12});
  const targetCopy=structuredClone(target);
  const placed=previewTerrainStamp(target,loaded,{x:4,y:2,rotation:90,scale:2,feather:2,zOffset:1});
  assert.deepEqual(placed.rect,{x:4,y:2,width:8,height:12});
  assert.equal(placed.zOffset,10);
  assert.ok(placed.map.terrain.heights.some(z=>z>13));
  assert.ok(placed.map.terrain.materials.includes('rock'));
  for(let x=4;x<=12;x++)assert.equal(placed.map.terrain.heights[2*21+x],12);
  assert.deepEqual(vertices(placed.map,3,7),vertices(target,3,7));
  assert.deepEqual(vertices(placed.map,7,14),vertices(target,7,14));
  assert.deepEqual(map,original);assert.deepEqual(target,targetCopy);
  const absolute=previewTerrainStamp(target,loaded,{x:3,y:3,heightMode:'absolute',zOffset:2,feather:0});
  assert.equal(absolute.zOffset,2);
  assert.equal(absolute.map.terrain.heights[5*21+5],7);
});

test('Feathering preserves the drop of an explicit interior cliff and rejects unsafe scaling',()=>{
  const level=createMap({width:10,height:8,cellMeters:1,initialHeight:3});
  createTerrainStroke(level).apply([[3,3]],{tool:'cliff',level:6});
  const stamp=createTerrainStamp(level,{x:1,y:1,width:6,height:6});
  const target=createMap({width:12,height:12,cellMeters:1,initialHeight:1});
  assert.throws(()=>previewTerrainStamp(target,stamp,{x:3,y:3,scale:2}),/1×/);
  const preview=previewTerrainStamp(target,stamp,{x:3,y:3,heightMode:'absolute',zOffset:1,feather:4});
  const packet=buildCtePacket(preview.map);
  assert.equal(packet.cte.cliffs.length,4);
  for(const cliff of packet.cte.cliffs)for(let i=0;i<2;i++)
    assert.ok(Math.abs(Math.abs(cliff.heights[0][i]-cliff.heights[1][i])-3)<1e-8);
  assert.deepEqual(vertices(preview.map,2,5),vertices(target,2,5));
});

test('A rotated wet stamp retains both actual falls, gives copied waters new IDs, and clears no recipient water',()=>{
  const map=priorWatershed(),rect={x:1,y:1,width:25,height:17};
  const dry=createTerrainStamp(map,rect);
  assert.deepEqual(dry.source.water,[]);assert.deepEqual(dry.source.structures,[]);
  const wetStamp=createTerrainStamp(map,rect,{name:'폭포',includeWater:true});
  const rebuilt=readStampLibrary(writeStampLibrary([wetStamp]))[0];
  assert.deepEqual(rebuilt.source.water,wetStamp.source.water);
  assert.equal(rebuilt.source.structures.length,2);
  const target=createMap({width:40,height:36,initialHeight:12.4});
  set(target,37,33,11);
  wet(target,'water-1',37*1.6,33*1.6,12);
  const before=structuredClone(target);
  const preview=previewTerrainStamp(target,rebuilt,{x:3,y:3,rotation:90,feather:2});
  assert.match(preview.warnings.join(' '),/삼각면/);
  const ids=new Set(preview.map.water.map(row=>row.id));
  assert.equal(ids.size,4);
  assert.deepEqual(preview.map.water[0],before.water[0]);
  for(const row of preview.map.structures){
    assert.ok(ids.has(row.from)&&ids.has(row.to));
    assert.notEqual(row.from,'water-1');assert.notEqual(row.to,'water-1');
    assert.ok(row.lip.length>=3);
  }
  assert.doesNotThrow(()=>buildCtePacket(preview.map));
  const reflected=previewTerrainStamp(target,rebuilt,{x:3,y:3,rotation:90,flipX:true,feather:2});
  assert.ok(!reflected.warnings.some(text=>text.includes('삼각면')));
  assert.deepEqual(reflected.map.water.slice(1).map(row=>row.halves.length),rebuilt.source.water.map(row=>row.halves.length));
  assert.doesNotThrow(()=>buildCtePacket(reflected.map));
  assert.deepEqual(target,before);
  const clipped=createTerrainStamp(map,{x:4,y:10,width:4,height:3},{includeWater:true});
  assert.deepEqual(clipped.source.water,[]);
  assert.match(clipped.warnings.join(' '),/선택 경계/);
});

test('A dry stamp preview crossing an existing wet cell keeps the existing water and exposes the contact',()=>{
  const target=createMap({width:18,height:14,initialHeight:2});
  set(target,8,7,0);
  wet(target,'pool',8*1.6,7*1.6,1);
  target.locations.push({id:'loc-1',name:'물가',rect:{x:8,y:8,width:1.5,height:1.5},note:'Keep the shore'});
  const source=createMap({width:6,height:6,initialHeight:8});
  const stamp=createTerrainStamp(source,{x:0,y:0,width:6,height:6});
  const preview=previewTerrainStamp(target,stamp,{x:5,y:4,heightMode:'absolute',feather:2});
  assert.match(preview.warnings.join(' '),/기존 수역 유지/);
  assert.deepEqual(preview.map.water,target.water);
  assert.deepEqual(preview.map.structures,target.structures);
  assert.deepEqual(preview.map.locations,target.locations);
});

function surfaces() {
  const width=16,height=14,map=createMap({width,height,cellMeters:1,initialHeight:2});
  for(let y=0;y<=height;y++)for(let x=7;x<=width;x++)set(map,x,y,2+Math.min(x-6,2)*1.2);
  set(map,12,10,3.5);wet(map,'pool',12,10,3.95);
  map.terrain.materials[3*width+6]='path';
  map.terrain.materials[2*width+1]='dirt';
  map.locations.push({id:'loc-1',name:'메모',rect:{x:6,y:2,width:2,height:3},note:'do not edit'});
  return map;
}

test('Auto Surface reads real wet polygons and triangle inclines and only changes materials',()=>{
  const map=surfaces(),width=map.grid.width,packet=buildCtePacket(map,{}, {draft:true});
  const prior=structuredClone(map);
  const auto=autoSurface(map,{packet,seed:104}),materials=auto.map.terrain.materials;
  assert.equal(materials[2*width+3],'grass');
  assert.equal(materials[2*width+6],'rock');
  assert.equal(materials[3*width+6],'path');
  assert.equal(materials[2*width+1],'dirt');
  for(const [x,y] of map.water[0].cells)assert.equal(materials[y*width+x],'dirt');
  assert.ok(auto.changed>0&&auto.counts.rock>0&&auto.counts.dirt>1);
  assert.ok(auto.protected>=2);
  assert.deepEqual({...auto.map,terrain:{...auto.map.terrain,materials:map.terrain.materials}},map);
  assert.deepEqual(autoSurface(map,{seed:104}).map,auto.map);
  const replaced=autoSurface(map,{protection:'replace'}).map.terrain.materials;
  assert.equal(replaced[2*width+1],'grass');
  assert.equal(replaced[3*width+6],'rock');
  assert.deepEqual(map,prior);
});

test('Selection and exterior scope never repaint an out-of-scope cell or cut across Play Bounds',()=>{
  const map=surfaces(),w=map.grid.width;
  const only=autoSurface(map,{scope:'selection',rect:{x:6,y:2,width:1,height:1},protection:'replace'});
  assert.equal(only.changed,1);
  assert.equal(only.map.terrain.materials[2*w+6],'rock');
  map.playBounds=[3.2,3.2,13.2,13.2];
  const exterior=autoSurface(map,{scope:'exterior',protection:'replace'}).map.terrain.materials;
  assert.equal(exterior[2*w+6],'rock');
  assert.equal(exterior[3*w+6],'path');
  assert.equal(exterior[4*w+6],'grass');
});
