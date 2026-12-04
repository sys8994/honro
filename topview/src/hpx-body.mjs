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
  body.recoil=.16;
  body.quiet=0;
  body.passive=false;
  body.drift=0;
  if(cause)body.cause=cause;
}

export function jumpBody(body,profile) {
  if(!body.ground||profile.height<=0||profile.flight||!profile.invMass)return false;
  body.velocity={...body.velocity,z:Math.sqrt(2*HPX_GRAVITY*profile.height)};
  body.ground=null;
  body.quiet=0;
  body.passive=false;
  body.drift=0;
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
  if(intent&&length(intent)>epsilon){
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
    return {start,end:zero(),delta:mul(start,stop/2)};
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

/** Advance a single body's contact against the existing static world sweeps.
 * `support` and `sweep` use the baked XYZ surface and its physical normals. */
export function stepBody(body,profile,world,dt,{intent,target,forced=false,onContact}={}) {
  if(!profile.invMass)return;
  const initial=body.position,previousVelocity=body.velocity;
  let remaining=dt;
  for(let i=0;i<5&&remaining>epsilon;i++){
    const foot=body.position;
    const ground=!target&&world.support(foot.x,foot.y,foot.z+skin*4);
    body.ground=ground&&Math.abs(foot.z-ground.z)<=skin*4&&dot(body.velocity,ground.normal)<=epsilon?ground:null;
    const motor=body.recoil>0&&!forced?null:intent;
    const motion=body.ground?supportedMotion(body,profile,remaining,motor):{
      start:body.velocity,end:add(body.velocity,acceleration(body,profile,target,motor,forced),remaining),
    };
    const delta=motion.delta??mul(add(motion.start,motion.end),remaining*.5);
    const destination=add(foot,delta);
    if(length(delta)<epsilon){body.velocity=motion.end;break;}
    const hit=world.sweep(foot,destination,body.ground);
    if(!hit){
      body.position=destination;
      body.velocity=motion.end;
      break;
    }
    const t=Math.max(0,Math.min(1,hit.t));
    body.position=add(add(foot,delta,t),hit.normal,skin);
    const at=add(motion.start,add(motion.end,motion.start,-1),t);
    const response=contactImpulse(at,zero(),hit.normal,profile.invMass);
    body.velocity=response?.a??at;
    if(response&&(!body.ground||hit.surfaceId!==body.ground.surfaceId||hit.normal.z<.1))
      onContact?.(response.energyA,hit,response.speed);
    remaining*=1-Math.max(t,.001);
  }
  const floor=!target&&world.support(body.position.x,body.position.y,body.position.z+skin*4);
  body.ground=floor&&Math.abs(floor.z-body.position.z)<skin*4&&dot(body.velocity,floor.normal)<=epsilon?floor:null;
  body.recoil=Math.max(0,body.recoil-dt);
  const normal=body.ground?.normal;
  const held=normal&&length(tangent(gravity,normal))<=-dot(gravity,normal)*frictionAt(body.ground,profile.grip)[0];
  const steady=held||target&&length(add(target,body.position,-1))<=.04;
  const slow=length(body.velocity)<=.08&&length(add(body.position,initial,-1))<=.08*dt;
  body.quiet=steady&&slow&&!intent?body.quiet+dt:0;
  const drift=normal&&!intent&&!held&&length(body.velocity)<=.12&&
    length(add(body.position,initial,-1))<=.12*dt&&length(add(body.velocity,previousVelocity,-1))<=.15*dt;
  body.drift=drift?(body.drift??0)+dt:0;
  if(body.quiet>=.25){
    if(held)body.velocity=zero();
    if(body.recoil===0)delete body.cause;
  }
}
