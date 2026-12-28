// 35장 대숲의 옛길 · bamboo that no longer stands straight: bent over a path, thrown down by a storm, and dead of its own flower.
import {add,cross,leafCard,lerp,mix,Model,mul,noise,pole,range,rng,smooth,sub,TAU,unit} from './lib.mjs';

const V=(x,y,z)=>[x,y,z],clamp=v=>Math.max(0,Math.min(1,v));
const green=[[.115,.205,.075],[.25,.31,.12]],old=[[.30,.26,.11],[.38,.33,.16]],dry=[[.56,.48,.29],[.70,.62,.42]];
// One cane along `pts`; its rings and its colour go by the way along it.
const cane=(m,q,pts,r0,[low,high],{ring=[.42,.46,.36],nodes=11,sides=6,step=.42,end=.32}={})=>{
  const at=[0];for(let i=1;i<pts.length;i++)at.push(at[i-1]+Math.hypot(...sub(pts[i],pts[i-1])));const L=at.at(-1);
  pole(m,q,pts,r0,r0*end,{sides,step,knots:.02,name:'A4_cane',caps:false});const p=m.part('A4_cane');
  for(let i=p.colorDone??0;i<p.color.length;i+=3){const P=[p.position[i],p.position[i+1],p.position[i+2]];let k=0,d=1e9;pts.forEach((c,j)=>{const e=Math.hypot(c[0]-P[0],c[1]-P[1],c[2]-P[2]);if(e<d){d=e;k=j;}});
    const j=Math.max(0,Math.min(pts.length-2,k)),u=unit(sub(pts[j+1],pts[j])),w=sub(P,pts[j]),t=clamp((at[j]+w[0]*u[0]+w[1]*u[1]+w[2]*u[2])/L),f=(t*nodes)%1,ringed=smooth(f,.90,.97)-smooth(f,.97,1)*.4,g=.80+.3*noise(P[0]*4,P[1]*1.3,P[2]*4),c=mix(low,high,smooth(t,.05,.9)).map((v,n)=>lerp(v*g,ring[n],ringed*.55));p.color.splice(i,3,...c);}
  p.colorDone=p.color.length;};
const leaves=(leaf,q,P,{n=18,from=.4,to=1,size=[.78,.48],heart,down=.4,sway=1,floor=-9})=>{for(let i=0;i<n;i++){const t=lerp(from,to,Math.pow((i+.5)/n,.75)),c=P(t),b=i*2.39996+q(),out=V(Math.cos(b),q.in(-down,.10),Math.sin(b)),s=lerp(...size,t)*q.in(.85,1.2);let tip=add(c,unit(out),s*.95);if(tip[1]<floor)tip=V(tip[0],floor+q()*.10,tip[2]);const y=unit(sub(c,tip)),x=unit(cross(y,V(q.in(-.5,.5),1,q.in(-.5,.5)))),k=(q()*4)|0,u=(k%2)*.5,v=(k>>1)*.5;
  leafCard(leaf,'A4_bamboo',tip,mul(x,s),mul(y,s),[u+.004,v+.004,u+.496,v+.496],{from:heart,shade:lerp(.58,1,smooth(t,.35,.95))*q.in(.8,1),sway:sway*(.3+.6*t),hue:q(),soft:.72});}};
// 휜 대: rooted at the origin, bent over towards +z by years of snow. Its heads hang four metres out, a tall man's height above the ground.
const bow=(seed,{n=8,R=.95,L=[7.2,9.6]}={})=>()=>{const m=new Model(),leaf=new Model(),q=rng(seed);
  for(let k=0;k<n;k++){const a=k*2.39996+q()*.5,r=R*Math.sqrt((k+.4)/n),long=q.in(...L)*(k%4===3?.8:1),side=q.in(-.34,.34)+Math.cos(a)*.16,a0=q.in(.03,.16),a1=q.in(1.75,2.25),N=16,pts=[V(Math.cos(a)*r,-.1,Math.sin(a)*r)];
    for(let i=0;i<N;i++){const t=(i+.5)/N,w=a0+a1*t**1.55,s=long/N,p=pts.at(-1);pts.push(V(p[0]+Math.sin(w)*Math.sin(side)*s,p[1]+Math.cos(w)*s,p[2]+Math.sin(w)*Math.cos(side)*s));}
    const P=t=>{const u=t*N,i=Math.min(N-1,u|0);return mix(pts[i],pts[i+1],u-i);};
    cane(m,q,pts,q.in(.042,.060),q()<.25?old:green);leaves(leaf,q,P,{n:k%2?13:16,from:.46,size:[.66,.44],heart:P(.6),down:.55});}
  return {body:m,leaves:leaf};};
// 쓰러진 대: a stool the storm laid down along +x, roots at -x. Some canes snapped above the ground and hang by their fibres.
const lodged=seed=>()=>{const m=new Model(),leaf=new Model(),q=rng(seed);
  for(let k=0;k<7;k++){const z=(k-3)*.17+q.in(-.12,.12),head=q.in(-.16,.16)+(k-3)*.045,long=q.in(6.6,8.6),snap=k%3===1,stub=snap?q.in(.5,.95):0,x0=-3.9+q.in(-.3,.3),lift=q.in(.05,.34)+(k%3)*.16,N=12,pts=snap?[V(x0,-.1,z),V(x0+.12,stub*.85,z),V(x0+.42,stub,z)]:[V(x0,-.1,z),V(x0+.22,.30+lift*.4,z)];const [bx,by,bz]=pts.at(-1);
    for(let i=1;i<=N;i++){const t=i/N;pts.push(V(bx+Math.cos(head)*long*t,lerp(by,.10+lift*(1-t)+.22*Math.sin(t*Math.PI),smooth(t,0,.55)),bz+Math.sin(head)*long*t+.25*Math.sin(t*4+k)*t));}
    const P=t=>{const u=t*(pts.length-1),i=Math.min(pts.length-2,u|0);return mix(pts[i],pts[i+1],u-i);};
    cane(m,q,pts,q.in(.042,.060),k%3===2?old:green);leaves(leaf,q,P,{n:15,from:.44,size:[.62,.44],heart:P(.7),down:.05,sway:.25,floor:.06});}
  for(let k=0;k<5;k++){const a=k*2.4,x=-4.1+Math.cos(a)*.5,z=Math.sin(a)*.6,h=q.in(.25,.7);cane(m,q,[V(x,-.1,z),V(x+.02,h*.5,z),V(x+.05,h,z+.02)],.055,green,{nodes:3,end:.95});}
  return {body:m,leaves:leaf};};
// 꽃 핀 대: it flowers once, whole groves in one year, and dies of it. Straw canes, no leaf, seed heads like oats; some have broken in the middle.
const flowered=(seed,{n=7,R=1.05,H=[7.4,10.8]}={})=>()=>{const m=new Model(),q=rng(seed);
  for(let k=0;k<n;k++){const a=k*2.39996+q()*.6,r=R*Math.sqrt((k+.4)/n),h=q.in(...H)*(k%4===3?.7:1),d=a+q.in(-.7,.7),bend=q.in(.06,.24),foot=V(Math.cos(a)*r,-.1,Math.sin(a)*r),broke=k%3===2?q.in(.40,.62):2;
    const up=t=>add(foot,V(Math.cos(d)*bend*h*t**2.2,h*t,Math.sin(d)*bend*h*t**2.2)),B=broke<1?up(broke):null,P=t=>t<=broke?up(t):V(B[0]+Math.cos(d)*h*(t-broke)*.55,B[1]-h*(t-broke)*.80,B[2]+Math.sin(d)*h*(t-broke)*.55);
    const pts=range(13,i=>P(i/12));if(B)pts.splice(Math.ceil(broke*12),0,B);const tone=dry.map(c=>c.map(v=>v*q.in(.82,1.08)));cane(m,q,pts,q.in(.042,.060),tone,{ring:[.42,.36,.24],sides:5,step:.6});
    for(let i=0;i<13;i++){const t=lerp(.42,.99,(i+q()*.6)/13),c=P(t),b=i*2.39996+k,out=unit(V(Math.cos(b),q.in(-.1,.5),Math.sin(b))),l=q.in(.35,.85)*(1.2-.5*t),tip=add(c,out,l),v=q.in(.75,1.1);
      // A fine twig, and the heads of seed that hang from it.
      const thin=(p0,p1,w,col)=>{const y=unit(sub(p1,p0)),x=unit(cross(y,[.3,.2,1]));const z=cross(x,y);for(const s of [x,z])for(const f of [1,-1]){const nn=mul(cross(s,y),f),ids=[add(p0,s,-w*.35),add(p0,s,w*.35),add(p1,s,w),add(p1,s,-w)].map(p=>m.vertex('A4_cane',p,nn,[0,0],col));m.face('A4_cane',...(f>0?ids:ids.reverse()));}};
      thin(c,tip,.009,[.36*v,.29*v,.16*v]);for(let j=0;j<3;j++){const o=mix(c,tip,.45+j*.27),drop=V(q.in(-.16,.16),-q.in(.22,.48),q.in(-.16,.16));thin(o,add(o,drop),.030,[.62*v,.46*v,.25*v]);}}}
  const p=m.part('A4_cane');p.colorDone=p.color.length;return {body:m};};
const grove={rays:10,reach:.6};
export default {
  'bamboo-bow-a':{make:bow(4060),bake:grove},'bamboo-bow-b':{make:bow(4067,{n:6,L:[6.4,8.8]}),bake:grove},
  'bamboo-lodged':{make:lodged(4062),bake:grove},
  'bamboo-flowered':{make:flowered(4064),bake:grove},
};
