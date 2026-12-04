import {pilotEquipment, equipmentInfo, openParty} from './ui3b-equipment.mjs';

const G = globalThis;
const tabs = [['training', '수련'], ['skills', '기예'], ['equipment', '장비']];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
  ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const core = () => G.HONRO_CORE;
const name = cls => G.HONRO_CONTENT.hero[cls].name;
const icon = (id, size = 42) => core().icon('skill:' + id, '', size);
const pilot = () => !!G.HonroTopview?.ui3b;
const pressed = value => `aria-pressed="${!!value}"`;
const localReason = value => value.replace(/용병 Lv\./g, '경지 ').replace(/Lv\./g, '랭크 ').replace(/선행 기술/g, '선행 기예').replace(/스킬 포인트/g, '수련점').replace(/미습득 기술/g, '아직 배우지 않았습니다.');
const label = value => `aria-label="${esc(value)}"`;
const tuningLabel={archer:'화살 속도',mage:'술법 범위·위력',knight:'방패·돌격'};
const tabMarks={
  training:'<path d="M8 19h16M10 15h12M12 11h8M16 4v3M8 7l2 2m14-2-2 2"/>',
  skills:'<path d="m16 4 8 8-8 8-8-8 8-8ZM16 20v6m-4 0h8"/>',
  equipment:'<path d="m8 10 4-4h8l4 4v14H8V10Zm0 4h16m-10 0v4h4v-4"/>'
};
const tabMark=id=>`<svg viewBox="0 0 32 30" fill="none" stroke="currentColor" stroke-width="1.55" aria-hidden="true">${tabMarks[id]}</svg>`;

function button(action, text, data = '', attrs = '') {
  return `<button type="button" data-action="maintenance-${action}" ${data} ${attrs}>${text}</button>`;
}

export function skillTile(id, status, selected, attrs, state = '', size = 42) {
  return `<button type="button" class="maintenance-tile" data-state="${state}" ${attrs} ${pressed(selected)}>
    <span class="maintenance-tile-icon">${icon(id, size)}</span>
    <strong>${esc(core().SKILLS[id].name)}</strong><small>${esc(status)}</small></button>`;
}

function heroState(app, cls = app.cls) {
  const heroes = app.maintenance.heroes;
  return heroes[cls] ??= {branch: 0, selected: new Map(), positions: {}};
}

function heading(app, hero) {
  const C = core(), cls = app.cls, active = app.campTab;
  const roster = pilot() && !app.ui2Rest?.controls?.people?.size ? G.HonroRestJourney.restPeople(app) : [];
  return `<div class="maintenance-context">
    <span class="maintenance-portrait" aria-hidden="true">${G.HonroPortraits.markup(cls, 'icon', 'maintenance')}</span>
    <div class="maintenance-identity"><h2>${esc(name(cls))}</h2>
      <span>${app.debugMode ? '디버그 · ' : ''}경지 ${C.levelOf(hero)}</span></div>
    ${button('order-open', pilot() ? '출정 순서' : '출정 순서 변경', '',
      `${label('출정 순서 변경')} ${G.HonroPlayerTurnOrder.known(app.profile).length < 2 ? 'disabled' : ''}`)}
    ${button('close', '×', '', 'class="maintenance-close" aria-label="정비 닫기"')}
  </div>
  ${roster.length > 1 ? `<nav class="maintenance-roster" aria-label="정비할 동행">${roster.map(({cls: person}) =>
    `<button type="button" data-action="hero" data-class="${person}" ${pressed(person === cls)}>${esc(name(person))}</button>`).join('')}</nav>` : ''}
  <div class="maintenance-tabline">
    <nav class="maintenance-tabs" role="tablist" aria-label="정비">
      ${tabs.map(([id, title]) => button('tab', `${tabMark(id)}<span>${title}</span>`, `id="maintenance-tab-${id}" data-id="${id}"`,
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

function pilotLoadout(app, state, id) {
  const loadout = app.profile.loadouts[app.cls], worn = loadout.indexOf(id);
  const choosing = state.pickSlot || state.slot > 0;
  return `<section class="ui3b-loadout" data-anchor="skill-loadout" aria-label="갖춘 기예">
    <div class="ui3b-wells">${[0, 1, 2, 3].map(slot => {
      const skill = loadout[slot], title = core().SKILLS[skill]?.name || '빈 칸';
      return button('slot', `<span class="ui3b-socket">${skill ? icon(skill, 56) : '+'}<small>${slot ? slot + 1 : '기본'}</small></span>`,
        `data-slot="${slot}"`, `${pressed(state.slot === slot || slot === 0 && id === skill)} title="${esc(title)}"
        ${label((slot === 0 ? '고정 기본기' : `슬롯 ${slot + 1}`) + ' · ' + title)}
        ${state.pickSlot && (slot === 0 || worn === slot) ? 'disabled' : ''}`);
    }).join('')}</div>
    <div class="ui3b-loadout-actions" data-anchor="skill-loadout-actions">
      ${button(choosing ? 'cancel' : 'equip', choosing ? '취소' : worn > 0 ? '슬롯 변경' : '장착', '',
        `class="ui3b-command" ${!choosing && !app.canEquip(id) ? 'disabled' : ''}`)}
      ${button('remove', '해제', `data-slot="${worn}"`, worn <= 0 || choosing ? 'disabled' : '')}
    </div>
  </section>`;
}

const pilotSummaries = {
  A01: '겨눈 방향으로 화살 한 발을 쏩니다.',
  A02: '적과 얇은 목재를 꿰뚫으며 관통할 때마다 피해가 줄어듭니다.',
  AP01: '0.5초 간격으로 후속 화살이 이어집니다. 후속타마다 피해가 약해집니다.'
};

function pilotDetail(app, state, id) {
  const C = core(), h = app.profile.heroes[app.cls], s = C.SKILLS[id], talent = C.TALENT_MAP[id];
  const rank = h.ranks[id] || 0, max = talent?.maxRank ?? 8;
  const train = talent && C.trainReason(h, id), refund = talent && C.untrainReason(h, id);
  const unlock = s?.ultimate && C.ultimateProgress(h, app.cls);
  const status = state.pickSlot ? '위에서 장착할 칸을 고르세요.' : [train, rank && refund].filter(Boolean).map(localReason).join(' · ');
  const progress = unlock ? `${unlock.learned} / ${unlock.total} 계열 수련` : s?.passive ? '미적용 → 적용' : '';
  const description = id === 'A14' ?
    `먼 표적을 노리는 정밀 사격입니다. 목표 원에 직접 맞히면 피해가 ${C.precisionFactor(s)}배가 됩니다.` :
    pilotSummaries[id] || G.HonroTopview.maintenanceSkillPresentation?.[id]?.desc || s?.desc;
  return `<article class="ui3b-skill-detail ui3b-inset" data-anchor="skill-detail">
    <header class="ui3b-detail-head" data-anchor="skill-title">
      <h2>${state.slot ? `슬롯 ${state.slot + 1}` : s ? esc(s.name) : '기예를 고르세요'}</h2>
      <div class="maintenance-rank ui3b-rank" data-anchor="skill-rank">
        ${button('rank', '−', `data-id="-1" data-skill="${id ?? ''}"`, `${label('수련점 1 회수')} ${!talent || refund || state.slot ? 'disabled' : ''}`)}
        <div class="maintenance-rank-meter" role="meter" aria-label="투자한 수련점" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${rank}">
          <strong>${talent ? `${rank} / ${max}` : s ? '고정' : '–'}</strong>
          <span class="maintenance-rank-track" aria-hidden="true">${Array.from({length:max}, (_,i) => `<i${i < rank ? ' class="filled"' : ''}></i>`).join('')}</span>
        </div>
        ${button('rank', '+', `data-id="1" data-skill="${id ?? ''}"`, `${label('수련점 1 투자')} ${!talent || train || state.slot ? 'disabled' : ''}`)}
      </div>
      ${button('skill-info', 'ⓘ', '', `${label('효과와 사용법')} class="ui3b-icon-button" data-anchor="skill-info" ${s && !state.slot ? '' : 'disabled'}`)}
    </header>
    <div class="ui3b-skill-board">
      <div class="ui3b-preview-frame" data-anchor="skill-preview">
        ${s && !state.slot ? `<section class="ui3b-preview-live maintenance-preview" data-skill-preview id="maintenance-preview-${id}" data-camp-retain>
          <canvas id="maintenance-preview-canvas" width="640" height="320" ${label(s.name + ' 3D 시연')}></canvas>
          <div class="maintenance-preview-controls">
            <p class="preview-observation"></p>
            ${button('preview', '↻', '', 'class="ui3b-icon-button" aria-label="시연 다시 재생"')}
          </div>
        </section>` : '<div class="ui3b-preview-blank"></div>'}
      </div>
      <div class="ui3b-skill-copy">
        <p class="ui3b-skill-summary" data-anchor="skill-summary">${esc(description)}</p>
        <div class="ui3b-skill-values" data-anchor="skill-values">${s ? skillEffects(id, rank) : ''}</div>
      </div>
    </div>
    <div class="ui3b-skill-status" data-anchor="skill-status" aria-live="polite">
      <span title="${esc(status)}">${esc(status)}</span><span>${esc(progress)}</span>
    </div>
    ${state.slot > 0 ? slotPicker(app,state.slot) : ''}
  </article>`;
}

function pilotSkills(app) {
  const C = core(), cls = app.cls, state = heroState(app), id = selectedSkill(app), branch = state.branch;
  const nodes = C.TALENTS.filter(t => t.cls === cls && t.branch === branch).sort((a, b) => a.row - b.row);
  const ultimate = C.ultimateSkill(cls);
  return `<section class="ui3b-skills">
    ${pilotLoadout(app,state,id)}
    <nav class="ui3b-lines ui3b-branches" aria-label="기예 계열" data-anchor="skill-branches">
      ${C.BRANCHES[cls].map((entry, i) => {
        const first=C.TALENTS.find(node=>node.cls===cls&&node.branch===i&&node.row===0);
        const mark=first?`<span aria-hidden="true" class="ui3b-branch-mark">${icon(first.id,24)}</span>`:'';
        return button('branch',`${mark}<span>${esc(entry.name)}</span>`,`data-id="${i}" style="--branch-ink:${entry.color}"`,pressed(branch === i));
      }).join('')}
      ${button('special', '비기', `data-skill="${ultimate ?? ''}"`,
        `class="ui3b-special" data-anchor="skill-special" ${ultimate ? `title="${esc(C.SKILLS[ultimate].name)}"` : 'disabled'}`)}
    </nav>
    <div class="ui3b-medallions" data-anchor="skill-medallions">
      ${nodes.map(({id:key, prereq}, i) => {
        const [status, text] = rankStatus(app,key);
        return skillTile(key,text,id === key,`data-action="maintenance-skill" data-skill="${key}" ${label(C.SKILLS[key].name + ' · ' + text)}
          ${prereq === nodes[i-1]?.id && prereq ? 'data-prerequisite' : ''}`,status,72);
      }).join('')}
    </div>
    ${pilotDetail(app,state,id)}
  </section>`;
}

function openSkillInfo(app, id) {
  const C = core(), s = C.SKILLS[id];
  if (!s) return;
  const field = G.HonroTopview.maintenanceSkillPresentation?.[id], hero = app.profile.heroes[app.cls];
  const notes = C.fieldSkillNotes(app.profile, id);
  app.open(`<h2>${esc(s.name)}</h2><p>${esc(field?.desc ?? s.desc)}</p>
    ${skillEffects(id,hero.ranks[id] || 0)}${notes ? `<p>${esc(notes)}</p>` : ''}
    ${C.damageVarianceView(s)}${s.passive ? '' : C.existenceAttackView(s)}`, 'ui3b-info-dialog');
}

function pilotTraining(app, h) {
  const C = core(), cls = app.cls, stats = C.heroStats(h,cls), level = C.levelOf(h);
  const trained = C.statTrainingRank(h), sp = C.pointsLeft(h,cls), confirm = app.maintenance.confirm;
  const traits = [
    ['✚','체력',stats.hp], ['❖','기력',stats.mp], ['↗','공격',stats.attack.toFixed(2)+'×'],
    ['⬡','방어',Math.round(stats.armor*100)+'%'], ['✦','치명 확률',(stats.critChance*100).toFixed(1)+'%'],
    ['⌁','치명 배율',stats.critMultiplier.toFixed(2)+'×'], ['⌖','이동',stats.move], ['◈','기력 회복',stats.regen.toFixed(2)]
  ];
  return `<section class="ui3b-training" aria-label="수련">
    <div class="ui3b-training-scroll" id="ui3b-training-scroll" tabindex="0">
      <header class="ui3b-xp" data-anchor="training-xp">
        <div><h2>경지 ${level}</h2><span>${C.xpToNext(level) ? `${(h.xp - C.xpAtLevel(level)).toLocaleString()} / ${C.xpToNext(level).toLocaleString()} XP` : '최대 경지'}</span>
          <progress value="${C.xpFraction(h)}" max="1" aria-label="경험치"></progress></div>
        ${button('defense', 'ⓘ', '', 'class="ui3b-icon-button" aria-label="형 · 기 · 혼 피해 반응"')}
      </header>
      <dl class="ui3b-traits" data-anchor="training-traits">${traits.map(([glyph,title,value]) =>
        `<div><span aria-hidden="true">${glyph}</span><div><dt>${title}</dt><dd>${value}</dd></div></div>`).join('')}</dl>
      <div class="ui3b-training-gains" data-anchor="training-gains"><h2>기초 단련</h2>
        <dl>${C.STAT_KEYS.map(key =>
          `<div><dt>${C.STAT_LABELS[key]}</dt><dd>${C.statGainLabel(cls,key)}</dd></div>`).join('')}</dl></div>
      ${app.debugMode ? app.debugLevelMarkup(cls) : ''}
    </div>
    <div class="ui3b-training-work" data-anchor="training-work">
      <span>기초 단련 <strong>${trained}회</strong></span>
      <button data-action="refund-stat" aria-label="기초 단련 1회 회수" ${trained ? '' : 'disabled'}>−</button>
      <button data-action="invest-stat" aria-label="기초 단련 1회 투자" ${sp > 0 && trained < 60 ? '' : 'disabled'}>+</button>
    </div>
    <div class="ui3b-training-actions" data-anchor="training-actions">
      ${confirm?`<span>${confirm==='autotrain'?'남은 점수를 분배할까요?':'기예와 단련을 회수할까요?'}</span>`
        :tuningLabel[cls]?`<button class="ui3b-tuning" data-action="tuning">${tuningLabel[cls]}</button>`:'<span></span>'}
      ${confirm ? button('bulk','확인',`data-id="${confirm}"`,'class="ui3b-command"') : button('confirm','고르게 익히기','data-id="autotrain"')}
      ${confirm ? button('confirm','취소') : button('confirm','돌려받기','data-id="reset-talents"')}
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
    <header><h2>${esc(name(cls))}의 수련</h2>${tuningLabel[cls]?`<button type="button" data-action="tuning">${tuningLabel[cls]}</button>`:''}</header>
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
  if (pilot()) {
    const state = heroState(app), view = state.view || 'list';
    const hasDetail = tab === 'skills' ? !!(state.slot || selectedSkill(app)) : !!app.equipmentSelected;
    const special = tab === 'skills' && core().ultimateSkill(app.cls);
    return `<header class="maintenance-header" data-anchor="camp-header">${heading(app,hero)}</header>
      <div id="armory" class="maintenance-body ui3b-page" data-tab="${tab}" data-view="${view}" role="tabpanel" aria-labelledby="maintenance-tab-${tab}" tabindex="0">
        ${tab === 'skills' ? pilotSkills(app) : tab === 'equipment' ? pilotEquipment(app) : pilotTraining(app,hero)}
        ${tab !== 'training' ? `<footer class="ui3b-modebar" data-anchor="view-toggle">
          ${tab === 'skills' ? button('special', '비기', `data-skill="${special || ''}"`, special ? '' : 'disabled') : ''}
          ${button('pilot-view', view === 'list' ? '상세 보기' : '목록으로', `data-id="${view === 'list' ? 'detail' : 'list'}"`, !hasDetail && view === 'list' ? 'disabled' : '')}
        </footer>` : ''}
        ${app.maintenance.saveFailed ? `<aside class="ui3b-save" role="alert"><span>변경을 저장하지 못했습니다.</span>${button('save','다시 저장')}</aside>` : ''}
        ${app.profile.honroBattle ? button('suspended', '진행 중인 전투', '', 'class="ui3b-suspended"') : ''}
      </div>`;
  }
  return `<header class="maintenance-header">${heading(app, hero)}${tab === 'skills' ? slots(app) : ''}</header>
    <div id="armory" class="maintenance-body" role="tabpanel" aria-labelledby="maintenance-tab-${tab}" tabindex="0">
      ${app.maintenance.saveFailed ? `<div class="maintenance-row maintenance-save" role="alert">
        <span>변경을 기록에 저장하지 못했습니다.</span>${button('save', '다시 저장')}</div>` : ''}
      ${tab === 'skills' ? skills(app) : tab === 'equipment' ?
        G.HonroEquipmentUI.maintenancePanel(app) : training(app, hero)}
      ${app.profile.honroBattle ? '<details class="maintenance-more"><summary>진행 중인 전투</summary><p>수련·기예·장비 변경은 새 전투부터 적용됩니다. 재개는 저장된 전투 상태와 장비를 사용합니다.</p></details>' : ''}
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
    app.root.innerHTML = `<main class="screen camp-screen maintenance-screen${pilot() ? ' ui3b-camp' : ''}"><section class="maintenance-workspace" aria-label="모닥불 정비"></section></main>`;
  }
  app.prepareDebugCamp();
  if (!app.profile.recruited.includes(cls)) cls = app.profile.recruited[0];
  const work = app.maintenance, host = app.root.querySelector('.maintenance-workspace');
  const first = !host.firstElementChild;
  const prior = heroState(app), oldBody = host.querySelector('#armory');
  const expanded = [...host.querySelectorAll('details[open][id]')].map(node => node.id);
  if (oldBody) {
    prior.positions[work.tab] = [oldBody.scrollTop, host.scrollTop];
    if (pilot()) {
      const scroll = oldBody.querySelector('#ui3b-bag-scroll,#ui3b-training-scroll');
      if (scroll?.clientHeight) prior.positions[scroll.id] = scroll.scrollTop;
    }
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
  if (pilot()) {
    const scroll = host.querySelector('#ui3b-bag-scroll,#ui3b-training-scroll');
    if (scroll?.clientHeight) scroll.scrollTop = state.positions[scroll.id] || 0;
  }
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
  else if (pilot() && state.view === 'detail' && app.root.querySelector('.ui3b-modebar')?.offsetHeight)
    handleMaintenance(app, {dataset:{action:'maintenance-pilot-view', id:'list'}});
  else closeMaintenance(app);
  return true;
}

function closeMaintenance(app) {
  const cls = app.cls;
  releasePreview(app);
  app.showRest();
  requestAnimationFrame(() => app.root.querySelector(`.rest-person[data-class="${cls}"]`)?.focus({preventScroll: true}));
}

function choosePilotSlot(app, cls, kind) {
  if (!app.profile.recruited.includes(cls) || !['personal','common'].includes(kind)) return;
  const id = app.profile.equipment.equippedByClass[cls][kind], state = heroState(app,cls);
  state.filter = app.cls === cls && app.equipmentFilter === kind ? null : kind;
  state.equipment = id;
  state.view = id ? 'detail' : 'list';
  if (app.cls === cls) {
    app.equipmentFilter = state.filter;
    app.equipmentSelected = id;
  }
  app.equipmentTransferId = null;
  app.showCamp(cls);
}

function focusPilotNavigation(app, from) {
  if (from.isConnected && from.getClientRects().length) return;
  app.root.querySelector('.ui3b-modebar [data-action=maintenance-pilot-view]:enabled')?.focus({preventScroll:true});
}

export function handleMaintenance(app, el) {
  const action = el.dataset.action;
  if (pilot() && active(app) && ['equipment-equip','equipment-transfer','equipment-remove'].includes(action)) {
    const item = core().EQUIPMENT_MAP[app.equipmentSelected], cls = app.cls;
    const slot = item?.slot, before = app.profile.equipment.equippedByClass[cls][slot];
    const handled = G.HonroEquipmentUI.handle(app,el);
    if (!app.equipmentSaveFailed && before !== app.profile.equipment.equippedByClass[cls][slot]) {
      app.root.querySelector('.ui3b-item-actions')?.classList.add('ui3b-committed');
      app.audio?.play('dialogue');
    }
    return handled;
  }
  if (!action.startsWith('maintenance-')) return false;
  if (!active(app)) return true;
  if (app.modal.classList.contains('open')) {
    if (action === 'maintenance-order-move' && app.modalKind === 'maintenance-order-dialog' && app.modal.contains(el))
      moveOrder(app, el);
    if (pilot() && action === 'maintenance-equipment-slot' && app.modalKind.includes('ui3b-party-dialog') && app.modal.contains(el)) {
      app.close();
      choosePilotSlot(app, el.dataset.class, el.dataset.id);
    }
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
      if (pilot()) state.view = 'list';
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
      if (pilot()) state.view = 'detail';
      break;
    case 'maintenance-rank':
      if (skill === selected && C.TALENT_MAP[skill]?.cls === cls && (id === '1' || id === '-1')) {
        const prior = app.profile.heroes[cls].ranks[skill];
        app.changeRank(skill, Number(id), false);
        if (pilot() && !app.maintenance.saveFailed && prior !== app.profile.heroes[cls].ranks[skill]) {
          app.root.querySelector('.ui3b-rank')?.classList.add('ui3b-committed');
          app.audio?.play('dialogue');
        }
      }
      return true;
    case 'maintenance-equip':
      if (app.canEquip(selected)) {
        state.pickSlot = true;
        state.slot = undefined;
        if (pilot()) state.view = 'list';
        app.showCamp();
        app.root.querySelector('.maintenance-loadout button:not(:disabled),.ui3b-wells button:not(:disabled)')?.focus({preventScroll: true});
      }
      return true;
    case 'maintenance-slot':
      if (slot === 0 && !state.pickSlot) {
        state.selected.set(state.branch, C.baseSkill(cls));
        state.slot = undefined;
        if (pilot()) state.view = 'detail';
      } else if (slot >= 1 && slot <= 3 && state.pickSlot && app.canEquip(selected)) {
        if (loadout[slot] === selected) return true;
        state.pickSlot = false;
        app.equipIncoming = selected;
        app.equipConfirm(slot);
        return true;
      } else if (slot >= 1 && slot <= 3) {
        state.slot = slot;
        if (pilot()) state.view = 'detail';
        app.showCamp();
        const picker = app.root.querySelector('.maintenance-slot-picker');
        if (!pilot()) picker.scrollIntoView({block: 'nearest'});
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
      if (pilot() && state.slot) state.view = 'list';
      state.pickSlot = false;
      state.slot = undefined;
      break;
    case 'maintenance-preview':
      replay(app);
      return true;
    case 'maintenance-pilot-view':
      if (pilot() && ['list','detail'].includes(id)) {
        state.view = id;
        app.showCamp();
        app.root.querySelector('.ui3b-modebar [data-action=maintenance-pilot-view]:enabled')?.focus({preventScroll:true});
      }
      return true;
    case 'maintenance-skill-info':
      if (pilot()) openSkillInfo(app, selected);
      return true;
    case 'maintenance-defense':
      if (pilot()) app.open(`<h2>형 · 기 · 혼</h2>${C.existenceDefenseView({side:0})}`, 'ui3b-info-dialog');
      return true;
    case 'maintenance-equipment-focus':
      if (!pilot() || !app.profile.equipment.ownedItemIds.includes(id)) return true;
      app.equipmentSelected = id;
      app.equipmentTransferId = null;
      state.view = 'detail';
      break;
    case 'maintenance-equipment-filter':
      if (!pilot() || !['all','fit','free'].includes(id)) return true;
      app.equipmentFilter = id === 'all' ? null : id;
      break;
    case 'maintenance-equipment-slot':
      if (pilot()) choosePilotSlot(app, el.dataset.class, id);
      return true;
    case 'maintenance-equipment-info':
      if (pilot()) equipmentInfo(app);
      return true;
    case 'maintenance-equipment-party':
      if (pilot()) openParty(app);
      return true;
    case 'maintenance-suspended':
      if (pilot()) app.open('<h2>진행 중인 전투</h2><p>수련·기예·장비 변경은 새 전투부터 적용됩니다. 재개는 저장된 전투 상태와 장비를 사용합니다.</p>', 'ui3b-info-dialog');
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
  if (pilot()) focusPilotNavigation(app, el);
  return true;
}
