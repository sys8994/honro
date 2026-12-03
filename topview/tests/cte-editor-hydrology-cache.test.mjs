import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {applyCteHydrology,buildCtePacket} from '../src/cte/map.mjs';
import {mapHistory} from '../editor/document.mjs';

const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const catalog=read('../editable/terrain/doodads.json');

test('draft reuses routing and collision for placement edits and material keeps the same hydrology',()=>{
  const map=read('../evidence/cte18/stream-edited.hmap.json');
  map.hydrology.flowVersion=2;
  const cache={},compile=()=>buildCtePacket(map,catalog,{draft:true,cache});
  const followsUncached=packet=>assert.deepEqual(packet,buildCtePacket(map,catalog,{draft:true}));
  const original=compile();
  followsUncached(original);
  assert.ok(original.falls.length>0);
  assert.equal(cache.stats.sceneCollision,undefined,'automatic falls share the terrain index without authored structures');
  map.entities[0].name='변경된 이름';
  map.entities[0].x+=.025;
  const moved=compile();
  followsUncached(moved);
  assert.equal(moved.editorCollision,original.editorCollision);
  assert.equal(cache.stats.hydrology.runs,1);
  assert.equal(cache.stats.terrainCollision.runs,1);

  map.terrain.materials[0]='dirt';
  const painted=compile();
  followsUncached(painted);
  assert.notEqual(painted.editorCollision,moved.editorCollision);
  assert.equal(cache.stats.geometry.runs,1);
  assert.equal(cache.stats.hydrology.runs,1);
  assert.equal(cache.stats.terrainCollision.runs,2);

  const history=mapHistory(),before=structuredClone(map);
  map.terrain.heights[0]+=.125;
  history.commit(before,map,'높이');
  const current=applyCteHydrology(map,{cache});
  assert.equal(current,map,'an unrelated height does not alter committed membership');
  followsUncached(compile());
  assert.equal(cache.stats.geometry.runs,2);
  assert.equal(cache.stats.hydrology.runs,2);
  history.undo(map);
  followsUncached(compile());
  history.redo(map);
  followsUncached(compile());
  assert.equal(cache.stats.geometry.runs,4);
  assert.equal(cache.stats.hydrology.runs,4);
});

test('water and derived ID changes invalidate a draft without leaking prior diagnostics',()=>{
  const map=read('../evidence/cte18/stream-edited.hmap.json');
  const cache={},compile=()=>buildCtePacket(map,catalog,{draft:true,cache});
  const initial=compile(),[outlet]=initial.hydrology.outlets;
  map.locations.push({id:outlet.id,name:'표식',note:'',rect:{x:1,y:1,width:1,height:1}});
  let next=compile();
  assert.notEqual(next.hydrology.outlets[0].id,outlet.id);
  assert.deepEqual(next,buildCtePacket(map,catalog,{draft:true}));
  map.locations.pop();
  map.hydrology.autoBasins=false;
  map.water[0].level+=.02;
  next=compile();
  assert.equal(next.hydrology.outlets[0].upperZ,map.water[0].level);
  assert.equal(cache.stats.hydrology.runs,3);
  assert.deepEqual(next,buildCtePacket(map,catalog,{draft:true}));
  assert.deepEqual(initial.hydrology.diagnostics,[]);
});
