// Promote the nape-seam repair (seolo-nape-seam.py) to the shipping Seolo GLB.
//   python3 -I tools/character-pipeline/seolo-nape-seam.py topview/assets/characters3d/seolo.glb OUT.glb > OUT.json
//   node tools/character-pipeline/promote-seolo-nape-seam.mjs OUT.glb OUT.json
// Only the donor skin primitive's rear-neck positions/normals may differ.
// Then rebake the motion pack (its header carries the GLB hash):
//   node tools/character-pipeline/motion-p0/bake.mjs seolo
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {readGlb,sha256} from './face-lite-glb.mjs';
import {readSeoloRuntimeGlb} from '../../topview/face-editor/seolo-runtime.mjs';
const root=new URL('../../',import.meta.url),read=p=>readFile(new URL(p,root)),write=(p,b)=>writeFile(new URL(p,root),b);
const asset='topview/assets/characters3d/seolo.glb',mp='topview/assets/characters3d/manifest.json',cp='topview/face-editor/candidates.json';
const PRIOR='972db35d8d8ade93484756728a467242bcdb7fc73865c020167dc04bdb049972';
const [input,receipt]=process.argv.slice(2),old=await read(asset),next=await readFile(input),report=JSON.parse(await readFile(receipt));
const m=JSON.parse(await read(mp)),c=JSON.parse(await read(cp));
assert.equal(sha256(old),PRIOR);assert.equal(report.source,PRIOR);assert.equal(report.sha256,sha256(next));
assert.equal(m.seolo.glbSha256,PRIOR);assert.equal(c.seolo.glbSha256,PRIOR);
const a=readGlb(old),b=readGlb(next);
for(const k of ['nodes','skins','animations','materials','textures','images','bufferViews','meshes'])assert.deepEqual(b.document[k],a.document[k],k);
const skin=a.document.meshes[2].primitives[3].attributes,changed=new Set([skin.POSITION,skin.NORMAL]);
b.document.accessors.forEach((x,i)=>{if(!changed.has(i))assert.deepEqual(x,a.document.accessors[i],'accessor '+i);});
// Bytes outside the two skin streams are identical.
const span=i=>{const x=a.document.accessors[i],v=a.document.bufferViews[x.bufferView];return [v.byteOffset??0,(v.byteOffset??0)+v.byteLength];};
const spans=[...changed].map(span);
assert.equal(a.bin.length,b.bin.length);
for(let i=0;i<a.bin.length;i++)if(a.bin[i]!==b.bin[i])assert(spans.some(([s,e])=>i>=s&&i<e),'byte '+i+' outside the skin streams');
// The face the HCE edits (front of z -0.006 m) and the hair are untouched.
const oa=readSeoloRuntimeGlb(old),nb=readSeoloRuntimeGlb(next);
let front=0;const p=oa.parts[0].position.values,q=nb.parts[0].position.values;
for(let i=0;i<p.length;i+=3)if(p[i+2]*1.1570430994033813+.23867818529878132>=-.006){assert.deepEqual(q.slice(i,i+3),p.slice(i,i+3));front++;}
assert(front>5000);
assert.deepEqual(nb.parts[1].position.values,oa.parts[1].position.values);
const hash=sha256(next),record='art/characters3d/seolo/release-nape-seam-20261216.json';
const full={character:'seolo',variant:'seolo-nape-seam-20261216',previousSource:m.seolo.source,source:'tools/character-pipeline/seolo-nape-seam.py',
  glb:asset,...report,bytes:next.length,frontFaceVerticesPreserved:front,
  posture:'tools/character-pipeline/motion-p0/posture.mjs',doc:'game/docs/topview/WORLD_3D_SEOLO_POSTURE_NAPE_20261216.ko.md'};
await write(record,JSON.stringify(full,null,2)+'\n');
await write(asset,next);
m.seolo={...m.seolo,variant:full.variant,source:record,sha256:hash,glbSha256:hash};
await write(mp,JSON.stringify(m,null,2)+'\n');
c.seolo={...c.seolo,glbSha256:hash,sourceSha256:hash};
await write(cp,JSON.stringify(c,null,2)+'\n');
execFileSync(process.execPath,['topview/tools/sample-actor-geometry.mjs','--model','seolo'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['topview/tools/build-actor-geometry.mjs','--check'],{cwd:root,stdio:'inherit'});
await write('topview/src/seolo-launch-sockets.mjs',execFileSync(process.execPath,['tools/character-pipeline/sample_seolo_launch.mjs',asset],{cwd:root,maxBuffer:10*1024*1024}));
console.log(JSON.stringify(full,null,2));
