import {SKILL_LORE} from './skillLore';
import type {Skill} from './types';

export const EATER_BASE_HP=320;
// CHARM-BAL (2026-12-17 user decision): a charm's hit is a bonus; its curse is the point.
// Hit damage is authored here and excluded from the legacy balance normalizer, which had
// rescaled O08/O10 ×3.09 and O06 ×1.15 so the charms out-hit Sodan's own spirit attacks.
export const CHARM_HIT_DAMAGE={O06:15,O07:10,O08:12,O10:42} as const;
export const EARTHBIND={slow:.42,roundDamage:1,auraSlow:.30,auraDamage:.15,auraRadius:250};
// 쇠망부 weakening grows with rank (was a flat 12% attack / 13%p armor).
export const WEAK_ATTACK=[.16,.18,.20,.22,.24,.26,.28,.30];
export const WEAK_ARMOR=[.12,.13,.15,.16,.18,.19,.21,.22];
export const ENTHRALL_ACTIONS=[2,3,3,4,4,5,5,6];
export const ENTHRALL_POWER=[.70,.70,.85,.85,1,1,1.15,1.15];
export const ECHO_TURNS=[4,5,5,6,6,7,7,8];
export const ECHO_POWER=[.60,.65,.70,.70,.75,.80,.80,.85];
export const ECHO_LIMIT=[1,1,1,2,2,2,3,3];
export const SPIRIT_TURNS=[4,4,5,5,6,6,7,8];
export const MANIFEST_FORM_BONUS=Array.from({length:8},(_,i)=>.5+i/7);
export const MANIFEST_TURNS=[3,3,4,4,5,5,6,7];
export const WEAK_TURNS=[3,3,4,4,5,5,6,7];
export const BETRAY_TURNS=[2,2,3,3,4,4,5,6];

export function installOccultRedesign(skills:Record<string,Skill>){
 const rows: Skill[] = [
  {id:"O01",cls:"occultist",name:"혼령탄",tag:"기본 · 혼행",desc:SKILL_LORE.O01,cost:0,damage:42,radius:50,mode:"spiritBolt",icon:"rune",color:"#b7c5bd",speed:0.95,wind:0.08,terrain:0.45,gravity:0.18,basic:true},
  {id:"O02",cls:"occultist",name:"투과령",tag:"유령 · 시간 기폭",desc:SKILL_LORE.O02,cost:24,damage:70,radius:94,mode:"phaseWraith",icon:"resonance",color:"#b98be8",speed:0.96,wind:0.15,terrain:0.2,gravity:0.18,phase:"all",fuse:1.35},
  {id:"O03",cls:"occultist",name:"역천령",tag:"유령 · 역중력",desc:SKILL_LORE.O03,cost:28,damage:78,radius:105,mode:"reverseGhost",icon:"vortex",color:"#a985e8",speed:0.88,wind:0.2,terrain:0.35,gravity:-0.62},
  {id:"O04",cls:"occultist",name:"황천창",tag:"유령 · 지형 투과",desc:SKILL_LORE.O04,cost:30,damage:94,radius:28,mode:"spiritLance",icon:"pierce",color:"#d6b9ff",speed:1.14,wind:0.1,terrain:0.15,gravity:0.08,phase:"terrain"},
  {id:"O05",cls:"occultist",name:"회귀망령",tag:"유령 · 왕복",desc:SKILL_LORE.O05,cost:38,damage:65,radius:118,mode:"wraithReturn",icon:"return",color:"#c2a1ef",speed:0.91,wind:0.18,terrain:0.25,gravity:0.14},
  {id:"O16",cls:"occultist",name:"만혼귀결",tag:"혼행 비기 · 귀결",desc:SKILL_LORE.O16,cost:58,damage:76,radius:0,speed:1.55,wind:0.1,mode:"spiritConverge",color:"#c4c8b6",icon:"resonance",terrain:0.2,gravity:0.2,capstone:true,fuse:2.25},
  {id:"O06",cls:"occultist",name:"쇠망부",tag:"주박 · 쇠약",desc:SKILL_LORE.O06,cost:24,damage:CHARM_HIT_DAMAGE.O06,radius:18,mode:"curseWeak",icon:"rune",color:"#bdab8d",speed:1.06,wind:0.55,terrain:0.35,authoredDamage:true},
  {id:"O07",cls:"occultist",name:"증오부",tag:"주박 · 증오",desc:SKILL_LORE.O07,cost:28,damage:CHARM_HIT_DAMAGE.O07,radius:34,mode:"curseBetray",icon:"target",color:"#bb9b94",speed:1.03,wind:0.55,terrain:0.25,authoredDamage:true},
  {id:"O08",cls:"occultist",name:"현형부",tag:"주박 · 현형",desc:SKILL_LORE.O08,cost:30,damage:CHARM_HIT_DAMAGE.O08,radius:88,mode:"curseManifest",icon:"target",color:"#c6b39a",speed:0.95,wind:0.48,terrain:0.3,authoredDamage:true},
  {id:"O09",cls:"occultist",name:"섭혼부",tag:"주박 · 섭혼",desc:SKILL_LORE.O09,cost:44,damage:0,radius:0,mode:"curseEnthrall",icon:"bind",color:"#c1a98e",speed:1.04,wind:0.48,terrain:0.4},
  {id:"O10",cls:"occultist",name:"지박부",tag:"주박 비기 · 지박",desc:SKILL_LORE.O10,cost:52,damage:CHARM_HIT_DAMAGE.O10,radius:230,mode:"curseEarth",icon:"rune",color:"#b6a788",speed:0.98,wind:0.42,terrain:0.4,authoredDamage:true,capstone:true},
  {id:"O11",cls:"occultist",name:"배회령",tag:"초혼 · 추적",desc:SKILL_LORE.O11,cost:28,damage:0,radius:0,mode:"summonStalker",icon:"rune",color:"#a9bab4",speed:0.94,wind:0.55,terrain:0.2},
  {id:"O12",cls:"occultist",name:"등불귀",tag:"초혼 · 원거리",desc:SKILL_LORE.O12,cost:32,damage:0,radius:0,mode:"summonLantern",icon:"flame",color:"#b6c8b2",speed:0.9,wind:0.45,terrain:0.2,gravity:0.35,fuse:1.15},
  {id:"O13",cls:"occultist",name:"호혼령",tag:"초혼 · 수호",desc:SKILL_LORE.O13,cost:36,damage:0,radius:0,mode:"summonWarden",icon:"shield",color:"#9eafa6",speed:1,wind:0.48,terrain:0.4},
  {id:"O15",cls:"occultist",name:"반향령",tag:"초혼 비기 · 반향",desc:SKILL_LORE.O15,cost:78,damage:0,radius:0,mode:"summonEcho",icon:"resonance",color:"#bec3b2",speed:0.88,wind:0.55,terrain:0.3,gravity:0.18,capstone:true,fuse:1.45},
  {id:"O14",cls:"occultist",name:"먹귀",tag:"초혼 · 적 포획",desc:SKILL_LORE.O14,cost:43,damage:0,radius:0,mode:"summonEater",icon:"vortex",color:"#aaa79d",speed:0.92,wind:0.5,terrain:0.2,gravity:0.55},
  {id:"OP01",cls:"occultist",name:"잔부",tag:"패시브 · 자동 적용",desc:SKILL_LORE.OP01,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"rune",color:"#c7b597",terrain:0,passive:true},
  {id:"OP02",cls:"occultist",name:"혼맥",tag:"패시브 · 자동 적용",desc:SKILL_LORE.OP02,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"target",color:"#bdada0",terrain:0,passive:true},
  {id:"OP03",cls:"occultist",name:"분혼",tag:"패시브 · 자동 적용",desc:SKILL_LORE.OP03,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"shield",color:"#aebdb1",terrain:0,passive:true},
  {id:"OP04",cls:"occultist",name:"매듭보전",tag:"패시브 · 자동 적용",desc:SKILL_LORE.OP04,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"return",color:"#b7b7a5",terrain:0,passive:true},
  {id:"OP05",cls:"occultist",name:"잔혼",tag:"패시브 · 자동 적용",desc:SKILL_LORE.OP05,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"vortex",color:"#c9bda7",terrain:0,passive:true},
 ];
 for(const row of rows)skills[row.id]=row;
}
