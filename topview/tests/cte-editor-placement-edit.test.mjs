import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {indexMapRows,mapHistory,writeMapRow} from '../editor/document.mjs';
import {createEditorPlacements} from '../editor/placement-edit.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,serializeCteMap} from '../src/cte/map.mjs';

const catalog=JSON.parse(await readFile(new URL('../editable/terrain/doodads.json',import.meta.url)));

test('incremental placement replay promotes draft overlaps in author order and keeps movement blockers current',()=>{
  const map=createMap({width:26,height:12,cellMeters:1});
  const pine=(id,x)=>({id,x,y:5,kind:'doodad',asset:'pine_a',surfaceId:map.terrain.surfaceId});
  map.entities=[pine('first',4),pine('middle',4.75),pine('last',5.5),pine('far',20)];
  const compile=()=>buildCtePacket(map,catalog,{draft:true});
  const rows=indexMapRows(map),initial=compile(),local=createEditorPlacements(initial,catalog,rows);
  const parity=()=>{
    const fresh=compile();
    assert.deepEqual([...local.points.values()].filter(row=>!row.invalid).map(row=>row.id).sort(),
      fresh.placements.map(row=>row.id).sort());
    assert.deepEqual(local.issues().map(row=>row.message).sort(),fresh.diagnostics.map(row=>row.message).sort());
  };
  parity();
  assert.equal(local.points.get('middle').invalid,true);
  const previous=local.points.get('far');
  writeMapRow(map,rows,'entities','first',null);
  const delta=local.update(new Set(['first']),rows);
  parity();
  assert.deepEqual(delta.upsert.map(row=>row.id),['middle','last']);
  assert.deepEqual(delta.remove,['first']);
  assert.equal(delta.validated,3);
  assert.equal(local.points.get('far'),previous);
  assert.equal(local.movement.canStand(local.movement.surfaceAt(4,5),.05),true);
  assert.equal(local.movement.canStand(local.movement.surfaceAt(4.75,5),.05),false);
  writeMapRow(map,rows,'entities','middle',{...rows.get('middle').row,x:10});
  local.update(new Set(['middle']),rows);
  parity();
  assert.equal(local.movement.canStand(local.movement.surfaceAt(4.75,5),.05),true);
  assert.equal(local.movement.canStand(local.movement.surfaceAt(10,5),.05),false);
});

test('row history preserves untouched data and serializes changes in source order',()=>{
  const map=createMap({width:12,height:12});
  map.entities=['a','b','c','d'].map(id=>({id,kind:'doodad',asset:'pine_a',x:4,y:4}));
  const terrain=map.terrain,indexed=indexMapRows(map),history=mapHistory(),previous=serializeCteMap(map);
  const changes=[],write=(id,row)=>{
    const collection='entities',before=indexed.get(id);
    writeMapRow(map,indexed,collection,id,row);
    changes.push({id,collection,before,after:indexed.get(id)});
  };
  write('c',null);write('a',null);write('d',{...indexed.get('d').row,rotation:Math.PI/4});
  write('e',{id:'e',kind:'doodad',asset:'pine_a',x:8,y:4});
  assert.ok(history.commitRows(changes,'배치 편집'));
  const changed=serializeCteMap(map);
  assert.equal(history.undo(map,indexed),'배치 편집');
  assert.equal(serializeCteMap(map),previous);
  assert.equal(history.redo(map,indexed),'배치 편집');
  assert.equal(serializeCteMap(map),changed);
  assert.equal(map.terrain,terrain);
});

test('appending a conflicting footprint does not replay predecessors in a dense chain',()=>{
  const map=createMap({width:42,height:12,cellMeters:1});
  const pine=(id,x)=>({id,x,y:5,kind:'doodad',asset:'pine_a',surfaceId:map.terrain.surfaceId});
  map.entities=Array.from({length:45},(_,i)=>pine(`tree-${i}`,2+i*.8));
  const rows=indexMapRows(map),packet=buildCtePacket(map,catalog,{draft:true});
  const local=createEditorPlacements(packet,catalog,rows);
  writeMapRow(map,rows,'entities','last',pine('last',38));
  const delta=local.update(new Set(['last']),rows);
  assert.equal(delta.validated,1);
  assert.equal(delta.tested,1);
  assert.match(local.issues().find(issue=>issue.id==='last').message,/footprint overlaps tree-44/);
});

test('location-only patches retain rectangle diagnostics and allow Notes to change',()=>{
  const map=createMap({width:12,height:12});
  const row={id:'loc',name:'검수',note:'첫 메모',rect:{x:1,y:1,width:2,height:2}};
  map.locations=[row];
  const indexed=indexMapRows(map),local=createEditorPlacements(buildCtePacket(map,catalog,{draft:true}),catalog,indexed);
  const change=patch=>{
    writeMapRow(map,indexed,'locations',row.id,{...row,...patch});
    local.updateLocations(new Set([row.id]),indexed);
  };
  change({rect:{...row.rect,width:100}});
  assert.deepEqual(local.issues(),buildCtePacket(map,catalog,{draft:true}).diagnostics);
  change({note:'두 번째 메모'});
  assert.deepEqual(local.issues(),[]);
  assert.equal(map.locations[0].note,'두 번째 메모');
});
