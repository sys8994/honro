import {THREE} from '../../../characters/world-api.mjs';
import {handsTo} from './folk.mjs';

// Neighbours whose own hands no longer obey them. The hands want forward and
// drag the arms along; the rest of the body leans away from them. What holds
// the hands is a cord at each wrist. Once the soul has gone they come down, are
// looked at, and lie in the lap.
const past=new THREE.Vector3();
const {clamp,smoothstep}=THREE.MathUtils,v=new THREE.Vector3(),grasp=[new THREE.Vector3(),new THREE.Vector3()];
const jerk=(t,k)=>Math.max(0,Math.sin(t*1.9+k*5)*Math.sin(t*.71+k*3)*Math.sin(t*.37+k))**2;

/** hold: 1 while the soul has them, 0 once it is gone. `toward`: a world point the hands want. */
export function poseSeized(entry,{hold,toward,seconds,still=false,look=0}){
  const s=entry.stagger??0,t=still?s*9:seconds+s*30,own=entry.seized??={hold,at:seconds};
  const dt=clamp(seconds-own.at,0,.1);own.at=seconds;
  own.hold=own.hold<hold?Math.min(hold,own.hold+dt*2):Math.max(hold,own.hold-dt*.72);
  const had=own.hold,force=smoothstep(had,0,.8);
  if(had>0){
    // How far the arms get is a matter of the cords, not of the hands.
    let turn=0,near=.35;
    if(toward){
      entry.root.worldToLocal(v.copy(toward));
      turn=clamp(Math.atan2(v.x,Math.max(.2,v.z)),-.75,.75);near=.35+.65*(1-smoothstep(Math.hypot(v.x,v.z),2.2,9));
    }
    const pull=.5+.5*near,hands=[0,1].map(i=>{
      const d=i?-1:1,j=jerk(t,i),shake=.010*pull*Math.sin(t*(27+i*4)),up=.34+.05*Math.sin(t*.9+i*2)+.13*j;
      const wide=.225+.05*Math.sin(t*.63+i),far=.425+.085*pull*(.6+.4*j);
      return [d*wide+Math.sin(turn)*far*.6+shake,up+shake,far*Math.cos(turn*.7)];
    });
    const b=handsTo(entry,...hands,force),away=Math.sin(t*.43)>-.2?1:-1;
    own.away=(own.away??away)+(away-(own.away??away))*Math.min(1,dt*1.6);
    // The back resists, one knee gives, the face will not look at what the hands are doing.
    b.core.rotateX((-.17-.05*jerk(t,2)+.03*Math.sin(t*1.3))*force);b.core.rotateY((turn*.35+.05*Math.sin(t*.8))*force);b.core.rotateZ(.05*Math.sin(t*.57)*force);
    b.head.rotateY((-turn*.3+own.away*.50)*force);b.head.rotateX((.17+.08*Math.sin(t*.7))*force);b.head.rotateZ(own.away*.10*force);
  }
  const freed=1-smoothstep(had,0,.5);
  if(look>0&&freed>0){
    // Are they mine again? Palms up, close to the face, then open and shut.
    const w=freed*look,b=handsTo(entry,[.095,.235+.012*Math.sin(t*1.1),.285],[-.085,.215+.012*Math.sin(t*1.1+1),.295],w);
    b.head.rotateX(.42*w);b.core.rotateX(.10*w);
  }
  return had;
}
/** Where the wrists are now, in the world. */
/** Where something held would lie: a hand's breadth past the wrists. */
export function palms(entry){
  const at=wrists(entry);
  return ['foreL','foreR'].map((name,i)=>{
    const elbow=entry.rig.getObjectByName(name)?.getWorldPosition(past);
    return at[i]&&elbow?at[i].addScaledVector(elbow.sub(at[i]).normalize(),-.085):null;
  });
}
export function wrists(entry){
  entry.root.updateWorldMatrix(true,true);
  return ['handL','handR'].map((name,i)=>entry.rig.getObjectByName(name)?.getWorldPosition(grasp[i])??null);
}
