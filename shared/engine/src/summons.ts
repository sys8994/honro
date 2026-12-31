import type {Unit} from './types';
export type SummonKind=NonNullable<Unit['summonKind']>;
/** Summon action budgets. Ground-bound spirits follow terrain in Engine. */
export const SUMMON_TUNING:Record<SummonKind|'thrall',{move:number;speed:number;reach:number;damage:number}>={
 lantern:{move:1240,speed:1600,reach:1920,damage:32},
 thrall:{move:1660,speed:1760,reach:330,damage:32},
 // 갈무리령은 월드 단위(m, m/s)로 난다.
 gleaner:{move:16,speed:9,reach:0,damage:0},
 echo:{move:0,speed:0,reach:0,damage:0},sew:{move:0,speed:0,reach:0,damage:0},eater:{move:0,speed:0,reach:0,damage:0}
};
