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
// Archery clips stay as they are: their draw contacts are sampled for the
// launch table (sample_seolo_launch.mjs) and the aim pose sets the chest.
import {THREE} from '../../../topview/characters/world-api.mjs';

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
    if(spec.keep.has(clip.name)||!clip.tracks.length||(only&&!only.includes(clip.name)))continue;
    for(const {bone,turn} of turns){
      const name=`${bone.name}.quaternion`;
      let track=clip.tracks.find(t=>t.name===name);
      if(!track){
        track=new THREE.QuaternionKeyframeTrack(name,[0],bone.quaternion.toArray());
        clip.tracks.push(track);
      }
      track.values=track.values.slice();
      for(let i=0;i<track.values.length;i+=4)q.fromArray(track.values,i).premultiply(turn).normalize().toArray(track.values,i);
    }
  }
  skinned[0].skeleton.pose();
}
