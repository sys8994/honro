import {THREE as T} from '../../characters/world-api.mjs';
import {techniques,species,heroes,sites,bearing,dist,level,threshold,clamp} from './atlas.mjs';
import {finds,objective} from './events.mjs';
import {height,road,inside,waterLevel,rites} from './land.mjs';
import {chapters,secrets} from './tale.mjs';
import {relics} from './game.mjs';

export const $=id=>document.getElementById(id);
export const button=(op,text,cls='',disabled=false)=>`<button data-op="${op}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`;
const portrait=i=>new URL('../../../shared/assets/portraits/approved-v1/'+['seoro','damheo','hwigyeom','sodan'][i]+'.webp',import.meta.url).href;
const bar=(v,max,cls='')=>`<span class="bar ${cls}"><i style="width:${clamp(v/max)*100}%"></i></span>`;
const html=(key,text)=>{const node=$(key);if(node._last!==text){node.innerHTML=text;node._last=text;}};
const clock=seconds=>Math.floor(seconds/60)+'분 '+Math.floor(seconds%60)+'초';
export function stats(s){
  return `경지 ${level(s.xp)}　·　${clock(s.time)}　·　${s.shots}발 중 ${s.hits}발 명중`;
}
function party(g){
  const s=g.s;
  const node=$('party');
  const key=[s.active,g.count,...s.team.map(h=>h.hp>0)].join();
  if(node.dataset.roster!==key){
    node.dataset.roster=key;
    html('party',s.team.slice(0,g.count).map((h,i)=>{
      const active=s.active===i;
      const name=heroes[i].name;
      const face=`<span class="medal" style="background-image:url(${portrait(i)})"><kbd>${i+1}</kbd></span>`;
      const vitality=`<span class="vitals"><label>${name}<small>${h.hp} / ${h.max}</small></label>${bar(h.hp,h.max)}${bar(Math.floor(h.qi),100,'qi')}</span>`;
      return `<button aria-label="${name}" data-op="hero${i}" class="${active?'active':''}" ${!h.hp?'disabled':''}>${face}${active?vitality:''}</button>`;
    }).join(''));
  }
  const h=s.team[s.active],v=node.children[s.active].querySelector('.vitals');
  v.querySelector('small').textContent=h.hp+' / '+h.max;
  v.querySelector('.bar i').style.width=clamp(h.hp/h.max)*100+'%';
  v.querySelector('.qi i').style.width=Math.floor(h.qi)+'%';
}
const proj=new T.Vector3();
export function hud(g,camera,time,hints,numbers){
  const s=g.s,p=s.p,h=heroes[s.active],t=g.goal;
  $('location').textContent=g.site.name;
  $('goal').textContent=objective(s,t);
  $('wayside').textContent=g.local&&g.local!==t?'등불 · '+(g.local.watch!=null?'길잡이 등 쏘기':g.local.label):'';
  $('bearing').hidden=!t;
  if(t){
    $('distance').textContent=Math.round(dist(p,t))+' m';
    $('needle').style.transform='rotate('+(bearing(p,t)-p.yaw)+'rad)';
  }
  const prompt=g.prompt();
  $('prompt').hidden=!prompt||s.aim;
  if(prompt)html('prompt','<kbd>E</kbd> '+prompt.label);
  $('charge').hidden=!s.aim;
  if(s.aim){
    const angle=Math.round(p.pitch*180/Math.PI),wind=Math.hypot(s.wind.x,s.wind.z);
    const index=Math.round((Math.atan2(s.wind.x,-s.wind.z)-p.yaw)*4/Math.PI);
    const arrow='↑↗→↘↓↙←↖'[(index%8+8)%8];
    $('charge').style.setProperty('--power',s.charge*100+'%');
    $('charge').querySelector('span').textContent=angle+'°　'+Math.round(s.charge*100)+'%　'+(wind<.1?'무풍':'바람 '+arrow+' '+wind.toFixed(1));
  }
  party(g);
  const skill=s.special,ability=s.team[s.active].alternate?techniques[s.active][0]:h.skill;
  html('attack',`<strong>${skill?ability:h.weapon}</strong>　<kbd>F</kbd> ${skill?'취소':ability+' · 35'}<div><kbd>Space</kbd> 도약　 <kbd>Q</kbd> ${s.dodge>0?s.dodge.toFixed(1)+'초':'회피'}</div>`);
  const mobile=document.querySelector('#touch .skill');
  mobile.classList.toggle('chosen',skill);
  mobile.textContent=skill?'취소':'기예';
  $('hint').textContent=s.aim?'놓아 발사　·　오른쪽 클릭으로 취소':hints&&s.time<75?
    s.progress===0&&!s.quest.started?'WASD 이동　·　오른쪽 끌기 시점　·　Shift 달리기':'왼쪽을 누른 채 겨눈 뒤 놓기　·　Tab 조작법':'';
  let count=0;
  const root=$('marks');
  function mark(pos,lift,kind,content=''){
    proj.set(pos.x,pos.y+lift,pos.z).project(camera);
    if(proj.z>1||proj.z<0||Math.abs(proj.x)>1||Math.abs(proj.y)>1)return;
    let node=root.children[count++];
    if(!node){node=document.createElement('div');root.append(node);}
    node.className='mark '+kind;
    if(node._content!==content){node.innerHTML=content;node._content=content;}
    node.style.left=(proj.x+1)*50+'%';node.style.top=(1-proj.y)*50+'%';
  }
  for(const u of g.near)if(!u.dead&&dist(p,u)<22&&(u.alarm>0||s.aim||u.intent))
    mark(u,u.h+.3,'beast',(u.intent?(u.intent.mode==='slam'?'도약':u.intent.mode==='rush'?'돌진':u.intent.mode==='bolt'?'혼탄':'！'):u.hp<u.max?species[u.kind].name:'')+bar(u.hp,u.max));
  for(const target of g.targets)if(dist(target,p)<50)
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
    const x=i/2-215,z=j/2-225,h=height(x,z),t=(j*size+i)*4;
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
  const position=p=>[(p.x+215)*2,(p.z+225)*2];
  ctx.textAlign='center';ctx.font='700 23px "Honro Serif", serif';ctx.lineWidth=5;
  function text(word,x,y,color='#ffe8bd'){
    ctx.strokeStyle='#20251f';ctx.strokeText(word,x,y);ctx.fillStyle=color;ctx.fillText(word,x,y);
  }
  for(const site of sites){
    const [x,y]=position(site);
    const visited=s.visited.includes(site.id);
    const left=x<140?28:x>740?-40:0;
    text(visited?'◆':'◇',x,y+8,visited?'#ffd285':'#dbd8c1');
    text(site.name,x+left,y-21,visited?'#ffebc6':'#cec9b9');
  }
  for(const a of rites)text('✦',...position(a),'#ffe098');
  for(const n of s.found)text('✧',...position(finds[n]));
  for(const t of g.targets)text('◎',...position(t),'#ff8460');
  ctx.save();ctx.translate(...position(s.p));ctx.rotate(s.p.yaw);text('▲',0,8,'#a2ffff');ctx.restore();
  canvas.onclick=e=>{
    const r=canvas.getBoundingClientRect();
    const p={x:(e.clientX-r.left)*430/r.width-215,z:(e.clientY-r.top)*430/r.height-225};
    const site=sites.find(a=>dist(p,a)<20&&s.visited.includes(a.id));
    if(site)onPick(site.id);
  };
}
export function folio(g){
  const s=g.s,n=level(s.xp);
  const people=heroes.slice(0,g.count).map((h,i)=>{
    const rank=s.team[i].training,alt=s.team[i].alternate;
    const [name,description]=techniques[i];
    const choose=rank?button('change'+i,(alt?h.skill:name)+' 장전'):'첫 수련에 '+name+' 습득';
    return `<div class="record"><div class="pair"><h3>${h.name} · ${alt?name:h.skill}</h3>${button('train'+i,'수련 '+rank+'/5','',rank>=5||!s.points)}</div><p>${alt?description:h.tip}</p><div class="pair">${choose}</div></div>`;
  }).join('');
  const items=s.items.map(i=>`<div class="record"><div class="pair"><h3>${relics[i][0]}</h3>${button('equip'+i,s.gear===i?'착용 중':'착용',s.gear===i?'chosen':'')}</div><p>${relics[i][1]}</p></div>`).join('');
  const thread=`<div class="record"><h3>밤길에 켜는 등</h3>
   <p>${s.watch.home?'주모가 바가지로 솥전을 쳐서 등불에 답했다.':s.watch.lit.length===6?'고갯주막으로 돌아가 주모에게 종소리를 전하자.':'샛길에서 당집과 돌무덤, 옛 종각을 찾아 불을 옮긴다.'}</p>
   ${rites.map((r,i)=>r.name+'　'+s.watch.lit.filter(n=>Math.floor(n/2)===i).length+'/2').join('<br>')}</div>`;
  const journal=chapters.slice(0,s.progress).reverse().map(c=>`<div class="record"><h3>${c.name}</h3><p>${c.journal}</p></div>`).join('');
  return `<div class="split"><div><h3>경지 ${n}　<small>${s.xp} ${n<12?'/ '+threshold(n):''}</small></h3>
   <p>수련점 ${s.points} · 한 점마다 해당 인물의 포격 위력이 10% 오른다.</p>${people}${items}</div>
   <div><h3>${s.ended?'동쪽 고개':objective(s,g.goal)}</h3><p>${stats(s)}</p>${thread}${journal}
   ${s.found.map(n=>button('recall'+n,secrets[n].name)).join('')}</div></div>`;
}
export const guideText=`<div class="record"><h3>걸음과 시선</h3><p>WASD 이동 · Shift 달리기 · Space 도약 · Q 회피<br>오른쪽 끌기 또는 방향키로 둘러보고 휠로 거리를 바꿉니다. 위쪽 화살표가 가리키는 쪽이 다음 목적지입니다.</p></div>
<div class="record"><h3>포격</h3><p>마우스 왼쪽이나 R을 누르면 시간이 느려집니다. 누른 채 끌어 각도를 정하고, 놓아 발사합니다. 오른쪽 클릭으로 취소할 수 있습니다. 붉은 마름모 아래 매듭은 직접 맞혀야 끊어집니다.</p><p>F로 기예를 장전합니다. 푸른 기력은 저절로 찹니다. 붉은 원이 차기 전에 벗어나세요. 문지기와 산군 사슴의 강타는 도약으로 넘을 수 있습니다.</p></div>
<div class="record"><h3>동행과 기록</h3><p>1–4 동행 교체 · E 살피기 · M 지도 · J 여정첩<br>불가에서 일행이 회복합니다. 여정첩에서 기예를 수련하고 장비를 바꿀 수 있습니다. 이 기기의 브라우저에 자동으로 저장됩니다.</p></div>
<div class="record"><h3>터치</h3><p>왼손으로 걷고, 빈 곳을 끌어 시선을 돌립니다. 포격을 누른 손으로 각도를 바꾸고 놓으세요. 초상을 누르면 동행이 바뀝니다.</p></div>`;
