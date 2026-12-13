// Joint strain of every arm and leg over a clip as it stands.
import {THREE} from '../../../topview/characters/world-api.mjs';
import {limbs,strain,ranges} from './solve.mjs';
import {sampleTimes,poser} from './compose.mjs';

const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
// Per-frame strain of every limb as the clip stands.
export function clipStrain(rig,clip,chains=limbs(rig),times=sampleTimes(clip)){
  const pose=poser(rig,clip),rows=chains.map(()=>[]);
  for(const time of times){
    pose.at(time);
    chains.forEach((limb,i)=>{
      const [a,b,c]=limb.bones;
      rows[i].push(strain(limb,limb.base.getWorldQuaternion(Q()),a.getWorldPosition(V()),b.getWorldPosition(V()),
        c.getWorldPosition(V()),c.getWorldQuaternion(Q())));
    });
  }
  pose.done();
  return rows;
}

// How far past the hard limits a strain row is, in degrees, by joint.
export function violations(limb,s){
  const out={};
  const add=(name,value)=>{if(value>0)out[name]=value;};
  if(s.turn!==null&&s.bent>.08)add(limb.kind==='arm'?'shoulderTurn':'hipTurn',s.turn<s.range.hard[0]?s.range.hard[0]-s.turn:s.turn>s.range.hard[1]?s.turn-s.range.hard[1]:0);
  if(s.fold>limb.fold+6)add(limb.kind==='arm'?'elbowFold':'kneeFold',s.fold-limb.fold);
  if(s.back!==undefined)add('shoulderBack',s.back-s.backLimit);
  if(limb.kind==='arm'&&s.forearmTurn!==undefined){
    add('forearmTurn',Math.abs(s.forearmTurn)-ranges.forearmTurn.hard);
    add('wristFlex',Math.abs(s.wristFlex)-ranges.wristFlex.hard);
    add('wristSide',Math.abs(s.wristSide)-ranges.wristSide.hard);
  }
  if(limb.kind==='leg'&&s.footYaw!==undefined)add('footYaw',Math.abs(s.footYaw)-ranges.footYaw.hard);
  return out;
}

