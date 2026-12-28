// 22장 · where the archive's paper was made and its pages were cut: a vat with its screen,
// a wall that sheets are pressed on to dry, and a rack of printing blocks. Rows: catalog.mjs.
import {add,beam,block,boulder,clayPanel,cord,dryWall,Model,noise,pole,range,rng,rope,sheet,sweep,turner} from './lib.mjs';

const V=(x,y,z)=>[x,y,z],small={rays:14,reach:.6,ratios:[.42,.13],errors:[.02,.07],first:[.8,.015]};
const pale=(u,v,s)=>{const g=1.18+.22*noise(u*6+s,v*7,s);return [g,g*.985,g*.90];};

// 지통: a box of planks full of cloudy water, two bars across it, the screen hung from a bent pole, wet sheets piled beside it.
const vat=()=>{const m=new Model(),q=rng(2241),W=1.12,D=.66,H=.78;
  for(const s of [-1,1])for(let i=0;i<3;i++){beam(m,q,V(-W-.10,.14+i*.25,s*D),V(W+.10,.14+i*.25,s*D),.075,.245,{dark:q.in(.62,.82),step:.8});beam(m,q,V(s*W,.14+i*.25,-D),V(s*W,.14+i*.25,D),.075,.245,{dark:q.in(.62,.82),step:.8});}
  for(const x of [-.72,.72])for(const z of [-.5,.5])block(m,q,V(x,.04,z),[.18,.08,.14],{moss:.3});
  sheet(m,(u,v)=>V((u-.5)*2*W,H-.17+.004*Math.sin(u*17+v*9),(v-.5)*2*D),{nu:6,nv:4,name:'A2_cloth',scale:[.4,.4],tint:(u,v)=>{const g=.52+.22*noise(u*5,v*4,3);return [g*.94,g*1.02,g];},flip:true});
  for(const x of [-.42,.40])pole(m,q,[V(x,H+.05,-D-.16),V(x+.03,H+.05,D+.16)],.035,.032,{sides:6,dark:.8,step:.5});
  // The screen rests aslant on the bars, a sheet half made on it.
  const r=turner(.05,-.16,0),P=(x,y,z)=>add(V(-.02,H+.13,.02),r([x,y,z]));
  for(const s of [-1,1]){beam(m,q,P(-.62,0,s*.40),P(.62,0,s*.40),.045,.035,{dark:.9,step:.7});beam(m,q,P(s*.60,0,-.42),P(s*.60,0,.42),.045,.035,{dark:.9,step:.7});}
  sheet(m,(u,v)=>P((u-.5)*1.16,.022,(v-.5)*.76),{nu:5,nv:4,name:'A2_cloth',tint:(u,v)=>pale(u,v,4).map(c=>c*(u>.86?.55:1)),flip:true});
  const top=V(.06,2.15,-.25);pole(m,q,[V(-1.34,-.02,-.86),V(-1.18,1.2,-.80),V(-.7,1.95,-.6),top],.05,.022,{sides:6,dark:.8,step:.3});
  for(const [x,z] of [[-.58,-.38],[.58,-.38]])cord(m,q,[top,V(top[0]*.4+x*.6,1.5,-.32),P(x,.03,z)],.008,{sides:3});
  // Wet sheets, one on another, under a board and a stone.
  for(const x of [1.44,2.02])beam(m,q,V(x,.17,-.44),V(x,.17,.44),.10,.10,{dark:.7});beam(m,q,V(1.28,.26,0),V(2.18,.26,0),.86,.05,{dark:.72});
  block(m,q,V(1.73,.42,0),[.36,.13,.28],{name:'A2_cloth',bevel:.12,rough:.02,chips:0,n:[2,2,2],faces:18,tint:p=>{const g=.98+.22*Math.sin(p[1]*160);return [g,g*.98,g*.88];}});
  beam(m,q,V(1.33,.58,.02),V(2.13,.58,-.02),.62,.045,{dark:.8});boulder(m,77,V(1.70,.70,.02),[.22,.13,.18],{level:1,moss:.1});return {body:m};};

// 건조벽: plastered earth warmed by a flue. The sheets brushed on it have dried and begun to let go.
const wall=(seed,{L=3.4,gone=.15}={})=>()=>{const m=new Model(),q=rng(seed),H=1.95,T=.24;
  for(const s of [1,-1])dryWall(m,q,s>0?[-L/2,0,.27]:[L/2,0,-.27],s>0?[L/2,0,.27]:[-L/2,0,-.27],{height:.42,thick:.30,size:[.20,.46],moss:.25,blind:true,faces:16});
  for(const s of [1,-1])clayPanel(m,q,V(-L/2,0,s*T),V(L/2,0,s*T),.36,H,[0,0,s],{cell:.42,soot:.12,tint:[1.02,.95,.82]});for(const s of [1,-1])clayPanel(m,q,V(s*L/2,0,-T),V(s*L/2,0,T),.30,H,[s,0,0],{cell:.42,soot:.2,tint:[.92,.86,.74]});
  sweep(m,'A2_thatch',range(9,i=>{const x=(i/8-.5)*(L+.24);return V(x,H+.03+.05*(noise(x*1.2+seed,2,1)-.5),0);}),{up:[0,1,0],ring:[[.92,-.42],[1,-.10],[.66,.45],[0,1],[-.66,.45],[-1,-.10],[-.92,-.42],[0,-.12]],soft:true,size:()=>[.50,.30],uv:(u,l)=>[l*.5,u*1.5],tint:(t,j)=>{const g=.62+.4*noise(t*9+seed,j*.8,3);return [g,g*.95,g*.80];}});
  for(let i=0;i<4;i++){const x=-L/2+.45+i*(L-.9)/3;cord(m,q,range(5,k=>{const a=-.2+k/4*(Math.PI+.4);return V(x,H+Math.sin(a)*.30+.02,Math.cos(a)*.52);}),.014,{sides:3});}
  const w=.68,h=.50,n=4;for(let row=0;row<2;row++)for(let i=0;i<n;i++){if(q()<gone)continue;const x=(i-(n-1)/2)*(w+.10)+q.in(-.04,.04),y=.74+row*(h+.09)+q.in(-.03,.03),a=q.in(-.035,.035),loose=q()<.42?q.in(.10,.34):q.in(0,.03),side=q.sign(),t=q()*9;
    sheet(m,(u,v)=>{const p=u-.5,o=(1-v)*h,edge=Math.max(0,(side*p+.5)*(1-v)-.30);return V(x+p*w*(1-edge*.10)+o*a,y+h/2-o+p*a*.6+edge*loose*.35,T+.022+.010*Math.sin(u*8+t)+edge*edge*loose*2.1);},{nu:5,nv:4,name:'A2_cloth',tint:(u,v)=>pale(u,v,t)});}
  return {body:m};};

// 책판: blocks of pearwood stood on edge like books, black with old ink; two lie out where somebody was looking for one.
const plate=(m,q,at,yaw,{flat=false,dark=.5}={})=>{const r=turner(yaw),P=(x,y,z)=>add(at,r([x,y,z]));
  if(flat){beam(m,q,P(-.30,.02,0),P(.30,.02,0),.24,.035,{dark:.42,step:1,warp:0});for(const s of [-1,1])beam(m,q,P(s*.325,.022,-.13),P(s*.325,.022,.13),.05,.055,{dark:.85,step:1,warp:0});for(let i=0;i<9;i++)beam(m,q,P(-.25+i*.062,.041,-.095),P(-.25+i*.062,.041,.095),.022,.006,{dark:.95*q.in(.7,1.1),step:1,warp:0});}
  else{beam(m,q,P(0,.13,-.27),P(0,.13,.27),.030,.235,{dark,step:1,warp:0});beam(m,q,P(0,.13,.285),P(0,.13,.315),.050,.255,{dark:dark*1.9,step:1,warp:0});}};
const rack=()=>{const m=new Model(),q=rng(2261),W=1.2,D=.33,ys=[.22,.66,1.10,1.54];
  for(const x of [-W,0,W])for(const z of [-D,D])beam(m,q,V(x,0,z),V(x,1.92,z),.075,.075,{up:[0,0,1],dark:.62,step:1});
  for(const y of [...ys,1.90])for(const z of [-D+.09,0,D-.09])beam(m,q,V(-W-.06,y,z),V(W+.06,y,z),.12,.035,{dark:.72,step:2});
  for(const y of ys)for(let x=-W+.10;x<W-.06;x+=.079){if(Math.abs(x)<.07||q()<.10+(y>1.5?.35:0))continue;plate(m,q,V(x+q.in(-.006,.006),y+.018,q.in(-.015,.03)),q.in(-.03,.03)*(1),{dark:q.in(.34,.62)});}
  plate(m,q,V(-.5,1.925,.02),1.3,{flat:true});plate(m,q,V(.55,1.925,-.02),1.75,{flat:true});return {body:m};};
void rope;
export default {'paper-vat':{make:vat,bake:small},'paper-wall':{make:wall(2251),bake:small},'paper-wall-b':{make:wall(2257,{gone:.45}),bake:small},'block-rack':{make:rack,bake:small}};
