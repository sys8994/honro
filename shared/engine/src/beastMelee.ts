/** Beasts and other contact fighters use ordinary paid locomotion and one latched contact, never a projectile. */
import type {Engine} from './engine';
import type {Unit,Skill,Projectile} from './types';
import {clamp} from './math';
/** One row per contact fighter: its skill, reach, the last lunge and its pace (map units), and the act shown. */
const CONTACT:Record<string,{id:string;reach:number;travel:number;pace:number;act:string}>={
 hound:{id:'HBM01',reach:24,travel:24,pace:240,act:'깨물기'},
 boar:{id:'HBM02',reach:28,travel:72,pace:380,act:'돌진'},
 stag:{id:'HBM03',reach:34,travel:24,pace:240,act:'뿔 받기'},
 picks:{id:'H2PICK',reach:48,travel:58,pace:430,act:'곡괭이 찍기'},
 minecart:{id:'H2CART',reach:34,travel:40,pace:300,act:'들이받기'},
 waterwheel:{id:'H2WATER',reach:34,travel:20,pace:170,act:'밀어내기'},
 sealGuard:{id:'H3SHIELD',reach:38,travel:46,pace:300,act:'방패로 밀기'},
 drowned:{id:'H3ROPE',reach:40,travel:36,pace:240,act:'움켜쥐기'},
 taerok:{id:'H3GLAIVE',reach:96,travel:50,pace:300,act:'언월도'},
 mudCrab:{id:'H4CLAW',reach:36,travel:44,pace:290,act:'집게로 밀기'},
 lampKeeper:{id:'H4LADLE',reach:78,travel:30,pace:300,act:'국자 휘두르기'},
 netGhost:{id:'H4BOW',reach:74,travel:24,pace:180,act:'뱃머리 찍기'},
 resonance:{id:'H2RESONANCE',reach:66,travel:0,pace:240,act:'울림'},
};
const IDS:Record<string,string>=Object.fromEntries(Object.entries(CONTACT).map(([k,row])=>[k,row.id]));
export function beastKind(u:Unit){const k=u.honroVariant||u.honroType||'';return u.side===1&&!u.boss&&!u.honroMidboss&&!(u as any).honroFinalBoss&&!u.summoned&&IDS[k]&&u.loadout.some(id=>id===IDS[k]||id==='HBR01'||id==='HBR02')?k:undefined;}
/** A contact fighter strikes with one blow; its other holds belong to the announced patterns. */
export const strikesWith=(u:Unit,s:Skill)=>!s.mode.startsWith('beast')||!beastKind(u)||s.id===IDS[beastKind(u) as string];
export function beastReach(u:Unit){return CONTACT[beastKind(u)||'hound'].reach;}
export function beastTravelCap(u:Unit){return CONTACT[beastKind(u)||'hound'].travel;}
export function migrateBeastSkills(u:Unit){
 const k=beastKind(u);if(!k||!u.loadout.some(id=>id==='HBR01'||id==='HBR02'))return;
 const rank=Math.max(1,...u.loadout.map(id=>u.ranks[id]||1));
 u.loadout=[IDS[k]];u.ranks[IDS[k]]=rank;delete u.ranks.HBR01;delete u.ranks.HBR02;
}
export function beastLaneClear(e:Engine,u:Unit,t:Unit){
 if((e.b as any).honroTopview)return !e.collision(e.damageAim(u),e.damageAim(t),1,u.id,[],false,[],true,true);
 const a={x:u.x,y:u.y-u.h*.55},z={x:clamp(a.x,t.x-t.r,t.x+t.r),y:clamp(a.y,t.y-t.h+4,t.y-4)};
 return !e.collision(a,z,1,u.id,[],false);
}
// A bite or charge closes the gap between the two ground contacts. A tall
// target's painted chest is further up the screen, not further along the trail.
function groundGap(u:Unit,t:Unit){return Math.hypot(t.x-u.x,(t.y-t.h*.5)-(u.y-u.h*.5));}
export function beastContact(e:Engine,u:Unit,t:Unit){
 const worldGap=e.spatialBeastGap(u,t);
 if(worldGap!==undefined)return !t.dead&&t.hp>0&&!t.eaterCapturedBy&&e.grounded(u)&&worldGap<=beastReach(u)&&beastLaneClear(e,u,t);
 if((e.b as any).honroTopview)return !t.dead&&t.hp>0&&!t.eaterCapturedBy&&e.grounded(u)&&groundGap(u,t)<=u.r+t.r+beastReach(u)&&beastLaneClear(e,u,t);
 if(t.dead||t.hp<=0||t.eaterCapturedBy||Math.abs(t.y-u.y)>45||!e.grounded(u))return false;
 const facing=u.facing||1,dx=(t.x-u.x)*facing;
 if(dx<0||dx>u.r+t.r+beastReach(u))return false;
 // The whole line starts at the torso, so a muzzle protruding through a wall cannot hit.
 return beastLaneClear(e,u,t);
}
export function startBeastCast(e:Engine,u:Unit,s:Skill,damage:number,t?:Unit,damageRoll?:number){
 const k=beastKind(u);if(!k||s.id!==IDS[k])return false;
 if(!t)return false;
 u.beastAction={attackSide:e.allegiance(u),damageRoll,skill:s.id,target:t.id,elapsed:0,damage,shot:e.b.shot,facing:u.facing,travel:0,struck:false};
 e.actorSound(u,'prepare',s.id);
 u.intent=s.name+' · 준비';e.message(`${u.name} · ${s.name}`);e.emit('change');e.emit('save');return true;
}
export function tickBeasts(e:Engine,dt:number){
 for(const u of e.b.units){const a=u.beastAction;if(!a)continue;
  if(u.dead||u.hp<=0||u.eaterCapturedBy||!beastKind(u)||!e.actorAttacking(u)){delete u.beastAction;continue;}
  a.elapsed+=dt;u.facing=a.facing;
  {
    if (a.lastPosition)
        a.travel = Math.min(beastTravelCap(u), a.travel + Math.hypot(u.x - a.lastPosition.x, u.y - a.lastPosition.y));
    a.lastPosition = { x: u.x, y: u.y };
}
  const t=e.unit(a.target),active=a.elapsed>=.42&&a.elapsed<.64;
  if(active&&a.elapsed-dt<.42){e.actorSound(u,'attack',a.skill);e.contactStroke(u,a.skill,a.shot);}
  if(active){
   const row=CONTACT[beastKind(u)!];u.intent=row.act;
   if(t&&!a.struck&&e.grounded(u)){
    const worldGap=e.spatialBeastGap(u,t);
    const gap=worldGap??((e.b as any).honroTopview?groundGap(u,t):(t.x-u.x)*a.facing);
    const cap=beastTravelCap(u),remaining=Math.min(cap-a.travel,Math.max(0,gap-(worldGap===undefined?u.r+t.r:beastReach(u)*.5)));
    const speed=u.walkSpeed;
    u.walkSpeed=Math.max(speed,row.pace);
    // walkTerrain sweeps walls, respects flight reservations, supports and the existing budget.
    if(remaining>0&&u.moveLeft>0){
     const duration=Math.min(dt,remaining/u.walkSpeed);
     e.driveWorldBeast(u, t, duration);
    }
    u.walkSpeed=speed;
    ;
    if(beastContact(e,u,t)&&e.attackAllows(t,u.id)){
     a.struck=true;
     const p={attackSide:a.attackSide,damageRoll:a.damageRoll,skill:a.skill,owner:u.id,side:u.side,shot:a.shot,skillRank:u.ranks[a.skill]||1,vx:a.facing,vy:0,launchX:u.x,launchY:u.y,damage:a.damage} as Projectile;
     const source={x:u.x,y:u.y-u.h*.55,hpxDistance:worldGap};
     e.hurt(t,a.damage,u.id,true,p,source);
     e.fx('spark',u.x+a.facing*u.r,u.y-u.h*.55,'#c3b995',18);
    }
   }
  }else if(a.elapsed>=.64){u.intent='자세 회복';u.moving=0;}
  if(a.elapsed>=1.06){delete u.beastAction;u.anim=0;u.moving=0;}
 }
}
