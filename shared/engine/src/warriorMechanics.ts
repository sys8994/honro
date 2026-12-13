import {gearHas,gearState,gearCycle,gearMove,gearAlly,gearBody,gearPass} from './equipmentCombat';
import {equipmentActor,equipmentParam} from './equipment';
import type {DamageOrigin} from './damageVariance';
import {passiveTuning} from './passiveBalance';
import {healed,intercepted} from './contribution';
import type {Engine,Collision,Prediction} from './engine';
import type {Unit,Skill,Projectile,Vec,Battle,Terrain} from './types';
import {SKILLS} from './data';
import {passiveRank} from './progression';
import {clamp,rad,STEP,segRect,terrainRectIntersects,poly} from './math';
import {validTerrainContactPose} from './locomotion';
import {COMBO_HITS,ORBIT_BLADES} from './warriorData';
import {full3dMeleeAreaScale} from './mageGeometry';

const at=(u:Unit)=>({x:u.x,y:u.y-u.h*.5});
const foe=(u:Unit,t:Unit)=>!t.dead&&!t.eaterCapturedBy&&t.side!==u.side&&t.side!==2;
// Contact candidates are not the same as automatic guidance targets.
const strikeTarget=(e:Engine,u:Unit,t:Unit)=>!t.dead&&!t.eaterCapturedBy&&t.id!==u.id&&
 (foe(u,t)||e.usesWorldCombat&&equipmentActor(u));
export const meleeSkill=(s:Skill)=>!!s.martial&&s.branch==='sword';
export function warriorAllowed(u:Unit,s:Skill){return u.meleeFollow!=='ready'||meleeSkill(s);}
// Sword charge trade-off (2026-12-13): a quick cut is short and wide, a full charge is long and narrow.
export const SWORD_SHAPE_MODES:readonly Skill['mode'][]=['melee','meleeWide','meleeCombo'];
export const SWORD_SHAPE={rangeMin:.9,rangeMax:1.25,spanMin:.65,spanMax:1.35} as const;
// Full charge adds up to +10% attack and leaves an opening: up to +5% damage taken until the next own turn.
export const SWORD_CHARGE_ATTACK=.10,SWORD_CHARGE_OPENING=.05,SWORD_QUICK_GUARD=.12,SWORD_QUICK_LIMIT=.30;
// Player-only: monster sword users keep the older charge curve.
const swordShaped=(s:Skill,u?:Unit)=>u?.side===0&&SWORD_SHAPE_MODES.includes(s.mode);
export function swordRangeShape(power:number){return SWORD_SHAPE.rangeMin+(SWORD_SHAPE.rangeMax-SWORD_SHAPE.rangeMin)*clamp(power,0,1);}
export function swordSpanShape(power:number){return SWORD_SHAPE.spanMax-(SWORD_SHAPE.spanMax-SWORD_SHAPE.spanMin)*clamp(power,0,1);}
/** Net guard after a sword cut: positive protects (quick cut), negative is the opening of a heavy charge. */
export function swordChargeGuard(power:number){const p=clamp(power,0,1);return SWORD_QUICK_GUARD*Math.max(0,1-p/SWORD_QUICK_LIMIT)-SWORD_CHARGE_OPENING*p;}
export function meleeRange(u:Unit,s:Skill,power:number){const reach=passiveTuning(passiveRank(u,'SP01')).swordReach;
 if(swordShaped(s,u))return s.radius*full3dMeleeAreaScale(s.id)*swordRangeShape(power)*(1+clamp(power,0,1)*reach);
 return s.radius*full3dMeleeAreaScale(s.id)*(1+(['counterStance','lifeSlash'].includes(s.mode)?0:power)*(.23+reach));}
export function meleeFactor(u:Unit,power:number){return (.88+(.47+passiveTuning(passiveRank(u,'SP01')).swordCharge)*power)*(u.side===0?1+SWORD_CHARGE_ATTACK*clamp(power,0,1):1);}
export function meleeSpan(u:Unit,s:Skill,power=0){const base=s.mode==='meleeWide'?48:s.mode==='counterStance'?40:s.mode==='meleeCombo'?22:25,flat=base+Math.max(0,(u.ranks[s.id]||1)-1)*1.5+passiveRank(u,'SP01')*.5;return rad(swordShaped(s,u)?flat*swordSpanShape(power):flat+clamp(power,0,1)*10);}
export function meleeContains(e:Engine,u:Unit,t:Unit,range:number,angle=-rad(u.angle),span=meleeSpan(u,SKILLS.S00)){
 const contact=e.spatialMeleeContact(u,t,range,angle,span);
 if(contact!==undefined)return contact;
 if(!e.spatialMeleeAllows(u,t))return false;
 const a=at(u),padding=6,bodyRadius=t.r+padding;
 // A tall sprite can visibly overlap the preview sector even when its centre is outside it.
 for(const offset of [-.22,0,.22]){
  const v={x:t.x,y:t.y-t.h*(.5+offset)},dx=v.x-a.x,dy=v.y-a.y,dist=Math.hypot(dx,dy);
  if(dist>range+bodyRadius)continue;
  const delta=Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-angle),Math.cos(Math.atan2(dy,dx)-angle)));
  if(dist>bodyRadius&&delta>span/2+Math.asin(Math.min(1,bodyRadius/Math.max(1,dist))))continue;
  if(!e.collision(a,v,1,u.id,[],false))return true;
 }
 // The three forgiving body samples above preserve the original hit tolerance,
 // but can miss a tall enemy's head/feet inside the visible sector. Test actual
 // hurtbox contacts too; checking the contact (not its centre) respects cover.
 const left=t.x-t.r,right=t.x+t.r,top=t.y-t.h,bottom=t.y;
 const points:Vec[]=[{x:clamp(a.x,left,right),y:clamp(a.y,top,bottom)},
  ...[left,right].flatMap(x=>[top,bottom].map(y=>({x,y})))];
 for(const theta of [angle-span/2,angle,angle+span/2]){
  const end={x:a.x+Math.cos(theta)*range,y:a.y+Math.sin(theta)*range},hit=segRect(a,end,left,top,right-left,bottom-top,0);
  if(hit)points.push({x:a.x+(end.x-a.x)*hit.t,y:a.y+(end.y-a.y)*hit.t});
 }
 // Arc/edge intersections cover contacts where neither corner lies in range.
 for(const x of [left,right]){const d=range*range-(x-a.x)**2;if(d>=0)for(const y of [a.y-Math.sqrt(d),a.y+Math.sqrt(d)])if(y>=top&&y<=bottom)points.push({x,y});}
 for(const y of [top,bottom]){const d=range*range-(y-a.y)**2;if(d>=0)for(const x of [a.x-Math.sqrt(d),a.x+Math.sqrt(d)])if(x>=left&&x<=right)points.push({x,y});}
 for(const v of points){const dx=v.x-a.x,dy=v.y-a.y,distance=Math.hypot(dx,dy);
  if(distance>range+.0001)continue;
  const delta=Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-angle),Math.cos(Math.atan2(dy,dx)-angle)));
  if(distance>.0001&&delta>span/2+.0001)continue;
  if(!e.collision(a,v,1,u.id,[],false))return true;
 }
 return false;
}
/** An authored device can explicitly receive the same real sword sector.
 * Ordinary terrain, seals and every existing chapter remain opted out. */
export function meleeTerrainContact(e:Engine,u:Unit,t:Terrain,range:number,angle:number,span:number):Vec|null{
 if(!(t as any).honroMeleeTarget||t.broken||t.indestructible)return null;
 const origin=at(u),ps=poly(t),points:Vec[]=[...ps];
 for(let i=0;i<ps.length;i++){const a=ps[i],z=ps[(i+1)%ps.length],dx=z.x-a.x,dy=z.y-a.y,n=dx*dx+dy*dy,k=n?clamp(((origin.x-a.x)*dx+(origin.y-a.y)*dy)/n,0,1):0;points.push({x:a.x+dx*k,y:a.y+dy*k});}
 for(const theta of [angle-span/2,angle,angle+span/2])points.push({x:origin.x+Math.cos(theta)*range,y:origin.y+Math.sin(theta)*range});
 for(const point of points){const dx=point.x-origin.x,dy=point.y-origin.y,distance=Math.hypot(dx,dy);if(distance>range+1||distance<.001)continue;
  const delta=Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-angle),Math.cos(Math.atan2(dy,dx)-angle)));if(delta>span/2+.001)continue;
  const hit=e.collision(origin,point,1,u.id,[],false);if(hit?.terrain?.id===t.id)return{x:hit.x,y:hit.y};
 }return null;
}
function stroke(e:Engine,u:Unit,range:number,facing=u.facing,color='#dbe2dd',variant=0,angle?:number,span?:number,skill?:string,rank?:number,edgeRank?:number){
 const c=at(u);e.emit('fx',{name:'swordCut',x:c.x,y:c.y,x2:facing,y2:variant,color,size:range,text:angle===undefined?undefined:JSON.stringify({angle,span}),
  ...(skill?{cutOrigin:{owner:u.id,skill,rank,edgeRank}}:null)});u.anim=.55;
 // Player weapon sound belongs to action windup/launch, not this contact-only visual.
 if(u.side!==0||u.summoned||u.enthrall)e.emit('sound',{name:'sword'});e.fx('spark',u.x+facing*25,u.y,'#958e76',12);
}
function strike(e:Engine,u:Unit,t:Unit,damage:number,s:Skill,shot:number,autonomous=false,origin?:DamageOrigin){
 // A short-lived damage descriptor is not a projectile in the battlefield.
 const p={stanceCast:origin?.stanceCast,castSpec:origin?.castSpec,equipment:origin?.equipment,attackSide:origin?.attackSide,damageRoll:origin?.damageRoll,autonomous,skill:s.id,owner:u.id,side:u.side,shot,damage,skillRank:u.ranks[s.id]||1,launchX:u.x,launchY:u.y,vx:u.facing,vy:0} as Projectile;
 e.hurt(t,damage,u.id,true,p,at(u));
}
const swordWindup=(mode:Skill['mode'],spin?:boolean)=>spin?.25:mode==='lifeSlash'?.20:.075;
export function startWarriorCast(e:Engine,s:Skill,u:Unit){
 if(!s.martial||s.passive)return;
 const roots=e.b.projectiles.filter(p=>p.shot===e.b.shot&&p.owner===u.id),p=roots[0];
 if(u.meleeFollow==='ready')u.meleeFollow='spent';
 if(meleeSkill(s)||s.mode==='bladeScreen'){
  e.b.projectiles=e.b.projectiles.filter(p=>!roots.includes(p));
  const worldSpin=s.id==='S05'&&e.spatialSpinSlash();
  const power=u.lastPower,damage=p.damage*(worldSpin?48/41:1)*(s.mode==='lifeSlash'?1:meleeFactor(u,power));
  if(s.mode==='counterStance'){
   const rank=u.ranks[s.id]||1,before=u.hp;
   u.hp=Math.min(u.maxHp,u.hp+Math.round(u.maxHp*(.02+.005*(rank-1))));
   healed(e.b,u,u.id,before,s.id);if(u.hp>before)e.fx('ring',u.x,u.y-u.h*.5,'#b8d2bc',28,undefined,{targetId:u.id,kind:'ward',skill:s.id,rank});
   u.martialGuard={shot:p.shot,stanceCast:p.stanceCast,castSpec:p.castSpec,equipment:p.equipment,attackSide:p.attackSide,damageRoll:p.damageRoll,round:e.b.round,reduction:.25+.10*(rank-1)/7,counter:true,rank,angle:-rad(u.angle),span:meleeSpan(u,s,power)};e.actionMarker(u,{phase:'prepare',skill:s.id,shot:e.b.shot,elapsed:0});stroke(e,u,45,u.facing,undefined,0,undefined,undefined,s.id,rank);return;
  }
  if(s.mode==='bladeScreen'){u.bladeScreen={round:e.b.round,rank:u.ranks[s.id]||1,hits:0,facing:u.facing};stroke(e,u,110,u.facing,undefined,0,undefined,undefined,s.id,u.bladeScreen.rank);return;}
  const lifeCost=s.mode==='lifeSlash'&&!p.castSpec?.life?Math.floor(u.hp/3):0;
  if(lifeCost){const replaced=Math.floor(lifeCost/2),mp=replaced*equipmentParam(u,'hw_life','focusPerHp',.25);if(gearHas(p,'hw_life')&&u.focus>=mp){u.focus-=mp;u.hp-=lifeCost-replaced;}else u.hp-=lifeCost;}
  u.meleeAction={stanceCast:p.stanceCast,castSpec:p.castSpec,equipment:p.equipment,attackSide:p.attackSide,damageRoll:p.damageRoll,skill:s.id,...({ visualRank: p.skillRank, visualEdgeRank: passiveRank(u, 'SP01') }),elapsed:0,index:0,damage:damage+(lifeCost*(1.08+.405*((u.ranks[s.id]||1)-1)/7)),range:meleeRange(u,s,s.mode==='lifeSlash'?0:power)*(worldSpin?173/144:1),power,shot:e.b.shot,lifeCost:p.castSpec?.life?.sacrifice??lifeCost,angle:-rad(u.angle),span:worldSpin?2*Math.PI:meleeSpan(u,s,power),...(worldSpin?{worldSpin:true as const}:{})};
  e.actionMarker(u,{phase:'prepare',skill:s.id,shot:e.b.shot,elapsed:0,windup:swordWindup(s.mode,worldSpin)});
  if(s.mode!=='lifeSlash'){const guard=u.side===0?swordChargeGuard(power):power<SWORD_QUICK_LIMIT?SWORD_QUICK_GUARD*(1-power/SWORD_QUICK_LIMIT):0;if(Math.abs(guard)>1e-6)u.martialGuard={round:e.b.round,reduction:guard};}
  return;
 }
 if(s.branch==='rush'){
  p.body=true;p.radius=u.r;e.commitFlight(p,e.projectileOrigin(u,s,u.angle));p.returnX=u.x;p.returnY=u.y;
  p.launchX=p.x;p.launchY=p.y;p.apexY=p.y;p.trail=[e.flightPoint(p)];u.airborne=true;u.vx=u.vy=0;
 }
 if(s.branch==='blade'){
  const stored=u.bladeStored||0;if(stored){p.damage*=1+stored;p.vx*=1+stored*.22;p.vy*=1+stored*.22;p.sizeBoost=(p.sizeBoost||1)*(1+stored*.3);u.bladeStored=0;}
  p.radius=9*(p.sizeBoost||1);
  if(s.mode==='bladeOrbit'){
   const seed=Math.floor(e.random()*0xffffffff);let state=seed;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
   p.orbit={seed,blades:Array.from({length:ORBIT_BLADES[(u.ranks[s.id]||1)-1]},(_,i)=>({radius:45+random()*60,omega:(1.7+random()*2.5)*(i%2?-1:1),phase:random()*Math.PI*2,mod:.04+random()*.10,hits:{},lastHits:{}}))};
  }
 }
}
export function tickWarrior(e:Engine,dt:number){
 for(const u of e.b.units){
  u.salheunFlash=Math.max(0,(u.salheunFlash||0)-dt);
  if(u.dead){delete u.meleeAction;delete u.bladeScreen;delete u.martialGuard;continue;}
  if(u.martialGuard&&u.martialGuard.round<e.b.round)delete u.martialGuard;
  if(u.bladeScreen&&u.bladeScreen.round<e.b.round)delete u.bladeScreen;
  const a=u.meleeAction;
  if(a){
   const previous=a.elapsed;a.elapsed+=dt;const s=SKILLS[a.skill],count=s.mode==='meleeCombo'?COMBO_HITS[(u.ranks[s.id]||1)-1]:s.mode==='meleeTurn'&&!a.worldSpin?2:1,delay=swordWindup(s.mode,a.worldSpin),interval=s.mode==='meleeCombo'?.10:.19;
   // Cross a real swing's windup once; loading midway does not replay a past start.
   for(let index=a.index;a.elapsed>previous&&index<count&&index*interval<=a.elapsed;index++)if(previous===0||previous<index*interval)e.skillSound('swing',u.id,s.id,a.shot,`stroke:${index}`,false,undefined,{strength:a.power,ordinal:index});
   while(a.index<count&&a.elapsed>=delay+a.index*interval){
    e.actionMarker(u,{phase:'contact',skill:s.id,shot:a.shot,stroke:a.index,strokes:count,elapsed:delay+a.index*interval});
    const turn=s.mode==='meleeTurn'&&a.index===1,angle=(a.angle??-rad(u.angle))+(turn?Math.PI:0),span=a.span??meleeSpan(u,s,a.power),facing=Math.cos(angle)<0?-1:1;
    const targets=e.b.units.filter(t=>(strikeTarget(e,u,t)||gearHas(a,'co_cursed')&&a.index===0&&!t.dead&&t.side===0&&!t.summoned&&!t.enthrall&&t.id!==u.id)&&e.attackAllows(t,u.id,{autonomous:s.mode==='meleeCombo'||a.index>0})&&(a.worldSpin?e.spinSlashContact(u,t,a.range):meleeContains(e,u,t,a.range,angle,span)));
    if(s.mode==='meleeCombo'){
     const current=targets.find(t=>t.id===a.target)||targets.sort((x,y)=>Math.hypot(x.x-u.x,x.y-u.y)-Math.hypot(y.x-u.x,y.y-u.y))[0];
     if(current){a.target=current.id;strike(e,u,current,a.damage,s,a.shot,s.mode==='meleeCombo'||a.index>0,a);}
    }else for(const t of targets)strike(e,u,t,a.damage,s,a.shot,s.mode==='meleeCombo'||a.index>0,a);
    for(const t of e.b.terrain){const contact=meleeTerrainContact(e,u,t,a.range,angle,span);if(contact){e.damageTerrain(t,a.damage*(s.terrain||1),0,u.id,{autonomous:s.mode==='meleeCombo'||a.index>0} as Projectile);e.fx('spark',contact.x,contact.y,'#cfb783',22);}}
    if(a.worldSpin){e.spinSlashEffect(u,a.range);u.anim=.40;}
    else stroke(e,u,a.range,facing,a.stanceCast?.id==='blood'?'#a64f49':s.mode==='lifeSlash'?'#d8c4bd':'#dbe2dd',s.mode==='lifeSlash'?2:a.index%2,angle,span,s.id,a.visualRank,a.visualEdgeRank);
    a.index++;
   }
   if(a.index>=count&&a.elapsed>delay+(count-1)*interval+.17){
    e.actionMarker(u,{phase:'recovery',skill:s.id,shot:a.shot,stroke:a.index-1,elapsed:a.elapsed});
    delete u.meleeAction;
   }
  }
  const guard=u.martialGuard;
  if(guard?.counter&&e.b.side!==u.side){
   const range=SKILLS.S08.radius+(guard.attacker?72:0),span=(guard.span??meleeSpan(u,SKILLS.S08))+(guard.attacker?rad(20):0),angle=guard.angle??-rad(u.angle);
   const targets=e.b.units.filter(t=>foe(u,t)&&e.attackAllows(t,u.id,{autonomous:true})&&meleeContains(e,u,t,range,angle,span));
   if(targets.length){const shot=guard.shot??e.b.shot;e.skillSound('block',u.id,'S08',shot,targets[0].id);guard.counter=false;
    e.actionMarker(u,{phase:'contact',skill:'S08',shot,elapsed:0});
    const tactical=gearHas(guard,'hw_guard')&&gearState(u).counterCycle!==gearCycle(e.b),factor=guard.equipment?.skillDamage||1;
    const hitTargets=e.usesWorldCombat&&equipmentActor(u)?e.b.units.filter(t=>strikeTarget(e,u,t)&&e.attackAllows(t,u.id)&&meleeContains(e,u,t,range,angle,span)):targets;
    for(const t of hitTargets){strike(e,u,t,52*u.attack*(1.10+.20*((guard.rank||1)-1)/7)*factor*(guard.castSpec?.effect??1),SKILLS.S08,shot,true,guard);if(tactical&&!t.dead&&!t.boss&&!t.honroMidboss&&!t.fixed)gearMove(e,t,(e.b as any).honroTopview?Math.cos(angle)*100:Math.sign(t.x-u.x||u.facing)*100,(e.b as any).honroTopview?Math.sin(angle)*100:0);}
    if(tactical){gearState(u).counterCycle=gearCycle(e.b);gearMove(e,u,(e.b as any).honroTopview?-Math.cos(angle)*120:-Math.sign(Math.cos(angle)||u.facing)*120,(e.b as any).honroTopview?-Math.sin(angle)*120:0);}
    stroke(e,u,range,Math.cos(angle)<0?-1:1,'#dbe2dd',0,angle,span,'S08',guard.rank);}
  }
 }
}
export function manualDive(e:Engine){
 const p=e.b.projectiles.find(p=>p.owner===e.b.active&&p.mode==='warriorDive'&&!p.dived);if(e.b.phase!=='flight'||!p)return false;
 if(p.xyz){p.dived=true;p.vx*=.18;p.vy*=.18;p.xyz={...p.xyz,vx:p.xyz.vx*.18,vy:p.xyz.vy*.18,vz:Math.min(-6.2,p.xyz.vz)};
  const owner=e.unit(p.owner);if(owner)e.actionMarker(owner,{phase:'release',skill:p.skill,shot:p.shot,elapsed:p.age});
  e.skillSound('swing',p.owner,p.skill,p.shot);return true;}
 if(p.planar){p.dived=true;p.planar.seconds=p.flightAge||0;e.skillSound('swing',p.owner,p.skill,p.shot);return true;}
 p.dived=true;p.vx*=.18;p.vy=Math.max(650,p.vy);p.gravityScale=3.5;if(!e.skillSound('swing',p.owner,p.skill,p.shot))e.emit('sound',{name:'sword'});return true;
}
export function orbitPoint(p:Projectile,blade:NonNullable<Projectile['orbit']>['blades'][number],time=p.age):Vec{
 const angle=blade.phase+blade.omega*time,r=blade.radius*(1+blade.mod*Math.sin(time*2.7+blade.phase));return{x:p.x+Math.cos(angle)*r,y:p.y+Math.sin(angle)*r*.72};
}
/** Story-anchored bosses only: fixed/flying and elite/midboss are not immunity. */
export function pullImmune(t:Unit){
 const story=t as Unit & {honroAct2Boss?:boolean;honroStage29Boss?:boolean;honroFinalBoss?:boolean;honroAct4WreckBoss?:boolean;honroAct4FinaleBoss?:boolean};
 return !!(t.boss||story.honroAct2Boss||story.honroStage29Boss||story.honroFinalBoss||story.honroAct4WreckBoss||story.honroAct4FinaleBoss);
}
/** Relocate on hit, independently of the optional follow-up slash's range/cover. */
export function pullToFront(e:Engine,u:Unit,t:Unit){
 if(t.dead||t.eaterCapturedBy||pullImmune(t))return false;
 const start={x:t.x,y:t.y},near=u.r+t.r,facing=u.facing||1;
 const xs=[24,12,4,36,48,60,72].map(gap=>u.x+facing*(near+gap));
 // A caster against a map edge can still pull immediately in front, overlapping
 // bodies if necessary. Other actors are not solid terrain and cannot cancel it.
 xs.push(clamp(u.x+facing*(near+24),t.r+1,e.b.width-t.r-1));
 const place=(x:number,y:number)=>{
  Object.assign(t,{x,y,vx:0,vy:0,airborne:false,jumping:false,landing:0,moving:0});
  delete t.moveTarget;delete t.aiMove;delete t.enemyPush;delete t.platformDrop;delete t.fallApexY;
  e.emit('fx',{name:'inkLine',x:start.x,y:start.y-t.h*.5,x2:t.x,y2:t.y-t.h*.5,color:'#b8cbc9',size:1.2});return true;
 };
 if((e.b as any).honroTopview){
  const q=(e as any).pullGround(u,t);return !!q&&place(q.x,q.y+t.h*.5);
 }
 for(const x of xs){
  if(x<t.r+1||x>e.b.width-t.r-1||(x-u.x)*facing<0)continue;
  const floor=e.contactSurface(x,u.y-60,u.y+62);
  if(floor&&floor.y<=e.b.height&&!e.b.waters.some(w=>x>w.x&&x<w.x+w.w&&floor.y>=w.y)&&validTerrainContactPose(e.b.terrain,{...t,x,y:floor.y}))return place(x,floor.y);
 }
 // No supporting ledge is required. Search upward in front of the caster for
 // a clear body pose; ordinary enemies fall normally, fixed flyers stay afloat.
 // Never embed a body in a wall merely to satisfy the relocation.
 const base=u.y-u.h*.5+t.h*.5;
 for(let rise=0;rise<=Math.max(e.b.height,base+t.h);rise+=8)for(const x of xs){
  const y=base-rise;
  if(x<t.r+1||x>e.b.width-t.r-1||(x-u.x)*facing<0||y>e.b.height||y-t.h<0)continue;
  if(e.b.terrain.some(w=>!w.broken&&!w.oneWay&&terrainRectIntersects(w,x-t.r,y-t.h,t.r*2,t.h,.15)))continue;
  return place(x,y);
 }
 return false;
}
function bladeHit(e:Engine,p:Projectile,t:Unit){
 if(p.mode==='bladePierce')e.skillSound('pierce',p.owner,p.skill,p.shot);
 const u=e.unit(p.owner)!;
 if(p.mode==='bladePull'){
  e.hurt(t,p.damage,p.owner,true,p,p);
  {
    e.worldMotionPull(u, t, p);
    return;
}
 }else e.hurt(t,p.damage,p.owner,true,p,p);
}
export function finishBladePull(e:Engine,u:Unit,t:Unit,p:Projectile){
 if(strikeTarget(e,u,t)&&e.attackAllows(t,u.id,{autonomous:true})&&meleeContains(e,u,t,SKILLS.S00.radius,p.planar?-rad(u.angle):u.facing===1?0:Math.PI)){
  e.actionMarker(u,{phase:'contact',skill:p.skill,shot:p.shot,elapsed:p.age});
  strike(e,u,t,52*u.attack*.85,SKILLS.S00,p.shot,true,p);
  stroke(e,u,SKILLS.S00.radius,u.facing,undefined,0,undefined,undefined,'S00',1,passiveRank(u,'SP01'));
 }
}
function land(e:Engine,p:Projectile,h?:Collision){
 const u=e.unit(p.owner)!;u.airborne=false;u.jumping=false;u.vx=u.vy=0;
 // The sweep already chose a reachable body pose. Never search through nearby
 // walls for a floor, nor assign an unchecked fallback when that search fails.
 u.x=p.x;u.y=p.y+u.h*.5;u.landing=.24;
 if(p.xyz)e.spatialRushLanded(u,p);
 const s=SKILLS[p.skill];
 if(p.mode==='warriorDive'){
  const drop=p.xyz?Math.max(0,(p.worldApex??p.xyz.z)-p.xyz.z)*112.5:p.planar?Math.hypot(p.x-(p.launchX??p.x),p.y-(p.launchY??p.y)):Math.max(0,p.y-(p.apexY||p.y));
  const fullBonusDrop=p.xyz?2.5*112.5:540;
  const factor=p.dived?1.35+.30*clamp(drop/fullBonusDrop,0,1):.75,radius=p.dived?p.blast:80;
  for(const t of e.b.units.filter(t=>strikeTarget(e,u,t)&&e.attackAllows(t,p.owner,p)&&e.spatialEffectAllows(t,p,radius))){const d=Math.hypot(t.x-p.x,t.y-t.h*.45-p.y);if(d<radius+t.r)e.hurt(t,p.damage*factor*(1-.65*clamp(d/radius,0,1)),p.owner,true,p,p);}
  stroke(e,u,radius,u.facing,'#d2d7cb',3,undefined,undefined,p.skill,p.skillRank,passiveRank(u,'SP01'));if(!e.skillSound('landing',p.owner,p.skill,p.shot))e.emit('sound',{name:'hit'});
 }else if(p.mode==='warriorLeap'){
  const struckInAir=p.xyz&&!h?.unit&&p.hit.length>0;
  const t=struckInAir?undefined:h?.unit??e.b.units.filter(t=>foe(u,t)&&e.spatialEffectAllows(t,p,p.blast)&&Math.hypot(t.x-p.x,t.y-t.h*.5-p.y)<p.blast+t.r).sort((a,b)=>p.planar?e.damageDistance(a,p)-e.damageDistance(b,p):Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
  if(t)e.hurt(t,p.damage,p.owner,true,p,h?.unit?h:p);
  if(!struckInAir)stroke(e,u,95,u.facing,undefined,0,undefined,undefined,p.skill,p.skillRank,passiveRank(u,'SP01'));
  if((t||struckInAir)&&gearHas(p,'hw_jump_cost')){
   if(p.planar){
    const speed=Math.hypot(p.vx,p.vy),heading=-rad(u.angle);
    gearMove(e,u,-180*(speed?p.vx/speed:Math.cos(heading)),-180*(speed?p.vy/speed:Math.sin(heading)));
   }else{const dx=-Math.sign(p.vx||u.facing)*180;if(!gearMove(e,u,dx))gearState(u).landingRetreat=dx;}
  }
 }
 if(s.id==='S13'){u.meleeFollow='landing';u.meleeFollowOrigin={attackSide:p.attackSide,damageRoll:p.damageRoll,round:e.b.round};}
 e.remove(p);
}
/** First contact releases one short, transverse, cover-aware pressure cut. */
function burstBlade(e:Engine,p:Projectile,point:Vec){
 if(p.worldSword&&e.spatialBladePanel(p,point))return;
 p.x=point.x;p.y=point.y;
 const rank=p.skillRank||1,half=110+(rank-1)*60/7,speed=Math.max(1,Math.hypot(p.vx,p.vy)),normal={x:-p.vy/speed,y:p.vx/speed};
 const a={x:point.x-normal.x*half,y:point.y-normal.y*half},b={x:point.x+normal.x*half,y:point.y+normal.y*half},attack={...p,autonomous:true};
 for(const t of e.b.units){if(!e.guidanceTarget(e.unit(p.owner),t,true)||!e.attackAllows(t,p.owner,attack))continue;
  const hit=e.damageSweep(t,a,b,24);if(!hit)continue;
  const contact={x:a.x+(b.x-a.x)*hit.t,y:a.y+(b.y-a.y)*hit.t};
  if(e.projectileCollision(point,contact,1,p.owner,[],false))continue;
  e.hurt(t,p.damage,p.owner,true,attack,point);
 }
 e.emit('fx',{name:'inkLine',x:a.x,y:a.y,x2:b.x,y2:b.y,color:'#dae1d3',size:7});e.fx('inkImpact',point.x,point.y,'#d8e2d9',half);e.emit('sound',{name:'sword'});e.remove(p);
}
export function finishPlanarWarrior(e:Engine,p:Projectile){
 if(!SKILLS[p.skill].martial)return false;
 if(p.body){
  if(p.xyz&&!(e as any).landRush(p)){
   p.vx=p.vy=0;
   p.xyz={...p.xyz,vx:0,vy:0,vz:Math.min(p.xyz.vz,-.25)};
   if(p.planar)p.planar.seconds=1e6;
   return true;
  }
  land(e,p);
 }
 else if(p.mode==='bladeBurst')burstBlade(e,p,p);
 else e.remove(p);
 return true;
}
export function stepWarrior(e:Engine,p:Projectile,dt:number){
 if(!SKILLS[p.skill]?.martial)return false;
 const u=e.unit(p.owner);if(!u||u.dead){if(u)u.airborne=false;e.remove(p);return true;}
 const a=e.flightPoint(p),motion=e.advanceProjectile(p,dt);
 if(p.planar&&p.skill==='S09'&&p.equipment?.groundLeft!==undefined){
  if((motion as {groundFollowFailed?:boolean}).groundFollowFailed){e.remove(p);return true;}
  const d=Math.hypot(motion.x-a.x,motion.y-a.y),travel=Math.min(p.equipment.groundLeft,d);
  if(travel<=0){e.remove(p);return true;}
  motion.x=a.x+(motion.x-a.x)*travel/(d||1);motion.y=a.y+(motion.y-a.y)*travel/(d||1);
  p.equipment.groundLeft-=travel;
 }else if(p.skill==='S09'&&p.equipment?.groundLeft!==undefined){
  const dx=Math.sign(p.vx||u.facing)*Math.min(Math.abs(motion.x-a.x),p.equipment.groundLeft),floor=e.surface(a.x+dx,a.y+p.radius-12,a.y+p.radius+12);
  if(!floor||Math.abs(floor.y-(a.y+p.radius))>10){e.remove(p);return true;}
  motion.x=a.x+dx;motion.y=floor.y-p.radius-1;motion.vy=0;p.equipment.groundLeft=Math.max(0,p.equipment.groundLeft-Math.abs(dx));
 }
 p.vx=motion.vx;p.vy=motion.vy;p.apexY=Math.min(p.apexY??p.y,motion.y);
 const rush=SKILLS[p.skill].branch==='rush';
 const wall=rush?e.bodyFlightCollision(u,a,motion,p):e.collision(a,motion,p.radius,p.owner,[],false,[],true,!p.body,p);
 const end=wall||motion;
 e.passFields(p,a,end);if(!e.b.projectiles.includes(p))return true;
 if(p.orbit){
  // Orbit centre follows the aimed projectile; independently moving blades are automatic.
  const orbitAttack={...p,autonomous:true};
  for(const blade of p.orbit.blades){const before=e.flightOffset(p,orbitPoint({...p,x:a.x,y:a.y},blade,Math.max(0,p.age-dt))),after=e.flightOffset(p,orbitPoint({...p,x:end.x,y:end.y},blade)),block=e.projectileCollision(before,after,5,p.owner,[],false),stop=block||after;
   for(const t of e.b.units.filter(t=>!t.dead&&e.attackAllows(t,p.owner,orbitAttack)&&t.id!==p.owner)){if((blade.hits[t.id]||0)>=2||p.age-(blade.lastHits[t.id]??-10)<.28)continue;if(e.damageSweep(t,before,stop,8)){blade.hits[t.id]=(blade.hits[t.id]||0)+1;blade.lastHits[t.id]=p.age;e.hurt(t,p.damage,p.owner,true,orbitAttack,stop);}}
  }
 }else {
  const sweep=(t:Unit)=>{
   if(p.worldSword&&p.skill==='S06')return e.spatialRushSweep(p,t,a,end);
   if(p.xyz&&(p.mode==='warriorFollow'||p.mode==='warriorDrive'||p.mode==='warriorDive'))return e.spatialRushContact(u,t,a,end);
   if(p.xyz&&p.skill==='S09')return e.spatialCrescentSweep(p,t,a,end);
   return e.damageSweep(t,a,end,rush?u.r:p.radius);
  };
  // Older planar saves may still describe the restored leap/follow paths as landing-only.
  const sweeps=p.mode==='warriorLeap'?!p.xyz:p.mode==='warriorFollow'||!p.planar||
   (p.planar.hit?p.planar.hit!=='none':p.planar.stop!==2);
  const targets=(sweeps?e.b.units:[]).filter(t=>!t.dead&&e.attackAllows(t,p.owner,p)&&t.id!==u.id&&!p.hit.includes(t.id)&&(!rush||strikeTarget(e,u,t))).map(t=>({t,h:p.planar?sweep(t):segRect(a,end,t.x-t.r,t.y-t.h,t.r*2,t.h,rush?35:p.radius)})).filter(v=>v.h).sort((a,b)=>a.h!.t-b.h!.t);
  for(const {t,h} of targets){
   if(!rush&&gearBody(p)&&t.side===u.side&&!t.summoned&&!t.enthrall){
    if(gearPass(e,t,p))continue;
    if(gearAlly(e,t,u,p)){e.remove(p);return true;}
   }p.hit.push(t.id);
   if(p.xyz&&h)e.flightContact(p,{...e.flightLerp(a,end,h.t),t:h.t,n:h.n,unit:t});
   if(rush){if(p.mode==='warriorDive')continue;if(p.mode==='warriorLeap'){p.x=a.x+(end.x-a.x)*h!.t;p.y=a.y+(end.y-a.y)*h!.t;land(e,p,{...h!,x:p.x,y:p.y,unit:t});return true;}
    e.hurt(t,p.damage,p.owner,true,p,end);stroke(e,{...u,x:end.x,y:end.y+u.h*.5},70,u.facing,undefined,0,undefined,undefined,p.skill,p.skillRank,passiveRank(u,'SP01'));
    ;
   }else {if(p.mode==='bladeBurst'){burstBlade(e,p,e.flightLerp(a,end,h!.t));return true;}bladeHit(e,p,t);if(p.mode!=='bladePierce'){e.remove(p);return true;}}
  }
 }
 if(p.xyz&&wall)e.flightContact(p,wall);
 if(rush&&p.xyz&&wall){
   if(wall.unit&&!p.hit.includes(wall.unit.id)){
    p.hit.push(wall.unit.id);
    if(p.mode !== 'warriorLeap'&&p.mode!=='warriorDive'&&strikeTarget(e,u,wall.unit))
      e.hurt(wall.unit,p.damage,p.owner,true,p,wall);
   }
   if((e as any).landRush(p,wall))land(e,p,wall);
   else{
    if(wall.unit){e.commitFlight(p,wall);e.hurt(wall.unit,p.damage,p.owner,true,p,wall);}
    (e as any).settleRush(p,wall);
    if(wall.unit)stroke(e,u,95,u.facing,undefined,0,undefined,undefined,p.skill,p.skillRank,passiveRank(u,'SP01'));
   }
   return true;
 }
 e.commitFlight(p,end);
 if(rush){u.x=p.x;u.y=p.y+u.h*.5;u.facing=p.vx>=0?1:-1;}
 if(wall){if(p.skill==='S09'&&gearHas(p,'hw_blade')&&gearBody(p)&&p.equipment!.groundLeft===undefined&&(p.planar||wall.n.y<-.35&&p.vy>=0)){p.equipment!.groundLeft=400;p.x=wall.x+wall.n.x*(p.radius+1);p.y=wall.y+wall.n.y*(p.radius+1);if(p.planar){const speed=Math.hypot(p.vx,p.vy)||1,face=Math.hypot(wall.n.x,wall.n.y);const tx=p.xyz?(face?-wall.n.y/face:p.vx/speed):-wall.n.y,ty=p.xyz?(face?wall.n.x/face:p.vy/speed):wall.n.x,dot=tx*p.vx+ty*p.vy,k=(dot<0?-1:1)*Math.max(400,Math.abs(dot));p.vx=tx*k;p.vy=ty*k;}else{p.vx=Math.sign(p.vx||u.facing)*Math.max(400,Math.abs(p.vx));p.vy=0;}p.gravityScale=0;e.fx('spark',p.x,p.y,p.color,22);return true;}if(rush)land(e,p,wall);else if(p.mode==='bladeBurst')burstBlade(e,p,wall.xyz?wall:{x:wall.x+wall.n.x*(p.radius+2),y:wall.y+wall.n.y*(p.radius+2)});else {e.fx('spark',p.x,p.y,'#b5c6c3',18);e.remove(p);}return true;}
 p.trail.push(e.flightPoint(p));if(p.trail.length>(rush?26:18))p.trail.shift();
 if(p.equipment?.groundLeft===0){e.remove(p);return true;}
 if(!p.planar&&(p.age>10||p.y>e.b.height+80||p.x< -150||p.x>e.b.width+150||p.y< -1700)){if(rush){u.airborne=false;e.recover(u);}e.remove(p);}
 return true;
}
export function clearWarriorFollow(u:Unit){delete u.meleeFollow;delete u.meleeFollowOrigin;}
/** Repair only an expired follow-up on load; a live same-action reservation stays locked. */
export function restoreWarriorFollow(b:Battle){
 if(b.phase==='won'||b.phase==='lost')return;
 for(const u of b.units){
  if(u.meleeFollow!=='ready')continue;
  const round=u.meleeFollowOrigin?.round,current=b.phase==='aim'&&b.side===0&&b.active===u.id&&!u.acted&&!u.dead;
  // Pre-fix saves have no round stamp. Landing explicitly set movement to zero;
  // a restored positive allowance identifies the old next-turn orphan.
  if(!current||(round===undefined?u.moveLeft>0:round!==b.round))clearWarriorFollow(u);
 }
}
export function finishWarrior(e:Engine){
 const u=e.active;if(!u)return false;
 if(u.meleeFollow==='landing'&&!u.dead){e.skillSound('follow',u.id,'S13',e.b.shot);u.meleeFollow='ready';u.acted=false;u.moveLeft=0;e.b.phase='aim';e.b.cast=undefined;e.message('파진연격 · 평참 또는 검술 한 번');e.emit('change');e.emit('save');return true;}
 // Reaching action completion while ready means the optional sword was declined
 // (defend/item/wait). Landing above is the only path that grants the reservation.
 if(u.meleeFollow==='ready'||u.meleeFollow==='spent')clearWarriorFollow(u);
 return false;
}
export function bladeScreenPass(e:Engine,p:Projectile,a:Vec,b:Vec){
 if(p.body||p.damage<=0)return;
 for(const u of e.b.units){const s=u.bladeScreen;if(u.dead||!s||s.round<e.b.round||p.side===u.side||s.hits>=3+Math.floor(s.rank/2))continue;
  const key=`screen:${u.id}:${s.round}`;p.fieldHits??=[];if(p.fieldHits.includes(key))continue;
  const c=at(u),dx=b.x-a.x,dy=b.y-a.y,A=dx*dx+dy*dy,B=2*((a.x-c.x)*dx+(a.y-c.y)*dy),R=175+p.radius,C=(a.x-c.x)**2+(a.y-c.y)**2-R*R,D=B*B-4*A*C;
  if(A<1e-8||D<0||C<0)continue;
  const ts=[(-B-Math.sqrt(D))/(2*A),(-B+Math.sqrt(D))/(2*A)];
  if(!ts.some(t=>t>=0&&t<=1&&(a.x+dx*t-c.x)*s.facing>=0))continue;
  const beforeScreen={...p};p.fieldHits.push(key);s.hits++;const saved=p.damage*(.50+.20*(s.rank-1)/7);p.damage-=saved;const sources=((p as any).honroScreenProtection??={}),remaining=p.damage/Math.max(.0001,p.damage+saved);for(const id of Object.keys(sources))sources[id]/=remaining;sources[u.id]=(sources[u.id]||0)+saved/Math.max(.0001,p.damage);
  u.bladeStored=Math.min(.35+.10*(s.rank-1)/7,(u.bladeStored||0)+saved/Math.max(1,u.attack*180));
  e.emit('fx',{name:'swordCut',x:c.x,y:c.y,x2:s.facing,y2:1,color:'#becdc9',size:175,...({ cutOrigin: { owner: u.id, skill: 'S08', rank: s.rank } })});if(!e.skillSound('block',u.id,'S08',e.b.shot,p.owner))e.emit('sound',{name:'sword'});
  if(p.damage<5){intercepted(e,beforeScreen,u.id);e.remove(p);}
 }
}
export function warriorPrediction(e:Engine,u:Unit,s:Skill,angle:number,power:number):Prediction|null{
 if(!s.martial)return null;
 if(meleeSkill(s)||s.mode==='bladeScreen')return{points:[],...at(u),closest:0};
 // Actual continuation on isolated state keeps rush, walls and single orbit centre exact.
 const b=structuredClone(e.b),Sim=e.constructor as new(b:Battle)=>Engine,sim=new Sim(b),actor=sim.unit(u.id)!;
 Object.assign(b,{active:u.id,phase:'aim',side:0,projectiles:[],volley:undefined});Object.assign(actor,{loadout:[s.id],focus:10000,maxFocus:10000,cooldowns:{},acted:false,airborne:false,meleeFollow:undefined});sim.grounded=()=>true;sim.canAct=()=>true;sim.fire(s.id,angle,power);
 const p=b.projectiles[0],points:Vec[]=[];if(!p)return{points,...at(u),closest:99999};
 for(let i=0;i<1440&&b.projectiles.includes(p);i++){sim.stepProjectile(p,STEP);if(i%3===0||!b.projectiles.includes(p))points.push({x:p.x,y:p.y});}
 return{points,x:p.x,y:p.y,closest:99999};
}
