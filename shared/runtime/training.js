(function(G){'use strict';
const C=G.HONRO_CORE,H=G.HONRO_CONTENT,S=C.SKILLS,heroes=['archer','mage','knight','occultist'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp=(id,size=30)=>C.icon('skill:'+id,'',size);
const rank=(d,id)=>S[id].basic||S[id].ultimate?1:d.ranks[id]||1;
const branch=id=>C.TALENT_MAP[id]?.branch??-1;
const skills=(cls,b)=>Object.values(S).filter(s=>s.cls===cls&&!s.enemyOnly&&(C.TALENT_MAP[s.id]||s.basic||s.id===C.ultimateSkill(cls))&&branch(s.id)===b).sort((a,b)=>(C.TALENT_MAP[a.id]?.row??0)-(C.TALENT_MAP[b.id]?.row??0));
const button=(action,value,html,attrs='')=>`<button type="button" data-training-action="${action}" data-value="${value}" ${attrs}>${html}</button>`;
function toolbar(app){const s=S[app.trainingSkill];return `<nav class="training-tools" aria-label="허공터 수련 설정">${button('open','',`${G.HonroPortraits.markup(app.trainingClass,'bust','training-current')}<span><small>${H.hero[app.trainingClass].name} · 허공터</small><strong>${s.name} <em>경지 ${rank({ranks:app.trainingRanks},s.id)}</em></strong></span>${stamp(s.id,24)}<span class="training-edit">기예 고르기</span>`,'class="training-current" aria-label="캐릭터와 기예, 경지 선택"')}<button class="icon" data-action="training-reset" aria-label="같은 설정으로 다시 수련">${G.HonroFA.icon('rotateRight','',18)}</button></nav>`;}
function open(app,id=app.trainingSkill){app.trainingDraft={cls:app.trainingClass,id,branch:branch(id),ranks:{...app.trainingRanks},passives:{...app.trainingPassives},active:app.trainingSkill};render(app);}
function maintenancePicker(d,s,r,available,passives,effects){
 const tile=G.HonroMaintenance.skillTile;
 const active=S[d.active];
 return `<header class="maintenance-practice-header"><h2 id="training-title">허공터</h2>
  ${button('close','','×','aria-label="수련 설정 닫기"')}</header>
  <div class="training-body maintenance-practice-body">
   <nav class="maintenance-practice-crew" aria-label="수련할 동행">${heroes.map(cls=>button('hero',cls,esc(H.hero[cls].name),`aria-pressed="${cls===d.cls}"`)).join('')}</nav>
   <nav class="maintenance-branches maintenance-practice-branches" aria-label="기예 계열">
    ${[{name:'공통 기예'},...C.BRANCHES[d.cls]].map((b,i)=>button('branch',i-1,esc(b.name),`aria-pressed="${d.branch===i-1}"`)).join('')}
   </nav>
   <div class="maintenance-skills" aria-label="계열 기예">
    ${available.map(sk=>tile(sk.id,sk.passive&&d.passives[sk.id]?'적용 중':
      sk.basic||sk.ultimate?'고정':`${rank(d,sk.id)}/8`,d.id===sk.id,
      `data-training-action="skill" data-value="${sk.id}"`,d.passives[sk.id]?'worn':'')).join('')}
   </div>
   <article class="maintenance-detail" aria-labelledby="training-skill-title">
    <header class="maintenance-detail-title">
     <span class="maintenance-tile-icon">${stamp(s.id)}</span><div><h3 id="training-skill-title">${esc(s.name)}</h3>
      <p>${s.passive?'상시 기예':s.basic?'기본기':s.ultimate?'궁극기':'사용 기예'} · 경지 ${r}</p></div></header>
    <div class="maintenance-practice-ranks" role="group" aria-label="기예의 경지">
     ${s.basic||s.ultimate?'<p class="maintenance-fixed-rank">고정 경지 1</p>':G.HonroTopview?.ui3b?`<div class="ui3b-practice-rank">
      ${button('rank-step',-1,'−',`aria-label="경지 낮추기" ${r===1?'disabled':''}`)}
      <div><output aria-live="polite">경지 ${r} / 8</output><meter min="0" max="8" value="${r}" aria-label="선택 경지">${r}</meter></div>
      ${button('rank-step',1,'+',`aria-label="경지 높이기" ${r===8?'disabled':''}`)}
     </div>`:Array.from({length:8},(_,i)=>button('rank',i+1,i+1,`aria-label="경지 ${i+1}" aria-pressed="${r===i+1}"`)).join('')}
    </div>
    ${s.passive?button('passive',s.id,d.passives[s.id]?'적용 해제':'상시 기예 적용',`aria-pressed="${!!d.passives[s.id]}"`):''}
    <div class="maintenance-practice-copy">
    <p>${esc(s.desc)}</p>
    <details class="maintenance-more"><summary>효과와 사용법</summary>
     <p>${esc(C.skillPlayNotes(s.id))}</p>${C.damageVarianceView(s)}${s.passive?'':C.existenceAttackView(s)}
     <dl class="maintenance-values">${effects.map(({label,value})=>`<div><dt>${esc(label).replace(/MP/g,'기력')}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
    </details>
    </div>
   </article>
  </div>
  <footer class="maintenance-practice-footer">
   <div><strong>${esc(H.hero[d.cls].name)} · ${esc(active.name)} · 경지 ${rank(d,active.id)}</strong>
    <p>${passives.length?'상시 '+passives.map(id=>`${esc(S[id].name)} ${rank(d,id)}`).join(' · '):'상시 기예 적용 없음'}</p></div>
   ${button('apply','','이 구성으로 수련','class="training-apply"')}
  </footer>`;
}
function render(app,focus){
 const d=app.trainingDraft,s=S[d.id],r=rank(d,s.id),br=C.BRANCHES[d.cls][d.branch],available=skills(d.cls,d.branch),passives=Object.keys(d.passives).filter(id=>d.passives[id]&&S[id].cls===d.cls);
 const spatialRows=G.HonroTopview?.skillPresentation?.[s.id]?.rows(r);
 const effectRows=spatialRows?.map(([label,value])=>({label,value}))??C.skillGrowthRows(s.id,r);
 const scroll=app.modal.querySelector('.training-body')?.scrollTop||0;
 const maintenance=app.scene?.world3d&&G.HonroMaintenance;
 const html=maintenance?maintenancePicker(d,s,r,available,passives,effectRows):`
 <header class="training-heading"><div><h2 id="training-title">누구의 기예를 펼칠까요</h2><p>동행과 기예를 고르고, 원하는 경지에서 익혀 보세요.</p></div>${button('close','',G.HonroFA.icon('xmark','',20),'class="icon" aria-label="수련 설정 닫기"')}</header>
 <div class="training-body"><nav class="training-heroes" aria-label="수련할 동행">${heroes.map(cls=>button('hero',cls,`${G.HonroPortraits.markup(cls,'bust','training-card-'+cls)}<span><strong>${H.hero[cls].name}</strong><small>${H.hero[cls].job}</small></span>`,`aria-pressed="${cls===d.cls}"`)).join('')}</nav>
 <nav class="training-branches" aria-label="기예 계통">${[{name:'공통 기예',color:'#c5caba'},...C.BRANCHES[d.cls]].map((b,i)=>button('branch',i-1,esc(b.name),`aria-pressed="${d.branch===i-1}" style="--branch:${b.color}"`)).join('')}</nav>
 <div class="training-content"><section class="training-library" aria-label="${esc(br?.name||'기본 기예')}"><div class="training-section-head"><h3>${esc(br?.name||'기본 기예')}</h3><span>${esc(br?.tag||'동행의 첫걸음')} · ${available.length}개</span></div><div class="training-cards">${available.map(sk=>button('skill',sk.id,`<span class="training-card-top"><i>${stamp(sk.id,31)}</i><small>${sk.passive?'상시 기예':sk.capstone?'계통 완성 기예':sk.basic?'기본 공격':sk.ultimate?'궁극기':'사용 기예'}</small><em>${sk.passive&&d.passives[sk.id]?'적용 중':`경지 ${rank(d,sk.id)}`}</em></span><strong>${esc(sk.name)}</strong><span class="training-card-desc">${esc(sk.desc)}</span>`,`class="training-card" aria-pressed="${d.id===sk.id}"`)).join('')}</div></section>
  <aside class="training-detail" aria-label="선택한 기예"><div class="training-detail-name"><i>${stamp(s.id,42)}</i><div><small>${esc(br?.name||'기본 기예')}</small><h3>${esc(s.name)}</h3></div></div><p class="skill-desc">${esc(s.desc)}</p><p class="skill-mechanics">${esc(C.skillPlayNotes(s.id))}</p>${C.damageVarianceView(s)}${s.passive?'':C.existenceAttackView(s)}
 <fieldset class="training-level"><legend>기예의 경지 <strong>${r}${s.basic||s.ultimate?'':' / 8'}</strong></legend>${s.basic||s.ultimate?'<p>이 기예는 하나의 경지로 펼칩니다.</p>':`<div class="training-ranks" role="group" aria-label="기예 레벨">${Array.from({length:8},(_,i)=>button('rank',i+1,i+1,`aria-label="경지 ${i+1}" aria-pressed="${r===i+1}"`)).join('')}</div>`}</fieldset>
 ${s.passive?button('passive',s.id,`${d.passives[s.id]?'✓ 적용 중 · 눌러 해제':'＋ 이 상시 기예 적용'}`,`class="training-passive" aria-pressed="${!!d.passives[s.id]}"`):''}
 ${(spatialRows||!s.basic&&!s.ultimate)&&effectRows.length?`<div class="effect-compare training-effects" aria-label="선택 경지의 효과"><div class="training-effect-title">경지 ${r}의 효과</div>${effectRows.map(v=>`<div><span>${esc(v.label).replace(/MP/g,'기력')}</span><b>${esc(v.value)}</b></div>`).join('')}</div>`:''}
 </aside></div></div>
 <footer class="training-footer"><div><strong>${H.hero[d.cls].name} · ${S[d.active].name} · 경지 ${rank(d,d.active)}</strong><span>상시 기예 ${passives.length}개${passives.length?' · '+passives.map(id=>`${S[id].name} ${rank(d,id)}`).join(' / '):''}</span></div>${button('apply','',s.passive?'이 구성으로 수련':'이 기예로 수련','class="training-apply"')}</footer>`;
 app.open(html,maintenance?'training-dialog maintenance-training-dialog':'training-dialog');
 const dialog=app.modal.querySelector('.training-dialog');dialog.setAttribute('aria-labelledby','training-title');dialog.style.setProperty('--training-accent',br?.color||s.color);dialog.querySelector(':scope > .close')?.remove();
 if(focus){
  app.modal.querySelector('.training-body').scrollTop=scroll;
  const target=dialog.querySelector(`[data-training-action="${focus.action}"][data-value="${focus.value}"]:enabled`);
  (target||dialog.querySelector(`[data-training-action="${focus.action}"]:enabled`))?.focus({preventScroll:true});
 }
 else app.modal.querySelector('[data-training-action="hero"][aria-pressed="true"]')?.focus({preventScroll:true});
}
function act(app,action,value){
 if(action==='open'){open(app);return;}if(action==='close'){app.close();return;}
 const d=app.trainingDraft;if(!d)return;
 if(action==='apply'){
  if(busy(app)){
   // An enemy turn or a flight in progress cannot swap the body now. Keep the
   // choice and apply it as soon as the practice hero may act again.
   app.trainingQueued=d;app.close();
   app.notify('지금 행동이 끝나고 내 차례가 오면 이 설정으로 바꿉니다.');
   return;
  }
  delete app.trainingQueued;applyDraft(app,d);return;
 }
 if(action==='hero'){d.cls=value;d.id=d.active=C.baseSkill(value);d.branch=branch(d.id);}
 if(action==='branch'){d.branch=+value;d.id=skills(d.cls,d.branch)[0].id;if(!S[d.id].passive)d.active=d.id;}
 if(action==='skill'){d.id=value;if(!S[value].passive)d.active=value;}
 if(action==='rank')d.ranks[d.id]=+value;
 if(action==='rank-step'){
  const skill=S[d.id];
  if(skill.basic||skill.ultimate)return;
  d.ranks[d.id]=Math.max(1,Math.min(8,rank(d,d.id)+Number(value)));
 }
 if(action==='passive')d.passives[value]=!d.passives[value];
 render(app,{action,value});
}
function practiceHero(b){return b.units.find(v=>v.side===0&&!v.summoned&&!v.enthrall&&v.id.startsWith('p-'))||b.units.find(v=>v.side===0&&!v.summoned&&!v.enthrall);}
function busy(app){
 const b=app.engine?.b,old=b&&practiceHero(b);
 return !!(app.scene?.world3d&&old&&(b.phase!=='aim'||b.side!==0||b.summonTurn||b.projectiles?.some(p=>p.owner===old.id)));
}
// A choice made during the enemy turn waits for the hero's own turn.
setInterval(()=>{
 const app=G.HonroApp;if(!app?.trainingQueued)return;
 if(!app.training||app.engine?.b?.mode!=='practice'){delete app.trainingQueued;return;}
 if(busy(app)||app.modal?.querySelector?.('.training-dialog')||app.canInput?.()===false)return;
 const d=app.trainingQueued;delete app.trainingQueued;applyDraft(app,d);
},150);
function applyDraft(app,d){
  const b=app.engine.b,old=practiceHero(b);
  if(!old)return;
  const spatial=!!app.scene?.world3d;
  const changed=old.cls!==d.cls||app.selected!==d.active;
  app.trainingClass=d.cls;app.trainingSkill=d.active;app.trainingRanks={...d.ranks};app.trainingPassives={...d.passives};
  const index=b.units.indexOf(old);
  // Keep the practice actor ID so deployed effects and summons retain their owner.
  for(const cls of heroes){const h=b.heroes[cls];h.ranks={[C.baseSkill(cls)]:1};for(const t of C.TALENTS.filter(t=>t.cls===cls))if(!t.passive||d.passives[t.id])h.ranks[t.id]=d.ranks[t.id]||1;}
  const u=C.makeUnit(d.cls,0,old.x,old.y,{id:old.id,name:H.hero[d.cls].name,loadout:[d.active],tune:old.tune});
  C.applyHero(u,b.heroes[d.cls],true);
  Object.assign(u,{x:old.x,y:old.y,spawnX:old.spawnX,spawnY:old.spawnY,vx:old.vx,vy:old.vy,angle:old.angle,lastPower:old.lastPower,facing:old.facing,acted:old.acted,moveLeft:old.moveLeft,focus:9999,maxFocus:9999,hp:Math.max(1,Math.round(u.maxHp*old.hp/Math.max(1,old.maxHp))),cooldowns:{}});
  if(spatial){
   // Keep the foot in place when the old and new bodies have different heights.
   u.y+=(u.h-old.h)/2;u.spawnY+=(u.h-old.h)/2;
   u.tvHeading=old.tvHeading;u.tvStride=old.tvStride;
   if(old.tvCteSupport)u.tvCteSupport={...old.tvCteSupport};
  }
  u.ranks={...b.heroes[d.cls].ranks,[d.active]:rank(d,d.active)};
  b.units[index]=u;
  // An enemy may be active while this modal is open. Never replace that enemy,
  // and repair duplicate ordinary practice heroes left by an older session.
  b.units=b.units.filter(v=>v===u||v.side!==0||v.summoned||v.enthrall);
  if(b.side===0||!b.units.some(v=>v.id===b.active))b.active=u.id;
  b.sceneVersion++;
  app.selected=d.active;app.selectedByUnit[u.id]=d.active;app.charging=false;app.scene.previewKey='';
  app.audio?.skills?.prepareSkill?.(d.active);
  app.close();
  app.scene.syncAim3d?.();
  document.querySelector('.training-tools').outerHTML=toolbar(app);
  app.drawPortraits();app.updateHUD(true);
  if(spatial&&changed)G.HonroTopview?.prepareTrainingActor?.(app);
}
document.addEventListener('click',ev=>{const el=ev.target.closest('[data-training-action]');if(el&&G.HonroApp?.training)act(G.HonroApp,el.dataset.trainingAction,el.dataset.value);});
document.addEventListener('keydown',ev=>{const dialog=document.querySelector('.training-dialog');if(!dialog)return;ev.stopImmediatePropagation();if(ev.key==='Escape'){ev.preventDefault();G.HonroApp.close();document.querySelector('.training-current')?.focus();}if(ev.key==='Tab'){const items=[...dialog.querySelectorAll('button:enabled,summary')].filter(node=>node.getClientRects().length),first=items[0],last=items.at(-1);if(ev.shiftKey&&document.activeElement===first){ev.preventDefault();last.focus();}else if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first.focus();}}});
G.HonroTraining={toolbar,open};
})(globalThis);
