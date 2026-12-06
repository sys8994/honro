(function(G){'use strict';
const H=G.HONRO_CONTENT,C=G.HONRO_CORE,clone=x=>JSON.parse(JSON.stringify(x));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const data=()=>G.HonroJourneyContent;
function state(profile){const old=profile.honroJourney;if(!old||old.version!==1)profile.honroJourney={version:1,talked:{}};const s=profile.honroJourney;s.talked??={};return s;}
function location(profile){return data().next(profile)||data().ending;}
function active(profile){return profile.honroBattle||null;}
const hubEnabled=()=>!!G.HonroTopview?.ui3b&&!G.HONRO_EMBEDDED;
function canSuspend(profile,b=active(profile)){
 return hubEnabled()&&!!b&&hasRest(b.honroStage)&&!G.HonroSplitCampaign?.locked(profile)
  &&!profile.honroMapRestart&&!b.honroStory&&!['won','lost'].includes(b.phase);
}
function currentId(profile){return active(profile)?.honroStage||profile.honroJourney?.restStageId||data().next(profile)?.stageId||H.stages.at(-1).id;}
const {finalConsonant,towards}=G.HonroActionPrompts;
function together(name){return name+(finalConsonant(name)?'과':'와');}
function speakerId(cls){return H.hero[cls]?.name;}
const endStoryKey=()=>H.stages.at(-1).id>20?'end-'+H.stages.at(-1).id:'end';
function talkId(next,cls,profile){const end=G.HonroAct23V4ReviewedChapters?.restTalkId(profile,cls);if(end)return end;const reviewed=G.HonroAct23V4Reviewed?.talkId(next?.stageId,cls);if(reviewed)return reviewed;return `rest-talk-v1-${next?.stageId||endStoryKey()}-${cls}`;}
function restNext(app){return data().at(app.debugMode&&app.debugRestStage||state(app.profile).restStageId)||data().next(app.profile);}
function departureNext(app){return data().at(state(app.profile).departureStageId)||restNext(app);}
// Only an explicit debug rest selection may preview its authored optional lines.
function optionalLines(app,cls,id=restNext(app)?.stageId??null){const debugPreviewStage=app.debugMode&&app.debugRestStage===id?id:null;return data().optional(app.profile,id,cls,{debugPreviewStage});}
const stage=id=>H.stages.find(s=>s.id===Number(id));
const actOf=id=>stage(id)?.act||1;
const journal6=app=>G.HonroAct6Journey?.view(app)||null;
function actOpen(profile,act,debug=false){if(act===6)return G.HonroApp?.profile===profile&&!!journal6(G.HonroApp);const previous=H.stages.filter(s=>(s.act||1)===act-1);return H.stages.some(s=>(s.act||1)===act)&&(debug||act===1||!!profile.cleared[previous.at(-1)?.id]);}
function actPlaces(act){return data().places.filter(v=>actOf(v.stageId)===act);}
// Urgent direct links and the uninterrupted split expedition have no rest stop.
function hasRest(id){
 id=Number(id);
 const catalogue=G.HonroTopview?.campaignRests;
 if(catalogue&&Object.prototype.hasOwnProperty.call(catalogue,id))return !!catalogue[id];
 return !!data().at(id)&&data().transitionAfter(id-1)!=='direct'&&!(id>=25&&id<=28);
}
function resolveDestination(app,id){
 const target=Number(id),places=data().places;
 const accessible=place=>hasRest(place.stageId)&&(app.debugMode||unlocked(app.profile,place,false));
 const requested=data().at(target);
 const rest=requested&&accessible(requested)?requested:places.filter(place=>place.stageId<=target&&accessible(place)).at(-1);
 return {targetStageId:requested?.stageId??null,restStageId:rest?.stageId??null};
}
function hubId(app){const id=active(app.profile)?.honroStage||data().next(app.profile)?.stageId;return id?data().places.filter(v=>v.stageId<=id&&hasRest(v.stageId)).at(-1)?.stageId:null;}
function unspentGrowth(profile){return Object.keys(state(profile).newGrowth||{}).filter(cls=>{const h=profile.heroes[cls],cue=state(profile).newGrowth[cls];return h&&C.pointsLeft(h,cls)>0&&C.pointsSpent(h,cls)<cue.spent+cue.points;});}
function chapterLabel(place){const st=H.stages.find(s=>s.id===(place.stageId||H.stages.at(-1).id));return `${st?.act||1}막 ${st?.actStage||st?.id||1}장`;}
// Keep the authored scene roster in both modes. Debug recruitment is for
// preparation, practice and explicit party selection.
function restPeople(app){const p=app.profile,id=restNext(app)?.stageId??null,b=p.honroBattle?.honroStage===id?p.honroBattle:null;
 const version=b?.honroSplit?.version??(G.HonroSplitCampaign?.legacy(p,id)?1:G.HonroSplitCampaign?.version);
 const map=G.HONRO_PROJECT?.stages.find(m=>Number(m.metadata?.stageId)===Number(id));
 const authored=id>=24&&id<=28?G.HonroSplitCampaign.roster(id,version):map?.units?map.units.filter(u=>u.team==='player').map(u=>u.kind):map?.playerRoster;
 const units=b?.units?.filter(u=>u.side===0&&!u.summoned&&!u.enthrall);
 return (p.recruited||[]).filter(cls=>H.hero[cls]&&(!authored||authored.includes(cls))&&(!units||units.some(u=>u.cls===cls))).map(cls=>{const u=units?.find(u=>u.cls===cls),v=!u&&id>=24&&id<=28?p.honroSplitCampaign?.vitals?.[cls]:null;return{cls,incapacitated:!canSuspend(p,b)&&!!(u?(u.dead||u.hp<=0):v&&(v.dead||v.hp<=0))};});
}
function restDeparture(app,next){
 if(hubEnabled())return `<button class="primary rest-next" data-action="rest-departure" aria-label="출발${next?' · '+esc(chapterLabel(next)):''}">출발</button>`;
 const b=active(app.profile),resume=canSuspend(app.profile,b);
 const resumeButton=resume?`<button class="rest-resume ${b.honroStage===next?.stageId?'primary rest-next':''}" data-action="continue">전투 재개${b.honroStage===next?.stageId?'':` · ${esc(chapterLabel(data().at(b.honroStage)))}`}</button>`:'';
 if(!next)return resumeButton+'<button class="rest-next" disabled>다음 여정 준비 중</button>';
 const same=resume&&b.honroStage===next.stageId;
 const label=same?'처음부터 다시 걷기':hubEnabled()?(app.profile.cleared[next.stageId]?'다시 걷기':'출정'):'스테이지 진입';
 return resumeButton+`<button class="${same?'rest-restart':'primary rest-next'}" data-action="journey-enter" data-id="${next.stageId}" aria-label="${esc(label)} · ${esc(towards(next.place))}">${label}</button>`;
}
function openDeparture(app){
 if(app.screen!=='rest'||app.dialogue||app.ui2Rest?.view.hasAttribute('data-departing')||app.modal?.classList.contains('open'))return;
 const next=departureNext(app),b=active(app.profile),resume=canSuspend(app.profile,b);
 if(!resume){if(next)return requestLaunch(app,next.stageId,'next');return;}
 const destination=next?`${esc(chapterLabel(next))} · ${esc(next.place)}`:'다음 여정 준비 중';
 const saved=resume?`${esc(chapterLabel(data().at(b.honroStage)))}의 저장된 전투를 이어갑니다.`:'이어갈 수 있는 저장된 전투가 없습니다.';
 app.open(`<h2>출발</h2><p>${destination}</p><p>${saved}</p><div class="actions"><button data-action="close">취소</button><button data-action="continue"${resume?'':' disabled'}>이어하기</button><button class="primary" data-action="journey-enter"${next?` data-id="${next.stageId}"`:' disabled'}>새 출정</button></div>`,'journey-confirm');
}
function restMarkup(app){const p=app.profile,d=data(),next=restNext(app),place=next||d.ending,s=state(p),growth=unspentGrowth(p);
 // The signpost belongs to the displayed destination. A saved replay or an
 // explicit debug-map choice must not silently route it to another chapter.
 // Keep that snapshot until requestLaunch's existing confirmation is accepted.

 const positions={archer:[30,84],mage:[40,79],knight:[63,82],occultist:[73,78]};
 const heroes=restPeople(app).map(({cls,incapacitated})=>{const [x,y]=positions[cls]||[60,80],available=!incapacitated&&optionalLines(app,cls).length>0,unread=available&&!s.talked[talkId(next,cls,app.profile)];return `<button class="rest-person rest-${cls}" data-action="rest-talk" data-class="${cls}" ${available?'':'disabled aria-disabled="true"'} style="--person-x:${x}%;--person-y:${y}%" aria-label="${esc(together(speakerId(cls)))} 선택 대화${available?'':' 없음'}${unread?' · 새 대화':''}"><canvas width="220" height="300" data-rest-person="${cls}" aria-hidden="true"></canvas><span class="rest-person-label">${esc(speakerId(cls))}${incapacitated?'<small>전투불능</small>':''}${unread?'<i aria-hidden="true">···</i>':''}</span></button>`;}).join('');
 const actions=`<nav class="rest-actions" aria-label="쉼터에서 할 일"><button data-action="journey-book"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/></svg>여정첩</button>${place.stageId===1?'':'<button class="rest-training" data-action="training">허공터</button>'}${restDeparture(app,departureNext(app))}</nav>`;
 const departure=canSuspend(p)?`<div class="rest-journey-footer"><p class="rest-suspended" role="status">전투를 저장했습니다. 정비는 다음 새 전투에 적용됩니다.</p>${actions}</div>`:actions;
 return `<main class="screen rest-screen"><nav class="rest-screen-controls" aria-label="화면 조작">${app.screenControls(null)}</nav><section class="rest-landscape" aria-label="${esc(place.restName)}"><div class="rest-world"><div class="rest-background" aria-hidden="true">${G.HonroJourneyArt.scene(place.variant,place.layer,place.stageId).replace('preserveAspectRatio="xMidYMid slice"','preserveAspectRatio="xMidYMax slice"')}</div><div class="rest-people">${heroes}</div><button class="rest-fire${growth.length?' has-new-sp':''}" data-action="camp" aria-label="모닥불 · 모든 동행 능력치와 기예 준비${growth.length?' · 새 수련점 있음':''}"><span>모닥불</span>${growth.length?'<small>새 수련점 · 동행의 성장</small>':''}</button></div>${G.HonroClearReportUI?.rest(app)||''}<div class="rest-location"><span>${esc(chapterLabel(place))}</span><h1>${esc(place.restName)}</h1></div>${!next?`<div class="rest-ending"><strong>${esc(d.ending.endingTitle||'하늘 아래, 잠시 머무르다')}</strong><span>${esc(d.ending.nextText||'다음 여정은 준비 중입니다.')}</span></div>`:''}<button class="rest-center" type="button" data-rest-center aria-label="쉼터 시점을 모닥불로 되돌리기" hidden>모닥불로 ↩</button>${departure}</section><div id="dialogue-root"></div></main>`;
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
 if(G.HonroActEndings?.show(app))return;
 if(G.HonroTopview?.cteCampaign&&!active(app.profile)&&!restNext(app))return showBook(app,'end');
 if(!state(app.profile).restStageId&&G.HonroSplitCampaign?.redirectRest(app))return;
 app.stopBattle();app.close();app.training=false;
 const p=app.profile,s=state(p),b=active(p),next=data().next(p),suspended=canSuspend(p,b);
 if(!app.debugRestStage&&!s.restStageId&&!b&&s.pendingDirect&&next?.stageId===s.pendingDirect)return launch(app,s.pendingDirect,'next');
 const requested=app.debugMode&&app.debugRestStage||s.restStageId||s.departureStageId||b?.honroStage||next?.stageId;
 const destination=resolveDestination(app,requested);
 // The retained campaign's completed-journey panorama has no chapter ID.
 // It is not a missing 3D rest and must remain reachable by its ending CTA.
 if(!destination.restStageId&&(requested||next||b))return showBook(app,requested||'end');
 s.restStageId=destination.restStageId;
 if(destination.targetStageId!==destination.restStageId)s.departureStageId=destination.targetStageId;
 else if(s.departureStageId===destination.restStageId)delete s.departureStageId;
 if(app.debugMode)app.debugRestStage=destination.restStageId;
 if(!suspended){
  observeGrowth(app,b);
  if(!b)G.HonroProgression.recruitAtEntry(p,next?.stageId||0);
  G.HonroAct2.recruit(p);G.HonroProgression.repairRecruits(p);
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
 6:[['휘겸','먼저 온 사람들은 쉼터에 눕혔소. 다리 아래 운반대가 아직 못 올라왔소.'],['설오','걸을 수 없는 분들이군요. 다리 밑으로 내려가 길부터 열겠습니다.']],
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
 const rows=id==null?terminal:arrivalTalk[id]||[],present=new Set((profile.recruited||[]).map(speakerId));
 if(!rows.length||rows.some(([who])=>!present.has(who)))return[];
 const storyId=`rest-arrival-talk-${id??'end-40'}`;
 return rows.map(([who,text],i)=>[who,text,{kind:'character',storyId,storyTitle:'모닥불 곁에서',rowId:`${storyId}:${i}`}]);
}
const arrivalTalkId=id=>`rest-arrival-talk-v1-${id??'end-40'}`;
const tavernArrival='rest-interlude-v1-1-tavern';
const stageArrivalId=stage=>stage===1&&G.HonroTopview?.cteCampaign?tavernArrival:`rest-interlude-v1-${stage??endStoryKey()}`;
const tavernLines=[
 ['설오','고향 사람들을 찾고 있습니다. 연목 나루에 홍만이라는 뱃사공이 있습니까?'],
 ['주모','예, 고개를 넘으면 나루예요. 홍만 씨 배는 거기서 물으면 금세 찾을 겁니다.'],
 ['주모','해 지기 전에 넘어요. 요새 들림이 잦아서, 쓰러진 짐승이 있어도 가까이 가면 안 돼요.'],
 ['설오','일러 주셔서 고맙습니다. 아직 볕이 있을 때 가겠습니다.'],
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
 if(state(app.profile).departureStageId&&state(app.profile).departureStageId!==next?.stageId)return false;
 if(stageArrivalId(next?.stageId)===tavernArrival&&!app.profile.seen[tavernArrival]&&G.HonroTopview.restReady?.(app)!==true)return false;
 if(!app.debugMode&&next?.stageId!==data().next(app.profile)?.stageId){const saved=state(app.profile).story;if(saved?.kind!=='optional')return false;return restoreStory(app);}if(restoreStory(app))return true;if(G.HonroAct23V4ReviewedChapters?.rest(app))return true;const p=app.profile,completed=next?next.stageId-1:H.stages.at(-1).id,mapId=`map-story-v${G.HonroStoryContent.version}-${completed}`,mapLines=prelude(completed);
 if(mapLines?.length&&!p.seen[mapId])return G.HonroStory.start(app,mapLines,{id:mapId,index:p.honroMapStory?.id===mapId?p.honroMapStory.index:0,title:location(p).restName,after:'rest',restKind:'map',restCompleted:completed});
 const stageId=next?.stageId??null,id=stageArrivalId(stageId);
 if(!p.seen[id]){const lines=id===tavernArrival?tavernLines:arrivalLines(p,stageId,true,p.honroEvidenceRevision||0);if(lines.length&&G.HonroStory.start(app,lines,{id,title:next?.restName??location(p).restName,after:'rest',restKind:'arrival',restDescription:true,restEvidenceRevision:p.honroEvidenceRevision||0}))return true;}
 const talkId=arrivalTalkId(stageId),talk=p.seen[talkId]?[]:arrivalConversation(p,stageId);
 return !!talk.length&&G.HonroStory.start(app,talk,{id:talkId,title:location(p).restName,after:'rest',restKind:'arrival-talk'});
}
function saveStory(app){if(app.screen!=='rest')return;const d=app.dialogue,s=state(app.profile);s.story=d?{id:d.id,index:d.index,kind:d.restKind,cls:d.restClass,completed:d.restCompleted,description:!!d.restDescription,evidenceRevision:d.restEvidenceRevision||0,stageId:restNext(app)?.stageId??null}:null;app.persist();}
function focusRestAction(app,selector){
 const focus=()=>app.root.querySelector(selector)?.focus({preventScroll:true});
 if(G.HonroMaintenance)requestAnimationFrame(focus);else focus();
}
function finishStory(app,d){
 if(app.screen!=='rest'||d.after!=='rest')return false;
 const s=state(app.profile);s.story=null;
 if(d.id===tavernArrival)app.profile.seen['rest-interlude-v1-1']=true;
 if(d.restKind==='optional'){
  s.talked[d.id]=true;app.persist();app.root.innerHTML=restMarkup(app);startMotion(app);
  focusRestAction(app,`[data-action="rest-talk"][data-class="${d.restClass}"]`);
  return true;
 }
 app.persist();
 if(!nextStory(app))focusRestAction(app,'.rest-screen [data-action="hero"], .rest-screen [data-action="camp"]');
 return true;
}
function talk(app,cls){if(app.screen!=='rest'||app.dialogue||!app.profile.recruited.includes(cls))return;const next=restNext(app),lines=optionalLines(app,cls,next?.stageId??null);if(lines?.length)G.HonroStory.start(app,lines,{id:talkId(next,cls,app.profile),title:`${(restNext(app)||data().ending).restName} · ${speakerId(cls)}`,after:'rest',restKind:'optional',restClass:cls});}
function status(profile,place){if(hubEnabled()){
 const id=place.stageId;
 if(active(profile)?.honroStage===id)return '저장된 전투';
 if(data().next(profile)?.stageId===id)return '다음 여정';
 if(profile.cleared[id])return '지나온 길';
 return '열린 길';
}if((active(profile)||data().next(profile))&&currentId(profile)===place.stageId)return active(profile)?'진행 중인 전투':'현재 길목';if(profile.cleared[place.stageId])return '지나온 길';return H.stages[place.stageId-1].requires.every(id=>profile.cleared[id])?'열린 길':'아직 닿지 않은 길';}
function unlocked(profile,place,debug=false){return debug||!!profile.cleared[place.stageId]||H.stages[place.stageId-1].requires.every(id=>!!profile.cleared[id]);}
const mapDefinition=act=>G.HonroJourneyImages.definition(act);
const mapAnchor=(act,id)=>mapDefinition(act)?.stages.find(s=>s.stageNumber===Number(id));
// Progression routes in native painting pixels; never emitted for a locked endpoint.
const progressRoutes={
 "1": [
  "M165 795 C205 775 245 732 280 714 S330 694 350 678",
  "M350 678 C350 711 394 716 424 741 S440 801 493 807 S539 819 565 823",
  "M565 823 C499 813 462 800 435 761 S386 723 403 685 C425 645 471 614 531 596 S579 548 599 506 C622 468 666 457 717 452 S806 428 862 393",
  "M862 393 C831 416 811 431 778 439 S734 448 717 452 C683 451 652 450 624 428 S603 350 588 308 S571 272 565 250",
  "M565 250 C571 289 596 334 603 376 S610 435 639 448 S692 447 717 452",
  "M717 452 C755 443 804 415 862 393 S919 389 957 383 S1023 364 1070 360",
  "M1070 360 C1121 370 1165 394 1176 422 S1268 475 1310 482 S1357 480 1380 478",
  "M1380 478 C1327 480 1238 455 1202 436 S1200 384 1217 353 C1237 323 1256 307 1265 277 S1279 242 1290 229",
  "M1290 229 C1301 212 1334 207 1354 190 S1374 154 1395 140"
 ],
 "2": [
  "M105 87 C192 111 270 133 356 142 S493 126 548 145 S649 173 715 151",
  "M715 151 C790 159 900 167 951 178 C953 208 911 227 860 235 S815 285 809 329 S795 382 806 417 S862 458 907 461",
  "M907 461 C949 484 959 506 919 507 S824 496 797 458 S777 414 754 410 C686 407 644 391 592 379 S522 381 481 398",
  "M481 398 C451 433 416 447 364 448 S323 431 307 409 S276 381 248 367 C215 349 158 336 130 314 C107 357 113 417 101 470 S111 571 158 594 S200 621 218 635",
  "M218 635 C263 604 297 613 332 631 S399 651 430 665 S472 693 487 731 C528 749 586 750 641 747",
  "M641 747 C692 754 725 776 746 802 S801 830 816 864 S855 913 885 928",
  "M885 928 C838 915 810 896 773 887 S680 872 624 861 S509 841 452 827 C368 808 276 792 224 824 S184 875 172 915 C164 956 109 972 87 1015 S82 1090 139 1137 C194 1161 254 1172 302 1162 S405 1129 455 1118",
  "M455 1118 C485 1139 550 1173 573 1222 S620 1310 693 1330",
  "M693 1330 C745 1336 793 1295 811 1251 S816 1162 842 1113 C862 1078 909 1062 953 1042 S937 971 885 928 C841 912 816 896 773 887 S680 872 624 861 S509 841 452 827 C368 808 276 792 224 824 S123 858 74 843 C45 786 55 697 86 653 S104 543 103 480 S117 366 91 269"
 ],
 "3": [
  "M148 810 C185 760 214 690 266 637 S318 536 346 445",
  "M346 445 C385 480 437 499 454 538 S435 632 431 698 S431 828 438 889",
  "M438 889 C480 867 505 811 496 753 S459 668 466 610 C473 540 485 473 520 421 S551 322 582 289 S606 246 620 223",
  "M620 223 C674 222 735 236 779 260 S797 319 774 349 C755 389 706 415 680 454 S622 494 620 532 C650 553 703 582 731 600",
  "M731 600 C690 578 649 556 620 532 C630 496 678 480 700 442 S746 389 774 349 C807 317 841 301 878 310 S954 315 1010 292",
  "M1010 292 C949 321 912 325 874 311 S802 321 774 349 C755 388 715 416 697 448 S643 495 620 532 C652 556 698 573 731 600 S843 632 874 668 C897 710 862 750 820 782",
  "M820 782 C863 754 900 715 874 668 S898 621 932 594 C961 560 975 527 1004 490",
  "M1004 490 C1051 510 1096 539 1108 580 S1105 669 1107 713 S1123 774 1128 811",
  "M1128 811 C1124 849 1085 854 1086 884 S1135 921 1142 948 C1103 973 1081 1004 1048 1029 S1001 1076 965 1090"
 ]
};
function routeMarkup(act,def,visible,profile,current){const ids=new Set(visible.map(v=>v.stageId));return `<svg class="journey-progress" viewBox="0 0 ${def.width} ${def.height}" aria-hidden="true">${(def.progressRoutes||progressRoutes[act]||[]).map((d,i)=>{const from=(act-1)*10+i+1,to=from+1;if(!ids.has(from)||!ids.has(to))return '';const state=profile.cleared[to]?'complete':to===current?'current':'next';return `<path class="progress-underlay" d="${d}" vector-effect="non-scaling-stroke"/><path data-from="${from}" data-to="${to}" class="progress-${state}" d="${d}" vector-effect="non-scaling-stroke"/>`;}).join('')}</svg>`;}
function bookRecords(app,id){
 const reviewed=G.HonroAct23V4Reviewed?.journals?.(app.profile,id)||[G.HonroAct23V4Reviewed?.journal(app.profile,id)].filter(Boolean),actions=(G.HonroClearReportUI?.journal(app,id)||'')+(G.HonroActEndings?.replayButton?.(app,id)||'')+reviewed.map(r=>`<p data-reviewed-row="${esc(r.rowId)}">${esc(r.text)}</p>`).join('');
 return actions?`<details class="journey-records"><summary aria-label="선택한 길목의 보고서와 막 엔딩 기록">기록</summary><div class="journey-record-menu">${actions}</div></details>`:'';
}
function book6Body(app,view,def){
 const visible=def.stages.filter(row=>row.stageNumber<=view.through), selected=visible.find(row=>row.stageNumber===app.journeySelection)||visible.at(-1);
 const reached=row=>!view.debug&&(view.finished||row.stageNumber<view.through);
 const isInterior=row=>row.realm==='무명사 안';
 const pins=visible.map(row=>{
  const id=row.stageNumber, here=id===view.current, passed=reached(row), picked=id===selected.stageNumber;
  return `<button type="button" class="journey-pin ${passed?'passed':''} ${here?'current':''} ${picked?'selected':''} ${isInterior(row)?'journey6-inner':'journey6-outer'}" data-action="journey-select" data-id="${id}" style="left:${row.x/def.width*100}%;top:${row.y/def.height*100}%;--label-side:${row.labelOffsetX}" aria-label="6막 ${id-50}장 ${esc(row.mapLabel)} · ${here?'현재 길목':passed?'지나온 길':view.debug?'선택 가능':'산문'}" aria-pressed="${picked}" ${here?'aria-current="location"':''}><i>${id-50}</i><span>${esc(row.mapLabel)}</span></button>`;
 }).join('');
 const routes=`<svg class="journey-progress" viewBox="0 0 ${def.width} ${def.height}" aria-hidden="true">${def.progressRoutes.slice(0,visible.length-1).map((d,i)=>{
  const from=visible[i],to=visible[i+1],cross=isInterior(from)!==isInterior(to);
  return `<path class="progress-underlay${to.stageNumber===60?' journey6-return-underlay':''}" d="${d}" vector-effect="non-scaling-stroke"/><path data-from="${from.stageNumber}" data-to="${to.stageNumber}" class="${reached(to)?'progress-complete':'progress-current'} ${cross?'journey6-fold':to.stageNumber===60?'journey6-return':isInterior(to)?'journey6-inside':'journey6-outside'}" d="${d}" vector-effect="non-scaling-stroke"/>`;
 }).join('')}</svg>`;
 const fog=view.debug||view.finished?'':`<svg class="journey-fog" viewBox="0 0 ${def.width} ${def.height}" aria-hidden="true"><defs><radialGradient id="journey6-reveal"><stop offset=".26" stop-color="black"/><stop offset="1" stop-color="black" stop-opacity="0"/></radialGradient><mask id="journey6-fog"><rect width="100%" height="100%" fill="white"/>${visible.map(v=>`<ellipse cx="${v.x}" cy="${v.y}" rx="285" ry="265" fill="url(#journey6-reveal)"/>`).join('')}</mask></defs><rect width="100%" height="100%" fill="#0a161a" opacity=".80" mask="url(#journey6-fog)"/></svg>`;
 const tags=(def.realms||[]).filter(r=>r.first<=view.through).map(r=>`<span class="journey6-realm ${r.first===51?'outside':'inside'}" aria-hidden="true" style="left:${r.x/def.width*100}%;top:${r.y/def.height*100}%">${esc(r.label)}</span>`).join('');
 const here=selected.stageNumber===view.current, short=view.debug?'검수 모드':view.readable?here?'현재 길목':view.finished?'여정 완료':'지나온 길':'이어가기 기록 확인 필요';
 // A destination's narrative annotation only becomes readable after the journey gets there.
 const note=reached(selected)?esc(selected.note):'';
 const action=view.debug?`<button class="primary" data-action="journey-travel" data-id="${selected.stageNumber}">진입</button>`:here?'<button class="primary" data-action="rest">쉼터에서 이어가기</button>':'';
 return {pins:tags+pins,routes,fog,details:`<div class="journey6-detail"><p>${esc(selected.realm)} · 6막 ${selected.stageNumber-50}장 · ${short}</p><h2>${esc(selected.mapLabel)}</h2>${note?`<p>${note}</p>`:''}</div>${action}`};
}
function bookDestination(app,selected,endSelected){
 const id=selected.stageId,rest=hasRest(id),floating=!!bookOverlay(app);
 const saved=active(app.profile)?.honroStage===id&&hubEnabled();
 const here=floating&&restNext(app)?.stageId===id&&hubEnabled();
 const label=saved?'전투 재개':endSelected||rest?'휴식터로':hubEnabled()&&app.profile.cleared[id]?'다시 걷기':'진입';
 const note=hubEnabled()&&!endSelected?[here?'현재 휴식터':null,status(app.profile,selected),rest?(here?null:'휴식터 있음'):'휴식 없이 이어지는 장입니다'].filter(Boolean).join(' · '):endSelected?'막 끝 · 휴식':status(app.profile,selected);
 const action=saved?'data-action="continue"':`data-action="journey-travel" data-id="${endSelected?'end':id}"`;
 const canEnter=!here||saved;
 const exitOnly=endSelected&&G.HonroTopview?.cteCampaign;
 return `<div><h2>${esc(selected.place)}</h2><p>${esc(note)}</p></div>${bookRecords(app,id)}${canEnter&&!exitOnly?`<button class="primary" ${action}>${label}</button>`:''}`;
}
function bookMarkup(app){
 const p=app.profile,d=data(),act=app.journeyAct||actOf(currentId(p)),def=mapDefinition(act),finished=!active(p)&&!d.next(p),allowed=actOpen(p,act,app.debugMode),places=allowed?actPlaces(act):[],visible=places.filter(v=>unlocked(p,v,app.debugMode)),endSelected=app.journeySelection==='end'&&finished&&act===actOf(d.ending.stageId);
 const special=act===6&&allowed&&def?book6Body(app,journal6(app),def):null;
 const selected=endSelected?d.ending:visible.find(v=>v.stageId===app.journeySelection)||null,current=currentId(p);
 const hub=bookOverlay(app)?restNext(app)?.stageId:null,latest=d.next(p)?.stageId,saved=active(p)?.honroStage;
 const pins=visible.map(v=>{const anchor=mapAnchor(act,v.stageId);if(!anchor)return '';const id=v.stageId,passed=!!p.cleared[id],here=id===(hubEnabled()?hub:current),picked=endSelected?id===d.ending.stageId:selected?.stageId===id;
   const resting=hubEnabled()&&hasRest(id),ongoing=hubEnabled()&&id===saved,next=hubEnabled()&&id===latest;
   const marks=resting||ongoing||next?`<b class="journey-pin-marks" aria-hidden="true">${resting?'♨':''}${next?' ◆':''}${ongoing?' ◉':''}</b>`:'';
   return `<button class="journey-pin ${passed?'passed':''} ${here?'current':''} ${picked?'selected':''}" data-action="journey-select" data-id="${v.stageId}" style="left:${anchor.x/def.width*100}%;top:${anchor.y/def.height*100}%;--label-side:${anchor.labelOffsetX<0?-1:1}" aria-label="${v.stageId}장 ${esc(anchor.mapLabel)} · ${status(p,v)}${here&&hubEnabled()?' · 현재 휴식터':''}${next&&ongoing?' · 다음 여정':''}${resting?' · 휴식터 있음':''}" aria-pressed="${picked}" ${here?'aria-current="location"':''}><i>${v.stageId}</i><span>${passed?'✓ ':''}${esc(anchor.mapLabel)}${marks}</span></button>`;}).join('');
 // Fog reveals only already-authorized places; no locked names, disabled pins,
 // or interactions are emitted. Art never grants progression permissions.
 const fog=allowed&&visible.length<places.length?`<svg class="journey-fog" viewBox="0 0 ${def.width} ${def.height}" aria-hidden="true"><defs><radialGradient id="journey-reveal"><stop offset=".3" stop-color="black"/><stop offset="1" stop-color="black" stop-opacity="0"/></radialGradient><mask id="journey-fog-mask"><rect width="100%" height="100%" fill="white"/>${visible.map(v=>{const a=mapAnchor(act,v.stageId);return `<ellipse cx="${a.x}" cy="${a.y}" rx="280" ry="240" fill="url(#journey-reveal)"/>`;}).join('')}</mask></defs><rect width="100%" height="100%" fill="#081416" opacity=".92" mask="url(#journey-fog-mask)"/></svg>`:'';
 const routes=allowed&&def?routeMarkup(act,def,visible,p,hubEnabled()?latest:current):'';
 const details=!selected?'<div><p>길목을 선택하세요.</p></div>':bookDestination(app,selected,endSelected);
 const tabs=Array.from({length:6},(_,i)=>{const n=i+1,implemented=n===6?!!G.HonroAct6Journey:H.stages.some(s=>(s.act||1)===n),open=actOpen(p,n,app.debugMode);return `<button data-action="journey-act" data-id="${n}" aria-pressed="${act===n}" aria-label="${n}막${!implemented?' · 준비 중':!open?' · 잠김':''}" ${open?'':'disabled'}><span>${n}막</span></button>`;}).join('');
 const floating=!!bookOverlay(app);
 const heading=floating?
  `<h1 id="journey-sheet-title">여정첩</h1><nav class="journey-acts" aria-label="막 선택">${tabs}</nav><button type="button" class="journey-close" data-journey-close aria-label="여정첩 닫기">×</button>`:
  `<button class="journey-exit" data-action="rest" aria-label="휴식터로 돌아가기" data-tooltip="휴식터로 돌아가기">‹</button><nav class="journey-acts" aria-label="막 선택">${tabs}</nav><button class="journey-fit" data-action="journey-fit" aria-label="지도 맞춤" aria-describedby="journey-help" data-tooltip="지도 맞춤 · 키보드: + / − 확대, 0 맞춤, 방향 키 이동">⛶</button>`;
 return `<main class="screen journey-screen journey-image-screen journey-act-${act}" ${floating?'role="dialog" aria-modal="true" aria-labelledby="journey-sheet-title"':''}><header class="journey-heading" aria-label="여정첩">${heading}<span id="journey-help" class="journey-sr-help">드래그·방향 키로 이동, 휠·두 손가락·더하기/빼기 키로 확대와 축소, 0 키로 지도 맞춤.</span></header><section class="journey-map-viewport" aria-label="${act}막 지리와 지나온 길">${special?`<aside class="journey6-legend"><strong>${esc(def.title)}</strong><span>실선 같은 공간 · 점선 접힌 길</span></aside>`:''}${allowed&&def?`<div class="journey-map-scroll" tabindex="0" aria-label="여정 지도" aria-describedby="journey-help"><div class="journey-map" style="--journey-zoom:${app.journeyZoom||1};aspect-ratio:${def.width}/${def.height}"><div class="journey-image-host" aria-hidden="true"></div>${special?.fog??fog}${special?.routes??routes}${special?.pins??pins}</div></div><p class="journey-image-status" role="status">지도를 불러오는 중입니다. 길목은 선택할 수 있습니다.</p>`:'<p>이전 막을 완료하면 지도가 열립니다.</p>'}</section><section class="journey-detail" aria-live="polite">${special?.details??details}</section></main>`;
}

const bookOverlay=app=>G.HonroMaintenance?app.root.querySelector('.journey-overlay'):null;
function closeBook(app,overlay){
 if(app.screen!=='journey'||app.modal.classList.contains('open'))return;
 overlay.querySelector('.journey-map-scroll')?._journeyCancel?.();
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
  if(event.target===overlay||event.target.closest('[data-journey-close]'))closeBook(app,overlay);
 });
 overlay.addEventListener('keydown',event=>{
  if(app.modal.classList.contains('open'))return;
  if(event.key==='Escape'){
   const records=overlay.querySelector('.journey-records[open]');
   if(records){records.open=false;records.querySelector('summary')?.focus();}
   else closeBook(app,overlay);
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
function renderBook(app,focus=false){
 const host=bookOverlay(app)||app.root,actSelected=document.activeElement?.closest?.('[data-action="journey-act"]');
 host.innerHTML=bookMarkup(app);mountBook(app);
 if(focus)host.querySelector(actSelected?`[data-action="journey-act"][data-id="${app.journeyAct}"]`:'[data-journey-close]')?.focus({preventScroll:true});
}
function captureBook(app){
 if(app.screen!=='journey')return null;
 const viewport=document.querySelector('.journey-map-scroll'),overlay=bookOverlay(app);
 viewport?._journeyCancel?.();
 return {node:app.root.firstElementChild,overlay,act:app.journeyAct,layer:app.journeyLayer,selection:app.journeySelection,zoom:app.journeyZoom,left:viewport?.scrollLeft||0,top:viewport?.scrollTop||0,focus:document.activeElement};
}
function restoreBook(app,book){
 app.screen='journey';app.journeyAct=book.act;app.journeyLayer=book.layer;app.journeySelection=book.selection;app.journeyZoom=book.zoom;
 app.root.replaceChildren(...(book.overlay?[book.node,book.overlay]:[book.node]));
 layoutBook(app);G.HonroJourneyImages.mount(app);
 const viewport=document.querySelector('.journey-map-scroll');
 if(viewport){viewport.scrollLeft=book.left;viewport.scrollTop=book.top;}
 layoutLabels();book.focus?.focus?.({preventScroll:true});
 app.journeyInputAfter=performance.now()+350;app.updateAudio();
}
function layoutLabels(){
 const viewport=document.querySelector('.journey-map-scroll');if(!viewport?.getBoundingClientRect)return;const vr=viewport.getBoundingClientRect(),pins=[...viewport.querySelectorAll('.journey-pin')],placed=[];
 const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
 const anchors=pins.map(pin=>{const r=pin.getBoundingClientRect();return {pin,x:r.left+r.width/2,y:r.top+r.height/2};});
 anchors.sort((a,b)=>Number(b.pin.classList.contains('selected'))-Number(a.pin.classList.contains('selected')));
 for(const a of anchors){const label=a.pin.querySelector('span'),w=label.offsetWidth,h=label.offsetHeight,left=[-24-w,-h/2],right=[24,-h/2],side=Number(a.pin.style.getPropertyValue('--label-side'));
  const candidates=[...(side<0?[left,right]:[right,left]),[-w/2,-26-h],[-w/2,26],[24,22],[-24-w,22],[24,-22-h],[-24-w,-22-h]];
  const visible=a.x>=vr.left&&a.x<=vr.right&&a.y>=vr.top&&a.y<=vr.bottom;
  let best=null;for(let [dx,dy] of candidates){
   // On the 6막 atlas a visible pin's label must fit before overlap scoring.
   // Otherwise a long label near the frame can be selected half offscreen.
   if(visible&&viewport.closest('.journey-act-6')&&w<=vr.width-8&&h<=vr.height-8){
    dx=Math.min(vr.right-4-w-a.x,Math.max(vr.left+4-a.x,dx));
    dy=Math.min(vr.bottom-4-h-a.y,Math.max(vr.top+4-a.y,dy));
   }
   const rect={left:a.x+dx,top:a.y+dy,right:a.x+dx+w,bottom:a.y+dy+h};let score=0;
   if(visible)score+=100*(Math.max(0,vr.left+3-rect.left)+Math.max(0,rect.right-vr.right+3)+Math.max(0,vr.top+3-rect.top)+Math.max(0,rect.bottom-vr.bottom+3));
   for(const b of anchors)score+=overlap(rect,{left:b.x-20,right:b.x+20,top:b.y-20,bottom:b.y+20})*10;
   for(const b of placed)score+=overlap(rect,b)*4;
   if(!best||score<best.score)best={dx,dy,rect,score};
  }
  label.style.transform=`translate(${best.dx}px,${best.dy}px)`;placed.push(best.rect);
 }
}
function layoutBook(app){const viewport=document.querySelector('.journey-map-scroll'),map=document.querySelector('.journey-map'),def=mapDefinition(app.journeyAct);if(!viewport||!map||!def)return;const base=Math.max(viewport.clientWidth||360,(viewport.clientHeight||400)*def.width/def.height,app.journeyAct===6?Math.min(800,Math.max(410,Math.round((viewport.clientHeight||650)*.70))):app.journeyAct===2?680:920);map.dataset.baseWidth=String(base);const minimum=Math.min(viewport.clientWidth/base,viewport.clientHeight*def.width/def.height/base);app.journeyZoom=Math.max(minimum,Math.min(1.8,app.journeyZoom||1));map.style.setProperty('--map-base-width',base+'px');map.style.setProperty('--journey-zoom',String(app.journeyZoom));layoutLabels();}
function revealBook(app){const viewport=document.querySelector('.journey-map-scroll'),map=document.querySelector('.journey-map'),id=app.journeySelection==='end'?data().ending.stageId:app.journeySelection,anchor=mapAnchor(app.journeyAct,id),def=mapDefinition(app.journeyAct);if(!viewport||!map||!anchor)return;viewport.scrollLeft=Math.max(0,map.offsetLeft+anchor.x/def.width*map.clientWidth-viewport.clientWidth/2);viewport.scrollTop=Math.max(0,map.offsetTop+anchor.y/def.height*map.clientHeight-viewport.clientHeight/2);layoutLabels();}
function zoomBook(app,zoom,clientX,clientY,fromX=clientX,fromY=clientY){
 if(app.screen!=='journey'||!Number.isFinite(zoom))return;
 const viewport=document.querySelector('.journey-map-scroll'),map=document.querySelector('.journey-map');if(!viewport||!map)return;
 const rect=map.getBoundingClientRect(),fx=(fromX-rect.left)/map.clientWidth,fy=(fromY-rect.top)/map.clientHeight;
 app.journeyZoom=zoom;layoutBook(app);const nextRect=map.getBoundingClientRect();
 viewport.scrollLeft+=nextRect.left+fx*map.clientWidth-clientX;viewport.scrollTop+=nextRect.top+fy*map.clientHeight-clientY;layoutLabels();
}
function fitBook(app){const viewport=document.querySelector('.journey-map-scroll'),map=document.querySelector('.journey-map'),def=mapDefinition(app.journeyAct);if(!viewport||!map||!def)return;const base=Number(map.dataset.baseWidth);zoomBook(app,Math.min(viewport.clientWidth/base,viewport.clientHeight*def.width/def.height/base),0,0);
 // Fitting the 6막 atlas means showing the full plate, not panning toward
 // the selected pin. Pin-label overflow can make a fitting atlas scrollable.
 if(app.journeyAct===6){viewport.scrollLeft=0;viewport.scrollTop=0;layoutLabels();return;}
 revealBook(app);}
function mountBook(app){
 const viewport=document.querySelector('.journey-map-scroll');if(!viewport||typeof viewport.addEventListener!=='function')return;
 layoutBook(app);G.HonroJourneyImages.mount(app);let labelFrame=0;viewport.addEventListener('scroll',()=>{if(!labelFrame)labelFrame=requestAnimationFrame(()=>{labelFrame=0;if(viewport.isConnected)layoutLabels();});});viewport._journeyResize=()=>{viewport._journeyCancel?.();layoutBook(app);revealBook(app);};
 viewport.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey)return;const r=viewport.getBoundingClientRect();if(['+','=','-','0'].includes(e.key)){e.preventDefault();e.stopPropagation();if(e.key==='0')fitBook(app);else zoomBook(app,(app.journeyZoom||1)*(e.key==='-'?.85:1.18),r.left+r.width/2,r.top+r.height/2);}});
 const contacts=new Map();let moved=false,pinchZoom=1;viewport._journeyCancel=()=>{if(contacts.size)moved=true;contacts.clear();viewport.classList.remove('dragging');};
 const pinch=()=>{const [a,b]=contacts.values();return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:Math.hypot(a.x-b.x,a.y-b.y)}:null;};
 viewport.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;if(!contacts.size)moved=false;
  contacts.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});
  // Capture on the original pin so an unmoved touch still produces its normal
  // click. Capture keeps a drag alive when it leaves the map's visible edge.
  (e.target.closest('button')||viewport).setPointerCapture?.(e.pointerId);
  if(contacts.size===2)pinchZoom=app.journeyZoom||1;
  if(contacts.size>1){moved=true;viewport.classList.add('dragging');}
 });
 viewport.addEventListener('pointermove',e=>{
  const point=contacts.get(e.pointerId);if(!point)return;
  const before=pinch(),dx=e.clientX-point.x,dy=e.clientY-point.y;point.x=e.clientX;point.y=e.clientY;
  if(before){const after=pinch();pinchZoom*=Math.max(1,after.gap)/Math.max(1,before.gap);zoomBook(app,pinchZoom,after.x,after.y,before.x,before.y);}
  else if(moved||Math.hypot(point.x-point.startX,point.y-point.startY)>5){moved=true;viewport.classList.add('dragging');viewport.scrollLeft-=dx;viewport.scrollTop-=dy;}
 });
 const stop=e=>{if(e.type!=='pointerup'&&contacts.has(e.pointerId))moved=true;contacts.delete(e.pointerId);if(contacts.size>1)pinchZoom=app.journeyZoom||1;if(!contacts.size)viewport.classList.remove('dragging');};
 for(const type of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(type,stop);
 viewport.addEventListener('click',e=>{if(moved&&e.detail!==0){e.preventDefault();e.stopPropagation();}},{capture:true});
 viewport.addEventListener('wheel',e=>{
  e.preventDefault();if(!e.deltaY||contacts.size)return;
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?viewport.clientHeight:1);
  zoomBook(app,(app.journeyZoom||1)*Math.exp(-Math.max(-1000,Math.min(1000,delta))*.0014),e.clientX,e.clientY);
 },{passive:false});
}
function showBook(app,id,layer,act){
 if(G.HonroActEndings?.show(app))return;if(app.screen==='battle'&&app.engine)return requestRest(app);
 const d=data(),target=id==='end'?d.ending:d.at(+id)||d.at(app.journeySelection)||d.at(currentId(app.profile))||d.places[0];
 const six=journal6(app);
 act=Number(act)||(six&&!six.debug&&app.screen==='rest'?6:actOf(target.stageId));
 openBookOverlay(app);
 if(act===6&&six){
  if(app.screen==='rest')app.stopBattle();
  app.close();app.screen='journey';app.journeyAct=6;app.journeyLayer=null;app.journeyZoom=1;
  app.journeySelection=six.debug?((+id>=51&&+id<=60)?+id:51):six.current||six.through;
  renderBook(app,true);fitBook(app);app.updateAudio();return;
 }
 if(app.journeyAct===6)app.journeyZoom=1;
 if(!actOpen(app.profile,act,app.debugMode))act=1;
 const places=actPlaces(act),layers=[...new Set(places.map(v=>v.layer))];layer=layers.includes(layer)?layer:places.find(v=>v.stageId===target.stageId)?.layer||layers[0];
 app.stopBattle();app.close();app.screen='journey';app.journeyAct=act;app.journeyLayer=layer;app.journeyZoom??=1;
 const visible=places.filter(v=>unlocked(app.profile,v,app.debugMode));
 app.journeySelection=id==='end'&&!active(app.profile)&&!d.next(app.profile)&&act===actOf(d.ending.stageId)?'end':visible.some(v=>v.stageId===target.stageId)?target.stageId:visible[0]?.stageId||null;
 renderBook(app,true);revealBook(app);app.updateAudio();
}
function selectBook(app,id){if(app.screen!=='journey')return;
 if(app.journeyAct===6){
  const view=journal6(app),def=mapDefinition(6),q=Number(id),el=document.querySelector('.journey-map-scroll');
  if(!view||q>view.through||!def?.stages.some(row=>row.stageNumber===q))return;
  const pos=[el?.scrollLeft||0,el?.scrollTop||0];app.journeySelection=q;
  renderBook(app);
  const viewport=document.querySelector('.journey-map-scroll');if(viewport){[viewport.scrollLeft,viewport.scrollTop]=pos;layoutLabels();}
  app.root.querySelector(`[data-action="journey-select"][data-id="${q}"]`)?.focus?.({preventScroll:true});return;
 }
 const place=id==='end'?data().ending:data().at(+id);if(!place||actOf(place.stageId)!==app.journeyAct||!actOpen(app.profile,app.journeyAct,app.debugMode)||!unlocked(app.profile,place,app.debugMode))return;app.journeySelection=!active(app.profile)&&!data().next(app.profile)&&place.stageId===data().ending.stageId?'end':+id;renderBook(app);revealBook(app);document.querySelector(`[data-action="journey-select"][data-id="${id}"]`)?.focus?.({preventScroll:true});}
function canTravel(app,id){const place=data().at(id);return !!place&&actOpen(app.profile,actOf(id),app.debugMode)&&unlocked(app.profile,place,app.debugMode);}
function discardBattle(app){
 // The caller has explicit approval. Persist growth before severing both live
 // and serialized combat, so a later autosave/page reload cannot resurrect it.
 const b=app.engine&&!app.training&&!app.customMap?app.engine.b:active(app.profile);
 app.stopBattle();observeGrowth(app,b);
 if(!app.profile.honroGrowth&&b?.honroGrowth?.ledger)app.profile.honroGrowth=clone(b.honroGrowth.ledger);
 app.profile.honroBattle=null;delete app.profile.honroCampPending;delete app.profile.honroMapRestart;
 if(b?.honroSplit)G.HonroSplitCampaign.restartForMap(app.profile,b.honroStage,b.honroSplit);
 delete state(app.profile).pendingDirect;app.honroRouteRetry=null;app.dirty=false;app.persist();
}
function launch(app,id,kind){
 // App.launch commits the new battle after mounting. Keep the previous
 // snapshot present through preparation and growth reconciliation.
 if(hubEnabled()){
  app.close();
  const commit=()=>{app.pendingJourneyLaunch=null;app.launch(id);app.journeyInputAfter=performance.now()+400;};
  if(!G.HonroTopview?.beginRestDeparture?.(app,id,kind,commit))commit();
  return;
 }
 if(G.HonroCampaignEntry?.defer(app,id,()=>launch(app,id,kind)))return;
app.pendingJourneyLaunch=null;delete state(app.profile).pendingDirect;delete state(app.profile).restStageId;const split=app.profile.honroSplitCampaign;if(split&&!split.finished&&id!==split.stage&&id!==split.nextStage)delete app.profile.honroSplitCampaign;app.launch(id);app.journeyInputAfter=performance.now()+400;if(app.engine&&!app.training){app.engine.b.honroJourneyReplay=kind==='replay';app.profile.honroBattle=clone(app.engine.b);app.persist();}}
function travel(app,id){if(app.screen==='journey'&&id==='end'&&app.journeySelection==='end'&&!data().next(app.profile)&&!active(app.profile))return requestMove(app,{action:'rest',id:null});if(app.screen!=='journey'||+app.journeySelection!==Number(id)||!canTravel(app,id))return;if(hasRest(id))return hubEnabled()?enterRest(app,Number(id)):requestMove(app,{action:'rest',id:Number(id)});return requestLaunch(app,id,app.profile.cleared[id]?'replay':'next');}
function returnFromPractice(app){
 const hub=app.practiceHub;
 if(!hub||!app.practiceProfile)return app.showTitle();
 // Return to the displayed hub without running its arrival and save hooks again.
 app.stopBattle();app.close();app.practiceHub=null;app.cls=hub.cls;app.restReturnView=hub;
 app.screen='rest';renderRest(app);app.updateAudio();
}
function enterRest(app,id){app.journeyInputAfter=performance.now()+400;app.close();const s=state(app.profile),destination=resolveDestination(app,id);s.restStageId=destination.restStageId;s.departureStageId=destination.targetStageId;if(app.debugMode){app.debugRestStage=destination.restStageId;app.prepareDebugCamp();}showRest(app);}
function debugOpening(app){
 if(!app.debugMode||app.screen!=='title')return false;
 return G.HonroCampaignStills?.openFresh(app,()=>{
  const p=app.profile,s=state(p);
  p.honroBattle=null;p.saved=null;p.lastStage=1;p.mapNode=1;
  delete p.honroMapRestart;delete p.honroActEnding;delete p.honroMapStory;
  delete p.honroCampPending;delete s.story;delete s.pendingDirect;
  G.HonroTopview?.rearmDebugHints?.(app);
  enterRest(app,1);
 },{debugReplay:true});
}
function titleRestStage(app){
 const p=app.profile,j=p.honroJourney??{},b=active(p);
 if(canSuspend(p,b)){
  const selected=j.story?.stageId??j.restStageId;
  return hasRest(selected)&&canTravel(app,selected)?selected:b.honroStage;
 }
 return resolveDestination(app,j.restStageId||hubId(app)).restStageId;
}
function requestRest(app){
 if(G.HonroActEndings?.show(app))return;
 if(G.HonroCampaignStills?.openFresh(app,()=>requestRest(app)))return;
 if(hubEnabled()&&!app.training&&!app.customMap){
  const p=app.profile,b=app.engine?.b||active(p),s=state(p);
  if(p.honroMapRestart||b&&!canSuspend(p,b)&&!app.debugMode){
   if(app.screen==='battle')return app.showTitle();
   return app.continue();
  }
  if(!b&&app.screen==='title'){
   if(s.pendingDirect&&s.pendingDirect===data().next(p)?.stageId)return launch(app,s.pendingDirect,'next');
   if(s.restStageId)return showRest(app);
  }
  if(canSuspend(p,b)){
   if(!['title','battle'].includes(app.screen))return showRest(app);
   const selected=app.screen==='title'?(s.story?.stageId??s.restStageId):null;
   return enterRest(app,hasRest(selected)&&canTravel(app,selected)?selected:b.honroStage);
  }
 }
 // Practice/custom maps own no campaign battle; returning preserves their
 // protected owner. A later explicit campaign entry still asks to replace it.
 if(app.training||app.customMap||G.HONRO_EMBEDDED)return showRest(app);
 if(['rest','camp','journey'].includes(app.screen)&&!active(app.profile))return showRest(app);
 // A cleared chapter can leave an uninterrupted direct handoff in the save.
 // Resume it before choosing an older hub, which would mask pendingDirect.
 if(app.screen==='title'&&!active(app.profile)&&state(app.profile).pendingDirect&&state(app.profile).pendingDirect===data().next(app.profile)?.stageId)return showRest(app);
 return requestMove(app,{action:'rest',id:hubId(app)});
}
function requestMove(app,move){
 if(G.HonroActEndings?.show(app))return;
 const b=app.engine&&!app.training?app.engine.b:active(app.profile);
 if(move.action==='launch'&&app.screen==='rest'&&!canSuspend(app.profile,b))return executeMove(app,move);
 if(b){
  app.pendingJourneyLaunch={...move,session:b.session,profile:app.profile,returnMenu:app.screen==='battle'&&app.modalKind==='pause-dialog'?'pause':null};
  if(hubEnabled()&&move.action==='launch'){
   const destination=data().at(move.id),saved=data().at(b.honroStage);
   app.open(`<h2>${esc(destination.place)} · 새 전투</h2><p>${esc(saved?.place||'현재 장')}의 저장된 전투 진행을 잃습니다. 성장과 완료 기록은 유지됩니다.</p><div class="actions"><button data-action="cancel-journey-launch">취소</button><button class="primary" data-action="confirm-journey-launch">새로 시작</button></div>`,'journey-confirm');
   app.pendingJourneyLaunch={...move,session:b.session,profile:app.profile};
   return;
  }
  const returning=move.action==='rest';
  app.open(`<h2>${returning?'휴식터로 돌아갈까요?':'스테이지에 진입할까요?'}</h2><p>진행 중인 전투는 초기화됩니다. ${returning?'휴식터로 돌아가시겠습니까?':'새 전투를 시작하시겠습니까?'}</p><p>성장과 완료 기록은 유지됩니다.</p><div class="actions"><button data-action="cancel-journey-launch">취소</button><button class="primary" data-action="confirm-journey-launch">${returning?'돌아가기':'새로 시작'}</button></div>`,'journey-confirm');return;
 }
 executeMove(app,move);
}
function executeMove(app,move){if(move.action==='rest')return enterRest(app,move.id);return launch(app,move.id,move.kind);}
function requestLaunch(app,id,kind='next'){
 id=Number(id);if(!['rest','camp','journey'].includes(app.screen)||!canTravel(app,id))return;
 kind=app.profile.cleared[id]?'replay':'next';
 if(hubEnabled()){
  if(!G.HonroSplitCampaign.allowLaunch(app,id,false))return;
  return requestMove(app,{action:'launch',id,kind});
 }
 if(G.HonroCampaignEntry?.defer(app,id,()=>requestLaunch(app,id,kind)))return;
 requestMove(app,{action:'launch',id,kind});
}
function confirmLaunch(app){
 const pending=app.pendingJourneyLaunch;if(!pending)return;
 const b=app.engine&&!app.training?app.engine.b:active(app.profile);
 if(pending.profile!==app.profile||b?.session!==pending.session){app.pendingJourneyLaunch=null;if(pending.returnMenu==='pause')app.pause();else app.close();app.notify('저장된 전투가 바뀌었습니다. 이동할 곳을 다시 골라 주세요.');return;}
 // Load first; a failed/cancelled load leaves the approved snapshot intact.
 if(pending.action==='launch'&&G.HonroCampaignEntry?.defer(app,pending.id,()=>confirmLaunch(app)))return;
 if(hubEnabled()&&pending.action==='launch'){
  if(!canTravel(app,pending.id)||!G.HonroSplitCampaign.allowLaunch(app,pending.id,false))return;
  return launch(app,pending.id,pending.kind);
 }
 app.pendingJourneyLaunch=null;discardBattle(app);executeMove(app,pending);
}
function observeGrowth(app,b){
 if(!b||b.honroJourneyReplay||app.debugMode&&!G.HonroTopview?.cteCampaign||b.honroCustom||app.training)return;
 const s=state(app.profile),session=b.session||`${b.honroStage||app.stage?.id}:${JSON.stringify(b.startXP||{})}`;
 if(s.growthObserved?.session!==session)s.growthObserved={session,earned:{}};
 const observed=s.growthObserved.earned,cues=s.newGrowth??={};
 for(const cls of app.profile.recruited){const h=app.profile.heroes[cls],xp=b.startXP?.[cls];if(!h||!Number.isFinite(xp))continue;const total=C.pointsEarned(b.heroes?.[cls]||h),previous=observed[cls]??C.pointsEarned({xp}),earned=Math.max(0,total-previous),left=C.pointsLeft(h,cls),spent=C.pointsSpent(h,cls),remaining=cues[cls]?Math.max(0,cues[cls].spent+cues[cls].points-spent):0;observed[cls]=Math.max(previous,total);if(earned&&left)cues[cls]={stageId:b.honroStage||app.stage?.id,spent,points:Math.min(left,remaining+earned)};}
}
function recordOutcome(app,won){const b=app.engine?.b;observeGrowth(app,b);if(!won||b?.honroJourneyReplay)return;const next=data().next(app.profile),s=state(app.profile);if(next?.stageId===app.stage.id+1&&data().transitionAfter(app.stage.id)==='direct')s.pendingDirect=next.stageId;else delete s.pendingDirect;}
function resultLabel(app){if(app.customMap)return '원래 여정으로 돌아가기';const splitLabel=G.HonroSplitCampaign?.resultLabel(app);if(splitLabel)return splitLabel;if(app.engine?.b.phase==='lost')return '쉼터로 돌아가기';const next=data().next(app.profile);return app.engine?.b.honroJourneyReplay?'여정첩으로':next&&next.stageId===app.stage.id+1&&data().transitionAfter(app.stage.id)==='direct'?`${towards(next.place)} 이어 걷기`:'다음 쉼터로';}
function resultContinue(app){G.HonroRouteBranches?.continueFrom(app);if(G.HonroSplitCampaign?.resultContinue(app))return;if(!app.engine||!app.done)return;const b=app.engine.b,won=b.phase==='won',id=app.stage.id,replay=b.honroJourneyReplay;app.engine=null;app.profile.honroBattle=null;const s=state(app.profile);delete s.restStageId;delete s.departureStageId;app.close();if(won)app.debugRestStage=null;if(replay)return hubEnabled()&&b.honroJourneyReplayHub?enterRest(app,b.honroJourneyReplayHub):showBook(app,id);const next=data().next(app.profile);if(won&&next?.stageId===id+1&&data().transitionAfter(id)==='direct')return launch(app,next.stageId,'next');if(!won){delete s.pendingDirect;return enterRest(app,id);}return showRest(app);}
G.HonroRestJourney={state,hubEnabled,canSuspend,location,active,currentId,towards,chapterLabel,actOpen,actOf,hasRest,resolveDestination,restNext,departureNext,openDeparture,travel,requestRest,titleRestStage,debugOpening,arrivalLines,unspentGrowth,observeGrowth,mountRestCamera,startEntry,restMarkup,restPeople,drawPeople,drawActor,restGeometry,layoutRest,startMotion,stopMotion,frame,showRest,nextStory,saveStory,finishStory,talk,bookMarkup,showBook,selectBook,captureBook,restoreBook,zoomBook,fitBook,revealBook,requestLaunch,confirmLaunch,recordOutcome,resultLabel,resultContinue,returnFromPractice};
})(globalThis);
