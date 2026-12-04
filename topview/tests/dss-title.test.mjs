import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
import {cteCampaignPacketPath} from '../src/cte/campaign-pilot.mjs';
import {dssPacketPath,selectTitleScene} from '../src/dss-scenes.mjs';

const json=path=>readFile(new URL(path,import.meta.url),'utf8').then(JSON.parse);
const packet=path=>readFile(new URL('../'+path,import.meta.url)).then(bytes=>JSON.parse(gunzipSync(bytes)));

test('the title takes the official 03 surface and water without a battle payload',async()=>{
  const card=selectTitleScene({stage:1,act:1});
  assert.equal(selectTitleScene({stage:14,act:2}),card);
  const [title,official,source]=await Promise.all([packet(dssPacketPath(card)),
    packet(cteCampaignPacketPath(3)),json('../editable/cte/act1-03/final.hmap.json')]);
  const location=source.locations.find(row=>row.id===card.locationId);
  assert.deepEqual(title.location.rect,location.rect);
  assert.equal(title.location.id,location.id);
  assert(location.rect.x+location.rect.width<=source.playBounds[0]);
  assert.notDeepEqual(card.cameras.landscape,card.cameras.portrait);
  for(const key of ['cte','elevationRevision','surfaces','surfaceFields','surfaceEffects']){
    assert.deepEqual(title[key],official[key],key);
  }
  for(const key of ['collision','actors','editorActors','spatial'])assert.equal(title[key],undefined,key);
  assert.deepEqual(title.campaign,{stage:3});
  assert(title.placements.every(row=>row.kind==='doodad'));
});

test('title reads progress without changing the profile',async()=>{
  const context=vm.createContext({HonroRestJourney:{canSuspend:()=>true,currentId:()=>3,actOf:()=>1}});
  vm.runInContext(await readFile(new URL('../../shared/runtime/title-markup.js',import.meta.url),'utf8'),context);
  const {render,progress}=context.HonroTitleMarkup;
  const fresh=Object.freeze({cleared:Object.freeze({})});
  const initial=progress(fresh);
  assert.equal(initial.recorded,false);
  assert.match(render({dss:true,progress:initial}),/새 여정<\/button><button type="button" disabled[^>]*>이어하기<\/button><button[^>]*>설정<\/button>/);
  const profile=Object.freeze({honroBattle:Object.freeze({honroStage:3}),cleared:Object.freeze({1:true,2:true})});
  assert.equal(progress(profile).choose,true);
  assert.equal(progress(profile,{stage:10}).resume,'continue');
  const restart=Object.freeze({...profile,honroMapRestart:3});
  assert.equal(progress(restart).choose,false);
  assert.equal(progress(restart).resume,'continue');
});
