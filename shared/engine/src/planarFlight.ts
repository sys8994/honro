import type {Engine} from './engine';
import type {Projectile,Skill,Unit} from './types';
import {PLAYER_RANGE_TUNING} from './playerRange';
import {STEP,clamp} from './math';

export const PRECISION_RADIUS=44;
export function planarCaster(e:Engine,u:Unit,s:Skill){return !!(e.b as any).honroTopview && (!!PLAYER_RANGE_TUNING[s.id] || s.mode.startsWith('honro'));}
export function stopper(s:Skill){
 if(s.phase==='all'&&s.mode.startsWith('honro')||['O02','O12'].includes(s.id))return 4;
 if(s.id==='O04'||s.phase==='terrain'&&s.mode.startsWith('honro'))return 3;
 if(['gourd','stake'].includes(s.branch||'')||['A11','S01','S04','S13','O05','O11','O13','O14','O15'].includes(s.id))return 2;
 return 1;
}
export function planarLob(s:Skill){return s.branch==='gourd'||['A11','S01','S04','S13','O03'].includes(s.id);}
export function flightSeconds(e:Engine,u:Unit,s:Skill,power:number){
 const full=e.velocity(u,s,0,1).vx;
 // Authored monster volleys are released inside their existing 900-unit engagement range.
 const reach=PLAYER_RANGE_TUNING[s.id]?.target??1500;
 return Math.max(STEP,Math.round((.10+.90*clamp(power,0,1))*reach/full/STEP)*STEP);
}
export function unobstructed(e:Engine,u:Unit,s:Skill,angle:number,power:number,start=e.projectileOrigin(u,s,angle)){
 const seconds=flightSeconds(e,u,s,power),vel=e.velocity(u,s,angle,power);
 let arcSeconds=seconds;
 const q={...start,...vel,wind:s.wind,skill:s.id,mode:s.mode,body:s.branch==='rush',gravityScale:s.gravity??1};
 for(let i=0;i<Math.round(seconds/STEP);i++){
  const m=e.advanceProjectile(q,STEP);
  if(planarLob(s)&&arcSeconds===seconds){
   const h=q.body?e.bodyFlightCollision(u,q,m):e.projectileCollision(q,m,s.cls==='archer'?3:6,u.id,[],false);
   if(h)arcSeconds=Math.max(STEP,(i+h.t)*STEP);
  }
  Object.assign(q,m);
 }
 return {x:q.x,y:q.y,seconds,arcSeconds};
}
export function setPlanarFlight(e:Engine,p:Projectile,u:Unit,s:Skill,angle:number,power:number){
 const goal=unobstructed(e,u,s,angle,power,p);
 p.planar={mode:p.mode,seconds:goal.seconds,arcSeconds:goal.arcSeconds,goal:{x:goal.x,y:goal.y},lob:planarLob(s),stop:stopper(s)};
 p.flightAge=0;delete p.flightRange;delete p.fuseAt;
 if(p.mode==='waveBagua'){p.targetPoint=p.planar.goal;p.plannedTime=Infinity;}
}
export function livePlan(p:Projectile){return p.planar?.mode===p.mode?p.planar:undefined;}
export function arrival(p:Projectile){const len=Math.hypot(p.vx,p.vy)||1;return {x:p.x,y:p.y,t:1,n:{x:-p.vx/len,y:-p.vy/len}};}
export function precise(e:Engine,p:Projectile,t:Unit){
 const goal=p.planar?.goal;if(!goal)return false;
 const a=e.damageAim(t);return Math.hypot(goal.x-a.x,goal.y-a.y)<=PRECISION_RADIUS;
}
