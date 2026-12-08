export const groups = {
  all: '얼굴 전체', head: '이마', cheek: '광대·볼', jaw: '턱',
  eye: '눈매', nose: '코', mouth: '입'
};

const FILE_VERSION = 1;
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
    schemaVersion: FILE_VERSION, characterId: basis.characterId, baseAssetHash: basis.baseAssetHash,
    basisHash: basis.basisHash, parameters, lockedIds: [], activeGroup: 'all', variation: .4,
    mode: 'explore', comparison: 2, generation: 0, seed, rejected: 0,
    cursor: 0, history: [{parameters, lockedIds: [], action: 'start'}]
  };
}

export function validateSession(state, basis) {
  const ids = basis.controls.map(({id}) => id);
  const checkParameters = parameters => sameKeys(parameters, ids) &&
    ids.every(id => Number.isFinite(parameters[id]) && Math.abs(parameters[id]) <= 1);
  const checkLocks = locked => Array.isArray(locked) && locked.every(id => ids.includes(id)) &&
    new Set(locked).size === locked.length;
  const sameBasis = candidate => state?.baseAssetHash === candidate.baseAssetHash &&
    state?.basisHash === candidate.basisHash;
  if (state?.schemaVersion !== FILE_VERSION || state.characterId !== basis.characterId ||
      !sameBasis(basis) && !basis.compatibleSessions?.some(sameBasis)) {
    throw new Error('이 JSON의 설오 모델, 기저 또는 파일 버전이 현재 버전과 다릅니다.');
  }
  if (!sameKeys(state, Object.keys(newSession(basis, 0))) || !checkParameters(state.parameters) ||
      !checkLocks(state.lockedIds) || !Object.hasOwn(groups, state.activeGroup) ||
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
  return sameBasis(basis) ? state : {
    ...state, baseAssetHash: basis.baseAssetHash, basisHash: basis.basisHash
  };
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
    !state.lockedIds.includes(id) && (state.activeGroup === 'all' || state.activeGroup === group));
  if (!eligible.length || state.mode === 'adjust') return list;
  const rand = randomFor(state.seed, state.generation);
  const count = state.comparison - 1;
  for (let candidate = 0; candidate < count; candidate++) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const diverse = candidate === 2;
      const broad = (diverse && state.activeGroup === 'all' && rand() < .55) ||
        (state.comparison === 2 && state.activeGroup === 'all' && rand() < .10);
      const pool = [...eligible];
      const n = broad ? pool.length : Math.min(pool.length, diverse ? 2 : 1 + Math.floor(rand() * 3));
      const variant = {...state.parameters};
      for (let i = 0; i < n; i++) {
        const [{id, variationScale}] = pool.splice(Math.floor(rand() * pool.length), 1);
        const value = variant[id];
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
