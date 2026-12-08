import {isGaitClip} from './character-motion.mjs';
import {THREE} from '../characters/world-api.mjs';

const vector=()=>new THREE.Vector3();
const quaternion=()=>new THREE.Quaternion();
const {clamp,smoothstep}=THREE.MathUtils;
const up=new THREE.Vector3(0,1,0);
const maxSideways=.17,maxHeight=.13,maxPelvis=.032,maxTilt=.32;
const stepClearance=.20;
const maxReachDrop=.076;
const walkable=surface=>surface.landable&&surface.kind!=='water';

function rigContact(entry,authored){
  const pelvis=entry.rig.getObjectByName('pelvis');
  const legs=['l','r'].map(side=>{
    const names=['thigh','calf','foot'];
    const [hip,knee,ankle]=names.map(name=>entry.rig.getObjectByName(`${name}_${side}`));
    const offsets=authored.feet?.[side];
    if(!hip||!knee||!ankle||![offsets?.heel,offsets?.toe].every(p=>p?.length===3&&p.every(Number.isFinite)))return null;
    return {side,hip,knee,ankle,heel:vector().fromArray(offsets.heel),toe:vector().fromArray(offsets.toe),
      heelAt:vector(),toeAt:vector(),heelAnchor:vector(),toeAnchor:vector(),ankleAt:vector(),
      ankleTarget:vector(),ankleRotation:quaternion(),rotations:names.map(quaternion),planted:false};
  });
  return pelvis&&legs.every(Boolean)?{pelvis,legs,authored,pelvisPosition:vector(),rootAt:vector()}:{authored};
}

// Standalone tools can restore when they do not use the shared pose sampler.
export function restoreSeoloFootContact(entry){
  const contact=entry.seoloFoot;
  if(!contact?.applied)return;
  contact.applied=false;
  contact.pelvis.position.copy(contact.pelvisPosition);
  for(const {hip,knee,ankle,rotations} of contact.legs){
    hip.quaternion.copy(rotations[0]);
    knee.quaternion.copy(rotations[1]);
    ankle.quaternion.copy(rotations[2]);
  }
}

// Normalized [start, end, heelEnd, toeStart] intervals can cross phase 1.
function activeWindow(windows,phase){
  for(const row of windows??[]){
    const [start,end]=row;
    const current=phase<start&&end>1?phase+1:phase;
    if(current>=start&&current<=end)return {row,current};
  }
  return null;
}

const rootAt=vector(),offset=vector(),soleAt=vector(),normal=vector(),toeNormal=vector();
const slope=quaternion(),footTilt=quaternion();
const rotationBasis=new THREE.Matrix4();

function groundAt(point,ceiling,support){
  const ground=support(point.x,point.z,ceiling,walkable);
  return ground?.landable?ground:null;
}

function clearSole(leg,blend,ceiling,support,scale){
  let lift=0;
  for(const end of [leg.heel,leg.toe]){
    soleAt.copy(end).multiplyScalar(scale).applyQuaternion(leg.ankleRotation).add(leg.ankleTarget);
    const ground=groundAt(soleAt,ceiling,support);
    if(ground)lift=Math.max(lift,ground.z+.002*scale-soleAt.y);
  }
  lift=Math.min(lift,maxHeight*scale)*smoothstep(lift,.006*scale,.018*scale)*blend;
  if(lift>.0005){leg.ankleTarget.y+=lift;leg.corrected=true;}
}

function prepareLeg(leg,windows,subject,validPrevious,rootHeight,support,scale){
  const {ankle,heel,toe,heelAt,toeAt,heelAnchor,toeAnchor,ankleAt,ankleTarget,ankleRotation}=leg;
  ankleAt.setFromMatrixPosition(ankle.matrixWorld);
  ankleRotation.setFromRotationMatrix(rotationBasis.extractRotation(ankle.matrixWorld));
  ankleTarget.copy(ankleAt);
  leg.corrected=false;
  const window=activeWindow(windows,subject.phase);
  const ceiling=rootHeight+maxHeight*scale;
  // A longer step can straddle two treads. The rear tip can still overlap
  // the upper tread after the actor root has moved onto the lower one.
  const clearanceCeiling=rootHeight+stepClearance*scale;
  const walking=isGaitClip(subject.clip);
  if(!window){
    leg.planted=false;
    // Clear a rising surface just before heel strike while the horizontal
    // position follows the authored swing into the support window.
    if(walking){
      const approach=.055;
      for(const [start,end] of windows??[]){
        const remaining=(start-subject.phase+1)%1;
        if(remaining<approach)clearSole(leg,1-smoothstep(remaining,0,approach),clearanceCeiling,support,scale);
        const sincePush=(subject.phase-end+2)%1;
        if(sincePush<approach)clearSole(leg,1-smoothstep(sincePush,0,approach),clearanceCeiling,support,scale);
      }
    }
    return;
  }

  const {row,current}=window;
  const [start,end,heelEnd,toeStart]=row;
  const continuous=end-start>=.999;
  heelAt.copy(heel).applyMatrix4(ankle.matrixWorld);
  toeAt.copy(toe).applyMatrix4(ankle.matrixWorld);
  const sameWindow=leg.clip===subject.clip&&leg.window===row&&
    (continuous||current-leg.phase>=-1e-6&&current-leg.phase<.32);
  const carry=validPrevious&&leg.planted&&leg.clip!==subject.clip&&
    Math.min(heelAt.distanceTo(heelAnchor),toeAt.distanceTo(toeAnchor))<maxSideways*scale;
  if(!(validPrevious&&leg.planted&&sameWindow||carry)){
    heelAnchor.copy(heelAt);
    toeAnchor.copy(toeAt);
    leg.carried=false;
  }else if(carry)leg.carried=true;
  Object.assign(leg,{planted:true,clip:subject.clip,window:row,phase:current});

  const rocker=!continuous&&Number.isFinite(heelEnd)&&Number.isFinite(toeStart);
  const roll=subject.soleFit&&subject.clip==='Brace'
    ?smoothstep(heelAt.y-toeAt.y,-.03*scale,.03*scale)
    :rocker&&toeStart>heelEnd?smoothstep(current,heelEnd,toeStart):.5;
  const heelGround=roll<1?groundAt(heelAnchor,ceiling,support):null;
  const toeGround=roll>0?groundAt(toeAnchor,ceiling,support):null;
  if(!heelGround&&!toeGround){
    if(walking)clearSole(leg,1,clearanceCeiling,support,scale);
    return;
  }
  const compatible=heelGround&&toeGround&&Math.abs(heelGround.z-toeGround.z)<=maxHeight*scale;
  const useToe=toeGround&&(!heelGround||roll>.5);
  const contact=compatible?roll:useToe?1:0;
  const supportWeight=compatible?1:useToe?roll:1-roll;
  if(supportWeight<=0)return;

  let weight=supportWeight;
  if(!continuous){
    const edge=Math.min(.035,(end-start)*.25);
    weight*=(leg.carried?1:smoothstep(current,start,start+edge))*(1-smoothstep(current,end-edge,end));
  }
  soleAt.copy(heelAt).lerp(toeAt,contact);
  offset.copy(heelAnchor).lerp(toeAnchor,contact);
  offset.y=compatible?THREE.MathUtils.lerp(heelGround.z,toeGround.z,contact):(useToe?toeGround:heelGround).z;
  const groundNormal=(compatible?heelGround:useToe?toeGround:heelGround)?.normal;
  if(groundNormal){
    normal.set(groundNormal.x,groundNormal.z,groundNormal.y);
    if(compatible&&toeGround.normal){
      const {x,y,z}=toeGround.normal;
      normal.lerp(toeNormal.set(x,z,y),roll);
    }
    normal.normalize();
  }else normal.copy(up);
  const nearLevel=normal.y>.9995&&Math.abs(offset.y-rootHeight)<.0075*scale;
  offset.y+=.003*scale;
  offset.sub(soleAt);
  const flat=Math.hypot(offset.x,offset.z),height=Math.abs(offset.y);
  // Preserve the authored boot pose on level terrain when its clearance is already close.
  if(nearLevel)offset.y*=smoothstep(height,.010*scale,.018*scale);
  // Fade contacts that the sampled animation cannot reach near terrain edges and direction changes.
  weight*=(1-smoothstep(flat,maxSideways*.55*scale,maxSideways*scale))*
    (1-smoothstep(height,maxHeight*.65*scale,maxHeight*scale));
  if(weight<.001){
    if(walking)clearSole(leg,1,clearanceCeiling,support,scale);
    return;
  }

  if(normal.y<.999999){
    const incline=Math.acos(clamp(normal.y,-1,1));
    slope.setFromUnitVectors(up,normal);
    footTilt.identity().slerp(slope,Math.min(1,maxTilt/Math.max(1e-5,incline))*weight);
    // Rotate about the sole contact rather than the ankle joint.
    soleAt.sub(ankleAt);
    ankleTarget.add(soleAt).sub(soleAt.applyQuaternion(footTilt));
    ankleRotation.premultiply(footTilt);
    leg.corrected=true;
  }
  ankleTarget.addScaledVector(offset,weight);
  leg.corrected||=ankleAt.distanceToSquared(ankleTarget)>1e-10;
  if(walking)clearSole(leg,1,clearanceCeiling,support,scale);
}

const hipAt=vector(),kneeAt=vector(),axis=vector(),pole=vector(),joint=vector(),direction=vector();
const parentRotation=quaternion(),worldRotation=quaternion(),jointRotation=quaternion();

function aimJoint(bone,from,to){
  jointRotation.setFromUnitVectors(from.normalize(),to.normalize());
  worldRotation.setFromRotationMatrix(rotationBasis.extractRotation(bone.matrixWorld));
  parentRotation.setFromRotationMatrix(rotationBasis.extractRotation(bone.parent.matrixWorld));
  bone.quaternion.copy(parentRotation.invert().multiply(jointRotation).multiply(worldRotation));
  bone.updateWorldMatrix(false,true);
}

function solveLeg(leg,forward){
  const {hip,knee,ankle,ankleAt,ankleTarget,ankleRotation}=leg;
  hipAt.setFromMatrixPosition(hip.matrixWorld);
  kneeAt.setFromMatrixPosition(knee.matrixWorld);
  ankleAt.setFromMatrixPosition(ankle.matrixWorld);
  const thigh=hipAt.distanceTo(kneeAt),shin=kneeAt.distanceTo(ankleAt);
  axis.copy(ankleTarget).sub(hipAt);
  if(axis.lengthSq()<1e-6||Math.min(thigh,shin)<.01)return;
  const distance=clamp(axis.length(),Math.abs(thigh-shin)+.001,thigh+shin-.001);
  axis.normalize();
  pole.copy(kneeAt).sub(hipAt);
  pole.addScaledVector(axis,-pole.dot(axis));
  if(pole.lengthSq()<1e-6)pole.copy(forward).addScaledVector(axis,-forward.dot(axis));
  if(pole.lengthSq()<1e-6)return;
  pole.normalize();
  const along=(thigh**2-shin**2+distance**2)/(2*distance);
  const bend=Math.sqrt(Math.max(0,thigh**2-along**2));
  joint.copy(axis).multiplyScalar(along).addScaledVector(pole,bend);
  aimJoint(hip,direction.copy(kneeAt).sub(hipAt),joint);
  kneeAt.setFromMatrixPosition(knee.matrixWorld);
  ankleAt.setFromMatrixPosition(ankle.matrixWorld);
  joint.copy(hipAt).addScaledVector(axis,distance).sub(kneeAt);
  aimJoint(knee,direction.copy(ankleAt).sub(kneeAt),joint);
  parentRotation.setFromRotationMatrix(rotationBasis.extractRotation(ankle.parent.matrixWorld));
  ankle.quaternion.copy(parentRotation.invert().multiply(ankleRotation));
  ankle.updateWorldMatrix(false,true);
}

const pelvisAt=vector(),forward=vector();

// Apply after sampling and blending the actual rendered pose. support receives physical
// east/depth/up, whereas the actor's Three transforms use east/up/depth.
export function applySeoloFootContact(entry,subject,authored,seconds,support){
  if(authored&&entry.seoloFoot?.authored!==authored)entry.seoloFoot=rigContact(entry,authored);
  const state=entry.seoloFoot;
  if(!state?.legs)return;
  state.applied=false;
  // Slide and landing boots query the present sole projection instead of
  // pinning the boot to a past world point.
  const windows=subject.soleFit?authored?.contacts?.Idle:subject.footContact&&authored?.contacts?.[subject.clip];
  if(!windows||!support){
    for(const leg of state.legs)leg.planted=false;
    state.step=undefined;
    return;
  }

  entry.root.updateWorldMatrix(true,true);
  rootAt.setFromMatrixPosition(entry.root.matrixWorld);
  const scale=entry.root.scale.x;
  const advance=rootAt.distanceTo(state.rootAt);
  const validPrevious=!subject.soleFit&&!state.soleFit&&seconds>=state.at&&seconds-state.at<.18&&advance<.35*scale;
  // These are the two heel-strike phases of the authored in-place Walk.
  // Only report a strike on real travel, for the existing footstep mixer.
  const step=isGaitClip(subject.clip)?Math.min(1,Math.floor(subject.phase*2)):undefined;
  const strike=step!==undefined&&state.step!==undefined&&step!==state.step&&advance>.006&&advance<.48*scale?step:undefined;
  state.step=step;
  state.soleFit=!!subject.soleFit;
  state.rootAt.copy(rootAt);
  state.at=seconds;
  for(const leg of state.legs)prepareLeg(leg,windows[leg.side],subject,validPrevious,rootAt.y,support,scale);
  if(state.legs.every(leg=>!leg.corrected))return strike;

  const {pelvis,legs}=state;
  if(!entry.motionPose)state.pelvisPosition.copy(pelvis.position);
  let lift=0;
  let reachLift=Infinity;
  for(const leg of legs){
    // A free swing foot retains its sampled ankle pose when the pelvis changes height.
    if(!entry.motionPose){
      leg.rotations[0].copy(leg.hip.quaternion);
      leg.rotations[1].copy(leg.knee.quaternion);
      leg.rotations[2].copy(leg.ankle.quaternion);
    }
    lift+=(leg.ankleTarget.y-leg.ankleAt.y)*.28;
    if(isGaitClip(subject.clip)&&leg.planted&&leg.corrected){
      hipAt.setFromMatrixPosition(leg.hip.matrixWorld);
      kneeAt.setFromMatrixPosition(leg.knee.matrixWorld);
      const reach=hipAt.distanceTo(kneeAt)+kneeAt.distanceTo(leg.ankleAt)-.006*scale;
      const east=hipAt.x-leg.ankleTarget.x,depth=hipAt.z-leg.ankleTarget.z;
      const vertical=Math.sqrt(Math.max(0,reach**2-east**2-depth**2));
      reachLift=Math.min(reachLift,leg.ankleTarget.y+vertical-hipAt.y);
    }
  }
  pelvisAt.setFromMatrixPosition(pelvis.matrixWorld);
  // Lower the centre of mass when the rear planted foot is below the hip's
  // reachable arc. Moving the foot instead would leave it hovering uphill.
  pelvisAt.y+=Math.max(-maxReachDrop*scale,Math.min(clamp(lift,-maxPelvis*scale,maxPelvis*scale),reachLift));
  pelvis.position.copy(pelvis.parent.worldToLocal(pelvisAt));
  pelvis.updateWorldMatrix(false,true);
  forward.set(0,0,1).transformDirection(entry.root.matrixWorld);
  for(const leg of legs){
    solveLeg(leg,forward);
    if(!isGaitClip(subject.clip)||!leg.planted)continue;
    // The reach clamp can shift the actual heel to the other side of a
    // tread edge. Measure the solved pose and clear it on that surface.
    leg.ankleTarget.setFromMatrixPosition(leg.ankle.matrixWorld);
    const height=leg.ankleTarget.y;
    clearSole(leg,1,rootAt.y+stepClearance*scale,support,scale);
    if(leg.ankleTarget.y-height>.001*scale)solveLeg(leg,forward);
  }
  state.applied=true;
  return strike;
}
