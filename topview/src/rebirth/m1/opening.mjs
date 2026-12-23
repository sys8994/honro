import {THREE} from '../../../characters/world-api.mjs';
import {createCameraPath} from './camera-path.mjs';

// First sight of the world: from high over the dark pass, down the valley past
// the pines, to the one lit inn. It ends exactly on the inn's own composition.
const {lerp,clamp}=THREE.MathUtils;
const beats=[
  // seconds, share of the turn round the inn, share of the way in, metres above the inn, share of the gaze that has found the inn
  [0,0,0,24,0],[2.5,.03,.16,20.5,.14],[4.7,.13,.42,13.5,.72],[6.7,.38,.68,6.8,1],[8.5,.75,.88,3.5,1],
];
export const openingSeconds=10.4;

// An authored `opening` list of camera keys on the rest replaces the derived ones.
export function openingKeys({pose,from,authored,swing=1,rise=1,lag=1}){
  const last={at:openingSeconds,eye:pose.eye,target:pose.target,fov:pose.fov};
  if(authored?.length)return [...authored,{...last,at:Math.max(openingSeconds,authored.at(-1).at+1.6)}];
  const [tx,ty,tz]=pose.target,[ex,ey]=pose.eye;
  const near=Math.hypot(ex-tx,ey-ty),end=Math.atan2(ey-ty,ex-tx);
  const dx=from[0]-tx,dy=from[1]-ty,far=clamp(Math.hypot(dx,dy)*1.25,40,64);
  let turn=end-Math.atan2(dy,dx);
  turn=Math.atan2(Math.sin(turn),Math.cos(turn));
  // A half circle round the inn would spin the world; start part of the way along.
  const arc=clamp(turn,-1.95,1.95)*swing,start=end-arc;
  const eyeAt=(share,way,up)=>{
    const a=start+arc*share**lag,r=far*(near/far)**way;
    return [tx+Math.cos(a)*r,ty+Math.sin(a)*r,tz+up*(1+(rise-1)*4*way*(1-way))];
  };
  // It opens on the last light behind the ridges and only then finds the lamp.
  const [sx,sy]=eyeAt(0,0,0),away=[tx+(tx-sx)*1.4,ty+(ty-sy)*1.4,tz+19];
  return [...beats.map(([at,share,way,up,found])=>({at,eye:eyeAt(share,way,up),
    target:[0,1,2].map(i=>lerp(away[i],pose.target[i]+(i===2?.5:0),found)),fov:lerp(38,pose.fov,way)})),last];
}

// Fly the few lines that suit this inn and keep the one with the clearest
// view: no trunk through the lens, no bough across the fire as it comes in.
const lines=[1,.85,.7].flatMap(swing=>[1,.7,1.6].flatMap(lag=>[1,.75,1.4].map(rise=>({swing,lag,rise}))));
function scout(options,path){
  if(options.authored?.length||!options.blocked)return path({});
  const [x,y,z]=options.pose.target,subjects=options.subjects??[[x,y,z]];
  let best=null;
  for(const [order,line] of lines.entries()){
    const flight=path(line);
    let cost=order*.08,before=null;
    for(let t=flight.seconds*.42;t<flight.seconds-.2&&!(cost>=best?.cost);t+=.26){
      const {eye}=flight.sample(t),at={x:eye.x,y:eye.z,z:eye.y},late=t/flight.seconds;
      if(before&&options.blocked(before,at,.4))cost+=3;
      before=at;
      for(const [sx,sy,sz] of subjects)if(options.hidden(at,{x:sx,y:sy,z:sz}))cost+=late**3;
    }
    if(!best||cost<best.cost)best={cost,flight,line};
  }
  return Object.assign(best.flight,{line:best.line,cost:best.cost});
}

export function createOpening({height,time:since=0,path:known,...options}){
  // Above the pines while it flies, near the yard's own height as it lands.
  const clearance=share=>lerp(9,1.2,clamp((share-.25)/.5,0,1));
  const path=known??scout(options,line=>createCameraPath({keys:openingKeys({...options,...line}),height,clearance}));
  const shown=path.sample(0),goal=path.sample(path.seconds),left=path.sample(0);
  let time=since,skipped=null;
  return {
    path,
    get done(){return skipped===null?time>=path.seconds:skipped>=.7;},
    get time(){return time;},
    // The move does not cut when it is waved on: it runs home in .7 s.
    skip(){
      if(skipped!==null||time>=path.seconds)return;
      skipped=0;left.eye.copy(shown.eye);left.target.copy(shown.target);left.fov=shown.fov;
    },
    step(dt){
      if(skipped===null){time+=dt;return path.sample(time,shown);}
      skipped+=dt;
      const t=THREE.MathUtils.smootherstep(skipped,0,.7);
      shown.eye.lerpVectors(left.eye,goal.eye,t);shown.target.lerpVectors(left.target,goal.target,t);
      shown.fov=lerp(left.fov,goal.fov,t);
      return shown;
    },
  };
}
