import {applyShadowPolicy} from './world3d-shadow.mjs';
import {THREE} from '../characters/world-api.mjs';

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

// The wounded villager under a quilt, head bandaged on the pillow. A few
// plain shapes read at tactical distance; shared, never per-frame.
let woundedParts=null;
function woundedFigure(){
  woundedParts??=(()=>{
    const mat=(color,roughness=.92)=>new THREE.MeshStandardMaterial({color,roughness,metalness:0});
    return {quilt:new THREE.CapsuleGeometry(.2,1.0,4,10),fold:new THREE.CylinderGeometry(.215,.215,.18,12,1),
      head:new THREE.SphereGeometry(.105,14,10),hair:new THREE.SphereGeometry(.112,14,8,0,Math.PI*2,0,Math.PI*.55),
      band:new THREE.TorusGeometry(.104,.026,6,16),
      quiltMat:mat(0x4f5a66),foldMat:mat(0xcfc7b1),skin:mat(0xb58a6c,.8),hairMat:mat(0x1d1a18),bandMat:mat(0xe9e3d2)};
  })();
  const P=woundedParts,group=new THREE.Group();group.name='litter-wounded';
  const add=(geometry,material,at,rotation=[0,0,0],scale=[1,1,1])=>{
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(...at);mesh.rotation.set(...rotation);mesh.scale.set(...scale);
    applyShadowPolicy(mesh);group.add(mesh);return mesh;
  };
  add(P.quilt,P.quiltMat,[0,.5,-.16],[Math.PI/2,0,0],[1.05,1,.55]);
  add(P.fold,P.foldMat,[0,.505,.45],[Math.PI/2,0,0],[1.06,1,.62]);
  add(P.head,P.skin,[0,.56,.7],[0,0,0],[1,.92,1.05]);
  add(P.hair,P.hairMat,[0,.565,.725],[1.2,0,0]);
  add(P.band,P.bandMat,[0,.585,.69],[1.3,0,0]);
  group.userData.litterWounded=true;
  return group;
}

export function poseLitterHaul(entries,b){
  if(b?.honroStage!==6)return;
  const litter=entries.get('objective');
  if(litter?.kind==='field_stretcher'&&!litter.wounded){litter.wounded=woundedFigure();litter.root.add(litter.wounded);}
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
