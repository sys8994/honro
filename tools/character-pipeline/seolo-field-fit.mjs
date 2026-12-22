// Offline recut of the quantized body and the approved HCE donor.
// Input: git show ea7f8ea:topview/assets/characters3d/seolo.glb > base.glb
// node tools/character-pipeline/seolo-field-fit.mjs base.glb
// Then regenerate actor geometry, motion and launch sockets with:
// node topview/tools/sample-actor-geometry.mjs --model seolo
// node tools/character-pipeline/motion-p0/bake.mjs seolo
// node tools/character-pipeline/sample_seolo_launch.mjs topview/assets/characters3d/seolo.glb > topview/src/seolo-launch-sockets.mjs
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {readGlb,sha256} from './face-lite-glb.mjs';
import {bakeSeoloRuntimeGlb} from '../../topview/face-editor/seolo-runtime.mjs';

const input=await readFile(process.argv[2]);
const source=sha256(input);
// The vertex islands below belong only to the pinned layout.
assert.equal(source,'10b4785de02c0def2bebe45a1afd75bbc7b6901746e2a198c1c36f043bad0210');
const {document:g,bin}=readGlb(input);
const attrs=g.meshes[2].primitives[0].attributes;
const offset=key=>{
  const a=g.accessors[attrs[key]],v=g.bufferViews[a.bufferView];
  assert.ok(a.componentType===5122&&a.normalized&&v.byteStride===8);
  return v.byteOffset+(a.byteOffset??0);
};
const pos=offset('POSITION'),normal=offset('NORMAL');
const scale=1.1570430994033813/32767,origin=[.000016838312149,.620956862391142,.238678185298781];
const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
function cut(i,x,y,z){
  if(i<648){
    // Taper each leg about its own axis. Keep ankle and groin seams.
    const w=smooth((y-.34)/.13)*smooth((.95-y)/.35);
    const mid=(i<585?1:-1)*(.16-.054*smooth((y-.35)/.59));
    return [x-.30*w*(x-mid),y,z*(1-.21*w)];
  }
  // Shorten the overlapping panels. Retain room at the hip and the sash.
  const w=smooth((1.01-y)/.49),front=i<1360;
  const lift=front ? .105 : .078;
  return [x*(1-.175*w),y+lift*w,z*(1-.18*w)];
}
for(const [first,end] of [[522,648],[1235,1485]])for(let i=first;i<end;i++){
  const read=at=>[0,2,4].map(k=>bin.readInt16LE(at+8*i+k));
  const p=read(pos).map((n,k)=>n*scale+origin[k]);
  const q=cut(i,...p);
  // Inverse transpose of the cut's Jacobian preserves the painted folds.
  const d=p.map((v,j)=>cut(i,...p.map((a,k)=>k===j?v+1e-5:a)).map((a,k)=>(a-q[k])*1e5));
  const [nx,ny,nz]=read(normal),x=nx/d[0][0],z=nz/d[2][2],y=(ny-d[1][0]*x-d[1][2]*z)/d[1][1];
  const length=Math.hypot(x,y,z);
  for(let k=0;k<3;k++){
    bin.writeInt16LE(Math.round((q[k]-origin[k])/scale),pos+i*8+2*k);
    bin.writeInt16LE(Math.round([x,y,z][k]*32767/length),normal+i*8+2*k);
  }
}
const face={browAngle:-.86,browGap:.52,browHeight:.32,glabellaTension:-.85,
  eyeOpeningHeight:-.14,mouthCorner:.82,lipFullness:.26,chinDepth:-.38};
const bytes=Buffer.from(bakeSeoloRuntimeGlb(input,face)),hash=sha256(bytes);
const manifest='topview/assets/characters3d/manifest.json',catalog='topview/face-editor/candidates.json';
const load=async p=>JSON.parse(await readFile(p)),save=(p,value)=>writeFile(p,JSON.stringify(value,null,2)+'\n');
const m=await load(manifest),c=await load(catalog);
const record='art/characters3d/seolo/release-field-fit.json';
assert.ok([source,hash].includes(m.seolo.glbSha256));
await save(record,{source,sha256:hash,face,authoring:'tools/character-pipeline/seolo-field-fit.mjs',previousSource:'art/characters3d/seolo/release-cervical.json'});
await writeFile(m.seolo.glb,bytes);
Object.assign(m.seolo,{variant:'seolo-field-fit',source:record,sha256:hash,glbSha256:hash});
Object.assign(c.seolo,{glbSha256:hash,sourceSha256:hash});
await save(manifest,m);
await save(catalog,c);
