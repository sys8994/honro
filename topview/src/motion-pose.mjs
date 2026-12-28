import {THREE} from '../characters/world-api.mjs';

// Terrain has already placed the feet. Keep the arm solve and its previous
// elbow direction in the same actor frame, independent of facing and scale.
export function inActorFrame(root,compose){
  root.updateWorldMatrix(true,false);
  const world=root.matrixWorld.clone(),auto=root.matrixWorldAutoUpdate;
  root.matrixWorldAutoUpdate=false;
  root.matrixWorld.identity();
  try{
    return compose(world);
  }finally{
    root.matrixWorld.copy(world);
    root.matrixWorldAutoUpdate=auto;
    root.updateWorldMatrix(false,true);
  }
}

const size=10;
const plans=new WeakMap();

function channels(clip){
  let plan=plans.get(clip);
  if(!plan){
    plan=clip.tracks.map(track=>[track.name,track.createInterpolant()]);
    plans.set(clip,plan);
  }
  return plan;
}

function read(nodes,out){
  for(let i=0;i<nodes.length;i++){
    const {position,quaternion,scale}=nodes[i],n=i*size;
    position.toArray(out,n);
    quaternion.toArray(out,n+3);
    scale.toArray(out,n+7);
  }
}

function write(nodes,values){
  for(let i=0;i<nodes.length;i++){
    const node=nodes[i],n=i*size;
    node.position.fromArray(values,n);
    node.quaternion.fromArray(values,n+3);
    node.scale.fromArray(values,n+7);
  }
}

const maxExtrapolation=.05; // seconds of source motion carried into the entry frame
const maxCarriedTurn=.45,maxCarriedShift=.06; // peak follow-through: radians, metres
const carryTime=.07; // the outgoing velocity is spent within this window
const carry=4/27; // peak of t(1-t/T)^2 as a fraction of T

function rotationVector(q,out){
  // q is a unit delta rotation. The shorter arc keeps the vector below pi.
  const w=q.w<0?-1:1,s=Math.hypot(q.x,q.y,q.z);
  if(s<1e-9)return out.set(0,0,0);
  const angle=2*Math.atan2(s,w*q.w);
  return out.set(q.x,q.y,q.z).multiplyScalar(w*angle/s);
}

function fromRotationVector(v,scale,out){
  const angle=v.length()*Math.abs(scale);
  if(angle<1e-9)return out.identity();
  return out.setFromAxisAngle(axis.copy(v).normalize(),scale<0?-angle:angle);
}
const axis=new THREE.Vector3();

// A clip writes directly through the Three track interpolants. There is
// no AnimationMixer result cache that assumes a previous pose is untouched.
//
// A clip change is inertialized: the entry frame continues the outgoing
// motion for its own time step, and the remaining offset decays from the
// outgoing velocity. A plain "hold the old pose, then ease" entry repeats
// the previous frame once and restarts every joint from rest.
// A contact transition blends the whole body like any other, then puts each
// anchor (a hand or a held prop) at the world pose the destination clip
// gives it. The arm reaches there through its elbow, so the projectile or
// blade leaves from the authored socket while the torso, head and legs keep
// moving continuously instead of jumping to the contact pose.
const anchorPosition=new THREE.Vector3(),anchorScale=new THREE.Vector3(),anchorParent=new THREE.Quaternion();
const reachRoot=new THREE.Vector3(),reachJoint=new THREE.Vector3(),reachTip=new THREE.Vector3();
const reachTo=new THREE.Vector3(),reachBend=new THREE.Vector3(),reachSwing=new THREE.Quaternion();
function anchorTargets(rig,anchors){
  rig.updateWorldMatrix(true,true);
  const targets=[];
  for(const node of anchors){
    const position=new THREE.Vector3(),quaternion=new THREE.Quaternion();
    node.matrixWorld.decompose(position,quaternion,anchorScale);
    targets.push({node,position,quaternion});
  }
  return targets;
}
function swingTo(node,from,to){
  reachSwing.setFromUnitVectors(from.normalize(),to.normalize());
  node.parent.getWorldQuaternion(anchorParent);
  const world=node.getWorldQuaternion(new THREE.Quaternion()).premultiply(reachSwing);
  node.quaternion.copy(anchorParent.invert().multiply(world)).normalize();
  node.updateWorldMatrix(false,true);
}
function reachWith(upper,middle,end,target){
  upper.getWorldPosition(reachRoot);middle.getWorldPosition(reachJoint);end.getWorldPosition(reachTip);
  const first=reachRoot.distanceTo(reachJoint),second=reachJoint.distanceTo(reachTip);
  reachTo.copy(target).sub(reachRoot);
  const distance=THREE.MathUtils.clamp(reachTo.length(),Math.abs(first-second)+1e-3,first+second-1e-3);
  reachTo.normalize();
  reachBend.copy(reachJoint).sub(reachRoot).addScaledVector(reachTo,-reachJoint.clone().sub(reachRoot).dot(reachTo));
  if(reachBend.lengthSq()<1e-10)return;
  reachBend.normalize();
  const along=(first*first-second*second+distance*distance)/(2*distance);
  const elbow=reachTo.clone().multiplyScalar(along).addScaledVector(reachBend,Math.sqrt(Math.max(0,first*first-along*along)));
  swingTo(upper,reachJoint.clone().sub(reachRoot),elbow);
  middle.getWorldPosition(reachJoint);end.getWorldPosition(reachTip);
  swingTo(middle,reachTip.clone().sub(reachJoint),reachRoot.clone().addScaledVector(reachTo,distance).sub(reachJoint));
}
function placeAnchors(rig,targets){
  rig.updateWorldMatrix(true,true);
  // Hands first: props they hold follow them.
  const hands=targets.filter(({node})=>/^hand_[lr]$/.test(node.name));
  for(const {node,position,quaternion} of [...hands,...targets.filter(target=>!hands.includes(target))]){
    const middle=node.parent,upper=middle?.parent;
    if(hands.some(hand=>hand.node===node)&&upper)reachWith(upper,middle,node,position);
    else{
      node.parent.matrixWorld.decompose(anchorPosition,anchorParent,anchorScale);
      node.position.copy(position).applyMatrix4(node.parent.matrixWorld.clone().invert());
    }
    node.parent.getWorldQuaternion(anchorParent);
    node.quaternion.copy(anchorParent.invert().multiply(quaternion)).normalize();
    node.updateWorldMatrix(false,true);
  }
}

export class MotionPose {
  constructor(rig,animated){
    this.rig=rig;
    this.bindings=new Map();
    this.nodes=[];
    if(animated)rig.traverse(node=>this.nodes.push(node));
    this.reference=new Float64Array(this.nodes.length*size);
    this.base=this.reference.slice();
    this.source=this.reference.slice();
    this.previous=this.reference.slice();
    this.entry=this.reference.slice();
    // Per node: linear then angular velocity of the decaying offset.
    this.velocity=new Float64Array(this.nodes.length*6);
    this.previousStep=0;
    this.position=new THREE.Vector3();
    this.rotation=new THREE.Quaternion();
    this.deltaRotation=new THREE.Quaternion();
    this.turn=new THREE.Vector3();
    read(this.nodes,this.reference);
    this.base.set(this.reference);
  }

  applyClip(clip,time){
    if(!this.nodes.length)return;
    write(this.nodes,this.reference);
    for(const [name,interpolation] of channels(clip)){
      let binding=this.bindings.get(name);
      if(!binding){
        binding=new THREE.PropertyBinding(this.rig,name);
        binding.bind();
        this.bindings.set(name,binding);
      }
      binding.setValue(interpolation.evaluate(time),0);
    }
  }

  seek(clip,time){
    this.applyClip(clip,time);
    read(this.nodes,this.base);
    this.previousStep=0;
  }

  // Velocity of the last two submitted poses, in the same premultiplied
  // frame as the transition offset.
  outgoingVelocity(step){
    const {base,previous,velocity}=this,valid=this.previousStep>1e-4&&this.previousStep<.12;
    if(!valid){velocity.fill(0);return;}
    const rate=1/this.previousStep,carried=Math.min(step,maxExtrapolation);
    for(let i=0;i<this.nodes.length;i++){
      const n=i*size,v=i*6;
      for(let k=0;k<3;k++)velocity[v+k]=(base[n+k]-previous[n+k])*rate;
      this.rotation.fromArray(base,n+3).multiply(this.deltaRotation.fromArray(previous,n+3).invert());
      rotationVector(this.rotation.normalize(),this.turn).multiplyScalar(rate).toArray(velocity,v+3);
      // Continue the outgoing motion through this frame's own interval.
      for(let k=0;k<3;k++)base[n+k]+=velocity[v+k]*carried;
      fromRotationVector(this.turn,carried,this.rotation)
        .multiply(this.deltaRotation.fromArray(base,n+3)).normalize().toArray(base,n+3);
    }
  }

  composeBase(clip,phase,clock,{transition,exact,reset=false,loop=false,blend,gait,restart=false}){
    if(!this.nodes.length)return;
    if(reset){this.transition=null;this.previousStep=0;}
    const previous=this.phase;
    const moved=phase-previous;
    const advance=clock-this.clock;
    const phaseJump=this.clip===clip&&advance>=0&&Math.abs(loop?moved-Math.round(moved):moved)>.24&&advance<.12;
    const startsTransition=!!this.clip&&(this.clip!==clip||phaseJump||restart);
    if(startsTransition){
      this.transition=null;
      if(!reset&&transition>0){
        this.outgoingVelocity(Math.max(0,advance));
        this.source.set(this.base);
        this.transition={start:clock,duration:transition,settled:false};
      }
    }
    // Blend authored local channels before inertialization. This buffer is
    // allocated only for rigs that actually receive a partial load.
    if(blend){
      const other=blend.clip;
      this.applyClip(other,THREE.MathUtils.clamp(blend.phase??phase,0,.999999)*other.duration);
      read(this.nodes,this.alternate??=this.reference.slice());
    }
    if(gait){
      this.applyClip(gait.clip,gait.phase*gait.clip.duration);
      read(this.nodes,this.gaitPose??=this.reference.slice());
    }
    this.applyClip(clip,THREE.MathUtils.clamp(phase,0,.999999)*clip.duration);
    // `only`: the part of the body the other clip has, over legs that walk on.
    if(blend)for(let i=0;i<this.nodes.length;i++){
      if(blend.only&&!blend.only.has(this.nodes[i]))continue;
      const {position,quaternion,scale}=this.nodes[i],n=i*size;
      position.lerp(this.position.fromArray(this.alternate,n),blend.amount);
      quaternion.slerp(this.rotation.fromArray(this.alternate,n+3),blend.amount);
      scale.lerp(this.position.fromArray(this.alternate,n+7),blend.amount);
    }
    // Charging can already have two clips (partial draw). Preserve both
    // above the hips while sampling the planted foot at the HPX stride.
    if(gait)for(const i of gait.indices){
      const {position,quaternion}=this.nodes[i],n=i*size;
      position.lerp(this.position.fromArray(this.gaitPose,n),gait.amount);
      quaternion.slerp(this.rotation.fromArray(this.gaitPose,n+3),gait.amount);
    }
    if(this.transition){
      const {velocity}=this;
      if(startsTransition){
        // Keep the offset to the destination at entry. Slerping from a
        // fixed source to a moving target can flip its arc at 180°.
        read(this.nodes,this.entry);
        for(let i=0;i<this.nodes.length;i++){
          const {position,quaternion}=this.nodes[i],n=i*size;
          this.position.fromArray(this.source,n).sub(position).toArray(this.source,n);
          this.rotation.fromArray(this.source,n+3)
            .multiply(this.deltaRotation.copy(quaternion).normalize().invert()).normalize().toArray(this.source,n+3);
        }
      }
      if(exact)this.transition.exact=exact;
      // World poses the anchors must show on this frame: the destination's.
      const anchors=this.transition?.exact&&anchorTargets(this.rig,this.transition.exact);
      const elapsed=clock-this.transition.start,duration=this.transition.duration;
      if(elapsed>=duration||elapsed<0)this.transition=null;
      else{
        if(!this.transition.settled&&elapsed>1e-4){
          // The destination's own velocity is known once it has advanced.
          // The offset starts with the difference, bounded to a short
          // follow-through so a fast strike cannot fling a limb.
          this.transition.settled=true;
          const rate=1/elapsed,window=Math.min(duration,carryTime);
          const turnLimit=maxCarriedTurn/(carry*window),shiftLimit=maxCarriedShift/(carry*window);
          for(let i=0;i<this.nodes.length;i++){
            const {position,quaternion}=this.nodes[i],n=i*size,v=i*6;
            this.position.fromArray(velocity,v).sub(this.turn.copy(position).sub(axis.fromArray(this.entry,n)).multiplyScalar(rate))
              .clampLength(0,shiftLimit).toArray(velocity,v);
            this.rotation.copy(quaternion).normalize().multiply(this.deltaRotation.fromArray(this.entry,n+3).invert());
            rotationVector(this.rotation.normalize(),this.turn).multiplyScalar(rate);
            this.position.fromArray(velocity,v+3).sub(this.turn).clampLength(0,turnLimit).toArray(velocity,v+3);
          }
        }
        const past=1-THREE.MathUtils.smoothstep(elapsed,0,duration);
        const remaining=Math.max(0,1-elapsed/Math.min(duration,carryTime)),drift=this.transition.settled?elapsed*remaining*remaining:0;
        for(let i=0;i<this.nodes.length;i++){
          const node=this.nodes[i],n=i*size,v=i*6;
          node.position.addScaledVector(this.position.fromArray(this.source,n),past);
          this.rotation.identity().slerp(this.deltaRotation.fromArray(this.source,n+3),past);
          if(drift){
            node.position.addScaledVector(this.position.fromArray(velocity,v),drift);
            this.rotation.premultiply(fromRotationVector(this.turn.fromArray(velocity,v+3),drift,this.deltaRotation));
          }
          node.quaternion.premultiply(this.rotation).normalize();
        }
        if(anchors)placeAnchors(this.rig,anchors);
      }
    }
    this.previous.set(this.base);
    this.previousStep=reset||!this.clip?0:advance;
    read(this.nodes,this.base);
    this.clip=clip;
    this.phase=phase;
    this.clock=clock;
  }

  restore(){write(this.nodes,this.base);}
  invalidate(){this.clip=null;this.transition=null;this.previousStep=0;}
}
