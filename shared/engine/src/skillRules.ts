/**
 * SKILL-R (2026-12-31) · 경지에 따라 달라지는 기예 고유 수치의 단일 원천.
 * 실제 판정, 예측, 기예창과 SP 평가가 모두 이 함수를 읽는다. 길이는 m, 시간은 초다.
 */
export const rankOf=(rank:number|undefined)=>Math.max(1,Math.min(8,Math.floor(rank||1)));
export const rankMix=(a:number,b:number,rank:number|undefined)=>a+(b-a)*(rankOf(rank)-1)/7;
const mix=rankMix,steps=(values:readonly number[],rank:number|undefined)=>values[rankOf(rank)-1];
/** Passive ranks may be zero: an untrained passive has no effect. */
const learned=(a:number,b:number,rank:number)=>rank>0?mix(a,b,rank):0;

/* ── 설오 ── */
/** 양력은 상승 중에만, 접힌 뒤의 제동깃은 수평 속도에만 작용한다. */
export const FOLD_AIR={lift:2.6,foldDrag:1.15} as const;
/** 바닥과 수직인 축으로 도는 촉. 부호는 발사 전 감기 방향이다. */
export const SPIN_AIR={spin:.78,decay:.30,drag:.02} as const;
/** 넓은 한지 살깃. 항력이 커서 바람 속도에 빨리 끌려간다. */
export const FAN_AIR={drag:.20} as const;
export const WIND_DOSE_FULL=8;
export const windBonus=(rank:number|undefined,dose=0)=>mix(1,1.8,rank)*Math.min(1,Math.max(0,dose)/WIND_DOSE_FULL);
export const poisonRule=(rank:number|undefined)=>({fraction:mix(.05,.10,rank),ticks:steps([2,2,3,3,3,4,4,4],rank),boss:.25});
export const woundDamage=(rank:number)=>learned(3,8,rank);

/* ── 담허 ── */
export const frostRadiusScale=1;
export const dischargeRule=(rank:number|undefined)=>({reach:mix(2.9,3.7,rank),damage:.62,limit:2,interval:.40,travel:2.2});
/** 겨누지도 모으지도 않는 기예. 누르는 순간 그 자리에서 일어난다. */
export const instantCast=(skill:{mode:string}|undefined)=>skill?.mode==='prepare'||skill?.mode==='summonEcho';
/** 반향령이 소단을 따라 쏘기까지의 시각과 반향령끼리의 시차(초). */
export const ECHO_LAG=.30,ECHO_STAGGER=.20;
export const whirlRule=(rank:number|undefined)=>({speed:mix(13,20,rank),radius:4,height:6,seconds:3.5,drag:110,interval:.5,ticks:7,damage:.17});
export const resonanceRule={shell:1,inside:.40} as const;
/** 진목: 1→8경지 총 설치 거리와 발동 반경. 기존 성장과 겹쳐 곱하지 않는다. */
export const stakeRangeGrowth=(id:string,rank:number|undefined)=>mix(1,id==='M09'?1.5:1.3,rank);
export const stakeRadiusGrowth=(rank:number|undefined)=>mix(1,1.25,rank);
export const manaPool=(rank:number)=>learned(20,80,rank);
export const returnedMana=(rank:number)=>learned(.15,.60,rank);
export const gourdMastery=(rank:number)=>({impulse:1+learned(.20,.65,rank),effect:1+learned(.15,.75,rank)});
export const waveReserve=(rank:number)=>({surcharge:rank>0?.05:0,damage:learned(.08,.40,rank),width:learned(.04,.14,rank)});
export const linkedStakes=(rank:number)=>learned(.04,.15,rank);

/* ── 휘겸 ── */
/** 검술의 실제 칼면. roll은 진행축 둘레의 기울기(0=수평, 90=수직)다. */
export interface SwordCut {roll:number; from:number; to:number; damage:number; impulse:number; time:number;}
/** 올려 베고, 머리 위로 돌려 내려 베고, 오른쪽에서 왼쪽으로 크게 가른다. */
export const COMBO_CUTS:readonly SwordCut[]=[
 {roll:45,from:-62,to:62,damage:.85,impulse:.35,time:.16},
 {roll:135,from:62,to:-62,damage:.85,impulse:.35,time:.39},
 {roll:180,from:-90,to:90,damage:1.45,impulse:1.5,time:.73},
];
export const DOWN_CUT={roll:90,from:78,to:-68,reach:1.2} as const;
export const guardRule=(rank:number|undefined)=>({radius:6,reduction:mix(.30,.50,rank),reflect:mix(.30,.60,rank)});
export const THRUST={life:.15,tip:.25,pierce:.50,reach:1.55,width:.34} as const;
/** 뛰는 돌진의 도약각(도). 수평을 겨눠도 rise만큼 뜨고, 겨눈 각의 gain만큼 더하거나 낮춘다. */
export const leapRule={rise:26,gain:.45,top:58} as const;
export const crossfallRule=(rank:number|undefined)=>({distance:mix(12,19,rank),width:mix(1.5,2.5,rank),pass:mix(.90,1.50,rank),radius:mix(3,5,rank),landing:mix(1.20,2.0,rank)});
export const flankRule=(rank:number|undefined)=>({reach:mix(2.8,3.6,rank),height:1.5});
export const groundBladeRule={height:2,width:.70,speedMin:5,speedMax:17,secondsMin:.42,seconds:.86,stepUp:.62,stepDown:.95} as const;
export const scissorRule={open:34,near:4.5,far:14,speed:15} as const;
export const bladeScreenRule=(rank:number|undefined,power=1)=>({distance:5+7*Math.max(0,Math.min(1,power)),width:mix(5,10,rank),height:mix(3,5,rank),
 rounds:steps([1,1,2,2,2,3,3,3],rank),blocks:Math.round(mix(3,10,rank))});
/** 1 m는 실제 보행 거리다. 상한은 두지 않는다. */
export const momentumPerMetre=(rank:number)=>learned(.02,.05,rank);

/* ── 소단 ── */
export const pallorRule={attack:.10,armor:.08,rounds:2} as const;
export const hoistRule=(rank:number|undefined)=>({height:mix(5,10,rank),rounds:steps([3,3,4,4,5,5,6,6],rank)});
export const lightnessRule=(rank:number|undefined)=>({mass:mix(.65,.40,rank),rounds:steps([2,2,2,2,3,3,3,3],rank),damage:mix(3,7,rank)});
export const earthbindRule=(rank:number|undefined)=>({rounds:steps([2,2,3,3,3,4,4,4],rank),radius:mix(5,8,rank),fieldRounds:3,fieldDamage:.5,attack:.15,armor:.10});
export const enthrallRule=(rank:number|undefined)=>({actions:steps([2,2,3,3,3,4,4,4],rank),weakened:.50,bossActions:1,bossAttack:.15,bossRounds:2});
export type GleanLight='red'|'blue'|'gold';
export const GLEAN_LIGHTS:readonly GleanLight[]=['red','blue','gold'];
export const gleanRule={hp:.08,mp:.12,attack:.20,reach:9} as const;
export const echoRule=(rank:number|undefined)=>({power:mix(.20,.35,rank),count:steps([2,2,2,3,3,3,4,4],rank)});
export const sewWidth=.55;
export const partyCharm=(rank:number)=>learned(.02,.07,rank);
/** 혼행과 초혼이 주박에 걸린 적에게 주는 추가 피해. 연장 횟수가 그대로인 경지에도 성장이 남는다. */
export const charmAffinity=(rank:number)=>learned(.05,.45,rank);
export const charmExtension=(rank:number)=>rank>0?steps([1,1,1,2,2,2,3,3],rank):0;
export const SOUL_SHARE=[0,.10,.15,.20,.25,.30,.35,.40,.45] as const;
export const soulShareOf=(rank:number)=>SOUL_SHARE[Math.max(0,Math.min(8,Math.floor(rank)))];
export const knotRule=(rank:number)=>({tie:2,release:4,ward:learned(.06,.20,rank)});
export const remnantRule=(rank:number)=>({need:3,damage:learned(.20,.65,rank)});
