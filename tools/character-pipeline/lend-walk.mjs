// Villagers who only ever stood get the walk of a neighbour with the same rig.
// Legs scale with the hips, so the stride does too.
//   HONRO_GLTF_TOOLS=<folder> node tools/character-pipeline/lend-walk.mjs <lender.glb> <in.glb> <out.glb> [extra lean, degrees] [coat width]
import {createRequire} from 'node:module';
import path from 'node:path';
import {hangCoat} from './coat-weights.mjs';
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
if(+coat)console.log('coat',hangCoat(doc,+coat));
for(const accessor of doc.getRoot().listAccessors())if(accessor.listParents().every(parent=>parent===doc.getRoot()))accessor.dispose();
await io.write(output,doc);
console.log(output,'x'+ratio.toFixed(4));
