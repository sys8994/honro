import type {CastSpec} from "./combatStance";

/** Authored dimensions shared by hit detection, prediction, tooltips and stake guides. */
export const MAGE_AREA_SCALE=1.12;
export const COMBAT_UNITS_PER_METER=112.5;
export const STAKE_RANGE_REVISION=2;
export const STAKE_RADIUS_BONUS_METERS=2;
/** Saved stakes keep the range of their cast. Only newly cast stakes opt in. */
export function stakeRadius(radius:number,stake:{rangeRevision?:number;authoredPassage?:true;castSpec?:CastSpec}){
 return (radius+(stake.rangeRevision===STAKE_RANGE_REVISION&&!stake.authoredPassage
  ?STAKE_RADIUS_BONUS_METERS*COMBAT_UNITS_PER_METER:0))*(stake.castSpec?.area??1);
}
const rankStep=(rank:number)=>Math.max(0,Math.min(7,rank-1));
export function thunderGourdRadius(rank:number){return 260+10*rankStep(rank);}
export function waveArcDimensions(rank:number){const k=rankStep(rank);return {radius:150+5*k,span:60+8*k,thickness:(30+2*k)*MAGE_AREA_SCALE};}
export function shatterStakeDimensions(rank:number){const k=rankStep(rank);return {trigger:45+25*k/7,effect:95+30*k/7};}
