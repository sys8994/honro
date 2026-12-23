#!/usr/bin/env node
// Delivery pack for a figure with a close-up head. node pack.mjs in.glb out.glb   (HONRO_GLTF_TOOLS = folder with node_modules)
// Like tools/rebirth/pack-glb.mjs, but lids and lashes need a finer grid (1/65536 m) and the morph offsets are rounded too.
import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import {statSync} from 'node:fs';import {writeFile} from 'node:fs/promises';import path from 'node:path';
const need=createRequire(path.join(process.env.HONRO_GLTF_TOOLS??'/home/user/gltf-tools','x.js'));
const {NodeIO}=need('@gltf-transform/core'),{ALL_EXTENSIONS,EXTMeshoptCompression,KHRMeshQuantization}=need('@gltf-transform/extensions'),{quantize,reorder,prune,dedup}=need('@gltf-transform/functions'),{MeshoptEncoder,MeshoptDecoder}=need('meshoptimizer');
await MeshoptEncoder.ready;await MeshoptDecoder.ready;const [input,output]=process.argv.slice(2);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder}),doc=await io.read(input),seen=new Set();
const round=(a,g)=>{if(!a||seen.has(a)||!(a.getArray() instanceof Float32Array))return;seen.add(a);const v=a.getArray();for(let i=0;i<v.length;i++)v[i]=Math.round(v[i]*g)/g+0;a.setArray(v);};
for(const mesh of doc.getRoot().listMeshes())for(const prim of mesh.listPrimitives()){
  const fine=/head|eyes/.test(mesh.getName());round(prim.getAttribute('POSITION'),fine?65536:8192);
  for(const s of prim.listSemantics())if(/^TEXCOORD/.test(s))round(prim.getAttribute(s),fine?16384:8192);
  for(const t of prim.listTargets()){round(t.getAttribute('POSITION'),65536);round(t.getAttribute('NORMAL'),127);}
}
await doc.transform(dedup(),prune({keepLeaves:true,keepAttributes:true}),reorder({encoder:MeshoptEncoder,target:'size'}),quantize({pattern:/^(NORMAL|TANGENT|COLOR_|JOINTS_|WEIGHTS_)/,patternTargets:/^NORMAL$/,quantizeNormal:10,quantizeColor:8,quantizeWeight:8}));
doc.createExtension(KHRMeshQuantization).setRequired(true);doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
await writeFile(output,await io.writeBinary(doc));console.log((statSync(input).size/1e6).toFixed(2)+' MB →',(statSync(output).size/1e6).toFixed(2)+' MB');
