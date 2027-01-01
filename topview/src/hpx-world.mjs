import {captureMotionTick} from './motion-presentation.mjs';
import {actorPhysicalProfile,fixedMovementObstacle,frictionAt,HPX_GRAVITY,HPX_TUMBLE_DRAG,HPX_STEP,HPX_REVISION,HPX_MOTOR_RESPONSE} from './hpx-parameters.mjs';
import {advanceBodyPlan,applyBodyImpulse,bodyPlanOffset,contactImpulse,finishBodyStep,groundMotorMargin,HPX_TOI_EPSILON as toiEpsilon,impactDamage,impactSupport,canJumpBody,jumpBody,makeBody,nearbySupport,planBody,staticBodyContact,supportContactImpulse} from './hpx-body.mjs';
import {MAX_WALK_SLOPE,playBoundaryExit} from './cte/movement.mjs';
import {createFooting} from './hpx-footing.mjs';
import {createRefuge} from './hpx-refuge.mjs';
import {chooseDeathPose,corpseHeading,deathTurnSeconds,partyIdentity,actorIdentity} from './actor-geometry.mjs';

const walkable=Math.cos(MAX_WALK_SLOPE)-1e-7;
const point=(x,y,z=0)=>({x,y,z});
const speed=({x,y,z})=>Math.hypot(x,y,z);
const shift=(a,b,t=1)=>point(a.x+t*b.x,a.y+t*b.y,a.z+t*b.z);
const delta=(a,b)=>shift(a,b,-1);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const zero=Object.freeze(point(0,0));
const poseContactRevision=2;
// Ericson's finite triangle regions; pose expansion must use the real feature,
// rather than extending a nearby trunk face into an infinite plane.
function closestTriangle(p,{a,ab,ac,vertices:[,b,c]}){
  const ap=delta(p,a),d1=dot(ab,ap),d2=dot(ac,ap);
  if(d1<=0&&d2<=0)return a;
  const bp=delta(p,b),d3=dot(ab,bp),d4=dot(ac,bp);
  if(d3>=0&&d4<=d3)return b;
  const vc=d1*d4-d3*d2;
  if(vc<=0&&d1>=0&&d3<=0)return shift(a,ab,d1/(d1-d3));
  const cp=delta(p,c),d5=dot(ab,cp),d6=dot(ac,cp);
  if(d6>=0&&d5<=d6)return c;
  const vb=d5*d2-d1*d6;
  if(vb<=0&&d2>=0&&d6<=0)return shift(a,ac,d2/(d2-d6));
  const va=d3*d6-d5*d4;
  if(va<=0&&d4-d3>=0&&d5-d6>=0)return shift(b,delta(c,b),(d4-d3)/(d4-d3+d5-d6));
  const inverse=1/(va+vb+vc);
  return shift(shift(a,ab,vb*inverse),ac,vc*inverse);
}
const rushSkills=new Set(['S01','S04','S06','S13','S15']);
// Settle prediction (2026-12-16). A struck body on a gentle slope can enter
// a stick-slip micro creep (sub-centimetre hops that lose and regain the
// floor every ~1.5s): it never meets the 0.25s quiet test, never stays
// stalled long enough for the 6s wedged rest, and held every turn boundary
// until its settle deadline (act1-06 교각귀, ~1 min per enemy round).
// Over a SETTLE_WINDOW of undriven motion, a body whose peak travel rate and net
// displacement are both tiny cannot reach a visibly different rest pose:
// extrapolating its own decay, the remaining travel is below SETTLE_DRIFT.
// Put it to sleep there; a new impulse, pull or order wakes it.
const SETTLE_WINDOW=.6,SETTLE_PEAK=.15,SETTLE_DRIFT=.05;
export const RUSH_IMPACT_ALLOWANCE=20,RUSH_IMPACT_SHARE=.5;
const absent=(u,showCarried=false)=>u.eaterCapturedBy||!showCarried&&u.carriedBy!==undefined||u.honroVisualOnly||u.summonDismissed||
  u.honroMonsterState?.mergedInto||u.honroMonsterState?.attachedTo;

export function createWorldBodies(engine,C,world,flightActive,sweepCapsule) {
  const {collision,scale,toLegacy}=world;
  const intent=new Map();
  const motionEvents=new WeakMap();
  const motorContacts=new WeakMap();
  const rebound=new WeakSet();
  const layered=!!world.cte?.terrainBodyIds?.length;
  const epoch=Symbol('HPX');
  const storedClock=engine.b.hpxClock;
  let lodgedRound,terrainRevision,motionSeconds=storedClock?.time??0,
    tick=storedClock?.tick??0,sequence=storedClock?.sequence??0;
  const scalarKeys=['gait','travel','gaitTravel','slip','acceleration','airAt','fallAt','forceAt','jumpCause','command'];
  const receiptKeys=['jump','land','impact','impulse','takeoff','death','placement','action'];
  const sameCause=(a,b)=>a&&b&&a.owner===b.owner&&a.skill===b.skill&&a.shot===b.shot;
  // Only plain data is persisted. Runtime epoch symbols stay in the receiver
  // cache, so both JSON saves and structured-clone previews remain valid.
  for(const u of engine.b.units??[]){
    const saved=u.hpx?.motion;
    if(!saved){
      if(u.hpx&&u.jumping&&(!u.hpx.cause||u.hpx.cause.skill==='jump'&&u.hpx.cause.owner===u.id)){
        motionEvents.set(u,{airAt:motionSeconds,jumpCause:u.hpx.cause});
      }
      continue;
    }
    const state={};
    for(const key of scalarKeys)if(saved[key]!==undefined)state[key]=saved[key];
    for(const key of receiptKeys)if(saved[key])state[key]=Object.freeze({...saved[key],epoch});
    if(sameCause(state.jumpCause,u.hpx.cause))state.jumpCause=u.hpx.cause;
    motionEvents.set(u,state);
  }
  const saveClock=()=>{
    const saved=engine.b.hpxClock??={version:1};
    saved.time=motionSeconds;saved.tick=tick;saved.sequence=sequence;
  };
  const motion=u=>{
    let state=motionEvents.get(u);
    if(!state){state={};motionEvents.set(u,state);}
    return state;
  };
  function saveMotion(u){
    // Shot previews use the same live receipts in motionEvents, but
    // never save, present, or reload their private simulation.
    if(engine.previewing)return;
    const body=u.hpx,state=motionEvents.get(u);
    if(!body||!state)return;
    const saved=body.motion??={};
    for(const key of scalarKeys){
      if(saved[key]===state[key])continue;
      if(state[key]===undefined)delete saved[key];
      else saved[key]=state[key];
    }
    for(const key of receiptKeys){
      const event=state[key];
      if(!event){if(saved[key])delete saved[key];}
      else if(saved[key]?.sequence!==event.sequence){
        const {epoch,...plain}=event;
        saved[key]=plain;
      }
    }
  }
  const freezePoint=v=>v?Object.freeze(point(v.x,v.y,v.z)):undefined;
  function record(u,kind,data={},at=motionSeconds){
    const event=Object.freeze({actorId:u.id,kind,epoch,tick,sequence:++sequence,at,...data});
    motion(u)[kind]=event;
    saveMotion(u);saveClock();
    return event;
  }
  function contactRecord(row,hit,before,normal,approach,impulse,energy,at,other,response){
    return record(row.u,'impact',{point:freezePoint(hit.point??hit),normal:freezePoint(normal),
      before:freezePoint(before),after:freezePoint(response?.a??row.body.velocity),speed:approach,impulse,energy,
      joules:energy?energy*(row.prop??profile(row.u)).mass:0,
      feature:hit.feature,surfaceId:hit.surfaceId,material:response?.material??hit.material,other,
      ...(response?.tangentImpulse&&{tangentImpulse:freezePoint(response.tangentImpulse),tangentEnergyLoss:response.tangentEnergyLoss}),
      cause:row.body.cause&&Object.freeze({owner:row.body.cause.owner,skill:row.body.cause.skill,shot:row.body.cause.shot})},at);
  }

  // Presentation receipts live on this engine instance, including in previews.
  // Reading them never creates a body or changes a saved battle.
  function motionState(u,result={},{showCarried=false}={}){
    const body=u.hpx;
    if(!body||body.removed||absent(u,showCarried))return null;
    const flying=!!(!u.dead&&!u.groundedByPull&&!body.pull&&body.target&&(flightActive(u)||u.summonFloating));
    const ground=body.ground;
    const airborneProfile=!ground&&!flying?profile(u):null;
    const airborne=!!airborneProfile?.invMass;
    const {jump,land,airAt,fallAt,forceAt,impact,impulse,takeoff,death,placement,action,
      gait=0,stroll=0,travel=0,gaitTravel=0,slip=false,acceleration,command}=motionEvents.get(u)??{};
    const legacyVoluntary=!jump&&u.jumping&&(!body.cause||body.cause.skill==='jump'&&body.cause.owner===u.id);
    const forced=!!(body.pull||body.shift||body.recoil>0||
      body.cause&&!legacyVoluntary&&body.cause!==motionEvents.get(u)?.jumpCause&&!body.locomoting&&!body.passive&&body.quiet<.25);
    result.jumpHeight=land||impulse||impact||slip||body.pull?(airborneProfile??profile(u)).height:undefined;
    result.time=motionSeconds;
    result.tick=tick;
    result.position=freezePoint(body.position);
    result.ground=ground?{kind:ground.kind,surfaceId:ground.surfaceId,material:ground.material,
      z:ground.z,normal:freezePoint(ground.normal)}:null;
    result.airborne=airborne;
    result.flying=flying;
    result.velocity=freezePoint(body.velocity);
    result.acceleration=acceleration?freezePoint(acceleration):zero;
    result.heading=freezePoint({...corpseHeading(u,motionSeconds),z:0});
    result.tangent=ground?freezePoint(shift(body.velocity,ground.normal,-dot(body.velocity,ground.normal))):null;
    result.gait=gait;
    result.stroll=stroll;
    result.travel=travel;
    result.gaitTravel=gaitTravel;
    result.locomoting=!!body.locomoting;
    result.slip=slip;
    result.rush=!!body.rush;
    result.pull=!!body.pull;
    result.recoil=body.recoil;
    result.passive=!!body.passive;
    result.sleep=body.quiet>=.25;
    result.dead=!!u.dead;
    result.carried=u.carriedBy!==undefined;
    result.forced=forced;
    result.jump=jump;
    result.legacyVoluntary=legacyVoluntary;
    result.land=land;
    result.airAt=airAt;
    result.fallAt=fallAt;
    result.forceAt=forceAt;
    result.impact=impact;
    result.impulse=impulse;
    result.takeoff=takeoff;
    result.death=death;
    result.placement=placement;
    result.action=action;
    result.command=command;
    result.rushRecovery=body.rushGrip?.phase==='recovery';
    return result;
  }
  const solid=face=>face.kind!=='water'&&face.id!=='waterfall-window';
  const wetContact=floor=>{
    if(!floor||!world.movement?.waterDepth(floor))return floor;
    const material=floor.material==='rock'?'wetRock':floor.kind==='deck'||floor.material==='wood'?'wetWood':'mud';
    return {...floor,material};
  };
  const support=(x,y,z)=>wetContact(collision.support(x,y,z,face=>solid(face)&&(face.landable||face.kind==='cliff')));
  const bounds=world.movement?.playBounds??collision.bounds;
  // The border is a virtual contact. The lower threshold only handles voids
  // without a floor and has no effect on ordinary fall damage.
  const lowest=Math.min(-24,collision.stats.minZ-24);
  const jumpHeightScale=u=>C.equipmentParam?.(u,'co_jump','jumpHeight',1)??1;
  const jumpTravelScale=u=>C.equipmentParam?.(u,'co_jump','jumpHorizontal',1)??1;
  const profile=(u,identity)=>{
    const base=actorPhysicalProfile(u,{identity,stage:engine.b.honroStage,flying:flightActive(u)||u.summonFloating,
      grip:(1+.025*Math.max(0,(C.passiveRank(u,'SP02')||1)-1))*(u.hpx?.rushGrip&&!u.dead?1.50:1),
      jump:1.2*jumpHeightScale(u)*(1+.025*Math.max(0,(C.passiveRank(u,'SP03')||1)-1))});
    // 경신부는 실제 유효 질량을 줄인다. 다리 힘은 그대로다.
    const light=u.lightness&&u.lightness.until>=engine.b.round?u.lightness.mass:1;
    const merged=u.hpx?.mergedMass??(light!==1&&base.invMass?base.mass:0);
    if(!merged)return base;
    const mass=merged*light;
    return {...base,mass,invMass:1/mass,accel:base.accel*base.mass/mass};
  };
  function routeHazard(u,at) {
    const physical=profile(u);
    const excess=floor=>-groundMotorMargin(wetContact(floor),physical,true);
    const start=support(at.x,at.y,at.z+.005);
    const maximum=Math.max(0,start?excess(start):0)+.001*HPX_GRAVITY;
    return floor=>excess(floor)>maximum;
  }
  const footing=createFooting({support,deep:floor=>isDeep(floor),
    sweep:sweepActor,
    solid:(a,b)=>engine.sweepTerrain(a,b,0,solid)});
  // One answer per loaded map, worked out in the idle time of the first turns.
  function refuge(){
    if(world.reachable===undefined){
      const at=Object.values(world.cte&&world.anchors||{}).filter(a=>Number.isFinite(a?.x)&&Number.isFinite(a?.y))
        .map(a=>({...world.toWorldXY(a.x*world.cell,a.y*world.cell),z:a.z}));
      if(!at.length)for(const u of engine.b.units)if(!u.dead&&!absent(u)&&!flightActive(u))at.push({...(u.hpx?.safe??u.hpx?.position??engine.authoredActorWorld(u))});
      world.reachable=world.cte&&at.length?createRefuge(world,at):null;
    }
    return world.reachable;
  }
  const write=(u,body)=>{
    const loc=toLegacy(body.position,body.ground??true);
    if(loc.surfaceId)u.tvCteSupport=loc;
    else delete u.tvCteSupport;
    u.x=loc.x;
    u.y=loc.y+u.h*.5;
  };
  function deathPose(u,body,impulse){
    const {mass,invMass}=profile(u);
    if(!invMass)return {
      heading:{...u.tvHeading??{x:u.facing===-1?-1:1,y:0}},fall:point(0,0),variant:'stationary',source:'static',
    };
    const hasHorizontalForce=impulse&&Math.hypot(impulse.x,impulse.y)/mass>.10;
    const pose=chooseDeathPose(u,body.velocity,hasHorizontalForce?impulse:null,engine.b.session,engine.b.honroStage);
    return {...pose,at:motionSeconds,onGround:!!body.ground};
  }
  function get(u) {
    if(u.hpx?.version===HPX_REVISION){
      // Rebind a persisted contact once per engine instance. XYZ and the
      // authored surface remain authoritative; a column-local span ordinal
      // is not a save key, and a missing contact must not snap to the roof.
      if(layered&&!rebound.has(u.hpx)){
        const b=u.hpx,p=b.position,old=b.ground;
        if(old){
          const floor=world.movement.surfaceAt(p.x,p.y,p.z+.005,old.surfaceId);
          if(floor&&Math.abs(floor.z-p.z)<=.025){
            const {spanId,ceilingZ,clearance,...contact}=floor;b.ground=wetContact(contact);
          }else b.ground=null;
        }
        rebound.add(b);
      }
      u.hpx.dead=!!u.dead;
      if(u.dead&&!u.hpx.deathPose){
        const hit=motionEvents.get(u)?.impulse;
        u.hpx.deathPose=deathPose(u,u.hpx,hit?.tick===tick?hit.vector:null);
        u.hpx.deathPosePending=true;
      }
      if(u.dead&&(u.hpx.poseContactRevision??0)<poseContactRevision)u.hpx.poseContactPending=true;
      return u.hpx;
    }
    const position=engine.authoredActorWorld(u);
    const velocity=!u.hpx?point((u.vx||0)/scale,(u.vy||0)/scale):point(0,0);
    const body=u.hpx=makeBody(position,velocity);
    if(layered)rebound.add(body);
    body.dead=!!u.dead;
    const floor=support(position.x,position.y,position.z+.005);
    if(floor&&Math.abs(floor.z-position.z)<=.005){body.ground=floor;body.safe={...position};}
    if(u.dead){body.deathPose=deathPose(u,body);body.deathPosePending=true;body.poseContactPending=true;}
    else if(flightActive(u)||u.summonFloating)body.target={...position};
    u.vx=u.vy=0;
    saveMotion(u);
    return body;
  }

  // `afoot`: the story or a convoy walks this body along the ground. The solver
  // spends none of its turn on that road, but its feet have to cover it.
  function place(u,position,teleport=false,afoot=false) {
    const body=get(u),{gait=0,stroll=0}=motionEvents.get(u)??{};
    motionEvents.set(u,{gait,stroll:stroll+(afoot?speed(delta(position,body.position)):0)});
    body.position={...position};delete body.step;
    const floor=support(position.x,position.y,position.z+.005);
    body.ground=floor&&Math.abs(floor.z-position.z)<=.005?floor:null;
    if(body.ground)body.safe={...position};
    if(teleport){body.velocity=point(0,0);body.pull=null;body.cause=null;}
    if(teleport)delete body.driveFactor;
    if(body.target)body.target={...position};
    body.quiet=0;body.passive=false;body.window=[];body.recent=null;
    write(u,body);
    record(u,'placement',{position:freezePoint(body.position),teleport});
  }

  function flyTo(u,goal){
    const body=get(u),from=body.position;
    if(u.dead||!profile(u).invMass)return false;
    if(body.rejectedTarget?.round===engine.b.round&&speed(delta(body.rejectedTarget,goal))<.05)
      return speed(delta(body.target??from,from))>.04||speed(body.velocity)>.08;
    body.requestedTarget={...goal};
    const hit=sweepActor(engine.actorShape(u,from),from,goal);
    const target=hit?shift(from,delta(goal,from),Math.max(0,hit.t-.02/Math.max(.02,speed(delta(goal,from))))):goal;
    if(!body.target||speed(delta(body.target,target))>.01){body.target={...target};body.quiet=0;}
    return speed(delta(target,from))>.04||speed(body.velocity)>.08;
  }

  function sweepActor(shape,from,to,liftSole=false) {
    const origin=shape.origin??from;
    const travel=delta(to,from);
    let result=liftSole?null:engine.sweepTerrain(from,to,0,face=>solid(face)&&
      !(face.landable&&face.n.z>0&&dot(travel,face.n)>0));
    if(bounds){
      const border=playBoundaryExit(bounds,from,to,shape.radius);
      if(border&&(!result||border.t<result.t))result={...border,kind:'boundary',surfaceId:'boundary'};
    }
    for(const capsule of shape.parts??[shape]){
      const radius=capsule.radius;
      const low=Math.max(radius,capsule.low-origin.z);
      const high=Math.max(low,capsule.high-origin.z);
      for(const offset of new Set([low,(low+high)/2,high])){
        const shiftBy=point(capsule.x-origin.x,capsule.y-origin.y,offset);
        // The sole ray handles walking slopes. Rounded probes still test
        // side, overhead and deck underside contacts with the full body.
        const contact=engine.sweepTerrain(shift(from,shiftBy),shift(to,shiftBy),radius,face=>
          solid(face)&&!(face.landable&&face.n.z>0&&face.min.z<=from.z+offset));
        if(contact&&(!result||contact.t<result.t)){
          const overlap=contact.t===0&&contact.point?Math.max(0,radius-speed(delta(contact,contact.point))):0;
          result={...contact,...delta(contact,shiftBy),overlap};
        }
      }
    }
    return result;
  }

  function poseContactContext(u,position){
    const shape=engine.actorShape(u,position),parts=(shape.parts??[]).filter(part=>part.low===part.high);
    if(!parts.length)return {shape,parts,groups:[],origin:position};
    // The projection has at most sixteen 5cm moves. Cache the complete swept
    // XY neighborhood once; every possible candidate sphere lies inside it.
    const margin=16*.05+.001;
    const groups=new Map();
    const left=Math.min(...parts.map(p=>p.x-p.radius))-margin,right=Math.max(...parts.map(p=>p.x+p.radius))+margin;
    const top=Math.min(...parts.map(p=>p.y-p.radius))-margin,bottom=Math.max(...parts.map(p=>p.y+p.radius))+margin;
    for(const face of collision.faces(left,top,right,bottom)){
      if(face.kind!=='prop')continue;
      const id=face.surfaceId??face.id;
      let group=groups.get(id);
      if(!group){group={id,faces:[],min:point(Infinity,Infinity,Infinity),max:point(-Infinity,-Infinity,-Infinity)};groups.set(id,group);}
      group.faces.push(face);
      for(const key of ['x','y','z']){group.min[key]=Math.min(group.min[key],face.min[key]);group.max[key]=Math.max(group.max[key],face.max[key]);}
    }
    return {shape,parts,groups:[...groups.values()],origin:position};
  }

  function poseContacts(context,position){
    const contacts=[];
    const move=delta(position,context.origin);
    const boundsDistance2=(p,min,max)=>Math.max(min.x-p.x,0,p.x-max.x)**2+
      Math.max(min.y-p.y,0,p.y-max.y)**2+Math.max(min.z-p.z,0,p.z-max.z)**2;
    for(const part of context.parts){
      const center=shift(point(part.x,part.y,part.low),move);
      for(const {id,faces,min,max} of context.groups){
        if(boundsDistance2(center,min,max)>part.radius**2)continue;
        let nearest;
        for(const face of faces){
          if(nearest&&boundsDistance2(center,face.min,face.max)>nearest.distance**2)continue;
          const at=closestTriangle(center,face),distance=speed(delta(center,at));
          if(!nearest||distance<nearest.distance)nearest={face,at,distance};
        }
        const {face,at,distance}=nearest;
        if(distance>part.radius&&boundsDistance2(center,min,max)>0)continue;
        const inside=collision.solidAt(center,undefined,faces);
        const depth=part.radius+(inside?distance:-distance);
        if(depth<=1e-7)continue;
        const axis=inside?face.n:distance>1e-7?shift(zero,delta(center,at),1/distance):face.n;
        contacts.push({id,depth,normal:axis,point:at});
      }
    }
    return contacts;
  }

  function resolvePoseContacts(u,body,dt){
    // The proxy rotates with the displayed fall. Each new orientation can
    // introduce a fresh overlap, including the tick reaching the final yaw.
    const pose=body.deathPose,turnStart=pose?.onGround?pose.at:pose?.landedAt;
    const turning=pose?.facing&&motionSeconds>turnStart&&motionSeconds-dt<turnStart+deathTurnSeconds;
    if(!body.poseContactPending&&!turning){
      if(body.poseContact?.remaining>1e-7){
        const diagnostics=engine.hpxDiagnostics??={};
        diagnostics.poseOverlap={actor:u.id,...body.poseContact};
      }
      return;
    }
    delete body.poseContactPending;body.poseContactRevision=poseContactRevision;
    if(!profile(u).invMass)return;
    const context=poseContactContext(u,body.position);
    let contacts=poseContacts(context,body.position);
    if(!contacts.length){if(body.poseContact?.remaining)delete body.poseContact;return;}
    const originalIds=new Set(contacts.map(c=>c.id)),start={...body.position};
    let iterations=0;
    for(;iterations<16&&contacts.length;iterations++){
      const score=rows=>rows.reduce((sum,c)=>sum+c.depth*c.depth,0);
      const before=score(contacts),near=body.ground??support(body.position.x,body.position.y,body.position.z+.004);
      // A separating fatal impulse may already have released dynamic support.
      // Its sole is nevertheless a unilateral positional constraint here.
      const ground=near&&Math.abs(near.z-body.position.z)<=.004?near:null;
      let best;
      for(const contact of contacts){
        for(const across of [false,true]){
          let axis=across?point(-contact.normal.y,contact.normal.x):contact.normal;
          if(ground)axis=shift(axis,ground.normal,-dot(axis,ground.normal));
          const length=speed(axis);if(length<1e-7)continue;
          for(const sign of across?[-1,1]:[1]){
            const offset=shift(zero,axis,sign*Math.min(.05,contact.depth+.001)/length);
            let to=shift(body.position,offset),floor;
            if(ground){
              const expected=ground.z+offset.z;
              floor=support(to.x,to.y,expected+.004);
              if(!floor||floor.surfaceId!==ground.surfaceId||dot(floor.normal,ground.normal)<.985||Math.abs(floor.z-expected)>.004)continue;
              to={...to,z:floor.z+(body.position.z-ground.z)};
            }
            const travel=delta(to,body.position);
            if(bounds&&playBoundaryExit(bounds,body.position,to,context.shape.radius))continue;
            const next=poseContacts(context,to);
            if(next.some(c=>!originalIds.has(c.id)))continue;
            const value=score(next);
            // Only a candidate that can replace the current best needs the
            // more expensive full-scene sweeps. The chosen result is unchanged.
            if(value>=before-1e-12||best&&value>=best.score)continue;
            const soleMargin=ground?shift(zero,ground.normal,.001):zero;
            if(engine.sweepTerrain(shift(body.position,soleMargin),shift(to,soleMargin),0,face=>solid(face)&&
              !(face.landable&&face.n.z>0&&dot(travel,face.n)>0)))continue;
            // Already overlapping hulls are measured below; all other real
            // solids remain swept, so correction cannot cross another prop.
            let obstruction=false;
            for(const part of context.parts){
              const from=shift(point(part.x,part.y,part.low),delta(body.position,context.origin)),end=shift(from,travel);
              if(engine.sweepTerrain(from,end,part.radius,face=>solid(face)&&!originalIds.has(face.surfaceId??face.id)&&
                !(face.landable&&face.n.z>0&&face.min.z<=from.z))){obstruction=true;break;}
            }
            if(obstruction)continue;
            best={to,floor,contacts:next,score:value};
          }
        }
      }
      if(!best)break;
      body.position=best.to;
      if(best.floor&&body.ground)body.ground=best.floor;
      contacts=best.contacts;
    }
    body.poseContact={iterations,travel:speed(delta(body.position,start)),remaining:Math.max(0,...contacts.map(c=>c.depth))};
    if(iterations){body.quiet=0;body.passive=false;body.window=[];body.recent=null;}
    if(contacts.length){
      const diagnostics=engine.hpxDiagnostics??={};
      diagnostics.poseOverlap={actor:u.id,...body.poseContact};
    }
  }

  function damage(u,body,prop,energy,hit,rush=false) {
    if(u.dead||!prop.invMass||hit.kind==='boundary')return;
    // 2026-12-13: a rush must end in a collision. Its own landing forgives about
    // 2 m more drop and then takes half the impact damage.
    const amount=rush?impactDamage(prop.mass,energy-RUSH_IMPACT_ALLOWANCE,prop.damageScale*RUSH_IMPACT_SHARE)
      :impactDamage(prop.mass,energy,prop.damageScale);
    if(!amount)return;
    const cause=body.cause;
    const fall=hit.kind!=='actor'&&hit.normal.z>.1;
    const dealt=fall&&engine.flow?engine.flow.fall(u,amount):amount;
    if(dealt)engine.hurt(u,dealt,cause?.owner??'',false,undefined,undefined,'environment',cause?.skill,{...cause,hpxImpact:true,surfaceImpact:!!hit.point&&hit.kind!=='actor'&&energy>=2});
    engine.fx('text',u.x,u.y-u.h-25,'#edb699',13,fall?'낙하 충격':'충돌 충격');
  }

  // 2026-12-16 user decision B: deep water and a floorless void are fixed
  // environmental failures, not impacts. Allies, NPCs and protected bosses or
  // objectives lose 15% (water, never below 1 HP, remaining movement lost) or
  // 25% (void, lethal for an ordinary ally) and return to their last safe
  // ground. An ordinary monster pushed in still drowns or falls to its death.
  const protectedActor=u=>!!(u.boss||u.honroMidboss||u.honroFinalBoss||u.honroAct2Boss||u.honroAct3Boss||u.honroStoryBoss||
    u.role==='boss'||u.id==='boss'||u.honroObjectiveTarget||u.honroProtected||u.honroNonlethal||u.honroCivilian||
    (u.honroVariant??u.honroType)==='bier');
  const ENVIRONMENT_FAILURE={water:{share:.15,lethal:false,label:'물에 빠짐'},void:{share:.25,lethal:true,label:'추락'}};
  function environmentFailure(u,body,kind) {
    if(u.dead)return;
    const rule=ENVIRONMENT_FAILURE[kind],shielded=protectedActor(u);
    const monster=u.side===1&&!shielded;
    const wanted=monster?u.hp:Math.ceil(u.maxHp*rule.share);
    const amount=kind==='void'&&engine.flow?engine.flow.fall(u,wanted,true):monster||rule.lethal&&!shielded?wanted:Math.min(wanted,Math.max(0,u.hp-1));
    const cause=body.cause;
    if(amount>0)engine.hurt(u,amount,cause?.owner??'',false,undefined,undefined,'environment',cause?.skill,
      {...cause,hpxImpact:true,surfaceImpact:false,environmentFailure:kind});
    if(kind==='water'&&!u.dead&&!monster)u.moveLeft=0;
    engine.fx('text',u.x,u.y-u.h-25,kind==='water'?'#9fc3d6':'#edb699',13,amount>0?`${rule.label} −${amount}`:rule.label);
  }

  const canOrderMotion=(u,free=false)=>!absent(u)&&!u.dead&&(free||engine.flow?.walkers.has(u)||u.moveLeft>0)&&!!profile(u).invMass;
  function orderMotion(u,dx,dy,dt,waypoint,factor,free=false,arrive=true,preserveAim=false) {
    if(dt<=0||!canOrderMotion(u,free))return 0;
    const airGoal=Number.isFinite(waypoint?.flightZ);
    const body=airGoal&&get(u);
    if(airGoal&&(!body.target||body.pull||body.recoil||body.shift||u.groundedByPull||!profile(u).flight))return 0;
    const dz=airGoal?(waypoint.flightZ-body.position.z)*scale:0;
    const span=Math.hypot(dx,dy,dz);
    if(span<1e-6)return 0;
    const stride=u.jumping?jumpTravelScale(u)/Math.sqrt(jumpHeightScale(u)):1;
    // Walking above the sluice uses the normal motor (including footing and
    // braking). The free flag is for forced movement and bypasses those tests.
    const stroll=engine.flow?.walkers.has(u);
    const allowance=free||stroll?Infinity:u.moveLeft*factor;
    let approach=waypoint&&arrive?span:allowance;
    // Start braking before a grounded waypoint. The same finite motor solves
    // this target, leaving enough time to shed its own walking momentum.
    if(u.hpx?.ground&&!free&&!u.jumping){
      const arrival=waypoint&&arrive?span*dt/(4*HPX_MOTOR_RESPONSE):Infinity;
      const budget=allowance*dt/(6*HPX_MOTOR_RESPONSE);
      approach=Math.min(approach,arrival,budget);
    }
    const payment=Math.min((stroll?engine.flow.speed(u)*scale:u.walkSpeed)*stride*dt,allowance,approach);
    const rate=payment/(scale*dt*span);
    intent.set(u.id,{velocity:point(dx*rate,dy*rate,dz*rate),payment,factor,waypoint,free,preserveAim});
    if(!preserveAim)engine.face(u,dx,dy);
    return u.hpx?.blocked>12?0:payment;
  }

  // Per-target receipts survive Continue. Keep overlapping casts while they
  // have live sources. Support, gait and secondary damage never enter here.
  function transfer(u,body,cause,j,seconds=0){
    if(!cause?.skill||cause.shot==null||!cause.owner||cause.owner===u.id||!(j>0))return;
    const records=body.transfers??=[];
    let row=records.find(r=>sameCause(r,cause));
    if(!row){
      for(let i=records.length-1;i>=0;i--){
        const r=records[i];
        if(r.shot!==engine.b.shot&&!engine.b.hpxWinds?.some(f=>sameCause(f.cause,r))&&
          !engine.b.projectiles.some(p=>sameCause(p,r)))records.splice(i,1);
      }
      records.push(row={owner:cause.owner,skill:cause.skill,shot:cause.shot,total:0,seconds:0});
    }
    row.total+=j;
    row.seconds+=seconds;
    if(!engine.previewing)engine.onTransferredImpulse?.(u,row,j);
  }

  let areas;
  function projectedArea(u,shape){
    const width=2*shape.radius,height=shape.high-shape.low+width;
    const prev=areas?.get(u);
    if(prev&&prev.width===width&&Math.abs(prev.height-height)<1e-8)return prev.value;
    // Subtract in the model frame. At a large world Z the cancellation
    // error otherwise changes the cached area upon restoring a flight.
    const model=engine.actorShape(u,zero,false,true);
    const value=width*(model.high-model.low+width);
    (areas??=new WeakMap()).set(u,{width,height,value});
    return value;
  }
  function addWind(center,cause,{speed=18,radius=4,height=6,seconds=3.5,drag=110}={}){
    if(![speed,radius,height,seconds,drag].every(v=>Number.isFinite(v)&&v>0)||
       !Number.isFinite(center.x+center.y+center.z)||!cause?.skill||cause.shot==null)throw Error('Invalid HPX wind');
    const field={center:{...center},cause:{...cause},speed,radius,height,drag,
      ticks:Math.max(1,Math.round(seconds/HPX_STEP)),age:0};
    (engine.b.hpxWinds??=[]).push(field);
    return field;
  }
  // Sample only during the existing body preparation pass, never per solver
  // retry. A common exponential factor keeps overlapping flows dissipative.
  function windLoad(fields,u,body,prop,shape,dt){
    const p=body.position,v=body.velocity;
    let x=0,y=0,z=0,k=0,source,parts;
    for(const f of fields){
      const dx=p.x-f.center.x,dy=p.y-f.center.y,dz=p.z-f.center.z;
      if(dz<-.004||dz>=f.height||Math.abs(dx)>=f.radius||Math.abs(dy)>=f.radius)continue;
      const r2=(dx*dx+dy*dy)/(f.radius*f.radius),h=Math.max(0,dz/f.height);
      if(r2>=1||!engine.attackAllows(u,f.cause.owner,f.cause))continue;
      const sample=(shape.low+shape.high)*.5;
      if(engine.sweepTerrain(point(f.center.x,f.center.y,Math.min(sample,f.center.z+f.height)),
        point(p.x,p.y,sample),0,solid))continue;
      const coupling=engine.attackExistence(u,f.cause.owner,f.cause.skill,f.cause)?.coupling??0;
      if(!(coupling>0))continue;
      const fade=Math.min(1,(f.age+1)/6,(f.ticks-f.age)/6);
      const w=f.speed*fade*(1-r2)*(1-h*h);
      const rate=f.drag*projectedArea(u,shape)/.4928*coupling*Math.min(fade,10*(1-Math.sqrt(r2)),10*(1-h));
      const fx=rate*(w*(-1.1*dx-.5*dy)/f.radius-v.x);
      const fy=rate*(w*(.5*dx-1.1*dy)/f.radius-v.y);
      const fz=rate*(.9*w-v.z);
      if(!source)source=f.cause;
      else{
        parts??=[[source,Math.hypot(x,y,z)]];
        parts.push([f.cause,Math.hypot(fx,fy,fz)]);
      }
      x+=fx;y+=fy;z+=fz;k+=rate;
    }
    if(!k)return;
    const gain=-Math.expm1(-k*dt*prop.invMass)/k;
    const j=gain*prop.mass;
    if(parts)for(const [cause,magnitude] of parts)transfer(u,body,cause,j*magnitude,dt);
    else transfer(u,body,source,j*Math.hypot(x,y,z),dt);
    body.cause=source;
    body.quiet=0;body.passive=false;
    return point(x*gain/dt,y*gain/dt,z*gain/dt);
  }

  // Live steps remain atomic. Only a private ballistic replay may
  // suspend between preparation, independent contact islands and receipts.
  function advance(dt){
    const rows=prepareRows(dt,false).next().value;
    advanceIslands(rows,dt,false).next();
    finishRows(rows,dt,false).next();
  }
  function* advanceSteps(dt){
    const rows=yield* prepareRows(dt,true);
    yield;
    yield* advanceIslands(rows,dt,true);
    yield;
    yield* finishRows(rows,dt,true);
  }
  function* prepareRows(dt,split){
    let count=0;
    if(!engine.previewing)refuge()?.work(1);
    captureMotionTick(engine,tick,motionSeconds);
    motionSeconds+=dt;
    tick++;
    saveClock();
    const rows=[];
    const winds=engine.b.hpxWinds;
    let rushes;
    for(const p of engine.b.projectiles)if(!p.dead&&p.body&&p.xyz)(rushes??=new Set()).add(p.owner);
    const turnChanged=lodgedRound!==engine.b.round;
    lodgedRound=engine.b.round;
    if(terrainRevision!==engine.b.sceneVersion){
      terrainRevision=engine.b.sceneVersion;
      const rows=engine.b.lodgedTerrain;
      if(rows?.some(r=>r.attachment.terrain)){
        const valid=new Set(engine.b.terrain.filter(t=>!t.broken).map(t=>t.id));
        engine.b.lodgedTerrain=rows.filter(({attachment:a})=>!a.terrain||valid.has(a.terrain));
      }
    }
    for(const u of engine.flow?.walkers??engine.b.units){
      if(absent(u))continue;
      if(split&&++count%12===0)yield;
      const body=get(u);
      if(body.deathPosePending)delete body.deathPosePending;
      // A quiet body can leave the solver before its end-of-tick receipts.
      // A new death still needs a start clock even when no position moves.
      if(u.dead&&Number.isFinite(body.deathPose?.at)&&!motionEvents.get(u)?.death){
        record(u,'death',{position:freezePoint(body.position),onGround:body.deathPose.onGround},body.deathPose.at);
      }
      if(u.dead)resolvePoseContacts(u,body,dt);
      if(body.rushGrip&&(u.dead||body.rushGrip.phase==='flight'&&!rushes?.has(u.id)||
        body.rushGrip.phase==='recovery'&&body.ground&&body.quiet>=.25))delete body.rushGrip;
      if(turnChanged&&!u.dead&&body.lodged?.length)body.lodged=body.lodged.filter(({arrow,attachment=arrow})=>
        attachment.kind==='charm'||engine.b.round<=attachment.round+2);
      if(body.removed)continue;
      if(rushes?.has(u.id))continue;
      if(u.dead&&body.ground&&body.quiet>=.25&&speed(body.velocity)<=.001)continue;
      if(body.wedged){
        if(body.quiet>=.25&&!intent.has(u.id)&&!body.pull&&!body.shift&&!body.recoil&&speed(body.velocity)<=.001&&
           (u.dead||!winds?.some(f=>Math.abs(f.center.x-body.position.x)<f.radius&&
             Math.abs(f.center.y-body.position.y)<f.radius)))continue;
        delete body.wedged;
      }
      // Resolve once within this row. No actor data survives a change of
      // form, equipment, heading or simulation tick.
      const identity=actorIdentity(u,engine.b.honroStage);
      const prop=profile(u,identity);
      if(body.rush)delete body.rush;
      const start=body.position;
      const shiftOrder=!u.dead&&body.shift;
      if(shiftOrder){
        const remaining=delta(shiftOrder.goal,start),distance=Math.hypot(remaining.x,remaining.y);
        if(distance<.025||shiftOrder.left<=0||body.blocked>12)delete body.shift;
        else {
          const v=Math.min(shiftOrder.speed,distance*5)/distance;
          if(!intent.has(u.id))intent.set(u.id,{velocity:point(remaining.x*v,remaining.y*v),payment:distance*scale,free:true});
          shiftOrder.left-=dt;
        }
      }
      const input=intent.get(u.id);
      const pull=u.dead?null:body.pull;
      if(input&&u.jumping&&!body.ground)prop.accel*=jumpTravelScale(u)/jumpHeightScale(u);
      if(input&&u.aiMove?.lureStakeId!==undefined)prop.accel=Math.min(prop.accel,3);
      if(pull)prop.accel=5;
      const target=!u.dead&&!u.groundedByPull&&prop.flight?body.target??={...start}:null;
      const obstacle=fixedMovementObstacle(u,engine.b.honroStage,identity);
      const controlledGroundActor=prop.invMass&&!u.dead&&!u.jumping&&!u.airborne&&!u.fixed&&!obstacle&&!target&&!body.rushGrip;
      const rate=speed(body.velocity);
      if(body.driveFactor&&(!controlledGroundActor||body.cause||body.recoil||pull||input?.free))delete body.driveFactor;
      const braking=!input&&!!body.driveFactor&&!!body.ground&&rate>1e-7;
      if(input&&target){
        target.x+=input.velocity.x*dt;
        target.y+=input.velocity.y*dt;
        if(Number.isFinite(input.waypoint?.flightZ)){
          target.z+=input.velocity.z*dt;
          const goal={...world.toWorldXY(input.waypoint.x,input.waypoint.y),z:input.waypoint.flightZ};
          if(dot(delta(target,goal),input.velocity)>=0)Object.assign(target,goal);
          // The spring can lag behind its command. Its outstanding lead
          // must fit in the same remaining XYZ allowance as the next step.
          const lead=delta(target,start),length=speed(lead),left=u.moveLeft*input.factor/scale;
          if(length>left)Object.assign(target,shift(start,lead,left/length));
        }else if(input.waypoint){
          const goal=engine.combat3d.toWorld(input.waypoint.x,input.waypoint.y);
          if((target.x-goal.x)*input.velocity.x+(target.y-goal.y)*input.velocity.y>0){target.x=goal.x;target.y=goal.y;}
        }
        if(bounds){
          target.x=Math.min(bounds[2],Math.max(bounds[0],target.x));
          target.y=Math.min(bounds[3],Math.max(bounds[1],target.y));
        }
      }
      const shape=engine.actorShape(u,start,false,false,identity);
      const external=winds&&prop.invMass&&!u.dead?windLoad(winds,u,body,prop,shape,dt):undefined;
      const moving=prop.invMass&&(external||input||body.step||braking||pull||body.recoil>0||body.quiet<.25||rate>.001||!body.ground&&(!target||speed(delta(start,target))>.04));
      shape.origin=start;
      const geometry={support,contactMaterial:wetContact,sweep:(from,to)=>sweepActor(shape,from,to)};
      if(target&&input){
        const block=geometry.sweep(start,target);
        if(block)Object.assign(target,shift(start,delta(target,start),Math.max(0,block.t-.02)));
      }
      let extent=shape.parts?0:Math.hypot(shape.x-start.x,shape.y-start.y)+shape.radius;
      if(shape.parts)for(const p of shape.parts)extent=Math.max(extent,Math.hypot(p.x-start.x,p.y-start.y)+p.radius);
      const voluntary=!!(input||braking||body.locomoting||u.jumping||target);
      const forceSource=!!(external||pull||body.recoil||body.cause&&(!input||!body.ground));
      const falling=!body.ground&&!target&&!u.jumping&&!body.locomoting;
      const forced=forceSource||falling||!voluntary&&rate>.001;
      const row={u,body,prop,shape,geometry,start,moving,extent,velocity:body.velocity,input,target,braking,path:0,
        wasGrounded:!!body.ground,startGround:body.ground,previous:{x:u.x,y:u.y},obstacle,forced,external:forceSource,falling};
      if(moving){
        if(body.step&&(forceSource||target||u.dead))delete body.step;
        row.climbed=!!body.step&&footing.advance(body,dt)||input&&!forceSource&&!target&&stepEntrance(body,shape,prop,input.velocity,dt);
        // Routes are planned over level supports. Only a hand on the stick or
        // the keys decides to take a stair.
        if(!row.climbed&&input&&!input.waypoint&&!input.free&&controlledGroundActor&&!forceSource&&
          (body.step=footing.stride(body,shape,input.velocity,dt)??undefined))row.climbed=footing.advance(body,dt);
        const wish=pull?delta(pull.at,start):forceSource?undefined:input?.velocity;
        // At rest a living actor can support itself. Only the existing gait
        // owner may brake motion; unowned momentum remains passive.
        const groundDrive=!!controlledGroundActor&&!forceSource&&!input?.free&&
          !!(input||body.ground&&(braking||rate<=1e-7));
        if(pull){
          const distance=speed(wish);
          const rate=distance?Math.min(2.5,distance*4)/distance:0;
          wish.x*=rate;wish.y*=rate;wish.z*=rate;
          pull.left-=dt;
        }
        row.options={external,intent:wish,target:pull?null:target,forced:!!pull,groundDrive};
        // Mean projected area of the downed envelope (capsule with
        // half-length extent including its caps). No extra shape queries.
        if(u.dead)row.options.airDrag=HPX_TUMBLE_DRAG*Math.PI*shape.radius*extent*prop.invMass;
      }
      if(!u.dead||moving)rows.push(row);
    }
    if(winds){
      for(let i=winds.length-1;i>=0;i--)if(++winds[i].age>=winds[i].ticks)winds.splice(i,1);
      if(!winds.length)delete engine.b.hpxWinds;
    }
    intent.clear();
    return rows;
  }
  function* finishRows(rows,dt,split){
    let count=0;
    for(const row of rows){
      if(split&&++count%12===0)yield;
      const {u,body,prop,start,velocity,moving,input,target,geometry,options,climbed,path}=row;
      if(moving&&!climbed){
        if(options?.groundDrive&&row.wasGrounded&&!row.external&&!u.jumping&&!body.recoil)footing.hold(body,row.shape,start,dt);
        finishBodyStep(body,prop,geometry,dt,start,velocity,{...options,path});
        settleMotion(row,rows,dt);
      }
      let deep=isDeep(body.ground);
      // 2026-12-16: an ordinary walk (WASD, field mode, AI step) stops at the
      // 0.5 m wading limit exactly like a route does. Only forced motion
      // (knockback, pull, lure, fall) may still carry an actor into deep water.
      if(deep&&!u.dead&&input&&!input.free&&!row.external&&u.aiMove?.lureStakeId===undefined&&
        row.startGround&&!isDeep(row.startGround)){
        body.position={...start};body.ground=row.startGround;body.velocity=point(0,0,0);deep=false;
      }
      const astray=!u.dead&&prop.invMass&&!prop.flight&&!target&&strayed(row);
      const voided=body.position.z<lowest||astray;
      if(prop.invMass&&(voided||deep&&!u.dead)){
        environmentFailure(u,body,voided?'void':'water');
        if(voided&&u.dead){body.quiet=.25;body.velocity=point(0,0);body.removed=true;}
        else if(!u.dead){
          returnToFooting(u,body);
        }
      }
      if(!row.climbed&&!astray)unhang(row,dt);
      // Only ground one can walk on is a footing to come back to.
      if(body.ground&&!deep&&body.quiet>=.25&&(!body.safe||body.ground.normal.z>=walkable)&&!(body.safe&&body.safe.z-body.position.z>=1.2&&refuge()&&!(world.reachable.ready&&world.reachable.holds(body.position)))&&(!body.safe||body.safe.x!==body.position.x||
        body.safe.y!==body.position.y||body.safe.z!==body.position.z))body.safe={...body.position};
      if(body.ground&&!body.recoil&&!body.pull&&(body.quiet>=.25||body.passive)&&!u.dead)
        delete body.cause;
      const m=motion(u);
      // After contact resolution, an unchanged idle receipt has already
      // been saved. New events persist themselves in record().
      row.idle=!moving&&!input&&!body.locomoting&&!body.driveFactor&&!body.pull&&!body.landing&&
        !body.blocked&&body.position===start&&body.velocity===velocity&&speed(velocity)===0&&
        !m.command&&!m.acceleration&&m.travel===0&&m.gaitTravel===0&&m.slip===false&&
        !u.dead&&!!body.ground===row.wasGrounded&&(body.ground||target);
      if(row.idle)continue;
      const displacement=body.position===start?zero:delta(body.position,start);
      if(body.velocity===velocity)m.acceleration=undefined;
      else{
        const accel=m.acceleration??=point(0,0);
        accel.x=(body.velocity.x-velocity.x)/dt;
        accel.y=(body.velocity.y-velocity.y)/dt;
        accel.z=(body.velocity.z-velocity.z)/dt;
      }
      m.travel=body.ground&&row.wasGrounded?Math.max(path,speed(displacement)):0;
      body.locomoting=false;
      m.gaitTravel=0;
      if(input&&body.recoil===0&&!row.external){
        const achieved=Math.max(0,dot(displacement,input.velocity))/(speed(input.velocity)||1);
        const travel=engine.flow?achieved*scale:target&&Number.isFinite(input.waypoint?.flightZ)?Math.min(u.moveLeft*input.factor,speed(displacement)*scale):
          body.driveFactor&&row.wasGrounded&&body.ground&&!body.cause?Math.min(u.moveLeft*input.factor,Math.hypot(displacement.x,displacement.y)*scale):Math.min(input.payment,achieved*scale);
        if(!input.free&&!engine.flow)u.moveLeft=Math.max(0,u.moveLeft-travel/input.factor);
        const requested=input.payment/scale;
        // A flying motor eases into its budget-clamped target. Near the
        // endpoint the remaining lead, not its cruise speed, limits progress.
        const closing=target&&Number.isFinite(input.waypoint?.flightZ)&&speed(delta(target,start))<=.04;
        const progressing=achieved>=Math.min(closing ? .001 : .006,requested*.10);
        const desired=body.ground?shift(input.velocity,body.ground.normal,-dot(input.velocity,body.ground.normal)):input.velocity;
        const controlled=!!(body.ground||target)&&progressing&&speed(delta(body.velocity,desired))<=Math.max(.08,speed(desired)*.12);
        if(controlled&&!input.free&&!body.pull)delete body.cause;
        if(options?.groundDrive&&achieved>1e-7&&body.ground&&!body.cause&&!row.pairContact)body.driveFactor=input.factor;
        body.blocked=progressing?0:(body.blocked??0)+1;
        m.command=Object.freeze({tick,requested,achieved,paid:input.free||engine.flow?0:travel/scale,blocked:body.blocked*dt,controlled,
          ...(input.preserveAim&&progressing?{heading:freezePoint(point(input.velocity.x,input.velocity.y))}:{}),
          reason:progressing?undefined:body.ground?'contact':target?'flight-target':'airborne'});
        body.locomoting=travel>.001&&!input.free&&!!(body.ground||target);
        if(body.locomoting&&m.travel>0){
          const requested=Math.hypot(input.velocity.x,input.velocity.y)||1;
          const lateral=Math.abs(displacement.x*input.velocity.y-displacement.y*input.velocity.x)/requested;
          if(lateral<=travel/scale*.8){
            m.gaitTravel=Math.min(m.travel,Math.hypot(travel/scale,displacement.z));
            m.gait=(m.gait??0)+m.gaitTravel;
          }
        }
        if(travel>.001){u.moving=.14;u.tvStride=(u.tvStride||0)+travel;}
      }else if(!input){
        body.blocked=0;
        if(row.braking&&body.driveFactor&&body.ground&&!body.cause){
          const controlled=groundMotorMargin(body.ground,prop)>=-1e-7||speed(body.velocity)<speed(velocity);
          const travel=Math.hypot(displacement.x,displacement.y)*scale;
          const paid=controlled&&!engine.flow?Math.min(u.moveLeft*body.driveFactor,travel):0;
          u.moveLeft=Math.max(0,u.moveLeft-paid/body.driveFactor);
          m.command=Object.freeze({tick,requested:0,achieved:travel/scale,paid:paid/scale,blocked:0,controlled,reason:'braking'});
        }else delete m.command;
      }
      if(body.driveFactor&&(speed(body.velocity)<=1e-7||
        !body.ground&&!nearbySupport(body,geometry,dt)))delete body.driveFactor;
      const n=body.ground?.normal,v=body.velocity;
      const slideCandidate=!u.dead&&n&&m.gaitTravel===0&&!m.command?.controlled&&m.travel>1e-7;
      if(slideCandidate&&dot(v,v)-dot(v,n)**2>=(m.slip?.25:.6)**2){
        if(!m.slip){
          m.slipTime=(m.slipTime??0)+dt;
          m.slipTravel=(m.slipTravel??0)+m.travel;
          m.slip=m.slipTime>=.18&&m.slipTravel>=.12;
        }
      }else{
        m.slip=false;
        m.slipTime=0;
        m.slipTravel=0;
      }
    }
    for(const {u,body,prop,target,options,previous,landingMotion,wasGrounded,idle} of rows){
      if(split&&++count%12===0)yield;
      if(idle&&!u.dead&&!body.pull&&!body.landing){
        write(u,body);
        if(!engine.flow)C.gearEarthMove?.(engine,u,previous);
        continue;
      }
      const receipt=motion(u);
      if(u.dead&&!receipt.death)record(u,'death',{position:freezePoint(body.position),onGround:!!body.ground});
      const pose=body.deathPose;
      if(body.ground&&Number.isFinite(pose?.at)&&!pose.onGround&&pose.landedAt===undefined){
        pose.landedAt=landingMotion?.at??motionSeconds;
      }
      if(landingMotion&&body.ground){
        receipt.land=landingMotion;
        delete receipt.jump;delete receipt.airAt;delete receipt.fallAt;
      }else if(body.ground&&!wasGrounded){
        delete receipt.jump;delete receipt.airAt;delete receipt.fallAt;
      }else if(!body.ground&&prop.invMass&&(!target||options?.forced)){
        if(receipt.airAt===undefined){
          receipt.airAt=motionSeconds;
          record(u,'takeoff',{position:freezePoint(body.position),voluntary:false});
        }
        if(body.velocity.z<-.12)receipt.fallAt??=motionSeconds;
        else if(body.velocity.z>.12)receipt.fallAt=undefined;
      }
      write(u,body);
      if(!u.dead&&!engine.flow)C.gearEarthMove?.(engine,u,previous);
      if(body.pull&&(!u.dead&&speed(delta(body.position,body.pull.at))<.08||body.pull.left<=0||u.dead)){
        delete body.pull;
      }
      if(body.landing){
        delete body.landing;
        const jumping=u.jumping;
        engine.landUnit(u,!!engine.flow);
        if(jumping)engine.emit('save');
      }
      saveMotion(u);
    }
  }

  function returnToFooting(u,body){
    body.position={...body.safe??engine.authoredActorWorld(u)};body.velocity=point(0,0);
    // Back on their feet where they last stood. Dropped there loose, a
    // body on a steep bank slides into the same water again without end.
    const {x,y,z}=body.position,floor=support(x,y,z+.005);
    body.ground=floor&&Math.abs(floor.z-z)<=.005?floor:null;
    body.recoil=0;body.pull=null;body.hang=0;delete body.cause;delete body.step;
    u.jumping=false;
  }
  /** The tide has risen over somebody's last footing: the nearest dry floor takes its place. */
  function tide(){
    for(const u of engine.b.units){
      if(absent(u)||u.dead||!profile(u).invMass)continue;
      const body=get(u),from=body.position,shape=engine.actorShape(u,from),{radius}=shape;
      const size={bodyHeight:shape.high-from.z+radius,bodyRadius:radius};
      const dry=(x,y,z)=>{const f=support(x,y,z);return f&&!isDeep(f)&&(!world.movement?.canStand||world.movement.canStand(f,radius,undefined,false,undefined,false,size))?{x,y,z:f.z}:null;};
      const here=body.safe??from;if(dry(here.x,here.y,here.z+.05))continue;
      let best=null,far=Infinity;
      for(let ring=1;ring<=34&&!best;ring++)for(let k=0,n=8+ring*2;k<n;k++){
        const a=k/n*Math.PI*2,q=dry(from.x+Math.cos(a)*ring*.9,from.y+Math.sin(a)*ring*.9,from.z+2.2+ring*.45);if(!q)continue;
        const d=ring*.9+Math.abs(q.z-from.z)*.8;if(d<far){far=d;best=q;}
      }
      if(best)body.safe=best;
    }
  }
  // Fallen out of the chapter: so deep that only a floor nothing leads back
  // from lies below, or, for whoever is played, already at rest on one.
  function strayed({u,body,shape}){
    const from=body.safe;
    if(!from)return false;
    const drop=from.z-body.position.z,played=u.side===0&&!u.summoned&&!!partyIdentity(u);
    const settled=played&&body.ground&&body.quiet>=.25;
    if(drop<8&&!settled)return false;
    const places=refuge();
    if(!places?.ready||places.holds(body.position))return false;
    // An older record may have kept the bottom itself as the last footing.
    if(!places.holds(from)){
      if(!settled)return false;
      const size={bodyHeight:shape.high-shape.origin.z+shape.radius,bodyRadius:shape.radius};
      const at=places.nearest(body.position,q=>{
        const floor=support(q.x,q.y,q.z+.05);
        return floor&&!isDeep(floor)&&(!world.movement?.canStand||world.movement.canStand(floor,shape.radius,undefined,true,undefined,false,size));
      });
      if(!at)return false;
      body.safe=at;
    }
    return true;
  }
  // Rounded shoulders can rest on two rocks with air under the sole. Legs find
  // the nearest foothold; where there is none, one climbs back to the last.
  function unhang(row,dt){
    const {u,body,prop,shape,target,start}=row;
    if(u.dead||!prop.invMass||target||body.pull||body.shift||body.recoil>0||body.rush||u.airborne||
      speed(delta(body.position,start))>.2*dt){body.hang=0;return;}
    // On the ground it is held only when it drives in vain with a solid in its body.
    if(body.ground&&(!(body.blocked*dt>.25)||footing.pressed(shape,body.position)<=.02)){body.hang=0;return;}
    body.hang=(body.hang??0)+dt;
    if(body.hang<.2-1e-6)return;
    body.hang=0;
    const size={bodyHeight:shape.high-shape.origin.z+shape.radius,bodyRadius:shape.radius};
    const step=footing.foothold(body,shape,floor=>!world.movement?.canStand||world.movement.canStand(floor,shape.radius,undefined,true,undefined,false,size));
    body.velocity=point(0,0);body.quiet=0;body.landing=true;
    body.recovery=step?'foothold':'last-footing';
    if(step){body.step=step;return;}
    const {jumping}=u;returnToFooting(u,body);u.jumping=jumping;
  }

  const isDeep=floor=>!!floor&&world.movement?.waterDepthLimit!==undefined&&
    world.movement.waterDepth(floor)>world.movement.waterDepthLimit+.002;

  function driftSafe(row,rows,dt){
    const {u,body,geometry,extent,velocity,target}=row,p=body.position,v=body.velocity;
    if(!body.ground&&(!target||speed(delta(p,target))>.04))return false;
    const a=shift(point(0,0),delta(v,velocity),1/dt);
    const prediction=shift(shift(p,v,1.25),a,1.25**2*.5);
    const heading=delta(prediction,p),span=Math.hypot(heading.x,heading.y);
    const feet=body.ground;
    const margin=.5+extent;
    if(bounds&&(p.x-margin<bounds[0]||p.x+margin>bounds[2]||p.y-margin<bounds[1]||p.y+margin>bounds[3]))return false;
    if(feet){
      const radius=span+margin;
      const from={...p,z:p.z+.045};
      for(let i=0;i<8;i++){
        const angle=i*Math.PI*.25,dx=radius*Math.cos(angle),dy=radius*Math.sin(angle);
        const z=p.z-(feet.normal.x*dx+feet.normal.y*dy)/feet.normal.z;
        const floor=support(p.x+dx,p.y+dy,z+.10);
        if(!floor||floor.surfaceId!==feet.surfaceId||Math.abs(z-floor.z)>.08||isDeep(floor))return false;
        if(geometry.sweep(from,{...floor,z:floor.z+.045}))return false;
      }
    }
    const from=feet?shift(p,point(0,0,.04)):p;
    const to=feet?shift(prediction,point(0,0,.04)):prediction;
    if(geometry.sweep(from,to))return false;
    return u.dead||!rows.some(other=>other!==row&&!other.u.dead&&canPair(row,other)&&
      Math.abs(p.z-other.body.position.z)<1.4&&Math.hypot(p.x-other.body.position.x,p.y-other.body.position.y)
        <extent+other.extent+span+.5);
  }

  // Short per-body motion history for settle prediction. Not saved: a
  // reloaded body simply rebuilds its window.
  const settleTracks=new WeakMap();
  function predictRest(row,dt,pending){
    const {u,body,input,target}=row;
    const driven=!!(input||body.pull||body.shift||body.recoil||u.airborne||u.equipmentState?.motion||u.jumping||
      target&&speed(delta(target,body.position))>.3);
    let track=settleTracks.get(body);
    if(!pending||driven){settleTracks.delete(body);return false;}
    if(!track)settleTracks.set(body,track=[]);
    // Rate from the actual displacement: a pinned body can keep a stale
    // velocity that the solver never lets it travel.
    const last=track.at(-1)?.[1];
    track.push([dt,{...body.position},last?speed(delta(body.position,last))/dt:0]);
    let span=0,peak=0,index=track.length-1;
    for(;index>=0&&span<SETTLE_WINDOW-1e-9;index--){span+=track[index][0];peak=Math.max(peak,track[index][2]);}
    if(index>0)track.splice(0,index);
    if(span<SETTLE_WINDOW-1e-9||peak>SETTLE_PEAK)return false;
    return speed(delta(body.position,track[0][1]))<=SETTLE_DRIFT;
  }
  function settleMotion(row,rows,dt){
    const {u,body,input,geometry,target,path}=row;
    const {time,travel,rate,accel}=body.recent;
    const pending=body.quiet<.25&&(!!body.pull||speed(body.velocity)>.001||!body.ground);
    // A hanging body waits for its foothold (unhang), it does not fall asleep.
    if(!(body.hang>0)&&predictRest(row,dt,body.quiet<.25)){
      settleTracks.delete(body);
      body.velocity=point(0,0,0);
      body.quiet=.25;
      body.passive=false;
      body.stalled=0;
      body.wedged=true;
      body.recovery='predicted-rest';
      if(body.ground&&!body.recoil)delete body.cause;
      return;
    }
    const slow=path/dt<.25;
    body.stalled=pending&&slow?(body.stalled??0)+dt:0;
    if(body.stalled>=6){
      if(target&&(!body.ground||!u.dead)&&speed(delta(target,body.position))>.04){
        const at=body.position,hit=geometry.sweep(at,target);
        const point=hit?shift(at,delta(target,at),Math.max(0,hit.t-.04)):at;
        Object.assign(target,point);
        if(body.requestedTarget)body.rejectedTarget={...body.requestedTarget,round:engine.b.round};
        body.recovery='flight-target';
      }else if(input||body.pull){
        if(body.pull)body.pull.left=0;
        delete u.tvPath;
        if(u.equipmentState)delete u.equipmentState.motion;
        body.blocked=13;
        body.recovery='blocked-drive';
      }else if(!target&&!body.shift&&!body.recoil){
        // An undriven body (usually a corpse) wedged against non-landable
        // rock can jitter forever without a floor: neither held by friction
        // nor passive. After the same 6s stall, let it rest where it is
        // until a new impulse, pull or order wakes it.
        body.velocity=point(0,0,0);
        body.quiet=.25;
        body.wedged=true;
        body.recovery='wedged-rest';
      }
    }
    const limit=body.stalled>=6?.25:.12;
    const entry=time>=.25-toiEpsilon&&rate<=limit&&travel<=limit*.25&&accel<=.15;
    const retained=body.passive&&rate<=(body.relaxed?.30:.18)&&accel<=.15;
    if(body.quiet>=.25&&speed(body.velocity)>.001&&!driftSafe(row,rows,dt))body.quiet=0;
    body.passive=!!(!input&&!body.pull&&!body.recoil&&body.quiet<.25&&(entry||retained)&&driftSafe(row,rows,dt));
    body.relaxed=body.passive&&(limit>.12||body.relaxed===true);
  }

  const fixedPair=(a,b)=>a.obstacle||b.obstacle;
  const canPair=(a,b)=>fixedPair(a,b)||a.forced||b.forced;

  function pairVelocity(row,time,includeMotor) {
    if(!includeMotor&&!row.forced)return zero;
    const plan=row.plan;
    const velocity=plan&&time!==undefined?shift(plan.velocity,plan.accel,Math.min(time,plan.time)):row.body.velocity;
    return !includeMotor&&row.falling&&row.input&&!row.external?point(0,0,velocity.z):velocity;
  }

  function pairContact(a,b,dt) {
    const solidPair=fixedPair(a,b);
    const offsetA=a.plan?.delta??zero,offsetB=b.plan?.delta??zero;
    const startA=a.body.position,startB=b.body.position;
    const acceleration=a.accelSize+b.accelSize;
    const broad=a.extent+b.extent+acceleration*dt*dt/8;
    if(Math.abs(startA.x-startB.x)>broad+Math.abs(offsetA.x-offsetB.x)||
       Math.abs(startA.y-startB.y)>broad+Math.abs(offsetA.y-offsetB.y))return null;
    const start=delta(startA,startB);
    const count=Math.max(1,Math.ceil(Math.sqrt(acceleration*dt*dt/.002)));
    // All capsules of the pair share a translation. Reuse the same exact
    // chord endpoints, including a body stopping partway through a step.
    const times=[0],offsets=[zero];
    for(let i=1;i<count;i++)times.push(dt*i/count);
    times.push(dt);
    const endA=a.plan?.time??dt,endB=b.plan?.time??dt;
    if(endA<dt||endB<dt){
      if(!times.includes(endA))times.push(endA);
      if(!times.includes(endB))times.push(endB);
      times.sort((x,y)=>x-y);
    }
    let earliest;
    for(const first of a.shape.parts??[a.shape])for(const second of b.shape.parts??[b.shape]){
      const relative=shift(start,point(first.x-a.start.x-second.x+b.start.x,first.y-a.start.y-second.y+b.start.y));
      const low=(second.low-b.start.z)-(first.high-a.start.z),high=(second.high-b.start.z)-(first.low-a.start.z);
      const axis=point(relative.x,relative.y,relative.z-Math.max(low,Math.min(high,relative.z)));
      const gap=speed(axis),depth=first.radius+second.radius-gap;
      if(depth>1e-6){
        // A voluntary crossing can leave a legitimate overlap in a save or
        // when an impulse starts. Wait for a genuinely new swept contact.
        if(!solidPair)return null;
        if(!earliest||earliest.time>0||depth>(earliest.hit.overlap??0))
          earliest={time:0,first,second,hit:{t:0,normal:gap>1e-8?shift(point(0,0),axis,1/gap):point(-1,0),overlap:depth}};
        continue;
      }
      const capsule={x:0,y:0,low,high,radius:second.radius};
      let from=relative;
      for(let i=1;i<times.length;i++){
        const lo=times[i-1],hi=times[i];
        if(earliest&&earliest.time<=lo)break;
        const offset=offsets[i]??=hi===dt?delta(offsetA,offsetB):
          delta(bodyPlanOffset(a.plan,hi),bodyPlanOffset(b.plan,hi));
        const to=shift(relative,offset);
        const hit=sweepCapsule(from,to,capsule,first.radius);
        const approaching=hit&&dot(delta(to,from),hit.normal)<-1e-8;
        from=to;
        if(!approaching)continue;
        const time=lo+(hi-lo)*hit.t;
        if(!solidPair&&dot(delta(pairVelocity(a,time,false),pairVelocity(b,time,false)),hit.normal)>=-1e-8)
          continue;
        if(!earliest||time<earliest.time)earliest={time,first,second,hit};
      }
    }
    if(!earliest)return null;
    const {time,first,second,hit}=earliest,n=hit.normal;
    const pa=shift(a.body.position,bodyPlanOffset(a.plan,time)),pb=shift(b.body.position,bodyPlanOffset(b.plan,time));
    const lowA=pa.z+first.low-a.start.z,highA=pa.z+first.high-a.start.z;
    const lowB=pb.z+second.low-b.start.z,highB=pb.z+second.high-b.start.z;
    const height=(Math.max(lowA,lowB)+Math.min(highA,highB))/2;
    const za=n.z>1e-7?lowA:n.z< -1e-7?highA:height;
    const zb=n.z>1e-7?highB:n.z< -1e-7?lowB:height;
    const at=point((pa.x+first.x-a.start.x+pb.x+second.x-b.start.x+n.x*(second.radius-first.radius))/2,
      (pa.y+first.y-a.start.y+pb.y+second.y-b.start.y+n.y*(second.radius-first.radius))/2,
      (za+zb+n.z*(second.radius-first.radius))/2);
    return {time,hit:{...hit,point:at}};
  }

  function separatePair(a,b,hit){
    const inverse=a.prop.invMass+b.prop.invMass;
    if(!inverse)return;
    const distance=Math.min(.08,(hit.overlap??0)+.0015);
    for(const [row,sign] of [[a,1],[b,-1]]){
      if(!row.prop.invMass)continue;
      const from=row.body.position;
      const amount=sign*distance*row.prop.invMass/inverse;
      const direct=shift(from,hit.normal,amount),obstruction=row.geometry.sweep(from,direct);
      if(!obstruction){row.body.position=direct;continue;}
      if(obstruction.t>.05){row.body.position=shift(from,delta(direct,from),obstruction.t-.05);continue;}
      if(!hit.overlap||Math.abs(hit.normal.z)>.4)continue;
      // A wall or another body can leave only lateral room to unpin a pair.
      // Only take a short swept step with a separating normal component.
      const across=point(-hit.normal.y,hit.normal.x);
      for(const side of [-1,1]){
        const to=shift(shift(from,hit.normal,amount*.5),across,amount*.866*side);
        if(!row.geometry.sweep(from,to)){row.body.position=to;break;}
      }
    }
  }

  function* advanceIslands(rows,dt,split){
    if(!rows.some(row=>row.moving))return;
    let count=0;
    const living=rows.filter(row=>!row.u.dead);
    if(!living.some(row=>row.forced||row.obstacle)){
      for(const row of rows)if(row.moving){
        advanceContacts([row],dt);
        if(split&&++count%5===0)yield;
      }
      return;
    }
    let maxRate=1;
    for(const row of living){
      const load=row.options?.external;
      maxRate=Math.max(maxRate,speed(row.body.velocity)+(load?dt*speed(load):0));
    }
    const reach=2*dt*maxRate+.05;
    const parents=living.map((_,i)=>i);
    const root=i=>{while(parents[i]!==i)i=parents[i];return i;};
    for(let i=0;i<living.length;i++){
      if(split&&i&&i%12===0)yield;
      const a=living[i];
      for(let j=i+1;j<living.length;j++){
        const b=living[j],ar=a.extent+b.extent+reach;
        // A genuine forced collision can wake a previously ordinary actor
        // and send it into another body in the same step.
        if(Math.abs(a.start.x-b.start.x)<=ar&&Math.abs(a.start.y-b.start.y)<=ar)parents[root(j)]=root(i);
      }
    }
    const groups=new Map();
    for(const [i,row] of living.entries()){
      const id=root(i);
      if(!groups.has(id))groups.set(id,[]);
      groups.get(id).push(row);
    }
    for(const row of rows)if(row.u.dead&&row.moving)advanceContacts([row],dt);
    for(const group of groups.values())if(group.some(row=>row.moving)){
      advanceContacts(group,dt);
      if(split&&++count%5===0)yield;
    }
  }

  function advanceContacts(rows,dt){
    if(!rows.some(row=>row.moving&&!row.climbed))return;
    rows.sort((a,b)=>a.u.id<b.u.id?-1:a.u.id===b.u.id?0:1);
    let left=dt;
    let lastContacts=[];
    for(let event=0;event<12&&left>toiEpsilon;event++){
      let time=left;
      const contacts=[];
      function offer(at,entry){
        if(at<time-toiEpsilon)contacts.length=0;
        if(at<=time+toiEpsilon){time=Math.min(at,time);contacts.push(entry);}
      }
      for(const row of rows){
        row.plan=row.moving&&!row.climbed?planBody(row.body,row.prop,row.geometry,left,row.options):null;
        if(rows.length>1)row.accelSize=row.plan?speed(row.plan.accel):0;
        if(row.plan?.hit)offer(row.plan.toi,{a:row,hit:row.plan.hit,energyA:0,energyB:0});
      }
      for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
        const a=rows[i],b=rows[j];
        if(a.u.dead||b.u.dead||!a.plan&&!b.plan||!canPair(a,b))continue;
        const contact=pairContact(a,b,left);
        if(contact)offer(contact.time,{a,b,hit:{...contact.hit,kind:'actor'},energyA:0,energyB:0});
      }
      for(const row of rows)if(row.plan){
        advanceBodyPlan(row.body,row.plan,time);
        row.path+=speed(delta(row.body.position,row.plan.foot));
      }
      left-=time;
      if(!contacts.length)break;
      lastContacts=contacts;
      for(const {a,b,hit} of contacts)if(!b&&hit.normal.z>.1&&(hit.landable||hit.kind==='cliff'))
        motorContacts.set(a.u,tick);
      const at=motionSeconds-left;
      for(const c of contacts){
        c.beforeA=c.a.body.velocity;c.beforeB=c.b?.body.velocity;c.impulse=0;
        c.position=c.a.body.position;
      }
      for(const c of contacts){
        if(c.b)separatePair(c.a,c.b,c.hit);
      }
      for(let pass=0;pass<6;pass++){
        let changed=false;
        for(const contact of contacts){
          const {a,b,hit}=contact,normal=hit.normal;
          const includeMotor=b&&fixedPair(a,b);
          const incoming=a.body.velocity;
          const velocityA=b?pairVelocity(a,undefined,includeMotor):incoming;
          const velocityB=b&&pairVelocity(b,undefined,includeMotor);
          const response=b?contactImpulse(velocityA,velocityB,normal,a.prop.invMass,b.prop.invMass):
            staticBodyContact(a.body,a.prop,a.geometry,hit,
              {separate:pass===0,events:a.staticEvents??=[],at,position:contact.position});
          // Static projection may correct v without a new damage receipt.
          if(!response){
            if(a.body.velocity!==incoming)changed=true;
            continue;
          }
          changed=true;
          contact.energyA+=response.energyA;
          contact.energyB+=response.energyB;
          contact.speed=Math.max(contact.speed??0,response.speed);
          contact.impulse+=response.impulse;
          if(!b){
            contact.beforeA=incoming;
            contact.response=response;
            continue;
          }
          const incomingA=-dot(velocityA,normal),incomingB=dot(velocityB,normal);
          const cause=incomingA>=incomingB?(a.body.cause??b.body.cause):(b.body.cause??a.body.cause);
          for(const [row,velocity] of [[a,response.a],[b,response.b]]){
            if(!row.prop.invMass)continue;
            row.body.velocity=velocity;
            if(!includeMotor){
              // Only actual external motion is transferred. A driven body
              // hit by it takes the response on the next step without a
              // concurrent motor feeding the next pair contact.
              if(!row.forced)row.body.recoil=.16;
              row.forced=true;row.external=true;
              if(row.options&&!row.body.pull)row.options.intent=undefined;
            }
            delete row.body.driveFactor;
            row.pairContact=true;
            row.body.quiet=0;
            row.body.passive=false;
            row.moving=true;
            if(cause)row.body.cause=cause;
          }
        }
        if(!changed)break;
      }
      for(const {a,b,hit,energyA,energyB,speed,impulse,beforeA,beforeB,response} of contacts){
        const impact=speed&&impulse>0&&contactRecord(a,hit,beforeA,hit.normal,speed,impulse,energyA,at,b?.u.id,response);
        if(b&&impact)contactRecord(b,hit,beforeB,shift(point(0,0),hit.normal,-1),speed,impulse,energyB,at,a.u.id);
        if(b&&impact){
          // Only the struck body receives an attack transfer. Reactions on
          // the striking body and support corrections are not attacks.
          const struck=dot(beforeA,hit.normal)+dot(beforeB,hit.normal)<0?b:a;
          if(struck.prop.invMass&&struck.body.cause)transfer(struck.u,struck.body,struck.body.cause,impulse);
          engine.worldPairImpact?.(a.u,b.u,impact,Math.max(energyA,energyB));
        }
        if(!b&&speed){
          if(hit.normal.z<.25)C.gearWallContact(engine,a.u,hit.normal);
          if(hit.supporting&&hit.normal.z>.1){
            a.body.landing=true;
            if(!a.wasGrounded&&(!a.landingMotion||energyA>a.landingMotion.energy)){
              a.landingMotion=impact;
            }
          }
          if(impact)engine.worldBodyImpact?.(a.u,hit,impact.energy,impact);
        }
        damage(a.u,a.body,a.prop,energyA,hit);
        if(b)damage(b.u,b.body,b.prop,energyB,hit);
      }
    }
    if(left>toiEpsilon){
      const diagnostics=engine.hpxDiagnostics??={};
      diagnostics.residual=left;
      diagnostics.contacts=lastContacts.map(({a,b,hit})=>({actor:a.u.id,other:b?.u.id??hit.id,
        kind:hit.kind,normal:hit.normal,feature:hit.feature,overlap:hit.overlap,t:hit.t}));
    }
  }

  function stepEntrance(body,shape,prop,wish,dt){
    if(!world.movement?.bridgeEntrance)return false;
    const from=body.position;
    const base=body.ground??support(from.x,from.y,from.z+.01);
    if(!base||Math.abs(from.z-base.z)>.012)return false;
    const change=delta(wish,body.velocity),magnitude=Math.hypot(change.x,change.y);
    const force=Math.min(prop.accel*dt/magnitude,1);
    const v=point(body.velocity.x+(change.x*force||0),body.velocity.y+(change.y*force||0));
    const to=shift(from,v,dt),deck=world.movement.bridgeEntrance(base,to,shape.radius);
    if(!deck)return false;
    // A deliberate step crosses the board lip in two short sweeps. The
    // raised torso still has to clear the underside of overhead geometry.
    const raised={...from,z:deck.z+.002},at={x:to.x,y:to.y,z:raised.z};
    if(sweepActor(shape,from,raised)?.normal.z<-.05||sweepActor(shape,raised,at))return false;
    body.position=at;
    body.velocity={...v,z:-(v.x*deck.normal.x+v.y*deck.normal.y)/deck.normal.z};
    body.ground=deck;
    body.quiet=0;
    return true;
  }

  const jumpCost=u=>{
    const player=u.side===0&&!u.summoned&&!u.enthrall&&!u.honroAlly&&!u.honroCivilian&&!!partyIdentity(u);
    const canonical=.35*scale/(player?1.5:1);
    const rank=player?C.passiveRank(u,'SP03'):0;
    const reduction=Math.max(25,75-5*rank)/75;
    return C.gearJumpCost(engine.b,u,canonical*reduction);
  };
  const jumpReady=u=>!absent(u)&&!u.dead&&!u.airborne&&!u.equipmentState?.motion;
  // A walking body leaves the ground for a tick or more over a stair's corner or
  // down a slope. Its feet are still there for a jump while the floor is within
  // a stride; a leap, a blow or a drop past an edge has none.
  const foothold=u=>{
    const body=u.hpx;
    if(!body||body.ground)return body?.ground??null;
    if(u.jumping||u.summonFloating||body.recoil>0||body.pull||body.shift||body.passive||Math.abs(body.velocity.z)>2.5)return null;
    const p=body.position,floor=support(p.x,p.y,p.z+.04);
    return floor&&p.z-floor.z<=.42&&floor.normal.z>=.5?floor:null;
  };
  const canJump=u=>jumpReady(u)&&u.moveLeft>=jumpCost(u)&&!!foothold(u)&&canJumpBody(u.hpx.ground?u.hpx:{ground:foothold(u)},profile(u));
  function jump(u,edge) {
    if(!jumpReady(u))return false;
    const body=get(u),prop=profile(u);
    const cost=engine.flow?0:jumpCost(u)+(edge?.stride??0);
    if(u.moveLeft<cost)return false;
    const lost=!body.ground;
    if(lost)body.ground=foothold(u);
    if(!jumpBody(body,prop)){if(lost)body.ground=null;return false;}
    delete body.step;
    const receipt=motion(u);
    receipt.airAt=motionSeconds;delete receipt.fallAt;delete receipt.land;
    receipt.jumpCause=body.cause;
    receipt.jump=record(u,'takeoff',{position:freezePoint(body.position),voluntary:true});
    saveMotion(u);
    if(edge){
      body.velocity={...body.velocity,x:edge.x,y:edge.y};
      engine.face(u,edge.x,edge.y);
    }
    u.moveLeft-=cost;
    u.jumping=true;
    u.landing=0;
    if(!engine.flow&&C.equipmentActor(u))C.gearState(u).jumpCycle=C.gearCycle(engine.b);
    delete u.platformDrop;
    delete u.moveTarget;
    if(!edge)delete u.tvPath;
    engine.emit('sound',{name:'jump'});
    engine.emit('save');
    return true;
  }

  function safeHop(u,goal){
    if(!world.movement||u.dead||u.fixed||u.summonFloating||flightActive(u))return null;
    const body=get(u),from=body.position,prop=profile(u);
    if(!body.ground||body.recoil>0||!prop.height)return null;
    const q=world.cte?world.toWorldXY(goal.x,goal.y):engine.combat3d.toWorld(goal.x,goal.y);
    const dist=Math.hypot(q.x-from.x,q.y-from.y);
    if(dist>1.7)return null;
    const exact=world.cte?.terrainBodyIds?.length&&Number.isFinite(goal.z);
    const floor=world.movement.surfaceAt(q.x,q.y,exact?Math.min(from.z+.65,goal.z+.025):from.z+.65,goal.surfaceId);
    if(!floor||exact&&Math.abs(floor.z-goal.z)>.025||isDeep(floor)||routeHazard(u,from)(floor))return null;
    const rise=floor.z-from.z;
    const shape=engine.actorShape(u,from);
    if(rise<.12||rise>prop.height*.62||dist<shape.radius)return null;
    const vertical=Math.sqrt(2*HPX_GRAVITY*prop.height);
    const time=(vertical+Math.sqrt(vertical**2-2*HPX_GRAVITY*rise))/HPX_GRAVITY;
    const velocity=point((q.x-from.x)/time,(q.y-from.y)/time,vertical);
    // The horizontal takeoff impulse is bounded by the actor's own drive and grip.
    const [traction]=frictionAt(body.ground,prop.grip);
    const change=Math.hypot(velocity.x-body.velocity.x,velocity.y-body.velocity.y);
    if(change>Math.min(prop.accel,traction*HPX_GRAVITY)*.25)return null;
    const actors=engine.b.units.filter(v=>v!==u&&!v.dead&&!absent(v)).map(v=>engine.actorShape(v,get(v).position));
    const count=Math.ceil(time/(engine.simulationStep??1/30));
    const geometry={support,contactMaterial:wetContact};
    let previous=from,landingHit,landingTime=time;
    for(let i=1;i<=count;i++){
      const t=time*i/count,next=shift(shift(from,velocity,t),point(0,0,-HPX_GRAVITY),t*t*.5);
      const hit=sweepActor(shape,previous,next);
      if(hit&&(i!==count||hit.normal.z<.5||hit.surfaceId!==floor.surfaceId))return null;
      if(hit){
        landingHit=hit;
        landingTime=time*(i-1+hit.t)/count;
      }
      if(actors.some(other=>sweepCapsule(shift(previous,point(0,0,shape.radius)),
        shift(next,point(0,0,shape.radius)),other,shape.radius)||
        sweepCapsule(shift(previous,point(0,0,shape.high-from.z)),
          shift(next,point(0,0,shape.high-from.z)),other,shape.radius)))return null;
      previous=next;
    }
    // A segment can finish exactly on the verified finite destination.
    const contact=landingHit??{...floor,supporting:true};
    const at=landingHit??floor;
    const surface=impactSupport(geometry,at,contact);
    const incoming=shift(velocity,point(0,0,-HPX_GRAVITY),landingTime);
    const outgoing=supportContactImpulse(incoming,contact,prop,surface)?.a??incoming;
    const [,kinetic]=frictionAt(surface??wetContact(floor),prop.grip);
    const rate=Math.hypot(outgoing.x,outgoing.y),stop=rate**2/(2*HPX_GRAVITY*kinetic);
    const stride=(dist+stop)*scale;
    if(u.moveLeft<jumpCost(u)+stride)return null;
    const end=shift(at,outgoing,stop/(rate||1)),land=support(end.x,end.y,at.z+.12);
    if(!land||land.surfaceId!==floor.surfaceId||Math.abs(land.z-at.z)>.12||isDeep(land))return null;
    if(sweepActor(shape,shift(at,point(0,0,.04)),shift(land,point(0,0,.04)))||
      !world.movement.canStand(land,shape.radius,undefined,true,undefined,false,
        {bodyHeight:shape.high-from.z+shape.radius,bodyRadius:shape.radius}))return null;
    return {...toLegacy(floor,floor),hpxJump:{x:velocity.x,y:velocity.y,stride}};
  }

  function bodyBusy(u) {
    if(absent(u))return false;
    if(u.equipmentState?.motion||u.airborne)return true;
    const b=u.hpx;
    if(!b||b.removed)return false;
    if(b.pull||b.shift)return true;
    if(b.step)return true;
    const deciding=engine.b.phase==='enemy'&&(engine.enemyDeciding?.(u)??u.id===engine.b.active)||
      engine.b.phase==='ally'&&engine.groupAction?.(u)?.state==='ready';
    if(deciding&&b.locomoting&&b.recoil===0&&!b.cause&&(b.ground||b.target&&!u.dead))return false;
    // A rounded body probe can carry load on a hillside while the root sole
    // is between triangles. Let that actor keep steering out of contact.
    // Contacts can alternate across adjacent ticks at a rounded edge. Keep
    // the motor available through that gap, but yield to an actual fall.
    const sinceContact=tick-(motorContacts.get(u)??-Infinity);
    if(deciding&&!u.dead&&!u.jumping&&!b.cause&&!b.pull&&!b.shift&&b.recoil===0&&
      (sinceContact<=2&&b.velocity.z>-.45||
        b.ground&&(b.stalled??0)>=.5&&speed(b.velocity)<.45))return false;
    if(b.quiet>=.25||b.passive||!profile(u).invMass)return false;
    return !b.ground&&(u.dead||!b.target||speed(delta(b.position,b.target))>.04)||speed(b.velocity)>.001;
  }
  const busy=()=>engine.b.units.some(bodyBusy);

  function pull(u,at,attack,owner){
    if(absent(u)||!profile(u).invMass)return false;
    const body=get(u);
    body.pull={at,attack,owner,left:.65};
    body.quiet=0;
    return true;
  }

  function shiftTo(u,goal){
    const body=get(u),property=profile(u);
    if(!body.ground||!property.invMass||!goal)return false;
    const distance=speed(delta(goal,body.position));
    if(distance<.012)return false;
    const rate=Math.max(1,Math.min(3.4,u.walkSpeed/scale));
    body.shift={goal,speed:rate,left:distance/rate+.42};
    body.quiet=0;
    return true;
  }

  function safeDrop(u,goal){
    if(!world.movement||u.dead||u.fixed||u.summonFloating||flightActive(u))return null;
    const body=get(u),from=body.position,shape=engine.actorShape(u,from);
    if(!body.ground)return null;
    const q=world.cte?world.toWorldXY(goal.x,goal.y):engine.combat3d.toWorld(goal.x,goal.y);
    const exact=world.cte?.terrainBodyIds?.length&&Number.isFinite(goal.z);
    const distance=Math.hypot(q.x-from.x,q.y-from.y);
    if(distance>2||distance<shape.radius)return null;
    const floor=world.movement.surfaceAt(q.x,q.y,exact?Math.min(from.z-.06,goal.z+.025):from.z-.06,goal.surfaceId);
    const drop=from.z-(floor?.z??-Infinity);
    if(!floor||exact&&Math.abs(floor.z-goal.z)>.025||drop<.12||drop>1.25||isDeep(floor))return null;
    const terrain={...floor,z:from.z};
    if(sweepActor(shape,from,terrain))return null;
    if(sweepActor(shape,terrain,{...floor,z:floor.z+.025}))return null;
    const reach=shape.radius+.18;
    for(const [x,y] of [[0,0],[reach,0],[-reach,0],[0,reach],[0,-reach]]){
      const patch=support(q.x+x,q.y+y,floor.z+.12);
      if(!patch||patch.surfaceId!==floor.surfaceId||Math.abs(patch.z-floor.z)>.10||isDeep(patch))return null;
    }
    if(engine.b.units.some(v=>v!==u&&!v.dead&&!absent(v)&&
      Math.abs(get(v).position.z-floor.z)<.75&&Math.hypot(get(v).position.x-q.x,get(v).position.y-q.y)<reach+.30))return null;
    return toLegacy(floor,floor);
  }

  function rushContact(owner,target,velocity,normal,cause,at){
    if(absent(target)||owner===target)return null;
    const a=get(owner),b=get(target),pa=profile(owner),pb=profile(target);
    const response=contactImpulse(velocity,b.velocity,normal,pa.invMass,pb.invMass);
    if(!response)return null;
    const incoming=b.velocity,hit={kind:'actor',normal,point:at??b.position};
    a.velocity=response.a;
    a.quiet=0;
    if(pb.invMass){
      b.velocity=response.b;
      b.quiet=0;
      b.recoil=.16;
      b.cause=cause;
      transfer(target,b,cause,response.impulse);
      contactRecord({u:target,body:b},hit,incoming,shift(point(0,0),normal,-1),
        response.speed,response.impulse,response.energyB,motionSeconds,owner.id);
      damage(target,b,pb,response.energyB,{kind:'actor',normal});
    }
    const pair=contactRecord({u:owner,body:a},hit,velocity,normal,response.speed,response.impulse,response.energyA,motionSeconds,target.id);
    if(pair&&response.impulse>0)engine.worldPairImpact?.(owner,target,pair,Math.max(response.energyA,response.energyB));
    damage(owner,a,pa,response.energyA,{kind:'actor',normal});
    return response.a;
  }

  function rushPose(u,position){
    const body=get(u);
    delete body.driveFactor;
    const cast=engine.b.projectiles.find(p=>!p.dead&&p.body&&p.owner===u.id&&rushSkills.has(p.skill));
    if(cast)body.rushGrip={skill:cast.skill,shot:cast.shot,phase:'flight'};
    body.position=point(position.x,position.y,position.z);
    body.velocity=point(position.vx,position.vy,position.vz);
    if(!body.rush)record(u,'takeoff',{position:freezePoint(body.position),rush:true});
    body.ground=null;body.rush=true;body.quiet=0;
    write(u,body);
  }

  function landRush(u,position,velocity,hit,cause){
    const body=get(u),floor=support(position.x,position.y,position.z+.006);
    delete body.driveFactor;
    if(cause&&rushSkills.has(cause.skill)&&!u.dead)body.rushGrip={skill:cause.skill,shot:cause.shot,phase:'recovery'};
    else delete body.rushGrip;
    const prop=profile(u);
    body.position={...position};
    body.ground=floor&&Math.abs(floor.z-position.z)<.007?floor:null;
    const contact=hit??body.ground;
    const surface=hit&&impactSupport({support,contactMaterial:wetContact},position,hit);
    const impulse=contact&&supportContactImpulse(velocity,contact,prop,surface);
    body.velocity=impulse?.a??velocity;
    if(cause)body.cause=cause;
    body.quiet=0;
    delete body.rush;
    write(u,body);
    if(impulse){
      const impact=contactRecord({u,body},contact,velocity,contact.normal,impulse.speed,impulse.impulse,impulse.energyA,motionSeconds,undefined,impulse);
      if(body.ground){motion(u).land=impact;saveMotion(u);}
      engine.worldBodyImpact?.(u,contact,impact.energy,impact);
      damage(u,body,prop,impulse.energyA,contact,true);
    }else if(body.ground&&cause&&rushSkills.has(cause.skill)){
      record(u,'land',{point:freezePoint(position),normal:freezePoint(body.ground.normal),energy:0,cause});
    }
  }

  function merge(u,parts){
    const state=get(u);
    let mass=0,momentum=point(0,0);
    for(const part of parts){
      const prop=profile(part);
      if(!prop.invMass)continue;
      mass+=prop.mass;
      momentum=shift(momentum,get(part).velocity,prop.mass);
    }
    if(!mass)return;
    state.mergedMass=mass;
    state.velocity=shift(point(0,0),momentum,1/mass);
    state.quiet=0;
  }

  function split(u,parts){
    const primary=get(u),velocity=primary.velocity;
    delete primary.mergedMass;
    for(const part of parts){
      const state=get(part);
      state.velocity={...velocity};
      state.quiet=0;
    }
  }

  return {get,place,addWind,flyTo,tide,advance,advanceSteps,jump,canJump,jumpCost,canOrderMotion,orderMotion,busy,bodyBusy,profile,motionState,routeHazard,pull,shiftTo,safeDrop,safeHop,sweepActor,rushContact,rushPose,landRush,merge,split,
    cancelMotion(u){
      intent.delete(u.id);
      delete u.tvPath;
      const body=u.hpx;
      if(body)body.locomoting=false;
    },
    action(u,marker){
      if(u.hpx?.rushGrip&&!rushSkills.has(marker.skill))delete u.hpx.rushGrip;
      record(u,'action',marker);
    },
    impulse(u,j,cause){
      if(absent(u)||speed(j)===0)return;
      if(u.equipmentState){delete u.equipmentState.motion;delete u.equipmentState.landingRetreat;}
      const body=get(u),before=body.velocity;
      if(u.dead&&body.deathPosePending){
        body.deathPose=deathPose(u,body,j);
        delete body.deathPosePending;
      }
      delete body.step;
      applyBodyImpulse(body,profile(u),j,cause);
      if(body.velocity!==before){
        transfer(u,body,cause,speed(j));
        const receipt=motionEvents.get(u)??{};
        delete receipt.jump;
        receipt.forceAt=motionSeconds;
        motionEvents.set(u,receipt);
        record(u,'impulse',{vector:freezePoint(j),before:freezePoint(before),after:freezePoint(body.velocity),
          owner:cause?.owner,skill:cause?.skill,shot:cause?.shot});
        return true;
      }
      return false;
    }};
}
