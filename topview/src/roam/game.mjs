import {cross} from './techniques.mjs';
import {localTask,newWatch,visit,homecoming,awaken} from './watch.mjs';
import {heroes,species,sites,bands,bearing,dist,clamp,level,polar} from './atlas.mjs';
import {waterLevel,inside} from './land.mjs';
import {STEP,clear,walk} from './contact.mjs';
import {advanceStory,bystanders,finds,fires,interact,newQuest,spot,tasks} from './events.mjs';
import {enemy,pursue,incoming,fire,missiles,leap} from './combat.mjs';
import {chapters,camps,secrets,ending} from './tale.mjs';

export const SAVE='honro:realtime-act1:v1';
export const relics=[
  ['쇠촉','모든 포격의 위력이 15% 오른다.'],['누비 덧옷','받는 피해가 32% 줄어든다.'],
  ['솔잎 향낭','기력이 두 배로 빨리 찬다.'],['바람신','걸음과 도약이 가벼워진다.'],
  ['야경꾼의 팔찌','포격이 적에게 닿을 때마다 체력을 9 회복한다.']
];
function lines(d){
  const {part,i}=d;
  if(part==='rite')return visit[i];
  if(part==='homecoming')return homecoming;
  if(part==='find')return secrets[i]?.scene;
  if(part==='camp')return camps[i];
  if(part==='ending')return ending;
  return chapters[i]?.[part];
}
const knownPoint=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const validIndices=(a,n)=>Array.isArray(a)&&a.every(i=>Number.isInteger(i)&&i>=0&&i<n);
function parseRecord(raw){
  if(!raw)return;
  try{
    const s=JSON.parse(raw);
    if(s.version!==1||!Number.isInteger(s.progress)||s.progress<0||s.progress>10||
       !knownPoint(s.p)||!inside(s.p.x,s.p.z)||![s.time,s.p.yaw,s.p.pitch,s.p.vy,s.xp,s.points].every(Number.isFinite)||
       !Array.isArray(s.team)||s.team.length!==4||!(s.team[s.active]?.hp>0)||
       s.team.some(h=>![h.hp,h.max,h.qi,h.training].every(Number.isFinite))||
       !Array.isArray(s.enemies)||s.enemies.some(e=>!species[e.kind]||!knownPoint(e)||!knownPoint(e.home))||
       !Array.isArray(s.quest.flags)||!validIndices(s.visited,10)||!s.visited.length||
       !validIndices(s.heard,10)||!validIndices(s.found,10)||!validIndices(s.items,relics.length)||
       s.watch&&(!validIndices(s.watch.seen,3)||!validIndices(s.watch.lit,6))||
       s.dialogue&&!Array.isArray(lines(s.dialogue)?.[s.dialogue.line])||
       s.rounds&&!s.rounds.every(b=>knownPoint(b)&&knownPoint(b.acc))||
       s.zones&&!s.zones.every(knownPoint)||s.gates&&!s.gates.every(knownPoint))return;
    return s;
  }catch{return;}
}
export function readSave(storage){
  try{return parseRecord(storage?.getItem(SAVE))??parseRecord(storage?.getItem(SAVE+':previous'));}
  catch{return;}
}
function player(pos,yaw){
  return {...pos,yaw,pitch:.09,vy:0,grounded:true,speed:0,face:yaw};
}
function fresh(){
  const p=player(spot(0,-3,4),-.54);
  return {version:1,time:0,shots:0,hits:0,kills:0,falls:0,p,wind:{x:0,z:0},progress:0,
    active:0,xp:0,points:0,items:[],gear:-1,team:heroes.map(({hp})=>({hp,max:hp,qi:100,training:0})),
    quest:newQuest(),visited:[0],found:[],heard:[],enemies:[],pressure:0,grace:1,cool:0,dodge:0,
    switchTime:0,roll:0,aim:false,special:false,charge:0,ended:false,dialogue:null};
}
const inRange=(a,b,r)=>dist(a,b)<=r&&Math.abs(a.y-b.y)<3&&clear(a,b);
export class Journey {
  constructor({record,storage,emit=()=>{}}={}){
    const s=this.s=record??fresh();
    s.watch??=newWatch();
    this.storage=storage;this.emit=emit;this.rounds=s.rounds??[];this.zones=s.zones??[];
    delete s.rounds;delete s.zones;
    if(!record){
      bands.forEach((group,i)=>group.forEach(([x,z,k,l],j)=>this.spawn(i+'-'+j,spot(i,x,z),k,l)));
    }
    this.refresh();
  }
  get paused(){return !!(this.s.dialogue||this.loss);}
  get count(){const i=this.s.progress;return i>=9?4:i>=6?3:i>=2?2:1;}
  get threatened(){return this.near.some(e=>!e.dead&&(e.intent||dist(e,this.s.p)<10&&e.alarm>0));}
  spawn(id,pos,kind,rank,wave=false){this.s.enemies.push(enemy(id,pos,kind,rank,wave));}
  fx(kind,pos,value){this.emit({kind,pos:{...pos},value});}
  note(text){this.emit({kind:'note',text});}
  save(reset=false){
    if(this.loss||!this.storage)return;
    const s=this.s;
    try{
      const str=JSON.stringify({...s,rounds:this.rounds,zones:this.zones,aim:false,charge:0,special:false,roll:0,grace:Math.max(1,s.grace)});
      const last=this.storage.getItem(SAVE);
      if(!reset&&parseRecord(last))this.storage.setItem(SAVE+':previous',last);
      this.storage.setItem(SAVE,str);
      if(reset)this.storage.removeItem(SAVE+':previous');
      this.saved=s.time;
    }catch{this.note('저장 공간을 확인해 주세요. 이번 기록을 쓰지 못했습니다.');}
  }
  refresh(){
    const s=this.s,p=s.p;
    this.near=s.enemies.filter(e=>!(e.dead&&e.age>1)&&dist(e,p)<39&&
      (s.progress||s.quest.flags[0]||!e.id.startsWith('0-')));
    const byRange=(a,b)=>dist(p,a)-dist(p,b);
    const main=tasks(s).sort(byRange),extra=localTask(s).sort(byRange);
    this.targets=[...main,...extra];
    this.goal=main[0]??extra[0];
    this.local=extra[0];
    this.site=sites.reduce((a,b)=>dist(a,p)<dist(b,p)?a:b);
  }
  prompt(){
    const s=this.s,p=s.p;
    for(const t of this.targets)if(!['shot','escort'].includes(t.key)&&
       (t.key!=='thread'||s.quest.route>=30)&&inRange(p,t,3.25))return t;
    const gate=s.gates?.findIndex(t=>inRange(p,t,1.7));
    if(gate>=0)return {...s.gates[gate],key:'gate',index:gate,label:'진목 건너기'};
    const i=this.site.id;
    if((s.progress||s.quest.started)&&inRange(p,fires[i],2.9))return {...fires[i],index:i,key:'camp',label:'불가에서 쉬기'};
    for(let n=0;n<finds.length;n++)if(!s.found.includes(n)&&inRange(p,finds[n],2.75))
      return {...finds[n],index:n,key:'find',label:'흔적 살피기'};
  }
  use(){
    if(this.paused||this.s.leap)return;
    const t=this.prompt();
    if(t){
      this.cancel();
      if(t.key==='gate')cross(this,t.index);
      else if(t.key==='rite'||t.key==='homecoming')awaken(this,t);
      else interact(this,t);
      this.refresh();
    }
    else if(this.goal?.key==='shot')this.note('마우스 왼쪽을 누른 채 겨누고 놓기');
  }
  gain(amount){
    const s=this.s,before=level(s.xp);s.xp+=amount;
    const up=level(s.xp)-before;
    if(up){
      s.points+=up;
      for(const h of s.team){h.max+=up*7;if(h.hp>0)h.hp=Math.min(h.max,h.hp+up*20);}
      this.fx('level',s.p);this.note('경지 '+level(s.xp)+'  ·  수련점 +'+up);
    }
  }
  train(i){
    const s=this.s,h=s.team[i];
    if(i<this.count&&h.training<5&&s.points>0){s.points--;h.training++;this.fx('level',s.p);this.save();}
  }
  change(i){
    const h=this.s.team[i];
    if(h?.training){h.alternate=!h.alternate;this.save();}
  }
  equip(i){if(this.s.items.includes(i)){this.s.gear=i;this.save();}}
  discover(i){
    const s=this.s;s.found.push(i);this.gain(24);
    const n=[1,2,3,0,2,3,0,1,2,0][i];
    if(!s.items.includes(n)){s.items.push(n);if(s.gear<0)s.gear=n;this.reward=relics[n][0];}
    else{s.points++;this.reward='수련점 +1';}
    this.fx('find',s.p);this.say('find',i);
  }
  cancel(){this.s.aim=false;this.s.charge=0;this.s.special=false;}
  swap(i,force=false){
    const s=this.s;
    if(this.s.leap&&!force)return;
    if(i<0||i>=this.count||!s.team[i].hp||!force&&(s.switchTime>0||s.active===i))return;
    if(s.progress===4&&s.quest.flags[0]&&i===1&&!force)return this.note('담허는 물길을 붙들고 있다');
    s.active=i;s.switchTime=.8;s.cool=0;this.cancel();this.fx('swap',s.p,i);
  }
  focus(){
    const s=this.s;
    if(this.paused||s.leap||s.cool>0||s.roll>0)return;
    s.aim=true;this.fx('charge',s.p,s.active);
  }
  skill(){
    const s=this.s;
    if(s.team[s.active].qi<35)return this.note('기력이 모자란다');
    s.special=!s.special;this.fx('swap',s.p,s.active);
  }
  release(){if(!this.paused)fire(this);}
  jump(){
    const s=this.s,p=s.p;if(!p.grounded||this.paused)return;
    p.vy=s.gear===3?9.2:7.5;p.grounded=false;this.fx('jump',p);
  }
  evade(x,z){
    const s=this.s;if(s.dodge>0||!s.p.grounded)return;
    this.cancel();s.dodge=2.2;s.roll=.32;s.grace=.46;
    s.direction=s.p.yaw+Math.atan2(x,z||(!x?-1:0));this.fx('dodge',s.p);
  }
  say(part,i){
    this.cancel();
    this.s.dialogue={part,i,line:0};this.s.grace=2;
  }
  get line(){
    const d=this.s.dialogue;
    if(!d)return;
    return lines(d)[d.line];
  }
  next(skip=false){
    const s=this.s,d=s.dialogue;if(!d)return;
    d.line++;
    if(skip||!this.line){
      s.dialogue=null;
      if(this.reward){this.note(this.reward);this.reward=null;}
      if(d.part==='ending')this.emit({kind:'ending'});
      if(d.part==='camp')this.emit({kind:'camp'});
      this.save();
    }
  }
  hush(){
    this.rounds.length=0;this.zones.length=0;
    for(const e of this.s.enemies){
      if(e.wave){e.dead=true;e.age=1.2;}
      if(!e.dead&&dist(e,this.s.p)<26){e.intent=null;e.wait=4;e.alarm=0;e.stun=3;}
    }
  }
  finish(){
    const s=this.s,i=s.progress;
    if(i>=10)return;
    this.hush();this.gain(38);
    s.progress++;s.quest=newQuest();this.heal();
    if(i===0&&!s.items.includes(0)){s.items.push(0);if(s.gear<0)s.gear=0;}
    this.reward=({0:'쇠촉을 얻었다',1:'담허가 동행한다',5:'휘겸이 동행한다',8:'소단과 함께 진을 지킬 수 있다'})[i];
    this.say('finish',i);this.refresh();this.save();
  }
  heal(){for(const h of this.s.team){h.hp=h.max;h.qi=100;}}
  rest(i){
    const s=this.s;
    if(this.threatened)return this.note('위협을 벗어나야 쉴 수 있다');
    this.heal();s.grace=4;this.fx('rest',fires[i]);this.camp=i;
    // The last conversation on the high pass belongs after the farewell.
    if((i===9?s.ended:s.progress>i)&&!s.heard.includes(i)){
      s.heard.push(i);this.say('camp',i);
    }else this.emit({kind:'camp'});
    this.save();
  }
  travel(i){
    const s=this.s;
    if(!s.visited.includes(i))return;
    this.cancel();this.rounds=[];this.zones=[];this.camp=null;
    delete s.leap;
    s.p=player(spot(i,-3,5),.56);s.grace=4;s.roll=0;
    this.refresh();this.save();
  }
  defeat(reason){this.loss=reason;this.cancel();}
  retry(recover=false){
    const s=this.s;
    delete this.loss;if(!recover)s.falls++;this.heal();
    if(s.progress===9){
      s.quest=newQuest();s.enemies=s.enemies.filter(e=>!e.wave);
    }
    for(const e of s.enemies)if(!e.dead){
      Object.assign(e,e.home,{vy:0,kx:0,kz:0,alarm:0,intent:null,wait:2,grounded:true});
    }
    this.travel(s.visited.at(-1));
  }
  entities(){
    const s=this.s,p=s.p,d=s.dialogue,people=bystanders(s);
    const hero=heroes[s.active],others=this.count;
    const moving=p.speed>.15;
    const action=s.aim?'aim':s.cool>0?'shoot':!p.grounded?'jump':moving?'run':'idle';
    people.push({...p,id:'hero',leap:!!s.leap,leapAim:!!(s.aim&&s.special&&s.active===2&&s.team[2].alternate),name:hero.name,kind:hero.kind,action,
      yaw:s.aim||s.cool>0?p.yaw:p.face,phase:s.aim?s.charge:clamp(1-s.cool/.34)});
    const gather=d||this.camp!=null||dist(p,fires[this.site.id])<5;
    if(gather){
      for(let i=0;i<others;i++)if(i!==s.active&&!people.some(u=>u.kind===heroes[i].kind)){
        // Near a rock or a wall, free ground can be the very same point for
        // two travellers. Keep the opening between speakers clear.
        let place,score=-Infinity;
        for(let k=0;k<9;k++){
          const pos=polar(p,p.yaw+(i-1.5)*.95+k*1.75,2.3);
          const next=spot(this.site.id,pos.x-this.site.x,pos.z-this.site.z);
          const space=people.reduce((r,u)=>Math.min(r,dist(next,u)),1.1);
          const merit=space-Math.abs(next.y-p.y)*.22-(clear(p,next)?0:1);
          if(merit>score){place=next;score=merit;}
          if(score>.88)break;
        }
        people.push({...place,id:'party'+i,name:heroes[i].name,kind:heroes[i].kind,yaw:bearing(place,p),action:'idle',speed:0});
      }
    }
    if(d&&this.line){
      const [name,line]=this.line,speaker=people.find(u=>u.name===name);
      if(speaker){
        speaker.action='talk';speaker.line=line;
        const other=speaker.listener?people.find(u=>u.id===speaker.listener):
          people.find(u=>u!==speaker&&(speaker.id==='hero'||u.id==='hero'));
        if(other){
          speaker.yaw=bearing(speaker,other);other.yaw=bearing(other,speaker);
          const eyes=u=>({x:u.x,y:u.y+(u.state==='halt'?.98:1.48)*(u.scale??1),z:u.z});
          speaker.lookAt=eyes(other);other.lookAt=eyes(speaker);
        }
      }
    }
    if(s.lantern?.until>s.time)people.push({...s.lantern,id:'summoned',kind:'summon_lantern',yaw:0,action:'idle',speed:0});
    return [...people,...this.near];
  }
  tick(input={}){
    if(this.paused)return;
    const s=this.s,p=s.p,dt=STEP;
    s.time+=dt;s.grace-=dt;s.pressure-=dt;s.cool-=dt;s.dodge-=dt;s.roll-=dt;s.switchTime-=dt;
    const still=s.progress===8||s.progress===9;
    s.wind={x:still?0:2.7*Math.sin(s.time*.09+.85),z:still?0:1.2*Math.cos(s.time*.12)};
    if(s.aim)s.charge=clamp(s.charge+dt*1.55);
    for(const h of s.team)h.qi=Math.min(100,h.qi+dt*(s.gear===2?14:7));
    const {x=0,z=0,sprint=false}=input;
    const magnitude=clamp(Math.hypot(x,z));
    const speed=s.roll>0?13:magnitude*(s.aim?1.3:sprint?8:4.7)*(s.gear===3?1.18:1);
    const yaw=s.roll>0?s.direction:p.yaw+Math.atan2(x,z);
    if(speed)p.face=yaw;
    const oldX=p.x,oldZ=p.z;
    const impact=s.leap?leap(this):walk(p,Math.sin(yaw)*speed*dt,-Math.cos(yaw)*speed*dt,dt);
    p.speed=Math.hypot(p.x-oldX,p.z-oldZ)/dt;
    if(p.y<waterLevel-.85)return this.defeat('깊은 물에 휩쓸렸다');
    if(impact)incoming(this,impact*9,p);
    if(this.paused)return;
    this.refresh();
    const id=this.site.id;
    if(dist(this.site,p)<12&&!s.visited.includes(id)){
      s.visited.push(id);this.note(this.site.name);this.save();
    }
    this.near.forEach(e=>pursue(this,e));
    if(this.paused)return;
    missiles(this);
    if(!this.paused)advanceStory(this,dt);
    if(!this.paused&&p.grounded&&s.time-(this.saved||0)>12&&!this.threatened)this.save();
  }
}
