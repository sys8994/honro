import {frictionAt,HPX_GRAVITY,HPX_REVISION,HPX_MOTOR_RESPONSE,HPX_MOTOR_ACCELERATION,HPX_MOTOR_TRACTION} from './hpx-parameters.mjs';

const epsilon=1e-7,skin=.001;
export const HPX_TOI_EPSILON=2e-6;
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
  delete body.driveFactor;
  if(body.ground&&Math.abs(dot(body.velocity,body.ground.normal))>epsilon)body.ground=null;
  if(!body.dead)body.recoil=.16;
  body.quiet=0;
  body.passive=false;
  body.window=[];
  if(cause)body.cause=cause;
}

export function canJumpBody(body,profile) {
  return !!body?.ground&&profile.height>0&&!profile.flight&&!!profile.invMass;
}

export function jumpBody(body,profile) {
  if(!canJumpBody(body,profile))return false;
  body.velocity={...body.velocity,z:Math.sqrt(2*HPX_GRAVITY*profile.height)};
  delete body.driveFactor;
  body.ground=null;
  body.quiet=0;
  body.passive=false;
  body.window=[];
  return true;
}

// Contacts keep specific loss (J/kg) for motion, audio and old saves.
// Convert only after the solver has summed the losses of a contact event.
export function impactDamage(mass,specificLoss,scale=1) {
  if(!(specificLoss>4*HPX_GRAVITY)||!Number.isFinite(mass))return 0;
  const excess=mass*(specificLoss-4*HPX_GRAVITY);
  return Math.round(.015*excess/Math.sqrt(1+excess/12000)*scale);
}

export function contactImpulse(a,b,n,inverseA,inverseB=0) {
  const speed=dot(add(a,b,-1),n);
  if(speed>=-epsilon||inverseA+inverseB<=0)return null;
  const impulse=-speed/(inverseA+inverseB);
  // e=0. COM normal loss = ½ μ u². The shares are proportional to
  // inverse mass. A stationary surface absorbs no share.
  const lost=-.5*impulse*speed,shareA=lost*inverseA/(inverseA+inverseB);
  return {speed:-speed,impulse,lost,
    a:add(a,n,impulse*inverseA),b:add(b,n,-impulse*inverseB),
    energyA:shareA*inverseA,energyB:(lost-shareA)*inverseB};
}

const surfaceKey=contact=>contact.surfaceId??contact.id??contact.kind;
const alignedNormals=(a,b)=>dot(a.normal,b.normal)>.985;

// The swept feature must support the sole at the actual contact position.
// An upward rounded probe normal can also come from a wall or deck edge.
export function impactSupport(world,position,hit) {
  if(hit.normal.z<=.1||hit.overlap>epsilon||
    !(hit.landable||hit.supporting||hit.kind==='cliff')||
    hit.faceNormal&&dot(hit.faceNormal,hit.normal)<=.985)return null;
  const {x,y,z}=position;
  const floor=world.support(x,y,z+skin*4);
  if(!floor||surfaceKey(floor)!==surfaceKey(hit)||Math.abs(floor.z-z)>skin*4||!alignedNormals(floor,hit))return null;
  const contact={...floor,kind:hit.kind??floor.kind,material:hit.material??floor.material};
  return world.contactMaterial?.(contact)??contact;
}

export function supportContactImpulse(velocity,hit,profile,support) {
  const response=contactImpulse(velocity,zero(),hit.normal,profile.invMass);
  if(!response||!support)return response;
  const [muS,muK]=frictionAt(support,profile.grip);
  const tangentSpeed=length(response.a);
  const stop=tangentSpeed/profile.invMass;
  const amount=stop<=muS*response.impulse?stop:Math.min(stop,muK*response.impulse);
  const remainder=stop>0?1-amount/stop:0;
  const outgoing=mul(response.a,remainder);
  return {...response,a:outgoing,material:support.material??support.kind,
    tangentImpulse:stop>0?mul(response.a,-amount/tangentSpeed):zero(),
    tangentEnergyLoss:.5*tangentSpeed**2*(1-remainder**2)};
}

// Upright foot drive loses leverage as the support turns away from the
// load axis. Surfaces with little passive grip also get less active thrust.
const footAcceleration=(profile,nz,muS)=>Math.min(profile.accel*HPX_MOTOR_ACCELERATION,
  HPX_GRAVITY*nz**4*muS*(1+(HPX_MOTOR_TRACTION-1)*Math.min(1,2*muS)));
const footControl=(body,intent,groundDrive)=>groundDrive&&!body.dead&&!body.recoil&&
  (!body.cause||!!intent)&&!body.rushGrip;
export function groundMotorMargin(ground,profile,travel=false) {
  const n=ground.normal;
  const [muS]=frictionAt(ground,profile.grip);
  const available=footAcceleration(profile,n.z,muS);
  // A route calls for starting and turning on its support. Reserve an
  // ordinary walking acceleration, bounded by the actual traction there.
  const reserve=travel?Math.min(profile.accel,available*.5):0;
  return available-HPX_GRAVITY*Math.hypot(n.x,n.y)-reserve;
}

function supportedMotion(body,profile,dt,intent,groundDrive,loadVector) {
  const {normal:n}=body.ground;
  const weight=Math.max(0,-dot(loadVector,n));
  const [muS,muK]=frictionAt(body.ground,profile.grip);
  const start=tangent(body.velocity,n),slope=tangent(loadVector,n);
  const free=add(start,slope,dt);
  const load=length(slope),staticGrip=weight*muS;
  const held=load<=staticGrip+epsilon;
  const recovery=loadVector===gravity&&body.cause&&!body.dead&&body.recoil<=0&&body.rushGrip?.phase!=='recovery';
  if(groundDrive||held&&(intent||recovery)){
    const desired=intent?tangent(intent,n):zero();
    const response=groundDrive?1-Math.exp(-dt/HPX_MOTOR_RESPONSE):1;
    const budget=groundDrive?footAcceleration(profile,n.z,muS):Math.min(profile.accel,staticGrip);
    // Compensate support gravity and approach the target with one shared
    // impulse. Saturation leaves the uncompensated motion in the result.
    const correction=add(mul(add(desired,start,-1),response),slope,-dt);
    return {start,end:add(free,limit(correction,budget*dt))};
  }
  if(length(start)<=epsilon&&held)return {start,end:zero()};
  const slip=length(start)>epsilon?start:free;
  const braking=weight*muK;
  const accel=add(slope,slip,-braking/(length(slip)||1));
  const end=add(start,accel,dt);
  if(dot(start,end)<=0&&held){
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

// The same real support query also bounds gait ownership during a short
// separation. An allowance for one step of free fall does not create a contact.
export function nearbySupport(body,world,dt=0) {
  const p=body.position,g=world.support(p.x,p.y,p.z+skin*4);
  return g&&Math.abs(p.z-g.z)<=skin*4+.5*HPX_GRAVITY*dt*dt?g:null;
}

function supportNow(body,world,hover) {
  if(hover)return null;
  const p=body.position,g=nearbySupport(body,world);
  if(!g)return null;
  const vn=dot(body.velocity,g.normal);
  const continuous=body.ground?.surfaceId===g.surfaceId&&body.ground&&dot(body.ground.normal,g.normal)>.985;
  // A query near the floor establishes support only with zero normal motion,
  // or while carrying a continuous, low-speed constraint across adjacent faces.
  if(continuous&&vn>=-.25&&vn<=.04||Math.abs(p.z-g.z)<=epsilon&&Math.abs(vn)<=epsilon)return g;
  return null;
}

const displacement=(plan,t)=>add(mul(plan.velocity,t),plan.accel,.5*t*t);
export const bodyPlanOffset=(plan,t)=>plan?displacement(plan,Math.min(t,plan.time)):zero();

export function planBody(body,profile,world,dt,{intent,target,external,airDrag,forced=false,groundDrive=!!intent&&!forced}={}) {
  const foot=body.position;
  body.ground=supportNow(body,world,target);
  const motor=body.recoil>0&&!forced?null:intent;
  const active=footControl(body,intent,groundDrive);
  const load=external?add(gravity,external):gravity;
  if(external&&body.ground&&dot(load,body.ground.normal)>epsilon)body.ground=null;
  let motion;
  if(body.ground)motion=supportedMotion(body,profile,dt,motor,active,load);
  else{
    const a=acceleration(body,profile,target,motor,forced);
    // Exact drag-only decay, sampled anew after contact. Never carry the
    // incoming braking force across a wall or onto a new support.
    const v=body.velocity;
    const drift=airDrag?mul(v,1/(1+airDrag*length(v)*dt)):v;
    motion={start:v,end:add(drift,external?add(a,external):a,dt)};
  }
  const time=motion.stop??dt;
  const plan={foot,velocity:motion.start,accel:mul(add(motion.end,motion.start,-1),time>epsilon?1/time:0),time};
  plan.delta=displacement(plan,time);
  if(length(plan.delta)<epsilon)return plan;
  // A parabola can leave a chord's finite triangle before reaching its plane.
  // Bound the chord error below one quarter of the separation skin, and ask
  // the real finite-feature sweep again on each local part of the trajectory.
  const segments=Math.max(1,Math.ceil(Math.sqrt(length(plan.accel)*time*time/(2*skin))));
  let previous=foot;
  for(let i=1;i<=segments;i++){
    const endTime=time*i/segments,next=add(foot,displacement(plan,endTime));
    const hit=world.sweep(previous,next,body.ground);
    if(hit){
      const startTime=time*(i-1)/segments;
      const toi=startTime+(endTime-startTime)*Math.max(0,Math.min(1,hit.t));
      return {...plan,hit,toi};
    }
    previous=next;
  }
  return plan;
}

export function advanceBodyPlan(body,plan,dt) {
  const t=Math.min(dt,plan.time);
  body.position=add(plan.foot,displacement(plan,t));
  body.velocity=add(plan.velocity,plan.accel,t);
}

export function staticBodyContact(body,profile,world,hit,{separate=true,events=[],at=0,position=body.position}={}) {
  const standing=body.ground;
  const continuous=standing&&alignedNormals(standing,hit);
  const sustained=continuous&&surfaceKey(standing)===surfaceKey(hit);
  // Only the first sweep at a TOI can spend an impact budget. Solver
  // projections and zero-time retries still enforce the normal constraints.
  if(events.length&&at-events[0].at>HPX_TOI_EPSILON)events.length=0;
  const fresh=separate&&!sustained&&!events.some(e=>surfaceKey(e.hit)===surfaceKey(hit)&&alignedNormals(e.hit,hit));
  const floor=fresh&&!continuous&&dot(body.velocity,hit.normal)<-epsilon?impactSupport(world,position,hit):null;
  const response=supportContactImpulse(body.velocity,hit,profile,floor);
  if(response&&fresh)events.push({at,hit});
  if(separate){
    let offset=mul(hit.normal,skin+Math.min(.05,hit.overlap??0));
    // Separating from an overhead edge cannot push a supported sole through
    // its floor. Retain the other active contact's admissible half-space.
    if(standing&&dot(offset,standing.normal)<0)offset=tangent(offset,standing.normal);
    const to=add(body.position,offset),obstruction=world.sweep(body.position,to,standing);
    if(obstruction&&dot(offset,obstruction.normal)<-epsilon)
      offset=mul(offset,Math.max(0,Math.min(1,obstruction.t)-epsilon/(length(offset)||1)));
    body.position=add(body.position,offset);
  }
  if(response)body.velocity=response.a;
  if(standing&&dot(body.velocity,standing.normal)<-epsilon){
    const p=body.position,floor=world.support(p.x,p.y,p.z+skin*4);
    if(floor&&floor.surfaceId===standing.surfaceId&&Math.abs(floor.z-p.z)<=skin*4){
      const support=contactImpulse(body.velocity,zero(),floor.normal,profile.invMass);
      if(support){
        body.velocity=support.a;
        if(p.z<floor.z)body.position=add(p,floor.normal,skin+(floor.z-p.z)*floor.normal.z);
      }
      body.ground=floor;
    }
  }
  if(hit.normal.z>.1){
    const p=body.position,floor=world.support(p.x,p.y,p.z+skin*4);
    if(floor&&floor.surfaceId===hit.surfaceId&&Math.abs(floor.z-p.z)<skin*4)body.ground=floor;
  }
  return fresh?response:null;
}

export function finishBodyStep(body,profile,world,dt,initial,previousVelocity,{intent,target,path,forced=false,groundDrive=!!intent&&!forced}={}) {
  body.ground=supportNow(body,world,target);
  body.recoil=Math.max(0,body.recoil-dt);
  const normal=body.ground?.normal;
  const active=footControl(body,intent,groundDrive);
  const held=normal&&(active?groundMotorMargin(body.ground,profile)>=-epsilon:
    Math.hypot(normal.x,normal.y)<=normal.z*frictionAt(body.ground,profile.grip)[0]+epsilon);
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
  const events=[];
  for(let i=0;i<6&&remaining>epsilon;i++){
    const plan=planBody(body,profile,world,remaining,options);
    advanceBodyPlan(body,plan,plan.toi??remaining);
    if(!plan.hit)break;
    remaining-=plan.toi;
    const response=staticBodyContact(body,profile,world,plan.hit,{events,at:dt-remaining});
    if(response)options.onContact?.(response.energyA,plan.hit,response.speed,response);
  }
  finishBodyStep(body,profile,world,dt,initial,previousVelocity,options);
}
