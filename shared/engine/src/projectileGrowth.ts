import type {Skill} from './types';
import {clamp} from './math';
/** Rank is captured at cast time. More particles buy coverage, not N times free damage. */
const GROWTH:Record<string,{base:number;step:number;spread:number;compensation:number}>={
 triple:{base:3,step:1,spread:3.5,compensation:.62},
 cluster:{base:7,step:1,spread:42,compensation:.65},
 rain:{base:7,step:1,spread:62,compensation:.64},
 seekRain:{base:3,step:1,spread:23,compensation:.67},
 emberOrb:{base:16,step:2,spread:0,compensation:.65},
 frostOrb:{base:32,step:4,spread:0,compensation:.66},
 stormOrb:{base:12,step:1,spread:0,compensation:.66}
};
// 2026-12-17 user decision: linear, 6..20 arrows, +2 per 경지.
export const A04_ARROWS=[6,8,10,12,14,16,18,20] as const;
export const A04_COMPENSATION=.35;
export function multishotProfile(skill:Skill,rank:number){
 const r=clamp(Math.floor(rank||1),1,8),g=GROWTH[skill.mode];if(!g)return null;
 if(skill.redesigned&&skill.mode==='seekRain')return {rank:r,count:7,base:7,halfAngle:23,damageScale:1,growth:0,waves:1};
 if(skill.redesigned&&skill.mode==='triple'){
  // 2026-12-16 user decision: 산개사 keeps its random solid-angle scatter, so it
  // needs many more arrows than the old 3..10.
  const count=A04_ARROWS[r-1];
  return {rank:r,count,base:A04_ARROWS[0],halfAngle:g.spread*Math.sqrt(count/g.base),damageScale:Math.pow(A04_ARROWS[0]/count,A04_COMPENSATION),growth:count-(A04_ARROWS[r-2]??count),waves:1};
 }
 const count=g.base+g.step*(r-1),halfAngle=g.spread*Math.sqrt(count/g.base),damageScale=Math.pow(g.base/count,g.compensation);
 return {rank:r,count,base:g.base,halfAngle,damageScale,growth:g.step,waves:['emberOrb','frostOrb','stormOrb'].includes(skill.mode)?8:1};
}
export function waveCount(skill:Skill,rank:number,wave:number){const p=multishotProfile(skill,rank);if(!p)return 0;return Math.floor(p.count*(wave+1)/p.waves)-Math.floor(p.count*wave/p.waves);}
