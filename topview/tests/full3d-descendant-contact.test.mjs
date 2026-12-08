import assert from 'node:assert/strict';
import {test,after} from 'node:test';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {C,copy,fixture,prepareEcho,fire,tick,finish,observe} from './descendant-contact-fixture.mjs';

// Fixed receivers selected from separate actual no-target trajectory replays.
// Every receiver is placed before its tested cast. No damage, grounded, physics,
// tick, skill or collision method is replaced by a successful result.
const cases=[
 {id:'O03',mode:'spiritRain',echo:true,kind:'bat',at:{x:12.701244882254363,y:8.905002560215834,z:.25}},
 {id:'O16',mode:'convergeSpirit',echo:true,kind:'human',at:{x:11.333212723455297,y:10.003870248499029,z:0}},
 {id:'LA11',mode:'arrow',at:{x:15.798219285362963,y:11.558528203157593,z:0}},
 {id:'LM06',mode:'blast',at:{x:15.73634966248362,y:11.067535004602227,z:0}},
];
const reports=[];
const sourceFiles=['shared/engine/src/engine.ts','topview/src/world3d-combat.mjs','topview/src/hpx-attacks.mjs',
 'topview/src/hpx-world.mjs','topview/src/hpx-body.mjs','topview/tests/full3d-descendant-contact.test.mjs','topview/tests/descendant-contact-fixture.mjs'];
const sourceHashes=async()=>Object.fromEntries(await Promise.all(sourceFiles.map(async file=>
 [file,createHash('sha256').update(await readFile(new URL('../../'+file,import.meta.url))).digest('hex')])));
const sourceAtRegistration=await sourceHashes();
const magnitude=v=>Math.hypot(v.x,v.y,v.z);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
function isChild(row,p){return p.child&&p.mode===row.mode&&(!row.echo||!!p.echoSource);}
function snapshotFrame(f){return {phase:f.b.phase,rng:f.b.rng,
 projectiles:copy(f.b.projectiles.map(p=>({id:p.id,mode:p.mode,age:p.age,xyz:p.xyz,curve:p.curve,
  child:p.child,autonomous:p.autonomous,echoSource:p.echoSource,hpxChildCount:p.hpxChildCount,hit:p.hit}))),
 units:f.b.units.map(u=>({id:u.id,hp:u.hp,shield:u.shield,position:copy(u.hpx?.position),velocity:copy(u.hpx?.velocity)}))};}
function finishRecorded(f,o){
 const frames=[];
 for(let n=0;n<420&&f.b.projectiles.length;n++){o.sample();frames.push(snapshotFrame(f));tick(f);}
 assert.equal(f.b.projectiles.length,0,'Finite real descendants must finish');
 return frames;
}
function checkSnapshot(j){
 const hit=j.event,snapshot=hit.snapshot;
 assert.ok(snapshot,'Actual hurt must supply its existence contact');
 assert.deepEqual(j.attack,snapshot.attack);assert.deepEqual(j.defense,snapshot.defense);
 const a=j.attack,d=j.defense,c=a.form*d.form+a.qi*d.qi+a.soul*d.soul;
 near(c,j.coupling);near(j.coupling,snapshot.coupling);
 for(const axis of ['x','y','z'])near(j.final[axis],j.base[axis]*c);
}

for(const row of cases)test(row.id+' actual descendants contact and resume an accepted mid-child save with their own flags and budget',()=>{
 const f=row.echo?prepareEcho(row.id,{targetKind:row.kind}):fixture(row.id);
 f.e.worldBodies.place(f.target,row.at,true);
 const initial=copy(f.b),o=observe(f);
 assert.equal(fire(f,row.echo?0:32),true,'The actual unmodified cast guard must allow this input');
 let mid;
 for(let n=0;n<420&&f.b.projectiles.length;n++){
  o.sample();
  if(f.b.projectiles.some(p=>isChild(row,p)&&p.age>.06)){
   mid=copy(f.b);break;
  }
  tick(f);
 }
 assert.ok(mid,'The save must contain an actual nonzero-age child, not its parent root');
 const actualChildren=mid.projectiles.filter(p=>isChild(row,p));
 const validation=C.validate({...C.defaults(),saved:copy(mid)});
 assert.ok(validation.saved,'The existing real saved-battle validator must accept the child snapshot');
 const validatedChildren=validation.saved.projectiles.filter(p=>isChild(row,p));
 assert.deepEqual(validatedChildren,actualChildren,'Validation must preserve child motion, origin, flags and N');
 const validated=copy(validation.saved);
 for(const p of actualChildren){
  assert.equal(p.autonomous,true);
  assert.ok(p.hpxChildCount>0,'The actual spawn count must survive independently of the root');
  if(row.echo){
   assert.ok(f.e.unit(p.echoSource)?.summonKind==='echo');
   assert.equal(p.owner,f.owner.id,'Damage attribution stays with the original caster');
   assert.equal(p.worldRain||p.worldConverge,true,'The actual 3D descendant path must survive');
  }
 }
 const priorHits=o.hits.length,priorJ=o.J.length;
 const resumed=fixture(row.id,{saved:validation.saved}),continued=observe(resumed);
 const liveFrames=finishRecorded(f,o),continuedFrames=finishRecorded(resumed,continued);
 assert.deepEqual(continuedFrames,liveFrames,'Continue preserves actual path, body motion, HP, phase and RNG');
 assert.deepEqual(continued.hits,o.hits.slice(priorHits));
 assert.deepEqual(continued.J,o.J.slice(priorJ),'Continue preserves the same J receipt and consumed ledger');
 assert.deepEqual(snapshotFrame(resumed),snapshotFrame(f));
 const hits=o.hits.filter(p=>isChild(row,p)),J=o.J.filter(j=>isChild(row,j.event));
 assert.ok(hits.length,row.id+' must actually damage its pre-placed receiver');
 assert.ok(J.length,row.id+' must actually couple its authored impulse');
 assert.ok(continued.J.some(j=>isChild(row,j.event)),'A real child must hit after the saved point');
 J.forEach(checkSnapshot);
 const spawn=o.spawn.filter(p=>isChild(row,p));
 const N=new Set(spawn.map(p=>p.id)).size;
 assert.ok(N>1,'This must exercise a genuine split');
 assert.ok(J.every(j=>j.event.hpxChildCount===N),'Impulse uses exactly the real group count');
 const growth=1+.025*7,echoFactor=row.echo ? .45 : 1;
 const used=new Map();
 for(const j of J){
  const key=j.event.id+'/'+j.target;used.set(key,(used.get(key)??0)+magnitude(j.base));
  if(row.id==='LA11')near(magnitude(j.base),10.44*.5*magnitude({x:j.event.xyz.vx,y:j.event.xyz.vy,z:j.event.xyz.vz})*growth/N);
 }
 if(row.id!=='LA11'){
  const budget=(row.id==='O03'?120:row.id==='O16'?150:240)*growth*echoFactor/N;
  assert.ok([...used.values()].every(value=>value<=budget+1e-7),'Each child consumes only its existing group share');
 }
 const report={id:row.id,scope:'Real finite CTE cast; stationary receiver placed before cast; real body steps. Not campaign AI or final-frame acceptance.',
  initial,mid:copy(mid),validated,N,actualHits:hits,actualJ:J,
  continuedHits:continued.hits,continuedJ:continued.J,frames:liveFrames.length,hp:f.target.hp,status:'PASS'};
 reports.push(report);
 console.log('Actual child Continue',JSON.stringify({id:row.id,N,hits:hits.length,J:J.length,continuedJ:continued.J.filter(j=>isChild(row,j.event)).length,frames:liveFrames.length}));
});

test('a real attached delayed radial has no invented direction at its center and pushes actual off-center receivers',()=>{
 const f=fixture('LM07',{targetAt:{x:12.3,y:10,z:0}});
 assert.equal(fire(f,32),true);finish(f);
 const zone=f.b.zones[0];assert.ok(zone);assert.equal(zone.attached,f.target.id);
 const center=f.e.aimWorld(f.target),scale=C.COMBAT_UNITS_PER_METER;
 for(const [id,dx] of [['left',-.45],['right',.45]]){
  const u=C.makeUnit('knight',0,(center.x+dx)*scale,center.y*scale,{id,hp:10000,maxHp:10000,armor:0,awake:true,
   existenceDefense:{form:.2,qi:.5,soul:1.3}});
  u.y+=u.h*.5;f.b.units.push(u);f.e.worldBodies.place(u,{x:center.x+dx,y:center.y,z:f.e.actorWorld(f.target).z},true);
 }
 const saved=C.validate({...C.defaults(),saved:copy(f.b)}).saved;assert.ok(saved);
 const initial=copy(saved);
 const again=fixture('LM07',{saved}),o=observe(again);
 again.b.teamEnds[zone.triggerSide]=zone.triggerCount;again.e.triggerDelays(zone.triggerSide);
 assert.ok(o.hits.some(h=>h.target==='target'),'The coincident attached actor still receives actual damage');
 assert.equal(o.J.filter(j=>j.target==='target').length,0,'An isotropic static source at its COM supplies no preferred vector');
 const left=o.J.find(j=>j.target==='left'),right=o.J.find(j=>j.target==='right');
 assert.ok(left&&right,'Nearby actual damage contacts still receive the registered radial impulse');
 assert.ok(left.base.x<0&&right.base.x>0);near(magnitude(left.base),magnitude(right.base));
 [left,right].forEach(checkSnapshot);
 const count=o.J.length;again.e.triggerDelays(zone.triggerSide);assert.equal(o.J.length,count);
 reports.push({id:'LM07-center',status:'PASS',center,initial,hits:o.hits,J:o.J,
  meaning:'Existing isotropic zero direction at an attached COM without an incident projectile velocity; no arbitrary fallback vector or new impulse budget.'});
});

after(async()=>{
 if(process.env.HONRO_DESCENDANT_REPORT)
  await writeFile(process.env.HONRO_DESCENDANT_REPORT,JSON.stringify({sourceAtRegistration,
   sourceAtCompletion:await sourceHashes(),cases:reports},null,2)+'\n');
});
