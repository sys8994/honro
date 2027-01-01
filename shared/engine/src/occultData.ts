import {SKILL_LORE} from './skillLore';
import type {Skill} from './types';

export const EATER_BASE_HP=320;
/** 초혼의 몸. 분혼이 나눈 피해와 적의 공격이 같은 HP를 깎는다. */
export const SPIRIT_HP={lantern:150,gleaner:130,echo:46,sew:110,eater:EATER_BASE_HP} as const;
// CHARM-BAL (2026-12-17): a charm's hit is a bonus; its curse is the point.
export const CHARM_HIT_DAMAGE={O06:15,O07:10,O08:12,O10:22} as const;
export const SEW_DAMAGE=34;
export const SPIRIT_TURNS=[4,4,5,5,6,6,7,8];
export const SEW_TURNS=[4,4,4,5,5,6,6,6];
/** 실이 당겨지기 전에 팽팽해지는 시간(초). 판정은 이 시간이 지난 순간 한 번이다. */
export const SEW_DRAW=.34;
export const MANIFEST_FORM_BONUS=Array.from({length:8},(_,i)=>.5+i/7);
export const MANIFEST_TURNS=[3,3,4,4,5,5,6,7];
export const BETRAY_TURNS=[2,2,3,3,4,4,5,6];

export function installOccultRedesign(skills:Record<string,Skill>){
 const rows: Skill[] = [
  {id:"O01",cls:"occultist",name:"혼령탄",tag:"기본 · 혼행",desc:SKILL_LORE.O01,cost:0,damage:35,radius:50,mode:"spiritBolt",icon:"rune",color:"#b7c5bd",speed:0.95,wind:0.08,terrain:0.45,authoredDamage:true,gravity:0.18,basic:true},
  {id:"O02",cls:"occultist",name:"투과령",tag:"혼행",desc:SKILL_LORE.O02,cost:24,damage:40,radius:94,mode:"phaseWraith",icon:"resonance",color:"#b98be8",speed:0.96,wind:0.15,terrain:0.2,authoredDamage:true,gravity:0.18,phase:"all",fuse:1.35},
  {id:"O03",cls:"occultist",name:"역천령",tag:"혼행",desc:SKILL_LORE.O03,cost:26,damage:36,radius:0,mode:"liftGhost",icon:"vortex",color:"#a985e8",speed:0.88,wind:0.2,terrain:0.35,authoredDamage:true,gravity:0.12},
  {id:"O04",cls:"occultist",name:"황천창",tag:"혼행",desc:SKILL_LORE.O04,cost:34,damage:82,radius:0,mode:"spiritLance",icon:"pierce",color:"#d6b9ff",speed:1.14,wind:0.1,terrain:0.15,authoredDamage:true,gravity:0.08,phase:"terrain"},
  {id:"O05",cls:"occultist",name:"회귀망령",tag:"혼행",desc:SKILL_LORE.O05,cost:36,damage:60,radius:0,mode:"traceWraith",icon:"return",color:"#c2a1ef",speed:0.91,wind:0.18,terrain:0.25,authoredDamage:true,gravity:0.14},
  {id:"O16",cls:"occultist",name:"만혼귀결",tag:"혼행",desc:SKILL_LORE.O16,cost:58,damage:78,radius:0,mode:"spiritConverge",icon:"resonance",color:"#c4c8b6",speed:1.55,wind:0.1,terrain:0.2,authoredDamage:true,gravity:0.2,capstone:true,fuse:2.25},
  {id:"O08",cls:"occultist",name:"현형부",tag:"주박",desc:SKILL_LORE.O08,cost:20,damage:CHARM_HIT_DAMAGE.O08,radius:88,mode:"curseManifest",icon:"target",color:"#c6b39a",speed:0.95,wind:0.48,terrain:0.3,authoredDamage:true},
  {id:"O06",cls:"occultist",name:"경신부",tag:"주박",desc:SKILL_LORE.O06,cost:22,damage:CHARM_HIT_DAMAGE.O06,radius:18,mode:"curseLight",icon:"wind",color:"#bdab8d",speed:1.06,wind:0.55,terrain:0.35,authoredDamage:true},
  {id:"O07",cls:"occultist",name:"증오부",tag:"주박",desc:SKILL_LORE.O07,cost:30,damage:CHARM_HIT_DAMAGE.O07,radius:34,mode:"curseBetray",icon:"target",color:"#bb9b94",speed:1.03,wind:0.55,terrain:0.25,authoredDamage:true},
  {id:"O10",cls:"occultist",name:"지박부",tag:"주박",desc:SKILL_LORE.O10,cost:42,damage:CHARM_HIT_DAMAGE.O10,radius:0,mode:"curseEarth",icon:"rune",color:"#b6a788",speed:0.98,wind:0.42,terrain:0.4,authoredDamage:true},
  {id:"O09",cls:"occultist",name:"섭혼부",tag:"주박",desc:SKILL_LORE.O09,cost:54,damage:0,radius:0,mode:"curseEnthrall",icon:"bind",color:"#c1a98e",speed:1.04,wind:0.48,terrain:0.4,authoredDamage:true,capstone:true},
  {id:"O12",cls:"occultist",name:"등불귀",tag:"초혼",desc:SKILL_LORE.O12,cost:24,damage:0,radius:0,mode:"summonLantern",icon:"flame",color:"#b6c8b2",speed:0.9,wind:0.45,terrain:0.2,authoredDamage:true,gravity:0.35,fuse:1.15},
  {id:"O11",cls:"occultist",name:"갈무리령",tag:"초혼",desc:SKILL_LORE.O11,cost:30,damage:0,radius:0,mode:"summonGleaner",icon:"heart",color:"#a9bab4",speed:0.94,wind:0.55,terrain:0.2,authoredDamage:true},
  {id:"O15",cls:"occultist",name:"반향령",tag:"초혼",desc:SKILL_LORE.O15,cost:42,damage:0,radius:0,mode:"summonEcho",icon:"resonance",color:"#bec3b2",speed:0.88,wind:0.55,terrain:0.3,authoredDamage:true},
  {id:"O13",cls:"occultist",name:"매혼령",tag:"초혼",desc:SKILL_LORE.O13,cost:26,damage:SEW_DAMAGE,radius:0,mode:"summonSew",icon:"pierce",color:"#9eafa6",speed:1,wind:0.3,terrain:0.4,authoredDamage:true,gravity:0.2},
  {id:"O14",cls:"occultist",name:"먹귀",tag:"초혼",desc:SKILL_LORE.O14,cost:50,damage:0,radius:0,mode:"summonEater",icon:"vortex",color:"#aaa79d",speed:0.92,wind:0.5,terrain:0.2,authoredDamage:true,gravity:0.55,capstone:true},
  {id:"OP01",cls:"occultist",name:"잔부",tag:"패시브 · 자동 적용",desc:SKILL_LORE.OP01,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"rune",color:"#c7b597",terrain:0,passive:true},
  {id:"OP02",cls:"occultist",name:"혼맥",tag:"패시브 · 자동 적용",desc:SKILL_LORE.OP02,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"target",color:"#bdada0",terrain:0,passive:true},
  {id:"OP03",cls:"occultist",name:"분혼",tag:"패시브 · 자동 적용",desc:SKILL_LORE.OP03,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"shield",color:"#aebdb1",terrain:0,passive:true},
  {id:"OP04",cls:"occultist",name:"고운 매듭",tag:"패시브 · 자동 적용",desc:SKILL_LORE.OP04,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"return",color:"#b7b7a5",terrain:0,passive:true},
  {id:"OP05",cls:"occultist",name:"잔혼",tag:"패시브 · 자동 적용",desc:SKILL_LORE.OP05,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"vortex",color:"#c9bda7",terrain:0,passive:true},
 ];
 for(const row of rows)skills[row.id]=row;
}
