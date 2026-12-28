import {THREE as T} from '../../characters/world-api.mjs';
import {species,heroes,sites,bearing,dist,level,threshold,clamp} from './atlas.mjs';
import {finds,objective} from './events.mjs';
import {roadsides} from './trails.mjs';
import {radius,height,road,inside,waterLevel,rites} from './land.mjs';
import {chapters,secrets} from './tale.mjs';
import {relics} from './game.mjs';

import {spells,passives} from './combat.mjs';
import {C} from './field.mjs';
import {applyHudScale,hudLayout,hudStatus,aimInstruments,windDial} from '../desktop-hud.mjs';
export const $=id=>document.getElementById(id);
export const button=(op,text,cls='',disabled=false)=>`<button data-op="${op}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`;
export const portrait=i=>new URL('../../../shared/assets/portraits/approved-v1/'+['seoro','damheo','hwigyeom','sodan'][i]+'.webp',import.meta.url).href;
const bar=(v,max,cls='')=>`<span class="bar ${cls}"><i style="width:${clamp(v/max)*100}%"></i></span>`;
const html=(key,text)=>{const node=$(key);if(node._last!==text){node.innerHTML=text;node._last=text;}};
const clock=seconds=>Math.floor(seconds/60)+'분 '+Math.floor(seconds%60)+'초';
export function stats(s){
  return `경지 ${level(s.xp)}　·　${clock(s.time)}　·　발사 ${s.shots}회 · 타격 ${s.hits}회`;
}
export const icon=id=>`<span class="skill-art" data-skill-icon="${id}" data-image-state="ready"><img alt="" src="${new URL('../../../shared/assets/skill-icons/v1/'+id+'.webp',import.meta.url)}"></span>`;
const ui={battle:$('play'),footer:$('play').querySelector('footer'),party:$('hero-switches'),guide:$('hint'),
  aim3d:{stick:$('joystick'),angle:$('aim-angle'),view:$('aim3d-view')}};
globalThis.HonroProfileStore??={controlScale:(_key,n)=>n};
globalThis.HonroTopview.showLock??=()=>{};
const app={ui1:ui,modal:$('panel'),profile:{settings:{desktopHud:1,touchHud:1}},
  scene:{canvas:$('valley'),controlStyle:()=>'direct',uiBlocked:()=>false,directView:()=>!app.overview,
    directOverview:()=>app.overview,aimMode:()=>app.scene.artilleryVisible,
    directionProjection(){return this;},
    forward(x,y){
      const m=this.matrix;
      return {x:m[0]*x+m[8]*y,y:-m[1]*x-m[9]*y};
    },canEscapeAim:()=>!!document.pointerLockElement,canResumeLock:()=>false,
    leftPress:()=>app.overview?null:app.locked?'charge':'lock'},
  nextHero:()=>app.count>1,canInput:()=>app.engine.canAct(),spaceJumps:()=>true,
  chargeInputValid:()=>true,chargeReady:()=>true,hudSkillPower:(_u,id)=>app.charging&&app.selected===id?app.power:0};
export function layout(){
  const desktop=matchMedia('(any-pointer:fine)').matches||!('ontouchstart' in window);
  hudLayout(app,ui,desktop);
}
layout();
window.addEventListener('resize',layout);
export function setHud(controls){
  Object.assign(app.profile.settings,{desktopHud:1,touchHud:1},controls);
  applyHudScale(app);
}
function meter(id,value,max,label){
  $(id+'-fill').style.width=clamp(value/max)*100+'%';
  $(id+'-text').textContent=label??(Math.round(Math.max(0,value))+' / '+Math.round(max));
}
function deck(g,camera){
  const {s,fight:f}=g,{b,e,u,skill}=f;
  Object.assign(app,{engine:e,charging:s.aim,selected:skill.id,count:g.count,locked:g.locked,tvFirstPerson:g.firstPerson,
    overview:!!g.overview,power:f.power,fieldAction:f.flightAction()});
  const chips=s.team.slice(0,g.count).map((h,i)=>`<button data-op="hero${i}" class="player-chip ${s.active===i?'active':''} ${h.hp<=0?'acted':''}" aria-pressed="${s.active===i}" ${h.hp<=0?'disabled':''} style="--ui-party-hp:${100*h.hp/h.max}%"><img class="portrait" alt="" src="${portrait(i)}"><span><strong>${heroes[i].name}</strong></span></button>`);
  html('hero-switches',chips.join(''));
  // Same eligibility, presented power, cost and restriction as
  // shared/runtime/main.js updateSkillButtons. Keep focused buttons alive.
  const slots=$('combat-skills');
  u.loadout.forEach((id,i)=>{
    const k=C.SKILLS[id],cool=e.cooldownLeft(u,id),selected=id===skill.id;
    const power=selected&&s.aim?(f.presented?.power??0):0;
    const poor=!e.canAfford(k,u,power),allowed=e.canAct()&&e.selectableSkill(u,k);
    const cost=Math.round(e.manaCost(k,u,power)*10)/10;
    const reason=!allowed?e.monsterSkillReason?.(k,u)||(u.meleeFollow==='ready'?'파진연격 · 검술만 가능':''):
      cool?'재사용 대기 '+cool+'회':poor?'기력 부족':'';
    let el=slots.children[i];
    if(!el){el=document.createElement('button');slots.append(el);}
    const key=[id,selected,allowed,poor,cool,cost,reason].join('/');
    if(el._state===key)return;
    if(el.dataset.id!==id){
      el.innerHTML='<span class="key"></span><span class="mana-cost"></span>'+icon(id)+'<span class="skill-name"></span>';
      el.lastElementChild.textContent=k.name;
    }
    el._state=key;el.className='skill-button'+(selected?' selected':'')+(cool||poor?' unaffordable':'');
    const tooltip=[k.name,cost?'기력 '+cost:'',reason].filter(Boolean).join(' · ');
    Object.assign(el.dataset,{id,skill:id,skillKey:id,op:'slot'+i,action:'combat-skill',reason,tooltip,
      limited:!allowed?'blocked':cool?'cooldown':poor?'focus':''});
    el.style.setProperty('--skill',k.color);el.disabled=!allowed;el.title=tooltip;
    el.setAttribute('aria-pressed',selected);el.setAttribute('aria-label',k.name);
    el.firstElementChild.textContent=allowed?i+1:'';
    el.children[1].textContent=cool?cool+'회':cost||'';
  });
  meter('hp',u.hp,u.maxHp);meter('mp',u.focus,u.maxFocus);
  $('move-label').textContent=s.aim?'충전':'이동';
  if(s.aim)meter('move',s.charge,1,Math.round(s.charge*100)+'%');
  else meter('move',u.moveLeft,u.maxMove,s.p.speed.toFixed(1)+' m/s');
  const status=[f.stance?.label,u.search?'수색':'',u.retreat?'이탈보':'',u.meleeFollow==='ready'?'연격':'',u.shield?'수비 '+u.shield:'',u.bound?'속박':'',u.stun?'기절':''].filter(Boolean).join(' · ');
  html('combat-status',status?`<span class="status-trigger" data-passive>${status}</span>`:'');
  const d=ui.hud;
  d.turn.dataset.side=g.threatened?'enemy':'player';
  d.turn.textContent=g.overview?'조망':g.threatened?'교전':u.search?'수색':g.raised?'조준':'탐험';
  d.stance.setAttribute('aria-pressed',!!f.stance);
  d.stance.disabled=!!(u.search||s.aim||!e.stance.available(u)&&!f.stance);
  d.search.setAttribute('aria-pressed',!!u.search);
  d.eye.setAttribute('aria-pressed',!!g.firstPerson);
  d.fire.classList.toggle('charging',s.aim);
  d.fire.querySelector('span').textContent=s.aim?Math.round(s.charge*100)+'%':app.fieldAction||'발사';
  d.fire.querySelector('.charge-live').setAttribute('stroke-dasharray',s.charge*100+' 100');
  d.fire.querySelector('.charge-history').setAttribute('stroke-dashoffset',-(u.lastPower??0)*100);
  Object.assign(app.scene,{pred:f.prediction,artilleryVisible:g.raised&&!!f.elevation,matrix:camera.matrixWorldInverse.elements});
  aimInstruments(app,{aiming:g.raised});
  if(!d.wind.hidden)windDial(app,u);
  ui.aim3d.angle.textContent=Math.round(f.elevation?.angle??0)+'°';
  d.projectAim({xyzPreview:f.preview,aimHudCamera:()=>camera.matrixWorldInverse.elements});
  hudStatus(app,ui,u,{on:true});
}
let mini;
const mapScale=860/(radius*2);
function minimap(g){
  const canvas=$('minimap'),ctx=canvas.getContext('2d'),p=g.s.p;
  if(!mini){
    mini=document.createElement('canvas');mini.width=mini.height=860;
    reliefPrint(mini.getContext('2d'));
  }
  ctx.fillStyle='#1d2622';ctx.fillRect(0,0,340,230);
  ctx.drawImage(mini,(p.x+radius-42.5)*mapScale,(p.z+radius-28.75)*mapScale,85*mapScale,57.5*mapScale,0,0,340,230);
  ctx.save();ctx.translate(170,115);
  const pin=(q,color,r)=>{
    ctx.beginPath();ctx.arc(4*(q.x-p.x),4*(q.z-p.z),r,0,Math.PI*2);
    ctx.fillStyle=color;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#17150f';ctx.stroke();
  };
  for(const site of sites)pin(site,'#efe9cc',4);
  for(const t of roadsides)if(dist(t,p)<52)pin(t,g.s.trails.done.includes(t.index)?'#7fd0bc':'#f3ad62',6);
  for(const n of g.near)if(!n.dead)pin(n,'#e4694b',4);
  for(const t of g.targets)pin(t,'#ffd26b',8);
  ctx.rotate(p.yaw);
  ctx.fillStyle='#fcf7db40';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,69,-2.36,-.78);ctx.fill();
  ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(10,10);ctx.lineTo(0,6);ctx.lineTo(-10,10);ctx.closePath();
  ctx.fillStyle='#dbffff';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#16403c';ctx.stroke();ctx.restore();
}

const proj=new T.Vector3();
export function hud(g,camera,time,hints,numbers){
  const s=g.s,p=s.p,h=heroes[s.active],t=g.goal;
  $('location').textContent=g.district?.name??g.site.name;
  $('goal').textContent=objective(s,t);
  $('wayside').textContent=g.local&&g.local!==t?(g.local.watch!=null?'등불 · 길잡이 등 쏘기':(s.trails.pin!=null?'본편 · ':'길가 · ')+g.local.label):'';
  $('bearing').hidden=!t;
  if(t){
    $('distance').textContent=Math.round(dist(p,t))+' m';
    $('needle').style.transform='rotate('+(bearing(p,t)-p.yaw)+'rad)';
  }
  const prompt=g.prompt();
  $('prompt').hidden=!prompt||s.aim;
  if(prompt)html('prompt','<strong>'+prompt.label+'</strong>');
  $('context-interact').hidden=$('prompt').hidden;
  deck(g,camera);minimap(g);
  $('hint').textContent=s.aim?'':g.overview?'끌기 · 이동　Ctrl + 끌기 · 회전　휠 · 거리　V · 현장':
    ui.desktop&&!g.locked?'화면 클릭 · 마우스 고정':hints&&s.time<22?'WASD 이동　·　우클릭 1인칭　·　1–4 기술　·　J 여정첩':'';
  let count=0;
  const root=$('marks'),labels=[];
  function mark(pos,lift,kind,content=''){
    proj.set(pos.x,pos.y+lift,pos.z).project(camera);
    if(proj.z>1||proj.z<0||Math.abs(proj.x)>1||Math.abs(proj.y)>1)return;
    if(kind==='beast'){
      if(labels.some(a=>Math.abs(proj.x-a.x)*innerWidth<183&&Math.abs(proj.y-a.y)*innerHeight<71))return;
      labels.push({x:proj.x,y:proj.y});
    }
    let node=root.children[count++];
    if(!node){node=document.createElement('div');root.append(node);}
    node.className='mark '+kind;
    if(node._content!==content){node.innerHTML=content;node._content=content;}
    node.style.left=(proj.x+1)*50+'%';node.style.top=(1-proj.y)*50+'%';
  }
  for(const u of [...g.near].sort((a,b)=>dist(p,a)-dist(p,b)))if(!u.dead&&dist(p,u)<(s.aim?80:22)&&(u.alarm>0||s.aim||u.intent))
    mark(u,u.h+.3,'beast',(u.intent?(u.intent.mode==='slam'?'도약':u.intent.mode==='rush'?'돌진':u.intent.mode==='bolt'?'혼탄':'！'):u.hp<u.max||s.aim?species[u.kind].name+' · '+u.rank:'')+bar(u.hp,u.max));
  for(const target of g.targets)if(dist(target,p)<(target.trail!=null?82:50))
    mark(target,target.h?target.h+.24:2.25+.08*Math.sin(time*2),'target '+target.key);
  for(let i=0;i<finds.length;i++)if(!s.found.includes(i)&&dist(p,finds[i])<10)mark(finds[i],1.4,'find','✧');
  for(const n of numbers)if(time-n.start<1)mark(n.pos,1.7+time-n.start,'number',n.value);
  while(root.children.length>count)root.lastChild.remove();
}

// A relief print sampled from the same earth and river as the walking surface.
let relief;
function reliefPrint(ctx){
  if(relief)return ctx.putImageData(relief,0,0);
  const size=ctx.canvas.width;
  relief=ctx.createImageData(size,size);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=i/mapScale-radius,z=j/mapScale-radius,h=height(x,z),t=(j*size+i)*4;
    const shade=clamp((height(x+1,z+1)-h)*.18,-.35,.35);
    const grain=Math.sin(i*134.34+j*81.57)*Math.sin(i*.49+j)*.048;
    const wet=h<=waterLevel;
    const k=1+shade+grain-(h%4<.22?.12:0);
    const v=inside(x,z)?(wet?[80,108,105]:road(x,z)<1.55?[222,182,113]:
      [143+h*1.1,139+h*.93,106+h*.77]):[48,57,52];
    for(let m=0;m<3;m++)relief.data[t+m]=v[m]*k;
    relief.data[t+3]=255;
  }
  ctx.putImageData(relief,0,0);
}
export function map(g,onPick){
  const s=g.s,canvas=$('chart'),ctx=canvas.getContext('2d');
  reliefPrint(ctx);
  const position=p=>[(p.x+radius)*mapScale,(p.z+radius)*mapScale];
  ctx.textAlign='center';ctx.font='700 17px "Honro Serif", serif';ctx.lineWidth=5;
  function text(word,x,y,color='#ffe8bd'){
    ctx.strokeStyle='#20251f';ctx.strokeText(word,x,y);ctx.fillStyle=color;ctx.fillText(word,x,y);
  }
  for(const site of sites){
    const [x,y]=position(site);
    const visited=s.visited.includes(site.id);
    const left=x<140?28:x>740?-40:0;
    text(visited?'◆':'◇',x,y+8,visited?'#ffd285':'#dbd8c1');
    text(site.name,x+left,y-13,visited?'#ffebc6':'#cec9b9');
  }
  for(const t of roadsides){
    const [x,y]=position(t);
    text(s.trails.done.includes(t.index)?'●':'○',x,y+5,s.trails.pin===t.index?'#ffe98f':'#92e6db');
  }
  for(const a of rites)text('✦',...position(a),'#ffe098');
  for(const n of s.found)text('✧',...position(finds[n]));
  for(const t of g.targets)text('◎',...position(t),'#ff8460');
  ctx.save();ctx.translate(...position(s.p));ctx.rotate(s.p.yaw);text('▲',0,8,'#a2ffff');ctx.restore();
  const under=e=>{
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*2*radius/r.width-radius,z:(e.clientY-r.top)*2*radius/r.height-radius};
  };
  canvas.onmousemove=e=>{
    const p=under(e);
    canvas.title=roadsides.find(t=>dist(t,p)<19)?.name||'';
  };
  canvas.onclick=e=>{
    const p=under(e),trail=roadsides.find(t=>dist(t,p)<19);
    if(trail)return onPick(10+trail.index);
    const site=sites.find(a=>dist(p,a)<20&&s.visited.includes(a.id));
    if(site)onPick(site.id);
  };
}
export function folio(g){
  const s=g.s,n=level(s.xp);
  const people=heroes.slice(0,g.count).map((h,i)=>{
    const u=s.team[i];
    const kit=u.loadout.map((id,j)=>`<div class="pair"><span>${j+1} · ${C.SKILLS[id].name}　${u.ranks[id]}성</span>${C.SKILLS[id].basic||C.SKILLS[id].ultimate?'<small>고정</small>':button('train-'+id+'-'+i,'수련','',u.ranks[id]>=8||!s.points)}</div>`).join('');
    const skills=spells[i].map(k=>`<div class="art-row">${icon(k.id)}<div><h3>${k.name} · 기력 ${Number(g.fight.e.manaCost(k,g.fight.party[i],0).toFixed(1))}</h3><p>${k.desc}</p>${u.loadout.includes(k.id)?'<small>장전 중</small>':[1,2,3].map(slot=>button('change-'+k.id+'-'+slot+'-'+i,(slot+1)+'번')).join('')}</div></div>`).join('');
    const traits=passives[i].map(k=>`<div class="art-row">${icon(k.id)}<div><h3>${k.name} · ${u.ranks[k.id]}성</h3><p>${k.desc}</p>${button('train-'+k.id+'-'+i,'수련','',u.ranks[k.id]>=8||!s.points)}</div></div>`).join('');
    return `<div class="record"><h3>${h.name} · 경지 ${u.levelOverride||n}</h3>${kit}<details id="art${i}"><summary>기술 교체 · ${spells[i].length}종</summary>${skills}</details><details id="passive${i}"><summary>지속 기술 · ${passives[i].length}종</summary>${traits}</details></div>`;
  }).join('');

  const items=s.items.map(i=>`<div class="record"><div class="pair"><h3>${relics[i][0]}</h3>${button('equip'+i,s.gear===i?'착용 중':'착용',s.gear===i?'chosen':'')}</div><p>${relics[i][1]}</p></div>`).join('');
  const thread=`<div class="record"><h3>밤길에 켜는 등</h3>
   <p>${s.watch.home?'주모가 바가지로 솥전을 쳐서 등불에 답했다.':s.watch.lit.length===6?'고갯주막으로 돌아가 주모에게 종소리를 전하자.':'샛길에서 당집과 돌무덤, 옛 종각을 찾아 불을 옮긴다.'}</p>
   ${rites.map((r,i)=>r.name+'　'+s.watch.lit.filter(n=>Math.floor(n/2)===i).length+'/2').join('<br>')}</div>`;
  const journal=chapters.slice(0,s.progress).reverse().map(c=>`<div class="record"><h3>${c.name}</h3><p>${c.journal}</p></div>`).join('');
  return `${button('setup','자유 설정　F2','primary')}<div class="split"><div><h3>경지 ${n}　<small>${s.xp} ${n<12?'/ '+threshold(n):''}</small></h3>
   <p>수련점 ${s.points} · 수련 한 번에 기술이 한 단계 성장합니다. 1번에는 기본기를 둡니다.</p>${people}${items}</div>
   <div><h3>${s.ended?'동쪽 고개':objective(s,g.goal)}</h3><p>${stats(s)}</p>${thread}<details class="record"><summary>길에서 만난 일　${s.trails.done.length} / ${roadsides.length}</summary>
   ${roadsides.filter(t=>s.trails.seen.includes(t.index)).map(t=>`<h3>${t.name}</h3><p>${s.trails.done.includes(t.index)?t.reply:t.request}</p>`).join('')}</details>${journal}
   ${s.found.map(n=>button('recall'+n,secrets[n].name)).join('')}</div></div>`;
}
export const guideText=`<div class="record"><h3>현장형</h3><p>화면을 클릭해 마우스를 고정합니다. 마우스로 둘러보고 우클릭으로 어깨너머와 1인칭을 전환합니다. Esc로 잠금을 풀고 다시 누르면 메뉴를 엽니다.</p>
<p>WASD 또는 방향키 이동 · Shift 달리기 · Space 도약 · V 조망 · 휠 거리 조절</p></div>
<div class="record"><h3>포격</h3><p>1–4 기술 선택 · Q 태세 · R 수색 · F 수비 또는 수색 종료<br>멈추거나 왼쪽 버튼을 누르면 조준합니다. 누른 채 걸어도 됩니다. 걸음에 따라 조준점이 조금 흔들립니다. 놓으면 발사합니다. 화살이 날아가는 동안에도 적이 다가옵니다. 파산격과 빙호는 비행 중 좌클릭이나 E로 한 번 더 조작합니다. 붉은 마름모 아래 매듭을 직접 맞혀 끊으세요.</p></div>
<div class="record"><h3>동행과 기록</h3><p>Tab 동료 교체 · F2 동행별 경지와 기예 자유 설정 · E 상호작용 · G 목표 확인 · M 지도 · J 여정첩과 기술 교체<br>불가에서 일행이 회복합니다. 방문한 불가로는 지도를 통해 돌아갑니다. 지도의 작은 원을 누르면 길가의 일을 안내합니다. 마친 곳은 쉼터가 됩니다. 제목의 자유 설정에서 버들 활터를 출발지로 고를 수 있습니다. 이 브라우저에 진행이 자동 저장됩니다.</p></div>
<div class="record"><h3>터치</h3><p>왼손으로 걷고, 빈 곳을 끌어 시선을 돌립니다. 포격을 누른 손으로 각도를 바꾸고 놓으세요. 초상을 누르면 동행이 바뀝니다.</p></div>`;
