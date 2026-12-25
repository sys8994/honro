import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {buildCore} from '../../game/engine/build.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {withWorldCombat} from '../src/world3d-combat.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {applyBodyImpulse,impactDamage,makeBody,stepBody} from '../src/hpx-body.mjs';
import {actorIdentity,actorVisualScale,launchBand} from '../src/actor-geometry.mjs';
import {ActorMotion,kindOf} from '../src/character-motion.mjs';
import {loadWorldActors} from '../src/world3d-actors.mjs';
import {motionPresentation,sampleMotionInterval} from '../src/motion-presentation.mjs';
import {seoloLaunchAnchor,poseSeoloAim} from '../src/seolo-archery.mjs';
import {seoloDrawPhase,seoloAimWeight} from '../src/seolo-launch.mjs';
import {THREE,GLTFLoader,MeshoptDecoder} from '../characters/world-api.mjs';
import {HPX_CONTACT_GRIP} from '../src/hpx-parameters.mjs';

const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
const enemyEffects=vm.runInThisContext('load("enemyEffects")');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};
const xyz=(x,y,z)=>({x,y,z});
const near=(a,b,epsilon=1e-6)=>assert.ok(Math.abs(a-b)<epsilon,`${a} vs ${b}`);
const floor={id:'ground',surfaceId:'ground',kind:'ground',material:'grass',level:0,landable:true,points:[
  -90,-90,0,90,-90,0,-90,90,0,-90,90,0,90,-90,0,90,90,0]};
function fixture(id,{kind='human',rank=1,cover,targetAt=4,hp=2000,passive=3,saved,partyKind}={}){
  const collision=buildWorldCollision({bounds:[-90,-90,90,90],collision:{version:1,surfaces:cover?[floor,cover]:[floor]}});
  const scale=112.5,world={collision,scale,step:1/30,support:collision.support,
    toWorld:(x,y)=>xyz(x/scale,y/scale,0),toLegacy:p=>({x:p.x*scale,y:p.y*scale})};
  world.wrapEngine=(Base,core,terrain)=>withWorldCombat(Base,core,terrain,world);
  const Engine=spatialEngine(C,{legal:()=>true,nearest:()=>null},{},world);
  const skill=C.SKILLS[id],b=saved??C.createBattle(1,C.defaults(),'practice');
  if(!saved){
    const owner=C.makeUnit(skill.cls,0,0,0,{id:'hero',...(partyKind?{partyKind}:null),loadout:passive?[id,'OP01']:[id],ranks:{[id]:rank,...(passive?{OP01:passive}:{})},
      focus:1000,maxFocus:1000,critChance:0});
    const target=C.makeUnit('mage',1,targetAt*scale,0,{id:'target',honroVariant:kind,...(C.MONSTER_KINDS[kind]?{monsterKind:kind}:null),role:'fire',
      hp,maxHp:hp,armor:0,awake:true});
    owner.y=owner.h*.5;target.y=target.h*.5;
    Object.assign(b,{honroTopview:true,active:owner.id,side:0,phase:'aim',units:[owner,target],
      projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
  }
  const events=[],e=new Engine(b,ev=>events.push(ev));
  e.random=()=>.99;
  return {e,b,owner:e.unit('hero'),target:e.unit('target'),events};
}
function cast(f,id,pitch=0,power=.6){
  assert.equal(f.e.fire(id,0,power,false,undefined,pitch),true);
  for(let i=0;i<300&&f.b.projectiles.length;i++){
    for(const p of [...f.b.projectiles])f.e.stepProjectile(p,f.e.simulationStep);
  }
  assert.equal(f.b.projectiles.length,0);
}

test('O04 actual damage and impulse share one v1.3 snapshot for each defense and rank',()=>{
  for(const rank of [1,8])for(const kind of ['human','ghost']){
    const f=fixture('O04',{kind,rank}),{e,target}=f;
    const start=e.actorWorld(target),hp=target.hp;
    cast(f,'O04');
    const hit=e.worldBodies.motionState(target).impulse;
    assert.ok(target.hp<hp,`O04 did not damage ${kind}`);
    assert.equal(hit.skill,'O04');
    // Player soul attacks share (.10,.15,.75) in existence.ts; defense is the MONSTER-CORE kind canon.
    const v=C.MONSTER_KINDS[kind].existence,coupling=.10*v.form+.15*v.qi+.75*v.soul;
    const expected=coupling*150*(1+.025*(rank-1));
    near(Math.hypot(hit.vector.x,hit.vector.y,hit.vector.z),expected);
    for(let i=0;i<90;i++)e.worldBodies.advance(1/30);
    const end=e.actorWorld(target),d=Math.hypot(end.x-start.x,end.y-start.y);
    console.log(`O04 ${kind} rank ${rank}: ${expected.toFixed(3)} N·s, ${d.toFixed(4)} m (active recovery)`);
    const minimum=(kind==='human'?.12:rank===8?1.5:1)/HPX_CONTACT_GRIP;
    assert.ok(d>=minimum,`${kind} rank ${rank}: ${d} m`);
    const passive=makeBody(xyz(start.x,start.y,start.z));
    const profile=e.worldBodies.profile(target);
    applyBodyImpulse(passive,profile,xyz(expected,0,0));
    const world=e.combat3d.collision;
    for(let i=0;i<90;i++)stepBody(passive,profile,{support:world.support,sweep:(a,b)=>world.sweep(a,b)},1/30);
    const reference=kind==='human'?(rank===8?.233:.169):(rank===8?2.271:1.645);
    near(passive.position.x-start.x,reference/HPX_CONTACT_GRIP,.025);
  }
});

for(const skill of ['A01','A05'])test(`actual ${skill} transfers one impulse to the heavier ordinary flyer before living recovery or lethal fall`,async()=>{
  // Use the authored flight metadata, not a substitute spring/controller.
  // Keep this file's other isolated fixtures on their original world registry.
  const authored=vm.runInNewContext((await readFile(new URL('../../shared/runtime/world.js',import.meta.url),'utf8'))+
    '\nHonroWorld;', {HONRO_CORE:{...C,SKILLS:{...C.SKILLS}}});
  const previous=globalThis.HonroWorld,outcomes=[];
  globalThis.HonroWorld=authored;
  try{
    for(const lethal of [false,true]){
      const f=fixture(skill,{kind:'crow',hp:lethal?1:2000,passive:0}),{e,target,owner}=f;
      const archetype=authored.archetypes.crow;
      Object.assign(target,{cls:archetype.cls,role:archetype.role,h:archetype.h,r:archetype.r});
      e.worldBodies.place(target,xyz(4,0,.5),true);
      const start={...e.actorWorld(target)},profile=e.worldBodies.profile(target),receipts=[];
      near(profile.mass,30*1.30);near(profile.grip,.9*HPX_CONTACT_GRIP);
      assert.equal(e.worldBodies.motionState(target).flying,true);
      e.onAttackImpulse=event=>{if(event.target===target.id)receipts.push(structuredClone(event));};
      let pitch=0;
      for(let i=0;i<3;i++){
        const origin=e.projectileOrigin(owner,C.SKILLS[skill],0,.6,pitch).xyz,aim=e.aimWorld(target);
        pitch=Math.atan2(aim.z-origin.z,Math.hypot(aim.x-origin.x,aim.y-origin.y))*180/Math.PI;
      }
      cast(f,skill,pitch);
      assert.equal(receipts.length,1,'A real arrow terminal contact delivers one impulse');
      assert.equal(target.dead,lethal);assert.ok(target.hp<2000);
      const impulse=e.worldBodies.motionState(target).impulse,event=receipts[0];
      assert.equal(impulse.skill,skill);assert.equal(impulse.owner,owner.id);
      const coupling=['form','qi','soul'].reduce((sum,key)=>sum+event.attack[key]*event.defense[key],0);
      for(const axis of ['x','y','z']){
        near(event.final[axis],event.base[axis]*coupling);
        near(impulse.vector[axis],event.final[axis]);
        near(impulse.after[axis]-impulse.before[axis],impulse.vector[axis]/profile.mass);
      }
      assert.ok(Math.hypot(...Object.values(impulse.vector))>0);
      assert.equal(e.worldBodies.profile(target).mass,profile.mass,'Death cannot undo ordinary flight mass');
      let peak=0;
      for(let tick=0;tick<180;tick++){
        e.worldBodies.advance(1/30);
        const at=e.actorWorld(target);peak=Math.max(peak,Math.hypot(at.x-start.x,at.y-start.y));
        assert.ok(!e.hpxDiagnostics?.residual,'The hit must advance real contact time');
      }
      const at=e.actorWorld(target),remaining=Math.hypot(at.x-start.x,at.y-start.y),body=target.hpx;
      assert.ok(peak>.005,'The real impulse must produce physical displacement');
      if(lethal){
        assert.ok(body.ground,'The lethal flyer must fall onto the real floor');
        assert.ok(Math.hypot(...Object.values(body.velocity))<.001,'The corpse must settle by contact friction');
      }else{
        assert.equal(e.worldBodies.motionState(target).flying,true);
        assert.ok(remaining<.01,'The living authored flight controller must recover its actual target');
      }
      outcomes.push({lethal,launchPower:.6,pitchDegrees:pitch,mass:profile.mass,grip:profile.grip,
        baseImpulse:event.base,coupling,impulse:impulse.vector,
        deltaVelocity:xyz(impulse.after.x-impulse.before.x,impulse.after.y-impulse.before.y,impulse.after.z-impulse.before.z),
        peakHorizontalMeters:peak,finalHorizontalMeters:remaining,finalVelocity:body.velocity});
    }
    for(const axis of ['x','y','z'])near(outcomes[0].impulse[axis],outcomes[1].impulse[axis]);
    assert.ok(outcomes[1].peakHorizontalMeters>outcomes[0].peakHorizontalMeters,
      'Death removes active flight recovery instead of silently removing the impulse');
    console.log('PHY07 actual arrow/flyer '+skill+' '+JSON.stringify(outcomes));
  }finally{globalThis.HonroWorld=previous;}
});

test('damage clamps a zero-response hit while HPX preserves its exact zero impulse',()=>{
  const f=fixture('O04');
  f.target.existenceDefense={form:0,qi:0,soul:0};
  const hp=f.target.hp,entries=[];
  const receive=f.e.resolvedHit.bind(f.e);
  f.e.resolvedHit=(...args)=>{
    entries.push(args[6]);
    return receive(...args);
  };
  cast(f,'O04');
  assert.ok(f.target.hp<hp);
  assert.equal(entries.length,1);
  assert.equal(entries[0].coupling,0);
  assert.equal(f.e.worldBodies.motionState(f.target).impulse,undefined);
});

test('a terminal O06–O10 contact creates one paper and delivers zero impulse',()=>{
  for(const id of ['O06','O07','O08','O09','O10']){
    const f=fixture(id,{hp:id==='O09'?10:2000});
    cast(f,id);
    const rows=f.target.hpx.lodged;
    assert.equal(rows?.length,1,id);
    assert.equal(rows[0].attachment.target,f.target.id);
    assert.equal(rows[0].attachment.skill,id);
    assert.equal(f.e.worldBodies.motionState(f.target).impulse,undefined);
    if(id==='O09')assert.ok(f.target.enthrall);
    const saved=JSON.parse(JSON.stringify(f.b));
    assert.ok(saved,`${id} save was rejected`);
    const resumed=fixture(id,{saved});
    assert.deepEqual(resumed.target.hpx.lodged,JSON.parse(JSON.stringify(rows)));
    assert.equal(resumed.e.worldBodies.motionState(resumed.target).impulse,undefined);
  }
});

test('actual O09 keeps four enemy professions on their original model and HPX body through Continue',()=>{
  for(const [cls,kind] of [['archer','crow'],['mage','ghost'],['knight','possessed'],['occultist','shade']]){
    const f=fixture('O09',{kind,hp:10});
    f.target.cls=cls;
    const body=f.e.worldBodies.get(f.target),position={...body.position},velocity={...body.velocity};
    const before={identity:actorIdentity(f.target),shape:f.e.actorShape(f.target),
      physics:f.e.worldBodies.profile(f.target),scale:actorVisualScale(f.target),
      defense:C.effectiveDefenseForUnit(f.target)};
    cast(f,'O09');
    assert.equal(f.target.side,0,cls);
    assert.ok(f.target.enthrall,cls);
    assert.equal(f.target.hpx,body,cls);
    assert.deepEqual(body.position,position,cls);
    assert.deepEqual(body.velocity,velocity,cls);
    assert.deepEqual(f.e.actorShape(f.target),before.shape,cls);
    assert.deepEqual(f.e.worldBodies.profile(f.target),before.physics,cls);
    assert.equal(kindOf(f.target),before.identity.model,cls);
    assert.equal(actorVisualScale(f.target),before.scale,cls);
    assert.deepEqual(C.effectiveDefenseForUnit(f.target),before.defense,cls);
    assert.equal(body.lodged.length,1,cls);
    const saved=JSON.parse(JSON.stringify(f.b));
    assert.ok(saved,cls+' Continue rejected');
    const resumed=fixture('O09',{saved});
    assert.equal(kindOf(resumed.target),before.identity.model,cls);
    assert.deepEqual(resumed.e.actorShape(resumed.target),before.shape,cls);
    assert.deepEqual(C.effectiveDefenseForUnit(resumed.target),before.defense,cls);
    assert.deepEqual(resumed.target.hpx.lodged,JSON.parse(JSON.stringify(body.lodged)),cls);
  }
});

test('OP01 uses the actual terrain anchor, consumes once and leaves the paper across Continue',()=>{
  const f=fixture('O06',{targetAt:12});
  cast(f,'O06',-20);
  const rows=f.b.lodgedTerrain;
  assert.equal(rows.length,1);
  const [trap]=f.b.occultTraps;
  assert.equal(rows[0].attachment.trapId,trap.id);
  assert.deepEqual(rows[0].xyz,JSON.parse(JSON.stringify(trap.worldAnchor)));
  const {e,b,target}=fixture('O06',{saved:JSON.parse(JSON.stringify(f.b))});
  e.worldBodies.place(target,rows[0].xyz,true);
  const hp=target.hp;
  e.tickOccult();
  assert.ok(target.hp<hp);
  assert.equal(b.occultTraps.length,0);
  const spent=target.hp;
  e.tickOccult();
  assert.equal(target.hp,spent);
  assert.equal(b.lodgedTerrain.length,1);
  assert.equal(e.worldBodies.motionState(target).impulse,undefined);
});

test('terrain paper survives OP01 expiry, and ineligible techniques and loadouts leave inert paper',()=>{
  for(const [id,passive,eligible] of [['O06',0,false],['O07',3,true],['O08',3,true],['O09',3,false],['O10',3,false]]){
    const {b,e,...other}=fixture(id,{targetAt:12,passive});
    cast({b,e,...other},id,-20);
    assert.equal(b.lodgedTerrain?.length,1,id);
    assert.equal(!!b.lodgedTerrain[0].attachment.trapId,eligible,id);
    if(!eligible)continue;
    b.round=b.occultTraps[0].expires+1;
    e.tickOccult();
    assert.equal(b.occultTraps.length,0);
    assert.equal(b.lodgedTerrain.length,1);
  }
});

test('the paper stays with a corpse through movement, later impulse and Continue',()=>{
  const {b,e,owner,target}=fixture('O06',{hp:200});
  cast({b,e},'O06');
  const anchor=JSON.stringify(target.hpx.lodged);
  e.hurt(target,1000,owner.id,false,undefined,undefined,'environment');
  assert.equal(target.dead,true);
  const start=e.actorWorld(target);
  e.worldBodies.impulse(target,xyz(160,0,0));
  for(let i=0;i<80;i++)e.worldBodies.advance(1/30);
  assert.ok(e.actorWorld(target).x>start.x+.1);
  assert.equal(JSON.stringify(target.hpx.lodged),anchor);
  const impulse=JSON.parse(JSON.stringify(e.worldBodies.motionState(target).impulse));
  const saved=JSON.parse(JSON.stringify(b));
  const resumed=fixture('O06',{saved});
  assert.equal(resumed.target.dead,true);
  assert.equal(JSON.stringify(resumed.target.hpx.lodged),anchor);
  assert.deepEqual(JSON.parse(JSON.stringify(resumed.e.worldBodies.motionState(resumed.target).impulse)),impulse);
  assert.deepEqual(resumed.target.hpx.position,target.hpx.position);
  assert.deepEqual(resumed.target.hpx.velocity,target.hpx.velocity);
  assert.equal(resumed.b.hpxClock.sequence,b.hpxClock.sequence,'loading the stored receipt cannot deliver a new impulse');
});

test('six ordinary airborne corpse profiles land and stop with their actual sampled downed hulls',()=>{
  for(const kind of ['bat','crow','lantern','ghost','resonance','echo']){
    const {e,b,target}=fixture('A01',{kind,passive:0});
    e.worldBodies.place(target,{x:4,y:0,z:2},true);
    target.dead=true;target.hp=0;
    target.hpx.velocity={x:3,y:0,z:0};
    const profile=e.worldBodies.profile(target);
    for(let tick=0;tick<240;tick++)e.worldBodies.advance(1/30);
    const body=target.hpx;
    assert.ok(body.ground,kind+' landing');
    assert.ok(Math.abs(body.position.z)<=.004,kind+' sole contact');
    assert.ok(Math.hypot(body.velocity.x,body.velocity.y,body.velocity.z)<=.001,kind+' static friction');
    assert.ok(body.quiet>=.25,kind+' physical sleep');
    assert.equal(e.worldBodies.profile(target).mass,profile.mass,kind+' corpse mass');
    const orientation=JSON.parse(JSON.stringify(body.deathPose));
    e.worldBodies.impulse(target,{x:30,y:-15,z:0},{owner:'hero',skill:'A01'});
    for(let tick=0;tick<180;tick++)e.worldBodies.advance(1/30);
    assert.deepEqual(body.deathPose,orientation,kind+' death orientation after later force');
    assert.ok(Math.hypot(body.velocity.x,body.velocity.y,body.velocity.z)<=.001,kind+' later stop');
    const saved=JSON.parse(JSON.stringify(b));
    assert.ok(saved,kind+' Continue');
    assert.deepEqual(saved.units.find(u=>u.id===target.id).hpx.deathPose,orientation,kind+' saved orientation');
  }
});

test('a quiet corpse records its start and ignores an old hit when choosing a direction',()=>{
  const {e,b,target}=fixture('A01');
  e.worldBodies.impulse(target,xyz(25,0,0),{skill:'A01'});
  for(let i=0;i<45;i++)e.worldBodies.advance(1/30);
  const body=e.worldBodies.get(target),before=e.worldBodies.motionState(target);
  assert.ok(before.impulse.tick<before.tick);
  assert.equal(before.sleep,true);
  const rng=b.rng;
  target.hp=0;target.dead=true;
  e.worldBodies.advance(1/30);
  const death=e.worldBodies.motionState(target).death;
  assert.equal(death.onGround,true);
  assert.equal(body.deathPose.source,'actor-seed');
  assert.equal(death.at,body.deathPose.at);
  assert.equal(rng,b.rng);
});

test('Continue preserves the HPX motion clock, gait and voluntary takeoff receipt in midair',()=>{
  const f=fixture('A01',{passive:0});
  f.e.worldBodies.get(f.owner);
  for(let tick=0;tick<6;tick++){
    f.e.walkVector(f.owner,1,0,1/30);
    f.e.worldBodies.advance(1/30);
  }
  assert.ok(f.e.worldBodies.jump(f.owner));
  for(let tick=0;tick<8;tick++)f.e.worldBodies.advance(1/30);
  const before=f.e.worldBodies.motionState(f.owner);
  assert.ok(before.jump&&before.airborne&&!before.forced);
  assert.ok(before.gait>0);
  assert.deepEqual(JSON.parse(JSON.stringify(structuredClone(f.b))),JSON.parse(JSON.stringify(f.b)),
    'persistent receipts remain structured-clone data for prediction');
  const saved=JSON.parse(JSON.stringify(f.b));
  const resumed=fixture('A01',{saved,passive:0});
  const oldSaved=JSON.parse(JSON.stringify(saved));
  delete oldSaved.hpxClock;
  for(const unit of oldSaved.units)if(unit.hpx)delete unit.hpx.motion;
  const legacy=fixture('A01',{saved:oldSaved,passive:0});
  const oldMotion=legacy.e.worldBodies.motionState(legacy.owner);
  assert.ok(oldMotion.legacyVoluntary&&!oldMotion.forced&&oldMotion.airborne);
  const after=resumed.e.worldBodies.motionState(resumed.owner);
  assert.equal(after.tick,before.tick,'Continue HPX tick');
  near(after.time,before.time,1e-12);
  near(after.gait,before.gait,1e-12);
  assert.equal(after.forced,false,'a saved voluntary takeoff remains voluntary');
  const plain=receipt=>{
    const {epoch,...value}=receipt;
    return JSON.parse(JSON.stringify(value));
  };
  assert.deepEqual(plain(after.jump),plain(before.jump));
  const expected=[],actual=[],oldFormat=[];
  for(let tick=0;tick<60;tick++){
    f.e.worldBodies.advance(1/30);resumed.e.worldBodies.advance(1/30);legacy.e.worldBodies.advance(1/30);
    expected.push({position:{...f.owner.hpx.position},velocity:{...f.owner.hpx.velocity}});
    actual.push({position:{...resumed.owner.hpx.position},velocity:{...resumed.owner.hpx.velocity}});
    oldFormat.push({position:{...legacy.owner.hpx.position},velocity:{...legacy.owner.hpx.velocity}});
  }
  assert.deepEqual(actual,expected);
  assert.deepEqual(oldFormat,expected);
  assert.deepEqual(plain(resumed.e.worldBodies.motionState(resumed.owner).land),
    plain(f.e.worldBodies.motionState(f.owner).land));
});

test('an oblique damaging landing survives Continue and releases action review only after settling',()=>{
  const start=fixture('A01',{targetAt:30,passive:0});
  const {e,b,owner}=start,dt=1/30;
  const hp=owner.hp,profile=e.worldBodies.profile(owner);
  e.worldBodies.place(owner,xyz(0,0,8),true);
  e.worldBodies.impulse(owner,xyz(13*profile.mass,0,0),{owner:start.target.id,skill:'A05',shot:1});
  b.phase='flight';
  for(let i=0;i<20;i++)e.tick(dt);
  assert.equal(b.phase,'flight');
  assert.equal(owner.hp,hp);
  const restore=f=>{
    const saved=JSON.parse(JSON.stringify(f.b));
    assert.ok(saved);
    return fixture('A01',{saved});
  };
  const resumed=restore(start);
  function land(f){
    const impacts=[];
    f.e.worldBodyImpact=u=>{if(u===f.owner)impacts.push(u.hpx.motion.impact);};
    for(let i=0;i<60&&!impacts.length;i++)f.e.tick(dt);
    assert.equal(impacts.length,1);
    const [hit]=impacts;
    assert.ok(hit.tangentEnergyLoss>0);
    assert.equal(f.owner.hp,hp-impactDamage(f.owner.maxHp,hit.energy,profile.damageScale));
    assert.equal(f.b.phase,'flight');
    return {hit,impacts};
  }
  const original=land(start),again=land(resumed);
  assert.deepEqual(again.hit,original.hit);
  const after=restore(resumed);
  let lateImpacts=0;
  after.e.worldBodyImpact=()=>lateImpacts++;
  for(const f of [start,resumed,after]){
    for(let i=0;i<90&&f.b.phase==='flight';i++)f.e.tick(dt);
    assert.equal(f.b.phase,'review');
    assert.equal(f.e.settleBusy(),false);
    assert.deepEqual(f.owner.hpx.position,owner.hpx.position);
    assert.equal(f.owner.hp,owner.hp);
  }
  assert.equal(original.impacts.length,1);
  assert.equal(again.impacts.length,1);
  assert.equal(lateImpacts,0);
});

test('15/30/60 Hz real-rig receivers, culling and Continue preserve physics, receipts and the actual arrow origin',async()=>{
  const manifest=JSON.parse(await readFile(new URL('../assets/characters3d/manifest.json',import.meta.url),'utf8'));
  const bytes=await readFile(new URL('../assets/characters3d/seolo.glb',import.meta.url));
  // Node tests exercise the actual skinned rig, not browser image decoding.
  const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register(()=>({name:'HeadlessPoseTextures',loadTexture:()=>Promise.resolve(new THREE.Texture())}))
    .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const originalFetch=globalThis.fetch;
  let library;
  try{
    globalThis.fetch=async()=>new Response(JSON.stringify(manifest));
    library=await loadWorldActors(new URL('https://fixture.invalid/'),null,[]);
  }finally{globalThis.fetch=originalFetch;}
  function renderer(){
    const actors=library.create(new THREE.Group(),{},{});
    actors.models.set('seolo',{...model,clips:new Map(model.animations.map(clip=>[clip.name,clip]))});
    return {actors,entry:actors.createEntry({id:'hero'},'seolo')};
  }
  const plain=event=>{
    const {epoch,...data}=event;
    return JSON.parse(JSON.stringify(data));
  };
  function collect(state,events){
    for(const key of ['jump','takeoff','land','impact','impulse','action']){
      const event=state[key];
      if(!event)continue;
      const data=plain(event);
      if(events.has(event.sequence))assert.deepEqual(data,events.get(event.sequence));
      else events.set(event.sequence,data);
    }
  }
  function run(hz,{cull=false,resume=false}={}){
    let f=fixture('A01',{passive:0}),view=renderer();
    f.b.units=[f.owner];f.e.worldBodies.get(f.owner);
    const physics=[],events=new Map(),received=new Map();
    const projection={forward:(x,y)=>({x,y})};
    function sample(time,visible){
      const before=JSON.stringify(f.b),state=f.e.worldBodies.motionState(f.owner),at=f.e.actorWorld(f.owner);
      collect(state,received);
      const subject=view.actors.player(f.owner,'seolo',projection,time,false,f.owner.id,null,112.5,
        {hpx:state,atWorld:at,yaw:Math.PI/2});
      view.entry.root.position.set(at.x,at.z,at.y);
      view.entry.root.rotation.y=Math.PI/2;
      if(visible)view.actors.setPose(view.entry,subject,time);
      else{view.actors.restorePose(view.entry);view.entry.motionPose.invalidate();}
      assert.equal(JSON.stringify(f.b),before,'the actual rig receiver cannot change a battle');
    }
    for(let tick=0;tick<=90;tick++){
      if(tick<8)f.e.walkVector(f.owner,1,0,1/30);
      if(tick===8)assert.ok(f.e.worldBodies.jump(f.owner));
      if(tick===55)f.e.worldBodies.impulse(f.owner,{x:45,y:12,z:20},{owner:'hero',skill:'A05',shot:1});
      f.e.worldBodies.advance(1/30);
      const state=f.e.worldBodies.motionState(f.owner);
      collect(state,events);
      physics.push({position:{...state.position},velocity:{...state.velocity},gait:state.gait,
        moveLeft:f.owner.moveLeft,hp:f.owner.hp,tick:state.tick,time:state.time});
      if(resume&&tick===18){
        const saved=JSON.parse(JSON.stringify(f.b));
        assert.ok(saved);
        view.actors.dispose();view=renderer();
        f=fixture('A01',{saved,passive:0});
      }
      const visible=!cull||tick<16||tick>28;
      if(hz!==15||tick%2===0)sample(state.time,visible);
      if(hz===60&&tick<90)sample(state.time+1/60,visible);
    }
    assert.deepEqual([...received.values()].sort((a,b)=>a.sequence-b.sequence),
      [...events.values()].sort((a,b)=>a.sequence-b.sequence),'the rendered receiver observed every actual receipt');
    const launch=f.e.seoloLaunchState(f.owner,C.SKILLS.A01,0,.6,0,{elevation:25});
    const anchor=seoloLaunchAnchor(launch),phase=seoloDrawPhase(.6);
    view.entry.root.rotation.y=Math.atan2(launch.axis.x,launch.axis.y);
    view.actors.setPose(view.entry,{clip:'Draw',phase,active:true},f.b.hpxClock.time+1);
    const posed=poseSeoloAim(view.entry,{axis:anchor.axis,launch:anchor,weight:seoloAimWeight(phase),
      pull:.6,release:null,showArrow:true,lock:true});
    assert.ok(posed.tip.distanceTo(anchor.tip)<.001,'the real rig tip matches the actual HPX launch socket');
    view.actors.restorePose(view.entry);
    assert.equal(f.e.fire('A01',0,.6,false,undefined,25),true);
    const shot=f.b.projectiles.find(p=>p.owner===f.owner.id);
    assert.deepEqual({x:shot.xyz.x,y:shot.xyz.y,z:shot.xyz.z},launch.xyz);
    assert.equal(f.events.filter(event=>event.type==='topviewActorLaunch').length,1);
    const pose=view.entry.poseNodes.map(node=>({name:node.name,p:node.position.toArray(),q:node.quaternion.toArray()}));
    view.actors.dispose();
    return {physics,events:[...events.values()].sort((a,b)=>a.sequence-b.sequence),origin:launch.xyz,pose};
  }
  const baseline=run(30);
  for(const hz of [15,30,60])for(const options of [{},{cull:true,resume:true}]){
    const result=run(hz,options);
    assert.deepEqual(result,baseline,`${hz} Hz ${JSON.stringify(options)}`);
    console.log('HPX motion parity',JSON.stringify({hz,...options,ticks:result.physics.length,
      receipts:result.events.map(({kind,tick,sequence,actorId})=>({kind,tick,sequence,actorId})),origin:result.origin}));
  }
});

test('a trap on the lower surface does not reach an actor on a deck at the same XY',()=>{
  const open=fixture('O06',{targetAt:12});
  cast(open,'O06',-20);
  const {x,y}=open.b.occultTraps[0].worldAnchor;
  // The deck's near edge sits just past the anchor: the talisman leaves the
  // launch band (1.3 m, 2026-12-18) and falls steeply under that edge.
  const a=x-.06,b=x+.65,c=y-.65,d=y+.65,z=.22;
  const cover={id:'deck',surfaceId:'deck',kind:'deck',material:'wood',landable:true,
    points:[a,c,z,b,c,z,a,d,z,a,d,z,b,c,z,b,d,z]};
  const lower=fixture('O06',{targetAt:12,cover});
  cast(lower,'O06',-20);
  const [trap]=lower.b.occultTraps;
  near(trap.worldAnchor.z,0);
  lower.e.worldBodies.place(lower.target,{...trap.worldAnchor,z},true);
  const hp=lower.target.hp;
  lower.e.tickOccult();
  assert.equal(lower.target.hp,hp);
  assert.equal(lower.b.occultTraps.length,1);
  lower.e.worldBodies.place(lower.target,trap.worldAnchor,true);
  lower.e.tickOccult();
  assert.ok(lower.target.hp<hp);
  assert.equal(lower.b.occultTraps.length,0);
});

test('a sword contact cuts at blade height: over a low wall, under an overhang, never through cover at the cut plane',()=>{
  const barrier=(low,high)=>({id:'obstruction',kind:'rock',landable:false,points:[
    1.17,-1,low,1.17,1,low,1.17,-1,high,1.17,-1,high,1.17,1,low,1.17,1,high]});
  const low=fixture('S00',{targetAt:1.35,cover:barrier(0,.9)});
  const over=fixture('S00',{targetAt:1.35,cover:barrier(1.85,2.25)});
  const chest=fixture('S00',{targetAt:1.35,cover:barrier(.48,2.25)});
  const wall=fixture('S00',{targetAt:1.35,cover:barrier(0,2.25)});
  const blade=(f,angle=0)=>f.e.spatialMeleeContact(f.owner,f.target,150,angle,Math.PI/4);
  assert.equal(blade(low),true,'the blade passes over a waist-low wall');
  assert.equal(blade(over),true,'the blade passes under an overhang');
  assert.equal(blade(chest),false,'the legs under an obstruction are not the cut plane');
  assert.equal(blade(wall),false);
  assert.equal(blade(low,Math.PI),false);
  const {e,target}=low;
  const hull=e.actorShape(target),hit=e.attackShape(target,hull,true).parts[0];
  near(hit.radius,(hull.radius+.12)*1.2);
  near(hit.low,hull.footZ);
});

test('the melee clock records prepare, exact strike timing and recovery from the actual cast',()=>{
  const f=fixture('S00',{targetAt:.9});
  assert.equal(f.e.fire('S00',0,.4),true);
  for(let i=0;i<15;i++)f.e.tick(f.e.simulationStep);
  const actions=f.events.filter(e=>e.type==='actorAction').map(e=>e.action);
  assert.deepEqual(actions.map(a=>a.phase),['prepare','contact','recovery']);
  assert.equal(actions[1].elapsed,.075);
  assert.equal(actions[1].stroke,0);
  assert.equal(f.e.worldBodies.motionState(f.owner).action.phase,'recovery');
});

test('Hwigyeom plays the authored contact pose from real skill receipts and saved HPX time',async()=>{
  const manifest=JSON.parse(await readFile(new URL('../assets/characters3d/manifest.json',import.meta.url),'utf8'));
  const geometry=manifest.hwigyeom.geometry;
  const projection={forward:(x,y)=>({x,y})};
  const choose=(f,actors)=>{
    const hpx=f.e.worldBodies.motionState(f.owner);
    return actors.player(f.owner,'hwigyeom',projection,hpx.time,false,f.owner.id,null,112.5,
      {hpx,yaw:0,atWorld:f.e.actorWorld(f.owner),flight:f.b.projectiles.find(p=>p.owner===f.owner.id)});
  };
  for(const [skill,expected] of [
    ['S00','Slash'],['S02','Slash'],['S03','Slash'],['S05','Spin'],['S07','BackSlash'],['S08','Guard'],
    ['S01','Rush'],['S04','Dive'],['S06','Rush'],['S13','Rush'],['S15','Rush'],
    ['S09','Wave'],['S10','Wave'],['S11','Wave'],['S12','Wave'],['S14','Wave'],
  ]){
    const f=fixture(skill,{targetAt:skill==='S01'?2.6:.9,passive:0});
    const actors=new ActorMotion(manifest),seen=new Set();
    assert.equal(f.e.fire(skill,0,.58,false,undefined,skill==='S04'?32:12),true,skill);
    for(let i=0;i<85;i++){
      if(skill==='S04'&&i===2)assert.equal(f.e.manualDive(),true);
      f.e.tick(f.e.simulationStep);
      const subject=choose(f,actors);
      seen.add(subject.clip);
      if(skill==='S00'&&i===2){
        const resumed=fixture(skill,{saved:JSON.parse(JSON.stringify(f.b))});
        const again=choose(resumed,new ActorMotion(manifest));
        assert.equal(subject.clip,'Slash');
        assert.equal(again.clip,subject.clip);
        near(again.phase,subject.phase);
        near(subject.phase,geometry.sockets.markers.Slash.phase,0.18);
      }
    }
    assert.ok(seen.has(expected),`${skill} expected ${expected}; saw ${[...seen].join(', ')}`);
  }
});

test('the actual S04 dive lands with the common support impulse and its paid attack',()=>{
  const f=fixture('S04',{targetAt:2.2,passive:0}),dt=f.e.simulationStep;
  const focus=f.owner.focus,impacts=[];
  f.e.worldBodyImpact=(u,hit)=>{if(u===f.owner&&hit.supporting)impacts.push(u.hpx.motion.impact);};
  assert.equal(f.e.fire('S04',0,.58,false,undefined,32),true);
  const cost=f.b.cast.cost;
  assert.ok(cost>0);
  for(let i=0;i<80&&f.b.projectiles.length;i++){
    if(i===2)assert.equal(f.e.manualDive(),true);
    f.e.tick(dt);
  }
  assert.equal(f.b.projectiles.length,0);
  assert.equal(f.owner.focus,focus-cost);
  assert.equal(impacts.length,1);
  const [hit]=impacts;
  assert.equal(hit.cause.skill,'S04');
  assert.ok(hit.impulse>0&&hit.tangentEnergyLoss>0);
  assert.equal(f.owner.hpx.motion.land.sequence,hit.sequence);
  assert.equal(f.events.filter(event=>event.name==='worldLanding').length,1);
});

test('Hwigyeom displays the strike marker on the actual melee and combo contact ticks',async()=>{
  const manifest=JSON.parse(await readFile(new URL('../assets/characters3d/manifest.json',import.meta.url),'utf8'));
  const bytes=await readFile(new URL('../assets/characters3d/hwigyeom.glb',import.meta.url));
  const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register(()=>({name:'HPXGeometryOnly',loadTexture:()=>Promise.resolve(new THREE.Texture())}))
    .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const originalFetch=globalThis.fetch;
  let library;
  try{
    globalThis.fetch=async()=>new Response(JSON.stringify(manifest));
    library=await loadWorldActors(new URL('https://fixture.invalid/'),null,[]);
  }finally{globalThis.fetch=originalFetch;}
  const projection={forward:(x,y)=>({x,y})};
  const tip=entry=>entry.rig.getObjectByName('SwordTip').getWorldPosition(new THREE.Vector3());
  for(const [skill,count] of [['S00',1],['S05',1],['S07',3]]){
    const f=fixture(skill,{targetAt:.9,passive:0});
    const actors=library.create(new THREE.Group(),{},projection);
    actors.models.set('hwigyeom',{...model,clips:new Map(model.animations.map(clip=>[clip.name,clip]))});
    const live=actors.createEntry(f.owner,'hwigyeom');
    const exact=actors.createEntry({id:'exact'},'hwigyeom');
    const opening=skill==='S00'?'Idle':'Draw';
    actors.setPose(live,{clip:opening,phase:skill==='S00'?0:1,active:true},0);
    assert.ok(f.e.fire(skill,0,.58));
    const contacts=new Set();
    for(let frame=0;frame<24;frame++){
      const hpx=f.e.worldBodies.motionState(f.owner);
      const time=frame*f.e.simulationStep;
      const subject=actors.player(f.owner,'hwigyeom',projection,time,false,f.owner.id,null,112.5,
        {hpx,yaw:0,atWorld:f.e.actorWorld(f.owner)});
      actors.setPose(live,subject,time);
      if(skill==='S00'&&subject.swordWindup>0&&subject.swordWindup<.64)assert.equal(live.sample.clip,'Draw');
      if(hpx.action?.phase==='contact'&&!contacts.has(hpx.action.stroke)){
        contacts.add(hpx.action.stroke);
        const marker=manifest.hwigyeom.geometry.sockets.markers[subject.clip].phase;
        near(subject.phase,marker,1e-6);
        actors.setPose(exact,{clip:subject.clip,phase:marker,swordDeadline:0,active:true},time);
        assert.ok(tip(live).distanceTo(tip(exact))<1e-6,'no displayed blend remains on a contact tick');
      }
      f.e.tick(f.e.simulationStep);
    }
    assert.equal(contacts.size,count);
    actors.dispose();
  }
});

test('sword waves use the same flight origin for forecast, projectiles and the blade release receipt',()=>{
  for(const pitch of [-20,6,32]){
    const f=fixture('S09',{targetAt:4,passive:0});
    f.owner.partyKind='hwigyeom';
    const {e,owner}=f,s=C.SKILLS.S09,angle=37,power=.58;
    const expected=e.projectileOrigin(owner,s,angle,power,pitch).xyz;
    const prediction=e.predict(owner,s,angle,power,f.target,true,false,pitch);
    assert.ok(e.fire(s.id,angle,power,false,undefined,pitch));
    const projectile=f.b.projectiles[0],release=e.worldBodies.motionState(owner).action.swordRelease;
    const event=f.events.find(entry=>entry.name==='worldSkillShape'&&JSON.parse(entry.text).kind==='bladeRelease');
    assert.ok(event);
    const glint=JSON.parse(event.text);
    const foot=e.actorWorld(owner),marker=actorIdentity(owner).geometry.sockets.markers.Wave;
    const flat=Math.hypot(glint.axis.x,glint.axis.y);
    const x=glint.axis.x/flat,y=glint.axis.y/flat;
    for(const socket of ['heel','edge','tip']){
      const [side,up,forward]=marker[socket];
      near(glint[socket].x,foot.x+forward*x+side*y);
      near(glint[socket].y,foot.y+forward*y-side*x);
      near(glint[socket].z,foot.z+up);
    }
    for(const [key,velocity] of [['x','vx'],['y','vy'],['z','vz']]){
      near(prediction.points[0].xyz[key],expected[key]);
      near(projectile.launchXYZ[key],expected[key]);
      near(glint.at[key],expected[key]);
      near(release.origin[key],expected[key]);
      near(glint.axis[key],projectile.xyz[velocity]/Math.hypot(projectile.xyz.vx,projectile.xyz.vy,projectile.xyz.vz));
    }
    assert.notDeepEqual(glint.edge,glint.at);
  }
});

test('an observed A1 warning keeps its saved footprint and resolves through native HPX',async()=>{
  vm.runInThisContext(await readFile('shared/runtime/world.js','utf8'));
  for(const skill of ['HSH02','HWD02']){
    const f=fixture('A01',{passive:0}),{b,e,owner:hero,target:caster}=f;
    b.honroMonsterEffectsRevision=1;
    Object.assign(caster,{honroMonsterEffectSkill:skill,loadout:[skill],focus:1000,maxFocus:1000});
    Object.assign(b,{active:caster.id,side:1,phase:'enemy'});
    assert.equal(enemyEffects.prepareEnemyEffect(e,caster,skill,hero,0,.5),true);
    const warning=JSON.parse(JSON.stringify(caster.enemyEffectCast));
    assert.ok(warning.impact.xyz);
    const resumed=fixture('A01',{saved:JSON.parse(JSON.stringify(b))});
    assert.deepEqual(resumed.target.enemyEffectCast,warning);
    Object.assign(b,{active:hero.id,side:0,phase:'aim'});
    hero.acted=false;
    assert.equal(e.observeEnemyEffectWarning(caster.id,warning.serial),true);
    e.wait();e.finishAction(true);
    assert.equal(caster.enemyEffectCast.responded,true);
    hero.shield=0; // Explicit unshielded hit fixture, not a natural battle claim.
    const hp=hero.hp,start=e.actorWorld(hero);
    b.teamEnds[0]=warning.createdTeamEnd+1;
    Object.assign(b,{active:caster.id,side:1,phase:'enemy'});caster.acted=false;
    assert.equal(enemyEffects.resolveEnemyEffect(e,caster),true);
    assert.ok(hero.hp<hp,skill+' damage');
    assert.equal(caster.enemyEffectCast,undefined);
    assert.equal(hero.enemyPush,undefined);
    assert.deepEqual(e.actorWorld(hero),start,'the hit changes momentum, not position');
    const impulse=e.worldBodies.motionState(hero).impulse;
    assert.equal(impulse?.skill,skill);
    assert.ok(Math.hypot(impulse.vector.x,impulse.vector.y,impulse.vector.z)>0);
    for(let i=0;i<30;i++)e.worldBodies.advance(1/30);
    assert.ok(Math.hypot(e.actorWorld(hero).x-start.x,e.actorWorld(hero).y-start.y)>.01,skill+' physical response');
    if(skill==='HSH02')assert.equal(hero.enemySoftBind?.factor,.55);
    const after=hero.hp;
    assert.equal(enemyEffects.resolveEnemyEffect(e,caster),false);
    assert.equal(hero.hp,after,'a resolved warning cannot repeat');
  }
});


test('Damheo uses the same authored socket for forecast and committed HPX launches',async()=>{
  const manifest=JSON.parse(await readFile(new URL('../assets/characters3d/manifest.json',import.meta.url),'utf8'));
  for(const [id,clip] of [['M01','WaveCast'],['M02','GourdThrow'],['M03','WaveCast'],['M07','StakeThrow'],['M99','StakeThrow']]){
    const f=fixture(id,{partyKind:'damheo',passive:0});
    const {e,owner}=f,angle=13,power=.52,pitch=15;
    const origin=e.projectileOrigin(owner,C.SKILLS[id],angle,power,pitch).xyz;
    const foot=e.actorWorld(owner),r=-angle*Math.PI/180;
    const cast=manifest.damheo.geometry.sockets.casts[clip];
    // Staff gestures launch at the lifted fork. The other casts use
    // their original authored release markers.
    const [sx,sy,sz]=manifest.damheo.geometry.sockets.stowed.staffFork;
    const [side,up,forward]=clip==='WaveCast'?[sx,sy+.08,sz+.18]:cast.origin;
    near(origin.x,foot.x+Math.cos(r)*forward+Math.sin(r)*side);
    near(origin.y,foot.y+Math.sin(r)*forward-Math.cos(r)*side);
    near(origin.z,foot.z+up);
    assert.equal(e.fire(id,angle,power,false,undefined,pitch),true,id);
    const launch=f.events.find(event=>event.type==='topviewActorLaunch');
    assert.equal(launch.skill,id);
    near(launch.projectile.x,origin.x);
    near(launch.projectile.y,origin.y);
    near(launch.projectile.z,origin.z);
    const recorded=new ActorMotion(manifest),scene={lastEngine:e};
    recorded.recordMotion(scene,launch);
    const motion=recorded.signalledMotion(recorded.motions.get(scene),owner,manifest.damheo.motion.clips,0);
    assert.equal(motion.name,clip);
    assert.equal(motion.phase,cast.phase);
    assert.equal(motion.castContact,true);
  }
});

for(const [kind,skill] of [['damheo','M01'],['sodan','O01']]){
  test(`${kind} plays shipped HPX jump, fall, landing and stagger without moving the body`,async()=>{
    const manifest=JSON.parse(await readFile(new URL('../assets/characters3d/manifest.json',import.meta.url),'utf8'));
    const bytes=await readFile(new URL(`../assets/characters3d/${kind}.glb`,import.meta.url));
    const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      .register(()=>({name:'TestTextures',loadTexture:()=>Promise.resolve(new THREE.Texture())}))
      .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
    const fetchBefore=globalThis.fetch;
    let library;
    try{
      globalThis.fetch=async()=>new Response(JSON.stringify(manifest));
      library=await loadWorldActors(new URL('https://fixture.invalid/'),null,[]);
    }finally{globalThis.fetch=fetchBefore;}
    const projection={forward:(x,y)=>({x,y})};
    const actors=library.create(new THREE.Group(),{},projection);
    actors.models.set(kind,{...model,clips:new Map(model.animations.map(clip=>[clip.name,clip]))});
    const f=fixture(skill,{partyKind:kind,passive:0}),{e,owner}=f;
    const entry=actors.createEntry(owner,kind),seen=new Set();
    assert.ok(e.worldBodies.jump(owner));
    for(let i=0;i<105;i++){
      if(i===64)e.worldBodies.impulse(owner,{x:80,y:16,z:0},{owner:'target',skill:'A05',shot:1});
      e.worldBodies.advance(1/30);
      const hpx=e.worldBodies.motionState(owner),atWorld=e.actorWorld(owner),time=hpx.time;
      const snapshot=JSON.stringify(owner.hpx);
      const subject=actors.player(owner,kind,projection,time,false,owner.id,null,112.5,{hpx,atWorld,yaw:0});
      actors.setPose(entry,subject,time);
      seen.add(entry.sample.clip);
      assert.equal(JSON.stringify(owner.hpx),snapshot);
    }
    for(const clip of ['JumpStart','AirLoop','Fall','LandSoft','Stagger']){
      assert.ok(seen.has(clip),`${clip} missing from ${[...seen]}`);
    }
    actors.dispose();
  });
}

test('Sodan fires 혼행 (bell), curse, summon, ward and bell casts from the shipped sockets',async()=>{
  const manifest=JSON.parse(await readFile(new URL('../assets/characters3d/manifest.json',import.meta.url),'utf8'));
  const {casts}=manifest.sodan.geometry.sockets;
  for(const [id,clip] of [['O01','BellRite'],['O06','Curse'],['O11','Summon'],['O13','Ward'],['O16','BellRite']]){
    const f=fixture(id,{partyKind:'sodan',passive:0});
    const {e,owner}=f,angle=22,power=.64,pitch=18;
    const predicted=e.projectileOrigin(owner,C.SKILLS[id],angle,power,pitch).xyz;
    const foot=e.actorWorld(owner),r=-angle*Math.PI/180,{origin,phase}=casts[clip];
    const [side,up,forward]=origin;
    near(predicted.x,foot.x+Math.cos(r)*forward+Math.sin(r)*side);
    near(predicted.y,foot.y+Math.sin(r)*forward-Math.cos(r)*side);
    // Tools held below the launch band leave from the band (2026-12-18).
    near(predicted.z,foot.z+Math.min(launchBand.max,Math.max(launchBand.min,up)));
    assert.ok(e.fire(id,angle,power,false,undefined,pitch),id);
    const release=f.events.find(event=>event.type==='topviewActorLaunch');
    assert.equal(release.skill,id);
    for(const axis of ['x','y','z'])near(release.projectile[axis],predicted[axis]);
    assert.equal(e.worldBodies.motionState(owner).action.skill,id);
    const view=new ActorMotion(manifest),scene={lastEngine:e};
    view.recordMotion(scene,release);
    const signal=view.signalledMotion(view.motions.get(scene),owner,manifest.sodan.clips,0);
    assert.deepEqual([signal.name,signal.phase,signal.castContact],[clip,phase,true]);
  }
  const boss={id:'boss',cls:'occultist',side:1,h:72,anim:1};
  const party={id:'p-occultist',cls:'occultist',side:0};
  assert.equal(actorIdentity(boss,10),actorIdentity(party,10));
  const scene={lastEngine:{b:{honroStage:10},unit:()=>boss}};
  const view=new ActorMotion(manifest);
  view.recordMotion(scene,{type:'topviewActorLaunch',id:'boss',skill:'LO08',angle:0});
  const signal=view.signalledMotion(view.motions.get(scene),boss,manifest.sodan.clips,0);
  assert.deepEqual([signal.name,signal.phase],['Curse',casts.Curse.phase]);
});

async function presentationFixture(t,kind='seolo',skillId='A01'){
  const bytes=await readFile(new URL(`../assets/characters3d/${kind}.glb`,import.meta.url));
  const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register(()=>({name:'TestTextures',loadTexture:()=>Promise.resolve(new THREE.Texture())}))
    .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const manifest=JSON.parse(await readFile(new URL('../assets/characters3d/manifest.json',import.meta.url),'utf8'));
  const saved=globalThis.fetch;
  let library;
  try{
    globalThis.fetch=async()=>new Response(JSON.stringify(manifest));
    library=await loadWorldActors(new URL('https://fixture.invalid/'),null,[]);
  }finally{globalThis.fetch=saved;}
  const actors=library.create(new THREE.Group(),{scale:112.5},{forward:(x,y)=>({x,y})});
  t.after(()=>actors.dispose());
  actors.models.set(kind,{...model,clips:new Map(model.animations.map(clip=>[clip.name,clip]))});
  const {e,b,owner,events}=fixture(skillId,{partyKind:kind,passive:0});
  b.units=[owner];b.phase='aim';
  e.worldBodies.get(owner);
  let aiming=false;
  const skill=C.SKILLS[skillId],scene={motionAlpha:0,aimMode:()=>aiming,reducedMotion:{matches:true}},step=e.simulationStep;
  const sample=(time,alpha,aim=false,power)=>{
    aiming=aim;
    scene.motionAlpha=alpha;
    actors.update(e,step/2,power!==undefined,time,scene,null,null,{skill,power:power??0});
    const entry=actors.entries.get(owner.id),head=entry.rig.getObjectByName('head');
    return {x:entry.root.position.x,clip:entry.sample.clip,phase:entry.sample.phase,
      time:entry.sample.presentationTime,head:entry.root.worldToLocal(head.getWorldPosition(new THREE.Vector3()))};
  };
  return {sample,e,owner,step,actors,events};
}

test('the native actor samples root and gait between 30 Hz HPX steps at 60 Hz',async t=>{
  const {sample,e,owner,step}=await presentationFixture(t);
  sample(0,0);
  for(let i=1;i<=26;i++){
    e.walkVector(owner,1,0,step);
    e.tick(step);
    if(i<26){sample(i*step,0);sample(i*step+step/2,.5);}
  }
  const raw=JSON.stringify(owner.hpx);
  const left=sample(26*step,0),half=sample(26*step+step/2,.5),repeat=sample(26*step+step/2,.5);
  const right=e.actorWorld(owner).x;
  assert.ok(left.x<half.x&&half.x<right,`display root ${left.x} → ${half.x} with HPX at ${right}`);
  near(half.x,(left.x+right)/2,1e-7);
  assert.equal(half.clip,left.clip);
  assert.notEqual(half.phase,left.phase);
  assert.ok(left.head.distanceTo(half.head)>1e-5);
  assert.deepEqual(half,repeat);
  assert.equal(JSON.stringify(owner.hpx),raw);
});

test('entering and cancelling aim preserves the physical interval and authoritative arrow origin',async t=>{
  const {sample,e,owner,step,actors}=await presentationFixture(t);
  sample(0,0);
  for(let i=1;i<=26;i++){
    e.walkVector(owner,1,0,step);
    e.tick(step);
    if(i<26)sample(i*step,.5);
  }
  const at=e.actorWorld(owner).x;
  const before=sample(26*step,.25),aim=sample(26.25*step,.5,true,.6);
  const launch=e.seoloLaunchState(owner,C.SKILLS.A01,owner.angle,.6);
  // The held arrow follows the real draw; the guide/shot keep the full-draw nock (2026-12-19).
  const drawn=e.seoloLaunchState(owner,C.SKILLS.A01,owner.angle,.6,0,{nockDraw:.6});
  const entry=actors.entries.get(owner.id);
  const tip=entry.rig.getObjectByName('SeoloArrowTip').getWorldPosition(new THREE.Vector3());
  assert.ok(tip.distanceTo(seoloLaunchAnchor(drawn).tip)<.001,'the drawn arrow follows the displayed draw');
  const after=sample(26.5*step,.75);
  assert.ok(before.x<aim.x&&aim.x<after.x&&after.x<at,
    `display root ${before.x.toFixed(4)} → ${aim.x.toFixed(4)} → ${after.x.toFixed(4)} (HPX ${at.toFixed(4)})`);
  assert.ok(before.time<aim.time&&aim.time<after.time);
  assert.deepEqual(sample(26.5*step,0),after,'discarding the accumulator during a pause cannot rewind the actor');
  assert.ok(e.fire('A01',owner.angle,.6));
  assert.deepEqual(e.b.projectiles.find(p=>p.owner===owner.id).launchXYZ,launch.xyz);
});

test('a moving sword wave preserves its exact release socket on the interpolated actor',async t=>{
  const {sample,e,owner,step,actors,events}=await presentationFixture(t,'hwigyeom','S09');
  sample(0,0);
  for(let i=1;i<=26;i++){
    e.walkVector(owner,1,0,step);
    e.tick(step);
    if(i<26)sample(i*step,.5);
  }
  const before=sample(26*step,.25);
  assert.ok(e.fire('S09',0,.6,false,undefined,6));
  const flame=events.find(event=>event.name==='worldSkillShape'&&JSON.parse(event.text).kind==='bladeRelease');
  const {tip:expected}=JSON.parse(flame.text);
  const release=sample(26.25*step,.5);
  const entry=actors.entries.get(owner.id);
  const tip=entry.rig.getObjectByName('SwordTip').getWorldPosition(new THREE.Vector3());
  assert.ok(before.x<release.x&&release.x<e.actorWorld(owner).x);
  const gap=tip.distanceTo(new THREE.Vector3(expected.x,expected.z,expected.y));
  assert.ok(gap<.001,`the rendered blade missed its real release socket by ${gap.toFixed(4)} m`);
});

test('physical poses advance between successive HPX ticks after a real jump',async t=>{
  const {sample,e,owner,step}=await presentationFixture(t);
  sample(0,0);
  assert.ok(e.worldBodies.jump(owner));
  for(let i=1;i<=3;i++)e.tick(step);
  const before=sample(3*step,0),half=sample(3.5*step,.5);
  assert.equal(before.clip,'JumpStart');
  assert.equal(half.clip,before.clip);
  assert.ok(before.phase<half.phase,`JumpStart phase ${before.phase.toFixed(4)} → ${half.phase.toFixed(4)}`);
  assert.ok(before.head.distanceTo(half.head)>1e-5);
  assert.deepEqual(sample(3.5*step,.5),half);
  const advanced=new Set();
  for(let i=4;i<60&&!advanced.has('LandSoft');i++){
    e.tick(step);
    const left=sample(i*step,0),mid=sample((i+.5)*step,.5);
    if(left.clip===mid.clip&&mid.phase>left.phase)advanced.add(mid.clip);
  }
  assert.ok(advanced.has('Fall')&&advanced.has('LandSoft'),[...advanced].join(', '));
});

test('an allied tick that advances HPX directly captures the matching previous body position',async()=>{
  const {e,owner,b,target}=fixture('A01',{passive:0});
  const scope={HONRO_CORE:C,HonroWorld:{},HonroProgression:{recordHeal(){},shieldAdded(){}}};
  vm.runInNewContext(await readFile('shared/runtime/allies.js','utf8'),scope);
  target.side=2;target.fixed=true;target.honroAlly=true;target.allyRole='healer';
  Object.assign(b,{phase:'ally',honroCounters:{allyActions:0},
    honroState:{combatLog:[],allyQueue:{ids:[target.id],index:0,returnActive:owner.id,phase:'begin',elapsed:0}}});
  e.worldBodies.get(owner);
  scope.HonroAllies.attach({event(){}},e);
  const history=motionPresentation(e);
  const before=e.actorWorld(owner);
  e.tick(e.simulationStep);
  const previous=history.get(owner),current=e.worldBodies.motionState(owner);
  assert.equal(previous?.tick,current.tick-1);
  near(previous.x,before.x);
  near(previous.time,current.time-e.simulationStep);
});

test('rush-driven carried bodies interpolate without being reintroduced to the HPX solver',()=>{
  const {e,target}=fixture('S15',{passive:0});
  const body=e.worldBodies.get(target),before={...body.position};
  const history=motionPresentation(e),step=e.simulationStep;
  const grab={id:'carry',carry:[target.id],xyz:{...before,vx:2,vy:0,vz:0}};
  target.carriedBy=grab.id;
  e.worldBodies.advance(step);
  assert.equal(e.worldBodies.motionState(target),null);
  grab.xyz.x+=.1-(target.r+24)/e.combat3d.scale;
  e.moveCarried(grab);
  const hpx=e.worldBodies.motionState(target,{},{showCarried:true}),after=e.actorWorld(target);
  assert.equal(hpx.carried,true);
  const middle=sampleMotionInterval(history.get(target),after,hpx,.5,
    {interpolated:{},interpolatedVelocity:{}});
  near(middle.position.x,(before.x+after.x)/2);
  near(middle.time,step/2);
  near(after.x-before.x,.1);
});

test('a slow display cannot skip an HPX run stop or turn while physical time is still in it',async()=>{
  const manifest=JSON.parse(await readFile(new URL('../assets/characters3d/manifest.json',import.meta.url),'utf8'));
  const motion=new ActorMotion(manifest),{clips,locomotion}=manifest.seolo;
  const state={clip:'Run',walkPhase:.86,seconds:1,facing:0};
  const hpx={time:1.03};
  const stop=motion.groundedPose({},state,locomotion,clips,'idle',null,10,0,{hpx},0);
  assert.match(stop.clip,/^RunStop/);
  hpx.time+=.10;
  const next=motion.groundedPose({},state,locomotion,clips,'idle',null,10.52,0,{hpx},0);
  assert.equal(next.clip,stop.clip);
  near(next.phase,.1/clips[stop.clip]);
  assert.equal(next.visualYaw,0);

  const turning={clip:'Idle',seconds:hpx.time,at:hpx.time,facing:0};
  const turn=motion.groundedPose({},turning,locomotion,clips,'idle',null,11,0,{hpx},Math.PI/2);
  assert.equal(turn.clip,'TurnRight');
  hpx.time+=.10;
  const stillTurning=motion.groundedPose({},turning,locomotion,clips,'idle',null,11.52,0,{hpx},Math.PI/2);
  assert.equal(stillTurning.clip,turn.clip);
  near(stillTurning.phase,.1/clips[turn.clip]);
  assert.ok(stillTurning.visualYaw>0&&stillTurning.visualYaw<Math.PI/2);
});

test('someone the story walks through a talk takes steps while the battle clock stands still',async()=>{
  const {e,owner,target}=fixture('A01',{passive:0});
  const at=u=>e.worldBodies.get(u).position,here={...at(owner)};
  e.placeWorldActor(owner,{xyz:{...here,x:here.x+.4},afoot:true});
  near(e.worldBodies.motionState(owner).stroll,.4);
  e.placeWorldActor(owner,{xyz:here},true);
  near(e.worldBodies.motionState(owner).stroll,.4);
  assert.equal(e.worldBodies.motionState(target)?.stroll??0,0);

  const manifest=JSON.parse(await readFile(new URL('../assets/characters3d/manifest.json',import.meta.url),'utf8'));
  const motion=new ActorMotion(manifest),projection={forward:(x,y)=>({x,y})};
  const hpx={time:3,tick:90,ground:{},gait:0,velocity:xyz(0,0,0),locomoting:false},u={id:'walker',side:2,tvHeading:{x:0,y:1}};
  const talk=(seconds,gait,strolling)=>motion.player(u,'seolo',projection,0,false,null,null,112.5,{hpx,time:3,clock:3+seconds,gait,strolling,yaw:0});
  assert.equal(talk(0,0,false).clip,'Idle');
  const clips=[];
  for(let i=1;i<=30;i++)clips.push(talk(i*.05,i*.05*1.7,true).clip);
  assert.equal(clips[0],'Start');
  assert.equal(clips.at(-1),'Walk');
  // She comes to rest and breathes on, still under the same card.
  assert.match(talk(1.6,30*.05*1.7,false).clip,/^Stop/);
  const rest=[2.6,2.9].map(t=>talk(t,30*.05*1.7,false));
  assert.deepEqual(rest.map(r=>r.clip),['Idle','Idle']);
  assert.notEqual(rest[0].phase,rest[1].phase);

  const beast={id:'beast',side:1,tvHeading:{x:0,y:1}},walk=strolling=>motion.creature(beast,'warden',projection,0,null,null,{hpx,time:3,clock:3,gait:.35,strolling});
  assert.equal(walk(false).clip,'Idle');
  assert.equal(walk(true).clip,'Walk');
});

test('the four authored gaits cross a shared strike and keep cadence tied to paid HPX travel',async()=>{
  const manifest=JSON.parse(await readFile(new URL('../assets/characters3d/manifest.json',import.meta.url),'utf8'));
  const projection={forward:(x,y)=>({x,y})};
  for(const [kind,skill] of [['seolo','A01'],['damheo','M01'],['hwigyeom','S00'],['sodan','O01']]){
    const f=fixture(skill,{partyKind:kind,passive:0}),{e,owner}=f;
    const profile=C.defaults().heroes[owner.cls];
    profile.xp=C.xpAtLevel(16);
    C.applyHero(owner,profile,true);
    const motion=new ActorMotion(manifest),seen=new Set(),authored=manifest[kind].locomotion;
    e.worldBodies.advance(1/30);
    const first=e.worldBodies.motionState(owner);
    const clock=()=>e.worldBodies.motionState(owner);
    const frame=hpx=>motion.player(owner,kind,projection,hpx.time,false,owner.id,null,112.5,
      {hpx,atWorld:e.actorWorld(owner),yaw:Math.PI/2});
    let subject=frame(first),prev=first.gait,running=0,returnedToWalk=false;
    for(let tick=0;tick<140;tick++){
      if(tick===52)owner.walkSpeed*=.45;
      if(tick<88)e.walkVector(owner,1,0,1/30);
      e.worldBodies.advance(1/30);
      const hp=clock(),travel=hp.gait-prev,saved=JSON.stringify(owner.hpx);
      const next=frame(hp);
      seen.add(next.clip);
      assert.equal(JSON.stringify(owner.hpx),saved,'presentation cannot adjust HPX');
      if(subject.clip==='Run'&&next.clip==='Run'&&travel>1e-6){
        const advance=(next.phase-subject.phase+1)%1;
        near(advance*authored.run.strideM,travel,1e-6);
        const cadence=travel*30*120/authored.run.strideM;
        assert.ok(cadence<190,`${kind} ${cadence} steps/min`);
        running++;
      }
      if((subject.clip==='Walk'&&next.clip==='Run')||(subject.clip==='Run'&&next.clip==='Walk')){
        const on=Math.floor(subject.phase*2+.00001)/2+.5;
        const turn=(next.phase-on+1)%1;
        const stride=next.clip==='Run'?authored.run.strideM:authored.strideM;
        assert.ok(turn<=travel/stride+.000001,`${kind} changes at a shared strike`);
        if(next.clip==='Walk'&&tick<88)returnedToWalk=true;
      }
      subject=next;prev=hp.gait;
    }
    assert.ok(running>15,`${kind} never sustained Run`);
    assert.ok(returnedToWalk,`${kind} never downshifted on slower paid travel`);
    for(const name of ['Start','Walk','Run','Idle'])assert.ok(seen.has(name),`${kind} missing ${name}`);
    assert.ok([...seen].some(name=>name.startsWith('Stop')||name.startsWith('RunStop')));
  }
});

test('a displayed socket belongs only to the submitted preview and cast',()=>{
  for(const [partyKind,id] of [['sodan','O01'],['damheo','M04'],['hwigyeom','S09']]){
    const {e,b,owner}=fixture(id,{partyKind,passive:0}),skill=C.SKILLS[id];
    const angle=25,power=.75,pitch=10,foot=e.actorWorld(owner);
    const socket=xyz(.32,-.11,1.25);
    const presented={unit:owner.id,skill:id,foot,xyz:socket};
    const base=()=>e.projectileOrigin(owner,skill,angle,power,pitch).xyz;
    const normal=base();
    const guide=shown=>e.predict(owner,skill,angle,power,undefined,true,false,pitch,undefined,shown).points[0].xyz;
    assert.notDeepEqual(normal,socket);
    assert.deepEqual(guide(presented),socket);
    assert.deepEqual(guide({...presented,unit:'other'}),normal);
    assert.deepEqual(guide({...presented,skill:'other'}),normal);
    for(const axis of ['x','y','z'])assert.deepEqual(guide({...presented,foot:{...foot,[axis]:foot[axis]+1}}),normal);
    assert.deepEqual(guide(),normal);
    assert.deepEqual(base(),normal);
    assert.ok(e.fire(id,angle,power,false,undefined,pitch,undefined,presented));
    const shot=b.projectiles.find(p=>p.owner===owner.id);
    for(const k of ['x','y','z'])near(shot.xyz[k],socket[k]);
    assert.equal(e.castElevation,undefined);
    assert.equal(e.presentedLaunch,undefined);
  }
});
