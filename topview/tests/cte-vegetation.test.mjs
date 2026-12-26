import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,cliffAttachmentAt,serializeCteMap,loadCteMap,previewCteFlood} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {remapCliffAttachment,vegetationRandom,vegetationVariation} from '../src/cte/vegetation.mjs';
import {hpxMaterials} from '../src/hpx-parameters.mjs';
import {cteGateBasis} from '../src/cte/solid-scenery.mjs';

const catalog=JSON.parse(await readFile(new URL('../editable/terrain/doodads.json',import.meta.url)));
const plant=(id,asset,x,y,values={})=>({id,kind:'doodad',asset,x,y,surfaceId:'ground',...values});
const gridMap=()=>createMap({width:10,height:10,cellMeters:1});

test('the scenery registry bakes every solid into the same movement and projectile hull',()=>{
  for(const [asset,spec] of Object.entries(catalog)){
    assert.equal(!!spec.movement,!!spec.projectile,asset);
    assert.equal(!!spec.movement,!!spec.physical,asset);
    if(!spec.physical)continue;
    assert.ok(hpxMaterials[spec.physical.material],asset);
    for(const rotation of [0,1.1]){
      const cliff=asset==='rim-schist';
      // The landmarks of act 2 are wider than the field that holds a tree.
      const side=Math.max(24,2*Math.ceil(Math.max(...(spec.act1Model?.solid??[0]).slice(0,2))));
      const source=cliff?wall():createMap({width:side,height:side,cellMeters:1});
      source.entities.push(plant(asset,asset,cliff?6:side/2,cliff?4.53:side/2,{rotation}));
      const packet=buildCtePacket(source,catalog),placement=packet.placements[0];
      assert.equal(placement.blocksMovement,true,asset);
      assert.equal(placement.blocksProjectile,true,asset);
      const groups=packet.collision.surfaces.filter(row=>row.id===asset);
      assert.ok(groups.length&&groups.every(row=>row.material===spec.physical.material),asset);
      assert.equal(groups.some(row=>row.landable),!!spec.physical.support,asset);
      const [x0,y0,z0,x1,y1,z1,x2,y2,z2]=groups[0].points;
      const [ax,ay,az]=[x1-x0,y1-y0,z1-z0], [bx,by,bz]=[x2-x0,y2-y0,z2-z0];
      const at={x:(x0+x1+x2)/3,y:(y0+y1+y2)/3,z:(z0+z1+z2)/3};
      const [nx,ny,nz]=[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx];
      const d=.02/Math.hypot(nx,ny,nz),offset=t=>({x:at.x+nx*t,y:at.y+ny*t,z:at.z+nz*t});
      const collision=buildWorldCollision(packet);
      assert.equal(collision.sweep(offset(d),offset(-d),0,face=>face.id===asset)?.id,asset);
    }
  }
});

test('the ruin gate keeps its opening while the actual overhead beam and fence block',()=>{
  const source=gridMap();
  source.entities.push(plant('gate','ruin_gate',5,5,{rotation:1.2}));
  const packet=buildCtePacket(source,catalog),gate=packet.placements[0],collision=buildWorldCollision(packet);
  const {yaw,scale:[sx,sy,sz]}=cteGateBasis(gate,gate.visual.width/176,gate.rotation);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const p=(x,y,z)=>({x:gate.x+c*x*sx+s*z*sz,y:gate.y+c*z*sz-s*x*sx,z:gate.z+y*sy});
  const sweep=(x,y,r)=>collision.sweep(p(x,y,-1),p(x,y,1),r,face=>face.id==='gate');
  assert.equal(sweep(0,1.3,.23),undefined);
  assert.equal(sweep(0,2.13,.03)?.material,'wood');
  assert.equal(sweep(1.5,.64,.03)?.id,'gate');
});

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

test('a transformed wood branch blocks sweeps from both sides above its walkable shade',()=>{
  const map=gridMap();
  map.entities.push(plant('pine','pine_a',5,5,{trunkExtension:1.25,scale:1.6,rotation:1.2}));
  const packet=buildCtePacket(map,catalog),collision=buildWorldCollision(packet);
  const branch=packet.collision.surfaces.find(s=>s.surfaceId==='pine/solid/2');
  const points=branch.points;
  const at=axis=>points.filter((_,i)=>i%3===axis);
  const ys=at(1),xs=at(0),zs=at(2);
  const y=(Math.min(...ys)+Math.max(...ys))*.5;
  const start=Math.min(...xs)-.2,end=Math.max(...xs)+.2;
  const heights=Array.from({length:80},(_,i)=>Math.min(...zs)+(Math.max(...zs)-Math.min(...zs))*i/80);
  const accepts=f=>f.surfaceId===branch.surfaceId;
  const height=heights.find(z=>collision.sweep({x:start,y,z},{x:end,y,z},0,accepts));
  assert.ok(Number.isFinite(height));
  assert.equal(collision.sweep({x:end,y,z:height},{x:start,y,z:height},0,accepts).material,'wood');
  const movement=createCteMovement(packet,collision),floor=movement.surfaceAt((start+end)/2,y);
  assert.ok(movement.canStand(floor,.18));
  assert.equal(collision.sweep({x:start,y,z:height+3},{x:end,y,z:height+3},0,accepts),undefined);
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
