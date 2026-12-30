import {movementCapacity} from './combatStance';
/** A1 opt-in enemy controls. Legacy battles/hero skills never enter this contract. */
import type {Engine} from './engine';
import type {Battle,Unit,Projectile,Vec} from './types';
import {SKILLS} from './data';
import {leads} from './monsterPatterns';
import {segmentTerrain} from './math';
export type EnemyEffectSkill='HSH02'|'HWD02';
export interface EnemyEffectCast {
 version:1;serial:number;skill:EnemyEffectSkill;target:string;origin:Vec;angle:number;power:number;impact:Vec;radius:number;direction:number;
 createdTeamEnd:number;seen:boolean;offered:boolean;responded:boolean;wind:number;sceneVersion:number;offeredIds:string[];respondedIds:string[];
}
export interface EnemyEffectAttack {id:string;sourceId:string;target:string;skill:EnemyEffectSkill;direction:number;directionXY?:Vec;}
export interface EnemySoftBind {sourceId:string;attackId:string;remainingActions:1;factor:number;appliedRound:number;started:boolean;withheld:number;}
/** Serialized pre-HPX field. Validation preserves the rest of an old save;
 * WorldCombatEngine discards this field before native physics starts. */
export interface EnemyPush {sourceId:string;attackId:string;remaining:number;direction:number;}
const skillOK=(s:unknown):s is EnemyEffectSkill=>s==='HSH02'||s==='HWD02';
const live=(u?:Unit)=>!!u&&!u.dead&&u.hp>0&&!u.eaterCapturedBy;
const hero=(u?:Unit)=>live(u)&&u!.side===0&&!u!.summoned&&!u!.enthrall;
const effectPoint=(e:Engine,u:Unit):Vec=>({x:u.x,y:u.y-u.h*.45,xyz:e.worldEffectPoint(u),footZ:e.effectFoot(u)});
export function enemyEffectEligible(b:Battle,u:Unit,skill:string){return b.honroMonsterEffectsRevision===1&&u.side===1&&live(u)&&skillOK(skill)&&u.honroMonsterEffectSkill===skill;}
export function releaseEnemySoftBind(u:Unit,grace=1){const bind=u.enemySoftBind;if(!bind)return;if(!u.acted&&bind.started)u.moveLeft=Math.min(movementCapacity(u)*(u.bound>0?.45:1),u.moveLeft+bind.withheld);delete u.enemySoftBind;u.enemyControlGrace=Math.max(u.enemyControlGrace||0,grace);}
export function clearEnemyEffects(b:Battle){for(const u of b.units){delete u.knotTrap;delete u.enemyEffectCast;delete u.enemyEffectRecovery;delete u.enemyEffectCooldown;delete u.enemySoftBind;delete u.enemyPush;delete u.enemyControlGrace;}}
export function observeEnemyEffectWarning(e:Engine,ownerId:string,serial:number){const c=e.unit(ownerId)?.enemyEffectCast;if(!c||c.serial!==serial)return false;c.seen=true;offerEnemyEffectResponses(e);return true;}
export function offerEnemyEffectResponses(e:Engine){if(!e.canAct())return;const u=e.active!;if(!hero(u)||u.stunnedRound===e.b.round||u.meleeFollow==='ready')return;for(const owner of e.b.units){const c=owner.enemyEffectCast;if(c?.seen){if(!c.offeredIds.includes(u.id))c.offeredIds.push(u.id);if(c.target===u.id)c.offered=true;}}}
export function enemyEffectActionCompleted(e:Engine,u?:Unit){
 if(u&&u.side===1&&!u.acted&&!u.enemyEffectCast&&(u.enemyEffectCooldown||0)>0)u.enemyEffectCooldown!--;
 if(!u||u.acted||!hero(u)||e.b.side!==0||u.stunnedRound===e.b.round||u.meleeFollow==='ready')return;
 for(const owner of e.b.units){const c=owner.enemyEffectCast;if(c?.seen&&c.offeredIds.includes(u.id)){if(!c.respondedIds.includes(u.id))c.respondedIds.push(u.id);if(c.target===u.id)c.responded=true;}}
 if(u.enemySoftBind)releaseEnemySoftBind(u);else if(u.enemyControlGrace)u.enemyControlGrace--;
}
export function prepareEnemyEffect(e:Engine,u:Unit,skill:string,target:Unit,angle:number,power:number){
 if(!enemyEffectEligible(e.b,u,skill)||!hero(target))return false;
 const b=e.b,hit=effectPoint(e,target);
 if(b.honroMonsterReworkRevision===1&&b.units.some(v=>v.enemyEffectCast?.target===target.id||v.honroMonsterWindup?.target===target.id))return false;
 if(b.honroMonsterReworkRevision===1&&b.units.filter(v=>v.enemyEffectCast||v.honroMonsterWindup).length>=2)return false;
 if(!effectLineClear(e,u,hit))return false;
 u.enemyEffectCast={version:1,serial:b.nextId++,skill:skill as EnemyEffectSkill,target:target.id,origin:{x:u.x,y:u.y,xyz:e.worldEffectPoint(u),footZ:e.effectFoot(u)},angle,power,impact:hit,radius:e.effective(SKILLS[skill],u).radius,direction:target.x>=u.x?1:-1,createdTeamEnd:b.teamEnds[0],seen:!!(b as any).honroTopview,offered:false,responded:false,wind:b.wind,sceneVersion:b.sceneVersion,offeredIds:[],respondedIds:[]};
 u.enemyEffectCooldown=2;
 e.actorSound(u,'prepare',skill);
 u.intent=SKILLS[skill].name+' · 예고';e.message(`${u.name} · ${u.intent}`);e.finishAction(false,u);return true;
}
/** This ground burst is blocked by every intact terrain polygon, including
 * one-way platforms: their projectile pass-through rule does not permit this
 * effect to jump floors. Both endpoints are body centers, never feet. */
function effectSegmentClear(e:Engine,from:Vec,to:Vec){
 if(from.xyz&&to.xyz)return e.worldEffectLine(from.xyz,to.xyz);
 return !e.b.terrain.some(t=>!t.broken&&!!segmentTerrain(from,to,t,0));
}
function effectLineClear(e:Engine,u:Unit,to:Vec){
 const from=effectPoint(e,u);
 return e.effectDistance(from,to)<=1050&&e.effectHeight(from,to)<=450&&effectSegmentClear(e,from,to);
}
/** Only an already-budgeted enemy action may release a prepared attack. */
export function resolveEnemyEffect(e:Engine,u:Unit){
 const c=u.enemyEffectCast;if(!c)return false;const b=e.b,target=e.unit(c.target);
 delete u.enemyEffectCast;
 // Whoever leads the fight does not strike ground everyone has left: it hunts instead.
 if(leads(u)&&!b.units.some(v=>hero(v)&&c.respondedIds.includes(v.id)&&e.effectDistance(effectPoint(e,v),c.impact)<c.radius+v.r)){Object.assign(u.honroMonsterState??={},{cooldown:1,cooldownRound:b.round});return false;}
 if(!enemyEffectEligible(b,u,c.skill)||!hero(target)||!c.seen||!c.offered||!c.responded||b.teamEnds[0]<=c.createdTeamEnd||Math.hypot(u.x-c.origin.x,u.y-c.origin.y,c.origin.xyz?e.effectHeight(effectPoint(e,u),c.origin):0)>2||!effectLineClear(e,u,c.impact)){
  u.intent='예고 취소';e.finishAction(false,u);return true;
 }
 // Use the ordinary cast for cost, damage roll, attribution and action ownership,
 // then resolve the opt-in fixed footprint, not a wind-dependent projectile.
 if(!e.fireFor(u,c.skill,c.angle,c.power,true,undefined,target)){u.intent='예고 취소';e.finishAction(false,u);return true;}
 u.intent=SKILLS[c.skill].name+' · 발동';
 const projectiles=b.projectiles.filter(p=>p.owner===u.id&&p.shot===b.shot),p=projectiles[0];
 for(const shot of projectiles)e.remove(shot);
 if(!p)return true;
 p.x=c.impact.x;p.y=c.impact.y;
 e.fx('ring',p.x,p.y,p.color,c.radius);e.fx('burst',p.x,p.y,p.color,c.radius);

 let hit=false;
 for(const v of b.units){
  if(!enemyEffectEligible(b,u,c.skill))break;
  if(!hero(v)||v.stunnedRound===b.round||!c.respondedIds.includes(v.id))continue;
  const at=effectPoint(e,v);
  if(!effectLineClear(e,u,at)||!effectSegmentClear(e,c.impact,at))continue;
  const d=e.effectDistance(at,c.impact);if(d>=c.radius+v.r)continue;
  // All splash victims had a response; the named target alone receives control.
  p.enemyEffectAttack={id:`${b.session||'battle'}:${c.serial}`,sourceId:u.id,target:c.target,skill:c.skill,direction:c.direction,
   ...({ directionXY: { x: c.impact.x - c.origin.x, y: c.impact.y - (c.origin.y - u.h * .45) } })};
  hit=true;
  e.hurt(v,p.damage*(.42+.58*(1-Math.min(1,d/Math.max(1,c.radius)))),u.id,false,p,{...c.impact,effectRadius:c.radius});
 }
 if(!hit)u.intent=SKILLS[c.skill].name+' · 빗나감';
 // Only the responding hero can retrigger their missed knot, and only
 // during the next player turn. Keep one strand on the whole field.
 if(!hit&&c.skill==='HSH02'&&c.impact.xyz&&(b as any).tvCteCampaign&&!b.units.some(v=>v.knotTrap)){
  u.knotTrap={target:c.target,impact:c.impact,radius:c.radius*.65,until:b.teamEnds[0]+1,serial:c.serial};
 }
 return true;
}
/** A real direct hostile hit interrupts preparation once, never a DoT/HP poll. */
export function interruptEnemyEffect(e:Engine,u:Unit,sourceId:string,direct:boolean,p:Projectile|undefined,loss:number){
 const c=u.enemyEffectCast,source=e.unit(sourceId);
 if(!c||!direct||loss<=0||!source||e.allegiance(source)!==0||!enemyEffectEligible(e.b,u,c.skill))return;
 if(leads(u)&&loss<u.maxHp*.25)return;
 u.enemyEffectRecovery={attackId:`${sourceId}:${p?.shot??e.b.shot}:${p?.skill||'direct'}`,serial:c.serial};
 delete u.enemyEffectCast;e.actorSound(u,'unseal');u.intent='예고 끊김 · 회복';e.message(`${u.name} · 예고가 끊겼다.`);e.emit('change');
}
export function enemyEffectDamage(e:Engine,u:Unit,p:Projectile|undefined,hpLoss:number){
 const a=p?.enemyEffectAttack;if(!a||hpLoss<=0||!hero(u)||u.id!==a.target||p!.owner!==a.sourceId||p!.skill!==a.skill||p!.side!==1||p!.attackSide!==1)return;
 const source=e.unit(a.sourceId);if(!source||!enemyEffectEligible(e.b,source,a.skill))return;
 if(u.enemyEffectHits?.includes(a.id))return;
 u.enemyEffectHits=[...(u.enemyEffectHits||[]),a.id].slice(-64);
 if(a.skill==='HSH02'){
  if(u.enemySoftBind||(u.enemyControlGrace||0)>0||u.honroMonsterCondition||u.honroMonsterPushAt===e.b.teamEnds[1])return;
  u.enemySoftBind={sourceId:source.id,attackId:a.id,remainingActions:1,factor:.55,appliedRound:e.b.round,started:false,withheld:0};
  if(!u.acted)enemyEffectMovementBudget(u);
  e.fx('text',u.x,u.y-u.h-15,'#d0b2d1',14,'매듭 · 다음 행동 이동 55%');
 }
}
export function enemyEffectMovementBudget(u:Unit){const bind=u.enemySoftBind;if(bind&&!u.acted){const cap=Math.min(u.moveLeft,u.maxMove*bind.factor);bind.withheld=u.moveLeft-cap;u.moveLeft=cap;bind.started=true;}}
export function tickEnemyEffects(e:Engine){
 const b=e.b;if(b.honroMonsterEffectsRevision!==1||['won','lost'].includes(b.phase)){clearEnemyEffects(b);return;}
 for(const u of b.units){
  if(!live(u)||u.side!==1)delete u.enemyEffectRecovery;
  const trap=u.knotTrap;
  if(trap){
   const v=e.unit(trap.target);
   if(!v||!hero(v)||!enemyEffectEligible(b,u,'HSH02')||b.teamEnds[0]>=trap.until)delete u.knotTrap;
   else if(b.side===0&&v===e.active&&e.canAct()&&!v.acted&&!v.enemySoftBind&&!v.enemyControlGrace&&
    !v.honroMonsterCondition&&v.honroMonsterPushAt!==b.teamEnds[1]){
    const at=effectPoint(e,v);
    if(e.effectDistance(at,trap.impact)<=trap.radius&&effectSegmentClear(e,trap.impact,at)){
     v.enemySoftBind={sourceId:u.id,attackId:u.id+':knot:'+trap.serial,remainingActions:1,factor:.55,appliedRound:b.round,started:false,withheld:0};
     enemyEffectMovementBudget(v);delete u.knotTrap;e.fx('ring',at.x,at.y,'#edb7ff',trap.radius);
    }
   }
  }
  const c=u.enemyEffectCast;if(c){
   if(!enemyEffectEligible(b,u,c.skill)||!hero(e.unit(c.target)))delete u.enemyEffectCast;
   else if(b.teamEnds[0]>c.createdTeamEnd&&!c.responded){delete u.enemyEffectCast;if(!leads(u))u.enemyEffectRecovery={attackId:'response-window-expired',serial:c.serial};}
  }
  const bind=u.enemySoftBind;if(bind){const source=e.unit(bind.sourceId);if(!hero(u)||!source||!enemyEffectEligible(b,source,'HSH02'))releaseEnemySoftBind(u);}
 }
 offerEnemyEffectResponses(e);
}
/** Cancel corrupt optional effects without throwing away the player's battle/progress. */
export function validateEnemyEffects(b:Battle){
 const n=(x:unknown,min=0,max=1e9)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
 const id=(s:unknown)=>typeof s==='string'&&s.length>0&&s.length<=150;
 const vec=(v:any)=>v&&n(v.x,-200,b.width+200)&&n(v.y,-1800,b.height+200)&&
  (!v.xyz||[v.xyz.x,v.xyz.y,v.xyz.z].every(v=>n(v,-10000,10000)));
 if(b.honroMonsterEffectsRevision!==1){delete b.honroMonsterEffectsRevision;clearEnemyEffects(b);for(const p of b.projectiles){delete p.enemyEffectAttack;delete p.enemyEffectWind;}return;}
 let repaired=false;
 for(const u of b.units){
  if(u.enemyEffectCooldown!==undefined&&(!Number.isInteger(u.enemyEffectCooldown)||!n(u.enemyEffectCooldown,0,2))){delete u.enemyEffectCooldown;repaired=true;}
  const recovery=u.enemyEffectRecovery;if(recovery&&(!id(recovery.attackId)||!Number.isSafeInteger(recovery.serial)||!n(recovery.serial))){delete u.enemyEffectRecovery;repaired=true;}
  if(u.honroMonsterEffectSkill!==undefined&&!skillOK(u.honroMonsterEffectSkill)){delete u.honroMonsterEffectSkill;repaired=true;}
  const trap=u.knotTrap;
  if(trap&&(!vec(trap.impact)||!trap.impact.xyz||!id(trap.target)||!n(trap.radius,1,300)||!n(trap.until,0,b.teamEnds[0]+1)||!n(trap.serial))){delete u.knotTrap;repaired=true;}
  const c=u.enemyEffectCast;if(c&&!(c.version===1&&Number.isSafeInteger(c.serial)&&n(c.serial)&&skillOK(c.skill)&&u.honroMonsterEffectSkill===c.skill&&id(c.target)&&vec(c.origin)&&vec(c.impact)&&n(c.angle,-180,360)&&n(c.power,0,1)&&n(c.radius,0,300)&&[-1,1].includes(c.direction)&&n(c.createdTeamEnd)&&n(c.wind,-1000,1000)&&n(c.sceneVersion)&&Array.isArray(c.offeredIds)&&c.offeredIds.length<=80&&c.offeredIds.every(id)&&Array.isArray(c.respondedIds)&&c.respondedIds.length<=80&&c.respondedIds.every(v=>id(v)&&c.offeredIds.includes(v))&&[c.seen,c.offered,c.responded].every(x=>typeof x==='boolean')&&(!c.responded||c.offered)&&(!c.offered||c.seen))){delete u.enemyEffectCast;repaired=true;}
  const s=u.enemySoftBind;if(s&&!(id(s.sourceId)&&id(s.attackId)&&s.remainingActions===1&&s.factor===.55&&n(s.appliedRound)&&typeof s.started==='boolean'&&n(s.withheld,0,10000))){delete u.enemySoftBind;repaired=true;}
  const p=u.enemyPush;if(p&&!(id(p.sourceId)&&id(p.attackId)&&n(p.remaining,0,80)&&[-1,1].includes(p.direction))){delete u.enemyPush;repaired=true;}
  if(u.enemyControlGrace!==undefined&&(!Number.isInteger(u.enemyControlGrace)||!n(u.enemyControlGrace,0,2))){delete u.enemyControlGrace;repaired=true;}
  if(u.enemyEffectHits!==undefined&&(!Array.isArray(u.enemyEffectHits)||u.enemyEffectHits.length>64||!u.enemyEffectHits.every(id))){delete u.enemyEffectHits;repaired=true;}
 }
 for(const p of b.projectiles){const a=p.enemyEffectAttack;if(a&&!(id(a.id)&&id(a.sourceId)&&id(a.target)&&skillOK(a.skill)&&[-1,1].includes(a.direction))){delete p.enemyEffectAttack;delete p.enemyEffectWind;repaired=true;}}
 if(repaired)b.events=[...b.events,'손상된 몬스터 특수 효과만 취소했다. 전투 기록은 유지된다.'].slice(-30);
}
