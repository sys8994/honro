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
export function desktopLayout(app,ui,desktop){
  if(!ui.aim3d||!!ui.desktop===desktop)return;
  const {battle,footer,party,aim3d}=ui;
  battle.toggleAttribute('data-desktop',desktop);
  app.scene.desktopAimHud=desktop;
  if(!desktop){
    ui.desktop.restore();
    ui.desktop=null;
    return;
  }
  const head=battle.querySelector('.battle-head'),turn=id('turn-text'),mini=id('minimap-dock');
  const column=group('party'),map=group('map'),keys=group('keys'),sight=group('sight');
  const tab=document.createElement('kbd'),wind=battle.querySelector('.tv-wind');
  const {angle,charge}=aim3d,reset=id('camera-reset'),status=id('combat-status');
  const skills=id('combat-skills'),park=document.createDocumentFragment(),homes=[];
  function move(node,to){
    if(!node)return;
    const slot=document.createComment('');
    node.before(slot);homes.push([slot,node]);to.append(node);
  }
  const oldClass=footer.className;
  footer.className='ui4-deck';
  turn.classList.add('ui4-turn');
  tab.textContent='Tab';tab.setAttribute('aria-hidden','true');
  column.append(tab);
  sight.hidden=true;
  battle.append(column,map,keys,sight);
  move(turn,battle);move(party,column);move(id('allied-roster'),column);
  move(status,footer);move(skills,footer);move(mini,map);move(reset,map);
  const projectAim=mountAimInstrument(sight);
  move(angle,sight);move(wind,map);move(charge,sight);move(ui.guide,battle);
  for(const node of [footer.querySelector('.hud-roster'),footer.querySelector('.hud-controls-row'),
    aim3d.view,id('stance-toggle'),id('aim-view-toggle')])move(node,park);
  const label=app.scene.canvas.getAttribute('aria-label');
  app.scene.canvas.setAttribute('aria-label','전장. 이동 WASD, 동행 전환 Tab, 기예 선택 1–4, 일시정지 Esc');
  const echo=document.createElement('i');
  echo.className='hp-echo';echo.setAttribute('aria-hidden','true');id('hp-fill').before(echo);
  const groups=[head,turn,map,column,footer,keys];
  for(const node of groups)node.classList.add('ui4-group');
  ui.desktop={map,keys,wind,sight,reset,tab,skills,status,turn,groups,echo,projectAim,restore(){
    echo.remove();reset.hidden=false;wind.hidden=false;
    for(const name of ['first-person','bow-view','poor-aim','search','still','unavailable'])battle.removeAttribute('data-'+name);
    for(const node of groups)node.classList.remove('ui4-group');
    for(const [slot,node] of homes.reverse())slot.replaceWith(node);
    for(const group of this.groups)group.inert=false;
    for(const node of [column,map,keys,sight])node.remove();
    footer.className=oldClass;
    turn.classList.remove('ui4-turn');
    app.scene.canvas.setAttribute('aria-label',label);
  }};
}

export function aimInstruments(app,state){
  const {battle,desktop:d,aim3d}=app.ui1;
  const {scene,engine:e}=app,first=scene.firstPersonView(state.aiming);
  if(battle.hasAttribute('data-ui-cinematic'))return;
  battle.toggleAttribute('data-poor-aim',!!(state.aiming&&scene.pred?.insufficientFocus));
  const shown=!!(state.aiming&&scene.artilleryVisible&&e.active&&!e.active.search&&!e.active.retreat);
  battle.toggleAttribute('data-first-person',first);
  battle.toggleAttribute('data-bow-view',first&&e.active?.cls==='archer');
  hidden(d.reset,scene.directView()||state.aiming||!!scene.priorityCamera);
  hidden(d.sight,!shown);
  hidden(d.wind,shown||scene.directView()||!app.canInput()||e.noncombatWalk());
  if(!shown)return;
  const last=e.b.lastShots?.[e.active.id]?.power;
  const history=Number.isFinite(last)?Math.round(last*100)+'%':'';
  aim3d.charge.toggleAttribute('data-previous',!!history);
  if(aim3d.charge.style.getPropertyValue('--previous')!==history)aim3d.charge.style.setProperty('--previous',history);
}
function shortcuts(app,u,hints){
  const {engine:e,scene:s,charging}=app,b=e.b;
  if(!hints.on||app.dialogue||app.done||app.modal.classList.contains('open'))return [];
  if(!app.canInput()){
    const action=e.iceGourdReady()?'폭발':e.canTurnArrow()?'선회':b.phase==='flight'&&
      b.projectiles.some(p=>p.owner===u.id&&p.mode==='warriorDive'&&!p.dived)?'급강하':null;
    return action?[[action==='폭발'?(s.directView()?'좌클릭':'Space'):'E',action]]:[];
  }
  const aim=s.aimMode(),direct=s.directView(),overview=s.directOverview();
  const combat=!e.noncombatWalk();
  const restricted=u.search||u.retreat;
  const canAim=combat&&!restricted&&e.canAim()&&!s.priorityCamera;
  const mouse=direct||s.fpsAimLocked;
  const skill=globalThis.HONRO_CORE.SKILLS[app.selected];
  if(charging){
    const shot=app.spatialCharge;
    const payable=skill&&(!shot?.rendered||e.canAfford(skill,u,shot.power));
    return payable?[[mouse?'좌클릭':'Space','놓아 발사'],['Esc','취소']]:[['Esc','취소']];
  }
  const finish=combat&&(!u.platformDrop||u.platformDrop.phase==='land')&&['F',restricted?'차례 마치기':'수비'];
  const search=combat&&!restricted&&!e.searchReason(u)&&['R','수색'];
  const jump=combat&&(!aim||direct)&&e.grounded(u)&&u.moveLeft>=e.jumpCost(u)&&u.meleeFollow!=='ready'&&['Space','도약'];
  const camera=direct?['V','전술 조망']:overview?['V','현장 복귀']:canAim&&['Z',aim?'조준 해제':'조준'];
  const lock=direct&&!s.fpsAimLocked&&canAim&&['좌클릭','마우스 잠금'];
  const goal=s.missionGuide?.id&&['G','혼의 인도'];
  if(restricted)return [finish,jump,camera,goal].filter(Boolean);
  if(lock)return [lock,search,finish,camera,jump,goal].filter(Boolean).slice(0,4);
  if(!aim)return [camera,jump,search,finish,goal].filter(Boolean).slice(0,4);
  const ready=canAim&&skill&&!skill.passive&&e.grounded(u)&&e.skillAllowed(skill,u)&&
    !e.cooldownLeft(u,skill.id)&&e.canAfford(skill,u,0);
  const charge=ready&&[mouse?'좌클릭':'Space','충전'];
  const eye=canAim&&['우클릭',app.tvFirstPerson?'어깨너머':'1인칭'];
  const stance=canAim&&e.stance.available(u)&&['Q','태세'];
  return [charge,finish,ready?eye:search,ready?stance:eye,camera,goal].filter(Boolean).slice(0,4);
}
export function desktopStatus(app,ui,u,hints,players){
  const d=ui.desktop,e=app.engine;
  if(ui.battle.hasAttribute('data-ui-cinematic'))return;
  const active=!document.hidden&&!app.modal.classList.contains('open')&&!app.dialogue&&!app.done;
  ui.battle.toggleAttribute('data-still',!active);
  feedback(d,u,e.b,active);
  const blocked=!app.canInput()||!!(u.search||u.retreat);
  ui.battle.toggleAttribute('data-unavailable',blocked);
  ui.battle.toggleAttribute('data-search',!!u.search);
  hidden(d.tab,players.filter(v=>!v.dead&&!v.acted).length<2||!app.canInput()||!hints.on);
  const guide=app.scene.missionGuide;
  const goal=guide&&(guide.progress||guide.feedbackRole==='protect')?guide.title:'';
  if(app.scene.questCard&&app.scene.questCard.dataset.goal!==goal)app.scene.questCard.dataset.goal=goal;
  const keys=shortcuts(app,u,hints),signature=JSON.stringify(keys);
  if(signature===d.keyList)return;
  d.keyList=signature;
  d.keys.replaceChildren(...keys.map(([key,action])=>{
    const row=document.createElement('div'),cap=document.createElement('kbd');
    cap.textContent=key;row.append(cap,action);
    return row;
  }));
}

// The existing dialogue owner locks game input. Only HUD hit areas and focus
// need to follow the visual boundary. A reversed transition cancels the old one.
export function cinematicGroups(ui,leaving,restoreFocus){
  const d=ui.desktop;
  if(!d)return;
  for(const group of d.groups)group.inert=true;
  if(leaving)return;
  const transitions=d.groups.flatMap(group=>group.getAnimations()
    .filter(a=>a.transitionProperty==='transform').map(a=>a.finished));
  Promise.allSettled(transitions).then(()=>{
    if(ui.desktop!==d||!ui.battle.isConnected||ui.battle.hasAttribute('data-ui-cinematic'))return;
    for(const group of d.groups)group.inert=false;
    restoreFocus();
  });
}

function feedback(d,u,b,active){
  const previous=d.vitals,hp=Math.max(0,u.hp)/u.maxHp,focus=u.focus/u.maxFocus;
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
  d.vitals={actor:u.id,hp,focus,ready,shot:b.shot,turn};
}
