// "투사체 동행": fly with the one shot, slow for the blow, stay for what it
// does, and only then go home. Nothing here moves a body or changes a hit. The
// pace only says how much simulated time one shown second carries.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export const ease=(n,a,b)=>{const t=clamp((n-a)/(b-a),0,1);return t*t*(3-2*t);};
export const cinema={home:1.05,slow:.36,slowLimit:.85,brink:.42,open:.8,hush:.28};

// How the lens rides behind: close at the string, drawn out as the arc opens,
// and higher on the way down so that the place it will strike comes into view.
export function flightFrame({clock,speed,vx,vy,vz}){
  const climb=Math.atan2(vz,Math.hypot(vx,vy)),open=ease(clock,.08,.95),fall=ease(-climb,.05,.75),fast=ease(speed,10,38);
  return {back:2.35+1.15*open+.75*fast,side:.42+.42*open-.30*fall,rise:.62+.34*open+1.15*fall,
    fov:46+5*open+6*fast,ahead:2.2+1.6*fast+1.7*fall,climb};
}
// Seconds until the shot meets something, or null when nothing is near.
export function brink(point,{sweep,bodies,within=cinema.brink}){
  const v=Math.hypot(point.vx,point.vy,point.vz);
  if(v<4)return null;
  const end={x:point.x+point.vx*within,y:point.y+point.vy*within,z:point.z+point.vz*within};
  const hit=sweep(point,end);
  let at=hit?hit.t*within:null;
  for(const b of bodies){
    const x=b.x-point.x,y=b.y-point.y,z=b.z-point.z;
    const t=(x*point.vx+y*point.vy+z*point.vz)/(v*v);
    if(t<=0||t>within||at!==null&&t>at)continue;
    if(Math.hypot(x-point.vx*t,y-point.vy*t,z-point.vz*t)<b.reach)at=t;
  }
  return at;
}
// Seconds until a timed flight ends by itself, in the open air as well.
export const expiry=p=>p.planar?.mode===p.mode?p.planar.seconds-(p.flightAge??0):Infinity;
export function shotPace(shot,dt){
  if(!shot||shot.option!=='chase'||shot.followActor||shot.plain)return 1;
  shot.slowed??=0;shot.hushed??=0;
  let want=1;
  if(shot.skip)want=2.2;
  else if(shot.phase==='after'&&shot.slow)want=shot.stay<.12?cinema.slow:cinema.slow+(1-cinema.slow)*ease(shot.stay,.12,.5);
  else if(shot.near&&shot.clock>.30&&shot.slowed<cinema.slowLimit){want=cinema.slow+.06;shot.slowed+=dt;}
  else if(shot.arriving&&shot.hushed<cinema.hush){want=.22;shot.hushed+=dt;}
  const rate=want<(shot.pace??1)?shot.arriving?60:14:5;
  shot.pace=(shot.pace??1)+(want-(shot.pace??1))*(1-Math.exp(-dt*rate));
  return Math.abs(shot.pace-want)<.004?shot.pace=want:shot.pace;
}
// Critically damped, so the eye keeps the speed it arrived with and never stops dead.
export function settle(state,target,dt,rate){
  const e=Math.exp(-rate*dt);
  for(const k of ['x','y','z']){
    const off=state.at[k]-target[k],push=(state.v[k]+rate*off)*dt;
    state.v[k]=(state.v[k]-rate*push)*e;
    state.at[k]=target[k]+(off+push)*e;
  }
  return state.at;
}
