import {THREE} from '../characters/world-api.mjs';
import {deformHwigyeom,readHwigyeom} from './hwigyeom-runtime.mjs';

export function hwigyeomEditor(model,asset){
 const entries=readHwigyeom(asset).parts.map(part=>{
  const pair=[...model.parser.associations].find(([o,a])=>o.isSkinnedMesh&&a.meshes===0&&a.primitives===part.primitive);
  if(!pair)throw Error('휘겸 편집 메시 누락');
  const mesh=pair[0],base=mesh.geometry;
  if(base.attributes.position.count*3!==part.positions.length)throw Error('휘겸 정점 수 불일치');
  return {...part,mesh,base};
 });
 function createBuffer(){
  return entries.map(({base,uv})=>{
   const g=new THREE.BufferGeometry().setIndex(base.index);
   for(const [k,a] of Object.entries(base.attributes)){
    g.setAttribute(k,k==='position'||k==='normal'||(uv&&k==='uv')?a.clone().setUsage(THREE.DynamicDrawUsage):a);
   }
   return g;
  });
 }
 let last;
 function prepare(parameters){
  if(last?.parameters===parameters)return last;
  const results=entries.map(e=>deformHwigyeom(e,parameters));
  return last={parameters,results,maxMm:Math.max(...results.map(r=>r.maxMm)),minAreaRatio:Math.min(...results.map(r=>r.minAreaRatio))};
 }
 function evaluate(buffers,p,hidden=[]){
  const {results,maxMm,minAreaRatio}=prepare(p);
  const edited=entries.map(({kind,base},i)=>{
   const r=results[i],g=r.changed?buffers[i]:base;
   if(r.changed){
    for(const [key,array] of [['position',r.positions],['normal',r.normals],['uv',r.uv]]){
     if(!array)continue;
     g.attributes[key].array.set(array);g.attributes[key].needsUpdate=true;
    }
    g.computeBoundingSphere();g.computeBoundingBox();
   }
   const role=(kind==='gat'||kind==='brim')?'hat':kind==='beard'?'beard':kind==='face'?null:'hair';
   return {geometry:g,visible:!hidden.includes(role),opacity:r.opacity};
  });
  return {edited,maxMm,minAreaRatio};
 }
 function display(result,motion){
  motion.restore();
  entries.forEach(({mesh,kind},i)=>{
   const r=result.edited[i];mesh.geometry=r.geometry;mesh.visible=r.visible;
   if(kind==='beard')mesh.material.opacity=r.opacity;
  });
  model.scene.updateMatrixWorld(true);
 }
 return {faceAnchor:new THREE.Vector3(0,1.668,.066),meshes:entries,createBuffer,evaluate,display,check(p){const {maxMm,minAreaRatio}=prepare(p);return {maxMm,minAreaRatio};}};
}
