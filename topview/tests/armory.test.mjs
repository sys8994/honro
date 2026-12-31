import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {effectCopy, heroCopy, skillCopy} from '../src/armory-copy.mjs';
import {growthTable, metres, optionText, readable, statTable} from '../src/armory-format.mjs';

const built = await buildCore({topview: true});
const C = vm.runInNewContext(`${built.source ?? built}\nHONRO_CORE;`, {console});
const shown = [...C.TALENTS.map(t => t.id), ...C.CLASS_IDS.map(cls => C.baseSkill(cls))];

test('the armory covers each player skill once and excludes NPC records', () => {
  assert.equal(new Set(shown).size, 84);
  assert.deepEqual([...shown].sort(), Object.keys(skillCopy).sort());
  assert.deepEqual([...shown].sort(), Object.keys(C.SKILLS).filter(k => !C.SKILLS[k].enemyOnly).sort());
  for (const id of shown) {
    assert.ok(C.SKILLS[id].desc && C.SKILLS[id].name, id);
    assert.equal(C.TALENT_MAP[id]?.name ?? C.SKILLS[id].name, C.SKILLS[id].name);
  }
  assert.equal(C.SKILLS.A09.name, '휘돌이시');
  assert.equal(C.SKILLS.M12.name, '사면파');
  assert.equal(C.SKILLS.AP05.name, '살흔');
  assert.equal(C.SKILLS.MP05.name, '잇진');
});

test('every learnable skill and hero has its camp copy', () => {
  assert.equal(shown.filter(id => !skillCopy[id]?.[0] || !skillCopy[id]?.[1]).join(), '');
  assert.deepEqual(Object.keys(skillCopy).filter(id => !C.SKILLS[id]), []);
  assert.deepEqual(Object.keys(heroCopy).sort(), ['archer', 'knight', 'mage', 'occultist']);
});

test('distances read as whole metres, and small ones never as zero', () => {
  assert.equal(metres(.4), '1m 미만');
  assert.equal(metres(15.6), '16m');
  for (const id of shown) {
    for (let rank = 0; rank <= 8; rank++) {
      const {growth, fixed} = growthTable(r => C.skillEffectRows(id, r), rank, {basic: !!C.SKILLS[id].basic});
      for (const text of [...growth.flatMap(r => [r.now, r.next ?? '']), ...fixed.map(r => r.value)]) {
        assert.doesNotMatch(text, /\d+\.\d+ ?m(?![a-z])|(^|[^\d.])0m|\d\.\d{3,}|NaN|undefined/, `${id} ${rank} ${text}`);
      }
    }
  }
  assert.doesNotMatch(readable('효과 반경', '45').text, /^0/);
});

test('the last rank and the fixed basics promise nothing further', () => {
  for (const id of shown) {
    const basic = !!C.SKILLS[id].basic, table = growthTable(r => C.skillEffectRows(id, r), basic ? 1 : 8, {basic});
    assert.ok(table.growth.every(row => !row.next && !row.arrow), id);
  }
});

test('a hidden growth is still told, in metres', () => {
  const rows = rank => [{label: '효과 반경', value: String(112.5 * (3 + rank / 10))}];
  assert.deepEqual(growthTable(rows, 1).growth, [{label: '효과 반경', now: '3m', next: '1m 미만 증가', change: 'gain', arrow: ''}]);
});

test('stat comparison follows the core and marks a loss', () => {
  const hero = C.newHero?.('archer') ?? {xp: 0, ranks: {}, statTraining: 0};
  const now = {...C.heroStats(hero, 'archer'), cost: 0}, then = {...C.heroStats({...hero, statTraining: 1}, 'archer'), cost: 0};
  assert.ok(statTable(now, then).some(row => row.change === 'gain'));
  assert.ok(statTable(then, now).some(row => row.change === 'loss'));
  assert.deepEqual(statTable(now, now), []);
});

test('equipment text has no engine wording left', () => {
  // These lines are rewritten for the field by install.mjs; its text must have copy as well.
  const rewritten = new Set(['da_stake', 'da_sky', 'hw_takeoff', 'so_land', 'co_jump', 'co_soul']);
  const lines = C.EQUIPMENT_EFFECTS?.filter(e => !rewritten.has(e.effectId)) ?? Object.values(C.EQUIPMENT_EFFECT_MAP).filter(e => !rewritten.has(e.effectId));
  assert.ok(lines.length > 20);
  assert.equal(lines.filter(e => e.limit && !effectCopy[e.limit]).map(e => e.effectId).join(), '');
  const install = fs.readFileSync(new URL('../src/install.mjs', import.meta.url), 'utf8');
  for (const id of rewritten) assert.ok(install.includes(id), id);
  for (const item of C.EQUIPMENT_ITEMS) for (const option of item.basicOptions) assert.doesNotMatch(optionText(option), /undefined|NaN/);
});
