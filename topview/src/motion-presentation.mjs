// Read-only view of the latest completed HPX interval. Forecast and physics
// never consume this view. Each engine starts tracking once a renderer asks.
const history=new WeakMap();
const mix=(a,b,t)=>a+(b-a)*t;
const arc=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

export function captureMotionTick(engine){
  const frame=history.get(engine);
  if(!frame)return;
  for(const actor of engine.b.units){
    const body=actor.hpx;
    if(!body?.position)continue;
    let row=frame.get(actor);
    if(!row){row={};frame.set(actor,row);}
    const {x,y,z}=body.position;
    const heading=actor.tvHeading;
    row.x=x;row.y=y;row.z=z;
    row.facing=heading?Math.atan2(heading.x,heading.y):undefined;
    row.landed=body.motion?.land?.sequence;
    row.takeoff=body.motion?.takeoff?.sequence;
    row.tick=engine.b.hpxClock?.tick??0;
    row.time=engine.b.hpxClock?.time??0;
    row.gait=body.motion?.gait??0;
    row.placement=body.motion?.placement?.sequence;
    row.dead=!!actor.dead;
  }
}

export function motionPresentation(engine){
  let frame=history.get(engine);
  if(!frame){frame=new WeakMap();history.set(engine,frame);}
  return frame;
}

export function sampleMotionInterval(previous,current,hpx,actor,alpha,out){
  out.position=current;
  out.gait=hpx?.gait;
  out.time=hpx?.time;
  out.facing=undefined;
  if(!previous||!current||!hpx||alpha>=1||previous.tick!==hpx.tick-1||
    previous.dead||actor.dead||previous.placement!==hpx.placement?.sequence||
    previous.landed!==hpx.land?.sequence||previous.takeoff!==hpx.takeoff?.sequence)return out;
  const f=Math.max(0,alpha),p=out.interpolated;
  p.x=mix(previous.x,current.x,f);
  p.y=mix(previous.y,current.y,f);
  p.z=mix(previous.z,current.z,f);
  out.position=p;
  out.gait=mix(previous.gait,hpx.gait,f);
  out.time=mix(previous.time,hpx.time,f);
  const heading=hpx.heading;
  if(heading&&previous.facing!==undefined){
    const direction=Math.atan2(heading.x,heading.y);
    out.facing=previous.facing+arc(previous.facing,direction)*f;
  }
  return out;
}
