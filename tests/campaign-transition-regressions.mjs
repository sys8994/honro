// Production App navigation/save paths with DOM, Canvas and storage doubles.
// Terminal battle states below are explicit fixtures, not normal-play victories.
import assert from 'node:assert/strict';
import {beforeApprovedTopology} from './approved-topology-history-helpers.mjs';
import {historicalCampaign} from './historical-campaign-inputs.mjs';
import {appHarness,plain,report,KEY} from './app-regression-helpers.mjs';
const h=await appHarness(),{g,load,reload,profileThrough,click,finish}=h,checks=[];
let app;
async function check(name,fn){await fn();checks.push(name);console.log('PASS',name);}
function suspended(id){
 app=load(profileThrough(id-1));app.launch(id);finish(app);
 const b=app.engine.b;b.round=7;b.items.heal=0;b.units[0].hp-=17;b.units[0].focus-=9;
 const live=plain(b);
 // This fixture starts from a suspended record. A rest click with a live battle
 // now requests destructive approval; it has not serialized that live state.
 // Use the actual App save handoff before displaying the preserved rest record.
 app.stopBattle();app.showRest();finish(app);
 assert.equal(app.screen,'rest');assert.equal(app.engine,null);
 const saved=plain(app.profile.honroBattle);
 assert.equal(saved.round,7);assert.equal(saved.items.heal,0);
 assert.equal(saved.units[0].hp,live.units[0].hp);assert.equal(saved.units[0].focus,live.units[0].focus);
 // Autosave may compact repeated immutable art into its self-contained table;
 // memory/portable exports contain the restored art. Check both exact forms.
 const persisted=JSON.parse(h.storage.get(KEY)).honroBattle;
 assert.deepEqual(persisted,plain(g.HonroProfileStore.compactBattleArt(saved)),'The suspended fixture must reflect the actual serialized App record');
 const restored=plain(persisted);assert(g.HonroProfileStore.restoreBattleArt(restored));
 assert.deepEqual(restored,saved,'The serialized suspended record must restore every field exactly');
 return {battle:saved,persisted};
}
for(const id of [3,6,7]){
 await check(`stage ${id}: repeated practice retry and return preserve the suspended campaign`,async()=>{
  const {battle:before,persisted}=suspended(id),heroes=plain(app.profile.heroes),cleared=plain(app.profile.cleared);
  click('training');assert(app.training);click('close');
  const firstSession=app.engine.b.session;
  assert.deepEqual(JSON.parse(h.storage.get(KEY)).honroBattle,persisted,'Practice entry keeps the persisted campaign');
  for(let i=0;i<3;i++){
   click('pause');click('retry');assert(app.training);assert.equal(app.stage.id,1);
   assert.notEqual(app.profile.honroBattle,null,'Practice retry deleted the suspended campaign');
   assert.deepEqual(plain(app.profile.honroBattle),before,'Practice retry must not delete the suspended campaign');
   assert.deepEqual(plain(app.profile.heroes),heroes);assert.deepEqual(plain(app.profile.cleared),cleared);
  }
  assert.notEqual(app.engine.b.session,firstSession,'Practice itself still restarts');
  app.export();assert.deepEqual((await h.exported()).honroBattle,before);
  assert.deepEqual(JSON.parse(h.storage.get(KEY)).honroBattle,persisted,'Practice retry also leaves localStorage intact');
  // Returning to rest writes the live profile. Before the fix this persisted
  // the null snapshot, whereas an immediate page reload alone could recover it.
  click('rest');finish(app);
  assert.deepEqual(JSON.parse(h.storage.get(KEY)).honroBattle,persisted,'Returning to rest must not persist a deleted snapshot');
  app=reload();click('continue');
  assert(!app.training);assert.equal(app.stage.id,id);assert.deepEqual(plain(app.engine.b.units),before.units);
  assert.equal(app.engine.b.round,7);assert.equal(app.engine.b.items.heal,0);
 });
 await check(`stage ${id}: practice retry then immediate reload and import keep the campaign`,async()=>{
  const {battle:before}=suspended(id);click('training');click('close');click('retry');
  app.export();const exported=await h.exported();assert.deepEqual(exported.honroBattle,before);
  app=reload();assert.deepEqual(plain(app.profile.honroBattle),before);
  await h.import(exported);click('continue');finish(app);
  assert.equal(app.stage.id,id);assert.deepEqual(plain(app.engine.b.units),before.units);
  assert.deepEqual(plain(app.engine.b.terrain),before.terrain);assert.deepEqual(plain(app.engine.b.honroMarkers),before.honroMarkers);
 });
 await check(`stage ${id}: actual campaign retry still replaces only the current battle`,()=>{
  const {battle:before}=suspended(id);click('continue');
  const xp=app.profile.heroes.archer.xp;click('retry');finish(app);
  assert(!app.training);assert.equal(app.stage.id,id);assert.equal(app.engine.b.round,1);
  assert.notEqual(app.engine.b.session,before.session);assert.equal(app.profile.honroBattle.session,app.engine.b.session);
  assert.equal(app.profile.heroes.archer.xp,xp);assert(!app.engine.b.honroJourneyReplay);
  // Retry uses the current authored topology. The historical Stage7 root is
  // deliberately absent there; its old-map migration is checked separately.
  assert.deepEqual(plain(app.engine.b.terrain),before.terrain,'Campaign retry must restore the exact current authored terrain');
 });
}
const currentProject=g.HONRO_PROJECT;
// The hash-pinned historical DATA fixture supplies the old migration input.
// Reversing unrelated current art would conflate today's authoring with that save.
g.HONRO_PROJECT=beforeApprovedTopology(historicalCampaign(),{stages:[7]});
function assertHistoricalBattlePreserved(b,before){
 for(const key of ['terrain','units','honroState','honroMarkers','honroMapAnchors','honroMap','items','heroes','honroGrowth']){
  assert.equal(Object.hasOwn(b,key),Object.hasOwn(before,key),key+' presence preserved');
  if(Object.hasOwn(before,key))assert.deepEqual(plain(b[key]),before[key],key+' preserved exactly');
 }
 assert.equal(b.honroMapOrigin,before.honroMapOrigin);
}
for(const origin of ['campaign','unmarked'])await check(`stage 7: base App import/Continue preserves ${origin} old geometry; Full3D owns restart`,async()=>{
 suspended(7);const saved=plain(app.profile.honroBattle),id=g.HonroStage7Reentry.id;
 assert(saved.terrain.some(t=>t.id===id),'The frozen Stage7 fixture must contain the original authored root');
 saved.terrain=saved.terrain.filter(t=>t.id!==id);if(origin==='unmarked')delete saved.honroMapOrigin;
 const before=plain(saved);app.profile.honroBattle=saved;app.export();await h.import(await h.exported());click('continue');
 // The retired playable map is never reintroduced by base serialization.
 // The owning Full3D install route confirms a current-CTE restart separately;
 // full3d-skill-save.test.mjs checks that boundary with the real Stage7 packet.
 const b=app.engine.b;assertHistoricalBattlePreserved(b,before);
 app.export();await h.import(await h.exported());click('continue');
 assertHistoricalBattlePreserved(app.engine.b,before);
});
g.HONRO_PROJECT=currentProject;
await check('stage 7: removing an authored root from the new topology does not masquerade as the old positive migration',()=>{
 suspended(7);const saved=plain(app.profile.honroBattle);saved.terrain=saved.terrain.filter(t=>t.id!==g.HonroStage7Reentry.id);const before=plain(saved);app.profile.honroBattle=saved;click('continue');
 assert(!app.engine.b.terrain.some(t=>t.id===g.HonroStage7Reentry.id));assert.deepEqual(plain(app.engine.b.terrain),before.terrain);assert.deepEqual(plain(app.engine.b.units),before.units);
});
await check('practice retry without a campaign creates no campaign save',()=>{
 for(const explicitNull of [false,true]){
  const p=profileThrough(0);if(explicitNull)p.honroBattle=null;
  app=load(p);click('training');click('close');click('retry');click('rest');finish(app);
  const stored=JSON.parse(h.storage.get(KEY));
  for(const profile of [app.profile,stored]){
   assert.equal(Object.hasOwn(profile,'honroBattle'),explicitNull,'Practice preserves the original absent/null save representation');
   assert.equal(profile.honroBattle,explicitNull?null:undefined);
  }
  assert.equal(g.HonroJourneyContent.next(app.profile).stageId,1);
 }
});
await check('18 → 19 resumes an interrupted outcome and a repeated result click cannot replace stage 19',async()=>{
 app=load(profileThrough(17));app.launch(18);finish(app);app.engine.b.phase='won';app.outcome();
 assert.equal(app.dialogue.after,'outcome');g.HonroStory.next(app);
 const index=app.dialogue.index;app.export();await h.import(await h.exported());click('continue');
 assert.equal(app.dialogue.after,'outcome');assert.equal(app.dialogue.index,index);finish(app);
 assert.equal(app.profile.honroJourney.pendingDirect,19);assert(app.profile.cleared[18]);
 const xp=app.profile.heroes.archer.xp;click('result-continue');assert.equal(app.stage.id,19);
 assert.equal(app.screen,'battle');assert(!app.engine.b.honroJourneyReplay);finish(app);
 const session=app.engine.b.session;click('result-continue');assert.equal(app.engine.b.session,session);
 assert.equal(app.profile.heroes.archer.xp,xp);assert.equal(app.profile.honroJourney.pendingDirect,undefined);
});
await check('18 → 19 closes into stage 19 and Continue restores the exact handoff after reload',()=>{
 app=load(profileThrough(17));app.launch(18);finish(app);app.engine.b.phase='won';app.outcome();finish(app);
 assert.equal(app.profile.honroJourney.pendingDirect,19);
 // Closing the result now commits its direct handoff. Complete the real entry
 // dialogue before requesting title; rest is a distinct hub-return action.
 click('close');assert.equal(app.stage.id,19);assert.equal(app.screen,'battle');finish(app);
 click('title');assert.equal(app.screen,'title');const saved=plain(app.profile.honroBattle);
 app=reload();assert.deepEqual(plain(app.profile.honroBattle),saved);click('continue');
 assert.equal(app.stage.id,19);assert.equal(app.screen,'battle');
 assert.deepEqual(plain(app.engine.b),saved);assert.equal(app.profile.honroJourney.pendingDirect,undefined);
});
await report('campaign-transition-regressions',checks);
console.log('PASS',checks.length,'production App transition cases; no browser or normal-combat claim');
