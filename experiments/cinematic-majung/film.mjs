// 〈마중〉 — 각본이자 촬영 대본. 한 컷은 시각 t(초)의 함수다.
import {THREE,V,clamp,lerp,smooth} from './stage.mjs';
import {buildLantern} from './effects.mjs';
const {sin,cos,PI,abs,max,min,floor,hypot,atan2}=Math,sat=x=>clamp(x,0,1);
const ease=(t,a,b)=>smooth(t,a,b),mixV=(a,b,k)=>a.clone().lerp(b,k);
const rnd=(i,k=0)=>{const v=sin(i*127.1+k*311.7)*43758.5453;return v-floor(v);};
// 사람이 든 카메라의 아주 작은 숨.
const hand=(t,k=.01,s=0)=>V(k*(sin(t*1.7+s)+.5*sin(t*3.1+s*2)),k*.8*(sin(t*1.3+s*3)+.4*sin(t*4.3)),k*.6*sin(t*1.1+s));
const yawTo=(x,y,tx,ty)=>atan2(tx-x,ty-y);
const MOON=0xa9c4ff,FIRE=0xffa450,SOUL=0xffd9a0;

function light(s,i,from,to,power,color=0xffffff,angle=.45){const l=s.spots[i];l.position.copy(from);l.target.position.copy(to);l.intensity=power;l.color.set(color);l.angle=angle;}
function show(s,id,kind){const e=s.actor(id,kind);e.root.visible=true;return e;}

// ---------------------------------------------------------------- 고갯길
const LAMPS={foot:[28.5,35.6],bridge:[1.6,8.6],yard:[-22.9,-.6],falls:[-1.9,-23.2],shelter:[25,-21.5],crest:[23.4,-41.2]};
const lamps=(s,lit)=>{const b=s.battleFor(s.seen);b.calm=true;b.honroMarkers=Object.keys(LAMPS).map(k=>({id:'lamp-'+k,type:'rest',collected:!!lit[k]}));};
const ROAD=[[15.6,15.9],[16.4,16.47],[18.18,17.72],[20.18,19.26],[21.82,20.74],[23.43,22.3],[25.01,23.96],[26.4,25.6],[27.84,27.52],[29.07,29.45],[30,31.5],[30.56,34.01],[30.84,36.64],[31.2,38.8],[32.2,41.4],[34,44.5],[36.5,48]];
const RUN=[0];for(let i=1;i<ROAD.length;i++)RUN.push(RUN[i-1]+hypot(ROAD[i][0]-ROAD[i-1][0],ROAD[i][1]-ROAD[i-1][1]));
const roadAt=d=>{d=clamp(d,0,RUN.at(-1)-.01);let i=1;while(RUN[i]<d)i++;const k=(d-RUN[i-1])/(RUN[i]-RUN[i-1]),a=ROAD[i-1],b=ROAD[i];return {x:lerp(a[0],b[0],k),y:lerp(a[1],b[1],k),yaw:yawTo(...a,...b)};};
function lantern(s){
  if(!s.paperLantern){s.paperLantern=buildLantern();s.world.add(s.paperLantern.root);}
  s.hideExtras=()=>{s.paperLantern.root.visible=false;s.knot&&(s.knot.root.visible=false);};
  s.paperLantern.root.visible=true;return s.paperLantern;
}
// 손에 든 초롱: 걸음에 맞춰 흔들리고, 안의 불이 실제로 길을 비춘다.
function carry(s,entry,t,level,{side='r',swing=.1}={}){
  const l=lantern(s),at=s.bone(entry,'hand_'+side);l.root.position.copy(at).add(V(0,-.05,0));
  l.root.rotation.set(swing*sin(t*4.3),entry.root.rotation.y,swing*.8*sin(t*3.6+1));flame(s,l,t,level);return l;
}
function flame(s,l,t,level){
  const f=level*(.92+.05*sin(t*11.3)+.04*sin(t*23.7+1));l.light(f);l.root.updateMatrixWorld(true);
  s.lamp.position.copy(l.root.localToWorld(l.flame.clone()));s.lamp.intensity=7*f;s.lamp.color.set(FIRE);
}
function elder(s,x,y,yaw,clip,phase,face,extra={}){const e=show(s,'elder','npc_cave_elder');s.place(e,x,y,yaw,extra);s.pose(e,clip,phase,{},{face});return e;}
// 몸 앞쪽 옆으로 초롱을 내민 손.
const hold=(s,e,side,{out=.30,fore=.30,up=.98,w=1}={})=>{const y=e.root.rotation.y,k=side==='r'?-1:1;s.reach(e,side,e.root.position.clone().add(V(cos(y)*out*k+sin(y)*fore,up,-sin(y)*out*k+cos(y)*fore)),w);};
const step=(d,stride)=>((d/stride)%1+1)%1;

// 길을 따라 흐르는 넋불.
function river(glow,s,t,{count=90,speed=1.6,head=0,from=0,bright=1,gap=.42}){
  for(let i=0;i<count;i++){
    const lane=(rnd(i,1)-.5)*2.3,h=.7+1.5*rnd(i,2),d0=head-from-i*gap-rnd(i,3)*1.2;
    for(let k=0;k<9;k++){
      const tt=t-k*.10,d=d0+speed*(.85+.3*rnd(i,4))*tt;if(d<0||d>RUN.at(-1)-.5)continue;const p=roadAt(d),q=roadAt(d+.5);
      const nx=-(q.y-p.y),ny=q.x-p.x,n=hypot(nx,ny)||1,w=lane+.25*sin(tt*1.1+i);
      const x=p.x+nx/n*w,y=p.y+ny/n*w,z=(s.groundMemo??=new Map()),key=(floor(x*2))+','+floor(y*2);let g=z.get(key);if(g===undefined){g=s.floor(x,y);z.set(key,g);}
      p.g=(roadZ(s,d));const f=1-k/9;
      glow.put(x,max(g+.3,p.g+h+.18*sin(tt*1.6+i*2.1)),y,(.62-.05*k)*(.7+.5*rnd(i,5)),1,.50,.15,.8*bright*f*f*(k?.30:1)*ease(d,0,2.5));
    }
  }
}
const zMemo=new Map();
function roadZ(s,d){const k=floor(d*2),f=d*2-k,z=i=>{let v=zMemo.get(i);if(v===undefined){const p=roadAt(i/2);v=s.floor(p.x,p.y);zMemo.set(i,v);}return v;};return lerp(z(k),z(k+1),f);}
function spirit(s,id,kind,x,y,yaw,clip,phase,glow,z,t=s.time){const e=show(s,id,kind);s.place(e,x,y,yaw,z!==undefined?{z}:{});s.pose(e,clip,phase);s.effects.spirit(e).set(glow,t);return e;}

// ---------------------------------------------------------------- 거울못
const LEVEL=12,TREE=V(56,LEVEL,38),KNOT=V(55.35,17.3,40.95),HERO=[56,53.2];
const RELEASED={coopHold:6,sodanWithdrawal:{announced:true}};
function yard(s,{release=null,t=0,slack=0}={}){
  s.film.minutes=1380;const b=s.battleFor(s.seen??{x:56,y:50,z:12});
  b.honroState=release!==null&&t>=release?RELEASED:{coopHold:0};
  cordMesh(s);
}
function cordMesh(s){
  if(s.cordPoints)return s.cordPoints;let m=null;s.world.traverse(o=>{if(o.name==='REBIRTH red cord')m=o;});if(!m)return [];
  const p=m.geometry.attributes.position,c=m.geometry.attributes._cord,out=[];
  for(let i=0;i<p.count;i+=5)if(abs(c.getZ(i)-.0058)<1e-4&&c.getX(i)>.04&&c.getX(i)<.93&&c.getW(i)<6.5){
    const v=V().fromBufferAttribute(p,i);if(hypot(v.x-56,v.z-38)<24)out.push(v);}
  return s.cordPoints=out;
}
// 줄마다 매인 넋. release 뒤에는 나무를 감아 오르며 풀려난다.
function souls(s,glow,time,t,{release=1e9,count=210,bright=1,near}={}){
  const pts=cordMesh(s);if(!pts.length)return;
  for(let i=0;i<count;i++){
    const p=pts[floor(rnd(i,7)*pts.length)],since=t-release-.15-1.8*rnd(i,8)-.05*hypot(p.x-KNOT.x,p.z-KNOT.z);
    const pulse=.6+.4*sin(time*(1.1+rnd(i,9))+i);
    if(since<0){const near=t>release?.4:0;glow.put(p.x,p.y-.10,p.z,.30+.12*rnd(i,5),1,.38+near,.16+near*.3,bright*.62*pulse);if(i%2)glow.put(p.x,p.y-.10,p.z,.95,1,.25,.10,bright*.10*pulse);continue;}
    for(let k=0;k<13;k++){
      const a=since-k*.085;if(a<0)break;
      const rx=p.x-56,rz=p.z-38,r0=hypot(rx,rz),turn=(.10+.12*rnd(i,3))*a*ease(a,0,3),r=r0+.5*sin(a*.9+i),an=atan2(rz,rx)+turn;
      const y=p.y+.32*a+.115*a*a*(.6+.8*rnd(i,4))+.25*sin(a*1.4+i*3);
      const f=1-k/13;
      glow.put(56+cos(an)*r,y,38+sin(an)*r,(k?.42-.02*k:.72)*(.75+.5*rnd(i,5)),1,.55,.19,bright*(k?.24*f*f:.85)*(1+1.5*(1-ease(a,0,.7)))*(1-ease(y,30,40)));
    }
  }
}
// 나무의 심장에 엉킨 매듭.
function knot(s,t,release=1e9){
  if(!s.knot){
    const root=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:0x5e0707,roughness:.95,emissive:0xff2a10,emissiveIntensity:.05}),cords=[];
    for(let i=0;i<74;i++){
      const a=V(rnd(i,1)-.5,rnd(i,2)-.5,rnd(i,3)-.5).normalize(),b=V(rnd(i,4)-.5,rnd(i,5)-.5,rnd(i,6)-.5).cross(a).normalize(),c=a.clone().cross(b),R=.17+.27*rnd(i,7),off=V(.22*(rnd(i,17)-.5),.30*(rnd(i,18)-.5),.16*(rnd(i,19)-.5));
      const pts=Array.from({length:26},(_,k)=>{const u=k/25*PI*(1.5+.5*rnd(i,8));return a.clone().multiplyScalar(cos(u)*R).addScaledVector(b,sin(u)*R*.92).addScaledVector(c,.12*sin(u*3+i)).add(off);});
      const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.0042+.0034*rnd(i,9),5),o=new THREE.Mesh(g,mat);o.castShadow=true;root.add(o);cords.push({o,dir:V(rnd(i,11)-.5,rnd(i,12)-.35,rnd(i,13)*.9).normalize(),spin:V(rnd(i,14)-.5,rnd(i,15)-.5,rnd(i,16)-.5).multiplyScalar(9)});
    }
    // 줄기와 가지로 뻗어 매달린 굵은 줄.
    const arms=[[-3.2,2.2,-1.2],[3.4,2.0,-1.0],[-1.2,3.2,-1.6],[1.5,3.1,-1.5],[-1.6,-1.6,-1.6],[1.7,-1.5,-1.6],[0,-2.6,-1.4],[-4.4,.9,-.2],[4.5,.8,-.1]].map((p,i)=>{const e=V(...p),m=e.clone().multiplyScalar(.5).add(V(0,-.12,0));const o=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(),m,e]),24,.0075,6),mat);root.add(o);return o;});
    root.position.copy(KNOT);root.scale.set(.86,1.18,.8);root.rotation.z=.25;s.world.add(root);s.knot={root,mat,cords,arms};lantern(s);s.paperLantern.root.visible=false;
  }
  const k=s.knot,a=t-release;k.root.visible=a<3.2;
  const beat=.5+.5*sin(s.time*3.4);k.mat.emissiveIntensity=a<0?.10+.22*beat*beat:.9*(1-ease(a,0,.8));
  for(const {o,dir,spin} of k.cords){const u=max(0,a);o.position.copy(dir).multiplyScalar(7.5*(1-Math.exp(-1.5*u))).add(V(0,-1.9*u*u,0));o.rotation.set(spin.x*u,spin.y*u,spin.z*u);const q=a<0?1+.03*beat:max(.02,1-a/1.5);o.scale.setScalar(q);}
  k.arms.forEach((o,i)=>{o.visible=a<.5;o.scale.setScalar(a<0?1:max(.01,1-a*2.2));});
}
// 물 위의 사슴. mode: 걷기 / 달리기.
function stag(s,x,y,yaw,clip,phase,{look=null,eyes=1,high=.4,acting='scene',lift=0,pitch=0,reach,breath}={}){
  const g=show(s,'lord','stag_lord');s.place(g,x,y,yaw,{z:LEVEL+.015+lift,scale:1.5});if(pitch){g.root.rotation.order='YXZ';g.root.rotation.x=pitch;g.root.updateMatrixWorld(true);}
  s.pose(g,clip,phase,reach?{reach}:{},{look,high,acting,breath});g.beast.light(eyes*(.92+.08*sin(s.time*7)));gaze(s,g,eyes);return g;
}
// 눈빛과 그 꼬리.
function gaze(s,g,k){(s.eyeTrail??=[]).unshift({t:s.time,at:s.eyes(g),k});s.eyeTrail.length=min(s.eyeTrail.length,12);}
function embers(s,g){(s.eyeTrail??[]).forEach((r,n)=>{if(!r||s.time-r.t>.5)return;const f=n?.16*(1-n/12)**2:1;for(const p of r.at){g.put(p.x,p.y,p.z,.07,1,.42,.10,1.4*f*r.k);g.put(p.x,p.y,p.z,.40,1,.22,.04,.38*f*r.k);}});}
const gallop=(d)=>{const p=step(d,2.3);return {phase:p,lift:.17*abs(sin(p*PI*2)),pitch:.075*sin(p*PI*4+.6)};};
function hero(s,x=HERO[0],y=HERO[1],yaw=PI,z){const e=show(s,'seolo','seolo');s.place(e,x,y,yaw,z!==undefined?{z}:{});return e;}
const resolve=(target,mix=[['resolve',.8]],focus=.7)=>({target,mood:{mix,focus}});

export const shots={
// ================================================================= 1. 등 켜는 노인
 A1:{map:'act1-01',length:6,cast:['npc_cave_elder'],at(s,t){
   s.film.mood=1.75;s.seen={x:23,y:-40,z:s.floor(23,-40)};lamps(s,{crest:false});
   const d=.58*(t+.5),x=26.0-d*.27,y=-42.7+d*.96;const e=elder(s,x,y,atan2(-.27,.96),'Walk',step(d,.851),{mood:{mix:[['tired',.6]]}});hold(s,e,'r',{up:.98+.02*sin(t*4.3)});carry(s,e,t,1);
   const h=s.floor(23.4,-41.2),k=ease(t,0,6);s.camera(V(lerp(28.2,27.4,k),h+lerp(1.9,1.75,k),lerp(-33.2,-34.2,k)).add(hand(t,.006)),V(23.6,h+1.55,-41.6),{fov:36,focus:9,aperture:.004});
   s.fade=ease(t,.4,2.8);
 }},
 A2:{map:'act1-01',length:4.6,cast:['npc_cave_elder'],at(s,t){
   s.film.mood=2;s.seen={x:28.5,y:35.6,z:2};lamps(s,{crest:1,shelter:1,falls:1,yard:1,bridge:1,foot:t>1.9});
   const h=s.floor(28.5,35.6),e=elder(s,29.42,35.28,yawTo(29.42,35.28,28.5,35.6),'Idle',(t/2.84+.2)%1,resolve(V(28.5,h+1.5,35.6),[['tired',.4],['focus',.4]]));
   s.reach(e,'r',V(28.80,h+1.46,35.42),ease(t,.3,1.4)*(1-ease(t,3,4.2)));hold(s,e,'l');carry(s,e,t,1,{side:'l',swing:.05});
   s.camera(V(lerp(31.7,31.2,ease(t,0,4.6)),h+1.45,38.3).add(hand(t,.006)),V(28.85,h+1.30,35.4),{fov:30,focus:3.6,aperture:.009});
   light(s,0,V(24,h+4,32),V(29,h+1.3,36),14,MOON,.4);
 }},
 A3:{map:'act1-01',length:3.7,cast:['npc_cave_elder'],at(s,t){
   s.film.mood=2;s.seen={x:28.5,y:35.6,z:2};lamps(s,{crest:1,shelter:1,falls:1,yard:1,bridge:1,foot:1});
   const h=s.floor(29.4,35.4),e=elder(s,29.5,35.2,yawTo(29.5,35.2,27.8,26),'Idle',(t/2.84+.5)%1,resolve(V(27.6,h+1.5,26),[['worry',.5],['sad',.35]],.5));lantern(s).root.visible=false;
   const a=s.bone(e,'head').add(V(0,.06,0));s.camera(V(27.95-.05*t,a.y-.02,33.0).add(hand(t,.004)),a.clone().add(V(-.10,-.05,0)),{fov:25,aperture:.013,focus:2.7});
   s.lamp.position.set(28.45,h+1.45,34.9);s.lamp.intensity=1.5;s.film.exposure=.9;light(s,1,V(33,h+3,38),a,20,MOON,.3);
 }},
 A4:{map:'act1-01',length:5,cast:['npc_cave_elder'],at(s,t){
   s.film.mood=2.1;s.seen={x:28.5,y:35.6,z:2};lamps(s,{crest:t<.8,shelter:t<.8,falls:t<.8,yard:t<1.0,bridge:t<1.9,foot:t<2.9});
   const h=s.floor(28.5,35.6),e=elder(s,30.0,35.0,yawTo(30,35,25,22),'Idle',(t/2.84)%1,{});const wind=ease(t,.7,1.4);hold(s,e,'r',{up:.98+.1*wind,out:.38});
   carry(s,e,t,1-ease(t,3.7,4.05)*(1+.0)+.25*ease(t,4.1,4.2)*(1-ease(t,4.25,4.5)),{swing:.05+.26*wind});
   s.camera(V(33.0,h+1.9,43.6).add(hand(t,.008+.012*wind)).add(V(-.35*ease(t,0,5),0,-1.1*ease(t,0,5))),V(26.6,h+2.2,30),{fov:36,focus:9,aperture:.003});
   s.film.exposure=1-.25*ease(t,2.9,4.6);
   s.effects.draws.length=0;s.effects.draws.push(g=>{for(let i=0;i<160;i++){const u=(rnd(i,1)*9+t*(5+5*rnd(i,2)))%16-1;g.put(18+u*1.05,h+.3+4*rnd(i,3)+.4*sin(t*3+i),24+u*1.2+6*(rnd(i,4)-.5),.022,.35,.40,.5,.35*wind);}});
 }},
 A5:{map:'act1-01',length:2.7,cast:['stag_lord'],at(s,t){
   s.film.mood=2.35;s.film.exposure=.5;s.seen={x:28,y:28,z:3};lamps(s,{});
   const x=27.0,y=24.2,h=s.floor(x,y),g=show(s,'lord','stag_lord');s.place(g,x,y,yawTo(x,y,30.6,34),{scale:1.5});
   s.pose(g,'Idle',(t/1.9)%1,{},{look:V(30,h+1.4,34),high:.5,acting:'scene'});const I=1.3*ease(t,.45,.62)*(1-(abs(t-1.55)<.05?1:0));g.beast.light(I);gaze(s,g,I);s.effects.draws.length=0;s.effects.draws.push(gl=>embers(s,gl));
   s.camera(V(29.6,s.floor(29.6,31)+1.35,31.4-.5*ease(t,0,2.7)).add(hand(t,.006)),V(27.05,h+1.95,24.3),{fov:24,focus:7,aperture:.008});
   light(s,0,V(23,h+7,15),V(x,h+1.6,y),70,MOON,.4);
 }},
 A6:{map:'act1-01',length:3.7,cast:['npc_cave_elder','seolo'],at(s,t){
   s.film.mood=2.4;s.film.exposure=.95;s.seen={x:28.5,y:35.6,z:2};lamps(s,{});
   const h=s.floor(29.2,35.2),e=elder(s,29.3,35.3,yawTo(29.3,35.3,31,36.5),'Kneel',(t/4)%1,{mood:{mix:[['grief',.8]],down:.4}});
   const l=lantern(s),lx=30.15,ly=36.1;l.root.position.set(lx,s.floor(lx,ly)+.10,ly);l.root.rotation.set(1.42,.5,.1);flame(s,l,t,0);
   const d=1.45*(t+.5),p=roadAt(RUN[13]-d+.8),q=roadAt(RUN[13]-d),a=hero(s,p.x+.35,p.y,yawTo(p.x,p.y,q.x,q.y));s.pose(a,'Walk',step(d,1.55),{},{face:resolve(null,[['resolve',.7]])});
   s.camera(V(28.6,s.floor(28.6,38.6)+.55,39.2).add(hand(t,.005)),V(30.1,h+.95,34.6),{fov:34,focus:4.4,aperture:.007});
   light(s,0,V(26,h+6,24),V(30.5,h+1,35),60,MOON,.45);light(s,1,V(26,h+2.2,40),V(30,h+.8,35.5),8,0x8fa8d8,.5);s.fade=1-ease(t,2.9,3.65);
 }},
// ================================================================= 2. 거울못
 B1:{map:'act1-10',length:5.4,cast:['seolo'],at(s,t){
   yard(s);knot(s,t);const d=.8*(t+.5),a=hero(s,53.2,63.2-d*.95,PI);s.pose(a,'Walk',step(d,1.55));const k=ease(t,-.4,5.4);
   s.camera(V(lerp(47.6,50.2,k),lerp(14.2,16.7,k),lerp(69.2,68.0,k)),V(lerp(55,55.6,k),lerp(16.4,15.2,k),42),{fov:45,focus:16,aperture:.001});
   s.effects.draws.length=0;s.effects.draws.push((g,T)=>souls(s,g,T,t));s.fade=ease(t,-.1,.5);s.film.fog=.8;
 }},
 B2:{map:'act1-10',length:3.5,cast:['seolo'],set(s){return {};},at(s,t,st){
   yard(s);knot(s,t);
   // 줄 하나를 눈앞에 둔다: 넋이 매인 자리.
   const pts=cordMesh(s);st.p??=pts.filter(p=>p.y<14.6&&p.y>13.2&&p.z>46&&p.z<55&&p.x>52&&p.x<66).sort((a,b)=>abs(a.x-57)+abs(a.y-13.7)-abs(b.x-57)-abs(b.y-13.7))[0]??V(56,13.6,50);
   const p=st.p,d=.7*(t+.5),a=hero(s,p.x+.75,p.z+5.4-d,PI);s.pose(a,'Walk',step(d,1.55),{},{face:resolve(p,[['sad',.5],['worry',.3]])});
   const pull=ease(t,1.5,2.4);s.camera(V(p.x-.18,p.y-.02,p.z-1.0).add(hand(t,.004)),V(p.x+.12,p.y-.07,p.z),{fov:30,focus:lerp(1.02,5.2,pull),aperture:.020});
   s.effects.draws.length=0;s.effects.draws.push((g,T)=>{souls(s,g,T,t,{bright:.8});const f=.75+.25*sin(T*5+sin(T*9));const q=V(p.x+.02*sin(T*13),p.y-.085+.008*sin(T*17),p.z);g.put(q.x,q.y,q.z,.20,1,.50,.22,f);g.put(q.x,q.y,q.z,.055,1,.9,.7,f);
     for(let i=0;i<16;i++){const u=(T*.6+rnd(i))%1,an=rnd(i,2)*6.28+T*2;g.put(q.x+cos(an)*.05*(1-u),q.y+.10*(u-.5),q.z+sin(an)*.05*(1-u),.012,1,.6,.3,.7*sin(PI*u));}});
   light(s,0,V(p.x-3,p.y+3,p.z+1),V(p.x+.5,p.y,p.z+4),26,MOON,.5);
 }},
 B3:{map:'act1-10',length:3.6,cast:['stag_lord'],at(s,t){
   yard(s);knot(s,t);const d=1.15*(t+.5),x=62.6-d*.80,y=40.2+d*.60;
   stag(s,x,y,yawTo(62.6,40.2,62.6-.8,40.8),'Walk',step(d,1.11),{look:t>1.5?V(56,13.6,53):null,eyes:1.6*ease(t,1.7,1.95)});
   if(floor(d/.55)!==floor((d-1.15*s.dt)/.55))ripple(s,x-.9,y+.7,.8);
   const k=ease(t,0,3.6);s.camera(V(lerp(55.2,55.8,k),12.62,lerp(51.2,50.0,k)),V(lerp(61,60.0,k),14.2,41.6),{fov:30,focus:11,aperture:.004});
   s.effects.draws.length=0;s.effects.draws.push((g,T)=>{embers(s,g);souls(s,g,T,t);});light(s,0,V(66,19,34),V(x,14,y),90,MOON,.4);light(s,1,V(56,17,41),V(x,13.8,y),26,0xff5a30,.5);
 }},
 B4:{map:'act1-10',length:1.8,cast:['seolo'],at(s,t){
   yard(s);knot(s,t);const a=hero(s);s.bow(a,V(.25,.02,-1).normalize(),.02+.36*ease(t,.5,1.8),null,resolve(V(58,14.3,44),[['focus',.6],['resolve',.5]],.9));
   const h=s.bone(a,'head');s.camera(V(57.0-.10*t,h.y+.0,51.35).add(hand(t,.005)),h.clone().add(V(.02,.02,0)),{fov:22,focus:1.95,aperture:.018});
   s.effects.draws.length=0;light(s,0,V(52,16,49),h,24,MOON,.35);light(s,1,V(60,14.5,57),h,30,0xff8a50,.35);
 }},
 B5:{map:'act1-10',length:2.6,cast:['stag_lord'],at(s,t){
   yard(s);knot(s,t);const x=59.4,y=43.4,g=stag(s,x,y,yawTo(x,y,56,53),'Idle',(t/1.7)%1,{look:V(56,13.6,53),eyes:1.8+.6*ease(t,.8,1.2)*(1-ease(t,1.9,2.5)),high:.6});if(t>.05&&g.beast.call<0)g.beast.bellow(s.time);
   const sh=.03*ease(t,.75,.95)*(1-ease(t,1.8,2.4));s.camera(V(55.35,12.95,45.4).add(V(sh*sin(t*61),sh*sin(t*53+1),0)),V(59.35,14.25,43.95),{fov:39-2.5*ease(t,.5,1.5),focus:4.4,aperture:.007});
   if(t>.8&&t<2&&floor(t*9)!==floor((t-s.dt)*9))ripple(s,x+1.5*sin(t*31),y+1+1.2*cos(t*17),.7);
   s.effects.draws.length=0;s.effects.draws.push((gl,T)=>{embers(s,gl);souls(s,gl,T,t);});light(s,0,V(65,18,38),V(x,14.3,y),80,MOON,.4);light(s,1,V(56,13.2,47.5),V(x,14,y),20,0xff6a3a,.45);
 }},
 B6:{map:'act1-10',length:2.7,cast:['stag_lord'],at(s,t){
   yard(s);knot(s,t);const v=6.2,d=v*(t+.5),x0=66.5,y0=38.4,dx=-.62,dy=.785,x=x0+dx*d*.62+2,y=y0+dy*d*.62;const G=gallop(d);
   stag(s,x,y,atan2(dx,dy),'Walk',G.phase,{look:V(56,13.6,53),eyes:2,lift:G.lift,pitch:G.pitch,reach:1.7});
   if(floor(d/1.15)!==floor((d-v*s.dt)/1.15)){ripple(s,x+dx*.8,y+dy*.8,1);(s.spray??=[]).push({x:x+dx*.9,y:y+dy*.9,t:s.time});}
   s.camera(V(x-5.6,12.55+.03*sin(t*19),y+1.9).add(hand(t*3,.02)),V(x-.55,13.75,y+.35),{fov:38,focus:5.6,aperture:.006});s.shutter=.8;s.track={x,y:13.6,z:y,r:2.1};
   s.effects.draws.length=0;s.effects.draws.push((g,T)=>{embers(s,g);souls(s,g,T,t);spray(s,g,T);});light(s,0,V(x+6,19,y-5),V(x,13.8,y),90,MOON,.4);light(s,1,V(x-4,13,y+4),V(x,13.8,y),16,0xff7a45,.6);
 }},
 B7:{map:'act1-10',length:2.7,cast:['seolo','stag_lord'],at(s,t){
   yard(s);knot(s,t);const v=3.0,d=v*(t+.5),x=58.7-d*.17,y=41.2+d*.62,G=gallop(d*1.6);stag(s,x,y,yawTo(58.7,41.2,56,53),'Walk',G.phase,{look:V(56,13.6,53),eyes:2.2,lift:G.lift,pitch:G.pitch,reach:1.7});
   if(floor(d/.6)!==floor((d-v*s.dt)/.6)){ripple(s,x,y+.9,1);(s.spray??=[]).push({x,y:y+1,t:s.time});}
   const a=hero(s),aim=V(x-HERO[0],14.0-13.2,y-HERO[1]).normalize();s.bow(a,aim,.30+.70*ease(t,-.2,1.7),null,resolve(V(x,14,y)));
   s.camera(V(55.05,13.72,56.0-.35*ease(t,0,2.7)).add(hand(t,.008)),V(57.0,13.42,46),{fov:37,focus:lerp(2.7,9,ease(t,1.2,2.2)),aperture:.006});
   s.effects.draws.length=0;s.effects.draws.push((g,T)=>{embers(s,g);souls(s,g,T,t);spray(s,g,T);});light(s,0,V(51,17,50),V(56,13.2,53),26,MOON,.4);light(s,1,V(61,14.5,49),V(56,13.3,53),14,0xff8a50,.4);
 }},
 B8:{map:'act1-10',length:2.7,cast:['seolo'],at(s,t){
   yard(s);knot(s,t);const a=hero(s),k=ease(t,.55,1.75),low=V(.12,.02,-1).normalize(),up=KNOT.clone().sub(V(56,13.25,53.2)).normalize();up.y+=.02;const aim=mixV(low,up,k).normalize();
   s.bow(a,aim,1,null,resolve(mixV(V(57,13.8,46),KNOT,ease(t,.35,1.1)),[['resolve',.9]],.9));
   const h=s.bone(a,'head');s.camera(V(57.75-.12*t,h.y-.02+.03*k,51.75).add(hand(t,.004)),h.clone().add(V(-.05,.06,-.28)),{fov:29,focus:2.15,aperture:.014});
   s.effects.draws.length=0;light(s,0,V(52,16,50),h,22,MOON,.4);light(s,1,V(60,14.6,56),h,26,0xff8a50,.4);
 }},
 B9:{map:'act1-10',length:2.5,cast:['stag_lord'],at(s,t){
   yard(s);knot(s,t);const v=2.4,d=v*(t+.5),x=57.6-d*.10,y=43.6+d*.92,G=gallop(d*1.15);stag(s,x,y,yawTo(57.6,42.4,56.6,51),'Walk',G.phase,{look:V(56.3,13.5,53),eyes:2.4,lift:G.lift,pitch:G.pitch,reach:1.7});
   if(floor(d/.55)!==floor((d-v*s.dt)/.55)){ripple(s,x,y+1,1);(s.spray??=[]).push({x,y:y+1.1,t:s.time});}
   s.camera(V(56.3,12.72,53.0).add(hand(t*3,.018)),V(x-.1,14.15,y),{fov:33,focus:max(1.2,hypot(x-56.3,y+1-53)),aperture:.009});s.shutter=.8;
   s.effects.draws.length=0;s.effects.draws.push((g,T)=>{embers(s,g);souls(s,g,T,t);spray(s,g,T);});light(s,0,V(63,19,38),V(x,14,y),90,MOON,.4);light(s,1,V(55,13,53),V(x,14,y),10,0xff7a45,.5);
 }},
 B10:{map:'act1-10',length:1.2,cast:['seolo'],at(s,t){
   yard(s);knot(s,t);const a=hero(s),up=KNOT.clone().sub(V(56,13.25,53.2)).normalize(),L=1.0,loose=t<L?null:(t-L)*.35;
   s.bow(a,up,1,loose,resolve(KNOT,[['resolve',1]],1));const h=s.bone(a,'head');
   s.camera(V(54.62,h.y-.02,51.95).add(hand(t,.002)),h.clone().add(V(.02,.02,-.16)),{fov:25-1.5*t,focus:1.75,aperture:.016});
   s.effects.draws.length=0;light(s,0,V(52,16.4,51),h,26,MOON,.4);light(s,1,V(59,15,50),h,16,0xffb070,.4);
 }},
// ================================================================= 3. 화살
 C1:{map:'act1-10',length:1.65,cast:['seolo','stag_lord'],at(s,t){
   yard(s);knot(s,t);const from=V(56,13.55,52.2),k=(t+.25)/3.55,p=flight(from,k),q=flight(from,k+.01),dir=q.clone().sub(p).normalize();
   s.effects.shaft(p,dir,1.25,t*5);const a=hero(s);s.bow(a,dir,1,.10+t*.10,resolve(KNOT));
   const y=48.4+.35*t;stag(s,57.05,y,yawTo(57.05,y,56.2,53),'Walk',step(t*.55+.3,2.3),{look:V(56,13.4,53),eyes:2.4,lift:.08,reach:1.7,pitch:-.04});
   s.camera(p.clone().add(V(-1.15+.25*t,.06,1.0-.5*t)),p.clone().add(V(.05,.03,-.45)),{fov:38,focus:1.35,aperture:.010});s.shutter=.9;s.track={x:p.x,y:p.y,z:p.z,r:.75};
   s.effects.draws.length=0;s.effects.draws.push((g,T)=>{souls(s,g,T*.3,t);wake(g,from,k);});light(s,0,V(52,18,44),p,40,MOON,.5);light(s,1,V(60,14,52),p,22,0xffb070,.6);
 }},
 C2:{map:'act1-10',length:1.75,cast:['seolo'],at(s,t){
   yard(s);knot(s,t);const from=V(56,13.55,52.2),k=lerp(.535,1,Math.pow(sat(t/1.75),1.25)),p=flight(from,k),q=flight(from,k-.01),dir=p.clone().sub(q).normalize();
   s.effects.shaft(p,dir,1.25,t*6);s.camera(p.clone().add(V(-.34+.10*t,.12,1.05-.12*t)),p.clone().add(V(0,.05,-1.2)),{fov:44-6*t,focus:lerp(1.3,2.6,sat(t/1.75)),aperture:.007});s.shutter=.9;s.track={x:p.x,y:p.y,z:p.z,r:.75};
   s.effects.draws.length=0;s.effects.draws.push((g,T)=>{souls(s,g,T*.3,t,{bright:1.2});wake(g,from,k);const f=.5+.5*sin(T*6);g.put(KNOT.x,KNOT.y,KNOT.z,1.6,1,.30,.12,.55+.3*f);});
   light(s,0,V(53,21,47),KNOT,60,MOON,.5);light(s,1,p.clone().add(V(0,.6,2.5)),KNOT,18,0xffb070,.5);
 }},
// ================================================================= 4. 풀림
 D1:{map:'act1-10',length:2.7,cast:['seolo'],at(s,t){
   yard(s,{release:0,t});knot(s,t,0);cut(s,t,0);s.effects.fall(t);
   s.flash=.75*Math.exp(-max(0,t)*5)*(t>=0?1:0);const k=1-Math.exp(-max(0,t)*2.2),sh=.10*Math.exp(-max(0,t)*3);
   s.camera(V(54.7-.9*k,16.3-.9*k,46.0+9.5*k).add(V(sh*sin(t*71),sh*sin(t*59),0)),V(55.6,17.5,40.5),{fov:46,focus:6,aperture:.003});
   s.effects.draws.length=0;s.effects.draws.push((g,T)=>{souls(s,g,T,t,{release:0,bright:1.3,count:320});burst(g,t);});
   light(s,0,KNOT.clone().add(V(0,.3,4)),V(56,16.5,38),130*Math.exp(-max(0,t)*1.1),0xffc070,1.1);light(s,1,V(52,20,46),KNOT,30,MOON,.6);
 }},
 D2:{map:'act1-10',length:6.2,lead:3.2,cast:['seolo','stag_lord'],at(s,t){
   const T0=-2.7;yard(s,{release:T0,t});knot(s,t,T0);cut(s,t,T0);s.effects.fall(t-T0);const a=hero(s);s.bow(a,KNOT.clone().sub(V(56,13.2,53.2)).normalize(),1,max(0,t+2.4)*.5,resolve(KNOT));
   stag(s,56.75,50.2,yawTo(56.75,50.2,56.1,53),'Idle',(s.time/1.9)%1,{look:V(56,13.4,53),eyes:1.2*(1-ease(t,0,4))});
   const k=ease(t,-.5,6.4);s.camera(V(lerp(57.7,58.8,k),lerp(13.1,15.7,k),lerp(58.8,65.4,k)),V(56.0,lerp(15.0,16.6,k),42),{fov:lerp(44,48,k),focus:14,aperture:.0015});
   s.effects.draws.length=0;s.effects.draws.push((g,T)=>souls(s,g,T,t,{release:T0,count:300,bright:1.05}));s.film.exposure=1.1;light(s,0,V(56,20,46),V(56,14,40),60*ease(t,-3,-1),0xffcf90,1.1);
 }},
 D3:{map:'act1-10',length:3.6,lead:8,cast:['seolo','stag_lord'],at(s,t){
   const T0=-8.9;yard(s,{release:T0,t});knot(s,t,T0);cut(s,t,T0);s.effects.fall(t-T0,.6);const a=hero(s);s.pose(a,'Idle',(s.time/2)%1,{},{face:resolve(V(56.3,13.5,51),[['sad',.35],['warm',.35]],.5)});
   const g=stag(s,56.25,50.35,yawTo(56.25,50.35,56,53),'Idle',(s.time/2.4)%1,{look:V(56,13.4-.9*ease(t,1,2.6),53),eyes:1.5*(1-ease(t,.3,1.6)),high:.3});
   if(t>-1)s.turnBone(g,'head',V(1,0,0),.55*ease(t,1.1,2.8));
   const k=ease(t,0,3.6);s.camera(V(lerp(52.2,52.5,k),13.15,lerp(50.9,51.3,k)).add(hand(t,.004)),V(56.1,13.72,51.75),{fov:39,focus:3.9,aperture:.009});
   const m=g.beast.head.getWorldPosition(V()).add(V(0,.05,.25));s.effects.draws.length=0;s.effects.draws.push((gl,T)=>{souls(s,gl,T,t,{release:T0,count:240});embers(s,gl);for(let i=0;i<46;i++){const u=t-.5-2*rnd(i,1);if(u<0)continue;gl.put(m.x+.5*(rnd(i,2)-.5)+.18*sin(u*2+i)*u,m.y+.36*(rnd(i,3)-.3)+.45*u,m.z+.6*(rnd(i,4)-.5)+.15*cos(u*1.7+i)*u,.09+.08*rnd(i,5),1,.42,.12,.75*(1-ease(u,1.2,3)));}});
   light(s,0,V(51,17,48),V(56,13.4,51.8),30,0xffd9a8,.4);light(s,1,V(60,15.5,54),V(56,13.4,51.8),34,MOON,.4);
 }},
 D4:{map:'act1-10',length:4,lead:9,cast:['seolo','npc_child','npc_townsman','npc_townswoman','npc_okbun','npc_mansu','npc_porter'],at(s,t){
   const T0=-12.5;yard(s,{release:T0,t});knot(s,t,T0);cut(s,t,T0);s.effects.fall(t-T0,.38);s.film.exposure=1.08;
   const a=hero(s,56.9,55.2,yawTo(56.9,55.2,57,48));s.pose(a,'Idle',(s.time/2)%1,{},{face:resolve(V(58,13.2,49),[['sad',.5],['warm',.4]])});
   walkers(s,t);const k=ease(t,-.3,4);s.camera(V(lerp(54.9,55.5,k),13.62,lerp(58.4,57.9,k)).add(hand(t,.004)),V(57.6,13.55,48),{fov:35,focus:lerp(3.2,8.5,ease(t,.4,1.6)),aperture:.006});
   s.effects.draws.length=0;s.effects.draws.push((g,T)=>souls(s,g,T,t,{release:T0+1,count:260}));light(s,0,V(60,16,49),V(57,13.4,55),26,0xffd9a0,.4);
 }},
 D5:{map:'act1-01',length:4.9,cast:['stag_lord'],at(s,t){
   s.film.mood=2.2;s.seen={x:28.5,y:35.6,z:2};lamps(s,{crest:1,shelter:t>-.3,falls:1,yard:t>-.2,bridge:t>.6,foot:0});
   const d=2.2*(t+.5)+3.5,p=roadAt(d+4),q=roadAt(d+4.6),g=show(s,'lord','stag_lord');s.place(g,p.x,p.y,yawTo(p.x,p.y,q.x,q.y),{scale:1.5});s.pose(g,'Walk',step(d,1.6),{},{look:null});g.beast.light(0);
   const k=ease(t,-.2,4.9);s.camera(V(lerp(33.6,33.0,k),lerp(4.6,3.7,k),lerp(38.4,40.6,k)),V(lerp(24,26.4,k),lerp(4.8,3.4,k),lerp(22,28,k)),{fov:38,focus:18,aperture:.0015});
   s.effects.draws.length=0;s.effects.draws.push(gl=>river(gl,s,t,{count:190,speed:2.1,head:7,gap:.10,bright:1.15}));
   light(s,0,V(p.x+.5,8,p.y+1),V(p.x,3.5,p.y),40,SOUL,.7);
 }},
// ================================================================= 5. 배웅
 E1:{map:'act1-01',length:5.3,cast:['npc_cave_elder'],at(s,t){
   s.film.mood=2.2;s.seen={x:28.5,y:35.6,z:2};lamps(s,{crest:1,shelter:1,falls:1,yard:1,bridge:1,foot:t>2.3});
   const h=s.floor(29.3,35.4),up=ease(t,2.9,4.1),warm=ease(t,.3,3.2),e=elder(s,29.75,34.45,yawTo(29.75,34.45,30.5,32),'Kneel',(t/4)%1,resolve(V(30.4,h+1.0+.4*up,32),[['grief',.8*(1-up)],['surprise',.5*up],['worry',.3*up]],.4));
   s.turnBone(e,'head',V(cos(e.root.rotation.y),0,-sin(e.root.rotation.y)),.40-.72*up);
   const l=lantern(s);l.root.position.set(30.5,s.floor(30.5,34.7)+.10,34.7);l.root.rotation.set(1.42,.5,.1);flame(s,l,t,ease(t,3.3,3.7)*.9);
   const a=s.bone(e,'head');s.camera(V(lerp(31.9,31.55,ease(t,0,5.3)),h+.92,lerp(32.0,32.3,ease(t,0,5.3))).add(hand(t,.004)),a.clone().add(V(-.12,-.06,-.02)),{fov:29,focus:a.distanceTo(V(31.7,h+.92,32.15)),aperture:.010});
   light(s,0,V(31,h+1.8,30.6),a,22*warm,0xffc27a,.5);light(s,1,V(33,h+4,38),a,10,MOON,.4);
   s.effects.draws.length=0;s.effects.draws.push(gl=>{for(let i=0;i<26;i++){const u=t*.5+rnd(i)*4-.6;gl.put(27.5+3*rnd(i,1)+.25*sin(u*2+i),h+.3+1.6*rnd(i,2)+.15*sin(u*3+i),31.6+5*rnd(i,3)+u*.35,.16,1,.7,.36,.5*warm*(.5+.5*sin(u*2+i)));}});
 }},
 E2:{map:'act1-01',length:4.6,cast:['npc_cave_elder','npc_child'],at(s,t){
   s.film.mood=2.2;s.seen={x:28.5,y:35.6,z:2};lamps(s,{crest:1,shelter:1,falls:1,yard:1,bridge:1,foot:1});
   const ex=29.75,ey=34.45,cx=30.35,cy0=31.5,go=1.5*ease(t,-.5,2.3),cy=cy0+go,h=s.floor(ex,ey),e=elder(s,ex,ey,yawTo(ex,ey,cx,33),'Kneel',(t/4)%1,resolve(V(cx,h+1.05,cy),[['warm',.55*ease(t,1,3)],['grief',.6*(1-.6*ease(t,1,3))]],.4));
   const c=spirit(s,'child','npc_child',cx,cy,yawTo(cx,cy,ex,ey),go<1.49?'Walk':'Idle',go<1.49?step(go,.5635):(t/3.6)%1,.1+1.35+.12*sin(t*3));
   s.turnBone(e,'head',V(cos(e.root.rotation.y),0,-sin(e.root.rotation.y)),-.30*ease(t,-.3,.9));s.reach(e,'r',V(lerp(ex,cx,.6),h+.80,lerp(ey,cy,.5)),ease(t,1.8,3.3));s.film.exposure=.86;
   const k=ease(t,0,4.6);s.camera(V(lerp(33.5,33.25,k),h+1.0,lerp(35.5,35.3,k)).add(hand(t,.004)),V(30.05,h+.88,33.6),{fov:27,focus:3.6,aperture:.008});
   light(s,0,V(cx+.1,h+1.6,cy-.3),V(ex,h+.8,ey),26,0xffc98a,1.15);light(s,1,V(26,h+5,30),V(ex,h+.8,ey),16,MOON,.4);
   s.effects.draws.length=0;s.effects.draws.push(gl=>{river(gl,s,t,{count:30,speed:.55,head:15,gap:.4,bright:.6});for(let i=0;i<30;i++){const u=(t*.35+rnd(i))%1;gl.put(cx+.35*(rnd(i,1)-.5),h+.1+1.5*u,cy+.35*(rnd(i,2)-.5),.05,1,.75,.42,.6*sin(PI*u));}});
 }},
 E3:{map:'act1-01',length:6.6,cast:['npc_cave_elder','npc_child','npc_townsman','npc_townswoman','npc_okbun','npc_mansu','stag_lord','seolo'],at(s,t){
   s.film.mood=2.5;s.seen={x:28.5,y:35.6,z:2};lamps(s,{crest:1,shelter:1,falls:1,yard:1,bridge:1,foot:1});
   const ex=29.3,ey=37.2,h=s.floor(ex,ey),e=elder(s,ex,ey,yawTo(ex,ey,33,42),'Idle',(t/2.84)%1,resolve(V(33,h+1.2,42),[['warm',.6],['sad',.3]]));
   hold(s,e,'r',{out:.34,fore:.26,up:lerp(1.05,1.72,ease(t,.3,2.2))});carry(s,e,t,1.1,{swing:.05});light(s,1,V(ex+2.2,h+2.2,ey+3.4),V(ex,h+1.1,ey),12,0xffb878,.4);
   [['child','npc_child',.62,.5635,18.4,.35],['w1','npc_townswoman',.62,.926,16.7,-.55],['w2','npc_townsman',.62,1.1286,15.4,.4],['w3','npc_okbun',.62,.9212,13.9,-.4],['w4','npc_mansu',.62,1.14,12.5,.3]].forEach(([id,kind,v,st,d0,lane],i)=>{
     const d=d0+3.2+v*(t+.5),p=roadAt(d),q=roadAt(d+.6),yaw=yawTo(p.x,p.y,q.x,q.y);const c=spirit(s,id,kind,p.x+cos(yaw)*lane,p.y-sin(yaw)*lane,yaw,'Walk',step(v*(t+.5)+i*.37,st),.8);
     if(!i)s.turnBone(c,'head',V(0,1,0),-1.0*ease(t,1.0,2.2)*(1-ease(t,3.6,4.8)));});
   const k=ease(t,0,6.6);s.camera(V(lerp(33.0,35.2,k),h+lerp(1.35,3.6,k),lerp(42.0,46.4,k)),V(lerp(29.6,28.2,k),h+lerp(1.25,2.2,k),33),{fov:lerp(33,38,k),focus:lerp(6,11,k),aperture:.004});
   light(s,0,V(26,h+7,28),V(30,h+1,36),30,MOON,.5);
   s.effects.draws.length=0;s.effects.draws.push(gl=>river(gl,s,t,{count:70,speed:.75,head:19,gap:.26,bright:.75}));s.fade=1-ease(t,5.5,6.55);
 }},
};
// 화살의 길: 사슴의 뿔 위를 스쳐 매듭으로.
function flight(from,k){const p=mixV(from,KNOT,k);p.y+=.75*k*(1-k)*1.6;p.x+=.12*sin(PI*k);return p;}
function wake(g,from,k){for(let i=0;i<320;i++){const u=k-.043-i*.0004;if(u<0)break;const p=flight(from,u),f=1-i/320;g.put(p.x+.003*sin(i*.17),p.y+.003*cos(i*.21),p.z,.05*(.5+f),1,.60,.25,.16*f*f);}const tip=flight(from,min(1,k+.045));g.put(tip.x,tip.y,tip.z,.22,1,.6,.25,.45);}
function burst(g,t){if(t<0)return;for(let i=0;i<900;i++){const d=V(rnd(i,1)-.5,rnd(i,2)-.45,rnd(i,3)-.4).normalize(),v=2+11*rnd(i,4)**2,u=(1-Math.exp(-1.7*t))/1.7,f=1-ease(t,.4+1.6*rnd(i,5),1+1.7*rnd(i,5));g.put(KNOT.x+d.x*v*u,KNOT.y+d.y*v*u-.45*t*t,KNOT.z+d.z*v*u,.05+.07*rnd(i,6),1,.55+.3*rnd(i,7),.25,f*1.1);}
  const r=16*(1-Math.exp(-1.6*t)),f=Math.exp(-2.6*t);for(let i=0;i<260;i++){const a=i/260*6.2832;g.put(KNOT.x+cos(a)*r,KNOT.y-.4+.25*sin(a*7),KNOT.z+sin(a)*r,.30,1,.75,.45,.35*f);}g.put(KNOT.x,KNOT.y,KNOT.z,7*(1-.4*f),1,.75,.42,1.2*Math.exp(-t*2.2));}
function ripple(s,x,y,k){s.ripple(x,y,k);}
function spray(s,g,T){for(const [n,p] of (s.spray??[]).entries()){const a=T-p.t;if(a<0||a>.9)continue;for(let i=0;i<46;i++){const an=rnd(i+n*50,1)*6.2832,v=.5+1.9*rnd(i+n*50,2),up=1.6+3.0*rnd(i+n*50,3);const z=LEVEL+up*a-4.9*a*a;if(z<LEVEL)continue;g.put(p.x+cos(an)*v*a,z,p.y+sin(an)*v*a,.035+.03*rnd(i,4),.55,.68,.95,.6*(1-a/.9));}}}
// 줄이 나무 쪽으로 감겨 사라진다.
function cut(s,t,T0){s.cords?.(sat((t-T0-.05)/1.1));}
function walkers(s,t){
  [['w1','npc_townswoman',.926],['w2','npc_townsman',1.1286],['child','npc_child',.5635],['w3','npc_okbun',.9212],['w4','npc_mansu',1.14],['w5','npc_porter',.9062],['w6','npc_townswoman',.926],['w7','npc_townsman',1.1286]].forEach(([id,kind,st],i)=>{
    const v=.62,d=v*(t+.5),lane=[0,.9,.35,-.8,1.6,.2,-1.7,2.4][i],back=[0,1.1,2.0,2.6,3.2,4.3,4.6,5.4][i],x=59.6-back*.95+d*.95,y=48.6-lane*.9+d*.12-back*.05;
    spirit(s,id,kind,x,y,1.45,'Walk',step(d+i*.31,st),.85*ease(t,-1.6+i*.22,.2+i*.25),LEVEL+.01);
    if(floor((d+i*.13)/.45)!==floor((d+i*.13-v*s.dt)/.45))ripple(s,x+.2,y,.35);});
}
