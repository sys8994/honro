import {surfaceOf,targetCue} from './fieldAudio';
export * from './fieldAudio';

/** Sound only. Never attach this context to a battle, projectile or save. */
export type SkillAudioPhase='launch'|'swing'|'hit'|'block'|'reflect'|'burst'|'terrain-break'|'plant'|'trigger'|'status'|'summon'|'depart'|'heal'|'gate-depart'|'gate-arrive'|'landing'|'split'|'flight';
export type SoundPoint={x:number;y:number;z:number};
export type SkillAudioSignal={
  phase:SkillAudioPhase;actor:string;skill:string;cast:string;autonomous:boolean;
  target?:string;material?:string;rank?:number;strength?:number;ordinal?:number;
  state?:'start'|'update'|'stop';point?:SoundPoint;speed?:number;targetKind?:string;
};
export type Tone={eq?:BiquadFilterType;hz?:number;db?:number;tail?:number;rate?:number};
type Recipe=Tone & {asset:string;gain:number};
type Rule={recipe:string;priority:number;mergeContact?:boolean;policy:'cast'|'contact'|'target'|'stroke'|'single'|'loop'};
type Profile={
  family:string;branch:string;charge:'bow'|'qi';events:Partial<Record<SkillAudioPhase,Rule>>;
  quiet?:Partial<Record<SkillAudioPhase,string>>;
};
/** Per-asset trims (dB) measured as max 100ms RMS so cues land on tiers: impact -17, launch -18.5, support -22. */
export const SKILL_AUDIO_TRIM_DB:Record<string,number>={"bow_hit":2.5,"sword_hit":0.4,"qi_hit":1.6,"spirit_hit":0.9,"ice_hit":0.5,"fire_hit":-0.5,"stake_trigger":1.8,"rock_impact":3.2,"arrow_block":2.9,"sword_parry":5.7,"thunder_hit":2.1,"cheonroe_thunder":-2.0,"bow_release":0.6,"qi_launch":-1.6,"gourd_throw":3.4,"sodan_release":1.5,"sword_swing":-2.0,"blade_launch":1.2,"stake_plant":-4.3,"curse_attach":0.2,"summon_appear":-1.4,"spirit_depart":3.2,"heal":2.3,"gate_depart":-4.3,"gate_arrive":-3.0};
export const CHARGE_AUDIO_TRIM_DB:Record<string,number>={bow:23.7,qi:18.9};
/** Recorded (CC0) replacements for engine synth cues; gains land on tiers (impact -17, attack -18.5, layer -20, support -22). */
export const RECORDED_SFX:Record<string,{asset:string;gain:number}>={hit:{asset:'enemy_hit',gain:.741},impact:{asset:'enemy_impact',gain:.359},wing:{asset:'enemy_wing',gain:.61},clatter:{asset:'enemy_clatter',gain:.507},jump:{asset:'step_jump',gain:1.06},arrowhit:{asset:'bow_hit',gain:1},arrow:{asset:'bow_release',gain:1},sword:{asset:'sword_swing',gain:.596}};
// Shared compatibility fallbacks for the ordinary projectile path. Dedicated
// effects and creature actions can end the cast before this path is reached.
export function legacyLaunchCue(id:string,mode:string,cls:string){
  return mode==='marker'?'charge':/^(HCW|HBT)/.test(id)?'wing':/^(H2PICK|H2CART|H2HOIST|H2STONE|HWD)/.test(id)?
    'clatter':cls==='archer'?'arrow':cls==='knight'?'sword':cls==='occultist'?'spiritCast':'fire';
}
export function legacyHitCue(cls:string,wave:boolean){
  return cls==='archer'?'arrowhit':cls==='occultist'?'spiritImpact':wave?'qiHit':'hit';
}
export const trimGain=(db:number|undefined)=>Math.pow(10,(db||0)/20);

export const CHARGE_RECIPES={
  bow:{attack:'bow_charge',loop:'bow_charge_loop'},qi:{attack:'qi_charge',loop:'qi_charge_loop'}
};
export const SFX_RECIPES:Record<string,Recipe>=Object.create(null);
export const PLAYER_SKILL_AUDIO:Record<string,Profile>=Object.create(null);

// Presets inherit actual source trim at resolution. A rule is shared by the
// preloader, event consumer and coverage report. No enumeration of fake phases.
function sound(asset:string,gain=.75,policy:Rule['policy']='contact',priority=2,id=asset,tone:Tone={}):Rule{
  if(SFX_RECIPES[id])throw Error('Duplicate SFX recipe '+id);
  SFX_RECIPES[id]={asset,gain,...tone};
  return {recipe:id,policy,priority};
}
function group(ids:string[],family:string,branch:string,events:Profile['events'],quiet?:Profile['quiet']){
  for(const id of ids){
    if(PLAYER_SKILL_AUDIO[id])throw Error('Duplicate skill audio '+id);
    PLAYER_SKILL_AUDIO[id]={family,branch,charge:family==='bow'?'bow':'qi',events:{...events},quiet};
  }
}
const launch=(asset:string,gain=.8)=>sound(asset,gain,'target',3);
const bow={launch:launch('bow_release',.95),hit:sound('bow_hit'),block:sound('arrow_block',.6)};
group(['A01'],'bow','basic',bow);
group(['A14','A02','A06','A99'],'bow','distance',bow);
group(['A05','A04','A07','A03','A08'],'bow','speed',bow);
group(['A11','A09','A13','A12','A15'],'bow','drop',bow);
// The approved .95 release and its trim stay fixed. One filter and a
// shortened tail distinguish the three branches, without layering sources.
function variation(rule:Rule,id:string,tone:Tone){
  if(SFX_RECIPES[id])throw Error('Duplicate SFX recipe '+id);
  SFX_RECIPES[id]={...SFX_RECIPES[rule.recipe],...tone};
  return {...rule,recipe:id};
}
const release:Record<string,Tone>={
  distance:{eq:'highshelf',hz:3200,db:.7,tail:.21},
  speed:{eq:'lowshelf',hz:390,db:1.4,tail:.38},
  drop:{eq:'highshelf',hz:4800,db:1.2,tail:.34}
};
for(const [branch,tone] of Object.entries(release)){
  const preset=variation(bow.launch,'bow.'+branch,tone);
  for(const p of Object.values(PLAYER_SKILL_AUDIO))if(p.branch===branch)p.events.launch=preset;
}
const arrowOverrides:Record<string,Tone>={
  A14:{hz:3700,tail:.175},A05:{hz:305,db:1.8},A07:{hz:560,tail:.275},A11:{hz:4250,tail:.4}
};
for(const [skill,tone] of Object.entries(arrowOverrides)){
  const events=PLAYER_SKILL_AUDIO[skill].events;
  events.launch=variation(events.launch!,'bow.'+skill,tone);
}
PLAYER_SKILL_AUDIO.A15.events.split=sound('synth:split',.68,'cast',2,'arrow.split',{eq:'highpass',hz:460,tail:.23});
const air=sound(CHARGE_RECIPES.bow.loop,.105*trimGain(CHARGE_AUDIO_TRIM_DB.bow),'loop',1,'arrow.air',{eq:'highpass',hz:1150});
for(const id of ['A09','A11'])PLAYER_SKILL_AUDIO[id].events.flight=air;
const rock=sound('rock_impact',.75,'cast');
PLAYER_SKILL_AUDIO.A07.events['terrain-break']=rock;
const qi=launch('qi_launch');
group(['A10'],'bow','distance',{status:sound('qi_launch',.75,'cast',2,'focus')});

const pressure=sound('qi_hit'),deflect=sound('qi_hit',.5,'contact',2,'qi_reflect');
const wall=sound('qi_hit',.6,'contact',2,'qi_block');
group(['M01','M03','M11','M12','M14','M15'],'qi','wave',
  {launch:qi,hit:pressure,burst:{...pressure,policy:'cast'},reflect:deflect,block:wall});
const gourd=launch('gourd_throw');
for(const [id,asset] of Object.entries({M02:'ice_hit',M04:'thunder_hit',M05:'cheonroe_thunder',M06:'fire_hit',M13:'fire_hit'})){
  const hit=id==='M13'?sound(asset,.75*trimGain(4),'single',3,'chain_fire'):sound(asset,id==='M05'?.90:.75,'single',3);
  group([id],'gourd','gourd',{launch:gourd,hit,burst:hit,block:wall,reflect:deflect});
}
const heal=sound('heal',.55,'target');
const stake={launch:qi,plant:sound('stake_plant',.75,'cast')};
const stakeQuiet={block:'설치 접촉은 plant가 담당',hit:'진목 본체는 trigger 한 번',burst:'진목 본체는 trigger 한 번'};
group(['M07','M08','M99'],'stake','stake',{...stake,trigger:sound('stake_trigger',.75,'target')},stakeQuiet);
group(['M10'],'stake','stake',{...stake,heal},stakeQuiet);
group(['M09'],'stake','stake',{...stake,'gate-depart':sound('gate_depart',.75,'cast'),'gate-arrive':sound('gate_arrive',.75,'cast')},stakeQuiet);

const stroke=sound('sword_swing',.75,'stroke',3),steel=sound('sword_hit');
group(['S00','S02','S03','S05','S07'],'sword','sword',{swing:stroke,hit:steel},{launch:'실제 검격 위상에서만 swing'});
group(['S08'],'sword','sword',{block:sound('sword_parry',.6),hit:steel},{launch:'응수세는 실제 방어 시점에 발음'});
group(['S01','S04','S06','S13','S15'],'sword','rush',
  {launch:sound('sword_swing',.8,'target',3,'rush'),hit:steel});
PLAYER_SKILL_AUDIO.S04.events.landing=rock;
PLAYER_SKILL_AUDIO.S04.events.swing=stroke;
group(['S09','S10','S11','S12','S14'],'blade','blade',{launch:launch('blade_launch'),hit:steel});
PLAYER_SKILL_AUDIO.S14.events.burst={...steel,policy:'cast'};

const spiritHit=sound('spirit_hit'),spiritBlock=sound('spirit_hit',.6,'contact',2,'spirit_block');
const spirit={launch:sound('sodan_release',1,'single',4),hit:spiritHit,block:spiritBlock};
const summon={...spirit,summon:sound('summon_appear',.75,'target'),depart:sound('spirit_depart',.6,'target')};
const curse=sound('curse_attach',.75,'target');
group(['O01','O02','O03','O04','O05','O16'],'spirit','spirit',{...spirit,burst:{...spiritHit,policy:'cast'}});
group(['O06','O07','O08','O09'],'spirit','curse',{...spirit,status:curse});
group(['O10'],'spirit','curse',{...summon,status:curse,burst:{...spiritHit,policy:'cast'}});
group(['O11','O12','O13','O14','O15'],'spirit','summon',summon);
PLAYER_SKILL_AUDIO.O13.events.heal=heal;

// These direct hits can also report a burst for the very same body. Retain
// the short shared attack window. Independent wave reflections stay separate.
for(const id of ['M01','S14','O01','O02','O03','O04','O05','O10','O16']){
  const events=PLAYER_SKILL_AUDIO[id].events;
  for(const phase of ['hit','burst'] as const)events[phase]={...events[phase]!,mergeContact:true};
}
export type ContactAudioSignal={
  kind:'wall'|'landing'|'pair';actor:string;key:string;point:SoundPoint;material?:string;
  speed:number;energy:number;
};
export const CONTACT_SFX={
  pair:sound('enemy_impact',.48,'contact',2,'body.pair',{eq:'lowpass',hz:1550,tail:.32}),
  wet:sound('slosh',.59,'contact',2,'body.wet',{eq:'lowpass',hz:4200,tail:.34}),
  steel:sound('sword_hit',.43,'contact',2,'body.steel',{eq:'lowpass',hz:3150,tail:.30}),
  landing:sound('step_jump',.64,'contact',2,'body.land',{eq:'lowpass',hz:2050,tail:.31}),
  wall:sound('rock_impact',.36,'contact',2,'body.wall',{eq:'lowpass',hz:4100,tail:.32}),
  wood:sound('enemy_clatter',.36,'contact',2,'body.wood',{eq:'lowpass',hz:1750,tail:.23})
};
export function contactAudioCue(e:ContactAudioSignal){
  // Normal impulse per mass squared / 2 (J/kg), before any HP damage allowance.
  if(!Number.isFinite(e.energy)||e.energy<2)return null;
  const material=e.material||'',wood=/wood|plank|support/i.test(material);
  const rule=wood?CONTACT_SFX.wood:/mud|water|wet/i.test(material)?CONTACT_SFX.wet:
    /steel|metal/i.test(material)?CONTACT_SFX.steel:CONTACT_SFX[e.kind],base=SFX_RECIPES[rule.recipe];
  const weight=bounded(Math.log2(1+e.energy/2)/5,0,1);
  return {...rule,...base,gain:base.gain*(.34+.66*weight)*trimGain(SKILL_AUDIO_TRIM_DB[base.asset]),
    rate:(e.kind==='wall'?1:.87)+bounded(e.speed/18,0,1)*.14,
    hz:base.hz!*(/wet|mud|grass|soil/i.test(material)?.66:1)};
}

function ruleFor(p:Profile,phase:SkillAudioPhase,automatic:boolean){
  return automatic&&p.family==='spirit'&&phase==='launch'?qi:p.events[phase];
}
export const bounded=(value:number|undefined,lo:number,hi:number)=>Number.isFinite(value)?Math.max(lo,Math.min(hi,value!)):lo;
function expression(e:SkillAudioSignal,base:Recipe):Tone|undefined{
  if(base.asset==='bow_release'&&base.eq){
    const rank=(bounded(e.rank,1,8)-1)/7,charge=bounded(e.strength,0,1);
    return {hz:base.hz!*(1+.25*rank),db:base.db!+.7*rank,tail:base.tail!*(.8+.3*charge)};
  }
  if(e.phase==='flight')return {rate:.85+.35*bounded((e.speed??0)/22,0,1)};
  if(base.asset==='bow_hit'){
    if(e.targetKind&&/^(binding|funeral_bier|empty_bier|refuge_gate)/.test(e.targetKind))
      return {eq:'highpass',hz:290,tail:.20};
    if(e.skill==='A05')return {eq:'lowshelf',hz:340,db:1.2*bounded((e.speed??0)/16,0,1)};
    if(e.skill==='A07')return {eq:'peaking',hz:1300,db:1.1,tail:.28};
  }
  return undefined;
}
export function skillAudioCue(e:SkillAudioSignal){
  const p=PLAYER_SKILL_AUDIO[e.skill];
  if(!p)return null;
  const rule=ruleFor(p,e.phase,e.autonomous);
  if(!rule)return null;
  const base=SFX_RECIPES[rule.recipe];
  if(!base)return null;
  // Keep the attack's own transient on ordinary flesh and explosion signatures.
  // Other contacts substitute one material sample, never an additive per-victim layer.
  const guard=e.material==='guard';
  const model=e.phase==='hit'?e.targetKind:e.phase==='block'&&e.material&&
    /wood|support|metal|steel/i.test(e.material)?e.material:undefined;
  if(model&&rule.policy!=='single'&&(guard||surfaceOf(model)!=='flesh')){
    const target=targetCue(model,p.branch,guard);
    const attack=expression(e,base);
    return {...rule,...target,...(attack?.eq&&surfaceOf(model)==='hide'?attack:{}),family:'contact',gain:target.gain*(e.autonomous?.78:1)};
  }
  const {asset}=base;
  let gain=base.gain;
  if(e.autonomous&&e.phase==='launch')gain=.55;
  if(e.autonomous&&e.phase==='hit'&&rule.policy!=='single')gain=.6;
  if(e.phase==='block'&&p.family==='bow'&&['wood','support','wetWood'].includes(e.material||''))gain=.45;
  return {...rule,...base,...expression(e,base),gain:gain*trimGain(SKILL_AUDIO_TRIM_DB[asset]),family:asset==='sodan_release'?'bell':p.family};
}
export function skillAudioAssets(skill:string){
  const p=PLAYER_SKILL_AUDIO[skill];
  if(!p)return [];
  const names=new Set(Object.values(CHARGE_RECIPES[p.charge]));
  for(const phase of Object.keys(p.events) as SkillAudioPhase[])for(const automatic of [false,true]){
    const rule=ruleFor(p,phase,automatic);
    if(rule&&!SFX_RECIPES[rule.recipe].asset.startsWith('synth:'))names.add(SFX_RECIPES[rule.recipe].asset);
  }
  return [...names];
}
