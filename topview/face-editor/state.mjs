import {EVALUATOR_VERSION, groups, inScope} from './catalog.mjs';
export {groups};
export const FILE_VERSION = 2;
export const MAX_FILE_BYTES = 32 * 1024 * 1024;
const MIN_VARIATION = 0.05;
export const zeroParameters = basis => Object.fromEntries(basis.controls.map(({id}) => [id, 0]));
const equal = (a, b) => Object.keys(a).every(id => a[id] === b[id]);
const uint32 = value => Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
const counter = value => Number.isSafeInteger(value) && value >= 0;
const sameKeys = (value, keys) => value && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).length === keys.length && keys.every(id => Object.hasOwn(value, id));

export function newSession(basis, seed) {
  const parameters = zeroParameters(basis);
  return {
    schemaVersion: FILE_VERSION, evaluatorVersion:EVALUATOR_VERSION, characterId: basis.characterId, candidateId:basis.candidateId, baseAssetHash: basis.baseAssetHash,
    basisHash: basis.basisHash, parameters, lockedIds: [], activeGroups: ['all'], variation: .4,
    mode: 'explore', comparison: 2, generation: 0, seed, rejected: 0,
    cursor: 0, history: [{parameters, lockedIds: [], action: 'start'}]
  };
}

export function validateSession(state, basis) {
  const ids = basis.controls.map(({id}) => id);
  const checkParameters = parameters => sameKeys(parameters, ids) &&
    basis.controls.every(({id,discrete}) => discrete ? [0,1].includes(parameters[id]) :
      Number.isFinite(parameters[id]) && Math.abs(parameters[id]) <= 1);
  const checkLocks = locked => Array.isArray(locked) && locked.every(id => ids.includes(id)) &&
    new Set(locked).size === locked.length;
  if(state?.schemaVersion===FILE_VERSION&&state.evaluatorVersion!==EVALUATOR_VERSION)
    throw new Error('이전 HCE 형상 평가기로 저장된 JSON입니다. 동일한 형상을 복원하려면 저장 당시의 HCE를 사용하세요.');
  if (state?.schemaVersion !== FILE_VERSION || state.characterId !== basis.characterId || state.candidateId !== basis.candidateId ||
      state.baseAssetHash !== basis.baseAssetHash || state.basisHash !== basis.basisHash) {
    throw new Error('이 HCE JSON의 캐릭터, 기저 또는 파일 버전이 현재 버전과 다릅니다.');
  }
  if (!sameKeys(state, Object.keys(newSession(basis, 0))) || !checkParameters(state.parameters) ||
      !checkLocks(state.lockedIds) || (!Array.isArray(state.activeGroups) || !state.activeGroups.length ||
        new Set(state.activeGroups).size !== state.activeGroups.length ||
        !state.activeGroups.every(group=>Object.hasOwn(groups,group)&&basis.controls.some(c=>inScope([group],c.group)))) ||
      !Number.isFinite(state.variation) || state.variation < MIN_VARIATION || state.variation > 1 ||
      !['explore', 'adjust'].includes(state.mode) || ![2, 4].includes(state.comparison) ||
      !uint32(state.seed) || !counter(state.generation) || !counter(state.rejected) || state.rejected > state.generation ||
      !Array.isArray(state.history) || !counter(state.cursor) || state.cursor >= state.history.length ||
      !state.history.every((record, i) => sameKeys(record, ['parameters', 'lockedIds', 'action']) &&
        checkParameters(record.parameters) && checkLocks(record.lockedIds) &&
        (i === 0 ? record.action === 'start' : ['choice', 'adjust', 'reset'].includes(record.action))) ||
      !equal(state.parameters, state.history[state.cursor].parameters) ||
      state.lockedIds.length !== state.history[state.cursor].lockedIds.length ||
      !state.lockedIds.every(id => state.history[state.cursor].lockedIds.includes(id))) {
    throw new Error('JSON에 올바르지 않은 파라미터, 잠금 또는 선택 이력이 있습니다.');
  }
  return state;
}

function randomFor(seed, generation) {
  let value = seed ^ Math.imul(generation | 0, 0x9e3779b9) ^ Math.imul(Math.floor(generation / 2 ** 32), 0x632be5ab);
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let next = Math.imul(value ^ value >>> 15, 1 | value);
    next ^= next + Math.imul(next ^ next >>> 7, 61 | next);
    return ((next ^ next >>> 14) >>> 0) / 2 ** 32;
  };
}

export function candidates(state, basis) {
  const list = [state.parameters];
  const eligible = basis.controls.filter(({id, group}) =>
    !state.lockedIds.includes(id) && inScope(state.activeGroups, group));
  if (!eligible.length || state.mode === 'adjust') return list;
  const rand = randomFor(state.seed, state.generation);
  const count = state.comparison - 1;
  for (let candidate = 0; candidate < count; candidate++) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const diverse = candidate === 2;
      const broad = (diverse && state.activeGroups.includes('all') && rand() < .55) ||
        (state.comparison === 2 && state.activeGroups.includes('all') && rand() < .10);
      const pool = [...eligible];
      const n = broad ? pool.length : Math.min(pool.length, diverse ? 2 : 1 + Math.floor(rand() * 3));
      const variant = {...state.parameters};
      for (let i = 0; i < n; i++) {
        const [{id, variationScale, discrete}] = pool.splice(Math.floor(rand() * pool.length), 1);
        const value = variant[id];
        if(discrete){
          if(!broad||rand()<.12)variant[id]=1-value;
          continue;
        }
        let direction = rand() < .5 ? -1 : 1;
        const strength = (broad ? .28 : diverse ? 1.30 : .80) * state.variation * variationScale;
        const delta = Math.min(1, strength * (.35 + .65 * rand()));
        if (Math.abs(value + direction * delta) > 1) direction *= -1;
        variant[id] = Math.round((value + direction * delta) * 10000) / 10000;
      }
      if (!list.some(parameters => equal(parameters, variant))) {
        list.push(variant);
        break;
      }
    }
  }
  return list;
}

export function commitParameters(state, parameters, action) {
  if (equal(state.parameters, parameters)) return state;
  const history = [...state.history.slice(0, state.cursor + 1),
    {parameters, lockedIds: [...state.lockedIds], action}];
  return {...state, parameters, history, cursor: history.length - 1};
}

export function chooseCandidate(state, list, index) {
  if (state.mode !== 'explore' || list.length < 2 || !list[index]) return state;
  const next = index ? commitParameters(state, list[index], 'choice') : {...state, rejected: state.rejected + 1};
  return {...next, generation: state.generation + 1};
}

export function visitHistory(state, cursor) {
  if (!state.history[cursor] || cursor === state.cursor) return state;
  const {parameters, lockedIds} = state.history[cursor];
  return {...state, parameters, lockedIds: [...lockedIds], cursor};
}
