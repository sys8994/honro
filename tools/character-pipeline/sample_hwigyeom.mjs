/** Record socket positions, release/contact phases, and the shipped clip contract. */
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {parseModel} from './face-lite-glb.mjs';
import {THREE} from '../../topview/characters/world-api.mjs';
import {followSheath,restoreCutscenePose} from '../../topview/src/cutscene-poses.mjs';
import {hwigyeomWeaponOwner} from '../../topview/src/hwigyeom-motion.mjs';

const asset=new URL('../../topview/assets/characters3d/hwigyeom.glb',import.meta.url);
const manifestFile=new URL('../../topview/assets/characters3d/manifest.json',import.meta.url);
const source=new URL('../../art/characters3d/hwigyeom/hwigyeom.blend',import.meta.url);
const assetPath='topview/assets/characters3d/hwigyeom.glb';
const sourcePath='art/characters3d/hwigyeom/hwigyeom.blend';
const [bytes,blend,manifestText]=await Promise.all([readFile(asset),readFile(source),readFile(manifestFile,'utf8')]);
const hash=buffer=>createHash('sha256').update(buffer).digest('hex');
const glbSha256=hash(bytes);
const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
const {scene,animations}=await parseModel(bytes);
const mixer=new THREE.AnimationMixer(scene);
const animationByName=new Map(animations.map(clip=>[clip.name,clip]));
const point=new THREE.Vector3();
const coordinates=(name)=>{
  const socket=scene.getObjectByName(name);
  if(!socket)throw Error(`Unresolved Hwigyeom socket: ${name}`);
  return socket.getWorldPosition(point).toArray().map(value=>Number(value.toFixed(6)));
};
const equip={grip:'SwordGrip',tip:'SwordTip',edge:'SwordEdge',heel:'SwordHeel',mouth:'SheathMouth',stow:'SwordStow'};
const phaseAt={Slash:[.30,.12,.65],BackSlash:[.42,.15,.75],Spin:[.48,.20,.73],
  Rush:[.62,.43,.87],Dive:[.72,.48,.91],Wave:[.37,.19,.70]};
const sample=(name,phase,read=()=>Object.fromEntries(Object.entries(equip).map(([key,socket])=>[key,coordinates(socket)])))=>{
  const clip=animationByName.get(name);
  if(!clip)throw Error(`Unresolved Hwigyeom clip: ${name}`);
  const action=mixer.clipAction(clip).reset().setLoop(THREE.LoopOnce,1).play();
  action.time=clip.duration*Math.min(.999999,phase);
  mixer.update(0);
  scene.updateMatrixWorld(true);
  const result=read();
  action.stop();
  return result;
};
const markers=Object.fromEntries(Object.entries(phaseAt).map(([name,[phase,start,end]])=>{
  const {grip,tip,edge,heel}=sample(name,phase);
  const trace=Array.from({length:9},(_,index)=>sample(name,start+(end-start)*index/8).tip);
  return [name,{phase,grip,tip,edge,heel,trace}];
}));
const worldPoint=name=>scene.getObjectByName(name).getWorldPosition(new THREE.Vector3());
const worldRotation=name=>scene.getObjectByName(name).getWorldQuaternion(new THREE.Quaternion());
function checkContact(a,b,vectorLimit,angleLimit,where){
  const gap=worldPoint(a).distanceTo(worldPoint(b));
  const angle=worldRotation(a).angleTo(worldRotation(b));
  if(gap>vectorLimit||angle>angleLimit){
    throw Error(`${where}: ${a} to ${b} ${gap.toFixed(4)}m, ${(angle*180/Math.PI).toFixed(2)}deg`);
  }
}
for(const clip of ['Idle','Start','Walk','Run']){
  if(!animationByName.has(clip))continue;
  for(let step=0;step<=20;step++){
    const phase=step/20;
    sample(clip,phase,()=>checkContact('Sword','SwordStow',.003,.025,`${clip} phase ${phase}`));
  }
}
for(const clip of [...Object.keys(phaseAt),'RushLand','Guard']){
  for(let step=0;step<=100;step++){
    sample(clip,step/100,()=>checkContact('SwordGrip','SwordPalm',.004,.035,`${clip} phase ${step/100}`));
  }
}
// Check interpolated samples too: extraction/reinsertion is a rigid shaft while
// both separate arm chains follow the weapon and the scabbard.
for(const clip of ['Draw','RushDraw','WaveDraw','Recover','RecoverLeft','RushRecover','WaveRecover']){
  const draw=clip.endsWith('Draw');
  if(draw){
    for(let step=0;step<=23;step++){
      const phase=step/100;
      sample(clip,phase,()=>{
        const where=`${clip} phase ${phase}`;
        checkContact('Sword','SwordStow',.027,.057,where);
        if(hwigyeomWeaponOwner(clip,phase)!=='SwordStow')throw Error(`${where}: sword leaves the sheath before extraction`);
        const entry={rig:scene};
        followSheath(entry);
        checkContact('Sword','SwordStow',.0001,.001,where);
        restoreCutscenePose(entry);
      });
    }
  }
  for(let step=24;step<=74;step++){
    const progress=step/100,phase=draw?progress:1-progress/1.50;
    sample(clip,phase,()=>{
      const where=`${clip} phase ${phase.toFixed(4)}`;
      const opening=worldPoint('SheathMouth').sub(worldPoint('SwordStow')).normalize();
      const offset=worldPoint('SwordGrip').sub(worldPoint('SwordStow'));
      const lateral=offset.addScaledVector(opening,-offset.dot(opening)).length();
      const angle=worldRotation('Sword').angleTo(worldRotation('Sheath'));
      if(lateral>(draw?.010:.015)||angle>.045)throw Error(`${where}: blade and sheath axes ${lateral.toFixed(4)}m, ${(angle*180/Math.PI).toFixed(2)}deg`);
      checkContact('SwordGrip','SwordPalm',.014,.12,where);
      if(progress>=.31&&progress<=.69)checkContact('SheathHold','SheathPalm',.027,.16,where);
    });
  }
}
const sole=sample('Idle',0,()=>Object.fromEntries(['l','r'].map(side=>{
  const bone=scene.getObjectByName(`foot_${side}`);
  const points=[];
  scene.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const index=mesh.skeleton.bones.indexOf(bone);
    const {skinIndex,skinWeight,position}=mesh.geometry.attributes;
    for(let vertex=0;vertex<position.count;vertex++){
      if(skinIndex.getX(vertex)===index&&skinWeight.getX(vertex)>.65){
        mesh.getVertexPosition(vertex,point);
        points.push(mesh.localToWorld(point.clone()));
      }
    }
  });
  if(!points.length)throw Error(`No authored sole vertices for ${side}`);
  const floor=Math.min(...points.map(p=>p.y));
  const sole=points.filter(p=>p.y<floor+.013).sort((a,b)=>a.z-b.z);
  const average=rows=>rows.reduce((sum,v)=>sum.add(v),new THREE.Vector3()).multiplyScalar(1/rows.length);
  const patch=Math.max(1,Math.round(sole.length*.22));
  const marker=rows=>bone.worldToLocal(average(rows)).toArray().map(v=>Number(v.toFixed(6)));
  return [side,{heel:marker(sole.slice(0,patch)),toe:marker(sole.slice(-patch))}];
})));
const stopNames=Array.from({length:12},(_,index)=>({clip:`Stop${String(index).padStart(2,'0')}`,walkPhase:index/12}));
const manifest=JSON.parse(manifestText);
const old=manifest.hwigyeom;
const primitives=json.meshes.flatMap(mesh=>mesh.primitives);
manifest.hwigyeom={
  source:sourcePath,model:sourcePath,glb:assetPath,sha256:hash(blend),glbSha256,
  clips:Object.fromEntries(animations.map(clip=>[clip.name,clip.duration])),
  triangles:primitives.reduce((sum,primitive)=>sum+json.accessors[primitive.indices].count/3,0),
  locomotion:{version:1,strideM:1.78,start:{travelM:.30,walkPhase:.25},stops:stopNames,feet:sole,
    contacts:{Idle:{l:[[0,1,0,1]],r:[[0,1,0,1]]},
      Walk:{l:[[.96,1.39,1.05,1.29]],r:[[.46,.89,.55,.79]]}}},
  sword:{version:1},
  geometry:{...old.geometry,asset:assetPath,
    source:'R1 fitted Hwigyeom body, existing HPX movement envelope and separate attack tolerance',
    sockets:{source:assetPath,sha256:glbSha256,clip:'Idle',phase:0,
      axes:'glTF +Y up, +Z forward; positions in metres relative to actor foot',
      names:equip,stowed:sample('Idle',0),markers}},
};
if(json.meshes[0].primitives.some(p=>p.extras?.hwigyeom==='face')){
  // A donor pass doesn't reauthor the R1 gait or change the motion clock.
  manifest.hwigyeom={...old,source:'art/characters3d/hwigyeom/release-mint-2.json',
    model:assetPath,sha256:glbSha256,glbSha256,variant:'hwigyeom-mint-2',
    triangles:manifest.hwigyeom.triangles,clips:manifest.hwigyeom.clips,
    geometry:{...old.geometry,sockets:manifest.hwigyeom.geometry.sockets}};
}
await writeFile(manifestFile,JSON.stringify(manifest,null,2)+'\n');
console.log(`${assetPath} ${glbSha256}: ${animations.length} clips, ${manifest.hwigyeom.triangles} triangles`);
