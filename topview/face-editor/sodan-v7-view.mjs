import {THREE} from '../characters/world-api.mjs';
import {V7_COUNTS, makeV7Warp, makeV7DirectWarp, makeV7WideWarp, deformV7, verifyV7Triangles} from './sodan-v7.mjs';

// Match by GLTFLoader primitive association, not generated mesh name or order.
export function v7CharacterEditor(model,{direct=false,wide=false}={}){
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
  let prepared;
  function prepare(parameters){
    if(prepared?.parameters===parameters)return prepared;
    const warp=(wide?makeV7WideWarp:direct?makeV7DirectWarp:makeV7Warp)(parameters);
    let maxMm=0,minAreaRatio=1;
    // Stage every primitive before touching any currently displayed buffer.
    // A rejected slider cannot leave the face half-updated.
    const results=meshes.map((m,i)=>{
      const d=deformV7(m.positions,m.normals,i,warp);
      if(d.changed){
        if(direct)minAreaRatio=Math.min(minAreaRatio,verifyV7Triangles(m.positions,d.positions,m.base.index.array));
        for(let j=0;j<d.positions.length;j+=3)
          maxMm=Math.max(maxMm,1000*Math.hypot(d.positions[j]-m.positions[j],d.positions[j+1]-m.positions[j+1],d.positions[j+2]-m.positions[j+2]));
      }
      return d;
    });
    return prepared={parameters,results,maxMm,minAreaRatio};
  }
  function check(parameters){const {maxMm,minAreaRatio}=prepare(parameters);return {maxMm,minAreaRatio};}
  function evaluate(buffers,parameters,hidden=[]){
    const {results,maxMm,minAreaRatio}=prepare(parameters);
    return {maxMm,minAreaRatio,edited:meshes.map((m,i)=>{
      const geometry=buffers[i],p=geometry.attributes.position,n=geometry.attributes.normal,result=results[i];
      if(result.changed){
        p.array.set(result.positions);n.array.set(result.normals);
        p.needsUpdate=n.needsUpdate=true;
        geometry.computeBoundingBox();geometry.computeBoundingSphere();
      }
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
  return {meshes,faceAnchor,createBuffer,evaluate,display,check};
}
