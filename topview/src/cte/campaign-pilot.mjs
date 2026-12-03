export const CTE_CAMPAIGN='cte-act1';
export const cteCampaignStages=Array.from({length:10},(_,index)=>index+1);
export const CTE_PILOT='cte2-pilot';
export const ctePilotStages=[1,2];

export function ctePilotPacketPath(stage){
  return `data/cte2-act1-0${stage}-world3d.json.gz`;
}

export function cteCampaignPacketPath(stage){
  return `data/cte-act1-${String(stage).padStart(2,'0')}-world3d.json.gz`;
}

export function matchesCteCampaignSave(battle,chapter){
  const campaign=chapter?.packet?.campaign;
  return [CTE_PILOT,CTE_CAMPAIGN].includes(battle?.tvCteCampaign)&&!!chapter?.map.meta.cteCampaign&&
    battle.honroStage===campaign?.stage&&battle.tvCteMapId===chapter.packet.cte.mapId&&
    battle.tvElevationRevision===chapter.elevationRevision&&
    typeof campaign.bindingRevision==='string'&&battle.tvCteBindingRevision===campaign.bindingRevision;
}

export const matchesCtePilotSave=matchesCteCampaignSave;
