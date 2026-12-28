// 17장 · two things left at the works over the gulf: a block that was being split when the hammering stopped,
// and the first scaffold, which the water has been closing in ever since. Rows: catalog.mjs.
import {add,beam,block,clamp,coil,fbm,iron,lathe,lerp,mix,Model,noise,pole,range,rng,rope,sheet,smooth,TAU} from './lib.mjs';

const V=(x,y,z)=>[x,y,z];
// Lime laid down by running water: [radius,height] from the crown to the foot, each lip hanging over a dry neck.
const lobes=[[.05,1.02],[.24,.985],[.33,.90],[.40,.80],[.42,.755],[.33,.735],[.36,.67],[.50,.60],[.58,.51],[.59,.47],[.46,.445],[.50,.36],[.68,.29],[.76,.20],[.76,.165],[.62,.145],[.72,.09],[.94,.035],[1.02,-.03]];
function flow(m,at,R,H,{seed=1,squash=.8,nu=40,nv=36,arc=[-.12,Math.PI+.12]}={}){
  const row=v=>{const s=v*(lobes.length-1),i=Math.min(lobes.length-2,s|0),t=s-i;return [lerp(lobes[i][0],lobes[i+1][0],t),lerp(lobes[i][1],lobes[i+1][1],t)];};
  sheet(m,(u,v)=>{const a=lerp(arc[0],arc[1],u),[r,y]=row(v),c=Math.cos(a),s=Math.sin(a),lip=smooth(v,.03,.2),
      side=.82+.42*fbm(c*1.4+seed,s*1.4,y*1.1,2),pipe=.055*Math.sin(a*13+3*noise(a*2+seed,y*2))*lip+.10*(noise(a*4.4+seed*3,y*2.2)-.5)*lip,
      drop=(noise(a*2.1+seed*5,Math.floor(y*3.4)*.7)-.5)*.10*lip+(noise(a*9+seed,1)-.5)*.045*lip,k=R*r*(side+pipe);
      return add(at,[c*k,Math.max(-.12,(y+(y>.05?drop:0))*H),s*k*squash]);},
    {nu,nv,name:'A2_stone',scale:[R*2.4,H*.8],flip:false,tint:(u,v,p)=>{const y=row(v)[1],g=noise(p[0]*2.2+seed,p[1]*1.3,p[2]*2.2),neck=[.745,.445,.145].reduce((n,e)=>Math.max(n,smooth(Math.abs(y-e+.012),.05,.012)),0),run=noise(u*26+seed,p[1]*.35);
      return mix(mix([1.72,1.62,1.42],[1.30,1.02,.72],smooth(run*.6+g*.4,.42,.74)*.75),[.50,.40,.32],neck*.7);}});
}
const drip=(m,at,r,l,q,down=true)=>lathe(m,'A2_stone',at,(down?[[0,-l],[r*.22,-l*.8],[r*.5,-l*.4],[r,-.02],[r*1.2,.05]]:[[r*1.7,-.05],[r*1.1,l*.25],[r*.8,l*.7],[r*.5,l*.95],[0,l]]),{sides:6,uv:null,tint:()=>{const k=q.in(1.2,1.7);return [k,k*.93,k*.8];},wobble:.12,seed:q()*90});

export const scaffold={xs:[-2.35,-.75,.95],z:[.15,1.35],decks:[1.95,3.75],tall:[[5.2,3.2],[5.6,4.9],[4.7,2.3]]};
function flowScaffold(){
  const m=new Model(),q=rng(1717),{xs,z:Z,decks,tall}=scaffold,w={dark:.62,hewn:.06};
  xs.forEach((x,i)=>Z.forEach((z,j)=>{const h=tall[i][j];pole(m,q,[V(x,-.1,z),V(x+q.in(-.05,.05),h*.55,z+.03),V(x+q.in(-.08,.08),h,z+.02)],.105,.075,{sides:7,step:.8,...w});}));
  for(const y of decks){
    for(const z of Z){if(y>3&&z>1)pole(m,q,[V(-2.6,y-.35,z),V(-.55,y-.04,z)],.07,.06,{sides:6,step:.9,...w});else pole(m,q,[V(-2.75,y-.08,z),V(1.35,y-.02,z)],.075,.06,{sides:6,step:.9,...w});}
    for(const x of xs)if(!(y>3&&x>0)){pole(m,q,[V(x+.1,y-.02,-.25),V(x+.1,y+.02,1.72)],.06,.055,{sides:6,step:.9,...w});rope(m,q,coil(V(x+.02,y-.16,1.35),V(x+.02,y+.06,1.35),.115,3,7),.02,{sides:3,step:.14,dark:.5});}
    for(let i=0;i<(y>3?3:5);i++){const z=.0+i*.33;beam(m,q,V(-2.75+q.in(-.2,.15),y+.10,z),V(y>3?-.55+q.in(-.5,.2):1.25+q.in(-.4,.2),y+.12,z+q.in(-.04,.04)),.29,.055,{...w,step:1.3,dark:q.in(.45,.75)});}
  }
  // A ladder nobody took down: its feet are in the stone.
  for(const x of [-1.95,-1.5])pole(m,q,[V(x,-.1,2.25),V(x+.02,2.55,1.55)],.045,.04,{sides:5,step:1.2,...w});
  for(let i=1;i<7;i++){if(i===4)continue;const t=i/7.2;pole(m,q,[V(-2.0,lerp(-.1,2.55,t),lerp(2.25,1.55,t)),V(-1.44,lerp(-.1,2.55,t)+.01,lerp(2.25,1.55,t))],.028,.026,{sides:5,step:1,...w});}
  // The water came from the right. It has the east legs to the chest, and pours off the first deck.
  flow(m,V(1.05,0,-.35),2.75,5.5,{seed:3,nu:44,nv:38});
  flow(m,V(-.75,1.95,-.1),1.75,1.5,{seed:8,nu:26,nv:22,squash:.95});
  flow(m,V(-2.2,-.05,.9),1.05,.75,{seed:12,nu:20,nv:16,arc:[-Math.PI/2,Math.PI*1.5]});
  for(let i=0;i<17;i++){const x=lerp(-2.6,1.1,i/16)+q.in(-.07,.07);drip(m,V(x,1.90,1.56+q.in(-.06,.10)),q.in(.035,.075),q.in(.18,.95)*(x>-1.4?1:.55),q);}
  for(let i=0;i<7;i++)drip(m,V(-2.5+i*.32+q.in(-.05,.05),3.70,1.40+q.in(-.06,.06)),q.in(.03,.055),q.in(.15,.6),q);
  for(const [x,z,r,l] of [[-1.1,1.75,.12,.55],[-.7,1.62,.09,.34],[-2.75,1.55,.10,.42]])drip(m,V(x,0,z),r,l,q,false);
  return {body:m};
}
// 쪼개다 만 돌: a row of wedge holes along the back, three wedges still in it; one side has let go by a finger's breadth.
export const wedge={half:1.55,tall:1.30,rear:.62,front:.46,gap:.075};
function wedgeBlock(){
  const m=new Model(),q=rng(1723),{half:X,tall:H,rear:B,front:F,gap:g}=wedge,o={bevel:.055,rough:.014,chips:2,moss:0,scale:.62};
  block(m,q,V(0,H/2-.06,-B-g/2),[X,H/2+.04,B],{...o,dark:1.16,warm:.03,n:[5,3,3]});
  block(m,q,V(.03,H/2-.09,F+g/2),[X-.03,H/2+.02,F],{...o,dark:1.22,warm:.03,pitch:.045,n:[5,3,2]});
  // The piece that came off before: down on the floor, its split face up, half of every hole along its edge.
  block(m,q,V(-.25,.16,F*2+.95),[1.28,.19,.60],{...o,dark:1.28,warm:.03,yaw:.13,roll:.02,n:[4,1,2]});
  const slot=(at,w,h,d,yaw=0,k=.10)=>block(m,q,at,[w/2,h/2,d/2],{bevel:.1,rough:0,chips:0,n:[1,1,1],moss:0,dark:k,yaw});
  for(let i=0;i<9;i++){const x=lerp(-X+.24,X-.24,i/8);slot(V(x,H-.045,-.005),.13,.06,.13);slot(V(x+.02,H-.20,F*2+g+.055),.105,.24,.02,0,.34);
    const u=lerp(-1.1,1.1,i/8),c=Math.cos(.13),s=Math.sin(.13);slot(V(-.25+u*c-.46*s,.345,F*2+.95-u*s-.46*c),.10,.012,.22,.13,.30);
    if(i===2||i===3||i===6)iron(m,q,[V(x,H-.10,0),V(x+q.in(-.02,.02),H+q.in(.10,.17),q.in(-.02,.02))],.085,.05,{dark:.8,step:.2});}
  const r=V(.95,H+.09,-.55);pole(m,q,[add(r,[-.42,-.03,.10]),add(r,[.24,0,-.06])],.022,.024,{sides:5,step:.4,dark:.8});block(m,q,add(r,[.28,.01,-.07]),[.075,.075,.13],{name:'A2_wood',bevel:.2,chips:0,rough:0,n:[1,1,1],moss:0,dark:.7,yaw:.23});
  for(let i=0;i<13;i++)block(m,q,V(q.in(-1.7,1.8),.02,q.in(1.2,2.1)*(i%4?1:-.75)),[q.in(.05,.16),q.in(.03,.07),q.in(.05,.12)],{yaw:q()*TAU,bevel:.3,chips:1,n:[1,1,1],moss:0,dark:1.2});
  return {body:m};
}
void clamp;void range;
export default {'flow-scaffold':{make:flowScaffold,bake:{rays:14,reach:.8}},'wedge-block':{make:wedgeBlock,bake:{rays:16,reach:.5}}};
