// The lawful end of act 1, made by the shipped rules, for tests of what follows it.
// Nothing in the game loads this: a journey reaches chapter 11 through chapter 10.
//
// - Chapters 1..10 cleared once, the acts' XP budgets earned in full and nothing
//   more: every hero is level 10 with the skill points of that level.
// - Equipment is what the act-1 reward ledger grants for those clears. The
//   choice it offers at the end (eq_co_t1_choice) is still open.
// - Skills are the class's own training order (autoTrain), within its points.
// - Records hold the act-1 chapter endings and 홍만's ledger.
//
// 소단 has only just left with them. She joins as chapter 11 begins.
// `last` stops earlier: the journey then waits at the rest before the next chapter.
export function actOneResult(last=10){
  const G=globalThis,C=G.HONRO_CORE,P=G.HonroProgression,N=G.HonroNarrativeCatalogue;
  const profile=G.HonroProfileStore.fresh(),story=[];
  const remember=lines=>{
    const [,,meta={}]=lines[0]??[];
    if(meta.storyId)story.push({id:meta.storyId,title:meta.storyTitle,lines:structuredClone(lines)});
  };
  for(let id=1;id<=last;id++){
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
  profile.lastStage=last;
  Object.assign(profile.seen,{'honro-opening-stills-v1':true,...(last===10?{'act-ending-v1:10':true}:{}),
    [`map-story-v${G.HonroStoryContent.version}-0`]:true});
  profile.honroJourney={version:1,talked:{},restStageId:last+1,stageId:last+1};
  return profile;
}
