// A sleeve cut as its own piece ends inside the shoulder. Bound to the upper arm
// alone, that end swung out through the coat whenever the arm went up. What
// lies inside the joint stays with the shoulder instead; only the bytes of
// those points change. And the front of his coat drew in again below the knee,
// round as an egg: it falls straight from where it stands furthest out.
// Run once, on the release before it; then
// motion-p0/bake.mjs damheo, tools/assets-lite/actors.mjs … damheo and
// topview/tools/build-actor-geometry.mjs.
//   node tools/character-pipeline/fit-damheo-robe.mjs
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {damheoRuntimePayload} from '../../topview/face-editor/damheo-runtime.mjs';
import {THREE} from '../../topview/characters/world-api.mjs';

const kind='damheo',folder=fileURLToPath(new URL('../../topview/assets/characters3d/',import.meta.url)),file=folder+kind+'.glb';
const bytes=readFileSync(file),before=createHash('sha256').update(bytes).digest('hex'),length=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+length)),bin=length+28;
const start=a=>bin+(json.bufferViews[a.bufferView].byteOffset??0)+(a.byteOffset??0);
// How far the front of the coat stood out, by height.
const drawn=[[.44,.236],[.41,.232],[.35,.162],[.29,.156],[.23,.125]];
let moved=0;
for(const node of json.nodes)if(node.mesh!==undefined&&node.skin!==undefined)for(const {attributes} of json.meshes[node.mesh].primitives){
  const [at,joint,weight]=['POSITION','JOINTS_0','WEIGHTS_0'].map(k=>json.accessors[attributes[k]]);
  if(at.componentType!==5126||weight.componentType!==5126||joint.componentType!==5121)continue;
  const skin=json.skins[node.skin],ibm=json.accessors[skin.inverseBindMatrices],names=skin.joints.map(i=>json.nodes[i].name);
  const bind=name=>new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(Array.from({length:16},(_,k)=>bytes.readFloatLE(start(ibm)+names.indexOf(name)*64+k*4))).invert());
  // Pieces of cloth hung from hips and thighs, down past the knee.
  const step=json.bufferViews[at.bufferView].byteStride??12,read=i=>[0,1,2].map(k=>bytes.readFloatLE(start(at)+i*step+k*4)),index=json.accessors[json.meshes[node.mesh].primitives.find(p=>p.attributes===attributes).indices];
  const parent=Array.from({length:at.count},(_,i)=>i),find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i;},seams=new Map();
  for(let i=0;i<at.count;i++){const key=read(i).map(v=>Math.round(v*2e4)).join();if(seams.has(key))parent[find(i)]=find(seams.get(key));else seams.set(key,i);}
  const corner=i=>index.componentType===5125?bytes.readUInt32LE(start(index)+i*4):bytes.readUInt16LE(start(index)+i*2);
  for(let i=0;i<index.count;i+=3){const a=find(corner(i));parent[find(corner(i+1))]=a;parent[find(corner(i+2))]=a;}
  const pieces=new Map();
  for(let i=0;i<at.count;i++){
    const piece=pieces.get(find(i))??pieces.set(find(i),{rows:[],hips:0,shin:0,low:1}).get(find(i)),[,y]=read(i);piece.rows.push(i);piece.low=Math.min(piece.low,y);
    for(let k=0;k<4;k++){const w=bytes.readFloatLE(start(weight)+i*16+k*4),name=names[bytes[start(joint)+i*4+k]];if(name==='pelvis')piece.hips+=w;else if(/^(calf|foot)/.test(name))piece.shin+=w;}
  }
  for(const {rows,hips,shin,low} of pieces.values()){
    if(low>.45||hips<.3*rows.length||shin>.05*rows.length)continue;
    for(const i of rows){
      const [,y,z]=read(i);if(z<=0||y>.86)continue;
      const close=1-.13*THREE.MathUtils.smoothstep(.86-y,0,.22);
      if(y>.44){bytes.writeFloatLE(z*close,start(at)+i*step+8);moved++;continue;}
      let k=1;while(k<drawn.length-1&&y<drawn[k][0])k++;
      const [y0,z0]=drawn[k-1],[y1,z1]=drawn[k],out=z0+(z1-z0)*THREE.MathUtils.clamp((y0-y)/(y0-y1),0,1);
      bytes.writeFloatLE(z*close*(.236+.012*(.44-y)/.2)/out,start(at)+i*step+8);moved++;
    }
  }
  for(const s of ['l','r']){
    const arm=names.indexOf('upperarm_'+s),collar=names.indexOf('clavicle_'+s);if(arm<0||collar<0)continue;
    const shoulder=bind('upperarm_'+s),along=bind('lowerarm_'+s).sub(shoulder).normalize();
    for(let i=0;i<at.count;i++){
      const w=[0,1,2,3].map(k=>bytes.readFloatLE(start(weight)+i*16+k*4)),j=[0,1,2,3].map(k=>bytes[start(joint)+i*4+k]);
      const own=j.findIndex((v,k)=>v===arm&&w[k]>.98);if(own<0)continue;
      const p=new THREE.Vector3(...[0,1,2].map(k=>bytes.readFloatLE(start(at)+i*(json.bufferViews[at.bufferView].byteStride??12)+k*4)));
      const down=p.sub(shoulder).dot(along),keep=THREE.MathUtils.smoothstep(down,-.05,.07);
      if(keep>=.999)continue;
      // And it lies a little deeper than the cloth over it.
      const axis=along.clone().multiplyScalar(down),sink=.80+.20*THREE.MathUtils.smoothstep(down,-.02,.05);
      p.sub(axis).multiplyScalar(sink).add(axis).add(shoulder).toArray().forEach((v,k)=>bytes.writeFloatLE(v,start(at)+i*(json.bufferViews[at.bufferView].byteStride??12)+k*4));
      [keep,1-keep,0,0].forEach((v,k)=>bytes.writeFloatLE(v,start(weight)+i*16+k*4));
      [arm,collar,0,0].forEach((v,k)=>{bytes[start(joint)+i*4+k]=v;});moved++;
    }
  }
}
const after=createHash('sha256').update(bytes).digest('hex'),at=name=>new URL('../../'+name,import.meta.url),sha=b=>createHash('sha256').update(b).digest('hex');
const manifest='topview/assets/characters3d/manifest.json',catalogue='topview/face-editor/candidates.json',state='topview/face-editor/state.mjs';
writeFileSync(file,bytes);
writeFileSync(at(manifest),readFileSync(at(manifest),'utf8').replaceAll(before,after));
const catalog=JSON.parse(readFileSync(at(catalogue))),c=catalog.damheo,previousBasisHash=sha(damheoRuntimePayload(c));
if(c.glbSha256!==before)throw Error('The input is not the present release.');
c.glbSha256=c.sourceSha256=after;writeFileSync(at(catalogue),JSON.stringify(catalog,null,2)+'\n');
writeFileSync(at('art/characters3d/damheo/release-robe-fit.json'),JSON.stringify({character:'damheo',inputSha256:before,previousBasisHash,source:'tools/character-pipeline/fit-damheo-robe.mjs',glb:'topview/assets/characters3d/damheo.glb',sha256:after,basisHash:sha(damheoRuntimePayload(c))},null,2)+'\n');
// Work saved in the editor on the previous release opens on this one.
writeFileSync(at(state),readFileSync(at(state),'utf8').replace('const releases=[',`// The sleeves are seated in the shoulder and the coat falls straight; the face and its controls are unchanged.
const beforeRobeFit=new Map([
  ['${after}',{ // damheo
    baseAssetHash:'${before}',
    basisHash:'${previousBasisHash}'}],
]);
const releases=[beforeRobeFit,`));
console.log(kind,moved,before.slice(0,12),'->',after.slice(0,12));
