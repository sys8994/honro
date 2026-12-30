import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {THREE} from '../characters/world-api.mjs';
import {parseModel} from '../../tools/character-pipeline/face-lite-glb.mjs';
import {caped,carried,fleshOf,heights,low} from '../../tools/character-pipeline/settle-death.mjs';
import {applyMotionPack,readMotionPack} from '../src/motion-pack.mjs';
import {buildActorGeometry} from './build-actor-geometry.mjs';

const root=new URL('../../',import.meta.url);
const file=new URL('topview/assets/characters3d/manifest.json',root);
const manifest=JSON.parse(await readFile(file,'utf8'));
const round=value=>Math.round(value*1e6)/1e6;
const position=new THREE.Vector3();
const [option,...models]=process.argv.slice(2);
const creatures=option==='--creatures',settled=option==='--settled',onlyModel=!creatures&&!settled&&models[0];
if(creatures&&(!models.length||models.some(id=>!manifest[id]?.creatureFamily)))throw Error('Missing creature metadata');
if(settled&&(!models.length||models.some(id=>!manifest[id])))throw Error('Unknown model');
if(option&&!creatures&&!settled&&option!=='--npc'&&(option!=='--model'||!onlyModel||!manifest[onlyModel])){
  throw Error('Usage: node topview/tools/sample-actor-geometry.mjs [--model <manifest ID> | --npc | --creatures <IDs...> | --settled <IDs...>]');
}

// Offline metadata sampling uses the same shipped rig and mixer as the game.
// It authors a small corpse proxy, independently of mass and hit affordance.
for(const [model,entry] of Object.entries(manifest)){
  if((creatures||settled)&&!models.includes(model))continue;
  if(option==='--npc'&&!entry.npc)continue;
  if(onlyModel&&model!==onlyModel)continue;
  if(!entry.geometry)throw Error(`Missing authored geometry for ${model}`);
  if(entry.geometry.profile==='fixed')continue;
  const asset=entry.geometry.asset??`topview/assets/characters3d/${model}.glb`;
  const bytes=await readFile(new URL(asset,root));
  const jsonLength=bytes.readUInt32LE(12);
  const document=JSON.parse(bytes.subarray(20,20+jsonLength).toString('utf8'));
  if(!document.animations?.some(animation=>animation.name==='Death'))continue;
  const gltf=await parseModel(bytes);
  // A hero falls as the motion pack has it.
  const pack=entry.motion?.pack&&await readFile(new URL('topview/assets/characters3d/'+entry.motion.pack,root));
  if(pack){gltf.clips=new Map(gltf.animations.map(clip=>[clip.name,clip]));applyMotionPack(gltf,readMotionPack(pack.buffer.slice(pack.byteOffset,pack.byteOffset+pack.byteLength)));}
  const clip=gltf.clips?.get('Death')??gltf.animations.find(animation=>animation.name==='Death');
  if(!clip)continue;
  const mixer=new THREE.AnimationMixer(gltf.scene);
  const action=mixer.clipAction(clip).play();
  // Someone on two legs lies on their body, not on a scabbard or a hem.
  const limbs=gltf.scene.getObjectByName('shinL')||gltf.scene.getObjectByName('calf_l')?[...fleshOf(gltf.scene)].filter(([name])=>!carried.test(name)&&!(caped.test(model)&&name==='core')).map(([,list])=>list):null;
  const lowest=()=>limbs?Math.min(...limbs.map(list=>low(heights(list),.1))):new THREE.Box3().setFromObject(gltf.scene,true).min.y;
  const groundOffsets=[];
  const samples=entry.creatureFamily?Math.round(clip.duration*30):10;
  for(let index=0;index<=samples;index++){
    action.time=clip.duration*Math.min(.999,index/samples);
    mixer.update(0);
    gltf.scene.updateWorldMatrix(true,true);
    groundOffsets.push(round(-lowest()));
  }
  action.time=clip.duration*.999;
  mixer.update(0);
  gltf.scene.updateWorldMatrix(true,true);
  const bounds=new THREE.Box3().setFromObject(gltf.scene,true);
  const groundOffset=-lowest();
  const bones=new Map();
  gltf.scene.traverse(node=>{
    if(node.isBone){
      node.getWorldPosition(position);
      bones.set(node.name,{x:position.x,y:position.z,z:position.y+groundOffset});
    }
  });
  const center=bones.get('pelvis')??bones.get('core');
  const head=bones.get('head');
  if(!center)throw Error(`Missing corpse core in ${model}`);
  const alongX=bounds.max.x-bounds.min.x>=bounds.max.z-bounds.min.z;
  const axis=head?{x:head.x-center.x,y:head.y-center.y}:alongX?{x:1,y:0}:{x:0,y:1};
  const length=Math.hypot(axis.x,axis.y);
  // The Act 1 wardrobe inherits existing gameplay proxies. Only the rendered
  // floor offsets and provenance follow its new skin.
  const preserve=settled||entry.npc||entry.lightHumanoid||entry.creatureFamily;
  if(!preserve)entry.geometry.downAxis=[round(axis.x/length),round(axis.y/length),0];
  const radius=Math.min(.26,Math.max(.13,entry.geometry.envelope[2]*.68));
  const path=[];
  const left=bones.get('foot_l'),right=bones.get('foot_r');
  if(left&&right)path.push({x:(left.x+right.x)/2,y:(left.y+right.y)/2,z:(left.z+right.z)/2});
  path.push(center);
  if(head)path.push(head);
  else if(alongX){
    path.unshift({...center,x:Math.min(center.x,bounds.min.x+radius)});
    path.push({...center,x:Math.max(center.x,bounds.max.x-radius)});
  }else{
    path.unshift({...center,y:Math.min(center.y,bounds.min.z+radius)});
    path.push({...center,y:Math.max(center.y,bounds.max.z-radius)});
  }
  const parts=[];
  for(let index=0;index<path.length;index++){
    const from=path[index-1]??path[index],to=path[index];
    const segments=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z)/(radius*1.6)));
    for(let step=1;step<=segments;step++){
      const t=step/segments;
      parts.push([round(from.x+(to.x-from.x)*t),round(from.y+(to.y-from.y)*t),
        round(Math.max(radius,from.z+(to.z-from.z)*t)),round(radius)]);
    }
  }
  entry.geometry.downed={groundOffset:round(groundOffset),groundOffsets,
    parts:preserve?entry.geometry.downed.parts:parts,
    source:{asset,sha256:createHash('sha256').update(bytes).digest('hex'),clip:'Death',phase:.999}};
}
await writeFile(file,JSON.stringify(manifest,null,2)+'\n');
await buildActorGeometry();
console.log('Sampled shipped Death rigs and regenerated actor geometry');
