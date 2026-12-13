import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {THREE,GLTFLoader,MeshoptDecoder} from '../characters/world-api.mjs';
import {MotionPose} from '../src/motion-pose.mjs';
import {repairActorClips} from '../src/clip-repairs.mjs';

const assets=new URL('../assets/characters3d/',import.meta.url);
const manifest=JSON.parse(await readFile(new URL('manifest.json',assets),'utf8'));
async function load(kind){
  const bytes=await readFile(new URL(kind+'.glb',assets));
  const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register(()=>({name:'T',loadTexture:()=>Promise.resolve(new THREE.Texture())}))
    .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  model.clips=new Map(model.animations.map(clip=>[clip.name,clip]));
  return model;
}
const at=(rig,name)=>rig.getObjectByName(name).getWorldPosition(new THREE.Vector3());

test('a clip change keeps the body moving on its first frame',async()=>{
  const model=await load('seolo'),rig=model.scene,pose=new MotionPose(rig,true);
  const walk=model.clips.get('Walk'),run=model.clips.get('Run'),frame=1/60,steps=[];
  let clock=0,phase=0,before;
  const sample=(clip,loop)=>{
    pose.composeBase(clip,phase,clock,{transition:.18,loop});
    rig.updateWorldMatrix(true,true);
    const knee=at(rig,'calf_l');
    if(before)steps.push(knee.distanceTo(before));
    before=knee;clock+=frame;
  };
  for(let i=0;i<20;i++){phase=(phase+frame/walk.duration)%1;sample(walk,true);}
  const cruising=steps.slice(-6);
  steps.length=0;
  for(let i=0;i<8;i++){phase=(phase+frame/run.duration)%1;sample(run,true);}
  const slowest=Math.min(...cruising);
  assert.ok(steps[0]>slowest*.3,`the knee stalled entering Run: ${steps.map(v=>(v*100).toFixed(2)).join(', ')} cm`);
  assert.ok(Math.max(...steps)<.06,`the knee popped entering Run: ${steps.map(v=>(v*100).toFixed(2)).join(', ')} cm`);
});

for(const kind of ['damheo','hwigyeom','sodan'])test(`${kind} walks with the same hip height on both steps`,async()=>{
  const model=await load(kind),receipt=repairActorClips(kind,model,manifest[kind].geometry?.sockets?.casts);
  assert.ok(receipt.pelvis.Walk>0);
  assert.equal(repairActorClips(kind,model,manifest[kind].geometry?.sockets?.casts),receipt,'a model is repaired once');
  const height=model.clips.get('Walk').tracks.find(row=>row.name==='pelvis.position');
  const count=height.times.length-1;
  for(let i=0;i<count;i++){
    const gap=Math.abs(height.values[i*3+2]-height.values[((i+count/2)%count)*3+2]);
    // Hwigyeom's leading leg is fully extended on one key and bounds the rise.
    assert.ok(gap<.02,`key ${i} differs from its mirrored step by ${(gap*100).toFixed(1)} cm`);
  }
  // The supporting ankle stays where it was authored.
  const source=await load(kind),clip=model.clips.get('Walk');
  const fixed=new THREE.AnimationMixer(model.scene),raw=new THREE.AnimationMixer(source.scene);
  fixed.clipAction(clip).play();raw.clipAction(source.clips.get('Walk')).play();
  for(let i=0;i<=count;i++){
    fixed.setTime(height.times[i]*.9999);raw.setTime(height.times[i]*.9999);
    model.scene.updateWorldMatrix(true,true);source.scene.updateWorldMatrix(true,true);
    const support=at(source.scene,'foot_l').y<at(source.scene,'foot_r').y?'foot_l':'foot_r';
    const drift=at(model.scene,support).distanceTo(at(source.scene,support));
    assert.ok(drift<.004,`key ${i} moved the supporting ankle ${(drift*100).toFixed(2)} cm`);
  }
});

test('Damheo raises the gourd straight to the cocked pose and releases from the authored socket',async()=>{
  const model=await load('damheo'),source=await load('damheo'),rig=model.scene;
  rig.updateWorldMatrix(true,true);
  const chestRest=rig.getObjectByName('spine_03').getWorldQuaternion(new THREE.Quaternion()).invert();
  const forward=at(rig,'ball_l').sub(at(rig,'foot_l')).setY(0).normalize();
  const casts=manifest.damheo.geometry.sockets.casts;
  repairActorClips('damheo',model,casts);
  const clip=model.clips.get('GourdThrow'),mixer=new THREE.AnimationMixer(rig),raw=new THREE.AnimationMixer(source.scene);
  mixer.clipAction(clip).play();raw.clipAction(source.clips.get('GourdThrow')).play();
  let worst=0,authored=0,near=Infinity,far=0,fold=0;
  const behind=scene=>{
    const chest=scene.getObjectByName('spine_03').getWorldQuaternion(new THREE.Quaternion()).multiply(chestRest);
    const arm=at(scene,'lowerarm_r').sub(at(scene,'upperarm_r')).normalize();
    return THREE.MathUtils.radToDeg(Math.asin(-arm.dot(forward.clone().applyQuaternion(chest))));
  };
  for(let i=0;i<=72;i++){
    const time=clip.duration*Math.min(.9999,i/72);
    mixer.setTime(time);raw.setTime(time);rig.updateWorldMatrix(true,true);source.scene.updateWorldMatrix(true,true);
    worst=Math.max(worst,behind(rig));authored=Math.max(authored,behind(source.scene));
    if(i/72>.15&&i/72<.48){
      const held=at(rig,'hand_r').distanceTo(at(rig,'Gourd'));
      near=Math.min(near,held);far=Math.max(far,held);
      const upper=at(rig,'lowerarm_r').sub(at(rig,'upperarm_r')),lower=at(rig,'hand_r').sub(at(rig,'lowerarm_r'));
      fold=Math.max(fold,THREE.MathUtils.radToDeg(upper.angleTo(lower)));
    }
  }
  assert.ok(authored>65,'the shipped clip no longer needs this repair; remove its entry');
  assert.ok(worst<45,`the upper arm reaches ${worst.toFixed(0)}° behind the chest`);
  assert.ok(fold<110,`the wind-up folds the elbow ${fold.toFixed(0)}° on the way up`);
  assert.ok(far-near<.03,`the gourd moved ${((far-near)*100).toFixed(1)} cm in the hand`);
  const cast=manifest.damheo.geometry.sockets.casts.GourdThrow;
  mixer.setTime(clip.duration*cast.phase);rig.updateWorldMatrix(true,true);
  const mouth=at(rig,cast.socket),origin=new THREE.Vector3().fromArray(cast.origin);
  assert.ok(mouth.distanceTo(origin)<.002,`release socket moved ${(mouth.distanceTo(origin)*100).toFixed(2)} cm`);
  // The charge ends in the arm pose the throw starts from.
  const arm=['clavicle_r','upperarm_r','lowerarm_r','hand_r'],thrown=arm.map(name=>rig.getObjectByName(name).quaternion.clone());
  const draw=new THREE.AnimationMixer(source.scene),charged=model.clips.get('GourdDraw');
  repairActorClips('damheo',source,casts);
  draw.clipAction(source.clips.get('GourdDraw')).play();
  let lifted=0;
  for(let i=0;i<=24;i++){
    draw.setTime(charged.duration*Math.min(.9999,i/24));source.scene.updateWorldMatrix(true,true);
    lifted=Math.max(lifted,at(source.scene,'lowerarm_r').y-Math.max(at(source.scene,'hand_r').y,at(source.scene,'upperarm_r').y));
  }
  for(const [n,name] of arm.entries()){
    const gap=THREE.MathUtils.radToDeg(source.scene.getObjectByName(name).quaternion.angleTo(thrown[n]));
    assert.ok(gap<3,`${name} turns ${gap.toFixed(1)}° between the held charge and the throw`);
  }
  assert.ok(lifted<.02,`the elbow rises ${(lifted*100).toFixed(1)} cm above both hand and shoulder during the charge`);
});

test('free hands retain a relaxed finger cascade while idling, turning and moving',async()=>{
  for(const id of ['seolo','damheo','hwigyeom','sodan']){
    const {scene,clips}=await load(id);
    const mixer=new THREE.AnimationMixer(scene);
    for(const name of ['Idle','Walk','Run','Start','Stop','TurnLeft','TurnRight','RestIdle','Talk','Sit']){
      const clip=clips.get(name);
      if(!clip)continue;
      const action=mixer.clipAction(clip).play();
      mixer.setTime(clip.duration*.43);
      for(const side of id==='hwigyeom'?['r','l']:['r']){
        const joint=(digit,k)=>at(scene,digit+'_0'+k+'_'+side);
        const span=joint('index',1).sub(joint('pinky',1));
        const forward=joint('middle',1).sub(at(scene,'hand_'+side));
        const palm=forward.cross(span).normalize().multiplyScalar(side==='r'?-1:1);
        const bends=['index','middle','ring','pinky'].map(d=>{
          const a=joint(d,2).sub(joint(d,1)),b=joint(d,3).sub(joint(d,2));
          assert.ok(b.dot(palm)>0,id+' '+name+' '+d+' bends toward the palm');
          return a.angleTo(b)*180/Math.PI;
        });
        assert.ok(bends.every(x=>x>25&&x<68)&&Math.max(...bends.slice(0,2))<bends[2]&&bends[2]<bends[3],id+" "+name+" "+bends);
        assert.ok(joint('index',3).distanceTo(joint('pinky',3))<span.length()*1.14,id+' '+name+' splay');
      }
      action.stop();
    }
  }
});
