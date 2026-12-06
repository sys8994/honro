/** Record socket positions, release/contact phases, and the shipped clip contract. */
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {GLTFLoader,MeshoptDecoder,THREE} from '../../topview/characters/world-api.mjs';

const asset=new URL('../../topview/assets/characters3d/hwigyeom.glb',import.meta.url);
const manifestFile=new URL('../../topview/assets/characters3d/manifest.json',import.meta.url);
const source=new URL('../../art/characters3d/hwigyeom/hwigyeom.blend',import.meta.url);
const assetPath='topview/assets/characters3d/hwigyeom.glb';
const sourcePath='art/characters3d/hwigyeom/hwigyeom.blend';
const [bytes,blend,manifestText]=await Promise.all([readFile(asset),readFile(source),readFile(manifestFile,'utf8')]);
const hash=buffer=>createHash('sha256').update(buffer).digest('hex');
const glbSha256=hash(bytes);
const payload=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
const {scene,animations}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(payload,'');
const mixer=new THREE.AnimationMixer(scene);
const animationByName=new Map(animations.map(clip=>[clip.name,clip]));
const point=new THREE.Vector3();
const coordinates=(name)=>{
  const socket=scene.getObjectByName(name);
  if(!socket)throw Error(`Unresolved Hwigyeom socket: ${name}`);
  return socket.getWorldPosition(point).toArray().map(value=>Number(value.toFixed(6)));
};
const equip={grip:'SwordGrip',tip:'SwordTip',edge:'SwordEdge',mouth:'SheathMouth',stow:'SwordStow'};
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
  const {grip,tip,edge}=sample(name,phase);
  const trace=Array.from({length:9},(_,index)=>sample(name,start+(end-start)*index/8).tip);
  return [name,{phase,grip,tip,edge,trace}];
}));
// Until the tip clears the mouth, grip and scabbard must share a shaft axis.
for(const clip of ['Draw','RushDraw','WaveDraw'])for(let frame=5;frame<=15;frame++){
  const {grip,mouth,stow}=sample(clip,frame/20);
  const opening=new THREE.Vector3().fromArray(mouth).sub(new THREE.Vector3().fromArray(stow)).normalize();
  const offset=new THREE.Vector3().fromArray(grip).sub(new THREE.Vector3().fromArray(stow));
  const lateral=offset.addScaledVector(opening,-offset.dot(opening)).length();
  if(lateral>.005)throw Error(`${clip} phase ${frame/20}: blade and scabbard axes differ by ${lateral.toFixed(4)}m`);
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
await writeFile(manifestFile,JSON.stringify(manifest,null,2)+'\n');
console.log(`${assetPath} ${glbSha256}: ${animations.length} clips, ${manifest.hwigyeom.triangles} triangles`);
