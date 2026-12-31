// 「되돌아오는 길」. 모든 컷은 하나의 시계(T, 영상의 초)를 함께 읽는다. 컷이 바뀌어도 사건은 이어진다.
import {V,THREE,lerp,clamp,smooth} from './stage.mjs';
import {plantTree} from './tree.mjs';
import {createStrands} from './threads.mjs';
import {createHost,marching,rnd,soulify} from './host.mjs';
import {createSmoke,createBoulders,createBell} from './fx.mjs';
import {perform,play,mix,hand,joint,bone} from './act.mjs';
import {POSES} from './poses.mjs';
import {TREE} from './land.mjs';
import {buildLantern} from './effects.mjs';
const {sin,cos,PI,abs,hypot,exp,max,min}=Math,P=POSES.sodan,A=POSES.seolo,D=POSES.damheo,W=POSES.hwigyeom;
const ss=(t,a,b)=>smooth(t,a,b),pulse=(t,a,b,c,d)=>ss(t,a,b)*(1-ss(t,c,d));

// ---- 사건의 시각 -----------------------------------------------------------
export const TOLLS=[27.6,41,49,54.5,59,64,69,74,84,89,93,111,188.6];
const SNAP=37.2,ROCK=77.2,CAST=90.4,PRESS=95.6,LOOSE=133.6,HIT=139.6,FIRE=141.2,OPEN=154.6,HOME=161;
const go=marching([[41,6,2.6],[44,12,3.5],[49,8,2.8],[54.5,6,2.6],[59,5,2.4],[64,5,2.4],[69,5,2.4],[74,5,2.4],[84,5,2.5],[89,5,2.4],[93,9,3.4],[111,.8,1.6]]);
const S0=[57,25.2],CH=[55.7,23.5],SE=[60.2,24.1],HW=[53.2,24.9],DH=[51.9,23.6];
const mood=k=>({face:{mood:k}});
let Z=0;const at=(x,y,h)=>V(x,Z+h,y);
const MIDX=y=>57.4+(y<94?0:(TREE[0]-57.4)*ss(y,94,240))+1.6*sin(y*.06)*ss(y,30,60);

export async function setup(s,map){if(map!=='act1-08')return;
  s.world.traverse(o=>{if(o.name==='REBIRTH 빈 상여')o.visible=false;});
  Z=s.floor(...S0);s.tree=await plantTree(s,{at:TREE});s.strands=createStrands(s.world,14000);const c=s.tree.tree.heart.clone();s.near=new THREE.PerspectiveCamera();s.near.position.copy(c).add(V(0,0,34));
  s.host=createHost(s);s.smoke=createSmoke(s.world);s.bell=createBell(s.world);s.lantern=buildLantern();s.world.add(s.lantern.root);
  s.rock=await createBoulders(s,{at:[41,33.5],fall:[.8,1],stones:[[3,2.5,0,0,1.6,1.2,.62],[5,2.2,.3,.3,3.0,2.8,.24],[1,1.7,.1,.5,4.2,3.4,.05]]});
  const wood=new THREE.MeshStandardMaterial({color:0x3a2a1c,roughness:1});wood.userData.rbDressed=true;
  s.road=[];for(let y=27;y<258;y+=y<94?6.5:14){const x=MIDX(y)+(rnd(y,3)-.5)*.5;s.road.push(V(x,s.host.height(x,y)+1.02,y));}
  const stakes=new THREE.InstancedMesh(new THREE.CylinderGeometry(.022,.034,1.5,7),wood,s.road.length);s.road.forEach((p,i)=>stakes.setMatrixAt(i,new THREE.Matrix4().compose(p.clone().add(V(0,-.60,0)),new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd(i,1)-.5)*.16,i,(rnd(i,2)-.5)*.16)),V(1,1,1))));stakes.castShadow=true;stakes.frustumCulled=false;s.world.add(stakes);s.stakes=stakes;
  // 막는 실: 왼손과 오른손에서 양쪽 바위로 뻗는 두 날개
  s.wing=[];for(const sd of [1,-1])for(let i=0;i<4600;i++){const b=(rnd(i,11)*52|0),r=clamp((b+.5*rnd(i,12)+.25)/52+(rnd(i,20)<.12?(rnd(i,21)-.5)*.2:0),0,1),x=57+sd*(27+9*rnd(b,13)+rnd(i,24)),y=27+7*rnd(b,14)+(rnd(i,22)-.5)*.8,z=s.host.height(x,y)-.3+r**1.55*12.5;
    s.wing.push({sd,i,b:V(x,z,y),tc:.12+.78*rnd(i,31),deep:rnd(i,33),seed:rnd(i,17),sag:.05+1.1*rnd(i,18)**4,w:.5+.9*rnd(i,19)**2,o:V((rnd(i,14)-.5)*.07,(rnd(i,15)-.5)*.09,(rnd(i,16)-.5)*.07),when:rnd(b,34)*.8+rnd(i,35)*.5,r,snap:rnd(b*3+(sd>0?1:0),36)});}
}
// ---- 하늘과 나무 -----------------------------------------------------------
function weather(s,T){
  s.film.minutes=T<28?1100:T<37?lerp(1100,1160,ss(T,28.5,35)):T<47?1160:T<142?lerp(1160,1220,ss(T,47.5,54)):T<178?lerp(1220,1280,ss(T,142,150)):lerp(1280,1225,ss(T,178,188));
  const lit=T<30?.42+.05*sin(T*1.7):T<36?.42*(1-ss(T,31.4,34.2))*(.55+.45*sin(T*23)*sin(T*7.1)):0,on=T>FIRE?ss(T,FIRE,FIRE+1):0,dim=T<36?ss(T,31.4,34.6):T<FIRE?1:1-ss(T,FIRE+.8,FIRE+4.5);
  s.tree.tree.update(s.time,s.closeTree?s.lens:s.near);s.tree.set(T>FIRE?1.35*ss(T,FIRE,FIRE+6.4)**1.3:1.4,T>FIRE?on*(.95-.5*ss(T,176,186)):lit,s.time,dim);
}
// ---- 군세 ------------------------------------------------------------------
const lightY=T=>lerp(262,22,clamp((T-145.6)/5.6,0,1));
const impacts=[];
function host(s,T,o={}){
  const c=s.crowd;c.begin(s.lens,s.canvas.height);
  if(T>40&&!o.none){const gone=T>HOME?(T-HOME):0,rock=T>ROCK&&T<ROCK+8;
    const hit=impacts.filter(h=>T>h[0]&&T<h[0]+2.4);
    s.host.show(T,{front:x=>100,march:t=>go.at(t)+(t>OPEN?1.1*ss(t,OPEN+.1,OPEN+.9):0),pace:t=>go.pace(t),lean:T>PRESS&&T<OPEN?.16:.05,far:1,
      each:(p,x,y,q,k)=>{
        if(abs(x-MIDX(y))>(y<70?48:75))return false;
        if(T>PRESS-3&&y<29.2+abs(x-57)*.05)y=29.2+abs(x-57)*.05+(29.2-y)*-.02+rnd(p.i,60)*.5;
        if(o.hole&&hypot(x-o.hole[0],y-o.hole[1])<o.hole[2])return false;
        if(o.face){q.turn=(p.habit-.5)*.1;}
        for(const h of hit){const d=hypot(x-h[1],y-h[2]),a=T-h[0];if(d<h[3]*1.5){const w=exp(-((d/h[3])**2))*exp(-a*1.5)*min(1,a*14);const g=1/max(.3,d);x+=(x-h[1])*g*w*2.6;y+=(y-h[2])*g*w*2.6;q.body*=1-w*.95;q.lean-=w*.3;}}
        if(rock)for(let j=0;j<3;j++){const b=s.rock.where(T-ROCK,j),r=s.rock.rows[j].r,d=hypot(x-b.x,y-b.z);if(d<r*1.5)q.body*=clamp(.25+(d/(r*1.5))**3,0,1);}
        const l=T>145?smooth(y-lightY(T),-3,10):0;
        if(l>0){q.warm=l*(.5+.35*rnd(p.i,61));q.glow=lerp(1,.9,l);
          // 빛이 지나가면 고개가 먼저, 몸이 나중에 돌아선다.
          const when=145.6+5.6*(262-y)/240+rnd(p.i,62)*1.2+(y<34?4.6:0),u=T-when,turn=(rnd(p.i,63)<.5?-1:1);
          q.turn=lerp(q.turn,turn*1.1*pulse(u,.1,.9,1.5,2.4),1);const yaw=p.yaw+turn*PI*ss(u,1.1,2.6);
          const w=max(0,min(T-HOME+4,u-2.6)),far=w*(1.0+.3*rnd(p.i,64));if(w>0){y+=far;x=lerp(x,MIDX(y)+(rnd(p.i,65)-.5)*7,ss(far,0,60)*.8);q.walk=far/1.3+p.phase;q.k=ss(w,0,.8);q.lean=.03;q.nod=-.08;}
          const end=hypot(x-TREE[0],y-TREE[1]);q.body*=ss(end,14,30);return {x,y,yaw};}
        return {x,y};
      }});}
  s.host.extra?.(T);c.end(s.time);
}
// ---- 실 --------------------------------------------------------------------
const arrowFrom=()=>at(59.35,24.35,2.0),arrowTo=s=>V(TREE[0]-.6,s.floor(...TREE)+15,TREE[1]-7.4),ARC=58;
function flight(s,u){const a=arrowFrom(),b=arrowTo(s),p=a.clone().lerp(b,u);p.y+=4*ARC*u*(1-u);return p;}
function threads(s,T,o={}){
  const w=s.strands;w.begin();
  // 길의 실
  const cut=T>SNAP?T-SNAP:-1,fall=cut<0?0:ss(cut,0,1.4),run=(T-SNAP);
  const taut=pulse(T,34.6,36.6,SNAP,SNAP+.1);
  if(T<100&&!o.noRoad)for(let i=1;i<s.road.length;i++){const a=s.road[i-1].clone(),b=s.road[i].clone();if(fall){a.y-=fall*(i%2?.2:.6);b.y-=fall*(i%2?.6:.2);}
    const gold=T<30?.38+.1*sin(T*2-i*.5):.38*(1-ss(T,30.5,33.5));w.put(a,b,{seed:i*.07,sag:(.22+.3*rnd(i,3))*(1-taut*.9)+fall*.25,width:i<14?3.2:7,shiver:taut*.02+(cut>=0?.12*exp(-cut*2.2):0),heat:2,power:gold,alpha:i===1&&cut>=0?0:1,loose:fall*.3});}
  if(o.lead){const [p,q,x]=o.lead;w.put(p,q,{seed:.3,width:3.2,...x});}
  // 두 날개
  if(T>CAST&&T<OPEN+4&&!o.noWing){
    const so=s.actors.entries.get('so'),h={};for(const k of ['l','r'])h[k]=so?hand(so,k):at(57,25.4,1.4);
    const push=ss(T,PRESS-.4,PRESS+1.6)*(1+.10*sin(T*1.9)+.55*pulse(T,111,111.7,112.6,114.5)),let_=T-OPEN,snapK=.30*ss(T,111.4,115.5)+.12*ss(T,118,127);
    for(const r of s.wing){const g=clamp((T-CAST-r.when)/1.05,0,1);if(g<=0)continue;const H=(r.sd>0?h.l:h.r).clone().add(r.o);
      const p=sin(PI*min(1,r.tc*1.02)),mid=H.clone().lerp(r.b,r.tc);mid.z-=push*p*(1.1+3.6*r.deep)*(1-r.r*.55);mid.y-=push*.15*p;mid.y=max(mid.y,s.host.height(mid.x,mid.z)+.05);
      const opt={seed:r.seed,sag:r.sag+(1-ss(g,.6,1))*.8,mid,tc:r.tc,width:r.w,shiver:push*.012+.02*pulse(T,111,111.3,112,115),to:g*g*(3-2*g),loose:(1-g)*1.2};
      if(g<1){opt.mid=null;opt.sag+=-1.8*(1-g)*r.seed;}
      if(r.snap<snapK){const born=111.4+4.1*(r.snap/.30),a=T-born;if(a>0){if(a>1.1)continue;opt.to=r.tc*(1-ss(a,0,.6));opt.loose=2.6*exp(-a);opt.alpha=1-ss(a,.5,1.1);opt.mid=null;w.put(H,r.b,opt);w.put(r.b,H,{...opt,to:(1-r.tc)*(1-ss(a,0,.8)),seed:opt.seed+.4});continue;}}
      if(let_>0){const a=max(0,let_-r.seed*.7);opt.sag=r.sag+a*a*5;opt.mid=null;opt.loose=min(1.6,a*1.6);opt.alpha=1-ss(a,.7,2.4);const drop=min(a*a*4.9,H.y-Z+0);H.y=max(H.y-drop,s.host.height(H.x,H.z)+.03);}
      w.put(H,r.b,opt);}
  }
  // 화살이 물고 간 실
  if(T>LOOSE&&!o.noArrow){const u=clamp((T-LOOSE)/(HIT-LOOSE),0,1),e=flight(s,u),a=arrowFrom();const drop=ss(T,HIT,HIT+5);const sag=T<HIT?-ARC*u*u:lerp(-ARC,6,drop);
    const heat=T<145.2?-1:clamp((T-145.2)/6,0,1)*1.05;w.put(a,e,{seed:.21,sag,width:7,shiver:T<HIT?.02:.10*exp(-(T-HIT)*.8),heat:0,power:0});
    if(T>145)w.put(e,a,{seed:.21,sag,width:9,heat:T>151.5?2:heat,power:1.3,alpha:1});
    if(T>150)rivers(s,T,w,e);}
  w.end(s.time,s.lens,s.canvas.height);
}
// 이어진 길은 하나가 아니다: 나무의 뿌리처럼 골짜기로 갈라져 모두의 손에 닿는다.
function rivers(s,T,w,e){const k=ss(T,150.5,160);for(let i=0;i<520;i++){const y=40+205*rnd(i,71)**.8,x=MIDX(y)+(rnd(i,72)-.5)*(y<90?50:105),b=V(x,s.host.height(x,y)+1.0,y),t=ss(T,150.5+rnd(i,73)*7,154+rnd(i,73)*7);if(t<=0)continue;const a=e.clone().add(V((rnd(i,74)-.5)*46,rnd(i,75)*44+4,(rnd(i,76)-.5)*20));w.put(a,b,{seed:rnd(i,77),sag:6+18*rnd(i,78),width:1.6,to:t,heat:2,power:.55*k*(1-.6*ss(T,176,186)),alpha:.9*(1-ss(T,180,187))});}}
// ---- 사람들 ----------------------------------------------------------------
const show=(s,id,kind)=>{const e=s.actor(id,kind);e.root.visible=true;return e;};
function sodan(s,T,pose,{x=S0[0],y=S0[1],yaw=0}={}){const e=show(s,'so','sodan');s.place(e,x,y,yaw);return perform(s,e,pose,T);}
function child(s,T,{x=CH[0],y=CH[1],yaw=.2,lift=.0,look,m='calm',lamp=1,hide=0,pose={}}={}){
  const e=show(s,'ch','npc_child');s.place(e,x,y,yaw);perform(s,e,{base:['Idle',T*.23],head:look,tilt:pose.tilt,bow:.05+hide*.22,hips:[0,-hide*.10,0],handR:[-.17,.74+.03*sin(T*1.3)+lift,.27],poleR:[-.6,-.8,-.2],shake:hide*.5,face:{mood:m,target:look?.isVector3?look:undefined},...pose},T);
  if(lamp>=0){const h=joint(e,'hand_r');h.y-=.02;s.lantern.root.visible=true;s.lantern.root.position.copy(h);const lean=pose.wind??0;s.lantern.root.rotation.set(.10*sin(T*1.9)+lean*.2,.4,.08*sin(T*1.5+1));s.lantern.root.scale.setScalar(.92);const f=(.92+.05*sin(T*11)+.05*sin(T*17.3))*lamp;s.lantern.light(f*.8);s.lamp.position.copy(h).add(V(0,-.32,0));s.lamp.intensity=f*7;s.lamp.distance=11;s.lamp.color.set(0xff9a45);}
  return e;}
function seolo(s,T,pose,{x=SE[0],y=SE[1],yaw=.05}={}){const e=show(s,'se','seolo');s.place(e,x,y,yaw);return perform(s,e,pose,T);}
function hwi(s,T,pose,{x=HW[0],y=HW[1],yaw=0}={}){const e=show(s,'hw','hwigyeom');s.place(e,x,y,yaw);return perform(s,e,pose,T);}
function dam(s,T,pose,{x=DH[0],y=DH[1],yaw=.1}={}){const e=show(s,'dh','damheo');s.place(e,x,y,yaw);return perform(s,e,pose,T);}
function mother(s,T,{x,y,yaw,warm=0,pose={base:['Idle',T*.2]},fade=1}){const e=show(s,'mo','npc_townswoman');s.place(e,x,y,yaw);perform(s,e,pose,T);soulify(e).set({time:s.time,warm,fade});return e;}
// 걷는 넋: 거리로 걸음을 센다
const stroll=(d,extra={})=>({base:['Walk',d/1.3],...extra});
// ---- 카메라 ----------------------------------------------------------------
function cam(s,T,keys,o={}){
  let i=0;while(i<keys.length-2&&T>keys[i+1][0])i++;const a=keys[i],b=keys[min(keys.length-1,i+1)],u=clamp((T-a[0])/max(1e-6,b[0]-a[0]),0,1),k=o.linear?u:u*u*(3-2*u);
  const e=a[1].clone().lerp(b[1],k),g=a[2].clone().lerp(b[2],k),h=(o.hand??.5)*.012*e.distanceTo(g)**.5,n=(q,r)=>sin(T*q+r)*.6+sin(T*q*2.3+r*2)*.4;
  g.add(V(n(1.1,1)*h,n(1.4,2)*h,n(.9,3)*h));if(o.shake)g.add(V(n(31,1),n(37,2),n(29,3)).multiplyScalar(o.shake*e.distanceTo(g)*.004));
  s.camera(e,g,{fov:lerp(a[3],b[3],k),focus:o.focus?.isVector3?e.distanceTo(o.focus):o.focus,aperture:o.aperture??0,roll:o.roll??0});if(o.track)s.track=new THREE.Vector4(o.track.x,o.track.y,o.track.z,o.trackR??1.6);
}
const key=(s,i,from,to,power,color=0xffc890,angle=.7)=>{const l=s.spots[i];l.position.copy(from);l.target.position.copy(to);l.intensity=power;l.color.set(color);l.angle=angle;};
// 골짜기 바닥의 안개와 종소리에 밀리는 숨
function mist(s,T,amount=1,{near=0,y0=70,y1=250}={}){const m=s.smoke;for(let i=0;i<150;i++){const y=lerp(y0,y1,rnd(i,81)),x=MIDX(y)+(rnd(i,82)-.5)*150,z=s.host.height(x,y)+1+3*rnd(i,83);m.put(x+sin(T*.06+i)*5,z,y+T%1e4*.25%6,9+10*rnd(i,84),T>148?[.12,.105,.09]:T<30?[.16,.13,.14]:[.055,.075,.11],.16*amount,{seed:rnd(i,85),spin:rnd(i,86)*6+T*.02});}}
function frame(s,T,o={}){s.rock.set(T-ROCK);s.stakes.visible=T<160;s.bell.root.visible=false;s.lantern.root.visible=false;s.smoke.begin();s.closeTree=o.closeTree;}
function finish(s,T,o={}){weather(s,T);host(s,T,o);threads(s,T,o);if(o.mist!==0&&T>38)mist(s,T,o.mist??1);
  if(T>ROCK&&T<ROCK+16)dust(s,T);s.smoke.end(s.time,s.lens);}
function dust(s,T){const t=T-ROCK;for(const [j,h] of s.rock.hits.entries()){const a=t-h[0];if(a<0||a>9)continue;const big=clamp(h[4]/9,.05,1);if(big<.12&&j%4)continue;const n=big>.3?7:1;for(let i=0;i<n;i++){const q=i*2.4+j,v=1-exp(-a*1.6);s.smoke.put(h[1]+cos(q)*v*4.2*big+a*.35,h[2]+.4+a*.42*big+v*1.4*big*rnd(j,i),h[3]+sin(q)*v*4.2*big,(.5+v*4.4)*(.35+big),[.13,.145,.165],.55*exp(-a*.36)*min(1,a*9)*(.35+big),{seed:rnd(j,i),spin:q+a*.12});}}}

const shot=(id,from,to,fn,o={})=>({crowd:true,cast:['sodan','seolo','damheo','hwigyeom','npc_child','npc_townswoman','npc_soldier'],map:'act1-08',length:to-from,clock:from,lead:o.lead??.4,at(s,t){const T=from+t;s.track=null;s.host.extra=null;frame(s,T,o);fn(s,T,T-from,(T-from)/(to-from));finish(s,T,typeof o.fin==='function'?o.fin(s,T):o);}});
const list=[],add=(id,from,to,fn,o)=>list.push([id,shot(id,from,to,fn,o)]);

// ==== 1 · 길을 놓는 저녁 =====================================================
const roadHand=(d)=>{const y=26.6+d;return y;};
add('s01',0,3.4,(s,T,t)=>{const p=at(57.4,26.6,1.02);s.bell.hang(p.clone().add(V(0,-.012,0)),.017,.16*sin(t*2.1)*exp(-t*.15),.10*sin(t*1.7+1));
  cam(s,T,[[0,p.clone().add(V(-.10,-.005,-.27)),p.clone().add(V(.035,-.022,0)),24],[3.4,p.clone().add(V(-.07,.0,-.25)),p.clone().add(V(.03,-.022,0)),24]],{hand:.2,focus:p,aperture:.006});
  key(s,0,p.clone().add(V(-.8,.6,-1.0)),p,.9,0xffc48a,.5);},{fin:()=>({lead:null})});
const wristM=(s,m)=>joint(m,'hand_r');
add('s02',3.4,7.8,(s,T,t)=>{const m=mother(s,T,{x:57.62,y:25.62,yaw:-1.9,warm:.35,pose:{base:['Idle',T*.2],handR:[-.12,1.02,.32],poleR:[-.5,-.9,0],fingersR:[.1,-.15,1],palmR:[0,-1,.1],face:{mood:'sad'}}});
  const w=wristM(s,m),c=t*2.4,so=sodan(s,T,{...P.tend,head:w,handL:w.clone().add(V(.055*cos(c)-.03,.035+.03*sin(c),-.05)),handR:w.clone().add(V(-.05-.03*cos(c),-.05+.02*sin(c+1),.05)),gripL:.55,gripR:.55,fingersL:undefined,fingersR:undefined},{x:57.0,y:25.35,yaw:1.15});
  for(let i=0;i<4;i++){const a=w.clone().add(V(.028,-.01+i*.007,.03)),b=w.clone().add(V(-.032,-.008+i*.007,-.03));s.loop??=[];s.loop[i]=[a,b];}
  cam(s,T,[[3.4,w.clone().add(V(-.34,.20,.62)),w.clone().add(V(.02,0,0)),30],[7.8,w.clone().add(V(-.28,.24,.56)),w.clone().add(V(0,.02,0)),30]],{hand:.3,focus:w,aperture:.006});key(s,0,w.clone().add(V(-1.2,1.0,1.2)),w,2.2,0xffc890,.6);
  s.lead_=[hand(so,'l'),s.road[0]];},{fin:(s)=>({lead:[s.lead_[0],s.lead_[1],{sag:.12,heat:2,power:.35}]})});
add('s03',7.8,13.0,(s,T,t)=>{
  const ch=child(s,T,{x:56.25,y:24.75,yaw:.75,m:t<2.4?'sad':'surprise',look:at(57.9,26.9,1.0+.25*ss(t,2.6,3.4)),pose:{wind:pulse(t,2.4,3.0,4.0,5)}});
  const m=mother(s,T,{x:57.95,y:25.85,yaw:-2.35,warm:.35,pose:{base:['Idle',T*.2],bow:.22*ss(t,.8,2.4),head:joint(ch,'head').add(V(0,.05,0)),handL:mix([.14,.95,.2],joint(ch,'head').add(V(.20,.02,.17)),ss(t,1.2,2.8)),fingersL:[-.2,-.1,1],face:{mood:'warm',target:joint(ch,'head')}}});
  sodan(s,T,{...P.tend,head:joint(m,'head'),gripL:.3,face:{mood:'warm',target:joint(m,'head')}},{x:56.95,y:24.7,yaw:.75});
  key(s,0,at(54.6,27.4,2.4),at(57,25.2,1.2),14,0xffc890,.7);
  cam(s,T,[[7.8,at(55.1,27.45,1.32),at(57.2,25.1,1.12),32],[13,at(55.35,27.2,1.30),at(57.25,25.15,1.14),32]],{hand:.5,focus:at(57.1,25.2,1.2),aperture:.0035});},{fin:()=>({lead:null})});
add('s04',13.0,20.4,(s,T,t)=>{const d=.4+t*1.05,y=26.2+d;
  mother(s,T,{x:MIDX(y)+.38,y,yaw:0,warm:.45,pose:stroll(d,{handR:V(MIDX(y)+.02,Z+0,y+.18).setY(s.host.height(MIDX(y),y)+1.02),fingersR:[0,-.2,1],head:t>2.2&&t<4.4?{yaw:-1.05*pulse(t,2.2,2.9,3.6,4.4)}:{pitch:0}})});
  child(s,T,{x:56.35,y:25.2,yaw:.1,look:at(57,40,1.5),m:'sad',lift:.10*ss(t,2,3)});sodan(s,T,{...P.tend,head:at(58,42,1)},{x:57.0,y:24.9,yaw:.06});
  seolo(s,T,{base:['Idle',T*.2],head:at(58,40,1),...mood('warm')},{x:59.0,y:24.4,yaw:-.12});dam(s,T,{base:['Idle',T*.18],head:at(58,40,1),...mood('calm')},{x:54.6,y:24.6});hwi(s,T,{base:['Idle',T*.21],head:at(58,40,1),...mood('calm')},{x:53.4,y:24.0});
  cam(s,T,[[13,at(56.4,20.6,1.7),at(57.5,30,1.3),36],[20.4,at(56.6,17.4,5.8),at(59.5,60,3.2),40]],{hand:.3});});
add('s05',20.4,24.0,(s,T,t)=>{const y=246+t*2.2,x=MIDX(y),z=s.host.height(x,y);const f=1-ss(t,1.7,2.9);mother(s,T,{x,y,yaw:0,warm:.5+.5*ss(t,.6,2),fade:f,pose:stroll(t*2.2,{handR:[-.3,1.05,.3],head:{pitch:-.3*ss(t,.4,1.4)}})});
  if(!f)s.actor('mo','npc_townswoman').root.visible=false;s.spark=[x,z+1.2+max(0,t-1.7)**1.8*7,y,t];
  cam(s,T,[[20.4,V(x+4.5,z+1.1,y-9.5),V(TREE[0]+1,z+13.5,TREE[1]),46],[24,V(x+3.9,z+1.7,y-8.0),V(TREE[0]+1,z+17,TREE[1]),46]],{hand:.3});},{closeTree:1});
add('s06',24.0,27.6,(s,T,t)=>{const l=at(59,60,7+.5*t);const ch=child(s,T,{x:56.3,y:25.35,yaw:.1,look:l,m:t<1.2?'surprise':'warm'});
  sodan(s,T,play([[0,{...P.tend,head:l}],[24.9,{...P.tend,head:joint(ch,'head').add(V(0,-.1,0)),handR:joint(ch,'head').add(V(.11,-.24,-.05)),fingersR:undefined,poleR:[-.5,-.8,-.3],face:{mood:'warm'}},1.2]],T),{x:57.0,y:25.1,yaw:.05});
  seolo(s,T,{base:['Idle',T*.2],head:t<1.6?l:at(56.6,25.2,1.1),...mood('warm')},{x:58.1,y:24.55,yaw:-.25});
  key(s,0,at(55.2,28.6,2.0),at(57,25,1.2),10,0xffbf85,.7);cam(s,T,[[24,at(56.75,28.7,1.34),at(57.05,25,1.24),27],[27.6,at(56.85,28.35,1.36),at(57.05,25,1.26),27]],{hand:.4,focus:at(57,25.1,1.4),aperture:.003});},{fin:()=>({lead:null})});
// ==== 2 · 종 =================================================================
add('s07',27.6,31.4,(s,T,t)=>{const p=at(57.4,26.6,1.02);s.bell.hang(p.clone().add(V(0,-.012,0)),.017,(t<1.7?.05*(1-ss(t,0,.5))*sin(t*4):.02*sin(t*61)*ss(t,1.7,2.4)),t<1.7?0:.03*sin(t*53)*ss(t,1.7,2.6));
  child(s,T,{x:56.2,y:25.0,yaw:.1,look:at(57,40,1.6),m:'surprise',lamp:.9});const e=sodan(s,T,play([[0,P.tend],[28.2,{...P.sense,head:at(58.5,60,3)},.5]],T),{x:57.0,y:25.1,yaw:.1});
  const f=joint(e,'head').add(V(0,.08,.08));key(s,0,at(55.2,28.6,2.0),at(57,25,1.2),lerp(9,3,ss(t,.2,2.4)),0xffbf85,.7);
  cam(s,T,[[27.6,at(57.62,27.6,1.13),at(57.18,25.2,1.24),25],[31.4,at(57.60,27.5,1.15),at(57.16,25.2,1.27),25]],{hand:.1,focus:lerp(1.02,s.lens.position.distanceTo(f),ss(t,.9,1.7)),aperture:.009});},{fin:()=>({lead:null})});
add('s08',31.4,35.2,(s,T,t)=>{cam(s,T,[[31.4,at(56.6,20.4,3.0),V(TREE[0]-3,Z+13,TREE[1]),22],[35.2,at(56.6,20.4,3.0),V(TREE[0]-3,Z+13,TREE[1]),20.5]],{hand:.2});
  sodan(s,T,{...P.sense,head:at(59,60,4)},{x:57.0,y:25.1});},{mist:0});
add('s09',35.2,39.2,(s,T,t)=>{const k=ss(T,35.4,SNAP);const pose=T<SNAP?mix({...P.sense,gripL:.95,gripR:.95,head:s.road[2]},{...P.yank,head:s.road[2]},k):mix({...P.yank,head:s.road[2]},{...P.gather,handL:[.16,.70,.30],handR:[-.05,.92,.34],head:s.road[1],face:{mood:'pain'}},ss(T,SNAP,SNAP+.5));
  const e=sodan(s,T,pose,{x:57.0,y:25.1+.35*k,yaw:.12});child(s,T,{x:55.5,y:24.1,yaw:.5,look:joint(e,'head'),m:'fear',hide:.6,lamp:.8});
  seolo(s,T,{base:T<SNAP?['Idle',T*.2]:['Start',clamp((T-SNAP)*1.2,0,.9)],head:s.road[2],...mood('alert')},{x:59.6-.8*ss(T,SNAP,39),y:24.2+.3*ss(T,SNAP,39),yaw:-.2-.6*ss(T,SNAP,39)});
  s.lead_=hand(e,'l');key(s,0,at(54.6,27.6,2.0),at(57,25,1),8,0x9fb8ff,.7);
  cam(s,T,[[35.2,at(59.9,28.5,1.15),at(57.4,25.9,1.02),34],[SNAP,at(59.8,28.2,1.1),at(57.35,25.8,1.0),31],[39.2,at(59.6,27.9,1.25),at(57.1,25.4,.95),31]],{hand:.7,shake:T>36&&T<SNAP+.6?2*k:0,focus:at(57.1,25.6,1.1),aperture:.0022});},
  {fin:(s,T)=>{const c=T-SNAP;return {lead:c<0?[s.lead_,s.road[1],{sag:.02,shiver:.012*ss(T,35.4,37),width:3.4}]:[s.lead_,s.lead_.clone().add(V(.10+.3*exp(-c*3),-.8,.55*exp(-c*2))),{sag:-.2*exp(-c*3),loose:2*exp(-c*1.5),shiver:.02*exp(-c)}]};}});
const kid=(T)=>({x:55.7,y:24.2,yaw:.25});
add('s10',39.2,44.6,(s,T,t)=>{const d=t*.72*go.pace(T)+0,walked=go.at(T)*.55,y=61-walked;const pace=go.pace(T);
  mother(s,T,{x:MIDX(y)+.2,y,yaw:PI,warm:.0,pose:mix({base:['Idle',T*.2],head:{pitch:.35,roll:.12},side:.05,face:{mood:'dead'}},stroll(walked,{head:{pitch:.35,roll:.12},side:.05,face:{mood:'dead'}}),pace)});
  child(s,T,{x:56.2,y:25.0,yaw:.1,look:at(57.5,50,-3),m:'fear',lamp:1});sodan(s,T,{...P.knee,hips:[0,-.36,0],head:at(57.4,50,-3),face:{mood:'fear'}},{x:57.2,y:25.1});
  cam(s,T,[[39.2,at(56.6,22.0,1.75),at(57.4,40,-1.6),27],[44.6,at(56.7,22.7,1.62),at(57.4,44,-3.2),22]],{hand:.4,focus:at(57.4,y,-6),aperture:.0012});},{fin:()=>({none:1,mist:2.2})});
add('s11',44.6,47.8,(s,T,t)=>{const step=ss(t,.7,1.7);const e=sodan(s,T,play([[0,{...P.knee,hips:[0,-.30,0],handL:[.2,.8,.2],handR:[-.1,.95,.2],head:at(57.4,50,-3),face:{mood:'fear'}}],[45.6,{...P.sense,hips:[0,-.06,0],handR:[-.62,1.0,.22],poleR:[-.4,-.9,-.2],fingersR:[-.75,.05,.6],palmR:[.2,-.1,-1],gripR:0,head:at(57.4,50,-1),face:{mood:'fear'}},.6]],T),{x:57.15,y:25.0});
  child(s,T,{x:56.2+.05*step,y:24.7+.55*step,yaw:.12,look:at(57.5,50,-1.5),m:t<1.5?'surprise':'sad',lift:.16*step,pose:{hips:[0,0,.05*step]}});
  key(s,0,at(58.6,29,1.9),at(56.8,25,1.2),9,0x9fb8ff,.7);
  cam(s,T,[[44.6,at(57.5,28.0,1.28),at(56.75,25,1.16),29],[47.8,at(57.45,27.7,1.30),at(56.75,25,1.18),29]],{hand:.5,focus:at(56.7,25.2,1.2),aperture:.003});});
// ---- 드러남
add('s12',47.8,57.2,(s,T,t)=>{const l=at(59,80,-8);
  sodan(s,T,{...P.sense,hips:[0,-.05,-.04],handL:[.24,.9,.12],handR:[-.45,1.0,.15],gripL:.4,gripR:.1,head:l,fingersR:undefined,fingersL:undefined},{x:57.1,y:25.0});child(s,T,{x:56.3,y:24.6,yaw:.1,look:l,m:'fear',hide:.5});
  seolo(s,T,{base:['Idle',T*.2],head:l,...mood('alert')},{x:59.0,y:24.7,yaw:-.05});hwi(s,T,{base:['Brace',.12],head:l,...mood('alert')},{x:54.7,y:24.9});dam(s,T,{base:['Idle',T*.17],head:l,...mood('alert')},{x:53.4,y:24.2});
  cam(s,T,[[47.8,at(57.0,21.2,1.5),at(57.6,40,.2),34],[51.0,at(57.0,20.4,2.6),at(58.5,60,-1.5),38],[57.2,at(56.8,17.2,9.4),at(60,100,-4),45]],{hand:.3});},{fin:(s,T)=>({mist:lerp(3.2,.5,ss(T,48.6,53.5))})});
add('s13',57.2,60.4,(s,T,t)=>{const y=100-go.at(T)+0,z=s.host.height(56,y-3);
  cam(s,T,[[57.2,V(53.6,z+.75,y-7.2),V(57,z+1.35,y+7),24],[60.4,V(53.7,z+.95,y-6.9),V(57,z+1.30,y+7),24]],{hand:.4,focus:7.6,aperture:.002});},{fin:()=>({mist:.5,face:1})});
// ==== 3 · 맞서다 =============================================================
add('s14',60.4,63.8,(s,T,t)=>{const l=at(58,70,-8);const c=child(s,T,{x:55.9-.35*ss(t,.3,1.3),y:24.3-.8*ss(t,.3,1.3),yaw:.3,look:l,m:'fear',hide:.8});
  sodan(s,T,{...P.sense,handR:joint(c,'head').add(V(.12,-.25,.05)),fingersR:undefined,head:t<1.4?joint(c,'head'):l,face:{mood:'worry'}},{x:56.7,y:24.6-.25*ss(t,.3,1.3),yaw:-.15});
  const h=t/3.4;hwi(s,T,{base:t<1.6?['Walk',t*.75]:['Draw',clamp((t-1.6)/1.2,0,.95)],head:l,...mood('resolve')},{x:54.9,y:24.4+min(t,1.6)*1.15});
  dam(s,T,{base:t<.8?['Idle',.2]:['PlantDraw',clamp((t-.8)/1.4,0,.95)],...mood('alert')},{x:53.2,y:25.0});
  const se=show(s,'se','seolo');s.place(se,58.9,25.3,-.05);const ax=at(57,60,3).sub(at(58.9,25.3,1.4)).normalize();s.bow(se,ax,clamp((t-.6)/1.9,0,1),null,{face:{mood:'focus'}});
  key(s,0,at(59.5,30,2.4),at(57,25,1.2),16,0xa8c0ff,.7);cam(s,T,[[60.4,at(58.2,30.2,1.0),at(56.7,25,1.12),40],[63.8,at(57.9,29.6,1.05),at(56.7,25,1.15),40]],{hand:.7});});
const volley=[[64.15,50,61],[64.9,61,60],[65.6,55,58],[66.3,66,61],[66.95,46,59]];for(const v of volley)impacts.push([v[0]+.62,v[1],v[2],3.4]);
add('s15',63.8,68.4,(s,T,t)=>{const x0=58.9,y0=25.3,se=show(s,'se','seolo');s.place(se,x0,y0,-.05);let n=volley.findIndex(v=>T<v[0]);if(n<0)n=volley.length;const prev=volley[n-1],next=volley[n],since=prev?T-prev[0]:9,tg=(next&&(since>.22||!prev)?next:prev??next),ax=V(tg[1],s.host.height(tg[1],tg[2])+9,tg[2]).sub(at(x0,y0,1.45)).normalize();
  if(prev&&since<.22)s.bow(se,ax,1,since,{face:{mood:'focus'}});else s.bow(se,ax,next?clamp(.45+.55*(since-.22)/.4,0,1):.3,next?null:since,{face:{mood:'focus'}});
  hwi(s,T,{base:['Brace',.2],head:at(56,60,-6),...mood('alert')},{x:54.6,y:26.6});
  s.shots=volley;cam(s,T,[[63.8,at(60.4,22.9,1.95),at(56,48,-1.2),36],[68.4,at(60.2,23.3,1.85),at(56,50,-3),33]],{hand:.7,shake:max(0,.5-since)*1.4});},{fin:()=>({mist:.4})});
add('s16',68.4,75.6,(s,T,t)=>{const X=53,Y=44.4,hit=71.3,pull=pulse(T,hit,hit+.75,hit+1.0,hit+1.5);
  const past=T>hit?ss(T,hit,hit+.3):0;const base=T<69.0?['Guard',.4]:T<70.6?['Slash',clamp((T-69.2)/1.2,0,.96)]:T<hit?['Guard',.2]:['Hurt',clamp((T-hit)*.35,0,.55)];
  const back=ss(T,72.9,74.0);const h=hwi(s,T,{base,bow:.32*past*(1-back*.5),hips:[0,-.22*past,-.05],head:T<hit?at(X,Y+6,-1):{pitch:.5*past},shake:past*(1-back*.6),face:{mood:T<69.9?'resolve':T<hit?'fear':'pain'}},{x:X,y:Y-back*1.6});
  const y0=Y+5.2-max(0,T-68.7)*2.0+(T>hit?0:0),g=show(s,'sl','npc_soldier');s.place(g,X+.02,y0,PI);perform(s,g,stroll((T-68)*2.0,{head:{pitch:.25,roll:.1},face:{mood:'dead'}}),T);soulify(g).set({time:s.time,fade:1-.5*pulse(T,69.6,69.75,69.9,70.3)});
  if(pull>.01){const d=show(s,'hs','hwigyeom');s.place(d,X,Y-pull*1.25,0);perform(s,d,{base,head:{pitch:-.5},bow:-.25,handL:[.35,1.35,.55],handR:[-.3,1.4,.55],face:{mood:'shout'}},T);soulify(d).set({time:s.time,warm:.85,fade:.8});}
  if(T>72.3){const x=X-.95,y=Y-2.6+.7*ss(T,72.3,72.8)-back*1.3;dam(s,T,{base:['Walk',T*.9],handR:joint(h,'spine_03').add(V(-.05,.10,-.12)),hips:[0,-.12,-.12*back],bow:.1,...mood('shout')},{x,y,yaw:.35});}
  key(s,0,at(X+4,Y+3,-3),V(X,s.floor(X,Y)+1,Y),20,0xa8c0ff,.7);const zz=s.floor(X,Y);
  cam(s,T,[[68.4,V(X-3.1,zz+1.35,Y-2.4),V(X+.4,zz+1.2,Y+1.4),38],[70.9,V(X-3.5,zz+1.25,Y-1.2),V(X+.1,zz+1.15,Y+.3),36],[72.2,V(X-3.7,zz+1.2,Y-.9),V(X,zz+1.05,Y-.5),34],[75.6,V(X-3.8,zz+1.3,Y-3.3),V(X,zz+1.1,Y-1.5),38]],{hand:.9,shake:pulse(T,hit,hit+.05,hit+.3,hit+.8)*2});},{fin:(s,T)=>({hole:[53,44.4+(T>72.6?-1.2:0),T>72.6?2.3:1.15],mist:.4})});
add('s17',75.6,79.4,(s,T,t)=>{const x0=59.2,y0=25.6,se=show(s,'se','seolo');s.place(se,x0,y0,-.9);const goal=at(41,33.5,3.0),ax=goal.clone().sub(at(x0,y0,1.45)).normalize(),L=76.9;if(T<L)s.bow(se,ax,clamp((T-75.2)/1.35,0,1),null,{face:{mood:'focus'}});else s.bow(se,ax,1,T-L,{face:{mood:'focus'}});
  cam(s,T,[[75.6,at(60.6,23.7,1.7),at(48,32,2.0),33],[76.9,at(60.5,23.8,1.7),at(47,32,2.2),31],[79.4,at(60.3,24.2,1.9),at(44,37,.4),35]],{hand:.7,shake:pulse(T,ROCK,ROCK+.1,ROCK+.8,79.4)*2.2});s.shots=[[L,41,33.5,3.0,.3]];});
add('s18',79.4,83.4,(s,T,t)=>{cam(s,T,[[79.4,at(60.5,30.5,1.6),at(47,44,-4),42],[83.4,at(60.2,29.8,2.4),at(48,45,-4.5),40]],{hand:.7,shake:2.4*(1-ss(t,0,2.6))});});
add('s19',83.4,87.6,(s,T,t)=>{const b=s.rock.where(9,1);const y=b.z-3.4,z=s.host.height(b.x,y);cam(s,T,[[83.4,V(b.x+1.6,z+1.5,y-3.6),V(b.x-.2,z+1.6,b.z),36],[87.6,V(b.x+1.5,z+1.4,y-4.0),V(b.x-.2,z+1.4,b.z),34]],{hand:.5});
  s.host.extra=T=>{for(let i=0;i<9;i++){const u=T-84.3-rnd(i,91)*1.2,x=b.x+(i-4)*.55+rnd(i,92)*.3,d=max(0,u)*1.5,yy=b.z+1.2-d;s.crowd.put([3,7,0,6,9,1,4,2,14][i],x,s.host.height(x,yy)-.02,yy,PI,{walk:d/1.3+rnd(i,93),stand:.2,k:d>0?1:0,nod:.15,tilt:(rnd(i,94)-.5)*.3,size:1,shade:rnd(i,95),body:1});}};},{fin:(s)=>{const b=s.rock.where(9,1);return {hole:[b.x,b.z,3.2],mist:1};}});
// ==== 4 · 실의 벽 ============================================================
add('s20',87.6,91.0,(s,T,t)=>{const l=at(57,34,-1);const e=sodan(s,T,play([[0,{...P.sense,handL:[.10,1.02,.28],handR:[-.06,1.08,.26],gripL:.6,gripR:.6,fingersL:undefined,fingersR:undefined,head:[0,0,0]&&{pitch:.42},face:{mood:'sad'}}],[88.7,{...P.sense,handL:[.10,1.02,.28],handR:[-.06,1.08,.26],gripL:.9,gripR:.9,fingersL:undefined,fingersR:undefined,head:l,face:{mood:'resolve'}},.5],[89.6,P.gather,.55]],T),{x:57,y:25.2});
  child(s,T,{x:55.9,y:23.3,yaw:.45,look:joint(e,'head'),m:'fear',hide:.8});s.lead_=hand(e,'l');key(s,0,at(59,29,2.2),at(57,25,1.2),9,0xa8c0ff,.7);
  cam(s,T,[[87.6,at(57.9,27.5,1.35),at(56.9,25.1,1.28),30],[89.5,at(57.9,27.3,1.3),at(56.9,25.1,1.26),29],[91,at(58.2,27.8,.75),at(56.9,25.3,.7),36]],{hand:.5,focus:at(57,25.2,1.3),aperture:.0025});},{fin:s=>({lead:[s.lead_,s.lead_.clone().add(V(.06,-.75,.05)),{sag:0,loose:.4}]})});
const castPose=T=>play([[0,P.gather],[CAST+.1,P.cast,.55]],T);
add('s21',91.0,93.4,(s,T,t)=>{sodan(s,T,castPose(T-0),{});cam(s,T,[[91,at(57.3,28.9,.9),at(57,25,1.35),44],[93.4,at(57.2,30.6,1.1),at(57,25,1.6),48]],{hand:.6,shake:1.2});key(s,0,at(59,29.5,2.2),at(57,25,1.2),12,0xa8c0ff,.7);child(s,T,{x:56.3,y:22.9,yaw:.2,look:at(57,25,1.5),m:'fear',hide:1});},{fin:()=>({mist:.5,hole:[57,29,6]})});
add('s22',93.4,97.0,(s,T,t)=>{sodan(s,T,mix(castPose(T),{...P.hold,handL:[.52,1.28,.30],handR:[-.52,1.30,.28],fingersL:[.6,.2,.7],fingersR:[-.6,.2,.7],gripL:.9,gripR:.9},ss(T,PRESS-.3,PRESS+.6)),{y:25.2-.35*ss(T,PRESS,97)});child(s,T,{x:56.6,y:22.6,yaw:.1,look:at(57,25,1.5),m:'fear',hide:1});
  cam(s,T,[[93.4,at(57.3,18.6,3.0),at(57.6,40,1.5),52],[97,at(57.3,18.2,3.4),at(57.6,40,1.2),52]],{hand:.5,shake:2.2*pulse(T,PRESS,PRESS+.1,PRESS+.4,PRESS+1.3)});});
const wall=(T,dy=0)=>({...P.hold,hips:[0,-.24-.04*sin(T*2.3),-.22],handL:[.50,1.26,.34],handR:[-.50,1.28,.32],fingersL:[.7,.15,.6],fingersR:[-.7,.15,.6],poleL:[.3,-1,-.3],poleR:[-.3,-1,-.3],shake:.9,head:at(57,31,1.2)});
const drag=T=>25.0-.55*ss(T,PRESS,99)-.35*ss(T,99,104)-.45*ss(T,111,113);
add('s23',97.0,101.0,(s,T,t)=>{const e=sodan(s,T,wall(T),{y:drag(T)});key(s,0,at(59.4,28.5,2.0),at(57,24.6,1.2),9,0xa8c0ff,.7);
  cam(s,T,[[97,at(58.0,27.0,1.35),at(56.95,24.4,1.42),30],[101,at(57.85,26.6,1.32),at(56.95,24.1,1.38),29]],{hand:.8,shake:.7,focus:joint(e,'head'),aperture:.002});},{fin:()=>({mist:.4,hole:[57.6,27,2.4]})});
add('s24',101.0,105.4,(s,T,t)=>{sodan(s,T,wall(T),{y:drag(T)});child(s,T,{x:56.6,y:22.3,yaw:.1,look:at(57,25,1.5),m:'fear',hide:1});
  cam(s,T,[[101,at(60,7,13.5),at(58,60,-2),46],[105.4,at(59,6,15.5),at(58,66,-2),46]],{hand:.2});});
const crew=(s,T,k=1)=>{const so=s.actors.entries.get('so'),hl=hand(so,'l'),hr=hand(so,'r'),lean=.12*sin(T*2.1+1);
  const g=(p,far,u)=>p.clone().lerp(far,u);const Lf=at(87,30.5,4),Rf=at(27,30.5,4);
  const y=drag(T);if(k>0){seolo(s,T,mix({base:['Run',T*1.6],...mood('shout')},{...A.haul,handL:g(hl,Lf,.045),handR:g(hl,Lf,.018),fingersL:[.7,.1,.6],fingersR:[.7,.1,.6],head:at(66,31,1),hips:[0,-.26+.03*lean,-.24]},k),{x:58.75,y:y+.15,yaw:.35});
    hwi(s,T,mix({base:['Run',T*1.6],...mood('shout')},{...A.haul,base:['Brace',.3],handL:g(hr,Rf,.018),handR:g(hr,Rf,.045),fingersL:[-.7,.1,.6],fingersR:[-.7,.1,.6],head:at(48,31,1),face:{mood:'strain'}},k),{x:55.25,y:y+.1,yaw:-.35});}
  dam(s,T,k>0?{...D.lean,head:at(50,34,0)}:{base:['Run',T*1.6]},{x:53.6,y:y-.3,yaw:-.1});};
add('s25',105.4,111.0,(s,T,t)=>{const e=sodan(s,T,wall(T),{y:drag(T)});crew(s,T,ss(t,.5,1.2));const r=1-ss(t,0,.7);if(r>0){s.place(s.actor('se','seolo'),58.75+r*1.6,drag(T)+.15-r*1.4,-.6);}
  key(s,0,at(59.4,29.0,2.2),at(57,24.6,1.2),16,0xa8c0ff,.8);cam(s,T,[[105.4,at(57.4,28.9,1.15),at(57,24.2,1.25),44],[111,at(57.2,28.2,1.2),at(57,24.2,1.25),42]],{hand:.8,shake:.6});},{fin:()=>({mist:.3,hole:[57.3,28.4,2.8]})});
add('s26',111.0,115.4,(s,T,t)=>{const e=sodan(s,T,mix(wall(T),{...wall(T),hips:[0,-.42,-.02],bow:.42,heelR:.10,footR:[-.16,-.42,-.2],face:{mood:'pain'}},ss(t,.3,1.4)),{y:drag(T)});crew(s,T,1);child(s,T,{x:56.7,y:22.0,yaw:.1,look:at(57,25,1.5),m:'fear',hide:1});
  cam(s,T,[[111,at(53.2,21.2,1.9),at(58.5,28.2,1.1),42],[115.4,at(53.6,21.0,1.7),at(58.2,27.6,1.0),42]],{hand:.9,shake:2.4*pulse(t,0,.1,.8,3)});key(s,0,at(52,20,3),at(57,25,1.2),8,0x8fa8e8,.7);});
// ---- 알아봄
const press=(s,T,o={})=>mother(s,T,{x:57.10,y:drag(T)+1.62,yaw:PI-.04,warm:0,pose:{base:['Idle',T*.2],bow:.12,hips:[0,0,.06],head:o.head??{pitch:.28,roll:.12},handR:o.handR??[-.24,1.08+.05*sin(T*1.1),.42+.05*sin(T*.9)],handL:o.handL??[.28,1.12+.05*sin(T*1.3+2),.40],fingersR:[.1,-.05,1],fingersL:[-.1,-.05,1],palmR:[0,-1,.2],palmL:[0,-1,.2],gripR:.25+.25*sin(T*1.7),gripL:.25+.25*sin(T*1.5+2),face:{mood:o.m??'dead',target:o.target}}});
add('s27',115.4,119.0,(s,T,t)=>{const e=sodan(s,T,{...wall(T),hips:[0,-.40,-.02],bow:.34,footR:[-.16,-.42,-.2],heelR:.1,head:at(57.1,26,1.3),face:{mood:t<1.6?'pain':'surprise'}},{y:drag(T)});crew(s,T,1);const m=press(s,T);
  const f=joint(m,'head');key(s,0,f.clone().add(V(-1.4,.7,-1.8)),f,4.5,0xa8c0ff,.6);cam(s,T,[[115.4,joint(e,'head').add(V(-.36,.18,-.38)),f.clone().add(V(0,-.1,0)),30],[119,joint(e,'head').add(V(-.34,.16,-.30)),f.clone().add(V(0,-.12,0)),29]],{hand:.6,focus:f,aperture:.004});},{fin:()=>({mist:.3,hole:[57.1,26.1,1.0]})});
add('s28',119.0,122.4,(s,T,t)=>{const y=drag(T);sodan(s,T,{...wall(T),hips:[0,-.40,-.02],bow:.34},{y});const k=ss(t,.3,1.9),q=V(56.88,Z+1.10,y+.95),m=press(s,T,{handR:V(56.86,Z+1.02,y+1.2).lerp(q,k)});const h=hand(m,'r');s.touch=[h,k];
  cam(s,T,[[119,h.clone().add(V(-.62,.16,-.30)),h.clone().add(V(.05,0,0)),30],[122.4,h.clone().add(V(-.52,.14,-.28)),h.clone().add(V(.03,0,0)),28]],{hand:.3,focus:h,aperture:.007});key(s,0,h.clone().add(V(-1,.9,-1)),h,2.4,0xb8ccff,.6);},{fin:(s,T)=>({mist:.2,hole:[57.1,26.1,1.0],lead:[s.touch[0].clone().add(V(-.7,.10,-.25)),s.touch[0].clone().add(V(.65,.02,.12)),{sag:.02,mid:s.touch[0].clone().add(V(0,-.012,.03)),tc:.5,width:2.2,shiver:.002}]})});
add('s29',122.4,125.2,(s,T,t)=>{const l=T<123.9?at(57.1,26,1.3):at(60,80,7);const e=sodan(s,T,{...wall(T),hips:[0,-.34,-.04],bow:.2,shake:.5,head:l,face:{mood:T<123.9?'sad':'resolve',target:l}},{y:drag(T)});crew(s,T,1);const f=joint(e,'head').add(V(0,.07,0));key(s,0,f.clone().add(V(1.6,.6,2.2)),f,5,0xa8c0ff,.6);
  cam(s,T,[[122.4,f.clone().add(V(.38,.03,1.55)),f.clone().add(V(0,-.05,0)),25],[125.2,f.clone().add(V(.34,.04,1.30)),f.clone().add(V(0,-.05,0)),25]],{hand:.5,focus:f,aperture:.004});},{fin:()=>({mist:.2,hole:[57.4,26.6,2.0]})});
add('s30',125.2,129.0,(s,T,t)=>{ // 화살에 실을 건넨다
  const y=drag(T),e=sodan(s,T,{...wall(T),twist:.35,hips:[.03,-.30,-.06],bow:.14,shake:.5,handL:mix(at(57.55,y+.36,1.24),at(58.0,y+.22,1.26),ss(t,.4,1.3)),head:at(58.6,y+.2,1.35),face:{mood:'resolve'}},{y});crew(s,T,1);
  const near=ss(t,.5,1.4);const se=seolo(s,T,{base:['Idle',T*.2],hips:[0,-.10,0],bow:.12,head:t<2.2?joint(e,'head').add(V(0,.06,0)):at(60,80,7),handL:at(58.42,y+.42,1.18),handR:at(58.10,y+.30,1.24),gripL:.7,gripR:.7,face:{mood:t<2.2?'listen':'resolve'}},{x:58.55,y:y+.02,yaw:-.45});
  const hR=hand(se,'r');s.effects.shaft(hR.clone().add(V(.18,-.01,.10)),V(1,.05,.55).normalize(),1);s.lead_=[hand(e,'l'),hR.clone().add(V(.02,0,.01))];
  key(s,0,at(59.4,28.2,2),at(58,24,1.2),8,0xa8c0ff,.7);cam(s,T,[[125.2,at(58.0,y+2.5,1.42),at(58.0,y+.1,1.28),32],[129,at(58.1,y+2.1,1.42),at(58.05,y+.1,1.30),32]],{hand:.5,focus:at(58,y+.2,1.3),aperture:.0025});},{fin:s=>({mist:.2,hole:[57.6,26,2.4],lead:[s.lead_[0],s.lead_[1],{sag:.08,width:2.4}]})});
// ==== 5 · 한 발 ==============================================================
const aimAx=s=>{const a=arrowFrom(),b=flight(s,.02);return b.sub(a).normalize();};
const crewB=(s,T)=>{crew(s,T,1);const y=drag(T);};
const shooter=(s,T)=>{const se=show(s,'se','seolo');s.place(se,59.3,24.25,.03,{z:Z+.05});if(T<LOOSE)s.bow(se,aimAx(s),clamp((T-129.0)/2.2,0,1),null,{face:{mood:'focus'}});else s.bow(se,aimAx(s),1,T-LOOSE,{face:{mood:'focus'}});return se;};
const nock=se=>joint(se,'hand_r');
add('s31',129.0,131.6,(s,T,t)=>{const e=sodan(s,T,{...wall(T),head:at(59.4,24.6,1.4)},{y:drag(T)});crew(s,T,1);const se=shooter(s,T);s.lead_=[hand(e,'l'),nock(se)];
  cam(s,T,[[129,at(60.9,21.9,1.05),at(58.6,30,3.2),40],[131.6,at(60.7,21.7,1.0),at(58.9,30,3.6),38]],{hand:.5});},{fin:s=>({mist:.4,lead:[s.lead_[0],s.lead_[1],{sag:.25,width:2.4}]})});
add('s32',131.6,134.0,(s,T,t)=>{sodan(s,T,wall(T),{y:drag(T)});const se=shooter(s,T),f=joint(se,'head').add(V(0,.08,0));s.lead_=nock(se);key(s,0,f.clone().add(V(-1.4,.8,2)),f,4,0xb8ccff,.6);
  cam(s,T,[[131.6,f.clone().add(V(-.52,.0,.98)),f.clone().add(V(.03,-.02,.1)),27],[134,f.clone().add(V(-.46,.0,.84)),f.clone().add(V(.03,-.02,.1)),25]],{hand:.15,focus:f.clone().add(V(-.05,0,.08)),aperture:.004});},{fin:(s,T)=>({mist:.2,hole:[58.8,26,1.6],lead:T<LOOSE?[at(57.6,24.4,1.2),s.lead_,{sag:.2,width:2.4}]:null})});
add('s33',134.0,138.8,(s,T,t)=>{const u=clamp((T-LOOSE)/(HIT-LOOSE),0,1),p=flight(s,u),q=flight(s,min(1,u+.004)),d=q.clone().sub(p).normalize();s.effects.shaft(p,d,2.6,T*9);
  const back=p.clone().addScaledVector(d,lerp(-3.2,-5.0,ss(t,0,4.8))).add(V(1.1-.5*sin(t*.5),.8+.4*sin(t*.7),0));cam(s,T,[[134,back,p.clone().addScaledVector(d,12).add(V(0,-1.6-5*ss(t,.8,3.2),0)),52]],{hand:.4,track:p,trackR:1.4});},{fin:()=>({mist:.8,noWing:0})});
add('s34',138.8,141.8,(s,T,t)=>{const e=arrowTo(s),u=clamp((T-LOOSE)/(HIT-LOOSE),0,1),p=T<HIT?flight(s,u):e,d=e.clone().sub(flight(s,.985)).normalize();s.effects.shaft(p,d,3.4,0);
  cam(s,T,[[138.8,e.clone().add(V(-6.2,2.4,-7.4)),e.clone().add(V(0,.2,0)),30],[141.8,e.clone().add(V(-5.4,1.9,-6.4)),e.clone(),28]],{hand:.2,shake:pulse(T,HIT,HIT+.03,HIT+.1,HIT+.5)*1.5});},{closeTree:1,fin:()=>({mist:0})});
add('s35',141.8,146.2,(s,T,t)=>{const z=s.floor(...TREE);cam(s,T,[[141.8,V(TREE[0]-13,z+3.5,TREE[1]-46),V(TREE[0],z+22,TREE[1]),52],[146.2,V(TREE[0]-10,z+3.0,TREE[1]-54),V(TREE[0],z+32,TREE[1]),56]],{hand:.3});},{closeTree:0,fin:()=>({mist:.4})});
add('s36',146.2,150.6,(s,T,t)=>{const y=lightY(T);const c=lerp(150,60,ss(t,0,4.4));cam(s,T,[[146.2,V(70,14,120),V(62,-4,190),44],[150.6,V(66,20,78),V(60,0,150),44]],{hand:.3});},{fin:()=>({mist:.6})});
// ==== 6 · 놓는다 =============================================================
const openPose=T=>play([[0,wall(T)],[OPEN-1.6,{...wall(T),hips:[0,-.18,-.10],bow:.06,shake:.35,face:{mood:'sad'}},1.2],[OPEN-.15,P.let,.9]],T);
add('s37',150.6,155.6,(s,T,t)=>{const y=drag(T),e=sodan(s,T,{...openPose(T),head:at(57.1,26,1.4)},{y});crew(s,T,1-0);const m=press(s,T,{m:t<2?'dead':'sad',head:t<1.6?{pitch:.28,roll:.12}:joint(e,'head').add(V(0,.05,0))});const f=joint(e,'head').add(V(0,.03,0));
  key(s,0,f.clone().add(V(1.6,.8,2.4)),f,6*(1+ss(t,.2,1.2)),0xffc07a,.7);cam(s,T,[[150.6,f.clone().add(V(.62,-.02,2.1)),f.clone().add(V(0,-.16,0)),32],[155.6,f.clone().add(V(.52,.0,1.8)),f.clone().add(V(0,-.16,0)),32]],{hand:.4,focus:f,aperture:.0025});},{fin:()=>({mist:.2,hole:[57.3,26.4,2.1]})});
add('s38',155.6,161.4,(s,T,t)=>{const y=drag(T),near=ss(t,0,1.0);const e=sodan(s,T,{...P.let,head:at(57.1,26,1.42),shake:.2,face:{mood:'sad'}},{y});crew(s,T,0);seolo(s,T,{base:['Idle',T*.2],head:at(57,26,1.4),...mood('alert')},{x:59.0,y:24.0,yaw:-.4});hwi(s,T,{base:['Brace',.1],head:at(57,26,1.4),...mood('alert')},{x:55.0,y:23.8,yaw:.4});
  const ch=child(s,T,{x:56.15,y:23.2+.55*ss(t,1.8,3.2),yaw:.35,look:at(57.1,25.6,1.4),m:t<2.6?'fear':'surprise',lift:.14*ss(t,2,3.2),hide:.5*(1-ss(t,1.8,3)),pose:{wind:pulse(t,3.4,4.1,5.2,6.4)}});
  mother(s,T,{x:57.10,y:y+1.62-.72*near,yaw:PI-.04,warm:.25+.45*ss(t,1.6,4),pose:{base:near<1?['Walk',near*.5]:['Idle',T*.2],bow:.02+.16*ss(t,3,4.2),head:t<2.6?joint(e,'head').add(V(0,.05,0)):joint(ch,'head'),handL:mix([.2,.9,.25],joint(ch,'head').add(V(.22,.05,.24)),ss(t,3.0,4.3)),face:{mood:t<1.8?'sad':'warm',target:t<2.6?joint(e,'head'):joint(ch,'head')}}});
  key(s,0,at(59.4,27.8,2.2),at(56.9,24.4,1.1),16,0xffc07a,.8);cam(s,T,[[155.6,at(54.35,26.0,1.34),at(57.0,24.6,1.16),36],[161.4,at(54.55,25.8,1.30),at(56.8,24.4,1.10),34]],{hand:.4,focus:at(56.9,24.5,1.2),aperture:.0022});},{fin:()=>({mist:.2,hole:[57.0,26.4,1.6]})});
add('s39',161.4,167.0,(s,T,t)=>{const d=max(0,t-1.2)*1.0,y=24.95+d;mother(s,T,{x:57.25+.25*ss(t,1,3),y,yaw:PI*(1-ss(t,.2,1.3)),warm:.75,pose:mix({base:['Idle',T*.2],...mood('warm')},stroll(d,{handR:[-.3,1.18,.25],fingersR:[0,.1,1]}),ss(t,.9,1.6))});
  child(s,T,{x:56.15,y:23.75,yaw:.1,look:at(58,40,.6),m:'sad',lift:.2,pose:{wind:0}});sodan(s,T,mix({...P.let,head:at(58,40,1)},{...P.after,head:at(58,40,1)},ss(t,1,3)),{y:drag(T)});seolo(s,T,{base:['Idle',T*.2],head:at(58,40,1),...mood('sad')},{x:59.0,y:24.0,yaw:-.1});hwi(s,T,{base:['Idle',T*.2],head:at(58,40,1),...mood('sad')},{x:54.6,y:23.7});dam(s,T,{base:['Idle',T*.2],head:at(58,40,1),...mood('sad')},{x:53.2,y:23.4});
  cam(s,T,[[161.4,at(56.3,19.8,1.55),at(57.6,34,1.2),36],[167,at(56.3,19.0,1.9),at(58,40,1.8),38]],{hand:.3});},{fin:()=>({mist:.6,hole:[57.3,27.4,2.0]})});
add('s40',167.0,178.4,(s,T,t)=>{sodan(s,T,{...P.after,head:at(60,80,10)},{y:drag(T)});child(s,T,{x:56.15,y:23.75,yaw:.1,look:at(60,80,8),m:'warm'});seolo(s,T,{base:['Idle',T*.2],head:at(60,80,8)},{x:59.0,y:24.0,yaw:-.1});hwi(s,T,{base:['Idle',T*.2]},{x:54.6,y:23.7});dam(s,T,{base:['Idle',T*.2]},{x:53.2,y:23.4});
  cam(s,T,[[167,at(56.6,16.2,5.0),at(60,90,3),46],[178.4,at(56.6,9.0,17.0),at(61,140,2),50]],{hand:.2});},{fin:()=>({mist:.9})});
// ==== 7 · 남은 것 ============================================================
add('s41',178.4,184.6,(s,T,t)=>{const e=sodan(s,T,play([[0,{...P.after,handR:[-.08,1.12,.30],handL:[.10,1.08,.28],fingersR:[.5,.2,.8],palmR:[0,1,-.2],gripL:.1,head:{pitch:.34},face:{mood:'tired'}}],[181.8,{...P.after,handR:[-.08,1.02,.28],handL:[.10,1.0,.26],fingersR:[.5,.2,.8],palmR:[0,1,-.2],head:at(56.2,24.2,1.0),face:{mood:'warm'}},1.2]],T),{y:drag(T)});
  const ch=child(s,T,{x:56.25,y:24.0,yaw:.35,look:T<181.4?at(58,50,2):joint(e,'head'),m:'tired',lamp:.9});seolo(s,T,{base:['Idle',T*.2],bow:.14,head:{pitch:.2},...mood('tired')},{x:58.7,y:23.6,yaw:-.3});hwi(s,T,{base:['Idle',T*.2],bow:.16,head:{pitch:.2},...mood('tired')},{x:54.6,y:23.2,yaw:.3});
  s.lead_=[hand(e,'r'),hand(e,'l')];key(s,0,at(59,28,2.2),at(57,24,1.2),7,0xffc890,.7);cam(s,T,[[178.4,at(57.5,27.4,1.30),at(56.8,24,1.16),31],[184.6,at(57.4,26.9,1.32),at(56.8,24,1.18),31]],{hand:.4,focus:at(56.9,24.1,1.2),aperture:.003});},{fin:s=>({none:1,noArrow:1,mist:.3,lead:[s.lead_[0],s.lead_[1],{sag:.10,width:2.4,heat:2,power:.12}]})});
add('s42',184.6,192.0,(s,T,t)=>{const p=at(57.4,26.6,1.02),tr=T>188.6?1:0;s.bell.hang(p.clone().add(V(0,-.012,0)),.017,.02*sin(t*2)*(1-ss(t,2.4,3.2))+.03*sin(t*57)*pulse(T,187.2,187.9,188.6,188.7),0);
  const back=PI,e=sodan(s,T,play([[0,{...P.after,head:at(56.2,24,1)}],[189.2,{...P.sense,head:at(57,-30,4),lookW:1},.7]],T),{y:24.4,yaw:.1+2.3*ss(T,189.3,190.3)});child(s,T,{x:56.2,y:24.0,yaw:.3,look:T<189.1?joint(e,'head'):at(57,-30,3),m:T<189?'calm':'fear',lamp:T>188.6?.55:.95});
  cam(s,T,[[184.6,at(57.62,27.6,1.13),at(57.18,25.2,1.24),25],[192,at(57.60,27.5,1.15),at(57.16,25.2,1.27),25]],{hand:.1,focus:lerp(1.02,3.2,ss(T,188.7,189.5)),aperture:.009});key(s,0,at(59,28,2.2),at(57,24,1.2),6,0xffc890,.7);},{fin:()=>({none:1,noArrow:1,mist:.3})});
export const shots=Object.fromEntries(list);
export const EDIT=list.map(([id,x])=>[id,x.clock,x.length]);
