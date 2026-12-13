/** Offline CHAR-FINAL pass. From repo root, install meshoptimizer@1.3.0
 * (--no-save), then run this tool with the directory of the four original GLBs
 * and a separate output directory. See WORLD_3D_CHAR_FINAL.ko.md. */
import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {MeshoptSimplifier as opt} from 'meshoptimizer/simplifier';
import {THREE as T} from '../../topview/characters/world-api.mjs';
import {parseModel,readGlb,sha256} from './face-lite-glb.mjs';
import {neutralSodanGlb,bakeF03Glb} from '../../topview/face-editor/sodan-f03.mjs';
import {SODAN_USER_PRESET} from '../../topview/face-editor/sodan-user-preset.mjs';

const source={
 seolo:'60bbce6b64ebba2971445cec25c87b3153bdd25c17f3a43bc0f78c95db84e643',
 damheo:'086a8ba3c8eadbadb657b85c7dfbd535ed15a8962a8e3558cb8e4f034f759513',
 hwigyeom:'6a5bae0643f84eed103dba4cdfb98b7e948e35cc906f9daec40433a5b4d5cd09',
 sodan:'20ac0e81e23bd1e80a61798c1dda6980c3e39e62ff9a4bb4d06cf00f10f1ca74',
};
const types={5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const smooth=(x,a,b)=>T.MathUtils.smoothstep((x-a)/(b-a),0,1);
const vector=a=>new T.Vector3(...a);
const cross=(a,b,c)=>vector(b).sub(vector(a)).cross(vector(c).sub(vector(a)));
const pad=n=>(n+3)&~3;

function stream({document:d,bin},i){
 const a=d.accessors[i],view=d.bufferViews[a.bufferView],Type=types[a.componentType];
 assert.equal(view.buffer,0);
 assert(!view.extensions&&!a.sparse);
 const offset=(view.byteOffset??0)+(a.byteOffset??0)+bin.byteOffset;
 const size=components[a.type],stride=view.byteStride??size*Type.BYTES_PER_ELEMENT;
 return Array.from({length:a.count},(_,k)=>new Type(bin.buffer,offset+k*stride,size));
}

function geometry(raw,p){
 const fields=Object.fromEntries(Object.entries(p.attributes).map(([key,i])=>[key,stream(raw,i).map(row=>Array.from(row))]));
 const triangles=stream(raw,p.indices).map(x=>x[0]);
 return {fields,triangles};
}

// Each rewritten attribute has a private view. Retain component formats and
// padding (including quantized VEC3) for the existing renderer and editor.
function replace(raw,i,rows){
 const a=raw.document.accessors[i],v=raw.document.bufferViews[a.bufferView];
 const Type=types[a.componentType],count=components[a.type],stride=v.byteStride??count*Type.BYTES_PER_ELEMENT;
 assert(!a.byteOffset&&!v.extensions&&!v.replacement);
 assert.equal(raw.document.accessors.filter(x=>x.bufferView===a.bufferView).length,1);
 v.replacement=Buffer.alloc(stride*rows.length);
 for(let k=0;k<rows.length;k++){
  assert(rows[k].length===count&&rows[k].every(Number.isFinite));
  new Type(v.replacement.buffer,k*stride,count).set(rows[k]);
 }
 a.count=rows.length;
 for(const [key,fn] of [['min',Math.min],['max',Math.max]])if(a[key]){
  a[key]=Array.from({length:count},(_,k)=>fn(...rows.map(x=>x[k])));
 }
}

function finish(raw,p,{fields,triangles}){
 assert(triangles.length%3===0&&Math.max(...triangles)<65536);
 for(const [key,rows] of Object.entries(fields))replace(raw,p.attributes[key],rows);
 replace(raw,p.indices,triangles.map(x=>[x]));
}

// Simplify by selecting original vertices. The skin error uses actual bone
// ids, so alternating slot order cannot confuse the weights. No face pass.
function reduce(g,ratio,errorMm,locked,jointKey){
 const {fields:f,triangles}=g,{POSITION:v,NORMAL:n,JOINTS_0:j,WEIGHTS_0:w,COLOR_0:c,TEXCOORD_0:uv}=f;
 const keep=[],lock=Uint8Array.from(v,(_,k)=>Number(locked(k)));
 for(let i=0;i<triangles.length;i+=3){
  const [a,b,c]=triangles.slice(i,i+3);
  if(cross(v[a],v[b],v[c]).lengthSq()>1e-26)keep.push(a,b,c);
 }
 let index=Uint32Array.from(keep);
 if(ratio<1){
  const labels=j.map(row=>row.map(jointKey));
  const ids=[...new Set(labels.flat())],weights=[.3,.3,.3,...(uv?[.1,.1]:[]),...(c?[2,2,2]:[]),...ids.map(()=>1.2)];
  assert(weights.length<=32);
  const attributes=Float32Array.from(v.flatMap((_,k)=>{
   const skin=ids.map(id=>labels[k].reduce((t,b,s)=>t+(b===id?w[k][s]:0),0));
   return [...n[k],...(uv?uv[k]:[]),...(c?c[k].slice(0,3):[]),...skin];
  }));
  [index]=opt.simplifyWithAttributes(index,Float32Array.from(v.flat()),3,attributes,weights.length,
    weights,lock,3*Math.floor(keep.length*ratio/3),errorMm/1000,['ErrorAbsolute','RegularizeLight','PreserveFolds']);
 }
 const used=new Set(index),map=new Int32Array(v.length).fill(-1);
 let count=0;
 for(let k=0;k<v.length;k++)if(used.has(k))map[k]=count++;
 for(const key of Object.keys(f))f[key]=f[key].filter((_,k)=>map[k]>=0);
 g.triangles=Array.from(index,k=>map[k]);
 return map;
}

// Only rest poses with a hand buried in clothing need a clearance change.
// Rotate the upper arm about its own origin in the character's frontal plane.
// Keep the authored time samples, elbow and finger poses and the whole left arm.
async function restClearance(bytes,raw,degrees){
 const {scene,animations}=await parseModel(bytes),mixer=new T.AnimationMixer(scene);
 const clip=raw.document.animations.find(c=>c.name==='Idle');
 const c=clip.channels.find(c=>raw.document.nodes[c.target.node].name==='upperarm_r'&&c.target.path==='rotation');
 const {input,output}=clip.samplers[c.sampler];
 assert.equal(raw.document.animations.flatMap(a=>a.samplers).filter(s=>s.output===output).length,1);
 const times=stream(raw,input),rotations=stream(raw,output);
 const arm=scene.getObjectByName('upperarm_r');
 const action=mixer.clipAction(animations.find(c=>c.name==='Idle')).setLoop(T.LoopOnce,1).play();
 action.clampWhenFinished=true;
 for(const [i,q] of rotations.entries()){
  mixer.setTime(times[i][0]);
  const frame=arm.parent.getWorldQuaternion(new T.Quaternion());
  const axis=new T.Vector3(0,0,1).applyQuaternion(frame.invert());
  const offset=new T.Quaternion().setFromAxisAngle(axis,-degrees*Math.PI/180);
  offset.multiply(new T.Quaternion().fromArray(q)).normalize().toArray(q);
 }
}

// Coalesce by joint, then normalize the four strongest influences.
function blendSkin({JOINTS_0:j,WEIGHTS_0:w},i,retain,added){
 const weights=new Map();
 const add=(id,value)=>weights.set(id,(weights.get(id)??0)+value);
 for(let k=0;k<4;k++)add(j[i][k],w[i][k]*retain);
 for(const [id,value] of added)add(id,value);
 const main=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4);
 const sum=main.reduce((t,p)=>t+p[1],0);
 j[i]=main.map(p=>p[0]);w[i]=main.map(p=>p[1]/sum);
}

// Bend the cut of the panels under the sash, tapering to the original folds.
// Millimetres in the same bind frames as the portrait and donor passes.
function tailor(g,hero,mesh){
 const {POSITION:v,NORMAL:n,COLOR_0:c}=g.fields;
 const [scale,origin]=hero==='seolo'?[1157.043099/32767,[.01684,620.95686,238.67818]]:
   hero==='hwigyeom'?[982.350528/32767,[35.4788,984.44368,-107.34767]]:[1000,[0,0,0]];
 const mm=v.map(p=>p.map((x,k)=>x*scale+origin[k]));
 if(hero==='sodan'){
  // The seven right sleeve rings had upper/lower arm ids transposed.
  // Preserve their weights and restore the joint order of the opposite cuff.
  const joints=g.fields.JOINTS_0;
  for(let i=2786;i<2982;i++){
   joints[i]=joints[i].map(id=>id===26?27:id===27?26:id);
   assert.deepEqual(joints[i],joints[i-1400].map(id=>id?id+20:0));
  }
  // The heel and toe fans were both inside out, and split normals made
  // the end discs look hollow. Round the counters and weld only shading.
  for(const [lo,hi] of [[2434,2674],[3834,4073]]){
   const heel=hi-2,toe=hi-1,t=g.triangles;
   mm[heel][2]-=9;
   const normals=new Map(),key=i=>mm[i].map(x=>Math.round(x*100)).join();
   for(let i=lo;i<hi;i++){
    const p=mm[i];
    if(p[2]<0)p[2]-=4;
    if(p[2]>178)p[1]+=2;
    if(i===heel||i===toe)c[i]=[...c[lo+60]];
    normals.set(key(i),new T.Vector3());
   }
   for(let i=0;i<t.length;i+=3)if(t[i]>=lo&&t[i]<hi){
    const face=t.slice(i,i+3);
    assert(face.every(k=>k>=lo&&k<hi));
    if(face.includes(heel)||face.includes(toe))[t[i+1],t[i+2]]=[t[i+2],t[i+1]];
    const norm=cross(...t.slice(i,i+3).map(k=>mm[k])).normalize();
    for(const k of face)normals.get(key(k)).add(norm);
   }
   for(let i=lo;i<hi;i++)n[i]=normals.get(key(i)).clone().normalize().toArray();
  }
 }
 if(hero==='damheo'&&mesh===9){
  // Cant the flask around the neck. The hanging base needs room for the
  // advancing thigh, while the tie, mouth and cast socket stay together.
  const pivot=vector([-150,899,139]),axis=vector([-.94,0,-.34]).normalize(),angle=.55;
  for(const p of mm)vector(p).sub(pivot).applyAxisAngle(axis,angle).add(pivot).toArray(p);
  for(const normal of n)vector(normal).applyAxisAngle(axis,angle).toArray(normal);
 }
 if(hero==='damheo'&&(mesh===14||mesh===15||mesh===27||mesh===28)){
  const inner=mesh>=27,size=inner?28:29;
  for(let r=inner?0:9;r<mm.length/size;r++){
   const ring=mm.slice(size*r,size*(r+1));
   const center=ring.reduce((t,a)=>t.add(vector(a)),new T.Vector3()).multiplyScalar(1/size);
   const flare=inner?1.21+.035*r:1+.24*smooth(r,9,17);
   for(const q of ring)vector(q).sub(center).multiplyScalar(flare).add(center).toArray(q);
  }
 }
 if(hero==='damheo'&&(mesh===25||mesh===26)){
  // The narrow inner sleeve ends inside a wider return. Form a cuff around
  // the wrist instead of letting its last ring slice across the hand.
  for(let row=9;row<=12;row++){
   const ring=mm.slice(25*row,25*(row+1));
   const center=ring.reduce((t,a)=>t.add(vector(a)),new T.Vector3()).multiplyScalar(1/25);
   for(const q of ring){
    const p=vector(q).sub(center).multiplyScalar([1.06,1.24,1.40,1.46][row-9]).add(center);
    if(row===12)p.add(new T.Vector3(mesh===25?-5:5,-4,-2));
    p.toArray(q);
   }
  }
 }
 for(const [i,q] of mm.entries()){
  const [x,y,z]=q;
  if(hero==='sodan'&&(i>=1498&&i<1666||i>=2898&&i<3066)){
   // Open the inner bell sleeve about the forearm. Enclose the dark cuff
   // through the elbow bend and extend the return beyond the wrist seam.
   const side=Math.sign(x),axis=vector([side*.59,-.53,.63]).normalize();
   const center=vector([side*338,1029,63]),r=vector(q).sub(center);
   const along=r.dot(axis),flare=smooth(along,-85,35);
   r.addScaledVector(axis,-along).multiplyScalar(1+.26*flare)
    .addScaledVector(axis,along+23*flare).add(center).toArray(q);
  }
  if(hero==='sodan'&&i>=6482&&i<6542)q[2]+=18*smooth(y,927,805);
  if(hero==='sodan'&&(i>=4073&&i<5906||i>=6482&&i<6542)){
   // A lifted knee carried the back edge of both skirts through the ankles.
   // Follow the planted shins below the knee and feather to the skirt rig.
   const rear=smooth(z/Math.max(65,Math.hypot(.72*x,z)),.65,-.65);
   const left=smooth(x,-150,150),shin=smooth(y,875,150)*(.09+.42*rear);
   const hip=smooth(y,915,770)*(.10+.30*rear)*(1-shin);
   if(shin||hip)blendSkin(g.fields,i,1-shin-hip,[[1,hip],[52,left*shin],[56,(1-left)*shin]]);
   if(i>=5756&&i<5906){
    q[0]*=1.10;
    q[2]-=28*smooth(y,925,750);
   }
   q[1]+=smooth(y,460,150)*32;
  }
  if(hero==='sodan'&&i>=4073&&i<4712){
   // Keep the inner violet layer behind the independently skinned panels.
   const lining=smooth(y,170,420);
   q[2]*=1-(z<0?.18:.09)*lining;
   q[0]*=1-.10*lining;
  }
  if(hero==='seolo'){
   if(i>=1886&&i<2180){
    const waist=smooth(y,955,1080);
    q[0]*=1-.14*waist-.09*smooth(y,570,790)*(1-waist);
    q[2]*=1-.18*waist;
   }
   if(i>=1370&&i<1466){q[0]*=1.055;q[2]*=1.07;}
  }
  if(hero==='damheo'){
   if(mesh>=21&&mesh<=24){
    // Follow the back of the bent lower legs through deep landings.
    const reach=smooth(y,645,275)*smooth(z,90,-95)*.70,left=smooth(x,-110,110);
    if(reach)blendSkin(g.fields,i,1-reach,[[55,left*reach],[59,(1-left)*reach]]);
    const tuck=smooth(y,732,906);
    q[0]*=1-.085*tuck;
    if(z<0)q[2]*=1-.24*tuck;
    q[1]+=tuck*9;
   }
   if(mesh===29){
    const w=smooth(y,960,861);
    q[0]*=1-.14*w;q[2]*=1-.24*w;q[1]+=w*30;
   }
   if(mesh===3){q[2]*=1.035;q[0]*=1.01;}
   if(mesh===34||mesh===35){
    const w=smooth(y,605,863);
    q[0]*=1-.31*w;q[2]*=1-.37*w;
   }
  }
  if(hero==='hwigyeom'){
   if(i>=1610&&i<1670)q[2]+=smooth(y,971,740)*45;
   if(i>=4195&&i<4231)q[2]-=21;
   if(i>=710&&i<949){
    const tuck=smooth(y,1003,926);
    q[1]+=40*tuck;q[0]*=1-.17*tuck;q[2]*=1-.18*tuck;
   }
   if(i>=1033&&i<1610){
    const w=smooth(y,735,972);
    q[0]*=1-.12*w-.14*smooth(y,565,790)*(1-w);
    // On the lead thigh the hanging layers were puffed out ahead of the knee.
    q[2]*=1-(z<0?.25:.08)*w-.22*smooth(z,20,195)*(1-w);
    q[1]+=w*10;
   }
   if(i>=949&&i<1033){q[2]*=1.055;q[0]*=1.015;}
   if(i>=1879&&i<1999||i>=2359&&i<2476){
    const w=smooth(y,622,934);
    q[0]*=1-.33*w;q[2]*=1-.37*w;
   }
   // Seat the three loose bands around the boot shaft.
   if(i>=3235&&i<3475||i>=3715&&i<3955){
    q[0]=Math.sign(x)*198+(x-Math.sign(x)*198)*.97;
    q[2]=13+(z-13)*.99+5;
   }
  }
  v[i]=q.map((x,k)=>scale<1?Math.round((x-origin[k])/scale):Math.fround(x/scale));
 }
}

// Delete superseded streams (including the old Sodan animation copy). Keep
// the embedded HCE neutral and the compressed animation views independently.
function pack({document:d,bin}){
 const accessors=[],views=[],chunks=[];
 const add=(o,k)=>{const ref=o[k];return map=>{o[k]=map.get(ref);assert(o[k]!==undefined);};};
 const used=new Set(),usedViews=new Set();
 function attr(o,k){used.add(o[k]);accessors.push(add(o,k));}
 function view(o,k){usedViews.add(o[k]);views.push(add(o,k));}
 for(const m of d.meshes)for(const p of m.primitives){
  attr(p,'indices');
  for(const k in p.attributes)attr(p.attributes,k);
  for(const target of p.targets??[])for(const k in target)attr(target,k);
  if(p.extras?.sodanNeutralView!==undefined)view(p.extras,'sodanNeutralView');
 }
 for(const s of d.skins)attr(s,'inverseBindMatrices');
 for(const a of d.animations)for(const s of a.samplers){attr(s,'input');attr(s,'output');}
 for(const im of d.images)view(im,'bufferView');
 function compact(array,keep,setters){
  const map=new Map();
  const out=array.filter((_,i)=>{if(!keep.has(i))return false;map.set(i,map.size);return true;});
  for(const set of setters)set(map);
  return out;
 }
 d.accessors=compact(d.accessors,used,accessors);
 for(const a of d.accessors)view(a,'bufferView');
 d.bufferViews=compact(d.bufferViews,usedViews,views);
 let size=0;
 for(const v of d.bufferViews){
  const b=v.extensions?.EXT_meshopt_compression??v;
  assert.equal(b.buffer,0);
  const start=b.byteOffset??0,data=b.replacement??bin.subarray(start,start+b.byteLength);
  delete b.replacement;
  b.byteOffset=size;b.byteLength=data.length;
  chunks.push(data,Buffer.alloc(pad(data.length)-data.length));size+=pad(data.length);
 }
 d.buffers[0].byteLength=size;
 const json=Buffer.from(JSON.stringify(d)),length=pad(json.length),header=Buffer.alloc(20),body=Buffer.alloc(8);
 header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+length+size,8);
 header.writeUInt32LE(length,12);header.write('JSON',16);
 body.writeUInt32LE(size);body.write('BIN',4);
 return Buffer.concat([header,json,Buffer.alloc(length-json.length,32),body,...chunks]);
}

function rebuild(raw,id){
 const d=raw.document,batches=new Map(),removed=new Set();
 for(const [mi,m] of d.meshes.entries())for(const [pi,p] of m.primitives.entries()){
  // Do not touch the authored face, hand controls, cutout strands, or
  // independently visible props. The low density bodies only need cleanup.
  if(id==='seolo'&&(mi!==2||![0,1,5].includes(pi)))continue;
  if(id==='hwigyeom'&&![0,2,3,5,6,7,10].includes(pi))continue;
  if(id==='damheo'&&(!mi||[10,11,31,32,33].includes(mi)))continue;
  if(id==='sodan'&&(mi<4||mi===4&&![0,5].includes(pi)))continue;
  const g=geometry(raw,p);
  const body=id==='seolo'&&pi===0||id==='hwigyeom'&&pi===0||id==='sodan'&&mi===4&&pi===0;
  if(body||id==='damheo')tailor(g,id,mi);
  const nape=p.extras?.seoloNapeMorph;
  const rows=nape?[...nape.short,...nape.long]:p.extras?.nape??[];
  const pins=new Set(rows.map(r=>r[0]));
  let ratio=.45,error=1.8;
  if(id==='seolo'&&pi===5){
   for(const v of g.fields.POSITION)v[2]-=.035*smooth(v[1]*1157+621,1200,1100);
  }
  if(id==='hwigyeom'&&pi===10){
   for(const q of g.fields.POSITION)q[2]-=21/982.35*smooth(q[1]*982.35+984.44,950,790);
  }
  if(body)ratio=1;
  else if(id==='seolo'&&pi===1){ratio=.42;error=.55;}
  else if(id==='hwigyeom'&&pi!==10){ratio=.34;error=.75;}
  else if(id==='sodan'&&mi>4){ratio=.18;error=1.25;}
  else if(id==='damheo'){
   if(mi===30){ratio=.54;error=1.15;}
   else if([4,5,12,13].includes(mi))ratio=1;
   else if(mi>=21&&mi<=24)error=3;
  }
  // The two hands are disjoint islands. Symmetric joint labels share
  // one error channel, while the actual bone indices stay side-specific.
  const hands=id==='damheo'&&mi===30;
  if(hands){
   const {JOINTS_0:j,WEIGHTS_0:w}=g.fields;
   const names=d.skins[0].joints.map(k=>d.nodes[k].name);
   const slot=j[47].indexOf(names.indexOf('middle_01_l'));
   assert(slot>0&&w[47][slot]<.001);
   w[47][0]+=w[47][slot];w[47][slot]=0;j[47][slot]=0;
  }
  const map=reduce(g,ratio,error,k=>pins.has(k)||id==='hwigyeom'&&pi===6&&k<436,
   k=>hands?d.nodes[d.skins[0].joints[k]].name.replace(/_[lr]$/,''):k);
  for(const row of rows){assert(map[row[0]]>=0);row[0]=map[row[0]];}
  if(p.extras?.hwigyeom||nape)console.log(id,p.extras.hwigyeom??'hair',g.fields.POSITION.length);
  // Only siblings with identity local transforms, one material and the same
  // skeleton can share a draw. Preserve the scene nodes and all bone indices.
  const batch=id==='sodan'&&mi>4||id==='damheo'&&![8,9].includes(mi);
  if(!batch){finish(raw,p,g);continue;}
  const node=d.nodes.find(n=>n.mesh===mi);
  const parent=d.nodes.find(n=>n.children?.includes(d.nodes.indexOf(node)));
  assert(node.skin===0&&!node.translation&&!node.rotation&&!node.scale&&!node.matrix&&m.primitives.length===1);
  if(id==='damheo'){
   assert(!d.materials[p.material].pbrMetallicRoughness.baseColorTexture);
   delete g.fields.TEXCOORD_0;delete p.attributes.TEXCOORD_0;
  }
  const prior=batches.get(p.material);
  if(!prior){
   batches.set(p.material,{p,g,parent});
   if(id==='damheo')m.name='Damheo | robe, boots and hands';
   continue;
  }
  assert.equal(parent,prior.parent);
  assert.deepEqual(Object.keys(g.fields).sort(),Object.keys(prior.g.fields).sort());
  const offset=prior.g.fields.POSITION.length;
  prior.g.triangles.push(...g.triangles.map(k=>offset+k));
  for(const key in g.fields)prior.g.fields[key].push(...g.fields[key]);
  removed.add(mi);delete node.mesh;delete node.skin;
 }
 for(const {p,g} of batches.values())finish(raw,p,g);
 const remap=new Map();
 d.meshes=d.meshes.filter((_,i)=>{if(removed.has(i))return false;remap.set(i,remap.size);return true;});
 for(const node of d.nodes)if(node.mesh!==undefined)node.mesh=remap.get(node.mesh);
}

// Run against the repacked file, including every untouched primitive.
function audit(raw){
 const d=raw.document;
 for(const mesh of d.meshes)for(const p of mesh.primitives){
  const {fields:f,triangles:t}=geometry(raw,p);
  const {POSITION:v,JOINTS_0:j,WEIGHTS_0:w}=f;
  for(const rows of Object.values(f)){
   assert.equal(rows.length,v.length);
   assert(rows.every(row=>row.every(Number.isFinite)));
  }
  assert.equal(new Set(t).size,v.length);
  assert(t.every(k=>k>=0&&k<v.length));
  for(let k=0;k<t.length;k+=3)assert(cross(v[t[k]],v[t[k+1]],v[t[k+2]]).lengthSq()>1e-26);
  if(j){
   assert(j.every(row=>row.every(k=>k<d.skins[0].joints.length)));
   const unit={5121:255,5123:65535,5126:1}[d.accessors[p.attributes.WEIGHTS_0].componentType];
   for(const row of w)assert(row.every(x=>x>=0)&&Math.abs(row.reduce((a,b)=>a+b,0)/unit-1)<1e-6);
  }
 }
}

const [input,out]=process.argv.slice(2);
assert(input&&out&&input!==out);
await mkdir(out,{recursive:true});
await opt.ready;
for(const [id,hash] of Object.entries(source)){
 const bytes=await readFile(join(input,id+'.glb'));
 assert.equal(sha256(bytes),hash);
 const raw=readGlb(bytes);
 if(id==='seolo'||id==='damheo')await restClearance(bytes,raw,id==='seolo'?11:9);
 rebuild(raw,id);
 const result=pack(raw);
 audit(readGlb(result));
 if(id==='sodan')assert.equal(sha256(bakeF03Glb(neutralSodanGlb(result),SODAN_USER_PRESET)),sha256(result));
 const d=raw.document,parts=d.meshes.flatMap(m=>m.primitives);
 console.log(id,result.length,parts.length,parts.reduce((n,p)=>n+d.accessors[p.indices].count/3,0));
 await writeFile(join(out,id+'.glb'),result);
}
