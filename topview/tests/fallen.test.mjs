import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE as T} from '../characters/world-api.mjs';
import {loadActor,manifest} from '../../tools/motion-audit/clips.mjs';
import {fleshOf,heights,low} from '../../tools/character-pipeline/settle-death.mjs';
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
    const body=low(of(/^(hips|core|chest|pelvis|spine)/),.1);
    assert.ok(body<.21,`${kind} hangs in the air: ${body}`);
    for(const [name,list] of parts)if(/^(shin|calf|boot|foot)/.test(name))assert.ok(heights(list)[0]<.3,`${kind} ${name} stays up`);
    // Nothing worn or carried stands in the ground, nor on the way down.
    for(const phase of [.5,.65,.8,.999]){
      const all=heights([...flesh(phase).values()].flat());
      assert.ok(all[0]>-.3,`${kind} ${phase}: ${all[0]}`);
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
