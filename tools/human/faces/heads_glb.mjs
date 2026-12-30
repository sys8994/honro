import {createRequire} from 'node:module';import fs from 'node:fs';
const need=createRequire(process.env.HONRO_GLTF_TOOLS+'/x.js');
const {NodeIO,Document}=need('@gltf-transform/core'),{ALL_EXTENSIONS,EXTMeshoptCompression,KHRMeshQuantization}=need('@gltf-transform/extensions'),{quantize,reorder}=need('@gltf-transform/functions'),{MeshoptEncoder}=need('meshoptimizer');await MeshoptEncoder.ready;
const src=JSON.parse(fs.readFileSync(process.argv[2])),doc=new Document(),buf=doc.createBuffer(),scene=doc.createScene();
for(const [name,m] of Object.entries(src)){
  const a=(t,v)=>doc.createAccessor().setType(t).setArray(v).setBuffer(buf),g=(v,q)=>Float32Array.from(v,x=>Math.round(x*q)/q);
  const prim=doc.createPrimitive().setIndices(a('SCALAR',new Uint16Array(m.i))).setAttribute('POSITION',a('VEC3',g(m.p,16384))).setAttribute('NORMAL',a('VEC3',new Float32Array(m.n))).setAttribute('TEXCOORD_0',a('VEC2',g(m.u,8192)));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
}
await doc.transform(reorder({encoder:MeshoptEncoder,target:'size'}),quantize({pattern:/^NORMAL$/,quantizeNormal:8}));
doc.createExtension(KHRMeshQuantization).setRequired(true);doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder}),out=await io.writeBinary(doc);fs.writeFileSync(process.argv[3],out);console.log(out.length);
