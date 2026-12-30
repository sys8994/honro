#!/usr/bin/env node
// node tools/assets-lite/actors.mjs <folder with node_modules> [kind …]
// Writes the delivery model of each person the game draws close and far:
// topview/assets/characters3d/runtime/<kind>.glb and src/actor-delivery-data.mjs. The canonical
// GLB beside it is only read — the face editor, the motion packs and the actor
// geometry stay on that file. Rerun this after a canonical GLB changes; until
// then the game draws the canonical one (src/actor-lods.mjs).
// Needs @gltf-transform/{core,extensions,functions}@4 and meshoptimizer.
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {halve,webp} from './pictures.mjs';

const [,,deps,...only]=process.argv,need=createRequire(path.resolve(deps,'x.js'));
const {NodeIO,Accessor,Primitive}=need('@gltf-transform/core'),{ALL_EXTENSIONS,EXTMeshoptCompression,EXTTextureWebP,KHRMeshQuantization}=need('@gltf-transform/extensions');
const {quantize,prune}=need('@gltf-transform/functions'),{MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier}=need('meshoptimizer');
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready]);
const root=fileURLToPath(new URL('../../',import.meta.url)),out=root+'topview/assets/characters3d/runtime/';

const rebirth='topview/assets/rebirth/characters/',heroes='topview/assets/characters3d/';
// `packed`: every clip comes from the motion pack. `cards`: hair and beard, open
// ribbons whose edges may move. `drop`: pictures that keep only their next level.
export const models={
  seolo:{source:rebirth+'seolo-human.glb',packed:true,cards:/^HM_(hair|strand)$/,drop:/^HM_(hair|strand)$/},
  jumo:{source:rebirth+'jumo-rebirth.glb',cards:/^RB_hair/,drop:/^RB_skin/},
  damheo:{source:heroes+'damheo.glb',packed:true,cards:/strands$/},
  hwigyeom:{source:heroes+'hwigyeom.glb',packed:true,cards:/^(Groom|Beard)$/},
  sodan:{source:heroes+'sodan.glb',packed:true,cards:/Hair$|Undercoat$/},
};
// The surface may leave the sculpt by this many metres on each tier; src/actor-lods.mjs
// shows a tier only where that is half a pixel or less.
export const slack=[.0015,.004,.010];

const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const round=(a,grid)=>{for(let i=0;i<a.length;i++)a[i]=Math.round(a[i]*grid)/grid;return a;};
const floats=accessor=>{const size=accessor.getElementSize(),v=[],a=new Float32Array(accessor.getCount()*size);for(let i=0;i<accessor.getCount();i++){accessor.getElement(i,v);a.set(v,i*size);}return a;};

// Triangles are chosen again among the same vertices, so one buffer serves every tier.
function tiers(prim,skin,cards,face){
  const at=floats(prim.getAttribute('POSITION')),count=at.length/3,index=Uint32Array.from(prim.getIndices().getArray());
  const low=[9,9,9],high=[-9,-9,-9];for(let i=0;i<at.length;i++){low[i%3]=Math.min(low[i%3],at[i]);high[i%3]=Math.max(high[i%3],at[i]);}
  const extent=Math.max(...high.map((h,k)=>h-low[k]));
  const normal=floats(prim.getAttribute('NORMAL')),uv=prim.getAttribute('TEXCOORD_0')&&floats(prim.getAttribute('TEXCOORD_0'));
  // Where a vertex is held: the weighted middle of its joints. Two that move differently do not merge.
  const joint=prim.getAttribute('JOINTS_0'),weight=prim.getAttribute('WEIGHTS_0'),hold=new Float32Array(count*3);
  if(joint&&skin){
    const inverse=skin.getInverseBindMatrices(),rest=skin.listJoints().map((_,i)=>{const m=inverse.getElement(i,[]);return [0,1,2].map(r=>-(m[r*4]*m[12]+m[r*4+1]*m[13]+m[r*4+2]*m[14]));}),j=[],w=[];
    for(let i=0;i<count;i++){joint.getElement(i,j);weight.getElement(i,w);for(let k=0;k<4;k++)for(let c=0;c<3;c++)hold[i*3+c]+=w[k]*rest[j[k]][c];}
  }
  let world=0,flat=0;
  if(uv)for(let i=0;i<index.length;i+=3){
    const [a,b,c]=index.subarray(i,i+3),p=(k,l)=>at[k*3+l]-at[a*3+l],q=(k,l)=>uv[k*2+l]-uv[a*2+l];
    world+=Math.hypot(p(b,1)*p(c,2)-p(b,2)*p(c,1),p(b,2)*p(c,0)-p(b,0)*p(c,2),p(b,0)*p(c,1)-p(b,1)*p(c,0));flat+=Math.abs(q(b,0)*q(c,1)-q(c,0)*q(b,1));
  }
  const metres=flat?Math.sqrt(world/flat):0,shade=prim.getAttribute('COLOR_0'),rows=new Float32Array(count*11),tint=[];
  for(let i=0;i<count;i++){rows.set(normal.subarray(i*3,i*3+3),i*11);if(uv)rows.set(uv.subarray(i*2,i*2+2),i*11+3);rows.set(hold.subarray(i*3,i*3+3),i*11+5);if(shade)rows.set(shade.getElement(i,tint).slice(0,3),i*11+8);}
  return slack.map(error=>{
    // Expressions move a face where the sculpt stands still: keep it twice as close.
    if(face)error/=2;
    // A turned normal of .4, a slipped texture of twice the slack, a hold .06 m off
    // or a baked shade .2 off costs as much as the slack itself.
    const share=error/extent,weights=[...Array(3).fill(share/.4),...Array(2).fill(metres/extent/2),...Array(3).fill(share/.06),...Array(3).fill(share/.2)];
    const [result]=MeshoptSimplifier.simplifyWithAttributes(index,at,3,rows,11,weights,null,0,error,['ErrorAbsolute',...(cards?[]:['LockBorder'])]);
    return result;
  });
}

const face=/^HM_(skin|eye)|^Hwigyeom skin$|aged head skin$|_SkinInk$|^RB_face_/;
const table=root+'topview/src/actor-delivery-data.mjs',list=await import(table).then(m=>({...m.delivery}),()=>({}));
await mkdir(out,{recursive:true});
for(const [kind,{source,packed,cards,drop}] of Object.entries(models)){
  if(only.length&&!only.includes(kind))continue;
  const bytes=await readFile(root+source),doc=await io.readBinary(bytes),scene=doc.getRoot();
  if(packed)for(const clip of scene.listAnimations()){for(const x of [...clip.listChannels(),...clip.listSamplers()])x.dispose();clip.dispose();}
  // Pictures: WebP at the sculpt's own size, unless no camera reaches the finest level.
  const roles=new Map();
  for(const m of scene.listMaterials())for(const [picture,role] of [[m.getBaseColorTexture(),'color'],[m.getEmissiveTexture(),'color'],[m.getNormalTexture(),'normal'],[m.getMetallicRoughnessTexture(),'data'],[m.getOcclusionTexture(),'data']])
    if(picture){const row=roles.get(picture)??{role,names:[]};if(role==='color')row.role=role;row.names.push(m.getName());roles.set(picture,row);}
  for(const [picture,{role,names}] of roles){
    let image=Buffer.from(picture.getImage()),small=drop&&names.every(name=>drop.test(name));
    if(small)image=await halve(image,role);
    const next=await webp(image,role,92);
    if(small||next.length<picture.getImage().length*.8)picture.setImage(new Uint8Array(next)).setMimeType('image/webp');
  }
  doc.createExtension(EXTTextureWebP).setRequired(true);
  // Vertex order is kept: the face reads its landmarks from these skins.
  const seen=new Set();
  for(const mesh of scene.listMeshes())for(const prim of mesh.listPrimitives())for(const name of prim.listSemantics()){
    const row=prim.getAttribute(name);
    if(seen.has(row)||!(row.getArray() instanceof Float32Array))continue;
    seen.add(row);
    if(name==='POSITION')round(row.getArray(),32768);
    if(/^TEXCOORD/.test(name))round(row.getArray(),16384);
  }
  await doc.transform(prune({keepLeaves:true,keepAttributes:true}),
    quantize({pattern:/^(NORMAL|TANGENT|COLOR_|JOINTS_|WEIGHTS_)/,quantizeNormal:12,quantizeColor:8,quantizeWeight:8}));
  const skins=new Map();for(const node of scene.listNodes())if(node.getMesh())skins.set(node.getMesh(),node.getSkin());
  const buffer=scene.listBuffers()[0],table=[];
  for(const mesh of scene.listMeshes()){
    const rows=mesh.listPrimitives().map(prim=>tiers(prim,skins.get(mesh),cards.test(prim.getMaterial()?.getName()??''),face.test(prim.getMaterial()?.getName()??'')));
    table.push([mesh.getName(),mesh.listPrimitives().map((p,i)=>[p.getIndices().getCount(),...rows[i].map(r=>r.length)].map(n=>n/3))]);
    slack.forEach((_,t)=>{
      const far=doc.createMesh(`tier${t+1}|${mesh.getName()}`);
      for(const [i,prim] of mesh.listPrimitives().entries()){
        const index=rows[i][t],wide=prim.getAttribute('POSITION').getCount()>65535;
        far.addPrimitive(doc.createPrimitive().setMode(Primitive.Mode.TRIANGLES).setAttribute('POSITION',prim.getAttribute('POSITION'))
          .setIndices(doc.createAccessor().setType(Accessor.Type.SCALAR).setArray(wide?index:Uint16Array.from(index)).setBuffer(buffer)));
      }
    });
  }
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
  const packedBytes=Buffer.from(await io.writeBinary(doc)),sha=b=>createHash('sha256').update(b).digest('hex');
  await writeFile(out+kind+'.glb',packedBytes);
  const sums=[0,1,2,3].map(t=>table.reduce((s,[,prims])=>s+prims.reduce((n,p)=>n+p[t],0),0));
  list[kind]={source,sourceSha256:sha(bytes),sha256:sha(packedBytes),bytes:packedBytes.length,triangles:sums};
  console.log(kind,(bytes.length/1e6).toFixed(2),'→',(packedBytes.length/1e6).toFixed(2),'MB; triangles',sums.join(' / '));
  if(process.env.TABLE)for(const [name,prims] of table)console.log('   ',name,prims.map(p=>p.join('/')).join('  '));
}
await writeFile(table,'// Written by tools/assets-lite/actors.mjs.\nexport const delivery='+JSON.stringify(list,null,1)+';\n');
