import {sites,dist,offset,clamp,heroes,offroad,bearing,polar} from './atlas.mjs';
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
  if(t.trail!=null)return t.label;
  if(t.watch!=null)return '길잡이 등 쏘기';
  if(i===10||!q.started)return t.label;
  if(i===4&&(!s.team[0].hp||!s.team[1].hp))return '불가에서 일행 회복하기';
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
      if(!s.team[0].hp||!s.team[1].hp)return g.note('불가에서 설오와 담허를 회복하자');
      if(s.active!==1)return g.note('Tab  ·  담허의 지팡이가 필요하다');
      f[0]=true;g.swap(0,true);g.fx('water',t);break;
    case 'free':case 'altar':
      f[t.index]=true;g.fx('free',t);
      if(f.filter(Boolean).length===(i===6?3:2))g.finish();
      break;
    case 'thread':
      if(q.route<30)return;
      if(s.active!==3)return g.note('Tab  ·  소단이 쥐고 있는 실이다');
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
  if(i===2||i===7&&q.flags.filter(Boolean).length<2){g.refresh();g.save();}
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
    if(g.near.some(e=>e.wave&&!e.dead&&dist(e,centre)<3.5))q.ward-=dt*5.25;
    if(q.ward<=0)g.defeat('결계가 무너졌다');
    else if(q.route>=30){
      g.hush();g.heal();g.refresh();g.fx('heal',centre);g.save();
    }
  }
}

export function bystanders(s){
  // The next task is already saved while the current witnesses finish speaking.
  const {p,quest:q,dialogue:d}=s,done=d?.part==='finish',i=done?d.i:s.progress;
  const people=[],talking=done||d?.part==='arrival'||d?.part==='wood'||d?.part==='homecoming';
  const nearby=(site)=>dist(p,sites[site])<52;
  const room=pos=>dist(p,pos)>.92&&people.every(u=>dist(pos,u)>.84);
  function gather(pos){
    if(room(pos)&&dist(pos,p)<4.5&&clear(pos,p))return pos;
    // The party gathers in front. Leave the other half of the circle to the
    // people just reached, even when the last shot came from across a river.
    for(const angle of [2.05,-2.05,2.58,-2.58,3.14,.02,.95,-.95]){
      const next=freePoint(polar(p,p.yaw+angle,2.05));
      if(room(next)&&Math.abs(next.y-p.y)<1.2&&clear(next,p))return next;
    }
    return pos;
  }
  function add(id,pos,kind,name,{toward=p,speed=0,yaw,state,near=false}={}){
    if(kind===heroes[s.active].kind)return;
    if(near&&talking)pos=gather(pos);
    if(dist(pos,p)>36)return;
    const scale=kind==='folk-boy'?.66:kind==='folk-child'?.68:1;
    const u={...pos,id:'local'+id,kind,name,scale,yaw:yaw??bearing(pos,toward),
      speed,state,action:speed?'run':'idle'};
    if(yaw==null)u.lookAt={x:toward.x,y:toward.y+1.47*(toward.scale??1),z:toward.z};
    people.push(u);return u;
  }
  const hauling=(i===1||i===5)&&!done&&q.started;
  if(i<10&&hosts[i]&&!(i===5&&hauling)){
    const pos=i===3&&q.flags[0]?spot(3,4,-7):starts[i];
    add('host',pos,i===3?'village_healer':hosts[i],speakers[i],{near:i!==0||d?.part==='arrival'});
  }
  if(i>0&&nearby(0)){
    add('inn',starts[0],'jumo','주모',{near:true});
    add('wood',spot(0,-7.5,1.5),'woodcutter','나무꾼',{toward:starts[0],near:true});
  }
  if(i===0&&(q.flags[0]||done))add('wood',spot(0,8,-10),'woodcutter','나무꾼',{near:done});
  if(i===1)add('child',spot(1,-7,4),'yeonsil','연실',{near:true,toward:done?p:sites[1]});
  if(i>2&&nearby(2)){
    const bank=spot(2,1,6),fare=spot(2,2,4.5);
    add('boat',bank,'yeonsil','연실',{toward:fare});
    add('fare',fare,'folk-aunt','길손',{toward:bank});
  }

  if(hauling&&nearby(i)){
    const b=escort(s),bier=i===1,dir=bier?1:-1,reach=bier?1.60:1.42;
    const step={yaw:dir*Math.PI/2,speed:q.flags[0]&&!q.blocked&&!d&&dist(p,b)<10?1:0,
      near:!q.flags[0],state:q.flags[0]?undefined:'halt'};
    const hand=end=>at(b.x+end*dir*reach,b.z);
    add('front',hand(1),bier?'folk-deoksu':'nowi',bier?'선소리꾼':'노위',step);
    add('rear',hand(-1),bier?'folk-chilbok':'folk-deoksu',bier?'상두꾼':'짐꾼',step);
  }

  if(i===3)add('elder',spot(3,3,-6),'folk-grandfather','판돌',{near:true});
  if(i===3||i===5)add('guard',spot(i,4,-3),'hwigyeom','휘겸',{near:true});
  if(i===3&&!done&&q.flags[0]&&nearby(3)){
    const moving=!q.blocked&&dist(p,tasks(s)[0])<19;
    refuges.forEach((kind,n)=>{
      const b=escort(s,n),pair=Math.floor(n/2),t=q.route-pair*2.8;
      // A queue before departure and space to sit once each pair is through.
      const z=b.z-pair*1.3*clamp(1-t/4)+(1.5-pair)*1.3*clamp((t-8)/4);
      const waiting=t<=0,arrived=t>=12;
      add('folk'+n,at(b.x,z),kind,'이웃',{yaw:Math.PI,speed:!moving||waiting||arrived?0:1.5,
        state:arrived?'safe':q.blocked?'halt':undefined});
    });
  }
  if((i>3||i===3&&done)&&nearby(3)){
    for(const [n,x,z] of [[2,-3,9],[3,-2,9],[7,-1,10]]){
      add('folk'+n,spot(3,x,z),refuges[n],'이웃',{state:'safe',toward:fires[3],near:true});
    }
  }
  if(i===4&&q.flags[0]&&!done)add('water',spot(4),'damheo','담허',{yaw:0});
  if(i>=6&&nearby(6)){
    if(i>6)add('boy',spot(6,.45,3),'folk-boy','막동',{toward:spot(6,-1,4)});
    const boy=i===6&&done&&people.find(u=>u.kind==='folk-boy');
    homes.forEach((h,k)=>{
      const bound=i===6&&!done&&!q.flags[k];
      const close=k===1&&boy&&d.line<5;
      let pos=i>6?spot(6,1+k*1.6,4.5):done?spot(6,-3+k*2,4):h;
      if(k===1&&boy){
        for(const turn of [1.57,-1.57,.78,-.78,2.34,-2.34]){
          const side=freePoint(polar(boy,bearing(boy,p)+turn,.86));
          if(room(side)&&dist(side,boy)<.93&&Math.abs(side.y-boy.y)<.11){pos=side;break;}
        }
      }
      const person=add('home'+k,pos,residentKinds[k],residentNames[k],
        {near:i===6&&done,toward:close?boy:p,state:close||bound&&!d?'halt':!bound&&!done?'safe':undefined});
      if(close&&person){
        person.listener=boy.id;boy.listener=person.id;
        boy.yaw=bearing(boy,person);
        boy.lookAt={x:person.x,y:person.y+.98,z:person.z};
      }
    });
  }
  if(i===9&&!done)add('host',starts[8],'sodan','소단',{near:true});
  return people;
}
