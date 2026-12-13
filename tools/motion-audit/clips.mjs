// Every shipped clip of every animated actor, as the game plays it (a
// hero's clips come from its motion pack), sampled at the 60 Hz display rate.
import {readFile} from 'node:fs/promises';
import {THREE,GLTFLoader,MeshoptDecoder} from '../../topview/characters/world-api.mjs';
import {applyMotionPack,readMotionPack} from '../../topview/src/motion-pack.mjs';
import {displayRate,popsIn,regionOf} from './detect.mjs';

// Clips the game repeats; every other clip plays once.
export const loopClips=new Set(['Idle','Walk','Run','AirLoop','RestIdle','Sit','Hold']);

const assets=new URL('../../topview/assets/characters3d/',import.meta.url);
export const manifest=JSON.parse(await readFile(new URL('manifest.json',assets),'utf8'));

// motion:false leaves the GLB's own animations (the retarget source of a hero).
export async function loadActor(kind,{motion=true}={}){
  const bytes=await readFile(new URL(kind+'.glb',assets));
  const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register(()=>({name:'AuditTextures',loadTexture:()=>Promise.resolve(new THREE.Texture())}))
    .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  model.clips=new Map(model.animations.map(clip=>[clip.name,clip]));
  const pack=motion&&manifest[kind]?.motion?.pack;
  if(pack){
    const packed=await readFile(new URL(pack,assets));
    applyMotionPack(model,readMotionPack(packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.byteLength)));
  }
  return model;
}

export const animatedKinds=()=>Object.keys(manifest).filter(kind=>Object.keys(manifest[kind].clips??{}).length>1);

export async function auditClips(kind,options={}){
  const model=await loadActor(kind,options);
  const rig=model.scene,bones=[];
  rig.traverse(node=>{if(node.isBone)bones.push(node);});
  rig.updateWorldMatrix(true,true);
  // Thresholds are set for a 1.7 m body.
  let top=0;for(const bone of bones)top=Math.max(top,bone.getWorldPosition(new THREE.Vector3()).y);
  const scale=top>.2?top/1.7:1;
  const depthOf=new Map(bones.map(bone=>{let d=0;for(let p=bone.parent;p;p=p.parent)d++;return [bone.name,d];}));
  const mixer=new THREE.AnimationMixer(rig),rows=[];
  for(const clip of model.animations){
    if(!clip.tracks.length)continue;
    const action=mixer.clipAction(clip);action.play();
    const frames=Math.max(2,Math.round(clip.duration*displayRate));
    const sample=time=>{
      mixer.setTime(time);rig.updateWorldMatrix(true,true);
      return bones.map(bone=>bone.getWorldPosition(new THREE.Vector3()));
    };
    const raw=[];
    for(let i=0;i<=frames;i++)raw.push(sample(Math.min(i/frames,.99999)*clip.duration));
    const series=new Map(bones.map((bone,n)=>[bone.name,raw.map(frame=>frame[n])]));
    // A looping clip is also checked across its wrap.
    const looping=loopClips.has(clip.name);
    if(looping)for(const [name,points] of series){
      const body=points.slice(0,-1);
      series.set(name,[...body.slice(-3),...body,...body.slice(0,3)]);
    }
    const offset=looping?3:0;
    // A pop is reported once, at the bone nearest the root that shows it in
    // that frame: a flipping elbow also moves every finger below it.
    const byFrame=new Map();
    for(const [bone,points] of series){
      const scaled=points.map(p=>({x:p.x/scale,y:p.y/scale,z:p.z/scale}));
      for(const pop of popsIn(scaled,{region:regionOf(bone)}).pops){
        const frame=((pop.frame-offset)%frames+frames)%frames,depth=depthOf.get(bone);
        const known=byFrame.get(frame);
        if(!known||depth<known.depth)byFrame.set(frame,{kind,clip:clip.name,bone,frame,phase:frame/frames,depth,looping,...pop});
      }
    }
    const pops=[...byFrame.values()].sort((a,b)=>a.frame-b.frame);
    // Neighbouring frames of one event count once.
    const events=[];
    for(const pop of pops){
      const last=events.at(-1);
      if(last&&pop.frame-last.frame<=3){if(pop.ms2>last.ms2)events[events.length-1]=pop;}
      else events.push(pop);
    }
    rows.push({kind,clip:clip.name,looping,frames,events});
    action.stop();mixer.uncacheAction(clip);
  }
  return rows;
}

if(import.meta.url===`file://${process.argv[1]}`){
  for(const kind of process.argv.slice(2).length?process.argv.slice(2):animatedKinds()){
    const rows=await auditClips(kind);
    const flagged=rows.filter(row=>row.events.length);
    console.log(`${kind}: ${flagged.length}/${rows.length} clips with pops`);
    for(const row of flagged)for(const pop of row.events)
      console.log(`  ${row.clip.padEnd(14)} ${pop.shape.padEnd(8)} ${pop.bone.padEnd(16)} phase ${pop.phase.toFixed(3)} ${pop.ms2.toFixed(0).padStart(5)} m/s² (x${pop.score.toFixed(1)})${row.looping?' loop':''}`);
  }
}
