import type {CastSpec} from "./combatStance";
import {rankMix,stakeRadiusGrowth} from "./skillRules";

/** Authored dimensions shared by hit detection, prediction, tooltips and stake guides. */
export const MAGE_AREA_SCALE=1.12;
/** 2026-12-13 user balance: Full 3D spreads monsters farther apart than the planar game did.
 * Player area attacks reach 25% farther to compensate. One owner for every area skill. */
export const FULL3D_AREA_SCALE=1.25;
const FULL3D_AREA_SKILLS=new Set(['M01','M02','M04','M05','M06','O01','O02','O08']);
/** Radius multiplier for skills whose area is the cast's own blast radius. */
export function full3dAreaScale(id:string){return FULL3D_AREA_SKILLS.has(id)?FULL3D_AREA_SCALE:1;}
/** Wide sword arcs (S03 횡참, S05 내리참) reach 20% farther; single-target S00 keeps its reach. */
export const FULL3D_MELEE_AREA_SCALE=1.2;
export function full3dMeleeAreaScale(id:string){return id==='S03'||id==='S05'?FULL3D_MELEE_AREA_SCALE:1;}
export const COMBAT_UNITS_PER_METER=112.5;
export const STAKE_RANGE_REVISION=2;
export const STAKE_RADIUS_BONUS_METERS=2;
/** Saved stakes keep the range of their cast. Rank growth belongs to newly authored stakes only. */
export function stakeRadius(radius:number,stake:{rangeRevision?:number;authoredPassage?:true;castSpec?:CastSpec;rank?:number}){
 const current=stake.rangeRevision===STAKE_RANGE_REVISION&&!stake.authoredPassage;
 return (current?(radius+STAKE_RADIUS_BONUS_METERS*COMBAT_UNITS_PER_METER)*stakeRadiusGrowth(stake.rank):radius)*(stake.castSpec?.area??1);
}
const rankStep=(rank:number)=>Math.max(0,Math.min(7,rank-1));
/** 화호 (SKILL-R): a strong blast from the first rank; it approaches the retired chain gourd's 140. */
export function fireGourdRadius(rank:number){return rankMix(104,140,rank)*FULL3D_AREA_SCALE*MAGE_AREA_SCALE;}
export function waveArcDimensions(rank:number){const k=rankStep(rank);return {radius:(150+5*k)*FULL3D_AREA_SCALE,span:60+8*k,thickness:(30+2*k)*MAGE_AREA_SCALE};}
export function baguaRadius(rank:number){return (220+10*rankStep(rank))*FULL3D_AREA_SCALE;}
export const BAGUA_CENTER_RADIUS=70*FULL3D_AREA_SCALE;
export function ringThickness(rank:number){return (34+16*rankStep(rank)/7)*MAGE_AREA_SCALE*FULL3D_AREA_SCALE;}
/** A03 chain hop: authored distance outside the blast radius. */
export const CHAIN_ARROW_REACH=260*FULL3D_AREA_SCALE;
/** Fragment chips (M06/M02 shards) fly 25% farther in the same time. */
export const FRAGMENT_SPEED_SCALE=FULL3D_AREA_SCALE;
/** A08 iron flower (SKILL-R): its splinters reach 1.5x farther in the same time. */
export const IRON_SPEED_SCALE=FULL3D_AREA_SCALE*1.5;
export const shatterStakeDimensions={trigger:45,effect:95} as const;
