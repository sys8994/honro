import {THREE} from '../characters/world-api.mjs';
import {spiritFlame} from './sodan-tool-vfx.mjs';
import {stakeColors,stakeStrokes} from './world3d-stake-marks.mjs';

const {smoothstep:ease,lerp}=THREE.MathUtils;
const beat=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d));
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const duration={seolo:5.5,damheo:5.8,sodan:6.2,hwigyeom:10.4};

// One turn in the spotlight. The visit seed never touches gameplay RNG.
export function restIdle(seed=performance.now()%1000/1000){
  return {seed,time:0,next:3.2+seed,weight:1,turn:0};
}

export function advanceRest(scene,active,dt,blocked,quiet,path){
  if(quiet)return;
  scene.weight=THREE.MathUtils.clamp(scene.weight+(blocked?-3:2)*dt,0,1);
  if(!blocked)scene.time+=dt;
  const now=scene.time;
  if(scene.actor){
    if(now<scene.end)return;
    scene.previous=scene.actor;
    scene.actor=null;
    scene.path=null;
    scene.next=Math.max(scene.next,now+2.2);
  }
  if(blocked||!active.size)return;
  if(!scene.turn){
    const arrival=scene.seed;
    if(arrival>=.8&&path)scene.next=.1;
    else if(arrival>=.4)scene.next=-1.25;
  }
  if(now<scene.next)return;
  const cast=Array.from(active.values());
  const first=scene.turn===0;
  const start=first&&scene.seed>=.8&&path&&active.has('knight')?cast.indexOf(active.get('knight')):
    (scene.cursor??Math.floor((scene.seed*5%1)*cast.length));
  let actor;
  for(let i=0;i<cast.length;i++){
    const candidate=cast[(start+i)%cast.length];
    if(!candidate.seated||candidate.again>now||candidate===scene.previous&&cast.length>1)continue;
    actor=candidate;break;
  }
  const signature=!!actor;
  actor??=cast[start];
  scene.actor=actor;
  scene.cursor=(cast.indexOf(actor)+1)%cast.length;
  scene.signature=signature;
  scene.path=signature&&actor.site.kind==='hwigyeom'&&actor.locomotion?path:null;
  scene.start=first&&signature&&actor.site.seatRole==='log'&&!scene.path?scene.next:now;
  scene.end=scene.start+(signature?(actor.site.kind==='hwigyeom'&&!scene.path?5:duration[actor.site.kind]):3.2);
  scene.next=scene.start+8+3*actor.site.phase;
  if(signature)actor.again=scene.start+22+8*actor.site.phase;
  // With one companion, let a single stretch bridge two signature beats.
  if(!signature&&cast.length===1&&actor.again>scene.next)scene.next=actor.again;
  scene.turn++;
}

// Sit is a seated loop. Rise into the stowed Idle, then mix in Walk only
// while travelling. Distance drives both the loop and the existing foot lock.
function patrol(actor,path,t,layers,subject,support,weight,clock){
  const {locomotion,entry,site,face}=actor;
  const stand=beat(t,.85,1.98,8.84,10.12);
  const out=ease(t,2.48,4.35),back=ease(t,6.34,8.21);
  const distance=out-back,cycle=(out+back)*path.length/locomotion.strideM;
  const index=distance*(path.points.length-1),i=Math.min(path.points.length-2,Math.floor(index));
  const a=path.points[i],b=path.points[i+1];
  const load=beat(t,.62,1.66,9.18,10.22);
  entry.root.position.set(lerp(site.x,lerp(a.x,b.x,index-i),load),
    lerp(site.height,lerp(a.z,b.z,index-i),load),lerp(site.z,lerp(a.y,b.y,index-i),load));
  const turn=angle(path.heading-face);
  const away=ease(t,1.98,2.47),reverse=ease(t,5.43,6.23),home=ease(t,8.27,8.84);
  const side=Math.sign(turn);
  entry.root.rotation.y=face+turn*away-Math.PI*side*reverse+side*(Math.PI-Math.abs(turn))*home;
  if(stand>0&&stand<1)subject.blend={name:'Idle',phase:site.phase,amount:stand};
  if(stand===1){
    subject.clip='Idle';subject.phase=site.phase;
    const walk=beat(t,2.47,2.84,4,4.36)+beat(t,6.32,6.68,7.86,8.23);
    const pivot=away%1||reverse%1||home%1;
    if(walk)subject.blend={name:'Walk',phase:(cycle+.03)%1,amount:walk};
    else if(pivot){
      const direction=reverse%1?-side:side;
      subject.blend={name:direction<0?'TurnLeft':'TurnRight',phase:pivot,amount:beat(pivot,0,.17,.83,1)};
    }
    const blend=subject.blend;
    if(blend)blend.amount*=weight;
    const contact=blend?{clip:blend.name,phase:blend.phase,footContact:true,soleFit:blend.amount<1}:{clip:'Idle',phase:site.phase,soleFit:true};
    layers.contact={subject:contact,locomotion,time:clock,support};
  }
  actor.moving=actor.watchTime!==t&&load>0&&(distance<1||reverse%1!==0);
  actor.watchTime=t;
  const lean=beat(t,.35,1.04,1.28,2.14)+beat(t,8.6,9.29,9.52,10.4);
  const scan=turn*.54*beat(t,0,.58,1.86,2.55)-.68*beat(t,4,4.56,4.78,5.29)
    +.78*beat(t,4.92,5.51,5.87,6.6)-.56*beat(t,7.99,8.45,8.7,9.15);
  const gesture=layers.gestures[0];
  gesture.rest=1-stand;
  gesture.weight*=1-stand;
  const {torso,head}=gesture.additive;
  torso[0]=torso[0]*(1-stand)+.36*lean;
  torso[1]=scan*.28*weight;
  head[1]=lerp(head[1],scan*.72*weight,beat(t,0,.42,9.4,10.4));
  head[0]=head[0]*(1-stand)-.17*lean;
}

// Author in the existing seat/gesture layer. No bone or clock writes here.
export function restGesture(actor,scene,subject,layers,attention,focus,response,quiet,support){
  const {entry,site,seated}=actor;
  const t=scene.time,p=site.phase,w=quiet?0:scene.weight;
  const age=scene.actor===actor?t-scene.start:-1;
  const main=scene.signature?age:-1;
  const shift=beat((t+17*p)%24,7,9,14,16)*w;
  const glance=beat((t+p*5)%7.6,2.1,2.85,3.9,4.74)*w;
  const small=beat((t+p*9)%12.6,4,4.86,6.1,6.94)*w;
  const stretch=scene.signature?0:beat(age,0,1.05,1.95,3.2)*w;
  const breath=.026*Math.sin(t*1.84+p*6)*w;
  const gesture=actor.gesture??={seated:!!seated,seat:seated,additive:{torso:[0,0,0],head:[0,0,0],eyeHeight:.035}};
  gesture.rest=seated?1:0;gesture.weight=0;
  const {additive}=gesture,{torso,head}=additive;
  additive.lookAt=attention;additive.focus=focus;
  torso[0]=breath;torso[1]=torso[2]=0;
  head[0]=.075*response;head[1]=head[2]=0;
  layers.gestures.push(gesture);
  actor.moving=false;
  const light=actor.effect;
  if(light)light.visible=false;
  if(!seated){
    // On a preparation site keep the equipment and the authored stance.
    // A small in-place step only uses the existing free Idle → Turn keys.
    if(actor.preparing&&stretch&&subject.clip==='Idle'){
      const name=p>.5?'TurnRight':'TurnLeft';
      if(entry.model.clips.has(name))subject.blend={name,phase:ease(age,0,3.2),amount:stretch*.6};
    }
    torso[2]=.072*Math.sin(.53*t+p*6)*w;
    torso[1]=.12*(glance-stretch);
    head[1]=.43*glance-.51*stretch;head[0]+=.09*small;
    return;
  }
  if(entry.kind==='seolo'){
    const knot=beat(main,0,.68,1.22,2)*w,road=beat(main,1.36,2.66,4.32,5.5)*w;
    const straight=Math.max(road,shift,stretch);
    const turn=actor.road*road+actor.knot*knot+.44*glance*(1-road);
    torso[0]+=.23-.24*straight-.16*stretch;torso[1]=turn*.35;torso[2]=-.054*shift;
    head[0]+=.16+.17*small+.14*knot-.28*straight;
    head[1]=turn*.65;
    gesture.weight=.56*straight+.29*stretch;
  }else if(entry.kind==='damheo'){
    const first=beat(main,.45,1.16,1.79,2.62),again=beat(main,3,3.53,4.47,5.46);
    const curious=beat(main,1.7,2.52,3.34,5.7)*w;
    const nod=shift*(1-curious);
    torso[0]+=.09+.33*nod-.13*stretch+.11*curious;
    torso[2]=-.08+.11*curious;
    head[0]+=.06+.42*nod-.34*small+.21*curious;
    head[1]=-.38*glance+.15*curious;head[2]=-.29*curious;
    gesture.weight=.16+(.67*first+.79*again)*w;
    actor.glow=w*(beat(main,.87,1.48,1.8,2.61)+beat(main,3.28,3.88,4.57,5.48));
  }else if(entry.kind==='sodan'){
    const lift=beat(main,.18,1.41,4.94,6.2)*w,follow=beat(main,2.84,3.47,4.09,5.33)*w;
    torso[0]+=-.12+.25*shift-.1*lift;
    torso[2]=.15-.23*follow;
    head[0]+=.16+.29*shift-.26*lift;
    head[1]=.46*glance-.53*follow;head[2]=-.19*small+.27*follow;
    gesture.weight=.11+.86*lift;
    additive.palmTilt=.41*beat(main,2.24,2.76,3.55,4.42)*w;
    actor.glow=beat(main,.74,1.47,4.86,5.62)*w;
    actor.drift=beat(main,2.43,3.19,3.91,5.06)*w;
    actor.float=beat(main,1.03,2.05,4.27,5.45)*w;
    additive.toe=small*.14*Math.sin(9*t);
  }else{
    const guard=beat(main,0,1,3.84,5)*w;
    torso[0]+=.32+.17*shift-.19*guard;torso[2]=-.09*stretch;
    head[0]+=.1+.36*shift-.08*guard;
    head[1]=-.43*glance+.69*guard;head[2]=.18*small;
    gesture.weight=.06+.58*small;
    if(scene.path&&main>=0)patrol(actor,scene.path,main,layers,subject,support,w,t);
  }
}

export function restLight(actor,world,own){
  const {entry,seated}=actor;
  if(!seated||!['damheo','sodan'].includes(entry.kind))return;
  let mesh;
  if(entry.kind==='damheo'){
    const strokes=stakeStrokes('M10',.15,.15),points=[];
    for(const line of [...strokes.boundary,...strokes.mark])for(let i=1;i<line.length;i++){
      points.push(...line[i-1],0,...line[i],0);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    mesh=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:stakeColors.M10,
      transparent:true,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending}));
    mesh.position.copy(seated.hip).addScaledVector(seated.forward,.62).addScaledVector(seated.lateral,-.33);
    mesh.position.y+=.26;
  }else{
    mesh=spiritFlame();
    mesh.material.side=THREE.FrontSide;
    const u=mesh.material.uniforms;
    u.uColor.value.set('#87cee1');u.uCore.value.set('#ecffff');u.uAsh.value.set('#475b72');
    actor.palm=entry.rig.getObjectByName('SpiritPalm')??entry.rig.getObjectByName('hand_r');
  }
  own(mesh.geometry);own(mesh.material);mesh.visible=false;
  world.add(mesh);actor.effect=mesh;
}

export function showRestLight(actor,camera,t){
  const {effect,glow,seated}=actor;
  if(!effect||!glow)return;
  effect.visible=true;
  effect.quaternion.copy(camera.quaternion);
  if(actor.palm){
    actor.palm.getWorldPosition(effect.position);
    effect.position.addScaledVector(seated.lateral,-.34*actor.drift);
    effect.position.y+=.05+.21*actor.float+.017*Math.sin(4*t);
    const u=effect.material.uniforms;
    u.uAlpha.value=glow;u.uTime.value=t;u.uPower.value=.34;
    effect.scale.set(.32*glow,.41*glow,1);
  }else{
    effect.material.opacity=glow;
    effect.scale.setScalar(.79+.21*glow);
  }
}
