// 84종 644경지의 구조 검사. 실제 피해 표본은 tools/balance/skill-bench.mjs가 따로 잰다.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {C} from './descendant-contact-fixture.mjs';

const LEVELS=[5,15,25],AXES=['offense','survival','sustain','mobility'];
const blank=C.defaults().heroes;
const hero=(cls,level,ranks={},statTraining=0)=>({...blank[cls],ranks:{...blank[cls].ranks,...ranks},statTraining,xp:C.xpAtLevel(level)});

test('기본기 4종과 나머지 80종의 모든 경지가 한 번씩 감사 대상이다',()=>{
  const cases=C.auditCases();
  assert.equal(cases.length,644);
  assert.equal(new Set(cases.map(c=>c.id+':'+c.rank)).size,644);
  for(const {id} of cases)assert.ok(C.SKILLS[id],id);
});

test('경지가 오르면 피해는 줄지 않고 기력은 오른 피해보다 빨리 늘지 않는다',()=>{
  for(const {id,rank} of C.auditCases()){
    const s=C.SKILLS[id];if(rank===1||s.passive)continue;
    const damage=C.skillRankDamage(id,rank)/C.skillRankDamage(id,rank-1),mana=C.auditCost(id,rank,1)/Math.max(1,C.auditCost(id,rank-1,1));
    assert.ok(damage>=1,`${id} ${rank}`);
    // S13의 위력은 고유 표에서 자란다.
    if(id!=='S13'&&s.damage>0)assert.ok(mana<=damage*1.06,`${id} ${rank}: 기력 ${mana} 피해 ${damage}`);
  }
});

test('패시브는 어느 경지에서도 손해가 없고 갖춘 빌드에서는 다음 1SP가 늘 남는다',()=>{
  for(const [id,role] of Object.entries(C.SP_PASSIVE_ROLES)){
    const cls=C.SKILLS[id].cls,weights=C.SP_ROLES[role];
    for(const level of LEVELS)for(let rank=1;rank<=8;rank++)for(const s of C.SP_SCENARIOS){
      const from=C.spBuildAxes(hero(cls,level,{[id]:rank-1}),cls,s),to=C.spBuildAxes(hero(cls,level,{[id]:rank}),cls,s);
      const gain=C.spMarginal(from,to,weights).utility;
      assert.ok(gain>-.004,`${id} ${rank} L${level} ${s.id} ${gain}`);
      if(s.id==='built')assert.ok(gain>0,`${id} ${rank} L${level}`);
      for(const axis of AXES)assert.ok(Number.isFinite(to[axis])&&to[axis]>0);
    }
  }
});
