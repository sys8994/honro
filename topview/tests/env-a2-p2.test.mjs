import test from 'node:test';
import assert from 'node:assert/strict';
import {createMap} from '../editor/terrain-edit.mjs';
import {autoSurface,createTerrainStamp,previewTerrainStamp} from '../editor/stamp-surface.mjs';
import {paintTerrainCell,visualMaterialAt} from '../src/cte/environment-catalog.mjs';
import {buildCtePacket} from '../src/cte/map.mjs';
import {generateTerrainPresetPlan} from '../editor/terrain-preset.mjs';

test('P2: automatic surface preserves manual visual paint except explicit replace',()=>{
 const m=createMap({width:8,height:8,cellMeters:1,material:'rock'});
 paintTerrainCell(m.terrain,9,'rock-wet');
 for(const protection of ['manual','initial']){
  const {map}=autoSurface(m,{protection});
  assert.equal(visualMaterialAt(map.terrain,9),'rock-wet');
  assert.doesNotThrow(()=>buildCtePacket(map));
 }
 const {map,changed}=autoSurface(m,{protection:'replace'});
 assert.notEqual(visualMaterialAt(map.terrain,9),'rock-wet');
 assert.ok(changed>0);assert.doesNotThrow(()=>buildCtePacket(map));
 assert.equal(visualMaterialAt(m.terrain,9),'rock-wet');
});
test('P2: twofold stamp duplicates the correct visual cells without mutating source',()=>{
 const m=createMap({width:8,height:8,cellMeters:1,material:'rock'});
 paintTerrainCell(m.terrain,1,'rock-wet');
 const stamp=createTerrainStamp(m,{x:0,y:0,width:2,height:2});
 const {map}=previewTerrainStamp(m,stamp,{x:2,y:2,scale:2});
 for(const y of [2,3])for(const x of [4,5])assert.equal(visualMaterialAt(map.terrain,y*8+x),'rock-wet');
 assert.equal(visualMaterialAt(map.terrain,2*8+2),'rock');
 assert.deepEqual(stamp.source.terrain.visualMaterials,{'1':'rock-wet'});
 assert.doesNotThrow(()=>buildCtePacket(map));
});
test('P2: cave recipe defaults are opt-in and explicit',()=>{
 const recipe={kind:'terrain-preset',version:1,mapType:'cave',preset:'great-cavern',grid:{width:40,height:40,cellMeters:1},seed:17,heightMeters:20,density:.6,variation:.5,artVersion:2};
 const old=generateTerrainPresetPlan(recipe),next=generateTerrainPresetPlan({...recipe,environmentPreset:'cave'});
 assert.equal(old.environment.look,undefined);assert.equal(old.terrainBodies[0].visualMaterial,undefined);
 assert.equal(next.environment.look,'cave');assert.equal(next.terrainBodies[0].visualMaterial,'limestone-dry');
 assert.doesNotThrow(()=>buildCtePacket(next));
});
