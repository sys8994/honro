import test from 'node:test';
import assert from 'node:assert/strict';
import {ranges as bake} from '../../tools/character-pipeline/motion-p0/solve.mjs';
import {ranges,armLimb,armStrain,reachHand} from '../src/hand-reach.mjs';
import {loadActor} from '../../tools/motion-audit/clips.mjs';
import {THREE} from '../characters/world-api.mjs';

test('first-person reach uses the motion bake hard limits',()=>{
  assert.deepEqual(ranges.shoulder.hard,bake.shoulder.hard);
  assert.equal(ranges.shoulder.lift,bake.shoulder.lift[1]);
  assert.equal(ranges.forearmTurn,bake.forearmTurn.hard);
  assert.equal(ranges.wristFlex,bake.wristFlex.hard);
  assert.equal(ranges.wristSide,bake.wristSide.hard);
  assert.equal(ranges.elbowFold,bake.elbowFold);
});

test('a hand asked past the wrist stops inside its range at the asked wrist',async()=>{
  const rig=(await loadActor('hwigyeom')).scene,limb=armLimb(rig,'r');
  const [A,,C]=limb.bones,shoulder=A.getWorldPosition(new THREE.Vector3());
  const wrist=shoulder.clone().add(new THREE.Vector3(.18,-.12,.38));
  // A hand turned half round against the forearm it would sit on.
  const asked=C.getWorldQuaternion(new THREE.Quaternion()).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),Math.PI*.9));
  reachHand(limb,wrist,asked,{});
  rig.updateWorldMatrix(true,true);
  const [,B]=limb.bones,at=C.getWorldPosition(new THREE.Vector3());
  assert.ok(at.distanceTo(wrist)<.01,'wrist reaches its point');
  const s=armStrain(limb,limb.base.getWorldQuaternion(new THREE.Quaternion()),shoulder,B.getWorldPosition(new THREE.Vector3()),at,C.getWorldQuaternion(new THREE.Quaternion()));
  assert.ok(Math.abs(s.forearmTurn)<=ranges.forearmTurn&&Math.abs(s.wristFlex)<=ranges.wristFlex&&Math.abs(s.wristSide)<=ranges.wristSide,JSON.stringify(s));
});
