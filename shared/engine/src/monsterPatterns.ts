import {movementCapacity} from './combatStance';
import type {Battle,Projectile,Unit,Vec} from './types';
import type {Engine} from './engine';
import {SKILLS} from './data';
import {MONSTER_KINDS,staggerKind,type HitZoneResult,type PatternMoves} from './monsterKinds';
import {segmentTerrain} from './math';
import {beastContact,beastKind,beastLaneClear,beastReach,beastTravelCap} from './beastMelee';

const rules={
 geuseundae:['몸을 부풀린다',460,158,'area',.90],
 dokkaebibul:['불씨가 모인다',650,138,'merge',.82],
 eoduksini:['그림자 강타',480,122,'area',.82],
 sonmalmyeong:['옮는 매듭',580,105,'knot',.62],
 gaekgwi:['어깨로 달려든다',430,94,'lane',.68],
 dueoksini:['팔 내려찍기',385,149,'area',1.02],
 yagwanggwi:['물건에 손을 뻗는다',425,94,'theft',.55],
 mulgwishin:['물가로 당긴다',550,102,'lane',.63],
 geuseunsae:['기예 봉인',665,105,'seal',.60],
 muyeo:['다음 표적 지목',800,106,'omen',.64],
 boar:['직선 돌진',310,84,'lane',.87],
 stag:['뿔 횡쓸기',400,119,'lane',1.3],
 sniper:['조준 저격',1200,75,'lane',.92],
 shield:['방패 밀어치기',290,88,'lane',.85],
 mourner:['상여추 낙하',815,120,'area',.90],
 lantern:['혼무',760,108,'mist',.76],
 minecart:['곧은 돌진',1080,72,'lane',1],
 waterwheel:['무겁게 구른다',760,94,'lane',1],
 resonance:['밀어내는 울림',370,330,'area',.90],
 keeper:['검은 줄을 당긴다',980,112,'lane',.72],
 sealGuard:['방패로 밀고 들어온다',430,100,'lane',.92],
 sealArcher:['높이 쏘아 올린다',1020,118,'area',.92],
 ledgerGhost:['방금 쓴 기예를 받아 적는다',640,105,'seal',.60],
 drowned:['젖은 줄을 던진다',520,100,'lane',.66],
 taerok:['언월도를 긋는다',470,128,'lane',.95],
 mudCrab:['집게로 밀어붙인다',340,104,'lane',.90],
 seaLamp:['빛 아래로 끌어모은다',720,150,'area',.62],
 lampKeeper:['심지를 감아 끌어온다',980,96,'lane',.88],
 netGhost:['그물을 던진다',900,120,'lane',.82],
 naruWarden:['나루장승 진흙 횡쓸기',430,123,'lane',.80],
 bridgeWarden:['교각귀 잔해 낙하',1000,170,'area',.95],
 vanguard:['방패 전위 돌진',460,108,'lane',.96],
 marksman:['사격대 곡사',980,116,'area',.95],
 device:['장치 범위 회전',630,141,'area',.91],
 pursuer:['통로 돌진',490,111,'lane',.93],
 bierRepair:['시종의 수리 연결',785,110,'repair',.75],
 bier:['꼭두상여 낙하',1010,164,'area',.93],
 volley:['집중 낙하',820,112,'area',.82],
 sodanOmen:['점괘 · 고정 지점',910,136,'area',.85]
} as const;
export type MonsterPatternKind=keyof typeof rules;
export type MonsterPhase='windup'|'release'|'recover'|'grow'|'shrink'|'merge'|'attach'|'spread'|'steal'|'lure'|'seal'|'link';
export type MonsterVariant='giant'|'burning'|'cursed'|'hungry'|'captain';
type Shape='area'|'lane'|'merge'|'knot'|'theft'|'seal'|'omen'|'mist'|'repair';
export interface MonsterWindup {
 expanded?:boolean; move?:Technique; serial:number; kind:MonsterPatternKind; target:string; label:string; shape:Shape;
 origin:Vec; impact:Vec; radius:number; direction:number; damage:number; offered:string[];
 answered:string[]; seen:boolean; teamEnd:number; attack?:string; sealed?:string; linked?:string;
 /** Cords hung before the keeper while he gathers them: a flat screen in metres that stops what is thrown. */
 screen?:CordScreen;
}
export interface CordScreen {x:number;y:number;z:number;nx:number;ny:number;half:number;height:number;cut:number}
interface MergePart extends Vec {id:string;maxHp:number;hp:number;bound:number;}
export interface MonsterState {
 last?:Technique; recovery?:boolean; cooldown?:number; cooldownRound?:number; repaired?:number; repairsReceived?:number; aided?:number; fed?:number; nextCast?:number; lastGrowthShot?:string; growthRound?:number;
 exposedUntil?:number; attachedTo?:string; attachedOrigin?:Vec;
 merge?:MergePart[]; mergedInto?:string; lifted?:{key:string;sieve:Vec;expiry:number};
 omen?:{source:string;target:string;expiry:number;point:Vec;radius:number};
 /** Round a stagger zone last broke this body's step. */
 staggered?:number;
 /** A rolling mass in motion: what it still carries, and whom it has already struck. */
 charge?:{skill:string;kind:MonsterPatternKind;damage:number;shot:number;hit:string[]};
}
export interface MonsterCondition {
 kind:'attachment'|'knot'|'seal'|'weak'; source:string; serial:number; expiry:number;
 skill?:string; factor?:number; withheld?:number; previous?:string;
 /** knot: the binding skill and its fixed tick, set at the hit (MONSTER-CORE M2). */
 attack?:string; tick?:number;
}
/** Whoever leads a fight keeps its head: a slip or a blow never costs it the whole turn. */
export const leads=(u:Unit)=>!!(u.boss||(u as any).honroAct2Boss||(u as any).honroMidboss||u.elite||u.monsterKind&&(MONSTER_KINDS[u.monsterKind]?.leader||MONSTER_KINDS[u.monsterKind]?.chief));
const live=(u?:Unit):u is Unit=>!!u&&!u.dead&&u.hp>0&&!u.eaterCapturedBy;
const enemy=(u?:Unit):u is Unit=>live(u)&&u.side===1&&!u.enthrall;
const hero=(u?:Unit):u is Unit=>live(u)&&u.side===0&&!u.summoned&&!u.enthrall;
const fresh=(b:Battle)=>b.honroMonsterReworkRevision===1;
const state=(u:Unit):MonsterState=>u.honroMonsterState??={};
const center=(u:Unit,e?:Engine):Vec=>({x:u.x,y:u.y-u.h*.44,xyz:e?.worldEffectPoint(u),footZ:e?.effectFoot(u)});
const distance=(p:Vec,q:Vec)=>Math.hypot(p.x-q.x,p.y-q.y);
const validKind=(k?:string):k is MonsterPatternKind=>!!k&&Object.hasOwn(rules,k);
const clear=(e:Engine,a:Vec,b:Vec)=>a.xyz&&b.xyz?e.worldEffectLine(a.xyz,b.xyz):
 !e.collisionTerrain(a,b,0).some(t=>!t.broken&&!!segmentTerrain(a,b,t,0));
function trajectoryClear(e:Engine,a:Vec,b:Vec,lob:boolean){
 if(a.xyz&&b.xyz)return e.worldEffectLine(a.xyz,b.xyz,lob);
 if(clear(e,a,b))return true;
 if(!lob)return false;
 const rise=Math.min(170,Math.abs(b.x-a.x)*.22);
 const top=Math.min(a.y,b.y)-rise,c={x:(a.x+b.x)*.5,y:top};
 return clear(e,a,c)&&clear(e,c,b);
}
/** Bodies whose attack is their own mass. */
const rolls=(k:string)=>k==='minecart'||k==='waterwheel';
type Waterfront=Battle&{honroAct4Design?:{waterPolicies?:{kind:string;x1:number;x2:number;surface:number}[]};
 honroAct4PreviewState?:{tide?:{surface?:number}}};
function signal(e:Engine,u:Unit,phase:MonsterPhase,targetId?:string,point=center(u),executed?:boolean){
 const kind=u.honroMonsterPattern;
 if(!kind)return;
 const marker=phase==='windup'?'prepare':phase==='release'?executed?'contact':'release':phase==='recover'?'recovery':undefined;
 const tell=u.honroMonsterWindup?.move??u.honroMonsterState?.last??kind;
 if(phase==='windup')e.actorSound(u,'prepare',tell);
 if(phase==='release'||phase==='link'||phase==='merge'||executed)e.actorSound(u,'attack',tell);
 if(marker)e.actionMarker(u,{phase:marker,pattern:kind,shot:e.b.shot});
 e.emit('monsterPattern',{id:u.id,kind,phase,targetId,x:point.x,y:point.y,executed});
}
function say(e:Engine,u:Unit,label:string,phase:MonsterPhase,targetId?:string,point?:Vec,executed?:boolean){
 u.intent=label;
 e.message(u.name+' · '+label);
 signal(e,u,phase,targetId,point,executed);
}
function laneDistance(e:Engine,p:Vec,a:Vec,b:Vec){
 if(p.xyz&&a.xyz&&b.xyz&&e.effectScale()){
  const x=b.xyz.x-a.xyz.x,y=b.xyz.y-a.xyz.y,z=b.xyz.z-a.xyz.z;
  const dx=p.xyz.x-a.xyz.x,dy=p.xyz.y-a.xyz.y,dz=p.xyz.z-a.xyz.z;
  const t=Math.max(0,Math.min(1,(dx*x+dy*y+dz*z)/(x*x+y*y+z*z||1)));
  return Math.hypot(dx-x*t,dy-y*t,dz-z*t)*e.effectScale();
 }
 const dx=b.x-a.x,dy=b.y-a.y,length=dx*dx+dy*dy;
 const t=length?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/length)):0;
 return Math.hypot(a.x+t*dx-p.x,a.y+t*dy-p.y);
}
function push(e:Engine,u:Unit,source:Unit,kind:string,inward=false,contact?:ReturnType<Engine['hurt']>,warning?:MonsterWindup){
 if(u.honroMonsterPushAt===e.b.teamEnds[1]||u.enemySoftBind||u.honroMonsterCondition?.kind==='attachment')return;
 const from=warning?.origin.xyz,to=warning?.impact.xyz;
 const axis=from&&to?{x:to.x-from.x,y:to.y-from.y,z:to.z-from.z}:undefined;
 const moved=e.worldPatternImpulse(u,source,kind,inward,contact,axis);
 if(moved)u.honroMonsterPushAt=e.b.teamEnds[1];
}
function waveRange(e:Engine,u:Unit,kind:MonsterPatternKind){
 const [ ,range,radius ]=rules[kind],growth=kind==='eoduksini'?u.honroMonsterGrowth||1:1;
 return {range,radius:radius*(1+(growth-1)*.1)*(u.honroMonsterVariant==='giant'?1.12:1)};
}
/** MONSTER-CORE M2: the canon kind names the real skill each move releases (move, then shape, then lane/area).
 * It is fixed at the windup, so the warning, the blow, its damage, existence vector, A/B/C and any condition it
 * leaves share one skill. Support moves (merge, omen, repair) release no skill and deal no damage. */
function patternSkill(u:Unit,shape:Shape,move?:Technique){
 if(shape==='merge'||shape==='omen'||shape==='repair')return;
 const m=u.monsterKind?MONSTER_KINDS[u.monsterKind]?.moves:undefined;
 const id=m&&(m[move as keyof PatternMoves]||m[shape as keyof PatternMoves]||m[shape==='lane'?'lane':'area']);
 if(!id||!u.loadout.includes(id)||!SKILLS[id])throw Error(`MONSTER-CORE: ${u.id} (${u.monsterKind}) has no skill for ${move??shape}`);
 return id;
}
/** Provenance of a pattern blow. The pattern applies its own HPX impulse, never the skill profile's. */
const KNOT_TICK=.35;
const patternBlow=(attack:string|undefined,kind:string)=>[attack,{attackSide:1,skill:attack,monsterPattern:kind}] as const;
function patternDamage(e:Engine,u:Unit,k:MonsterPatternKind,skill:string){
 return Math.max(1,e.effective(SKILLS[skill],u).damage*rules[k][4]*(1+((k==='eoduksini'?u.honroMonsterGrowth||1:1)-1)*.15));
}
export function monsterPatternResponse(e:Engine){
 if(!fresh(e.b)||!e.canAct())return;
 const current=e.active;
 if(!hero(current)||current.stunnedRound===e.b.round||current.meleeFollow==='ready')return;
 for(const owner of e.b.units){
  const w=owner.honroMonsterWindup;
  if(!w?.seen||!enemy(owner))continue;
  if(!w.offered.includes(current.id))w.offered.push(current.id);
 }
}
export function observeMonsterPattern(e:Engine,id:string,serial:number){
 const w=e.unit(id)?.honroMonsterWindup;
 if(w?.serial!==serial)return false;
 w.seen=true;monsterPatternResponse(e);return true;
}
function recover(e:Engine,u:Unit,w:MonsterWindup,label='헛친 뒤 빈틈',executed?:boolean){
 const s=state(u);
 s.exposedUntil=e.b.teamEnds[0]+1;s.cooldown=1;s.cooldownRound=e.b.round;
 say(e,u,label,'recover',w.target,w.impact,executed);
}
function linkedWithin(e:Engine,a:Unit,b:Unit,range:number){
 const from=center(a,e),to=center(b,e);
 return e.effectDistance(from,to)<=range&&clear(e,from,to);
}
function offerOmen(e:Engine,u:Unit,target:Unit){
 const linked=e.b.units.find(v=>v!==u&&enemy(v)&&!v.fixed&&!v.honroObjectiveTarget&&!v.honroMonsterState?.omen&&linkedWithin(e,u,v,625));
 if(linked&&hero(target))return linked.id;
}
function isWaterfront(e:Engine,u:Unit){
 const coast=e.b as Waterfront,stageWater=coast.honroAct4Design?.waterPolicies||[];
 return stageWater.some(z=>z.kind==='recover'&&u.x>=z.x1-210&&u.x<=z.x2+210&&
  Math.abs(u.y-(coast.honroAct4PreviewState?.tide?.surface??z.surface))<=700)||
  e.b.waters.some(w=>w.kind==='water'&&u.x>=w.x-210&&u.x<=w.x+w.w+210&&Math.abs(u.y-w.y)<=700);
}
function repairAlly(e:Engine,u:Unit){
 const map=e.b as Battle&{honroState?:{stage8Bier?:{completedOnce?:number;status?:string}}};
 if(!map.honroState?.stage8Bier?.completedOnce||(state(u).repaired||0)>=2)return;
 const candidates=e.b.units.filter(v=>v!==u&&enemy(v)&&!v.honroObjectiveTarget&&(v.boss||v.honroType==='bier')&&(v.honroMonsterState?.repairsReceived??0)<2&&v.hp<v.maxHp);
 return candidates.find(v=>linkedWithin(e,u,v,925))?.id;
}
function formMerge(e:Engine,u:Unit){
 const s=state(u);
 const rest=e.b.units.filter(v=>v!==u&&enemy(v)&&v.honroMonsterPattern==='dokkaebibul'&&v.honroMonsterGroup===u.honroMonsterGroup&&!v.honroMonsterWindup&&
  !v.honroMonsterState?.mergedInto&&!v.honroMonsterState?.merge&&linkedWithin(e,u,v,465)).slice(0,2);
 if(!rest.length)return false;
 const all=[u,...rest];
 e.mergeWorldBodies(u,all);
 s.merge=all.map(v=>({id:v.id,hp:v.hp,maxHp:v.maxHp,bound:v.bound,x:v.x,y:v.y}));
 u.hp=all.reduce((hp,v)=>hp+v.hp,0);
 u.maxHp=all.reduce((hp,v)=>hp+v.maxHp,0);
 u.bound=Math.max(...all.map(v=>v.bound));
 for(const v of rest){
  state(v).mergedInto=u.id;v.x=u.x;v.y=u.y;v.vx=v.vy=0;
  delete v.aiMove;delete v.moveTarget;
 }
 return true;
}
function undoMerge(e:Engine,u:Unit,source=''){
 const s=u.honroMonsterState,parts=s?.merge;if(!parts||!s)return;
 delete s.merge;
 const hp=Math.max(0,u.hp),total=parts.reduce((n,p)=>n+p.hp,0);
 // Use the original contribution of each living flame so merging never heals a wounded part.
 for(const p of parts){
  const v=e.unit(p.id);if(!v)continue;
  delete state(v).mergedInto;v.maxHp=p.maxHp;v.bound=Math.min(v.bound,p.bound);
  if(v!==u&&!true){v.x=p.x;v.y=p.y;}
  if(hp>0)v.hp=hp*p.hp/total;
  else if(v!==u&&!v.dead)e.hurt(v,v.hp+v.shield+10,source,false,undefined,undefined,'environment');
 }
 e.splitWorldBodies(u,parts.flatMap(({id})=>{const part=e.unit(id);return part?[part]:[];}));
 if(!hp)u.hp=0;
}
export function monsterRedirect(e:Engine,u:Unit,owner:string){
 if(!fresh(e.b)||!u.honroMonsterState?.mergedInto)return u;
 const lead=e.unit(u.honroMonsterState.mergedInto);
 return lead&&lead.id!==owner&&enemy(lead)&&lead.honroMonsterState?.merge?lead:u;
}
function condition(e:Engine,u:Unit,source:Unit,w:MonsterWindup,next:MonsterCondition['kind'],skill?:string){
 if(u.honroMonsterCondition||u.enemySoftBind||u.enemyControlGrace||u.honroMonsterPushAt===e.b.teamEnds[1])return false;
 u.honroMonsterCondition={kind:next,source:source.id,serial:w.serial,expiry:e.b.teamEnds[0]+1,skill};
 if(next==='attachment'){
  const s=state(source);
  s.attachedTo=u.id;s.attachedOrigin={x:source.x,y:source.y};
  u.honroMonsterCondition.factor=.68;
 }
 if(next==='knot')Object.assign(u.honroMonsterCondition,{previous:u.id,attack:w.attack,tick:w.damage*KNOT_TICK});
 return true;
}
export function clearMonsterCondition(e:Engine,u:Unit){
 const a=u.honroMonsterCondition;
 if(!a)return;
 if(a.withheld&&!u.acted)u.moveLeft=Math.min(movementCapacity(u)*(u.bound>0?.45:1),u.moveLeft+a.withheld);
 if(a.kind==='attachment'){
  const o=e.unit(a.source),s=o?.honroMonsterState;
  if(o&&s?.attachedTo===u.id){
   if(s.attachedOrigin)Object.assign(o,s.attachedOrigin);
   delete s.attachedOrigin;delete s.attachedTo;
  }
 }
 delete u.honroMonsterCondition;
}
export function monsterMovementBudget(e:Engine,u:Unit){
 const a=u.honroMonsterCondition;
 if(!fresh(e.b)||!a?.factor||u.acted)return;
 const cap=Math.min(u.moveLeft,u.maxMove*a.factor);
 a.withheld=u.moveLeft-cap;u.moveLeft=cap;
}
export function monsterSkillBlocked(b:Battle,u:Unit,s:SkillLike|undefined){
 return !!s&&fresh(b)&&u.honroMonsterCondition?.kind==='seal'&&u.honroMonsterCondition.skill===s.id;
}
type SkillLike={id:string};
export function recordMonsterSkill(e:Engine,u:Unit,id:string){
 if(fresh(e.b)&&hero(u))u.honroLastCombatSkill=id;
 else if(fresh(e.b)&&enemy(u)&&u.honroMonsterState?.omen)delete u.honroMonsterState.omen;
}
export function monsterPriorityTarget(e:Engine,u:Unit){
 if(!fresh(e.b))return;
 const mark=u.honroMonsterState?.omen;
 if(!mark){
  if(u.honroMonsterVariant!=='hungry')return;
  return e.heroesAlive().filter(t=>t.hp<t.maxHp*.60&&linkedWithin(e,u,t,820))
   .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
 }
 const t=e.unit(mark.target);
 if(!hero(t)||!enemy(e.unit(mark.source))||mark.expiry<e.b.teamEnds[0]||e.effectDistance(center(t,e),mark.point)>mark.radius||
  !clear(e,center(u,e),center(t,e))){delete state(u).omen;return;}
 return t;
}
export function monsterActionCompleted(e:Engine,u?:Unit){
 // Eligibility can be queried again after movement. Only a completed
 // subsequent action spends the cooldown, never the release itself.
 const s=u?.honroMonsterState;
 if(fresh(e.b)&&enemy(u)&&!u.acted&&s?.cooldown&&s.cooldownRound!==e.b.round)s.cooldown--;
 if(!fresh(e.b)||!hero(u)||u.acted||e.b.side!==0||u.stunnedRound===e.b.round||u.meleeFollow==='ready')return;
 for(const owner of e.b.units){
  const w=owner.honroMonsterWindup;
  if(w?.seen&&w.offered.includes(u.id)&&!w.answered.includes(u.id))w.answered.push(u.id);
 }
 const a=u.honroMonsterCondition;
 if(a?.kind==='attachment'||a?.kind==='seal'||a?.kind==='weak')clearMonsterCondition(e,u);
}
function refund(e:Engine,u:Unit){
 const s=u.honroMonsterState,v=s?.lifted;
 if(!v||!s)return;
 delete s.lifted;
 e.b.items[v.key]=(e.b.items[v.key]||0)+1;
}
function steal(e:Engine,u:Unit,target:Unit,w:MonsterWindup){
 const key=['focus','heal','ward'].find(k=>e.b.items[k]>0);
 if(!key||state(u).lifted)return;
 const x=u.x-w.direction*155,top=e.surface(x,u.y-105,u.y+105),p={x:top?x:u.x,y:top?.y??u.y};
 e.b.items[key]--;
 state(u).lifted={key,sieve:p,expiry:e.b.teamEnds[1]+2};
 e.worldPatternStride(u,-w.direction,140);
 say(e,u,'소모품을 낚아챘다 · 쓰러뜨리거나 체로 유인하면 반환','steal',target.id,p);
}
/** A supporter's power: the real effective damage of its own voice/strike skill (canon move wail, else lane). */
function supportPower(e:Engine,u:Unit){
 const m=u.monsterKind?MONSTER_KINDS[u.monsterKind]?.moves:undefined,id=m&&(m.wail??m.lane);
 return id&&u.loadout.includes(id)?e.effective(SKILLS[id],u).damage:0;
}
function support(e:Engine,u:Unit,t:Unit){
 const same=u.honroMonsterVariant==='captain'&&u.honroType;
 if((e.b as any).tvCteCampaign){
  const howl=u.elite&&u.honroVariant==='hound';
  if(!howl&&!same&&u.honroMonsterPattern!=='mourner')return false;
  const s=state(u);
  if((s.aided??0)>=2||s.fed!==undefined&&e.b.round-s.fed<3)return false;
  let best:Unit|undefined,value=0;
  for(const v of e.b.units){
   if(v===u||!enemy(v)||v.honroObjectiveTarget||v.honroMonsterState?.mergedInto||v.shield>0)continue;
   if(howl&&(!u.honroCluster||v.honroCluster!==u.honroCluster||v.honroVariant!=='hound')||same&&!howl&&v.honroType!==same)continue;
   const need=1-v.hp/v.maxHp+(v.honroMonsterWindup||v.enemyEffectCast? .12:0);
   // MONSTER-CORE M2: support only where it changes the fight (a wounded or committed ally).
   if(need<(howl?.1:.22)||need+1<=value||!linkedWithin(e,u,v,howl?360:510))continue;
   best=v;value=need+1;
  }
  if(!best)return false;
  // The amount is the supporter's own skill power (kind, level, rank), never a share of the ally's maxHp.
  const power=supportPower(e,u);
  best.shield=Math.max(best.shield,Math.round(power*.6));best.shieldUntil=e.b.teamEnds[0]+1;
  if(!howl&&!same)best.hp=Math.min(best.maxHp,best.hp+Math.round(power));
  s.fed=e.b.round;s.aided=(s.aided??0)+1;
  e.fx('ring',best.x,best.y-best.h*.4,'#b6d9d1',80);
  say(e,u,howl?'낮은 울음':same?'무리 방호':'곡소리 · 위무','link',best.id,center(best,e));
  e.finishAction(false,u);return true;
 }
 if(!same&&u.honroMonsterPattern!=='mourner'||e.b.round%3!==1)return false;
 const s=state(u);
 if(s.fed===e.b.round)return false;
 const ally=e.b.units.find(v=>v!==u&&enemy(v)&&!v.acted&&(!same||v.honroType===same)&&linkedWithin(e,u,v,510));
 if(!ally)return false;
 if(same){
  ally.shield=Math.max(ally.shield,Math.round(supportPower(e,u)*.6));
  ally.shieldUntil=e.b.teamEnds[0]+1;
 }else{
  const i=e.b.queue.indexOf(ally.id),at=e.b.queue.indexOf(u.id);
  if(i<=at||at<0)return false;
  e.b.queue.splice(i,1);e.b.queue.splice(at+1,0,ally.id);
  if(e.groupAction(ally)?.state==='ready'&&e.b.enemyTurn)e.b.enemyTurn.priority=ally.id;
 }
 s.fed=e.b.round;
 say(e,u,same?'같은 무리에게 방호':'곡소리 · 동료의 차례를 앞당긴다','link',ally.id,center(t));
 e.finishAction(false,u);return true;
}
export function readyMonsterWarning(b:Battle,u:Unit){
 const w=u.honroMonsterWindup;
 return fresh(b)&&enemy(u)&&!!w&&w.seen&&w.answered.includes(w.target)&&b.teamEnds[0]>w.teamEnd;
}
function variantPattern(u:Unit):MonsterPatternKind|undefined{
 if(u.honroMonsterPattern)return u.honroMonsterPattern;
 if(u.honroMonsterVariant==='giant')return 'pursuer';
 if(u.honroMonsterVariant==='burning'||u.honroMonsterVariant==='cursed')return 'lantern';
}
// Full 3D always shows a windup through the caster's pose and the status
// chips; the retired 2D canvas marked it seen only once its label was drawn.
// 2026-12-16: without this, every Full 3D pattern was withdrawn unreleased.
const telegraphShown=(e:Engine)=>!!(e.b as any).honroTopview;
type Technique='order'|'tremor'|'sweep'|'fall'|'push'|'wail'|'curse'|'volley'|'strike'|'repair'|'merge';
type ActOneBattle=Battle&{tvCteCampaign?:string;honroState?:{sodanCoop?:boolean;
 stage8Bier?:{completedOnce?:number;status?:string;originActualPose?:Vec}}};
function technique(e:Engine,u:Unit,k:MonsterPatternKind,t:Unit,origin:Vec,aim:Vec,base:Shape,baseTitle:string,size:number){
 const b=e.b as ActOneBattle,s=state(u),scale=e.effectScale();
 const gap=e.effectDistance(origin,aim),height=e.effectHeight(origin,aim);
 const level=origin.footZ!==undefined&&aim.footZ!==undefined?Math.abs(origin.footZ-aim.footZ)*scale:height;
 const near=Math.hypot(aim.x-origin.x,aim.y-origin.y);
 let shape=base,label=baseTitle,radius=size,impact=aim,linked:string|undefined,move:Technique|undefined;
 const native=b.tvCteCampaign&&scale;
 if(k==='taerok'){
  // He commands before he fights: while a bow still answers him the marked ground is his archers' to hit,
  // and with none left he has only his own blade and the reach of his step.
  const bow=b.units.some(v=>v!==u&&enemy(v)&&v.honroMonsterPattern==='sealArcher'&&e.effectDistance(center(v,e),aim)<1300);
  if(bow&&(near>3.4*scale||s.last!=='order')){shape='area';label='저 자리를 쏘아라';radius=150;move='order';}
  else{if(near>4.3*scale)return;move='sweep';}
 }else if(k==='lampKeeper'){
  // The deck has an open well in the middle: what he draws in, he then sweeps outward from where he stands.
  if(near<=3.1*scale&&e.spatialDefendLink(u,t)){shape='area';label='국자로 쓸어 낸다';radius=3.3*scale;impact=origin;move='tremor';}
  else if(level>150)return;
 }else if(k==='netGhost'){
  // Out of reach it casts and hauls in; whoever has been hauled in meets the stem coming down.
  if(near<=3.6*scale&&e.spatialDefendLink(u,t)){shape='area';label='뱃머리를 내리찍는다';radius=3.7*scale;impact=origin;move='tremor';}
  else if(level>150)return;
 }else if(native&&k==='bridgeWarden'){
  if(near<=2.5*scale&&e.spatialDefendLink(u,t)){
   shape='area';label='다리 울림';radius=2.5*scale;impact=origin;move='tremor';
  }else if(level<=80&&near<5.6*scale&&clear(e,origin,aim)){
   shape='lane';label='교각 횡쓸기';radius=102;move='sweep';
  }else move='fall';
 }else if(native&&k==='naruWarden'){
  if(level>80||near<2.1*scale){
   shape='area';label='진흙 밀기';move='push';
  }else move='sweep';
 }else if(k==='naruWarden'||k==='bridgeWarden'){
  if(height>110?k==='naruWarden':(s.nextCast||0)%2===1){
   shape=k==='naruWarden'?'area':'lane';label=k==='naruWarden'?'진흙 밀기':'교각 횡쓸기';
  }
 }else if(k==='bier'){
  const route=b.honroState?.stage8Bier;
  if(!route?.completedOnce||route.status!=='settled')return;
  const start=route.originActualPose;
  const ahead=!start||(origin.x-start.x)*(aim.x-origin.x)+(origin.y-start.y)*(aim.y-origin.y)>0;
  if(ahead&&near<6*scale&&level<=115){
   shape='lane';label='행렬의 곡성';move='wail';radius=115;
  }else move='fall';
 }else if(k==='sodanOmen'){
  if(b.honroState?.sodanCoop)return;
  if(!native)linked=offerOmen(e,u,t);
  else if(s.last!=='curse'&&!t.honroMonsterCondition&&!t.enemySoftBind){
   const ghost=b.units.find(v=>v!==u&&enemy(v)&&v.honroType==='ghost'&&linkedWithin(e,u,v,625));
   if(ghost){linked=ghost.id;shape='omen';label='원혼 연결 저주';move='curse';}
  }
  if(!native&&!linked)return;
 }else if(shape==='repair'){
  linked=repairAlly(e,u);
  if(linked){impact=center(e.unit(linked)!,e);move='repair';}
  else if(native){shape='area';label='시종의 등불 낙하';move='fall';}
  else return;
 }else if(shape==='omen'){
  linked=offerOmen(e,u,t);
  if(!linked)return;
 }else if(shape==='merge'&&s.merge){
  // MONSTER-CORE M3-A1: the merged flame releases a real attack with its canon skill, then splits.
  shape='area';label='한데 붙은 불길';
 }else if(native&&shape==='merge'&&!s.merge){
  const peer=b.units.find(v=>v!==u&&enemy(v)&&v.honroMonsterPattern===k&&v.honroMonsterGroup===u.honroMonsterGroup&&
   !v.honroMonsterWindup&&!v.honroMonsterState?.mergedInto&&!v.honroMonsterState?.merge&&linkedWithin(e,u,v,465));
  if(!peer)return;
  linked=peer.id;move='merge';impact=center(peer,e);
 }else if(rolls(k)){
  // It needs a run and an open way; where the lane ends is where its own friction (or a wall) stops it.
  if(near<1.6*scale||!e.grounded(u))return;
  const end=e.worldChargeEnd?.(u,origin,aim);
  if(!end)return;
  impact=end;
 }else if(k==='resonance'){
  impact=origin;
 }else if(native&&k==='boar'&&!u.elite){
  if(near<1.25*scale||!e.spatialDefendLink(u,t))return;
 }else if(native&&k==='stag'&&!u.elite){
  if(!b.units.some(v=>v!==t&&hero(v)&&e.effectDistance(center(v,e),aim)<size*2))return;
 }else if(native&&u.elite&&['volley','boar','mourner','lantern','stag'].includes(k)){
  const lane=level<=96&&(k==='boar'?near>1.85*scale:near<4.5*scale)&&clear(e,origin,aim);
  if(k==='boar'&&!e.spatialDefendLink(u,t))return;
  if(lane){
   shape='lane';move='strike';radius=Math.min(size,95);
   label=k==='boar'?baseTitle:k==='mourner'?'상여채 휘두르기':k==='lantern'?'불길 긋기':
     u.honroType==='crow'?'날개 바람':u.honroVariant==='hound'?'무리 덮치기':'직선 강타';
  }else{
   shape=k==='lantern'?'mist':'area';move='volley';
   label=k==='boar'?'앞발 내리찍기':k==='volley'?'집중 낙하':baseTitle;
  }
 }
 if(k==='bierRepair'&&shape!=='repair'&&gap>rules[k][1])return;
 if(shape==='lane'&&k!=='sniper'&&(native?level>115:height>110))return;
 return {shape,label,radius,impact,linked,move};
}
function lofted(kind:MonsterPatternKind,shape:Shape){
 return kind==='sniper'||shape!=='lane'&&['marksman','sealArcher','taerok','mourner','bridgeWarden','bier','volley'].includes(kind);
}
function beastInReach(e:Engine,u:Unit,t:Unit){
 if(!beastKind(u)||!e.grounded(u))return false;
 if(beastContact(e,u,t))return true;
 const gap=e.spatialBeastGap(u,t);
 return gap!==undefined&&gap<=beastReach(u)+Math.min(u.moveLeft,beastTravelCap(u))&&beastLaneClear(e,u,t);
}
/** Whom the announced blow would find if it fell now. */
function struckBy(e:Engine,u:Unit,w:MonsterWindup,v:Unit){
 if(!hero(v)||!w.answered.includes(v.id)||v.stunnedRound===e.b.round)return;
 if(w.move==='tremor'&&!e.spatialDefendLink(u,v))return;
 const p=center(v,e),d=w.move==='tremor'?Math.hypot(p.x-w.origin.x,p.y-w.origin.y,(p.footZ!-w.origin.footZ!)*e.effectScale()):w.shape==='lane'?laneDistance(e,p,w.origin,w.impact):e.effectDistance(p,w.impact);
 if(d>w.radius+(w.move==='tremor'?0:v.r)||!clear(e,w.shape==='lane'?w.origin:w.impact,p))return;
 return d;
}
export function prepareMonsterPattern(e:Engine,u:Unit,t:Unit){
 const k=variantPattern(u);if(!fresh(e.b)||!enemy(u)||!hero(t))return false;
 if(u.stunnedRound===e.b.round||(u.stun||0)>0)return false;
 if(support(e,u,t))return true;
 if(!validKind(k))return false;
 const s=state(u);
 if(s.cooldown)return false;
 // An announced blow is for whoever stands out of reach. Within reach it strikes now.
 if(u.elite&&beastInReach(e,u,t))return false;
 if(k==='yagwanggwi'&&s.lifted||k==='gaekgwi'&&s.attachedTo||k==='mulgwishin'&&!isWaterfront(e,u))return false;
 const [baseLabel,,,baseShape]=rules[k],origin=center(u,e),aim=center(t,e),wave=waveRange(e,u,k);
 if(k!=='bierRepair'&&(e.effectDistance(origin,aim)>(k==='taerok'?1100:wave.range)||e.effectHeight(origin,aim)>440))return false;
 let warnings=0;
 for(const v of e.b.units){
  const pending=v.honroMonsterWindup??v.enemyEffectCast;
  if(pending&&enemy(v)&&(pending.target===t.id||++warnings>=2))return false;
 }
 const baseTitle=u.honroMonsterPattern?baseLabel:u.honroMonsterVariant==='giant'?'큰 내려찍기':u.honroMonsterVariant==='burning'?'불씨 낙하':'약화하는 혼불';
 const choice=technique(e,u,k,t,origin,aim,baseShape,baseTitle,wave.radius);
 if(!choice)return false;
 const {shape,label,radius,impact,linked,move}=choice;
 const dir=t.x>=u.x?1:-1;
 if(!rolls(k)&&impact!==origin&&!trajectoryClear(e,origin,impact,lofted(k,shape)))return false;
 if(k==='naruWarden'||k==='bridgeWarden')s.nextCast=(s.nextCast||0)+1;
 s.last=move;
 const last=t.honroLastCombatSkill;
 const alternative=shape==='seal'&&last&&SKILLS[last]&&!SKILLS[last].basic&&
  !['A01','M01','S00','S01','O01'].includes(last)&&t.loadout.includes(last)&&
  t.loadout.some(id=>id!==last&&SKILLS[id]&&!SKILLS[id].passive&&e.cooldownLeft(t,id)===0&&e.canAfford(SKILLS[id],t));
 if(shape==='seal'&&!alternative)return false;
 const attack=patternSkill(u,shape,move);
 u.honroMonsterWindup={serial:e.b.nextId++,kind:k,target:t.id,label,shape,move,origin,impact,radius,direction:dir,damage:attack?patternDamage(e,u,k,attack):0,attack,
  offered:[],answered:[],seen:telegraphShown(e),teamEnd:e.b.teamEnds[0],sealed:alternative?last:undefined,linked};
 if(k==='geuseundae'&&e.canExpandMonster?.(u))u.honroMonsterWindup.expanded=true;
 if(k==='keeper')u.honroMonsterWindup.screen=cordScreen(e,origin,impact);
 u.facing=dir;
 say(e,u,label+' · 예고','windup',t.id,impact);
 e.finishAction(false,u);return true;
}
/** The screen hangs one long step before the keeper, square to the lane he is about to draw in. */
function cordScreen(e:Engine,from:Vec,to:Vec):CordScreen|undefined{
 const a=from.xyz,b=to.xyz;if(!a||!b||from.footZ===undefined)return;
 const d=Math.hypot(b.x-a.x,b.y-a.y);if(d<3)return;
 const nx=(b.x-a.x)/d,ny=(b.y-a.y)/d;
 return {x:a.x+nx*1.7,y:a.y+ny*1.7,z:from.footZ,nx,ny,half:1.7,height:2.5,cut:0};
}
/** What a hanging screen takes before it falls. */
export const CORD_SCREEN_CUTS=2;
export function monsterTurn(e:Engine,u?:Unit){
 if(!fresh(e.b)||!enemy(u))return false;
 const s=u.honroMonsterState,w=u.honroMonsterWindup;
 if(s?.mergedInto||s?.attachedTo){e.finishAction(false,u);return true;}
 if(s?.recovery){delete s.recovery;e.finishAction(false,u);return true;}
 if(!w)return false;
 delete u.honroMonsterWindup;
 const b=e.b,t=e.unit(w.target),wasMerged=!!s?.merge;
 const now=center(u,e);
 const shifted=w.kind==='geuseundae'&&w.origin.xyz&&now.xyz&&w.origin.footZ!==undefined&&now.footZ!==undefined?
  Math.hypot((now.xyz.x-w.origin.xyz.x)*e.effectScale(),(now.xyz.y-w.origin.xyz.y)*e.effectScale(),(now.footZ-w.origin.footZ)*e.effectScale())>65:
  e.effectDistance(now,w.origin)>65;
 const coop=w.kind==='sodanOmen'&&(b as ActOneBattle).honroState?.sodanCoop;
 const ready=hero(t)&&!coop&&(!w.linked||enemy(e.unit(w.linked)))&&w.seen&&w.answered.includes(t.id)&&b.teamEnds[0]>w.teamEnd&&!shifted;
 const dazed=u.stunnedRound===b.round||(u.stun||0)>0;
 // Everyone has walked out of the marked ground, or it was put off: it lets the
 // blow go and hunts them as it would on any other turn.
 if(leads(u)&&!dazed&&w.attack&&!rolls(w.kind)&&!wasMerged&&(!ready||!b.units.some(v=>struckBy(e,u,w,v)!==undefined))){
  Object.assign(state(u),{cooldown:1,cooldownRound:b.round});
  return false;
 }
 if(!ready||dazed){
  recover(e,u,w,'정해 둔 공격을 거뒀다');e.finishAction(false,u);return true;
 }
  if(w.shape==='merge'&&!s?.merge){
  const partner=w.linked&&e.unit(w.linked);
  if((!partner||linkedWithin(e,u,partner,465))&&formMerge(e,u))say(e,u,'불씨들이 한데 뭉쳤다','merge',t.id,w.impact);
  else recover(e,u,w);
 }else if(w.shape==='omen'){
  const ally=e.unit(w.linked||'');
  if(enemy(ally)&&e.effectDistance(center(t,e),w.impact)<=w.radius&&linkedWithin(e,u,ally,625)&&clear(e,w.impact,center(t,e))&&clear(e,w.origin,w.impact)){
   state(ally).omen={source:u.id,target:t.id,expiry:b.teamEnds[0]+1,point:w.impact,radius:w.radius};
   if(w.move==='curse')condition(e,t,u,w,'weak');
   say(e,u,w.move==='curse'?'원혼 연결 저주':'예고한 적 한 기가 표적을 좇는다','link',t.id,w.impact);
  }else recover(e,u,w);
 }else if(w.shape==='repair'){
  const ally=e.unit(w.linked||'');
  if(enemy(ally)&&repairAlly(e,u)===ally.id){
   const amount=Math.min(ally.maxHp-ally.hp,Math.round(ally.maxHp*.035));
   if(amount>0){state(ally).repairsReceived=(state(ally).repairsReceived??0)+1;state(u).repaired=(state(u).repaired||0)+1;ally.hp+=amount;e.fx('ring',ally.x,ally.y-ally.h*.4,'#c1c4a3',w.radius);}
   say(e,u,'시종의 수리','link',ally.id,center(ally));
  }else recover(e,u,w);
 }else{
  let hit=false;
  const lob=lofted(w.kind,w.shape);
  u.anim=1;
  if(w.shape==='lane'&&['stag','boar','vanguard','sealGuard','taerok','pursuer','mudCrab'].includes(w.kind)){
   const dx=w.impact.x-w.origin.x,dy=w.impact.y-w.origin.y;
   e.worldPatternStride(u,{x:dx,y:dy},Math.min(w.kind==='stag'?200:105,Math.hypot(dx,dy)*(w.kind==='stag'?.5:.35)));
  }
  if(rolls(w.kind)){
   state(u).charge={skill:w.attack!,kind:w.kind,damage:w.damage,shot:b.shot,hit:[]};
   if(!e.worldCharge?.(u,w.origin,w.impact))delete state(u).charge;
  }
  const own=w.kind==='resonance'||w.kind==='keeper';
  const open=!rolls(w.kind)&&(w.kind==='resonance'||trajectoryClear(e,w.origin,w.impact,lob));
  for(const v of b.units){
   const d=open?struckBy(e,u,w,v):undefined;
   if(d===undefined)continue;
   const hp=v.hp,contact=e.hurt(v,w.damage*(.67+.33*(1-Math.min(1,d/w.radius))),u.id,false,undefined,w.origin,'normal',...patternBlow(w.attack,w.kind));
   if(v.hp>=hp||!hero(v))continue;
   hit=true;
   if(w.kind==='mulgwishin'||w.kind==='drowned'||w.kind==='seaLamp'||['netGhost','lampKeeper'].includes(w.kind)&&w.move!=='tremor')push(e,v,u,w.kind,true,contact);
   else if(w.move==='push'||w.move==='wail')push(e,v,u,w.kind,false,contact,w);
   else if(w.move==='tremor'||w.kind==='naruWarden'&&w.move!=='sweep'||['stag','dueoksini','vanguard','sealGuard','taerok','mudCrab'].includes(w.kind))push(e,v,u,w.kind,false,contact);
   if(v!==t)continue;
   if(w.kind==='gaekgwi'&&condition(e,v,u,w,'attachment'))signal(e,u,'attach',v.id);
   if(w.shape==='seal'&&w.sealed&&condition(e,v,u,w,'seal',w.sealed))signal(e,u,'seal',v.id);
   if(u.honroMonsterVariant==='cursed')condition(e,v,u,w,'weak');
   if(w.shape==='theft')steal(e,u,v,w);
   if(w.shape==='knot'&&condition(e,v,u,w,'knot'))signal(e,u,'link',v.id);
  }
  // Sound and cords take hold of everything in reach, their own side and the fallen too.
  if(own&&open)e.worldPatternSweep?.(u,w);
  if(w.shape==='lane'&&!rolls(w.kind))e.emit('fx',{name:'line',x:w.origin.x,y:w.origin.y,x2:w.impact.x,y2:w.impact.y,
    xyz:w.origin.xyz,xyz2:w.impact.xyz,color:'#e3c598',size:8});
  if(!rolls(w.kind))e.fx(w.move==='fall'?'burst':'ring',w.impact.x,w.impact.y,w.move==='wail'?'#abbcd3':'#c5ac79',w.radius);
  if(open&&u.elite&&u.honroType==='lantern'&&w.shape==='mist')e.kindleMonsterFire?.(u,w.impact);
  if(open&&u.honroMonsterVariant==='burning'){
   const anchor=w.impact.xyz&&w.impact.footZ!==undefined?{...w.impact.xyz,z:w.impact.footZ}:undefined;
   const top=anchor?w.impact:e.surface(w.impact.x,w.impact.y,w.impact.y+160);
   if(top)b.zones.push({id:b.nextId++,kind:'fire',worldAnchor:anchor,x:w.impact.x,y:top.y,radius:Math.min(69,w.radius),owner:u.id,side:1,attackSide:1,
    damage:w.damage*.18,expires:b.round+1});
  }
  if(w.shape==='mist'&&u.honroMonsterPattern==='lantern')b.honroMonsterMist={point:w.impact,radius:w.radius,until:b.teamEnds[0]+1};
  if(!hit||u.honroMonsterVariant==='giant'||['dueoksini','device','boar','vanguard','sealGuard','pursuer','geuseundae','mudCrab','lampKeeper'].includes(w.kind))recover(e,u,w,rolls(w.kind)?'달린 뒤 균형을 잃었다':undefined,true);
  else say(e,u,w.label,'release',t.id,w.impact);
 }
 if(w.kind==='marksman'||w.kind==='sealArcher')e.worldPatternStride(u,{x:w.origin.x-w.impact.x,y:w.origin.y-w.impact.y},105);
 if(wasMerged)undoMerge(e,u);
 state(u).cooldown=1;state(u).cooldownRound=b.round;
 e.finishAction(false,u);return true;
}
/** A recovering monster has lowered its guard: its protective C zones do not apply (MONSTER-CORE A/B/C). */
export function monsterExposed(e:Engine,u:Unit){
 const s=u.honroMonsterState;
 return fresh(e.b)&&s?.exposedUntil!==undefined&&s.exposedUntil>e.b.teamEnds[0];
}
export function monsterHit(e:Engine,u:Unit,owner:string,direct:boolean,p:Projectile|undefined,loss:number,zone?:HitZoneResult){
 if(!fresh(e.b))return;
 const source=e.unit(owner);
 if(u.dead&&u.honroMonsterState?.merge)undoMerge(e,u,owner);
 if(u.dead&&u.honroMonsterState?.lifted)refund(e,u);
 if(!enemy(u)||!source||e.allegiance(source)!==0||loss<=0)return;
 const w=u.honroMonsterWindup,lead=leads(u);
 if(staggerKind(u)){
  // One broken step in two rounds: the hub is an answer, not a lock.
  const s=state(u);
  if(zone?.stagger&&e.b.round>=(s.staggered??-9)+2){
   s.staggered=e.b.round;s.recovery=true;delete u.honroMonsterWindup;
   s.exposedUntil=e.b.teamEnds[0]+1;
   say(e,u,'굴대가 어긋났다','recover',w?.target);
  }
 }else if(w&&direct&&(!lead||loss>=u.maxHp*.25||w.kind==='sodanOmen')){
  delete u.honroMonsterWindup;
  if(!lead)state(u).recovery=true;
  recover(e,u,w,'준비가 끊겼다');
 }
 if(direct&&u.honroMonsterState?.attachedTo){
  const t=e.unit(u.honroMonsterState.attachedTo);if(t)clearMonsterCondition(e,t);
 }
 if(direct){
  for(const v of e.b.units){
   const mark=v.honroMonsterState?.omen;
   if(mark&&(u===v||mark.source===u.id))delete state(v).omen;
   const other=v.honroMonsterWindup;
   if(other?.linked===u.id&&['sodanOmen','dokkaebibul','bierRepair'].includes(other.kind)){
    delete v.honroMonsterWindup;state(v).recovery=true;recover(e,v,other,'연결이 끊겼다');
   }
  }
 }
 if(u.honroMonsterPattern==='eoduksini'&&(p||direct)){
  const s=state(u),shot=(source.summonOwner||p?.owner||owner)+':'+(p?.shot??e.b.shot);
  if(s.lastGrowthShot===shot)return;
  s.lastGrowthShot=shot;s.growthRound=e.b.teamEnds[0];
  const n=u.honroMonsterGrowth||1;
  if(n<3){u.honroMonsterGrowth=n+1;say(e,u,'그림자가 자란다','grow');}
 }
}
function roundConditions(e:Engine){
 const b=e.b;
 for(const u of b.units){
  const s=u.honroMonsterState,a=u.honroMonsterCondition;
  if(a?.kind==='knot'&&hero(u)&&enemy(e.unit(a.source))){
   clearMonsterCondition(e,u);
   const next=b.units.find(v=>v!==u&&hero(v)&&!v.honroMonsterCondition&&!v.enemySoftBind&&
    linkedWithin(e,u,v,190));
   const target=next||u,source=e.unit(a.source)!;
   if(next)signal(e,source,'spread',next.id);
   // The knot tick is a fixed share of the binding blow and carries its skill (existence) but no source point
   // (zone A) and no impulse of its own.
   if(a.tick)e.hurt(target,a.tick,a.source,false,undefined,undefined,'normal',...patternBlow(a.attack,'sonmalmyeong'));
  }
  if(u.honroMonsterPattern==='eoduksini'&&enemy(u)&&b.teamEnds[0]>0&&s?.growthRound!==b.teamEnds[0]-1&&(u.honroMonsterGrowth||1)>1){
   u.honroMonsterGrowth!--;say(e,u,'그림자가 가라앉는다','shrink');
  }
  if(s?.lifted&&b.teamEnds[1]>=s.lifted.expiry)refund(e,u);
 }
}
export function monsterRound(e:Engine){
 if(!fresh(e.b)||e.b.side!==1)return;
 roundConditions(e);
}
export function tickMonsterPatterns(e:Engine){
 const b=e.b;if(!fresh(b))return;
 monsterPatternResponse(e);
 for(const u of b.units){
  const s=u.honroMonsterState,a=u.honroMonsterCondition,w=u.honroMonsterWindup;
  if(s?.charge&&(!live(u)||!e.actorSettleBusy(u)))delete s.charge;
  if(s?.mergedInto){
   const leader=e.unit(s.mergedInto);
   if(!leader?.honroMonsterState?.merge)delete s.mergedInto;
   else{u.x=leader.x;u.y=leader.y;continue;}
  }
  if(s?.merge&&!enemy(u))undoMerge(e,u);
  if(w&&(!enemy(u)||!hero(e.unit(w.target)))){
   delete u.honroMonsterWindup;
  }
  if(a&&(!hero(u)||!enemy(e.unit(a.source))||a.expiry+1<e.b.teamEnds[0]))clearMonsterCondition(e,u);
  if(s?.attachedTo){
   const v=e.unit(s.attachedTo);
   if(hero(v)&&v.honroMonsterCondition?.source===u.id){u.x=v.x-v.facing*v.r*.6;u.y=v.y-v.h*.49;u.vx=u.vy=0;}
   else{
    if(s.attachedOrigin)Object.assign(u,s.attachedOrigin);
    delete s.attachedOrigin;delete s.attachedTo;
   }
  }
  if(s?.lifted){
   if(!enemy(u))refund(e,u);
   else if(e.heroesAlive().some(v=>distance(v,s.lifted!.sieve)<105&&Math.abs(v.y-s.lifted!.sieve.y)<55)){
    const p=s.lifted.sieve;refund(e,u);s.exposedUntil=b.teamEnds[0]+1;s.recovery=true;
    say(e,u,'체를 세느라 멈췄다 · 물건 회수','lure',undefined,p);
   }
  }
 }
 if(b.honroMonsterMist&&b.honroMonsterMist.until<=b.teamEnds[0])delete b.honroMonsterMist;
}
export function finishMonsterPatterns(e:Engine){
 if(!fresh(e.b))return;
 for(const u of e.b.units){
  refund(e,u);clearMonsterCondition(e,u);if(u.honroMonsterState?.merge)undoMerge(e,u);
  delete u.honroMonsterWindup;delete u.honroMonsterState?.charge;
 }
 delete e.b.honroMonsterMist;
}
function alternateShape(u:Unit,w:MonsterWindup){
 if(w.kind==='sodanOmen')return w.shape==='omen'&&w.move==='curse'&&!!w.linked;
 if(w.kind==='bier')return w.shape==='lane'&&w.move==='wail';
 if(w.kind==='bierRepair')return w.shape==='area'&&w.move==='fall';
 return u.elite&&['volley','mourner','stag','boar','lantern'].includes(w.kind)&&
   (w.move==='strike'&&w.shape==='lane'||w.move==='volley'&&w.shape==='area');
}
export function validateMonsterPatterns(b:Battle){
 if(!fresh(b))return;
 const finite=(v?:Vec)=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>=-200&&v.x<=b.width+200&&v.y>=-1800&&v.y<=b.height+200&&
  (!v.xyz||[v.xyz.x,v.xyz.y,v.xyz.z].every(Number.isFinite));
 const ids=(v:unknown)=>Array.isArray(v)&&v.length<=16&&v.every(id=>typeof id==='string');
 for(const u of b.units){
  const w=u.honroMonsterWindup;
  if(w&&(!validKind(w.kind)||w.kind!==variantPattern(u)||!finite(w.origin)||!finite(w.impact)||
    w.screen&&![w.screen.x,w.screen.y,w.screen.z,w.screen.nx,w.screen.ny,w.screen.half,w.screen.height,w.screen.cut].every(Number.isFinite)||
    !Number.isFinite(w.damage)||w.damage<0||!Number.isFinite(w.radius)||w.radius<1||w.radius>365||
    w.shape!==rules[w.kind][3]&&!alternateShape(u,w)&&!(w.kind==='naruWarden'&&w.shape==='area')&&!(w.kind==='bridgeWarden'&&w.shape==='lane')||!ids(w.offered)||!ids(w.answered)))delete u.honroMonsterWindup;
  if(u.honroMonsterGrowth&&![1,2,3].includes(u.honroMonsterGrowth))delete u.honroMonsterGrowth;
  if(u.honroMonsterCondition&&!b.units.some(v=>v.id===u.honroMonsterCondition?.source))delete u.honroMonsterCondition;
 }
}
