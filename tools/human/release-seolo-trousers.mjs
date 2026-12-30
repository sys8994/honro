// 설오's trousers were as full under the skirts of his coat as below them. Every
// raised thigh pushed the grey cloth out through the white lining, at each step
// of every run. Under the coat they are now cut closer; what shows is unchanged.
//   HONRO_GLTF_TOOLS=<folder with node_modules> node tools/human/release-seolo-trousers.mjs in.glb out.glb
// Then rerun tools/assets-lite/actors.mjs … seolo.
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import path from 'node:path';
const need=createRequire(path.join(process.env.HONRO_GLTF_TOOLS??process.cwd(),'x.js'));
const {NodeIO}=need('@gltf-transform/core'),{ALL_EXTENSIONS}=need('@gltf-transform/extensions'),{MeshoptDecoder,MeshoptEncoder}=need('meshoptimizer');
await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const [input,output]=process.argv.slice(2),io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const closer=.031,doc=await io.read(input);
const node=doc.getRoot().listNodes().find(n=>/skinned body/.test(n.getName())&&n.getMesh()),mesh=node.getMesh();
if(mesh.getExtras().trousers)throw Error('These trousers are already cut; start from the earlier release.');
const prim=mesh.listPrimitives().find(p=>p.getMaterial().getName()==='RB_cloth_seolo'),at=prim.getAttribute('POSITION'),n=at.getCount(),index=prim.getIndices().getArray();
const P=Array.from({length:n},(_,i)=>at.getElement(i,[]));
// Pieces of cloth: joined where they were only split for their texture.
const keys=new Map(),own=P.map(p=>{const k=p.map(v=>Math.round(v*1e4)).join();if(!keys.has(k))keys.set(k,keys.size);return keys.get(k);});
const up=Array.from({length:keys.size},(_,i)=>i),root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i;};
for(let t=0;t<index.length;t+=3){const a=root(own[index[t]]);up[root(own[index[t+1]])]=a;up[root(own[index[t+2]])]=root(a);}
const pieces=new Map();P.forEach((p,i)=>{const r=root(own[i]);pieces.has(r)?pieces.get(r).push(i):pieces.set(r,[i]);});
const trousers=[...pieces.values()].filter(l=>Math.max(...l.map(i=>P[i][1]))<1.05&&Math.min(...l.map(i=>P[i][1]))<.36);
if(trousers.length!==1)throw Error(`Expected one pair of trousers, found ${trousers.length}`);
const legs=trousers[0];let moved=0;
for(const i of legs){
  const [x,y,z]=P[i],amount=closer*smooth(y,.40,.54);if(!amount)continue;
  const ring=legs.filter(k=>Math.abs(P[k][1]-y)<.025&&P[k][0]*x>0),cx=ring.reduce((s,k)=>s+P[k][0],0)/ring.length,cz=ring.reduce((s,k)=>s+P[k][2],0)/ring.length;
  const dx=x-cx,dz=z-cz,r=Math.hypot(dx,dz)||1,pull=Math.min(amount,r*.4)/r;
  at.setElement(i,[x-dx*pull,y,z-dz*pull]);moved++;
}
mesh.setExtras({...mesh.getExtras(),trousers:'closer under the coat'});
await writeFile(output,await io.writeBinary(doc));
console.log(moved,'of',legs.length,'points');
