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
  /** Contact height band, as a fraction of the body height measured from the feet. */
  band?:readonly [number,number];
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
}
const v=(form:number,qi:number,soul:number):ExistenceVector=>({form,qi,soul});

export const MONSTER_GROWTH=Object.freeze({hp:.55,attack:.25});
export const ZONE_SCALE:Readonly<Record<HitZone,number>>=Object.freeze({A:1,B:1.5,C:.6});
export const MONSTER_LEVEL_MAX=30;

const face:HitZoneRule={zone:'B',label:'얼굴',front:.35,band:[.54,.90]};
const timber:HitZoneRule={zone:'C',label:'두꺼운 정면 목재',front:0};
const hostile=(row:Omit<MonsterKind,'side'|'rankEvery'|'rankMax'>):MonsterKind=>({side:'hostile',rankEvery:3,rankMax:4,...row});
const boss=(row:Omit<MonsterKind,'side'>):MonsterKind=>({side:'boss',...row});
const ally=(name:string,hp:number,attack:number):MonsterKind=>({name,side:'ally',hp,attack,existence:v(1,1,.88),xp:0,rankEvery:2,rankMax:4});

export const MONSTER_KINDS:Readonly<Record<string,MonsterKind>>=Object.freeze({
  ghost:hostile({name:'떠도는 혼',role:'fire',look:'ghost',cls:'occultist',skills:['HGS01','HGS02'],h:105,r:21,intent:'망자의 한숨',
    hp:82,attack:.42,existence:v(.60,.65,1.20),xp:1}),
  shade:hostile({name:'매듭진 수의귀',role:'ice',look:'shade',cls:'occultist',skills:['HSH01','HSH02'],h:115,r:22,intent:'수의가시와 매듭실',
    hp:98,attack:.47,existence:v(.68,.80,1.15),xp:1.15}),
  hound:hostile({name:'들린 산개',role:'leaper',look:'beast',variant:'hound',cls:'knight',skills:['HBM01'],h:88,r:32,intent:'접근 후 깨물기',
    hp:80,attack:.39,existence:v(1,.72,.48),xp:1}),
  boar:hostile({name:'들린 멧돼지',role:'leaper',look:'beast',variant:'boar',cls:'knight',skills:['HBM02'],h:108,r:41,intent:'몸을 낮춘 뒤 짧은 돌진',
    hp:80,attack:.41,existence:v(.96,.72,.46),xp:1}),
  stag:hostile({name:'들린 숫사슴',role:'leaper',look:'beast',variant:'stag',cls:'knight',skills:['HBM03'],h:116,r:38,intent:'뿔을 낮춘 뒤 들이받기',
    hp:80,attack:.41,existence:v(1,.78,.52),xp:1}),
  bat:hostile({name:'들린 산박쥐',role:'storm',look:'bat',cls:'mage',skills:['HBT01','HBT02'],h:66,r:28,flying:true,intent:'초음파와 반향',
    hp:46,attack:.43,existence:v(1.15,.76,.60),xp:.68}),
  crow:hostile({name:'들린 까마귀',role:'bow',look:'crow',cls:'archer',skills:['HCW01','HCW02'],h:80,r:33,flying:true,intent:'썩은깃과 검은깃비',
    hp:50,attack:.43,existence:v(1.15,.78,.60),xp:.78}),
  human:hostile({name:'들린 사람',role:'bow',look:'human',cls:'archer',skills:['A01','A02'],h:91,r:21,intent:'불규칙한 사격',
    hp:82,attack:.38,existence:v(1,.72,.52),xp:1}),
  lantern:hostile({name:'혼을 삼킨 등불',role:'fire',look:'lantern',cls:'occultist',skills:['HLN01','HLN02'],h:92,r:25,flying:true,intent:'혼불과 혼무',
    hp:65,attack:.43,existence:v(.65,.68,1.22),xp:.80}),
  warden:hostile({name:'들린 장승',role:'guard',look:'warden',cls:'knight',skills:['HWD01','HWD02'],h:146,r:32,intent:'장승못과 터줏바람',
    hp:142,attack:.31,existence:v(.88,.95,.55),xp:1.6,zones:[face,timber]}),
  mourner:hostile({name:'들린 상두꾼',role:'leaper',look:'mourner',cls:'knight',skills:['HMO01','HMO02'],h:120,r:26,intent:'곡소리와 상여추',
    hp:110,attack:.40,existence:v(.78,.82,.90),xp:1.45}),
  // Authored named enemies. Their look and patterns live in their templates.
  naruWarden:boss({name:'침수된 나루장승',hp:1214,attack:.383,existence:v(.88,.95,.55),xp:3.2,rankEvery:3,rankMax:4,zones:[face,timber]}),
  bridgeWarden:boss({name:'부러진 교각귀',hp:537,attack:1.218,existence:v(.88,.95,.55),xp:3.2,rankEvery:3,rankMax:4,zones:[face,{...timber,scale:.8}]}),
  bier:boss({name:'빈 상여',hp:578,attack:.523,existence:v(.83,.94,.48),xp:5,rankEvery:3,rankMax:1}),
  sodan:boss({name:'소단',hp:1038,attack:.965,existence:v(.72,1.02,.75),xp:5,rankEvery:2,rankMax:5}),
  // Allied NPCs share the same growth curve.
  'ally-guard':ally('동맹 경비',416,1.08),'ally-porter':ally('동맹 짐꾼',272,.74),'ally-healer':ally('동맹 치유',164,.386),
  'ally-scout':ally('동맹 척후',357,.84),'ally-archer':ally('동맹 궁수',357,.84),'ally-ritualist':ally('동맹 의례',357,.77),
  'ally-daoist':ally('동맹 도사',425,1.085),'ally-medium':ally('동맹 무당',116,.622),
  'npc-damheo':ally('담허',267,.917),'npc-hwigyeom':ally('휘겸',471,1.18),'npc-sodan':ally('소단',116,.622)
});

export function monsterKind(id:string):MonsterKind{
  const kind=MONSTER_KINDS[id];
  if(!kind)throw Error(`MONSTER-CORE: unknown kind ${id}`);
  return kind;
}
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
/** Fresh construction only. Saved battles keep their turn state. */
export function applyMonsterStats(u:Unit,id:string,level:number){
  const s=monsterStats(id,level),kind=MONSTER_KINDS[id];
  Object.assign(u,{monsterKind:id,level,hp:s.hp,maxHp:s.hp,attack:s.attack,armor:0,honroXpWeight:kind.xp*(u.elite?1.25:1)});
  u.ranks={};
  for(const skill of u.loadout)u.ranks[skill]=s.rank;
  return u;
}

export type HitDelivery='direct'|'wave'|'area'|'none';
export interface HitGeometry{delivery:HitDelivery;/** 0 feet .. 1 crown */height?:number;/** cos(facing, direction to attacker) */front?:number;exposed?:boolean}
export interface HitZoneResult{zone:HitZone;scale:number;label?:string}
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
    if(rule.band&&!(geometry.height!==undefined&&geometry.height>=rule.band[0]&&geometry.height<=rule.band[1]))continue;
    return {zone:rule.zone,scale:rule.scale??ZONE_SCALE[rule.zone],label:rule.label};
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
