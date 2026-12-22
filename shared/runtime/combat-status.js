(function(G){'use strict';
const symbols={
 stun:'M8 1 9.5 5 14 5.5 10.5 8.5 11.5 13 8 10.5 4.5 13 5.5 8.5 2 5.5 6.5 5Z',
 push:'M1 8H14M9 3L14 8 9 13M1 3H5M1 13H5',
 bind:'M6 5 9 2Q12 0 14 3Q15 5 13 7L10 10M6 6 3 9Q1 12 4 14Q6 15 8 13L11 10M5 11 11 5',
 slow:'M8 1V15M2 4 14 12M2 12 14 4M5 2 8 5 11 2M5 14 8 11 11 14',
 curse:'M8 1 14 7 8 15 2 7ZM5 6 11 10M11 6 5 10',
 betrayal:'M1 8Q8 0 15 8Q8 16 1 8ZM8 5V11',
 shield:'M8 1 14 4 13 10 8 15 3 10 2 4Z',
 guard:'M2 2 13 13M10 12 13 9M6 7 3 12 1 10M9 6 14 1',
 power:'M9 1 3 9 8 9 6 15 14 6 9 6Z',
 follow:'M2 4H13L9 1M14 12H3L7 15',
 retreat:'M1 8H14M5 4 1 8 5 12',
 prepared:'M8 1V5M8 11V15M1 8H5M11 8H15M8 4A4 4 0 1 0 8 12A4 4 0 1 0 8 4',
 manifest:'M2 3H14V13H2ZM5 8H11M8 5V11',
 enthrall:'M3 5Q8 1 13 5M3 11Q8 15 13 11M5 6L11 10M11 6L5 10',
 earthbind:'M8 1V10M8 10L2 15M8 10L14 15M8 10L5 13M8 10L11 13',
 remnant:'M3 11Q1 5 5 4Q8 4 6 10M9 12Q7 6 11 3Q15 4 13 11',
 dead:'M3 3 13 13M3 13 13 3'
};
const colors={push:'#c4d1aa',stun:'#f5d27f',bind:'#e2ba87',slow:'#9dddeb',curse:'#d7a2e4',betrayal:'#ee9cbc',shield:'#a8dbd3',guard:'#cadbd5',power:'#eed69a',follow:'#eed69a',retreat:'#b4d3c5',prepared:'#eed69a',manifest:'#d7d0ac',enthrall:'#c2b596',earthbind:'#b8ab8a',remnant:'#d1c6ab',dead:'#bfaaa2'};
// Pilot rules are frozen on battle entry; legacy saves keep their original status language.
function casts(b){return b.honroMonsterEffectsRevision===1?(b.units||[]).filter(u=>!u.dead&&u.hp>0&&u.side===1&&!u.eaterCapturedBy&&u.enemyEffectCast?.version===1):[];}
function softBind(b,u){return b.honroMonsterEffectsRevision===1&&u.enemySoftBind?.remainingActions>0?u.enemySoftBind:null;}
function warningDetail(owner){const q=owner.enemyEffectCast;return `${q.skill==='HSH02'?'매듭실':'터줏바람'} 예고 · 고정 범위 밖으로 이동하거나 준비 중 ${owner.name} 직접 공격으로 끊기 · 대상의 행동 후 다음 적 행동에 발동`;}
const patternSources=b=>b.honroMonsterReworkRevision===1?b.units.filter(u=>!u.dead&&u.hp>0&&u.side===1&&u.honroMonsterWindup):[];
const patternHint=w=>w.shape==='seal'?((G.HONRO_CORE.SKILLS[w.sealed]?.name||'기예')+' 봉인 예고 · 이동 또는 시전자 차단'):
 w.shape==='repair'?'수리 시종을 공격하면 끊깁니다':w.shape==='merge'?'준비 중 직접 맞혀 불씨가 합쳐지기 전에 끊기':
 w.shape==='omen'?'지목된 동행을 옮기거나 연결된 적을 공격하세요':
 (w.attack?G.HONRO_CORE.SKILLS[w.attack].name+' · ':'')+(w.kind==='sodanOmen'?'고정 범위 밖으로 이동하세요':'고정 범위 밖으로 이동하거나 시전자를 직접 공격하세요');
const variantNames={giant:'거대한',burning:'불붙은',cursed:'저주받은',hungry:'굶주린',captain:'대장'};
function entries(b,u){
 const list=[];if(!u)return list;
 const add=(key,name,detail,count)=>list.push({key,name,detail,count,color:colors[key]});
 if(u.dead||u.hp<=0){add('dead','전투 불능','전투 불능');return list;}
 if(u.stunnedRound===b.round&&u.acted)add('stun','기절','기절 · 이번 턴 행동 불가');
 else if(u.stun>0)add('stun','기절',`기절 · 다음 행동 ${u.stun}회 불가`,u.stun);
 const bind=softBind(b,u);
 if(bind){const source=(b.units||[]).find(v=>v.id===bind.sourceId);add('bind','매듭실',`매듭실 · 이동 예산 ${Math.round(bind.factor*100)}% · 사격·도약 가능 · 다음 유효 행동 후 해제 · ${source?.name||'수의귀'} 처치 또는 정화약으로 해제`,bind.remainingActions);}
 for(const owner of casts(b)){const q=owner.enemyEffectCast;if(q.target===u.id||owner.id===u.id)add(q.skill==='HSH02'?'bind':'push',q.skill==='HSH02'?'매듭 예고':'바람 예고',warningDetail(owner));}
 for(const owner of patternSources(b)){
  const w=owner.honroMonsterWindup;
  if(w.target===u.id||owner===u||w.linked===u.id)add(w.shape==='lane'?'push':'prepared',w.label,patternHint(w));
 }
 const condition=u.honroMonsterCondition;
 if(condition?.kind==='weak')add('curse','약화','이 행동의 기본 피해 12% 저하 · 행동 후 또는 정화약으로 해제');
 if(condition?.kind==='seal')add('curse','기예 봉인',(G.HONRO_CORE.SKILLS[condition.skill]?.name||'기예')+' · 이번 행동 뒤 또는 정화약으로 해제');
 if(condition?.kind==='attachment')add('bind','객귀 부착','이동 예산 68% · 객귀를 직접 공격하거나 이번 행동 뒤 해제');
 if(condition?.kind==='knot')add('curse','옮는 매듭','다음 적 턴이 끝날 때 근처 같은 층 동행 한 명에게 전이 · 거리를 벌리거나 원인을 끊기');
 if(u.honroMonsterGrowth>1)add('power','그림자 성장','그림자 '+u.honroMonsterGrowth+'단계 · 무피격 한 라운드 뒤 축소',u.honroMonsterGrowth);
 // Exposure is exactly monsterExposed(): protective C zones stop applying, nothing else changes.
 if(u.honroMonsterState?.exposedUntil>(b.teamEnds?.[0]??0)){
  const guard=(G.HONRO_CORE.MONSTER_KINDS[u.monsterKind]?.zones||[]).filter(z=>z.zone==='C').map(z=>z.label);
  add('guard','빈틈','자세 회복 중'+(guard.length?' · '+guard.join('·')+' 보호 판정 없음':''));
 }
 if(u.honroMonsterVariant)add('power',variantNames[u.honroMonsterVariant],variantNames[u.honroMonsterVariant]+' 정예');
 if(u.bound>0)add('bind','결박',`결박 ${u.bound}회 · 이동력 감소·이동 소모 증가`,u.bound);
 if(u.slowed)add('slow','감속','감속 '+Math.round(u.slowed.factor*100)+'%');
 if(u.curseTurns>0){const parts=[`저주 ${u.curseTurns}턴`];if(u.curseDamage>0)parts.push(`매 턴 기본 피해 ${+(u.curseDamage*(u.curseDamageOrigin?.damageRoll??1)).toFixed(1)}`);if(u.curseAttack>0)parts.push(`공격력 ${Math.round(u.curseAttack*100)}% 감소`);if(u.curseArmor>0)parts.push(`방어력 ${Math.round(u.curseArmor*100)}%p 감소`);add('curse','저주',parts.join(' · '),u.curseTurns);}
 if(u.betrayalUntil>0&&u.betrayalUntil>=b.round)add('betrayal','이간','이간 · 같은 편의 공격 대상이 됨',u.betrayalUntil-b.round+1);
 if(u.manifested)add('manifest','현형',`현형 · 동료에게도 보임 · ${Math.max(1,(u.manifestedUntil||b.round)-b.round+1)}턴`);
 if(u.enthrall)add('enthrall','섭혼',`섭혼 · 소단 편으로 ${u.enthrall.actions}회 더 행동`,u.enthrall.actions);
 if(u.earthbind)add('earthbind','지박',`지박 · 매 턴 피해와 이동 방해 · ${Math.max(1,u.earthbind.until-b.round+1)}턴`);
 if(u.soulRemnants>0)add('remnant','잔혼',`잔혼 ${u.soulRemnants}/3 · 셋이 모이면 다음 기예 강화`,u.soulRemnants);
 if(u.mark>0)add('prepared','표식','표식 · 표식을 남긴 편의 다음 직격 피해 50% 증가');
 if(u.breaks>0)add('guard','방어 붕괴',`방어 붕괴 · 다음 피격 ${u.breaks}회 방어력 약화`,u.breaks);
 if(u.shield>0)add('shield','보호막',`보호막 ${Math.round(u.shield)}`);
 if(u.arrivalGuard!==undefined)add('shield','착지 보호','착지 보호 · 다음 내 턴까지 받는 피해 10% 감소');
 if(u.martialGuard)add('guard',u.martialGuard.counter?'응수세':'수세',u.martialGuard.counter?'응수세 · 반격 대기':'수세');
 if(u.bladeScreen)add('guard','호신검막','호신검막 · 날아오는 공격을 받아 검기에 힘을 저장');
 if(u.bladeStored>0)add('power','축기',`축기 · 다음 검기 피해 ${Math.round(u.bladeStored*100)}% 증가`);
 if(u.meleeFollow==='ready')add('follow','파진연격','파진연격 · 검술 한 번');
 if(u.harmony)add('power','합세','합세 · 다음 기예 강화');
 if(u.jucheonReady)add('power','주천완성','주천완성');
 if(u.prepared)add('prepared','정심','정심 · 다음 절명 사격의 피해·치명타·방어 관통 강화');
 if(u.retreat)add('retreat','이탈보','이탈보 · 후퇴 단계');
 return list;
}
function effects(b,u){return entries(b,u).map(s=>s.detail);}
function glyph(key){return `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${symbols[key]}"/></svg>`;}
// A concave roof/arch's bounding column includes open cave air. Keep the
// existing penetration tolerance, but require the foot probe inside its solid.
function embedded(b,u){return b.terrain.some(t=>!t.broken&&!t.oneWay&&u.x>=t.x&&u.x<=t.x+t.w&&u.y>G.HonroTerrain.topAt(t,u.x)+3&&u.y<t.y+t.h-.1&&G.HONRO_CORE.terrainContains(t,u.x,u.y-3));}
function reason(e,u,skill,power){
 const b=e.b;if(!u)return '행동할 동행이 없습니다';
 if(u.dead||u.hp<=0)return '전투 불능 · 다른 동행을 선택하세요';
 if(b.phase==='ally'||b.phase==='summon')return '동맹군 턴 · 행동을 기다리는 중';
 if(b.side===1)return '적군 턴 · 행동을 기다리는 중';
 if(b.phase==='transition')return '턴 전환 중 · 착지와 이벤트 처리 대기';
 if(b.phase==='review')return '공격 결과 확인 중';
 if(e.canTurnArrow())return '전로시 · 전장을 눌러 1회 선회';
 if(b.phase==='flight'&&b.projectiles.some(p=>p.mode==='warriorDive'&&!p.dived))return '파산격 · 발사 버튼을 눌러 급강하';
 if(u.meleeFollow==='ready')return '파진연격 · 이동 없이 평참 또는 검술 한 번';
 if(u.retreat)return '후퇴 · 이동/점프만 가능 · 대기로 종료';
 if(b.phase==='flight')return b.projectiles.length||b.volley?'공격 처리 중':e.settleBusy()?'착지 대기 중':'공격 마무리 중';
 if(u.stunnedRound===b.round&&u.acted)return '기절로 이번 턴 행동 불가 · 다른 동행을 선택하세요';
 if(u.acted)return '행동 완료 · 다른 동행을 선택하세요';
 if(e.honroBBodyEmbedded?.(u)??embedded(b,u))return '지형에 걸림 · 전투를 이어 불러오면 위치를 복구합니다';
 if(!e.grounded(u))return '공중 이동 중 · 착지 후 발사·도약 가능';
 if(skill){const cd=e.cooldownLeft(u,skill.id),cost=Number(e.manaCost(skill,u,power).toFixed(1));
  if(cd>0)return `재사용 대기 ${cd}턴 · 다른 기예를 선택하세요`;
  if(!e.canAfford(skill,u,power))return `기력 부족 (${Math.floor(u.focus)}/${cost}) · 기예 변경 또는 방어로 회복`;
 }
 if(u.moveLeft<=0)return '이동력 소진 · 공격이나 방어는 가능합니다';
 return '이동·발사 가능';
}
function refresh(app,u){
 const b=app.engine.b,states=entries(b,u),why=reason(app.engine,u,G.HONRO_CORE.SKILLS[app.selected],app.hudSkillPower?.(u,app.selected)),el=document.getElementById('combat-status'),esc=G.HONRO_CORE.escapeHTML;
 if(el){
  const sig=JSON.stringify([u.id,states,why]);
  if(el.dataset.sig!==sig){
   const focused=el.contains(document.activeElement);el.dataset.sig=sig;el.dataset.unit=u.id;
   const short=why==='이동·발사 가능'?'상태':why.startsWith('기력 부족')?'기력 부족':why.startsWith('재사용')?'재사용 대기':why.startsWith('기절')?'기절':why.split(' · ')[0];
   const label=states.length?`${states[0].name}${states.length>1?' +'+(states.length-1):''}`:short;
   el.innerHTML=`<div class="status-details"><button class="status-trigger" type="button" data-action="inspect-hero" data-id="${esc(u.id)}" aria-label="${esc(u.name)} 상태와 캐릭터 정보"><span class="status-glyph" style="--status-color:${states[0]?.color||'#b7cbbf'}">${glyph(states[0]?.key||'shield')}${esc(label)}</span><span id="combat-passives" class="combat-passives" hidden></span></button></div><span class="status-announcement" role="status" aria-live="polite">${esc(states.map(s=>s.detail).join(' / '))}</span><span class="status-announcement" id="combat-action-reason">${esc(why)}</span>`;
   const trigger=el.querySelector('.status-trigger');
   // Native Space/Enter activation opens information without also charging a shot.
   trigger.onkeydown=trigger.onkeyup=e=>{if(['Space','Enter'].includes(e.code))e.stopPropagation();};
   if(focused)trigger.focus({preventScroll:true});
  }
  const signal=softBind(b,u)||u.honroMonsterCondition||casts(b).some(v=>v.enemyEffectCast.target===u.id)||patternSources(b).some(v=>v.honroMonsterWindup.target===u.id)?'true':'false';
  if(el.dataset.monsterSignal!==signal)el.dataset.monsterSignal=signal;
  const limited=why!=='이동·발사 가능'||u.bound>0||u.stun>0||softBind(b,u)?'true':'false';
  if(el.dataset.limited!==limited)el.dataset.limited=limited;
 }
 for(const chip of document.querySelectorAll('#hero-switches [data-id]')){
  const v=app.engine.unit(chip.dataset.id);if(!v)continue;const state=effects(b,v),tag=v.dead?'전투불능':v.stunnedRound===b.round&&v.acted||v.stun>0?'기절':softBind(b,v)?'매듭실':v.honroMonsterCondition?.kind==='seal'?'봉인':v.honroMonsterCondition?.kind==='attachment'?'객귀':v.honroMonsterCondition?.kind==='knot'?'매듭':casts(b).some(o=>o.enemyEffectCast.target===v.id)||patternSources(b).some(o=>o.honroMonsterWindup.target===v.id)?'예고':v.bound>0?'결박':v.curseTurns>0?'저주':v.acted?'완료':'';
  const title=`${v.name} · ${Math.max(0,Math.round(v.hp))}/${v.maxHp} · ${state.join(' / ')|| (v.acted?'행동 완료':'행동 가능')}`;if(chip.dataset.tooltip!==title)chip.dataset.tooltip=title;chip.classList.toggle('status-impaired',['기절','결박','저주','매듭실','예고'].includes(tag));
  if(chip.dataset.condition!==tag)chip.dataset.condition=tag;
  const small=chip.querySelector('small');const text=tag||`${Math.round(Math.max(0,v.hp)/v.maxHp*100)}%`;if(small&&small.textContent!==text)small.textContent=text;
 }
 // This HUD refresh owns the action hint; the per-frame charge label cannot overwrite a blocked-action reason.
 const fire=document.getElementById('fire');
 if(fire){
  const previous=b.lastShots?.[u.id]?.power,follow=b.phase==='flight'&&app.flightAction();
  const title=fire.disabled?(why==='이동·발사 가능'?'지금은 발사할 수 없습니다.':why):
    follow||(previous?'이전 발사 '+Math.round(previous*100)+'%':'누른 채 충전, 손을 떼어 발사');
  if(fire.dataset.tooltip!==title)fire.dataset.tooltip=title;
  const ids=(fire.getAttribute('aria-describedby')||'').split(/\s+/);
  if(!ids.includes('combat-action-reason'))fire.setAttribute('aria-describedby',[...ids,'combat-action-reason'].filter(Boolean).join(' '));
 }
}
function passivePresentation(u){
 const C=G.HONRO_CORE,r=u.ranks?.MP05||0,chain=u.swordChain||[];
 if(u.cls==='mage'&&r){
  const percent=u.jucheonReady?100:Math.max(0,Math.min(100,Math.round(100*(u.jucheon||0)/C.JUCHEON_THRESHOLD[r-1]))),description=u.jucheonReady?'주천완성':`주천 ${percent}%`;
  return {kind:'jucheon',label:'주천',description,html:`<span class="jucheon-state ${u.jucheonReady?'ready':''}" role="meter" aria-label="주천" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100" aria-valuetext="${description}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" class="track"/><circle cx="12" cy="12" r="9" pathLength="100" stroke-dasharray="${percent} 100"/></svg><span class="passive-full">${description}</span><span class="passive-short" aria-hidden="true">${u.jucheonReady?'완':`${percent}%`}</span></span>`};
 }
 if(u.cls==='knight'&&u.ranks?.SP04){
  const schools=[['sword','검술','검'],['rush','돌격','돌'],['blade','검기','기']],description=u.harmony?'합세 준비':`연세 · ${schools.filter(([id])=>chain.includes(id)).map(([,name])=>name).join(' · ')||'아직 연결 없음'}`;
  return {kind:'chain',label:u.harmony?'합세':'연세',description,html:`<span class="sword-chain" aria-label="${description}">${schools.map(([id,name,short])=>`<i class="${chain.includes(id)?'linked':''}" data-short="${short}">${name}</i>`).join('')}${u.harmony?'<b class="passive-full">합세</b>':''}</span>`};
 }
 return null;
}
function passives(app,u){
 const host=document.getElementById('combat-passives');if(!host)return;const trigger=document.getElementById('combat-status')?.querySelector('.status-trigger'),view=passivePresentation(u),sig=JSON.stringify([u.id,view]);if(host.dataset.sig===sig)return;host.dataset.sig=sig;
 host.hidden=!view;host.innerHTML=view?.html||'';
 if(trigger){if(view){trigger.dataset.passive=view.kind;trigger.dataset.passiveLabel=view.label;trigger.dataset.tooltip=view.description+' · 상태와 캐릭터 정보';}else{delete trigger.dataset.passive;delete trigger.dataset.passiveLabel;delete trigger.dataset.tooltip;}}
}
G.HonroCombatStatus={casts,softBind,warningDetail,entries,effects,reason,embedded,refresh,passives,passivePresentation};
})(globalThis);
