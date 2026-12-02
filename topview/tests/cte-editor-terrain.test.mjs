import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {buildCtePacket,cteTerrainTopology,loadCteMap,serializeCteMap} from '../src/cte/map.mjs';
import {brushCells,copyTerrain,createMap,createTerrainStroke,fillMaterial,lineCells,pasteTerrain,
  replaceMaterial,resizeMap,transformMap} from '../editor/terrain-edit.mjs';
import {dragObject,objectGizmo} from '../editor/object-transform.mjs';

const catalog=JSON.parse(await readFile(new URL('../editable/terrain/doodads.json',import.meta.url)));
const stamp=(map,cells,options)=>createTerrainStroke(map).apply(cells,options);
const height=(map,x,y,cx=x,cy=y)=>{
  const t=cteTerrainTopology(map);
  return t.corner(x,y,t.cell(cx,cy))[2];
};

test('brush interpolation and soft weighting write shared vertices once and respect a cliff',()=>{
  const map=createMap({width:14,height:12});
  const stroke=createTerrainStroke(map);
  for(const [x,y] of lineCells([2,4],[11,4])){
    stroke.apply(brushCells(map,x,y),{tool:'raise',amount:.25});
  }
  assert.ok(stroke.finish());
  for(let x=2;x<=12;x++)assert.equal(height(map,x,4),.25);
  assert.equal(brushCells(map,7,6,9).length,81);
  assert.ok(brushCells(map,7,6,9,'circle').length<81);
  stamp(map,[[6,6]],{tool:'cliff',level:3});
  const cliff=buildCtePacket(map,catalog);
  assert.equal(cliff.cte.cliffs.length,4);
  stamp(map,[[6,6]],{tool:'raise',amount:.3});
  assert.equal(height(map,6,6,6,6),3.3);
  assert.equal(height(map,6,6,5,5),0);
  stamp(map,[[6,6]],{tool:'smooth',level:0});
  assert.equal(height(map,6,6,6,6),3.3);
  const soften=createTerrainStroke(map);
  soften.apply(brushCells(map,3,8,3),{tool:'raise',center:[3,8],size:3,amount:1,falloff:'soft'});
  assert.ok(height(map,3,8)>height(map,2,7));
  stamp(map,[[6,6]],{tool:'eraseCliff'});
  assert.equal(buildCtePacket(map,catalog).cte.cliffs.length,0);
  assert.equal(map.terrain.splitVertices.length,0);
  const seam=createTerrainStroke(map);
  for(const p of lineCells([7,7],[10,10]))seam.apply([p],{tool:'cliff',level:3});
  assert.ok(buildCtePacket(map,catalog).cte.cliffs.length>4);
});

test('directional brush bounds clamp crossing heights and leave existing extremes intact',()=>{
  const upper=createMap({width:8,height:8,cellMeters:1,initialHeight:4.5});
  upper.terrain.heights[3*9+3]=5.5;
  assert.ok(stamp(upper,[[3,3]],{tool:'raise',amount:2,heightLimit:5}));
  assert.deepEqual([height(upper,3,3),height(upper,4,3),height(upper,4,4)],[5.5,5,5]);
  assert.equal(stamp(upper,[[3,3]],{tool:'raise',amount:2,heightLimit:5}),false);
  assert.ok(stamp(upper,[[3,3]],{tool:'raise',amount:2}));
  assert.equal(height(upper,4,3),7);

  const lower=createMap({width:8,height:8,cellMeters:1,initialHeight:.5});
  lower.terrain.heights[3*9+3]=-.75;
  assert.ok(stamp(lower,[[3,3]],{tool:'lower',amount:2,heightLimit:0}));
  assert.deepEqual([height(lower,3,3),height(lower,4,3),height(lower,4,4)],[-.75,0,0]);
  assert.equal(stamp(lower,[[3,3]],{tool:'lower',amount:2,heightLimit:0}),false);
  assert.throws(()=>stamp(lower,[[3,3]],{tool:'lower',amount:2,heightLimit:NaN}),/고도/);
});

test('smooth plateaus keep a level core and blend overlapping shoulders in metres',()=>{
  const map=createMap({width:20,height:18,cellMeters:1});
  const options={tool:'plateau',level:5,plateauTransition:5};
  const stroke=createTerrainStroke(map);
  assert.ok(stroke.apply([[6,6]],options));
  assert.deepEqual([height(map,6,6),height(map,7,7),height(map,8,6),height(map,11,6),height(map,12,6)],
    [5,5,4.48,.52,0]);
  const sample=height(map,8,6);
  assert.equal(stroke.apply([[6,6]],options),false);
  assert.ok(stroke.apply([[8,6]],options));
  assert.equal(height(map,8,6),5);
  assert.ok(stroke.finish());
  const together=createMap({width:20,height:18,cellMeters:1});
  stamp(together,[[8,6],[6,6]],options);
  assert.deepEqual(map.terrain.heights,together.terrain.heights);

  const half=createMap({width:36,height:36,cellMeters:.5});
  stamp(half,[[12,12],[12,13],[13,12],[13,13]],options);
  assert.equal(height(half,16,12),sample);
  assert.equal(height(half,24,12),0);
});

test('plateau shoulders stop at explicit walls and at diagonal point contact over void',()=>{
  const map=createMap({width:10,height:10,cellMeters:1});
  stamp(map,[[4,4]],{tool:'cliff',level:3});
  stamp(map,[[4,4]],{tool:'plateau',level:5,plateauTransition:5});
  assert.equal(height(map,4,4,4,4),5);
  assert.equal(height(map,4,4,3,4),0);
  assert.equal(height(map,5,4,5,4),0);
  assert.equal(height(map,6,4),0);
  assert.ok(buildCtePacket(map,catalog));

  const voidMap=createMap({width:2,height:2,cellMeters:1});
  voidMap.terrain.voidMask=[true,false,false,true];
  stamp(voidMap,[[0,1]],{tool:'plateau',level:5,plateauTransition:5});
  assert.equal(height(voidMap,1,1,0,1),5);
  assert.equal(height(voidMap,2,0,1,0),0);
});

test('flood fill respects cliff seams and replacement leaves elevation intact',()=>{
  const map=createMap();
  stamp(map,[[7,6]],{tool:'cliff',level:3});
  fillMaterial(map,7,6,'rock');
  assert.equal(map.terrain.materials.filter(v=>v==='rock').length,1);
  replaceMaterial(map,'rock','dirt');
  assert.equal(map.terrain.materials.filter(v=>v==='dirt').length,1);
  assert.equal(height(map,7,6),3);
});

test('water tooling preserves strict shore geometry and can seat a shared bridge',()=>{
  const map=createMap({width:12,height:12});
  stamp(map,brushCells(map,5,5,3),{tool:'water',level:-.35,flow:[0,1]});
  assert.equal(map.water[0].cells.length,9);
  const bridge={id:'bridge-1',kind:'bridge',start:[6.4,8.8],end:[11.2,8.8],width:1.2};
  map.structures.push(bridge);
  const packet=buildCtePacket(map,catalog);
  assert.equal(packet.cte.links[0].id,bridge.id);
  assert.equal(packet.cte.cliffs.length,0);
  const id=map.water[0].id;
  stamp(map,[[5,5]],{tool:'eraseWater'});
  assert.equal(map.water[0].id,id);
  assert.equal(map.water[0].cells.length,8);
  assert.equal(buildCtePacket(map,catalog).cte.cliffs.length,4);
  const single=createMap();
  stamp(single,[[8,8]],{tool:'water',level:0});
  assert.equal(buildCtePacket(single,catalog).surfaces.water.length,18);
});

test('draft validates each placement independently and exposes valid geometry/cache for editing',()=>{
  const map=createMap({width:12,height:12});
  const tree={id:'pine-1',asset:'pine_a',kind:'doodad',x:8.8,y:8.8,surfaceId:'ground'};
  const sign={id:'sign-1',asset:'jangseung-quiet',kind:'doodad',x:4.8,y:4.8,surfaceId:'ground',rotation:.4};
  map.entities.push(tree,sign);
  assert.equal(buildCtePacket(map,catalog).placements.length,2);
  stamp(map,brushCells(map,5,5,3),{tool:'water',level:-.35});
  map.structures.push({id:'bad-bridge',kind:'bridge',start:[8.8,8.8],end:[15.2,8.8],width:1.2});
  assert.throws(()=>buildCtePacket(map,catalog),/bad-bridge/);
  const draft=buildCtePacket(map,catalog,{draft:true});
  assert.deepEqual(draft.diagnostics.map(d=>d.id),['bad-bridge','pine-1']);
  assert.equal(draft.draftPlacements[0].id,tree.id);
  assert.equal(draft.placements[0].visual.act1Model.scale,1);
  assert.equal(draft.placements[0].foundations[0].length,4);
  assert.equal(draft.editorCollision.support(4.8,4.8).z,0);
  assert.equal('editorCollision' in JSON.parse(JSON.stringify(draft)),false);
  assert.equal(map.entities.length,2);
  assert.equal(draft.cte.links.length,0);
});

test('selection clipboard, rotation, mirror and resize preserve notes and unknown fields',()=>{
  const map=createMap({width:12,height:10});
  map.metadata={future:true};
  map.locations.push({id:'loc-1',name:'서쪽',note:'첫 줄\nSecond line',rect:{x:2,y:2,width:3,height:4},extension:{text:'保留'}});
  stamp(map,brushCells(map,3,3,3),{tool:'water',level:-.7,flow:[.25,.75]});
  stamp(map,[[7,7]],{tool:'cliff',level:4});
  const rotated=transformMap(map,'rotateCW');
  assert.equal(rotated.grid.width,10);
  assert.deepEqual(rotated.water[0].flow,[-.75,.25]);
  assert.equal(rotated.locations[0].id,'loc-1');
  assert.equal(rotated.locations[0].note,map.locations[0].note);
  assert.deepEqual(rotated.locations[0].extension,map.locations[0].extension);
  assert.deepEqual(rotated.metadata,map.metadata);
  assert.equal(buildCtePacket(rotated,catalog).cte.cliffs.length,4);
  const rotatedBack=transformMap(rotated,'rotateCCW');
  assert.deepEqual(rotatedBack.terrain.heights,map.terrain.heights);
  assert.deepEqual(rotatedBack.terrain.cliffEdges,map.terrain.cliffEdges);
  const clip=copyTerrain(map,{x:6,y:6,width:3,height:3});
  pasteTerrain(map,clip,8,0,2);
  assert.equal(height(map,9,1,9,1),6);
  const result=resizeMap(map,4,5);
  assert.ok(result.removed.some(id=>id.startsWith('지형')));
  assert.equal(result.map.locations[0].note,map.locations[0].note);
  assert.notEqual(result.map.locations[0],map.locations[0]);
  const mirrored=transformMap(map,'mirrorX');
  assert.ok(mirrored.locations.some(loc=>loc.id!=='loc-1'&&loc.note===map.locations[0].note));
  assert.deepEqual(loadCteMap(serializeCteMap(mirrored)),mirrored);
});

test('an XY transform follows native yaw and sizes handles to a Doodad foundation',()=>{
  const row={kind:'doodad',x:10,y:10,rotation:Math.PI/2};
  const placement={z:1,radius:.5,foundations:[[{x:9,y:8},{x:11,y:8},{x:11,y:12},{x:9,y:12}]]};
  const gizmo=objectGizmo(row,placement,(x,y)=>({x:x*30,y:y*30}));
  const east=gizmo.grips.find(handle=>handle.id==='e');
  assert.deepEqual([east.x,east.y],[10,8]);
  const scaled=dragObject(gizmo,east,east,{x:10,y:7});
  assert.deepEqual([scaled.x,scaled.y,scaled.scale],[10,9.5,1.25]);
  const grip=gizmo.grips.find(handle=>handle.id==='rotate');
  const rotated=dragObject(gizmo,grip,grip,{x:10,y:8});
  assert.equal(rotated.rotation,0);
});
