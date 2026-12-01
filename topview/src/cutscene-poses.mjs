import {THREE} from '../characters/world-api.mjs';

// Local bone rotations over each model's own animation sample. No root, feet,
// weapon sockets, hit frames or animation events are authored here.
const bones={
  torso:['spine_02','core'], head:['head'],
  leftArm:['upperarm_l','armL'], leftElbow:['lowerarm_l','foreL'],
  rightArm:['upperarm_r','armR'], rightElbow:['lowerarm_r','foreR']
};
const poses={
  beckon:{torso:[.14,-.15,0],head:[-.17,.16,0],rightArm:[-.36,0,-.29],rightElbow:[-.49,0,0]},
  testify:{torso:[.10,.17,0],head:[-.14,-.08,.04],leftArm:[-.30,.17,.20],leftElbow:[-.29,0,0]},
  point:{torso:[-.03,-.18,0],head:[-.12,0,0],rightArm:[-.74,-.18,-.33],rightElbow:[-.16,0,0]},
  bowLow:{torso:[.10,0,.09],head:[.18,0,0],leftArm:[.26,0,-.08]},
  resolve:{torso:[-.08,0,-.11],head:[-.13,.06,0],rightArm:[-.13,0,-.12]},
  bowHead:{torso:[.32,0,0],head:[.30,0,0],leftArm:[.15,0,-.10],rightArm:[.09,0,.08]},
  staffSet:{torso:[.23,-.11,0],head:[.22,0,0],leftArm:[-.19,-.18,.07],rightElbow:[-.12,0,0]},
  inspect:{torso:[.45,0,0],head:[.30,0,0],rightArm:[-.38,.12,-.09],rightElbow:[-.38,0,0]},
  reach:{torso:[.26,-.12,0],head:[.15,0,0],rightArm:[-.55,.12,-.30],rightElbow:[-.29,0,0]},
  recover:{torso:[.23,.07,.12],head:[.13,-.10,0],leftArm:[-.18,0,.07],rightArm:[-.15,0,-.10]},
  brace:{torso:[.19,-.14,-.06],head:[.15,0,0],leftArm:[-.45,.07,.19],rightArm:[-.37,-.12,-.17]},
  release:{torso:[.11,0,0],head:[.31,0,0],leftArm:[-.13,.21,.18],rightArm:[-.12,-.18,-.14]},
  guard:{torso:[-.06,.17,0],head:[-.12,-.12,0],rightArm:[-.19,-.15,-.19],leftArm:[-.27,.14,.20]},
  exhausted:{torso:[.42,.09,-.04],head:[.26,0,0],rightArm:[.16,.10,-.15],leftArm:[.16,-.10,.15]}
};

function keep(entry,bone){
  entry.cutsceneRestore.push([bone,bone.position.clone(),bone.quaternion.clone()]);
}

export function restoreCutscenePose(entry){
  if(!entry.cutsceneRestore)return;
  for(const [bone,position,rotation] of entry.cutsceneRestore){
    bone.position.copy(position);bone.quaternion.copy(rotation);
  }
  entry.cutsceneRestore=null;
}

const point=bone=>bone.getWorldPosition(new THREE.Vector3());
const rotation=bone=>bone.getWorldQuaternion(new THREE.Quaternion());
function aimBone(bone,current,target){
  const align=new THREE.Quaternion().setFromUnitVectors(current.normalize(),target.normalize());
  const local=rotation(bone.parent).invert().multiply(align).multiply(rotation(bone));
  bone.quaternion.copy(local);
  bone.updateWorldMatrix(false,true);
}

// Move the hips into a resting crouch while retaining both planted ankles.
function crouch(entry,amount){
  const {pelvis,legs}=entry.cutsceneRest;
  if(!pelvis||legs.some(leg=>leg.some(bone=>!bone)))return;
  const feet=legs.map(([hip,knee,ankle])=>({at:point(ankle),quaternion:rotation(ankle),
    thigh:point(hip).distanceTo(point(knee)),shin:point(knee).distanceTo(point(ankle))}));
  const forward=new THREE.Vector3(0,0,1).applyQuaternion(rotation(entry.root));
  const at=point(pelvis).addScaledVector(forward,-.12*amount);
  at.y-=.30*amount;
  keep(entry,pelvis);
  pelvis.position.copy(pelvis.parent.worldToLocal(at));
  pelvis.updateWorldMatrix(false,true);
  for(const [i,[hip,knee,ankle]] of legs.entries()){
    const foot=feet[i],start=point(hip),line=foot.at.clone().sub(start);
    const length=line.length();line.normalize();
    const projection=(foot.thigh**2-foot.shin**2+length**2)/(2*length);
    const bend=Math.sqrt(Math.max(0,foot.thigh**2-projection**2));
    const direction=forward.clone().addScaledVector(line,-forward.dot(line)).normalize();
    const joint=start.clone().addScaledVector(line,projection).addScaledVector(direction,bend);
    for(const bone of [hip,knee,ankle])keep(entry,bone);
    aimBone(hip,point(knee).sub(start),joint.clone().sub(start));
    const kneeAt=point(knee);
    aimBone(knee,point(ankle).sub(kneeAt),foot.at.clone().sub(kneeAt));
    ankle.quaternion.copy(rotation(ankle.parent).invert().multiply(foot.quaternion));
  }
}

export function setCutscenePose(entry,name,weight,rest=0){
  const rotations=poses[name];
  if((!rotations||weight<=0)&&rest<=0)return;
  const rig=entry.rig;
  entry.cutsceneBones??=Object.fromEntries(Object.entries(bones).map(([key,names])=>
    [key,names.map(part=>rig.getObjectByName(part)).find(part=>part?.isBone)]));
  const tool=rig.getObjectByName('Bow')??rig.getObjectByName('Held');
  const wrist=rig.getObjectByName(entry.kind==='hwigyeom'?'hand_r':'hand_l');
  const grip=tool&&wrist&&wrist!==tool.parent?new THREE.Matrix4():null;
  if(grip){
    entry.root.updateMatrixWorld(true);
    grip.copy(wrist.matrixWorld).invert().multiply(tool.matrixWorld);
  }
  entry.cutsceneRestore=[];
  if(rest>0){
    entry.cutsceneRest??={pelvis:rig.getObjectByName('pelvis'),legs:['l','r'].map(side=>
      ['thigh','calf','foot'].map(joint=>rig.getObjectByName(joint+'_'+side)))};
    crouch(entry,rest);
  }
  if(weight>0&&rotations)for(const [key,[x,y,z]] of Object.entries(rotations)){
    const bone=entry.cutsceneBones[key];
    if(!bone)continue;
    keep(entry,bone);
    bone.rotateX(x*weight);bone.rotateY(y*weight);bone.rotateZ(z*weight);
  }
  if(grip){
    keep(entry,tool);wrist.updateWorldMatrix(true,false);
    grip.premultiply(wrist.matrixWorld).premultiply(tool.parent.matrixWorld.clone().invert());
    grip.decompose(tool.position,tool.quaternion,tool.scale);
  }
}
