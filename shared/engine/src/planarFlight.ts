import type {Engine} from './engine';
import type {Projectile,Skill,Unit} from './types';
import {PLAYER_RANGE_TUNING} from './playerRange';
import {STEP,clamp} from './math';

export const PRECISION_RADIUS=44;
export function planarCaster(e:Engine,u:Unit,s:Skill){return !!(e.b as any).honroTopview && (!!PLAYER_RANGE_TUNING[s.id] || s.mode.startsWith('honro'));}
export function stopper(s:Skill){
 if(s.phase==='all'&&s.mode.startsWith('honro')||['O02','O12'].includes(s.id))return 4;
 if(s.id==='O04'||s.phase==='terrain'&&s.mode.startsWith('honro'))return 3;
 if(['gourd','stake'].includes(s.branch||'')||['A11','M12','S04','S06','S11','S12','S13','S15','O05','O11','O13','O14','O15'].includes(s.id))return 2;
 return 1;
}
export function planarLob(s:Skill){return s.branch==='gourd'||s.branch==='stake'||['A11','S01','S04','S13','O03'].includes(s.id);}
// Only an aimed body hit can earn precision. Homing, spreading, hopping,
// returning and penetrating attacks already reward a different targeting skill.
const PRECISION:Record<string,number>={A01:2,A05:1.5,A06:1.5,A07:1.5,A11:2,A14:1.35,A99:1.25};
export function precisionFactor(s:Skill){return PRECISION[s.id]??1;}
export function flightPolicy(s:Skill){
 const stop=stopper(s);
 const response=({A02:'pierce',A03:'chain',A04:'spread',A12:'return',A13:'home',A15:'split',M02:'reflect',M11:'reflect',S06:'pierce',S11:'pierce',S12:'orbit',S13:'pierce',S15:'pierce',O05:'return'} as Record<string,string>)[s.id]??'impact';
 const hit=stop===1||stop===3?'contact':['O02','O05','S06','S11','S12','S13','S15'].includes(s.id)?'sweep':'none';
 const terminal=s.branch==='rush'?'land':s.branch==='stake'?'plant':s.mode.startsWith('summon')?'summon':
   s.branch==='gourd'||['O01','O02','O04','S14'].includes(s.id)?'burst':s.id==='A15'||s.id==='O03'?'split':
   s.id==='A12'||s.id==='O05'?'return':s.id==='O16'?'converge':s.branch==='wave'||s.mode.startsWith('wave')?'geometry':'resolve';
 return {stop,hit,response,terminal,visual:planarLob(s)?'lob':'line',precision:precisionFactor(s)};
}
export function arcSample(p:Projectile, launchHeight=0){
 const plan=livePlan(p);if(!plan?.lob)return {height:launchHeight,slope:0};
 const start=plan.arcStart||0,seconds=plan.arcSeconds||plan.seconds;
 const t=clamp(((p.flightAge||0)-start)/Math.max(STEP,seconds),0,1);
 const peak=Math.min(106,22+seconds*34);
 const startHeight=start>0||p.body?0:launchHeight;
 return {height:(1-t)*(startHeight+4*peak*t),slope:t>=1?0:(4*peak*(1-2*t)-startHeight)/seconds};
}
export function restartArc(e:Engine,p:Projectile){
 if(p.xyz)return;
 const plan=livePlan(p),owner=e.unit(p.owner);if(!plan?.lob||!owner)return;
 const start=p.flightAge||0,left=Math.max(STEP,plan.seconds-start);
 let duration=left;
 const q={...p};
 for(let t=0;t<left-1e-7;t+=STEP){
  const dt=Math.min(STEP,left-t),m=e.advanceProjectile(q,dt),h=e.projectileCollision(q,m,q.radius,owner.id,[],false);
  if(h){duration=Math.max(STEP,t+h.t*dt);break;}
  Object.assign(q,m);
 }
 p.planar={...plan,arcStart:start,arcSeconds:duration};
}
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
 p.planar={mode:p.mode,seconds:goal.seconds,arcSeconds:goal.arcSeconds,goal:{x:goal.x,y:goal.y},lob:planarLob(s),...flightPolicy(s)};
 p.flightAge=0;delete p.flightRange;delete p.fuseAt;
 if(p.mode==='waveBagua'){p.targetPoint=p.planar.goal;p.plannedTime=Infinity;}
}
export function livePlan(p:Projectile){return p.planar?.mode===p.mode?p.planar:undefined;}
export function arrival(p:Projectile){const len=Math.hypot(p.vx,p.vy)||1;return {...(p.xyz?{xyz:p.xyz}:{}),x:p.x,y:p.y,t:1,n:{x:-p.vx/len,y:-p.vy/len}};}
export function precise(e:Engine,p:Projectile,t:Unit){
 if(p.xyz)return e.preciseWorld(p,t);
 const goal=p.planar?.goal;if(!goal)return false;
 const a=e.damageAim(t);return Math.hypot(goal.x-a.x,goal.y-a.y)<=PRECISION_RADIUS;
}
