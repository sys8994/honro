import {frictionAt,HPX_GRAVITY,HPX_REVISION} from './hpx-parameters.mjs';

const epsilon=1e-7,skin=.001;
const zero=()=>({x:0,y:0,z:0});
const gravity={x:0,y:0,z:-HPX_GRAVITY};
const add=(a,b,k=1)=>({x:a.x+b.x*k,y:a.y+b.y*k,z:a.z+b.z*k});
const mul=(a,k)=>({x:a.x*k,y:a.y*k,z:a.z*k});
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const length=a=>Math.hypot(a.x,a.y,a.z);
const limit=(a,max)=>length(a)>max?mul(a,max/length(a)):a;
const tangent=(v,n)=>add(v,n,-dot(v,n));

export function makeBody(position,velocity=zero()) {
  const valid=v=>Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z);
  if(!valid(position)||!valid(velocity))throw Error('Invalid HPX body state');
  return {version:HPX_REVISION,position,velocity,ground:null,recoil:0,quiet:0};
}

export function applyBodyImpulse(body,profile,impulse,cause) {
  const magnitude=length(impulse);
  if(!Number.isFinite(magnitude)||!Number.isFinite(profile.invMass)||profile.invMass<0)throw Error('Invalid HPX impulse');
  if(!profile.invMass||magnitude<=epsilon)return;
  body.velocity=add(body.velocity,impulse,profile.invMass);
  if(body.ground&&Math.abs(dot(body.velocity,body.ground.normal))>epsilon)body.ground=null;
  body.recoil=.16;
  body.quiet=0;
  body.passive=false;
  body.drift=0;
  body.window=[];
  if(cause)body.cause=cause;
}

export function jumpBody(body,profile) {
  if(!body.ground||profile.height<=0||profile.flight||!profile.invMass)return false;
  body.velocity={...body.velocity,z:Math.sqrt(2*HPX_GRAVITY*profile.height)};
  body.ground=null;
  body.quiet=0;
  body.passive=false;
  body.drift=0;
  body.window=[];
  return true;
}

export function impactDamage(maxHp,normalEnergy,scale=1) {
  return Math.round(maxHp*Math.max(0,Math.min(1,(normalEnergy-39.24)/156.96))*scale);
}

export function contactImpulse(a,b,n,inverseA,inverseB=0) {
  const speed=dot(add(a,b,-1),n);
  if(speed>=-epsilon||inverseA+inverseB<=0)return null;
  const impulse=-speed/(inverseA+inverseB);
  return {speed:-speed,impulse,
    a:add(a,n,impulse*inverseA),b:add(b,n,-impulse*inverseB),
    energyA:.5*(impulse*inverseA)**2,energyB:.5*(impulse*inverseB)**2};
}

function supportedMotion(body,profile,dt,intent) {
  const {normal:n}=body.ground;
  const weight=Math.max(0,-dot(gravity,n));
  const [muS,muK]=frictionAt(body.ground,profile.grip);
  const start=tangent(body.velocity,n),slope=tangent(gravity,n);
  const free=add(start,slope,dt);
  const desired=intent?tangent(intent,n):zero();
  if(intent&&length(intent)>epsilon||body.cause&&!body.dead&&body.recoil<=0){
    const drive=limit(add(desired,free,-1),profile.accel*dt);
    if(length(slope)<=weight*muS+epsilon&&length(drive)<=weight*muS*dt)
      return {start,end:add(free,drive)};
    if(length(slope)<=weight*muS+epsilon&&length(drive)>weight*muS*dt)
      return {start,end:add(free,limit(drive,weight*muS*dt))};
  }
  if(length(start)<=epsilon&&length(slope)<=weight*muS+epsilon)return {start,end:zero()};
  const slip=length(start)>epsilon?start:free;
  const braking=weight*muK;
  const accel=add(slope,slip,-braking/(length(slip)||1));
  const end=add(start,accel,dt);
  if(dot(start,end)<=0&&length(slope)<=weight*muS+epsilon){
    const stop=Math.min(dt,length(start)/(-dot(accel,start)/(length(start)||1)||Infinity));
    return {start,end:zero(),stop};
  }
  return {start,end};
}

function acceleration(body,profile,target,intent,forced) {
  if(target&&profile.flight){
    const {omega,accel}=profile.flight;
    const balance=add(mul(gravity,-1),add(mul(add(target,body.position,-1),omega**2),body.velocity,-2*omega));
    return add(gravity,limit(balance,accel));
  }
  if(!intent)return gravity;
  const steer={x:intent.x-body.velocity.x,y:intent.y-body.velocity.y,z:forced?intent.z-body.velocity.z:0};
  return add(gravity,limit(mul(steer,4),profile.accel*(forced?1:.35)));
}

function supportNow(body,world,hover) {
  if(hover)return null;
  const p=body.position,g=world.support(p.x,p.y,p.z+skin*4);
  if(!g||Math.abs(p.z-g.z)>skin*4)return null;
  const vn=dot(body.velocity,g.normal);
  const continuous=body.ground?.surfaceId===g.surfaceId&&body.ground&&dot(body.ground.normal,g.normal)>.985;
  // A query near the floor establishes support only with zero normal motion,
  // or while carrying a continuous, low-speed constraint across adjacent faces.
  if(continuous&&vn>=-.25&&vn<=.04||Math.abs(p.z-g.z)<=epsilon&&Math.abs(vn)<=epsilon)return g;
  return null;
}

const displacement=(plan,t)=>add(mul(plan.velocity,t),plan.accel,.5*t*t);
export const bodyPlanOffset=(plan,t)=>plan?displacement(plan,Math.min(t,plan.time)):zero();

export function planBody(body,profile,world,dt,{intent,target,forced=false}={}) {
  const foot=body.position;
  body.ground=supportNow(body,world,target);
  const motor=body.recoil>0&&!forced?null:intent;
  const motion=body.ground?supportedMotion(body,profile,dt,motor):{
    start:body.velocity,end:add(body.velocity,acceleration(body,profile,target,motor,forced),dt),
  };
  const time=motion.stop??dt;
  const plan={foot,velocity:motion.start,accel:mul(add(motion.end,motion.start,-1),time>epsilon?1/time:0),time};
  plan.delta=displacement(plan,time);
  if(length(plan.delta)<epsilon)return plan;
  const hit=world.sweep(foot,add(foot,plan.delta),body.ground);
  if(!hit)return plan;
  const fraction=Math.max(0,Math.min(1,hit.t));
  const projected=dot(plan.delta,hit.normal);
  let toi=time*fraction;
  if(fraction>0&&fraction<1&&Math.abs(dot(plan.accel,hit.normal))>epsilon&&projected< -epsilon){
    // Convert the swept chord fraction to time on the accelerated trajectory.
    const plane=projected*fraction;
    let lo=0,hi=time;
    for(let i=0;i<20;i++){
      const mid=(lo+hi)/2;
      if(dot(displacement(plan,mid),hit.normal)>plane)lo=mid;
      else hi=mid;
    }
    toi=(lo+hi)/2;
  }
  return {...plan,hit,toi};
}

export function advanceBodyPlan(body,plan,dt) {
  const t=Math.min(dt,plan.time);
  body.position=add(plan.foot,displacement(plan,t));
  body.velocity=add(plan.velocity,plan.accel,t);
}

export function staticBodyContact(body,profile,world,hit,separate=true) {
  const response=contactImpulse(body.velocity,zero(),hit.normal,profile.invMass);
  const sustained=body.ground&&body.ground.surfaceId===hit.surfaceId&&dot(body.ground.normal,hit.normal)>.985;
  if(separate)body.position=add(body.position,hit.normal,skin);
  if(response)body.velocity=response.a;
  if(hit.normal.z>.1){
    const p=body.position,floor=world.support(p.x,p.y,p.z+skin*4);
    if(floor&&floor.surfaceId===hit.surfaceId&&Math.abs(floor.z-p.z)<skin*4)body.ground=floor;
  }
  return response&&!sustained?response:null;
}

export function finishBodyStep(body,profile,world,dt,initial,previousVelocity,{intent,target,path}={}) {
  body.ground=supportNow(body,world,target);
  body.recoil=Math.max(0,body.recoil-dt);
  const normal=body.ground?.normal;
  const held=normal&&length(tangent(gravity,normal))<=-dot(gravity,normal)*frictionAt(body.ground,profile.grip)[0];
  const steady=held||target&&length(add(target,body.position,-1))<=.04;
  const rate=length(body.velocity),accel=length(add(body.velocity,previousVelocity,-1))/dt;
  const window=body.window??=[];
  window.push([dt,path??length(add(body.position,initial,-1)),rate,accel]);
  let time=0,travel=0,maxRate=0,maxAccel=0,index=window.length-1;
  for(;index>=0&&time<.25-epsilon;index--){
    const sample=window[index],duration=Math.min(.25-time,sample[0]);
    time+=duration;
    travel+=sample[1]*duration/sample[0];
    maxRate=Math.max(maxRate,sample[2]);
    maxAccel=Math.max(maxAccel,sample[3]);
  }
  if(index>=0)window.splice(0,index+1);
  body.recent={time,travel,rate:maxRate,accel:maxAccel};
  const slow=rate<=.08&&travel<=.02+epsilon;
  body.quiet=steady&&slow&&!intent?body.quiet+dt:0;
  const drift=(normal||steady)&&!intent&&time>=.25-epsilon&&maxRate<=.12&&travel<=.03&&maxAccel<=.15;
  body.drift=drift?(body.drift??0)+dt:0;
  if(body.quiet>=.25){
    if(held&&rate<=epsilon)body.velocity=zero();
    if(body.recoil===0)delete body.cause;
  }
}

/** Standalone advance uses the same contact operations as the world scheduler. */
export function stepBody(body,profile,world,dt,options={}) {
  if(!profile.invMass)return;
  const initial=body.position,previousVelocity=body.velocity;
  let remaining=dt;
  for(let i=0;i<6&&remaining>epsilon;i++){
    const plan=planBody(body,profile,world,remaining,options);
    advanceBodyPlan(body,plan,plan.toi??remaining);
    if(!plan.hit)break;
    const response=staticBodyContact(body,profile,world,plan.hit);
    if(response)options.onContact?.(response.energyA,plan.hit,response.speed);
    remaining-=plan.toi;
  }
  finishBodyStep(body,profile,world,dt,initial,previousVelocity,options);
}
