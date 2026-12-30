// Villagers who only ever stood get the walk of a neighbour with the same rig.
// Legs scale with the hips, so the stride does too.
//   HONRO_GLTF_TOOLS=<folder> node tools/character-pipeline/lend-walk.mjs <lender.glb> <in.glb> <out.glb> [extra lean, degrees] [coat width]
import {createRequire} from 'node:module';
import path from 'node:path';
import {THREE as T} from '../../topview/characters/world-api.mjs';

const need=createRequire(path.join(process.env.HONRO_GLTF_TOOLS??process.cwd(),'x.js'));
const {NodeIO}=need('@gltf-transform/core'),{ALL_EXTENSIONS}=need('@gltf-transform/extensions'),{MeshoptEncoder,MeshoptDecoder}=need('meshoptimizer');
await MeshoptEncoder.ready;await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const [from,source,output,lean=0,coat=0]=process.argv.slice(2),lender=await io.read(from),doc=await io.read(source);
const named=(d,name)=>d.getRoot().listNodes().find(n=>n.getName()===name),ratio=named(doc,'hips').getTranslation()[1]/named(lender,'hips').getTranslation()[1];
const walk=lender.getRoot().listAnimations().find(a=>a.getName()==='Walk'),buffer=doc.getRoot().listBuffers()[0];
doc.getRoot().listAnimations().find(a=>a.getName()==='Walk')?.dispose();
const own=doc.createAnimation('Walk'),inputs=new Map();
for(const channel of walk.listChannels()){
  const node=named(doc,channel.getTargetNode().getName()),sampler=channel.getSampler(),target=channel.getTargetPath(),out=sampler.getOutput(),size=target==='rotation'?4:3;
  if(!node)throw Error('no joint '+channel.getTargetNode().getName());
  const values=Array.from({length:out.getCount()},(_,i)=>out.getElement(i,[])).flat();
  if(target==='translation')for(let i=0;i<values.length;i++)values[i]*=ratio;
  const tilt={core:lean,head:-lean*.8}[node.getName()];
  if(tilt&&size===4)for(let i=0;i<values.length;i+=4)new T.Quaternion().fromArray(values,i).premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),tilt*Math.PI/180)).toArray(values,i);
  const key=sampler.getInput();
  if(!inputs.has(key))inputs.set(key,doc.createAccessor().setType('SCALAR').setArray(new Float32Array(key.getArray())).setBuffer(buffer));
  const copy=doc.createAnimationSampler().setInput(inputs.get(key)).setInterpolation(sampler.getInterpolation()).setOutput(doc.createAccessor().setType(out.getType()).setNormalized(size===4).setArray(size===4?Int16Array.from(values,v=>Math.round(v*32767)):new Float32Array(values)).setBuffer(buffer));
  own.addSampler(copy).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(target).setSampler(copy));
}
// Who was never meant to walk has a coat whose front snaps from one thigh to
// the other. Its cloth hangs across the stride, as on those who do (act1_npc.py, skirt).
if(coat){
  const scale=named(doc,'hips').getTranslation()[1]/.882,rows=[[.686,.84],[.739,.88],[.797,.82],[.863,.7],[.965,.25],[1.03,0]],joints=doc.getRoot().listSkins()[0].listJoints().map(n=>n.getName()),[hips,L,R]=['hips','thighL','thighR'].map(n=>joints.indexOf(n));
  let count=0;
  for(const mesh of doc.getRoot().listMeshes())for(const prim of mesh.listPrimitives()){
    const at=prim.getAttribute('POSITION'),set=prim.getAttribute('JOINTS_0'),weight=prim.getAttribute('WEIGHTS_0');
    const spot=[],j=[],w=[];
    for(let i=0;i<at.getCount();i++){
      const [x,y,z]=at.getElement(i,spot).map(v=>v/scale);set.getElement(i,j);weight.getElement(i,w);
      const own=n=>j.reduce((sum,k,c)=>sum+(k===n?w[c]:0),0),thigh=own(L)+own(R);
      if(y<.62||y>1.03||thigh<.02||thigh+own(hips)<.99||Math.hypot(x/(.224*coat),z/.172)<.78)continue;
      let k=0;while(k<rows.length-2&&y>rows[k+1][0])k++;
      const f=T.MathUtils.clamp((y-rows[k][0])/(rows[k+1][0]-rows[k][0]),0,1),hold=rows[k][1]+(rows[k+1][1]-rows[k][1])*f,mix=Math.min(1,Math.abs(x)/.115),near=x>0?L:R;
      set.setElement(i,[near,near===L?R:L,hips,0]);
      const a=hold*(.5+.5*mix)*(1+mix)/2,b=hold*(.5+.5*mix)-a;weight.setElement(i,[a,b,1-a-b,0]);count++;
    }
  }
  console.log('coat',count);
}
for(const accessor of doc.getRoot().listAccessors())if(accessor.listParents().every(parent=>parent===doc.getRoot()))accessor.dispose();
await io.write(output,doc);
console.log(output,'x'+ratio.toFixed(4));
