import {THREE} from '../characters/world-api.mjs';
import {placeWrist} from './cutscene-poses.mjs';
import {seoloSeatRest,seoloSeatTurn,sitsLoose} from './seolo-hands.mjs';

const {smoothstep}=THREE.MathUtils;
const vector=()=>new THREE.Vector3();
const matrix=()=>new THREE.Matrix4();
const rotation=()=>new THREE.Quaternion();
const east=new THREE.Vector3(1,0,0);
const up=new THREE.Vector3(0,1,0);
const forward=new THREE.Vector3(0,0,1);

function toLocal(object,world,scratch){
  object.parent.updateWorldMatrix(true,false);
  scratch.copy(object.parent.matrixWorld).invert().multiply(world);
  scratch.decompose(object.position,object.quaternion,object.scale);
}

function seatTop(daybed){
  const model=daybed?.visual?.act1Model;
  if(!model?.solid)return null;
  const [long,wide,high]=model.solid.map(dimension=>dimension*model.scale);
  const center=new THREE.Vector3(daybed.x,daybed.z+high,daybed.y);
  const along=east.clone().applyAxisAngle(up,daybed.rotation);
  const across=forward.clone().applyAxisAngle(up,daybed.rotation);
  return {center,along,across,halfLength:long*.5,halfWidth:wide*.5};
}

function restBowPose(entry,bow,nock,limbs,grip,tip,floor,seat){
  entry.root.updateWorldMatrix(true,true);
  const inverseBow=bow.matrixWorld.clone().invert();
  const gripAt=grip.getWorldPosition(vector()).applyMatrix4(inverseBow);
  const lengthAxis=tip.getWorldPosition(vector()).applyMatrix4(inverseBow).sub(gripAt).normalize();
  const stringSide=nock.getWorldPosition(vector()).applyMatrix4(inverseBow).sub(gripAt);
  stringSide.addScaledVector(lengthAxis,-stringSide.dot(lengthAxis));
  if(lengthAxis.lengthSq()<.5||stringSide.lengthSq()<1e-6)return null;
  stringSide.normalize();
  const localBasis=matrix().makeBasis(lengthAxis,stringSide,vector().crossVectors(lengthAxis,stringSide)).invert();
  const facing=entry.root.getWorldQuaternion(rotation());
  const left=east.clone().applyQuaternion(facing);
  const ahead=forward.clone().applyQuaternion(facing);
  const length=seat?seat.along.clone():ahead.clone().addScaledVector(left,.17).normalize().negate();
  const width=vector().crossVectors(up,length).addScaledVector(up,seat?-.10:-1.88).normalize();
  const worldBasis=matrix().makeBasis(length,width,vector().crossVectors(length,width));
  const orientation=rotation().setFromRotationMatrix(worldBasis.multiply(localBasis)).normalize();
  const beside=seat&&sitsLoose(entry);   // within a sideways reach, not behind the back
  const origin=entry.root.getWorldPosition(vector()).addScaledVector(left,beside?.42:.27).addScaledVector(ahead,beside?-.21:seat?-.29:.05);
  if(seat){
    const {center,along,across,halfLength,halfWidth}=seat;
    const relative=origin.clone().sub(center);
    const endRoom=Math.min(.34,halfLength*.6),edgeRoom=Math.min(.14,halfWidth*.6);
    origin.copy(center)
      .addScaledVector(along,THREE.MathUtils.clamp(relative.dot(along),-halfLength+endRoom,halfLength-endRoom))
      .addScaledVector(across,THREE.MathUtils.clamp(relative.dot(across),-halfWidth+edgeRoom,halfWidth-edgeRoom));
  }
  const size=bow.getWorldScale(vector());
  origin.sub(gripAt.multiply(size).applyQuaternion(orientation));
  const placement=matrix().compose(origin,orientation,size);
  const vertex=vector(),relative=vector();
  let lift=-Infinity,supported=true;
  limbs.traverse(part=>{
    if(!part.isMesh)return;
    const vertices=part.geometry.getAttribute('position');
    const transform=placement.clone().multiply(inverseBow).multiply(part.matrixWorld);
    for(let i=0;i<vertices.count;i++){
      vertex.fromBufferAttribute(vertices,i).applyMatrix4(transform);
      if(seat)relative.copy(vertex).sub(seat.center);
      const onSeat=seat&&Math.abs(relative.dot(seat.along))<=seat.halfLength&&Math.abs(relative.dot(seat.across))<=seat.halfWidth;
      const height=onSeat?seat.center.y:floor(vertex.x,vertex.z)?.z;
      if(Number.isFinite(height))lift=Math.max(lift,height-vertex.y);
      else supported=false;
    }
  });
  if(!supported||!Number.isFinite(lift))return null;
  origin.y+=lift+.002;
  return placement.setPosition(origin);
}

// Leaning for the bow must not drag the other hand off its knee, nor tip
// the head with the trunk.
function freeHand(entry,weight){
  const [arm,elbow,hand,neck,head]=['upperarm_r','lowerarm_r','hand_r','neck_01','head'].map(name=>entry.rig.getObjectByName(name));
  entry.root.updateWorldMatrix(true,true);
  const wrist=hand.getWorldPosition(vector()),turned=hand.getWorldQuaternion(rotation()),gaze=head.getWorldQuaternion(rotation());
  const elbowAt=elbow.getWorldPosition(vector()).sub(arm.getWorldPosition(vector()));
  return {restore(){
    entry.root.updateWorldMatrix(true,true);
    for(const [bone,share] of [[neck,.35],[head,.80]]){
      const now=bone.getWorldQuaternion(rotation());
      const back=gaze.clone().multiply(head.getWorldQuaternion(rotation()).invert());
      const goal=rotation().slerp(back,share).multiply(now);
      bone.quaternion.copy(bone.parent.getWorldQuaternion(rotation()).invert().multiply(goal));
      bone.updateWorldMatrix(false,true);
    }
    if(weight<=0)return;
    const at=hand.getWorldPosition(vector()),facing=hand.getWorldQuaternion(rotation());
    placeWrist(arm,elbow,hand,at.lerp(wrist,weight),elbowAt.clone());
    hand.quaternion.copy(hand.parent.getWorldQuaternion(rotation()).invert().multiply(facing.slerp(turned,weight)));
    hand.updateWorldMatrix(false,true);
  }};
}

function lowerBow(time){
  const contact=.68;
  return {
    inHand:time<contact,
    reach:smoothstep(time,.11,contact)*(1-smoothstep(time,.78,1.18)),
  };
}

function raiseBow(time,preparation,restTime){
  const startingPose=lowerBow(restTime);
  if(startingPose.inHand){
    return {inHand:true,reach:startingPose.reach*(1-smoothstep(time,0,preparation*.31))};
  }
  const contact=Math.min(.66,preparation*.25);
  const approach=startingPose.reach+(1-startingPose.reach)*smoothstep(time,.045,contact);
  return {
    inHand:time>=contact,
    reach:approach*(1-smoothstep(time,contact+.025,preparation*.55)),
  };
}

// The GLB's two equipment bones remain in the skin hierarchy. Transforming
// their pose together keeps one rigid riser and one relaxed string assembly.
export function createSeoloRestBow(entry,floor,daybed){
  const names=['spine_01','upperarm_l','lowerarm_l','hand_l','Bow','Nock','SeoloBow','SeoloBowGrip','SeoloBowUp'];
  const [spine,arm,elbow,hand,bow,nock,limbs,grip,tip]=names.map(name=>entry.rig.getObjectByName(name));
  if(!spine||!arm||!elbow||!hand||!bow||!nock||!limbs||!grip||!tip)return null;
  const seat=seatTop(daybed);
  const rest=restBowPose(entry,bow,nock,limbs,grip,tip,floor,seat);
  if(!rest)return null;
  const foot=seat&&entry.root.getWorldPosition(vector()).sub(seat.center);
  const overSeat=foot&&Math.abs(foot.dot(seat.along))<seat.halfLength&&Math.abs(foot.dot(seat.across))<seat.halfWidth;

  const carry=matrix(),bowInHand=matrix(),handInBow=matrix(),nockInBow=matrix();
  const target=matrix(),held=matrix(),scratch=matrix();
  const turn=rotation(),parentTurn=rotation(),heldTurn=rotation(),desiredTurn=rotation(),wristTurn=rotation();
  const axis=vector(),wrist=vector(),desiredWrist=vector(),kneeAt=vector(),shoulder=vector(),size=vector();
  let owner='hand',hold=1;

  return {
    get owner(){return owner;},
    // How far the hand still carries the bow: 0 once it reaches for the seat.
    get hold(){return hold;},
    knotYaw(knot){
      const at=bow.worldToLocal(knot.getWorldPosition(vector())).applyMatrix4(rest);
      entry.root.worldToLocal(at);
      return THREE.MathUtils.clamp(Math.atan2(at.x,at.z),-1.15,1.15);
    },
    sample(){
      hand.updateWorldMatrix(true,false);
      bow.updateWorldMatrix(true,false);
      nock.updateWorldMatrix(true,false);
      bowInHand.copy(hand.matrixWorld).invert().multiply(bow.matrixWorld);
      handInBow.copy(bowInHand).invert();
      nockInBow.copy(bow.matrixWorld).invert().multiply(nock.matrixWorld);
    },
    place(time,preparation=0,restTime=Infinity){
      const {inHand,reach}=preparation?raiseBow(time,preparation,restTime):lowerBow(time);
      const clearSeat=overSeat&&inHand&&(preparation
        ?Number(lowerBow(restTime).inHand)*(1-smoothstep(time,0,preparation*.35))
        :1);
      owner=inHand?'hand':'world';hold=inHand?1-reach:0;
      const restWeight=!inHand&&overSeat?1-reach:0;
      const knee=restWeight>0&&entry.rig.getObjectByName('calf_l');
      if(reach>0||clearSeat||knee){
        let pole;
        hand.updateWorldMatrix(true,false);
        carry.multiplyMatrices(hand.matrixWorld,bowInHand).decompose(wrist,heldTurn,size);
        rest.decompose(desiredWrist,desiredTurn,size);
        const lift=(seat ? .19 : .08)*Math.sin(Math.PI*reach)+clearSeat*.13*(1-reach);
        wrist.lerp(desiredWrist,reach).addScaledVector(up,lift);
        wristTurn.copy(heldTurn).slerp(desiredTurn,smoothstep(reach,0,.62));
        target.compose(wrist,wristTurn,size).multiply(handInBow).decompose(desiredWrist,desiredTurn,size);

        // Blend the seat and bow targets before the arm solve. Applying two
        // wrist solves in succession sent the elbow across its bend plane.
        if(knee){
          const face=entry.root.getWorldQuaternion(turn);
          const ahead=forward.clone().applyQuaternion(face);
          const outside=east.clone().applyQuaternion(face);
          knee.getWorldPosition(kneeAt).addScaledVector(ahead,-.048).addScaledVector(outside,.033);
          kneeAt.y+=.121;
          const loose=sitsLoose(entry)&&seoloSeatRest(entry,'l',ahead,outside);
          if(loose)kneeAt.copy(loose.wrist);
          desiredWrist.lerp(kneeAt,restWeight);
          desiredTurn.slerp(seoloSeatTurn(entry,hand,'l',ahead,1,loose?.fingers),restWeight);
        }
        const held=sitsLoose(entry)&&freeHand(entry,1-smoothstep(time,preparation?.86:9,preparation?1.39:10));
        if(held){
          // Elbow out and low through the whole reach, never up behind the shoulder.
          const face=entry.root.getWorldQuaternion(turn),ahead=forward.clone().applyQuaternion(face),outside=east.clone().applyQuaternion(face);
          pole=elbow.getWorldPosition(vector()).sub(arm.getWorldPosition(vector())).normalize()
            .lerp(outside.multiplyScalar(.80).addScaledVector(ahead,-.42).addScaledVector(up,-.45),Math.max(reach,restWeight));
        }
        if(seat){
          spine.getWorldPosition(shoulder);
          axis.subVectors(desiredWrist,shoulder).setY(0).normalize().crossVectors(up,axis);
        }else axis.copy(east).applyQuaternion(entry.root.getWorldQuaternion(turn));
        spine.parent.getWorldQuaternion(parentTurn).invert();
        // The seated pickup needs the shoulder over the grip at contact,
        // before the equipment stops resting on the platform.
        const lean=held?(seat?.40:.62):seat?(preparation&&!lowerBow(restTime).inHand?.64:.22):1.53;
        turn.setFromAxisAngle(axis.applyQuaternion(parentTurn),reach*lean);
        spine.quaternion.premultiply(turn);
        held?.restore();

        placeWrist(arm,elbow,hand,desiredWrist,pole);
        hand.quaternion.copy(hand.parent.getWorldQuaternion(parentTurn).invert().multiply(desiredTurn));
      }

      hand.updateWorldMatrix(true,false);
      carry.multiplyMatrices(hand.matrixWorld,bowInHand);
      const attached=inHand?carry:rest;
      toLocal(bow,attached,scratch);
      toLocal(nock,held.multiplyMatrices(attached,nockInBow),scratch);
    },
  };
}
