/** Shared authored SP coefficients. Runtime, tooltips and the marginal audit read these values. */
export const HERO_ARMOR_CAP = .70;
export const SP_BALANCE_REVISION = 4;
export const passiveRankValue=(rank:number)=>Math.max(0,Math.min(8,Math.floor(rank)));
/** SP02 keeps its strong first three ranks; later ranks retain half their growth. */
export function durabilityPower(rank:number){const r=passiveRankValue(rank);return Math.min(r,3)+Math.max(0,r-3)*.5;}
/** 기존 패시브의 계수. SKILL-R에서 새로 정한 패시브의 계수는 skillRules.ts가 소유한다. */
export function passiveTuning(rank:number){
 const r=passiveRankValue(rank);
 return {
  volleyFirst:(.42+.02*Math.min(4,Math.max(0,r-1))+.045*Math.max(0,r-5))*.75,
  retreat:r?.12+.06*(r-1):0,
  criticalChance:.04*r, criticalMultiplier:.08*r,
  trajectory:.085*r,
  swordCharge:.060*r, swordReach:.018*r, rushDamage:.060*r, bladeGeometry:.040*r,
  lastStandHp:r?.08+.08*(r-1):0, lastStandGuard:r?.18+.035*(r-1):0,
 };
}
