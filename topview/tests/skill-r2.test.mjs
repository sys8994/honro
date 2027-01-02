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

test('갈무리령은 시체를 하나씩 나눠 맡고, 한 몸의 정기를 한 번만 나눈다',()=>{
  const f=make('O11',8);
  const second=f.add('second',38,12);f.add('third',39,8);
  const fallen=f.add('fallen',37,14),called=f.add('called',36,6);called.summoned=true;
  for(const u of [f.target,second,f.e.unit('third'),fallen,called]){u.dead=true;u.hp=0;}
  // 넷 가운데 거둘 수 있는 몸은 셋이다: 떨어지는 몸과 불러낸 몸은 뺀다.
  const rests=f.e.spatialRests.bind(f.e);f.e.spatialRests=u=>u.id!=='fallen'&&rests(u);
  f.e.worldBodies.place(f.owner,{x:33,y:10,z:0},true);
  const team=[0,1,2,3].map(i=>{const at={x:34,y:8.5+i,z:1.2},l=f.e.combat3d?.toLegacy?.(at)??{x:at.x*112.5,y:at.y*112.5};const s=f.e.spawnSummon(f.owner,'gleaner',l.x,l.y,8,'O11');f.e.worldBodies.place(s,at,true);s.gleanLight='gold';return s;});
  f.owner.hp=5000;f.owner.focus=1000;f.owner.acted=true;
  f.b.practiceCombat=true;assert.ok(f.e.runSummonTurn()>0);
  const seen=new Set();
  for(let i=0;i<400&&f.b.phase==='summon';i++){
    f.e.stepSummonTurn(1/30);for(const u of f.b.units)if(u.glean)seen.add(u.id+':'+u.glean.corpse);
  }
  assert.equal(seen.size,3);assert.equal(new Set([...seen].map(s=>s.split(':')[1])).size,3);
  assert.ok(![...seen].some(s=>/fallen|called/.test(s)));
  const rule=C.gleanRule(8);near(f.owner.hp,5000+3*Math.round(10000*rule.hp),1);near(f.owner.focus,1000+3*Math.round(10000*rule.mp),1);near(f.owner.goldEdge,rule.gold);
  assert.ok(team.every(u=>!u.glean));
});

// 휘겸: 같은 줄에 선 세 적에게 네 기예가 서로 다르게 작용한다.
const row=(id,pitch=0,power=1)=>{const f=make(id,8,{targetAt:{x:13.5,y:10,z:0}});f.add('b',15,10);f.add('c',16.5,10);assert.ok(f.e.fire(id,0,power,false,pitch));for(let i=0;i<200;i++)tick(f);return f;};
const at=(f,id)=>f.e.actorWorld(f.e.unit(id)).x;
test('쇄진연격은 길을 막은 적을 차례로 같은 위력으로 베며 지나간다',()=>{
  const f=row('S01');assert.deepEqual(f.hurts.map(h=>h.id),['target','b','c']);assert.equal(new Set(f.hurts.map(h=>Math.round(h.n))).size,1);
  assert.ok(f.e.actorWorld(f.owner).x>18);assert.ok(Math.abs(at(f,'c')-16.5)<.3);
});
test('질주참은 첫 적만 베고 그 앞에 서며, 적을 밀어 뒤의 적까지 밀어낸다',()=>{
  const f=row('S15');assert.deepEqual(f.hurts.map(h=>h.id),['target']);
  assert.ok(f.e.actorWorld(f.owner).x<at(f,'target'));assert.ok(at(f,'target')-13.5>2);assert.ok(at(f,'b')>15.5);
});
test('지주참은 뒤의 적일수록 약해지되 절반 아래로 내려가지 않는다',()=>{
  const [a,b,c]=row('S09').hurts.map(h=>h.n);near(b/a,.85,.02);near(c/a,.7225,.02);assert.equal(C.groundBladeShare(20),.5);
});
test('협참은 겨눈 점에서 두 검기가 다시 만나 둘째가 더 크게 벤다',()=>{
  for(const [x,power] of [[17,.3],[19,.5],[21,.7]]){
    const f=make('S11',8,{targetAt:{x,y:10,z:0}});assert.ok(f.e.fire('S11',0,power,false,4));settle(f);
    assert.equal(f.hurts.length,2,`${x} m`);near(f.hurts[1].n/f.hurts[0].n,1+2*C.scissorPair(8),.02);
  }
});
test('파진목은 세 라운드까지 묵을수록 커지고, 터진 다음 라운드부터 다시 쌓는다',()=>{
  const stages=rounds=>rounds.map(r=>C.stakeStage(r,{planted:2}));
  assert.deepEqual(stages([2,3,4,5,9]),[0,1,2,3,3]);
  assert.deepEqual([5,6,7,8,9].map(r=>C.stakeStage(r,{planted:2,lastTriggerRound:5})),[0,0,1,2,3]);
  for(let i=1;i<4;i++)for(const key of ['damage','impulse','radius'])assert.ok(C.stakeCharge[i][key]>C.stakeCharge[i-1][key]);
  assert.deepEqual([0,1,2,3,7].map(C.sealWeakness),[0,.1,.2,.3,.3].map(v=>v===.3?C.sealWeakness(3):v));
});
test('박힌 진목은 저장한 턴에서 이어도 쌓인 단계와 이미 만난 적, 머문 라운드를 잊지 않는다',()=>{
  const save=f=>{f.b.stakes=JSON.parse(JSON.stringify(f.b.stakes));};
  const run=f=>{f.b.phase='enemy';for(let i=0;i<60;i++){C.tickRedesign(f.e,1/30);tick(f);}};
  // 적이 먼 곳에 있을 때 꽂고 두 라운드를 묵힌 뒤 적이 밟는다.
  const plant=(id,saved,rounds)=>{
    const f=make(id,8,{targetAt:{x:20,y:10,z:0}});
    f.e.worldBodies.place(f.target,{x:60,y:60,z:0},true);
    assert.ok(f.e.fire(id,0,.4,false,20));settle(f);
    const z=f.b.stakes[0];assert.ok(z?.xyz);
    f.b.round+=rounds;if(saved)save(f);
    f.e.worldBodies.place(f.target,{x:z.xyz.x+.3,y:z.xyz.y,z:0},true);run(f);
    return f;
  };
  const fresh=plant('M07',false,0).hurts[0].n,ripe=plant('M07',false,2).hurts[0].n,kept=plant('M07',true,2).hurts[0].n;
  assert.ok(ripe>fresh*1.3);near(kept,ripe,.5);
  const lure=plant('M08',true,0),met=lure.hurts.length;assert.equal(met,1);
  save(lure);lure.b.round++;run(lure);assert.equal(lure.hurts.length,met);
  const seal=plant('M99',true,0),since=seal.b.stakes[0].stay[seal.target.id];
  seal.b.round+=2;save(seal);run(seal);assert.equal(seal.b.stakes[0].stay[seal.target.id],since);
});

test('유인진목은 일행을 보지 못한 적도 그 차례에 걸어오게 한다',()=>{
  const walk=(id,x)=>{
    const f=make(id,8,{targetAt:{x:20,y:10,z:0}});
    f.e.worldBodies.place(f.target,{x:90,y:60,z:0},true);
    assert.ok(f.e.fire(id,0,.4,false,20));settle(f);
    const z=f.b.stakes[0].xyz,u=f.target;
    f.e.worldBodies.place(u,{x:z.x+x,y:z.y,z:0},true);
    f.owner.acted=true;u.awake=false;u.aggroUntil=0;u.moveLeft=u.maxMove??400;
    f.e.worldBodies.place(f.owner,{x:z.x-60,y:z.y,z:0},true);
    f.b.side=0;f.b.phase='transition';f.e.switchTeam();
    return {f,u};
  };
  const near=walk('M08',5);assert.ok(near.f.b.queue.includes(near.u.id));assert.equal(C.lureStakeFor(near.f.e,near.u)?.skill,'M08');
  const far=walk('M08',9);assert.ok(!far.f.b.queue.includes(far.u.id));
  const other=walk('M07',5);assert.ok(!other.f.b.queue.includes(other.u.id));
});
