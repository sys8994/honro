import {roadsides} from './trails.mjs';
import {workshop} from './setup.mjs';
import {warmField} from './field.mjs';
import {world} from './view.mjs';
import {Journey,readSave} from './game.mjs';
import {STEP} from './contact.mjs';
import {clamp,sites,heroes} from './atlas.mjs';
import {objective} from './events.mjs';

import {soundscape} from './sound.mjs';
import {setHud,$,button,hud,folio,map,guideText,stats} from './hud.mjs';

import {JourneyMusic} from './music.mjs';
const music=new JourneyMusic();
let storage;
try{storage=window.localStorage;}catch{}
let audio=soundscape(),view,g,screen='loading',title=true,last=0,time=0,owed=0;
let mute=false,range=1,tilt=.21,notice,oldLine,returnTo='',picked,kit,kitBack;
const numbers=[],keys=new Set(),stick={x:0,z:0},touches=new Map();
function note(text){
  clearTimeout(notice);$('toast').textContent=text;$('toast').style.opacity=1;
  notice=setTimeout(()=>$('toast').style.opacity=0,2600);
}
function emit(event){
  const {kind,pos,value}=event;
  if(kind==='note')return note(event.text);
  if(kind==='camp'||kind==='ending')return panel(kind);
  view?.pulse(event);
  if(kind==='engine')return event.event.type==='sound'&&audio.combat(event.event);
  audio.play(kind,pos,value,g?.fight);
  if(kind==='hit')numbers.push({pos,value,start:time});
  if(kind==='wound')$('wound').animate([{opacity:1},{opacity:0}],470);
}
function releaseInput(){
  keys.clear();touches.clear();stick.x=stick.z=0;
  if($('joystick'))$('joystick').firstChild.style.transform='';
  mouseDown=false;g?.cancel();
}
function titleScreen(){
  screen='';title=true;unlockMouse();
  releaseInput();g=new Journey({emit});
  const save=readSave(storage);
  $('entry').innerHTML=(save?button('resume','이어하기'):'')+button('new','새 여정')+button('setup','자유 설정')+button('help','조작법');
  sync();last=performance.now();
}
function start(record){
  title=false;screen='';releaseInput();oldLine=null;last=performance.now();
  g=new Journey({storage,emit,record});
  setHud(g.s.controls);
  if(!record)g.save(true);
  numbers.length=0;audio.prepare(g.fight.party);lock();
  if(!storage)note('브라우저 저장소를 사용할 수 없습니다');
  sync();
}
function sync(){
  const speaking=!!g.s.dialogue;
  // Keep an acquired lock through in-world dialogue. Exiting and immediately
  // requesting it again can consume the first shot after a conversation.
  if(screen||title)unlockMouse();
  if(speaking&&g.line!==oldLine)releaseInput();
  $('panel').hidden=!screen;
  $('title').hidden=!title;
  $('play').hidden=title||speaking||!!screen;
  $('scene').hidden=title||!speaking||!!screen;
  if(speaking&&g.line!==oldLine){
    oldLine=g.line;
    const [name,line]=oldLine;
    $('voice').textContent=name;$('dialogue').textContent=line;
    $('voice').hidden=!name;
  }
}
const ranges=[
  ['aimTurnScale','조준 감도',25,250],['chargeRateScale','충전 속도',40,160],
  ['desktopHud','마우스 HUD',80,125],['touchHud','터치 HUD',80,125]
];
function panel(name){
  if(screen==='loading')return;
  const s=g.s;
  const back=screen;
  releaseInput();screen=name;
  if(!screen){g.camp=null;sync();lock();return;}
  let heading,content,wide=false;
  if(['help','book','map'].includes(name)&&!['help','book','map'].includes(back))returnTo=back;
  if(name==='pause'){
    heading='잠시 멈춤';
    content=button('close','계속 걷기','primary')+button('setup','자유 설정　F2')+button('map','지도')+button('book','여정첩과 수련')+
      button('help','조작법')+button('controls','현장 설정')+button('mute',mute?'소리 켜기':'소리 끄기')+button('back','마지막 불가로 돌아가기')+button('exit','저장하고 제목으로');
  }else if(name==='controls'){
    heading='현장 설정';
    content=ranges.map(([key,label,lo,hi])=>{
      const value=Math.round((s.controls?.[key]??1)*100);
      return `<label class="tune">${label}<input data-tune="${key}" type="range" min="${lo}" max="${hi}" step="5" value="${value}"><output>${value}%</output></label>`;
    }).join('')+button('shoulder',s.controls?.shoulder==='left'?'왼쪽 어깨':'오른쪽 어깨')+
      button('defaults','기본값')+button('pause','돌아가기');
  }else if(name==='setup'){
    if(back!=='setup'&&back!=='restart-kit'){kit=workshop(g,title);kitBack=back;}
    wide=true;heading='동행과 기예';content=kit.render();
  }else if(name==='restart-kit'){
    heading='자유 설정으로 시작';content='<p>이전 여정을 지우고 설정한 동행과 새로 출발할까요?</p>'+button('confirm-kit','새 여정 시작','primary')+button('setup','돌아가기');
  }else if(name==='help'){heading='조작법';content=guideText;}
  else if(name==='new'){
    heading='새 여정';content='<p>이 실험판의 이전 여정을 지우고 고갯주막에서 다시 시작할까요?</p>'+button('restart','처음부터','primary')+button('close','돌아가기');
  }else if(name==='book'){heading='여정첩';wide=true;content=folio(g);}
  else if(name==='map'){
    heading='연목 골짜기';wide=true;
    const safe=!s.trails.delivery&&!g.threatened&&!(s.progress===9&&s.quest.started);
    if(back!=='map')picked=undefined;
    const side=roadsides[picked-10],done=side&&s.trails.done.includes(side.index);
    content=`<div class="split"><canvas id="chart" width="860" height="860" aria-label="연목 지형도"></canvas>
    <div><h3>${g.district?.name??g.site.name}</h3><p>${objective(s,g.goal)}</p>
    <p>▲ 나　◎ 목적지　◆ 불가　✦ 옛 등불<br>○ 길에서 만난 일　● 열린 쉼터　${s.trails.done.length}/${roadsides.length}</p>
    ${side?`<div class="record"><h3>${side.name}</h3><p>${done?side.reply:side.request}</p>
      ${done?button('road'+side.index,'쉼터로 이동','primary',!safe):button('pin'+side.index,'이 길 안내','primary')}</div>`:''}
    ${s.trails.pin!=null?button('unpin','본편 안내로 돌아가기'):''}
    <div class="record"><h3>불가로 이동</h3><p>${safe?'지도나 지명을 눌러 쉴 곳을 고르세요.':'교전 중이거나 짐을 멘 동안에는 걸어서 이동합니다.'}</p>
    ${s.visited.map(i=>button('pick'+i,sites[i].name,i===picked?'chosen':'',!safe)).join('')}</div>
    ${picked!=null&&picked<10&&safe?button('go'+picked,sites[picked].name+'에서 쉬기','primary'):''}</div></div>`;
  }else if(name==='camp'){
    heading=g.site.name+' 불가';content=`<p>기력과 체력을 모두 회복했다.</p>`+button('book','수련과 장비')+button('map','지도')+button('close','일어서기','primary');
  }else if(name==='loss'){
    heading=g.loss;content='<p>다녀온 불가에서 다시 일어납니다.</p>'+button('retry','다시 일어나기','primary');
  }else if(name==='ending'){
    heading='연목의 밤을 지나';content=`<p>${stats(s)}</p><p>1막 끝</p>`+button('close','골짜기 더 돌아보기','primary')+button('exit','저장하고 제목으로');
  }else if(name==='back'){
    heading='마지막 불가로';content='<p>일행과 적이 제자리로 돌아갑니다. 진행 중인 신수 방어는 처음부터 다시 시작합니다.</p>'+button('recover','돌아가기','primary')+button('pause','취소');
  }else return;
  $('panel').innerHTML=`<article class="sheet ${wide?'wide':''}" role="dialog" aria-modal="true" aria-label="${heading}"><header><h2>${heading}</h2>${name==='loss'?'':button('close','×')}</header>${content}</article>`;
  if(name==='map')map(g,i=>op('pick'+i));
  sync();
}
function close(){
  if(screen==='loss')return;
  if(screen==='restart-kit')return panel('setup');
  if(screen==='setup'){
    const back=returnTo;
    panel(kitBack);returnTo=back;
    kit=null;return;
  }
  panel(['help','book','map'].includes(screen)?returnTo:'');
}
function axis(){
  return {x:stick.x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),z:stick.z+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown')),
    sprint:keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(stick.x,stick.z)>.93};
}
function op(action){
  if(!action||screen==='loading')return;
  audio.unlock();music.unlock();
  if(screen||title)audio.play('menu');
  const index=Number(action.match(/\d+$/)?.[0]);
  if(action==='close')close();
  else if(action==='apply'||action==='confirm-kit'){
    if(title&&action==='apply'&&readSave(storage))return panel('restart-kit');
    if(title)start();
    const failure=g.configure(kit.draft);
    if(failure)return note(failure);
    if(kit.practice)g.waypoint(roadsides.find(t=>t.job==='range').index,true);
    audio.prepare(g.fight.party);kit=null;panel('');
  }
  else if(action==='new')readSave(storage)?panel('new'):start();
  else if(action==='restart')start();
  else if(action==='resume')start(readSave(storage));
  else if(action==='exit'){g.save();titleScreen();}
  else if(action==='shoulder'||action==='defaults'){
    const c=g.s.controls??={};
    if(action==='defaults')g.s.controls={};else c.shoulder=c.shoulder==='left'?'right':'left';
    setHud(g.s.controls);g.save();panel('controls');
  }
  else if(action==='mute'){mute=!mute;audio.setMuted(mute);music.setMuted(mute);panel('pause');}
  else if(action==='retry'||action==='recover'){g.retry(action==='recover');panel('');}
  else if(action==='unpin'||action.startsWith('pin')){
    g.s.trails.pin=action==='unpin'?null:index;g.refresh();g.save();panel('');
  }
  else if(action.startsWith('road')){g.waypoint(index);panel('');}
  else if(action.startsWith('pick')){picked=index;panel('map');}
  else if(action.startsWith('go')){g.travel(index);panel('');g.rest(index);}
  else if(action.startsWith('hero')){g.swap(index);lock();}
  else if(action.startsWith('train')||action.startsWith('equip')||action.startsWith('change')){
    const scroll=$('panel').firstChild.scrollTop;
    const [,id,slot]=action.split('-');
    const open=[...document.querySelectorAll('details[id][open]')].map(el=>el.id);
    if(action.startsWith('train'))g.train(index,id);else if(action.startsWith('change')){g.change(index,+slot,id);audio.prepare(g.fight.party);}else g.equip(index);
    panel('book');for(const key of open)$(key).open=true;
    $('panel').firstChild.scrollTop=scroll;
  }else if(action.startsWith('recall')){panel('');g.say('find',index);}
  else if(action==='use')g.use();
  else if(action==='next'||action==='skip'){g.next(action==='skip');if(live())lock();}
  else if(action==='jump')g.jump();
  else if(action==='overview')overview();
  else if(action==='center'&&g.overview)Object.assign(g.overview,{x:0,z:0,yaw:g.s.p.yaw});
  else if(action==='eye')eye();
  else if(action==='cycle')g.cycle();
  else if(action==='goal')note(objective(g.s,g.goal));
  else if(action==='flat')g.s.p.pitch=0;
  else if(action.startsWith('slot')){g.skill(index);if(g.overview)overview();else lock();}
  else if(['stance','search','guard'].includes(action))g.fight.command(action);
  else panel(action);
  sync();
}
const cameraCodes=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
const hotkeys={KeyE:'use',Space:'jump',KeyQ:'stance',KeyR:'search',KeyF:'guard',KeyG:'goal',
  KeyM:'map',KeyJ:'book',KeyV:'overview',Escape:'pause',Tab:'cycle',F1:'help',F2:'setup',
  Digit1:'slot0',Digit2:'slot1',Digit3:'slot2',Digit4:'slot3'};
function live(){return !title&&!screen&&!g.paused;}
let freeLook=false,asking=false,mouseDown=false,ignoreEscape=0;
const canvas=$('valley');
const desktop=()=>matchMedia('(any-pointer:fine)').matches||!('ontouchstart' in window);
function unlockMouse(){
  freeLook=mouseDown=false;
  if(g)g.locked=false;
  if(document.pointerLockElement===canvas)document.exitPointerLock();
}
function unlocked(){
  if(!live()||g.overview)return;
  freeLook=true;g.locked=true;
}
function lock(){
  if(!live()||!desktop()||g.overview||document.pointerLockElement||asking)return;
  if(!canvas.requestPointerLock)return unlocked();
  asking=true;
  try{
    canvas.requestPointerLock()?.catch(()=>{asking=false;unlocked();});
  }catch{asking=false;unlocked();}
}
document.addEventListener('pointerlockerror',()=>{asking=false;unlocked();});
document.addEventListener('pointerlockchange',()=>{
  asking=false;
  freeLook=false;
  const captured=document.pointerLockElement===canvas;
  if(captured&&(screen||title||g.overview))return unlockMouse();
  if(!captured&&g.locked){
    mouseDown=false;releaseInput();ignoreEscape=performance.now()+180;
  }
  g.locked=captured;
});
function overview(){
  if(g.overview){g.overview=null;lock();}
  else{
    releaseInput();unlockMouse();
    g.overview={x:0,z:0,yaw:g.s.p.yaw,tilt:1,range:30};
  }
}
function eye(){
  if(g.s.aim||!g.fight.e.canAim())return;
  if(g.overview)g.overview=null;
  g.firstPerson=!g.firstPerson;
  g.s.idle=.6;
  lock();
}
addEventListener('keydown',e=>{
  if(e.target.matches?.('select,input')&&e.code!=='Escape')return;
  if(e.metaKey||e.ctrlKey||e.altKey||screen==='loading')return;
  const k=e.code;
  if(['F1','F2'].includes(k)||!screen&&['Tab','Space',...cameraCodes].includes(k))e.preventDefault();
  if(e.repeat)return;
  if(screen){if(k==='Escape'||hotkeys[k]===screen)close();return;}
  if(title){
    if(k==='F2')op('setup');
    if(k==='Enter'){e.preventDefault();$('entry').querySelector('button')?.click();}
    return;
  }
  if(g.s.dialogue){
    if(['Space','Enter','KeyE','Escape'].includes(k)){e.preventDefault();op(k==='Escape'?'skip':'next');}
    return;
  }
  if(!live())return;
  if(k==='Escape'){
    if(performance.now()<ignoreEscape)return;
    if(g.s.aim){g.cancel();mouseDown=false;return;}
    if(g.locked){unlockMouse();return;}
    if(g.overview)return overview();
  }
  if(k==='Enter')e.preventDefault();
  if(/^Key[WASD]$/.test(k)||cameraCodes.includes(k)){
    if(g.overview)g.overview=null;
    if(!g.locked)lock();
  }
  keys.add(k);
  if(hotkeys[k])op(hotkeys[k]);
});
addEventListener('keyup',e=>keys.delete(e.code));
function editKit(action){
  if(screen!=='setup')return;
  const scroll=$('panel').firstChild.scrollTop;
  kit.edit(action);panel('setup');
  $('panel').firstChild.scrollTop=scroll;
  const focus=action.startsWith('level-')?$('kit-level'):$('panel').querySelector('[data-kit="'+action+'"]');
  focus?.focus({preventScroll:true});
}
$('panel').addEventListener('input',e=>{
  const key=e.target.dataset.tune;
  if(!key)return;
  (g.s.controls??={})[key]=+e.target.value/100;
  e.target.nextElementSibling.value=e.target.value+'%';
  setHud(g.s.controls);
});
$('panel').addEventListener('change',e=>{
  if(e.target.dataset.tune)g.save();
  if(e.target.id==='kit-level')editKit('level-'+e.target.value);
});
$('app').addEventListener('click',e=>{
  const edit=e.target.closest('[data-kit]')?.dataset.kit;
  if(edit)return editKit(edit);
  const action=e.target.closest('[data-op]')?.dataset.op;
  if(action)op(action);
  else if(e.target===$('scene'))op('next');
});
function look(dx,dy){
  const p=g.s.p,rate=(.27*Math.PI/180)*(g.fight.stance?.sensitivity??1)*(g.s.controls?.aimTurnScale??1);
  p.yaw+=dx*rate;
  const limits=g.fight.elevation;
  p.viewPitch=clamp((p.viewPitch??0)+dy*rate*180/Math.PI,-55,65);
  if(limits&&limits.min!==limits.max)p.pitch=clamp(p.pitch-dy*rate,limits.min*Math.PI/180,limits.max*Math.PI/180);
  tilt=clamp(.22-p.pitch,-.6,1.15);
}
function steer(e){
  const r=$('joystick').getBoundingClientRect(),x=e.clientX-r.x-r.width/2,z=r.y+r.height/2-e.clientY;
  const max=r.width*.39,scale=Math.max(Math.hypot(x,z),max);
  stick.x=x/scale;stick.z=z/scale;
  $('joystick').firstChild.style.transform=`translate(${stick.x*max}px,${-stick.z*max}px)`;
}
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{
  if(!live()||g.overview)return;
  if(Math.abs(e.movementX)>innerWidth*.42||Math.abs(e.movementY)>innerHeight*.42)return;
  if(document.pointerLockElement===canvas||freeLook&&e.target===canvas)look(e.movementX,e.movementY);
});
addEventListener('mousedown',e=>{
  if(g?.s.dialogue&&!screen&&!title&&e.button===0&&document.pointerLockElement===canvas){
    e.preventDefault();op('next');return;
  }
  if(!live()||e.target!==canvas||g.overview)return;
  e.preventDefault();audio.unlock();music.unlock();
  // Chromium may dispatch the first press after closing the map before
  // pointerlockchange, even though the canvas already owns the pointer.
  const acquired=document.pointerLockElement===canvas||freeLook;
  if(acquired)g.locked=true;
  if(e.button===2)return acquired||asking?eye():lock();
  if(e.button!==0)return;
  if(!acquired&&!asking)return lock();
  mouseDown=true;g.focus(performance.now());
});
function paintCharge(now){
  if(g.s.aim&&g.fight.chargeAt!=null)g.fight.clockCharge((now-g.fight.chargeAt)/1000);
}
function loose(){
  if(!live()||!g.s.aim)return;
  // A tap or a slow frame must still use the moment on the charge dial.
  const now=performance.now();
  if(!g.fight.presented||now-last>65){
    paintCharge(now);view.draw(g,0,time,false,range,tilt);
  }
  g.release();
}
addEventListener('mouseup',e=>{
  if(e.button===0&&mouseDown){mouseDown=false;loose();}
});
addEventListener('pointerdown',e=>{
  if(!live()||e.target.closest('[data-op]'))return;
  const thumb=e.target.closest('#joystick'),shot=e.target.closest('#fire');
  if(e.pointerType==='mouse'&&!g.overview&&!thumb&&!shot)return;
  if(g.overview&&shot)return;
  const mode=thumb?'stick':shot?'shot':g.overview?'pan':'look';
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY,mode});
  e.target.setPointerCapture(e.pointerId);
  if(thumb)steer(e);else if(shot)g.focus(performance.now());
});
addEventListener('pointermove',e=>{
  const t=touches.get(e.pointerId);
  if(!t||!live())return;
  const dx=e.clientX-t.x,dy=e.clientY-t.y,v=g.overview;
  if(t.mode==='stick')steer(e);
  else if(t.mode==='pan'&&v){
    if(e.ctrlKey||e.buttons===2){v.yaw+=dx*.005;v.tilt=clamp(v.tilt+dy*.005,.2,1.52);}
    else{
      const n=v.range/innerHeight;
      v.x=clamp(v.x-n*(dx*Math.cos(v.yaw)-dy*Math.sin(v.yaw)),-100,100);
      v.z=clamp(v.z-n*(dx*Math.sin(v.yaw)+dy*Math.cos(v.yaw)),-100,100);
    }
  }else look(dx*(e.pointerType==='touch'?2:1),dy*(e.pointerType==='touch'?2:1));
  t.x=e.clientX;t.y=e.clientY;
});
function up(e){
  const t=touches.get(e.pointerId);
  if(!t)return;
  if(t.mode==='stick'){stick.x=stick.z=0;if($('joystick'))$('joystick').firstChild.style.transform='';}
  else if(t.mode==='shot')e.type==='pointercancel'?g.cancel():loose();
  touches.delete(e.pointerId);
}
addEventListener('pointerup',up);addEventListener('pointercancel',up);
addEventListener('wheel',e=>{
  if(!live())return;
  if(g.overview)g.overview.range=clamp(g.overview.range*Math.exp(e.deltaY*.001),7,95);
  else range=clamp(range*Math.exp(e.deltaY*.001),.76,1.55);
},{passive:true});

function suspend(){
  releaseInput();if(live())panel('pause');
  if(!title)g.save();
  audio.update(null,0);music.suspend();
}
addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else last=performance.now();});
addEventListener('pagehide',()=>{if(!title)g.save();});
function frame(now){
  const dt=clamp((now-last)/1000,0,.128);last=now;
  if(!document.hidden&&view.ok()){
    if(live()){
      owed+=dt;
      const input=axis();
      while(owed>=STEP&&live()){g.tick(input);owed-=STEP;}
      if(g.loss)panel('loss');
      if(g.s.dialogue)releaseInput();
      sync();
    }else owed=0;
    if(!screen){
      paintCharge(now);time+=dt;
      view.draw(g,dt,time,title,range,tilt);
      if(live()){
        while(numbers.length&&time-numbers[0].start>1)numbers.shift();
        hud(g,view.camera,time,true,numbers);
      }
    }
    audio.update(title||screen?null:g.s,dt,g.fight);
    music.update(title?null:g,dt,!!screen);
  }
  requestAnimationFrame(frame);
}
await warmField();
g=new Journey({emit});
const record=readSave(storage);
const first=record?new Journey({record}):g;
const initialKinds=new Set([...heroes.slice(0,first.count).map(h=>h.kind),...first.entities().map(e=>e.kind)]);
view=await world($('valley'),suspend,[...initialKinds],audio.effects);
view.draw(g,.016,0,true,range,tilt);
titleScreen();requestAnimationFrame(frame);
