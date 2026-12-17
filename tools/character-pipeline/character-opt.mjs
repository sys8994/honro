// CHARACTER-OPT. From repo root, meshoptimizer@1.3.0; immutable a5e94c7ec
// characters3d directory -> staging directory. Never simplify a previous pass.
import {execFileSync} from 'node:child_process';
import {THREE} from '../../topview/characters/world-api.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {MeshoptEncoder} from 'meshoptimizer/encoder';
import {MeshoptSimplifier} from 'meshoptimizer/simplifier';
import {geometry,finish,reduce} from './char-final.mjs';
import {readMotionPack} from '../../topview/src/motion-pack.mjs';
import {bakeHero} from './motion-p0/bake.mjs';
import {pack} from './pack-character.mjs';
import {readGlb,sha256} from './face-lite-glb.mjs';

// Explicitly opt in by mesh:primitive. Faces, neck joins, the 9x16 lock
// editor grids, props, and any other unlisted surface retain all samples.
const recipes={
 seolo:{'2:0':[.68,4],'2:1':[.43,1.35],'2:5':[.57,2]},
 damheo:{'1:0':[.5,4],'4:0':[.6,1.4],'4:1':[.58,1.3]},
 hwigyeom:{'0:0':[.68,4],'0:2':[.58,1.5],'0:3':[.68,1.1],'0:5':[.6,1.5],
  '0:6':[.58,1.25],'0:8':[.65,.95],'0:9':[.62,2]},
 sodan:{'4:0':[.54,3.6],'4:5':[.63,1.85],'5:0':[.53,1.4],'7:0':[.6,1],'8:0':[.57,1.2]},
};
function simplify(raw,id,mi,pi,p,[ratio,error]){
 const d=raw.document,g=geometry(raw,p),original=g.fields,hero=!!recipes[id];
 const names=d.skins[0].joints.map(i=>d.nodes[i].name);
 const nape=p.extras?.seoloNapeMorph;
 const rows=nape?[...nape.short,...nape.long]:p.extras?.nape??[];
 const pins=new Set(rows.map(r=>r[0]));
 const f={...original};
 // Score decoded metric coordinates and normalized attributes. Retain the
 // original packed values bit-for-bit, including the joint order.
 for(const [k,index] of Object.entries(p.attributes)){
  const a=d.accessors[index];
  if(a.normalized){
   const scale=(k==='POSITION'?(id==='seolo'?1.1570431292:.9823505282):1)/({5121:255,5122:32767,5123:65535}[a.componentType]);
   f[k]=original[k].map(row=>row.map(v=>v*scale));
  }
 }
 const test={fields:f,triangles:g.triangles};
 // act1_npc reserves the bottom strip for cloth. Hostile's facial
 // atlas is in the top half. Keep the visible crossed collar and feet.
 const hostile=['possessed','mourner','medium'].includes(id);
 // Keep bridge edges intact. Reducing across a joint can replace a
 // short fabric seam with a diagonal spanning moving body segments.
 if(!hero){
  const region=f.WEIGHTS_0.map((w,k)=>f.JOINTS_0[k][w.indexOf(Math.max(...w))]);
  for(let i=0;i<g.triangles.length;i+=3){
   const [a,b,c]=g.triangles.slice(i,i+3);
   if(region[a]!==region[b]||region[b]!==region[c]){
    pins.add(a);pins.add(b);pins.add(c);
   }
  }
 }
 const lock=k=>{
  if(id==='damheo'&&mi===4&&f.POSITION[k][2]>.032&&f.POSITION[k][1]<1.62)return true;
  if(pins.has(k)||id==='hwigyeom'&&pi===6&&k<436)return true;
  if(!hero){
   if(f.TEXCOORD_0[k][1]<(hostile?.5:.95))return true;
   const [x,y,z]=f.POSITION[k];
   if(hostile&&((Math.abs(x)<.12&&z>.07&&y>1.12&&y<1.52)||id==='possessed'&&y<.09))return true;
  }
  return f.JOINTS_0[k].some((b,i)=>f.WEIGHTS_0[k][i]>.08&&/finger|thumb|index|middle|ring_|pinky|grip|draw/i.test(names[b]));
 };
 const map=reduce(test,ratio,error,lock,b=>names[b].replace(/_[lr]$/,'').replace(/(thumb|index|middle|ring|pinky).*/,'digit'),
  hero?{normal:.03,color:.13,tex:.06,skin:.55}:{normal:.008,color:.055,tex:.026,skin:.2});
 for(const row of rows){assert(map[row[0]]>=0);row[0]=map[row[0]];}
 for(const key in original)original[key]=original[key].filter((_,k)=>map[k]>=0);
 console.log(id,mi,pi,g.triangles.length/3,test.triangles.length/3,original.POSITION.length);
 // Improve locality without reordering vertex arrays referenced by HCE.
 if((d.materials[p.material].alphaMode??'OPAQUE')==='OPAQUE'){
  const idx=Uint32Array.from(test.triangles);
  const [permutation,count]=MeshoptEncoder.reorderMesh(idx,true,false);
  const reverse=new Uint32Array(count);
  permutation.forEach((to,from)=>{reverse[to]=from;});
  test.triangles=Array.from(idx,i=>reverse[i]);
 }
 finish(raw,p,{fields:original,triangles:test.triangles});
}

// Seolo's new neck keys share the source gaze. Compare the composed
// rotations at every original and baked key, including the held draw.
function checkGaze(source,clip){
 const tracks=[source,clip].map(c=>['neck_01','head'].map(b=>c.tracks.find(t=>t.name===b+'.quaternion')));
 const times=new Set(tracks.flat(1).flatMap(t=>Array.from(t.times)));
 const poses=tracks.map(pair=>pair.map(t=>t.createInterpolant()));
 for(const time of times){
  const [old,next]=poses.map(([neck,head])=>new THREE.Quaternion().fromArray(neck.evaluate(time))
   .multiply(new THREE.Quaternion().fromArray(head.evaluate(time))).normalize());
  assert(old.angleTo(next)<1e-5,clip.name+' gaze changed');
 }
}

// Other than Seolo's cervical pair, only vertical support tracks may
// change. Held's local Z is up for the detached staff.
function checkPose(id,before,clips){
 const original=readMotionPack(before.buffer.slice(before.byteOffset,before.byteOffset+before.length)).clips;
 assert.equal(clips.length,original.length);
 for(const [i,clip] of clips.entries()){
  const source=original[i];
  assert.equal(clip.name,source.name);
  assert.equal(clip.duration,source.duration);
  assert.equal(clip.tracks.length,source.tracks.length);
  if(id==='seolo')checkGaze(source,clip);
  for(const [j,t] of clip.tracks.entries()){
   const prev=source.tracks[j];
   assert.equal(t.name,prev.name);
   if(id==='seolo'&&['neck_01.quaternion','head.quaternion'].includes(t.name))continue;
   assert.deepEqual(t.times,prev.times);
   const death=clip.name==='Death';
   const axis=t.name==='Root.position'&&(death||id==='hwigyeom'&&clip.name==='Recover')?1:
    t.name==='Held.position'&&death&&id==='damheo'?2:-1;
   assert.equal(t.values.length,prev.values.length);
   assert(t.values.every((v,k)=>v===prev.values[k]||k%3===axis&&Number.isFinite(v)),
    id+' '+clip.name+' '+t.name);
  }
 }
}

const [input,out]=process.argv.slice(2);
assert(input&&out&&resolve(input)!==resolve(out));
await mkdir(out,{recursive:true});
await Promise.all([MeshoptSimplifier.ready,MeshoptEncoder.ready]);
const source=await readFile(join(input,'manifest.json'));
assert.equal(sha256(source),'5ca416ad18e582bb05f0cba3f0f4007a549d21bcce9cb7c315f3d748d27cfb81',
 'Use the a5e94c7ec manifest and original GLBs. Layouts and morph pins are version-specific.');
const manifest=JSON.parse(source);
for(const [id,m] of Object.entries(manifest)){
 if(!recipes[id]&&!m.npc&&!m.lightHumanoid)continue;
 const file=id+'.glb',bytes=await readFile(join(input,file));
 assert.equal(sha256(bytes),m.glbSha256);
 const raw=readGlb(bytes),d=raw.document;
 for(const [mi,mesh] of d.meshes.entries())for(const [pi,p] of mesh.primitives.entries()){
  const budget=recipes[id]?.[mi+':'+pi]??(m.npc?[.7,6.4]:m.lightHumanoid?[.49,10.3]:null);
  if(budget)simplify(raw,id,mi,pi,p,budget);
 }
 let result=pack(raw);
 const path=join(out,file);
 await writeFile(path,result);
 if(id==='seolo'){
  // The refit reads the pinned intermediate fully before writing.
  execFileSync('python',['tools/character-pipeline/seolo-cervical.py',path,path]);
  result=await readFile(path);
 }
 if(m.motion){
  // Support samples depend on the lowest deformed vertex, even if
  // the source animation, skeleton and collision parts are unchanged.
  const before=await readFile(join(input,m.motion.pack));
  assert.equal(sha256(before),m.motion.sha256);
  const {pack:motion,clips}=await bakeHero(id,manifest,null,result);
  checkPose(id,before,clips);
  await writeFile(join(out,m.motion.pack),motion);
 }
}
