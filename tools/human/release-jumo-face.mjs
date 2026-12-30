// The innkeeper's jaw belongs to her skull. In the first release the chin was
// carried half by the chest: whenever she raised or turned her head it stayed
// behind, and speech dragged her throat. This binds it, gives the lower face its
// line back, turns the jaw about its joint and puts teeth and a tongue behind
// the lips.
//   HONRO_GLTF_TOOLS=<folder with node_modules> node tools/human/release-jumo-face.mjs in.glb out.glb
// Then pack with tools/rebirth/pack-glb.mjs and rerun tools/assets-lite/actors.mjs … jumo.
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import path from 'node:path';
import {unit,reshape,share,oldShare,turned,carried} from './jumo-face-shape.mjs';
const need=createRequire(path.join(process.env.HONRO_GLTF_TOOLS??process.cwd(),'x.js'));
const {NodeIO}=need('@gltf-transform/core'),{ALL_EXTENSIONS}=need('@gltf-transform/extensions'),{MeshoptDecoder,MeshoptEncoder}=need('meshoptimizer');
await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const [input,output]=process.argv.slice(2),io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const doc=await io.read(input),{size:K,at:A}=unit;
const node=doc.getRoot().listNodes().find(n=>n.getName()==='jumo_face'),mesh=node.getMesh(),joints=node.getSkin().listJoints().map(j=>j.getName());
if(mesh.getExtras().jaw)throw Error('This face is already bound; start from the first release.');
const head=joints.indexOf('head'),core=joints.indexOf('core'),jaw=mesh.getExtras().targetNames.indexOf('jaw');
const own=v=>v.map((x,i)=>(x-A[i])/K),out=v=>v.map((x,i)=>x*K+A[i]);

// Normals of the surface, joined where it was only split for its texture.
function normals(P,index){
  const keys=new Map(),group=[];
  for(let i=0;i<P.length/3;i++){const k=[0,1,2].map(j=>Math.round(first[i*3+j]*2e4)).join();if(!keys.has(k))keys.set(k,keys.size);group.push(keys.get(k));}
  const sum=new Float64Array(keys.size*3);
  for(let t=0;t<index.length;t+=3){
    const [a,b,c]=[0,1,2].map(j=>index[t+j]*3),u=[0,1,2].map(j=>P[b+j]-P[a+j]),v=[0,1,2].map(j=>P[c+j]-P[a+j]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    for(const q of [a,b,c])for(let j=0;j<3;j++)sum[group[q/3]*3+j]+=n[j];
  }
  return i=>{const g=group[i]*3,l=Math.hypot(sum[g],sum[g+1],sum[g+2])||1;return [sum[g]/l,sum[g+1]/l,sum[g+2]/l];};
}
let first;
for(const prim of mesh.listPrimitives()){
  const inner=/mouth/.test(prim.getMaterial().getName()),at=prim.getAttribute('POSITION'),move=prim.listTargets()[jaw].getAttribute('POSITION'),n=at.getCount(),v=[],d=[];
  first=Float32Array.from(at.getArray());
  const P=new Float32Array(n*3),J=new Float32Array(n*3),colour=prim.getAttribute('COLOR_0');
  const kind=i=>{if(!inner)return null;const [r]=colour.getElement(i,[]);return r>.08&&r<.15?'teeth':r<.02?'back':null;};
  // The line between the lips, and what lies above and below it.
  const row={teeth:[],back:[]};for(let i=0;i<n;i++){const k=kind(i);if(k)row[k].push([Math.round(at.getElement(i,v)[0]/K*50),v[1],i]);}
  const under=new Set();for(const list of Object.values(row))for(const [x,y,i] of list)if(list.some(q=>q[0]===x&&q[1]>y+.001))under.add(i);
  for(let i=0;i<n;i++){
    const u=own(at.getElement(i,v)),k=kind(i);
    let w=share(u,oldShare(u,move.getElement(i,d).map(x=>x/K)));
    if(k==='teeth'){w=0;if(under.has(i))u[1]-=.010;u[2]-=.012;}
    if(k==='back'){w=under.has(i)?.96:0;if(under.has(i)){u[1]-=.02;u[2]+=.05;}}
    const q=reshape(u);
    P.set(out(q),i*3);J.set(turned(q,w).map(x=>x*K),i*3);
    if(k==='teeth')colour.setElement(i,under.has(i)?[.27,.225,.18]:[.10,.075,.06]);
    if(k==='back'&&under.has(i))colour.setElement(i,[.13,.045,.04]);
  }
  if(!inner){
    // The lids were painted a shade for the hollow they rest in; shut, they lie in the open.
    const blink=prim.listTargets()[mesh.getExtras().targetNames.indexOf('blink')].getAttribute('POSITION');
    for(let i=0;i<n;i++)if(Math.hypot(...blink.getElement(i,d))>1e-5){const c=colour.getElement(i,[]),k=c[0]>.40?1.62:1.15;colour.setElement(i,c.map(x=>Math.min(.86,x*k)));}
    const index=prim.getIndices().getArray(),before=normals(first,index),after=normals(P,index),normal=prim.getAttribute('NORMAL'),J0=prim.getAttribute('JOINTS_0'),W0=prim.getAttribute('WEIGHTS_0');
    for(let i=0;i<n;i++){
      const a=before(i),b=after(i),o=normal.getElement(i,[]).map((x,j)=>x+b[j]-a[j]),l=Math.hypot(...o)||1;normal.setElement(i,o.map(x=>x/l));
      const h=Math.round(carried(own([...first.slice(i*3,i*3+3)]))*255)/255;
      J0.setElement(i,h>0?[head,h<1?core:0,0,0]:[core,0,0,0]);W0.setElement(i,h>0?[h,1-h,0,0]:[1,0,0,0]);
    }
  }
  at.setArray(P);move.setArray(J);
}
mesh.setExtras({...mesh.getExtras(),jaw:'skull'});
await writeFile(output,await io.writeBinary(doc));
