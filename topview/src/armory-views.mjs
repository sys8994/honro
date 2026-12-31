// Markup of the camp window. Reads the profile and the core; changes neither.
import {skillCopy, heroCopy, effectCopy} from './armory-copy.mjs';
import {growthTable, statTable, optionText} from './armory-format.mjs';

const G = globalThis;
export const tabs = [['status', '상태'], ['skills', '기예'], ['equipment', '장비']];
export const kinds = {personal: '전용', common: '공용'};
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
  ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
export const core = () => G.HONRO_CORE;
export const heroName = cls => G.HONRO_CONTENT.hero[cls].name;
export const skillName = id => G.HonroTopview?.maintenanceSkillPresentation?.[id]?.name ?? core().SKILLS[id]?.name ?? '';
export const tuningLabel = {archer: '화살 속도', mage: '술법 범위·위력', knight: '방패·돌격'};
const pressed = value => `aria-pressed="${!!value}"`;
const label = value => `aria-label="${esc(value)}"`;
const skillIcon = (id, size) => core().icon('skill:' + id, '', size);
const itemIcon = id => G.HonroEquipmentUI.icon(id);
export const reasonText = value => value.replace(/용병 Lv\.(\d+)/g, '경지 $1').replace(/Lv\.(\d+)/g, '$1단계')
  .replace(/선행 기술/g, '선행 기예').replace(/스킬 포인트/g, '수련점');

export function button(action, text, data = '', attrs = '') {
  return `<button type="button" data-action="maintenance-${action}" ${data} ${attrs}>${text}</button>`;
}

/** Shared by the practice picker. */
export function skillTile(id, status, selected, attrs, state = '', size = 42) {
  return `<button type="button" class="maintenance-tile" data-state="${state}" ${attrs} ${pressed(selected)}>
    <span class="maintenance-tile-icon">${skillIcon(id, size)}</span>
    <strong>${esc(core().SKILLS[id].name)}</strong><small>${esc(status)}</small></button>`;
}

export function roster(app) {
  const journey = G.HonroRestJourney;
  const people = journey?.restPeople(app).filter(row => !row.guest).map(row => row.cls) ?? [];
  const joined = G.HonroPlayerTurnOrder.known(app.profile).filter(cls => people.includes(cls));
  return joined.length ? joined : app.profile.recruited;
}
export function branchSkills(cls, branch) {
  return core().TALENTS.filter(t => t.cls === cls && t.branch === branch).sort((a, b) => a.row - b.row);
}
export function stock(app, cls, kind) {
  return app.profile.equipment.ownedItemIds.map(id => core().EQUIPMENT_MAP[id])
    .filter(item => item && item.slot === kind && (!item.characterClass || item.characterClass === cls));
}

function head(app) {
  const cls = app.cls;
  return `<header class="armory-head">
    <nav class="armory-pages" role="tablist" aria-label="정비">${tabs.map(([id, title]) =>
      button('tab', title, `id="maintenance-tab-${id}" data-id="${id}"`, `role="tab" aria-controls="armory"
        aria-selected="${app.campTab === id}" tabindex="${app.campTab === id ? 0 : -1}"`)).join('')}</nav>
    <nav class="armory-party" aria-label="동행">${roster(app).map((person, i) =>
      `<button type="button" data-action="hero" data-class="${person}" ${pressed(person === cls)}
        aria-label="${esc(heroName(person))} · 행동 순서 ${i + 1}" aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight">
        <span class="armory-face" aria-hidden="true">${G.HonroPortraits.markup(person, 'icon', 'armory-' + person)}</span>
        <b>${esc(heroName(person))}</b><i class="armory-turn" aria-hidden="true">${i + 1}</i></button>`).join('')}</nav>
    <div class="armory-tools">
      ${button('close', '×', '', 'class="maintenance-close" aria-label="정비 닫기"')}
    </div></header>`;
}

function figure(app) {
  const cls = app.cls, title = heroName(cls);
  const src = G.HONRO_STORY_PORTRAITS?.[title]?.approvedPortrait?.expressions?.base?.src;
  return `<div class="armory-figure">
    ${src ? `<img id="armory-figure-${cls}" src="${esc(src)}" alt="" draggable="false">` : ''}
    <h1>${esc(title)}<small>경지 ${core().levelOf(app.profile.heroes[cls])}</small></h1>
    ${app.profile.honroBattle ? button('suspended', '전투 중', '', label('진행 중인 전투')) : ''}</div>`;
}

const table = (heads, rows, id) => `<table class="armory-table" id="${id}"><thead><tr>${heads.map(text =>
  `<th scope="col">${esc(text)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
const row = ({label: title, now, next, change, arrow}) => `<tr><th scope="row">${esc(title)}</th><td>${esc(now)}</td>
  <td class="${change}">${arrow ? `<i aria-hidden="true">${arrow}</i> ` : ''}${esc(next ?? '')}</td></tr>`;
const fixedRow = ({label: title, value}) => `<tr><th scope="row">${esc(title)}</th><td colspan="2">${esc(value)}</td></tr>`;
const well = (key, html) => `<div class="armory-well" id="armory-well" data-key="${esc(key)}" tabindex="0">${html}</div>`;
const budget = (hero, cls) => `<span class="armory-budget">수련점 <b>${core().pointsLeft(hero, cls)}</b></span>`;

function statsWithCost(hero, cls) {
  return {...core().heroStats(hero, cls), cost: core().equipmentOptions(hero.equipmentIds || [], cls).cost || 0};
}
const equipped = (app, cls) => G.HonroEquipment.ids(app.profile, cls);

function status(app, hero) {
  const C = core(), cls = app.cls, level = C.levelOf(hero), trained = C.statTrainingRank(hero);
  const geared = {...hero, equipmentIds: equipped(app, cls)}, more = trained < 60;
  const now = statsWithCost(geared, cls), then = more ? statsWithCost({...geared, statTraining: trained + 1}, cls) : null;
  const need = C.xpToNext(level), confirm = app.maintenance.confirm, [role, bio] = heroCopy[cls];
  return `<aside class="armory-person">${figure(app)}
    <section class="armory-bio"><h2>${role}${app.debugMode ? '<small>디버그</small>' : ''}</h2><p>${bio}</p></section></aside>
  <section class="armory-panel armory-status">
    <header><h2>능력치</h2><div class="armory-xp"><span>${need ?
      `경험치 ${(hero.xp - C.xpAtLevel(level)).toLocaleString()} / ${need.toLocaleString()}` : '최대 경지'}</span>
      <progress value="${C.xpFraction(hero)}" max="1" aria-label="경험치"></progress></div></header>
    ${well(`status:${cls}`, `${table(['능력', '현재', more ? '단련 후' : ''], statTable(now, then, {all: true}).map(row), 'armory-stats')}
      <div class="armory-nature">${C.existenceDefenseView({side: 0, cls})}</div>
      ${app.debugMode ? app.debugLevelMarkup(cls) : ''}`)}
    <div class="armory-training">${confirm ?
      `<span role="status">${confirm === 'autotrain' ? '남은 수련점을 기예에 나눌까요?' : '기예와 기초 단련의 수련점을 모두 돌려받을까요?'}</span>
       ${button('confirm', '취소')}${button('bulk', '확인', `data-id="${confirm}"`)}` :
      `<b>기초 단련 ${trained}회</b>
       ${tuningLabel[cls] ? `<button type="button" data-action="tuning">${tuningLabel[cls]}</button>` : ''}
       ${button('confirm', '고르게 익히기', 'data-id="autotrain"')}
       ${button('confirm', '모두 돌려받기', 'data-id="reset-talents"')}`}</div>
    <footer>${budget(hero, cls)}
      <button type="button" class="armory-action" data-action="refund-stat" aria-label="기초 단련 1회 회수" ${trained ? '' : 'disabled'}>− 회수</button>
      <button type="button" class="armory-action bright" data-action="invest-stat" aria-label="기초 단련 1회" ${more && C.pointsLeft(hero, cls) > 0 ? '' : 'disabled'}>＋ 수련</button>
    </footer></section>`;
}

/** How one skill stands for this hero. */
export function skillState(app, id) {
  const C = core(), hero = app.profile.heroes[app.cls], skill = C.SKILLS[id], rank = hero.ranks[id] || 0;
  const talent = C.TALENT_MAP[id], slot = app.profile.loadouts[app.cls].indexOf(id);
  const block = talent && !skill.basic ? C.trainReason(hero, id) : '', short = block === '스킬 포인트 부족';
  const locked = !skill.basic && !rank && !!block && !short;
  return {
    rank, slot, locked, max: talent?.maxRank ?? 1, basic: !!skill.basic, passive: !!skill.passive,
    block: rank >= (talent?.maxRank ?? 1) ? '' : block, short,
    refund: rank && !skill.basic ? C.untrainReason(hero, id) : '',
    note: skill.basic ? '고정 기본기' : locked ? reasonText(block) :
      skill.passive ? rank ? '상시 적용 중' : '배우면 상시 적용' :
        slot > 0 ? `${slot + 1}번 장착 중` : rank ? '장착하지 않음' : '미습득'
  };
}

function kit(app, choosing, shown) {
  const loadout = app.profile.loadouts[app.cls];
  return `<section class="armory-kit${choosing ? ' choosing' : ''}" aria-label="장착 기예">
    <h2>${choosing ? '교체할 칸 선택' : '장착 기예'}</h2>
    <div class="armory-slots">${[0, 1, 2, 3].map(slot => {
      const id = loadout[slot], title = id ? skillName(id) : '빈칸', place = slot ? `${slot + 1}번` : '기본기';
      return button('slot', `<span class="armory-socket">${id ? skillIcon(id, 64) : '<strong aria-hidden="true">＋</strong>'}
        <em aria-hidden="true">${slot ? slot + 1 : '기본'}</em></span><small>${esc(title)}</small>`,
        `data-slot="${slot}"`, `${pressed(id && id === shown && !choosing)} ${label(`${place} · ${title}`)}
         ${choosing && (!slot || id === shown) ? 'disabled' : ''}`);
    }).join('')}</div>
    ${button('kit', '기예 교체', '', `class="armory-action" ${choosing ? 'disabled' : ''}`)}</section>`;
}

export function openingLine(id) {
  const C = core(), [line, detail] = skillCopy[id] ?? ['', C.SKILLS[id].desc], factor = C.precisionFactor(C.SKILLS[id]);
  return [line, factor > 1 ? `${detail} 목표 원에 직접 맞히면 피해가 ${factor}배가 된다.` : detail];
}

function skillDetail(app, id, choosing) {
  const C = core(), skill = C.SKILLS[id], state = skillState(app, id), [line, text] = openingLine(id);
  const field = G.HonroTopview?.maintenanceSkillPresentation?.[id];
  const {growth, fixed} = growthTable(rank => C.skillEffectRows(id, rank, field), state.rank, {basic: state.basic, max: state.max});
  const full = state.basic || state.rank >= state.max;
  // A blocked step stays pressable: it answers with the reason instead of doing nothing.
  const step = (delta, sign, title, why, off) => button('rank', sign, `data-id="${delta}" data-skill="${id}"`,
    `${label(title)} ${off ? 'disabled' : why ? `aria-disabled="true" title="${esc(reasonText(why))}"` : ''}`);
  const equip = state.basic ? ['고정 기본기', true] : state.passive ? [state.rank ? '상시 적용 중' : '상시 적용', true] :
    choosing ? ['선택 취소', false] : state.slot > 0 ? ['장착 해제', false] : ['장착', !app.canEquip(id)];
  return `<article class="armory-detail" aria-labelledby="armory-title">
    <header><span class="armory-coin large" aria-hidden="true">${skillIcon(id, 104)}</span>
      <div class="armory-name"><h2 id="armory-title">${esc(skillName(id))}</h2><small${state.locked ? ' class="locked"' : ''}>${esc(state.note)}</small></div>
      <div class="armory-rank">${step(-1, '−', '수련점 1 회수', state.refund, !state.rank || state.basic)}
        <div role="meter" aria-label="투자한 수련점" aria-valuemin="0" aria-valuemax="${state.max}" aria-valuenow="${state.basic ? 1 : state.rank}">
          <strong>${state.basic ? '기본기' : `SP ${state.rank} / ${state.max}`}</strong>
          <span aria-hidden="true">${state.basic ? '' : Array.from({length: state.max}, (_, i) => `<i${i < state.rank ? ' class="on"' : ''}></i>`).join('')}</span></div>
        ${step(1, '+', state.rank ? '수련점 1 투자' : '기예 습득', state.block, full)}</div>
      <p>${esc(line)}</p></header>
    ${well(`skill:${id}`, `<p class="armory-text">${esc(text)}</p>
      ${growth.length + fixed.length ? table(['효과', state.basic ? '현재' : state.rank ? `${state.rank}단계` : '미습득', full ? '' : `${state.rank + 1}단계`],
        [...growth.map(row), ...fixed.map(fixedRow)], 'armory-growth') : ''}
      ${skill.passive ? '' : `<div class="armory-nature">${C.existenceAttackView(skill)}${C.damageVarianceView(skill)}</div>`}`)}
  </article>
  <footer>${budget(app.profile.heroes[app.cls], app.cls)}
    ${G.HonroRestJourney?.canPractice(app) ? button('practice', '체험', `data-skill="${id}"`, `class="armory-plain" ${label('기예 체험')}`) : ''}
    ${state.basic ? '' : '<button type="button" class="armory-mastery" disabled>통달</button>'}
    ${button('equip', equip[0], `data-skill="${id}"`, `class="armory-action${equip[0] === '장착' ? ' bright' : ''}" ${equip[1] ? 'disabled' : ''}`)}
  </footer>`;
}

function skills(app, state) {
  const C = core(), cls = app.cls, id = state.skill, branch = state.branch, nodes = branchSkills(cls, branch);
  return `<aside class="armory-person">${figure(app)}${kit(app, state.choosing, id)}</aside>
  <section class="armory-book"><nav class="armory-branches" aria-label="기예 계열">${C.BRANCHES[cls].map((entry, i) =>
    button('branch', `<span class="armory-mark" aria-hidden="true">${skillIcon(branchSkills(cls, i)[0].id, 28)}</span><span>${esc(entry.name)}</span>`,
      `data-id="${i}"`, pressed(branch === i))).join('')}</nav>
    <div class="armory-panel armory-leaf"><nav class="armory-tree" aria-label="기예">${nodes.map(({id: key}, i) => {
      const one = skillState(app, key), linked = nodes[i + 1]?.prereq === key;
      const text = one.locked ? '잠김' : one.passive && one.rank ? `상시 ${one.rank} / ${one.max}` :
        one.rank ? `${one.rank} / ${one.max}` : one.short ? '미습득' : '습득 가능';
      return button('skill', `<span class="armory-coin" aria-hidden="true">${skillIcon(key, 54)}${one.slot > 0 ? `<em>${one.slot + 1}</em>` : ''}</span>
        <span><strong>${esc(skillName(key))}</strong><small>${text}</small></span>`, `data-skill="${key}"`,
        `${pressed(key === id)} data-state="${one.locked ? 'locked' : one.rank ? 'learned' : one.short ? '' : 'available'}" ${linked ? 'data-linked' : ''}
         ${one.slot > 0 ? label(`${skillName(key)} · ${text} · ${one.slot + 1}번 장착`) : ''}`);
    }).join('')}</nav>${skillDetail(app, id, state.choosing)}</div></section>`;
}

/** Swapping happens over the window, so nothing behind it moves. */
export function slotPicker(app, slot) {
  const C = core(), loadout = app.profile.loadouts[app.cls], worn = loadout[slot];
  const known = C.knownSkills(app.profile.heroes[app.cls], app.cls).filter(id => app.canEquip(id) && id !== worn);
  return `<h2 id="armory-picker-title">${slot + 1}번 칸</h2>
    <div class="armory-choices">${known.map(id => {
      const from = loadout.indexOf(id);
      return button('apply', `<span class="armory-coin" aria-hidden="true">${skillIcon(id, 44)}</span><strong>${esc(skillName(id))}</strong>
        <small>${from > 0 ? `${from + 1}번과 교환` : `${app.profile.heroes[app.cls].ranks[id]}단계`}</small>`, `data-slot="${slot}" data-skill="${id}"`);
    }).join('') || '<p>장착할 다른 기예가 없습니다.</p>'}</div>
    ${worn ? `<div class="armory-choice-end">${button('remove', '이 칸 비우기', `data-slot="${slot}"`, 'class="armory-action"')}</div>` : ''}`;
}

/** Swap from the button below the slots: the slot comes first. */
export function kitPicker(app) {
  return `<h2 id="armory-picker-title">교체할 칸</h2><div class="armory-choices">${[1, 2, 3].map(slot => {
    const id = app.profile.loadouts[app.cls][slot];
    return button('choose', `<span class="armory-coin" aria-hidden="true">${id ? skillIcon(id, 44) : '<b>＋</b>'}</span>
      <strong>${id ? esc(skillName(id)) : '빈칸'}</strong><small>${slot + 1}번</small>`, `data-slot="${slot}"`);
  }).join('')}</div>`;
}

export function itemText(text) {
  return effectCopy[text] ?? text.replace(/([가-힣])(\d)/g, '$1 $2');
}
function itemOptions(item) {
  const extra = core().EQUIPMENT_SKILL_OPTIONS[item.itemId], names = extra?.skills.map(skillName).join('·');
  return [...item.basicOptions.map(optionText),
    extra && `${names} ${extra.damage ? `피해 +${Math.round(extra.damage * 100)}%` : `기력 소모 −${Math.round(extra.cost * 100)}%`}`]
    .filter(Boolean).map(text => `<li>${esc(text)}</li>`).join('');
}

function itemDetail(app, id, kind) {
  const C = core(), E = G.HonroEquipment, cls = app.cls, item = C.EQUIPMENT_MAP[id], hero = app.profile.heroes[cls];
  const worn = app.profile.equipment.equippedByClass[cls][kind], same = worn === id;
  const owner = E.wearer(app.profile, id), borrowed = owner && owner !== cls, lock = E.equipLockReason(app);
  const ids = equipped(app, cls), rest = ids.filter(key => C.EQUIPMENT_MAP[key].slot !== kind);
  const changes = statTable(statsWithCost({...hero, equipmentIds: ids}, cls),
    statsWithCost({...hero, equipmentIds: same ? rest : [...rest, id]}, cls));
  const effect = C.EQUIPMENT_EFFECT_MAP[item.effectId], confirm = borrowed && app.equipmentTransferId === id;
  const action = same ? '해제' : borrowed ? '옮겨 장착' : worn ? '교체' : '장착';
  return `<article class="armory-detail armory-item" aria-labelledby="armory-title">
    <header><span class="armory-object large" aria-hidden="true">${itemIcon(id)}</span>
      <div class="armory-name"><h2 id="armory-title">${esc(item.name)}</h2>
        <small>${item.tier}등급${same ? ' · 장착 중' : borrowed ? ` · ${esc(heroName(owner))} 장착 중` : ''}</small></div></header>
    ${well(`item:${id}`, `<ul class="armory-options">${itemOptions(item)}</ul>
      ${effect ? `<p class="armory-effect"><strong>${esc(itemText(effect.benefit))}</strong><span>${esc(itemText(effect.limit))}</span></p>` : ''}
      ${changes.length ? table(['능력', '현재', same ? '해제 후' : '장착 후'], changes.map(row), 'armory-changes') : ''}
      ${item.lore ? `<p class="armory-text armory-lore">${esc(item.lore)}</p>` : ''}`)}
  </article>
  <footer class="equipment-detail-actions">${confirm ?
    `<span role="status">${esc(heroName(owner))}에게서 옮길까요?</span>
     <button type="button" class="armory-action" data-action="equipment-transfer-cancel">취소</button>
     <button type="button" class="armory-action bright" data-action="equipment-transfer" data-id="${id}" ${lock ? 'disabled' : ''}>옮겨 장착</button>` :
    `<span${lock ? ' role="status"' : ''}>${lock ? esc(lock) : worn && !same ? `현재 · ${esc(C.EQUIPMENT_MAP[worn].name)}` : ''}</span>
     <button type="button" class="armory-action${same ? '' : ' bright'}" data-action="equipment-${same ? 'remove' : 'equip'}"
       data-id="${same ? kind : id}" ${lock ? 'disabled' : ''}>${action}</button>`}</footer>`;
}

function gear(app, state) {
  const C = core(), E = G.HonroEquipment, cls = app.cls, kind = state.kind, id = app.equipmentSelected;
  const worn = app.profile.equipment.equippedByClass[cls], items = stock(app, cls, kind);
  const waiting = Object.entries(app.profile.equipment.rewardLedger).some(([key, entry]) =>
    entry.state === 'pending' && E.publicEvent(C.EQUIPMENT_EVENTS.find(event => event.eventId === key)));
  return `<aside class="armory-person">${figure(app)}<section class="armory-worn" aria-label="장착 장비">${Object.keys(kinds).map(key => {
      const item = C.EQUIPMENT_MAP[worn[key]];
      return button('kind', `<span class="armory-object" aria-hidden="true">${item ? itemIcon(item.itemId) : '<strong>＋</strong>'}</span>
        <span><small>${kinds[key]}</small><b>${item ? esc(item.name) : '빈칸'}</b></span>`, `data-id="${key}" data-slot="worn"`, pressed(kind === key));
    }).join('')}</section></aside>
  <section class="armory-book"><nav class="armory-branches pair" aria-label="장비 종류">${Object.keys(kinds).map(key =>
      button('kind', `<span>${kinds[key]} 장비</span>`, `data-id="${key}"`, pressed(kind === key))).join('')}</nav>
    <div class="armory-panel armory-leaf armory-gear"><div class="armory-bag" id="armory-bag" data-key="${cls}:${kind}">
      ${waiting ? '<button type="button" class="armory-plain" data-action="equipment-pending">물건 살피기</button>' : ''}
      <div>${items.map(({itemId, name}) => {
        const owner = E.wearer(app.profile, itemId), mark = owner === cls ? '장착' : owner ? heroName(owner) : '';
        return button('item', `${itemIcon(itemId)}${mark ? `<em>${esc(mark)}</em>` : ''}`, `data-id="${itemId}" class="armory-object"`,
          `${pressed(id === itemId)} title="${esc(name)}" ${label(name + (mark ? ` · ${mark}${owner === cls ? '' : ' 장착'} 중` : ''))}`);
      }).join('')}</div></div>
      ${id ? itemDetail(app, id, kind) : `<p class="armory-empty">${kinds[kind]} 장비가 없습니다.</p><footer></footer>`}</div></section>`;
}

export function workspace(app, state) {
  const tab = app.campTab;
  return `${head(app)}<div id="armory" class="armory-page" data-tab="${tab}" role="tabpanel" aria-labelledby="maintenance-tab-${tab}">
    ${tab === 'skills' ? skills(app, state) : tab === 'equipment' ? gear(app, state) : status(app, app.profile.heroes[app.cls])}
    ${app.maintenance.saveFailed ? `<aside class="armory-save" role="alert"><span>변경을 저장하지 못했습니다.</span>${button('save', '다시 저장')}</aside>` : ''}</div>`;
}
