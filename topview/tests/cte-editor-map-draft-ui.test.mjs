import assert from 'node:assert/strict';
import {test} from 'node:test';
import {addDraftRegion,basicDraftPlan,draftResultMarkup,parseDraftText,updateDraftBasic} from '../editor/map-draft-ui.mjs';

const basic=()=>basicDraftPlan({mapId:'editor-study',title:'편집기 표본',seed:31,
  grid:{width:60,height:48,cellMeters:.8,origin:[15,-20]},playBounds:[19,-16,59,14.4]});
const normalize=plan=>parseDraftText(JSON.stringify(plan));

test('basic controls use deterministic world-space recipes and keep optional trails optional',()=>{
  let plan=normalize(basic());
  const original=structuredClone(plan);
  plan=updateDraftBasic(plan,'draftWater','pond');
  plan=updateDraftBasic(plan,'draftTrail',true);
  plan=normalize(plan);
  assert.equal(plan.water.length,1);
  assert.deepEqual(plan.water[0].seed,[47.16,4.192]);
  assert.equal(plan.water[0].required,false);
  assert.equal(plan.routes[0].required,false);
  assert.ok(plan.routes[0].guide.every(([x,y])=>x>=15&&y>=-20));
  const raised=normalize(updateDraftBasic(plan,'draftBase',3));
  assert.equal(raised.water[0].level,3.6);
  assert.deepEqual(normalize(updateDraftBasic(raised,'draftTrail',false)).routes,[]);
  assert.deepEqual(normalize(updateDraftBasic(raised,'draftWater','off')).water,[]);
  assert.deepEqual(original,normalize(basic()));
});

test('selection creates a world-space feathered region and preserves the rest of imported Plan JSON',()=>{
  const plan=normalize({...basic(),anchors:[{id:'site',xy:[30,4]}],protectedAreas:[{id:'glade',shape:{circle:{center:[31,6],radius:2}}}]});
  const selected=normalize(addDraftRegion(plan,{x:10,y:7,width:16,height:8},'ridged',5));
  const [region]=selected.regions;
  assert.deepEqual(region.shape.rect,[23,-14.4,35.8,-8]);
  assert.equal(region.terrain.preset,'ridged');
  assert.equal(region.featherMeters,5);
  assert.deepEqual(selected.anchors,plan.anchors);
  assert.deepEqual(selected.protectedAreas,plan.protectedAreas);
  assert.equal(selected.seed,plan.seed);
  assert.throws(()=>parseDraftText('bad'),/JSON/);
  assert.throws(()=>normalize({...plan,heights:[2,3]}),/배열 지형/);
});

test('preview summaries distinguish hard failures and link only finite world positions',()=>{
  const map={terrain:{cliffEdges:[]},water:[],entities:[]};
  const {summary,diagnostics}=draftResultMarkup({map,receipt:{ok:false,routes:[{connected:true},{connected:false}],diagnostics:[
    {hard:true,status:'fail',xy:[21.5,33.87],message:'<막힌 곳>'},{hard:false,status:'fail',message:'경고',xy:['unknown',null]}]}});
  assert.match(summary,/필수 조건 미충족/);
  assert.match(summary,/연결 경로 1\/2/);
  assert.match(diagnostics,/draft-issue="0".*&lt;막힌 곳&gt; \(21.5, 33.87 m\)/);
  assert.doesNotMatch(diagnostics,/draft-issue="1"/);
});
