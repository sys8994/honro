// SKILL-R2: 실제 비행과 접촉으로 확인하는 새 기예의 규칙.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {C,fixture,tick} from './descendant-contact-fixture.mjs';

const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,`${a} vs ${b}`);
function make(id,rank=1,options={}){
  const f=fixture(id,options);f.owner.loadout=[id];f.owner.ranks={[id]:rank};
  f.hurts=[];const hurt=f.e.hurt.bind(f.e);f.e.hurt=(u,n,...rest)=>{f.hurts.push({id:u.id,n,direct:rest[1],slot:rest[3]?.hpxSlot});return hurt(u,n,...rest);};
  f.add=(name,x,y)=>{const u={...structuredClone(f.target),id:name};f.b.units.push(u);f.e.worldBodies.place(u,{x,y,z:0},true);return u;};
  return f;
}
const settle=f=>{for(let i=0;i<300&&f.b.projectiles.length;i++)tick(f);};
/** 평지의 한 점에 떨어지는 세기와 각도. 사람이 안내선을 보고 찾는 값과 같다. */
function aimFloor(f,id,x,pitch=4){
  let best;
  for(let power=.05;power<=1;power+=.01){
    const p=f.e.predict(f.owner,C.SKILLS[id],0,power,undefined,true,true,pitch),d=Math.abs(p.xyz.x-x);
    if(!best||d<best.d)best={d,power,pitch};
  }
  best.p=f.e.predict(f.owner,C.SKILLS[id],0,best.power,undefined,true,false,pitch);
  return best;
}

test('고리시는 땅에 닿아 고리 안의 적을 가장자리까지 같은 위력으로 한 번씩 벤다',()=>{
  const f=make('A11',1,{targetAt:{x:16.2,y:11.2,z:0}}),r=C.ringRule(1).radius;
  f.add('edge',16.9,8.9);f.add('out',16,10+r+2.2);
  const aim=aimFloor(f,'A11',16);assert.ok(aim.d<.3,`${aim.d}`);
  assert.deepEqual([...aim.p.affected].sort(),['edge','target'].sort());
  assert.equal(aim.p.spatialShape.kind,'ring');near(aim.p.spatialShape.radius,r);
  assert.ok(f.e.fire('A11',0,aim.power,false,aim.pitch));settle(f);
  assert.deepEqual(f.hurts.map(h=>h.id).sort(),['edge','target']);
  near(f.hurts[0].n,f.hurts[1].n);assert.ok(f.hurts.every(h=>!h.direct));
});
test('고리시로 몸을 직접 맞혀도 그 적은 한 번만 베인다',()=>{
  const f=make('A11',1,{targetAt:{x:16,y:10,z:0}});f.add('side',16.3,11.2);
  let hit;for(let power=.2;power<=1&&!hit;power+=.05){const p=f.e.predict(f.owner,C.SKILLS.A11,0,power,undefined,true,false,3);if(p.firstContact?.unit)hit=power;}
  assert.ok(f.e.fire('A11',0,hit??.8,false,3));settle(f);
  assert.deepEqual(f.hurts.map(h=>h.id).sort(),['side','target']);
  assert.equal(f.hurts.find(h=>h.id==='target').direct,true);
});
test('풍절시는 바람이 없어도 지나는 길의 양옆을 한 번씩 베고 직격한 적에게 절반을 더한다',()=>{
  const f=make('A12',1,{targetAt:{x:22,y:10.47,z:0}}),rule=C.galeRule(1);
  f.add('left',15,11.3);f.add('right',17,9.1);f.add('far',16,10+rule.half+1.6);
  let best;for(let pitch=-2;pitch<=10&&!best;pitch+=.5){const p=f.e.predict(f.owner,C.SKILLS.A12,0,1,undefined,true,false,pitch);if(p.unit==='target')best=pitch;}
  assert.ok(Number.isFinite(best));assert.ok(f.e.fire('A12',0,1,false,best));settle(f);
  const of=id=>f.hurts.filter(h=>h.id===id);
  assert.equal(of('left').length,1);assert.equal(of('right').length,1);assert.equal(of('far').length,0);
  assert.equal(of('target').length,2);assert.equal(of('target')[1].slot,'gale');
  // 날아가며 공기에 떠밀린 만큼만 대상마다 조금 다르다.
  const press=of('left')[0].n;near(of('right')[0].n,press,.05*press);near(of('target')[1].n,press*.5,.05*press);
});
test('풍절시의 옆바람은 폭과 풍압만 키우고 기준값을 넘지 않는다',()=>{
  for(const rank of [1,8]){const calm=C.galeRule(rank),full=C.galeRule(rank,C.WIND_DOSE_FULL);
    near(full.half/calm.half,rank===1?1.4:1.6,1e-9);near(full.share/calm.share,rank===1?1.3:1.6,1e-9);
    assert.deepEqual(C.galeRule(rank,C.WIND_DOSE_FULL*9),full);}
  near(C.galeRule(1).half*2,2.4);near(C.galeRule(8).half*2,3.6);near(C.ringRule(1).radius,1.8);near(C.ringRule(8).radius,2.3);
});

test('고개깃 활장식은 고리의 반경을 넓힌다',()=>{
  const f=make('A11',1,{targetAt:{x:40,y:40,z:0}}),bare=aimFloor(f,'A11',16).p.spatialShape.radius;
  f.owner.equipmentIds=['itm_se_05'];f.b.honroEquipmentRewardRevision=2;f.b.practiceCombat=true;
  near(aimFloor(f,'A11',16).p.spatialShape.radius/bare,1.15,1e-6);
});
