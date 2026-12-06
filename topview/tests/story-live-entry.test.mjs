// Production story/cursor and engine, with the existing DOM/storage doubles.
// Browser size, actual type readability and normal-play evidence are separate.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {appHarness} from '../../tests/app-regression-helpers.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {center} from '../src/terrain.mjs';

const ready=appHarness().then(async h=>{
  vm.runInContext(await readFile('shared/runtime/story-barks.js','utf8'),h.g);
  h.g.document.getElementById('banter').firstElementChild={addEventListener(){}};
  return h;
});
const packet=JSON.parse(gunzipSync(await readFile(new URL('../data/cte-act1-01-world3d.json.gz',import.meta.url))));
const map=cteCampaignMap(packet,packet.campaign.manifest),world=createWorldCombat(map,packet);
const install=await readFile(new URL('../src/install.mjs',import.meta.url),'utf8');
const groundSiteSource=install.slice(install.indexOf('product.atGroundSite='),install.indexOf('product.map3SpawnActions='));
assert(groundSiteSource.includes('product.atExit='));
function drainLive(h,app){let now=performance.now();for(let i=0;i<100;i++)h.g.HonroStoryBarks.tick(app,now+=250);}
async function fresh(id=1){
  const h=await ready;delete h.g.HonroTopview;
  const app=h.load(h.profileThrough(id-1));app.launch(id);h.finish(app);drainLive(h,app);
  return {h,g:h.g,app,b:app.engine.b};
}
function canonicalCte(g,app){
  const product={world3d:true,spatial:world};
  new Function('G','product','center',groundSiteSource)(g,product,center);
  g.HonroTopview=product;
  Object.assign(app.engine.b,{honroTopview:1,tvCteCampaign:'cte-act1',honroCanonical:true});
  const site=id=>{const p=map.anchors[id];return{x:p.x*map.cell,y:p.y*map.cell,z:p.z,surfaceId:p.surfaceId};};
  const b=app.engine.b,start=site('start'),exit=site('exit'),u=app.engine.active;
  Object.assign(u,{x:start.x,y:start.y+u.h*.5,vx:0,vy:0});
  Object.assign(b.honroMarkers.find(m=>m.type==='exit'),exit);
  b.honroMapAnchors.exit={...exit};
  return {start,exit,u};
}

test('an explicitly live first-act entry keeps inputs and the engine running and persists its own cursor',async()=>{
  const h=await ready,g=h.g;delete g.HonroTopview;
  const app=h.load(h.profileThrough(0));app.launch(1);h.finish(app);
  const node=h.nodes.get('banter');
  node.firstElementChild={addEventListener(){}};
  let now=performance.now();
  for(let i=0;i<100;i++)g.HonroStoryBarks.tick(app,now+=250);
  const lines=[['설오','나루로 가는 길을 열어야겠어.',{delivery:'bark',rowId:'fixture.act1.entry',storyId:'fixture-entry'}]];
  assert(g.HonroStory.start(app,lines,{after:'entry',journeyInterludeId:'fixture-interlude'}));
  assert.equal(app.dialogue,null);
  app.turnNotice=null;
  assert(app.canInput());
  const age=app.engine.b.turnAge;
  app.engine.tick(g.HONRO_CORE.STEP);
  assert(app.engine.b.turnAge>age);
  const queue=app.engine.b.honroState.reviewedBarks.queue;
  assert.equal(queue.length,1);
  assert.equal(queue[0].lines[0][2].rowId,'fixture.act1.entry');
  assert(node.innerHTML.includes('story-bark-card'));
  g.HonroStoryBarks.tick(app,now+=250);
  const elapsed=queue[0].elapsed;
  app.modal.classList.add('open');
  g.HonroStoryBarks.tick(app,now+=250);
  assert.equal(queue[0].elapsed,elapsed);
  app.modal.classList.remove('open');
  const saved=structuredClone(app.engine.b.honroState.reviewedBarks);
  assert.equal(saved.queue[0].session,app.engine.b.session);
  for(let i=0;i<30;i++)g.HonroStoryBarks.tick(app,now+=250);
  assert.equal(queue.length,0);
  assert.equal(app.profile.seen['fixture-interlude'],true);
  assert.equal(app.dialogue,null);
  assert(app.canInput());
});

test('canonical CTE01 composes one live destination line and enters play without an exit reader or camera',async()=>{
  const {h,g,app,b}=await fresh(),{exit,u}=canonicalCte(g,app);
  const before=JSON.stringify({markers:b.honroMarkers,anchors:b.honroMapAnchors});
  const state=g.HonroObjectives.state(b,app.stage),help=g.HonroObjectives.help(app);
  assert.equal(state.complete,false);assert(g.HonroObjectives.focus(app,'exit'));
  delete b.honroState.entryScheduled;
  const rows=g.HonroObjectives.entry(app,{interlude:false});
  assert.equal(b.honroState.entryScheduled,true,'Scheduling still runs before the presentation decision');
  assert(Array.isArray(b.honroState.deferredStory));
  assert.equal(rows.length,1,'The authored destination already replaces the duplicate blocking exit guide');
  assert.equal(rows[0][2].rowId,'1.story:ef0399ec3f');assert.equal(rows[0][2].delivery,'bark');
  const scene=JSON.stringify({x:app.scene.x,y:app.scene.y,scale:app.scene.scale});
  const bind=g.HonroStoryFraming.bind;let bound=0;
  g.HonroStoryFraming.bind=function(...args){bound++;return bind.apply(this,args);};
  try{assert(g.HonroStory.start(app,rows,{after:'entry',title:app.stage.name,journeyInterludeId:'fixture-cte01-entry'}));}
  finally{g.HonroStoryFraming.bind=bind;}
  assert.equal(app.dialogue,null);assert.equal(b.honroStory,null);assert.equal(bound,0);
  assert.equal(JSON.stringify({x:app.scene.x,y:app.scene.y,scale:app.scene.scale}),scene);
  const queue=b.honroState.reviewedBarks.queue;assert.equal(queue.length,1);assert.equal(queue[0].lines.length,1);
  assert.equal(queue[0].options.after,'entry');
  await new Promise(resolve=>setTimeout(resolve,280));assert(app.canInput(),'Only the existing first-turn notice may briefly pause control');
  drainLive(h,app);assert.equal(queue.length,0);assert.equal(app.profile.seen['fixture-cte01-entry'],true);
  assert.equal(app.dialogue,null);
  assert.deepEqual(JSON.parse(JSON.stringify(g.HonroObjectives.state(b,app.stage))),JSON.parse(JSON.stringify(state)));
  assert.deepEqual(JSON.parse(JSON.stringify(g.HonroObjectives.help(app))),JSON.parse(JSON.stringify(help)));
  assert.equal(JSON.stringify({markers:b.honroMarkers,anchors:b.honroMapAnchors}),before);
  g.HonroObjectives.refresh(app);assert(app.scene.missionTargets.some(t=>t.kind==='exit'));
  assert(h.nodes.get('objective-text').textContent);assert(help.guide);
  Object.assign(u,{x:exit.x,y:exit.y+u.h*.5});
  assert(g.HonroTopview.atExit(b,u,b.honroMarkers.find(m=>m.type==='exit')),'The unchanged shipped CTE arrival test accepts its real goal support');
  assert.equal(g.HonroObjectives.state(b,app.stage).complete,true);
  app.stage={...app.stage,story:app.stage.story.map(([who,text,meta])=>[who,text,{...meta,rowId:'fixture.renamed-live-entry'}])};
  assert.equal(g.HonroObjectives.entry(app,{interlude:false}).length,1,'Authoring metadata, not a copied row hash, owns this presentation');
});

test('2D, other chapters, practice, custom and entries without the live destination retain their guide',async()=>{
  const {g,app,b}=await fresh();
  const expectGuide=()=>{const rows=g.HonroObjectives.entry(app,{interlude:false});assert(rows.some(row=>row[2]?.kind==='guide'));};
  expectGuide();
  canonicalCte(g,app);b.mode='practice';app.training=true;expectGuide();
  b.mode='campaign';app.training=false;b.honroCustom=true;expectGuide();b.honroCustom=false;
  g.HonroTopview.world3d=false;expectGuide();g.HonroTopview.world3d=true;
  app.stage={...app.stage,story:[]};expectGuide();
  const second=await fresh(2);
  assert(second.g.HonroObjectives.entry(second.app,{interlude:false}).some(row=>row[2]?.kind==='guide'));
});

test('a saved existing exit reader keeps its cursor and camera on Continue',async()=>{
  const {h,g,app,b}=await fresh();canonicalCte(g,app);
  const guide=['안내','고개 끝의 도착 지점으로 이동하세요.',{kind:'guide',focus:'exit',storyId:'guide-1'}];
  assert(g.HonroStory.start(app,[guide],{after:'entry',title:app.stage.name}));
  const cursor=JSON.parse(JSON.stringify(b.honroStory));assert.equal(cursor.lines[0][2].kind,'guide');
  app.stopBattle();const saved=JSON.parse(JSON.stringify(app.profile));
  const continued=h.load(saved);h.click('continue');
  assert(continued.dialogue);assert.equal(continued.dialogue.index,cursor.index);
  assert.equal(continued.dialogue.lines[0][2].kind,'guide');
  assert.equal(continued.dialogue.lines[0][2].focus,'exit');
  assert(continued.dialogue.lines[0][2].camera.targets.some(t=>t.objective==='exit'));
});
