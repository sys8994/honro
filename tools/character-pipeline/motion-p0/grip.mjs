// A hand closed around a handle. The handle's pose over time is given;
// the hand is free to sit anywhere around the handle's axis, and takes
// the turn that asks least of the wrist, forearm and shoulder, chosen
// over the whole clip so the grip never jumps.
import {THREE} from '../../../topview/characters/world-api.mjs';
import {poseCost} from './solve.mjs';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
const steps=72;
// [slant of the handle across the palm in degrees, cost]
const slants=[[0,0],[18,.05],[36,.2],[54,.6],[72,1.2]];
function frameTo(a0,b0,a1,b1){
  const basis=(a,b)=>{const x=a.clone().normalize(),z=V().crossVectors(x,b).normalize(),y=V().crossVectors(z,x);return new THREE.Matrix4().makeBasis(x,y,z);};
  return Q().setFromRotationMatrix(basis(a1,b1).multiply(basis(a0,b0).transpose()));
}

// The fist's own frame, from the bind pose: where a handle lies in it and
// how each finger closes.
export function fist(rig,side,{depth=.02,along=.66}={}){
  const node=name=>rig.getObjectByName(name);
  rig.updateWorldMatrix(true,true);
  const P=name=>node(name).getWorldPosition(V()),hand=node(`hand_${side}`),inv=hand.getWorldQuaternion(Q()).invert();
  const fingers=P(`middle_01_${side}`).sub(P(`hand_${side}`)),reach=fingers.length();
  const forward=fingers.clone().normalize(),knuckles=P(`pinky_01_${side}`).sub(P(`index_01_${side}`)).normalize();
  const palm=V().crossVectors(forward,knuckles).normalize().multiplyScalar(side==='l'?-1:1);
  const across=V().crossVectors(palm,forward).normalize().multiplyScalar(side==='l'?-1:1);
  // Handle centre: under the base of the fingers, a handle radius off the palm.
  const centre=forward.clone().multiplyScalar(reach*along).addScaledVector(palm,depth);
  const curl=[],turnToward=(bone,from,to,angle)=>{
    // Local axis that swings direction `from` toward `to`.
    const axis=V().crossVectors(from,to).normalize().applyQuaternion(bone.getWorldQuaternion(Q()).invert());
    curl.push({bone,axis,rest:bone.quaternion.clone(),angle});
  };
  for(const finger of ['index','middle','ring','pinky'])for(const n of [1,2,3]){
    const bone=node(`${finger}_0${n}_${side}`);
    if(bone)turnToward(bone,forward,palm,[68,86,58][n-1]);
  }
  // The thumb comes across the palm and lies over the fingers.
  const pinkyward=P(`pinky_01_${side}`).sub(P(`index_01_${side}`)).normalize();
  [1,2,3].forEach(n=>{
    const bone=node(`thumb_0${n}_${side}`),next=node(`thumb_0${n+1}_${side}`);
    if(!bone)return;
    const along=next?P(`thumb_0${n+1}_${side}`).sub(P(`thumb_0${n}_${side}`)).normalize():P(`thumb_0${n}_${side}`).sub(P(`thumb_0${n-1}_${side}`)).normalize();
    turnToward(bone,along,n===1?palm.clone().addScaledVector(pinkyward,.6).normalize():pinkyward.clone().addScaledVector(palm,.5).normalize(),[38,34,40][n-1]);
  });
  return {side,hand,forward:forward.applyQuaternion(inv),across:across.applyQuaternion(inv),palm:palm.applyQuaternion(inv),
    centre:centre.applyQuaternion(inv),curl};
}
export const fistPose=(grip,amount=1)=>grip.curl.map(({bone,axis,rest,angle})=>
  ({bone,q:rest.clone().multiply(Q().setFromAxisAngle(axis,angle*amount*Math.PI/180))}));

// handles: per frame {point, axis} in world: the handle centre and the
// direction the tool leaves the fist on the thumb side. frames: the arm's
// solve frames (base, root). Returns per frame {end, endRot}.
// lead: hand rotation the previous clip ended with.
// meet: {index, rot}: the hand turn another clip holds from that frame on.
// turn: the side of the handle the fingers go down, for a hand that holds it one way in many clips.
export function gripHand(limb,grip,frames,handles,lead=null,meet=null,resting=false,turn=null){
  const hold=(square,axis,point,slant)=>{
    const c=Math.cos(slant*Math.PI/180),s=Math.sin(slant*Math.PI/180);
    const forward=square.clone().multiplyScalar(c).addScaledVector(axis,s),knuckles=axis.clone().multiplyScalar(-c).addScaledVector(square,s);
    const endRot=frameTo(grip.forward,grip.across,forward,knuckles);
    return {end:point.clone().sub(grip.centre.clone().applyQuaternion(endRot)),endRot};
  };
  // The reference direction across the handle is carried from frame to
  // frame by the handle's own swing, so a turn index means the same hand
  // turn in the world throughout (a blade's roll about itself is not followed).
  let carried=null;
  const options=frames.map((frame,f)=>{
    const {point,axis}=handles[f];
    const a1=carried?carried.clone().addScaledVector(axis,-carried.dot(axis)).normalize()
      :Math.abs(axis.y)<.9?V().crossVectors(axis,V(0,1,0)).normalize():V().crossVectors(axis,V(1,0,0)).normalize();
    carried=a1;
    const a2=V().crossVectors(axis,a1),states=[];
    // Where the fingers are asked to lie round the handle, in the tool's own frame.
    const asked=turn&&V(...turn).applyQuaternion(handles[f].rot);
    for(let k=0;k<steps;k++){
      const angle=k*2*Math.PI/steps,square=a1.clone().multiplyScalar(Math.cos(angle)).addScaledVector(a2,Math.sin(angle));
      // Index finger nearest the tool: the knuckle line runs against the
      // axis. The handle may lie square across the palm (a hammer grip) or
      // slant toward the heel of the hand (a sabre grip), which brings the
      // tool nearer the line of the forearm.
      let low=null;
      for(const [slant,price] of slants){
        const {end,endRot}=hold(square,axis,point,slant);
        const cost=poseCost(limb,frame.base,frame.root,end,endRot,frame.mid,resting)+price
          +(asked?(asked.angleTo(square)*180/Math.PI/6)**2:0);
        if(!low||cost<low.cost)low={end,endRot,cost,slant,square};
      }
      states.push(low);
    }
    return states;
  });
  const n=frames.length,best=[],from=[];
  for(let i=0;i<n;i++){
    best.push(new Float64Array(steps));from.push(new Int16Array(steps));
    // The fist turns round the handle at up to ~360°/s on its own.
    const dt=Math.max(1/120,frames[i].dt??1/30),free=360*dt;
    for(let k=0;k<steps;k++){
      if(!i){
        const off=lead?lead.angleTo(options[i][k].endRot)*180/Math.PI:0;
        best[i][k]=options[i][k].cost+(off/2)**2;continue;
      }
      let low=Infinity,arg=0;
      for(let j=0;j<steps;j++){
        const slip=Math.min(Math.abs(k-j),steps-Math.abs(k-j))*360/steps,excess=Math.max(0,slip-free);
        const c=best[i-1][j]+(slip/(600*dt))**2*.35+(excess/3)**2*3;
        if(c<low){low=c;arg=j;}
      }
      const met=meet&&i>=meet.index?(meet.rot.angleTo(options[i][k].endRot)*180/Math.PI/2)**2:0;
      best[i][k]=low+options[i][k].cost+met;from[i][k]=arg;
    }
  }
  let k=0;for(let j=1;j<steps;j++)if(best[n-1][j]<best[n-1][k])k=j;
  const out=new Array(n);
  for(let i=n-1;i>=0;i--){out[i]=options[i][k];k=from[i][k];}
  // Each frame took the slant and the 5° turn step that suited it; the
  // hand shifts between them over a few frames, not from one frame to the next.
  const reach=Math.max(1,Math.round(.06/Math.max(1/120,frames[1]?.dt??1/60)));
  return out.map((state,i)=>{
    let sum=0,count=0;
    const {axis,point}=handles[i],square=V();
    for(let j=Math.max(0,i-reach);j<=Math.min(n-1,i+reach);j++){sum+=out[j].slant;square.add(out[j].square);count++;}
    square.addScaledVector(axis,-square.dot(axis));
    return {...state,...hold(square.lengthSq()>1e-6?square.normalize():state.square,axis,point,sum/count)};
  });
}
