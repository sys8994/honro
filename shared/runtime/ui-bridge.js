(function(G){'use strict';
const C=G.HONRO_CORE;
// Font Awesome Free 6.7.2 xmark, CC BY 4.0, Copyright Fonticons, Inc.
// https://github.com/FortAwesome/Font-Awesome/blob/6.7.2/svgs/solid/xmark.svg
G.HonroFA.data.xmark={icon:[384,512,[], 'f00d', 'M342.6 150.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192 210.7 86.6 105.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L146.7 256 41.4 361.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192 301.3 297.4 406.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.3 256 342.6 150.6z']};
const translations=[[/용병/g,'동행'],[/스킬트리/g,'수련'],[/스킬/g,'기예'],[/궁극기/g,'비기'],[/패시브/g,'상시 기예'],[/액티브/g,'사용 기예'],[/마법사/g,'도사'],[/심령술사/g,'영매'],[/검사/g,'무사'],[/Lv\./g,'경지 '],[/MP 회복/g,'기력 회복'],[/\bHP\b/g,'체력'],[/\bMP\b/g,'기력'],[/\bSP로/g,'수련점으로'],[/\bSP\b/g,'수련점'],[/출전 기술/g,'갖춘 기예'],[/기술/g,'기예'],[/추천 분배/g,'고르게 익히기'],[/초기화/g,'돌려받기']];
const actionMap={'camp-branch':'branch','talent-plus':'rank-plus','talent-minus':'rank-minus','auto-train':'autotrain','choose-slot':'slot','ultimate-detail':'talent','equip-prompt':'equip'};
// Legacy campView accepts image URLs. Its detached template gets transparent
// markers only; localize replaces them with the shared retained canvas hosts.
const marker='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGBgAAAABQABpfZFQAAAAABJRU5ErkJggg==#honro-';
const portraitCache=Object.freeze(Object.fromEntries(C.CLASS_IDS.map(cls=>[cls,marker+cls])));
function portraits(){return portraitCache;}
function localize(html,profile,readOnly=false){const box=document.createElement('div');box.innerHTML=html;const walk=document.createTreeWalker(box,NodeFilter.SHOW_TEXT);while(walk.nextNode()){let n=walk.currentNode;for(const [a,b]of translations)n.nodeValue=n.nodeValue.replace(a,b);}
 for(const n of box.querySelectorAll('[aria-label],[title]')){for(const a of ['aria-label','title']){if(n.hasAttribute(a)){let v=n.getAttribute(a);for(const [x,y]of translations)v=v.replace(x,y);n.setAttribute(a,v);}}}
 for(const el of box.querySelectorAll('[data-action]')){if(actionMap[el.dataset.action])el.dataset.action=actionMap[el.dataset.action];if(el.dataset.talent)el.dataset.skill=el.dataset.talent;if(el.dataset.branch)el.dataset.id=el.dataset.branch;}
 if(readOnly)box.querySelectorAll('.skill-detail-actions,.rank-banner>span:last-child').forEach(el=>el.remove());
 // Same Arcfall geometry, less chrome: remove redundant prose, not information needed for decisions.
 for(const el of box.querySelectorAll('.micro-label,.section-caption h3>span,.section-caption>small,.ultimate-core p,.no-passives,.passive-caption>span'))el.remove();
 for(const tab of box.querySelectorAll('.hero-tab')){const cls=tab.dataset.class;const name=tab.querySelector('strong'),small=tab.querySelector('small');if(!profile.recruited.includes(cls)){tab.disabled=true;tab.setAttribute('aria-label','아직 만나지 못한 동행');name.textContent='미합류';small.textContent='';tab.querySelector('img')?.remove();tab.querySelector('.point-dot')?.remove();}}
 const nav=box.querySelector('.hero-tabs');if(nav)for(const c of ['archer','mage','knight','occultist']){const el=nav.querySelector(`[data-class=${c}]`);if(el)nav.appendChild(el);}
 for(const image of box.querySelectorAll('img')){const src=image.getAttribute('src')||'';if(!src.startsWith(marker))continue;const cls=src.slice(marker.length);image.outerHTML=G.HonroPortraits.markup(cls,'bust',image.closest('.hero-tab')?'camp-tab-'+cls:'camp-summary');}
 return box.innerHTML;
}
function camp(profile,cls,header,branch){
 const view=localize(C.campView(profile,cls,portraits(),header,branch),profile);
 return profile.honroBattle?view.replace('<section class="hero-summary">','<p class="camp-resume-note" role="note">진행 중인 전투가 있습니다. 수련·되돌리기·갖춘 기예 변경은 다시 걷기나 다음 장부터 적용됩니다. 이어서 걷기는 저장된 체력·기력·소모품·행동 상태와 기예를 그대로 이어갑니다.</p><section class="hero-summary">'):view;
}
function talent(profile,id,readOnly=false){const s=C.SKILLS[id];const text=localize(s.ultimate?C.ultimateView(profile,s.cls,''):C.talentView(profile,id,''),profile,readOnly);return readOnly||G.HonroApp?.screen!=='camp'||!G.HonroRestJourney?.canPractice(G.HonroApp)?text:
 text.replace('<div class="skill-modal-body" tabindex="0">',match=>match+`<button data-action="practice-skill" data-skill="${id}">기예 체험해보기</button>`);}
/** The original Arcfall battle-bottom geometry, localized to Honro. */
function bottom(){
 const I=G.HonroFA?.icon||((n,c,s)=>''),vitals=[['hp','체력',''],['mp','기력','mp'],['move','이동도','movement']];
 return `<footer class="battle-bottom arcfall-hud honro-compact-hud" id="battle-bottom">
 <div class="hud-roster"><div class="hero-switches" id="hero-switches"></div><div id="combat-status" class="combat-status"></div></div>
 <div class="hud-vitals">${vitals.map(([id,name,style])=>`<div class="hpmp" data-vital="${id}"><div class="meter ${style}" role="group" aria-labelledby="${id}-name ${id}-label"><i id="${id}-fill"></i><label><span class="vital-name" id="${id}-name">${name}</span><span id="${id}-label"></span></label></div></div>`).join('')}</div>
 <div class="hud-controls-row">
  <div class="joystick" id="joystick" role="application" aria-label="위아래로 시작하면 제자리 조준, 다른 방향으로 시작하면 이동과 조준"><span class="stick-mode">이동 · 조준</span><div class="joystick-ring"><i id="stick-knob"></i><span class="axis-h"></span><span class="axis-v"></span></div><span class="stick-value" id="move-left"></span><div class="wind-gauge" role="meter" aria-label="바람" aria-valuemin="-30" aria-valuemax="30" aria-valuenow="0"><span class="wind-gauge-track"><i id="wind-left"></i><i id="wind-right"></i><b></b></span><small id="wind-value">바람 0</small></div></div>
 <div class="skill-strip" id="combat-skills"></div>
 <div class="radial-actions"><div class="shot-readout" id="read-aim"></div>
 <button class="icon-btn honro-search" data-action="search" aria-label="수색 · 이번 차례 공격 대신 이동력 1.5배" aria-pressed="false" aria-keyshortcuts="R" data-tooltip="이번 차례 공격·기예·소모품을 포기하고 이동력 1.5배로 이동합니다. 선택 후에는 되돌릴 수 없습니다." data-shortcut="R">${I('personRunning','',18)}<span>수색</span></button>
 <button class="icon-btn honro-defend" data-action="defend" aria-label="방어하며 기력 회복 후 턴 종료" aria-keyshortcuts="F" data-tooltip="방어하며 기력을 회복하고 행동을 마칩니다." data-shortcut="F">${I('shieldHalved','',18)}<span>방어</span></button>
 <button id="drop" disabled class="fire-button movement-button drop-button" data-action="drop" aria-label="발판 아래로 내려가기" data-tooltip="통과 가능한 발판 아래로 내려갑니다. 단단한 땅에서는 사용할 수 없습니다." data-shortcut="Alt" aria-keyshortcuts="Alt"><span class="fire-inner">${I('arrowUp','drop-arrow',18)}<span>내려가기</span></span></button>
 <button id="jump" class="fire-button movement-button jump-button" aria-label="도약" data-tooltip="이동 모드에서 Space로 도약합니다. 착지한 뒤 사용할 수 있습니다." data-shortcut="Space"><span class="fire-inner">${I('arrowUp','',18)}<span>도약</span></span></button>
 <button id="fire" class="fire-button" aria-label="조준 모드에서 누른 채 충전, 손을 떼어 발사" data-tooltip="조준 모드에서 누른 채 힘을 모으고, 떼면 선택한 기예를 발사합니다." data-shortcut="Space"><svg class="charge-dial" viewBox="0 0 100 100" aria-hidden="true"><circle class="charge-track" cx="50" cy="50" r="46"/><circle class="charge-history" cx="50" cy="50" r="37" pathLength="100"/><circle class="charge-live" cx="50" cy="50" r="46" pathLength="100"/></svg><span class="fire-inner">${I('crosshairs','',19)}<span class="fire-label">발사</span></span></button>
 </div></div></footer>`;
}
G.HonroUI={camp,talent,bottom,portraits,localize,slotLibrary:(p,c,i,selected='')=>localize(C.slotLibrary(p,c,i,'',selected),p),equipChoice:(p,c,id,i)=>localize(C.equipChoiceView(p,c,id,'',i),p)};
})(globalThis);
