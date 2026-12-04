import {THREE} from '../characters/world-api.mjs';
import {placeWrist} from './cutscene-poses.mjs';
import {arrowForm} from './world3d-vfx-flight.mjs';
import {arrowShaftLength} from './world3d-vfx-scale.mjs';

const up=new THREE.Vector3(0,1,0);
const parentRotation=new THREE.Quaternion();
const point=node=>node.getWorldPosition(new THREE.Vector3());
const rotation=node=>node.getWorldQuaternion(new THREE.Quaternion());
const smooth=THREE.MathUtils.smoothstep;

export function seoloAimDirection(engine,actor,skill){
  const heading=-THREE.MathUtils.degToRad(actor.angle);
  const altitude=skill&&!skill.passive
    ?engine.aimElevation?.(actor,skill)?.angle??engine.worldLaunchModel?.(actor,skill)?.policy?.altitude??0:0;
  const pitch=THREE.MathUtils.degToRad(altitude);
  return new THREE.Vector3(Math.cos(heading)*Math.cos(pitch),Math.sin(pitch),Math.sin(heading)*Math.cos(pitch));
}

export function seoloLaunchDirection(projectile){
  if(!projectile||![projectile.vx,projectile.vy,projectile.vz].every(Number.isFinite))return null;
  const axis=new THREE.Vector3(projectile.vx,projectile.vz,projectile.vy);
  return axis.lengthSq()>1e-8?axis.normalize():null;
}

export function seoloLaunchAnchor(engine,actor,skill,origin){
  if(skill?.cls!=='archer'||skill.passive)return null;
  const at=origin??engine?.projectileOrigin?.(actor,skill,actor.angle)?.xyz;
  if(!at||!Number.isFinite(at.x)||!Number.isFinite(at.y)||!Number.isFinite(at.z))return null;
  return {tip:new THREE.Vector3(at.x,at.z,at.y),length:arrowShaftLength[arrowForm(skill)]};
}

function archeryRig(entry){
  if(entry.archeryRig!==undefined)return entry.archeryRig;
  const names={bow:'Bow',nock:'Nock',arrow:'Arrow',arrowMesh:'SeoloArrow',
    grip:'SeoloBowGrip',bowUp:'SeoloBowUp',bowForward:'SeoloBowForward',shelf:'SeoloBowShelf',
    arrowNock:'SeoloArrowNock',arrowTip:'SeoloArrowTip',leftContact:'SeoloGripContact',rightContact:'SeoloDrawContact',
    leftArm:'upperarm_l',leftElbow:'lowerarm_l',leftHand:'hand_l',
    ribCage:'spine_03',waist:'spine_02',head:'head'};
  const rig=Object.fromEntries(Object.entries(names).map(([key,name])=>[key,entry.rig.getObjectByName(name)]));
  return entry.archeryRig=Object.values(rig).every(Boolean)?rig:null;
}

function rememberPose(entry,rig){
  const saved=entry.archeryPose??={
    rows:[rig.waist,rig.ribCage,rig.head,rig.leftArm,rig.leftElbow,rig.leftHand,rig.bow,rig.nock,rig.arrow]
      .map(node=>[node,new THREE.Vector3(),new THREE.Quaternion(),new THREE.Vector3()]),
    arrow:rig.arrowMesh
  };
  for(const [node,p,q,s] of saved.rows){p.copy(node.position);q.copy(node.quaternion);s.copy(node.scale);}
  saved.visible=rig.arrowMesh.visible;
  entry.archeryRestore=saved;
}

export function restoreSeoloAim(entry){
  if(!entry.archeryRestore)return;
  const {rows,arrow,visible}=entry.archeryRestore;
  for(const [node,p,q,s] of rows){node.position.copy(p);node.quaternion.copy(q);node.scale.copy(s);}
  arrow.visible=visible;
  entry.archeryRestore=null;
}

function orient(node,world){
  node.quaternion.copy(node.parent.getWorldQuaternion(parentRotation).invert().multiply(world));
}

function swing(node,axis,angle){
  const turn=new THREE.Quaternion().setFromAxisAngle(axis,angle);
  orient(node,rotation(node).premultiply(turn));
}

function moveContact(node,contact,target){
  const at=point(node).add(target).sub(point(contact));
  node.position.copy(node.parent.worldToLocal(at));
}

function limbContact(arm,elbow,hand,contact,target,pole){
  placeWrist(arm,elbow,hand,point(hand).add(target).sub(point(contact)),pole);
}

function basis(forward,vertical){
  const horizontal=new THREE.Vector3().crossVectors(vertical,forward).normalize();
  const normal=new THREE.Vector3().crossVectors(forward,horizontal);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(horizontal,normal,forward));
}

function availableDraw(rig,pinch,axis,requested){
  const shoulder=point(rig.leftArm),elbow=point(rig.leftElbow),wrist=point(rig.leftHand);
  const reach=shoulder.distanceTo(elbow)+elbow.distanceTo(wrist)-.009;
  const offset=wrist.sub(point(rig.leftContact)).add(point(rig.grip)).sub(point(rig.shelf));
  const fromShoulder=pinch.clone().add(offset).sub(shoulder);
  const projection=fromShoulder.dot(axis);
  const remaining=reach*reach-fromShoulder.lengthSq()+projection*projection;
  if(remaining<=0)return requested;
  const limit=Math.sqrt(remaining);
  return THREE.MathUtils.clamp(requested,-projection-limit,-projection+limit);
}

// Angled aim adapts the transferred torso and bow arm. The authored
// draw arm supplies the string contact, independently of flight origin.
export function poseSeoloAim(entry,{axis,weight,pull,release,showArrow,launch}){
  const rig=archeryRig(entry);
  if(!rig||!axis||weight<=0)return null;
  const {bow,nock,arrow,arrowMesh,grip,shelf,arrowTip,arrowNock,leftContact,rightContact}=rig;
  rememberPose(entry,rig);
  const pitch=Math.asin(THREE.MathUtils.clamp(axis.y,-1,1));
  const forward=new THREE.Vector3(axis.x,0,axis.z).normalize();
  const lateral=new THREE.Vector3().crossVectors(up,forward);
  const planeUp=new THREE.Vector3().crossVectors(axis,lateral);
  const hinge=lateral.clone().negate();
  const initialGrip=point(grip);
  const baseDirection=point(rig.bowForward).sub(initialGrip).normalize();
  const fittedDraw=point(shelf).sub(point(rightContact)).dot(forward);
  const from=basis(baseDirection,point(rig.bowUp).sub(initialGrip));

  // Tilt the rib cage with the shot and keep the pelvis and planted legs
  // in their source stance. The neck supplies the rest of the sightline.
  const torsoPitch=pitch*.56*weight;
  swing(rig.waist,hinge,torsoPitch*.34);
  swing(rig.ribCage,hinge,torsoPitch*.66);
  swing(rig.head,hinge,(pitch*weight-torsoPitch)*.88);

  const currentGrip=point(leftContact);
  const leadPole=point(rig.leftElbow).sub(point(rig.leftArm));
  const follow=release===null?1:1-smooth(release,0,.18);
  const nocked=weight*follow*smooth(pull,.02,.43);
  const cant=planeUp.clone().applyAxisAngle(axis,-.13);
  const correction=release===null
    ?new THREE.Quaternion().slerp(basis(axis,cant).multiply(from.invert()),weight)
    :new THREE.Quaternion().setFromAxisAngle(hinge,pitch*weight);
  orient(bow,rotation(bow).premultiply(correction));
  // The authored wrist remains tangent to the grip. Its orientation
  // follows the same rigid correction as the equipment.
  const wristPitch=new THREE.Quaternion().setFromAxisAngle(hinge,-torsoPitch);
  orient(rig.leftHand,rotation(rig.leftHand).premultiply(wristPitch).premultiply(correction));
  const pinch=point(rightContact);
  const draw=availableDraw(rig,pinch,axis,Math.max(.10,fittedDraw));
  const desiredGrip=pinch.clone().addScaledVector(axis,draw).add(point(grip)).sub(point(shelf));
  const targetGrip=currentGrip.lerp(desiredGrip,nocked);
  limbContact(rig.leftArm,rig.leftElbow,rig.leftHand,leftContact,targetGrip,leadPole);
  moveContact(bow,grip,point(leftContact));

  const resting=point(shelf).addScaledVector(axis,-.09);
  const nockPoint=release===null
    ?resting.lerp(pinch,showArrow?1:smooth(pull,0,.30))
    :pinch.clone().lerp(resting,smooth(release,0,.24));
  nock.position.copy(nock.parent.worldToLocal(nockPoint.clone()));
  arrowMesh.visible=showArrow;
  let tip,tail;
  if(showArrow){
    arrow.scale.setScalar(1);
    const direction=point(arrowTip).sub(point(arrowNock));
    if(launch?.length)arrow.scale.setScalar(launch.length/direction.length());
    // Until the arms finish the draw, the shaft follows the two actual
    // support points. A fixed aim vector would float off the bow shelf.
    const supported=point(shelf).sub(nockPoint);
    const shaftAxis=supported.lengthSq()>1e-6?supported.normalize():axis;
    const turn=new THREE.Quaternion().setFromUnitVectors(direction.normalize(),shaftAxis);
    orient(arrow,rotation(arrow).premultiply(turn));
    moveContact(arrow,arrowNock,nockPoint);
    tip=point(arrowTip);
    tail=point(arrowNock);
  }
  return {tip,tail,shelf:point(shelf),
    leftGrip:point(leftContact),rightGrip:pinch,bowGrip:point(grip),nock:point(nock)};
}
