// Measure the exported mesh soles in model space and compensate for travel during stance.
import fs from 'node:fs/promises';
import {AnimationMixer, LoopOnce, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const base=new URL('../assets/characters3d/',import.meta.url);
const manifest=JSON.parse(await fs.readFile(new URL('manifest.json',base),'utf8'));
const [path,kind='hound']=process.argv.slice(2);
if(!manifest[kind]?.strideM)throw Error(`No stride calibration for ${kind}`);
const bytes=await fs.readFile(path??new URL(`${kind}.glb`,base));
const {scene,animations}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
let skin;
scene.traverse(part=>{if(part.isSkinnedMesh)skin=part;});
const {skinIndex,skinWeight}=skin.geometry.attributes;
const access=['getX','getY','getZ','getW'];
const paws=Object.fromEntries(skin.skeleton.bones.flatMap((bone,joint)=>{
  if(!bone.name.endsWith('paw'))return [];
  const indices=Array.from({length:skinIndex.count},(_,index)=>index)
    .filter(index=>access.some(key=>skinIndex[key](index)===joint&&skinWeight[key](index)>.97));
  return [[bone.name,indices]];
}));
if(Object.keys(paws).length!==4||Object.values(paws).some(indices=>!indices.length))throw Error('The quadruped must have four skinned paws');

const mixer=new AnimationMixer(scene),vertex=new Vector3();
const stride=manifest[kind].strideM;
const mm=n=>Math.round(n*100000)/100;
const range=values=>[mm(Math.min(...values)),mm(Math.max(...values))];
function solesAt(action,phase){
  action.time=action.getClip().duration*phase;
  mixer.update(0);scene.updateMatrixWorld(true);
  return Object.fromEntries(Object.entries(paws).map(([key,indices])=>{
    let y=Infinity,z=0;
    for(const i of indices){
      skin.getVertexPosition(i,vertex).applyMatrix4(skin.matrixWorld);
      if(vertex.y<y){y=vertex.y;z=vertex.z;}
    }
    return [key,{y,z}];
  }));
}
function actionOf(name){return mixer.clipAction(animations.find(c=>c.name===name)).reset().setLoop(LoopOnce,1).play();}
const walk=actionOf('Walk'),samples=Object.fromEntries(Object.keys(paws).map(key=>[key,[]]));
for(let i=0;i<240;i++){
  const phase=i/240;
  for(const [key,sole] of Object.entries(solesAt(walk,phase))){
    const offset=(key==='frontRpaw'||key==='rearLpaw'?.5:0)+(key.startsWith('rear')?.07:0);
    const stance=(phase+offset)%1;
    samples[key].push({stance,height:sole.y,travel:sole.z+stride*stance});
  }
}
walk.stop();
const report={strideM:stride,walk:Object.fromEntries(Object.entries(samples).map(([key,series])=>{
  // Omit lift-off and touchdown interpolation when measuring the planted part.
  const ground=series.filter(sample=>sample.stance>.05&&sample.stance<.57);
  const travel=ground.map(sample=>sample.travel);
  return [key,{soleHeightMm:range(ground.map(sample=>sample.height)),
    travelDriftMm:mm(Math.max(...travel)-Math.min(...travel)),swingApexMm:mm(Math.max(...series.map(sample=>sample.height)))}];
})),strikeAtHalfMm:Object.fromEntries(Object.entries(solesAt(actionOf('Attack'),.5)).map(([key,sole])=>[key,mm(sole.y)]))};
console.log(JSON.stringify(report,null,2));
