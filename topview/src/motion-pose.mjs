import {THREE} from '../characters/world-api.mjs';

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

// A clip writes directly through the Three track interpolants. There is
// no AnimationMixer result cache that assumes a previous pose is untouched.
export class MotionPose {
  constructor(rig,animated){
    this.rig=rig;
    this.bindings=new Map();
    this.nodes=[];
    if(animated)rig.traverse(node=>this.nodes.push(node));
    this.reference=new Float64Array(this.nodes.length*size);
    this.base=this.reference.slice();
    this.source=this.reference.slice();
    this.position=new THREE.Vector3();
    this.rotation=new THREE.Quaternion();
    this.deltaRotation=new THREE.Quaternion();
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
  }

  composeBase(clip,phase,clock,{transition,exact,reset=false,loop=false}){
    if(!this.nodes.length)return;
    if(reset)this.transition=null;
    const previous=this.phase;
    const moved=phase-previous;
    const advance=clock-this.clock;
    const phaseJump=this.clip===clip&&advance>=0&&Math.abs(loop?moved-Math.round(moved):moved)>.24&&advance<.12;
    const startsTransition=!!this.clip&&(this.clip!==clip||phaseJump);
    if(startsTransition){
      this.transition=null;
      if(!reset&&transition>0){
        this.source.set(this.base);
        this.transition={start:clock,duration:transition};
      }
    }
    this.applyClip(clip,THREE.MathUtils.clamp(phase,0,.999999)*clip.duration);
    if(this.transition){
      if(startsTransition){
        // Keep the offset to the destination at entry. Slerping from a
        // fixed source to a moving target can flip its arc at 180°.
        for(let i=0;i<this.nodes.length;i++){
          const {position,quaternion}=this.nodes[i],n=i*size;
          this.position.fromArray(this.source,n).sub(position).toArray(this.source,n);
          this.rotation.fromArray(this.source,n+3)
            .multiply(this.deltaRotation.copy(quaternion).normalize().invert()).normalize().toArray(this.source,n+3);
        }
      }
      if(exact)this.transition.exact=exact;
      const elapsed=clock-this.transition.start;
      if(elapsed>=this.transition.duration||elapsed<0)this.transition=null;
      else{
        const past=1-THREE.MathUtils.smoothstep(elapsed,0,this.transition.duration);
        for(let i=0;i<this.nodes.length;i++){
          const node=this.nodes[i],n=i*size;
          if(this.transition.exact?.has(node))continue;
          node.position.addScaledVector(this.position.fromArray(this.source,n),past);
          this.rotation.identity().slerp(this.deltaRotation.fromArray(this.source,n+3),past);
          node.quaternion.premultiply(this.rotation).normalize();
        }
      }
    }
    read(this.nodes,this.base);
    this.clip=clip;
    this.phase=phase;
    this.clock=clock;
  }

  restore(){write(this.nodes,this.base);}
  invalidate(){this.clip=null;this.transition=null;}
}
