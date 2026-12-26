import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import {campaign} from '../src/cte/campaign-pilot.mjs';

const text=path=>readFile(new URL(path,import.meta.url),'utf8');

test('every chapter packet carries the revision the runtime expects',async()=>{
  const {campaignRevisions}=JSON.parse(await text('../generated/native.json'));
  assert.deepEqual(Object.keys(campaignRevisions).map(Number),campaign.stages);
  for(const [stage,rev] of Object.entries(campaignRevisions)){
    const packet=JSON.parse(gunzipSync(await readFile(new URL('../'+campaign.entry(+stage).packet,import.meta.url))));
    assert.deepEqual({mapId:packet.cte.mapId,elevationRevision:packet.elevationRevision,bindingRevision:packet.campaign.bindingRevision},rev,`stage ${stage}`);
  }
});

test('lamps use the ordinary turn snapshot and retry flow only',async()=>{
  for(const path of ['main','menu-ui','profile-store']){
    const source=await text('../../shared/runtime/'+path+'.js');
    assert.doesNotMatch(source,/honroLamp|retry-lamp|lampTurn|retryFromLamp/);
    if(path==='main')assert.match(source,/this\.openRound===b\.round\|\|!this\.inputReady/);
  }
});

test('an early visit does not consume the exit and the living stag cannot veto a return',async()=>{
  const exit={type:'exit',x:50,y:50},hero={side:0,x:50,y:50,hp:70},stag={side:1,elite:true,awake:true,hp:304,x:51,y:50};
  const b={tvCteCampaign:true,honroTopview:true,honroStage:1,round:4,units:[hero,stag],honroMarkers:[exit,
    {id:'lamp-foot',type:'rest',collected:true},{id:'lamp-crest',type:'rest',collected:false}],
    honroState:{completedStory:{},flags:{'event:witness':true}}};
  const context={HonroQuestTargets:{records:()=>[]},HonroTopview:{
    questWitnessReceipt:()=>'receipt',atExit:(battle,u,target)=>u.x===target.x&&u.y===target.y,
    passKeepers:()=>[stag],
  }};
  runInNewContext(await text('../../shared/runtime/objectives.js'),context);
  const complete=()=>context.HonroObjectives.progressState(b,{id:1,objective:'arrival'},{ruleOnly:true}).complete;
  assert.equal(complete(),false);
  hero.x=0;
  b.honroState.completedStory.receipt=true;
  assert.equal(complete(),false);
  hero.x=50;
  assert.equal(complete(),true);
  assert.equal(stag.hp,304);
  assert.equal(b.honroMarkers[2].collected,false);
});
