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

import {readFile} from 'node:fs/promises';
import {GLTFLoader} from '../characters/world-api.mjs';
import sharp from 'sharp';
// Node has no browser ImageBitmap. Decode actual PNG bytes for the real runtime GLTFLoader.
globalThis.self ??= globalThis;
globalThis.createImageBitmap ??= async (blob) => {
  const {data,info}=await sharp(Buffer.from(await blob.arrayBuffer())).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  return {data,width:info.width,height:info.height,close(){}};
};
import {createEnvA2P2Lab} from '../editor/terrain-x3-labs.mjs';
import {terrainMountAt} from '../editor/placement-edit.mjs';
import {makeTerrainBody} from '../src/cte/terrain-sculpt.mjs';
import {zoneWeight,localCaveWeight} from '../src/cte/environment-zones.mjs';
import {serializeCteMap,loadCteMap} from '../src/cte/map.mjs';
const catalog=JSON.parse(await readFile(new URL('../editable/terrain/doodads.json',import.meta.url)));
test('P2: 19 actual GLBs load with the runtime GLTF loader, catalog names and model thumbnails',async()=>{
  const ids=Object.keys(catalog).filter(id=>id.startsWith('cave-')&&catalog[id].thumbnail?.endsWith('.svg'));
  assert.equal(ids.length,19);
  for(const id of ids){
    const data=await readFile(new URL('../assets/world3d/props/'+id+'.glb',import.meta.url));
    const gltf=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
    let meshes=0,textured=0;
    gltf.scene.traverse(o=>{if(o.isMesh){
      meshes++;assert.ok(o.geometry.attributes.position.count>0);
      if(o.material.map){textured++;assert.ok(o.geometry.attributes.uv);assert.equal(o.material.map.image.width,96);assert.ok(o.material.normalMap?.image?.width===96);assert.ok(o.material.roughnessMap?.image?.width===96);}
    }});
    if(!['cave-fallen-rock','cave-fungi'].includes(id))assert.ok(textured,id+' R2 texture decode');
    assert.ok(meshes,id);assert.ok(catalog[id].name);assert.ok(catalog[id].regionTags.includes('cave'));
    assert.match(await readFile(new URL('../assets/world3d/props/cave-thumbnails/'+id+'.svg',import.meta.url),'utf8'),/<svg/);
  }
});
test('P2: real wall and ceiling attachments, solid prop hull, visual zones preserve collision',()=>{
  const m=createMap({width:18,height:18,cellMeters:1,material:'rock'});
  m.terrainBodies=[makeTerrainBody('test-roof',[8,8,4],[2,2,1],{shape:'box'}),makeTerrainBody('second-roof',[14,14,7],[1.5,1.5,1],{shape:'box'})];
  const p=buildCtePacket(m,catalog,{draft:true}),c=p.editorCollision;
  const faces=[...c.faces(5,5,11,11)].filter(f=>f.id==='test-roof'&&f.triangleId);
  // Independently exercise wall contact, away from the first ceiling corner.
  const wallFaces=[...c.faces(12,12,16,16)].filter(f=>f.id==='second-roof'&&f.triangleId);
  for(const [id,asset,face] of [['hang','cave-stalactite',faces.find(f=>f.n.z<-.9)],['wall','cave-flowstone',wallFaces.find(f=>Math.abs(f.n.z)<.1)]]){
    assert.ok(face,id);const point=Object.fromEntries(['x','y','z'].map(k=>[k,face.vertices.reduce((s,v)=>s+v[k],0)/3]));
    m.entities.push({id,kind:'doodad',asset,...point,surfaceId:face.surfaceId,rotation:0,terrainMount:{triangleId:face.triangleId}});
  }
  m.entities.push({id:'solid',kind:'doodad',asset:'cave-fallen-rock',x:3,y:3,surfaceId:'ground',rotation:0});
  const [hang,wall]=m.entities;
  // Conservative circumscribed spheres from the actual catalog W/D/H.
  assert.ok(Math.hypot(hang.x-wall.x,hang.y-wall.y,hang.z-wall.z)>3.0);
  const overlapping=structuredClone(m);overlapping.entities.push({...structuredClone(hang),id:'duplicate-hang'});
  assert.throws(()=>buildCtePacket(overlapping,catalog),/footprint overlaps/);
  const before=buildCtePacket(m,catalog);
  for(const id of ['hang','wall']){const placed=before.placements.find(p=>p.id===id);assert.ok(placed.terrainPose);assert.equal(placed.blocksMovement,false);}
  assert.ok(before.placements.find(p=>p.id==='solid').blocksProjectile);
  assert.ok(before.collision.surfaces.some(s=>s.kind==='prop'&&s.id==='solid'));
  m.terrainBodies[0].environmentZone='cave';m.terrainBodies[1].environmentZone='abyss-blue';
  const after=buildCtePacket(m,catalog);
  assert.equal(after.environmentZones.length,2);assert.deepEqual(after.collision,before.collision);
  assert.equal(zoneWeight(after.environmentZones[0],[8,8,4]),1);assert.equal(localCaveWeight(after.environmentZones,[0,0,0]),0);
  assert.deepEqual(buildCtePacket(loadCteMap(serializeCteMap(m)),catalog),after);
  // The same helper used by drag and paste obtains a fresh, real surface anchor.
  const nextFace=wallFaces.find(f=>f.n.z<-.9);
  assert.ok(nextFace);
  const point=Object.fromEntries(['x','y','z'].map(k=>[k,nextFace.vertices.reduce((s,v)=>s+v[k],0)/3]));
  const picked={...point,kind:nextFace.kind,surfaceId:nextFace.surfaceId,triangleId:nextFace.triangleId,normal:nextFace.n};
  const moved=terrainMountAt(hang,picked,catalog);
  assert.notEqual(moved.terrainMount.triangleId,hang.terrainMount.triangleId);
  assert.throws(()=>terrainMountAt(hang,{...picked,normal:{x:0,y:0,z:1}},catalog),/표면/);
  // Exercise movement, rotation and persistence without colliding with the wall sample.
  const edited=structuredClone(m);edited.entities=edited.entities.filter(r=>r.id!=='wall');
  edited.entities[0]={...moved,rotation:Math.PI/3,scale:.8};
  const compiled=buildCtePacket(edited,catalog);
  assert.equal(compiled.placements.find(r=>r.id==='hang').rotation,Math.PI/3);
  assert.deepEqual(buildCtePacket(loadCteMap(serializeCteMap(edited)),catalog),compiled);
  edited.terrainBodies=edited.terrainBodies.filter(b=>b.id!=='second-roof');
  assert.throws(()=>buildCtePacket(edited,catalog),/triangle/);
  m.entities[0].terrainMount.triangleId='not-a-real-triangle';assert.throws(()=>buildCtePacket(m,catalog),/triangle/);
});
test('P2: representative mixed specimen compiles, preserves two zones, water and village assets',()=>{
  const m=createEnvA2P2Lab(),draft=buildCtePacket(m,catalog,{draft:true});
  assert.deepEqual(draft.diagnostics,[],JSON.stringify(draft.diagnostics));
  const p=buildCtePacket(m,catalog);
  assert.equal(p.environmentZones.length,2);assert.ok(p.surfaces.water?.length);
  assert.ok(p.placements.some(o=>o.asset==='cave-stone-house'));assert.ok(p.placements.some(o=>o.asset==='cave-lean-house'));
  assert.ok(p.placements.some(o=>o.visual?.practicalLight));
  assert.deepEqual(buildCtePacket(loadCteMap(serializeCteMap(m)),catalog),p);
});
