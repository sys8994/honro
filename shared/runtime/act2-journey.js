(function(G){'use strict';
// Act 2 runs from data. Each chapter in shared/data/act2/NN.json names its
// steps, what is true (conditions) and what then changes (effects). Every
// question about a place is answered by the CTE field, floor by floor; this
// file never holds a coordinate.
//
// A condition is an object; all of its keys must hold:
//   {done:id|[…]} {flag:name|[…]} {is:[flag,value]} {broken:prop|[…]} {gone:unit|group|[…]}
//   {round:n} {by:class of whoever acts} {count:[name,n]} {near:anchor,r:m,who:any|all|active|class|unit|[classes together]}
//   {clear:anchor,r:m} {alive:unit|[…]} {any:[…]} {all:[…]} {not:{…}}
// An effect is an object with one verb, see verbs below.
const A=G.HonroAct2,M=112.5,list=x=>x===undefined?[]:Array.isArray(x)?x:[x],clone=x=>JSON.parse(JSON.stringify(x));
const data=()=>G.HONRO_ACT2_JOURNEY||{};
const active=b=>!!b?.honroJourney&&!b.honroCustom;
const spec=b=>data()[b.honroStage]||{};
const state=b=>b.honroJourney;
const memory=b=>A.memory(b);
const alive=u=>!!u&&!u.dead&&u.hp>0;
const hero=u=>alive(u)&&u.side===0&&!u.summoned&&!u.enthrall;
const heroes=b=>b.units.filter(hero);
const foe=u=>alive(u)&&u.side===1&&!u.honroObjectiveTarget&&!u.honroSubdued&&u.summonKind!=='eater';
const unit=(b,id)=>b.units.find(u=>u.id===id)||state(b).hidden?.[id];
const marker=(b,id)=>b.honroMarkers?.find(m=>m.id===id);
const field=()=>G.HonroTopview;
const point=(b,id)=>marker(b,id)&&Number.isFinite(marker(b,id).z)?marker(b,id):b.honroMapAnchors?.[id]||marker(b,id);
// Where a step is. Of several ways on, the one nearest to whoever is acting.
function where(b,s){
 const at=list(s.at||s.id).map(id=>point(b,id)).filter(Boolean),u=b.units.find(v=>v.id===b.active);
 return u&&at.length>1?at.sort((p,q)=>Math.hypot(p.x-u.x,p.y-u.y)-Math.hypot(q.x-u.x,q.y-u.y))[0]:at[0];
}
function within(b,u,at,r){
 if(!at)return false;
 const test=field()?.journeyWithin;
 return test?test(b,u,at,r):Math.hypot(u.x-at.x,u.y-u.h/2-at.y)<=r*M;
}
const members=(b,g)=>b.units.filter(u=>u.id===g||u.honroJourneyGroup===g||u.honroCluster==='map3-'+g);
function gone(b,g){
 const own=members(b,g);
 if(own.length)return !own.some(u=>alive(u)&&!u.honroSubdued&&u.side===1);
 return !!state(b).spawned?.[g];
}
function who(b,w='any'){
 const all=heroes(b);
 if(w==='any'||w==='all')return all;
 if(w==='active')return all.filter(u=>u.id===b.active);
 const one=all.filter(u=>u.cls===w);
 return one.length?one:[unit(b,w)].filter(alive);
}
function near(b,c){
 const places=list(c.near).map(id=>point(b,id)),r=c.r??3;
 const there=u=>places.some(at=>within(b,u,at,r));
 // Several classes named: those of them still standing go together.
 if(Array.isArray(c.who)){const pair=heroes(b).filter(u=>c.who.includes(u.cls));return pair.length?pair.every(there):heroes(b).some(there);}
 const group=who(b,c.who??(b.phase==='flow'?'active':'any'));
 return group.length>0&&(c.who==='all'?group.every(there):group.some(there));
}
function test(b,c){
 if(!c)return true;
 const s=state(b);
 for(const [key,v] of Object.entries(c))switch(key){
  case'done':if(!list(v).every(id=>memory(b).done[id]))return false;break;
  case'flag':if(!list(v).every(id=>s.flags[id]))return false;break;
  case'is':if((s.flags[v[0]]??false)!==v[1])return false;break;
  case'broken':if(!list(v).every(id=>b.sceneryDamage?.some(d=>d.id===id)))return false;break;
  case'gone':if(!list(v).every(g=>gone(b,g)))return false;break;
  case'alive':if(!list(v).every(id=>alive(unit(b,id))))return false;break;
  case'by':if(b.units.find(u=>u.id===b.active)?.cls!==v)return false;break;
  case'round':if(b.round<v)return false;break;
  case'since':if(b.round-(s.at[v[0]]??Infinity)<v[1])return false;break;
  case'count':if((s.counts[v[0]]||0)<v[1])return false;break;
  case'near':if(!near(b,c))return false;break;
  case'clear':if(b.units.some(u=>foe(u)&&u.awake!==false&&within(b,u,point(b,v),c.r??6)))return false;break;
  case'within':{const u=unit(b,v[0]);if(!alive(u)||!within(b,u,point(b,v[1]),v[2]??4))return false;break;}
  case'any':if(!v.some(q=>test(b,q)))return false;break;
  case'all':if(!v.every(q=>test(b,q)))return false;break;
  case'not':if(test(b,v))return false;break;
  case'r':case'who':break;
  default:throw Error('Unknown act-2 condition '+key);
 }
 return true;
}

// --- Steps ---------------------------------------------------------------
const steps=b=>b.honroAct2Steps||[];
// The scene at the end of a road is spoken where the party stands. Whoever was
// led or freed on the way has to be left in peace as well.
const finale=(b,s)=>s===steps(b).filter(q=>!q.optional).at(-1);
function hunters(b){
 const led=steps(b).flatMap(s=>s.kind==='escort'?list(s.units):s.kind==='rescue'?[s.target]:finale(b,s)?(s.effects||[]).flatMap(e=>list(e.gather?.units)):[]).map(id=>unit(b,id)).filter(alive);
 return field()?.huntersOf?.(b,led,heroes(b))||[];
}
function satisfied(b,s){return fulfilled(b,s)&&(memory(b).done[s.id]||!s.quiet&&!finale(b,s)||!hunters(b).length);}
function fulfilled(b,s){
 if(memory(b).done[s.id])return true;
 if(s.or&&test(b,s.or))return true;
 switch(s.kind){
  case'reach':return near(b,{near:s.at||s.id,r:s.radius??3.2,who:s.who});
  case'destroy':return test(b,{broken:s.object||s.id});
  case'defeat':{const u=unit(b,s.target);return !!u&&(!alive(u)||u.honroSubdued);}
  case'clear':return s.group?list(s.group).every(g=>gone(b,g)):!b.units.some(u=>foe(u)&&within(b,u,point(b,s.at||s.id),s.radius??6));
  case'hold':return (memory(b).holds?.[s.id]?.progress||0)>=s.rounds;
  case'escort':{const walk=list(s.units).map(id=>unit(b,id)).filter(alive);return walk.length>0&&walk.every(u=>within(b,u,point(b,s.at||s.id),s.radius??4));}
  case'when':return test(b,s.when);
 }
 return false;
}
const open=(b,s)=>(s.requiresDone||[]).every(id=>memory(b).done[id])&&test(b,s.needs);
const current=b=>steps(b).find(s=>!s.optional&&!satisfied(b,s));
function readySteps(b){
 const s=current(b);
 return steps(b).filter(q=>!satisfied(b,q)&&(q.optional||q.id===s?.id||s?.parallelGroup&&q.parallelGroup===s.parallelGroup)&&open(b,q));
}
const uses=b=>spec(b).uses||[];
// What the player may touch now, step or not.
function offered(b,m){
 const s=steps(b).find(q=>q.id===m.id);
 if(s)return !memory(b).done[s.id]&&(readySteps(b).some(q=>q.id===s.id)||!!s.early&&open(b,s));
 const u=uses(b).find(q=>q.id===m.id);
 return u?test(b,u.when):m.action==='readSite'?test(b,(spec(b).traces||{})[m.id]):true;
}
// Someone stands at the work of a later step. What comes before it, or null.
function ahead(b,id){
 const all=steps(b),s=current(b),at=all.findIndex(q=>q.id===id);
 if(!s||at<=all.indexOf(s)||all[at].optional||satisfied(b,all[at])||offered(b,{id}))return null;
 return '먼저 할 일 · '+(s.title||s.label);
}
function eligibility(app,m){
 const b=app.engine.b,u=app.engine.active;
 if(!offered(b,m))return {ok:false,reason:ahead(b,m.id)||''};
 const s=steps(b).find(q=>q.id===m.id)||uses(b).find(q=>q.id===m.id);
 if(s.requiredClass&&u.cls!==s.requiredClass)return {ok:false,reason:G.HONRO_CONTENT.hero[s.requiredClass].name+' 필요'};
 if(s.kind==='rescue'){
  const person=unit(b,m.target);
  if(!alive(person))return {ok:false,reason:'구조할 사람이 없습니다'};
  const holder=unit(b,s.spirit);
  if(u.cls!=='occultist'&&alive(holder)&&!holder.honroSubdued)return {ok:false,reason:'소단이 떼어내거나, 붙은 혼을 먼저 제압하세요'};
 }
 const guard=b.units.find(v=>foe(v)&&v.awake!==false&&v.id!==s.spirit&&s.guarded&&within(b,v,point(b,m.id),s.guarded))||
  // Long words, or work of both hands, with nobody at their heels.
  s.quiet&&field()?.huntersOf?.(b,[],[u])?.[0];
 if(guard)return {ok:false,reason:guard.name+'부터 물리치세요',blockers:[guard]};
 // A deed is offered by what it does, not only by what it is done to.
 return {ok:true,reason:m.label,actionLabel:G.HonroInteractions?.buttonLabel(b,m)};
}

// --- Words ---------------------------------------------------------------
const words=(b,key)=>G.HonroNarrativeCatalogue.rows(b.honroStage+'.'+key);
function speak(app,key,rows){
 if(!rows?.length)return false;
 const walk=app.engine.flow;
 if(walk?.listen(key,rows))return true;
 app.sayLines(G.HonroAct2Content.scene('act2-'+app.stage.id+'-'+key,app.stage.name,rows));
 return true;
}
const beat=(app,key)=>speak(app,key,app.stage.beats?.[key]);

// --- Effects -------------------------------------------------------------
// A flag is on, off, or one named state of something ("hung", "lifted").
function flag(b,id,on=true){
 const s=state(b);
 if((s.flags[id]??false)===on)return;
 if(on){s.flags[id]=on;s.at[id]=b.round;}else delete s.flags[id];
 b.sceneVersion=(b.sceneVersion||0)+1;
}
function spawn(app,group){
 const b=app.engine.b,s=state(b),actions=field()?.map3SpawnActions?.(group)||[];
 if(!actions.length||s.spawned?.[group])return true;
 const before=new Set(b.units.map(u=>u.id));
 if(G.HonroAllies.execute(app,{type:'multi',source:'journey:'+group,actions})===false)return false;
 const fresh=b.units.filter(u=>!before.has(u.id)&&u.side===1);
 for(const u of fresh)u.honroJourneyGroup=group;
 (s.spawned??={})[group]=b.round;
 (b.honroState.reinforcementEvents??={})['journey:'+group]=fresh.map(u=>u.id);
 for(const u of fresh.slice(0,1))app.engine.fx('ring',u.x,u.y-12,'#c8b286',95);
 return true;
}
const verbs={
 set:(app,v)=>{for(const q of list(v))if(typeof q==='string')flag(app.engine.b,q);else for(const [id,is] of Object.entries(q))flag(app.engine.b,id,is);},
 unset:(app,v)=>list(v).forEach(id=>flag(app.engine.b,id,false)),
 count:(app,v)=>{const [id,n=1]=list(v),c=state(app.engine.b).counts;c[id]=Math.max(0,(c[id]||0)+n);},
 say:(app,v)=>speak(app,'events.'+v,words(app.engine.b,'events.'+v)),
 note:(app,v)=>app.event(v,{kind:'narration',source:'journey'}),
 spawn:()=>{},
 done:(app,v)=>{const s=steps(app.engine.b).find(q=>q.id===v);if(s)complete(app,s,app.engine.active,'rule');},
 wake:(app,v)=>{const b=app.engine.b;for(const g of list(v))for(const u of members(b,g))if(foe(u)){u.awake=true;u.aggroUntil=Math.max(u.aggroUntil||0,b.round+4);}},
 free:(app,v)=>{const b=app.engine.b;for(const id of list(v)){const u=unit(b,id);if(!u)continue;u.honroResolved=true;u.shield=Math.max(u.shield||0,Math.round(u.maxHp*.3));}},
 dispel:(app,v)=>{const e=app.engine;for(const g of list(v))for(const u of members(e.b,g))if(alive(u)&&u.side===1){G.HonroProgression.defeat(e,u,e.active);u.hp=0;u.dead=true;u.honroReleased=true;e.b.queue=e.b.queue.filter(id=>id!==u.id);e.fx('ring',u.x,u.y-u.h*.5,'#b9d3cf',70);}},
 reveal:(app,v)=>A.expose(app.engine.b,app.engine.b.round+(v.rounds||2),v.at&&point(app.engine.b,v.at),(v.r||8)*M),
 // Several who go to one place stand about it, not in one another.
 walk:(app,v)=>{const walks=state(app.engine.b).walks,ids=list(v.units);for(const [k,id] of ids.entries()){walks[id]={to:v.to,...(k?{slot:k}:{}),...(v.then?{then:v.then}:{}),...(v.speed?{speed:v.speed}:{})};}},
 follow:(app,v)=>{const walks=state(app.engine.b).walks;for(const id of list(v.units))walks[id]={follow:v.to,...(v.after?{after:v.after}:{}),...(v.speed?{speed:v.speed}:{})};},
 // Whoever has fallen behind is there when the picture opens.
 gather:(app,v)=>{field()?.journeyGather?.(app.engine,list(v.units),v.to);},
 halt:(app,v)=>{for(const id of list(v))delete state(app.engine.b).walks[id];},
 stance:(app,v)=>{for(const id of list(v.units)){const u=unit(app.engine.b,id);if(u){if(v.is)u.tvStance=v.is;else delete u.tvStance;}}},
 enter:(app,v)=>{for(const id of list(v.units||v)){const b=app.engine.b,s=state(b),u=s.hidden[id];if(!u)continue;delete s.hidden[id];b.units.push(u);if(v.at)field()?.journeyPlace?.(app.engine,u,v.at);}b0(app);},
 leave:(app,v)=>{for(const id of list(v)){const b=app.engine.b,u=b.units.find(q=>q.id===id);if(!u)continue;state(b).hidden[id]=u;b.units=b.units.filter(q=>q!==u);b.queue=b.queue.filter(q=>q!==id);delete state(b).walks[id];}b0(app);},
 warp:(app,v,ctx)=>{const e=app.engine,b=e.b,group=v.who==='party'?heroes(b):v.from?heroes(b).filter(u=>within(b,u,point(b,v.from),v.r??3)):[e.active].filter(hero);
  for(const u of group)field()?.journeyPlace?.(e,u,v.to,v.keep&&point(b,v.keep));
  // The lens goes with whoever acts: it does not keep the distance just crossed.
  if(app.scene&&group.includes(e.active))app.scene.moveLook={actor:e.active.id,x:0,y:0,z:e.actorWorld?.(e.active)?.z,carryX:0,carryY:0};
  if(group.length)state(b).veil={kind:v.veil||'mist',at:b.round,n:(state(b).veil?.n||0)+1};ctx.warped=true;},
 mark:(app,v)=>{const m=marker(app.engine.b,v.id);if(m)m.collected=!!v.collected;},
 heal:(app,v)=>{const e=app.engine;for(const u of heroes(e.b).filter(u=>!v.at||within(e.b,u,point(e.b,v.at),v.r??3))){u.hp=Math.min(u.maxHp,u.hp+Math.round(u.maxHp*(v.hp||0)));u.focus=Math.min(u.maxFocus,u.focus+Math.round(u.maxFocus*(v.focus||0)));}},
 // What was hanging falls on whoever stands there, friend or foe.
 crush:(app,v)=>{const e=app.engine,b=e.b;for(const u of [...b.units])if(alive(u)&&!u.honroCivilian&&within(b,u,point(b,v.at),v.r??2.6))e.hurt(u,Math.round(u.maxHp*(hero(u)?v.hero??.3:v.share??.7)),'',false,undefined,undefined,'environment');},
 // The bell of the mountain, as far off as it is: 0 beside it, 1 through rock.
 bell:(app,far)=>{G.HonroMukjongAudio?.toll(app,far);},
 sound:(app,name)=>{field()?.journeyCue?.(app,name);},
 // A choice the next chapter starts from.
 // A flag that later chapters start with.
 keep:(app,v)=>{const kept=app.profile.honroAct2Kept??={};for(const id of list(v))kept[id]=true;},
 // On an order, whoever is left of a rank gets behind his shield.
 brace:(app,v)=>{const b=app.engine.b;for(const g of list(v.units))for(const u of members(b,g))if(alive(u)&&foe(u))u.shield=Math.max(u.shield||0,Math.round(u.maxHp*(v.share??.2)));},
 // The road is shut for good: what is said is why.
 lose:(app,v)=>{state(app.engine.b).failed=v;},
 // A picture of the archer as he is at this moment, for a chapter much later. Taken once.
 snapshot:(app,name)=>{const p=app.profile;if(p[name])return;const u=unit(app.engine.b,'p-archer');p[name]=JSON.parse(JSON.stringify({stage:app.engine.b.honroStage,round:app.engine.b.round,hero:p.heroes?.archer??null,equipment:p.equipment?.archer??null,skills:u?.skills??null}));},
 remember:(app,v)=>{(app.profile.honroAct2Ways??={})[app.engine.b.honroStage]=v;}
};
const b0=app=>{app.engine.b.sceneVersion=(app.engine.b.sceneVersion||0)+1;};
function run(app,effects,ctx={}){
 // Every reinforcement of this moment stands on real ground, or none come yet.
 for(const e of effects||[])if(e.spawn&&test(app.engine.b,e.if)&&!list(e.spawn).every(g=>spawn(app,g)))return false;
 for(const e of effects||[]){
  if(e.if&&!test(app.engine.b,e.if))continue;
  for(const [verb,v] of Object.entries(e)){
   if(verb==='if')continue;
   if(!verbs[verb])throw Error('Unknown act-2 effect '+verb);
   verbs[verb](app,v,ctx);
  }
 }
 app.dirty=true;
 return true;
}
function complete(app,s,actor,how){
 const e=app.engine,b=e.b,a=memory(b);
 if(a.done[s.id])return;
 a.done[s.id]=true;a.checkpoints.push({id:s.id,round:b.round});
 const m=marker(b,s.id);if(m)m.collected=true;
 flag(b,s.id);
 const key=how==='or'&&app.stage.beats?.[s.id+':or']?s.id+':or':s.id;
 run(app,s.effects,{actor});
 if(!beat(app,key)&&s.note)app.event(s.note,{kind:'narration',source:'objective:'+s.id});
 app.dirty=true;
}
// What someone stops to look at is spoken of there and then, not when the turn
// has gone by.
function atOnce(app,say){app.storyAtOnce=true;try{return say();}finally{delete app.storyAtOnce;}}
function use(app,m){
 const s=steps(app.engine.b).find(q=>q.id===m.id)||uses(app.engine.b).find(q=>q.id===m.id);
 return s?.free||app.engine.flow?atOnce(app,()=>act(app,m)):act(app,m);
}
function act(app,m){
 const e=app.engine,b=e.b;
 if(!eligibility(app,m).ok)return false;
 const s=steps(b).find(q=>q.id===m.id),O=G.HonroObjectiveContributions;
 if(!s){
  const u=uses(b).find(q=>q.id===m.id);
  if(!run(app,u.do,{actor:e.active}))return false;
  if(!u.again)m.collected=true;
  if(u.free||e.flow){app.dirty=true;return true;}
 }else{
  if(s.kind==='rescue'){
   const person=unit(b,m.target);
   O?.approach(b,s.id,heroes(b),person,220,true);
   if(s.spirit)verbs.dispel(app,s.spirit);
   verbs.free(app,m.target);memory(b).rescued.push(person.id);
  }
  O?.interact(b,s.id,e.active,{rescue:s.kind==='rescue'});
  // Work that one pair of hands knows and the others only manage.
  if(s.effort){
   const c=state(b).counts,key='effort:'+s.id;
   c[key]=(c[key]||0)+1/(s.effort[e.active.cls]??s.effort.any??1);
   if(c[key]<.99){speak(app,'events.'+s.id+'-again',words(b,'events.'+s.id+'-again'));e.finishAction();app.dirty=true;return true;}
  }
  complete(app,s,e.active,'use');
  if(e.flow)return true;
  if(s.free){app.checkMission(e);app.dirty=true;return true;}
 }
 if(!app.checkMission(e))e.finishAction();
 app.dirty=true;return true;
}

// --- The clock of a battle ----------------------------------------------
function holds(app,s){
 const b=app.engine.b,a=memory(b),h=(a.holds??={})[s.id]??={progress:0,lastRound:b.round};
 const at=where(b,s),guards=heroes(b).filter(u=>(!s.requiredClass||u.cls===s.requiredClass)&&within(b,u,at,s.radius??5));
 const contested=s.contest?b.units.some(u=>foe(u)&&u.awake!==false&&within(b,u,at,s.contest)):false;
 const ok=(s.while?test(b,s.while):guards.length>0)&&!contested,before=h.progress;
 h.guarded=ok;h.contested=contested;
 if(ok&&!a.events['story:'+s.id]&&app.actorBoundary){a.events['story:'+s.id]=true;beat(app,s.id+':start');run(app,s.start);}
 if(b.round>h.lastRound){
  if(ok&&(h.primed||s.while))h.progress++;
  h.lastRound=b.round;app.dirty=true;
  if(h.progress>before)beat(app,s.id+':'+h.progress);
 }
 h.primed=ok;
 G.HonroObjectiveContributions?.maintain(b,s.id,h,guards,h.progress>before,s.rounds,ok,h.progress!==before);
}
function rules(app){
 const b=app.engine.b,s=state(b),boundary=!!app.actorBoundary||!!app.engine.noncombatWalk?.();
 for(const r of spec(b).rules||[]){
  if(s.fired[r.id]&&!r.again&&!r.each)continue;
  if(!r.now&&!boundary)continue;
  if(r.each){if((s.fired[r.id]??1)>=b.round)continue;}
  const on=test(b,r.when);
  if(r.again){if(!on){delete s.fired[r.id];continue;}if(s.fired[r.id])continue;}
  if(!on){if(r.each)s.fired[r.id]=b.round;continue;}
  const ctx={},u=app.engine.active;
  // Come to a place on foot, or touched: the words belong to that moment. What
  // a shot sets off is told when the shot is over.
  const calm=r.now&&(b.phase==='aim'||!!app.engine.flow)&&hero(u)&&!u.airborne&&!u.jumping,go=()=>run(app,r.do,ctx);
  if(!(calm?atOnce(app,go):go()))continue;
  s.fired[r.id]=r.each?b.round:b.round||1;
  if(ctx.warped)delete s.fired[r.id];
  if(app.dialogue)return;
 }
}
// The way out, reached with work left behind: say so once instead of nothing.
function early(app){
 const b=app.engine.b,s=state(b),q=steps(b).filter(v=>!v.optional).at(-1);
 if(!app.actorBoundary||q?.kind!=='reach'||s.fired['ahead:'+q.id]||!satisfied(b,q))return;
 const now=current(b);
 if(!now)return;
 s.fired['ahead:'+q.id]=b.round||1;
 app.notify('먼저 할 일 · '+(now.title||now.label));
}
// White mist gives everyone back to the place they set out from.
function mist(app){
 const e=app.engine,b=e.b,m=spec(b).mist,f=field();
 if(!m||!f?.journeyBelow||m.until&&test(b,m.until))return;
 let walked=false;
 for(const u of f.journeyBelow(e,m.below)){
  if(!f.journeyPlace(e,u,m.to))continue;
  if(hero(u)){walked=true;state(b).veil={kind:'mist',at:b.round,n:(state(b).veil?.n||0)+1};}
 }
 if(walked&&!state(b).flags.misted){flag(b,'misted');speak(app,'events.misted',words(b,'events.misted'));}
}
function tick(app,dt){
 const e=app.engine,b=e.b;
 if(!active(b)||['won','lost'].includes(b.phase))return;
 field()?.journeyStep?.(app,dt);
 if(app.dialogue||app.modal?.classList.contains('open'))return;
 const a=memory(b),party=heroes(b);
 if(e.active?.side===0)a.viewerId=e.active.id;
 if(spec(b).firstSpirit)A.firstSpiritEncounter(app,party);
 mist(app);
 rules(app);
 early(app);
 for(let guard=0;guard<8;guard++){
  const next=readySteps0(b).find(s=>!a.done[s.id]&&satisfied(b,s));
  if(!next)break;
  const how=next.or&&test(b,next.or)?'or':'done';
  if(next.kind==='reach')G.HonroObjectiveContributions?.arrive(b,next.id,party.filter(u=>within(b,u,where(b,next),next.radius??3.2)).slice(0,1),()=>true);
  complete(app,next,e.active,how);
 }
 for(const s of readySteps(b))if(s.kind==='hold')holds(app,s);
 G.HonroObjectiveContributions?.observe(b,party);
 if(!e.flow)app.checkMission(e);
}
// The step the party is on, with its peers and side work, finished or not.
function readySteps0(b){
 const done=memory(b).done,s=steps(b).find(q=>!q.optional&&!done[q.id]);
 return steps(b).filter(q=>!done[q.id]&&(q.optional||q.id===s?.id||s?.parallelGroup&&q.parallelGroup===s.parallelGroup)&&open(b,q));
}

function view(b){
 const all=steps(b),need=all.filter(s=>!s.optional),left=need.filter(s=>!memory(b).done[s.id]&&!satisfied(b,s)),s=left[0];
 // Reached or finished, and still hunted: the picture after it has to wait.
 const held=need.length>0&&(!s||(s.quiet||finale(b,s))&&fulfilled(b,s)),threats=held?hunters(b):[];
 const complete=!s&&held&&!threats.length;
 const mark=q=>{const u=q.target&&unit(b,q.target),p=u||where(b,q)||{};
  return {id:q.id,kind:['reach','escort'].includes(q.kind)?'exit':q.kind==='destroy'?'seal':'interact',x:p.x||0,y:u?u.y-u.h:p.y||0,label:q.label,done:satisfied(b,q)};};
 return {complete,objectiveReady:complete,minimumRound:1,settleRounds:0,summary:s?s.label:'',threats,
  targets:readySteps(b).filter(q=>!q.optional&&!q.nowhere).map(mark),allTargets:all.filter(q=>!q.nowhere).map(mark)};
}
function failure(b){
 if(state(b).failed)return state(b).failed;
 if(b.units.some(u=>u.honroProtected&&!alive(u)))return spec(b).lost||'지키던 사람을 잃었습니다.';
 const need=steps(b).filter(s=>!s.optional&&!memory(b).done[s.id]&&s.requiredClass&&!s.or).map(s=>s.requiredClass);
 for(const cls of new Set(need))if(!heroes(b).some(u=>u.cls===cls))return G.HONRO_CONTENT.hero[cls].name+' 없이는 남은 일을 마칠 수 없습니다.';
 return null;
}
// An interaction that belongs to a person follows that person.
const target=(b,m)=>{const u=m.target&&unit(b,m.target);return u?(alive(u)?u:null):m;};

// --- Authoring -----------------------------------------------------------
const legacy=['honroEncounterDensityRevision','honroEncounterDensityActivation','honroNarrativePressure','honroBellAnomalyRevision','honroDrainRevealTerrains','honroMonsterRework','honroRouteSpec','honroEntryVariants','honroStoryAnomalyRevision','honroStoryAnomalyEnvironment','honroQuietFuneral','honroAct2PacingRevision','honroCaveHangingClue','honroCaveApproach','honroCaveEnvelope'];
function initial(old){
 const out={};
 for(const [key,value] of Object.entries(old||{}))
  if(!legacy.includes(key)&&!/^honro(Stage\d|Quarry|VerticalStage|Temple|Worksite|Bell|Ravine)/.test(key))out[key]=value;
 out.honroCaveForms=[];
 return out;
}
function person(row){
 const {id,name,hp=260,h=92,r=20,protect=false,...rest}=row;
 return {id,kind:'object:civilian',team:'npc',x:400,y:400,facing:1,label:name,
  stageOverrides:{hp,maxHp:hp,h,r,honroCivilian:true,fixed:true,...(protect?{honroProtected:true}:{honroNonlethal:true}),...rest.traits}};
}
function chapter(st,plan){
 const mine=plan.steps.map(s=>({...s}));
 const marks=[...mine.filter(s=>['interact','rescue','hold','reach','escort','destroy','defeat','when'].includes(s.kind)),...(plan.uses||[])]
  .map(s=>({id:s.id,type:'act2',action:'act2',x:400,y:400,label:s.label,...(s.requiredClass?{requiredClass:s.requiredClass}:{}),...(s.target?{target:s.target}:{}),...(s.verb?{verb:s.verb}:{}),...(s.range?{range:s.range*M}:{})}));
 return {...st,name:plan.name||st.name,encounters:[],events:[],objectives:[],routes:[],
  terrains:(st.terrains||[]).filter(t=>!t.properties?.honroSeal&&!t.properties?.honroBinding&&!t.properties?.honroBellRelease),
  units:[...st.units.filter(u=>u.team==='player'),...(plan.units||[]).map(person)],markers:marks,
  initialState:{...initial(st.initialState),honroAct2Steps:mine,
   honroJourney:{version:1,flags:{},counts:{},fired:{},at:{},spawned:{},hidden:{},walks:{}}}};
}
function author(project){
 return {...project,stages:project.stages.map(st=>{const plan=st.metadata?.campaign&&data()[st.metadata.stageId];return plan?chapter(st,plan):st;})};
}
// Deployed off stage until something calls them in.
function prepareFresh(b){
 if(!active(b))return;
 const s=state(b);
 for(const row of spec(b).units||[])if(row.offstage){const u=b.units.find(q=>q.id===row.id);if(u){s.hidden[u.id]=u;b.units=b.units.filter(q=>q!==u);}}
 for(const id of spec(b).flags||[])flag(b,id);
}

const subdue=A.subdue;
function attach(app,e){
 const hurt=e.hurt.bind(e),manifest=e.manifest.bind(e);
 e.manifest=function(target,...args){const out=manifest(target,...args);if(target.honroSpirit&&target.manifested)target.formDamageTakenBonus=Math.max(target.formDamageTakenBonus||0,.92);return out;};
 e.hurt=function(u,amount,...args){
  // Bystanders are never the price of an arrow.
  if(u?.honroSubdued||u?.honroCivilian&&(u.honroResolved||!u.honroProtected))return;
  const from=e.unit(args[0]);
  if(u?.honroProtected&&from?.side===0)return;
  const out=hurt(u,amount,...args);
  subdue(e,u,from);
  return out;
 };
}
const mine={steps,satisfied,current,readySteps,eligibility,use,tick,failure,attach,state:view,
 retiredSafety:()=>false,prerequisite:(b,id)=>!!memory(b).done[id],interactionThreats:()=>[],enemiesFor:()=>[],wave:()=>false};
const battle=args=>args[0]?.engine?.b||args[0]?.b||args[1]?.b||args[0];
for(const [name,own] of Object.entries(mine)){
 const before=A[name];
 A[name]=(...args)=>active(battle(args))?own(...args):before(...args);
}
G.HonroAct2Journey={author,active,atOnce,spec,state,test,run,near,within,point,offered,ahead,early,open,target,flag,prepareFresh,satisfied,steps,readySteps,members};
})(globalThis);
