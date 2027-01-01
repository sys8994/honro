// 84종 644경지의 가벼운 구조 검사. 표본 전투는 쓰지 않는다.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {test} from 'node:test';
import {C} from './descendant-contact-fixture.mjs';

test('기본기 4종과 나머지 80종의 모든 경지가 한 번씩 검사 대상이다',()=>{
  const cases=C.auditCases();
  assert.equal(cases.length,644);
  assert.equal(new Set(cases.map(c=>c.id)).size,84);
  assert.equal(new Set(cases.map(c=>c.id+':'+c.rank)).size,644);
  for(const {id} of cases)assert.ok(C.SKILLS[id],id);
});

test('잘못된 값, 위력과 기력의 역전, 늘지 않는 경지가 없다',()=>{
  assert.deepEqual(C.balanceFaults(),[]);
});

test('K는 기예마다 하나이고 좁은 범위의 0.05 간격이며 근거가 한 줄씩 있다',()=>{
  for(const [id,{k,why}] of Object.entries(C.BALANCE_K)){
    assert.ok(C.SKILLS[id]&&!C.SKILLS[id].passive,id);
    assert.ok(k>=C.K_RANGE[0]&&k<=C.K_RANGE[1]&&Math.abs(k*20-Math.round(k*20))<1e-9&&k!==1,id);
    assert.ok(why&&!why.includes('\n'),id);
    assert.equal(C.balanceRow(id,1).k,C.balanceRow(id,8).k);
  }
});

test('진단 계수는 실제 규칙이 읽지 않는다',()=>{
  const dir=new URL('../../shared/engine/src/',import.meta.url);
  for(const file of readdirSync(dir))if(file.endsWith('.ts')&&file!=='spBalanceModel.ts')
    assert.doesNotMatch(readFileSync(new URL(file,dir),'utf8'),/spBalanceModel|BALANCE_K|balanceRow/,file);
});
