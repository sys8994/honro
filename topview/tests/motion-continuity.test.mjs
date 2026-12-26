import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {THREE} from '../characters/world-api.mjs';
import {restGesture} from '../src/rest-idle.mjs';
import {setCutscenePose,restoreCutscenePose,tavernSeatPose,tavernStandPose} from '../src/cutscene-poses.mjs';
import {MotionPose} from '../src/motion-pose.mjs';
import {loadActor} from '../../tools/motion-audit/clips.mjs';
import {cocks} from '../../tools/character-pipeline/motion-p0/produce.mjs';

// Heroes are loaded as the game loads them: the GLB with its motion pack
// (motion-pack.mjs). `source` is the GLB's own animation, the retarget
// source the pack was baked from (tools/character-pipeline/motion-p0).
const manifest=JSON.parse(await readFile(new URL('../assets/characters3d/manifest.json',import.meta.url),'utf8'));
const load=kind=>loadActor(kind),source=kind=>loadActor(kind,{motion:false});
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
  const model=await load(kind);
  const height=model.clips.get('Walk').tracks.find(row=>row.name==='pelvis.position');
  const count=height.times.length-1;
  for(let i=0;i<count;i++){
    const gap=Math.abs(height.values[i*3+2]-height.values[((i+count/2)%count)*3+2]);
    // Hwigyeom's leading leg is fully extended on one key and bounds the rise.
    assert.ok(gap<.02,`key ${i} differs from its mirrored step by ${(gap*100).toFixed(1)} cm`);
  }
  // The supporting ankle stays where it was authored.
  const shipped=await source(kind),clip=model.clips.get('Walk');
  const fixed=new THREE.AnimationMixer(model.scene),raw=new THREE.AnimationMixer(shipped.scene);
  fixed.clipAction(clip).play();raw.clipAction(shipped.clips.get('Walk')).play();
  for(let i=0;i<=count;i++){
    fixed.setTime(height.times[i]*.9999);raw.setTime(height.times[i]*.9999);
    model.scene.updateWorldMatrix(true,true);shipped.scene.updateWorldMatrix(true,true);
    const support=at(shipped.scene,'foot_l').y<at(shipped.scene,'foot_r').y?'foot_l':'foot_r';
    const drift=at(model.scene,support).distanceTo(at(shipped.scene,support));
    assert.ok(drift<.004,`key ${i} moved the supporting ankle ${(drift*100).toFixed(2)} cm`);
  }
});

test('Damheo raises the gourd straight to the cocked pose and releases from the authored socket',async()=>{
  const model=await load('damheo'),shipped=await source('damheo'),rig=model.scene;
  const rest=await source('damheo');
  rest.scene.updateWorldMatrix(true,true);
  const chestRest=rest.scene.getObjectByName('spine_03').getWorldQuaternion(new THREE.Quaternion()).invert();
  const forward=at(rest.scene,'ball_l').sub(at(rest.scene,'foot_l')).setY(0).normalize();
  const clip=model.clips.get('GourdThrow'),mixer=new THREE.AnimationMixer(rig),raw=new THREE.AnimationMixer(shipped.scene);
  mixer.clipAction(clip).play();raw.clipAction(shipped.clips.get('GourdThrow')).play();
  let worst=0,authored=0,near=Infinity,far=0,fold=0;
  const behind=scene=>{
    const chest=scene.getObjectByName('spine_03').getWorldQuaternion(new THREE.Quaternion()).multiply(chestRest);
    const arm=at(scene,'lowerarm_r').sub(at(scene,'upperarm_r')).normalize();
    return THREE.MathUtils.radToDeg(Math.asin(-arm.dot(forward.clone().applyQuaternion(chest))));
  };
  for(let i=0;i<=72;i++){
    const time=clip.duration*Math.min(.9999,i/72);
    mixer.setTime(time);raw.setTime(time);rig.updateWorldMatrix(true,true);shipped.scene.updateWorldMatrix(true,true);
    worst=Math.max(worst,behind(rig));authored=Math.max(authored,behind(shipped.scene));
    if(i/72>.15&&i/72<.48){
      const held=at(rig,'hand_r').distanceTo(at(rig,'Gourd'));
      near=Math.min(near,held);far=Math.max(far,held);
      const upper=at(rig,'lowerarm_r').sub(at(rig,'upperarm_r')),lower=at(rig,'hand_r').sub(at(rig,'lowerarm_r'));
      fold=Math.max(fold,THREE.MathUtils.radToDeg(upper.angleTo(lower)));
    }
  }
  assert.ok(authored>65,'the GLB source no longer has this fault; its score can go');
  assert.ok(worst<45,`the upper arm reaches ${worst.toFixed(0)}° behind the chest`);
  assert.ok(fold<110,`the wind-up folds the elbow ${fold.toFixed(0)}° on the way up`);
  assert.ok(far-near<.03,`the gourd moved ${((far-near)*100).toFixed(1)} cm in the hand`);
  const cast=manifest.damheo.geometry.sockets.casts.GourdThrow;
  mixer.setTime(clip.duration*cast.phase);rig.updateWorldMatrix(true,true);
  const mouth=at(rig,cast.socket),origin=new THREE.Vector3().fromArray(cast.origin);
  assert.ok(mouth.distanceTo(origin)<.002,`release socket moved ${(mouth.distanceTo(origin)*100).toFixed(2)} cm`);
  // The charge ends cocked, a little before the launch in the throw itself
  // (produce.mjs `cocks`), and the cut to the launch stays a short one.
  const launched=at(rig,'hand_r');
  mixer.setTime(clip.duration*cocks.damheo.GourdThrow);rig.updateWorldMatrix(true,true);
  const arm=['clavicle_r','upperarm_r','lowerarm_r','hand_r'],thrown=arm.map(name=>rig.getObjectByName(name).quaternion.clone());
  const held=await load('damheo'),draw=new THREE.AnimationMixer(held.scene),charged=held.clips.get('GourdDraw');
  draw.clipAction(charged).play();
  let lifted=0;
  for(let i=0;i<=24;i++){
    draw.setTime(charged.duration*Math.min(.9999,i/24));held.scene.updateWorldMatrix(true,true);
    lifted=Math.max(lifted,at(held.scene,'lowerarm_r').y-Math.max(at(held.scene,'hand_r').y,at(held.scene,'upperarm_r').y));
  }
  for(const [n,name] of arm.entries()){
    const gap=THREE.MathUtils.radToDeg(held.scene.getObjectByName(name).quaternion.angleTo(thrown[n]));
    assert.ok(gap<3,`${name} turns ${gap.toFixed(1)}° between the held charge and the throw`);
  }
  const cut=at(held.scene,'hand_r').distanceTo(launched);
  assert.ok(cut<.08,`the hand jumps ${(cut*100).toFixed(1)} cm at the launch`);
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
      // Hwigyeom's left hand holds the scabbard standing and moving; seated it is free.
      for(const side of id==='hwigyeom'&&/^(RestIdle|Talk|Sit)$/.test(name)?['r','l']:['r']){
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

test('the four shipping packs and source models match the game and HCE catalog',async()=>{
  const {createHash}=await import('node:crypto');
  const {readMotionPack,checkMotionSource}=await import('../src/motion-pack.mjs');
  const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
  const file=name=>readFile(new URL('../assets/characters3d/'+name,import.meta.url));
  for(const kind of ['seolo','damheo','hwigyeom','sodan']){
    const asset=manifest[kind],bytes=await file(asset.motion.pack);
    assert.equal(hash(await file(kind+'.glb')),asset.glbSha256);
    assert.equal(hash(bytes),asset.motion.sha256);
    const pack=readMotionPack(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
    assert.equal(checkMotionSource(pack,kind,asset),pack);
    for(const bad of [{kind:'other'},{source:{glbSha256:'stale'}},
      {clips:pack.clips.slice(1)},{clips:pack.clips.map((c,i)=>i?c:{...c,duration:c.duration+1})}]){
      assert.throws(()=>checkMotionSource({...pack,...bad},kind,asset),/Incompatible motion pack/);
    }
  }
});

test('the free arm counter-swings with the same-side foot in both gaits',async()=>{
  for(const kind of ['seolo','damheo','hwigyeom','sodan']){
    const model=await load(kind),rig=model.scene,pose=new MotionPose(rig,true);
    for(const name of ['Walk','Run']){
      const clip=model.clips.get(name),swing=[],stride=[];
      for(let i=0;i<32;i++){
        pose.seek(clip,clip.duration*i/32);
        rig.updateMatrixWorld(true);
        swing.push(at(rig,'hand_r').z-at(rig,'upperarm_r').z);
        stride.push(at(rig,'foot_r').z-at(rig,'pelvis').z);
      }
      const center=a=>a.map(x=>x-a.reduce((sum,v)=>sum+v,0)/a.length);
      const arm=center(swing),leg=center(stride);
      assert.ok(arm.reduce((sum,v,i)=>sum+v*leg[i],0)<0,kind+' '+name);
    }
  }
});


test('Seolo keeps a continuous cervical bend in the pack and under seated gestures',async()=>{
  const model=await load('seolo'),rig=model.scene,mixer=new THREE.AnimationMixer(rig);
  const entry={kind:'seolo',rig,root:rig,model};
  const bones=['spine_03','neck_01','head'].map(name=>rig.getObjectByName(name));
  const world=b=>b.getWorldQuaternion(new THREE.Quaternion());
  const inverses=bones.map(b=>world(b).invert());
  const check=label=>{
    const [chest,neck,head]=bones.map((b,i)=>world(b).multiply(inverses[i]).normalize());
    const lower=chest.angleTo(neck),upper=neck.angleTo(head);
    // A level gaze can hide two large opposite rotations. Bound the
    // excess arc, as well as the isolated skull swing in a full draw.
    assert.ok(lower+upper-chest.angleTo(head)<THREE.MathUtils.degToRad(10),label+' counter-bend');
    assert.ok(upper<THREE.MathUtils.degToRad(35),label+' skull');
  };
  for(const clip of model.animations){
    const action=mixer.clipAction(clip).play();
    for(let frame=0;frame<=Math.ceil(clip.duration*60);frame++){
      mixer.setTime(Math.min(frame/60,clip.duration*.999999));
      check(clip.name);
    }
    action.stop();
  }
  mixer.clipAction(model.clips.get('Idle')).play();
  const actor={entry,site:{phase:0},seated:true};
  for(const time of [0,3.5,5.3,8.9]){
    mixer.setTime(time);
    const layers={gestures:[]};
    restGesture(actor,{time,start:0,weight:1,stage:8,mood:'reflective'},{clip:'Idle'},layers,null,0,0,false);
    const g=layers.gestures[0];
    setCutscenePose(entry,g.name,g.weight,g.rest,g.seated,g.additive);
    check('log seat '+time);
    restoreCutscenePose(entry);
  }
});

test('Seolo collar and donor cut rings share positions and skin transforms',async()=>{
  const {scene}=await load('seolo');
  const parts=[];
  scene.traverse(node=>{if(node.isSkinnedMesh)parts.push(node);});
  const band=parts.find(m=>m.geometry.attributes.position.count===253);
  assert.ok(band);
  const key=(mesh,i)=>{
    const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
    const p=new THREE.Vector3().fromBufferAttribute(position,i);
    const skin=[0,1,2,3].map(j=>[mesh.skeleton.bones[skinIndex.getComponent(i,j)].name,skinWeight.getComponent(i,j)])
      .filter(([,weight])=>weight>0).sort();
    return JSON.stringify([p.toArray(),skin]);
  };
  const edges=new Set();
  for(const mesh of parts){
    if(mesh===band||mesh.parent!==band.parent)continue;
    for(let i=0;i<mesh.geometry.attributes.position.count;i++)edges.add(key(mesh,i));
  }
  for(let i=0;i<band.geometry.attributes.position.count;i++){
    assert.ok(edges.has(key(band,i)),'unpaired neck boundary '+i);
  }
});

test('standing paper and palm casts keep the gaze forward and the bell arm down',async()=>{
  const model=await load('sodan'),rig=model.scene,pose=new MotionPose(rig,true);
  const head=rig.getObjectByName('head'),rest=head.getWorldQuaternion(new THREE.Quaternion());
  for(const name of ['Curse','Summon']){
    const marker=manifest.sodan.geometry.sockets.casts[name];
    for(const [clip,phases] of [[model.clips.get(name+'Draw'),[.4,.6,.8,.88,.9999]],
      [model.clips.get(name),[marker.phase,.7,.85]]]){
      for(const phase of phases){
        pose.seek(clip,clip.duration*phase);
        rig.updateMatrixWorld(true);
        const where=clip.name+' '+phase;
        assert.ok(at(rig,'pelvis').y>.76,where+' crouch');
        assert.ok(head.getWorldQuaternion(new THREE.Quaternion()).angleTo(rest)<.2,where+' gaze');
        assert.ok(at(rig,'lowerarm_l').y<at(rig,'upperarm_l').y-.15,where+' bell elbow');
        if(phase===marker.phase)assert.ok(Math.abs(at(rig,marker.socket).y-1.3)<.05,where+' release height');
      }
    }
  }
});

test('Seolo transfers weight over the boots before extending the knees at the tavern',async()=>{
  const model=await load('seolo'),rig=model.scene,root=new THREE.Group();
  root.add(rig);
  const entry={kind:'seolo',model,root,rig},mixer=new THREE.AnimationMixer(rig);
  mixer.clipAction(model.clips.get('Idle')).play();
  const bed={x:0,y:0,z:0,rotation:0,visual:{act1Model:{scale:1,solid:[1.58,.83,.39]}}};
  const seat=tavernSeatPose(bed,{x:0,z:.3},0,()=>({z:0}));
  root.position.copy(seat.feet[0]).lerp(seat.feet[1],.5);
  root.position.y=0;
  for(const phase of [0,.25,.5,.75]){
    mixer.setTime(phase*model.clips.get('Idle').duration);
    let start,previous,lastElbow;
    for(let frame=0;frame<=144;frame++){
      root.updateMatrixWorld(true);
      tavernStandPose(entry,seat,frame/60);
      const hip=at(rig,'pelvis'),head=at(rig,'head');
      start??=head;
      if(frame===51){
        assert.ok(head.z-start.z>.15,'upper body leads');
        assert.ok(hip.distanceTo(seat.hip)<.003,'hips still supported');
      }
      if(previous)assert.ok(hip.y>=previous.y-.001,'no squat during extension');
      for(const [i,side] of ['l','r'].entries()){
        const foot=at(rig,'foot_'+side);
        assert.ok(foot.distanceTo(seat.feet[i])<.002,'sole stays planted');
        assert.ok(at(rig,'calf_'+side).z-foot.z<.23,'no forward knee thrust');
      }
      const elbow=at(rig,'lowerarm_r');
      if(lastElbow)assert.ok(elbow.distanceTo(lastElbow)<.045,'arm releases the knee continuously');
      lastElbow=elbow;
      previous=hip;
      restoreCutscenePose(entry);
    }
    assert.ok(previous.y-seat.hip.y>.35);
  }
});
