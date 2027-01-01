import '../../topview/tests/no-pictures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {clipFindings,runtimeAudit,judge,gate,handTurnLimit} from './audit.mjs';
import {clipAnatomy,anatomyLine} from './anatomy.mjs';

import {auditLight,lightKinds,lightProbe} from './light.mjs';
import {loadActor,manifest,loopClips} from './clips.mjs';
import {MotionPose} from '../../topview/src/motion-pose.mjs';
import {THREE} from '../../topview/characters/world-api.mjs';

// Optional whole-library diagnostics. Run node --test tools/motion-audit/checks.mjs
// when changing the audit itself or investigating a library-wide problem.
import {heroes} from './runtime.mjs';

const report=failures=>failures.map(f=>`${f.why}: ${f.scope} ${f.kind} ${f.scenario??''} ${f.skill??''} ${f.clip} ${f.bone} @${f.phase?.toFixed(3)} sev ${f.sev.toFixed(2)}`).join('\n');

test(`every shipped clip stays below sev ${gate} or is reviewed`,async()=>{
  const {failures}=judge(await clipFindings());
  assert.equal(failures.length,0,report(failures));
});

test(`each hero moves, aims and casts in the runtime below sev ${gate} or reviewed, inside its joint ranges`,async()=>{
  const {pops,anatomy,hands}=await runtimeAudit();
  const {failures}=judge(pops);
  assert.equal(failures.length,0,report(failures));
  // CHAR-FINAL motion P0: the composed pose the player sees, not only the clip.
  assert.equal(anatomy.length,0,anatomy.map(anatomyLine).join('\n'));
  assert.equal(hands.length,0,hands.map(f=>`${f.kind} ${f.scenario} ${f.skill??''} ${f.from}→${f.clip} @${f.phase?.toFixed(3)} ${f.hand} ${f.turn.toFixed(0)}° (limit ${handTurnLimit})`).join('\n'));
});

test('no shipped hero clip asks a joint past its range',async()=>{
  const findings=await clipAnatomy();
  assert.equal(findings.length,0,findings.map(anatomyLine).join('\n'));
});

test('shipped light rigs pass the independent bind, skin, stance and transition checks',async()=>{
  for(const kind of ['possessed','mourner','medium','jumo','village_woman','village_healer',
    'yeonsil','baeksan','woodcutter','bokman','nowi','deoksu','chilbok']){
    assert.ok(lightKinds.includes(kind),kind);
    const result=await auditLight(kind);
    assert.equal(result.clips,Object.keys(manifest[kind].clips).length);
    assert.deepEqual(result.failures,[]);
  }
});

test('light audit rejects planted faults on a real rig, including rotation with a fixed joint centre',async()=>{
  const model=await loadActor('possessed'),probe=lightProbe(model);
  const pose=new MotionPose(model.scene,true),get=name=>model.scene.getObjectByName(name);
  const idle={clip:'Idle',reset:true};
  function sample(){
    pose.applyClip(model.clips.get('Idle'),0);
    assert.deepEqual(probe(idle),[]);
  }
  function rejects(metric,inject,options=idle){
    sample();
    inject();
    const findings=probe(options);
    assert.ok(findings.some(f=>f.metric===metric),metric+JSON.stringify(findings));
  }
  rejects('flex°',()=>get('shinL').rotation.x=-.7);
  rejects('flex°',()=>get('foreR').rotation.x=.7);
  rejects('hinge deviation',()=>get('shinR').rotation.z=.9);
  rejects('twist°',()=>get('thighL').rotateY(2.1));
  rejects('swing°',()=>get('head').rotation.x=1.66);
  rejects('swing°',()=>get('core').rotation.x=1.6);
  rejects('step°',()=>get('handR').rotateZ(1.2),{clip:'Idle',transition:true});
  rejects('floor mm',()=>get('hips').position.y+=.22);
  rejects('scale',()=>get('armR').scale.y=.05);
  rejects('palm gap mm',()=>get('grip').position.x+=.18);
  rejects('inside torso',()=>{
    const chest=get('core').localToWorld(new THREE.Vector3(0,.31,0));
    get('handR').position.copy(get('foreR').worldToLocal(chest));
  });
  rejects('support m',()=>{for(const s of ['L','R'])get('boot'+s).position.z+=.68;});
  sample();
  const walk={clip:'Walk',stride:manifest.possessed.strideM};
  pose.applyClip(model.clips.get('Walk'),0);
  assert.deepEqual(probe({...walk,reset:true}),[]);
  get('bootL').position.x+=.08;
  assert.ok(probe(walk).some(f=>f.metric==='slide mm'));
  // Corrupt only the skin weights, with all bones in a known-good pose.
  sample();
  const mesh=model.scene.getObjectsByProperty('isSkinnedMesh',true).find(m=>/skin/.test(m.material.name));
  const {skinWeight,skinIndex}=mesh.geometry.attributes;
  const head=mesh.skeleton.bones.indexOf(get('head'));
  for(let i=0;i<skinWeight.count;i++)if(skinWeight.getY(i)>.2&&skinWeight.getY(i)<.8){
    skinIndex.setX(i,head);skinWeight.setXYZW(i,1,0,0,0);
  }
  assert.ok(probe(idle).some(f=>f.metric==='seam stretch mm'));
});

test('creature gates cover exported skins, supports and blended transitions',async()=>{
  const {creatureKinds,auditCreature}=await import('./creature.mjs');
  assert.ok(creatureKinds.length>=20);
  for(const kind of creatureKinds){
    const result=await auditCreature(kind);
    assert.equal(result.clips,Object.keys(manifest[kind].clips).length);
    assert.deepEqual(result.failures,[]);
  }
});

test('creature gates catch a fixed-centre wing flip, broken leg, skating and detached roof',async()=>{
  const {auditCreature}=await import('./creature.mjs');
  const check=async(kind,inject,...required)=>{
    const {failures}=await auditCreature(kind,inject);
    for(const reason of required)assert.ok(failures.some(f=>f.reason===reason),kind+' '+reason);
  };
  await check('crow',(rig,c,t)=>{
    if(c==='Walk→Prepare'&&t>.06&&t<.10)rig.wingL.rotateX(Math.PI);
  },'flip','wing inversion');
  await check('stag',(rig,c,t)=>{
    if(c==='Walk')rig.core.position.z+=.22*t;
    if(c==='Attack')rig.jaw.rotateX(-.42);
    if(c==='Idle')rig.frontL1.rotateX(Math.PI);
    if(c==='Hurt')rig.core.position.y-=.2;
  },'planted slide','reversed bend','support','jaw through snout');
  await check('empty_bier',(rig,c)=>{
    if(c==='Attack')rig.crown.position.y+=.45;
    if(c==='Death')rig.core.position.y+=.23;
  },'detached','fallen contact');
  await check('ghost',(rig,c)=>{
    if(c==='Prepare')rig.foreL.position.y+=.53;
  },'skin seam');
});

for(const kind of Object.keys(heroes)){
  test(kind+' keeps wrist flexion, axial key continuity and published contacts across every loaded clip',async()=>{
    const {scene,clips}=await loadActor(kind);
    const mixer=new THREE.AnimationMixer(scene);
    const at=node=>node.getWorldPosition(new THREE.Vector3());
    const arms=['l','r'].map(side=>['upperarm','lowerarm','hand','middle_01'].map(k=>scene.getObjectByName(k+'_'+side)));
    const previous=new Map();
    if(kind==='damheo')assert.ok(clips.has('StakeDraw')&&clips.has('StakeThrow'));
    for(const clip of clips.values()){
      const action=mixer.clipAction(clip).setLoop(THREE.LoopOnce,1).play();
      action.clampWhenFinished=true;previous.clear();
      const count=Math.ceil(clip.duration*60);
      for(let i=0;i<=count;i++){
        mixer.setTime(i===count&&loopClips.has(clip.name)?0:Math.min(i/60,clip.duration));
        scene.updateMatrixWorld(true);
        for(const [upper,fore,hand,finger] of arms){
          // A folded palm points back into the sleeve. A counter-rotation
          // can be invisible to the positional acceleration audit.
          const wrist=at(hand);
          assert.ok(wrist.clone().sub(at(fore)).dot(at(finger).sub(wrist))>0,clip.name+' '+hand.name+' fold at '+i);
          for(const bone of [upper,fore,hand]){
            const q=bone.quaternion.clone().normalize(),last=previous.get(bone);
            if(last)assert.ok(last.angleTo(q)<Math.PI/4,clip.name+' '+bone.name+' half-turn at '+i);
            previous.set(bone,q);
          }
        }
      }
      const {markers,casts}=manifest[kind].geometry.sockets,marker=markers?.[clip.name]??casts?.[clip.name];
      // A stroke read from its trace alone publishes a time and no contact.
      if(marker?.tip||marker?.socket){
        action.reset();mixer.setTime(marker.phase*clip.duration);scene.updateMatrixWorld(true);
        const contacts=marker.tip?{SwordTip:marker.tip,SwordGrip:marker.grip}:{[marker.socket]:marker.origin};
        for(const [name,value] of Object.entries(contacts)){
          const error=at(scene.getObjectByName(name)).distanceTo(new THREE.Vector3().fromArray(value));
          assert.ok(error<.002,clip.name+' '+name+' moved '+error+' m');
        }
      }
      action.stop();
    }
  });
}
