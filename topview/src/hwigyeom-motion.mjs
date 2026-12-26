// Phase of Spin at which its opening reaches the coil the stroke turns out of
// (the bake's Spin bridge and retime pin use the same value).
export const spinCoil=.24;

const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
const rushes=new Set(['S01','S04','S06','S13','S15']);
const waves=new Set(['S09','S10','S11','S12','S14']);

export const isHwigyeomWave=skill=>waves.has(skill);

export function hwigyeomDraw(skill){
  return rushes.has(skill)?'RushDraw':waves.has(skill)?'WaveDraw':'Draw';
}

export function hwigyeomStroke(skill,stroke=0){
  if(skill==='S05')return 'Spin';
  if(skill==='S04')return 'Dive';
  if(rushes.has(skill))return 'Rush';
  if(waves.has(skill))return 'Wave';
  return skill==='S07'&&stroke%2?'BackSlash':'Slash';
}

const strikes=new Set(['Slash','BackSlash','Spin','Wave','Rush','Dive','RushLand','Guard']);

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
  if(skill==='S05'&&draw==='Draw'){
    if(phase>.9)return ['Spin',.9,0,spinCoil/.1];
    if(phase>.8)return [draw,.8,.8,2];
  }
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
// Spin. HPX gives the stroke a .25 s windup and .13 s between contact and
// recovery, but the clip authors 1.04 s: compressed into that window the
// body turned at 2-5x its authored speed. The windup keeps HPX's time (the
// contact must land on the marker); the follow-through takes .34 s, near
// its authored pace, and carries on into the recovery, which is shortened
// by the same amount. The curve leaves contact at a moderate speed and
// arrives at Recover's first pose at rest.
const spinFollowTime=.34;
const spinFollow=t=>{t=clamp(t);return .6*t+1.8*t*t-1.4*t*t*t;};
export function hwigyeomSpinFollow(state,action,seconds,clips,markers){
  if(action?.spinContact){
    state.spinContact=seconds-action.contactAge;
    return action;
  }
  const contact=state.spinContact;
  if(!action?.spinRecovery||contact===undefined){
    if(!action?.spinRecovery)state.spinContact=undefined;
    return action;
  }
  const since=seconds-contact;
  if(since<spinFollowTime){
    const marker=markers.Spin.phase;
    return {...action,...pose('Spin',marker+(1-marker)*spinFollow(since/spinFollowTime),0)};
  }
  // The rest of the recovery, in the time left.
  const recovering=seconds-action.recoveryAge,delay=Math.max(0,contact+spinFollowTime-recovering);
  const phase=clamp((action.recoveryAge-delay)/Math.max(.1,clips.Recover-delay));
  return {...action,...(phase>=.50?pose('Draw',(1-phase)*1.50):pose('Recover',phase))};
}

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
// A combo's strokes follow each other every .10 s, each arc starting where
// the last one stopped: the blade swings back and forth without the windup
// a single cut has, out to either side of him, where it shows past his back.
// [phase the arc starts at, phase it turns at]
const comboArc={Slash:[.12,.56],BackSlash:[.21,.62]},comboTurn=.05;
const elapsedPose=(clip,seconds,clips)=>pose(clip,seconds/clips[clip]);
function recoveryPose(clip,seconds,clips){
  const phase=seconds/clips[clip];
  // At the authored mouth contact, reuse the full-resolution draw in reverse
  // so the sheath and both hands follow the same path between keys.
  return phase>=.50?pose('Draw',(1-phase)*1.50):pose(clip,phase);
}

// Dive. The cut used to wait for the contact and then show its marker pose
// at once: overhead on one frame, at the knee on the next. The fall is known,
// so the blade comes down over its last stretch and meets the ground with
// the feet. A body struck higher up takes the same swing in three frames.
const overhead=.29,diveSwing=.20,diveSnap=.05,diveFollow=.15;
const plunge=t=>{t=clamp(t);return t*t*(1.6-.6*t);};
function diving(state,action,clips,markers,fall){
  const marker=markers.Dive.phase,age=action.contactAge;
  if(age===undefined){
    const swing=Math.max(state.swing??0,plunge(1-(fall-1/30)/diveSwing)||0);
    state.swing=swing;state.at=undefined;
    return pose('Dive',action.phase+(marker-action.phase)*swing);
  }
  // Contact arrives up to a tick before its frame; finish the swing by then.
  if(state.at===undefined){state.at=age-1/60;state.from=state.shown??overhead;}
  const since=age-state.at,reach=(marker-state.from)/(marker-overhead)*diveSnap;
  if(since<reach)return pose('Dive',state.from+(marker-state.from)*since/reach,0);
  return pose('Dive',marker+(1-marker)*settle((since-reach)/diveFollow),0);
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
const settleOut=t=>{t=clamp(t);return t*t*(3-2*t);};

// The pose of a turn's sword work on one actor. `state` is the actor's own;
// `fall` the seconds until his feet reach the ground below him.
export function hwigyeomPose(state,u,hpx,clips,sword,{flight,time,fall=Infinity}={},seconds){
  const found=hwigyeomAction(u,hpx,clips,sword,flight,time);
  if(found?.diving){
    const shown=diving(state.dive??={},found,clips,sword.markers,fall);
    state.dive.shown=shown.phase;
    return shown;
  }
  state.dive=undefined;
  if(found?.clip==='Guard'){state.guarding=seconds;state.raised=found.phase;}
  else if(found)state.guarding=undefined;
  const shown=hwigyeomSpinFollow(state,found,seconds,clips,sword.markers)??guardEnd(state,u,hpx,seconds,clips);
  // How far out the sword is on the draw, for whoever walks off with it.
  if(shown&&shown.sheathing===undefined){
    if(shown.clip==='Draw')shown.sheathing=shown.phase;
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
    const id=current.skill;
    // Combos alternate authored strokes while preserving the engine stroke index.
    const previous=Math.max(0,current.index-1);
    const contact=action?.phase==='contact';
    // Half a tick's lead on the render clock, never ahead of HPX.
    const lag=Math.max(0,hpx.time-time),lead=Math.min(strokeLead,lag);
    const elapsed=Math.max(0,current.elapsed-lag+lead),since=time+lead-at;
    const more=id==='S07'&&contact&&current.index<(action.strokes??current.index);
    const next=more&&since>=comboTurn;
    const clip=hwigyeomStroke(id,previous+Number(next));
    const marker=markers[clip].phase;
    const arc=t=>comboArc[clip][0]+(marker-comboArc[clip][0])*clamp((t-comboTurn)/(.10-comboTurn));
    if(!contact||since<0){
      if(contact&&previous&&id==='S07')return pose(clip,arc(.10+since),0);
      // The blow falls on the first HPX tick past its delay, so swing to that.
      const delay=action?.windup??(id==='S05'?.25:id==='S02'?.20:.075),due=Math.floor(delay*30+1.001)/30;
      const windup=clamp(contact?1+since/due:elapsed/due);
      return {...pose(clip,marker*settle(windup),contact?0:Math.max(0,delay-current.elapsed)),swordWindup:windup,swordMarker:marker};
    }
    if(next){
      // Between two cuts the wrist turns the edge over, eased, not from one
      // frame to the next; the hand is exact again (0) on the blow.
      return pose(clip,arc(since),since<.09?undefined:0);
    }
    if(more)return pose(clip,marker+(comboArc[clip][1]-marker)*settle(since/comboTurn),0);
    // HPX can enter recovery up to a tick early; arrive at rest before it.
    // Spin's follow-through runs on into recovery (hwigyeomSpinFollow).
    if(id==='S05')return {...pose(clip,marker+(1-marker)*spinFollow(age/spinFollowTime),0),spinContact:true,contactAge:age};
    return pose(clip,marker+(1-marker)*settle(since/.16),0);
  }

  if(rushes.has(skill)){
    if(hpx.rush){
      const launched=Math.max(0,time-(flight?.dived?at:takeoff?.at??at));
      const clip=skill==='S04'?'Dive':'Rush';
      if(action.phase==='contact'){
        const marker=markers[clip].phase;
        // A long flight has already carried the pose past its contact
        // marker. Continue from there; restarting at the marker swung the
        // blade back a metre in one frame.
        if(clip==='Dive')return {...pose(clip,marker,0),diving:true,contactAge:time-at};
        const from=Math.max(marker,flown(Math.max(0,at-(takeoff?.at??at))));
        return pose(clip,from+age/.18*(1-from),0);
      }
      if(clip==='Dive'){
        // Build the overhead guard during the existing ascent. A manual drop
        // can strike within two HPX ticks, so start it from the guard.
        const guard=flight?.dived?overhead:hang(overhead*clamp(launched/.15),launched-.15,.10);
        return {...pose(clip,guard),diving:true};
      }
      // Keep the landing outside the flight pose, including on a miss.
      return pose(clip,flown(launched));
    }
    const touched=land?.at>=at-.12?land.at:null;
    if(hpx.ground&&touched!==null){
      const since=Math.max(0,time-touched);
      if(action.phase==='contact'&&age<.13){
        const clip=hwigyeomStroke(skill),marker=markers[clip].phase;
        if(clip==='Dive')return {...pose(clip,marker,0),diving:true,contactAge:time-at};
        const from=Math.max(marker,flown(Math.max(0,touched-(takeoff?.at??at))));
        return pose(clip,from+age/.13*(1-from),0);
      }
      const contactTime=action.phase==='contact'?.13:0;
      if(since<clips.RushLand+contactTime)return elapsedPose('RushLand',since-contactTime,clips);
      if(since<clips.RushLand+contactTime+clips.RushRecover&&!hpx.locomoting){
        return recoveryPose('RushRecover',since-clips.RushLand-contactTime,clips);
      }
    }
    if(action.phase==='release'&&age<.065)return pose('Rush',age/.28);
    return null;
  }

  if(waves.has(skill)&&action.phase==='release'){
    const marker=markers.Wave.phase,after=clips.Wave*(1-marker);
    if(age<after)return {...pose('Wave',marker+age/clips.Wave,0),swordRelease:action.swordRelease};
    if(!hpx.locomoting&&age<after+clips.WaveRecover)return recoveryPose('WaveRecover',age-after,clips);
  }
  if((skill==='S08'||skill==='S10')&&action.phase==='contact'){
    const marker=markers.Slash.phase;
    if(age<.17)return pose('Slash',marker+(1-marker)*age/.17,0);
    if(!hpx.locomoting&&age<.17+clips.Recover)return recoveryPose('Recover',age-.17,clips);
  }
  if(hpx.ground&&!hpx.locomoting&&u.martialGuard?.counter){
    return pose('Guard',skill==='S08'&&action.phase==='prepare'?age/clips.Guard:1);
  }
  if(action?.phase==='recovery'&&hpx.ground&&!hpx.locomoting&&age<clips.Recover){
    const clip=skill==='S07'&&action.stroke%2?'RecoverLeft':'Recover';
    return {...recoveryPose(clip,age,clips),recoveryAge:age,spinRecovery:skill==='S05'};
  }
  return null;
}
