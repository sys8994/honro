// Bake floor contact against the actual skin. A corpse already receives the
// original GLB's ground offset at playback; only the residual belongs here.
import {THREE} from '../../../topview/characters/world-api.mjs';
import {deathGroundOffset} from '../../../topview/src/actor-geometry.mjs';
import {compose,poser,setTrack} from './compose.mjs';

const turns=new Set(['Draw','WaveDraw','RushDraw','Spin','Recover','RecoverLeft','WaveRecover','RushRecover']);

// Roll onto the outside arm with the elbow folding forward. Leaving the
// casting arm straight made it act like a prop supporting the entire body.
const roll={
  hwigyeom:{l:[
    [.43,{at:[.54,-.65,.35],w:0,free:0}],
    [.58,{at:[.47,-.62,.36],w:.55,free:.8}],
    [.69,{at:[.22,-.59,.51],w:1,free:1}],
    [.84,{at:[.12,-.72,.39]}],
    [1,{at:[.12,-.8,.33]}]
  ]},
  seolo:{r:[
    [.43,{at:[.62,-.6,.36],w:0,free:0}],
    [.62,{at:[.53,-.58,.46],w:.55,free:.8}],
    [.77,{at:[.19,-.55,.56],w:1,free:1}],
    [.92,{at:[-.04,-.56,.59]}],
    [1,{at:[-.07,-.58,.59]}]
  ]}
};

// The vertices that hang free of the limb they are bound to, in the bind pose.
function hems(mesh){
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes,{bones,boneInverses}=mesh.skeleton;
  const at=bones.map((_,i)=>new THREE.Vector3().setFromMatrixPosition(boneInverses[i].clone().invert()));
  const next=bones.map(bone=>bones.findIndex(child=>child.parent===bone&&/^(calf|foot)_/.test(child.name)));
  const free=new Uint8Array(position.count),p=new THREE.Vector3(),q=new THREE.Vector3(),line=new THREE.Line3();
  for(let i=0;i<position.count;i++){
    let bone=0,most=-1;
    for(let k=0;k<4;k++)if(skinWeight.getComponent(i,k)>most){most=skinWeight.getComponent(i,k);bone=skinIndex.getComponent(i,k);}
    const name=bones[bone].name;
    if(!/^(pelvis|thigh_|calf_)/.test(name))continue;
    p.fromBufferAttribute(position,i).applyMatrix4(mesh.bindMatrix);
    if(name==='pelvis'){free[i]=at[bone].distanceTo(p)>.24?1:0;continue;}
    line.set(at[bone],at[next[bone]]).closestPointToPoint(p,true,q);
    free[i]=q.distanceTo(p)>(name.startsWith('thigh')?.115:.085)?1:0;
  }
  return free;
}

function fitSupport(kind,rig,clip){
  const death=clip.name==='Death';
  if(!death&&!(kind==='hwigyeom'&&turns.has(clip.name)))return;
  const arms=death&&roll[kind];
  if(arms){
    const fall=height=>[[.65,{add:[0,0,0]}],[.98,{add:[0,-height,0]}]];
    const score=kind==='seolo'?{
      arms:{...arms,l:[[.6,{w:0,free:0}],[.94,{w:1,free:1,at:[-.21,-.44,.78]}]]},
      carry:{Nock:'l'},spine:[[.63,{w:0}],[.98,{w:1,side:-18,lean:9}]],feet:{l:fall(.59)}
    }:{
      arms,spine:[[.68,{w:0}],[.96,{w:1,side:12,lean:8}]],feet:{l:fall(.27),r:fall(.26)}
    };
    compose(kind,rig,clip,score,{only:kind==='seolo'?['arm_l','arm_r','leg_l']:['arm_l','leg_l','leg_r']});
  }
  // The sword recovery and spin joins compress both legs below the floor.
  // Lift only those negative samples, keeping the authored contact keys.
  const pose=poser(rig,clip),root=rig.getObjectByName('Root'),meshes=[];
  const actor={partyKind:kind},v=new THREE.Vector3();
  rig.traverse(node=>{if(node.isMesh)meshes.push(node);});
  const staff=death&&kind==='damheo'&&rig.getObjectByName('Held');
  // He falls on his body. A coat's hem hangs below the folded legs, and
  // resting the fall on it carried him a hand's breadth over the ground.
  const cloth=new Map(meshes.map(mesh=>[mesh,death&&mesh.isSkinnedMesh?hems(mesh):null]));
  const times=[],positions=[],staffAt=[],correction=[],count=Math.ceil(clip.duration*60);
  for(let k=0;k<=count;k++){
    const phase=k/count,t=phase*clip.duration;
    pose.at(t);rig.updateMatrixWorld(true);
    let low=Infinity,staffLow=Infinity;
    for(const mesh of meshes){
      const detached=staff&&mesh.name.startsWith('Staff_');
      for(let i=0;i<mesh.geometry.attributes.position.count;i++){
        if(cloth.get(mesh)?.[i])continue;
        mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);
        if(detached)staffLow=Math.min(staffLow,v.y);
        else low=Math.min(low,v.y);
      }
    }
    const lift=death?deathGroundOffset(actor,phase):0;
    times.push(t);positions.push(root.position.clone());
    // The dropped staff settles independently. Its up direction is the
    // Root's local Z, and its ground contact must not lift the actor.
    if(staff){
      if(!Number.isFinite(staffLow))throw Error('No staff skin in Damheo rig');
      const p=staff.position;
      staffAt.push(p.x,p.y,p.z+(low-staffLow)*THREE.MathUtils.smoothstep(phase,.25,.4));
    }
    correction.push(death?-low-lift:Math.max(0,-low));
  }
  pose.done();
  // Ease changes of contact from one sole or sleeve to another. Keep
  // the filtered floor within 2 mm of the unfiltered support sample.
  const values=[];
  for(let k=0;k<=count;k++){
    const at=d=>correction[Math.max(0,Math.min(count,k+d))];
    const y=(at(-2)+4*at(-1)+6*at(0)+4*at(1)+at(2))/16;
    const p=positions[k];values.push(p.x,p.y+Math.max(at(0)-.002,y),p.z);
  }
  if(staff)setTrack(clip,'Held','position',times,staffAt);
  setTrack(clip,'Root','position',times,values);
}

export function support(kind,model){
  for(const clip of model.animations)fitSupport(kind,model.scene,clip);
}
