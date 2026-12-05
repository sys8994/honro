import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {appHarness,plain} from './app-regression-helpers.mjs';

const h=await appHarness();
const {g,load,profileThrough,finish}=h;
const catalogue={};
for(let id=1;id<=10;id++){
  const packet=JSON.parse(gunzipSync(await readFile(`topview/data/cte-act1-${String(id).padStart(2,'0')}-world3d.json.gz`)));
  catalogue[id]=packet.campaign.rest ? {locationId:packet.campaign.rest.id} : null;
}
g.HonroTopview={ui3b:true,cteCampaign:true,campaignRests:catalogue,restReady:()=>true};
const R=g.HonroRestJourney;
for(const id of [2,10]){
  for(const debug of [false,true]){
    const p=profileThrough(id-1);
    p.settings.debugMode=debug;
    const app=load(p);
    if(debug)app.prepareDebugCamp();
    app.launch(id);
    finish(app);
    const preserved=plain({cleared:app.profile.cleared,recruited:app.profile.recruited,heroes:app.profile.heroes,loadouts:app.profile.loadouts});
    app.engine.b.phase='lost';
    app.outcome(false);
    R.resultContinue(app);
    const home=id===2?1:9;
    assert.equal(R.restNext(app)?.stageId,home,`failed ${id} must resolve an authored rest, debug=${debug}`);
    assert.equal(R.departureNext(app)?.stageId,id,'retry destination must remain the failed chapter');
    assert.equal(app.profile.honroBattle,null,'terminal failed session is closed');
    assert.deepEqual(plain({cleared:app.profile.cleared,recruited:app.profile.recruited,heroes:app.profile.heroes,loadouts:app.profile.loadouts}),preserved,'returning retains progress and equipment');
    finish(app);
    R.requestLaunch(app,id);
    finish(app);
    assert.equal(app.stage.id,id,'the selected retry launches the failed chapter');
    assert.equal(app.screen,'battle');
    assert(!app.engine.b.honroJourneyReplay,'uncleared retry is not a cleared replay');
  }
}
for(const id of [1,3,9]){
  const app=load(profileThrough(id-1));
  R.showRest(app);
  assert.equal(R.restNext(app)?.stageId,id);
  assert.equal(R.departureNext(app)?.stageId,id);
}
// The compiled catalogue owns availability even when narrative transitions differ.
assert.equal(R.hasRest(2),false);
catalogue[2]={locationId:'authored-test-rest'};
assert.equal(R.hasRest(2),true);
catalogue[2]=null;
console.log('PASS authored rest recovery, failed-chapter retry, normal/debug and progress preservation');
