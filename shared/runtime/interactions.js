(function(G){'use strict';
const $=id=>document.getElementById(id),RANGE=260;
// A large thing is worked from beside it, however far its middle lies.
const rangeOf=m=>m?.range??RANGE;
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const automaticKinds=new Set(['evidence','clear','hold','defeat','destroy','reach','escort','route','pacing-event','pacing-secure']);
// Passive story sites resolve once at the actor boundary. "free" alone
// also describes deliberate actions such as lighting a lamp.
function observation(b,m){
 if(!b?.honroTopview||!m||m.manualOnly)return false;
 switch(m.action){
 case 'readSite':case 'ledger':return true;
 case 'authored':return !m.authoredAction&&(m.lines?.length>0||m.passive===true);
 case 'act2':{
  const j=G.HonroAct2Journey;
  if(!j?.active(b))return false;
  const row=j.steps(b).find(s=>s.id===m.id)||j.spec(b).uses?.find(s=>s.id===m.id);
  if(!row||row.effort||row.again||row.kind&&row.kind!=='interact')return false;
  return row.passive??['말 건네기','축 살피기','받침 살피기','획 짚어 보기','장부 펴기','다가가기','귀 대어 보기','만져 보기'].includes(row.verb);
 }
 default:return false;
 }
}
function automaticMarker(b,m){
 if(observation(b,m))return true;
 if(G.HonroAct23V4Stage29?.active(b)&&['stage29-boss','stage29-cover','stage29-cohort','route-exit','route-upper-exit','route-lower-exit'].includes(m?.id))return true;
 if(G.HonroAct23V4Stage30?.active(b)&&['s30-route-ready','ferry-hold','s30-evacuate','old-road'].includes(m?.id))return true;
 if(!b||!m||!['act2','act3'].includes(m.action))return false;
 if(G.HonroAct23V4Reviewed?.automaticMarker(b,m))return true;
 if(G.HonroAct23V4?.active(b))return false;
 const owner=m.action==='act2'?G.HonroAct2:G.HonroAct3;
 return automaticKinds.has(owner?.steps?.(b).find(s=>s.id===m.id)?.kind)||(b.honroRouteSpec?.routes||[]).some(r=>r.markerId===m.id);
}
const waterfallText=(b,value)=>G.HonroStage5Waterfall?.textFor(b,value)??value;
function buttonLabel(b,marker){
 if(marker.action==='act2'&&G.HonroAct2Journey?.active(b))return typeof marker.verb==='object'?marker.verb[b.units.find(u=>u.id===b.active)?.cls]||marker.verb.any:marker.verb||'살피기';
 return waterfallText(b,({skillGate:'축지',ledger:'장부 확인',receiver:'받이진 설치',ritual:'담허의 의식',rescue:'구조',readSite:'살펴보기'})[marker.action]||'상호작용');
}
function usesTouch(app){return !!(app?.mobileInput||G.matchMedia?.('(hover: none) and (pointer: coarse)').matches);}
function reachDistance(b,u,point){
 // Under a roof or on a ledge, only the same floor is within reach.
 if(G.HonroAct2Journey?.active(b)&&!G.HonroAct2Journey.within(b,u,point,4))return Infinity;
 if(!b.honroTopview)return Math.hypot(u.x-point.x,(u.y-point.y)*.75);
 const feet=u.y-u.h/2,target=point.y-(point.h||0)/2;
 return Math.hypot(u.x-point.x,feet-target);
}
function eligibility(app,m){
 let result=rawEligibility(app,m);
 if(result.ok)result=G.HonroAct1ReviewRepairs?.installation(app,m)||result;
 const e=app.engine,b=e?.b,u=e?.active;
 if(result.ok&&m.action==='climbSite'){
  if(!e.grounded(u)||(!b.honroTopview&&Math.abs(u.y-m.y)>58))result={ok:false,reason:b.honroTopview?'돌계단 입구에 서세요':'돌계단 입구와 같은 층에 서세요'};
  else if(u.moveLeft<(b.honroTopview?1:180))result={ok:false,reason:b.honroTopview?'이번 턴 이동도를 모두 썼습니다':'이동도 180 필요'};
  else if(!climbDestination(e,u,m))result={ok:false,reason:'건너편 길목이 막혀 있습니다'};
 }
 if(result.ok&&m.action==='rescue'){
  const guards=G.HonroObjectives.rescueGuards(b,m);
  result=guards.length?{ok:false,reason:guards.map(v=>v.name).join('·')+' 때문에 구조할 수 없습니다.',blockers:guards}:{...result,blockers:guards};
 }
 const reason=waterfallText(b,result.reason);
 return {...result,reason:G.HonroAct23V4ReviewedChapters?.actionText(b,reason)??G.HonroAct3V4ReviewedCore?.interactionReason(app,reason)??G.HonroAct23V4ReviewedChapters?.interactionText(b,reason)??reason};
}
function climbDestination(e,u,m){
 const p=m.to;
 if(!p||e.b.honroAct1SiteRevision!==1)return null;
 if(e.b.honroTopview){
  const t=G.HonroTopview.space,goal=t.free(p,u.r),start={x:u.x,y:u.y-u.h*.5};
  return goal&&t.route(start,goal,u.r).length?goal:null;
 }
 return G.HonroTerrain.place(e.b,u,{...p,flying:false,maxDistance:180,accept:(x,y)=>Math.abs(y-p.y)<40});
}
// The stone of the seal: one rule for who may begin the rite and who still holds it.
function onSeal(b,u,m){return b.tvMap3||b.tvCteCampaign?G.HonroTopview.atGroundSite(b,u,m,140):Math.abs(u.x-m.x)<=125&&Math.abs(u.y-m.y)<=80;}
function rawEligibility(app,m){if(automaticMarker(app.engine?.b,m))return{ok:false,reason:app.engine.b.honroStage===11?G.HonroAct23V4Reviewed.instruction(app.engine.b):'이 목표는 자동 진행됩니다'};const e=app.engine,b=e?.b,u=e?.active;if(u?.retreat)return{ok:false,reason:b.honroTopview?'이탈보 · 이동만 가능':'이탈보 · 이동/점프만 가능'};if(m?.action==='skillGate'){const plan=e?.gateResolution();return app.canInput()?plan||{ok:false,reason:'축지진목을 찾을 수 없음'}:{ok:false,reason:'현재 행동이 끝난 뒤'};}if(!e||!u||!m||m.collected||u.side!==0||u.dead)return{ok:false,reason:'상호작용할 수 없음'};const point=G.HonroObjectives.interactionTarget(b,m);if(!point)return{ok:false,reason:'구조할 주민이 없음'};const d=reachDistance(b,u,point);if(d>rangeOf(m))return{ok:false,reason:'더 가까이 이동'};if(((b.tvMap3||b.tvCteCampaign)&&['ledger','ritual','receiver','rescue'].includes(m.action)&&!G.HonroTopview.atGroundSite(b,u,point===m?point:{x:point.x,y:point.y-point.h/2},RANGE,point===m?undefined:point))||(!b.honroTopview&&Math.abs(u.y-point.y)>150))return{ok:false,reason:'같은 층으로 이동'};if(m.action==='ritual'&&b.honroState.ritual?.active)return{ok:false,reason:'의식 유지 중 · 이탈 시 해제'};if(m.action==='ritual'&&(!onSeal(b,u,m)||!e.grounded(u)))return{ok:false,reason:'받이진 안에 서세요'};if(m.requiredClass&&u.cls!==m.requiredClass)return{ok:false,reason:`${G.HONRO_CONTENT.hero[m.requiredClass]?.name||'지정 인물'} 필요`};if(!app.canInput())return{ok:false,reason:'현재 행동이 끝난 뒤'};if(m.action==='act2')return G.HonroAct2.eligibility(app,m);if(m.action==='act3')return G.HonroAct3.eligibility(app,m);if(m.action==='act5')return G.HonroAct5.eligibility(app,m);return{ok:true,reason:m.action==='ritual'?'의식 시작':'상호작용'};}
function choicePriority(v){
 if(!v.ok)return 0;
 if(v.marker.action==='skillGate')return 3;
 if(v.marker.action!=='act5')return 0;
 return v.marker.id.startsWith('a5-step-')?2:(v.routePriority||0);
}
function candidates(app){if(!app.engine||app.done)return[];const e=app.engine,u=e.active;if(!u||u.side!==0||u.dead)return[];const v4=G.HonroAct23V4,chapter13=e.b.honroStage===13&&v4?.active(e.b);
 const ready=chapter13?new Set(v4.readySteps(e.b).map(s=>s.id)):null;
 const gate=e.gateCandidate(),markers=[...(e.b.honroMarkers||[]),...(gate?[{...gate,id:'skillGate-'+gate.id,action:'skillGate',label:'축지진목'}]:[])];return markers.filter(m=>m.action&&!m.collected&&!(m.action==='ritual'&&e.b.honroState?.ritual?.active)&&(m.action!=='act5'||G.HonroAct5?.current(e.b,m))&&!automaticMarker(e.b,m)&&(!ready||m.action!=='act2'||ready.has(m.id))&&!(m.action==='act2'&&G.HonroAct2.retiredSafety(e.b,m.id))&&!(G.HonroAct2Journey?.active(e.b)&&!G.HonroAct2Journey.offered(e.b,m)&&!G.HonroAct2Journey.ahead(e.b,m.id))).flatMap(m=>{const point=G.HonroObjectives.interactionTarget(e.b,m);return point&&reachDistance(e.b,u,point)<=rangeOf(m)+70?[{marker:m,d:Math.hypot(u.x-point.x,u.y-point.y),...eligibility(app,m)}]:[];}).sort((a,b)=>choicePriority(b)-choicePriority(a)||Number(a.marker.action==='readSite')-Number(b.marker.action==='readSite')||a.d-b.d);}
function linesFor(app,m){
 const lines=G.HonroStoryContent.interaction(app,m)||[];
 if(!(app.engine.b.tvMap3||app.engine.b.tvCteCampaign)||!['ledger','ritual','rescue'].includes(m.action))return lines;
 const cutsceneContext={marker:m.id,actor:app.engine.active?.id};
 return lines.map(([who,text,meta])=>[who,text,{...meta,cutsceneContext}]);
}
function use(app,m){const ok=eligibility(app,m);if(!ok.ok)return false;if(m?.action==='skillGate'){const used=app.engine.useGate();if(used){app.dirty=true;app.updateHUD(true);}refresh(app);return used;}return perform(app,m,false);}
function perform(app,m,automatic){const e=app.engine,b=e.b,hs=b.honroState,u=e.active;
 if(m.action==='act5'){const used=G.HonroAct5.use(app,m);refresh(app);return used;}
 if(m.action==='act3'){const used=G.HonroAct3.use(app,m);refresh(app);return used;}
 if(m.action==='act2'){const used=G.HonroAct2.use(app,m);refresh(app);return used;}
 if(m.action==='readSite'){
  m.collected=true;
  const read=linesFor(app,m),say=()=>{
   if(automatic&&read.length===1&&e.flow?.listen(m.id,read))return;
   return app.sayLines(read.length?read:G.HonroStoryContent.scene(m.id,m.label,[['서술',m.text,{optional:true}]]));
  };
  if(G.HonroAct2Journey?.active(b))G.HonroAct2Journey.atOnce(app,say);else say();
  app.dirty=true;refresh(app);return true;
 }
 if(m.action==='climbSite'){
  const p=climbDestination(e,u,m);if(!p)return false;
  if(b.honroTopview){
   u.tvPath=G.HonroTopview.space.route({x:u.x,y:u.y-u.h*.5},p,u.r);
   app.dirty=true;app.updateHUD(true);refresh(app);return u.tvPath.length>0;
  }
  Object.assign(u,p,{vx:0,vy:0});delete u.groundContact;delete u.moveTarget;delete u.platformDrop;
  u.moveLeft-=180;e.refreshActivation();app.dirty=true;app.updateHUD(true);refresh(app);return true;
 }
 if(m.action==='authored'){if(m.authoredAction&&G.HonroAllies.execute(app,m.authoredAction)===false)return false;m.collected=true;hs.flags['interact:'+m.id]=true;G.HonroObjectiveContributions?.interact(b,m.id,u);if(m.lines?.length)app.sayLines(m.lines);else app.event(m.label,{kind:'narration',source:'interaction:'+m.id});if(!automatic&&!app.checkMission(e))e.finishAction();app.dirty=true;refresh(app);return true;}
 if(m.action==='ritual'){hs.ritual={active:true,holderId:u.id};hs.waterfallSight=true;const veil=b.terrain.find(t=>t.id==='waterfall-veil');if(G.HonroStage5Waterfall?.active(b))G.HonroStage5WaterGeometry.setOpen(b,true);else if(veil){veil.broken=true;b.sceneVersion++;}e.fx('ring',m.x,m.y-20,'#a5c9bd',95);const lines=hs.flags['ritual-explained']?[]:linesFor(app,m);hs.flags['ritual-explained']=true;if(lines.length)app.sayLines(lines);if(!lines.length)app.event(waterfallText(b,'담허가 물길진을 유지한다. 낙수 뒤 주박목이 드러났다.'),{kind:'narration',source:'ritual-held'});if(!app.checkMission(e))e.finishAction();app.dirty=true;refresh(app);return true;}
 if(m.action==='rescue'){const target=e.unit(m.target);G.HonroObjectiveContributions?.approach(b,m.id,[u],target,220,!!target&&!e.alive(1).some(v=>Math.abs(v.y-target.y)<=150&&Math.hypot(v.x-target.x,(v.y-target.y)*.75)<=220));}
 m.collected=true;if(m.action==='ledger')hs.ledger=true;if(m.action==='receiver'){hs.receivers=(hs.receivers||0)+1;e.fx('ring',m.x,m.y-20,'#b8c999',65);}if(m.action==='rescue'){hs.rescuedCount=(hs.rescuedCount||0)+1;const target=e.unit(m.target);if(target){target.shield=Math.max(target.shield||0,60);target.fixed=true;target.honroResolved=true;e.fx('ring',target.x,target.y-target.h*.5,'#a7c3ad',60);}}
 G.HonroObjectiveContributions?.interact(b,m.id,u,{rescue:m.action==='rescue'});
 const lines=linesFor(app,m);if(lines.length)app.sayLines(lines);const staged=m.action==='receiver'&&G.HonroStoryStaging?.receiver(app,m);if(!lines.length&&!staged)app.event(m.action==='ledger'?'홍만의 장부를 찾았다.':m.action==='receiver'?'받이진을 세웠다.':'들린 사람에게서 원혼을 떼어냈다.',{kind:'narration',source:'interaction:'+m.id});if(!automatic&&!app.checkMission(e))e.finishAction();app.dirty=true;refresh(app);return true;
}
function refresh(app,near){
 const host=$('context-interact');if(!host)return;
 near??=app.dialogue?[]:candidates(app);
 const one=app.dialogue?null:near.find(x=>x.ok)||near[0],b=app.engine?.b;
 const marker=one?.marker,enabled=!!one?.ok;
 const title=marker&&(G.HonroAct23V4ReviewedChapters?.actionText(b,marker.id)??G.HonroAct23V4ReviewedChapters?.interactionText(b,marker.label)??marker.label);
 const text=enabled?(one.actionLabel??title):one?.reason,sig=marker?JSON.stringify([marker.id,enabled,text]):'none';
 if(host.dataset.sig===sig)return;host.dataset.sig=sig;host.hidden=!marker;
 if(!marker){host.innerHTML='';return;}
 const label=buttonLabel(b,marker);
 host.innerHTML=`<button type="button" ${enabled?'':'disabled'} data-context-interact="${escape(marker.id)}" aria-label="${escape(label)} · ${escape(text===label?marker.label:text)}"><span>${escape(label)}</span><strong>${escape(text)}</strong></button>`;
}
function observe(app,u){
 const e=app.engine,b=e.b,j=G.HonroAct2Journey;
 if(!u||u.side!==0||u.dead||!(u.hp>0)||u.summoned||u.enthrall||u.honroAlly||u.honroCivilian||
    u!==e.active||e.previewing||app.done||app.training||!b.honroState||['won','lost','transition'].includes(b.phase))return false;
 const journey=j?.active(b);
 let best=null,dist=Infinity;
 for(const m of b.honroMarkers||[]){
  if(m.collected||!observation(b,m)||m.requiredClass&&m.requiredClass!==u.cls)continue;
  const d=reachDistance(b,u,m);
  if(!(d<=rangeOf(m))||journey&&!j.offered(b,m))continue;
  if(!G.HonroTopview.atGroundSite(b,u,m,rangeOf(m)))continue;
  if(m.action==='act2'&&!G.HonroAct2.eligibility(app,m).ok)continue;
  // A quest takes precedence over optional scenery at the same spot.
  const score=d+(m.action==='readSite'?RANGE+1:0);
  if(score<dist){dist=score;best=m;}
 }
 if(!best)return false;
 if(best.action!=='act2')return perform(app,best,true);
 // Journey's synchronous use() owns prerequisite checks, effects and dialogue.
 // Scope its free-action option to this call, including optional uses.
 const row=j.steps(b).find(s=>s.id===best.id)||j.spec(b).uses.find(s=>s.id===best.id);
 const had=Object.hasOwn(row,'free'),previous=row.free;
 try{row.free=true;return perform(app,best,true);}
 finally{if(had)row.free=previous;else delete row.free;}
}
G.HonroObservation={matches:observation,resolve:observe};
function mount(app){const battle=app.root.querySelector('.battle');if(!battle||$('context-interact'))return;const el=document.createElement('div');el.id='context-interact';el.className='context-interact';el.hidden=true;battle.appendChild(el);refresh(app);}
function nearest(app){return candidates(app).find(x=>x.ok)?.marker||null;}
function key(app,e){
 if(e.code!=='KeyE'||e.repeat||app.dialogue||app.modal?.classList.contains('open'))return false;
 const near=candidates(app),ready=near.find(x=>x.ok);
 if(ready){e.preventDefault();use(app,ready.marker);return true;}
 if(app.engine?.manualDive()||app.engine?.turnArrow(app.scene?.turnTarget)){e.preventDefault();return true;}
 if(!near.length)return false;
 e.preventDefault();app.engine.message(near[0].reason);return true;
}
document.addEventListener('click',e=>{const btn=e.target.closest?.('[data-context-interact]');if(!btn)return;const app=G.HonroApp,m=app?candidates(app).find(x=>x.marker.id===btn.dataset.contextInteract)?.marker:null;if(app&&m)use(app,m);});
G.HonroInteractions={mount,refresh,nearest,use,key,candidates,eligibility,buttonLabel,usesTouch,onSeal};
})(globalThis);
