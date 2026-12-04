import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CTE_CAMPAIGN,matchesCteCampaignPacket,matchesCteCampaignSave} from '../src/cte/campaign-pilot.mjs';

test('title preparation and battle restore agree on the published campaign surface and binding',()=>{
  const battle={honroStage:2,tvCteCampaign:CTE_CAMPAIGN,tvCteMapId:'campaign-river',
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
