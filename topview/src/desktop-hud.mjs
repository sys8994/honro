import {bowPlane} from './body.mjs';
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
  const column=group('party'),map=group('map'),sight=group('sight');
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
  sight.append(aim3d.angle);
  const jump=id('jump'),search=battle.querySelector('[data-action=search]'),defend=battle.querySelector('[data-action=defend]');
  const stance=id('stance-toggle'),fire=id('fire'),aim=id('move-lock'),eye=id('aim-view-toggle');
  const context=document.createElement('small');
  context.className='view-context';
  left.append(aim,aim3d.view,eye,context);
  right.append(jump,search,defend,stance,fire);
  const bindings=new Map();
  for(const button of [aim,aim3d.view,eye,jump,search,defend,stance,fire]){
    bindings.set(button,button.getAttribute('aria-keyshortcuts'));
    const cap=document.createElement('kbd');
    cap.setAttribute('aria-hidden','true');
    button.append(cap);
  }
  battle.append(turn,column,map,left,sight,ui.guide);
  footer.className='ui4-deck';
  footer.replaceChildren(skills);
  const groups=[head,turn,map,column,footer,left];
  for(const node of groups)node.classList.add('ui4-group');
  return {bindings,map,aim,eye,jump,search,defend,stance,fire,context,wind,sight,reset,tab,skills,status,turn,groups,echo,projectAim,
    left,right,column,vitals,touchLabel:app.scene.canvas.getAttribute('aria-label')};
}

export function hudLayout(app,ui,desktop){
  if(!ui.aim3d||ui.desktop===desktop)return;
  const d=ui.hud??=mountHud(app,ui);
  const {battle,footer}=ui;
  ui.desktop=desktop;
  battle.toggleAttribute('data-desktop',desktop);
  if(desktop){
    ui.aim3d.stick.remove();
    d.left.append(d.sight);
    d.right.append(d.jump,d.search,d.defend,d.stance,d.fire);
    d.right.classList.add('ui4-group');
    d.groups.push(d.right);
    battle.append(d.right);
    footer.append(d.vitals,d.status);
  }else{
    if(d.groups.at(-1)===d.right)d.groups.pop();
    d.right.classList.remove('ui4-group');
    // A hybrid device can switch layouts in the middle of a stance or shot.
    for(const [button,binding] of d.bindings){
      if(binding)button.setAttribute('aria-keyshortcuts',binding);
      else button.removeAttribute('aria-keyshortcuts');
      button.lastElementChild.textContent='';
    }
    d.aim.setAttribute('aria-label','조준 모드');
    d.eye.setAttribute('aria-label','시점 전환');
    d.fire.setAttribute('aria-label','누른 채 충전, 놓아 발사');
    delete d.stance.dataset.stance;
    battle.append(d.sight);
    d.left.append(ui.aim3d.stick,d.aim,ui.aim3d.view,d.search,d.eye,d.stance);
    d.right.append(d.fire,d.jump,d.defend);
    footer.append(d.right);
    d.column.append(d.vitals,d.status);
  }
  for(const node of d.groups)node.inert=false;
  app.scene.canvas.setAttribute('aria-label',desktop?'전장':d.touchLabel);
  applyHudScale(app);
  globalThis.HonroTopview.showLock();
}

export function applyHudScale(app,key=app.ui1?.desktop?'desktopHud':'touchHud',value=app.profile.settings[key]){
  const ui=app.ui1;
  if(!ui||key!==(ui.desktop?'desktopHud':'touchHud'))return;
  const scale=globalThis.HonroProfileStore.controlScale(key,value);
  ui.battle.style.setProperty('--hud',scale);
  ui.scale=scale;
  app.scene.actingMarkerCover=null;
}

export function windDial(app,u){
  const G=globalThis,product=G.HonroTopview;
  const hud=app.ui1?.hud,scene=app.scene,e=app.engine;
  if(!u||hud&&(app.dialogue||app.done||!app.canInput()||e.noncombatWalk()||scene.directView()||scene.aimMode()))return;
  const dial=hud?.wind??document.querySelector('.tv-wind');if(!dial)return;
  const sk=G.HONRO_CORE.SKILLS[app.selected]||G.HONRO_CORE.SKILLS.A01;
  const muzzle=e.projectileOrigin(u,sk,u.angle,app.charging?app.power:u.lastPower);
  const v=e.forceSample({...muzzle,wind:sk.wind,gravityScale:sk.gravity??1,skill:sk.id,mode:sk.mode});
  const screen=(scene?.directionProjection?.(u,bowPlane)||product.projection).forward(v.x,v.y);
  const strength=Math.round(Math.hypot(v.x,v.y));
  const angle=(Math.atan2(screen.x,-screen.y)*180/Math.PI+360)%360;
  const label=strength?['북','북동','동','남동','남','남서','서','북서'][Math.round(angle/45)%8]+' '+strength:'잔잔';
  const sig=label+'|'+Math.round(angle);
  if(dial.dataset.reading===sig)return;
  dial.dataset.reading=sig;dial.dataset.calm=String(!strength);
  dial.style.setProperty('--bearing',angle+'deg');dial.style.setProperty('--reach',Math.min(1,strength/160).toFixed(2));
  dial.querySelector('small').textContent=label;dial.setAttribute('aria-label','바람 '+label);
}

export function aimInstruments(app,state){
  const {battle,hud:d}=app.ui1;
  const {scene,engine:e}=app;
  battle.toggleAttribute('data-poor-aim',!!(state.aiming&&scene.pred?.insufficientFocus));
  const shown=!!(state.aiming&&scene.artilleryVisible&&e.active&&!e.active.search&&!e.active.retreat);
  hidden(d.reset,scene.directView()||state.aiming||!!scene.priorityCamera);
  hidden(d.sight,!shown);
  hidden(d.wind,shown||scene.directView()||!app.canInput()||e.noncombatWalk());
}

// Only the active binding gets a keycap. An unlocked HUD press need not
// have a canvas shortcut (e.g. the first click in direct view locks the mouse).
function buttonState(button,caption,key,label){
  if(button.disabled)key='';
  const cap=button.lastElementChild;
  if(cap.textContent!==key||!key&&button.hasAttribute('aria-keyshortcuts')){
    cap.textContent=key;
    const bindings=key.split(' · ').filter(k=>k==='Space'||/^[A-Z]$/.test(k));
    if(bindings.length)button.setAttribute('aria-keyshortcuts',bindings.join(' '));
    else button.removeAttribute('aria-keyshortcuts');
  }
  if(button.dataset.caption!==caption)button.dataset.caption=caption;
  if(label&&button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
}
function actionButtons(app,d){
  const {engine:e,scene:s,charging,spacePress}=app,u=e.active;
  const left=s.leftPress(),direct=s.controlStyle()==='direct',jump=app.spaceJumps();
  const stance=e.stance.current(u),available=e.stance.available(u);
  const finish=u?.search||u?.retreat;
  buttonState(d.jump,'도약',jump&&!spacePress?'Space':'');
  buttonState(d.search,'수색','R');
  buttonState(d.defend,finish?'종료':'수비','F');
  const title=stance?'태세 해제':available?.label||'태세';
  buttonState(d.stance,stance?'해제':available?.label.split(' ')[0]||'태세','Q',title);
  if(direct)buttonState(app.ui1.aim3d.view,s.directOverview()?'현장':'조망','V');
  else{
    const aiming=e.b.tvMoveLocked||charging;
    buttonState(d.aim,aiming?'전술':'포격','Z',aiming?'조준 해제':'조준');
  }
  buttonState(d.eye,app.tvFirstPerson?'어깨':'1인칭','우클릭',app.tvFirstPerson?'어깨너머':'1인칭');
  const action=app.fieldAction||e.b.phase==='flight'&&app.flightAction();
  // E can still follow up while a camera owns the field click.
  const follow=app.fieldAction||e.b.phase==='flight'&&app.flightAction(true);
  const interact=follow&&(!!app.fieldAction||!globalThis.HonroInteractions.nearest(app));
  let key='';
  if(charging){
    if(app.chargeInputValid()&&app.chargeReady(app.hudSkillPower(u,app.selected)))
      key=spacePress?.charge?'Space':app.firePointer!=null||left==='charge'?'좌클릭':'';
  }else{
    if(!jump&&!spacePress)key='Space';
    if(left==='charge'||left==='follow')key=key?'Space · 좌':'좌클릭';
    if(interact&&action===follow)key=key?key+' · E':'E';
  }
  buttonState(d.fire,action||'발사',key,action||(charging?'놓아 발사':'누른 채 충전, 놓아 발사'));
  let hint='';
  if(interact&&action!==follow)hint='E '+follow;
  else if(s.canEscapeAim()){
    if(document.fullscreenElement)hint='Esc 전체화면 해제';
    else hint=charging?'Esc 취소':s.directView()?'Esc 잠금 해제':'Esc 조준 해제';
  }else if(left==='lock')hint=s.canResumeLock()?'우클릭 잠금':'좌클릭 잠금';
  if(d.context.textContent!==hint)d.context.textContent=hint;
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
  if(ui.desktop)actionButtons(app,d);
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
