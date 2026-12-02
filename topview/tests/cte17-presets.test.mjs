import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createMap,createTerrainStroke,resizeMap} from '../editor/terrain-edit.mjs';
import {contextTerrain,extendTerrain,generateTerrain,TERRAIN_PRESETS} from '../editor/random-terrain.mjs';
import {buildCtePacket,cteTerrainTopology,loadCteMap} from '../src/cte/map.mjs';
import {loadCteEditorField} from '../src/cte/editor-playtest.mjs';

const index=(map,x,y)=>y*(map.grid.width+1)+x;
const z=(map,x,y)=>map.terrain.heights[index(map,x,y)];
const place=(map,value)=>map.terrain.heights.forEach((_,i)=>{
  const w=map.grid.width+1;
  map.terrain.heights[i]=value(i%w,Math.floor(i/w));
});
const rect={x:9,y:8,width:13,height:14};
const inside=(x,y)=>x>rect.x&&y>rect.y&&x<rect.x+rect.width&&y<rect.y+rect.height;
const flatten=map=>place(map,(x,y)=>inside(x,y)?-5:z(map,x,y));

test('the contextual Smooth control scales the common brush without changing its default',()=>{
  const original=createMap({width:8,height:8});
  original.terrain.heights[index(original,4,4)]=3;
  const full=structuredClone(original),half=structuredClone(original);
  createTerrainStroke(full).apply([[4,4]],{tool:'smooth'});
  createTerrainStroke(half).apply([[4,4]],{tool:'smooth',smoothStrength:.5});
  assert.ok(z(full,4,4)<3);
  assert.ok(Math.abs(z(half,4,4)-(3+z(full,4,4))*.5)<1e-6);
});

test('Eight deterministic source samples have a playable spawn and only escarpment authors cliff fans',async()=>{
  const dir=new URL('../editor/presets/',import.meta.url);
  const {presets,width,height,seed,base,cellMeters}=JSON.parse(readFileSync(new URL('index.json',dir),'utf8'));
  assert.deepEqual(presets,TERRAIN_PRESETS);
  const signatures=new Set();
  for(const options of presets){
    const source=createMap({width,height,cellMeters}),prefs={...options,preset:options.id,seed,base};
    const generated=generateTerrain(source,prefs);
    assert.deepEqual(generated,generateTerrain(source,prefs));
    assert.notDeepEqual(generated.terrain.heights,generateTerrain(source,{...prefs,seed:seed+1}).terrain.heights);
    const sample=loadCteMap(readFileSync(new URL(`${options.id}.hmap.json`,dir),'utf8'));
    assert.deepEqual(sample.terrain,generated.terrain);
    const packet=await loadCteEditorField({},JSON.stringify(sample));
    assert.equal(packet.editorActors[0].actor.id,'seolo');
    signatures.add(JSON.stringify(sample.terrain.heights));
    if(options.id==='escarpment'){
      assert.ok(sample.terrain.cliffEdges.length>=30);
      assert.ok(sample.terrain.splitVertices.length>=30);
      const topo=cteTerrainTopology(sample);
      const drops=[...topo.edges.values()].map(edge=>Math.abs(topo.corner(...edge.ends[0],edge.cells[0])[2]-
        topo.corner(...edge.ends[0],edge.cells[1])[2]));
      assert.ok(Math.min(...drops)>3&&Math.max(...drops)-Math.min(...drops)>.7);
    }else assert.equal(sample.terrain.cliffEdges.length,0);
  }
  assert.equal(signatures.size,8);
});

test('Context Fill restores a sloped patch with exact boundary and first-ring grade',()=>{
  const map=createMap({width:30,height:26,cellMeters:1});
  const plane=(x,y)=>x*.12+y*.08;
  place(map,plane);flatten(map);
  const repaired=contextTerrain(map,{rect,range:0});
  place(repaired,(x,y)=>{
    const next=z(repaired,x,y);
    if(!inside(x,y))assert.equal(next,z(map,x,y));
    if(x===rect.x+1||y===rect.y+1)assert.ok(Math.abs(next-plane(x,y))<1e-7);
    assert.ok(Math.abs(next-plane(x,y))<.025);
    return next;
  });
  assert.throws(()=>contextTerrain(map,{rect:{x:10,y:10,width:1,height:1}}),/내부 꼭짓점/);
});

test('Context Fill carries diagonal crests and troughs instead of filling a patch with independent noise',()=>{
  for(const sign of [1,-1]){
    const map=createMap({width:30,height:26,cellMeters:1});
    const form=(x,y)=>.01*y+sign*2.7*Math.exp(-(((x-10-y*.3)/2.5)**2));
    place(map,form);flatten(map);
    const repaired=contextTerrain(map,{rect,range:0});
    for(const y of [13,16,19]){
      const values=Array.from({length:11},(_,i)=>[i+10,z(repaired,i+10,y)*sign]);
      const [peak,height]=values.reduce((a,b)=>a[1]>b[1]?a:b);
      assert.ok(Math.abs(peak-(10+y*.3))<1.6,{peak,y,values});
      assert.ok(height>1.9,{height,y,values});
    }
  }
});

test('Extend preserves nonzero-origin overlap, materials, actors and notes in a single corner-aware field',()=>{
  const map=createMap({width:14,height:14,cellMeters:1,material:'rock'});
  map.grid.origin=[10,-20];
  map.playBounds=[10,-20,24,-6];
  place(map,(x,y)=>2+.09*x-.14*y);
  map.locations.push({id:'loc',name:'외곽',note:'테스트 Note',rect:{x:14,y:-16,width:2,height:2}});
  map.entities.push({id:'scout',kind:'unit',asset:'seolo',radius:.21,x:15,y:-14,surfaceId:'ground'});
  map.terrain.materials[0]='path';
  const enlarged=resizeMap(map,22,20,'center').map;
  const extended=extendTerrain(map,enlarged,{seed:1727,range:0,material:'adjacent'});
  assert.deepEqual(extended.grid.origin,[6,-23]);
  assert.deepEqual(extended.locations,map.locations);
  assert.deepEqual(extended.entities,map.entities);
  for(let y=0;y<=14;y++)for(let x=0;x<=14;x++)assert.equal(z(extended,x+4,y+3),z(map,x,y));
  assert.ok(Math.abs((z(extended,4,10)-z(extended,3,10))-.09)<1e-7);
  assert.ok(Math.abs((z(extended,10,3)-z(extended,10,2))+.14)<1e-7);
  assert.ok(Math.abs(z(extended,3,2)-(2-.09+.14))<1e-6);
  assert.equal(extended.terrain.materials[0],'path');
  assert.doesNotThrow(()=>buildCtePacket(extended));
});

test('Naturalize and exterior generation preserve protected triangles, split fans, water, paths and metadata',()=>{
  const map=createMap({width:24,height:23,cellMeters:1});
  map.playBounds=[6.2,7.3,17.1,16.4];
  place(map,(x,y)=>.06*x+.08*y);
  createTerrainStroke(map).apply([[15,14]],{tool:'cliff',level:8});
  map.terrain.materials[10*24+6]='path';
  map.terrain.voidMask[10*24+12]=true;
  map.water.push({id:'test-membership',level:0,flow:[0,0],cells:[[1,1]]});
  map.locations.push({id:'loc',rect:{x:2,y:2,width:3,height:2},note:'보존',name:'위치'});
  const before=structuredClone(map);
  const natural=contextTerrain(map,{mode:'naturalize',rect,seed:440});
  assert.notDeepEqual(natural.terrain.heights,map.terrain.heights);
  const deltas=natural.terrain.heights.map((v,i)=>v-map.terrain.heights[i]);
  assert.ok(Math.abs(deltas.reduce((a,b)=>a+b,0))<2e-5);
  assert.ok(Math.max(...deltas.map(Math.abs))<.65);
  const exterior=contextTerrain(map,{mode:'exterior',seed:440,range:5});
  for(let y=7;y<=17;y++)for(let x=6;x<=18;x++)assert.equal(z(exterior,x,y),z(map,x,y));
  for(const edited of [natural,exterior]){
    assert.deepEqual(edited.terrain.splitVertices,map.terrain.splitVertices);
    assert.deepEqual(edited.terrain.voidMask,map.terrain.voidMask);
    assert.deepEqual(edited.terrain.materials,map.terrain.materials);
    assert.deepEqual(edited.water,map.water);
    assert.deepEqual(edited.locations,map.locations);
    assert.doesNotThrow(()=>cteTerrainTopology(edited));
  }
  assert.deepEqual(map,before);
});
