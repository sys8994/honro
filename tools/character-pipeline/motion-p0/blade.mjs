// A sword stroke whose path is authored anew between two of its shipped
// poses; the hand is solved onto it afterwards (compose.mjs grips).
//
// strokes: {Clip:[[phase],[phase,{grip:[x,y,z],dir:[x,y,z]}],…,[phase]]}, the grip
// and the way the blade points in the actor's own frame, metres. The first
// and last keys only name phases: the stroke leaves and meets the shipped
// path there, so a contact marker at the last key stays where it is judged.
import {THREE} from '../../../topview/characters/world-api.mjs';
import {poser,sampleTimes,setTrack,spline} from './compose.mjs';

const V=(...v)=>new THREE.Vector3(...v),Q=()=>new THREE.Quaternion();
export function strike(rig,clips,strokes){
  const node=name=>rig.getObjectByName(name),sword=node('Sword'),hilt=node('SwordGrip');
  for(const [name,keys] of Object.entries(strokes)){
    const clip=clips.get(name),times=sampleTimes(clip,1/60),pose=poser(rig,clip);
    const from=keys[0][0],to=keys.at(-1)[0];
    const at=phase=>{
      pose.at(phase*clip.duration);
      return {grip:hilt.getWorldPosition(V()),q:sword.getWorldQuaternion(Q())};
    };
    const a=at(from),b=at(to),up=V(0,1,0);
    const rows=[[from,a.grip,up.clone().applyQuaternion(a.q)],...keys.slice(1,-1).map(([t,{grip,dir}])=>[t,V(...grip),V(...dir).normalize()]),
      [to,b.grip,up.clone().applyQuaternion(b.q)]];
    const curve=pick=>{const f=[0,1,2].map(i=>spline(rows.map(r=>[r[0],r[pick].getComponent(i)])));return t=>V(...f.map(g=>g(t)));};
    const grip=curve(1),dir=curve(2),handle=hilt.position.clone();
    // The blade swings without rolling; what roll is left at the end is spread over the stroke.
    const inside=[];
    let q=a.q.clone(),last=rows[0][2];
    for(const time of times){
      const phase=time/clip.duration;
      if(phase<=from||phase>=to)continue;
      const now=dir(phase).normalize();
      q=Q().setFromUnitVectors(last,now).multiply(q).normalize();last=now;
      inside.push({phase,q:q.clone(),now});
    }
    q=Q().setFromUnitVectors(last,rows.at(-1)[2]).multiply(q);
    const left=q.clone().invert().multiply(b.q),roll=2*Math.atan2(left.y,left.w),turn=roll>Math.PI?roll-2*Math.PI:roll<-Math.PI?roll+2*Math.PI:roll;
    const positions=[],rotations=[];
    let before=null;
    for(const time of times){
      const phase=time/clip.duration,mine=inside.find(row=>row.phase===phase);
      pose.at(time);
      if(mine){
        const world=mine.q.clone().multiply(Q().setFromAxisAngle(up,turn*THREE.MathUtils.smoothstep(phase,from,to)));
        const origin=grip(phase).sub(handle.clone().applyQuaternion(world)),hand=sword.parent;
        sword.position.copy(hand.worldToLocal(origin));
        sword.quaternion.copy(hand.getWorldQuaternion(Q()).invert().multiply(world));
      }
      const local=sword.quaternion.clone();
      if(before&&before.dot(local)<0)local.set(-local.x,-local.y,-local.z,-local.w);
      before=local;
      positions.push(...sword.position.toArray());rotations.push(...local.toArray());
    }
    pose.done();
    setTrack(clip,'Sword','position',times,positions);
    setTrack(clip,'Sword','quaternion',times,rotations);
  }
}
