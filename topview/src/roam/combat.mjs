import {flightTerms} from '../inverse-ballistics.mjs';
import {adjust,openPair,volley,leapArc,fly} from './techniques.mjs';
import {light} from './watch.mjs';
import {species,heroes,sites,level,dist,polar,bearing,clamp} from './atlas.mjs';
import {walk,clear,shoot,advance,guide,STEP} from './contact.mjs';
import {waterLevel,height} from './land.mjs';
import {strike} from './events.mjs';

export function enemy(id,pos,kind,rank,wave){
  const type=species[kind],hp=Math.round(type.hp*(1+(rank-1)*.105));
  return {...pos,kind,rank,id,hp,max:hp,wave,home:pos,yaw:Math.sin(pos.z)*3,vy:0,grounded:true,
    wait:1,stun:0,hit:0,kx:0,kz:0,speed:0,h:type.h,r:.38+type.mass*.18,
    scale:type.h>=2.4?1.25:1,action:'idle',phase:0};
}
export function arrow(g){
  const s=g.s,h=s.team[s.active];
  const b=shoot(s.p,s.active,s.charge,s.special,s.wind,1+(level(s.xp)-1)*.07+h.training*.1+(s.gear===0?.15:0));
  return h.alternate&&s.special?adjust(b,s.p):b;
}
const hittable=g=>[...g.targets.filter(t=>t.key==='shot'),...g.near];
export function previews(g){
  const b=arrow(g);
  if(b.mastered&&b.hero===2)return [leapArc(b)];
  const targets=hittable(g);
  return volley(b).map(round=>guide(round,targets));
}
export function preview(g){return previews(g)[0];}
export function fire(g){
  const s=g.s,h=s.team[s.active];
  if(!s.aim)return;
  s.aim=false;
  if(h.alternate&&s.special&&[1,2].includes(s.active)&&!s.p.grounded){
    g.cancel();g.note('발을 디딘 뒤 쓸 수 있다');return;
  }
  if(s.special)h.qi-=35;
  const b=arrow(g),rounds=volley(b);
  if(b.mastered&&b.hero===2){s.leap=b;s.p.grounded=false;}
  else g.rounds.push(...rounds);
  s.p.face=s.p.yaw;g.fx('release',b,s.active);
  s.shots+=rounds.length;s.cool=.34;s.special=false;s.charge=0;
}
function hurt(g,e,amount,source,force){
  if(e.dead)return;
  const type=species[e.kind];
  const a=bearing(source,e),impulse=force/type.mass;
  e.hp-=Math.round(amount);e.hit=1;
  g.fx('hit',e,Math.round(amount));
  if(e.hp<=0){
    e.hp=0;e.dead=true;e.age=0;e.action='dead';e.intent=null;
    g.s.kills++;g.gain(7+e.rank*2);g.fx('depart',e);return;
  }
  if(impulse>5){e.stun=.52;e.intent=null;e.wait=1.2;}
  if(impulse>0){
    e.kx=Math.sin(a)*impulse;e.kz=-Math.cos(a)*impulse;
    if(impulse>9){e.vy=Math.min(6,impulse*.26);e.grounded=false;}
  }
  e.alarm=8;
}
function burst(g,b,{hit,water,outside}){
  if(outside)return;
  const s=g.s;
  g.fx(water?'splash':'burst',b,b.hero);
  if(b.gate)return openPair(g,b,{hit,water});
  let landed=false;
  for(const e of g.near){
    if(e.dead)continue;
    const d=Math.hypot(dist(b,e),b.y-e.y-e.h*.48);
    if(e!==hit&&(d>b.radius||!clear(b,e,.2,e.h*.5)))continue;
    const power=e===hit?1:1-.6*d/b.radius;
    hurt(g,e,b.damage*power,e===hit?{x:b.x-b.vx,z:b.z-b.vz}:b,b.push*power);
    landed=true;
  }
  if(b.hero===1&&b.special&&dist(s.p,b)<8){
    for(const h of s.team)if(h.hp>0)h.hp=Math.min(h.max,h.hp+24);
    g.fx('heal',s.p);
  }
  if(b.mastered&&b.hero===3){
    s.lantern={x:b.x,y:b.y,z:b.z,until:s.time+8};
  }
  if(b.special&&!b.mastered&&(b.hero===3||b.hero===0&&!water))g.zones.push({x:b.x,y:b.y,z:b.z,r:b.radius,life:4,tick:0,bind:b.hero===3});
  if(landed||hit?.key)s.hits++;
  if(landed&&s.gear===4){
    const h=s.team[b.hero];
    if(h.hp>0)h.hp=Math.min(h.max,h.hp+9);
  }
  if(hit?.watch!=null)light(g,hit);
  else if(hit?.key==='shot')strike(g,b,hit);
}
export function incoming(g,damage,source){
  const s=g.s,h=s.team[s.active];
  if(s.grace>0||g.paused)return;
  const amount=Math.max(1,Math.round(damage*(s.gear===1?.68:1)));
  h.hp=Math.max(0,h.hp-amount);s.grace=.75;g.fx('wound',s.p,amount);
  if(!h.hp){
    const n=s.team.findIndex((v,i)=>i<g.count&&v.hp>0);
    if(n<0)return g.defeat('일행이 쓰러졌다');
    const water=s.progress===4&&s.quest.flags[0];
    if(water){s.quest.flags[0]=false;g.refresh();}
    delete s.leap;
    g.swap(n,true);s.grace=2;
    g.note(water?'물길이 닫혔다 · 불가에서 일행을 회복하자':heroes[n].name+'의 손으로');
  }
}
export function leap(g){
  const s=g.s,b=s.leap,impact=fly(b);
  const {x,y,z,vy,grounded}=b;
  Object.assign(s.p,{x,y,z,vy,grounded,speed:0});
  if(grounded){
    delete s.leap;burst(g,b,{water:y<waterLevel});
  }
  return impact;
}
export function missiles(g){
  const targets=hittable(g);
  for(const b of [...g.rounds]){
    const contact=advance(b,targets);
    if(contact){g.rounds.splice(g.rounds.indexOf(b),1);burst(g,b,contact);}
    if(g.paused)break;
  }
  for(const z of g.zones){
    z.life-=STEP;z.tick-=STEP;
    if(z.tick>0)continue;
    z.tick=.65;
    for(const e of g.near){
      if(e.dead||dist(z,e)>z.r||!clear(z,e,.4))continue;
      if(z.bind)e.stun=.8;
      hurt(g,e,z.bind?10:14,z,0);
    }
  }
  g.zones=g.zones.filter(z=>z.life>0);
}

// A spirit's shot has a fixed landing point. It uses the same swept terrain
// contacts as a player round. Staggering the caster breaks the tether.
function castBolt(e,t){
  const {f,g}=flightTerms(Math.ceil(t.left/STEP)*STEP,.045);
  const y=e.y+e.h*.8;
  return {x:e.x,y,z:e.z,vx:(t.x-e.x)/f,vy:(t.y+.15-y+14*g)/f,vz:(t.z-e.z)/f,
    age:0,acc:{x:0,y:-14,z:0}};
}
function warn(e,p,type){
  const shot=type.reach>7,slam=e.kind==='warden'||e.kind==='stag_lord';
  const rush=e.kind==='boar'||e.kind==='hound';
  const duration=shot?1.32:slam?1.42:rush?1.1:1.02;
  const at=slam?e:p;
  return {x:at.x,y:at.y,z:at.z,left:duration,duration,r:slam?type.reach+.75:shot?2.15:1.85,
    mode:shot?'bolt':slam?'slam':rush?'rush':'claw'};
}
function attack(g,e,type){
  const t=e.intent,p=g.s.p;
  let blocked=false;
  if(t.mode==='bolt'&&t.left<=.6){
    t.bolt??=castBolt(e,t);
    blocked=!!advance(t.bolt,[]);
  }
  t.left-=STEP;e.phase=clamp(1-t.left/t.duration);e.action='aim';
  if(t.mode==='rush'&&t.left<.34&&dist(e,t)>.58){
    e.action='run';e.yaw=bearing(e,t);e.speed=Math.min(10,dist(e,t)/STEP);
  }
  if(t.left>0&&!blocked)return;
  const at=t.bolt||t,slam=t.mode==='slam';
  const heightOk=slam?p.grounded&&Math.abs(p.y-at.y)<1.4:Math.abs(p.y-at.y)<2;
  if(dist(p,at)<t.r&&heightOk&&clear(at,p,.3,1)&&
     (t.bolt||dist(e,at)<=type.reach+.5&&clear(e,p)))incoming(g,type.damage*(1+.09*(e.rank-1)),e);
  g.fx('claw',at,t.r);
  e.intent=null;e.wait=2.4+(Math.abs(e.home.x)%5)*.15;e.stroke=.55;
}

// Independent pursuit, tell and recovery clocks. As in realtime-exploration,
// a shared interval separates successive attacks. Warnings fix a point, never
// the victim: walking or dodging out of it before impact really works.
export function pursue(g,e){
  const s=g.s,p=s.p,dt=STEP,type=species[e.kind],d=dist(p,e);
  if(e.dead){e.age+=dt;e.phase=clamp(e.age/.9);return;}
  e.hit=Math.max(0,e.hit-dt*4);e.stun-=dt;e.alarm=(e.alarm||0)-dt;e.wait-=dt;e.speed=0;
  if(e.intent){
    attack(g,e,type);
  }else if(e.stroke>0){
    e.stroke-=dt;e.phase=clamp(1-e.stroke/.55);e.action='attack';
  }else if(e.stun>0){e.action='hurt';e.phase=1-clamp(e.stun/.8);}
  else{
    const protect=s.progress===9&&s.quest.started&&s.quest.route<30;
    const visible=d<15&&clear(e,p);
    if(visible||d<4)e.alarm=5;
    const stalking=e.alarm>0&&dist(e,e.home)<27&&d<24;
    const lure=s.lantern&&s.lantern.until>s.time&&dist(e,s.lantern)<12&&clear(e,s.lantern);
    const goal=lure?s.lantern:protect&&e.wave&&d>4?sites[8]:stalking?p:e.home;
    const range=dist(e,goal);
    e.action='idle';
    if(stalking||range>.75)e.yaw=bearing(e,goal);
    if(!lure&&visible&&d<type.reach&&e.wait<=0&&s.pressure<=0){
      e.intent=warn(e,p,type);
      s.pressure=.76;g.fx('warn',e);
    }else if(range>(goal===p?type.reach*.69:.65)){
      e.speed=type.speed*(goal===e.home?.65:1);e.action='run';
      const front=polar(e,e.yaw,1);
      if(height(front.x,front.z)<waterLevel-.6||e.stuck>0){
        e.yaw+=Math.sin(e.home.z)>0?1.2:-1.2;e.stuck-=dt;
      }
    }
  }
  const x=e.x,z=e.z;
  const impact=walk(e,(Math.sin(e.yaw)*e.speed+e.kx)*dt,(-Math.cos(e.yaw)*e.speed+e.kz)*dt,dt);
  e.kx*=.946;e.kz*=.946;
  if(e.speed>0&&Math.hypot(e.x-x,e.z-z)<.003)e.stuck=.6;
  if(e.y<waterLevel-.78||impact>0)hurt(g,e,e.y<waterLevel-.78?e.max:impact*15,e,0);
}
