import {SKILLS} from './data';
import type {ClassId,HeroProgress} from './types';
import {heroStats,TALENT_MAP,volleyCount,knockbackResistance,skillManaFactor,skillDamageFactor,stakeDuration} from './progression';
import {passiveTuning,HERO_ARMOR_CAP} from './passiveBalance';
import {SKILL_LAYOUTS} from './skillTree';
import {BETRAY_TURNS,MANIFEST_TURNS,MANIFEST_FORM_BONUS,SPIRIT_TURNS,SEW_TURNS} from './occultData';
import * as R from './skillRules';

/**
 * 감사 전용 모형. 이 파일의 어떤 값도 실제 피해, 비용, SP에 곱해지지 않는다.
 * 피해와 유효 타수는 tools/balance/skill-bench.mjs가 정식 전투 엔진에서 잰 표본을 쓰고,
 * 여기서는 표본에 나타나지 않는 제어·방어·회복·소환의 값과 비용, 선행 SP만 매긴다.
 */
export const AUDIT={
 /** 한 전투를 짧은 교전과 긴 교전으로 본다. */
 short:3,long:8,
 /** 적의 한 행동을 막는 가치. 같은 레벨 기본기 한 방의 값으로 잰다. */
 enemyAction:.85,
 /** 적의 이동만 막는 가치. 원거리 적은 그대로 쏘므로 행동 봉쇄보다 싸다. */
 enemyMove:.40,
 /** 적을 뜻한 곳으로 옮기거나 떨어뜨리는 가치. */
 shove:.30,
 /** 체력 1을 지키거나 되돌리는 값 / 피해 1을 주는 값. */
 heal:.75,
 /** 한 라운드에 한 영웅이 받을 것으로 보는 최대 체력 비율. */
 incoming:.16,
 /** 실전에서 겨눈 대로 맞는 비율. 원거리 곡사보다 근접과 넓은 범위가 쉽다. */
 aim:{sword:.92,rush:.80,blade:.80,distance:.78,drop:.70,speed:.80,gourd:.76,wave:.78,stake:.70,launch:.74,bind:.72,summon:.95} as Record<string,number>,
 /** 단독·밀집·종대를 만나는 비율. */
 formation:{solo:.45,cluster:.35,file:.20},
} as const;

export interface ContactSample {direct:number;lasting:number;hits:number;self:number;}
export interface SkillSample {id:string;rank:number;cost:number;solo:ContactSample|null;cluster:ContactSample|null;file:ContactSample|null;}
export interface SkillContext {/** 같은 직업 기본기 한 방 */basic:number;hp:number;mp:number;regen:number;enemyHp:number;}
export interface SkillWorth {damage:number;control:number;guard:number;support:number;total:number;hits:number;}

const branchOf=(id:string)=>SKILLS[id]?.branch??'';
/** 표본에 나타나지 않는 효용. 단위는 기본기 한 방이며, 같은 이익을 피해와 두 번 더하지 않는다. */
function utility(id:string,rank:number,hits:number,c:SkillContext){
 const A=AUDIT,act=A.enemyAction,move=A.enemyMove,shove=A.shove,B=c.basic,hp=(n:number)=>n*c.hp*A.heal/B,mp=(n:number)=>n*c.mp*.010;
 const out={control:0,guard:0,support:0};
 switch(id){
  case 'M02':out.control=move*hits;break;
  case 'M13':out.control=(shove+move*.5)*hits;break;
  case 'M07':out.control=.25*R.stakeRadiusGrowth(rank);break;
  case 'M08':out.control=(shove+move)*1.8*R.stakeRadiusGrowth(rank);break;
  case 'M10':out.support=2.2*(hp(.06+.01*rank)+mp(.07+.01*rank))+.15;break;
  case 'M09':out.support=.70+.10*(rank-1)+(rank>1?hp(.08)+mp(.08):0);break;
  case 'M99':out.control=2*(.45*act+move)*R.stakeRadiusGrowth(rank);break;
  case 'A05':out.control=shove*(1+.06*(rank-1))*hits;break;
  case 'A06':{const drain=R.rankMix(.05,.12,rank);out.support=drain*A.heal*1.2+mp(.02);break;}
  case 'A10':out.support=mp(.28)+.7*R.rankMix(.35,.70,rank)*1.6;break;
  case 'S08':{const v=R.guardRule(rank);out.guard=hp(A.incoming*1.7*v.reduction);out.support=A.incoming*1.7*c.hp*v.reflect/B;out.control=.35;break;}
  case 'S14':{const v=R.bladeScreenRule(rank);out.guard=Math.min(v.blocks,1.6*v.rounds)*act*.60;break;}
  case 'S01':case 'S06':out.support=.15;out.control=id==='S01'?shove*.5*hits:0;break;
  case 'S04':out.support=.15;break;
  case 'S13':out.support=.20;break;
  case 'S15':out.control=shove*1.3*hits;out.support=.15;break;
  case 'S10':out.control=shove*1.5*hits;break;
  case 'O02':{const v=R.pallorRule;out.control=hits*v.rounds*(v.attack*act+v.armor*1.1);break;}
  case 'O03':out.control=hits*R.hoistRule(rank).rounds*move*.8;break;
  case 'O08':out.support=MANIFEST_FORM_BONUS[rank-1]*Math.min(3,MANIFEST_TURNS[rank-1])*.30*hits;break;
  case 'O06':{const v=R.lightnessRule(rank);// 동행의 평범한 한 방은 약 60~140 N·s를 남긴다.
   out.support=hits*Math.min(3,v.rounds)*2.2*v.damage*(c.basic/60)/B+hits*shove*(1/v.mass-1)*.8;break;}
  case 'O07':out.control=Math.min(3,BETRAY_TURNS[rank-1])*(act*.55+.25);break;
  case 'O10':{const v=R.earthbindRule(rank);out.control=Math.min(3,v.rounds)*move*hits+.25*(v.attack*act+v.armor)*2;break;}
  case 'O09':{const v=R.enthrallRule(rank);out.control=Math.min(3,v.actions)*act+.35;out.support=Math.min(3,v.actions)*.75;break;}
  case 'O12':out.support=Math.min(5,SPIRIT_TURNS[rank-1])*(rank<4?1:1.35)*.42*(1+.09*(rank-1));break;
  case 'O11':out.support=1.15*(hp(R.gleanRule.hp)*2.5+mp(R.gleanRule.mp)*2.5+R.gleanRule.attack*2.5)/3*Math.min(3,SPIRIT_TURNS[rank-1]/2);out.guard=.2;break;
  case 'O15':{const v=R.echoRule(rank);out.support=Math.min(5,SPIRIT_TURNS[rank-1]-1)*v.count*v.power*1.45*.62;break;}
  case 'O14':out.control=1.6*Math.min(3,[2,2,2,3,3,3,4,4][rank-1])*act;out.support=.5;break;
 }
 return out;
}
/**
 * 표본 장면에서는 일어나지 않는 피해. 진목은 적이 걸어 들어와야 터지고 실은 소단이 자리를 옮겨야 적을 긋는다.
 * 세 라운드 동안 실제로 걸리는 횟수를 두고, 위력은 같은 직업 기본기와의 피해 비율로 읽는다.
 */
function awaited(id:string,rank:number){
 const per=(base:string,share=1)=>SKILLS[id].damage*share*skillDamageFactor(rank)/SKILLS[base].damage;
 // 유지가 길수록 적이 그 자리를 지날 기회가 늘지만 전투가 옮겨 가면 멈춘다.
 const met=(n:number)=>n*(1+.10*Math.min(5,stakeDuration(id,rank)-3));
 switch(id){
  case 'M07':return per('M01')*met(1.5)*R.stakeRadiusGrowth(rank);
  case 'M08':return per('M01')*met(1.3)*R.stakeRadiusGrowth(rank);
  case 'M99':return per('M01',22/35)*met(1.7)*R.stakeRadiusGrowth(rank);
  case 'O13':return per('O01')*1.15*Math.min(3,SEW_TURNS[rank-1]);
 }
 return 0;
}
/** 한 번의 시전이 남기는 값. 대열별 표본을 실제 만나는 비율로 섞는다. */
export function skillWorth(s:SkillSample,c:SkillContext):SkillWorth {
 const mixOf=(read:(v:ContactSample)=>number)=>Object.entries(AUDIT.formation).reduce((n,[k,w])=>n+w*(s[k as 'solo']?read(s[k as 'solo']!):0),0);
 const aim=s.id==='M10'||s.id==='M09'||s.id==='A10'||s.id==='S08'||s.id==='S14'?1:s.id==='A13'||s.id==='A15'?.90:AUDIT.aim[branchOf(s.id)]??.82;
 const hits=mixOf(v=>v.hits),u=utility(s.id,s.rank,hits||1,c);
 // 한 적에게 몰린 피해는 그 적의 체력에서 멈춘다. 보통 적과 체력이 세 배인 정예를 반씩 만난다고 본다.
 const cap=(v:ContactSample)=>{const n=Math.max(1,v.hits),one=(v.direct+v.lasting)/n;return n*(Math.min(one,c.enemyHp)+Math.min(one,c.enemyHp*3))/2;};
 const damage=((mixOf(cap)-mixOf(v=>v.self)*AUDIT.heal)/c.basic+awaited(s.id,s.rank))*aim;
 const control=u.control*aim,guard=u.guard,support=u.support*(s.id.startsWith('O')?.9:1);
 return {damage,control,guard,support,total:damage+control+guard+support,hits};
}
/** 기력이 되는 만큼 기예를 쓰고 나머지는 기본기로 채운 전투 전체의 값. */
export function battleWorth(total:number,cost:number,turns:number,c:SkillContext){
 const casts=cost>0?Math.min(turns,Math.floor((c.mp+c.regen*(turns-1))/cost)):turns;
 return {casts,total:casts*Math.max(total,0)+(turns-casts)*.8};
}
/** 이 경지까지 드는 최소 SP. 같은 계열의 앞 기예를 한 단계씩 배운 값을 포함한다. */
export function investedPoints(id:string,rank:number){const t=TALENT_MAP[id];return t?(t.passive?0:t.row)+rank:0;}

/** 패시브와 기초 단련은 네 축으로 나누어 본다. */
export interface SpAxes {offense:number;survival:number;sustain:number;mobility:number;}
export const SP_ROLES:Record<string,SpAxes>={
 striker:{offense:.60,survival:.20,sustain:.10,mobility:.10},
 protector:{offense:.15,survival:.65,sustain:.10,mobility:.10},
 channeler:{offense:.25,survival:.10,sustain:.55,mobility:.10},
 skirmisher:{offense:.15,survival:.15,sustain:.10,mobility:.60},
};
export const SP_PASSIVE_ROLES:Record<string,string>={
 MP01:'channeler',MP02:'channeler',MP03:'striker',MP04:'striker',MP05:'striker',
 AP01:'striker',AP02:'striker',AP03:'skirmisher',AP04:'striker',AP05:'striker',
 SP01:'striker',SP02:'protector',SP03:'skirmisher',SP04:'striker',SP05:'protector',
 OP01:'striker',OP02:'striker',OP03:'protector',OP04:'protector',OP05:'striker',
};
/** 조건부 발동의 가동률. off는 조건을 못 맞춘 전투, on은 그 패시브를 중심에 둔 빌드다. */
export interface SpScenario {id:string;turns:number;castCost:number;up:number;hits:number;}
export const SP_SCENARIOS:SpScenario[]=[
 {id:'off',turns:3,castCost:24,up:.12,hits:.5},
 {id:'mixed',turns:8,castCost:30,up:.55,hits:1},
 {id:'built',turns:12,castCost:34,up:.90,hits:1.6},
];
export function spBuildAxes(h:HeroProgress,cls:ClassId,s:SpScenario=SP_SCENARIOS[1]):SpAxes {
 const stats=heroStats(h,cls),r=(id:string)=>Math.max(0,Math.min(8,h.ranks[id]||0)),t=(id:string)=>passiveTuning(r(id)),up=s.up;
 let offense=stats.attack*(1+Math.min(.80,stats.critChance)*(Math.min(3.5,stats.critMultiplier)-1));
 let survival=stats.hp/(1-Math.min(HERO_ARMOR_CAP,stats.armor)),budget=stats.mp+stats.regen*s.turns,cost=s.castCost,mobility=stats.move;
 if(cls==='mage'){
  // 복기로 나눈 기력은 동행이 쓴다. 담허 자신의 총량과 구분해 절반만 자기 지속으로 본다.
  budget+=R.returnedMana(r('MP01'))*Math.min(budget,s.turns*s.castCost)*up*.80;
  const w=R.waveReserve(r('MP03')),held=stats.mp*.55/100;
  offense*=1+up*.55*(held*w.damage+.35*held*w.width*2);cost*=1+up*.55*w.surcharge;
  const g=R.gourdMastery(r('MP04'));offense*=1+up*.55*(.45*(g.effect-1)+.20*(g.impulse-1));
  offense*=1+up*.55*R.linkedStakes(r('MP05'))*Math.min(5,1+s.turns*.35);
 }
 if(cls==='archer'){
  let follow=0;for(let n=1;n<volleyCount(r('AP01'));n++)follow+=t('AP01').volleyFirst*Math.pow(.66,n-1);
  offense*=1+(.30+.50*up)*follow;
  offense*=1+(.40+t('AP04').trajectory)*(.25+.70*up);
  // 살흔은 추가 시위와 파편을 세지 않는다. 같은 적을 n번째 맞힐 때 앞의 n−1개가 더해진다.
  const wounds=Math.max(0,s.turns*.5*(.4+.6*up)-1)/2;offense*=1+wounds*R.woundDamage(r('AP05'))/36;
  mobility*=1+(.25+.70*up)*t('AP03').retreat;
 }
 if(cls==='knight'){
  const sword=(.88+(.47+t('SP01').swordCharge)*up)/(.88+.47*up),rush=1+t('SP01').rushDamage,blade=1+up*t('SP01').bladeGeometry;
  offense*=(sword+rush+blade)/3;mobility*=1+.20*t('SP01').swordReach;
  mobility*=1+.40*up*(75/Math.max(25,75-5*r('SP03'))-1);mobility*=1+.15*knockbackResistance(r('SP02'));
  offense*=1+R.momentumPerMetre(r('SP04'))*(1+9*up)*.8;
  if(r('SP05'))survival*=1+.45*up*(.20+t('SP05').lastStandHp/(1-t('SP05').lastStandGuard));
 }
 if(cls==='occultist'){
  // 공격 가산은 네 동행이 함께 받는다. 자기 몫 1과 동행 셋의 몫 가운데 절반만 센다.
  offense*=1+R.partyCharm(r('OP01'))*s.hits*up*2.5*1.2;
  offense*=1+up*.16*Math.min(R.charmExtension(r('OP02')),s.turns/4)**.8;offense*=1+up*.65*R.charmAffinity(r('OP02'));
  survival/=1-(.35+.55*up)*R.soulShareOf(r('OP03'))*.85;
  survival*=1+up*.62*R.knotRule(r('OP04')).ward*2/AUDIT.incoming*.25;
  const v=R.remnantRule(r('OP05'));if(r('OP05')){const share=up*Math.floor(s.turns/(v.need+1))/s.turns*1.2;offense*=1+share*v.damage*2;budget+=share*s.turns*s.castCost;}
 }
 return {offense,survival,sustain:budget/Math.max(1,cost),mobility};
}
/** 축마다의 비율을 역할 가중 기하평균으로 합친다. 피해%와 체력%를 그대로 더하지 않는다. */
export function spMarginal(before:SpAxes,after:SpAxes,weights:SpAxes){
 const ratio={} as SpAxes;let log=0;
 for(const axis of ['offense','survival','sustain','mobility'] as const){ratio[axis]=after[axis]/before[axis]-1;log+=weights[axis]*Math.log(after[axis]/before[axis]);}
 return {axes:ratio,utility:Math.expm1(log)};
}
/** 감사 대상 목록. 기본기 4, 액티브 60, 패시브 20과 모든 경지 644가지를 누락 없이 만든다. */
export function auditCases(){
 const basics=['M01','A01','S00','O01'].map(id=>({id,rank:1}));
 const learned=Object.values(SKILL_LAYOUTS).flat(2).flatMap(id=>Array.from({length:8},(_,i)=>({id,rank:i+1})));
 return [...basics,...learned];
}
export const auditCost=(id:string,rank:number,multiplier:number)=>Math.round(SKILLS[id].cost*skillManaFactor(rank)*multiplier);
