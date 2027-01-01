import {gearHas,gearState} from './equipmentCombat';
import type {Engine} from './engine';
import type {Projectile,Unit,Vec} from './types';
import {clamp} from './math';
import {echoRule,ECHO_LAG,ECHO_STAGGER} from './skillRules';

export const SOUL_SKILLS=new Set(['O01','O02','O03','O04','O05','O16']);

/** 반향령 · 발사 순간의 대열만큼 원탄의 길을 평행 이동한다. 소단이 먼저 쏘고 한 기씩 뒤따른다. 각 탄은 제 앞의 장애물에서 따로 멈춘다. */
export function launchEchoes(e:Engine,u:Unit,roots:Projectile[],paid=0){
 e.alignEchoes(u);
 const echoes=e.b.units.filter(v=>!v.dead&&v.summonKind==='echo'&&v.summonOwner===u.id&&(v.summonExpires??0)>=e.b.round);
 if(!echoes.length||!roots.length)return;
 const extra=paid>0&&gearHas(roots[0],'so_echo')?echoes.find(v=>!v.equipmentState?.echoUsed&&(v.summonExpires!-e.b.round+1)>=2):undefined;
 if(extra){gearState(extra).echoUsed=true;extra.summonExpires!--;}
 let order=0;
 for(const echo of echoes)for(let repeat=0;repeat<(echo===extra?2:1);repeat++,order++)for(const root of roots){
  const power=echoRule(echo.summonRank).power;
  const copy:Projectile={...structuredClone(root),id:e.b.nextId++,damage:root.damage*power,impulseBoost:power,hit:[echo.id],child:false,echoUsed:true,echoSource:echo.id,autonomous:true,soulBoost:false,echoDelay:ECHO_LAG+order*ECHO_STAGGER};
  if(e.echoLaunch(copy,root,echo))e.b.projectiles.push(copy);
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
 // 반향의 귀결은 다시 갈라지지 않는다.
 if(p.echoSource){e.blast(p.x,p.y,38,p.damage,p.owner,false,p);e.remove(p);return;}
 e.skillSound('converge',p.owner,p.skill,p.shot);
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
