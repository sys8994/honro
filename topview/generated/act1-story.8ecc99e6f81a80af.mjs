import{yieldIfNeeded}from"../../web/runtime/load-data.36ebfa6c4287ef7a.js";(()=>{"use strict";(function(G){"use strict";const catalog=G.HONRO_BGM_METADATA||[];const titles=Object.freeze(Object.fromEntries(catalog.map(t=>[t.id,t.title])));const byFile=new Map(catalog.map(t=>[t.file,t.title]));function titleFor(source){let name=String(source||"").split("/").pop().split(/[?#]/)[0];try{name=decodeURIComponent(name)}catch{}const id=name.replace(/\.mp3$/i,"");return byFile.get(name)||titles[id]||id.replace(/^\[[^\]]*\]\s*\]?\s*/,"")}G.HonroMusicTitles=Object.freeze({titles:titles,titleFor:titleFor})})(globalThis)})();await yieldIfNeeded();(()=>{"use strict";(function(G){"use strict";G.HonroAudio=G.HONRO_CORE.AudioEngine})(globalThis)})();await yieldIfNeeded();(function(G){'use strict';
// One approved recording, two explicit events. No text inference or audio queue.
const INTERVAL=2,MAX_SEMITONES=5;
const ROW='12.beats.sign:a6e603d56a',cache=new WeakMap();
function record(audio){let s=cache.get(audio);if(!s){s={buffer:null,promise:null,attempts:0,retryAt:0,requests:0,decodes:0,plays:0,lastRate:null};cache.set(audio,s);}return s;}
const relevant=app=>!app.training&&!app.engine?.b.honroCustom&&(!!app.engine?.b.honroJourney||[12,18].includes(app.engine?.b.honroStage)||G.HonroAct23V4?.active(app.engine?.b)&&[11,14].includes(app.engine.b.honroStage));
function warm(app){const a=app.audio,c=a?.context;if(!relevant(app)||!a?.enabled||a.volume<=0||!c||c.state==='closed'||!G.HONRO_MUKJONG_AUDIO?.src)return Promise.resolve(false);const s=record(a);if(s.buffer)return Promise.resolve(true);if(s.promise)return s.promise;if(s.attempts>=2||performance.now()<s.retryAt)return Promise.resolve(false);
 s.attempts++;s.requests++;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
 s.promise=(async()=>{try{const r=await fetch(G.HONRO_MUKJONG_AUDIO.src,{signal:controller.signal});if(!r.ok)throw Error('Bell sample unavailable');const bytes=await r.arrayBuffer();s.decodes++;const buffer=await c.decodeAudioData(bytes);if(controller.signal.aborted||c.state==='closed')return false;s.buffer=buffer;return true;}catch{s.retryAt=performance.now()+1000;return false;}finally{clearTimeout(timer);s.promise=null;}})();return s.promise;
}
function play(app,rate,far=null){const a=app.audio,c=a?.context;if(!a?.enabled||a.volume<=0||!c||c.state!=='running'||!a.master||G.document?.hidden)return false;const s=record(a);if(!s.buffer){void warm(app);return false;}
 // Existing mute/visibility/dispose cleanup owns every voice, including this one.
 if(a.voices.size>=20){const old=a.voices.values().next().value;try{old?.stop();}catch{}if(old)a.voices.delete(old);}
 const voice=c.createBufferSource();voice.buffer=s.buffer;voice.playbackRate.value=rate;const reach=far==null?null:through(c,far);voice.connect(reach?.in??a.master);reach?.out.connect(a.master);a.voices.add(voice);voice.onended=()=>{a.voices.delete(voice);voice.disconnect();reach?.in.disconnect();reach?.out.disconnect();};voice.start();a.music?.duck?.(s.buffer.duration/rate);s.plays++;s.lastRate=rate;return true;
}
// Heard through a mountain (1) or beside the bell (0). Rock takes the stroke
// away first and leaves the hum.
function through(c,far){const low=c.createBiquadFilter(),gain=c.createGain();low.type='lowpass';low.frequency.value=9000*Math.pow(.028,far);low.Q.value=.4;gain.gain.value=1-.62*far;low.connect(gain);return {in:low,out:gain};}
const toll=(app,far=0,rate=1)=>relevant(app)&&play(app,rate,Math.max(0,Math.min(1,far)));
function memory(b){b.honroState??={};return b.honroState.mukjongAudio??={version:1,sign:false,keeperSerial:0};}
function pitchValid(p){return p?.version===1&&[1,2].includes(p.interval)&&['firstRound','lastRound','activeRounds'].every(k=>Number.isSafeInteger(p[k])&&p[k]>=0)&&typeof p.paused==='boolean'&&typeof p.stopped==='boolean';}
function suppressed(b){const a=b.honroState?.act2,hold=b.honroAct2Steps?.find(s=>s.id==='hold-silence');return !!b.keeperRitual?.suppressed||b.honroState?.bellDescent?.status==='lowering'||!!(a?.done?.silence&&!a.done['hold-silence']&&hold&&!G.HonroAct2.satisfied(b,hold));}
function stopped(b){const u=b.units?.find(u=>u.id==='act2-keeper');return !u||u.side!==1||u.dead||u.hp<=1||u.honroSubdued||b.honroState?.act2?.done?.keeper||['won','lost'].includes(b.phase);}
function observe(app){if(!relevant(app)||app.engine.b.honroStage!==18)return;G.HonroMukjongPitchDialogue?.prune(app);const b=app.engine.b,m=memory(b),p=m.pitch;if(!pitchValid(p))return;
 const paused=suppressed(b),halted=!!stopped(b),round=Math.max(0,Math.floor(b.round||0)),delta=Math.max(0,round-p.lastRound);if(round===p.lastRound&&paused===p.paused&&(p.stopped||halted)===p.stopped)return;
 // Only whole battle-round boundaries advance. Both ends of a suppressed
 // interval must be live, so clearing suppression never charges a saved gap.
 if(!p.paused&&!paused&&!p.stopped&&!halted)p.activeRounds=Math.min(Number.MAX_SAFE_INTEGER,p.activeRounds+delta);
 p.lastRound=round;p.paused=paused;p.stopped=p.stopped||halted;
}
function attach(app,b,{fresh=false}={}){if(!relevant(app))return;const m=memory(b),d=b.honroStory;
 // Restoring an already visible/read row is reading, not a new bell strike.
 if(b.honroStage===12&&d?.lines?.slice(0,(d.index||0)+1).some(l=>l[2]?.rowId===ROW))m.sign=true;
 if(b.honroStage===18){if(fresh){delete b.honroState.mukjongPitchDialogue;delete m.heardRound;delete m.heardStep;delete m.pitch;delete m.lastToneRound;m.echoStep=-1;}else if(m.echoStep===undefined)m.echoStep=pitchValid(m.pitch)?Math.floor(m.pitch.activeRounds/m.pitch.interval):0;m.keeperSerial=Math.max(m.keeperSerial||0,b.keeperRitual?.serial||0);
  if(pitchValid(m.pitch)){m.pitch.lastRound=Math.max(0,Math.floor(b.round||0));observe(app);}else delete m.pitch;
 }
 void warm(app);
}
function line(app,skip=false){if(!relevant(app)||app.engine.b.honroStage!==12||app.storyHistoryOpen)return;const d=app.dialogue;if(!d||d.lines[d.index]?.[2]?.rowId!==ROW||d.staging&&(!d.staging.complete||d.staging.waitForDialogue))return;const m=memory(app.engine.b);if(m.sign)return;m.sign=true;app.dirty=true;if(!skip)play(app,1);}
function keeper(app){if(!relevant(app)||app.engine.b.honroStage!==18)return;const b=app.engine.b,r=b.keeperRitual,u=app.engine.unit(r?.owner),serial=r?.serial;if(u?.id!=='act2-keeper'||u.side!==1||!r.cast||!serial)return;const m=memory(b);if(serial<=(m.keeperSerial||0))return;m.keeperSerial=serial;
 if(stopped(b)){observe(app);return;}
 if(!pitchValid(m.pitch))m.pitch={version:1,interval:INTERVAL,firstRound:b.round,lastRound:b.round,activeRounds:0,paused:suppressed(b),stopped:false};
 observe(app);const p=m.pitch;if(!p.paused&&!p.stopped)tone(app,p,{ritual:true,serial});
}

function tone(app,p,event={}){const b=app.engine.b,m=memory(b),step=Math.min(MAX_SEMITONES,Math.floor(p.activeRounds/p.interval));m.echoStep=Math.floor(p.activeRounds/p.interval);let played=false;
 if(m.lastToneRound!==b.round){m.lastToneRound=b.round;played=play(app,2**(step/12));if(played){m.heardRound=b.round;m.heardStep=step;G.HonroMukjongPitchDialogue?.heard(app,{round:b.round,step,serial:b.keeperRitual?.serial||0});}}
 if(event.ritual)G.HonroMukjongPitchDialogue?.ritual(app,{round:b.round,step,serial:event.serial,audible:!!(app.audio?.enabled&&app.audio.volume>0&&app.audio.context?.state==='running'&&!G.document?.hidden&&(played||m.heardRound===b.round&&m.heardStep===step))});
}
function update(app){if(!relevant(app)||app.engine.b.honroStage!==18)return;const b=app.engine.b;if(b.honroBellRevision!==1||b.mode!=='campaign')return;const m=memory(b),ready=app.screen==='battle'&&!app.dialogue&&!app.modal?.classList.contains('open')&&!G.document?.hidden&&!G.HonroStory?.turnPaused(app)&&!G.HonroBellAnomaly?.blocked(b);
 if(!pitchValid(m.pitch)){if(!ready||stopped(b)||suppressed(b))return;m.pitch={version:1,interval:INTERVAL,firstRound:b.round,lastRound:b.round,activeRounds:0,paused:false,stopped:false};}
 observe(app);const p=m.pitch;if(!ready||p.paused||p.stopped)return;
 // Existing App clock only. No timer, turn alarm, queued playback or new quest.
 // At the cap, keep the same sparse two-round residual cadence.
 const slot=Math.floor(p.activeRounds/p.interval);if(m.echoStep===slot)return;m.echoStep=slot;app.dirty=true;tone(app,p);
}

const lineStart=G.HonroStoryStaging?.lineStart;if(lineStart)G.HonroStoryStaging.lineStart=function(app,skip=false,...rest){const out=lineStart.call(this,app,skip,...rest);line(app,skip);return out;};
function stats(audio){const s=audio&&cache.get(audio);return s?{attempts:s.attempts,requests:s.requests,decodes:s.decodes,plays:s.plays,lastRate:s.lastRate,ready:!!s.buffer,duration:s.buffer?.duration||0,bufferBytes:s.buffer?s.buffer.length*s.buffer.numberOfChannels*4:0}:null;}
G.HonroMukjongAudio={warm,toll,attach,line,keeper,observe,update,suppressed,stopped,pitchValid,stats,INTERVAL,MAX_SEMITONES,playCandidate:(app,rate=1)=>G.HonroAct23V4?.active(app.engine?.b)&&play(app,rate)};
})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=x=>JSON.parse(JSON.stringify(x));
function host(app){let node=$('dialogue-root');if(!node){node=document.createElement('div');node.id='dialogue-root';app.root.appendChild(node);}return node;}
function actorFor(app,who){const bound=G.HonroStoryDirection?.speaker(app,who);if(bound)return bound;const actor=app.speakerUnits?.(who).find(u=>!u.dead&&u.hp>0);if(actor)return actor;return app.engine?.b.units.find(u=>u.name===who&&!u.dead&&u.hp>0)||null;}
function allowed(app,who,meta){if(meta?.act4PreviewRow&&G.HonroAct4TerrainPreview?.rowAllowed&&!G.HonroAct4TerrainPreview.rowAllowed(app,meta.act4PreviewRow))return false;if(meta?.commonReviewRevision&&!G.HonroAct23V4ReviewedCommon?.firstSpiritAllowed(app,who,meta))return false;if(meta?.reviewedCommonRevision&&!G.HonroAct23V4ReviewedCommon?.allowed(app,meta))return false;if(Number.isInteger(meta?.reviewedStage)&&!G.HonroAct23V4Reviewed?.lineAllowed(app,who,meta))return false;return G.HonroAct23V4ReviewedChapters?.dyingAllowed(app,who,meta)||speakerPresentation(who,meta).kind!=='character'||G.HonroStoryStaging?.canSpeak(app,who,meta)||app.screen!=='battle'||!!actorFor(app,who)||app.canSpeak(who);}
function history(app){if(app.training)return[];if(app.engine?.b.honroCustom)return app.engine.b.honroState.narrative??=[];return app.profile.honroNarrative??=[];}
function groups(lines){const result=[];for(const line of lines){const last=result.at(-1),a=last?.[0][2]||{},b=line[2]||{};if(last&&['storyId','waitActor','waitRound','afterAction'].every(key=>a[key]===b[key]))last.push(line);else result.push([line]);}return result;}
function remember(app,lines,title){for(const part of groups(lines)){const meta=part[0]?.[2]||{},id=meta.storyId||`${app.stage?.id||0}:${title}:${part[0]?.[1]}`,entry={id,title:meta.storyTitle||title||'길 위의 대화',lines:clone(part.filter(line=>!line[2]?.silent))};if(!entry.lines.length)continue;const log=history(app),old=log.findIndex(x=>x.id===id);if(old>=0)log[old]=entry;else log.push(entry);if(log.length>120)log.splice(0,log.length-120);}}
// Retain the legacy API for old callers, without an optional reading surface.
function journalHTML(){return '';}
function journal(app){app.close();}
function controls(node,app){const actions=node.querySelector('.story-actions,.narration-actions');if(actions){actions.insertAdjacentHTML('afterbegin',`<button class="ghost" data-action="dialogue-prev" ${previousIndex(app)<0?'disabled aria-disabled="true"':''}>이전</button>`);const skip=actions.querySelector('[data-action="dialogue-skip"]'),next=actions.querySelector('[data-action="dialogue-next"]');if(!node.querySelector('.story-document,.story-guide')){if(skip)skip.textContent='대화 넘기기';if(next)next.textContent='다음';}}messageSound(app);}
// Back only reads this open bundle. It never reopens a completed event.
function previousIndex(app){const d=app.dialogue;if(!d||d.staging&&!d.staging.complete||d.index>=d.lines.length)return -1;for(let i=d.index-1;i>=0;i--)if(!d.lines[i][2]?.silent&&allowed(app,d.lines[i][0],d.lines[i][2]))return i;return -1;}
function previous(app){const index=previousIndex(app);if(index<0||app.storyHistoryOpen||G.HonroTopview?.cutscenes?.advance(app,()=>previous(app))===false)return;G.HonroStoryStaging?.lineEnd(app);app.dialogue.index=index;draw(app);}
// The marker is presentation-only and deliberately excluded from saved dialogue.
function messageSound(app){const d=app.dialogue;if(!d||d.lines[d.index]?.[2]?.silent)return;const key=d.staging&&!d.staging.complete?`motion:${d.staging.cursor}`:`line:${d.index}`;if(app.storySoundDialogue===d&&app.storySoundKey===key)return;app.storySoundDialogue=d;app.storySoundKey=key;app.audio?.play('dialogue');}
function waitForActor(app){const b=app.engine.b;return app.actorBoundary||app.storyAtOnce?{afterAction:b.honroState.actorTurnSerial||0}:{afterAction:(b.honroState.actorTurnSerial||0)+1,waitActor:app.engine.enemyEventActor??b.active,waitRound:b.round};}
// Where nobody fights there is no turn to wait for.
function ready(app,meta){if(app.engine.noncombatWalk?.()||G.HonroStage19Farewell?.active(app.engine.b))return true;const b=app.engine.b,u=b.units.find(u=>u.id===meta.waitActor);return (b.honroState.actorTurnSerial||0)>=(meta.afterAction||0)&&(!meta.waitActor||b.round>meta.waitRound||!u||u.acted||u.dead||app.actorBoundary===u.id);}
// Retire only the old mechanical recovery notice, including queued saves.
// A row without words is an authoring fault: name it, and never open a panel on it.
const worded=line=>{if(line[2]?.silent||typeof line[1]==='string'&&line[1]!=='undefined')return true;console.error('[story] row without words',JSON.stringify(line),new Error().stack);return false;};
const keepStoryLine=line=>line[2]?.eventSource!=='campfire-kept'&&worded(line);
function queue(app,lines){const b=app.engine?.b;if(!b)return;const hs=b.honroState;hs.storyQueue??=[];const wait=waitForActor(app);hs.storyQueue.push(...lines.filter(l=>keepStoryLine(l)&&allowed(app,l[0],l[2])).map(([who,text,meta={}])=>[who,text,{...meta,delivery:'dialogue',waitForClear:false,...wait}]));app.dirty=true;if(app.actorBoundary&&!app.dialogue&&!app.modal?.classList.contains('open')&&!app.done&&!['won','lost'].includes(b.phase))drain(app);}
// Only explicitly authored narrative events use the manual reader. Tactical warnings stay live.
function event(app,text,options={}){if(options.source==='campfire-kept')return;const hs=app.engine?.b.honroState;if(!hs)return;const source=options.source||'world-event',pending=[...(hs.storyQueue||[]),...(app.dialogue?.lines||[])];if(pending.some(l=>l[1]===text&&l[2]?.eventSource===source))return;hs.narrativeEventSerial=(hs.narrativeEventSerial||0)+1;queue(app,[['서술',text,{kind:'narration',presentation:'inline',eventSource:source,storyId:`event:${app.stage?.id}:${source}:${hs.narrativeEventSerial}`,storyTitle:app.stage?.name||'길 위의 사건'}]]);}

function cutsceneView(app,lines,options){
 const scene=app.scene;
 if(!G.HonroTopview?.cutscenes?.authored(app,lines,options))return;
 const camera={...(options.cutsceneView||{...app.storyCamera,viewYaw:scene.viewYaw,viewPitch:scene.viewPitch}),cutscene:true};
 app.dialogue.cutsceneView=camera;
 app.storyCamera={...camera};
 if(Number.isFinite(camera.viewYaw))scene.viewYaw=camera.viewYaw;
 if(Number.isFinite(camera.viewPitch))scene.viewPitch=camera.viewPitch;
}
function start(app,lines,options={}){if(G.HonroAct23V4?.active(app.engine?.b)&&!G.HonroAct23V4Reviewed?.accepts(app,lines)&&!G.HonroAct23V4.approvedCommon(lines))return false;const original=lines;lines=lines.filter(keepStoryLine);const pruned=lines.length!==original.length;if(pruned&&options.index!==undefined)options={...options,index:original.slice(0,options.index).filter(keepStoryLine).length};const resumedEnd=pruned&&options.index!==undefined&&options.index>=lines.length;({lines,options}=G.HonroStoryStaging?.opening(app,lines,options)||{lines,options});if(options.after&&options.after!=='rest'&&!options.reviewedStage&&options.index===undefined&&!app.engine?.b.honroCustom)lines=G.HonroStoryContent.scene(`${options.after}-${app.stage?.id}`,options.title||app.stage?.name,lines);if(options.after==='outcome'&&options.index===undefined){G.HonroEncounters.finishNarrative(app);const hs=app.engine?.b.honroState;if(hs){restoreQueuedSpeech(hs);const pending=[...(hs.storyQueue||[]),...(hs.deferredStory||[]).flatMap(x=>x.lines)];lines=[...(G.HonroStoryContent.beforeOutcome?.(app,pending)||pending),...lines];hs.storyQueue=[];hs.deferredStory=[];hs.storyBanter=[];hs.banterLine=null;}}if(options.after==='outcome'&&app.engine?.b.honroState?.sodanWithdrawal?.version===2)lines=G.HonroSodanWithdrawal.outro(app.engine.b,lines);lines=G.HonroEvidenceQuests?.present(app,lines)||lines;lines=lines.filter(l=>keepStoryLine(l)&&allowed(app,l[0],l[2]));if(lines.some(l=>G.HonroStoryBarks?.isBark(l))&&!lines.every(l=>G.HonroStoryBarks?.isBark(l))){const prior=original.slice(0,options.index||0).map(l=>l[2]?.rowId),barks=lines.filter(l=>G.HonroStoryBarks.isBark(l)),reader=lines.filter(l=>!G.HonroStoryBarks.isBark(l));G.HonroStoryBarks.start(app,barks,{...options,index:barks.filter(l=>prior.includes(l[2].rowId)).length,deferDisplay:true});lines=reader;options={...options,index:reader.filter(l=>prior.includes(l[2].rowId)).length,reviewedMixed:true};}if(lines.length&&lines.every(l=>G.HonroStoryBarks?.isBark(l)))return G.HonroStoryBarks.start(app,lines,options);({lines,options}=G.HonroStoryStaging?.directed(app,lines,options)||{lines,options});({lines,options}=G.HonroStoryStaging?.reader(lines,options)||{lines,options});if(!lines.length){if(pruned&&options.index!==undefined){app.dialogue={...options,lines:[],index:0};finish(app,true);}else if(options.after==='outcome')app.outcome(true);return false;}lines=G.HonroStoryFraming?.bind(app,lines,options)||lines;app.cancelInput();app.acc=0;app.turnNotice=null;app.storyHistoryOpen=false;app.evidenceReader=null;const banter=$('banter');if(banter)banter.hidden=true;const banner=$('turn-banner');if(banner)banner.hidden=true;if(!app.dialogue&&app.scene&&!app.storyCamera)app.storyCamera={x:app.scene.x,y:app.scene.y,scale:app.scene.scale,manual:app.scene.manual};app.dialogue={...options,lines:clone(lines),index:Math.min(options.index||0,resumedEnd?lines.length:options.staging?.position==='after'&&!options.staging.waitForDialogue?lines.length:lines.length-1)};if(app.dialogue.staging){app.dialogue.staging.camera??=clone(app.storyCamera||null);app.storyCamera=clone(app.dialogue.staging.camera);app.stagingLastTime=null;if(options.index!==undefined)G.HonroStoryStaging?.restore(app);}cutsceneView(app,lines,options);if(!options.presentationOnly)remember(app,lines,options.title);save(app);draw(app);return true;}

function save(app){
 if(app.dialogue?.presentationOnly)return;
 G.HonroStoryStaging?.snapshot(app);
 if(app.screen==='rest')return G.HonroRestJourney?.saveStory(app);
 // The running scene still needs its pose and cursor for rendering.
 if(app.engine&&!app.training)app.engine.b.honroStory=app.dialogue?clone(app.dialogue):null;
}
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
function readingPanel(node,d,meta,line,app,label,inscription=false){
 focusLine(app,null,meta);
 node.innerHTML=`<div class="story-overlay"><div class="dialogue-presentation"><section class="story-scene dialogue-scene" data-speaker-kind="${esc(meta.kind)}" data-portrait-status="omitted" role="dialog" aria-modal="true" aria-labelledby="story-speaker" aria-describedby="story-line">${storyCopy(d,label,line,{inscription})}</section></div></div>`;
}
// Only this existing chapter19 clue is the physical bell-base inscription.
function inscription(node,d,meta,line,app){readingPanel(node,d,{...meta,kind:'document'},line,app,meta.documentTitle,true);}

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
function draw(app){
 G.HonroTooltips?.hide(true);
 const node=host(app),d=app.dialogue;
 document.body.classList.toggle('story-lock',!!d);
 node.closest?.('.battle')?.classList.toggle('world-outro-dialogue',G.HonroSodanWithdrawal?.worldOutroDialogue(app)||false);
 if(app.scene)app.scene.storyFrozen=!!d;
 if(!d){
  G.HonroTopview?.cutscenes?.close(app);G.HonroPortraits.release?.(node);G.HonroStoryFraming?.clear(app.scene);
  app.audio?.stop?.('dialogue');app.storyHistoryOpen=false;node.innerHTML='';
  if(app.scene){app.scene.goalFocus=null;app.scene.cinematic=null;app.scene.focusUntil=app.scene.speakerUntil=0;app.scene.storyRelease?.(app.storyCamera,450);}
  app.storyCamera=null;return;
 }
 if(d.staging&&!d.staging.complete&&cutscene(app,node,['',d.staging.steps[d.staging.cursor]?.caption],true))return;
 if(G.HonroStoryStaging?.draw(app,node)){controls(node,app);return;}
 G.HonroStoryStaging?.lineStart(app);
 while(d.index<d.lines.length&&!allowed(app,d.lines[d.index][0],d.lines[d.index][2]))d.index++;
 if(d.index>=d.lines.length){finish(app,true);return;}
 let [who,line,meta={}]=(G.HonroEvidenceQuests?.present(app,[d.lines[d.index]])||[d.lines[d.index]])[0];
 if(!d.presentationOnly)G.HonroNarrativeRevision?.reveal(app.engine?.b,d.lines[d.index]);
 meta={...meta,kind:speakerPresentation(who,meta).kind};
 if(cutscene(app,node,[who,line,meta]))return;
 // A wordless moment belongs to a card's picture. Without one there is nothing to read.
 if(meta.silent){d.index++;draw(app);return;}
 if(G.HonroStage19Farewell?.active(app.engine?.b)&&meta.rowId==='19.beats.old-soul:20ded77694'){
  inscription(node,d,meta,line,app);finishPage(app,node);return;
 }
 if(meta.kind!=='character'){
  if(meta.kind==='narration'&&app.scene){app.scene.goalFocus=null;app.scene.cinematic=null;app.scene.storyTween=null;}
  const label=meta.kind==='guide'?meta.guideTitle||'여정 목표':meta.kind==='document'?meta.documentTitle||who:'길 위의 기록';
  const text=meta.kind==='guide'?G.HonroActionPrompts?.text(line)??line:line;
  readingPanel(node,d,meta,text,app,label);
  G.HonroAct3V4ReviewedDocuments?.bind(app,node);
  finishPage(app,node);return;
 }
 const actor=actorFor(app,who);focusLine(app,actor,meta);
 const {portrait,npc,cls,hasPortrait,imageZoom}=storyPortrait(app,who,meta,actor);
 const color=G.HONRO_CONTENT.hero[cls]?.color||'#c9b37f';
 const portraitMarkup=hasPortrait?`<div class="story-portrait" aria-label="${esc(who)}">${portrait?.src?`<img src="${esc(portrait.src)}" alt="${esc(who)}" style="--portrait-zoom:${imageZoom}">`:''}</div>`:'';
 node.innerHTML=`<div class="story-overlay ${d.staging?.cues?'cinematic-story':''}"><div class="dialogue-presentation ${hasPortrait?'has-portrait':''}" style="--speaker:${color}">${portraitMarkup}<section class="story-scene dialogue-scene" data-speaker-kind="character" data-portrait-status="${hasPortrait?'available':'missing'}" role="dialog" aria-modal="true" aria-labelledby="story-speaker" aria-describedby="story-line">${storyCopy(d,who,line,{character:true})}</section></div></div>`;
 if(hasPortrait&&(cls||npc)&&!portrait?.src)drawBust(node.querySelector('.story-portrait'),actor,cls,who,meta,npc);
 G.HonroPortraits.prepareNext?.(app,d.lines,d.index);G.HonroAct3V4ReviewedDocuments?.bind(app,node);finishPage(app,node);
}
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
 if(d.journeyInterludeId){app.profile.seen[d.journeyInterludeId]=true;if(app.screen==='rest')app.persist();}
 if(d.id){app.profile.seen[d.id]=true;app.profile.honroMapStory=null;if(app.screen==='rest')app.persist();}
 if(G.HonroRestJourney?.finishStory(app,d))return;
 if(d.after==='outcome'){app.outcome(true);return;}
 app.storyCamera=camera;
 if(!drain(app)){app.storyCamera=null;if(d.after==='entry')turn(app,true);}
}
function awaitAct4Receipt(app){const line=app.dialogue?.lines?.[app.dialogue.index],id=line?.[2]?.act4PreviewRow,q=app.engine?.b?.honroAct4PreviewState;return !!(id&&q?.reader?.ids?.includes(id)&&!q.receipts?.includes(id)&&allowed(app,line[0],line[2]));}
function finishLive(app,d){
 const shown=d.lines.filter((line,index)=>d.liveBarkPresented.includes(line[2].rowId??`${d.liveBarkKey}:${index}`));
 G.HonroNarrativeRevision?.finishStory(app,{...d,lines:shown});
 if(d.journeyInterludeId)app.profile.seen[d.journeyInterludeId]=true;
 if(d.id){app.profile.seen[d.id]=true;app.profile.honroMapStory=null;}
 if(d.after==='outcome')app.outcome(true);
 app.dirty=true;
}
// An explicit skip applies to the rest of this stage's authored closing dialogue.
// Gameplay still drives each event, and only rendered lines earn receipts.
const reviewedClosing={11:['gather','bell','reaction','depart'],15:['temple','depart'],16:['witness','souls','depart'],17:['load','depart'],18:['stable','knock','depart'],19:['exit-ready','return','escort-back'],20:['news','rest'],24:['depart','guide'],30:['testimony','comparison','ending']};
const act4Closing={32:['reunion','missing_four'],36:['door_falls','leave'],40:['reunion','thirteen','next']};
function closingGroup(b,d){if(!b||!d)return null;if(d.reviewedStage===b.honroStage&&reviewedClosing[b.honroStage]?.includes(d.reviewedEvent))return 'reviewed:'+b.honroStage;if(act4Closing[b.honroAct4Preview]?.some(key=>d.id===`act4-preview-${b.honroAct4Preview}-${key}`))return 'coast:'+b.honroAct4Preview;return null;}
function skipsClosing(app,d){const b=app.engine?.b,group=closingGroup(b,d);return !!group&&b.honroState?.skippedClosingDialogue===group;}
function next(app){if(!app.dialogue||app.storyHistoryOpen||awaitAct4Receipt(app))return;if(G.HonroTopview?.cutscenes?.advance(app,()=>next(app))===false||G.HonroStoryStaging?.skipMotion(app))return;G.HonroStoryStaging?.lineEnd(app);app.dialogue.index++;draw(app);}function key(app,e){if(['Space','Enter','Escape','Tab'].includes(e.code))e.preventDefault();if(e.code==='Tab'){const buttons=[...(app.ui1?.battle.querySelector('.ui1-cinematic')||host(app)).querySelectorAll('button:not(:disabled),.document-scroll')],index=buttons.indexOf(document.activeElement);buttons[(index+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus();}else if(['Space','Enter'].includes(e.code)&&!e.repeat){if(document.activeElement?.disabled)return;if(document.activeElement?.closest?.('.ui1-cinematic-actions')){document.activeElement.click();return;}if(document.activeElement?.dataset.action==='dialogue-prev')previous(app);else if(document.activeElement?.dataset.action==='dialogue-skip')finish(app);else next(app);}}
function restoreQueuedSpeech(hs){hs.storyQueue=[...(hs.banterLine?[hs.banterLine.line]:[]),...(hs.storyBanter||[]).flat(),...(hs.storyQueue||[])].filter(keepStoryLine);hs.deferredStory=(hs.deferredStory||[]).map(q=>({...q,lines:q.lines.filter(keepStoryLine)})).filter(q=>q.lines.length);hs.storyBanter=[];hs.banterLine=null;}
function drain(app){if(app.dialogue)return false;const hs=app.engine?.b.honroState;if(!hs)return false;restoreQueuedSpeech(hs);for(const line of hs.storyQueue){line[2]??={};if(line[2].afterAction===undefined)Object.assign(line[2],waitForActor(app));}const waiting=groups(hs.storyQueue),index=waiting.findIndex(lines=>ready(app,lines[0][2]));if(index<0)return false;const [selected]=waiting.splice(index,1);hs.storyQueue=waiting.flat();const lines=selected[0]?.[2]?.storyId?.includes('entry-follow-')?G.HonroStoryContent.resolveDeferred(app,{lines:selected}):selected;if(!lines.length)return drain(app);return start(app,lines,{title:lines[0][2]?.storyTitle||app.stage.name+' · 길 위의 사건'});}
function turnSide(b){return ['ally','summon'].includes(b.phase)?'ally':b.side===0?'player':'enemy';}function turnLabel(b,withCount=true){const side=turnSide(b),t=b.enemyTurn;if(withCount&&side==='enemy'&&t?.groups[t.cursor]?.solo===false&&t.actions.length)return '적군 턴 · '+t.actions.length+'명';return side!=='player'&&!hasPhaseUnit(b,side)?'':{player:'아군 턴',enemy:'적군 턴',ally:'동맹군 턴'}[side];}function hasPhaseUnit(b,side){if(side==='enemy')return b.units.some(u=>u.side===1&&u.summonKind!=='eater'&&!u.eaterCapturedBy&&!u.dead&&u.hp>0);if(side==='ally'){const ids=b.honroState?.allyQueue?.ids||[];return ids.some(id=>{const u=b.units.find(v=>v.id===id);return u&&!u.dead&&u.hp>0;});}return true;}function turnPaused(app,now=performance.now()){return !!app.turnNotice&&now<app.turnNotice.pauseUntil;}
// Summons are an action interlude inside the player team turn, not a new team turn.
// Keep the last real team notice; the engine already announces the summon queue.
function turn(app,force=false){const b=app.engine?.b;if(!b||app.training||app.dialogue||app.done||b.phase==='summon')return;const side=turnSide(b),key=`${b.round}:${side}`;if(!force&&app.lastTurnNotice===key)return;app.lastTurnNotice=key;if(!hasPhaseUnit(b,side)){app.turnNotice=null;const old=$('turn-banner');if(old)old.hidden=true;return;}const now=performance.now();app.turnNotice={until:now+1050,pauseUntil:now+(side==='player'?250:0),side};app.acc=0;app.cancelInput({keepFpsLock:true,keepCamera:side!=='player'});app.audio?.play('turn');const actor=b.phase==='ally'?b.honroState?.allyQueue?.ids[b.honroState.allyQueue.index]:b.phase==='summon'?b.summonTurn?.queue[b.summonTurn.index]:b.active;if(actor&&side!=='player'&&(app.engine.automatedGroup??app.engine.enemyGroup)?.solo!==false)app.scene?.focusUnit(actor,1200);let node=$('turn-banner');if(!node){node=document.createElement('div');node.id='turn-banner';node.setAttribute('role','status');app.root.appendChild(node);}node.hidden=false;node.dataset.side=side;node.innerHTML=`<small>${b.round}번째 턴</small><strong>${turnLabel(b,false)}</strong><i></i>`;}
function tick(app,now){G.HonroStoryStaging?.tick(app,now);G.HonroTopview?.cutscenes?.tick(app,now);G.HonroStoryBarks?.tick(app,now);const b=app.engine?.b,hs=b?.honroState;if(hs&&!app.dialogue&&!app.done&&!['won','lost'].includes(b.phase)&&!app.modal?.classList.contains('open')){const due=(hs.deferredStory||[]).filter(x=>b.round>=x.round);if(due.length){hs.deferredStory=hs.deferredStory.filter(x=>!due.includes(x));const lines=due.flatMap(x=>G.HonroStoryContent.resolveDeferred(app,x));if(lines.length)queue(app,lines);else drain(app);}else drain(app);}if(app.dialogue){const d=app.dialogue;if(!allowed(app,d.lines[d.index]?.[0],d.lines[d.index]?.[2]))draw(app);}if(app.turnNotice&&now>=app.turnNotice.until){app.turnNotice=null;const node=$('turn-banner');if(node)node.hidden=true;}}
G.HonroStory={event,speakerPresentation,save,journal,journalHTML,allowed,start,queue,draw,next,previous,finish,finishLive,remember,skipsClosing,drain,turn,tick,key,turnSide,turnLabel,turnPaused};
})(globalThis);
;await yieldIfNeeded();(()=>{"use strict";(function(G){"use strict";const lines={geuseundae:{windup:[[4],["담허","가까이 가니 몸을 부풀리는군. 한 걸음 물러서게."]],recover:[[4],["설오","다시 작아졌습니다. 지금 지나가겠습니다."]]},muyeo:{link:[[5],["담허","저것이 손으로 짚으니 다른 놈이 따라드는군. 둘 사이를 끊게."]]},dokkaebibul:{merge:[[9],["설오","흩어졌던 불이 한데 붙었습니다. 한 번에 달려들지 마십시오."]]},eoduksini:{grow:[[12,13],["소단","맞고도 더 커졌어요. 멀쩡한 놈부터 잡아요."],["설오","맞을수록 몸집이 커집니다."]],shrink:[[12,13],["휘겸","손을 떼니 줄어드는군. 거리를 두시오."],["담허","손을 떼 두니 저 그림자가 줄어드는군."]]},sonmalmyeong:{spread:[[14,15,16,17],["소단","저 매듭이 옆 사람에게도 옮았어요. 서로 떨어져요."]]},dueoksini:{recover:[[22,28],["휘겸","저 팔이 멈췄소. 다시 쳐들기 전에 갑시다."],["설오","저 팔이 멈췄습니다. 지금 쏘겠습니다."]]},gaekgwi:{attach:[[24,25,26,27],["소단","어깨에 붙었어요. 서로 가까이 가서 떼어 줘요."],["담허","어깨에 붙은 것이 보이나. 서로 곁에서 살피세."]]},yagwanggwi:{steal:[[28],["휘겸","보급품을 낚아챘소. 시야에서 놓치지 마시오."],["설오","보급품을 집어 갔습니다. 저쪽으로 달아납니다."]]},mulgwishin:{windup:[[32,33,34],["담허","물 밑에서 손이 뻗어 오네. 물가에서 물러서게."]]},geuseunsae:{seal:[[35,37,38],["소단","저 새가 방금 쓴 술법을 물고 늘어져요. 다른 걸 써 봐요."],["담허","방금 쓴 기운이 끊겼네. 다른 수를 쓰세."]]},naruWarden:{windup:[[3],["담허","저 팔이 나루 바닥을 쓸겠네. 발붙일 자리를 남겨 두게."]]},bridgeWarden:{windup:[[6],["휘겸","위를 보시오. 잔해가 떨어질 자리요. 운반대 길은 비워 둡시다."]]},marksman:{windup:[[22,33,35],["설오","저 사수가 한곳을 오래 겨눕니다. 쏘기 전에 옮겨야겠습니다."]]},vanguard:{windup:[[21,23,30,37],["휘겸","방패가 돌아가는 쪽을 보시오. 저 길목에서 비킵시다."],["설오","방패를 내밀고 이쪽으로 몸을 돌립니다. 길을 비우겠습니다."]]},device:{recover:[[13,15,17],["설오","멈췄습니다. 다시 움직이기 전에 지나가겠습니다."]]},pursuer:{windup:[[38],["담허","건너오는 자리를 보게. 내려앉기 전에 옆으로 비키세."]]}};const shown=new WeakMap;const alive=u=>u&&!u.dead&&u.hp>0;const active=(app,b)=>b?.honroMonsterReworkRevision===1&&!b.honroCustom&&app.screen==="battle"&&!app.training&&!app.done&&b.honroStage>=1&&b.honroStage<=40&&!["won","lost"].includes(b.phase);function visible(app,u){const s=app.scene,canvas=s?.canvas;if(!canvas||!s.scale)return false;if(G.HonroAct2?.active?.(app.engine.b)&&!G.HonroAct2.visible(app.engine.b,u))return false;return Math.abs((u.x-s.x)*s.scale)<canvas.clientWidth/2&&Math.abs((u.y-u.h*.5-s.y)*s.scale)<canvas.clientHeight/2}function observe(app,b,{id:id,kind:kind,phase:phase,targetId:targetId}){if(app.engine?.b!==b||!active(app,b)||app.dialogue||G.document?.hidden)return false;const row=lines[kind]?.[phase],key=kind+":"+phase;const actor=app.engine.unit(id),target=targetId&&app.engine.unit(targetId);if(!row?.[0].includes(b.honroStage)||!alive(actor)||actor.side!==1)return false;const source=phase==="attach"&&alive(target)?target:actor;if(!visible(app,source))return false;const state=b.honroState;const observations=state.monsterObservations??={seen:[],pending:null};if(observations.seen.includes(key)||observations.pending)return false;const line=row.slice(1).find(([who])=>app.speakerUnits(who).some(u=>alive(u)&&Math.hypot(u.x-source.x,u.y-source.y)<1200));if(!line)return false;observations.pending={key:key,round:b.round,id:id,line:line,phase:phase};app.dirty=true;return true}function tick(app,now,node){const b=app.engine?.b;if(!node||!active(app,b)||app.dialogue||app.modal?.classList.contains("open")||G.document?.hidden||G.HonroAct3Void?.blocked(b)||b.honroAct4PreviewState?.bark)return false;const state=b.honroState.monsterObservations;if(!state)return false;let current=shown.get(app);if(current?.battle!==b||current.until<=now||!app.canSpeak(current.line[0])){shown.delete(app);current=null}const next=state.pending;if(!current&&next){state.pending=null;app.dirty=true;if(next.round>=b.round-1&&app.canSpeak(next.line[0])&&(next.phase!=="windup"||alive(app.engine.unit(next.id)))){state.seen.push(next.key);current={battle:b,...next,until:now+Math.max(3e3,Math.min(5200,2200+next.line[1].length*60))};shown.set(app,current)}}if(!current)return false;if(node.dataset.monsterObservation!==current.key){const name=G.document.createElement("strong");name.textContent=current.line[0];node.replaceChildren(name,G.document.createTextNode(" "+current.line[1]));node.dataset.monsterObservation=current.key;node.setAttribute("role","status");node.setAttribute("aria-live","polite")}node.hidden=false;return true}G.HonroMonsterReworkStory={observe:observe,tick:tick}})(globalThis)})();await yieldIfNeeded();(function(G){'use strict';
// Authored live speech shares the battlefield subtitle and its saved cursor.
// Its cursor lives in the battlefield; no dialogue lock, action or camera move.
const copy=x=>JSON.parse(JSON.stringify(x)),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isBark=l=>l?.[2]?.delivery==='bark';
const reviewed=lines=>lines.some(line=>Number.isInteger(line[2]?.reviewedStage));
const approved=lines=>!reviewed(lines)||G.HonroAct23V4Reviewed.rowsReviewed(lines);
const state=b=>b.honroState.reviewedBarks??={revision:1,queue:[]};
const duration=l=>Math.max(2400,Math.min(6000,1800+Array.from(l[1]).length*75));
const host=()=>G.document?.getElementById('banter');
const classes={'설오':'archer','담허':'mage','휘겸':'knight','소단':'occultist'};
function portrait(who){
 const image=G.HONRO_STORY_PORTRAITS?.[who]?.src;
 if(image)return `<img src="${esc(image)}" alt="">`;
 const cls=classes[who];
 return cls?G.HonroPortraits.markup(cls,'bust','bark-portrait'):'';
}
function present(node,app,row,id,onDismiss){
 if(!node||!row)return;
 node.hidden=false;
 node.setAttribute('role','status');
 node.setAttribute('aria-live','polite');
 if(node.id==='banter'){
  const speaker=app.speakerUnits?.(row[0]).find(unit=>!unit.dead&&unit.hp>0);
  if(speaker)node.dataset.liveSpeaker=speaker.id;
  else delete node.dataset.liveSpeaker;
 }
 if(node.dataset.liveBark===id&&node.querySelector('.story-bark-card'))return;
 node.dataset.liveBark=id;
 const [who,text,meta={}]=row;
 const presentation=G.HonroStory?.speakerPresentation(who,meta);
 const face=presentation?.kind&&presentation.kind!=='character'?'':portrait(who);
 node.innerHTML=`<button class="story-bark-card" type="button" aria-label="${esc(who+' · '+text+' · 대사 닫기')}">${face?'<span class="story-bark-portrait" aria-hidden="true">'+face+'</span>':''}<span class="story-bark-copy"><strong>${esc(who)}</strong><span>${esc(text)}</span></span></button>`;
 const button=node.firstElementChild;
 button.addEventListener('pointerdown',e=>e.stopPropagation());
 button.addEventListener('click',e=>{e.stopPropagation();node.hidden=true;delete node.dataset.liveSpeaker;onDismiss?.();});
 app.drawPortraits?.();
}
function hide(){const node=host();if(node){node.hidden=true;delete node.dataset.reviewedBark;delete node.dataset.monsterObservation;delete node.dataset.scale44Observation;delete node.dataset.liveSpeaker;}}
const yeonmokEncounter=new WeakMap();
function firstYeonmokResponse(app,now,node){
 const b=app.engine.b;
 if(!node||!G.HonroTopview?.world3d||b.honroStage!==1||b.tvCteCampaign!=='cte-act1'||
  app.training||b.honroCustom||app.done||app.dialogue||app.modal?.classList.contains('open')||G.document?.hidden)return false;
 const speaker=app.speakerUnits('설오').find(u=>!u.dead&&u.hp>0);
 if(!speaker)return false;
 let response=yeonmokEncounter.get(b);
 if(!response&&b.round===1&&b.side===1&&!b.honroState.yeonmokResponse){
  response={until:now+4200};yeonmokEncounter.set(b,response);
  b.honroState.yeonmokResponse=true;app.dirty=true;
 }
 if(!response||now>=response.until)return false;
 present(node,app,['설오','곧장 이리로 온다. 더 붙기 전에 쏘아야겠어.'],'yeonmok-first-response',()=>{response.until=now;});
 return true;
}
const scaleTrialVisible=new WeakMap();
const scaleTrialLines={
 3:{
  resisted:[['설오','몸통에선 젖은 나무만 뜯깁니다. 눈가에 난 틈을 노려 보겠습니다.'],['담허','몸통으론 깊이 안 들어가네. 눈가에 난 틈을 노려 보게.']],
  weak:[['설오','눈가엔 깊이 들어갔습니다. 다시 저기를 쏘겠습니다.'],['담허','눈가엔 통했네. 거기만 노리게.']]
 },
 34:{
  resisted:[['설오','몸통은 튕겨 냅니다. 눈 둘레가 부스러졌습니다. 저기를 노려 보겠습니다.'],['휘겸','몸통은 멀쩡하오. 눈 둘레가 부스러진 곳을 노리시오.'],['담허','파도가 눈가부터 깎아 놓았군. 그쪽을 맞혀 보게.']],
  weak:[['설오','눈가가 깨졌습니다. 한 번 더 맞히겠습니다.'],['휘겸','눈가엔 통하는군. 그리로 한 번 더 쏘시오.'],['담허','눈가에 금이 더 갔네. 다시 그쪽일세.']]
 },
 44:{
 resisted:[['설오','몸통에선 튕겨 나옵니다. 눈가엔 껍질이 얇아 보입니다. 그쪽을 노려 보겠습니다.'],
  ['담허','몸통은 껍질이 두껍네. 눈가엔 속살이 보이니 그쪽을 노려 보게.']],
 weak:[['설오','얼굴엔 통합니다. 다시 그쪽을 노리겠습니다.'],['담허','얼굴엔 통하는구먼. 그쪽을 다시 노리게.']]
 }};
const scaleTrialAlive=u=>u&&u.side===0&&!u.dead&&u.hp>0&&!u.summoned;
function scaleTrialSpeaker(app,u,entry){
 const b=app.engine.b,rows=scaleTrialLines[b.honroStage][entry.kind];
 const owner=b.units.find(v=>v.id===entry.owner),position={x:u.x,y:u.y-u.h*.45};
 const candidates=[];
 for(const row of rows){
  if(!app.canSpeak?.(row[0]))continue;
  for(const witness of app.speakerUnits?.(row[0])??[]){
   if(!scaleTrialAlive(witness))continue;
   const d=Math.hypot(witness.x-position.x,witness.y-witness.h*.63-position.y);
   if(d<=1360)candidates.push({row,owner:witness===owner||witness.id===owner?.id,d});
  }
 }
 return candidates.sort((a,b)=>Number(b.owner)-Number(a.owner)||a.d-b.d)[0]?.row;
}
function scaleTrialObservation(app,now,node){
 const b=app.engine.b,q=b.honroState?.scaleTrialObservation;
 if(!node||!scaleTrialLines[b.honroStage]||q?.v!==1||
  !Array.isArray(q.queue)||app.done||app.training||['won','lost'].includes(b.phase)||app.dialogue||
  app.modal?.classList.contains('open')||G.document?.hidden||G.HonroAct3Void?.blocked(b))return false;
 const boss=b.units.find(u=>u.monsterKind==='naruWarden'&&u.side===1&&!u.dead);
 if(!boss)return false;
 const seen=Array.isArray(q.presented)?q.presented:[];
 const hasWeak=Number.isInteger(q.weakShot);
 // If the player found it before an inference was shown, do not narrate that inference late.
 const fresh=e=>e&&(e.kind==='weak'||e.kind==='resisted'&&!hasWeak)&&Number.isInteger(e.round)&&
  Number.isInteger(e.shot)&&e.round<=b.round&&e.round>=b.round-1&&!seen.includes(e.kind);
 const keep=q.queue.filter(fresh);
 if(keep.length!==q.queue.length){q.queue=keep;app.dirty=true;}
 let active=scaleTrialVisible.get(app);
 if(active&&(active.b!==b||active.until<=now||active.kind==='resisted'&&hasWeak||!app.canSpeak?.(active.row[0]))){
  scaleTrialVisible.delete(app);active=null;
 }
 if(!active){
  const sc=app.scene,canvas=sc?.canvas;
  if(!canvas||!(sc.scale>0)||Math.abs((boss.x-sc.x)*sc.scale)>=canvas.clientWidth/2||
   Math.abs((boss.y-boss.h*.78-sc.y)*sc.scale)>=canvas.clientHeight/2)return false;
  const next=q.queue[0],row=next&&scaleTrialSpeaker(app,boss,next);
  if(!row)return false;
  active={b,kind:next.kind,row,until:now+duration(row)};scaleTrialVisible.set(app,active);
 }
 const label='stage'+b.honroStage+'-weakpoint-'+active.kind;
 node.hidden=false;delete node.dataset.reviewedBark;delete node.dataset.monsterObservation;
 present(node,app,active.row,label,()=>{active.until=now;});
 node.dataset.scale44Observation=label;
 if(!seen.includes(active.kind)){
  q.presented=[...seen,active.kind];q.queue=q.queue.filter(e=>e.kind!==active.kind);app.dirty=true;G.HonroStory.save(app);
 }
 return true;
}
function pending(app,stage,key){return !!app.engine?.b.honroState.reviewedBarks?.queue.some(q=>q.session===app.engine.b.session&&(q.stage??q.options.reviewedStage)===stage&&(q.eventKey??q.options.reviewedEvent)===key);}
function finish(app,q){
 const b=app.engine.b;state(b).queue.shift();hide();
 const receipt={...q.options,lines:q.lines,index:q.lines.length,liveBarkKey:q.eventKey,liveBarkPresented:q.presented,delivery:'bark'};
 if(reviewed(q.lines))G.HonroAct23V4Reviewed.finished(app,receipt);
 else G.HonroStory.finishLive(app,receipt);
 G.HonroStory.save(app);
}
function tick(app,now=performance.now()){const b=app.engine?.b,previous=app.reviewedBarkClock;app.reviewedBarkClock=now;if(!b||app.screen!=='battle'){hide();return;}
 const s=b.honroState.reviewedBarks;if(!s?.queue?.length){const node=host();if(firstYeonmokResponse(app,now,node))return;if(G.HonroTopview?.fieldVoice?.(app,now,node))return;if(!scaleTrialObservation(app,now,node)){if(node)delete node.dataset.scale44Observation;if(!G.HonroMonsterReworkStory?.tick(app,now,node))hide();}return;}
 if(app.dialogue||app.modal?.classList.contains('open')||G.document?.hidden||G.HonroAct3Void?.blocked(b)){hide();return;}
 let elapsed=previous===undefined?0:Math.max(0,Math.min(250,now-previous));
 for(let pass=0;pass<100&&s.queue.length;pass++){
  const q=s.queue[0];if(q.session!==b.session||(q.stage??q.options.reviewedStage)!==b.honroStage||!approved(q.lines)){s.queue.shift();hide();app.dirty=true;continue;}
  while(q.index<q.lines.length&&!G.HonroStory.allowed(app,q.lines[q.index][0],q.lines[q.index][2])){q.index++;q.elapsed=0;delete q.current;app.dirty=true;}
  if(q.index>=q.lines.length){finish(app,q);elapsed=0;continue;}
  const line=q.lines[q.index],id=line[2].rowId??`${q.eventKey}:${q.index}`,node=host();if(!node){app.reviewedBarkClock=now;return;}
  if(q.current!==id){q.current=id;q.elapsed=0;}
  node.hidden=false;delete node.dataset.monsterObservation;delete node.dataset.scale44Observation;node.setAttribute('role','status');node.setAttribute('aria-live','polite');node.dataset.reviewedBark=id;
  present(node,app,line,id,()=>{q.elapsed=duration(line);});
  if(!q.presented.includes(id)){q.presented.push(id);if(!reviewed(q.lines))G.HonroNarrativeRevision?.reveal(b,line);G.HonroStory.save(app);}
  q.elapsed+=elapsed;app.dirty=true;if(q.elapsed<duration(line))return;
  q.index++;q.elapsed=0;delete q.current;elapsed=0;G.HonroStory.save(app);
 }
}
function start(app,lines,options={}){const b=app.engine?.b;if(!b||app.screen!=='battle'||!lines.length||!lines.every(isBark)||!approved(lines))return false;
 const s=state(b),stage=options.reviewedStage??lines[0][2].reviewedStage??b.honroStage;
 const key=options.reviewedEvent??lines[0][2].reviewedEvent??options.id??lines[0][2].storyId??`${options.after??'bark'}:${stage}:${lines[0][2].rowId??lines[0][1]}`;
 if(!pending(app,stage,key)){
  const configured=reviewed(lines)?{...copy(options),reviewedStage:stage,reviewedEvent:key}:copy(options);
  const entry={session:b.session,stage,eventKey:key,lines:copy(lines),options:configured,index:Math.max(0,Math.min(options.index||0,lines.length)),elapsed:0,presented:[]};
  if(lines.some(l=>/(?:THRUST_WARNING|FALL_WARNING|FIRE_WARNING)$/.test(l[2].group||'')))s.queue.unshift(entry);else s.queue.push(entry);
  if(!reviewed(lines)){
   G.HonroStory.remember(app,lines,options.title);
   if(options.after==='entry')G.HonroStory.turn(app,true);
  }
 }
 b.honroStory=null;G.HonroStory.save(app);if(!options.deferDisplay)tick(app);return true;
}
G.HonroStoryBarks={isBark,start,tick,pending,duration,present};
})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
// Field-only Act2 choices use the same approved rows and live guards as Story.
// Chapter24 alone additionally exposes its explicitly authored pre-intro choices.
const V=G.HonroAct23V4,P=G.HonroAct23V4ReviewedChapters,R=G.HonroAct23V4Reviewed;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function available(app){const b=app.engine?.b,n=b?.honroStage;if(app.screen!=='battle'||!V?.active(b)||b.side!==0||b.phase!=='aim'||!V.safe(app))return[];
 if([21,23,24].includes(n)){const provider=R.provider(n);if(!provider?.active(b))return[];return V.heroes(b).flatMap(u=>{const lines=provider.fieldOptional(app,u.cls);return lines.length?[{cls:u.cls,name:G.HONRO_CONTENT.hero[u.cls].name,ids:lines.map(l=>l[2].rowId)}]:[];});}
 if(n<11||n>20||!(n===11?R.active(b):P.active(b)))return[];
 const q=n===11?R.memory(b):P.memory(b),read=new Set(Object.entries(q.events).filter(([key,e])=>key.startsWith('field-talk.')&&['done','skipped'].includes(e.status)).flatMap(([,e])=>e.ids));
 const profile={...app.profile,honroBattle:b};return V.heroes(b).filter(u=>app.profile.party?.includes(u.cls)).flatMap(u=>{const lines=(R.optional(profile,n,u.cls)||[]).filter(l=>!read.has(l[2].rowId)&&G.HonroStory.allowed(app,l[0],l[2]));return lines.length?[{cls:u.cls,name:G.HONRO_CONTENT.hero[u.cls].name,ids:lines.map(l=>l[2].rowId)}]:[];});
}
function render(app){const choices=available(app);return choices.length?`<section class="field-talk"><h3>현장 대화</h3><div class="actions">${choices.map(c=>`<button type="button" data-reviewed-field-talk="${esc(c.cls)}">${esc(c.name)}</button>`).join('')}</div></section>`:'';}
function use(app,cls){if(app.screen!=='battle'||app.dialogue||!['archer','mage','knight','occultist'].includes(cls))return false;app.close();const choice=available(app).find(c=>c.cls===cls);if(!choice)return false;const b=app.engine.b,key='field-talk.'+cls+'.'+choice.ids.join('|');return [21,23,24].includes(b.honroStage)?R.provider(b.honroStage).begin(app,key,choice.ids):b.honroStage===11?R.begin(app,key,choice.ids,{fieldTalk:true}):P.apiFor(b.honroStage).begin(app,key,choice.ids,{fieldTalk:true});}
G.document?.addEventListener('click',event=>{const button=event.target.closest?.('[data-reviewed-field-talk]');if(button&&G.HonroApp)use(G.HonroApp,button.dataset.reviewedFieldTalk);});
G.HonroAct23V4FieldTalk={available,render,use};
})(globalThis);
;await yieldIfNeeded();(()=>{"use strict";(function(G){"use strict";function bind(app,node){const meta=app.dialogue?.lines?.[app.dialogue.index]?.[2],R=G.HonroAct3V4ReviewedCore?.providers.get(meta?.reviewedStage),id=R?.config.documents?.[meta.rowId],r=id&&R.row(id),p=node.querySelector?.("#story-line");if(!r||!p||!G.document?.createTextNode||!p.textContent.includes(r.text))return;const text=p.textContent,index=text.indexOf(r.text),span=document.createElement("span");span.dataset.reviewedDocumentRow=id;span.dataset.reviewedDocument=JSON.stringify(r);span.textContent=r.text;p.replaceChildren(document.createTextNode(text.slice(0,index)),span,document.createTextNode(text.slice(index+r.text.length)))}G.HonroAct3V4ReviewedDocuments={bind:bind}})(globalThis)})();await yieldIfNeeded();(()=>{"use strict";(function(G){"use strict";const ids={first:"mukjong-pitch-first-rise",tighten:"mukjong-pitch-tighten"},beats={first:"pitch-first",tighten:"pitch-tighten"};const active=app=>!app.training&&app.engine?.b.honroStage===18&&!app.engine.b.honroCustom;function state(b){return b.honroState.mukjongPitchDialogue??={version:1,lastRitual:0}}function ended(app){return app.done||G.HonroMukjongAudio.stopped(app.engine.b)}function prune(app){if(!active(app)||!ended(app))return;const s=app.engine.b.honroState.mukjongPitchDialogue;if(!s)return;for(const key of["first","tighten"])if(s[key]?.status==="pending"){s[key].status="discarded";s[key].reason="keeper-or-battle-ended";app.dirty=true}}function heard(app,event){if(!active(app)||ended(app)||event.step<1)return;const s=state(app.engine.b);if(s.first)return;s.first={status:"pending",heard:{...event},completed:false,readComplete:false};app.dirty=true}function ritual(app,event){if(!active(app)||ended(app))return;const b=app.engine.b,s=state(b);if(event.serial<=(s.lastRitual||0))return;s.lastRitual=event.serial;if(!event.audible||event.step<3||!s.first?.completed||event.serial<=(s.first.completedSerial||0)||s.tighten)return;s.tighten={status:"pending",heard:{...event},completed:false,readComplete:false};app.dirty=true}function safe(app){const e=app.engine,b=e.b,u=e.active,hs=b.honroState;if(app.screen!=="battle"||app.dialogue||app.modal?.classList.contains("open")||G.document?.hidden||app.charging||app.stickPointer||app.contacts?.size||app.keys?.size||Math.abs(app.stick?.x||0)+Math.abs(app.stick?.y||0)>.01)return false;if(b.side!==0||b.phase!=="aim"||!app.canInput()||!u||u.airborne||u.jumping||u.platformDrop||u.meleeAction||u.meleeFollow==="ready"||Math.abs(u.vx||0)+Math.abs(u.vy||0)>1||!e.grounded(u))return false;if(b.projectiles.length||b.volley||b.cast||b.summonTurn||b.keeperRitual?.cast||e.settleBusy()||G.HonroBellAnomaly?.blocked(b))return false;return!hs.storyQueue?.length&&!hs.storyBanter?.length&&!hs.banterLine&&!hs.pendingEvents?.length&&!(hs.deferredStory||[]).some(q=>b.round>=q.round)}function tick(app){if(!active(app))return;prune(app);if(ended(app))return;const b=app.engine.b,s=b.honroState.mukjongPitchDialogue,key=["first","tighten"].find(k=>s?.[k]?.status==="pending");if(!key||!safe(app))return;const lines=G.HonroNarrativeCatalogue.data.stages[18].beats[beats[key]].map(([who,text,meta])=>[who,text,{...meta,storyId:ids[key],storyTitle:"묵종",source:"mukjong-pitch"}]);if(!lines.every(([who,,meta])=>G.HonroStory.allowed(app,who,meta)))return;s[key].status="open";if(!G.HonroStory.start(app,lines,{title:"묵종",pitchEvent:key})){s[key].status="discarded";s[key].reason="speaker-unavailable"}app.dirty=true}function finished(app,d,natural){if(!active(app)||!Object.hasOwn(ids,d.pitchEvent||""))return;const s=app.engine.b.honroState.mukjongPitchDialogue,event=s?.[d.pitchEvent];if(!event||event.completed)return;event.status="completed";event.completed=true;event.readComplete=!!natural;event.skipped=!natural;event.completedRound=app.engine.b.round;event.completedSerial=app.engine.b.keeperRitual?.serial||0;app.dirty=true}G.HonroMukjongPitchDialogue={heard:heard,ritual:ritual,prune:prune,tick:tick,finished:finished,safe:safe}})(globalThis)})();await yieldIfNeeded();(function(G){'use strict';
// Art and exact ending copy are selected from the sole current catalogue.
G.HONRO_ACT_ENDINGS={"10":{"image":"web/graphics/ending-10-image.6a631739bb1b7338.webp","portraitImage":"web/graphics/ending-10-portraitImage.5520e02971f9a436.webp","nextTitle":"제 2막 · 울리지 않는 종","lines":["소단이 마침내 손에서 붉은 줄을 놓았다. 멎어 있던 바람이 돌아왔고, 큰 나무의 잎이 하룻밤에 다 졌다.","그러나 줄이 다 풀린 뒤에도 원혼은 동쪽 고개를 넘어왔다.","홍만의 장부는 북문 뒤에서 끊겨 있었고, 짐승들이 넘어온 산길은 그 북쪽 너머로 이어졌다.","날이 밝자 소단은 마을에 남은 매듭을 거두며 일행과 함께 길을 나섰다."]},"20":{"image":"web/graphics/ending-20-image.63c3c8526af3bdfe.webp","portraitImage":"web/graphics/ending-20-portraitImage.ba7ff960c89ed370.webp","nextTitle":"제 3막 · 지워진 기록","lines":["가족들이 부르는 이름을 따라 종 안에 갇혔던 혼들이 떠났다.","생존자들은 동굴 밖으로 걸어 나왔다. 그들이 기억하는 산길에서는 칠십 년이 지나 있었다.","종이 이곳에 오기 전부터 붙잡혀 있던 혼들은 아직 떠나지 못했다. 받침에는 무명사와 저문골의 이름이 남아 있었다.","일행은 왕실 봉인을 베껴 강변 읍성으로 향했다. 그 종을 옮긴 옛 장부를 찾아야 했다."]},"30":{"image":"web/graphics/ending-30-image.81e1aac5338adfcf.webp","portraitImage":"web/graphics/ending-30-portraitImage.51fd29f411387d85.webp","nextTitle":"제 4막 · 돌아오는 물","lines":["관아의 불은 새벽에 꺼졌다. 승인한 자와 죽인 자와 감춘 자의 이름이 따로 적혔다.","여덟 사람이 강을 건넜다. 수문에서는 이제 물만 떨어졌다.","열세 사람은 솟대를 하나씩 깎아 세우고 서쪽으로 내려갔다. 그 뒤의 소식은 아무도 몰랐다.","이송도의 물길은 하구를 지나 저문골로 이어졌다. 일행은 그 길로 들었다."]},"40":{"image":"web/graphics/ending-40-image.3d8b77c2f75c7941.webp","portraitImage":"web/graphics/ending-40-portraitImage.d132605930138eb5.webp","nextTitle":"제 5막 · 저승이 닿은 산","lines":["망해탑의 불이 아침까지 꺼지지 않았다. 떠돌던 배들이 그 불을 보고 돌아왔다.","저문골 쉰두 집의 이름이 탑에 걸렸다. 읽지 못한 이름은 빈 패로 걸렸다.","열세 사람의 줄에는 한 줄이 남았다. 도식의 큰아이는 무명사로 가는 산길에서 사라졌다.","담허가 현묵의 진목 표식을 그 옆에 놓았다. 두 길이 같은 산을 향하고 있었다."]},"50":{"image":"web/graphics/ending-50-image.78d37c4de67a848d.webp","portraitImage":"web/graphics/ending-50-portraitImage.70fd1dc792353cb5.webp","nextTitle":"제 6막 · 무명사","lines":["산줄기는 협곡 중간에서 끊겨 있었다. 건너편 암벽에 석교와 산문이 남아 있었다.","일행 뒤로 길이 사라졌다. 돌아보면 방금 넘은 산마저 보이지 않았다.","산문에 닿자 조금 전까지 능선을 훑던 바람 소리가 뚝 끊겼다.","동이 트기 전에 일행은 암벽과 석교, 옛 종터부터 살피기로 했다."]}};
if(G.HonroAct23V4?.preview()){delete G.HONRO_ACT_ENDINGS[20];delete G.HONRO_ACT_ENDINGS[30];}
})(globalThis);
;await yieldIfNeeded();const campaignStillsPlayer=(G, assets, css, timeline) => {
 'use strict';
 const doc=G.document, sessions=new WeakMap(), installed=new WeakSet(), images=new Map();
 const node=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
 const button=(label,key)=>{const n=node('button','he-button',label);n.type='button';n.dataset.endingAction=key;return n;};
 const orient=()=>G.matchMedia('(orientation: portrait)').matches?'port':'land';
 const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
 function load(src){
  if(!images.has(src)){
   const img=new G.Image();img.src=src;
   images.set(src,img.decode().then(()=>src,()=>{images.delete(src);return null;}));
  }
  return images.get(src);
 }
 function prewarm(){
  const side=orient();
  for(const cut of timeline.cuts)void load(assets.stills[cut.id][side]);
 }
 function open(app,mode,leave,options={}){
  if(sessions.has(app))return null;
  const style=node('style');style.textContent=css;doc.head.append(style);
  const root=node('section','he-root');root.dataset.endingMode=mode;root.dataset.endingPhase='intro';root.tabIndex=-1;
  root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',options.label||'혼로 엔딩');
  if(options.id){root.id=options.id;root.dataset.campaignStills=mode;}
  if(options.stage)root.dataset.stage=String(options.stage);
  const backdrop=node('div','he-media'),veil=node('div','he-veil'),fx=node('div','he-fx'),words=node('div','he-copy'),
    controls=node('div','he-controls'),status=node('p','he-status');
  words.setAttribute('aria-live','polite');status.setAttribute('role','status');
  root.append(backdrop,veil,fx,words,controls,status);
  const held=[...app.root.children].map(n=>[n,n.inert]);
  for(const [n] of held)n.inert=true;
  app.root.append(root);
  const s={app,mode,options,root,backdrop,fx,words,controls,status,closed:false,rafs:new Set(),timers:new Set(),hold:null};
  sessions.set(app,s);
  const stop=e=>e.stopPropagation();
  root.addEventListener('pointerdown',stop);root.addEventListener('pointerup',stop);root.addEventListener('click',stop);
  s.delay=(fn,ms)=>{const timer=G.setTimeout(()=>{s.timers.delete(timer);if(!s.closed)fn();},ms);s.timers.add(timer);return timer;};
  s.frame=fn=>{const id=G.requestAnimationFrame(now=>{s.rafs.delete(id);if(!s.closed)fn(now);});s.rafs.add(id);};
  function afterVisibility(){
   if(s.closed)return;
   if(doc.hidden){
    s.resetInputs?.();
    if(s.playing){s.playing.hiddenAt=G.performance.now();s.audio?.pause();}
   }else if(s.playing?.hiddenAt!=null){
    const diff=G.performance.now()-s.playing.hiddenAt;s.playing.origin+=diff;s.playing.audioOrigin+=diff;
    if(s.playing.transition)s.playing.transition.since+=diff;
    s.playing.hiddenAt=null;resumeAudio(s);
   }
  }
  const previous=doc.activeElement;
  function keyboardCapture(event){
   if(G.document.activeElement!==root&&!root.contains(G.document.activeElement))root.focus({preventScroll:true});
   const allowed=s.onKeys?.(event);
   if(allowed){event.preventDefault();event.stopImmediatePropagation();}
  }
  doc.addEventListener('visibilitychange',afterVisibility);G.addEventListener('blur',()=>s.resetInputs?.(),{signal:(s.lifecycle=new G.AbortController()).signal});
  G.addEventListener('keydown',keyboardCapture,{capture:true,signal:s.lifecycle.signal});
  G.addEventListener('keyup',keyboardCapture,{capture:true,signal:s.lifecycle.signal});
  s.close=()=>{
   if(s.closed)return;s.closed=true;s.lifecycle.abort();doc.removeEventListener('visibilitychange',afterVisibility);
   for(const t of s.timers)G.clearTimeout(t);
   for(const r of s.rafs)G.cancelAnimationFrame(r);
   if(s.audio){s.audio.pause();s.audio.removeAttribute('src');s.audio.load();}
   s.sound?.close().catch(()=>{});s.cleanupNative?.();
   root.remove();style.remove();for(const [n,v] of held)n.inert=v;
   if(sessions.get(app)===s)sessions.delete(app);
   if(previous?.isConnected)previous.focus?.({preventScroll:true});
  };
  s.leave=()=>{if(!s.closed){s.close();leave();}};
  root.focus({preventScroll:true});app.updateAudio();return s;
 }
 function track(s){
  if(!assets.track||s.audio)return s.audio;
  const a=new G.Audio(assets.track);a.preload='auto';a.loop=true;s.audio=a;return a;
 }
 const volume=s=>s.app.profile?.settings?.music===false?0:clamp(Number(s.app.profile?.settings?.musicVolume??.5)||0,0,1);
 function prime(s){
  if(!volume(s))return;
  const a=track(s);if(!a||s.priming)return;
  a.volume=0;
  try{s.priming=Promise.resolve(a.play()).then(()=>{
   if(!s.playing){a.pause();a.currentTime=0;}
  }).catch(()=>{}).finally(()=>{s.priming=null;});}catch{}
 }
 function resumeAudio(s){
  const a=track(s),v=volume(s);if(!a||!v||doc.hidden||s.closed||!s.playing)return;
  a.volume=v;
  const elapsed=Math.max(0,(G.performance.now()-s.playing.audioOrigin)/1000);
  const position=Number.isFinite(a.duration)&&a.duration>0?elapsed%a.duration:elapsed;
  if(a.readyState>0&&Math.abs(a.currentTime-position)>.22){a.currentTime=position;}
  try{a.play()?.catch(()=>{if(!s.closed&&s.playing){s.audioPlay.hidden=false;}});}catch{s.audioPlay.hidden=false;}
 }
 function mark(s){
  prewarm();prime(s);
  try{
   const Ctx=G.AudioContext??G.webkitAudioContext;if(!Ctx||s.app.profile?.settings?.sound===false)return;
   const cx=s.sound??=new Ctx();void cx.resume();
   const sec=.26, buffer=cx.createBuffer(1,Math.ceil(cx.sampleRate*sec),cx.sampleRate), v=buffer.getChannelData(0);
   for(let i=0;i<v.length;i++){const f=i/v.length;v[i]=(Math.random()*2-1)*Math.sin(Math.PI*f)**2*.07;}
   const b=cx.createBufferSource(), fil=cx.createBiquadFilter();fil.type='bandpass';fil.frequency.value=1100;fil.Q.value=.7;
   b.buffer=buffer;b.connect(fil);fil.connect(cx.destination);b.start();
  }catch{}
 }
 function paintDialog(s,idx){
  const [name,line]=timeline.intro[idx];const p=node('p','he-dialog',line);p.prepend(node('strong','',name));s.words.replaceChildren(p);
 }
 function intro(s,{finish}){
  let beat=0, pending=false;
  const press=button('계속','continue');
  const show=()=>{s.root.dataset.endingPhase='dialogue';paintDialog(s,beat);s.controls.replaceChildren(press);press.focus({preventScroll:true});};
  async function next(e){
   if(!e.isTrusted||pending)return;
   if(beat<timeline.intro.length-1){showAfterAdvance();return;}
   pending=true;press.disabled=true;s.status.textContent='';
   mark(s);
   let result;try{result=await finish(e);}catch{}
   if(s.closed)return;
   if(!result?.ok){pending=false;press.disabled=false;press.focus();s.status.textContent='기록을 저장하지 못했습니다. 다시 시도하십시오.';return;}
   const names=node('p','he-line he-memorial',timeline.names.join('　'));
   s.root.dataset.endingPhase='memorial';s.words.replaceChildren(names);s.controls.replaceChildren();
   s.delay(()=>{s.root.dataset.endingPhase='fade-to-stills';s.words.replaceChildren();s.delay(()=>play(s),650);},2000);
  }
  function showAfterAdvance(){beat++;show();}
  prewarm();show();
  press.addEventListener('click',next);
  s.onKeys=e=>{
   if(!['Space','Enter'].includes(e.code)||e.target===press)return false;
   if(e.type==='keydown'&&!e.repeat)void next(e);
   return true;
  };
 }
 function play(s){
  if(s.closed)return;
  s.root.dataset.endingPhase='stills';s.words.replaceChildren();s.status.textContent='';
  const picture=node('img','he-still');picture.alt='';s.backdrop.replaceChildren(picture);
  const skip=button('건너뛰기','skip'),audioPlay=button('음악 재생','audio');audioPlay.hidden=true;s.audioPlay=audioPlay;
  skip.setAttribute('aria-label','2초간 눌러 '+(s.options.skipLabel||'엔딩')+' 건너뛰기');s.controls.replaceChildren(skip,audioPlay);
  if(s.options.backLabel){const back=button(s.options.backLabel,'back');back.addEventListener('click',e=>{if(e.isTrusted)s.leave();});s.controls.prepend(back);}
  const now=G.performance.now(),origin=now-(s.options.startAt||0),p=s.playing={origin,audioOrigin:now,hiddenAt:doc.hidden?now:null,index:-1,beat:-1,side:null,transition:null};
  s.root.setAttribute('aria-description','화면을 누르거나 스페이스 키를 누르면 다음 문장으로 넘어갑니다.');
  resumeAudio(s);
  audioPlay.addEventListener('click',e=>{if(e.isTrusted){audioPlay.hidden=true;resumeAudio(s);}});
  function cancel(){if(!s.hold)return;G.clearTimeout(s.hold.timer);s.timers.delete(s.hold.timer);s.hold=null;skip.classList.remove('he-held');}
  function hold(e,mode){
   if(!e.isTrusted||s.hold)return;
   s.hold={mode,timer:s.delay(s.leave,2000)};skip.classList.add('he-held');
  }
  function advance(e){
   if(!e.isTrusted||p.transition||p.hiddenAt!==null)return;
   const since=G.performance.now(),elapsed=since-p.origin,cue=timeline.cueAt(elapsed);
   if(!cue||cue.final&&cue.beat===2)return;
   const target=(cue.start+cue.beatStart+cue.beatSpan)*1000+.1;
   const next=timeline.cueAt(target);
   if(target<=elapsed||!next&&!s.options.leaveOnLastTap)return;
   p.transition={since,elapsed,target,changesImage:!next||next.index!==cue.index};
  }
  s.root.addEventListener('click',e=>{if(!e.target.closest?.('button'))advance(e);},{signal:s.lifecycle.signal});
  s.resetInputs=cancel;
  for(const type of ['pointerup','pointercancel','lostpointercapture','blur'])skip.addEventListener(type,cancel);
  skip.addEventListener('pointerdown',e=>{if(e.isTrusted&&e.button===0){skip.setPointerCapture(e.pointerId);hold(e,'pointer');}});
  s.onKeys=e=>{
   const isSkip=e.code==='Escape'||(doc.activeElement===skip&&['Enter','Space'].includes(e.code));
   if(isSkip){if(e.type==='keydown')hold(e,'key');else if(s.hold?.mode==='key')cancel();return true;}
   if(!['Enter','Space','ArrowRight'].includes(e.code)||doc.activeElement?.closest?.('button'))return false;
   if(e.type==='keydown'&&!e.repeat)advance(e);
   return true;
  };
  s.root.focus({preventScroll:true});
  function show(cue){
   const {index,beat,cut,final}=cue,side=orient(),changed=index!==p.index;
   if(changed||side!==p.side){
    p.index=index;p.side=side;
    s.root.dataset.endingStill=cut.id;s.root.dataset.endingMotion=cut.motion;picture.style.animationDuration=cut.duration+'s';
    const url=assets.stills[cut.id][side];picture.alt=cut.alt;
    if(changed||!picture.src){picture.src=url;picture.classList.remove('he-drift');void picture.offsetWidth;picture.classList.add('he-drift');}
    else void load(url).then(src=>{if(src&&!s.closed&&p.index===index&&p.side===side)picture.src=src;});
    if(changed){
     s.fx.replaceChildren();
     if(!final)for(let i=0;i<6;i++){const d=node('i');d.style.setProperty('--i',String(i));s.fx.append(d);}
    }
   }
   if(changed||beat!==p.beat){
    p.beat=beat;s.root.dataset.endingBeat=String(beat);s.words.replaceChildren();s.options.onCue?.(cue);
    if(final&&beat===1){
     const credits=node('div','he-credit');
     credits.append(node('h1','','혼로'),node('p','he-roman','HONRO'),node('p','','기획 · 시나리오 · 아트 · 프로그래밍'));
     if(assets.credit.developer)credits.append(node('p','he-credit-name',assets.credit.developer));
     credits.append(node('p','he-song','엔딩곡'+(assets.credit.song?' · '+assets.credit.song:' (임시곡)')));
     credits.append(node('p','he-thanks',cut.beats[1]));s.words.append(credits);
    }else if(cut.beats[beat]){
     const line=node('p','he-line',cut.beats[beat]);s.words.append(line);
    }
   }
   const local=cue.time-cue.beatStart, leftover=cue.beatSpan-local;
   const wording=clamp(Math.min(local/.59,leftover/.66),0,1);
   const still=clamp(Math.min(cue.time/.72,(cut.duration-cue.time)/.86),0,1);
   return {wording,still};
  }
  function update(now){
   if(p.hiddenAt==null){
    let textFactor=1,artFactor=1,elapsed=now-p.origin;
    if(p.transition){
     const f=clamp((now-p.transition.since)/340,0,1);
     if(f>=1){p.origin=now-p.transition.target;elapsed=p.transition.target;p.transition=null;}
     else{
      elapsed=p.transition.elapsed;textFactor=1-f;
      if(p.transition.changesImage)artFactor=1-f;
     }
    }
    const cue=timeline.cueAt(elapsed);
    if(!cue){s.leave();return;}
    const {wording,still}=show(cue);
    s.words.style.opacity=String(wording*textFactor);
    s.backdrop.style.opacity=String(still*artFactor);
    s.fx.style.opacity=String(still*artFactor);
    const fade=cue.final?clamp(1-(cue.cut.duration-cue.time)/1.7,0,1):0;
    s.root.style.setProperty('--he-outro',String(fade));
    if(s.audio&&!s.audio.paused)s.audio.volume=volume(s)*(1-fade);
   }
   s.frame(update);
  }
  s.frame(update);
 }
 function debug(app){
  if(!app.debugMode||app.training||app.customMap||G.HONRO_EMBEDDED||app.dialogue||app.endingGallery||app.settingsPage!=='debug'||
     app.modalKind!=='settings-dialog'||!app.modal.classList.contains('open')||sessions.has(app))return false;
  const priorScreen=app.screen, token='act6-ending-v2:'+G.performance.now();
  const ownGallery={stage:60,debug:{screen:priorScreen}};
  app.endingGallery=ownGallery;app.screen='act-ending';app.modal.classList.remove('open');
  const back=()=>{if(G.history.state?.honroEndingGallery!==token)s.leave();};
  const s=open(app,'debug',()=>{
   G.removeEventListener('popstate',back);
   if(G.history.state?.honroEndingGallery===token)G.history.back();
   if(app.endingGallery===ownGallery)delete app.endingGallery;
   app.screen=priorScreen;app.modal.classList.add('open');app.prev=G.performance.now();app.updateAudio();
  });
  if(G.history?.pushState){G.history.pushState({...G.history.state,honroEndingGallery:token},'');G.addEventListener('popstate',back);}
  prewarm();play(s);
  return true;
 }
 function installDebug(){
  const x=G.HonroActEndings;if(!x||installed.has(x)||G.HONRO_EMBEDDED)return;
  installed.add(x);const formerControls=x.debugControls,formerPreview=x.previewDebug;
  x.debugControls=a=>formerControls(a).replace('</div></section>','<button type="button" data-action="debug-act-ending-preview" data-id="60">6막</button></div></section>');
  x.previewDebug=(a,id)=>Number(id)===60?debug(a):formerPreview(a,id);
 }
 return Object.freeze({installDebug,silenceStock:app=>sessions.has(app),currentAudio:app=>sessions.get(app)?.audio,open,intro,play,prewarm});
};
const campaignStillsCueAt=(cuts,ms)=>{
 const sec=Math.max(ms,0)/1000;
 let start=0;
 for(const [index,cut] of cuts.entries()){
  const time=sec-start;
  if(time<cut.duration){
   const final=cut.id==='final',num=cut.beats.length,ends=cut.beatEnds??cut.beats.map((_,i)=>(i+1)*cut.duration/num);
   const beat=ends.findIndex(end=>time<end);
   const beatStart=beat===0?0:ends[beat-1],beatSpan=ends[beat]-beatStart;
   return {index,beat,time,start,beatStart,beatSpan,cut,final};
  }
  start+=cut.duration;
 }
 return null;
};
const campaignStillsCss=".he-root{position:fixed;inset:0;z-index:4000;overflow:hidden;isolation:isolate;background:#100f0e;color:#f5eddf;font-family:\"Noto Serif KR\",Batang,serif;outline:none}\n.he-media,.he-veil,.he-fx{position:absolute;inset:0;pointer-events:none}\n.he-still{position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;object-fit:cover;display:block}\n.he-veil{z-index:1;background:linear-gradient(180deg,rgba(9,10,11,.13),transparent 25%,transparent 65%,rgba(14,12,11,.60))}\n.he-root[data-ending-phase=\"stills\"]::after{content:\"\";position:absolute;inset:0;background:#100e0e;opacity:var(--he-outro,0);pointer-events:none;z-index:6}\n.he-root[data-ending-phase=\"stills\"] .he-veil{background:linear-gradient(0deg,rgba(16,12,9,.89),rgba(16,12,9,.55) 13%,transparent 31%)}\n.he-root[data-ending-still=\"final\"] .he-veil{background:linear-gradient(90deg,#0b141d57,transparent 72%)}\n.he-copy{position:absolute;z-index:3;left:50%;bottom:max(9%,env(safe-area-inset-bottom));width:min(86%,980px);transform:translateX(-50%);text-align:center;pointer-events:none}\n.he-dialog,.he-line{margin:0 auto;max-inline-size:38em;font-size:clamp(19px,2vw,30px);line-height:1.68;text-wrap:balance;word-break:keep-all;overflow-wrap:anywhere;text-shadow:0 2px 3px #111,0 0 16px #110e0a;font-weight:400}\n.he-dialog strong{display:block;margin-bottom:.45em;font-size:.66em;letter-spacing:.13em;color:#f0cf9d}\n.he-controls{position:absolute;z-index:4;left:5%;right:5%;bottom:max(11%,env(safe-area-inset-bottom));display:flex;justify-content:center;gap:12px;pointer-events:none}\n.he-root[data-ending-phase=\"stills\"] .he-controls{top:max(3%,env(safe-area-inset-top));right:max(3%,env(safe-area-inset-right));left:auto;bottom:auto;flex-direction:row-reverse}\n.he-button{position:relative;overflow:hidden;pointer-events:auto;touch-action:manipulation;cursor:pointer;padding:.7em 1.15em;border:1px solid rgba(228,208,168,.42);border-radius:3px;min-height:44px;color:#f8eddb;background:#231d17d9;font:inherit;box-shadow:none;text-shadow:none}\n.he-button:focus-visible{outline:2px solid #edcc95;outline-offset:4px}\n.he-button[data-ending-action=\"skip\"]{font-size:14px;opacity:.69}\n.he-button.he-held::after{position:absolute;inset:auto 0 0;height:3px;background:#e7bc70;content:\"\";transform-origin:left;animation:he-hold 2s linear both}\n.he-status{position:absolute;z-index:4;bottom:max(4%,env(safe-area-inset-bottom));margin:0;left:7%;right:7%;font-size:14px;text-align:center;text-shadow:0 2px 4px #000}\n.he-root[data-ending-still=\"final\"] .he-copy{left:33%;width:min(48%,720px);top:19%;bottom:auto}\n.he-root[data-ending-still=\"final\"] .he-line,.he-credit{color:#f2eadc;text-shadow:0 1px 3px #050d15,0 0 16px #04101d}\n.he-credit h1{font-weight:400;font-size:clamp(34px,6vw,82px);line-height:1;margin:.18em 0}\n.he-credit p{margin:.5em 0;font-size:clamp(15px,1.35vw,23px);line-height:1.4}\n.he-credit .he-roman{letter-spacing:.4em;font-size:12px;margin:0 0 1.8em}\n.he-credit .he-thanks{margin-top:1.6em}\n.he-still.he-drift{animation:he-drift 20s ease-out both}\n.he-root[data-ending-motion=\"cloth\"] .he-drift,.he-root[data-ending-motion=\"window\"] .he-drift{animation-name:he-pan}\n.he-root[data-ending-motion=\"soul\"] .he-drift,.he-root[data-ending-motion=\"wind\"] .he-drift{animation-direction:reverse}\n.he-root[data-ending-motion=\"still\"] .he-drift{animation:none}\n.he-fx i{position:absolute;top:calc(41% + var(--i) * 3%);left:calc(27% + var(--i) * 4%);width:3px;height:3px;border-radius:50%;background:#f6e0b4;box-shadow:0 0 7px #eab874;animation:he-dust calc(6s + var(--i) * 1s) ease-in-out infinite;animation-delay:calc(var(--i) * -.84s)}\n.he-root[data-ending-motion=\"soul\"] .he-fx i{background:#fff;box-shadow:0 0 11px #ddefff}\n.he-root[data-ending-motion=\"cloth\"] .he-fx,.he-root[data-ending-motion=\"window\"] .he-fx,.he-root[data-ending-motion=\"wind\"] .he-fx{display:none}\n.he-root[data-ending-motion=\"water\"] .he-fx i{top:60%;left:calc(7% + var(--i) * 5%);width:12px;height:1px;animation-name:he-light}\n.he-root[data-ending-motion=\"lamp\"] .he-fx i{top:58%;left:83%;width:43px;height:43px;filter:blur(20px);opacity:.26;animation-name:he-light}\n@keyframes he-vanish{from{opacity:0}to{opacity:1}}\n@keyframes he-hold{from{transform:scaleX(0)}to{transform:scaleX(1)}}\n@keyframes he-drift{from{transform:scale(1)}to{transform:scale(1.035)}}\n@keyframes he-pan{from{transform:scale(1.035) translateX(-1%)}to{transform:scale(1.035) translateX(1%)}}\n@keyframes he-dust{0%{opacity:0;transform:translate(0,12px)}30%{opacity:.56}90%,100%{opacity:0;transform:translate(19px,-37px)}}\n@keyframes he-light{0%,100%{opacity:.08}50%{opacity:.45}}\n@media(orientation:portrait){\n .he-root[data-ending-phase=\"stills\"] .he-veil{background:linear-gradient(0deg,rgba(16,12,9,.93),rgba(16,12,9,.64) 16%,transparent 36%)}\n .he-copy{width:88%;bottom:max(12%,env(safe-area-inset-bottom))}\n .he-line,.he-dialog{font-size:clamp(18px,4.7vw,26px);line-height:1.64}\n .he-root[data-ending-still=\"final\"] .he-veil{background:linear-gradient(180deg,#0d192951,transparent 50%)}\n .he-root[data-ending-still=\"final\"] .he-copy{left:50%;width:85%;top:max(12%,calc(env(safe-area-inset-top) + 57px))}\n .he-root[data-ending-motion=\"lamp\"] .he-fx i{top:61%;left:82%}\n}\n@media(prefers-reduced-motion:reduce){.he-still.he-drift,.he-fx i{animation:none!important}}\n/* Sodan's road is part of the shot. Keep the ground visible, not vignetted. */\n.he-root[data-ending-still=\"still_06b\"] .he-veil{background:none}\n.he-root[data-ending-still=\"still_06b\"] .he-line{color:#fff3df;text-shadow:0 1px 3px #17121e,0 0 9px #191021,0 0 20px #191021}\n/* Keep captions away from Sodan and the branch. */\n@media(orientation:portrait){\n .he-root[data-ending-still=\"still_06b\"] .he-copy{bottom:max(2%,calc(env(safe-area-inset-bottom) + 6px))}\n .he-root[data-ending-still=\"still_06b\"] .he-still{transform-origin:50% 84%}\n}\n@media(orientation:landscape){\n .he-root[data-ending-still=\"still_06b\"] .he-copy{left:31%;width:min(47%,720px);bottom:max(7%,env(safe-area-inset-bottom))}\n}\n.he-root[data-ending-still=\"still_06b\"] .he-fx{display:none}\n/* Keep the mobile illustration full-bleed, including behind the captions. */\n@media(orientation:portrait){\n .he-root[data-ending-still=\"still_06b\"] .he-still{object-fit:cover;object-position:55% center;animation:none}\n .he-root[data-ending-still=\"still_06b\"] .he-copy{bottom:max(4%,calc(env(safe-area-inset-bottom) + 10px))}\n}\n\n/* Stage 60 stays in its actual gameplay camera; only the closing dialogue sits over it. */\n.he-root[data-ending-mode=\"completion\"]:not([data-ending-phase=\"stills\"]){background:transparent}\n.he-root[data-ending-phase=\"dialogue\"] .he-veil,.he-root[data-ending-phase=\"memorial\"] .he-veil{background:linear-gradient(0deg,#100e0ef0,transparent 38%)}\n.he-root[data-ending-phase=\"dialogue\"] .he-copy,.he-root[data-ending-phase=\"memorial\"] .he-copy{bottom:max(16%,calc(env(safe-area-inset-bottom) + 99px))}\n.he-root[data-ending-phase=\"dialogue\"] .he-controls{bottom:max(8%,calc(env(safe-area-inset-bottom) + 44px))}\n.he-root[data-ending-phase=\"fade-to-stills\"] .he-veil{background:#100e0e;animation:he-vanish .65s ease both}\n.he-memorial{color:#f0cf9d}\n@media(prefers-reduced-motion:reduce){.he-root[data-ending-phase=\"fade-to-stills\"] .he-veil{animation:none}}\n\n/* Weather and framing are part of the temple cut, not a credits backdrop. */\n.he-root[data-ending-still=\"still_08\"] .he-copy{left:29%;width:min(43%,660px);top:19%;bottom:auto}\n.he-root[data-ending-still=\"still_08\"] .he-veil{background:linear-gradient(90deg,#09111c4d,transparent 69%)}\n.he-root[data-ending-still=\"still_08\"] .he-fx{display:none}\n@media(orientation:portrait){\n .he-root[data-ending-still=\"still_08\"] .he-copy{left:50%;width:85%;top:max(12%,calc(env(safe-area-inset-top) + 57px))}\n .he-root[data-ending-still=\"still_08\"] .he-veil{background:linear-gradient(180deg,#09111c55,transparent 46%)}\n}\n/* Hide the now-inactive combat HUD without moving or resizing its live canvas. */\n#app:has(> .he-root[data-ending-mode=\"completion\"]) .battle-screen :is(.battle-bottom,.battle-objective-row,.battle-chapter,.minimap-dock){\n visibility:hidden!important\n}\n\n.he-root[data-campaign-stills]{font-family:\"Honro Serif\",\"Noto Serif KR\",Batang,serif}";
const campaignStillsData={"opening":[{"alt":"물안개가 걷히기 전, 강가의 돌나루와 밤새 놓여 있던 작은 등불","motion":"water","duration":10,"beats":["죽은 혼은 제 길을 찾아 떠난다고 했다.","산 사람들은 밤이 깊어도 길목의 등불을 끄지 않았다."],"id":"opening-01","assets":{"land":"web/graphics/campaign-still-opening-01-land.dab5ba1deb4a9f05.webp","port":"web/graphics/campaign-still-opening-01-port.a052e8f98ff02845.webp"}},{"alt":"사람이 돌아오지 않은 북쪽 산골의 빈 마당과 닫힌 문","motion":"wind","duration":10,"beats":["몇 해 전, 북쪽 산골에서 사람들이 사라졌다.","설오는 돌아오지 않은 고향 사람들을 찾아 길을 나섰다."],"id":"opening-02","assets":{"land":"web/graphics/campaign-still-opening-02-land.f65bac67df1e2108.webp","port":"web/graphics/campaign-still-opening-02-port.3d47f0702a376110.webp"}},{"alt":"장대와 닳은 밧줄이 놓인 나룻배에서 본 연목 나루의 낮은 물안개","motion":"water","duration":11,"beats":["그들을 배에 태운 뱃사공이 있다는 말을 들었다.","이름은 홍만. 연목 나루에 산다고 했다."],"id":"opening-03","assets":{"land":"web/graphics/campaign-still-opening-03-land.bf33ca55bebf3b70.webp","port":"web/graphics/campaign-still-opening-03-port.5f739c64f500fff7.webp"}},{"alt":"고갯길 아래 작은 주막과 처마에 켜진 등불","motion":"window","duration":14,"beats":["설오는 해가 기울 무렵 연목 고개 아래 주막에 닿았다.","처마에 등불이 걸렸다. 설오는 마당으로 들어갔다."],"id":"opening-04","assets":{"land":"web/graphics/campaign-still-opening-04-land.d77ec20d2fa55243.webp","port":"web/graphics/campaign-still-opening-04-port.a3521103b4c0df29.webp"}}],"endings":{"10":[{"id":"act1-release","duration":13,"alt":"고목에 묶인 붉은 매듭과 작은 방울","motion":"wind","beats":["마침내 붉은 줄이 소단의 손에서 풀렸다. 멎었던 바람이 돌아왔다.","묶여 있던 혼들은 양옆 받이진으로 들어갔다."],"existing":true,"role":"payoff"},{"id":"act1-2","duration":13,"alt":"열린 동쪽 외문 아래 붉은 진흙 발자국","motion":"still","beats":["줄이 다 풀린 뒤에도 새 무리가 동쪽 고개를 넘어왔다.","날이 밝고도 그놈들이 밟고 온 붉은 진흙은 외문 앞에 남아 있었다."],"role":"bridge","assets":{"land":"web/graphics/campaign-still-act1-2-land.463b364c012d3dfc.webp","port":"web/graphics/campaign-still-act1-2-port.63f78f2d1b7b9782.webp"}},{"id":"act1-3","duration":16,"alt":"작은 방울과 풀린 매듭 너머로 이어지는 북쪽 산길","motion":"wind","beats":["홍만의 장부는 북문 뒤에서 끊겼다. 붉은 진흙이 묻어 온 길은 그 너머로 이어졌다.","소단은 방울을 챙겼다. 일행은 그 산길을 따라 북쪽으로 향했다."],"role":"foreshadow","assets":{"land":"web/graphics/campaign-still-act1-3-land.65071316c6867d65.webp","port":"web/graphics/campaign-still-act1-3-port.6e4acd5d3625d25e.webp"}}],"20":[{"id":"act2-bell","duration":13,"alt":"석회 동굴 아래 놓인 녹청빛 대종","motion":"lamp","beats":["동굴 안의 종소리가 멎었다.","이윽고 바닥을 흐르는 물소리만 들렸다."],"existing":true,"role":"payoff"},{"id":"act2-2","duration":14,"alt":"동굴 출구 너머 나루의 굵은 버드나무","motion":"water","beats":["동굴을 나서자 나루 쪽 하늘이 밝아 있었다.","물가의 굵은 버드나무는 가지 끝을 강물에 담그고 있었다."],"role":"bridge","assets":{"land":"web/graphics/campaign-still-act2-2-land.510ca0efed07f18c.webp","port":"web/graphics/campaign-still-act2-2-port.0049465b0b701dc7.webp"}},{"id":"act2-3","duration":16,"alt":"베낀 봉인과 강 건너 읍성의 성벽","motion":"window","beats":["일행은 나루를 등지고 강변 읍성으로 향했다.","강은 그들이 내려가는 길을 따라 같은 쪽으로 흘렀다."],"role":"foreshadow","assets":{"land":"web/graphics/campaign-still-act2-3-land.4ee3c8cca474eb25.webp","port":"web/graphics/campaign-still-act2-3-port.3ea431764f5c3b68.webp"}}],"30":[{"id":"act3-record","duration":16,"alt":"펴 놓은 옛 기록과 이름표 뒤로 보이는 나루","motion":"window","beats":["일행은 강가 바위에 기록과 이송도를 펴 놓았다. 읍성의 연기는 그쳐 있었다.","바람이 종이 끝을 한 장씩 들추었다."],"existing":true,"role":"payoff"},{"id":"act3-2","duration":15,"alt":"옛 운송로에 남은 젖은 나루 말뚝과 닳은 널","motion":"water","beats":["아래쪽 옛 나루에는 닳은 말뚝 몇 개만 남아 있었다.","열세 사람이 거기서 배를 내렸다고 했다. 물은 여전히 그 아래로 흘렀다."],"role":"bridge","assets":{"land":"web/graphics/campaign-still-act3-2-land.5c31e4843e0d9ac0.webp","port":"web/graphics/campaign-still-act3-2-port.9e3fd3a9afe0d72d.webp"}},{"id":"act3-3","duration":16,"alt":"무너진 길 아래로 굽이도는 강과 맞은편 산허리 길","motion":"wind","beats":["하구로 가는 큰길은 끊겨 있었다.","일행은 강줄기를 따라 남은 옛 장례길로 들었다."],"role":"foreshadow","assets":{"land":"web/graphics/campaign-still-act3-3-land.47ace4280225376f.webp","port":"web/graphics/campaign-still-act3-3-port.a98e109d108ecb47.webp"}}],"40":[{"id":"act4-port","duration":13,"alt":"아침 해가 드는 바닷가 벼랑의 망해탑과 돌아오는 돛배들","motion":"water","beats":["망해탑의 불은 아침까지 꺼지지 않았다.","떠돌던 배들이 그 불을 보고 하나씩 돌아왔다."],"existing":true,"role":"payoff"},{"id":"act4-2","duration":15,"alt":"포구에서 안개 속 산등성이를 가리키는 손","motion":"water","beats":["열세 사람 가운데 한 줄이 남았다. 도식의 큰아이였다.","도식은 아이를 놓친 능선을 짚었다. 그곳에서 길이 한 번 접혔다고 했다."],"role":"bridge","assets":{"land":"web/graphics/campaign-still-act4-2-land.b7d0270dbd853e84.webp","port":"web/graphics/campaign-still-act4-2-port.5b69e7b69313f3ae.webp"}},{"id":"act4-3","duration":13,"alt":"진목의 표식 너머에서 맞물리는 두 능선","motion":"wind","beats":["담허는 도식이 짚은 곳 옆에 현묵의 진목 표식을 놓았다.","두 길은 같은 산을 향했다. 일행은 바다를 등지고 그 길에 들었다."],"role":"foreshadow","assets":{"land":"web/graphics/campaign-still-act4-3-land.2b0b222188295026.webp","port":"web/graphics/campaign-still-act4-3-port.5ebb5e4ff705cd0c.webp"}}],"50":[{"id":"act5-1","duration":13,"alt":"검은 협곡 양편에서 끊어진 산줄기","motion":"wind","beats":["일행이 넘은 산줄기는 검은 협곡 한가운데서 끊겼다.","그들이 간신히 건넌 자리는 이제 저 아래로 보이지 않았다."],"role":"payoff","assets":{"land":"web/graphics/campaign-still-act5-1-land.a650546c62c55d14.webp","port":"web/graphics/campaign-still-act5-1-port.198f474a8f1986ad.webp"}},{"id":"act5-2","duration":13,"alt":"돌아본 능선의 빈자리와 자줏빛 안개","motion":"wind","beats":["돌아보니 지나온 길이 사라져 있었다.","방금 넘은 산마저 자줏빛 안개에 묻혀, 남은 길은 건너편 암벽으로 이어졌다."],"role":"bridge","assets":{"land":"web/graphics/campaign-still-act5-2-land.4f5e674d0dfe59ef.webp","port":"web/graphics/campaign-still-act5-2-port.68525f0444cec744.webp"}},{"id":"act5-gate","duration":16,"alt":"청록빛 암벽 사이 석교와 닫힌 무명사 산문","motion":"still","beats":["무명사 산문 앞에 닿자 능선을 훑던 바람이 뚝 끊겼다.","날이 밝기 전, 일행은 암벽과 석교, 옛 종터부터 살피기로 했다."],"existing":true,"role":"foreshadow"}]}};
(function(G){'use strict';
// The normal web build injects the very same still player and CSS used in Act 6.
// Not present in inline/embedded or Workshop builds, whose existing paths stay in place.
const enabled=typeof campaignStillsData!=='undefined'&&!G.HONRO_EMBEDDED;
const sessions=new WeakMap(),seenId='honro-opening-stills-v1';
const hasEnding=stage=>enabled&&!!campaignStillsData.endings[stage];

const reviewedBeatCuts={20:[0,1,1,2],30:[0,0,1,2]};
function prepareSequence(authored,stock){
 const cuts=authored.map(c=>({...c,beats:[...c.beats]}));
 // These lines describe witnessed events. The existing ending provider chooses
 // them from the profile; the art/narration data may not publish those events.
 const distribution=reviewedBeatCuts[stock?.stage];
 if(distribution){
  const ids=stock.rowIds??stock.reviewedRowIds??[],prefix=`EDGE.ACTENDINGS_${stock.stage}_LINES_`;
  for(const [i,line]of stock.lines.entries()){
   const id=ids[i];
   if(typeof line!=='string'||typeof id!=='string'||!id.startsWith(prefix))continue;
   const suffix=id.slice(prefix.length);
   if(!/^[0-3]$/.test(suffix))continue;
   const cut=cuts[distribution[Number(suffix)]];
   if(!cut.beats.includes(line))cut.beats.push(line);
  }
 }
 if(stock?.nextTitle)cuts.at(-1).beats.push(stock.nextTitle);
 let start=0;const beatOffsets=[];
 for(const c of cuts){
  let time=0;
  c.beatEnds=c.beats.map(beat=>{
   beatOffsets.push((start+time)*1000);
   const glyphs=[...beat.replace(/\s/g,'')].length;
   time+=Math.max(6.5,c.duration/c.beats.length,Math.min(11,Math.ceil((2.8+glyphs/9.5)*2)/2));
   return time;
  });
  c.duration=time;
  start+=time;
 }
 return {cuts,beatOffsets,cueAt:ms=>campaignStillsCueAt(cuts,ms)};
}
function close(app){const s=sessions.get(app);if(!s)return false; sessions.delete(app);s.close();s.cancelled?.();return true;}
function open(app,authored,stock,mode,options,finish){
 const t=prepareSequence(authored,stock),stills={};
 for(const c of t.cuts){
  if(c.existing){
   if(!stock?.image)return false;
   stills[c.id]={land:stock.image,port:stock.portraitImage||stock.image};
  }else stills[c.id]=c.assets;
 }
 const player=campaignStillsPlayer(G,{stills},campaignStillsCss,t);
 const s=player.open(app,mode,()=>{sessions.delete(app);finish();},{
  ...options,
  startAt:t.beatOffsets[options.offset]||0,
  leaveOnLastTap:true,
  onCue:cue=>options.onBeat?.(t.cuts.slice(0,cue.index).reduce((n,c)=>n+c.beats.length,0)+cue.beat)
 });
 if(!s)return false;
 s.cancelled=options.onCancel;
 sessions.set(app,s);player.prewarm();player.play(s);return true;
}
function canOpenFresh(app,debugReplay=false){
 if(!enabled||app.screen!=='title'||app.training||app.customMap||app.engine)return false;
 if(debugReplay&&!app.debugMode)return false;
 const p=app.profile,j=p?.honroJourney,version=G.HonroStoryContent?.version;
 if(!p||version==null)return false;
 if(!debugReplay&&(p.honroBattle||p.honroMapStory||p.honroActEnding||p.honroSplitCampaign||j?.story||j?.restStageId||j?.stageId>1||
    Object.values(p.cleared||{}).some(Boolean)||p.lastStage>1))return false;
 const mapSceneId=`map-story-v${version}-0`;
 return debugReplay||!p.seen?.[seenId]&&!p.seen?.[mapSceneId];
}
async function prepareTitleStill(ending){
 if(!enabled)return;
 const cuts=ending?campaignStillsData.endings[ending.stage]:campaignStillsData.opening;
 const orientation=matchMedia('(orientation: portrait)').matches?'port':'land';
 const beat=ending?.stillsVersion===1?ending.stillBeat??0:0;
 let start=0;
 const cut=cuts?.find(row=>(start+=row.beats.length)>beat)??cuts?.at(-1);
 const stock=G.HONRO_ACT_ENDINGS?.[ending?.stage];
 const src=cut?.assets?.[orientation]??(orientation==='port'?stock?.portraitImage||stock?.image:stock?.image);
 if(src){const image=new Image();image.src=src;await image.decode();}
}
function openFresh(app,proceed,{debugReplay=false}={}){
 if(!canOpenFresh(app,debugReplay))return false;
 const p=app.profile,mapSceneId=`map-story-v${G.HonroStoryContent.version}-0`;
 const original=app.screen;app.close();app.cancelInput();app.acc=0;app.screen='act-ending';
 G.HonroCampaignLoader?.ensureStage(1).catch(()=>{});
 const product=G.HonroTopview;
 const ok=open(app,campaignStillsData.opening,null,'opening',{id:'campaign-opening',label:'혼로의 시작',skipLabel:'오프닝',
  onCancel:()=>product?.cancelOpeningRest?.(app,p)},()=>{
  // The prologue replaces the old map scene. The tavern arrival remains pending.
  const seen=p.seen??={};seen[seenId]=true;seen[mapSceneId]=true;
  if(debugReplay)for(const id of ['rest-interlude-v1-1','rest-interlude-v1-1-tavern','rest-arrival-talk-v1-1'])delete seen[id];
  product?.finishOpeningRest?.(app,p);
  app.screen=original;app.persist();proceed();
 });
 if(!ok)app.screen=original;
 else product?.prepareOpeningRest?.(app,p);
 return ok;
}
function showEnding(app,s,d,mode,finish){
 const built=G.HONRO_ACT_ENDINGS?.[s.stage];
 const stock={...d,image:built?.image||d.image,portraitImage:built?.portraitImage||d.portraitImage,stage:s.stage};
 const completion=mode==='completion';
 return open(app,campaignStillsData.endings[s.stage],stock,mode,{
  id:'act-ending',stage:s.stage,label:`${s.stage/10}막 엔딩`,
  backLabel:completion?null:s.debug&&!s.book?'디버그 화면으로 돌아가기':'여정첩으로 돌아가기',
  offset:completion?s.stillBeat:0,
  onBeat:completion?index=>{if(s.stillBeat!==index){s.stillBeat=index;app.persist();}}:null
 },finish);
}
G.HonroCampaignStills={openFresh,canOpenFresh,prepareTitleStill,hasEnding,showEnding,active:app=>sessions.has(app),close};
})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp=id=>'act-ending-v1:'+id;
const neutralContent=id=>G.HonroCampaignStills?.hasEnding(id)&&G.HONRO_ACT_ENDINGS[id]?{...G.HONRO_ACT_ENDINGS[id],lines:[]}:null;
function content(id,profile,prospective=false){
 const reviewed=G.HonroAct23V4ReviewedChapters?.endingContent(profile,id,prospective);
 if(reviewed===null)return (prospective||profile?.cleared?.[id])?neutralContent(id):null;
 return reviewed===undefined?(G.HonroAct23V4Chapter30Reviewed?.endingContent({profile},id,G.HONRO_ACT_ENDINGS[id])??G.HONRO_ACT_ENDINGS[id]):reviewed;
}
// An uncleared debug preview may see neutral new prose, never an unwitnessed row.
const debugContent=(id,profile)=>content(id,profile)??neutralContent(id);
const added=id=>id===40||id===50;
const normal=app=>!app.training&&!app.customMap&&!G.HONRO_EMBEDDED;
// Called by outcome after its exactly-once guard, for first and repeat wins.
// Keep the first argument contract for outcome/report integrations; presentation
// never owns rewards, recruitment, XP, visits or completion.
function prepare(app,b,first){if(!normal(app)||b.honroCustom||b.phase!=='won'||!content(b.honroStage,app.profile,true))return false;const d=content(b.honroStage,app.profile,true);app.profile.honroActEnding={stage:b.honroStage,index:0,...(G.HonroCampaignStills?.hasEnding(b.honroStage)?{stillsVersion:1,stillBeat:0}:{}),...(b.honroJourneyReplay?{journeyReplay:true,replayHub:b.honroJourneyReplayHub??b.honroStage}:{}),...(d.reviewedRevision?{reviewedRevision:d.reviewedRevision,rowIds:d.rowIds}: {})};return true;}
function pending(app){const s=app.profile.honroActEnding;return normal(app)&&s&&content(s.stage,app.profile)&&app.profile.cleared[s.stage]?s:null;}
const current=app=>app.endingGallery||pending(app);
function canReplay(app,id){return normal(app)&&!!content(id,app.profile)&&!!app.profile.cleared[id];}
const debugAllowed=app=>app.debugMode&&!app.training&&!app.customMap&&!G.HONRO_EMBEDDED;
// Journal integration: one small optional button in the selected-place text.
function replayButton(app,id){if(debugAllowed(app)&&debugContent(id,app.profile))return `<button type="button" class="journey-ending-replay" data-action="debug-journal-ending-preview" data-id="${Number(id)}">막 엔딩 미리보기</button>`;return canReplay(app,id)?`<button type="button" class="journey-ending-replay" data-action="act-ending-replay" data-id="${Number(id)}">막 엔딩 다시보기</button>`:'';}
function previewJournal(app,id){
 const selected=app.journeySelection==='end'?G.HonroJourneyContent.ending.stageId:Number(app.journeySelection);
 if(!debugAllowed(app)||!debugContent(id,app.profile)||app.screen!=='journey'||app.dialogue||app.modal.classList.contains('open')||app.endingGallery||selected!==Number(id))return false;
 const book=G.HonroRestJourney.captureBook(app);if(!book)return false;
 // Separate from the settings context: retain the exact journal, including
 // its open records menu, and freeze the App without touching either profile.
 const s=app.endingGallery={stage:Number(id),index:0,book,debug:{screen:'journey',art:app.endingArt,inputAfter:app.endingInputAfter}};
 retainHistory(app,s);return show(app);
}
function debugControls(app){return app.debugMode&&!app.training&&!app.customMap&&!G.HONRO_EMBEDDED?'<section class="debug-ending-preview" aria-labelledby="debug-ending-title"><h3 id="debug-ending-title">막 엔딩 미리보기</h3><p class="menu-note">클리어 여부와 관계없이 감상합니다. 기록과 보상은 바뀌지 않습니다.</p><div class="debug-ending-acts">'+[10,20,30,...[40,50].filter(id=>debugContent(id,app.profile))].map(id=>`<button type="button" data-action="debug-act-ending-preview" data-id="${id}">${id/10}막</button>`).join('')+'</div></section>':'';}
function previewDebug(app,id){
 if(!app.debugMode||app.training||app.customMap||G.HONRO_EMBEDDED||!debugContent(id,app.profile)||app.dialogue||app.endingGallery||app.settingsPage!=='debug'||app.modalKind!=='settings-dialog'||!app.modal.classList.contains('open'))return false;
 // Retain the live DOM/engine and settings, without stopBattle, persist or a
 // remount. The App frame is suspended until this temporary viewer returns.
 const body=app.modal.querySelector('.menu-body');
 const debug={nodes:[...app.root.childNodes],screen:app.screen,focus:document.activeElement,body,scroll:body?.scrollTop||0,art:app.endingArt,inputAfter:app.endingInputAfter};
 const s=app.endingGallery={stage:Number(id),index:0,debug};
 retainHistory(app,s);return show(app);
}
function retainHistory(app,s){if(G.history?.pushState){s.historyToken='ending:'+performance.now();G.history.pushState({...G.history.state,honroEndingGallery:s.historyToken},'');s.onBack=()=>finishGallery(app);G.addEventListener('popstate',s.onBack);}}
function replay(app,id){if(app.screen!=='journey'||app.dialogue||app.modal.classList.contains('open')||app.endingGallery||!canReplay(app,id))return false;
 const book=G.HonroRestJourney.captureBook(app);if(!book)return false;
 // Deliberately memory-only. Reload/navigation drops the gallery and resumes
 // the untouched campaign save. Browser Back returns the retained journal DOM.
 const s=app.endingGallery={stage:Number(id),index:0,book};
 retainHistory(app,s);
 return show(app);
}
function finishGallery(app){const s=app.endingGallery;if(!s)return false;
 G.HonroCampaignStills?.close(app);delete app.endingGallery;if(s.onBack)G.removeEventListener('popstate',s.onBack);
 if(s.book)G.HonroRestJourney.restoreBook(app,s.book);
 if(s.debug){const d=s.debug;if(!s.book){app.root.replaceChildren(...d.nodes);app.screen=d.screen;app.modal.classList.add('open');if(d.body)d.body.scrollTop=d.scroll;d.focus?.focus?.({preventScroll:true});app.refreshFullscreen();}app.endingArt=d.art;app.endingInputAfter=d.inputAfter;app.prev=performance.now();}
 if(s.historyToken&&G.history?.state?.honroEndingGallery===s.historyToken)G.history.back();
 return true;
}
// At most two orientations per ending, shared by preloading and display. No
// requests are made until outcome/show; profile and saved cut remain untouched.
const orientation=G.matchMedia?.('(orientation: portrait)'),artCache=new Map();
const source=d=>orientation?.matches&&d.portraitImage?d.portraitImage:d.image;
function loadArt(src){
 if(artCache.has(src))return artCache.get(src);
 const img=new Image();img.decoding='async';
 const record={src,img,ready:new Promise(resolve=>{img.onload=async()=>{try{await img.decode?.();}catch(_){}resolve(true);};img.onerror=()=>resolve(false);})};
 artCache.set(src,record);img.src=src;return record;
}
function preload(app,id){const d=content(id,app.profile);if(!d)return;return app.endingArt={id,...loadArt(source(d))};}
async function displayArt(node,d){
 const src=source(d),revision=(node.artRevision||0)+1;node.artRevision=revision;
 let record=loadArt(src),ok=await record.ready;
 if(!node.isConnected||node.artRevision!==revision)return;
 // A failed portrait may fall back to its original landscape; both failing
 // still leave readable text on the reserved, full-screen dark surface.
 if(!ok&&src!==d.image){record=loadArt(d.image);ok=await record.ready;}
 if(!node.isConnected||node.artRevision!==revision)return;
 const image=node.querySelector('img');image.hidden=!ok;
 if(ok){node.dataset.art=record.src===d.portraitImage?'portrait':'landscape';if(image.getAttribute('src')!==record.src)image.src=record.src;}
}
orientation?.addEventListener('change',()=>{const node=document.getElementById('act-ending'),d=node&&content(node.dataset.stage,G.HonroApp?.profile);if(d&&!node.dataset.campaignStills)displayArt(node,d);});
function show(app){const s=current(app);if(!s)return false;const gallery=!!app.endingGallery;
 if(G.HonroCampaignStills?.active(app))return true;
 const d=s.debug?debugContent(s.stage,app.profile):content(s.stage,app.profile);if(!d)return false;
 const enhanced=(gallery||s.stillsVersion===1)&&G.HonroCampaignStills?.hasEnding(s.stage);
 if(enhanced){
  if(s.debug)app.modal.classList.remove('open');else{app.close();app.cancelInput();app.dialogue=null;app.acc=0;}
  app.screen='act-ending';
  if(d.reviewedRevision&&JSON.stringify(s.rowIds||[])!==JSON.stringify(d.rowIds)){s.stillBeat=0;s.rowIds=d.rowIds;s.reviewedRevision=d.reviewedRevision;}
  const mode=s.debug?(s.book?'debug-journal':'debug'):gallery?'gallery':'completion';
  if(G.HonroCampaignStills.showEnding(app,s,d,mode,()=>finishCompletion(app,s)))return true;
 }
 if(s.debug)app.modal.classList.remove('open');else{app.close();app.cancelInput();app.dialogue=null;app.acc=0;}app.screen='act-ending';app.endingInputAfter=performance.now()+350;preload(app,s.stage);
 let node=document.getElementById('act-ending');if(!node){app.root.innerHTML='<main id="act-ending" class="act-ending" tabindex="0" aria-label="막 끝 장면 · 화면 또는 Enter, Space로 계속"><img class="act-ending-art" alt=""><div class="act-ending-shade"></div><p class="act-ending-copy" aria-live="polite"></p></main>';node=document.getElementById('act-ending');
  // pointerup is the sole pointer advance. Its compatibility click is consumed;
  // keyboard/assistive clicks (detail=0) remain supported. A down must start here.
  let down=null;node.addEventListener('pointerdown',e=>{if(e.target.closest('[data-ending-return]')){down=null;return;}e.preventDefault();e.stopPropagation();if(e.isPrimary!==false)down={id:e.pointerId,at:performance.now()};});
  node.addEventListener('pointercancel',()=>{down=null;});
  node.addEventListener('pointerup',e=>{if(e.target.closest('[data-ending-return]'))return;e.preventDefault();e.stopPropagation();const valid=down?.id===e.pointerId&&down.at>=app.endingInputAfter;down=null;if(valid)next(app);});
  node.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(e.target.closest('[data-ending-return]'))finishGallery(app);else if(e.detail===0)next(app);});
  node.addEventListener('keydown',e=>{e.stopPropagation();if(e.code==='Escape'&&app.endingGallery){e.preventDefault();finishGallery(app);return;}if(e.target.closest('[data-ending-return]'))return;if(['Space','Enter'].includes(e.code)){e.preventDefault();if(!e.repeat)next(app);}});
 }
 const destination=s.debug&&!s.book?'디버그 화면':'여정첩';node.dataset.mode=s.debug?(s.book?'debug-journal':'debug'):gallery?'gallery':'completion';if(gallery&&!node.querySelector('[data-ending-return]'))node.insertAdjacentHTML('beforeend',`<button type="button" class="act-ending-return" data-ending-return>${destination}으로 돌아가기</button>`);
 if(d.reviewedRevision&&JSON.stringify(s.rowIds||[])!==JSON.stringify(d.rowIds)){s.index=0;s.rowIds=d.rowIds;s.reviewedRevision=d.reviewedRevision;}const title=s.index>=d.lines.length;node.dataset.stage=s.stage;node.dataset.cut=title?'title':s.index+1;node.classList.toggle('act-ending-title',title);displayArt(node,d);
 const text=node.querySelector('p');text.innerHTML=title?`${esc(d.nextTitle)}${gallery?`<small>화면을 누르면 ${destination}으로 돌아갑니다</small>`:(s.stage===30&&G.HONRO_CONTENT.stages.length===30||added(s.stage)&&G.HONRO_CONTENT.stages.at(-1)?.id===s.stage)&&G.HONRO_CONTENT.nextAct?.available===false?'<small>다음 여정 · 준비 중</small>':''}`:esc(d.lines[s.index]);text.classList.remove('cut-fade');void text.offsetWidth;text.classList.add('cut-fade');node.focus({preventScroll:true});if(!gallery)app.persist();return true;
}
function next(app){const s=current(app);if(G.HonroCampaignStills?.active(app)||!s||app.screen!=='act-ending'||performance.now()<app.endingInputAfter)return false;app.endingInputAfter=performance.now()+240;const d=content(s.stage,app.profile);if(s.index<d.lines.length){s.index++;show(app);return true;}
 return finishCompletion(app,s);
}
function finishCompletion(app,s){
 if(app.endingGallery)return finishGallery(app);
 if(pending(app)!==s)return false;
 // Clear pending and mark seen in one profile save, before entering the rest.
 // Continuing/reloading this presentation never calls the reward/recruit path.
 app.profile.seen[stamp(s.stage)]=true;delete app.profile.honroActEnding;app.engine=null;app.done=true;app.debugRestStage=null;app.profile.honroBattle=null;
 // The chapter rest resolves any older pending handoff after the ending is saved.
 app.persist();
 if(s.journeyReplay){
  const id=s.replayHub??s.stage;
  if(G.HonroRestJourney.resolveDestination(app,id).restStageId)G.HonroRestJourney.enterRest(app,id);
  else G.HonroRestJourney.showBook(app,s.stage);
  return true;
 }
 app.showRest();return true;
}
G.HonroActEndings={prepare,pending,preload,show,next,canReplay,replayButton,replay,finishGallery,debugControls,previewDebug,previewJournal};
})(globalThis);
;await yieldIfNeeded();(function(G){'use strict';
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
;await yieldIfNeeded();(()=>{"use strict";(function(G){"use strict";const GATE="#8fe6cf",LINK="#f2d48c";function destinations(app){const e=app?.engine,b=e?.b,u=e?.active;if(!b||!u||u.side!==0||u.dead||!e.grounded?.(u))return[];let list=[];try{list=G.HonroInteractions?.candidates(app)||[]}catch{return[]}const out=[];for(const v of list){if(!v.ok)continue;const m=v.marker;if(m.action==="skillGate"){const to=(b.stakes||[]).find(z=>z.skill==="M09"&&z.side===u.side&&z.id!==+String(m.id).replace("skillGate-","")&&(z.expires===undefined||z.expires>b.round));if(to)out.push({x:to.x,y:to.y,color:GATE})}else{const link=b.honroMap?.act5?.links?.find(l=>l.id===m.id),to=link?.to||m.to;if(to&&Number.isFinite(to.x)&&Number.isFinite(to.y))out.push({x:to.x,y:to.y,color:LINK})}}return out}function draw(c,scene,u,d){const z=Math.max(.12,scene.scale||1),a={x:u.x,y:u.y-u.h*.5},q={x:d.x,y:d.y-34};const span=Math.hypot(q.x-a.x,q.y-a.y);if(span<40)return;const lift=Math.min(260,span*.28),m={x:(a.x+q.x)/2,y:Math.min(a.y,q.y)-lift};const t=scene.time||performance.now()/1e3,base=c.globalAlpha;c.save();c.lineCap="round";c.lineJoin="round";const path=()=>{c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo(m.x,m.y,q.x,q.y)};c.globalAlpha=base*.55;c.strokeStyle="#0b1418";c.lineWidth=5.2/z;c.setLineDash([]);path();c.stroke();c.globalAlpha=base*.95;c.strokeStyle=d.color;c.lineWidth=2.6/z;c.setLineDash([13/z,6/z,2.5/z,6/z]);c.lineDashOffset=-(t*38%27.5)/z;path();c.stroke();c.setLineDash([]);c.globalAlpha=base*.9;c.lineWidth=2.2/z;c.beginPath();c.ellipse(d.x,d.y-4,24/z+10,8/z+4,0,0,Math.PI*2);c.stroke();const ang=Math.atan2(q.y-m.y,q.x-m.x),s=11/z;c.fillStyle=d.color;c.beginPath();c.moveTo(q.x,q.y);c.lineTo(q.x-Math.cos(ang-.45)*s,q.y-Math.sin(ang-.45)*s);c.lineTo(q.x-Math.cos(ang+.45)*s,q.y-Math.sin(ang+.45)*s);c.closePath();c.fill();c.restore()}function drawGuides(c,scene,engine){try{const app=G.HonroApp,active=engine?.active;if(app?.engine!==engine||!active)return;c.save();c.globalAlpha*=.62;for(const d of destinations(app))draw(c,scene,active,d);c.restore()}catch{}}G.HonroLinkGuide={version:2,destinations:destinations,draw:drawGuides}})(globalThis)})();await yieldIfNeeded();(()=>{"use strict";(function(G){"use strict";const portraitViews=new WeakMap;const portraitOpen=a=>portraitViews.get(a)?.open&&a.modal.classList.contains("open")&&a.modalKind==="unit-portrait";const player=u=>u?.side===0&&!u.summoned;const eligible=u=>u&&!u.eaterCapturedBy&&(player(u)||!u.dead&&(u.side===1||u.side===2||u.summoned));const available=a=>a.screen==="battle"&&a.engine&&a.scene&&!a.dialogue&&!a.done&&!a.modal.classList.contains("open");const clamp=(v,min,max)=>Math.max(min,Math.min(Math.max(min,max),v));const S=G.HonroScene.prototype;function description(u,b){if(u.honroObjectiveTarget)return[G.HonroQuestTargets.blocker(b,u),"파괴 목표 · 이동하거나 공격하지 않습니다. 동행은 통과할 수 있으며 체력을 모두 깎으면 목표가 진행됩니다."].filter(Boolean).join(" ");if(u.summonKind==="eater")return`${b?b.units.filter(v=>v.eaterCapturedBy===u.id&&!v.dead&&v.hp>0).length:u.eaterCaptureCount||0}명 포획 · 남은 ${Math.max(0,(u.summonExpires??b?.round??0)-(b?.round??0)+1)}적 턴. 자체 행동 없이 아군에게 잃은 HP를 포획 적 각각에게 전달하며, 죽거나 수명이 끝나면 생존자를 방출합니다.`;const identity=u.honroAct3Fiend&&G.HonroWorld.archetypes[u.honroVariant]?.intent;if(identity)return identity+(u.intent&&u.intent!==identity?" · "+u.intent:"");return u.intent||G.HonroWorld.archetypes[u.honroType]?.intent||(u.summoned?"소환자를 도와 동맹군 턴에 행동합니다.":u.allyRole==="civilian"?"전투에 휘말린 동행인. 안전하게 호위해야 합니다.":"함께 적을 상대하는 동행입니다.")}S.unitOutline=function(c,u){if(u.id!==this.hoverUnitId&&u.id!==this.inspectUnitId)return;if(G.HonroAct4CoastArt?.wreckPresentation?.(this.battle,u)){const shape=G.HonroApp.engine.damageGeometry(u);c.save();c.strokeStyle="#eed1ae";c.globalAlpha=.88;c.lineWidth=2/this.scale;for(const ps of shape.polygons){c.beginPath();ps.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.stroke()}c.restore();return}const visualHeight=G.HonroPartyPresentationHeight?.(u)??u.h,size=visualHeight*3,ratio=Math.min(2,512/size),pad=8/this.scale;const width=Math.ceil((size+pad*2)*ratio),height=Math.ceil((visualHeight*2+pad*2)*ratio);this.outlineMask??=document.createElement("canvas");this.outlineEdge??=document.createElement("canvas");const mask=this.outlineMask,edge=this.outlineEdge;for(const cv of[mask,edge]){if(cv.width!==width)cv.width=width;if(cv.height!==height)cv.height=height}const m=mask.getContext("2d"),o=edge.getContext("2d"),left=u.x-size/2-pad,top=u.y-visualHeight*1.5-pad;m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,width,height);m.setTransform(ratio,0,0,ratio,-left*ratio,-top*ratio);this.unitBody(m,u);m.setTransform(1,0,0,1,0,0);m.globalCompositeOperation="source-in";m.fillStyle=u.side===1?"#eed1ae":"#c8e4cf";m.fillRect(0,0,width,height);m.globalCompositeOperation="source-over";o.clearRect(0,0,width,height);const r=2*ratio/this.scale;for(let i=0;i<8;i++)o.drawImage(mask,Math.cos(i*Math.PI/4)*r,Math.sin(i*Math.PI/4)*r);o.globalCompositeOperation="destination-out";o.drawImage(mask,0,0);o.globalCompositeOperation="source-over";c.save();c.globalAlpha=.88;c.drawImage(edge,left,top,width/ratio,height/ratio);c.restore()};function pick(a,p,touch=false){if(!available(a))return null;const scene=a.scene,w=scene.world(p.x,p.y),padding=(touch?12:4)/scene.scale;return a.engine.b.units.filter(u=>!u.dead&&eligible(u)&&(!G.HonroAct2||G.HonroAct2.visible(a.engine.b,u))).map(u=>{if(G.HonroAct4CoastArt?.wreckPresentation?.(a.engine.b,u)){const distance=a.engine.damageDistance(u,w);return{u:u,d:distance<=padding?distance/Math.max(.001,padding):Infinity,material:true}}const visualHeight=G.HonroPartyPresentationHeight?.(u)??u.h,half=Math.max(u.r,u.h*.24)+padding,cy=u.y-visualHeight*.5,hh=visualHeight*.55+padding;return{u:u,d:Math.pow((w.x-u.x)/half,2)+Math.pow((w.y-cy)/hh,2)}}).filter(x=>x.d<=1).sort((a,b)=>Number(!!a.material)-Number(!!b.material)||a.d-b.d)[0]?.u||null}function close(a){if(portraitOpen(a)){a.close();return}if(!a.scene)return;a.scene.inspectUnitId=null;const el=document.getElementById("unit-info");if(el){el.hidden=true;G.HonroPortraits?.release(el)}const v=portraitViews.get(a);if(v)v.visible=false}function portraitAsset(a,u){if(u.summoned||u.honroVisualOnly||u.eaterCapturedBy)return null;const options={portraitExpression:u.portraitExpression||"base"};return G.HonroPortraits?.approved(u,u.cls,options)||G.HonroNPCPortraits?.forUnit(a,u,options)||null}function portraitClosed(a){const v=portraitViews.get(a);if(!v?.open)return;v.open=false;a.modal.classList.remove("unit-portrait-open");a.modal.removeEventListener("click",v.backdrop);G.HonroPortraits.release(v.viewer);v.viewer.remove()}function expandPortrait(a){const v=portraitViews.get(a);if(!v?.asset||!available(a)||document.getElementById("unit-info")?.hidden)return;if(!v.viewer){const node=document.createElement("section");node.className="dialog unit-portrait-dialog";node.setAttribute("role","dialog");node.setAttribute("aria-modal","true");node.setAttribute("aria-labelledby","unit-portrait-title");node.innerHTML='<header><h2 id="unit-portrait-title"></h2><button type="button" aria-label="초상화 확대 닫기">닫기</button></header><div class="unit-portrait-image"><canvas></canvas></div>';v.viewer=node;node.querySelector("button").onclick=e=>{e.stopPropagation();a.close()};node.addEventListener("keydown",e=>{e.stopPropagation();if(e.code==="Escape"){e.preventDefault();a.close()}else if(e.code==="Tab"){e.preventDefault();node.querySelector("button").focus()}});node.addEventListener("keyup",e=>e.stopPropagation())}v.backdrop??=e=>{if(e.target===a.modal){e.stopPropagation();a.close()}};a.modal.addEventListener("click",v.backdrop);v.open=true;a.cancelInput();a.modalKind="unit-portrait";a.modalReturnFocus=v.button;a.modal.replaceChildren(v.viewer);a.modal.classList.add("open","unit-portrait-open");v.viewer.querySelector("h2").textContent=v.unit.name;const canvas=v.viewer.querySelector("canvas"),scale=Math.min(1,1e3/v.asset.height),width=Math.round(v.asset.width*scale),height=Math.round(v.asset.height*scale);if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;G.HonroPortraits.draw(canvas,v.unit,v.unit.cls,{npcAsset:v.asset,framing:"full",reopen:true});a.updateAudio();v.viewer.querySelector("button").focus({preventScroll:true})}function portrait(a,u,el){if(!G.HonroPortraits)return;const button=el.querySelector(".unit-info-portrait"),asset=portraitAsset(a,u);let v=portraitViews.get(a);if(!v){v={button:button,open:false};portraitViews.set(a,v);button.onclick=e=>{e.stopPropagation();expandPortrait(a)}}const key=asset?[u.id,asset.src,asset.revision,asset.expression].join("|"):"";button.hidden=!asset;el.classList.toggle("has-unit-portrait",!!asset);if(v.key===key&&v.visible)return;G.HonroPortraits.release(button);v.key=key;v.asset=asset;v.unit=u;v.visible=true;if(asset){button.setAttribute("aria-label",`${u.name} 초상화 크게 보기`);G.HonroPortraits.draw(button.querySelector("canvas"),u,u.cls,{npcAsset:asset,framing:"bust",reopen:true})}}function hover(a,p){if(!a.scene)return;a.scene.inspectPointer=p;const u=p&&pick(a,p);a.scene.hoverUnitId=u?.id||null;a.scene.canvas.style.cursor=u?"pointer":""}function bind(a){const previous=portraitViews.get(a);if(previous){if(previous.open)a.close();G.HonroPortraits?.release(previous.button);portraitViews.delete(a)}const el=document.createElement("aside");el.id="unit-info";el.className="unit-info";el.hidden=true;el.setAttribute("aria-label","대상 정보");el.innerHTML='<button class="unit-info-close" type="button" aria-label="대상 정보 닫기">'+G.HonroFA.icon("xmark","",14)+'</button><div class="unit-info-heading"><button class="unit-info-portrait" type="button" aria-haspopup="dialog" hidden><canvas width="120" height="144"></canvas></button><div><div class="unit-info-side"></div><h3></h3></div></div><div class="unit-info-health" role="meter" aria-label="체력"><i></i><span></span></div><div class="unit-info-progress" hidden><div class="unit-info-xp-label"></div><div class="unit-info-xp" role="progressbar" aria-label="경험치" aria-valuemin="0" aria-valuemax="100"><i></i></div><div class="unit-info-xp-detail"></div><div class="unit-info-xp-policy"></div></div><div class="unit-info-existence"></div><p class="unit-info-desc"></p><div class="unit-info-skills"></div><div class="unit-info-status"></div><p class="unit-info-reason status-reason" hidden></p>';a.scene.canvas.parentElement.append(el);el.querySelector(".unit-info-close").onclick=()=>close(a);for(const type of["keydown","keyup"])el.addEventListener(type,e=>{if(["Space","Enter"].includes(e.code))e.stopPropagation()});const cv=a.scene.canvas;cv.addEventListener("pointermove",e=>{if(e.pointerType==="touch"||a.contacts.size){hover(a,null);return}const r=cv.getBoundingClientRect();hover(a,{x:e.clientX-r.left,y:e.clientY-r.top})});cv.addEventListener("pointerleave",()=>hover(a,null));cv.addEventListener("pointercancel",()=>{hover(a,null);close(a)})}function show(a,u){if(portraitOpen(a))a.close();if(!available(a)||!eligible(u)||G.HonroAct2&&!G.HonroAct2.visible(a.engine.b,u))return false;a.scene.inspectUnitId=u.id;tick(a);return true}function tap(a,p,touch){const u=pick(a,p,touch);if(!u){close(a);return false}if(player(u))a.selectHero(u.id);return show(a,u)}function tick(a){const scene=a.scene,el=document.getElementById("unit-info");if(!scene||!el)return;if(portraitOpen(a)){if(a.screen!=="battle"||a.dialogue||a.done){a.close();close(a)}return}if(!available(a)){close(a);hover(a,null);return}if(scene.inspectPointer)hover(a,scene.inspectPointer);const u=a.engine.unit(scene.inspectUnitId);if(!eligible(u)||G.HonroAct2&&!G.HonroAct2.visible(a.engine.b,u)){close(a);return}portrait(a,u,el);const boundBody=G.HonroNarrativeRevision?.bodyBound(a.engine.b,u);el.hidden=false;el.dataset.unitId=u.id;el.dataset.side=boundBody?"ally":u.side===1?"enemy":"ally";const side=boundBody?"주박을 붙들고 있는 사람":player(u)?"동행"+(u.dead?" · 전투불능":u.acted?" · 행동 완료":""):u.side===1?u.honroObjectiveTarget?"적군 · 파괴 목표":"적군":u.summoned?"동맹군 · 소환귀":"동맹군";const C=G.HONRO_CORE,hero=player(u)&&a.engine.b.heroes?.[u.cls],level=hero?C.levelOf(hero):u.level||1;const skills=(u.loadout||[]).map(id=>G.HONRO_CORE.SKILLS[id]).filter(s=>s&&!s.passive).slice(0,2);const text=(selector,value)=>{const n=el.querySelector(selector);if(n.textContent!==value)n.textContent=value};const bossKind=u.honroAct2Boss?"2막 우두머리":u.honroFinalBoss?"최종 우두머리":u.honroMidboss?"중간 우두머리":u.boss?"우두머리":"";el.dataset.rank=!boundBody&&bossKind?"boss":!boundBody&&u.elite?"elite":"normal";text(".unit-info-side",`${side}${boundBody?"":bossKind?" · "+bossKind:u.elite?" · 정예":""}`);text("h3",boundBody?u.name:`${u.name} · ${player(u)?"경지 ":"Lv. "}${level}`);text(".unit-info-health span",`${Math.ceil(u.hp)} / ${Math.ceil(u.maxHp)}`);const health=el.querySelector(".unit-info-health");health.hidden=!!boundBody;health.setAttribute("aria-valuemin","0");health.setAttribute("aria-valuemax",u.maxHp);health.setAttribute("aria-valuenow",Math.ceil(u.hp));health.querySelector("i").style.width=clamp(u.hp/u.maxHp*100,0,100)+"%";const progress=el.querySelector(".unit-info-progress");progress.hidden=!hero;if(hero){const fraction=clamp(C.xpFraction(hero),0,1),percent=Math.round(fraction*100),maxed=level>=C.MAX_LEVEL,xp=el.querySelector(".unit-info-xp");text(".unit-info-xp-label",maxed?"경험치 · 최대 경지":`경험치 · ${percent}%`);text(".unit-info-xp-detail",maxed?`경지 ${level} · 성장 완료`:`${(hero.xp-C.xpAtLevel(level)).toLocaleString()} / ${C.xpToNext(level).toLocaleString()} XP`);const b=a.engine.b,contribution=b.honroGrowth?.ledger?.stages?.[b.honroStage]?.contribution;text(".unit-info-xp-policy",b.mode!=="campaign"||b.honroCustom?"훈련·사용자 전투는 경험치 없음":contribution?.version===4?contribution.rewardBalance===1?"동행 공통 20% · 피해·유효 지원·목표 기여 80%":"피해·유효 지원·목표 기여에 따라 개별 성장":"이 장은 기존 성장 방식 유지");xp.querySelector("i").style.width=fraction*100+"%";xp.setAttribute("aria-valuenow",String(percent));xp.setAttribute("aria-valuetext",maxed?`경지 ${level} · 최대 경지`:`경지 ${level} · 경험치 ${percent}%`)}const existence=el.querySelector(".unit-info-existence"),response=G.HONRO_CORE.effectiveDefenseForUnit(u),key=[u.id,response.form,response.qi,response.soul].join(":");if(existence.dataset.key!==key){existence.innerHTML=G.HONRO_CORE.existenceDefenseView(u);existence.dataset.key=key}existence.hidden=!!boundBody;text(".unit-info-desc",boundBody?"소단의 몸을 공격하지 마세요. 사람과 떨어진 바깥 붉은 주박을 겨누세요.":description(u,a.engine.b));text(".unit-info-skills",!boundBody&&skills.length?"주요 기예 · "+skills.map(s=>s.name+(a.engine.b.honroMonsterEffectsRevision===1&&u.honroMonsterEffectSkill===s.id&&s.enemyEffectDesc?" · "+s.enemyEffectDesc:"")).join(" / "):"");const states=G.HonroCombatStatus.effects(a.engine.b,u);text(".unit-info-status",states.join(" · ")||(player(u)?"적용 중인 상태가 없습니다.":""));const actionReason=el.querySelector(".unit-info-reason");actionReason.hidden=!player(u);if(player(u))text(".unit-info-reason",G.HonroCombatStatus.reason(a.engine,u,u.id===a.engine.b.active?C.SKILLS[a.selected]:undefined));const r=scene.canvas.getBoundingClientRect(),hud=document.querySelector(".honro-compact-hud")?.getBoundingClientRect();const bottom=Math.min(r.bottom,hud?.top??innerHeight)-10,top=Math.max(76,r.top+8);el.style.maxHeight=Math.max(90,bottom-top)+"px";const presentation=G.HonroAct4CoastArt?.wreckPresentation?.(a.engine.b,u),anchor=presentation?.bar,rect=el.getBoundingClientRect(),x=r.left+r.width/2+((anchor?.x??u.x)-scene.x)*scene.scale,y=r.top+r.height/2+((anchor?.y??u.y-(G.HonroPartyPresentationHeight?.(u)??u.h))-scene.y)*scene.scale,offset=anchor?18:Math.max(18,u.r*scene.scale);let left=x+offset+12;if(left+rect.width>innerWidth-12)left=x-rect.width-offset-12;el.style.left=(innerWidth<=600?(innerWidth-rect.width)/2:clamp(left,12,innerWidth-rect.width-12))+"px";el.style.top=(innerWidth<=600?Math.max(top,bottom-rect.height):clamp(y,top,bottom-rect.height))+"px"}document.addEventListener("pointerdown",e=>{const a=G.HonroApp;if(!a?.scene)return;if(portraitOpen(a)&&a.modal.contains(e.target))return;if(!e.target.closest("#unit-info,#battlecanvas"))close(a)});G.HonroUnitInfo={bind:bind,pick:pick,show:show,tap:tap,hover:hover,close:close,tick:tick,description:description,portraitAsset:portraitAsset,portraitClosed:portraitClosed}})(globalThis)})();await yieldIfNeeded();
