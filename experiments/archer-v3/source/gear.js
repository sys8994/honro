import {Quaternion,Vector3,Euler,MathUtils} from 'three'

const digits=['Index','Middle','Ring','Little','Thumb']
const D=Math.PI/180
const X=new Vector3(1,0,0)
const baseRot=new Quaternion().setFromAxisAngle(X,Math.PI/2)
const inverseBase=baseRot.clone().invert()
const rotA=new Quaternion(), rotB=new Quaternion(), prev=new Quaternion(), cur=new Quaternion(), order=new Euler()
// Yaw (inward flexion), then lift. Absolute phalanx directions in the palm
// frame let us clear the nock with the forefinger while rolling the thumb.
const relax=[[13,34,46,4],[19,43,57,1],[24,51,69,-2],[30,59,80,-6],[19,20,26,38,21,10]]
const grip=[[75,146,179,-2.9],[83,152,199,-.85],[76,147,185,1.4],[54,126,145,3.4],[36,84,39,35,-3,-23]]
const point=[[2,5,7,3],[81,159,220],[78,164,224],[73,155,213],[73,63,21,18,-3,-13]]
const poseSet={
  relax,grip,point,
  open:[[1,4,8,10],[3,9,14,2],[5,13,18,-5],[9,18,23,-13],[29,14,9,53,40,28]],
  release:[[-4,4,14,12],[6,22,32,4],[10,26,41,-4],[21,40,56,-13],[24,10,7,44,27,19]],
  fist:[[84,162,224],[87,173,231],[85,175,235],[81,159,228],[75,50,12,14,-7,-18]],
  hook:[[65,137,176,25,-6,-37],[64,129,159,10,5,2.6],[66,139,178,-2],[53,117,168,-6],[14.4,71,100,28,9,-25]],
  beckon:[[33,111,163,4],[37,113,166,1],[41,118,165,-1],[46,118,170,-6],[34,53,74,39,13,3]],
  eat:[[42,101,148,20,12,-21],[52,102,141,-2],[49,91,132,-5],[43,89,130,-8],[24,54,32,13,-5,9]]
}
function phalanx(q,angles,k,s){
  return q.setFromEuler(order.set(-(angles[k+3]??angles[3]??0)*D,-s*angles[k]*D,0,'YXZ'))
}
export function setHand(b,s,pose='relax',amount=1){
  const p=poseSet[pose]||relax, suffix=s>0?'L':'R'
  amount=MathUtils.clamp(amount,0,1)
  for(let i=0;i<5;i++){
    prev.identity()
    for(let k=0;k<3;k++){
      phalanx(rotA,relax[i],k,s);phalanx(rotB,p[i],k,s)
      cur.copy(rotA).slerp(rotB,amount)
      const bone=b[digits[i]+(k+1)+suffix]
      bone.quaternion.copy(baseRot).multiply(prev.invert()).multiply(cur).multiply(inverseBase)
      prev.copy(cur)
    }
  }
}

// The limb's chord length is held fixed. Integrate the section rotations,
// then find the bend satisfying the two halves of the served bowstring.
const limbY=[.090,.129,.175,.220,.278,.340,.400,.460,.516,.555,.589,.625,.658]
const limbZ=[.000,.008,.021,.024,.020,.006,-.026,-.090,-.126,-.145,-.154,-.156,-.138]
const flex=[0,.05,.20,.43,.64,.80,.94,1,1,1,1,1,1]
const anchors=[new Vector3(.019,.611,0),new Vector3(.019,-.639,0)]
const tip=new Vector3(), axis=new Vector3(), zero=new Vector3(), strand=new Vector3()
const cap=new Quaternion()
function integrate(B,side,amount){
  const tag=side>0?'BowU':'BowD'
  let y=.09,z=0
  for(let i=0;i<=12;i++){
    const a=amount*flex[i],c=Math.cos(a),s=Math.sin(a)
    if(i){
      const dy=limbY[i]-limbY[i-1],dz=limbZ[i]-limbZ[i-1]
      y+=dy*c+dz*s
      z+=dz*c-dy*s
    }
    if(B){
      const joint=B[tag+i]
      joint.position.set(0,.041+side*y,z)
      joint.quaternion.setFromAxisAngle(X,-side*amount*.5*(flex[i]+(flex[i+1]??1)))
    }
    if(i===11)tip.set(0,.041+side*(y-.009*s),z-.009*c)
  }
}
export function setBow(b,draw=0,deflect=0){
  draw=MathUtils.clamp(draw,0,1)
  zero.set(-.019,.055,-.165-.570*draw+deflect)
  for(let id=0;id<2;id++){
    const side=id===0?1:-1,rest=anchors[id],len2=rest.lengthSq()
    let low=0,high=.8
    if(draw!==0||deflect!==0){
      for(let j=0;j<15;j++){
        const k=(low+high)*.5
        integrate(null,side,k)
        if(tip.distanceToSquared(zero)>len2)low=k
        else high=k
      }
    }
    integrate(b,side,low)
    const cord=b[id===0?'StringU':'StringD']
    cord.position.copy(zero)
    axis.copy(rest).normalize()
    strand.subVectors(tip,zero).normalize()
    cord.quaternion.setFromUnitVectors(axis,strand)
  }
  // Gravity keeps the pendant upright. Near a surface let it lie along it.
  const silk=b.Silk
  silk.parent.getWorldQuaternion(cap).invert()
  const height=silk.getWorldPosition(strand).y
  if(height<.224){
    const a=-Math.acos(MathUtils.clamp((height-.015)/.209,0,1))
    cap.multiply(cur.setFromAxisAngle(X,a))
  }
  silk.quaternion.copy(cap)
}

// Grasp specific to the over-shoulder extraction. The index and thumb
// accommodate a rotating shaft. Once seated, the standard hook is reused.
// Each row is a pose key: 5 digits × (3 yaw, 3 lift) degrees followed by
// the small wrist rotation vector in hundredths of a radian.
const liftKeys=[
  [65.4,140.1,177.5,31.3,-6.4,-36.7,68.8,129.0,159.2,0.2,4.9,2.6,65.9,139.4,178.0,-1.9,-2.1,-2.0,53.1,116.7,168.0,-5.9,-6.0,-6.0,-4.7,94.9,107.1,24.7,0.4,-27.2,8.1,-2.2,0.4],
  [64.8,138.2,176.8,32.8,-6.3,-36.7,68.9,129.0,159.2,-0.2,4.9,2.6,65.9,139.0,177.9,-1.8,-2.1,-2.0,53.1,116.8,168.0,-5.9,-6.0,-6.0,-6.9,97.2,108.9,25.9,1.4,-27.5,6.3,-3.0,1.2],
  [64.3,136.3,176.1,34.4,-6.2,-36.8,68.9,129.0,159.1,-0.3,5.0,2.6,65.8,138.7,177.8,-1.8,-2.0,-2.0,53.0,116.9,168.0,-6.0,-6.0,-6.0,-8.9,99.1,110.9,27.3,2.8,-27.7,3.9,-3.9,2.2],
  [63.6,134.7,175.5,36.2,-6.2,-36.8,68.2,128.9,159.1,0.8,5.1,2.6,65.7,138.1,177.7,-1.7,-1.8,-2.0,52.8,116.9,168.1,-6.0,-6.0,-6.0,-10.0,100.1,112.7,29.0,4.6,-27.9,0.3,-5.1,3.4],
  [62.6,133.2,174.9,38.0,-6.3,-36.7,67.2,128.7,159.1,2.7,5.2,2.6,65.5,137.2,177.6,-1.6,-1.6,-1.9,52.6,117.1,168.1,-6.1,-6.1,-6.0,-10.2,100.2,114.0,30.5,6.3,-28.0,-4.0,-6.5,4.6],
  [61.0,131.8,174.5,39.3,-6.4,-36.5,65.9,128.4,159.1,4.8,5.4,2.6,65.2,135.9,177.4,-1.5,-1.4,-1.9,52.4,117.3,168.2,-6.3,-6.2,-6.0,-8.1,98.0,113.4,31.4,7.5,-27.9,-7.9,-8.2,5.6],
  [58.6,130.7,174.3,39.2,-6.5,-36.2,64.5,127.9,159.1,6.8,5.7,2.6,65.0,133.9,177.1,-1.4,-1.0,-1.8,52.0,117.6,168.3,-6.5,-6.3,-6.0,-4.0,94.2,111.1,31.2,7.5,-28.0,-10.2,-9.9,6.1],
  [55.1,130.4,174.3,35.3,-6.4,-35.7,62.9,127.1,159.1,8.6,6.2,2.6,64.8,131.2,176.7,-1.3,-0.4,-1.7,51.3,118.1,168.5,-6.7,-6.5,-6.1,0.6,90.5,108.3,30.7,7.1,-28.2,-9.4,-11.1,6.1],
  [50.1,131.8,174.9,23.4,-6.2,-35.0,61.0,126.0,159.1,10.2,6.8,2.6,64.7,127.5,176.1,-1.4,0.3,-1.6,50.5,118.6,168.7,-7.1,-6.7,-6.2,5.1,88.4,105.8,30.9,7.2,-27.9,-2.2,-10.1,4.8],
  [50.8,136.3,176.6,19.5,-5.8,-34.1,58.7,124.4,159.1,11.7,7.7,2.6,64.8,123.1,175.4,-1.6,1.1,-1.5,49.5,119.4,169.0,-7.5,-7.0,-6.2,9.2,87.8,103.9,31.2,7.4,-27.4,0.7,-8.3,3.9],
  [53.5,140.0,178.0,19.2,-5.4,-33.7,56.0,122.3,159.1,12.9,8.8,2.6,65.5,118.2,174.6,-2.3,2.0,-1.3,48.3,120.2,169.3,-8.0,-7.3,-6.3,13.1,87.4,102.5,30.6,7.3,-26.9,1.9,-6.4,2.9],
  [56.5,141.6,178.5,20.3,-5.3,-33.9,52.8,119.8,159.1,13.7,10.0,2.6,67.0,113.8,173.8,-3.6,2.7,-1.1,47.3,121.0,169.6,-8.4,-7.6,-6.4,16.5,86.7,101.5,29.0,6.7,-26.4,2.7,-4.7,1.6],
  [59.1,141.5,178.4,22.1,-5.0,-34.3,49.5,117.0,159.1,13.7,11.2,2.6,70.0,111.8,173.4,-6.0,2.9,-1.0,46.6,121.5,169.7,-8.7,-7.7,-6.4,19.3,85.7,100.9,26.7,5.8,-26.0,4.0,-3.5,0.1],
  [61.2,140.6,177.9,24.1,-4.8,-34.9,46.7,114.6,159.1,12.4,11.9,2.6,75.4,115.6,173.8,-10.1,1.9,-1.1,47.2,121.0,169.6,-8.4,-7.6,-6.4,21.3,84.5,100.5,24.3,4.8,-25.7,6.2,-2.9,-1.8],
  [62.7,139.6,177.3,26.3,-4.4,-35.4,46.1,113.6,159.1,8.7,11.5,2.6,76.6,120.6,174.6,-10.9,0.8,-1.3,48.3,120.3,169.3,-8.0,-7.3,-6.3,22.6,83.2,100.3,22.2,4.1,-25.5,7.6,-2.3,-3.1],
  [63.7,138.8,176.9,28.5,-4.1,-35.8,50.2,116.1,159.1,1.0,8.6,2.6,75.8,125.4,175.4,-10.1,-0.0,-1.4,49.4,119.4,169.0,-7.5,-7.0,-6.2,22.8,81.5,100.1,21.4,4.1,-25.3,9.8,-1.5,-4.2],
  [64.3,138.3,176.6,30.6,-3.8,-36.2,53.9,119.0,159.1,-1.6,6.8,2.6,74.1,129.5,176.1,-8.6,-0.7,-1.6,50.4,118.7,168.7,-7.1,-6.7,-6.2,22.0,79.3,100.0,22.1,4.8,-25.1,8.8,-0.9,-4.0],
  [64.7,137.9,176.4,32.4,-3.5,-36.5,57.1,121.7,159.1,-1.4,5.6,2.6,72.3,132.7,176.7,-7.1,-1.2,-1.7,51.3,118.1,168.5,-6.7,-6.5,-6.1,21.5,78.0,99.9,23.2,5.6,-25.0,6.5,-0.2,-3.2],
  [65.0,137.5,176.2,33.0,-3.5,-36.7,59.5,123.9,159.1,-0.2,4.9,2.6,70.6,135.2,177.1,-5.7,-1.6,-1.8,51.9,117.6,168.3,-6.5,-6.3,-6.1,21.2,77.0,99.8,24.4,6.4,-24.9,4.1,0.5,-2.4],
  [65.2,137.3,176.1,32.8,-3.7,-36.9,61.5,125.8,159.1,1.5,4.5,2.6,69.2,137.2,177.5,-4.5,-1.8,-1.9,52.4,117.3,168.2,-6.2,-6.2,-6.0,20.7,76.1,99.7,25.5,7.1,-24.7,2.1,1.0,-1.6],
  [65.3,137.1,176.0,32.4,-3.9,-37.0,63.2,127.4,159.1,3.1,4.1,2.6,67.9,138.8,177.8,-3.4,-2.0,-2.0,52.9,117.0,168.1,-6.1,-6.0,-6.0,20.0,75.0,99.5,26.4,7.8,-24.6,0.4,1.4,-1.0]
]
export function setRetrieve(b,reach){
  if(reach<.25||reach>=.995)return
  const sample=MathUtils.clamp((reach-.3235294)*34,0,liftKeys.length-1)
  const a=liftKeys[Math.floor(sample)],c=liftKeys[Math.ceil(sample)],t=sample%1
  const ease=(a,b,x)=>MathUtils.smoothstep(x,a,b)
  const w=ease(.25,.32,reach)*(1-ease(.89,.995,reach))
  const turn=j=>(a[j]*(1-t)+c[j]*t)*.01*w
  axis.set(turn(30),turn(31),turn(32))
  const angle=axis.length()
  if(angle>1e-8){
    cur.setFromAxisAngle(axis.normalize(),angle)
    b.WristR.quaternion.multiply(baseRot).multiply(cur).multiply(inverseBase)
  }
  for(let i=0;i<5;i++){
    prev.identity()
    for(let k=0;k<3;k++){
      const j=6*i+k
      const flex=(a[j]*(1-t)+c[j]*t)*D, rise=(a[j+3]*(1-t)+c[j+3]*t)*D
      cur.setFromEuler(order.set(-rise,flex,0,'YXZ'))
      rotA.copy(baseRot).multiply(prev.invert()).multiply(cur).multiply(inverseBase)
      b[digits[i]+(k+1)+'R'].quaternion.slerp(rotA,w)
      prev.copy(cur)
    }
  }
}
