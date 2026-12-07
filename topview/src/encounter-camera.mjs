import {fieldZoom} from './perspective.mjs';

const ease=t=>t*t*(3-2*t);
const shots={PAN:.29,REFRAME:.46,CUT:.15,HOLD:0};

export function fieldTransition(coverage,travel,zoomChanged,occluded=false){
  if(coverage>=.95&&!occluded)return 'HOLD';
  if(occluded||travel>1.12)return 'CUT';
  return travel<.48&&!zoomChanged?'PAN':'REFRAME';
}

function transition(scene,from,to,mode){
  const now=performance.now();
  scene.fieldCameraTransition=mode;
  return {from,to,mode,start:now,end:now+shots[mode]*1000};
}

function show(scene,shot,projection){
  const {from,to,mode,start,end}=shot;
  const now=performance.now(),raw=scene.reducedMotion.matches||end===start?1:
    Math.max(0,Math.min(1,(now-start)/(end-start)));
  const t=mode==='CUT'?Number(raw>=1):ease(raw);
  const center=projection.inverse(from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t);
  scene.x=center.x;scene.y=center.y;
  scene.scale=(from.zoom+(to.zoom-from.zoom)*t)*projection.forward(1,1).x;
  scene.artilleryTrackingZ=Number.isFinite(from.z)&&Number.isFinite(to.z)?from.z+(to.z-from.z)*t:to.z;
  return raw===1;
}

const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,1.6*(a.z-b.z));
const valid=p=>p&&Number.isFinite(p.x+p.y+p.z);
const sampleMs=200;
const live=u=>u&&!u.dead&&u.hp>0&&!u.eaterCapturedBy&&!u.enthrall&&
  !u.honroMonsterState?.attachedTo&&!u.honroMonsterState?.mergedInto;
const groupTurn=e=>e.automatedTurn??e.b.enemyTurn;
const isGrouped=e=>(e.automatedGroup??e.enemyGroup)?.solo===false;
const groupKey=e=>isGrouped(e)&&groupTurn(e)?.actions.length?
  `${e.b.session}:${e.b.round}:${e.b.side}:${e.b.phase}:${groupTurn(e).cursor}`:null;

function choose(scene,points,w,h,{allowCut=true,inside=.95}={}){
  const lens=scene.currentLens();
  const from={x:scene.cx,y:scene.cy,zoom:scene.zoomLevel,z:lens.elevation};
  const check=scene.fieldCoverage(points,.13);
  if(check.coverage>=inside&&!check.occluded)return transition(scene,from,from,'HOLD');
  const {normal}=fieldZoom(w,h),min=normal*.72;
  const view={yaw:scene.viewYaw,pitch:scene.viewPitch,minZoom:Math.min(from.zoom,min),field:true};
  const to=scene.frameCutscene(points,from.zoom,true,view);
  if(!to)return transition(scene,from,from,'HOLD');
  const travel=Math.hypot((to.x-from.x)*from.zoom/w,(to.y-from.y)*from.zoom/h);
  if(travel<.055&&Math.abs(to.zoom-from.zoom)<.04&&Math.abs(to.z-from.z)<.7)return transition(scene,from,from,'HOLD');
  if(!allowCut&&travel>.65)return transition(scene,from,from,'HOLD');
  const mode=fieldTransition(check.coverage,travel,Math.abs(to.zoom-from.zoom)>.06,check.occluded);
  return transition(scene,from,to,!allowCut&&mode==='CUT'?'REFRAME':mode);
}

function encounterState(scene,e){
  const key=groupKey(e);
  if(!key)return null;
  if(scene.encounterFrame?.key!==key||scene.encounterFrame.engine!==e)
    scene.encounterFrame={key,engine:e,events:new Map(),targets:new Map()};
  return scene.encounterFrame;
}

export function suspendEncounter(scene,{preserveResults=false}={}){
  const state=scene.encounterFrame;
  if(!state)return;
  state.shot=null;state.nextSample=0;state.initialized=false;
  state.pendingDirection=null;state.outsideSince=null;
  if(!preserveResults)state.events.clear();
  state.result=null;state.region=null;state.results=[];state.resultSample=0;
}

export function observeEncounter(scene,e,ev){
  const hit=ev.name==='worldDamage'?ev.hit:null;
  const contact=ev.type==='encounterContact'?ev:null;
  const bodyContact=ev.encounterBodyContact;
  const launch=ev.type==='topviewActorLaunch'?ev.encounterTarget:null;
  if(!hit&&!contact&&!bodyContact&&!launch)return;
  const state=encounterState(scene,e);
  if(!state)return;
  if(launch){
    const shot=ev.projectile?.shot;
    if(shot!==undefined)state.targets.set(shot,launch);
    return;
  }
  const world=ev.xyz;
  if(!valid(world))return;
  const targetId=hit?.targetId??contact?.targetId??bodyContact?.targetId;
  const unit=targetId&&e.unit(targetId);
  const kind=hit?'hit':bodyContact?.kind??contact.kind;
  // A real contact followed by its damage event is one result for this actor.
  const key=targetId??`area:${Math.round(world.x/4)}:${Math.round(world.y/4)}:${Math.round(world.z/3)}`;
  const previous=state.events.get(key);
  const entry=previous??{world:{...world},targetId,damage:0,priority:0};
  entry.kind=entry.damage>0&&kind==='contact'?entry.kind:kind;
  entry.world={...world};
  entry.owner=hit?.owner??contact?.owner??bodyContact?.owner??entry.owner;
  entry.shot=hit?.shot??contact?.shot??bodyContact?.shot??entry.shot;
  entry.damage+=hit?.actual??0;
  entry.dead=unit?.dead||unit?.hp<=0;
  entry.priority=(entry.dead?80:0)+(unit?.honroObjectiveTarget||unit?.honroAlly&&unit.side===2||unit?.id==='objective'?60:0)+
    (targetId?20:0)+Math.min(35,entry.damage/4)+(bodyContact?25:0);
  entry.until=performance.now()+(entry.dead?1200:950);
  state.events.set(key,entry);
  state.resultSample=0;
  if(state.events.size>24)state.events.delete(state.events.keys().next().value);
}

function localPoints(points,anchor,range=11){
  if(!points.length)return [];
  const center=anchor??points.reduce((best,p)=>{
    const weight=q=>points.reduce((n,other)=>n+(near(q.world,other.world)<=range?other.weight??1:0),0);
    return weight(p)>weight(best)?p:best;
  }).world;
  return points.filter(p=>near(p.world,center)<=range)
    .sort((a,b)=>near(a.world,center)-near(b.world,center)).slice(0,8);
}

function actorPoints(e,actions){
  return actions.flatMap(a=>{
    const u=e.unit(a.owner);
    if(a.state==='done'||!live(u))return [];
    const world=e.actorWorld(u),moving=u.hpx?.locomoting||u.moving>.01;
    const path=u.tvPath?.[0],scale=e.combat3d.scale;
    const next=moving&&path&&e.combat3d.toWorld?.(path.x,path.y,0,path.surfaceId,Number.isFinite(path.z)?path.z+.05:world.z+.75);
    const d=valid(next)?near(next,world):0;
    const lead=d>.2&&Math.abs(next.z-world.z)<.8?
      {x:world.x+(next.x-world.x)*Math.min(1,.85/d),y:world.y+(next.y-world.y)*Math.min(1,.85/d),z:world.z}:null;
    return [{u,world,lead,weight:moving?2:1}];
  });
}

function engagements(e,state,actors){
  const byTarget=new Map(),byShot=new Map(),samples=[];
  const aimTime=globalThis.HONRO_CORE?.ENEMY_AIM_TELEGRAPH??.45;
  for(const a of groupTurn(e).actions)if(a.state==='flight'&&a.shot!==undefined)byShot.set(a.shot,a.owner);
  const add=(u,world,eta,flight)=>{
    if(!valid(world))return;
    const key=u?.id;
    const p=key&&byTarget.get(key);
    if(p){
      p.eta=p.flight===flight?Math.min(p.eta,eta):flight?eta:p.eta;
      p.flight||=flight;p.weight++;return;
    }
    const row={u,world,eta,flight,weight:1};
    if(key)byTarget.set(key,row);
    samples.push(row);
  };
  for(const {u,world:origin} of actors){
    const aim=u.aiAim;
    const target=aim&&e.unit(aim.targetId??aim.target);
    if(live(target)&&Number.isFinite(aim.angle)&&aim.power>0){
      const world=e.actorWorld(target),heading=aim.angle*Math.PI/180;
      const dot=(world.x-origin.x)*Math.cos(heading)-(world.y-origin.y)*Math.sin(heading);
      if(dot>=0&&near(world,origin)>7)add(target,world,Math.max(0,aimTime-aim.age),false);
    }
  }
  const seen=new Set();
  for(const p of e.b.projectiles){
    const at=p.xyz;
    if(seen.has(p.shot)||byShot.get(p.shot)!==p.owner||p.child||p.followup||p.returning||!valid(at))continue;
    seen.add(p.shot);
    const speed=Math.hypot(at.vx,at.vy);
    if(!(speed>.5))continue;
    const target=e.unit(p.targetId??state.targets.get(p.shot));
    if(live(target)){
      const world=e.actorWorld(target),dx=world.x-at.x,dy=world.y-at.y,d=Math.hypot(dx,dy);
      const along=(dx*at.vx+dy*at.vy)/speed;
      if(d>.08&&along>d*.78&&d-along<1.4){add(target,world,d/speed,true);continue;}
    }
    // A short projection of the observed flight. It carries no hit prediction.
    const lead=Math.min(.22,5/speed);
    add(undefined,{x:at.x+at.vx*lead,y:at.y+at.vy*lead,z:at.z+at.vz*lead},lead,true);
  }
  return samples;
}

function recentResults(state,e,now,evaluation){
  const results=[];
  for(const [key,event] of state.events){
    if(event.until<=now){state.events.delete(key);continue;}
    const u=event.targetId&&e.unit(event.targetId);
    if(u&&!u.eaterCapturedBy){
      const motion=e.worldBodies?.motionState(u);
      const fall=motion?.forced&&motion.airborne;
      const prior=event.origin??=event.world;
      const moved=motion&&near(motion.position,prior)>1.5;
      const dead=u.dead||u.hp<=0;
      const stage=dead?'death':fall?'fall':motion?.forced&&moved?'push':null;
      if(stage&&stage!==event.outcome){
        event.outcome=stage;event.until=now+950;
      }
      if((stage||motion?.land&&event.outcome)&&motion?.position)event.world={...motion.position};
    }
    const point={u,world:event.world};
    event.occluded=evaluation?.(point)??false;
    results.push({...event,u,weight:event.priority/20+1});
  }
  return results.sort((a,b)=>Number(!!b.outcome)-Number(!!a.outcome)||b.priority-a.priority);
}

function startEncounterShot(scene,state,points,w,h,now,options){
  const shot=choose(scene,points,w,h,options);
  if(shot.mode==='HOLD')return false;
  state.shot=shot;
  state.z=shot.from.z;
  state.pendingDirection=shot.mode==='CUT'?{world:points[0].world,kind:'direction'}:null;
  state.outsideSince=null;
  state.nextSample=Math.max(now+sampleMs,shot.end);
  return true;
}

export function followEncounter(scene,e,projection,w,h){
  const state=encounterState(scene,e);
  if(!state)return false;
  const now=performance.now(),resized=state.w!==w||state.h!==h;
  if(resized){
    state.w=w;state.h=h;state.shot=null;state.pendingDirection=null;state.initialized=false;
  }
  scene.fieldCameraOwner=state.result?'encounter-impact':'encounter';
  if(Number.isFinite(state.z)&&state.initialized)scene.artilleryTrackingZ=state.z;
  if(now>=(state.resultSample??0)){
    state.resultSample=now+sampleMs;
    state.results=recentResults(state,e,now,p=>scene.fieldCoverage([p],0).occluded);
  }
  if(state.shot){
    const done=show(scene,state.shot,projection);
    state.z=scene.artilleryTrackingZ;
    if(done){state.shot=null;state.pendingDirection=null;}
    // The committed pose is published by followField after this call.
    return true;
  }
  if(state.initialized&&now<state.nextSample)return true;

  const actors=actorPoints(e,groupTurn(e).actions);
  const attacks=engagements(e,state,actors);
  const results=state.results??[];
  state.nextSample=now+sampleMs;
  if(!state.initialized){
    state.initialized=true;
    state.z=scene.currentLens().elevation;
    scene.artilleryTrackingZ=state.z;
    scene.fieldCameraTransition='HOLD';
    const main=localPoints(actors,state.result?.world);
    state.region??=main[0]?.world;
    const local=[...main,...attacks.filter(p=>main.some(a=>near(a.world,p.world)<8))].slice(0,8);
    const next=state.result?localPoints(results.length?results:attacks,state.result.world):local;
    if(next.length)startEncounterShot(scene,state,next,w,h,now,{inside:.8});
    // Show the direction in the current view before moving.
    return true;
  }

  if(!state.resultUsed){
    const flying=attacks.filter(p=>p.flight&&p.eta>.27);
    const ready=attacks.filter(p=>!p.flight&&p.eta>.16);
    const approaching=localPoints(flying.length?flying:ready);
    const outside=p=>scene.fieldCoverage(p,.09).coverage<.5;
    const actual=results.filter(p=>p.targetId||p.kind==='terrain');
    const main=actual[0];
    const area=approaching.length&&outside(approaching)?approaching:
      main&&outside([main])?localPoints(actual,main.world):[];
    const early=area===approaching;
    if(area.length&&startEncounterShot(scene,state,area,w,h,now,{inside:.75,allowCut:!early||flying.length>0})){
      state.result={world:area[0].world};state.resultUsed=true;
      state.preImpact=area===approaching;
      scene.fieldCameraOwner='encounter-impact';
      return true;
    }
  }

  let nearby=localPoints(actors,state.region,13);
  if(!nearby.length&&actors.length)nearby=localPoints(actors);
  const points=state.result?localPoints(results.length?results:attacks,state.result.world,7):
    [...nearby,...nearby.filter(p=>p.lead).slice(0,2).map(p=>({world:p.lead})),
      ...attacks.filter(p=>nearby.some(a=>near(a.world,p.world)<7)).slice(0,2)].slice(0,10);
  // The actor cluster travels with the region. Keep a separate sticky anchor
  // for genuinely split encounters so a single distant straggler cannot pan it.
  if(!points.length)return true;
  const view=scene.fieldCoverage(points,.09);
  if(view.coverage>=.66&&!view.occluded){
    state.outsideSince=null;
    if(!state.result&&nearby.length>1)state.region=nearby[Math.floor(nearby.length/2)].world;
    return true;
  }
  state.outsideSince??=now;
  if(now-state.outsideSince<sampleMs||scene.reducedMotion.matches)return true;
  if(startEncounterShot(scene,state,points,w,h,now,{allowCut:false,inside:.76})&&!state.result)
    state.region=points[0].world;
  return true;
}

const entrySafe=(scene,points)=>{
  const {coverage,occluded}=scene.fieldCoverage(points,.13);
  return coverage>=.95&&!occluded;
};
const entryBypassed=scene=>!scene.viewport||!scene.fieldCoverage||!scene.frameCutscene||
  scene.canvas?.isConnected===false||scene.reducedMotion.matches||scene.priorityCamera||
  scene.artilleryTransition||scene.manual||globalThis.HonroAttackCamera?.blocksFocus(scene);

export function groupEntryReady(scene,e,request){
  if(entryBypassed(scene)){
    scene.groupArrival=null;
    return true;
  }
  let arrival=scene.groupArrival;
  if(arrival?.key!==request.key||arrival.engine!==e){
    const actors=actorPoints(e,request.members.map(owner=>({owner,state:'ready'})));
    const points=request.solo?actors:localPoints(actors);
    if(!points.length||entrySafe(scene,points))return true;
    arrival=scene.groupArrival={key:request.key,engine:e,points,startedAt:performance.now()};
  }
  return arrival.ready||performance.now()-arrival.startedAt>=900;
}

export function followGroupEntry(scene,e,projection,w,h){
  const arrival=scene.groupArrival;
  if(!arrival)return false;
  if(arrival.engine!==e||arrival.key!==e.automatedEntry?.key||entryBypassed(scene)){
    scene.groupArrival=null;
    return false;
  }
  scene.fieldCameraOwner='encounter-entry';
  if(!arrival.shot||arrival.w!==w||arrival.h!==h){
    arrival.w=w;arrival.h=h;
    arrival.shot=choose(scene,arrival.points,w,h);
    arrival.pendingDirection=arrival.shot.mode==='CUT'?{world:arrival.points[0].world,kind:'direction'}:null;
    arrival.ready=false;
  }
  arrival.arrived=show(scene,arrival.shot,projection);
  return true;
}

export function commitGroupEntry(scene,e){
  const arrival=scene.groupArrival;
  if(!arrival||arrival.engine!==e||!arrival.arrived||arrival.ready)return;
  // Check the lens after placeCamera has applied the real viewport bounds.
  if(entrySafe(scene,arrival.points)){
    arrival.ready=true;
    arrival.pendingDirection=null;
    const state=encounterState(scene,e);
    if(state){
      state.initialized=true;
      state.region=arrival.points[0].world;
      state.z=scene.currentLens().elevation;
      state.nextSample=performance.now()+sampleMs;
    }else scene.cameraArrival={key:`${e.b.session}:${e.b.round}:${e.b.side}:${arrival.points[0].u.id}`,done:true};
  }
}

export function encounterCues(scene,e,now){
  const cue=scene.groupArrival?.pendingDirection;
  if(cue&&scene.fieldCameraOwner==='encounter-entry')return [cue];
  const state=scene.encounterFrame;
  if(!state||state.engine!==e||state.key!==groupKey(e)||!scene.fieldCameraOwner.startsWith('encounter'))return [];
  const pending=state.pendingDirection?[state.pendingDirection]:[];
  const areas=[];
  for(const cue of state.results??[]){
    if(cue.until<=now)continue;
    const area=areas.find(a=>near(a.world,cue.world)<2.2&&!!a.occluded===!!cue.occluded);
    if(area)area.damage+=cue.damage;
    else areas.push({...cue});
    if(areas.length>=8)break;
  }
  return [...pending,...areas];
}

export function encounterEdge(p,w,h,cover=[],occupied=[]){
  const dx=(p.depth>.1?p.x-w/2:p.right)/Math.max(1,p.depth>.1?w/2:1);
  const dy=p.depth>.1?(p.y-h/2)/(h/2):Math.max(.25,p.down);
  const extent=Math.max(.001,Math.abs(dx),Math.abs(dy));
  const x=w/2+(w*.38)*dx/extent,y=h/2+(h*.30)*dy/extent;
  const clear=(x,y)=>!cover.some(r=>x+39>=r.left&&x-39<=r.right&&y+14>=r.top&&y-14<=r.bottom)&&
    !occupied.some(p=>Math.abs(p.x-x)<80&&Math.abs(p.y-y)<30);
  const horizontal=Math.abs(dx)<Math.abs(dy);
  for(const offset of [0,32,-32,64,-64]){
    const a=Math.max(41,Math.min(w-41,x+(horizontal?offset:0)));
    const b=Math.max(22,Math.min(h-25,y+(horizontal?0:offset)));
    if(clear(a,b))return {x:a,y:b,angle:Math.atan2(dy*(h*.3),dx*(w*.38))};
  }
  return null;
}

export function enterActor(scene,e,u,key,projection,w,h){
  if(!scene.frameCutscene||!scene.fieldCoverage||!u)return false;
  if(scene.entryCameraActor===u.id){
    scene.cameraArrival={key,done:true};scene.entryCameraActor=null;
  }
  const pose=scene.cameraArrival;
  if(pose?.key===key&&pose.done)return false;
  if(pose?.key!==key){
    scene.moveLook=null;
    scene.cameraArrival={key,shot:choose(scene,[{u,world:e.actorWorld(u)}],w,h)};
  }
  scene.fieldCameraOwner='actor-transition';
  const arrival=scene.cameraArrival;
  arrival.done=show(scene,arrival.shot,projection);
  return true;
}
