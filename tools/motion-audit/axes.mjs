// Independent human rig diagnostics. Run node tools/motion-audit/axes.mjs
// [kind ...] > axes.json. No solve.mjs, strain() or reviewed exceptions.
// Extremes locate frames to examine. Twist is relative to the GLB bind
// frame, NOT a medical limit (it wraps at ±180 and degenerates at full swing).
import {THREE} from '../../topview/characters/world-api.mjs';
import {loadActor,manifest} from './clips.mjs';
import {displayRate} from './detect.mjs';

const V=(...a)=>new THREE.Vector3(...a),Q=()=>new THREE.Quaternion(),deg=180/Math.PI;
const human=/^(spine|clavicle|head|neck|upperarm|lowerarm|hand|thigh|calf|foot|ball|index|middle|ring|pinky|thumb)(_|$)/;
const hinge=/^(lowerarm|calf|(?:index|middle|ring|pinky|thumb)_0[23])_/;
const finger=/^(index|middle|ring|pinky)_0[23]_/;

// Look for skin bridging two different joints. In each mesh record only
// edges whose dominant bone changes, and skin only their unique endpoints.
// This tests actual deformation, not intersections or cloth simulation.
function seamProbe(mesh){
  const {attributes:{position,skinIndex,skinWeight},index}=mesh.geometry;
  const vertices=new Map(),edges=[];
  const vertex=i=>{
    if(vertices.has(i))return vertices.get(i);
    let k=0;
    for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,k))k=j;
    const name=mesh.skeleton.bones[skinIndex.getComponent(i,k)].name;
    const p=V().fromBufferAttribute(position,i);
    const v={i,name,p,bind:p.clone().applyMatrix4(mesh.matrixWorld)};
    vertices.set(i,v);
    return v;
  };
  const id=i=>index?index.getX(i):i,used=new Set();
  for(let i=0;i<(index??position).count;i+=3)for(let k=0;k<3;k++){
    const a=vertex(id(i+k)),b=vertex(id(i+(k+1)%3));
    if(a.name===b.name||!(human.test(a.name)||human.test(b.name)))continue;
    edges.push({a,b,length:a.bind.distanceTo(b.bind)});
    used.add(a);used.add(b);
  }
  return track=>{
    for(const {i,p} of used)mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld);
    let longest=0,peak;
    for(const e of edges){
      const extra=e.a.p.distanceTo(e.b.p)-e.length;
      if(extra>longest){longest=extra;peak=e;}
    }
    if(peak)track('edgeExtraMM',mesh.name+' '+peak.a.name+'–'+peak.b.name,longest*1000);
  };
}

// These four skeletons all point along local +Y. Elbows and finger hinges
// close towards local +Z. Knees use bind-space body right projected normal
// to each thigh (the two thigh bones have opposite rolls).
export function inspectAxes(rig,clips){
  rig.updateWorldMatrix(true,true);
  const mixer=new THREE.AnimationMixer(rig),skin=[],joints=[],extrema={};
  let clipName,frame,count=0,skinFrames=0;
  function track(metric,bone,value){
    if(!Number.isFinite(value))throw Error([clipName,frame,metric,bone].join(' '));
    const stat=extrema[metric]??={};
    if(!stat.min||value<stat.min.value)stat.min={value,bone,clip:clipName,frame};
    if(!stat.max||value>stat.max.value)stat.max={value,bone,clip:clipName,frame};
  }
  rig.traverse(o=>{
    if(o.isSkinnedMesh)skin.push(seamProbe(o));
    if(!o.isBone||!human.test(o.name))return;
    const bindInverse=o.quaternion.clone().invert(),last=Q(),name=o.name,key=name.replace(/_[lr]$/,'');
    const axis=name.startsWith('calf_')?V(1,0,0).applyQuaternion(o.parent.getWorldQuaternion(Q()).invert()).setY(0).normalize():null;
    const align=axis&&Q().setFromUnitVectors(axis,V(1,0,0)),delta=Q(),p=V();
    joints.push(()=>{
      const q=o.quaternion;
      delta.multiplyQuaternions(bindInverse,q).normalize();
      track(key+'.twist',name,(2*Math.atan2(delta.y,delta.w)*deg+540)%360-180);
      track(key+'.swing',name,2*Math.asin(Math.min(1,Math.hypot(delta.x,delta.z)))*deg);
      if(frame)track(key+'.step',name,last.angleTo(q)*deg);
      last.copy(q);
      if(!hinge.test(name))return;
      p.set(0,1,0).applyQuaternion(q);
      if(align)p.applyQuaternion(align);
      const fold=Math.atan2(p.z,p.y)*deg;
      track(key+'.flex',name,fold);
      track(key+'.side',name,Math.asin(THREE.MathUtils.clamp(p.x,-1,1))*deg);
      if(finger.test(name))track('fingerFlex',name,fold);
    });
  });
  const hand=rig.getObjectByName('hand_l'),bell=rig.getObjectByName('BellGrip');
  const grip=()=>hand.worldToLocal(bell.getWorldPosition(V()));
  let rest;
  if(bell){
    const idle=mixer.clipAction(clips.find(c=>c.name==='Idle')).play();
    mixer.setTime(0);rig.updateWorldMatrix(true,true);rest=grip();idle.stop();
  }
  for(const clip of clips){
    clipName=clip.name;
    const a=mixer.clipAction(clip).setLoop(THREE.LoopOnce,1).play();
    a.clampWhenFinished=true;
    const frames=Math.ceil(clip.duration*displayRate);
    for(frame=0;frame<=frames;frame++){
      mixer.setTime(Math.min(clip.duration,frame/displayRate));
      rig.updateWorldMatrix(true,true);count++;
      for(const joint of joints)joint();
      if(bell)track('bellFromIdleMM',bell.name,grip().distanceTo(rest)*1000);
      if(frame%6===0||frame===frames){for(const sample of skin)sample(track);skinFrames++;}
    }
    a.stop();
  }
  mixer.uncacheRoot(rig);
  return {clips:clips.length,frames:count,skinFrames,extrema};
}
if(import.meta.url===`file://${process.argv[1]}`){
  const args=process.argv.slice(2),result={};
  for(const kind of args.length?args:Object.keys(manifest).filter(k=>manifest[k].motion)){
    const model=await loadActor(kind);
    result[kind]=inspectAxes(model.scene,model.animations);
  }
  console.log(JSON.stringify(result,null,2));
}
