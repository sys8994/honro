const G = globalThis;
const crew = ['archer', 'mage', 'knight', 'occultist'];
const filters = [['all', '전체'], ['fit', '착용 가능'], ['free', '미장착']];
const kinds = [['personal', '전용'], ['common', '공용']];
const name = cls => G.HONRO_CONTENT.hero[cls].name;
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch =>
  ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[ch]);

function ownsForDisplay(profile, item) {
  return item && (!item.characterClass || profile.recruited.includes(item.characterClass));
}

function wearable(item, cls) {
  return item && (!item.characterClass || item.characterClass === cls);
}

function loadoutGroup(app, cls) {
  const p = app.profile, own = p.recruited.includes(cls);
  if (!own) return '<div class="ui3b-crew-member ui3b-crew-space" aria-hidden="true"></div>';
  return `<div class="ui3b-crew-member" data-current="${app.cls === cls}">
    <span class="ui3b-crew-name">${esc(name(cls))}</span>
    <div class="ui3b-equipped-pair">${kinds.map(([kind, title]) => {
      const id = p.equipment.equippedByClass[cls][kind];
      const i = G.HONRO_CORE.EQUIPMENT_MAP[id];
      const icon = i ? G.HonroEquipmentUI.icon(id) : '<span aria-hidden="true">+</span>';
      return `<button class="ui3b-socket" data-action="maintenance-equipment-slot" data-id="${kind}" data-class="${cls}"
        aria-label="${esc(name(cls))} ${title} · ${i ? esc(i.name) : '빈 칸'}"
        aria-pressed="${app.cls === cls && app.equipmentFilter === kind}" title="${i ? esc(i.name) : title}">
        ${icon}<small>${title}</small></button>`;
    }).join('')}</div></div>`;
}

function bagCell(app, id, selected) {
  const E = G.HonroEquipment, p = app.profile;
  const i = G.HONRO_CORE.EQUIPMENT_MAP[id], from = E.wearer(p, id);
  const fit = wearable(i, app.cls);
  const hiddenByFilter = app.equipmentFilter === 'fit' && !fit ||
    app.equipmentFilter === 'free' && !!from ||
    kinds.some(([kind]) => kind === app.equipmentFilter) && (!fit || i.slot !== app.equipmentFilter);
  const title = `${i.name} · ${from ? name(from) + ' 착용' : '미장착'}${fit ? '' : ' · 착용 불가'}`;
  return `<button class="ui3b-socket" data-action="maintenance-equipment-focus" data-id="${id}" aria-pressed="${selected === id}"
    aria-label="${esc(title)}" title="${esc(title)}" data-worn="${!!from}" data-filtered="${hiddenByFilter}" data-fit="${fit}">
    ${G.HonroEquipmentUI.icon(id)}
    ${from ? `<span class="ui3b-wearer" aria-hidden="true">${esc(name(from).slice(0, 1))}</span>` : ''}
    ${i.effectCategory === 'unique' ? '<span class="ui3b-unique" aria-hidden="true">✦</span>' : ''}
  </button>`;
}

function effect(item) {
  return G.HonroEquipmentUI.effectBrief(item);
}

function effectLine(i) {
  const C = G.HONRO_CORE, skill = C.EQUIPMENT_SKILL_OPTIONS[i.itemId];
  const lines = i.basicOptions.map(o => `${esc(o.label)} ${o.key === 'cost' ? '−' : '+'}${o.value}${esc(o.unit)}`);
  if (skill) {
    const names = skill.skills.map(id => C.SKILLS[id]?.name || id).join('·');
    const change = skill.damage ? '피해 +' + Math.round(skill.damage*100) : '기력 −' + Math.round(skill.cost*100);
    lines.push(`${esc(names)} ${change}%`);
  }
  return lines.join(' · ');
}

export function equipmentInfo(app) {
  const i = G.HONRO_CORE.EQUIPMENT_MAP[app.equipmentSelected];
  if (!app.profile.equipment.ownedItemIds.includes(i?.itemId) || !ownsForDisplay(app.profile, i)) return;
  app.open(`<h2>${esc(i.name)}</h2><p>${esc(i.lore)}</p><p>${effectLine(i)}</p>
    <p>${esc(effect(i))}</p>`, 'ui3b-info-dialog');
}

function itemDetail(app, i) {
  const {cls, profile: p} = app, E = G.HonroEquipment, C = G.HONRO_CORE;
  const id = i?.itemId, from = id && E.wearer(p, id), fit = wearable(i, cls);
  const current = i && p.equipment.equippedByClass[cls][i.slot];
  const currentItem = current && C.EQUIPMENT_MAP[current];
  const locked = E.equipLockReason(app);
  const worn = !!id && current === id, transfer = !!from && from !== cls, confirm = transfer && app.equipmentTransferId === id;
  const comparison = fit && !worn ? G.HonroEquipmentUI.statsComparison(p, cls, id) : '';
  const status = locked || (i && !fit ? '선택 동행은 착용할 수 없습니다.' :
    from ? `${name(from)} 착용 · ${i.tier}등급` : i ? `미장착 · ${i.tier}등급` : '');
  return `<article class="ui3b-item-detail ui3b-inset" data-anchor="item-detail" data-equipment-detail>
    <header data-anchor="item-title"><h2>${i ? esc(i.name) : '물건을 고르세요'}</h2>
      <button class="ui3b-icon-button" data-action="maintenance-equipment-info" aria-label="물건 정보" ${i ? '' : 'disabled'}>ⓘ</button></header>
    <div class="ui3b-item-visual" data-anchor="item-art">${i ? G.HonroEquipmentUI.icon(id) : '<span aria-hidden="true">◇</span>'}</div>
    <div class="ui3b-item-copy" data-anchor="item-copy" tabindex="0">
      <p>${esc(status)}</p>
      ${i ? `${!worn && fit ? `<p>현재 ${currentItem ? esc(currentItem.name) : '빈 칸'} → ${esc(i.name)}</p>` : ''}
        <p>${effectLine(i)}</p>
        ${comparison}<p>${esc(effect(i))}</p>` : ''}
    </div>
    <p class="ui3b-transfer" data-anchor="item-transfer" aria-live="polite">${confirm ?
      `${esc(name(from))} → ${esc(name(cls))} · ${esc(i.name)} (${effectLine(i) || '고유 효과'})` : ''}</p>
    <div class="equipment-detail-actions ui3b-item-actions" data-anchor="item-actions">
      <button class="ui3b-command" data-action="${confirm ? 'equipment-transfer' : 'equipment-equip'}" data-id="${id ?? ''}"
        ${!fit || worn || locked ? 'disabled' : ''}>${confirm ? '이전 확인' : transfer ? '가져오기' : '장착'}</button>
      <button data-action="${confirm ? 'equipment-transfer-cancel' : 'equipment-remove'}" data-id="${i?.slot ?? ''}"
        ${!confirm && (!worn || locked) ? 'disabled' : ''}>${confirm ? '취소' : '해제'}</button>
    </div>
  </article>`;
}

export function pilotEquipment(app) {
  const {profile:p, cls} = app, C = G.HONRO_CORE, E = G.HonroEquipment;
  // Acquisition order keeps existing cells stable when a new item is awarded.
  const ids = p.equipment.ownedItemIds.filter(id => ownsForDisplay(p, C.EQUIPMENT_MAP[id]));
  const selected = ids.includes(app.equipmentSelected) ? C.EQUIPMENT_MAP[app.equipmentSelected] : null;
  const unclaimed = C.EQUIPMENT_EVENTS.some(e => E.publicEvent(e) && p.equipment.rewardLedger[e.eventId]?.state === 'pending');
  const free = ids.filter(id => !E.wearer(p, id)).length;
  return `<section class="ui3b-gear" aria-label="일행의 소지품">
    <div class="ui3b-party-row" data-anchor="item-equipped">${crew.map(who => loadoutGroup(app, who)).join('')}</div>
    <div class="ui3b-party-compact" data-anchor="item-equipped-compact">${loadoutGroup(app, cls)}
      <button data-action="maintenance-equipment-party" aria-label="일행 장비 보기">일행 장비</button></div>
    <div class="ui3b-gear-board">
      <section class="ui3b-inventory" data-anchor="item-inventory" aria-label="소지품">
        <header><h2>소지품 <span>${ids.length}</span></h2><span>미장착 ${free}</span>
          <button data-action="equipment-pending" ${unclaimed ? '' : 'disabled'} aria-label="물건 살피기">${unclaimed ? '물건 살피기' : '보상 없음'}</button>
        </header>
        <nav class="ui3b-lines" aria-label="소지품 필터" data-anchor="item-filters">${filters.map(([id, text]) =>
          `<button data-action="maintenance-equipment-filter" data-id="${id}" aria-pressed="${(app.equipmentFilter || 'all') === id}">${text}</button>`).join('')}</nav>
        <div class="ui3b-inventory-scroll" id="ui3b-bag-scroll" data-anchor="item-grid" tabindex="0">
          <div class="ui3b-bag">${ids.map(id => bagCell(app, id, selected?.itemId)).join('')}${Array.from({length:Math.max(0,18-ids.length)}, () =>
            '<span class="ui3b-socket" aria-hidden="true"></span>').join('')}</div>
        </div>
      </section>
      ${itemDetail(app, selected)}
    </div>
  </section>`;
}

export function openParty(app) {
  app.open(`<h2>일행 장비</h2><div class="ui3b-party-modal">${crew.map(cls => loadoutGroup(app, cls)).join('')}</div>`,
    'ui3b-info-dialog ui3b-party-dialog');
}
