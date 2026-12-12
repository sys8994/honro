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
// windup: Damheo's gourd throw. In play the charge runs GourdDraw and the
//   release enters GourdThrow at its cast phase, so the player sees the
//   end of GourdDraw followed by the second half of GourdThrow. GourdDraw
//   lifted the elbow above the hand, folded the gourd behind the shoulder
//   with the elbow in front, and the throw then began with the elbow
//   behind and the hand overhead: the arm turned over between the two.
//   GourdDraw now rises from its authored hip pose at key `from` straight
//   into the pose the throw starts from, so charge, hold and throw are one
//   movement. GourdThrow's own unused first half had the same fold and a
//   straight arm 70° behind the chest plane; it takes the same direct
//   rise between its authored hip and cocked keys. The release socket and
//   everything after it keep their keys. The gourd stays fixed in the hand.
const repairs={
  damheo:{gaitPelvis:['Walk'],windup:{
    GourdThrow:{side:'r',from:4,to:12,carry:['Gourd']},
    GourdDraw:{side:'r',from:6,to:12,carry:['Gourd'],into:{clip:'GourdThrow',cast:'GourdThrow'}}
  }},
  hwigyeom:{gaitPelvis:['Walk']},
  sodan:{gaitPelvis:['Walk']}
};
const pelvisTolerance=.012;

const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),d=new THREE.Vector3();
const q=new THREE.Quaternion(),r=new THREE.Quaternion(),parentWorld=new THREE.Quaternion();
const parentMatrix=new THREE.Matrix4();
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

function repairWindup(rig,clip,{side,from,to,carry=[]},target,bindings){
  const chain=['clavicle','upperarm','lowerarm','hand'].map(name=>rig.getObjectByName(`${name}_${side}`)).filter(Boolean);
  const hand=chain.at(-1),props=carry.map(name=>rig.getObjectByName(name)).filter(Boolean);
  const times=track(clip,hand?.name,'quaternion')?.times;
  if(chain.length<3||!times||to>=times.length||to-from<2)return 0;
  const capture=()=>({joints:chain.map(node=>node.quaternion.clone()),grips:props.map(prop=>{
    const position=new THREE.Vector3(),rotation=new THREE.Quaternion();
    parentMatrix.copy(hand.matrixWorld).invert().multiply(prop.matrixWorld).decompose(position,rotation,d);
    return {position,rotation};
  })});
  poseAt(rig,clip,times[from],bindings);
  const start=capture();
  // Without a target the clip's own key `to` is the end pose and is kept.
  poseAt(rig,target?.clip??clip,target?.time??times[to],bindings);
  const end=capture(),last=target?to:to-1;
  const local=new THREE.Matrix4(),one=new THREE.Vector3(1,1,1);
  for(let index=from+1;index<=last;index++){
    const time=times[index],linear=(time-times[from])/(times[to]-times[from]);
    // Leave the hip at the authored speed and settle into the cocked pose.
    const along=1-(1-linear)**2;
    poseAt(rig,clip,time,bindings);
    for(const [n,node] of chain.entries()){
      node.quaternion.slerpQuaternions(start.joints[n],end.joints[n],along);
      if(!writeRotation(clip,node,time))return 0;
    }
    rig.updateWorldMatrix(true,true);
    for(const [n,prop] of props.entries()){
      a.lerpVectors(start.grips[n].position,end.grips[n].position,along);
      q.slerpQuaternions(start.grips[n].rotation,end.grips[n].rotation,along);
      local.compose(a,q,one).premultiply(hand.matrixWorld).premultiply(parentMatrix.copy(prop.parent.matrixWorld).invert());
      local.decompose(prop.position,prop.quaternion,d);
      const position=track(clip,prop.name,'position'),key=keyOf(position,time);
      if(key>=0)prop.position.toArray(position.values,key*3);
      writeRotation(clip,prop,time);
    }
  }
  return last-from;
}

// Returns a receipt of what changed. Calling it again on the same model is a no-op.
export function repairActorClips(kind,model,casts){
  const plan=repairs[kind];
  if(!plan||model.clipRepairs)return model.clipRepairs??null;
  const rig=model.scene,nodes=[];
  rig.traverse(node=>nodes.push([node,node.position.clone(),node.quaternion.clone(),node.scale.clone()]));
  const clips=new Map(model.animations.map(clip=>[clip.name,clip])),bindings=new Map();
  const receipt={pelvis:{},windup:{}};
  try{
    for(const name of plan.gaitPelvis??[]){
      const clip=clips.get(name);
      if(clip)receipt.pelvis[name]=repairGaitPelvis(rig,clip,bindings);
    }
    for(const [name,windup] of Object.entries(plan.windup??{})){
      const clip=clips.get(name);
      const into=windup.into&&clips.get(windup.into.clip),cast=casts?.[windup.into?.cast];
      if(windup.into&&!(into&&cast))continue;
      const target=into&&{clip:into,time:into.duration*cast.phase};
      if(clip)receipt.windup[name]=repairWindup(rig,clip,windup,target,bindings);
    }
  }finally{
    for(const [node,position,quaternion,scale] of nodes){
      node.position.copy(position);node.quaternion.copy(quaternion);node.scale.copy(scale);
    }
    rig.updateWorldMatrix(true,true);
  }
  return model.clipRepairs=receipt;
}
