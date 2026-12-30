// Standing posture: a constant flex of the spine and neck added to every
// clip a hero stands in, before the limbs are solved. Angles are degrees
// about the body's own left-right axis (as the rest pose holds it), forward
// positive, each joint turning everything above it.
//
// Seolo (2026-12-16 user report: hunched, neck thrust forward, worst from
// the side and back). The source spine leaned back from the hips (lumbar
// −4°, chest −8°) and the neck rose forward out of it with the chin up 7°:
// a sway-back with a forward head. The layer straightens the lumbar and
// chest, sets the lower neck back over the shoulders and levels the chin
// (chin up 7° → 2°), keeping the ear over the shoulder and ankle.
// The spine is turned before the limbs are solved (hands and bow follow the
// chest); the neck and head after, since a head score re-splits the neck.
// The old -8/+10 pair sets the target gaze only. Split that target
// through the cervical chain below. Archery keeps its chest and contacts.
import {THREE} from '../../../topview/characters/world-api.mjs';

import {setTrack} from './compose.mjs';

// Solve in the chest frame. The bind axes of neck_01 and head differ;
// averaging their local Euler values would tilt the eyes and the bow sight.
function cervical(clip,rig){
  const neck=rig.getObjectByName('neck_01'),head=rig.getObjectByName('head');
  const tracks=[neck,head].map(b=>clip.tracks.find(t=>t.name===b.name+'.quaternion'));
  const times=[...new Set(tracks.flatMap(t=>Array.from(t.times)))].sort((a,b)=>a-b);
  const [lower,upper]=tracks.map(t=>t.createInterpolant());
  const rest=neck.quaternion.clone().multiply(head.quaternion).invert();
  const nKeys=[],hKeys=[];
  for(const t of times){
    const n=new THREE.Quaternion().fromArray(lower.evaluate(t));
    const gaze=n.clone().multiply(new THREE.Quaternion().fromArray(upper.evaluate(t))).normalize();
    const bend=gaze.clone().multiply(rest);
    // Let the base carry most of a nod. Keep a small part of the captured
    // lead/lag, but no rigid lower segment or counter-bend at the skull.
    const low=new THREE.Quaternion().slerp(bend,.58).multiply(neck.quaternion).slerp(n,.18).normalize();
    nKeys.push(...low.toArray());
    hKeys.push(...low.invert().multiply(gaze).normalize().toArray());
  }
  setTrack(clip,neck.name,'quaternion',times,nKeys);
  setTrack(clip,head.name,'quaternion',times,hKeys);
}

export const postures={
  seolo:{body:{spine_01:6,spine_03:-3},head:{neck_01:-8,head:10},
    keep:new Set(['Draw','Hold','Release','Recover','Cancel','Death'])}
};

export function posture(kind,rig,clips,only=null,part='body'){
  const spec=postures[kind];
  if(!spec?.[part])return;
  const skinned=[];rig.traverse(o=>{if(o.isSkinnedMesh)skinned.push(o);});
  skinned[0].skeleton.pose();
  rig.updateWorldMatrix(true,true);
  const lateral=new THREE.Vector3(1,0,0).applyQuaternion(rig.getWorldQuaternion(new THREE.Quaternion()));
  const turns=Object.entries(spec[part]).map(([name,degrees])=>{
    const bone=rig.getObjectByName(name);
    if(!bone)throw Error(`No ${name} in ${kind}`);
    const axis=lateral.clone().applyQuaternion(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
    return {bone,turn:new THREE.Quaternion().setFromAxisAngle(axis,degrees*Math.PI/180)};
  });
  const q=new THREE.Quaternion();
  for(const clip of clips.values()){
    if(!clip.tracks.length||(only&&!only.includes(clip.name)))continue;
    if(!spec.keep.has(clip.name))for(const {bone,turn} of turns){
      const name=`${bone.name}.quaternion`;
      let track=clip.tracks.find(t=>t.name===name);
      if(!track){
        track=new THREE.QuaternionKeyframeTrack(name,[0],bone.quaternion.toArray());
        clip.tracks.push(track);
      }
      track.values=track.values.slice();
      for(let i=0;i<track.values.length;i+=4)q.fromArray(track.values,i).premultiply(turn).normalize().toArray(track.values,i);
    }
    if(kind==='seolo'&&part==='head'&&clip.name!=='Death')cervical(clip,rig);
  }
  skinned[0].skeleton.pose();
}

// A leap recorded in trousers throws the knees wide. Under a long robe that
// pulls the front panels apart into a dome: the knees come together, and the
// raised one drops a little. Shares are of the angle away from straight down.
export const robes={damheo:{wide:.3,high:.72},sodan:{wide:.35,high:.85}};
export function closeKnees(kind,rig,clips){
  const share=robes[kind];
  if(!share)return;
  const down=new THREE.Vector3(),want=new THREE.Vector3(),turn=new THREE.Quaternion(),frame=new THREE.Quaternion();
  for(const name of ['JumpStart','AirLoop','Fall']){
    const clip=clips.get(name);
    if(!clip)continue;
    const mixer=new THREE.AnimationMixer(rig);mixer.clipAction(clip).play();
    const made=['l','r'].map(s=>({thigh:rig.getObjectByName('thigh_'+s),calf:rig.getObjectByName('calf_'+s)})).map(leg=>({...leg,
      track:clip.tracks.find(t=>t.name===leg.thigh.name+'.quaternion')})).filter(leg=>leg.track);
    const next=made.map(({track})=>track.values.slice());
    for(const [k,{thigh,calf,track}] of made.entries())for(const [i,time] of track.times.entries()){
      mixer.setTime(Math.min(time,clip.duration*.9999));rig.updateMatrixWorld(true);
      calf.getWorldPosition(down).sub(thigh.getWorldPosition(want)).normalize();
      const side=Math.asin(down.x),lift=Math.atan2(down.z,-down.y),spread=Math.abs(side)>.06?Math.sign(side)*(.06+(Math.abs(side)-.06)*share.wide):side;
      const raised=lift>.44?.44+(lift-.44)*share.high:lift;
      want.set(Math.sin(spread),-Math.cos(spread)*Math.cos(raised),Math.cos(spread)*Math.sin(raised));
      thigh.parent.getWorldQuaternion(frame);
      turn.setFromUnitVectors(down,want).multiply(frame).premultiply(frame.clone().invert());
      new THREE.Quaternion().fromArray(track.values,i*4).premultiply(turn).normalize().toArray(next[k],i*4);
    }
    mixer.stopAllAction();
    for(const [k,{track}] of made.entries())track.values=next[k];
  }
}
