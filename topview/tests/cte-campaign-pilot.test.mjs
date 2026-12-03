import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CTE_PILOT,matchesCtePilotSave} from '../src/cte/campaign-pilot.mjs';

test('a saved pilot battle requires the same chapter, surface and campaign binding',()=>{
  const battle={honroStage:2,tvCteCampaign:CTE_PILOT,tvCteMapId:'pilot-river',
    tvElevationRevision:'cte1-example',tvCteBindingRevision:'cte2-example'};
  const chapter={elevationRevision:battle.tvElevationRevision,map:{meta:{cteCampaign:true}},
    packet:{cte:{mapId:battle.tvCteMapId},campaign:{stage:2,bindingRevision:battle.tvCteBindingRevision}}};
  assert.equal(matchesCtePilotSave(battle,chapter),true);
  assert.equal(matchesCtePilotSave({...battle,honroStage:1},chapter),false);
  assert.equal(matchesCtePilotSave({...battle,tvElevationRevision:'older-surface'},chapter),false);
  assert.equal(matchesCtePilotSave({...battle,tvCteBindingRevision:'older-actors-and-events'},chapter),false);
  assert.equal(matchesCtePilotSave({honroStage:2,tvMap3:1,tvElevationRevision:battle.tvElevationRevision},chapter),false);
  assert.equal(matchesCtePilotSave(battle,{...chapter,map:{meta:{map3:true}}}),false);
});
