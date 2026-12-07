(function(G){'use strict';
const active=b=>b?.honroAct5===1&&!b.honroCustom;
const design=b=>b.honroMap.act5;
const memory=b=>b.honroState.act5??={step:0,beats:{}};
const alive=u=>u&&!u.dead&&u.hp>0;
const heroes=b=>b.units.filter(u=>u.side===0&&!u.summoned&&alive(u)&&
 !(design(b).encounterVersion>=6&&u.enthrall));
const escorts=b=>b.units.filter(u=>u.honroAct5Escort);
const group=(b,key)=>b.units.filter(u=>design(b).groups[key]?.includes(u.id));
const near=(u,{x,y},radius=185,height=115)=>Math.abs(u.x-x)<=radius&&Math.abs(u.y-y)<=height&&!u.airborne;
const revised=b=>active(b)&&design(b)?.encounterVersion>=2;
const focused=b=>active(b)&&design(b)?.encounterVersion>=3;
const engaged=b=>active(b)&&design(b)?.encounterVersion>=5;
const reachSites=(b,key)=>[key,...(design(b).reachAlternates?.[key]||[])].map(site=>design(b).sites[site]);
const combatIds=(b,key)=>design(b).required?.[key]||design(b).groups[key]||[];
const floorHP=u=>Math.ceil(u.maxHp*.29);
const restrained=(b,u)=>u.bound>0||u.stun>0||u.stunnedRound===b.round||u.airborne||u.carriedBy!==undefined;

function contesting(b,key){
 const contest=design(b).contest?.[key];
 if(!contest)return [];
 return group(b,contest.group).filter(u=>u.side===1&&alive(u)&&!restrained(b,u)&&
  near(u,design(b).sites[key],contest.radius,contest.height));
}
function guardedGround(b,key){
 return heroes(b).some(u=>near(u,design(b).sites[key],215))&&!contesting(b,key).length;
}
function passageSite(b,route){
 return route.sites[memory(b).laneSteps?.[route.id]||0];
}
function passageOpen(app,b,key){
 const m=memory(b),routes=design(b).passages?.[key];
 if(!routes)return ['rootsUpper','rootsLower'].some(lane=>!fightTargets(b,lane).length);
 for(const route of routes){
  const site=passageSite(b,route);
  if(!site)return true;
  if(!guardedGround(b,site))continue;
  const steps=m.laneSteps??={};
  steps[route.id]=(steps[route.id]||0)+1;app.dirty=true;
  if(steps[route.id]===route.sites.length)return true;
 }
 return false;
}
function blockingEscort(b,foe,guest){
 return foe.side===1&&alive(foe)&&!foe.honroObjectiveTarget&&!restrained(b,foe)&&
  foe.x>guest.x&&foe.x-guest.x<115&&Math.abs(foe.y-guest.y)<80;
}
function escortThreats(b){
 if(!engaged(b))return [];
 const moving=escorts(b).filter(alive);
 return b.units.filter(u=>moving.some(guest=>blockingEscort(b,u,guest)));
}
function wakeEligible(b,u,allies,activeRange){
 const wake=engaged(b)&&design(b).wakeGroups?.[u.group];
 if(!wake)return undefined;
 if(wake.after&&!passed(b,wake.after))return false;
 const radius=wake.distance+(activeRange===1600?0:320);
 return allies.some(p=>{
  const dy=Math.abs(p.y-u.y),d=Math.hypot(p.x-u.x,dy*.72);
  return d<radius&&dy<=(wake.height??Infinity)||
   wake.keys.includes(phase(b)?.[1])&&d<radius+260&&dy<=(wake.height??Infinity)+120;
 });
}
function damageFloor(b,u){
 if(!active(b)||u.side!==1)return 0;
 if(b.honroStage===43&&design(b).groups.commander.includes(u.id)){
  return revised(b)&&group(b,'banner').some(alive)?Math.ceil(u.maxHp*.73):floorHP(u);
 }
 if(revised(b)&&b.honroStage===45&&u.honroAct5Role==='elite'&&group(b,'bier').includes(u)&&group(b,'tether').some(alive))
  return Math.ceil(u.maxHp*.62);
 return 0;
}
const phase=b=>design(b).flow[memory(b).step];
const target=(id,kind,point,label)=>({id,kind,x:point.x,y:point.y,label});
function state(b){
 const d=design(b),m=memory(b),row=phase(b),party=heroes(b),all=d.flow.map(([,key,text],i)=>({...target('a5-step-'+i,'route',d.sites[key],text),done:i<m.step}));
 let text=row?.[2],targets=[],complete=false;
 if(!row){
  const n=party.filter(u=>near(u,d.sites.exit,315)).length;
  const needed=Math.min(party.length,d.exitParty??party.length);
  complete=needed>0&&n>=needed;
  text=complete?'출구 도달':(b.honroStage===46?'동쪽 절벽 아래 석단으로 이동':b.honroStage===47?'오른쪽 상층 비상 통로로 이동':'생존 동행을 출구로 이동')+' · '+n+'/'+needed;
  targets=[target('a5-exit','exit',d.sites.exit,text)];
 }else{
  const [kind,key]=row,point=d.sites[key];
  if(kind==='fight'||kind==='subdue'){
   const enemies=fightTargets(b,key);
   if(b.honroStage===45&&key==='tether'&&enemies[0]?.honroObjectiveTarget)text='상여에 연결된 결박 파괴';
   const hint=G.HonroObjectiveGuide.hostileHint(b,enemies,text);
   targets=hint.targets;
   if(kind==='subdue'&&enemies.length)text+=' · 남은 체력 '+Math.ceil(enemies[0].hp)+'/'+enemies[0].maxHp;
   else if(enemies.length)text=enemies.every(u=>u.honroObjectiveTarget)?text+' · '+enemies.map(u=>u.name+' '+Math.ceil(u.hp)+'/'+u.maxHp).join(', '):hint.text;
   if(kind==='subdue'&&row[3]&&fightTargets(b,row[3]).length){
    const guards=G.HonroObjectiveGuide.hostileHint(b,fightTargets(b,row[3]),'곁에서 깨어난 군령 갑주 제압');
    text+=' · '+guards.text;targets.push(...guards.targets);
   }
   if(focused(b)&&b.honroStage===41&&key==='watch')text+=' · 도식은 천막 뒤에서 대기';
   if(revised(b)&&key==='drum'&&enemies.length&&!m.waves?.[d.waves[0].id])
    text+=' · 다음 적 턴이 끝나기 전에 막으면 증원 없음';
  }else if(kind==='pass'){
   const routes=d.passages?.[key];
   if(routes){
    text='한쪽 길만 확보 · 아래 골 돌진과 위 뿌리의 수목귀 예고에 주의';
    targets=routes.flatMap(route=>{
     const site=passageSite(b,route);
     if(!site)return [];
     const guards=contesting(b,site),label=d.contest[site].label||route.label;
     return [target('a5-passage-'+route.id,'route',d.sites[site],label+(guards.length?' · 전위 '+guards.length+'기':' · 통과'))];
    });
   }else{
    const upper=fightTargets(b,'rootsUpper'),lower=fightTargets(b,'rootsLower');
    text='위 뿌리 능선 '+upper.length+'기 또는 아래 골 '+lower.length+'기 · 한쪽 길만 확보';
    targets=G.HonroObjectiveGuide.hostileTargets(b,[...upper,...lower]);
   }
  }else if(kind==='escort'){
   const residents=escorts(b).filter(alive),arrived=residents.filter(u=>near(u,point));
   text+=' · '+arrived.length+'/'+escorts(b).length+' · 같은 층에서 앞서 이동';
   const blockers=row[3]?fightTargets(b,row[3]):[],nearby=escortThreats(b).filter(u=>!blockers.includes(u));
   if(blockers.length){
    const hint=G.HonroObjectiveGuide.hostileHint(b,blockers,'아래 후송로의 차단병 제압');
    text+=' · '+hint.text;targets.push(...hint.targets);
   }
   if(nearby.length){
    const hint=G.HonroObjectiveGuide.hostileHint(b,nearby,'호송 바로 앞의 적을 밀어내거나 제압');
    text+=' · '+hint.text;targets.push(...hint.targets);
   }
   if(focused(b)&&b.honroStage===42&&fightTargets(b,'drum').length&&!m.waves?.[d.waves[0].id])
    text+=' · 성책 위 군북을 부수면 증원 차단';
   targets.push(target('a5-escort-destination','route',point,'호송 도착지'));
   const next=residents.find(u=>!near(u,point));
   if(next)targets.unshift({...target(next.id,'escort',{x:next.x,y:next.y-next.h},next.name+' · 엄호'),unitId:next.id});
  }else if(kind==='hold'){
   text+=heroes(b).some(u=>near(u,point,260))?' · 적 턴 1회 동안 자리 지키기':' · 동행을 중앙 석단에 배치';
   targets=[target('a5-hold','route',point,text)];
  }else {
   targets=[target('a5-step-'+m.step,kind==='use'?'interact':'route',point,text)];
   if(kind==='reach'&&reachSites(b,key).length>1){
    const [upper,lower]=reachSites(b,key);
    text='위 뿌리 능선 또는 아래 골의 거목에 접근';
    targets=[target('a5-reach-upper','route',upper,'위 뿌리 능선'),target('a5-reach-lower','route',lower,'아래 골')];
   }
   const guards=(kind==='use'||kind==='secure')&&contesting(b,key);
   if(guards?.length){
    const instruction=d.contest[key].text||'진목 곁의 적을 밀어내거나 제압';
    const hint=G.HonroObjectiveGuide.hostileHint(b,guards,instruction);
    text=hint.text;targets.push(...hint.targets);
   }
  }
  if(kind==='reach')for(const t of targets)t.arrivalRadius=G.HonroTopview?.arrivalRadius?.(260)??260;
  if(revised(b)&&kind==='fight'&&waitingWave(b,key))text+=' · 이 길로 접근하는 적이 있습니다';
  const blocked=engaged(b)&&d.waves.find(w=>m.waveBlocked?.[w.id]&&m.waves?.[w.id]==='pending');
  if(blocked?.entry){
   text+=' · 예고된 증원 진입로를 비우거나 엄호';
   targets.push(target('a5-wave-entry','route',blocked.entry,'증원 진입로'));
  }
  if(b.honroStage===46&&key==='stakeOne'&&party.some(u=>u.cls==='mage'&&u.y<d.sites.memory.y+90))
   text+=b.honroSkywellRevision===1?' · 시작 절벽 동쪽 끝에서 아래 석단으로 내려서기':' · 시작 절벽 끝의 하강 밧줄 사용';
  if(b.honroSkywellRevision===1&&b.honroStage===46&&(key==='stakeTwo'||key==='eastGuard'))
   text+=key==='stakeTwo'?' · 담허의 축지진목으로 중앙 석단에 길 잇기':' · 축지진목으로 동쪽 절벽에 건너거나, 우물 아래로 내려가 동쪽 턱으로 오르기';
 }
 const exits=complete?[]:targets,checklist=[...all.map((v,i)=>({id:v.id,text:v.label,done:v.done,current:i===m.step})),{id:'a5-exit',text:'출구 도달',current:!row&&!complete,done:complete}];
 return {complete,objectiveReady:complete,summary:text,currentInstruction:text,targets:exits,allTargets:[...all,...exits],checklist,visibleChecklist:checklist};
}
function fightTargets(b,key){
 if(b.honroStage===42&&key==='drum'&&group(b,'captain').filter(u=>!revised(b)||u.honroAct5Role==='elite').every(u=>!alive(u)))return [];
 if(!revised(b)&&b.honroStage===45&&key==='tether'&&!group(b,key).some(alive))return group(b,'bier').filter(alive);
 const ids=combatIds(b,key);
 return b.units.filter(u=>ids.includes(u.id)&&alive(u));
}
function failure(b){
 const stage=b.honroStage;
 if([41,42].includes(stage)&&escorts(b).some(u=>!alive(u)))return '호송해야 할 사람을 잃었습니다.';
 const remaining=design(b).flow.slice(memory(b).step);
 for(const cls of ['mage','occultist'])if(remaining.some(row=>row[3]===cls)&&!heroes(b).some(u=>u.cls===cls))
  return G.HONRO_CONTENT.hero[cls].name+'가 쓰러져 다음 기믹을 진행할 수 없습니다.';
 return null;
}
function storyline(app,key){
 const b=app.engine.b,m=memory(b),lines=design(b).beats[key];
 if(!lines?.length||m.beats[key])return;
 m.beats[key]=true;
 const scene=G.HonroStoryContent.scene('act5-'+b.honroStage+'-'+key,app.stage.name,lines);
 if((b.honroStage===46&&key==='memory')||(b.honroStage===50&&key==='view'))scene.forEach(row=>{row[2]={...row[2],act5Vista:true};});
 if(app.canInput())G.HonroStory.start(app,scene,{title:app.stage.name});
 else app.sayLines(scene);
}
function entry(app){
 return [...G.HonroStoryContent.scene('act5-entry-'+app.stage.id,app.stage.name,app.stage.story),
   ['안내',state(app.engine.b).currentInstruction,{kind:'guide',storyId:'guide-'+app.stage.id,storyTitle:app.stage.name+' · 길잡이'}]];
}
function advance(app){
 const b=app.engine.b,m=memory(b),[kind,key]=phase(b);
 if(b.honroStage===41&&key==='watch'&&m.shelteredGuide){
  b.units.push(m.shelteredGuide);delete m.shelteredGuide;b.sceneVersion++;
 }
 m.step++;delete m.holdStart;app.dirty=true;
 if(b.honroStage===46&&kind==='fight'||revised(b)&&b.honroStage===43&&kind==='subdue')return;
 storyline(app,b.honroStage===47&&kind==='hold'?'reverse':b.honroStage===47&&key==='center'?'shutdown':b.honroStage===48&&key==='center'?'stabilize':key);
}
function escort(app,point,dt){
 const b=app.engine.b,party=heroes(b);
 for(const u of escorts(b).filter(alive)){
  if(near(u,point)||!party.some(h=>h.x>=u.x-55&&Math.abs(h.x-u.x)<570&&Math.abs(h.y-u.y)<125&&!h.airborne))continue;
  if(engaged(b)&&b.units.some(v=>blockingEscort(b,v,u)))continue;
  const x=Math.min(point.x,u.x+dt*230);
  const hit=G.HonroMapEngine.surfaceY(b.terrain,x,u.y);
  if(!hit||Math.abs(hit.y-u.y)>19)continue;
  u.x=x;u.y=hit.y;u.facing=1;app.dirty=true;
 }
}
function evacuate(app,b,m){
 const party=escorts(b);
 m.evacuated=party.map(({id,hp})=>({id,hp}));
 b.units=b.units.filter(u=>!u.honroAct5Escort);
 b.sceneVersion++;
 app.notify('호송 대상이 엄폐지로 대피했습니다.');
}
function guideToCover(app,dt){
 const b=app.engine.b,m=memory(b),point=design(b).sites.shelter;
 const guide=escorts(b)[0];
 if(!alive(guide))return;
 escort(app,point,dt);
 if(!near(guide,point))return;
 m.shelteredGuide=guide;
 b.units=b.units.filter(u=>u!==guide);
 b.sceneVersion++;app.dirty=true;
}
function placeFoe(b,u,range,pose={x:u.spawnX,y:u.spawnY},entrance=false){
 const flying=G.HONRO_CORE.flyingEnemy(u);
 return G.HonroTerrain.place(b,u,{...pose,flying,maxDistance:range,clearance:entrance?26:18,
  accept:(x,y)=>Math.abs(y-pose.y)<(entrance?(flying?108:49):(flying?260:104))&&
   (!entrance||b.units.every(v=>v.side===1||!alive(v)||Math.hypot(v.x-x,(v.y-y)*.9)>=165))});
}
function prepare(b,stage){
 if(!revised(b))return;
 const P=G.HonroProgression,C=G.HONRO_CORE;
 const placed=b.units.filter(u=>u.side!==1);
 for(const u of b.units.filter(u=>u.side===1)){
  if(u.honroAct5Role==='commander'){u.armor=.16;P.tuneBoss(b,stage,u);}
  else if(u.honroAct5Role==='elite'){u.armor=.12;P.tuneMidboss(b,stage,u);}
  else {
   u.armor=({warden:.13,mourner:.09,boar:.07})[u.honroVariant]??.04;
   P.tuneEnemy(stage,u,u.honroVariant);
  }
  C.migrateAirborneBalance(u);
  if(u.honroAct5Reserve)continue;
  const spot=placeFoe({...b,units:placed},u,384);
  if(!spot)throw Error('Act 5 support or spawn space: '+stage.id+' '+u.name+' '+u.x+' '+u.y);
  Object.assign(u,spot,{spawnX:spot.x,spawnY:spot.y});
  placed.push(u);
 }
 // Classify the units together after all authored bands and contact positions
 // are available, so the generic strong-effect spacing rule sees their peers.
 if(engaged(b))for(const u of placed)if(u.side===1)G.HonroMonsterRoster?.prepareSpawn(b,u);
 skywell(b);
}
// Stage46 (2026-11-24): the ropes are gone; Damheo carries 축지진목 into this battle only.
// The camp loadout is untouched (same rule as the Stage25/27 waterworks).
function skywell(b){
 if(b.honroStage!==46||b.honroCustom||b.honroMapOrigin!=='campaign'||b.honroSkywellRevision!==undefined)return;
 if(!design(b)?.links||design(b).links.some(l=>l.id==='a5-cross-0'))return;
 b.honroSkywellRevision=1;
 const C=G.HONRO_CORE,u=b.units.find(v=>v.side===0&&v.cls==='mage'&&!v.summoned);
 if(!u||u.loadout.includes('M09'))return;
 const original=[...u.loadout];let slot=original.findIndex(id=>C.SKILLS[id]?.branch==='stake');
 if(slot<0&&original.length<4)slot=original.length;
 if(slot<0)slot=original.length-1;
 u.loadout=[...original];u.loadout[slot]='M09';
 b.honroSkywellLoadout={version:1,originalLoadout:original,slot,replaced:original[slot]||null};
}
function waitingWave(b,key){
 const guards=combatIds(b,key);
 return b.units.some(u=>guards.includes(u.id)&&u.honroAct5Reserve);
}
function waveReady(b,wave){
 const row=phase(b),m=memory(b);
 if(wave.when==='commander'){
  const u=group(b,'commander')[0];
  return alive(u)&&u.side===1&&u.hp<=u.maxHp*.65;
 }
 if(wave.when==='reverse'||wave.when==='stable')return m.field===wave.when;
 if(wave.when==='drum')return fightTargets(b,'drum').length>0&&(b.teamEnds?.[1]||0)>m.drumStart;
 if(row?.[1]!==wave.key)return false;
 if(wave.when==='reach'||wave.when==='pressure')return heroes(b).some(u=>reachSites(b,wave.key).some(p=>near(u,p,wave.when==='pressure'?480:260)));
 if(wave.when==='summit')return row[0]==='fight';
 return true;
}
function admitWave(b,wave,pending){
 const attempts=[{x:0,y:0}];
 if(wave.entry&&wave.fallback)attempts.push({x:wave.fallback.x-wave.entry.x,y:wave.fallback.y-wave.entry.y});
 for(const offset of attempts){
  const staged={...b,units:[...b.units]},placements=[];
  for(const u of pending){
   const flying=G.HONRO_CORE.flyingEnemy(u),pose={x:u.spawnX+offset.x,y:u.spawnY+offset.y};
   const spot=placeFoe(staged,u,flying?192:144,pose,true);
   if(!spot)break;
   placements.push([u,spot]);staged.units.push({...u,...spot,dead:false});
  }
  if(placements.length===pending.length)return placements;
 }
 return null;
}
function updateWaves(app,dt){
 const e=app.engine,b=e.b,m=memory(b);
 m.waves??={};
 if(b.honroStage===42&&phase(b)?.[1]===(focused(b)?'refuge':'drum')&&m.drumStart===undefined){
  m.drumStart=(b.teamEnds?.[1]||0)+(b.side===1&&b.phase!=='transition'?1:0);app.dirty=true;
 }
 for(const wave of design(b).waves){
  if(m.waves[wave.id]==='arrived')continue;
  if(wave.when==='drum'&&!fightTargets(b,'drum').length&&m.waves[wave.id]){m.waves[wave.id]='arrived';app.dirty=true;continue;}
  if(!m.waves[wave.id]){
   if(!waveReady(b,wave))continue;
   m.waves[wave.id]='pending';app.notify(wave.text);app.dirty=true;
   if(engaged(b)){
    (m.waveNotice??={})[wave.id]=.82;
    if(wave.entry)e.fx('ring',wave.entry.x,wave.entry.y-30,'#d6bd9b',65);
    continue;
   }
  }
  const pending=b.units.filter(u=>wave.units.includes(u.id)&&u.honroAct5Reserve);
  if(engaged(b)&&m.waveNotice?.[wave.id]>0){
   m.waveNotice[wave.id]=Math.max(0,m.waveNotice[wave.id]-dt);
   if(m.waveNotice[wave.id]>0)continue;
  }
  if(b.projectiles.length||e.settleBusy())continue;
  const positions=engaged(b)?admitWave(b,wave,pending):pending.map(u=>[u,null]);
  if(!positions){
   (m.waveNotice??={})[wave.id]=.25;
   if(!m.waveBlocked?.[wave.id]){(m.waveBlocked??={})[wave.id]=true;app.dirty=true;}
   continue;
  }
  for(const [u,point] of positions){
   const spot=point||placeFoe(b,u,480);
   if(!spot)continue;
   Object.assign(u,spot,{spawnX:spot.x,spawnY:spot.y,dead:false,awake:true,aggroUntil:b.round+2});
   delete u.honroAct5Reserve;
   if(engaged(b))G.HonroMonsterRoster?.prepareSpawn(b,u);
   b.honroCounters.spawned++;app.dirty=true;
   e.fx('ring',u.x,u.y-25,'#baa9c6',49);
  }
  if(pending.every(u=>!u.honroAct5Reserve)){
   m.waves[wave.id]='arrived';
   if(m.waveNotice)delete m.waveNotice[wave.id];
   if(m.waveBlocked)delete m.waveBlocked[wave.id];
   if(engaged(b))b.sceneVersion++;
   app.dirty=true;
  }
 }
}
function legacyReaction(app){
 const e=app.engine,b=e.b,m=memory(b),id=b.honroStage;
 if(id===42&&phase(b)?.[1]==='drum'&&fightTargets(b,'drum').length&&(m.drumsHeard||0)<3&&m.lastDrum!==b.round){
  m.lastDrum=b.round;m.drumsHeard=(m.drumsHeard||0)+1;app.dirty=true;
  for(const u of group(b,'captain').filter(alive)){u.awake=true;u.aggroUntil=b.round+1;}
  const drum=group(b,'drum').find(alive);
  if(drum)e.fx('ring',drum.x,drum.y-48,'#c7a27c',105);
 }
 if(id===43&&!m.armorWave){
  const commander=group(b,'commander')[0];
  if(!commander||commander.hp>commander.maxHp*.65)return;
  m.armorWave=true;app.dirty=true;
  for(const u of group(b,'armorWave')){u.dead=false;u.awake=true;u.aggroUntil=b.round+1;e.fx('ring',u.x,u.y-24,'#9caec7',50);}
 }
}
function tick(app,dt){
 const e=app.engine,b=e.b;
 if(app.done||['won','lost'].includes(b.phase))return;
 if(localRecovery(b))for(const u of heroes(b))rememberSupport(e,u);
 if(revised(b))updateWaves(app,dt);
 else legacyReaction(app);
 if(focused(b)&&b.honroStage===42&&memory(b).step>0&&!fightTargets(b,'drum').length)storyline(app,'drum');
 if(focused(b)&&b.honroStage===45){
  const {sites}=design(b);
  if(heroes(b).some(u=>near(u,sites.procession,260)))storyline(app,'procession');
  if(heroes(b).some(u=>near(u,sites.turnback,260)))storyline(app,'turnback');
 }
 const row=phase(b);
 if(row){
  const [kind,key]=row,point=design(b).sites[key],m=memory(b),inside=heroes(b).some(u=>near(u,point,260));
  if(b.honroStage===41&&key!=='guide'){
   if(focused(b))guideToCover(app,dt);
   else if(kind==='fight'&&(key==='watch'||revised(b)&&key==='campGuard'))escort(app,design(b).sites.guide,dt);
  }
  if(b.honroStage===45&&(focused(b)||['tether','turnback'].includes(key)))escort(app,design(b).sites.turnback,dt);
  if(kind==='reach'&&reachSites(b,key).some(p=>heroes(b).some(u=>near(u,p,G.HonroTopview?.arrivalRadius?.(260)??260)))||kind==='fight'&&!fightTargets(b,key).length&&(!revised(b)||!waitingWave(b,key))||
      kind==='pass'&&passageOpen(app,b,key)||kind==='secure'&&guardedGround(b,key)||
      kind==='subdue'&&group(b,key).some(u=>alive(u)&&u.hp<=floorHP(u))&&
       (!row[3]||!fightTargets(b,row[3]).length&&!waitingWave(b,row[3])))advance(app);
  else if(kind==='escort'){
   escort(app,point,dt);
   if(escorts(b).every(u=>alive(u)&&near(u,point))&&(!row[3]||!fightTargets(b,row[3]).length)){
    if(focused(b))evacuate(app,b,m);
    advance(app);
   }
  }else if(kind==='hold'){
   if(!inside)delete m.holdStart;
   else{
    m.holdStart??=(b.teamEnds?.[1]||0)+(b.side===1&&b.phase!=='transition'?1:0);
    if((b.teamEnds?.[1]||0)>m.holdStart){
     if(b.honroStage===47)setFlow(e,'reverse');
     if(b.honroStage===48)setFlow(e,'fading');
     advance(app);
    }
   }
  }
 }
 if(!app.dialogue)app.checkMission(e);
}
function finishedUse(b,key){return design(b).flow.slice(0,memory(b).step).some(row=>row[0]==='use'&&row[1]===key);}
function passed(b,key){return design(b).flow.slice(0,memory(b).step).some(row=>row[1]===key);}
function localRecovery(b){return engaged(b)&&[46,49,50].includes(b.honroStage);}
function rememberSupport(e,u){
 if(u.jumping||u.airborne||u.platformDrop||Math.abs(u.vy)>3)return;
 const state=memory(e.b),previous=state.safeSupports?.[u.id];
 if(previous?.x===u.x&&Math.abs(previous.y-u.y)<.5)return;
 const floor=e.contactSurface(u.x,u.y-3,u.y+3);
 if(!floor||Math.abs(G.HONRO_CORE.terrainSlopeAt(floor.t,u.x,floor.y))>1.35||floor.t.honroBlocker||floor.t.honroSeal)return;
 const supports=state.safeSupports??={};
 supports[u.id]={x:u.x,y:floor.y,support:floor.t.id};
}
function placeOnSupport(e,u,point,range,allowParty=false){
 if(!point?.support||!Number.isFinite(point.x)||!Number.isFinite(point.y))return null;
 const b=allowParty?{...e.b,units:e.b.units.filter(v=>v.side!==0||v===u)}:e.b;
 return G.HonroTerrain.place(b,u,{x:point.x,y:point.y,maxDistance:range,clearance:5,step:16,flying:false,
  accept:(x,y)=>Math.abs(y-point.y)<range*.6+6&&e.contactSurface(x,y-1,y+1)?.t.id===point.support});
}
function fallReturn(e,u){
 if(!localRecovery(e.b)||u.side!==0||u.summoned)return undefined;
 const last=memory(e.b).safeSupports?.[u.id];
 const spawn=e.contactSurface(u.spawnX,u.spawnY-5,u.spawnY+5);
 const start=spawn&&{x:u.spawnX,y:spawn.y,support:spawn.t.id};
 return placeOnSupport(e,u,last,160)||placeOnSupport(e,u,last,160,true)||
  placeOnSupport(e,u,start,160)||placeOnSupport(e,u,start,160,true);
}
function current(b,m){
 if(!active(b))return false;
 return design(b).links.some(l=>l.id===m.id)||phase(b)?.[0]==='use'&&m.id==='a5-step-'+memory(b).step;
}
function interaction(e,m){
 const link=design(e.b).links.find(l=>l.id===m.id);
 if(link&&engaged(e.b)){
  const support=e.contactSurface(link.to.x,link.to.y-4,link.to.y+4)?.t.id;
  return {link,to:placeOnSupport(e,e.active,{...link.to,support},115)};
 }
 const to=link&&[0,42,-42,84,-84,126,-126,168,-168,210,-210].map(dx=>{
  const x=link.to.x+dx,hit=G.HonroMapEngine.surfaceY(e.b.terrain,x,link.to.y);
  return hit&&Math.abs(hit.y-link.to.y)<48?{x,y:hit.y}:null;
 }).find(p=>p&&!e.b.units.some(u=>alive(u)&&!u.summoned&&u!==e.active&&Math.abs(u.y-p.y)<65&&Math.abs(u.x-p.x)<u.r+e.active.r));
 return {link,to};
}
function eligibility(app,m){
 const e=app.engine,b=e.b,u=e.active,row=phase(b);
 if(!current(b,m))return {ok:false,reason:'앞선 목표를 먼저 진행하세요'};
 const link=design(b).links.find(l=>l.id===m.id),required=row?.[3];
 if(!near(u,m,link?145:215)||!e.grounded(u)||link&&Math.abs(u.y-link.y)>52)return {ok:false,reason:'표식과 같은 발판에 서세요'};
 if(link&&b.honroStage===46&&link.id==='a5-cross-2'&&!finishedUse(b,'stakeOne'))return {ok:false,reason:'서쪽 진목을 설치해 중앙 석단으로 건너세요'};
 if(link&&b.honroStage===46&&link.id==='a5-cross-6'&&row)return {ok:false,reason:'두 진목을 설치해 하강 밧줄을 여세요'};
 if(link&&b.honroStage===47&&link.id==='a5-cross-0'&&memory(b).field!=='shutdown')return {ok:false,reason:'담허로 진을 거둔 뒤 상층 비상 통로를 이용하세요'};
 if(link&&b.honroStage===49&&link.id==='a5-cross-6'&&row)return {ok:false,reason:'역행귀를 제압한 뒤 상층 진목길을 쓰세요'};
 if(link&&engaged(b)&&b.honroStage===49&&link.id==='a5-cross-2'&&!passed(b,'lowerGuard'))return {ok:false,reason:'아래 징검길의 위협을 제압한 뒤 올라가세요'};
 if(link&&engaged(b)&&b.honroStage===49&&link.id==='a5-cross-4'&&!passed(b,'midGuard'))return {ok:false,reason:'중층 돌계단의 사격조를 제압한 뒤 올라가세요'};
 if(link&&engaged(b)&&b.honroStage===50&&link.id==='a5-cross-0'&&!passed(b,'saddle'))return {ok:false,reason:'낮은 석교를 건넌 뒤 이 돌계단을 이용하세요'};
 if(link&&engaged(b)&&b.honroStage===50&&link.id==='a5-cross-2'&&!passed(b,design(b).contest?.stair?'stair':'path'))return {ok:false,reason:design(b).contest?.stair?'중간 돌계단의 사선을 끊고 회랑에 접근하세요':'석교 끝의 문턱귀를 제압한 뒤 산문으로 올라가세요'};
 if(link&&u.moveLeft<150)return {ok:false,reason:'이동도 150 필요 · 다음 아군 턴에 건너세요'};
 if(link&&!interaction(e,m).to)return {ok:false,reason:'건너편 발판을 비워 주세요'};
 if(!link&&required&&u.cls!==required){const name=G.HONRO_CONTENT.hero[required].name;return {ok:false,reason:name+(required==='mage'?'로':'으로')+' 전환'};}
 if(!link&&contesting(b,row?.[1]).length)return {ok:false,reason:design(b).contest[row[1]].text||'진목 곁의 적을 밀어내거나 제압하세요'};
 return {ok:true,reason:m.label,routePriority:link&&(engaged(b)||Number(link.id.split('-').at(-1))%2===0)?1:0};
}
function use(app,m){
 const e=app.engine,b=e.b,u=e.active,{link,to}=interaction(e,m);
 if(link){
  if(!to)return false;
  e.fx('ring',m.x,m.y-18,'#beb291',36);
  G.HonroObjectiveContributions?.interact(b,m.id,u);
  Object.assign(u,to,{vx:0,vy:0,airborne:false,jumping:false});delete u.platformDrop;delete u.moveTarget;delete u.groundContact;
  if(localRecovery(b))rememberSupport(e,u);
  u.moveLeft-=150;
  app.scene.manual=false;app.scene.x=u.x;app.scene.y=u.y-120;
  e.fx('ring',u.x,u.y-18,'#beb291',42);
 }else{
  const [,key]=phase(b);
  if(b.honroStage===43&&key==='commander'){
   const commander=group(b,key)[0];if(!alive(commander))return false;
   commander.side=2;commander.honroAlly=true;commander.fixed=true;commander.loadout=[];commander.awake=false;commander.aggroUntil=0;
   b.queue=b.queue.filter(id=>id!==commander.id);
   e.fx('ring',commander.x,commander.y-55,'#beabcb',95);
  }
  if(b.honroStage===47&&key==='stakeTwo')setFlow(e,'trial');
  if(b.honroStage===47&&key==='center')setFlow(e,'shutdown');
  if(b.honroStage===48&&key==='center')setFlow(e,'stable');
  if(b.honroStage===48&&key==='tools')setFlow(e,'shutdown');
  e.fx('ring',m.x,m.y-20,'#9ebdb0',62);
  G.HonroObjectiveContributions?.interact(b,m.id,u);
  advance(app);
 }
 app.dirty=true;app.updateHUD(true);
 return true;
}
function setFlow(e,mode){
 const b=e.b,x=b.width,y=b.height;
 const shafts=[
  {id:'act5-left',x:x*.24,y:y*.26,w:x*.22,h:y*.68,gravityScale:1.48,projectileOnly:true},
  {id:'act5-right',x:x*.54,y:y*.23,w:x*.23,h:y*.67,gravityScale:-.43,projectileOnly:true}
 ];
 const narrow={id:'act5-basin',x:x*.31,y:y*.36,w:x*.23,h:y*.27,gravityScale:-.28,projectileOnly:true};
 const fields={reverse:[shafts[1]],crossed:shafts,trial:[{...shafts[0],gravityScale:.65}],shutdown:[],unstable:[narrow],stable:[],fading:[{...narrow,gravityScale:.75}]};
 e.setEnvironment({regions:fields[mode]});
 memory(b).field=mode;
}
function attach(e){
 if(!active(e.b))return;
 const b=e.b,m=memory(b);
 if(localRecovery(b))for(const u of heroes(b))rememberSupport(e,u);
 if(!m.field&&b.honroStage===49)setFlow(e,'crossed');
 if(!m.field&&b.honroStage===48)setFlow(e,'unstable');
}
const chapterFlags=[
 ['blackCampCleared'],['gwakJinRescued'],['corruptedCommanderReleased'],['ghostForestEntered'],['seonangPassageSeen','dosikReturnsDownhill'],
 ['hyeonmukMemoryPlayed'],['prototypeFailedEvacuated'],['prototypeLimitedSuccess'],['invertedValleyCrossed'],['mumyungsaSeen']
];
function recordOutcome(app,won){
 const b=app.engine?.b;
 if(!won||!active(b)||b.honroJourneyReplay)return;
 for(const flag of chapterFlags[b.honroStage-41])app.profile.honroFlags['act5.'+flag]=true;
}
function stage46JsonStringSnapshot(input){
 const owners=new WeakMap();let first=true, replacements=null;
 const text=JSON.stringify(input,function(key,value){
  const path=first?null:{parent:owners.get(this),key};
  first=false;
  if(value!==null&&typeof value==='object')owners.set(value,path);
  if(typeof value==='string'&&value.length>=4096){
   replacements={path,value,next:replacements};return '';
  }
  return value;
 });
 const result=JSON.parse(text);
 if(replacements===null)return result;
 const resolved=new WeakMap();
 function ownerAt(path){
  let cursor=path,tail=null;
  while(cursor!==null&&!resolved.has(cursor)){tail={path:cursor,next:tail};cursor=cursor.parent;}
  let value=cursor===null?result:resolved.get(cursor);
  for(let node=tail;node;node=node.next){
   value=Object.getOwnPropertyDescriptor(value,node.path.key).value;
   resolved.set(node.path,value);
  }
  return value;
 }
 for(let n=replacements;n;n=n.next){
  if(n.path===null)return n.value;
  const owner=ownerAt(n.path.parent),key=n.path.key;
  const old=Object.getOwnPropertyDescriptor(owner,key);
  if(!old||old.value!=='')throw Error('Stage46 snapshot string owner correspondence failure');
  Object.defineProperty(owner,key,{value:n.value});
 }
 return result;
}
const stage46FreshOpeningAssets=new WeakSet();
function stage46SnapshotEligible(b){
 if(!(b?.mode==='campaign'&&b.honroStage===46&&b.stage===46&&b.honroAct5===1&&b.honroMapOrigin==='campaign'&&b.honroCanonical===true&&b.honroCustom===false&&b.honroAuthoredId==='stage-46'&&b.honroTerrainDomainVersion===1&&b.width===4096&&b.height===6504))return false;
 for(const slots of [b.honroElements,b.honroLandmarks]){
  if(!Array.isArray(slots))return false;
  const owned=slots.filter(x=>x?.id==='a5-near');
  if(owned.length!==1)return false;
  const x=owned[0],a=x.asset;
  if(!(x.kind==='canonical-element'&&x.assetId==='act5:near:46'&&x.x===0&&x.y===0&&x.scale===4&&x.rotation===0&&Array.isArray(x.collisionIds)&&x.collisionIds.length===0&&a?.id===x.assetId&&a?.shaftExterior&&a.shaftExteriorParts?.length===5))return false;
 }
 return true;
}
function snapshot46Launch(b){
 if(!stage46SnapshotEligible(b))return;
 const snap=stage46JsonStringSnapshot(b);
 stage46FreshOpeningAssets.add(b);return snap;
}
function take46OpeningSnapshot(b){return b!=null&&stage46FreshOpeningAssets.delete(b);}
function snapshot46Opening(b){if(stage46SnapshotEligible(b))return stage46JsonStringSnapshot(b);}
G.HonroAct5={snapshot46Launch,take46OpeningSnapshot,snapshot46Opening,active,recordOutcome,state,failure,entry,tick,current,eligibility,use,attach,prepare,damageFloor,wakeEligible,fallReturn,escortThreats};
})(globalThis);
