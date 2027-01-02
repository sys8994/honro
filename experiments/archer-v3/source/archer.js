// Public runtime. All geometry and targets are in metres. Action indices are
// stable English identifiers; descriptions are for the optional viewer only.
import * as T from 'three'
import {Motion,MOTIONS,sampleMotion} from './poses.js'
import {setHand,setBow,setRetrieve} from './gear.js'
import {dress} from './fabric.js'
export {sampleMotion}
export const ARCHERY={
 aim:['자유 조준',4.4,true], nock:['꺼내 걸기',2.35,false], lift:['활 올리기',1.35,false],
 draw:['당기기',1.62,false], hold:['만작 유지',4.8,true], fire:['발사와 여운',1.75,false],
 shot:['한 발 쏘기',5.8,false], rapid:['연속 사격',3.85,true], cancel:['당김 풀기',1.72,false],
 reaim:['취소 후 재조준',3.42,false], adjust:['고쳐 쥐기',2.23,false], block:['장애물 앞에서 거두기',2.05,false]
}
export const ACTIONS={...MOTIONS,...ARCHERY}
export const EXPRESSIONS={
 calm:['평온',{}], soft:['옅은 미소',{smile:.51,narrow:.24,browUp:.29,ache:.18}],
 laugh:['웃음',{smile:1,spread:.24,narrow:.77,browUp:.65,ache:.27,open:.49}],
 bitter:['쓴웃음',{wry:1,narrow:.46,ache:.4}], listening:['경청',{browUp:.4,query:.23,open:.07}],
 ponder:['생각',{purse:.3,narrow:.57,knit:.23}],doubt:['의심',{query:1,knit:.47,narrow:.54,wry:.27}],
 alert:['경계',{wide:.41,knit:.74,open:.08}],focus:['집중',{knit:.83,narrow:.45,purse:.23}],
 resolve:['결의',{knit:.89,spread:.42,sad:.19}],strain:['힘줌',{narrow:.93,knit:1,spread:.53,open:.26}],
 shout:['외침',{knit:.95,wide:.64,open:1,spread:.61}],anger:['분노',{knit:1,narrow:.28,open:.2,sad:.66,spread:.57}],
 surprise:['놀람',{browUp:.96,wide:1,purse:.75,open:.72}],fear:['두려움',{ache:.81,browUp:.28,wide:.85,open:.51,sad:.56}],
 worry:['걱정',{ache:.83,sad:.6,open:.1}],sad:['슬픔',{ache:1,narrow:.42,sad:.93}],
 grief:['비통',{ache:1,shut:.83,sad:1,open:.72,spread:.74}],
 tired:['피로',{ache:.28,shut:.56,open:.22,sad:.27}],pain:['통증',{shut:.82,knit:.82,sad:.96,spread:.89,open:.37}],
 sleep:['수면',{shut:1,open:0}],dead:['이완',{shut:.86,open:.26}]
}
const {sin,cos,PI,min,max,abs}=Math, rad=PI/180, V=(...x)=>new T.Vector3(...x), X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1)
const Q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const sat=x=>min(1,max(x,0)), smooth=t=>sat(t)**2*(3-2*sat(t)),g=(a,b,t)=>smooth((t-a)/(b-a)), mix=(a,b,t)=>a+(b-a)*t
const rel=(a,b)=>a.clone().invert().multiply(b)
const vec=p=>p.isVector3?p.clone():Array.isArray(p)?V(...p):V(p.x,p.y,p.z)
export const GRIP=V(-.029,0,.072),HOOK=V(.033,.032,.073),LENGTH=.820
const nockOffset=d=>V(-.019,.055,-.165-.57*d)
const retreat=Q(-PI/2),ring=Q(0,0,-34*rad)
function blendHand(a,w,p,q,pole,hand,amount=1){
 a.p.lerp(p,w);a.q.slerp(q,w);a.pole.lerp(pole,w)
 if(w>.0001){if(a.hand===hand)a.amount=mix(a.amount,amount,w);else if(w<.5)a.amount*=1-smooth(w*2);else{a.hand=hand;a.amount=amount*smooth(w*2-1)}}
}
// Guide the forearm around an obstacle instead of cutting a straight
// chord through the upper arm or the chest. The radius varies separately.
function arc(from,to,w){
 const u=from.clone().normalize(),v=to.clone().normalize()
 const q=new T.Quaternion().setFromUnitVectors(u,v)
 return u.applyQuaternion(Q().slerp(q,w)).multiplyScalar(mix(from.length(),to.length(),w))
}
// The clavicle is the only skeletal link to the thorax. Its elevation and
// protraction carry both the deltoid and upper back, before the arm solve.
function shoulderBase(b,id,chest,center,rise,forward,tilt){
 const side=id==='L'?1:-1,clav=b['Clav'+id],arm=b['Arm'+id]
 clav.quaternion.copy(Q(tilt,-side*forward,side*rise))
 return arm.position.clone().applyQuaternion(clav.quaternion).add(clav.position)
   .applyQuaternion(chest).add(center)
}
// Analytic two-segment inverse kinematics. Forearm flexion is planar,
// independent wrist rotation then supplies pronation and hand alignment.
function solveArm(b,id,a,base,upper){
 const side=id==='L'?1:-1, d=a.p.clone().sub(base), dist=T.MathUtils.clamp(d.length(),.125,.5465)
 d.normalize()
 const pole=a.pole.clone().sub(base)
 pole.addScaledVector(d,-pole.dot(d))
 if(pole.lengthSq()<.00001)pole.set(side,-1,-.3).cross(d)
 pole.normalize()
 const u=Math.hypot(.296,.005),v=Math.hypot(.252,.007),k=(dist*dist+u*u-v*v)/(2*dist)
 const apex=base.clone().addScaledVector(d,k).addScaledVector(pole,Math.sqrt(max(0,u*u-k*k)))
 const end=base.clone().addScaledVector(d,dist)
 const axis=d.clone().cross(pole).normalize()
 function orient(start,to,bias){
   const y=start.clone().sub(to).normalize(),z=axis.clone().cross(y).normalize()
   return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(axis,y,z)).multiply(Q(bias))
 }
 const arm=orient(base,apex,Math.atan2(.005,.296)),elbow=orient(apex,end,Math.atan2(.007,.252))
 const clav=upper.clone().multiply(b['Clav'+id].quaternion)
 b['Arm'+id].quaternion.copy(rel(clav,arm))
 b['Elbow'+id].quaternion.copy(rel(arm,elbow))
 const wrist=b['Wrist'+id].quaternion
 wrist.copy(rel(elbow,a.q.clone().multiply(retreat)))
 if(a.relax>0){
   // Soft physiological limits apply to unsupported hands only. Separate
   // deviation and flexion from rotation of the paired forearm bones.
   const twist=2*Math.atan2(wrist.y,wrist.w),angle=Math.atan2(sin(twist),cos(twist))
   const swing=wrist.clone().multiply(Q(0,-angle)).normalize()
   const bend=Q().angleTo(swing)
   const easeLimit=(x,start,range)=>x<=start?x:start+range*Math.tanh((x-start)/range)
   swing.slerp(Q(),1-easeLimit(bend,.45,.24)/max(1.e-9,bend))
   swing.multiply(Q(0,Math.sign(angle)*easeLimit(abs(angle),1.12,.44)))
   wrist.slerp(swing,a.relax)
   a.q.copy(elbow).multiply(wrist).multiply(Q(PI/2))
 }
 setHand(b,side,a.hand,a.amount)
 return end
}
export function timing(action){
 const a=action==='rapid'
 return action==='shot'?.712:a?.756:action==='fire'?.162:null
}
function plan(action,t,maxDraw,sec){
 let reach=1,lift=1,draw=maxDraw,after=0,free=0,cant=0,grasp=1,low=0,departed=false,kick=0
 const release=timing(action)
 if(action==='nock'){reach=t;lift=draw=0}
 if(action==='lift'){lift=t;draw=0}
 if(action==='draw')draw*=smooth(t)
 if(action==='hold')draw=1
 if(action==='adjust'){draw*=1-.22*sin(t*PI)**2;cant=.11*sin(t*PI*2);grasp=1-.41*sin(t*PI)**4}
 if(action==='cancel'){draw*=1-g(.03,.61,t);lift=1-g(.37,.99,t)}
 if(action==='reaim'){draw*=1-g(.03,.36,t)+g(.63,.99,t);lift=1-.83*(g(.17,.45,t)-g(.47,.79,t))}
 if(action==='block'){low=g(.07,.79,t);draw*=1-g(.03,.51,t);lift=1-low}
 if(action==='shot'||action==='rapid'){
  const fast=action==='rapid'
  reach=sat(t/(fast?.405:.356));lift=g(fast?.392:.346,fast?.557:.517,t);draw*=g(fast?.482:.437,fast?.70:.65,t)
 }
 if(release!==null){
  const elapsed=(t-release)*sec
  const travel=.031
  departed=elapsed>=0
  if(elapsed>-travel)draw*=cos(sat((elapsed+travel)/travel)*PI*.5)
  after=g(-travel,.185,elapsed);kick=sin(sat((elapsed+travel)/.267)*PI)**2
  free=g(.186,sec*(1-release),elapsed)
 }
 return {reach,lift,draw,after,free,cant,grasp,low,departed,kick,release}
}
function speechWeights(clock,talk){
 const a=clock*8.8, gate=.64+.36*sin(3.23*clock)
 return {open:talk*gate*(.08+.28*(1+sin(a+.77*sin(1.87*a)))),purse:talk*(.4+.36*cos(1.26*a)),spread:talk*(.34+.32*sin(.69*a))}
}
function face(params,F,clock,action,t){
 const {expression='calm',intensity=1,viseme={},blink}=params,r={}
 function add(obj,w){for(const k in obj)r[k]=(r[k]||0)+obj[k]*w}
 if(typeof expression==='string')add(EXPRESSIONS[expression]?.[1]||{},intensity)
 else for(let key in expression)add(EXPRESSIONS[key]?.[1]||{},expression[key]*intensity)
 const death=action==='death'?g(.24,.65,t):0
 if(death){for(const k in r)r[k]*=1-death;add(EXPRESSIONS.dead[1],death)}
 const talk=(params.speech??F.talk??0)*(1-death)
 add(speechWeights(clock,talk),1)
 add(viseme,1)
 const n=clock%5.93,bl=blink??max(g(1.52,1.603,n)-g(1.603,1.733,n),g(5.17,5.24,n)-g(5.24,5.38,n))
 r.shut=sat((r.shut||0)+(1-(r.shut||0))*bl*(1-death))
 r.narrow=(r.narrow||0)*(1-r.shut);r.wide=(r.wide||0)*(1-r.shut)
 return r
}
export class Archer{
 constructor(root,onRelease=()=>{}){
  this.root=root;this.onRelease=onRelease;this.b={};this.morphs=[];this.rest=[];this.clock=0;this.shotIndex=0
  root.traverse(o=>{
    if(o.isBone){const orig=root.userData.archerRest?.[o.name]; if(orig){o.position.fromArray(orig);o.quaternion.identity()}this.b[o.name]=o;this.rest.push([o,o.position.clone(),o.quaternion.clone()])}
    if(o.isSkinnedMesh)o.frustumCulled=false
    if(o.morphTargetDictionary?.lookL!=null)this.iris=o
    if(o.morphTargetDictionary)this.morphs.push([o,Object.entries(o.morphTargetDictionary)])
  })
  this.motion=new Motion(root,this.b)
  this.reset()
 }
 reset(){
  this.previous=-1e-8;this.fired=false;this.active=null;this.travel=V();this.clock=0;this.blend=null;this.targetPose=null;this.motion.reset?.()
 }
 dispose(){this.motion.dispose();this.probe?.dispose()}
 // A separate joint hierarchy evaluates the hand-off instant without seeking
 // or mutating the visible rig. Pass the simulation clock at release.
 predictRelease(p={}){
  const action=p.action??'fire',phase=timing(action)
  if(phase===null)throw Error('Select fire, shot or rapid')
  if(!this.probe){
   const group=new T.Group()
   for(const o of this.root.children)if(!o.isMesh&&o!==this.motion.props.group)group.add(o.clone(true))
   group.userData.archerRest=Object.fromEntries(this.rest.map(([o,v])=>[o.name,v.toArray()]))
   this.probe=new Archer(group)
  }
  const pos=p.position??this.root.position.clone()
  if(p.position==null&&p.ground)pos.y-=p.ground(pos.x,pos.z)
  const clock=p.clock??this.clock, strength=sat(p.draw??1)
  this.probe.update({...p,action,position:pos,progress:phase,clock,transition:0,dt:0,seek:true,restart:true,_sample:true})
  return {...this.probe.arrow(),speed:8+39*strength,strength}
 }
 // The optical axis is head-local +Z. Both eyes use the same offset.
 // Explicit zero always means forward, including while an action blends.
 setGaze(value=[0,0]){
  const axis=v=>Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0
  const x=axis(value?.x??value?.[0]),y=axis(value?.y??value?.[1])
  const eye=this.iris
  if(eye){
   const d=eye.morphTargetDictionary,w=eye.morphTargetInfluences
   w[d.lookL]=max(0,x);w[d.lookR]=max(0,-x)
   w[d.lookUp]=max(0,y);w[d.lookDn]=max(0,-y)
  }
  for(const [o] of this.morphs){
   const d=o.morphTargetDictionary,w=o.morphTargetInfluences
   if(d.lidUp==null)continue
   const active=(1-w[d.shut])*(1-.62*w[d.wide])*(1-.32*w[d.narrow])
   w[d.lidUp]=max(0,y)*active
   w[d.lidDown]=max(0,-y)*active
  }
  return [x,y]
 }
 // Convert a world-space point after updating head and parent transforms.
 // A target behind the actor fades out instead of flipping at the rear pole.
 gazeForTarget(point){
  const p=this.b.Head.worldToLocal(vec(point))
  p.y-=.05031;p.z-=.081
  if(!Number.isFinite(p.lengthSq())||p.z<=0)return [0,0]
  const w=smooth(p.z/(.11*p.length()+1e-9))
  const x=Math.atan2(p.x,p.z)/(32*rad)
  const y=Math.atan2(p.y,Math.hypot(p.x,p.z))/((p.y>=0?16:18)*rad)
  return [w*Math.max(-1,min(1,x)),w*Math.max(-1,min(1,y))]
 }
 snapshot(){
  return {bones:this.rest.map(([o])=>[o.position.clone(),o.quaternion.clone()]),keys:this.morphs.map(([o])=>o.morphTargetInfluences.slice())}
 }
 update(p={}){
  const {action='idle',dt=0,progress,yaw=0,azimuth=0,elevation=0,draw=1,ground,handle,preview=false}=p
  if(!ACTIONS[action])throw new Error('Unknown action '+action)
  const [,duration,loop]=ACTIONS[action],isBow=!!ARCHERY[action],aim=isBow||action.startsWith('aim')
  const b=this.b,root=this.root,change=this.active!==action
  if(change||p.restart){
   // Settle any inherited stance before unloading starts. When both
   // actions hold the string, interpolate the control values and solve
   // once. Interpolating the two joint poses would let the nock drift.
   const handoff=timing(action)
   const durationLimit=handoff==null?p.transition:min(p.transition,duration*handoff-.031)
   this.blend=this.active&&p.transition>0?{
     from:this.snapshot(),target:this.targetPose,age:0,duration:durationLimit
   }:null
   this.previous=-1e-9;this.fired=false;this.lastCycle=-1;this.launch=null;this.active=action
   if(preview||p.restart||p.position||this.wasPreview)this.travel.set(0,0,0)
   this.motion.reset?.()
  }
  this.wasPreview=preview
  this.clock=p.clock??(this.clock+dt)
  const raw=progress??(max(0,this.previous)+dt/duration),t=loop&&raw>1?(raw%1||1):sat(raw),cycle=loop?Math.max(0,Math.ceil(raw)-1):0
  const tm=action==='death'?min(.68,t)*duration:this.clock
  let e=T.MathUtils.clamp(elevation,-60,80)*rad
  const a=plan(action,t,sat(draw),duration), prev=this.previous, relTime=a.release
  const connected=isBow&&a.reach>=1&&!a.departed&&a.after===0
  const joins=connected&&this.blend?.target&&!p.seek
  if(joins){
   const h=this.blend,f=smooth((h.age+dt)/h.duration)
   for(const key of ['lift','draw','cant','grasp','low'])a[key]=mix(h.target[key],a[key],f)
   e=mix(h.target.e,e,f)
  }
  if(!p._sample)this.targetPose=connected?{...a,e}:null
  // Detect crossings, never fire while seeking or on a reverse scrub.
  const crossed=[]
  if(relTime!=null&&!p.seek&&prev<raw){
   const first=loop?max(0,Math.floor(prev-relTime)+1):0
   for(let n=first;n<=cycle;n++)if(prev<n+relTime&&raw>=n+relTime&&(!this.fired||loop&&this.lastCycle!==n))crossed.push(n)
  }
  if(loop&&raw<prev&&p.loopWrap&&relTime!==null){this.fired=false;this.lastCycle=-1}
  this.previous=raw
  let velocity=p.velocity?vec(p.velocity):undefined
  const anim=sampleMotion(action,loop?raw:t)
  if(preview){this.travel.copy(anim.p).applyAxisAngle(Y,(yaw+(aim?azimuth:0))*rad);velocity=anim.velocity.clone().applyAxisAngle(Y,(yaw+(aim?azimuth:0))*rad)}
  else if(p.position)this.travel.set(0,0,0)
  else if(velocity)this.travel.addScaledVector(velocity,dt)
  root.position.copy(p.position?vec(p.position):V()).add(this.travel)
  if(ground)root.position.y+=ground(root.position.x,root.position.z)
  root.rotation.set(0,(yaw+(aim?azimuth:0))*rad+(preview?anim.yaw:0),0)
  for(const [o,pos,q] of this.rest){o.position.copy(pos);o.quaternion.copy(q)}
  root.updateMatrixWorld(true)
  // Keep the load on the body until the hand and bow have completed
  // their follow-through. The string itself unloads in 31 ms.
  const amp=aim?(1-a.free)*a.lift:0
  const tension=a.release!==null&&(t-a.release)*duration>=-.031?sat(draw):a.draw
  const full=amp*tension,reachBack=g(.05,.31,a.reach)-g(.49,.88,a.reach)
  const load={full,amp,reachBack,release:a.kick*tension,after:a.after*full}
  const F=this.motion.pose({action:isBow?'idle':action,phase:t,time:t*duration,dt:p.seek?0:dt,ground,velocity,handle,aim,clock:tm,load})
  let {L,R,looseBow}=F
  let spine=b.Hips.quaternion.clone().multiply(b.Spine.quaternion),chest=spine.clone().multiply(b.Chest.quaternion)
  let head=chest.clone().multiply(b.Neck.quaternion).multiply(b.Head.quaternion)
  let bowQ=L.q.clone(),carried=null

  if(aim){
   const pitch=-e*amp
   const yawBody=-.426-.198*amp-.561*full-.165*reachBack-.058*load.release-.042*load.after
   const preload=.026*sin(tm*1.97)*(1-.72*full)+.084*(1-amp)-.037*load.release-.061*reachBack
   chest=Q(pitch*.74+preload,0,-.025*full-.048*reachBack+.027*load.release).multiply(Q(0,yawBody))
   spine=b.Hips.quaternion.clone().slerp(chest,.46)
   spine.multiply(Q(.019*sin(1.76*tm-.34)+.037*reachBack,.045*full,-.024*load.release))
   head=Q(pitch*.87+.072*(1-amp)+.024*load.release-.053*reachBack,-.027-.25*sin(a.reach*PI),-.05*amp+.061*reachBack)
   const neck=chest.clone().slerp(head,.58)
   b.Spine.quaternion.copy(rel(b.Hips.quaternion,spine));b.Chest.quaternion.copy(rel(spine,chest))
   b.Neck.quaternion.copy(rel(chest,neck));b.Head.quaternion.copy(rel(neck,head))
   F.gaze.set(-.095*amp,.42*Math.sin(e)*amp-.33*(1-amp))
  }
  const center=b.Hips.position.clone().add(V(0,.120,0).applyQuaternion(b.Hips.quaternion)).add(V(0,.210,0).applyQuaternion(spine))
  function shoulder(id,hand){
   const side=id==='L'?1:-1
   const origin=V(.191*side,.152,0).applyQuaternion(chest).add(center)
   const air=.018*sin(1.79*tm-.22)+.007*sin(2.4*tm+.58*side)
   if(aim){
    const ready=(1-a.free)*g(.04,.66,a.reach)
    const rise=side>0?.079*ready+.088*amp-.162*full+.21*e*amp+.045*load.release:
                  .067*ready+.052*amp+.056*full+.185*reachBack*g(.28,.481,a.reach)-.14*e*amp-.054*load.after
    const forward=side>0?.182*ready+.084*amp-.196*full+.047*load.release:
                  .164*ready+.166*amp-.493*full-.153*reachBack-.081*load.after
    return shoulderBase(b,id,chest,center,rise+air*(1-.66*full),forward,-.36*rise)
   }
   const d=hand.p.clone().sub(origin).applyQuaternion(chest.clone().invert())
   const r=g(-.489,.43,d.y),f=g(-.24,.49,d.z)
   const rise=air+.077*r+.287*r*r-.027+.046*g(.26,.40,d.x*side)
   const forward=.418*(f-.25)+.031*sin(tm*1.79+.5)
   const base=shoulderBase(b,id,chest,center,rise,forward,-.33*rise)
   // Let a relaxed hand follow breathing and gait. Contacts keep their
   // world targets while the shoulder rotates around the rib cage.
   const delta=base.clone().sub(origin)
   hand.p.addScaledVector(delta,F.follow?.[id]??0)
   hand.pole.add(delta)
   return base
  }
  const sl=shoulder('L',L),sr=shoulder('R',R)
  const stored=V(-.254,.305,-.155).applyQuaternion(chest).add(center),shaft=V(.420,-.770,-.010).normalize().applyQuaternion(chest)
  const storedQ=new T.Quaternion().setFromUnitVectors(Z,shaft)
  if(aim){
   let {lift,reach,after,free,cant,grasp,low,kick}=a
   const aimQ=Q(-e*(1-free),0,0),rot=Q(-e*amp)
   const setQ=Q(-.031-.18*low,-.057,.31-.28*low)
   // Cant the lower tip away from the forward knee during low shots.
   const downhill=max(0,-e/(60*rad))
   const guard=downhill*downhill*sin(PI*amp)
   bowQ=setQ.clone().slerp(aimQ,lift).multiply(Q(0,0,cant-.045*kick*after-.49*downhill*amp-.54*guard))
   // Work in the arrow's frame. Intersect two arm reach spheres, including
   // the palms' offsets. The serving and the arrow share one origin.
   const hookQ=bowQ.clone().multiply(Q(-.083+.13*lift,.261*lift,-.054*lift)).multiply(ring)
   const off=nockOffset(a.draw).applyQuaternion(bowQ), lOff=GRIP.clone().applyQuaternion(bowQ), rOff=HOOK.clone().applyQuaternion(hookQ)
   const lBound=sl.clone().add(lOff),rBound=sr.clone().add(rOff).sub(nockOffset(tension).applyQuaternion(bowQ))
   const base=V(0,.152,0).applyQuaternion(chest).add(center)
   const depth=.545+.137*lift+.133*tension+.006*load.release
   let grip=V(-.077-.011*full-.021*max(0,-e/(60*rad))*amp+.15*(1-lift)+.056*low,.097*lift-.142*(1-lift)-.087*low+.002*sin(1.9*tm),depth-.082*low).applyQuaternion(rot).add(base)
   // Limit along the arrow before radial correction to avoid unwanted yaw.
   for(let i=0;i<2;i++)for(const [c,weight] of [[lBound,true],[rBound,false]]){
    const v=grip.clone().sub(c)
    const limit=weight?.5455:.536
    // Smooth radial saturation prevents the elbow snapping into extension.
    const len=v.length(),width=i===0?.017:.002
    const target=min(len,limit)-width*.25*sat(1-abs(limit-len)/width)**2
    if(len>target)grip.addScaledVector(v,(target/len-1)*(weight?1:1-after))
   }
   let left=grip.clone().sub(lOff), lp=V(.49,-.37+.22*full,.045).applyQuaternion(rot).add(sl)
   const nock=grip.clone().add(off)
   const ready=smooth(reach*1.64)
   if(reach<1){
    L.p.copy(sl).add(V(.153,-.476,.17));L.q.copy(Q(.72,.1,.8));L.pole.copy(V(.62,.89,-.41))
    R.p.copy(sr).add(V(-.128,-.467,.141));R.q.copy(Q(1.14,.42,.12));R.pole.copy(V(-.64,.91,-.48))
   }
   blendHand(L,ready,left,bowQ,lp,'grip',grasp)
   L.q.multiply(Q(0,.8*ready*(1-ready)))
   let rp=V(-.25,-.45,-.19).lerp(V(-.258,-.154,-.63),lift*(.61+.39*tension)).applyQuaternion(rot).add(sr)
   let right=nock.clone().sub(rOff)
   // Before the finger release the right hand resists the string. On
   // release it continues back along the cheek while the string accelerates.
   if(a.release!==null&&(t-a.release)*duration>-.031){
     const frozen=grip.clone().add(nockOffset(sat(draw)).applyQuaternion(bowQ)).sub(rOff)
     const travel=V(-.118*after,.035*after-.034*after**3,-.111*after).multiplyScalar(.35+.65*tension).applyQuaternion(rot)
     right=frozen.add(travel)
     hookQ.multiply(Q(-.17*after,-.21*after,.62*after))
   }
   if(reach<1){
    const grab=g(0,.32,reach),pull=g(.316,.555,reach),sweep=g(.485,.94,reach)
    const ext=stored.clone().addScaledVector(shaft,-.656*pull)
    const beside=sr.clone().add(V(-.405,.322,.079))
    const middle=sr.clone().add(V(-.342,.122,.407))
    let held=ext.clone().lerp(beside,g(.48,.66,reach)).lerp(middle,g(.595,.813,reach)).lerp(nock,g(.777,1,reach))
    let shaftQ=storedQ.clone().slerp(Q(.15,.24,-.20),g(.49,.80,reach)).slerp(bowQ,g(.81,1,reach))
    const fingerQ=Q(-1.34,.64,-1.89).slerp(Q(-1.3,1.52,-1.17),pull).slerp(hookQ,sweep)
    const slide=.258*pull*(1-g(.515,.79,reach)),adv=Z.clone().applyQuaternion(shaftQ).multiplyScalar(slide)
    const wanted=held.clone().add(adv).sub(HOOK.clone().applyQuaternion(fingerQ))
    // Raise the shaft through the pinch until its tip has cleared both
    // the lip of the quiver and the moving shoulder, then slide back to
    // the serving as the wrist sweeps round.
    const clear=g(.349,.515,reach)*(1-g(.549,.733,reach))
    adv.addScaledVector(Z.clone().applyQuaternion(shaftQ),.245*clear)
    wanted.addScaledVector(shaft,-.091*clear)
    const over=g(.059,.302,reach)
    const pole=sr.clone().add(V(-.43,-.25,-.47).lerp(V(-.53,-.48,-.14),over)
     .lerp(V(-.44,-.225,-.31),g(.32,.59,reach))).lerp(rp,g(.67,.98,reach))
    blendHand(R,grab,wanted,fingerQ,pole,'hook',g(.255,.325,reach))
    // A curved reach around the side of the head. The wrist opens as the
    // thumb clears the back of the shoulder, well before the actual grasp.
    const arc=sin(grab*PI)
    R.p.x-=.219*arc
    R.p.z+=(.231-.164*grab)*arc
    R.p.y+=(.249+.208*grab)*arc
    R.q.slerp(Q(-.926,-.02,-.81),.57*arc)
    carried={q:shaftQ,adv,grab:g(.306,.32,reach)}
   }else{
    R.p.copy(right);R.q.copy(hookQ);R.pole.copy(rp)
    R.hand=after>.36?'release':'hook';R.amount=after>.36?g(.36,.73,after):1-g(.01,.36,after)
   }
   if(free>0){
    const pL=arc(L.p.clone().sub(sl),V(.153,-.476,.17),free)
    const pR=arc(R.p.clone().sub(sr),V(-.128,-.467,.141),free)
    const arcHeight=sin(PI*free)
    pR.x-=.041*arcHeight;pR.z+=.088*arcHeight
    blendHand(L,free,sl,Q(.72,.1,.8),V(.62,.89,-.41),'grip')
    blendHand(R,free,sr,Q(1.14,.42,.12),V(-.64,.91,-.48),'relax')
    L.p.copy(sl).add(pL);R.p.copy(sr).add(pR)
    L.q.multiply(Q(-.41*downhill*arcHeight,0,.19*guard))
   }
  }
  if(!aim){
   L.relax=action==='death'?0:looseBow?.weight||0
   R.relax=action==='death'||action==='eat'||action==='handle'?0:1
  }
  const handL=solveArm(b,'L',L,sl,chest),handR=solveArm(b,'R',R,sr,chest)
  if(carried)setRetrieve(b,a.reach)
  b.Bow.position.copy(GRIP).applyQuaternion(L.q).add(handL);b.Bow.quaternion.copy(L.q)
  if(looseBow){b.Bow.position.lerp(looseBow.p,looseBow.weight);b.Bow.quaternion.slerp(looseBow.q,looseBow.weight)}
  const nock=nockOffset(aim?a.draw:0).applyQuaternion(b.Bow.quaternion).add(b.Bow.position)
  b.Arrow.position.copy(aim?nock:stored);b.Arrow.quaternion.copy(aim?b.Bow.quaternion:storedQ)
  if(carried){
   const at=HOOK.clone().applyQuaternion(R.q).add(handR).sub(carried.adv)
   b.Arrow.position.copy(stored).lerp(at,carried.grab)
   b.Arrow.quaternion.copy(carried.q)
  }
  if(a.departed&&!p._sample){
   const tFly=max(0,(t-a.release)*duration),speed=8+39*sat(draw)
   // Use the release sample at the exact crossing even on slow frames.
   // The outgoing arrow is now in world space, independent of the lowering hand.
   if(!this.launch||this.launch.cycle!==cycle||p.seek){
    const saved=this.snapshot(),savedTime=this.clock,savedPrev=this.previous,savedBlend=this.blend
    const savedPos=root.position.clone(),savedQ=root.quaternion.clone()
    
    this.blend=null
    this.update({...p,progress:cycle+a.release,dt:0,seek:true,clock:tm-tFly,restart:false,_sample:true})
    this.launch={cycle,...this.arrow(),orientation:b.Arrow.getWorldQuaternion(Q())}
    this.previous=savedPrev;this.clock=savedTime;this.blend=savedBlend
    root.position.copy(savedPos);root.quaternion.copy(savedQ)
    this.rest.forEach(([o],i)=>{o.position.copy(saved.bones[i][0]);o.quaternion.copy(saved.bones[i][1])})
    this.morphs.forEach(([o],i)=>o.morphTargetInfluences.splice(0,o.morphTargetInfluences.length,...saved.keys[i]))
    root.updateMatrixWorld(true)
   }
   const shot=this.launch
   const out=shot.nock.clone().addScaledVector(shot.direction,tFly*speed);out.y-=4.905*tFly*tFly
   b.Arrow.position.copy(root.worldToLocal(out))
   const dir=shot.direction.clone().multiplyScalar(speed);dir.y-=9.81*tFly
   b.Arrow.quaternion.copy(rel(root.getWorldQuaternion(Q()),new T.Quaternion().setFromUnitVectors(shot.direction,dir.normalize()).multiply(shot.orientation)))
  }
  const life=action==='death'?1-g(.1,.5,t):1
  b.Wisp.rotation.set(.023*sin(tm*3.15)*life+.11*a.kick,0,.033*sin(tm*2.73)*life)
  b.Tie.rotation.set(-.05*sin(tm*2.08)*life+.15*a.kick,.05*sin(tm*2.93)*life,.02*cos(tm*1.37)*life)
  const features=face(p,F,tm,action,t)
  for(const [o,entries] of this.morphs)for(const [key,i] of entries)o.morphTargetInfluences[i]=sat(features[key]||0)
  if(this.blend&&!p.seek){
   const h=this.blend;h.age+=dt;const wt=smooth(h.age/h.duration)
   this.rest.forEach(([o],i)=>{
    if(joins||o===b.Arrow&&(a.departed||h.from.bones[i][0].length()>2.5))return
    o.position.lerp(h.from.bones[i][0],1-wt);o.quaternion.slerp(h.from.bones[i][1],1-wt)
   })
   this.morphs.forEach(([o],i)=>o.morphTargetInfluences.forEach((v,j)=>o.morphTargetInfluences[j]=mix(h.from.keys[i][j],v,wt)))
   // Keep the left handle in the interpolated wrist during a transition.
   if(!joins&&!looseBow&&wt<1){
    root.updateMatrixWorld(true)
    const hand=b.WristL.getWorldQuaternion(Q()).multiply(Q(PI/2))
    b.Bow.position.copy(root.worldToLocal(GRIP.clone().applyQuaternion(hand).add(b.WristL.getWorldPosition(V()))))
    b.Bow.quaternion.copy(rel(root.getWorldQuaternion(Q()),hand))
    if(aim&&!carried&&!a.departed){
     b.Arrow.position.copy(nockOffset(a.draw)).applyQuaternion(b.Bow.quaternion).add(b.Bow.position)
     b.Arrow.quaternion.copy(b.Bow.quaternion)
    }
   }
   this.motion.setOpacity(wt)
   if(wt>=1)this.blend=null
  }else this.motion.setOpacity(1)
  // Corrective joints are a function of the final blended pose.
  dress(b,action==='death'?min(t,.49)*duration:tm)
  if(action==='death'){
    const settle=g(.53,.677,t)
    b.Tassel.position.z-=.009*settle
    b.Token.position.z-=.009*settle
    b.Fringe.rotation.x+=.115*settle
  }
  root.updateMatrixWorld(true)
  setBow(b,aim?a.draw:0)
  root.updateMatrixWorld(true)
  const gaze=this.setGaze(p.gazeTarget!=null?this.gazeForTarget(p.gazeTarget):
    (p.gaze==='auto'?F.gaze:p.gaze))
  this.info={gaze,phase:t,draw:aim?a.draw:0,departed:a.departed,aim,lift:amp,action,feet:F.feet}
  this.shaft=this.arrow()
  for(const n of crossed){
    this.fired=true;this.lastCycle=n;this.shotIndex++
    const launch=(n===cycle&&a.departed&&this.launch)?this.launch:this.predictRelease({...p,clock:tm-(raw-n-relTime)*duration})
    const data={nock:launch.nock.clone(),tip:launch.tip.clone(),direction:launch.direction.clone(),index:this.shotIndex,action,progress:n+relTime,strength:sat(draw),speed:8+39*sat(draw)}
    this.onRelease(data)
  }
  return {...this.info,...this.shaft}
 }
 arrow(){
  const nock=this.b.Arrow.getWorldPosition(V()),direction=Z.clone().applyQuaternion(this.b.Arrow.getWorldQuaternion(Q())).normalize()
  return {nock,tip:nock.clone().addScaledVector(direction,LENGTH),direction}
 }
}
