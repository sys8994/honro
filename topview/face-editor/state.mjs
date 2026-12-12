import {EVALUATOR_VERSION, groups, heroes, inScope} from './catalog.mjs';
import {V7_ID,V7_R1_ID,V7_DIRECT_ID,V7_WIDE_ID,v7R1Basis,v7Basis,directBasis,migrateV7Parameters} from './sodan-v7.mjs';
import {f03R6Basis,f03R2Basis,F03_R2_ID} from './sodan-f03.mjs';
import {SODAN_R6_BASIS_HASH,SODAN_USER_PRESET} from './sodan-user-preset.mjs';
export {groups};
export const FILE_VERSION = 2;
export const MAX_FILE_BYTES = 32 * 1024 * 1024;
export const BUNDLE_FORMAT = 'honro-hce';
const bundleVersion = 1;
const characterIds = Object.keys(heroes);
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
    mode: 'explore', comparison: 2, exploration: 'core', generation: 0, seed, rejected: 0,
    cursor: 0, history: [{parameters, lockedIds: [], action: 'start'}]
  };
}

export function validateSession(state, basis) {
  const ids = basis.controls.map(({id}) => id);
  const checkParameters = parameters => sameKeys(parameters, ids) &&
    basis.controls.every(({id,discrete,min=-1,max=1}) => discrete ? [0,1].includes(parameters[id]) :
      Number.isFinite(parameters[id]) && parameters[id]>=min && parameters[id]<=max);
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
      !['core', 'all'].includes(state.exploration) ||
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

export function bundleOf(sessions, selected, visited) {
  return {format: BUNDLE_FORMAT, schemaVersion: bundleVersion, evaluatorVersion: EVALUATOR_VERSION,
    selected, visited: characterIds.filter(id=>visited.has(id)),
    sessions: Object.fromEntries(characterIds.map(id=>[id,sessions.get(id)]))};
}

export function validateBundle(bundle, bases) {
  if (!sameKeys(bundle, ['format', 'schemaVersion', 'evaluatorVersion', 'selected', 'visited', 'sessions']) ||
      bundle.format !== BUNDLE_FORMAT || bundle.schemaVersion !== bundleVersion || bundle.evaluatorVersion !== EVALUATOR_VERSION)
    throw new Error('현재 HCE에서 저장한 4인 통합 JSON을 선택하세요.');
  if (!sameKeys(bundle.sessions, characterIds) || !Array.isArray(bundle.visited) ||
      !bundle.visited.includes(bundle.selected) || new Set(bundle.visited).size !== bundle.visited.length ||
      !bundle.visited.every(id=>characterIds.includes(id))) throw new Error('4인 세션 또는 방문한 캐릭터 정보가 올바르지 않습니다.');
  for (const id of characterIds) {
    const state = validateSession(bundle.sessions[id], bases.get(id));
    if (bundle.visited.includes(id)) continue;
    const initial = newSession(bases.get(id),state.seed);
    if (!equal(state.parameters,initial.parameters) || state.lockedIds.length || state.history.length!==1 ||
        state.activeGroups.length!==1 || state.activeGroups[0]!=='all' || state.variation!==initial.variation ||
        state.mode!==initial.mode || state.comparison!==initial.comparison || state.exploration!==initial.exploration ||
        state.generation!==0)
      throw new Error(`${heroes[id]}의 미방문 세션은 초기 상태여야 합니다.`);
  }
  return bundle;
}

// R1/R2 sessions keep their original identities and are validated before
// migration. R3 values encode the *effective* old coefficient divided by
// its independently calibrated gain; every history record is converted.
function priorV7Basis(state,basis){
  if(state?.candidateId===V7_R1_ID&&basis.r1BasisHash)return v7R1Basis(basis.r1BasisHash);
  if(state?.candidateId===V7_ID&&basis.r2BasisHash)return v7Basis(basis.r2BasisHash);
  if(state?.candidateId===V7_DIRECT_ID&&basis.r3BasisHash)return directBasis(basis.r3BasisHash);
  return null;
}
// The repair retains the R6 controls and their coefficients. Validate the old
// source identity first, then retain the full history and locks verbatim.
function priorF03Basis(state,basis){
  if(!basis?.f03||!basis.userDefault)return null;
  if(state?.candidateId===F03_R2_ID)return f03R2Basis('bdbf4512951e0c0a21dc82a6f42b504b56c2748a7916f990cd3bc1bc89e68c63');
  if(state?.candidateId===basis.candidateId&&state.basisHash==='5191157163f728235e1a7b96f0e578e5a5ae00fdbde8a8a3a589727c7481175a')return {...basis,basisHash:state.basisHash};
  const previous=f03R6Basis(SODAN_R6_BASIS_HASH);
  return state?.candidateId===previous.candidateId?previous:null;
}
export function migrateV7Session(state,basis) {
  const old=basis?.compatiblePortrait;
  if(old&&state?.baseAssetHash===old.baseAssetHash){
    validateSession(state,{...basis,...old});
    return validateSession({...state,baseAssetHash:basis.baseAssetHash,basisHash:basis.basisHash},basis);
  }
  const previousF03=priorF03Basis(state,basis);
  if(previousF03){
    validateSession(state,previousF03);
    return validateSession({...state,candidateId:basis.candidateId,
      baseAssetHash:basis.baseAssetHash,basisHash:basis.basisHash},basis);
  }
  if(basis?.candidateId===V7_DIRECT_ID||basis?.candidateId===V7_WIDE_ID){
    const previous=priorV7Basis(state,basis);
    if(!previous)return validateSession(state,basis);
    validateSession(state,previous);
    const convert=previous.candidateId===V7_DIRECT_ID?p=>({...p}):migrateV7Parameters;
    return validateSession({...state,candidateId:basis.candidateId,basisHash:basis.basisHash,
      parameters:convert(state.parameters),
      history:state.history.map(r=>({...r,parameters:convert(r.parameters)}))},basis);
  }
  if(state?.candidateId!==V7_R1_ID||basis?.candidateId!==V7_ID)return validateSession(state,basis);
  if(!basis.r1BasisHash)throw Error('이전 V7 기저의 해시를 확인할 수 없습니다.');
  validateSession(state,v7R1Basis(basis.r1BasisHash));
  const addControls=parameters=>({...zeroParameters(basis),...parameters});
  return validateSession({...state,candidateId:basis.candidateId,basisHash:basis.basisHash,
    parameters:addControls(state.parameters),history:state.history.map(r=>({...r,parameters:addControls(r.parameters)}))},basis);
}
export function migrateV7Bundle(bundle,bases) {
  const seolo=bases.get('seolo'),old=seolo?.compatiblePortrait;
  if(old&&bundle?.sessions?.seolo?.baseAssetHash===old.baseAssetHash){
    const migrated=migrateV7Session(bundle.sessions.seolo,seolo);
    bundle={...bundle,sessions:{...bundle.sessions,seolo:migrated}};
  }
  const current=bases.get('sodan'),session=bundle?.sessions?.sodan;
  if(!current||!session)return validateBundle(bundle,bases);
  const previousBasis=priorF03Basis(session,current)||
    ([V7_DIRECT_ID,V7_WIDE_ID].includes(current.candidateId)?priorV7Basis(session,current):
    session.candidateId===V7_R1_ID&&current.candidateId===V7_ID?v7R1Basis(current.r1BasisHash):null);
  if(!previousBasis)return validateBundle(bundle,bases);
  const previous=new Map(bases);
  previous.set('sodan',previousBasis);
  validateBundle(bundle,previous);
  return validateBundle({...bundle,sessions:{...bundle.sessions,sodan:migrateV7Session(session,current)}},bases);
}

export function bundleText(bundle, bases) {
  const text = JSON.stringify(validateBundle(bundle,bases))+'\n';
  if (new TextEncoder().encode(text).length > MAX_FILE_BYTES)
    throw new Error('4인 JSON이 32 MiB 한도를 넘었습니다. 이전 저장은 보존됩니다.');
  return text;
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
  const available = basis.controls.filter(({id, group}) =>
    !state.lockedIds.includes(id) && inScope(state.activeGroups, group));
  const essential = available.filter(control=>!control.detail);
  const eligible = state.exploration === 'core' && essential.length ? essential : available;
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
        const [{id, variationScale, discrete, min=-1, max=1}] = pool.splice(Math.floor(rand() * pool.length), 1);
        const value = variant[id];
        if(discrete){
          if(!broad||rand()<.12)variant[id]=1-value;
          continue;
        }
        let direction = rand() < .5 ? -1 : 1;
        const strength = (broad ? .28 : diverse ? 1.30 : .80) * state.variation * variationScale;
        const delta = Math.min(1, strength * (.35 + .65 * rand()))*(max-min)/2;
        if (value + direction * delta > max || value + direction * delta < min) direction *= -1;
        variant[id] = Math.round(Math.max(min,Math.min(max,value + direction * delta))*10000)/10000;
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

export function applySodanUserDefault(state,basis) {
  if(!basis?.f03||!basis.userDefault)throw new Error('사용자 기본 얼굴을 적용할 수 있는 소단 기저가 아닙니다.');
  const parameters={...zeroParameters(basis),...SODAN_USER_PRESET};
  for(const id of state.lockedIds)parameters[id]=state.parameters[id];
  return commitParameters({...state,mode:'adjust',activeGroups:['headAll']},parameters,'adjust');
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
