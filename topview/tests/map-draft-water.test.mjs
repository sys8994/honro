import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {MAP_DRAFT_LATEST_VERSION,normalizeMapDraftPlan} from '../editor/map-draft-plan.mjs';
import {basicDraftPlan} from '../editor/map-draft-ui.mjs';
import {draftWater} from '../editor/map-draft-water.mjs';
import {generateMapDraft,mapDraftPacketRevision} from '../editor/map-draft.mjs';
import {buildCtePacket,resolveCteHydrology,serializeCteMap} from '../src/cte/map.mjs';

const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const evidence='../evidence/map-draft/';
const catalog=read('../editable/terrain/doodads.json');
const recipe=name=>read(evidence+name+'.mapplan.json');
const waterStudy=name=>({...recipe(name),generatorVersion:MAP_DRAFT_LATEST_VERSION,
  ecology:false,anchors:[],routes:[],entities:[],protectedAreas:[],constraints:[]});

test('saved water recipes use current geometry and retain water on a strict roundtrip',async()=>{
  assert.equal(basicDraftPlan({}).generatorVersion,MAP_DRAFT_LATEST_VERSION);
  assert.equal(normalizeMapDraftPlan({}).generatorVersion,'map-draft-v1');
  for(const name of ['river-crossing','southeast-cascade']){
    const {map,packet,receipt}=generateMapDraft(recipe(name),catalog);
    assert.ok(receipt.ok);
    const reopened=JSON.parse(serializeCteMap(map));
    assert.deepEqual(reopened.water.map(w=>w.id),read(evidence+name+'.draft.hmap.json').water.map(w=>w.id));
    const rebuilt=buildCtePacket(reopened,catalog);
    assert.deepEqual(rebuilt.surfaces.water,packet.surfaces.water);
    assert.ok(rebuilt.surfaces.water.length>0);
    assert.equal(await mapDraftPacketRevision(packet),await mapDraftPacketRevision(rebuilt));
  }
});

test('v2 guided channel produces native continuous flow and preserves suitable existing terrain',()=>{
  const plan=waterStudy('river-crossing');
  Object.assign(plan.outlets[0],{mode:'continuous',widthRange:[3,8],
    guide:[[29,10],[27.9,14],[29,18],[30.5,23],[29,30]],
    widths:[[0,4.8],[.42,5.2],[.67,5.7],[1,6.6]]});
  const {map,packet,receipt}=generateMapDraft(plan,catalog);
  assert.ok(receipt.ok,JSON.stringify(receipt.diagnostics));
  assert.equal(map.terrain.cliffEdges.length,0);
  assert.equal(map.terrain.splitVertices.length,0);
  const [outlet]=receipt.water.outlets;
  assert.equal(outlet.to,'river-pool');
  assert.equal(outlet.drop,.8);
  assert.ok(outlet.width>=3&&outlet.width<=8);
  assert.equal(outlet.freefall,false);
  assert.ok(outlet.types.includes('creek'));
  assert.equal(packet.hydrology.limitFlowHead,true);

  const current=resolveCteHydrology(map);
  assert.ok(current.patches.length>0);
  const peak=Math.max(...current.patches.flatMap(({polygon})=>polygon.map(p=>p[2])));
  assert.ok(peak<=outlet.upperZ+1e-7,'no water surface may rise above its source head');
  const reopened=JSON.parse(serializeCteMap(map));
  assert.deepEqual(buildCtePacket(reopened,catalog).hydrology,packet.hydrology);

  const report={};
  const existing=draftWater(reopened,normalizeMapDraftPlan(plan),report);
  assert.equal(existing.terrain,reopened.terrain);
  assert.deepEqual(report.waterTerrain,{reused:true,modifiedVertices:0});
});

test('v2 explicit high falls retain native split ground support and actual receiver',()=>{
  const plan=waterStudy('southeast-cascade');
  plan.outlets[0].mode='explicit';
  const {map,receipt}=generateMapDraft(plan,catalog);
  assert.ok(receipt.ok,JSON.stringify(receipt.diagnostics));
  assert.ok(map.terrain.splitVertices.length>0);
  const [outlet]=receipt.water.outlets;
  assert.equal(outlet.to,'deep-receiver');
  assert.equal(outlet.drop,15);
  assert.ok(outlet.freefall&&outlet.direction.every(n=>n>.6));
});
