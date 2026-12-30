import assert from 'node:assert/strict';
import test from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {dressCloth,hangCloth} from '../src/cloth-fall.mjs';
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
