// 28장 · two things the fire has been at: the old ginkgo of the magistrate's yard, one side of it charcoal,
// the other still holding its last leaves, and the inner gate after its roof came down. Rows: catalog.mjs.
import {add,beam,block,clamp,fbm,frame,leafCard,len,lerp,mix,Model,mul,noise,pole,range,rng,smooth,sub,TAU,unit} from './lib.mjs';
import {limb,plates,rod,shoots,skin} from './wood.mjs';

const V=(x,y,z)=>[x,y,z],granite=1.02;
// The trunk parts at 2.3 m. West (x<0) burnt from the hollow at its foot upward, east alive.
export const ginkgoLimbs=[
  [[0,-.4,0,1.02],[0,.3,0,.90],[.06,1.2,0,.80],[.10,2.1,0,.80],[.12,2.9,-.04,.66]],
  [[-.10,2.0,0,.52],[-.70,3.3,.12,.42],[-1.12,4.6,-.05,.33],[-1.75,5.7,.10,.22]],
  [[.30,2.2,-.05,.55],[.95,3.6,-.20,.46],[1.05,5.2,-.05,.38],[1.55,6.9,-.25,.28],[1.45,8.6,-.10,.17],[1.75,10.2,-.2,.06]],
];
function ginkgo(){
  const body=new Model(),leaf=new Model(),stones=new Model(),q=rng(2801),L=(p,k=.22,tiles=3)=>limb(p,{tiles,k,step:.26});
  const strands=ginkgoLimbs.map((p,i)=>L(p,i?.26:.4,i?3:6));
  for(const [a,l,r] of [[.35,1.9,.32],[1.35,1.7,.28],[2.5,2.0,.34],[3.5,1.6,.27],[4.4,1.9,.32],[5.5,1.8,.30]])strands.push(L([[Math.cos(a)*.45,1.3,Math.sin(a)*.45,r*.8],[Math.cos(a)*.80,.45,Math.sin(a)*.80,r],[Math.cos(a+.15)*l*.75,.10,Math.sin(a+.15)*l*.75,r*.6],[Math.cos(a+.1)*l,-.16,Math.sin(a+.1)*l,r*.2]],.24,2));
  const live=[
    L([[1.00,4.3,-.10,.24],[2.1,5.2,.45,.19],[3.2,5.7,.60,.12],[4.1,6.5,.95,.04]]),L([[1.05,5.3,-.10,.24],[1.35,6.3,-1.25,.18],[1.75,7.1,-2.2,.11],[1.85,8.1,-3.0,.04]]),
    L([[1.25,6.0,-.10,.20],[.55,7.1,.70,.15],[.35,8.2,1.45,.09],[.25,9.2,1.7,.03]]),L([[1.50,7.0,-.20,.17],[2.5,7.8,-.35,.12],[3.2,8.8,-.10,.04]]),L([[.80,3.4,-.15,.22],[1.5,4.1,1.1,.16],[2.0,4.9,2.1,.09],[2.7,5.4,2.7,.03]])];
  // Dead wood: broken off short, sharp where it cracked.
  const dead=[L([[-.75,3.4,.10,.24],[-1.65,4.2,.75,.17],[-2.35,4.6,1.15,.12]]),L([[-1.05,4.4,-.02,.20],[-.85,5.6,-.75,.13],[-1.05,6.6,-1.15,.05]]),L([[-1.20,4.7,0,.16],[-2.2,5.5,-.45,.11],[-2.9,6.4,-.5,.04]])];
  strands.push(...live,...dead);
  const burnt=p=>smooth(-p[0]+.30*(p[1]<2.6?1:0)+(fbm(p[0]*1.6,p[1]*.9,p[2]*1.6,3)-.5)*1.5-Math.max(0,p[1]-2.4)*.10,-.25,.35);
  const tint=p=>{const g=noise(p[0]*2.4,p[1]*1.2,p[2]*2.4),b=burnt(p),crack=smooth(noise(p[0]*7,p[1]*9,p[2]*7),.5,.75);return mix([.30+.30*g,.275+.275*g,.235+.235*g],[.022+.05*crack,.020+.044*crack,.019+.042*crack],b);};
  skin(body,'A2_bark',strands,{h:.09,tris:2000,error:.03,relief:plates({deep:.7}),tint});
  const twigs=live.flatMap(m=>shoots(m,q,{from:.22,to:1,gap:.46,length:1.35,taper:.35,lift:.22,wild:.30,min:.012,n:3,thick:.5}));twigs.push(...shoots(strands[2],q,{from:.55,to:1,gap:.42,length:1.25,taper:.4,lift:.2,n:3}));
  for(const s of twigs)rod(body,'A2_bark',s.pts,{sides:3,tint:()=>[.34,.31,.26],step:.7});
  for(const m of dead)for(const s of shoots(m,q,{from:.4,to:1,gap:.7,length:.9,taper:.3,lift:.1,n:2}))rod(body,'A2_bark',s.pts,{sides:3,tint:()=>[.03,.028,.027],step:.8});
  const heart=[1.4,6.2,0];
  for(const s of twigs)for(const u of [.15,.36,.57,.78,1]){if(q()<.08)continue;const i=u*(s.pts.length-1),j=Math.min(s.pts.length-2,i|0),p=mix(s.pts[j].slice(0,3),s.pts[j+1].slice(0,3),i-j),d=unit(add(s.d,[q.in(-.6,.6),q.in(-.5,.3),q.in(-.6,.6)])),[x]=frame(d,q()*TAU),w=q.in(.36,.56),kind=q()*8|0,c=[(kind%4)/4,.5+(kind/4|0)*.25,(kind%4+1)/4,.75+(kind/4|0)*.25];
    leafCard(leaf,'A2_leaf',add(p,d,w*.6),mul(x,w),mul(d,w),c,{from:heart,shade:lerp(1.05,1.75,clamp(len(sub(p,heart))/4))*q.in(.9,1.1),sway:.5,hue:q(),soft:.6});}
  // Stones somebody set round it once, some lifted by the roots, one side black.
  for(let i=0;i<15;i++){if(i===4||i===9)continue;const a=i/15*TAU,r=2.55+q.in(-.12,.12);block(stones,q,V(Math.cos(a)*r,.08+q.in(-.05,.05),Math.sin(a)*r),[.42,.20,.24],{yaw:-a+Math.PI/2+q.in(-.12,.12),roll:q.in(-.1,.1),bevel:.3,chips:3,moss:Math.cos(a)>0?.5:0,dark:Math.cos(a)>0?.9:.4});}
  body.add(stones);return {body,leaves:leaf};
}
// 타다 남은 안문: eight posts on their stones; one bay still carries its lintels, the rest lies to the west of the way.
export const gate={half:4.1,deep:1.55,way:1.7};
const burntGate=()=>{const m=new Model(),q=rng(2807),char={dark:.11,warm:.85,hewn:.12},{half:H,deep:D,way:W}=gate,xs=[-H,-W,W,H],tall={'-4.1,1':1.1,'-4.1,-1':2.2,'-1.7,1':3.3,'-1.7,-1':3.4,'1.7,1':3.5,'1.7,-1':3.5,'4.1,1':3.4,'4.1,-1':3.45};
  for(const x of xs)for(const s of [-1,1]){const h=tall[`${x},${s}`],z=s*D;block(m,q,V(x,.08,z),[.36,.24,.36],{bevel:.14,chips:0,n:[1,1,1],dark:granite*.75});pole(m,q,[V(x,.25,z),V(x+q.in(-.03,.03),h*.6,z),V(x+q.in(-.05,.05),h,z)],.19,h<3?.08:.16,{sides:9,step:.4,...char,dark:h<3?.09:.15});}
  // East bay and the middle: head beams, one door leaf hanging.
  for(const s of [-1,1])beam(m,q,V(W-.2,3.40,s*D),V(H+.5,3.42,s*D),.22,.30,{...char,dark:.16});
  for(const x of [W,H])beam(m,q,V(x,3.62,-D-.6),V(x,3.62,D+.6),.20,.26,{...char,dark:.14});
  beam(m,q,V(-W-.4,3.28,-D),V(W+.2,3.42,-D),.22,.30,char);
  for(let i=0;i<4;i++)pole(m,q,[V(W+.3+i*.68,3.80,-D-.9),V(W+.35+i*.68,4.15-(i===2?.5:0),i===2?-.4:.1)],.07,.05,{sides:5,step:.7,...char});
  for(let i=0;i<4;i++)beam(m,q,V(W+.10+(i+.5)*.36,.42,-D+.02),V(W+.10+(i+.5)*.36,2.5-(i>1?.6*(i-1):0),-D+.02),.34,.06,{...char,dark:i<2?.30:.12,step:.8});
  // The ridge as it fell: over the west bay, one end on a post.
  beam(m,q,V(-1.8,3.1,.9),V(-4.9,.30,-.2),.24,.28,char);beam(m,q,V(-2.0,.22,-1.0),V(-5.2,.30,.9),.22,.26,char);beam(m,q,V(-2.5,.24,1.9),V(-4.7,.55,-.9),.18,.2,char);
  for(let i=0;i<4;i++)pole(m,q,[V(-2.3-i*.6,.25+q()*.5,q.in(-1.6,-.6)),V(-2.4-i*.48,.15+q()*.3,q.in(.6,1.9))],.06,.03,{sides:5,step:.8,...char});
  for(let i=0;i<20;i++){const x=i<15?q.in(-5.1,-2.0):q.in(2.0,4.8),z=q.in(-2.1,2.2);block(m,q,V(x,.05+(i<15?.32*(1-Math.abs(x+3.5)/1.8)*q():0),z),[.24,.03,.17],{yaw:q()*6,pitch:q.in(-.5,.5),roll:q.in(-.5,.5),bevel:.2,chips:0,n:[1,1,1],name:'A2_tile',dark:q.in(.34,.6)});}
  return {body:m};};
// 내려앉은 행각 한 칸: the roof came down in one piece and broke over its own floor beams; two posts still stand up out of it.
export const bay={half:2.35,deep:1.65,posts:[[-1,-1,2.5],[1,-1,.85],[-1,1,.42],[1,1,1.55]]};
const fallenBay=()=>{const m=new Model(),q=rng(2819),char={dark:.11,warm:.85,hewn:.12},{half:H,deep:D,posts}=bay;
  for(const [a,b,h] of posts){const x=a*H,z=b*D;block(m,q,V(x,.05,z),[.33,.20,.33],{bevel:.14,chips:0,n:[1,1,1],dark:granite*.7});pole(m,q,[V(x,.18,z),V(x+.05*a,h*.6,z+.03),V(x+(h>2?.22:.05),h,z+.06)],.17,h>1?.08:.13,{sides:8,step:.5,...char});}
  // One face of the roof on each side of the ridge, the south one nearly whole. Rows of round tiles on their bed.
  const face=(x0,x1,z0,y0,z1,y1,yaw,rows,gone)=>{const c=Math.cos(yaw),s=Math.sin(yaw),at=(x,t,up=0)=>{const z=lerp(z0,z1,t);return V(x*c+z*s,lerp(y0,y1,t)+up,-x*s+z*c);};
    for(let i=0;i<rows;i++){const x=lerp(x0,x1,(i+.5)/rows),e=1-gone*(.25+.75*q())*(i%3?1:.3),w=(x1-x0)/rows,lift=q.in(-.05,.06);
      beam(m,q,at(x,0,lift),at(x+q.in(-.05,.05),e,lift),w*.96,.07,{dark:.3,name:'A2_tile',bevel:.2,step:3});
      pole(m,q,[at(x+w/2,0,.08+lift),at(x+w/2+q.in(-.06,.06),e*q.in(.86,1),.08+lift)],.075,.07,{sides:5,step:3,name:'A2_tile',dark:q.in(.34,.62),knots:0});}};
  face(-1.75,1.55,-.15,1.02,1.75,.10,.09,9,.35);face(-1.2,1.9,-.35,.90,-1.75,.06,-.12,8,.8);
  beam(m,q,V(-2.15,.86,-.22),V(1.95,1.10,-.32),.24,.26,char);beam(m,q,V(-2.6,.16,1.2),V(-.9,.42,-1.7),.18,.2,char);beam(m,q,V(.9,.14,2.05),V(2.75,.62,-.5),.17,.2,char);
  for(const [a,b] of [[[-1.6,.9,-.2],[-2.3,1.75,.55]],[[-.7,.95,-.3],[-.95,1.5,-1.25]],[[.3,.95,-.3],[.55,1.62,.5]],[[1.2,1.0,-.3],[1.75,.12,-1.9]],[[1.6,.9,.1],[2.9,.10,1.1]]])pole(m,q,[a,b],.065,.03,{sides:5,step:.9,...char});
  for(let i=0;i<18;i++){const a=q()*TAU,r=q.in(1.9,2.9);block(m,q,V(Math.cos(a)*r,.04,Math.sin(a)*r*.8),[.22,.03,.15],{yaw:q()*6,pitch:q.in(-.3,.3),roll:q.in(-.3,.3),bevel:.2,chips:0,n:[1,1,1],name:'A2_tile',dark:q.in(.3,.6)});}
  return {body:m};};
void range;
export default {'ginkgo-burnt':{make:ginkgo,bake:{reach:.9,ratios:[.42,.14],errors:[.03,.09]}},'gate-burnt':{make:burntGate,bake:{rays:14,reach:.6}},'fallen-bay':{make:fallenBay,bake:{rays:14,reach:.6}}};
