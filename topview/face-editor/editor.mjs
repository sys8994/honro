import {bakeHwigyeom} from './hwigyeom-runtime.mjs';
import {cameraAngles, initialCamera, loadBasis, loadHero, makeViewer} from './view.mjs';
import {
  candidates, chooseCandidate, commitParameters, groups, MAX_FILE_BYTES,
  bundleOf, bundleText, newSession, validateBundle, migrateV7Bundle, zeroParameters, visitHistory,
  applySodanUserDefault
} from './state.mjs';
import {openSessionStore, readDraft, writeDraft} from './session-store.mjs';
import {heroes, inScope, inspection} from './catalog.mjs';
import {bakeV7Glb,bakeV7DirectGlb,bakeV7WideGlb,migrateV7Parameters,V7ShapeRangeError,resolveWideEdit} from './sodan-v7.mjs';
import {bakeF03Glb,F03ShapeRangeError} from './sodan-f03.mjs';
import {bakeSeoloRuntimeGlb} from './seolo-runtime.mjs';
import {bakeDamheoRuntimeGlb} from './damheo-runtime.mjs';
import {SODAN_V8_PRESET} from './sodan-v8-preset.mjs';
import {SODAN_V9_PRESET} from './sodan-v9-preset.mjs';
import {SODAN_V10_PRESET} from './sodan-v10-preset.mjs';
const requestedSodan=new URLSearchParams(location.search).get('sodan');
const sodanMode=['legacy','v7','r6'].includes(requestedSodan)?requestedSodan:'f03';
const legacySodan=sodanMode==='legacy';
const seoloLegacy=new URLSearchParams(location.search).get('seolo')==='legacy';
const seoloPrior=new URLSearchParams(location.search).get('seolo')==='r6';
const hwigyeomLegacy=new URLSearchParams(location.search).get('hwigyeom')==='legacy';
const hwigyeomPrior=new URLSearchParams(location.search).get('hwigyeom')==='mint1';
const damheoLegacy=new URLSearchParams(location.search).get('damheo')==='legacy';
const options={mode:sodanMode,seoloLegacy,seoloPrior,hwigyeomLegacy,hwigyeomPrior,damheoLegacy};
let draftScope='';
const isShapeRangeError=error=>error instanceof V7ShapeRangeError||error instanceof F03ShapeRangeError;

const $ = id => document.getElementById(id);
const stage = $('stage');
const canvas = $('canvas');
const cardElements = [...document.querySelectorAll('[data-choice]')];
const modeButtons = [...document.querySelectorAll('button[data-mode]')];
const frameButtons = [...document.querySelectorAll('[data-frame]')];
const angleButtons = [...document.querySelectorAll('[data-angle]')];
const comparisonButtons = [...document.querySelectorAll('[data-comparison]')];
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const historyLabels = {start: '시작', choice: '후보 채택', adjust: '직접 조정', reset: '값 초기화'};
const enable = elements => elements.forEach(node => { node.disabled = false; });
const pressed = (node, active) => node.setAttribute('aria-pressed', String(active));
const announce = message => { $('feedback').textContent = message; };

let basis, clips, viewer, state, variants, view = initialCamera();
let clip = 'Idle', time = 0, playing = false, historyTimer = 0, draft;
let poseDirty = true, frame = 0, previousFrame = 0, awaitingDraw = false;
let inputReady = false, contextLost = false, drawnRevision=0, shapeWarning=false;
const sliders = new Map();
let renderedHistory;
const bases = new Map();
const sessions = new Map();
let visited = new Set(), database, draftRevision = 0;
let busy = false;
const viewers = new Map();
const requestedHero=new URLSearchParams(location.search).get('hero');
let renderer, selected = Object.hasOwn(heroes,requestedHero)?requestedHero:seoloLegacy||seoloPrior||legacySodan?'seolo':'sodan', hidden = [];
$('legacy-model').href=legacySodan?'./':'?sodan=legacy';
$('legacy-model').textContent=legacySodan?'소단 사용자 기본 얼굴로 돌아가기':'이전 소단 R3 및 기존 JSON 열기';
$('v7-model').href=sodanMode==='v7'?'./':'?sodan=v7';
$('v7-model').textContent=sodanMode==='v7'?'소단 사용자 기본 얼굴로 돌아가기':'이전 소단 V7–V10 편집 및 JSON 열기';
$('r6-model').href=sodanMode==='r6'?'./':'?sodan=r6';
$('r6-model').textContent=sodanMode==='r6'?'소단 사용자 기본 얼굴로 돌아가기':'이전 소단 R6 편집 및 JSON 열기';
const oldHwigyeomLink=new URL(location.href);
oldHwigyeomLink.searchParams.set('hero','hwigyeom');
if(hwigyeomLegacy)oldHwigyeomLink.searchParams.delete('hwigyeom');
else oldHwigyeomLink.searchParams.set('hwigyeom','legacy');
$('hwigyeom-legacy-model').href=oldHwigyeomLink.href;
$('hwigyeom-legacy-model').textContent=hwigyeomLegacy?'휘겸 인게임 얼굴로 돌아가기':'이전 휘겸 R3 편집 및 JSON 열기';
const firstDonorLink=new URL(location.href);
firstDonorLink.searchParams.set('hero','hwigyeom');
if(hwigyeomPrior)firstDonorLink.searchParams.delete('hwigyeom');
else firstDonorLink.searchParams.set('hwigyeom','mint1');
$('hwigyeom-prior-model').href=firstDonorLink.href;
$('hwigyeom-prior-model').textContent=hwigyeomPrior?'휘겸 인게임 얼굴로 돌아가기':'이전 휘겸 1차 두상 편집 및 JSON 열기';
const oldDamheoLink=new URL(location.href);
oldDamheoLink.searchParams.set('hero','damheo');
if(damheoLegacy)oldDamheoLink.searchParams.delete('damheo');
else oldDamheoLink.searchParams.set('damheo','legacy');
$('damheo-legacy-model').href=oldDamheoLink.href;
$('damheo-legacy-model').textContent=damheoLegacy?'담허 인게임 얼굴로 돌아가기':'이전 담허 R3 편집 및 JSON 열기';
const oldSeoloLink=new URL(location.href);if(seoloLegacy)oldSeoloLink.searchParams.delete('seolo');else oldSeoloLink.searchParams.set('seolo','legacy');
$('seolo-legacy-model').href=oldSeoloLink.href;
$('seolo-legacy-model').textContent=seoloLegacy?'설오 최신 인게임 얼굴로 돌아가기':'이전 설오 R3 편집 및 JSON 열기';
const priorLink=new URL(location.href);if(seoloPrior)priorLink.searchParams.delete('seolo');else priorLink.searchParams.set('seolo','r6');
$('seolo-prior-model').href=priorLink.href;$('seolo-prior-model').textContent=seoloPrior?'설오 최신 사용자 기본 얼굴로 돌아가기':'이전 설오 R6 편집 및 JSON 열기';
for(const id of ['legacy-model','v7-model','r6-model']){const url=new URL($(id).href);if(hwigyeomLegacy||hwigyeomPrior)url.searchParams.set('hwigyeom',hwigyeomPrior?'mint1':'legacy');if(seoloLegacy||seoloPrior)url.searchParams.set('seolo',seoloLegacy?'legacy':'r6');if(damheoLegacy)url.searchParams.set('damheo','legacy');$(id).href=url.href;}
$('hero').replaceChildren(...Object.entries(heroes).map(([id,label])=>new Option(label,id)));
const depthFor = {
  face:.90, eye:.92, nose:.92, mouth:.90, hair:.94, brow:.91, headAll:.92,
  upper:.69, lower:.30, clothes:.53, equipment:.57, body:.52
};


function scheduleDraw() {
  if (viewer && !contextLost && !frame) frame = requestAnimationFrame(draw);
}

function draw(now) {
  frame = 0;
  if (playing && previousFrame) {
    const duration = clips.get(clip).duration;
    time += Math.min(.1, (now - previousFrame) / 1000);
    if (time >= duration) {
      time = $('loop').checked ? time % duration : duration;
      if (!$('loop').checked) stopMotion();
    }
    poseDirty = true;
  }
  previousFrame = playing ? now : 0;
  if (poseDirty) {
    viewer.pose(clip, time);
    poseDirty = false;
    updateMotion();
  }
  try{
    if(basis.wide&&draft)settleWideDraft();
    let display=draft?[draft]:variants;
    if(basis.direct&&!basis.wide&&draft){
      try{viewer.check(draft);}
      catch(error){
        if(!isShapeRangeError(error))throw error;
        shapeStatus(error.message,true);
        display=variants;
      }
    }
    viewer.draw(cardElements.slice(0,variants.length),display,view,hidden);
    if(basis.direct){
      const info=viewer.check(display[0]);
      stage.dataset.drawnMaxMm=info.maxMm.toFixed(4);
      if(!shapeWarning){
        const delta=draft&&basis.wide?basis.controls.reduce((v,c)=>Math.max(v,Math.abs(draft[c.id]-state.parameters[c.id])*(c.mmPerUnit??0)),0):0;
        shapeStatus((basis.archivedHwigyeom?'이전 휘겸 1차 두상':basis.runtimeHwigyeom?'현재 인게임 휘겸':basis.runtimeDamheo?'현재 인게임 담허':basis.runtimeSeolo?'현재 인게임 설오':basis.userDefault?'수정된 R6 원천':basis.f03?'R6 얼굴':'V7 기저')+' 대비 최대 변위 '+info.maxMm.toFixed(1)+' mm'+(draft&&basis.wide?' · 현재 조절의 최대 변위 약 '+delta.toFixed(1)+' mm':''));
      }
    }else delete stage.dataset.drawnMaxMm;
    awaitingDraw = false;
    stage.dataset.drawnGeneration = state.generation;
    stage.dataset.drawnRevision=String(++drawnRevision);
    stage.dataset.character = selected;
    if (playing) scheduleDraw();
  }catch(error){
    awaitingDraw=false;
    stopMotion();
    $('stage-message').hidden=false;
    $('stage-status').textContent='3D 표시 오류: '+error.message;
    $('retry').hidden=false;
    console.error(error);
  }
}

function updateMotion() {
  const duration = clips.get(clip).duration;
  $('scrub').value = time;
  $('time-label').value = `${time.toFixed(2)} / ${duration.toFixed(2)}초`;
  $('motion-play').textContent = playing ? '멈춤' : '재생';
}

function stopMotion() {
  playing = false;
  previousFrame = 0;
  if (clips) updateMotion();
}

function stopHistory() {
  clearInterval(historyTimer);
  historyTimer = 0;
  $('history-play').textContent = '순차 재생';
}

let resolvedDraft;
function disposeDraft() {
  draft = undefined;resolvedDraft=undefined;
}
function settleWideDraft(){
  if(!basis?.wide||!draft||resolvedDraft===draft)return;
  const requested=draft;
  const result=resolveWideEdit(state.parameters,requested,p=>viewer.check(p));
  draft=resolvedDraft=result.parameters;
  for(const id of Object.keys(requested))if(requested[id]!==draft[id]){
    const slider=sliders.get(id);slider.input.value=draft[id];slider.label.value=Number(draft[id].toFixed(4));
  }
  if(result.limited)shapeStatus('현재 조형의 안전 경계에 도달했습니다. 가능한 범위까지 적용했으며 다른 값은 유지합니다.',true);
  else shapeWarning=false;
}

function shapeStatus(message,warning=false){
  const node=$('shape-status');
  node.textContent=message;
  node.dataset.warning=String(warning);
  shapeWarning=warning;
  if(warning)announce(message);
}
function checkParameters(parameters){
  if(!basis?.direct)return true;
  try{viewer.check(parameters);shapeWarning=false;return true;}
  catch(error){
    if(!isShapeRangeError(error))throw error;
    shapeStatus(error.message+' 마지막 안전한 값이 유지됩니다.',true);return false;
  }
}
function refreshVariants() {
  variants = candidates(state, basis);
  if(basis.direct&&variants.length>1){
    variants=variants.filter((p,i)=>{
      if(i===0)return true;
      try{viewer.check(p);return true;}
      catch(error){if(isShapeRangeError(error))return false;throw error;}
    });
  }
  awaitingDraw = true;
  stage.dataset.count = variants.length;
  const explore = state.mode === 'explore';
  for (const [i, card] of cardElements.entries()) {
    card.hidden = i >= variants.length;
    card.setAttribute('aria-disabled', String(!explore || variants.length < 2));
    card.querySelector('span').textContent = !explore ? '현재 외형' : i === 0 ?
      'A · 현재' : `${'ABCD'[i]} · 후보`;
  }
  $('reroll').disabled = variants.length < 2;
  $('choice-hint').textContent = variants.length === 1 && explore
    ? '이 부위에 변경할 수 있는 값이 없습니다. 잠금을 풀거나 부위를 바꾸세요.'
    : '후보를 고르면 채택하고, 현재를 고르면 새 후보를 뽑습니다.';
  $('generation').textContent = explore ? `${state.generation}세대 · 거절 ${state.rejected}` : '';
  scheduleDraw();
}

function refreshSlider(id) {
  const {input, label, lock} = sliders.get(id);
  const locked = state.lockedIds.includes(id);
  input.value = state.parameters[id];
  input.disabled = locked || state.mode === 'explore';
  label.value = Number(state.parameters[id].toFixed(4));
  label.disabled=input.disabled;
  lock.textContent = locked ? '해제' : '잠금';
  lock.setAttribute('aria-label', `${sliders.get(id).name} ${locked ? '잠금 해제' : '잠금'}`);
  pressed(lock, locked);
}

function groupMembers() {
  return basis.controls.filter(({group}) => inScope(state.activeGroups,group));
}

function refreshHistory() {
  $('undo').disabled = state.cursor === 0;
  $('redo').disabled = state.cursor === state.history.length - 1;
  $('history-play').disabled = state.history.length < 2;
  $('history-counter').textContent = `${state.cursor + 1} / ${state.history.length}`;
  const select = $('history');
  if (renderedHistory !== state.history) {
    const options = document.createDocumentFragment();
    state.history.forEach((record, i) => options.append(new Option(`${i + 1} · ${historyLabels[record.action]}`, i)));
    select.replaceChildren(options);
    renderedHistory = state.history;
  }
  select.value = state.cursor;
}

function refresh() {
  const adjust = state.mode === 'adjust';
  document.body.dataset.mode = state.mode;
  $('control-title').textContent = adjust ? '외형 조정' : '후보 탐색';
  $('explore-controls').hidden = adjust;
  $('sliders-heading').textContent = adjust ? '파라미터와 잠금' : '잠금 설정';
  $('variation').value = state.variation;
  $('exploration').value = state.exploration;
  $('variation-label').value = `${Math.round(state.variation * 100)}%`;
  $('group').value = state.activeGroups[0];
  for(const input of $('multi-groups').querySelectorAll('input'))input.checked=state.activeGroups.includes(input.value);
  for (const button of modeButtons) pressed(button, button.dataset.mode === state.mode);
  for (const button of comparisonButtons) pressed(button, Number(button.dataset.comparison) === state.comparison);
  for (const {id, group} of basis.controls) {
    sliders.get(id).row.hidden = !inScope(state.activeGroups,group);
    refreshSlider(id);
  }
  for (const heading of $('sliders').querySelectorAll('[data-group]')) heading.hidden = !inScope(state.activeGroups,heading.dataset.group);
  $('lock-group').textContent = groupMembers().every(({id}) => state.lockedIds.includes(id)) ? '부위 잠금 해제' : '부위 잠금';
  $('reset').hidden = !adjust;
  refreshHistory();
  refreshVariants();
}

function setMode(mode) {
  if (mode === state.mode) return;
  stopHistory();
  commitDraft();
  if (mode === 'explore') stopMotion();
  updateState({...state, mode});
  $('sliders-panel').open = mode === 'adjust';
  refresh();
}

function choose(index) {
  if (!inputReady || contextLost || awaitingDraw || state.mode !== 'explore') return;
  const chosen = chooseCandidate(state, variants, index);
  if (chosen === state) return;
  stopHistory();
  updateState(chosen);
  refreshHistory();
  refreshVariants();
}

function navigateHistory(index) {
  commitDraft();
  updateState(visitHistory(state, index));
  refresh();
}

function setLocks(ids) {
  stopHistory();
  commitDraft();
  const lockedIds = basis.controls.map(({id}) => id).filter(id => ids.has(id));
  const history = state.history.slice();
  history[state.cursor] = {...history[state.cursor], lockedIds};
  updateState({...state, lockedIds, history});
  refresh();
}

function setView(framing, angle) {
  const [yaw, pitch] = cameraAngles[angle ?? (framing === 'face' ? 'front' : framing)] ?? cameraAngles.front;
  view = {...initialCamera(), framing, yaw, pitch, partHeight:depthFor[state?.activeGroups[0]]};
  if(basis?.wide&&framing==='face')view.zoom=1.5;
  for (const button of frameButtons) pressed(button, button.dataset.frame === framing);
  scheduleDraw();
}

function createControls() {
  const labels=basis.f03?{...groups,all:'전체 제어',headAll:'얼굴 전체',face:'얼굴형·볼·턱',brow:'눈썹·미간'}:groups;
  const available = Object.entries(labels).filter(([g])=>basis.controls.some(c=>inScope([g],c.group)));
  $('group').replaceChildren(...available.map(([id, label]) => new Option(label, id)));
  $('multi-groups').replaceChildren(...available.slice(1).map(([id,name])=>{
    const label=document.createElement('label');
    const input=document.createElement('input');
    input.type='checkbox';input.value=id;
    label.append(input,name);
    return label;
  }));
  $('clip').replaceChildren(...Array.from(clips.keys(), id => new Option(id, id)));
  $('clip').value = clip;
  $('scrub').max = clips.get(clip).duration;
  $('motion-shortcuts').replaceChildren(...['Idle','Walk','Run','Draw','Release','Attack','Cast','JumpStart','LandSoft','Sit','Rest']
    .filter(id=>clips.has(id)).map(id=>{
      const button=document.createElement('button');
      button.type='button';button.textContent=id;
      button.addEventListener('click',()=>{ $('clip').value=id;$('clip').dispatchEvent(new Event('change')); });
      return button;
    }));
  $('sliders').replaceChildren();
  sliders.clear();
  for (const [group, title] of available) {
    const members=basis.controls.filter(c=>c.group===group);
    if(!members.length)continue;
    const heading = document.createElement('section');
    const titleEl=document.createElement('h3');
    titleEl.textContent=title;
    heading.className = 'slider-group';
    heading.dataset.group = group;
    heading.append(titleEl);
    const sections=new Map();
    const detailsFor=(name)=>{
      if(!sections.has(name)){
        const details=document.createElement('details');
        const summary=document.createElement('summary');
        summary.textContent=name;
        details.append(summary);
        sections.set(name,details);
      }
      return sections.get(name);
    };
    for (const control of members.sort((a,b)=>Number(!!a.detail)-Number(!!b.detail))) {
      const {id,label:name,discrete,color,subgroup,mm,min=-1,max=1}=control;
      const row = document.createElement('div');
      row.className = 'slider-row';
      row.innerHTML = `<label for="slider-${id}"><span class="value"><span>${name}</span><output for="slider-${id}">0</output></span>
        ${discrete?'<select aria-label="장식"><option value="0">표시</option><option value="1">숨김</option></select>':
          `<input type="range" min="${min}" max="${max}" step="0.0001" class="${color?'tint-range':''}" id="slider-${id}">`}</label>
        <button type="button" class="lock">잠금</button>`;
      const input = row.querySelector('input,select');
      if(mm){input.title=mm;input.setAttribute('aria-description',mm);}
      const label = row.querySelector('output');
      const lock = row.querySelector('button');
      sliders.set(id, {input, label, lock, row, name});
      input.addEventListener('input', () => {
        if(input.disabled)return;
        stopHistory();
        draft = {...(draft??state.parameters), [id]: Number(input.value)};
        label.value = Number(draft[id].toFixed(4));
        scheduleDraw();
      });
      input.addEventListener('change', commitDraft);
      if(basis.direct&&!discrete)input.addEventListener('keydown',event=>{
        const dir={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[event.key];
        if(!dir||input.disabled)return;
        event.preventDefault();
        input.value=String(clamp(Number(input.value)+dir*(event.shiftKey?.05:.01),min,max));
        input.dispatchEvent(new Event('input',{bubbles:true}));
        input.dispatchEvent(new Event('change',{bubbles:true}));
      });
      if(!discrete){
        const number=document.createElement('input');
        number.type='number';number.min=min;number.max=max;number.step=.0001;
        number.setAttribute('aria-label',name+' 수치');number.className='parameter-value';
        label.replaceWith(number);
        sliders.get(id).label=number;
        number.addEventListener('change',()=>{
          if(number.disabled||!Number.isFinite(number.valueAsNumber)){ refreshSlider(id);return; }
          const value=clamp(number.valueAsNumber,min,max);
          commitDraft();
          input.value=String(value);
          input.dispatchEvent(new Event('input',{bubbles:true}));
          input.dispatchEvent(new Event('change',{bubbles:true}));
        });
        input.addEventListener('input',()=>{if(draft)number.value=Number(draft[id].toFixed(4));});
      }
      lock.addEventListener('click', () => {
        const ids = new Set(state.lockedIds);
        if (ids.has(id)) ids.delete(id);
        else ids.add(id);
        setLocks(ids);
      });
      (control.detail?detailsFor(subgroup??'세부 조정'):heading).append(row);
    }
    heading.append(...sections.values());
    $('sliders').append(heading);
  }
  for(const label of $('inspection').querySelectorAll('label')){
    const roles=inspection[label.querySelector('input').value];
    label.hidden=!basis.parts.some(p=>roles.includes(p.role));
    label.querySelector('input').checked=true;
  }
}

function commitDraft() {
  if (!draft) return;
  if(basis.wide)settleWideDraft();
  const attempted=draft,limited=shapeWarning&&basis.wide;
  disposeDraft();
  const accepted=updateState(commitParameters(state,attempted,'adjust'));
  if(limited)shapeStatus('안전 경계까지 적용했습니다. 다른 파라미터는 그대로 유지됩니다.',true);
  if(accepted===false)for(const {id} of basis.controls)refreshSlider(id);
  refreshHistory();
  refreshVariants();
}

// Use one gesture surface so all cards share the same orbit and pan. A drag or
// a two-finger gesture consumes the resulting click, even if the pointer ends on A.
const pointers = new Map();
let gestureMoved = false;
let startPoint;
const pointerXY = event => ({x: event.clientX, y: event.clientY});
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
stage.addEventListener('pointerdown', event => {
  const card = event.target.closest('[data-choice]');
  if (!inputReady || !card || event.button > 2) return;
  const point = pointerXY(event);
  if (!pointers.size) {
    gestureMoved = event.button !== 0;
    startPoint = point;
  } else gestureMoved = true;
  pointers.set(event.pointerId, point);
  card.setPointerCapture(event.pointerId);
});
stage.addEventListener('pointermove', event => {
  const from = pointers.get(event.pointerId);
  if (!from) return;
  const to = pointerXY(event);
  const dx = to.x - from.x, dy = to.y - from.y;
  if (!gestureMoved && distance(startPoint, to) < 6) return;
  gestureMoved = true;
  const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1];
  const card = event.target.closest('[data-choice]');
  const size = Math.max(100, card?.clientHeight ?? stage.clientHeight);
  if (other) {
    view.zoom = clamp(view.zoom * distance(to, other) / Math.max(1, distance(from, other)), .56, 4);
    view.panX -= dx / size;
    view.panY += dy / size;
  } else if (event.buttons & 6 || event.shiftKey) {
    view.panX -= 2 * dx / size;
    view.panY += 2 * dy / size;
  } else {
    view.yaw -= dx * .012;
    view.pitch = clamp(view.pitch + dy * .009, -1.40, 1.40);
  }
  pointers.set(event.pointerId, to);
  scheduleDraw();
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  stage.addEventListener(event, value => pointers.delete(value.pointerId));
}
stage.addEventListener('contextmenu', event => {
  if (event.target.closest('[data-choice]')) event.preventDefault();
});
stage.addEventListener('wheel', event => {
  if (!inputReady || !event.target.closest('[data-choice]')) return;
  event.preventDefault();
  view.zoom = clamp(view.zoom * Math.exp(-clamp(event.deltaY, -120, 120) * .003), .56, 4);
  scheduleDraw();
}, {passive: false});
stage.addEventListener('click', event => {
  const card = event.target.closest('[data-choice]');
  if (card && (!event.detail || !gestureMoved)) choose(Number(card.dataset.choice));
});
window.addEventListener('keydown', event => {
  if (!inputReady || event.repeat || event.altKey || event.ctrlKey || event.metaKey || $('json-dialog').open ||
      /INPUT|SELECT|TEXTAREA/.test(event.target.tagName)) return;
  if (/^[1-4]$/.test(event.key)) {
    event.preventDefault();
    choose(Number(event.key) - 1);
  }
});

for (const button of modeButtons) button.addEventListener('click', () => setMode(button.dataset.mode));
for (const button of frameButtons) button.addEventListener('click', () => setView(button.dataset.frame));
for (const button of angleButtons) button.addEventListener('click', () => setView(view.framing, button.dataset.angle));
$('camera-reset').addEventListener('click', () => setView(view.framing));
$('stop').addEventListener('click', () => setMode('adjust'));
$('reroll').addEventListener('click', () => choose(0));
for (const button of comparisonButtons) button.addEventListener('click', () => {
  stopHistory();
  updateState({...state, comparison: Number(button.dataset.comparison)});
  for (const control of comparisonButtons) pressed(control, control === button);
  refreshVariants();
});
$('group').addEventListener('change', event => {
  stopHistory();
  updateState({...state, activeGroups: [event.target.value]});
  refresh();
});
$('multi-groups').addEventListener('change',()=>{
  stopHistory();
  const activeGroups=[...$('multi-groups').querySelectorAll('input:checked')].map(node=>node.value);
  updateState({...state,activeGroups:activeGroups.length?activeGroups:['all']});
  refresh();
});
$('inspection').addEventListener('change',()=>{
  hidden=[...$('inspection').querySelectorAll('input:not(:checked)')].map(input=>input.value);
  scheduleDraw();
});
$('style').addEventListener('change',event=>{
  const presets={slender:{jacketWidth:-.48,lowerWidth:-.50,waist:-.23},
    layered:{jacketDepth:.44,sleeveVolume:.61,coatOpening:.32}, muted:{liningColor:-.31,panelColor:-.39,hairColor:-.29}};
  const values=presets[event.target.value];
  if(values){
    const parameters={...state.parameters};
    for(const [id,value] of Object.entries(values))if(Object.hasOwn(parameters,id)&&!state.lockedIds.includes(id))parameters[id]=value;
    stopHistory();updateState(commitParameters(state,parameters,'adjust'));refresh();
  }
  event.target.value='';
});
$('variation').addEventListener('input', event => {
  stopHistory();
  state = {...state, variation: event.target.valueAsNumber};
  $('variation-label').value = `${Math.round(100 * state.variation)}%`;
  refreshVariants();
});
$('variation').addEventListener('change', persistDraft);
$('exploration').addEventListener('change', event => {
  stopHistory();
  updateState({...state, exploration: event.target.value});
  refreshVariants();
});
$('lock-group').addEventListener('click', () => {
  const ids = new Set(state.lockedIds);
  const members = groupMembers();
  const unlock = members.every(({id}) => ids.has(id));
  for (const {id} of members) {
    if (unlock) ids.delete(id);
    else ids.add(id);
  }
  setLocks(ids);
});
function applySodanPreset(version){
  if(!inputReady||busy||!basis?.v7)return;
  commitDraft();stopHistory();
  const values=version===10?SODAN_V10_PRESET:version===9?SODAN_V9_PRESET:(basis.direct?migrateV7Parameters(SODAN_V8_PRESET):SODAN_V8_PRESET);
  const parameters={...zeroParameters(basis),...values};
  for(const id of state.lockedIds)parameters[id]=state.parameters[id];
  const accepted=updateState(commitParameters({...state,mode:'adjust',activeGroups:['headAll']},parameters,'adjust'));
  refresh();
  if(accepted!==false)announce('소단 V'+version+' 후보를 적용했습니다. 정면·측면·전신을 확인해 주세요.');
}
$('v8-preset').addEventListener('click',()=>applySodanPreset(8));
$('v10-preset').addEventListener('click',()=>applySodanPreset(10));
$('v9-preset').addEventListener('click',()=>applySodanPreset(9));
$('user-preset').addEventListener('click',()=>{
  if(!inputReady||busy||!basis?.userDefault)return;
  commitDraft();stopHistory();
  const accepted=updateState(applySodanUserDefault(state,basis));
  refresh();
  if(accepted!==false)announce('사용자 기본 얼굴을 적용했습니다. 잠근 값은 유지됩니다.');
});
$('reset').addEventListener('click', () => {
  stopHistory();
  const parameters = {...state.parameters};
  for (const {id} of groupMembers()) if (!state.lockedIds.includes(id)) parameters[id] = 0;
  updateState(commitParameters(state, parameters, 'reset'));
  refresh();
});
$('clip').addEventListener('change', event => {
  stopHistory();
  stopMotion();
  clip = event.target.value;
  $('scrub').max = clips.get(clip).duration;
  time = 0;
  poseDirty = true;
  scheduleDraw();
});
$('scrub').addEventListener('input', event => {
  stopHistory();
  stopMotion();
  time = event.target.valueAsNumber;
  poseDirty = true;
  scheduleDraw();
});
$('motion-play').addEventListener('click', () => {
  if (playing) {
    stopMotion();
    return;
  }
  stopHistory();
  setMode('adjust');
  if (time >= clips.get(clip).duration) time = 0;
  playing = true;
  poseDirty = true;
  updateMotion();
  scheduleDraw();
});
$('undo').addEventListener('click', () => { stopHistory(); navigateHistory(state.cursor - 1); });
$('redo').addEventListener('click', () => { stopHistory(); navigateHistory(state.cursor + 1); });
$('history').addEventListener('change', event => {
  stopHistory();
  navigateHistory(Number(event.target.value));
});
$('history-play').addEventListener('click', () => {
  if (historyTimer) {
    stopHistory();
    return;
  }
  stopMotion();
  navigateHistory(0);
  $('history-play').textContent = '이력 멈춤';
  historyTimer = setInterval(() => {
    navigateHistory(state.cursor + 1);
    if (state.cursor >= state.history.length - 1) stopHistory();
  }, 820);
});

const stamp = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Seoul',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  second: '2-digit', fractionalSecondDigits: 3});
let fileSequence = 0;
const fileName = () => `honro-hce-${stamp.format().replace(/[-:,.]/g, '').replace(' ', '-')}-${++fileSequence}.json`;
const snapshot = () => {
  sessions.set(selected, state);
  return bundleOf(sessions, selected, visited);
};

function updateState(next) {
  if(state===next)return true;
  if(next.parameters!==state.parameters&&!checkParameters(next.parameters))return false;
  state=next;
  persistDraft();
  return true;
}

function persistDraft() {
  if (!state) return;
  const status = $('draft-status');
  if (!database) {
    status.textContent = '자동 저장을 사용할 수 없습니다. JSON으로 저장해 주세요.';
    return;
  }
  const revision = ++draftRevision;
  try {
    const text = bundleText(snapshot(),bases);
    status.textContent = '네 인물 자동 저장 중…';
    writeDraft(database,text,sodanMode,draftScope).then(() => {
      if (revision === draftRevision) status.textContent = '네 인물 자동 저장 완료';
    }, error => {
      if (revision === draftRevision) status.textContent = `자동 저장 실패. JSON으로 저장해 주세요. ${error.message}`;
    });
  } catch (error) {
    status.textContent = `자동 저장 실패. ${error.message}`;
  }
}

function manualSnapshot() {
  stopHistory();
  if (document.activeElement?.classList.contains('parameter-value')) document.activeElement.blur();
  commitDraft();
  const bundle = snapshot();
  const text = bundleText(bundle,bases);
  const contents = Object.entries(bundle.sessions).map(([id,current])=>{
    if (!visited.has(id)) return `${heroes[id]} 미방문`;
    const count = Object.values(current.parameters).filter(Boolean).length;
    return `${heroes[id]} ${count ? `변경값 ${count}개` : '초기값'} · 이력 ${current.cursor+1}/${current.history.length}`;
  }).join(', ');
  return {file:new File([text],fileName(),{type:'application/json'}),text,contents};
}

function fileAction(operation) {
  if (!inputReady || busy) return;
  try {
    return operation(manualSnapshot());
  } catch (error) {
    announce(`JSON을 준비할 수 없습니다. ${error.message}`);
  }
}

$('save').addEventListener('click', () => fileAction(({file,contents})=>{
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  announce(`JSON 다운로드를 요청했습니다. ${contents}`);
}));
$('save-glb').addEventListener('click', async ()=>{
  if(!inputReady||busy||!(basis?.runtimeHwigyeom||basis?.runtimeDamheo||basis?.runtimeSeolo||basis?.v7||basis?.f03))return;
  try{
    manualSnapshot();
    const parameters={...state.parameters};
    const {asset}=await dataFor(selected);
    const bytes=(basis.runtimeHwigyeom?bakeHwigyeom:basis.runtimeDamheo?bakeDamheoRuntimeGlb:basis.runtimeSeolo?bakeSeoloRuntimeGlb:basis.f03?bakeF03Glb:basis.wide?bakeV7WideGlb:basis.direct?bakeV7DirectGlb:bakeV7Glb)(asset,parameters);
    const url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
    const link=document.createElement('a');link.href=url;link.download=basis.runtimeHwigyeom?'hwigyeom-edited.glb':basis.runtimeDamheo?'damheo-edited.glb':basis.runtimeSeolo?'seolo-runtime-edited.glb':basis.userDefault?'sodan-user-face-edited.glb':basis.f03?'sodan-f03-r6-edited.glb':basis.wide?'sodan-r4-edited.glb':basis.direct?'sodan-r3-edited.glb':'sodan-v8-edited.glb';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    announce(heroes[selected]+' 편집 GLB 다운로드를 요청했습니다. JSON도 함께 저장해 주세요.');
  }catch(error){announce('GLB를 저장할 수 없습니다. '+error.message);}
});
$('share').addEventListener('click', () => fileAction(({file,contents})=>{
  navigator.share({files:[file]}).then(()=>announce(`JSON 파일을 공유했습니다. ${contents}`), error=>{
    if (error.name !== 'AbortError') announce('이 브라우저의 다운로드 또는 JSON 텍스트 저장을 이용해 주세요.');
  });
}));
$('copy').addEventListener('click', () => fileAction(({text,contents})=>{
  $('json-text').value = text;
  $('json-dialog').showModal();
  announce(contents);
}));
$('copy-text').addEventListener('click', async () => {
  const text = $('json-text');
  text.select();
  try {
    await navigator.clipboard.writeText(text.value);
    announce('네 인물의 JSON 텍스트를 복사했습니다.');
    $('json-dialog').close();
  } catch {
    text.focus();
    text.select();
  }
});
$('load').addEventListener('click', () => $('file-input').click());
$('file-input').addEventListener('change', async event => {
  const input = event.target;
  const file = input.files[0];
  input.value = '';
  if (!file || busy) return;
  commitDraft();
  stopHistory();
  stopMotion();
  setBusy(true);
  try {
    if (file.size > MAX_FILE_BYTES) throw new Error('32 MiB 이하 JSON을 선택해 주세요.');
    const bundle = migrateV7Bundle(JSON.parse(await file.text()),bases);
    await showHero(bundle.selected,bundle);
    announce(`${file.name}에서 네 인물을 불러왔습니다.`);
  } catch (error) {
    announce(`불러오지 못했습니다. ${error instanceof SyntaxError ? '올바른 JSON 파일을 선택하세요.' : error.message}`);
  } finally {
    setBusy(false);
  }
});

const resize = new ResizeObserver(scheduleDraw);
resize.observe(stage);
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  contextLost = true;
  stopMotion();
  stopHistory();
  $('stage-message').hidden = false;
  $('stage-status').textContent = '3D 그래픽 연결을 잃었습니다. JSON으로 저장하거나 그래픽 복구를 기다려 주세요.';
  $('retry').hidden = false;
});
canvas.addEventListener('webglcontextrestored', () => {
  contextLost = false;
  viewer?.restore();
  $('stage-message').hidden = true;
  scheduleDraw();
});
$('retry').addEventListener('click', async () => {
  if (!contextLost) {
    if (state) switchHero(selected); else initialize();
    return;
  }
  try {
    if (!database) throw new Error('자동 저장소를 사용할 수 없습니다.');
    const {text} = manualSnapshot();
    await writeDraft(database,text,sodanMode,draftScope);
    location.reload();
  } catch {
    announce('현재 외형을 보존하려면 JSON을 저장한 뒤 페이지를 다시 열어 주세요.');
  }
});

const pending = new Map();
function dataFor(id) {
  if (!pending.has(id)) pending.set(id,loadHero(id,options).catch(error=>{pending.delete(id);throw error;}));
  return pending.get(id);
}

function setBusy(value) {
  busy = value;
  inputReady = !value && !!state;
  document.querySelector('.controls').inert = value;
  document.querySelector('.view-header').inert = value;
  $('motion-panel').inert = value;
  for (const id of ['hero','save','save-glb','load','share','copy']) $(id).disabled = !inputReady;
  stage.setAttribute('aria-busy',String(value));
}

async function showHero(id, imported, restore = false) {
  $('stage-message').hidden = false;
  $('stage-status').textContent = `${heroes[id]} 모델과 편집 기저 불러오는 중…`;
  $('retry').hidden = true;
  try {
    const data = await dataFor(id);
    if (!viewers.has(id)) viewers.set(id,makeViewer(canvas,data,renderer));
    const nextViewer = viewers.get(id);
    const incoming=imported?.sessions[id]??sessions.get(id);
    if(data.basis.direct&&incoming)nextViewer.check(incoming.parameters);
    nextViewer.restore();

    if (imported) {
      for (const [key,session] of Object.entries(imported.sessions)) sessions.set(key,session);
      visited = new Set(imported.visited);
    }
    const firstVisit=!visited.has(id);
    visited.add(id);
    viewer = nextViewer;
    renderer = viewer.renderer;
    ({basis, clips} = data);
    selected = id;
    $('hero').value = id;
    $('reference').loading=id==='sodan'?'eager':'lazy';
    $('reference').src=id==='sodan'?'./sodan-reference.png':id==='seolo'||id==='hwigyeom'?`./${id}-reference.webp`:`../editor/portraits/${id}.webp`;
    $('reference-frame').classList.toggle('sodan-reference',id==='sodan');
    $('reference-frame').classList.toggle('hwigyeom-reference',id==='hwigyeom');
    $('reference').alt=id==='sodan'?'소단 승인 초상의 얼굴 부분':id==='seolo'||id==='hwigyeom'?`${heroes[id]} 승인 초상의 얼굴 부분`:`${heroes[id]} 게임 썸네일`;
    $('sodan-reference-link').hidden=id!=='sodan';
    if(id==='sodan'&&firstVisit&&!imported)$('reference-frame').closest('details').open=true;
    canvas.setAttribute('aria-label',`${heroes[id]} 3D 모델`);
    state = sessions.get(id);
    if(basis.v7&&firstVisit&&!imported){
      state=commitParameters({...state,mode:'adjust',activeGroups:['headAll']},{...zeroParameters(basis),...(basis.wide?SODAN_V10_PRESET:basis.direct?SODAN_V9_PRESET:SODAN_V8_PRESET)},'adjust');
      sessions.set(id,state);
    }
    if(basis.f03&&firstVisit&&!imported){
      state=basis.userDefault?applySodanUserDefault(state,basis):{...state,mode:'adjust',activeGroups:['headAll']};
      sessions.set(id,state);
    }
    if((basis.runtimeSeolo||basis.runtimeHwigyeom||basis.runtimeDamheo)&&firstVisit&&!imported){state={...state,mode:'adjust',activeGroups:['headAll']};sessions.set(id,state);}
    $('model-version').textContent=basis.runtimeDamheo?'담허 · 인게임 동일 모델':id==='damheo'&&damheoLegacy?'담허 · 이전 R3 편집 모델':basis.archivedHwigyeom?'휘겸 · 이전 1차 두상':basis.runtimeHwigyeom?'휘겸 · 인게임 두상':id==='hwigyeom'&&hwigyeomLegacy?'휘겸 · 이전 R3 편집 모델':basis.runtimeSeolo?(basis.archivedRuntime?'설오 · 이전 R6 편집 모델':basis.userFinished?'설오 · 인게임 R6 사용자 기본 얼굴':'설오 · 인게임 R6 동일 모델'):basis.userDefault?'소단 · 사용자 기본 얼굴':basis.f03?'소단 R6 얼굴 · 직접 편집':basis.wide?'HCE R4 · 소단 V10 편집 기저':basis.direct?'HCE R3 · 소단 V9 편집 기저':basis.v7?'HCE · 소단 V8 (V7 기준)':legacySodan?'HCE · 이전 R3 호환 모드':'HCE · 편집 기준 후보';
    $('user-preset').hidden=!basis.userDefault;
    $('user-preset-help').hidden=!basis.userDefault;
    $('v10-preset').hidden=!basis.wide;
    $('v9-preset').hidden=!(basis.v7&&basis.direct);
    $('v8-preset').hidden=!basis.v7;
    $('preset-help').hidden=!basis.v7;
    $('v7-help').textContent=basis.runtimeDamheo?'0은 실제 인게임 담허입니다. 얼굴·눈·눈썹·턱수염·코·입·잔머리를 조정하고 JSON과 GLB로 저장할 수 있습니다. 이전 R3 JSON은 이전 담허 모델에서 여세요.':basis.archivedHwigyeom?'1차 두상용 JSON을 불러올 수 있습니다. 초기화하면 1차 두상으로 돌아갑니다.':basis.runtimeHwigyeom?'초기화하면 현재 게임의 휘겸으로 돌아갑니다. 수염은 미간·눈썹·수염에서, 갓은 장비에서 조절합니다.':basis.runtimeSeolo?(basis.archivedRuntime?'이전 R6 원본을 편집합니다. 현재 게임 기본 얼굴과는 다릅니다.':basis.userFinished?'0은 사용자 편집값을 적용하고 뒷머리·목을 교정한 현재 인게임 얼굴입니다. 헤어 그룹의 뒷머리 길이는 기준에서 ±15 mm까지 조정할 수 있습니다. 이전 R6 JSON은 이전 R6 모델에서 여세요.':'0은 실제 인게임 R6 얼굴입니다. 얼굴·눈·눈썹·코·입·헤어를 조정하고 JSON과 GLB로 저장할 수 있습니다.'):basis.userDefault?'사용자가 편집한 얼굴이 기본값입니다. 0은 목·입 주변을 수정한 R6 원천입니다. 값 초기화는 선택 부위의 잠금이 풀린 값을 0으로 되돌립니다. 사용자 기본 얼굴 버튼으로 편집한 기본값을 다시 적용할 수 있습니다.':basis.f03?'0은 R6 얼굴 원본입니다. 얼굴을 직접 조정한 뒤 JSON과 GLB로 저장할 수 있습니다. 값 초기화는 선택 부위의 잠금이 풀린 값을 0으로 되돌립니다.':'0은 V7 원본입니다. 각 슬라이더는 독립적으로 변형되며, 안전하지 않은 조합은 적용되지 않습니다. 몸통·복식·장비는 유지됩니다.';
    $('shape-status').hidden=!basis.direct;
    shapeWarning=false;
    $('save-glb').hidden=!(basis.runtimeHwigyeom||basis.runtimeDamheo||basis.runtimeSeolo||basis.v7||basis.f03);
    $('style').closest('label').hidden=!!(basis.runtimeHwigyeom||basis.runtimeDamheo||basis.runtimeSeolo||basis.v7||basis.f03);
    $('v8-tools').hidden=!(basis.runtimeHwigyeom||basis.runtimeDamheo||basis.runtimeSeolo||basis.v7||basis.f03);
    setView(basis.runtimeHwigyeom||basis.runtimeDamheo||basis.runtimeSeolo||basis.v7||basis.f03?'face':'body');
    if(basis.direct)view={...view,zoom:basis.wide?1.5:1.22};
    poseDirty = true;
    clip = 'Idle'; time = 0; hidden = [];
    createControls();
    $('sliders-panel').open = state.mode === 'adjust';
    enable([...cardElements, ...modeButtons, ...frameButtons, ...angleButtons, ...comparisonButtons,
      ...['camera-reset','clip','scrub','motion-play','loop','group','variation','exploration',
        'stop','lock-group','reset','history'].map($)]);
    $('stage-message').hidden = true;
    refresh();
    if (!restore) persistDraft();
  } catch (error) {
    $('stage-message').hidden = !!state;
    $('stage-status').textContent = error.message;
    $('retry').hidden = !!state;
    throw error;
  }
}

async function switchHero(id) {
  if (busy || !state || id === selected) return;
  commitDraft();
  stopHistory();
  stopMotion();
  persistDraft();
  setBusy(true);
  try {
    await showHero(id);
  } catch (error) {
    announce(`${heroes[id]} 모델을 열지 못했습니다. ${error.message}`);
  } finally {
    setBusy(false);
  }
}

$('hero').addEventListener('change',event=>{
  const id = event.target.value;
  event.target.value = selected;
  switchHero(id);
});

window.addEventListener('pagehide',commitDraft);

async function recoverDraft(bases,draftScope,withSeoloHistory) {
  let restored;
  let saved = await readDraft(database,sodanMode,draftScope);
  const seolo=bases.get('seolo');
  if(!saved&&seolo.compatiblePortrait&&draftScope.includes(seolo.baseAssetHash)){
    // Read the old scope only. Subsequent writes stay on the new identity.
    saved=await readDraft(database,sodanMode,draftScope.replace(seolo.baseAssetHash,seolo.compatiblePortrait.baseAssetHash));
  }
  if (saved) restored = migrateV7Bundle(JSON.parse(saved),bases);
  else if(withSeoloHistory&&draftScope){
    // Preserve the previous R6 draft under its exact asset hash, and carry only other heroes to the new zero baseline.
    const priorScope='seolo-runtime-88750075f6cb65a33104bd54b6ab85c6e7edda8143fa85ae3bdc3afe490ae964';
    const previousBasis=bases.get('seolo').previousDefault;
    const previousText=previousBasis?await readDraft(database,sodanMode,'seolo-runtime-'+previousBasis.baseAssetHash):null;
    if(previousText){
      const oldBases=new Map(bases);oldBases.set('seolo',previousBasis);
      const prior=migrateV7Bundle(JSON.parse(previousText),oldBases),s=prior.sessions.seolo,b=bases.get('seolo');
      // Same face fields; previous user edits are still meaningful. Rear hair and neck are the new fixed base.
      const upgrade=p=>({...zeroParameters(b),...p});
      const upgraded={...s,baseAssetHash:b.baseAssetHash,basisHash:b.basisHash,candidateId:b.candidateId,parameters:upgrade(s.parameters),history:s.history.map(h=>({...h,parameters:upgrade(h.parameters)}))};
      restored=validateBundle({...prior,sessions:{...prior.sessions,seolo:upgraded}},bases);
    }
    const oldRuntime=!restored&&!seoloPrior&&bases.get('seolo').userFinished?await readDraft(database,sodanMode,priorScope):null;
    const priorText=!restored&&(oldRuntime||await readDraft(database,sodanMode));
    if(priorText){
      const oldBases=new Map(bases);
      oldBases.set('seolo',(await loadBasis('seolo',{...options,seoloLegacy:!oldRuntime,seoloPrior:!!oldRuntime})).basis);
      const prior=migrateV7Bundle(JSON.parse(priorText),oldBases);
      const initial=sessions.get('seolo');
      restored=validateBundle({...prior, sessions:{...prior.sessions,seolo:prior.visited.includes('seolo')?{...initial,mode:'adjust',activeGroups:['headAll']}:initial}},bases);
    }
  }
  if(!restored&&!legacySodan){
    const priorModes=sodanMode==='f03'?['r6','v7','legacy']:sodanMode==='r6'?['v7','legacy']:['legacy'];
    for(const priorMode of priorModes){
      const old=await readDraft(database,priorMode,draftScope);
      if(!old)continue;
      const oldBases=new Map(bases);
      oldBases.set('sodan',(await loadBasis('sodan',{mode:priorMode})).basis);
      const prior=migrateV7Bundle(JSON.parse(old),oldBases);
      const sodanBasis=bases.get('sodan');
      const freshSodan=sodanBasis.userDefault?applySodanUserDefault(sessions.get('sodan'),sodanBasis):
        {...sessions.get('sodan'),mode:'adjust',activeGroups:['headAll']};
      restored=validateBundle({...prior,selected:'sodan',
        visited:[...new Set([...prior.visited,'sodan'])],
        sessions:{...prior.sessions,sodan:freshSodan}},bases);
      // The old draft is untouched; only the other three heroes transfer.
      break;
    }
  }
  return restored;
}

async function initialize() {
  if (busy) return;
  setBusy(true);
  try {
    await Promise.all(Object.keys(heroes).map(async id=>{
      const {basis} = await loadBasis(id,options);
      bases.set(id,basis);
      sessions.set(id,newSession(basis,crypto.getRandomValues(new Uint32Array(1))[0]));
    }));
    let restored;
    try {
      database = await openSessionStore();
      const oldScope=seoloLegacy?'':'seolo-runtime-'+bases.get('seolo').baseAssetHash;
      const hwigyeomScope=hwigyeomLegacy?oldScope:oldScope+':hwigyeom-'+bases.get('hwigyeom').baseAssetHash;
      // The donor Damheo is a new topology: its drafts live in their own scope.
      draftScope=damheoLegacy?hwigyeomScope:hwigyeomScope+':damheo-'+bases.get('damheo').baseAssetHash;
      const beforeDamheo=async known=>{
        // Search earlier Sodan modes in the *current* Hwigyeom scope first.
        // Pre-donor Seolo history belongs only to the archive's original scope.
        let found=await recoverDraft(known,hwigyeomScope,hwigyeomLegacy);
        if(!found&&!hwigyeomLegacy){
          // Validate archived sessions using the exact bases they were saved on.
          // Carry compatible heroes across, leaving R3 and its history untouched.
          const oldBases=new Map(known);
          let prior;
          if(!hwigyeomPrior){
            const first=(await loadBasis('hwigyeom',{...options,hwigyeomPrior:true})).basis;
            oldBases.set('hwigyeom',first);
            prior=await recoverDraft(oldBases,oldScope+':hwigyeom-'+first.baseAssetHash,false);
          }
          if(!prior){
            oldBases.set('hwigyeom',(await loadBasis('hwigyeom',{...options,hwigyeomLegacy:true})).basis);
            prior=await recoverDraft(oldBases,oldScope,true);
          }
          if(prior){
            const initial=sessions.get('hwigyeom');
            const fresh=prior.visited.includes('hwigyeom')?{...initial,mode:'adjust',activeGroups:['headAll']}:initial;
            found=validateBundle({...prior,sessions:{...prior.sessions,hwigyeom:fresh}},known);
          }
        }
        return found;
      };
      if(damheoLegacy)restored=await beforeDamheo(bases);
      else{
        restored=await recoverDraft(bases,draftScope,false);
        if(!restored){
          // Earlier drafts were saved on the R3 Damheo editor. Validate them on that basis,
          // carry the other three heroes, and start Damheo at the shipping face.
          // The old draft itself stays untouched in its scope (open it with ?damheo=legacy).
          const oldBases=new Map(bases);
          oldBases.set('damheo',(await loadBasis('damheo',{...options,damheoLegacy:true})).basis);
          const prior=await beforeDamheo(oldBases);
          if(prior){
            const initial=sessions.get('damheo');
            const fresh=prior.visited.includes('damheo')?{...initial,mode:'adjust',activeGroups:['headAll']}:initial;
            restored=validateBundle({...prior,sessions:{...prior.sessions,damheo:fresh}},bases);
          }
        }
      }
      $('draft-status').textContent = restored ? '자동 저장을 복원했습니다. 이전 캐릭터 편집은 원화 · 파일 옵션에서 열 수 있습니다.' : '';
    } catch {
      $('draft-status').textContent = database
        ? '현재 모델의 자동 저장을 복원할 수 없습니다. 이전 캐릭터 편집은 원화 · 파일 옵션에서 확인하세요.'
        : '자동 저장을 사용할 수 없습니다. JSON으로 저장해 주세요.';
    }
    try {
      $('share').hidden = !navigator.canShare?.({files:[new File(['{}'],'honro-hce.json',{type:'application/json'})]});
    } catch {
      $('share').hidden = true;
    }
    await showHero(Object.hasOwn(heroes,requestedHero)?requestedHero:restored?.selected??selected,restored,true);
  } catch (error) {
    $('stage-status').textContent = error.message;
    $('retry').hidden = false;
    console.error(error);
  } finally {
    setBusy(false);
  }
}
initialize();
