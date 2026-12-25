import {THREE} from '../characters/world-api.mjs';
import {createPatient} from './rebirth/act1/patient.mjs';

// Stage 6 litter (2026-12-16). Its hauler stands between the front shafts,
// hands low at his sides; the litter hangs from those hands and its back
// legs drag on the ground. The HPX litter body stays where the motion owner
// towed it (chapter-motion.mjs); only its drawn pose follows the grip.
// Field-stretcher GLB: long axis +Z, grips at x ±0.4277, y 0.31, z ±1.465.
const GRIP=new THREE.Vector3(0,.31,1.465),TAIL=-1.5,SPAN=GRIP.z-TAIL;
const npcGrip={arm:[.2,0,.42],fore:[-.14,0,0],hand:[.1,0,0]};
const lean=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),.12);
const E=new THREE.Euler(0,0,0,'YXZ'),Q=new THREE.Quaternion(),V=new THREE.Vector3(),W=new THREE.Vector3();
const UP=new THREE.Vector3(0,1,0),X=new THREE.Vector3(1,0,0);

function gripPose(rig){
  const core=rig.getObjectByName('core');
  const bones=[];
  for(const [s,side] of [['L',1],['R',-1]])for(const part of ['arm','fore','hand']){
    const bone=rig.getObjectByName(part+s);if(!bone)return null;
    const [x,y,z]=npcGrip[part];
    bone.quaternion.setFromEuler(E.set(x,y*side,z*side,'YXZ'));
    bones.push(bone);
  }
  core?.quaternion.multiply(lean);
  rig.updateMatrixWorld(true);
  const l=rig.getObjectByName('handL').getWorldPosition(new THREE.Vector3());
  return l.add(rig.getObjectByName('handR').getWorldPosition(V)).multiplyScalar(.5);
}

// Whose body the wounded has (rebirth/act1/folk.mjs); battleModels loads it with the litter.
export const CARRIED='folk-carried';
export function poseLitterHaul(entries,b,models,seconds){
  if(b?.honroStage!==6)return;
  const litter=entries.get('objective');
  if(litter?.kind==='field_stretcher'&&!litter.wounded&&models?.has(CARRIED)){litter.wounded=createPatient(models.get(CARRIED));litter.root.add(litter.wounded);}
  litter?.wounded?.userData.breathe(seconds);
  const id=b.honroState?.rescued&&b.honroState.litterHauler;
  const car=entries.get('objective'),unit=b.units.find(u=>u.id==='objective');
  const holder=id&&entries.get(id),hauler=id&&b.units.find(u=>u.id===id);
  if(!car||!holder||!unit||unit.dead||!hauler||hauler.dead||hauler.hp<=0)return;
  // Companions keep their own arms; the shafts sit at their hands' height.
  const hands=gripPose(holder.rig);
  const grip=hands??holder.root.localToWorld(new THREE.Vector3(0,.86/holder.root.scale.y,-.08/holder.root.scale.z));
  const ground=car.root.position;
  const dx=grip.x-ground.x,dz=grip.z-ground.z;
  if(dx*dx+dz*dz<1e-4)return;
  const scale=car.root.scale.y;
  // Front grips at the hands, back legs resting on the litter's own floor.
  const rise=Math.max(0,grip.y-ground.y-GRIP.y*scale);
  const pitch=Math.asin(Math.min(.6,rise/(SPAN*scale)));
  const yaw=Math.atan2(dx,dz);
  car.root.quaternion.setFromAxisAngle(UP,yaw).multiply(Q.setFromAxisAngle(X,-pitch));
  W.copy(GRIP).multiplyScalar(scale).applyQuaternion(car.root.quaternion);
  car.root.position.copy(grip).sub(W);
  car.root.updateMatrixWorld(true);
}
