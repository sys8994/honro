// Seal the authored HCE models and confirm the campaign's animation contract.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {EVALUATOR_VERSION,heroes} from '../../topview/face-editor/catalog.mjs';
import {loadGeometry,read} from './hce-assets.mjs';
import {readGlb,sha256} from './face-lite-glb.mjs';

const game=JSON.parse(await read('topview/assets/characters3d/manifest.json'));
const folder='topview/face-editor/';
const existing=JSON.parse(await read(folder+'candidates.json'));
const output={...existing};
for(const id of Object.keys(heroes)){
  // Published direct runtime and explicit preset bases must not be reverted by legacy generation.
  if(existing[id]?.runtime||existing[id]?.finishAsset)continue;
  const asset='candidates/'+id+'.glb', source='art/characters3d/hce-r3/'+id+'.blend';
  const [glb,blend,basis,base]=await Promise.all([
    read(folder+asset),read(source),read(folder+id+'-parts.json').then(JSON.parse),
    read('topview/assets/characters3d/'+id+'.glb')
  ]);
  assert.equal(sha256(glb),basis.baseAssetHash);
  assert.equal(sha256(blend),basis.sourceHash);
  assert.equal(sha256(base),game[id].glbSha256);
  const {document:candidate}=readGlb(glb),{document:official}=readGlb(base);
  const hair=candidate.materials.findIndex(m=>m.name==='HCE | Hair fibre');
  const texture=candidate.materials[hair]?.pbrMetallicRoughness?.baseColorTexture;
  assert.ok(candidate.images[candidate.textures[texture.index].source].bufferView>=0,id+' embedded hair image');
  const primitives=candidate.meshes.flatMap(mesh=>mesh.primitives).filter(p=>p.material===hair);
  assert.ok(primitives.length && primitives.every(p=>p.attributes['TEXCOORD_'+(texture.texCoord??0)]!==undefined &&
    p.attributes.COLOR_0!==undefined),id+' hair UV and palette');
  // Quantizing a mesh can insert nodes. All original joints and sockets
  // must still exist with the same parent and local bind transform.
  const nodes=new Map(candidate.nodes.map(node=>[node.name,node]));
  const parents=doc=>new Map(doc.nodes.flatMap((node)=> (node.children??[]).map(i=>[doc.nodes[i].name,node.name])));
  const baseParents=parents(official),candidateParents=parents(candidate);
  const joints=new Set(official.skins.flatMap(s=>s.joints));
  for(const index of joints){
    const node=official.nodes[index], actual=nodes.get(node.name);
    assert.ok(actual,id+': '+node.name);
    assert.equal(candidateParents.get(node.name),baseParents.get(node.name),id+' '+node.name+' parent');
    for(const path of ['translation','rotation','scale']){
      const a=node[path],b=actual[path];
      if(!a&&!b)continue;
      const unit=path==='rotation'?[0,0,0,1]:path==='scale'?[1,1,1]:[0,0,0];
      const dot=path==='rotation'?(a??unit).reduce((s,x,i)=>s+x*(b??unit)[i],0):1;
      assert.ok((a??unit).every((x,i)=>Math.abs(x-Math.sign(dot)*(b??unit)[i])<.00002),id+' '+node.name+' '+path);
    }
  }
  const animations=(await loadGeometry(glb)).animations;
  const clips=game[id].clips;
  assert.equal(animations.length,Object.keys(clips).length);
  for(const clip of animations)assert.ok(Math.abs(clip.duration-clips[clip.name])<1e-4,id+' '+clip.name);
  output[id]={id:id+'-surface-continuity-r3',evaluatorVersion:EVALUATOR_VERSION,asset,source,
    glbSha256:basis.baseAssetHash,sourceSha256:basis.sourceHash,clips};
  console.log(id,basis.baseAssetHash,Object.keys(clips).length+' clips');
}
await writeFile(folder+'candidates.json',JSON.stringify(output,null,2)+'\n');
