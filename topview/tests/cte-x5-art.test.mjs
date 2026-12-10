import test from 'node:test';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {generateTerrainPresetPlan} from '../editor/terrain-preset.mjs';
import {generateMapDraft} from '../editor/map-draft.mjs';
import {makeNewMap} from '../editor/map-size-dialog.mjs';
import {createCteX1Lab,createMap} from '../editor/terrain-edit.mjs';
import {editTerrainBodies} from '../editor/terrain-body-edit.mjs';
import {meshTerrainBody,faceKey,makeTerrainBody} from '../src/cte/terrain-sculpt.mjs';
import {makeRockProfile,ROCK_PROFILE_CHOICES} from '../src/cte/rock-surface.mjs';
import {buildCtePacket,loadCteMap,serializeCteMap} from '../src/cte/map.mjs';
import {mapHistory} from '../editor/document.mjs';

const plan=(mapType,preset,artVersion=2)=>({kind:'terrain-preset',version:1,artVersion,mapType,preset,seed:1701,mapId:'new-map',title:'새 지도',tileset:'yeonmok',grid:{width:100,height:100,cellMeters:1,origin:[0,0]},playBounds:[0,0,100,100],initialHeight:0,heightMeters:40,density:.6,variation:.75});
const point=p=>p.map(v=>Math.round(v*1e8)).join(',');
function validate(faces){
  const edges=new Map(),seen=new Set();
  for(const f of faces){
    const k=faceKey(f);assert.ok(!seen.has(k),'duplicate triangle');seen.add(k);
    for(let i=0;i<3;i++){
      const a=point(f[i]),b=point(f[(i+1)%3]);assert.notEqual(a,b);
      const key=[a,b].sort().join('|'),[n,w]=edges.get(key)??[0,0];edges.set(key,[n+1,w+(a<b?1:-1)]);
    }
  }
  for(const [n,w] of edges.values())assert.ok(n===2&&w===0,'seam/winding error');
}
for(const [type,preset] of [['cave','great-cavern'],['cave','pillar-cavern'],['floating','central-island'],['floating','archipelago']]){
  test('X5 art preset '+preset,()=>{
    const p=plan(type,preset),start=performance.now(),source=generateTerrainPresetPlan(p);
    const packet=buildCtePacket(source),ms=performance.now()-start;
    const all=source.terrainBodies.flatMap(b=>{const f=meshTerrainBody(b);validate(f);return f;});
    assert.ok(all.length>0&&all.length<=220000);
    assert.deepEqual(source,generateTerrainPresetPlan(p));
    assert.deepEqual(source,loadCteMap(serializeCteMap(source)));
    assert.deepEqual(packet,buildCtePacket(loadCteMap(serializeCteMap(source))));
    const collision=packet.collision.surfaces.filter(s=>s.kind==='terrainBody').flatMap(s=>{const f=[];for(let i=0;i<s.points.length;i+=9)f.push(faceKey([s.points.slice(i,i+3),s.points.slice(i+3,i+6),s.points.slice(i+6,i+9)]));return f;});
    const render=packet.surfaces.bodyRock??[],keys=[];for(let i=0;i<render.length;i+=9)keys.push(faceKey([0,3,6].map(j=>[render[i+j],render[i+j+2],render[i+j+1]])));
    assert.deepEqual(keys.sort(),collision.sort());
    const old={...p};delete old.artVersion;
    assert.notDeepEqual(meshTerrainBody(source.terrainBodies[0]),meshTerrainBody(generateTerrainPresetPlan(old).terrainBodies[0]));
    console.log(JSON.stringify({preset,triangles:all.length,compileMs:ms,packetBytes:Buffer.byteLength(JSON.stringify(packet))}));
  });
}
test('X5 profile choice and removal use actual geometry, legacy height restoration and deterministic recipe',()=>{
  const source=createCteX1Lab(),base=buildCtePacket(source);
  const results=[];
  for(const [kind] of ROCK_PROFILE_CHOICES){
    source.terrain.surfaceProfile={...makeRockProfile(kind,31871),rect:[3,3,8,4]};
    const p=buildCtePacket(source);
    assert.ok(p.cte.surfaceProfileStats.eligibleCells>0);
    assert.deepEqual(p,buildCtePacket(loadCteMap(serializeCteMap(source))));
    results.push(JSON.stringify(p.surfaces.rock));
  }
  assert.ok(new Set(results).size>1);
  delete source.terrain.surfaceProfile;
  assert.deepEqual(buildCtePacket(source),base);
  const body=generateTerrainPresetPlan(plan('floating','central-island')).terrainBodies[0];
  const plain={...body};delete plain.surfaceProfile;
  const meshes=ROCK_PROFILE_CHOICES.map(([kind])=>meshTerrainBody({...plain,surfaceProfile:makeRockProfile(kind,1701,plain.step)}));
  for(const m of meshes){validate(m);assert.notDeepEqual(m,meshTerrainBody(plain));}
  assert.equal(new Set(meshes.map(m=>JSON.stringify(m))).size,ROCK_PROFILE_CHOICES.length);
});
test('X5 GUI recipe parity and mixed dry independent body edits',()=>{
  const data=new FormData();
  for(const [k,v] of Object.entries({mapType:'cave',volumePreset:'great-cavern',volumeSeed:1701,volumeHeight:40,volumeDensity:60,volumeVariation:75,width:100,height:100,cell:1,playInset:0,initialHeight:0,tileset:'yeonmok',title:'새 지도',startTerrain:'flat',artVersion:2}))data.set(k,String(v));
  const p=plan('cave','great-cavern');
  assert.deepEqual(makeNewMap(data),generateTerrainPresetPlan(p));
  assert.deepEqual(generateMapDraft(p).map,generateTerrainPresetPlan(p));
  const map=createMap({id:'x5-mixed',title:'X5',width:20,height:20,cellMeters:1});
  map.terrainBodies=[makeTerrainBody('dry-body',[10,10,8],[2,2,2])];
  const moved=editTerrainBodies(map,{action:'transform',id:'dry-body',offset:[2,0,0]});
  const duplicate=editTerrainBodies(moved,{action:'duplicate',id:'dry-body',offset:[0,0,7]});
  assert.deepEqual(duplicate.terrain,map.terrain);
  assert.equal(duplicate.terrainBodies.length,2);
  const history=mapHistory();history.commit(moved,duplicate,'duplicate');
  const saved=structuredClone(duplicate);history.undo(duplicate);assert.deepEqual(duplicate,moved);history.redo(duplicate);assert.deepEqual(duplicate,saved);
  assert.equal(editTerrainBodies(duplicate,{action:'delete',id:'dry-body'}).terrainBodies.length,1);
});

test('X5 general terrain preset v2 is deterministic, GUI/MapPlan parity and existing recipes remain opt-in',()=>{
  const p=plan('general','ridged'),old={...p};delete old.artVersion;
  const source=generateTerrainPresetPlan(p),legacy=generateTerrainPresetPlan(old);
  assert.notDeepEqual(source.terrain.heights,legacy.terrain.heights);
  assert.deepEqual(source,generateTerrainPresetPlan(p));
  assert.deepEqual(generateMapDraft(p).map,source);
  assert.deepEqual(source,loadCteMap(serializeCteMap(source)));
  const data=new FormData();
  for(const [k,v] of Object.entries({mapType:'general',startTerrain:'preset',preset:'ridged',width:100,height:100,cell:1,playInset:0,initialHeight:0,tileset:'yeonmok',title:'새 지도',artVersion:2}))data.set(k,String(v));
  assert.deepEqual(makeNewMap(data,p.seed),source);
  const packet=buildCtePacket(source);
  assert.deepEqual(packet,buildCtePacket(loadCteMap(serializeCteMap(source))));
});
