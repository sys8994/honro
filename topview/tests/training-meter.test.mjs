// 허공터의 최근 발사 결과와 무리 복원. 실제 시전과 HPX 전달 기록으로 확인한다.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import vm from 'node:vm';
import {C,fixture,tick} from './descendant-contact-fixture.mjs';

for(const name of ['training-field','training-meter'])
  vm.runInThisContext(await readFile(new URL(`../../shared/runtime/${name}.js`,import.meta.url),'utf8'));
const F=globalThis.HonroTrainingField,near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,`${a} vs ${b}`);
/** 계측기와 별도로, 같은 전투에서 일어난 사실을 직접 적는다. */
function make(id,{at={x:13.5,y:10,z:0},on=true,rank=8}={}){
  const f=fixture(id,{targetAt:at});f.owner.loadout=[id];f.owner.ranks={[id]:rank};f.b.practiceCombat=true;
  f.rows=[];f.camera=[];
  const transfer=f.e.onTransferredImpulse.bind(f.e),event=f.e.onEvent;
  f.e.onTransferredImpulse=(u,row,j)=>{f.rows.push({id:u.id,owner:row.owner,skill:row.skill,shot:row.shot,j});return transfer(u,row,j);};
  f.e.onEvent=ev=>{if(ev.name==='hpxImpulse')f.camera.push(ev);event(ev);};
  f.meter=globalThis.HonroShotMeter.create(f.e);f.meter.set(on);
  f.add=(name,x,y,more)=>{const u={...structuredClone(f.target),id:name,...more};f.b.units.push(u);f.e.worldBodies.place(u,{x,y,z:0},true);return u;};
  f.hp=()=>f.b.units.filter(u=>u.side===1).reduce((n,u)=>n+u.hp,0);
  f.where=u=>({...u.hpx.position});
  return f;
}
const run=(f,n=260)=>{for(let i=0;i<n;i++)tick(f);};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const sum=(f,keep=()=>true)=>f.rows.filter(keep).reduce((n,r)=>n+r.j,0);

test('질주참의 밀어내기는 타격 충격량이 아니라 몸이 전달한 기록으로 잡힌다',()=>{
  const f=make('S15'),from=f.where(f.target),hp=f.hp();
  assert.ok(f.e.fire('S15',0,1,false,0));
  let far=0;for(let i=0;i<260;i++){tick(f);far=Math.max(far,gap(f.where(f.target),from));}
  const s=f.meter.shot;
  assert.equal(f.camera.reduce((n,e)=>n+e.impulse,0),0);
  assert.ok(s.impulse>300,`${s.impulse}`);near(s.impulse,sum(f));
  assert.ok(s.reach>2);near(s.reach,far);near(s.damage,hp-f.hp());assert.equal(s.hits,1);
});
test('격퇴시는 형기혼 결합을 거쳐 실제로 전달된 만큼만 센다',()=>{
  const f=make('A05',{at:{x:16,y:10,z:0}});let pitch;
  for(let q=-4;q<=8&&pitch===undefined;q+=.5)if(f.e.predict(f.owner,C.SKILLS.A05,0,1,undefined,true,false,q).unit==='target')pitch=q;

  assert.ok(f.e.fire('A05',0,1,false,pitch));run(f);
  const s=f.meter.shot,camera=f.camera.reduce((n,e)=>n+e.impulse,0);
  assert.ok(s.impulse>0&&s.impulse<camera*.9,`${s.impulse} / ${camera}`);near(s.impulse,sum(f));assert.ok(s.reach>0);
});
test('밀린 몸이 뒤의 적을 치면 그 전달과 이동까지 같은 발사에 든다',()=>{
  const f=make('S15');f.add('behind',15,10);const hp=f.hp();
  assert.ok(f.e.fire('S15',0,1,false,0));run(f);
  const s=f.meter.shot;assert.ok(f.rows.some(r=>r.id==='behind'));near(s.impulse,sum(f));near(s.damage,hp-f.hp());assert.equal(s.hits,1);
  assert.ok(s.moved.has('behind'));
});
test('여러 갈래의 탄과 여러 적의 피해는 맞은 만큼 한 번씩 더한다',()=>{
  const f=make('S01');f.add('b',15,10);f.add('c',16.5,10);const hp=f.hp();
  assert.ok(f.e.fire('S01',0,1,false,0));run(f);
  near(f.meter.shot.damage,hp-f.hp());assert.equal(f.meter.shot.hits,3);near(f.meter.shot.impulse,sum(f));
  const g=make('S11',{at:{x:19,y:10,z:0}}),before=g.hp();assert.ok(g.e.fire('S11',0,.5,false,4));run(g);
  near(g.meter.shot.damage,before-g.hp());assert.equal(g.meter.shot.hits,2);
});
test('지속 외력은 적용되는 동안 그 시전에만 쌓이고, 겹친 다른 시전은 섞이지 않는다',()=>{
  const f=make('S15',{at:{x:30,y:10,z:0}});
  assert.ok(f.e.fire('S15',0,.3,false,0));
  const shot=f.meter.shot.id,at=f.where(f.target),center={x:at.x-2,y:at.y,z:0};
  f.e.worldBodies.addWind(center,{owner:'caster',skill:'S15',shot,attackSide:0},{speed:30});
  f.e.worldBodies.addWind(center,{owner:'caster',skill:'M07',shot:shot-1,attackSide:0},{speed:30});
  run(f,160);
  const mine=sum(f,r=>r.shot===shot),other=sum(f,r=>r.shot!==shot);
  assert.ok(mine>0&&other>0);near(f.meter.shot.impulse,mine);assert.ok(f.meter.shot.reach>.5);
});
test('같은 때 들어온 다른 기예와 적의 피해, 섭혼된 적과 소환수의 몫은 세지 않는다',()=>{
  const f=make('S15',{at:{x:60,y:60,z:0}});assert.ok(f.e.fire('S15',0,.3,false,0));
  const shot=f.meter.shot.id,hit=(owner,o)=>f.e.hurt(f.target,100,owner,false,undefined,undefined,'normal',o?.skill,o);
  const thrall=f.add('thrall',50,50,{side:0,enthrall:{owner:'caster',actions:2,rank:1,originalSide:1}});
  hit('caster',{skill:'M07',shot:shot-1});hit(thrall.id,{skill:'L01',shot});hit('caster',undefined);
  assert.equal(f.meter.shot.damage,0);assert.equal(f.meter.shot.hits,0);
  const hp=f.target.hp;hit('caster',{skill:'S15',shot});near(f.meter.shot.damage,hp-f.target.hp);assert.equal(f.meter.shot.hits,1);
});
test('밀린 적이 멈춘 뒤 스스로 옮긴 거리는 변위가 아니다',()=>{
  const f=make('S15');assert.ok(f.e.fire('S15',0,1,false,0));run(f);
  const reach=f.meter.shot.reach;assert.ok(![...f.meter.shot.moved.values()].some(t=>t.live));
  f.e.worldBodies.place(f.target,{x:40,y:40,z:0},true);run(f,30);near(f.meter.shot.reach,reach);
});
test('밀리고 난 적이 곧바로 걸어도 걸은 거리는 더하지 않는다',()=>{
  const far=walk=>{const f=make('S15');f.target.moveLeft=9000;assert.ok(f.e.fire('S15',0,1,false,0));
    for(let i=0;i<260;i++){if(walk&&i>20)f.e.worldBodies.orderMotion(f.target,1,0,1/30,undefined,1);tick(f);}
    return {reach:f.meter.shot.reach,at:f.where(f.target).x};};
  const still=far(false),walked=far(true);assert.ok(walked.at>still.at+2,`${walked.at} ${still.at}`);assert.ok(walked.reach>2&&walked.reach<=still.reach+.1,`${walked.reach} ${still.reach}`);
});
test('끄면 엔진에 아무것도 남지 않고, 켜도 전투 결과가 달라지지 않는다',()=>{
  const names=['hurt','presentHpHit','stepWorldBodies','fire'],plain=make('S15',{on:false});
  for(const k of names)assert.ok(!Object.hasOwn(plain.e,k),k);
  const own=plain.e.onTransferredImpulse;plain.meter.set(true);assert.ok(Object.hasOwn(plain.e,'hurt'));plain.meter.set(false);
  for(const k of names)assert.ok(!Object.hasOwn(plain.e,k),k);
  assert.equal(plain.e.onTransferredImpulse,own);assert.equal(plain.meter.shot,null);
  const live=make('S15');for(const f of [plain,live]){assert.ok(f.e.fire('S15',0,1,false,0));run(f);}
  assert.equal(plain.meter.shot,null);assert.equal(plain.target.hp,live.target.hp);assert.deepEqual(plain.where(plain.target),live.where(live.target));
});

// ---- 무리 복원 ---------------------------------------------------------------
function pack(){
  const f=make('O09',{at:{x:16,y:10,z:0}});f.target.honroTrainingZone='weak';
  f.mate=f.add('mate',18,10,{honroTrainingZone:'weak'});
  f.kill=u=>{f.e.hurt(u,1e7,'caster',false,undefined,undefined,'normal','O09',{skill:'O09',shot:f.b.shot});assert.ok(u.dead);};
  f.turn=()=>{f.b.round++;return F.turnover(f.b,'weak');};
  return f;
}
test('섭혼된 적이 살아 있는 동안 그 무리는 다시 서지 않고, 풀려난 뒤에도 그대로다',()=>{
  const f=pack();assert.ok(f.e.captureEnemy(f.target,f.owner,8));assert.equal(f.target.side,0);f.kill(f.mate);
  for(let i=0;i<5;i++)assert.equal(f.turn(),'keep');
  assert.deepEqual(F.members(f.b,'weak').map(u=>u.id),['target','mate']);
  f.e.releaseEnemy(f.target);assert.equal(f.target.side,1);for(let i=0;i<5;i++)assert.equal(f.turn(),'keep');
});
test('섭혼된 채 쓰러지면 그때부터 세 라운드를 세고, 비운 다음 차례에 다시 선다',()=>{
  const f=pack();assert.ok(f.e.captureEnemy(f.target,f.owner,8));f.kill(f.mate);f.turn();f.kill(f.target);
  assert.equal(f.target.enthrall,undefined);
  assert.deepEqual([f.turn(),f.turn(),f.turn(),f.turn()],['keep','keep','keep','clear']);
  f.b.units=f.b.units.filter(u=>!F.members(f.b,'weak').includes(u));assert.equal(f.turn(),'stand');
});
test('갈무리령이 거두는 시체가 있으면 기다리고, 모두 거두면 바로 비운다',()=>{
  const f=pack();f.kill(f.target);f.kill(f.mate);
  const spirit=f.add('spirit',14,10,{side:0,summoned:true,honroTrainingZone:undefined,dead:false,hp:100,glean:{stage:'draw',corpse:'mate',age:0}});
  for(let i=0;i<6;i++)assert.equal(f.turn(),'keep');
  f.target.gleaned=f.mate.gleaned=true;assert.equal(f.turn(),'keep');delete spirit.glean;assert.equal(f.turn(),'clear');
});
test('섭혼이 짧은 우두머리도 돌아오면 제 무리로 남고, 새 우두머리와 겹치지 않는다',()=>{
  const f=pack();f.target.honroMidboss=true;assert.ok(f.e.captureEnemy(f.target,f.owner,8));f.kill(f.mate);
  assert.equal(f.turn(),'keep');f.e.releaseEnemy(f.target);assert.ok(!f.target.dead);
  for(let i=0;i<4;i++)assert.equal(f.turn(),'keep');
});
