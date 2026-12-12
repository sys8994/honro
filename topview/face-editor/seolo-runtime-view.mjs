import {THREE} from '../characters/world-api.mjs';
import {SEOLO_RUNTIME_LAYOUT,SEOLO_ANATOMY_HAIR_COUNT,deformSeolo} from './seolo-runtime.mjs';
// Keep the game model's actual skinning, materials, textures, indices, and clips.
export function seoloRuntimeEditor(model,basis){
 const layout=basis?.layout??{...SEOLO_RUNTIME_LAYOUT,hairCount:model.parser.json.accessors[model.parser.json.meshes[2].primitives[1].attributes.POSITION].count};
 if(![SEOLO_RUNTIME_LAYOUT.hairCount,SEOLO_ANATOMY_HAIR_COUNT].includes(layout.hairCount))throw Error('설오 헤어 편집 구조 오류');
 const entries=['face','hair'].map(kind=>{
  const matches=[...model.parser.associations].filter(([o,a])=>o.isSkinnedMesh&&a.meshes===SEOLO_RUNTIME_LAYOUT.mesh&&a.primitives===SEOLO_RUNTIME_LAYOUT[kind]);
  if(matches.length!==1)throw Error('설오 게임 모델의 편집 영역을 찾을 수 없습니다: '+kind);
  const mesh=matches[0][0],base=mesh.geometry;
  if(base.attributes.position.count!==layout[kind+'Count']||!base.attributes.normal||!base.index)throw Error('설오 편집 기저와 게임 모델이 일치하지 않습니다.');
  const array=a=>Float32Array.from({length:a.count*3},(_,i)=>a[['getX','getY','getZ'][i%3]](Math.floor(i/3)));
  const napeMorph=model.parser.json.meshes[layout.mesh].primitives[layout[kind]].extras?.seoloNapeMorph;
  return {kind,mesh,base,positions:array(base.attributes.position),normals:array(base.attributes.normal),napeMorph};
 });
 model.scene.updateMatrixWorld(true);
 const faceAnchor=new THREE.Vector3(0,1.615,.046);
 function createBuffer(){return entries.map(({base,positions,normals})=>{
   const b=new THREE.BufferGeometry().setIndex(base.index);
   for(const [k,a] of Object.entries(base.attributes))b.setAttribute(k,a);
   b.setAttribute('position',new THREE.BufferAttribute(positions.slice(),3).setUsage(THREE.DynamicDrawUsage));
   b.setAttribute('normal',new THREE.BufferAttribute(normals.slice(),3).setUsage(THREE.DynamicDrawUsage));return b;
 });}
 let prepared;
 function prepare(parameters){
  if(prepared?.parameters===parameters)return prepared;
  const results=entries.map(e=>deformSeolo(e.positions,e.normals,e.base.index.array,parameters,e.kind,e.napeMorph));
  return prepared={parameters,results,maxMm:Math.max(...results.map(r=>r.maxMm)),minAreaRatio:Math.min(...results.map(r=>r.minAreaRatio))};
 }
 function check(parameters){const {maxMm,minAreaRatio}=prepare(parameters);return {maxMm,minAreaRatio};}
 function evaluate(buffers,parameters,hidden=[]){
  const r=prepare(parameters);
  const edited=entries.map((e,i)=>{
   const result=r.results[i],b=buffers[i];
   if(result.changed){b.attributes.position.array.set(result.positions);b.attributes.normal.array.set(result.normals);b.attributes.position.needsUpdate=b.attributes.normal.needsUpdate=true;b.computeBoundingBox();b.computeBoundingSphere();}
   return {geometry:result.changed?b:e.base,visible:e.kind!=='hair'||!hidden.includes('hair')};
  });
  return {edited,maxMm:r.maxMm,minAreaRatio:r.minAreaRatio};
 }
 function display(result,motion){motion.restore();entries.forEach((e,i)=>{e.mesh.geometry=result.edited[i].geometry;e.mesh.visible=result.edited[i].visible;});model.scene.updateMatrixWorld(true);}
 return {faceAnchor,meshes:entries,createBuffer,evaluate,display,check};
}
