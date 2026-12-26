// Read-only view of the latest completed HPX interval. Forecast and physics
// never consume this view. Each engine starts tracking once a renderer asks.
const history=new WeakMap();
const mix=(a,b,t)=>a+(b-a)*t;
const arc=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

export function captureMotionTick(engine,tick,time){
  const frame=history.get(engine);
  if(!frame)return;
  for(const actor of engine.b.units){
    const body=actor.hpx;
    if(!body?.position||!body.velocity)continue;
    let row=frame.get(actor);
    if(!row){row={};frame.set(actor,row);}
    const {x,y,z}=body.position;
    const heading=actor.tvHeading;
    row.x=x;row.y=y;row.z=z;
    row.facing=heading?Math.atan2(heading.x,heading.y):undefined;
    row.tick=tick;
    row.time=time;
    row.gait=body.motion?.gait??0;
    row.placement=body.motion?.placement?.sequence;
    row.ground=body.ground?.surfaceId;
    row.vx=body.velocity.x;
    row.vy=body.velocity.y;
    row.vz=body.velocity.z;
  }
}

// The interval on screen belongs to the body, whoever is in it.
export function passMotion(engine,from,to){
  const frame=history.get(engine),row=frame?.get(from);
  if(!frame)return;
  frame.delete(from);
  if(row)frame.set(to,row);else frame.delete(to);
}

export function motionPresentation(engine){
  let frame=history.get(engine);
  if(!frame){frame=new WeakMap();history.set(engine,frame);}
  return frame;
}

export function sampleMotionInterval(previous,current,hpx,alpha,out){
  out.position=current;
  out.gait=hpx?.gait;
  out.time=hpx?.time;
  out.facing=undefined;
  out.velocity=hpx?.velocity;
  // Explicit placements start a new segment. Takeoff, landing and damage
  // select a new pose through their receipt, while the clock keeps advancing
  // through the interval and the pose cannot advance before that receipt.
  if(!previous||!current||!hpx||alpha>=1||previous.tick!==hpx.tick-1)return out;
  // A body carried by a rush projectile is repositioned every physics
  // step. Its continuous transport remains visible between the steps.
  if(previous.placement!==hpx.placement?.sequence&&(!hpx.carried||hpx.placement?.teleport))return out;
  const f=Math.max(0,alpha),p=out.interpolated;
  p.x=mix(previous.x,current.x,f);
  p.y=mix(previous.y,current.y,f);
  p.z=mix(previous.z,current.z,f);
  out.position=p;
  out.gait=mix(previous.gait,hpx.gait,f);
  out.time=mix(previous.time,hpx.time,f);
  if(previous.ground===hpx.ground?.surfaceId){
    const v=out.interpolatedVelocity;
    v.x=mix(previous.vx,hpx.velocity.x,f);
    v.y=mix(previous.vy,hpx.velocity.y,f);
    v.z=mix(previous.vz,hpx.velocity.z,f);
    out.velocity=v;
  }
  const heading=hpx.heading;
  if(heading&&previous.facing!==undefined){
    const direction=Math.atan2(heading.x,heading.y);
    out.facing=previous.facing+arc(previous.facing,direction)*f;
  }
  return out;
}
