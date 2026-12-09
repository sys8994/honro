import {THREE} from '../characters/world-api.mjs';
import {V7_COUNTS, makeV7Warp, deformV7} from './sodan-v7.mjs';

// Match by GLTFLoader primitive association, not generated mesh name or order.
export function v7CharacterEditor(model){
  const found=new Map();
  for(const [object,assoc] of model.parser.associations){
    if(!object.isSkinnedMesh||assoc.meshes!==0||assoc.primitives===undefined)continue;
    if(found.has(assoc.primitives))throw Error('Duplicate V7 primitive');
    found.set(assoc.primitives,object);
  }
  const array=attr=>Float32Array.from({length:attr.count*3},(_,i)=>attr[['getX','getY','getZ'][i%3]](Math.floor(i/3)));
  const meshes=V7_COUNTS.map((count,i)=>{
    const mesh=found.get(i),base=mesh?.geometry;
    if(!base||base.attributes.position.count!==count||!base.attributes.normal||!base.index)
      throw Error('소단 V7 메시 구조가 편집 기저와 다릅니다.');
    return {mesh,base,positions:array(base.attributes.position),normals:array(base.attributes.normal)};
  });
  model.scene.updateMatrixWorld(true);
  const skin=meshes[8].mesh.skeleton;
  const bind=skin.bones[0].matrixWorld.clone().multiply(skin.boneInverses[0]);
  const faceAnchor=new THREE.Vector3(0,.864,.075).applyMatrix4(bind);
  const createBuffer=()=>meshes.map(m=>{
    const geometry=new THREE.BufferGeometry().setIndex(m.base.index);
    for(const [name,attr] of Object.entries(m.base.attributes))geometry.setAttribute(name,attr);
    geometry.setAttribute('position',new THREE.BufferAttribute(m.positions.slice(),3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('normal',new THREE.BufferAttribute(m.normals.slice(),3).setUsage(THREE.DynamicDrawUsage));
    return geometry;
  });
  function evaluate(buffers,parameters,hidden=[]){
    const warp=makeV7Warp(parameters);
    return {edited:meshes.map((m,i)=>{
      const geometry=buffers[i],p=geometry.attributes.position,n=geometry.attributes.normal;
      const result=deformV7(m.positions,m.normals,i,warp,p.array,n.array);
      if(result.changed){p.needsUpdate=n.needsUpdate=true;}
      return {geometry:result.changed?geometry:m.base,changedPositions:result.changed,
        visible:!(i===13&&hidden.includes('hair'))};
    })};
  }
  function display(result,motion){
    motion.restore();
    for(const [i,m] of meshes.entries()){
      m.mesh.geometry=result.edited[i].geometry;
      m.mesh.visible=result.edited[i].visible;
    }
    model.scene.updateMatrixWorld(true);
  }
  return {meshes,faceAnchor,createBuffer,evaluate,display};
}
