import assert from 'node:assert/strict';
import test from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {dressCloth,hangCloth,layCloth,sweepCloth} from '../src/cloth-fall.mjs';
import {MotionPose} from '../src/motion-pose.mjs';
import {loadActor} from '../../tools/motion-audit/clips.mjs';

const at=(rig,name)=>rig.getObjectByName(name).getWorldPosition(new THREE.Vector3());
const pose=(model,name,phase)=>{
  const mixer=new THREE.AnimationMixer(model.scene),clip=model.clips.get(name);
  mixer.clipAction(clip).play();mixer.setTime(clip.duration*phase);model.scene.updateWorldMatrix(true,true);
};
// Which way the cloth past the knee runs: along the thigh, turned by its joint.
const runs=(rig,s)=>{
  const hem=rig.getObjectByName('hem_'+s),frame=hem.parent.getWorldQuaternion(new THREE.Quaternion()),along=at(rig,'calf_'+s).sub(at(rig,'thigh_'+s)).normalize();
  return along.applyQuaternion(frame.clone().multiply(hem.quaternion).multiply(frame.invert()));
};
const down=new THREE.Vector3(0,-1,0);

for(const [kind,clip,phase] of [['hwigyeom','AirLoop',.5],['hwigyeom','Sit',.5],['damheo','Plant',.55]])test(`${kind} ${clip}: a raised knee does not carry the coat out like a board`,async()=>{
  const model=await loadActor(kind);dressCloth(model.scene);
  assert.ok(model.scene.userData.clothFall>300);
  pose(model,clip,phase);
  const s=at(model.scene,'calf_l').y>at(model.scene,'calf_r').y?'l':'r',stiff=runs(model.scene,s);
  hangCloth({rig:model.scene,root:model.scene});
  const hung=runs(model.scene,s),shin=at(model.scene,'foot_'+s).sub(at(model.scene,'calf_'+s)).normalize();
  assert.ok(stiff.angleTo(down)>.8&&hung.angleTo(down)<.6*stiff.angleTo(down),`${stiff.angleTo(down)} ${hung.angleTo(down)}`);
  // Falls before the shin, never through it.
  assert.ok(hung.dot(stiff.clone().addScaledVector(shin,-stiff.dot(shin)))>-1e-3);
});
test('the coat swings to where it hangs instead of snapping there',async()=>{
  const model=await loadActor('damheo');dressCloth(model.scene);
  const entry={rig:model.scene,root:model.scene},hem=model.scene.getObjectByName('hem_l');
  hangCloth(entry);pose(model,'Plant',.5);
  const from=hem.quaternion.clone();hangCloth(entry,1/60);const first=from.angleTo(hem.quaternion);
  for(let i=0;i<60;i++)hangCloth(entry,1/60);
  assert.ok(first>0&&first<.4*from.angleTo(hem.quaternion));
});
test('trousers and skirts that already have cloth joints are left alone',async()=>{
  for(const kind of ['seolo','sodan']){const model=await loadActor(kind);dressCloth(model.scene);assert.equal(model.scene.userData.clothFall,0);}
});

async function standing(kind,clip='Idle',phase=.4){
  const model=await loadActor(kind),rig=model.scene,root=new THREE.Group();
  layCloth(rig);dressCloth(rig);root.add(rig);
  const entry={rig,root},motion=new MotionPose(rig,true);
  motion.composeBase(model.clips.get(clip),phase,0,{reset:true});
  const sample=(wind,seconds=0,dt=Infinity)=>{
    motion.restore();root.updateMatrixWorld(true);hangCloth(entry);
    sweepCloth(entry,wind,seconds,dt);
  };
  sample(0);
  return {entry,sample,bone:name=>rig.getObjectByName(name)};
}

test('crosswind opens the lee edge in world space, even after an about-face',async()=>{
  for(const [kind,left,right] of [['sodan','SkirtLeft','SkirtRight'],['seolo','follow_hem_l','follow_hem_r'],['hwigyeom','hem_l','hem_r']]){
    const {entry,sample,bone}=await standing(kind);
    const joints=[bone(left),bone(right)];
    for(const [yaw,side] of [[0,0],[Math.PI,1]]){
      entry.root.rotation.y=yaw;
      sample(0);
      const other=joints[1-side].quaternion.clone();
      const tip=joints[side].getWorldPosition(new THREE.Vector3()).addScaledVector(down,.2);
      const local=joints[side].worldToLocal(tip.clone());
      sample(1);
      assert.ok(joints[side].localToWorld(local).x>tip.x+.01,kind);
      assert.ok(joints[1-side].quaternion.equals(other),kind);
    }
  }
});

test('hair takes a reversal before cloth, with no draw-count drift or new grip',async()=>{
  const {sample,bone,entry}=await standing('seolo','Draw',.75);
  const hair=bone('follow_hair'),base=hair.quaternion.clone(),hand=at(entry.root,'hand_l');
  sample(1);const first=hair.quaternion.clone();
  assert.ok(first.angleTo(base)>.1);
  sample(1,0,0);assert.ok(hair.quaternion.equals(first));
  sample(-1,.10,.10);
  assert.ok(entry.draft.light<0&&entry.draft.heavy>0);
  assert.deepEqual(at(entry.root,'hand_l'),hand);
  for(let i=1;i<=50;i++)sample(0,.1+i*.05,.05);
  assert.ok(hair.quaternion.equals(base));
  sample(1);sample(undefined,3,.05);
  assert.ok(hair.quaternion.equals(base));
});

test('a raised knee retains the existing fall and the next still pose has no wind baked in',async()=>{
  const {sample,entry,bone}=await standing('damheo','Plant',.55);
  const s=at(entry.rig,'calf_l').y>at(entry.rig,'calf_r').y?'l':'r';
  const hem=bone('hem_'+s),hung=hem.quaternion.clone();
  sample(s==='l'?1:-1);
  assert.ok(hem.quaternion.equals(hung));
  sample(0);assert.ok(hem.quaternion.equals(hung));
});

test('Sodan keeps the fitted skirt over her lifted left knee and while seated',async()=>{
  for(const clip of ['Run','RestIdle']){
    const {sample,entry,bone}=await standing('sodan',clip,.7);
    assert.ok(entry.rig.userData.clothLaid);
    const left=bone('SkirtLeft'),right=bone('SkirtRight'),a=left.quaternion.clone(),b=right.quaternion.clone();
    sample(1);
    assert.ok(left.quaternion.equals(a)&&right.quaternion.equals(b),clip);
  }
});
