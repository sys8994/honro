// Turns core values into the words of the camp window. Nothing here decides a rule.
export const METRE = 112.5;

export function metres(value) {
  return value > 0 && value < 1 ? '1m 미만' : `${Math.round(value)}m`;
}

// Growth rows that need plainer names. Everything else keeps the core's label.
const names = {
  'MP': '기력 소모', '기력': '기력 소모', '피해에 따른 체력 회수': '체력 흡수', '피해에 따른 기력 회수': '기력 흡수',
  '충격량': '평사 대비 충격', '모서리': '모서리 폭', '면': '면 두께', '피해 증폭': '체력 1%당 피해', '기초 HP': '기초 체력',
  '최대 HP': '최대 체력', '불굴 잔여 HP': '남는 체력', '미스 환급': '기력 환급', '완성에 필요한 소비 기력': '주천에 필요한 기력',
  '기억하는 과거 내 턴': '추적 기간', '주박 대상 우선 탐색': '탐색 거리', '주박 대상 소환 피해': '주박 적 추가 피해',
  '점프 소비': '도약 이동력 소모', '점프 높이 계수': '도약 높이'
};
// Fixed conditions worth reading that the description does not already state.
const conditions = {
  '보스 추가 피해': '우두머리 추가 피해', '방어 무시': '방어 무시',
  '속발 / 최대 축세 피해': '짧게 / 길게 모은 피해', '속발 비용': '짧게 벨 때 기력', '속발 수세': '짧게 벤 뒤',
  '축세 빈틈': '길게 벤 뒤', '급강하 위력': '급강하 피해', '재입력 없음': '급강하하지 않으면',
  '한도': '방호 한도', '후속 감쇠': '후속 화살 위력', '이전 턴마다 감쇠': '지난 턴마다 위력', '전체 방어 상한': '방어율 상한',
  '적 이동 둔화': '적 이동 둔화', '라운드당 저주 피해': '라운드당 저주 피해', '지박령 동시 수': '지박령 수',
  '나가는 피해': '나갈 때 피해', '공중·배우 접촉 폭발': '적에게 닿은 폭발', '지형 접촉': '지형에 닿으면',
  '내부 감속': '진 안 감속', '내부 이동력 감소': '진 안 이동력 감소', '최소 위력': '최소 위력'
};
const worldLength = /^(효과 반경|근접 사거리|도약 거리|번개 거리|검압 전체 길이|검압 두께|원호 길이|원호 두께|원주 두께|기선 두께)$/;

/** A value as shown, plus the number behind it so a hidden change can still be reported. */
export function readable(label, value) {
  let length = null;
  if (worldLength.test(label) && /^[\d.]+$/.test(value)) length = value / METRE;
  else {
    const metric = /^([\d.]+) ?m$/.exec(value), world = /^([\d.]+) 거리$/.exec(value);
    if (metric) length = +metric[1];
    if (world) length = world[1] / METRE;
  }
  if (length !== null) return {text: metres(length), length};
  const push = /^평사의 ([\d.]+)배 × ([\d.]+)%$/.exec(value);
  if (push) return {text: `${+(push[1] * push[2] / 100).toFixed(1)}배`};
  const sacrifice = /^1 \+ ([\d.]+) ×/.exec(value);
  if (sacrifice) return {text: `+${sacrifice[1]}%`};
  if (/^추가/.test(label) && /^[\d.]+%p$/.test(value)) return {text: '+' + value};
  return {text: plainUnits(value)};
}

function plainUnits(value) {
  return value.replace(/([\d.]+)~([\d.]+) ?m(?![a-z])/g, (_, a, b) => `${Math.round(a)}~${Math.round(b)}m`)
    .replace(/(\d+\.\d+) m\b/g, (_, n) => metres(+n))
    .replace(/(^|\s)HP\b/g, '$1체력').replace(/^([\d.]+%) 최대 체력$/, '최대 체력의 $1').replace(/배우/g, '적');
}

const number = text => parseFloat(/-?[\d.]+/.exec(text.replace(/,/g, ''))?.[0]);

/**
 * Current and next rank side by side. rowsAt is the core's own row builder,
 * so a balance change needs no edit here.
 */
export function growthTable(rowsAt, rank, {basic = false, max = 8} = {}) {
  const first = rowsAt(1), last = new Map(rowsAt(max).map(row => [row.label, row.value]));
  const now = new Map(rowsAt(Math.max(1, rank)).map(row => [row.label, row.value]));
  const next = basic || rank >= max ? null : new Map(rowsAt(rank + 1).map(row => [row.label, row.value]));
  const growth = [], fixed = [], blast = now.get('효과 반경');
  for (const {label, value} of first) {
    const varies = !basic && last.get(label) !== value;
    if (varies || basic && /^(기본 피해|MP|기력|효과 반경|근접 사거리)$/.test(label)) {
      if (label === '폭발 반경' && now.get(label) === blast) continue;
      // A tail that never changes is a condition, already told by the description.
      const [head, ...tail] = value.split(' · '), same = tail.length && last.get(label)?.endsWith(' · ' + tail.join(' · '));
      const trim = text => same && label !== '감속' ? text.split(' · ')[0] : text;
      const a = readable(label, trim(now.get(label))), b = next && readable(label, trim(next.get(label)));
      const changed = !!b && rank > 0 && now.get(label) !== next.get(label);
      const hidden = changed && a.text === b.text && a.length !== undefined;
      const rises = changed && (a.length !== undefined ? b.length > a.length : number(b.text) > number(a.text));
      const comparable = Number.isFinite(number(a.text)) && Number.isFinite(number(b?.text ?? ''));
      growth.push({
        label: names[label] || label,
        now: rank || basic ? a.text : '—',
        next: b && (hidden ? `1m 미만 ${rises ? '증가' : '감소'}` : b.text),
        change: rank === 0 && b ? 'gain' : changed && (hidden || a.text !== b.text) ? 'gain' : '',
        arrow: changed && !hidden && comparable && a.text !== b.text ? rises ? '↑' : '↓' : ''
      });
    } else if (!varies && conditions[label] && value !== '0') fixed.push({label: conditions[label], value: plainUnits(value)});
  }
  return {growth, fixed};
}

export const statLabels = {
  hp: '체력', mp: '기력', attack: '공격 배율', armor: '방어율', critChance: '치명 확률', critMultiplier: '치명 배율',
  move: '이동 거리', regen: '턴당 기력 회복', cost: '기력 소모 감소'
};
const trim = (value, digits) => String(+value.toFixed(digits));
export function statText(key, value) {
  if (key === 'move') return metres(value / METRE);
  if (key === 'armor' || key === 'critChance') return trim(value * 100, 1) + '%';
  if (key === 'attack' || key === 'critMultiplier') return trim(value, 2) + '×';
  if (key === 'cost') return trim(value, 1) + '%';
  return trim(value, key === 'regen' ? 1 : 0);
}

/** Compare two stat blocks; all=false keeps only what the change actually moves. */
export function statTable(before, after, {all = false} = {}) {
  const rows = [];
  for (const [key, label] of Object.entries(statLabels)) {
    const a = before[key] ?? 0, b = after ? after[key] ?? 0 : a;
    if (key === 'cost' && !a && !b) continue;
    const now = statText(key, a), then = statText(key, b), moved = Math.abs(b - a) > 1e-9;
    const shown = moved && (key === 'move' || now !== then);
    if (!shown && !all) continue;
    rows.push({key, label, now, next: !shown ? '—' : now === then ? `1m 미만 ${b > a ? '증가' : '감소'}` : then,
      change: shown ? b > a ? 'gain' : 'loss' : '', arrow: shown && now !== then ? b > a ? '↑' : '↓' : ''});
  }
  return rows;
}

const optionNames = {
  hp: '체력', mp: '기력', attack: '공격', armor: '방어', move: '이동', regen: '턴당 기력 회복', crit: '치명 확률',
  critMult: '치명 배율', cost: '기력 소모'
};
export function optionText({key, label, value, unit}) {
  return `${optionNames[key] || label} ${key === 'cost' ? '−' : '+'}${value}${unit === '고정' ? '' : unit === '배 가산' ? '배' : unit}`;
}
