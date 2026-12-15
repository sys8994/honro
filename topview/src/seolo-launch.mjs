import {arrowShaftLength} from './world3d-vfx-scale.mjs';
export {arrowForm as seoloArrowForm} from './world3d-vfx-scale.mjs';
import {pitchDegrees,drawPowers,nockOffsets} from './seolo-launch-sockets.mjs';

// This phase is shared by source rig sampling, live charge and release.
export const seoloHoldPhase=.35;
export function seoloDrawPhase(draw){
  return .61+.39*draw;
}

// The socket table ends with the last Draw sample and the authored Hold.
// Interpolate the skeleton across that same interval, in both directions.
// Hold is the endpoint of this pose, not a second time-driven transition.
const lastDrawPhase=seoloDrawPhase(drawPowers.at(-2));
export function seoloDrawPose(phase){
  if(phase<=lastDrawPhase)return {poseClip:'Draw',posePhase:phase};
  return {poseClip:'Draw',posePhase:lastDrawPhase,
    blend:{name:'Hold',phase:seoloHoldPhase,amount:(phase-lastDrawPhase)/(1-lastDrawPhase)}};
}

export function seoloAimWeight(phase){
  const t=Math.max(0,Math.min(1,(phase-.29)/(.64-.29)));
  return t*t*(3-2*t);
}

function bracket(samples,value){
  if(value<=samples[0])return [0,0,0];
  for(let i=1;i<samples.length;i++){
    if(value<=samples[i])return [i-1,i,(value-samples[i-1])/(samples[i]-samples[i-1])];
  }
  const last=samples.length-1;
  return [last,last,0];
}

export function seoloLaunchPose({pitch,draw,form}){
  const [lo,hi,angle]=bracket(pitchDegrees,pitch);
  const [begin,end,charge]=bracket(drawPowers,draw);
  const mix=(a,b,t)=>a+(b-a)*t;
  const [side,up,forward]=nockOffsets[lo][begin].map((value,i)=>mix(
    mix(value,nockOffsets[lo][end][i],charge),
    mix(nockOffsets[hi][begin][i],nockOffsets[hi][end][i],charge),angle));
  return {side,up,forward,length:arrowShaftLength[form]};
}
