import {THREE} from '../characters/world-api.mjs';
import {reachHand} from './hand-reach.mjs';

// The companions' arms in a gesture are led by the hand: where it goes and
// which way it is turned. Shoulder, elbow and collarbone follow from that, so
// an arm folds on its way up and opens on its way out.
//   at       from the shoulder, in lengths of the arm: [away from the body, up, ahead]
//   fingers  where they point, palm: where it looks (same axes)
//   by       a hand with something in it only shifts by this much
//   elbow    the side it goes to; down and close to the body unless told
const poses={
  beckon:{r:{at:[.16,-.34,.60],fingers:[-.15,.30,1],palm:[-.25,1,-.2]}},
  testify:{r:{at:[-.30,-.30,.34],fingers:[-1,.35,.12],palm:[-.1,-.1,-1]}},
  point:{r:{at:[.06,-.10,.88],fingers:[-.02,.04,1],palm:[-.8,-.55,0]}},
  pointFar:{r:{at:[.10,.08,.95],fingers:[0,.10,1],palm:[-.7,-.7,0]}},
  shade:{r:{elbow:[.8,-.7,.2],at:[-.10,.47,.36],fingers:[-1,.16,.10],palm:[0,-.75,-.6]}},
  bowLow:{l:{by:[-.02,.04,.10]},r:{at:[.03,-.76,.46],fingers:[-.35,-.9,.25],palm:[-.6,0,-.8]}},
  bowHead:{l:{by:[-.02,.03,.08]},r:{at:[.03,-.78,.42],fingers:[-.35,-.9,.20],palm:[-.6,0,-.8]}},
  resolve:{r:{at:[.04,-.66,.34],fingers:[-.15,-.35,1],palm:[-1,0,0]}},
  staffSet:{l:{by:[.03,.05,.12]},r:{at:[.12,-.72,.24],fingers:[-.1,-.8,.5],palm:[-1,0,-.2]}},
  inspect:{r:{at:[-.04,-.34,.70],fingers:[-.15,-.45,1],palm:[-.2,-1,-.4]}},
  reach:{r:{at:[.04,-.16,.86],fingers:[-.05,.05,1],palm:[-.85,-.5,0]}},
  recover:{l:{by:[0,.05,.06]},r:{at:[-.24,-.44,.30],fingers:[-1,.20,.10],palm:[0,-.05,-1]}},
  brace:{l:{by:[.08,.16,.20]},r:{at:[.18,-.28,.56],fingers:[-.2,1,.25],palm:[-.1,-.2,1]}},
  release:{l:{by:[.12,.06,.06]},r:{at:[.38,-.72,.34],fingers:[.35,-.75,.55],palm:[-.25,.35,1]}},
  guard:{l:{by:[.08,.12,.14]},r:{at:[.26,-.44,.50],fingers:[-.15,.20,1],palm:[-.55,-.8,0]}},
  exhausted:{l:{by:[0,-.02,.06]},r:{at:[.02,-.93,.20],fingers:[0,-1,.15],palm:[-.8,0,-.6]}},
};
// Waking stiff shoulders: up past the face with the elbows folded, all the way
// up, held, then wide open and down.
export const stretchSeconds=5.4;
const stretch=[
  [0,null],
  [.85,{at:[-.10,.04,.44],fingers:[-.35,.95,.10],palm:[.2,-.05,-1]}],
  [1.75,{elbow:[1,-.1,.35],at:[.07,.92,.10],fingers:[-.25,1,.05],palm:[.1,.15,1]}],
  [2.95,{elbow:[1,-.1,.35],at:[.14,.94,-.04],fingers:[-.10,1,-.10],palm:[.25,.20,1]}],
  [3.75,{elbow:[.2,-1,-.3],at:[.83,.34,-.02],fingers:[1,.45,-.05],palm:[.15,-.3,1]}],
  [4.45,{at:[.62,-.62,.12],fingers:[.65,-.75,.15],palm:[-.5,-.35,.7]}],
  [stretchSeconds,null],
];

const V=(...a)=>new THREE.Vector3(...a),Q=()=>new THREE.Quaternion();
const point=bone=>bone.getWorldPosition(V()),turn=bone=>bone.getWorldQuaternion(Q());
const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

const hang=[.30,-1,-.25];
function stretchAt(age){
  let i=stretch.findIndex(([t])=>t>age);if(i<1)return null;
  const [t0,a]=stretch[i-1],[t1,b]=stretch[i],u=ease((age-t0)/(t1-t0));
  if(!a||!b)return {pose:a??b,weight:b?u:1-u};
  return {weight:1,pose:{at:mix(a.at,b.at,u),fingers:mix(a.fingers,b.fingers,u),palm:mix(a.palm,b.palm,u),elbow:mix(a.elbow??hang,b.elbow??hang,u)}};
}

function lead(entry,side,{at,by,fingers,palm,elbow=hang},weight,holds,keep){
  const limb=entry.gestureArms[side],[A,B,C]=limb.bones;
  const span=limb.lengths[0]+limb.lengths[1],body=turn(limb.base).multiply(limb.rest);
  const way=([out,up,ahead])=>V(out*limb.sign,up,ahead).applyQuaternion(body);
  const collar=A.parent;for(const bone of [A,B,C])keep(entry,bone);
  const from=point(C).sub(point(A)).applyQuaternion(body.clone().invert()).divideScalar(span);
  const own=[from.x*limb.sign,from.y,from.z];
  // A hand with a weapon in it goes a third of the way and stays turned as it was.
  const goal=by?own.map((v,i)=>v+by[i]):holds?mix(own,at,.34):at;
  const path=mix(own,goal,weight);path[0]+=.10*Math.sin(Math.PI*weight)*(by||holds?0:1);
  // The elbow leaves its place in the clip as the hand does; no memory between frames.
  const line=point(C).sub(point(A)).normalize(),bend=point(B).sub(point(A));
  bend.addScaledVector(line,-bend.dot(line)).normalize().lerp(way(elbow).normalize(),by||holds?weight*.3:weight);
  const hand=turn(C);
  if(!by&&!holds){
    const along=way(fingers).normalize(),face=way(palm);face.addScaledVector(along,-face.dot(along)).normalize().multiplyScalar(-limb.sign);
    const wanted=new THREE.Matrix4().makeBasis(V().crossVectors(face,along),face,along),had=new THREE.Matrix4().makeBasis(limb.end.side,limb.end.palm,V().crossVectors(limb.end.side,limb.end.palm));
    hand.slerp(Q().setFromRotationMatrix(wanted.multiply(had.transpose())),weight);
  }
  // Above the shoulder the collarbone goes up with the arm.
  const lift=ease((path[1]+.15)/1.05)*.38;
  if(lift>.002&&/clavicle/.test(collar.name)){
    keep(entry,collar);
    collar.quaternion.copy(turn(collar.parent).invert().multiply(Q().setFromAxisAngle(way([0,0,1]),lift*limb.sign)).multiply(turn(collar)));
    collar.updateWorldMatrix(false,true);
  }
  reachHand(limb,point(A).add(way(path).multiplyScalar(span)),hand,{elbow:bend});
}

export function gestureHands(entry,name,weight,additive,keep){
  const arms=entry.gestureArms;
  if(!arms?.l||!arms.r)return;
  const age=additive?.stretch>0?additive.stretchAge:undefined,wake=age===undefined?null:stretchAt(age);
  const pose=weight>0?poses[name]:null;
  if(!wake&&!pose)return;
  entry.rig.updateWorldMatrix(true,true);
  for(const side of ['l','r']){
    const holds=side==='l'?entry.kind!=='hwigyeom':entry.sample?.weaponOwner==='hand_r';
    if(wake)lead(entry,side,holds?{by:[.42,.62,.12],elbow:[.5,-1,-.2]}:wake.pose,holds?additive.stretch:wake.weight*Math.min(1,additive.stretch*3),holds,keep);
    else if(pose[side])lead(entry,side,pose[side],weight,holds,keep);
  }
}
