// The playable side of the realtime exploration: page, frame, hand and lens.
// Everything seen, heard and collided with is the campaign's own field.
import {Exploration,EXPLORE_STEP} from './exploration.mjs';
import {cloudTerrace} from './exploration-places.mjs';
import {artilleryCameraPitch} from './tactical-camera.mjs';
import {touchControls} from './control-style.mjs';

const G=globalThis,rad=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const site=cloudTerrace;
export const exploreStage=site.stage,exploreCast=['seolo','damheo','hwigyeom','sodan','npc_ungaek'];
const node=(tag,cls,text)=>{const el=document.createElement(tag);el.className=cls;if(text)el.textContent=text;return el;};
const button=(cls,text,run)=>{const el=node('button',cls,text);el.type='button';el.onclick=run;return el;};
const keysTo={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',
  ShiftLeft:'stroll',ShiftRight:'stroll'};
const order=['archer','mage','knight','occultist'];

export function launchExploration(app,chapter){
  const {fresh,content,makeWorld}=G.HONRO_TOOLS;
  app.stopBattle();app.close();
  // Nothing of this walk is a record.
  app.persist=app.writeProfile=()=>false;
  app.updateHUD=()=>{};
  const profile=fresh();
  profile.settings=structuredClone(app.profile.settings);
  profile.recruited=profile.party=[...order];
  Object.assign(app,{profile,stageId:site.stage,stage:content.stages[site.stage-1],training:false});
  const b=makeWorld(app.stage,profile);
  b.tvExploration=true;
  b.units=b.units.filter(u=>u.side===0&&order.includes(u.cls)&&!u.summoned||site.keep.includes(u.id));
  for(const key of ['honroMarkers','honroEvents','honroObjectives','honroQuestTargets'])if(b[key])b[key]=[];
  for(const key of ['honroStaging','honroWaves'])delete b[key];
  if(b.honroJourney)Object.assign(b.honroJourney.flags??={},site.flags);
  b.active=b.units.find(u=>u.cls===order[0]).id;
  app.mount(b,{freshReport:true,reportScope:'custom'});
  return app.engine;
}

// Called by P.mount in place of the battle's own input.
export function bindExploration(app){
  const {scene,engine:e}=app,{b}=e,{places,start}=site;
  const heroes=order.map(cls=>b.units.find(u=>u.cls===cls));
  const put=(u,x,y)=>{
    const f=e.combat3d.support(x,y,start.z+.5);
    e.placeWorldActor(u,{xyz:{x:f.x??x,y:f.y??y,z:f.z}},true);
    e.face(u,start.look.x-start.x,start.look.y-start.y);
  };
  if(b.honroJourney)delete b.honroJourney.story;
  const heading=Math.atan2(start.look.y-start.y,start.look.x-start.x);
  heroes.forEach((u,i)=>put(u,start.x+(i?Math.cos(heading)*2+(i-2)*.7:0),start.y+(i?Math.sin(heading)*2:0)));

  let play,yaw=-Math.PI/2-heading,pitch=9*rad;
  const held=new Set(),work=[],stick={x:0,y:0},timing=new Map();
  let paused=true,previous=0,acc=0,drag=null,stickId=null,mounted=true,slide=null;

  // --- Lens -------------------------------------------------------------------
  // The artillery rear view, turned only by the hand.
  Object.assign(scene,{worldOnly:true,directView:()=>true,directPhase:()=>'move',directYaw:()=>yaw,
    directPitch:()=>(pitch-artilleryCameraPitch(0,scene.artilleryArm))/rad/.22,
    aimMode:()=>false,firstPersonView:()=>false,uiBlocked:()=>false,playerCanInput:()=>true,canToggleStance:()=>false,
    restingPose:u=>play?.resting(u)??null,disposeFieldInput:()=>dispose()});
  scene.setArtilleryView(true);
  const look=(dx,dy)=>{yaw-=dx*rad;pitch=clamp(pitch+dy*rad,-34*rad,54*rad);};
  // `turnToward` and the pitch easing have nothing left to ease: no lag behind the hand.
  const aimLens=()=>{scene.artilleryActor=e.active.id;scene.artilleryYaw=yaw;scene.artilleryPitch=pitch;};
  const seen=p=>{
    const pose=scene.artilleryDisplay;
    if(!pose)return false;
    const dx=p.x-pose.position.x,dy=p.y-pose.position.z,dz=p.z+.9-pose.position.y,d=Math.hypot(dx,dy,dz);
    const q=pose.rotation,fx=-2*(q.x*q.z+q.w*q.y),fy=-2*(q.y*q.z-q.w*q.x),fz=-(1-2*(q.x*q.x+q.y*q.y));
    const {w,h}=scene.viewport??scene.size(),half=Math.atan(Math.tan(pose.fov*rad/2)*Math.hypot(1,w/h));
    if((dx*fx+dz*fy+dy*fz)/Math.max(.01,d)<Math.cos(half+4*rad))return false;
    const eye={x:pose.position.x,y:pose.position.z,z:pose.position.y};
    return !e.sweepTerrain(eye,{x:p.x,y:p.y,z:p.z+1.5},.02);
  };

  // --- Hand -------------------------------------------------------------------
  const {canvas}=scene,surface=node('div','explore-surface'),lockable=!touchControls()&&!!surface.requestPointerLock;
  const locked=()=>document.pointerLockElement===surface;
  const release=()=>{held.clear();stick.x=stick.y=0;stickId=drag=null;knob.style.transform='';};
  function lock(){
    if(!lockable||locked())return;
    // Chrome refuses a lock for a moment after Esc; the view can still be dragged.
    try{surface.requestPointerLock()?.catch?.(()=>{});}catch{}
  }
  function pause(value=true){
    if(paused===value)return;
    paused=value;release();panel.hidden=!value;
    if(value){if(locked())document.exitPointerLock();panel.querySelector('button').focus({preventScroll:true});}
    else{acc=0;document.activeElement?.blur?.();app.audio?.wake?.(true);lock();}
  }
  function change(cls){if(!paused&&play.switchTo(cls))mark();}
  const next=step=>change(order[(order.indexOf(e.active.cls)+step+4)%4]);
  const signal=new AbortController(),on=(target,type,run,options)=>
    target.addEventListener(type,run,{signal:signal.signal,...options});
  on(window,'keydown',ev=>{
    if(app.modal.classList.contains('open')||app.sceneEntry||ev.ctrlKey||ev.metaKey||ev.altKey)return;
    if(paused){if(ev.code==='Escape'){ev.stopImmediatePropagation();pause(false);}else if(ev.key!=='Tab'&&ev.code!=='Enter'&&ev.code!=='Space')ev.stopImmediatePropagation();return;}
    ev.stopImmediatePropagation();ev.preventDefault();
    if(keysTo[ev.code]){held.add(ev.code);return;}
    if(ev.repeat)return;
    if(ev.code==='Space')play.jump();
    else if(/^(Digit|Numpad)[1-4]$/.test(ev.code))change(order[+ev.code.at(-1)-1]);
    else if(ev.code==='Tab')next(ev.shiftKey?-1:1);
    else if(ev.code==='KeyF')meter.hidden=!meter.hidden;
    else if(ev.code==='Escape')pause();
  },{capture:true});
  on(window,'keyup',ev=>{
    held.delete(ev.code);
    if(!paused&&!app.modal.classList.contains('open'))ev.stopImmediatePropagation();
  },{capture:true});
  on(window,'blur',release);
  on(document,'visibilitychange',()=>{if(document.hidden)pause();});
  on(document,'pointerlockchange',()=>{if(!locked()&&lockable&&!paused)pause();});
  const gain=()=>app.profile.settings.aimTurnScale??1;
  on(surface,'pointerdown',ev=>{
    if(paused)return;
    if(ev.pointerType==='mouse'){lock();if(!locked())drag=drag??{id:ev.pointerId,x:ev.clientX,y:ev.clientY};}
    else if(ev.clientX<innerWidth*.45&&stickId===null){
      stickId=ev.pointerId;pad.style.left=ev.clientX+'px';pad.style.top=ev.clientY+'px';pad.hidden=false;
      pad.at={x:ev.clientX,y:ev.clientY};
    }else drag??={id:ev.pointerId,x:ev.clientX,y:ev.clientY,touch:true};
    if(!locked())try{surface.setPointerCapture(ev.pointerId);}catch{}
  });
  on(surface,'pointermove',ev=>{
    if(paused)return;
    if(locked()){look(ev.movementX*.13*gain(),ev.movementY*.11*gain());return;}
    if(ev.pointerId===stickId){
      const dx=ev.clientX-pad.at.x,dy=ev.clientY-pad.at.y,d=Math.hypot(dx,dy),k=Math.min(1,d/54);
      stick.x=d>6?dx/d*k:0;stick.y=d>6?-dy/d*k:0;
      knob.style.transform=`translate(${dx/Math.max(1,d)*k*54}px,${dy/Math.max(1,d)*k*54}px)`;
    }else if(ev.pointerId===drag?.id){
      const k=drag.touch?.26:.2;
      look((ev.clientX-drag.x)*k*gain(),(ev.clientY-drag.y)*k*gain());drag.x=ev.clientX;drag.y=ev.clientY;
    }
  });
  const lift=ev=>{
    if(ev.pointerId===stickId){stickId=null;stick.x=stick.y=0;pad.hidden=true;knob.style.transform='';}
    if(ev.pointerId===drag?.id)drag=null;
  };
  on(surface,'pointerup',lift);on(surface,'pointercancel',lift);
  on(surface,'contextmenu',ev=>ev.preventDefault());
  on(surface,'wheel',ev=>{ev.preventDefault();if(!paused)scene.zoom(ev.deltaY<0?1.08:1/1.08);},{passive:false});
  function hand(){
    const has=way=>[...held].some(code=>keysTo[code]===way)?1:0;
    const side=has('right')-has('left')+stick.x,ahead=has('up')-has('down')+stick.y,n=Math.max(1,Math.hypot(side,ahead));
    const c=Math.cos(yaw),s=Math.sin(yaw);
    // Yaw 0 looks along -y; the lens turns with it.
    play.input.x=(c*side-s*ahead)/n;play.input.y=(-s*side-c*ahead)/n;
    play.input.stroll=!!has('stroll');
  }

  // --- Page -------------------------------------------------------------------
  const hud=node('section','explore'),faces=node('div','explore-faces'),panel=node('div','explore-panel');
  const pad=node('div','explore-pad'),knob=node('i',''),meter=node('output','explore-meter');
  pad.append(knob);pad.hidden=true;meter.hidden=true;
  for(const [i,cls] of order.entries()){
    const face=button('explore-face','',()=>change(cls)),name=G.HONRO_CONTENT.hero[cls].name;
    face.dataset.cls=cls;face.tabIndex=-1;face.setAttribute('aria-label',name);
    face.innerHTML=app.portrait(cls);
    if(lockable)face.append(node('kbd','',String(i+1)));
    faces.append(face);
  }
  const card=node('div','explore-card'),list=node('dl','');
  for(const [key,what] of lockable?[['WASD','이동'],['마우스','시선'],['Space','도약'],['Shift','걷기'],['1–4 · Tab','인물 교체'],['휠','거리'],['F','프레임 측정']]:
    [['왼쪽 끌기','이동'],['오른쪽 끌기','시선']])list.append(node('dt','',key),node('dd','',what));
  card.append(list,button('primary','탐험',()=>pause(false)),button('','처음부터',()=>{restart();pause(false);}),
    button('','설정',()=>app.settings()));
  panel.append(card);
  hud.append(surface,pad,faces,meter,panel);
  if(!lockable){
    const leap=button('explore-leap','도약',()=>{});
    on(leap,'pointerdown',ev=>{ev.preventDefault();play.jump();});
    hud.append(leap,button('explore-menu','멈춤',()=>pause()));
  }
  canvas.closest('.battle').append(hud);
  app.drawPortraits(faces);
  function mark(){
    for(const face of faces.children){
      const u=heroes[order.indexOf(face.dataset.cls)];
      face.toggleAttribute('data-active',u===e.active);
      face.toggleAttribute('data-here',play.company.has(u));
    }
  }

  // --- Frame ------------------------------------------------------------------
  function restart(){
    acc=0;
    for(const [u] of play.company)play.dismiss(u);
    play.dwell.clear();play.trail.length=0;play.nextGuest=0;
    if(e.active!==heroes[0])play.switchTo(order[0]);
    put(heroes[0],start.x,start.y);
    heroes[0].jumping=false;
    yaw=-Math.PI/2-heading;pitch=9*rad;scene.directZoom=1;scene.artilleryTransition=null;
    mark();
  }
  const begin=()=>{
    // Behind the cover all four were drawn once: no model, texture or shader
    // is met for the first time at an exchange.
    play=app.exploration=new Exploration(e,{heroes,places,seen,onSwitch({from,to,step}){
      if(!step){scene.actors3d.passState(from.id,to.id);return;}
      // The lens goes over to the one taken; it does not jump.
      const pose=scene.artilleryDisplay,far=pose?Math.hypot(pose.position.x-play.foot(to).x,pose.position.z-play.foot(to).y):0;
      if(pose&&far<30)slide={position:pose.position.clone(),rotation:pose.rotation.clone(),fov:pose.fov,age:0,duration:clamp(far*.05,.28,.6)};
    }});
    play.frame=frame;play.pause=pause;play.restart=restart;play.look=look;play.timing=timing;play.work=work;
    play.view={get yaw(){return yaw;},set yaw(v){yaw=v;},get pitch(){return pitch;},set pitch(v){pitch=v;}};
    restart();panel.hidden=false;panel.querySelector('button').focus({preventScroll:true});
    G.HonroStartup.ready();
  };
  app.exploration={frame:()=>false};
  app.sceneEntry.onReady=begin;

  function frame(now){
    if(!mounted)return false;
    app.updateAudio();
    const real=Math.max(0,(now-previous)/1000);previous=now;
    const dt=Math.min(.1,real),open=paused||app.modal.classList.contains('open');
    let simulated=0;
    if(!open){
      // The hand is read once per picture, the body moves in fixed steps, and
      // what is left of a step is shown between the last two.
      acc+=dt;hand();
      while(acc>=EXPLORE_STEP){play.tick(EXPLORE_STEP);acc-=EXPLORE_STEP;simulated+=EXPLORE_STEP;}
      if(simulated)mark();
      note(real);
    }
    scene.motionAlpha=Math.min(1,acc/EXPLORE_STEP);
    aimLens();
    if(slide){scene.artilleryTransition=slide;slide=null;}
    const began=performance.now();
    app.renderBattleFrame(e,open?0:dt,simulated,open);
    if(!open)work.push(performance.now()-began);
    return true;
  }

  // Frame intervals, kept apart by how many people are in the scene.
    function note(real){
    const count=1+play.company.size;
    if(!timing.has(count))timing.set(count,[]);
    const rows=timing.get(count);rows.push(real*1000);
    if(rows.length>3600)rows.shift();
    if(work.length>600)work.shift();
    if(meter.hidden||play.time-(meter.at??-1)<.5)return;
    meter.at=play.time;
    meter.textContent=[...timing].sort((a,b)=>a[0]-b[0]).map(([n,all])=>{
      const s=[...all].sort((a,b)=>a-b),mean=all.reduce((a,v)=>a+v,0)/all.length;
      return `${n}명 ${(1000/mean).toFixed(0)}fps · 95% ${s[Math.floor(s.length*.95)].toFixed(1)}ms · 최대 ${s.at(-1).toFixed(0)}ms · 50ms↑ ${s.filter(v=>v>50).length}/${s.length}`;
    }).join('\n');
  }
  function dispose(){if(!mounted)return;mounted=false;signal.abort();hud.remove();if(locked())document.exitPointerLock();}
}

// One frame request at a time, on the display's clock.
export function exploreFrame(app){
  const play=app.exploration;
  if(!play?.tick||app.sceneEntry)return false;
  const now=play.now??performance.now();
  try{play.frame(now);}
  catch(error){
    app.lastError=String(error.stack||error);
    if(!play.failed){play.failed=true;console.error(error);app.notify('진행을 멈췄습니다. 새로고침해 주세요.');}
  }
  requestAnimationFrame(at=>{play.now=at;app.frame(at);});
  return true;
}
