import {THREE} from '../characters/world-api.mjs';

// One frame of an anatomical arm reach: put the wrist at a point with the
// hand turned a given way, choosing where the elbow goes so that shoulder,
// forearm and wrist stay inside what a body allows. A hand asked further
// than the wrist goes stops at its limit (the held tool then follows the
// line a little less closely). Used by first-person holds, where the hand
// presents a blade along a line the clip under it never authored.
//
// This is the per-frame form of the motion bake's limb solve
// (tools/character-pipeline/motion-p0/solve.mjs: limbs, strain, easeHand)
// and reads the same joint measures; `ranges` must match its hard limits
// (topview/tests/hand-reach.test.mjs checks that).
export const ranges=Object.freeze({
  shoulder:{hard:[-80,125],lift:-25},
  forearmTurn:100,wristFlex:90,wristSide:50,elbowFold:150
});

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
const deg=180/Math.PI,rad=Math.PI/180;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const over=(value,lo,hi)=>value<lo?lo-value:value>hi?value-hi:0;
const P=bone=>bone.getWorldPosition(V()),R=bone=>bone.getWorldQuaternion(Q());
// The 36 elbow trials share calculation space within this limb. Only
// the chosen direction, normal and joint positions outlive a trial.
function signedAbout(from,to,axis,{x,y,z}){
  x.copy(from).addScaledVector(axis,-from.dot(axis));
  y.copy(to).addScaledVector(axis,-to.dot(axis));
  if(x.lengthSq()<1e-10||y.lengthSq()<1e-10)return 0;
  return Math.atan2(z.crossVectors(x,y).dot(axis),x.dot(y))*deg;
}
function basis(axis,hinge,{x,y,z,matrix}){
  x.copy(axis).normalize();
  z.crossVectors(x,hinge).normalize();
  return matrix.makeBasis(x,y.crossVectors(z,x),z);
}
function frameTo(local,axis,hinge,trial){
  return Q().setFromRotationMatrix(basis(axis,hinge,trial).multiply(local.inverse));
}

// The arm as the bind pose has it (call on a rig still at rest).
export function armLimb(rig,s){
  const node=name=>rig.getObjectByName(name);
  const names=[`upperarm_${s}`,`lowerarm_${s}`,`hand_${s}`,'spine_03',`middle_01_${s}`,`pinky_01_${s}`,`index_01_${s}`];
  if(names.some(name=>!node(name)))return null;
  rig.updateWorldMatrix(true,true);
  const [A,B,C,base,middle,pinky,index]=names.map(node);
  const u=P(B).sub(P(A)).normalize(),f=P(C).sub(P(B)).normalize(),hinge=V().crossVectors(u,f).normalize();
  const baseInv=R(base).invert(),down=V(0,-1,0);
  const along=P(middle).sub(P(C)).normalize(),across=P(pinky).sub(P(index)).normalize();
  const palm=V().crossVectors(along,across).normalize(),side=V().crossVectors(palm,along).normalize();
  const endInv=R(C).invert();
  const trial={x:V(),y:V(),z:V(),matrix:new THREE.Matrix4(),u:V(),f:V(),w:V(),e:V(),n:V(),n0:V(),inv:Q(),q:Q()};
  function local(bone,along){
    const inv=R(bone).invert(),axis=along.clone().applyQuaternion(inv),normal=hinge.clone().applyQuaternion(inv);
    return {axis,inverse:basis(axis,normal,trial).clone().transpose()};
  }
  return {sign:s==='l'?1:-1,bones:[A,B,C],base,trial,
    lengths:[P(A).distanceTo(P(B)),P(B).distanceTo(P(C))],
    local:[local(A,u),local(B,f)],
    neutral:{dir:down.clone().applyQuaternion(baseInv),hinge:hinge.clone().applyQuaternion(Q().setFromUnitVectors(u,down)).applyQuaternion(baseInv)},
    up:V(0,1,0).applyQuaternion(baseInv),rest:baseInv.clone(),
    end:{side:side.applyQuaternion(endInv),palm:palm.applyQuaternion(endInv),fore:f.clone().applyQuaternion(endInv),
      rel:R(B).invert().multiply(R(C))}};
}

// What an arm pose asks of shoulder, forearm and wrist (degrees).
export function armStrain(limb,base,root,mid,end,endRot){
  const {trial}=limb,{u,f,w,e,n,n0,inv,q}=trial;
  u.subVectors(mid,root).normalize();
  f.subVectors(end,mid).normalize();
  w.subVectors(end,root).normalize();
  e.subVectors(mid,root);
  e.addScaledVector(w,-e.dot(w));
  if(e.lengthSq()<1e-10)return null;
  const normal=V().crossVectors(e.normalize(),w).normalize();
  inv.copy(base).invert();
  const d=u.applyQuaternion(inv);
  n.copy(normal).applyQuaternion(inv);
  n0.copy(limb.neutral.hinge).applyQuaternion(q.setFromUnitVectors(limb.neutral.dir,d));
  const turn=signedAbout(n0,n,d,trial)*limb.sign;
  const raised=Math.acos(clamp(-d.dot(limb.up),-1,1))*deg,lift=clamp(raised/90,0,1),pole=clamp((raised-120)/50,0,1)*90;
  const range=[ranges.shoulder.hard[0]+ranges.shoulder.lift*lift-pole,ranges.shoulder.hard[1]+pole];
  const lower=frameTo(limb.local[1],f,normal,trial);
  const rel=lower.invert().multiply(endRot).multiply(q.copy(limb.end.rel).invert());
  const axis=limb.local[1].axis,dot=rel.x*axis.x+rel.y*axis.y+rel.z*axis.z;
  let twist=2*Math.atan2(dot,rel.w)*deg;if(twist>180)twist-=360;if(twist<-180)twist+=360;
  const fore=f.applyQuaternion(q.copy(endRot).invert());
  return {normal,turn,range,forearmTurn:twist,
    wristFlex:signedAbout(limb.end.fore,fore,limb.end.side,trial),wristSide:signedAbout(limb.end.fore,fore,limb.end.palm,trial)};
}

const margin=4;
function excess(s){
  return over(s.turn,...s.range)*3+Math.max(0,Math.abs(s.forearmTurn)-ranges.forearmTurn+margin)+
    Math.max(0,Math.abs(s.wristFlex)-ranges.wristFlex+margin)+Math.max(0,Math.abs(s.wristSide)-ranges.wristSide+margin);
}
// Comfort inside the limits: the middle of each range is easiest.
const comfort=s=>(s.forearmTurn/75)**2+(s.wristFlex/65)**2+(s.wristSide/30)**2+(over(s.turn,-55,90)/20)**2;

// The hand turned no further than wrist and forearm go (easeHand).
function easeHand(limb,base,root,mid,end,endRot){
  let q=endRot.clone(),s=armStrain(limb,base,root,mid,end,q);
  const f=end.clone().sub(mid).normalize();
  const tries=[['forearmTurn',ranges.forearmTurn,()=>f],
    ['wristSide',ranges.wristSide,()=>limb.end.palm.clone().applyQuaternion(q)],
    ['wristFlex',ranges.wristFlex,()=>limb.end.side.clone().applyQuaternion(q)]];
  for(let pass=0;pass<4&&s;pass++){
    let changed=false;
    for(const [key,limit,axisOf] of tries){
      const beyond=Math.abs(s[key])-(limit-margin);
      if(beyond<=0)continue;
      const axis=axisOf();
      let best=null;
      for(const sign of [1,-1]){
        const t=Q().setFromAxisAngle(axis,sign*beyond*rad).multiply(q),m=armStrain(limb,base,root,mid,end,t);
        if(m&&(!best||Math.abs(m[key])<Math.abs(best.m[key])))best={t,m};
      }
      if(!best)continue;
      q=best.t;s=best.m;changed=true;
    }
    if(!changed)break;
  }
  return q;
}

const steps=36;
// Place the arm: wrist at `wrist`, hand turned `endRot` (world). `state`
// carries the elbow's side between frames so it never jumps. Given a
// `roll` axis (a held blade's line, world) and its `pivot` (the grip, in
// the hand's frame), the hand may also turn about that line up to ±90°
// where that is easier on the wrist: the blade keeps its line, its edge
// gives a little.
const coarse=[0,-30,30,-60,60,-90,90],fine=[0,-5,5,-10,10];
export function reachHand(limb,wrist,endRot,state={},{roll=null,pivot=null}={}){
  if(roll){
    let best=null;
    // The first frame looks over the whole turn; after that the hand only
    // eases from where it was.
    const rolls=state.roll===undefined?coarse:fine.map(d=>clamp(state.roll+d,-90,90));
    for(const angle of rolls){
      const turn=Q().setFromAxisAngle(roll,angle*rad),q=turn.clone().multiply(endRot);
      // Turning about the grip moves the wrist round it.
      const at=pivot?wrist.clone().add(pivot.clone().applyQuaternion(endRot)).sub(pivot.clone().applyQuaternion(q)):wrist;
      const trial=solve(limb,at,q,state,(angle/60)**2+((angle-(state.roll??angle))/25)**2);
      if(trial&&(!best||trial.cost<best.cost))best={...trial,angle};
    }
    if(!best)return state;
    state.roll=best.angle;
    return place(limb,best,state);
  }
  const trial=solve(limb,wrist,endRot,state,0);
  return trial?place(limb,trial,state):state;
}

function solve(limb,wrist,endRot,state,extra){
  const [A,B,C]=limb.bones,base=R(limb.base),root=P(A),[l1,l2]=limb.lengths;
  const line=wrist.clone().sub(root),w=line.clone().normalize();
  const least=Math.sqrt(l1*l1+l2*l2-2*l1*l2*Math.cos((180-ranges.elbowFold)*rad));
  const reach=clamp(line.length(),least,(l1+l2)*.999),end=root.clone().addScaledVector(w,reach);
  const a=(l1*l1-l2*l2+reach*reach)/(2*reach),r=Math.sqrt(Math.max(1e-8,l1*l1-a*a));
  const centre=root.clone().addScaledVector(w,a);
  const e1=V(0,-1,0).addScaledVector(w,w.y);
  if(e1.lengthSq()<1e-6)e1.set(1,0,0).addScaledVector(w,-w.x);
  e1.normalize();
  const e2=V().crossVectors(w,e1);
  // A held arm's elbow hangs down and a little out from the body; the
  // reach keeps to that side (two elbow sides can both fit one hand, and
  // the arm must never swap between them), and near last frame's.
  const natural=V(limb.sign*.6,-1,-.15).applyQuaternion(base);natural.addScaledVector(w,-natural.dot(w));
  const was=state.elbow?.clone().addScaledVector(w,-state.elbow.dot(w));
  if(natural.lengthSq()>1e-8)natural.normalize();
  if(was&&was.lengthSq()>1e-8)was.normalize();
  let best=null;
  for(let k=0;k<steps;k++){
    const phi=k*2*Math.PI/steps,dir=e1.clone().multiplyScalar(Math.cos(phi)).addScaledVector(e2,Math.sin(phi));
    const mid=centre.clone().addScaledVector(dir,r),s=armStrain(limb,base,root,mid,end,endRot);
    if(!s)continue;
    let cost=excess(s)*10+comfort(s);
    const near=v=>v&&v.lengthSq()>1e-8?Math.acos(clamp(dir.dot(v),-1,1))*deg:0;
    cost+=(near(natural)/50)**2+(near(was)/12)**2*(was?1:0);
    if(!best||cost<best.cost)best={cost,dir,mid,s};
  }
  if(best)best={...best,cost:best.cost+extra,root,end,endRot,base};
  return best;
}

function place(limb,best,state){
  const [A,B,C]=limb.bones,{root,end,endRot,base}=best;
  state.elbow=best.dir.clone();
  const u=best.mid.clone().sub(root).normalize(),f=end.clone().sub(best.mid).normalize();
  const hand=easeHand(limb,base,root,best.mid,end,endRot);
  const hinge=frameTo(limb.local[1],f,best.s.normal,limb.trial);
  const turn=armStrain(limb,base,root,best.mid,end,hand)?.forearmTurn??0;
  // The forearm carries part of the hand's turn, as radius over ulna does.
  const rots=[frameTo(limb.local[0],u,best.s.normal,limb.trial),
    Q().setFromAxisAngle(f,clamp(turn,-100,100)*.4*rad).multiply(hinge),hand];
  [A,B,C].forEach((bone,i)=>{
    bone.quaternion.copy(R(bone.parent).invert().multiply(rots[i]));
    bone.updateWorldMatrix(false,true);
  });
  return state;
}
