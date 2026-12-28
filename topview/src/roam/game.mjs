import {FieldBattle,enemy,spells,initial,passives} from './combat.mjs';
import {C} from './field.mjs';
import {localTask,newWatch,visit,homecoming,awaken} from './watch.mjs';
import {heroes,species,sites,bands,bearing,dist,clamp,level,polar} from './atlas.mjs';
import {freshTrails,roadsides,tickTrails,trailTasks,work} from './trails.mjs';
import {settleWildlife} from './packs.mjs';
import {waterLevel,inside} from './land.mjs';
import {STEP,clear} from './contact.mjs';
import {advanceStory,bystanders,finds,fires,interact,newQuest,spot,tasks} from './events.mjs';

import {chapters,camps,secrets,ending} from './tale.mjs';

export const SAVE='honro:realtime-act1:v1';
export const relics=[
  ['쇠촉','모든 포격의 위력이 15% 오른다.'],['누비 덧옷','받는 피해가 32% 줄어든다.'],
  ['솔잎 향낭','기력이 두 배로 빨리 찬다.'],['바람신','걸음이 가벼워진다.'],
  ['야경꾼의 팔찌','포격이 적에게 닿을 때마다 체력을 9 회복한다.']
];
function lines(d){
  const {part,i}=d;
  if(part==='trail'||part==='reply'){
    const t=roadsides[i];if(!t)return;
    return [['',part==='trail'?t.request:t.reply]];
  }
  if(part==='rite')return visit[i];
  if(part==='homecoming')return homecoming;
  if(part==='find')return secrets[i]?.scene;
  if(part==='camp')return camps[i];
  if(part==='ending')return ending;
  return chapters[i]?.[part];
}
const knownPoint=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const validIndices=(a,n)=>Array.isArray(a)&&a.every(i=>Number.isInteger(i)&&i>=0&&i<n);
export function resetKit(h,i){
  h.levelOverride=0;h.slot=0;h.loadout=[...initial[i]];
  h.ranks=Object.fromEntries([...spells[i],...passives[i]].map(k=>[k.id,k.passive?0:1]));
}
function validKit(h,i){
  if(!h||!Number.isInteger(h.levelOverride)||h.levelOverride<0||h.levelOverride>C.MAX_LEVEL||
    !Number.isInteger(h.slot)||h.slot<0||h.slot>3||!Array.isArray(h.loadout)||h.loadout.length!==4||
    h.loadout[0]!==initial[i][0]||new Set(h.loadout).size!==4||!h.loadout.every(id=>spells[i].some(sk=>sk.id===id)))return false;
  return [...spells[i],...passives[i]].every(k=>{
    const n=h.ranks?.[k.id];
    return Number.isInteger(n)&&n>=(k.passive?0:1)&&n<=(k.basic||k.ultimate?1:8);
  });
}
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
       s.trails&&(!['seen','done','started'].every(k=>validIndices(s.trails[k],roadsides.length))||
         !validIndices(s.trails.lit,roadsides.length*4)||s.trails.pin!=null&&!roadsides[s.trails.pin]||
         s.trails.delivery&&(!roadsides[s.trails.delivery.index]?.drop||!Number.isFinite(s.trails.delivery.until)))||
       s.dialogue&&!Array.isArray(lines(s.dialogue)?.[s.dialogue.line])||
       s.rounds&&!s.rounds.every(b=>knownPoint(b)&&knownPoint(b.acc))||
       s.zones&&!s.zones.every(knownPoint)||s.gates&&!s.gates.every(knownPoint))return;
    if(s.combat){
      const b=s.combat;
      if(!Array.isArray(b.units)||!Array.isArray(b.enemyTurn?.actions)||!Array.isArray(b.projectiles)||
        !b.projectiles.every(p=>typeof p.owner==='string'&&(!p.xyz||knownPoint(p.xyz)))||
        s.team.some((h,i)=>!Array.isArray(h.loadout)||h.loadout.length!==4||!h.loadout[h.slot]||
          !h.loadout.every(id=>spells[i].some(skill=>skill.id===id)&&h.ranks?.[id]>0)||
          !b.units.some(u=>u.id==='p-'+spells[i][0].cls&&Number.isFinite(u.hp)&&Number.isFinite(u.focus))))return;
    }
    return s;
  }catch{return;}
}
export function readSave(storage){
  try{return parseRecord(storage?.getItem(SAVE))??parseRecord(storage?.getItem(SAVE+':previous'));}
  catch{return;}
}
function player(pos,yaw){
  return {...pos,yaw,pitch:6*Math.PI/180,viewPitch:0,vy:0,grounded:true,speed:0,face:yaw};
}
function fresh(){
  const p=player(spot(0,-3,4),-.54);
  return {version:1,time:0,shots:0,hits:0,kills:0,falls:0,p,wind:{x:0,z:0},progress:0,
    active:0,xp:0,points:0,items:[],gear:-1,team:heroes.map(()=>({hp:1,max:1,qi:100,training:0})),
    quest:newQuest(),visited:[0],found:[],heard:[],enemies:[],pressure:0,grace:1,cool:0,
    switchTime:0,aim:false,charge:0,ended:false,dialogue:null};
}
const inRange=(a,b,r)=>dist(a,b)<=r&&Math.abs(a.y-b.y)<3&&clear(a,b);
export class Journey {
  constructor({record,storage,emit=()=>{}}={}){
    const s=this.s=record??fresh();
    s.watch??=newWatch();
    this.storage=storage;this.emit=emit;const combat=s.fieldVersion===2?s.combat:null;
    // A wider grid has a different legacy origin. Keep world-metre positions,
    // loadouts, resources and quest records, rebuild old projectiles' owners.
    s.fieldVersion=2;
    for(const key of ['combat','rounds','zones','leap','lantern','gates','special','roll','dodge'])delete s[key];
    s.aim=false;s.charge=0;
    if(record&&!combat){
      // v1 marks positions and progress. Its pre-HPX projectiles have no shot ledger.
      for(const n of s.enemies)n.intent=null;
    }
    if(!record){
      bands.forEach((group,i)=>group.forEach(([x,z,k,l],j)=>this.spawn(i+'-'+j,spot(i,x,z),k,l)));
    }
    if(!s.trails){
      s.trails=freshTrails();
      settleWildlife(this);
    }
    this.refresh();
    this.fight=new FieldBattle(this,combat);
  }
  get paused(){return !!(this.s.dialogue||this.loss);}
  get count(){return heroes.length;}
  draft(){
    return {active:this.s.active,team:this.s.team.map(h=>({loadout:[...h.loadout],slot:h.slot,
      levelOverride:h.levelOverride||0,ranks:{...h.ranks}}))};
  }
  configure({active,team}){
    const s=this.s,f=this.fight;
    if(!Number.isInteger(active)||!s.team[active]?.hp)return '불가에서 먼저 회복하세요';
    if(active===1&&s.progress===4&&s.quest.flags[0])return '담허는 물길을 붙들고 있다';
    if(f.u.airborne||f.u.meleeAction||f.u.carriedBy||f.u.enthrall||f.u.meleeFollow)return '동작을 마친 뒤 설정할 수 있습니다';
    if(!Array.isArray(team)||team.length!==this.count)return '동행을 확인하세요';
    for(const [i,h] of team.entries()){
      if(!validKit(h,i))return '경지와 기예를 확인하세요';
    }
    this.cancel();
    for(const [i,h] of team.entries()){
      const hero=s.team[i];
      hero.loadout=[...h.loadout];hero.ranks={...h.ranks};hero.slot=h.slot;hero.levelOverride=h.levelOverride;
    }
    if(active!==s.active)this.swap(active,true);
    f.stats();f.mirror();f.angle();this.save();return '';
  }
  get threatened(){return this.near.some(e=>!e.dead&&(e.intent||dist(e,this.s.p)<10&&e.alarm>0));}
  spawn(id,pos,kind,rank,wave=false){this.s.enemies.push(enemy(id,pos,kind,rank,wave));}
  fx(kind,pos,value){this.emit({kind,pos:{...pos},value});}
  note(text){this.emit({kind:'note',text});}
  save(reset=false){
    if(this.loss||!this.storage)return;
    const s=this.s;
    try{
      const str=JSON.stringify({...s,combat:this.fight.b,aim:false,charge:0,grace:Math.max(1,s.grace)});
      const last=this.storage.getItem(SAVE);
      if(!reset&&parseRecord(last))this.storage.setItem(SAVE+':previous',last);
      this.storage.setItem(SAVE,str);
      if(reset)this.storage.removeItem(SAVE+':previous');
      this.saved=s.time;
    }catch{this.note('저장 공간을 확인해 주세요. 이번 기록을 쓰지 못했습니다.');}
  }
  refresh(){
    const s=this.s,p=s.p;
    // Keep distant targets in the simulator through release and all the way
    // to impact. Shots that turn, split or ricochet bring their own vicinity.
    const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw),shots=this.fight?.b.projectiles;
    this.near=s.enemies.filter(e=>{
      if(e.dead&&e.age>1||!s.progress&&!s.quest.flags[0]&&e.id.startsWith('0-'))return false;
      const x=e.x-p.x,z=e.z-p.z,d2=x*x+z*z;
      return d2<42**2||d2<135**2&&x*sin-z*cos>.90*Math.sqrt(d2)||
        !!shots?.some(t=>t.xyz&&(e.x-t.xyz.x)**2+(e.z-t.xyz.y)**2<28**2);
    });
    const byRange=(a,b)=>dist(p,a)-dist(p,b);
    const main=tasks(s).sort(byRange),extra=localTask(s).sort(byRange);
    const road=trailTasks(s),pin=road.find(q=>q.trail===s.trails.pin);
    this.targets=[...main,...extra,...road];
    this.goal=pin??main[0]??extra[0]??road[0];
    this.local=pin?main[0]:extra[0]??road[0];
    this.district=roadsides.find(t=>dist(t,p)<36);
    this.site=sites.reduce((a,b)=>dist(a,p)<dist(b,p)?a:b);
  }
  prompt(){
    const s=this.s,p=s.p;
    for(const t of this.targets)if(!['shot','escort','hunt'].includes(t.key)&&
       (t.key!=='thread'||s.quest.route>=30)&&inRange(p,t,3.25))return t;
    if(this.fight.e.gateCandidate())return {...p,key:'gate',label:'축지진목 건너기'};
    const i=this.site.id;
    if((s.progress||s.quest.started)&&inRange(p,fires[i],2.9))return {...fires[i],index:i,key:'camp',label:'불가에서 쉬기'};
    for(let n=0;n<finds.length;n++)if(!s.found.includes(n)&&inRange(p,finds[n],2.75))
      return {...finds[n],index:n,key:'find',label:'흔적 살피기'};
  }
  use(){
    if(this.paused||this.fight.followup())return;
    const t=this.prompt();
    if(t){
      this.cancel();
      if(t.trail!=null)work(this,t);
      else if(t.key==='gate')this.fight.command('gate');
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
      this.fight.stats();this.fight.mirror();
      this.fx('level',s.p);this.note('경지 '+level(s.xp)+'  ·  수련점 +'+up);
    }
  }
  train(i,id=this.s.team[i].loadout[this.s.team[i].slot]){
    const s=this.s,h=s.team[i];
    if(i<this.count&&!C.SKILLS[id]?.basic&&!C.SKILLS[id]?.ultimate&&h.ranks[id]<8&&s.points>0){
      s.points--;h.training++;h.ranks[id]++;this.fight.stats();
      this.fx('level',s.p);this.save();
    }
  }
  change(i,slot,id){
    const h=this.s.team[i];
    if(i>=this.count||slot<1||slot>3||h.loadout.includes(id)||!spells[i].some(v=>v.id===id))return;
    h.loadout[slot]=id;this.fight.stats();this.save();
  }
  equip(i){if(this.s.items.includes(i)){this.s.gear=i;this.fight.stats();this.save();}}
  discover(i){
    const s=this.s;s.found.push(i);this.gain(24);
    const n=[1,2,3,0,2,3,0,1,2,0][i];
    if(!s.items.includes(n)){s.items.push(n);if(s.gear<0){s.gear=n;this.fight.stats();}this.reward=relics[n][0];}
    else{s.points++;this.reward='수련점 +1';}
    this.fx('find',s.p);this.say('find',i);
  }
  cancel(){this.s.aim=false;this.s.charge=0;this.fight.presented=null;this.fight.chargeAt=undefined;}
  swap(i,force=false){
    const s=this.s;
    if(i<0||i>=this.count||!s.team[i].hp||!force&&(s.switchTime>0||s.active===i))return;
    if(s.progress===4&&s.quest.flags[0]&&i===1&&!force)return this.note('담허는 물길을 붙들고 있다');
    if(!this.fight.exchange(i,force))return;
    s.active=i;s.switchTime=.8;s.cool=0;this.cancel();this.fx('swap',s.p,i);
  }
  focus(now){if(!this.paused)this.fight.focus(now);}
  skill(i){if(!this.paused)this.fight.select(i);}
  release(){if(!this.paused)this.fight.release();}
  jump(){if(!this.paused)this.fight.command('jump');}
  cycle(){
    const s=this.s;
    for(let j=1;j<this.count;j++){
      const i=(s.active+j)%this.count;
      if(s.team[i].hp&&!(s.progress===4&&s.quest.flags[0]&&i===1))return this.swap(i);
    }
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
    this.fight.reset();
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
    if(i===0&&!s.items.includes(0)){s.items.push(0);if(s.gear<0){s.gear=0;this.fight.stats();}}
    this.reward=i===0?'쇠촉을 얻었다':'';
    this.say('finish',i);this.refresh();this.save();
  }
  heal(){this.fight.heal();}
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
  waypoint(i,practice=false){
    const {s}=this,t=roadsides[i];
    if(!t||!(s.trails.done.includes(i)||practice&&t.job==='range')||s.trails.delivery||this.threatened||s.progress===9&&s.quest.started)return;
    this.cancel();this.camp=null;s.p=player({x:t.x,y:t.y,z:t.z},Math.PI/2);
    s.grace=5;this.refresh();this.fight.reset(true);this.heal();this.save();
  }
  travel(i){
    const s=this.s;
    if(!s.visited.includes(i))return;
    this.cancel();this.camp=null;s.trails.delivery=null;
    s.p=player(spot(i,-3,5),.56);s.grace=4;
    this.refresh();this.fight.reset(true);this.save();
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
    const s=this.s,p=s.p,d=s.dialogue,people=bystanders(s).filter(u=>u.kind!==heroes[s.active].kind);
    const hero=heroes[s.active],others=this.count;
    const moving=p.speed>.15;
    const action=s.aim?'aim':s.cool>0?'shoot':!p.grounded?'jump':moving?'run':'idle';
    people.push({...p,id:'hero',skill:this.fight.skill.id,leap:!!this.fight.u.airborne,name:hero.name,kind:hero.kind,action,
      yaw:s.aim||s.cool>0?p.yaw:p.face,phase:s.aim?s.charge:clamp(1-s.cool/.34)});
    const gather=d||this.camp!=null||s.time>0&&dist(p,fires[this.site.id])<5;
    if(gather){
      for(let i=0;i<others;i++)if(i!==s.active&&s.team[i].hp&&!people.some(u=>u.kind===heroes[i].kind)){
        // Near a rock or a wall, free ground can be the very same point for
        // two travellers. Keep the opening between speakers clear.
        let place,score=-Infinity;
        for(let k=0;k<9;k++){
          // Keep the fire as the centre when the player walks. The northern
          // opening at the inn is the sight line to the keeper.
          const pos=d?polar(p,p.yaw+(i-1.5)*.95+k*1.75,2.3):
            polar(fires[this.site.id],[-1.48,-.99,1.01,1.82][i]+k*1.75,2.9);
          const next=spot(this.site.id,pos.x-this.site.x,pos.z-this.site.z);
          const base=d?p:fires[this.site.id];
          const space=people.reduce((r,u)=>!d&&u.id==='hero'?r:Math.min(r,dist(next,u)),1.1);
          const merit=space-Math.abs(next.y-base.y)*.22-(clear(base,next)?0:1);
          if(merit>score){place=next;score=merit;}
          if(score>.88)break;
        }
        if(!d&&(dist(place,p)<.77||s.aim&&Math.cos(bearing(p,place)-p.yaw)>.88))continue;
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
    return [...people,...this.near,...this.fight.summonsOnScreen()];
  }
  tick(input={}){
    if(this.paused)return;
    const s=this.s,p=s.p,dt=STEP;
    s.time+=dt;s.grace-=dt;s.pressure-=dt;s.cool-=dt;s.switchTime-=dt;
    this.refresh();
    this.fight.step(input);
    if(p.y<waterLevel-.85)return this.defeat('깊은 물에 휩쓸렸다');
    if(this.paused)return;
    tickTrails(this);
    this.refresh();
    const id=this.site.id;
    if(dist(this.site,p)<12&&!s.visited.includes(id)){
      s.visited.push(id);this.note(this.site.name);this.save();
    }
    if(!this.paused)advanceStory(this,dt);
    if(!this.paused&&p.grounded&&s.time-(this.saved||0)>12&&!this.threatened)this.save();
  }
}
