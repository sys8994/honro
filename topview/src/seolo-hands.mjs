import {THREE} from '../characters/world-api.mjs';

const point=node=>node.getWorldPosition(new THREE.Vector3());
const worldTurn=node=>node.getWorldQuaternion(new THREE.Quaternion());
export function seoloFingerBones(entry){
  return entry.handDetailBones??=['l','r'].flatMap(side=>
    ['thumb','index','middle','ring','pinky'].flatMap(name=>[1,2,3].map(i=>
      entry.rig.getObjectByName(`${name}_0${i}_${side}`)))).filter(Boolean);
}

// Correct the pose, not the mesh: the inherited grip had PIP folds up to
// 162 degrees. Preserve bone lengths, skin weights and each finger's hinge.
export function relaxSeoloFingers(entry,remember=()=>{}){
  for(const side of ['l','r'])for(const finger of ['index','middle','ring','pinky']){
    const [a,b,c]=[1,2,3].map(i=>entry.rig.getObjectByName(`${finger}_0${i}_${side}`));
    if(!a||!b||!c)continue;
    const proximal=point(b).sub(point(a)).normalize(),distal=point(c).sub(point(b)).normalize();
    const angle=proximal.angleTo(distal),limit=100*Math.PI/180;
    if(angle>limit){
      const turn=new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(distal,proximal),(angle-limit)/angle);
      remember(b);
      b.quaternion.copy(worldTurn(b.parent).invert().multiply(turn).multiply(worldTurn(b)));
      b.updateWorldMatrix(false,true);
    }
  }
}

export function relaxSeoloWrist(entry,side,remember=()=>{}){
  const hand=entry.rig.getObjectByName('hand_'+side),elbow=entry.rig.getObjectByName('lowerarm_'+side);
  const knuckle=entry.rig.getObjectByName('middle_01_'+side);
  if(!hand||!elbow||!knuckle)return;
  const forward=point(hand).sub(point(elbow)).normalize(),palm=point(knuckle).sub(point(hand)).normalize();
  const angle=palm.angleTo(forward),limit=35*Math.PI/180;
  if(angle<=limit)return;
  const turn=new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(palm,forward),(angle-limit)/angle);
  remember(hand);
  hand.quaternion.copy(worldTurn(hand.parent).invert().multiply(turn).multiply(worldTurn(hand)));
  hand.updateWorldMatrix(false,true);
}

export function gripSeoloBow(entry,grip,axis,remember=()=>{}){
  if(!entry.handBindPose){
    const rows=new Map();
    entry.rig.traverse(mesh=>{
      if(!mesh.skeleton?.boneInverses)return;
      const {bones,boneInverses}=mesh.skeleton;
      for(const bone of seoloFingerBones(entry)){
        const i=bones.indexOf(bone),parent=bones.indexOf(bone.parent);
        if(i<0||parent<0)continue;
        const local=boneInverses[parent].clone().multiply(boneInverses[i].clone().invert());
        rows.set(bone,new THREE.Quaternion().setFromRotationMatrix(local));
      }
    });
    entry.handBindPose=rows;
  }
  const fingers=['index','middle','ring','pinky'].map(finger=>[1,2,3].map(i=>
    entry.rig.getObjectByName(`${finger}_0${i}_l`)));
  for(const joints of fingers)for(const bone of joints){
    if(!entry.handBindPose.has(bone))return;
    remember(bone);bone.quaternion.copy(entry.handBindPose.get(bone));
  }
  entry.rig.updateWorldMatrix(true,true);
  const middle=point(fingers[1][0]),direction=point(fingers[1][1]).sub(middle).normalize();
  const toward=grip.clone().addScaledVector(axis,middle.clone().sub(grip).dot(axis)).sub(middle);
  const hinge=point(fingers[0][0]).sub(point(fingers[3][0])).normalize();
  if(new THREE.Vector3().crossVectors(direction,toward).dot(hinge)<0)hinge.negate();
  for(const joints of fingers){
    for(const [i,bone] of joints.entries()){
      const turn=new THREE.Quaternion().setFromAxisAngle(hinge,[.60,1.30,.65][i]);
      bone.quaternion.copy(worldTurn(bone.parent).invert().multiply(turn).multiply(worldTurn(bone)));
      bone.updateWorldMatrix(false,true);
    }
  }
}
