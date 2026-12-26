// The skirts of the two long coats hung on the thighs alone, back and sides
// included: a raised knee swept the whole coat up into a ball. The cloth
// behind a thigh is not carried by it. Hand part of that weight to the hips.
// Only WEIGHTS_0 bytes change; layout, shape and material stay as released.
//   node tools/character-pipeline/drape_coat.mjs <released.glb> <kind>
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {THREE} from '../../topview/characters/world-api.mjs';
import {parseModel} from './face-lite-glb.mjs';

const released={
  hwigyeom:'e776a409db1b86542fae09a400c508861503a58bc15cd8c76cd06864d72654c6',
  damheo:'9df457f590f8f5d2c48601989bbf0c338eb38e45d0359804adade2003a8315d2'
};
const share=.55;
const [,,source,kind]=process.argv;
const bytes=readFileSync(source);
if(createHash('sha256').update(bytes).digest('hex')!==released[kind])throw Error(`${kind}: not the released coat`);
const {scene}=await parseModel(bytes);
scene.updateWorldMatrix(true,true);
const jsonLength=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+jsonLength)),bin=jsonLength+28;
const {smoothstep}=THREE.MathUtils;
let changed=0;
scene.traverse(mesh=>{
  if(!mesh.isSkinnedMesh||!/cloth/.test(mesh.material.name))return;
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes,{bones}=mesh.skeleton;
  const bone=(i,k)=>bones[skinIndex.getComponent(i,k)].name,weight=(i,k)=>skinWeight.getComponent(i,k);
  // Connected pieces of cloth, joined across texture seams.
  const parent=[...Array(position.count).keys()],find=i=>parent[i]===i?i:parent[i]=find(parent[i]);
  const seams=new Map(),points=[];
  for(let i=0;i<position.count;i++){
    const p=mesh.applyBoneTransform(i,new THREE.Vector3().fromBufferAttribute(position,i)).applyMatrix4(mesh.matrixWorld);
    const key=p.toArray().map(v=>v.toFixed(3)).join();
    points.push(p);
    if(seams.has(key))parent[find(i)]=find(seams.get(key));else seams.set(key,i);
  }
  const index=mesh.geometry.index.array;
  for(let i=0;i<index.length;i+=3)for(const j of [1,2])parent[find(index[i])]=find(index[i+j]);
  const pieces={};
  for(let i=0;i<position.count;i++){
    const piece=pieces[find(i)]??={size:0,low:Infinity,hips:0};
    piece.size++;piece.low=Math.min(piece.low,points[i].y);
    for(let k=0;k<4;k++)if(bone(i,k)==='pelvis')piece.hips+=weight(i,k);
  }
  const accessors=json.meshes.flatMap(m=>m.primitives)
    .filter(p=>p.attributes.WEIGHTS_0!==undefined&&json.accessors[p.attributes.POSITION].count===position.count);
  if(accessors.length!==1)throw Error('Ambiguous cloth surface');
  const accessor=json.accessors[accessors[0].attributes.WEIGHTS_0],view=json.bufferViews[accessor.bufferView];
  const float=accessor.componentType===5126,stride=view.byteStride??(float?16:4),start=bin+(view.byteOffset??0)+(accessor.byteOffset??0);
  for(let i=0;i<position.count;i++){
    const {size,low,hips}=pieces[find(i)],{y,z}=points[i];
    const loose=share*smoothstep(-z,-.08,.10)*smoothstep(-y,-.9,-.6);
    const pelvis=[0,1,2,3].find(k=>bone(i,k)==='pelvis'&&weight(i,k)>0);
    if(size<=50||low>=.6||hips/size<=.2||loose<=0||pelvis===undefined)continue;
    const row=[0,1,2,3].map(k=>weight(i,k)*(/thigh|calf/.test(bone(i,k))?1-loose:1));
    row[pelvis]+=1-row.reduce((a,b)=>a+b);
    if(float)row.forEach((v,k)=>bytes.writeFloatLE(v,start+i*stride+4*k));
    else{
      const units=row.map(v=>Math.round(v*255));units[pelvis]+=255-units.reduce((a,b)=>a+b);
      units.forEach((v,k)=>{bytes[start+i*stride+k]=v;});
    }
    changed++;
  }
});
writeFileSync(fileURLToPath(new URL(`../../topview/assets/characters3d/${kind}.glb`,import.meta.url)),bytes);
console.log(kind,changed,'coat vertices',createHash('sha256').update(bytes).digest('hex'));
