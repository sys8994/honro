// A tool that changes its hold between clips by spinning in a closed fist.
//
// Seolo's bow is keyed on its own bone. Carried, it sat in her hand half a
// turn about the arrow's line from how she holds it to shoot, and the draw,
// the let-down and the recovery made up that half turn by spinning the bow
// like a propeller through her fingers. A bow's limbs mirror each other, so
// the carried bow turned exactly half a turn about that line looks the
// same and is in the shooting hold. Clips that carry it take that half
// turn; clips that pass between the two holds lose the spin: the bow's
// turn about the line, against the hand, is taken out frame by frame (it
// is the full half turn where they meet a carrying clip, none at the aim).
import {THREE} from '../../../topview/characters/world-api.mjs';
import {poser,sampleTimes,setTrack} from './compose.mjs';

const Q=()=>new THREE.Quaternion();

// rule: {tool, hand, axis:[x,y,z] in the tool's frame, as:{clip, phase}} — the clip pose whose hold is kept.
export function regrip(rig,clips,rule){
  const tool=rig.getObjectByName(rule.tool),hand=rig.getObjectByName(rule.hand),axis=new THREE.Vector3(...rule.axis).normalize();
  const hold=()=>tool.getWorldQuaternion(Q()).invert().multiply(hand.getWorldQuaternion(Q()));
  const like=clips.get(rule.as.clip),reference=poser(rig,like);
  reference.at(like.duration*rule.as.phase);
  const kept=hold().invert();
  reference.done();
  const changed=[];
  for(const clip of clips.values()){
    if(!clip.tracks.length)continue;
    const times=sampleTimes(clip,1/60),pose=poser(rig,clip);
    const turns=[],local=[];
    let last=null;
    for(const time of times){
      pose.at(time);
      const d=hold().multiply(kept);
      let turn=2*Math.atan2(d.x*axis.x+d.y*axis.y+d.z*axis.z,d.w);
      if(last!==null){while(turn-last>Math.PI)turn-=2*Math.PI;while(turn-last<-Math.PI)turn+=2*Math.PI;}
      last=turn;turns.push(turn);local.push(tool.quaternion.clone());
    }
    pose.done();
    const low=Math.min(...turns),high=Math.max(...turns),mean=turns.reduce((a,b)=>a+b,0)/turns.length;
    // One hold throughout: the mirror half turn, or nothing.
    const fixed=high-low<Math.PI/3?(Math.abs(mean)>Math.PI/2?Math.PI:0):null;
    if(fixed===0)continue;
    let was=null;
    const values=local.flatMap((rest,i)=>{
      const q=rest.multiply(Q().setFromAxisAngle(axis,fixed??turns[i]));
      if(was&&was.dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);
      was=q;return [q.x,q.y,q.z,q.w];
    });
    setTrack(clip,tool.name,'quaternion',times,values);
    changed.push(clip.name);
  }
  return changed;
}
