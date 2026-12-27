import type {Tone} from './skillAudioMap';

export type FieldCue=Tone & {asset:string;gain:number};
export const cue=(asset:string,gain:number,rate=1,tail?:number,hz?:number):FieldCue=>
  ({asset,gain,rate,tail,...(hz?{eq:'lowpass',hz}:{})});

// Model identity comes from the same actor receipt as the renderer. No allegiance.
export function surfaceOf(model=''){
  if(/^summon_/.test(model))return 'spirit';
  if(model==='stoneLantern'||model==='mudCrab')return 'stone';
  if(model==='seaLamp')return 'spirit';
  if(model==='netGhost'||model==='lampKeeper')return 'wood';
  if(model==='resonance')return 'spirit';
  if(model==='picks')return 'bone';
  if(/^seal_|^taerok$/.test(model))return 'steel';
  if(model==='paper_shade')return 'spirit';
  if(/binding|bier|gate|minecart|waterwheel|stretcher|post|wooden|stake|plank|support|^wood$|wetWood/i.test(model))return 'wood';
  if(/warden|knight|hwigyeom|steel|metal|baeksan|guard/.test(model))return 'steel';
  if(/summon|ghost|shade|spirit|lantern|echo|wraith/.test(model))return 'spirit';
  if(/mourner|bone|skull/.test(model))return 'bone';
  if(/boar|hound|stag|charger|stalker/.test(model))return 'hide';
  if(/bat|crow/.test(model))return 'wing';
  return 'flesh';
}
export const IMPACTS={
  wood:cue('timber',.82,.90,.25),steel:cue('sword_parry',.62,.87,.30,5700),
  stone:cue('shale',.88,.72,.34,3600),spirit:cue('spirit_hit',.49,.83,.54,2600),bone:cue('shale',.91,1.19,.26),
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

// A short physical tell, an attack, a restrained breath and a final release.
// No attack cue is inferred from the damage amount or from an intent label.
export const VOICES={
  human:[cue('fold',.28),cue('sword_swing',.43,1,.37),cue('gasp',.28,1,.24),cue('gasp',.45,.77,.54,2150)],
  steel:[cue('enemy_clatter',.2,1.14,.26),cue('sword_swing',.49,.89,.5),cue('fold',.24,.8),cue('enemy_clatter',.44,.73,.61)],
  hound:[cue('snarl',.24,1.14,.206,3350),cue('enemy_wing',.49,1.32,.2),cue('snarl',.21,1.27,.21),cue('snarl',.28,.76,.68)],
  boar:[cue('grunt',.34,.87,.6),cue('scrape',.64,.78,.34),cue('grunt',.26,1.14,.27),cue('grunt',.32,.78,.64,2450)],
  stag:[cue('scrape',.52,.91,.29),cue('timber',.66,1.13,.24),cue('gasp',.32,1.22,.18),cue('grunt',.25,1.14,.46)],
  crow:[cue('croak',.14,1,.39),cue('enemy_wing',.5,1.06,.35),cue('fold',.28,1.32,.19),cue('croak',.16,.8,.54,2650)],
  bat:[cue('enemy_wing',.33,1.31,.18),cue('fold',.45,1.4,.18),cue('scrape',.23,1.32,.15),cue('enemy_wing',.47,.81,.41)],
  wood:[cue('timber',.4,.84),cue('enemy_clatter',.52,.95,.38),cue('shale',.29,.8,.21),cue('enemy_clatter',.59,.69,.7)],
  bone:[cue('shale',.48,.73,.39),cue('enemy_clatter',.42,1.21,.3),cue('gasp',.24,.78,.29),cue('shale',.79,.62,.68)],
  shade:[cue('gasp',.35,.76,.36),cue('spirit_hit',.53,.78,.52),cue('spirit_depart',.25,1.23,.21),cue('spirit_depart',.45,.78,.55)],
  // Ground stone and a low ember; a struck lip of bronze that never rings clear.
  stone:[cue('scrape',.52,.66,.52,2100),cue('fire_hit',.42,.84,.44),cue('shale',.36,.70,.24),cue('shale',.88,.56,.74)],
  bronze:[cue('sword_parry',.22,.46,.70,900),cue('sword_parry',.46,.54,.80,1300),cue('spirit_depart',.22,.92,.26),cue('sword_parry',.40,.40,.95,760)],
  lantern:[cue('talisman',.26,1.14,.27),cue('fire_hit',.36,1.21,.39),cue('fold',.27),cue('spirit_depart',.46,1.13,.38)]
};
export function voiceOf(model:string){
  if(/hound|bat|boar|crow|stag/.test(model)&&Object.hasOwnProperty.call(VOICES,model))return model as keyof typeof VOICES;
  if(model==='stoneLantern'||model==='mudCrab')return 'stone';
  if(model==='seaLamp')return 'lantern';
  if(model==='resonance')return 'bronze';
  if(/lantern/.test(model))return 'lantern';
  if(/sodan|damheo|eater/.test(model))return 'shade';
  if(model==='possessed')return 'bone';
  const kind=surfaceOf(model);
  return kind==='spirit'?'shade':kind==='wood'||kind==='bone'||kind==='steel'?kind:'human';
}

export const ACCENTS={
  veil:cue('talisman',.33,1.1,.25),unseal:cue('fold',.21,1.22,.19),
  restore:cue('heal',.3,1.23,.34),echo:cue('bow_hit',.33,1.13,.19),
  ready:cue('stake_trigger',.27,1.16,.31),ward:cue('sword_parry',.35,.83,.26),
  bind:cue('curse_attach',.32,.91,.28),recoil:cue('shale',.55,1.24,.21),
  rally:cue('sword_swing',.25,1.16,.23),step:cue('fold',.32,.92,.22),
  defend:cue('timber',.47,.8,.22),equip:cue('enemy_clatter',.29,1.15,.18),
  reward:cue('talisman',.55,.93,.45),warning:cue('timber',.42,1.29,.12),
  staff:cue('timber',.36,.77,.27,2600),page:cue('fold',.42,1.09,.23),rope:cue('scrape',.3,.82,.33,2500),
  arrow:cue('bow_release',.48,1,.23),cast:cue('qi_launch',.35,.83,.35)
};
// The same dry recordings used by field and ritual accents. Distinct
// envelopes keep the seal softer than a weapon parry or Sodan's cast bell.
export const QUEST_GUIDE_CUES={
  recall:cue('sword_parry',.24,.72,.57,1180),
  enter:cue('stake_trigger',.30,.82,.43,1760),
  update:cue('stake_trigger',.28,.99,.35,1980),
  complete:cue('sword_parry',.28,.62,.61,1500),
  unblocked:cue('talisman',.33,1.06,.33,2080)
};
export type QuestGuideCue=keyof typeof QUEST_GUIDE_CUES;
export type Accent=keyof typeof ACCENTS;
export type FieldSignal={phase:'receive'|'prepare'|'attack'|'react'|'death'|Accent;model:string;actor:string;guard?:boolean;branch?:string;skill?:string};
export const fieldAssets=()=>[...new Set([...Object.values(IMPACTS),...Object.values(ACCENTS),...Object.values(QUEST_GUIDE_CUES),...Object.values(VOICES).flat()].map(c=>c.asset))];
const tells:Record<string,FieldCue>={
  tremor:cue('timber',.68,.72,.42),sweep:cue('scrape',.57,.79,.44),fall:cue('shale',.55,1.23,.53),
  wail:cue('gasp',.52,.68,.82,1900),curse:cue('spirit_hit',.41,.76,.72),repair:cue('timber',.39,1.22,.24),
  push:cue('grunt',.42,.72,.43),merge:cue('spirit_hit',.45,1.21,.41),strike:cue('scrape',.43,1.16,.25),
  volley:cue('fold',.44,.84,.44),HSH02:cue('fold',.52,.67,.46),HWD02:cue('timber',.52,.77,.38)
};
export function fieldCue(e:FieldSignal):FieldCue{
  if(e.phase==='prepare'&&e.skill&&Object.hasOwn(tells,e.skill))return tells[e.skill];
  if(e.phase==='receive')return targetCue(e.model,e.branch??'',e.guard);
  const voice=voiceOf(e.model);
  if(e.phase==='attack'&&(voice==='human'||voice==='steel')){
    if(e.skill?.startsWith('A')||e.branch==='archer')return ACCENTS.arrow;
    if(e.skill?.startsWith('M')||e.branch==='mage')return ACCENTS.cast;
  }
  if(e.phase==='prepare'||e.phase==='attack'||e.phase==='react'||e.phase==='death'){
    const preset=VOICES[voice][{prepare:0,attack:1,react:2,death:3}[e.phase]];
    if(!e.skill||e.phase!=='attack')return preset;
    return {...preset,rate:preset.rate!*(e.skill.endsWith('02')?.9:1),hz:e.skill.endsWith('02')?2200:5800,eq:'lowpass'};
  }
  return ACCENTS[e.phase];
}

/** Activated actor receipts, never inferred from equipped numeric modifiers. */
export const PASSIVE_SOUNDS:Record<string,Accent>={
  MP03:'restore',MP04:'ward',MP05:'ready',SP04:'rally',SP05:'ward',
  AP03:'step',AP05:'echo',OP01:'veil',OP03:'bind',OP04:'restore',OP05:'ready'
};
