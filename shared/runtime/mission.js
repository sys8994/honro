(function(G){'use strict';
const FINALE_TURNS=6,FINALE_CAP=36,FINALE_LEVEL=11,WATER_RITUAL_CLASS='mage';
const MAP3_FINALE=[
 [0,[['finale-west',0,4,'west'],['finale-east',0,4,'east']]],
 [1,[['finale-lower',0,6,'south']]],
 [3,[['finale-high',0,4,'high'],['finale-east',4,6,'east']]],
 [5,[['finale-tail',0,3,'south']]],
];
// PACE 2: every authored wave arrives whole. The finale crowd is bounded by
// authoring (23 reinforcements over the six turns), not by a living-count
// cap that silently dropped late waves while far, idle groups survived.
// The event line names only the groups that actually entered the field.
const MAP3_FINALE_LINES={
 'finale-west':'서쪽 받이진 길로 짐승이 의식으로 달려든다.',
 'finale-east':'동쪽 마당 위로 까마귀가 몰려온다.',
 'finale-east:3':'박쥐가 동쪽 마당에서 날아든다.',
 'finale-lower':'동쪽 받이진 쪽에서 새로운 무리가 의식으로 달려든다.',
 'finale-high':'까마귀 떼가 의식 위로 내려앉으려 한다.',
 'finale-tail':'동쪽 마당 끝, 아랫길로 내려가는 어귀를 짐승들이 막아섰다.'
};
const waveSlot=u=>u.honroContributionId?.match(/^wave:(.+)\/\d+:\d+$/)?.[1];
function map3Rush(app,index){
 const e=app.engine,b=e.b,hs=b.honroState;
 const wave=MAP3_FINALE.find(([due])=>due<=index&&!(hs.finaleWaves||[]).some(row=>row.index===due));
 if(!wave)return true;
 const [due,groups]=wave;
 const actions=groups.flatMap(([slot,start,end,source])=>G.HonroTopview.map3SpawnActions(slot)
   .slice(start,end).map(a=>({...a,source,requireFlightClearance:true})));
 const before=new Set(b.units.map(u=>u.id));
 if(actions.length&&G.HonroAllies.execute(app,{type:'multi',actions})===false)return false;
 const units=b.units.filter(u=>!before.has(u.id));
 // Duties come from monster-behavior assignment: assault Sodan, harass from
 // the air, or hold the head of the lower road for the withdrawal.
 units.forEach(u=>{if(u.tvBehavior?.mission!=='defend')u.aggroUntil=b.round+10;else delete u.aggroUntil;});
 const slots=[...new Set(units.map(waveSlot).filter(Boolean))];
 hs.finaleWaves??=[];
 hs.finaleWaves.push({index:due,round:b.round,units:units.map(u=>u.id),sources:slots});
 if(!units.length)return true;
 for(const slot of slots){
  const first=units.find(u=>waveSlot(u)===slot);
  e.fx('ring',first.x,first.y-45,'#b85e5b',90);
 }
 app.event(slots.map(slot=>MAP3_FINALE_LINES[slot+':'+due]??MAP3_FINALE_LINES[slot]).filter(Boolean).join(' ')||'새로운 무리가 들어온다.');
 return true;
}
function finaleSites(b){const a=b.honroMapAnchors||{},site=(id,key,fraction,label)=>{const p=a[key]||{x:b.width*fraction};return{id,label,x:p.x,y:G.HonroWorld.top(b,p.x,p.y,p.support),support:p.support};};return[site('west','westHall',.33,'서쪽 전각'),site('east','eastHall',.71,'동쪽 전각')];}
function ritualPosition(b,sodan){const a=b.honroMapAnchors?.ritual||{x:b.width*.5,y:sodan.spawnY||sodan.y};return G.HonroTerrain.place(b,sodan,{x:a.x,y:G.HonroWorld.top(b,a.x,a.y,a.support),flying:false,maxDistance:160,clearance:12});}
function channeler(b,sodan,position,fraction){const C=G.HONRO_CORE,h=structuredClone(b.heroes.occultist),level=Math.floor(G.HonroProgression.plan(10).entryLevel);h.xp=Math.max(h.xp,C.xpAtLevel(level));C.autoTrain(h,'occultist');sodan.loadout=C.knownSkills(h,'occultist').filter(id=>!C.SKILLS[id].passive).slice(0,4);C.applyHero(sodan,h,true);
 Object.assign(sodan,position,{name:'소단',side:2,spiritSight:true,honroAlly:true,honroCivilian:false,allyRole:'channeler',fixed:true,acted:true,vx:0,vy:0,shield:0,hp:Math.max(1,Math.round(sodan.maxHp*fraction))});delete sodan.moveTarget;delete sodan.aiMove;sodan.airborne=sodan.jumping=false;
 Object.assign(b.honroState,{finaleAnchor:position,finaleRevision:2,finaleSites:finaleSites(b)});
}
function rush(app,index){const e=app.engine,b=e.b,hs=b.honroState,boss=e.unit('boss'),space=Math.max(0,FINALE_CAP-e.alive(1).length),n=Math.min(index===0?8:6,space);if(b.tvMap3||b.tvCteCampaign)return map3Rush(app,index);if(!n)return index>0;
 const before=new Set(b.units.map(u=>u.id)),sites=hs.finaleSites||finaleSites(b),front=sites[index%2===0?1:0],rear=sites[index%2===0?0:1];
 const actions=[{type:'spawn',n:Math.ceil(n*.5),kind:index%3===2?'boar':'hound',level:FINALE_LEVEL,site:front},{type:'spawn',n:Math.floor(n*.5),kind:'crow',level:FINALE_LEVEL,site:rear}].filter(a=>a.n).map(a=>({...a,x:a.site.x,y:a.site.y,support:a.site.support,spacing:140,maxDistance:288,requireFlightClearance:a.kind==='crow'&&!b.honroCustom&&b.honroMap?.stage10LocationPaint?.revision===1,source:a.site.id,contributionSource:`finale:${index}:${a.site.id}`}));
 if(G.HonroAllies.execute(app,{type:'multi',actions})===false)return false;
 const units=b.units.filter(u=>!before.has(u.id));for(let i=0;i<units.length;i++){const u=units[i];u.aggroUntil=b.round+10;if(i%2===0){u.honroTargetId=boss.id;u.honroTargetUntil=b.round+10;}}
 hs.finaleSites=sites;hs.finaleWaves??=[];hs.finaleWaves.push({index,round:b.round,units:units.map(u=>u.id),sources:actions.map(a=>a.source)});for(const site of sites)e.fx('ring',site.x,site.y-45,'#b85e5b',90);app.event(`${front.label}에서 짐승, ${rear.label}에서 까마귀가 몰려온다 · ${index+1}차 습격`);return true;}
function finale(app){const e=app.engine,b=e.b,hs=b.honroState,sodan=e.unit('boss');if(!sodan||sodan.dead)return;
 if(!hs.sodanCoop){if(!app.actorBoundary||(hs.receivers||0)<2)return;
  if(G.HonroNarrativeRevision?.active(b)){if(!G.HonroNarrativeRevision.beforeCooperation(app))return;}else if(sodan.hp>sodan.maxHp*.42)return;
  const position=ritualPosition(b,sodan);if(!position)return;
  rush(app,0);
  hs.sodanBreach={units:hs.finaleWaves?.[0]?.units||[],round:b.round,source:'east'};hs.sodanCoop=true;hs.coopHold=0;hs.finaleLastEnemyEnd=b.teamEnds[1]+(b.side===1?1:0);hs.finaleWave=0;
  channeler(b,sodan,position,.8);e.fx('ring',sodan.x,sodan.y-12,'#deb56e',80);
  b.queue=(b.queue||[]).filter(id=>id!==sodan.id);
  const beforeCoop=l=>l[2]?.storyId?.includes('entry-follow-10-');hs.deferredStory=(hs.deferredStory||[]).filter(q=>!q.lines.some(beforeCoop));hs.storyQueue=(hs.storyQueue||[]).filter(l=>!beforeCoop(l));
  if(G.HonroNarrativeRevision?.active(b)){hs.sodanBinding.phase='protecting';app.sayLines(G.HonroStoryContent.cooperationDefense?.(b)||[]);}else app.sayLines(G.HONRO_NARRATIVE_V0?.cooperation||G.HonroStoryContent.cooperation(b));
 }
 // Old saves retain earned progress, but need six full enemy turns in total.
 if(hs.finaleRevision!==2){const position=ritualPosition(b,sodan);if(position)channeler(b,sodan,position,Math.min(1,sodan.hp/sodan.maxHp));}
 hs.finaleLastEnemyEnd??=b.teamEnds[1];hs.finaleWave??=hs.coopHold||0;hs.finaleDefenseTurns??=hs.coopHold||0;hs.finaleAnchor??={x:sodan.x,y:sodan.y};
 if(!G.HonroSodanWithdrawal.ready(b)){Object.assign(sodan,{...hs.finaleAnchor,side:2,honroAlly:true,allyRole:'channeler',fixed:true,vx:0,vy:0});delete sodan.moveTarget;delete sodan.aiMove;}
 if(!app.actorBoundary)return;
 if(b.teamEnds[1]>hs.finaleLastEnemyEnd){const delta=b.teamEnds[1]-hs.finaleLastEnemyEnd,previous=hs.coopHold||0;hs.finaleLastEnemyEnd=b.teamEnds[1];hs.finaleDefenseTurns+=delta;hs.coopHold=Math.min(FINALE_TURNS,hs.finaleDefenseTurns);if(previous<3&&hs.coopHold>=3)app.sayLines(G.HonroNarrativeRevision?.active(b)?G.HonroStoryContent.finaleMidpoint(b):G.HONRO_NARRATIVE_V0?.finaleMidpoint||G.HonroStoryContent.finaleMidpoint(b));}
 // An unusually early conversion must not leave empty rounds until the campaign pacing floor.
 if(hs.finaleDefenseTurns<FINALE_TURNS&&hs.finaleWave<hs.finaleDefenseTurns&&rush(app,hs.finaleDefenseTurns))hs.finaleWave=hs.finaleDefenseTurns;
}
function reinforceHold(app,boundary){
 const e=app.engine,b=e.b,hs=b.honroState,st=app.stage;
 if(!app.actorBoundary||b.side!==0||st.id===10||b.honroAct1SiteRevision===1||hs.lastHabitatRound===b.round)return;
 const O=G.HonroObjectives,objective=G.HonroTopview?.hasQuestPlan?.(b)?O.progressState(b,st,{ruleOnly:true}):O.state(b,st);
 const holding=st.objective==='defend'||objective.objectiveReady&&!objective.complete&&objective.settleRounds>0;
 if(!holding||objective.complete)return;
 const response=hs.habitatHold??={version:1,remaining:Math.max(0,(st.objective==='defend'?12:6)-(hs.habitatContributionWave||0)*3)};
 if(!response.remaining)return;
 const foes=e.combatEnemies().length,minimum=st.objective==='defend'?7:5;
 if(foes>=minimum||b.units.filter(u=>!u.honroObjectiveTarget).length>=68)return;
 const sites=(b.honroMarkers||[]).filter(m=>m.type==='hauntHabitat');if(!sites.length)return;
 // Alternate habitats and keep emergence away from the party's feet.
 const heroes=e.heroesAlive(),ranked=sites.map(site=>({site,distance:Math.min(...heroes.map(u=>Math.hypot(u.x-site.x,(u.y-site.y)*.6)))})).sort((a,c)=>c.distance-a.distance);
 const choices=ranked.filter(item=>item.distance>=400&&item.distance<=1600).sort((a,c)=>a.distance-c.distance);
 if(!choices.length)return;
 const serial=hs.actorTurnSerial||0;
 if(!response.warning){response.warning={serial,site:choices[0].site.id};app.event(`${choices[0].site.label}에서 기척이 다가온다. 다음 동행 행동 뒤 빈 진입로로 들어온다.`);return;}
 if(serial<=response.warning.serial)return;
 const ordered=[...choices.filter(q=>q.site.id===response.warning.site),...choices.filter(q=>q.site.id!==response.warning.site)];
 const n=Math.min(3,response.remaining,minimum-foes,68-b.units.filter(u=>!u.honroObjectiveTarget).length);
 for(const item of ordered){const site=item.site;
  for(let count=n;count>=1;count--){
   const spawned=G.HonroAllies.execute(app,{type:'spawn',n:count,kind:site.kind,level:site.level,x:site.x,y:site.y,support:site.support,spacing:110,maxDistance:260,clearance:100,source:site.id,contributionSource:`habitat:${st.objective}:${hs.habitatContributionWave||0}`});
   if(spawned===false)continue;
   hs.habitatContributionWave=(hs.habitatContributionWave||0)+1;response.remaining-=count;delete response.warning;hs.lastHabitatRound=b.round;
   e.fx('ring',site.x,site.y-28,'#a46f73',56);app.event(`${site.label}에서 들린 짐승이 나타났다.`);return;
  }
 }
}
function tick(app,dt){
 const e=app.engine;if(!e||app.training)return;
 if(G.HonroAct5?.active(e.b)){G.HonroAct5.tick(app,dt);return;}
 if(e.b.honroCustom){G.HonroAuthored.tick(app,dt);return;}
 if(G.HonroAct2?.active(e.b)){G.HonroAct2.tick(app,dt);return;}
 if(G.HonroAct3?.active(e.b)){G.HonroAct3.tick(app,dt);return;}
 const b=e.b,st=app.stage,hs=b.honroState,heroes=e.heroesAlive();if(b.phase==='won')G.HonroObjectiveContributions?.beforeComplete(b,st);if(!hs||!heroes.length||['won','lost'].includes(b.phase))return;
 if(st.id===7&&(hs.rescuedCount||0)>=3){const instruction=l=>l[2]?.storyId?.includes('entry-follow-7-');hs.deferredStory=(hs.deferredStory||[]).filter(q=>!q.lines.some(instruction));hs.storyQueue=(hs.storyQueue||[]).filter(l=>!instruction(l));}
 const lead=heroes.reduce((a,c)=>a.x>c.x?a:c),height=Math.min(...heroes.map(h=>h.y)),boundary=b.phase==='transition'&&!b.projectiles.length&&!e.settleBusy();
 for(const m of b.honroMarkers||[]){
   if(m.action==='rescue'&&!m.collected){const target=e.unit(m.target);G.HonroObjectiveContributions?.approach(b,m.id,heroes,target,220,!!target&&!e.alive(1).some(v=>Math.abs(v.y-target.y)<=150&&Math.hypot(v.x-target.x,(v.y-target.y)*.75)<=220));}
   const distance=m.type==='sector'?430:m.type==='relic'?155:180;
   if(heroes.some(u=>Math.hypot(u.x-m.x,(u.y-m.y)*(m.type==='sector'?.6:1))<distance))m.honroPending=true;
   if(!m.honroPending)continue;
   if(m.type==='sector'&&!hs.flags['sector-'+m.sector]){hs.flags['sector-'+m.sector]=true;app.event(m.label);}
   // Approaching the finite supply point is sufficient, even during combat.
   if(m.type==='rest'&&!m.collected){
     m.collected=true;for(const u of G.HonroAllies.coalition(e)){const hpBefore=u.hp,focusBefore=u.focus;u.hp=Math.min(u.maxHp,u.hp+Math.round(u.maxHp*.30));G.HonroClearReport?.heal(b,u,'',u.hp-hpBefore,'environment:supply');G.HonroProgression.recordHeal(b,u,'',u.hp-hpBefore);if(!u.honroCivilian)u.focus=Math.min(u.maxFocus,u.focus+Math.round(u.maxFocus*.40));if(u.hp>hpBefore||u.focus>focusBefore)e.fx('ring',u.x,u.y-u.h*.5,'#a9b892',40);}e.emit('sound',{name:'heal'});
   }
   if(m.type==='relic'&&!m.collected){m.collected=true;app.event('길에 남은 기록을 주웠다.',{kind:'narration',source:'relic-found'});}
 }
 // Once started, only leaving the array (or losing the holder) releases it.
 // grounded() includes velocity: a small hit used to cancel it before any movement.
 if(st.id===5){const ritual=hs.ritual,veil=G.HonroQuestTargets.records(b).find(t=>t.id==='waterfall-veil'),cleat=G.HonroQuestTargets.records(b).find(t=>t.id==='cliff-cleat'),marker=b.honroMarkers.find(m=>m.id==='receiver-5'),holder=ritual?.holderId?e.unit(ritual.holderId):null;const valid=!!ritual?.active&&!!holder&&!holder.dead&&holder.hp>0&&holder.cls===WATER_RITUAL_CLASS&&!!marker&&Math.abs(holder.x-marker.x)<=125&&Math.abs(holder.y-marker.y)<=80&&(!(b.tvMap3||b.tvCteCampaign)||G.HonroTopview.atGroundSite(b,holder,marker,150));if(cleat?.broken){if(ritual)ritual.active=false;hs.waterfallSight=true;if(veil&&!G.HonroStage5Waterfall?.active(b)&&!veil.broken){veil.broken=true;b.sceneVersion++;}if(marker)marker.collected=true;}else if(valid){hs.waterfallSight=true;if(veil&&!G.HonroStage5Waterfall?.active(b)&&!veil.broken){veil.broken=true;b.sceneVersion++;}}else{if(ritual?.active){ritual.active=false;app.event(G.HonroStage5Waterfall?.active(b)?'담허가 물길진에서 벗어나 물길이 닫혔다.':'담허가 받이진에서 벗어나 물틈이 다시 닫혔다.',{kind:'narration',source:'ritual-released'});}hs.waterfallSight=false;if(veil?.broken&&!G.HonroStage5Waterfall?.active(b)){veil.broken=false;b.sceneVersion++;}}G.HonroStage5WaterGeometry?.setOpen(b,!!hs.waterfallSight);}
 const obj=e.unit('objective');
 if(st.objective==='rescue'&&obj&&!obj.dead){
   const contact=u=>b.tvMap3||b.tvCteCampaign?G.HonroTopview.atGroundSite(b,u,{x:obj.x,y:obj.y-obj.h/2},205,obj):Math.hypot(u.x-obj.x,u.y-obj.y)<205;
   if(!hs.rescued&&heroes.some(contact))hs.rescuePending=true;
   if(hs.rescuePending&&!hs.rescued){const rescuer=heroes.find(contact);if(rescuer)G.HonroObjectiveContributions?.interact(b,'rescue-carrier',rescuer);hs.rescued=true;
    // Stage 6 (2026-12-16): Nowi takes the front shafts. The litter is hauled, never self-propelled.
    const bearer=b.honroTopview&&st.id===6&&e.unit('ally-ropeguard');
    if(bearer&&!bearer.dead&&bearer.hp>0){bearer.allyOriginalRole??=bearer.allyRole;bearer.allyRole='porter';app.event('노위가 들것 앞채를 쥐고 일어섰다. 운반대가 일행을 따라 움직인다.',{kind:'narration',source:'refugee-following'});}
    else app.event('뒤처진 피란민이 일행을 따라오기 시작한다.',{kind:'narration',source:'refugee-following'});}
   if(hs.rescued&&b.honroTopview&&b.phase!=='ally'){G.HonroTopview.guideCarrier(e,obj,heroes,dt);}
   else if(hs.rescued&&b.honroTopview&&st.id===6)G.HonroTopview.towLitter?.(e);
   else if(!b.honroTopview&&hs.rescued&&lead.x>obj.x+65&&b.phase!=='ally'){const before={x:obj.x,y:obj.y},exit=b.honroMarkers.find(m=>m.type==='exit')||b.honroMapAnchors?.exit||{x:b.width-130,y:obj.y};obj.x+=Math.min(dt*360,lead.x-obj.x-60);obj.y=G.HonroWorld.top(b,obj.x,obj.y);G.HonroObjectiveContributions?.escort(b,'rescue-carrier',obj,{x:exit.x-140,y:exit.y},[lead],before,0);}
 }
 if(boundary&&b.side===0&&hs.lastRitualRound!==b.round){
   hs.lastRitualRound=b.round;hs.lastRound=b.round;
   if(st.objective==='ritual'){const k=heroes.find(u=>u.cls==='knight'),altar=b.honroMarkers.find(m=>m.type==='shrine');if(k&&altar&&!G.HonroQuestTargets.records(b).some(t=>t.honroSeal&&!t.broken)&&Math.hypot(k.x-altar.x,k.y-altar.y)<330){hs.hold++;app.event(hs.hold>=st.holdRounds?'왕문이 열렸다.':'왕문 의식 · '+hs.hold+'/'+st.holdRounds,hs.hold>=st.holdRounds?{kind:'narration',source:'royal-gate-open'}:{});}}
 }
 const progress=st.objective==='overwatch'?((b.tvMap3||b.tvCteCampaign)?obj?.tvConvoyStep||0:obj?.x||0):st.objective==='escort'?Math.max(lead.x,obj?.x||0):lead.x;
 G.HonroEncounters.update(app,dt,{progress,height,broken:G.HonroQuestTargets.records(b).filter(t=>t.honroSeal&&t.broken).length,collected:b.honroMarkers.filter(m=>m.type==='relic'&&m.collected).length});
 reinforceHold(app,boundary);
 // Stage 2: once both scripted waves have arrived, a road with no foe near the bier is clear; ridge stragglers no longer stall the procession.
 const roadClear=st.objective==='overwatch'&&b.honroTopview&&b.tvCteCampaign&&st.id===2&&obj&&['road-pressure','sniper-seen'].every(id=>hs.flags?.['event:'+id])&&!!G.HonroTopview.convoyRoadClear?.(e,obj);
 if(st.objective==='overwatch'&&obj&&!obj.dead&&(roadClear||!e.alive(1).length&&!G.HonroEncounters.pending(b))&&!b.projectiles.length){if(b.honroTopview)G.HonroTopview.escortAdvance(e,obj,dt*(roadClear?320:180));else{obj.x=Math.min(b.honroEscortGoalX,obj.x+dt*180);obj.y=G.HonroWorld.top(b,obj.x,obj.y);}}
 if(st.id===10){finale(app);G.HonroSodanWithdrawal.tick(app,dt);}
 if(st.objective==='arrival'&&G.HonroObjectives.woodcutterHeard(b)){const exit=G.HonroTopview?.questArrival?.(b)||b.honroMarkers.find(m=>m.type==='exit')||b.honroMapAnchors?.exit||{x:b.width-180},atExit=u=>b.honroTopview?G.HonroTopview.atExit(b,u,exit):u.x>=exit.x-120,arrived=heroes.filter(atExit);if(arrived.length)G.HonroObjectiveContributions?.arrive(b,'arrival',[arrived.find(u=>u.id===b.active)||arrived[0]],atExit);}
 G.HonroObjectiveContributions?.observe(b,heroes);
 app.checkMission(e);
}
G.HonroMission={tick,finale,finaleSites,FINALE_TURNS,FINALE_CAP,WATER_RITUAL_CLASS,reinforceHold};
})(globalThis);
