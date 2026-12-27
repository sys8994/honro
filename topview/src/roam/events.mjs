import {sites,dist,offset,clamp,heroes,offroad} from './atlas.mjs';
import {freePoint,clear} from './contact.mjs';
import {height} from './land.mjs';

export const spot=(i,x=0,z=0)=>freePoint(offset(sites[i],x,z));
export const fires=sites.map((s,i)=>spot(i,-4,4));
export const finds=offroad.map(([x,z],i)=>spot(i,x,z));
export const refuges=['folk-grandmother','folk-father','folk-mother','folk-child','folk-daughter','folk-grandfather','folk-aunt','folk-hurt'];
const speakers=['주모','담허','휘겸','춘례','물길진','노위','막동','상여 곳집','소단','소단'];
const hosts=['jumo','damheo','hwigyeom','folk-grandmother','','nowi','folk-boy','','sodan',''];
const entry=[[-6,-1],[-8,2],[-4,1],[1,-6],[1,2],[7,1],[2,0],[5,-1],[0,-3],[0,-3]];
const starts=entry.map(([x,z],i)=>spot(Math.min(i,8),x,z));
const residentNames=['덕수','월이','칠복'];
const residentKinds=['folk-deoksu','folk-woli','folk-chilbok'];
const homes=[spot(6,-10,-5),spot(6,4,-10),spot(6,10,6)];
const circles=[spot(8,-10,-2),spot(8,10,-2)];
export const newQuest=()=>({started:false,flags:[],clock:0,route:0,ward:100,waves:0});
export function sceneId(i){return i===9?8:i;}
const main=(pos,label,key='start',extra={})=>({...pos,label,key,...extra});
const target=(pos,label,index,asset='binding_post',h=2.2)=>main(pos,label,'shot',{index,asset,h,r:.72});
const at=(x,z)=>({x,y:height(x,z),z});

export function escort(s,n=0){
  const q=s.quest;
  if(s.progress===3){
    const t=clamp((q.route-Math.floor(n/2)*2.8)/12);
    return at(125+(n%2?1:-1)*(1.2+Math.sin(t*3)),38+t*18);
  }
  const bridge=s.progress===5;
  const t=q.route/18;
  return bridge?at(56-18*t,-119+Math.sin(t*Math.PI)*2):at(-95+18*t,55+Math.sin(t*Math.PI)*2);
}
export function emptyBier(s){
  const a=s.quest.clock*.28;
  return {...at(-137+6*Math.sin(a),-52+3*Math.sin(2*a)),yaw:Math.atan2(Math.cos(a),Math.cos(2*a))};
}

export function tasks(s){
  const {quest:q,progress:i}=s,f=q.flags;
  if(i===10)return s.ended?[]:[main(spot(9),'동쪽 고개를 넘는다','ending')];
  if(!q.started)return [main(starts[i],speakers[i]+(!hosts[i]?' 살피기':' 곁으로'))];
  switch(i){
    case 0:
      if(!f[0])return [main(spot(0,3,-5),'산등에 불 밝히기','light',{asset:'pine_torch'})];
      if(!f[1])return [main(spot(0,8,-10),'나무꾼 살피기','wood')];
      return [target(spot(0,9,-17),'검붉은 매듭',2)];
    case 1:case 5:
      return [main(escort(s),i===1?'상여':'들것',f[0]?'escort':'lift',{asset:i===1?'funeral_bier':'field_stretcher'})];
    case 2:
      if(!f[0])return [target(spot(2,5,6),'물가의 장승',0,'jangseung_v1',2.7)];
      return [main(spot(2,-6,-5),'장부 펼치기','ledger',{asset:'offering_altar'})];
    case 3:
      if(!f[0])return [main(spot(3,-4,-8),'북문의 종 울리기','bell',{asset:'bell_rack'})];
      return [main(escort(s,Math.min(7,2*Math.max(0,Math.floor((q.route-12)/2.8)+1))),'피란길','escort')];
    case 4:
      if(!f[0])return [main(spot(4,0,0),'담허로 물길진 짚기','water')];
      return [target({x:138,y:Math.max(.15,height(138,-77)),z:-77},'폭포 뒤 주박목',1,'binding_wood',2.4)];
    case 6:return homes.map((p,k)=>main(p,residentNames[k]+'의 매듭 풀기','free',{index:k})).filter(t=>!f[t.index]);
    case 7:{
      const b=emptyBier(s);
      return [0,1].map(k=>{
        const d=k?1.42:-1.42;
        return target({x:b.x+Math.sin(b.yaw)*d,z:b.z+Math.cos(b.yaw)*d,y:b.y+.85},k?'뒤 매듭':'앞 매듭',k,null,1.36);
      }).filter(t=>!f[t.index]);
    }
    case 8:return circles.map((p,k)=>main(p,k?'동쪽 받이진':'서쪽 받이진','altar',{index:k,asset:'offering_altar'})).filter(t=>!f[t.index]);
    case 9:return [main(spot(8),q.route>=30?'소단으로 실 놓기':'신수의 진','thread')];
  }
  return [];
}
export function objective(s,t){
  const {quest:q,progress:i}=s,f=q.flags;
  if(!t)return '고개 너머의 새벽';
  if(i===10||!q.started)return t.label;
  if(t.key==='shot')return (i===4?'설오로 ':'')+t.label+' 쏘기'+(i===7?'  '+f.filter(Boolean).length+'/2':'');
  if(t.key==='lift')return t.label+' 곁에서 출발';
  if(t.key==='escort'){
    const risk=q.blocked?'가까운 적 밀어내기':i===3?'이웃의 피란길 지키기':t.label+' 곁 지키기';
    return risk+'  '+(i===3?refuges.filter((_,n)=>q.route>=12+Math.floor(n/2)*2.8).length+'/8':Math.floor(q.route)+'/18 m');
  }
  if(i===9&&q.route<30)return '진 안에서 혼 막기  '+Math.floor(q.route)+'/30초 · 결계 '+Math.ceil(q.ward);
  return t.label+([6,8].includes(i)?'  '+f.filter(Boolean).length+'/'+(i===6?3:2):'');
}
export function interact(g,t){
  const s=g.s,q=s.quest,f=q.flags,i=s.progress;
  if(!t)return;
  switch(t.key){
    case 'start':
      q.started=true;
      g.say('arrival',i);break;
    case 'ending':s.ended=true;g.say('ending',9);break;
    case 'light':f[0]=true;g.fx('torch',t);break;
    case 'wood':f[1]=true;g.fx('bell',t);g.say('wood',i);break;
    case 'lift':case 'bell':f[0]=true;g.fx('bell',t);break;
    case 'ledger':g.finish();break;
    case 'water':
      if(s.active!==1)return g.note('2  ·  담허의 지팡이가 필요하다');
      f[0]=true;g.swap(0,true);g.fx('water',t);break;
    case 'free':case 'altar':
      f[t.index]=true;g.fx('free',t);
      if(f.filter(Boolean).length===(i===6?3:2))g.finish();
      break;
    case 'thread':
      if(q.route<30)return;
      if(s.active!==3)return g.note('4  ·  소단이 쥐고 있는 실이다');
      g.finish();break;
    case 'camp':g.rest(t.index);break;
    case 'find':g.discover(t.index);break;
    default:return;
  }
  g.save();
}
export function strike(g,b,t){
  const {progress:i,quest:q}=g.s;
  if(i===4&&b.hero!==0)return g.note('물길 사이로 설오의 화살을 쏘자');
  q.flags[t.index]=true;g.fx('free',t);
  if(i===2)g.save();
  else if(i===7&&q.flags.filter(Boolean).length<2)g.save();
  else g.finish();
}
export function advanceStory(g,dt){
  const s=g.s,{progress:i,quest:q,p}=s;
  if(!q.started)return;
  q.clock+=dt;
  if([1,3,5].includes(i)&&q.flags[0]){
    const n=i===3?Math.min(6,2*Math.max(0,Math.floor((q.route-12)/2.8)+1)):0;
    const at=escort(s,n);
    q.blocked=g.near.some(e=>!e.dead&&dist(e,at)<3.5&&clear(e,at));
    if(!q.blocked&&dist(p,at)<(i===3?19:10))q.route+=dt;
    if(q.route>=(i===3?20.4:18))g.finish();
  }else if(i===9&&q.route<30){
    const centre=spot(8);
    if(dist(centre,p)<=12)q.route+=dt;
    if(q.waves<3&&q.route>=q.waves*10){
      const groups=[[[0,12,'ghost'],[6,11,'drowned']],[[-11,3,'shade'],[-10,-4,'ghost'],[-9,5,'hound']],[[12,-4,'warden'],[11,3,'ghost'],[10,6,'ghost']]];
      for(const [k,[x,z,kind]] of groups[q.waves].entries())g.spawn('wave'+q.waves+'-'+k,spot(8,x,z),kind,5,true);
      q.waves++;g.fx('bell',centre);
    }
    if(g.near.some(e=>e.wave&&!e.dead&&dist(e,centre)<3.5))q.ward-=dt*7;
    if(q.ward<=0)g.defeat('결계가 무너졌다');
    else if(q.route>=30){g.hush();g.save();}
  }
}

export function bystanders(s){
  const i=s.progress,q=s.quest,p=s.p,people=[];
  const add=(id,pos,kind,name,yaw,speed=0)=>{
    if(dist(pos,p)>36)return;
    people.push({...pos,id:'local'+id,kind,name,yaw:yaw??Math.atan2(p.x-pos.x,pos.z-p.z),speed,action:speed?'run':'idle'});
  };
  if(i<10&&hosts[i])add('host',starts[i],hosts[i],speakers[i]);
  if(i>0)add('inn',starts[0],'jumo','주모');
  if(i===0&&q.flags[0])add('wood',spot(0,8,-10),'woodcutter','나무꾼');
  if(i===1)add('child',spot(1,-7,4),'folk-daughter','연실');
  if(i===3)add('elder',spot(i,3,-6),'folk-grandfather','판돌');
  if(i===3||i===5)add('guard',spot(i,4,-3),'hwigyeom','휘겸');
  if(i===3&&q.flags[0])refuges.forEach((kind,n)=>{
    add('folk'+n,escort(s,n),kind,'이웃',Math.PI,!q.blocked&&q.route>Math.floor(n/2)*2.8&&q.route<12+Math.floor(n/2)*2.8?1.5:0);
  });
  if(i===4&&q.flags[0])add('water',spot(4),'damheo','담허',0);
  if(i>=6)homes.forEach((h,k)=>add('home'+k,i===6&&!q.flags[k]?h:spot(6,-3+k*2,4),residentKinds[k],residentNames[k]));
  return people;
}
