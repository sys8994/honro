import {world} from './view.mjs';
import {Journey,readSave} from './game.mjs';
import {STEP} from './contact.mjs';
import {clamp,sites,heroes} from './atlas.mjs';
import {objective} from './events.mjs';

import {soundscape} from './sound.mjs';
import {$,button,hud,folio,map,guideText,stats} from './hud.mjs';

let storage;
try{storage=window.localStorage;}catch{}
let audio=soundscape(),view,g,screen='loading',title=true,last=0,time=0,owed=0;
let mute=false,range=5.4,tilt=.21,notice,oldLine,returnTo='',picked;
const numbers=[],keys=new Set(),stick={x:0,z:0},touches=new Map();
function note(text){
  clearTimeout(notice);$('toast').textContent=text;$('toast').style.opacity=1;
  notice=setTimeout(()=>$('toast').style.opacity=0,2600);
}
function emit(event){
  const {kind,pos,value}=event;
  if(kind==='note')return note(event.text);
  if(kind==='camp'||kind==='ending')return panel(kind);
  view?.pulse(event);audio.play(kind,pos,value);
  if(kind==='hit')numbers.push({pos,value,start:time});
  if(kind==='wound')$('wound').animate([{opacity:1},{opacity:0}],470);
}
function releaseInput(){
  keys.clear();touches.clear();stick.x=stick.z=0;
  $('stick').firstChild.style.transform='';g?.cancel();
}
function titleScreen(){
  screen='';title=true;
  releaseInput();g=new Journey({emit});
  const save=readSave(storage);
  $('entry').innerHTML=(save?button('resume','이어하기'):'')+button('new','새 여정')+button('help','조작법');
  sync();last=performance.now();
}
function start(record){
  title=false;screen='';releaseInput();oldLine=null;last=performance.now();
  g=new Journey({storage,emit,record});
  if(!record)g.save(true);
  if(!storage)note('브라우저 저장소를 사용할 수 없습니다');
  sync();
}
function sync(){
  const speaking=!!g.s.dialogue;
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
function panel(name){
  if(screen==='loading')return;
  const s=g.s;
  const back=screen;
  releaseInput();screen=name;
  if(!screen){g.camp=null;sync();return;}
  let heading,content,wide=false;
  if(['help','book','map'].includes(name)&&!['help','book','map'].includes(back))returnTo=back;
  if(name==='pause'){
    heading='잠시 멈춤';
    content=button('close','계속 걷기','primary')+button('map','지도')+button('book','여정첩과 수련')+
      button('help','조작법')+button('mute',mute?'소리 켜기':'소리 끄기')+button('back','마지막 불가로 돌아가기')+button('exit','저장하고 제목으로');
  }else if(name==='help'){heading='조작법';content=guideText;}
  else if(name==='new'){
    heading='새 여정';content='<p>이 실험판의 이전 여정을 지우고 고갯주막에서 다시 시작할까요?</p>'+button('restart','처음부터','primary')+button('close','돌아가기');
  }else if(name==='book'){heading='여정첩';wide=true;content=folio(g);}
  else if(name==='map'){
    heading='연목 골짜기';wide=true;
    const safe=!g.threatened&&!(s.progress===9&&s.quest.started);
    if(back!=='map')picked=undefined;
    content=`<div class="split"><canvas id="chart" width="860" height="860" aria-label="연목 지형도"></canvas>
    <div><h3>${g.site.name}</h3><p>${objective(s,g.goal)}</p>
    <p>▲ 내 위치　◎ 목적지　◆ 다녀온 곳　✦ 옛 등불</p>
    <div class="record"><h3>불가로 이동</h3><p>${safe?'지도나 지명을 눌러 쉴 곳을 고르세요.':'전투 중에는 자리를 옮길 수 없습니다.'}</p>
    ${s.visited.map(i=>button('pick'+i,sites[i].name,i===picked?'chosen':'',!safe)).join('')}</div>
    ${picked!=null&&safe?button('go'+picked,sites[picked].name+'에서 쉬기','primary'):''}</div></div>`;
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
  panel(['help','book','map'].includes(screen)?returnTo:'');
}
function axis(){
  return {x:stick.x+Number(keys.has('KeyD'))-Number(keys.has('KeyA')),z:stick.z+Number(keys.has('KeyW'))-Number(keys.has('KeyS')),
    sprint:keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(stick.x,stick.z)>.93};
}
function op(action){
  if(!action||screen==='loading')return;
  audio.unlock();
  if(screen||title)audio.play('menu');
  const index=Number(action.at(-1));
  if(action==='close')close();
  else if(action==='new')readSave(storage)?panel('new'):start();
  else if(action==='restart')start();
  else if(action==='resume')start(readSave(storage));
  else if(action==='exit'){g.save();titleScreen();}
  else if(action==='mute'){mute=!mute;audio.setMuted(mute);panel('pause');}
  else if(action==='retry'||action==='recover'){g.retry(action==='recover');panel('');}
  else if(action.startsWith('pick')){picked=index;panel('map');}
  else if(action.startsWith('go')){g.travel(index);panel('');g.rest(index);}
  else if(action.startsWith('hero'))g.swap(index);
  else if(action.startsWith('train')||action.startsWith('equip')||action.startsWith('change')){
    const scroll=$('panel').firstChild.scrollTop;
    if(action.startsWith('train'))g.train(index);else if(action.startsWith('change'))g.change(index);else g.equip(index);
    panel('book');$('panel').firstChild.scrollTop=scroll;
  }else if(action.startsWith('recall')){panel('');g.say('find',index);}
  else if(action==='use')g.use();
  else if(action==='next'||action==='skip')g.next(action==='skip');
  else if(action==='jump')g.jump();
  else if(action==='roll'){const a=axis();g.evade(a.x,a.z);}
  else if(action==='skill')g.skill();
  else panel(action);
  sync();
}
const cameraCodes=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
const hotkeys={KeyE:'use',Space:'jump',KeyQ:'roll',KeyF:'skill',KeyM:'map',KeyJ:'book',Escape:'pause',Tab:'help',
  Digit1:'hero0',Digit2:'hero1',Digit3:'hero2',Digit4:'hero3'};
function live(){return !title&&!screen&&!g.paused;}
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||screen==='loading')return;
  const k=e.code;
  if(k==='Tab'||k==='Space'||cameraCodes.includes(k))e.preventDefault();
  if(e.repeat)return;
  if(screen){if(k==='Escape'||k==='Tab'||hotkeys[k]===screen)close();return;}
  if(title){
    if(k==='Enter'){e.preventDefault();$('entry').querySelector('button')?.click();}
    return;
  }
  if(g.s.dialogue){
    if(['Space','Enter','KeyE','Escape'].includes(k)){e.preventDefault();op(k==='Escape'?'skip':'next');}
    return;
  }
  if(!live())return;
  if(k==='Enter')e.preventDefault();
  keys.add(k);
  if(k==='KeyR')g.focus();
  else if(k==='Escape'&&g.s.aim)g.cancel();
  else if(hotkeys[k])op(hotkeys[k]);
});
addEventListener('keyup',e=>{
  keys.delete(e.code);
  if(e.code==='KeyR'&&live())g.release();
});
$('app').addEventListener('click',e=>{
  const action=e.target.closest('[data-op]')?.dataset.op;
  if(action)op(action);
  else if(e.target===$('scene'))op('next');
});
function look(dx,dy){
  const p=g.s.p;
  p.yaw+=dx*(g.s.aim?.003:.005);
  if(g.s.aim)p.pitch=clamp(p.pitch-dy*.0028,-.85,1.28);
  else tilt=clamp(tilt+dy*.004,-.36,1.1);
}
function steer(e){
  const r=$('stick').getBoundingClientRect(),x=e.clientX-r.x-r.width/2,z=r.y+r.height/2-e.clientY;
  const max=r.width*.39,scale=Math.max(Math.hypot(x,z),max);
  stick.x=x/scale;stick.z=z/scale;
  $('stick').firstChild.style.transform=`translate(${stick.x*max}px,${-stick.z*max}px)`;
}
addEventListener('contextmenu',e=>e.preventDefault());
// Pointer Events only dispatch pointerdown for the first held mouse button.
addEventListener('mousedown',e=>{
  if(e.button===2&&live()&&g.s.aim)g.cancel();
});
addEventListener('pointerdown',e=>{
  if(!live()||e.target.closest('[data-op]'))return;
  const thumb=e.target.closest('#stick');
  const shot=e.target===$('shoot')||e.pointerType==='mouse'&&e.button===0;
  if(!thumb&&!shot&&e.button===2&&g.s.aim){g.cancel();return;}
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY,mode:thumb?'stick':shot?'shot':'look'});
  e.target.setPointerCapture(e.pointerId);
  if(thumb)steer(e);else if(shot)g.focus();
});
addEventListener('pointermove',e=>{
  const t=touches.get(e.pointerId);
  if(!t||!live())return;
  if(t.mode==='stick')steer(e);else look(e.clientX-t.x,e.clientY-t.y);
  t.x=e.clientX;t.y=e.clientY;
});
function up(e){
  const t=touches.get(e.pointerId);
  if(!t)return;
  if(t.mode==='stick'){stick.x=stick.z=0;$('stick').firstChild.style.transform='';}
  else if(t.mode==='shot')e.type==='pointercancel'?g.cancel():g.release();
  touches.delete(e.pointerId);
}
addEventListener('pointerup',up);addEventListener('pointercancel',up);
addEventListener('wheel',e=>{if(live())range=clamp(range+Math.sign(e.deltaY)*.8,2.75,13);},{passive:true});
function suspend(){
  releaseInput();if(live())panel('pause');
  if(!title)g.save();
  audio.update(null,0);
}
addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else last=performance.now();});
addEventListener('pagehide',()=>{if(!title)g.save();});
function frame(now){
  const dt=clamp((now-last)/1000,0,.128);last=now;
  if(!document.hidden&&view.ok()){
    if(live()){
      const speed=g.s.aim?.72:2.15;
      look((+keys.has('ArrowRight')-keys.has('ArrowLeft'))*speed*dt/(g.s.aim?.003:.005),
        (+keys.has('ArrowDown')-keys.has('ArrowUp'))*speed*dt/.005);
      owed+=dt*(g.s.aim?.55:1);
      const input=axis();
      while(owed>=STEP&&live()){g.tick(input);owed-=STEP;}
      if(g.loss)panel('loss');
      if(g.s.dialogue)releaseInput();
      sync();
    }else owed=0;
    if(!screen){
      time+=dt;
      view.draw(g,dt,time,title,range,tilt);
      if(live()){
        while(numbers.length&&time-numbers[0].start>1)numbers.shift();
        hud(g,view.camera,time,true,numbers);
      }
    }
    audio.update(title||screen?null:g.s,dt);
  }
  requestAnimationFrame(frame);
}
g=new Journey({emit});
const record=readSave(storage);
const first=record?new Journey({record}):g;
const initialKinds=new Set([...heroes.slice(0,first.count).map(h=>h.kind),...first.entities().map(e=>e.kind)]);
view=await world($('valley'),suspend,[...initialKinds]);
view.draw(g,.016,0,true,range,tilt);
titleScreen();requestAnimationFrame(frame);
