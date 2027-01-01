(function(G){'use strict';
// The practice field runs the ordinary battle and the ordinary camp window. It adds only
// a growth record that may be changed freely, and a way to put the field back.
const C=G.HONRO_CORE,H=G.HONRO_CONTENT,S=C.SKILLS,heroes=['archer','mage','knight','occultist'];
const clone=x=>JSON.parse(JSON.stringify(x)),F=G.HonroTrainingField;
// 이번 방문의 고른 것들. 들어설 때마다 새 하늘과 새 무리를 만난다.
const fresh=()=>({herdSeed:F.freshSeed(),skySeed:F.freshSeed(),time:'any',weather:'any',wind:null,foeLevel:null,idle:false,focus:false,respawn:false,readout:false});
let options=fresh();

/** A copy of the journey's record. Nothing chosen here returns to the journey. */
function profile(source){
 const p=clone(source),joined=source.recruited.filter(cls=>heroes.includes(cls));
 delete p.honroBattle;delete p.honroCampPending;
 p.recruited=heroes.slice();
 // Someone not met yet stands at the level of the one who has come furthest.
 const reached=Math.max(0,...joined.map(cls=>source.heroes[cls].xp));
 for(const cls of heroes){
  const h=p.heroes[cls];
  if(!joined.includes(cls))h.xp=Math.max(h.xp,reached);
  if(!h.honroDebugSkills)for(const t of C.TALENTS)if(t.cls===cls&&!t.passive)h.ranks[t.id]=Math.max(1,h.ranks[t.id]||0);
  h.honroDebugSkills=h.honroFreeTraining=true;C.sanitizeLoadout(p,cls);
 }
 options=fresh();
 return G.HonroEquipment.debug(p);
}
/** 모든 기예를 한 경지로 맞춘다. 기본기는 늘 1경지다. */
function rankAll(app,rank){
 const cls=app.cls,h=app.profile.heroes[cls];
 for(const t of C.TALENTS)if(t.cls===cls&&!S[t.id]?.basic)h.ranks[t.id]=Math.min(rank,t.maxRank);
 C.sanitizeLoadout(app.profile,cls);app.saveCampAllocation(cls);app.showCamp(cls);
}
/** Bring one skill along, as the camp window's "체험" asks. */
function carry(p,id){
 const s=S[id],h=p.heroes[s.cls],set=p.loadouts[s.cls];
 if(s.basic)return;
 h.ranks[id]=Math.max(1,h.ranks[id]||0);
 if(s.passive||set.includes(id))return;
 set[[1,2,3].find(i=>!set[i])??1]=id;
 C.sanitizeLoadout(p,s.cls);
}
const controls=()=>[['training-kit','records','기예·장비'],['training-field','ridge','무리와 풍경'],['training-reset','retry','다시 세우기']].map(([action,mark,name])=>
 `<button class="icon field-tool" data-action="${action}" aria-label="${name}">${G.HonroMenuUI.insignia(mark)}</button>`).join('');

function practiceHero(b){return b.units.find(v=>v.side===0&&!v.summoned&&!v.enthrall&&v.id.startsWith('p-'))||b.units.find(v=>v.side===0&&!v.summoned&&!v.enthrall);}
function busy(app){
 const b=app.engine?.b,old=b&&practiceHero(b);
 return !!(old&&(b.phase!=='aim'||b.side!==0||b.summonTurn||b.projectiles?.some(p=>p.owner===old.id)));
}
function open(app){
 app.maintenanceEntryTab='skills';
 G.HonroMaintenance.render(app,app.trainingClass);
}
/** The window has closed over the field: the hero takes up what was chosen there. */
function apply(app){
 const b=app.engine.b,old=practiceHero(b),cls=app.cls,p=app.profile;
 if(!old)return;
 const kit=cls=>JSON.stringify([cls,p.loadouts[cls],p.tuning[cls]??.5,p.heroes[cls]]);
 const worn=JSON.stringify([old.cls,old.loadout,old.tune,b.heroes[old.cls]]);
 if(kit(cls)===worn)return;
 // An enemy turn or a shot in flight keeps its actors. The choice waits for the hero's own turn.
 if(busy(app)){app.trainingQueued=true;return;}
 delete app.trainingQueued;
 const before=old.loadout,changed=old.cls!==cls;
 app.trainingClass=cls;
 for(const person of heroes)b.heroes[person]=clone(p.heroes[person]);
 let u=old;
 if(changed){
  // Keep the practice actor ID so deployed effects and summons retain their owner.
  u=C.makeUnit(cls,0,old.x,old.y,{id:old.id,name:H.hero[cls].name,loadout:[...p.loadouts[cls]],tune:p.tuning[cls]??.5});
  C.applyHero(u,b.heroes[cls],true);
  Object.assign(u,{spawnX:old.spawnX,spawnY:old.spawnY,vx:old.vx,vy:old.vy,angle:old.angle,lastPower:old.lastPower,facing:old.facing,acted:old.acted,cooldowns:{}});
  // Keep the foot in place when the old and new bodies have different heights.
  u.y+=(u.h-old.h)/2;u.spawnY+=(u.h-old.h)/2;
  u.tvHeading=old.tvHeading;u.tvStride=old.tvStride;
  if(old.tvCteSupport)u.tvCteSupport={...old.tvCteSupport};
  b.units[b.units.indexOf(old)]=u;
 }else{
  u.loadout=[...p.loadouts[cls]];u.tune=p.tuning[cls]??.5;
  C.applyHero(u,b.heroes[cls],false,'equipment');
 }
 b.sceneVersion++;
 const fresh=u.loadout.find(id=>id&&!before.includes(id));
 app.selected=app.selectedByUnit[u.id]=!changed&&fresh||(u.loadout.includes(app.selected)?app.selected:fresh||u.loadout[0]);
 app.charging=false;app.scene.previewKey='';
 app.audio?.skills?.prepareParty?.(b.units);
 app.scene.syncAim3d?.();
 app.updateHUD(true);
 if(changed)G.HonroTopview?.prepareTrainingActor?.(app);
}
setInterval(()=>{
 const app=G.HonroApp;if(!app?.trainingQueued)return;
 if(!app.training||app.engine?.b?.mode!=='practice'){delete app.trainingQueued;return;}
 if(app.screen!=='battle'||busy(app)||app.canInput?.()===false)return;
 apply(app);
},150);

// ---- 무리와 풍경 ------------------------------------------------------------
const winds=[['any','무작위'],['-20','동풍 20'],['-8','동풍 8'],['0','무풍'],['8','서풍 8'],['20','서풍 20']];
const tick=(key,title)=>`<div class="setting"><label for="field-${key}">${title}</label><input id="field-${key}" type="checkbox" data-field="${key}" ${options[key]?'checked':''}></div>`;
function fieldWindow(app){
 const {choice,group,shell}=G.HonroMenuUI,pick=(key,title,values,value)=>{
  const row=choice('field-'+key,title,values,value,`data-field="${key}"`);
  return values.length>4?row.replace('setting choice','setting choice many'):row;
 };
 const b=app.engine.b,now=F.sky(options),linked=options.foeLevel===null,level=options.foeLevel??F.matched(practiceHero(b).level);
 const named=table=>[['any','무작위'],...Object.entries(table).map(([id,[name]])=>[id,name])];
 shell(app,'무리와 풍경',group('풍경',pick('time',`시간대 · ${F.hours[now.time][0]}`,named(F.hours),options.time)+pick('weather',`날씨 · ${F.weathers[now.weather][0]}`,named(F.weathers),options.weather)
   +pick('wind',`바람 · ${windName(now.wind)}`,winds,options.wind??'any')+'<button class="menu-row" data-action="training-sky">다른 풍경</button>')
  +group('무리',pick('linked','적의 레벨',[['1','동행과 같이'],['0','직접 정하기']],linked?'1':'0')
   +(linked?'':`<div class="volume-setting"><label for="field-foeLevel">적의 레벨<output>${level}</output></label><input type="range" id="field-foeLevel" data-field="foeLevel" min="1" max="${C.MONSTER_LEVEL_MAX}" step="1" value="${level}" oninput="this.previousElementSibling.lastElementChild.textContent=this.value"></div>`)
   +pick('idle','적의 행동',[['0','싸운다'],['1','가만히 있는다']],options.idle?'1':'0')
   +pick('respawn','쓰러진 무리',[['0','그대로 둔다'],['1','다시 나타난다']],options.respawn?'1':'0')+'<button class="menu-row" data-action="training-herd">다른 무리</button>')
  +group('수련',tick('focus','기력 무제한')+tick('readout','최근 발사 결과')),{kind:'field-dialog'});
}
const windName=v=>v?`${v>0?'서풍':'동풍'} ${Math.abs(v)}`:'무풍';
/** 선택 하나가 바뀌었다. 하늘과 규칙은 전투를 둔 채, 적의 레벨은 무리를 다시 세워 반영한다. */
function change(app,el){
 if(!app.training||!app.engine)return;
 const key=el.dataset.field,v=el.value,b=app.engine.b,scroll=app.modal.querySelector('.menu-body')?.scrollTop||0;
 if(key==='time'||key==='weather')options[key]=v;
 else if(key==='wind')options.wind=v==='any'?null:+v;
 else if(key==='linked')options.foeLevel=v==='1'?null:F.matched(practiceHero(b).level);
 else if(key==='foeLevel')options.foeLevel=+v;
 else if(key==='focus'||key==='readout')options[key]=el.checked;
 else options[key]=v==='1';
 if(['time','weather','wind'].includes(key))F.setSky(b,options);
 if(key==='linked'||key==='foeLevel')app.trainingRestand=true;
 F.rule(b,options);refill(b);showReadout(app);
 if(['time','weather','wind','linked'].includes(key)){
  fieldWindow(app);app.modal.querySelector('.menu-body').scrollTop=scroll;
  app.modal.querySelector(`[data-field="${key}"]:checked`)?.focus({preventScroll:true});
 }
}
function act(app,action){
 if(action==='training-field')return fieldWindow(app);
 if(action==='training-sky'){
  // 고정한 것은 남기고, 방금 본 하늘은 피한다.
  const before=F.sky(options),looks=o=>{const s=F.sky(o);return s.time+s.weather+(s.wind>0);};
  for(let n=0;n<12;n++){options.skySeed=F.freshSeed();if(looks(options)!==before.time+before.weather+(before.wind>0))break;}
  F.setSky(app.engine.b,options);app.scene.previewKey='';return fieldWindow(app);
 }
 options.herdSeed=F.freshSeed();again(app);
}
const again=app=>{delete app.trainingRestand;app.launch(1,true,app.selected);};

// ---- 전투에 얹는 수련 규칙 -----------------------------------------------------
const refill=b=>{const u=b.practiceFocus&&practiceHero(b);if(u)u.focus=u.maxFocus;};
const spent=(b,u)=>u.gleaned||!b.units.includes(u);
/** 무리 하나가 모두 쓰러지고 시체도 쓰임을 다하면, 다음 차례에 그 자리를 다시 채운다. */
function revive(app,e){
 const b=e.b;if(!options.respawn)return;
 const fallen=b.practiceFallen??={};
 for(const [group,z] of F.herd(options.herdSeed).entries()){
  const all=b.units.filter(u=>u.honroTrainingZone===z.id&&!u.enthrall);
  if(all.some(u=>!u.dead)||b.units.some(u=>u.glean&&!u.dead&&all.some(v=>v.id===u.glean.corpse))){delete fallen[z.id];continue;}
  fallen[z.id]??=b.round;
  if(all.length){if(all.every(u=>spent(b,u))||b.round-fallen[z.id]>=3){b.units=b.units.filter(u=>!all.includes(u));b.sceneVersion++;}continue;}
  delete fallen[z.id];
  const news=F.stand(b,options,z,group,1000+b.nextId++*20);
  if(G.HonroTopview.placePractice(b,news))b.units.push(...news);
  b.sceneVersion++;
 }
}
let shot=null;
// 상대 차례가 오면 그 발사의 셈을 닫는다.
const ours=b=>!!shot&&b.side===0&&b.round===shot.round;
function showReadout(app){
 let node=app.root.querySelector('.field-readout');
 if(!options.readout){node?.remove();return;}
 if(!node){node=document.createElement('output');node.className='field-readout';app.root.querySelector('.battle-head')?.after(node);}
 const text=shot?[['피해',Math.round(shot.damage)],['타수',shot.hits],['충격량',Math.round(shot.impulse)+' N·s'],['최대 변위',shot.reach.toFixed(1)+' m']].map(([k,v])=>`${k} ${v}`).join(' · '):'';
 if(node.textContent!==text)node.textContent=text;
 node.hidden=!text;
}
function attach(app,e){
 const b=e.b,foot=u=>u.hpx?.position??e.actorWorld?.(u);shot=null;
 F.rule(b,options);refill(b);
 const fire=e.fire.bind(e),hurt=e.hurt.bind(e),round=e.newRound.bind(e),foes=e.combatEnemies.bind(e),event=e.onEvent;
 e.fire=(...args)=>{
  const u=e.active,own=u?.side===0&&!u.summoned,done=fire(...args);
  if(done&&own&&!e.previewing){
   shot={round:b.round,damage:0,hits:0,impulse:0,reach:0,from:new Map(b.units.filter(v=>v.side===1&&!v.dead).map(v=>{const p=foot(v);return [v.id,p&&{x:p.x,y:p.y,z:p.z}];}))};
   refill(b);
  }
  return done;
 };
 e.hurt=(u,...args)=>{const before=u.hp,out=hurt(u,...args);if(ours(b)&&!e.previewing&&u.side===1&&u.hp<before){shot.damage+=before-u.hp;shot.hits++;}return out;};
 e.onEvent=ev=>{if(ours(b)&&ev.name==='hpxImpulse')shot.impulse+=ev.impulse;event(ev);};
 e.newRound=()=>{round();revive(app,e);refill(b);};
 e.combatEnemies=()=>b.practiceIdle?[]:foes();
 shot=null;showReadout(app);
}
function measure(app){
 const e=app.engine,b=e.b;
 if(ours(b))for(const [id,p] of shot.from){
  const u=p&&e.unit(id),q=u&&(u.hpx?.position??e.actorWorld?.(u));
  if(q)shot.reach=Math.max(shot.reach,Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z));
 }
 showReadout(app);
}
setInterval(()=>{
 const app=G.HonroApp;if(!app?.training||app.screen!=='battle'||app.engine?.b?.mode!=='practice')return;
 if(app.trainingRestand&&!app.modal.classList.contains('open')&&!busy(app))return again(app);
 if(options.readout)measure(app);
},150);
const world=(stage,p,cls)=>F.battle(stage,p,cls,options);
G.HonroTraining={profile,carry,controls,open,apply,world,attach,act,change,rankAll,get options(){return options;}};
})(globalThis);
