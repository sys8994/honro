import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,cliffAttachmentAt,serializeCteMap,loadCteMap,previewCteFlood} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {remapCliffAttachment,vegetationRandom,vegetationVariation} from '../src/cte/vegetation.mjs';

const catalog=JSON.parse(await readFile(new URL('../editable/terrain/doodads.json',import.meta.url)));
const plant=(id,asset,x,y,values={})=>({id,kind:'doodad',asset,x,y,surfaceId:'ground',...values});
const gridMap=()=>createMap({width:10,height:10,cellMeters:1});

function wall() {
  const map=gridMap();
  for(let y=0;y<=10;y++)for(let x=5;x<=10;x++)map.terrain.heights[y*11+x]=5;
  for(let y=0;y<10;y++)map.terrain.cliffEdges.push({axis:'y',x:5,y});
  for(let y=0;y<=10;y++)map.terrain.splitVertices.push({x:5,y,cellX:4,cellY:Math.min(9,y),z:0});
  return map;
}

test('seed and independent parameter channels survive authored JSON',()=>{
  const a=vegetationVariation('pine_a',541,.45,{bend:-.4,spread:2});
  assert.deepEqual(a,vegetationVariation('pine_b',541,.45,{bend:-.4,spread:1}));
  assert.notEqual(vegetationRandom(a.seed,'tint'),vegetationRandom(a.seed,'crown'));
  assert.equal(vegetationVariation('hut',541),undefined);
  assert.equal(a.parameters.bend,-.4);
  assert.equal(a.parameters.spread,1);
  const map=gridMap();
  map.entities.push(plant('pine','pine_a',5,5,{variation:a}));
  const restored=loadCteMap(serializeCteMap(map));
  assert.deepEqual(buildCtePacket(restored,catalog).placements[0].variation,a);
  assert.equal(buildCtePacket(restored,catalog).placements[0].vegetationPose,undefined);
});

test('slope-adaptive roots align to terrain through 70 degrees without changing actor stand limits',()=>{
  for(const angle of [0,20,35,50,70]){
    const radians=angle*Math.PI/180;
    const map=gridMap();
    for(let y=0;y<=10;y++)for(let x=0;x<=10;x++)map.terrain.heights[y*11+x]=(x+.3*y)*Math.tan(radians)/Math.hypot(1,.3);
    map.entities.push(plant('pine','pine_a',4,4,{slopeAdapt:true}),
      plant('stone','rock_small',6,6,{slopeAdapt:true,rotation:1.1}));
    const packet=buildCtePacket(map,catalog);
    for(const p of packet.placements){
      assert.ok(Math.abs(p.vegetationPose.normal.z-Math.cos(radians))<1e-7);
      assert.ok(Math.abs(p.vegetationPose.embed)<1e-7);
    }
    assert.equal(packet.placements[0].blocksProjectile,true);
    assert.equal(packet.placements[1].blocksProjectile,true);
    const movement=createCteMovement(packet,buildWorldCollision(packet));
    assert.equal(movement.canStand(movement.surfaceAt(4,7),.25),angle<=35);
  }
});

test('adaptive roots use the submerged terrain, while movement retains the 0.5m depth limit',()=>{
  const map=gridMap();
  map.terrain.heights.fill(-.65);
  const {seed,cells,halves}=previewCteFlood(map,{x:5,y:5},0);
  map.water.push({id:'pool',seed,cells,halves,level:0,flow:[0,0]});
  map.entities.push(plant('wet','shrub',5,5,{slopeAdapt:true}));
  const packet=buildCtePacket(map,catalog);
  assert.equal(packet.placements[0].z,-.65);
  assert.deepEqual(packet.placements[0].vegetationPose.normal,{x:0,y:0,z:1});
  const movement=createCteMovement(packet,buildWorldCollision(packet));
  assert.match(movement.standIssue(movement.surfaceAt(4,5),.25),/water exceeds the walk depth/);
});

test('cliff anchor stays on the exposed face and keeps separate physical heights across edits',()=>{
  const map=wall(), a={id:'cliff:y:5:4',x:5,y:4.53,z:1.2}, b={...a,z:3.55};
  const first=cliffAttachmentAt(map,a), second=cliffAttachmentAt(map,b);
  assert.equal(first.side,0);
  assert.ok(first.heightRatio<second.heightRatio);
  map.entities.push(plant('rock','rock_large',a.x,a.y,{z:a.z,attachment:first}),
    plant('pine','pine_a',b.x,b.y,{z:b.z,attachment:second}));
  const packet=buildCtePacket(map,catalog),[rock,pine]=packet.placements;
  assert.deepEqual(pine.vegetationPose.normal,{x:-1,y:0,z:0});
  assert.equal(rock.z,a.z);
  assert.equal(pine.z,b.z);
  assert.equal(pine.blocksMovement,true);
  const collision=buildWorldCollision(packet);
  const shot=collision.sweep({x:3,y:4.53,z:1.2},{x:5.5,y:4.53,z:1.2});
  assert.equal(shot.id,'rock');
  const tree=collision.sweep({x:3,y:4.53,z:3.55},{x:5.5,y:4.53,z:3.55});
  assert.equal(tree.id,'pine');
  assert.equal(tree.material,'wood');
  const movement=createCteMovement(packet,collision);
  for(const p of packet.placements)assert.ok(p.blockingHeights[0]>0);
  assert.match(movement.standIssue(movement.surfaceAt(4.2,4.53),.20),/rock/);
  const high=buildCtePacket({...map,entities:[map.entities[1]]},catalog);
  const highOnly=createCteMovement(high,buildWorldCollision(high));
  assert.ok(highOnly.canStand(highOnly.surfaceAt(4.7,4.53),.20));
  for(let y=0;y<=10;y++)for(let x=5;x<=10;x++)map.terrain.heights[y*11+x]=6;
  assert.ok(Math.abs(buildCtePacket(map,catalog).placements[1].z-b.z*1.2)<1e-8);
  map.terrain.cliffEdges.length=map.terrain.splitVertices.length=0;
  const removed=buildCtePacket(map,catalog,{draft:true});
  assert.equal(removed.placements.length,0);
  assert.deepEqual(removed.draftPlacements.map(p=>p.z),[a.z,b.z]);
  assert.match(removed.diagnostics[0].message,/cliff face was removed/);
});

test('wall references follow reflection and rotation while cropped refs stay invalid',()=>{
  const source=wall(), hit={id:'cliff:y:5:4',x:5,y:4.25,z:2};
  const row=plant('pine','pine_a',hit.x,hit.y,{attachment:cliffAttachmentAt(source,hit)});
  const mirrored=wall();
  const mirror=remapCliffAttachment(row,source,mirrored,([x,y])=>[10-x,y]).attachment;
  assert.equal(mirror.side,1);
  assert.equal(mirror.along,.25);
  const turned=gridMap();
  turned.terrain.cliffEdges.push({axis:'x',x:5,y:5});
  const rotate=remapCliffAttachment(row,source,turned,([x,y])=>[10-y,x]).attachment;
  assert.deepEqual(rotate.edge,{axis:'x',x:5,y:5});
  assert.equal(rotate.side,0);
  assert.equal(rotate.along,.75);
  const cropped=remapCliffAttachment(row,source,gridMap(),v=>v).attachment;
  assert.deepEqual(cropped,{...row.attachment,invalid:true});
});
