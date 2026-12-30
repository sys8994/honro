(function(G){'use strict';
const H=G.HONRO_CONTENT,C=G.HONRO_CORE,clone=x=>JSON.parse(JSON.stringify(x));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const data=()=>G.HonroJourneyContent;
function state(profile){const old=profile.honroJourney;if(!old||old.version!==1)profile.honroJourney={version:1,talked:{}};const s=profile.honroJourney;s.talked??={};return s;}
// A build may publish fewer chapters than the campaign holds. Nothing past the
// last one is listed, visited or entered; a later build goes on from there.
const registry=()=>G.HonroTopview?.campaign;
const published=id=>registry()?.has?.(Number(id))??true;
const lastStage=()=>registry()?.stages?.at(-1)??H.stages.at(-1).id;
function location(profile){return data().next(profile)||data().ending;}
function active(profile){return profile.honroBattle||null;}
const playablePhases=new Set(['aim','flight','enemy','ally','transition','review','summon']);
const hubEnabled=()=>!!G.HonroTopview?.ui3b&&!G.HONRO_EMBEDDED;
function canSuspend(profile,b=active(profile)){
 return hubEnabled()&&typeof b?.session==='string'&&!!b.session&&Array.isArray(b.units)&&hasRest(b.honroStage)
  &&(b===active(profile)?b.phase==='aim'&&!b.honroStory:playablePhases.has(b.phase));
}
function currentId(profile){return active(profile)?.honroStage||profile.honroJourney?.restStageId||data().next(profile)?.stageId||lastStage();}
const {finalConsonant,towards}=G.HonroActionPrompts;
function together(name){return name+(finalConsonant(name)?'과':'와');}
function speakerId(cls){return H.hero[cls]?.name;}
const endStoryKey=()=>H.stages.at(-1).id>20?'end-'+H.stages.at(-1).id:'end';
function talkId(next,cls,profile){const end=G.HonroAct23V4ReviewedChapters?.restTalkId(profile,cls);if(end)return end;const reviewed=G.HonroAct23V4Reviewed?.talkId(next?.stageId,cls);if(reviewed)return reviewed;return `rest-talk-v1-${next?.stageId||endStoryKey()}-${cls}`;}
function restNext(app){return data().at(app.debugMode&&app.debugRestStage||state(app.profile).restStageId)||data().next(app.profile);}
const departureNext=restNext;
// Only an explicit debug rest selection may preview its authored optional lines.
function optionalLines(app,cls,id=restNext(app)?.stageId??null){const debugPreviewStage=app.debugMode&&app.debugRestStage===id?id:null;return data().optional(app.profile,id,cls,{debugPreviewStage});}
const stage=id=>H.stages.find(s=>s.id===Number(id));
const actOf=id=>stage(id)?.act||1;
const journal6=app=>G.HonroAct6Journey?.view(app)||null;
function actOpen(profile,act,debug=false){if(act===6)return G.HonroApp?.profile===profile&&!!journal6(G.HonroApp);const previous=H.stages.filter(s=>(s.act||1)===act-1);return H.stages.some(s=>(s.act||1)===act&&published(s.id))&&(debug||act===1||!!profile.cleared[previous.at(-1)?.id]);}
function actPlaces(act){return data().places.filter(v=>actOf(v.stageId)===act&&published(v.stageId));}
function hasRest(id){return !!data().at(id);}
function restPolicy(app){return data().restPolicy(restNext(app)?.stageId);}
function canPractice(app){
 if(G.HonroSplitCampaign?.locked(app.profile))return false;
 // The map policy places a practice target in the landscape. Maintenance has its own link.
 return !['rest','journey'].includes(app.screen)||restPolicy(app)?.practice===true;
}
function resolveDestination(app,id){
 const requested=data().at(Number(id));
 const rest=requested&&canTravel(app,requested.stageId)?requested:null;
 return {targetStageId:rest?.stageId??null,restStageId:rest?.stageId??null};
}
function hubId(app){return active(app.profile)?.honroStage||data().next(app.profile)?.stageId||null;}
function restoreHubSelection(app){
 const p=app.profile,s=state(p),b=active(p);
 if(app.debugMode&&app.debugRestStage&&canTravel(app,app.debugRestStage))return app.debugRestStage;
 if(s.story?.stageId)return s.story.stageId;
 if(!b){
  const split=p.honroSplitCampaign;
  if(G.HonroSplitCampaign?.locked(p))return split.nextStage||split.stage;
 }
 if(['rest','camp','journey'].includes(app.screen)&&canTravel(app,s.restStageId))return s.restStageId;
 if(b&&canTravel(app,b.honroStage))return b.honroStage;
 return canTravel(app,s.restStageId)?s.restStageId:hubId(app);
}
function unspentGrowth(profile){return Object.keys(state(profile).newGrowth||{}).filter(cls=>{const h=profile.heroes[cls],cue=state(profile).newGrowth[cls];return h&&C.pointsLeft(h,cls)>0&&C.pointsSpent(h,cls)<cue.spent+cue.points;});}
function chapterLabel(place){const st=H.stages.find(s=>s.id===(place.stageId||H.stages.at(-1).id));return `${st?.act||1}막 ${st?.actStage||st?.id||1}장`;}
// Keep the authored scene roster in both modes. Debug recruitment is for
// preparation, practice and explicit party selection.
function restPeople(app,id=restNext(app)?.stageId??null){const p=app.profile,b=p.honroBattle?.honroStage===id?p.honroBattle:null;
 const version=b?.honroSplit?.version??(G.HonroSplitCampaign?.legacy(p,id)?1:G.HonroSplitCampaign?.version);
 const map=G.HONRO_PROJECT?.stages.find(m=>Number(m.metadata?.stageId)===Number(id));
 const authored=id>=24&&id<=28?G.HonroSplitCampaign.restRoster(id,version,b):map?.units?map.units.filter(u=>u.team==='player').map(u=>u.kind):map?.playerRoster||G.HonroStageRules?.stageParty(id);
 const units=b?.units?.filter(u=>u.side===0&&!u.summoned&&!u.enthrall);
 // Sodan walks with them from the end of act 1 and is not yet one of them.
 const guest=Number(id)===11&&!b&&!!p.cleared?.[10]&&!(p.recruited||[]).includes('occultist')?[{cls:'occultist',incapacitated:false,guest:true}]:[];
 return (p.recruited||[]).filter(cls=>H.hero[cls]&&(!authored||authored.includes(cls))&&(!units||units.some(u=>u.cls===cls))).map(cls=>{const u=units?.find(u=>u.cls===cls),v=!u&&id>=24&&id<=28?p.honroSplitCampaign?.vitals?.[cls]:null;return{cls,incapacitated:!canSuspend(p,b)&&!!(u?(u.dead||u.hp<=0):v&&(v.dead||v.hp<=0))};}).concat(guest);
}
function restDeparture(app,next){
 if(!next&&!canSuspend(app.profile))return '<button class="rest-next" disabled>다음 여정 준비 중</button>';
 return `<button class="primary rest-next" data-action="rest-departure" aria-label="출발${next?' · '+esc(chapterLabel(next)):''}">출발</button>`;
}
const departureBusy=app=>app.ui2Rest?.view.hasAttribute('data-departing')||G.HonroCampaignEntry?.isPending(app);
function openDeparture(app){
 if(app.screen!=='rest'||app.dialogue||departureBusy(app)||app.modal?.classList.contains('open'))return;
 const next=restNext(app),b=active(app.profile),resume=canSuspend(app.profile,b);
 if(!resume||app.debugMode&&next&&next.stageId!==b.honroStage){
  if(next)requestLaunch(app,next.stageId);
  return;
 }
 const destination=next?`<p>${esc(chapterLabel(next))} · ${esc(next.place)}</p>`:'';
 const fresh=next?`<button class="primary" data-action="journey-enter" data-id="${next.stageId}">새 출정</button>`:'';
 app.open(`<h2>출발</h2>${destination}<p>${esc(chapterLabel(data().at(b.honroStage)))}의 저장된 전투를 이어갑니다.</p><div class="actions"><button data-action="close">취소</button><button data-action="continue">이어하기</button>${fresh}</div>`,'journey-confirm');
}
function restMarkup(app){const p=app.profile,d=data(),next=restNext(app),place=next||d.ending,s=state(p),growth=unspentGrowth(p),idle=canSuspend(p)?[]:G.HonroTopview?.emptyBelts?.(app)??[];
 // The signpost belongs to the displayed destination. A saved replay or an
 // explicit debug-map choice must not silently route it to another chapter.
 // Keep that snapshot until requestLaunch's existing confirmation is accepted.

 const preparing=restPolicy(app)?.type==='preparation';
 const spatial=!!G.HonroTopview?.campaignRests?.[next?.stageId];
 const positions={archer:[30,84],mage:[40,79],knight:[63,82],occultist:[73,78]};
 const heroes=restPeople(app).map(({cls,incapacitated})=>{const [x,y]=positions[cls]||[60,80],available=!incapacitated&&optionalLines(app,cls).length>0,unread=available&&!s.talked[talkId(next,cls,app.profile)];return `<button class="rest-person rest-${cls}" data-action="rest-talk" data-class="${cls}" ${available?'':'disabled aria-disabled="true"'} style="--person-x:${x}%;--person-y:${y}%" aria-label="${esc(together(speakerId(cls)))} 선택 대화${available?'':' 없음'}${unread?' · 새 대화':''}">${spatial?'':`<canvas width="220" height="300" data-rest-person="${cls}" aria-hidden="true"></canvas>`}<span class="rest-person-label">${esc(speakerId(cls))}${incapacitated?'<small>전투불능</small>':''}${unread?'<i aria-hidden="true">···</i>':''}</span></button>`;}).join('');
 const book='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/></svg>여정첩';
 const marker=preparing?'<button class="rest-fire rest-map-book" data-action="journey-book">'+book+'</button>':
   `<button class="rest-fire${growth.length?' has-new-sp':''}" data-action="camp" aria-label="모닥불 · 모든 동행 능력치와 기예 준비"><span>모닥불</span>${growth.length?'<small>새 수련점 · 동행의 성장</small>':''}</button>`;
 const tools=spatial?`<button data-action="camp"${idle.length?' data-new':''}>${restPolicy(app)?.maintenanceRole==='campfire'?'모닥불':'정비'}${idle.length?'<small>기예 고르기</small>':growth.length?'<small>새 수련점</small>':''}</button><button data-action="journey-book">여정첩</button>`:
  preparing?'<button data-action="camp">동행 정비</button>':`<button data-action="journey-book">${book}</button>`;
 const actions=`<nav class="rest-actions" aria-label="쉼터에서 할 일">${tools}${canPractice(app)?'<button class="rest-training" data-action="training">허공터</button>':''}${restDeparture(app,next)}</nav>`;
 const departure=canSuspend(p)?`<div class="rest-journey-footer"><p class="rest-suspended" role="status">전투를 저장했습니다. 정비는 다음 새 전투에 적용됩니다.</p>${actions}</div>`:actions;
 return `<main class="screen rest-screen"><nav class="rest-screen-controls" aria-label="화면 조작">${app.screenControls(null)}</nav><section class="rest-landscape" data-rest-type="${preparing?'preparation':'rest'}" aria-label="${esc(place.restName)}"><div class="rest-world"><div class="rest-background" aria-hidden="true">${spatial?'':G.HonroJourneyArt.scene(place.variant,place.layer,place.stageId,preparing).replace('preserveAspectRatio="xMidYMid slice"','preserveAspectRatio="xMidYMax slice"')}</div><div class="rest-people">${heroes}</div>${spatial?'':marker}</div><div class="rest-location"><span>${esc(chapterLabel(place))}</span><h1>${esc(place.restName)}</h1></div>${!next?`<div class="rest-ending"><strong>${esc(d.ending.endingTitle||'하늘 아래, 잠시 머무르다')}</strong><span>${esc(d.ending.nextText||'다음 여정은 준비 중입니다.')}</span></div>`:''}<button class="rest-center" type="button" data-rest-center aria-label="쉼터 시점을 되돌리기" hidden>쉼터로 ↩</button>${departure}</section><div id="dialogue-root"></div></main>`;
}
// Use the same cached pose-target renderer and idle clips as the battlefield.
// Rest actors have no engine units, combat timers, or saved progression state.
const restRenderers=new Map(),restActors={archer:['seol_o',1,0],mage:['damheo',1,.73],knight:['hwigyeom',-1,1.31],occultist:['sodan',-1,2.03]};
const reducedMotion=G.matchMedia?.('(prefers-reduced-motion: reduce)');
function drawActor(ctx,cls,time=0){const spec=restActors[cls];if(!spec)return;const [id,facing,phase]=spec;let renderer=restRenderers.get(id);if(!renderer){renderer=G.HonroVectorRig.createCanvasRenderer(G.HONRO_PARTY[id]);restRenderers.set(id,renderer);}renderer.draw(ctx,{height:102,facing,animation:'idle',time:Math.max(0,time)+phase});}
// Rest has its own bounded camera. No battlefield camera or save values change.
const REST_MIN_ZOOM=.9,REST_MAX_ZOOM=1.35;
// The camera must bound the painted panorama, not the viewport-sized wrapper.
// A tall phone covers the full SVG height; its hidden horizontal wings remain
// reachable at every zoom, including the deliberately limited .9 zoom-out.
function restGeometry(viewWidth,viewHeight){// Portrait phones: zoom the camp scene so people and fire fill the frame instead of the sky.
const portrait=viewHeight>viewWidth*1.25,height=viewHeight/REST_MIN_ZOOM*(portrait?1.24:1),artHeight=Math.max(1,height-140),width=Math.max(viewWidth/REST_MIN_ZOOM,artHeight*1600/900),scale=width/1600,dy=artHeight-900*scale;return{width,height,artHeight,scale,dy,ground:765*scale+dy,campWidth:viewWidth/REST_MIN_ZOOM,lift:portrait?viewHeight*.11:0};}
// Keep the established 1280px desktop composition (SVG scale 8/9): its
// 110x150 canvas becomes 123.75x168.75 in the panorama's 1600x900 units.
// Source foot y282/300 leaves 6% transparent space below the actual feet.
// Only artwork follows this scale; labels and tap targets keep CSS minima.
function layoutRest(){const scene=document.querySelector('.rest-landscape'),box=scene?.getBoundingClientRect?.();if(!box)return;const g=restGeometry(box.width,box.height),personHeight=168.75*g.scale;for(const [key,value]of Object.entries({width:g.width,height:g.height,ground:g.ground,'camp-width':g.campWidth,'person-width':123.75*g.scale,'person-height':personHeight,'person-foot-pad':personHeight*.06,'fire-gap':48.375*g.scale,'fire-height':102*g.scale,'fire-width':116*g.scale,lift:g.lift}))scene.style.setProperty(`--rest-${key}`,`${value}px`);scene._restCamera?.resize(box,g.width,g.height);}
function mountRestCamera(app,scene){const world=scene?.querySelector?.('.rest-world'),far=scene?.querySelector?.('[data-rest-backdrop]'),center=scene?.querySelector?.('[data-rest-center]');if(!world||!scene.addEventListener)return;
 const contacts=new Map();let moved=false,zoom=1,x=0,y=0,box,width,height,initial=true;
 const blocked=()=>app.screen!=='rest'||!!app.dialogue||!!app.modal?.classList.contains('open');
 const apply=()=>{const mx=Math.max(0,(width*zoom-box.width)/2),my=Math.max(0,(height*zoom-box.height)/2);x=Math.max(-mx,Math.min(mx,x));y=Math.max(-my,Math.min(my,y));world.style.transform=`translate(${x}px,${y}px) scale(${zoom})`;if(center)center.hidden=Math.abs(x)<box.width*.3&&Math.abs(y)<box.height*.2;if(far){const depth=G.HonroEnvironment.ACT1_FAR,unit=1600/(width*zoom);far.setAttribute('transform',`translate(${-x*unit*(1-depth.panX)} ${-y*unit*(1-depth.panY)})`);}};
 const cancel=()=>{if(contacts.size)moved=true;contacts.clear();scene.classList.remove('dragging');};
 scene._restCamera={resize(rect,w,h){box=rect;width=w;height=h;
  // First framing only: keep each place's landmarks, party and fire on phones.
  // Later resize/pan/zoom keeps the existing camera state and full bounds.
  if(initial){initial=false;if(box.width<=700&&scene.querySelector('[data-journey-art="stage1-painted"]')){zoom=1.12;x=Math.max(0,Math.min(112,box.width*.28,(box.width-126*zoom)/2-12));y=-Math.min(90,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage2-painted"]')){zoom=1.08;x=Math.min(42,box.width*.1);y=-Math.min(65,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage3-painted"]')){zoom=1.04;y=-Math.min(60,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage4-painted"]')){zoom=.94;x=Math.max(0,Math.min(115,box.width*.3,(box.width-126*zoom)/2-12));y=-Math.min(55,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage5-painted"]')){zoom=.96;x=Math.max(0,Math.min(98,box.width*.25,(box.width-126*zoom)/2-12));y=-Math.min(55,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage6-painted"]')){zoom=.94;x=Math.min(35,box.width*.09);y=-Math.min(55,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage7-painted"]')){zoom=.94;x=Math.max(0,Math.min(85,box.width*.22,(box.width-126*zoom)/2-12));y=-Math.min(55,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage8-painted"]')){zoom=.94;x=Math.max(0,Math.min(85,box.width*.22,(box.width-126*zoom)/2-12));y=-Math.min(55,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage9-painted"]')){zoom=.94;x=Math.max(0,Math.min(85,box.width*.22,(box.width-126*zoom)/2-12));y=-Math.min(55,Math.max(0,(height*zoom-box.height)/2));}else if(box.width<=700&&scene.querySelector('[data-journey-art="stage10-painted"]')){zoom=.94;x=Math.max(0,Math.min(85,box.width*.22,(box.width-126*zoom)/2-12));y=-Math.min(55,Math.max(0,(height*zoom-box.height)/2));}}
  cancel();apply();},cancel};
 layoutRest();
 const pinch=()=>{const [a,b]=contacts.values();return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:Math.hypot(a.x-b.x,a.y-b.y)}:null;};
 const transform=(value,toX,toY,fromX=toX,fromY=toY)=>{const next=Math.max(REST_MIN_ZOOM,Math.min(REST_MAX_ZOOM,value)),cx=box.left+box.width/2,cy=box.top+box.height/2;x=toX-cx-(fromX-cx-x)*next/zoom;y=toY-cy-(fromY-cy-y)*next/zoom;zoom=next;apply();};
 scene.addEventListener('pointerdown',e=>{if(e.button!==0||blocked())return;if(!contacts.size)moved=false;if(e.target.closest('.rest-actions,.rest-location,.rest-ending,.rest-center')){if(contacts.size)moved=true;return;}contacts.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});(e.target.closest('button')||scene).setPointerCapture?.(e.pointerId);if(contacts.size>1){moved=true;scene.classList.add('dragging');}});
 scene.addEventListener('pointermove',e=>{const p=contacts.get(e.pointerId);if(!p)return;if(blocked()){cancel();return;}const before=pinch(),dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(before){const after=pinch();transform(zoom*Math.max(1,after.gap)/Math.max(1,before.gap),after.x,after.y,before.x,before.y);}else if(moved||Math.hypot(p.x-p.sx,p.y-p.sy)>6){moved=true;x+=dx;y+=dy;apply();}if(moved){scene.classList.add('dragging');e.preventDefault();}});
 const stop=e=>{if(e.type!=='pointerup'&&contacts.has(e.pointerId))moved=true;contacts.delete(e.pointerId);if(!contacts.size)scene.classList.remove('dragging');};
 for(const type of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(type,stop);
 scene.addEventListener('click',e=>{if((moved||contacts.size)&&e.detail!==0){e.preventDefault();e.stopPropagation();return;}if(e.target.closest('[data-rest-center]')&&!blocked()){cancel();x=0;y=0;zoom=1;apply();e.preventDefault();e.stopPropagation();}},{capture:true});
 scene.addEventListener('wheel',e=>{if(blocked()||e.target.closest('.rest-actions,.rest-location,.rest-ending,.rest-center'))return;e.preventDefault();if(contacts.size)return;const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?box.height:1);transform(zoom*Math.exp(-Math.max(-1000,Math.min(1000,delta))*.0014),e.clientX,e.clientY);},{passive:false});
}
// v010 full-cycle bounds: Hwigyeom hat reaches -123.454 at height 102.
// With foot y282 and 8px top margin, max uniform scale is 2.2194; use 2.21.
// All four keep one scale, their asset proportions, foot anchor and button box.
function drawPeople(time=0,canvases=document.querySelectorAll('canvas[data-rest-person]')){for(const cv of canvases){const ctx=cv.getContext('2d');ctx.clearRect(0,0,cv.width,cv.height);ctx.save();ctx.translate(110,282);ctx.scale(2.21,2.21);drawActor(ctx,cv.dataset.restPerson,time);ctx.restore();}}
function paintMotion(m,time){drawPeople(time,m.people);for(const {node,kind,phase}of m.art){const attrs=G.HonroJourneyArt.motionFrame(kind,time,phase);for(const [key,value]of Object.entries(attrs))node.setAttribute(key,value);}m.draws++;}
function stopMotion(app){app.restMotion?.scene?._restCamera?.cancel();app.restMotion=null;}
function startMotion(app){const time=app.restMotion?.time||0;stopMotion(app);if(G.HonroTopview?.usesRest3d?.(app))return;layoutRest();const scene=document.querySelector('.rest-landscape');if(!scene)return;mountRestCamera(app,scene);const m=app.restMotion={scene,time,age:0,draws:0,paused:!!document.hidden,reduced:!!reducedMotion?.matches,people:[...document.querySelectorAll('canvas[data-rest-person]')],art:[...scene.querySelectorAll('[data-rest-motion]')].map(node=>({node,kind:node.dataset.restMotion,phase:Number(node.dataset.restPhase)||0}))};paintMotion(m,m.reduced?0:m.time);}
// The App already owns one rAF. Reuse its clamped dt, retain DOM handles only
// while this rest screen exists, and redraw at 24 Hz (20 Hz on narrow screens).
// No second rAF, timers, observers or per-entry listeners need cancellation.
function frame(app,dt){const m=app.restMotion;if(app.screen!=='rest'){if(m)stopMotion(app);return;}if(!m||m.scene.isConnected===false){stopMotion(app);return;}if(app.dialogue||app.modal?.classList.contains('open'))m.scene._restCamera?.cancel();if(document.hidden){m.scene._restCamera?.cancel();m.paused=true;m.age=0;return;}const reduce=!!reducedMotion?.matches;if(reduce){if(!m.reduced)paintMotion(m,0);m.reduced=true;m.age=0;return;}if(m.paused||m.reduced){m.paused=false;m.reduced=false;m.age=0;return;}const step=Math.min(.06,Math.max(0,Number(dt)||0));m.time+=step;m.age+=step;const interval=G.innerWidth<=700?1/20:1/24;if(m.age+1e-9<interval)return;m.age=Math.max(0,m.age-interval*Math.floor((m.age+1e-9)/interval));paintMotion(m,m.time);}
function renderRest(app){app.root.innerHTML=restMarkup(app);startMotion(app);}
function showRest(app){
 if(!app.debugMode&&!app.restDestination&&G.HonroActEndings?.show(app))return;
 if(G.HonroTopview?.cteCampaign&&!app.restDestination&&!active(app.profile)&&!restNext(app))return showBook(app,'end');

 app.stopBattle();app.close();app.training=false;
 const p=app.profile,s=state(p),b=active(p),next=data().next(p),suspended=canSuspend(p,b);
 const requested=app.restDestination||app.debugMode&&app.debugRestStage||restoreHubSelection(app);
 delete app.restDestination;
 const destination=resolveDestination(app,requested||next?.stageId);
 if(!destination.restStageId&&(requested||next||b))return showBook(app,requested||'end');
 s.restStageId=destination.restStageId;
 if(app.debugMode)app.debugRestStage=destination.restStageId;
 if(!suspended){
  observeGrowth(app,b);
  if(!b)G.HonroProgression.recruitAtEntry(p,next?.stageId||0);
  // Sodan joins as chapter 11 begins, not at the fire before it.
  if(next?.stageId!==11)G.HonroAct2.recruit(p);
  G.HonroProgression.repairRecruits(p);
 }
 app.screen='rest';
 if(!suspended)G.HonroEquipment.observe(app);
 for(const cls of Object.keys(s.newGrowth||{}))if(!unspentGrowth(p).includes(cls))delete s.newGrowth[cls];
 s.stageId=restNext(app)?.stageId||null;
 renderRest(app);app.persist();app.updateAudio();
 if(!suspended)nextStory(app);
 else if(s.story?.stageId===s.stageId)restoreStory(app);
}
function prelude(completed){if(G.HonroNarrativeCatalogue?.data.editorialVersion===2)return structuredClone(G.HonroStoryContent.mapScenes[completed]||[]);return (G.HonroStoryContent.mapScenes[completed]||[]).map(([who,text,meta={}])=>who==='서술'||meta.kind==='narration'?['설오',completed===0?'고개에 오르기 전에 주막에서 홍만의 소식을 물어봐야겠다.':text,{...meta,kind:'dialogue'}]:[who,text,meta]);}
// Only story handoffs that otherwise depend on optional talk are spoken on
// arrival. Keys are the *next* stage. A separate saved scene leaves all
// original arrival text, seen flags and cursors intact.
const arrivalTalk={
 3:[['설오','연실 씨가 일러 준 장부, 아직 나루에 있겠지요?'],['담허','있다면 그게 홍만이 마지막으로 남긴 길이겠지. 물에 젖기 전에 찾아보세.']],
 6:[['휘겸','먼저 온 사람들은 쉼터에 눕혔소. 다리 아래 들것이 아직 못 올라왔소.'],['설오','걸을 수 없는 분들이군요. 다리 밑으로 내려가 길부터 열겠습니다.']],
 9:[['담허','폭포에서 줄 하나를 끊으니 옆 줄이 더 죄었지. 이번에는 혼을 나눠 받을 진부터 깔세.'],['휘겸','그동안 내가 앞을 막겠소. 받이진을 놓을 자리부터 짚어 주시오.']],
 11:[['설오','장부는 북문 뒤부터 비었습니다. 그래도 산길엔 발자국이 남았을지 모르죠.'],['소단','먼저 문밖 피난처부터 들러요. 어젯밤에 그 아래서 아직 사람 소리를 들었어요.'],['휘겸','좋소. 산길은 그분들을 안전한 곳에 모신 뒤에 오릅시다.']],
 14:[['휘겸','위쪽 돌집에 길찬이라는 사람이 있소. 아버지는 석문 밖에 계시고.'],['소단','아직 저기 등잔불이 켜져 있어요. 아버님이 무사하시다고 문밖에서 먼저 불러 봐요.']],
 16:[['설오','인양 손잡이가 부러진 줄 알았는데, 정으로 쪼아 낸 자국이었습니다.'],['담허','녹은 오래됐어도 자국은 새것이었네. 법당에 남은 분께 누가 길을 끊었는지 물어보세.']],
 17:[['담허','절의 옛 기록에 산길 돌림진과 같은 표식이 찍혀 있었네. 내 법맥에서 쓰던 획이야.'],['휘겸','그때 누가 인양축을 뽑았는지 살펴봅시다. 갇힌 이들을 못 꺼낸 까닭부터 알아야 하오.']],
 18:[['설오','축을 되끼우니까 인양틀이 곧장 돌았습니다. 안에서 벽을 두드릴 때도 움직일 수 있었다는 거죠.'],['휘겸','그 소리를 들으면서 축을 뽑았는지, 종지기한테 직접 묻겠소.']],
 21:[['담허','종에서 베껴 온 왕실 봉인과 날짜는 내가 갖고 있네. 문서고에 들면 장부부터 맞춰 보세.'],['휘겸','잠깐. 저 뒤집힌 수레 아래 사람이 있소. 장부는 그분부터 꺼낸 뒤에 찾읍시다.']],
 23:[['설오','호적에 어린아이들 이름까지 있었는데, 사건 보고에는 누가 살았는지 한 줄도 없었어요.'],['담허','그럼 관창 장부를 보세. 누가 무슨 짐을 받았는지는 보고서보다 꼼꼼히 적었을 게야.']],
 24:[['휘겸','표찰에 찍힌 건 우리 집 문장이오. 어릴 적 사당에서 보던 것이오.'],['설오','안으로 들어가 보시겠습니까?'],['휘겸','들어가겠소. 우리 선조가 저문골 일에 어떻게 얽혔는지 직접 봐야겠소.']],
 29:[['설오','저문골에서 무슨 일이 났는지 알고도 이 문서에 도장을 찍었군요.'],['휘겸','승인문과 은폐 기록은 내가 챙겼소. 물만 묻지 않게 해 주시오.'],['담허','이리 주게. 창고 뒤 봉인을 풀고 나면 한데 묶어 가세.']],
 30:[['설오','제 고향 사람들이 탔다는 배도 이 강을 따라 내려갔을까요?'],['소단','관아 장부에는 이름이 없었잖아요. 뱃길 끝에 가면 기억하는 분이 있을지도 몰라요.']],
 31:[['설오','강 건너 옛길이 끊겼으니 배를 댈 자리부터 찾아야겠군요.'],['휘겸','갈대 사이로 물길이 하나 보이오. 일행을 옮기기 전에 선착장 쪽이 안전한지 봅시다.']]
};
function arrivalConversation(profile,id){
 const terminal=id==null&&profile.cleared[50]?[['담허','날이 밝기 전에는 산문 안에서 쉬세.'],['소단','밖에서 올라오는 소리가 들려요. 종소리는 아니에요.']]:id==null&&profile.cleared[40]?[['휘겸','배는 묶어 두었소. 다친 분들이 내리는 것까지 보고 오리다.'],['설오','저도 부축하겠습니다. 도식 씨가 쉴 자리는 이쪽에 봐 뒀습니다.']]:[];
 const own=id!=null&&data().camp?.(id);
 if(own){
  const heroes=Object.keys(H.hero).map(speakerId),here=new Set(restPeople({profile},id).map(row=>speakerId(row.cls)));
  return own.filter(([who])=>!heroes.includes(who)||here.has(who));
 }
 const rows=id==null?terminal:arrivalTalk[id]||[],present=new Set([...(profile.recruited||[]).map(speakerId),...restPeople({profile},id).filter(row=>row.guest).map(row=>speakerId(row.cls))]);
 if(!rows.length||rows.some(([who])=>!present.has(who)))return[];
 const storyId=`rest-arrival-talk-${id??'end-40'}`;
 return rows.map(([who,text],i)=>[who,text,{kind:'character',storyId,storyTitle:'모닥불 곁에서',rowId:`${storyId}:${i}`}]);
}
const arrivalTalkId=id=>`rest-arrival-talk-v1-${id??'end-40'}`;
const tavernArrival='rest-interlude-v1-1-tavern';
const stageArrivalId=stage=>stage===1&&G.HonroTopview?.cteCampaign?tavernArrival:`rest-interlude-v1-${stage??endStoryKey()}`;
// The talk at the inn. 주모 sends 설오 to the fire first: the road waits until
// there is something in the belt.
const tavernLines=[
 ['설오','이 근방에서 여러 사람이 한꺼번에 사라졌다는 이야기를 들으신 적 있습니까?'],
 ['주모','글쎄요……. 고갯길에 등 켜는 나무꾼 양반이, 며칠 전 산 너머에서 이상한 걸 봤다고는 하던데.'],
 ['설오','그분을 뵐 수 있겠습니까?'],
 ['주모','어제 저녁에 짐말 끌고 등 켜러 올라갔어요. 산막에서 자고 낮에 내려온다더니, 등이 다 꺼지도록 안 오네요.'],
 ['설오','방울 소리가 아까부터 한자리에서만 울립니다. 제가 올라가 보겠습니다.'],
 ['주모','그럼 부싯돌을 가져가세요. 길목마다 등이 있으니, 불이 들어오면 그 양반도 사람이 오는 줄 알 거예요.'],
 ['주모','주먹밥도 넣었어요. 그 양반 것까지요.'],
 ['주모','요즘 고갯길 짐승들은 사람을 봐도 안 피해요. 저 불가에서 기예 하나라도 더 익히고 나서세요.'],
 ['설오','그러지요. 불 좀 빌리겠습니다.'],
].map(([who,line],i)=>[who,line,{kind:'character',storyId:tavernArrival,storyTitle:'고개 아래 주막',rowId:`${tavernArrival}:${i}`}]);
function arrivalLines(profile,id,description=true,evidenceRevision=0){if(G.HonroNarrativeCatalogue?.data.editorialVersion===2)return data().required(profile,id)||[];const place=id==null?data().ending:data().at(id);let lines=data().required(profile,id)||[];if(evidenceRevision===1&&id>=21&&place?.restDescription)lines=lines.filter(row=>row[0]!=='서술');return description&&place?.restDescription?[["서술",place.restDescription,{storyId:lines[0]?.[2]?.storyId,storyTitle:lines[0]?.[2]?.storyTitle,kind:'narration',presentation:'inline',restDescription:true}],...lines]:lines;}
function startEntry(app,title){const id=`rest-interlude-v1-${app.stage.id}`,need=!app.profile.seen[id],context=need?(data().interlude?.(app.stage.id)||[]):[],lines=G.HonroObjectives.entry(app,{interlude:false});return G.HonroStory.start(app,[...(G.HonroStoryFraming?.arrival(app,context)||context),...lines],{title,after:'entry',journeyInterludeId:need?id:null});}
function restoreStory(app){if(G.HonroAct23V4ReviewedChapters?.restoreRest(app))return true;const saved=state(app.profile).story;if(!saved)return false;
 // A suspended battle can advance while an interrupted rest conversation is
 // still saved. Bind text to its original place; never regenerate a previous
 // place's dialogue from the new destination or let optional talk skip arrival.
 const nextStage=restNext(app)?.stageId??null,match=/^rest-(?:interlude|talk|arrival-talk)-v1-(\d+|end)(?:-|$)/.exec(saved.id||''),savedStage=saved.kind==='map'?(saved.completed>=H.stages.length?null:saved.completed+1):match?(match[1]==='end'?null:Number(match[1])):undefined;
 const completed=nextStage==null?H.stages.at(-1).id:nextStage-1,mapId=`map-story-v${G.HonroStoryContent.version}-${completed}`,arrivalId=stageArrivalId(nextStage);
 const requiredPending=nextStage===data().next(app.profile)?.stageId&&((!app.profile.seen[mapId]&&prelude(completed).length)||!app.profile.seen[arrivalId]&&(!(G.HonroAct23V4Reviewed?.provider?.(nextStage)?.enabled()||G.HonroAct23V4Reviewed?.enabledFor?.(nextStage))||arrivalLines(app.profile,nextStage).length>0)||!app.profile.seen[arrivalTalkId(nextStage)]&&arrivalConversation(app.profile,nextStage).length>0);
 if(savedStage!==nextStage||(saved.stageId!==undefined&&saved.stageId!==savedStage)||(saved.kind==='optional'&&requiredPending)){state(app.profile).story=null;app.persist();return false;}
 if(arrivalId===tavernArrival&&saved.kind==='arrival'&&saved.id!==tavernArrival){state(app.profile).story=null;return false;}
 let lines;if(saved.id===tavernArrival)lines=tavernLines;else if(saved.kind==='map')lines=prelude(saved.completed);else if(saved.kind==='optional')lines=optionalLines(app,saved.cls,nextStage);else if(saved.kind==='arrival-talk')lines=arrivalConversation(app.profile,nextStage);else lines=arrivalLines(app.profile,nextStage,saved.description===true,saved.evidenceRevision||0);if(!lines?.length){state(app.profile).story=null;return false;}return G.HonroStory.start(app,lines,{id:saved.id,index:saved.index||0,title:restNext(app)?.restName??location(app.profile).restName,after:'rest',restKind:saved.kind,restClass:saved.cls,restCompleted:saved.completed,restDescription:saved.description===true,restEvidenceRevision:saved.evidenceRevision||0});}
function nextStory(app){if(app.screen!=='rest'||app.dialogue||canSuspend(app.profile))return false;const next=restNext(app);
 if(G.HonroTopview?.campaignRests?.[next?.stageId]&&G.HonroTopview.restReady?.(app)!==true)return false;
 if(G.HonroProfileStore?.takeDroppedBattle?.(app.profile))app.notify('저장된 전투의 지도가 바뀌어 이 장을 쉼터에서 다시 시작합니다.');
 if(!app.debugMode&&next?.stageId!==data().next(app.profile)?.stageId){const saved=state(app.profile).story;if(saved?.kind!=='optional')return false;return restoreStory(app);}if(restoreStory(app))return true;if(G.HonroAct23V4ReviewedChapters?.rest(app))return true;const p=app.profile,completed=next?next.stageId-1:H.stages.at(-1).id,mapId=`map-story-v${G.HonroStoryContent.version}-${completed}`,mapLines=prelude(completed);
 if(mapLines?.length&&!p.seen[mapId])return G.HonroStory.start(app,mapLines,{id:mapId,index:p.honroMapStory?.id===mapId?p.honroMapStory.index:0,title:next?.restName??location(p).restName,after:'rest',restKind:'map',restCompleted:completed});
 const stageId=next?.stageId??null,id=stageArrivalId(stageId);
 if(!p.seen[id]){const lines=id===tavernArrival?tavernLines:arrivalLines(p,stageId,true,p.honroEvidenceRevision||0);if(lines.length&&G.HonroStory.start(app,lines,{id,title:next?.restName??location(p).restName,after:'rest',restKind:'arrival',restDescription:true,restEvidenceRevision:p.honroEvidenceRevision||0}))return true;}
 const talkId=arrivalTalkId(stageId),talk=p.seen[talkId]?[]:arrivalConversation(p,stageId);
 return !!talk.length&&G.HonroStory.start(app,talk,{id:talkId,title:next?.restName??location(p).restName,after:'rest',restKind:'arrival-talk'});
}
function saveStory(app){if(app.screen!=='rest')return;const d=app.dialogue,s=state(app.profile);s.story=d?{id:d.id,index:d.index,kind:d.restKind,cls:d.restClass,completed:d.restCompleted,description:!!d.restDescription,evidenceRevision:d.restEvidenceRevision||0,stageId:restNext(app)?.stageId??null}:null;app.persist();}
function focusRestAction(app,selector){
 const focus=()=>app.root.querySelector(selector)?.focus({preventScroll:true});
 if(G.HonroMaintenance)requestAnimationFrame(focus);else focus();
}
function finishStory(app,d){
 if(app.screen!=='rest'||d.after!=='rest')return false;
 const s=state(app.profile);s.story=null;
 const leaving=d.id===tavernArrival;
 if(leaving)app.profile.seen['rest-interlude-v1-1']=true;
 if(d.restKind==='optional'){
  s.talked[d.id]=true;app.persist();app.root.innerHTML=restMarkup(app);startMotion(app);
  focusRestAction(app,`[data-action="rest-talk"][data-class="${d.restClass}"]`);
  return true;
 }
 app.persist();
 if(nextStory(app))return true;
 if(leaving&&!canSuspend(app.profile)&&!G.HonroTopview?.emptyBelts?.(app)?.length)openDeparture(app);
 else focusRestAction(app,'.rest-screen [data-action="hero"], .rest-screen [data-action="camp"]');
 return true;
}
function talk(app,cls){if(app.screen!=='rest'||app.dialogue||!app.profile.recruited.includes(cls))return;const next=restNext(app),lines=optionalLines(app,cls,next?.stageId??null);if(lines?.length)G.HonroStory.start(app,lines,{id:talkId(next,cls,app.profile),title:`${(restNext(app)||data().ending).restName} · ${speakerId(cls)}`,after:'rest',restKind:'optional',restClass:cls});}
function unlocked(profile,place,debug=false){return debug||!!profile.cleared[place.stageId]||stage(place.stageId)?.requires.every(id=>!!profile.cleared[id]);}
// Rows and selection share disclosure checks. Selection never dispatches travel.
function chapters(app,act){
 const p=app.profile;
 if(!actOpen(p,act,app.debugMode))return [];
 if(act===6){
  const view=journal6(app);
  return G.HonroAct6Journey.map.stages.filter(row=>row.stageNumber<=view.through).map(row=>{
   const id=row.stageNumber,done=!view.debug&&(view.finished||id<view.through);
   return {id,title:row.mapLabel,done,here:id===view.current,note:done?row.note:null,view};
  });
 }
 const hub=bookOverlay(app)&&restNext(app)?.stageId,next=data().next(p)?.stageId,saved=active(p)?.honroStage;
 return actPlaces(act).filter(v=>unlocked(p,v,app.debugMode)).map(v=>{
  const id=v.stageId;
  return {id,title:stage(id)?.name||v.place,done:!!p.cleared[id],here:id===hub,next:id===next,saved:id===saved};
 });
}
function chapterActions(app,row){
 if(!row)return '';
 const {id,view,here,saved}=row;
 const reviewed=G.HonroAct23V4Reviewed?.journals?.(app.profile,id)||[G.HonroAct23V4Reviewed?.journal(app.profile,id)].filter(Boolean);
 const notes=reviewed.map(r=>`<p data-reviewed-row="${esc(r.rowId)}">${esc(r.text)}</p>`).join('');
 const records=(G.HonroClearReportUI?.journal(app,id)||'')+(G.HonroActEndings?.replayButton?.(app,id)||'');
 const travel=label=>`<button class="primary" data-action="journey-travel" data-id="${id}">${label}</button>`;
 if(view)return (row.note?`<p>${esc(row.note)}</p>`:'')+records+(view.debug?travel('진입'):here?'<button class="primary" data-action="rest">쉼터에서 이어가기</button>':'');
 const resume=saved&&canSuspend(app.profile)?'<button class="primary" data-action="continue">전투 재개</button>':'';
 const visit=here?'<button data-journey-return>닫기</button>':canTravel(app,id)?travel('휴식터로'):'';
 return notes+records+visit+resume;
}
function bookMarkup(app){
 const act=app.journeyAct||actOf(currentId(app.profile)),rows=chapters(app,act);
 const places=actPlaces(act),selected=rows.find(row=>row.id===app.journeySelection);
 const items=rows.map(({id,title,done,here,next,saved,view},i)=>{
  const number=stage(id)?.actStage||places.findIndex(v=>v.stageId===id)+1||i+1;
  const name=title.replace(/[^가-힣0-9 ]/g,'').trim();
  const status=[done&&'완료',here&&(view?'현재 길목':'현재 휴식터'),next&&'다음 여정',saved&&'저장 전투',view&&!view.debug&&!view.readable&&'이어가기 기록 확인 필요'].filter(Boolean);
  return `<button class="journey-chapter" data-action="journey-select" data-id="${id}" aria-pressed="${selected?.id===id}" ${here?'aria-current="location"':''}><span>${number}장</span><strong>${esc(name)}</strong><small>${status.join(' · ')}</small></button>`;
 }).join('');
 const acts=new Set(H.stages.map(s=>s.act||1));
 if(G.HonroAct6Journey)acts.add(6);
 const tabs=[...acts].map(n=>`<button data-action="journey-act" data-id="${n}" aria-pressed="${act===n}" ${actOpen(app.profile,n,app.debugMode)?'':'disabled'}>${n}막</button>`).join('');
 const floating=!!bookOverlay(app);
 // Every published chapter is walked. The record keeps its place for the next build.
 const waiting=act===actOf(lastStage())&&!!registry()&&!app.debugMode&&!data().next(app.profile)&&!active(app.profile);
 const close=floating?'data-journey-close':G.HonroTopview?.cteCampaign&&!data().next(app.profile)&&!active(app.profile)?'data-action="title"':'data-action="rest"';
 return `<main class="screen journey-screen" ${floating?'role="dialog" aria-modal="true" aria-labelledby="journey-sheet-title"':''}>
  <header class="journey-heading"><h1 id="journey-sheet-title">여정첩</h1><nav class="journey-acts" aria-label="막 선택">${tabs}</nav><button class="journey-close" ${close} aria-label="여정첩 닫기">×</button></header>
  <section class="journey-list" aria-label="${act}막">${items}${waiting?'<p class="journey-waiting" role="status">다음 여정 준비 중</p>':''}</section>
  <footer class="journey-detail" aria-live="polite">${chapterActions(app,selected)}</footer></main>`;
}

const bookOverlay=app=>G.HonroMaintenance?app.root.querySelector('.journey-overlay'):null;
function closeBook(app,overlay){
 if(app.screen!=='journey'||app.modal.classList.contains('open'))return;
 const rest=overlay.previousElementSibling;
 app.screen='rest';
 overlay.remove();
 rest.inert=false;
 app.updateAudio();
 const trigger=overlay.returnFocus;
 (trigger?.isConnected?trigger:rest.querySelector('[data-action="journey-book"]'))?.focus({preventScroll:true});
}
function openBookOverlay(app){
 if(app.screen!=='rest'||!G.HonroMaintenance||!app.root.firstElementChild?.matches('.ui2-rest'))return;
 const rest=app.root.firstElementChild,overlay=document.createElement('div');
 overlay.className='journey-overlay';
 overlay.returnFocus=document.activeElement;
 rest.inert=true;
 app.root.append(overlay);
 if(hubEnabled())app.audio?.play?.('dialogue');
 overlay.addEventListener('click',event=>{
  if(event.target===overlay||event.target.closest('[data-journey-close],[data-journey-return]'))closeBook(app,overlay);
 });
 overlay.addEventListener('keydown',event=>{
  if(app.modal.classList.contains('open'))return;
  if(event.key==='Escape'){
   closeBook(app,overlay);
   event.preventDefault();event.stopPropagation();return;
  }
  if(event.key!=='Tab')return;
  const controls=[...overlay.querySelectorAll('button:enabled,summary,[tabindex="0"]')].filter(node=>node.getClientRects().length);
  const first=controls[0],last=controls.at(-1);
  if(event.shiftKey&&document.activeElement===first||!event.shiftKey&&document.activeElement===last){
   event.preventDefault();(event.shiftKey?last:first)?.focus();
  }
 });
}
function renderBook(app){
 const host=bookOverlay(app)||app.root,actSelected=document.activeElement?.closest?.('[data-action="journey-act"]');
 host.innerHTML=bookMarkup(app);
 host.querySelector('.journey-chapter[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
 host.querySelector(actSelected?`[data-action="journey-act"][data-id="${app.journeyAct}"]`:'.journey-close')?.focus({preventScroll:true});
}
function captureBook(app){
 if(app.screen!=='journey')return null;
 return {node:app.root.firstElementChild,overlay:bookOverlay(app),act:app.journeyAct,selection:app.journeySelection,
  top:app.root.querySelector('.journey-list')?.scrollTop||0,focus:document.activeElement};
}
function restoreBook(app,book){
 app.screen='journey';app.journeyAct=book.act;app.journeySelection=book.selection;
 app.root.replaceChildren(...(book.overlay?[book.node,book.overlay]:[book.node]));
 app.root.querySelector('.journey-list').scrollTop=book.top;
 book.focus?.focus?.({preventScroll:true});
 app.journeyInputAfter=performance.now()+350;app.updateAudio();
}
function showBook(app,id,_layer,act){
 if(!app.debugMode&&!app.restDestination&&G.HonroActEndings?.show(app))return;if(app.screen==='battle'&&app.engine)return requestRest(app);
 const d=data(),target=id==='end'?registry()&&d.at(lastStage())||d.ending:d.at(+id)||d.at(app.journeySelection)||d.at(currentId(app.profile))||d.places[0];
 const six=journal6(app);
 act=Number(act)||(six&&!six.debug&&app.screen==='rest'?6:actOf(target.stageId));
 openBookOverlay(app);
 if(!actOpen(app.profile,act,app.debugMode))act=1;
 app.stopBattle();app.close();app.screen='journey';app.journeyAct=act;
 const rows=chapters(app,act),wanted=act===6?(six.debug?Number(id):six.current||six.through):target.stageId;
 app.journeySelection=rows.find(row=>row.id===wanted)?.id??(id==='end'?rows.at(-1):rows[0])?.id;
 renderBook(app);app.updateAudio();
}
function selectBook(app,id){
 if(app.screen!=='journey'||app.journeySelection===+id)return;
 const row=chapters(app,app.journeyAct).find(row=>row.id===+id);
 if(!row)return;
 const host=bookOverlay(app)||app.root;
 app.journeySelection=row.id;
 host.querySelector('.journey-chapter[aria-pressed=true]')?.setAttribute('aria-pressed','false');
 const button=host.querySelector(`.journey-chapter[data-id="${row.id}"]`);
 button.setAttribute('aria-pressed','true');
 host.querySelector('.journey-detail').innerHTML=chapterActions(app,row);
 button.focus({preventScroll:true});
}
function canTravel(app,id){const place=data().at(id);return !!place&&published(id)&&actOpen(app.profile,actOf(id),app.debugMode)&&unlocked(app.profile,place,app.debugMode)&&G.HonroSplitCampaign?.canVisit(app.profile,Number(id),app.debugMode)!==false;}
function firstTavernDeparture(profile){
 return !active(profile)&&!profile.honroJourney?.chapterOneEntered&&
  !profile.record?.some(row=>row.place===stage(1)?.name);
}
function launch(app,id,kind){
 // Keep the previous turn until the new stage opens player control.
 const profile=app.profile,battle=active(profile);
 app.close();
 const commit=()=>{
  if(app.profile!==profile||active(profile)!==battle||app.screen!=='rest'||restNext(app)?.stageId!==id)return;
  if(G.HonroCampaignEntry?.defer(app,id,commit))return;
  app.launch(id);app.journeyInputAfter=performance.now()+400;
 };
 const cinematic=id===1&&kind==='next'&&restPolicy(app)?.departureMode==='authored-cinematic'&&firstTavernDeparture(profile);
 if(!cinematic||!G.HonroTopview?.beginRestDeparture?.(app,id,kind,commit))commit();
}
function travel(app,id){
 if(app.screen!=='journey')return;
 if(id==='end'&&app.journeySelection==='end'&&!data().next(app.profile)&&!active(app.profile)&&!G.HonroTopview?.cteCampaign)return app.showRest();
 if(+app.journeySelection!==Number(id)||!canTravel(app,id))return;
 const s=state(app.profile),origin=s.restStageId??hubId(app);
 if(app.profile.cleared[id])s.replayOriginStageId??=origin;
 else delete s.replayOriginStageId;
 return enterRest(app,Number(id));
}
function returnFromPractice(app){
 const hub=app.practiceHub;
 if(!hub||!app.practiceProfile)return app.showTitle();
 // Return to the displayed hub without running its arrival and save hooks again.
 app.stopBattle();app.close();app.practiceHub=null;app.cls=hub.cls;app.restReturnView=hub;
 app.screen='rest';renderRest(app);app.updateAudio();
}
function enterRest(app,id){
 const {restStageId}=resolveDestination(app,id);
 if(!restStageId)return;
 app.journeyInputAfter=performance.now()+400;app.close();app.restDestination=restStageId;
 if(app.debugMode){
  delete app.profile.honroActEnding;
  delete app.profile.honroMapStory;
  const journey=state(app.profile);
  if(journey.story?.stageId!==restStageId)delete journey.story;
 }
 if(app.debugMode){app.debugRestStage=restStageId;app.prepareDebugCamp();}
 app.showRest();
}
function debugOpening(app){
 if(!app.debugMode||app.screen!=='title')return false;
 return G.HonroCampaignStills?.openFresh(app,()=>{
  const p=app.profile,s=state(p);
  p.honroBattle=null;p.saved=null;p.lastStage=1;p.mapNode=1;
  delete p.honroActEnding;delete p.honroMapStory;
  delete p.honroCampPending;delete s.story;
  G.HonroTopview?.rearmDebugHints?.(app);
  enterRest(app,1);
 },{debugReplay:true});
}
function titleRestStage(app){return resolveDestination(app,restoreHubSelection(app)).restStageId;}
function requestRest(app){
 if(!app.debugMode&&!app.restDestination&&G.HonroActEndings?.show(app))return;
 if(G.HonroCampaignStills?.openFresh(app,()=>requestRest(app)))return;
 const p=app.profile,b=app.engine?.b||active(p);
 if(hubEnabled()&&!app.training&&!app.customMap){
  if(app.screen==='battle'&&canSuspend(p,b))return enterRest(app,b.honroStage);
 }
 return app.showRest();
}
function requestLaunch(app,id){
 id=Number(id);
 if(app.screen!=='rest'||restNext(app)?.stageId!==id||!canTravel(app,id)||app.dialogue||
   departureBusy(app)||!G.HonroSplitCampaign.allowLaunch(app,id,false))return;
 const p=app.profile,b=active(p),kind=p.cleared[id]?'replay':'next';
 if(app.debugMode||!canSuspend(p,b))return launch(app,id,kind);
 const target=data().at(id),saved=data().at(b.honroStage);
 app.pendingJourneyLaunch={id,kind,session:b.session,profile:app.profile};
 app.open(`<h2>${esc(target.place)} · 새 전투</h2><p>${esc(saved?.place||'현재 장')}의 저장된 전투 진행을 잃습니다. 성장과 완료 기록은 유지됩니다.</p><div class="actions"><button data-action="cancel-journey-launch">취소</button><button class="primary" data-action="confirm-journey-launch">새로 시작</button></div>`,'journey-confirm');
}
function confirmLaunch(app){
 const pending=app.pendingJourneyLaunch;
 if(!pending||app.modalKind!=='journey-confirm')return;
 const b=active(app.profile);
 if(pending.profile!==app.profile||b?.session!==pending.session){
  app.pendingJourneyLaunch=null;app.close();app.notify('저장된 전투가 바뀌었습니다. 이동할 곳을 다시 골라 주세요.');return;
 }
 if(app.screen==='rest'&&restNext(app)?.stageId===pending.id&&!departureBusy(app)&&
   canTravel(app,pending.id)&&G.HonroSplitCampaign.allowLaunch(app,pending.id,false))
  return launch(app,pending.id,pending.kind);
}
function observeGrowth(app,b){
 if(!b||b.honroJourneyReplay||app.debugMode&&!G.HonroTopview?.cteCampaign||b.honroCustom||app.training)return;
 const s=state(app.profile),session=b.session||`${b.honroStage||app.stage?.id}:${JSON.stringify(b.startXP||{})}`;
 if(s.growthObserved?.session!==session)s.growthObserved={session,earned:{}};
 const observed=s.growthObserved.earned,cues=s.newGrowth??={};
 for(const cls of app.profile.recruited){const h=app.profile.heroes[cls],xp=b.startXP?.[cls];if(!h||!Number.isFinite(xp))continue;const total=C.pointsEarned(b.heroes?.[cls]||h),previous=observed[cls]??C.pointsEarned({xp}),earned=Math.max(0,total-previous),left=C.pointsLeft(h,cls),spent=C.pointsSpent(h,cls),remaining=cues[cls]?Math.max(0,cues[cls].spent+cues[cls].points-spent):0;observed[cls]=Math.max(previous,total);if(earned&&left)cues[cls]={stageId:b.honroStage||app.stage?.id,spent,points:Math.min(left,remaining+earned)};}
}
function crossing(app){
 const b=app.engine?.b;
 return b?.tvCteCampaign&&!b.honroCustom&&!app.training&&!G.HONRO_EMBEDDED&&
   (b.honroStage===15||b.honroStage===16)&&(!b.honroJourneyReplay||app.debugMode);
}
function recordOutcome(app,won){
 const b=app.engine?.b;
 observeGrowth(app,b);
 if(!b||app.customMap||app.training||G.HONRO_EMBEDDED)return;
 const journey=state(app.profile),id=b.honroStage;
 // Resolve once after clearance and split-party updates, before the result save.
 let target;
 if(!won&&app.debugMode)target=id;
 else if(b.honroJourneyReplay)target=b.honroJourneyReplayHub||id;
 else if(!won)target=id;
 else if(G.HonroSplitCampaign?.active(b)&&!b.honroSplit.finished)target=b.honroSplit.nextStage;
 else target=data().next(app.profile)?.stageId;
 const rest=resolveDestination(app,target).restStageId;
 journey.restStageId=journey.stageId=rest;
 if(!won||!rest||crossing(app)||!hubEnabled()||G.HonroActEndings?.pending?.(app))return;
 const cast=restPeople(app,rest).map(row=>row.cls).join(',');
 G.HonroTopview?.prepareNextRest?.(app,rest,cast);
}
function resultLabel(app){
 if(app.customMap)return '원래 여정으로 돌아가기';
 if(app.engine?.b.phase==='lost'||app.engine?.b.honroJourneyReplay)return '쉼터로 돌아가기';
 return hubEnabled()&&!state(app.profile).restStageId?'여정첩으로':'다음 쉼터로';
}
function resultContinue(app){
 if(!app.engine||!app.done)return;
 G.HonroRouteBranches?.continueFrom(app);
 const target=state(app.profile).restStageId;
 app.engine=null;app.profile.honroBattle=null;
 app.close();app.debugRestStage=null;
 if(target)return enterRest(app,target);
 return app.showRest();
}
G.HonroRestJourney={state,hubEnabled,canSuspend,location,active,currentId,towards,chapterLabel,actOpen,actOf,hasRest,restPolicy,canPractice,enterRest,resolveDestination,restNext,departureNext,openDeparture,travel,requestRest,titleRestStage,debugOpening,arrivalLines,unspentGrowth,observeGrowth,mountRestCamera,startEntry,restMarkup,restPeople,drawPeople,drawActor,restGeometry,layoutRest,startMotion,stopMotion,frame,showRest,nextStory,saveStory,finishStory,talk,bookMarkup,showBook,selectBook,captureBook,restoreBook,requestLaunch,confirmLaunch,crossing,recordOutcome,resultLabel,resultContinue,returnFromPractice};
})(globalThis);
