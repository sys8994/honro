import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE} from '../characters/world-api.mjs';
import {ActorMotion} from '../src/character-motion.mjs';
import {HPX_GRAVITY} from '../src/hpx-parameters.mjs';
import {manifest,loadActor,loopClips} from '../../tools/motion-audit/clips.mjs';
import {heroes,rig} from '../../tools/motion-audit/runtime.mjs';

const projection={forward:(x,y)=>({x,y})};
const xyz=(x,y,z=0)=>({x,y,z});

for(const [kind,hero] of Object.entries(heroes)){
  test(kind+' reacts to HPX transfer in body space independently of damage and skill',async()=>{
    const {owner,e,actors}=await rig(kind,hero.skills[0]);
    try{
      const bodies=e.worldBodies,actor=new ActorMotion(manifest);
      const read=(hpx=bodies.motionState(owner),yaw=0)=>
        actor.player(owner,kind,projection,hpx.time,false,owner.id,null,112.5,{hpx,yaw});
      owner.hurt=1;
      assert.equal(read().clip,'Idle');
      const pushes=[];
      for(const impulse of [xyz(160,0),xyz(-160,0),xyz(0,160),xyz(0,-160)]){
        bodies.impulse(owner,impulse,{owner:'target'});
        const hpx=bodies.motionState(owner),snapshot=JSON.stringify(owner.hpx);
        const struck=read();
        const cast=contact=>actor.player(owner,kind,projection,hpx.time,false,owner.id,
          {name:'Idle',phase:0,launch:true,castContact:contact},112.5,{hpx,yaw:0});
        assert.equal(cast(true).clip,'Idle','submit the single contact frame');
        assert.equal(cast(false).clip,'Stagger','the rest of the gesture can react');
        owner.hurt=0;
        assert.deepEqual(read({...hpx,impulse:{...hpx.impulse,skill:'test'}}),struck);
        assert.equal(struck.clip,'Stagger');
        assert.equal(struck.receipt,hpx.impulse.sequence);
        assert.equal(JSON.stringify(owner.hpx),snapshot);
        pushes.push(read({...hpx,time:hpx.time+.1}).balance.torso);
      }
      assert.ok(pushes[0][2]<0&&pushes[1][2]>0&&pushes[2][0]>0&&pushes[3][0]<0);
      const latest=bodies.motionState(owner);
      assert.ok(read({...latest,time:latest.time+.1},Math.PI/2).balance.torso[2]<0);
      bodies.impulse(owner,xyz(-60,0,300));
      const airborne=read();
      assert.equal(airborne.clip,'Hurt');
      assert.equal(airborne.footContact,false);
      bodies.advance(1/30);
      bodies.impulse(owner,xyz(0,-50));
      assert.notEqual(read().receipt,airborne.receipt);
      assert.equal(read().phase,0);
      bodies.place(owner,xyz(0,0),true);
      assert.equal(read().clip,'Idle','teleport invalidates the previous load');
      const hpx=bodies.motionState(owner);
      const impact={at:hpx.time,sequence:hpx.placement.sequence+1,before:xyz(3,0),after:xyz(0,0),normal:xyz(-1,0)};
      const wall=read({...hpx,time:hpx.time+.1,impact});
      assert.equal(wall.clip,'Stagger','a wall can remove the last horizontal velocity');
      assert.ok(wall.balance.torso[2]>0);
      const slide={...hpx,velocity:xyz(.3,0),tangent:xyz(.3,0),slip:true};
      assert.equal(read(slide).clip,'Brace');
      assert.equal(read({...slide,command:{controlled:true,reason:'braking'}}).clip,'Idle');
      const landing=energy=>read({...hpx,jumpHeight:1,land:{at:hpx.time,energy,sequence:impact.sequence},impact});
      const soft=landing(HPX_GRAVITY*1.25),hard=landing(HPX_GRAVITY*1.75);
      assert.equal(soft.clip,'LandSoft');assert.equal(soft.blend.name,'LandHard');
      assert.equal(hard.clip,'LandHard');assert.equal(hard.blend.name,'LandSoft');
      assert.ok(Math.abs(soft.blend.amount-.25)<1e-6&&Math.abs(hard.blend.amount-.25)<1e-6);
    }finally{actors.dispose();}
  });

  test(kind+' clears the outgoing foot on the first run stride',async()=>{
    const r=await rig(kind,hero.skills[0]);
    const point=new THREE.Vector3();
    let sampled=0;
    try{
      for(let i=0;i<36;i++)r.frame();
      for(let i=0;i<35;i++){
        r.frame({input:dt=>r.e.walkVector(r.owner,1,0,dt)});
        const entry=r.actors.entries.get(r.owner.id);
        if(entry.sample.clip!=='Run')continue;
        for(const side of ['l','r']){
          const ankle=entry.rig.getObjectByName('foot_'+side);
          const {heel,toe}=manifest[kind].locomotion.feet[side];
          for(const sole of [heel,toe]){
            point.fromArray(sole).applyMatrix4(ankle.matrixWorld);
            assert.ok(point.y>-.02,kind+' boot sank at '+i+' by '+(-point.y));
          }
        }
        sampled++;
      }
      assert.ok(sampled>0);
    }finally{r.actors.dispose();}
  });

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
      if(marker){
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

test('Damheo carries the WaveDraw gesture into the staff contact and settles it',async()=>{
  const r=await rig('damheo','M01');
  try{
    r.scene.aim=true;r.face();
    for(let i=0;i<24;i++)r.frame();
    for(let i=0;i<42;i++)r.frame({charging:true,power:Math.min(i/36,1)});
    r.fire('M01',r.owner.angle??0,.8);
    r.scene.aim=false;r.frame();
    const contact=r.frames.at(-1);
    assert.equal(contact.clip,'WaveCast');
    const target=new THREE.Vector3().fromArray(manifest.damheo.geometry.sockets.stowed.staffFork);
    target.add(new THREE.Vector3(0,.08,.18));
    assert.ok(contact.points.StaffFork.distanceTo(target)<.002);
    assert.ok(contact.points.hand_r.distanceTo(r.frames[0].points.hand_r)>.25);
    for(let i=0;i<44;i++)r.frame();
    for(const [i,f] of r.frames.entries())if(i>66){
      assert.ok(f.points.lowerarm_r.distanceTo(r.frames[i-1].points.lowerarm_r)<.09);
    }
  }finally{r.actors.dispose();}
});

test('every Hwigyeom stop ends with the same belt orientation as Idle',async()=>{
  const {clips}=await loadActor('hwigyeom');
  const belt=clip=>clip.tracks.find(item=>item.name==='Sheath.quaternion').createInterpolant();
  const orientation=(clip,time)=>new THREE.Quaternion().fromArray(belt(clip).evaluate(time)).normalize();
  const idle=orientation(clips.get('Idle'),0);
  for(const [name,clip] of clips)if(/^(Run)?Stop/.test(name)){
    assert.ok(idle.angleTo(orientation(clip,clip.duration))<1e-4,name);
    const gait=clips.get(name.startsWith('Run')?'Run':'Walk');
    assert.ok(orientation(gait,0).angleTo(orientation(clip,0))<1e-4,name);
  }
});

test('wing beats, hit, free fall and contact follow HPX across a reload',()=>{
  const actor=new ActorMotion(manifest),u={id:'wing',honroType:'crow',hurt:1};
  const read=(m,hpx)=>m.creature(u,'crow',projection,hpx.time,null,null,{hpx,time:hpx.time});
  const flight={time:2,flying:true,locomoting:true};
  assert.equal(read(actor,flight).clip,'Walk');
  assert.equal(read(actor,{...flight,impulse:{at:1.9,sequence:1,before:xyz(0,2),after:xyz(0,-2)}}).clip,'Hurt');
  const deathPose={at:2,onGround:false};
  u.dead=true;u.hpx={deathPose};
  const air={airborne:true,time:2.6};
  assert.equal(read(actor,air).phase,.27);
  assert.equal(read(new ActorMotion(manifest),air).phase,.27);
  deathPose.landedAt=2.7;
  const landed={ground:{},time:2.95};
  const falling=read(actor,landed);
  assert.ok(falling.phase>.27&&falling.phase<1);
  assert.deepEqual(read(new ActorMotion(manifest),landed),falling);
  assert.equal(read(new ActorMotion(manifest),{...landed,time:5,sleep:true}).phase,1);
});

test('summon pursuit has no phantom strike, execution and delayed echo have a recovery',()=>{
  const actor=new ActorMotion(manifest);
  const read=(kind,u,time,motion)=>actor.creature({id:kind,summoned:true,...u},'summon_'+kind,
    projection,time,null,motion,{time,hpx:{time,ground:{}}});
  assert.equal(read('charger',{anim:.75},1).clip,'Idle');
  assert.equal(read('charger',{anim:.75},1,{name:'Attack',phase:.52}).clip,'Attack');
  assert.equal(read('warden',{anim:.61},1).clip,'Attack');
  assert.equal(read('eater',{eaterSwallow:.36},1).clip,'Recover');
  actor.launches.set('echo',{age:.1});
  assert.equal(read('echo',{},1).clip,'Attack');
  actor.launches.clear();
  assert.equal(read('echo',{},1.19).clip,'Attack');
  assert.equal(read('echo',{},1.55).clip,'Recover');
  assert.equal(read('echo',{},2.5).clip,'Idle');
});
