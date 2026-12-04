import {THREE} from '../characters/world-api.mjs';
import {placeWrist} from './cutscene-poses.mjs';
import {arrowForm} from './world3d-vfx-flight.mjs';
import {arrowShaftLength} from './world3d-vfx-scale.mjs';

const up=new THREE.Vector3(0,1,0);
const openStanceClearance=.55;
const parentRotation=new THREE.Quaternion();
const point=node=>node.getWorldPosition(new THREE.Vector3());
const rotation=node=>node.getWorldQuaternion(new THREE.Quaternion());
const smooth=THREE.MathUtils.smoothstep;
// Angle, loading into the front foot, hip drop, chest pitch, shoulder pitch.
// These values pose the archer before hand and sole targets are solved.
const aimStances=[[-20,.032,.014,-.12,-.08],[0,.013,.011,0,0],
  [25,-.007,.022,.13,.09],[40,-.024,.035,.23,.16],
  [60,-.043,.052,.39,.24],[75,-.055,.068,.52,.32],[80,-.059,.076,.57,.34]];

function aimStance(pitch){
  const angle=THREE.MathUtils.radToDeg(pitch);
  for(let i=1;i<aimStances.length;i++){
    const from=aimStances[i-1],to=aimStances[i];
    if(angle<=to[0]||i===aimStances.length-1){
      const weight=smooth(angle,from[0],to[0]);
      return from.slice(1).map((value,j)=>THREE.MathUtils.lerp(value,to[j+1],weight));
    }
  }
}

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
    leftClavicle:'clavicle_l',leftArm:'upperarm_l',leftElbow:'lowerarm_l',leftHand:'hand_l',
    rightClavicle:'clavicle_r',rightArm:'upperarm_r',rightElbow:'lowerarm_r',rightHand:'hand_r',
    ribCage:'spine_03',waist:'spine_02',head:'head',pelvis:'pelvis'};
  for(const side of ['l','r'])for(const joint of ['thigh','calf','foot'])names[`${joint}_${side}`]=`${joint}_${side}`;
  const rig=Object.fromEntries(Object.entries(names).map(([key,name])=>[key,entry.rig.getObjectByName(name)]));
  return entry.archeryRig=Object.values(rig).every(Boolean)?rig:null;
}

function rememberPose(entry,rig,legs){
  const saved=entry.archeryPose??={
    rows:[rig.pelvis,...legs.flat(),rig.waist,rig.ribCage,rig.head,rig.leftClavicle,rig.rightClavicle,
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
export function poseSeoloAim(entry,{axis,weight,pull,release,showArrow,launch}){
  const rig=archeryRig(entry);
  if(!rig||!axis||weight<=0)return null;
  const {bow,nock,arrow,arrowMesh,grip,shelf,arrowTip,arrowNock,leftContact,rightContact}=rig;
  const legs=entry.archeryLegs??=['l','r'].map(side=>[rig[`thigh_${side}`],rig[`calf_${side}`],rig[`foot_${side}`]]);
  rememberPose(entry,rig,legs);
  const pitch=Math.asin(THREE.MathUtils.clamp(axis.y,-1,1));
  const forward=new THREE.Vector3(axis.x,0,axis.z).normalize();
  const lateral=new THREE.Vector3().crossVectors(up,forward);
  const planeUp=new THREE.Vector3().crossVectors(axis,lateral);
  const lean=lateral.clone().negate();
  const [shift,drop,chest,shoulder]=aimStance(pitch);
  const planted=weight*(.28+.72*smooth(pull,.20,.94));
  // A steep shot crosses the fixed flight tip at chest height. Lower the body
  // over the rear knee so the bow can rise clear of the face.
  const crouch=launch?weight*smooth(pitch,.56,1.37):0;
  // Near a wall the combat sweep can bring the tip back toward the torso.
  // Sit back over the planted feet so the draw hand follows the shorter reach.
  const clearance=launch?launch.tip.clone().sub(point(entry.root)).dot(forward):openStanceClearance;
  const wallShift=weight*THREE.MathUtils.clamp(openStanceClearance-clearance,0,openStanceClearance);
  const braceDepth=.21+.11*smooth(clearance,.16,openStanceClearance);
  const lowShot=1-smooth(pitch,-.35,0);
  const soles=legs.map(([hip,knee,ankle])=>[point(ankle),rotation(ankle),point(knee).sub(point(hip))]);
  const hips=point(rig.pelvis).addScaledVector(forward,shift*planted+.24*crouch-(.62+.14*lowShot)*wallShift)
    .addScaledVector(up,-drop*planted-braceDepth*crouch-(.29-.10*lowShot-.12*crouch)*wallShift)
    .addScaledVector(lateral,-.10*crouch);
  rig.pelvis.position.copy(rig.pelvis.parent.worldToLocal(hips));
  for(let i=0;i<legs.length;i++){
    const [hip,knee,ankle]=legs[i],[target,orientation,pole]=soles[i];
    pole.addScaledVector(lateral,(i===0?.065:-.065)*crouch);
    placeWrist(hip,knee,ankle,target,pole);
    orient(ankle,orientation);
  }
  swing(rig.waist,lean,chest*.37*weight-.16*crouch+(.40+.10*lowShot)*wallShift);
  swing(rig.ribCage,lean,chest*.63*weight-.07*crouch+(.78+.25*lowShot)*wallShift);
  swing(rig.leftClavicle,lean,shoulder*weight);
  swing(rig.rightClavicle,lean,shoulder*.40*weight);
  swing(rig.head,lean,(pitch-chest)*.55*weight);

  const authoredPinch=point(rightContact);
  const cheek=point(rig.head).addScaledVector(lateral,-.076).addScaledVector(forward,.033).addScaledVector(up,-.025);
  const nockedTip=launch?.tip,shaft=launch?.length;
  const pinch=(nockedTip?nockedTip.clone().addScaledVector(axis,-shaft):cheek.addScaledVector(axis,.24*(1-pull)))
    .lerp(authoredPinch,1-weight);
  const rearPole=forward.clone().multiplyScalar(-.78).addScaledVector(lateral,-.66).addScaledVector(planeUp,.30);
  if(release===null)limbContact(rig.rightArm,rig.rightElbow,rig.rightHand,rightContact,pinch,rearPole);

  const from=basis(point(rig.bowForward).sub(point(grip)).normalize(),point(rig.bowUp).sub(point(grip)));
  const cant=planeUp.clone().applyAxisAngle(axis,-(.10+(launch?.15:.43)*smooth(pitch,.8,1.40)));
  const bowTurn=basis(axis,cant).multiply(from.invert());
  const correction=new THREE.Quaternion().slerp(bowTurn,weight);
  orient(bow,rotation(bow).premultiply(correction));
  orient(rig.leftHand,rotation(rig.leftHand).premultiply(correction));

  const frontPole=planeUp.clone().negate().addScaledVector(lateral,.45);
  const anchor=nockedTip?pinch:release===null?point(rightContact):pinch;
  const drawLength=shaft?Math.min(shaft-.06,.27+.31*pull):.25+.21*pull;
  const length=shaftReach(rig,anchor,axis,drawLength);
  const desiredGrip=anchor.clone().addScaledVector(axis,length).add(point(grip)).sub(point(shelf));
  const targetGrip=point(leftContact).lerp(desiredGrip,weight);
  limbContact(rig.leftArm,rig.leftElbow,rig.leftHand,leftContact,targetGrip,frontPole);
  moveContact(bow,grip,point(leftContact));

  const nockPoint=release===null?point(rightContact):anchor.lerp(
    point(shelf).addScaledVector(axis,-.095),smooth(release,0,.30));
  nock.position.copy(nock.parent.worldToLocal(nockPoint.clone()));
  // Release has a zero-scale Arrow bone; its authored hidden transform must
  // remain finite for scene transitions and sparse animation interpolation.
  arrowMesh.visible=showArrow;
  let tip,tail;
  if(showArrow){
    arrow.scale.setScalar(1);
    const direction=point(arrowTip).sub(point(arrowNock));
    if(shaft)arrow.scale.setScalar(shaft/direction.length());
    const turn=new THREE.Quaternion().setFromUnitVectors(direction.normalize(),axis);
    orient(arrow,rotation(arrow).premultiply(turn));
    moveContact(arrow,arrowNock,nockPoint);
    tip=point(arrowTip);
    tail=point(arrowNock);
  }
  return {tip,tail,shelf:point(shelf),
    leftGrip:point(leftContact),rightGrip:point(rightContact),bowGrip:point(grip),nock:point(nock)};
}
