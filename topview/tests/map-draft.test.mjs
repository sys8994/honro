import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import {generateMapDraft,assessMapDraft,mapDraftPacketRevision} from '../editor/map-draft.mjs';
import {normalizeMapDraftPlan,shapeDistance,shapeWeight} from '../editor/map-draft-plan.mjs';
import {addDraftRegion} from '../editor/map-draft-ui.mjs';
import {serializeCteMap} from '../src/cte/map.mjs';

const catalog=JSON.parse(await readFile(new URL('../editable/terrain/doodads.json',import.meta.url)));
const simple={mapId:'test-ridge-glade',seed:4104,grid:{origin:[-10,7],width:32,height:32,cellMeters:1},
  terrain:{preset:'rolling',base:1,range:2,correlation:16},ecology:false,
  regions:[{id:'ridge',shape:{circle:{center:[10,27],radius:9}},terrain:{preset:'ridged',range:2},
    featherMeters:3}],
  protectedAreas:[{id:'glade',shape:{circle:{center:[15,34],radius:2}},noTerrain:true,noScatter:true}]};

test('Plan schemas accept world regions and reject raw height data and unstable references',()=>{
  const recipe=normalizeMapDraftPlan(simple);
  assert.deepEqual(recipe.grid.origin,[-10,7]);
  assert.deepEqual(recipe,normalizeMapDraftPlan(serializeCteMap(recipe)));
  assert.equal(shapeDistance({polygon:[[0,0],[4,0],[4,4],[0,4]]},2,2),2);
  assert.equal(shapeWeight({circle:{center:[0,0],radius:2}},3,0,2),.5);
  assert.throws(()=>normalizeMapDraftPlan({...simple,terrain:{heights:[0,1]}}),/의미 기반/);
  assert.throws(()=>normalizeMapDraftPlan({...simple,routes:[{id:'path',from:'missing',to:'other'}]}),/앵커/);
});

test('fresh drafts are deterministic, source-safe and use the existing strict packet revision',async()=>{
  const input=structuredClone(simple);
  const a=generateMapDraft(input,catalog),b=generateMapDraft(input,catalog);
  assert.ok(a.receipt.ok,JSON.stringify(a.receipt.diagnostics));
  assert.deepEqual(input,simple);
  assert.equal(serializeCteMap(a.map),serializeCteMap(b.map));
  const revision=await mapDraftPacketRevision(a.packet);
  assert.match(revision,/^cte1-[0-9a-f]{16}$/);
  assert.equal(await mapDraftPacketRevision(assessMapDraft(a.map,input,catalog).packet),revision);
  assert.notDeepEqual(a.map.terrain.heights,generateMapDraft({...input,seed:input.seed+1},catalog).map.terrain.heights);
  const gx=25,gy=27;
  assert.equal(a.map.terrain.heights[gy*33+gx],input.terrain.base,'protected ground keeps its source height');
});

test('region regeneration keeps manual chunks, outside vertices and saved user rows',()=>{
  const initial=generateMapDraft(simple,catalog).map;
  initial.entities.push({id:'manual-pine',kind:'doodad',asset:'pine_a',surfaceId:'ground',slopeAdapt:true,
    x:9,y:27,rotation:.53,scale:.7});
  const manual=23*33+19;
  initial.terrain.heights[manual]+=.01;
  initial.terrain.materials[23*32+19]='rock';
  const before=structuredClone(initial);
  const plan={...simple,seed:simple.seed+4};
  const reopened=JSON.parse(serializeCteMap(initial));
  const next=generateMapDraft(plan,catalog,{base:reopened,selection:{x:16,y:16,width:16,height:16},layers:['terrain','materials']});
  assert.ok(next.receipt.ok,JSON.stringify(next.receipt.diagnostics));
  assert.deepEqual(initial,before);
  assert.ok(next.receipt.local.counts.vertices>0);
  assert.equal(next.map.terrain.heights[manual],initial.terrain.heights[manual]);
  assert.equal(next.map.terrain.materials[23*32+19],'rock');
  assert.equal(next.map.terrain.heights[0],initial.terrain.heights[0]);
  assert.deepEqual(next.map.entities,before.entities);
  assert.deepEqual(next.map.water,before.water);
  assert.equal(next.receipt.local.manualChunks.terrain,1);
  assert.equal(next.receipt.local.manualChunks.materials,1);
});

test('playfield-only scatter preserves the extension and budgets only playfield placements',()=>{
  const plan={mapId:'playfield-ecology',seed:42,grid:{width:32,height:32},playBounds:[8,8,24,24],
    terrain:{preset:'plain',base:2,range:0},ecology:{density:4,maxObjects:350}};
  const {map:base,receipt}=generateMapDraft(plan,catalog);
  assert.ok(receipt.ok,JSON.stringify(receipt.diagnostics));
  const outside=({x,y})=>x<8||x>24||y<8||y>24;
  assert.ok(base.entities.filter(outside).length>35);
  const next=generateMapDraft({...plan,ecology:{...plan.ecology,playBoundsOnly:true,maxObjects:35}},catalog,
    {base,layers:['scatter'],reserveScatter:(x,y)=>Math.hypot(x-16,y-16)<2});
  assert.ok(next.receipt.ok,JSON.stringify(next.receipt.diagnostics));
  assert.deepEqual(next.map.terrain,base.terrain);
  assert.deepEqual(next.map.entities.filter(outside),base.entities.filter(outside));
  const inside=next.map.entities.filter(row=>!outside(row));
  assert.equal(inside.length,35);
  assert.ok(inside.every(({x,y})=>Math.hypot(x-16,y-16)>=2));
});

test('water-only regeneration can change an interior basin without rewriting ground or another basin',()=>{
  const lake={id:'near-lake',seed:[10,11],level:1,basinRadius:4,depth:1};
  const second={...lake,id:'far-lake',seed:[31,16]};
  const plan={mapId:'two-lakes',grid:{width:42,height:28},terrain:{preset:'plain',base:2,range:0},
    ecology:false,water:[lake,second]};
  const initial=generateMapDraft(plan,catalog);
  assert.ok(initial.receipt.ok,JSON.stringify(initial.receipt.diagnostics));
  const next=generateMapDraft({...plan,water:[{...lake,level:.9},second]},catalog,
    {base:JSON.parse(serializeCteMap(initial.map)),selection:{x:3,y:4,width:14,height:14},layers:['water']});
  assert.ok(next.receipt.ok,JSON.stringify(next.receipt.diagnostics));
  assert.equal(next.receipt.local.counts.water,1);
  assert.deepEqual(next.map.terrain,initial.map.terrain);
  assert.deepEqual(next.map.water.find(row=>row.id===second.id),initial.map.water.find(row=>row.id===second.id));
  assert.equal(next.map.water.find(row=>row.id===lake.id).level,.9);
});

test('a retained asset outside the selected region keeps the terrain supporting its footprint',async()=>{
  const source=JSON.parse(await readFile(new URL('../evidence/map-draft/rolling-glade.draft.hmap.json',import.meta.url)));
  const boundaryRock=source.entities.find(row=>row.id==='draft-veg-23-8');
  const selection={x:7,y:7,width:17,height:18},original=source.authoring.draft.plan;
  const plan=addDraftRegion({...original,seed:original.seed+1},selection,'ridged',5);
  const result=generateMapDraft(plan,catalog,{base:source,selection,layers:['terrain','materials','scatter']});
  assert.ok(boundaryRock.x>selection.x+selection.width);
  assert.ok(result.receipt.ok,JSON.stringify(result.receipt.diagnostics));
  assert.ok(result.receipt.local.counts.vertices>0);
  assert.deepEqual(result.map.entities.find(row=>row.id===boundaryRock.id),boundaryRock);
});

test('an unimplemented hard predicate stays pending and the CLI does not publish its draft',async t=>{
  const path=await mkdtemp(join(tmpdir(),'honro-draft-test-'));
  t.after(()=>rm(path,{recursive:true,force:true}));
  const json=join(path,'plan.json'),output=join(path,'map.json'),log=join(path,'receipt.json');
  await Promise.all([writeFile(json,JSON.stringify({...simple,constraints:[{kind:'campaign-cutscene',hard:true}]})),
    writeFile(output,'retained')]);
  const cli=new URL('../tools/cte-map-cli.mjs',import.meta.url);
  const result=spawnSync(process.execPath,[fileURLToPath(cli),'draft',json,output,log],{encoding:'utf8'});
  assert.equal(result.status,1,result.stderr);
  assert.equal(await readFile(output,'utf8'),'retained');
  const receipt=JSON.parse(await readFile(log,'utf8'));
  assert.equal(receipt.ok,false);
  assert.equal(receipt.diagnostics.find(d=>d.kind==='campaign-cutscene').status,'pending');
});
