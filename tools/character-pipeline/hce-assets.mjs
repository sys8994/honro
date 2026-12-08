import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {GLTFLoader, MeshoptDecoder, THREE} from '../../topview/characters/world-api.mjs';
import {basisPayload} from '../../topview/face-editor/view.mjs';
import {unpackBasis} from '../../topview/face-editor/shape.mjs';
import {EVALUATOR_VERSION, heroes} from '../../topview/face-editor/catalog.mjs';
import {partBasis} from '../../topview/face-editor/character-shape.mjs';
import {readGlb,sha256} from './face-lite-glb.mjs';

export const root = fileURLToPath(new URL('../../',import.meta.url));
export const read = path => readFile(resolve(root,path));
const buffer = b => new Uint8Array(b).buffer;
export const loadGeometry = bytes=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .register(()=>({name:'HceToolTextures',loadTexture:()=>Promise.resolve(new THREE.Texture())}))
  .parseAsync(buffer(bytes),'');
export async function localCandidate(id){
  if(!Object.hasOwn(heroes,id))throw Error('Unknown HCE character.');
  return JSON.parse(await read('topview/face-editor/candidates.json'))[id];
}

export async function localBasis(id){
  if(!Object.hasOwn(heroes,id))throw Error('Unknown HCE character.');
  const prefix='topview/face-editor/';
  const [candidate,metadata,parts,oldMetadata,oldFields]=await Promise.all([
    localCandidate(id),
    read(prefix+id+'-parts.json'),read(prefix+id+'-parts.bin'),
    ...id==='seolo'?[read(prefix+'seolo-basis.json'),read(prefix+'seolo-basis.bin')]:[]
  ]);
  const hash=sha256(basisPayload(...[metadata,parts,oldMetadata,oldFields].map(b=>b&&buffer(b))));
  const face=oldMetadata?unpackBasis(JSON.parse(oldMetadata),buffer(oldFields),hash):null;
  const data=JSON.parse(metadata);
  if(!data.surface||data.baseAssetHash!==candidate.glbSha256||data.sourceHash!==candidate.sourceSha256||
    candidate.evaluatorVersion!==EVALUATOR_VERSION||id!==data.characterId)throw Error('HCE candidate and basis disagree.');
  return partBasis({...data,candidateId:candidate.id},buffer(parts),hash,face);
}

export async function inspectBind(id,candidate){
  if(!Object.hasOwn(heroes,id))throw Error('Unknown HCE character.');
  const entry=candidate?null:await localCandidate(id);
  const bytes=await read(candidate??'topview/face-editor/'+entry.asset);
  const manifest=JSON.parse(await read('topview/assets/characters3d/manifest.json'))[id];
  const {document}=readGlb(bytes);
  const model=await loadGeometry(bytes);
  model.scene.updateMatrixWorld(true);
  const meshes=[];
  const p=new THREE.Vector3();
  const exact=new THREE.Vector3();
  const baseAssetHash=sha256(bytes);
  if(entry&&baseAssetHash!==entry.glbSha256)throw Error('HCE GLB hash differs from the candidate catalog.');
  for(const [object,assoc] of model.parser.associations){
    if(!object.isMesh||assoc.meshes===undefined)continue;
    const source=document.nodes.map((n,i)=>n.mesh===assoc.meshes?i:-1).filter(i=>i>=0);
    if(source.length!==1)throw Error('Expected a unique GLB geometry owner.');
    const skin=object.skeleton;
    const transform=skin?skin.bones[0].matrixWorld.clone().multiply(skin.boneInverses[0]):object.matrixWorld;
    const attr=object.geometry.attributes.position;
    const points=[];
    for(let i=0;i<attr.count;i++){
      p.fromBufferAttribute(attr,i);
      if(skin)object.applyBoneTransform(i,exact.copy(p)).applyMatrix4(object.matrixWorld);
      p.applyMatrix4(transform);
      if(skin&&p.distanceTo(exact)>.000005)throw Error('Inconsistent shipping bind transform.');
      points.push([p.x,-p.z,p.y]);
    }
    meshes.push({node:source[0],primitive:assoc.primitives??0,name:object.name,count:attr.count,
      transform:transform.elements,points,triangles:Array.from(object.geometry.index.array)});
  }
  const positions=new Map([...model.parser.associations].filter(([,a])=>a.nodes!==undefined).map(([o,a])=>[a.nodes,o.matrixWorld.elements]));
  const nodes=document.nodes.map((n,i)=>({name:n.name,matrix:positions.get(i),children:n.children}));
  return {baseAssetHash,characterId:id,meshes,nodes,height:manifest.heightM};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [id,output,option,candidate,...extra]=process.argv.slice(2);
  if(!output||option&&(option!=='--asset'||!candidate)||extra.length)
    throw Error('Usage: node hce-assets.mjs HERO bind.json [--asset candidate.glb]');
  await writeFile(output,JSON.stringify(await inspectBind(id,candidate)));
}
