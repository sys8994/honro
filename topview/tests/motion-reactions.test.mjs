import './no-pictures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE} from '../characters/world-api.mjs';
import {ActorMotion} from '../src/character-motion.mjs';
import {HPX_GRAVITY} from '../src/hpx-parameters.mjs';
import {manifest,loadActor} from '../../tools/motion-audit/clips.mjs';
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
      assert.equal(read({...slide,slip:false,command:{controlled:true,reason:'braking'}}).clip,'Idle');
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
}

test('Damheo carries the staff from WaveDraw into its contact, free hand down, and settles it',async()=>{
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
    // The art goes out through the staff: the free hand stays down by the gourd.
    for(const f of r.frames)assert.ok(f.points.hand_r.y<f.points.lowerarm_r.y,'free hand stays below its elbow');
    assert.ok(contact.points.hand_r.distanceTo(r.frames[0].points.hand_r)<.2);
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
