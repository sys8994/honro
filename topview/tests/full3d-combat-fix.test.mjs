import assert from 'node:assert/strict';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {buildCore} from '../../game/engine/build.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {withWorldCombat} from '../src/world3d-combat.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {attackImpulse} from '../src/hpx-attacks.mjs';
import {worldAimPreview} from '../src/world3d-overlay.mjs';

const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};
const xyz=(x,y,z)=>({x,y,z});
const near=(a,b,epsilon=1e-6)=>assert.ok(Math.abs(a-b)<=epsilon,`${a} vs ${b}`);
const floor={id:'ground',kind:'ground',material:'grass',landable:true,points:[
  -90,-90,0,90,-90,0,-90,90,0,-90,90,0,90,-90,0,90,90,0]};
function fixture(id,{rank=1,targetAt=4,core=C}={}){
  const collision=buildWorldCollision({bounds:[-90,-90,90,90],collision:{version:1,surfaces:[floor]}});
  const scale=112.5,world={collision,scale,step:1/30,support:collision.support,
    toWorld:(x,y)=>xyz(x/scale,y/scale,0),toLegacy:p=>({x:p.x*scale,y:p.y*scale})};
  world.wrapEngine=(Base,core,terrain)=>withWorldCombat(Base,core,terrain,world);
  const Engine=spatialEngine(core,{legal:()=>true,nearest:()=>null},{},world),skill=core.SKILLS[id];
  const b=core.createBattle(1,core.defaults(),'practice');
  const owner=core.makeUnit(skill.cls,0,0,0,{id:'p-'+skill.cls,loadout:[id],ranks:{[id]:rank},
    focus:10000,maxFocus:10000,critChance:0});
  const target=core.makeUnit('mage',1,targetAt*scale,0,{id:'target',honroVariant:'human',role:'fire',
    hp:10000,maxHp:10000,armor:0,awake:true});
  owner.y=owner.h*.5;target.y=target.h*.5;
  Object.assign(b,{honroTopview:true,active:owner.id,side:0,phase:'aim',units:[owner,target],
    projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:core.makePhysics()});
  const events=[],e=new Engine(b,ev=>events.push(ev));
  e.random=()=>.99;
  return {e,b,owner,target,events};
}

test('hero direct and derived attacks apply exactly half to eligible allies',()=>{
  for(const side of [0,2])for(const family of ['root','followup','secondary','child']){
    const a=fixture('A01'),control=fixture('A01');
    for(const f of [a,control])Object.assign(f.target,{side,honroAlly:side===2});
    const projectile=f=>({id:12,owner:f.owner.id,side:0,attackSide:0,skill:'A01',shot:1,
      mode:'arrow',damageRoll:1,skillRank:1,damage:100,hit:[],vx:100,vy:0,
      ...(family==='root'?{}:{[family]:family==='echoSource'?'root':true})});
    control.e.friendlyFireMultiplier=()=>1;
    const before=a.target.hp,full=control.target.hp;
    control.e.hurt(control.target,100,control.owner.id,true,projectile(control));
    a.e.hurt(a.target,100,a.owner.id,true,projectile(a));
    near(before-a.target.hp,(full-control.target.hp)*.5);
    assert(before>a.target.hp,`${side} ${family} was still immune`);
  }
});

test('an actual friendly impact is included in the same forecast as enemy impacts',()=>{
  const {e,owner,target}=fixture('A01');target.side=0;
  const hp=target.hp,pred=e.predict(owner,C.SKILLS.A01,0,.6,undefined,true);
  assert(pred.affected.includes(target.id),'allied body was missing from the yellow forecast');
  assert.equal(target.hp,hp,'forecast modified the real ally');
  assert(e.fire('A01',0,.6));
  for(let i=0;i<400&&e.b.projectiles.length;i++)e.tick(1/30);
  assert(target.hp<hp,'forecast ally did not receive the actual attack');
});

test('real melee and area attacks can also hit an allied body',()=>{
  for(const id of ['S01','M14']){
    const {e,owner,target}=fixture(id,{targetAt:id==='M14'?6.08:.8});target.side=0;
    const before=target.hp;
    assert(e.fire(id,0,.7));
    for(let i=0;i<400&&(e.b.projectiles.length||e.b.phase==='flight');i++)e.tick(1/30);
    assert(target.hp<before,`${id} still ignored the allied body`);
  }
});

test('low focus preserves a red-warning trajectory without changing resources',()=>{
  const {e,owner}=fixture('A02');owner.focus=0;
  const scene={playerCanInput:()=>true,aimMode:()=>true};
  const skill=C.SKILLS.A02,input={skill,angle:e.active.angle,elevation:e.aimElevation(e.active,skill)?.angle,
    guidePower:e.active.lastPower??.6,charging:false,aiming:scene.aimMode()};
  const pred=worldAimPreview(scene,e,input);
  assert(pred.points.length>0);assert.equal(pred.insufficientFocus,true);assert.equal(owner.focus,0);
  owner.focus=10000;
  assert.equal(worldAimPreview(scene,e,input).insufficientFocus,false);
});

test('AP03 permits movement but rejects aim and a second attack',()=>{
  const {e,owner}=fixture('A01');owner.retreat=true;
  assert(e.canAct());assert.equal(e.canAim(),false);assert.equal(e.fire('A01',0,.6),false);
  assert(e.walkVector(owner,1,0,1/30)>0);
  assert.equal(worldAimPreview({playerCanInput:()=>true},e,{skill:C.SKILLS.A01,guidePower:.6,aiming:true,charging:false}),null);
});

test('floating healing text uses integer display without rounding actual HP',()=>{
  const {e,owner,events}=fixture('A01'),hp=owner.hp;
  e.fx('text',0,0,'#fff',12,'+28.88888889');
  assert.equal(events.at(-1).text,'+29');assert.equal(owner.hp,hp);
});
function finish({e,b}){
  for(let tick=0;tick<420&&b.projectiles.length;tick++)
    for(const p of [...b.projectiles])if(b.projectiles.includes(p))e.stepProjectile(p,1/30);
  assert.equal(b.projectiles.length,0);
}

test('every angular active uses the requested minimum, default and maximum in its actual launch velocity',()=>{
  const skills=Object.values(C.SKILLS).filter(s=>/^[AMSO]\d\d$/.test(s.id)&&!s.passive&&!s.enemyOnly);
  assert.equal(skills.length,64);
  const rows=[];
  for(const skill of skills){
    const initial=fixture(skill.id),limits=initial.e.aimElevation(initial.owner,skill);
    if(!limits){
      assert.equal(C.spatialPolicy(skill),null,skill.id+' omitted an angular flight');
      rows.push({id:skill.id,angular:false,mode:skill.mode});
      continue;
    }
    // 2026-12-13: directional sword arts pitch their slash band ±35° instead of a flight.
    if(C.meleeSkill(skill)){
      assert.deepEqual([limits.min,limits.default,limits.max],[-35,0,35],skill.id);
      const f=fixture(skill.id);
      assert.equal(f.e.fire(skill.id,0,.7,false,undefined,limits.max),true,skill.id);
      assert.equal((f.owner.meleeAction??f.owner.martialGuard)?.elevation,limits.max,skill.id);
      rows.push({id:skill.id,slash:true,min:limits.min,max:limits.max});
      continue;
    }
    assert.ok(limits.min<=-30&&limits.max>=40,skill.id);
    if(['A09','A11','A15'].includes(skill.id))assert.ok(limits.min<=-60&&limits.max>=80,skill.id);
    for(const angle of [limits.min,limits.default,limits.max]){
      const f=fixture(skill.id);
      f.e.setAimElevation(f.owner,skill,angle);
      assert.equal(f.e.aimElevation(f.owner,skill).angle,angle);
      assert.equal(f.e.fire(skill.id,0,.7,false,undefined,angle),true,skill.id);
      const roots=f.b.projectiles.filter(p=>p.owner===f.owner.id);
      const shot=roots[Math.floor(roots.length/2)];
      assert.ok(shot?.xyz,skill.id+' missing actual world flight');
      const pitch=Math.atan2(shot.xyz.vz,Math.hypot(shot.xyz.vx,shot.xyz.vy))*180/Math.PI;
      assert.ok(Math.abs(pitch-angle)<=1e-6,`${skill.id}: ${pitch} vs ${angle}`);
    }
    rows.push({id:skill.id,min:limits.min,default:limits.default,max:limits.max});
  }
  console.log('Angular registry and actual launch audit '+JSON.stringify(rows));
});

test('M11 actual gravity, first finite reflection, curved damage path and private forecast agree',()=>{
  const f=fixture('M11',{targetAt:2}),{e,b,owner}=f;
  const before=JSON.stringify(b),pred=e.predict(owner,C.SKILLS.M11,0,1,undefined,true,false,15);
  assert.equal(JSON.stringify(b),before);
  assert.equal(pred.spatialShape.kind,'ricochet');
  assert.equal(pred.spatialShape.reflections,1);
  assert.equal(pred.spatialShape.contacts.length,1);
  assert.ok(pred.spatialShape.terminalContact);
  assert.ok(pred.spatialShape.terminalContact.time>pred.spatialShape.contacts[0].time);
  const contact=pred.spatialShape.contacts[0];
  assert.ok(contact.normal.z>.99&&contact.incoming.z<0&&contact.outgoing.z>0);
  assert.ok(pred.spatialShape.outbound.length>20);
  const heights=pred.spatialShape.outbound.flatMap(segment=>segment.map(p=>p.z));
  assert.ok(Math.max(...heights)-Math.min(...heights)>.4);
  assert.equal(e.fire('M11',0,1,false,undefined,15),true);
  finish(f);
  const actual=JSON.parse(f.events.find(event=>event.name==='worldSkillShape').text);
  assert.deepEqual(actual,pred.spatialShape);
  assert.ok(f.target.hp<10000,'The actual curved or return path did not damage its target');
  assert.equal(actual.returning.length,1);
  for(const axis of ['x','y','z'])near(actual.returning[0][1][axis],actual.returnOrigin[axis],1e-8);
});

test('M11 minimum charge on ordinary ground resolves only after a bounce and second contact',()=>{
  const f=fixture('M11');
  assert.equal(f.e.fire('M11',0,0,false,undefined,40),true);
  finish(f);
  const shape=JSON.parse(f.events.find(event=>event.name==='worldSkillShape').text);
  assert.equal(shape.kind,'ricochet');assert.equal(shape.reflections,1);assert.ok(shape.terminalContact);
});

test('the existing arrow factor is applied exactly once at both authored launch speeds',()=>{
  for(const [skill,speed,expected] of [['A01',30,156.6],['A05',26,352.872]]){
    const impulse=attackImpulse({skill,attack:{skill,mode:skill==='A05'?'push':'arrow'},
      source:{velocity:xyz(speed,0,0)},unitAt:xyz(4,0,1),ownerAt:xyz(0,0,1),rank:1});
    near(impulse.x,expected);near(impulse.y,0);near(impulse.z,0);
  }
});

test('actual body strikes use the strike pose for radial attenuation without enlarging the existing reach',()=>{
  for(const rank of [1,8]){
    const f=fixture('S06',{rank,targetAt:.9}),events=[],poses=[];
    const resolved=f.e.resolvedHit.bind(f.e);
    f.e.onAttackImpulse=event=>events.push(event);
    f.e.resolvedHit=(target,owner,skill,direct,p,source,existence)=>{
      const actor=f.e.unit(owner);
      if(skill==='S06'&&direct&&p.body&&source?.xyz){
        const shared={skill,attack:p,source,unitAt:f.e.aimWorld(target),rank,reach:p.blast/112.5};
        const previous=attackImpulse({...shared,ownerAt:f.e.aimWorld(actor)});
        const atStrike=attackImpulse({...shared,ownerAt:f.e.aimWorld(actor,f.e.actorShape(actor,source.xyz))});
        poses.push({previous,atStrike});
      }
      return resolved(target,owner,skill,direct,p,source,existence);
    };
    // The fixture's launch speed (6.82 m/s, formerly power .6) on the 2026-12-13 rush profile.
    const power=(2.8+(9.5-2.8)*.6-2.8)/(C.spatialPolicy(C.SKILLS.S06).speedMax-2.8);
    assert.equal(f.e.fire('S06',0,power,false,undefined,15),true);
    finish(f);
    assert.ok(f.target.hp<10000);
    assert.equal(poses.length,1);
    assert.equal(poses[0].previous,null,'This fixture must exercise the previous substep COM');
    if(rank===1){
      assert.equal(poses[0].atStrike,null,'An envelope graze outside the true radius must remain zero');
      assert.equal(events.length,0);
    }else{
      assert.equal(events.length,1);
      for(const axis of ['x','y','z'])near(events[0].base[axis],poses[0].atStrike[axis]);
    }
  }
});

test('the actual A11 relic rebound hits a stationary actor and keeps that contact policy after resume',()=>{
  const f=fixture('A11',{rank:8,targetAt:4.030611831290221}),impulses=[];
  f.target.y=.34183016334274996*112.5+f.target.h*.5;
  f.owner.equipmentIds=['itm_se_05'];
  f.b.honroEquipmentRewardRevision=2;f.b.practiceCombat=true;
  f.e.onAttackImpulse=event=>impulses.push(event);
  assert.equal(f.e.fire('A11',0,.6,false,undefined,-20),true);
  const shot=f.b.projectiles[0];
  for(let tick=0;tick<60&&f.b.projectiles.includes(shot)&&!shot.equipment?.bounced;tick++)
    f.e.stepProjectile(shot,1/30);
  assert.equal(shot.equipment.bounced,true);
  assert.equal(f.target.hp,10000,'The actor must be hit by the rebound, not the first drop');
  assert.equal(f.e.policyFor(shot).stopper,1);
  assert.equal(f.e.policyFor(shot).hit,'contact');
  const restored=JSON.parse(JSON.stringify(f.b)),resumed=new f.e.constructor(restored),receipts=[];
  resumed.onAttackImpulse=event=>receipts.push(event);
  finish(f);finish({e:resumed,b:restored});
  assert.ok(f.target.hp<10000);
  assert.equal(impulses.length,1);
  assert.equal(resumed.unit(f.target.id).hp,f.target.hp);
  assert.deepEqual(receipts,impulses);
});

test('M04 predicted footprint uses the same actual secondary range without changing its primary blast',()=>{
  for(const rank of [1,8]){
    const f=fixture('M04',{rank}),old=f.e.effective(C.SKILLS.M04,f.owner).radius;
    const pred=f.e.predict(f.owner,C.SKILLS.M04,0,.55,undefined,true,false,0);
    near(pred.radius,C.thunderGourdRadius(rank));
    near(pred.spatialImpact.blast.radius,old/112.5);
    assert.ok(pred.radius/112.5>pred.spatialImpact.blast.radius);
  }
});

test('every new stake footprint uses the same revisioned effect range as its actual installation',()=>{
  for(const id of ['M07','M08','M09','M10','M99'])for(const rank of [1,8]){
    const f=fixture(id,{rank});
    const pred=f.e.predict(f.owner,C.SKILLS[id],0,.55,undefined,true,false,15);
    const ranges=C.stakeRanges(f.e,{skill:id,rank,owner:f.owner.id,x:pred.x,y:pred.y,rangeRevision:2});
    near(pred.radius,ranges.effect);
    if(id==='M09')near(pred.radius,280);
  }
});


test('actual arrow hits use the shared damage contact once, including zero and amplified responses',()=>{
  for(const defense of [{form:0,qi:0,soul:0},{form:.25,qi:.4,soul:1.3},{form:2,qi:2,soul:2}]){
    const f=fixture('A01',{targetAt:2}),rows=[],contacts=[];
    f.target.existenceDefense=defense;
    f.owner.soulAffinityBonus=5;
    const receive=f.e.resolvedHit.bind(f.e);
    f.e.resolvedHit=(...args)=>{contacts.push(args[6]);return receive(...args);};
    f.e.onAttackImpulse=receipt=>rows.push(receipt);
    assert.equal(f.e.fire('A01',0,.6,false,undefined,0),true);
    finish(f);
    assert.equal(rows.length,1);
    assert.equal(contacts.length,1);
    const [row]=rows,[contact]=contacts;
    assert.deepEqual(row.attack,contact.attack);
    assert.deepEqual(row.defense,contact.defense);
    const coupling=row.attack.form*row.defense.form+row.attack.qi*row.defense.qi+row.attack.soul*row.defense.soul;
    near(row.coupling,coupling);
    for(const axis of ['x','y','z'])near(row.final[axis],row.base[axis]*coupling);
    console.log('Actual impulse contact '+JSON.stringify(row));
  }
});


test('an already-open core without new tuning exports reads its own actual captured effect data',()=>{
  const compatible={...C};
  delete compatible.eaterCaptureRadius;delete compatible.thunderGourdRadius;
  for(const id of ['O14','M04'])for(const rank of [1,8]){
    const f=fixture(id,{rank,core:compatible});
    const pred=f.e.predict(f.owner,compatible.SKILLS[id],0,.65,undefined,true,false,0);
    assert.ok(pred.radius>0,`${id} rank ${rank} lost its footprint`);
    const actual=fixture(id,{rank,core:compatible});
    actual.e.inspectWorldImpact=true;
    assert.equal(actual.e.fire(id,0,.65,false,undefined,0),true);
    finish(actual);
    const radius=id==='O14'?actual.b.units.find(u=>u.summonKind==='eater').eaterCaptureRadius:
      actual.e.lastWorldImpact.secondary.radius*112.5;
    near(pred.radius,radius);
  }
});

test('the protected pre-deploy core retains its effect ranges and runs the current M11 adapter',async()=>{
  const source=gunzipSync(await readFile(new URL('./fixtures/core.c88adff0f9d34480.mjs.gz',import.meta.url))).toString('utf8');
  const oldCore=vm.runInNewContext(source+'\nHONRO_CORE;',{structuredClone,performance,console});
  assert.equal(typeof oldCore.eaterCaptureRadius,'undefined');
  assert.equal(typeof oldCore.thunderGourdRadius,'undefined');
  for(const [id,rank,expected] of [['O14',1,215],['O14',8,320],['M04',1,260],['M04',8,330],['M09',1,55],['M09',8,55]]){
    const f=fixture(id,{rank,core:oldCore});
    const pred=f.e.predict(f.owner,oldCore.SKILLS[id],0,.65,undefined,true,false,0);
    near(pred.radius,expected);
  }
  assert.equal(oldCore.SPATIAL_GRAVITY,9.81);
  assert.equal(oldCore.spatialPolicy(oldCore.SKILLS.M11).gravity,9.81);
  const rebound=fixture('M11',{core:oldCore});
  const prediction=rebound.e.predict(rebound.owner,oldCore.SKILLS.M11,0,1,undefined,true,false,15);
  assert.equal(prediction.spatialShape.kind,'ricochet');
  assert.equal(prediction.spatialShape.reflections,1,'The current M11 adapter must use actual common gravity with a protected core');
});

test('an M11 cast resumes its sampled arc and snapshots a moved caster at the final contact',()=>{
  const f=fixture('M11');
  assert.equal(f.e.fire('M11',0,1,false,undefined,15),true);
  for(let tick=0;tick<5;tick++)f.e.stepProjectile(f.b.projectiles[0],1/30);
  const b=JSON.parse(JSON.stringify(f.b)),events=[];
  const resumed=new f.e.constructor(b,event=>events.push(event));
  finish(f);finish({e:resumed,b});
  const original=JSON.parse(f.events.find(event=>event.name==='worldSkillShape').text);
  const restored=JSON.parse(events.find(event=>event.name==='worldSkillShape').text);
  assert.deepEqual(restored,original);
  assert.equal(resumed.unit('target').hp,f.target.hp);
  const moved=fixture('M11');
  assert.equal(moved.e.fire('M11',0,1,false,undefined,15),true);
  moved.e.worldBodies.place(moved.owner,xyz(.8,0,0),true);
  finish(moved);
  const shape=JSON.parse(moved.events.find(event=>event.name==='worldSkillShape').text);
  near(shape.returnOrigin.x,original.returnOrigin.x+.8);
});


test('allied NPCs and actual summons cannot hurt player heroes; hero child attacks still can',()=>{
  for(const source of ['ally','summon','enthrall','echo','heroChild']){
    const {e,owner,target}=fixture('A01');target.side=0;
    if(source==='ally')Object.assign(owner,{honroAlly:true,side:2});
    if(source==='summon')Object.assign(owner,{summoned:true,summonKind:'lantern'});
    if(source==='enthrall')Object.assign(owner,{enthrall:{owner:target.id}});
    const p={skill:'A01',id:82,owner:owner.id,attackSide:0,damageRoll:1,skillRank:1,mode:'arrow',autonomous:true,child:true,...(source==='echo'?{echoSource:'summon'}:null)};
    const before=target.hp;
    e.hurt(target,100,owner.id,true,p);
    if(source==='heroChild')assert.ok(target.hp<before);else near(target.hp,before);
  }
});
test('SP03 HPX jump cost and SP01 blade speed apply each authored growth once',()=>{
  const a=fixture('S09'),b=fixture('S09');b.owner.ranks.SP01=8;
  near(b.e.worldLaunchModel(b.owner,C.SKILLS.S09).speedMax/a.e.worldLaunchModel(a.owner,C.SKILLS.S09).speedMax,1.32);
  near(a.e.worldBodies.jumpCost(a.owner),26.25);
  a.owner.ranks.SP03=3;near(a.e.worldBodies.jumpCost(a.owner),21);
  a.owner.ranks.SP03=8;near(a.e.worldBodies.jumpCost(a.owner),12.25);
});


test('A15 downward solid contact releases children outside the floor instead of deleting the cast',()=>{
  const {e,b,owner}=fixture('A15',{targetAt:40});
  assert(e.fire('A15',0,.5,false,undefined,-60));
  const root=b.projectiles.find(p=>p.worldArrow==='split');
  assert(root);
  for(let i=0;i<60&&b.projectiles.includes(root);i++)e.stepProjectile(root,1/30);
  const children=b.projectiles.filter(p=>p.worldArrow==='seek');
  assert.equal(children.length,7);
  for(const p of children)assert(p.xyz.z>0&&Number.isFinite(p.xyz.vz));
});


test('A11 descending direct contact and ordinary ground near-miss can both deal single-target damage',()=>{
  for(const elevation of [43,-20]){
    const f=fixture('A11',{targetAt:40}),{e,b,owner,target}=f;
    const pred=e.predict(owner,C.SKILLS.A11,0,.6,undefined,true,true,elevation);
    assert(pred.footprint,'ground footprint missing');
    const at=pred.footprint.at;
    e.worldBodies.place(target,{x:at.x,y:at.y,z:at.z},true);
    assert(e.fire('A11',0,.6,false,undefined,elevation));finish(f);
    assert(target.hp<target.maxHp,'A11 did not damage the aimed actor');
  }
});


test('M11 damage and audio follow outbound and return wave fronts at 50m/s; resumed pulse never repeats a hit',()=>{
  const f=fixture('M11',{targetAt:5}),{e,b,owner,target,events}=f;
  assert(e.fire('M11',0,.6,false,undefined,0));
  const shot=b.projectiles[0],z=e.aimWorld(target).z,start=xyz(0,0,z),end=xyz(10,0,z);
  e.resolveWorldSkill(shot,{kind:'ricochet',width:.3,vertices:[start,end],outbound:[[start,end]],returning:[[end,start]],reflectionCount:1,reflections:1});
  const hp=target.hp;
  assert.equal(target.hp,hp);e.stepProjectile(shot,.04);assert.equal(target.hp,hp);
  e.stepProjectile(shot,.08);assert(target.hp<hp,'outbound front missed');
  assert(events.some(ev=>ev.type==='sound'&&ev.skillAudio?.phase==='hit'&&ev.skillAudio.skill==='M11'));
  const after=target.hp;
  const saved=JSON.parse(JSON.stringify(b));
  assert(saved?.projectiles[0].worldPulse,'pulse save invalid');
  const restored=new e.constructor(saved),rshot=restored.b.projectiles[0],rt=restored.unit(target.id);
  restored.stepProjectile(rshot,.08);assert.equal(rt.hp,after);
  restored.stepProjectile(rshot,.06);assert.equal(rt.hp,after);
  restored.stepProjectile(rshot,.08);assert(rt.hp<after,'return front missed');
  const final=rt.hp;restored.stepProjectile(rshot,.12);assert.equal(rt.hp,final);assert.equal(restored.b.projectiles.length,0);
});


test('gourd collision policy matches authored actor and terrain contacts',()=>{
  for(const id of ['M02','M04','M05','M06','M13']){
    const policy=C.spatialPolicy(C.SKILLS[id]);
    assert.equal(policy.stopper,1,id);
    assert.equal(policy.hit,'contact',id);
    assert.equal(policy.type,id==='M02'?'B':'A',id);
    assert.equal(policy.reaction,id==='M02'?'reflect':'impact',id);
  }
  for(const id of ['M07','M08','M09','M10','M11','M12','M99'])
    assert.equal(C.spatialPolicy(C.SKILLS[id]).stopper,2,id);
});

test('gourds hit the real actor before the ground, sharing the predicted first contact',()=>{
  for(const id of ['M02','M04','M05','M06','M13']){
    for(const targetAt of [2,3]){
      const f=fixture(id,{targetAt}),{e,b,owner,target}=f,s=C.SKILLS[id];
      // Aim toward the body from the actual authored casting socket.
      const origin=e.projectileOrigin(owner,s,0,1,0).xyz,goal=e.aimWorld(target);
      const angle=-Math.atan2(goal.y-origin.y,goal.x-origin.x)*180/Math.PI;
      const pitch=Math.max(-25,Math.min(30,Math.atan2(goal.z-origin.z,Math.hypot(goal.x-origin.x,goal.y-origin.y))*180/Math.PI+5));
      const pred=e.predict(owner,s,angle,1,undefined,true,false,pitch);
      assert.equal(e.fire(id,angle,1,false,undefined,pitch),true,id);
      const root=b.projectiles[0],hp=target.hp;
      // Simulate a pre-fix in-flight save's stale collision flags as well.
      if(targetAt===3){root.planar.stop=2;root.planar.hit='none';}
      let hit;
      const impact=e.impact.bind(e);
      e.impact=(p,h)=>{if(p===root&&!hit)hit={h,before:p.bounces};return impact(p,h);};
      for(let i=0;i<120&&!hit&&b.projectiles.includes(root);i++)e.stepProjectile(root,1/30);
      assert.equal(hit?.h.unit?.id,target.id,id+' first contact');
      assert.ok(pred.firstContact?.xyz,id+' forecast contact');
      for(const axis of ['x','y','z'])near(pred.firstContact.xyz[axis],hit.h.xyz[axis],1e-5);
      if(id==='M02'){
        assert.ok(b.projectiles.includes(root));
        assert.ok(root.bounces>hit.before);
        assert.equal(root.directId,undefined);
        assert.equal(target.hp,hp,'reflection is not an immediate blast');
        const n=hit.h.worldNormal,v=hit.h.velocity;
        assert.ok(v.x*n.x+v.y*n.y+v.z*n.z<0);
        assert.ok(root.xyz.vx*n.x+root.xyz.vy*n.y+root.xyz.vz*n.z>0);
        assert.equal(root.planar.stop,1);
        assert.equal(root.planar.hit,'contact');
        finish(f);
      }else{
        if(id==='M05')assert.equal(root.mode,'skyWait');
        else if(id==='M13')assert.equal(root.mode,'microEmitter');
        else assert.ok(!b.projectiles.includes(root));
        if(id!=='M05')assert.ok(target.hp<hp,id+' immediate blast');
        if(id==='M13')assert.equal(root.directId,undefined,'secondary explosions must not auto-hit first target');
        finish(f);
        assert.ok(target.hp<hp,id+' actual target damage');
        assert.ok(pred.affected.includes(target.id),id+' forecast damage');
      }
    }
  }
});

test('ice gourd still bounces off terrain and can be manually detonated',()=>{
  const f=fixture('M02',{targetAt:40}),{e,b,owner}=f;
  assert.equal(e.fire('M02',0,.7,false,undefined,-25),true);
  const root=b.projectiles[0];
  for(let i=0;i<60&&!root.bounces&&b.projectiles.includes(root);i++)e.stepProjectile(root,1/30);
  assert.ok(root.bounces>0);
  assert.ok(b.projectiles.includes(root));
  assert.equal(e.iceGourdReady(),true);
  assert.equal(e.detonateIceGourd(),true);
  assert.ok(!b.projectiles.includes(root));
  finish(f);
});
