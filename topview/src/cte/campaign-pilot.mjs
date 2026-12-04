export const CTE_CAMPAIGN='cte-act1';
export const cteCampaignStages=Array.from({length:10},(_,index)=>index+1);

export function cteCampaignPacketPath(stage){
  return `data/cte-act1-${String(stage).padStart(2,'0')}-world3d.json.gz`;
}

export function matchesCteCampaignSave(battle,chapter){
  return !!chapter?.map.meta.cteCampaign&&matchesCteCampaignPacket(battle,chapter.packet);
}

export function matchesCteCampaignPacket(battle,packet){
  const campaign=packet?.campaign;
  if(typeof campaign?.bindingRevision!=='string'||battle?.tvCteCampaign!==CTE_CAMPAIGN||
    battle.honroStage!==campaign.stage||battle.tvCteMapId!==packet.cte?.mapId)return false;
  const same=(elevation,binding)=>typeof elevation==='string'&&typeof binding==='string'&&
    battle.tvElevationRevision===elevation&&battle.tvCteBindingRevision===binding;
  return same(packet.elevationRevision,campaign.bindingRevision)||
    same(campaign.compatibleBattle?.elevationRevision,campaign.compatibleBattle?.bindingRevision);
}
