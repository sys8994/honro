import type {ExistenceVector,Unit} from './types';

/**
 * MONSTER-CORE canon: the only source of monster and allied NPC combat stats.
 *
 * A unit's stats are exactly `monsterStats(kind, level)`. Balance changes are
 * made here, either on a kind's Lv.1 base (`hp`, `attack`) or on the shared
 * growth curve (`MONSTER_GROWTH`). There is no other multiplier: difficulty,
 * stage, placement id, size, elite flag and save revision never scale stats.
 * An elite is the same kind authored one level higher.
 */
export type HitZone='A'|'B'|'C';
export interface HitZoneRule{
  zone:Exclude<HitZone,'A'>;
  /** Short Korean label for the info card and feedback. */
  label:string;
  /** Minimum cosine between the target's facing and the direction to the attacker. */
  front?:number;
  /** Largest |cosine| between facing and attacker: only the two sides count (an axle hub). */
  flank?:number;
  /** Contact height band, as a fraction of the body height measured from the feet. */
  band?:readonly [number,number];
  /** A solid contact here throws the body out of step: it loses its next action. */
  stagger?:true;
  /** Optional per-kind override of the zone's common multiplier. */
  scale?:number;
}
export interface MonsterKind{
  name:string;
  /** hostile kinds are spawnable monsters; ally kinds are allied NPCs; boss kinds are authored templates. */
  side:'hostile'|'boss'|'ally';
  hp:number;
  attack:number;
  existence:ExistenceVector;
  /** XP share inside the stage's fixed combat XP budget (progression only, never a stat). */
  xp:number;
  /** Skill rank growth: 1 + floor((L-1)/rankEvery), capped at rankMax. */
  rankEvery:number;
  rankMax:number;
  zones?:readonly HitZoneRule[];
  /** Presentation and AI identity of spawnable kinds. */
  role?:string;look?:string;variant?:string;cls?:'archer'|'mage'|'knight'|'occultist';skills?:readonly string[];
  h?:number;r?:number;flying?:boolean;intent?:string;
  /** MONSTER-CORE M2: the real skill each telegraphed pattern move releases. Looked up by move, then
   * shape, then lane/area. Support moves (merge, omen, repair) release no skill and deal no damage. */
  moves?:PatternMoves;
  /** Independent species: the kind itself is the unit's AI pattern and species identity (M3.1). */
  species?:true;
  /** Telegraphed effect skill this kind owns wherever it stands (enemyEffects). */
  effect?:'HSH02'|'HWD02';
  /** Ground budget per turn and pace in map units; the common 550 / 290 where absent. */
  move?:number;walk?:number;
  /** A living person: named and led like a chapter's head, and brought down alive, never killed. */
  living?:true;
  /** A chapter's head that can be killed: it acts alone and its order is not broken by a scratch. */
  leader?:true;
  /** Leads his fight as a leader does, without an act boss's place in the order. */
  chief?:true;
}
export type PatternMoves=Readonly<{lane:string;area:string}&Partial<Record<'knot'|'push'|'tremor'|'wail'|'order',string>>>;
const v=(form:number,qi:number,soul:number):ExistenceVector=>({form,qi,soul});

export const MONSTER_GROWTH=Object.freeze({hp:.20,attack:.10});
export const ZONE_SCALE:Readonly<Record<HitZone,number>>=Object.freeze({A:1,B:1.5,C:.6});
export const MONSTER_LEVEL_MAX=30;

const WARDEN_MOVES:PatternMoves={lane:'HWD01',area:'HWD01',push:'HWD02',tremor:'HWD02'};
const MOURNER_MOVES:PatternMoves={lane:'HMO02',area:'HMO02',wail:'HMO01'};
const face:HitZoneRule={zone:'B',label:'얼굴',front:.35,band:[.54,.90]};
const timber:HitZoneRule={zone:'C',label:'두꺼운 정면 목재',front:0};
const hostile=(row:Omit<MonsterKind,'side'|'rankEvery'|'rankMax'>):MonsterKind=>({side:'hostile',rankEvery:3,rankMax:4,...row});
const boss=(row:Omit<MonsterKind,'side'>):MonsterKind=>({side:'boss',...row});
/** Allied NPC loadouts are canon: [single, area] for casters, [blade, sword wave] for fighters. */
const BLADE=['LS01','LS09'],DAOIST=['LM01','LM06'],MEDIUM=['LO09','LO10'],RITE=['LM01'];
const ally=(name:string,hp:number,attack:number,skills:readonly string[]):MonsterKind=>({name,side:'ally',hp,attack,skills,existence:v(1,1,.88),xp:0,rankEvery:2,rankMax:4});

export const MONSTER_KINDS:Readonly<Record<string,MonsterKind>>=Object.freeze({
  ghost:hostile({name:'떠도는 혼',role:'fire',look:'ghost',cls:'occultist',skills:['HGS01','HGS02'],h:105,r:21,intent:'망자의 한숨',
    hp:88,attack:.403,existence:v(.60,.65,1.20),xp:1,moves:{lane:'HGS01',area:'HGS02'}}),
  shade:hostile({name:'매듭진 수의귀',role:'ice',look:'shade',cls:'occultist',skills:['HSH01','HSH02'],h:115,r:22,intent:'수의가시와 매듭실',
    hp:99,attack:.357,existence:v(.68,.80,1.15),xp:1.15,moves:{lane:'HSH01',area:'HSH01',knot:'HSH02'}}),
  hound:hostile({name:'들린 산개',role:'leaper',look:'beast',variant:'hound',cls:'knight',skills:['HBM01'],h:88,r:32,intent:'접근 후 깨물기',
    hp:96,attack:.46,existence:v(1,.72,.48),xp:1,moves:{lane:'HBM01',area:'HBM01'}}),
  boar:hostile({name:'들린 멧돼지',role:'leaper',look:'beast',variant:'boar',cls:'knight',skills:['HBM02'],h:108,r:41,intent:'몸을 낮춘 뒤 짧은 돌진',
    hp:182,attack:.7,existence:v(.96,.72,.46),xp:1,moves:{lane:'HBM02',area:'HBM02'}}),
  stag:hostile({name:'들린 숫사슴',role:'leaper',look:'beast',variant:'stag',cls:'knight',skills:['HBM03'],h:116,r:38,intent:'뿔을 낮춘 뒤 들이받기',
    hp:138,attack:.592,existence:v(1,.78,.52),xp:1,moves:{lane:'HBM03',area:'HBM03'}}),
  bat:hostile({name:'들린 산박쥐',role:'storm',look:'bat',cls:'mage',skills:['HBT01','HBT02'],h:66,r:28,flying:true,intent:'초음파와 반향',
    hp:50,attack:.273,existence:v(1.15,.76,.60),xp:.68,moves:{lane:'HBT02',area:'HBT01'}}),
  crow:hostile({name:'들린 까마귀',role:'bow',look:'crow',cls:'archer',skills:['HCW01','HCW02'],h:80,r:33,flying:true,intent:'썩은깃과 검은깃비',
    hp:61,attack:.345,existence:v(1.15,.78,.60),xp:.78,moves:{lane:'HCW01',area:'HCW02'}}),
  human:hostile({name:'들린 사람',role:'bow',look:'human',cls:'archer',skills:['LA01','LA02'],h:91,r:21,intent:'불규칙한 사격',
    hp:116,attack:.537,existence:v(1,.72,.52),xp:1,moves:{lane:'LA01',area:'LA02'}}),
  lantern:hostile({name:'혼을 삼킨 등불',role:'fire',look:'lantern',cls:'occultist',skills:['HLN01','HLN02'],h:92,r:25,flying:true,intent:'혼불과 혼무',
    hp:77,attack:.345,existence:v(.65,.68,1.22),xp:.80,moves:{lane:'HLN01',area:'HLN02'}}),
  warden:hostile({name:'들린 장승',role:'guard',look:'warden',cls:'knight',skills:['HWD01','HWD02'],h:146,r:32,intent:'장승못과 터줏바람',
    hp:231,attack:.578,existence:v(.88,.95,.55),xp:1.6,zones:[face,timber],moves:WARDEN_MOVES}),
  mourner:hostile({name:'들린 상두꾼',role:'leaper',look:'mourner',cls:'knight',skills:['HMO01','HMO02'],h:120,r:26,intent:'곡소리와 상여추',
    hp:143,attack:.304,existence:v(.78,.82,.90),xp:1.45,moves:MOURNER_MOVES}),
  // MONSTER-CORE M3-A3: Act 1 independent species. Model, motion, HPX and pattern rules are shared by key;
  // they release existing spirit skills (그슨대 상여그늘, 도깨비불 혼불방울·혼무씨, 점복무녀 봉혼부·연쇄원한).
  geuseundae:hostile({name:'그슨대',species:true,role:'leaper',look:'geuseundae',cls:'occultist',skills:['HGS02'],h:118,r:30,intent:'가까운 동행 앞에서 부푼다 · 헛손질 뒤 작아진다',
    hp:170,attack:.52,existence:v(.88,.75,.80),xp:1.4,moves:{lane:'HGS02',area:'HGS02'}}),
  dokkaebibul:hostile({name:'도깨비불',species:true,role:'fire',look:'dokkaebibul',cls:'occultist',skills:['HLN01','HLN02'],h:80,r:24,intent:'가까운 불씨끼리 합체하려 든다 · 준비 중에 끊을 수 있다',
    hp:72,attack:.40,existence:v(.22,.86,1.14),xp:.8,moves:{lane:'HLN01',area:'HLN02'}}),
  muyeo:hostile({name:'점복무녀',species:true,role:'fire',look:'muyeo',cls:'occultist',skills:['LO09','LO10'],h:92,r:21,intent:'동행을 지목하고 동료를 유도한다 · 준비 중 직접 공격으로 끊을 수 있다',
    hp:124,attack:.48,existence:v(.75,1.05,.75),xp:1.4,moves:{lane:'LO09',area:'LO10'}}),
  // Act 2. The mine's own things. A rolling mass follows the lane it showed and only a wall, a slope or
  // its own friction stops it; whatever it meets on the way is struck, its own side as well.
  picks:hostile({name:'곡괭이귀',role:'leaper',look:'picks',variant:'picks',cls:'knight',skills:['H2PICK'],h:96,r:24,intent:'짧게 내딛어 곡괭이를 찍는다',
    hp:124,attack:.56,existence:v(1,.78,.58),xp:1.05,moves:{lane:'H2PICK',area:'H2PICK'}}),
  minecart:hostile({name:'들린 수레',species:true,role:'leaper',look:'minecart',cls:'knight',skills:['H2CART'],h:112,r:43,intent:'보고 있는 쪽으로 곧게 내달린다',
    hp:168,attack:.62,existence:v(.98,.72,.45),xp:1.2,moves:{lane:'H2CART',area:'H2CART'}}),
  waterwheel:hostile({name:'들린 수차',species:true,role:'leaper',look:'waterwheel',cls:'knight',skills:['H2WATER'],h:236,r:58,intent:'느리게 굴러와 무게로 밀어낸다',move:260,walk:150,
    hp:220,attack:.66,existence:v(.94,.83,.48),xp:1.9,moves:{lane:'H2WATER',area:'H2WATER'},
    zones:[{zone:'B',label:'굴대',flank:.75,band:[.34,.66],stagger:true},{zone:'C',label:'젖은 바퀴테'}]}),
  stoneLantern:hostile({name:'석등귀',species:true,role:'fire',look:'stoneLantern',cls:'occultist',skills:['H2STONE'],h:158,r:32,intent:'불씨를 높이 던진다',move:260,walk:170,
    hp:190,attack:.50,existence:v(.65,.95,.82),xp:1.5,moves:{lane:'H2STONE',area:'H2STONE'},
    zones:[{zone:'B',label:'화창',band:[.56,.82]},{zone:'C',label:'돌기둥',band:[0,.5]}]}),
  resonance:hostile({name:'울림',species:true,role:'leaper',look:'resonance',cls:'occultist',skills:['H2RESONANCE'],h:104,r:22,intent:'둘레의 모든 것을 밀어낸다',
    hp:78,attack:.30,existence:v(.45,.40,1.20),xp:.9,moves:{lane:'H2RESONANCE',area:'H2RESONANCE'}}),
  // Chapter 18. A living man who only holds, pulls and shuts off; the fight ends when he can no longer stand.
  keeper:hostile({name:'종지기 유헌',species:true,living:true,chief:true,role:'fire',look:'keeper',cls:'occultist',skills:['H2KEEPER','HSH02'],effect:'HSH02',h:104,r:22,intent:'검은 줄로 끌어당기고 길을 막는다',
    hp:1150,attack:1.75,existence:v(.77,1.04,.75),xp:5,moves:{lane:'H2KEEPER',area:'H2KEEPER',knot:'HSH02'}}),
  // Act 3. The company that shut the valley and never stood down: armour with nobody in it. A shield covers
  // whatever comes at it from the front until the bearer has rushed and lost his footing.
  sealGuard:hostile({name:'봉문군 방패',species:true,role:'guard',look:'sealGuard',cls:'knight',skills:['H3SHIELD'],h:112,r:27,intent:'방패로 가리고 섰다가 밀고 들어온다 · 헛친 뒤에는 앞이 빈다',walk:240,
    hp:176,attack:.56,existence:v(.92,.80,.78),xp:1.35,moves:{lane:'H3SHIELD',area:'H3SHIELD'},zones:[{zone:'C',label:'방패',front:.45,scale:.45}]}),
  sealArcher:hostile({name:'봉문군 궁수',species:true,role:'bow',look:'sealArcher',cls:'archer',skills:['LA01','LA02'],h:104,r:21,intent:'담 너머로 높이 쏘고 한 걸음 물러선다',
    hp:104,attack:.52,existence:v(.95,.78,.80),xp:1.1,moves:{lane:'LA01',area:'LA02'}}),
  ledgerGhost:hostile({name:'장부귀',species:true,role:'fire',look:'ledgerGhost',cls:'occultist',skills:['HSH01','HGS02'],h:100,r:21,intent:'방금 쓴 기예를 받아 적어 막는다',
    hp:98,attack:.40,existence:v(.55,.95,1.10),xp:1.2,moves:{lane:'HSH01',area:'HGS02'}}),
  drowned:hostile({name:'물에 묶인 이',species:true,role:'leaper',look:'drowned',cls:'occultist',skills:['H3ROPE'],h:100,r:22,intent:'젖은 줄로 제 쪽에 끌어당긴다',
    hp:138,attack:.50,existence:v(.80,.90,.95),xp:1.2,moves:{lane:'H3ROPE',area:'H3ROPE'}}),
  // Chapter 29. The officer who still holds the sluice.
  taerok:hostile({name:'한태록',species:true,leader:true,role:'guard',look:'taerok',cls:'knight',skills:['H3GLAIVE','LA02'],h:140,r:30,intent:'궁수에게 쏠 자리를 가리킨다 · 활이 끊기면 직접 벤다',
    hp:1180,attack:1.62,existence:v(.85,.90,.85),xp:5,moves:{lane:'H3GLAIVE',area:'LA02',order:'LA02'},
    zones:[{zone:'B',label:'빈 투구',front:.1,band:[.80,1]},{zone:'C',label:'가슴받이',front:.35,band:[.30,.80],scale:.75}]}),
  // Act 4. What the tide leaves on the shore and lifts off it again. The crab only ever shoves: where one
  // stands when it does decides everything. The lamp draws whoever stays under its light.
  mudCrab:hostile({name:'들린 농게',species:true,role:'leaper',look:'mudCrab',variant:'mudCrab',cls:'knight',skills:['H4CLAW'],h:84,r:36,intent:'큰 집게를 치켜들고 물 쪽으로 밀어붙인다',
    hp:158,attack:.52,existence:v(.96,.72,.50),xp:1.15,moves:{lane:'H4CLAW',area:'H4CLAW'},
    zones:[{zone:'C',label:'큰 집게',front:.45,scale:.55},{zone:'B',label:'다리 마디',flank:.70}]}),
  seaLamp:hostile({name:'물등불',species:true,role:'fire',look:'seaLamp',cls:'occultist',skills:['HLN01','HLN02'],h:88,r:24,flying:true,intent:'빛이 닿은 자리로 끌어모은다',
    hp:84,attack:.36,existence:v(.50,.66,1.22),xp:.9,moves:{lane:'HLN01',area:'HLN02'}}),
  // Chapter 37. He put the wick round whoever came near his lamp, and the ladle to whoever would not leave.
  lampKeeper:hostile({name:'불 꺼진 등지기',species:true,leader:true,role:'guard',look:'lampKeeper',variant:'lampKeeper',cls:'knight',skills:['H4LADLE','H4WICK'],h:184,r:36,intent:'심지를 감아 끌어온다 · 가까우면 국자로 쓸어 밀어낸다',walk:190,
    hp:1180,attack:1.95,existence:v(.80,.86,1.02),xp:5.5,moves:{lane:'H4WICK',area:'H4LADLE'},
    zones:[{zone:'B',label:'식은 등접시',front:.10,band:[.80,1]},{zone:'C',label:'겹겹이 드리운 심지',front:.35,band:[.25,.80],scale:.72}]}),
  // Chapter 39. No creature: a hull and the nets that were never let go.
  netGhost:hostile({name:'그물귀',species:true,leader:true,role:'guard',look:'netGhost',variant:'netGhost',cls:'knight',skills:['H4BOW','H4NET'],h:210,r:58,intent:'그물을 던져 끌어온다 · 가까우면 뱃머리를 내리찍는다',move:300,walk:120,
    hp:1420,attack:1.55,existence:v(.86,.92,.90),xp:6,moves:{lane:'H4NET',area:'H4BOW'},
    zones:[{zone:'B',label:'벌어진 뱃전',flank:.62,band:[.30,.80]},{zone:'C',label:'뱃머리',front:.50,scale:.65}]}),
  // Authored named enemies. Their look and patterns live in their templates.
  naruWarden:boss({name:'침수된 나루장승',skills:['HWD01','HWD02'],hp:550,attack:1.9,existence:v(.88,.95,.55),xp:3.2,rankEvery:3,rankMax:4,zones:[face,timber],moves:WARDEN_MOVES}),
  bridgeWarden:boss({name:'부러진 교각귀',skills:['HWD01','HWD02'],hp:660,attack:2.07,existence:v(.88,.95,.55),xp:3.2,rankEvery:3,rankMax:4,zones:[face,{...timber,scale:.8}],moves:WARDEN_MOVES}),
  bier:boss({name:'빈 상여',skills:['HMO01','HMO02'],hp:810,attack:2.2,existence:v(.83,.94,.48),xp:5,rankEvery:3,rankMax:1,moves:MOURNER_MOVES}),
  sodan:boss({name:'소단',skills:['LO01','LO09','LO10'],hp:1500,attack:2.5,existence:v(.72,1.02,.75),xp:5,rankEvery:2,rankMax:5,moves:{lane:'LO10',area:'LO10'}}),
  // Allied NPCs share the same growth curve. M3: bases of the Act 1 allies were raised so that the
  // slower HP growth (.30 -> .20) keeps their HP at the levels they appear (e.g. 협력 소단 L11 1100).
  'ally-guard':ally('동맹 경비',624,1.164,BLADE),'ally-porter':ally('동맹 짐꾼',352,.841,BLADE),'ally-healer':ally('동맹 치유',295,.439,RITE),
  'ally-refugee':ally('피란민',240,.1,BLADE),
  'ally-scout':ally('동맹 척후',469,.905,BLADE),'ally-archer':ally('동맹 궁수',469,.905,BLADE),'ally-ritualist':ally('동맹 의례',469,.83,RITE),
  'ally-daoist':ally('동맹 도사',558,1.17,DAOIST),'ally-medium':ally('동맹 무당',152,.67,MEDIUM),
  'npc-damheo':ally('담허',401,.988,DAOIST),'npc-hwigyeom':ally('휘겸',706,1.272,BLADE),'npc-sodan':ally('소단',367,.778,MEDIUM)
});

export function monsterKind(id:string):MonsterKind{
  const kind=MONSTER_KINDS[id];
  if(!kind)throw Error(`MONSTER-CORE: unknown kind ${id}`);
  return kind;
}
/** A living person among the hostiles (never killed by the party). */
export function livingKind(u:Unit){return !!(u.monsterKind&&MONSTER_KINDS[u.monsterKind]?.living);}
/** Bodies with a stagger zone answer to that place alone: nothing else breaks their step. */
export function staggerKind(u:Unit){return !!(u.monsterKind&&MONSTER_KINDS[u.monsterKind]?.zones?.some(z=>z.stagger));}
export function validMonsterLevel(level:unknown):level is number{
  return Number.isInteger(level)&&(level as number)>=1&&(level as number)<=MONSTER_LEVEL_MAX;
}
export function monsterStats(id:string,level:number){
  const kind=monsterKind(id);
  if(!validMonsterLevel(level))throw Error(`MONSTER-CORE: ${id} needs an integer level 1-${MONSTER_LEVEL_MAX}, got ${level}`);
  const n=level-1;
  return {hp:Math.round(kind.hp*(1+MONSTER_GROWTH.hp*n)),attack:kind.attack*(1+MONSTER_GROWTH.attack*n),
    rank:Math.max(1,Math.min(kind.rankMax,1+Math.floor(n/kind.rankEvery)))};
}
export const monsterXpWeight=(id:string,elite=false)=>monsterKind(id).xp*(elite?1.25:1);
/** Fresh construction only. Saved battles keep their turn state. */
export function applyMonsterStats(u:Unit,id:string,level:number){
  const s=monsterStats(id,level),kind=MONSTER_KINDS[id];
  Object.assign(u,{monsterKind:id,level,hp:s.hp,maxHp:s.hp,attack:s.attack,armor:0,honroXpWeight:monsterXpWeight(id,u.elite)});
  u.ranks={};
  for(const skill of u.loadout)u.ranks[skill]=s.rank;
  return u;
}

export type HitDelivery='direct'|'wave'|'area'|'none';
export interface HitGeometry{delivery:HitDelivery;/** 0 feet .. 1 crown */height?:number;/** cos(facing, direction to attacker) */front?:number;exposed?:boolean}
export interface HitZoneResult{zone:HitZone;scale:number;label?:string;stagger?:boolean}
const A_ZONE:HitZoneResult=Object.freeze({zone:'A',scale:1});
/** One zone and one multiplier per damage event.
 * direct contact: A/B/C. directional wave: C only. diffuse area: A (or full-body C). DOT, environment: A. */
/** MONSTER-CORE §11.4: delivery follows what the skill physically is, never its HPX impulse family.
 * Curses, summons and ritual stakes are non-physical; waves and blade crescents reach a body only as
 * directional fronts; gourds, blasts and breaths are diffuse; everything else is a real contact only
 * when its caller reports one. No skill and no contact (DOT, conditions, environment) is neutral. */
const WAVE_MODES=new Set(['qiPulse','waveArc','waveBounce','waveTriangle','waveRing','waveBagua','bladeMoon','bladePierce',
  'bladeOrbit','bladeBurst','crescent','twinCrescent','groundwave','honroSonic','honroWardGust','honroEarthRoar']);
const DIFFUSE_MODES=new Set(['gourdIce','gourdThunder','gourdSky','gourdFire','gourdBurst','stakeBlast','blast','cluster','frost',
  'lightning','marker','quake','firetrail','shatter','resonate','emberOrb','frostOrb','stormOrb','arcaneJudgment','spiritConverge',
  'honroDeadBreath','honroFuneralShade','honroMistSeed','honroFeatherBurst','honroMournerWail','honroBierWeight']);
const RITUAL_MODES=new Set(['stakePull','stakeGate','stakeHeal','stakeSeal','nightParade','mark']);
export function skillDelivery(mode:string|undefined,direct:boolean):HitDelivery{
  if(!mode)return direct?'direct':'none';
  if(RITUAL_MODES.has(mode)||mode.startsWith('curse')||mode.startsWith('summon'))return 'none';
  if(WAVE_MODES.has(mode))return 'wave';
  if(DIFFUSE_MODES.has(mode))return 'area';
  return direct?'direct':'area';
}
export function hitZoneFor(u:Unit,geometry:HitGeometry):HitZoneResult{
  const rules=u.monsterKind?MONSTER_KINDS[u.monsterKind]?.zones:undefined;
  if(!rules||geometry.delivery==='none')return A_ZONE;
  for(const rule of rules){
    // Diffuse delivery is A unless the kind is protected all over (a C rule with no facing or band).
    if(geometry.delivery==='area'&&(rule.zone!=='C'||rule.front!==undefined||rule.band))continue;
    if(rule.zone==='B'&&geometry.delivery!=='direct')continue;
    if(rule.zone==='C'&&geometry.exposed)continue;
    if(rule.front!==undefined&&!(geometry.front!==undefined&&geometry.front>=rule.front))continue;
    if(rule.flank!==undefined&&!(geometry.front!==undefined&&Math.abs(geometry.front)<=rule.flank))continue;
    if(rule.band&&!(geometry.height!==undefined&&geometry.height>=rule.band[0]&&geometry.height<=rule.band[1]))continue;
    return {zone:rule.zone,scale:rule.scale??ZONE_SCALE[rule.zone],label:rule.label,...(rule.stagger?{stagger:true}:null)};
  }
  return A_ZONE;
}
/** Info-card lines generated from the same rules used by hitZoneFor. */
export function hitZoneLines(u:Unit):string[]{
  const rules=u.monsterKind?MONSTER_KINDS[u.monsterKind]?.zones:undefined;
  return (rules||[]).map(rule=>{
    const pct=Math.round(((rule.scale??ZONE_SCALE[rule.zone])-1)*100);
    return rule.zone==='B'?`약점 · ${rule.label}: 직접 적중 피해 +${pct}%`:`보호 부위 · ${rule.label}: 피해 ${pct}%`;
  });
}
