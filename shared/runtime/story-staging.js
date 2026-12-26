(function(G){'use strict';
// A small presentation sequence on the existing Story lock and actor boundary.
// No combat clock, pathfinder, second frame loop, or parallel save cursor.
const clone=x=>JSON.parse(JSON.stringify(x)),registry=new Map(),ID='act1-sodan-first-receiver-v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function state(b){const s=b.honroStaging??={version:1};s.once??={};s.hidden??={};return s;}
function actor(b,id){return b.honroConvoyActors?.find(u=>u.id===id)||b.units.find(u=>u.id===id)||b.units.find(u=>u.side===0&&!u.summoned&&u.cls===id)||G.HonroStage19Farewell?.actor(b,id)||null;}
function alive(u){return !!u&&!u.dead&&u.hp>0;}
function point(b,p,context={}){
 if(!p)return null;let q;
 if(p.actor){const id=p.actor==='$spirit'?context.spirit:p.actor,u=actor(b,id)||b.honroStaging?.hidden?.[id];if(alive(u))q={x:u.x,y:u.y-(p.feet?0:u.h*.5)};}
 else if(p.origin)q=context.origins?.[p.origin];
 else if(p.between){const points=p.between.map(id=>point(b,{actor:id},context)).filter(Boolean);if(points.length)q={x:points.reduce((n,v)=>n+v.x,0)/points.length,y:points.reduce((n,v)=>n+v.y,0)/points.length,spanX:Math.max(...points.map(p=>p.x))-Math.min(...points.map(p=>p.x)),spanY:Math.max(...points.map(p=>p.y))-Math.min(...points.map(p=>p.y))};}
 else if(p.markers){const points=p.markers.map(id=>point(b,{marker:id},context)).filter(Boolean);if(points.length)q={x:points.reduce((n,v)=>n+v.x,0)/points.length,y:points.reduce((n,v)=>n+v.y,0)/points.length,spanX:Math.max(...points.map(v=>v.x))-Math.min(...points.map(v=>v.x)),spanY:Math.max(...points.map(v=>v.y))-Math.min(...points.map(v=>v.y))};}
 else if(p.anchor)q=b.honroMapAnchors?.[p.anchor];
 else if(p.marker)q=b.honroMarkers?.find(m=>m.id===(p.marker==='$trigger'?context.marker:p.marker));
 else if(p.site)q=G.HonroTopview?.storySite?.(p.site);
 else if(Number.isFinite(p.x)&&Number.isFinite(p.y))q=p;
 return q&&Number.isFinite(q.x)&&Number.isFinite(q.y)?{...q,x:q.x+(p.dx||0),y:q.y+(p.dy||0)}:null;
}
function register(d){if(!d?.id||!Array.isArray(d.steps)||d.steps.at(-1)?.type!=='dialogue'||d.steps.slice(0,-1).some(s=>!['move','place','look','fx','field-evidence'].includes(s.type)))throw Error('A staged scene needs visual steps followed by dialogue');registry.set(d.id,clone(d));}
function list(){return [...registry.values()].map(clone);}
function describe(id){const d=registry.get(id);return d?clone(d):null;}
function prepareFresh(b){
 if(b.honroCustom)return;
 const s=state(b);s.cinematic=2;
 // Opt in only when building a new battle. Existing saves must not acquire a
 // newly authored outcome motion merely because they already have scene state.
 const outcomeScenes=[...registry.values()].filter(d=>d.stage===b.honroStage&&d.on==='outcome'&&d.freshOnly).map(d=>d.id);if(outcomeScenes.length)s.outcomeScenes=outcomeScenes;
 const c=G.HonroStoryDirection?.cast[b.honroStage],id=b.honroStage===9?'npc-sodan':c?.actor;if(!id)return;const u=actor(b,id);if(!u)return;
 // Hidden cast is outside the engine roster, so it cannot leak via minimap,
 // hover, damage/collision, AI selection or speaker focus before its entrance.
 // Retained cast still receives the Engine's normal non-player skill mapping.
 G.HONRO_CORE.migrateEnemySkills(u);
 const placed=G.HonroTerrain.place(b,u,{x:u.x,y:u.y,flying:false,maxDistance:16,clearance:0});if(placed)Object.assign(u,placed);
 s.hidden[u.id]=u;b.units=b.units.filter(v=>v!==u);if(b.honroStage===9)s.entrance=ID;
}
function reveal(b,id){const s=state(b);let u=actor(b,id);if(u)return u;u=s.hidden[id];if(!alive(u))return null;G.HONRO_CORE.migrateEnemySkills(u);b.units.push(u);delete s.hidden[id];return u;}
function matchesSplit(b,d){return !d.requireSplit||b.honroSplit?.version===(d.requireSplit===true?1:d.requireSplit);}
function definition(b,id){return (!b?.honroNarrativeRevision&&id===ID?G.HONRO_NARRATIVE_V0?.firstReceiverScene:null)||(!G.HonroNarrativeCatalogue.active(b)?G.HONRO_NARRATIVE_COMPAT.staging?.find(d=>d.id===id):null)||registry.get(id);}
function request(app,id,context={}){
 const b=app.engine?.b,d=definition(b,id);if(!b||!d||d.stage&&d.stage!==b.honroStage||!matchesSplit(b,d)||!G.HonroStory)return false;
 const s=state(b);if(s.once[id])return false;s.once[id]='queued';
 G.HonroStory.queue(app,[['서술',d.title,{storyId:id,storyTitle:d.title,stagingRequest:{id,context:clone(context)}}]]);return true;
}
function receiver(app,m){const b=app.engine.b;if(b.honroStaging?.entrance===ID&&b.honroState.receivers===1)return request(app,ID,{marker:m.id});return false;}
function opening(app,lines,options){
 const b=app.engine?.b;if(options.staging)return{lines,options};let r=lines[0]?.[2]?.stagingRequest;
 if(!r&&options.after==='outcome'&&options.index===undefined&&b?.honroStaging?.version===1){const d=[...registry.values()].find(d=>d.on==='outcome'&&d.stage===b.honroStage&&(!d.freshOnly||b.honroStaging.outcomeScenes?.includes(d.id))&&(!d.requireSplit||b.honroSplit?.version===(d.requireSplit===true?1:d.requireSplit))&&!state(b).once[d.id]);if(d)r={id:d.id,context:{}};}
 if(!r)return{lines,options};
 const def=definition(b,r.id);if(!def||!b||def.stage&&def.stage!==b.honroStage||!matchesSplit(b,def)||state(b).once[r.id]==='done')return{lines:[],options};
 state(b).once[r.id]='running';
 const staging={id:def.id,steps:clone(def.steps),context:clone(r.context||{}),cursor:0,elapsed:0,applied:{},results:{},position:def.position||'before',waitForDialogue:def.position==='after',complete:def.position==='after'};
 const dialogue=def.steps.filter(s=>s.type==='dialogue').flatMap(s=>s.lines||lines).map(([who,text,meta={}])=>[who,text,{storyId:def.id,storyTitle:def.title,...meta,stagingScene:def.id}]);
 return{lines:dialogue,options:{...options,title:def.title,staging}};
}
function directed(app,lines,options){
 const d=G.HonroStoryDirection?.build(app,lines,options);if(!d)return{lines,options};
 if(G.HonroTopview?.cutscenes?.authored(app,lines,options)){
  // A card owns the picture; who comes, goes and where they stand stays with the row.
  const kept=step=>step.reveal||step.card||['move','place','field-evidence'].includes(step.type);
  d.head=d.head.filter(kept);
  if(app.engine.b.honroStage===1)for(const step of d.head)if(step.reveal)step.caption='나무꾼이 바위 밑 그늘에서 몸을 내민다.';
  d.cues=d.cues.map((steps,i)=>G.HonroTopview.cutscenes.authored(app,[lines[i]],options)?
   steps.filter(kept):steps);
 }
 const s=options.staging||{id:d.id,steps:[...d.head,{type:'dialogue'}],cursor:0,elapsed:0,applied:{},results:{},position:'before',complete:!d.head.length};
 s.cues=d.cues;s.context={...s.context,...d.context};s.directionVersion=2;
 if(!options.staging)state(app.engine.b).once[s.id]='running';
 return{lines:lines.map(([who,text,meta={}])=>[who,text,{...meta,stagingScene:s.id,...(who==='서술'?{presentation:'inline'}:{})}]),options:{...options,staging:s}};
}
// Authored scene captions are reading pages. Only their visual cues use time.
// Keep them on the ordinary dialogue cursor so back/skip/Continue share one lock.
function reader(lines,options){
 const s=options.staging;if(!s||s.manualReader)return{lines,options};
 const pages=[],motions=[];
 for(const [index,step]of s.steps.entries()){
  if(step.type==='dialogue')continue;
  const caption=step.caption||pages.at(-1)?.text||'';
  if(!pages.length||pages.at(-1).text!==caption)pages.push({text:caption,steps:[],indices:[]});
  pages.at(-1).steps.push(step);pages.at(-1).indices.push(index);
 }
 if(!pages.some(p=>p.text))return{lines,options};
 const base=lines[0]?.[2]||{},narration=pages.map(p=>['서술',p.text,{kind:'narration',presentation:'inline',storyId:base.storyId||s.id,storyTitle:base.storyTitle||options.title,stagingScene:s.id}]);
 for(const p of pages){let delay=0;motions.push(p.steps.map(step=>{const cue={...step,delay};delay+=step.duration||0;return cue;}));}
 const after=s.position==='after',offset=after?0:pages.length,oldIndex=options.index??0,oldComplete=s.complete,oldWaiting=s.waitForDialogue;
 const oldCues=s.cues||lines.map(()=>[]),cues=after?[...oldCues,...motions]:[...motions,...oldCues];
 let index=oldIndex+offset;
 if(options.index!==undefined&&!oldComplete&&!oldWaiting){const page=Math.max(0,pages.findIndex(p=>p.indices.includes(s.cursor)));index=(after?lines.length:0)+page;}
 else if(after&&options.index!==undefined&&oldIndex>=lines.length)index=lines.length;
 const prior=s.cue,oldRead=s.readThrough;
 s.cues=cues;s.manualReader=1;s.steps=[{type:'dialogue'}];s.cursor=0;s.elapsed=0;s.complete=true;s.waitForDialogue=false;s.position='before';
 delete s.cue;
 if(options.index!==undefined){s.readThrough=index-1;if(prior&&oldComplete){s.cue={...prior,index:prior.index+offset};s.readThrough=Math.max(s.readThrough,(oldRead??prior.index)+offset);}}
 return{lines:after?[...lines,...narration]:[...narration,...lines],options:{...options,...(options.index!==undefined?{index}:{})}};
}
function canSpeak(app,who,meta){const b=app.engine?.b,s=b?.honroStaging;if(!s)return false;if(!(meta?.stagingScene&&s.once[meta.stagingScene]==='running')&&!G.HonroStoryDirection?.hiddenSpeech(b,meta))return false;return Object.values(s.hidden||{}).some(u=>u.name===who&&alive(u));}
function active(app){return app.dialogue?.staging;}
function snapshot(app){const s=active(app),c=app.scene;if(s&&c&&[c.x,c.y,c.scale].every(Number.isFinite))s.currentCamera={x:c.x,y:c.y,scale:c.scale,manual:!!c.manual};}
function restore(app){const s=active(app),c=app.scene;if(!s||!c)return;if(s.currentCamera)Object.assign(c,s.currentCamera);c.goalFocus=null;if(s.focusActor&&alive(actor(app.engine.b,s.focusActor)))c.storyFocus?.(s.focusActor,120);else if(s.focus)c.storyFocusPoint?.(s.focus.x,s.focus.y,350,s.focusScale);}

function draw(app,node){const s=active(app);if(!s||s.complete)return false;const step=s.steps[s.cursor],focused=node.contains?.(G.document?.activeElement)?G.document.activeElement?.dataset?.action:null;
 node.innerHTML=`<div class="story-overlay"><div class="dialogue-presentation"><section class="story-scene dialogue-scene" data-speaker-kind="narration" data-portrait-status="omitted" role="dialog" aria-modal="true" aria-label="${esc(app.dialogue.title)}"><div class="story-copy"><p id="story-line">${esc(step?.caption||'')}</p><div class="story-actions"><button class="ghost" data-action="dialogue-skip">장면 넘기기</button><button class="primary" data-action="dialogue-next">대화로 ›</button></div></div></section></div></div>`;
 node.querySelector(`[data-action="${focused==='dialogue-skip'?'dialogue-skip':'dialogue-next'}"]`)?.focus({preventScroll:true});return true;
}
function move(app,s,step,dt,skip){
 const b=app.engine.b,u=step.reveal?reveal(b,step.actor):actor(b,step.actor),aim=point(b,step.towards,s.context);
 const to=s.results[s.cursor]?.target||(step.towards?(alive(u)&&aim?{x:u.x+Math.sign(aim.x-u.x)*Math.min(step.distance||36,Math.abs(aim.x-u.x)),y:u.y}:null):point(b,step.to,s.context));
 if(!alive(u))return 'actor-unavailable';if(!to)return 'anchor-unavailable';if(!skip&&dt<=0)return null;
 if(u.airborne||u.jumping||Math.abs(u.vy||0)>3)return 'actor-airborne';
 if(b.honroTopview&&G.HonroTopview.storyWalk){
  const target=s.results[s.cursor]?.target||{...to};s.results[s.cursor]??={target};
  const reached=G.HonroTopview.storyWalk(app,u,target,dt,skip,step.speed||440);
  if(reached)delete u.honroScenePose;else u.honroScenePose={kind:'move',time:(s.elapsed+dt*1000)/1000};
  return reached;
 }
 const distance=to.x-u.x,max=step.maxDistance||800;
 if(Math.abs(distance)>max)return 'route-too-long';
 if(Math.abs(distance)<.001)return 'arrived';
 const surface=G.HonroMapEngine.surfaceY(b.terrain,to.x,to.y);if(!surface||Math.abs(surface.y-to.y)>80)return 'support-unavailable';
 const saved={fixed:u.fixed,moveLeft:u.moveLeft,walkSpeed:u.walkSpeed,bound:u.bound},before=u.x;
 const speed=Math.max(30,Math.abs(s.results[s.cursor]?.distance??distance)/Math.max(.05,(step.duration||600)/1000));
 s.results[s.cursor]??={distance,target:clone(to)};
 Object.assign(u,{fixed:false,moveLeft:Math.abs(distance)+2,walkSpeed:speed,bound:0});
 try{for(let i=0;i<(skip?256:1);i++){const left=to.x-u.x;if(Math.abs(left)<.6)break;const x=u.x;app.engine.walk(u,Math.sign(left),Math.min(skip?.05:dt,Math.abs(left)/speed),true);if(Math.abs(u.x-x)<.01)break;}}finally{Object.assign(u,saved);}
 u.honroScenePose={kind:'move',time:(s.elapsed+dt*1000)/1000};
 if(Math.abs(to.x-u.x)<.6){const p=G.HonroTerrain.place(b,u,{x:to.x,y:surface.y,flying:false,maxDistance:1,clearance:0});if(p){Object.assign(u,p);return 'arrived';}}
 return Math.abs(u.x-before)<.01?'path-blocked':null;
}
function apply(app,s,step,skip=false,dt=0){
 const b=app.engine.b,key=s.cursor,first=!s.applied[key];
 if(first){s.applied[key]=true;
  if(step.type==='fx'&&!skip){if(step.sound)app.audio?.play(step.sound);const p=point(b,step.at,s.context);if(p&&step.effect)app.engine.fx(step.effect,p.x,p.y-15,step.color||'#c9b37f',step.radius||48);}
  if(step.type==='move'){const u=step.reveal?reveal(b,step.actor):actor(b,step.actor);if(alive(u)&&step.focus!==false){s.focusActor=u.id;if(!skip)app.scene?.storyFocus?.(u.id,120);}}
  if(step.type==='look'&&(!step.actor||step.camera===true)&&!skip){const p=point(b,step.actor?{actor:step.actor}:step.at,s.context);if(p&&app.scene){delete s.focusActor;app.scene.goalFocus=null;const size=app.scene.size?.(),scale=step.scale&&size?Math.min(step.scale,size.w/((p.spanX||0)+240),(size.h*.55)/((p.spanY||0)+200)):step.scale;
   // An authored exit shot leaves the camera behind. Keep the starting actor a
   // fixed screen distance from the right edge on both wide and narrow views.
   if(Number.isFinite(step.screenRight)&&size&&scale)p.x-=(size.w*.5-Math.min(step.screenRight,size.w*.65))/Math.max(.3,Math.min(1.15,scale));
   s.focus=clone(p);s.focusScale=scale;app.scene.storyFocusPoint?.(p.x,p.y,Math.min(550,step.duration||500),scale);}}
 }
 if(step.type==='place'){
  const u=step.reveal?reveal(b,step.actor):actor(b,step.actor),to=point(b,step.to,s.context);
  if(alive(u)&&to)G.HonroTopview?.storyPlace?.(app,u,to,point(b,step.look,s.context),step.top);
  return true;
 }
 if(step.type==='field-evidence'){G.HonroEvidenceQuests?.animateField(app,step,skip?1:Math.min(1,(s.elapsed+dt*1000)/(step.duration||1)));return skip||s.elapsed+dt*1000>=(step.duration||0);}
 if(step.type==='move'){const late=step.card&&s.elapsed>step.duration*3;const status=move(app,s,step,dt,skip||late);if(late&&!status)return true;if(status){s.results[key]={...s.results[key],status};return true;}return skip||s.elapsed>Math.max(3000,(step.duration||600)*3);}
 if(step.type==='look'&&step.actor){const u=actor(b,step.actor),p=point(b,step.at,s.context);if(alive(u)){if(p&&p.x!==u.x){const facing=Math.sign(p.x-u.x);if(facing!==u.facing&&Number.isFinite(u.angle))u.angle=180-u.angle;u.facing=facing;}if(step.pose)u.honroScenePose={kind:step.pose,time:(s.elapsed+dt*1000)/1000};}}
 return skip||s.elapsed+dt*1000>=(step.duration||0);
}
function settle(app,s){for(const u of [...app.engine.b.units,...app.engine.b.honroConvoyActors||[]]){if(u.honroScenePose){delete u.honroScenePose;u.moving=0;}}}
// Dialogue directions run in parallel on Story's existing clock. Their state is
// inside the same serialized dialogue; reading/rendering never restarts a cue.
function lineStart(app,skip=false){
 const s=active(app),d=app.dialogue;if(!s?.cues||!s.complete||s.waitForDialogue||s.cue?.index===d.index)return;
 // Forward navigation settles the old cue before returning. Revisiting text
 // must never replay movement, actor reveals, or effects (also after Continue).
 const revisited=d.index<=(s.readThrough??s.cue?.index??-1),frontier=Math.max(s.readThrough??s.cue?.index??d.index,s.cue?.index??d.index);
 settle(app,s);s.cue={index:d.index,elapsed:0,applied:{},results:{},done:{},started:{}};
 if(revisited)for(const i of (s.cues[d.index]||[]).keys())s.cue.done[i]=true;
 s.readThrough=Math.max(frontier,d.index);
 delete s.focus;delete s.focusActor;cueAdvance(app,0,skip);
}
function cueAdvance(app,dt,skip=false){
 const s=active(app),cue=s?.cue;if(!cue)return false;let changed=false;const steps=s.cues[cue.index]||[];cue.started??={};
 for(const [i,step]of steps.entries()){
   if(cue.done[i])continue;
  if(!skip&&cue.elapsed<(step.delay||0))continue;
  // A slope can make walking take longer than its authored timing. The next
  // gesture of that actor waits for arrival; other actors continue in parallel.
  if(!skip&&step.actor&&steps.slice(0,i).some((prior,j)=>prior.actor===step.actor&&!cue.done[j]))continue;
  cue.started[i]??=cue.applied[i]?(step.delay||0):cue.elapsed;
  const a={cursor:i,elapsed:Math.max(0,cue.elapsed-cue.started[i]),context:s.context,applied:cue.applied,results:cue.results};
  if(apply(app,a,step,skip,dt)){cue.done[i]=true;changed=true;}
  if(a.focus)s.focus=a.focus;if(a.focusActor)s.focusActor=a.focusActor;
 }
 cue.elapsed+=dt*1000;snapshot(app);app.engine.b.honroStory=clone(app.dialogue);app.dirty=true;return changed;
}
function lineEnd(app){const s=active(app);if(!s?.cues)return;lineStart(app,true);cueAdvance(app,0,true);settle(app,s);}
function focusLine(app,speaker,meta){const s=active(app);if(!s?.cues||!s.complete)return false;lineStart(app);const c=app.scene;if(!c||meta?.focus)return false;
 if(s.focusActor&&alive(actor(app.engine.b,s.focusActor))){c.goalFocus=null;c.cinematic=s.focusActor;return true;}
 if(s.focus){c.goalFocus=null;c.cinematic=null;return true;}if(speaker&&!meta?.focus){c.goalFocus=null;c.cinematic=speaker.id;c.storyFocus?.(speaker.id,500,1.05,true);return true;}return false;
}
function advance(app,dt,skip=false){
 const s=active(app);if(!s||s.complete)return false;
 let budget=skip?s.steps.length:1;
 while(budget--&&s.cursor<s.steps.length){const step=s.steps[s.cursor];
  if(step.type==='dialogue'){s.complete=true;break;}
  if(!apply(app,s,step,skip,dt)){s.elapsed+=dt*1000;break;}
  s.cursor++;s.elapsed=0;settle(app,s);if(!skip)break;
 }
 if(s.cursor>=s.steps.length||s.steps[s.cursor]?.type==='dialogue')s.complete=true;
 snapshot(app);app.engine.b.honroStory=clone(app.dialogue);app.dirty=true;
 return true;
}
function tick(app,now){
 const s=active(app);if(!s||s.complete&&!s.cues){app.stagingLastTime=null;return;}
 const dt=app.stagingLastTime==null?0:Math.min(.06,Math.max(0,(now-app.stagingLastTime)/1000));app.stagingLastTime=now;
 if(G.document?.hidden||app.storyHistoryOpen||app.modal?.classList.contains('open'))return;
 if(s.complete){lineStart(app);if(cueAdvance(app,dt))G.HonroStory.save(app);return;}
 const cursor=s.cursor;advance(app,dt);if(s.cursor!==cursor||s.complete){G.HonroStory.draw(app);G.HonroStory.save(app);}
}
function skipMotion(app){const s=active(app);if(!s||s.complete)return false;advance(app,0,true);settle(app,s);G.HonroStory.draw(app);return true;}
function finish(app,natural=false){const s=active(app);if(!s)return false;if(s.waitForDialogue){s.waitForDialogue=false;s.complete=false;app.stagingLastTime=null;if(natural){G.HonroStory.draw(app);G.HonroStory.save(app);return true;}}advance(app,0,true);
 if(s.cues){const index=app.dialogue.index;lineEnd(app);for(let i=index+1;i<s.cues.length;i++){app.dialogue.index=i;lineStart(app,true);}app.dialogue.index=index;}
 settle(app,s);state(app.engine.b).once[s.id]='done';app.stagingLastTime=null;}
register({id:ID,stage:9,title:'한쪽 줄이 느슨해질 때',steps:[
 {type:'fx',sound:'sodanBell',at:{marker:'$trigger'},effect:'ring',color:'#b8c999',duration:300,caption:'첫 받이진으로 붉은 실에 붙잡힌 원혼 일부가 옮겨 간다. 위쪽에서 방울이 짧게 울린다.'},
 {type:'look',at:{anchor:'sodan'},duration:550,caption:'방울 소리가 난 사당 문간으로 시선이 향한다.'},
 {type:'move',actor:'npc-sodan',reveal:true,to:{anchor:'sodan',dx:-76},duration:950,caption:'붉은 실에 손이 감긴 소단이 매듭을 붙든 채 문턱으로 나온다.'},
 {type:'look',actor:'npc-sodan',at:{marker:'$trigger'},pose:'hold-bell',duration:450,caption:'방울 소리가 멎는다. 소단은 줄을 놓지 않은 채 아래를 살핀다.'},
 {type:'dialogue',lines:G.HonroNarrativeCatalogue.rows('9.sodan-first-receiver')}
]});
// Stage 10 owns the upper-yard tree. On stage 9, show the same Sodan body
// retreating along the supported approach toward its real exit, never imply
// that this short walk reaches the tree or moves between maps. Keep the outro.
register({id:'act1-sodan-upper-yard-departure-v1',stage:9,on:'outcome',position:'after',freshOnly:true,title:'윗마당으로 물러서다',steps:[
 {type:'look',actor:'npc-sodan',at:{anchor:'exit'},pose:'hold-bell',camera:true,scale:1.15,screenRight:190,duration:600,caption:'소단은 붉은 실을 놓지 않은 채 사당 안쪽으로 몸을 돌린다.'},
 {type:'move',actor:'npc-sodan',to:{anchor:'exit',dx:120},focus:false,duration:2100,caption:'소단이 윗마당 나무로 이어지는 길을 향해 물러난다.'},
 {type:'look',actor:'npc-sodan',at:{anchor:'exit',dx:120},camera:false,duration:950,caption:'소단이 향한 길은 윗마당의 나무로 이어진다. 일행은 소단과 거리를 두고 뒤따를 준비를 한다.'},
 {type:'dialogue'}
]});
// The approved split uses the existing Act 3 outro verbatim, then takes only
// short supported steps toward the two authored routes. No roster/carry edits.
register({id:'act3-split-departure-v1',stage:24,on:'outcome',position:'after',requireSplit:true,title:'기록을 나누어 찾다',steps:[
 {type:'look',at:{marker:'split-route-a'},duration:350,caption:'휘겸과 담허가 사당 뒤 기록실로 이어지는 길을 살핀다.'},
 {type:'move',actor:'knight',towards:{marker:'split-route-a'},distance:36,duration:450,caption:'휘겸이 기록실 쪽으로 걸음을 옮긴다.'},
 {type:'move',actor:'mage',towards:{marker:'split-route-a'},distance:28,duration:350,caption:'담허가 휘겸과 같은 길을 향한다.'},
 {type:'look',at:{marker:'split-route-b'},duration:350,caption:'설오와 소단은 성 밖 공방으로 이어지는 길을 확인한다.'},
 {type:'move',actor:'archer',towards:{marker:'split-route-b'},distance:36,duration:450,caption:'설오가 공방 쪽으로 걸음을 옮긴다.'},
 {type:'move',actor:'occultist',towards:{marker:'split-route-b'},distance:28,duration:350,caption:'소단도 같은 방향으로 몸을 돌린다.'},
 {type:'dialogue'}
]});
// Version 2 keeps the old departure available only to an existing v1 expedition.
register({id:'act3-split-departure-v2',stage:24,on:'outcome',position:'after',requireSplit:2,title:'지상과 지하로 나누어 찾다',steps:[
 {type:'look',at:{marker:'split-route-a'},duration:350,caption:'설오와 담허가 사당 아래 수로의 끊긴 길을 살핀다.'},
 {type:'move',actor:'archer',towards:{marker:'split-route-a'},distance:36,duration:450,caption:'설오가 수로 쪽으로 걸음을 옮긴다.'},
 {type:'move',actor:'mage',towards:{marker:'split-route-a'},distance:28,duration:350,caption:'담허가 설오와 함께 지하 길을 향한다.'},
 {type:'look',at:{marker:'split-route-b'},duration:350,caption:'휘겸과 소단은 묘역 기록실과 지상 공방으로 이어지는 길을 확인한다.'},
 {type:'move',actor:'knight',towards:{marker:'split-route-b'},distance:36,duration:450,caption:'휘겸이 지상 기록실 쪽으로 향한다.'},
 {type:'move',actor:'occultist',towards:{marker:'split-route-b'},distance:28,duration:350,caption:'소단이 휘겸을 따라 몸을 돌린다.'},
 {type:'dialogue'}
]});
G.HonroStoryStaging={reader,list,matchesSplit,register,describe,request,prepareFresh,receiver,opening,directed,canSpeak,draw,tick,skipMotion,finish,snapshot,restore,lineStart,lineEnd,focusLine,point,actor,ID};
})(globalThis);
