import {dragFor} from './physics';
import {groundBladeRule} from './skillRules';
import type {Skill} from './types';

export type SpatialStopper = 1 | 2 | 3 | 4;
export type SpatialReaction = 'impact' | 'pierce' | 'chain' | 'spread' | 'steer' | 'split' | 'return'
    | 'reflect' | 'triangle' | 'orbit' | 'sweep';
export type SpatialTerminal = 'resolve' | 'burst' | 'plant' | 'summon' | 'land' | 'geometry'
    | 'split' | 'return' | 'converge' | 'cancel';

/** Metres, seconds, degrees above the world horizontal, and downward acceleration. */
export interface SpatialPolicy {
    type: 'A' | 'B';
    stopper: SpatialStopper;
    altitude: number;
    speedMin: number;
    speedMax: number;
    gravity: number;
    radius: number;
    drag: number;
    hit: 'contact' | 'sweep' | 'none';
    reaction: SpatialReaction;
    terminal: SpatialTerminal;
    /** Intentional full-charge trigger time. Type A never has one. */
    trigger?: number;
    triggerMin?: number;
    triggerDistance?: number;
    triggerDistanceMin?: number;
    /** A staged apex trigger is not a fixed flight deadline. */
    triggerRule?: 'apexDelay';
    splitDelay?: number;
    /** True bounces before the terminating contact, not contact count. */
    reflections?: number;
}

export const SPATIAL_GRAVITY = 9.81;
export const SPATIAL_POLICY_REVISION = 2;
export const splitTime45 = (speed:number) => speed*Math.SQRT1_2/SPATIAL_GRAVITY;
export const SPATIAL_ARROW_SPREAD = {
    scatter: { yaw: 13.5, pitch: 10 },
    followup: { yaw: 2, pitch: 2.5 },
} as const;

type Response = Pick<SpatialPolicy, 'hit' | 'reaction' | 'terminal'>;
type Tuning = Partial<Response> & {gravityScale?:number; radius?:number; trigger?:number; triggerMin?:number; triggerDistance?:number; triggerDistanceMin?:number;triggerRule?:'apexDelay';splitDelay?:number;reflections?:number;};
function flight(stopper: SpatialStopper, altitude: number, speedMin: number, speedMax: number, tuning: Tuning = {}) {
    const {gravityScale=1, radius=.06, trigger, triggerMin, triggerDistance, triggerDistanceMin, triggerRule, splitDelay, reflections, reaction='impact', terminal='resolve',
        hit=stopper===1||stopper===3?'contact':'none'} = tuning;
    return {type: trigger === undefined && triggerDistance === undefined && triggerRule === undefined ? 'A' : 'B', stopper, altitude, speedMin, speedMax,
        gravity:gravityScale*SPATIAL_GRAVITY,radius,hit,reaction,terminal,trigger,triggerMin,triggerDistance,triggerDistanceMin,triggerRule,splitDelay,reflections} satisfies Omit<SpatialPolicy,'drag'>;
}
const arrow = (speedMax: number, tuning: Tuning = {}, altitude=8) =>
    flight(1, altitude, 8, speedMax, {radius:.032,...tuning});
const jug = (speedMax: number, tuning: Tuning = {}) =>
    flight(1, 35, 4.6, speedMax*GOURD_REACH_SPEED, {radius:.09,terminal:'burst',...tuning});
const stake = (speedMax: number) => flight(2, 42, 4.2, speedMax*STAKE_REACH_SPEED, {radius:.09,terminal:'plant'});
const rush = (altitude: number, speedMax: number, sweep=false, gravityScale=1) =>
    flight(2, altitude, 4.6, speedMax, {radius:.2,terminal:'land',gravityScale,...(sweep?{hit:'sweep',reaction:'sweep'}:{})});
/** 2026-12-13: Hwigyeom's leaping rushes carry ~26% farther: top speed x1.17 and a lighter
 * arc (gravity x0.89). Most of the reach comes from the arc, so landing impacts barely grow. */
const RUSH_REACH_SPEED=1.17, RUSH_REACH_GRAVITY=.89;
/** PACE 1 (2026-12-18): with hero walking +35%, Damheo's thrown kit felt boxed in.
 * Flat 45° reach is v²/g, so the launch speed rises by sqrt of the reach gain:
 * 호리병 x1.10 (≈+21%: M06 17.9→21.7 m), 진목 x1.06 (≈+12%), 돌격 gravity x.925 (≈+8% on top
 * of the 12-13 rush change; landing speed unchanged). Seolo's arrows (26-32 m/s, ≈69 m+) and blades keep their reach. */
const GOURD_REACH_SPEED=1.10, STAKE_REACH_SPEED=1.06, PACE_RUSH_GRAVITY=.925;
const blade = (stopper: SpatialStopper, tuning: Tuning = {}) => flight(stopper, 7, 5.8, 14.5, {gravityScale:.55,...tuning});
const ghost = (stopper: SpatialStopper, altitude: number, speedMin: number, speedMax: number, tuning: Tuning) =>
    flight(stopper, altitude, speedMin, speedMax, {gravityScale:.18,...tuning});

/** Authored flight profiles for the active heroes and Yeonmok's creature kits. */
const primary: Record<string, Omit<SpatialPolicy,'drag'>> = {
    A01:flight(1,6,6.2,26,{radius:.032}),
    A02:arrow(29,{reaction:'pierce'}),
    A03:arrow(27,{reaction:'chain'}),
    A04:arrow(27,{reaction:'spread'}),
    A05:arrow(26),
    A06:arrow(28),
    A07:arrow(28.5),
    A08:arrow(26),
    A09:flight(1,9,7,24,{radius:.032,reaction:'steer'}),
    // 낮은 충전에도 가까운 적 사이의 바닥을 찍기 쉽도록 평사보다 조금 높이 겨누고 느리게 난다.
    A11:flight(1,10,5.5,21,{radius:.032}),
    A12:arrow(23,{},12),
    A13:arrow(26,{reaction:'steer'}),
    A14:arrow(31,{},9),
    A15:arrow(17,{reaction:'split',terminal:'split',triggerMin:splitTime45(8),trigger:splitTime45(17)},33),
    A99:arrow(32,{},9),
    M01:flight(1,20,4.8,15.8,{terminal:'burst'}),
    M02:jug(13.6,{reaction:'reflect',triggerMin:1.76,trigger:3.2}),
    M03:flight(1,16,4.4,15.4,{terminal:'geometry'}),
    M04:jug(14.2),
    M05:jug(13.25),
    M06:jug(13.25),
    M07:stake(13.1),
    M08:stake(12.8),
    M09:stake(12.0),
    M10:stake(12.4),
    M11:flight(2,13,6,15,{radius:0,hit:'none',reaction:'reflect',terminal:'geometry',reflections:1}),
    M12:flight(2,45,7.5,15,{radius:0,reaction:'triangle',terminal:'geometry',triggerRule:'apexDelay',splitDelay:.55}),
    M13:jug(12.4),
    M15:flight(1,18,5.4,15,{terminal:'geometry'}),
    M99:stake(12.8),
    S01:flight(2,0,2.8,14.5,{radius:.2,hit:'sweep',reaction:'sweep',terminal:'land',triggerMin:.30,trigger:.98}),
    S04:rush(38,9.4*RUSH_REACH_SPEED,false,RUSH_REACH_GRAVITY*PACE_RUSH_GRAVITY),
    S06:rush(23,9.5*RUSH_REACH_SPEED,true,RUSH_REACH_GRAVITY*PACE_RUSH_GRAVITY),
    S09:flight(2,0,groundBladeRule.speedMin,groundBladeRule.speedMax,{gravityScale:0,radius:.30,hit:'sweep',reaction:'pierce',triggerMin:groundBladeRule.secondsMin,trigger:groundBladeRule.seconds}),
    S10:blade(1),
    S11:flight(1,0,15,15,{radius:.10,reaction:'split',terminal:'split',triggerDistanceMin:4.5,triggerDistance:14}),
    S12:blade(2,{hit:'sweep',reaction:'orbit'}),
    S13:rush(36,9.2*RUSH_REACH_SPEED,true,RUSH_REACH_GRAVITY*PACE_RUSH_GRAVITY),
    S15:flight(2,0,2.8,13.5,{radius:.2,hit:'sweep',reaction:'sweep',terminal:'land',triggerMin:.28,trigger:.91}),
    O01:ghost(1,3,4.7,12.4,{terminal:'burst',triggerMin:.5,trigger:1.42}),
    LO01:ghost(1,3,4.7,12.4,{terminal:'burst',triggerMin:.5,trigger:1.42}),
    O02:ghost(4,4,4.6,14,{hit:'sweep',terminal:'cancel',triggerMin:.7425,trigger:2.16}),
    O03:ghost(1,5,5.6,14.5,{gravityScale:.12}),
    O04:ghost(3,2,6,15.2,{gravityScale:.08,triggerMin:.47,trigger:1.58,triggerDistanceMin:3,triggerDistance:16}),
    O05:ghost(1,3,5.4,14,{gravityScale:.14,reaction:'return'}),
    O06:flight(1,12,4.5,15.7,{gravityScale:.75}),
    O07:flight(1,12,4.5,16.1,{gravityScale:.75}),
    O08:flight(1,12,4.5,16.5,{gravityScale:.75}),
    O09:flight(1,12,4.5,16.5,{gravityScale:.75}),
    O10:flight(1,12,4.5,16.9,{gravityScale:.75}),
    O11:flight(2,32,4,13,{terminal:'summon'}),
    O12:ghost(4,11,4.1,12.0,{gravityScale:.35,terminal:'summon',triggerMin:.53,trigger:1.15}),
    O13:flight(2,5,6,15,{gravityScale:.20,terminal:'summon',triggerMin:.9,trigger:2.4}),
    O14:ghost(2,28,4,11,{gravityScale:.55,terminal:'summon'}),
    O16:ghost(1,6,5.1,13.7,{gravityScale:.20,terminal:'converge',triggerMin:.63,trigger:1.58}),
    HBT01:flight(1,-12,4.8,10.5,{gravityScale:.08,terminal:'burst'}),
    HBT02:flight(1,-10,5.4,11.8,{gravityScale:.12}),
    HGS01:flight(1,5,3.6,8.9,{gravityScale:.22,terminal:'burst'}),
    HGS02:flight(1,3,3.4,8.1,{gravityScale:.30,terminal:'burst'}),
    HBR01:flight(1,22,4.0,10.8,{gravityScale:1.18,radius:.09,terminal:'burst'}),
    HBR02:flight(1,15,4.0,11.3,{gravityScale:1.25,radius:.09,terminal:'burst'}),
    HLN01:flight(1,-9,3.8,8.6,{gravityScale:.16,terminal:'burst'}),
    HLN02:flight(2,-14,3.1,8.2,{gravityScale:.35,terminal:'burst'}),
    HSH01:flight(3,2,4.1,9.7,{gravityScale:.20,triggerMin:.44,trigger:1.04}),
    HSH02:flight(1,7,3.5,8.9,{gravityScale:.40,terminal:'burst'}),
    HCW01:flight(1,-9,4.7,10.6,{gravityScale:.60}),
    HCW02:flight(1,-11,4.5,10.7,{gravityScale:.75,terminal:'burst'}),
    HWD01:flight(1,13,4.6,11.2,{gravityScale:1.05,radius:.085}),
    HWD02:flight(1,7,3.7,8.9,{gravityScale:.30,terminal:'burst'}),
    HMO01:flight(1,4,3.5,9.2,{gravityScale:.24,terminal:'burst'}),
    HMO02:flight(1,23,4.4,10.9,{gravityScale:1.30,radius:.095,terminal:'burst'}),
    // A slow ember thrown high: about three seconds in the air, its landing readable from the first one.
    H2STONE:flight(1,62,4,9.6,{gravityScale:.55,radius:.10,terminal:'burst'}),
    H2KEEPER:flight(1,8,5,12.4,{gravityScale:.34,radius:.05}),
};

const noFlight = new Set(['prepare','waveRing','melee','meleeWide','meleeDown','meleeCombo','lifeThrust',
    'counterStance','bladeScreen','summonEcho','beastBite','beastRam','beastGore','beastPick','beastRoll','beastToll']);
// The hidden legacy registry keeps its own modes. In particular LA10 is a mark
// projectile even though A10 is preparation, and LS08 is a grappling weapon.
const legacyArrow = new Set(['arrow','pierce','ricochet','triple','push','bind','break','sticky','pull','mark','windArrow','homing']);
const legacyBody = new Set(['leap','slam','spin','dash','quake','guard','lift','recall','charge','vault','cataclysmCharge']);
const legacyMagic = new Set(['blast','bounce','frost','lightning','marker','delay','gravity','wall','firetrail',
    'shatter','resonate','emberOrb','frostOrb','stormOrb','curseDot','curseBind','curseChain']);
function legacyFlight(skill: Skill) {
    const {mode,speed,gravity:gravityScale=1,phase}=skill;
    if(legacyArrow.has(mode))return flight(1,9,4.6,13*speed,{radius:.032,
        reaction:mode==='ricochet'?'reflect':mode==='pierce'?'pierce':mode==='homing'?'steer':mode==='triple'?'spread':'impact'});
    if(legacyBody.has(mode))return rush(mode==='slam'||mode==='vault'?39:28,9*speed,['spin','charge','cataclysmCharge'].includes(mode));
    if(legacyMagic.has(mode))return flight(1,28,4,11*speed,{gravityScale,terminal:'burst',reaction:mode==='bounce'?'reflect':'impact'});
    if(mode==='grapple')return flight(2,21,4.5,12*speed,{terminal:'land'});
    if(mode==='return')return flight(1,12,4.4,13*speed,{reaction:'return',terminal:'return',triggerMin:.42,trigger:1.06});
    if(['cluster','rain','seekRain','starHunt','arcaneJudgment','nightParade'].includes(mode))
        return flight(1,32,4.7,13*speed,{gravityScale,reaction:'split',terminal:'split',triggerMin:.38,trigger:.67});
    if(['shieldthrow','crescent','twinCrescent','groundwave'].includes(mode))
        return blade(mode==='groundwave'?2:1,{reaction:mode==='shieldthrow'?'reflect':'impact'});
    // Outside Yeonmok, later monster kits still own their authored phase and speed.
    if(mode.startsWith('honro'))return flight(phase==='all'?4:phase==='terrain'?3:1,9,3.8,9.8*speed,
        {gravityScale,terminal:'burst',...(phase?{triggerMin:.45,trigger:1.15}:{})});
    throw new Error(`Missing XYZ projectile policy for ${skill.id} (${mode})`);
}

export function spatialPolicy(skill: Skill): SpatialPolicy | null {
    if (skill.passive || noFlight.has(skill.mode)) return null;
    const authored=primary[skill.id] ?? legacyFlight(skill);
    return {...authored, drag:['M11','M12','S09','S11'].includes(skill.id)?0:dragFor(skill)};
}

/** Modes which have a new physical flight after leaving a root or staged effect. */
const child: Record<string, Omit<SpatialPolicy,'drag'>> = {
    summonBolt:flight(3,0,11.1,11.1,{gravityScale:0,reaction:'steer',terminal:'cancel',trigger:1.2}),
    seekChild:flight(1,-8,7.5,13,{radius:.032,reaction:'steer'}),
    iceShard:flight(1,9,3,4.7,{radius:.04}),
    ember:flight(1,-19,2,4.7,{radius:.04,terminal:'burst'}),
    stormBolt:flight(1,-49,5.3,6.2,{gravityScale:0,terminal:'burst'}),
    meteor:flight(2,-90,8,13,{radius:.11,terminal:'burst'}),
    arcBolt:flight(1,-10,6,11,{gravityScale:.2,reaction:'steer',terminal:'burst'}),
    hunterBolt:flight(1,-10,7,13,{radius:.032,reaction:'steer'}),
    nightBolt:flight(1,-8,6,10,{gravityScale:.18,reaction:'steer',terminal:'burst'}),
    frostChip:flight(1,10,2.9,2.9,{radius:.028,trigger:.48,terminal:'cancel'}),
    scissorBlade:flight(1,0,15,15,{radius:.10,reaction:'pierce'}),
    traceStep:flight(4,0,12,12,{gravityScale:0,hit:'sweep',reaction:'return',terminal:'cancel'}),
    echoSpirit:flight(1,3,4,14,{gravityScale:.18}),
    fireChip:flight(1,10,2.9,2.9,{radius:.028,trigger:.48,terminal:'cancel'}),
    ironChip:flight(1,10,5,5,{radius:.026,trigger:.60,terminal:'cancel'}),
    convergeSpirit:flight(4,0,3,10,{gravityScale:0,terminal:'converge',reaction:'steer',trigger:2.25}),
};

/** Same-mode volleys/echoes inherit the parent cast; specialised children do not. */
export function spatialChildPolicy(parent: SpatialPolicy, mode: string): SpatialPolicy {
    return child[mode] ? {...child[mode],drag:parent.drag} : parent;
}
