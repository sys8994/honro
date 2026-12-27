import assert from 'node:assert/strict';
import {test} from 'node:test';
import {campaign,authored,registerCampaign,ACT2_PUBLISHED,ACT3_PUBLISHED,ACT4_PUBLISHED,matchesCteCampaignPacket,matchesCteCampaignSave} from '../src/cte/campaign-pilot.mjs';

test('title preparation and battle restore agree on the published campaign surface and binding',()=>{
  const battle={honroStage:2,tvCteCampaign:campaign.entry(2).campaign,tvCteMapId:'campaign-river',
    tvElevationRevision:'cte1-example',tvCteBindingRevision:'cte-act1-example'};
  const packet={elevationRevision:battle.tvElevationRevision,cte:{mapId:battle.tvCteMapId},
    campaign:{stage:2,bindingRevision:battle.tvCteBindingRevision}};
  const chapter={elevationRevision:packet.elevationRevision,map:{meta:{cteCampaign:true}},packet};
  const candidates=[battle,{...battle,honroStage:1},{...battle,tvCteMapId:'previous-map'},
    {...battle,tvElevationRevision:'older-surface'},{...battle,tvCteBindingRevision:'older-events'},
    {honroStage:2,tvMap3:1,tvElevationRevision:battle.tvElevationRevision}];
  for(const [index,saved] of candidates.entries()){
    assert.equal(matchesCteCampaignPacket(saved,packet),index===0);
    assert.equal(matchesCteCampaignSave(saved,chapter),index===0);
  }
  assert.equal(matchesCteCampaignPacket(battle),false);
  assert.equal(matchesCteCampaignSave(battle,{...chapter,map:{meta:{map3:true}}}),false);
});

test('catalog, packet and save use global stage IDs even with another chapter 01',()=>{
  const stage1={stage:1,act:1,chapter:1},stage11={stage:11,act:2,chapter:1};
  const trial=registerCampaign([stage1,stage11]);
  const catalog=(...ids)=>ids.map(stageId=>({metadata:{stageId}}));
  const published=10+ACT2_PUBLISHED+ACT3_PUBLISHED+ACT4_PUBLISHED,all=Array.from({length:40},(_,i)=>i+1);
  assert(ACT2_PUBLISHED>=0&&ACT2_PUBLISHED<=10);
  assert.deepEqual(campaign.stages,all.slice(0,published));
  assert.deepEqual(authored.stages,all);
  assert.equal(campaign.has(published+1),false);
  assert.equal(campaign.next(published),undefined);
  assert.throws(()=>campaign.entry(published+1),/등록/);
  assert.deepEqual(authored.entry(20),{stage:20,act:2,chapter:10,folder:'act2-10',campaign:'cte-act2',
    packet:'data/cte-act2-10-world3d.json.gz'});
  assert.equal(trial.next(1),11);
  assert.equal(trial.next(11),undefined);
  assert.deepEqual(trial.catalogIndices(catalog(11,2,1)),[2,0]);
  assert.throws(()=>trial.catalogIndices(catalog(11)),/누락/);
  assert.throws(()=>trial.catalogIndices(catalog(1,11,1)),/중복/);
  assert.throws(()=>registerCampaign([stage1,{...stage11,stage:1}]),/중복/);
  assert.throws(()=>registerCampaign([stage1,{...stage11,act:1}]),/중복/);
  assert.equal(trial.entry(1).packet,'data/cte-act1-01-world3d.json.gz');
  assert.equal(trial.entry(11).packet,'data/cte-act2-01-world3d.json.gz');
  const rev={mapId:'same',elevationRevision:'terrain',bindingRevision:'placement'};
  const first={honroStage:1,tvCteCampaign:'cte-act1',tvCteMapId:rev.mapId,
    tvElevationRevision:rev.elevationRevision,tvCteBindingRevision:rev.bindingRevision};
  const later={...first,honroStage:11,tvCteCampaign:'cte-act2'};
  assert(trial.matchesRevision(first,1,rev));
  assert(trial.matchesRevision(later,11,rev));
  assert(!trial.matchesRevision(later,1,rev));
  assert(!trial.matchesRevision({...first,honroStage:11},11,rev));
  assert.equal(campaign.matchesRevision(later,11,rev),ACT2_PUBLISHED>0);
});
