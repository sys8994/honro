import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';

const text=path=>readFile(new URL(path,import.meta.url),'utf8');

test('every chapter packet carries the revision the runtime expects',async()=>{
  const {campaignRevisions}=JSON.parse(await text('../generated/native.json'));
  assert.equal(Object.keys(campaignRevisions).length,10);
  for(const [stage,rev] of Object.entries(campaignRevisions)){
    const packet=JSON.parse(gunzipSync(await readFile(new URL(`../data/cte-act1-${stage.padStart(2,'0')}-world3d.json.gz`,import.meta.url))));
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
