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

// Rush pose during flight: rises to .88 and rests there.
const flown=seconds=>.88*settle(seconds/(.53*.88));
const elapsedPose=(clip,seconds,clips)=>pose(clip,seconds/clips[clip]);
function recoveryPose(clip,seconds,clips){
  const phase=seconds/clips[clip];
  // At the authored mouth contact, reuse the full-resolution draw in reverse
  // so the sheath and both hands follow the same path between keys.
  return phase>=.50?pose('Draw',(1-phase)*1.50):pose(clip,phase);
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
    const strike=action?.elapsed??0;
    const elapsed=Math.max(0,current.elapsed-(hpx.time-time));
    const since=Math.max(0,elapsed-strike);
    const next=id==='S07'&&action?.phase==='contact'&&since>=.052&&current.index<(action.strokes??current.index);
    const clip=hwigyeomStroke(id,previous+Number(next));
    const marker=markers[clip].phase;
    if(action?.phase!=='contact'){
      const delay=action?.windup??(id==='S05'?.25:id==='S02'?.20:.075);
      const windup=clamp(elapsed/delay);
      return {...pose(clip,marker*settle(windup),Math.max(0,delay-current.elapsed)),swordWindup:windup,swordMarker:marker};
    }
    if(next)return pose(clip,marker*clamp((since-.052)/.048),Math.max(0,.10-since));
    const recovery=id==='S07'?.052:id==='S05'?.13:.17;
    // HPX can enter recovery up to a tick early; arrive at rest before it.
    // Spin's follow-through runs on into recovery (hwigyeomSpinFollow).
    if(id==='S05')return {...pose(clip,marker+(1-marker)*spinFollow(age/spinFollowTime),0),spinContact:true,contactAge:age};
    return pose(clip,marker+(1-marker)*settle(age/Math.max(recovery*.7,recovery-1/30)),0);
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
        const from=clip==='Rush'?Math.max(marker,flown(Math.max(0,at-(takeoff?.at??at)))):marker;
        return pose(clip,from+age/.18*(1-from),0);
      }
      if(clip==='Dive'){
        // Build the overhead guard during the existing ascent. A manual drop
        // can strike within two HPX ticks, so start it from the guard.
        const overhead=.29;
        const phase=flight?.dived?overhead+(markers.Dive.phase-overhead)*clamp(launched/.10)
          :overhead*clamp(launched/.15);
        return pose(clip,phase);
      }
      // Keep the landing outside the flight pose, including on a miss.
      return pose(clip,flown(launched));
    }
    const touched=land?.at>=at-.12?land.at:null;
    if(hpx.ground&&touched!==null){
      const since=Math.max(0,time-touched);
      if(action.phase==='contact'&&age<.13){
        const clip=hwigyeomStroke(skill),marker=markers[clip].phase;
        const from=clip==='Rush'?Math.max(marker,flown(Math.max(0,touched-(takeoff?.at??at)))):marker;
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
