// Damheo's gourd in his right fist. The source keyed it level with the
// ground, lying along the sleeve as if it weighed nothing. He takes it off
// the belt by the neck and it hangs from the fist, trailing the hand while
// the arm lifts it. The mouth is the pivot and the launch socket, so the
// throw still leaves from the recorded point.
import {THREE} from '../../../topview/characters/world-api.mjs';
import {poser,setTrack} from './compose.mjs';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
const smooth=THREE.MathUtils.smoothstep;
// Phases: the fist takes it between `take`; the new one at the belt shows
// while the returning hand covers the place. Unseen, it goes home at the
// hand's own pace: nothing in the clip jumps.
const plan={GourdDraw:{take:[.32,.42],still:[.62,.88]},GourdThrow:{take:[.08,.15],still:[.24,.38],back:[.86,.95]}};
const length=.13; // metres from the neck to the middle of its belly: the pendulum

export function hangGourd(model,casts,seam){
  const rig=model.scene,node=name=>rig.getObjectByName(name),clips=new Map(model.animations.map(clip=>[clip.name,clip]));
  const gourd=node('Gourd'),mouth=node('GourdMouth'),hand=node('hand_r'),hips=node('pelvis');
  const at=item=>item.getWorldPosition(V()),turn=item=>item.getWorldQuaternion(Q());
  let pose=poser(rig,clips.get('Idle'));
  pose.at(0);
  const belt={p:hips.worldToLocal(at(gourd)),q:turn(hips).invert().multiply(turn(gourd))},hung=turn(gourd);
  // Hanging, its belly is straight under the mouth.
  const belly=V(-.171,.784,.191).sub(at(mouth)).normalize();
  pose.done();
  const cast=clips.get('GourdThrow'),phase=casts.GourdThrow.phase;
  pose=poser(rig,cast);
  pose.at(cast.duration*phase);
  const sent=hand.worldToLocal(at(mouth));
  // Charged, the neck runs through the closed fingers; at the launch the
  // mouth is where the socket was recorded.
  pose.at(cast.duration*seam);
  const fist=['index_02_r','middle_02_r','ring_02_r','thumb_03_r','hand_r'].reduce((sum,name)=>sum.add(at(node(name))),V()).multiplyScalar(.2);
  const grip=hand.worldToLocal(fist);
  pose.done();
  const plumb=Q().setFromUnitVectors(belly,V(0,-1,0)).multiply(hung);
  for(const [name,{take,still,back}] of Object.entries(plan)){
    const clip=clips.get(name),count=Math.round(clip.duration*60),times=Array.from({length:count+1},(_,i)=>i*clip.duration/count);
    const out=name==='GourdThrow'?clip.duration*phase:null;
    if(out!==null)times.push(out,out+1e-3);
    times.sort((a,b)=>a-b);
    pose=poser(rig,clip);
    const positions=[],rotations=[],scales=[];
    let bob=null,was=null,last=0;
    for(const time of times){
      pose.at(time);
      const t=time/clip.duration,held=out!==null&&time>out?1-smooth(t,phase,back[0]):smooth(t,...take);
      const pivot=hand.localToWorld(grip.clone().lerp(sent,out===null?0:smooth(t,seam,phase))).add(V(0,out===null?.03:.03*(1-smooth(t,seam,phase)),0)),dt=time-last;last=time;
      // A damped pendulum under the fist.
      if(!bob){bob=pivot.clone().add(V(0,-length,0));was=bob.clone();}
      else if(dt>1e-4){
        const drag=Math.exp(-9*dt),step=bob.clone().sub(was).multiplyScalar(drag);
        was.copy(bob);bob.add(step);bob.y-=9.8*dt*dt;
        bob.sub(pivot).setLength(length).add(pivot);
      }
      // It trails by no more than a held weight does, and is still by `still`.
      const swing=Q().setFromUnitVectors(V(0,-1,0),bob.clone().sub(pivot).normalize());
      const angle=2*Math.acos(Math.min(1,Math.abs(swing.w)));
      const swung=Q().slerp(swing,Math.min(1,.6/Math.max(angle,1e-6))*(1-smooth(t,...still))).multiply(plumb);
      const home={p:hips.localToWorld(belt.p.clone()),q:turn(hips).multiply(belt.q)};
      const q=home.q.clone().slerp(swung,held);
      const p=home.p.clone().lerp(pivot.clone().sub(mouth.position.clone().applyQuaternion(swung)),held);
      positions.push(...gourd.parent.worldToLocal(p).toArray());
      rotations.push(...turn(gourd.parent).invert().multiply(q).toArray());
      const size=out===null||time<=out?1:Math.max(.001,smooth(t,...back));
      scales.push(size,size,size);
    }
    pose.done();
    setTrack(clip,'Gourd','position',times,positions);
    setTrack(clip,'Gourd','quaternion',times,rotations);
    setTrack(clip,'Gourd','scale',times,scales);
    setTrack(clip,'GourdMouth','position',[0],mouth.position.toArray());
  }
}
