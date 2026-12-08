/** Compare sampled and interrupted world actor poses across a sparse GLB export. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {GLTFLoader,MeshoptDecoder,THREE} from '../../topview/characters/world-api.mjs';
import {loadWorldActors} from '../../topview/src/world3d-actors.mjs';
import {poseSeoloAim} from '../../topview/src/seolo-archery.mjs';
import {seoloAimWeight,seoloLaunchPose} from '../../topview/src/seolo-launch.mjs';
import {applySeoloFootContact} from '../../topview/src/seolo-foot-contact.mjs';

const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('Usage: verify_animation_channels.mjs IN.glb OUT.glb');
const manifest=JSON.parse(await readFile(new URL('../../topview/assets/characters3d/manifest.json',import.meta.url),'utf8'));
const loader=()=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  // The browser's material and texture loading is verified separately.
  .register(()=>({name:'HeadlessPoseTextures',loadTexture:()=>Promise.resolve(new THREE.Texture())}));
const loadModel=async file=>{
  const bytes=await readFile(file),data=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
  const before=performance.now();
  const parseTimes=[];
  const models=[];
  for(let i=0;i<7;i++){
    const start=performance.now();
    models.push(await loader().parseAsync(data,''));
    parseTimes.push(performance.now()-start);
  }
  const model=models[0];
  model.clips=new Map(model.animations.map(clip=>[clip.name,clip]));
  const times=parseTimes.slice(2).sort((a,b)=>a-b);
  return {model,parseMs:{first:parseTimes[0],warmedMedian:times[2],total:performance.now()-before}};
};
const source=await loadModel(input),sparse=await loadModel(output);
assert.deepEqual(source.model.animations.map(c=>[c.name,c.duration]),sparse.model.animations.map(c=>[c.name,c.duration]));
let library;
const fetch=globalThis.fetch;
try{
  globalThis.fetch=async()=>new Response(JSON.stringify(manifest));
  library=await loadWorldActors(new URL('https://fixture.invalid/'),null,[]);
}finally{globalThis.fetch=fetch;}

function world(model){
  const actors=library.create(new THREE.Group(),{scale:40},{forward:(x,y)=>({x,y})});
  actors.models.set('seolo',model);
  const entry=actors.createEntry({id:'p-archer'},'seolo');
  const bones=[];
  entry.rig.traverse(node=>{if(node.isBone||node.name.startsWith('Seolo')&&!node.isMesh)bones.push(node);});
  return {actors,entry,bones};
}
const primary=world(source.model),secondary=world(sparse.model);
assert.deepEqual(primary.bones.map(b=>b.name),secondary.bones.map(b=>b.name));

const lowerGround=(x,y)=>({z:.06+.11*x-.03*y,landable:true,kind:'ground',normal:{x:-.11,y:.03,z:1}});
const fullPose=(world,subject,seconds,angle)=>{
  const {actors,entry}=world;
  actors.setPose(entry,subject,seconds);
  if(angle!==undefined){
    const bearing=new THREE.Vector3(.342,0,.940).normalize();
    const axis=bearing.clone().multiplyScalar(Math.cos(angle)).setY(Math.sin(angle));
    const firing=subject.clip==='Release';
    const draw=subject.clip==='Draw'?THREE.MathUtils.clamp((subject.phase-.61)/.39,0,1):1;
    const weight=firing?1-.45*THREE.MathUtils.smoothstep(subject.phase,.18,1):
      subject.clip==='Draw'?seoloAimWeight(subject.phase):1;
    const {side,up,forward,length}=seoloLaunchPose({pitch:THREE.MathUtils.radToDeg(angle),draw,
      form:angle>.69?'arc':'precision'});
    entry.root.rotation.y=Math.atan2(bearing.x,bearing.z);
    const nock=entry.root.localToWorld(new THREE.Vector3(side,up,forward));
    const tip=nock.clone().addScaledVector(axis,length);
    poseSeoloAim(entry,{axis,weight,pull:draw,showArrow:!firing,
      launch:{tip,nock,length},release:firing?subject.phase:null,lock:firing?subject.phase<.065:subject.phase>=.61||subject.clip==='Hold'});
  }else if(manifest.seolo.locomotion.contacts[subject.clip]){
    applySeoloFootContact(entry,subject,manifest.seolo.locomotion,seconds,lowerGround);
  }
  entry.root.updateMatrixWorld(true);
};
const maxima={localM:0,scale:0,rotationRad:0,worldM:0};
const pa=new THREE.Vector3(),pb=new THREE.Vector3();
let samples=0;
function sample(clip,phase,seconds,angle){
  const subject={clip,phase,active:true,footContact:true,heading:{x:0,y:1}};
  fullPose(primary,subject,seconds,angle);
  fullPose(secondary,subject,seconds,angle);
  samples++;
  for(const [i,a] of primary.bones.entries()){
    const b=secondary.bones[i];
    assert.ok([...a.position,...b.position,...a.quaternion,...b.quaternion].every(Number.isFinite),`${clip} at ${phase}: ${a.name}; ${a.position.toArray()} vs ${b.position.toArray()}; ${a.quaternion.toArray()} vs ${b.quaternion.toArray()}`);
    maxima.localM=Math.max(maxima.localM,a.position.distanceTo(b.position));
    maxima.scale=Math.max(maxima.scale,a.scale.distanceTo(b.scale));
    maxima.rotationRad=Math.max(maxima.rotationRad,a.quaternion.clone().normalize().angleTo(b.quaternion.clone().normalize()));
    maxima.worldM=Math.max(maxima.worldM,a.getWorldPosition(pa).distanceTo(b.getWorldPosition(pb)));
  }
}
let time=0;
for(const clip of source.model.animations){
  for(const phase of [0,.17,.38,.62,.91,.999]){
    sample(clip.name,phase,time);
    time+=.3;
  }
}
for(const pitch of [-20,25,80]){
  const angle=THREE.MathUtils.degToRad(pitch);
  const sequence=['Idle','Start','Walk','Stop06','TurnLeft','Draw','Hold','Release','Recover','Hurt','LandHard','Death','Idle'];
  for(const clip of sequence){
    for(const phase of [0,.16,.38,.79]){
      sample(clip,phase,time,['Draw','Hold','Release'].includes(clip)?angle:undefined);
      time+=1/24;
    }
  }
}
// A deliberately loose world-position guard accommodates the IK chain's
// amplification of the conservative sub-micrometre pruning tolerance.
assert.ok(maxima.worldM<.0001,JSON.stringify(maxima));
assert.ok(maxima.rotationRad<.001,JSON.stringify(maxima));
for(const {actors} of [primary,secondary])actors.dispose();

function mixerPerformance(model){
  const run=world(model),durations=[];
  const mixer=new THREE.AnimationMixer(run.entry.rig);
  for(const clip of model.animations){
    const action=mixer.clipAction(clip).reset().play();
    for(let i=0;i<90;i++){
      action.time=clip.duration*(i%24)/24;
      const before=performance.now();
      mixer.update(0);
      if(i>=10)durations.push(performance.now()-before);
    }
    action.stop();
  }
  run.actors.dispose();
  durations.sort((a,b)=>a-b);
  const tracks=model.animations.flatMap(clip=>clip.tracks);
  const arrays=new Set(tracks.flatMap(track=>[track.times,track.values]));
  return {tracks:tracks.length,arrayBytes:[...arrays].reduce((sum,array)=>sum+array.byteLength,0),
    mixerMedianMs:durations[Math.floor(durations.length*.5)],mixerP95Ms:durations[Math.floor(durations.length*.95)]};
}
console.log(JSON.stringify({samples,maxima,source:{parse:source.parseMs,...mixerPerformance(source.model)},
  sparse:{parse:sparse.parseMs,...mixerPerformance(sparse.model)}},null,2));
