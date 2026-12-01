const G=globalThis;
const byId=id=>document.getElementById(id);
const mediaTouch=matchMedia('(any-pointer: coarse)');
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const hintKey='honro-topview-context-hints-v1';
const moveKeys=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD']);
const phrases={
  move:['방향키 또는 우클릭으로 이동','왼쪽 패드를 밀어 이동'],
  aim:['Z로 조준하고 지점을 클릭','조준을 누른 뒤 패드를 밀어 조준'],
  fire:['Space를 누르고 있다가 놓아 발사','충전륜을 누르고 있다가 떼어 발사'],
  camera:['Ctrl을 누른 채 드래그하여 시점 회전','두 손가락을 움직여 시점 회전'],
  interact:['가까이에서 E를 눌러 상호작용','가까이에서 표시된 행동을 누르기'],
  camp:['모닥불에서 동행의 기예와 장비를 준비','모닥불에서 동행의 기예와 장비를 준비']
};
function loadHints(){
  try{
    const saved=JSON.parse(localStorage.getItem(hintKey));
    return {on:saved?.on!==false,relearn:saved?.relearn===true,done:new Set(Array.isArray(saved?.done)?saved.done:[])};
  }catch{return {on:true,relearn:false,done:new Set()};}
}
function storeHints(hints){
  try{localStorage.setItem(hintKey,JSON.stringify({on:hints.on,relearn:hints.relearn,done:[...hints.done]}));}catch{}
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
function controlRegister(app,footer){
  const prior=footer.querySelector('.hud-roster');
  const radial=footer.querySelector('.radial-actions');
  const oldControls=footer.querySelector('.hud-controls-row');
  const vitals=footer.querySelector('.hud-vitals');
  const stick=byId('joystick'),fire=byId('fire'),slots=byId('combat-skills');
  const party=byId('hero-switches'),status=byId('combat-status');
  const instrument=section('ui1-instruments'),keys=section('ui1-keys'),wheel=section('ui1-wheel');
  const guide=section('ui1-hint');guide.setAttribute('role','status');guide.hidden=true;
  keys.append(byId('move-lock'),radial.querySelector('.honro-defend'));
  wheel.append(fire,byId('read-aim'));instrument.append(keys,wheel);
  const pad=section('ui1-pad');
  pad.append(stick,stick.querySelector('.tv-wind'));
  footer.classList.remove('arcfall-hud','honro-compact-hud');footer.classList.add('ui1-console');
  for(const [el,old] of [[vitals,'hud-vitals'],[slots,'skill-strip'],[party,'hero-switches']]){
    el.classList.remove(old);el.classList.add('ui1-'+old);
  }
  for(const button of [fire,...keys.children])button.classList.remove('fire-button','movement-button');
  // Keep native events, pointer capture, accessible Names and actual input IDs.
  keys.firstElementChild.querySelector('.fire-inner span').textContent='조준';
  fire.setAttribute('aria-keyshortcuts','Space');
  footer.append(guide,status,party,pad,slots,vitals,instrument);
  prior.remove();oldControls.remove();
  const battle=footer.closest('.battle');battle.classList.add('ui1-battle');
  const reset=byId('camera-reset');
  if(reset){battle.append(reset);reset.classList.add('ui1-camera-reset');}
  const scene=app.scene;
  const observer=new ResizeObserver(()=>{
    battle.style.setProperty('--ui-deck',footer.offsetHeight+'px');
    const deck=footer.getBoundingClientRect(),canvas=scene.canvas.getBoundingClientRect();
    scene.uiMarkerBounds={left:deck.left-canvas.left,right:deck.right-canvas.left,top:deck.top-canvas.top};
  });
  observer.observe(footer);observer.observe(scene.canvas);app.ui1Observer?.disconnect();app.ui1Observer=observer;
  return {battle,footer,guide,party,fire};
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
  const skill=G.HONRO_CORE.SKILLS[app.selected];
  if(skill)ui.fire.style.setProperty('--ui-skill',skill.color||'#b5a375');
  const phase=b.phase;
  attr(ui.battle,'data-ui-phase',app.dialogue?'story':app.done?'result':app.charging?'charge':
    ['flight','review'].includes(phase)?'resolve':b.side!==0||['enemy','ally','summon'].includes(phase)?'enemy':app.scene.aimMode?.()?'aim':'move');
  if(!ui.battle.hasAttribute('data-ui-cinematic'))ui.footer.inert=!!app.dialogue;
}
function showHint(host,id,hints){
  const line=id&&hints.on&&!hints.done.has(id)?phrases[id]:null;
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
  if(!hints.on||app.debugMode||!hints.relearn&&(b.honroStage!==1||app.training||app.profile.cleared[1])){ui.guide.hidden=true;return;}
  const travelled=ui.moveStart;
  if(travelled&&e.unit(travelled.id)?.tvStride>travelled.stride+2)complete(hints,'move');
  const fired=b.shots>(hints.relearn?ui.shotStart:0);
  if(fired||ui.aimRequested&&app.scene.aimMode?.())complete(hints,'aim');
  if(fired)complete(hints,'fire');
  if(ui.interaction?.collected)complete(hints,'interact');
  if(!app.canInput()||app.charging){ui.guide.hidden=true;return;}
  const interact=byId('context-interact')?.querySelector('button:not(:disabled)');
  const pending=interact&&!hints.done.has('interact')?'interact':['move','aim','fire','camera'].find(id=>!hints.done.has(id));
  // A hint is offered initially and once more after a later turn. The setting explicitly rearms it.
  if(ui.hintOffer?.id!==pending)ui.hintOffer={id:pending,first:b.round,time:performance.now()};
  const offer=ui.hintOffer;
  if(b.round>offer.first&&offer.last===undefined){offer.last=b.round;offer.time=performance.now();}
  const active=interact&&pending==='interact'||performance.now()-offer.time<12000;
  showHint(ui.guide,active?pending:null,hints);
}
function mountGuideSettings(app,hints){
  if(app.modalKind!=='settings-dialog'||app.settingsPage!=='play'||app.practiceProfile)return;
  const root=app.modal.querySelector('.menu-body');
  if(!root||root.querySelector('[data-ui1-hints]'))return;
  const area=document.createElement('section');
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
  if(app.modalKind!=='training-dialog')return;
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
  return G.HonroRestJourney.restNext(app)?.stageId??app.profile.lastStage??1;
}

function mountRest(app,screen){
  const previous=screen.querySelector('.rest-landscape'),old=previous?.querySelector('.rest-world');
  if(!old||restStage(app)>10)return false;
  G.HonroRestJourney.stopMotion(app);
  // The native panorama owns pan and pinch on its former display node.
  const landscape=previous.cloneNode(false);
  landscape.removeAttribute('style');landscape.append(...previous.childNodes);previous.replaceWith(landscape);
  screen.classList.add('ui2-rest');
  const people=new Map(),targets=section('ui2-rest-targets');
  const fire=old.querySelector('.rest-fire');
  fire.removeAttribute('style');targets.append(fire);
  const response=section('ui2-rest-response');response.hidden=true;response.setAttribute('role','status');
  for(const button of old.querySelectorAll('.rest-person')){
    const cls=button.dataset.class;
    button.removeAttribute('style');button.querySelector('canvas')?.remove();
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
  const depart=landscape.querySelector('.rest-next:not(:disabled)');
  if(depart)depart.textContent='출정';
  let rest=app.ui2Rest;
  if(!rest){
    const view=section('ui2-rest-view'),status=section('ui2-rest-status');
    const canvas=document.createElement('canvas');canvas.className='ui2-rest-canvas';canvas.setAttribute('aria-hidden','true');
    status.setAttribute('role','status');status.textContent='쉼터를 준비하는 중';view.append(canvas,status);
    rest={view,renderer:null,mode:'rest',parent:landscape,controls:null};app.ui2Rest=rest;
    import('./ui2-rest.mjs').then(module=>module.buildRestView(app,view,canvas)).then(renderer=>{
      if(app.ui2Rest!==rest){renderer?.dispose();return;}
      rest.renderer=renderer;renderer?.attach(rest.parent,rest.mode,rest.controls);
    }).catch(error=>{
      if(app.ui2Rest!==rest)return;
      console.error('Full 3D rest view',error);
      status.textContent='쉼터를 그릴 수 없습니다';view.dataset.ready='failed';
    });
  }
  updateRestView(rest,landscape,'rest',{people,fire});
  return true;
}

function updateRestView(rest,parent,mode,controls=null){
  Object.assign(rest,{parent,mode});
  if(controls)rest.controls=controls;
  if(rest.renderer)rest.renderer.attach(parent,mode,controls);
  else parent.prepend(rest.view);
}

function presentationTransitions(app,hints){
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
      const fire=screen.querySelector('.rest-fire');
      const spatial=mountRest(app,screen);
      if(!spatial&&fire&&hints.on&&app.profile.cleared[1]&&!hints.done.has('camp')){
        const hint=section('ui1-rest-hint');hint.textContent=phrases.camp[0];fire.after(hint);
      }
      if(fromPrologue){
        fromPrologue=false;
        const title=section('ui1-act-title');title.textContent='1막';title.setAttribute('role','status');
        screen.append(title);setTimeout(()=>title.remove(),1800);
      }
    }
    if(app.ui2Rest&&!screen.matches('.ui2-rest,.camp-screen')){
      app.ui2Rest.renderer?.dispose();app.ui2Rest=null;
    }
    if(screen.matches('.rest-screen,.battle-screen,.journey-screen')&&!reducedMotion()&&!document.hidden){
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
  if(!shot){
    host?.remove();delete ui.battle.dataset.uiCinematic;ui.footer.inert=!!app.dialogue;
    if(!app.dialogue&&!app.modal.classList.contains('open')&&ui.cinematicFocus?.isConnected)ui.cinematicFocus.focus({preventScroll:true});
    ui.cinematicFocus=null;return;
  }
  if(!host){
    ui.cinematicFocus=document.activeElement;
    host=section('ui1-cinematic');host.setAttribute('role','region');host.setAttribute('aria-label','장면 자막');ui.battle.append(host);
  }
  ui.battle.dataset.uiCinematic='true';ui.footer.inert=true;
  const speaker=document.createElement('h2'),line=document.createElement('p'),actions=section('ui1-cinematic-actions');
  speaker.textContent=shot.speaker||'';speaker.hidden=!shot.speaker;
  line.textContent=shot.line||'';line.setAttribute('aria-live','polite');
  for(const [label,action] of [['이전',shot.previous],['건너뛰기',shot.skip],['다음',shot.next]]){
    if(typeof action!=='function')continue;
    const button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=action;actions.append(button);
  }
  host.replaceChildren(speaker,line,actions);
  actions.lastElementChild?.focus({preventScroll:true});
}
export function bindUi(product){
  const configure=product.configure,hints=loadHints();
  product.presentation={reducedMotion,setCinematic:cinematic};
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
      const result=bind.apply(this,args);presentationTransitions(this,hints);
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
        this.ui1=controlRegister(this,footer);
        resetHintProgress(this.ui1,this.engine.b);
        this.updateHUD(true);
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
        renderActor(this,this.ui1);contextual(this,this.ui1,hints);
      }
      return result;
    };
    P.updateChargeDisplay=function(...args){
      const result=updateChargeDisplay.apply(this,args);
      if(this.ui1?.battle.isConnected&&this.charging)this.ui1.battle.dataset.uiPhase='charge';
      return result;
    };
    P.open=function(...args){const result=open.apply(this,args);mountGuideSettings(this,hints);dressModal(this);return result;};
    P.showCamp=function(...args){
      const expanded=this.root.querySelector('.ui1-camp-stats')?.open;
      const result=showCamp.apply(this,args);
      if(this.screen==='camp'){
        dressCamp(this,expanded);
        const layer=this.root.querySelector('.camp-screen');
        if(layer&&this.ui2Rest){layer.classList.add('ui2-camp-layer');updateRestView(this.ui2Rest,layer,'camp');}
        if(!this.debugMode)complete(hints,'camp');
      }
      return result;
    };
  };
}
