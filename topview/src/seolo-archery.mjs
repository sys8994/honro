import {THREE} from '../characters/world-api.mjs';
import {placeWrist} from './cutscene-poses.mjs';
import {bowHandTurn,carrySeoloWrist} from './seolo-hands.mjs';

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

// Physics is XY horizontal and Z up. Three is XZ horizontal and Y up.
export function seoloLaunchAnchor(state){
  if(!state)return null;
  const vector=({x,y,z})=>new THREE.Vector3(x,z,y);
  return {tip:vector(state.xyz),nock:vector(state.nock),axis:vector(state.axis),
    length:state.length,draw:state.draw,obstructed:!!state.obstruction};
}

function archeryRig(entry){
  if(entry.archeryRig!==undefined)return entry.archeryRig;
  const names={bow:'Bow',nock:'Nock',arrow:'Arrow',arrowMesh:'SeoloArrow',
    grip:'SeoloBowGrip',bowUp:'SeoloBowUp',bowForward:'SeoloBowForward',shelf:'SeoloBowShelf',
    arrowNock:'SeoloArrowNock',arrowTip:'SeoloArrowTip',leftContact:'SeoloGripContact',rightContact:'SeoloDrawContact',
    leftArm:'upperarm_l',leftElbow:'lowerarm_l',leftHand:'hand_l',
    leftMiddle:'middle_01_l',
    leftClavicle:'clavicle_l',rightArm:'upperarm_r',rightElbow:'lowerarm_r',rightHand:'hand_r',
    ribCage:'spine_03',waist:'spine_02',neck:'neck_01',head:'head',pelvis:'pelvis'};
  for(const side of ['l','r'])for(const joint of ['thigh','calf','foot'])names[`${joint}_${side}`]=`${joint}_${side}`;
  const rig=Object.fromEntries(Object.entries(names).map(([key,name])=>[key,entry.rig.getObjectByName(name)]));
  return entry.archeryRig=Object.values(rig).every(Boolean)?rig:null;
}

function rememberPose(entry,rig){
  if(entry.motionPose)return;
  const saved=entry.archeryPose??={
    rows:[rig.pelvis,rig.thigh_l,rig.calf_l,rig.foot_l,rig.thigh_r,rig.calf_r,rig.foot_r,
      rig.waist,rig.ribCage,rig.neck,rig.head,rig.leftClavicle,
      rig.leftArm,rig.leftElbow,rig.leftHand,rig.rightArm,rig.rightElbow,rig.rightHand,rig.bow,rig.nock,rig.arrow]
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

function limbContact(arm,elbow,hand,contact,target){
  placeWrist(arm,elbow,hand,point(hand).add(target).sub(point(contact)));
}

function basis(forward,vertical){
  const horizontal=new THREE.Vector3().crossVectors(vertical,forward).normalize();
  const normal=new THREE.Vector3().crossVectors(forward,horizontal);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(horizontal,normal,forward));
}

function availableDraw(rig,pinch,axis,requested,steep){
  const shoulder=point(rig.leftArm),elbow=point(rig.leftElbow),wrist=point(rig.leftHand);
  const reach=shoulder.distanceTo(elbow)+elbow.distanceTo(wrist)-(.009-.005*steep);
  const offset=wrist.sub(point(rig.leftContact)).add(point(rig.grip)).sub(point(rig.shelf));
  const fromShoulder=pinch.clone().add(offset).sub(shoulder);
  const projection=fromShoulder.dot(axis);
  const remaining=reach*reach-fromShoulder.lengthSq()+projection*projection;
  if(remaining<=0)return requested;
  const limit=Math.sqrt(remaining);
  return THREE.MathUtils.clamp(requested,-projection-limit,-projection+limit);
}

function supportHighAim(rig,weight){
  if(weight<=0)return;
  const legs=[[rig.thigh_l,rig.calf_l,rig.foot_l],[rig.thigh_r,rig.calf_r,rig.foot_r]];
  const steps=legs.map(([hip,knee,foot])=>({at:point(foot),q:rotation(foot),pole:point(knee).sub(point(hip))}));
  const hips=point(rig.pelvis);
  const rear=steps[1].at.clone().sub(hips).setY(0).normalize();
  hips.addScaledVector(rear,.052*weight).addScaledVector(up,-.029*weight);
  rig.pelvis.position.copy(rig.pelvis.parent.worldToLocal(hips));
  for(const [i,[hip,knee,foot]] of legs.entries()){
    const {at,q,pole}=steps[i];
    placeWrist(hip,knee,foot,at,pole);
    orient(foot,q);
  }
}

// All joint work runs in the actor frame. Foot placement has already read
// terrain. Preserve the root transform, including any parent and unit scale,
// and cross that boundary only for world contacts and the returned sockets.
export function poseSeoloAim(entry,aim){
  const {root}=entry;
  root.updateWorldMatrix(true,false);
  const world=root.matrixWorld.clone(),local=world.clone().invert();
  const axis=aim.axis?.clone().transformDirection(local);
  const launch=aim.launch&&{...aim.launch,nock:aim.launch.nock.clone().applyMatrix4(local),
    length:aim.launch.length/world.getMaxScaleOnAxis()};
  const auto=root.matrixWorldAutoUpdate;
  root.matrixWorldAutoUpdate=false;
  root.matrixWorld.identity();
  try{
    const sockets=poseLocal(entry,{...aim,axis,launch});
    if(sockets)for(const p of Object.values(sockets))p?.applyMatrix4(world);
    return sockets;
  }finally{
    root.matrixWorld.copy(world);
    root.matrixWorldAutoUpdate=auto;
    root.updateWorldMatrix(false,true);
  }
}

function poseLocal(entry,{axis,weight,pull,release,showArrow,launch,fold=Number(!!launch?.obstructed),lock=false,lockWeight=Number(lock),cancel=null,carry=false}){
  const rig=archeryRig(entry);
  if(!rig)return null;
  const {bow,nock,arrow,arrowMesh,grip,shelf,arrowTip,arrowNock,leftContact,rightContact}=rig;
  if(cancel!==null&&cancel>=.53||carry&&weight<=0){
    // The authored retrieval and stow carry the shaft. Once clear of the
    // bow, only visibility is a renderer concern.
    rememberPose(entry,rig);
    arrowMesh.visible=showArrow;
    if(showArrow)arrow.scale.setScalar(1);
    return null;
  }
  if(!axis||weight<=0)return null;
  rememberPose(entry,rig);
  const shaftInHand=carry?rig.rightHand.worldToLocal(point(arrow)):null;
  const shaftRotation=carry?rotation(rig.rightHand).invert().multiply(rotation(arrow)):null;
  const pitch=Math.asin(THREE.MathUtils.clamp(axis.y,-1,1));
  const forward=new THREE.Vector3(axis.x,0,axis.z).normalize();
  const lateral=new THREE.Vector3().crossVectors(up,forward);
  const planeUp=new THREE.Vector3().crossVectors(axis,lateral);
  const hinge=lateral.clone().negate();
  const initialGrip=point(grip);
  const baseDirection=point(rig.bowForward).sub(initialGrip).normalize();
  const fittedDraw=point(shelf).sub(point(rightContact)).dot(forward);
  const from=basis(baseDirection,point(rig.bowUp).sub(initialGrip));

  const steep=smooth(pitch,.68,1.39);
  supportHighAim(rig,steep*weight*(1-fold));
  const torsoPitch=pitch*(.55-.13*steep)*weight;
  swing(rig.waist,hinge,torsoPitch*.26);
  swing(rig.ribCage,hinge,torsoPitch*.74);
  const sightPitch=(pitch*weight-torsoPitch)*(.81-.26*steep);
  swing(rig.neck,hinge,sightPitch*.57);
  swing(rig.head,hinge,sightPitch*.43);
  swing(rig.leftClavicle,hinge,pitch*.14*steep*weight);
  if(lockWeight>0&&launch){
    const target=point(rightContact).lerp(launch.nock,lockWeight);
    const wrist=rotation(rig.rightHand),forearm=point(rig.rightHand).sub(point(rig.rightElbow)).normalize();
    limbContact(rig.rightArm,rig.rightElbow,rig.rightHand,rightContact,target);
    carrySeoloWrist(rig.rightHand,forearm,wrist);
    limbContact(rig.rightArm,rig.rightElbow,rig.rightHand,rightContact,target);
  }

  const currentGrip=point(leftContact);
  const follow=release===null?1:1-smooth(release,.14,.63);
  const support=release===null?0:steep*follow*weight;
  const nocked=Math.max(lockWeight,support,weight*follow*smooth(pull,.02,.43));
  // A blocked shaft is withdrawn immediately. Fold the supporting arm
  // and roll the bow inward without rewinding the head or the draw clip.
  const cant=planeUp.clone().applyAxisAngle(axis,-.13+.60*fold);
  const aimTurn=basis(axis,cant).multiply(from.invert());
  const correction=release===null
    ?new THREE.Quaternion().slerp(aimTurn,weight)
    :new THREE.Quaternion().setFromAxisAngle(hinge,pitch*weight).slerp(aimTurn,support);
  orient(bow,rotation(bow).premultiply(correction));
  // The authored wrist remains tangent to the grip. Its orientation
  // follows the same rigid correction as the equipment.
  const wristPitch=new THREE.Quaternion().setFromAxisAngle(hinge,-torsoPitch-pitch*.14*steep*weight);
  orient(rig.leftHand,rotation(rig.leftHand).premultiply(wristPitch).premultiply(correction));
  const pinch=point(rightContact);
  // Once the string has gone the draw hand flies back along the shaft
  // (13 cm a frame); a bow hand still measured from it was dragged 20 cm
  // toward the chest in one frame and let go the next. From the loose on
  // the bow hand stays on the line the arrow left from.
  if(release===null)entry.seoloLoosed=null;
  else if(!entry.seoloLoosed||release<entry.seoloLoosed.phase)entry.seoloLoosed={phase:release,nock:launch&&!launch.obstructed?launch.nock.clone():pinch.clone()};
  else entry.seoloLoosed.phase=release;
  const bowAnchor=release!==null?entry.seoloLoosed.nock:pinch;
  const requested=Math.min((launch?.length??.696)-.025,Math.max(.10,fittedDraw)+.085*steep);
  // Solve once for the bend plane, then close the contact with that
  // wrist orientation. Never feed a re-selected grip back into the arm.
  const reach=()=>{
    const draw=availableDraw(rig,bowAnchor,axis,requested,steep)-.045*fold;
    const desired=bowAnchor.clone().addScaledVector(axis,draw).add(point(grip)).sub(point(shelf));
    limbContact(rig.leftArm,rig.leftElbow,rig.leftHand,leftContact,currentGrip.clone().lerp(desired,nocked));
  };
  reach();
  orient(rig.leftHand,bowHandTurn(rig.leftHand,rig.leftMiddle,smooth(weight,0,.65)));
  reach();
  moveContact(bow,grip,point(leftContact));

  const resting=point(shelf).addScaledVector(axis,-.09);
  const loose=carry?0:cancel===null?1:1-smooth(cancel,.37,.53);
  const nockPoint=release===null
    ?resting.lerp(pinch,loose*(showArrow?1:smooth(pull,0,.30)))
    :pinch.clone().lerp(resting,smooth(release,0,.24));
  nock.position.copy(nock.parent.worldToLocal(nockPoint.clone()));
  arrowMesh.visible=showArrow;
  if(carry){
    if(showArrow){
      arrow.scale.setScalar(1);
      orient(arrow,rotation(rig.rightHand).multiply(shaftRotation));
      arrow.position.copy(arrow.parent.worldToLocal(rig.rightHand.localToWorld(shaftInHand)));
    }
    return null;
  }
  let tip,tail;
  if(showArrow){
    arrow.scale.setScalar(1);
    const direction=point(arrowTip).sub(point(arrowNock));
    if(launch?.length)arrow.scale.setScalar(launch.length/direction.length());
    // Until the arms finish the draw, the shaft follows the two actual
    // support points. A fixed aim vector would float off the bow shelf.
    const tailAt=cancel===null?nockPoint:pinch;
    const supported=point(shelf).sub(tailAt);
    const shaftAxis=lock||supported.lengthSq()<=1e-6?axis:supported.normalize();
    const turn=new THREE.Quaternion().setFromUnitVectors(direction.normalize(),shaftAxis);
    orient(arrow,rotation(arrow).premultiply(turn));
    moveContact(arrow,arrowNock,tailAt);
    tip=point(arrowTip);
    tail=point(arrowNock);
  }
  return {tip,tail,shelf:point(shelf),
    leftGrip:point(leftContact),rightGrip:pinch,bowGrip:point(grip),nock:point(nock)};
}
