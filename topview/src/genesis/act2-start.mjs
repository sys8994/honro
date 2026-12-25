// The one place that makes up an act-1 result for a GENESIS G2 preview, so that
// '2막 시작' opens chapter 11 without ten chapters played first. It is loaded
// only by a genesis-g2 build and never seeds, repairs or changes another record.
//
// Assumed act-1 result
// - Chapters 1..10 cleared once, the acts' XP budgets earned in full and nothing
//   more: every hero is level 10 with the skill points of that level.
// - Everyone rescued: 연실, 춘례, the 돌당골 residents and 소단 are alive.
// - Equipment is what the act-1 reward ledger grants for those clears. The
//   choice it offers at the end (eq_co_t1_choice) is left for the player.
// - Skills are the class's own training order (autoTrain), within its points.
// - Records hold the act-1 chapter endings and 홍만's ledger, the clue to the
//   thirteen missing people, in the words of shared/data/narrative-current.json.
// - No battle report, round count or play statistic is invented.
//
// 소단 has only just left with them. She joins as chapter 11 begins
// (HonroAct2.recruit), at the party's level and with her own reward, once.
//
// A real act-1 record needs none of this: it already has the same clears, and
// chapter 11 follows its ending. previewStartKey tells the two apart later.
export const previewStartKey='honroG2PreviewStart';
export const previewStartVersion=1;

const actOne=Array.from({length:10},(_,i)=>i+1);

export function actTwoStart(){
  const G=globalThis,C=G.HONRO_CORE,P=G.HonroProgression,N=G.HonroNarrativeCatalogue;
  const profile=G.HonroProfileStore.fresh(),story=[];
  const remember=lines=>{
    const [,,meta={}]=lines[0]??[];
    if(meta.storyId)story.push({id:meta.storyId,title:meta.storyTitle,lines:structuredClone(lines)});
  };
  for(const id of actOne){
    const chapter=G.HONRO_CONTENT.stages.find(stage=>stage.id===id),{outro=[]}=N.data.stages[id];
    P.recruitAtEntry(profile,id);
    const {total}=P.budget(id);
    for(const cls of profile.recruited)C.grantXP(profile.heroes[cls],total);
    profile.cleared[id]={visits:1};
    profile.honroFlags['cleared-'+id]=true;
    profile.record.push({place:chapter.name,text:outro.map(row=>row.slice(0,2).join(' · ')).join('\n')});
    if(id===3)remember(N.rows('interaction.ledger'));
    remember(outro);
    P.recruit(profile,chapter,null);
  }
  for(const cls of profile.recruited){
    C.autoTrain(profile.heroes[cls],cls);
    C.sanitizeLoadout(profile,cls);
  }
  profile.party=[...profile.recruited];
  G.HonroEquipment.collect(profile);
  // They have carried these since act 1: nothing is picked up at the fire.
  for(const row of Object.values(profile.equipment.rewardLedger))if(row.state==='committed')row.notified=true;
  profile.honroNarrative=story;
  profile.lastStage=10;
  Object.assign(profile.seen,{'honro-opening-stills-v1':true,'act-ending-v1:10':true,
    [`map-story-v${G.HonroStoryContent.version}-0`]:true});
  profile.honroJourney={version:1,talked:{},restStageId:11,stageId:11};
  profile[previewStartKey]=previewStartVersion;
  return profile;
}
