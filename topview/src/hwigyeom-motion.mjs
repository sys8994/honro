const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
const rushes=new Set(['S01','S04','S06','S13','S15']);
const waves=new Set(['S09','S10','S11','S12','S14']);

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

const pose=(clip,phase)=>({clip,phase:clamp(phase)});
const elapsedPose=(clip,seconds,clips)=>pose(clip,seconds/clips[clip]);

// The engine records actual contact and release. The GLB provides the pose
// phase of those markers. Time in a clip cannot add or defer an attack.
export function hwigyeomAction(u,hpx,clips,sword,flight){
  if(!hpx||u.dead||u.hurt>.30)return null;
  const {action,land,time,takeoff}=hpx;
  const markers=sword.markers;
  const at=action?.at??-Infinity,age=Math.max(0,time-at);
  const skill=action?.skill;
  const current=u.meleeAction;
  if(current&&(!action||current.shot===action.shot)){
    const id=current.skill;
    // Combos alternate authored strokes while preserving the engine stroke index.
    const previous=Math.max(0,current.index-1);
    const strike=action?.elapsed??0;
    const since=Math.max(0,current.elapsed-strike);
    const next=id==='S07'&&action?.phase==='contact'&&since>=.052&&current.index<(action.strokes??current.index);
    const clip=hwigyeomStroke(id,previous+Number(next));
    const marker=markers[clip].phase;
    if(action?.phase!=='contact'){
      const delay=action?.windup??(id==='S05'?.25:id==='S02'?.20:.075);
      return pose(clip,marker*current.elapsed/delay);
    }
    if(next)return pose(clip,marker*clamp((since-.052)/.048));
    const recovery=id==='S07'?.052:.17;
    return pose(clip,marker+(1-marker)*since/recovery);
  }

  if(rushes.has(skill)){
    if(hpx.rush){
      const launched=Math.max(0,time-(flight?.dived?at:takeoff?.at??at));
      const clip=skill==='S04'&&flight?.dived?'Dive':'Rush';
      if(action.phase==='contact'){
        const marker=markers[clip].phase;
        return pose(clip,marker+age/.18*(1-marker));
      }
      // Keep the landing outside the flight pose, including on a miss.
      return pose(clip,Math.min(clip==='Dive'?.72:.88,launched/.53));
    }
    const touched=land?.at>=at-.12?land.at:null;
    if(hpx.ground&&touched!==null){
      const since=time-touched;
      if(action.phase==='contact'&&age<.13){
        const clip=hwigyeomStroke(skill);
        return pose(clip,markers[clip].phase+age/.13*(1-markers[clip].phase));
      }
      const contactTime=action.phase==='contact'?.13:0;
      if(since<clips.RushLand+contactTime)return elapsedPose('RushLand',since-contactTime,clips);
      if(since<clips.RushLand+contactTime+clips.RushRecover&&!hpx.locomoting){
        return elapsedPose('RushRecover',since-clips.RushLand-contactTime,clips);
      }
    }
    if(action.phase==='release'&&age<.065)return pose('Rush',age/.28);
    return null;
  }

  if(waves.has(skill)&&action.phase==='release'){
    const marker=markers.Wave.phase,after=clips.Wave*(1-marker);
    if(age<after)return pose('Wave',marker+age/clips.Wave);
    if(!hpx.locomoting&&age<after+clips.WaveRecover)return elapsedPose('WaveRecover',age-after,clips);
  }
  if((skill==='S08'||skill==='S10')&&action.phase==='contact'){
    const marker=markers.Slash.phase;
    if(age<.17)return pose('Slash',marker+(1-marker)*age/.17);
    if(!hpx.locomoting&&age<.17+clips.Recover)return elapsedPose('Recover',age-.17,clips);
  }
  if(hpx.ground&&!hpx.locomoting&&u.martialGuard?.counter){
    return pose('Guard',skill==='S08'&&action.phase==='prepare'?age/clips.Guard:1);
  }
  if(action?.phase==='recovery'&&hpx.ground&&!hpx.locomoting&&age<clips.Recover){
    const clip=skill==='S07'&&action.stroke%2?'RecoverLeft':'Recover';
    return elapsedPose(clip,age,clips);
  }
  return null;
}
