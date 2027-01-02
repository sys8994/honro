import {questGlyphs,questRoles,koreanParticle,journeyCondition} from './quest-progress.mjs';
import {QuestFeedback,questFeedbackLevel} from './quest-feedback.mjs';

const G=globalThis;
const sealPaths=Object.fromEntries(Object.entries(questGlyphs).map(([role,points])=>{
  const path=points.map((p,i)=>p?(points[i-1]?'L':'M')+p.join(' '):'').join('');
  const accent={destructible:'M.2 -.85L-.23 -.13L.13 .08L-.2 .85',object:'M-.45 -.3H.45M-.45 .17H.28'};
  return [role,path+(accent[role]??'')];
}));
const plans=new WeakMap();
const alive=u=>!!u&&!u.dead&&u.hp>0;
const battleActor=(b,id)=>b.units.find(u=>u.id===id);
const counter=(value,max,unit)=>({value:Math.max(0,Math.min(value,max)),max,unit});
const targetHp=(u,unit)=>counter(Math.ceil(u.hp),Math.ceil(u.maxHp||u.hp),unit);

export function bindQuestPlan(b,plan,fresh=false){
  if(!plan)return;
  const steps=G.HonroAct2Journey?.active(b)?G.HonroAct2Journey.steps(b):[];
  const told=row=>{
    const step=row.type==='journey'&&!row.condition&&steps.find(s=>s.id===row.id);
    return step?{...row,condition:journeyCondition(step)}:row;
  };
  plans.set(b,{plan:plan.map(phase=>phase.map(told)),fresh});
}
export const hasQuestPlan=b=>plans.has(b);
export function questStartsDialogue(b,id){
  const step=plans.get(b)?.plan[0].find(row=>row.type==='dialogue');
  return !!step&&(!id||step.ref.id===id)&&!b.honroState?.completedStory?.[step.eventCompletion];
}
export function selectQuest(b,id){
  if(plans.has(b)&&b.honroState)b.honroState.questTrackedStep=id;
}

function resolve(b,step,ref=step.ref) {
  if(!ref)return null;
  if(ref.kind==='actor')return battleActor(b,ref.id);
  if(ref.kind==='object')return b.honroQuestTargets?.find(t=>t.id===ref.id);
  if(ref.kind==='marker')return b.honroMarkers.find(m=>m.id===ref.id);
  if(ref.kind==='event')return b.honroEvents.find(e=>e.id===ref.id)?.when?.region;
  if(step.type==='arrival'&&ref===step.ref&&ref.id==='exit'){
    return b.honroMarkers.find(m=>m.type==='exit')??b.honroMapAnchors.exit;
  }
  return b.honroMapAnchors?.[ref.id]??G.HonroTopview.space?.point(ref.id);
}

export function questWitnessReceipt(b){
  return plans.get(b)?.plan[0].find(step=>step.type==='dialogue')?.eventCompletion;
}

export function questArrival(b){
  const step=plans.get(b)?.plan.at(-1)?.find(step=>step.type==='arrival');
  return step&&resolve(b,step);
}

const collected=(b,step,result,source)=>({source,done:!!source?.collected});
const readFacts=Object.freeze({
  journey:(b,step,result,source)=>{
    const J=G.HonroAct2Journey,s=J.steps(b).find(q=>q.id===step.id),hold=b.honroState.act2?.holds?.[step.id];
    return {source,done:!s||J.satisfied(b,s),waiting:!!s&&!J.open(b,s),arrivalRadius:step.reach&&step.reach*112.5,
      progress:s?.kind==='hold'?counter(hold?.progress??0,s.rounds,'라운드'):undefined};},
  dialogue:(b,step,result,source)=>({source,done:b.honroState.completedStory?.[step.eventCompletion]===true}),
  follow:(b,step,result,source)=>({source,done:!!b.honroState.flags['event:'+step.ref.id]}),
  arrival:(b,step,result,source)=>({source,done:result.objectiveReady}),
  collect:(b,step,result,source)=>({source,done:!!source?.collected||!!b.honroState.ledger}),
  install:collected,
  rescue:collected,
  ritual:(b,step,result,source)=>({source,done:!!source?.collected||!!b.honroState.ritual?.active}),
  destroy:(b,step,result,source)=>({source,done:!!source?.broken}),
  gate:(b,step,result,source)=>{const gate=G.HonroTopview.gate(b);
    return {source,gate,done:!gate||result.complete,progress:gate&&counter(Math.round(gate.open*100),100,'열림')};},
  defeat:(b,step,result,source)=>({source,done:!alive(source)}),
  contact:(b,step,result,source)=>({source,done:!!b.honroState.rescued}),
  escort:(b,step,result,source)=>({source,done:step.bearer?!!result.litterArrived:result.objectiveReady}),
  roundGuard:(b,step,result,source)=>({source,done:result.objectiveReady||b.round>step.count,
    progress:counter(b.round-1,step.count,'라운드')}),
  refuge:(b,step,result,source)=>{const walk=G.HonroTopview.refuge(b);
    return {source,walk,done:!walk||walk.safe>=walk.total,progress:counter(walk?.safe??0,step.count,'대피')};},
  wait:(b,step,result)=>({done:result.complete,
    progress:result.threats?undefined:counter(result.settlementProgress??0,result.settleRounds||step.count,'적 행동 종료')}),
  cooperation:b=>({done:!!b.honroState.sodanCoop}),
  guard:(b,step,result,source)=>({source,done:G.HonroSodanWithdrawal.ready(b),
    progress:counter(b.honroState.coopHold||0,step.count,'적 행동 종료')}),
  withdraw:(b,step,result)=>{const w=result.withdrawal??G.HonroTopview.ledgerWithdrawal(b);
    return {source:w.actor,arrivalRadius:w.radius,done:result.objectiveReady,progress:counter(w.inside,w.total,'철수 인원'),threats:w.threats};},
  evacuation:(b,step,result,source)=>{const W=G.HonroSodanWithdrawal,at=W.ready(b)?W.standing(b,W.destination(b)):null;
    return {source,done:W.complete(b),progress:at?counter(at.inside,step.count,'대피 인원'):undefined,threats:at?.threats};}
});
export const canReadQuestType=type=>Object.hasOwn(readFacts,type);
const facts=(b,step,result)=>readFacts[step.type](b,step,result,resolve(b,step));

function target(b,id,source,role,label,{unit,destination,primary=false,range,arrivalRadius}={}){
  if(!source)return null;
  const x=unit?.x??source.x,y=unit?unit.y-unit.h/2:source.y;
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;
  return {id,x,y,z:source.z,surfaceId:source.surfaceId,unitId:unit?.id,label,kind:destination?'exit':role==='hostile'?'hostile':'quest',
    arrivalRadius:destination?arrivalRadius??G.HonroTopview.arrivalRadius(120):undefined,radius:range,
    questRole:role,primary};
}

function present(b,step,f,group,app,candidates,result){
  const {source}=f,marks=[],add=(...args)=>{const item=target(b,...args);if(item)marks.push(item);};
  const {ref,name,type,id}=step,actor=ref?.kind==='actor'?source:ref?.kind==='object'?battleActor(b,ref.id):
    type==='rescue'?G.HonroObjectives.interactionTarget(b,source):type==='journey'&&step.target?battleActor(b,step.target)??null:null;
  const site=type==='rescue'?actor:type==='journey'?actor??source:source;
  add(ref?.id,site,step.role,name,{unit:actor,primary:true,
    destination:step.role==='destination',arrivalRadius:f.arrivalRadius,range:type==='dialogue'?source?.radius:undefined});
  if(step.destination)add(step.destination.id,resolve(b,step,step.destination),'destination',step.destinationName,{destination:true});
  for(const ref of step.protect||[]){
    const u=resolve(b,step,ref);
    if(alive(u))add(u.id,u,'protect',u.name,{unit:u});
  }

  let detail=step.condition,metric=f.progress;
  if(type==='escort'){
    const e=app?.engine;
    if(step.bearer){
      const bearer=resolve(b,step,step.bearer),hauler=e&&G.HonroTopview.currentLitterHauler(e);
      if(hauler){
        detail=hauler.name+' 들것 견인 중 · '+step.destinationName;
      }else if(alive(bearer)){
        detail=koreanParticle(bearer.name,'이','가')+' 들것에서 떨어져 견인이 멈췄습니다.';
      }else{
        detail='동행이 들것 앞채에 다가가 인계해야 합니다.';
        if(e&&source)add('litter-front',G.HonroTopview.litterFront(e,source),'rescue','들것 앞채');
      }
    }else{
      const pace=(b.honroState.carriagePauseUntilRound??-1)>=b.round?'paused':e&&G.HonroTopview.convoyPace(e);
      detail=pace==='paused'?'상여가 멈춰 있습니다.':pace==='threat'?'가까운 위협으로 상여가 천천히 이동합니다.':'상여의 종착지 · '+step.destinationName;
    }
  }
  if(type==='refuge'&&f.walk){
    const {inside,held}=f.walk;
    // The gate is worth holding only while somebody is still behind it.
    if(!inside)marks.shift();
    detail=held.length?koreanParticle(held.length===1?held[0].name:'피란민 '+held.length+'명','이','가')+' 적 때문에 멈췄습니다.':
      inside?'문 안에 '+inside+'명이 남아 있습니다.':'모두 문을 나와 화톳불로 걷고 있습니다.';
    for(const u of held)add(u.id,u,'rescue',u.name,{unit:u});
    if(inside&&alive(actor)){const hp=targetHp(actor,'체력');detail+=' · 북문 '+hp.unit+' '+hp.value+'/'+hp.max;}
  }
  if(type==='evacuation'){
    detail=f.threats?.length?'어귀 가까이 적 '+f.threats.length+'명이 남아 있습니다.':'소단은 뒤따라옵니다.';
    for(const u of f.threats||[])add(u.id,u,'blocker',u.name,{unit:u});
  }
  if(type==='withdraw'&&f.threats?.length){
    detail='휘겸 곁에 적 '+f.threats.length+'명이 남아 있습니다.';
    for(const u of f.threats)add(u.id,u,'blocker',u.name,{unit:u});
  }
  if(result.threats?.length){
    detail=koreanParticle(type==='escort'?name:'일행','을','를')+' 위협하는 적 '+result.threats.length+'명이 남아 있습니다.';
    for(const u of result.threats)add(u.id,u,'blocker',u.name,{unit:u});
  }
  if(type==='gate'&&f.gate){
    const {open,falling,done,wheel,rope}=f.gate;
    if(!done){
      if(open<=.001&&!falling)detail='줄과 물레가 남아 있어 다시 끌어 올릴 수 있습니다.';
      for(const [id,whole] of [['gate-rope',rope],['gate-wheel',wheel]]){
        const u=battleActor(b,id);
        if(whole&&alive(u)){const item=target(b,id,u,'destructible',u.name,{unit:u});if(item){item.status=Math.ceil(100*u.hp/(u.maxHp||u.hp))+'%';marks.push(item);}}
      }
    }else if(!result.threats?.length)detail='돌문이 내려앉았습니다.';
  }
  if(type==='destroy'&&source){
    metric=targetHp(source,'내구도');
    if(marks[0])marks[0].status=metric.value+'/'+metric.max;
    if(source.id==='cliff-cleat')detail='물길진 유지 중 · 담허가 떠나면 닫힙니다.';
  }
  if(['roundGuard','guard','escort','contact','defeat'].includes(type)&&alive(actor)){
    const hp=targetHp(actor,'체력');
    detail+=' · '+hp.unit+' '+hp.value+'/'+hp.max;
  }
  if(type==='rescue'||type==='install'||(type==='destroy'&&group.length>1)){
    metric=counter(group.filter(row=>row.facts.done).length,group.length,
      type==='rescue'?'구조':type==='install'?'설치':'결박 파괴');
  }
  if(type==='destroy'&&group.length>1&&source){const hp=targetHp(source,'내구도');detail=hp.unit+' '+hp.value+'/'+hp.max;}
  if(type==='wait'&&step.protect?.length)detail='구조한 주민을 모두 보호하세요.';

  let interaction;
  if(step.input&&source&&G.HonroObservation?.matches?.(b,source)){
    detail=(app?.engine?.noncombatWalk?.()||app?.engine?.exploring?.())?'가까이 다가가 잠시 멈추세요.':'가까이에서 행동을 마치세요.';
  }else if(step.input&&source){
    const available=candidates?.find(c=>c.marker===source);
    const selected=candidates?.find(c=>c.ok);
    const guards=type==='rescue'?(available?.blockers??G.HonroObjectives.rescueGuards(b,source)):available?.blockers??[];
    const eligible=!!available?.ok;
    const active=eligible&&selected===available;
    const label=G.HonroInteractions?.buttonLabel?.(b,source)??step.input;
    const touch=G.HonroInteractions?.usesTouch?.(app);
    interaction={id:source.id,label,eligible,key:active&&!touch?'E':null,
      prompt:active?(touch?label+' 버튼 누르기':'[E] '+label):undefined,
      reason:available?.reason,blockers:guards.map(u=>u.id),blockingKnown:type==='rescue'||eligible||!!available?.blockers};
    const main=marks.find(t=>t.primary);
    if(main)main.status=guards.length?'차단 중':eligible?'가능':undefined;
    if(guards.length){
      const counts=new Map();
      for(const u of guards){
        counts.set(u.name,(counts.get(u.name)||0)+1);
        add(u.id,u,'blocker',u.name,{unit:u});
      }
      detail=type==='rescue'?[...counts].map(([n,k])=>n+' '+k+'마리').join(' · ')+'가 구조를 막고 있습니다.':'터 주변에 위협이 남아 있습니다.';
    }else if(eligible)detail=selected===available?label:'현장 입력 · '+selected.marker.label;
    else if(type==='ritual'&&b.honroState.flags?.['ritual-explained'])detail='물길이 닫혔습니다. 담허가 진 안에서 다시 물길을 비틀어야 합니다.';
    else if(available?.reason)detail=available.reason;
  }
  return {detail,metric,marks,interaction};
}

export function currentQuest(b,result,app,candidates){
  const bound=plans.get(b);
  if(!bound)return null;
  if(['won','lost'].includes(b.phase))return {title:b.phase==='won'?'목표 완료':'목표 실패',targets:[],choices:[],past:[],conditions:[]};
  const past=[],done=new Set();
  let group=[],available=[];
  for(const phase of bound.plan){
    group=phase.map(step=>({step,facts:facts(b,step,result)}));
    for(const {step,facts} of group)if(facts.done){done.add(step.id);past.push({id:step.id,text:step.title,done:true});}
    available=group.filter(({step,facts})=>!facts.done&&!facts.waiting&&(!step.after||done.has(step.after))&&(!step.seen||b.honroState.flags?.['event:'+step.seen]));
    if(available.length)break;
  }
  // The work is done, and somebody still hunts those who did it.
  if(!available.length&&result.threats?.length){available=group.slice(-1);past.pop();}
  if(!available.length)return {title:result.complete?'목표 완료':'완료 처리 중',targets:[],choices:[],past,conditions:[]};
  const chosen=available.find(({step})=>step.id===b.honroState.questTrackedStep)??available[0],step=chosen.step;
  const {detail,metric,marks,interaction}=present(b,step,chosen.facts,group,app,candidates,result);
  const title=step.type==='wait'&&step.protect?.length?'구조한 주민 보호':step.title;
  const failure=['동행 전원 전투불능'];
  const objectiveRules=G.HonroObjectives;
  const protectedUnits=objectiveRules?.protectedActors?.(b,app?.stage??{objective:step.type==='rescue'?'rescue3':undefined});
  const names=protectedUnits?.map(({unit})=>unit?.name).filter(Boolean);
  if(names?.length)failure.push(names.join('·')+' 상실');
  const stepFailure=[];
  if(objectiveRules?.needsRitualOwner?.(b,app?.stage??{id:b.honroStage}))stepFailure.push('주박목 파괴 전 담허 전투불능');
  if(G.HonroSodanWithdrawal?.needsWholeParty?.(b))stepFailure.push('대피 완료 전 동행 한 사람이라도 상실');
  const conditions=available.map(({step})=>({id:step.id,text:step.condition}));
  if(step.type==='escort')conditions[available.indexOf(chosen)].text=step.destinationName+'에 도착해야 합니다.';
  const feedbackRole=step.feedbackRole??step.role??(step.type==='cooperation'?'witness':'protect');
  return {id:step.id,title,detail,progress:metric,targets:marks,interaction,
    feedbackRole,feedbackPath:sealPaths[feedbackRole],feedbackSymbol:questRoles[feedbackRole].symbol,
    choices:available.map(({step})=>({id:step.id,title:step.title})),past,conditions,failure,stepFailure,
    role:questRoles[step.role],primaryTarget:marks.find(t=>t.primary)?.id??step.ref?.id};
}

// Consumers use the last published snapshot for the current battle only.
export function questSnapshot(app,near){
  const b=app.engine?.b;
  if(!hasQuestPlan(b))return null;
  const view=G.HonroObjectives.progressState(b,app.stage,{readOnly:true,ruleOnly:true});
  const candidates=app.dialogue?[]:near??G.HonroInteractions.candidates(app);
  return currentQuest(b,view,app,candidates);
}


// HUD, rendering and re-confirmation read the same already published facts.
export function observeQuestFeedback(app,guide){
  const {scene,engine}=app;
  const feedback=scene.questFeedback??=new QuestFeedback(plans.get(engine.b)?.fresh);
  feedback.observe(guide);
}

const blockedQuest=({scene,dialogue,done,modal})=>!!(dialogue||done||document.hidden||scene.authoredCamera||
  scene.priorityCamera||scene.storyFrozen||scene.cutscene||modal.classList.contains('open'));
export const busyQuest=b=>b.side!==0||b.phase!=='aim';
function publicQuest(scene){
  const id=scene.questFeedback.guide?.primaryTarget;
  // Location-free goals can still announce their title. For a location, use
  // the field's filtered mark, including known sites outside the camera.
  return !id||scene.questPrimary?.mark.id===id;
}

export function canRecallQuest(app,now=performance.now()){
  const {scene,engine}=app;
  if(app.screen!=='battle'||!scene?.questFeedback||!engine?.active||busyQuest(engine.b)||blockedQuest(app)||
    questFeedbackLevel(app.profile.settings.questFeedback)==='off'||!scene.questFeedback.canRecall(now)||!publicQuest(scene))return false;
  // A stance or actor change can precede the next field projection.
  const unit=scene.questFeedback.guide.primaryTarget&&scene.questPrimary?.mark.unit;
  return !unit||!unit.dead&&engine.playerSpiritVisible(unit);
}

export function recallQuest(app){
  const now=performance.now();
  if(!canRecallQuest(app,now))return false;
  app.scene.questCard?.removeAttribute('data-recall');
  return app.scene.questFeedback.recall(now);
}

export function tickQuestFeedback(scene,e,app,now,{paused,aiming,charging}){
  const feedback=scene.questFeedback;
  if(!feedback||app?.scene!==scene)return;
  const settings=app.profile.settings;
  const level=questFeedbackLevel(settings.questFeedback);
  const contrast=settings.questContrast===true||(scene.questContrastMedia??=matchMedia('(prefers-contrast: more), (forced-colors: active)')).matches;
  const card=scene.questCard;
  if(card&&scene.questHighContrast!==contrast){
    scene.questHighContrast=contrast;
    card.classList.toggle('quest-high-contrast',contrast);
  }
  const blocked=paused||blockedQuest(app);
  const busy=busyQuest(e.b);
  const banter=scene.questBanter??=document.getElementById('banter');
  const quiet=aiming||charging||busy||banter?.hidden===false;
  const reduced=scene.reducedMotion.matches;
  const publicTarget=publicQuest(scene);
  const active=feedback.pending||feedback.requested||feedback.active||feedback.sounding
    ?feedback.frame(now,{blocked,busy,quiet,publicTarget,level,reduced,
      play:(kind,gain)=>app.audio?.skills?.quest(kind,gain),stop:()=>app.audio?.skills?.cancelQuest()})
    :null;
  if(card&&app.ui1?.desktop)card.toggleAttribute('data-recall',!blocked&&app.ui1.battle.hasAttribute('data-keys')&&canRecallQuest(app,now));
  scene.questResonance=active&&active.id===scene.missionGuide?.id?active:null;
  scene.questWisps=null;
  if(scene.questResonance?.flash&&level==='full'&&!reduced&&!quiet&&scene.questBearing&&active.kind==='recall'&&now-active.start<780){
    scene.questWisps={direction:scene.questBearing,age:Math.max(190,now-active.start)};
  }
  const notice=scene.questNotice;
  if(!card||!notice)return;
  const kind=active?.kind??'';
  const animate=!!(active?.flash&&!reduced&&!quiet&&level==='full');
  if(scene.questNoticeMotion!==animate){
    scene.questNoticeMotion=animate;
    card.toggleAttribute('data-motion',animate);
  }
  // A manual recall without a map mark needs a visible result even in quiet aim.
  const display=quiet&&(kind!=='recall'||feedback.guide?.primaryTarget||busy)?'':kind;
  if((card.dataset.feedback??'')!==display||scene.questNoticeGoal!==active?.id){
    scene.questNoticeGoal=active?.id;
    if(display)card.dataset.feedback=display;
    else delete card.dataset.feedback;
    const title=feedback.guide?.title??'';
    const text=!display?'':display==='unblocked'?'차단 해소':
      title.length>16?'새 목표 확인':title;
    if(notice.textContent!==text)notice.textContent=text;
    notice.hidden=!text;
  }
}
