import {flightRangeSpent} from './playerRange';
import type {Engine} from './engine';
import type {Battle,Projectile,Vec} from './types';

export function initializeReturningWraith(p:Projectile){
 p.wraithVersion=p.xyz?2:1;p.wraithState='outbound';p.wraithPath=[{x:p.x,y:p.y,xyz:p.xyz}];p.wraithMarked=[];p.wraithCursor=0;p.wraithPause=0;p.fuseAt=undefined;
}
/** O05 alone may spend a long time falling from a high platform. Bounds are
 * world bounds, never camera/upper-sky bounds; malformed/zero-gravity shots
 * still have a finite observation budget. Shared with outbound prediction. */
export const WRAITH_OUTBOUND_SECONDS=60;
export function returningWraithOutboundEnded(b:Pick<Battle,'width'|'height'>,p:Pick<Projectile,'x'|'y'|'age'>){
 return ![p.x,p.y,p.age].every(Number.isFinite)||p.age>=WRAITH_OUTBOUND_SECONDS||p.x< -170||p.x>b.width+170||p.y>b.height+110;
}
function append(e:Engine,p:Projectile,point:Vec,force=false){const path=p.wraithPath!,last=path[path.length-1];if(!force&&e.flightDistance(point,last)<20)return;
 // Keep launch/contact endpoints and a bounded, progressively coarser sample
 // of the same traversed curve. A full history buffer never deletes a shot.
 if(path.length>=255){const compact=path.filter((_,i)=>i===0||i===path.length-1||i%2===0);path.splice(0,path.length,...compact);}
 path.push({x:point.x,y:point.y,xyz:point.xyz});
}
function returnDeadline(e:Engine,p:Projectile){const path=p.wraithPath!;let distance=0;for(let i=1;i<path.length;i++)distance+=e.flightDistance(path[i],path[i-1]);return p.age+.32+distance/1100+1;}

function trail(p:Projectile){p.trail.push({x:p.x,y:p.y,xyz:p.xyz});if(p.trail.length>32)p.trail.shift();}
/** A versioned, per-shot bounded path. Old in-flight saves retain their old motion. */
export function stepReturningWraith(e:Engine,p:Projectile,dt:number){
 if(p.wraithVersion!==1&&p.wraithVersion!==2)return false;
 const contactTrigger=p.wraithVersion===2;
 const path=p.wraithPath!,owner=e.unit(p.owner);
 if(!owner||![p.x,p.y,p.vx,p.vy,p.age].every(Number.isFinite)||p.age>120||(p.wraithState!=='outbound'&&p.maxAge!==undefined&&p.age>p.maxAge)){e.remove(p);return true;}
 if(p.wraithState==='manifest'){
  p.wraithPause=(p.wraithPause||0)+dt;if(p.wraithPause>=.32){e.skillSound('return',p.owner,p.skill,p.shot);p.wraithState='return';p.wraithCursor=path.length-2;p.hit=[];p.autonomous=true;}return true;
 }
 if(p.wraithState==='outbound'){
  const a=e.flightPoint(p),motion=e.advanceProjectile(p,dt),hit=e.projectileCollision(a,motion,p.radius,p.owner,[],contactTrigger,[],true,p),end=hit||motion;
  for(const u of e.b.units){if(!e.guidanceTarget(owner,u,contactTrigger,p)||!e.attackAllows(u,p.owner,p)||p.hit.includes(u.id))continue;const h=e.damageSweep(u,a,end,p.radius+2);if(!h)continue;
   const at=e.flightLerp(a,end,h.t);e.hurt(u,p.damage*.28,p.owner,true,{...p,autonomous:true},at);p.hit.push(u.id);p.wraithMarked!.push(u.id);e.fx('rune',at.x,at.y,p.color,20);
  }
  e.commitFlight(p,end);Object.assign(p,{vx:motion.vx,vy:motion.vy});append(e,p,end);trail(p);
  if(hit&&p.xyz)e.flightContact(p,hit);
  if(hit?.terrain)e.skillSound('block',p.owner,p.skill,p.shot,hit.terrain.id,false,hit.terrain.mat);
  if(hit||flightRangeSpent(p)||p.planar&&(p.flightAge||0)>=p.planar.seconds-1e-7){
   if((!hit||contactTrigger&&hit.unit)&&!p.wraithAirBurst){p.wraithAirBurst=true;e.blast(p.x,p.y,p.blast,p.damage*.38,p.owner,false,{...p,wraithBurst:true,autonomous:true,directId:hit?.unit?.id});}
   if(hit&&!p.xyz){p.x+=hit.n.x*(p.radius+2);p.y+=hit.n.y*(p.radius+2);}
   append(e,p,e.flightPoint(p),true);p.wraithState='manifest';p.wraithPause=0;p.vx=p.vy=0;e.fx('rune',p.x,p.y,p.color,58);e.emit('sound',{name:'spiritSummon'});p.maxAge=returnDeadline(e,p);}
  else if(returningWraithOutboundEnded(e.b,p))e.remove(p);
  return true;
 }
 let remaining=1100*dt;
 while(remaining>0&&p.wraithCursor!>=0){
  const a=e.flightPoint(p),to=path[p.wraithCursor!],distance=e.flightDistance(a,to),ratio=distance>0?Math.min(1,remaining/distance):1,end=e.flightLerp(a,to,ratio);
  const first=e.b.units.filter(u=>e.guidanceTarget(owner,u,contactTrigger,p)&&e.attackAllows(u,p.owner,p)).map(u=>({u,h:e.damageSweep(u,a,end,p.radius+2)})).filter(v=>v.h).sort((a,b)=>a.h!.t-b.h!.t)[0];
  if(first){e.commitFlight(p,e.flightLerp(a,end,first.h!.t));p.wraithBurst=true;p.directId=first.u.id;e.blast(p.x,p.y,p.blast,p.damage*(p.wraithAirBurst?.57:.95),p.owner,false,p);e.remove(p);return true;}
  p.vx=distance?(to.x-a.x)/distance*1100:0;p.vy=distance?(to.y-a.y)/distance*1100:0;e.commitFlight(p,end);remaining-=distance*ratio;if(ratio>=1)p.wraithCursor!--;else break;
 }
 trail(p);if(p.wraithCursor!<0)e.remove(p);return true;
}
