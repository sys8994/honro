// Phase of Spin at which its opening reaches the coil the stroke turns out of
// (the bake's Spin bridge and retime pin use the same value).
export const spinCoil=.24;

const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
const rushes=new Set(['S01','S04','S06','S13','S15']);
/** 땅을 딛고 달리는 돌진. 다리는 전력 질주, 칼 쥔 팔은 베거나 찌를 자세다. */
const sprints=new Set(['S01','S15']);
const waves=new Set(['S09','S10','S11','S12','S14']);

export const isHwigyeomWave=skill=>waves.has(skill);

export function hwigyeomDraw(skill){
  return rushes.has(skill)?'RushDraw':waves.has(skill)?'WaveDraw':'Draw';
}

export function hwigyeomStroke(skill,stroke=0){
  if(skill==='S00'||skill==='S03')return 'Sweep';
  if(skill==='S05')return 'DownSlash';
  if(skill==='S02')return 'Thrust';
  if(skill==='S07')return 'Combo';
  // 비연참 cuts to one side; 파진연격 turns once around as his feet land.
  if(skill==='S04')return stroke?'BackSlash':'Slash';
  if(skill==='S13'&&stroke)return 'Spin';
  if(rushes.has(skill))return 'Rush';
  return waves.has(skill)?'Wave':'Slash';
}

const strikes=new Set(['Sweep','Slash','BackSlash','DownSlash','Thrust','Combo','Spin','Wave','Rush','RushLand','Guard']);

// Mixing an extracted sword with a stowed one makes it cut across the body.
export function hwigyeomWeaponOwner(clip,phase){
  if(strikes.has(clip))return 'hand_r';
  const draw=clip.endsWith('Draw');
  const recover=clip.endsWith('Recover')||clip==='RecoverLeft';
  if(draw&&phase<=.23)return 'SwordStow';
  if((draw&&phase>.75)||(recover&&phase<.50))return 'hand_r';
  if((draw&&phase>0)||(recover&&phase<1))return null;
  return 'SwordStow';
}

export const hwigyeomWalks=clip=>/^(?:Idle|Start|Walk|Run|(?:Run)?Stop\d*|Turn\w+)$/.test(clip);

// The final tenth may already be in a stroke. Reverse it in clip seconds,
// using the same phase mapping as the forward draw.
function drawSegment(draw,phase,skill){
  if(draw==='WaveDraw')return phase>.9?['Wave',.9,0,.37/.1]:[draw,0,0,1/.9];
  return [draw,0,0,1];
}

export function hwigyeomReturnPhase(draw,phase,skill,clips,dt){
  const [clip,from,,rate]=drawSegment(draw,phase,skill);
  return Math.max(from,phase-dt/(clips.get(clip).duration*rate));
}

export function hwigyeomAimPose(draw,phase,skill){
  const [clip,from,start,rate]=drawSegment(draw,phase,skill);
  return pose(clip,start+(phase-from)*rate);
}

const pose=(clip,phase,swordDeadline)=>({clip,phase:clamp(phase),swordDeadline});
// Same starting speed as a linear sweep, arriving at rest. A stroke that
// ends at full speed and cuts to a held or recovering pose stops its blade
// in one frame (Spin's tip went from 50 m/s to rest, 8,600 m/s²).
const settle=t=>{t=clamp(t);return t+t*t-t*t*t;};
// 파진연격의 착지 회전. The follow-through takes .34 s, near its authored
// pace; compressed into less the body turned at 2-5x its authored speed.
const spinFollowTime=.34;
const spinFollow=t=>{t=clamp(t);return .6*t+1.8*t*t-1.4*t*t*t;};

// Rush pose during flight: rises to .88 by the end of the cut and hangs there.
const flown=seconds=>hang(.88*settle(seconds/(.53*.88)),seconds-.53*.88,.11);
// A long flight kept one frame of the clip on screen for a second. Held
// poses breathe instead: they drift back along the clip and return.
const hang=(phase,seconds,reach)=>phase-(seconds>0?reach*(.5-.5*Math.cos(seconds*2*Math.PI/hangTime)):0);
const hangTime=1.7;
// The picture runs up to one HPX tick behind the engine. A stroke read on
// that clock with half a tick's lead meets its marker on the frame that
// reports the contact and keeps moving through it; waiting for the engine's
// receipt held each contact pose for three frames.
const strokeLead=1/60;
// The three single cuts end in poses of their own: the blade runs out to
// `rest`, stays there long enough to be read, and comes home after `leave`.
const heldFollow=.13,heldRest=.24,heldReturn=.30;
function heldPose(clip,marker,since){
  const {phase,rest,leave}=marker;
  if(since<heldFollow)return pose(clip,phase+(rest-phase)*settle(since/heldFollow),0);
  if(since<heldFollow+heldRest)return pose(clip,rest+(leave-rest)*(since-heldFollow)/heldRest,0);
  const back=(since-heldFollow-heldRest)/heldReturn;
  return back<1?pose(clip,leave+(1-leave)*settleOut(back),0):null;
}
const heldTime=heldFollow+heldRest+heldReturn;
const elapsedPose=(clip,seconds,clips)=>pose(clip,seconds/clips[clip]);
function recoveryPose(clip,seconds,clips){
  const phase=seconds/clips[clip];
  // At the authored mouth contact, reuse the full-resolution draw in reverse
  // so the sheath and both hands follow the same path between keys.
  return phase>=.50?pose('Draw',(1-phase)*1.50):pose(clip,phase);
}

// 비연참. He gathers the blade on the far side while he rises and lets it
// go at the top; the climb left in the flight says when that will be.
const sideCut={Slash:[.10,.16],BackSlash:[.20,.16]},sideFollow=.24;
function flankPose(clip,marker,flight){
  const [from,swing]=sideCut[clip],left=Math.max(0,flight?.xyz?.vz??0)/9.81;
  const t=clamp(1-left/swing);
  return pose(clip,from+(marker-from)*t*t);
}

// Guard. The stance ends when the round turns, not with a cut: the sword
// goes back the way it came, the raise in reverse and then the draw.
const lowering=.45,sheathing=1.1;
function guardEnd(state,u,hpx,seconds,clips){
  if(state.guarding===undefined)return null;
  if(u.dead||!hpx?.ground||hpx.locomoting||hpx.flying||u.meleeAction){state.guarding=undefined;return null;}
  const since=seconds-state.guarding;
  if(since<lowering)return {...pose('Guard',state.raised*(1-settleOut(since/lowering))),sheathing:1};
  const drawn=1-settleOut((since-lowering)/sheathing);
  if(drawn<=0){state.guarding=undefined;return null;}
  return {...pose('Draw',drawn),sheathing:drawn};
}

// 쇄진연격 runs with the blade wound at the shoulder and lets it go at each body
// he passes; 질주참 levels the point and carries it into the contact.
const sprintCut=.15,sprintWind=.20;
function sprintPose(skill,seconds,flight,clips){
  const speed=Math.hypot(flight?.xyz?.vx??11,flight?.xyz?.vy??0),cadence=clamp(speed/5,1.5,2.8);
  const raise=clamp(seconds/.16),phase=skill==='S15'?.28+.14*settleOut((seconds-.10)/.14):.08+.14*settleOut(raise);
  return {clip:'Run',phase:(.12+seconds*cadence)%1,upper:true,lean:.20*settleOut(seconds/.18),
    blend:{name:skill==='S15'?'Thrust':'Sweep',phase,amount:1}};
}
// Each body he passes takes one swing; a second one waits for the blade to come back.
function sprintSwing(state,found,flight,seconds){
  const hits=flight?.hit?.length??0;
  if(state.sprint!==flight?.id){state.sprint=flight?.id;state.sprintHits=0;state.swungAt=-Infinity;}
  const since=seconds-state.swungAt;
  if(hits>state.sprintHits&&since>sprintCut+sprintWind){state.sprintHits=hits;state.swungAt=seconds;return sprintSwing(state,found,flight,seconds);}
  if(since<sprintCut)found.blend.phase=.24+.20*(since/sprintCut);
  else if(since<sprintCut+sprintWind)found.blend.phase=.44-.22*settleOut((since-sprintCut)/sprintWind);
  return found;
}
const settleOut=t=>{t=clamp(t);return t*t*(3-2*t);};

// The pose of a turn's sword work on one actor. `state` is the actor's own.
export function hwigyeomPose(state,u,hpx,clips,sword,{flight,time}={},seconds){
  const found=hwigyeomAction(u,hpx,clips,sword,flight,time);
  if(found?.upper&&found.blend.name==='Sweep')sprintSwing(state,found,flight,seconds);
  if(found?.clip==='Guard'){state.guarding=seconds;state.raised=found.phase;}
  else if(found)state.guarding=undefined;
  const shown=found??guardEnd(state,u,hpx,seconds,clips);
  // How far out the sword is on the draw, for whoever walks off with it.
  if(shown&&shown.sheathing===undefined){
    if(shown.upper)shown.sheathing=1;
    else if(shown.clip==='Draw')shown.sheathing=shown.phase;
    else if(/Recover/.test(shown.clip))shown.sheathing=.75;
  }
  return shown;
}

// The engine records actual contact and release. The GLB provides the pose
// phase of those markers. Time in a clip cannot add or defer an attack.
export function hwigyeomAction(u,hpx,clips,sword,flight,time=hpx?.time){
  if(!hpx||u.dead)return null;
  const {action,land,takeoff}=hpx;
  const markers=sword.markers;
  const at=action?.at??-Infinity,age=Math.max(0,time-at);
  const skill=action?.skill;
  const current=u.meleeAction;
  if(current&&(!action||current.shot===action.shot)){
    const id=current.skill,contact=action?.phase==='contact',clip=hwigyeomStroke(id),marker=markers[clip].phase;
    // Half a tick's lead on the render clock, never ahead of HPX.
    const lag=Math.max(0,hpx.time-time),lead=Math.min(strokeLead,lag);
    const elapsed=Math.max(0,current.elapsed-lag+lead),since=time+lead-at;
    if(clip==='Combo'){
      // One phrase of three cuts, on the engine's own clock throughout.
      const last=markers.Combo.phase*clips.Combo;
      if(elapsed<last){
        const next=markers.Combo.strokes[Math.min(current.index,2)]*clips.Combo-elapsed;
        return pose(clip,elapsed/clips.Combo,Math.max(0,next));
      }
      return pose(clip,marker+(1-marker)*settle((elapsed-last)/.17),0);
    }
    if(!contact||since<0){
      // The blow falls on the first HPX tick past its delay, so swing to that.
      // The record of the contact no longer says how long that was: count back.
      const delay=action?.windup??.075,due=contact?Math.max(1/30,elapsed-since):Math.floor(delay*30+1.001)/30;
      const windup=clamp(contact?1+since/due:elapsed/due);
      return {...pose(clip,marker*windup,contact?0:Math.max(0,delay-current.elapsed)),swordWindup:windup,swordMarker:marker};
    }
    return markers[clip].rest?heldPose(clip,markers[clip],since)??pose(clip,1,0):pose(clip,marker+(1-marker)*settle(since/.17),0);
  }

  if(rushes.has(skill)){
    if(hpx.rush){
      const launched=Math.max(0,time-(takeoff?.at??at));
      if(sprints.has(skill)&&!(skill==='S15'&&action.phase==='contact'))return sprintPose(skill,launched,flight,clips);
      if(skill==='S04'){
        const clip=hwigyeomStroke(skill,action.phase==='contact'?action.stroke:flight?.flankSide===-1?1:0),marker=markers[clip].phase;
        if(action.phase==='contact')return pose(clip,hang(marker+(1-marker)*settle(age/sideFollow),age-sideFollow,.05),0);
        return flankPose(clip,marker,flight);
      }
      if(action.phase==='contact'){
        // A long flight has already carried the pose past its contact
        // marker. Continue from there; restarting at the marker swung the
        // blade back a metre in one frame.
        if(skill==='S15')return pose('Thrust',.42+.14*clamp(age/.30),0);
        const from=Math.max(markers.Rush.phase,flown(Math.max(0,at-(takeoff?.at??at))));
        return pose('Rush',from+age/.18*(1-from),0);
      }
      // Keep the landing outside the flight pose, including on a miss.
      return pose('Rush',flown(launched));
    }
    if(skill==='S13'&&action.stroke===1&&hpx.ground){
      const marker=markers.Spin.phase,turn=.045;
      if(age<turn)return pose('Spin',marker-.11*(1-age/turn),0);
      if(age<turn+spinFollowTime)return pose('Spin',marker+(1-marker)*spinFollow((age-turn)/spinFollowTime),0);
      const since=age-turn-spinFollowTime;
      if(!hpx.locomoting&&since<clips.Recover)return recoveryPose('Recover',since,clips);
      return null;
    }
    const touched=land?.at>=at-.12?land.at:null;
    if(hpx.ground&&touched!==null){
      const since=Math.max(0,time-touched);
      const cutting=action.phase==='contact'&&skill!=='S04';
      if(cutting&&age<.13){
        const from=Math.max(markers.Rush.phase,flown(Math.max(0,touched-(takeoff?.at??at))));
        return pose('Rush',from+age/.13*(1-from),0);
      }
      const contactTime=cutting?.13:0;
      if(since<clips.RushLand+contactTime)return elapsedPose('RushLand',since-contactTime,clips);
      if(since<clips.RushLand+contactTime+clips.RushRecover&&!hpx.locomoting){
        return recoveryPose('RushRecover',since-clips.RushLand-contactTime,clips);
      }
    }
    // 달리기가 끝난 몸은 땅에서 한 뼘도 뜨지 않는다. 발이 닿을 때까지 디딜 자세로 기다린다.
    if(sprints.has(skill)&&!hpx.ground&&hpx.velocity?.z>-1.5)return elapsedPose('RushLand',0,clips);
    // The thrust is spent a few frames before the feet are down: he comes to the ground in the pose he flew in.
    if(!hpx.ground&&takeoff?.at>(land?.at??-Infinity)){
      // That drop is a takeoff of its own to the engine; the flight is counted from the launch.
      // 비연참은 공중에서 벤 칼을 그대로 거두며 내려온다.
      if(skill==='S04'&&action.phase==='contact'){
        const clip=hwigyeomStroke(skill,action.stroke),marker=markers[clip].phase;
        return pose(clip,hang(marker+(1-marker)*settle(age/sideFollow),age-sideFollow,.05),0);
      }
      if(action.phase==='release')return pose('Rush',flown(age));
      const from=markers.Rush.phase;
      return pose('Rush',from+age/.18*(1-from),0);
    }
    if(action.phase==='release'&&age<.065)return pose('Rush',age/.28);
    return null;
  }

  // 검막은 날아가는 검기가 없어 접촉 표지로 같은 휘두름을 잇는다.
  if(waves.has(skill)&&(action.phase==='release'||skill==='S14'&&action.phase==='contact')){
    const marker=markers.Wave.phase,after=clips.Wave*(1-marker);
    if(age<after)return {...pose('Wave',marker+age/clips.Wave,0),swordRelease:action.swordRelease};
    if(!hpx.locomoting&&age<after+clips.WaveRecover)return recoveryPose('WaveRecover',age-after,clips);
  }
  if(skill==='S10'&&action.phase==='contact'){
    const marker=markers.Slash.phase;
    if(age<.17)return pose('Slash',marker+(1-marker)*age/.17,0);
    if(!hpx.locomoting&&age<.17+clips.Recover)return recoveryPose('Recover',age-.17,clips);
  }
  if(hpx.ground&&!hpx.locomoting&&u.martialGuard?.counter){
    return pose('Guard',skill==='S08'&&action.phase==='prepare'?age/clips.Guard:1);
  }
  if(action?.phase==='recovery'&&hpx.ground&&!hpx.locomoting&&age<clips.Recover+heldTime){
    const clip=hwigyeomStroke(skill);
    if(markers[clip].rest){
      // The engine closes the cut before the body has come home from it.
      const since=age+(action.sinceContact??.17),held=heldPose(clip,markers[clip],since);
      if(held)return held;
      return since-heldTime<clips.Recover?recoveryPose('Recover',since-heldTime,clips):null;
    }
    if(age>=clips.Recover)return null;
    return recoveryPose(skill==='S07'?'RecoverLeft':'Recover',age,clips);
  }
  return null;
}
