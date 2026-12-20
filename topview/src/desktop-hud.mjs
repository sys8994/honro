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
  battle.append(column,map,keys,sight);
  move(turn,battle);move(party,column);move(id('allied-roster'),column);
  move(status,footer);move(skills,footer);move(mini,map);move(reset,map);
  move(angle,sight);move(wind,map);move(charge,sight);
  for(const node of [footer.querySelector('.hud-roster'),footer.querySelector('.hud-controls-row'),
    aim3d.view,id('stance-toggle'),id('aim-view-toggle')])move(node,park);
  const label=app.scene.canvas.getAttribute('aria-label');
  app.scene.canvas.setAttribute('aria-label','전장. 이동 WASD, 동행 전환 Tab, 기예 선택 1–4, 일시정지 Esc');
  const echo=document.createElement('i');
  echo.className='hp-echo';echo.setAttribute('aria-hidden','true');id('hp-fill').before(echo);
  const groups=[head,turn,map,column,footer,keys];
  for(const node of groups)node.classList.add('ui4-group');
  ui.desktop={map,keys,wind,sight,reset,tab,skills,status,turn,groups,echo,restore(){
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

// World XY is right/down at yaw zero. Positive launch angles rotate towards -Y.
export function windBearing(x,y,angle){
  if(!x&&!y)return 0;
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return (Math.atan2(x*s+y*c,x*c-y*s)*180/Math.PI+360)%360;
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
  const parent=shown?d.sight:d.map;
  if(d.wind.parentNode!==parent)parent.insertBefore(d.wind,shown?aim3d.charge:null);
  hidden(d.wind,shown?scene.pred?.spatialShape?.kind==='meleeSector':
    scene.directView()||!app.canInput()||e.noncombatWalk());
  if(!shown)return;
  const last=e.b.lastShots?.[e.active.id]?.power;
  const history=last?Math.round(last*100)+'%':'';
  if(aim3d.charge.style.getPropertyValue('--previous')!==history)aim3d.charge.style.setProperty('--previous',history);
  // Keep the readout alongside the near guide, never chase the landing point.
  if(scene.worldStats?.frame!=null&&d.positionFrame===scene.worldStats.frame)return;
  d.positionFrame=scene.worldStats?.frame;
  const points=scene.pred?.points,point=points?.[Math.min(5,points.length-1)]?.xyz;
  const lens=scene.viewport;
  if(!lens)return;
  const at=point&&scene.screenXYZ(point);
  const ratio=at?.depth>.08&&at.x>=0&&at.x<=lens.w&&at.y>=0&&at.y<=lens.h?at.y/lens.h:.5;
  const top=Math.round(Math.max(.30,Math.min(.55,ratio))*100)+'%';
  if(d.sight.style.top!==top)d.sight.style.top=top;
}
function shortcuts(app,u,hints){
  const {engine:e,scene:s,charging}=app,b=e.b;
  if(!hints.on||app.dialogue||app.done||app.modal.classList.contains('open'))return [];
  if(!app.canInput()){
    const action=e.iceGourdReady()?'폭발':e.canTurnArrow()?'선회':b.phase==='flight'&&
      b.projectiles.some(p=>p.owner===u.id&&p.mode==='warriorDive'&&!p.dived)?'급강하':null;
    return action?[[action==='폭발'?(s.directView()?'좌클릭':'Space'):'E',action]]:[];
  }
  const aim=s.aimMode(),direct=s.directView(),overview=s.directOverview(),keys=[];
  const canAim=!e.noncombatWalk()&&!u.retreat&&!u.search&&e.canAim()&&!s.priorityCamera;
  const mouse=direct||s.fpsAimLocked;
  if(charging)return [[mouse?'좌클릭':'Space','놓아 발사'],['Esc','취소']];
  if(direct&&!s.fpsAimLocked)keys.push(['좌클릭','마우스 잠금']);
  if(overview||direct)keys.push(['V',overview?'현장 복귀':'전술 조망']);
  if(!overview&&!direct&&canAim)keys.push(['Z',aim?'조준 해제':'조준']);
  if(canAim&&(direct||aim)){
    if((!direct||s.fpsAimLocked)&&e.grounded(u)&&id('combat-skills').querySelector('.selected:not(.unaffordable,:disabled)'))
      keys.push([mouse?'좌클릭':'Space','충전']);
    if(!direct||s.fpsAimLocked)keys.push(['우클릭',app.tvFirstPerson?'어깨너머':'1인칭']);
    if(e.stance.available(u))keys.push(['Q','태세']);
  }
  if(!e.noncombatWalk()&&(!aim||direct)&&e.grounded(u)&&u.moveLeft>=e.jumpCost(u)&&u.meleeFollow!=='ready')keys.push(['Space','도약']);
  if(!e.noncombatWalk()){
    if(!u.search&&!e.searchReason(u))keys.push(['R','수색']);
    if(!u.platformDrop||u.platformDrop.phase==='land')keys.push(['F',u.search||u.retreat?'차례 마치기':'수비']);
  }
  if(s.missionGuide?.id){
    if((overview||!aim&&!direct)&&keys.length<4)keys.splice(1,0,['G','혼의 인도']);
    else keys.push(['G','혼의 인도']);
  }
  return keys.slice(0,4);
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
