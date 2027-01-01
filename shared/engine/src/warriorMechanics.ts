import {gearHas,gearState,gearCycle,gearMove,gearAlly,gearBody,gearPass} from './equipmentCombat';
import {equipmentActor} from './equipment';
import type {DamageOrigin} from './damageVariance';
import {passiveTuning} from './passiveBalance';
import {intercepted} from './contribution';
import {groundBladeShare,scissorPair,COMBO_CUTS,DOWN_CUT,THRUST,guardRule,crossfallRule,bladeScreenRule,type SwordCut} from './skillRules';
import type {Engine,Collision,Prediction} from './engine';
import type {Unit,Skill,Projectile,Vec,Battle,Terrain} from './types';
import {SKILLS} from './data';
import {passiveRank} from './progression';
import {clamp,rad,STEP,segRect,poly} from './math';
import {ORBIT_BLADES} from './warriorData';
import {full3dMeleeAreaScale} from './mageGeometry';

const at=(u:Unit)=>({x:u.x,y:u.y-u.h*.5});
const foe=(u:Unit,t:Unit)=>!t.dead&&!t.eaterCapturedBy&&t.side!==u.side&&t.side!==2;
// Contact candidates are not the same as automatic guidance targets.
const strikeTarget=(e:Engine,u:Unit,t:Unit)=>!t.dead&&!t.eaterCapturedBy&&t.id!==u.id&&
 (foe(u,t)||e.usesWorldCombat&&equipmentActor(u));
export const meleeSkill=(s:Skill)=>!!s.martial&&s.branch==='sword';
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
 return s.radius*full3dMeleeAreaScale(s.id)*(s.mode==='meleeDown'?DOWN_CUT.reach:s.mode==='lifeThrust'?THRUST.reach:1)*(1+(s.mode==='lifeThrust'?0:power)*(.23+reach));}
export function meleeFactor(u:Unit,power:number){return (.88+(.47+passiveTuning(passiveRank(u,'SP01')).swordCharge)*power)*(u.side===0?1+SWORD_CHARGE_ATTACK*clamp(power,0,1):1);}
export function meleeSpan(u:Unit,s:Skill,power=0){const base=s.mode==='meleeWide'?48:s.mode==='meleeCombo'?22:25,flat=base+Math.max(0,(u.ranks[s.id]||1)-1)*1.5+passiveRank(u,'SP01')*.5;return rad(swordShaped(s,u)?flat*swordSpanShape(power):flat+clamp(power,0,1)*10);}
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
 e.fx('spark',u.x+facing*25,u.y,'#958e76',12);
}
/** 한 검술의 실제 칼면들. 결사일섬은 칼면 대신 곧은 찌르기로 판정한다. */
export function swordCuts(s:Skill):readonly SwordCut[]{
 if(s.mode==='meleeCombo')return COMBO_CUTS;
 if(s.mode==='meleeDown')return [{roll:DOWN_CUT.roll,from:DOWN_CUT.from,to:DOWN_CUT.to,damage:1,impulse:1,time:.30}];
 return [{roll:0,from:0,to:0,damage:1,impulse:1,time:s.mode==='lifeThrust'?.30:s.id==='S00'||s.id==='S03'?.20:.075}];
}
/** 칼끝이 몸에 닿은 자리. reach는 칼 길이에 대한 비율이다. */
export function swordTouch(e:Engine,u:Unit,t:Unit,s:Skill,cut:SwordCut,range:number,angle:number,span:number,power=0){
 if(s.mode==='meleeCombo'||s.mode==='meleeDown'){
  const k=swordShaped(s,u)?swordSpanShape(power):1;
  return e.swordTouch(u,t,range,angle,{...cut,from:cut.from*k,to:cut.to*k});
 }
 if(s.mode==='lifeThrust')return e.swordTouch(u,t,range,angle,undefined);
 return meleeContains(e,u,t,range,angle,span)?{reach:0} as {reach:number;xyz?:Vec['xyz'];direction?:{x:number;y:number;z:number}}:null;
}
/** 이 칼면에 실제로 베이는 몸들. 결사일섬은 가장 가까운 하나에서 멈춘다. */
export function swordTargets(e:Engine,u:Unit,s:Skill,cut:SwordCut,range:number,angle:number,span:number,power:number,accept:(t:Unit)=>boolean){
 const rows=[];
 for(const t of e.b.units){
  if(t.id===u.id||t.dead||!accept(t))continue;
  const touch=swordTouch(e,u,t,s,cut,range,angle,span,power);if(touch)rows.push({t,touch});
 }
 return s.mode==='lifeThrust'?rows.sort((a,b)=>a.touch.reach-b.touch.reach).slice(0,1):rows;
}
export function startWarriorCast(e:Engine,s:Skill,u:Unit){
 if(!s.martial||s.passive)return;
 const roots=e.b.projectiles.filter(p=>p.shot===e.b.shot&&p.owner===u.id),p=roots[0];
 if(meleeSkill(s)||s.mode==='bladeScreen'){
  e.b.projectiles=e.b.projectiles.filter(p=>!roots.includes(p));
  const power=u.lastPower,rank=u.ranks[s.id]||1,origin={shot:p.shot,stanceCast:p.stanceCast,castSpec:p.castSpec,equipment:p.equipment,attackSide:p.attackSide,damageRoll:p.damageRoll};
  if(s.mode==='counterStance'){
   const rule=guardRule(rank);
   u.martialGuard={...origin,round:e.b.round,reduction:rule.reduction,reflect:rule.reflect,radius:rule.radius,counter:true,rank,angle:-rad(u.angle)};
   e.actionMarker(u,{phase:'prepare',skill:s.id,shot:e.b.shot,elapsed:0});
   e.fx('ring',u.x,u.y-u.h*.5,'#b8d2bc',34,undefined,{targetId:u.id,kind:'ward',skill:s.id,rank});u.anim=.55;return;
  }
  if(s.mode==='bladeScreen'){
   const rule=bladeScreenRule(rank,power),place=e.placeScreen(u,rule);
   e.actionMarker(u,{phase:'contact',skill:s.id,shot:e.b.shot,elapsed:0});u.anim=.55;
   (e.b.screens??=[]).push({id:e.b.nextId++,owner:u.id,side:e.allegiance(u),rank,shot:p.shot,until:e.b.round+rule.rounds-1,left:rule.blocks,blocks:rule.blocks,origin:place.origin,normal:place.normal,width:rule.width,height:rule.height});
   e.emit('fx',{name:'screenRaise',x:u.x,y:u.y,color:'#dbe2dd',size:rule.width*112.5,xyz:place.origin,visual:{skill:s.id,rank},text:JSON.stringify({normal:place.normal,width:rule.width,height:rule.height})});
   e.skillSound('burst',u.id,s.id,p.shot);return;
  }
  u.meleeAction={...origin,shot:e.b.shot,skill:s.id,visualRank:p.skillRank,visualEdgeRank:passiveRank(u,'SP01'),elapsed:0,index:0,damage:p.damage*(s.mode==='lifeThrust'?1:meleeFactor(u,power)),range:meleeRange(u,s,power),power,lifeCost:p.castSpec?.life?.sacrifice??0,angle:-rad(u.angle),span:meleeSpan(u,s,power)};
  e.actionMarker(u,{phase:'prepare',skill:s.id,shot:e.b.shot,elapsed:0,windup:swordCuts(s)[0].time});
  if(s.mode!=='lifeThrust'){const guard=u.side===0?swordChargeGuard(power):power<SWORD_QUICK_LIMIT?SWORD_QUICK_GUARD*(1-power/SWORD_QUICK_LIMIT):0;if(Math.abs(guard)>1e-6)u.martialGuard={round:e.b.round,reduction:guard};}
  return;
 }
 if(s.branch==='rush'){
  p.body=true;p.radius=u.r;e.commitFlight(p,e.projectileOrigin(u,s,u.angle));p.returnX=u.x;p.returnY=u.y;
  p.launchX=p.x;p.launchY=p.y;p.apexY=p.y;p.trail=[e.flightPoint(p)];
  if(s.mode==='warriorFlank')p.flankSide=e.flankSide(p,u);
  u.airborne=true;u.vx=u.vy=0;
 }
 if(s.branch==='blade'){
  p.radius=9*(p.sizeBoost||1);
  if(s.mode==='bladeGround'&&gearHas(p,'hw_blade')&&p.planar)p.planar.seconds*=1.35;
  if(s.mode==='bladeScissor'){
   const twin:Projectile={...structuredClone(p),id:e.b.nextId++};if(p.xyz&&twin.xyz)twin.xyz.id=twin.id;
   e.b.projectiles.push(twin);
   e.openScissor(p,-1);e.openScissor(twin,1);
  }
  if(s.mode==='bladeOrbit'){
   const seed=Math.floor(e.random()*0xffffffff);let state=seed;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
   p.orbit={seed,blades:Array.from({length:ORBIT_BLADES[(u.ranks[s.id]||1)-1]},(_,i)=>({radius:45+random()*60,omega:(1.7+random()*2.5)*(i%2?-1:1),phase:random()*Math.PI*2,mod:.04+random()*.10,hits:{},lastHits:{}}))};
  }
 }
}
/** 칼날이 향한 쪽으로 밀리는 힘. 몸에 닿은 순간의 칼날 방향과 한 몫만 싣는다. */
const contactOf=(e:Engine,u:Unit,touch:{xyz?:Vec['xyz'];direction?:{x:number;y:number;z:number}})=>({...at(u),...(touch.xyz?{xyz:touch.xyz}:null),...(touch.direction?{hpxDirection:touch.direction}:null)}) as Vec;
function swing(e:Engine,u:Unit,a:NonNullable<Unit['meleeAction']>,s:Skill,cut:SwordCut){
 const angle=a.angle??-rad(u.angle),span=a.span??meleeSpan(u,s,a.power),second=a.index>0;
 const accept=(t:Unit)=>(strikeTarget(e,u,t)||gearHas(a,'co_cursed')&&!second&&t.side===0&&!t.summoned&&!t.enthrall)&&e.attackAllows(t,u.id,{autonomous:second});
 const rows=swordTargets(e,u,s,cut,a.range,angle,span,a.power,accept);
 for(const {t,touch} of rows){
  const tip=s.mode==='lifeThrust'&&touch.reach>=1-THRUST.tip;
  const p={stanceCast:a.stanceCast,castSpec:a.castSpec,equipment:a.equipment,attackSide:a.attackSide,damageRoll:a.damageRoll,autonomous:second,skill:s.id,owner:u.id,side:u.side,shot:a.shot,damage:a.damage*cut.damage,skillRank:u.ranks[s.id]||1,launchX:u.x,launchY:u.y,vx:u.facing,vy:0,
   stroke:{index:a.index,count:swordCuts(s).length,force:cut.impulse},...(cut.impulse!==1?{impulseBoost:cut.impulse}:null),...(tip?{armorPierce:THRUST.pierce}:null)} as Projectile;
  e.hurt(t,p.damage,u.id,true,p,contactOf(e,u,touch));
  if(tip)e.fx('spark',t.x,t.y-t.h*.5,'#f0d9b4',30,undefined,undefined);
 }
 if(s.mode!=='lifeThrust')for(const t of e.b.terrain){const contact=meleeTerrainContact(e,u,t,a.range,angle,span);if(contact){e.damageTerrain(t,a.damage*cut.damage*(s.terrain||1),0,u.id,{autonomous:second} as Projectile);e.fx('spark',contact.x,contact.y,'#cfb783',22);}}
 const k=swordShaped(s,u)&&s.mode==='meleeCombo'?swordSpanShape(a.power):1,plane=s.mode==='meleeCombo'||s.mode==='meleeDown'?{roll:cut.roll,from:cut.from*k,to:cut.to*k}:s.mode==='lifeThrust'?{thrust:true}:null;
 const c=at(u);
 e.emit('fx',{name:'swordCut',x:c.x,y:c.y,x2:Math.cos(angle)<0?-1:1,y2:s.mode==='lifeThrust'?2:a.index%2,color:a.stanceCast?.id==='blood'?'#a64f49':s.mode==='lifeThrust'?'#d8c4bd':'#dbe2dd',size:a.range,
  text:JSON.stringify({angle,span,...plane,stroke:a.index,hits:rows.length}),cutOrigin:{owner:u.id,skill:s.id,rank:a.visualRank,edgeRank:a.visualEdgeRank}});
 u.anim=.55;e.fx('spark',u.x+(Math.cos(angle)<0?-25:25),u.y,'#958e76',12);
}
export function tickWarrior(e:Engine,dt:number){
 for(const u of e.b.units){
  if(u.dead){delete u.meleeAction;delete u.martialGuard;delete u.breach;continue;}
  if(u.martialGuard&&u.martialGuard.round<e.b.round)delete u.martialGuard;
  const a=u.meleeAction;if(!a)continue;
  const previous=a.elapsed;a.elapsed+=dt;const s=SKILLS[a.skill],cuts=swordCuts(s);
  // Cross a real swing's windup once; loading midway does not replay a past start.
  for(let i=a.index;a.elapsed>previous&&i<cuts.length;i++){
   const from=i?cuts[i].time-.16:0;
   if(from<=a.elapsed&&(previous===0&&from===0||previous<from))e.skillSound('swing',u.id,s.id,a.shot,`stroke:${i}`,false,undefined,{strength:a.power,ordinal:i});
  }
  while(a.index<cuts.length&&a.elapsed>=cuts[a.index].time){
   e.actionMarker(u,{phase:'contact',skill:s.id,shot:a.shot,stroke:a.index,strokes:cuts.length,elapsed:cuts[a.index].time});
   swing(e,u,a,s,cuts[a.index]);a.index++;
  }
  if(a.index>=cuts.length&&a.elapsed>cuts[cuts.length-1].time+.17){
   e.actionMarker(u,{phase:'recovery',skill:s.id,shot:a.shot,stroke:a.index-1,elapsed:a.elapsed,sinceContact:a.elapsed-cuts[cuts.length-1].time});
   delete u.meleeAction;
  }
 }
}
/** 압진의 수호구: 라운드마다 처음 되돌린 상대를 밀고 휘겸은 한 걸음 물러선다. */
export function guardPush(e:Engine,u:Unit,t:Unit){
 const guard=u.martialGuard;if(!guard||!gearHas(guard,'hw_guard')||gearState(u).counterCycle===gearCycle(e.b))return;
 if(e.actorGap(u,t)>2.2)return;
 gearState(u).counterCycle=gearCycle(e.b);
 const d=Math.hypot(t.x-u.x,t.y-u.y)||1,x=(t.x-u.x)/d,y=(t.y-u.y)/d;
 if(!t.dead&&!t.boss&&!t.honroMidboss&&!t.fixed)gearMove(e,t,x*100,y*100);
 gearMove(e,u,-x*120,-y*120);
}
/** 검막에 걸린 탄은 그 자리에서 끝난다. 뒤따를 폭발과 분열도 생기지 않는다. */
export function cutByScreen(e:Engine,p:Projectile,screen:NonNullable<Battle['screens']>[number],h:Vec){
 screen.left--;
 e.emit('fx',{name:'screenCut',x:h.x,y:h.y,color:'#eef3f0',size:36,xyz:h.xyz,text:JSON.stringify({normal:screen.normal,left:screen.left,vx:p.xyz?.vx,vy:p.xyz?.vy,vz:p.xyz?.vz}),visual:{skill:'S14',rank:screen.rank}});
 e.skillSound('block',screen.owner,'S14',screen.shot,String(p.id));
 intercepted(e,p,screen.owner);e.remove(p);
 if(screen.left<=0)e.b.screens=e.b.screens!.filter(s=>s!==screen);
}
export function orbitPoint(p:Projectile,blade:NonNullable<Projectile['orbit']>['blades'][number],time=p.age):Vec{
 const angle=blade.phase+blade.omega*time,r=blade.radius*(1+blade.mod*Math.sin(time*2.7+blade.phase));return{x:p.x+Math.cos(angle)*r,y:p.y+Math.sin(angle)*r*.72};
}
function bladeHit(e:Engine,p:Projectile,t:Unit,h:Vec=p){
 const pair=p.scissor?.mark?.id===t.id?p.scissor.mark:undefined;
 const damage=p.mode==='bladeGround'?p.damage*groundBladeShare(p.hit.length):pair?p.damage+(p.damage+pair.damage)*scissorPair(p.skillRank):p.damage;
 if(p.mode==='bladeGround')e.skillSound('pierce',p.owner,p.skill,p.shot);
 if(p.scissor&&!pair){const twin=e.b.projectiles.find(q=>q!==p&&q.scissor&&q.shot===p.shot&&q.owner===p.owner);if(twin)twin.scissor!.mark={id:t.id,damage:p.damage};}
 if(pair){e.emit('fx',{name:'scissorClose',x:t.x,y:t.y,color:'#eef3f0',size:60,xyz:e.actorPoint(t),targetId:t.id,text:JSON.stringify({heading:Math.atan2(p.vy,p.vx)}),visual:{skill:p.skill,rank:p.skillRank}});e.skillSound('converge',p.owner,p.skill,p.shot);}
 e.hurt(t,damage,p.owner,true,p,h);
 // 견인참: the pull itself is the HPX impulse resolved by hurt() (hpx-attacks S10).
 if(p.mode==='bladePull')(e as any).spatialBladePullFx?.(e.unit(p.owner),t,p);
}
/** 파진연격의 2차. 발이 실제 지지면에 닿은 자리에서 수평 검기를 한 바퀴 돌린다. */
export function landBreach(e:Engine,u:Unit){
 const p=u.breach;if(!p)return;delete u.breach;if(u.dead)return;
 const s=SKILLS.S13,rule=crossfallRule(p.skillRank),range=rule.radius*112.5,center=at(u),xyz=e.actorPoint(u);
 const attack={...p,mode:'warriorRing',damage:p.damage*rule.landing,impulseBoost:1.6,hit:[],body:false,secondary:false} as unknown as Projectile;
 e.actionMarker(u,{phase:'contact',skill:s.id,shot:p.shot,stroke:1,strokes:2,elapsed:0});
 for(const t of e.b.units)if(strikeTarget(e,u,t)&&e.attackAllows(t,u.id,attack)&&meleeContains(e,u,t,range,0,Math.PI*2))
  e.hurt(t,attack.damage,u.id,true,attack,{...center,xyz});
 u.anim=.55;
 e.emit('fx',{name:'swordCut',x:center.x,y:center.y,x2:u.facing,y2:3,color:'#e6ece6',size:range,text:JSON.stringify({angle:0,span:Math.PI*2,ring:true}),cutOrigin:{owner:u.id,skill:s.id,rank:p.skillRank,edgeRank:passiveRank(u,'SP01')}});
 e.skillSound('landing',u.id,s.id,p.shot,undefined,true);
}
function land(e:Engine,p:Projectile,h?:Collision){
 const u=e.unit(p.owner)!;u.airborne=false;u.jumping=false;u.vx=u.vy=0;
 // The sweep already chose a reachable body pose. Never search through nearby
 // walls for a floor, nor assign an unchecked fallback when that search fails.
 u.x=p.x;u.y=p.y+u.h*.5;u.landing=.24;
 if(p.xyz)e.spatialRushLanded(u,p,h);
 if(p.mode==='warriorBreach'){
  // 벽을 스치거나 허공에서 끝난 몸은 HPX가 실제로 착지시킬 때 두 번째 검기를 낸다.
  u.breach={skill:p.skill,owner:p.owner,side:p.side,shot:p.shot,damage:p.damage,skillRank:p.skillRank,stanceCast:p.stanceCast,castSpec:p.castSpec,equipment:p.equipment,attackSide:p.attackSide,damageRoll:p.damageRoll};
  if(e.standing(u))landBreach(e,u);
 }
 if(p.mode==='warriorPart'&&p.hit.length&&gearHas(p,'hw_jump_cost')){const speed=Math.hypot(p.vx,p.vy),heading=-rad(u.angle);gearMove(e,u,-180*(speed?p.vx/speed:Math.cos(heading)),-180*(speed?p.vy/speed:Math.sin(heading)));}
 e.remove(p);
}
/** 비연참의 정점. 발사 때 고정한 쪽만 길게 벤다. */
function flank(e:Engine,p:Projectile,u:Unit){
 if(p.flankDone)return;p.flankDone=true;
 e.actionMarker(u,{phase:'contact',skill:p.skill,shot:p.shot,stroke:p.flankSide===-1?1:0,strokes:1,elapsed:p.age});
 const side=p.flankSide??1;let hits=0;
 for(const {t,contact} of e.flankTargets(p,u,side)){if(!strikeTarget(e,u,t)||!e.attackAllows(t,p.owner,p))continue;hits++;p.hit.push(t.id);e.hurt(t,p.damage,p.owner,true,p,contact);}
 e.emit('fx',{name:'flankCut',x:p.x,y:p.y,color:'#dbe2dd',size:120,xyz:p.xyz&&{x:p.xyz.x,y:p.xyz.y,z:p.xyz.z},text:JSON.stringify({side,heading:Math.atan2(p.vy,p.vx),hits}),visual:{skill:p.skill,rank:p.skillRank}});
 e.skillSound('swing',p.owner,p.skill,p.shot,'apex',false,undefined,{strength:1,ordinal:1});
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
 else e.remove(p);
 return true;
}
export function stepWarrior(e:Engine,p:Projectile,dt:number){
 if(!SKILLS[p.skill]?.martial)return false;
 const u=e.unit(p.owner);if(!u||u.dead){if(u)u.airborne=false;e.remove(p);return true;}
 const a=e.flightPoint(p),motion=e.advanceProjectile(p,dt);
 const lost=(motion as {groundFollowFailed?:boolean}).groundFollowFailed;
 if(lost&&p.mode==='bladeGround'){e.fx('spark',p.x,p.y,'#b5a98f',22);e.remove(p);return true;}
 if(lost&&(p.mode==='warriorPart'||p.mode==='warriorDrive')){land(e,p);return true;}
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
   if(p.mode==='warriorSweep'||p.mode==='warriorPart'||p.mode==='warriorBreach')return e.spatialRushSweep(p,t,a,end);
   if(p.xyz&&p.mode==='warriorDrive')return e.spatialRushContact(u,t,a,end);
   if(p.mode==='bladeGround'||p.mode==='bladeScissor')return e.spatialBladeSweep(p,t,a,end);
   return e.damageSweep(t,a,end,rush?u.r:p.radius);
  };
  const sweeps=p.mode!=='warriorFlank'&&(!p.planar||p.planar.hit!=='none');
  const targets=(sweeps?e.b.units:[]).filter(t=>!t.dead&&e.attackAllows(t,p.owner,p)&&t.id!==u.id&&!p.hit.includes(t.id)&&(!rush||strikeTarget(e,u,t))).map(t=>({t,h:p.planar?sweep(t):segRect(a,end,t.x-t.r,t.y-t.h,t.r*2,t.h,rush?35:p.radius)})).filter(v=>v.h).sort((a,b)=>a.h!.t-b.h!.t);
  for(const {t,h} of targets){
   if(!rush&&gearBody(p)&&t.side===u.side&&!t.summoned&&!t.enthrall){
    if(gearPass(e,t,p))continue;
    if(gearAlly(e,t,u,p)){e.remove(p);return true;}
   }p.hit.push(t.id);
   if(p.xyz&&h)e.flightContact(p,{...e.flightLerp(a,end,h.t),t:h.t,n:h.n,unit:t});
   if(rush){
    const breach=p.mode==='warriorBreach',parting=p.mode==='warriorPart';
    const attack=breach?{...p,damage:p.damage*crossfallRule(p.skillRank).pass}:p,point=e.flightLerp(a,end,h!.t);
    e.hurt(t,attack.damage,p.owner,true,attack,breach||parting?{...point,hpxDirection:e.partDirection(p,t)} as Vec:end);
    if(p.mode==='warriorDrive')stroke(e,{...u,x:end.x,y:end.y+u.h*.5},70,u.facing,undefined,0,undefined,undefined,p.skill,p.skillRank,passiveRank(u,'SP01'));
    else e.emit('fx',{name:'rushCut',x:point.x,y:point.y,color:'#dbe2dd',size:80,xyz:e.actorPoint(t),targetId:t.id,text:JSON.stringify({heading:Math.atan2(p.vy,p.vx),direction:e.partDirection(p,t),ordinal:p.hit.length}),visual:{skill:p.skill,rank:p.skillRank}});
   }else{bladeHit(e,p,t,e.flightLerp(a,end,h!.t));if(p.mode!=='bladeGround'){e.remove(p);return true;}}
  }
 }
 if(p.xyz&&wall)e.flightContact(p,wall);
 if(rush&&p.xyz&&wall){
   if(wall.unit&&!p.hit.includes(wall.unit.id)){
    p.hit.push(wall.unit.id);
    if(strikeTarget(e,u,wall.unit))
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
 if(rush){u.x=p.x;u.y=p.y+u.h*.5;u.facing=p.vx>=0?1:-1;if(p.mode==='warriorFlank'&&!p.flankDone&&(p.xyz?.vz??1)<=0)flank(e,p,u);}
 if(p.scissor&&p.age>=p.scissor.seconds){e.fx('spark',p.x,p.y,p.color,30);e.remove(p);return true;}
 if(wall){if(rush)land(e,p,wall);else {e.fx('spark',p.x,p.y,'#b5c6c3',18);e.remove(p);}return true;}
 p.trail.push(e.flightPoint(p));if(p.trail.length>(rush?26:18))p.trail.shift();
 if(!p.planar&&(p.age>10||p.y>e.b.height+80||p.x< -150||p.x>e.b.width+150||p.y< -1700)){if(rush){u.airborne=false;e.recover(u);}e.remove(p);}
 return true;
}
/** 폐기된 기예가 몸에 남긴 저장 필드를 지운다. */
const RETIRED=['meleeFollow','meleeFollowOrigin','bladeScreen','bladeStored','harmony','swordChain','salheun','salheunFlash','salheunFirst','jucheon','nextSummonDiscount','auraHits','mageWardShot','wardenRecoveryRound'];
export function retireSkillState(u:Unit){for(const key of RETIRED)delete (u as any)[key];}
export function warriorPrediction(e:Engine,u:Unit,s:Skill,angle:number,power:number):Prediction|null{
 if(!s.martial)return null;
 if(meleeSkill(s)||s.mode==='bladeScreen')return{points:[],...at(u),closest:0};
 // Actual continuation on isolated state keeps rush, walls and single orbit centre exact.
 const b=structuredClone(e.b),Sim=e.constructor as new(b:Battle)=>Engine,sim=new Sim(b),actor=sim.unit(u.id)!;
 Object.assign(b,{active:u.id,phase:'aim',side:0,projectiles:[],volley:undefined});Object.assign(actor,{loadout:[s.id],focus:10000,maxFocus:10000,cooldowns:{},acted:false,airborne:false});sim.grounded=()=>true;sim.canAct=()=>true;sim.fire(s.id,angle,power);
 const p=b.projectiles[0],points:Vec[]=[];if(!p)return{points,...at(u),closest:99999};
 for(let i=0;i<1440&&b.projectiles.includes(p);i++){sim.stepProjectile(p,STEP);if(i%3===0||!b.projectiles.includes(p))points.push({x:p.x,y:p.y});}
 return{points,x:p.x,y:p.y,closest:99999};
}
