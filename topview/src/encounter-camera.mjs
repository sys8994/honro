import {fieldZoom} from './perspective.mjs';

const ease=t=>t*t*(3-2*t);
const shots={PAN:.36,REFRAME:.58,CUT:.19,HOLD:0};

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

function choose(scene,points,w,h){
  const lens=scene.currentLens();
  const from={x:scene.cx,y:scene.cy,zoom:scene.zoomLevel,z:lens.elevation};
  const check=scene.fieldCoverage(points,.13);
  if(check.coverage>=.95&&!check.occluded)return transition(scene,from,from,'HOLD');
  const {normal}=fieldZoom(w,h),min=normal*.72;
  const view={yaw:scene.viewYaw,pitch:scene.viewPitch,minZoom:min,field:true};
  const to=scene.frameCutscene(points,Math.max(min,Math.min(from.zoom,normal)),true,view);
  if(!to)return transition(scene,from,from,'HOLD');
  const travel=Math.hypot((to.x-from.x)*from.zoom/w,(to.y-from.y)*from.zoom/h);
  const mode=fieldTransition(check.coverage,travel,Math.abs(to.zoom-from.zoom)>.06,check.occluded);
  return transition(scene,from,to,mode);
}

export function followEncounter(scene,e,projection,w,h){
  const b=e.b,turn=b.enemyTurn;
  if(!turn||e.enemyGroup?.solo!==false||!turn.actions.length)return false;
  const key=`${b.session}:${b.round}:${turn.cursor}`;
  let state=scene.encounterFrame;
  const point=u=>({u,world:e.actorWorld(u)});
  if(state?.key!==key||state.w!==w||state.h!==h){
    const members=turn.actions.map(a=>e.unit(a.owner)).filter(u=>u&&!u.dead);
    if(!members.length)return false;
    const actors=members.map(point);
    const targets=[...new Set(members.map(u=>e.enemyGroupTarget(u)).filter(u=>u&&!u.dead))].map(point);
    // Wide, forced groups keep a readable foreground. The actual damage
    // area can take the second shot if it lies outside this one.
    const nearby=targets.filter(t=>actors.some(a=>
      Math.hypot(a.world.x-t.world.x,a.world.y-t.world.y,2*(a.world.z-t.world.z))<14));
    state=scene.encounterFrame={key,w,h,attack:choose(scene,[...actors,...nearby],w,h),impact:null};
  }
  const damage=b.reviewDamage??{};
  if(!state.impact){
    const victim=Object.entries(damage).sort((a,b)=>b[1]-a[1]).map(([id])=>e.unit(id)).filter(Boolean)[0];
    if(victim&&scene.fieldCoverage([point(victim)],.07).coverage===0&&
        (turn.actions.some(a=>a.state==='flight')||turn.actions.every(a=>a.state==='done'))){
      state.impact=choose(scene,[point(victim)],w,h);
      const foot=e.actorWorld(victim),screen=scene.screenXYZ(foot);
      if(screen.depth>.1)state.cue={x:screen.x,y:screen.y,until:performance.now()+450,damage:damage[victim.id]};
    }
  }
  scene.fieldCameraOwner=state.impact?'encounter-impact':'encounter';
  show(scene,state.impact??state.attack,projection);
  return true;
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
