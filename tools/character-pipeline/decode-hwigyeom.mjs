// Decode Meshopt streams for authoring. Preserve the quantized rest transform.
import {readFileSync,writeFileSync} from 'node:fs';
import {MeshoptDecoder} from '../../topview/characters/world-api.mjs';
import {readGlb,sha256} from './face-lite-glb.mjs';
const [source,dest]=process.argv.slice(2);
const bytes=readFileSync(source);
if(sha256(bytes)!=="d9cafb523751b38bc13284f03ee2367005d50913c8e5e39bdaca62f3d2b482d8")throw Error("Use the Hwigyeom body from 70be51a");
const {document:g,bin}=readGlb(bytes);
await MeshoptDecoder.ready;
const chunks=[];let size=0;
for (const v of g.bufferViews) {
 const e=v.extensions?.EXT_meshopt_compression;
 let data;
 if (e) {
  data=new Uint8Array(e.count*e.byteStride);
  MeshoptDecoder.decodeGltfBuffer(data,e.count,e.byteStride,bin.subarray(e.byteOffset??0,(e.byteOffset??0)+e.byteLength),e.mode,e.filter??'NONE');
  delete v.extensions;
 } else data=bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);
 v.buffer=0;v.byteOffset=size;v.byteLength=data.length;
 const pad=(-data.length)&3;chunks.push(data,Buffer.alloc(pad));size+=data.length+pad;
}
g.buffers=[{byteLength:size}];
for (const key of ['extensionsUsed','extensionsRequired'])g[key]=g[key].filter(s=>s!=='EXT_meshopt_compression');
const doc=Buffer.from(JSON.stringify(g)),length=(doc.length+3)&~3;
const h=Buffer.alloc(28+length,32);
for(const [i,v] of [[0,0x46546c67],[4,2],[8,h.length+size],[12,length],[16,0x4e4f534a],[20+length,size],[24+length,0x004e4942]])h.writeUInt32LE(v,i);
doc.copy(h,20);
writeFileSync(dest,Buffer.concat([h,...chunks]));
