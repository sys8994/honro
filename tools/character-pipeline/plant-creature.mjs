// Stands a creature on the ground through every living clip: the root rises or
// sinks by as much as its lowest point is off, key by key. Death is left alone.
//   HONRO_GLTF_TOOLS=<node_modules> node tools/character-pipeline/plant-creature.mjs <kind ...>
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {THREE as T} from '../../topview/characters/world-api.mjs';
import {loadActor} from '../motion-audit/clips.mjs';

const need=createRequire(process.env.HONRO_GLTF_TOOLS+'/');
const {NodeIO}=need('@gltf-transform/core'),{ALL_EXTENSIONS}=need('@gltf-transform/extensions');
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),root=new URL('../../topview/assets/characters3d/',import.meta.url);
const table=new URL('manifest.json',root);
for(const kind of process.argv.slice(2)){
  const file=fileURLToPath(new URL(kind+'.glb',root)),doc=await io.read(file),{scene,clips}=await loadActor(kind);
  const meshes=[];scene.traverse(o=>o.isSkinnedMesh&&meshes.push(o));
  for(const clip of doc.getRoot().listAnimations()){
    const name=clip.getName();if(name==='Death')continue;
    const mixer=new T.AnimationMixer(scene),action=mixer.clipAction(clips.get(name)),end=clips.get(name).duration;
    action.setLoop(T.LoopOnce).clampWhenFinished=true;action.play();
    const path=clip.listChannels().find(c=>c.getTargetNode().getName()==='core'&&c.getTargetPath()==='translation');
    const times=path.getSampler().getInput(),value=path.getSampler().getOutput(),spot=new T.Vector3(),at=[];
    let most=0;
    for(let i=0;i<times.getCount();i++){
      mixer.setTime(Math.min(end,times.getScalar(i)));scene.updateMatrixWorld(true);
      let floor=Infinity;
      for(const mesh of meshes)for(let v=0;v<mesh.geometry.attributes.position.count;v++)floor=Math.min(floor,mesh.getVertexPosition(v,spot).applyMatrix4(mesh.matrixWorld).y);
      value.getElement(i,at);at[1]-=floor;value.setElement(i,at);most=Math.max(most,Math.abs(floor));
    }
    mixer.stopAllAction();mixer.uncacheRoot(scene);
    console.log(kind,name,most.toFixed(3));
  }
  await io.write(file,doc);
  const manifest=JSON.parse(readFileSync(table,'utf8'));
  manifest[kind].glbSha256=createHash('sha256').update(readFileSync(file)).digest('hex');
  writeFileSync(table,JSON.stringify(manifest,null,2)+'\n');
}
