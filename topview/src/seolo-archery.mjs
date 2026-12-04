import {THREE} from '../characters/world-api.mjs';
import {placeWrist} from './cutscene-poses.mjs';

const up=new THREE.Vector3(0,1,0);
const point=node=>node.getWorldPosition(new THREE.Vector3());
const rotation=node=>node.getWorldQuaternion(new THREE.Quaternion());
const smooth=THREE.MathUtils.smoothstep;

export function seoloAimDirection(engine,actor,skill){
  const heading=-THREE.MathUtils.degToRad(actor.angle);
  const altitude=skill&&!skill.passive
    ?engine.aimElevation?.(actor,skill.id)?.angle??engine.worldLaunchModel?.(actor,skill)?.policy?.altitude??0:0;
  const pitch=THREE.MathUtils.degToRad(altitude);
  return new THREE.Vector3(Math.cos(heading)*Math.cos(pitch),Math.sin(pitch),Math.sin(heading)*Math.cos(pitch));
}

export function seoloLaunchDirection(projectile){
  if(!projectile||![projectile.vx,projectile.vy,projectile.vz].every(Number.isFinite))return null;
  const axis=new THREE.Vector3(projectile.vx,projectile.vz,projectile.vy);
  return axis.lengthSq()>1e-8?axis.normalize():null;
}

function archeryRig(entry){
  if(entry.archeryRig!==undefined)return entry.archeryRig;
  const names={bow:'Bow',nock:'Nock',arrow:'Arrow',arrowMesh:'SeoloArrow',
    grip:'SeoloBowGrip',bowUp:'SeoloBowUp',bowForward:'SeoloBowForward',shelf:'SeoloBowShelf',
    arrowNock:'SeoloArrowNock',arrowTip:'SeoloArrowTip',leftContact:'SeoloGripContact',rightContact:'SeoloDrawContact',
    leftClavicle:'clavicle_l',leftArm:'upperarm_l',leftElbow:'lowerarm_l',leftHand:'hand_l',
    rightClavicle:'clavicle_r',rightArm:'upperarm_r',rightElbow:'lowerarm_r',rightHand:'hand_r',
    ribCage:'spine_03',waist:'spine_02',head:'head'};
  const rig=Object.fromEntries(Object.entries(names).map(([key,name])=>[key,entry.rig.getObjectByName(name)]));
  return entry.archeryRig=Object.values(rig).every(Boolean)?rig:null;
}

export function restoreSeoloAim(entry){
  if(!entry.archeryRestore)return;
  const {rows,arrow,visible}=entry.archeryRestore;
  for(const [node,p,q,s] of rows){node.position.copy(p);node.quaternion.copy(q);node.scale.copy(s);}
  arrow.visible=visible;
  entry.archeryRestore=null;
}

function orient(node,world){
  node.quaternion.copy(rotation(node.parent).invert().multiply(world));
  node.updateWorldMatrix(false,true);
}

function swing(node,axis,angle){
  const turn=new THREE.Quaternion().setFromAxisAngle(axis,angle);
  orient(node,rotation(node).premultiply(turn));
}

function moveContact(node,contact,target){
  const at=point(node).add(target).sub(point(contact));
  node.position.copy(node.parent.worldToLocal(at));
  node.updateWorldMatrix(false,true);
}

function limbContact(arm,elbow,hand,contact,target,pole){
  placeWrist(arm,elbow,hand,point(hand).add(target).sub(point(contact)),pole);
}

function basis(forward,vertical){
  const horizontal=new THREE.Vector3().crossVectors(vertical,forward).normalize();
  const normal=new THREE.Vector3().crossVectors(forward,horizontal);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(horizontal,normal,forward));
}

function shaftReach(rig,nock,axis,length){
  const shoulder=point(rig.leftArm),elbow=point(rig.leftElbow),wrist=point(rig.leftHand);
  const reach=shoulder.distanceTo(elbow)+elbow.distanceTo(wrist)-.012;
  const offset=wrist.sub(point(rig.leftContact)).add(point(rig.grip)).sub(point(rig.shelf));
  const origin=nock.clone().add(offset).sub(shoulder),projection=origin.dot(axis);
  const remaining=reach*reach-origin.lengthSq()+projection*projection;
  if(remaining<=0)return length;
  const span=Math.sqrt(remaining);
  return THREE.MathUtils.clamp(length,-projection-span,-projection+span);
}

// The action supplies stance, bending and release. This pass sets the bow's
// plane from the initial shot direction, then resolves all three contacts.
export function poseSeoloAim(entry,{axis,weight,pull,release,showArrow}){
  const rig=archeryRig(entry);
  if(!rig||!axis||weight<=0)return null;
  const {bow,nock,arrow,arrowMesh,grip,shelf,arrowTip,arrowNock,leftContact,rightContact}=rig;
  const rows=[rig.waist,rig.ribCage,rig.head,rig.leftClavicle,rig.rightClavicle,
    rig.leftArm,rig.leftElbow,rig.leftHand,rig.rightArm,rig.rightElbow,rig.rightHand,bow,nock,arrow];
  entry.archeryRestore={rows:rows.map(node=>[node,node.position.clone(),node.quaternion.clone(),node.scale.clone()]),arrow:arrowMesh,visible:arrowMesh.visible};
  const pitch=Math.asin(THREE.MathUtils.clamp(axis.y,-1,1));
  const forward=new THREE.Vector3(axis.x,0,axis.z).normalize();
  const lateral=new THREE.Vector3().crossVectors(up,forward);
  const planeUp=new THREE.Vector3().crossVectors(axis,lateral);
  const lean=lateral.clone().negate();
  swing(rig.waist,lean,pitch*.12*weight);
  swing(rig.ribCage,lean,pitch*.24*weight);
  swing(rig.leftClavicle,lean,pitch*.19*weight);
  swing(rig.rightClavicle,lean,pitch*.06*weight);
  swing(rig.head,lean,pitch*.38*weight);

  const authoredPinch=point(rightContact);
  const cheek=point(rig.head).addScaledVector(lateral,-.076).addScaledVector(forward,.033).addScaledVector(up,-.025);
  const pinch=cheek.addScaledVector(axis,.24*(1-pull)).lerp(authoredPinch,1-weight);
  const rearPole=forward.clone().multiplyScalar(-.78).addScaledVector(lateral,-.66).addScaledVector(planeUp,.30);
  if(release===null)limbContact(rig.rightArm,rig.rightElbow,rig.rightHand,rightContact,pinch,rearPole);

  const from=basis(point(rig.bowForward).sub(point(grip)).normalize(),point(rig.bowUp).sub(point(grip)));
  const cant=planeUp.clone().applyAxisAngle(axis,-(.10+.43*smooth(pitch,.8,1.40)));
  const bowTurn=basis(axis,cant).multiply(from.invert());
  const correction=new THREE.Quaternion().slerp(bowTurn,weight);
  orient(bow,rotation(bow).premultiply(correction));
  orient(rig.leftHand,rotation(rig.leftHand).premultiply(correction));

  const frontPole=planeUp.clone().negate().addScaledVector(lateral,.45);
  const anchor=release===null?point(rightContact):pinch;
  const length=shaftReach(rig,anchor,axis,.25+.21*pull);
  const desiredGrip=anchor.clone().addScaledVector(axis,length).add(point(grip)).sub(point(shelf));
  const targetGrip=point(leftContact).lerp(desiredGrip,weight);
  limbContact(rig.leftArm,rig.leftElbow,rig.leftHand,leftContact,targetGrip,frontPole);
  moveContact(bow,grip,point(leftContact));

  const nockPoint=release===null?point(rightContact):anchor.lerp(
    point(shelf).addScaledVector(axis,-.095),smooth(release,0,.30));
  nock.position.copy(nock.parent.worldToLocal(nockPoint.clone()));
  nock.updateWorldMatrix(false,true);
  arrowMesh.visible=showArrow;
  if(showArrow)arrow.scale.setScalar(1);
  const direction=point(arrowTip).sub(point(arrowNock)).normalize();
  const turn=new THREE.Quaternion().setFromUnitVectors(direction,axis);
  orient(arrow,rotation(arrow).premultiply(turn));
  moveContact(arrow,arrowNock,nockPoint);
  return {tip:point(arrowTip),tail:point(arrowNock),shelf:point(shelf),
    leftGrip:point(leftContact),rightGrip:point(rightContact),bowGrip:point(grip),nock:point(nock)};
}
