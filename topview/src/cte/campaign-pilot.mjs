export const CTE_PILOT='cte2-pilot';
export const ctePilotStages=[1,2];

export function ctePilotPacketPath(stage){
  return `data/cte2-act1-0${stage}-world3d.json.gz`;
}

export function matchesCtePilotSave(battle,chapter){
  const campaign=chapter?.packet?.campaign;
  return battle?.tvCteCampaign===CTE_PILOT&&!!chapter?.map.meta.cteCampaign&&
    battle.honroStage===campaign?.stage&&battle.tvCteMapId===chapter.packet.cte.mapId&&
    battle.tvElevationRevision===chapter.elevationRevision&&
    typeof campaign.bindingRevision==='string'&&battle.tvCteBindingRevision===campaign.bindingRevision;
}
