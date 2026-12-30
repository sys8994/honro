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
  // What he drops comes to rest by itself (dropBow).
  rig.traverse(node=>{if(node.isMesh&&!(death&&/^Seolo(Bow|Arrow)/.test(node.name)))meshes.push(node);});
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

// The bow leaves the opening hand and falls flat on the ground beside him,
// on the spot nearest to where he let go that he does not come down on.
function dropBow(rig,clip){
  const V=THREE.Vector3,Q=THREE.Quaternion,bow=rig.getObjectByName('Bow'),nock=rig.getObjectByName('Nock'),open=.30,down=.58;
  const actor={partyKind:'seolo'},gear=/bow|arrow|quiver/i,body=[],wood=[],v=new V();
  rig.traverse(n=>{if(n.isMesh)(/SeoloBow$/.test(n.name)||n.parent?.name==='SeoloBow'?wood:gear.test(n.name)?[]:body).push(n);});
  if(!wood.length)throw Error('No bow in Seolo rig');
  const count=Math.ceil(clip.duration*60),pose=poser(rig,clip);
  pose.at(open*clip.duration);rig.updateMatrixWorld(true);
  const from=bow.getWorldPosition(new V()),held=bow.getWorldQuaternion(new Q()),slack=bow.worldToLocal(nock.getWorldPosition(new V())),grip=held.clone().invert();
  const shape=wood.flatMap(mesh=>Array.from({length:mesh.geometry.attributes.position.count},(_,i)=>mesh.getVertexPosition(i,new V()).applyMatrix4(mesh.matrixWorld).sub(from).applyQuaternion(grip)));
  // Flat: the plane of the limbs lies on the ground.
  const normal=new V(1,0,0).applyQuaternion(held),flat=new Q().setFromUnitVectors(normal,new V(0,Math.sign(normal.y)||1,0)).multiply(held);
  const bodies=[];
  for(let k=6;k<=12;k++){
    const phase=k/12,floor=-deathGroundOffset(actor,phase),near=[];
    pose.at(phase*clip.duration);rig.updateMatrixWorld(true);
    for(const mesh of body)for(let i=0;i<mesh.geometry.attributes.position.count;i+=3){mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);if(v.y<floor+.16)near.push(v.x,v.z);}
    bodies.push(near);
  }
  let best=null;
  const spots=shape.filter((_,i)=>i%Math.ceil(shape.length/40)===0);
  for(let yaw=-60;yaw<=60;yaw+=30){
    const q=new Q().setFromAxisAngle(new V(0,1,0),yaw*Math.PI/180).multiply(flat),rows=spots.map(p=>p.clone().applyQuaternion(q));
    for(let x=0;x<=.6;x+=.1)for(let z=-.4;z<=.4;z+=.1){
      let gap=1;
      for(const near of bodies)for(const row of rows)for(let i=0;i<near.length;i+=2)gap=Math.min(gap,Math.hypot(near[i]-row.x-from.x-x,near[i+1]-row.z-from.z-z));
      const cost=Math.max(0,.06-gap)*20+Math.hypot(x,z)+Math.abs(yaw)/200;
      if(!best||cost<best.cost)best={cost,q,x,z,gap};
    }
  }
  const lies=-Math.min(...shape.map(p=>p.clone().applyQuaternion(best.q).y)),smooth=THREE.MathUtils.smoothstep;
  const times=[],at=[],turn=[],string=[];
  for(let k=0;k<=count;k++){
    const phase=k/count,time=phase*clip.duration,fall=Math.min(1,Math.max(0,(phase-open)/(down-open)));
    pose.at(time);rig.updateMatrixWorld(true);
    const p=bow.getWorldPosition(new V()),q=bow.getWorldQuaternion(new Q());let s=nock.getWorldPosition(new V());
    if(phase>open){
      const floor=lies-deathGroundOffset(actor,phase);
      p.set(from.x+best.x*fall,THREE.MathUtils.lerp(from.y,floor,fall*fall),from.z+best.z*fall);
      q.copy(held).slerp(best.q,smooth(fall,0,.95));s=slack.clone().applyQuaternion(q).add(p);
    }
    times.push(time);at.push(...bow.parent.worldToLocal(p.clone()).toArray());
    turn.push(...bow.parent.getWorldQuaternion(new Q()).invert().multiply(q).toArray());
    // The string hangs from the bow, whichever of the two is the other's parent.
    string.push({s,p,q});
  }
  pose.done();
  setTrack(clip,'Bow','position',times,at);setTrack(clip,'Bow','quaternion',times,turn);
  const again=poser(rig,clip),local=[];
  for(const [k,row] of string.entries()){again.at(times[k]);rig.updateMatrixWorld(true);local.push(...nock.parent.worldToLocal(row.s).toArray());}
  again.done();setTrack(clip,'Nock','position',times,local);
}

export function support(kind,model){
  for(const clip of model.animations)fitSupport(kind,model.scene,clip);
  const death=model.animations.find(clip=>clip.name==='Death');
  if(kind==='seolo'&&death)dropBow(model.scene,death);
}
