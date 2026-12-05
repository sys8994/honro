import {setPlanarFlight,unobstructed} from './planarFlight';
import {gearHas,gearState} from './equipmentCombat';
import {initializeReturningWraith} from './returningWraith';
import {passiveRank} from './progression';
import {passiveTuning} from './passiveBalance';
import type {Engine} from './engine';
import type {Projectile,Skill,Unit,Vec} from './types';
import {clamp,segRect} from './math';
import {ECHO_POWER} from './occultData';

export const SOUL_SKILLS=new Set(['O01','O02','O03','O04','O05','O16']);
export const CHARM_SKILLS=new Set(['O06','O07','O08','O09','O10']);
export const SUMMON_SKILLS=new Set(['O11','O12','O13','O14','O15']);
export function spiritVisibleTo(viewer:Unit,target:Unit){return !target.spiritHidden||!!viewer.spiritSight||!!target.revealSpiritToParty;}

/** All origins aim at a world point frozen when Sodan casts, not at the same angle. */
export function echoAim(e:Engine,origin:Unit,s:Skill,point:Vec,preferredPower:number){
 const ghost={...origin,ranks:{...origin.ranks,[s.id]:origin.ranks[s.id]||1}};
 const proxy={...origin,x:point.x,y:point.y,h:0,r:2};
 const seeds=e.shotSeeds(ghost,s,proxy,1);
 if(seeds.length)return seeds.sort((a,b)=>Math.abs(a.power-preferredPower)-Math.abs(b.power-preferredPower))[0];
 const dx=point.x-origin.x,dy=point.y-(origin.y-origin.h*.63);
 let angle=Math.atan2(-dy,dx)*180/Math.PI;if(angle< -90)angle+=360;
 return {angle:clamp(angle,-85,265),power:clamp(preferredPower,.08,1)};
}

export function beginOccultCast(e:Engine,u:Unit,s:Skill,roots:Projectile[],paid=0){
 if(u.side!==0||u.summoned||!s.id.startsWith('O')||s.enemyOnly)return;
 const soul=SOUL_SKILLS.has(s.id),summon=SUMMON_SKILLS.has(s.id);
 const empowered=(u.soulRemnants||0)>=3;
 if(empowered){u.soulRemnants=0;e.fx('spark',u.x,u.y-u.h*.6,'#d8cfaa',34,undefined,{targetId:u.id,kind:'circulation',skill:'OP05',rank:passiveRank(u,'OP05')});}
 if(summon)u.nextSummonDiscount=0;
 for(const p of roots){p.soulBoost=empowered;if(empowered&&soul)p.damage*=1+passiveTuning(u.ranks.OP05||0).remnantDamage;}
 if(!soul)return;
 const echoes=e.b.units.filter(v=>!v.dead&&v.summonKind==='echo'&&v.summonOwner===u.id&&(v.summonExpires??0)>=e.b.round);
 // The root flies from the cast angle and power. Only echoes need its predicted meeting point.
 if(!echoes.length)return;
 const prediction=e.predict(u,s,u.angle,u.lastPower,undefined,true);
 const point={x:prediction.x,y:prediction.y,xyz:prediction.xyz};
 for(const p of roots){p.targetPoint={...point};if(prediction.unit)p.targetId=prediction.unit;}
 const extra=paid>0&&gearHas(roots[0],'so_echo')?echoes.find(v=>!v.equipmentState?.echoUsed&&(v.summonExpires!-e.b.round+1)>=2):undefined;
 if(extra){gearState(extra).echoUsed=true;extra.summonExpires!--;}
 for(const [i,echo] of echoes.entries()){
  const rank=clamp(echo.summonRank||1,1,8),planar=!!roots[0]?.planar;
  const start=e.damageAim(echo),dx=point.x-start.x,dy=point.y-start.y;
  const aim=planar?{angle:Math.atan2(-dy,dx)*180/Math.PI,power:u.lastPower}:echoAim(e,echo,s,point,u.lastPower);
  const o=e.origin(echo,aim.angle);
  if(planar&&!point.xyz){
   const distance=Math.hypot(point.x-o.x,point.y-o.y);let low=0,high=1;
   for(let n=0;n<9;n++){const mid=(low+high)/2,q=unobstructed(e,u,s,aim.angle,mid,o);if(Math.hypot(q.x-o.x,q.y-o.y)<distance)low=mid;else high=mid;}
   aim.power=(low+high)/2;
  }
  const v=e.velocity(planar?u:echo,s,aim.angle,aim.power);
  for(let repeat=0;repeat<(echo===extra?2:1);repeat++)for(const root of roots){const copy:Projectile={...root,equipment:root.equipment?structuredClone(root.equipment):undefined,id:e.b.nextId++,x:o.x,y:o.y,vx:v.vx,vy:v.vy,prevVy:v.vy,launchX:o.x,launchY:o.y,returnX:echo.x,returnY:echo.y,damage:root.damage*ECHO_POWER[rank-1],age:0,hit:[...root.hit,echo.id],trail:[o],child:false,echoUsed:true,echoSource:echo.id,autonomous:true,echoDelay:Math.min(.3,.075*(i+1+repeat)),targetPoint:{...point},targetId:prediction.unit,shot:root.shot};// An echo is an independent launch at its own position, not a flight extension.
   if(root.flightRange){copy.flightRange={...root.flightRange,x:echo.x,y:echo.y-echo.h*.63};copy.flightAge=0;}
   if(root.xyz){e.initializeFlight(copy,echo,s,aim.angle,aim.power);if(point.xyz)e.spatialEchoLaunch(copy,point);}else if(planar)setPlanarFlight(e,copy,u,s,aim.angle,aim.power);
   if(s.id==='O05')initializeReturningWraith(copy);e.b.projectiles.push(copy);}
 }
}

export function convergenceCurve(start:Vec,goal:Vec,seed:number,index:number,count:number,planar=false):NonNullable<Projectile['curve']>{
 const angle=index*Math.PI*2/count+seed*.23,reach=225+(index%4)*27;
 // Equal angular sectors across the full circle; launch timing is shuffled separately.
 const vertical=Math.sin(angle)*reach;
 const spread={x:start.x+Math.cos(angle)*reach,y:start.y+vertical};
 const bend=((index%2)*2-1)*(95+(index%3)*26);
 const control=planar?{x:(spread.x+goal.x)*.5-Math.sin(angle)*bend,y:(spread.y+goal.y)*.5+Math.cos(angle)*bend}
 :{x:(spread.x+goal.x)*.55-Math.sin(angle)*bend,y:Math.min(start.y+28,(spread.y+goal.y)*.55+Math.cos(angle)*bend)};
 return {start,spread,control,goal,duration:1.26+(index%3)*.08,delay:index*.07,outwardRatio:.4};
}
export function convergencePoint(c:NonNullable<Projectile['curve']>,age:number):Vec{
 const t=clamp((age-(c.delay||0))/c.duration,0,1);
 // Curves already in an old save keep their original single cubic trajectory.
 if(c.outwardRatio===undefined){const v=1-t;return{x:v*v*v*c.start.x+3*v*v*t*c.spread.x+3*v*t*t*c.control.x+t*t*t*c.goal.x,y:v*v*v*c.start.y+3*v*v*t*c.spread.y+3*v*t*t*c.control.y+t*t*t*c.goal.y};}
 if(t<c.outwardRatio){const phase=t/c.outwardRatio,ease=phase*phase*(3-2*phase);return{x:c.start.x+(c.spread.x-c.start.x)*ease,y:c.start.y+(c.spread.y-c.start.y)*ease};}
 const phase=(t-c.outwardRatio)/(1-c.outwardRatio),ease=phase*phase*(3-2*phase),v=1-ease;
 return{x:v*v*c.spread.x+2*v*ease*c.control.x+ease*ease*c.goal.x,y:v*v*c.spread.y+2*v*ease*c.control.y+ease*ease*c.goal.y};
}
/** The representative alone is predicted. Curve parameters are fixed once on impact. */
export function convergeAt(e:Engine,p:Projectile){
 const goal=e.flightPoint(p),start=p.planar?{x:p.launchX??p.returnX,y:p.launchY??p.returnY}:{x:p.returnX,y:p.returnY-48},rank=clamp(p.skillRank||1,1,8),count=10+Math.floor(rank/2);
 const order=Array.from({length:count},(_,i)=>i);
 for(let i=count-1;i>0;i--){const j=Math.floor(e.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 for(let i=0;i<count;i++){
  let curve=convergenceCurve(start,goal,p.id,order[i],count,!!p.planar);curve.delay=i*.07;
  if(p.launchXYZ)curve.start={...start,xyz:p.launchXYZ};
  if(p.worldConverge)curve=e.spatialConvergenceCurve(p,curve,order[i],count);
  const c:Projectile={...p,id:e.b.nextId++,mode:'convergeSpirit',x:start.x,y:start.y,vx:0,vy:0,prevVy:0,age:0,radius:6,damage:p.damage*.22,blast:38,phaseMode:'all',gravityScale:0,wind:0,hit:[],trail:[start],child:true,autonomous:true,echoUsed:true,color:'#bea9cf',hpxChildCount:count,curve};
  e.b.projectiles.push(c);
 }
 e.fx('ring',goal.x,goal.y,'#bec4ae',55);e.remove(p);
 e.emit('sound',{name:'spiritSummon'});
}
export function stepConvergingSpirit(e:Engine,p:Projectile,dt:number){
 const c=p.curve;if(!c){e.remove(p);return;}
 if(p.age<(c.delay||0))return;
 const t=clamp((p.age-(c.delay||0))/c.duration,0,1),spatial=p.worldConverge&&e.spatialConvergencePoint(c,p.age);
 const next=spatial||convergencePoint(c,p.age);
 const old=e.flightPoint(p);
 if(p.xyz&&!spatial){
  next.xyz=e.flightOffset(p,next).xyz;
  if(c.start.xyz&&c.goal.xyz&&next.xyz){
   next.xyz={...next.xyz,z:c.start.xyz.z+(c.goal.xyz.z-c.start.xyz.z)*t+Math.sin(Math.PI*t)*.38};
   if(t>=1)next.xyz=c.goal.xyz;
  }
 }
 p.vx=(next.x-old.x)/Math.max(dt,.001);p.vy=(next.y-old.y)/Math.max(dt,.001);
 if(spatial&&old.xyz&&p.xyz&&next.xyz){
  const t=Math.max(dt,.001);p.xyz={...p.xyz,vx:(next.xyz.x-old.xyz.x)/t,vy:(next.xyz.y-old.xyz.y)/t,vz:(next.xyz.z-old.xyz.z)/t};
 }
 e.commitFlight(p,next);
 for(const u of e.b.units)if(!u.dead&&!u.eaterCapturedBy&&u.id!==p.owner&&u.id!==p.echoSource&&!p.hit.includes(u.id)){
  const h=e.damageSweep(u,old,next,p.radius);
  if(h){p.hit.push(u.id);e.hurt(u,p.damage,p.owner,true,p,next);}
 }
 if(p.age===dt||Math.floor(p.age*20)!==Math.floor((p.age-dt)*20)){p.trail.push(next);if(p.trail.length>14)p.trail.shift();}
 if(t>=1){for(const u of e.b.units)if(!u.dead&&(p.worldConverge?e.damageSweep(u,c.goal,c.goal,p.blast):e.damageGeometry(u)?e.damageDistance(u,c.goal)<p.blast:Math.hypot(u.x-c.goal.x,u.y-u.h*.5-c.goal.y)<p.blast+u.r))e.hurt(u,p.damage*.55,p.owner,false,p,c.goal);e.remove(p);}
}
