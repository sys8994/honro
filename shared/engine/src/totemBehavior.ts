/** Offensive stakes (M07/M08/M99) affect only the caster's foes (2026-12-16 user
 * decision): allies and allied escorts neither trigger, take damage, nor lose movement.
 * Their saved per-target ledgers prevent both repeated contact and splash re-hits. */
import type {Engine} from './engine';
import type {Battle,Unit,Projectile} from './types';
import {passiveRank} from './progression';
import {clamp} from './math';
import {SKILLS} from './data';
import {linkedStakes,lureRange,sealWeakness,stakeCharge,stakeStage} from './skillRules';
import {shatterStakeDimensions,stakeRadius} from './mageGeometry';
import {gateActivationRadius} from './gateTravel';
type Stake=NonNullable<Battle['stakes']>[number];
const hostile=(z:Stake,u:Unit)=>!u.dead&&u.side!==z.side&&u.side!==2;
/** Coalition test for every harmful stake effect; living or dead target alike. */
export function stakeFoe(e:Engine,z:Pick<Stake,'owner'|'side'>,u:Unit){
 if(u.id===z.owner)return false;
 const caster=e.unit(z.owner),side=caster?e.allegiance(caster):z.side;
 return e.allegiance(u)!==side;
}
/** 잇진 · 살아 있는 다른 진의 수. 축지 두 목은 한 진이고 제작된 통로는 세지 않는다. */
export function linkedBoost(e:Engine,z:Stake){
 const caster=e.unit(z.owner),rate=caster?linkedStakes(passiveRank(caster,'MP05')):0;if(!rate)return 1;
 let others=0,gate=false;
 for(const o of e.b.stakes||[]){
  if(o===z||o.id===z.id||o.owner!==z.owner||o.authoredPassage||(o.expires??Infinity)<=e.b.round)continue;
  if(o.skill==='M09'){if(z.skill!=='M09')gate=true;}else others++;
 }
 return 1+rate*(others+(gate?1:0));
}
export function stakeContact(z:Stake,u:Unit,planar=false){return Math.min(planar?Infinity:Math.hypot(u.x-z.x,u.y-z.y),Math.hypot(u.x-z.x,u.y-u.h*.5-z.y))<stakeRadius(shatterStakeDimensions.trigger,z)+u.r;}
export function stakeRanges(e:Engine,z:Stake){
 const trigger=z.skill==='M09'?gateActivationRadius(z,linkedBoost(e,z)):stakeRadius(shatterStakeDimensions.trigger,z);
 const effect=z.skill==='M07'?stakeRadius(shatterStakeDimensions.effect,z)*stakeCharge[stakeStage(e.b.round,z)].radius:z.skill==='M08'?lureRadius(e,z):z.skill==='M99'?stakeRadius(220,z):trigger;
 return {trigger,effect};
}
export function lureRadius(e:Engine,z:Stake){return stakeRadius(lureRange,z);}
export function lureStakeFor(e:Engine,u:Unit){
 if(u.dead||u.hp<=0||u.eaterCapturedBy||u.carriedBy!==undefined||u.summoned||u.boss||u.stunnedRound===e.b.round||(u.stun||0)>0||u.side!==1||e.b.side!==u.side||u.fixed&&!['bat','crow','lantern'].includes((u as any).honroType))return undefined;
 let closest:Stake|undefined,best=Infinity;
 for(const z of e.b.stakes||[]){
  if(z.skill!=='M08'||!hostile(z,u)||!e.unit(z.owner)||(z.expires??Infinity)<=e.b.round)continue;
  const radius=lureRadius(e,z),distance=e.spatialStakeDistance(u,z,radius)??Math.hypot(u.x-z.x,u.y-u.h*.5-z.y);
  if(distance<radius&&(distance<best||distance===best&&closest&&z.id<closest.id)){closest=z;best=distance;}
 }
 return closest;
}
export function triggerOffensiveStake(e:Engine,z:Stake,nearby:Unit[],p:Projectile,boost:number){return e.audioScope(z.owner,z.skill,z.shot,()=>triggerStake(e,z,nearby,p,boost));}
function triggerStake(e:Engine,z:Stake,nearby:Unit[],p:Projectile,boost:number){
 const b=e.b;if(!['enemy','aim','flight','review','ally','summon'].includes(b.phase))return;
 // 유인진목은 처음 다가온 적만 한 번씩, 파진목은 한 라운드에 통째로 한 번 터진다.
 const known=z.skill==='M08'?z.approached??=[]:undefined,fresh=known?nearby.filter(u=>!known.includes(u.id)):z.lastTriggerRound===b.round?[]:nearby;
 if(!fresh.length)return;
 const stage=stakeStage(b.round,z),charge=stakeCharge[stage],radius=stakeRanges(e,z).effect;
 z.lastTriggerRound=b.round;const audio=e.skillSound(stage?'burst':'trigger',z.owner,z.skill,z.shot,`${z.id}:${b.round}`);
 if(z.skill==='M07'){
  const x=z.x,y=(b as any).honroTopview?z.y:z.y-20;
  e.emit('fx',{name:'stakeBurst',x,y,color:p.color,size:radius,xyz:z.xyz,text:String(stage),visual:{skill:z.skill,rank:z.rank}});
  e.fx('burst',x,y,p.color,radius);e.fx('ring',x,y,p.color,radius);if(!audio)e.emit('sound',{name:'hit',value:radius});
  for(const u of b.units){
   if(!stakeFoe(e,z,u))continue;
   const d=e.spatialStakeDistance(u,z,radius+u.r)??Math.hypot(u.x-x,u.y-u.h*.45-y);if(d>=radius+u.r)continue;
   const amount=z.damage*charge.damage*boost*(.42+.58*(1-clamp(d/radius,0,1)));
   if(e.worldStakeImpact(u,p,z,radius,amount,charge.impulse)||u.dead)continue;
   e.hurt(u,amount,z.owner,false,p,{x,y});
   if(z.damage>15&&!u.dead)e.impulse(u,Math.sign(u.x-x||1)*(1-d/(radius+u.r))*95,-45);
  }
  for(const t of [...b.terrain]){if(t.broken||t.hp>=9999)continue;const d=Math.hypot(x-clamp(x,t.x,t.x+t.w),y-clamp(y,Math.min(t.y,t.y+(t.slope||0)),t.y+t.h));if(d<radius)e.damageTerrain(t,z.damage*charge.damage*(SKILLS[z.skill]?.terrain||1)*(.5+.5*(1-d/radius)),0,z.owner);}
 }else{
  for(const u of fresh){
   known!.push(u.id);e.hurt(u,z.damage,z.owner,false,p,z);e.fx('ring',u.x,u.y,p.color,45);
   // 닿은 이동만 끝난다. 남은 이동력은 그대로 제 뜻대로 쓴다.
   if(u.aiMove?.lureStakeId===z.id){delete u.aiMove;delete u.moveTarget;u.moving=0;}
  }
 }
}

/** Full 3D containment has a smaller trigger than its active boundary. Eligibility
 * loss (a wall, ceiling or different floor) is independent of radius crossing. */
export function tickWorldContainment(e:Engine,z:Stake,p:Projectile,boost:number,{trigger,effect}:{trigger:number;effect:number},weak:Map<Unit,number>){
 const b=e.b;
 const check=(u:Unit)=>stakeFoe(e,z,u)&&!u.dead&&!u.eaterCapturedBy&&e.attackAllows(u,z.owner,p);
 const initial=!z.active;
 if(initial){
  if(z.lastTriggerRound===b.round)return;
  if(!b.units.some(u=>{
   if(!check(u))return false;
   const row=e.spatialContainment(u,z,trigger+u.r,false);
   return row?.eligible&&row.distance<trigger+u.r;
  }))return;
  z.active=true;z.lastTriggerRound=b.round;
  e.skillSound('trigger',z.owner,z.skill,z.shot,String(z.id)+':'+b.round);
  e.fx('ring',z.x,z.y,'#d7c5a1',effect);
  z.inside=[];z.crossed={};z.budgetTurns={};
 }
 const prior=z.inside??[],inside:string[]=[];
 const crossed=z.crossed??={},budget=z.budgetTurns??={};
 for(const u of b.units){
  if(!check(u))continue;
  const was=prior.includes(u.id),row=e.spatialContainment(u,z,effect,was);
  if(!row?.eligible)continue;
  const token=b.round+':'+b.teamEnds[u.side];
  if(row.distance<=effect){
   if(initial&&row.distance<effect)e.hurt(u,z.damage,z.owner,false,p,z);
   if(u.dead||u.eaterCapturedBy)continue;
   inside.push(u.id);
   const since=(z.stay??={})[u.id]??=b.round;
   weak.set(u,Math.max(weak.get(u)??0,sealWeakness(b.round-since+1)));
   const strength=z.castSpec?.effect??1;
   const slow=.45*strength;
   if((u.slowed?.factor??0)<slow||u.slowed?.expires===b.round)
    u.slowed={factor:slow,expires:b.round};
   if(budget[u.id]!==token){
    budget[u.id]=token;
    u.moveLeft*=1-Math.min(.45,.35*strength);
   }
  }else if(was&&crossed[u.id]!==token){
   crossed[u.id]=token;
   e.skillSound('trigger',z.owner,z.skill,z.shot,String(z.id)+':'+token);
   const contact=e.hurt(u,z.damage*22/35*boost,z.owner,false,p,z);
   if(!u.boss&&!u.fixed){if(contact)e.spatialContainmentImpulse(u,z,contact);u.moveLeft=0;}
   else u.breaks=Math.max(1,u.breaks);
  }
 }
 if(z.stay)for(const id of Object.keys(z.stay))if(!inside.includes(id))delete z.stay[id];
 if(inside.length!==prior.length||inside.some((id,i)=>id!==prior[i]))z.inside=inside;
}
