import {THREE} from '../characters/world-api.mjs';

// Corrections to shipped hero clips, applied once to the decoded tracks when
// a model loads. Each entry names a measured authoring defect. The joints a
// repair leaves alone keep their exact keys, so sockets, contacts and every
// other clip are untouched. Fold an entry into the character's Blender
// action at its next GLB bake, then delete it here.
//
// gaitPelvis: a walk cycle is two mirrored steps. Where one step's hip
//   height sits below its mirror by more than `tolerance`, that key takes
//   the mirrored height and both legs are solved back to their authored
//   ankles. (Hwigyeom and Sodan dipped 6–7 cm for three keys and returned
//   in one; Damheo 2 cm.)
// reach: the shoulder cannot carry a raised arm far behind the back. Where
//   a clip points the whole arm behind the chest by more than the shoulder
//   allows, the arm turns as one piece about the shoulder, forward and
//   upward, until it is back in range. Elbow bend, wrist, hand and the held prop keep their
//   authored relation, and keys inside the range (the release) are untouched. (Damheo's gourd throw wound up with a straight arm
//   horizontal behind his back, 85° past the chest plane.)
const repairs={
  damheo:{gaitPelvis:['Walk'],reach:{GourdThrow:{sides:['r'],carry:['Gourd']}}},
  hwigyeom:{gaitPelvis:['Walk']},
  sodan:{gaitPelvis:['Walk']}
};
const pelvisTolerance=.012;
// Degrees behind the chest plane: free below `reachFree`, never past `reachLimit`.
const reachFree=32,reachLimit=46,reachLift=.5;
// A prop this close to the hand is in it, and moves with it.
const heldWithin=.3;

const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),d=new THREE.Vector3();
const q=new THREE.Quaternion(),r=new THREE.Quaternion(),parentWorld=new THREE.Quaternion();
const worldPosition=node=>node.getWorldPosition(new THREE.Vector3());
const worldRotation=node=>node.getWorldQuaternion(new THREE.Quaternion());

function track(clip,name,property){
  return clip.tracks.find(candidate=>candidate.name===`${name}.${property}`);
}

function keyOf(candidate,time){
  if(!candidate)return -1;
  for(let i=0;i<candidate.times.length;i++)if(Math.abs(candidate.times[i]-time)<1e-4)return i;
  return -1;
}

// Sample every track of a clip onto the source rig at one key time.
function poseAt(rig,clip,time,bindings){
  for(const item of clip.tracks){
    let binding=bindings.get(item.name);
    if(!binding){
      binding=new THREE.PropertyBinding(rig,item.name);
      binding.bind();
      bindings.set(item.name,binding);
    }
    const interpolant=item.createInterpolant();
    binding.setValue(interpolant.evaluate(time),0);
  }
  rig.updateWorldMatrix(true,true);
}

function setWorldRotation(node,world){
  node.parent.getWorldQuaternion(parentWorld);
  node.quaternion.copy(parentWorld.invert().multiply(world)).normalize();
  node.updateWorldMatrix(false,true);
}

function swing(node,from,to){
  q.setFromUnitVectors(from.normalize(),to.normalize());
  setWorldRotation(node,q.multiply(worldRotation(node)));
}

// Two-bone reach that keeps the authored bend plane.
function reach(upper,middle,end,target){
  const root=worldPosition(upper),joint=worldPosition(middle),tip=worldPosition(end);
  const first=root.distanceTo(joint),second=joint.distanceTo(tip);
  a.copy(target).sub(root);
  const distance=THREE.MathUtils.clamp(a.length(),Math.abs(first-second)+.001,first+second-.001);
  a.normalize();
  b.copy(joint).sub(root);
  b.addScaledVector(a,-b.dot(a));
  if(b.lengthSq()<1e-8)return;
  b.normalize();
  const along=(first*first-second*second+distance*distance)/(2*distance);
  const bend=Math.sqrt(Math.max(0,first*first-along*along));
  c.copy(a).multiplyScalar(along).addScaledVector(b,bend);
  swing(upper,d.copy(joint).sub(root),c);
  const moved=worldPosition(middle);
  c.copy(root).addScaledVector(a,distance).sub(moved);
  swing(middle,d.copy(worldPosition(end)).sub(moved),c);
}

function writeRotation(clip,node,time){
  const item=track(clip,node.name,'quaternion'),index=keyOf(item,time);
  if(index<0)return false;
  // Stay on the neighbouring key's side of the double cover.
  const near=index?index-1:index+1,values=item.values;
  const dot=values[near*4]*node.quaternion.x+values[near*4+1]*node.quaternion.y+
    values[near*4+2]*node.quaternion.z+values[near*4+3]*node.quaternion.w;
  const sign=dot<0?-1:1;
  values[index*4]=sign*node.quaternion.x;values[index*4+1]=sign*node.quaternion.y;
  values[index*4+2]=sign*node.quaternion.z;values[index*4+3]=sign*node.quaternion.w;
  return true;
}

function repairGaitPelvis(rig,clip,bindings){
  const pelvis=rig.getObjectByName('pelvis'),height=track(clip,'pelvis','position');
  const legs=['l','r'].map(side=>['thigh','calf','foot'].map(name=>rig.getObjectByName(`${name}_${side}`)));
  if(!pelvis||!height||legs.flat().some(node=>!node))return 0;
  const count=height.times.length-1,half=count/2;
  if(!Number.isInteger(half))return 0;
  const authored=Array.from({length:count+1},(_,i)=>height.values[i*3+2]);
  let repaired=0;
  for(let i=0;i<=count;i++){
    const mirror=authored[(i%count+half)%count];
    if(mirror-authored[i]<=pelvisTolerance)continue;
    const time=height.times[i];
    const usable=legs.flat().every(node=>keyOf(track(clip,node.name,'quaternion'),time)>=0);
    if(!usable)continue;
    poseAt(rig,clip,time,bindings);
    const ankles=legs.map(([,,foot])=>({at:worldPosition(foot),rotation:worldRotation(foot)}));
    // Rise as far as the supporting leg stays on its authored ankle.
    const support=ankles[0].at.y<ankles[1].at.y?0:1,[hip,shin,ankle]=legs[support];
    const length=worldPosition(hip).distanceTo(worldPosition(shin))+worldPosition(shin).distanceTo(worldPosition(ankle));
    let rise=1;
    for(let low=0,high=1,n=0;n<12;n++){
      rise=n?(low+high)/2:1;
      pelvis.position.z=authored[i]+(mirror-authored[i])*rise;
      pelvis.updateWorldMatrix(false,true);
      if(worldPosition(hip).distanceTo(ankles[support].at)<=length*.995){if(!n)break;low=rise;}else high=rise;
      rise=low;
    }
    pelvis.position.z=authored[i]+(mirror-authored[i])*rise;
    pelvis.updateWorldMatrix(false,true);
    if(rise<=0)continue;
    height.values[i*3+2]=pelvis.position.z;
    for(const [n,[thigh,calf,foot]] of legs.entries()){
      reach(thigh,calf,foot,ankles[n].at);
      setWorldRotation(foot,ankles[n].rotation);
      for(const node of [thigh,calf,foot])writeRotation(clip,node,time);
    }
    repaired++;
  }
  return repaired;
}

function repairReach(rig,clip,side,carried,frame,bindings){
  const upper=rig.getObjectByName(`upperarm_${side}`),lower=rig.getObjectByName(`lowerarm_${side}`),hand=rig.getObjectByName(`hand_${side}`);
  const props=carried.map(name=>rig.getObjectByName(name)).filter(Boolean);
  const before=new THREE.Matrix4(),delta=new THREE.Matrix4(),placed=new THREE.Matrix4();
  const chest=rig.getObjectByName('spine_03'),item=upper&&track(clip,upper.name,'quaternion');
  if(!upper||!lower||!hand||!chest||!item)return 0;
  const forward=new THREE.Vector3(),up=new THREE.Vector3(),arm=new THREE.Vector3(),axis=new THREE.Vector3();
  let changed=0;
  for(const time of item.times){
    poseAt(rig,clip,time,bindings);
    q.copy(worldRotation(chest)).multiply(frame.chest);
    forward.copy(frame.forward).applyQuaternion(q);up.copy(frame.up).applyQuaternion(q);
    arm.copy(worldPosition(lower)).sub(worldPosition(upper)).normalize();
    const behind=THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(-arm.dot(forward),-1,1)));
    if(behind<=reachFree)continue;
    const span=reachLimit-reachFree;
    const allowed=reachFree+span*(1-Math.exp(-(behind-reachFree)/span));
    // Bring the arm forward to the allowed angle. The further it was out
    // of range, the more of the correction goes upward: a wind-up rises
    // over the shoulder instead of sweeping out sideways.
    const eased=1-Math.exp(-(behind-reachFree)/span),angle=THREE.MathUtils.degToRad(allowed);
    axis.copy(arm).addScaledVector(forward,-arm.dot(forward)).addScaledVector(up,reachLift*eased);
    if(axis.lengthSq()<1e-6)continue;
    axis.normalize().multiplyScalar(Math.cos(angle)).addScaledVector(forward,-Math.sin(angle));
    r.setFromUnitVectors(arm,axis.normalize());
    before.copy(hand.matrixWorld);
    const held=props.filter(prop=>worldPosition(prop).distanceTo(worldPosition(hand))<heldWithin).map(prop=>[prop,prop.matrixWorld.clone()]);
    setWorldRotation(upper,r.multiply(worldRotation(upper)));
    if(!writeRotation(clip,upper,time))continue;
    delta.copy(hand.matrixWorld).multiply(before.invert());
    for(const [prop,world] of held){
      placed.copy(prop.parent.matrixWorld).invert().multiply(delta).multiply(world);
      placed.decompose(prop.position,prop.quaternion,d);
      const position=track(clip,prop.name,'position'),index=keyOf(position,time);
      if(index>=0)prop.position.toArray(position.values,index*3);
      writeRotation(clip,prop,time);
    }
    changed++;
  }
  return changed;
}

// Returns a receipt of what changed. Calling it again on the same model is a no-op.
export function repairActorClips(kind,model){
  const plan=repairs[kind];
  if(!plan||model.clipRepairs)return model.clipRepairs??null;
  const rig=model.scene,nodes=[];
  rig.traverse(node=>nodes.push([node,node.position.clone(),node.quaternion.clone(),node.scale.clone()]));
  const clips=new Map(model.animations.map(clip=>[clip.name,clip])),bindings=new Map();
  const receipt={pelvis:{},reach:{}};
  rig.updateWorldMatrix(true,true);
  const toe=rig.getObjectByName('ball_l'),heel=rig.getObjectByName('foot_l'),chest=rig.getObjectByName('spine_03');
  const frame=toe&&heel&&chest&&{
    forward:worldPosition(toe).sub(worldPosition(heel)).setY(0).normalize(),
    up:new THREE.Vector3(0,1,0),chest:worldRotation(chest).invert()
  };
  try{
    for(const name of plan.gaitPelvis??[]){
      const clip=clips.get(name);
      if(clip)receipt.pelvis[name]=repairGaitPelvis(rig,clip,bindings);
    }
    if(frame)for(const [name,{sides,carry=[]}] of Object.entries(plan.reach??{})){
      const clip=clips.get(name);
      if(clip)for(const side of sides)receipt.reach[`${name}/${side}`]=repairReach(rig,clip,side,carry,frame,bindings);
    }
  }finally{
    for(const [node,position,quaternion,scale] of nodes){
      node.position.copy(position);node.quaternion.copy(quaternion);node.scale.copy(scale);
    }
    rig.updateWorldMatrix(true,true);
  }
  return model.clipRepairs=receipt;
}
