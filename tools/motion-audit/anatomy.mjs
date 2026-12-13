// Anatomical audit: can a body do what the clip (or the game's composed
// pose) asks of its arms and legs? A pop audit only sees a joint that
// jumps; a wrist turned half a turn and held, or an elbow hinge lying
// sideways in the upper arm, moves smoothly and passes it.
//
// Measured per display frame on the real bone chain, from the bend plane
// of the limb (not from a quaternion delta):
//   shoulderTurn / hipTurn  axial turn of the humerus / femur against the
//                           neutral carried from the hanging limb
//   forearmTurn             pronation / supination the hand asks beyond the elbow hinge
//   wristFlex, wristSide    wrist flexion and deviation
//   footYaw                 foot against the shin's bend plane
//   elbowFold / kneeFold    flexion past what flesh allows
// Limits and their calibration are in tools/character-pipeline/motion-p0/solve.mjs
// (`ranges`). A finding is an excess over a hard limit above `tolerance`.
import {THREE} from '../../topview/characters/world-api.mjs';
import {limbs,strain} from '../character-pipeline/motion-p0/solve.mjs';
import {violations} from '../character-pipeline/motion-p0/clip.mjs';
import {loadActor,manifest} from './clips.mjs';
import {displayRate} from './detect.mjs';

// Degrees: the motion solver's 5° grid refined to 1°, plus key interpolation.
export const tolerance=3;
export const heroKinds=Object.keys(manifest).filter(kind=>manifest[kind].motion);

// Limb descriptors come from the bind pose; `measure` reads any rig with the same bone names.
export function limbProbe(restRig){
  const chains=limbs(restRig).map(limb=>({limb,names:limb.bones.map(bone=>bone.name),base:limb.base.name}));
  const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
  return (rig,root=null)=>{
    const inverse=root?root.matrixWorld.clone().invert():null,turn=root?root.getWorldQuaternion(Q()).invert():null;
    const at=name=>{const p=rig.getObjectByName(name).getWorldPosition(V());return inverse?p.applyMatrix4(inverse):p;};
    const facing=name=>{const q=rig.getObjectByName(name).getWorldQuaternion(Q());return turn?turn.clone().multiply(q):q;};
    return chains.map(({limb,names,base})=>{
      const s=strain(limb,facing(base),at(names[0]),at(names[1]),at(names[2]),facing(names[2]));
      return {limb:`${limb.kind}_${limb.side}`,excess:violations(limb,s)};
    });
  };
}

// Merges per-frame excesses into one finding per (limb, joint) run.
function collect(rows,describe){
  const worst=new Map();
  rows.forEach((row,frame)=>{
    if(!row)return;
    for(const {limb,excess} of row.measured)for(const [joint,over] of Object.entries(excess)){
      if(over<=tolerance)continue;
      const key=describe(row)+'|'+limb+'|'+joint,item=worst.get(key);
      if(!item)worst.set(key,{...row.tag,limb,joint,over,phase:row.phase,frames:1});
      else{item.frames++;if(over>item.over){item.over=over;item.phase=row.phase;}}
    }
  });
  return [...worst.values()];
}

export async function clipAnatomy(kinds=heroKinds){
  const out=[];
  for(const kind of kinds){
    const model=await loadActor(kind),rig=model.scene,measure=limbProbe(rig);
    const mixer=new THREE.AnimationMixer(rig);
    for(const clip of model.animations){
      if(!clip.tracks.length)continue;
      const action=mixer.clipAction(clip);action.play();
      const frames=Math.max(2,Math.round(clip.duration*displayRate)),rows=[];
      for(let i=0;i<=frames;i++){
        const phase=Math.min(i/frames,.99999);
        mixer.setTime(phase*clip.duration);rig.updateWorldMatrix(true,true);
        rows.push({tag:{scope:'clip',kind,clip:clip.name},phase,measured:measure(rig)});
      }
      action.stop();mixer.uncacheAction(clip);
      out.push(...collect(rows,()=>clip.name));
    }
    mixer.uncacheRoot(rig);
  }
  return out;
}

// frames: runtime.mjs scenario frames carrying `anatomy` (see rig() there).
export function runtimeAnatomy(kind,scenario,frames){
  return collect(frames.map(f=>f&&f.anatomy&&{tag:{scope:'runtime',kind,scenario,skill:f.skill??null,clip:f.clip},phase:f.phase,measured:f.anatomy}),
    row=>`${row.tag.skill}|${row.tag.clip}`);
}

export const anatomyLine=f=>`${f.scope.padEnd(7)} ${f.kind.padEnd(10)} ${(f.scenario??'').padEnd(10)} ${(f.skill??'').padEnd(4)} `+
  `${String(f.clip).padEnd(13)} ${f.limb.padEnd(6)} ${f.joint.padEnd(12)} @${(f.phase??0).toFixed(3)} +${f.over.toFixed(0)}° over ${f.frames} frame${f.frames>1?'s':''}`;
