import {THREE} from '../characters/world-api.mjs';

const point=node=>node.getWorldPosition(new THREE.Vector3());
const turn=node=>node.getWorldQuaternion(new THREE.Quaternion());

// Follow the change in forearm direction caused by a procedural reach.
export function carrySeoloWrist(hand,previousForearm,previousTurn){
  const forearm=point(hand).sub(point(hand.parent)).normalize();
  const delta=new THREE.Quaternion().setFromUnitVectors(previousForearm,forearm);
  hand.quaternion.copy(turn(hand.parent).invert().multiply(delta).multiply(previousTurn));
  hand.updateWorldMatrix(false,true);
}

// The authored fingers stay in their grip. Resolve the hand frame from the
// actual bow axis and the new forearm, allowing the riser to roll in the hand.
export function bowHandTurn(hand,knuckle,index,pinky,axis){
  const wrist=point(hand);
  const handTurn=turn(hand);
  const across=point(index).sub(point(pinky)).normalize();
  const length=point(knuckle).sub(wrist).normalize();
  const forward=wrist.sub(point(hand.parent)).normalize();
  const grip=axis.clone().multiplyScalar(across.dot(axis)<0?-1:1);
  const aim=forward.clone().addScaledVector(grip,-forward.dot(grip));
  if(aim.lengthSq()<.001)return handTurn;
  const acrossTurn=new THREE.Quaternion().setFromUnitVectors(across,grip);
  const palm=length.applyQuaternion(acrossTurn);
  palm.addScaledVector(grip,-palm.dot(grip));
  const angle=Math.atan2(grip.dot(palm.clone().cross(aim)),palm.dot(aim));
  const onGrip=new THREE.Quaternion().setFromAxisAngle(grip,angle)
    .multiply(acrossTurn).multiply(handTurn);
  const inLine=new THREE.Quaternion().setFromUnitVectors(point(knuckle).sub(wrist).normalize(),forward)
    .multiply(handTurn);
  // When the grip is nearly parallel to the lower arm, keep the arm's
  // continuous palm frame; forcing exact perpendicularity folds the wrist.
  // The knuckle line picks which way the riser runs through the fist. As
  // the lowering hand turns that line across the riser the choice flips to
  // the opposite grip, half a turn away; the fit fades out toward that
  // point so the hand never jumps between the two.
  const held=THREE.MathUtils.smoothstep(Math.abs(across.dot(axis)),.15,.95);
  return handTurn.slerp(inLine.slerp(onGrip,aim.lengthSq()),held);
}

// Rotate the authored relaxed hand into a palm-down placement on the thigh.
export function seoloSeatTurn(entry,hand,side,forward,weight){
  const named=bone=>entry.rig.getObjectByName(bone+'_'+side);
  const prior=turn(hand);
  const finger=named('middle_01'),index=named('index_01'),pinky=named('pinky_01');
  if(!finger||!index||!pinky)return prior;
  const length=point(finger).sub(point(hand)).normalize();
  const over=point(index).sub(point(pinky)).normalize();
  const palm=length.clone().cross(over).normalize().multiplyScalar(side==='l'?1:-1);
  const direction=forward.clone().setY(-.16).normalize();
  const swing=new THREE.Quaternion().setFromUnitVectors(length,direction);
  palm.applyQuaternion(swing);
  const flat=new THREE.Vector3(0,-1,0);
  flat.addScaledVector(direction,-flat.dot(direction)).normalize();
  const roll=Math.atan2(direction.dot(palm.clone().cross(flat)),palm.dot(flat));
  return prior.clone().slerp(
    new THREE.Quaternion().setFromAxisAngle(direction,roll).multiply(swing).multiply(prior),weight);
}
