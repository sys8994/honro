export const CTE_CAMPAIGN='cte-act1';
export const cteCampaignStages=Array.from({length:10},(_,index)=>index+1);

export function cteCampaignPacketPath(stage){
  return `data/cte-act1-${String(stage).padStart(2,'0')}-world3d.json.gz`;
}

export function matchesCteCampaignSave(battle,chapter){
  const campaign=chapter?.packet?.campaign;
  return battle?.tvCteCampaign===CTE_CAMPAIGN&&!!chapter?.map.meta.cteCampaign&&
    battle.honroStage===campaign?.stage&&battle.tvCteMapId===chapter.packet.cte.mapId&&
    battle.tvElevationRevision===chapter.elevationRevision&&
    typeof campaign.bindingRevision==='string'&&battle.tvCteBindingRevision===campaign.bindingRevision;
}
