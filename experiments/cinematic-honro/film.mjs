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
const rockT=T=>(T-ROCK)*(T<81?1.35:1)+(T>83?6:0);
const S0=[57,25.2],CH=[55.7,23.5],SE=[60.2,24.1],HW=[53.2,24.9],DH=[51.9,23.6];
const mood=k=>({face:{mood:k}});
let Z=0;const at=(x,y,h)=>V(x,Z+h,y);
const MIDX=y=>57.4+(y<94?0:(TREE[0]-57.4)*ss(y,94,240))+1.6*sin(y*.06)*ss(y,30,60);

export async function setup(s,map){if(map!=='act1-08')return;
  s.actors.entries.get('so')?.root.traverse(o=>{for(const m of [o.material].flat())if(m?.color&&!m.userData.cine){m.userData.cine=1;m.color.multiplyScalar(.70);}});
  s.world.traverse(o=>{if(o.name==='REBIRTH 빈 상여')o.visible=false;});
  Z=s.floor(...S0);s.tree=await plantTree(s,{at:TREE});s.strands=createStrands(s.world,14000);s.trails=createStrands(s.world,400,{name:'화살 자취'});s.trails.uniforms.tint.value.set(1.5,1.28,.92);s.tree.light.trHit.value.set(...arrowTo(s).toArray(),1);s.effects.draws.length=0;const c=s.tree.tree.heart.clone();s.near=new THREE.PerspectiveCamera();s.near.position.copy(c).add(V(0,0,34));
  s.host=createHost(s);s.smoke=createSmoke(s.world);s.bell=createBell(s.world);s.lantern=buildLantern();s.world.add(s.lantern.root);
  s.rock=await createBoulders(s,{at:[41,33.5],fall:[.8,1],stones:[[3,2.5,0,0,1.6,1.2,.62],[5,2.2,.3,.3,3.0,2.8,.24],[1,1.7,.1,.5,4.2,3.4,.05]]});
  const wood=new THREE.MeshStandardMaterial({color:0x3a2a1c,roughness:1});wood.userData.rbDressed=true;
  s.road=[];for(let y=27;y<258;y+=y<94?6.5:14){const x=MIDX(y)+(rnd(y,3)-.5)*.5;s.road.push(V(x,s.host.height(x,y)+1.02,y));}
  const stakes=new THREE.InstancedMesh(new THREE.CylinderGeometry(.012,.017,1.15,7),wood,s.road.length);s.road.forEach((p,i)=>stakes.setMatrixAt(i,new THREE.Matrix4().compose(p.clone().add(V(0,-.52,0)),new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd(i,1)-.5)*.16,i,(rnd(i,2)-.5)*.16)),V(1,1,1))));stakes.castShadow=true;stakes.frustumCulled=false;s.world.add(stakes);s.stakes=stakes;
  // 막는 실: 왼손과 오른손에서 양쪽 바위로 뻗는 두 날개
  s.wing=[];const N=3300,B=30;for(const sd of [1,-1])for(let i=0;i<N;i++){const stray=rnd(i,20)<.10,b=(rnd(i,11)**1.1*B|0),bk=b+(sd>0?100:0),r=clamp((b+.5+(rnd(bk,41)-.5)*.5+(stray?(rnd(i,21)-.5)*5:(rnd(i,12)-.5)*(.18+.40*rnd(bk,42))))/B,0,1),x=57+sd*(26+11*rnd(bk,13)+rnd(i,24)),y=23+15*rnd(bk,14)+(rnd(i,22)-.5)*1.4,z=s.host.height(x,y)-.3+r**1.55*13;
    s.wing.push({sd,i,b:V(x,z,y),tc:.12+.78*rnd(i,31),deep:rnd(i,33),seed:rnd(i,17),sag:.1+2.3*rnd(bk,43)**2+(stray?2.4*rnd(i,18):.25*rnd(i,18)),w:.45+1.0*rnd(i,19)**3,o:V((rnd(i,14)-.5)*.07,(rnd(i,15)-.5)*.10,(rnd(i,16)-.5)*.08),when:rnd(bk,34)*.8+rnd(i,35)*.5,r,snap:rnd(bk*3,36)});}
  // 가닥과 가닥을 잇는 매듭 실, 그리고 매달린 종이 조각
  const near=(w,k)=>s.wing[(w.i+k)%N+(w.sd>0?0:N)];s.cross=[];for(let i=0;i<1100;i++){const a=s.wing[(rnd(i,51)*N|0)+(i%2?0:N)],b=near(a,1+(rnd(i,52)*900|0));if(abs(a.r-b.r)<.16)s.cross.push({a,b,u:.10+.75*rnd(i,53),v:(rnd(i,54)-.5)*.05,seed:rnd(i,55)});}
  s.paper=[];for(let i=0;i<84;i++){const a=s.wing[(rnd(i,56)*N|0)+(i%2?0:N)];s.paper.push({a,u:.07+.6*rnd(i,57)**1.4,l:.13+.15*rnd(i,58),seed:rnd(i,59)});}
}
// ---- 하늘과 나무 -----------------------------------------------------------
function weather(s,T){
  s.film.minutes=T<28?1100:T<37?lerp(1100,1160,ss(T,28.5,35)):T<47?1160:T<142?lerp(1160,1220,ss(T,47.5,54)):T<178?lerp(1220,1280,ss(T,142,150)):lerp(1280,1225,ss(T,178,188));
  const lit=T<30?.42+.05*sin(T*1.7):T<36?.42*(1-ss(T,31.4,34.2))*(.55+.45*sin(T*23)*sin(T*7.1)):0,on=T>FIRE?ss(T,FIRE,FIRE+1):0,dim=T<36?ss(T,31.4,34.6):T<FIRE?1:1-ss(T,FIRE+.8,FIRE+4.5);
  s.tree.tree.update(s.time,s.closeTree?s.lens:s.near);s.tree.set(T>FIRE?1.35*ss(T,FIRE,FIRE+6.4)**1.3:1.4,T>FIRE?on*(.95-.5*ss(T,176,186)):lit,s.time,dim);
}
// ---- 군세 ------------------------------------------------------------------
const lightY=T=>lerp(262,22,clamp((T-145.6)/5.6,0,1));
const impacts=[],volley=[[64.15,50,55],[64.9,61,54],[65.6,55,52],[66.3,66,57],[66.95,62.2,55.5]];
function host(s,T,o={}){
  const c=s.crowd;c.begin(s.lens,s.canvas.height);
  if(T>40&&!o.none){const gone=T>HOME?(T-HOME):0,rock=T>ROCK&&T<ROCK+8;
    const hit=impacts.filter(h=>T>h[0]&&T<h[0]+2.4);
    s.host.show(T,{front:x=>100,march:t=>go.at(t)+(t>OPEN?1.1*ss(t,OPEN+.1,OPEN+.9):0),pace:t=>go.pace(t),lean:T>PRESS&&T<OPEN?.16:.05,far:1,
      each:(p,x,y,q,k)=>{
        if(abs(x-MIDX(y))>(y<70?48:75))return false;
        if(T>PRESS-3&&y<29.2+abs(x-57)*.05)y=29.2+abs(x-57)*.05+(29.2-y)*-.02+rnd(p.i,60)*.5;
        if(o.hole&&hypot(x-o.hole[0],y-o.hole[1])<o.hole[2])return false;
        if(hypot(x-s.lens.position.x,y-s.lens.position.z)<(o.clear??3.4))return false;
        if(o.face){q.turn=(p.habit-.5)*.1;}
        for(const h of hit){const d=hypot(x-h[1],y-h[2]),a=T-h[0];if(d<h[3]*1.5){const w=exp(-((d/h[3])**2))*exp(-a*1.5)*min(1,a*14);const g=1/max(.3,d);x+=(x-h[1])*g*w*2.6;y+=(y-h[2])*g*w*2.6;q.body*=1-w*.95;q.lean-=w*.3;}}
        if(rock)for(let j=0;j<3;j++){const b=s.rock.where(rockT(T),j),r=s.rock.rows[j].r,d=hypot(x-b.x,y-b.z);if(d<r*1.5)q.body*=clamp(.25+(d/(r*1.5))**3,0,1);}
        const l=T>145?smooth(y-lightY(T),-3,10):0;
        if(l>0){q.warm=l*(.5+.35*rnd(p.i,61))*(o.warm??1);q.glow=lerp(1,.9,l);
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
const arrowFrom=()=>at(57.12,23.8,1.52),arrowTo=s=>V(TREE[0]-.6,s.floor(...TREE)+15,TREE[1]-7.4),ARC=30;
function flight(s,u){const a=arrowFrom(),b=arrowTo(s),p=a.clone().lerp(b,u);p.y+=4*ARC*u*(1-u);return p;}
function threads(s,T,o={}){
  const w=s.strands;w.begin();
  // 길의 실
  const cut=T>SNAP?T-SNAP:-1,fall=cut<0?0:ss(cut,0,1.4),run=(T-SNAP);
  const taut=pulse(T,34.6,36.6,SNAP,SNAP+.1);
  if(T<100&&!o.noRoad)for(let i=1;i<s.road.length;i++){const a=s.road[i-1].clone(),b=s.road[i].clone();if(fall){a.y-=fall*(i%2?.2:.6);b.y-=fall*(i%2?.6:.2);}
    const gold=(i<4&&T<33.4?.4:1)*(T<30?.38+.1*sin(T*2-i*.5):(T>33.4?1.1:.38)*(1-ss(T,33.55+1.2*(1-i/s.road.length)**.45,33.75+1.2*(1-i/s.road.length)**.45)));w.put(a,b,{seed:i*.07,sag:(.22+.3*rnd(i,3))*(1-taut*.9)+fall*.25,width:i<14?(T>33.4&&T<35.2?2.6:1.5):7,shiver:taut*.02+(cut>=0?.12*exp(-cut*2.2):0),heat:2,power:gold,alpha:i===1&&cut>=0?0:1,loose:fall*.3});}
  if(o.lead){const [p,q,x]=o.lead;w.put(p,q,{seed:.3,width:3.2,...x});}
  if(o.grip2){const [p,q,x]=o.grip2;w.put(p,q,{seed:.6,...x});}
  if(o.grip){const {from,hands,to}=o.grip;for(let i=0;i<70;i++){const j=()=>V((rnd(i,121)-.5)*.05,(rnd(i,122)-.5)*.05,(rnd(i,123)-.5)*.05),h=hands[i%hands.length].clone().add(j().multiplyScalar(.9)),e=to.clone().add(V((rnd(i,124)-.5)*4,(rnd(i,125)-.3)*5,(rnd(i,126)-.5)*4));w.put(from.clone().add(j()),h,{seed:rnd(i,127),width:.5+.6*rnd(i,128),shiver:.004});w.put(h,e,{seed:rnd(i,127),width:.5+.6*rnd(i,128),shiver:.012,sag:.1});}}
  if(o.wrap)for(let i=1;i<o.wrap.length;i++)w.put(o.wrap[i-1],o.wrap[i],{seed:.3,width:.42});
  // 두 날개
  if(T>CAST&&T<OPEN+4&&!o.noWing){
    const so=s.actors.entries.get('so'),h={};for(const k of ['l','r'])h[k]=so?hand(so,k):at(57,25.4,1.4);
    const push=ss(T,PRESS-.4,PRESS+1.6)*(1+.10*sin(T*1.9)+.55*pulse(T,111,111.7,112.6,114.5)),let_=T-OPEN,snapK=.50*clamp((T-111.1)/1.9,0,1)**.7+.10*ss(T,118,127);
    for(const r of s.wing){if(o.low&&(r.sd>0||o.both)&&r.r<o.low){r.now=null;continue;}if(o.thinE&&r.sd>0&&rnd(r.i,130)<o.thinE){r.now=null;continue;}if(o.thin&&r.sd<0&&rnd(r.i,130)<o.thin){r.now=null;continue;}const g=clamp((T-CAST-r.when)/1.05,0,1);if(g<=0)continue;const H=(r.sd>0?h.l:h.r).clone().add(r.o);
      const p=sin(PI*min(1,r.tc*1.02)),mid=H.clone().lerp(r.b,r.tc);mid.z-=push*p*(1.1+3.6*r.deep)*(1-r.r*.55);mid.y-=push*.15*p;mid.y=max(mid.y,s.host.height(mid.x,mid.z)+.05);
      r.now=null;const opt={seed:r.seed,sag:r.sag+(1-ss(g,.6,1))*.8,mid,tc:r.tc,width:r.w,shiver:push*.012+.02*pulse(T,111,111.3,112,115),to:g*g*(3-2*g),loose:(1-g)*1.2};
      if(g<1){opt.mid=null;opt.sag+=-1.8*(1-g)*r.seed;}
      if(r.snap<snapK){const born=r.snap<.5?111.1+1.9*(r.snap/.5)**1.4286:118+9*(r.snap-.5)/.1,a=T-born;if(a>0){if(a>1.1)continue;opt.to=r.tc*(1-ss(a,0,.6));opt.loose=2.6*exp(-a);opt.alpha=1-ss(a,.5,1.1);opt.mid=null;w.put(H,r.b,opt);w.put(r.b,H,{...opt,to:(1-r.tc)*(1-ss(a,0,.8)),seed:opt.seed+.4});continue;}}
      if(let_>0){const a=max(0,let_-rnd(r.i,131)*1.5);opt.sag=r.sag+a*a*5+min(1,a*3)*rnd(r.i,132)*2.2;opt.mid=null;opt.loose=min(1.6,a*1.6);opt.alpha=1-ss(a,.35,1.3);const drop=min(a*a*(1.6+3.3*rnd(r.i,133)),H.y-Z+0);H.y=max(H.y-drop,s.host.height(H.x,H.z)+.03);}
      w.put(H,r.b,opt);r.now=g>=1?[H,opt]:null;}
    const on=(r,u)=>{if(!r.now)return null;const [A,o]=r.now,c=o.tc,p=V();if(o.mid){if(u<c)p.lerpVectors(A,o.mid,ss(u/c,0,1)*.35+u/c*.65);else p.lerpVectors(r.b,o.mid,ss((1-u)/(1-c),0,1)*.35+(1-u)/(1-c)*.65);}else p.lerpVectors(A,r.b,u);p.y-=4*u*(1-u)*o.sag;return p;};
    if(let_<=0){for(const c of s.cross){if(c.a.snap<snapK||c.b.snap<snapK)continue;const p=on(c.a,c.u),q=on(c.b,c.u+c.v);if(p&&q)w.put(p,q,{seed:c.seed,sag:.05+.25*c.seed,width:.45});}
      const f=s.trails;f.begin();for(const c of s.paper){if(c.a.snap<snapK)continue;const p=on(c.a,c.u);if(!p||p.distanceTo(s.lens.position)<4.5)continue;const sw=sin(T*(1.6+c.seed)+c.seed*30)*.10;f.put(p,p.clone().add(V(sw,-c.l,.05+sw*.5)),{seed:.9,width:5+4*c.seed,sag:.01});}f.end(T,s.lens,s.canvas.height);}
  }else for(const r of s.wing)r.now=null;
  // 화살이 물고 간 실
  if(T>LOOSE&&!o.noArrow){const u=clamp((T-LOOSE)/(HIT-LOOSE),0,1),e=T>=HIT&&o.tip?o.tip:flight(s,u),a=T<141.8?arrowFrom():s.road[0].clone().add(V(0,-.06,0));const drop=ss(T,HIT,HIT+5);const sag=T<HIT?-ARC*u*u:lerp(-ARC,6,drop);
    const heat=T<145.2?-1:clamp((T-145.2)/6,0,1)*1.05;w.put(a,e,{seed:.21,sag,width:T>150?2.6:7,shiver:T<HIT?.02:.10*exp(-(T-HIT)*.8),heat:0,power:0});
    if(T>145)w.put(e,a,{seed:.21,sag,width:T>150?2.8:9,heat:T>151.5?2:heat,power:1.3,alpha:1});
    if(T>150)rivers(s,T,w,e);}
  w.end(s.time,s.lens,s.canvas.height);
}
// 이어진 길은 하나가 아니다: 나무의 뿌리처럼 골짜기로 갈라져 모두의 손에 닿는다.
function rivers(s,T,w,e){const k=ss(T,150.5,160);for(let i=0;i<520;i++){const y=40+205*rnd(i,71)**.8,x=MIDX(y)+(rnd(i,72)-.5)*(y<90?50:105),b=V(x,s.host.height(x,y)+1.0,y),t=ss(T,150.5+rnd(i,73)*7,154+rnd(i,73)*7);if(t<=0)continue;const a=e.clone().add(V((rnd(i,74)-.5)*46,rnd(i,75)*44+4,(rnd(i,76)-.5)*20));w.put(a,b,{seed:rnd(i,77),sag:6+18*rnd(i,78),width:7,to:t,heat:2,power:.8*k*(1-.6*ss(T,176,186)),alpha:.9*(1-ss(T,180,187))});}}
// ---- 사람들 ----------------------------------------------------------------
const show=(s,id,kind)=>{const e=s.actor(id,kind);e.root.visible=true;return e;};
function sodan(s,T,pose,{x=S0[0],y=S0[1],yaw=0}={}){const e=show(s,'so','sodan');s.place(e,x,y,yaw);return perform(s,e,pose,T);}
function child(s,T,{x=CH[0],y=CH[1],yaw=.2,lift=.0,look,m='calm',lamp=1,hide=0,pose={}}={}){
  const e=show(s,'ch','npc_child');s.place(e,x,y,yaw);perform(s,e,{base:['Idle',T*.23],head:look,tilt:pose.tilt,bow:.05+hide*.22,hips:[0,-hide*.10,0],handR:[-.17,.74+.03*sin(T*1.3)+lift,.27],poleR:[-.6,-.8,-.2],shake:hide*.5,face:{mood:m,target:look?.isVector3?look:undefined},...pose},T);
  if(lamp>=0){const h=joint(e,'hand_r');h.y-=.02;s.lantern.root.visible=true;s.lantern.root.position.copy(h);const lean=pose.wind??0;s.lantern.root.rotation.set(.10*sin(T*1.9)+lean*.2,.4,.08*sin(T*1.5+1));s.lantern.root.scale.setScalar(.92);const f=(.92+.05*sin(T*11)+.05*sin(T*17.3))*lamp;s.lantern.light(f*.17);s.lamp.position.copy(h).add(V(0,-.32,0));s.lamp.intensity=f*1.7;s.lamp.distance=11;s.lamp.color.set(0xff9a45);}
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
function frame(s,T,o={}){for(const e of s.actors.entries.values())e.root.visible=false;s.effects.shaft(null);s.shots=null;s.effects.draws.length=0;s.film.exposure=.92;s.trails.mesh.visible=false;s.trails.uniforms.tint.value.set(...(T<80?[1.5,1.28,.92]:[.86,.80,.68]));s.rock.set(rockT(T));s.stakes.visible=T<160;s.bell.root.visible=false;s.lantern.root.visible=false;s.smoke.begin();s.closeTree=o.closeTree;}
function finish(s,T,o={}){weather(s,T);host(s,T,o);threads(s,T,o);if(o.mist!==0&&T>38)mist(s,T,o.mist??1);
  if(T>ROCK&&T<ROCK+16)dust(s,T);if(T>63.8&&T<76)shells(s,T);if(T>FIRE)embers(s,T);s.smoke.end(s.time,s.lens);}
function dust(s,T){const t=rockT(T);for(const [j,h] of s.rock.hits.entries()){const a=t-h[0];if(a<0||a>9)continue;const big=clamp(h[4]/9,.05,1);if(big<.12&&j%4)continue;const n=big>.3?7:1;for(let i=0;i<n;i++){const q=i*2.4+j,v=1-exp(-a*1.6);s.smoke.put(h[1]+cos(q)*v*4.2*big+a*.35,h[2]+.4+a*.42*big+v*1.4*big*rnd(j,i),h[3]+sin(q)*v*4.2*big,(.5+v*4.4)*(.35+big),[.13,.145,.165],.34*exp(-a*.62)*min(1,a*9)*(.35+big),{seed:rnd(j,i),spin:q+a*.12});}}}

// 설오의 포격: 상앗빛 자취, 떨어진 자리의 기운과 흙.
function shells(s,T){const w=s.trails;w.begin();for(const v of s.shots??volley){const a=T-v[0],D=v[3]??.62;if(a<0)continue;const from=s.shotFrom??at(58.9,25.5,1.55),to=V(v[1],s.host.height(v[1],v[2])+.3+(v[4]??0),v[2]);
    if(a<D+.35){const u=min(1,a/D),h=6,pt=u=>{const p=from.clone().lerp(to,u);p.y+=4*h*u*(1-u);return p;};for(let i=0;i<10;i++){const q=u-i*.045,r=q-.045;if(q<=0)break;w.put(pt(max(0,r)),pt(q),{seed:i,width:3.4-i*.28,alpha:(1-i/10)*(1-ss(a,D,D+.35))});}if(u<1&&a<D)s.effects.shaft(pt(u),pt(min(1,u+.02)).sub(pt(u)).normalize(),1.3);}
    const b=a-D;if(b>0&&b<3.2){for(let i=0;i<30;i++){const q=i*2.4+v[1],r=rnd(i,v[0]*7),g=1-exp(-b*3.4);s.smoke.put(to.x+cos(q)*g*3.8*(.4+r*.7),to.y+.3+g*(1.0+6.4*(1-r))*(.4+.6*rnd(i,2))-b*b*.12,to.z+sin(q)*g*3.8*(.4+r*.7),.42+g*(.85+1.35*r),i%2?[.15,.17,.20]:[.55,.63,.76],.95*exp(-b*1.35-max(0,b-.35)*2.2)*min(1,b*18),{seed:r,spin:q+b*.3});}
      if(b<.5){s.lamp.position.copy(to).add(V(0,1.6,0));s.lamp.color.set(0xdfe6ff);s.lamp.distance=16;s.lamp.intensity=170*exp(-b*9);}
      s.effects.draws.push(g=>{for(let i=0;i<70;i++){const q=i*2.4,r=rnd(i,v[0]*3),k=2.2+8*r,x=to.x+cos(q)*k*b*.8,z=to.z+sin(q)*k*b*.8,y=to.y+(3+6*rnd(i,5))*b-6*b*b;g.put(x,max(to.y,y),z,.20,.86,.93,1,.95*exp(-b*2.6));}});}}
  w.end(s.time,s.lens,s.canvas.height);}
// 신수에서 피어오르는 빛
function embers(s,T){const k=ss(T,FIRE+1.5,FIRE+7)*(1-.8*ss(T,178,188)),base=s.floor(...TREE);s.effects.draws.push(g=>{for(let i=0;i<2600;i++){const life=9+7*rnd(i,101),a=((T*.9+rnd(i,102)*life)%life)/life,q=rnd(i,103)*6.283,r=4+34*rnd(i,104)**.6,x=TREE[0]+cos(q)*r+4*sin(a*5+i),z=TREE[1]+sin(q)*r*.8,y=base+3+rnd(i,105)*30+a*a*58;g.put(x,y,z,.34+.3*rnd(i,106),1,.62,.22,.75*k*sin(PI*a));}
    if(T>150)for(let i=0;i<4200;i++){const y0=34+212*rnd(i,111)**.85,life=12+8*rnd(i,112),a=((T+rnd(i,113)*life)%life)/life,x=MIDX(y0)+(rnd(i,114)-.5)*(y0<90?52:108);const lift=s.host.height(x,y0)+1+a*a*26;g.put(x+2*sin(a*4+i),lift,y0+a*14,.16+.14*rnd(i,115),1,.64,.26,.6*sin(PI*a)*ss(T,150,158)*(1-ss(T,180,187)));}});}
const shot=(id,from,to,fn,o={})=>({crowd:true,cast:['sodan','seolo','damheo','hwigyeom','npc_child','npc_townswoman','npc_soldier'],map:'act1-08',length:to-from,clock:from,lead:o.lead??.4,at(s,t){const T=from+t;s.track=null;s.host.extra=null;s.T_=T;frame(s,T,o);fn(s,T,T-from,(T-from)/(to-from));finish(s,T,typeof o.fin==='function'?o.fin(s,T):o);}});
const list=[],add=(id,from,to,fn,o)=>list.push([id,shot(id,from,to,fn,o)]);

const roadAt=(s,y)=>{const i=max(1,s.road.findIndex(p=>p.z>y)),a=s.road[i-1],b=s.road[i],u=(y-a.z)/(b.z-a.z),p=a.clone().lerp(b,u);p.y-=(.22+.3*rnd(i,3))*4*u*(1-u);return p;};
// ==== 1 · 길을 놓는 저녁 =====================================================
const roadHand=(d)=>{const y=26.6+d;return y;};
add('s01',0,3.4,(s,T,t)=>{const p=roadAt(s,27.78);p.y-=.002;s.bell.hang(p,.017,.16*sin(t*2.1)*exp(-t*.15),.10*sin(t*1.7+1));
  cam(s,T,[[0,p.clone().add(V(-.12,-.01,-.30)),p.clone().add(V(.045,-.018,0)),25],[3.4,p.clone().add(V(-.10,-.005,-.27)),p.clone().add(V(.04,-.018,0)),25]],{hand:.2,focus:p.clone().add(V(0,-.02,0)),aperture:.006});
  key(s,0,p.clone().add(V(-.8,.6,-1.0)),p,.9,0xffc48a,.5);},{fin:()=>({lead:null})});
const dirBetween=(a,b)=>b.clone().sub(a).normalize();
add('s02',3.4,7.8,(s,T,t)=>{const m=mother(s,T,{x:57.75,y:25.75,yaw:-2.2,warm:.35,pose:{base:['Idle',T*.2],handR:[-.05,1.06,.40],poleR:[-.8,-.6,0],fingersR:[.35,-.05,1],palmR:[0,-1,.1],gripR:.12,handL:[.2,.82,.12],face:{mood:'sad'}}});
  const w=joint(m,'hand_r'),c=t*2.2,k=ss(t,2.9,3.8);const so=sodan(s,T,{...P.tend,head:w,handL:w.clone().add(V(.02+.045*cos(c)*(1-k),.05+.035*sin(c)*(1-k),-.10)),handR:w.clone().add(V(-.10,-.045+.02*sin(c+1)*(1-k),-.02)),fingersL:[-.25,-.35,.9],palmL:[-.3,-1,0],fingersR:[.5,.1,.85],palmR:[.2,1,0],gripL:.42,gripR:.35},{x:57.1,y:24.95,yaw:.62});
  const f=dirBetween(joint(m,'lowerarm_r'),w),u=V(0,1,0),v=V().crossVectors(f,u).normalize(),n=min(4,1+t*1.3);s.wrap=[];for(let i=0;i<n*10;i++){const a=i*.628,q=w.clone().add(V(.018,.012,.040)).addScaledVector(f,i*.0007).addScaledVector(u,.027*cos(a)).addScaledVector(v,.030*sin(a));s.wrap.push(q);}
  s.lead_=[hand(so,'l'),s.wrap.at(-1)];
  cam(s,T,[[3.4,w.clone().add(V(-.78,.36,.42)),w.clone().add(V(0,.03,-.03)),27],[7.8,w.clone().add(V(-.70,.40,.46)),w.clone().add(V(0,.05,-.02)),27]],{hand:.3,focus:w,aperture:.005});key(s,0,w.clone().add(V(-1.2,1.2,1.2)),w,2.0,0xffc890,.6);},{fin:s=>({lead:[s.lead_[0],s.lead_[1],{sag:.015,width:1.4}],wrap:s.wrap})});
add('s03',7.8,13.0,(s,T,t)=>{
  const ch=child(s,T,{x:57.15,y:25.45,yaw:1.1,m:t<2.4?'sad':'surprise',look:at(58.4,25.9,1.0+.35*ss(t,2.5,3.4)),pose:{wind:pulse(t,2.4,3.0,4.0,5)}});
  const cheek=joint(ch,'head').add(V(.10,-.04,.08));
  const m=mother(s,T,{x:57.92-.16*ss(t,.6,1.8),y:25.80,yaw:-2.05,warm:.35,pose:{base:['Idle',T*.2],bow:.10+.24*ss(t,.8,2.4),hips:[0,-.20*ss(t,.8,2.4),0],head:joint(ch,'head').add(V(0,.05,0)),handR:mix([-.16,.85,.18],cheek,ss(t,1.0,2.6)),fingersR:[.1,.1,1],palmR:[1,0,0],gripR:.15,face:{mood:'warm',target:joint(ch,'head')}}});
  sodan(s,T,{...P.tend,head:joint(m,'head'),gripL:.3,face:{mood:'warm',target:joint(m,'head')}},{x:56.35,y:24.75,yaw:.95});
  key(s,0,at(55.4,28.4,2.4),at(57.4,25.4,1.0),12,0xffc890,.7);
  cam(s,T,[[7.8,at(56.0,28.3,1.12),at(57.15,25.3,1.06),32],[13,at(56.2,28.0,1.10),at(57.25,25.35,1.06),31]],{hand:.5,focus:at(57.3,25.5,1.1),aperture:.003});},{fin:()=>({lead:null})});
add('s04',13.0,16.8,(s,T,t)=>{const d=.4+t*1.05,y=26.2+d;
  mother(s,T,{x:MIDX(y)+.38,y,yaw:0,warm:.45,pose:stroll(d,{handR:V(MIDX(y)+.02,Z+0,y+.18).setY(s.host.height(MIDX(y),y)+1.02),fingersR:[0,-.2,1],head:t>2.2&&t<4.4?{yaw:-1.05*pulse(t,2.2,2.9,3.6,4.4)}:{pitch:0}})});
  child(s,T,{x:56.35,y:25.2,yaw:.1,look:at(57,40,1.5),m:'sad',lift:.10*ss(t,2,3)});sodan(s,T,{...P.tend,head:at(58,42,1)},{x:57.0,y:24.9,yaw:.06});
  seolo(s,T,{base:['Idle',T*.2],head:at(58,40,1),...mood('warm')},{x:59.0,y:24.4,yaw:-.12});dam(s,T,{base:['Idle',T*.18],head:at(58,40,1),...mood('calm')},{x:54.6,y:24.6});hwi(s,T,{base:['Idle',T*.21],head:at(58,40,1),...mood('calm')},{x:53.4,y:24.0});
  cam(s,T,[[13,at(56.4,20.6,1.7),at(57.5,30,1.3),36],[20.4,at(56.6,17.6,4.4),at(59.5,60,-.6),42]],{hand:.3});});
add('s04b',16.8,20.4,(s,T,t)=>{ // 실을 짚고 간다. 길 끝의 나무가 금빛이다.
  const d=.6+t*1.05,y=74+d,x=MIDX(y),z=s.host.height(x,y),q=roadAt(s,y+.34);mother(s,T,{x:x+.42,y,yaw:0,warm:.5,pose:stroll(d,{handR:q.clone().add(V(.02,.035,0)),fingersR:[0,-.15,1],palmR:[0,-1,0],gripR:.2,head:{pitch:-.06}})});
  key(s,0,V(x+3,z+3,y+3),V(x+.4,z+1,y),16,0xffc890,.6);cam(s,T,[[16.8,V(x-.95,z+1.42,y-1.9),V(x+.75,z+1.42,y+3),38],[20.4,V(x-.85,z+1.38,y-1.75),V(x+.75,z+1.62,y+3),38]],{hand:.5,focus:q,aperture:.0014,linear:1});});
add('s05',20.4,24.0,(s,T,t)=>{const y=228+t*1.5,x=MIDX(y),z=s.host.height(x,y);const f=1-ss(t,2.2,3.3);mother(s,T,{x,y,yaw:0,warm:.5+.5*ss(t,.6,2),fade:f,pose:stroll(t*1.5,{handR:[-.3,1.05,.3],head:{pitch:-.45*ss(t,.4,1.4)}})});
  s.spark=[x,z+1.1,y,t-1.9];key(s,0,V(x-2,z+3,y-4),V(x,z+1,y),20,0xffc890,.6);
  cam(s,T,[[20.4,V(x+1.7,z+1.0,y-5.2),V(TREE[0],z+15,TREE[1]),50],[24,V(x+1.5,z+1.3,y-5.6),V(TREE[0],z+15,TREE[1]),50]],{hand:.3});},{fin:()=>({noRoad:0})});
add('s06',24.0,27.6,(s,T,t)=>{const l=at(59,60,7+.5*t);const ch=child(s,T,{x:56.3,y:25.35,yaw:.1,look:l,m:t<1.2?'surprise':'warm'});
  const turn=ss(T,24.8,26.2),gaze=at(57.5,28.2,1.95).lerp(at(56.62,26.55,1.16),turn);
  sodan(s,T,play([[0,{...P.tend,head:gaze}],[24.9,{...P.tend,twist:-.16*turn,head:gaze,handR:joint(ch,'head').add(V(.11,-.24,-.05)),fingersR:undefined,poleR:[-.5,-.8,-.3],face:{mood:'warm'}},1.2]],T),{x:57.0,y:25.1,yaw:.05});
  seolo(s,T,{base:['Idle',T*.2],head:t<1.6?l:at(56.6,25.2,1.1),...mood('warm')},{x:58.1,y:24.55,yaw:-.25});
  key(s,0,at(55.2,28.6,2.0),at(57,25,1.2),10,0xffbf85,.7);cam(s,T,[[24,at(56.85,29.0,1.20),at(57.05,25,1.10),29],[27.6,at(56.95,28.7,1.22),at(57.05,25,1.12),29]],{hand:.4,focus:at(57,25.1,1.4),aperture:.003});},{fin:()=>({lead:null})});
// ==== 2 · 종 =================================================================
add('s07',27.6,31.4,(s,T,t)=>{ // 방울이 제풀에 떤다. 손으로 감싸 멎게 해도, 손 안에서 떤다.
  const p=at(57.5,26.9,1.17),grab=ss(T,29.4,30.1);s.bell.hang(p,.017,(t<1.7?.05*(1-ss(t,0,.5))*sin(t*4):.03*sin(t*61)*ss(t,1.5,2.0)),t<1.5?0:.04*sin(t*53)*ss(t,1.5,2.2));
  child(s,T,{x:56.1,y:25.6,yaw:.1,look:t<1.9?at(56.9,26.2,1.4):at(57,40,1.6),m:t<1.9?'warm':'surprise',lamp:.7});
  const e=sodan(s,T,play([[0,{...P.tend,head:{pitch:.22}}],[28.9,{...P.sense,head:p.clone(),handR:[-.12,1.0,.22],handL:mix([.16,1.0,.26],p.clone().add(V(.035,-.095,-.045)),grab),fingersL:[-.35,.35,.85],palmL:[0,.9,.4],gripL:.30,face:{mood:'alert',target:p}},.45],[30.5,{...P.sense,head:at(58.2,60,2.4),handR:[-.12,1.0,.22],handL:p.clone().add(V(.035,-.095,-.045)),fingersL:[-.35,.35,.85],palmL:[0,.9,.4],gripL:.36,face:{mood:'worry'}},.45]],T),{x:57.05,y:26.05,yaw:.18});
  const f=joint(e,'head').add(V(0,.06,.08));key(s,0,at(55.2,28.6,2.0),at(57,26,1.2),lerp(8,3,ss(t,.2,2.4)),0xffbf85,.7);
  cam(s,T,[[27.6,at(57.62,27.62,1.15),at(57.22,26,1.255),32],[31.4,at(57.60,27.56,1.16),at(57.20,26,1.275),32]],{hand:.1,focus:lerp(.74,s.lens.position.distanceTo(f),ss(t,1.0,1.6)),aperture:.007});},{fin:()=>({lead:[at(56.6,26.96,1.172),at(58.4,26.84,1.172),{sag:.004,width:.7,heat:2,power:.35}]})});
add('s08',31.4,33.5,(s,T,t)=>{cam(s,T,[[31.4,at(56.6,20.4,3.0),V(TREE[0]-3,Z+13,TREE[1]),22],[35.2,at(56.6,20.4,3.0),V(TREE[0]-3,Z+13,TREE[1]),20.5]],{hand:.2});
  sodan(s,T,{...P.sense,head:at(59,60,4)},{x:57.0,y:25.1});},{mist:0});
add('s08b',33.5,35.2,(s,T,t)=>{ // 나무에서부터 실을 타고, 금빛이 꺼져 온다.
  const e=sodan(s,T,{...P.sense,gripL:.95,gripR:.95,head:at(59,60,3)},{x:57.0,y:25.1,yaw:.12});s.lead_=hand(e,'l');
  cam(s,T,[[33.5,at(58.25,23.3,1.78),at(57.35,31,.80),36],[35.2,at(58.15,23.5,1.72),at(57.35,31,.80),35]],{hand:.3});},{mist:0,fin:s=>({mist:0,lead:[s.lead_,s.road[0],{sag:.03,width:2.6,heat:2,power:1.1*(1-ss(s.T_,34.8,35.05))}]})});
add('s09',35.2,39.2,(s,T,t)=>{const tug=pulse(T,35.55,35.68,35.8,36.1)*.55+ss(T,36.45,36.62),k=min(1,tug),c=T-SNAP,sense={...P.sense,gripL:.95,gripR:.95,head:s.road[2],face:{mood:'alert'}},pull={...P.yank,head:s.road[2]},fall={hips:[0,-.20,-.22],bow:-.05,footL:[.15,.30,.1],footR:[-.17,-.46,-.3],heelR:.10,handL:[.40,1.02,.34],handR:[-.46,.98,.10],poleL:[.7,-.7,-.2],poleR:[-.8,-.5,-.3],gripL:.45,gripR:.2,head:s.road[2],shake:.4,face:{mood:'surprise'}},after={...fall,hips:[0,-.12,-.08],bow:.16,handL:[.26,.92,.36],handR:[-.24,.84,.22],shake:.3,face:{mood:'fear'}};
  const pose=c<0?mix(sense,pull,k):c<.9?mix(pull,fall,ss(c,0,.16)):mix(fall,after,ss(c,.9,1.7)),e=sodan(s,T,pose,{x:57.0,y:25.1+.30*k*(c<0?1:1-ss(c,0,.25))-.42*ss(c,.02,.40),yaw:.12});
  child(s,T,{x:54.9,y:25.2,yaw:.7,look:joint(e,'head'),m:'fear',hide:.6,lamp:.8});seolo(s,T,{base:c<0?['Idle',T*.2]:['Walk',c*.7],head:c<.5?joint(e,'head'):s.road[2],...mood('alert')},{x:60.0-.2*ss(T,SNAP,39),y:23.5,yaw:-.3});
  s.lead_=hand(e,'l');key(s,0,at(54.8,28.2,2.1),at(57,25,1.1),9,0x9fb8ff,.7);
  cam(s,T,[[35.2,at(59.0,28.0,1.18),at(57.45,25.7,1.20),30],[SNAP,at(58.9,27.75,1.16),at(57.40,25.6,1.18),27],[39.2,at(58.8,27.6,1.18),at(57.15,24.9,1.12),30]],{hand:.6,shake:c<0?1.6*k:2.6*exp(-c*3.5),focus:at(57.1,25.4,1.2),aperture:.0022});},
  {fin:(s,T)=>{const c=T-SNAP,h=s.lead_,far=s.road[1].clone().sub(h);if(c<0)return {lead:[h,s.road[1],{sag:.02,shiver:.014*ss(T,35.4,37),width:3.4}]};const L=1.5*exp(-c*4.5),e=h.clone().addScaledVector(far.clone().normalize(),L).add(V(.10,.55*sin(min(1,c*3.2)*PI)*exp(-c*1.5)-.72*ss(c,.15,.7),.12));e.y=max(e.y,Z+.04);
    return {grip2:c<.9?[s.road[1],s.road[1].clone().addScaledVector(far.clone().normalize(),-1.7*exp(-c*4)).add(V(.2,.7*sin(min(1,c*2.6)*PI)-.95*ss(c,.2,.8),.1)),{sag:-.12,loose:2.2*exp(-c),width:3}]:null,lead:[h,e,{sag:.10,loose:2.2*exp(-c*1.6),shiver:.02*exp(-c),width:3.4}]};}});
const kid=(T)=>({x:55.7,y:24.2,yaw:.25});
add('s10',39.2,44.6,(s,T,t)=>{const d=(go.at(T)-go.at(41))*.42,y=38.6-d*.85,x=56.7,pace=go.pace(T),z=s.host.height(x,y);
  mother(s,T,{x,y,yaw:PI,fade:.55+.45*ss(T,40.4,42.5),pose:mix({base:['Idle',T*.2],head:{pitch:.30,roll:.12},side:.05,face:{mood:'dead'}},stroll(d,{head:{pitch:.30,roll:.12},side:.05,face:{mood:'dead'}}),pace)});
  key(s,1,V(x-2.2,z+4.2,y+4.5),V(x,z+1,y),150*ss(T,40.0,42.2),0x9fc0ff,.5);key(s,0,V(x+2.4,z+2.6,y-6),V(x,z+1,y),30*ss(T,40.2,42.5),0xa8c4ff,.4);
  cam(s,T,[[39.2,at(57.5,28.0,1.75),V(57.0,z+1.3,40),25],[41.2,at(57.5,28.0,1.75),V(57.0,z+1.2,39),21],[44.6,at(57.5,28.9,1.55),V(56.95,z+1.05,37),14]],{hand:.4,focus:V(x,z+1,y),aperture:.0018});},{fin:()=>({none:1,mist:2.4})});
add('s11',44.6,47.8,(s,T,t)=>{const step=ss(t,.7,1.7);const e=sodan(s,T,play([[0,{...P.knee,hips:[0,-.30,0],handL:[.2,.8,.2],handR:[-.1,.95,.2],head:at(57.4,50,-3),face:{mood:'fear'}}],[45.6,{...P.sense,hips:[0,-.06,0],handR:[-.62,1.0,.22],poleR:[-.4,-.9,-.2],fingersR:[-.75,.05,.6],palmR:[.2,-.1,-1],gripR:0,head:at(57.4,50,-1),face:{mood:'fear'}},.6]],T),{x:57.15,y:25.0});
  child(s,T,{x:56.2+.05*step,y:24.7+.55*step,yaw:.12,look:at(57.5,50,-1.5),m:t<1.5?'surprise':'sad',lift:.16*step,pose:{hips:[0,0,.05*step]}});
  key(s,0,at(58.6,29,1.9),at(56.8,25,1.2),9,0x9fb8ff,.7);
  cam(s,T,[[44.6,at(57.5,28.0,1.28),at(56.75,25,1.16),29],[47.8,at(57.45,27.7,1.30),at(56.75,25,1.18),29]],{hand:.5,focus:at(56.7,25.2,1.2),aperture:.003});});
// ---- 드러남
add('s12',47.8,57.2,(s,T,t)=>{const l=at(59,80,-8);
  lone(s,T,{y:33.5});sodan(s,T,{...P.sense,hips:[0,-.05,-.04],handL:[.24,.9,.12],handR:[-.45,1.0,.15],gripL:.4,gripR:.1,head:l,fingersR:undefined,fingersL:undefined},{x:57.1,y:25.0});child(s,T,{x:56.3,y:24.6,yaw:.1,look:l,m:'fear',hide:.5});
  seolo(s,T,{base:['Idle',T*.2],head:l,...mood('alert')},{x:59.0,y:24.7,yaw:-.05});hwi(s,T,{base:['Brace',.12],head:l,...mood('alert')},{x:54.7,y:24.9});dam(s,T,{base:['Idle',T*.17],head:l,...mood('alert')},{x:53.4,y:24.2});
  cam(s,T,[[47.8,at(57.0,21.2,1.5),at(57.6,40,.2),34],[50.4,at(57.0,21.0,2.5),at(58.5,60,-1.5),38],[53.2,at(57.2,29,8.5),at(59.5,95,-5),46],[57.2,at(57.6,43,13),at(60.5,125,-7),50]],{hand:.3});},{fin:(s,T)=>({mist:lerp(3.2,.12,ss(T,49.6,54.5))})});
add('s13',57.2,60.4,(s,T,t)=>{const y=100-go.at(57.2)-1.5,z=max(...[-8,-6,-4,-2,0].map(k=>s.host.height(48.5,y+k)))-.1;key(s,0,V(52,z+6,y-9),V(48,z+1,y+1),95,0xa8c4ff,.6);
  cam(s,T,[[57.2,V(49.6,z+1.75,y-7.6),V(47.4,z+1.0,y+5),21],[60.4,V(49.4,z+1.75,y-7.4),V(47.4,z+1.0,y+5),21]],{hand:.4,focus:8.2,aperture:.0022,shake:.6*pulse(T,59,59.1,59.2,60)});},{fin:()=>({mist:.2,face:1})});
// ==== 3 · 맞서다 =============================================================
add('s14',60.4,63.8,(s,T,t)=>{const l=at(58,70,-8);const c=child(s,T,{x:55.9-.35*ss(t,.3,1.3),y:24.3-.8*ss(t,.3,1.3),yaw:.3,look:l,m:'fear',hide:.8});
  sodan(s,T,{...P.sense,handR:joint(c,'head').add(V(.12,-.25,.05)),fingersR:undefined,head:t<1.4?joint(c,'head'):l,face:{mood:'worry'}},{x:56.7,y:24.6-.25*ss(t,.3,1.3),yaw:-.15});
  const h=t/3.4;hwi(s,T,{base:t<1.6?['Walk',t*.75]:['Draw',clamp((t-1.6)/1.2,0,.95)],head:l,...mood('resolve')},{x:54.9,y:24.4+min(t,1.6)*1.15});
  dam(s,T,{base:t<.8?['Idle',.2]:['PlantDraw',clamp((t-.8)/1.4,0,.95)],...mood('alert')},{x:53.2,y:25.0});
  const se=show(s,'se','seolo');s.place(se,58.9,25.3,-.05);const ax=at(57,60,3).sub(at(58.9,25.3,1.4)).normalize();s.bow(se,ax,clamp((t-.6)/1.9,0,1),null,{face:{mood:'focus'}});
  key(s,0,at(59.5,30,2.4),at(57,25,1.2),16,0xa8c0ff,.7);cam(s,T,[[60.4,at(58.2,30.2,1.0),at(56.7,25,1.12),40],[63.8,at(57.9,29.6,1.05),at(56.7,25,1.15),40]],{hand:.7});});
for(const v of volley)impacts.push([v[0]+.62,v[1],v[2],4.4]);
add('s15',63.8,66.4,(s,T,t)=>{const x0=58.9,y0=25.3,se=show(s,'se','seolo');s.place(se,x0,y0,-.05);let n=volley.findIndex(v=>T<v[0]);if(n<0)n=volley.length;const prev=volley[n-1],next=volley[n],since=prev?T-prev[0]:9,tg=(next&&(since>.22||!prev)?next:prev??next),ax=V(tg[1],s.host.height(tg[1],tg[2])+9,tg[2]).sub(at(x0,y0,1.45)).normalize();
  if(prev&&since<.22)s.bow(se,ax,1,since,{face:{mood:'focus'}});else s.bow(se,ax,next?clamp(.45+.55*(since-.22)/.4,0,1):.3,next?null:since,{face:{mood:'focus'}});
  hwi(s,T,{base:['Brace',.2],head:at(56,60,-6),...mood('alert')},{x:54.6,y:26.6});
  s.shots=volley;lone(s,T,{y:36});cam(s,T,[[63.8,at(60.7,22.4,2.35),at(55.5,48,-2.0),38],[66.4,at(60.5,22.9,2.3),at(55.5,50,-3.4),35]],{hand:.7,shake:max(0,.5-since)*1.4});},{fin:()=>({mist:.4})});
add('s15b',66.4,69.0,(s,T,t)=>{ // 맞은 자리의 혼은 안개로 흩어졌다가, 아무 일 없던 듯 다시 걷는다.
  const x=60.6,y=48.6,z=s.host.height(x,y);s.shots=volley.slice(3);key(s,0,V(x+6,z+7,y),V(65,z,57),230,0xa8c4ff,.8);
  cam(s,T,[[66.4,V(x,z+1.9,y),V(64.6,z+1.0,57),44],[69.0,V(x-.3,z+1.8,y+.3),V(64.0,z+1.1,57),42]],{hand:.7,shake:2.6*(pulse(T,66.92,66.94,67.0,67.5)+pulse(T,67.57,67.59,67.65,68.3))});},{fin:()=>({mist:.2,hole:[60.6,49.4,2.6]})});
add('s16',69.0,75.6,(s,T,t)=>{const X=53,Y=44.4,hit=71.3,pull=pulse(T,hit,hit+.75,hit+1.0,hit+1.5);
  const past=T>hit?ss(T,hit,hit+.3):0;const base=T<69.0?['Guard',.4]:T<70.6?['Slash',clamp((T-69.2)/1.2,0,.96)]:T<hit?['Guard',.2]:['Hurt',clamp((T-hit)*.35,0,.55)];
  const back=ss(T,72.9,74.0);const h=hwi(s,T,{base,bow:.32*past*(1-back*.5),hips:[0,-.22*past,-.05],head:T<hit?at(X,Y+6,-1):{pitch:.5*past},shake:past*(1-back*.6),face:{mood:T<69.9?'resolve':T<hit?'fear':'pain'}},{x:X,y:Y-back*1.6});
  const y0=Y+5.2-max(0,T-68.7)*2.0+(T>hit?0:0),g=show(s,'sl','npc_soldier');s.place(g,X+.02,y0,PI);perform(s,g,stroll((T-68)*2.0,{head:{pitch:.25,roll:.1},face:{mood:'dead'}}),T);soulify(g).set({time:s.time,fade:1-.4*pulse(T,69.6,69.75,69.9,70.3)});
  if(pull>.02){const d=show(s,'hs','hwigyeom');s.place(d,X-.05,Y-pull*1.05,0);perform(s,d,{base,hips:[0,-.10,-.05],bow:-.12*pull,head:{pitch:-.35},handL:[.26,.95,.42],handR:[-.26,1.0,.42],face:{mood:'pain'}},T);soulify(d).set({time:s.time,fade:.35+.5*pull});}
  if(T>72.3){const x=X+.85,y=Y-2.6+.7*ss(T,72.3,72.8)-back*1.3;dam(s,T,{base:['Walk',T*.9],handR:joint(h,'spine_03').add(V(-.05,.10,-.12)),hips:[0,-.12,-.12*back],bow:.1,...mood('shout')},{x,y,yaw:-.35});}
  key(s,0,at(X+4,Y+3,-3),V(X,s.floor(X,Y)+1,Y),20,0xa8c0ff,.7);const zz=s.floor(X,Y);
  cam(s,T,[[68.4,V(X-3.1,zz+1.35,Y-2.4),V(X+.4,zz+1.2,Y+1.4),38],[70.9,V(X-3.5,zz+1.25,Y-1.2),V(X+.1,zz+1.15,Y+.3),36],[72.2,V(X-3.7,zz+1.2,Y-.9),V(X,zz+1.05,Y-.5),34],[75.6,V(X-3.8,zz+1.3,Y-3.3),V(X,zz+1.1,Y-1.5),38]],{hand:.9,shake:pulse(T,hit,hit+.05,hit+.3,hit+.8)*2});},{fin:(s,T)=>({hole:[53,44.4+(T>72.6?-1.2:0),T>72.6?2.3:1.15],mist:.4})});
add('s17',75.6,78.3,(s,T,t)=>{const x0=59.2,y0=25.6,se=show(s,'se','seolo');s.place(se,x0,y0,-.9);const goal=at(41,33.5,-1.0),ax=at(41,33.5,4).sub(at(x0,y0,1.45)).normalize(),L=76.8;if(T<L)s.bow(se,ax,clamp((T-75.2)/1.3,0,1),null,{face:{mood:'focus'}});else s.bow(se,ax,1,T-L,{face:{mood:'focus'}});
  cam(s,T,[[75.6,at(60.7,23.9,1.75),at(46,32,1.6),33],[76.8,at(60.6,24.0,1.7),at(45,32.4,1.6),30],[78.3,at(60.5,24.2,1.8),at(44,34,1.0),32]],{hand:.6,shake:pulse(T,ROCK,ROCK+.1,ROCK+.5,78.6)*1.3});s.shots=[[L,41,33.5]];});
add('s18',78.3,81.0,(s,T,t)=>{const b=s.rock.where(rockT(T),0),z=s.host.height(56,43);cam(s,T,[[78.3,V(57,z+2.6,42),V(b.x,b.y+.6,b.z),46],[81.0,V(57.5,z+2.3,41.2),V(48,z-.2,48),43]],{hand:.8,shake:.9*(1-ss(t,.2,2.4))});key(s,0,V(58,z+7,38),V(48,z,46),160,0xa8c4ff,.7);});
add('s18b',81.0,83.4,(s,T,t)=>{ // 먼지. 숨을 고른다. 멎은 줄 알았다.
  const l=at(48,44,-2);const se=seolo(s,T,{base:['Idle',T*.6],bow:.10,head:l,...mood(t<1.5?'tired':'listen')},{x:59.2,y:25.6,yaw:-.5});hwi(s,T,{base:['Idle',T*.6],bow:.16,head:l,...mood('tired')},{x:57.9,y:24.5,yaw:-.25});
  const f=joint(se,'head');key(s,0,f.clone().add(V(-1.6,.8,2.2)),f,7,0xa8c0ff,.7);cam(s,T,[[81.0,f.clone().add(V(-.95,-.06,1.95)),f.clone().add(V(-.34,-.12,-.1)),31],[83.4,f.clone().add(V(-.85,-.06,1.8)),f.clone().add(V(-.32,-.12,-.1)),30]],{hand:.5,focus:f,aperture:.002});},{fin:()=>({mist:.4})});
add('s19',83.4,87.6,(s,T,t)=>{const b=s.rock.where(9,0),yy=b.z-7.5,z=s.host.height(b.x+1,yy);key(s,0,V(b.x+5,z+6,yy-2),V(b.x,z+.5,b.z),190,0xa8c4ff,.6);cam(s,T,[[83.4,V(b.x+6.2,s.host.height(b.x+6.2,yy+1.5)+1.7,yy+1.5),V(b.x+.05,b.y-.1,b.z-.05),28],[87.6,V(b.x+5.2,s.host.height(b.x+5.2,yy+1.7)+1.6,yy+1.7),V(b.x+.15,b.y-.4,b.z-.15),30]],{hand:.5});
  s.host.extra=T=>{for(let i=0;i<13;i++){const u=T-82.6-rnd(i,91)*1.6,x=b.x+(i-6)*.42+rnd(i,92)*.3,d=max(0,u)*1.35,y=b.z+1.5+rnd(i,96)-d;s.crowd.put([3,7,0,6,9,1,4,2,14,10,5,11,15][i],x,s.host.height(x,y)-.02,y,PI,{walk:d/1.3+rnd(i,93),stand:.2,k:d>0?1:0,nod:.12,tilt:(rnd(i,94)-.5)*.3,size:1,shade:rnd(i,95),body:1});}};},{fin:s=>{const b=s.rock.where(9,0);return {hole:[b.x,b.z-2,6.5],mist:.3};}});
// ==== 4 · 실의 벽 ============================================================
add('s20',87.6,91.0,(s,T,t)=>{const l=at(57,34,-1);const e=sodan(s,T,play([[0,{...P.sense,handL:[.10,1.02,.28],handR:[-.06,1.08,.26],gripL:.6,gripR:.6,fingersL:undefined,fingersR:undefined,head:[0,0,0]&&{pitch:.42},face:{mood:'sad'}}],[88.7,{...P.sense,handL:[.10,1.02,.28],handR:[-.06,1.08,.26],gripL:.9,gripR:.9,fingersL:undefined,fingersR:undefined,head:l,face:{mood:'resolve'}},.5],[89.6,P.gather,.55]],T),{x:57,y:25.2});
  child(s,T,{x:55.0,y:23.6,yaw:.45,look:joint(e,'head'),m:'fear',hide:.8});s.lead_=hand(e,'l');key(s,0,at(59,29,2.2),at(57,25,1.2),9,0xa8c0ff,.7);
  cam(s,T,[[87.6,at(57.9,27.5,1.35),at(56.9,25.1,1.28),30],[89.5,at(57.9,27.3,1.3),at(56.9,25.1,1.26),29],[91,at(58.2,27.8,.75),at(56.9,25.3,.7),36]],{hand:.5,focus:at(57,25.2,1.3),aperture:.0025});},{fin:s=>({lead:[s.lead_,s.lead_.clone().add(V(.06,-.75,.05)),{sag:0,loose:.4}]})});
const castPose=T=>play([[0,P.gather],[CAST+.1,P.cast,.55]],T);
add('s21',91.0,93.4,(s,T,t)=>{sodan(s,T,castPose(T-0),{});cam(s,T,[[91,at(57.3,28.9,.9),at(57,25,1.35),44],[93.4,at(57.2,30.6,1.1),at(57,25,1.6),48]],{hand:.6,shake:1.2});key(s,0,at(59,29.5,2.2),at(57,25,1.2),12,0xa8c0ff,.7);child(s,T,{x:56.3,y:22.9,yaw:.2,look:at(57,25,1.5),m:'fear',hide:1});},{fin:()=>({mist:.5,hole:[57,29,6]})});
add('s22',93.4,97.0,(s,T,t)=>{sodan(s,T,mix(castPose(T),{...P.hold,handL:[.52,1.28,.30],handR:[-.52,1.30,.28],fingersL:[.6,.2,.7],fingersR:[-.6,.2,.7],gripL:.9,gripR:.9},ss(T,PRESS-.3,PRESS+.6)),{y:25.2-.35*ss(T,PRESS,97)});child(s,T,{x:56.6,y:22.6,yaw:.1,look:at(57,25,1.5),m:'fear',hide:1});
  cam(s,T,[[93.4,at(57.3,18.6,3.0),at(57.6,40,1.5),52],[97,at(57.3,18.2,3.4),at(57.6,40,1.2),52]],{hand:.5,shake:2.2*pulse(T,PRESS,PRESS+.1,PRESS+.4,PRESS+1.3)});});
const wall=(T,dy=0)=>({...P.hold,hips:[0,-.24-.04*sin(T*2.3),-.22],handL:[.50,1.26,.34],handR:[-.50,1.28,.32],fingersL:[.7,.15,.6],fingersR:[-.7,.15,.6],poleL:[.3,-1,-.3],poleR:[-.3,-1,-.3],shake:.9,head:at(57,31,1.2)});
const drag=T=>25.0-.55*ss(T,PRESS,99)-.35*ss(T,99,104)-.45*ss(T,111,113);
add('s23',97.0,99.2,(s,T,t)=>{const w=wall(T),k=pulse(T,98.0,98.7,99.5,100.2);const e=sodan(s,T,play([[0,w],[98.2,{...w,head:{pitch:.42,yaw:.18},face:{mood:'pain'}},.5],[99.6,{...w,head:at(57,31,1.5),face:{mood:'strain'}},.6]],T),{y:drag(T)-.06*k});e.root.position.y-=.05*k;key(s,0,at(59.4,28.5,2.0),at(57,24.6,1.2),9,0xa8c0ff,.7);
  cam(s,T,[[97,at(58.0,27.0,1.35),at(56.95,24.4,1.42),30],[101,at(57.85,26.6,1.32),at(56.95,24.1,1.38),29]],{hand:.8,shake:.7,focus:joint(e,'head'),aperture:.002});},{fin:()=>({mist:.4,hole:[57.6,27,2.4]})});
add('s23b',99.2,101.0,(s,T,t)=>{const y=drag(T);sodan(s,T,wall(T),{y});const g=s.host.height(66,29);key(s,0,V(61,g+4.5,33),V(66.5,g+1,30),70,0xa8c4ff,.9);
  cam(s,T,[[99.2,V(62.6,g+1.75,23.9),V(66.6,g+1.45,30),34],[101,V(62.9,g+1.70,24.2),V(66.7,g+1.42,30),32]],{hand:.8,shake:.5,focus:V(66,g+1.3,29.4),aperture:.0012});},{fin:()=>({mist:.2})});
add('s24',101.0,105.4,(s,T,t)=>{sodan(s,T,wall(T),{y:drag(T)});child(s,T,{x:56.6,y:22.3,yaw:.1,look:at(57,25,1.5),m:'fear',hide:1});
  cam(s,T,[[101,at(59.5,12,7.5),at(58,56,-2.5),44],[105.4,at(59,4,18),at(58,68,-3.5),48]],{hand:.2});});
const crew=(s,T,k=1,solo=0)=>{const so=s.actors.entries.get('so'),hl=hand(so,'l'),hr=hand(so,'r'),lean=.12*sin(T*2.1+1);
  const g=(p,far,u)=>p.clone().lerp(far,u);const Lf=at(87,30.5,-3.5),Rf=at(27,30.5,-3.5);
  const y=drag(T);if(k>0){if(!solo)seolo(s,T,mix({base:['Run',T*1.6],...mood('shout')},{...A.haul,handL:g(hl,Lf,.072),handR:g(hl,Lf,.054),fingersL:[.7,.1,.6],fingersR:[.7,.1,.6],head:at(66,31,1),hips:[0,-.26+.03*lean,-.24]},k),{x:58.95,y:y+.10,yaw:.75});
    hwi(s,T,mix({base:['Run',T*1.6],...mood('shout')},{...A.haul,base:['Brace',.3],handL:g(hr,Rf,.054),handR:g(hr,Rf,.072),fingersL:[-.7,.1,.6],fingersR:[-.7,.1,.6],head:at(48,31,1),face:{mood:'strain'}},k),{x:55.05,y:y+.05,yaw:-.75});}
  dam(s,T,k>0?{...D.lean,head:at(50,34,0)}:{base:['Run',T*1.6]},{x:53.6,y:y-.3,yaw:-.1});};
add('s25',105.4,109.2,(s,T,t)=>{const e=sodan(s,T,wall(T),{y:drag(T)});crew(s,T,ss(t,.5,1.2));const r=1-ss(t,0,.7);if(r>0){s.place(s.actor('se','seolo'),58.75+r*1.6,drag(T)+.15-r*1.4,-.6);}
  key(s,0,at(59.4,29.0,2.2),at(57,24.6,1.2),16,0xa8c0ff,.8);cam(s,T,[[105.4,at(57.6,28.7,1.0),at(57,24.2,1.02),38],[109.2,at(57.4,28.0,1.05),at(57,24.2,1.0),37]],{hand:.8,shake:.6});},{fin:()=>({low:.80,both:1,mist:.3,hole:[57.3,28.4,2.8]})});
add('s25b',109.2,111.0,(s,T,t)=>{const y=drag(T),e=sodan(s,T,wall(T),{y});crew(s,T,1);const se=s.actors.entries.get('se'),f=joint(se,'head').add(V(0,.05,0)),h=[hand(se,'l'),hand(se,'r')];s.grip={from:hand(e,'l'),hands:h,to:at(87,30.5,2)};
  key(s,0,f.clone().add(V(2.2,.7,1.8)),f,6,0xa8c0ff,.7);cam(s,T,[[109.2,at(60.3,y+2.75,1.12),at(58.05,y,1.12),33],[111,at(60.1,y+2.6,1.12),at(58.05,y,1.10),32]],{hand:.8,shake:.8,focus:f,aperture:.002});},{fin:s=>({low:.84,both:1,mist:.2,hole:[58.6,26.4,2.6],grip:s.grip})});
add('s26',111.0,115.4,(s,T,t)=>{const e=sodan(s,T,mix(wall(T),{...wall(T),hips:[0,-.42,-.02],bow:.42,heelR:.10,footR:[-.16,-.42,-.2],face:{mood:'pain'}},ss(t,.3,1.4)),{y:drag(T)});crew(s,T,1);child(s,T,{x:56.7,y:22.0,yaw:.1,look:at(57,25,1.5),m:'fear',hide:1});
  cam(s,T,[[111,at(53.2,21.2,1.9),at(58.5,28.2,1.1),42],[115.4,at(53.6,21.0,1.7),at(58.2,27.6,1.0),42]],{hand:.9,shake:2.4*pulse(t,0,.1,.8,3)});key(s,0,at(52,20,3),at(57,25,1.2),8,0x8fa8e8,.7);},{fin:()=>({thin:.62})});
// ---- 알아봄
const lone=(s,T,o={})=>{const y=max(33.5+0,o.y??0),d=o.d??0;return mother(s,T,{x:57.7,y,yaw:PI,pose:mix({base:['Idle',T*.2],head:{pitch:.3,roll:.12},side:.05,face:{mood:'dead'}},stroll(d,{head:{pitch:.3,roll:.12},face:{mood:'dead'}}),o.k??0)});};
// 저녁에 감아 준 실이 아직 손목에 있다. 끝은 끊겨 있다.
const band=(s,m)=>{const w=joint(m,'hand_r'),f=dirBetween(joint(m,'lowerarm_r'),w),u=V(0,1,0),v=V().crossVectors(f,u).normalize();s.wrap=[];for(let i=0;i<40;i++){const a=i*.628;s.wrap.push(w.clone().add(V(-.022,.012,.038)).addScaledVector(f,i*.0007).addScaledVector(u,.027*cos(a)).addScaledVector(v,.030*sin(a)));}
  const p=s.wrap.at(-1),q=p.clone().add(V(-.03+.02*sin(s.time*1.7),-.17,.02+.015*sin(s.time*2.3)));s.torn=[p,q,{sag:-.01,width:1.3,loose:.12}];return w;};
const press=(s,T,o={})=>mother(s,T,{x:57.10,y:drag(T)+1.62,yaw:PI-.04,warm:0,pose:{base:['Idle',T*.2],bow:.12,hips:[0,0,.06],head:o.head??{pitch:.28,roll:.12},...(o.pole?{poleR:[-.8,-.6,0]}:{}),handR:o.handR??[-.24,1.08+.05*sin(T*1.1),.42+.05*sin(T*.9)],handL:o.handL??[.28,1.12+.05*sin(T*1.3+2),.40],fingersR:o.pole?[.35,-.05,1]:[.1,-.05,1],fingersL:[-.1,-.05,1],palmR:o.pole?[0,-1,.1]:[0,-1,.2],palmL:[0,-1,.2],gripR:o.pole?.12+.06*sin(T*2.2):.25+.25*sin(T*1.7),gripL:.25+.25*sin(T*1.5+2),face:{mood:o.m??'dead',target:o.target}}});
add('s27',115.4,119.0,(s,T,t)=>{const y=drag(T),e=sodan(s,T,{...wall(T),hips:[0,-.40,-.02],bow:.34,footR:[-.16,-.42,-.2],heelR:.1,head:at(57.1,26,1.3),face:{mood:t<1.6?'pain':'surprise'}},{y});crew(s,T,1);
  const m=press(s,T,{handL:[.20,.80,.10],handR:mix([-.20,.80,.12],[-.10,1.16,.40],ss(t,.9,2.6)),head:{pitch:.20,roll:.10}});band(s,m);
  const f=joint(m,'head');key(s,0,f.clone().add(V(-1.4,.7,-1.8)),f,4.5,0xa8c0ff,.6);cam(s,T,[[115.4,at(56.30,y+.62,1.50),f.clone().add(V(-.02,-.11,0)),40],[119,at(56.36,y+.74,1.47),f.clone().add(V(-.02,-.12,0)),40]],{hand:.5,focus:f,aperture:.003});},{fin:(s,T)=>({mist:.3,low:.3,both:1,hole:[57.1,26.1,1.0],wrap:s.wrap,lead:s.torn})});
add('s28',119.0,122.4,(s,T,t)=>{const y=drag(T);const m=press(s,T,{handR:mix([-.06,.98,.36],[-.05,1.09,.42],ss(t,.2,2.2)),handL:[.20,.80,.10],pole:1});const w=band(s,m);
  cam(s,T,[[119,w.clone().add(V(-.66,.30,-.36)),w.clone().add(V(-.05,-.03,.0)),25],[122.4,w.clone().add(V(-.58,.30,-.33)),w.clone().add(V(-.05,-.03,.0)),25]],{hand:.3,focus:w,aperture:.005});key(s,0,w.clone().add(V(-1.2,1.2,-1.2)),w,3.0,0xb8ccff,.6);},{fin:s=>({noWing:1,mist:.2,hole:[57.1,26.1,1.6],wrap:s.wrap,lead:s.torn})});
add('s29',122.4,125.2,(s,T,t)=>{const l=T<123.9?at(57.1,26,1.3):at(60,80,7);const e=sodan(s,T,{...wall(T),hips:[0,-.34,-.04],bow:.2,shake:.8,head:l,face:{mood:T<123.9?'sad':'resolve',target:l}},{y:drag(T)});crew(s,T,1);const f=joint(e,'head').add(V(0,.07,0));key(s,0,f.clone().add(V(1.9,.9,1.2)),f,5.5,0xa8c0ff,.6);
  cam(s,T,[[122.4,f.clone().add(V(.42,-.06,1.10)),f.clone().add(V(.02,-.005,0)),14.5],[125.2,f.clone().add(V(.36,-.05,.92)),f.clone().add(V(.02,.0,0)),14.5]],{hand:.5,focus:f,aperture:.004});},{fin:()=>({mist:.2,hole:[57.4,26.6,2.0]})});
add('s30',125.2,127.2,(s,T,t)=>{ // 소단의 눈길 → 끊긴 실 → 화살. 설오가 알아듣는다.
  const y=drag(T);const se=seolo(s,T,{base:['Idle',T*.2],hips:[0,-.30,0],footL:[.16,.24,.2],footR:[-.14,-.26,-.2],heelR:.08,bow:.20,head:t<1.3?at(56.9,y,1.35):t<2.7?at(57.65,y-.15,.95):at(60,80,7),handL:mix([.16,.66,.34],[.20,.74,.36],ss(t,1.2,2.0)),handR:mix([-.2,.6,.2],[.02,.72,.36],ss(t,.6,1.4)),gripL:.6,gripR:.6,face:{mood:t<1.3?'listen':'resolve'}},{x:57.86,y:y-.42,yaw:-.12});
  const e=sodan(s,T,{...wall(T),twist:.18,hips:[-.02,-.40,-.02],bow:.18,shake:.6,head:t<2.0?joint(se,'head').add(V(-.1,.02,.1)):at(57.1,27,1.4),lookW:.95,face:{mood:t<2?'worry':'resolve'}},{y});crew(s,T,1,1);
  const hR=hand(se,'r'),hL=hand(se,'l');s.effects.shaft(hR.clone().lerp(hL,.5).add(V(0,.01,.05)),V(.35,.12,1).normalize(),1);s.lead_=[at(57.18,y+.10,.80),hL];
  key(s,0,at(58.8,28.2,2),at(57.4,24,1.1),8,0xa8c0ff,.7);cam(s,T,[[125.2,at(57.9,y+2.35,1.18),at(57.50,y,1.02),36],[127.2,at(57.95,y+2.15,1.16),at(57.54,y,1.00),35]],{hand:.5,focus:at(57.4,y,1.2),aperture:.002});},{fin:s=>({low:.42,mist:.2,hole:[57.6,26,2.4],lead:[s.lead_[0],s.lead_[1],{sag:.06,width:1.2}]})});
add('s30b',127.2,129.4,(s,T,t)=>{ // 소단이 손목에 감아 주던 그 손짓으로, 화살에 감는다.
  const y=drag(T),c=t*4.4;const se=seolo(s,T,{base:['Idle',T*.2],hips:[0,-.30,0],footL:[.16,.24,.2],footR:[-.14,-.26,-.2],heelR:.08,bow:.16,head:t<1.5?at(57.86,y-.02,.9):at(60,80,7),handL:[.17,.98,.36],fingersL:[-.75,.1,.65],palmL:[-.2,1,.1],gripL:.75,handR:[.035+.03*cos(c),1.03+.035*sin(c),.37+.02*cos(c)],fingersR:[.75,.05,.6],palmR:[.1,-1,0],gripR:.6,face:{mood:'resolve'}},{x:57.86,y:y-.42,yaw:-.12});
  const hL=hand(se,'l'),hR=hand(se,'r'),d=V(.93,.12,.32),mid=hL.clone().add(V(0,.035,.03));d.normalize();s.effects.shaft(mid.clone().addScaledVector(d,.17),d,1);
  const p0=mid.clone().addScaledVector(d,-.045),u=V(0,1,0),v=V().crossVectors(d,u).normalize();s.wrap=[];const n=min(6,1.5+t*2.6);for(let i=0;i<n*10;i++){const a=i*.628;s.wrap.push(p0.clone().addScaledVector(d,-i*.0009).addScaledVector(u,.0085*cos(a)).addScaledVector(v,.0085*sin(a)));}s.lead_=[hR,s.wrap.at(-1)];
  key(s,0,mid.clone().add(V(-.9,1.1,1.0)),mid,2.6,0xb8ccff,.7);cam(s,T,[[127.2,mid.clone().add(V(-.34,.26,.74)),mid.clone().add(V(-.07,.03,-.03)),27],[129.4,mid.clone().add(V(-.28,.26,.66)),mid.clone().add(V(-.06,.05,-.03)),27]],{hand:.4,focus:mid,aperture:.004});},{fin:(s,T)=>({low:.42,mist:.1,hole:[57.6,26,3],lead:[s.lead_[0],s.lead_[1],{sag:.012,width:.5}],wrap:s.wrap})});
// ==== 5 · 한 발 ==============================================================
const aimAx=s=>{const a=arrowFrom(),b=flight(s,.02);return b.sub(a).normalize();};
const crewB=(s,T)=>{crew(s,T,1);const y=drag(T);};
const shooter=(s,T)=>{const se=show(s,'se','seolo');s.place(se,57.22,drag(T)-1.05,.03);if(T<LOOSE)s.bow(se,aimAx(s),clamp((T-129.0)/2.2,0,1),null,{face:{mood:'focus'}});else s.bow(se,aimAx(s),1,(T-LOOSE)*.34,{face:{mood:'focus'}});return se;};
const nock=se=>joint(se,'hand_r');
add('s31',129.4,131.6,(s,T,t)=>{const y=drag(T),e=sodan(s,T,{...wall(T),hips:[0,-.42,-.02],bow:.16,head:at(60,80,5)},{y});crew(s,T,1,1);const se=shooter(s,T);s.lead_=[at(57.1,y+.1,.8),nock(se)];
  cam(s,T,[[129.4,at(57.75,y-4.5,1.10),at(57.5,40,3.6),42],[131.6,at(57.6,y-4.0,1.05),at(57.5,40,4.2),40]],{hand:.5});},{fin:s=>({mist:.3,lead:[s.lead_[0],s.lead_[1],{sag:.12,width:1.0}]})});
add('s32',131.6,134.0,(s,T,t)=>{const y=drag(T);const se=shooter(s,T),f=joint(se,'head').add(V(0,.08,0));s.lead_=nock(se);key(s,0,f.clone().add(V(-1.0,.7,2)),f,3.6,0xb8ccff,.6);
  cam(s,T,[[131.6,f.clone().add(V(-.40,.02,.98)),f.clone().add(V(.02,-.02,.1)),29],[134,f.clone().add(V(-.36,.02,.84)),f.clone().add(V(.02,-.02,.1)),27]],{hand:.15,focus:f.clone().add(V(-.03,0,.08)),aperture:.0035});},{fin:(s,T)=>({mist:.1,noWing:1,hole:[57,26,3],lead:T<LOOSE?[at(57.1,drag(T)+.1,.8),s.lead_,{sag:.12,width:1.0}]:null})});
add('s33',134.0,139.2,(s,T,t)=>{const u=clamp((T-LOOSE)/(HIT-LOOSE),0,1),p=flight(s,u),q=flight(s,min(1,u+.004)),d=q.clone().sub(p).normalize();s.effects.shaft(p,d,2.6,T*9);
  const back=p.clone().addScaledVector(d,-3.4).add(V(1.2-.6*sin(t*.5),1.0+1.0*ss(t,.4,2),0));const ahead=p.clone().add(V(0,-7-4*ss(t,.3,1.6)+6*ss(t,3.2,4.8),30));cam(s,T,[[134,back,ahead,54]],{hand:.4,track:p,trackR:1.4});},{fin:()=>({mist:.25})});
add('s34',139.2,141.8,(s,T,t)=>{ // 껍질에 박힌다. 아무 일도 없다. 그리고 실이 닿은 자리부터.
  const e0=arrowTo(s),d=e0.clone().sub(flight(s,.985)).normalize(),e=e0.clone().addScaledVector(d,-1.7),u=clamp((T-LOOSE)/(HIT-LOOSE),0,1),p=T<HIT?flight(s,u*.985):e.clone(),q=T-HIT;if(q>0)p.add(V(0,.05*sin(q*42)*exp(-q*5),0));s.tip=p.clone().addScaledVector(d,-.9);s.effects.shaft(p.clone().addScaledVector(d,-.55),d.clone().add(V(0,q>0?.03*sin(q*42+1)*exp(-q*5):0,0)).normalize(),2.2,0);
  key(s,0,e.clone().add(V(-7,6,-5)),e,75,0xb4c4e8,.8);
  cam(s,T,[[139.2,e.clone().add(V(-4.2,.2,-4.6)),e.clone().add(V(.2,.1,-.5)),40],[141.8,e.clone().add(V(-3.8,.1,-4.3)),e.clone().add(V(.2,.15,-.4)),38]],{hand:.25,shake:pulse(T,HIT,HIT+.03,HIT+.08,HIT+.5)*2.2});},{closeTree:1,fin:s=>({mist:.2,tip:s.tip})});
add('s35',141.8,146.2,(s,T,t)=>{const z=s.floor(...TREE);cam(s,T,[[141.8,V(TREE[0]-13,z+3.5,TREE[1]-46),V(TREE[0],z+22,TREE[1]),52],[146.2,V(TREE[0]-10,z+3.0,TREE[1]-54),V(TREE[0],z+32,TREE[1]),56]],{hand:.3});},{closeTree:0,fin:()=>({mist:.4})});
add('s36',146.2,150.6,(s,T,t)=>{const u=ss(t,0,4.4);cam(s,T,[[146.2,V(76,16,196),V(62,-3,236),48],[148.4,V(72,13,132),V(61,-4,190),48],[150.6,V(66,24,62),V(60,-2,128),48]],{hand:.3,linear:1});},{fin:()=>({mist:.25})});
// ==== 6 · 놓는다 =============================================================
const openPose=T=>play([[0,wall(T)],[OPEN-1.6,{...wall(T),hips:[0,-.18,-.10],bow:.06,shake:.35,face:{mood:'sad'}},1.2],[OPEN-.15,P.let,.9]],T);
add('s37',150.6,154.95,(s,T,t)=>{const y=drag(T),e=sodan(s,T,{...openPose(T),head:at(57.1,26,1.4)},{y});crew(s,T,1-0);const m=press(s,T,{m:t<2?'dead':'sad',handR:mix([-.22,1.0,.36],[-.20,.80,.16],ss(t,.2,1.8)),handL:mix([.24,1.0,.34],[.20,.80,.16],ss(t,.5,2.2)),head:t<1.6?{pitch:.28,roll:.12}:joint(e,'head').add(V(0,.05,0))});const f=joint(e,'head').add(V(0,.03,0));
  key(s,0,f.clone().add(V(1.6,.8,2.4)),f,6*(1+ss(t,.2,1.2)),0xffc07a,.7);cam(s,T,[[150.6,f.clone().add(V(1.35,.02,2.15)),f.clone().add(V(-.06,-.16,0)),32],[155.6,f.clone().add(V(1.2,.02,1.95)),f.clone().add(V(-.06,-.18,0)),32]],{hand:.4,focus:f,aperture:.0025});},{fin:()=>({mist:.2,hole:[57.3,26.4,2.1]})});
add('s38',154.95,159.0,(s,T,t)=>{const y=drag(T),near=ss(t,.6,1.6);const e=sodan(s,T,{...P.let,head:t<3?at(57.1,y+.9,1.42):at(57.7,y+.6,.95),shake:.2,face:{mood:t<3?'sad':'warm'}},{y});seolo(s,T,{base:['Idle',T*.2],head:at(57,26,1.4),...mood('alert')},{x:56.0,y:y-1.7,yaw:.4});hwi(s,T,{base:['Brace',.1],head:at(57,26,1.4),...mood('alert')},{x:54.6,y:y-.9,yaw:.6});
  const ch=child(s,T,{x:57.95+.1*(1-ss(t,1.8,3)),y:y-.75+.95*ss(t,1.6,3.0),yaw:-.25,look:at(57.2,y+.95,1.35),m:t<2.6?'fear':'surprise',lift:.10*ss(t,2,3.2),hide:.4*(1-ss(t,1.8,3)),pose:{wind:pulse(t,3.4,4.1,5.2,6.4)}});const cheek=joint(ch,'head').add(V(-.06,.03,.12));
  mother(s,T,{x:57.18,y:y+1.62-.42*near,yaw:PI-.04-.55*ss(t,2.4,3.4),warm:.25+.45*ss(t,1.6,4),pose:{base:near<1?['Walk',near*.5]:['Idle',T*.2],bow:.02+.30*ss(t,2.9,4.1),hips:[0,0,0],head:t<2.6?joint(e,'head').add(V(0,.05,0)):joint(ch,'head'),handL:mix([.2,.82,.16],cheek,ss(t,3.0,4.3)),fingersL:[-.1,.1,1],palmL:[-1,0,0],gripL:.15,handR:[-.2,.82,.12],face:{mood:t<1.8?'sad':'warm',target:t<2.6?joint(e,'head'):joint(ch,'head')}}});
  key(s,0,at(60.2,27.8,2.4),at(57.3,24.6,1.1),12,0xffc07a,.8);cam(s,T,[[155.6,at(61.0,y+1.7,1.12),at(57.4,y+.45,1.0),33],[159.0,at(60.8,y+1.9,1.05),at(57.5,y+.5,.95),32]],{hand:.4,focus:at(57.3,y+.5,1.2),aperture:.0022});},{fin:()=>({mist:.2,thinE:.93,thin:.3,hole:[57.4,26.6,2.0]})});
add('s38b',159.0,161.4,(s,T,t)=>{const y=drag(T);
  const ch=child(s,T,{x:57.95,y:y+.25,yaw:-.1,look:at(57.5,y+1.05,1.30),m:'surprise',lift:.02,pose:{wind:0}}),cheek=joint(ch,'head').add(V(-.075,-.135,.07));
  const m=mother(s,T,{x:57.60,y:y+.60,yaw:PI-.78,warm:.7,pose:{base:['Idle',T*.2],bow:.44,hips:[0,-.40,0],head:joint(ch,'head').add(V(0,.05,0)),handL:mix(cheek.clone().add(V(-.10,-.06,.10)),cheek,ss(t,0,.7)),fingersL:[.55,-.25,.8],palmL:[-.2,-1,.1],gripL:.30,face:{mood:'warm',target:joint(ch,'head')}}});
  key(s,0,at(60.0,y+3.2,2.2),at(57.7,y+.6,1.0),9,0xffc07a,.7);cam(s,T,[[159.0,joint(ch,'head').add(V(1.45,.06,1.35)),joint(ch,'head').add(V(-.11,.17,.05)),21],[161.4,joint(ch,'head').add(V(1.35,.05,1.25)),joint(ch,'head').add(V(-.11,.17,.05)),20]],{hand:.4,focus:joint(ch,'head'),aperture:.003});},{fin:()=>({mist:.2,hole:[57.4,26.6,2.0]})});
add('s39',161.4,167.0,(s,T,t)=>{const d=max(0,t-1.2)*1.0,y=24.95+d;mother(s,T,{x:57.35+1.45*ss(t,.5,2.6),y,yaw:PI*(1-ss(t,.2,1.3)),warm:.75,pose:mix({base:['Idle',T*.2],...mood('warm')},stroll(d,{handR:[-.3,1.18,.25],fingersR:[0,.1,1]}),ss(t,.9,1.6))});
  child(s,T,{x:57.95,y:24.1,yaw:.0,look:at(58,40,.6),m:'sad',lift:.2,pose:{wind:0}});sodan(s,T,mix({...P.let,head:at(58,40,1)},{...P.after,head:at(58,40,1)},ss(t,1,3)),{y:drag(T)});seolo(s,T,{base:['Idle',T*.2],head:at(58,40,1),...mood('sad')},{x:59.6,y:23.9,yaw:-.1});hwi(s,T,{base:['Idle',T*.2],head:at(58,40,1),...mood('sad')},{x:54.6,y:23.7});dam(s,T,{base:['Idle',T*.2],head:at(58,40,1),...mood('sad')},{x:53.2,y:23.4});
  cam(s,T,[[161.4,at(56.3,19.8,1.55),at(57.6,34,1.2),36],[167,at(56.3,19.0,1.9),at(58,40,1.8),38]],{hand:.3});},{fin:()=>({mist:.6,hole:[57.3,27.4,2.0]})});
add('s40',167.0,171.4,(s,T,t)=>{sodan(s,T,{...P.after,head:at(60,80,10)},{y:drag(T)});child(s,T,{x:57.95,y:24.1,yaw:.0,look:at(60,80,8),m:'warm'});seolo(s,T,{base:['Idle',T*.2],head:at(60,80,8)},{x:59.6,y:23.9,yaw:-.1});hwi(s,T,{base:['Idle',T*.2]},{x:54.6,y:23.7});dam(s,T,{base:['Idle',T*.2]},{x:53.2,y:23.4});
  cam(s,T,[[167,at(57.2,20.6,2.6),at(58.4,62,-1),40],[170.2,at(57.2,28,8.5),at(59.5,100,-3),46],[172.4,at(57.4,37,11.5),at(60,120,-2),48]],{hand:.2});},{fin:()=>({mist:.3})});
add('s40b',171.4,174.0,(s,T,t)=>{const x=59,y=70,z=s.host.height(x,y);key(s,0,V(x+4,z+5,y+14),V(x-1,z+1,y+8),110,0xffc07a,.8);
  cam(s,T,[[171.4,V(x,z+2.5,y),V(x-.8,z+2.9,y+12),34],[174.0,V(x,z+2.6,y+.8),V(x-.8,z+3.7,y+12.8),34]],{hand:.5,focus:7,aperture:.0014});},{fin:()=>({mist:.15,clear:6.0,warm:.55})});
add('s40c',174.0,178.4,(s,T,t)=>{cam(s,T,[[174.0,V(60,Z+12,104),V(TREE[0]-1,Z+4,TREE[1]),50],[178.4,V(60,Z+15,116),V(TREE[0]-1,Z+9,TREE[1]),50]],{hand:.2});},{fin:()=>({mist:.3})});
// ==== 7 · 남은 것 ============================================================
add('s41',178.4,184.6,(s,T,t)=>{const e=sodan(s,T,play([[0,{...P.after,handR:[-.08,1.12,.30],handL:[.10,1.08,.28],fingersR:[.5,.2,.8],palmR:[0,1,-.2],gripL:.1,head:at(57.05,25.6,1.0),face:{mood:'tired'}}],[181.8,{...P.after,handR:[-.08,1.02,.28],handL:[.10,1.0,.26],fingersR:[.5,.2,.8],palmR:[0,1,-.2],head:at(57.05,25.6,1.0).lerp(at(56.62,25.3,1.18),ss(T,181.8,183.2)),face:{mood:'warm'}},1.2]],T),{y:drag(T)});
  const ch=child(s,T,{x:56.25,y:24.0,yaw:.35,look:T<181.4?at(58,50,2):joint(e,'head'),m:'tired',lamp:.9});seolo(s,T,{base:['Idle',T*.2],bow:.14,head:{pitch:.2},...mood('tired')},{x:58.7,y:23.6,yaw:-.3});hwi(s,T,{base:['Idle',T*.2],bow:.16,head:{pitch:.2},...mood('tired')},{x:54.6,y:23.2,yaw:.3});
  s.lead_=[hand(e,'r'),hand(e,'l')];key(s,0,at(59,28,2.2),at(57,24,1.2),7,0xffc890,.7);cam(s,T,[[178.4,at(57.5,27.4,1.30),at(56.8,24,1.16),31],[184.6,at(57.4,26.9,1.32),at(56.8,24,1.18),31]],{hand:.4,focus:at(56.9,24.1,1.2),aperture:.003});},{fin:s=>({none:1,noArrow:1,mist:.3,lead:[s.lead_[0],s.lead_[1],{sag:.10,width:2.4,heat:2,power:.12}]})});
add('s42',184.6,192.0,(s,T,t)=>{const p=at(57.5,26.9,1.177),tr=T>188.6?1:0;s.bell.hang(p,.017,.02*sin(t*2)*(1-ss(t,2.4,3.2))+.03*sin(t*57)*pulse(T,187.2,187.9,188.6,188.7),0);
  const back=PI,e=sodan(s,T,play([[0,{...P.after,head:at(56.62,25.7,1.18).lerp(at(57.25,26.6,1.30),ss(T,186.9,188.0))}],[189.2,{...P.sense,head:at(57,-30,4),lookW:1},.7]],T),{y:24.4,yaw:.1+2.3*ss(T,189.3,190.3)});child(s,T,{x:56.2,y:24.0,yaw:.3,look:T<189.1?joint(e,'head'):at(57,-30,3),m:T<189?'calm':'fear',lamp:T>188.6?.55:.95});
  cam(s,T,[[184.6,at(57.34,27.75,1.27),at(57.42,25.2,1.30),27],[192,at(57.36,27.68,1.27),at(57.44,25.2,1.31),26]],{hand:.1,focus:lerp(lerp(.84,3.4,ss(T,188.7,189.3)),.80,ss(T,190.3,191.0)),aperture:.007});key(s,0,at(59,28,2.2),at(57,24,1.2),6,0xffc890,.7);},{fin:()=>({none:1,noArrow:1,mist:.3,lead:[at(56.6,26.96,1.19),at(58.4,26.84,1.19),{sag:.012,width:.7}]})});
export const shots=Object.fromEntries(list);
export const EDIT=list.map(([id,x])=>[id,x.clock,x.length]);
