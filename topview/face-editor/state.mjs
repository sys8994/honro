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
// Controls retain their IDs and ranges. Hwigyeom knotHeight now lifts the back hair. Do not trust a prior hash supplied by an
// imported file, and do not apply these pairs to a future or archived release.
const beforeCharFinal=new Map([
  ['db56df38e5628f678189e51c1cff12c57a378c172421fc75394610168207fa0e',{ // seolo
    baseAssetHash:'60bbce6b64ebba2971445cec25c87b3153bdd25c17f3a43bc0f78c95db84e643',
    basisHash:'181b8793d7220a2b1170976c85fa24218393286aad6c417fa77016c8b795e07c'}],
  ['57fb7c9ae85d4d91f8ec9db1a8aa199e4b6c6741f323e277bb9edc2956be9e7d',{ // damheo
    baseAssetHash:'086a8ba3c8eadbadb657b85c7dfbd535ed15a8962a8e3558cb8e4f034f759513',
    basisHash:'f60990e6cceac6d930760b5aa27fe6659e72263f91b7db1b1624d648b3ae5e68'}],
  ['fe79d9843b7cb0ce3cf60a5d2f5b03d5b8884bc13db1795ac7f71683517b297d',{ // hwigyeom
    baseAssetHash:'6a5bae0643f84eed103dba4cdfb98b7e948e35cc906f9daec40433a5b4d5cd09',
    basisHash:'54a09687854b3840422878e01cba4ab2b329ac944791145d5c6ec3f889602c70'}],
]);
const beforePolish=new Map([
  ['972db35d8d8ade93484756728a467242bcdb7fc73865c020167dc04bdb049972',{ // seolo
    baseAssetHash:'db56df38e5628f678189e51c1cff12c57a378c172421fc75394610168207fa0e',
    basisHash:'84dd76939181cfac5d620554b299b10f1244f050aa75c6ab849191bc260a0e43'}],
  ['42ce6b2ca7d2c302242b7010864bd8460db07525b10b4e1018cb3f7fb62feb0a',{ // damheo
    baseAssetHash:'57fb7c9ae85d4d91f8ec9db1a8aa199e4b6c6741f323e277bb9edc2956be9e7d',
    basisHash:'3989a6c95698c339a1f9610c1faf27c0aaa4386ea720bc19ae885b56d76f807f'}],
  ['6ebee7fefb50429d67af3f87086f05eabf51c75d0f5da6018bf631f6a67d949f',{ // hwigyeom
    baseAssetHash:'fe79d9843b7cb0ce3cf60a5d2f5b03d5b8884bc13db1795ac7f71683517b297d',
    basisHash:'3551bda7bb96d94db14e3b59fdd7b07ae6ebf404bde70d06264d10792822bdbc'}],
]);
// 2026-12-16: Seolo's nape seam closed and relaxed behind the face; the 35 face/hair fields are unchanged.
const beforeNapeSeam=new Map([
  ['d56ce26ecb8452ed95edde8b1db0cf2b805f414e136b873d52b829d75a3494e5',{ // seolo
    baseAssetHash:'972db35d8d8ade93484756728a467242bcdb7fc73865c020167dc04bdb049972',
    basisHash:'8d7b91d9a80b2e63780ee426b37afd1271d855fdc2613833f94aba60f050b2aa'}],
]);
// CHARACTER-OPT keeps the exact controls and facial samples.
const beforeCharacterOpt=new Map([
  ['97bbec5dfba91ddafd6f4443b604c698a00ddce6f749181c40ad4029d5e80495',{ // seolo
    baseAssetHash:'d56ce26ecb8452ed95edde8b1db0cf2b805f414e136b873d52b829d75a3494e5',
    basisHash:'f28b60b6708fe32114c031a0d92c7468a5e6e3587a3d3cbaf17c17a771047a68'}],
  ['9df457f590f8f5d2c48601989bbf0c338eb38e45d0359804adade2003a8315d2',{ // damheo
    baseAssetHash:'42ce6b2ca7d2c302242b7010864bd8460db07525b10b4e1018cb3f7fb62feb0a',
    basisHash:'579b5b37bb6a1287ce5953a9a92b06398d2b9a5bb24fe43cf05fea15b519b496'}],
  ['e776a409db1b86542fae09a400c508861503a58bc15cd8c76cd06864d72654c6',{ // hwigyeom
    baseAssetHash:'6ebee7fefb50429d67af3f87086f05eabf51c75d0f5da6018bf631f6a67d949f',
    basisHash:'31e467115d9c8a37fa0418e0fb97909cc72302d7e866c3524aba534b1c26110d'}],
]);
// Newest release first. Each maps a shipped asset to the one it replaced.
const beforeCervical=new Map([
  ['10b4785de02c0def2bebe45a1afd75bbc7b6901746e2a198c1c36f043bad0210',{
    baseAssetHash:'97bbec5dfba91ddafd6f4443b604c698a00ddce6f749181c40ad4029d5e80495',
    basisHash:'6536b7e08515a6392611ac6f10373c3638797d0019e82e9f7274e0b762e401fc'}],
]);
// Seolo's clothes were cut closer and his chosen brow and mouth became the model's own.
// The controls push the same places by the same amounts, so what the model now has of its own is taken off a draft.
const beforeFieldFit=new Map([
  ['c7eab761d2b5edbfd6597f7a43ee5749ddc3acc1213b40472ee17b36432761f7',{
    baseAssetHash:'10b4785de02c0def2bebe45a1afd75bbc7b6901746e2a198c1c36f043bad0210',
    basisHash:'5a308657597a613b0ee8e4840adc6fef54935506c4243f34a14faa946ab2e6c3'}],
]);
// Both long coats hang from the hips behind the legs; faces and controls are unchanged.
const beforeCoatDrape=new Map([
  ['18c6c0257d1f9735560c8e993427d78be3870abdeb8178b438dbc6d90baaa3b6',{ // damheo
    baseAssetHash:'9df457f590f8f5d2c48601989bbf0c338eb38e45d0359804adade2003a8315d2',
    basisHash:'ff25c489e5ddc5b6e56b9cf327cbc06c1fe9bee79f0d6332b3f5c8012eaa7b1e'}],
  ['173881b9173df6ea0c42a00243054de2715146f6055a50378e77719383397676',{ // hwigyeom
    baseAssetHash:'e776a409db1b86542fae09a400c508861503a58bc15cd8c76cd06864d72654c6',
    basisHash:'692fd9b787527fc7c54b226b03a67772f55172bc019084bb7abac89a9033fcde'}],
]);
// The faces were repainted from the approved portraits; shapes and controls are unchanged.
const beforePaintedFace=new Map([
  ['a31576326b405c00f44d0f0d276108410aa75e4f38ace560d477122f4cac4f0d',{ // hwigyeom
    baseAssetHash:'173881b9173df6ea0c42a00243054de2715146f6055a50378e77719383397676',
    basisHash:'1ad79bee1b03eda78572ce2643709511b30b1a515b7d67a21805cab9bdd2a2a6'}],
  ['6d76893ed4affd903a81b6792e0c9a3ddfc1ae35d1cc8e05566ffde93cdb3343',{ // damheo
    baseAssetHash:'18c6c0257d1f9735560c8e993427d78be3870abdeb8178b438dbc6d90baaa3b6',
    basisHash:'4142ee098357f2a35276f9c05ff5f52c1bc8bfdf00861985408b0b93153e40a6'}],
]);
// The robe's lining hangs further inside; the face and its controls are unchanged.
const beforeInnerLining=new Map([
  ['5ec4f0ed18580eaa64e1908f2286bbb62a1ce0c1cf4601914c43bc8d2d5b8498',{ // hwigyeom
    baseAssetHash:'a31576326b405c00f44d0f0d276108410aa75e4f38ace560d477122f4cac4f0d',
    basisHash:'54a1fc6819d64739d7e70430910b16478d11207690ac38e91e466a4d57e46227'}],
]);
// The sleeves are seated in the shoulder and the coat falls straight; the face and its controls are unchanged.
const beforeRobeFit=new Map([
  ['17e1e48e6791cfe9f59bb48278b01b4bc6e52835041ab9fccff7698ee318b2e9',{ // damheo
    baseAssetHash:'6d76893ed4affd903a81b6792e0c9a3ddfc1ae35d1cc8e05566ffde93cdb3343',
    basisHash:'3437e6ab489dac6e12da299450a09ba2f775eaa5e2ef8d53e3b49c2b4536a9d4'}],
]);
const releases=[beforeRobeFit,beforeInnerLining,beforePaintedFace,beforeCoatDrape,beforeFieldFit,beforeCervical,beforeCharacterOpt,beforeNapeSeam,beforePolish,beforeCharFinal];
const fieldFace={browAngle:-.86,browGap:.52,browHeight:.32,glabellaTension:-.85,eyeOpeningHeight:-.14,mouthCorner:.82,lipFullness:.26,chinDepth:-.38};
const [{baseAssetHash:beforeField}]=beforeFieldFit.values();
// What a draft left alone follows the model.
function offFieldFace(state,basis){
  const bases=previousBases(basis.baseAssetHash).map(old=>old.baseAssetHash),field=bases.indexOf(beforeField),at=bases.indexOf(state.baseAssetHash);
  if(field<0||at>=0&&at<field)return state;
  const limits=new Map(basis.controls.map(control=>[control.id,control]));
  const take=parameters=>Object.fromEntries(Object.entries(parameters).map(([id,value])=>{
    const {min=-1,max=1}=limits.get(id)??{};
    return [id,value&&id in fieldFace?Math.round(Math.max(min,Math.min(max,value-fieldFace[id]))*1e4)/1e4:value];
  }));
  return {...state,parameters:take(state.parameters),history:state.history.map(row=>({...row,parameters:take(row.parameters)}))};
}
function previousBases(hash){
  const out=[];
  for(const release of releases){
    const old=release.get(hash);
    if(old){out.push(old);hash=old.baseAssetHash;}
  }
  return out;
}
const compatibleBase=(state,basis)=>[...previousBases(basis?.baseAssetHash),basis?.compatiblePortrait]
  .find(old=>old&&state?.baseAssetHash===old.baseAssetHash);

export function draftScopes(bases,current) {
  const scopes=new Set([current]),heads=new Map([...bases].map(([id,basis])=>[id,basis.baseAssetHash]));
  let prior=current;
  for(const release of releases){
    for(const [id,hash] of heads){
      const old=release.get(hash);
      if(old){prior=prior.replace(hash,old.baseAssetHash);heads.set(id,old.baseAssetHash);}
    }
    scopes.add(prior);
  }
  const seolo=bases.get('seolo');
  if(seolo?.compatiblePortrait){
    const hash=previousBases(seolo.baseAssetHash).at(-1)?.baseAssetHash??seolo.baseAssetHash;
    scopes.add(prior.replace(hash,seolo.compatiblePortrait.baseAssetHash));
  }
  return [...scopes];
}

export function migrateV7Session(state,basis) {
  const old=compatibleBase(state,basis);
  if(old){
    validateSession(state,{...basis,...old});
    return validateSession({...offFieldFace(state,basis),baseAssetHash:basis.baseAssetHash,basisHash:basis.basisHash},basis);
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
  for(const id of ['seolo','damheo','hwigyeom']){
    const basis=bases.get(id),state=bundle?.sessions?.[id];
    if(!compatibleBase(state,basis))continue;
    const migrated=migrateV7Session(state,basis);
    bundle={...bundle,sessions:{...bundle.sessions,[id]:migrated}};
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
