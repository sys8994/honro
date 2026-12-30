// A townswoman's linen legs came out through the side of her skirt when she
// knelt or crouched. Only the socks show below it: draw the leg in towards its
// own axis above the ankle (as slim_trousers.mjs does for Sodan). Only
// POSITION bytes change; run once on a file whose legs are still full.
//   node tools/character-pipeline/slim-npc-skirt-legs.mjs <in.glb> <out.glb>
// Afterwards: topview/tools/sample-actor-geometry.mjs --model <kind>
import {readFileSync,writeFileSync} from 'node:fs';
import {THREE} from '../../topview/characters/world-api.mjs';
import {parseModel} from './face-lite-glb.mjs';

const [input,output]=process.argv.slice(2),slim=.88,bytes=readFileSync(input),{scene}=await parseModel(bytes);
const length=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+length)),bin=length+28;
let mesh;scene.traverse(o=>{if(o.isSkinnedMesh)mesh??=o;});
const {position}=mesh.geometry.attributes,index=mesh.geometry.index.array;
const points=Array.from({length:position.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(position,i));
const parent=points.map((_,i)=>i),find=i=>parent[i]===i?i:parent[i]=find(parent[i]),seams=new Map();
points.forEach((p,i)=>{
  const key=p.toArray().map(v=>v.toFixed(4)).join();
  if(seams.has(key))parent[find(i)]=find(seams.get(key));else seams.set(key,i);
});
for(let i=0;i<index.length;i+=3)for(const j of [1,2])parent[find(index[i])]=find(index[i+j]);
const pieces=new Map();
points.forEach((_,i)=>pieces.set(find(i),[...pieces.get(find(i))??[],i]));
const height=list=>{const y=list.map(i=>points[i].y);return [Math.min(...y),Math.max(...y)];};
// A pair of pieces, one on each side of the midline, from the shin to the hip.
const legs=[...pieces.values()].filter(list=>{
  const [low,high]=height(list),x=list.map(i=>points[i].x);
  return low<.3&&high-low>.5&&Math.abs(Math.min(...x)+Math.max(...x))>.1;
});
if(legs.length!==2||legs[0].length!==legs[1].length)throw Error(`Expected two legs, found ${legs.map(l=>l.length)}`);
// The knee is a piece of its own, round the leg.
const knees=[...pieces.values()].filter(list=>{const [low,high]=height(list);return low>.35&&high<.55;});
if(knees.length!==2)throw Error(`Expected two knees, found ${knees.map(l=>l.length)}`);
const accessor=json.accessors[json.meshes[0].primitives[0].attributes.POSITION],view=json.bufferViews[accessor.bufferView];
const start=bin+(view.byteOffset??0)+(accessor.byteOffset??0),stride=view.byteStride??12;
for(const leg of [...legs,...knees]){
  const [low]=height(leg);
  for(const i of leg){
    const p=points[i],amount=slim*THREE.MathUtils.smoothstep(p.y,low-.04,low+.03);
    if(!amount)continue;
    const ring=leg.map(j=>points[j]).filter(q=>Math.abs(q.y-p.y)<.05);
    const middle=axis=>(Math.min(...ring.map(q=>q[axis]))+Math.max(...ring.map(q=>q[axis])))/2;
    bytes.writeFloatLE(p.x+(middle('x')-p.x)*amount,start+i*stride);
    bytes.writeFloatLE(p.z+(middle('z')-p.z)*amount,start+i*stride+8);
  }
}
writeFileSync(output,bytes);
console.log(output,legs.map(leg=>leg.length));
