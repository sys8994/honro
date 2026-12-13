import {THREE} from '../characters/world-api.mjs';
import {DAMHEO_RUNTIME_LAYOUT,damheoMeshIndex,deformDamheo} from './damheo-runtime.mjs';
// Keep the game model's actual skinning, materials, textures, indices, and clips.
export function damheoRuntimeEditor(model){
 const json=model.parser.json;
 const entries=DAMHEO_RUNTIME_LAYOUT.map(({kind,mesh:name,primitive,count})=>{
  const index=damheoMeshIndex(json,name);
  const matches=[...model.parser.associations].filter(([o,a])=>o.isSkinnedMesh&&a.meshes===index&&a.primitives===primitive);
  if(matches.length!==1)throw Error('담허 게임 모델의 편집 영역을 찾을 수 없습니다: '+kind);
  const mesh=matches[0][0],base=mesh.geometry;
  if(base.attributes.position.count!==count||!base.attributes.normal||!base.index)throw Error('담허 편집 기저와 게임 모델이 일치하지 않습니다.');
  const array=a=>Float32Array.from({length:a.count*3},(_,i)=>a[['getX','getY','getZ'][i%3]](Math.floor(i/3)));
  return {kind,mesh,base,positions:array(base.attributes.position),normals:array(base.attributes.normal)};
 });
 model.scene.updateMatrixWorld(true);
 const faceAnchor=new THREE.Vector3(0,1.552,.046);
 function createBuffer(){return entries.map(({base,positions,normals})=>{
   const b=new THREE.BufferGeometry().setIndex(base.index);
   for(const [k,a] of Object.entries(base.attributes))b.setAttribute(k,a);
   b.setAttribute('position',new THREE.BufferAttribute(positions.slice(),3).setUsage(THREE.DynamicDrawUsage));
   b.setAttribute('normal',new THREE.BufferAttribute(normals.slice(),3).setUsage(THREE.DynamicDrawUsage));return b;
 });}
 let prepared;
 function prepare(parameters){
  if(prepared?.parameters===parameters)return prepared;
  const results=entries.map(e=>deformDamheo(e.positions,e.normals,e.base.index.array,parameters,e.kind));
  return prepared={parameters,results,maxMm:Math.max(...results.map(r=>r.maxMm)),minAreaRatio:Math.min(...results.map(r=>r.minAreaRatio))};
 }
 function check(parameters){const {maxMm,minAreaRatio}=prepare(parameters);return {maxMm,minAreaRatio};}
 function evaluate(buffers,parameters,hidden=[]){
  const r=prepare(parameters);
  const edited=entries.map((e,i)=>{
   const result=r.results[i],b=buffers[i];
   if(result.changed){b.attributes.position.array.set(result.positions);b.attributes.normal.array.set(result.normals);b.attributes.position.needsUpdate=b.attributes.normal.needsUpdate=true;b.computeBoundingBox();b.computeBoundingSphere();}
   return {geometry:result.changed?b:e.base,visible:!['hair','cord'].includes(e.kind)||!hidden.includes('hair')};
  });
  return {edited,maxMm:r.maxMm,minAreaRatio:r.minAreaRatio};
 }
 function display(result,motion){motion.restore();entries.forEach((e,i)=>{e.mesh.geometry=result.edited[i].geometry;e.mesh.visible=result.edited[i].visible;});model.scene.updateMatrixWorld(true);}
 return {faceAnchor,meshes:entries,createBuffer,evaluate,display,check};
}
