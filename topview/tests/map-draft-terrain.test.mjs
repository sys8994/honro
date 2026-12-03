import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createMap} from '../editor/terrain-edit.mjs';
import {TERRAIN_PRESETS} from '../editor/random-terrain.mjs';
import {normalizeMapDraftPlan,shapeDistance} from '../editor/map-draft-plan.mjs';
import {draftTerrain,inspectDraftAnchor} from '../editor/map-draft-terrain.mjs';
import {buildCtePacket} from '../src/cte/map.mjs';

function draft(input){
  const plan=normalizeMapDraftPlan({mapId:'md-terrain',grid:{width:36,height:32},...input});
  const map=createMap({...plan.grid,id:plan.mapId,initialHeight:plan.terrain.base});
  map.grid.origin=[...plan.grid.origin];
  map.playBounds=[...plan.playBounds];
  const report={},protectedAt=(x,y,layer)=>layer==='terrain'&&plan.protectedAreas.some(area=>
    area.noTerrain&&shapeDistance(area.shape,x,y)>=0);
  const anchors=draftTerrain(map,plan,report,{protectedAt});
  return {map,anchors,report,plan};
}
const at=(map,x,y)=>map.terrain.heights[y*(map.grid.width+1)+x];

test('eight terrain styles compile at a world origin and use stable world-space samples',()=>{
  for(const {id:preset} of TERRAIN_PRESETS){
    const plan={terrain:{preset},seed:65,grid:{width:32,height:28,origin:[-20,100],cellMeters:1.25}};
    const a=draft(plan),b=draft(plan),c=draft({...plan,seed:66});
    assert.deepEqual(a.map.terrain,b.map.terrain,preset);
    assert.notDeepEqual(a.map.terrain.heights,c.map.terrain.heights,preset);
    assert.ok(a.report.terrain.heights.max>a.report.terrain.heights.min);
    const packet=buildCtePacket(a.map);
    assert.equal(packet.cte.cliffs.length>0,preset==='escarpment');
  }
});

test('same-priority masks normalize at overlaps and feather around protected terrain',()=>{
  const regions=[
    {id:'a',shape:{rect:[7,6,19,23]},terrain:{base:3,range:0},featherMeters:4},
    {id:'b',shape:{circle:{center:[18,11],radius:5}},terrain:{base:9,range:0},featherMeters:4},
  ];
  const input={terrain:{base:0,range:0},regions,
    protectedAreas:[{id:'locked',shape:{rect:[11,18,15,22]},noTerrain:true}]};
  const {map}=draft(input);
  assert.equal(at(map,18,11),6);
  assert.equal(at(map,11,18),0);
  assert.ok(at(map,10,18)>0&&at(map,10,18)<3);
  assert.ok(at(map,5,12)>0&&at(map,5,12)<3);
  assert.equal(at(map,2,12),0);
  const first=draft({...input,regions:[regions[0],{...regions[1],priority:1}]});
  assert.equal(at(first.map,18,11),9);
});

test('explicit line fans have actual drops, continuous walls share only real ground vertices',()=>{
  const {map,report}=draft({terrain:{preset:'plain',range:0},features:[
    {id:'cliff-cut',kind:'cliff',points:[[3,9],[13,12],[24,8]],width:7,dropRange:[4,7]},
    {id:'hill-scarp',kind:'cliff',mode:'continuous',shape:{circle:{center:[23,24],radius:3.5}},width:4,drop:4},
  ]});
  assert.ok(!report.diagnostics?.length);
  const compiled=buildCtePacket(map);
  assert.ok(compiled.cte.cliffs.length>=10);
  assert.equal(compiled.cte.cliffs.length,report.terrain.features[0].edges);
  assert.ok(compiled.cte.cliffs.some(({heights:[[a],[b]]})=>Math.abs(a-b)>=4));
  assert.ok(map.terrain.splitVertices.length>10);
  assert.equal(at(map,23,24),4);
  assert.equal(report.terrain.features[1].mode,'continuous');
});

test('site pads honor exact height and leave protected incompatible sites unmodified',()=>{
  const {map,anchors,plan,report}=draft({terrain:{preset:'plain',range:0},anchors:[
    {id:'pad',xy:[11,10],height:1.3,siteRadius:1.3,maxSlope:8},
    {id:'unable',xy:[25,23],height:2.8,siteRadius:1},
  ],protectedAreas:[{id:'guard',shape:{circle:{center:[25,23],radius:2}},noTerrain:true}]});
  assert.equal(anchors.length,1);
  assert.equal(anchors[0].reason,'feathered-pad');
  assert.equal(at(map,25,23),0);
  assert.ok(report.diagnostics.some(d=>d.id==='unable'&&d.hard&&d.status==='fail'));
  const verified=inspectDraftAnchor(buildCtePacket(map,{},{draft:true}),anchors[0],plan.anchors[0]);
  assert.equal(verified.valid,true);
  assert.equal(verified.z,1.3);
  assert.equal(verified.maxSlopeMeasured,0);
});
