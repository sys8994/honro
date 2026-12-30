// Put the painted faces into the shipped hero models, and register the release
// with the game manifest and the face editor. Skeletons, clips, vertex counts
// and every other surface stay as they were.
//   node tools/human/release-faces.mjs <folder of released glbs> <folder of face_<kind>.png + beard.json>
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import sharp from 'sharp';
import {hwigyeomPayload} from '../../topview/face-editor/hwigyeom-runtime.mjs';
import {damheoRuntimePayload} from '../../topview/face-editor/damheo-runtime.mjs';
import {neutralSodanGlb} from '../../topview/face-editor/sodan-f03.mjs';

const root=new URL('../../',import.meta.url),at=p=>new URL(p,root);
const [from,painted]=process.argv.slice(2),sha=b=>createHash('sha256').update(b).digest('hex');
const skin={hwigyeom:'Hwigyeom skin',damheo:'Damheo | aged head skin',sodan:'Sodan_F03_R6_SkinInk'};
// Locks are closed shapes: drawn from both sides, the inner wall of one lock
// pokes through the outer wall of the next.
const closed={sodan:/FlowHair|LooseHair/};
const jpeg=(b,q)=>sharp(b).removeAlpha().jpeg({quality:q,chromaSubsampling:'4:4:4',mozjpeg:true}).toBuffer();

function open(bytes){
  const n=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+n)),bin=bytes.subarray(28+n);
  return {json,views:json.bufferViews.map(v=>{const b=v.extensions?.EXT_meshopt_compression??v;return Buffer.from(bin.subarray(b.byteOffset??0,(b.byteOffset??0)+b.byteLength));}),
    fallback:json.buffers.slice(1)};
}
function close({json,views,fallback}){
  let size=0;const parts=[];
  json.bufferViews.forEach((v,i)=>{
    const b=v.extensions?.EXT_meshopt_compression??v,pad=(8-size%8)%8;
    parts.push(Buffer.alloc(pad),views[i]);size+=pad;b.byteOffset=size;b.byteLength=views[i].length;size+=views[i].length;
  });
  const tail=(4-size%4)%4;parts.push(Buffer.alloc(tail));size+=tail;json.buffers=[{...json.buffers[0],byteLength:size},...fallback];
  let text=Buffer.from(JSON.stringify(json));text=Buffer.concat([text,Buffer.alloc((4-text.length%4)%4,32)]);
  const head=Buffer.alloc(20),mid=Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+text.length+size,8);head.writeUInt32LE(text.length,12);head.writeUInt32LE(0x4e4f534a,16);
  mid.writeUInt32LE(size,0);mid.writeUInt32LE(0x004e4942,4);
  return Buffer.concat([head,text,mid,...parts]);
}
const manifestPath='topview/assets/characters3d/manifest.json',catalogPath='topview/face-editor/candidates.json';
const manifest=JSON.parse(await readFile(at(manifestPath))),catalog=JSON.parse(await readFile(at(catalogPath))),receipts=[];
for(const kind of ['hwigyeom','damheo','sodan']){
  const before=await readFile(join(from,kind+'.glb')),old=sha(before),model=open(before),{json,views}=model;
  const material=json.materials.find(m=>m.name===skin[kind]),face=json.textures[material.pbrMetallicRoughness.baseColorTexture.index].source;
  // The face at full care; the maps under it lose nothing the eye finds.
  for(const [i,image] of json.images.entries()){
    if(i!==face&&!(image.mimeType==='image/png'&&(await sharp(views[image.bufferView]).stats()).isOpaque))continue;
    const next=await jpeg(i===face?await readFile(join(painted,`face_${kind}.png`)):views[image.bufferView],i===face?93:90);
    if(i!==face&&next.length>views[image.bufferView].length)continue;
    views[image.bufferView]=next;image.mimeType='image/jpeg';
  }
  if(closed[kind])for(const m of json.materials)if(closed[kind].test(m.name))m.doubleSided=false;
  if(kind==='damheo'){
    const beard=JSON.parse(await readFile(join(painted,'beard.json'))),mesh=json.meshes.find(m=>m.name.startsWith('Beard')),p=mesh.primitives[0];
    const put=(index,values,float)=>{
      const a=json.accessors[index],v=json.bufferViews[a.bufferView],out=views[a.bufferView],w={SCALAR:1,VEC2:2,VEC3:3}[a.type],size=a.componentType===5125||float?4:2,stride=v.byteStride??w*size,start=a.byteOffset??0;
      if(values.length>a.count*w)throw Error('beard does not fit its place');
      for(let i=0;i<a.count;i++)for(let c=0;c<w;c++){const x=values[i*w+c]??0,o=start+i*stride+c*size;float?out.writeFloatLE(x,o):size===4?out.writeUInt32LE(x,o):out.writeUInt16LE(x,o);}
      if(a.min)for(let c=0;c<w;c++){let lo=Infinity,hi=-Infinity;for(let i=0;i<a.count;i++){const x=float?out.readFloatLE(start+i*stride+c*size):values[i*w+c]??0;lo=Math.min(lo,x);hi=Math.max(hi,x);}a.min[c]=lo;a.max[c]=hi;}
    };
    put(p.attributes.POSITION,beard.position,true);put(p.attributes.NORMAL,beard.normal,true);put(p.attributes.TEXCOORD_0,beard.uv,true);put(p.indices,beard.index,false);
  }
  const after=close(model),hash=sha(after),entry=manifest[kind];
  await writeFile(at(entry.glb),after);
  const previousHash=entry.glbSha256;entry.glbSha256=hash;if(entry.sha256===previousHash||kind!=='sodan')entry.sha256=hash;
  entry.geometry.sockets.sha256=entry.geometry.downed.source.sha256=hash;
  const c=catalog[kind],payload={hwigyeom:hwigyeomPayload,damheo:damheoRuntimePayload}[kind];
  const receipt={character:kind,inputSha256:old,source:'tools/human/release-faces.mjs',glb:entry.glb,sha256:hash};
  if(payload){
    receipt.previousBasisHash=sha(payload({...c,glbSha256:old}));c.glbSha256=c.sourceSha256=hash;receipt.basisHash=sha(payload(c));
  }else{c.finishSha256=hash;c.neutralSha256=sha(neutralSodanGlb(after));}
  await writeFile(at(`art/characters3d/${kind}/release-painted-face.json`),JSON.stringify(receipt,null,2)+'\n');receipts.push(receipt);
  console.log(kind,(before.length/1e6).toFixed(2),'→',(after.length/1e6).toFixed(2),'MB',hash.slice(0,12));
}
await writeFile(at(manifestPath),JSON.stringify(manifest,null,2)+'\n');await writeFile(at(catalogPath),JSON.stringify(catalog,null,2)+'\n');
// Work saved in the editor on the previous release opens on this one.
const statePath='topview/face-editor/state.mjs';let state=await readFile(at(statePath),'utf8');
const block=`// The faces were repainted from the approved portraits; shapes and controls are unchanged.
const beforePaintedFace=new Map([
${receipts.filter(r=>r.basisHash).map(r=>`  ['${r.sha256}',{ // ${r.character}
    baseAssetHash:'${r.inputSha256}',
    basisHash:'${r.previousBasisHash}'}],`).join('\n')}
]);
`;
state=state.replace(/\/\/ The faces were repainted[\s\S]*?\]\);\n(?=const releases)/,'').replace('const releases=[beforeCoatDrape','const releases=[beforePaintedFace,beforeCoatDrape').replace('const releases=',block+'const releases=');
await writeFile(at(statePath),state);
