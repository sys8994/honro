import {hwigyeomBasis,hwigyeomPayload} from '../../topview/face-editor/hwigyeom-runtime.mjs';
import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {THREE} from '../../topview/characters/world-api.mjs';
import {basisPayload} from '../../topview/face-editor/view.mjs';
import {unpackBasis} from '../../topview/face-editor/shape.mjs';
import {EVALUATOR_VERSION, heroes} from '../../topview/face-editor/catalog.mjs';
import {partBasis} from '../../topview/face-editor/character-shape.mjs';
import {V7_ID,V7_DIRECT_ID,V7_WIDE_ID,V7_HASH,v7Basis,v7BasisPayload,v7R1BasisPayload,directBasis,directBasisPayload,wideBasis,wideBasisPayload} from '../../topview/face-editor/sodan-v7.mjs';
import {F03_ID,F03_HASH,F03_R6_ID,F03_R6_HASH,f03Basis,f03BasisPayload,f03R6Basis,f03R6BasisPayload} from '../../topview/face-editor/sodan-f03.mjs';
import {R3_DERIVED_HASH} from '../../topview/face-editor/sodan-surface-r3.mjs';
import {parseModel,readGlb,sha256} from './face-lite-glb.mjs';
import {seoloRuntimeBasis,seoloRuntimePayload} from '../../topview/face-editor/seolo-runtime.mjs';
import {damheoRuntimeBasis,damheoRuntimePayload} from '../../topview/face-editor/damheo-runtime.mjs';

export const root = fileURLToPath(new URL('../../',import.meta.url));
export const read = path => readFile(resolve(root,path));
const buffer = b => new Uint8Array(b).buffer;
export const loadGeometry = parseModel;
export async function localCandidate(id,{legacy=false,mode='f03',seoloLegacy=false,seoloPrior=false,hwigyeomLegacy=false,hwigyeomPrior=false,damheoLegacy=false}={}){
  if(!Object.hasOwn(heroes,id))throw Error('Unknown HCE character.');
  const candidate=JSON.parse(await read('topview/face-editor/candidates.json'))[id];
  return id==='damheo'&&damheoLegacy?candidate.legacy:id==='hwigyeom'&&hwigyeomLegacy?candidate.legacy:id==='hwigyeom'&&hwigyeomPrior?candidate.priorRuntime:id==='seolo'&&seoloLegacy?candidate.legacy:id==='seolo'&&seoloPrior?candidate.priorRuntime:id==='sodan'&&(legacy||mode==='legacy')?candidate.legacy:
    id==='sodan'&&mode==='v7'?candidate.v7:id==='sodan'&&mode==='r6'?candidate.r6:candidate;
}

export async function localBasis(id,options){
  if(!Object.hasOwn(heroes,id))throw Error('Unknown HCE character.');
  const prefix='topview/face-editor/';
  const candidate=await localCandidate(id,options);
  if(id==='damheo'&&candidate.runtime){
    if(candidate.evaluatorVersion!==EVALUATOR_VERSION)throw Error('HCE Damheo evaluator identity mismatch.');
    return damheoRuntimeBasis(candidate,sha256(Buffer.from(damheoRuntimePayload(candidate))));
  }
  if(id==='hwigyeom'&&candidate.runtime)return hwigyeomBasis(candidate,sha256(Buffer.from(hwigyeomPayload(candidate))));
  if(id==='seolo'&&candidate.runtime){
    if(candidate.evaluatorVersion!==EVALUATOR_VERSION)throw Error('HCE Seolo evaluator identity mismatch.');
    return seoloRuntimeBasis(candidate,sha256(Buffer.from(seoloRuntimePayload(candidate))));
  }
  if([F03_ID,F03_R6_ID].includes(candidate.id)){
    const old=candidate.id===F03_R6_ID,hash=old?F03_R6_HASH:F03_HASH;
    if(id!=='sodan'||candidate.glbSha256!==hash||candidate.sourceSha256!==hash||(!old&&candidate.derivedSha256!==R3_DERIVED_HASH)||candidate.evaluatorVersion!==EVALUATOR_VERSION)
      throw Error('HCE F03 candidate identity mismatch.');
    return (old?f03R6Basis:f03Basis)(sha256(Buffer.from((old?f03R6BasisPayload:f03BasisPayload)())));
  }
  if([V7_ID,V7_DIRECT_ID,V7_WIDE_ID].includes(candidate.id)){
    if(id!=='sodan'||candidate.glbSha256!==V7_HASH||candidate.sourceSha256!==V7_HASH||candidate.evaluatorVersion!==EVALUATOR_VERSION)
      throw Error('HCE V7 candidate identity mismatch.');
    const r2BasisHash=sha256(Buffer.from(v7BasisPayload()));
    const r3BasisHash=sha256(Buffer.from(directBasisPayload()));
    const basis=candidate.id===V7_WIDE_ID?wideBasis(sha256(Buffer.from(wideBasisPayload()))):candidate.id===V7_DIRECT_ID?directBasis(r3BasisHash):v7Basis(r2BasisHash);
    return {...basis,r3BasisHash,r2BasisHash,r1BasisHash:sha256(Buffer.from(v7R1BasisPayload()))};
  }
  const [metadata,parts,oldMetadata,oldFields]=await Promise.all([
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
  const entry=candidate?null:await localCandidate(id,{legacy:id==='sodan'});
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
