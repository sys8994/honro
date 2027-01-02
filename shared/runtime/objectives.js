(function(G){'use strict';
const durability=t=>Number.isFinite(t?.hp)?Math.max(0,Math.ceil(t.hp))+(Number.isFinite(t.maxHp)&&t.maxHp>0?'/'+Math.ceil(t.maxHp):''):'';
const oldSettlement=(b,st)=>({seals:1,rescue3:2,bierboss:b.honroNarrativeRevision===1?0:1,prepare:b.honroNarrativeRevision===1?0:2})[st.objective]||0;
function settlement(b,st){
 const hs=b.honroState||{},old=oldSettlement(b,st),rounds=old===1?2:old,h=hs.objectiveSettlement;
 if(h?.version===1)return{rounds,progress:Math.min(rounds,h.progress+Math.max(0,(b.teamEnds?.[1]||0)-h.enemyEnd)),preserved:!!h.preserved};
 const elapsed=hs.objectiveReadyRound===undefined?0:Math.max(0,b.round-hs.objectiveReadyRound);
 return{rounds,progress:Math.min(old,elapsed),preserved:old>0&&elapsed>=old};
}
function updateSettlement(b,st,ready){
 const hs=b.honroState;if(!hs)return;
 if(!ready){delete hs.objectiveReadyRound;delete hs.objectiveSettlement;return;}
 const s=settlement(b,st);hs.objectiveReadyRound??=b.round;
 if(!s.rounds)return;
 const h=hs.objectiveSettlement;
 // A phase already in progress at completion is not a complete defence interval.
 const enemyEnd=(b.teamEnds?.[1]||0)+(b.side===1&&b.phase!=='transition'?1:0);
 if(h?.version!==1)hs.objectiveSettlement={version:1,progress:s.progress,preserved:s.preserved,enemyEnd};
 else {h.progress=s.progress;h.enemyEnd=Math.max(h.enemyEnd,b.teamEnds?.[1]||0);}
}
// Rescue follows its referenced person in this battle, never its old authoring
// point. Keep the original marker for collection/progress writes and saved maps.
function interactionTarget(b,m){
 if(G.HonroAct3?.active(b)&&m?.action==='act3')return G.HonroAct3.interactionTarget(b,m);
 if(m?.action==='act2'&&G.HonroAct2Journey?.active(b))return G.HonroAct2Journey.target(b,m);
 if(m?.action!=='rescue')return m;
 if(m.collected||!b?.honroMarkers?.includes(m))return null;
 const u=b.units?.find(u=>u.id===m.target);
 return u&&!u.dead&&u.hp>0&&!u.honroResolved&&Number.isFinite(u.x)&&Number.isFinite(u.y)?u:null;
}
function rescueGuards(b,m){
 if(b?.honroAct1SiteRevision!==1||b.honroStage!==7||!m?.rescueGuards?.length)return [];
 const target=interactionTarget(b,m);
 if(!target)return [];
 return b.units.filter(u=>m.rescueGuards.includes(u.id)&&u.side===1&&!u.dead&&u.hp>0&&!u.eaterCapturedBy&&
  !u.honroSubdued&&!u.stun&&u.stunnedRound!==b.round&&(u.stunUntil||0)<=b.round&&
  (b.tvCteCampaign?Math.hypot(u.x-target.x,u.y-target.y)<=560:Math.abs(u.y-target.y)<=190&&Math.abs(u.x-target.x)<=680)&&(!(b.tvMap3||b.tvCteCampaign)||G.HonroTopview.rescueGuardOnShelf(b,u,target)));
}
// Those the next scene needs where they are, who could not get out of the way.
function inCare(b,st,obj){
 if(st.objective==='overwatch'||st.objective==='rescue')return obj?[obj]:[];
 if(st.objective==='defend')return b.units.filter(u=>u.tvRefuge);
 if(st.objective==='ledger')return [G.HonroTopview?.ledgerAlly?.(b)].filter(Boolean);
 if(st.objective==='rescue3')return (b.honroMarkers||[]).filter(m=>m.action==='rescue').map(m=>b.units.find(u=>u.id===m.target)).filter(Boolean);
 return [];
}
const requiresWoodcutter=b=>b?.tvCteCampaign&&b.honroStage===1;
const woodcutterHeard=b=>!requiresWoodcutter(b)||b.honroState?.completedStory?.[G.HonroTopview?.questWitnessReceipt?.(b)??'act1-v6:event-1-witness']===true;
function rawState(b,st,{readOnly=false,ruleOnly=false}={}){
 if(b.honroCustom)return G.HonroAuthored.objectiveState(b);
 if(G.HonroAct5?.active(b))return G.HonroAct5.state(b);
 if(G.HonroAct2?.active(b))return G.HonroAct2.state(b);
 if(G.HonroAct3?.active(b))return G.HonroAct3.state(b);
 const hs=b.honroState||{},markers=b.honroMarkers||[],heroes=b.units.filter(u=>u.side===0&&!u.summoned&&!u.dead&&u.hp>0),obj=b.units.find(u=>u.id==='objective'),boss=b.units.find(u=>u.id==='boss'),seals=G.HonroQuestTargets.records(b).filter(t=>t.honroSeal),left=seals.filter(t=>!t.broken),foes=b.units.filter(u=>u.side===1&&!u.honroObjectiveTarget&&u.summonKind!=='eater'&&!u.dead&&u.hp>0),pending=!ruleOnly&&G.HonroEncounters.pending(b);const all=[];const add=(kind,id,x,y,label,extra={})=>{const t={kind,id,x,y,label,...extra};all.push(t);return t;};
 let withdrawal;
 const binding=b.honroNarrativeRevision===1&&st.id===10&&G.HonroQuestTargets.records(b).find(t=>t.id==='sodan-binding');
 if(!ruleOnly){
 seals.forEach((t,i)=>add('seal',t.id,t.x+t.w/2,t.y,st.id===5?'절벽 고리쇠 · '+durability(t):st.id===8?`상여 결박 ${i+1} · 공격`:`매듭 ${i+1} · 공격`,{done:!!t.broken,box:t}));
 if(obj&&!obj.dead)add('objective',obj.id,obj.x,obj.y-obj.h,st.objective==='rescue'&&!hs.rescued?'부상자 들것 · 가까이 이동':`${obj.name} · 보호`,{unitId:obj.id});
if(binding&&!hs.sodanCoop)add('binding',binding.id,binding.x+binding.w/2,binding.y,'바깥 주박 · '+durability(binding),{done:!!binding.broken,box:binding});
 if(boss&&!boss.dead&&(!binding||hs.sodanCoop))add('boss',boss.id,boss.x,boss.y-boss.h,st.id===10?(hs.sodanCoop?'소단 · 혼매듭 의식 보호':'소단의 주박 · 비살상 제압'):'빈 상여 · 제압',{unitId:boss.id});for(const u of b.units.filter(u=>u.honroMidboss&&!u.dead&&u.id!=='boss'))add('midboss',u.id,u.x,u.y-u.h,`${u.name} · 중간 우두머리`,{unitId:u.id});
 for(const m of markers){if(m.collected)continue;if(m.type==='ledger')add('interact',m.id,m.x,m.y,'홍만의 장부 · 상호작용');if(m.type==='receiver')add('interact',m.id,m.x,m.y,`${m.label} · ${m.action==='ritual'?(hs.ritual?.active?'의식 유지 중 · 이탈 시 해제':'담허로 의식 시작'):'받이진 설치'}`);if(m.type==='resident'){
  const target=interactionTarget(b,m),guards=rescueGuards(b,m);
  if(target)add('interact',m.id,target.x,target.y-(target===m?0:target.h||0),`${m.label} · ${guards.length?'곁의 차단병 '+guards.length+'기 제압':'구조'}`,target===m?{}:{unitId:target.id});
 }}
 }
 // The saved/live map owns the exit. Content dimensions can belong to an older map.
 const exit=G.HonroTopview?.questArrival?.(b)||markers.find(m=>m.type==='exit'),exitX=(st.objective==='overwatch'?b.honroEscortGoalX:undefined)??exit?.x??b.honroMapAnchors?.exit?.x??b.width-(st.objective==='overwatch'?290:st.objective==='rescue'?130:180);
 const fixedExit=st.objective==='overwatch'&&b.honroTopview?b.honroMapAnchors?.exit:exit;
 if(!ruleOnly&&['arrival','rescue','overwatch'].includes(st.objective))add('exit',fixedExit?.id||'mission-exit',fixedExit?.x??exitX,fixedExit?.y??G.HonroWorld.top(b,exitX,obj?.y),st.objective==='overwatch'?'상여 도착 지점':'도착 지점');
 let complete=false,summary=st.goal,kinds=[],litterArrived=false;
 switch(st.objective){
  case'arrival':{
   const heard=woodcutterHeard(b),witness=b.honroEvents?.find(e=>e.id==='witness')?.when?.region??b.honroMapAnchors?.witness;
   if(!ruleOnly&&!heard&&witness)add('witness','witness',witness.x,witness.y,'나무꾼');
   complete=heard&&heroes.some(u=>b.honroTopview?G.HonroTopview.atExit(b,u,exit):u.x>=exitX-120);
   summary=requiresWoodcutter(b)?heard?'고개를 넘어 장례 행렬을 찾아 나선다':'나무꾼을 찾는다':'연목 나루 방향 · 고개 끝까지 이동';
   kinds=[heard?'exit':'witness'];break;
  }
  case'overwatch':complete=!!obj&&(b.honroTopview?G.HonroTopview.atExit(b,obj,b.honroMapAnchors.exit):obj.x>=exitX);summary=`상여 엄호 · 적 ${foes.length}명${pending?' / 뒤따르는 기척 있음':''}`;kinds=['objective','exit'];break;
  case'ledger':if(hs.ledger){const w=withdrawal=G.HonroTopview?.ledgerWithdrawal?.(b)||{inside:0,total:heroes.length,threats:foes};complete=w.total>0&&w.inside===w.total&&!w.threats.length;summary=`장부를 지켜 휘겸 곁으로 철수 · ${w.inside}/${w.total}명${w.threats.length?' · 추격 적 '+w.threats.length+'명':''}`;if(!ruleOnly&&w.actor)add('exit','ledger-rally',w.actor.x,w.actor.y-w.actor.h/2,'휘겸 · 철수 지점',{unitId:w.actor.id,arrivalRadius:w.radius});kinds=['exit'];break;}complete=false;summary=b.units.some(u=>u.honroMidboss&&!u.dead)?'나루장승을 경계하며 움막의 장부 찾기':'나루 움막의 장부를 찾기';kinds=hs.ledger?[]:b.honroAct1SiteRevision===1?['interact']:['interact','midboss'];break;
  case'defend':{const walk=G.HonroTopview?.refuge?.(b);if(walk){complete=walk.safe===walk.total;summary=`피란민 대피 · ${walk.safe}/${walk.total}명`;kinds=walk.inside?['objective']:[];break;}
   const rounds=Math.max(1,(st.holdRounds||6)-1);complete=b.round>=rounds+1;summary=`피란민 통로 보호 · ${Math.min(rounds,b.round-1)}/${rounds}턴`;kinds=['objective'];break;}
  case'seals':complete=!left.length;summary=left.length?(st.id===5?(hs.ritual?.active?'물틈이 열렸다 · 고리쇠 내구도 '+durability(left[0]):'담허로 받이진에 접근 · 의식 한 번 시작'):'받이진을 지키며 절벽 틈 고리쇠 파괴'):'고리쇠 파괴 완료 · 물길 안정화';kinds=left.length?(st.id===5&&!hs.ritual?.active?['interact']:['seal']):[];break;
  case'rescue':{const mid=b.units.find(u=>u.honroMidboss&&!u.dead);const engine=G.HonroApp?.engine;
   litterArrived=!!hs.rescued&&!!obj&&(b.honroTopview?
     (b.honroStage===6&&engine?.b===b&&G.HonroTopview.litterArrived?
       (readOnly?G.HonroTopview.litterArrived(engine,obj,G.HonroTopview.currentLitterHauler(engine)):G.HonroTopview.litterArrived(engine,obj)):
       G.HonroTopview.atExit(b,obj,exit||b.honroMapAnchors.exit)):obj.x>exitX-140);
   complete=litterArrived&&!mid;summary=mid?'부러진 교각귀를 제압해 호송로 확보':hs.rescued?'부상자 들것을 쉼터까지 호송':'부상자 들것에 접근';kinds=mid?['midboss']:hs.rescued?['objective','exit']:['objective'];break;}
  case'rescue3':complete=(hs.rescuedCount||0)>=3;summary=`들린 주민 구조 · ${hs.rescuedCount||0}/3${foes.length?' · 주변 위협 '+foes.length+'명':''}`;kinds=(hs.rescuedCount||0)<3?['interact']:[];break;
  case'bierboss':complete=!left.length&&!!boss?.dead;summary=left.length?`빈 상여의 결박부터 파괴 · ${seals.length-left.length}/${seals.length}`:boss&&!boss.dead?'빈 상여 본체 제압':'빈 상여 제압 완료 · 원혼 수습';kinds=left.length?['seal']:boss&&!boss.dead?['boss']:[];break;
  case'prepare':complete=(hs.receivers||0)>=2;summary=`받이진 준비 · ${hs.receivers||0}/2${foes.length?' · 위협 '+foes.length+'명':''}`;kinds=(hs.receivers||0)<2?['interact']:[];break;
  case'sodan':complete=G.HonroSodanWithdrawal.complete(b);summary=!hs.sodanCoop?(binding?'바깥 주박을 약화하기':'소단의 주박을 비살상으로 낮추고 두 받이진 활성화'):`소단 보호 · 혼매듭 ${hs.coopHold||0}/6턴 · 적 ${foes.length}명`;kinds=!hs.sodanCoop?(binding?['binding']:['boss','interact']):['boss'];if(!ruleOnly&&G.HonroSodanWithdrawal.ready(b)){const W=G.HonroSodanWithdrawal,exit=W.destination(b),at=W.standing(b,exit),count=at.inside,near=at.threats.length;add('exit',exit.id,exit.x,exit.y,`${exit.label} · 대피 ${count}/4`);summary=complete?'네 사람 모두 동쪽 외문으로 대피 완료':`${exit.label} 돌파 ${count}/4${near?' · 가까운 적 '+near+'명':''} · 소단은 뒤따라옵니다`;kinds=['exit','boss'];}break;
  default:complete=!foes.length;
 }
 const objectiveReady=complete,minimumRound=1,s=settlement(b,st),settleRounds=s.rounds,
  // What follows is spoken on the spot, and its people must be left in peace for
  // it. Without the field (rules alone) the old settling turns stand in.
  near=objectiveReady&&st.objective!=='sodan'?G.HonroTopview?.huntersOf?.(b,inCare(b,st,obj),heroes.filter(u=>!u.enthrall))??null:null,
  stable=near?!near.length:settleRounds===0||s.preserved||s.progress>=settleRounds;
 complete=complete&&b.round>=minimumRound&&stable;
 if(objectiveReady&&settleRounds&&!stable&&!near)summary+=` · ${st.objective==='ledger'?'장부를 챙겨 철수':st.objective==='rescue3'?'구조한 주민 보호':'진과 주변 안정화'} ${s.progress}/${settleRounds}회 적 행동 종료`;
 const authored=G.HonroAuthored?.objectiveState(b);
 if(authored?.allTargets.length){complete=complete&&authored.complete;summary+=' · '+authored.summary;}
 const targets=all.filter(t=>kinds.includes(t.kind)&&!t.done);if(st.id===10&&G.HonroSodanWithdrawal.ready(b))targets.sort((a,c)=>Number(c.id==='sodan-safe-exit')-Number(a.id==='sodan-safe-exit'));
 return{complete,objectiveReady,threats:near||undefined,withdrawal,minimumRound,settleRounds,settlementProgress:s.progress,litterArrived,summary,targets:[...targets,...(authored?.targets||[])],allTargets:[...all,...(authored?.allTargets||[])]};
}
function protectedActors(b,st){
 const protectedUnits=[],objective=b.units.find(u=>u.id==='objective');
 // A gate is lost only with somebody still behind it.
 const walk=G.HonroTopview?.refuge?.(b);
 if(objective&&(!walk||walk.inside))protectedUnits.push({unit:objective,lost:!!objective.dead});
 if(st?.objective==='ledger'&&b.tvCteCampaign){
  const unit=G.HonroTopview.ledgerAlly(b);
  protectedUnits.push({unit,lost:!unit});
 }
 if(st?.objective==='rescue3'){
  const targets=new Set((b.honroMarkers||[]).filter(m=>m.action==='rescue').map(m=>m.target));
  for(const u of b.units)if(targets.has(u.id))protectedUnits.push({unit:u,lost:u.dead||u.hp<=0});
 }
 if(b.honroStage===10&&b.honroState?.sodanCoop){
  const sodan=b.units.find(u=>u.id==='boss');
  if(sodan)protectedUnits.push({unit:sodan,lost:sodan.dead||sodan.hp<=0});
 }
 return protectedUnits;
}
function needsRitualOwner(b,st){
 return !!b&&!b.honroCustom&&st?.id===5&&G.HonroQuestTargets.records(b).some(t=>t.id==='cliff-cleat'&&!t.broken)&&b.honroMarkers?.some(m=>m.action==='ritual');
}
function failure(b,st){
 if(G.HonroAct5?.active(b))return G.HonroAct5.failure(b);
 if(needsRitualOwner(b,st)&&!b.units.some(u=>u.side===0&&u.cls==='mage'&&!u.summoned&&!u.enthrall&&!u.dead&&u.hp>0))return G.HonroStage5Waterfall?.active(b)?'담허가 쓰러져 낙수를 비틀 수 없다. 이 장을 다시 시작하자.':'담허가 쓰러져 받이진을 이어갈 수 없다. 이 장을 다시 시작하자.';
 return null;
}
function state(b,st){
 const result=rawState(b,st,{readOnly:!!G.HonroTopview?.hasQuestPlan?.(b)});
 const guide=G.HonroTopview?.currentQuest?.(b,result);
 if(guide)return {...result,summary:guide.title,targets:guide.targets,currentInstruction:guide.title,currentObjectiveId:guide.id,
   visibleChecklist:[...guide.past,...guide.choices.map(q=>({id:q.id,text:q.title,current:q.id===guide.id}))],quest:guide};
 if(G.HonroAct5?.active(b))return result;
 const guided=G.HonroObjectiveGuide?.enhance(b,st,result)||result;
 const crossing=G.HonroStakeCrossing?.current(b);
 const jointInvestigation=G.HonroAct23V4Chapter25Reviewed?.active(b)||G.HonroAct23V4Chapter27Reviewed?.active(b);
 if(crossing&&guided.currentObjectiveId===crossing.markerId&&!jointInvestigation){
  guided.currentInstruction=G.HonroStakeCrossing.instruction(b)||guided.currentInstruction;
 }
 return guided;
}
const briefings={
 1:[],
 2:[['설오','행렬이 저 아래 길을 통과할 때까지 높은 놈부터 끊겠습니다.',{focus:'objective'}]],
 3:[['담허','장부는 움막 안에 있겠지. 먼저 길에 붙은 것부터 떼어내세.']],
 4:[],
 5:[],
 6:[['휘겸','들것은 내가 붙들겠소. 앞길을 열어주시오.',{focus:'objective'}]],
 7:[['안내','주민 곁으로 이동한 뒤 구조하세요.',{kind:'guide'}]],
 8:[],
 9:[],
 10:[]
};
function lines(app){const fallback=app.engine.heroesAlive()[0]?.name||'설오';return(briefings[app.stage.id]||[]).map(([who,text,meta])=>[app.canSpeak(who)?who:fallback,text,meta]);}
const guides={1:'고개 끝의 도착 지점으로 이동하세요. 적을 모두 처치할 필요는 없습니다.',2:'상여가 도착 지점에 닿도록 앞길을 엄호하세요. 길에서 떨어진 적은 남아도 됩니다.',3:'장부 곁에서 장부를 확인하세요. 확보한 뒤 추격을 떨쳐 내세요.',4:'문을 나온 피란민은 스스로 화톳불까지 걷고, 적이 가까우면 멈춥니다. 문 안에 사람이 남아 있는 동안 북문이 무너지지 않게 하세요.',5:'담허로 물길진에 들어가 물길을 비트세요. 진을 유지하는 동안 주박목을 파괴하고, 일행을 노리는 위협을 떨쳐 내세요.',6:'들것에 접근하고 교각귀를 제압한 뒤 도착 지점까지 호송하세요.',7:'세 주민 곁에서 구조하세요. 가까운 위협이 구조를 막을 수 있습니다. 모두 구한 뒤 주민을 노리는 위협을 떨쳐 내세요.',8:'결박을 끊고 빈 상여 본체를 제압한 뒤 일행을 노리는 위협을 떨쳐 내세요.',9:'두 받이진을 설치하고 일행을 노리는 위협을 떨쳐 내세요.',10:'두 받이진을 활성화하고 ‘소단의 주박’으로 표시된 대상을 공격하세요. 협력 전의 공격은 소단을 쓰러뜨리지 않고 주박을 약화시킵니다. 협력이 시작되면 소단을 향한 공격을 멈추세요. 소단은 혼매듭을 붙들어 이동·공격할 수 없습니다. 밀려드는 적을 막으며 최소 여섯 차례의 적 턴이 끝날 때까지 소단을 보호하세요. 여섯 턴 뒤 동행 셋을 동쪽 외문 너머로 이동시키세요. 소단은 스스로 따라옵니다. 네 사람이 모두 문을 통과해야 완료됩니다.'};
// Saved historical/custom maps may intentionally lack the new recovery root.
function guideFor(app){const b=app.engine?.b;if(G.HonroStage5Waterfall?.active(b))return G.HonroStage5Waterfall.guide;
 if(b&&requiresWoodcutter(b))return '나무꾼의 증언을 들은 뒤 고개 끝 능선까지 이동하세요.';let text=guides[app.stage.id];
 if(b?.honroAct1SiteRevision===1&&app.stage.id===3)return '홍만의 장부를 확인하세요. 확보한 뒤 추격을 떨쳐 내세요.';
 if(b?.honroAct1SiteRevision===1&&app.stage.id===7)return '덕수, 월이, 칠복 곁에서 구조하세요. 가까운 위협이 구조를 막을 수 있습니다. 모두 구한 뒤 주민을 노리는 위협을 떨쳐 내세요.';
if(b?.honroNarrativeRevision===1&&app.stage.id===8)return '상여채를 붙든 결박을 끊고 빈 상여를 제압하세요. 주변 적은 남아도 됩니다.';if(b?.honroNarrativeRevision===1&&app.stage.id===9)return '두 받이진을 설치해 소단이 붙든 힘을 나눠 받으세요.';if(b?.honroNarrativeRevision===1&&app.stage.id===10)return '사람과 떨어진 바깥 주박을 공격하세요. 소단이 맡긴 뒤에는 양쪽 전각에서 오는 적을 막아 여섯 턴 동안 의식을 지키세요. 그 뒤 동행 셋을 동쪽 외문 너머로 이동시키세요. 소단은 스스로 따라옵니다. 네 사람이 모두 문을 통과해야 완료됩니다.';if(app.stage.id===7&&b&&!G.HonroQuestTargets.records(b).some(t=>t.id==='root-reentry'&&!t.broken))text=text.replace('바닥으로 떨어졌다면 맨 왼쪽의 낮고 넓은 뿌리로 도약해 올라간 뒤 아랫가지로 한 번 더 도약하세요. ','');return text;}
const guideFocus=['witness','objective','interact','objective','interact','objective','interact','seal','interact','interact'];
function entry(app,options={}){if(G.HonroAct5?.active(app.engine.b))return G.HonroAct5.entry(app);G.HonroStoryFraming?.authorEntry(app.stage);const objective=state(app.engine.b,app.stage),short=objective.currentInstruction;
 if(app.stage.act>=2){const rows=(G.HonroAct2.active(app.engine.b)?G.HonroAct2:G.HonroAct3).entry(app,options),preparation=G.HonroStakeCrossing?.preparationLines(app.engine.b)||[];rows.splice(Math.max(0,rows.length-1),0,...preparation);return rows.map(row=>row[2]?.kind==='guide'?[row[0],short||row[1],row[2]]:row);}
 const n=(options.interlude===false?[]:(app.stage.narration||[])).slice(0,3).map((text,i)=>['서술',text,{kind:'narration',art:app.stage.narrationArt,paragraph:i+1,paragraphs:app.stage.narration.length}]);const story=app.stage.story||[],all=[...n,...story,...lines(app)],current=objective.quest,guide=['안내',short||guideFor(app),{kind:'guide',focus:current?.primaryTarget??guideFocus[app.stage.id-1],storyId:'guide-'+app.stage.id,storyTitle:app.stage.name+' · 길잡이'}],hs=app.engine?.b.honroState;
 if(hs&&!hs.entryScheduled){hs.entryScheduled=true;hs.deferredStory??=[];const beats=(app.stage.storyFollowups||[]).map(x=>x.slice());beats.forEach((lines,i)=>hs.deferredStory.push({round:2+i*2,lines:G.HonroStoryContent.scene('entry-follow-'+app.stage.id+'-'+i*5,app.stage.name+' · 길 위에서',lines)}));}
 // On the 3D field the goal stands on the screen from the first turn. A page that
 // reads it out, or a second closing line, would only hold back the player's hand.
 const field=G.HonroTopview?.world3d&&app.engine.b.mode==='campaign'&&app.engine.b.honroCanonical===true&&
  !app.engine.b.honroCustom&&!app.training&&app.engine.b.honroTopview===1&&app.engine.b.tvCteCampaign==='cte-act1';
 return field?[...n,...story]:[...all,guide];}
const displayGuide=text=>G.HonroActionPrompts?.text(text)??text;
function help(app){const quest=!app.training&&(app.scene?.missionGuide??G.HonroTopview?.questSnapshot?.(app));if(quest)return {quest};const s=app.training?{}:state(app.engine.b,app.stage);return{...s,summary:app.training?'적은 반격합니다 · 아군은 쓰러지지 않습니다':s.currentInstruction||s.summary,checklist:s.visibleChecklist||s.checklist,guide:displayGuide((!app.training&&G.HonroStage5Waterfall?.active(app.engine?.b)?G.HonroStage5Waterfall.guide:s.currentInstruction)|| (app.training?'기예를 선택하고 조준·이동·방어를 연습하세요.':app.engine.b.honroCustom?app.stage.goal:app.stage.act>=2?((G.HonroObjectiveRevision?.contentFor(app.engine.b,app.stage)||app.stage).guide||app.stage.goal):(guideFor(app)||app.stage.goal)))};}
function focus(app,kind){const s=state(app.engine.b,app.stage);return s.targets.find(t=>t.id===kind)||s.allTargets.find(t=>t.id===kind)||s.targets.find(t=>t.kind===kind)||s.allTargets.find(t=>t.kind===kind&&!t.done)||s.allTargets.find(t=>t.kind===kind);}
function questProgress(progress){
 if(!progress)return '';
 if(progress.unit==='라운드')return '남은 방어 라운드 '+(progress.max-progress.value);
 return progress.unit+' '+progress.value+'/'+progress.max;
}
function refreshQuest(app,guide){
 const {scene}=app,el=document.getElementById('objective-text');
 scene.missionGuide=guide;
 scene.missionTargets=app.dialogue?[]:guide.targets;
 G.HonroTopview?.observeQuestFeedback?.(app,guide);
 if(!el)return;
 if(scene.questSeal!==el){
  const header=el.closest('.battle-head');
  if(!header)return;
  header.classList.add('quest-header');
  const card=scene.questCard=document.createElement('div');
  card.className='quest-card';
  scene.questSeal=el;
  el.className='quest-seal';
  el.dataset.tooltip='목표 상세 보기';
  const ns='http://www.w3.org/2000/svg';
  const glyph=document.createElementNS(ns,'svg');
  glyph.setAttribute('viewBox','-1.2 -1.2 2.4 2.4');
  glyph.append(document.createElementNS(ns,'path'));
  glyph.setAttribute('aria-hidden','true');
  const count=document.createElement('small');
  count.setAttribute('aria-hidden','true');
  el.replaceChildren(glyph,count);
  const notice=scene.questNotice=document.createElement('span');
  notice.className='quest-feedback-notice';notice.setAttribute('role','status');notice.hidden=true;
  card.append(el,notice);header.append(card);
 }
 const hide=!!app.dialogue||!guide.id;
 if(el.hidden!==hide)el.hidden=hide;
 if(hide)return;
 const role=guide.feedbackRole??'protect';
 if(el.dataset.role!==role){
  el.dataset.role=role;
  el.firstElementChild.firstElementChild.setAttribute('d',guide.feedbackPath);
 }
 const p=guide.progress,blocked=guide.interaction?.blockers.length>0;
 const badge=blocked?'×':p?(p.unit==='라운드'?String(p.max-p.value):
  p.unit==='내구도'?Math.ceil(100*p.value/Math.max(1,p.max))+'%':p.value+'/'+p.max):'';
 const count=el.lastElementChild;
 if(count.textContent!==badge)count.textContent=badge;
 const state=blocked?'blocked':guide.interaction?.prompt?'ready':'normal';
 if(el.dataset.state!==state)el.dataset.state=state;
 const label=[guide.title,questProgress(p),blocked?'차단 중':guide.interaction?.prompt,'목표 상세 보기'].filter(Boolean).join(' · ');
 if(el.getAttribute('aria-label')!==label)el.setAttribute('aria-label',label);
 if(el.dataset.quest!==guide.id)el.dataset.quest=guide.id;
}
function refresh(app,candidates){if(!app.engine||app.training)return;const quest=G.HonroTopview?.questSnapshot?.(app,candidates);if(quest)return refreshQuest(app,quest);const s=state(app.engine.b,app.stage);app.scene.missionTargets=s.targets;const el=document.getElementById('objective-text');if(el){const text=s.currentInstruction||s.summary,label=text+' · 눌러서 지나온 목표 보기';if(el.textContent!==text)el.textContent=text;if(el.getAttribute('aria-label')!==label)el.setAttribute('aria-label',label);}const end=document.getElementById('objective-end-text');if(end){if(end.textContent)end.textContent='';if(!end.hidden)end.hidden=true;}}
function markerLift(b,t){return b?.honroNarrativeRevision===1&&!b.honroCustom&&b.honroStage===5&&t.id==='cliff-cleat'&&t.box&&!t.box.broken?12:t.box&&!t.box.broken?88:26;}
function objectiveEnemy(e,t){
 const u=e.unit(t.unitId||t.id);
 return u&&!u.dead&&u.hp>0&&!u.eaterCapturedBy?u:null;
}
function hostileBadge(c,x,y){
 c.beginPath();c.moveTo(x,y-4);c.lineTo(x+4,y);c.lineTo(x,y+4);c.lineTo(x-4,y);c.closePath();
 c.fillStyle='#142329';c.fill();c.strokeStyle='#f0cf85';c.lineWidth=1.5;c.stroke();
}
function draw(scene,e){
 let targets=scene.goalFocus?[scene.goalFocus]:scene.missionTargets;
 scene.missionDrawn=[];
 if(!targets?.length)return;
 const farewell=G.HonroStage19Farewell?.active(e.b),app=scene.storyFrame?.app||G.HonroApp;
 // The reader owns chapter19's speaker framing. Next-objective tags must not cover it.
 if((farewell||G.HonroAct23V4Reviewed?.active(e.b)||G.HonroAct23V4ReviewedChapters?.active(e.b))&&app?.engine?.b===e.b&&app.dialogue)return;
 const c=scene.ctx,{w,h,d}=scene.size(),z=scene.scale,cv=scene.canvas.getBoundingClientRect(),hud=document.querySelector('.honro-compact-hud')?.getBoundingClientRect();
 const top=110,bottom=Math.max(top+30,Math.min(h-24,(hud?.top??h)-cv.top-26)),mini=document.getElementById('minimap')?.getBoundingClientRect();
 // Parallel family steps need no remote hint while the current interaction is in view.
 if(farewell&&!scene.goalFocus){const t=targets[0],x=w/2+(t.x-scene.x)*z,y=h/2+(t.y-scene.y)*z;if(x>=0&&x<=w&&y>=0&&y<=h)return;}
 c.save();c.setTransform(d,0,0,d,0,0);c.font='600 12px sans-serif';c.textAlign='center';c.textBaseline='middle';
 if(!scene.goalFocus&&targets.some(t=>t.kind==='hostile')){
  let inView=false,remote=null;
  for(const t of targets){
   if(t.kind!=='hostile')continue;
   const u=objectiveEnemy(e,t);
   if(!u)continue;
   const height=G.HonroPartyPresentationHeight?.(u)??u.h;
   const tactical=z<=.42,bw=tactical?19:(u.honroFinalBoss?120:u.honroMidboss?96:u.boss?116:u.honroType==='bier'?85:u.honroAlly?49:52)*z;
   const x=w/2+(u.x-scene.x)*z;
   const y=h/2+(u.y-height*(!tactical&&u.elite&&u.side===1?1.12:1)-12-scene.y)*z+1;
   const badgeX=x-bw/2-7;
   const inMinimap=mini&&badgeX>=mini.left-cv.left-5&&badgeX<=mini.right-cv.left+5&&y>=mini.top-cv.top-5&&y<=mini.bottom-cv.top+5;
   const header=scene._cameraHeader;
   const underHeader=header&&badgeX>=header.left-5&&badgeX<=header.right+5&&y>=header.top-5&&y<=header.bottom+5;
   if(badgeX>5&&badgeX<w-5&&y>8&&y<bottom&&!inMinimap&&!underHeader){
    hostileBadge(c,badgeX,y);inView=true;
   }else if(!remote)remote={...t,x:u.x,y:u.y-height,label:'목표 적'};
  }
  targets=targets.filter(t=>t.kind!=='hostile');
  if(!inView&&remote)targets.push(remote);
 }
 let outside=0;const labels=[];
 for(const t of targets){
  const x=w/2+(t.x-scene.x)*z,y=h/2+(t.y-scene.y)*z,visible=farewell?x>=0&&x<=w&&y>=0&&y<=h:x>30&&x<w-30&&y>top&&y<bottom;
  const crowWarning=e.b.honroStage===8&&t.id==='stage8-settled-crows-warning';
  if(!visible&&!crowWarning&&outside++>0)continue;
  // Keep existing panel clearance elsewhere. The fresh iron ring has no HP
  // panel, so the arrow tip sits nine screen pixels above its real top edge.
  const lift=t.kind==='hostile'?12:markerLift(e.b,t);
  let px=Math.max(70,Math.min(w-70,x)),py=Math.max(top,Math.min(bottom,y-lift));
  const hold=G.HonroAct2.active(e.b)&&G.HonroAct2Art?.holdGuide(e.b,G.HonroAct2.current(e.b)),label=(visible?'':x<30?'왼쪽 · ':x>w-30?'오른쪽 · ':y<top?'위쪽 · ':'아래쪽 · ')+(hold?.id===t.id?hold.who+' · 수비 범위':t.label.split(' · ')[0]),width=Math.min(w-24,c.measureText(label).width+16);
  if(mini&&px+width/2>mini.left-cv.left&&py-33<mini.bottom-cv.top&&py+5>mini.top-cv.top){
   if(mini.bottom-cv.top+40<bottom)py=mini.bottom-cv.top+40;
   else px=Math.max(width/2+8,mini.left-cv.left-width/2-10);
  }
  if(G.HonroStage6DescentView){const q=G.HonroStage6DescentView.avoidObjective(scene,e,px,py,width);px=q.px;py=q.py;}
  // Only chapter23's secondary world tag: the pending equipment button is
  // independent of the minimap and can cover the label in short viewports.
  let hideLabel=false;
  if(e.b.honroStage===23&&!e.b.honroCustom){
   const button=document.getElementById('equipment-pending-battle'),style=button&&G.getComputedStyle?.(button),r=button&&!button.hidden&&style?.visibility!=='hidden'&&style?.display!=='none'?button.getBoundingClientRect():null;
   if(r?.width>0&&r.height>0){
    const box={left:r.left-cv.left,right:r.right-cv.left,top:r.top-cv.top,bottom:r.bottom-cv.top},clampX=x=>Math.max(width/2+6,Math.min(w-width/2-6,x)),hits=(x,y,q)=>x+width/2>q.left-4&&x-width/2<q.right+4&&y-13>q.top-4&&y-33<q.bottom+4;
    if(hits(clampX(px),py,box)){
     const m=mini&&{left:mini.left-cv.left,right:mini.right-cv.left,top:mini.top-cv.top,bottom:mini.bottom-cv.top};
     const q=[{x:px,y:box.bottom+41},{x:box.left-width/2-8,y:py},{x:box.right+width/2+8,y:py},{x:px,y:box.top+5}].map(q=>({x:clampX(q.x),y:q.y})).find(q=>q.y>=top&&q.y<=bottom&&!hits(q.x,q.y,box)&&(!m||!hits(q.x,q.y,m)));
     if(q){px=q.x;py=q.y;}else hideLabel=true; // Keep the arrow and the primary HUD objective when no label fits.
    }
   }
  }
  // Only Stage8's pending crow hint gets an additional edge slot. Existing
  // boss/objective labels keep their position; fit the added label around them.
  // The pending-equipment button is a separate HUD element; keep the hint clear of it too.
  if(crowWarning){const miniBox=mini?{x:mini.left-cv.left,y:mini.top-cv.top,w:mini.width,h:mini.height}:null,gear=document.getElementById?.('equipment-pending-battle'),gs=gear&&!gear.hidden&&G.getComputedStyle?.(gear),gr=gs&&gs.visibility!=='hidden'&&gs.display!=='none'?gear.getBoundingClientRect():null,gearBox=gr?.width>0&&gr.height>0?{x:gr.left-cv.left,y:gr.top-cv.top,w:gr.width,h:gr.height}:null,blocked=box=>[...labels,...(miniBox?[miniBox]:[]),...(gearBox?[gearBox]:[])].some(r=>box.x<r.x+r.w+6&&box.x+box.w+6>r.x&&box.y<r.y+r.h+6&&box.y+box.h+6>r.y);
   const original=py;for(const dy of [0,-42,42,-84,84,126,168]){const y=Math.max(top,Math.min(bottom,original+dy)),x=Math.max(width/2+6,Math.min(w-width/2-6,px));if(!blocked({x:x-width/2,y:y-33,w:width,h:20})){py=y;break;}}
  }
  if(scene.goalFocus&&visible){
   const pulse=22+3*Math.sin(performance.now()*.008);
   c.strokeStyle='#f2d58e';c.globalAlpha=.85;c.lineWidth=2;c.beginPath();c.arc(x,y,pulse,0,Math.PI*2);c.stroke();c.globalAlpha=1;
  }
  // In chapter19 an on-screen interaction already has its person/physical marker.
  // HUD clearance is a label-placement limit, not evidence that the person is off screen.
  if(farewell&&visible)continue;
  // Painted Stage8 bindings already carry their live name/HP in the unit
  // layer. Keep focus rings and offscreen guidance; omit the duplicate tag.
  if(visible&&e.b.honroStage===8&&!e.b.honroCustom&&e.b.honroMap?.stage8LocationPaint?.revision===1&&['bier-knot-0','bier-knot-1'].includes(t.id)&&e.unit(t.id)?.honroObjectiveTarget)continue;
  // The painted guardian's outer binding has the same live target panel.
  if(visible&&e.b.honroStage===10&&!e.b.honroCustom&&e.b.honroMap?.stage10LocationPaint?.revision===1&&t.id==='sodan-binding'&&e.unit(t.id)?.honroObjectiveTarget)continue;
  // The arrow is a canvas vector; its tip tracks the true target when the label is clamped to the HUD edge.
  const direction=Math.atan2(y-py,x-px)-Math.PI/2;
  c.save();c.translate(px,py);c.rotate(direction);c.fillStyle='#e5c57e';
  c.beginPath();c.moveTo(-7,-8);c.lineTo(7,-8);c.lineTo(0,3);c.closePath();c.fill();c.restore();
  const lx=Math.max(width/2+6,Math.min(w-width/2-6,px));
  labels.push({x:lx-width/2,y:py-33,w:width,h:20});
  if(!hideLabel){c.fillStyle='#10242aee';c.fillRect(lx-width/2,py-33,width,20);
   c.fillStyle='#ecd398';c.fillText(label,lx,py-23,width-8);if(e.b.honroStage===23&&!e.b.honroCustom)scene.missionDrawn.push({id:t.id,label,left:lx-width/2,right:lx+width/2,top:py-33,bottom:py-13});}
 }
 c.restore();
}
function minimap(app,c,sx,sy){if(app.training)return;const b=app.engine.b,guide=G.HonroAct4Content?.active(b)&&b.honroAct4Design?G.HonroAct4TerrainPreview?.questGuidance(app):null,s=guide||state(b,app.stage),crow=G.HonroStage8Bier?.pendingCrowWarning(app.engine.b);if(crow&&!s.targets.some(t=>t.id===crow.id))s.targets.push(crow);c.save();c.strokeStyle='#ffe0a0';const marked=new Set();
 for(const t of s.targets){
  if(t.kind!=='hostile'){c.strokeRect(t.x*sx-3,t.y*sy-3,6,6);continue;}
  const u=objectiveEnemy(app.engine,t);if(!u)continue;
  const x=u.x*sx,y=(u.y-u.h*.45)*sy,key=Math.round(x/4)+':'+Math.round(y/4);
  if(marked.has(key))continue;
  marked.add(key);c.beginPath();c.arc(x,y,u.elite||u.boss?4:3,0,Math.PI*2);c.stroke();
 }if(app.scene?.storyFrame?.camera.intent==='objective'){c.lineWidth=2;for(const box of app.scene.storyFrameReport?.boxes||[]){c.beginPath();c.arc((box.x+box.w/2)*sx,(box.y+box.h)*sy,7,0,Math.PI*2);c.stroke();}}c.restore();}
G.HonroObjectives={requiresWoodcutter,woodcutterHeard,interactionTarget,rescueGuards,state,progressState:rawState,questProgress,protectedActors,needsRitualOwner,failure,lines,entry,help,focus,refresh,draw,minimap,briefings,markerLift,settlement,updateSettlement};
})(globalThis);
