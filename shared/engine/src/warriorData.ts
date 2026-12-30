import {SKILL_LORE} from './skillLore';
import type {Skill} from './types';
import {MANA_COST_MULTIPLIER} from './balance';
// 2026-12-13 user balance: Full 3D sword arts reach 20% farther (.8 -> .96).
// 2026-12-15 user balance: sword arts reach another 30% farther (.96 -> 1.248); arc angles unchanged.
export const MELEE_REACH_SCALE=.8*1.2*1.3;
export const COMBO_HITS=[3,3,4,4,5,5,6,7];
export const ORBIT_BLADES=[5,5,6,6,7,8,8,9];
export const SALHEUN_TURNS=[1,1,2,2,3,3,3,4];
export const SALHEUN_RATIO=[.12,.15,.15,.18,.18,.21,.24,.26];
export const JUCHEON_DISCOUNT=[.50,.55,.60,.65,.75,.85,.95,1];
export const JUCHEON_EFFECT=[.04,.05,.06,.08,.10,.12,.14,.15].map(v=>v*1.18);
// Rank-scaled spell costs have a median of 38 at rank 1 and 25 at rank 8.
// Three typical paid casts complete circulation; free casts contribute nothing.
export const JUCHEON_THRESHOLD=[108,104,100,96,92,88,84,78];

export function installWarriorSkills(skills:Record<string,Skill>){
 const rows: Skill[] = [
  {id:"S00",cls:"knight",name:"평참",tag:"검술",desc:SKILL_LORE.S00,cost:8/MANA_COST_MULTIPLIER,damage:52,radius:180*MELEE_REACH_SCALE,mode:"melee",icon:"sword",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"sword",gravity:1,redesigned:true,martial:true,basic:true,capstone:false,ultimate:false},
  {id:"S03",cls:"knight",name:"횡참",tag:"검술",desc:SKILL_LORE.S03,cost:22/MANA_COST_MULTIPLIER,damage:65,radius:225*MELEE_REACH_SCALE,mode:"meleeWide",icon:"wave",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"sword",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S05",cls:"knight",name:"회신참",tag:"검술",desc:SKILL_LORE.S05,cost:27/MANA_COST_MULTIPLIER,damage:41,radius:180*MELEE_REACH_SCALE,mode:"meleeTurn",icon:"spin",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"sword",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S07",cls:"knight",name:"연참",tag:"검술",desc:SKILL_LORE.S07,cost:32/MANA_COST_MULTIPLIER,damage:26,radius:165*MELEE_REACH_SCALE,mode:"meleeCombo",icon:"triple",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"sword",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S08",cls:"knight",name:"응수세",tag:"검술",desc:SKILL_LORE.S08,cost:24/MANA_COST_MULTIPLIER,damage:62,radius:185*MELEE_REACH_SCALE,mode:"counterStance",icon:"shield",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"sword",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S02",cls:"knight",name:"사생참",tag:"검술",desc:SKILL_LORE.S02,cost:42/MANA_COST_MULTIPLIER,damage:116,radius:180*MELEE_REACH_SCALE,mode:"lifeSlash",icon:"crack",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"sword",gravity:1,redesigned:true,martial:true,basic:false,capstone:true,ultimate:false},
  {id:"S01",cls:"knight",name:"도약참",tag:"돌격",desc:SKILL_LORE.S01,cost:24/MANA_COST_MULTIPLIER,damage:62,radius:82,mode:"warriorLeap",icon:"lift",color:"#c6d3d2",speed:0.98,wind:0.55,terrain:0.3,branch:"rush",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S06",cls:"knight",name:"회풍참",tag:"돌격",desc:SKILL_LORE.S06,cost:30/MANA_COST_MULTIPLIER,damage:48,radius:78,mode:"warriorSweep",icon:"wind",color:"#c6d3d2",speed:0.98,wind:0.55,terrain:0.3,branch:"rush",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S04",cls:"knight",name:"파산격",tag:"돌격",desc:SKILL_LORE.S04,cost:34/MANA_COST_MULTIPLIER,damage:65,radius:175,mode:"warriorDive",icon:"quake",color:"#c6d3d2",speed:0.98,wind:0.55,terrain:0.3,branch:"rush",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S15",cls:"knight",name:"쇄진돌격",tag:"돌격",desc:SKILL_LORE.S15,cost:36/MANA_COST_MULTIPLIER,damage:58,radius:70,mode:"warriorDrive",icon:"push",color:"#c6d3d2",speed:1.12,wind:0.55,terrain:0.3,branch:"rush",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S13",cls:"knight",name:"파진연격",tag:"돌격",desc:SKILL_LORE.S13,cost:62/MANA_COST_MULTIPLIER,damage:82,radius:85,mode:"warriorFollow",icon:"trail",color:"#c6d3d2",speed:0.98,wind:0.55,terrain:0.3,branch:"rush",gravity:1,redesigned:true,martial:true,basic:false,capstone:true,ultimate:false},
  {id:"S09",cls:"knight",name:"월영참",tag:"검기",desc:SKILL_LORE.S09,cost:22/MANA_COST_MULTIPLIER,damage:48,radius:0,mode:"bladeMoon",icon:"crescent",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"blade",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S10",cls:"knight",name:"견인참",tag:"검기",desc:SKILL_LORE.S10,cost:32/MANA_COST_MULTIPLIER,damage:30,radius:0,mode:"bladePull",icon:"pull",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"blade",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S11",cls:"knight",name:"관통참",tag:"검기",desc:SKILL_LORE.S11,cost:34/MANA_COST_MULTIPLIER,damage:47,radius:0,mode:"bladePierce",icon:"pierce",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"blade",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S14",cls:"knight",name:"파열참",tag:"검기",desc:SKILL_LORE.S14,cost:36/MANA_COST_MULTIPLIER,damage:54,radius:140,mode:"bladeBurst",icon:"wall",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"blade",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S12",cls:"knight",name:"회륜검기",tag:"검기",desc:SKILL_LORE.S12,cost:70/MANA_COST_MULTIPLIER,damage:36,radius:0,mode:"bladeOrbit",icon:"vortex",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"blade",gravity:1,redesigned:true,martial:true,basic:false,capstone:true,ultimate:false},
  {id:"SP01",cls:"knight",name:"검세",tag:"패시브 · 자동 적용",desc:SKILL_LORE.SP01,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"vortex",color:"#d6c4a6",terrain:0,passive:true,redesigned:true,martial:true},
  {id:"SP02",cls:"knight",name:"단련",tag:"패시브 · 자동 적용",desc:SKILL_LORE.SP02,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"shield",color:"#adc6df",terrain:0,passive:true,redesigned:true,martial:true},
  {id:"SP03",cls:"knight",name:"경신",tag:"패시브 · 자동 적용",desc:SKILL_LORE.SP03,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"bind",color:"#a1ceda",terrain:0,passive:true,redesigned:true,martial:true},
  {id:"SP04",cls:"knight",name:"연세",tag:"패시브 · 자동 적용",desc:SKILL_LORE.SP04,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"lift",color:"#d7d0e9",terrain:0,passive:true,redesigned:true,martial:true},
  {id:"SP05",cls:"knight",name:"불굴",tag:"패시브 · 자동 적용",desc:SKILL_LORE.SP05,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"heart",color:"#e6ba9e",terrain:0,passive:true,redesigned:true,martial:true},
 ];
 for(const row of rows)skills[row.id]=row;
}
