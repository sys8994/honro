import {poseOf} from './actors.mjs';
import {center} from './terrain.mjs';
import {actorKind} from './body.mjs';

const kinds={archer:'seolo',mage:'damheo',knight:'hwigyeom',occultist:'sodan'};
const speed={seolo:2.71,damheo:2.45,hwigyeom:2.70,sodan:2.68};
// A full two-step cycle measured from the individual GLB foot excursion.
const partyStride={seolo:1.46,damheo:1.72,hwigyeom:1.78,sodan:1.74};
const patternClips={release:'Attack',merge:'Attack',link:'Attack',recover:'Recover'};
const wrap=value=>((value%1)+1)%1;
export const yaw=bearing=>{
  const theta=bearing*Math.PI/4,x=Math.sin(theta),y=2*Math.cos(theta);
  return Math.atan2(y-x,y+x);
};
export const playable=new Set(Object.values(kinds));
export function kindOf(u){
  if(u.partyKind)return u.partyKind;
  if(u.summonKind)return 'summon_'+u.summonKind;
  const kind=actorKind(u);
  return u.side===1||u.side===0&&!u.summoned&&playable.has(kind)?kind:null;
}
export function visualHeading(u,warning,motion,fallback){
  if(warning?.impact&&warning.origin)return {x:warning.impact.x-warning.origin.x,y:warning.impact.y-warning.origin.y};
  return motion?.heading??u.tvHeading??{x:fallback,y:0};
}

export class ActorMotion {
  constructor(manifest){
    this.manifest=manifest;
    this.playerState=new Map();
    this.launches=new Map();
    this.motions=new WeakMap();
  }

  strideMeters(kind){return partyStride[kind]??this.manifest[kind].strideM??1.2;}

  recordMotion(scene,event){
    const launch=event.type==='topviewActorLaunch';
    const name=launch||event.executed?'Attack':patternClips[event.phase];
    if(!name)return;
    let signals=this.motions.get(scene);
    if(!signals){signals=new Map();this.motions.set(scene,signals);}
    const actor=scene.lastEngine?.unit(event.id),foot=actor&&center(actor);
    const heading=foot&&Number.isFinite(event.x)&&Number.isFinite(event.y)?{x:event.x-foot.x,y:event.y-foot.y}:null;
    signals.set(event.id,{name,heading,launch,executed:event.executed,at:performance.now()/1000});
  }

  player(u,kind,projection,seconds,charging,active,motion,unitsPerMeter=0){
    const pose=poseOf(u,charging,active===u.id),clips=this.manifest[kind].clips;
    const warning=u.side===1?u.honroMonsterWindup:null;
    const wanted=pose==='dead'||pose==='hurt'?pose:warning?'prepare':pose;
    const h=visualHeading(u,warning,motion,1);
    const heading=projection.forward(h.x,h.y),bearing=-Math.atan2(heading.x,heading.y)/(Math.PI/4);
    const stride=u.tvStride??0,last=this.playerState.get(u.id);
    const advance=Math.max(0,stride-(last?.stride??stride));
    const walk=(last?.walk??0)+(unitsPerMeter?advance/unitsPerMeter:advance*Math.hypot(heading.x,heading.y/.5)/40);
    const strideLength=unitsPerMeter?this.strideMeters(kind):clips.Walk*speed[kind];
    const step=wrap(walk/strideLength);
    const state=last?.wanted===wanted?last:{wanted,at:seconds,stride,walk,stepAt:last?.step??step};
    state.stride=stride;state.walk=walk;
    this.playerState.set(u.id,state);
    let elapsed=seconds-state.at,clip='Idle',phase=wrap(seconds/clips.Idle);
    if(wanted==='prepare'){
      if(elapsed<(clips.Draw??0)){clip='Draw';phase=elapsed/clips.Draw;}
      else {clip=clips.Hold?'Hold':'Draw';phase=1;}
    }else if(wanted==='attack'||wanted==='recover'){
      if(last?.wanted==='attack'&&wanted==='recover'){state.at=last.at;elapsed=seconds-state.at;}
      const action=kind==='seolo'?'Release':'Skill';
      if(elapsed<clips[action]){clip=action;phase=elapsed/clips[action];}
      else if(kind==='seolo'&&clips.Recover){clip='Recover';phase=Math.min(1,(elapsed-clips[action])/clips.Recover);}
      else{clip=action;phase=1;}
    }else if(wanted==='hurt'||wanted==='dead'){
      clip=wanted==='hurt'?'Hurt':'Death';phase=Math.min(1,elapsed/(clips[clip]??1));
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
    return {id:u.id,kind,clip,phase,yaw:yaw(bearing),active:u.id===active};
  }

  creature(u,kind,projection,seconds,active,motion){
    const clips=this.manifest[kind].clips,warning=u.honroMonsterWindup||u.enemyEffectCast;
    const heading=visualHeading(u,warning,motion,-1);
    const h=projection.forward(heading.x,heading.y);
    const bearing=-Math.atan2(h.x,h.y)/(Math.PI/4);
    const pose=poseOf(u,false,active===u.id);
    const launch=this.launches.get(u.id);
    const recentlyFired=launch&&launch.age<(clips.Attack??0);
    const wanted=pose==='dead'||pose==='hurt'?pose:warning?'prepare':recentlyFired?'attack':pose;
    const struck=u.beastAction?.struck;
    const phaseAt=(clip,elapsed)=>Math.max(0,Math.min(1,elapsed/(clips[clip]??1)));
    const last=this.playerState.get(u.id),stride=u.tvStride??0;
    const distance=(last?.distance??0)+Math.max(0,stride-(last?.stride??stride))*Math.hypot(h.x,h.y/.5)/40;
    const state=last?.wanted===wanted?last:{wanted,at:seconds,distance,stride};
    state.stride=stride;state.distance=distance;
    this.playerState.set(u.id,state);
    const t=seconds-state.at;
    let clip='Idle',phase=wrap((seconds+(u.id.length%7)*.19)/clips.Idle);
    if(wanted==='walk'){
      clip='Walk';phase=wrap(distance/(this.manifest[kind].strideM??.7));
    }else if(wanted==='prepare'){
      clip='Prepare';phase=u.beastAction?Math.min(1,u.beastAction.elapsed/.42):phaseAt(clip,t);
    }else if(wanted==='attack'){
      clip='Attack';
      phase=u.beastAction?Math.max(struck ? .49 : 0,Math.min(1,(u.beastAction.elapsed-.42)/.22)):phaseAt(clip,recentlyFired?launch.age:t);
    }else if(wanted==='recover'){
      clip='Recover';phase=u.beastAction?Math.min(1,(u.beastAction.elapsed-.64)/.42):phaseAt(clip,t);
    }else if(wanted==='hurt'||wanted==='dead'){
      clip=wanted==='hurt'?'Hurt':'Death';phase=phaseAt(clip,t);
    }
    if(motion&&!warning&&wanted!=='hurt'&&wanted!=='dead')({name:clip,phase}=motion);
    return {id:u.id,kind,clip,phase,yaw:yaw(bearing),active:active===u.id};
  }

  signalledMotion(signals,u,clips,seconds,entry){
    const event=signals?.get(u.id);
    if(!event)return null;
    let name=event.name;
    if(name==='Attack'&&!clips.Attack)name=event.launch?(clips.Release?'Release':'Skill'):'Cast';
    const elapsed=seconds-event.at,duration=clips[name];
    if((event.launch||event.executed)&&!event.acknowledged){
      const rendered=entry?.sample?.clip===name&&entry.sample.sampledAt>=event.at&&entry.sample.phase>=.45;
      event.acknowledged=rendered;
      // A slow frame can outlast the flight. Submit its release pose once,
      // within the existing recovery window, before advancing to recovery.
      if(!rendered&&elapsed<duration+(clips.Recover??0)){
        return {name,phase:Math.min(.52,elapsed/duration),heading:event.heading};
      }
    }
    if(elapsed<duration)return {name,phase:elapsed/duration,heading:event.heading};
    if(event.name==='Attack'&&clips.Recover){
      const phase=(elapsed-duration)/clips.Recover;
      if(phase<1||u.anim>.13)return {name:'Recover',phase:Math.min(phase,1),heading:event.heading};
    }
    signals.delete(u.id);
    return null;
  }
}
