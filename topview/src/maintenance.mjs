// The camp window: which hero, page and skill are open, and what each press does.
// Growth, loadout, equipment and saving stay with the core and the shared runtime.
import {
  branchSkills, button, core, esc, heroName, kinds, kitPicker, reasonText, roster, skillState, skillTile, slotPicker,
  stock, tabs, workspace
} from './armory-views.mjs';
import {emptyBelts} from './first-skills.mjs';

export {skillTile};
const G = globalThis;

function heroState(app, cls = app.cls) {
  return app.maintenance.heroes[cls] ??= {branch: 0, skill: null, kind: 'personal', items: {}, choosing: false};
}

function show(app, id) {
  const state = heroState(app), talent = core().TALENT_MAP[id];
  state.skill = id;
  if (talent && !core().SKILLS[id].basic) state.branch = talent.branch;
}

// Fill in what has not been chosen yet, or is no longer there.
function settle(app) {
  const state = heroState(app), cls = app.cls, C = core();
  if (C.SKILLS[state.skill]?.cls !== cls)
    show(app, app.profile.loadouts[cls].slice(1).find(id => C.TALENT_MAP[id]) ?? branchSkills(cls, 0)[0].id);
  const owned = stock(app, cls, state.kind).map(item => item.itemId);
  const wanted = [state.items[state.kind], app.profile.equipment.equippedByClass[cls][state.kind], owned[0]];
  app.equipmentSelected = state.items[state.kind] = wanted.find(id => owned.includes(id)) ?? null;
  if (app.equipmentTransferId !== app.equipmentSelected) app.equipmentTransferId = null;
  return state;
}

function orderList(app) {
  const crew = G.HonroPlayerTurnOrder.known(app.profile);
  return crew.map((cls, index) => `<li><span>${index + 1}</span><strong>${esc(heroName(cls))}</strong>
    ${[-1, 1].map(delta => button('order-move', delta < 0 ? '↑' : '↓',
      `data-class="${cls}" data-id="${delta}"`,
      `aria-label="${esc(heroName(cls) + (delta < 0 ? ' 앞으로' : ' 뒤로'))}" ${!crew[index + delta] ? 'disabled' : ''}`)).join('')}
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

function openPicker(app, html) {
  app.open(html, 'armory-picker-dialog');
  app.modal.querySelector('.armory-picker-dialog').setAttribute('aria-labelledby', 'armory-picker-title');
}

export function active(app) {
  return app.screen === 'camp' && !!app.root.querySelector('.armory');
}

export function renderMaintenance(app, cls) {
  const entering = !active(app);
  if (entering) {
    const from = app.screen;
    app.stopBattle();
    app.close();
    app.screen = 'camp';
    app.maintenance = {heroes: {}, confirm: null};
    // Someone with an empty place to fill comes to the fire for that.
    const lacking = from === 'rest' ? emptyBelts(app) : [];
    if (lacking.length && !lacking.includes(cls)) cls = lacking[0];
    app.campTab = app.maintenanceEntryTab || (lacking.length ? 'skills' : 'status');
    app.maintenanceEntryTab = null;
    app.equipmentSelected = app.equipmentTransferId = null;
    app.root.innerHTML = '<main class="screen camp-screen armory-screen"><section class="armory" aria-label="동행 정비"></section></main>';
  }
  app.prepareDebugCamp();
  const crew = roster(app);
  if (!crew.includes(cls)) cls = crew[0];
  if (app.cls !== cls) {
    // Nothing half-asked follows to another hero.
    if (app.maintenance.heroes[app.cls]) app.maintenance.heroes[app.cls].choosing = false;
    app.maintenance.confirm = app.equipmentTransferId = null;
  }
  app.cls = cls;
  if (entering && kinds[app.equipmentFilter]) heroState(app).kind = app.equipmentFilter;
  app.equipmentFilter = null;
  const host = app.root.querySelector('.armory');
  const read = () => ['armory-well', 'armory-bag'].map(id => document.getElementById(id));
  const before = read().map(node => node && [node.dataset.key, node.scrollTop]);
  G.HonroCampRenderer.patch(host, workspace(app, settle(app)));
  read().forEach((node, i) => {
    if (node) node.scrollTop = before[i]?.[0] === node.dataset.key ? before[i][1] : 0;
  });
  app.drawPortraits();
  if (!entering) return;
  host.querySelector('.maintenance-close').focus({preventScroll: true});
  // Figures of the others arrive before they are picked.
  const later = G.requestIdleCallback ?? (run => setTimeout(run, 300));
  later(() => active(app) && crew.filter(person => person !== cls).forEach(person => {
    const src = G.HONRO_STORY_PORTRAITS?.[heroName(person)]?.approvedPortrait?.expressions?.base?.src;
    if (src) new Image().src = src;
  }));
}

function closeMaintenance(app) {
  app.showRest();
  requestAnimationFrame(() => app.root.querySelector('[data-action="camp"]')?.focus({preventScroll: true}));
}

function refocus(app, selector) {
  app.root.querySelector(selector)?.focus({preventScroll: true});
}

function cancelChoice(app) {
  heroState(app).choosing = false;
  app.showCamp();
  refocus(app, '.armory-leaf [data-action="maintenance-equip"]');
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
  event.preventDefault();
  if (heroState(app).choosing) cancelChoice(app);
  else if (app.equipmentTransferId || app.maintenance.confirm) {
    app.equipmentTransferId = app.maintenance.confirm = null;
    app.showCamp();
  } else closeMaintenance(app);
  return true;
}

function putOn(app, id, slot) {
  if (!app.canEquip(id) || app.profile.loadouts[app.cls][slot] === id) return;
  heroState(app).choosing = false;
  app.equipIncoming = id;
  app.equipConfirm(slot);
  if (app.profile.loadouts[app.cls][slot] === id && !app.maintenance.saveFailed) app.notify(`${slot + 1}번 칸 장착`);
}

function changeRank(app, id, delta) {
  const state = heroState(app), before = skillState(app, id), blocked = delta > 0 ? before.block : before.refund;
  if (blocked) return app.notify(reasonText(blocked));
  state.choosing = false;
  app.changeRank(id, delta, false);
  const now = skillState(app, id);
  if (now.rank === before.rank) return;
  app.audio?.play('dialogue');
  if (delta < 0 || before.rank || !app.canEquip(id)) return;
  // A new skill goes straight to a free slot. With none free, the hero keeps the set until one is picked.
  const loadout = app.profile.loadouts[app.cls], free = [1, 2, 3].find(slot => !loadout[slot]);
  if (now.slot > 0) app.notify(`${now.slot + 1}번 칸 장착`);
  else if (free) putOn(app, id, free);
  else {
    state.choosing = true;
    app.showCamp();
  }
}

function handleModal(app, el) {
  const action = el.dataset.action, slot = Number(el.dataset.slot);
  if (!app.modal.contains(el)) return;
  if (action === 'maintenance-order-move' && app.modalKind === 'maintenance-order-dialog') return moveOrder(app, el);
  if (app.modalKind !== 'armory-picker-dialog' || !(slot >= 1 && slot <= 3)) return;
  if (action === 'maintenance-choose') return openPicker(app, slotPicker(app, slot));
  app.close();
  if (action === 'maintenance-apply' && app.canEquip(el.dataset.skill)) {
    show(app, el.dataset.skill);
    putOn(app, el.dataset.skill, slot);
  } else if (action === 'maintenance-remove') app.unequip(slot);
  refocus(app, `.armory-slots [data-slot="${slot}"]`);
}

export function handleMaintenance(app, el) {
  const action = el.dataset.action;
  if (active(app) && ['equipment-equip', 'equipment-transfer', 'equipment-remove'].includes(action)) {
    const worn = () => app.profile.equipment.equippedByClass[app.cls][heroState(app).kind], before = worn();
    const handled = G.HonroEquipmentUI.handle(app, el);
    if (before !== worn() && !app.equipmentSaveFailed) app.audio?.play('dialogue');
    return handled;
  }
  if (!action.startsWith('maintenance-')) return false;
  if (!active(app)) return true;
  if (app.modal.classList.contains('open')) {
    handleModal(app, el);
    return true;
  }
  const {id, skill} = el.dataset, slot = Number(el.dataset.slot), cls = app.cls, C = core();
  const state = heroState(app), loadout = app.profile.loadouts[cls];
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
    case 'maintenance-suspended':
      app.open('<h2>진행 중인 전투</h2><p>수련·기예·장비 변경은 새 전투부터 적용됩니다. 재개는 저장된 전투 상태와 장비를 사용합니다.</p>', 'armory-note-dialog');
      return true;
    case 'maintenance-tab':
      if (tabs.some(([tab]) => tab === id)) app.campTab = id;
      app.maintenance.confirm = app.equipmentTransferId = null;
      state.choosing = false;
      app.showCamp();
      refocus(app, `#maintenance-tab-${app.campTab}`);
      return true;
    case 'maintenance-branch': {
      const first = C.BRANCHES[cls][Number(id)] && branchSkills(cls, Number(id))[0];
      if (!first || Number(id) === state.branch && !C.SKILLS[state.skill].basic) return true;
      state.choosing = false;
      show(app, first.id);
      break;
    }
    case 'maintenance-skill':
      if (C.TALENT_MAP[skill]?.cls !== cls) return true;
      state.choosing = false;
      show(app, skill);
      break;
    case 'maintenance-rank':
      if (skill === state.skill && ['1', '-1'].includes(id)) changeRank(app, skill, Number(id));
      return true;
    case 'maintenance-slot':
      if (state.choosing) {
        if (slot >= 1 && slot <= 3) putOn(app, state.skill, slot);
        return true;
      }
      if (slot && (!loadout[slot] || loadout[slot] === state.skill)) {
        openPicker(app, slotPicker(app, slot));
        return true;
      }
      if (loadout[slot]) show(app, loadout[slot]);
      break;
    case 'maintenance-kit': {
      const worn = loadout.indexOf(state.skill);
      openPicker(app, worn > 0 ? slotPicker(app, worn) : kitPicker(app));
      return true;
    }
    case 'maintenance-equip': {
      if (skill !== state.skill || !app.canEquip(skill)) return true;
      if (state.choosing) {
        cancelChoice(app);
        return true;
      }
      const worn = loadout.indexOf(skill), free = [1, 2, 3].find(i => !loadout[i]);
      if (worn > 0) app.unequip(worn);
      else if (free) putOn(app, skill, free);
      else {
        state.choosing = true;
        app.showCamp();
        refocus(app, '.armory-slots button:enabled');
      }
      return true;
    }
    case 'maintenance-practice':
      if (skill === state.skill) app.startTraining(cls, skill);
      return true;
    case 'maintenance-kind':
      if (!kinds[id]) return true;
      state.kind = id;
      app.equipmentTransferId = null;
      break;
    case 'maintenance-item':
      if (!app.profile.equipment.ownedItemIds.includes(id)) return true;
      state.items[state.kind] = id;
      app.equipmentTransferId = null;
      break;
    case 'maintenance-confirm':
      app.maintenance.confirm = id || null;
      break;
    case 'maintenance-bulk':
      if (!id || app.maintenance.confirm !== id) return true;
      app.maintenance.confirm = null;
      if (id === 'autotrain') C.autoTrain(app.profile.heroes[cls], cls);
      else if (id === 'reset-talents') C.resetTalents(app.profile.heroes[cls], cls);
      else return true;
      C.sanitizeLoadout(app.profile, cls);
      app.saveCampAllocation();
      break;
    default:
      return true;
  }
  app.showCamp();
  return true;
}
