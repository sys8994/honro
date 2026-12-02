import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createMap,createTerrainStroke} from '../editor/terrain-edit.mjs';
import {gradeTerrain,sketchTerrain} from '../editor/guide-terrain.mjs';
import {buildCtePacket,previewCteFlood} from '../src/cte/map.mjs';

const index=(map,x,y)=>y*(map.grid.width+1)+x;
const terrain=(width=28,height=18)=>createMap({width,height,cellMeters:1});
const placeHeights=(map,height)=>{
  const {width,origin}=map.grid;
  map.terrain.heights=map.terrain.heights.map((_,i)=>height(i%(width+1)+origin[0],Math.floor(i/(width+1))+origin[1]));
};
const heightAt=(map,x,y)=>map.terrain.heights[index(map,x,y)];
const surfaceAt=(packet,p)=>packet.editorMovement.surfaceAt(...p,Infinity,packet.cte.terrainSurfaceId);
const catalog=JSON.parse(readFileSync(new URL('../editable/terrain/doodads.json',import.meta.url)));

test('Sketch raises a tapered curved crest and side branch, and cuts a separate soft valley',()=>{
  const map=terrain(),before=structuredClone(map);
  const path=[[3,7],[10,8],[17,10],[24,11]];
  const options={width:6,amount:3,hardness:'hard',seed:712,rect:{x:2,y:3,width:24,height:14}};
  const ridge=sketchTerrain(map,path,options);
  assert.ok(ridge.map&&ridge.affected>55);
  assert.deepEqual(sketchTerrain(map,path,options).map,ridge.map);
  assert.notDeepEqual(sketchTerrain(map,path,{...options,seed:392}).map.terrain.heights,ridge.map.terrain.heights);
  assert.equal(heightAt(ridge.map,3,7),0);
  assert.equal(heightAt(ridge.map,24,11),0);
  assert.ok(heightAt(ridge.map,10,8)>heightAt(ridge.map,10,9));
  const branch=sketchTerrain(ridge.map,[[10,8],[12,6],[17,5]],{...options,width:4});
  assert.ok(heightAt(branch.map,12,6)>heightAt(ridge.map,12,6));
  const valley=sketchTerrain(map,[[5,5],[11,6],[15,7],[22,6]],{...options,kind:'valley',hardness:'soft'});
  assert.ok(heightAt(valley.map,11,6)<-2.25);
  assert.equal(heightAt(valley.map,11,3),0);
  assert.equal(heightAt(valley.map,11,2),0);
  assert.deepEqual(valley.map.terrain.materials,map.terrain.materials);
  assert.deepEqual(map,before);
});

test('Sketch keeps both usable sides of a cliff or void without changing the protected surface',()=>{
  const map=terrain(),cliff=createTerrainStroke(map);
  for(let y=5;y<13;y++)for(let x=12;x<18;x++)cliff.apply([[x,y]],{tool:'cliff',level:4});
  cliff.finish();
  map.terrain.voidMask[8*map.grid.width+4]=true;
  const side=sketchTerrain(map,[[6,6],[9,8],[10,11]],{width:8,amount:2});
  assert.ok(side.map,side.issues[0]?.message);
  assert.deepEqual(side.map.terrain.splitVertices,map.terrain.splitVertices);
  assert.deepEqual(side.map.terrain.cliffEdges,map.terrain.cliffEdges);
  assert.equal(heightAt(side.map,13,8),heightAt(map,13,8));
  assert.ok(heightAt(side.map,9,8)>heightAt(map,9,8));
  const before=structuredClone(map);
  const across=sketchTerrain(map,[[8,8],[14,8]]);
  assert.equal(across.completedSpans,2);
  assert.equal(across.skippedSpans,1);
  assert.equal(across.issues[0].code,'cliff');
  assert.deepEqual(across.map.terrain.splitVertices,map.terrain.splitVertices);
  assert.ok(heightAt(across.map,10,8)>heightAt(map,10,8));
  assert.ok(heightAt(across.map,13,8)>heightAt(map,13,8));
  const hole=sketchTerrain(map,[[2.5,8.5],[7.5,8.5]]);
  assert.equal(hole.completedSpans,2);
  assert.equal(hole.skippedSpans,1);
  assert.equal(hole.issues[0].code,'void');
  assert.deepEqual(hole.map.terrain.voidMask,map.terrain.voidMask);
  assert.equal(heightAt(hole.map,4,8),heightAt(map,4,8));
  assert.deepEqual(map,before);
});

test('Path Grading keeps true arbitrary-XY endpoints and smooths the whole playable width',()=>{
  const map=terrain(32,20);
  map.grid.origin=[-10,20];
  map.playBounds=[-9,21,21,39];
  placeHeights(map,(x,y)=>.10*x+3*Math.exp(-((x-5)**2/2+(y-29)**2/5)));
  const before=structuredClone(map),points=[[-4.35,28.15],[5.1,28.6],[14.35,28.2]];
  const options={width:3,maxSlope:22};
  const graded=gradeTerrain(map,points,options);
  assert.ok(graded.map,graded.issues[0]?.message);
  assert.ok(graded.measuredSlope<=22);
  assert.ok(graded.affected>20);
  const original=buildCtePacket(map,{},{draft:true}),after=buildCtePacket(graded.map,{},{draft:true});
  for(const point of [points[0],points.at(-1)]){
    assert.ok(Math.abs(surfaceAt(original,point).z-surfaceAt(after,point).z)<1e-5);
  }
  assert.ok(surfaceAt(after,points[1]).z<surfaceAt(original,points[1]).z-.25);
  for(const shift of [-.9,0,.9]){
    const lane=points.map(([x,y])=>surfaceAt(after,[x,y+shift]));
    for(let i=1;i<lane.length;i++)assert.equal(after.editorMovement.walk(lane[i-1],lane[i],.28).complete,true);
  }
  assert.ok(graded.map.terrain.materials.includes('path'));
  assert.equal(graded.map.terrain.materials[0],'grass');
  assert.equal(heightAt(graded.map,15,4),heightAt(map,15,4));
  assert.deepEqual(map,before);
  const noPaint=gradeTerrain(map,points,{...options,paint:false});
  assert.deepEqual(noPaint.map.terrain.materials,map.terrain.materials);
});

test('Path Grading reports the measured minimum length and impossible pinned segment',()=>{
  const map=terrain();
  placeHeights(map,x=>x*.8);
  const before=structuredClone(map),guide=[[6.5,9.5],[11.5,9.5]];
  const grade=gradeTerrain(map,guide,{width:3,maxSlope:20});
  assert.equal(grade.map,null);
  assert.equal(grade.issues[0].code,'length');
  assert.ok(Math.abs(grade.minLength-4/Math.tan(20*Math.PI/180))<1e-5);
  assert.deepEqual(grade.issues[0].points[0],guide[0]);
  assert.deepEqual(grade.issues[0].points.at(-1),guide[1]);
  assert.deepEqual(map,before);
  const interior=gradeTerrain(terrain(),[[6,9],{x:12,y:9,height:8},[18,9]],{width:3,maxSlope:20});
  assert.equal(interior.issues.filter(issue=>issue.code==='length').length,2);
});

test('Grade never repairs a path through deep water or an authored cliff',()=>{
  const wet=terrain(),fill=previewCteFlood(wet,{x:8,y:8},.7);
  wet.water.push({id:'pool',level:.7,flow:[0,0],seed:fill.seed,halves:fill.halves,cells:fill.cells});
  const before=structuredClone(wet);
  const blocked=gradeTerrain(wet,[[5,8],[20,8]],{width:3});
  assert.equal(blocked.map,null);
  assert.equal(blocked.issues[0].code,'water');
  assert.deepEqual(wet,before);
  const wall=terrain(),stroke=createTerrainStroke(wall);
  stroke.apply([[12,7],[12,8],[12,9],[13,7],[13,8],[13,9]],{tool:'cliff',level:3});
  stroke.finish();
  const cliff=gradeTerrain(wall,[[6,9],[19,9]],{width:3});
  assert.equal(cliff.completedSpans,2);
  assert.equal(cliff.issues[0].code,'cliff');
  assert.deepEqual(cliff.map.terrain.splitVertices,wall.terrain.splitVertices);
  assert.equal(cliff.map.terrain.materials[9*wall.grid.width+12],'grass');
  assert.equal(cliff.map.terrain.materials[9*wall.grid.width+7],'path');
  assert.equal(cliff.map.terrain.materials[9*wall.grid.width+18],'path');
});

test('Sketch and grading preserve a local pool and foundation while editing the remaining guide',()=>{
  const map=terrain(44,20);
  placeHeights(map,(x,y)=>x>=17&&x<=21&&y>=7&&y<=11?-1.3:0);
  const fill=previewCteFlood(map,{x:20,y:9},-.1);
  map.water.push({id:'pool',level:-.1,flow:[0,0],seed:fill.seed,halves:fill.halves,cells:fill.cells});
  map.entities.push({id:'test-well',kind:'doodad',asset:'well',x:31,y:9,scale:1,surfaceId:map.terrain.surfaceId});
  const before=structuredClone(map);
  const points=[[4,9],[40,9]],options={width:2,catalog};
  const sketch=sketchTerrain(map,points,options);
  const grade=gradeTerrain(map,points,options);
  for(const candidate of [sketch,grade]){
    assert.equal(candidate.completedSpans,3,candidate.issues.map(row=>row.message).join(', '));
    assert.ok(candidate.issues.some(row=>row.code==='water'));
    assert.ok(candidate.issues.some(row=>row.code==='foundation'));
    assert.equal(heightAt(candidate.map,20,9),heightAt(map,20,9));
    assert.equal(heightAt(candidate.map,31,9),heightAt(map,31,9));
    assert.deepEqual(candidate.map.water,map.water);
    assert.equal(buildCtePacket(candidate.map,catalog).placements[0].id,'test-well');
  }
  assert.deepEqual(map,before);
  assert.equal(grade.map.terrain.materials[9*map.grid.width+9],'path');
  assert.equal(grade.map.terrain.materials[9*map.grid.width+36],'path');
});

test('Grading publishes the stable approach when a localized endpoint drop needs more length',()=>{
  const map=terrain();
  placeHeights(map,x=>x<13?0:7);
  const graded=gradeTerrain(map,[[4,9],[15,9]],{width:2,maxSlope:22});
  assert.equal(graded.completedSpans,1);
  assert.ok(graded.issues.some(row=>row.code==='length'));
  assert.ok(graded.minLength>11);
  assert.equal(graded.map.terrain.materials[9*map.grid.width+7],'path');
  assert.equal(graded.map.terrain.materials[9*map.grid.width+14],'grass');
  assert.equal(heightAt(graded.map,13,9),heightAt(map,13,9));
});
