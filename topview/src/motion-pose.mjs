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
const upright=new THREE.Vector3(0,1,0);
const turnAbout=angle=>new THREE.Quaternion().setFromAxisAngle(upright,angle);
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
export function reachWith(upper,middle,end,target){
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

  composeBase(clip,phase,clock,{transition,exact,reset=false,loop=false,blend,restart=false,lag=0}){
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
    this.applyClip(clip,THREE.MathUtils.clamp(phase,0,.999999)*clip.duration);
    // `only`: the part of the body the other clip has, over legs that walk on.
    if(blend)for(let i=0;i<this.nodes.length;i++){
      if(blend.only&&!blend.only.has(this.nodes[i]))continue;
      const {position,quaternion,scale}=this.nodes[i],n=i*size;
      position.lerp(this.position.fromArray(this.alternate,n),blend.amount);
      quaternion.slerp(this.rotation.fromArray(this.alternate,n+3),blend.amount);
      scale.lerp(this.position.fromArray(this.alternate,n+7),blend.amount);
    }
    // Aiming on the move, or on the way in or out of it: what hangs at the root
    // of the rig goes with the hand it is in.
    const carried=!!blend?.steady;
    if(startsTransition)this.carrying=(carried||!!this.carriedLast)&&!!this.transition;
    else if(!this.transition)this.carrying=false;
    this.carriedLast=carried;
    const grips=(carried||this.carrying)&&this.gripsOf(carried);
    if(grips&&startsTransition&&this.transition)this.leftGrips=this.gripsFrom(this.source,grips);
    if(carried)this.steadyUpper(blend);
    let left=0;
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
      // The clip may skip ahead to rejoin physics; the blend into it may not.
      this.transition.start+=lag;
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
        const past=left=1-THREE.MathUtils.smoothstep(elapsed,0,duration);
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
    if(grips)this.carryGrips(grips,left);
    this.previous.set(this.base);
    this.previousStep=reset||!this.clip?0:advance;
    read(this.nodes,this.base);
    this.clip=clip;
    this.phase=phase;
    this.clock=clock;
  }

  // Staff, bell, gourd and bow are keyed at the root of the rig, beside the body. With
  // the legs of one clip under the arms of another they kept to the legs' clip:
  // his staff stood behind him while the hand that held it went to his chin.
  // Here each is read against the hand (or the hips, if it hangs at the belt).
  props(){
    return this.held??=(()=>{
      const at=name=>this.nodes.findIndex(node=>node.name===name),chain=i=>{const out=[];for(let n=this.nodes[i];n&&n!==this.propRoot;n=n.parent)out.unshift(this.nodes.includes(n)?this.nodes.indexOf(n):n);return out;};
      const hips=at('pelvis');this.propRoot=this.nodes[hips]?.parent;
      if(!this.propRoot)return {items:[],chains:{}};
      const items=this.nodes.flatMap((node,i)=>node.parent===this.propRoot&&/^(Held|Gourd|Totem|Paper|Stake|Bow|Nock|Arrow)$/.test(node.name)?[{i,grip:node.children.find(c=>/Grip$|GourdMouth/.test(c.name))?.position.clone()??new THREE.Vector3()}]:[]);
      return {items,chains:{hips:chain(hips),l:chain(at('hand_l')),r:chain(at('hand_r'))}};
    })();
  }
  // A joint in the root's frame, from a buffer of poses or as the rig stands.
  placeOf(chain,pose){
    const out=new THREE.Matrix4(),one=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();
    for(const link of chain){
      if(pose&&typeof link==='number'){const n=link*size;one.compose(p.fromArray(pose,n),q.fromArray(pose,n+3),s.fromArray(pose,n+7));}
      else{const node=typeof link==='number'?this.nodes[link]:link;one.compose(node.position,node.quaternion,node.scale);}
      out.multiply(one);
    }
    return out;
  }
  gripsOf(carried){
    const {items,chains}=this.props(),pose=carried?this.alternate:null;
    if(!items.length)return null;
    const holders=Object.fromEntries(Object.entries(chains).map(([k,c])=>[k,this.placeOf(c,pose)]));
    return items.map(({i,grip})=>{
      const prop=this.placeOf([i],pose),at=grip.clone().applyMatrix4(prop),far=k=>at.distanceTo(new THREE.Vector3().setFromMatrixPosition(holders[k]));
      const hand=far('l')<far('r')?'l':'r',weight=1-THREE.MathUtils.smoothstep(far(hand),.13,.26);
      return {i,hand,weight,inHand:holders[hand].clone().invert().multiply(prop),atHips:holders.hips.clone().invert().multiply(prop)};
    });
  }
  // The same grips as they were in the pose being left.
  gripsFrom(pose,grips){
    const {chains}=this.props(),hips=this.placeOf(chains.hips,pose).invert();
    return grips.map(({i,hand})=>{const prop=this.placeOf([i],pose);return {inHand:this.placeOf(chains[hand],pose).invert().multiply(prop),atHips:hips.clone().multiply(prop)};});
  }
  carryGrips(grips,past){
    const {chains}=this.props(),hips=this.placeOf(chains.hips);
    const p=[new THREE.Vector3(),new THREE.Vector3()],q=[new THREE.Quaternion(),new THREE.Quaternion()],s=new THREE.Vector3();
    const between=(a,b,t)=>{a.decompose(p[0],q[0],s);b.decompose(p[1],q[1],s);return new THREE.Matrix4().compose(p[0].lerp(p[1],t),q[0].slerp(q[1],t),s);};
    for(const [k,{i,hand,weight,inHand,atHips}] of grips.entries()){
      const from=past>0&&this.leftGrips?.[k];
      const held=this.placeOf(chains[hand]).multiply(from?between(inHand,from.inHand,past):inHand),hung=hips.clone().multiply(from?between(atHips,from.atHips,past):atHips);
      const node=this.nodes[i];
      between(hung,held,weight).decompose(node.position,node.quaternion,s);
    }
  }

  // The aim belongs to the ground, not to the walking hips. The other clip's
  // back is a child of its own hips: laid over the walk's it took their swing,
  // and all of the difference between the two stances (an archer's hips stand
  // 40 degrees open; walking, her face went 45 degrees off the target). The
  // legs go where the feet go, the hips open part of the way to the stance,
  // and the three joints of the back share what is left.
  steadyUpper({amount,steady:{twist=0,open=.4}}){
    const chain=this.steadyChain??=(()=>{
      const at=name=>this.nodes.findIndex(node=>node.name===name),pelvis=at('pelvis'),above=[];
      for(let n=this.nodes[pelvis]?.parent;n&&this.nodes.includes(n);n=n.parent)above.unshift(this.nodes.indexOf(n));
      return {above,pelvis,spine:['spine_01','spine_02','spine_03'].map(at),thighs:['thigh_l','thigh_r'].map(at)};
    })();
    if(chain.pelvis<0||chain.spine.includes(-1))return;
    const from=(i,q)=>q.fromArray(this.alternate,i*size+3),of=i=>this.nodes[i].quaternion;
    const over=new THREE.Quaternion(),stance=new THREE.Quaternion(),q=new THREE.Quaternion();
    for(const i of chain.above){over.multiply(of(i));stance.multiply(from(i,q));}
    const hips=over.clone().multiply(of(chain.pelvis)),stood=stance.multiply(from(chain.pelvis,q));
    const legs=chain.thighs.map(i=>turnAbout(twist).multiply(hips).multiply(of(i)));
    // How far the stance's hips stand round from the walking ones.
    const between=q.copy(stood).multiply(hips.clone().invert()),round=2*Math.atan2(between.y,between.w)-twist;
    const opened=THREE.MathUtils.clamp(Math.atan2(Math.sin(round),Math.cos(round))*open,-.6,.6);
    hips.premultiply(turnAbout(twist+opened*amount));
    of(chain.pelvis).copy(over.invert().multiply(hips));
    chain.thighs.forEach((i,k)=>of(i).copy(hips.clone().invert().multiply(legs[k])));
    // What the back must turn for the ribs to stand as they do in the aim.
    const first=hips.clone().multiply(of(chain.spine[0])),aimed=stood.multiply(from(chain.spine[0],new THREE.Quaternion()));
    const due=aimed.multiply(first.clone().invert());
    if(due.w<0)due.set(-due.x,-due.y,-due.z,-due.w);
    const parent=hips,own=new THREE.Quaternion();
    let placed=first;
    chain.spine.forEach((i,k)=>{
      const local=of(i).clone();
      if(k)placed=placed.clone().multiply(local);
      own.identity().slerp(due,(k+1)/3*amount).multiply(placed);
      of(i).copy(parent.clone().invert().multiply(own));
      parent.copy(own);
    });
  }

  restore(){write(this.nodes,this.base);}
  invalidate(){this.clip=null;this.transition=null;this.previousStep=0;}
}
