// How a person who is not walking holds himself: sitting, kneeling, at work, weeping, bowing.
// The stance is a clip of the same name, asked for by `unit.tvStance` (campaign.json `stance`).
export const stances=new Set(['Sit','Kneel','Hammer','Weep','Bow']);
export const seatedTalk=new Set(['SitTalk','KneelTalk']);

// Someone who speaks while seated stays seated; from work or tears he stands up to talk.
export function stanceClip(unit,clips,talking=false){
  const stance=unit.tvStance;
  if(!stances.has(stance)||!Object.hasOwn(clips,stance))return null;
  if(!talking)return stance;
  return Object.hasOwn(clips,stance+'Talk')?stance+'Talk':Object.hasOwn(clips,'Talk')?null:stance;
}

// Seconds into the loop. People side by side never move as one.
export function personalDelay(id){
  let hash=0;
  for(const char of id)hash=(hash*31+char.charCodeAt(0))%997;
  return hash/997*6;
}
