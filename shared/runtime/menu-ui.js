(function(G){'use strict';
const C=G.HONRO_CORE,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Local engraved insignia share a filled silhouette and fine inset cuts.
const marks={
 sound:'<path d="M4 12h6l7-6v20l-7-6H4Z"/><path d="M21 11a7 7 0 0 1 0 10m3-14a12 12 0 0 1 0 18" fill="none" stroke="currentColor" stroke-width="1.8"/>',
 play:'<path d="M16 3l9 5v12l-9 9-9-9V8Z"/><path class="cut" d="m16 9 4 4-4 8-4-8Z"/>',
 aim:'<circle cx="16" cy="16" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 2h2v10h-2Zm0 18h2v10h-2ZM2 15h10v2H2Zm18 0h10v2H20Z"/>',
 records:'<path d="M6 4h19v23H8a3 3 0 0 1-3-3V7a3 3 0 0 1 1-3Z"/><path class="cut" d="M10 9h11m-11 5h11m-11 5h8M8 23h17"/>',
 bow:'<path d="M23 3C17 2 14.5 5.5 16 9C17.5 12 11 12.5 10 16C11 19.5 17.5 20 16 23C14.5 26.5 17 30 23 29" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 3V29" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="m8.8 13.2 3.4.8v4l-3.4.8Z"/>',
 settings:'<path d="M10 3H18L22 7V29H10Z"/><path class="cut" d="M18 4V8H21M13 11l4-1-2 5 3 2-5 3 4 2-3 4"/>',
 retry:'<path d="M25 6v9H15l4-4c-9-4-14 4-9 10 2 3 6 3 10 1l3 3C12 33 1 23 5 13 7 7 14 4 22 8Z"/><path class="cut" d="M10 27 5 29M25 19l3 2"/>',
 rest:'<path d="M17 2c3 8-2 9 2 13l3-5c7 9 3 15-5 16-11 0-14-8-7-14-1 5 2 6 3 6 3-5-2-7 4-16ZM5 26l23 4 1-3-23-4Z"/><path d="m6 30 22-5-1-3-22 5Z"/>',
 frame:'<path d="M3 3h10v3H6v7H3ZM19 3h10v10h-3V6h-7ZM3 19h3v7h7v3H3ZM26 19h3v10H19v-3h7Z"/>'
};
const insignia=name=>`<svg class="menu-insignia" viewBox="0 0 32 32" aria-hidden="true">${marks[name]||marks.bow}</svg>`;
function fullscreen(){
 const active=!!G.document?.fullscreenElement;
 const available=active||!!(G.document?.fullscreenEnabled&&G.document.documentElement.requestFullscreen);
 return `<button type="button" class="fullscreen-setting" data-action="fullscreen" aria-pressed="${active}" ${available?'':'disabled'}><span>${insignia('frame')}전체화면</span><b data-fullscreen-label>${active?'나가기':available?'켜기':'지원 안 됨'}</b></button><p class="menu-status" data-fullscreen-status role="status">${available?'':'이 브라우저에서는 전체화면을 지원하지 않습니다.'}</p>`;
}
function header(title,back){return `<header class="menu-header">${back?`<button class="menu-back" data-action="${back}" aria-label="뒤로">‹</button>`:''}<h2 id="menu-title">${title}</h2><button class="menu-close" data-action="close" aria-label="닫기" data-tooltip="현재 창을 닫고 돌아갑니다." data-shortcut="Escape">×</button></header>`;}
function shell(app,title,body,{back,kind='settings-dialog',fixed=''}={}){app.open(`<div class="menu-fixed">${header(title,back)}${fixed}</div><div class="menu-body">${body}</div>`,kind);}
const settingMarks={sound:'sound',screen:'frame',play:'play',pace:'play',controls:'aim',camera:'frame',guidance:'records',practice:'bow',records:'records',debug:'settings'};
function row(page,title,description){return `<button class="menu-row menu-route" data-action="settings-page" data-id="${page}">${insignia(settingMarks[page])}<span><strong>${title}</strong><small>${description}</small></span><b aria-hidden="true">›</b></button>`;}
const group=(title,rows)=>`<section class="menu-group"><h3>${title}</h3>${rows}</section>`;
function toggle(key,title,value,id='setting-'+key){return `<div class="setting"><label for="${id}">${title}</label><input id="${id}" type="checkbox" data-setting="${key}" ${value?'checked':''}></div>`;}
function select(key,title,values,value){return `<div class="setting"><label for="setting-${key}">${title}</label><select id="setting-${key}" data-setting="${key}">${values.map(([k,n])=>`<option value="${k}" ${String(value)===String(k)?'selected':''}>${esc(n)}</option>`).join('')}</select></div>`;}
function volume(key,title,value,min=0,max=1){return `<div class="volume-setting"><label for="setting-${key}">${title}<output data-volume-for="${key}">${Math.round(value*100)}%</output></label><input type="range" id="setting-${key}" data-setting="${key}" min="${min}" max="${max}" step=".05" value="${value}"></div>`;}
const speedLabel=v=>'×'+(+v).toFixed(2).replace(/\.?0+$/,'');
// Discrete quarter steps over the supported ×1–×4 playback range.
function speed(key,title,value){const v=Math.min(4,Math.max(1,Math.round((+value||1)*4)/4));return `<div class="volume-setting speed-setting"><label for="setting-${key}">${title}<output data-speed-for="${key}">${speedLabel(v)}</output></label><input type="range" id="setting-${key}" data-setting="${key}" min="1" max="4" step=".25" value="${v}" aria-valuetext="${speedLabel(v)}"></div>`;}
G.document?.addEventListener('input',e=>{const el=e.target,out=el?.dataset?.setting&&el.closest('.speed-setting')?.querySelector('output');if(out){out.textContent=speedLabel(el.value);el.setAttribute('aria-valuetext',out.textContent);}});
function profileFailure(reason){return({'archive-verify':'지형 개편 전 원본의 저장 확인에 실패했습니다. 기존 기록을 유지합니다. 저장 공간을 확보한 뒤 다시 읽어 주세요.', 'archive-storage':'지형 개편 전 원본을 안전하게 보관하지 못했습니다. 기존 기록을 유지합니다. 저장소 권한·공간을 확인한 뒤 다시 읽어 주세요.',read:'저장소에서 기록을 읽지 못했습니다.',parse:'기록의 JSON을 읽지 못했습니다.',format:'혼로 기록 형식이 올바르지 않습니다.',version:'이 기록 버전은 지원하지 않습니다.',migration:'기록 이관을 마치지 못했습니다.',write:'기록을 저장하지 못했습니다. 기존 기록은 유지됩니다.',absent:'저장된 기록이 없습니다. 새 여정은 확인 후 시작해 주세요.',embedded:'Playtest에서는 일반 기록을 교체하지 않습니다.'})[reason]||'기록을 복구하지 못했습니다. 기존 기록은 유지됩니다.';}
function recoveryBody(app){const state=app.profileStore.state;return `<p role="status">${profileFailure(state.reason)} 저장과 일반 여정 진입을 잠갔습니다.</p><p class="menu-note">원본은 덮어쓰지 않습니다. 설정 변경은 이번 화면에만 적용됩니다.</p><button class="menu-row" data-action="profile-retry">다시 읽기</button><button class="menu-row" data-action="profile-original" ${state.hasOriginal?'':'disabled'}>읽어둔 원본 그대로 내보내기</button>${state.hasOriginal?'':'<p class="menu-note">원본을 읽지 못해 내보낼 수 없습니다.</p>'}`;}
function archiveBody(app){const a=app.profileStore.archives?.();if(!a?.ok)return a?.reason?'<p class="menu-note">지형 개편 전 보관함을 읽지 못했습니다. 저장소 권한을 확인해 주세요.</p>':'';if(!a.items.length)return '';return '<h3>지형 개편 전 원본</h3><p class="menu-note">이 브라우저에 원본 그대로 보관했습니다. 새 지형에서 이전 전투를 자동 복원하지 않습니다. 브라우저 데이터 삭제 시 사라지므로 파일도 보관해 주세요.</p>'+a.items.map((a,i)=>{const m=a.metadata;return '<button class="menu-row" data-action="profile-map-archive" data-id="'+esc(a.key)+'">개편 전 원본 '+(i+1)+' JSON 내보내기<small>'+(m?esc(m.stage)+'장 · 지도 버전 '+esc(m.fromRevision??'미기록')+' → '+esc(m.toRevision):'이전 기록')+'</small></button>';}).join('')+'<p class="menu-note">다운로드 시작은 파일 보관 완료를 뜻하지 않습니다. 파일을 직접 확인해 주세요.</p>';}
function recovery(app){shell(app,'기록 복구·관리',recoveryBody(app)+archiveBody(app)+'<button class="menu-row" data-action="import">기존 기록 파일 가져오기</button><hr><button class="menu-row danger" data-action="newgame">새 여정 시작</button>',{kind:'profile-recovery'});}
function controlSettings(s){
 const {controlRanges}=G.HonroProfileStore;
 return volume('aimTurnScale','조준 회전 속도',s.aimTurnScale??1,...controlRanges.aimTurnScale)
  +volume('chargeRateScale','발사 충전 속도',s.chargeRateScale??1,...controlRanges.chargeRateScale)
  +'<button class="menu-row" data-action="settings-control-reset">조준·충전 속도 기본값</button>';
}
function fieldDiagnostics(app,s){
 if(!(app.scene?.world3d??G.HonroTopview?.world3d))return toggle('debugTerrainOutline','지형 윤곽선 표시',s.debugTerrainOutline===true,'terrain-outline-setting');
 return toggle('debugWorldHitboxes','캐릭터 공격 피격체',s.debugWorldHitboxes===true)
  +toggle('debugWorldCollision','지형·오브젝트 충돌체',s.debugWorldCollision===true)
  +toggle('debugWorldImpact','예상·실제 착점 및 피해 범위',s.debugWorldImpact===true);
}
function settings(app,page='root'){
 if(!app.modalKind?.startsWith('settings'))app.settingsEntry=app.screen==='battle'?'pause':app.screen;
 if(app.practiceProfile&&['records','debug'].includes(page))page='root';
 app.settingsPage=page;const s=app.profile.settings;let title='설정',body='';
 if(page==='root')body=row('play','플레이','난이도 · 전투 속도 · 조작')+row('screen','화면','방향 · 미니맵')+row('sound','소리','효과음 · 배경음악 · 진동')+(app.practiceProfile
  ?'<p class="menu-note">허공터 설정은 이번 수련에만 적용합니다.</p>'
  :row('records','기록·관리','저장 파일 · 새 여정 · 디버그')+(app.profileStore.locked?'<p class="menu-note">기록 복구 전에는 설정을 저장하지 않습니다.</p>':''));
 if(page==='sound'){title='소리';body=group('효과음',toggle('sound','효과음 켜기',s.sound)+volume('volume','효과음 음량',s.volume??.55)+'<button data-action="sound-test">효과음 들어보기</button>')+group('배경음악',toggle('music','배경음악 켜기',s.music!==false)+volume('musicVolume','배경음악 음량',s.musicVolume??.65))+group('진동',toggle('haptics','타격 진동',s.haptics!==false)+'<p class="menu-note">진동을 지원하는 기기에서 적용됩니다.</p>');}
 if(page==='screen'){title='화면';body=group('화면 모드',select('orientation','화면 방향',[['auto','자동'],['landscape','가로'],['portrait','세로']],s.orientation||'auto')+'<p class="menu-note">방향 잠금은 기기와 브라우저의 지원 범위에서 적용됩니다.</p>')+group('전장 표시',toggle('minimapVisible','미니맵 표시',s.minimapVisible!==false,'minimap-setting'));}
 if(page==='play'){title='플레이';body=row('pace','전투 규칙','난이도 · 아군과 적군의 행동 속도')+(G.HonroTopview
  ?row('controls','조작','조작 방식 · 조준과 충전 감도')+row('camera','전투 시점','어깨 위치 · 투사체 추적'):'')
  +(app.practiceProfile?row('practice','허공터 표시','피격체 · 충돌체 · 착점'):G.HonroTopview?.ui3b?row('guidance','조작 안내','상황별 안내 · 다시 배우기'):'')
  +(app.engine?'<button class="menu-row" data-action="settings-help">현재 목표와 조작 보기 <b>›</b></button>':'');}
 if(page==='pace'){title='전투 규칙';body=group('난이도',select('difficulty','전투 난이도',Object.entries(C.DIFFICULTIES).map(([k,v])=>[k,v.name]),s.difficulty)+'<p class="menu-note">현재 전투에도 바로 적용됩니다.</p>')+group('행동 속도',speed('playerSpeed','아군',s.playerSpeed)+speed('speed','적군',s.speed));}
 if(page==='controls'){title='조작';body=group('입력 감도',controlSettings(s));}
 if(page==='camera')title='전투 시점';
 if(page==='guidance')title='조작 안내';
 if(page==='practice'&&app.practiceProfile){title='허공터 표시';body=group('검수 표시',fieldDiagnostics(app,s));}
 if(page==='records'){title='기록·관리';body=(app.profileStore.locked?recoveryBody(app):'')+archiveBody(app)+'<h3>기록 파일</h3><button class="menu-row" data-action="export">JSON 기록 내보내기</button>'+(app.debugMode?'':'<button class="menu-row" data-action="import">JSON 기록 가져오기</button>')+'<hr><h3>주의해서 사용하세요</h3>'+(app.debugMode?'':'<button class="menu-row danger" data-action="newgame">새 여정 시작</button>')+(G.HONRO_EMBEDDED?'':row('debug','검수 모드','일반 기록과 분리된 검수 여정'));}
 if(page==='debug'){if(app.profileStore.locked)return recovery(app);if(G.HONRO_EMBEDDED)return settings(app,'records');title='디버그';body=group('여정 전환',toggle('debugMode','디버그 모드',app.debugMode,'debug-mode-setting')+'<p class="menu-note">1장 처음부터 또는 여정첩의 장소를 선택할 수 있습니다. 디버그 진행과 장착은 이 브라우저의 별도 기록에 저장됩니다. 기록 파일 내보내기에는 일반 기록이 담깁니다.</p>')+(app.debugMode?group('검수 표시',fieldDiagnostics(app,s)):'') +(app.debugMode&&app.screen==='title'&&G.HonroTopview?.cteCampaign&&!G.HonroSplitCampaign.locked(app.profile)
  ?group('타이틀에서 시작','<button class="menu-row" data-action="debug-opening">1장 처음부터</button><button class="menu-row" data-action="training">허공터</button>'):'')+(G.HonroActEndings?.debugControls(app)||'');}
 if(page==='debug'&&G.HonroTopview?.mapEditorUrl)body+=group('지도 제작',`<a class="menu-row" href="${esc(G.HonroTopview.mapEditorUrl)}" target="_blank" rel="noopener">맵에디터 열기 ↗</a><p class="menu-note">새 탭에서 편집합니다. 파일 → 1막 지도 열기로 시작하고 F5로 전투를 시험하세요. 저장은 파일로 보존하며 공개 게임에 자동 반영되지 않습니다.</p>`);
 if(page==='debug'&&G.HonroTopview?.faceEditorUrl)body+=group('인물 제작',`<a class="menu-row" href="${esc(G.HonroTopview.faceEditorUrl)}" target="_blank" rel="noopener">캐릭터 에디터 열기 ↗</a>`);
 shell(app,title,body,{back:page==='root'?null:'settings-back',fixed:page==='root'?fullscreen():''});
}
function pause(app){const practice=app.practiceProfile,hub=app.practiceHub;
 const journey=G.HonroRestJourney?.hubEnabled(),direct=journey&&!practice&&!G.HonroRestJourney.canSuspend(app.profile,app.engine?.b);
 const exit=practice?(hub?['practice-return','rest','휴식터로 돌아가기']:['title','rest','타이틀로 돌아가기'])
  :direct?['title','rest','저장하고 타이틀로']:['rest','rest',G.HonroAct6Journey?.debugBattle?.(app)?'여정첩으로':'휴식터로 가기'];
 shell(app,'잠시 머무르기',`<div class="pause-seal" aria-hidden="true"><span></span>${insignia('bow')}<span></span></div><div class="pause-menu">${[['close','bow','계속하기'],['settings','settings','설정'],['retry-menu','retry','다시 걷기'],exit].map(([action,mark,label],i)=>`<button class="${i===0?'primary':''}" data-action="${action}">${insignia(mark)}<span><strong>${label}</strong></span><i aria-hidden="true">◆</i></button>`).join('')}</div>`,{kind:'pause-dialog',fixed:fullscreen()});}
function retry(app){const b=app.engine?.b,segment=G.HonroStakeCrossing.active(b)&&(G.HonroStakeCrossing.current(b)||G.HonroStakeCrossing.flexible(b));shell(app,'다시 걷기',(segment?'<button class="menu-row" data-action="retry-confirm" data-id="segment">현재 구간 다시 걷기</button>':'')+'<button class="menu-row" data-action="retry-confirm" data-id="battle">전투 처음부터</button><p class="menu-note">성장 기록은 유지됩니다. 다시 걸을 구간을 선택하세요.</p>',{back:'pause',kind:'pause-retry'});}
function confirm(app,type,returnTo){const from=returnTo??(app.modalKind==='profile-recovery'?'profile-recovery':type==='import'||type==='newgame'||type==='recover'?'settings-records':'retry-menu');app.menuConfirmation={type,from};const title={recover:'다시 읽은 기록을 가져올까요?',import:'기록을 교체할까요?',newgame:'새 여정을 시작할까요?',segment:'현재 구간을 다시 걸을까요?',battle:'전투를 처음부터 걸을까요?'}[type];const detail={recover:'다시 읽은 기록은 정상입니다. 확인하면 이 기록을 저장하고 여정을 엽니다. 취소하면 잠금과 원본을 유지합니다.',import:'파일을 선택해 가져오면 현재 기록 전체를 교체합니다. 취소하거나 파일을 읽지 못하면 현재 기록을 유지합니다.',newgame:'현재 여정과 성장·완료 기록을 모두 지웁니다.',segment:'현재 구간의 출발 체크포인트와 자원으로 돌아갑니다.',battle:'진행 중인 전투를 초기화합니다. 성장과 완료 기록은 유지됩니다.'}[type];shell(app,title,`<p>${detail}</p><div class="actions"><button data-action="menu-cancel">취소</button><button class="${type==='newgame'?'danger':'primary'}" data-action="menu-confirm">${type==='import'?'파일 선택':type==='newgame'?'기록 지우고 시작':'계속'}</button></div>`,{back:'menu-cancel',kind:'menu-confirm'});}
function back(app){if(app.modalKind==='settings-dialog'){if(!app.settingsPage||app.settingsPage==='root')return closeSettings(app);const parent={debug:'records',pace:'play',controls:'play',camera:'play',guidance:'play',practice:'play'}[app.settingsPage]||'root';const child=app.settingsPage;settings(app,parent);app.modal.querySelector(`[data-action="settings-page"][data-id="${child}"]`)?.focus({preventScroll:true});return;}if(app.modalKind==='settings-help')return settings(app,'play');if(app.modalKind==='pause-retry')return app.pause();if(app.modalKind==='menu-confirm')return cancel(app);return false;}
function closeSettings(app){if(app.settingsEntry==='pause'&&app.screen==='battle')return app.pause();app.close();}
function cancel(app){const pending=app.menuConfirmation;app.menuConfirmation=null;app.profileStore.cancelRetry();if(pending?.from==='title')return app.close();if(pending?.from==='profile-recovery')return recovery(app);if(pending?.from==='retry-menu')return retry(app);settings(app,'records');}
G.HonroMenuUI={profileFailure,recovery,fullscreen,header,shell,settings,pause,retry,confirm,back,closeSettings,cancel};
})(globalThis);
