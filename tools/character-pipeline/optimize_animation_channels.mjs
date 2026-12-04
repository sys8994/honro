/** Elide decoded, redundant TRS channels before final GLB compression. */
import assert from 'node:assert/strict';
import {readFile,writeFile,realpath,access} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {delimiter,resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {MeshoptDecoder} from '../../topview/characters/world-api.mjs';

const paths={translation:'getTranslation',rotation:'getRotation',scale:'getScale'};
// The Blender NLA bake leaves sub-micrometre translation and float-scale drift.
// Rest rotations are tested in quaternion space, with q and -q equivalent.
const restTolerance=1e-6, constantTolerance=1e-7;
const getArray=accessor=>accessor.getArray();
const duration=animation=>Math.max(...animation.listSamplers().map(s=>getArray(s.getInput()).at(-1)));

async function transformDependencies(){
  const executable=process.platform==='win32'?'gltf-transform.cmd':'gltf-transform';
  for(const directory of (process.env.PATH??'').split(delimiter)){
    try{
      const candidate=join(directory,executable);
      await access(candidate);
      const require=createRequire(await realpath(candidate));
      require.resolve('@gltf-transform/core');
      const load=name=>import(pathToFileURL(require.resolve(name)).href);
      return Promise.all([load('@gltf-transform/core'),load('@gltf-transform/extensions'),load('@gltf-transform/functions')]);
    }catch(error){
      if(!['ENOENT','MODULE_NOT_FOUND','ENOTDIR'].includes(error.code))throw error;
    }
  }
  throw Error('Run using npm exec --yes --package=@gltf-transform/cli@4.2.1 -- node tools/character-pipeline/optimize_animation_channels.mjs');
}

function maxError(values,expected,path){
  let maximum=0;
  for(let offset=0;offset<values.length;offset+=expected.length){
    let direction=1;
    if(path==='rotation'){
      const dot=expected.reduce((sum,value,index)=>sum+values[offset+index]*value,0);
      if(dot<0)direction=-1;
    }
    for(let index=0;index<expected.length;index++){
      maximum=Math.max(maximum,Math.abs(direction*values[offset+index]-expected[index]));
    }
  }
  return maximum;
}

function classify(channel){
  const node=channel.getTargetNode(),path=channel.getTargetPath();
  const sampler=channel.getSampler(),output=sampler.getOutput();
  if(!node||!Object.hasOwn(paths,path)||sampler.getInterpolation()==='CUBICSPLINE'||output.getNormalized())return null;
  const values=getArray(output),expected=node[paths[path]]();
  assert.equal(values.length,expected.length*sampler.getInput().getCount());
  const error=maxError(values,expected,path);
  const first=values.slice(0,expected.length);
  return {path,first,error,rest:error<=restTolerance,constant:maxError(values,first,path)<=constantTolerance};
}

function shrinkTracks(document){
  const found={};
  for(const path of Object.keys(paths))found[path]={channels:0,removedRest:0,retainedConstantPose:0,collapsedConstantKeys:0,maxRemovedRestError:0};
  for(const animation of document.getRoot().listAnimations()){
    const channels=animation.listChannels(),end=duration(animation);
    const rows=channels.map(channel=>({channel,data:classify(channel),sampler:channel.getSampler()}));
    // Keep one explicit end sample. Three derives clip length from all input arrays.
    const keeper=rows.find(row=>!row.data?.rest&&!row.data?.constant&&getArray(row.sampler.getInput()).at(-1)===end)
      ??rows.find(row=>!row.data?.rest&&getArray(row.sampler.getInput()).at(-1)===end)
      ??rows.find(row=>getArray(row.sampler.getInput()).at(-1)===end);
    for(const row of rows){
      const {channel,data,sampler}=row;
      if(!data)continue;
      const receipt=found[data.path];
      receipt.channels++;
      if(data.rest&&row!==keeper){
        receipt.removedRest++;
        receipt.maxRemovedRestError=Math.max(receipt.maxRemovedRestError,data.error);
        channel.dispose();
      }else if(data.constant){
        if(!data.rest)receipt.retainedConstantPose++;
        const times=getArray(sampler.getInput()),count=row===keeper?Math.min(times.length,2):1;
        if(times.length<=count)continue;
        const output=sampler.getOutput(),first=data.first;
        const keys=new Float32Array(count===1?[times[0]]:[times[0],end]);
        const values=new Float32Array(count===1?first:[...first,...first]);
        const inputs=document.createAccessor().setType('SCALAR').setBuffer(sampler.getInput().getBuffer()).setArray(keys);
        const outputs=document.createAccessor().setType(output.getType()).setBuffer(output.getBuffer()).setArray(values);
        const compact=document.createAnimationSampler().setInput(inputs).setOutput(outputs).setInterpolation('STEP');
        animation.addSampler(compact);
        channel.setSampler(compact);
        receipt.collapsedConstantKeys+=times.length-count;
      }
    }
    disposeUnusedSamplers(animation);
    assert.equal(duration(animation),end,animation.getName());
  }
  return found;
}

function disposeUnusedSamplers(animation){
  const used=new Set(animation.listChannels().map(channel=>channel.getSampler()));
  for(const sampler of animation.listSamplers())if(!used.has(sampler))sampler.dispose();
}

function shareSamplers(animation){
  const ids=new Map(),shared=new Map();
  const id=accessor=>{
    if(!ids.has(accessor))ids.set(accessor,ids.size);
    return ids.get(accessor);
  };
  for(const channel of animation.listChannels()){
    const sampler=channel.getSampler();
    const signature=[id(sampler.getInput()),id(sampler.getOutput()),sampler.getInterpolation()].join('/');
    if(shared.has(signature))channel.setSampler(shared.get(signature));
    else shared.set(signature,sampler);
  }
  disposeUnusedSamplers(animation);
}

function removeUnusedAccessors(root){
  for(const accessor of root.listAccessors()){
    if(accessor.listParents().every(parent=>parent===root))accessor.dispose();
  }
}

function removeAuthoringExtras(root){
  for(const node of root.listNodes()){
    const {source_islands,palette_regions,pose_editing,...keep}=node.getExtras();
    node.setExtras(keep);
  }
  for(const scene of root.listScenes()){
    const {'Source fitted skin':_skin,'Seolo cloth PBR':_cloth,...keep}=scene.getExtras();
    scene.setExtras(keep);
  }
}

function glbStats(bytes){
  const header=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const jsonBytes=header.getUint32(12,true);
  const gltf=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jsonBytes)));
  const animations=gltf.animations??[];
  const tracks=animations.flatMap(animation=>animation.channels);
  const samplers=animations.flatMap(animation=>animation.samplers);
  const timeAccessors=new Set(samplers.map(sampler=>sampler.input));
  const primitives=gltf.meshes.flatMap(mesh=>mesh.primitives);
  const vertexCount=primitive=>gltf.accessors[primitive.attributes.POSITION].count;
  const jointNodes=new Set((gltf.skins??[]).flatMap(skin=>skin.joints));
  return {totalBytes:bytes.byteLength,jsonBytes,binBytes:bytes.byteLength-jsonBytes-28,
    triangles:primitives.reduce((count,p)=>count+(p.mode===undefined||p.mode===4?(p.indices===undefined?vertexCount(p):gltf.accessors[p.indices].count)/3:0),0),
    renderVertices:primitives.reduce((count,p)=>count+vertexCount(p),0),
    skinnedVertices:primitives.filter(p=>p.attributes.JOINTS_0!==undefined).reduce((count,p)=>count+vertexCount(p),0),
    primitives:primitives.length,materials:(gltf.materials??[]).length,joints:jointNodes.size,
    channels:tracks.length,channelPaths:Object.fromEntries(Object.keys(paths).map(path=>[path,tracks.filter(track=>track.target.path===path).length])),
    samplers:samplers.length,keys:samplers.reduce((count,sampler)=>count+gltf.accessors[sampler.input].count,0),
    timeArrays:timeAccessors.size,timeKeys:[...timeAccessors].reduce((count,index)=>count+gltf.accessors[index].count,0),
    accessors:gltf.accessors.length,clips:animations.length};
}

async function main(){
  const [, , input,output,report]=process.argv;
  if(input==='--inspect'&&output){
    console.log(JSON.stringify(glbStats(await readFile(output)),null,2));
    return;
  }
  if(!input||!output||resolve(input)===resolve(output))throw Error('Usage: optimize_animation_channels.mjs IN.glb OUT.glb [report.json] | --inspect FILE.glb');
  const [{NodeIO,PropertyType},{ALL_EXTENSIONS},{dedup}]=await transformDependencies();
  await MeshoptDecoder.ready;
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
  const bytes=await readFile(input);
  const document=await io.readBinary(bytes);
  const root=document.getRoot();
  const detail=shrinkTracks(document);
  removeUnusedAccessors(root);
  await document.transform(dedup({propertyTypes:[PropertyType.ACCESSOR]}));
  for(const animation of root.listAnimations())shareSamplers(animation);
  removeUnusedAccessors(root);
  removeAuthoringExtras(root);
  // Emit plain GLB for existing simplify/Meshopt steps. Quantization on the
  // original input is already decoded and is not reapplied here.
  root.listExtensionsUsed().find(ext=>ext.extensionName==='EXT_meshopt_compression')?.dispose();
  const optimized=await io.writeBinary(document);
  await writeFile(output,optimized);
  const summary={before:glbStats(bytes),plainOptimized:glbStats(optimized),detail};
  const json=JSON.stringify(summary,null,2)+'\n';
  if(report)await writeFile(report,json);
  process.stdout.write(json);
}

await main();
