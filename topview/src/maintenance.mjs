const G = globalThis;
const tabs = [['training', '수련'], ['skills', '기예'], ['equipment', '장비']];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
  ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const core = () => G.HONRO_CORE;
const name = cls => G.HONRO_CONTENT.hero[cls].name;
const icon = id => core().icon('skill:' + id, '', 42);
const pressed = value => `aria-pressed="${!!value}"`;
const localReason = value => value.replace(/용병 Lv\./g, '경지 ').replace(/Lv\./g, '랭크 ').replace(/선행 기술/g, '선행 기예').replace(/스킬 포인트/g, '수련점').replace(/미습득 기술/g, '아직 배우지 않았습니다.');
const label = value => `aria-label="${esc(value)}"`;

function button(action, text, data = '', attrs = '') {
  return `<button type="button" data-action="maintenance-${action}" ${data} ${attrs}>${text}</button>`;
}

export function skillTile(id, status, selected, attrs, state = '') {
  return `<button type="button" class="maintenance-tile" data-state="${state}" ${attrs} ${pressed(selected)}>
    <span class="maintenance-tile-icon">${icon(id)}</span>
    <strong>${esc(core().SKILLS[id].name)}</strong><small>${esc(status)}</small></button>`;
}

function heroState(app) {
  const heroes = app.maintenance.heroes;
  return heroes[app.cls] ??= {branch: 0, selected: new Map(), positions: {}};
}

function heading(app, hero) {
  const C = core(), cls = app.cls, active = app.campTab;
  return `<div class="maintenance-context">
    <span class="maintenance-portrait" aria-hidden="true">${G.HonroPortraits.markup(cls, 'icon', 'maintenance')}</span>
    <div class="maintenance-identity"><h2>${esc(name(cls))}</h2>
      <span>${app.debugMode ? '디버그 · ' : ''}경지 ${C.levelOf(hero)}</span></div>
    ${button('order-open', '출정 순서 변경', '', G.HonroPlayerTurnOrder.known(app.profile).length < 2 ? 'disabled' : '')}
    ${button('close', '×', '', 'class="maintenance-close" aria-label="정비 닫기"')}
  </div>
  <div class="maintenance-tabline">
    <nav class="maintenance-tabs" role="tablist" aria-label="정비">
      ${tabs.map(([id, title]) => button('tab', title, `id="maintenance-tab-${id}" data-id="${id}"`,
        `role="tab" aria-selected="${active === id}" aria-controls="armory" tabindex="${active === id ? 0 : -1}"`)).join('')}
    </nav>
    <div class="maintenance-budget" aria-live="polite">수련점 <strong>${C.pointsLeft(hero, cls)}</strong></div>
  </div>`;
}

function orderList(app) {
  const crew = G.HonroPlayerTurnOrder.known(app.profile);
  return crew.map((cls, index) => `<li><span>${index + 1}</span><strong>${esc(name(cls))}</strong>
    ${[-1, 1].map(delta => button('order-move', delta < 0 ? '↑' : '↓',
      `data-class="${cls}" data-id="${delta}"`,
      `${label(name(cls) + (delta < 0 ? ' 앞으로' : ' 뒤로'))} ${!crew[index + delta] ? 'disabled' : ''}`)).join('')}
  </li>`).join('');
}

function openOrder(app) {
  app.open(`<h2 id="maintenance-order-title">출정 순서 변경</h2>
    <ol class="maintenance-order-list">${orderList(app)}</ol>`, 'maintenance-order-dialog');
  app.modal.querySelector('.maintenance-order-dialog').setAttribute('aria-labelledby', 'maintenance-order-title');
}

function moveOrder(app, el) {
  const order = G.HonroPlayerTurnOrder, crew = order.known(app.profile);
  const cls = el.dataset.class, delta = Number(el.dataset.id), index = crew.indexOf(cls);
  const target = index >= 0 && (delta === -1 || delta === 1) && crew[index + delta];
  if (!target || !order.commit(app, order.reordered(app.profile, cls, target))) return;
  const list = app.modal.querySelector('.maintenance-order-list');
  list.innerHTML = orderList(app);
  const controls = [...list.querySelectorAll(`button[data-class="${cls}"]:enabled`)];
  (controls.find(button => button.dataset.id === el.dataset.id) || controls[0])?.focus();
}

function selectedSkill(app) {
  const state = heroState(app);
  return state.selected.get(state.branch);
}

function rankStatus(app, id) {
  const C = core(), s = C.SKILLS[id], h = app.profile.heroes[app.cls], rank = h.ranks[id] || 0;
  if (s.basic) return ['fixed', '고정'];
  if (s.ultimate) return C.ultimateUnlocked(h, app.cls) ? ['learned', '해금'] : ['locked', '잠김'];
  if (app.profile.loadouts[app.cls].includes(id)) return ['worn', `✓ ${rank}/8`];
  if (s.passive && rank) return ['worn', `적용 ${rank}/8`];
  if (rank) return ['learned', `${rank}/8`];
  return C.trainReason(h, id) ? ['locked', '잠김'] : ['available', '0/8'];
}

function effectRows(id, rank) {
  return core().skillEffectRows(id, rank, G.HonroTopview.maintenanceSkillPresentation?.[id]);
}

function skillEffects(id, rank) {
  const s = core().SKILLS[id], fixed = s.basic || s.ultimate;
  const target = fixed ? 1 : Math.min(8, rank + 1);
  const previous = rank > 0 && rank < 8 && !fixed ?
    new Map(effectRows(id, rank).map(row => [row.label, row.value])) : null;
  const title = previous ? `${rank} → ${target} 랭크` :
    fixed ? '고정 효과' : rank ? `${rank} 랭크` : '습득 시 · 1 랭크';
  const effects = effectRows(id, target);
  const changed = row => previous && previous.get(row.label) !== row.value;
  if (previous) effects.sort((a, b) => Number(changed(b)) - Number(changed(a)));
  const rows = effects.map(row => `<div><dt>${esc(row.label.replace(/\bMP\b/g, '기력'))}</dt>
    <dd>${changed(row) ? `${esc(previous.get(row.label) ?? '—')} → ` : ''}${esc(row.value)}</dd></div>`);
  return `<dl class="maintenance-values maintenance-core-effect" aria-label="${title}">${rows.slice(0, 2).join('')}</dl>
    ${rows.length > 2 ? `<details class="maintenance-more" id="maintenance-effects-${id}">
      <summary>추가 효과 <small>${title}</small></summary><dl class="maintenance-values">${rows.slice(2).join('')}</dl></details>` : ''}`;
}

function skillDetail(app, id) {
  const C = core(), h = app.profile.heroes[app.cls], s = C.SKILLS[id], rank = h.ranks[id] || 0;
  const t = C.TALENT_MAP[id], train = t && C.trainReason(h, id), refund = t && C.untrainReason(h, id);
  const reasons = [train, rank && refund].filter(Boolean);
  const ultimate = s.ultimate && C.ultimateProgress(h, app.cls);
  const worn = app.profile.loadouts[app.cls].indexOf(id);
  const field = G.HonroTopview.maintenanceSkillPresentation?.[id];
  const notes = C.fieldSkillNotes(app.profile, id);
  const cost = effectRows(id, Math.max(1, rank)).find(row => /^(MP|기력)$/.test(row.label))?.value;
  const previewRank = s.basic || s.ultimate ? '고정' : rank ? `${rank} 랭크` : '습득 시 · 1 랭크';
  return `<article class="maintenance-detail" aria-labelledby="maintenance-skill-title">
    <header class="maintenance-detail-title">
      <div class="maintenance-skill-name">
        <span class="maintenance-tile-icon">${icon(id)}</span>
        <div><h2 id="maintenance-skill-title">${esc(s.name)}</h2>
        <p>${s.basic ? '고정 기본기' : s.passive ? (rank ? '상시 적용 중' : '습득 즉시 상시 적용') :
          s.ultimate ? '비기' : worn > 0 ? `슬롯 ${worn + 1} 장착 중` : rank ? '습득' : '미습득'}${cost ? ' · 기력 ' + esc(cost) : ''}</p></div>
      </div>
      ${t ? `<div class="maintenance-rank">
        ${button('rank', '−', `data-id="-1" data-skill="${id}"`, `${label('1 랭크 회수')} ${refund ? 'disabled' : ''}`)}
        <div class="maintenance-rank-meter" role="meter" aria-label="투자한 수련점" aria-valuemin="0" aria-valuemax="${t.maxRank}" aria-valuenow="${rank}">
          <strong>${rank} / ${t.maxRank}</strong>
          <span class="maintenance-rank-track" aria-hidden="true">
            ${Array.from({length: t.maxRank}, (_, i) => `<i${i < rank ? ' class="filled"' : ''}></i>`).join('')}
          </span>
        </div>
        ${button('rank', '+', `data-id="1" data-skill="${id}"`, `${label(rank ? '1 랭크 강화' : '기예 습득')} ${train ? 'disabled' : ''}`)}
      </div>` : ''}
      ${reasons.length ? `<p class="maintenance-rank-note">${reasons.map(reason => esc(localReason(reason))).join(' · ')}</p>` : ''}
    </header>
    ${ultimate && !C.ultimateUnlocked(h, app.cls) ? `<p>사용 계열을 모두 1 랭크 이상 습득하면 해금됩니다. ${ultimate.learned} / ${ultimate.total}</p>` : ''}
    <div class="maintenance-detail-grid">
      <section class="maintenance-preview" data-skill-preview id="maintenance-preview-${id}" data-camp-retain>
        <canvas id="maintenance-preview-canvas" width="640" height="320" ${label(s.name + ' 3D 시연')}></canvas>
        <div class="maintenance-preview-controls"><p class="preview-observation" aria-live="off"></p>
          ${button('preview', '다시 재생')}</div>
      </section>
      <div class="maintenance-copy">
        <p>${esc(field?.desc ?? s.desc)}</p><p class="maintenance-preview-rank">3D 시연 · ${previewRank}${s.passive ? ' · 미적용 → 적용' : ''}</p>
        ${skillEffects(id, rank)}
        <details class="maintenance-more" id="maintenance-notes-${id}"><summary>사용법과 공격 속성</summary>
          ${notes ? `<p>${esc(notes)}</p>` : ''}${C.damageVarianceView(s)}${s.passive ? '' : C.existenceAttackView(s)}
        </details>
      </div>
    </div>
  </article>`;
}

function slotPicker(app, slot) {
  const C = core(), current = app.profile.loadouts[app.cls][slot];
  const known = C.knownSkills(app.profile.heroes[app.cls], app.cls).filter(id => app.canEquip(id));
  return `<section class="maintenance-slot-picker" aria-label="장착할 기예">
    <div class="maintenance-row"><h3>슬롯 ${slot + 1}에 장착</h3>
      ${current ? button('remove', '장착 해제', `data-slot="${slot}"`) : ''}
      ${button('cancel', '취소')}</div>
    <div class="maintenance-skills">${known.map(id => {
      const [state, text] = rankStatus(app, id);
      return skillTile(id, text, current === id,
        `data-action="maintenance-apply" data-slot="${slot}" data-skill="${id}" ${current === id ? 'disabled' : ''}`, state);
    }).join('') || '<p>사용 기예를 먼저 배우세요.</p>'}</div>
  </section>`;
}

function skills(app) {
  const C = core(), cls = app.cls, state = heroState(app), id = selectedSkill(app);
  const nodes = C.TALENTS.filter(t => t.cls === cls && t.branch === state.branch).sort((a, b) => a.row - b.row);
  const ultimate = C.ultimateSkill(cls);
  return `${state.pickSlot ? `<div class="maintenance-equip-instruction">
    <span>장착할 슬롯을 고르세요.</span>${button('cancel', '취소')}</div>` : ''}
  <nav class="maintenance-branches" aria-label="기예 계열">
    ${C.BRANCHES[cls].map((branch, index) => button('branch', esc(branch.name),
      `data-id="${index}"`, pressed(state.branch === index))).join('')}</nav>
  <div class="maintenance-skills" aria-label="계열 기예">
    ${nodes.map(({id: key, prereq}, index) => {
      const [state, status] = rankStatus(app, key);
      return skillTile(key, status, id === key, `data-action="maintenance-skill" data-skill="${key}"
        ${prereq && prereq === nodes[index - 1]?.id ? 'data-prerequisite' : ''}`, state);
    }).join('')}
  </div>
  ${C.SKILLS[ultimate]?.ultimate ? button('special', esc(C.SKILLS[ultimate].name), `data-skill="${ultimate}"`) : ''}
  ${state.slot > 0 ? slotPicker(app, state.slot) : id ? skillDetail(app, id) :
    '<p class="maintenance-empty">기예를 고르면 효과와 시연을 볼 수 있습니다.</p>'}`;
}

function slots(app) {
  const C = core(), cls = app.cls, state = heroState(app), id = selectedSkill(app);
  const loadout = app.profile.loadouts[cls], worn = loadout.indexOf(id);
  const choosing = !!state.slot || state.pickSlot;
  return `<section class="maintenance-slots" aria-label="갖춘 기예">
    <div class="maintenance-loadout">
      ${[0, 1, 2, 3].map(i => {
        const sk = loadout[i], title = C.SKILLS[sk]?.name ?? '빈 슬롯';
        return button('slot', `<span class="maintenance-slot-icon">${sk ? icon(sk) : '+'}</span>
          <span><small>${i === 0 ? '기본기' : `슬롯 ${i + 1}`}</small><strong>${esc(title)}</strong></span>`,
          `data-slot="${i}"`, `${pressed(state.slot === i || i === 0 && id === sk)}
          ${label(`${i === 0 ? '고정 기본기' : `슬롯 ${i + 1}`} · ${title}`)}
          ${state.pickSlot && (i === 0 || worn === i) ? 'disabled' : ''}`);
      }).join('')}
    </div>
    <div class="maintenance-loadout-actions">
      ${button('equip', worn > 0 || !id ? '슬롯 변경' : '장착', '',
        `class="maintenance-primary" ${!app.canEquip(id) || choosing ? 'disabled' : ''}`)}
      ${button('remove', '장착 해제', `data-slot="${worn}"`, worn < 1 || choosing ? 'disabled' : '')}
    </div>
  </section>`;
}

function training(app, h) {
  const C = core(), cls = app.cls, stats = C.heroStats(h, cls), level = C.levelOf(h);
  const trained = C.statTrainingRank(h), sp = C.pointsLeft(h, cls);
  const entries = [
    ['체력', stats.hp], ['기력', stats.mp], ['공격', `${stats.attack.toFixed(2)}×`],
    ['방어', `${Math.round(stats.armor * 100)}%`], ['치명 확률', `${(stats.critChance * 100).toFixed(1)}%`],
    ['치명 배율', `${stats.critMultiplier.toFixed(2)}×`], ['이동', stats.move], ['기력 회복', stats.regen.toFixed(2)]
  ];
  const confirm = app.maintenance.confirm;
  return `<section class="maintenance-training">
    <header><h2>${esc(name(cls))}의 수련</h2><button type="button" data-action="tuning">조율</button></header>
    <p>경지 ${level} · ${C.xpToNext(level) ? `${(h.xp - C.xpAtLevel(level)).toLocaleString()} / ${C.xpToNext(level).toLocaleString()} XP` : '최대 경지'}</p>
    <progress value="${C.xpFraction(h)}" max="1" aria-label="다음 경지까지의 경험치"></progress>
    <dl class="maintenance-stats">${entries.map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl>
    <details class="maintenance-more" id="maintenance-defense-${cls}"><summary>형 · 기 · 혼 피해 반응</summary>
      ${C.existenceDefenseView({side: 0})}</details>
    <section class="maintenance-training-section">
      <h3>기초 단련 · ${trained}회</h3>
      <p>한 번 단련할 때 수련점 1을 써서 기본 능력을 높입니다.</p>
      <div class="maintenance-gains">${C.STAT_KEYS.map(key =>
        `<span>${C.STAT_LABELS[key]} <b>${C.statGainLabel(cls, key)}</b></span>`).join('')}</div>
      <div class="maintenance-row">
        <button type="button" data-action="refund-stat" ${trained ? '' : 'disabled'}>− 1회 회수</button>
        <button type="button" data-action="invest-stat" ${sp > 0 && trained < 60 ? '' : 'disabled'}>＋ 1회 단련</button>
      </div>
    </section>
    <section class="maintenance-training-section">
      <h3>기예 수련점</h3><div class="maintenance-row">
        ${button('confirm', '고르게 익히기', 'data-id="autotrain"')}
        ${button('confirm', '돌려받기', 'data-id="reset-talents"')}
      </div>
      ${confirm ? `<div class="maintenance-row" role="group" aria-label="기예 수련점 변경 확인">
        <span>${confirm === 'autotrain' ? '남은 수련점을 기예에 분배할까요?' : '기예와 기초 단련에 쓴 수련점을 모두 회수할까요?'}</span>
        ${button('bulk', '확인', `data-id="${confirm}"`)}${button('confirm', '취소')}
      </div>` : ''}
    </section>
    ${app.debugMode ? app.debugLevelMarkup(cls) : ''}
  </section>`;
}

function workspace(app) {
  const hero = app.profile.heroes[app.cls], tab = app.campTab;
  return `<header class="maintenance-header">${heading(app, hero)}${tab === 'skills' ? slots(app) : ''}</header>
    <div id="armory" class="maintenance-body" role="tabpanel" aria-labelledby="maintenance-tab-${tab}" tabindex="0">
      ${app.maintenance.saveFailed ? `<div class="maintenance-row maintenance-save" role="alert">
        <span>변경을 기록에 저장하지 못했습니다.</span>${button('save', '다시 저장')}</div>` : ''}
      ${tab === 'skills' ? skills(app) : tab === 'equipment' ?
        G.HonroEquipmentUI.maintenancePanel(app) : training(app, hero)}
      ${app.profile.honroBattle ? '<details class="maintenance-more"><summary>진행 중인 전투</summary><p>수련과 기예 변경은 다시 걷기나 다음 장부터 적용됩니다. 이어서 걷기는 저장된 전투 상태와 기예를 사용합니다.</p></details>' : ''}
    </div>`;
}

export function active(app) {
  return app.screen === 'camp' && !!app.root.querySelector('.maintenance-workspace');
}

export function renderMaintenance(app, cls) {
  if (!active(app)) {
    app.stopBattle();
    app.close();
    app.screen = 'camp';
    app.maintenance = {heroes: {}};
    const entryTab = app.maintenanceEntryTab;
    app.campTab = entryTab || 'training';
    app.maintenanceEntryTab = null;
    if (!entryTab) app.equipmentFilter = null;
    app.equipmentSelected = app.equipmentTransferId = null;
    app.root.innerHTML = '<main class="screen camp-screen maintenance-screen"><section class="maintenance-workspace" aria-label="모닥불 정비"></section></main>';
  }
  app.prepareDebugCamp();
  if (!app.profile.recruited.includes(cls)) cls = app.profile.recruited[0];
  const work = app.maintenance, host = app.root.querySelector('.maintenance-workspace');
  const first = !host.firstElementChild;
  const prior = heroState(app), oldBody = host.querySelector('#armory');
  const expanded = [...host.querySelectorAll('details[open][id]')].map(node => node.id);
  if (oldBody) {
    prior.positions[work.tab] = [oldBody.scrollTop, host.scrollTop];
    prior.equipment = app.equipmentSelected;
    prior.filter = app.equipmentFilter;
  }
  if (app.cls !== cls) {
    prior.slot = undefined;
    prior.pickSlot = false;
    work.confirm = null;
    app.cls = cls;
    const next = heroState(app);
    app.equipmentSelected = next.equipment ?? null;
    app.equipmentFilter = next.filter ?? null;
    app.equipmentTransferId = null;
  }
  const state = heroState(app);
  work.tab = app.campTab;
  const id = work.tab === 'skills' && !state.slot ? selectedSkill(app) : null;
  if (work.preview?.id !== id) releasePreview(app);
  G.HonroCampRenderer.patch(host, workspace(app));
  for (const key of expanded) {
    const detail = document.getElementById(key);
    if (detail) detail.open = true;
  }
  const [bodyTop, hostTop] = state.positions[work.tab] || [0, 0];
  host.querySelector('#armory').scrollTop = bodyTop;
  host.scrollTop = hostTop;
  if (id) ensurePreview(app, id);
  app.drawPortraits();
  if (first) host.querySelector('.maintenance-close').focus({preventScroll: true});
}

function releasePreview(app) {
  const work = app.maintenance;
  if (!work?.preview) return;
  const {preview} = work.preview;
  work.preview = null;
  G.HonroSkillPreview?.release?.(preview);
}

function ensurePreview(app, id) {
  const work = app.maintenance, hero = app.profile.heroes[app.cls];
  const canvas = app.root.querySelector('#maintenance-preview-canvas');
  if (!canvas) return;
  if (work.preview?.canvas === canvas) {
    G.HonroSkillPreview.updateRank(work.preview.preview, hero);
    return;
  }
  releasePreview(app);
  const request = {canvas, id};
  work.preview = request;
  request.preview = G.HonroSkillPreview.setup(app, id, hero, canvas, {retry: () => replay(app)});
}

function replay(app) {
  const id = selectedSkill(app), canvas = app.root.querySelector('#maintenance-preview-canvas');
  if (!id || !canvas) return;
  if (G.HonroSkillPreview.replay?.(app.maintenance.preview?.preview)) return;
  releasePreview(app);
  canvas.replaceWith(canvas.cloneNode());
  ensurePreview(app, id);
}

export function tickMaintenance(app, dt) {
  const request = app.maintenance?.preview;
  if (!request) return;
  if (app.screen !== 'camp' || !request.canvas.isConnected) {
    releasePreview(app);
    return;
  }
  if (!app.modal.classList.contains('open') && !document.hidden) {
    G.HonroSkillPreview.tick(app, request.preview, dt);
  }
}

export function maintenanceKey(app, event) {
  if (!active(app) || app.modal.classList.contains('open')) return false;
  const tab = event.target.closest?.('[data-action="maintenance-tab"]');
  if (tab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.code)) {
    const i = tabs.findIndex(([id]) => id === tab.dataset.id);
    const next = event.code === 'Home' ? 0 : event.code === 'End' ? tabs.length - 1 :
      (i + (event.code === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    event.preventDefault();
    app.root.querySelector(`#maintenance-tab-${tabs[next][0]}`).click();
    return true;
  }
  if (event.code !== 'Escape') return false;
  const state = heroState(app);
  event.preventDefault();
  if (state.pickSlot || state.slot !== undefined) handleMaintenance(app, {dataset: {action: 'maintenance-cancel'}});
  else closeMaintenance(app);
  return true;
}

function closeMaintenance(app) {
  const cls = app.cls;
  releasePreview(app);
  app.showRest();
  requestAnimationFrame(() => app.root.querySelector(`.rest-person[data-class="${cls}"]`)?.focus({preventScroll: true}));
}

export function handleMaintenance(app, el) {
  const action = el.dataset.action;
  if (!action.startsWith('maintenance-')) return false;
  if (!active(app)) return true;
  if (app.modal.classList.contains('open')) {
    if (action === 'maintenance-order-move' && app.modalKind === 'maintenance-order-dialog' && app.modal.contains(el))
      moveOrder(app, el);
    return true;
  }
  const {id, skill} = el.dataset, slot = Number(el.dataset.slot);
  const state = heroState(app), selected = selectedSkill(app), cls = app.cls;
  const C = core(), loadout = app.profile.loadouts[cls];
  switch (action) {
    case 'maintenance-save':
      app.maintenance.saveFailed = app.persist() === false;
      break;
    case 'maintenance-close':
      closeMaintenance(app);
      return true;
    case 'maintenance-order-open':
      openOrder(app);
      return true;
    case 'maintenance-tab':
      if (tabs.some(([tab]) => tab === id)) app.campTab = id;
      app.maintenance.confirm = null;
      state.slot = undefined;
      state.pickSlot = false;
      app.showCamp();
      app.root.querySelector(`#maintenance-tab-${app.campTab}`)?.focus({preventScroll: true});
      return true;
    case 'maintenance-branch':
      if (C.BRANCHES[cls][Number(id)]) state.branch = Number(id);
      state.slot = undefined;
      state.pickSlot = false;
      break;
    case 'maintenance-skill':
    case 'maintenance-special':
      if (C.SKILLS[skill]?.cls === cls && (C.TALENT_MAP[skill] || C.SKILLS[skill].ultimate))
        state.selected.set(state.branch, skill);
      state.slot = undefined;
      state.pickSlot = false;
      break;
    case 'maintenance-rank':
      if (skill === selected && C.TALENT_MAP[skill]?.cls === cls && (id === '1' || id === '-1'))
        app.changeRank(skill, Number(id), false);
      return true;
    case 'maintenance-equip':
      if (app.canEquip(selected)) {
        state.pickSlot = true;
        state.slot = undefined;
        app.showCamp();
        app.root.querySelector('.maintenance-loadout button:not(:disabled)')?.focus({preventScroll: true});
      }
      return true;
    case 'maintenance-slot':
      if (slot === 0 && !state.pickSlot) {
        state.selected.set(state.branch, C.baseSkill(cls));
        state.slot = undefined;
      } else if (slot >= 1 && slot <= 3 && state.pickSlot && app.canEquip(selected)) {
        if (loadout[slot] === selected) return true;
        state.pickSlot = false;
        app.equipIncoming = selected;
        app.equipConfirm(slot);
        return true;
      } else if (slot >= 1 && slot <= 3) {
        state.slot = slot;
        app.showCamp();
        const picker = app.root.querySelector('.maintenance-slot-picker');
        picker.scrollIntoView({block: 'nearest'});
        picker.querySelector('button:not(:disabled)')?.focus({preventScroll: true});
        return true;
      }
      break;
    case 'maintenance-apply':
      if (state.slot === slot && app.canEquip(skill)) {
        state.slot = undefined;
        if (C.TALENT_MAP[skill]) state.branch = C.TALENT_MAP[skill].branch;
        state.selected.set(state.branch, skill);
        app.equipIncoming = skill;
        app.equipConfirm(slot);
      }
      return true;
    case 'maintenance-remove':
      if (slot >= 1 && slot <= 3 && loadout[slot]) {
        state.slot = undefined;
        app.unequip(slot);
      }
      return true;
    case 'maintenance-cancel':
      state.pickSlot = false;
      state.slot = undefined;
      break;
    case 'maintenance-preview':
      replay(app);
      return true;
    case 'maintenance-confirm':
      app.maintenance.confirm = id;
      break;
    case 'maintenance-bulk':
      if (app.maintenance.confirm !== id) return true;
      app.maintenance.confirm = null;
      if (id === 'autotrain') C.autoTrain(app.profile.heroes[cls], cls);
      else if (id === 'reset-talents') C.resetTalents(app.profile.heroes[cls], cls);
      else return true;
      C.sanitizeLoadout(app.profile, cls);
      app.saveCampAllocation();
      break;
  }
  app.showCamp();
  return true;
}
