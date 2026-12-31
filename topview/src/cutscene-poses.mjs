import {THREE} from '../characters/world-api.mjs';
import {carrySeoloWrist,seoloSeatTurn,looseFeet,seoloSeatRest,sitsLoose} from './seolo-hands.mjs';
import {reachHand} from './hand-reach.mjs';
import {gestureHands} from './gesture-hands.mjs';

// Local bone rotations over each model's own animation sample. No root, feet,
// weapon sockets, hit frames or animation events are authored here.
const bones={
  lumbar:['spine_01'], torso:['spine_02','core'], neck:['neck_01','neck'], head:['head'],
  leftArm:['upperarm_l','armL'], leftElbow:['lowerarm_l','foreL'],
  rightArm:['upperarm_r','armR'], rightElbow:['lowerarm_r','foreR']
};
const poses={
  beckon:{torso:[.14,-.15,0],head:[-.17,.16,0],rightArm:[-.36,0,-.29],rightElbow:[-.49,0,0]},
  testify:{torso:[.10,.17,0],head:[-.14,-.08,.04],leftArm:[-.30,.17,.20],leftElbow:[-.29,0,0]},
  point:{torso:[-.03,-.18,0],head:[-.12,0,0],rightArm:[-.74,-.18,-.33],rightElbow:[-.16,0,0]},
  // The whole arm out from the shoulder: that way, far off. However the hands
  // were folded, the townsfolk's arm goes all the way to these angles.
  pointFar:{torso:[-.03,-.14,0],head:[-.10,0,0],to:{armR:[-1.38,0,-.10],foreR:[-.14,0,0]}},
  // Both arms about something too thick for them.
  embrace:{torso:[.05,0,0],head:[-.06,0,0],to:{armL:[-1.46,0,.72],foreL:[-.22,0,-.24],armR:[-1.46,0,-.72],foreR:[-.22,0,.24]}},
  // A hand over the brow against the light.
  shade:{torso:[.02,0,0],head:[.10,0,0],to:{armR:[-1.85,0,-.25],foreR:[-1.6,0,.8]}},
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
  if(!entry.motionPose)(entry.cutsceneRestore??=[]).push([bone,bone.position.clone(),bone.quaternion.clone(),bone.scale.clone()]);
}

export function restoreCutscenePose(entry){
  const rows=entry.cutsceneRestore;
  if(!rows)return;
  for(let i=rows.length-1;i>=0;i--){
    const [bone,position,rotation,scale]=rows[i];
    bone.position.copy(position);bone.quaternion.copy(rotation);bone.scale.copy(scale);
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

export function placeWrist(arm,elbow,hand,wristTarget,pole){
  const palm=point(hand),wristRotation=rotation(hand);
  const forearmLength=palm.distanceTo(point(elbow)),upperLength=point(elbow).distanceTo(point(arm));
  const start=point(arm),line=wristTarget.clone().sub(start);
  if(line.lengthSq()<.000009)return;
  const reach=THREE.MathUtils.clamp(line.length(),Math.abs(upperLength-forearmLength)+.003,upperLength+forearmLength-.003);
  line.normalize();
  const projection=(upperLength**2-forearmLength**2+reach**2)/(2*reach);
  const bend=Math.sqrt(Math.max(0,upperLength**2-projection**2));
  if(!pole){
    // A reach can cross the old shoulder-to-elbow ray. Carry the authored
    // bend plane from the sampled wrist ray, where the elbow side is defined.
    const from=palm.sub(start).normalize();
    pole=point(elbow).sub(start);
    pole.addScaledVector(from,-pole.dot(from));
    pole.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(from,line));
  }
  pole.addScaledVector(line,-pole.dot(line));
  if(pole.lengthSq()<.00001){
    pole.copy(point(elbow).sub(start));
    pole.addScaledVector(line,-pole.dot(line));
  }
  pole.normalize();
  const joint=start.clone().addScaledVector(line,projection).addScaledVector(pole,bend);
  aimBone(arm,point(elbow).sub(start),joint.sub(start));
  const hinge=point(elbow);
  aimBone(elbow,point(hand).sub(hinge),start.addScaledVector(line,reach).sub(hinge));
  hand.quaternion.copy(rotation(hand.parent).invert().multiply(wristRotation));
  hand.updateWorldMatrix(false,true);
}

// Translate a release socket without moving the actor's displayed body.
// A hand-attached weapon follows the solved wrist. Separately baked held
// props use the same achieved wrist displacement so the grip stays closed.
export function translateWeaponContact(entry,name,offset){
  if(offset.lengthSq()<1e-10)return;
  const rig=entry.rig,socket=rig.getObjectByName(name);
  if(!socket)return;
  let hand=socket.parent;
  while(hand&&!/^hand_[lr]$/.test(hand.name))hand=hand.parent;
  let prop;
  if(!hand){
    prop=socket.parent;
    hand=rig.getObjectByName(prop.name==='Held'?'hand_l':'hand_r');
  }
  if(!hand)return;
  const elbow=hand.parent,arm=elbow.parent;
  const before=point(hand);
  placeWrist(arm,elbow,hand,before.clone().add(offset));
  if(prop)prop.position.copy(prop.parent.worldToLocal(point(prop).add(point(hand).sub(before))));
}

// First-person aim: bring the owning hand's tool to its held point and,
// for a blade, turn the hand until the tool follows the given line
// (`along`, actor-local) and, given `edge`, rolls its edge toward it.
// A sword arm is re-solved for that hand (hand-reach.mjs). The blade's
// place in the hand is read while the sword is in it (`inHand`) and kept,
// so a draw or a sheathing under the hold never moves the hand.
export function poseFirstPersonHold(entry,hold,inHand=true){
  const socket=entry.rig.getObjectByName(hold.socket);
  if(!socket||!(hold.weight>0))return;
  entry.root.updateWorldMatrix(true,true);
  const tip=hold.point&&entry.rig.getObjectByName(hold.point.tip);
  let hand=socket;
  while(hand&&!/^hand_[lr]$/.test(hand.name))hand=hand.parent;
  const limb=tip&&hand?.name==='hand_r'?entry.swordArm:null;
  if(limb&&hold.release&&entry.holdArm){
    // Let go: the arm eases from its last held pose into the stroke; the
    // stroke's own swing is never re-solved.
    limb.bones.forEach((bone,i)=>{
      bone.quaternion.slerp(entry.holdArm[i],hold.weight);
      bone.updateWorldMatrix(false,true);
    });
    return;
  }
  if(limb){
    const into=rotation(hand).invert();
    if(inHand)entry.holdGrip={grip:point(socket).sub(point(hand)).applyQuaternion(into),
      tip:point(tip).sub(point(socket)).normalize().applyQuaternion(into),
      edge:new THREE.Vector3(1,0,0).applyQuaternion(rotation(socket.parent)).applyQuaternion(into)};
    const held=entry.holdGrip;
    if(!held)return;
    const facing=rotation(hand),blade=held.tip.clone().applyQuaternion(facing);
    const want=entry.root.localToWorld(new THREE.Vector3(...hold.at));
    // Without a line of its own the blade keeps the clip's grip: the whole
    // arm is carried about the shoulder into view, so wrist and elbow ask
    // what the over-shoulder pose asks.
    const shoulder=point(limb.bones[0]);
    const carry=new THREE.Quaternion().setFromUnitVectors(point(socket).sub(shoulder).normalize(),want.clone().sub(shoulder).normalize());
    const turned=(hold.along||hold.point.along?bladeTurn(entry,hold,blade,held.edge.clone().applyQuaternion(facing)):carry).multiply(facing);
    const wrist=want.sub(held.grip.clone().applyQuaternion(turned));
    // Solved whole, then met from the clip's own arm by the hold's weight:
    // easing in or out never re-chooses the elbow on the way.
    const before=limb.bones.map(bone=>bone.quaternion.clone());
    const line=held.tip.clone().applyQuaternion(turned);
    entry.holdReach=reachHand(limb,wrist,turned,entry.holdReach??{},{roll:line,pivot:held.grip});
    entry.holdArm=limb.bones.map(bone=>bone.quaternion.clone());
    if(hold.weight<1)limb.bones.forEach((bone,i)=>{
      bone.quaternion.copy(before[i].slerp(bone.quaternion,hold.weight));
      bone.updateWorldMatrix(false,true);
    });
    return;
  }
  // A caster's hand-held tool (Sodan's palm, talisman, bell): the whole
  // arm is carried about the shoulder into view and re-solved anatomically
  // (hand-reach.mjs), so the wrist keeps what the clip asks of it. Moving
  // only the wrist point bent the hand up to ~100° past its range and let
  // a talisman pass through the fingers (SODAN-TOOL-1 fix). A prop that
  // follows the hand from outside it (the bell under Root) is carried
  // rigidly with the hand.
  const casterArms=!tip&&entry.casterArms;
  if(casterArms){
    let prop=null,owner=hand;
    if(!owner){prop=socket.parent;owner=entry.rig.getObjectByName(prop?.name==='Held'?'hand_l':'hand_r');}
    const limb=owner&&casterArms[owner.name.slice(-1)];
    if(limb){
      const facing=rotation(owner),handAt=point(owner),inverse=facing.clone().invert();
      const carried=prop&&{at:point(prop).sub(handAt).applyQuaternion(inverse),turn:inverse.clone().multiply(rotation(prop))};
      if(hold.release){
        const last=entry.casterHeld;
        if(last?.limb!==limb)return;
        limb.bones.forEach((bone,i)=>{bone.quaternion.slerp(last.arm[i],hold.weight);bone.updateWorldMatrix(false,true);});
      }else{
        const want=entry.root.localToWorld(new THREE.Vector3(...hold.at));
        const shoulder=point(limb.bones[0]);
        const carry=new THREE.Quaternion().setFromUnitVectors(point(socket).sub(shoulder).normalize(),want.clone().sub(shoulder).normalize());
        // `upright` stands a held stake's point (socket -Y) part way up, so its
        // face is seen rather than its end; hand-reach keeps the wrist in range.
        if(hold.upright){
          const along=new THREE.Vector3(0,-1,0).applyQuaternion(carry.clone().multiply(rotation(socket)));
          const goal=along.clone().lerp(new THREE.Vector3(0,1,0),hold.upright).normalize();
          carry.premultiply(new THREE.Quaternion().setFromUnitVectors(along,goal));
        }
        const wrist=want.sub(point(socket).sub(handAt).applyQuaternion(carry));
        const before=limb.bones.map(bone=>bone.quaternion.clone());
        const states=entry.casterReach??={};
        reachHand(limb,wrist,carry.multiply(facing),states[owner.name]??={});
        if(hold.weight<1)limb.bones.forEach((bone,i)=>{
          bone.quaternion.copy(before[i].slerp(bone.quaternion,hold.weight));
          bone.updateWorldMatrix(false,true);
        });
      }
      // Root-authored props follow the wrist through the same arc on the
      // way out. Interpolating two world positions cuts across that arc.
      if(carried){
        const turn=rotation(owner);
        prop.quaternion.copy(rotation(prop.parent).invert().multiply(turn.clone().multiply(carried.turn)));
        prop.position.copy(prop.parent.worldToLocal(point(owner).add(carried.at.applyQuaternion(turn))));
        prop.updateWorldMatrix(false,true);
        if(hold.grip){
          const grip=owner.localToWorld(new THREE.Vector3(...hold.grip));
          if(!hold.release){
            // Close the fingers on the final mouth without moving the launch socket.
            reachHand(limb,point(owner).addScaledVector(point(socket).sub(grip),hold.weight),turn);
          }else if(entry.sample.clip==='GourdDraw'){
            // GourdDraw samples the first 24% of Throw. The fingers curl
            // at .10 and the bottle leaves the belt completely at .15.
            const contact=THREE.MathUtils.smoothstep(entry.sample.phase*.24,.10,.15);
            prop.position.addScaledVector(prop.parent.worldToLocal(grip).sub(prop.parent.worldToLocal(point(socket))),contact);
            prop.updateWorldMatrix(false,true);
          }
        }
      }
      if(!hold.release)entry.casterHeld={limb,arm:limb.bones.map(bone=>bone.quaternion.clone())};
      return;
    }
  }
  if(tip&&hand){
    const turn=bladeTurn(entry,hold,point(tip).sub(point(socket)).normalize(),
      hold.edge&&new THREE.Vector3(1,0,0).applyQuaternion(rotation(socket.parent)));
    const weighted=new THREE.Quaternion().slerp(turn,hold.weight);
    hand.quaternion.copy(rotation(hand.parent).invert().multiply(weighted).multiply(rotation(hand)));
    hand.updateWorldMatrix(false,true);
  }
  const want=entry.root.localToWorld(new THREE.Vector3(...hold.at));
  translateWeaponContact(entry,hold.socket,want.sub(point(socket)).multiplyScalar(hold.weight));
}

// World turn taking a blade line (and its edge side) to the hold's.
function bladeTurn(entry,hold,now,edgeNow){
  const along=new THREE.Vector3(...(hold.along??hold.point.along)).normalize().transformDirection(entry.root.matrixWorld);
  const turn=new THREE.Quaternion().setFromUnitVectors(now,along);
  if(hold.edge&&edgeNow){
    // Roll about the blade: the sword bone's +X is the edge side.
    const flat=v=>v.addScaledVector(along,-v.dot(along));
    const have=flat(edgeNow.clone().applyQuaternion(turn));
    const want=flat(new THREE.Vector3(...hold.edge).transformDirection(entry.root.matrixWorld));
    if(have.lengthSq()>1e-6&&want.lengthSq()>1e-6){
      have.normalize();want.normalize();
      const angle=Math.atan2(along.dot(have.clone().cross(want)),have.dot(want));
      turn.premultiply(new THREE.Quaternion().setFromAxisAngle(along,angle));
    }
  }
  return turn;
}

// Use the same local fork target as the engine launch; solve the left arm,
// never animate a separate staff away from its gripping hand.
export function poseStaffCast(entry,origin){
  const socket=entry.rig.getObjectByName('StaffFork');
  if(!socket||!origin)return;
  entry.root.updateWorldMatrix(true,true);
  const want=entry.root.localToWorld(new THREE.Vector3(...origin));
  translateWeaponContact(entry,'StaffFork',want.sub(point(socket)));
}

// The authored grip stays rigid. Only a planted tip resolves to the local
// support surface; the staff never participates in HPX collision or movement.
export function fitStaffContact(entry,subject,sockets,support,elapsed=Infinity){
  // On the move under an aim the staff is carried, not walked with.
  const window=!subject.upper&&(subject.clip==='Brace'||sockets.staffContacts?.[subject.clip]?.find(([a,b])=>subject.phase>=a&&subject.phase<=b));
  // The body can still be settling onto the ground when the contact begins:
  // taken at once, the staff was pulled down and came back up with it.
  const sole=entry.staffSole??={weight:elapsed===Infinity?1:0};
  // And let go of the ground as softly as it took it.
  sole.weight=THREE.MathUtils.clamp(sole.weight+(window?1:-1)*elapsed/.12,0,1);
  if(!support||!sole.weight)return;
  const [arm,elbow,hand,staff,tip]=entry.staffRig??=
    ['upperarm_l','lowerarm_l','hand_l','Held',sockets.names.staffFoot].map(name=>entry.rig.getObjectByName(name));
  if(!tip||!staff||!hand)return;
  const at=point(tip),floor=support(at.x,at.z,entry.root.position.y+.22,p=>p.landable&&p.kind!=='water');
  if(!floor||Math.abs(floor.z-at.y)>.22)return;
  const delta=(floor.z+.006-at.y)*THREE.MathUtils.smoothstep(sole.weight,0,1);
  if(Math.abs(delta)<.004)return;
  const wrist=point(hand),pole=point(elbow).sub(point(arm));
  const staffAt=point(staff);
  for(const joint of [arm,elbow,hand,staff])keep(entry,joint);
  const wanted=wrist.clone();
  wanted.y+=delta;
  placeWrist(arm,elbow,hand,wanted,pole);
  staff.position.copy(staff.parent.worldToLocal(staffAt.add(point(hand).sub(wrist))));
  staff.updateWorldMatrix(false,true);
}

export function guideSeoloRecovery(entry,phase){
  const [arm,elbow,hand]=['upperarm_r','lowerarm_r','hand_r'].map(name=>entry.rig.getObjectByName(name));
  const chest=entry.rig.getObjectByName('spine_02');
  if(!arm||!elbow||!hand||!chest)return;
  const chestAt=point(chest),wrist=point(hand),facing=rotation(entry.root);
  // Let the returning hand pass around the coat before it drops to the belt.
  const out=new THREE.Vector3(-1,0,0).applyQuaternion(facing);
  const beside=wrist.clone().sub(chestAt).dot(out);
  const guide=THREE.MathUtils.smoothstep(phase,0,.13)*(1-THREE.MathUtils.smoothstep(phase,.46,.91));
  const move=Math.max(0,.25-beside)*guide;
  if(move<.006)return;
  const pole=new THREE.Vector3(-.88,.08,-.40).applyQuaternion(facing);
  for(const bone of [arm,elbow,hand])keep(entry,bone);
  placeWrist(arm,elbow,hand,wrist.addScaledVector(out,move),pole);
}

function legRig(entry){
  const rig=entry.rig;
  return entry.cutsceneRest??={pelvis:rig.getObjectByName('pelvis'),legs:['l','r'].map(side=>
    ['thigh','calf','foot'].map(joint=>rig.getObjectByName(joint+'_'+side)))};
}

function placePelvis(entry,at,plant,seat,settle=0,splay=0){
  const {pelvis,legs}=legRig(entry);
  if(!pelvis||legs.some(leg=>leg.some(bone=>!bone)))return;
  const feet=legs.map(([hip,knee,ankle])=>({at:point(ankle),quaternion:rotation(ankle),
    thigh:point(hip).distanceTo(point(knee)),shin:point(knee).distanceTo(point(ankle))}));
  if(seat)for(const [i,foot] of feet.entries())foot.at.lerp(seat.feet[i],settle);
  if(plant)feet[plant.side].at.lerp(plant.at,plant.weight);
  const facing=rotation(entry.root),forward=new THREE.Vector3(0,0,1).applyQuaternion(facing);
  keep(entry,pelvis);
  pelvis.position.copy(pelvis.parent.worldToLocal(at));
  pelvis.updateWorldMatrix(false,true);
  for(const [i,[hip,knee,ankle]] of legs.entries()){
    const foot=feet[i],start=point(hip),line=foot.at.clone().sub(start);
    const length=Math.min(line.length(),foot.thigh+foot.shin-.0001);line.normalize();
    if(length<.001)continue;
    const projection=(foot.thigh**2-foot.shin**2+length**2)/(2*length);
    const bend=Math.sqrt(Math.max(0,foot.thigh**2-projection**2));
    const open=forward.clone();
    if(splay){
      open.addScaledVector(new THREE.Vector3(i===0?1:-1,0,0).applyQuaternion(facing),(i===0?.07:.09)*splay);
      foot.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),(i===0?.09:-.12)*splay));
    }
    const direction=open.addScaledVector(line,-open.dot(line)).normalize();
    const joint=start.clone().addScaledVector(line,projection).addScaledVector(direction,bend);
    for(const bone of [hip,knee,ankle])keep(entry,bone);
    aimBone(hip,point(knee).sub(start),joint.clone().sub(start));
    const kneeAt=point(knee);
    aimBone(knee,point(ankle).sub(kneeAt),foot.at.clone().sub(kneeAt));
    ankle.quaternion.copy(rotation(ankle.parent).invert().multiply(foot.quaternion));
  }
}

export function tavernSeatPose(daybed,site,facing,floor){
  const model=daybed?.visual?.act1Model;
  if(!model?.solid)return null;
  const [length,width,height]=model.solid.map(size=>size*model.scale);
  const forward=new THREE.Vector3(Math.sin(facing),0,Math.cos(facing));
  const lateral=new THREE.Vector3(forward.z,0,-forward.x);
  const along=new THREE.Vector3(Math.cos(daybed.rotation),0,-Math.sin(daybed.rotation));
  const across=new THREE.Vector3(-along.z,0,along.x);
  const center=new THREE.Vector3(daybed.x,daybed.z+height,daybed.y);
  const relative=new THREE.Vector3(site.x,center.y,site.z).sub(center);
  const nearEnd=Math.abs(forward.dot(along))>=Math.abs(forward.dot(across));
  const a=nearEnd?Math.sign(forward.dot(along))*(length*.5-.15):THREE.MathUtils.clamp(relative.dot(along),-.30,.30);
  const b=nearEnd?THREE.MathUtils.clamp(relative.dot(across),-width*.24,width*.24):Math.sign(forward.dot(across))*(width*.5-.15);
  const hip=center.clone().addScaledVector(along,a).addScaledVector(across,b);
  hip.y+=.105;
  const feet=[.132,-.124].map((side,i)=>{
    const at=hip.clone().addScaledVector(forward,i===0?.42:.47).addScaledVector(lateral,side);
    const support=floor(at.x,at.z);
    if(!support||support.z>=center.y-.08)return null;
    at.y=support.z+.069;
    return at;
  });
  return feet.every(Boolean)?{hip,feet,forward,lateral}:null;
}

// During the rise, the seat and two world-space boot contacts own the legs.
export function tavernStandPose(entry,seat,elapsed){
  const {pelvis,legs}=legRig(entry);
  if(!pelvis||legs.some(leg=>leg.some(bone=>!bone)))return;
  const smooth=THREE.MathUtils.smoothstep;
  // Fold over the planted feet before leaving the seat. Hip extension
  // carries the pelvis up and forward together, then the back unfolds.
  const chestLean=smooth(elapsed,.48,1.07)*(1-smooth(elapsed,1.12,2.09));
  const standing=point(pelvis);
  const rise=smooth(elapsed,.88,2.06);
  const hip=seat.hip.clone().lerp(standing,rise);
  // Up on both boots, then each foot steps under the body in turn.
  const loose=sitsLoose(entry),feet=!loose?seat.feet:looseFeet(seat).map((at,i)=>{
    const step=smooth(elapsed,i===1?1.84:2.18,i===1?2.24:2.58);
    const foot=at.clone().lerp(point(legs[i][2]),step);
    foot.y+=.045*Math.sin(Math.PI*step);
    return foot;
  });
  for(const [i,[upper,knee,ankle]] of legs.entries()){
    const origin=point(upper),ankleAt=point(ankle),kneeAt=point(knee);
    const reach=origin.distanceTo(kneeAt)+kneeAt.distanceTo(ankleAt)-.008;
    const relative=origin.sub(standing).add(hip).sub(feet[i]);
    hip.y=Math.min(hip.y,hip.y-relative.y+Math.sqrt(Math.max(0,reach**2-relative.x**2-relative.z**2)));
  }
  placePelvis(entry,hip,undefined,{feet},1,loose?1-smooth(elapsed,1.02,2.12):0);
  setCutscenePose(entry,null,0,0,false,{
    lumbar:[.43*chestLean,0,0],
    torso:[.24*chestLean,0,.018*chestLean],
    neck:[-.15*chestLean,0,0],
    head:[-.18*chestLean,0,0],
  });
  const handSupport=1-smooth(elapsed,.86,1.39);
  if(handSupport>0)seatHand(entry,seat,handSupport,0);
}

const lowReadyClips=/^(?:Idle|Start|Walk|Run|Stop\d*|Turn(?:Left|Right)?)$/;
export function seoloCanCarryLow(clip){return lowReadyClips.test(clip);}

export function poseSeoloLowReady(entry,weight=1){
  if(weight<=0)return;
  const [leftArm,leftElbow,leftHand,rightArm,rightElbow,rightHand,bow,nock,grip,tip,torso]=
    entry.lowReadyBones??=['upperarm_l','lowerarm_l','hand_l','upperarm_r','lowerarm_r','hand_r',
      'Bow','Nock','SeoloBowGrip','SeoloBowUp','spine_02'].map(name=>entry.rig.getObjectByName(name));
  if(!torso||!tip||!grip||!nock||!bow||!rightHand||!rightElbow||!rightArm||!leftHand||!leftElbow||!leftArm)return;
  const nodes=[torso,leftArm,leftElbow,leftHand,rightArm,rightElbow,rightHand,bow,nock];
  for(const node of nodes)keep(entry,node);

  entry.root.updateWorldMatrix(true,true);
  const oldGrip=point(grip),oldBow=bow.matrixWorld.clone();
  const wristInBow=oldBow.clone().invert().multiply(leftHand.matrixWorld);
  const nockInBow=oldBow.clone().invert().multiply(nock.matrixWorld);
  const facing=rotation(entry.root);
  const axis=point(tip).sub(oldGrip).normalize();
  const diagonal=new THREE.Vector3(.12,.40,.91).normalize().applyQuaternion(facing);
  const turn=new THREE.Quaternion().setFromUnitVectors(axis,diagonal);
  turn.slerp(new THREE.Quaternion(),1-weight);
  const move=new THREE.Vector3(.02,.05,.15).applyQuaternion(facing).multiplyScalar(weight);
  const carry=new THREE.Matrix4().makeRotationFromQuaternion(turn);
  carry.setPosition(oldGrip.clone().add(move).sub(oldGrip.clone().applyQuaternion(turn)));
  carry.multiply(oldBow);

  torso.rotateX(.09*weight);
  torso.rotateY(.07*weight);
  const wristTarget=carry.clone().multiply(wristInBow);
  const inside=new THREE.Vector3(.84,-.11,-.52).applyQuaternion(facing);
  placeWrist(leftArm,leftElbow,leftHand,new THREE.Vector3().setFromMatrixPosition(wristTarget),inside);
  const wantedTurn=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(wristTarget));
  leftHand.quaternion.copy(rotation(leftHand.parent).invert().multiply(wantedTurn));
  const displacement=point(leftHand).sub(new THREE.Vector3().setFromMatrixPosition(wristTarget));
  const palm=point(rightHand);
  const rightGuard=entry.root.localToWorld(new THREE.Vector3(-.205,.92,.23));
  const before=point(rightHand).sub(point(rightElbow)).normalize();
  const turnAtWrist=rotation(rightHand);
  placeWrist(rightArm,rightElbow,rightHand,palm.lerp(rightGuard,weight*.83),
    new THREE.Vector3(-.85,-.1,-.52).applyQuaternion(facing));
  carrySeoloWrist(rightHand,before,turnAtWrist);
  carry.setPosition(new THREE.Vector3().setFromMatrixPosition(carry).add(displacement));
  for(const [node,target] of [[bow,carry],[nock,carry.clone().multiply(nockInBow)]]){
    node.parent.updateWorldMatrix(true,false);
    target.premultiply(node.parent.matrixWorld.clone().invert()).decompose(node.position,node.quaternion,node.scale);
  }
}

// `reach` takes the hand off the knee to a point of its own: {at, weight}.
function seatHand(entry,seat,settle,speaking,side='r',tilt=0,reach){
  const hands=entry.seatHands??={};
  const [arm,elbow,hand,knee]=hands[side]??=['upperarm','lowerarm','hand','calf'].map(name=>entry.rig.getObjectByName(name+'_'+side));
  const sign=side==='r'?1:-1;
  if(!arm||!elbow||!hand||!knee)return;
  const target=point(knee).addScaledVector(seat.forward,-.04+.13*speaking).addScaledVector(seat.lateral,sign*(.03+.05*speaking));
  target.y+=(entry.kind==='seolo'?.125:.082)+.21*speaking;
  const loose=sitsLoose(entry)&&seoloSeatRest(entry,side,seat.forward,seat.lateral);
  // Speaking lifts the hand off the knee: elbow stays low, palm turns in.
  if(loose)target.copy(loose.wrist).addScaledVector(seat.forward,.05*speaking).addScaledVector(seat.lateral,sign*.02*speaking).setY(loose.wrist.y+.15*speaking);
  const free=reach?.weight??0;
  if(free)target.lerp(reach.at,free);
  const wrist=point(hand).lerp(target,settle);
  for(const bone of [arm,elbow,hand])keep(entry,bone);
  // Release the knee support gradually. A fixed elbow pole, even at an
  // infinitesimal wrist weight, would otherwise pop back to the Idle pole.
  const release=settle<.6;
  const prior=release&&[arm,elbow,hand].map(bone=>bone.quaternion.clone());
  const before=point(hand).sub(point(elbow)).normalize(),turn=rotation(hand);
  if(free&&loose)loose.pole.lerp(seat.lateral.clone().multiplyScalar(-sign*.62).setY(-.78),free);
  placeWrist(arm,elbow,hand,wrist,loose?loose.pole:seat.lateral.clone().multiplyScalar(-sign).addScaledVector(seat.forward,-.21));
  if(entry.kind==='seolo'){
    carrySeoloWrist(hand,before,turn);
    const flat=seoloSeatTurn(entry,hand,side,seat.forward,settle*(1-speaking)*(1-free),loose?.fingers);
    hand.quaternion.copy(rotation(hand.parent).invert().multiply(flat));
    hand.updateWorldMatrix(false,true);
  }else if(entry.kind==='hwigyeom'||entry.kind==='damheo'){
    carrySeoloWrist(hand,before,turn);
  }else if(tilt)hand.rotateY(tilt);
  if(release){
    const amount=1-THREE.MathUtils.smoothstep(settle,0,.6);
    arm.quaternion.slerp(prior[0],amount);
    elbow.quaternion.slerp(prior[1],amount);
    hand.quaternion.slerp(prior[2],amount);
  }
}

function faceConversation(entry,head,target,eyeHeight,focus){
  if(!entry.gazeForward){
    const bound=entry.model.scene.getObjectByName(head.name);
    entry.gazeForward=new THREE.Vector3(0,0,1);
    if(bound)entry.gazeForward.applyQuaternion(rotation(bound).invert());
  }
  const from=entry.gazeForward.clone().applyQuaternion(rotation(head));
  const toward=target.clone().sub(point(head));
  toward.y-=eyeHeight;
  if(toward.lengthSq()<.01)return;
  keep(entry,head);
  aimBone(head,from,from.clone().lerp(toward.normalize(),focus));
}

function balanceConversation(entry,torso,head,stance,target,lean,focus){
  const root=point(torso);
  const upright=target.clone().sub(root).setY(0).normalize().multiplyScalar(lean).setY(1);
  const sampled=point(head).sub(root).normalize();
  // Keep the sampled stance on older rigs with thighs under the core.
  keep(entry,torso);
  aimBone(torso,sampled,sampled.clone().lerp(upright.normalize(),focus));
  const inverse=rotation(torso).invert();
  for(const {bone,position,orientation} of stance){
    keep(entry,bone);
    bone.position.copy(torso.worldToLocal(position));
    bone.quaternion.copy(orientation.premultiply(inverse));
  }
}

// Damp the vertical hip beat of the authored in-place loop while retaining
// the two sampled ankle positions and floor contact through the leg chain.
export function steadyWalk(entry,{phase=0,meters,floor}={}){
  const {pelvis,legs}=legRig(entry);
  if(!pelvis)return;
  if(entry.walkPelvisCenter===undefined){
    const track=entry.model.clips.get('Walk')?.tracks.find(row=>row.name==='pelvis.position');
    const mean=new THREE.Vector3(),sample=new THREE.Vector3();
    if(track?.values.length){
      for(let at=0;at<track.values.length;at+=3)mean.add(sample.fromArray(track.values,at));
      entry.walkPelvisCenter=mean.multiplyScalar(3/track.values.length);
    }else entry.walkPelvisCenter=null;
  }
  if(!entry.walkPelvisCenter)return;
  const at=point(pelvis),center=pelvis.parent.localToWorld(entry.walkPelvisCenter.clone());
  at.y+=THREE.MathUtils.clamp((center.y-at.y)*.48,-.035,.035);
  let plant,contact;
  // The four authored Walk loops have left and right contact around phases
  // .96 and .46. Starting a loop midway must keep the authored support side.
  const cycle=(phase+.04)%1;
  const last=entry.walkLock,half=Math.floor(cycle*2),fraction=cycle*2-half;
  if(floor&&Number.isFinite(meters)&&legs.every(leg=>leg[2])){
    const turn=last&&Math.abs(Math.sin((entry.root.rotation.y-last.yaw)*.5));
    const advance=last?meters-last.meters:0;
    const reset=!last||turn>.32||advance<0||advance>.48;
    if(reset||last.half!==half){
      const feet=legs.map(([, ,ankle])=>point(ankle)),sample=feet.map(at=>floor(at.x,at.z));
      const height=feet.map((at,i)=>at.y-(sample[i]?.z??entry.root.position.y));
      const side=half;
      if(!reset&&advance>.006&&sample[side])contact=half;
      entry.walkLock={half,side,at:feet[side],yaw:entry.root.rotation.y,meters};
      if(sample[side])entry.walkLock.at.y=sample[side].z+THREE.MathUtils.clamp(height[side],.045,.16);
    }else{
      last.meters=meters;
    }
    const lock=entry.walkLock,foot=point(legs[lock.side][2]);
    const weight=THREE.MathUtils.smoothstep(fraction,0,.13)*(1-THREE.MathUtils.smoothstep(fraction,.58,.96));
    if(foot.distanceToSquared(lock.at)<.29**2&&weight>.01)plant={...lock,weight:weight*.84};
  }else entry.walkLock=null;
  placePelvis(entry,at,plant);
  return contact;
}

export function followSheath(entry){
  const sword=entry.sword??entry.rig.getObjectByName('Sword');
  const stow=entry.swordStow??=entry.rig.getObjectByName('SwordStow');
  if(!sword||!stow)return;
  keep(entry,sword);
  stow.updateWorldMatrix(true,false);
  sword.parent.updateWorldMatrix(true,false);
  const local=new THREE.Matrix4().copy(sword.parent.matrixWorld).invert().multiply(stow.matrixWorld);
  local.decompose(sword.position,sword.quaternion,sword.scale);
}

// The rebuilt coat lies down over the lap instead of standing off the thighs.
function layHem(entry,rest){
  const across=new THREE.Vector3(1,0,0).applyQuaternion(rotation(entry.root));
  const lay=new THREE.Quaternion().setFromAxisAngle(across,THREE.MathUtils.degToRad(25)*rest);
  for(const name of ['follow_hem_l','follow_hem_r']){
    const bone=entry.rig.getObjectByName(name);
    if(!bone)continue;
    keep(entry,bone);
    const turned=rotation(bone).premultiply(lay);
    bone.quaternion.copy(rotation(bone.parent).invert().multiply(turned));
    bone.updateWorldMatrix(false,true);
  }
}
export function setCutscenePose(entry,name,weight,rest=0,seated=false,additive,seat){
  const rotations=poses[name];
  if((!rotations||weight<=0)&&rest<=0&&!additive)return;
  const rig=entry.rig;
  entry.cutsceneBones??=Object.fromEntries(Object.entries(bones).map(([key,names])=>
    [key,names.map(part=>rig.getObjectByName(part)).find(part=>part?.isBone)]));
  const {head,torso,neck}=entry.cutsceneBones;
  // Capture this layer's input, including the baked cervical split. The
  // seated idle, dialogue gaze and stand-up can all share the same clip.
  const baseNeck=entry.kind==='seolo'&&neck&&head?.parent===neck?neck.quaternion.clone():null;
  const baseGaze=baseNeck?.clone().multiply(head.quaternion);
  let stance;
  if(additive?.lookAt&&additive.standingLean!==undefined&&torso&&head){
    const legs=['thighL','thighR'].map(part=>rig.getObjectByName(part));
    if(torso.parent?.name==='hips')stance=[];
    else if(legs.every(bone=>bone?.parent===torso)){
      stance=legs.map(bone=>({bone,position:point(bone),orientation:rotation(bone)}));
    }
  }
  // Rig membership is fixed. Keep the grip transform local to this actor.
  if(!entry.cutsceneGrip){
    const sword=rig.getObjectByName('Sword');
    const tool=sword??rig.getObjectByName('Bow')??rig.getObjectByName('Held');
    const holder=rig.getObjectByName(sword?'Sheath':entry.kind==='hwigyeom'?'hand_r':'hand_l');
    const grip=tool&&holder&&holder!==tool.parent?new THREE.Matrix4():null;
    const nock=grip&&tool.name==='Bow'?rig.getObjectByName('Nock'):null;
    entry.cutsceneGrip={tool,holder,grip,nock,nockLocal:nock?new THREE.Matrix4():null};
  }
  const {tool,holder,grip,nock,nockLocal}=entry.cutsceneGrip;
  if(grip){
    holder.updateWorldMatrix(true,false);tool.updateWorldMatrix(true,false);
    nock?.updateWorldMatrix(true,false);
    grip.copy(holder.matrixWorld).invert().multiply(tool.matrixWorld);
    if(nock)nockLocal.copy(tool.matrixWorld).invert().multiply(nock.matrixWorld);
  }
  if(rest>0){
    const {pelvis}=legRig(entry);
    if(pelvis){
      const forward=new THREE.Vector3(0,0,1).applyQuaternion(rotation(entry.root));
      const at=point(pelvis);
      if(seat)at.lerp(seat.hip,rest);
      else{
        at.addScaledVector(forward,-(seated?.33:.12)*rest);
        at.y-=(seated?.53:.30)*rest;
      }
      const loose=seat&&sitsLoose(entry);
      placePelvis(entry,at,undefined,loose?{feet:looseFeet(seat)}:seat,rest,loose?rest:0);
      if(additive?.toe)legRig(entry).legs[0][2].rotateX(additive.toe);
      if(entry.kind==='seolo'&&entry.model.scene.userData.rebirth)layHem(entry,rest);
    }
  }
  // The four companions lead a gesture with the hand (gesture-hands.mjs).
  const led=!(seat&&rest>0&&!additive?.stretch)&&!!entry.gestureArms;
  if(weight>0&&rotations||additive)for(const [key,bone] of Object.entries(entry.cutsceneBones)){
    const whole=weight>0&&rotations?.to?.[bone?.name];
    if(whole){keep(entry,bone);bone.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(...whole)),weight);continue;}
    const gesture=weight>0&&!(led&&/Arm|Elbow/.test(key))&&rotations?.[key],detail=additive?.[key];
    if(!bone||!gesture&&!detail)continue;
    keep(entry,bone);
    bone.rotateX((gesture?.[0]??0)*weight+(detail?.[0]??0));
    bone.rotateY((gesture?.[1]??0)*weight+(detail?.[1]??0));
    bone.rotateZ((gesture?.[2]??0)*weight+(detail?.[2]??0));
  }
  if(led)gestureHands(entry,name,weight,additive,keep);
  if(additive?.lookAt&&head){
    const focus=additive.focus??1;
    if(stance)balanceConversation(entry,torso,head,stance,additive.lookAt,additive.standingLean,focus);
    faceConversation(entry,head,additive.lookAt,additive.eyeHeight??0,focus);
  }
  if(baseGaze){
    // Only distribute the gesture delta. Preserve the final direction and
    // leave the chest, both hands and HPX sockets exactly where they were.
    const gaze=neck.quaternion.clone().multiply(head.quaternion);
    const delta=gaze.clone().multiply(baseGaze.invert());
    keep(entry,neck);keep(entry,head);
    neck.quaternion.identity().slerp(delta,.58).multiply(baseNeck).normalize();
    head.quaternion.copy(neck.quaternion).invert().multiply(gaze).normalize();
    neck.updateWorldMatrix(true,true);
  }
  if(seat&&rest>0){
    const support=rest*(1-.87*(additive?.stretch??0));
    seatHand(entry,seat,support,weight,'r',additive?.palmTilt,additive?.reach);
    if(seat.bothHands)seatHand(entry,seat,support,entry.kind==='hwigyeom'?weight:0,'l');
  }
  if(grip&&additive?.planted){
    // He leans on a staff that stands: the hand stays on it, not it on the hand.
    const arm=holder.parent.parent,elbow=holder.parent;
    for(const bone of [arm,elbow,holder])keep(entry,bone);
    arm.updateWorldMatrix(true,true);tool.updateWorldMatrix(true,false);
    const held=tool.matrixWorld.clone().multiply(grip.invert());
    placeWrist(arm,elbow,holder,new THREE.Vector3().setFromMatrixPosition(held));
    holder.quaternion.copy(rotation(elbow).invert().multiply(new THREE.Quaternion().setFromRotationMatrix(held)));
    holder.updateWorldMatrix(false,true);
  }else if(grip){
    keep(entry,tool);holder.updateWorldMatrix(true,false);
    tool.parent.updateWorldMatrix(true,false);
    grip.premultiply(holder.matrixWorld).premultiply(tool.parent.matrixWorld.clone().invert());
    grip.decompose(tool.position,tool.quaternion,tool.scale);
    if(nock){
      keep(entry,nock);
      tool.updateWorldMatrix(true,false);
      nock.parent.updateWorldMatrix(true,false);
      nockLocal.premultiply(tool.matrixWorld).premultiply(nock.parent.matrixWorld.clone().invert());
      nockLocal.decompose(nock.position,nock.quaternion,nock.scale);
    }
  }
}

// Reach with the body before taking up the slack. The planted feet stay
// with HPX. The contact is in world space, including the gate's yaw.
export function poseWheel(entry,{at,weight,load}){
  const limb=entry.wheelArm;
  if(!limb||!weight)return;
  // The last tooth is below elbow height. Take the weight in the knees
  // instead of pulling a straight arm away from the descending peg.
  const press=weight*THREE.MathUtils.smoothstep(load,.42,1);
  setCutscenePose(entry,'reach',weight*(.43+.54*load),.62*press,false,{
    lumbar:[.32*press,0,0],neck:[-.12*press,0,0],
  });
  const [arm,,hand]=limb.bones;
  const joint=hand.getObjectByName('middle_01_r');
  const grip=point(joint).lerp(point(hand),.2);
  const peg=new THREE.Vector3(at.x,at.z,at.y),shoulder=point(arm);
  const carry=new THREE.Quaternion().setFromUnitVectors(grip.clone().sub(shoulder).normalize(),peg.clone().sub(shoulder).normalize());
  const wrist=peg.sub(grip.sub(point(hand)).applyQuaternion(carry));
  const before=limb.bones.map(bone=>bone.quaternion.clone());
  entry.wheelElbow=reachHand(limb,wrist,carry.multiply(rotation(hand)),entry.wheelElbow??{});
  limb.bones.forEach((bone,i)=>bone.quaternion.slerp(before[i],1-weight));
  arm.updateWorldMatrix(true,true);
}
