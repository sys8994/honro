import {openStep} from './gait-reach.mjs';
import {HPX_GRAVITY} from './hpx-parameters.mjs';
import {casterDefault,casterDraw,casterMarker} from './caster-motion.mjs';
import {poseOf} from './actors.mjs';
import {center} from './terrain.mjs';
import {actorBaseScale,actorIdentity,corpseHeading} from './actor-geometry.mjs';
import {hwigyeomPose} from './hwigyeom-motion.mjs';
import {personalDelay,stanceClip} from './resting-stance.mjs';

const kinds={archer:'seolo',mage:'damheo',knight:'hwigyeom',occultist:'sodan'};
const speed={seolo:2.71,damheo:2.45,hwigyeom:2.70,sodan:2.68};
// A full two-step cycle measured from the individual GLB foot excursion.
const partyStride={seolo:1.46,damheo:1.72,hwigyeom:1.78,sodan:1.74};
const patternClips={release:'Attack',merge:'Attack',link:'Attack',recover:'Recover'};
// Exact for a value already in [0,1): sampling a held frame again must return the same phase.
const wrap=value=>value>=0&&value<1?value:((value%1)+1)%1;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const phaseDelta=(from,to)=>wrap(to-from+.5)-.5;
const turnDelta=(from,to)=>phaseDelta(from/(2*Math.PI),to/(2*Math.PI))*2*Math.PI;
const groundedPoses=new Set(['idle','walk']);
export const isGaitClip=clip=>clip==='Walk'||clip==='Run';
const isStopClip=clip=>clip?.startsWith('Stop')||clip?.startsWith('RunStop');

const minVerticalSpeed=.12,hardLandingSpeed=4.5;
export const yaw=bearing=>{
  const theta=bearing*Math.PI/4,x=Math.sin(theta),y=2*Math.cos(theta);
  return Math.atan2(y-x,y+x);
};
export const playable=new Set(Object.values(kinds));
export function kindOf(u){
  return actorIdentity(u).model;
}
export function visualHeading(u,warning,motion,fallback,time){
  if(u.dead)return corpseHeading(u,time);
  if(warning?.move==='tremor')return u.tvHeading??{x:warning.direction,y:0};
  if(warning?.impact&&warning.origin)return {x:warning.impact.x-warning.origin.x,y:warning.impact.y-warning.origin.y};
  return motion?.heading??u.tvHeading??{x:fallback,y:0};
}

const stepTouch=1.5; // m/s into the surface
const smallDrop=.04; // of the body's own jump
// Quick in, slow out.
const flinchShape=phase=>clamp(phase/.22,0,1)*(1-clamp((phase-.3)/.7,0,1)**2);
const wounded=.6; // least share of a wounding blow the body shows
const jammed=.12; // m/s
// Use the actual velocity transfer, including collisions that stopped the
// body. Support impulses are consumed by the landing pose, never as hits.
function latestLoad(hpx,time){
  const {impact,impulse,land,jump,placement}=hpx;
  // A blow lifts the feet a finger's breadth; coming down again does not end it.
  const landed=land&&!(land.energy<=smallDrop*HPX_GRAVITY*(hpx.jumpHeight||1))?land.sequence:0;
  const since=Math.max(landed??0,jump?.sequence??0,placement?.sequence??0);
  const support=impact&&!impact.other&&impact.normal?.z>0&&hpx.ground?.surfaceId===impact.surfaceId;
  // Its own foot meeting the ground is a step, not a blow.
  const step=impact&&!impact.other&&!impact.cause&&!hpx.forced&&impact.speed<stepTouch;
  const event=impact&&!support&&!step&&impact.at<=time&&impact.sequence>(impulse?.sequence??0)?impact:impulse;
  if(!event?.before||!event.after||event.sequence<=since||event.at>time)return;
  return event;
}

function physicalPose(u,state,clips,action,world,authoredPhysics=false){
  const hpx=world?.hpx;
  if(!hpx||hpx.carried||hpx.rush&&!u.dead){state.clip=null;return null;}
  const {jump,land,airborne,velocity,ground}=hpx;
  const time=world.time??hpx.time,yaw=world.yaw;
  let clip,at,balance,blend,load,landingContact=false,duration,hard=0,weight=1;
  if(u.dead&&clips.Death){
    const saved=u.hpx?.deathPose;
    const death=hpx.death??(Number.isFinite(saved?.at)?saved:null);
    if(!death&&ground&&hpx.sleep){
      state.deathAt=time-clips.Death;state.deathPhase=1;
      return {clip:'Death',phase:1,footContact:false};
    }
    state.deathAt??=death?.at??time;
    if(death&&!death.onGround)state.airDeathAt??=death.at;
    state.deathPhase??=0;
    if(airborne&&saved?.landedAt===undefined){
      state.airDeathAt??=state.deathAt;
      state.downAt=null;
      state.deathPhase=Math.max(state.deathPhase,Math.min(.27,(time-state.airDeathAt)/clips.Death));
    }else if(ground||saved?.landedAt!==undefined){
      const fromAir=state.airDeathAt!==undefined;
      state.downAt??=saved?.landedAt??(fromAir&&land?.at>=state.airDeathAt?land.at:fromAir?time:state.deathAt);
      const carried=fromAir?Math.min(.27,(state.downAt-state.airDeathAt)/clips.Death):0;
      const progress=carried+Math.max(0,time-state.downAt)/clips.Death;
      state.deathPhase=Math.max(state.deathPhase,Math.min(1,progress));
    }
    return {clip:'Death',phase:state.deathPhase,footContact:false};
  }
  const hit=latestLoad(hpx,hpx.time);
  const stagger=clips.Stagger?'Stagger':'Hurt';
  // One blow is one reaction, though it lifts the body and sets it down.
  if(hit&&state.blow!==hit.sequence){state.blow=hit.sequence;state.reaction=airborne?'Hurt':stagger;state.wound=false;}
  // Harm that moves nothing (a cut, a bite, a curse) has no impulse to answer.
  const hurt=u.hurt??0;
  if(state.hurt!==undefined&&hurt>state.hurt+.05)state.woundAt=time;
  state.hurt=hurt;
  if(hurt>0)state.wound=true;
  const busy=action||u.beastAction||u.honroMonsterWindup||u.enemyEffectCast||u.meleeAction||hpx.locomoting;
  const flinch=!busy&&clips.Hurt&&time>=state.woundAt&&time-state.woundAt<clips.Hurt;
  const reaction=state.reaction??stagger;
  // g*h is the specific work of the actor's own jump. It normalizes the
  // visual blend only. The body already owns grounding, slip and takeoff.
  const work=HPX_GRAVITY*(hpx.jumpHeight||1);
  if(hit&&time-hit.at<clips[reaction]&&!action?.castContact&&(!hpx.locomoting||hpx.forced||hpx.flying)){
    const {before,after}=hit;
    load={x:after.x-before.x,y:after.y-before.y,z:after.z-before.z};
    clip=reaction;at=hit.at;
  }else if(flinch&&(ground||hpx.flying)){
    // Nothing tells its direction: the body folds over the wound where it stands.
    const phase=(time-state.woundAt)/clips.Hurt,bend=flinchShape(phase);
    state.clip='Hurt';state.at=state.woundAt;
    return {clip:'Hurt',phase,footContact:false,receipt:`wound:${state.woundAt}`,
      // A beast's own clip already throws the whole body.
      ...(clips.Stagger?{balance:{torso:[.26*bend,.10*bend,0],head:[.14*bend,-.08*bend,0]},compression:.07*bend}:null)};
  }else if(hpx.flying){
    state.clip=null;return null;
  }else if(airborne){
    const voluntary=!hpx.forced&&!!(jump||hpx.legacyVoluntary);
    if(voluntary&&velocity.z>=0){
      const starting=jump&&time-jump.at<clips.JumpStart;
      clip=starting?'JumpStart':'AirLoop';
      if(jump)at=jump.at+(starting?0:clips.JumpStart??0);
    }else{
      clip='Fall';
      // Over the top of a jump the fall begins now, not when the feet left.
      at=hpx.fallAt??(jump?undefined:hpx.airAt);
    }
    clip=clips[clip]?clip:'Idle';
  }else if(ground&&!action?.launch){
    if(land?.energy>0&&hpx.time>=land.at&&land.sequence>(hpx.placement?.sequence??0)&&
      !hpx.locomoting&&state.ranFrom!==land.sequence&&clips.LandSoft){
      const ratio=land.energy/work;
      // A few centimetres are the end of a step; no knee bends for them.
      if(ratio>smallDrop){
      hard=clips.LandHard?clamp(ratio-1,0,1):0;
      duration=clips.LandSoft+hard*((clips.LandHard??clips.LandSoft)-clips.LandSoft);
      if(time-land.at<duration){
        at=land.at;landingContact=true;weight=Math.min(1,ratio);
        clip=hard>.5?'LandHard':'LandSoft';
        if(weight<1)blend={name:'Idle',phase:wrap(time/clips.Idle),amount:1-weight};
        else if(hard>0&&hard<1)blend={name:hard>.5?'LandSoft':'LandHard',amount:hard>.5?1-hard:hard};
      }
      }
    }
    // HPX reports paid gait and controlled braking separately from sliding.
    if(!clip&&clips.Brace&&hpx.slip){
      clip='Brace';load=hpx.tangent??velocity;
    }
  }
  // Whoever ran on from a landing, or was struck in it, has done with it.
  if(ground&&land&&(hpx.locomoting||clip===reaction))state.ranFrom=land.sequence;
  if(!clip||!clips[clip]){state.clip=null;return null;}
  if(clip!==state.clip||at!==undefined){state.at=at??time;state.clip=clip;}
  let phase=Math.max(0,time-state.at)/(duration??clips[clip]),compression=0;
  if(load){
    const speed=Math.hypot(load.x,load.y,load.z);
    // A bite can wound without pushing. The body still flinches from it.
    const strength=Math.max(speed/Math.hypot(speed,Math.sqrt(work)),state.wound&&clip!=='Brace'?wounded:0);
    const decay=clip==='Brace'?1:1-clamp(phase,0,1)**2;
    const x=Math.cos(yaw??0)*load.x-Math.sin(yaw??0)*load.y;
    const z=Math.sin(yaw??0)*load.x+Math.cos(yaw??0)*load.y;
    // Keep some of the unstruck stance for glancing loads. The authored
    // knockback already leans back, so let that pose lead on rearward travel.
    const direction=clip==='Stagger'&&speed ? .55-.32*z/speed : clip==='Brace'?.65:1;
    const base=airborne&&clips.Fall?'Fall':'Idle';
    blend={name:base,phase:base==='Idle'?wrap(time/clips.Idle):clamp(phase,0,1),amount:1-strength*direction};
    // Follow the impulse on impact. Brace counters a sustained slide.
    const gain=strength*decay*(clip==='Brace'?-.65:clamp(phase*10,0,1))/(speed||1);
    const pitch=z*gain*(z>0?.46:.29);
    balance={torso:[pitch,0,-x*gain*.36],head:[-pitch*.38,0,x*gain*.14]};
  }
  if(clip==='JumpStart'||clip==='AirLoop'||clip==='Fall'){
    const push=clip==='JumpStart'?clamp(phase/.60,0,1):0;
    const pitch=clip==='JumpStart'?.23-.12*push:
      clip==='AirLoop'?.13:Math.max(0,1-phase*.75)*.11;
    const reach=clip==='JumpStart'?.42*push:clip==='AirLoop'?.37:Math.max(0,1-phase*.5)*.27;
    balance={torso:[pitch,0,0],head:[-pitch*.45,0,0],rightArm:[-reach,0,.10*reach],
      rightElbow:[-.42*reach,0,0]};
    if(clip==='JumpStart'){
      // Accept HPX takeoff immediately and use the authored push sooner. The
      // first frames extend out of a flexed hip rather than the prior idle.
      compression=.23*Math.max(0,1-2.6*phase);
      phase=.18+.82*phase;
    }
  }else if(landingContact){
    const p=clamp(phase,0,1);
    const load=weight*clamp(p/.20,0,1)*clamp((.80-p)/.46,0,1);
    compression=load*(.22+.02*hard);
    balance={torso:[load*.26,0,0],head:[-load*.10,0,0],rightArm:[-load*.28,0,-load*.045],
      rightElbow:[-load*.21,0,0]};
  }
  // Hold the counterbalance while sliding. A forced loop used to jump
  // directly from the recovery back to the acquisition key.
  return {clip,phase:clip==='AirLoop'?wrap(phase):Math.min(1,phase),footContact:false,blend,
    receipt:load&&at!==undefined?hit?.sequence:undefined,
    soleFit:clip==='Brace'||landingContact,balance:authoredPhysics&&!load?null:balance,
    compression:authoredPhysics?0:compression};
}

export class ActorMotion {
  constructor(manifest){
    this.manifest=manifest;
    this.playerState=new Map();
    this.launches=new Map();
    this.motions=new WeakMap();
  }

  locomotion(kind){
    const authored=this.manifest[kind].locomotion;
    return authored?.version===1&&authored.strideM>0&&authored.start?.travelM>0&&
      Number.isFinite(authored.start.walkPhase)?authored:null;
  }

  strideMeters(kind){return this.locomotion(kind)?.strideM??partyStride[kind]??this.manifest[kind].strideM??1.2;}

  groundedPose(u,state,authored,clips,wanted,motion,seconds,travel,world,yaw){
    // A render stall does not advance a stopped or turning actor past the
    // HPX time that the camera will show when the next frame arrives.
    seconds=world?.clock??world?.time??world?.hpx?.time??seconds;
    const dt=seconds-(state.seconds??seconds),height=world?.atWorld?.z;
    const airborne=!world?.hpx&&!!u.airborne,enteredAir=airborne&&!state.airborne;
    const priorVelocity=state.verticalVelocity;
    const sampled=state.airborne&&airborne&&dt>.001&&dt<.15&&Number.isFinite(height)&&
      Number.isFinite(state.height)?(height-state.height)/dt:undefined;
    const verticalVelocity=Number.isFinite(world?.verticalVelocity)?world.verticalVelocity:sampled;
    const falling=verticalVelocity<-minVerticalSpeed;
    // Existing landing and descent signals distinguish contact from air-state resets.
    const landed=!airborne&&state.airborne&&u.landing>0&&priorVelocity<-minVerticalSpeed;
    Object.assign(state,{seconds,height,airborne,verticalVelocity});
    if(travel>0&&wanted==='walk')state.travelAt=seconds;
    // Use paid HPX travel on its own tick clock. The smoother and hysteresis
    // select a presentation cycle and never feed back into locomotion.
    const gaitClock=seconds;
    if(gaitClock>(state.gaitClock??-Infinity)){
      const span=Math.min(.15,gaitClock-(state.gaitClock??gaitClock));
      if(span>0){
        const observed=travel/Math.max(span,1e-6);
        state.pace=observed;
        state.speed=(state.speed??0)+(observed-(state.speed??0))*(1-Math.exp(-span/.085));
      }
      state.gaitClock=gaitClock;
    }
    if(motion||!groundedPoses.has(wanted)){
      state.clip=null;
      state.facing=yaw;
      return null;
    }

    let phase;
    const enter=clip=>{state.clip=clip;state.at=seconds;};
    const elapsed=()=>seconds-state.at;
    if(airborne){
      if(enteredAir&&u.jumping&&verticalVelocity>minVerticalSpeed&&clips.JumpStart)enter('JumpStart');
      if(state.clip!=='JumpStart'||elapsed()>=clips.JumpStart||falling){
        const clip=(falling&&clips.Fall?'Fall':null)??(clips.AirLoop?'AirLoop':clips.Fall?'Fall':'Idle');
        if(state.clip!==clip)enter(clip);
      }
      state.facing=yaw;
      phase=state.clip==='AirLoop'||state.clip==='Idle'?wrap(elapsed()/clips[state.clip]):clamp(elapsed()/clips[state.clip],0,1);
      return {clip:state.clip,phase};
    }

    if(landed){
      // Screen presentation only. Impact speed comes from the existing body flight.
      const clip=(priorVelocity<=-hardLandingSpeed&&clips.LandHard?'LandHard':null)??(clips.LandSoft?'LandSoft':clips.LandHard?'LandHard':null);
      if(clip)enter(clip);
    }
    const landing=state.clip==='LandSoft'||state.clip==='LandHard';
    // Pushing on at a wall pays a millimetre now and then. That is standing.
    const walking=wanted==='walk'&&!(world?.hpx&&state.speed<jammed)&&(travel>0||seconds-(state.travelAt??-Infinity)<.075);
    if(landing&&elapsed()<clips[state.clip]&&!walking){
      phase=elapsed()/clips[state.clip];
    }else if(walking){
      const fast=authored.run&&clips.Run;
      if(isGaitClip(state.clip)){
        const cycle=state.clip==='Run'?authored.run:authored;
        const next=state.walkPhase+travel/cycle.strideM;
        // Both cycles acquire the same foot at phases 0 and .5.
        // Switch at that acquisition and carry the remainder in metres.
        const running=state.clip==='Run';
        const change=fast&&(running?state.speed<authored.run.exitMps:state.speed>authored.run.enterMps);
        if(change&&Math.floor(next*2)>Math.floor(state.walkPhase*2)){
          const seam=(Math.floor(state.walkPhase*2)+1)/2;
          const remainder=Math.max(0,(next-seam)*cycle.strideM);
          enter(running?'Walk':'Run');
          state.walkPhase=wrap(seam+remainder/(running?authored.strideM:authored.run.strideM));
        }else state.walkPhase=wrap(next);
      }else if(isStopClip(state.clip)&&elapsed()<clips[state.clip]){
        enter(state.stopFrom??'Walk');
        const stride=state.clip==='Run'?authored.run.strideM:authored.strideM;
        state.walkPhase=wrap(state.walkPhase+travel/stride);
      }else{
        if(state.clip!=='Start'){
          enter('Start');
          state.startDistance=0;
        }
        state.startDistance+=travel;
        phase=clamp(state.startDistance/authored.start.travelM,0,1);
        state.walkPhase=authored.start.walkPhase*phase;
        // The walking start covers its authored distance. A body that HPX
        // already moves at running pace joins Run on the same foot instead
        // of replaying the first step and a quarter walk cycle several
        // times faster than authored.
        if(fast&&state.pace>authored.run.enterMps&&phase<1&&clips.Start)enter('Run');
        else if(phase===1||!clips.Start){
          enter('Walk');
          state.walkPhase=wrap(authored.start.walkPhase+Math.max(0,state.startDistance-authored.start.travelM)/authored.strideM);
        }
      }
      if(isGaitClip(state.clip))phase=state.walkPhase;
    }else{
      if(isGaitClip(state.clip)||state.clip==='Start'){
        state.stopFrom=state.clip==='Run'?'Run':'Walk';
        const stops=state.clip==='Run'?authored.run?.stops:authored.stops;
        const stop=stops?.reduce((nearest,candidate)=>{
          if(!clips[candidate.clip])return nearest;
          return !nearest||Math.abs(phaseDelta(candidate.walkPhase,state.walkPhase))<
            Math.abs(phaseDelta(nearest.walkPhase,state.walkPhase))?candidate:nearest;
        },null);
        enter(stop?.clip??(clips.Stop?'Stop':'Idle'));
      }
      if(isStopClip(state.clip)&&elapsed()<clips[state.clip]){
        phase=elapsed()/clips[state.clip];
      }else{
        if(state.facing===undefined)state.facing=yaw;
        if(state.turnClip&&state.clip===state.turnClip&&elapsed()>=clips[state.turnClip]){
          state.facing=state.turnTo;
          enter('Idle');
        }
        const arc=turnDelta(state.facing,yaw);
        const turn=arc<0?(authored.turn?.left??'TurnLeft'):(authored.turn?.right??'TurnRight');
        if((!state.turnClip||state.clip!==state.turnClip)&&wanted!=='walk'&&Math.abs(arc)>.49&&(clips[turn]||clips.Turn)){
          state.turnClip=clips[turn]?turn:'Turn';
          state.turnFrom=state.facing;
          state.turnTo=state.facing+arc;
          enter(state.turnClip);
        }
        if(state.turnClip&&state.clip===state.turnClip){
          phase=clamp(elapsed()/clips[state.clip],0,1);
          state.facing=state.turnFrom+(state.turnTo-state.turnFrom)*phase*phase*(3-2*phase);
          return {clip:state.clip,phase,visualYaw:state.facing,footContact:true};
        }
        if(state.clip!=='Idle')enter('Idle');
        phase=wrap(elapsed()/clips.Idle);
      }
    }
    state.facing??=yaw;
    const maxTurn=Math.min(Math.max(dt,0),.1)*16;
    state.facing+=clamp(turnDelta(state.facing,yaw),-maxTurn,maxTurn);
    return {clip:state.clip,phase,visualYaw:state.facing,footContact:true};
  }

  recordMotion(scene,event,seconds=scene.motionTime??0){
    const launch=event.type==='topviewActorLaunch';
    const name=launch||event.executed?'Attack':patternClips[event.phase];
    if(!name)return;
    let signals=this.motions.get(scene);
    if(!signals){signals=new Map();this.motions.set(scene,signals);}
    const actor=scene.lastEngine?.unit(event.id),foot=actor&&center(actor);
    const identity=actor&&actorIdentity(actor,scene.lastEngine.b?.honroStage);
    const cast=identity&&casterMarker(identity.model,identity.geometry,event.skill);
    const light=identity&&this.manifest[identity.model]?.lightHumanoid;
    const projectile=identity?.model==='seolo'||cast||light?event.projectile:null;
    const heading=projectile&&Math.hypot(projectile.vx,projectile.vy)>1e-6?{x:projectile.vx,y:projectile.vy}:
      cast&&Number.isFinite(event.angle)?{x:Math.cos(-event.angle*Math.PI/180),y:Math.sin(-event.angle*Math.PI/180)}:
      foot&&Number.isFinite(event.x)&&Number.isFinite(event.y)?{x:event.x-foot.x,y:event.y-foot.y}:null;
    signals.set(event.id,{name,heading,launch,projectile,cast,executed:event.executed,at:seconds,
      wail:identity?.model==='mourner'&&(event.skill==='HMO01'||event.phase==='link'),
      cancel:light&&name==='Recover'&&!event.executed,
      physicsAt:scene.lastEngine?.b?.hpxClock?.time});
  }

  // World context is presentation-only: root heading, engine XYZ foot position and
  // vertical velocity (m/s) from an existing airborne body flight when available.
  // Its `clock` runs on through a talk, `time` is the battle's own.
  player(u,kind,projection,seconds,charging,active,motion,unitsPerMeter=0,world){
    seconds=world?.clock??world?.time??seconds;
    const hpx=world?.hpx,clips=this.manifest[kind].clips;
    const pose=world?.strolling&&!u.dead?'walk':poseOf(u,charging,active===u.id,hpx);
    const warning=u.side===1?(u.honroMonsterWindup??(this.manifest[kind].caster?u.enemyEffectCast:null)):null;
    const walking=pose==='walk'&&world?.hpx?.ground&&!world.hpx.locomoting&&!world.strolling;
    const sword=this.manifest[kind].sword;
    const inactiveSword=sword&&hpx&&!u.meleeAction&&(pose==='attack'||pose==='recover');
    const wanted=pose==='dead'||pose==='hurt'?pose:warning?'prepare':walking||inactiveSword?'idle':pose;
    const h=visualHeading(u,warning,motion,1);
    const heading=projection.forward(h.x,h.y),bearing=-Math.atan2(heading.x,heading.y)/(Math.PI/4);
    const stride=world?.gait??hpx?.gait??u.tvStride??0,last=this.playerState.get(u.id);
    const advance=Math.max(0,stride-(last?.stride??stride));
    const walk=(last?.walk??0)+(hpx?advance:unitsPerMeter?advance/unitsPerMeter:advance*Math.hypot(heading.x,heading.y/.5)/40);
    const strideLength=unitsPerMeter?this.strideMeters(kind):clips.Walk*speed[kind];
    const step=wrap(walk/strideLength);
    const state=last?.wanted===wanted?last:{wanted,at:seconds,stride,walk,stepAt:last?.step??step};
    state.stride=stride;state.walk=walk;
    state.physical=last?.physical??{};
    state.sword=last?.sword??{};
    const swordAction=sword&&hwigyeomPose(state.sword,u,hpx,clips,this.manifest[kind].geometry.sockets,world,seconds);
    const physical=physicalPose(u,state.physical,clips,motion,world,!!(sword||this.manifest[kind].caster));
    // A blow ends the sheathing: the sword is not taken out again after it.
    if(physical?.receipt)state.sword.guarding=undefined;
    const authored=this.locomotion(kind);
    let locomotion;
    if(authored){
      state.locomotion=last?.locomotion??{};
      const before=state.locomotion.atWorld,at=world?.atWorld;
      let travel=walk-(last?.walk??0);
      if(hpx)travel=advance;
      else if(unitsPerMeter)travel=advance/unitsPerMeter;
      else if(advance>0&&before&&at)travel=Math.hypot(at.x-before.x,at.y-before.y);
      state.locomotion.atWorld=at;
      if(physical||swordAction){
        // The body may turn meanwhile. Steps resume from where it is seen to face.
        state.locomotion.clip=null;state.locomotion.travelAt=-Infinity;
        if(Number.isFinite(world?.drawnYaw))state.locomotion.facing=world.drawnYaw;
      }
      else locomotion=this.groundedPose(u,state.locomotion,authored,clips,wanted,motion,seconds,travel,world,world?.yaw??Math.atan2(h.x,h.y));
    }
    this.playerState.set(u.id,state);
    if(swordAction&&(!physical?.receipt||u.meleeAction))return {id:u.id,kind,...swordAction,active:u.id===active};
    if(physical)return {id:u.id,kind,...physical,physical:true,active:u.id===active};
    let elapsed=seconds-state.at,clip='Idle',phase=wrap(seconds/clips.Idle);
    if(wanted==='prepare'){
      const draw=casterDraw(kind,this.manifest[kind].geometry,warning?.skill);
      if(elapsed<(clips[draw]??0)){clip=draw;phase=elapsed/clips[draw];}
      else {clip=clips.Hold?'Hold':draw;phase=1;}
    }else if(wanted==='attack'||wanted==='recover'){
      if(last?.wanted==='attack'&&wanted==='recover'){state.at=last.at;elapsed=seconds-state.at;}
      const action=kind==='seolo'?'Release':sword?'Slash':this.manifest[kind].caster?casterDefault(kind):'Skill';
      if(elapsed<clips[action]){clip=action;phase=elapsed/clips[action];}
      else if(kind==='seolo'&&clips.Recover){clip='Recover';phase=Math.min(1,(elapsed-clips[action])/clips.Recover);}
      else{clip=action;phase=1;}
    }else if(wanted==='hurt'||wanted==='dead'){
      clip=wanted==='hurt'?'Hurt':'Death';phase=Math.min(1,elapsed/(clips[clip]??1));
    }else if(locomotion){
      ({clip,phase}=locomotion);
    }else if(wanted==='walk'){
      if(elapsed<(clips.Start??0)){clip='Start';phase=elapsed/clips.Start;}
      else{
        clip='Walk';state.joinDistance??=walk;
        const join=clips.Start?(kind==='seolo'?1/3:.25):state.stepAt;
        phase=wrap((walk-state.joinDistance)/strideLength+join);
        state.step=phase;
      }
    }else if(last?.wanted==='walk'||last?.stop){
      const stop=`Stop${String(Math.round(state.stepAt*12)%12).padStart(2,'0')}`;
      if(elapsed<(clips[stop]??0)){state.stop=true;clip=stop;phase=elapsed/clips[stop];}
    }
    if(motion&&!warning&&wanted!=='hurt'&&wanted!=='dead')({name:clip,phase}=motion);
    if(!Object.hasOwn(clips,clip)){clip='Idle';phase=0;}
    // A bite that moves nothing still bends the one it wounds.
    const bend=clip==='Hurt'?flinchShape(phase):0;
    return {id:u.id,kind,clip,phase,yaw:yaw(bearing),active:u.id===active,castContact:!!motion?.castContact,
      ...(bend>0?{balance:{torso:[.26*bend,.10*bend,0],head:[.14*bend,-.08*bend,0]},compression:.07*bend}:null),
      ...(locomotion?{visualYaw:locomotion.visualYaw,footContact:locomotion.footContact}:null)};
  }

  creature(u,kind,projection,seconds,active,motion,world){
    seconds=world?.clock??world?.time??seconds;
    const clips=this.manifest[kind].clips,warning=u.honroMonsterWindup||u.enemyEffectCast;
    const heading=visualHeading(u,warning,motion,-1);
    const h=projection.forward(heading.x,heading.y);
    const bearing=-Math.atan2(h.x,h.y)/(Math.PI/4);
    // The story moves a body itself, so HPX reports no gait for it.
    const hpx=world?.hpx,staged=!u.dead&&!!hpx&&u.honroScenePose?.kind==='move',pose=staged||world?.strolling&&!u.dead?'walk':poseOf(u,false,active===u.id,hpx);
    const family=this.manifest[kind].creatureFamily;
    const flight=hpx?.flying&&(hpx.locomoting||hpx.command?.controlled&&hpx.command.achieved>0);
    const launch=this.launches.get(u.id);
    const recentlyFired=launch&&launch.age<(clips.Attack??0);
    const walking=!staged&&pose==='walk'&&world?.hpx?.ground&&!world.hpx.locomoting&&!world.strolling;
    const wanted=pose==='dead'||pose==='hurt'?pose:warning?'prepare':recentlyFired?'attack':
      flight?'walk':walking||u.summoned&&(pose==='attack'||pose==='recover')?'idle':pose;
    const struck=u.beastAction?.struck;
    const phaseAt=(clip,elapsed)=>Math.max(0,Math.min(1,elapsed/(clips[clip]??1)));
    const last=this.playerState.get(u.id),stride=staged?(u.tvStride??0)/112.5:world?.gait??hpx?.gait??u.tvStride??0;
    // HPX gait is world travel. A scaled light rig also has a scaled step.
    const scale=this.manifest[kind].lightHumanoid||family==='quadruped'?actorBaseScale(u):1;
    const travel=Math.max(0,stride-(last?.stride??stride))*(hpx?1:Math.hypot(h.x,h.y/.5)/40)/scale;
    // A body in a hurry steps longer, not only faster. The legs open with the
    // same ratio (gait-reach.mjs), so the planted foot still holds the ground.
    const step=seconds-(last?.seen??seconds),keeps=step>0&&step<.25&&last?.wanted==='walk';
    let reach=1,pace;
    if(!staged&&wanted==='walk'&&!flight){
      const now=step>0?travel/step:0;
      pace=keeps&&last.pace!==undefined?last.pace+(now-last.pace)*(1-Math.exp(-step*12)):now;
      reach=openStep(this.manifest[kind],pace);
    }
    const distance=(last?.distance??0)+travel/reach;
    const state=last?.wanted===wanted?last:{wanted,at:seconds,distance,stride};
    state.seen=seconds;state.pace=pace;
    state.stride=stride;state.distance=distance;
    state.physical=last?.physical??{};
    if(kind==='summon_echo'){
      // The reflected projectile belongs to the caster. Only the source
      // apparition echoes the delayed release, even on a short flight.
      state.echoAt=launch?seconds-launch.age:last?.echoAt;
    }
    this.playerState.set(u.id,state);
    // A mass thrown at its lane by its own impulse is attacking, not reeling from a blow.
    const charging=!u.dead&&u.honroMonsterState?.charge;
    const physical=charging?null:physicalPose(u,state.physical,clips,motion,world);
    if(physical)return {id:u.id,kind,...physical,physical:true,active:u.id===active};
    if(charging){
      state.chargeAt??=seconds;
      const since=seconds-state.chargeAt;
      return since<clips.Attack?{id:u.id,kind,clip:'Attack',phase:since/clips.Attack,yaw:yaw(bearing),active:active===u.id}:
        {id:u.id,kind,clip:'Walk',phase:wrap(since/clips.Walk),yaw:yaw(bearing),active:active===u.id};
    }
    delete state.chargeAt;
    const t=seconds-state.at;
    const lag=world?.time===undefined?0:hpx.time-world.time;
    const beastAge=Math.max(0,(u.beastAction?.elapsed??0)-lag);
    const stance=stanceClip(u,clips);
    let clip=stance??'Idle',phase=wrap((seconds+(u.id.length%7)*.19+(stance?personalDelay(u.id):0))/clips[clip]);
    if(wanted==='walk'){
      // Whoever sat, worked or wept has got up. A new stance is set again by the story.
      if(u.tvStance)u.tvStance=null;
      clip='Walk';phase=flight?wrap(seconds/clips.Walk):wrap(distance/(this.manifest[kind].strideM??.7));
    }else if(wanted==='prepare'){
      clip='Prepare';
      const aimAge=(family||this.manifest[kind].lightHumanoid)&&Number.isFinite(u.aiAim?.age)?u.aiAim.age-lag:t;
      phase=u.beastAction?Math.min(1,beastAge/.42):
        family&&u.aiAim&&!warning?clamp(aimAge/.45,0,1):phaseAt(clip,aimAge);
    }else if(wanted==='attack'){
      clip='Attack';
      phase=u.beastAction?Math.max(struck ? .49 : 0,Math.min(1,(beastAge-.42)/.22)):phaseAt(clip,recentlyFired?launch.age-lag:t);
    }else if(wanted==='recover'){
      clip='Recover';phase=u.beastAction?clamp((beastAge-.64)/.42,0,1):phaseAt(clip,t);
    }else if(wanted==='dead'||wanted==='hurt'&&!stance){
      clip=wanted==='hurt'?'Hurt':'Death';phase=phaseAt(clip,t);
    }
    if(!warning&&wanted!=='hurt'&&wanted!=='dead'){
      // Persisted execution clocks also work after resuming mid-swallow.
      const actionAge=kind==='summon_eater'&&u.eaterSwallow>0?.9-u.eaterSwallow:
        kind==='summon_warden'&&u.anim>0?.75-u.anim:
        state.echoAt!==undefined&&seconds-state.echoAt<clips.Attack+clips.Recover?seconds-state.echoAt:null;
      if(actionAge!==null){
        const age=Math.max(0,actionAge-lag);
        clip=age<clips.Attack?'Attack':'Recover';
        phase=phaseAt(clip,clip==='Attack'?age:age-clips.Attack);
      }
      if(motion)({name:clip,phase}=motion);
    }
    return {id:u.id,kind,clip,phase,yaw:yaw(bearing),active:active===u.id,
      ...(clip==='Walk'&&reach>1?{reach}:null),
      tell:clip==='Prepare'?warning?.move:undefined};
  }

  signalledMotion(signals,u,clips,seconds,entry,presentationTime){
    const event=signals?.get(u.id);
    if(!event)return null;
    const elapsed=Math.max(0,presentationTime!==undefined&&event.physicsAt!==undefined?
      presentationTime-event.physicsAt:seconds-event.at);
    if(event.cast&&clips[event.cast.clip]){
      const {clip:name,phase:release}=event.cast,duration=clips[name];
      const shown=(entry?.clip?.name??entry?.clip)===name&&entry.sampledAt>=event.at;
      if(!shown&&!event.acknowledged&&elapsed<duration){
        return {name,phase:release,heading:event.heading,castContact:true,socket:event.cast.socket,
          contactAt:event.physicsAt,launch:true};
      }
      if(shown)event.acknowledged=true;
      const phase=release+elapsed/duration;
      if(phase<1)return {name,phase,heading:event.heading,launch:true};
      // Holding the resting end prevents the generic attack branch from
      // restarting a throw while the engine waits for impact/recovery.
      if(u.anim>.13)return {name,phase:1,heading:event.heading,launch:true};
      signals.delete(u.id);
      return null;
    }
    // A broken omen should lower the arms from the last warning pose.
    // Playing the post-contact recovery here would first reach for a target.
    if(event.cancel){
      event.from??=(entry?.clip?.name??entry?.clip)==='Prepare'?entry.phase:0;
      const phase=event.from-elapsed/clips.Prepare;
      if(phase>0)return {name:'Prepare',phase,heading:event.heading};
      signals.delete(u.id);
      return null;
    }
    let name=event.wail&&clips.Wail?'Wail':event.name;
    if(name==='Attack'&&!clips.Attack)name=event.launch&&clips.Release?'Release':['Skill','Cast','Spirit'].find(own=>clips[own]);
    const duration=clips[name];
    if((event.launch||event.executed)&&!event.acknowledged){
      const rendered=(entry?.clip?.name??entry?.clip)===name&&entry.sampledAt>=event.at&&entry.phase>=.45;
      event.acknowledged=rendered;
      // A slow frame can outlast the flight. Submit its release pose once,
      // within the existing recovery window, before advancing to recovery.
      if(!rendered&&elapsed<duration+(clips.Recover??0)){
        return {name,phase:Math.min(.52,elapsed/duration),heading:event.heading,projectile:event.projectile};
      }
    }
    if(elapsed<duration)return {name,phase:elapsed/duration,heading:event.heading,projectile:event.projectile};
    if(event.name==='Attack'&&clips.Recover){
      const phase=(elapsed-duration)/clips.Recover;
      if(phase<1||u.anim>.13)return {name:'Recover',phase:Math.min(phase,1),heading:event.heading,projectile:event.projectile};
    }
    signals.delete(u.id);
    return null;
  }
}
