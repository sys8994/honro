import {cameraAngles, initialCamera, loadSeolo, makeViewer} from './view.mjs';
import {
  candidates, chooseCandidate, commitParameters, groups, MAX_FILE_BYTES,
  newSession, validateSession, visitHistory
} from './state.mjs';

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
let inputReady = false, contextLost = false, loadTicket = 0;
const sliders = new Map();
let renderedHistory;
const recoveryKey = "honro-face-lite-recovery";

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
  viewer.draw(cardElements.slice(0, variants.length), draft ? [draft] : variants, view);
  awaitingDraw = false;
  stage.dataset.drawnGeneration = state.generation;
  if (playing) scheduleDraw();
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

function disposeDraft() {
  draft = undefined;
}

function refreshVariants() {
  variants = candidates(state, basis);
  awaitingDraw = true;
  stage.dataset.count = variants.length;
  const explore = state.mode === 'explore';
  for (const [i, card] of cardElements.entries()) {
    card.hidden = i >= variants.length;
    card.setAttribute('aria-disabled', String(!explore || variants.length < 2));
    card.querySelector('span').textContent = !explore ? '현재 얼굴' : i === 0 ?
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
  lock.textContent = locked ? '해제' : '잠금';
  lock.setAttribute('aria-label', `${sliders.get(id).name} ${locked ? '잠금 해제' : '잠금'}`);
  pressed(lock, locked);
}

function groupMembers() {
  return basis.controls.filter(({group}) => state.activeGroup === 'all' || state.activeGroup === group);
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
  $('control-title').textContent = adjust ? '얼굴 조정' : '후보 탐색';
  $('explore-controls').hidden = adjust;
  $('sliders-heading').textContent = adjust ? '파라미터와 잠금' : '잠금 설정';
  $('variation').value = state.variation;
  $('variation-label').value = `${Math.round(state.variation * 100)}%`;
  $('group').value = state.activeGroup;
  for (const button of modeButtons) pressed(button, button.dataset.mode === state.mode);
  for (const button of comparisonButtons) pressed(button, Number(button.dataset.comparison) === state.comparison);
  for (const {id, group} of basis.controls) {
    sliders.get(id).row.hidden = state.activeGroup !== 'all' && group !== state.activeGroup;
    refreshSlider(id);
  }
  for (const heading of $('sliders').querySelectorAll('[data-group]')) heading.hidden = state.activeGroup !== 'all';
  $('lock-group').textContent = groupMembers().every(({id}) => state.lockedIds.includes(id)) ? '부위 잠금 해제' : '부위 잠금';
  $('reset').hidden = !adjust;
  refreshHistory();
  refreshVariants();
}

function setMode(mode) {
  if (mode === state.mode) return;
  stopHistory();
  disposeDraft();
  if (mode === 'explore') stopMotion();
  state = {...state, mode};
  $('sliders-panel').open = mode === 'adjust';
  refresh();
}

function choose(index) {
  if (!inputReady || contextLost || awaitingDraw || state.mode !== 'explore') return;
  const chosen = chooseCandidate(state, variants, index);
  if (chosen === state) return;
  stopHistory();
  state = chosen;
  refreshHistory();
  refreshVariants();
}

function navigateHistory(index) {
  disposeDraft();
  state = visitHistory(state, index);
  refresh();
}

function setLocks(ids) {
  stopHistory();
  disposeDraft();
  const lockedIds = basis.controls.map(({id}) => id).filter(id => ids.has(id));
  const history = state.history.slice();
  history[state.cursor] = {...history[state.cursor], lockedIds};
  state = {...state, lockedIds, history};
  refresh();
}

function setView(framing, angle) {
  const [yaw, pitch] = cameraAngles[angle ?? (framing === 'face' ? 'front' : framing)] ?? cameraAngles.front;
  view = {...initialCamera(), framing, yaw, pitch};
  for (const button of frameButtons) pressed(button, button.dataset.frame === framing);
  scheduleDraw();
}

function createControls() {
  $('group').replaceChildren(...Object.entries(groups).map(([id, label]) => new Option(label, id)));
  $('clip').replaceChildren(...Array.from(clips.keys(), id => new Option(id, id)));
  $('clip').value = clip;
  $('scrub').max = clips.get(clip).duration;
  for (const [group, title] of Object.entries(groups).slice(1)) {
    const heading = document.createElement('div');
    heading.className = 'slider-group';
    heading.dataset.group = group;
    heading.textContent = title;
    $('sliders').append(heading);
    for (const control of basis.controls.filter(entry => entry.group === group)) {
      const {id, label: name, peak} = control;
      const row = document.createElement('div');
      row.className = 'slider-row';
      row.innerHTML = `<label for="slider-${id}"><span class="value"><span>${name}</span><output for="slider-${id}">0</output></span>
        <input type="range" min="-1" max="1" step="0.0001" id="slider-${id}" title="양끝 최대 정점 이동 ${peak[0]} / ${peak[1]} mm"></label>
        <button type="button" class="lock">잠금</button>`;
      const input = row.querySelector('input');
      const label = row.querySelector('output');
      const lock = row.querySelector('button');
      sliders.set(id, {input, label, lock, row, name});
      input.addEventListener('input', () => {
        stopHistory();
        draft = {...state.parameters, [id]: input.valueAsNumber};
        label.value = Number(draft[id].toFixed(4));
        scheduleDraw();
      });
      input.addEventListener('change', commitDraft);
      lock.addEventListener('click', () => {
        const ids = new Set(state.lockedIds);
        if (ids.has(id)) ids.delete(id);
        else ids.add(id);
        setLocks(ids);
      });
      $('sliders').append(row);
    }
  }
}

function commitDraft() {
  if (!draft) return;
  state = commitParameters(state, draft, 'adjust');
  disposeDraft();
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
  state = {...state, comparison: Number(button.dataset.comparison)};
  for (const control of comparisonButtons) pressed(control, control === button);
  refreshVariants();
});
$('group').addEventListener('change', event => {
  stopHistory();
  state = {...state, activeGroup: event.target.value};
  refresh();
});
$('variation').addEventListener('input', event => {
  stopHistory();
  state = {...state, variation: event.target.valueAsNumber};
  $('variation-label').value = `${Math.round(100 * state.variation)}%`;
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
$('reset').addEventListener('click', () => {
  stopHistory();
  const parameters = {...state.parameters};
  for (const {id} of groupMembers()) if (!state.lockedIds.includes(id)) parameters[id] = 0;
  state = commitParameters(state, parameters, 'reset');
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

const fileName = () => `seolo-face-${new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Seoul'}).format().replaceAll('-', '')}.json`;
const saveText = () => {
  commitDraft();
  return JSON.stringify(state, null, 2) + '\n';
};
const jsonFile = () => new File([saveText()], fileName(), {type: 'application/json'});
$('save').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([saveText()], {type: 'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName();
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  announce('JSON 다운로드를 요청했습니다. 브라우저의 다운로드 또는 파일 앱에서 열 수 있습니다.');
});
$('share').addEventListener('click', async () => {
  try {
    await navigator.share({files: [jsonFile()]});
    announce('JSON 파일을 공유했습니다.');
  } catch (error) {
    if (error.name !== 'AbortError') announce('이 브라우저의 다운로드 또는 JSON 텍스트 저장을 이용해 주세요.');
  }
});
$('copy').addEventListener('click', () => {
  $('json-text').value = saveText();
  $('json-dialog').showModal();
});
$('copy-text').addEventListener('click', async () => {
  const text = $('json-text');
  text.select();
  try {
    await navigator.clipboard.writeText(text.value);
    announce('JSON 텍스트를 복사했습니다.');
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
  if (!file) return;
  const ticket = ++loadTicket;
  try {
    if (file.size > MAX_FILE_BYTES) throw new Error('32 MiB 이하 JSON을 선택해 주세요.');
    const imported = validateSession(JSON.parse(await file.text()), basis);
    if (ticket !== loadTicket) return;
    stopHistory();
    stopMotion();
    disposeDraft();
    state = imported;
    $('sliders-panel').open = state.mode === 'adjust';
    refresh();
    announce(`${file.name} 불러오기 완료`);
  } catch (error) {
    if (ticket === loadTicket) announce(`불러오지 못했습니다. ${error instanceof SyntaxError ? '올바른 JSON 파일을 선택하세요.' : error.message}`);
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
$('retry').addEventListener('click', () => {
  if (!contextLost) {
    start();
    return;
  }
  try {
    sessionStorage.setItem(recoveryKey, saveText());
    location.reload();
  } catch {
    announce('현재 얼굴을 보존하려면 JSON을 저장한 뒤 페이지를 다시 열어 주세요.');
  }
});

async function start() {
  $('stage-status').textContent = '설오 모델과 얼굴 기저 불러오는 중…';
  $('retry').hidden = true;
  stage.setAttribute('aria-busy', 'true');
  try {
    const data = await loadSeolo();
    ({basis, clips} = data);
    try {
      viewer = makeViewer(canvas, data);
    } catch (error) {
      throw new Error('3D 화면을 열 수 없습니다. WebGL 2와 브라우저 그래픽 가속을 확인해 주세요.', {cause: error});
    }
    state = newSession(basis, crypto.getRandomValues(new Uint32Array(1))[0]);
    try {
      const recovery = sessionStorage.getItem(recoveryKey);
      sessionStorage.removeItem(recoveryKey);
      if (recovery) state = validateSession(JSON.parse(recovery), basis);
    } catch {
      announce('그래픽 오류 이전 작업을 자동으로 불러오지 못했습니다.');
    }
    createControls();
    $('sliders-panel').open = state.mode === 'adjust';
    enable([...cardElements, ...modeButtons, ...frameButtons, ...angleButtons, ...comparisonButtons,
      ...['load', 'save', 'copy', 'share', 'camera-reset', 'clip', 'scrub', 'motion-play', 'loop', 'group',
        'variation', 'stop', 'lock-group', 'reset', 'history'].map($)]);
    if (typeof navigator.canShare === 'function') $('share').hidden = !navigator.canShare({files: [jsonFile()]});
    inputReady = true;
    $('stage-message').hidden = true;
    refresh();
  } catch (error) {
    $('stage-status').textContent = error.message;
    $('retry').hidden = false;
    console.error(error);
  } finally {
    stage.setAttribute('aria-busy', 'false');
  }
}

start();
