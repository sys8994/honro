import {test} from 'node:test';
import assert from 'node:assert/strict';
import {C,fixture,copy,tick} from './descendant-contact-fixture.mjs';
import {impactDamage,contactImpulse} from '../src/hpx-body.mjs';
import {attackImpulse,projectileImpulse} from '../src/hpx-attacks.mjs';
import {guidedFlight} from '../src/inverse-ballistics.mjs';
import {worldAimPreview} from '../src/world3d-overlay.mjs';

const v=(x=0,y=0,z=0)=>({x,y,z}),near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);
const speed=p=>Math.hypot(p.x,p.y,p.z);
const dt=1/30;

test('HPX-RE normal work is bounded by kinetic loss in unequal, moving and fixed pairs',()=>{
  for(const m of [26,72,155,2200])for(const M of [39,155,1800,Infinity]){
    const a=v(21,5),b=v(M===Infinity?0:-3,2);
    const r=contactImpulse(a,b,v(-1),1/m,1/M);
    const loss=.5*m*(speed(a)**2-speed(r.a)**2)+(M===Infinity?0:.5*M*(speed(b)**2-speed(r.b)**2));
    near(r.lost,loss);near(m*r.energyA,loss*m**-1/(1/m+1/M));
    near(m*r.energyA+(M===Infinity?0:M*r.energyB),loss);
    assert.equal(contactImpulse(r.a,r.b,v(-1),1/m,1/M),null);
    assert.equal(impactDamage(m,4*9.81),0);
    assert.equal(impactDamage(m,4.0001*9.81),0);
  }
});

test('real landing uses current mass, once, independent of level and max HP',()=>{
  for(const [kind,height,hp] of [['hound',4,500],['hound',12,500],['boar',12,500],['boar',12,2500]]){
    const {e,target}=fixture('A01',{targetAt:v(17,10,height),targetKind:kind});
    target.hp=target.maxHp=hp;
    const {mass,damageScale}=e.worldBodies.profile(target);
    for(let i=0;i<120;i++)e.stepWorldBodies(dt);
    const hit=target.hpx.motion.impact;
    near(hit.joules,mass*9.81*height,1.5);
    assert.equal(hp-target.hp,impactDamage(mass,9.81*height,damageScale));
    assert.ok(target.hpx.ground);
  }
});

test('tumbling bodies lose speed in air, keep the hit, and resume the same slide after reload',()=>{
  for(const kind of ['crow','boar']){
    const {e,b,target}=fixture('A05',{targetKind:kind,targetAt:v(17,10,1.5)});
    const wb=e.worldBodies,{mass}=wb.profile(target);
    wb.impulse(target,v(10*mass),{owner:'caster',skill:'A05',shot:1});
    e.hurt(target,99999,'caster',true);
    assert.ok(target.dead);
    near(target.hpx.velocity.x,10);
    const hull=e.actorShape(target);
    const extent=Math.max(...hull.parts.map(p=>Math.hypot(p.x-17,p.y-10)+p.radius));
    const area=Math.PI*hull.radius*extent;
    e.stepWorldBodies(dt);
    near(target.hpx.velocity.x,10/(1+20*area*10*dt/mass));
    near(target.hpx.velocity.z,-9.81*dt);
    const restored=fixture('A05',{saved:copy(b)});
    for(let i=0;i<100;i++){
      e.stepWorldBodies(dt);restored.e.stepWorldBodies(dt);
      const body=target.hpx,other=restored.target.hpx;
      for(const axis of ['x','y','z']){
        near(body.position[axis],other.position[axis]);
        near(body.velocity[axis],other.velocity[axis]);
      }
    }
    assert.ok(target.hpx.ground);
    near(speed(target.hpx.velocity),0);
  }
});

test('projectiles use relative approach, tangential slip and a single residual budget',()=>{
  const receiver={invMass:1/60,velocity:v(5)},n=v(-1);
  assert.equal(projectileImpulse(v(4),20,receiver,n),null);
  near(projectileImpulse(v(25),20,receiver,n).x,300);
  const glance=projectileImpulse(v(6,30),20,receiver,n);
  near(glance.x,15);near(glance.y,15);
  const j=projectileImpulse(v(10),10,null,n,v(-8),1);
  near(j.x,180);
  const shot={skill:'A02',receiver,normal:n,source:{velocity:v(25)}};
  const a=attackImpulse({...shot,attack:{pierces:0}}),b=attackImpulse({...shot,attack:{pierces:1}});
  near(a.x,10.44/(1+10.44/60)*.15*.5*20);
  near(b.x,10.44*.85/(1+10.44*.85/60)*.5*20);
  assert.ok(a.x+b.x<=10.44*.5*20);
  const wall=attackImpulse({...shot,receiver:null,source:{velocity:v(25),hpxStopped:true},attack:{pierces:0}});
  near(wall.x,10.44*.5*25);
});

test('air response rotates without self acceleration, folds once and excludes still air from wind dose',()=>{
  let at={...v(),life:0},velocity=v(18,2,3);
  const initial=speed(velocity);
  for(let i=0;i<105;i++){
    at=guidedFlight({...at,life:(i+1)*dt},velocity,v(),0,dt,v(),{spin:3,decay:.4,lift:5},v(0,1),4);
    velocity=v(at.vx,at.vy,at.vz);
    near(speed(velocity),initial);assert.equal(at.windDose,0);
  }
  const folded=guidedFlight(at,v(10,0,-1),v(),0,dt,v(0,4),{foldDrag:1,lift:3});
  assert.ok(folded.folded&&folded.vx>0&&folded.vx<10&&folded.windDose>0);
  near(folded.vz,-1);
  assert.equal(guidedFlight(folded,v(10,0,1),v(),0,dt,v(),{lift:5}).folded,true);
});

test('same 3D flight in guide, shot and Continue. A stationary guide invalidates on velocity and wind',()=>{
  const {e,b,owner,target}=fixture('A01',{targetAt:v(21,10)});
  const skill=C.SKILLS.A01,scene={},input={skill,angle:0,guidePower:.8,elevation:12,aiming:true};
  const original=skill.air;
  try{
    skill.air={spin:.34,decay:.2,lift:2,foldDrag:.6,drag:.08};
    b.wind=2;
    const guide=()=>worldAimPreview(scene,e,input);
    const one=guide();assert.ok(one?.points.length>5);assert.equal(guide(),one);
    target.hpx.velocity.x=.1;
    const two=guide();assert.notEqual(two,one);
    target.hpx.velocity.x=0;b.wind=3;
    const pred=guide();assert.notEqual(pred,two);
    assert.ok(e.fire('A01',0,.8,false,undefined,12));
    const p=b.projectiles[0];
    for(let i=0;i<6;i++)tick({e,b});
    const resumed=fixture('A01',{saved:copy(b)}),q=resumed.b.projectiles[0];
    for(let i=0;i<300&&b.projectiles.length;i++){tick({e,b});tick(resumed);}
    assert.equal(b.projectiles.length,0);assert.ok(p.xyz.windDose>0&&p.xyz.folded);
    for(const key of ['x','y','z']){
      near(pred.xyz[key],p.xyz[key]);near(q.xyz[key],p.xyz[key]);
    }
    near(q.xyz.windDose,p.xyz.windDose);
  }finally{if(original)skill.air=original;else delete skill.air;}
});

test('105 wind steps persist across a round and Continue, then release, with scalar impulse per cast',()=>{
  const f=fixture('A01',{targetKind:'boar',targetAt:v(14,10)}),{e,b,owner,target}=f;
  target.existenceDefense={form:1,qi:1,soul:1};
  const cause={owner:owner.id,skill:'A01',shot:2};
  const field=e.worldBodies.addWind(v(12,10),cause,{speed:30});
  let peak=0,sum=0;
  e.onTransferredImpulse=(u,row,j)=>{if(u===target)sum+=j;};
  const step=()=>{e.stepWorldBodies(dt);peak=Math.max(peak,target.hpx.position.z);};
  for(let i=0;i<40;i++)step();
  b.round++;
  const resume=fixture('A01',{saved:copy(b)});
  for(let i=0;i<65;i++){step();resume.e.stepWorldBodies(dt);}
  assert.equal(field.age,105);assert.equal(b.hpxWinds,undefined);
  assert.ok(peak>3&&speed(target.hpx.velocity)>.2);
  const receipt=target.hpx.transfers[0];
  near(receipt.total,sum);near(receipt.seconds,3.5);
  assert.deepEqual(target.hpx.transfers,resume.target.hpx.transfers);
  for(const key of ['position','velocity'])assert.deepEqual(target.hpx[key],resume.target.hpx[key]);
  assert.equal(owner.hpx.transfers,undefined);
  for(let i=0;i<180;i++)step();
  assert.ok(target.hpx.ground&&!e.worldBodies.busy());
  near(receipt.total,sum);near(receipt.seconds,3.5);
});

test('outside and static grip, release and opposite attack receipts are distinct',()=>{
  const {e,owner,target}=fixture('A01',{targetKind:'boar',targetAt:v(15,10)}),w=e.worldBodies;
  const cause={owner:owner.id,skill:'A01',shot:4};
  w.addWind(v(10,10),cause);
  w.advance(dt);assert.equal(target.hpx.transfers,undefined);
  w.addWind(v(14,10),cause,{speed:1,seconds:dt});
  w.advance(dt);near(target.hpx.position.x,15);
  const receipt=target.hpx.transfers[0],prior=receipt.total;
  w.impulse(target,v(50),cause);w.impulse(target,v(-50),cause);
  near(receipt.total,prior+100);near(speed(target.hpx.velocity),0);
});
