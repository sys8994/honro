// Offline only. Supply a directory with the four CHAR-FINAL models and a separate output directory.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {parseModel,readGlb,sha256} from './face-lite-glb.mjs';
import {pack} from './pack-character.mjs';
import {THREE as T} from '../../topview/characters/world-api.mjs';
const V=T.Vector3,Q=T.Quaternion;
const rad=Math.PI/180;
const digits=['index','middle','ring','pinky','thumb'];

// Same flexion axes as hand_lite.py. Bring the fingers toward a relaxed
// cascade about the middle ray, and oppose the thumb toward the index.
function freeHand(scene,side,effort){
 const joint=name=>scene.getObjectByName(name+'_'+side);
 const at=name=>joint(name).getWorldPosition(new V());
 const forward=at('middle_01').sub(at('hand')).normalize();
 const across=at('index_01').sub(at('pinky_01')).normalize();
 const palm=forward.clone().cross(across).normalize().multiplyScalar(side==='r'?-1:1);
 const poses=new Map();
 for(const [n,digit] of digits.entries()){
  const thumb=digit==='thumb';
  const bends=thumb?[32,19,10]:[17+3.6*n+effort,28+4.3*n+effort,13+2.3*n+.5*effort];
  for(let k=0;k<3;k++){
   const name=digit+'_0'+(k+1),bone=joint(name);
   const bind=bone.getWorldQuaternion(new Q()),ray=new V(0,1,0).applyQuaternion(bind);
   const aim=thumb&&!k?at('index_01').sub(at(name)).normalize():palm;
   const axis=ray.clone().cross(aim).normalize().applyQuaternion(bind.clone().invert());
   const bend=new Q().setFromAxisAngle(axis,bends[k]*rad);
   if(!k&&!thumb){
    const axis=palm.clone().applyQuaternion(bind.invert());
    const spread=[-15,1,9,14][n]*(side==='r'?-1:1);
    bend.premultiply(new Q().setFromAxisAngle(axis,spread*rad));
   }
   poses.set(bone.name,bone.quaternion.clone().multiply(bend).normalize());
  }
 }
 return poses;
}

async function hands(raw,bytes,id){
 const {scene,animations}=await parseModel(bytes),d=raw.document;
 scene.updateMatrixWorld(true);
 const poses=new Map(),streams=new Map();
 function pose(name,effort){
  const key=name.at(-1)+effort;
  if(!poses.has(key))poses.set(key,freeHand(scene,name.at(-1),effort));
  return poses.get(key).get(name);
 }
 function output(values,type){
  const data=Buffer.from(Float32Array.from(values).buffer),key=type+data.toString('base64');
  if(streams.has(key))return streams.get(key);
  const bufferView=d.bufferViews.push({buffer:0,replacement:data})-1;
  const acc={bufferView,componentType:5126,type,count:values.length/(type==='SCALAR'?1:4)};
  if(type==='SCALAR'){acc.min=[values[0]];acc.max=[values.at(-1)];}
  const i=d.accessors.push(acc)-1;streams.set(key,i);return i;
 }
 for(const [i,clip] of d.animations.entries()){
  const motion=animations[i],c=clip.name;
  const gait=/^(Idle|Walk|Run|Start|(?:Run)?Stop\d*|TurnLeft|TurnRight|RestIdle|RestEnter|RestExit|Talk|Sit)$/.test(c);
  const transition=/^(?:.*Draw|.*Recover|RecoverLeft|Cancel|Release|JumpStart|LandHard|LandSoft)$/.test(c);
  const base=id==='sodan'?-2:id==='hwigyeom'?2:0;
  const end=motion.duration;
  for(const channel of clip.channels){
   const name=d.nodes[channel.target.node].name;
   if(channel.target.path!=='rotation'||!/^(index|middle|ring|pinky|thumb)_0[123]_[lr]$/.test(name))continue;
   if(name.endsWith('_l')&&id!=='hwigyeom')continue;
   const sampler=clip.samplers[channel.sampler];
   assert.equal(clip.channels.filter(h=>h.sampler===channel.sampler).length,1);
   if(gait){
    const strength=c==='Run'?6:c==='Walk'?2:0;
    const s=c.startsWith('RunStop')?6:c.startsWith('Stop')?2:strength;
    const t=c==='Start'?2:strength;
    const q=pose(name,base+s),r=pose(name,base+t);
    sampler.input=output(s===t?[0]:[0,end],'SCALAR');
    sampler.output=output(s===t?q.toArray():[...q.toArray(),...r.toArray()],'VEC4');
   }else if(transition){
    // Feather the relaxed boundary of a gesture. Keep authored contact keys.
    if(id==='damheo'&&/Gourd|Plant/.test(c))continue;
    const entering=c.endsWith('Draw')||c==='JumpStart';
    const track=motion.tracks.find(t=>t.name===name+'.quaternion');
    const samples=Array.from(track.times),values=[];
    if(samples.length===1)continue;
    let changed=false;
    for(const [j,time] of samples.entries()){
     const q=new Q().fromArray(track.values,4*j);
     const u=entering?time/end:1-time/end;
     const mix=1-T.MathUtils.smoothstep(u,0,.20);
     if(mix>0){q.slerp(pose(name,base),mix);changed=true;}
     values.push(...q.toArray());
    }
    if(changed)sampler.output=output(values,'VEC4');
   }
  }
  // Use the same shoulder-space clearance as the rest-pose correction.
  // Phase 1 already set the resting right arm for Seolo and Damheo.
  if(/^(Idle|Walk|Run|Start|(?:Run)?Stop\d*|TurnLeft|TurnRight)$/.test(c)){
   const degrees={seolo:10,damheo:8.5,hwigyeom:7.5,sodan:4}[id];
   if(c==='Idle'&&['seolo','damheo'].includes(id))continue;
   const mixer=new T.AnimationMixer(scene);
   const action=mixer.clipAction(motion).setLoop(T.LoopOnce,1).play();
   action.clampWhenFinished=true;
   for(const side of id==='hwigyeom'?['r','l']:['r']){
    const arm=scene.getObjectByName('upperarm_'+side);
    const track=motion.tracks.find(t=>t.name===arm.name+'.quaternion');
    const channel=clip.channels.find(k=>d.nodes[k.target.node].name===arm.name&&k.target.path==='rotation');
    const angle=side==='r'?-degrees:4;
    const values=[];
    for(const [j,time] of track.times.entries()){
     mixer.setTime(time);
     const parent=arm.parent.getWorldQuaternion(new Q());
     const axis=new V(0,0,1).applyQuaternion(parent.invert());
     const q=new Q().setFromAxisAngle(axis,angle*rad).multiply(new Q().fromArray(track.values,j*4));
     values.push(...q.normalize().toArray());
    }
    clip.samplers[channel.sampler].output=output(values,'VEC4');
   }
   action.stop();
  }
 }
}

// The split UV strip between donor skull and neck folds back onto itself.
// Relax only poorly aligned triangles behind the ears, keeping the ring
// around them fixed. Work in welded space, then restore each UV copy.
function seoloNeck(d,bin,skin,field,scale,origin){
 const pos=field(skin,'POSITION'),n=field(skin,'NORMAL'),weight=field(skin,'WEIGHTS_0');
 const a=d.accessors[skin.indices],v=d.bufferViews[a.bufferView];
 assert.equal(a.componentType,5125);
 const indices=new Uint32Array(bin.buffer,bin.byteOffset+(v.byteOffset??0)+(a.byteOffset??0),a.count);
 const points=new Map(),vertices=[];
 for(let i=0;i<pos.length;i+=3){
  const pt=new V().fromArray(pos,i).multiplyScalar(scale).add(origin);
  const key=pt.toArray().map(x=>x.toFixed(3)).join(',');
  if(!points.has(key))points.set(key,{pt,normal:new V().fromArray(n,i),neighbors:new Set(),source:i});
  vertices.push(points.get(key));
 }
 const affected=new Set();
 for(let i=0;i<indices.length;i+=3){
  const [a,b,c]=[vertices[indices[i]],vertices[indices[i+1]],vertices[indices[i+2]]];
  a.neighbors.add(b).add(c);b.neighbors.add(a).add(c);c.neighbors.add(a).add(b);
  const normal=new V().subVectors(b.pt,a.pt).cross(new V().subVectors(c.pt,a.pt)).normalize();
  if(normal.dot(a.normal.clone().add(b.normal).add(c.normal))<2.48)
   for(const p of [a,b,c]){
    const {x,y,z}=p.pt;
    if(z< -17&&y>1490&&y<1606&&Math.abs(x)<66)affected.add(p);
   }
 }
 // Keep a positive projected area on the relaxed strip. Its original
 // needle triangles can otherwise turn inside out during smoothing.
 const strip=[];
 for(let i=0;i<indices.length;i+=3){
  const tri=Array.from(indices.subarray(i,i+3),j=>vertices[j]);
  if(!tri.some(p=>affected.has(p)))continue;
  const [a,b,c]=tri.map(p=>p.pt);
  strip.push({tri,min:.16*new V().subVectors(b,a).cross(new V().subVectors(c,a)).length()});
 }
 for(let pass=0;pass<4;pass++){
  const next=new Map();
  for(const p of affected){
   const pt=new V(),normal=new V();
   for(const q of p.neighbors){pt.add(q.pt);normal.add(q.normal);}
   next.set(p,{pt:p.pt.clone().lerp(pt.divideScalar(p.neighbors.size),.46),
    normal:p.normal.clone().lerp(normal.normalize(),.48).normalize()});
  }
  for(const [p,value] of next)Object.assign(p,value);
 }
 for(let pass=0;pass<20;pass++)for(const {tri,min} of strip){
  const [a,b,c]=tri.map(p=>p.pt),n=tri.reduce((s,p)=>s.add(p.normal),new V()).normalize();
  const area=new V().subVectors(b,a).cross(new V().subVectors(c,a)).dot(n);
  if(area>=min)continue;
  const grad=tri.map((p,k)=>affected.has(p)?new V().subVectors(tri[(k+1)%3].pt,tri[(k+2)%3].pt).cross(n):new V());
  const step=(min-area)/grad.reduce((s,g)=>s+g.lengthSq(),0);
  tri.forEach((p,k)=>p.pt.addScaledVector(grad[k],step));
 }
 for(const [i,p] of vertices.entries()){
  if(!affected.has(p))continue;
  p.pt.clone().sub(origin).divideScalar(scale).toArray(pos,3*i);
  p.normal.toArray(n,3*i);
  const start=p.source/3*4;
  weight.copyWithin(4*i,start,start+4);
 }
}

// Release bind spaces are in metres with different mesh-local transforms.
// Shape fields below use upright millimetres. Keep vertex order for HCE.
function fit(raw,id){
 const {document:d,bin}=raw,part=(m,i)=>d.meshes[m].primitives[i];
 function field(p,key){
  const a=d.accessors[p.attributes[key]],v=d.bufferViews[a.bufferView];
  assert(!v.extensions&&!v.byteStride&&a.componentType===5126);
  return new Float32Array(bin.buffer,bin.byteOffset+(v.byteOffset??0)+(a.byteOffset??0),a.count*(a.type==='VEC3'?3:4));
 }
 const smooth=T.MathUtils.smoothstep;
 function sculpt(p,scale,origin,move){
  const pos=field(p,'POSITION'),norm=field(p,'NORMAL'),bounds=new T.Box3();
  for(let i=0;i<pos.length;i+=3){
   const pt=new V().fromArray(pos,i).multiplyScalar(scale).add(origin);
   const delta=move(i/3,pt,norm.subarray(i,i+3));
   if(delta)for(let k=0;k<3;k++)pos[i+k]+=delta[k]/scale;
   bounds.expandByPoint(pt.fromArray(pos,i));
  }
  Object.assign(d.accessors[p.attributes.POSITION],{min:bounds.min.toArray(),max:bounds.max.toArray()});
 }
 if(id==='sodan'){
  // Extend both sides of the shared shoulder loop with the same field.
  // Zero at the donor's lateral edges and above the occiput.
  const offset=(x,y,z)=>-42*smooth(y,1260,1318)*smooth(1410-y,0,98)**1.39*
    Math.max(0,1-(x/40)**2)**1.3*smooth(28-z,0,12);
  for(const i of [1,3])sculpt(part(4,i),1000,new V(),(_,{x,y,z},n)=>{
   const dz=offset(x,y,z);
   if(!dz)return;
   const dx=offset(x+.5,y,z)-offset(x-.5,y,z),dy=offset(x,y+.5,z)-offset(x,y-.5,z);
   const sz=1+offset(x,y,z+.5)-offset(x,y,z-.5);
   new V(n[0]*sz-dx*n[2],n[1]*sz-dy*n[2],n[2]).normalize().toArray(n);
   return [0,0,dz];
  });
 }
 if(id==='damheo'){
  const p=part(1,0),n=field(p,'NORMAL');
  for(let a=2408;a<=2410;a++){
   const b=a+105;
   const v=new V().fromArray(n,a*3).add(new V().fromArray(n,b*3)).normalize();
   v.toArray(n,a*3);v.toArray(n,b*3);
  }
  sculpt(p,1000,new V(),(i,{x,y,z})=>{
   if(i>=4900&&i<=5658){
    const w=smooth(y,1381,1438)*smooth(30-z,0,43);
    return [-.065*x*w,0,-.093*z*w];
   }
   if(i>=2408&&i<=2410||i>=2513&&i<=2515)return [-x,0,0];
  });
 }
 if(id==='seolo'){
  const origin=new V(.01684,620.95686,238.67818),scale=1157.043099;
  sculpt(part(2,1),scale,origin,(i,{x,y,z},n)=>{
   if(i<1976){
    const w=smooth(Math.abs(x),36,61)*smooth(1665-y,0,56)*smooth(33-z,0,48);
    // Taper into the temple above the ear. The shadow painted on the
    // scalp should meet the swept locks instead of forming a blue wedge.
    const temple=smooth(Math.abs(x),45,62)*smooth(1675-y,0,40)*
      Math.exp(-(((z-15)/22)**2));
    return [2.8*temple*Math.sign(x),-11*w-15*temple,5*w-5*temple];
   }
   if(i<4197)return;
   const group=Math.floor((i-4197)/122),outer=group===0||group===5;
   const pivot=new V(0,outer?1610:1578,outer?-47:-59);
   const rot=new Q().setFromAxisAngle(new V(1,0,0),outer?.58:.13);
   new V().fromArray(n).applyQuaternion(rot).toArray(n);
   const delta=new V(x,y,z).sub(pivot);
   const shift=delta.clone().applyQuaternion(rot).sub(delta);
   return [outer?-2*Math.sign(x):0,shift.y+(outer?0:4),shift.z];
  });
  seoloNeck(d,bin,part(2,3),field,scale,origin);

 }
 if(id==='hwigyeom'){
  const locks=part(0,8);
  sculpt(locks,982.350528,new V(35.4788,984.44368,-107.34767),i=>{
   const [role,start]=locks.extras.ranges[Math.floor(i/144)],t=Math.floor((i-start)/9)/15;
   if(role==='back')return [0,-7*smooth(t,.55,1),22*smooth(t,.65,1)];
   if(role==='nape')return [0,7*t*t,8*t*t];
  });
  assert.equal(part(0,7).extras.hwigyeom,'bun');
  d.meshes[0].primitives.splice(7,1);
 }
}

const [input,out]=process.argv.slice(2);
assert(input&&out&&input!==out);
await mkdir(out,{recursive:true});
for(const id of ['seolo','damheo','sodan','hwigyeom']){
 const bytes=await readFile(join(input,id+'.glb')),raw=readGlb(bytes);
 const source=JSON.parse(await readFile('art/characters3d/'+id+'/release-char-final.json'));
 assert.equal(sha256(bytes),source.sha256);
 await hands(raw,bytes,id);
 fit(raw,id);
 const result=pack(raw);
 await writeFile(join(out,id+'.glb'),result);
 console.log(id,result.length,sha256(result).slice(0,12));
}
