import {mountAimInstrument} from './aim-instrument.mjs';

// The same nodes own selection, quest feedback, meters and pointer gestures
// on both layouts. Park only the touch controls and restore them in place.
const id=name=>document.getElementById(name);
function group(name){
  const el=document.createElement('div');
  el.className='ui4-'+name;
  return el;
}
function hidden(el,value){
  if(el.hidden!==value)el.hidden=value;
}
function mountHud(app,ui){
  const {battle,footer,party,aim3d}=ui;
  const head=battle.querySelector('.battle-head'),turn=id('turn-text');
  const column=group('party'),map=group('map'),keys=group('keys'),sight=group('sight');
  keys.id='battle-shortcuts';
  app.ui1Observer.observe(keys);
  const left=group('pad'),right=group('actions'),tab=document.createElement('kbd');
  const reset=id('camera-reset'),status=id('combat-status'),skills=id('combat-skills');
  const wind=battle.querySelector('.tv-wind'),vitals=footer.querySelector('.hud-vitals');
  const echo=document.createElement('i');
  echo.className='hp-echo';echo.setAttribute('aria-hidden','true');id('hp-fill').before(echo);
  turn.classList.add('ui4-turn');
  tab.textContent='Tab';tab.setAttribute('aria-hidden','true');
  column.append(tab,party,id('allied-roster'));
  map.append(id('minimap-dock'),reset,wind);
  sight.hidden=true;
  const projectAim=mountAimInstrument(sight);
  sight.append(aim3d.angle,aim3d.charge);
  left.append(aim3d.stick,id('move-lock'),aim3d.view,battle.querySelector('[data-action=search]'),
    id('aim-view-toggle'),id('stance-toggle'));
  right.append(id('fire'),id('jump'),battle.querySelector('[data-action=defend]'));
  battle.append(turn,column,map,sight,ui.guide);
  footer.className='ui4-deck';
  footer.replaceChildren(skills);
  const groups=[head,turn,map,column,footer];
  for(const node of [...groups,left,keys])node.classList.add('ui4-group');
  return {map,keys,wind,sight,reset,tab,skills,status,turn,groups,echo,projectAim,
    left,right,column,vitals,touchLabel:app.scene.canvas.getAttribute('aria-label')};
}

export function hudLayout(app,ui,desktop){
  if(!ui.aim3d||ui.desktop===desktop)return;
  const d=ui.hud??=mountHud(app,ui);
  const {battle,footer}=ui;
  ui.desktop=desktop;
  battle.toggleAttribute('data-desktop',desktop);
  d.groups[5]=desktop?d.keys:d.left;
  if(desktop){
    d.left.remove();d.right.remove();
    battle.append(d.keys);
    app.scene.canvas.setAttribute('aria-describedby',d.keys.id);
    footer.append(d.vitals,d.status);
  }else{
    d.keys.remove();
    app.scene.canvas.removeAttribute('aria-describedby');
    battle.append(d.left);
    footer.append(d.right);
    d.column.append(d.vitals,d.status);
  }
  for(const node of d.groups)node.inert=false;
  app.scene.canvas.setAttribute('aria-label',desktop?
    '전장':d.touchLabel);
  applyHudScale(app);
}

export function applyHudScale(app,key=app.ui1?.desktop?'desktopHud':'touchHud',value=app.profile.settings[key]){
  const ui=app.ui1;
  if(!ui||key!==(ui.desktop?'desktopHud':'touchHud'))return;
  const scale=globalThis.HonroProfileStore.controlScale(key,value);
  ui.battle.style.setProperty('--hud',scale);
  ui.scale=scale;
  app.scene.actingMarkerCover=null;
}

export function aimInstruments(app,state){
  const {battle,hud:d,aim3d}=app.ui1;
  const {scene,engine:e}=app;
  battle.toggleAttribute('data-poor-aim',!!(state.aiming&&scene.pred?.insufficientFocus));
  const shown=!!(state.aiming&&scene.artilleryVisible&&e.active&&!e.active.search&&!e.active.retreat);
  hidden(d.reset,scene.directView()||state.aiming||!!scene.priorityCamera);
  hidden(d.sight,!shown);
  hidden(d.wind,shown||scene.directView()||!app.canInput()||e.noncombatWalk());
  if(!shown||!app.ui1.desktop)return;
  const last=e.b.lastShots?.[e.active.id]?.power;
  const history=Number.isFinite(last)?Math.round(last*100)+'%':'';
  aim3d.charge.toggleAttribute('data-previous',!!history);
  if(aim3d.charge.style.getPropertyValue('--previous')!==history)aim3d.charge.style.setProperty('--previous',history);
}
// Read the same gates as the keyboard and canvas listeners. E on an
// interactable, Tab, skill numbers and G have their own physical anchors.
export function shortcuts(app){
  const {engine:e,scene:s,charging}=app,u=e.active,keys=[];
  if(s.uiBlocked())return keys;
  const left=s.leftPress(),ready=app.canInput(),direct=s.directView(),aim=s.aimMode();
  if(!direct&&aim){
    const range=s.aim3dHud().range;
    keys.push(!range||range[0]===range[1]?['A D / ← →','방위']:['WASD / 방향키','조준']);
  }else if(s.moveInput())keys.push(['WASD / 방향키','이동']);
  if(left==='charge')keys.push(['마우스',aim?'조준':'시점']);
  else if(!direct&&!left&&aim)keys.push(['드래그','조준']);
  else if(!direct&&!left&&s.canPanScreen())keys.push(['드래그','화면 이동']);
  if(!direct)keys.push([left==='charge'?'Ctrl+마우스':'Ctrl+드래그','회전']);
  keys.push(['휠','확대·축소']);
  if(charging){
    const key=app.spacePress?.charge?'Space':left==='charge'?'좌클릭':null;
    const skill=globalThis.HONRO_CORE.SKILLS[app.selected];
    if(key&&skill&&app.chargeInputValid()&&app.chargeReady(app.hudSkillPower(u,skill.id)))keys.push([key,'놓아 발사']);
  }else{
    const action=app.flightAction()||(app.chargeReady()&&'충전');
    if(left==='lock')keys.push(['좌클릭','마우스 잠금']);
    else if(action&&(left==='charge'||left==='follow'))keys.push(['좌클릭',action]);
    if(!app.spacePress){
      if(app.spaceJumps()){
        if(app.canJump())keys.push(['Space','도약']);
      }else if(action)keys.push(['Space',action]);
    }
    const follow=app.flightAction(true);
    if(follow&&!globalThis.HonroInteractions.nearest(app))keys.push(['E',follow]);
  }
  keys.push(['Esc',document.fullscreenElement?'전체화면 해제':
    s.canEscapeAim()?charging?'취소':direct?'잠금 해제':'조준 해제':s.inspectUnitId?'정보 닫기':'일시정지']);
  if(s.canToggleDirect())keys.push(['V',s.directOverview()?'현장 복귀':'전술 조망']);
  if(s.canToggleAim())keys.push(['Z',e.b.tvMoveLocked||charging?'조준 해제':'조준']);
  if(s.canRightView())keys.push(['우클릭',app.tvFirstPerson?'어깨너머':'1인칭']);
  else if(s.canResumeLock())keys.push(['우클릭','마우스 잠금']);
  if(s.canToggleStance())keys.push(['Q',e.stance.current(u)?'태세 해제':e.stance.available(u).label]);
  if(ready&&!e.searchReason(u))keys.push(['R','수색']);
  if(app.canDefend())keys.push(['F',u.search||u.retreat?'차례 마치기':'수비']);
  return keys;
}
export function hudStatus(app,ui,u,hints){
  const d=ui.hud,e=app.engine;
  if(ui.battle.hasAttribute('data-ui-cinematic'))return;
  const active=!document.hidden&&!app.modal.classList.contains('open')&&!app.dialogue&&!app.done;
  ui.battle.toggleAttribute('data-still',!active);
  feedback(d,u,e.b,active);
  const blocked=!app.canInput()||!!(u.search||u.retreat);
  ui.battle.toggleAttribute('data-unavailable',blocked);
  ui.battle.toggleAttribute('data-search',!!u.search);
  const showKeys=ui.desktop&&hints.on&&!app.scene.uiBlocked();
  ui.battle.toggleAttribute('data-keys',showKeys);
  hidden(d.tab,!showKeys||!app.nextHero());
  const guide=app.scene.missionGuide;
  const goal=guide&&(guide.progress||guide.feedbackRole==='protect')?guide.title:'';
  if(app.scene.questCard&&app.scene.questCard.dataset.goal!==goal)app.scene.questCard.dataset.goal=goal;
  app.scene.questCard?.toggleAttribute('data-recall',showKeys&&globalThis.HonroTopview.canRecallQuest(app));
  if(!ui.desktop)return;
  const keys=showKeys?shortcuts(app):[],signature=JSON.stringify(keys);
  if(signature===d.keyList)return;
  d.keyList=signature;
  d.keys.toggleAttribute('data-paired',keys.length>4);
  d.keys.replaceChildren(...keys.map(([key,action])=>{
    const row=document.createElement('div'),cap=document.createElement('kbd');
    cap.textContent=key;row.append(cap,action);
    return row;
  }));
}

// The existing dialogue owner locks game input. Only HUD hit areas and focus
// need to follow the visual boundary. A reversed transition cancels the old one.
export function cinematicGroups(ui,leaving,restoreFocus){
  const d=ui.hud;
  if(!d)return;
  for(const group of d.groups)group.inert=true;
  if(leaving)return;
  const transitions=d.groups.flatMap(group=>group.getAnimations()
    .filter(a=>a.transitionProperty==='transform').map(a=>a.finished));
  Promise.allSettled(transitions).then(()=>{
    if(ui.hud!==d||!ui.battle.isConnected||ui.battle.hasAttribute('data-ui-cinematic'))return;
    for(const group of d.groups)group.inert=false;
    restoreFocus();
  });
}

function feedback(d,u,b,active){
  const previous=d.previous,hp=Math.max(0,u.hp)/u.maxHp,focus=u.focus/u.maxFocus;
  const ready=!!(u.jucheonReady||u.harmony);
  const turn=d.turn.textContent;
  if(previous&&previous.hp===hp&&previous.focus===focus&&previous.actor===u.id&&
    previous.ready===ready&&previous.shot===b.shot&&previous.turn===turn)return;
  if(active&&previous&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    if(previous.turn!==turn)d.turn.animate([{opacity:.45,scale:'.95'},{opacity:1,scale:'1'}],280);
    if(previous.actor===u.id){
      if(hp<previous.hp){
        const echo=d.echo;
        echo.style.width=100*previous.hp+'%';
        echo.animate([{opacity:.85},{opacity:0}],{duration:540,easing:'ease-out'});
      }else if(hp>previous.hp){
        id('hp-fill').animate([{opacity:.54},{opacity:1}],360);
      }
      if(focus<previous.focus)id('mp-fill').animate([{opacity:.5},{opacity:1}],340);
      if(ready&&!previous.ready)d.status.animate([{opacity:.45,scale:'1.1'},{opacity:1,scale:'1'}],240);
      if(previous.shot!==b.shot&&b.side===0)d.skills.querySelector('.selected')?.animate([{opacity:.5},{opacity:1}],220);
    }
  }
  d.previous={actor:u.id,hp,focus,ready,shot:b.shot,turn};
}
