import type {Tone} from './skillAudioMap';

export type FieldCue=Tone & {asset:string;gain:number};
export const cue=(asset:string,gain:number,rate=1,tail?:number,hz?:number):FieldCue=>
  ({asset,gain,rate,tail,...(hz?{eq:'lowpass',hz}:{})});

// Model identity comes from the same actor receipt as the renderer. No allegiance.
export function surfaceOf(model=''){
  if(/binding|bier|gate|stretcher|post|wooden|stake|plank|support|^wood$|wetWood/i.test(model))return 'wood';
  if(/warden|knight|hwigyeom|steel|metal|baeksan|guard/.test(model))return 'steel';
  if(/summon|ghost|shade|spirit|lantern|echo|wraith/.test(model))return 'spirit';
  if(/mourner|bone|skull/.test(model))return 'bone';
  if(/boar|hound|stag|charger|stalker/.test(model))return 'hide';
  if(/bat|crow/.test(model))return 'wing';
  return 'flesh';
}
export const IMPACTS={
  wood:cue('timber',.82,.90,.25),steel:cue('sword_parry',.48,.87,.38,5200),
  spirit:cue('spirit_hit',.49,.83,.54,2600),bone:cue('shale',.91,1.19,.26),
  hide:cue('enemy_hit',.58,.86,.31,1680),wing:cue('fold',.57,1.18,.19),
  flesh:cue('enemy_hit',.69,1,.36)
};
export function targetCue(model:string,branch:string,guard=false){
  const surface=guard?'steel':surfaceOf(model),base=IMPACTS[surface];
  const sharp=branch==='distance'||branch==='blade'||branch==='sword';
  const heavy=branch==='speed'||branch==='rush'||branch==='wave';
  return {...base,rate:base.rate!*(sharp?1.1:heavy?.91:1),
    tail:base.tail!*(sharp?.65:heavy?1.12:.88)};
}
export type FieldSignal={phase:'receive';model:string;actor:string;guard?:boolean;branch?:string};
export const fieldAssets=()=>[...new Set(Object.values(IMPACTS).map(c=>c.asset))];
export function fieldCue(e:FieldSignal):FieldCue|undefined{
  return targetCue(e.model,e.branch??'',e.guard);
}
