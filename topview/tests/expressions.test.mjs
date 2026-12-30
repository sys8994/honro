import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {expressionOf,expressions,telling} from '../src/expressions.mjs';

test('every line given its face by hand is still spoken, and gets that face',async()=>{
  const folder=new URL('../generated/',import.meta.url),names=(await readdir(folder)).filter(name=>/narrative\..*\.json$/.test(name));
  const spoken=(await Promise.all(names.map(name=>readFile(new URL(name,folder),'utf8')))).join('\n');
  let seen=0;
  for(const [words,mood] of telling){
    assert.ok(expressions[mood],mood);
    for(const line of words.source.slice(1,-1).split('|').map(part=>part.replaceAll('\\',''))){
      assert.ok(spoken.includes(line),`nobody says: ${line}`);
      assert.equal(expressionOf(line),mood,line);seen++;
    }
  }
  assert.ok(seen>120);
});

test('words that only look like a feeling are not taken for one',()=>{
  for(const [line,not] of [['담허: 무덤일세. 누구 것인지는 아무도 모르고.','alert'],['비켜서게.','anger'],['안 무서워요.','fear'],['물이 묻어 있었소.','sad'],['도식: 다 쓰러졌어요! ...활 솜씨가 여전하네.','worry']])
    assert.notEqual(expressionOf(line),not,line);
});
