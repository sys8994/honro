// Prints what a clip does in the terms a score is written in:
//   node tools/character-pipeline/motion-p0/probe.mjs <kind> <Clip> [steps] [--solve]
import {THREE} from '../../../topview/characters/world-api.mjs';
import {manifest} from '../../motion-audit/clips.mjs';
import {loadSource,bakeHero} from './bake.mjs';
import {limbs} from './solve.mjs';
import {poser} from './compose.mjs';

const [kind,name,count='8']=process.argv.slice(2).filter(a=>!a.startsWith('--'));
// Without --solve: the source clip the score is written against; with it: the baked result.
const {model}=process.argv.includes('--solve')?await bakeHero(kind,manifest,[name]):await loadSource(kind,manifest);
const rig=model.scene,clip=model.clips.get(name);
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion(),deg=180/Math.PI;
const node=n=>rig.getObjectByName(n);
rig.updateWorldMatrix(true,true);
const arm=limbs(rig).find(l=>l.kind==='arm'),unit=arm.lengths[0]+arm.lengths[1];
const rest={};for(const n of ['pelvis','spine_03','head'])rest[n]=node(n).getWorldQuaternion(Q());
const pose=poser(rig,clip),f=x=>x.toFixed(2).padStart(6),a=x=>x.toFixed(0).padStart(4);
// Forward pitch, yaw and side roll of a bone against its bind pose, in world axes.
const tilt=n=>{
  const d=node(n).getWorldQuaternion(Q()).multiply(rest[n].clone().invert());
  const up=new THREE.Vector3(0,1,0).applyQuaternion(d),fwd=new THREE.Vector3(0,0,1).applyQuaternion(d);
  return [Math.atan2(up.z,up.y)*deg,Math.atan2(fwd.x,fwd.z)*deg,Math.atan2(up.x,up.y)*deg];
};
console.log(`${kind} ${name} ${clip.duration.toFixed(2)}s  arm=${unit.toFixed(3)}m`);
console.log('phase | pelvis y  pitch yaw roll | chest pitch yaw roll | head pitch | hand_l out up fwd (chest) world xyz | hand_r out up fwd  world xyz');
for(let i=0;i<=+count;i++){
  const phase=i/+count;pose.at(phase*clip.duration);
  const chestInv=node('spine_03').getWorldQuaternion(Q()).multiply(rest.spine_03.clone().invert()).invert();
  const hand=s=>{
    const w=node('hand_'+s).getWorldPosition(V()),rel=w.clone().sub(node('upperarm_'+s).getWorldPosition(V())).applyQuaternion(chestInv).divideScalar(unit);
    return `${f(rel.x*(s==='l'?1:-1))}${f(rel.y)}${f(rel.z)} |${f(w.x)}${f(w.y)}${f(w.z)}`;
  };
  console.log(`${phase.toFixed(2)}  | ${f(node('pelvis').getWorldPosition(V()).y)} ${tilt('pelvis').map(a).join('')} | ${tilt('spine_03').map(a).join('')} | ${a(tilt('head')[0])} | ${hand('l')} | ${hand('r')}`);
}
pose.done();
