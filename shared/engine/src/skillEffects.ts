/** SKILL-R · 턴을 넘겨 몸에 남는 효과의 상태와 정산. 수치는 skillRules.ts가 소유한다. */
import type {Engine} from './engine';
import type {Battle,Projectile,Unit,WorldPoint} from './types';
import type {DamageOrigin} from './damageVariance';
import {passiveRank} from './progression';
import {equipmentActor} from './equipment';
import {gearHas} from './equipmentCombat';
import {SKILLS} from './data';
import * as R from './skillRules';

export type CharmKind='manifest'|'light'|'betray'|'earth';
export type Grave=NonNullable<Battle['graves']>[number];
export const bossLike=(u:Unit)=>{const v=u as any;return !!(u.boss||u.honroMidboss||v.honroAct2Boss||v.honroAct3Boss||v.honroFinalBoss||v.honroStoryBoss||u.role==='boss'||u.id==='boss');};
/** 독의 최대 HP 비율과 섭혼이 닿지 않는 임무 구조물. */
const body=(u:Unit)=>!u.dead&&u.hp>0&&!u.eaterCapturedBy&&!u.honroObjectiveTarget;
const cause=(p:Partial<Projectile>):DamageOrigin=>({attackSide:p.attackSide,damageRoll:p.damageRoll,shot:p.shot,skill:p.skill,honroReportSource:p.honroReportSource} as DamageOrigin);

/* ── 약화 ── */
export function addWeakness(_e:Engine,u:Unit,row:NonNullable<Unit['weaken']>[number]){
 const rows=(u.weaken??=[]).filter(w=>w.kind!==row.kind);
 rows.push(row);u.weaken=rows;
}
export function graveAt(e:Engine,u:Unit):Grave|undefined{
 if(!e.b.graves?.length||e.allegiance(u)!==1||u.summoned)return;
 let best:Grave|undefined;const at=e.actorPoint(u);
 for(const g of e.b.graves)if(g.until>=e.b.round&&(!best||g.damage>best.damage)&&Math.hypot(at.x-g.xyz.x,at.y-g.xyz.y,at.z-g.xyz.z)<g.radius)best=g;
 return best;
}
const strongest=(e:Engine,u:Unit,key:'attack'|'armor')=>{
 let sum=0;for(const w of u.weaken??[])if(w.until>=e.b.round)sum+=w[key];
 return sum+(graveAt(e,u)?.[key]??0);
};
export const attackLoss=(e:Engine,u:Unit)=>Math.min(.6,(u.curseAttack||0)+strongest(e,u,'attack'));
export const armorLoss=(e:Engine,u:Unit)=>(u.curseArmor||0)+strongest(e,u,'armor');
export const weakOwner=(e:Engine,u:Unit)=>u.weaken?.find(w=>w.until>=e.b.round)?.owner??graveAt(e,u)?.owner;

/* ── 설오 ── */
export function poison(e:Engine,u:Unit,p:Projectile){
 const rule=R.poisonRule(p.skillRank);
 // 다시 맞으면 기간만 새로 잡고 더 센 독을 남긴다.
 e.skillSound('status',p.owner,p.skill,p.shot,u.id);
 u.poison={...cause(p),owner:p.owner,fraction:Math.max(rule.fraction,u.poison?.fraction??0),left:rule.ticks};
}
/** 행동 시작 때의 상처 수만큼 대상마다 한 번 더하고, 그 뒤 직접 맞은 살을 센다. */
export function wound(e:Engine,p:Projectile|undefined,u:Unit,t:Unit,actual:number,direct:boolean){
 const rank=passiveRank(u,'AP05');
 if(!rank||u.cls!=='archer'||u.summoned||t.side!==1||!p||!direct||p.followup||p.secondary||SKILLS[p.skill]?.cls!=='archer'||actual<=0)return;
 const w=(t.wounds??={})[u.id]??={count:0,shot:-1};
 const fresh=w.shot!==p.shot,before=w.count;w.shot=p.shot;w.count++;
 if(!fresh||!before||t.hp<=0)return;
 e.emit('fx',{name:'inkLine',x:t.x-9,y:t.y-t.h*.55,x2:t.x+14,y2:t.y-t.h*.55-7,color:'#af8372',size:1.2,targetId:t.id});
 e.actorSound(t,'echo','AP05');
 e.hurt(t,before*R.woundDamage(rank)*u.attack,u.id,false,undefined,undefined,'effect','AP05',{shot:p.shot} as Partial<Projectile>);
}

/* ── 담허 ── */
/** 다음 이동 기회 한 번을 막는다. 밀리고 떨어지는 힘은 그대로 받는다. */
export function freeze(e:Engine,u:Unit,owner:string){
 if(!body(u))return;
 u.frozen={owner,round:e.b.round};u.moveLeft=0;delete u.aiMove;delete u.moveTarget;u.moving=0;
}

/* ── 소단 ── */
export function applyPallor(e:Engine,u:Unit,p:Projectile){
 const v=R.pallorRule,owner=e.creditUnit(e.unit(p.owner)),gear=gearHas(p,'so_weak');
 addWeakness(e,u,{kind:'pallor',owner:owner?.id??p.owner,until:e.b.round+v.rounds-1,attack:v.attack+(gear?.05:0),armor:v.armor,spread:gear||undefined});
}
export function charms(e:Engine,u:Unit):CharmKind[]{
 const out:CharmKind[]=[],round=e.b.round;
 if((u.manifestedUntil??-1)>=round&&(u as any).honroManifestOwner)out.push('manifest');
 if(u.lightness&&u.lightness.until>=round)out.push('light');
 if((u.betrayalUntil??-1)>=round)out.push('betray');
 if(u.earthbind&&u.earthbind.until>=round)out.push('earth');
 return out;
}
export const charmed=(e:Engine,u:Unit)=>body(u)&&e.allegiance(u)===1&&!u.enthrall&&charms(e,u).length>0;
export function renewCharm(u:Unit,kind:CharmKind){if(u.charmThread)delete u.charmThread[kind];}
/** 혼맥 · 한 행동은 부적마다 한 턴만 늘린다. */
export function extendCharms(e:Engine,u:Unit,ownerId:string|undefined,action:string){
 const owner=ownerId?e.unit(ownerId):undefined,max=owner?R.charmExtension(passiveRank(owner,'OP02')):0;
 if(!max||u.dead)return;let extended=false;
 for(const kind of charms(e,u)){
  const row=(u.charmThread??={})[kind]??={extended:0,action:''};
  if(row.action===action||row.extended>=max)continue;
  row.action=action;row.extended++;extended=true;
  if(kind==='manifest')u.manifestedUntil!++;else if(kind==='betray')u.betrayalUntil!++;else if(kind==='light')u.lightness!.until++;else u.earthbind!.until++;
 }
 if(extended)e.fx('spark',u.x,u.y-u.h*.52,'#c99a94',18,undefined,{targetId:u.id,kind:'curse',skill:'OP02',rank:passiveRank(owner!,'OP02')});
}
/** 잔부 · 네 동행의 공격력에 곱한다. */
export function partyPower(e:Engine,u:Unit){
 if(!equipmentActor(u))return 1;
 let rate=0;for(const v of e.b.units)if(equipmentActor(v)&&!v.dead)rate=Math.max(rate,R.partyCharm(passiveRank(v,'OP01')));
 return rate?1+rate*e.b.units.filter(v=>charmed(e,v)).length:1;
}
/** 들어 올린 몸은 공중의 목표 높이에 머문다. 천장과 도달 높이는 HPX가 정한다. */
export function hoist(e:Engine,u:Unit,p:Projectile){
 if(!body(u)||u.fixed||u.hoist)return false;
 const rule=R.hoistRule(p.skillRank);
 if(!e.raiseActor(u,rule.height))return false;
 e.skillSound('reverse',p.owner,p.skill,p.shot,u.id);
 u.hoist={...cause(p),owner:p.owner,shot:p.shot,rank:R.rankOf(p.skillRank),until:e.b.round+rule.rounds-1};
 u.moveLeft=0;delete u.aiMove;delete u.moveTarget;u.jumping=false;
 return true;
}
export function dropHoist(e:Engine,u:Unit){
 const h=u.hoist;if(!h)return;
 delete u.hoist;e.lowerActor(u,{owner:h.owner,skill:'O03',shot:h.shot!,attackSide:h.attackSide});
}
export function applyLightness(e:Engine,u:Unit,p:Projectile,bonus=0){
 const v=R.lightnessRule(p.skillRank);
 renewCharm(u,'light');
 u.lightness={...cause(p),owner:e.creditUnit(e.unit(p.owner))?.id??p.owner,rank:R.rankOf(p.skillRank),until:e.b.round+v.rounds-1+bonus,
  mass:v.mass,damage:v.damage,ledger:u.lightness?.ledger??{}};
}
/** 실제로 전달된 충격량을 시전별로 적어 두고, 누적 목표 피해에서 이미 준 몫만 뺀다. */
export function lightnessImpulse(e:Engine,u:Unit,row:{owner:string;skill:string;shot:number},j:number){
 const l=u.lightness;if(!l||l.until<e.b.round||u.dead||!(j>0))return;
 const side=e.attackSide(row.owner);if(side!==undefined&&side===e.allegiance(u))return;
 const entry=l.ledger[`${row.owner}:${row.skill}:${row.shot}`]??={total:0,paid:0,wait:LIGHT_SETTLE*.6};
 entry.total+=j;
}
const LIGHT_SETTLE=.4;
function settleLightness(e:Engine,u:Unit,dt:number){
 const l=u.lightness!;
 for(const [key,row] of Object.entries(l.ledger)){
  row.wait-=dt;if(row.wait>0)continue;
  const due=Math.floor(row.total/100*l.damage+1e-6)-row.paid;
  if(due<1){if(row.quiet===row.total&&!e.b.projectiles.length&&!e.b.hpxWinds?.length)delete l.ledger[key];else row.quiet=row.total;continue;}
  row.paid+=due;row.wait=LIGHT_SETTLE;
  e.fx('spark',u.x,u.y-u.h*.5,'#d8c39a',20,undefined,{targetId:u.id,kind:'curse',skill:'O06',rank:l.rank});
  e.hurt(u,due,l.owner,false,undefined,undefined,'effect','O06',{shot:l.shot} as Partial<Projectile>);
  if(u.dead)return;
 }
}
export function plantGrave(e:Engine,u:Unit){
 const bind=u.earthbind;if(!bind||bind.until<e.b.round||e.allegiance(u)!==1)return;
 const v=R.earthbindRule(bind.rank),at=e.actorPoint(u);
 (e.b.graves??=[]).push({id:e.b.nextId++,owner:bind.owner,attackSide:bind.attackSide,damageRoll:bind.damageRoll,shot:bind.shot,x:u.x,y:u.y,xyz:at,radius:v.radius,rank:R.rankOf(bind.rank),
  until:e.b.round+v.fieldRounds,damage:bind.damage*v.fieldDamage,attack:v.attack,armor:v.armor});
 e.fx('ring',u.x,u.y,'#a88f9c',v.radius*112.5,undefined,{targetId:u.id,kind:'curse',skill:'O10',rank:bind.rank??1});
 e.skillSound('field',bind.owner,'O10',bind.shot,u.id);
}
/** 고운 매듭 */
export function tieKnot(e:Engine,u:Unit){
 const rank=u.cls==='occultist'&&equipmentActor(u)?passiveRank(u,'OP04'):0;if(!rank||u.dead)return;
 const rule=R.knotRule(rank),near=e.b.units.filter(v=>v!==u&&equipmentActor(v)&&!v.dead&&v.hp>0&&e.actorGap(u,v)<=rule.tie)
  .sort((a,b)=>e.actorGap(u,a)-e.actorGap(u,b)||a.id.localeCompare(b.id));
 const ally=near.find(v=>u.knotSpent?.round!==e.b.round||u.knotSpent.ally!==v.id);
 if(!ally){return;}
 u.knot={ally:ally.id,rank};
 e.fx('spark',ally.x,ally.y-ally.h*.45,'#c7746d',22,undefined,{targetId:ally.id,kind:'ward',skill:'OP04',rank});
}
function loosenKnot(e:Engine,u:Unit){
 const k=u.knot!,ally=e.unit(k.ally);
 if(u.dead||!ally||ally.dead){delete u.knot;return;}
 const rule=R.knotRule(k.rank);if(e.actorGap(u,ally)<=rule.release)return;
 delete u.knot;u.knotSpent={ally:ally.id,round:e.b.round};
 for(const v of [u,ally]){
  const before=v.shield,ward=Math.round(v.maxHp*rule.ward);
  if(ward>v.shield){v.shield=ward;(globalThis as any).HonroProgression?.shieldAdded(e.b,v,u.id,before);}
  v.shieldUntil=Math.max(v.shieldUntil??0,e.b.teamEnds[1]+1);
  e.fx('ring',v.x,v.y-v.h*.5,'#d59a8d',30,undefined,{targetId:v.id,kind:'ward',skill:'OP04',rank:k.rank});
 }
 e.actorSound(u,'unseal','OP04');
}

/** 고정 스텝마다. 상태가 없는 몸은 지나친다. */
export function stepEffects(e:Engine,dt:number){
 for(const u of e.b.units){
  if(u.lightness)settleLightness(e,u,dt);
  if(u.knot)loosenKnot(e,u);
 }
}
/** 새 라운드의 첫 정산. 지난 라운드의 독과 지박장이 여기서 피해를 준다. */
export function roundEffects(e:Engine){
 const b=e.b;
 for(const u of [...b.units]){
  if(u.poison&&body(u)){
   const v=u.poison,part=v.fraction*(bossLike(u)?R.poisonRule(1).boss:1);
   e.hurt(u,Math.max(1,u.maxHp*part),v.owner,false,undefined,undefined,'effect','A07',{shot:v.shot} as Partial<Projectile>);
   e.fx('spark',u.x,u.y-u.h*.45,'#7f9a63',20,undefined,{targetId:u.id,kind:'curse',skill:'A07',rank:1});
   if(--v.left<=0)delete u.poison;
  }
  if(u.dead){delete u.poison;continue;}
  const grave=graveAt(e,u);
  if(grave&&!u.dead)e.hurt(u,grave.damage,grave.owner,false,undefined,undefined,'normal','O10',{skill:'O10',shot:grave.shot,attackSide:grave.attackSide,damageRoll:grave.damageRoll,autonomous:true} as Partial<Projectile>);
  if(u.weaken){u.weaken=u.weaken.filter(w=>w.until>=b.round);if(!u.weaken.length)delete u.weaken;}
  if(u.lightness&&u.lightness.until<b.round){delete u.lightness;if(!u.dead)e.actorSound(u,'unseal','O06');}
  if(u.hoist&&u.hoist.until<b.round)dropHoist(e,u);
 }
 if(b.graves){b.graves=b.graves.filter(g=>g.until>b.round);if(!b.graves.length)delete b.graves;}
 if(b.screens){b.screens=b.screens.filter(s=>s.until>=b.round&&s.left>0);if(!b.screens.length)delete b.screens;}
}
/** 자력 이동을 막는 상태. 외력과 공격은 막지 않는다. */
export const rooted=(e:Engine,u:Unit)=>!!(u.hoist||u.frozen||u.earthbind&&u.earthbind.until>=e.b.round);
export function finishActorEffects(e:Engine,u:Unit){
 if(u.frozen)delete u.frozen;
 if(u.side===0)tieKnot(e,u);
}
/** 죽거나 편을 옮긴 몸에서 떼어낼 상태. */
export function clearEffects(e:Engine,u:Unit){
 delete u.poison;delete u.wounds;delete u.weaken;delete u.frozen;delete u.lightness;delete u.charmThread;
 if(u.hoist)dropHoist(e,u);
}
export type {WorldPoint};
