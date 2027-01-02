import {surfaceOf,targetCue} from './fieldAudio';
export * from './fieldAudio';

/** Sound only. Never attach this context to a battle, projectile or save. */
export type SkillAudioPhase='launch'|'swing'|'hit'|'block'|'reflect'|'burst'|'terrain-break'|'plant'|'trigger'|'status'|'gather'|'summon'|'depart'|'heal'|'gate-depart'|'gate-arrive'|'landing'|'split'|'flight'|'fracture'|'chain'|'turn'|'return'|'accelerate'|'pierce'|'reverse'|'converge'|'follow'|'revolve'|'recover'|'execute'|'field';
export type SoundPoint={x:number;y:number;z:number};
export type SkillAudioSignal={
  phase:SkillAudioPhase;actor:string;skill:string;cast:string;autonomous:boolean;
  sourceKind?:string;target?:string;material?:string;rank?:number;strength?:number;ordinal?:number;
  state?:'start'|'update'|'stop';point?:SoundPoint;speed?:number;targetKind?:string;
};
export type Tone={eq?:BiquadFilterType;hz?:number;db?:number;tail?:number;rate?:number;trill?:number};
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
const launch=(asset:string,gain=.8,id=asset)=>sound(asset,gain,'target',3,id);
const bow={launch:launch('bow_release',.95),hit:sound('bow_hit'),block:sound('arrow_block',.6)};
group(['A01'],'bow','basic',bow);
group(['A14','A07','A06','A99'],'bow','distance',bow);
group(['A05','A04','A02','A03','A08'],'bow','speed',bow);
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
PLAYER_SKILL_AUDIO.A15.events.split=sound('synth:split',.68,'cast',2,'arrow.split',{eq:'highpass',hz:460,tail:.23});
const air=sound(CHARGE_RECIPES.bow.loop,.105*trimGain(CHARGE_AUDIO_TRIM_DB.bow),'loop',1,'arrow.air',{eq:'highpass',hz:1150});
// 고리시는 쇠줄이 풀리는 짧은 마찰음 뒤에 팽팽히 조이며 벤다.
PLAYER_SKILL_AUDIO.A11.events.flight=air;
PLAYER_SKILL_AUDIO.A11.events.split=sound('synth:unspool',.62,'single',3,'ring.open');
PLAYER_SKILL_AUDIO.A11.events.burst=sound('synth:shear',.80,'single',3,'ring.close');
PLAYER_SKILL_AUDIO.A11.events.hit=sound('sword_hit',.42,'contact',2,'ring.cut',{rate:1.24,eq:'highpass',hz:900,tail:.22});
// 휘돌이시는 깃이 도는 소리, 풍절시는 두 날개가 바람을 째는 소리로 난다.
PLAYER_SKILL_AUDIO.A09.events.flight=sound(CHARGE_RECIPES.bow.loop,.13*trimGain(CHARGE_AUDIO_TRIM_DB.bow),'loop',1,'arrow.spin',{eq:'bandpass',hz:1720,rate:1.24});
PLAYER_SKILL_AUDIO.A12.events.flight=sound('draft',.19,'loop',1,'arrow.gale',{eq:'bandpass',hz:1820,rate:1.22});
PLAYER_SKILL_AUDIO.A12.events.pierce=sound('sword_swing',.46,'contact',2,'gale.cut',{rate:1.52,eq:'highpass',hz:1500,tail:.2});
PLAYER_SKILL_AUDIO.A07.events.status=sound('slosh',.34,'target',2,'arrow.poison',{eq:'bandpass',hz:1580,rate:1.42,tail:.27});
const qi=launch('qi_launch');
group(['A10'],'bow','distance',{status:sound('qi_launch',.75,'cast',2,'focus')});

const pressure=sound('qi_hit'),deflect=sound('timber',.6,'contact',2,'qi_reflect',{rate:1.22,tail:.18});
const bloom=sound('qi_hit',.57,'cast',2,'qi_ring',{rate:.74,eq:'lowpass',hz:1970,tail:.48});
const wall=sound('shale',.6,'contact',2,'qi_block',{rate:.84,tail:.26});
group(['M01','M03','M11','M12','M14','M15'],'qi','wave',
  {launch:qi,hit:pressure,burst:bloom});
PLAYER_SKILL_AUDIO.M01.events.block=wall;
PLAYER_SKILL_AUDIO.M11.events.reflect=deflect;
const gourd=launch('gourd_throw');
for(const [id,asset] of Object.entries({M02:'ice_hit',M04:'thunder_hit',M05:'cheonroe_thunder',M06:'fire_hit'})){
  const hit=sound(asset,id==='M05'?.90:.75,'single',3);
  group([id],'gourd','gourd',{launch:gourd,hit,burst:hit,...(id==='M05'?{}:{block:wall}),...(id==='M02'?{reflect:deflect}:{})});
}
// 선풍호는 병이 깨진 뒤 삼 초 넘게 이어지는 한 줄기 바람이다. 체류 피해는 몸에 닿는 낮은 소리만 더한다.
group(['M13'],'gourd','gourd',{launch:gourd,block:wall,field:sound('synth:whirl',.76,'single',4,'whirl'),
  hit:sound('qi_hit',.34,'contact',1,'whirl.drag',{rate:.72,eq:'lowpass',hz:900,tail:.3})});
PLAYER_SKILL_AUDIO.M04.events.chain=sound('thunder_hit',.36,'contact',2,'arc.near',{rate:1.42,eq:'highpass',hz:1350,tail:.34});
PLAYER_SKILL_AUDIO.M15.events.chain=sound('qi_hit',.27,'stroke',1,'bagua.stroke',{rate:1.16,eq:'bandpass',hz:1500,tail:.17});
const heal=sound('heal',.55,'target');
const stake={launch:qi,plant:sound('stake_plant',.75,'cast')};
const stakeQuiet={block:'설치 접촉은 plant가 담당',hit:'진목 본체는 trigger 한 번',burst:'진목 본체는 trigger 한 번'};
group(['M07','M08','M99'],'stake','stake',{...stake,trigger:sound('stake_trigger',.75,'target')},stakeQuiet);
// 쌓인 기운은 땅속의 낮은 울림으로 차오르고, 터질 때 바위가 갈라진다.
PLAYER_SKILL_AUDIO.M07.events.gather=sound('grunt',.40,'cast',2,'stake.gather',{rate:.50,eq:'lowpass',hz:420,tail:1.1});
PLAYER_SKILL_AUDIO.M07.events.burst=sound('rock_impact',.95,'cast',4,'stake.burst',{rate:.70,eq:'lowshelf',hz:260,db:3,tail:.9});
PLAYER_SKILL_AUDIO.M07.quiet={block:stakeQuiet.block,hit:stakeQuiet.hit};
group(['M10'],'stake','stake',{...stake,heal},stakeQuiet);
group(['M09'],'stake','stake',{...stake,'gate-depart':sound('gate_depart',.75,'cast'),'gate-arrive':sound('gate_arrive',.75,'cast')},stakeQuiet);

const stroke=sound('sword_swing',.75,'stroke',3),steel=sound('sword_hit');
group(['S00','S02','S03','S05','S07'],'sword','sword',{swing:stroke,hit:steel},{launch:'실제 검격 위상에서만 swing'});
group(['S08'],'sword','sword',{block:sound('sword_parry',.6),hit:steel},{launch:'응수세는 실제 방어 시점에 발음'});
group(['S01','S04','S06','S13','S15'],'sword','rush',
  {launch:sound('sword_swing',.8,'target',3,'rush'),hit:steel});
PLAYER_SKILL_AUDIO.S13.events.landing=sound('rock_impact',.75,'cast',1,'sword.landing',{eq:'lowpass',hz:1930,rate:.82,tail:.39});
PLAYER_SKILL_AUDIO.S13.events.swing=PLAYER_SKILL_AUDIO.S04.events.swing=stroke;
group(['S09','S10','S11','S12'],'blade','blade',{launch:launch('blade_launch'),hit:steel});
// 검막은 걸린 탄마다 얇은 쇳소리 한 번뿐이다.
group(['S14'],'blade','blade',{launch:launch('blade_launch',.62,'screen'),
  block:sound('sword_parry',.36,'contact',2,'screen.cut',{eq:'highpass',hz:2350,rate:1.21,tail:.19})},{hit:'막은 몸을 베지 않는다'});

const spiritHit=sound('spirit_hit'),spiritBlock=sound('spirit_hit',.6,'contact',2,'spirit_block');
// Sodan's release bell (user, 2026-12-15): 혼행 shakes the bell itself, so
// its strike rings on as a trill ("띠리링"); 주박 and 초혼 give one short
// "띵" with a clipped tail. Same recording, one voice each.
const spirit={launch:sound('sodan_release',1,'single',4,'sodan_release',{tail:.42}),hit:spiritHit,block:spiritBlock};
const summon={...spirit,summon:sound('summon_appear',.75,'target'),depart:sound('spirit_depart',.6,'target')};
const curse=sound('curse_attach',.75,'target');
const spiritRing={...spirit,launch:sound('sodan_release',1,'single',4,'sodan_release_trill',{trill:3})};
group(['O01','O02','O03','O04','O05','O16'],'spirit','spirit',{...spiritRing,burst:{...spiritHit,policy:'cast'}});
group(['O06','O07','O08','O09','O10'],'spirit','curse',{...spirit,status:curse});
PLAYER_SKILL_AUDIO.O10.events.field=sound('grunt',.33,'cast',2,'grave',{rate:.62,eq:'lowpass',hz:760,tail:.9});
group(['O11','O12','O13','O14','O15'],'spirit','summon',summon);
// 혼을 길게 들이켜고, 돌아와 숨결로 나눈다.
PLAYER_SKILL_AUDIO.O11.events.gather=sound('gasp',.44,'target',2,'glean.draw',{rate:.66,eq:'lowpass',hz:2600,tail:.9});
PLAYER_SKILL_AUDIO.O11.events.recover=sound('heal',.40,'target',2,'glean',{rate:1.16,tail:.5});
// 3D transit and non-damaging transformations. If incidental damage ever
// arrives through these owners, the material receipt still sounds in hurt().
for(const id of ['O02','O04']){
  delete PLAYER_SKILL_AUDIO[id].events.block;
  PLAYER_SKILL_AUDIO[id].quiet={block:'지형을 통과한다'};
}
for(const [id,reason] of Object.entries({O09:'전향은 status',O11:'빛은 recover',O14:'포획은 bind, 전가는 재타격 없음',O15:'반향은 옮겨 쏜 기예로 발음'})){
  delete PLAYER_SKILL_AUDIO[id].events.hit;
  PLAYER_SKILL_AUDIO[id].quiet={hit:reason};
}

// These direct hits can also report a burst for the very same body. Retain
// the short shared attack window. Independent wave reflections stay separate.
for(const id of ['M01','O01','O02','O03','O04','O05','O16']){
  const events=PLAYER_SKILL_AUDIO[id].events;
  for(const phase of ['hit','burst'] as const)events[phase]={...events[phase]!,mergeContact:true};
}
// One expressive contour per gesture: attack material, duration and colour.
// Hit substitution stays independent. The bell is never passed through a contour.
type Gesture=[rate:number,tail:number,hz:number,asset?:string];
export const GESTURES:Record<string,Gesture>={
  A01:[1,.34,7100],A02:[1,.30,410],A06:[1,.25,5500],A99:[1,.32,2600],
  A14:[1,.175,3700],A05:[1,.38,305],A04:[1,.21,720],A07:[1,.23,4300],
  A03:[1,.175,480],A08:[1,.32,890],A09:[1,.34,4800],A11:[1,.4,4250],
  A13:[1,.24,6200],A12:[1,.39,2900],A15:[1,.275,3800],A10:[.84,.27,1900,'fold'],
  M01:[1,.33,4100],M03:[.94,.36,3250],M11:[1.11,.34,4800,'stake_trigger'],
  M12:[1.08,.21,3700,'timber'],M14:[.79,.42,1850],M15:[.84,.28,2200,'timber'],
  M02:[1.11,.24,6050],M04:[1.05,.33,4800],M05:[.82,.43,3200],
  M06:[1,.31,2650],M13:[.93,.39,4600],
  M07:[.89,.24,3050,'timber'],M08:[1.09,.16,4600,'timber'],M09:[.88,.35,2950,'gate_depart'],
  M10:[1.1,.31,2500,'heal'],M99:[.76,.31,1670,'timber'],
  S00:[1,.46,8200],S02:[1.24,.31,8600],S03:[.89,.55,6100],S05:[.80,.66,4300],
  S07:[1.08,.30,8400],S08:[.95,.4,8200],S01:[1.05,.29,3660,'fold'],
  S04:[1.02,.30,2900,'enemy_wing'],S06:[.92,.52,6400],S13:[.86,.36,3300,'enemy_wing'],
  S15:[.79,.37,2150,'scrape'],S09:[1,.52,7100],S10:[.76,.64,3700],
  S11:[1.09,.34,5900,'sword_parry'],S12:[.92,.56,5200],S14:[.84,.42,6700],
  O01:[.94,.38,3400],O02:[1.13,.29,6200],O03:[.78,.44,2200],
  O04:[.83,.34,4600],O05:[1.08,.45,2800],O16:[.71,.59,1600],
  O06:[.85,.48,2350,'talisman'],O07:[1.12,.32,5300,'talisman'],
  O08:[1.18,.38,7400,'talisman'],O09:[.76,.58,2100,'talisman'],O10:[.92,.34,3650,'talisman'],
  O11:[.88,.72,2900],O12:[1.17,.61,5100],O13:[1.12,.70,4200],
  O14:[.8,.53,2100,'grunt'],O15:[1.06,1.08,3800]
};
export function gesturePhase(id:string,p=PLAYER_SKILL_AUDIO[id]):SkillAudioPhase{
  return id==='S08'?'block':id==='A10'?'status':p.branch==='sword'?'swing':
    p.branch==='curse'?'status':p.branch==='summon'?'summon':p.family==='spirit'?'hit':'launch';
}
// Use separate contours on the matching attack/loop pair. The overlap is 40 ms
// in wall time, even when the source clock is different.
export function chargeTone(id:string,level=0):Tone{
  const family=PLAYER_SKILL_AUDIO[id]?.family;
  if(family==='bow')return {rate:1};
  if(family==='spirit')return {eq:'bandpass',hz:770+level*620,rate:.83};
  if(family==='sword'||family==='blade')return {eq:'highpass',hz:1630-level*900,rate:1.13};
  return {eq:'lowpass',hz:1160+level*1720,rate:.96};
}
/** 여러 번 베는 검술에서 이 칼에 실린 힘(0~1). 한 번만 베는 기예는 null. */
const heftOf=(e:SkillAudioSignal)=>e.phase!=='hit'||e.strength===undefined||e.ordinal===undefined?null:bounded((e.strength-.35)/1.15,0,1);
/** 맞은 재질이 무엇이든 칼의 무게는 소리의 크기에 그대로 남는다. */
const heftGain=(e:SkillAudioSignal)=>{const heft=heftOf(e);return heft===null?1:.70+.56*heft;};
/** 무거운 칼일수록 낮고 길게 울린다. */
const heftStep=(e:SkillAudioSignal)=>{const heft=heftOf(e);return heft===null?1:1.07-.24*heft;};
function contour(e:SkillAudioSignal,p:Profile,base:Recipe):Recipe{
  const [rate,tail,hz,asset]=GESTURES[e.skill];
  const rank=(bounded(e.rank,1,8)-1)/7,power=bounded(e.strength,0,1);
  if(base.asset==='sodan_release'||base.asset==='cheonroe_thunder'||e.phase==='flight')return base;
  if(e.autonomous&&e.phase==='launch'&&p.family==='spirit'){
    // 매혼령의 실은 낮게 퉁 하고 울며 당겨진다.
    if(e.sourceKind==='sew')return {...base,asset:'bow_release',rate:.66,eq:'lowpass',hz:2300,tail:.62};
    if(e.sourceKind==='lantern')return {...base,asset:'fire_hit',rate:1.22,eq:'highpass',hz:1700,tail:.23};
    return {...base,eq:'bandpass',hz:1450,rate:1.17,tail:.27};
  }
  if(e.phase===gesturePhase(e.skill,p)&&!e.autonomous){
    if(base.asset==='bow_release'){
      const eq=e.skill==='A14'?'highpass':e.skill==='A05'?'lowpass':base.eq??'highshelf';
      return {...base,eq,hz:e.skill==='A14'?610:e.skill==='A05'?2300:hz,db:base.db??.35,tail};
    }
    // 연참의 세 칼은 갈수록 낮고 길다. 바람 소리는 칼이 걸리는 소리를 덮지 않는다.
    const [step,air]=e.skill==='S07'?[[1.08,.6],[1,.6],[.84,.8]][e.ordinal??0]??[1,1]:[1,1];
    return {...base,asset:asset??base.asset,rate:rate*step,eq:'lowpass',hz:hz*(.91+.32*rank),
      tail:tail/step*(.84+.25*power),gain:(asset?base.gain*(e.skill==='S11'?1:.79):base.gain)*air};
  }
  if(e.skill==='M15'&&e.phase==='chain')return {...base,rate:base.rate!*(1+.055*(e.ordinal??0))};
  if(['field','chain'].includes(e.phase)||e.skill==='M13'&&e.phase==='hit')return base;
  if(p.family==='qi'&&(e.phase==='hit'||e.phase==='burst'))return {...base,rate:rate*(base.rate??1),eq:'lowpass',hz:hz*(.83+rank*.28),tail:e.phase==='hit'?.26:tail+.1};
  if(e.skill==='O13'&&e.phase==='hit')return base;
  if(e.phase==='hit'&&p.branch==='summon')return {...base,rate,eq:'bandpass',hz:hz*.48,tail:.26};
  if(e.phase==='hit'&&p.branch==='curse')return {...base,asset:'curse_attach',rate,tail:.29};
  if(e.phase==='hit'&&p.branch==='blade')return {...base,asset:'blade_launch',rate:rate*.92,eq:'highpass',hz:470+rank*260,tail:.29};
  if(e.phase==='hit'&&p.family==='sword'){
    // 여러 번 베는 검술은 칼마다 실린 힘만큼 소리도 낮고 무거워진다.
    const step=heftStep(e);
    return {...base,rate:rate*.96*step,gain:base.gain*heftGain(e),eq:'lowpass',hz:hz*(.86+rank*.23),tail:.45/step};
  }
  if(e.phase==='burst'&&p.family==='spirit')return {...base,rate:rate*.85,eq:'lowpass',hz:hz*.75,tail:.55};
  if(e.phase==='plant'||e.phase==='trigger')return {...base,rate,eq:'lowpass',hz:hz+rank*1100,tail:e.phase==='plant'?.32:.67};
  return base;
}
const ribbon=sound('draft',.115,'loop',1,'air.silk',{eq:'bandpass',hz:1080,rate:.86});
const rim=sound('draft',.093,'loop',1,'air.jar',{eq:'lowpass',hz:760,rate:.74});
const edge=sound('draft',.1,'loop',1,'air.edge',{eq:'highpass',hz:2410,rate:1.12});
const wind=sound('draft',.079,'loop',1,'air.arrow',{eq:'highpass',hz:1720,rate:1});
for(const [id,p] of Object.entries(PLAYER_SKILL_AUDIO)){
  if(p.family==='bow'&&id!=='A10')p.events.flight??=wind;
  if(p.family==='blade'&&id!=='S14')p.events.flight=edge;
  if(p.family==='spirit'&&id!=='O15')p.events.flight=ribbon;
  if(p.family==='gourd'||p.family==='stake')p.events.flight=rim;
  if(p.branch==='wave'&&id!=='M14')p.events.flight=ribbon;
}
function accent(ids:string[],phase:SkillAudioPhase,asset:string,gain:number,tone:Tone){
  const rule=sound(asset,gain,'cast',2,ids[0]+'.'+phase,tone);
  for(const id of ids)PLAYER_SKILL_AUDIO[id].events[phase]=rule;
}
accent(['M02','M04','M05','M06','M13'],'fracture','pottery',.54,{rate:.91,tail:.43});
accent(['A06'],'recover','heal',.29,{rate:1.19,tail:.34});
accent(['A99'],'execute','arrow_block',.45,{rate:.85,tail:.29});
accent(['A08'],'split','shale',.65,{rate:1.14,tail:.33});
accent(['A03'],'chain','bow_release',.33,{rate:1.1,tail:.13});
accent(['A02','S09'],'pierce','arrow_block',.32,{rate:1.2,tail:.15});
// 살을 지나는 실. 걸린 몸마다 얇게 한 번씩 베인다.
PLAYER_SKILL_AUDIO.O13.events.hit=sound('sword_hit',.60,'contact',2,'thread.hit',{rate:1.12,eq:'lowpass',hz:4100,tail:.34});
accent(['O13'],'pierce','sword_swing',.50,{rate:1.46,eq:'highpass',hz:880,tail:.24});
accent(['O02'],'pierce','spirit_depart',.32,{rate:1.24,tail:.21});
accent(['O03'],'reverse','spirit_depart',.39,{rate:.81,tail:.45});
accent(['O05'],'return','gasp',.36,{rate:.76,tail:.4});
// 두 날이 한 몸에서 맞물리는 순간.
accent(['S11'],'converge','sword_hit',.62,{rate:1.34,eq:'highpass',hz:1200,tail:.3});
accent(['S12'],'revolve','sword_swing',.36,{rate:1.09,tail:.32});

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
    return {hz:base.hz!*(1+.25*rank),db:(base.db??0)+.7*rank,tail:base.tail!*(.8+.3*charge)};
  }
  if(e.phase==='flight'){
    const [rate,,hz]=GESTURES[e.skill],rank=(bounded(e.rank,1,8)-1)/7;
    return {rate:(base.rate??1)*(.79+.48*bounded((e.speed??0)/22,0,1))*(.8+.2*rate),
      hz:base.hz!*(.66+.28*rank+.44*hz/8700)};
  }
  if(base.asset==='bow_hit'){
    if(e.targetKind&&/^(binding|funeral_bier|empty_bier|refuge_gate)/.test(e.targetKind))
      return {eq:'highpass',hz:290,tail:.20};
    if(e.skill==='A05')return {eq:'lowshelf',hz:340,db:1.2*bounded((e.speed??0)/16,0,1)};
  }
  return undefined;
}
export function skillAudioCue(e:SkillAudioSignal){
  const p=PLAYER_SKILL_AUDIO[e.skill];
  if(!p)return null;
  const rule=ruleFor(p,e.phase,e.autonomous);
  if(!rule)return null;
  const source=SFX_RECIPES[rule.recipe];
  if(!source)return null;
  const base=contour(e,p,source);
  // Keep the attack's own transient on ordinary flesh and explosion signatures.
  // Other contacts substitute one material sample, never an additive per-victim layer.
  const guard=e.material==='guard';
  const model=e.phase==='hit'?e.targetKind:e.phase==='block'&&e.material&&
    /wood|support|metal|steel/i.test(e.material)?e.material:undefined;
  if(model&&rule.policy!=='single'&&(guard||surfaceOf(model)!=='flesh')){
    const target=targetCue(model,p.branch,guard);
    const style=GESTURES[e.skill];
    const attack=expression(e,base);
    return {...rule,...target,rate:target.rate!*(base.rate??1),tail:target.tail!*(.75+.56*style[1])/(p.family==='sword'?heftStep(e):1),...(attack?.eq&&surfaceOf(model)==='hide'?attack:{}),family:'contact',gain:target.gain*(e.autonomous?.78:1)*(p.family==='sword'?heftGain(e):1)};
  }
  const {asset}=base;
  let gain=base.gain;
  if(e.autonomous&&e.phase==='launch')gain=e.sourceKind==='sew'?.92:.55;
  if(e.autonomous&&e.phase==='hit'&&rule.policy!=='single')gain=.6;
  if(e.phase==='block'&&p.family==='bow'&&['wood','support','wetWood'].includes(e.material||''))gain=.45;
  return {...rule,...base,...expression(e,base),gain:gain*trimGain(SKILL_AUDIO_TRIM_DB[asset]),family:asset==='sodan_release'?'bell':p.family};
}
export function skillAudioAssets(skill:string){
  const p=PLAYER_SKILL_AUDIO[skill];
  if(!p)return [];
  const names=new Set(Object.values(CHARGE_RECIPES[p.charge]));
  if(p.family==='spirit'){names.add('bow_release');names.add('fire_hit');}
  const asset=GESTURES[skill][3];if(asset)names.add(asset);
  for(const phase of Object.keys(p.events) as SkillAudioPhase[])for(const automatic of [false,true]){
    const rule=ruleFor(p,phase,automatic);
    if(rule&&!SFX_RECIPES[rule.recipe].asset.startsWith('synth:'))names.add(SFX_RECIPES[rule.recipe].asset);
  }
  return [...names];
}
