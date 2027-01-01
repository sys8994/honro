#!/usr/bin/env node
// node tools/rebirth/pack-glb.mjs <folder with node_modules> in.glb out.glb
// Lossless-looking delivery pack: positions rounded to a 1/8192 m grid but kept
// as floats (the vegetation shaders read local metres), small channels
// quantised, everything reordered and written with EXT_meshopt_compression.
// Needs @gltf-transform/{core,extensions,functions}@4, meshoptimizer and sharp.
import {createRequire} from 'node:module';
import {statSync} from 'node:fs';
import {writeFile} from 'node:fs/promises';
import path from 'node:path';
const [,,deps,input,output]=process.argv,need=createRequire(path.resolve(deps,'x.js'));
const {NodeIO}=need('@gltf-transform/core'),{ALL_EXTENSIONS,EXTMeshoptCompression,KHRMeshQuantization}=need('@gltf-transform/extensions');
const {quantize,reorder,prune,dedup,weld}=need('@gltf-transform/functions');
const {MeshoptEncoder,MeshoptDecoder}=need('meshoptimizer');
await MeshoptEncoder.ready;await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(input);
// Occlusion, roughness and metalness carry no detail at arm's length: 1K is enough.
const sharp=need('sharp');
for(const texture of doc.getRoot().listTextures()){
  const size=texture.getSize();
  const small=/_orm/.test(texture.getName())||/jumo-rebirth/.test(input)&&!/skin/i.test(texture.getName());
  if(!size||!small||Math.max(...size)<=1024)continue;
  texture.setImage(new Uint8Array(await sharp(Buffer.from(texture.getImage())).resize({width:Math.round(size[0]*1024/Math.max(...size))}).webp({quality:86}).toBuffer())).setMimeType('image/webp');
}
const round=array=>{for(let i=0;i<array.length;i++)array[i]=Math.round(array[i]*8192)/8192;return array;};
const seen=new Set();
for(const mesh of doc.getRoot().listMeshes())for(const prim of mesh.listPrimitives()){
  const p=prim.getAttribute('POSITION');
  if(p&&!seen.has(p)&&p.getArray() instanceof Float32Array){seen.add(p);p.setArray(round(p.getArray()));}
  // Tiled bark and boards run past 1; halve the noise in their floats instead.
  for(const s of prim.listSemantics())if(/^TEXCOORD/.test(s)){
    const uv=prim.getAttribute(s);
    if(!seen.has(uv)&&uv.getArray() instanceof Float32Array){seen.add(uv);uv.setArray(round(uv.getArray()));}
  }
}
// Far tiers are meshes no node shows, drawn from the vertices of the full one
// (topview/src/actor-lods.mjs). They wait outside while the rest is tidied, and
// the vertices they count on keep their numbers.
const tiers=doc.getRoot().listMeshes().filter(m=>/^tier\d\|/.test(m.getName())).map(m=>{
  const row={name:m.getName(),lists:m.listPrimitives().map(p=>p.getIndices().getArray().slice())};
  for(const p of m.listPrimitives())p.dispose();m.dispose();return row;
});
const count=()=>doc.getRoot().listMeshes().flatMap(m=>m.listPrimitives().map(p=>p.getAttribute('POSITION').getCount())).join();
const before=count(),tidy=prune({keepLeaves:true,keepAttributes:true});
await doc.transform(dedup(),...tiers.length?[tidy]:[weld(),tidy,reorder({encoder:MeshoptEncoder,target:'size'})],
  quantize({pattern:/^(NORMAL|TANGENT|COLOR_|JOINTS_|WEIGHTS_)/,quantizeNormal:10,quantizeColor:8,quantizeWeight:8}));
if(tiers.length&&count()!==before)throw Error('the vertices under the far tiers were renumbered');
for(const {name,lists} of tiers){
  const near=doc.getRoot().listMeshes().find(m=>m.getName()===name.split('|')[1]),mesh=doc.createMesh(name);
  lists.forEach((list,i)=>{
    const from=near.listPrimitives()[i];
    mesh.addPrimitive(doc.createPrimitive().setAttribute('POSITION',from.getAttribute('POSITION')).setMaterial(from.getMaterial())
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(list).setBuffer(doc.getRoot().listBuffers()[0])));
  });
}
doc.createExtension(KHRMeshQuantization).setRequired(true);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
await writeFile(output,await io.writeBinary(doc));
console.log(path.basename(input),(statSync(input).size/1e6).toFixed(2)+' MB →',(statSync(output).size/1e6).toFixed(2)+' MB');
