// Measure the animated footprint for the fixed 30-degree character camera.
// The radial horizontal bound covers all yaw angles at each sampled pose.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {AnimationMixer, LoopOnce, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const base=new URL('../assets/characters3d/',import.meta.url);
const manifest=JSON.parse(await fs.readFile(new URL('manifest.json',base),'utf8'));
const loader=new GLTFLoader(),vertex=new Vector3();
const out={};
for(const kind of process.argv.slice(2).length?process.argv.slice(2):Object.keys(manifest)){
  const file=await fs.readFile(new URL(kind+'.glb',base));
  const sha256=createHash('sha256').update(file).digest('hex');
  if(sha256!==manifest[kind].glbSha256)throw Error(`${kind} changed since the approved export`);
  const model=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
  const parts=[];
  model.scene.traverse(ob=>{if(ob.isSkinnedMesh)parts.push(ob);});
  const clips={};
  const mixer=new AnimationMixer(model.scene);
  for(const clip of model.animations){
    const frames=Math.max(1,Math.ceil(clip.duration*48));
    const action=mixer.clipAction(clip).reset().setLoop(LoopOnce,0).play();
    const bounds=[0,0,0];
    for(let frame=0;frame<=frames;frame++){
      action.time=Math.min(clip.duration*.999999,frame*clip.duration/frames);
      mixer.update(0);
      model.scene.updateMatrixWorld(true);
      for(const part of parts){
        const count=part.geometry.attributes.position.count;
        for(let i=0;i<count;i++){
          part.getVertexPosition(i,vertex).applyMatrix4(part.matrixWorld);
          const radial=Math.hypot(vertex.x,vertex.z),vert=vertex.y*Math.sqrt(.75);
          bounds[0]=Math.max(bounds[0],40*radial);
          bounds[1]=Math.max(bounds[1],40*(vert+.5*radial));
          bounds[2]=Math.max(bounds[2],40*(-vert+.5*radial));
        }
      }
    }
    clips[clip.name]=bounds.map(x=>Math.ceil(x*1000)/1000);
    action.stop();
  }
  out[kind]={sha256,maximum:[0,1,2].map(i=>Math.max(...Object.values(clips).map(b=>b[i]))),clips};
}
console.log(JSON.stringify(out,null,2));
