import {tacticalZoom} from './perspective.mjs';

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

function choose(scene,points,w,h,{allowCut=true,inside=.95,range}={}){
  const lens=scene.currentLens();
  const from={x:scene.cx,y:scene.cy,zoom:scene.zoomLevel,z:lens.elevation};
  const check=scene.fieldCoverage(points,.13);
  if(check.coverage>=inside&&!check.occluded)return transition(scene,from,from,'HOLD');
  const {normal}=tacticalZoom(w,h),min=normal*.72;
  const view={yaw:scene.viewYaw,pitch:scene.viewPitch,minZoom:range?.min??Math.min(from.zoom,min),field:true};
  const to=scene.frameCutscene(points,range?.max??from.zoom,true,view);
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
  state.pendingDirection=null;state.goal=null;state.urgent=false;state.intentAt=0;
  if(!preserveResults)state.events.clear();
  state.region=null;state.results=[];state.resultSample=0;
}

// Something the player set up earlier goes off while another body has the
// turn. It is one picture: where it stands, and everyone it reached.
const spanMs=1250;
function happen(scene,e,ids,stake=null){
  scene.happening={engine:e,ids:new Set(ids),stake,until:performance.now()+spanMs,z:scene.currentLens?.().elevation};
}
const happeningPoints=({engine:e,ids,stake})=>{
  const points=[...ids].map(id=>e.unit(id)).filter(u=>u&&!u.eaterCapturedBy).map(u=>({u,world:e.actorWorld(u)})).filter(p=>valid(p.world));
  if(stake)for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]])points.push({world:{x:stake.at.x+x*stake.radius*.7,y:stake.at.y+y*stake.radius*.7,z:stake.at.z}});
  return points;
};

export function observeEncounter(scene,e,ev){
  const hit=ev.name==='worldDamage'?ev.hit:null,away=e.b.side!==0||e.b.phase==='summon';
  if(ev.name==='stakeBurst'&&valid(ev.xyz)&&away){
    const group=encounterState(scene,e);
    if(group){
      group.events.set('stake',{kind:'stake',world:{...ev.xyz},damage:0,priority:45,footing:ev.xyz.z,until:performance.now()+spanMs});
      group.resultSample=0;
    }else happen(scene,e,[],{at:{...ev.xyz},radius:ev.size/e.combat3d.scale});
  }else if(hit?.stake&&away){
    // A burst is shown with everyone it reached. Any other stake calls the eye
    // only for a wound it deals out of sight; what it merely keeps up does not.
    const going=scene.happening,u=e.unit(hit.targetId);
    if(going?.stake&&going.engine===e&&near(hit.stake,going.stake.at)<.5)going.ids.add(hit.targetId);
    else if(u&&!encounterState(scene,e)&&scene.fieldCoverage?.([{world:hit.stake},{u,world:e.actorWorld(u)}],0).coverage<1)
      happen(scene,e,[hit.targetId],{at:hit.stake,radius:0});
  }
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
  entry.footing??=(unit?e.worldBodies?.motionState(unit)?.position?.z:null)??world.z;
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

// Every confirmed attack of the group: the telegraphed victim at any range,
// and each real projectile with the body it is closing on.
function threats(e,state,actors){
  const rows=[],byShot=new Map();
  const aimTime=globalThis.HONRO_CORE?.ENEMY_AIM_TELEGRAPH??.45;
  for(const a of groupTurn(e).actions)if(a.state==='flight'&&a.shot!==undefined)byShot.set(a.shot,a.owner);
  for(const actor of actors){
    const aim=actor.u.aiAim;
    const target=aim&&e.unit(aim.targetId??aim.target);
    if(live(target)&&Number.isFinite(aim.angle))
      rows.push({u:target,world:e.actorWorld(target),eta:Math.max(0,aimTime-(aim.age||0)),flight:false,by:actor});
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
      if(d>.08&&along>d*.78&&d-along<1.4){rows.push({u:target,world,eta:d/speed,flight:true,by:{world:{x:at.x,y:at.y,z:at.z}}});continue;}
    }
    // A short projection of the observed flight. It carries no hit prediction.
    const lead=Math.min(.22,5/speed);
    rows.push({world:{x:at.x+at.vx*lead,y:at.y+at.vy*lead,z:at.z+at.vz*lead},eta:lead,flight:true});
  }
  return rows;
}

// Whom each still-deciding actor is heading for. The engine's own target
// choice is read at most every 0.6 s and never written.
function intents(e,state,actors,now){
  if(now>=(state.intentAt??0)){
    state.intentAt=now+600;
    state.intent=new Map();
    if(e.b.phase!=='ally'&&e.enemyGroupTarget)for(const {u} of actors){
      const target=e.enemyGroupTarget(u);
      if(live(target)&&target.side!==u.side)state.intent.set(u.id,target.id);
    }
  }
  return state.intent;
}

const victimRank=u=>!u?1:u.side===0&&!u.summoned?4:u.side!==1?3:2;
const within=(p,list,range)=>list.some(q=>near(p.world,q.world)<=range);
function unique(points,limit=12){
  const out=[],ids=new Set();
  for(const p of points){
    if(!p||!valid(p.world))continue;
    if(p.u){if(ids.has(p.u.id))continue;ids.add(p.u.id);}
    out.push(p);
    if(out.length>=limit)break;
  }
  return out;
}

function zoomRange(scene,w,h){
  const {normal}=tacticalZoom(w,h);
  // The player's own zoom is the closest the automated turn frames, and the
  // value it hands back at the next player turn.
  scene.encounterHome??={zoom:scene.zoomLevel};
  const max=Math.min(scene.encounterHome.zoom,normal*1.2);
  return {max,min:Math.min(max,normal*.62)};
}
const frame=(scene,points,range)=>scene.frameCutscene(points,range.max,true,
  {yaw:scene.viewYaw,pitch:scene.viewPitch,minZoom:range.min,field:true});

// The subject of an automated group is its engagement: attackers together
// with the bodies they are about to hit, are hitting, or have just hit.
// Candidate sets run from the whole local scene down to the one victim that
// must be seen; the widest one that the lens can really hold is used.
function compose(scene,e,state,now,w,h){
  const actors=actorPoints(e,groupTurn(e).actions);
  const attacks=threats(e,state,actors);
  const results=(state.results??[]).filter(p=>p.targetId||p.kind==='terrain'||p.kind==='stake').slice(0,4);
  const must=unique([
    ...results.map(r=>({u:r.u,world:r.world,rank:victimRank(r.u)+2,eta:0})),
    ...attacks.filter(a=>a.u).map(a=>({u:a.u,world:a.world,rank:victimRank(a.u)+(a.eta<.6?1:0),eta:a.eta})),
  ].sort((a,b)=>b.rank-a.rank||a.eta-b.eta));
  const range=zoomRange(scene,w,h);
  const lead=actors.filter(p=>p.lead).slice(0,3).map(p=>({world:p.lead}));
  // A file that hauls a door up is one picture with the door.
  const haul=e.combat3d?.gate?.scene(e);
  let sets;
  if(haul&&!must.length){
    range.min=Math.min(range.max,tacticalZoom(w,h).normal*.33);
    const world=haul.door.map(world=>({world}));
    sets=[[...haul.crew,...world],[...haul.crew.slice(0,6),...world],[haul.crew[0],...world]];
  }else if(must.length){
    const primary=must[0],close=must.filter(p=>near(p.world,primary.world)<=9);
    const sources=unique(attacks.filter(a=>a.by&&a.u&&close.some(p=>p.u===a.u)).map(a=>a.by)
      .filter(p=>near(p.world,primary.world)<=16),6);
    const others=actors.filter(p=>near(p.world,primary.world)<=13);
    // Attackers arrive from one side. A partial counterweight behind the
    // victim keeps the body that is hit away from the screen edge.
    const balanced=set=>{
      const far=set.filter(p=>!close.includes(p)).sort((a,b)=>near(b.world,primary.world)-near(a.world,primary.world)).slice(0,3);
      const at=primary.world;
      return [...set,...far.map(p=>({world:{x:at.x+(at.x-p.world.x)*.45,y:at.y+(at.y-p.world.y)*.45,z:at.z}}))];
    };
    const wide=unique([...close,...sources,...others,...lead.filter(p=>near(p.world,primary.world)<=13)]);
    const pair=unique([...close,...sources]);
    sets=[balanced(wide),balanced(pair),pair,close,[primary]];
  }else{
    let base=localPoints(actors,state.region,13);
    if(!base.length&&actors.length)base=localPoints(actors);
    if(!base.length)return {range,urgent:false,points:[]};
    if(base.length>1||!state.region)state.region=base[Math.floor(base.length/2)].world;
    const intent=intents(e,state,actors,now);
    const victims=unique(base.map(p=>e.unit(intent.get(p.u.id))).filter(live)
      .map(u=>({u,world:e.actorWorld(u)})).filter(p=>within(p,base,14)),4);
    sets=[unique([...base,...victims,...lead]),unique([...base,...lead]),base];
  }
  let goal,points;
  for(const set of sets){
    if(!set.length)continue;
    const next=frame(scene,set,range);
    if(!next)continue;
    goal=next;points=set;
    if(next.fit!==false)break;
  }
  return {range,urgent:must.length>0,points:points??[],goal};
}

function recentResults(state,e,now,evaluation){
  const results=[];
  for(const [key,event] of state.events){
    if(event.until<=now){state.events.delete(key);continue;}
    const u=event.targetId&&e.unit(event.targetId);
    if(u&&!u.eaterCapturedBy){
      const motion=e.worldBodies?.motionState(u);
      // A blow that only lifts the feet is no fall: the body has to go down.
      const fall=motion?.forced&&motion.airborne&&event.footing-motion.position.z>.5;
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

const projected=(a,b,zoom,w,h)=>Math.hypot((b.x-a.x)*zoom/w,(b.y-a.y)*zoom/h);
const goalMs=140;

export function followEncounter(scene,e,projection,w,h){
  const state=encounterState(scene,e);
  if(!state)return false;
  const now=performance.now(),resized=state.w!==w||state.h!==h;
  if(resized){
    state.w=w;state.h=h;state.shot=null;state.pendingDirection=null;state.initialized=false;state.goal=null;
  }
  const lens=scene.currentLens(),reduced=scene.reducedMotion.matches;
  if(!state.initialized){
    state.initialized=true;
    state.z=lens.elevation;state.goal=null;state.nextSample=0;state.last=now;
    scene.fieldCameraTransition='HOLD';
  }
  if(!Number.isFinite(state.z))state.z=lens.elevation;
  scene.fieldCameraOwner=state.urgent?'encounter-impact':'encounter';
  scene.artilleryTrackingZ=state.z;
  if(now>=(state.resultSample??0)){
    state.resultSample=now+sampleMs;
    state.results=recentResults(state,e,now,p=>scene.fieldCoverage([p],0).occluded);
  }
  if(state.shot){
    const done=show(scene,state.shot,projection);
    state.z=scene.artilleryTrackingZ;state.last=now;
    if(done){state.shot=null;state.pendingDirection=null;}
    // The committed pose is published by followField after this call.
    return true;
  }
  const from={x:scene.cx,y:scene.cy,zoom:scene.zoomLevel,z:state.z};
  if(!scene.frameCutscene){scene.fieldCameraTransition='HOLD';return true;}
  if(now>=(state.nextSample??0)){
    state.nextSample=now+goalMs;
    const {goal,urgent,points}=compose(scene,e,state,now,w,h);
    state.urgent=urgent;
    scene.fieldCameraOwner=urgent?'encounter-impact':'encounter';
    if(goal){
      const prior=state.goal,rest=prior??from;
      // Small corrections of a resting frame are noise; a new subject is not.
      const moved=projected(rest,goal,from.zoom,w,h)>.035||Math.abs(goal.zoom-rest.zoom)>.05*rest.zoom||
        Math.abs((goal.z??from.z)-rest.z)>.5||!!prior&&urgent!==prior.urgent;
      if(moved){
        // Zoom in again only for a real change of subject, never as breathing.
        const zoom=prior&&goal.zoom>prior.zoom&&goal.zoom<prior.zoom*1.15&&urgent===prior.urgent?prior.zoom:goal.zoom;
        state.goal={x:goal.x,y:goal.y,zoom,z:Number.isFinite(goal.z)?goal.z:from.z,urgent,anchor:points[0]?.world};
      }
    }
  }
  approach(scene,state,from,projection,w,h,now);
  return true;
}

// Toward the goal at one even pace, or by a single cut when it is far off.
function approach(scene,state,from,projection,w,h,now){
  const goal=state.goal,reduced=scene.reducedMotion.matches,dt=Math.min(.1,Math.max(0,(now-(state.last??now))/1000));
  state.last=now;
  if(!goal){scene.fieldCameraTransition='HOLD';return;}
  const travel=projected(from,goal,from.zoom,w,h),zooming=Math.abs(goal.zoom-from.zoom)>.02*from.zoom;
  if(travel<.004&&!zooming&&Math.abs(goal.z-from.z)<.05){scene.fieldCameraTransition='HOLD';return;}
  if(travel>1.12||reduced&&(travel>.3||zooming)){
    // A distant engagement is joined by a cut, after its direction is shown.
    state.shot=transition(scene,from,goal,'CUT');
    state.pendingDirection=goal.anchor?{world:goal.anchor,kind:'direction'}:null;
    return;
  }
  if(reduced)return;
  // A damped follow keeps a running pack and its victim in one moving frame;
  // it tightens as a confirmed strike approaches.
  const amount=-Math.expm1(-dt/(goal.urgent?.2:.42));
  const center=projection.inverse(from.x+(goal.x-from.x)*amount,from.y+(goal.y-from.y)*amount);
  scene.x=center.x;scene.y=center.y;
  scene.scale=(from.zoom+(goal.zoom-from.zoom)*amount)*projection.forward(1,1).x;
  state.z=from.z+(goal.z-from.z)*amount;
  scene.artilleryTrackingZ=state.z;
  scene.fieldCameraTransition=zooming?'REFRAME':'PAN';
}

// The threads of one turn are looked along before they are drawn; a stake that
// went off is looked at with whoever it threw.
export function followHappening(scene,e,projection,w,h){
  const b=e.b,u=e.active,now=performance.now(),turn=b.phase==='summon'&&u?.summonKind==='sew'?`${b.session}:${b.round}:${u.id}`:null;
  if(turn&&scene.threadTurn!==turn&&b.summonTurn?.stage==='approach'){
    scene.threadTurn=turn;
    const owner=e.unit(u.summonOwner),caught=owner?e.threads(owner).flatMap(row=>row.caught.map(({t})=>t.id)):[];
    if(caught.length)happen(scene,e,[owner.id,...caught]);
  }
  const state=scene.happening;
  if(!state||state.engine!==e)return false;
  if(turn&&!state.stake)state.until=now+1;
  if(now>=state.until){scene.happening=null;return false;}
  scene.fieldCameraOwner='happening';
  scene.artilleryTrackingZ=state.z;
  if(state.shot){
    if(show(scene,state.shot,projection))state.shot=null;
    state.z=scene.artilleryTrackingZ;state.last=now;
    return true;
  }
  const from={x:scene.cx,y:scene.cy,zoom:scene.zoomLevel,z:Number.isFinite(state.z)?state.z:scene.currentLens().elevation};
  if(now>=(state.next??0)){
    state.next=now+goalMs;
    const goal=scene.frameCutscene&&frame(scene,happeningPoints(state),zoomRange(scene,w,h));
    if(goal)state.goal={x:goal.x,y:goal.y,zoom:state.goal?Math.min(goal.zoom,state.goal.zoom):goal.zoom,z:Number.isFinite(goal.z)?goal.z:from.z,urgent:true};
  }
  approach(scene,state,from,projection,w,h,now);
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
    arrival=scene.groupArrival={key:request.key,engine:e,points,grouped:!request.solo,startedAt:performance.now()};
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
    arrival.shot=choose(scene,arrival.points,w,h,arrival.grouped?{range:zoomRange(scene,w,h)}:undefined);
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
      state.goal=null;state.last=performance.now();
      state.nextSample=performance.now()+goalMs;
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
    if(cue.until<=now||cue.kind==='stake')continue;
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
    const shot=choose(scene,[{u,world:e.actorWorld(u)}],w,h);
    const home=scene.encounterHome;
    if(home&&u.side===0&&!u.summoned){
      // The automated turn may have widened the lens. The first player actor
      // receives the zoom the player had chosen before it.
      scene.encounterHome=null;
      if(Math.abs(home.zoom-shot.to.zoom)>.02*home.zoom){
        shot.to={...shot.to,zoom:home.zoom};
        if(shot.mode==='HOLD'){
          shot.mode=scene.fieldCameraTransition='REFRAME';
          shot.end=shot.start+shots.REFRAME*1000;
        }
      }
    }
    scene.cameraArrival={key,shot};
  }
  scene.fieldCameraOwner='actor-transition';
  const arrival=scene.cameraArrival;
  arrival.done=show(scene,arrival.shot,projection);
  return true;
}
