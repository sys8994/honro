import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,loadCteMap,serializeCteMap,previewCteFlood} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {BRIDGES,FENCES} from '../src/cte/boundaries.mjs';
import {boundaryMesh} from '../src/world3d-boundaries.mjs';
import {generateMapDraft} from '../editor/map-draft.mjs';
import {applyMapDraftEdit} from '../editor/map-draft-edit.mjs';
import {furnishEnvironment,styleCrossings,lightingStatus} from '../editor/environment-layout.mjs';
import {mapHistory} from '../editor/document.mjs';

const catalog=JSON.parse(readFileSync(new URL('../editable/terrain/doodads.json',import.meta.url)));
const plan={mapId:'yard',seed:921,grid:{origin:[0,0],width:44,height:32,cellMeters:1},
  terrain:{preset:'plain',range:.2},ecology:{density:.12},
  regions:['민가','취락','방어 산문','서낭 제단','나루','창고'].map((purpose,i)=>({
    id:'place-'+i,purpose,shape:{circle:{center:[7+i%3*14,i>2?24:8],radius:6}}
  }))};

test('asset-free MapPlan selects from local use, retains manual changes and empty slots on scatter refresh',()=>{
  const {map,packet,receipt}=generateMapDraft(plan,catalog);
  assert.ok(receipt.ok,JSON.stringify(receipt.diagnostics));
  const props=packet.placements.filter(p=>p.id.startsWith('yard-'));
  const find=i=>props.find(p=>p.id==='yard-place-'+i)?.asset;
  assert.equal(find(0),'firewood-stack');
  assert.notEqual(find(1),find(0));
  assert.match(find(2),/^jangseung-/);
  assert.ok(['stone_lantern','seonang-cairn','ritual_rope','jangseung-quiet'].includes(find(3)));
  assert.ok(['cargo_basket','cargo_crate','cargo_sack'].includes(find(4)));
  assert.ok(packet.cte.fences.some(f=>f.style==='stockade'));
  assert.deepEqual(new Set(packet.cte.fences.map(f=>f.style)),new Set(Object.keys(FENCES)));
  const base=loadCteMap(serializeCteMap(map));
  const manual=base.entities.find(p=>p.id===props[0].id);
  manual.rotation=1.57;
  base.entities=base.entities.filter(p=>p.id!==props[1].id);
  base.fences.shift();base.fences[0].gaps=[[.45,1.8]];
  const again=generateMapDraft(plan,catalog,{base,layers:['scatter']});
  assert.ok(again.receipt.ok,JSON.stringify(again.receipt.diagnostics));
  furnishEnvironment(again.map,catalog);
  assert.deepEqual(again.map.fences,base.fences);
  assert.deepEqual(again.map.entities.find(p=>p.id===manual.id),manual);
  assert.ok(!again.map.entities.some(p=>p.id===props[1].id));
  const wild=generateMapDraft({...plan,regions:[]},catalog).map;
  assert.ok(!wild.fences&&!wild.entities.some(p=>p.id.startsWith('yard-')));
});

test('same HPX solids block crossing and swept shots, leave gates and overflight open, adapt to slope',()=>{
  for(const style of Object.keys(FENCES)){
    const map=createMap({width:18,height:14,cellMeters:1});
    map.terrain.heights=map.terrain.heights.map((_,i)=>i%19*.15);
    const row={id:'edge',style,points:[[3,7],[14,7]],gaps:[[4,6]]};
    const result=applyMapDraftEdit(map,{operation:'fence',row},catalog);
    const p=result.packet,c=buildWorldCollision(p),m=createCteMovement(p,c);
    const walk=x=>m.walk(m.surfaceAt(x,5),m.surfaceAt(x,9),.24).complete;
    const shot=(x,z)=>c.sweep({x,y:5,z},{x,y:9,z},.035);
    assert.equal(walk(4),false,style);
    assert.match(shot(4,1).id,/edge\/span\//);
    assert.equal(walk(8),true);assert.ok(!shot(8,1.65));
    assert.ok(!shot(4,3.2));
    for(const span of p.cte.fences[0].segments)for(const [x,y,z,base] of [span.a,span.b]){
      assert.ok(Math.abs(m.surfaceAt(x,y).z-z)<1e-6);
      assert.ok(base<z&&z-base<.2);
    }
    const h=mapHistory(),next=result.map;
    assert.equal(map.fences,undefined);
    h.commit(map,next,'fence');h.undo(next);assert.deepEqual(next,map);
    h.redo(next);assert.deepEqual(next.fences,[row]);
    const revised=applyMapDraftEdit(loadCteMap(serializeCteMap(next)),{operation:'fence',row:{...row,points:[[3,7],[8,8],[14,7]],curve:true}},catalog);
    assert.equal(revised.map.fences.length,1);
    const mesh=boundaryMesh(revised.packet.cte);
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
    mesh.material.dispose();mesh.geometry.dispose();
    assert.throws(()=>applyMapDraftEdit(map,{operation:'fence',row:{...row,gaps:[[6,3]]}}),/빈 구간/);
  }
});

test('unnamed crossings diversify while explicit styles survive, deck endpoints and through passage stay open',()=>{
  const map=createMap({width:28,height:34,cellMeters:1});
  for(let y=0;y<=34;y++)for(let x=5;x<23;x++)map.terrain.heights[y*29+x]=-3;
  map.structures=[6,16,26].map((y,i)=>({id:'span-'+i,kind:'bridge',start:[4,y],end:[23,y],width:2.8,deckLift:.025}));
  const {cells,halves,seed}=previewCteFlood(map,{x:12.25,y:15.25},-.9);
  map.water=[{id:'river',level:-.9,flow:[0,0],cells,halves,seed}];
  styleCrossings(map);
  assert.deepEqual(new Set(map.structures.map(r=>r.style)),new Set(Object.keys(BRIDGES)));
  const original=structuredClone(map.structures);
  styleCrossings(map,{seed:8});
  assert.deepEqual(map.structures,original);
  const p=buildCtePacket(map),c=buildWorldCollision(p),m=createCteMovement(p,c);
  for(const link of p.cte.links){
    const y=link.start[1],a=m.surfaceAt(3.6,y),b=m.surfaceAt(23.4,y);
    assert.ok(m.walk(a,b,.24).complete&&m.walk(b,a,.24).complete,link.style);
    assert.equal(c.support(10,y).surfaceId,link.id);
    assert.ok(!c.solidAt({x:10,y,z:-1}));
    if(link.style==='granite')assert.match(c.sweep({x:10,y,z:.63},{x:10,y:y+3,z:.63},.03).id,/rail/);
  }
});

test('Worldcraft respects a keep area, an existing full yard and declared roads with object points',()=>{
  const worldcraft={version:1,pads:[{id:'plot',purpose:'민가',center:[7,7],radius:4},
    {id:'yard',purpose:'생활 창고',center:[24,16],radius:4}],
    keep:[{id:'protected',shape:{circle:{center:[7,7],radius:6}}}]};
  const {map,receipt}=generateMapDraft({...plan,regions:[],worldcraft,ecology:false},catalog);
  assert.ok(receipt.ok);
  assert.deepEqual(receipt.environment.props,['yard-yard']);
  assert.equal(map.fences,undefined);
  assert.deepEqual(applyMapDraftEdit(map,{operation:'environment'},catalog).map,map);
  const sites=[{id:'market',use:'home',x:24,y:16,virtual:true}];
  map.entities.push({id:'present',kind:'doodad',asset:'firewood-stack',x:26,y:16,rotation:0,surfaceId:'ground'});
  const result=furnishEnvironment(map,catalog,{sites});
  assert.deepEqual(result.props,[]);
  assert.deepEqual(result.fences,[]);
  const paths=[{points:[{x:1,y:25},{x:42,y:25}],width:10}];
  const road=furnishEnvironment(map,catalog,{sites:[{...sites[0],id:'road',x:10,y:25}],paths});
  assert.deepEqual(road.props,[]);
  assert.deepEqual(road.fences,[]);
});

test('blocked and satisfied yards are distinct, a successful neighbour and legacy deletion survive retry',()=>{
  const m=createMap({width:48,height:32,cellMeters:1});
  m.entities=['a','b','c'].map((id,i)=>({id,x:8+i*15,y:16,asset:'hut',kind:'doodad',rotation:0,surfaceId:'ground'}));
  m.authoring={...m.authoring,environmentSites:['c']};
  const r=furnishEnvironment(m,catalog,{reserved:x=>x<15});
  assert.deepEqual(r.failed,[{id:'a',reason:'space'}]);
  assert.deepEqual(m.authoring.environmentSites,['c','b']);
  m.entities=m.entities.filter(e=>!r.props.includes(e.id));m.fences=[];
  const next=loadCteMap(serializeCteMap(m));
  assert.deepEqual(furnishEnvironment(next,catalog).props,['yard-a']);
  assert.deepEqual(furnishEnvironment(next,catalog).props,[]);
  const blocked=generateMapDraft({...plan,regions:[plan.regions[0]],protectedAreas:[{id:'all',shape:plan.regions[0].shape,noScatter:true}]},catalog);
  assert.equal(blocked.receipt.environment.failed.length,1);
  assert.ok(!blocked.map.authoring.environmentSites.length);
  assert.equal(furnishEnvironment(blocked.map,catalog).props.length,1);
});

test('distant unstyled spans get one walkable alternative, manual twins remain unchanged',()=>{
  const map=createMap({width:32,height:90,cellMeters:1});
  for(let y=0;y<=90;y++)for(let x=5;x<23;x++)map.terrain.heights[y*33+x]=-3;
  map.structures=[6,80].map(y=>({id:'cross-'+y,kind:'bridge',start:[4,y],end:[23,y],width:3.3,deckLift:.025}));
  const r=furnishEnvironment(map,catalog,{bridges:true});
  assert.match(r.bridgeDecision,/양방향/);
  assert.equal(new Set(r.bridges.map(b=>b.style)).size,2);
  for(const row of map.structures){row.style='granite';delete row.strength;}
  assert.match(styleCrossings(map),/명시/);
  assert.ok(map.structures.every(row=>row.style==='granite'));
});

test('a populated Worldcraft yard is independent of scatter density',()=>{
  const seed={...plan,worldcraft:{version:1},regions:[plan.regions[0],plan.regions[1]]};
  const make=ecology=>generateMapDraft({...seed,ecology},catalog).map;
  const empty=make(false),dense=make({density:1});
  assert.ok(empty.fences?.length);
  assert.deepEqual(dense.fences,empty.fences);
  assert.deepEqual(dense.entities.filter(e=>!e.generatedBy),empty.entities);
  assert.ok(dense.entities.length>empty.entities.length);
});

test('a night draft lights occupied hubs without asset hints and preserves deleted fixtures',()=>{
 const night={...plan,look:'night'};
 const {map,receipt}=generateMapDraft(night,catalog);
 assert.ok(receipt.ok,JSON.stringify(receipt.diagnostics));
 const light=map.entities.filter(e=>e.id.startsWith('light-'));
 assert.ok(light.some(l=>l.asset==='pine-torch')&&light.some(l=>l.asset==='stone_lantern'),JSON.stringify(light));
 const id=light[0].id;
 map.entities=map.entities.filter(e=>e.id!==id);
 const base=loadCteMap(serializeCteMap(map));
 furnishEnvironment(base,catalog,{plan:night});
 const again=generateMapDraft(night,catalog,{base,layers:['scatter']});
 assert.equal(again.map.entities.filter(e=>e.id.startsWith('light-')).length,light.length-1);
 assert.ok(!again.map.entities.some(e=>e.id===id));
});

test('night falls on an already furnished yard without touching its goods or an explicit vacancy',()=>{
  const map=createMap({width:31,height:18,cellMeters:1});
  map.entities.push({id:'home',kind:'doodad',asset:'hut',x:8,y:8,surfaceId:'ground'},
    {id:'empty',kind:'doodad',asset:'hut',x:22,y:8,surfaceId:'ground'});
  map.authoring={environmentSites:['empty'],environmentResults:{empty:'empty'}};
  furnishEnvironment(map,catalog);
  const before=structuredClone(map.entities);
  const fail=furnishEnvironment(map,catalog,{night:true,reserved:()=>true});
  assert.ok(fail.failed.some(r=>r.id==='light-home'));
  assert.deepEqual(map.entities,before);
  const pass=furnishEnvironment(map,catalog,{night:true});
  assert.deepEqual(pass.lights,['light-home']);
  assert.equal(map.entities.at(-1).mount.parent,'home');
  const p=buildCtePacket(map,catalog);
  assert.ok(p.placements.find(r=>r.id==='light-home').mountPoint);
  map.entities.pop();furnishEnvironment(map,catalog,{night:true});
  assert.deepEqual(map.entities,before);
});

test('borrowed light is rechecked after movement and a deleted light is never respawned',()=>{
  const map=createMap({width:52,height:21,cellMeters:1});
  const row=(id,asset,x)=>({kind:'doodad',id,asset,x,y:10,surfaceId:'ground'});
  map.entities.push({...row('home','hut',10),scale:.2},row('shared','pine-torch',11));
  const run=(target,options)=>furnishEnvironment(target,catalog,{night:true,...options});
  run(map);
  assert.equal(map.authoring.environmentResults['light-home'],'satisfied');
  const base=loadCteMap(serializeCteMap(map)),prior=structuredClone(base);
  base.entities.find(e=>e.id==='shared').x=40;
  const state=lightingStatus(base)[0].state,report=run(base);
  assert.deepEqual(report.lights,['light-home'],JSON.stringify({state,report}));
  assert.equal(state,'pending');
  assert.equal(base.entities.find(e=>e.id==='shared').x,40);
  assert.deepEqual(base.fences,prior.fences);
  assert.deepEqual(base.entities.filter(e=>e.id.startsWith('yard-')),prior.entities.filter(e=>e.id.startsWith('yard-')));
  const repeated=structuredClone(base);
  run(base);assert.deepEqual(base,repeated);
  base.entities.pop();run(base);
  assert.equal(lightingStatus(base)[0].state,'empty');
  const deleted=structuredClone(prior);
  deleted.entities=deleted.entities.filter(r=>r.id!=='shared');
  assert.equal(run(deleted).lights.length,0);
  assert.equal(lightingStatus(deleted)[0].state,'review:deleted');
  delete deleted.authoring.environmentLightSources;
  assert.equal(run(deleted).lights.length,0);
  assert.equal(lightingStatus(deleted)[0].state,'review:legacy');
  prior.entities.find(e=>e.id==='shared').x=40;
  assert.ok(run(prior,{reserved:()=>true}).failed.some(r=>r.id==='light-home'));
  assert.deepEqual(run(prior).lights,['light-home']);
});

test('moving one lamp away from two sites preserves its owner and relights only the borrower',()=>{
  const map=createMap({width:54,height:22,cellMeters:1});
  for(const [id,asset,x] of [['west','hut',10],['east','hut',20],['light-west','pine-torch',15]])
    map.entities.push({id,asset,x,y:11,surfaceId:'ground',kind:'doodad'});
  map.authoring={environmentSites:['west','east'],environmentResults:{west:'placed',east:'placed','light-west':'placed'}};
  const run=()=>furnishEnvironment(map,catalog,{night:true});
  run();
  assert.equal(map.authoring.environmentLightSources.east,'light-west');
  map.entities.at(-1).x=41;
  const report=run();
  assert.deepEqual(report.review,[{id:'light-west',reason:'moved'}]);
  assert.deepEqual(report.lights,['light-east']);
  assert.equal(map.entities.find(r=>r.id==='light-west').x,41);
  const after=structuredClone(map);run();assert.deepEqual(map,after);
});

test('a view over the ferry is not a second landing unless the author specifies its use',()=>{
  const map=createMap({width:24,height:24,cellMeters:1,material:'path'});
  const hill={id:'overwatch-ferry',name:'나루 쪽 높은 전망',xy:[12,12]};
  const plan={anchors:[hill]};
  assert.deepEqual(lightingStatus(map,plan),[]);
  hill.use='landing';
  assert.deepEqual(lightingStatus(map,plan),[{id:hill.id,state:'pending'}]);
});
