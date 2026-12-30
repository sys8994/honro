// Enemies and townsfolk have one authored cycle, a stroll. Driven at the speed
// of a hunt it only turned faster, and the legs whirred through tiny steps.
// Above an easy rate the same cycle opens instead. A four-legged body reaches
// further with every leg. A person runs: each boot holds the ground for less of
// the cycle, both leave it between steps, and the body leans and bounds.
// Physics and the distance paid stay as they are.
import {THREE} from '../characters/world-api.mjs';
import {reachWith} from './motion-pose.mjs';

// easy: authored cycles per second; widest: times the authored stride.
const beast={easy:2.2,widest:2.1,foot:/^(?:front|rear)[LR]paw$/,contact:1,lift:.35,dip:0,bound:0,lean:0};
const person={easy:1.5,widest:2,foot:/^boot[LR]$/,contact:.4,lift:.9,dip:.05,bound:.035,lean:.17};
// Nothing here touches the ground, so the sway just keeps its own time.
const afloat={easy:1.4,widest:4};
// Posts and husks drag themselves along; what rolls keeps to the ground it covers.
const dragged={easy:2.6,widest:2.2};
const styleOf=row=>row?.creatureFamily==='quadruped'?beast:['spirit','lamp','apparition'].includes(row?.creatureFamily)?afloat:
  row?.creatureFamily==='frame'?row.rolling?null:dragged:(row?.npc||row?.lightHumanoid)&&row.strideM?person:null;
export const openStep=(row,pace)=>{
  const style=styleOf(row);
  return style?Math.min(style.widest,Math.max(1,pace/row.strideM/style.easy)):1;
};

const samples=32,plans=new WeakMap();
const target=new THREE.Vector3(),live=new THREE.Vector3(),inverse=new THREE.Matrix4(),axis=new THREE.Vector3();
const sole=new THREE.Quaternion(),root=new THREE.Quaternion(),parent=new THREE.Quaternion(),lean=new THREE.Quaternion();
const wrap=value=>value-Math.floor(value);

// One cycle of each foot in the actor's own frame, and when it holds the ground.
function plan(entry,pose,clip,feet){
  let rows=plans.get(clip);
  if(rows)return rows;
  const kept=pose.nodes.map(n=>[n.position.clone(),n.quaternion.clone(),n.scale.clone()]);
  rows=feet.map(()=>({at:[],turn:[]}));
  entry.root.updateWorldMatrix(true,true);inverse.copy(entry.root.matrixWorld).invert();
  entry.root.getWorldQuaternion(root).invert();
  for(let i=0;i<samples;i++){
    pose.applyClip(clip,i/samples*clip.duration);
    entry.root.updateWorldMatrix(false,true);
    feet.forEach((foot,k)=>{
      rows[k].at.push(new THREE.Vector3().setFromMatrixPosition(foot.matrixWorld).applyMatrix4(inverse));
      rows[k].turn.push(foot.getWorldQuaternion(new THREE.Quaternion()).premultiply(root));
    });
  }
  pose.nodes.forEach((n,i)=>{n.position.copy(kept[i][0]);n.quaternion.copy(kept[i][1]);n.scale.copy(kept[i][2]);});
  entry.root.updateWorldMatrix(false,true);
  for(const row of rows){
    row.ground=Math.min(...row.at.map(p=>p.y));
    const zs=row.at.map(p=>p.z),ahead=zs.indexOf(Math.max(...zs)),behind=zs.indexOf(Math.min(...zs));
    row.middle=(zs[ahead]+zs[behind])/2;
    row.holds=wrap((behind-ahead)/samples);
    row.mid=wrap(ahead/samples+row.holds/2);
  }
  plans.set(clip,rows);
  return rows;
}

// The authored moment a foot shows when it may hold the ground only `held` of the cycle.
function moment(row,phase,held){
  const u=wrap(phase-row.mid+.5)-.5,far=Math.abs(u);
  if(far<=held/2)return row.mid+u*row.holds/held;
  return row.mid+Math.sign(u)*(row.holds/2+(far-held/2)/(.5-held/2)*(.5-row.holds/2));
}

function footAt(row,phase,at,turn){
  const t=wrap(phase)*samples,i=Math.floor(t)%samples,j=(i+1)%samples,f=t-Math.floor(t);
  at.lerpVectors(row.at[i],row.at[j],f);
  turn.slerpQuaternions(row.turn[i],row.turn[j],f);
}

// Laid over the finished clip pose. It opens and closes over a few frames, so
// stopping to strike does not gather the legs at once.
export function poseGaitReach(entry,row,wanted,phase,dt){
  const style=styleOf(row),pose=entry.motionPose,clip=entry.model.clips.get('Walk');
  if(!style?.foot||!pose||!clip)return;
  const state=entry.gaitReach??={weight:0,reach:1,phase:0};
  const running=wanted>1;
  if(running){state.reach=wanted;state.phase=phase;}
  state.weight=THREE.MathUtils.damp(state.weight,Number(running),14,dt);
  if(state.weight<.01){if(!running)entry.gaitReach=null;return;}
  const feet=state.feet??=pose.nodes.filter(node=>style.foot.test(node.name));
  if(!feet.length)return;
  const rows=plan(entry,pose,clip,feet),{weight,reach}=state,extra=reach-1,open=1+extra*style.contact;
  if(style===person){
    const hips=state.hips??=pose.nodes.find(n=>n.name==='hips'),core=state.core??=pose.nodes.find(n=>n.name==='core');
    const beat=-Math.cos(4*Math.PI*(state.phase-rows[0].mid));
    if(hips){
      // Lowest over the holding foot, highest between the two.
      const rise=weight*extra*(style.bound*beat-style.dip)*entry.root.scale.y;
      hips.getWorldPosition(live);live.y+=rise;
      hips.position.copy(hips.parent.worldToLocal(live));
    }
    if(core){
      entry.root.updateWorldMatrix(true,true);
      axis.set(1,0,0).transformDirection(entry.root.matrixWorld);
      core.parent.getWorldQuaternion(parent);
      core.getWorldQuaternion(sole).premultiply(lean.setFromAxisAngle(axis,style.lean*extra*weight));
      core.quaternion.copy(parent.invert().multiply(sole)).normalize();
    }
  }
  entry.root.updateWorldMatrix(true,true);inverse.copy(entry.root.matrixWorld).invert();
  feet.forEach((foot,k)=>{
    const row=rows[k];
    footAt(row,moment(row,state.phase,row.holds*open/reach),target,lean);
    target.z=row.middle+(target.z-row.middle)*open;
    target.y+=(target.y-row.ground)*extra*style.lift;
    live.setFromMatrixPosition(foot.matrixWorld).applyMatrix4(inverse);
    target.lerpVectors(live,target,weight);
    entry.root.getWorldQuaternion(root);
    foot.getWorldQuaternion(sole).slerp(lean.premultiply(root),weight);
    reachWith(foot.parent.parent,foot.parent,foot,target.applyMatrix4(entry.root.matrixWorld));
    foot.parent.getWorldQuaternion(parent);
    foot.quaternion.copy(parent.invert().multiply(sole)).normalize();
    foot.updateWorldMatrix(false,true);
  });
}
