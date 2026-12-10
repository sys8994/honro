import {THREE} from '../characters/world-api.mjs';
import {F03_FACE, f03BindPoint, makeF03Warp, deformF03, verifyF03Triangles} from './sodan-f03.mjs';

// Preserve the loaded material, UVs, indices, colours, weights and skeleton.
// Only the F03 face's position/normal buffers participate in slider previews.
export function f03CharacterEditor(model){
  const found=[];
  for(const [object,assoc] of model.parser.associations){
    if(object.isSkinnedMesh&&assoc.meshes===F03_FACE.mesh&&assoc.primitives===F03_FACE.primitive)found.push(object);
  }
  const mesh=found[0],base=mesh?.geometry;
  if(found.length!==1||base?.attributes.position.count!==F03_FACE.count||!base.attributes.normal||!base.index)
    throw Error('F03 얼굴 메시가 편집 기저와 다릅니다.');
  const array=attr=>Float32Array.from({length:attr.count*3},(_,i)=>attr[['getX','getY','getZ'][i%3]](Math.floor(i/3)));
  const positions=array(base.attributes.position),normals=array(base.attributes.normal);
  const meshes=[{mesh,base,positions,normals}];
  model.scene.updateMatrixWorld(true);
  const faceAnchor=new THREE.Vector3(...f03BindPoint(0,-.48,.170)).applyMatrix4(mesh.matrixWorld);
  function createBuffer(){
    const geometry=new THREE.BufferGeometry().setIndex(base.index);
    for(const [name,attr] of Object.entries(base.attributes))geometry.setAttribute(name,attr);
    geometry.setAttribute('position',new THREE.BufferAttribute(positions.slice(),3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('normal',new THREE.BufferAttribute(normals.slice(),3).setUsage(THREE.DynamicDrawUsage));
    return [geometry];
  }
  let prepared;
  function prepare(parameters){
    if(prepared?.parameters===parameters)return prepared;
    const result=deformF03(positions,normals,makeF03Warp(parameters));
    const minAreaRatio=result.changed?verifyF03Triangles(positions,result.positions,base.index.array):1;
    return prepared={parameters,result,maxMm:result.maxMm,minAreaRatio};
  }
  function check(parameters){const {maxMm,minAreaRatio}=prepare(parameters);return {maxMm,minAreaRatio};}
  function evaluate(buffers,parameters){
    const {result,maxMm,minAreaRatio}=prepare(parameters),geometry=buffers[0];
    if(result.changed){
      geometry.attributes.position.array.set(result.positions);geometry.attributes.normal.array.set(result.normals);
      geometry.attributes.position.needsUpdate=geometry.attributes.normal.needsUpdate=true;
      geometry.computeBoundingBox();geometry.computeBoundingSphere();
    }
    return {maxMm,minAreaRatio,edited:[{geometry:result.changed?geometry:base,changedPositions:result.changed,visible:mesh.visible}]};
  }
  function display(result,motion){
    motion.restore();mesh.geometry=result.edited[0].geometry;model.scene.updateMatrixWorld(true);
  }
  return {meshes,faceAnchor,createBuffer,evaluate,display,check};
}
