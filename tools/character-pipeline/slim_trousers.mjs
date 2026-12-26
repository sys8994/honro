// Sodan's trouser legs fill her skirt from the inside, so a knee raised by a
// full stride pushed the thigh out through the cloth. Nothing above the leg wraps
// is ever seen: draw the thigh in towards its own axis under the skirt.
// Only POSITION bytes change; weights, layout and material stay as released.
//   node tools/character-pipeline/slim_trousers.mjs <released.glb>
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {THREE} from '../../topview/characters/world-api.mjs';
import {parseModel} from './face-lite-glb.mjs';

const released='fb70e64fbb9deeaa55aca9170bc342a652e7274e92a6f06f9e68fa7d8e0c9cf0',slim=.4;
const bytes=readFileSync(process.argv[2]);
if(createHash('sha256').update(bytes).digest('hex')!==released)throw Error('not the released trousers');
const {scene}=await parseModel(bytes);
const jsonLength=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+jsonLength)),bin=jsonLength+28;
const cloth=[];
scene.traverse(o=>{if(o.isSkinnedMesh&&/silk/.test(o.material.name))cloth.push(o);});
const [mesh]=cloth.sort((a,b)=>b.geometry.attributes.position.count-a.geometry.attributes.position.count);
const {position,skinIndex,skinWeight}=mesh.geometry.attributes,{bones}=mesh.skeleton,index=mesh.geometry.index.array;
const points=Array.from({length:position.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(position,i));
// Connected pieces of cloth, joined across texture seams.
const parent=points.map((_,i)=>i),find=i=>parent[i]===i?i:parent[i]=find(parent[i]),seams=new Map();
points.forEach((p,i)=>{
  const key=p.toArray().map(v=>v.toFixed(3)).join();
  if(seams.has(key))parent[find(i)]=find(seams.get(key));else seams.set(key,i);
});
for(let i=0;i<index.length;i+=3)for(const j of [1,2])parent[find(index[i])]=find(index[i+j]);
const pieces=new Map();
points.forEach((_,i)=>pieces.set(find(i),[...pieces.get(find(i))??[],i]));
const moved=i=>[0,1,2,3].reduce((sum,k)=>sum+(/thigh|calf|foot/.test(bones[skinIndex.getComponent(i,k)].name)?skinWeight.getComponent(i,k):0),0);
const legs=[...pieces.values()].filter(v=>v.every(i=>moved(i)>.99)&&Math.max(...v.map(i=>points[i].y))>.7);
if(legs.length!==2)throw Error('Expected two trouser legs');

const primitives=json.meshes.flatMap(m=>m.primitives).filter(p=>json.accessors[p.attributes.POSITION].count===position.count);
if(primitives.length!==1)throw Error('Ambiguous cloth surface');
const accessor=json.accessors[primitives[0].attributes.POSITION],view=json.bufferViews[accessor.bufferView];
const start=bin+(view.byteOffset??0)+(accessor.byteOffset??0),stride=view.byteStride??12;
for(const leg of legs)for(const i of leg){
  const p=points[i],amount=slim*THREE.MathUtils.smoothstep(p.y,.36,.46);
  if(!amount)continue;
  const ring=leg.map(j=>points[j]).filter(q=>Math.abs(q.y-p.y)<.05);
  const middle=axis=>(Math.min(...ring.map(q=>q[axis]))+Math.max(...ring.map(q=>q[axis])))/2;
  bytes.writeFloatLE(p.x+(middle('x')-p.x)*amount,start+i*stride);
  bytes.writeFloatLE(p.z+(middle('z')-p.z)*amount,start+i*stride+8);
}
writeFileSync(fileURLToPath(new URL('../../topview/assets/characters3d/sodan.glb',import.meta.url)),bytes);
console.log('two trouser legs',legs.map(l=>l.length),createHash('sha256').update(bytes).digest('hex'));
