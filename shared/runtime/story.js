(function(G){'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=x=>JSON.parse(JSON.stringify(x));
function host(app){let node=$('dialogue-root');if(!node){node=document.createElement('div');node.id='dialogue-root';app.root.appendChild(node);}return node;}
function actorFor(app,who){const bound=G.HonroStoryDirection?.speaker(app,who);if(bound)return bound;const actor=app.speakerUnits?.(who).find(u=>!u.dead&&u.hp>0);if(actor)return actor;return app.engine?.b.units.find(u=>u.name===who&&!u.dead&&u.hp>0)||null;}
function allowed(app,who,meta){if(meta?.act4PreviewRow&&G.HonroAct4TerrainPreview?.rowAllowed&&!G.HonroAct4TerrainPreview.rowAllowed(app,meta.act4PreviewRow))return false;if(meta?.commonReviewRevision&&!G.HonroAct23V4ReviewedCommon?.firstSpiritAllowed(app,who,meta))return false;if(meta?.reviewedCommonRevision&&!G.HonroAct23V4ReviewedCommon?.allowed(app,meta))return false;if(Number.isInteger(meta?.reviewedStage)&&!G.HonroAct23V4Reviewed?.lineAllowed(app,who,meta))return false;return G.HonroAct23V4ReviewedChapters?.dyingAllowed(app,who,meta)||speakerPresentation(who,meta).kind!=='character'||G.HonroStoryStaging?.canSpeak(app,who,meta)||app.screen!=='battle'||!!actorFor(app,who)||app.canSpeak(who);}
function history(app){if(app.training)return[];if(app.engine?.b.honroCustom)return app.engine.b.honroState.narrative??=[];return app.profile.honroNarrative??=[];}
function groups(lines){const result=[];for(const line of lines){const last=result.at(-1),a=last?.[0][2]||{},b=line[2]||{};if(last&&['storyId','waitActor','waitRound','afterAction'].every(key=>a[key]===b[key]))last.push(line);else result.push([line]);}return result;}
function remember(app,lines,title){for(const part of groups(lines)){const meta=part[0]?.[2]||{},id=meta.storyId||`${app.stage?.id||0}:${title}:${part[0]?.[1]}`,entry={id,title:meta.storyTitle||title||'길 위의 대화',lines:clone(part)};const log=history(app),old=log.findIndex(x=>x.id===id);if(old>=0)log[old]=entry;else log.push(entry);if(log.length>120)log.splice(0,log.length-120);}}
// Retain the legacy API for old callers, without an optional reading surface.
function journalHTML(){return '';}
function journal(app){app.close();}
function controls(node,app){const actions=node.querySelector('.story-actions,.narration-actions');if(actions){actions.insertAdjacentHTML('afterbegin',`<button class="ghost" data-action="dialogue-prev" ${previousIndex(app)<0?'disabled aria-disabled="true"':''}>이전</button>`);const skip=actions.querySelector('[data-action="dialogue-skip"]'),next=actions.querySelector('[data-action="dialogue-next"]');if(!node.querySelector('.story-document,.story-guide')){if(skip)skip.textContent='대화 넘기기';if(next)next.textContent='다음';}}messageSound(app);}
// Back only reads this open bundle. It never reopens a completed event.
function previousIndex(app){const d=app.dialogue;if(!d||d.staging&&!d.staging.complete||d.index>=d.lines.length)return -1;for(let i=d.index-1;i>=0;i--)if(allowed(app,d.lines[i][0],d.lines[i][2]))return i;return -1;}
function previous(app){const index=previousIndex(app);if(index<0||app.storyHistoryOpen||G.HonroTopview?.cutscenes?.advance(app,()=>previous(app))===false)return;G.HonroStoryStaging?.lineEnd(app);app.dialogue.index=index;draw(app);}
// The marker is presentation-only and deliberately excluded from saved dialogue.
function messageSound(app){const d=app.dialogue;if(!d)return;const key=d.staging&&!d.staging.complete?`motion:${d.staging.cursor}`:`line:${d.index}`;if(app.storySoundDialogue===d&&app.storySoundKey===key)return;app.storySoundDialogue=d;app.storySoundKey=key;app.audio?.play('dialogue');}
function waitForActor(app){const b=app.engine.b;return app.actorBoundary?{afterAction:b.honroState.actorTurnSerial||0}:{afterAction:(b.honroState.actorTurnSerial||0)+1,waitActor:b.active,waitRound:b.round};}
function ready(app,meta){if(G.HonroStage19Farewell?.active(app.engine.b))return true;const b=app.engine.b,u=b.units.find(u=>u.id===meta.waitActor);return (b.honroState.actorTurnSerial||0)>=(meta.afterAction||0)&&(!meta.waitActor||b.round>meta.waitRound||!u||u.acted||u.dead||app.actorBoundary===u.id);}
// Retire only the old mechanical recovery notice, including queued saves.
const keepStoryLine=line=>line[2]?.eventSource!=='campfire-kept';
function queue(app,lines){const b=app.engine?.b;if(!b)return;const hs=b.honroState;hs.storyQueue??=[];const wait=waitForActor(app);hs.storyQueue.push(...lines.filter(l=>keepStoryLine(l)&&allowed(app,l[0],l[2])).map(([who,text,meta={}])=>[who,text,{...meta,delivery:'dialogue',waitForClear:false,...wait}]));app.dirty=true;if(app.actorBoundary&&!app.dialogue&&!app.modal?.classList.contains('open')&&!app.done&&!['won','lost'].includes(b.phase))drain(app);}
// Only explicitly authored narrative events use the manual reader. Tactical warnings stay live.
function event(app,text,options={}){if(options.source==='campfire-kept')return;const hs=app.engine?.b.honroState;if(!hs)return;const source=options.source||'world-event',pending=[...(hs.storyQueue||[]),...(app.dialogue?.lines||[])];if(pending.some(l=>l[1]===text&&l[2]?.eventSource===source))return;hs.narrativeEventSerial=(hs.narrativeEventSerial||0)+1;queue(app,[['서술',text,{kind:'narration',presentation:'inline',eventSource:source,storyId:`event:${app.stage?.id}:${source}:${hs.narrativeEventSerial}`,storyTitle:app.stage?.name||'길 위의 사건'}]]);}
const stage46OpeningSnapshots=new WeakMap();
function cutsceneView(app,lines,options){
 const scene=app.scene;
 if(!G.HonroTopview?.cutscenes?.authored(app,lines,options))return;
 const camera={...(options.cutsceneView||{...app.storyCamera,viewYaw:scene.viewYaw,viewPitch:scene.viewPitch}),cutscene:true};
 app.dialogue.cutsceneView=camera;
 app.storyCamera={...camera};
 if(Number.isFinite(camera.viewYaw))scene.viewYaw=camera.viewYaw;
 if(Number.isFinite(camera.viewPitch))scene.viewPitch=camera.viewPitch;
}
function start(app,lines,options={}){if(G.HonroAct23V4?.active(app.engine?.b)&&!G.HonroAct23V4Reviewed?.accepts(app,lines)&&!G.HonroAct23V4.approvedCommon(lines))return false;const original=lines,openingBattle=app.engine?.b,fast46Opening=options.after==='entry'&&options.index===undefined&&!openingBattle?.honroStory&&G.HonroAct5?.take46OpeningSnapshot?.(openingBattle)===true;lines=lines.filter(keepStoryLine);const pruned=lines.length!==original.length;if(pruned&&options.index!==undefined)options={...options,index:original.slice(0,options.index).filter(keepStoryLine).length};const resumedEnd=pruned&&options.index!==undefined&&options.index>=lines.length;({lines,options}=G.HonroStoryStaging?.opening(app,lines,options)||{lines,options});if(options.after&&options.after!=='rest'&&!options.reviewedStage&&options.index===undefined&&!app.engine?.b.honroCustom)lines=G.HonroStoryContent.scene(`${options.after}-${app.stage?.id}`,options.title||app.stage?.name,lines);if(options.after==='outcome'&&options.index===undefined){G.HonroEncounters.finishNarrative(app);const hs=app.engine?.b.honroState;if(hs){restoreQueuedSpeech(hs);const pending=[...(hs.storyQueue||[]),...(hs.deferredStory||[]).flatMap(x=>x.lines)];lines=[...(G.HonroStoryContent.beforeOutcome?.(app,pending)||pending),...lines];hs.storyQueue=[];hs.deferredStory=[];hs.storyBanter=[];hs.banterLine=null;}}if(options.after==='outcome'&&app.engine?.b.honroState?.sodanWithdrawal?.version===2)lines=G.HonroSodanWithdrawal.outro(app.engine.b,lines);lines=G.HonroEvidenceQuests?.present(app,lines)||lines;lines=lines.filter(l=>keepStoryLine(l)&&allowed(app,l[0],l[2]));if(lines.some(l=>G.HonroStoryBarks?.isBark(l))&&!lines.every(l=>G.HonroStoryBarks?.isBark(l))){const prior=original.slice(0,options.index||0).map(l=>l[2]?.rowId),barks=lines.filter(l=>G.HonroStoryBarks.isBark(l)),reader=lines.filter(l=>!G.HonroStoryBarks.isBark(l));G.HonroStoryBarks.start(app,barks,{...options,index:barks.filter(l=>prior.includes(l[2].rowId)).length,deferDisplay:true});lines=reader;options={...options,index:reader.filter(l=>prior.includes(l[2].rowId)).length,reviewedMixed:true};}if(lines.length&&lines.every(l=>G.HonroStoryBarks?.isBark(l)))return G.HonroStoryBarks.start(app,lines,options);({lines,options}=G.HonroStoryStaging?.directed(app,lines,options)||{lines,options});({lines,options}=G.HonroStoryStaging?.reader(lines,options)||{lines,options});if(!lines.length){if(pruned&&options.index!==undefined){app.dialogue={...options,lines:[],index:0};finish(app,true);}else if(options.after==='outcome')app.outcome(true);return false;}lines=G.HonroStoryFraming?.bind(app,lines,options)||lines;app.cancelInput();app.acc=0;app.turnNotice=null;app.storyHistoryOpen=false;app.evidenceReader=null;const banter=$('banter');if(banter)banter.hidden=true;const banner=$('turn-banner');if(banner)banner.hidden=true;if(!app.dialogue&&app.scene&&!app.storyCamera)app.storyCamera={x:app.scene.x,y:app.scene.y,scale:app.scene.scale,manual:app.scene.manual};app.dialogue={...options,lines:clone(lines),index:Math.min(options.index||0,resumedEnd?lines.length:options.staging?.position==='after'&&!options.staging.waitForDialogue?lines.length:lines.length-1)};if(app.dialogue.staging){app.dialogue.staging.camera??=clone(app.storyCamera||null);app.storyCamera=clone(app.dialogue.staging.camera);app.stagingLastTime=null;if(options.index!==undefined)G.HonroStoryStaging?.restore(app);}cutsceneView(app,lines,options);if(!options.presentationOnly)remember(app,lines,options.title);if(fast46Opening&&!stage46OpeningSnapshots.has(app)){stage46OpeningSnapshots.set(app,openingBattle);try{save(app);draw(app);}finally{stage46OpeningSnapshots.delete(app);}}else{save(app);draw(app);}return true;}
// Live official Act 4 already snapshots in its persist wrapper. Reuse the
// verified compact autosave path; portable export still builds its raw copy.
function compactStoryBattle(app){return !!(app.engine&&!app.training&&!app.done&&!app.customMap&&!app.debugMode&&G.HonroAct4Campaign?.active(app.engine.b));}
function persistStory(app){return compactStoryBattle(app)?app.persist({compactAct4Autosave:true}):app.persist();}
function save(app){if(app.dialogue?.presentationOnly)return;G.HonroStoryStaging?.snapshot(app);if(app.screen==='rest'){G.HonroRestJourney?.saveStory(app);return;}if(app.engine&&!app.training){app.engine.b.honroStory=app.dialogue?clone(app.dialogue):null;if(!compactStoryBattle(app))app.profile.honroBattle=(stage46OpeningSnapshots.get(app)===app.engine.b?G.HonroAct5?.snapshot46Opening?.(app.engine.b):undefined)??clone(app.engine.b);persistStory(app);app.dirty=true;}}
function drawBust(host,actor,cls,who,meta,npc){return G.HonroPortraits.mount(host,G.HonroPortraits.storyActor(who,actor),cls,{identity:who,surface:'dialogue',framing:'dialogue',portraitExpression:meta?.portraitExpression,npcAsset:npc});}
function storyPortrait(app,who,meta,actor){
 const portrait=G.HONRO_STORY_PORTRAITS?.[who],npc=G.HonroNPCPortraits?.resolve(app,who,meta,actor),cls=actor?.cls||portrait?.class;
 const hasPortrait=!G.HonroNPCPortraits?.hidden(who,meta)&&!!(npc||portrait?.src||actor?.cls||portrait?.actor&&portrait?.class||
     ({'설오':'archer','담허':'mage','휘겸':'knight','소단':'occultist'}[who]===portrait?.class&&portrait?.class));
 return {portrait,npc,cls,hasPortrait,imageZoom:Math.max(1,Math.min(3,Number(portrait?.imageZoom)||1))};
}
function paintCinematicPortrait(app,slot,who,meta={}){
 if(!slot||!who||meta.kind!=='character')return;
 const actor=actorFor(app,who),{portrait,npc,cls,hasPortrait,imageZoom}=storyPortrait(app,who,meta,actor);
 if(!hasPortrait)return;
 slot.hidden=false;
 slot.parentElement.classList.add('has-portrait');
 if(portrait?.src){
  const image=document.createElement('img');
  image.src=portrait.src;image.alt=who;image.style.setProperty('--portrait-zoom',imageZoom);
  slot.append(image);
 }else drawBust(slot,actor,cls,who,meta,npc);
}
// Narration belongs to the current scene, never to an invented portrait or fullscreen painting.
const nonCharacters=Object.freeze({'서술':'narration','길 위의 기록':'narration','기록':'document','안내':'guide'});
function speakerPresentation(who,meta={}){const kind=['narration','document','guide'].includes(meta.kind)?meta.kind:nonCharacters[who]||'character';return {kind,label:kind==='narration'?'길 위의 기록':who};}
function speakerHeading(d,who,character=false){return `<h2 id="story-speaker">${character?'<i aria-hidden="true"></i>':''}<span class="story-speaker-name">${esc(who)}</span>${d.lines.length>1?`<span class="story-progress">${d.index+1} / ${d.lines.length}</span>`:''}</h2>`;}
function storyCopy(d,label,line,{character=false,inscription=false}={}){return `<div class="story-copy">${speakerHeading(d,label,character)}<p id="story-line"${inscription?' class="bell-base-inscription"':''}>${esc(line)}</p><div class="story-actions"><button class="ghost" data-action="dialogue-skip">대화 넘기기</button><button class="primary" data-action="dialogue-next">다음</button></div></div>`;}
function finishPage(app,node){G.HonroAct23V4Reviewed?.presented(app);controls(node,app);const next=node.querySelector('[data-action="dialogue-next"]');if(awaitAct4Receipt(app))next.disabled=true;else next.focus({preventScroll:true});save(app);}
function narration(node,d,meta,line,app){focusLine(app,null,meta);node.innerHTML=`<div class="story-overlay narration-inline"><section class="story-scene text-only-scene narration-scene" data-speaker-kind="narration" role="dialog" aria-modal="true" aria-labelledby="story-speaker" aria-describedby="story-line">${storyCopy(d,'길 위의 기록',line)}</section></div>`;}
// Only this existing chapter19 clue is the physical bell-base inscription.
function inscription(node,d,meta,line,app){focusLine(app,null,meta);node.innerHTML=`<div class="story-overlay"><section class="story-scene text-only-scene bell-inscription-scene" data-speaker-kind="document" role="dialog" aria-modal="true" aria-labelledby="story-speaker" aria-describedby="story-line">${storyCopy(d,meta.documentTitle,line,{inscription:true})}</section></div>`;}

function focusLine(app,actor,meta){
 const scene=app.scene;if(!scene||scene.cutscene)return;G.HonroStoryStaging?.focusLine(app,actor,meta);
 if(meta.act5Vista&&G.HonroAct5?.active(app.engine?.b)){
  const b=app.engine.b,well=b.honroStage===46;
  scene.goalFocus=null;scene.cinematic=null;
  scene.storyFocusPoint(b.width*(well?.50:.72),b.height*(well?.39:.42),510,well?.31:.38);
  return;
 }
 if(G.HonroStoryFraming?.focus(app,meta))return;
 const target=meta.focus?G.HonroObjectives.focus(app,meta.focus):null;
 scene.goalFocus=target||null;scene.cinematic=target?null:actor?.id||null;
 if(target)scene.storyFocusPoint?.(target.x,target.y,500);
 else if(actor)scene.storyFocus?.(actor.id,500);
 else scene.storyTween=null;
}
function cutscene(app,node,row,stage=false){
 const direction=G.HonroTopview?.cutscenes;
 if(!direction?.display(app,row,{
  previous:previousIndex(app)<0?null:()=>previous(app),next:()=>next(app),skip:()=>finish(app)
 },{stage}))return false;
 G.HonroPortraits.release?.(node);node.innerHTML='';
 paintCinematicPortrait(app,app.ui1?.battle.querySelector('.ui1-cinematic-portrait'),row[0],row[2]);
 G.HonroPortraits.prepareNext?.(app,app.dialogue.lines,app.dialogue.index);
 messageSound(app);save(app);return true;
}
function draw(app){G.HonroTooltips?.hide(true);const node=host(app),d=app.dialogue;document.body.classList.toggle('story-lock',!!d);node.closest?.('.battle')?.classList.toggle('world-outro-dialogue',G.HonroSodanWithdrawal?.worldOutroDialogue(app)||false);if(app.scene)app.scene.storyFrozen=!!d;if(!d){G.HonroTopview?.cutscenes?.close(app);G.HonroPortraits.release?.(node);G.HonroStoryFraming?.clear(app.scene);app.audio?.stop?.('dialogue');app.storyHistoryOpen=false;node.innerHTML='';if(app.scene){app.scene.goalFocus=null;app.scene.cinematic=null;app.scene.focusUntil=app.scene.speakerUntil=0;app.scene.storyRelease?.(app.storyCamera,450);}app.storyCamera=null;return;}if(d.staging&&!d.staging.complete&&cutscene(app,node,['',d.staging.steps[d.staging.cursor]?.caption],true))return;if(G.HonroStoryStaging?.draw(app,node)){controls(node,app);return;}G.HonroStoryStaging?.lineStart(app);while(d.index<d.lines.length&&!allowed(app,d.lines[d.index][0],d.lines[d.index][2]))d.index++;if(d.index>=d.lines.length){finish(app,true);return;}let [who,line,meta={}] = (G.HonroEvidenceQuests?.present(app,[d.lines[d.index]])||[d.lines[d.index]])[0];if(!d.presentationOnly)G.HonroNarrativeRevision?.reveal(app.engine?.b,d.lines[d.index]);const presentation=speakerPresentation(who,meta);meta={...meta,kind:presentation.kind};if(cutscene(app,node,[who,line,meta]))return;if(meta.kind==='guide'||who==='안내'){focusLine(app,null,meta);node.innerHTML=`<div class="story-overlay guide-overlay" style="--guide-top:${Math.ceil(Math.max(58,...['.battle-head','.minimap-dock','.allied-roster'].map(s=>document.querySelector?.(s)?.getBoundingClientRect?.().bottom||0)))+10}px"><section class="story-guide" role="dialog" aria-modal="true" aria-labelledby="guide-title" aria-describedby="story-line"><h2 id="guide-title">${esc(meta.guideTitle||'여정 목표')}${d.lines.length>1?` <span class="story-progress">${d.index+1} / ${d.lines.length}</span>`:''}</h2><p id="story-line">${esc(G.HonroActionPrompts?.text(line)??line)}</p><div class="story-actions">${d.index<d.lines.length-1?`<button class="ghost" data-action="dialogue-skip">대화 넘기기</button>`:''}<button class="primary" data-action="dialogue-next">확인</button></div></section></div>`;finishPage(app,node);return;}if(meta.kind==='narration'||who==='서술'){if(app.scene){app.scene.goalFocus=null;app.scene.cinematic=null;app.scene.storyTween=null;}narration(node,d,meta,line,app);finishPage(app,node);return;}if(G.HonroStage19Farewell?.active(app.engine?.b)&&meta.rowId==='19.beats.old-soul:20ded77694'){inscription(node,d,meta,line,app);finishPage(app,node);return;}if(d.id==='rest-interlude-v1-1-tavern'){const face=G.HonroStoryBarks?.portrait?.(who);node.innerHTML=`<div class="story-overlay tavern-arrival"><section class="story-scene dialogue-scene" role="dialog" aria-modal="true" aria-labelledby="story-speaker" aria-describedby="story-line">${face?'<div class="tavern-arrival-portrait" aria-hidden="true">'+face+'</div>':''}${storyCopy(d,who,line,{character:true})}</section></div>`;app.drawPortraits?.();finishPage(app,node);return;}const actor=actorFor(app,who);focusLine(app,actor,meta);const {portrait,npc,cls,hasPortrait,imageZoom}=storyPortrait(app,who,meta,actor);const color=G.HONRO_CONTENT.hero[cls]?.color||'#c9b37f';const portraitMarkup=hasPortrait?`<div class="story-portrait" aria-label="${esc(who)}">${portrait?.src?`<img src="${esc(portrait.src)}" alt="${esc(who)}" style="--portrait-zoom:${imageZoom}">`:''}</div>`:'';node.innerHTML=`<div class="story-overlay ${d.staging?.cues?'cinematic-story':''}"><div class="dialogue-presentation ${hasPortrait?'has-portrait':''}" style="--speaker:${color}">${portraitMarkup}<section class="story-scene dialogue-scene ${hasPortrait?'':'text-only-scene'}" data-speaker-kind="character" data-portrait-status="${hasPortrait?'available':'missing'}" role="dialog" aria-modal="true" aria-labelledby="story-speaker" aria-describedby="story-line">${storyCopy(d,who,line,{character:true})}</section></div></div>`;if(hasPortrait&&(cls||npc)&&!portrait?.src)drawBust(node.querySelector('.story-portrait'),actor,cls,who,meta,npc);G.HonroPortraits.prepareNext?.(app,d.lines,d.index);G.HonroAct3V4ReviewedDocuments?.bind(app,node);finishPage(app,node);}
function finish(app,natural=false){
 const d=app.dialogue,camera=clone(app.storyCamera||null);
 // Native Act 6 checkpoints own progress. Their cue reader must not change the carried profile.
 if(d?.presentationOnly){app.dialogue=null;draw(app);app.acc=0;return;}
 if(!d||G.HonroStoryStaging?.finish(app,natural))return;
 const battle=app.engine?.b,group=closingGroup(battle,d);
 if(!natural&&group)(battle.honroState??={}).skippedClosingDialogue=group;
 G.HonroAct4TerrainPreview?.finishReader?.(app,d,natural);
 G.HonroNarrativeRevision?.finishStory(app,d);
 G.HonroMukjongPitchDialogue?.finished(app,d,natural);
 app.dialogue=null;draw(app);app.acc=0;
 if(app.screen==='battle'&&d.reviewedStage&&!(d.reviewedMixed&&G.HonroStoryBarks?.pending(app,d.reviewedStage,d.reviewedEvent))){
  // The reviewed provider saves after closing its event. Do not persist an
  // empty cursor while that event is still open.
  if(G.HonroAct23V4Reviewed?.finished(app,d,natural))return;
 }
 save(app);
 if(d.journeyInterludeId){app.profile.seen[d.journeyInterludeId]=true;persistStory(app);}
 if(d.id){app.profile.seen[d.id]=true;app.profile.honroMapStory=null;persistStory(app);}
 if(G.HonroRestJourney?.finishStory(app,d))return;
 if(d.after==='outcome'){app.outcome(true);return;}
 app.storyCamera=camera;
 if(!drain(app)){app.storyCamera=null;if(d.after==='entry')turn(app,true);}
}
function awaitAct4Receipt(app){const line=app.dialogue?.lines?.[app.dialogue.index],id=line?.[2]?.act4PreviewRow,q=app.engine?.b?.honroAct4PreviewState;return !!(id&&q?.reader?.ids?.includes(id)&&!q.receipts?.includes(id)&&allowed(app,line[0],line[2]));}
// An explicit skip applies to the rest of this stage's authored closing dialogue.
// Gameplay still drives each event, and only rendered lines earn receipts.
const reviewedClosing={11:['gather','bell','reaction','depart'],15:['temple','depart'],16:['witness','souls','depart'],17:['load','depart'],18:['stable','knock','depart'],19:['exit-ready','return','escort-back'],20:['news','rest'],24:['depart','guide'],30:['testimony','comparison','ending']};
const act4Closing={32:['reunion','missing_four'],36:['door_falls','leave'],40:['reunion','thirteen','next']};
function closingGroup(b,d){if(!b||!d)return null;if(d.reviewedStage===b.honroStage&&reviewedClosing[b.honroStage]?.includes(d.reviewedEvent))return 'reviewed:'+b.honroStage;if(act4Closing[b.honroAct4Preview]?.some(key=>d.id===`act4-preview-${b.honroAct4Preview}-${key}`))return 'coast:'+b.honroAct4Preview;return null;}
function skipsClosing(app,d){const b=app.engine?.b,group=closingGroup(b,d);return !!group&&b.honroState?.skippedClosingDialogue===group;}
function next(app){if(!app.dialogue||app.storyHistoryOpen||awaitAct4Receipt(app))return;if(G.HonroTopview?.cutscenes?.advance(app,()=>next(app))===false||G.HonroStoryStaging?.skipMotion(app))return;G.HonroStoryStaging?.lineEnd(app);app.dialogue.index++;draw(app);}function key(app,e){if(['Space','Enter','Escape','Tab'].includes(e.code))e.preventDefault();if(e.code==='Tab'){const buttons=[...(app.ui1?.battle.querySelector('.ui1-cinematic')||host(app)).querySelectorAll('button:not(:disabled),.document-scroll')],index=buttons.indexOf(document.activeElement);buttons[(index+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus();}else if(['Space','Enter'].includes(e.code)&&!e.repeat){if(document.activeElement?.disabled)return;if(document.activeElement?.closest?.('.ui1-cinematic-actions')){document.activeElement.click();return;}if(document.activeElement?.dataset.action==='dialogue-prev')previous(app);else if(document.activeElement?.dataset.action==='dialogue-skip')finish(app);else next(app);}}
function restoreQueuedSpeech(hs){hs.storyQueue=[...(hs.banterLine?[hs.banterLine.line]:[]),...(hs.storyBanter||[]).flat(),...(hs.storyQueue||[])].filter(keepStoryLine);hs.deferredStory=(hs.deferredStory||[]).map(q=>({...q,lines:q.lines.filter(keepStoryLine)})).filter(q=>q.lines.length);hs.storyBanter=[];hs.banterLine=null;}
function drain(app){if(app.dialogue)return false;const hs=app.engine?.b.honroState;if(!hs)return false;restoreQueuedSpeech(hs);for(const line of hs.storyQueue){line[2]??={};if(line[2].afterAction===undefined)Object.assign(line[2],waitForActor(app));}const waiting=groups(hs.storyQueue),index=waiting.findIndex(lines=>ready(app,lines[0][2]));if(index<0)return false;const [selected]=waiting.splice(index,1);hs.storyQueue=waiting.flat();const lines=selected[0]?.[2]?.storyId?.includes('entry-follow-')?G.HonroStoryContent.resolveDeferred(app,{lines:selected}):selected;if(!lines.length)return drain(app);return start(app,lines,{title:lines[0][2]?.storyTitle||app.stage.name+' · 길 위의 사건'});}
function turnSide(b){return ['ally','summon'].includes(b.phase)?'ally':b.side===0?'player':'enemy';}function turnLabel(b){const side=turnSide(b);return side!=='player'&&!hasPhaseUnit(b,side)?'':{player:'아군 턴',enemy:'적군 턴',ally:'동맹군 턴'}[side];}function hasPhaseUnit(b,side){if(side==='enemy')return b.units.some(u=>u.side===1&&u.summonKind!=='eater'&&!u.eaterCapturedBy&&!u.dead&&u.hp>0);if(side==='ally'){const ids=b.honroState?.allyQueue?.ids||[];return ids.some(id=>{const u=b.units.find(v=>v.id===id);return u&&!u.dead&&u.hp>0;});}return true;}function turnPaused(app,now=performance.now()){return !!app.turnNotice&&now<app.turnNotice.pauseUntil;}
// Summons are an action interlude inside the player team turn, not a new team turn.
// Keep the last real team notice; the engine already announces the summon queue.
function turn(app,force=false){const b=app.engine?.b;if(!b||app.training||app.dialogue||app.done||b.phase==='summon')return;const side=turnSide(b),key=`${b.round}:${side}`;if(!force&&app.lastTurnNotice===key)return;app.lastTurnNotice=key;if(!hasPhaseUnit(b,side)){app.turnNotice=null;const old=$('turn-banner');if(old)old.hidden=true;return;}const now=performance.now();app.turnNotice={until:now+1050,pauseUntil:now+(side==='player'?250:0),side};app.acc=0;app.cancelInput();app.audio?.play('turn');const actor=b.phase==='ally'?b.honroState?.allyQueue?.ids[b.honroState.allyQueue.index]:b.phase==='summon'?b.summonTurn?.queue[b.summonTurn.index]:b.active;if(actor&&side!=='player')app.scene?.focusUnit(actor,1200);let node=$('turn-banner');if(!node){node=document.createElement('div');node.id='turn-banner';node.setAttribute('role','status');app.root.appendChild(node);}node.hidden=false;node.dataset.side=side;node.innerHTML=`<small>${b.round}번째 턴</small><strong>${turnLabel(b)}</strong><i></i>`;}
function tick(app,now){G.HonroStoryStaging?.tick(app,now);G.HonroTopview?.cutscenes?.tick(app,now);G.HonroStoryBarks?.tick(app,now);const b=app.engine?.b,hs=b?.honroState;if(hs&&!app.dialogue&&!app.done&&!['won','lost'].includes(b.phase)&&!app.modal?.classList.contains('open')){const due=(hs.deferredStory||[]).filter(x=>b.round>=x.round);if(due.length){hs.deferredStory=hs.deferredStory.filter(x=>!due.includes(x));const lines=due.flatMap(x=>G.HonroStoryContent.resolveDeferred(app,x));if(lines.length)queue(app,lines);else drain(app);}else drain(app);}if(app.dialogue){const d=app.dialogue;if(!allowed(app,d.lines[d.index]?.[0],d.lines[d.index]?.[2]))draw(app);}if(app.turnNotice&&now>=app.turnNotice.until){app.turnNotice=null;const node=$('turn-banner');if(node)node.hidden=true;}}
G.HonroStory={event,speakerPresentation,save,journal,journalHTML,allowed,start,queue,draw,next,previous,finish,skipsClosing,drain,turn,tick,key,turnSide,turnLabel,turnPaused};
})(globalThis);
