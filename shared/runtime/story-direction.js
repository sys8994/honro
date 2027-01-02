(function(G){'use strict';
// Authored blocking, not random movement or inferred gestures from punctuation.
// Story text, triggers, combat and recruitment still belong to their owners.
const cast={
 1:{actor:'npc-woodcutter',scene:'event-1-witness',dx:-56,caption:'바위 밑에 숨어 있던 나무꾼이 설오의 목소리에 몸을 내민다.'}
};
// Existing civilian/escort bodies already represent these people in the scene.
const speakers={13:{'석공':'resident-1'},14:{'주민':'resident-2','중층 주민':'resident-2','길찬':'resident-1'},16:{'승려':'resident-1','노승':'objective'},19:{'동생을 잃은 형':'mourner-brother','언니를 잃은 동생':'mourner-sister'},20:{'주민':'objective','길찬':'convoy-gilchan','석공':'convoy-mason'}};
function speaker(app,who){
 const b=app.engine?.b;if(!b||b.honroCustom)return null;
 // This generic caption belongs to the rescue marker's authored civilian,
 // whose world name is different. Never substitute a class or another NPC.
 if(b.honroStage===11&&who==='주민'){
  const id=b.honroMarkers?.find(m=>m.id==='resident')?.target,u=b.units.find(u=>u.id===id&&u.honroCivilian);
  return u&&!u.dead&&u.hp>0?u:null;
 }
 const farewell=G.HonroStage19Farewell?.spirit(b,who);if(farewell)return farewell;if(b.honroStaging?.cinematic!==2)return null;
 const fresh14=b.honroStage===14&&b.honroNarrativeRevision===1,id=fresh14&&who==='중층 주민'?(b.honroMarkers?.find(m=>m.id==='family-mid')?.target||'resident-3'):fresh14&&who==='주민'?'objective':speakers[b.honroStage]?.[who],u=b.units.find(u=>u.id===id)||b.honroConvoyActors?.find(u=>u.id===id);return u&&!u.dead&&u.hp>0?u:null;
}
const face=(actor,at,pose='point',camera=false)=>({type:'look',actor,at,pose,camera,scale:camera? .8:undefined,duration:650});
const shot=at=>({type:'look',at,duration:650,scale:.8});
const pose=(actor,kind,at)=>face(actor,at||{actor:'archer'},kind);
const rules=G.HONRO_NARRATIVE_COMPAT.direction;
// An act-2 row may say it in a word: 'look:archer/point', 'look:mage>gate/listen',
// 'walk:npc-child>well'. The place is a person on the field or an anchor.
function written(b,text){
 const [,verb,actor,where,kind='listen']=/^(look|walk):([\w-]+)(?:>([\w-]+))?(?:\/([\w-]+))?$/.exec(text)||[];
 if(!verb||verb==='walk'&&!where)return [];
 const at=where&&(b.units.some(u=>u.id===where||u.side===0&&u.cls===where)?{actor:where}:{anchor:where});
 return [verb==='walk'?step({actor,to:at}):{type:'look',actor,...(at&&{at}),pose:kind,camera:false,duration:650}];
}
// `to` and `actor` as a scene card names them; metres a second.
const step=({actor,to,speed=1.5})=>({type:'move',actor:actor.actor||actor,to,speed:speed*112.5,focus:false,card:true});
const spirit=[
 [face('archer',{actor:'$spirit'},'guard'),shot({actor:'$spirit'})],
 [face('knight',{actor:'$spirit'},'guard')],
 [face('occultist',{actor:'$spirit'},'point'),shot({between:['occultist','$spirit']})],
 [face('archer',{actor:'occultist'},'lower-bow')],
 [pose('occultist','hold-bell',{actor:'$spirit'})],[]
];
// Up to somebody means beside them. The walk may take half again as long as
// the straight line; whoever is still on the road then has arrived.
function way(b,{actor,to,speed}){
 const point=G.HonroStoryStaging.point,from=point(b,{actor}),goal=point(b,to),person=to.actor&&b.units.find(u=>u.id===to.actor||u.side===0&&u.cls===to.actor);
 if(!from||!goal)return {};
 const dx=goal.x-from.x,dy=goal.y-from.y,far=Math.hypot(dx,dy),short=person?Math.min(far,135):0;
 return {to:person?{...person.tvCteSupport,x:goal.x-dx*short/(far||1),y:goal.y-dy*short/(far||1)}:to,duration:500*(far-short)/speed+500};
}
function hiddenSpeech(b,meta){const c=cast[b.honroStage];return !!c&&((c.entry||c.speaker)&&meta?.storyId?.includes('entry-'+b.honroStage)||c.scene&&meta?.storyId?.includes(c.scene));}
// A road may end under one pair of feet. Whoever speaks there comes up the last
// steps of it, and those who were called together there do as well.
function gathering(app,lines){
 const b=app.engine.b,J=G.HonroAct2Journey,last=J.steps(b).filter(s=>!s.optional).at(-1);
 if(!last||last.parallelGroup)return [];
 const live=u=>u&&!u.dead&&u.hp>0,at=[].concat(last.at||last.id).map(id=>J.point(b,id)).filter(Boolean);
 const party=b.units.filter(u=>live(u)&&u.side===0&&!u.summoned),off=(u,p)=>Math.hypot(u.x-p.x,u.y-u.h*.5-p.y);
 const lead=at.length&&party.reduce((best,u)=>{const far=Math.min(...at.map(p=>off(u,p)));return !best||far<best.far?{u,far}:best;},null)?.u;
 if(!lead)return [];
 const called=(last.effects||[]).flatMap(e=>e.gather?[].concat(e.gather.units).map(id=>[id,{anchor:e.gather.to}]):[]);
 const speaking=[...new Set(lines.map(([who])=>app.speakerUnits(who).find(live)?.id))].filter(id=>id&&id!==lead.id&&!called.some(c=>c[0]===id)).map(id=>[id,{actor:lead.id}]);
 // Each to a place of their own about it, or they would all stand in one.
 const ring=(to,k)=>({...to,dx:Math.round(Math.cos(k*2.4)*(160+20*k)),dy:Math.round(Math.sin(k*2.4)*(160+20*k))});
 return [...called,...speaking].map(([actor,to],k)=>({type:'join',actor,to:ring(to,k),look:{actor:lead.id},within:4.5,steps:3.5,speed:200}));
}
function build(app,lines,options={}){
 const b=app.engine?.b;if(app.screen!=='battle'||b?.honroCustom||b?.honroStaging?.cinematic!==2||options.index!==undefined)return null;
 const entry=options.after==='entry',outcome=options.after==='outcome',c=cast[b.honroStage],cues=lines.map(()=>[]),head=[];
 if(outcome&&b.honroJourney&&lines.length)cues[0].push(...gathering(app,lines));
 const origins={};for(const u of [...b.units,...(b.honroConvoyActors||[]),...Object.values(b.honroStaging.hidden||{})]){const p={x:u.x,y:u.y};origins[u.id]=p;if(u.side===0&&!u.summoned)origins[u.cls]=p;}
 for(const [i,[who,text,meta={}]]of lines.entries()){
  const id=meta.storyId||'',when=id||(entry?'entry':outcome?'outcome':'');
  if(meta.rowId)cues[i].push(...(typeof meta.direction==='string'?written(b,meta.direction):meta.direction||[]));
  if(b.honroJourney)cues[i].push(...(G.HonroTopview?.cutscenes?.steps?.(app,lines,i,options)||[]).map(step));
  if(G.HonroStage19Farewell?.active(b)){
   if(meta.rowId==='19.beats.separate-1:wrapped-handle')cues[i].push({type:'look',actor:'mourner-brother',at:{marker:'separate-1'},pose:'inspect',duration:300,camera:false});
   if(meta.rowId==='19.beats.separate-3:cannot-remember')cues[i].push({type:'move',actor:'knight',to:{marker:'separate-3',dx:-52},duration:1200,maxDistance:1100,focus:false});
  }
  else for(const r of (!b.honroNarrativeRevision&&G.HONRO_NARRATIVE_V0?.directionRules||rules))if(r.stage===b.honroStage&&when.includes(r.when)&&who===r.who&&text.includes(r.text))cues[i].push(...r.actions);
  const evidenceGoal=meta.evidenceGoal||(id==='act3-party-reunion-v2'?'party-reunion':null);if(evidenceGoal&&!lines.slice(0,i).some(r=>(r[2]?.evidenceGoal||(r[2]?.storyId==='act3-party-reunion-v2'?'party-reunion':null))===evidenceGoal))cues[i].push(...(G.HonroEvidenceQuests?.fieldDirections(b,evidenceGoal)||[]));
  if(meta.spiritPart)cues[i].push(...spirit[{observe:0,hwigyeom:1,recognize:2,ask:3,reply:4,guide:5}[meta.spiritPart]]);
  else if(!meta.rowId&&id==='act2:first-spirit-encounter'){const part=who==='설오'?(/그럼|가리켜|맞설/.test(text)?3:0):who==='휘겸'?1:who==='소단'?(text.includes('현형부')?4:2):5;cues[i].push(...spirit[part]);}
  if(meta.kind==='guide'||meta.kind==='document')cues[i]=[];
 }
 if(c&&b.honroStaging.hidden[c.actor]&&lines.some(l=>l[2]?.storyId?.includes(c.scene)))head.push({...shot({actor:c.actor}),caption:c.caption},{type:'move',actor:c.actor,reveal:true,to:{origin:c.actor,dx:c.dx},duration:950,caption:c.caption});
 if(!head.length&&!cues.some(x=>x.length))return null;
 const context={origins,spirit:lines.find(l=>l[2]?.sceneTarget)?.[2].sceneTarget};
 // Resolve objective shots now, after deferred story has checked current progress.
 function resolve(s){const next=JSON.parse(JSON.stringify(s));for(const key of ['at','to','towards']){
  if(next[key]?.storyThread){const thread=G.HonroAct1StoryArt?.threadAttachment(b);if(thread)next[key]={...thread.at};else delete next[key].storyThread;}
  if(next[key]?.goal){const p=G.HonroObjectives.focus(app,next[key].goal);next[key]=p?{x:p.x,y:p.y}:null;}
  if(next[key]?.breach){const ids=b.honroState?.sodanBreach?.units||[],u=b.units.filter(u=>ids.includes(u.id)&&!u.dead&&u.hp>0).sort((a,b)=>b.x-a.x)[0];next[key]=u?{actor:u.id}:null;}
 }
 if(next.card)Object.assign(next,way(b,next));
 return next;}
 return {id:`direction-v2:${entry?'entry-'+b.honroStage:outcome?'outcome-'+b.honroStage:lines[0]?.[2]?.storyId}`,context,head:head.map(resolve),cues:cues.map(xs=>{const delays={};return xs.map(x=>{const s=resolve(x);if(s.actor){s.delay=delays[s.actor]||0;delays[s.actor]=(s.delay||0)+(s.duration||0);}return s;});})};
}
G.HonroStoryDirection={build,written,cast,hiddenSpeech,speaker,rules};
})(globalThis);
