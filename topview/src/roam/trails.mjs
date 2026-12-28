import {trails} from './districts.mjs';
import {height} from './land.mjs';
import {freePoint,clear} from './contact.mjs';
import {dist} from './atlas.mjs';

// Trail progress lives beside the pilgrimage. Abandoning a delivery, falling
// in the tide or taking a different road never resets the main quest.
export const freshTrails=()=>({seen:[],done:[],lit:[],pin:null,started:[],delivery:null});
const target=(t,at,i,label)=>({...at,key:'shot',trail:t.index,index:t.index*4+i,
  h:2.55,r:.78,label,asset:'pass_lamp'});
function signals(t){
  if(t.job==='range')return [20,40,60].map((d,i)=>target(t,{x:t.x+d,z:t.z,y:t.grade},i,d+' m 등 맞히기'));
  if(t.job!=='lamp')return [];
  const pair=[];
  for(const side of [1,-1]){
    for(let j=0;j<60;j++){
      const angle=side*(.21*j+.52)+t.index,range=11+((j+3*t.index)%14);
      const p=freePoint({x:t.x+range*Math.sin(angle),z:t.z+range*Math.cos(angle)},.9);
      if(Math.abs(p.y-t.grade)>6||!clear({...t,y:t.grade},p,1.5,1.6)||pair.some(q=>dist(q,p)<8))continue;
      pair.push(target(t,p,pair.length,'봉화 밝히기'));break;
    }
  }
  if(pair.length!==2)throw new Error(t.name+'에서 등이 보이지 않습니다');
  return pair;
}
export const roadsides=trails.map(t=>({...t,y:height(t.x,t.z),trail:t.index,key:'trail',label:t.name+' 살피기',
  lamps:signals(t),marker:freePoint({x:t.x-1.8,z:t.z+1.35}),drop:t.end&&{...freePoint({x:t.end[0],z:t.end[1]}),key:'deliver',trail:t.index,label:'짐 내려놓기'}}));
const range=roadsides.find(t=>t.job==='range');
const guards=(s,t)=>s.enemies.filter(n=>!n.dead&&n.guard===t.index);
function actions(s,t){
  const w=s.trails,i=t.index;
  if(t===range&&w.done.includes(i)&&!w.replay)return [{...t,key:'practice',
    label:'다시 쏘기'+(w.best?' · 최고 '+w.best+'발':'')}];
  if(w.delivery?.index===i)return [{...t.drop,label:'짐 내려놓기 · '+Math.ceil(Math.max(0,w.delivery.until-s.time))+'초'}];
  if(!w.started.includes(i))return [t];
  if(t.lamps.length){
    const left=t.lamps.filter(l=>!w.lit.includes(l.index));
    if(t.job==='range'&&dist(t,s.p)>3.25)return [{...t,label:'활터의 사대에 서기'}];
    return t.job==='range'?left.slice(0,1):left;
  }
  if(t.job==='guard'){
    const enemies=guards(s,t);
    if(enemies.length)return enemies.map(n=>({...n,trail:i,key:'hunt',label:t.name+' · '+enemies.length+'마리 남음'}));
  }
  return [{...t,label:t.job==='run'?'짐을 메고 출발':t.job==='take'?t.request:'남은 흔적 살피기'}];
}
export function trailTasks(s){
  const w=s.trails,p=s.p;
  const nearby=roadsides.filter(t=>!w.done.includes(t.index)&&(w.pin===t.index||w.delivery?.index===t.index||dist(t,p)<42));
  if(w.done.includes(range.index)&&(w.replay||dist(p,range)<3))nearby.push(range);
  return nearby.flatMap(t=>actions(s,t)).sort((a,b)=>dist(a,p)-dist(b,p));
}
export function tickTrails(g){
  const {s}=g,w=s.trails;
  if(w.replay&&dist(range,s.p)>12){
    w.replay=false;if(w.pin===range.index)w.pin=null;
    for(const l of range.lamps)if(!w.lit.includes(l.index))w.lit.push(l.index);
  }
  if(w.delivery&&s.time>=w.delivery.until){
    w.delivery=null;g.note('짐을 출발지에 맡겼다. 다시 나를 수 있다.');
  }
  const t=roadsides.find(t=>dist(t,s.p)<13);
  if(!t||w.seen.includes(t.index))return;
  w.seen.push(t.index);g.note(t.name+'  ·  '+t.request);g.fx('bell',t);
}
function finish(g,t){
  const w=g.s.trails,i=t.index;
  if(t===range){
    const shots=g.s.shots-(w.firstShot??0);
    w.best=Math.min(w.best??Infinity,Math.max(1,shots));
    if(w.replay){
      w.pin=null;w.replay=false;
      g.note('세 등 명중 · '+shots+'발  /  최고 '+w.best+'발');g.save();return;
    }
  }
  if(w.done.includes(i))return;
  w.done.push(i);if(w.pin===i)w.pin=null;
  if(w.delivery?.index===i)w.delivery=null;
  g.gain(t.job==='take'?28:t.job==='guard'?64:52);
  g.s.points++;g.fx('level',t);
  g.reward=t.name+'  ·  수련점 +1  ·  쉼터 개방';
  g.say('reply',i);g.save();
}
export function work(g,t){
  const {s}=g,w=s.trails,k=roadsides[t.trail],i=k.index;
  if(t.key==='deliver')return finish(g,k);
  w.pin=i;
  if(t.key==='practice'){
    w.replay=true;w.firstShot=s.shots;
    w.lit=w.lit.filter(n=>!k.lamps.some(l=>l.index===n));
    g.heal();g.save();return;
  }
  if(!w.started.includes(i)){
    if(k===range)w.firstShot=s.shots;
    w.started.push(i);g.say('trail',i);g.save();return;
  }
  if(k.job==='run'){
    if(w.delivery&&w.delivery.index!==i)return g.note('먼저 메고 있는 짐을 내려놓자.');
    const time=Math.ceil(dist(k,k.drop)/3.5)+14;
    w.delivery={index:i,until:s.time+time};
    g.note(time+'초 안에 다음 수레까지');g.save();return;
  }
  if(k.lamps.length)return g.note(k.request);
  if(k.job==='guard'&&guards(s,k).length)return;
  finish(g,k);
}
export function signal(g,t){
  const w=g.s.trails,k=roadsides[t.trail];
  if(w.lit.includes(t.index))return;
  w.lit.push(t.index);g.fx('torch',t);g.fx('bell',t);
  if(k.lamps.every(l=>w.lit.includes(l.index)))finish(g,k);
  else{g.note(t.label+'  ·  성공');g.save();}
}
