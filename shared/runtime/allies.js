(function(G){'use strict';
const C=G.HONRO_CORE,W=G.HonroWorld,clamp=C.clamp;
const aiming=new WeakMap();
/** A non-player coalition, not a fifth selectable hero and not an immortal prop.
 * Turn schedule: heroes -> summons -> allied NPCs -> enemies. */
function attach(app,e){const b=e.b,baseTransition=e.completeTeamTransition.bind(e),baseTick=e.tick.bind(e);
 recoverFixedRescueTargets(e);
 e.completeTeamTransition=function(){if(e.checkEnd())return;const hs=b.honroState;const list=b.units.filter(u=>u.honroAlly&&!u.dead&&u.hp>0&&!resting(b,u)),active=list.filter(u=>acts(e,u));if(b.honroStage===2&&list.length&&!list.some(u=>u.allyRole==='porter')){const bearer=list.find(u=>u.allyRole==='guard')||list[0];bearer.allyOriginalRole??=bearer.allyRole;bearer.allyRole='porter';app.event('남은 호위가 상여채를 이어받았다.',{kind:'narration',source:'escort-handoff'});}if(b.side===0&&list.length&&hs.allyDoneRound!==b.round)for(const u of list)if(!active.includes(u))u.shield=Math.max(u.shield,34);
  if(b.side===0&&active.length&&hs.allyDoneRound!==b.round){hs.allyDoneRound=b.round;hs.allyQueue={ids:active.map(u=>u.id),index:0,returnActive:b.active,phase:'begin',elapsed:0,started:false};b.phase='ally';b.turnAge=0;e.emit('save');return;}if(b.side===0&&b.honroStage===2&&!list.length){const car=e.unit('objective'),nearHero=e.heroesAlive().find(u=>car&&Math.hypot(u.x-car.x,u.y-car.y)<820),clear=!e.alive(1).length;if(car&&(nearHero||clear)&&b.honroTopview){G.HonroTopview.escortAdvance(e,car,clear?420:240);}
else if(car&&(nearHero||clear)){const block=b.terrain.find(t=>t.honroBlocker&&!t.broken&&t.x>car.x-35&&t.x<car.x+720);const lead=nearHero?.x??car.x+900;car.x=Math.max(car.x,Math.min(car.x+(clear?420:240),lead+180,block?block.x-105:(b.honroEscortGoalX??b.width-180)));car.y=W.top(b,car.x,car.y);}}baseTransition();};
 e.onAllyActorExpire=(u,action)=>{
  if(action.state==='flight')e.expireAutomatedShot(u,action);
  e.recoverAutomatedMotion(u);
  finishActor(e,b.honroState.allyQueue,u,action);
 };
 e.onAllyActionFinished=(u,action)=>{
  const state=b.honroState.allyQueue?.actors?.[u.id];
  if(state&&action.state!=='done'){state.phase='after';state.elapsed=0;}
 };
 e.tick=function(dt=C.STEP){if(b.phase==='ally'){tick(app,e,dt,baseTransition);return;}baseTick(dt);};
}
// Older builds let fixed rescue residents walk off ledges without gravity.
// Recover only those stationary rescue targets, using the actual body sweep
// on a probe. Keep supported saves exactly as-is and never reset them to a
// marker/spawn, rewrite terrain, or charge the player for this invalid state.
function recoverFixedRescueTargets(e){const b=e.b;
 const ids=new Set((b.honroMarkers||[]).filter(m=>m.action==='rescue').map(m=>m.target));
 for(const u of b.units){
  if(!ids.has(u.id)||!u.fixed||!u.honroAlly||!u.honroCivilian||u.dead||u.hp<=0||!Number.isFinite(u.x)||!Number.isFinite(u.y)||u.airborne||u.carriedBy!==undefined||e.contactSurface(u.x,u.y-4,u.y+5))continue;
  const probe={...u,vx:0,vy:0,jumping:false,fallApexY:undefined};
  for(let n=0;n<2400;n++){
   if(!e.integrateBody(probe,C.STEP,true))break;
   if(e.grounded(probe)&&C.validTerrainContactPose(b.terrain,probe)){
    b.honroContactRecoveries??=[];b.honroContactRecoveries.push({id:u.id,reason:'fixed-rescue-airwalk',from:{x:u.x,y:u.y},to:{x:probe.x,y:probe.y}});
    Object.assign(u,{x:probe.x,y:probe.y,vx:0,vy:0,jumping:false,fallApexY:undefined});break;
   }
  }
 }
}
function clearDistance(e,u,t){
 if(e.usesWorldCombat)return e.spatialLinkClear(u,t)?e.spatialDistance(u,t):Infinity;
 return Math.hypot(t.x-u.x,(t.y-u.y)*.8);
}
function coalition(e){return e.b.units.filter(u=>!u.dead&&u.hp>0&&(u.side===0||u.honroAlly||u.honroCivilian));}
function safeAllyAim(e,u,skill,target){return C.finishPlanning(safeAllyAimSteps(e,u,skill,target));}
function* safeAllyAimSteps(e,u,skill,target){
 const maxRange=u.allyRole==='daoist'?1550:u.allyRole==='medium'?1320:1100;
 if(Math.hypot(target.x-u.x,(target.y-u.y)*.75)>maxRange)return null;
 const base=yield* e.searchShot(u,skill,target,false,.82);
 const a={...base,angle:e.usesWorldCombat?base.angle:clamp(base.angle,-85,265),power:clamp(base.power,.08,.82)};
 const prediction=yield* e.aiPredictSteps(u,skill,a.angle,a.power,undefined,false);
 const result=C.shotViable(e,u,skill,target,a.angle,a.power,undefined,prediction);yield;if(result.ok)return a;
 return null;
}
function* allyShot(e,u,skill,targets){for(const target of targets){const aim=yield* safeAllyAimSteps(e,u,skill,target);if(aim)return{aim,targetId:target.id};}return null;}
function log(e,u,action,target){const b=e.b;b.honroCounters.allyActions++;b.honroState.combatLog.push({round:b.round,actor:u.id,action,target});b.honroState.combatLog=b.honroState.combatLog.slice(-120);}
// People being led out (topview/src/cte/refuge.mjs) only take a turn while they are on the road.
const resting=(b,u)=>u.allyRole==='channeler'||u.allyRole==='refugee'&&!!G.HonroTopview?.refugeResting?.(b,u);
function eligible(b,u){return u?.honroAlly&&!u.dead&&u.hp>0&&!u.eaterCapturedBy&&!resting(b,u);}

// The allies' turn is only for those with something to do in it. Someone who
// would stand and guard himself does so without taking the stage.
function acts(e,u){
 const b=e.b,role=u.allyRole;
 if(!b.honroTopview||!e.usesWorldCombat||role==='porter'||role==='refugee')return true;
 const foes=e.actors(1).filter(v=>!v.honroObjectiveTarget&&!v.honroMonsterState?.mergedInto&&!(v.tvDuty?.mission==='wait'&&!v.awake)&&v.awake!==false);
 if(role==='healer'&&coalition(e).some(v=>v.hp<v.maxHp&&clearDistance(e,u,v)<1350))return true;
 if(role==='ritualist'&&foes.length&&coalition(e).some(v=>clearDistance(e,u,v)<1350))return true;
 if(!u.fixed){
  const within=role==='guard'?G.HonroTopview.guardReach?.(e,u,coalition(e)):null;
  if(foes.some(v=>!within||within(v))||!G.HonroTopview.allySettled?.(e,u))return true;
 }
 if(role==='daoist'||role==='medium')return foes.some(v=>Math.hypot(v.x-u.x,(v.y-u.y)*.75)<=(role==='daoist'?1550:1320));
 return !['healer','ritualist'].includes(role)&&foes.some(v=>clearDistance(e,u,v)<720);
}

function initializeTurn(e,q){
 const b=e.b,pending=q.ids.slice(q.index).map(id=>e.unit(id)).filter(u=>eligible(b,u));
 for(const u of pending)u.actionPolicy??=W.allyActionPolicy?.(u.id)??'group';
 const groups=e.automatedGroups(pending,true);
 q.ids=q.ids.slice(0,q.index).concat(groups.flatMap(g=>g.members));
 q.actors={};
 b.allyTurn={version:1,groups,cursor:0,actions:[],next:0,completed:[],delivered:[],review:0};

}

function finishActor(e,q,u,action){
 if(action.state==='done')return;
 if(u){
  if(action.cast)C.finishRedesign(e,true,u);
  e.clearAutomatedIntent(u);
 }
 aiming.get(e)?.delete(action.owner);
 action.state='done';delete action.cast;delete action.volley;
 e.b.allyTurn.completed.push(action.owner);
 if(q.actors[action.owner])q.actors[action.owner].phase='done';
}

function tick(app,e,dt,transition){
 const b=e.b,hs=b.honroState,q=hs.allyQueue;
 if(!q){delete b.allyTurn;transition();return;}
 if(e.checkEnd())return;
 if(!b.allyTurn)initializeTurn(e,q);
 const t=b.allyTurn,group=e.automatedGroup;
 if(group&&!t.actions.length){
  t.actions=group.members.map(owner=>({owner,state:'ready'}));
  q.actors=Object.fromEntries(group.members.map(id=>[id,{phase:'begin',elapsed:0,started:false}]));
  t.startShot=b.shot;t.entry={elapsed:0,passed:false};
  b.active=group.members[0];b.turnAge=0;
  b.reviewDamage={};b.reviewFocus=undefined;
  e.emit('change');e.emit('save');
 }
 e.advanceAllyAutomationClock(dt);
 b.turnAge+=dt;
 e.stepUnits(dt);C.tickRedesign(e,dt);
 e.stepVolley(dt);
 for(const action of t.actions)e.stepVolley(dt,action);
 for(const p of [...b.projectiles])if(b.projectiles.includes(p))e.stepProjectile(p,dt);
 if(e.checkEnd()||b.phase!=='ally')return;
 if(!group){
  if(e.automatedTailPending(t.clock?.tail??0,'ally-team-settle-deadline')||e.checkEnd(true))return;
  b.active=q.returnActive;hs.allyQueue=null;delete b.allyTurn;
  transition();e.emit('save');return;
 }
 if(!e.automatedEntryReady(dt))return;
 let waiting;
 for(let i=0;i<t.actions.length;i++){
  const index=(t.next+i)%t.actions.length,action=t.actions[index],u=e.unit(action.owner);
  if(action.state==='done')continue;
  if(!eligible(b,u)&&action.state!=='flight'){finishActor(e,q,u,action);continue;}
  const state=q.actors[action.owner];
  e.planForActor(u,()=>stepActor(app,e,u,state,action,dt));
  if(e.groupPlanningState(u)==='waiting')waiting??=index;
  if(b.phase!=='ally'||app.dialogue||app.scene?.storyFrozen)return;
 }
 t.next=waiting??(t.next+1)%t.actions.length;
 q.phase=t.actions.every(a=>a.state==='done')?'after':q.actors[b.active]?.phase??'begin';
 if(t.actions.some(a=>a.state!=='done')||e.automatedTailPending(t.clock?.tail??0,'ally-group-settle-deadline'))return;
 if(e.checkEnd(true))return;
 while(t.completed.length){
  const id=t.completed.shift();t.delivered.push(id);
  if(e.onAllyActorBoundary?.(id)||b.phase!=='ally'){e.emit('save');return;}
 }
 q.index+=group.members.length;q.phase='begin';q.actors={};
 t.cursor++;t.actions=[];t.next=0;t.delivered=[];delete t.startShot;delete t.entry;
 if(t.clock)Object.assign(t.clock,{group:0,execution:0,tail:0,tailRecovered:false});
 e.emit('change');e.emit('save');
}

function stepActor(app,e,u,q,action,dt){
 const b=e.b,hs=b.honroState;
 q.elapsed+=dt;
 if(u.allyRole==='refugee'){
  if(q.phase==='begin'){q.phase='move';q.elapsed=0;}
  if(q.phase==='move'&&(G.HonroTopview.refugeTurn(e,u,q,dt)||q.elapsed>8)){q.phase='after';q.elapsed=0;e.cancelAutomatedMotion(u);}
  if(q.phase==='after'&&q.elapsed>=.2)finishActor(e,hs.allyQueue,u,action);
  return;
 }
 // Engine.fireFor emits a save after committing the shot. The role log can
 // still be pending at that save boundary.
 if(action.state==='flight'&&q.phase==='act'){
  q.phase='flight';q.elapsed=0;
  if(!q.logged){log(e,u,u.allyRole==='daoist'?'daoist-shot':'curse-shot',q.targetId);q.logged=true;}
 }
 if(q.phase==='begin'){
  q.phase='move';q.elapsed=0;q.started=false;const support=u.allyRole==='daoist'||u.allyRole==='medium';C.setMovementBudget(u,u.allyRole==='guard'?1400:support?1250:1180);u.walkSpeed=u.allyRole==='guard'?700:support?630:560;u.focus=u.maxFocus=180;
  const own=coalition(e),hero=e.heroesAlive().sort((a,c)=>c.x-a.x)[0],car=e.unit('objective'),foes=e.actors(1);
  const escort=u.tvBehavior?.mission==='escort'&&car&&!car.dead;
  // A guard stays by those he guards. He meets what comes within reach of them,
  // or of the post he was given, and does not run down the rest of the valley.
  const within=u.allyRole==='guard'?G.HonroTopview?.guardReach?.(e,u,own):null;
  let nearest,best=Infinity;
  for(const v of foes){
    if(v.honroMonsterState?.mergedInto||within&&!within(v))continue;
    // Companions do not walk off to a pack that has not noticed anybody yet.
    if(v.tvDuty?.mission==='wait'&&!v.awake)continue;
    const cost=e.usesWorldCombat?e.spatialDistance(u,v)+(escort?e.spatialDistance(car,v)*.6:0):Math.hypot(v.x-u.x,(v.y-u.y)*.8);
    if(cost<best){nearest=v;best=cost;}
  }
  q.targetId=nearest?.id;
  q.anchor=hero?.x||u.x;
  if(u.allyRole==='porter'){const threat=foes.filter(v=>car&&Math.abs(v.x-car.x)<1150&&Math.abs(v.y-car.y)<650).length;const block=b.terrain.find(t=>t.honroBlocker&&!t.broken&&car&&t.x>car.x-35&&t.x<car.x+900);q.blockerId=block?.id;const paused=(hs.carriagePauseUntilRound||-1)>=b.round;const escortFront=Math.max(car?.x||0,...own.filter(v=>v.honroAlly&&!v.honroCivilian&&v.allyRole!=='porter').map(v=>v.x));const pace=b.honroStage===2?escortFront+80:(hero?.x||escortFront)+120;q.carTarget=car?(paused||threat?car.x:Math.max(car.x,Math.min(car.x+560,pace+60,block?block.x-105:(b.honroEscortGoalX??b.width-180)))):u.x;q.dest=car?Math.max(45,Math.min(q.carTarget-95,car.x+420)):u.x;}
  else if(u.allyRole==='healer'||u.allyRole==='ritualist'){const hurt=own.filter(v=>!v.honroCivilian||v.hp<v.maxHp*.7).sort((a,c)=>a.hp/a.maxHp-c.hp/c.maxHp)[0];q.targetId=hurt?.id;q.dest=(hurt?.x||hero?.x||u.x)-100;}else if(u.allyRole==='daoist'||u.allyRole==='medium'){q.targetId=nearest?.id;q.dest=nearest?nearest.x-Math.sign(nearest.x-u.x||1)*980:(car?.x||hero?.x||u.x)-180;}
  else if(nearest&&Math.abs(nearest.x-u.x)<1800){q.dest=nearest.x-Math.sign(nearest.x-u.x||1)*(u.allyRole==='guard'?150:730);}
  else q.dest=(car?.x||hero?.x||u.x)+(u.allyRole==='guard'?310:-230);
  q.dest=clamp(q.dest,45,b.width-100);e.emit('change');
 }
 // A stationary actor may still heal/guard, but must not walk out of its
 // support while Engine.stepUnits intentionally excludes fixed bodies.
 if(q.phase==='move'&&u.fixed){q.phase='act';q.elapsed=0;u.vx=u.vy=0;delete u.moveTarget;delete u.aiMove;}
 if(q.phase==='move'&&b.honroTopview){
  const finished=u.allyRole==='porter'?G.HonroTopview.carriageTurn(e,u,q,dt):G.HonroTopview.allyWalk(e,u,q,dt);
  if(finished||(!e.groupPlanningState(u)&&q.elapsed>1.7*C.MOVEMENT_BUDGET_SCALE)){
   q.phase='act';q.elapsed=0;e.cancelAutomatedMotion(u);
  }
 }
 if(q.phase==='move'&&!b.honroTopview){
  const distance=q.dest-u.x,old=u.x;e.walk(u,Math.sign(distance),dt);
  if(Math.abs(u.x-old)<.01&&Math.abs(distance)>30&&e.grounded(u)&&u.moveLeft>80)e.jump(u);
  const car=e.unit('objective');if(u.allyRole==='porter'&&car&&!car.dead&&q.carTarget>car.x){car.x=Math.min(q.carTarget,car.x+dt*480);car.y=W.top(b,car.x,car.y);}
  // Porter and carriage are one convoy action: reaching the porter waypoint must not end the action
  // while the carriage is still catching up. This prevents the escort from creeping a few pixels per round.
  const carriageDone=u.allyRole!=='porter'||!car||q.carTarget<=car.x+2;
  const moveDone=Math.abs(distance)<28&&carriageDone;
  if(moveDone||(u.allyRole!=='porter'&&u.moveLeft<5)||q.elapsed>1.7*C.MOVEMENT_BUDGET_SCALE){q.phase='act';q.elapsed=0;u.vx=0;}
 }
 if(q.phase==='act'){let target=e.unit(q.targetId);if(!target||target.dead||target.eaterCapturedBy)target=e.actors(1).sort((a,c)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(c.x-u.x,c.y-u.y))[0];
  if(u.allyRole==='porter'){const car=e.unit('objective'),block=q.blockerId&&b.terrain.find(t=>t.id===q.blockerId&&!t.broken);if(block&&car&&block.x-car.x<260){e.damageTerrain(block,145+u.attack*35,0,u.id);log(e,u,'clear-road',block.id);e.fx('slash',block.x+block.w*.5,block.y+block.h*.4,'#c1b18c',70);if(block.broken)app.event('호위대가 길을 막은 뿌리를 잘라냈다.',{kind:'narration',source:'escort-road-cleared'});}else if(car){car.shield=Math.max(car.shield,38);log(e,u,'escort',car.id);e.fx('ring',car.x,car.y-45,'#b6c1a2',40);}q.phase='after';q.elapsed=0;}
  else if(u.allyRole==='healer'||u.allyRole==='ritualist'){const near=coalition(e).filter(v=>(e.usesWorldCombat?clearDistance(e,u,v):Math.hypot(v.x-u.x,v.y-u.y))<1350).sort((a,c)=>a.hp/a.maxHp-c.hp/c.maxHp)[0];if(near){// MONSTER-CORE M3-A2: same support rule as monsters: the caster's own skill power (heal ×1, ward ×.6).
   const power=e.effective(C.SKILLS[u.loadout[0]],u).damage;if(u.allyRole==='healer'){const heal=Math.min(near.maxHp-near.hp,Math.round(power));near.hp+=heal;G.HonroClearReport?.heal(b,near,u.id,heal,'action:npc-heal');G.HonroProgression.recordHeal(b,near,u.id,heal);e.fx('text',near.x,near.y-near.h-10,'#b9c6a8',16,'+'+Math.round(heal));log(e,u,'heal',near.id);}else{const shieldBefore=near.shield;near.shield=Math.max(near.shield,Math.round(power*.6));G.HonroProgression.shieldAdded(b,near,u.id,shieldBefore);log(e,u,'ward',near.id);}e.fx('line',u.x,u.y-55,'#91b9ad',2,undefined);e.fx('ring',near.x,near.y-45,'#9cb7a4',45);}q.phase='after';q.elapsed=0;}
  else if((u.allyRole==='daoist'||u.allyRole==='medium')&&target&&!target.dead){// MONSTER-CORE M3-A2: the canon loadout is [single, area]; the AI only chooses among owned, affordable skills.
   const nearby=e.actors(1).filter(v=>Math.hypot(v.x-target.x,(v.y-target.y)*.8)<260).length,order=nearby>=2?[1,0]:[0,1];
   const skill=order.map(i=>u.loadout[i]).find(id=>id&&C.SKILLS[id]&&e.canAfford(C.SKILLS[id],u));let aim=null;
   if(!skill){u.shield=Math.max(u.shield,28);log(e,u,'hold-fire',target.id);q.phase='after';q.elapsed=0;}else{
   const targets=[target,...e.actors(1).filter(v=>v!==target).sort((a,c)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(c.x-u.x,c.y-u.y)).slice(0,2)];
   if(!aiming.has(e))aiming.set(e,new Map());
   const actors=aiming.get(e),tag=skill+'|'+targets.map(t=>t.id).join(',');
   let work=actors.get(u.id);
   if(!work||work.tag!==tag||work.head!==e.planningHead(u)){
    if(work)q.restarts=(q.restarts??0)+1;
    work={tag,head:e.planningHead(u),steps:allyShot(e,u,C.SKILLS[skill],targets)};
    actors.set(u.id,work);
   }
   const ready=(q.restarts??0)>2?{value:null}:e.continuePlanning(work.steps);
   if(!ready)return;
   actors.delete(u.id);
   if(ready.value){
    const decided=e.unit(ready.value.targetId);
    if(decided&&!decided.dead&&!decided.eaterCapturedBy){
     aim=ready.value.aim;target=decided;q.targetId=target.id;
    }
   }
   if(aim&&e.fireFor(u,skill,aim.angle,aim.power,true,undefined,target)){
    log(e,u,u.allyRole==='daoist'?'daoist-shot':'curse-shot',target.id);
    q.logged=true;q.phase='flight';q.elapsed=0;e.emit('save');
   }else{u.shield=Math.max(u.shield,28);log(e,u,'hold-fire',target.id);q.phase='after';q.elapsed=0;}
  }}
  else if(target&&!target.dead){let d=clearDistance(e,u,target);
   if(e.usesWorldCombat&&d>=720)for(const other of e.actors(1)){
    const gap=clearDistance(e,u,other);
    if(gap<720&&gap<d){d=gap;target=other;}
   }
   if((u.allyRole==='guard'||u.allyRole==='scout')&&d<320){e.onAttackStart?.(u.id);allyStrike(e,u,target,0);e.fx('slash',target.x,target.y-target.h*.5,'#c1b18c',62);e.actorSound(u,'attack','S00');log(e,u,'sword',target.id);q.phase='after';q.elapsed=0;}
   else if((u.allyRole==='guard'||u.allyRole==='scout')&&d<720){e.onAttackStart?.(u.id);allyStrike(e,u,target,1);e.fx('line',u.x,u.y-u.h*.48,'#c9b98f',3,target.x,target.y-target.h*.5);e.fx('slash',target.x,target.y-target.h*.5,'#b5a781',48);e.actorSound(u,'cast','S09');log(e,u,'sword-wave',target.id);q.phase='after';q.elapsed=0;}
   else {u.shield=Math.max(u.shield,34);log(e,u,'guard',u.id);q.phase='after';q.elapsed=0;}}
  else {log(e,u,'advance',u.id);q.phase='after';q.elapsed=0;}
 }
 if(q.phase==='flight'&&!b.projectiles.some(p=>p.shot===action.shot)&&!action.volley){
  q.phase='after';q.elapsed=0;
 }
 if(q.phase==='after'&&q.elapsed>=e.actionReviewSeconds())finishActor(e,hs.allyQueue,u,action);
}
function missionTick(app,dt){G.HonroMission.tick(app,dt);}
function restore(e,f){for(const u of coalition(e)){const hpBefore=u.hp;u.hp=Math.min(u.maxHp,u.hp+Math.round(u.maxHp*f));G.HonroClearReport?.heal(e.b,u,'',u.hp-hpBefore,'environment:restore');G.HonroProgression.recordHeal(e.b,u,'',u.hp-hpBefore);if(!u.honroCivilian)u.focus=Math.min(u.maxFocus,u.focus+Math.round(u.maxFocus*(f+.10)));e.fx('ring',u.x,u.y-u.h*.5,'#a9b892',40);}}
function execute(app,a){const e=app.engine,b=e.b,st=app.stage,hero=e.heroesAlive()[0];if(!a)return true;
 if(a.type==='multi'){
   // Reserve all spawn positions before mutating the world: a blocked second group
   // must not duplicate the first group every retry.
   const pending=[];const shadow={...b,units:[...b.units],nextId:b.nextId};
   for(const [qi,q] of (a.actions||[]).entries())if(q.type==='spawn'||q.type==='sniperAmbush'){const list=prepareSpawn(shadow,st,{...q,diversitySource:a.source,diversityOffset:pending.length,source:q.source||(a.source?a.source+':'+qi:undefined),contributionSource:q.contributionSource||((a.contributionSource||a.source)?(a.contributionSource||a.source)+':'+qi:undefined)},hero);if(!list)return false;pending.push(...list);shadow.units.push(...list);}
   b.nextId=shadow.nextId;b.units.push(...pending);b.honroCounters.spawned+=pending.length;
   for(const q of a.actions||[])if(q.type!=='spawn'&&q.type!=='sniperAmbush')execute(app,q);
   return true;
 }
 if(a.type==='carriagePause'){b.honroState.carriagePauseUntilRound=Math.max(b.honroState.carriagePauseUntilRound??-1,b.round+Math.max(0,(a.rounds||1)-1));return true;}
 if(a.type==='sniperAmbush'||a.type==='spawn'){
   const shadow={...b,units:[...b.units],nextId:b.nextId},list=prepareSpawn(shadow,st,a,hero);if(!list)return false;
   b.nextId=shadow.nextId;b.units.push(...list);b.honroCounters.spawned+=list.length;return true;
 }
 if(a.type==='ally'){const x=clamp(a.x,50,b.width-60),y=st.id===7&&!b.honroLayoutRevision?(hero?.y||3500):undefined;const u=W.ally(b,'ally-'+b.nextId,a.role,'ally-'+a.role,a.level,x,y),p=G.HonroTerrain.place(b,u,{flying:false,maxDistance:1600});if(!p)return false;Object.assign(u,p,{spawnX:p.x,spawnY:p.y});b.nextId++;b.units.push(u);}
 if(a.type==='convoyWard'){if(a.actor&&!e.b.units.some(u=>u.id===a.actor&&!u.dead&&u.hp>0))return false;const car=e.unit('objective');for(const u of coalition(e).filter(v=>!car||Math.abs(v.x-car.x)<1200)){const before=u.shield;u.shield=Math.max(u.shield,90);G.HonroProgression.shieldAdded(b,u,a.actor||'',before);e.fx('ring',u.x,u.y-u.h*.5,'#9ebaa8',48);}return;}
 if(a.type==='wind')b.wind=a.value;if(a.type==='fog')e.setEnvironment({dragScale:a.drag});if(a.type==='rest')restore(e,a.fraction);if(a.type==='break'){const t=G.HonroQuestTargets.records(b).find(t=>t.id===a.terrain);if(t){t.broken=true;t.hp=0;G.HonroQuestTargets.sync(b,t);b.sceneVersion++;}}
}
// MONSTER-CORE: allied strikes use their own martial skills (common damage, existence, HPX impulse).
// Slot 0 is the blade reaching the body (a real contact at the target's centre of mass); slot 1 is the
// sword wave, which only reaches the body as a directional front. Delivery follows the skill itself.
function allyStrike(e,u,target,slot){
 const id=u.loadout[slot],skill=C.SKILLS[id];
 if(!skill)throw Error('MONSTER-CORE: ally '+u.id+' has no skill in slot '+slot);
 const at={x:target.x,y:target.y-target.h*.5},contact=e.aimWorld?.(target),from=e.aimWorld?.(u);
 const source=contact?{...at,hpxContact:contact,hpxDirection:from&&{x:contact.x-from.x,y:contact.y-from.y,z:contact.z-from.z}}:at;
 e.hurt(target,e.effective(skill,u).damage,u.id,slot===0,undefined,source,'normal',id,{skill:id,attackSide:e.allegiance(u),damageRoll:C.rollDamage(e.b,skill,u)});
}
function prepareSpawn(b,st,a,hero){
 const archer=b.units.find(u=>u.side===0&&u.cls==='archer'&&!u.dead)||hero;
 if(a.type==='sniperAmbush'&&!archer)return null;
 const list=[];
 for(let i=0;i<(a.n||1);i++){
   const ambush=a.type==='sniperAmbush',id=b.nextId++,sky=b.honroTopview&&ambush?b.honroMap?.flightRegion:null;
   const x=clamp(ambush?archer.x+420+(i%3)*160:a.x+(i-(a.n-1)/2)*(a.spacing??115),sky?sky.left+145+i*180:90,sky?sky.right-145-((a.n||1)-1-i)*180:b.width-100);
   const y=ambush?clamp(archer.y-100-(i%2)*120,sky?sky.top+155:120,sky?sky.bottom-100:Infinity):Number.isFinite(a.airY)?a.airY:a.y!==undefined?W.top(b,x,a.y,a.support):st.id===7&&!b.honroLayoutRevision?hero?.y:undefined;
     // Every authored spawn names its level; there is no stage-level fallback.
     const kind=ambush?'crow':a.kind,u=W.createEnemy(b,{kind,level:a.level,x,y,elite:!!a.elite,index:id,absolute:Number.isFinite(a.airY)});
   if(ambush)u.y=y;
   if(a.actor)Object.assign(u,a.actor);   // a named, larger beast of an authored wave
   if(a.tvAuthored)Object.assign(u,{x:a.x,y:a.y+u.h*.5},a.tvHeading&&{tvHeading:{...a.tvHeading},facing:a.tvHeading.x<0?-1:1});
   const space={...b,units:[...b.units,...list]},flying=!!W.archetypes[kind]?.flying;
   // Authored opt-in: reserve the same full-body air clearance used by flying
   // movement, including one-way branches. Other spawn policies stay unchanged.
   const authoredSurface=b.tvCteCampaign?a.tvSurface:null;
   const surfaceAt=authoredSurface?(x,y)=>G.HonroTopview.space.surface({x,y:y-u.h*.5,surfaceId:authoredSurface.surfaceId}):null;
   const accept=surfaceAt?(x,y)=>{
     const ground=surfaceAt(x,y);
     return ground&&Math.abs(ground.z-authoredSurface.z)<=.5&&(!flying||C.flightClear({b:space},u,{x,y}));
   }:a.tvAuthored?(x,y)=>G.HonroTopview.spatial.levelAt(x,y-u.h*.5)===a.tvLevel:
     flying&&a.requireFlightClearance?(x,y)=>C.flightClear({b:space},u,{x,y}):null;
   const position=G.HonroTerrain.place(space,u,{flying,maxDistance:a.maxDistance??1600,clearance:a.clearance??18,accept});
   if(!position)return null;
   Object.assign(u,position,{honroContributionId:'wave:'+(a.contributionSource||a.source||[a.type,a.kind,a.x,a.y].join(':'))+':'+i,id:(ambush?'sniper-crow-':'event-')+id,awake:true,aggroUntil:b.round+(ambush?6:3),spawnX:position.x,spawnY:position.y});
   if(surfaceAt&&!flying){
     const ground=surfaceAt(position.x,position.y);
     u.tvCteSupport={x:position.x,y:position.y-u.h*.5,z:ground.z,surfaceId:ground.surfaceId};
   }
   // Called up inside a building, it flies in that room and not over the roof.
   if(authoredSurface&&flying&&G.HonroTopview.space.surface({x:position.x,y:position.y-u.h*.5})?.z-authoredSurface.z>3)u.tvCteAirZ=authoredSurface.z+1.15;
   if(b.tvCteCampaign&&G.HonroTopview?.spawnBehavior){
     u.tvBehavior=G.HonroTopview.spawnBehavior(u,b.honroStage);
     if(u.tvBehavior.mission==='wait'){u.awake=false;delete u.aggroUntil;}
   }
   if(a.source)u.honroSpawnSource=a.source;
   if(ambush){u.group=-2;u.honroTargetId=archer.id;u.honroTargetUntil=b.round+5;}
   if(!ambush&&!a.tvAuthored)G.HonroMonsterDiversity?.spawn(space,u,a.diversitySource||a.source,(a.diversityOffset||0)+i);
   list.push(u);
 }
 return list;
}
G.HonroAllies={attach,tick,missionTick,execute,coalition,safeAllyAim};
})(globalThis);
