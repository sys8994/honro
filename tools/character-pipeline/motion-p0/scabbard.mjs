// Hwigyeom's scabbard over the draw, the strokes and the sheathing.
//
// While any of the blade is inside, the scabbard lies along it. The source
// kept the two straight lines together, but the blade is curved: drawn
// along a line it cut out through the wall. It slides along its own arc
// instead, and the scabbard is drawn back off the point at the end, so the
// blade is clear of the mouth before it turns away.
//
// Once empty it goes back to its place at the belt. The source left it a
// hand's breadth out in the air for the whole charge.
import {THREE} from '../../../topview/characters/world-api.mjs';
import {poser,sampleTimes,setTrack} from './compose.mjs';

const V=()=>new THREE.Vector3(),smooth=THREE.MathUtils.smoothstep;
// The blade's curve as the game shows it (hwigyeom-blade.mjs): a circle
// about (radius, from) in the blade's frame, +Y toward the point, +X the edge side.
const arc={radius:6.5,from:.2};
const mouth=V().set(0,.087,0);
// How far the scabbard is drawn back beyond the source by the time the point leaves it.
const back=.10;
// clip → phases: the hand takes the sword, the point leaves the mouth, the scabbard is home.
const draws={Draw:[.23,.75,.92],WaveDraw:[.23,.75,.92],RushDraw:[.23,.75,.9]};
// Recoveries bring it out to meet the blade where they run into the draw in reverse.
const returns=['Recover','RecoverLeft','WaveRecover','RushRecover'],out=[.24,.44];
const strokes=['Combo','DownSlash','Thrust','Slash','BackSlash','Spin','Wave','Rush','Dive','RushLand'];

const slide=(drawn,to=new THREE.Matrix4())=>{
  const turn=-drawn/arc.radius,c=Math.cos(turn),s=Math.sin(turn),{radius:x,from:y}=arc;
  return to.set(c,-s,0,x-c*x+s*y, s,c,0,y-s*x-c*y, 0,0,1,0, 0,0,0,1);
};
// How far out the blade is: where the slid mouth passes nearest the keyed one.
function drawnTo(point){
  let low=0,best=Infinity;
  for(let d=0;d<.9;d+=.002){
    const gap=mouth.clone().applyMatrix4(slide(d)).distanceToSquared(point);
    if(gap<best){best=gap;low=d;}
  }
  return low;
}

export function scabbard(rig,clips){
  const node=name=>rig.getObjectByName(name),sheath=node('Sheath'),sword=node('Sword');
  const rest={p:sheath.position.clone(),q:sheath.quaternion.clone()};
  const write=(clip,times,poses)=>{
    let last=null;
    for(const {q} of poses){if(last&&last.dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);last=q;}
    setTrack(clip,'Sheath','position',times,poses.flatMap(({p})=>p.toArray()));
    setTrack(clip,'Sheath','quaternion',times,poses.flatMap(({q})=>q.toArray()));
  };
  const between=(a,b,w)=>({p:a.p.clone().lerp(b.p,w),q:a.q.clone().slerp(b.q,w)});
  for(const [name,[take,clear,home]] of Object.entries(draws)){
    const clip=clips.get(name),times=sampleTimes(clip,1/60),pose=poser(rig,clip),relative=new THREE.Matrix4();
    let parted=null;
    const poses=times.map(time=>{
      const phase=time/clip.duration;
      pose.at(time);
      const keyed={p:sheath.position.clone(),q:sheath.quaternion.clone()};
      if(phase<=take)return keyed;
      if(phase<=clear+1e-6){
        const drawn=drawnTo(mouth.clone().applyMatrix4(relative.copy(sword.matrixWorld).invert().multiply(sheath.matrixWorld)))
          +back*smooth(phase,take+.12,clear);
        relative.copy(sheath.parent.matrixWorld).invert().multiply(sword.matrixWorld).multiply(slide(drawn));
        parted={p:V(),q:new THREE.Quaternion()};
        relative.decompose(parted.p,parted.q,V());
        return parted;
      }
      return between(parted,rest,smooth(phase,clear,home));
    });
    pose.done();
    write(clip,times,poses);
  }
  // Where the sheathing meets the draw (produce.mjs tails), relative to the hips.
  const draw=clips.get('Draw'),pose=poser(rig,draw);
  pose.at(draw.duration*draws.Draw[1]);
  const met={p:sheath.position.clone(),q:sheath.quaternion.clone()};
  pose.done();
  for(const name of returns){
    const clip=clips.get(name),times=sampleTimes(clip,1/60);
    write(clip,times,times.map(time=>between(rest,met,smooth(time/clip.duration,...out))));
  }
  for(const name of strokes)write(clips.get(name),[0],[{p:rest.p.clone(),q:rest.q.clone()}]);
}
