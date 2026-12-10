import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from '../characters/world-api.mjs';
import sharp from 'sharp';
globalThis.self ??= globalThis;
globalThis.createImageBitmap ??= async blob => {
 const {data,info}=await sharp(Buffer.from(await blob.arrayBuffer())).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 return {data,width:info.width,height:info.height,close(){}};
};
import {buildCtePacket,loadCteMap,serializeCteMap} from '../src/cte/map.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {CAVE_BRIDGE_STYLES} from '../src/cte/cave-structures.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {caveFlamePosition} from '../src/world3d-cave-lights.mjs';
import {createEnvA2FinalLab} from '../editor/terrain-x3-labs.mjs';
import {createMap} from '../editor/terrain-edit.mjs';

const json=async url=>JSON.parse(await readFile(new URL(url,import.meta.url),'utf8'));
const catalog=await json('../editable/terrain/doodads.json');
const contracts=await json('../../experiments/environment-3d/scripts/env-a2-part-contracts.json');

test('ENV-A2 facilities and landmarks expose real GLB parts, pivots and thumbnails',async()=>{
  for(const [id,contract] of Object.entries(contracts)){
    const item=catalog[id];
    assert.ok(item?.name&&item.regionTags.includes('cave'),id);
    const data=await readFile(new URL('../assets/world3d/props/'+id+'.glb',import.meta.url));
    const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
    for(const [part,pivot] of Object.entries(contract.parts)){
      const mesh=scene.getObjectByName(part);
      assert.ok(mesh?.geometry.attributes.position.count>0,`${id} ${part}`);
      assert.deepEqual(mesh.position.toArray(),pivot);
      assert.ok(mesh.material.map?.image?.width>=256,`${id} ${part} PBR base`);
      assert.ok(mesh.material.normalMap?.image?.width>=256,`${id} ${part} PBR normal`);
      assert.ok(mesh.material.roughnessMap?.image?.width>=256,`${id} ${part} PBR roughness`);
    }
    const thumb=await readFile(new URL('../assets/'+item.thumbnail,import.meta.url));
    assert.equal(thumb.toString('ascii',8,12),'WEBP');
  }
});

test('cave bridge styles use the existing actual deck, open lower clearance and collidable trim',()=>{
  for(const [style,definition] of Object.entries(CAVE_BRIDGE_STYLES)){
    const map=createMap({width:18,height:12,cellMeters:1,material:'rock'});
    for(let y=0;y<=12;y++)for(let x=5;x<=11;x++)map.terrain.heights[y*19+x]=-3;
    map.structures=[{id:'span',kind:'bridge',style,start:[4,6],end:[12,6],width:definition.width,deckLift:.03}];
    const packet=buildCtePacket(map,catalog),collision=buildWorldCollision(packet);
    const movement=createCteMovement(packet,collision);
    const support=(x,y,id)=>collision.support(x,y,Infinity,f=>f.surfaceId===id&&f.landable);
    assert.equal(support(8,6,'span').z,.03);
    assert.equal(support(8,6,'ground').z,-3);
    assert.equal(collision.solidAt({x:8,y:6,z:-1}),false);
    assert.ok(movement.walk(movement.surfaceAt(3.7,6,Infinity,'ground'),movement.surfaceAt(10,6,Infinity,'span'),.15).complete);
    assert.ok(collision.sweep({x:4.25,y:6,z:-1},{x:4.25,y:6,z:-.25},0,f=>f.kind==='bridgeTrim'));
    const rail=collision.sweep({x:8,y:6,z:.58},{x:8,y:9,z:.58},0,f=>f.kind==='bridgeTrim');
    assert.equal(Boolean(rail),Boolean(definition.rails));
    assert.deepEqual(buildCtePacket(loadCteMap(serializeCteMap(map)),catalog),packet);
  }
});

test('cave gate opening and bell states use their matching physical geometry',()=>{
  const map=createMap({width:32,height:19,cellMeters:1,material:'rock'});
  const prop=(id,asset,x,y)=>({id,asset,kind:'doodad',x,y,surfaceId:'ground',rotation:0});
  map.entities=[prop('open','cave-stone-gate-open',5,4),prop('closed','cave-stone-gate-closed',11,4),
    prop('hung','cave-mukjong-hung',17,11),prop('seated','cave-mukjong-seated',26,11)];
  const packet=buildCtePacket(map,catalog),collision=buildWorldCollision(packet);
  for(const [x,expected] of [[5,false],[11,true]]){
    assert.equal(!!collision.sweep({x,y:3,z:1.2},{x,y:5,z:1.2},.10,f=>f.kind==='prop'),expected);
  }
  assert.equal(collision.solidAt({x:17,y:11,z:1}),false);
  assert.ok(collision.sweep({x:13,y:11,z:5.8},{x:17,y:11,z:5.8},0,f=>f.id==='hung'));
  assert.ok(collision.solidAt({x:26,y:11,z:1},f=>f.id==='seated'));
});

test('the reused specimen loads landmarks and flame follows the actual rotated wall mount',()=>{
  const packet=buildCtePacket(createEnvA2FinalLab(),catalog);
  assert.ok(packet.placements.some(p=>p.id==='jamunsa-relief'));
  assert.ok(packet.placements.some(p=>p.id==='mukjong-suspended'));
  assert.ok(packet.environmentZones.some(z=>z.preset==='abyss-red'&&z.min[2]<-8));
  const lamp=packet.placements.find(p=>p.id==='chamber-work-lamp');
  assert.ok(lamp.terrainPose);
  const flame=caveFlamePosition(lamp);
  assert.ok(Math.abs(flame.y-(lamp.z+.29))<1e-6);
  assert.ok(Math.abs(flame.z-(lamp.y-.285))<1e-6);
  const rotated=caveFlamePosition({...lamp,rotation:Math.PI/2});
  assert.ok(Math.abs(rotated.x-lamp.x)>.25);
  assert.ok(Math.abs(rotated.z-flame.z)<1e-6);
});
