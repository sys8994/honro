import type {Battle,Unit,Skill,Projectile,Terrain,Vec} from './types';
import type {EquipmentAttack,EquipmentUnitState,DamageOrigin} from './damageVariance';
import type {Engine,Collision,Prediction} from './engine';
import {equipmentActor,equipmentEffect,equipmentParam,equipmentSkillModifier,EQUIPMENT_MAP} from './equipment';
import {attackForSkill} from './existence';
import {SKILLS} from './data';
import {terrainRectIntersects,clamp,STEP} from './math';
import {validTerrainContactPose} from './locomotion';
export const gearState=(u:Unit):EquipmentUnitState=>u.equipmentState??=( {version:1} );
export const gearCycle=(b:Battle)=>b.round;
export function gearHas(p:DamageOrigin|undefined,id:string){return !!p?.equipment?.items.some(key=>EQUIPMENT_MAP[key]?.effectId===id);}
/** 2026-12-06 decision: reserve part of the existing terminal arrow budget;
 * the spirit return has its own 40 N·s event, independent of damage scaling. */
export const GEAR_PIERCE_TERMINAL_SHARE=.75;
export const GEAR_PIERCE_FINISH_SHARE=.25;
export const GEAR_SPIRIT_RETURN_IMPULSE=40;
export function gearAttackImpulse(p:Partial<Projectile>|undefined){
 if(!p)return;
 if(p.skill==='A02'&&gearHas(p,'se_pierce')){
  if(p.secondary&&p.autonomous&&p.equipment?.finishUsed&&(p.equipment.finishCount||0)>0)
   return {revision:1 as const,kind:'pierceFinish' as const,share:GEAR_PIERCE_FINISH_SHARE,count:p.equipment!.finishCount!};
  if(gearBody(p)&&!p.equipment?.finishUsed)
   return {revision:1 as const,kind:'pierce' as const,terminalShare:GEAR_PIERCE_TERMINAL_SHARE};
 }
 if(p.skill==='O01'&&p.equipment?.returning&&gearHas(p,'so_basic'))
  return {revision:1 as const,kind:'spiritReturn' as const,amount:GEAR_SPIRIT_RETURN_IMPULSE};
}
export function gearCapture(u:Unit,s:Skill,damage:number,grounded:boolean,cycle:number,tactical=false,majorMove=false):EquipmentAttack|undefined{
 if(!equipmentActor(u))return;
 const air=!grounded||u.jumping||u.airborne,jumped=u.equipmentState?.jumpCycle===cycle,a=attackForSkill(s);
 const soulGround=tactical&&!air&&!jumped?equipmentParam(u,'so_ground','nonSoulToSoul',0):0;
 const vector=equipmentEffect(u,'co_soul')?
  (jumped||majorMove?{form:a.form*.5,qi:a.qi*.5,soul:a.soul+(a.form+a.qi)*.5}:{form:a.form*.7,qi:a.qi+a.form*.3,soul:a.soul}):
  soulGround?{form:a.form*(1-soulGround),qi:a.qi*(1-soulGround),soul:a.soul+(a.form+a.qi)*soulGround}:undefined;
 return{version:1,items:[...(u.equipmentIds||[])],airborne:air,jumped,lowFocus:u.maxFocus>0&&u.focus/u.maxFocus<=.4,rootDamage:damage,skillDamage:1+equipmentSkillModifier(u,s.id).damage,vector};
}
export function gearBody(p:Partial<Projectile>|undefined){return !!p&&!!p.skill&&typeof p.vx==='number'&&typeof p.vy==='number'&&!p.secondary&&!p.autonomous&&!p.followup&&!p.echoSource&&!(p.child&&p.mode!=='crescent')&&p.mode!=='stake'&&p.mode!=='keeperBinding'&&!(p as any).keeperReturned;}
export function gearLoan(u:Unit,cost:number){const missing=Math.max(0,cost-u.focus);return equipmentEffect(u,'co_costly')&&!u.equipmentState?.loanUsed&&cost>0&&missing>0&&missing<=u.maxFocus*.2+1e-8?missing:0;}
export function gearCanPay(u:Unit,cost:number){return u.focus>=cost||gearLoan(u,cost)>0;}
export function gearPay(u:Unit,cost:number,tactical=false){if(tactical&&cost>0&&u.equipmentState?.reserveReady)delete u.equipmentState.reserveReady;const loan=gearLoan(u,cost);if(loan){u.focus+=loan;const st=gearState(u);st.loanUsed=true;st.regenHalf=true;}u.focus=Math.max(0,u.focus-cost);}
export const gearTactical=(b:Battle)=>b.honroEquipmentRewardRevision===2;
export function gearReserveDiscount(b:Battle,u:Unit){
 return gearTactical(b)&&u.equipmentState?.reserveReady?equipmentParam(u,'da_reserve','discount',0):0;
}
export function gearJumpCost(b:Battle,u:Unit,native:number){
 const scale=gearTactical(b)&&u.equipmentState?.jumpCycle!==gearCycle(b)?equipmentParam(u,'hw_takeoff','costScale',1):1;
 return native*scale;
}
export function gearShield(e:Engine,u:Unit,fraction:number){
 const shield=Math.ceil(u.maxHp*fraction);
 if(u.shield>=shield)return false;
 u.shield=shield;u.shieldUntil=Math.max(u.shieldUntil??0,e.b.teamEnds[1]+1);
 e.fx('ring',u.x,u.y-u.h*.5,'#b6d1c1',30,undefined,{targetId:u.id,kind:'ward',skill:''});
 return true;
}
export function gearDefend(e:Engine,u:Unit){
 if(!gearTactical(e.b)||!equipmentActor(u))return;
 if(equipmentEffect(u,'da_reserve'))gearState(u).reserveReady=true;
 if(equipmentEffect(u,'hw_brace')&&e.grounded(u)&&u.equipmentState?.braceSpent!==gearCycle(e.b))gearState(u).braceCycle=gearCycle(e.b);
 if(!equipmentEffect(u,'da_cover'))return;
 const range=equipmentParam(u,'da_cover','range',310),head={x:u.x,y:u.y-u.h*.5};
 const allies=e.b.units.filter(v=>v!==u&&equipmentActor(v)&&!v.dead&&v.hp>0&&v.hp<v.maxHp&&((e.b as any).honroTopview||Math.abs(v.y-u.y)<=75)&&(e.spatialDistance(v,u)??Math.hypot(v.x-u.x,v.y-u.y))<=range)
  .sort((a,b)=>(e.spatialDistance(a,u)??Math.abs(a.x-u.x))-(e.spatialDistance(b,u)??Math.abs(b.x-u.x))||a.hp/a.maxHp-b.hp/b.maxHp||a.id.localeCompare(b.id));
 const ally=allies.find(v=>e.spatialDistance(v,u)===undefined?!e.projectileCollision(head,{x:v.x,y:v.y-v.h*.5},1,u.id,[],false):e.spatialDefendLink(v,u));
 if(ally&&gearShield(e,ally,equipmentParam(u,'da_cover','fraction',.05))){
  (globalThis as any).HonroProgression?.shieldAdded(e.b,ally,u.id,0);
 }
}
export function gearJumpLanding(e:Engine,u:Unit){
 if(!gearTactical(e.b)||u.dead||u.hp<=0||!equipmentEffect(u,'so_land')||
    !(e.usesWorldPhysics?e.grounded(u):validTerrainContactPose(e.b.terrain,u)))return;
 const st=u.equipmentState,cycle=gearCycle(e.b);
 if(st?.jumpCycle!==cycle||st.landingShieldCycle===cycle)return;
 st.landingShieldCycle=cycle;gearShield(e,u,equipmentParam(u,'so_land','fraction',.04));
}
export function gearHighGround(e:Engine,target:Unit,owner:string,p?:Projectile){
 if(!gearTactical(e.b)||!p||target.dead||target.hp<=0||target.side!==1||target.boss||target.honroMidboss||target.fixed||target.honroObjectiveTarget)return;
 const caster=e.unit(owner);
 if(!caster||caster.cls!=='archer'||!equipmentActor(caster)||!gearBody(p)||!gearHas(p,'se_drop')||
  SKILLS[p.skill]?.cls!=='archer'||!p.mode.toLowerCase().includes('arrow'))return;
 const y=p.launchY??p.returnY,gap=equipmentParam(caster,'se_drop','highGroundGap',140);
 const spatialGap=e.spatialHighGroundGap(p,target);
 const heightGap=spatialGap??((e as any).elevation?(e as any).elevation({x:p.launchX??caster.x,y:p.returnY-caster.h*.5})-(e as any).elevation({x:target.x,y:target.y-target.h*.5}):target.y-target.h*.5-y);
 if(!Number.isFinite(y)||heightGap<(spatialGap===undefined?gap:1.5)||caster.equipmentState?.highGroundCycle===gearCycle(e.b))return;
 gearState(caster).highGroundCycle=gearCycle(e.b);
 target.slowed={factor:Math.max(target.slowed?.factor||0,equipmentParam(caster,'se_drop','highGroundSlow',.18)),expires:Math.max(target.slowed?.expires||0,e.b.round+1)};
 e.fx('text',target.x,target.y-target.h-15,'#cedbc2',12,'고지 사격 · 감속');
}
export function gearTurn(u:Unit){const st=u.equipmentState;if(!st)return;delete st.jumpCycle; if(st.movePenalty){u.moveLeft*=.9;delete st.movePenalty;} }
export function gearRegen(u:Unit,regen:number){if(!u.equipmentState?.regenHalf)return regen;delete u.equipmentState.regenHalf;return regen*.5;}
export function gearEnemyBody(e:Engine,u:Unit,owner:string,p?:Partial<Projectile>){const src=e.unit(owner);return equipmentActor(u)&&!!src&&e.allegiance(src)===1&&!src.summoned&&!src.enthrall&&gearBody(p);}
/** Only an actual paid normal hit can consume protection. No preview mutates it. */
export function gearGuard(e:Engine,u:Unit,owner:string,p:Partial<Projectile>|undefined,hpDamage:number){
 if(!gearEnemyBody(e,u,owner,p))return hpDamage;
 if(!equipmentEffect(u,'co_low_mp')&&!equipmentEffect(u,'co_noncrit'))return hpDamage;
 const st=gearState(u);delete st.guardImpact;
 if(!equipmentEffect(u,'co_low_mp')||hpDamage<=0)return hpDamage;
 const cycle=gearCycle(e.b),cost=u.maxFocus*.05;if(st.guardCycle===cycle||u.focus+1e-8<cost)return hpDamage;
 u.focus-=cost;st.guardCycle=cycle;st.guardImpact={owner,shot:p?.shot??e.b.shot,scale:.25};e.fx('ring',u.x,u.y-u.h*.5,'#b9c9c3',30,undefined,{targetId:u.id,kind:'ward',skill:''});return hpDamage*.85;
}
export function gearImpulse(e:Engine,u:Unit,vx:number,vy:number,p?:Partial<Projectile>){
 if(!gearEnemyBody(e,u,p?.owner||'',p))return{vx,vy};
 const st=gearState(u),cycle=gearCycle(e.b);
 if(equipmentEffect(u,'co_noncrit')&&st.anchorCycle!==cycle&&e.grounded(u)&&!u.jumping&&!u.airborne&&(Math.abs(vx)+Math.abs(vy)>0)){st.anchorCycle=cycle;st.movePenalty=true;st.guardImpact={owner:p!.owner!,shot:p?.shot??e.b.shot,scale:0};e.fx('spark',u.x,u.y-4,'#c6b898',24);return{vx:0,vy:0};}
 const receipt=st.guardImpact;
 const previous=receipt&&receipt.owner===p?.owner&&receipt.shot===(p?.shot??e.b.shot)?receipt.scale:1;
 const braces=gearTactical(e.b)&&st.braceCycle===cycle&&st.braceSpent!==cycle&&Math.abs(vx)+Math.abs(vy)>0;
 if(braces)st.braceSpent=cycle;
 const scale=braces?Math.min(previous,equipmentParam(u,'hw_brace','knockbackScale',.60)):previous;
 return{vx:vx*scale,vy:vy*scale};
}
export function gearAlly(e:Engine,u:Unit,owner:Unit,p:Partial<Projectile>){
 if(u.dead||owner.dead||!gearBody(p)||!equipmentActor(owner)||!equipmentActor(u)||u.id===owner.id||e.allegiance(u)!==e.allegiance(owner))return false;
 if(gearHas(p,'co_cursed')&&u.hp<u.maxHp&&owner.hp>owner.maxHp*.2&&gearState(owner).healCycle!==gearCycle(e.b)){
  const amount=Math.min(u.maxHp*.15,u.maxHp-u.hp,(owner.hp-owner.maxHp*.2)*3);if(amount<=0)return false;
  owner.hp-=amount/3;u.hp+=amount;gearState(owner).healCycle=gearCycle(e.b);
  // System heal drains eligible wounds without minting healing contribution/XP.
  (globalThis as any).HonroProgression?.recordHeal(e.b,u,'',amount);
  (globalThis as any).HonroClearReport?.heal(e.b,u,owner.id,amount,p.skill);e.fx('ring',u.x,u.y-u.h*.5,'#b6c79f',34,undefined,{targetId:u.id,kind:'restore',skill:''});e.fx('text',u.x,u.y-u.h-12,'#c5d5b0',14,'+'+Math.round(amount));return true;
 }
 return false;
}
export function gearDanger(e:Engine,u:Unit,x:number,y:number){
 if((u as any).honroAct4Recovering)return true;
 if(e.b.waters.some(w=>(w.frozen||0)<=0&&x+u.r>=w.x&&x-u.r<=w.x+w.w&&y>=w.y-4&&(w.kind==='lava'||w.depth>u.h*.4)))return true;
 const b=e.b as any,policies=b.honroAct4Design?.waterPolicies||[],live=b.honroAct4PreviewState?.tide?.surface;
 return policies.some((z:any)=>['recover','lethal'].includes(z.kind)&&x+u.r>z.x1&&x-u.r<z.x2&&y>Math.min(z.surface,Number.isFinite(live)?live:z.surface)-10);
}
/** A ground path is verified before it is animated; no endpoint teleport. */
export function gearGroundPath(e:Engine,u:Unit,dx:number,dy=0){
 if((e as any).gearPath)return u.dead||u.fixed||u.eaterCapturedBy||u.carriedBy!==undefined||u.summonFloating?[]:(e as any).gearPath(u,dx,dy) as Vec[];
 if(u.dead||u.fixed||u.eaterCapturedBy||u.carriedBy!==undefined||u.summonFloating||!Number.isFinite(dx)||Math.abs(dx)<2||!validTerrainContactPose(e.b.terrain,u)||gearDanger(e,u,u.x,u.y))return [];
 const points:Vec[]=[{x:u.x,y:u.y}],steps=Math.ceil(Math.abs(dx)/6);let last=points[0];
 for(let n=1;n<=steps;n++){
  const x=u.x+dx*n/steps;if(x<25||x>e.b.width-25)return [];const floor=e.surface(x,last.y-8,last.y+10);if(!floor||Math.abs(floor.y-last.y)>10)return [];
  const pose={...u,x,y:floor.y};
  if(!validTerrainContactPose(e.b.terrain,pose)||e.b.units.some(t=>!t.dead&&!t.eaterCapturedBy&&t.id!==u.id&&Math.abs(t.x-x)<t.r+u.r&&Math.abs(t.y-floor.y)<Math.min(t.h,u.h)))return [];
  if(gearDanger(e,u,x,floor.y))return [];
  const wall=e.sweepBody(u,last,{x,y:floor.y});if(wall&&wall.n.y>=-.01)return [];
  points.push(last={x,y:floor.y});
 }
 return points;
}
export function gearMove(e:Engine,u:Unit,dx:number,dy=0){const points=gearGroundPath(e,u,dx,dy);if(points.length<2)return false;gearState(u).motion={points,cursor:0};u.vx=u.vy=0;delete u.moveTarget; e.emit('fx',{name:'inkLine',x:u.x,y:u.y-u.h*.5,x2:points.at(-1)!.x,y2:points.at(-1)!.y-u.h*.5,color:'#c5c2a8',size:1.8});return true;}
export function gearStepMove(e:Engine,u:Unit,dt:number){const st=u.equipmentState,m=st?.motion;if(!m)return false;if(u.dead||u.fixed||u.eaterCapturedBy||u.carriedBy!==undefined||u.airborne){delete st!.motion;return false;}
 if(e.usesWorldPhysics){if(!e.driveWorldGear(u,m.points.at(-1)!,dt))delete st!.motion;return true;}
 m.cursor=Math.min(m.points.length-1,m.cursor+dt*150);const at=m.points[Math.floor(m.cursor)];
 const pose={...u,x:at.x,y:at.y},wall=e.sweepBody(u,{x:u.x,y:u.y},at);
 if((e as any).gearPath ? Math.hypot(at.x-u.x,at.y-u.y)>1&&!(e as any).gearPath(u,at.x-u.x,at.y-u.y).length : wall&&wall.n.y>=-.01||gearDanger(e,u,at.x,at.y)||!validTerrainContactPose(e.b.terrain,pose)){delete st!.motion;return true;}
 u.x=at.x;u.y=at.y;u.vx=u.vy=0;u.airborne=u.jumping=false;u.moving=.1;
 if(m.cursor>=m.points.length-1)delete st!.motion;return true;
}
export function gearFrostSlow(e:Engine,u:Unit){if(u.side!==1||u.dead)return 0;for(const z of e.b.zones){if(!z.equipmentFrost||z.expires<e.b.round||!e.attackAllows(u,z.owner,z))continue;const spatial=e.spatialFrostDistance(u,z);if(spatial!==undefined){if(spatial<=z.radius+u.r)return .35;continue;}if(Math.hypot(u.x-z.x,u.y-u.h*.5-z.y)>z.radius+u.r)continue;if(!e.projectileCollision({x:z.x,y:z.y-3},{x:u.x,y:u.y-u.h*.5},1,z.owner,[],false))return .35;}return 0;}
export function gearAddFrost(e:Engine,p:Projectile){if(!gearHas(p,'da_heal')||!gearBody(p)||p.skill!=='M02')return;const spatial=p.worldFragment&&e.spatialFrostAnchor(p);if(p.worldFragment&&!spatial)return;const floor=p.planar?null:e.surface(p.x,p.y,p.y+160),ground=floor&&!e.projectileCollision(p,{x:p.x,y:floor.y-2},1,p.owner,[],false);const y=ground?floor!.y-2:p.y;e.b.zones=e.b.zones.filter(z=>!z.equipmentFrost||z.owner!==p.owner);e.b.zones.push({id:e.b.nextId++,kind:'frost',equipmentFrost:true,x:spatial?spatial.x:p.x,y:spatial?spatial.y:y,worldAnchor:spatial?spatial.xyz:undefined,radius:160,owner:p.owner,side:p.side,attackSide:p.attackSide,damage:0,expires:e.b.round});e.fx('ring',p.x,y,'#b1c9c7',160);}
export function gearWallContact(e:Engine,u:Unit,n:Vec){const st=u.equipmentState;if(!st?.wallSlow||!(e.b as any).honroTopview&&(Math.abs(n.x)<.65||n.y<-.35))return;if(st.wallSlow.until>=e.b.round&&!u.boss&&!u.honroMidboss&&!u.fixed){u.slowed={factor:Math.max(.35,u.slowed?.factor||0),expires:Math.max(e.b.round+1,u.slowed?.expires||0)};e.fx('text',u.x,u.y-u.h-12,'#c7c6a9',13,'벽에 걸림');}delete st.wallSlow;}
export function gearEarthMove(e:Engine,u:Unit,before:Vec){const anchor=u.earthbind?.equipmentPull;if(!anchor||anchor.used||u.earthbind!.until<e.b.round||Math.hypot(u.x-before.x,u.y-before.y)<.5)return;anchor.used=true;if(u.boss||u.honroMidboss||u.fixed||!e.spatialEarthPullAllowed(u,anchor))return;const dx=anchor.x-u.x,dy=anchor.y-u.y,k=Math.min(1,140/(Math.hypot(dx,dy)||1));if((e as any).gearPath)gearMove(e,u,dx*k,dy*k);else gearMove(e,u,clamp(dx,-140,140));}
/** U26 reserved: current terrain tags do not identify all ordinary wood safely. */
export function gearPreservesWood(_e:Engine,_t:Terrain,_owner:string,_p?:Partial<Projectile>){return false;}
export function gearSpreadWeak(e:Engine,dead:Unit){
 const mark=dead.equipmentState?.weak;if(!mark||mark.used||mark.spread||mark.expires<e.b.round)return;
 mark.used=true;const owner=e.unit(mark.owner);if(!owner)return;
 const targets=e.b.units.filter(t=>!t.dead&&t.id!==dead.id&&t.side===1&&!t.honroObjectiveTarget&&!t.enthrall&&e.attackAllows(t,owner.id)&&(e.spatialDistance(t,dead)??Math.hypot(t.x-dead.x,t.y-dead.y))<=450)
  .sort((a,b)=>(e.spatialDistance(a,dead)??Math.hypot(a.x-dead.x,a.y-dead.y))-(e.spatialDistance(b,dead)??Math.hypot(b.x-dead.x,b.y-dead.y))||a.id.localeCompare(b.id));
 const t=targets.find(t=>e.spatialDistance(t,dead)===undefined?!e.projectileCollision({x:dead.x,y:dead.y-dead.h*.5},{x:t.x,y:t.y-t.h*.5},1,owner.id,[],false):e.spatialLinkClear(dead,t));if(!t)return;
 const turns=Math.max(1,Math.min(2,mark.expires-e.b.round+1));if(!(t.curseAttack||0))(t as any).honroWeakOwner=owner.id;if(!(t.curseArmor||0))(t as any).honroArmorOwner=owner.id;t.curseTurns=Math.max(t.curseTurns||0,turns);t.curseOwner=owner.id;t.curseAttack=Math.max(t.curseAttack||0,dead.curseAttack||0);t.curseArmor=Math.max(t.curseArmor||0,dead.curseArmor||0);gearState(t).weak={owner:owner.id,expires:e.b.round+turns-1,spread:true,used:true};e.fx('ring',t.x,t.y-t.h*.5,'#b9b9a0',40);
}
export function gearTravelSpent(p:Projectile){const a=p.equipment;return a?.travelMax!==undefined&&(a.travelled||0)>=a.travelMax;}

/** Secondary finish uses cover and keeps the cast's damage sample, never its primary on-hit effects. */
export function gearFinish(e:Engine,p:Projectile,exclude?:string){
 if(!gearHas(p,'se_pierce')||!gearBody(p)||p.equipment!.finishUsed)return;
 p.equipment!.finishUsed=true;if(p.xyz&&e.spatialPierceFinish(p,120,exclude))return;const x=p.x,y=p.y,attack={...p,secondary:true,child:true,autonomous:true,directId:undefined};
 const targets=[...e.blastUnitTargets(x,y,120,p.owner,false,attack)].filter(({unit:t})=>t.id!==exclude&&!e.projectileCollision({x,y},{x:t.x,y:t.y-t.h*.5},1,p.owner,[],false));
 attack.equipment={...p.equipment!,items:[...p.equipment!.items],finishCount:targets.length};
 e.blast(x,y,120,p.equipment!.rootDamage*.45,p.owner,false,attack,0,undefined,targets);
}

export function gearReturn(e:Engine,p:Projectile,h:Collision){
 if(p.equipment?.returning){if(h.unit)e.hurt(h.unit,p.damage,p.owner,false,p,h);e.remove(p);return true;}
 if(p.skill!=='O01'||!h.terrain||!gearHas(p,'so_basic')||!gearBody(p))return false;
 const x=p.x+h.n.x*(p.radius+2),y=p.y+h.n.y*(p.radius+2),targets=[...e.blastUnitTargets(p.x,p.y,p.blast,p.owner,false,p)],hit=targets.map(t=>t.unit.id);
 e.blast(p.x,p.y,p.blast,p.damage,p.owner,false,p,0,undefined,targets);
 const dx=(p.launchX??p.returnX)-x,dy=(p.launchY??p.returnY)-y,n=Math.hypot(dx,dy)||1,gear=structuredClone(p.equipment!);
 gear.returning=true;gear.travelX=x;gear.travelY=y;gear.travelMax=Math.min(600,p.flightRange?.distance===undefined?600:Math.max(0,p.flightRange.distance-Math.hypot(p.x-p.flightRange.x,p.y-p.flightRange.y)));
 const q:Projectile={...p,equipment:gear,id:e.b.nextId++,mode:'arrow',x,y,vx:dx/n*850,vy:dy/n*850,prevVy:dy/n*850,damage:p.equipment!.rootDamage*.5,blast:0,radius:3,secondary:true,child:true,autonomous:true,hit,trail:[{x,y}],gravityScale:0,wind:0,drag:0,fuseAt:undefined,directId:undefined};e.remove(p);e.b.projectiles.push(q);return true;
}

export function gearLandingRetreat(e:Engine,u:Unit){const st=u.equipmentState;if(st?.landingRetreat===undefined)return;if(u.dead){delete st.landingRetreat;return;}if(!validTerrainContactPose(e.b.terrain,u))return;const dx=st.landingRetreat;delete st.landingRetreat;gearMove(e,u,dx);}

export function gearPass(e:Engine,u:Unit,p:Projectile){
 const owner=e.unit(p.owner);if(!gearHas(p,'co_friendly')||!gearBody(p)||!equipmentActor(u)||!equipmentActor(owner)||u.id===owner!.id||e.allegiance(u)!==e.allegiance(owner!))return false;
 const roots=[...e.b.projectiles,...(e.b.volley?[e.b.volley.template]:[])].filter(q=>q.owner===p.owner&&q.shot===p.shot&&q.equipment),chosen=p.equipment!.passedAlly||roots.find(q=>q.equipment!.passedAlly)?.equipment!.passedAlly;
 if(chosen&&chosen!==u.id)return false;
 for(const q of roots)q.equipment!.passedAlly=u.id;p.equipment!.passedAlly=u.id;if(!p.hit.includes(u.id))p.hit.push(u.id);return true;
}
