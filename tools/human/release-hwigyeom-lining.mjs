// The lining of 휘겸's robe is a coarser cloth than the robe itself, laid right
// under it. With a thigh raised its flat faces came out through the blue as pale
// triangles that blinked at each step, and so did the tops of his trousers. The
// lining now hangs a little inside the robe, and the trousers are cut closer
// where the robe hides them.
//   node tools/human/release-hwigyeom-lining.mjs in.glb
// Releases the result to the game and the face editor alike. Then rerun
// tools/character-pipeline/motion-p0/bake.mjs hwigyeom, tools/assets-lite/actors.mjs …
// hwigyeom and topview/tools/build-actor-geometry.mjs.
// Only those points are written; the editor reads this file's own layout.
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {hwigyeomPayload} from '../../topview/face-editor/hwigyeom-runtime.mjs';
const inside=.03,closer=.045,input=process.argv[2],glb=Buffer.from(await readFile(input)),sha=b=>createHash('sha256').update(b).digest('hex'),old=sha(glb);
const head=glb.readUInt32LE(12),json=JSON.parse(glb.subarray(20,20+head)),body=28+head;
const mesh=json.meshes[json.nodes.find(n=>/^Hwigyeom \| body/.test(n.name)&&n.mesh!==undefined).mesh],prim=mesh.primitives.find(p=>/cloth, skin/.test(json.materials[p.material].name));
const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},kinds={5120:['Int8',1,127],5122:['Int16LE',2,32767],5123:['UInt16LE',2,1],5125:['UInt32LE',4,1],5126:['FloatLE',4,1]};
function field(index){
  const a=json.accessors[index],v=json.bufferViews[a.bufferView],[type,size,most]=kinds[a.componentType],w=width[a.type],step=v.byteStride??w*size,from=body+(v.byteOffset??0)+(a.byteOffset??0),one=a.normalized?1/most:1;
  return {accessor:a,get:i=>Array.from({length:w},(_,c)=>glb['read'+type](from+i*step+c*size)*one),set:(i,p)=>p.forEach((x,c)=>glb['write'+type](a.componentType===5126?x:Math.round(x/one),from+i*step+c*size))};
}
const at=field(prim.attributes.POSITION),corner=field(prim.indices),n=at.accessor.count,index=Array.from({length:corner.accessor.count},(_,i)=>corner.get(i)[0]);
// The file stores the body small; the root's bind matrix brings it back to metres.
const skin=json.skins[json.nodes.find(k=>/^Hwigyeom \| body/.test(k.name)&&k.mesh!==undefined).skin],m=field(skin.inverseBindMatrices).get(skin.joints.findIndex(j=>json.nodes[j].name==='Root')),metres=Math.hypot(m[0],m[1],m[2]);
const raw=Array.from({length:n},(_,i)=>at.get(i));
const keys=new Map(),own=raw.map(p=>{const k=p.map(v=>Math.round(v*1e5)).join();if(!keys.has(k))keys.set(k,keys.size);return keys.get(k);});
const up=Array.from({length:keys.size},(_,i)=>i),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i;};
for(let t=0;t<index.length;t+=3){const a=find(own[index[t]]);up[find(own[index[t+1]])]=a;up[find(own[index[t+2]])]=find(a);}
const pieces=new Map();for(let i=0;i<n;i++){const r=find(own[i]);pieces.has(r)?pieces.get(r).push(i):pieces.set(r,[i]);}
// It is the one piece that goes all the way round the skirts.
const span=(l,c)=>{const v=l.map(i=>raw[i][c]);return Math.max(...v)-Math.min(...v);},room=l=>span(l,0)*span(l,1)*span(l,2);
const lining=[...pieces.values()].filter(l=>l.length>150).sort((a,b)=>room(b)-room(a))[0];
if(lining.length!==200)throw Error('Not the lining: '+lining.length);
const smooth=x=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t);},mean=(l,c)=>l.reduce((s,i)=>s+raw[i][c],0)/l.length;
// Toward the middle of what it goes round: the cloth has two faces, and both must go in.
const draw=(i,x,z,by)=>{const [px,py,pz]=raw[i],dx=px-x,dz=pz-z,r=Math.hypot(dx,dz);if(r)at.set(i,[px-dx/r*Math.min(by/metres,r*.5),py,pz-dz/r*Math.min(by/metres,r*.5)]);};
const top=Math.max(...lining.map(i=>raw[i][1])),x=mean(lining,0),z=mean(lining,2);
for(const i of lining)draw(i,x,z,inside*smooth((top-raw[i][1])*metres/.10));
// The two legs of the trousers: high as the belt, long as the shin, on one side.
const low=l=>Math.min(...l.map(i=>raw[i][1])),high=l=>Math.max(...l.map(i=>raw[i][1]));
const legs=[...pieces.values()].filter(l=>l.length>90&&l.length<110&&(high(l)-low(l))*metres>.75&&high(l)<=top+.04);
if(legs.length!==2)throw Error('Not the trousers: '+legs.length);
for(const leg of legs){const belt=high(leg);for(const i of leg){
  const ring=leg.filter(k=>Math.abs(raw[k][1]-raw[i][1])<.03);
  draw(i,mean(ring,0),mean(ring,2),closer*smooth((raw[i][1]-belt+.55/metres)/(.17/metres)));
}}
const hash=sha(glb),file=name=>new URL('../../'+name,import.meta.url),read=async name=>JSON.parse(await readFile(file(name))),write=(name,o)=>writeFile(file(name),JSON.stringify(o,null,2)+'\n');
const manifestPath='topview/assets/characters3d/manifest.json',catalogPath='topview/face-editor/candidates.json',statePath='topview/face-editor/state.mjs';
const manifest=await read(manifestPath),catalog=await read(catalogPath),entry=manifest.hwigyeom,c=catalog.hwigyeom;
if(entry.glbSha256!==old)throw Error('The input is not the present release.');
await writeFile(file(entry.glb),glb);
entry.sha256=entry.glbSha256=entry.geometry.sockets.sha256=entry.geometry.downed.source.sha256=hash;
const previousBasisHash=sha(hwigyeomPayload({...c,glbSha256:old}));c.glbSha256=c.sourceSha256=hash;
await write(manifestPath,manifest);await write(catalogPath,catalog);
await write('art/characters3d/hwigyeom/release-inner-lining.json',{character:'hwigyeom',inputSha256:old,previousBasisHash,source:'tools/human/release-hwigyeom-lining.mjs',glb:entry.glb,sha256:hash,basisHash:sha(hwigyeomPayload(c))});
// Work saved in the editor on the previous release opens on this one.
const state=await readFile(file(statePath),'utf8');
await writeFile(file(statePath),state.replace('const releases=[',`// The robe's lining hangs further inside; the face and its controls are unchanged.
const beforeInnerLining=new Map([
  ['${hash}',{ // hwigyeom
    baseAssetHash:'${old}',
    basisHash:'${previousBasisHash}'}],
]);
const releases=[beforeInnerLining,`));
console.log(lining.length,legs.map(l=>l.length),'points',hash.slice(0,12));
