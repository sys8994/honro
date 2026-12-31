import {SKILL_LORE} from './skillLore';
import type {Skill} from './types';
import {MANA_COST_MULTIPLIER} from './balance';
// 2026-12-13 user balance: Full 3D sword arts reach 20% farther (.8 -> .96).
// 2026-12-15 user balance: sword arts reach another 30% farther (.96 -> 1.248); arc angles unchanged.
export const MELEE_REACH_SCALE=.8*1.2*1.3;
export const ORBIT_BLADES=[5,5,6,6,7,8,8,9];

export function installWarriorSkills(skills:Record<string,Skill>){
 const rows: Skill[] = [
  {id:"S00",cls:"knight",name:"평참",tag:"검술",desc:SKILL_LORE.S00,cost:8/MANA_COST_MULTIPLIER,damage:52,radius:180*MELEE_REACH_SCALE,mode:"melee",icon:"sword",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"sword",gravity:1,redesigned:true,martial:true,basic:true,capstone:false,ultimate:false},
  {id:"S03",cls:"knight",name:"횡참",tag:"검술",desc:SKILL_LORE.S03,cost:22/MANA_COST_MULTIPLIER,damage:65,radius:225*MELEE_REACH_SCALE,mode:"meleeWide",icon:"wave",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"sword",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S05",cls:"knight",name:"내리참",tag:"검술",desc:SKILL_LORE.S05,cost:27/MANA_COST_MULTIPLIER,damage:72,radius:180*MELEE_REACH_SCALE,mode:"meleeDown",icon:"quake",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"sword",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S07",cls:"knight",name:"연참",tag:"검술",desc:SKILL_LORE.S07,cost:32/MANA_COST_MULTIPLIER,damage:34,radius:165*MELEE_REACH_SCALE,mode:"meleeCombo",icon:"triple",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"sword",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S08",cls:"knight",name:"응수세",tag:"검술",desc:SKILL_LORE.S08,cost:24/MANA_COST_MULTIPLIER,damage:0,radius:0,mode:"counterStance",icon:"shield",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"sword",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S02",cls:"knight",name:"사생돌",tag:"검술",desc:SKILL_LORE.S02,cost:42/MANA_COST_MULTIPLIER,damage:205,radius:180*MELEE_REACH_SCALE,mode:"lifeThrust",icon:"pierce",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"sword",gravity:1,redesigned:true,martial:true,basic:false,capstone:true,ultimate:false},
  {id:"S06",cls:"knight",name:"회풍참",tag:"돌격",desc:SKILL_LORE.S06,cost:30/MANA_COST_MULTIPLIER,damage:48,radius:78,mode:"warriorSweep",icon:"wind",color:"#c6d3d2",speed:0.98,wind:0.55,terrain:0.3,branch:"rush",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S01",cls:"knight",name:"질주참",tag:"돌격",desc:SKILL_LORE.S01,cost:24/MANA_COST_MULTIPLIER,damage:56,radius:82,mode:"warriorPart",icon:"lift",color:"#c6d3d2",speed:1.12,wind:0.55,terrain:0.3,branch:"rush",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S04",cls:"knight",name:"비연참",tag:"돌격",desc:SKILL_LORE.S04,cost:34/MANA_COST_MULTIPLIER,damage:74,radius:175,mode:"warriorFlank",icon:"spin",color:"#c6d3d2",speed:0.98,wind:0.55,terrain:0.3,branch:"rush",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S15",cls:"knight",name:"쇄진돌격",tag:"돌격",desc:SKILL_LORE.S15,cost:36/MANA_COST_MULTIPLIER,damage:58,radius:70,mode:"warriorDrive",icon:"push",color:"#c6d3d2",speed:1.12,wind:0.55,terrain:0.3,branch:"rush",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S13",cls:"knight",name:"파진연격",tag:"돌격",desc:SKILL_LORE.S13,cost:62/MANA_COST_MULTIPLIER,damage:70,radius:85,mode:"warriorBreach",icon:"trail",color:"#c6d3d2",speed:0.98,wind:0.55,terrain:0.3,branch:"rush",gravity:1,redesigned:true,martial:true,basic:false,capstone:true,ultimate:false},
  {id:"S09",cls:"knight",name:"지주참",tag:"검기",desc:SKILL_LORE.S09,cost:22/MANA_COST_MULTIPLIER,damage:50,radius:0,mode:"bladeGround",icon:"wave",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"blade",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S11",cls:"knight",name:"협참",tag:"검기",desc:SKILL_LORE.S11,cost:34/MANA_COST_MULTIPLIER,damage:44,radius:0,mode:"bladeScissor",icon:"crescent",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"blade",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S14",cls:"knight",name:"검막",tag:"검기",desc:SKILL_LORE.S14,cost:36/MANA_COST_MULTIPLIER,damage:0,radius:0,mode:"bladeScreen",icon:"wall",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"blade",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S10",cls:"knight",name:"견인참",tag:"검기",desc:SKILL_LORE.S10,cost:32/MANA_COST_MULTIPLIER,damage:30,radius:0,mode:"bladePull",icon:"pull",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"blade",gravity:1,redesigned:true,martial:true,basic:false,capstone:false,ultimate:false},
  {id:"S12",cls:"knight",name:"회륜검기",tag:"검기",desc:SKILL_LORE.S12,cost:70/MANA_COST_MULTIPLIER,damage:36,radius:0,mode:"bladeOrbit",icon:"vortex",color:"#c6d3d2",speed:1.1,wind:0.55,terrain:0.3,branch:"blade",gravity:1,redesigned:true,martial:true,basic:false,capstone:true,ultimate:false},
  {id:"SP01",cls:"knight",name:"검세",tag:"패시브 · 자동 적용",desc:SKILL_LORE.SP01,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"vortex",color:"#d6c4a6",terrain:0,passive:true,redesigned:true,martial:true},
  {id:"SP02",cls:"knight",name:"단련",tag:"패시브 · 자동 적용",desc:SKILL_LORE.SP02,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"shield",color:"#adc6df",terrain:0,passive:true,redesigned:true,martial:true},
  {id:"SP03",cls:"knight",name:"경신",tag:"패시브 · 자동 적용",desc:SKILL_LORE.SP03,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"bind",color:"#a1ceda",terrain:0,passive:true,redesigned:true,martial:true},
  {id:"SP04",cls:"knight",name:"여세",tag:"패시브 · 자동 적용",desc:SKILL_LORE.SP04,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"lift",color:"#d7d0e9",terrain:0,passive:true,redesigned:true,martial:true},
  {id:"SP05",cls:"knight",name:"불굴",tag:"패시브 · 자동 적용",desc:SKILL_LORE.SP05,cost:0,damage:0,radius:0,speed:1,wind:0,mode:"passive",icon:"heart",color:"#e6ba9e",terrain:0,passive:true,redesigned:true,martial:true},
 ];
 for(const row of rows)skills[row.id]=row;
}
