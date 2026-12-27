import {hudLayout,hudStatus,applyHudScale,aimInstruments,cinematicGroups} from './desktop-hud.mjs';
import {controlStyle,setControlStyle,touchControls,touchMediaQuery} from './control-style.mjs';
import {graphics,setGraphics} from './graphics-settings.mjs';
import {active as maintenanceActive, handleMaintenance, maintenanceKey, renderMaintenance, skillTile} from './maintenance.mjs';
import {captureRestProfile} from './rest-view-owner.mjs';

const G=globalThis;
const byId=id=>document.getElementById(id);
const mediaTouch=matchMedia(touchMediaQuery);
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const hintKey='honro-topview-context-hints-v1';
const moveKeys=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD']);
const phrases={
  jump:['Space로 도약','점프 버튼으로 도약'],
  move:['WASD로 이동','왼쪽 패드를 밀어 이동'],
  aim:['Z로 조준 전환','조준을 누른 뒤 패드를 밀어 조준'],
  fire:['Space를 누른 채 충전하고 놓아 발사','발사를 누른 채 충전하고 떼어 발사'],
  camera:['Ctrl을 누른 채 드래그하여 시점 회전','두 손가락을 움직여 시점 회전'],
  interact:['가까이에서 E를 눌러 상호작용','가까이에서 표시된 행동을 누르기'],
  camp:['모닥불에서 동행의 기예와 장비를 준비','모닥불에서 동행의 기예와 장비를 준비']
};
const aim3dPhrases={
  aim:['Z로 조준 전환','조준을 누르고 왼쪽 패드로 방향 조절'],
  camera:['Ctrl+드래그로 전술 시점 회전','두 손가락으로 회전']
};
const directPhrases={
  aim:['전장을 클릭해 마우스를 잠그고 조준','전장을 밀어 방위와 고도를 조절'],
  fire:['좌클릭을 누른 채 충전하고 놓아 발사','충전륜을 누른 채 충전하고 놓아 발사'],
  camera:['V로 전술 조망 · Ctrl+드래그로 시점 회전','전술에서 두 손가락으로 시점 회전']
};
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
  view.hidden=true;
  view.onclick=()=>scene.toggleDirectView();
  battle.querySelector('.battle-head').append(view);
  const angle=document.createElement('button');
  angle.type='button';angle.className='aim3d-elevation';angle.hidden=true;
  angle.onclick=()=>scene.resetAim3dElevation();
  const value=document.createElement('strong'),range=document.createElement('small');
  angle.append(value,range);footer.append(angle);
  const viewLabel=document.createElement('span');view.append(viewLabel);
  attr(battle,'data-aim3d',true);
  attr(scene.canvas,'aria-label','전장. 왼쪽 패드로 이동하거나 조준하고, 오른쪽 충전륜을 누른 뒤 떼어 발사합니다.');
  return {view,viewLabel,angle,value,range,stick,stickLabel:stick.querySelector('.stick-mode')};
}
function degrees(value){
  const n=Math.round(value);
  return (n>0?'+':n<0?'−':'')+Math.abs(n)+'°';
}
function renderAim3dHud(app){
  const ui=app.ui1?.aim3d;
  if(!ui||app.ui1.battle.hasAttribute('data-ui-cinematic'))return;
  const scene=app.scene,state=scene?.aim3dHud?.();
  if(!state)return;
  const {view,viewLabel,angle,value,range,stick,stickLabel}=ui;
  const direct=scene.controlStyle()==='direct',overview=scene.directOverview();
  const desktop=app.ui1.desktop;
  if(app.ui1.hud)aimInstruments(app,state);
  if(view.hidden===direct)view.hidden=!direct;
  if(direct){
    text(viewLabel,overview?'현장':'전술');
    attr(view,'aria-pressed',!!overview);
    attr(view,'aria-label',overview?'현장 복귀':'전술 조망');
    attr(view,'data-tooltip',overview?'현장 복귀':'전술 조망');
    if(view.disabled!==(state.canToggle===false))view.disabled=state.canToggle===false;
  }
  const showAngle=state.aiming&&Number.isFinite(state.elevation)&&!!state.range;
  if(angle.hidden===showAngle)angle.hidden=!showAngle;
  attr(app.ui1.battle,'data-aim3d-elevation',showAngle);
  const fixed=showAngle&&state.range[0]===state.range[1];
  if(!desktop){
    const padAims=state.aiming&&!direct;
    if(stickLabel)text(stickLabel,padAims?'조준':'이동');
    attr(stick,'aria-label',padAims?(showAngle&&!fixed?'조준 패드. 좌우로 방위, 상하로 고도각 조절':'조준 패드. 좌우로 방위 조절'):'이동 패드');
  }
  if(!showAngle)return;
  const current=`고도 ${degrees(state.elevation)}`;
  const limit=fixed?'고정':`${degrees(state.range[0])}~${degrees(state.range[1])}`;
  text(value,degrees(state.elevation));text(range,fixed?limit:`${limit} ↺`);
  attr(angle,'aria-label',fixed?`${current} 고정`:`${current}. 범위 ${limit}. 기본 고도각으로 복원`);
  attr(angle,'data-tooltip',fixed?'이 기예의 고도각은 고정입니다.':'누르면 이 기예의 기본 고도각으로 돌아갑니다.');
  if(angle.disabled!==fixed)angle.disabled=fixed;
}
function controlRegister(app,footer){
  const party=byId('hero-switches');
  const guide=section('ui1-hint');guide.setAttribute('role','status');guide.hidden=true;
  footer.append(guide);
  const battle=footer.closest('.battle');
  const scene=app.scene;
  const observer=new ResizeObserver(()=>{
    const left=footer.offsetLeft,top=footer.offsetTop,right=left+footer.offsetWidth,height=footer.offsetHeight;
    if(battle.style.getPropertyValue('--ui-deck')!==height+'px')battle.style.setProperty('--ui-deck',height+'px');
    scene.uiMarkerBounds={left,right,top};
    scene.actingMarkerCover=null;
  });
  observer.observe(footer);observer.observe(scene.canvas);app.ui1Observer?.disconnect();app.ui1Observer=observer;
  return {battle,footer,guide,party,aim3d:scene.aim3dHud&&registerAim3d(app,battle,footer)};
}
function renderActor(app,ui,hints){
  const e=app.engine,b=e.b;
  const u=e.unit(byId('combat-status').dataset.unit)||b.units.find(u=>u.side===0&&!u.summoned);
  if(!u)return;
  if(ui.hud)hudStatus(app,ui,u,hints);
  for(const chip of ui.party.children){
    const ally=e.unit(chip.dataset.id);if(!ally)continue;
    const hp=Math.max(0,ally.hp)/ally.maxHp*100;
    const selected=ally.id===u.id,mode=ally.dead?'dead':ally.acted?'acted':'ready';
    attr(chip,'aria-pressed',selected);
    attr(chip,'data-ui-status',mode);
    const width=Math.round(hp)+'%';
    if(chip.style.getPropertyValue('--ui-party-hp')!==width)chip.style.setProperty('--ui-party-hp',width);
    chip.toggleAttribute('data-danger',hp>0&&hp<=25);
    attr(chip,'aria-label',G.HONRO_CONTENT.hero[ally.cls].name+' · 체력 '+Math.round(hp)+'%'+(mode==='dead'?' · 전투불능':mode==='acted'?' · 행동 완료':''));
  }
  const phase=b.phase;
  attr(ui.battle,'data-ui-phase',app.dialogue?'story':app.done?'result':app.charging?'charge':
    ['flight','review'].includes(phase)?'resolve':b.side!==0||['enemy','ally','summon'].includes(phase)?'enemy':app.scene.aimMode?.()?'aim':'move');

}
function showHint(host,id,hints,mode){
  const overrides=mode==='direct'?directPhrases:mode==='aim3d'?aim3dPhrases:null;
  const line=id&&hints.on&&!hints.done.has(id)?(overrides?.[id]??phrases[id]):null;
  const message=line?.[touchControls()?1:0];
  if(host.hidden===!!message)host.hidden=!message;
  if(message)text(host,message);
}
function resetHintProgress(ui,b){
  ui.hintOffer=null;
  ui.moveStart=null;
  ui.aimRequested=ui.jumpRequested=false;
  ui.shotStart=b?.shots||0;
  ui.interaction=null;
}
function noteMovement(app){
  if(!app.ui1||!app.canInput()||!app.scene.directView?.()&&app.scene.aimMode?.())return;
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
  if(!moveKeys.has(event.code))app.uiAge=1;
  if(app.ui1.desktop&&!app.scene.uiBlocked()&&(!event.shiftKey||event.code!=='KeyR')&&
    /^(Space|Key[QRFZVE])$/.test(event.code)&&!reducedMotion()){
    const key=event.code==='Space'?'Space':event.code.slice(-1);
    const button=app.ui1.battle.querySelector(`:is(.ui4-pad,.ui4-actions)>button:enabled:not([hidden])[aria-keyshortcuts~="${key}"]`);
    button?.animate([{scale:'.89',opacity:.7},{scale:'1',opacity:1}],160);
  }
  if(!event.shiftKey&&moveKeys.has(event.code))noteMovement(app);
  if(event.code==='KeyZ')noteAim(app);
  if(event.code==='Space'&&app.canInput()&&(app.fieldInputMode()==='move'||app.scene.directView()))app.ui1.jumpRequested=true;
  if(event.code==='KeyE')noteInteraction(app);
},{capture:true});
function contextual(app,ui,hints){
  const e=app.engine,b=e.b;
  if(!hints.on||!hints.relearn&&(b.honroStage!==1||app.training||app.profile.cleared[1]&&!app.debugMode)){if(!ui.guide.hidden)ui.guide.hidden=true;return;}
  const travelled=ui.moveStart;
  if(travelled&&e.unit(travelled.id)?.tvStride>travelled.stride+2)complete(hints,'move');
  if(ui.jumpRequested&&e.active?.jumping)complete(hints,'jump');
  const fired=b.shots>(hints.relearn?ui.shotStart:0);
  if(fired||ui.aimRequested&&app.scene.aimMode?.())complete(hints,'aim');
  if(fired)complete(hints,'fire');
  if(ui.interaction?.collected)complete(hints,'interact');
  if(!app.canInput()||app.charging){if(!ui.guide.hidden)ui.guide.hidden=true;return;}
  const interact=byId('context-interact')?.querySelector('button:not(:disabled)');
  const aim=app.scene.aimMode(),move=app.scene.moveInput(),direct=app.scene.directView();
  const learnAim=!aim&&app.scene.canToggleAim()||direct&&e.canAim()&&(!ui.desktop||app.scene.leftPress()==='lock');
  const offers=ui.desktop?[
    ...(move?['move']:[]),
    ...(app.chargeReady()&&(!direct||app.scene.leftPress()==='charge')?['fire']:[]),
    ...(!aim&&hints.done.has('move')&&!hints.done.has('jump')&&app.canJump()&&!ui.aimRequested?['jump']:[]),
    ...(learnAim?['aim']:[]),
    ...(!app.scene.directView()&&!aim?['camera']:[])
  ]:[...(move?['move']:[]),...(learnAim?['aim']:[]),...(app.chargeReady()?['fire']:[]),...(!aim||direct?['camera']:[])];
  const pending=interact&&!hints.done.has('interact')?'interact':offers.find(id=>!hints.done.has(id));
  // A hint is offered initially and once more after a later turn. The setting explicitly rearms it.
  if(ui.hintOffer?.id!==pending)ui.hintOffer={id:pending,first:b.round,time:performance.now()};
  const offer=ui.hintOffer;
  if(!offer){if(!ui.guide.hidden)ui.guide.hidden=true;return;}
  if(b.round>offer.first&&offer.last===undefined){offer.last=b.round;offer.time=performance.now();}
  const active=interact&&pending==='interact'||performance.now()-offer.time<12000;
  const mode=app.scene.directView?.()?'direct':ui.aim3d?'aim3d':'field';
  if(ui.desktop&&pending==='interact'){
    if(!ui.guide.hidden)ui.guide.hidden=true;
    return;
  }
  showHint(ui.guide,active?pending:null,hints,mode);
}
function mountGraphicsSettings(app){
  if(app.modalKind!=='settings-dialog'||app.settingsPage!=='screen')return;
  const body=app.modal.querySelector('.menu-body');
  if(!body||body.querySelector('#graphics-quality'))return;
  const area=document.createElement('section');
  area.className='menu-group';
  const row=(name,label,choices,value)=>{
    const line=document.createElement('div'),select=document.createElement('select');
    line.className='setting';
    select.id='graphics-'+name;
    for(const [key,text] of choices)select.add(new Option(text,key));
    select.value=value;
    select.onchange=()=>setGraphics(name,select.value);
    const title=document.createElement('label');
    title.htmlFor=select.id;title.textContent=label;
    line.append(title,select);area.append(line);
  };
  row('quality','그래픽 품질',[['high','높음'],['medium','중간'],['low','낮음']],graphics.quality);
  row('fps','최대 프레임',[['30','30 FPS'],['60','60 FPS'],['0','제한 없음']],graphics.frames.fps);
  row('idle','대기 중 절전',[['1','켜기'],['0','끄기']],graphics.frames.idle?'1':'0');
  body.prepend(area);
}
function mountAim3dSettings(app){
  if(app.modalKind!=='settings-dialog'||!['camera','controls'].includes(app.settingsPage))return;
  const body=app.modal.querySelector('.menu-body');
  if(!body||body.querySelector('#aim3d-flight-camera, #honro-control-style'))return;
  const area=document.createElement('section'),settings=app.profile.settings;
  area.className='menu-group';
  if(app.settingsPage==='controls'){
    const touch=touchControls();
    area.innerHTML='<div class="setting"><label for="honro-control-style">'+(touch?'조작 방식':'PC 조작 방식')+'</label><select id="honro-control-style"><option value="tactical">전술형</option><option value="direct">현장형</option></select></div><div class="setting"><label for="aim3d-pc-aim">전술형 조준 방식</label><select id="aim3d-pc-aim"><option value="drag">키보드 · 드래그</option><option value="fps">마우스 직접 조준</option></select></div>';
    const style=area.querySelector('#honro-control-style'),pc=area.querySelector('#aim3d-pc-aim');
    style.value=controlStyle();
    pc.value=settings.aim3dPcAim==='fps'?'fps':'drag';
    pc.parentElement.hidden=touch||style.value==='direct';
    if(touch){
      const note=document.createElement('p');
      note.className='menu-note';
      note.textContent='현장형은 포격 시점에서 패드로 이동하고 전장을 끌어 조준합니다. 전술 버튼으로 전술 조망을 오갑니다.';
      const pan=document.createElement('div');
      pan.className='setting';
      pan.innerHTML='<label for="honro-direct-pan">패닝 방향 반전</label><input id="honro-direct-pan" type="checkbox">';
      const flip=pan.lastElementChild;
      flip.checked=settings.directPanInvert===true;
      flip.onchange=()=>app.setViewPreference('directPanInvert',flip.checked);
      pan.hidden=style.value!=='direct';
      style.addEventListener('change',()=>{pan.hidden=style.value!=='direct';});
      area.append(note,pan);
    }
    style.onchange=()=>{
      app.cancelInput();
      setControlStyle(style.value);
      pc.parentElement.hidden=touch||style.value==='direct';
    };
    pc.onchange=()=>app.setViewPreference('aim3dPcAim',pc.value);
    body.prepend(area);
    return;
  }
  area.innerHTML=`<div class="setting"><span id="aim3d-shoulder-label">포격 카메라 위치</span><div class="aim3d-shoulder" role="group" aria-labelledby="aim3d-shoulder-label">
      <button type="button" value="left">왼쪽</button><button type="button" value="right">오른쪽</button>
    </div></div>
    <div class="setting"><label for="aim3d-flight-camera">발사 카메라</label><select id="aim3d-flight-camera"><option value="tactical">전술 추적</option><option value="chase">투사체 동행</option></select></div>`;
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
  const view=section('ui2-rest-view');
  return {view,renderer:null,mode:'rest',parent:null,controls:null,stage,cast};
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

// A result screen still owns the battle renderer. Preload only CPU data,
// and cancel the idle callback if its profile or route has changed.
const nextRests=new WeakMap();
function cancelNextRest(app){
  clearTimeout(nextRests.get(app));
  nextRests.delete(app);
}
function prepareNextRest(app,stage,cast){
  if(!G.HonroTopview?.campaignRests?.[stage]||!cast)return;
  cancelNextRest(app);
  const owns=captureRestProfile(app);
  const timer=setTimeout(()=>{
    if(!owns()||nextRests.get(app)!==timer)return cancelNextRest(app);
    Promise.all([import('./ui2-rest.mjs'),G.HonroTopview.prepareField(stage)])
      .catch(error=>console.warn('Next rest prewarm',error))
      .finally(()=>{if(nextRests.get(app)===timer)nextRests.delete(app);});
  },350);
  nextRests.set(app,timer);
}
const restPrewarming=app=>nextRests.has(app);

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
      [G.HonroRestJourney.restPolicy(app).maintenanceRole,'[data-action="camp"]'],
      ['journal','[data-action="journey-book"]'],['practice','[data-action="training"]'],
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
      button.replaceChildren();
      if(!button.disabled)button.addEventListener('click',()=>{
        if(app.screen==='rest')app.ui2Rest?.renderer?.react(cls);
      });
      people.set(cls,button);targets.append(button);
      continue;
    }
    if(!button.disabled)button.addEventListener('click',()=>app.ui2Rest?.renderer?.react(cls));
    people.set(cls,button);targets.append(button);
  }
  old.replaceWith(targets);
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
  cancelNextRest(app);
  if(rest&&(rest.stage!==stage||rest.cast!==cast||rest.renderer?.released)){rest.renderer?.dispose();rest=null;}
  if(reveal&&rest){rest.renderer?.dispose();rest=null;}
  if(!rest){
    rest=warmed??newRest(stage,cast);app.ui2Rest=rest;
    const {view}=rest;
    if(reveal)view.dataset.entryReveal='';
    let generation=0;
    const load=()=>{
      const current=++generation,ownsProfile=captureRestProfile(app);
      const owns=()=>current===generation&&ownsProfile()&&app.ui2Rest===rest&&view.isConnected;
      delete view.dataset.ready;
      const entry=rest.entry=G.HonroTopview.beginScene(app,owns,{continuous:reveal,id:stage,kind:'rest'});
      const pending=rest.pending??rest.renderer;rest.pending=null;
      rest.fail=error=>{
        if(!owns())return;
        view.dataset.ready='failed';
        rest.renderer?.dispose();rest.renderer=null;
        if(!view.isConnected)rest.parent.prepend(view);
        entry.fail(error,load);
      };
      Promise.resolve(pending).then(renderer=>renderer??
        Promise.all([import('./ui2-rest.mjs'),entry.covered]).then(([module])=>
          owns()?module.buildRestView(app,rest,{isCurrent:owns}):null))
        .then(renderer=>{
          if(!owns()){renderer?.dispose();return;}
          if(!renderer)throw Error('Missing map rest renderer');
          entry.progress('world');
          if(rest.renderer===renderer)return;
          rest.renderer=renderer;renderer.attach(rest.parent,rest.mode,rest.controls);
          if(Number.isFinite(returned?.zoom))renderer.setZoom(returned.zoom);
        }).catch(rest.fail);
    };
    load();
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
  if(rest.renderer)rest.renderer.attach(parent,mode,controls);
  else parent.prepend(rest.view);
}

function presentationTransitions(app,hintsFor){
  let first=app.root.firstElementChild;
  let fromPrologue=false;
  let prologuePress=false;
  const actsShown=new Set();
  // The first rest of an act names it: act 1 out of the prologue, a later act
  // when the party first stops there.
  function newAct(){
    const id=G.HonroRestJourney.restNext(app)?.stageId,registry=G.HonroTopview.campaign;
    if(!id||!registry?.has(id))return 0;
    const {act,chapter}=registry.entry(id);
    if(!(act===1?fromPrologue:chapter===1&&!app.profile.cleared[id]&&!app.profile.seen[`rest-interlude-v1-${id}`]&&!actsShown.has(act)))return 0;
    actsShown.add(act);
    return act;
  }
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
    const onScene=[];
    if(screen.matches('.rest-screen')){
      const hints=hintsFor(app);
      const fire=screen.querySelector('.rest-fire');
      const spatial=screen.matches('.ui2-rest')||mountRest(app,screen);
      if(!spatial&&fire&&hints.on&&app.profile.cleared[1]&&!hints.done.has('camp')){
        const hint=section('ui1-rest-hint');hint.textContent=phrases.camp[0];fire.after(hint);
      }
      const act=newAct();
      fromPrologue=false;
      if(act&&!app.ui2Rest?.view.hasAttribute('data-entry-reveal'))onScene.push(()=>{
        const title=section('ui1-act-title');title.textContent=act+'막';title.setAttribute('role','status');
        screen.append(title);setTimeout(()=>title.remove(),1800);
      });
    }
    if(app.ui2Rest&&!screen.matches('.ui2-rest,.camp-screen')&&!app.endingGallery?.book?.overlay){
      app.ui2Rest.renderer?.dispose();app.ui2Rest=null;
    }
    if(screen.matches('.rest-screen,.battle-screen,.journey-screen')&&
      !screen.querySelector('.ui2-rest-view[data-entry-reveal]')&&!reducedMotion()&&!document.hidden){
      onScene.push(()=>screen.classList.add('ui1-screen-enter'));
      screen.addEventListener('animationend',event=>{
        if(event.target===screen&&event.animationName==='ui1-arrive')screen.classList.remove('ui1-screen-enter');
      });
    }
    const arrive=()=>{for(const show of onScene)show();};
    if(app.sceneEntry&&onScene.length)app.sceneEntry.arrive=arrive;
    else arrive();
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
    if(!host)return;
    host.remove();delete ui.battle.dataset.uiCinematic;
    const focus=ui.cinematicFocus;
    ui.cinematicFocus=null;
    const restore=()=>{
      if(!app.dialogue&&!app.modal.classList.contains('open')&&focus?.isConnected)focus.focus({preventScroll:true});
    };
    cinematicGroups(ui,false,restore);
    return;
  }
  if(!host){
    ui.cinematicFocus=document.activeElement;
    ui.battle.dataset.uiCinematic='true';
    app.cancelInput();
    cinematicGroups(ui,true);
    host=section('ui1-cinematic story-overlay');host.setAttribute('role','region');host.setAttribute('aria-label','장면 자막');ui.battle.append(host);
  }
  host.toggleAttribute('data-silent',!!shot.silent);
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
  // The first steps now happen before the battle; its own hint goes with them.
  product.moveHint=(app,host,show,learned)=>{
    const hints=hintsFor(app);
    if(learned)complete(hints,'move');
    showHint(host,show?'move':null,hints);
  };
  product.rearmDebugHints=app=>{
    const hints=hintsFor(app);
    hints.done.clear();
    storeHints(hints);
  };
  if(aim3d){
    product.renderAim3dHud=renderAim3dHud;
  }
  if(!product.cteEditorTest)G.HonroMaintenance={
    active:maintenanceActive, render:renderMaintenance, handle:handleMaintenance,
    key:maintenanceKey, skillTile
  };
  product.presentation={reducedMotion,setCinematic:cinematic};
  Object.assign(product,{prepareOpeningRest,finishOpeningRest,cancelOpeningRest,prepareNextRest,cancelNextRest,restPrewarming});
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
  product.hudScaleKey=()=>touchControls()?'touchHud':'desktopHud';
  product.applyHudScale=applyHudScale;
  window.addEventListener('resize',()=>{
    const app=G.HonroApp;
    if(app?.ui1?.battle.isConnected&&!app.ui1.desktop)app.cancelInput();
  });
  function layout(){
    const app=G.HonroApp,ui=app?.ui1;
    const desktop=!touchControls();
    if(app?.settingsPage==='screen'&&app.modalKind==='settings-dialog'){
      const slider=app.modal.querySelector('[data-setting="desktopHud"],[data-setting="touchHud"]');
      const key=product.hudScaleKey();
      if(slider&&slider.dataset.setting!==key){
        const output=app.modal.querySelector('[data-volume-for="'+slider.dataset.setting+'"]');
        slider.dataset.setting=key;
        slider.value=app.profile.settings[key]??1;
        output.dataset.volumeFor=key;
        output.textContent=Math.round(+slider.value*100)+'%';
      }
    }
    if(!ui?.battle.isConnected||ui.desktop===desktop)return;
    app.cancelInput();
    hudLayout(app,ui,desktop);
    if(ui.battle.hasAttribute('data-ui-cinematic'))cinematicGroups(ui,true);
    app.updateHUD(true);
  }
  const touchCapability=()=>{
    delete document.documentElement.dataset.uiTouch;
    layout();
  };
  touchCapability();mediaTouch.addEventListener('change',touchCapability);
  document.addEventListener('pointerdown',event=>{
    if(!['touch','mouse'].includes(event.pointerType))return;
    const touch=event.pointerType==='touch';
    if(touch===touchControls())return;
    document.documentElement.dataset.uiTouch=String(touch);
    layout();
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
      let result;
      try{result=mount.apply(this,args);}
      catch(error){
        if(product.cteEditorTest)throw error;
        delete this.tavernHudEntry;
        const owner=this.root.firstElementChild;
        product.beginScene(this,()=>this.root.firstElementChild===owner).fail(error);
        return false;
      }
      const footer=byId('battle-bottom');
      if(this.scene?.world3d&&footer){
        if(this.tavernHudEntry)footer.closest('.battle-screen').dataset.hudPending='true';
        this.ui1=controlRegister(this,footer);
        hudLayout(this,this.ui1,!touchControls());
        resetHintProgress(this.ui1,this.engine.b);
        this.updateHUD(true);
        if(!this.sceneEntry)product.startBattleHudEntry(this);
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
    P.stopBattle=function(...args){
      // The observer callback closes over the battlefield and its canvas.
      this.ui1Observer?.disconnect();
      this.ui1Observer=this.ui1=null;
      return stopBattle.apply(this,args);
    };
    P.updateHUD=function(...args){
      const result=updateHUD.apply(this,args);
      if(this.ui1?.battle.isConnected&&this.engine){
        const hints=hintsFor(this);
        renderActor(this,this.ui1,hints);renderAim3dHud(this);contextual(this,this.ui1,hints);
      }
      return result;
    };
    P.updateChargeDisplay=function(...args){
      const result=updateChargeDisplay.apply(this,args);
      if(this.ui1?.battle.isConnected){
        if(this.charging)attr(this.ui1.battle,'data-ui-phase','charge');
      }
      return result;
    };
    P.open=function(...args){
      const result=open.apply(this,args);
      mountGraphicsSettings(this);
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
          if(rest.parent!==layer){
            if(!maintenance)layer.classList.add('ui2-camp-layer');
            updateRestView(rest,layer,maintenance?'maintenance':'camp');
          }
        }
        complete(hintsFor(this),'camp');
      }
      return result;
    };
  };
}
