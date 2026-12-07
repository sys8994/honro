import {active as maintenanceActive, handleMaintenance, maintenanceKey, renderMaintenance, skillTile, tickMaintenance} from './maintenance.mjs';
import {captureRestProfile} from './rest-view-owner.mjs';

const G=globalThis;
const byId=id=>document.getElementById(id);
const mediaTouch=matchMedia('(any-pointer: coarse)');
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const hintKey='honro-topview-context-hints-v1';
const moveKeys=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD']);
const phrases={
  move:['방향키 또는 우클릭으로 이동','왼쪽 패드를 밀어 이동'],
  aim:['Z로 조준하고 지점을 클릭','조준을 누른 뒤 패드를 밀어 조준'],
  fire:['이동 중 Space로 점프 · 조준 중 Space를 누르고 놓아 발사','이동 중 점프 버튼 · 조준 중 충전륜을 누르고 떼어 발사'],
  camera:['Ctrl을 누른 채 드래그하여 시점 회전','두 손가락을 움직여 시점 회전'],
  interact:['가까이에서 E를 눌러 상호작용','가까이에서 표시된 행동을 누르기'],
  camp:['모닥불에서 동행의 기예와 장비를 준비','모닥불에서 동행의 기예와 장비를 준비']
};
const aim3dPhrases={
  aim:['Z로 조준 · 드래그나 방향키로 방향과 고도 조절','조준을 누르고 패드를 좌우·상하로 밀어 조준'],
  camera:['V로 전술·포격 시점 전환 · Ctrl+드래그로 회전','시점 버튼으로 전환 · 두 손가락으로 회전']
};
const aim3dHelp=`<section><h3>이동과 조준</h3><p>이동 모드에서는 WASD·방향키·우클릭 또는 왼쪽 패드로 걷습니다. 전장의 적을 누르면 정보가 열리고, 행동할 수 있는 동행을 누르면 교대합니다.</p><p>Z나 조준 버튼으로 조준과 이동을 오갑니다. 조준 중에는 좌우로 방위를 돌리고 상하로 고도각을 조절합니다. PC에서는 좌드래그나 WASD·방향키, 터치에서는 왼쪽 패드를 사용하세요. 전술 시점에서 지점을 클릭하면 방위만 맞춥니다. Shift를 누른 동안에도 제자리에서 조준할 수 있습니다. 고도각을 누르면 기예의 기본값으로 돌아갑니다.</p></section>
<section><h3>사격과 엄호</h3><p>이동 중에는 Space로 점프합니다. 조준 중에는 충전륜이나 Space를 누른 채 각도를 맞추고 놓으면 발사합니다. 바위나 동행이 먼저 맞는지 예상 궤적을 확인하세요. F는 수비, 1–4는 기예 선택, E는 가까운 목표와 상호작용입니다.</p><p>설정의 플레이 메뉴에서 마우스 직접 조준(FPS)을 선택할 수 있습니다. 후방 조준에서 마우스로 겨누고 좌버튼을 눌러 충전한 뒤 놓아 발사합니다. 화면을 클릭해 포인터를 다시 잠글 수 있습니다. Z나 Esc로 충전을 취소하고 잠금을 풉니다.</p></section>
<section><h3>전술·포격 시점</h3><p>V나 시점 버튼으로 전환합니다. Ctrl+좌드래그나 두 손가락으로 시점을 돌리고, 휠이나 두 손가락 간격으로 확대·축소합니다. ↶로 시점을 정렬하고, 미니맵이나 동행 초상으로 전장을 살핍니다.</p><p>설정의 플레이 메뉴에서 후방 발사 후 전술 추적과 투사체 동행을 고르고, 자동 시점 전환과 조준·충전 속도를 조절할 수 있습니다.</p></section>`;
function loadHints(key){
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    return {key,on:saved?.on!==false,relearn:saved?.relearn===true,done:new Set(Array.isArray(saved?.done)?saved.done:[])};
  }catch{return {key,on:true,relearn:false,done:new Set()};}
}
function storeHints(hints){
  try{localStorage.setItem(hints.key,JSON.stringify({on:hints.on,relearn:hints.relearn,done:[...hints.done]}));}catch{}
}
function complete(hints,id){
  if(hints.done.has(id))return;
  hints.done.add(id);storeHints(hints);
}
function attr(node,key,value){
  const next=String(value);
  if(node.getAttribute(key)!==next)node.setAttribute(key,next);
}
function text(node,value){if(node.textContent!==value)node.textContent=value;}
function section(className){
  const node=document.createElement('div');node.className=className;return node;
}
function registerAim3d(app,battle,footer){
  const scene=app.scene,stick=byId('joystick');
  const view=document.createElement('button');
  view.type='button';view.id='aim3d-view';view.className='icon aim3d-view';
  view.setAttribute('aria-keyshortcuts','V');view.dataset.shortcut='V';
  view.onclick=()=>scene.toggleAim3dView();
  battle.querySelector('.battle-head').append(view);
  const angle=document.createElement('button');
  angle.type='button';angle.className='aim3d-elevation';angle.hidden=true;
  angle.onclick=()=>scene.resetAim3dElevation();
  const value=document.createElement('strong'),range=document.createElement('small');
  angle.append(value,range);footer.append(angle);
  const charge=section('aim3d-charge'),chargeTrack=document.createElement('span'),chargeFull=document.createElement('small');
  charge.hidden=true;
  charge.setAttribute('role','meter');charge.setAttribute('aria-label','발사 충전');
  charge.setAttribute('aria-valuemin','0');charge.setAttribute('aria-valuemax','100');
  chargeFull.setAttribute('aria-hidden','true');chargeFull.textContent='100%';
  charge.append(chargeTrack,chargeFull);
  scene.canvas.parentElement.append(charge);
  const fpsHint=section('aim3d-fps-hint');
  fpsHint.hidden=true;fpsHint.textContent='마우스 조준 · 좌클릭 충전/발사 · Z/Esc 해제 · V 시점';
  footer.append(fpsHint);
  attr(battle,'data-aim3d',true);
  attr(scene.canvas,'aria-label','전장. 왼쪽 패드로 이동하거나 조준하고, 오른쪽 충전륜을 누른 뒤 떼어 발사합니다.');
  return {view,angle,value,range,stick,stickLabel:stick.querySelector('.stick-mode'),charge,fpsHint};
}
function degrees(value){
  const n=Math.round(value);
  return (n>0?'+':n<0?'−':'')+Math.abs(n)+'°';
}
function renderAim3dHud(app){
  const ui=app.ui1?.aim3d;
  if(!ui)return;
  const scene=app.scene,state=scene?.aim3dHud?.();
  if(!state)return;
  const {view,angle,value,range,stick,stickLabel,charge,fpsHint}=ui;
  const artillery=state.view==='artillery'&&!state.fallback;
  fpsHint.hidden=!scene.fpsAimLocked||!state.aiming;
  const snapshot=app.spatialCharge;
  const charging=app.charging&&state.aiming&&scene.artilleryVisible&&snapshot?.rendered;
  charge.hidden=!charging;
  if(charging){
    const percent=Math.round(snapshot.power*100);
    if(charge.dataset.power!==String(percent)){
      charge.style.setProperty('--aim3d-charge-power',percent+'%');
      attr(charge,'aria-valuenow',percent);attr(charge,'data-power',percent);
    }
    attr(charge,'data-full',snapshot.power>=1);
  }
  const viewName=artillery?'포격':'전술';
  text(view,state.fallback?'전술\n가림':viewName);
  attr(view,'aria-pressed',artillery);
  attr(view,'aria-label',state.fallback?'포격 시야가 가려져 전술 시점 표시 중. 시점 전환':`${viewName} 시점. 시점 전환`);
  attr(view,'data-tooltip',state.fallback?'시야가 가려져 전술 시점 표시 중':'전술·포격 시점 전환');
  view.disabled=state.canToggle===false;
  const showAngle=state.aiming&&Number.isFinite(state.elevation)&&!!state.range;
  angle.hidden=!showAngle;
  attr(app.ui1.battle,'data-aim3d-elevation',showAngle);
  const fixed=showAngle&&state.range[0]===state.range[1];
  if(stickLabel)text(stickLabel,state.aiming?(showAngle&&!fixed?'조준 ↔↕':'조준 ↔'):'이동');
  attr(stick,'aria-label',state.aiming?(showAngle&&!fixed?'조준 패드. 좌우로 방위, 상하로 고도각 조절':'조준 패드. 좌우로 방위 조절'):'이동 패드');
  if(!showAngle)return;
  const current=`고도 ${degrees(state.elevation)}`;
  const limit=fixed?'고정':`${degrees(state.range[0])}~${degrees(state.range[1])}`;
  text(value,current);text(range,fixed?limit:`${limit} ↺`);
  attr(angle,'aria-label',fixed?`${current} 고정`:`${current}. 범위 ${limit}. 기본 고도각으로 복원`);
  attr(angle,'data-tooltip',fixed?'이 기예의 고도각은 고정입니다.':'누르면 이 기예의 기본 고도각으로 돌아갑니다.');
  angle.disabled=fixed;
}
function controlRegister(app,footer){
  const party=byId('hero-switches'),fire=byId('fire');
  const guide=section('ui1-hint');guide.setAttribute('role','status');guide.hidden=true;
  footer.append(guide);
  const battle=footer.closest('.battle');
  const scene=app.scene;
  const observer=new ResizeObserver(()=>{
    battle.style.setProperty('--ui-deck',footer.offsetHeight+'px');
    const deck=footer.getBoundingClientRect(),canvas=scene.canvas.getBoundingClientRect();
    scene.uiMarkerBounds={left:deck.left-canvas.left,right:deck.right-canvas.left,top:deck.top-canvas.top};
  });
  observer.observe(footer);observer.observe(scene.canvas);app.ui1Observer?.disconnect();app.ui1Observer=observer;
  return {battle,footer,guide,party,fire,aim3d:scene.aim3dHud&&registerAim3d(app,battle,footer)};
}
function renderActor(app,ui){
  const e=app.engine,b=e.b,players=b.units.filter(u=>u.side===0&&!u.summoned);
  const u=(e.active?.side===0&&!e.active.summoned?e.active:null)||players.find(v=>v.id===ui.actorId&&!v.dead)||players.find(v=>!v.dead)||players[0];
  if(!u)return;
  ui.actorId=u.id;
  for(const chip of ui.party.children){
    const ally=e.unit(chip.dataset.id);if(!ally)continue;
    const hp=Math.max(0,ally.hp)/ally.maxHp*100;
    const selected=ally.id===u.id,mode=ally.dead?'dead':ally.acted?'acted':'ready';
    attr(chip,'aria-pressed',selected);
    attr(chip,'data-ui-status',mode);
    chip.style.setProperty('--ui-party-hp',Math.round(hp)+'%');
    attr(chip,'aria-label',G.HONRO_CONTENT.hero[ally.cls].name+' · 체력 '+Math.round(hp)+'%'+(mode==='dead'?' · 전투불능':mode==='acted'?' · 행동 완료':''));
  }
  const phase=b.phase;
  attr(ui.battle,'data-ui-phase',app.dialogue?'story':app.done?'result':app.charging?'charge':
    ['flight','review'].includes(phase)?'resolve':b.side!==0||['enemy','ally','summon'].includes(phase)?'enemy':app.scene.aimMode?.()?'aim':'move');
  if(!ui.battle.hasAttribute('data-ui-cinematic'))ui.footer.inert=!!app.dialogue;
}
function showHint(host,id,hints,aim3d){
  const line=id&&hints.on&&!hints.done.has(id)?(aim3d&&aim3dPhrases[id]||phrases[id]):null;
  host.hidden=!line;
  if(line&&host.dataset.hint!==id){
    host.dataset.hint=id;
    const key=document.createElement('span'),finger=document.createElement('span');
    key.textContent=line[0];finger.textContent=line[1];host.replaceChildren(key,finger);
  }
}
function resetHintProgress(ui,b){
  ui.hintOffer=null;
  ui.moveStart=null;
  ui.aimRequested=false;
  ui.shotStart=b?.shots||0;
  ui.interaction=null;
}
function noteMovement(app){
  if(!app.ui1||!app.canInput()||app.scene.aimMode?.())return;
  const u=app.engine.active;
  if(u&&app.ui1.moveStart?.id!==u.id)app.ui1.moveStart={id:u.id,stride:u.tvStride||0};
}
function noteAim(app){
  if(app.ui1&&app.canInput()&&!app.scene.aimMode?.())app.ui1.aimRequested=true;
}
function noteInteraction(app,id){
  if(!app.ui1||!app.canInput())return;
  const current=G.HonroInteractions.nearest(app);
  if(current&&!current.collected&&(!id||id===current.id))app.ui1.interaction=current;
}
// Loaded before the native window input listener, which consumes movement and aim keys.
window.addEventListener('keydown',event=>{
  const app=G.HonroApp;
  if(!app?.ui1||event.repeat||event.ctrlKey||event.metaKey||event.altKey||
    event.target.closest?.('input,textarea,select,[contenteditable]'))return;
  if(!event.shiftKey&&moveKeys.has(event.code))noteMovement(app);
  if(['KeyZ','ShiftLeft','ShiftRight'].includes(event.code))noteAim(app);
  if(event.code==='KeyE')noteInteraction(app);
},{capture:true});
function contextual(app,ui,hints){
  const e=app.engine,b=e.b;
  if(!hints.on||!hints.relearn&&(b.honroStage!==1||app.training||app.profile.cleared[1]&&!app.debugMode)){ui.guide.hidden=true;return;}
  const travelled=ui.moveStart;
  if(travelled&&e.unit(travelled.id)?.tvStride>travelled.stride+2)complete(hints,'move');
  const fired=b.shots>(hints.relearn?ui.shotStart:0);
  if(fired||ui.aimRequested&&app.scene.aimMode?.())complete(hints,'aim');
  if(fired)complete(hints,'fire');
  if(ui.interaction?.collected)complete(hints,'interact');
  if(!app.canInput()||app.charging||app.scene.fpsAimLocked){ui.guide.hidden=true;return;}
  const interact=byId('context-interact')?.querySelector('button:not(:disabled)');
  const pending=interact&&!hints.done.has('interact')?'interact':['move','aim','fire','camera'].find(id=>!hints.done.has(id));
  // A hint is offered initially and once more after a later turn. The setting explicitly rearms it.
  if(ui.hintOffer?.id!==pending)ui.hintOffer={id:pending,first:b.round,time:performance.now()};
  const offer=ui.hintOffer;
  if(b.round>offer.first&&offer.last===undefined){offer.last=b.round;offer.time=performance.now();}
  const active=interact&&pending==='interact'||performance.now()-offer.time<12000;
  showHint(ui.guide,active?pending:null,hints,!!ui.aim3d);
}
function mountAim3dSettings(app){
  if(app.modalKind!=='settings-dialog'||!['camera','controls'].includes(app.settingsPage))return;
  const body=app.modal.querySelector('.menu-body');
  if(!body||body.querySelector('#aim3d-auto-view, #aim3d-pc-aim'))return;
  const area=document.createElement('section'),settings=app.profile.settings;
  area.className='menu-group';
  if(app.settingsPage==='controls'){
    area.innerHTML='<h3>마우스</h3><div class="setting"><label for="aim3d-pc-aim">PC 조준 방식</label><select id="aim3d-pc-aim"><option value="drag">드래그</option><option value="fps">마우스 직접 조준</option></select></div>';
    const pc=area.querySelector('select');
    pc.value=settings.aim3dPcAim==='fps'?'fps':'drag';
    pc.onchange=()=>app.setViewPreference('aim3dPcAim',pc.value);
    body.prepend(area);
    return;
  }
  area.innerHTML=`<div class="setting"><label for="aim3d-auto-view">이동·조준 시점 자동 전환</label><input id="aim3d-auto-view" type="checkbox"></div>
    <div class="setting"><span id="aim3d-shoulder-label">포격 카메라 위치</span><div class="aim3d-shoulder" role="group" aria-labelledby="aim3d-shoulder-label">
      <button type="button" value="left">왼쪽</button><button type="button" value="right">오른쪽</button>
    </div></div>
    <div class="setting"><label for="aim3d-flight-camera">발사 카메라</label><select id="aim3d-flight-camera"><option value="tactical">전술 추적</option><option value="chase">투사체 동행</option></select></div>`;
  const toggle=area.querySelector('#aim3d-auto-view');
  toggle.checked=settings.aim3dAutoView!==false;
  toggle.onchange=()=>app.setViewPreference('aim3dAutoView',toggle.checked);
  const shoulders=area.querySelectorAll('.aim3d-shoulder button');
  const showShoulder=()=>{
    const active=settings.aim3dShoulder==='left'?'left':'right';
    for(const button of shoulders)attr(button,'aria-pressed',button.value===active);
  };
  for(const button of shoulders)button.onclick=()=>{
    app.setViewPreference('aim3dShoulder',button.value);
    showShoulder();
  };
  showShoulder();
  const flight=area.querySelector('#aim3d-flight-camera');
  flight.value=settings.aim3dFlightCamera==='chase'?'chase':'tactical';
  flight.onchange=()=>app.setViewPreference('aim3dFlightCamera',flight.value);
  body.append(area);
}
function mountGuideSettings(app,hints){
  if(app.modalKind!=='settings-dialog'||app.settingsPage!=='guidance'||app.practiceProfile)return;
  const root=app.modal.querySelector('.menu-body');
  if(!root||root.querySelector('[data-ui1-hints]'))return;
  const area=document.createElement('section');
  area.className='menu-group';
  area.innerHTML='<div class="setting"><label for="ui1-hints">상황별 조작 안내</label><input id="ui1-hints" type="checkbox" data-ui1-hints></div><button type="button" class="menu-row" data-ui1-reset>조작 안내 다시 배우기 <b aria-hidden="true">↺</b></button>';
  root.append(area);
  const toggle=area.querySelector('input');toggle.checked=hints.on;
  toggle.onchange=()=>{hints.on=toggle.checked;storeHints(hints);};
  area.querySelector('button').onclick=()=>{
    hints.on=true;hints.relearn=true;hints.done.clear();storeHints(hints);toggle.checked=true;
    if(app.ui1)resetHintProgress(app.ui1,app.engine?.b);
    app.notify('조작 안내를 다시 표시합니다.');
  };
}

function dressModal(app){
  if(app.modalKind!=='training-dialog'||app.modal.querySelector('.maintenance-training-dialog'))return;
  const modal=app.modal,heading=modal.querySelector('#training-title');
  if(heading)heading.textContent='허공터';
  modal.querySelector('.training-heading p')?.remove();
  const detail=modal.querySelector('.training-detail');
  const headingDetail=detail?.querySelector('h3');
  if(!headingDetail)return;
  headingDetail.tabIndex=-1;
  const jump=document.createElement('button');jump.type='button';jump.className='ui1-training-detail-jump';
  jump.textContent=headingDetail.textContent+' · 경지와 효과 보기';
  jump.onclick=()=>{detail.scrollIntoView({block:'start'});headingDetail.focus({preventScroll:true});};
  modal.querySelector('.training-library')?.append(jump);
}

function dressCamp(app,expanded){
  const stats=app.root.querySelector('.hero-summary .stat-row');
  if(!stats||stats.closest('.ui1-camp-stats'))return;
  const details=document.createElement('details'),summary=document.createElement('summary');
  details.className='ui1-camp-stats';details.open=expanded??!matchMedia('(max-width:700px)').matches;
  summary.textContent='동행 능력치';stats.before(details);details.append(summary,stats);
}

function restStage(app){
  return Number(G.HonroRestJourney.restNext(app)?.stageId??app.profile.lastStage??1);
}
const hasMapRest=app=>G.HonroRestJourney.hasRest(restStage(app))&&!!G.HonroTopview?.campaignRests?.[restStage(app)];

const openingRests=new WeakMap();

function newRest(stage,cast){
  const view=section('ui2-rest-view'),status=section('ui2-rest-status');
  status.setAttribute('role','status');status.hidden=true;view.append(status);
  return {view,status,renderer:null,mode:'rest',parent:null,controls:null,stage,cast};
}

function cancelOpeningRest(app,profile){
  const rest=openingRests.get(app);
  if(!rest||rest.profile!==profile)return;
  openingRests.delete(app);
  rest.cancelled=true;
  rest.renderer?.dispose();
}

function prepareOpeningRest(app,profile){
  const prior=openingRests.get(app);
  if(prior)cancelOpeningRest(app,prior.profile);
  // Both prologue routes lead to the authored chapter 01 encounter, whose
  // tavern cast is Seolo. The mounted rest verifies its actual roster below.
  const rest=Object.assign(newRest(1,'archer'),{profile,ownsProfile:captureRestProfile(app)});
  openingRests.set(app,rest);
  performance.mark('honro-tavern-prewarm-start');
  const size={width:app.root.clientWidth,height:app.root.clientHeight,dpr:devicePixelRatio};
  rest.pending=import('./ui2-rest.mjs')
    .then(module=>module.buildRestView(app,rest,{size,isCurrent:()=>!rest.cancelled&&rest.ownsProfile()}))
    .then(renderer=>{
      if(!renderer)return null;
      if(rest.cancelled){renderer.dispose();return null;}
      performance.mark('honro-tavern-prewarm-ready');
      if(!rest.parent)rest.renderer=renderer;
      return renderer;
    }).catch(error=>{
      if(!rest.cancelled)console.warn('Tavern prewarm',error);
      return null; // mountRest can still use its normal load and retry path.
    });
}

function finishOpeningRest(app,profile){
  const rest=openingRests.get(app);
  if(rest?.profile!==profile)return;
  rest.finished=true;
  performance.mark('honro-opening-finish');
}

function mountRest(app,screen){
  const previous=screen.querySelector('.rest-landscape'),old=previous?.querySelector('.rest-world');
  if(!old||!hasMapRest(app))return false;
  G.HonroRestJourney.stopMotion(app);
  // The native panorama owns pan and pinch on its former display node.
  const landscape=previous.cloneNode(false);
  landscape.removeAttribute('style');landscape.append(...previous.childNodes);previous.replaceWith(landscape);
  screen.classList.add('ui2-rest');
  const prepare=!!G.HonroMaintenance;
  const people=new Map(),talks=new Map(),targets=section('ui2-rest-targets');
  const fire=prepare?null:old.querySelector('.rest-fire');
  const actions=G.HonroRestJourney.hubEnabled()&&landscape.querySelector('.rest-actions');
  const objects=new Map();
  function activateObjects(){
    if(!actions||objects.size||!actions.isConnected)return;
    const focused=actions.contains(document.activeElement)&&document.activeElement;
    for(const [role,selector] of [
      [G.HonroRestJourney.restPolicy(app)?.journalRole??'campfire','[data-action="journey-book"]'],['practice','[data-action="training"]'],
      ['departure','[data-action="rest-departure"], [data-action="continue"], [data-action="journey-enter"], .rest-next:disabled'],
    ]){
      const buttons=[...actions.querySelectorAll(selector)];
      if(!buttons.length)continue;
      const object=section('rest-world-object');object.dataset.restObject=role;
      for(const button of buttons){
        button.querySelector('svg')?.remove();
        const label=document.createElement('span');label.append(...button.childNodes);button.append(label);
        button.removeAttribute('class');
        if(button.dataset.action==='continue')button.classList.add('rest-resume');
        object.append(button);
        for(const event of ['pointerenter','pointerleave','focus','blur'])
          button.addEventListener(event,()=>app.ui2Rest?.renderer?.refresh());
      }
      targets.append(object);objects.set(role,object);
    }
    actions.remove();
    if(focused)focused.focus({preventScroll:true});
  }
  if(fire){fire.removeAttribute('style');targets.append(fire);}
  const response=section('ui2-rest-response');response.hidden=true;response.setAttribute('role','status');
  for(const button of old.querySelectorAll('.rest-person')){
    const cls=button.dataset.class;
    button.removeAttribute('style');button.querySelector('canvas')?.remove();
    if(prepare){
      const unread=button.querySelector('.rest-person-label i');
      if(!button.disabled){
        const talk=document.createElement('button');
        talk.type='button';
        talk.className='rest-talk-bubble';
        talk.classList.toggle('unread',!!unread);
        talk.dataset.action='rest-talk';
        talk.dataset.class=cls;
        talk.setAttribute('aria-label',button.getAttribute('aria-label'));
        const mark=document.createElement('span');mark.className='rest-talk-mark';
        mark.textContent='···';talk.append(mark);
        talk.addEventListener('click',()=>app.ui2Rest?.renderer?.react(cls));
        talks.set(cls,talk);targets.append(talk);
      }
      unread?.remove();
      button.type='button';button.disabled=false;button.removeAttribute('aria-disabled');
      button.dataset.action='hero';
      button.setAttribute('aria-label',G.HONRO_CONTENT.hero[cls].name+' 정비');
      people.set(cls,button);targets.append(button);
      continue;
    }
    if(button.disabled&&!button.querySelector('.rest-person-label small')){
      button.disabled=false;button.removeAttribute('aria-disabled');button.removeAttribute('data-action');
      button.setAttribute('aria-label',G.HONRO_CONTENT.hero[cls].name+' · 휴식');
    }
    button.addEventListener('click',()=>{
      if(app.dialogue||app.modal.classList.contains('open'))return;
      app.ui2Rest?.renderer?.react(cls);
      if(button.dataset.action)return;
      response.textContent=G.HONRO_CONTENT.hero[cls].name+' · 모닥불 곁에서 쉬고 있다.';
      response.hidden=false;
      clearTimeout(response.dismiss);
      response.dismiss=setTimeout(()=>{response.hidden=true;},2200);
    });
    people.set(cls,button);targets.append(button);
  }
  targets.append(response);old.replaceWith(targets);
  landscape.querySelector('[data-rest-center]')?.remove();
  restOrbit(app,landscape);
  const depart=landscape.querySelector('.rest-next:not(:disabled)');
  if(depart&&!G.HonroRestJourney.hubEnabled())depart.textContent='출정';
  const returned=app.restReturnView;
  app.restReturnView=null;
  let rest=app.ui2Rest;
  const stage=restStage(app);
  const cast=[...people.keys()].join(',');
  const opening=openingRests.get(app);
  const reveal=opening?.finished&&stage===1;
  const warmed=reveal&&opening.cast===cast?opening:null;
  if(opening)performance.mark('honro-tavern-mounted',{detail:{stage,warmed:!!warmed,reveal:!!reveal}});
  if(warmed)openingRests.delete(app);
  else if(opening)cancelOpeningRest(app,opening.profile);
  if(rest&&(rest.stage!==stage||rest.cast!==cast||rest.renderer?.released)){rest.renderer?.dispose();rest=null;}
  if(reveal&&rest){rest.renderer?.dispose();rest=null;}
  if(!rest){
    rest=warmed??newRest(stage,cast);app.ui2Rest=rest;
    const {view,status}=rest;
    if(reveal)view.dataset.entryReveal='';
    let generation=0;
    const load=()=>{
      const current=++generation,ownsProfile=captureRestProfile(app);
      const owns=()=>current===generation&&ownsProfile()&&app.ui2Rest===rest&&view.isConnected;
      status.hidden=true;delete view.dataset.ready;
      const slow=setTimeout(()=>{
        if(!owns())return;
        status.textContent='쉼터 응답이 늦어지고 있습니다.';
        status.hidden=false;
      },6500);
      const pending=rest.pending;rest.pending=null;
      Promise.resolve(pending).then(renderer=>renderer??
        import('./ui2-rest.mjs').then(module=>module.buildRestView(app,rest,{
          isCurrent:owns,
        }))).then(renderer=>{
        if(!owns()){renderer?.dispose();return;}
        if(!renderer||rest.renderer===renderer)return;
        rest.renderer=renderer;renderer.attach(rest.parent,rest.mode,rest.controls);
        if(Number.isFinite(returned?.zoom))renderer.setZoom(returned.zoom);
      }).catch(error=>{
        if(!owns())return;
        console.error('Full 3D rest view',error);
        const retry=document.createElement('button');
        retry.type='button';retry.textContent='다시 시도';retry.onclick=load;
        const back=document.createElement('button');
        back.type='button';back.textContent='타이틀로';back.onclick=()=>{generation++;app.showTitle();};
        status.replaceChildren('쉼터를 불러올 수 없습니다. ',retry,back);status.hidden=false;view.dataset.ready='failed';
      }).finally(()=>clearTimeout(slow));
    };
    if(!rest.renderer)load();
  }
  targets.inert=rest.view.dataset.ready!=='true';
  if(actions)actions.inert=targets.inert;
  updateRestView(rest,landscape,'rest',{people,talks,fire,targets,objects,activateObjects,
    toolbar:screen.querySelector('.rest-screen-controls')});
  if(reveal&&rest.controls.toolbar)rest.controls.toolbar.inert=true;
  if(returned){if(Number.isFinite(returned.zoom))rest.renderer?.setZoom(returned.zoom);
    landscape.querySelector('[data-action="training"]')?.focus({preventScroll:true});}
  return true;
}

function restOrbit(app,landscape){
  const pointers=new Map();
  let dragged=false;
  const renderer=()=>app.screen==='rest'&&!app.dialogue&&!app.modal.classList.contains('open')&&
    !app.ui2Rest?.view.hasAttribute('data-departing')&&app.ui2Rest?.renderer;
  const gap=()=>{const [a,b]=pointers.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0;};
  landscape.addEventListener('pointerdown',event=>{
    if(event.button!==0||!renderer()||event.target.closest('button, a'))return;
    if(!pointers.size)dragged=false;
    if(pointers.size>=2)return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    landscape.setPointerCapture(event.pointerId);
  });
  landscape.addEventListener('pointermove',event=>{
    const pose=renderer(),point=pointers.get(event.pointerId);
    if(!pose||!point)return;
    const before=gap(),dx=event.clientX-point.x,dy=event.clientY-point.y;
    if(!before&&!dragged&&Math.hypot(dx,dy)<4)return;
    dragged=true;
    point.x=event.clientX;point.y=event.clientY;
    if(before>0)pose.setZoom(pose.zoomLevel*Math.max(8,gap())/Math.max(8,before));
    else pose.orbit(dx,dy);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
    landscape.addEventListener(type,event=>pointers.delete(event.pointerId));
  landscape.addEventListener('wheel',event=>{
    const pose=renderer();
    if(!pose)return;
    event.preventDefault();pose.zoom(event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?landscape.clientHeight:1));
  },{passive:false});
}

function updateRestView(rest,parent,mode,controls=null){
  Object.assign(rest,{parent,mode});
  if(controls&&controls!==rest.controls){
    const buttons=[...controls.people.values(),...controls.talks.values()];
    if(controls.fire)buttons.push(controls.fire);
    for(const button of buttons)for(const event of ['pointerenter','pointerleave','focus','blur'])
      button.addEventListener(event,()=>rest.renderer?.refresh());
  }
  rest.controls=controls;
  if(mode!=='maintenance')for(const button of controls?.people.values()??[])button.removeAttribute('aria-pressed');
  if(rest.renderer)rest.renderer.attach(parent,mode,controls);
  else parent.prepend(rest.view);
}

function mountMaintenanceRest(layer,rest,cls){
  if(!rest.controls)return;
  if(rest.mode!=='maintenance'||rest.parent.parentElement!==layer){
    const pane=section('ui2-rest maintenance-rest-pane');
    pane.setAttribute('role','group');
    pane.setAttribute('aria-label','휴식터 동행');
    pane.append(rest.controls.targets);
    layer.classList.add('maintenance-with-rest');
    layer.prepend(pane);
    updateRestView(rest,pane,'maintenance',rest.controls);
  }
  let changed=false;
  for(const [person,button] of rest.controls.people){
    const selected=String(person===cls);
    if(button.getAttribute('aria-pressed')===selected)continue;
    button.setAttribute('aria-pressed',selected);
    changed=true;
  }
  if(changed)rest.renderer?.refresh();
}

function presentationTransitions(app,hintsFor){
  let first=app.root.firstElementChild;
  let fromPrologue=false;
  let prologuePress=false;
  document.addEventListener('pointerdown',event=>{
    prologuePress=!!event.target.closest?.('#campaign-opening');
  },{capture:true,passive:true});
  // A held skip can finish before pointerup. Consume only that gesture on the newly revealed rest screen.
  document.addEventListener('click',event=>{
    if(!prologuePress||!event.detail||app.screen!=='rest'||byId('campaign-opening'))return;
    prologuePress=false;event.preventDefault();event.stopImmediatePropagation();
  },{capture:true});
  new MutationObserver(records=>{
    if(records.some(record=>[...record.addedNodes].some(node=>node.id==='campaign-opening')))fromPrologue=true;
    const screen=app.root.firstElementChild;
    if(!screen||screen===first)return;
    first=screen;
    if(screen.matches('.rest-screen')){
      const hints=hintsFor(app);
      const fire=screen.querySelector('.rest-fire');
      const spatial=screen.matches('.ui2-rest')||mountRest(app,screen);
      if(!spatial&&fire&&hints.on&&app.profile.cleared[1]&&!hints.done.has('camp')){
        const hint=section('ui1-rest-hint');hint.textContent=phrases.camp[0];fire.after(hint);
      }
      if(fromPrologue){
        fromPrologue=false;
        if(!app.ui2Rest?.view.hasAttribute('data-entry-reveal')){
          const title=section('ui1-act-title');title.textContent='1막';title.setAttribute('role','status');
          screen.append(title);setTimeout(()=>title.remove(),1800);
        }
      }
    }
    if(app.ui2Rest&&!screen.matches('.ui2-rest,.camp-screen')&&!app.endingGallery?.book?.overlay){
      app.ui2Rest.renderer?.dispose();app.ui2Rest=null;
    }
    if(screen.matches('.rest-screen,.battle-screen,.journey-screen')&&
      !screen.querySelector('.ui2-rest-view[data-entry-reveal]')&&!reducedMotion()&&!document.hidden){
      screen.classList.add('ui1-screen-enter');
      screen.addEventListener('animationend',event=>{
        if(event.target===screen&&event.animationName==='ui1-arrive')screen.classList.remove('ui1-screen-enter');
      });
    }
  }).observe(app.root,{childList:true});
  document.addEventListener('visibilitychange',()=>{
    document.documentElement.toggleAttribute('data-ui1-hidden',document.hidden);
  });
}

function cinematic(app,shot){
  const ui=app.ui1;if(!ui?.battle.isConnected)return;
  let host=ui.battle.querySelector('.ui1-cinematic');
  if(host)G.HonroPortraits.release?.(host);
  if(!shot){
    host?.remove();delete ui.battle.dataset.uiCinematic;ui.footer.inert=!!app.dialogue;
    if(!app.dialogue&&!app.modal.classList.contains('open')&&ui.cinematicFocus?.isConnected)ui.cinematicFocus.focus({preventScroll:true});
    ui.cinematicFocus=null;return;
  }
  if(!host){
    ui.cinematicFocus=document.activeElement;
    host=section('ui1-cinematic story-overlay');host.setAttribute('role','region');host.setAttribute('aria-label','장면 자막');ui.battle.append(host);
  }
  ui.battle.dataset.uiCinematic='true';ui.footer.inert=true;
  const presentation=section('dialogue-presentation');
  const panel=section('story-scene dialogue-scene'),copy=section('story-copy');
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
  const speaker=document.createElement('h2'),line=document.createElement('p'),actions=section('ui1-cinematic-actions story-actions');
  const portrait=section('ui1-cinematic-portrait story-portrait');portrait.hidden=true;
  speaker.textContent=shot.speaker||'';speaker.hidden=!shot.speaker;
  line.textContent=shot.line||'';line.setAttribute('aria-live','polite');
  for(const [label,action] of [['이전',shot.previous],['건너뛰기',shot.skip],['다음',shot.next]]){
    if(typeof action!=='function')continue;
    const button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=action;actions.append(button);
  }
  copy.append(speaker,line,actions);panel.append(copy);presentation.append(portrait,panel);
  host.replaceChildren(presentation);
  actions.lastElementChild?.focus({preventScroll:true});
}
export function bindUi(product){
  const configure=product.configure,aim3d=!product.review;
  const modeHints=new Map();
  const hintsFor=app=>{
    const key=product.storageKey(hintKey+(app.debugMode?'-debug':''));
    if(!modeHints.has(key))modeHints.set(key,loadHints(key));
    return modeHints.get(key);
  };
  product.rearmDebugHints=app=>{
    const hints=hintsFor(app);
    hints.done.clear();
    storeHints(hints);
  };
  if(aim3d){
    product.helpControls=aim3dHelp;
    product.renderAim3dHud=renderAim3dHud;
  }
  if(!product.cteEditorTest)G.HonroMaintenance={
    active:maintenanceActive, render:renderMaintenance, handle:handleMaintenance,
    key:maintenanceKey, tick:tickMaintenance, skillTile
  };
  product.presentation={reducedMotion,setCinematic:cinematic};
  Object.assign(product,{prepareOpeningRest,finishOpeningRest,cancelOpeningRest});
  product.startBattleHudEntry=app=>{
    if(!app.tavernHudEntry||!app.ui1)return;
    delete app.tavernHudEntry;
    const battle=app.ui1.battle;
    // install.bindField and updateHUD have now populated the complete deck.
    // Reveal and animate the controls together with their panel in one paint.
    delete battle.dataset.hudPending;
    if(!reducedMotion()){
      battle.dataset.hudEntry='true';app.scene.hudEntryAt=performance.now();
      setTimeout(()=>{delete battle.dataset.hudEntry;},550);
    }
  };
  product.usesRest3d=hasMapRest;
  const touchCapability=()=>document.documentElement.toggleAttribute('data-ui-coarse',mediaTouch.matches);
  touchCapability();mediaTouch.addEventListener('change',touchCapability);
  document.addEventListener('pointerdown',event=>{
    if(event.pointerType==='touch')document.documentElement.dataset.uiTouch='true';
    else if(event.pointerType==='mouse'&&!mediaTouch.matches)delete document.documentElement.dataset.uiTouch;
  },{capture:true,passive:true});
  product.configure=App=>{
    configure(App);
    const P=App.prototype;
    const {bind,mount,stopBattle,updateHUD,updateChargeDisplay,open,showCamp}=P;
    P.bind=function(...args){
      const result=bind.apply(this,args);presentationTransitions(this,hintsFor);
      this.root.addEventListener('pointerdown',event=>{
        if(event.target.closest('#joystick')||event.target.id==='battlecanvas'&&event.button===2)noteMovement(this);
      },{capture:true,passive:true});
      this.root.addEventListener('click',event=>{
        if(event.target.closest('#move-lock'))noteAim(this);
        const action=event.target.closest('[data-context-interact]:not(:disabled)');
        if(action)noteInteraction(this,action.dataset.contextInteract);
      },{capture:true});
      return result;
    };
    P.mount=function(...args){
      const result=mount.apply(this,args);
      const footer=byId('battle-bottom');
      if(this.scene?.world3d&&footer){
        if(this.tavernHudEntry)footer.closest('.battle-screen').dataset.hudPending='true';
        this.ui1=controlRegister(this,footer);
        resetHintProgress(this.ui1,this.engine.b);
        this.updateHUD(true);
        product.startBattleHudEntry(this);
        if(this.dialogue&&this.scene.cutscene)globalThis.HonroStory.draw(this);
        const scene=this.scene;
        let start;
        const hands=new Set();
        scene.canvas.addEventListener('pointerdown',event=>{
          if(!hands.size)start=scene.currentLens?.();
          hands.add(event.pointerId);
        },{passive:true,capture:true});
        for(const type of ['pointerup','pointercancel','lostpointercapture'])scene.canvas.addEventListener(type,event=>{
          if(!hands.delete(event.pointerId))return;
          const hints=hintsFor(this);
          const lens=scene.currentLens?.();
          if(start&&lens&&this.scene===scene&&this.canInput()&&hints.on&&(!this.training||hints.relearn)&&
            (Math.abs(lens.yaw-start.yaw)>.025||Math.abs(lens.pitch-start.pitch)>.025))complete(hints,'camera');
          if(!hands.size)start=null;
        },{passive:true,capture:true});
      }
      return result;
    };
    P.stopBattle=function(...args){this.ui1Observer?.disconnect();this.ui1=null;return stopBattle.apply(this,args);};
    P.updateHUD=function(...args){
      const result=updateHUD.apply(this,args);
      if(this.ui1?.battle.isConnected&&this.engine){
        renderActor(this,this.ui1);renderAim3dHud(this);contextual(this,this.ui1,hintsFor(this));
      }
      return result;
    };
    P.updateChargeDisplay=function(...args){
      const result=updateChargeDisplay.apply(this,args);
      if(this.ui1?.battle.isConnected){
        if(this.charging)this.ui1.battle.dataset.uiPhase='charge';
        const controls=this.ui1.aim3d;
        if(controls&&(this.charging||!controls.charge.hidden||controls.fpsHint.hidden===!!this.scene.fpsAimLocked))renderAim3dHud(this);
      }
      return result;
    };
    P.open=function(...args){
      const result=open.apply(this,args);
      if(aim3d)mountAim3dSettings(this);
      mountGuideSettings(this,hintsFor(this));dressModal(this);return result;
    };
    P.showCamp=function(...args){
      const expanded=this.root.querySelector('.ui1-camp-stats')?.open;
      const result=showCamp.apply(this,args);
      if(this.screen==='camp'){
        const maintenance=maintenanceActive(this);
        if(!maintenance)dressCamp(this,expanded);
        const layer=this.root.querySelector('.camp-screen');
        const rest=this.ui2Rest;
        if(layer&&rest){
          if(maintenance)mountMaintenanceRest(layer,rest,this.cls);
          else if(rest.parent!==layer){
            layer.classList.add('ui2-camp-layer');
            updateRestView(rest,layer,'camp');
          }
        }
        complete(hintsFor(this),'camp');
      }
      return result;
    };
  };
}
