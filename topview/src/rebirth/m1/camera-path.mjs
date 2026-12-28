import {THREE} from '../../../characters/world-api.mjs';

// One eased camera move through authored keys. Keys are map metres, z up:
// {at: seconds, eye: [x,y,z], target: [x,y,z], fov}. The move starts and ends
// at rest, passes every key without stopping, and never comes nearer to the
// ground than its clearance.
const {clamp,smoothstep}=THREE.MathUtils;
const channels=({eye,target,fov})=>[...eye,...target,fov];

export function createCameraPath({keys,height=()=>-Infinity,clearance=1.4,settle=.8,samples=160}){
  if(keys.length<2||keys.some((key,i)=>i&&!(key.at>keys[i-1].at)))throw Error('Camera keys need rising times');
  const times=keys.map(key=>key.at-keys[0].at),rows=keys.map(channels),seconds=times.at(-1);
  // Speed at a key is the time-weighted average of the spans on either side;
  // it is limited there, so a slow span is never overshot by a fast one.
  const speeds=rows.map((row,i)=>row.map((_,c)=>{
    if(!i||i===rows.length-1)return 0;
    const before=(rows[i][c]-rows[i-1][c])/(times[i]-times[i-1]),after=(rows[i+1][c]-rows[i][c])/(times[i+1]-times[i]);
    if(before*after<=0)return 0;
    const a=times[i+1]-times[i],b=times[i]-times[i-1],mean=(before*a+after*b)/(a+b);
    return Math.sign(mean)*Math.min(Math.abs(mean),3*Math.min(Math.abs(before),Math.abs(after)));
  }));
  function at(t){
    let i=1;
    while(i<times.length-1&&t>times[i])i++;
    const span=times[i]-times[i-1],u=clamp((t-times[i-1])/span,0,1),v=1-u;
    const a=v*v*(1+2*u),b=u*v*v*span,c=u*u*(3-2*u),d=-u*u*v*span;
    return rows[i].map((value,k)=>rows[i-1][k]*a+speeds[i-1][k]*b+value*c+speeds[i][k]*d);
  }
  // Rises over ground are widened, then smoothed by the same width: the eye
  // lifts before a ridge arrives and the corrected path has no corner.
  const step=seconds/samples,reach=Math.max(1,Math.round(.9/step));
  const required=Array.from({length:samples+1},(_,i)=>{
    const t=i*step,[x,y,z]=at(t),ends=Math.min(smoothstep(t,0,settle),1-smoothstep(t,seconds-settle,seconds));
    const room=typeof clearance==='function'?clearance(t/seconds):clearance;
    return Math.max(0,height(x,y)+room-z)*ends;
  });
  const window=(row,pick)=>row.map((_,i)=>pick(row.slice(Math.max(0,i-reach),i+reach+1)));
  const mean=part=>part.reduce((sum,value)=>sum+value,0)/part.length;
  const wide=window(required,part=>Math.max(...part));
  const lifts=window(wide,mean);
  // The authored first and last frames stay exact.
  const lift=t=>{
    const n=clamp(t/step,0,samples),i=Math.min(samples-1,Math.floor(n)),value=lifts[i]+(lifts[i+1]-lifts[i])*(n-i);
    return value*smoothstep(t,0,settle)*(1-smoothstep(t,seconds-settle,seconds));
  };
  return {
    seconds,
    sample(time,out={eye:new THREE.Vector3(),target:new THREE.Vector3(),fov:40}){
      const t=clamp(time,0,seconds),[x,y,z,tx,ty,tz,fov]=at(t);
      out.eye.set(x,z+lift(t),y);out.target.set(tx,tz,ty);out.fov=fov;
      return out;
    },
  };
}

// Turn a level lens at `eye` until `at` lands on that place of the screen.
export function frameShot(camera,eye,at,[nx,ny],half,aspect){
  const dx=at.x-eye.x,dy=at.y-eye.y,dz=at.z-eye.z,far=Math.hypot(dx,dy,dz)||1;
  const rx=nx*half*aspect,ry=ny*half,size=Math.hypot(rx,ry,1);
  const pitch=Math.asin(clamp(dy/far*size/Math.hypot(ry,1),-1,1))-Math.atan2(ry,1);
  const back=ry*Math.sin(pitch)-Math.cos(pitch),yaw=Math.atan2(dx,dz)-Math.atan2(rx,back);
  camera.position.copy(eye);camera.quaternion.setFromEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));
  camera.fov=Math.atan(half)*360/Math.PI;
}
