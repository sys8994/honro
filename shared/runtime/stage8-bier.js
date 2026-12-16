(function(G){'use strict';
// The saved battle opts in. Old campaigns, imported maps and Continue payloads
// never acquire this revision, geography, roster, movement or event state.
const C=G.HONRO_CORE,E=G.HonroEncounters,W=G.HonroAllies,P=G.HonroProgression;
const active=b=>b?.honroStage===8&&!b.honroCustom&&b.honroStage8BierRevision===1;
const clone=x=>JSON.parse(JSON.stringify(x)),alive=u=>!!u&&!u.dead&&u.hp>0,hero=u=>alive(u)&&u.side===0&&!u.summoned&&!u.enthrall;
// A real Lv7->8 combat grant applies trained critical stats. Legacy remount
// reinitializes only these fields from untrained ranks, so retain finite saved
// fields only for an already-ledgered new8 snapshot. Fresh/old/missing fields
// still use the original progression initializer and reward arithmetic.
const initialize=P.initialize;P.initialize=function(b,profile){const saved=active(b)&&b.honroGrowth?.ledger?b.units.filter(u=>u.side===0&&!u.summoned||u.honroAlly).map(u=>({u,fields:Object.fromEntries(['critChance','critMultiplier'].filter(k=>Number.isFinite(u[k])).map(k=>[k,u[k]]))})):[];const out=initialize(b,profile);for(const {u,fields}of saved)Object.assign(u,fields);return out;};

const sources=['stage8-first-seal','stage8-settled-crows','stage8-low-health'],SCENE='stage8-bier-courtyard-v1';
const gate=source=>'stage8-gate-'+source.slice('stage8-'.length),serial=b=>b.honroState.actorTurnSerial||0;
const spec=b=>b.honroStage8BierSpec||{},boss=b=>b.units.find(u=>u.id==='boss');
function memory(b){return b.honroState.stage8Bier??={version:1,status:'anchored',completedOnce:0,sealIdsSeen:[],warnings:{},entries:{},offered:{},blockers:[]};}
const ended=app=>app.done||['won','lost'].includes(app.engine.b.phase);
const ownedScene=app=>app.dialogue?.staging?.id===SCENE;
const paused=app=>!!app.dialogue||!!app.charging||!!app.modal?.classList.contains('open')||!!G.document?.hidden||!!app.storyHistoryOpen||!!G.HonroStory?.turnPaused?.(app);
const scenePaused=app=>!!app.charging||!!app.modal?.classList.contains('open')||!!G.document?.hidden||!!app.storyHistoryOpen||!!app.dialogue&&!ownedScene(app);
function safeMotion(app,scene=false){const e=app.engine,b=e.b;return !ended(app)&&!(scene?scenePaused(app):paused(app))&&!['flight','review','summon','ally'].includes(b.phase)&&!(b.projectiles||[]).length&&!b.volley&&!b.summonTurn&&!b.units.some(u=>alive(u)&&(u.meleeAction||u.meleeFollow==='ready'))&&!e.settleBusy();}
const safeBoundary=app=>!!app.actorBoundary&&safeMotion(app);
const boundary=app=>[serial(app.engine.b),app.engine.b.round,...app.engine.b.teamEnds,app.actorBoundary].join(':');
const overlaps=(a,z)=>a.x+a.w>z.x&&a.x<z.x+z.w&&a.y+a.h>z.y&&a.y<z.y+z.h;
const circleRect=(x,y,r,a)=>Math.hypot(x-Math.max(a.x,Math.min(a.x+a.w,x)),y-Math.max(a.y,Math.min(a.y+a.h,y)))<=r;
function hazards(b,u,box){const out=[];
 for(const v of b.units)if(v.id!==u.id&&alive(v)&&overlaps(box,{x:v.x-v.r-3,y:v.y-v.h-3,w:v.r*2+6,h:v.h+6}))out.push({kind:v.summoned?'summon':v.side===0?'hero':'enemy',id:v.id,label:v.name||'동행'});
 for(const s of b.stakes||[])if(s.active!==false&&(!Number.isFinite(s.expires)||s.expires>=b.round)&&overlaps(box,{x:s.x-24,y:s.y-74,w:48,h:80}))out.push({kind:'stake',id:s.id,label:'진목'});
 for(const p of b.projectiles||[])if(circleRect(p.x,p.y,p.radius||6,box))out.push({kind:'projectile',id:p.id,label:'날아가는 탄'});
 for(const [kind,list]of [['field',b.fields],['zone',b.zones]])for(const f of list||[]){if(f.active===false||Number.isFinite(f.expires)&&f.expires<b.round)continue;const v=f.attached&&b.units.find(v=>v.id===f.attached),x=v?.x??f.x,y=v?v.y-v.h*.5:f.y;if(circleRect(x,y,f.radius||1,box))out.push({kind,id:f.id,label:kind==='field'?'기운의 장':'남아 있는 기예'});}
 return out;
}
// A grounded body meets the connected exposed upward contour, not the entire
// support polygon. Its whole width/head/torso are swept; a roof or cave wall in
// that SAME polygon remains a blocker. This follows the engine contact model
// without treating its narrow locomotion probes as a full r70 body test.
function contacts(e,u){const q=e.contactSurface(u.x,u.y-.2,u.y+.2);if(!q)return[];const t=q.t,ps=C.poly(t),up=i=>ps[(i+1)%ps.length].x-ps[i].x>1e-7,out=[];
 for(const f of C.terrainSurfaces(t,u.x))if(Math.abs(f.y-u.y)<.25){const indices=new Set([f.edge]);for(const d of [-1,1])for(let n=1;n<ps.length;n++){const i=(f.edge+d*n+ps.length)%ps.length;if(!up(i))break;indices.add(i);}out.push({t,indices});}return out;
}
function segmentsCross(a,z,p,q){const dx=z.x-a.x,dy=z.y-a.y,ex=q.x-p.x,ey=q.y-p.y,aa=dx*dx+dy*dy,bb=ex*ex+ey*ey,px=p.x-a.x,py=p.y-a.y;
 const on=(v,c,d)=>{const x=d.x-c.x,y=d.y-c.y,n=x*x+y*y,t=n?Math.max(0,Math.min(1,((v.x-c.x)*x+(v.y-c.y)*y)/n)):0;return Math.hypot(v.x-c.x-t*x,v.y-c.y-t*y)<1e-8;};
 if(aa<1e-14)return on(a,p,q);if(bb<1e-14)return on(p,a,z);const den=dx*ey-dy*ex;
 if(Math.abs(den)<1e-10*Math.sqrt(aa*bb))return Math.abs(px*dy-py*dx)<1e-8*Math.sqrt(aa)&&Math.max(Math.min(a.x,z.x),Math.min(p.x,q.x))<=Math.min(Math.max(a.x,z.x),Math.max(p.x,q.x))+1e-8&&Math.max(Math.min(a.y,z.y),Math.min(p.y,q.y))<=Math.min(Math.max(a.y,z.y),Math.max(p.y,q.y))+1e-8;
 const t=(px*ey-py*ex)/den,u=(px*dy-py*dx)/den;return t>=0&&t<=1&&u>=0&&u<=1;
}
function polygonsOverlap(a,z){const av=C.poly(a),zv=C.poly(z);if(av.some(p=>C.terrainContains(z,p.x,p.y))||zv.some(p=>C.terrainContains(a,p.x,p.y)))return true;for(let i=0;i<av.length;i++)for(let j=0;j<zv.length;j++)if(segmentsCross(av[i],av[(i+1)%av.length],zv[j],zv[(j+1)%zv.length]))return true;return false;}
function terrainBlockers(e,u,from=u,to=u){if(e.b.honroTopview){const a={x:from.x,y:from.y-u.h/2},z={x:to.x,y:to.y-u.h/2},space=G.HonroTopview.space,flying=C.flyingEnemy(u);return !space.legal(z,u.r,flying)||space.nearest(a,z,u.r,flying)?[{kind:'terrain',id:'terrain',label:'전장의 지형'}]:[];}const b=e.b,left=Math.min(from.x,to.x)-u.r,right=Math.max(from.x,to.x)+u.r,top=Math.min(from.y,to.y)-u.h,bottom=Math.max(from.y,to.y);
 if(left<0||right>b.width||top<12||bottom>b.height)return[{kind:'terrain',id:'bounds',label:'전장 가장자리'}];
 const supports=u.fixed?[]:[...contacts(e,from),...contacts(e,to)],lines=[],xs=new Set([left,right]);
 for(const {t,indices}of supports){const ps=C.poly(t);for(const i of indices){const a=ps[i],z=ps[(i+1)%ps.length],lo=Math.max(left,a.x),hi=Math.min(right,z.x);if(hi<lo)continue;const slope=(z.y-a.y)/(z.x-a.x),intercept=a.y-slope*a.x;lines.push({lo,hi,slope,intercept});for(const x of [lo,hi]){xs.add(x);if(x>left)xs.add(Math.max(left,x-.00001));if(x<right)xs.add(Math.min(right,x+.00001));}if(Math.abs(slope)>1e-9){const x=(bottom-intercept)/slope;if(x>lo&&x<hi)xs.add(x);}}}
 // The lowest allowed air contour is the exact lower envelope of the connected
 // support edges and the swept feet. Include every line crossing; this is not
 // a coarse sample which could miss a thin wall or clip a concave roof.
 for(let i=0;i<lines.length;i++)for(let j=0;j<i;j++){const a=lines[i],z=lines[j],d=a.slope-z.slope;if(Math.abs(d)<1e-9)continue;const x=(z.intercept-a.intercept)/d;if(x>Math.max(a.lo,z.lo)&&x<Math.min(a.hi,z.hi))xs.add(x);}
 const floorAt=x=>Math.min(bottom,...lines.filter(l=>x>=l.lo-1e-8&&x<=l.hi+1e-8).map(l=>l.slope*x+l.intercept))-.15;
 const ordered=[...xs].sort((a,z)=>z-a),floor=ordered.filter((x,i)=>!i||ordered[i-1]-x>1e-7).map(x=>({x,y:floorAt(x)}));if(floor.some(p=>p.y<=top))return[{kind:'terrain',id:'body-clearance',label:'몸통 여유가 없는 지형'}];
 const ps=[{x:left,y:top},{x:right,y:top},...floor],vertices=ps,shape={x:left,y:top,w:right-left,h:bottom-top,vertices,broken:false};
 return G.HonroQuestTargets.records(b).filter(t=>!t.broken&&!t.oneWay&&overlaps(shape,t)&&polygonsOverlap(shape,t)).map(t=>({kind:'terrain',id:t.id,label:'막힌 지형'}));
}
function bodyBlockers(e,u,from=u,to=u){const box={x:Math.min(from.x,to.x)-u.r-2,y:Math.min(from.y,to.y)-u.h-2,w:Math.abs(to.x-from.x)+u.r*2+4,h:Math.abs(to.y-from.y)+u.h+4};return [...terrainBlockers(e,u,from,to),...hazards(e.b,u,box)];}
// Engine ground walking also refuses to enter a living flier's reserved flight
// envelope (enemyAI groundFlightClear). Name that flier instead of reporting a
// terrain gap; the same engine envelope/overlap rule is reused, never relaxed.
function flightBlockers(e,u,from,to){if(!C.flyingEnemy||!C.flightBounds)return[];const box=q=>({left:q.x-u.r-5,right:q.x+u.r+5,head:q.y-u.h-4,feet:q.y+4}),overlap=(a,z)=>Math.max(0,Math.min(a.right,z.right)-Math.max(a.left,z.left))*Math.max(0,Math.min(a.feet,z.feet)-Math.max(a.head,z.head));
 return e.b.units.filter(v=>v.id!==u.id&&alive(v)&&!v.enthrall&&!v.eaterCapturedBy&&C.flyingEnemy(v)).filter(v=>{const r=C.flightBounds(v),before=overlap(box(from),r),after=overlap(box(to),r);return after>1e-6&&!(after<before-1e-6);}).map(v=>({kind:'enemy',id:v.id,label:v.name||'날짐승'}));}
const temporary=['fixed','moveLeft','walkSpeed','bound','slowed'];
function walkStep(e,u,target,distance=4,speed=900){if(e.b.honroTopview)return G.HonroTopview.bierStep(e,u,target,distance);const previous={x:u.x,y:u.y},probe={...u,r:u.r,h:u.h},saved=Object.fromEntries(temporary.map(k=>[k,{has:Object.hasOwn(probe,k),value:probe[k]}]));
 Object.assign(probe,{fixed:false,moveLeft:distance+1,walkSpeed:speed,bound:0,slowed:undefined});
 e.walk(probe,Math.sign(target.x-probe.x),Math.min(distance,Math.abs(target.x-probe.x))/speed,true);
 const blocked=bodyBlockers(e,probe,previous,probe);for(const [k,v]of Object.entries(saved)){if(v.has)probe[k]=v.value;else delete probe[k];}
 if(blocked.length)return{blocked};if(Math.hypot(probe.x-previous.x,probe.y-previous.y)<.001&&Math.abs(target.x-probe.x)>.15){const ahead={x:previous.x+Math.sign(target.x-previous.x)*Math.min(distance,Math.abs(target.x-previous.x)),y:previous.y},fly=flightBlockers(e,u,previous,ahead);return{blocked:fly.length?fly:[{kind:'route',id:'support',label:'이어지지 않는 지지면'}]};}
 return{pose:probe,distance:Math.hypot(probe.x-previous.x,probe.y-previous.y)};
}
function probeRoute(app,points){const e=app.engine,u=boss(e.b);if(!alive(u)||u.fixed||u.airborne||u.jumping||Math.abs(u.vy||0)>3||!C.validTerrainContactPose(e.b.terrain,u))return{blocked:[{kind:'route',id:'origin',label:'상여의 현재 접지'}]};
 let probe={...u},distance=0;const start=bodyBlockers(e,probe);if(start.length)return{blocked:start};
 for(const target of points){if(!Number.isFinite(target.x)||!Number.isFinite(target.y))return{blocked:[{kind:'route',id:'anchor',label:'누락된 이동 경로'}]};let count=0;
  while(Math.abs(target.x-probe.x)>.15&&count++<6000){const step=walkStep(e,probe,target);if(step.blocked)return step;probe=step.pose;distance+=step.distance;}
  if(count>=6000||Math.abs(target.y-probe.y)>1.5)return{blocked:[{kind:'route',id:target.support||'support',label:'이어지지 않는 지지면'}]};
  const at=target.support&&e.contactSurface(probe.x,probe.y-.2,probe.y+.2);if(target.support&&at?.t.id!==target.support)return{blocked:[{kind:'route',id:target.support,label:'다른 높이의 지지면'}]};
 }return{points:clone(points),distance,end:{x:probe.x,y:probe.y}};
}
// Display only: every living companion whose body stands on the authored road
// between the bier's actual pose and the courtyard landing, so the player can
// clear all of them in one pass. Movement still uses chooseRoute's exact checks.
function heroesOnRoad(app){const e=app.engine,b=e.b,u=boss(b),mv=spec(b).movement||{},to=(mv.destinations||[])[0];if(!alive(u)||!to)return[];
 const lo=Math.min(u.x,to.x),hi=Math.max(u.x,to.x),pts=[{x:u.x,y:u.y},...((mv.routes||[])[0]?.points||[]).filter(p=>p.x>lo&&p.x<hi).sort((a,z)=>Math.abs(a.x-u.x)-Math.abs(z.x-u.x)),{x:to.x,y:to.y}],out=new Map();
 for(let i=1;i<pts.length;i++){const a=pts[i-1],z=pts[i],n=Math.max(1,Math.ceil(Math.hypot(z.x-a.x,z.y-a.y)/40));for(let k=0;k<=n;k++){const x=a.x+(z.x-a.x)*k/n,y=a.y+(z.y-a.y)*k/n;for(const v of b.units)if(hero(v)&&!out.has(v.id)&&overlaps({x:x-u.r-3,y:y-u.h-3,w:u.r*2+6,h:u.h+6},{x:v.x-v.r,y:v.y-v.h,w:v.r*2,h:v.h}))out.set(v.id,{kind:'hero',id:v.id,label:v.name||'동행'});}}
 return[...out.values()];
}
function withRoadHeroes(app,blocked){if(!blocked?.some(v=>v.kind==='hero'))return blocked;const ids=new Set(blocked.map(v=>v.kind+':'+v.id));return[...blocked,...heroesOnRoad(app).filter(v=>!ids.has('hero:'+v.id))];}
function chooseRoute(app){if(app.engine.b.honroTopview)return G.HonroTopview.bierRoute(app);const b=app.engine.b,u=boss(b),movement=spec(b).movement||{},destinations=movement.destinations||[],routes=movement.routes||[];let blockers=[];
 for(const to of destinations){
  // A blocked final body cannot be rescued by a longer approach. Test each
  // exact courtyard endpoint first, without spending thousands of walk steps.
  const occupied=bodyBlockers(app.engine,{...u,x:to.x,y:to.y});if(occupied.length){if(!blockers.length)blockers=occupied;continue;}
  const candidates=[[to]],seen=new Set([JSON.stringify([[to.x,to.y,to.support]])]);for(const r of routes)for(let i=0;i<(r.points||[]).length;i++){const path=[{x:u.x,y:u.y},...r.points.slice(i),to],reduced=[];for(const p of path){while(reduced.length>=2&&(reduced.at(-1).x-reduced.at(-2).x)*(p.x-reduced.at(-1).x)>0)reduced.pop();const previous=reduced.at(-1);if(previous&&p.x===previous.x&&p.y===previous.y&&p.support===previous.support)continue;reduced.push(p);}const points=reduced.slice(1),key=JSON.stringify(points.map(p=>[p.x,p.y,p.support]));
   // With requireSupport and no jump/teleport, stop-only points on each
   // monotonic run trace the same physical path. Keep actual turning points,
   // but do not retry every suffix of the same approach/reversal repeatedly.
   if(seen.has(key))continue;seen.add(key);candidates.push(points);
  }candidates.sort((a,c)=>{const length=ps=>ps.reduce((q,p)=>(q.n+=Math.hypot(p.x-q.x,p.y-q.y),q.x=p.x,q.y=p.y,q),{x:u.x,y:u.y,n:0}).n;return length(a)-length(c);});
  for(const points of candidates){const result=probeRoute(app,points);if(!result.blocked)return{...result,targetVariant:to.id||'courtyard',routeVersion:1};if(!blockers.length)blockers=result.blocked;}
 }return{blocked:blockers.length?blockers:[{kind:'route',id:'missing',label:'중앙 마당의 경로'}]};
}
function offer(app){const e=app.engine,b=e.b,m=memory(b);if(paused(app)||ended(app)||b.phase!=='aim'||b.side!==0)return;const u=e.active;if(!hero(u)||u.acted||u.airborne)return;
 if(['announced','blocked'].includes(m.status))m.offered[u.id]={round:b.round,serial:serial(b)};
 for(const [source,w]of Object.entries(m.warnings))if(!m.entries[source]&&!w.opportunity&&!w.cancelled)(w.offered??={})[u.id]={round:b.round,serial:serial(b)};
}
function acceptOpportunity(app){const e=app.engine,b=e.b,m=memory(b),action=e.honroStage8BierAction,u=action&&e.unit(action.id);if(!action||app.actorBoundary!==action.id||!u?.acted||!hero(u))return;
 if(action.movement&&serial(b)>m.announcedSerial)m.playerOpportunity={id:u.id,round:b.round,serial:serial(b)};
 for(const source of action.waves||[]){const w=m.warnings[source];if(w&&!w.cancelled&&!w.opportunity&&serial(b)>w.serial)w.opportunity={id:u.id,round:b.round,serial:serial(b)};}
}
function cancelScene(app){const b=app.engine.b,m=memory(b),owned=ownedScene(app);let changed=false;
 // Cancellation is not Skip/finish: a paused or invalidated move must never
 // run its success dialogue/cues or leave that line in the journal. Discard
 // only this scene, then use Story's normal draw/save to release its lock and
 // camera. This path deliberately works while modal/history/hidden is paused.
 if(owned){app.dialogue=null;app.acc=0;app.stagingLastTime=null;const u=boss(b);if(u?.honroScenePose){delete u.honroScenePose;u.moving=0;}changed=true;}
 if(b.honroStory?.staging?.id===SCENE){b.honroStory=null;changed=true;}
 const queue=b.honroState.storyQueue||[],kept=queue.filter(l=>l[2]?.stagingRequest?.id!==SCENE);if(queue.length!==kept.length){b.honroState.storyQueue=kept;changed=true;}
 if(!m.completedOnce&&m.sceneJournal&&app.profile?.honroNarrative){const history=app.profile.honroNarrative,index=history.findIndex(row=>row.id===SCENE);if(m.sceneJournal.previous){if(index>=0)history[index]=clone(m.sceneJournal.previous);else history.splice(Math.min(m.sceneJournal.index,history.length),0,clone(m.sceneJournal.previous));}else if(index>=0)history.splice(index,1);delete m.sceneJournal;changed=true;}
 if(b.honroStaging?.once?.[SCENE]){delete b.honroStaging.once[SCENE];changed=true;}
 if(owned)G.HonroStory.draw(app);if(changed){G.HonroStory.save(app);app.dirty=true;}return changed;
}
const waveLabels={'stage8-first-seal':'서쪽 창고 산개 3','stage8-settled-crows':'높은 가지 까마귀 3','stage8-low-health':'동쪽 후미 산개 2'};
const map3WaveLabels={'stage8-first-seal':'서쪽 창고 산개 2 · 상두꾼 2','stage8-settled-crows':'중앙 마당 까마귀 3 · 박쥐 1','stage8-low-health':'동쪽 후미 산개 2 · 상두꾼 2'};
function noticeText(b){const m=memory(b),parts=[];if(['won','lost'].includes(b.phase))return'';
 if(m.status==='announced')parts.push('상여 → 중앙 아래뜰');else if(m.status==='blocked')parts.push('상여 이동 보류'+(m.blockers?.length?' ('+[...new Set(m.blockers.map(p=>p.label))].slice(0,3).join('·')+')':''));else if(m.status==='moving')parts.push('상여가 중앙 아래뜰로 이동 중');
 for(const source of sources){
  const w=m.warnings[source];if(!w||w.cancelled||m.entries[source])continue;
  let label=waveLabels[source];
  if(b.tvMap3||b.tvCteCampaign)label=map3WaveLabels[source];
  else if(G.HonroEncounterDensity?.active(b))label={
   'stage8-first-seal':'서쪽 창고 산개 2 · 까마귀 1','stage8-settled-crows':'마당 위 까마귀 3',
   'stage8-low-health':(w.entry?.label||'중앙 마당 동쪽 오름길')+' 산개 1 · 혼불 1'
  }[source];
  parts.push(label+(w.status==='blocked'?' 진입 보류':''));
 }
 return parts.length?parts.join(' · ')+' · 다음 행동 끝에 안전 확인':'';
}
function publishNotice(app){const b=app.engine.b,m=memory(b),text=ended(app)?'':noticeText(b);if(text){if((typeof app.eventText==='string'?app.eventText:m.notice)!==text)app.event(text);m.notice=text;}else if(m.notice){if(app.eventText===m.notice){app.eventText='';app.eventUntil=0;app.dirty=true;}if(b.honroState?.tacticalNotices)b.honroState.tacticalNotices=b.honroState.tacticalNotices.filter(n=>n.text!==m.notice);delete m.notice;}return text;}
function cleanup(app){const b=app.engine?.b;if(!active(b))return false;
 // Story pauses ordinary Engine ticks. If the last real companion was lost
 // during this pause (or in a saved scene), run the existing loss decision
 // before advancing any movement. Never invent a new mage/actor requirement.
 if(!ended(app)&&!b.units.some(u=>alive(u)&&u.side===0&&!u.summoned))app.engine.checkEnd();
 const m=memory(b),dead=!alive(boss(b)),over=ended(app);if(!dead&&!over)return false;
 for(const source of sources)if((over||source!==sources[0])&&!m.entries[source]){(m.warnings[source]??={serial:serial(b),round:b.round}).cancelled=over?'battle-ended':'boss-dead';b.honroState.flags['event:'+source]='cancelled:'+(over?'battle-ended':'boss-dead');b.honroState.pendingEvents=(b.honroState.pendingEvents||[]).filter(id=>id!==source);}
 if(m.status!=='cancelled'){m.status='cancelled';m.cancellationReason=over?'battle-ended':'boss-dead';m.blockers=[];m.reason='';app.dirty=true;}
 // Also clean an already-cancelled stale saved scene; status is not proof that
 // the prior presentation lock, payload or pre-written journal was removed.
 cancelScene(app);publishNotice(app);return over;
}
function warnWave(app,source){const b=app.engine.b,m=memory(b);if(m.warnings[source]||m.entries[source]||ended(app)||source!==sources[0]&&!alive(boss(b)))return;const at=entryFor(b,source);if(!at)return;
 m.warnings[source]={status:'announced',serial:serial(b),eligibleAfterSerial:serial(b)+1,round:b.round,side:at.side,offered:{},...(G.HonroEncounterDensity?.active(b)&&source==='stage8-low-health'?{entry:clone(at),entryRegion:at.region}: {})};b.honroState.flags['event:'+gate(source)]=true;
 if(b.tvMap3||b.tvCteCampaign){
  const [position]=G.HonroTopview.map3SpawnActions(source),ev=b.honroEvents?.find(q=>q.id===source);
  if(position&&ev){ev.warning=ev.text=map3WaveLabels[source]+' · 다음 행동에 입구를 살피세요.';ev.entry={x:position.x,y:position.y};}
 }else if(G.HonroEncounterDensity?.active(b)&&source==='stage8-low-health'){const ev=(b.honroEvents||[]).find(ev=>ev.id===source);if(ev){ev.warning=ev.text=at.label+'에서 산개 한 마리와 혼불이 다가온다. 다음 행동에 그 입구를 살피세요.';ev.entry={x:at.x,y:at.y};}}
 publishNotice(app);app.dirty=true;offer(app);
}
function prepareWaves(app){const b=app.engine?.b;if(!active(b)||cleanup(app)||paused(app))return;const m=memory(b),seals=G.HonroQuestTargets.records(b).filter(t=>t.honroSeal);m.sealIdsSeen=seals.filter(t=>t.broken).map(t=>t.id);
 if(m.sealIdsSeen.length)warnWave(app,sources[0]);if(alive(boss(b))){if(m.completedOnce)warnWave(app,sources[1]);if(boss(b).hp<=boss(b).maxHp*.35)warnWave(app,sources[2]);}
}
function transition(app){const b=app.engine?.b;if(!active(b)||cleanup(app))return;const m=memory(b),seals=G.HonroQuestTargets.records(b).filter(t=>t.honroSeal);
 // Older generic manual readers could consume the scene without executing the
 // dedicated walk. Resume from the actual saved pose, never mark it arrived.
 if(m.status==='moving'&&!app.dialogue&&!(b.honroState.storyQueue||[]).some(l=>l[2]?.stagingRequest?.id===SCENE)){cancelScene(app);m.status='blocked';m.reason='상여의 길을 다음 안전한 행동 끝에 다시 확인합니다.';}
 acceptOpportunity(app);if(m.completedOnce||m.status==='moving'||m.status==='cancelled')return;
 if(m.status==='anchored'){if(paused(app)||seals.length!==2||seals.some(t=>!t.broken)||!alive(boss(b)))return;Object.assign(m,{status:'announced',triggerSerial:serial(b),announcedSerial:serial(b),eligibleAfterSerial:serial(b)+1,announcedRound:b.round,offered:{},playerOpportunity:null,reason:'두 결박이 풀렸다. 상여가 중앙 아래뜰을 향한다. 다음 행동에서 그 길을 비우세요.'});publishNotice(app);app.dirty=true;offer(app);return;}
 offer(app);if(!m.playerOpportunity){m.reason='동행의 새로운 행동이 끝난 뒤 상여의 길을 확인합니다.';return;}m.status='blocked';
 if(!safeBoundary(app))return;const route=chooseRoute(app);route.blocked=withRoadHeroes(app,route.blocked);m.blockers=route.blocked||[];
 if(route.blocked){m.reason='상여 이동 보류 · '+[...new Set(route.blocked.map(p=>p.label))].slice(0,3).join('·')+' · 지금 자리에서도 제압할 수 있습니다.';app.dirty=true;return;}
 Object.assign(m,{status:'moving',originActualPose:{x:boss(b).x,y:boss(b).y},lastValidPose:{x:boss(b).x,y:boss(b).y},route:route.points,routeVersion:route.routeVersion,targetVariant:route.targetVariant,reason:'빈 상여가 안전한 길을 따라 중앙 아래뜰로 움직인다.'});
 installScene();G.HonroStoryStaging.register({id:SCENE,stage:8,title:'줄을 놓친 빈 상여',steps:[...route.points.map(to=>({type:'move',actor:'boss',to,duration:Math.max(100,route.distance/900*1000/route.points.length),caption:m.reason})),{type:'dialogue',lines:[['서술','빈 상여가 아래뜰에 멎었다. 묶여 있던 천이 느슨해지고, 상여 안에서 낯선 혼의 울음이 샜다.']]}]});
 // Story.start prewrites its dialogue to the journal. Keep only this run's
 // replaced row so cancellation restores earlier legitimate replay history.
 const journal=app.profile.honroNarrative||[],journalIndex=journal.findIndex(row=>row.id===SCENE);m.sceneJournal={index:journalIndex<0?journal.length:journalIndex,previous:journalIndex<0?null:clone(journal[journalIndex])};
 if(!G.HonroStoryStaging.request(app,SCENE)){m.status='blocked';m.reason='다음 안전한 행동 끝에 상여의 길을 다시 확인합니다.';return;}app.dirty=true;app.engine.emit?.('save');
}
function settle(app){const b=app.engine.b,m=memory(b);if(!alive(boss(b))||m.completedOnce)return false;m.status='settled';m.completedOnce=1;delete m.sceneJournal;m.completedSerial=serial(b);m.completedRound=b.round;m.reason='빈 상여가 중앙 아래뜰에 멎었다.';m.blockers=[];delete boss(b).honroScenePose;app.dirty=true;return true;}
function blockMotion(app,blocks){const b=app.engine.b,m=memory(b);m.status='blocked';m.blockers=blocks;m.reason='상여 이동 보류 · '+[...new Set(blocks.map(p=>p.label))].slice(0,3).join('·')+' · 안전한 다음 행동 끝에 다시 확인합니다.';delete boss(b)?.honroScenePose;cancelScene(app);publishNotice(app);app.dirty=true;app.engine.emit?.('save');}
function advanceScene(app,dt,skip=false){const e=app.engine,b=e.b,m=memory(b),s=app.dialogue?.staging?.bierMotion||app.dialogue?.staging;if(cleanup(app)||!ownedScene(app)||m.status!=='moving'||s.complete||scenePaused(app))return false;if(!safeMotion(app,true)){blockMotion(app,[{kind:'action',id:'busy',label:'진행 중인 행동'}]);return false;}
 let budget=skip?60000:Math.max(0,dt)*900,changed=false;
 // A subpixel budget tail can be smaller than walkStep's progress epsilon.
 // Resume from the same validated pose next frame instead of inventing a gap.
 while(budget>.01&&s.cursor<s.steps.length){const step=s.steps[s.cursor];if(step.type==='dialogue'){s.complete=true;settle(app);break;}const u=boss(b),to=step.to;if(!s.applied[s.cursor]){s.focusActor=u.id;if(!skip)app.scene?.storyFocus?.(u.id,120);}
  if((b.honroTopview?Math.hypot(u.x-to.x,u.y-to.y):Math.abs(u.x-to.x))<.15){if(Math.abs(u.y-to.y)>1.5){blockMotion(app,[{kind:'route',id:'height',label:'이어지지 않는 지지면'}]);return false;}s.results[s.cursor]={status:'arrived',x:u.x,y:u.y};s.cursor++;s.elapsed=0;changed=true;continue;}
  const r=walkStep(e,u,to,Math.min(4,budget));if(r.blocked){blockMotion(app,r.blocked);return false;}
  // Copy only actual locomotion outputs. No HP, action, AI, mana or ordinary
  // movement allowance is borrowed across frames or saved as a temporary value.
  if(r.pose.hpx)e.placeWorldActor(u,{xyz:r.pose.hpx.position});
  for(const k of ['x','y','facing','angle','moving','walkPhase','tvHeading','tvStride','tvCteSupport'])if(Object.hasOwn(r.pose,k))u[k]=r.pose[k];m.lastValidPose={x:u.x,y:u.y};s.applied[s.cursor]=true;s.results[s.cursor]={status:'moving',x:u.x,y:u.y};s.elapsed+=r.distance/900*1000;u.honroScenePose={kind:'move',time:s.elapsed/1000};budget-=Math.max(r.distance,.001);changed=true;
 }
 if(ownedScene(app)&&s.steps[s.cursor]?.type==='dialogue'){s.complete=true;settle(app);}if(ownedScene(app)){G.HonroStoryStaging.snapshot(app);b.honroStory=clone(app.dialogue);app.dirty=true;}return changed;
}
let installed=false;
function installScene(){const S=G.HonroStoryStaging;if(!S||installed)return;installed=true;const tick=S.tick,skip=S.skipMotion,finish=S.finish,reader=S.reader;
 // Keep the caption's manual reader, but retain physical movement separately:
 // generic cue motion must never commit this collision-checked boss route.
 S.reader=function(lines,options){const staging=options.staging;if(staging?.id!==SCENE)return reader(lines,options);const motion=staging.bierMotion||(!staging.manualReader?clone(staging):null),out=reader(lines,options);if(motion){out.options.staging.bierMotion=motion;out.options.staging.cues=(out.options.staging.cues||[]).map(cues=>cues.filter(c=>!(c.type==='move'&&c.actor==='boss')));}return out;};
 const motion=app=>app.dialogue?.staging?.bierMotion||app.dialogue?.staging;
 S.tick=function(app,now){if(!active(app.engine?.b)||!ownedScene(app))return tick(app,now);cleanup(app);if(!ownedScene(app))return;const s=motion(app);if(s.complete)return tick(app,now);const dt=app.stagingLastTime==null?0:Math.min(.06,Math.max(0,(now-app.stagingLastTime)/1000));app.stagingLastTime=now;if(scenePaused(app))return;const cursor=s.cursor;advanceScene(app,dt);if(ownedScene(app)&&(cursor!==s.cursor||s.complete)){G.HonroStory.draw(app);G.HonroStory.save(app);}};
 S.skipMotion=function(app){if(!active(app.engine?.b)||!ownedScene(app))return skip(app);if(scenePaused(app))return false;const manual=!!app.dialogue.staging.bierMotion,out=advanceScene(app,0,true);if(ownedScene(app)){G.HonroStory.draw(app);G.HonroStory.save(app);}return manual?(!ownedScene(app)||!motion(app).complete):out;};
 S.finish=function(app,natural=false){if(!active(app.engine?.b)||!ownedScene(app))return finish(app,natural);if(scenePaused(app))return true;if(app.dialogue.staging.manualReader&&!app.dialogue.staging.bierMotion&&memory(app.engine.b).status==='moving'){blockMotion(app,[{kind:'route',id:'legacy-reader',label:'저장된 이동 경로 재확인'}]);return true;}if(!motion(app).complete){advanceScene(app,0,true);if(!ownedScene(app))return true;if(!motion(app).complete)return true;}return finish(app,natural);};
}
function entryFor(b,source){const base=spec(b).entries?.[source];if(!base||source!=='stage8-low-health'||!G.HonroEncounterDensity?.active(b))return base;
 const saved=b.honroState?.stage8Bier?.warnings?.[source]?.entry;if(saved)return saved;
 const u=boss(b),choice=(base.variants||[]).find(v=>u&&u.x>=(v.minBossX??-Infinity)&&u.x<(v.maxBossX??Infinity))||base,out=clone(choice);delete out.variants;delete out.minBossX;delete out.maxBossX;return out;
}
function entryBodyClear(b,u,flying,e={b}){const point=G.HonroTerrain.place(b,u,{flying,maxDistance:0,clearance:18});return !!point&&point.x===u.x&&Math.abs(point.y-u.y)<=.01&&!hazards(b,u,{x:u.x-u.r-18,y:u.y-u.h-3,w:u.r*2+36,h:u.h+6}).length&&!terrainBlockers(e,u).length;}
function spawn(app,action){const e=app.engine,b=e.b,m=memory(b),source=action.source;cleanup(app);acceptOpportunity(app);if(ended(app)||source!==sources[0]&&!alive(boss(b)))return false;if(m.entries[source])return true;const w=m.warnings[source],entry=entryFor(b,source);
 if(!entry||!w||w.cancelled||!w.opportunity||serial(b)<=w.serial||m.status==='moving'||!safeBoundary(app))return false;const key=boundary(app),n=action.n||1;if(b.honroState.lastCombatEventBoundary===key||e.alive(1).length+n>E.populationCap(b))return false;
 if(b.tvMap3||b.tvCteCampaign){
  const actions=G.HonroTopview.map3SpawnActions(source).map(a=>({...a,source}));
  if(actions.length!==n||execute(app,{type:'multi',actions})===false){w.status='blocked';return false;}
  const units=b.units.slice(-n);
  for(const u of units)u.honroStage8BierEntry=entry.side;
  w.status='spawned';m.entries[source]={x:actions[0].x,y:actions[0].y,side:entry.side,
    ids:units.map(u=>u.id),count:n,round:b.round,serial:serial(b)};
  b.honroState.lastCombatEventBoundary=key;app.dirty=true;return true;
 }
 const choices=[entry,...(entry.alternates||[]).filter(p=>!p.side||p.side===entry.side).map(p=>({...p,side:entry.side}))];
 for(const at of choices){if(G.HonroEncounterDensity?.active(b)&&at.members){if(!G.HonroEncounterDensity.spawnMembers(app,action,at))continue;const list=b.units.slice(-at.members.length);for(const u of list)u.honroStage8BierEntry=at.side;w.status='spawned';m.entries[source]={x:at.x,y:at.y,side:at.side,ids:list.map(u=>u.id),count:list.length,round:b.round,serial:serial(b)};b.honroState.lastCombatEventBoundary=key;app.dirty=true;return true;}const support=at.support||at.surfaceId,spacing=at.spacing??action.spacing??145,list=[],next=b.nextId,shadow={...b,units:[...b.units],nextId:b.nextId},flying=!!G.HonroWorld.archetypes[action.kind]?.flying;let valid=true;
  for(let i=0;i<n;i++){const x=at.x+(i-(n-1)/2)*spacing,contact=at.air&&flying?{y:at.y}:G.HonroMapEngine.surfaceY(b.terrain,x,at.y,support);if(!contact||(!at.air&&!support)||contact.t?.id&&contact.t.id!==support){valid=false;break;}const u=G.HonroWorld.createEnemy(shadow,app.stage,x,action.kind,next+i,contact.y,!!at.air);tuneOrdinary(shadow,u,app.stage,action.kind);
   Object.assign(u,{id:'event-'+(next+i),awake:true,aggroUntil:b.round+3,honroSpawnSource:source,honroStage8BierEntry:at.side,spawnX:u.x,spawnY:u.y});
   shadow.units=[...b.units,...list];if(!entryBodyClear(shadow,u,flying,e)){valid=false;break;}list.push(u);
  }
  if(!valid||list.length!==n)continue;b.nextId=next+n;b.units.push(...list);b.honroCounters.spawned+=n;w.status='spawned';m.entries[source]={x:at.x,y:at.y,support,side:at.side,ids:list.map(u=>u.id),count:n,round:b.round,serial:serial(b)};b.honroState.lastCombatEventBoundary=key;app.dirty=true;return true;
 }w.status='blocked';return false;
}
function tuneOrdinary(b,u,st,kind,elite=false){u.elite=!!elite;u.armor=elite?.12:.04;P.tuneEnemy(st,u,kind);u.combatBaseHp*=.6;u.hp=u.maxHp=Math.max(1,Math.round(u.maxHp*.6));P.enemyXP(b,u);}
const balance=E.balance;E.balance=function(b){if(!active(b))return balance(b);if(b.honroStage8BierTuned)return;for(const u of b.units)if(u.side===1&&u.id!=='boss'&&!u.honroMidboss&&!u.honroFinalBoss)tuneOrdinary(b,u,G.HONRO_CONTENT.stages[7],u.honroVariant||u.honroType,!!u.honroStage8BierElite);b.honroStage8BierTuned=1;};
const cap=E.populationCap;E.populationCap=function(b){return active(b)?(b.honroStage8BierRoster==='oldBudget20e0'?29:37):cap(b);};
const execute=W.execute;W.execute=function(app,action){return active(app.engine?.b)&&action?.type==='spawn'&&sources.includes(action.source)?spawn(app,action):execute(app,action);};
// In the denser fresh encounter the bier guards its own court. Legacy permanent
// aggro must not pull it through every early local fight once ineffective remote
// queues are removed. Any actual hit, local approach or the original two seals
// engages normal unrestricted AI permanently. Early defeat remains possible.
function bossGuardReady(e,write=true){const b=e.b,u=boss(b);if(!G.HonroEncounterDensity?.active(b)||b.honroStage8BierBossGuard!==1||!alive(u))return true;const m=memory(b);if(m.bossEngaged)return true;
 const seals=G.HonroQuestTargets.records(b).filter(t=>t.honroSeal),approached=e.heroesAlive().some(h=>Math.hypot(h.x-u.x,h.y-u.y)<1450&&Math.abs(h.y-u.y)<900),struck=u.hp<u.maxHp||u.shield>0&&u.hurt>0,freed=seals.length===2&&seals.every(t=>t.broken);
 if(!approached&&!struck&&!freed)return false;if(write)m.bossEngaged={round:b.round,serial:serial(b),reason:struck?'hit':freed?'seals':'approach'};return true;
}
const attach=E.attach;E.attach=function(app,e){const out=attach(app,e);if(!active(e.b)||e.honroStage8BierAttached)return out;e.honroStage8BierAttached=true;memory(e.b);installScene();
 if(G.HonroEncounterDensity?.active(e.b)&&e.b.honroStage8BierBossGuard===1){const combat=e.combatEnemies.bind(e);e.combatEnemies=function(){const ready=bossGuardReady(e);return combat().filter(u=>u.id!=='boss'||ready);};}
 const can=e.canAct.bind(e);e.canAct=function(){if(memory(e.b).status==='moving')return false;const ok=can();if(ok)offer(app);return ok;};
 const finish=e.finishAction.bind(e);e.finishAction=function(...args){const u=e.active,m=memory(e.b),previous=e.honroStage8BierAction;e.honroStage8BierAction=hero(u)&&!u.acted?{id:u.id,movement:!!m.offered[u.id],waves:Object.entries(m.warnings).filter(([,w])=>w.offered?.[u.id]&&!w.cancelled).map(([id])=>id)}:null;try{return finish(...args);}finally{e.honroStage8BierAction=previous;}};
 const tick=e.tick.bind(e);e.tick=function(...args){if(memory(e.b).status==='moving'){cleanup(app);return;}return tick(...args);};
 const hurt=e.hurt.bind(e);e.hurt=function(...args){const out=hurt(...args);if(args[0]?.id==='boss'&&args[1]>0&&e.unit(args[2])?.side===0&&G.HonroEncounterDensity?.active(e.b)&&e.b.honroStage8BierBossGuard===1&&!memory(e.b).bossEngaged)memory(e.b).bossEngaged={round:e.b.round,serial:serial(e.b),reason:'hit'};cleanup(app);return out;};return out;
};
const tick=G.HonroMission.tick;G.HonroMission.tick=function(app,dt){if(!active(app.engine?.b))return tick(app,dt);if(cleanup(app))return tick(app,dt);prepareWaves(app);offer(app);acceptOpportunity(app);const out=tick(app,dt);transition(app);publishNotice(app);return out;};
// Fresh narrative HUD and help keep the same current goal. Reinforcement and
// movement safety notices remain in their existing separate event channel.
// Presentation only: read the saved pending entry, never advance its gate or camera.
// The ordinary objective renderer owns label/HUD/minimap clearance. A pending
// threat gets one scoped additional offscreen hint; existing targets stay intact.
function pendingCrowWarning(b){
 if(!active(b)||!G.HonroEncounterDensity?.active(b)||['won','lost'].includes(b.phase)||!alive(boss(b)))return null;
 const source='stage8-settled-crows',m=b.honroState?.stage8Bier,w=m?.warnings?.[source],at=b.honroStage8BierSpec?.entries?.[source];
 if(!w||w.cancelled||m.entries?.[source]||!['announced','blocked'].includes(w.status)||!Number.isFinite(at?.x)||!Number.isFinite(at?.y))return null;
 if(b.tvMap3||b.tvCteCampaign){
  const [position]=G.HonroTopview.map3SpawnActions(source);if(!position)return null;
  return {id:'stage8-settled-crows-warning',kind:'reinforcement-warning',x:position.x,y:position.y,
    label:map3WaveLabels[source]+(w.status==='blocked'?' 진입 대기':' 예고')};
 }
 // Geometry-only bodies reuse the exact spawn clearance predicate. Do not call
 // createEnemy here: its unit constructor advances a global actor sequence.
 const def=G.HonroWorld.archetypes.crow,n=(b.honroEvents||[]).find(e=>e.id===source)?.action?.n||3,choices=[at,...(at.alternates||[]).filter(p=>!p.side||p.side===at.side)];let selected=null;
 for(const choice of choices){if(!choice.air)continue;const shadow={...b,units:[...b.units]};let valid=true;for(let i=0;i<n;i++){const u={id:'warning-crow-'+i,side:1,hp:1,dead:false,fixed:true,honroType:def.look,r:def.r,h:def.h,x:choice.x+(i-(n-1)/2)*(choice.spacing??at.spacing??145),y:choice.y};if(!entryBodyClear(shadow,u,true)){valid=false;break;}shadow.units.push(u);}if(valid){selected=choice;break;}}
 const point=selected||at;return{id:'stage8-settled-crows-warning',kind:'reinforcement-warning',x:point.x,y:point.y,label:!selected||w.status==='blocked'?'중앙 마당 까마귀 3 진입 대기':'중앙 마당 까마귀 3 예고'};
}
const state=G.HonroObjectives.state;G.HonroObjectives.state=function(b,st){const out=state(b,st);if(active(b)&&!out.quest){if(memory(b).reason)out.summary+=' · '+memory(b).reason;const notice=noticeText(b);if(notice){if(b.honroNarrativeRevision!==1)out.currentInstruction=notice;out.summary+=' · '+notice;}const crow=pendingCrowWarning(b);if(crow){out.currentInstruction=notice.replace('마당 위 까마귀 3','마당 까마귀3').replace('다음 행동 끝에 안전 확인','행동 뒤 확인');out.targets=[...out.targets,crow];}}return out;};
const refreshObjectives=G.HonroObjectives.refresh;G.HonroObjectives.refresh=function(app,...args){const out=refreshObjectives(app,...args);if(active(app.engine?.b)&&!app.training){const b=app.engine.b,crow=pendingCrowWarning(b);if(app.scene?.missionGuide){
 if(crow&&!app.dialogue)app.scene.missionTargets=[...app.scene.missionTargets,crow];
 return out;
 }const view=crow?G.HonroObjectives.state(b,app.stage):null,text=view?.currentInstruction||(b.honroNarrativeRevision!==1?noticeText(b):''),node=G.document?.getElementById?.('objective-text');if(view&&app.scene)app.scene.missionTargets=view.targets;if(text&&node){node.textContent=text;node.setAttribute?.('aria-label',text+' · 눌러서 목표 보기');}}return out;};
G.HonroStage8Bier={active,heroesOnRoad,withRoadHeroes,memory,sources,SCENE,gate,entryFor,safeMotion,safeBoundary,bodyBlockers,terrainBlockers,hazards,walkStep,probeRoute,chooseRoute,offer,acceptOpportunity,pendingCrowWarning,prepareWaves,transition,cleanup,advanceScene,settle,spawn,installScene,tuneOrdinary,cancelScene,noticeText,publishNotice,bossGuardReady};
})(globalThis);
