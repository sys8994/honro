import type {Engine} from './engine';
import type {Unit,Skill,Projectile} from './types';
import {passiveRank} from './progression';
import {equipmentActor} from './equipment';
import {waveReserve,returnedMana,momentumPerMetre,remnantRule,gleanRule,gourdMastery} from './skillRules';
import {partyPower,wound} from './skillEffects';
import {SOUL_SKILLS} from './occultMechanics';

/** 실제 보행 1m에 드는 이동력. 월드 이동은 112.5단위가 1m이고 동행의 걸음은 이동력 1에 1.5를 간다. */
export const MOVE_PER_METRE=112.5/1.5;
export const leftoverMetres=(u:Unit)=>Math.max(0,u.moveLeft)/MOVE_PER_METRE;
const soulBranch=(s:Skill)=>SOUL_SKILLS.has(s.id)&&!s.basic;

/** 잔혼 · 세 점이 찬 다음 혼행은 기력을 쓰지 않는다. */
export const freeSpirit=(u:Unit,s:Skill)=>soulBranch(s)&&equipmentActor(u)&&passiveRank(u,'OP05')>0&&(u.soulRemnants||0)>=remnantRule(1).need;
/** 만파 · 5%를 더 낼 수 있을 때만 강화하고, 모자라면 기본 비용으로 쏜다. */
export function waveCharge(u:Unit,s:Skill,cost:number){
 const rank=s.cls==='mage'&&s.branch==='wave'&&!s.basic&&equipmentActor(u)?passiveRank(u,'MP03'):0;
 if(!rank||!(cost>0))return null;
 const v=waveReserve(rank),total=Math.round(cost*(1+v.surcharge)+.499999);
 if(u.focus<total)return null;
 return {cost:total,damage:1+v.damage*u.focus/100,width:1+v.width*u.focus/100};
}
export function passiveCost(u:Unit,s:Skill,cost:number){
 if(freeSpirit(u,s))return 0;
 return waveCharge(u,s,cost)?.cost??cost;
}
/** 시전 직전 상태로 정하는 피해 배율. 조준 수치와 실제 발사가 함께 읽는다. */
export function passivePower(e:Engine,u:Unit,s:Skill,cost:number){
 let power=partyPower(e,u);
 if(!equipmentActor(u))return power;
 if(u.goldEdge)power*=1+gleanRule.attack;
 if(s.martial&&u.cls==='knight')power*=1+momentumPerMetre(passiveRank(u,'SP04'))*leftoverMetres(u);
 if(freeSpirit(u,s))power*=1+remnantRule(passiveRank(u,'OP05')).damage;
 return power*(waveCharge(u,s,cost)?.damage??1);
}
/** 발사 전에 고정한 배율로 태어난 투사체에 고유 효과 배율을 새기고 조건을 소모한다. */
export function beginPlayerCast(e:Engine,u:Unit,s:Skill,roots:Projectile[],spent:number,before:{width:number;free:boolean}){
 if(!equipmentActor(u))return;
 if(u.goldEdge&&s.damage>0)delete u.goldEdge;
 for(const p of roots){
  if(before.width!==1)p.waveWidth=before.width;
  if(s.cls==='mage'&&s.branch==='gourd'){const v=gourdMastery(passiveRank(u,'MP04'));p.effectBoost=v.effect-1;p.impulseBoost=v.impulse;}
 }
 if(soulBranch(s)&&passiveRank(u,'OP05')){
  if(before.free){u.soulRemnants=0;for(const p of roots)p.soulBoost=true;e.fx('spark',u.x,u.y-u.h*.6,'#d8cfaa',34,undefined,{targetId:u.id,kind:'circulation',skill:'OP05',rank:passiveRank(u,'OP05')});}
  else u.soulRemnants=Math.min(remnantRule(1).need,(u.soulRemnants||0)+1);
 }
 if(u.cls==='mage'&&s.cls==='mage'&&!s.basic){
  const previous=u.lastBranch;u.lastBranch=s.branch;
  const rank=passiveRank(u,'MP01');
  if(rank&&previous&&previous!==s.branch&&spent>0)shareMana(e,u,Math.round(spent*returnedMana(rank)),rank);
 }
}
/** 복기 · 총량을 정한 뒤 받을 자리가 있는 동료에게 정수로 나눈다. */
function shareMana(e:Engine,u:Unit,total:number,rank:number){
 let left=total;
 const allies=e.b.units.filter(v=>v!==u&&equipmentActor(v)&&!v.dead&&v.hp>0&&v.focus<v.maxFocus);
 for(const [i,ally] of allies.entries()){
  const part=Math.min(Math.ceil(left/(allies.length-i)),Math.floor(ally.maxFocus-ally.focus));
  if(part<=0)continue;
  ally.focus+=part;left-=part;
  e.fx('text',ally.x,ally.y-ally.h-10,'#a9cfd2',13,'기력 +'+part,{targetId:ally.id,kind:'restore',skill:'MP01',rank});
 }
}
export const recordWound=(e:Engine,p:Projectile|undefined,u:Unit,t:Unit,actual:number,direct:boolean)=>wound(e,p,u,t,actual,direct);
export function cleanupPassiveHistory(e:Engine){
 const over=e.b.phase==='won'||e.b.phase==='lost';
 for(const u of e.b.units){
  if(u.dead||over)delete u.wounds;
  if(over){delete u.lastBranch;delete u.goldEdge;delete u.soulRemnants;delete u.knot;delete u.knotSpent;}
 }
}

