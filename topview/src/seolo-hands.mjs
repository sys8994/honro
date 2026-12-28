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

// Keep the roll of the authored grip. A single swing brings the palm
// along the solved forearm without choosing a new side of the bow.
export function bowHandTurn(hand,knuckle,weight){
  const wrist=point(hand);
  const palm=point(knuckle).sub(wrist).normalize();
  const forearm=wrist.clone().sub(point(hand.parent)).normalize();
  const swing=new THREE.Quaternion().setFromUnitVectors(palm,forearm);
  return new THREE.Quaternion().slerp(swing,weight).multiply(turn(hand));
}

// The rebuilt body sits loosely: knees and feet under the shoulders, one foot a little ahead, each
// forearm carried by its own thigh. Older rigs keep their narrow seat.
export function sitsLoose(entry){return entry.kind==='seolo'&&!!entry.model.scene.userData.rebirth;}

const up=new THREE.Vector3(0,1,0);
export function looseFeet(seat){
  return seat.looseFeet??=seat.feet.map((at,i)=>at.clone()
    .addScaledVector(seat.lateral,i===0?-.012:.004).addScaledVector(seat.forward,i===0?-.045:.035));
}
export function seoloSeatRest(entry,side,ahead,left){
  const [thigh,knee,shoulder]=['thigh_','calf_','upperarm_'].map(name=>point(entry.rig.getObjectByName(name+side)));
  const right=side==='r',outside=left.clone().multiplyScalar(right?-1:1);
  // The right hand hangs over the inside of its knee, the left lies mid-thigh.
  const wrist=thigh.lerp(knee,right?.80:.60).addScaledVector(up,right?.108:.112).addScaledVector(outside,right?-.012:.006);
  const fingers=ahead.clone().multiplyScalar(right?.78:.86).addScaledVector(outside,right?-.52:-.42).addScaledVector(up,right?-.46:-.20).normalize();
  const pole=outside.clone().multiplyScalar(.80).addScaledVector(ahead,-.52).addScaledVector(up,-.38);
  return {wrist,fingers,pole,shoulder};
}

// Rotate the authored relaxed hand into a palm-down placement on the thigh.
export function seoloSeatTurn(entry,hand,side,forward,weight,fingers){
  const named=bone=>entry.rig.getObjectByName(bone+'_'+side);
  const prior=turn(hand);
  const finger=named('middle_01'),index=named('index_01'),pinky=named('pinky_01');
  if(!finger||!index||!pinky)return prior;
  const length=point(finger).sub(point(hand)).normalize();
  const over=point(index).sub(point(pinky)).normalize();
  const palm=length.clone().cross(over).normalize().multiplyScalar(side==='l'?1:-1);
  const direction=fingers??forward.clone().setY(-.16).normalize();
  const swing=new THREE.Quaternion().setFromUnitVectors(length,direction);
  palm.applyQuaternion(swing);
  const flat=new THREE.Vector3(0,-1,0);
  flat.addScaledVector(direction,-flat.dot(direction)).normalize();
  const roll=Math.atan2(direction.dot(palm.clone().cross(flat)),palm.dot(flat));
  return prior.clone().slerp(
    new THREE.Quaternion().setFromAxisAngle(direction,roll).multiply(swing).multiply(prior),weight);
}
