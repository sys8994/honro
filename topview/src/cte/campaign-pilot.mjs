// The engine, catalog, quest contracts and saves all use the same global
// stage ID. Only asset names and on-screen chapter numbers restart per act.
export function registerCampaign(rows){
  const byStage=new Map(),folders=new Set();
  for(const {stage,act,chapter} of rows){
    if(![stage,act,chapter].every(n=>Number.isSafeInteger(n)&&n>0))
      throw Error('캠페인 장 번호는 양의 정수여야 합니다.');
    const folder=`act${act}-${String(chapter).padStart(2,'0')}`;
    if(byStage.has(stage)||folders.has(folder))throw Error(`중복 캠페인 장: ${stage} / ${folder}`);
    folders.add(folder);
    byStage.set(stage,Object.freeze({stage,act,chapter,folder,campaign:`cte-act${act}`,
      packet:`data/cte-${folder}-world3d.json.gz`}));
  }
  const stages=Object.freeze([...byStage.keys()]);
  return Object.freeze({
    stages,
    has:stage=>byStage.has(stage),
    entry(stage){
      const entry=byStage.get(stage);
      if(!entry)throw Error('등록되지 않은 캠페인 장: '+stage);
      return entry;
    },
    next(stage){
      const i=stages.indexOf(stage);
      return i<0?undefined:stages[i+1];
    },
    // The parallel native arrays must all be sliced in registry order.
    catalogIndices(catalog){
      const indices=new Map();
      catalog.forEach(({metadata:{stageId}},index)=>{
        if(!byStage.has(stageId))return;
        if(indices.has(stageId))throw Error('중복 전장 ID: '+stageId);
        indices.set(stageId,index);
      });
      return stages.map(stage=>{
        if(!indices.has(stage))throw Error('누락된 전장 ID: '+stage);
        return indices.get(stage);
      });
    },
    matchesRevision(battle,stage,revision){
      return byStage.has(stage)&&battle?.honroStage===stage&&battle.tvCteCampaign===byStage.get(stage).campaign&&
        typeof revision?.mapId==='string'&&battle.tvCteMapId===revision.mapId&&
        typeof revision.elevationRevision==='string'&&battle.tvElevationRevision===revision.elevationRevision&&
        typeof revision.bindingRevision==='string'&&battle.tvCteBindingRevision===revision.bindingRevision;
    }
  });
}

// An act opens chapter by chapter. Raise this by one when that chapter's packet,
// rest and data are ready: nothing past it is loaded, listed or entered.
export const ACT2_PUBLISHED=10;
export const ACT3_PUBLISHED=10;
export const ACT4_PUBLISHED=10;
const act=(number,first)=>Array.from({length:10},(_,i)=>({stage:first+i,act:number,chapter:i+1}));
const chapters=[...act(1,1),...act(2,11),...act(3,21),...act(4,31)],open=[0,10,ACT2_PUBLISHED,ACT3_PUBLISHED,ACT4_PUBLISHED];
// Every chapter with a source folder. Only map tools use this list, so that a
// chapter can be built and looked at before it is published.
export const authored=registerCampaign(chapters);
export const campaign=registerCampaign(chapters.filter(row=>row.chapter<=open[row.act]));
export const cteCampaignStages=campaign.stages;
export const cteCampaignPacketPath=stage=>campaign.entry(stage).packet;

export function matchesCteCampaignSave(battle,chapter){
  return !!chapter?.map?.meta?.cteCampaign&&matchesCteCampaignPacket(battle,chapter.packet);
}

export function matchesCteCampaignPacket(battle,packet){
  return campaign.matchesRevision(battle,packet?.campaign?.stage,{mapId:packet?.cte?.mapId,
    elevationRevision:packet?.elevationRevision,bindingRevision:packet?.campaign?.bindingRevision});
}
