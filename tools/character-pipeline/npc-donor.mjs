// Read only the exposed face in bind space. Never re-export the party or HCE rig.
import {readFile} from 'node:fs/promises';
import {parseModel,readGlb} from './face-lite-glb.mjs';
import {THREE} from '../../topview/characters/world-api.mjs';

const donors={hwigyeom:'Hwigyeom skin',sodan:'Sodan_F03_R6_SkinInk',damheo:'Damheo | aged head skin'};
const faces={};
for(const [id,material] of Object.entries(donors)){
  const bytes=await readFile(new URL('../../topview/assets/characters3d/'+id+'.glb',import.meta.url));
  const {document:d,bin}=readGlb(bytes),model=await parseModel(bytes);
  const base=d.materials.find(m=>m.name===material).pbrMetallicRoughness.baseColorTexture;
  const view=d.bufferViews[d.images[d.textures[base.index].source].bufferView];
  model.scene.updateMatrixWorld(true);
  model.scene.traverse(mesh=>{
    if(mesh.material?.name!==material)return;
    const g=mesh.geometry,uv=g.attributes.uv,p=new THREE.Vector3();
    const vertices=Array.from({length:uv.count},(_,i)=>{
      mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld);
      return [...p.toArray(),uv.getX(i),uv.getY(i)];
    });
    const texture=bin.subarray(view.byteOffset,view.byteOffset+view.byteLength).toString('base64');
    faces[id]={vertices,texture,indices:[...g.index.array]};
  });
}
process.stdout.write(JSON.stringify(faces));
