import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {C} from './monster-momentum-fixture.mjs';

const read=file=>readFile(new URL('../../'+file,import.meta.url),'utf8');
const config=JSON.parse(await read('game/config/progression.json'));
const stages=JSON.parse(await read('shared/data/stage-contracts.json'));
const g=vm.createContext({HONRO_CORE:C,HONRO_PROGRESSION:config,HONRO_CONTENT:{stages}});
for(const name of ['contribution-xp','progression'])vm.runInContext(await read('shared/runtime/'+name+'.js'),g);
const P=g.HonroProgression;

test('경지 1~80 경계, SP와 기초 단련 상한',()=>{
  const h=C.freshHero('archer');
  let xp=0;
  for(let level=1;level<=80;level++){
    const need=level===80?0:Math.round(.75*(180+90*Math.floor((level-1)/2)**1.65));
    assert.equal(C.xpToNext(level),need);
    assert.equal(C.xpAtLevel(level),xp);
    if(xp)assert.equal(C.levelOf(xp-1),level-1);
    h.xp=xp;
    assert.equal(C.levelOf(h),level);
    assert.equal(C.pointsEarned(h),level+2);
    xp+=need;
  }
  assert.equal(xp,849184);
  assert.equal(C.grantXP(h,1000).actual,0);
  assert.equal(C.xpFraction(h),1);
  for(let n=0;n<60;n++)assert.ok(C.investStat(h,'archer'));
  assert.equal(C.investStat(h,'archer'),false);
  assert.equal(C.pointsLeft(h,'archer'),22);
});

test('기예 80종의 각 랭크는 종전 요구 경지 R의 2R−1에서 열린다',()=>{
  const unlock=[[1,3,5,8,10],[1,2,6,8,12],[1,3,5,7,11],[1,2,4,9,12]];
  assert.equal(C.TALENTS.length,80);
  for(const t of C.TALENTS)for(let r=1;r<=t.maxRank;r++){
    const required=2*(unlock[t.branch][t.row]+Math.floor((r-1)/2))-1;
    assert.equal(C.requiredRankLevel(t,r),required);
    const h=C.freshHero(t.cls);
    h.xp=C.xpAtLevel(required)-1;
    if(required>1) {
      h.ranks[t.id]=r-1;
      assert.equal(C.trainReason(h,t.id),'용병 Lv.'+required+' 필요');
    }
  }
});

test('40장 기존 1인 예산과 40% 전투 몫, 합류와 저경지 보정',()=>{
  const totals=[180,270,462,731,1066,1461,3117,4168,3559,4200,
    2931,3076,3367,3673,3827,4310,4480,4817,5170,5347,
    6953,7226,7887,8157,9584,10156,10588,11478,12016,12477,
    8312,8313,8640,8967,6725,7063,4820,4821,4820,4821];
  assert.equal(P.budget(21).start,61569);
  for(const [i,total] of totals.entries()){
    const limit=P.budget(i+1);
    assert.equal(limit.total,total);
    assert.equal(limit.combat,Math.round(.4*total));
  }
  const profile={...C.defaults(),recruited:['archer','mage']};
  profile.heroes.archer.xp=C.xpAtLevel(63);
  profile.heroes.mage.xp=C.xpAtLevel(66);
  P.recruit(profile,{id:6,recruit:'knight'});
  assert.equal(profile.heroes.knight.xp,C.xpAtLevel(64));
  const levels={mage:14,archer:12,knight:8,occultist:17};
  const {factors}=g.HonroContributionXP.create(100,40,Object.keys(levels),levels);
  assert.equal(factors.archer,1.1);
  assert.equal(factors.knight,1.25);
});

test('실제 지급만 전량 회복한다. 이전 저장과 사망, 재정산은 회복하지 않는다',()=>{
  const h=C.freshHero('archer'),u=C.makeUnit('archer',0,0,0,{id:'p-archer'});
  h.xp=269;
  C.applyHero(u,h,true);
  const b={heroes:{...C.freshRoster(),archer:h},units:[u],turnSchema:1,mode:'campaign',honroStage:1,honroEvents:[]};
  Object.assign(u,{level:1,hp:7,focus:3,moveLeft:21,acted:true});
  P.initialize(b,{cleared:{}});
  const resources=()=>[u.hp,u.focus,u.moveLeft];
  assert.deepEqual(resources(),[7,3,21]);
  assert.equal(u.level,2);
  assert.equal(u.maxHp,380);
  P.objective(b,'exit',[{id:u.id}]);
  const events=[],e={b,emit:type=>events.push(type)};
  P.complete(b,e);
  assert.equal(h.xp,449);
  assert.equal(u.level,3);
  assert.equal(u.acted,true);
  assert.deepEqual(resources(),[u.maxHp,u.maxFocus,u.maxMove]);
  u.hp=7;
  P.complete(b,e);
  assert.equal(u.hp,7);
  assert.equal(events.filter(t=>t==='level').length,1);
  Object.assign(u,{dead:true,hp:0,focus:3,moveLeft:21});
  const grant=C.grantXP(h,1000);
  assert.equal(C.applyLevelUp(u,h,grant.before).alive,false);
  assert.deepEqual(resources(),[0,3,21]);
});

test('1장 실제 배치와 정예 증원이 같은 전투 예산을 쓴다',async()=>{
  const {actorSites,spawnSites}=JSON.parse(await read('topview/editable/cte/act1-01/campaign.json'));
  const heroes=C.freshRoster(),u=C.makeUnit('archer',0,0,0,{id:'p-archer'});
  heroes.archer.xp=134;
  C.applyHero(u,heroes.archer,true);
  Object.assign(u,{hp:39,focus:9,moveLeft:55});
  const enemies=Object.entries(actorSites).filter(([,v])=>v.role.startsWith('E')).map(([id,v])=>
    ({id,side:1,hp:100,maxHp:100,honroXpWeight:C.monsterXpWeight(v.kind,v.elite)}));
  const actions=Object.values(spawnSites).map(({kind,elite})=>({type:'spawn',kind,elite,n:1}));
  const b={mode:'campaign',honroStage:1,tvCteCampaign:'cte-act1',heroes,units:[u,...enemies],
    honroCounters:{initialEnemies:12},honroEvents:[{action:{type:'multi',actions}}]};
  P.initialize(b,{cleared:{}});
  assert.equal(b.honroCounters.initialEnemies,9);
  assert.equal(Object.keys(P.contributionState(b).enemies).length,9);
  assert.ok(Math.abs(b.honroGrowth.weight-11.81)<1e-9);
  const foe=enemies.find(v=>v.honroXpWeight===1),e={b,emit(){}};
  foe.hp=0;
  P.recordDamage(b,foe,u.id,100);
  P.defeat(e,foe,u);
  P.flushContribution(e);
  assert.equal(heroes.archer.xp,140);
  assert.deepEqual([u.hp,u.focus,u.moveLeft],[u.maxHp,u.maxFocus,u.maxMove]);
  u.hp=30;
  P.flushContribution(e);
  assert.equal(u.hp,30);
  assert.equal(heroes.archer.xp,140);
});
