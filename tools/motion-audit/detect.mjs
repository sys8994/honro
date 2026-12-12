// Pop detection over a 60 Hz series of points.
//
// A viewer reads a motion as popping when a point moves in a way no body
// can: it jumps out and straight back (a bad key, two clips fighting, a
// state flickering), it freezes for a frame between two moving ones, or it
// accelerates harder than that part of a body can. A foot planting or a
// hand stopping on a staff is a sharp change too, but it ends at rest, and
// is not a pop.
export const displayRate=60;
const frameSq=displayRate*displayRate;

// Peak acceleration a body part can plausibly show, in m/s². Beyond this a
// single display frame reads as a snap however the motion is shaped.
export const reach=Object.freeze({core:60,limb:160,end:260,tip:420});
export function regionOf(name){
  if(/^(Root|root|pelvis|spine|neck|head|clavicle)/.test(name))return 'core';
  if(/^(upperarm|lowerarm|thigh|calf)/.test(name))return 'limb';
  if(/^(hand|foot|ball)/.test(name))return 'end';
  return 'tip';
}

const length=v=>Math.hypot(v.x,v.y,v.z);
const minus=(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;

// points: one {x,y,z} per display frame, in metres for a 1.7 m body.
// Returns every frame that pops, with its shape.
export function popsIn(points,{region='limb',floor=.012,ratio=4,window=12,guard=2,quiet=.002}={}){
  const n=points.length,v=[],accel=new Array(n).fill(0);
  for(let i=1;i<n;i++)v[i]=minus(points[i],points[i-1]);
  for(let i=1;i<n-1;i++)accel[i]=length(minus(v[i+1],v[i]));
  const cap=reach[region]/frameSq,pops=[];
  for(let i=1;i<n-1;i++){
    const a=accel[i];
    if(a<floor)continue;
    let sum=0,count=0;
    for(let j=Math.max(1,i-window);j<=Math.min(n-2,i+window);j++)if(Math.abs(j-i)>guard){sum+=accel[j];count++;}
    const level=Math.max(count?sum/count:0,quiet),before=length(v[i]),after=length(v[i+1]);
    const reverses=dot(v[i],v[i+1])<-.3*before*after&&Math.min(before,after)>floor*.35;
    // Coming to rest or starting from rest: one side of the frame is still,
    // and stays still for the next frames.
    const still=side=>{
      for(let k=0;k<3;k++){const j=side<0?i-k:i+1+k;if(j<1||j>=n)break;if(length(v[j])>Math.max(before,after)*.2)return false;}
      return true;
    };
    const settles=!reverses&&(still(1)||still(-1));
    const shape=a>cap?'snap':reverses?'reversal':settles?'contact':'kink';
    if(shape==='snap'||shape==='reversal'?a>ratio*.6*level:shape==='kink'&&a>ratio*2*level)
      pops.push({frame:i,accel:a,level,score:a/level,shape,ms2:a*frameSq});
  }
  return {accel,pops};
}
