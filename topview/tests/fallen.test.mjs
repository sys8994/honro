import './no-pictures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE as T} from '../characters/world-api.mjs';
import {loadActor,manifest} from '../../tools/motion-audit/clips.mjs';
import {caped,fleshOf,heights,low} from '../../tools/character-pipeline/settle-death.mjs';
import {deathGroundOffset} from '../src/actor-geometry.mjs';

test('whoever falls lies on the ground with all they wear and carry',async()=>{
  let seen=0;
  for(const kind in manifest){
    if(!manifest[kind].clips?.Death)continue;
    const model=await loadActor(kind),{scene}=model;
    if(!scene.getObjectByName('shinL')&&!scene.getObjectByName('calf_l'))continue;
    seen++;
    const mixer=new T.AnimationMixer(scene),death=model.clips.get('Death');
    mixer.clipAction(death).play();
    const flesh=phase=>{
      mixer.setTime(death.duration*phase);
      scene.position.y=deathGroundOffset({tvCteActorModel:kind},phase,11);
      scene.updateMatrixWorld(true);
      return fleshOf(scene);
    };
    const parts=flesh(.999),of=pattern=>heights([...parts].filter(([name])=>pattern.test(name)).flatMap(([,list])=>list));
    const body=low(of(caped.test(kind)?/^hips/:/^(hips|core|chest|pelvis|spine)/),.1);
    assert.ok(body<.2,`${kind} hangs in the air: ${body}`);
    for(const [name,list] of parts)if(/^(shin|calf|boot|foot)/.test(name))assert.ok(heights(list)[0]<.3,`${kind} ${name} stays up`);
    // Nothing worn or carried stands in the ground, nor on the way down.
    for(const phase of [.5,.65,.8,.999]){
      const all=heights([...flesh(phase)].filter(([name])=>!(caped.test(kind)&&name==='core')).flatMap(([,list])=>list));
      assert.ok(all[0]>-.25,`${kind} ${phase}: ${all[0]}`);
      assert.ok(all.filter(y=>y<-.05).length<all.length*.025,`${kind} ${phase} sinks`);
    }
  }
  assert.ok(seen>35);
});

test('a sheathed blade stays in its scabbard through the fall',async()=>{
  for(const kind of ['npc_soldier','npc_gwakjin']){
    const {scene,clips}=await loadActor(kind),mixer=new T.AnimationMixer(scene),death=clips.get('Death');
    mixer.clipAction(death).play();
    const place=()=>{scene.updateMatrixWorld(true);const sheath=scene.getObjectByName('sheath');return new T.Matrix4().copy(sheath.matrixWorld).invert().multiply(scene.getObjectByName('tool').matrixWorld);};
    mixer.setTime(0);const held=place();
    for(let phase=0;phase<1;phase+=.05){
      mixer.setTime(death.duration*phase);
      const now=place();
      assert.ok(new T.Vector3().setFromMatrixPosition(now).distanceTo(new T.Vector3().setFromMatrixPosition(held))<.02,`${kind} ${phase}`);
    }
  }
});

test('the bow and the staff leave the hand and come to lie on the ground',async()=>{
  for(const [kind,ends] of [['seolo',['SeoloBowUp','SeoloBowDown']],['damheo',['StaffFoot','StaffFork']]]){
    const {scene,clips}=await loadActor(kind),mixer=new T.AnimationMixer(scene),death=clips.get('Death'),phase=.999;
    mixer.clipAction(death).play();mixer.setTime(death.duration*phase);
    scene.position.y=deathGroundOffset({partyKind:kind},phase);scene.updateMatrixWorld(true);
    for(const name of ends){const {y}=scene.getObjectByName(name).getWorldPosition(new T.Vector3());assert.ok(y>-.02&&y<.12,`${name} at ${y}`);}
    // On a slope it follows the ground.
    const {layDroppedGear}=await import('../src/dropped-gear.mjs'),slope={phase,origin:new T.Vector3(),support:(x,y)=>({z:.2*x-.15*y})};
    const level=ends.map(name=>scene.getObjectByName(name).getWorldPosition(new T.Vector3()).y);
    const wood=['Bow','Nock','StaffFoot','StaffFork','StaffGrip'].map(name=>scene.getObjectByName(name)).filter(Boolean),kept=wood.map(n=>[n.position.clone(),n.quaternion.clone()]);
    layDroppedGear(scene,kind,slope);
    for(const [i,name] of ends.entries()){const p=scene.getObjectByName(name).getWorldPosition(new T.Vector3());assert.ok(Math.abs(p.y-level[i]-.2*p.x+.15*p.z)<.03,`${name} off the slope`);}
    for(const [i,n] of wood.entries()){n.position.copy(kept[i][0]);n.quaternion.copy(kept[i][1]);}scene.updateMatrixWorld(true);
    const body=low(heights([...fleshOf(scene)].filter(([name])=>/^(pelvis|spine)/.test(name)).flatMap(([,list])=>list)),.02);
    assert.ok(body<.14,`${kind} hangs in the air: ${body}`);
  }
});

test('a skirt never falls so far behind the thigh that the knee comes through',async()=>{
  const {scene,clips}=await loadActor('sodan'),{hangCloth}=await import('../src/cloth-fall.mjs'),mixer=new T.AnimationMixer(scene),brace=clips.get('Brace');
  mixer.clipAction(brace).play();mixer.setTime(brace.duration*.7);scene.updateMatrixWorld(true);
  const skirt=scene.getObjectByName('SkirtLeft'),was=skirt.quaternion.clone();
  hangCloth({rig:scene,root:scene});
  assert.ok(skirt.quaternion.angleTo(was)>.1);
  const once=skirt.quaternion.clone();hangCloth({rig:scene,root:scene});
  assert.ok(skirt.quaternion.angleTo(once)<.01,'and is left there');
});

test('no knee or elbow of the fallen is broken backwards',async()=>{
  const {hinges}=await import('../../tools/character-pipeline/settle-death.mjs');
  let seen=0;
  for(const kind in manifest){
    // The bind pose of picks is not how it stands.
    if(!manifest[kind].clips?.Death||kind==='picks')continue;
    const model=await loadActor(kind),{scene}=model;
    if(!scene.getObjectByName('shinL')||!scene.getObjectByName('armL'))continue;
    seen++;
    const mixer=new T.AnimationMixer(scene),death=model.clips.get('Death'),joints=hinges(scene);
    mixer.clipAction(death).play();
    for(let phase=0;phase<1;phase+=.04){
      mixer.setTime(death.duration*phase);
      for(const [name,held] of joints){const {quaternion:q}=scene.getObjectByName(name);assert.ok(held(q).angleTo(q)<.06,`${kind} ${name} ${phase}`);}
    }
  }
  assert.ok(seen>30);
});
