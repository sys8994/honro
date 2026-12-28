// 17장 · two things left at the works over the gulf: a block that was being split when the hammering stopped,
// and the first scaffold, which the water has been closing in ever since; and what the face itself is made of. Rows: catalog.mjs.
import {add,beam,block,clamp,coil,fbm,iron,lathe,lerp,mix,Model,noise,pole,range,rng,rope,sheet,smooth,TAU} from './lib.mjs';

const V=(x,y,z)=>[x,y,z];
// Lime laid down by running water: [radius,height] from the crown to the foot, each lip hanging over a dry neck.
const lobes=[[.03,1.04],[.10,1.0],[.17,.94],[.23,.86],[.31,.78],[.37,.71],[.33,.66],[.38,.60],[.49,.52],[.58,.43],[.62,.36],[.63,.315],[.55,.275],[.57,.22],[.67,.15],[.80,.085],[.95,.03],[1.04,-.03]];
function flow(m,at,R,H,{seed=1,squash=.8,nu=40,nv=36,arc=[-.12,Math.PI+.12]}={}){
  const row=v=>{const s=v*(lobes.length-1),i=Math.min(lobes.length-2,s|0),t=s-i;return [lerp(lobes[i][0],lobes[i+1][0],t),lerp(lobes[i][1],lobes[i+1][1],t)];};
  sheet(m,(u,v)=>{const a=lerp(arc[0],arc[1],u),[r,y]=row(v),c=Math.cos(a),s=Math.sin(a),lip=smooth(v,.03,.2),
      side=.74+.56*fbm(c*1.1+seed,s*1.1,y*.9,2),pipe=(.075*Math.sin(a*8+3*noise(a*1.4+seed,y*1.5,0))+.10*(noise(a*2.6+seed*3,y*1.6,0)-.5))*lip,
      drop=(noise(a*1.5+seed*5,y*1.2,0)-.5)*.30*lip*smooth(y,.04,.25)*smooth(y,1,.8),k=R*r*(side+pipe);
      return add(at,[c*k,Math.max(-.12,(y+(y>.05?drop:0))*H),s*k*squash]);},
    {nu,nv,name:'A2_stone',scale:[R*2.4,H*1.7],flip:false,tint:(u,v,p)=>{const y=row(v)[1],g=noise(p[0]*2.2+seed,p[1]*1.3,p[2]*2.2),neck=[.655,.275].reduce((n,e)=>Math.max(n,smooth(Math.abs(y-e),.05,.01)),0),run=noise(u*26+seed,p[1]*.35,0);
      return mix(mix([1.75,1.66,1.47],[1.45,1.24,.98],smooth(run*.6+g*.4,.42,.74)*.75),[.80,.70,.58],neck*.6);}});
}
const drip=(m,at,r,l,q,down=true)=>lathe(m,'A2_stone',at,(down?[[0,-l],[r*.22,-l*.8],[r*.5,-l*.4],[r,-.02],[r*1.2,.05]]:[[r*1.7,-.05],[r*1.1,l*.25],[r*.8,l*.7],[r*.5,l*.95],[0,l]]),{sides:5,uv:null,tint:()=>{const k=q.in(1.2,1.7);return [k,k*.93,k*.8];},wobble:.12,seed:q()*90});

export const scaffold={xs:[-2.35,-.75,.95],z:[.15,1.35],decks:[1.95,3.75],tall:[[5.2,3.2],[5.6,4.9],[4.7,2.3]]};
function flowScaffold(){
  const m=new Model(),q=rng(1717),{xs,z:Z,decks,tall}=scaffold,w={dark:.62,hewn:.06};
  xs.forEach((x,i)=>Z.forEach((z,j)=>{const h=tall[i][j];pole(m,q,[V(x,-.1,z),V(x+q.in(-.05,.05),h*.55,z+.03),V(x+q.in(-.08,.08),h,z+.02)],.105,.075,{sides:6,step:1.4,...w});}));
  for(const y of decks){
    for(const z of Z){if(y>3&&z>1)pole(m,q,[V(-2.6,y-.35,z),V(-.55,y-.04,z)],.07,.06,{sides:6,step:.9,...w});else pole(m,q,[V(-2.75,y-.08,z),V(1.35,y-.02,z)],.075,.06,{sides:6,step:.9,...w});}
    for(const x of xs)if(!(y>3&&x>0)){pole(m,q,[V(x+.1,y-.02,-.25),V(x+.1,y+.02,1.72)],.06,.055,{sides:6,step:.9,...w});rope(m,q,coil(V(x+.02,y-.16,1.35),V(x+.02,y+.06,1.35),.115,2,6),.024,{sides:3,step:.25,dark:.5});}
    for(let i=0;i<(y>3?3:5);i++){const z=.0+i*.33;beam(m,q,V(-2.75+q.in(-.2,.15),y+.10,z),V(y>3?-.55+q.in(-.5,.2):1.25+q.in(-.4,.2),y+.12,z+q.in(-.04,.04)),.29,.055,{...w,step:1.3,dark:q.in(.45,.75)});}
  }
  // A ladder nobody took down: its feet are in the stone.
  for(const x of [-1.95,-1.5])pole(m,q,[V(x,-.1,2.25),V(x+.02,2.55,1.55)],.045,.04,{sides:5,step:1.2,...w});
  for(let i=1;i<7;i++){if(i===4)continue;const t=i/7.2;pole(m,q,[V(-2.0,lerp(-.1,2.55,t),lerp(2.25,1.55,t)),V(-1.44,lerp(-.1,2.55,t)+.01,lerp(2.25,1.55,t))],.028,.026,{sides:5,step:1,...w});}
  // The water came from the right. It has the east legs to the chest, and pours off the first deck.
  flow(m,V(1.05,0,-.35),2.75,5.5,{seed:3,nu:32,nv:26});
  flow(m,V(-.75,1.95,-.1),1.75,1.5,{seed:8,nu:18,nv:18,squash:.95});
  flow(m,V(-2.2,-.05,.9),1.05,.75,{seed:12,nu:14,nv:18,arc:[-Math.PI/2,Math.PI*1.5]});
  for(let i=0;i<17;i++){const x=lerp(-2.6,1.1,i/16)+q.in(-.07,.07);drip(m,V(x,1.90,1.56+q.in(-.06,.10)),q.in(.035,.075),q.in(.18,.95)*(x>-1.4?1:.55),q);}
  for(let i=0;i<7;i++)drip(m,V(-2.5+i*.32+q.in(-.05,.05),3.70,1.40+q.in(-.06,.06)),q.in(.03,.055),q.in(.15,.6),q);
  for(const [x,z,r,l] of [[-1.1,1.75,.12,.55],[-.7,1.62,.09,.34],[-2.75,1.55,.10,.42]])drip(m,V(x,0,z),r,l,q,false);
  return {body:m};
}
// 쪼개다 만 돌: a row of wedge holes along the back, three wedges still in it; one side has let go by a finger's breadth.
export const wedge={half:1.55,tall:1.30,rear:.62,front:.46,gap:.075};
function wedgeBlock(){
  const m=new Model(),q=rng(1723),{half:X,tall:H,rear:B,front:F,gap:g}=wedge,o={bevel:.055,rough:.014,chips:2,moss:0,scale:.62};
  block(m,q,V(0,H/2-.06,-B-g/2),[X,H/2+.04,B],{...o,dark:1.16,warm:.03,n:[4,2,2]});
  block(m,q,V(.03,H/2-.09,F+g/2),[X-.03,H/2+.02,F],{...o,dark:1.22,warm:.03,pitch:.045,n:[4,2,2]});
  // The piece that came off before: down on the floor, its split face up, half of every hole along its edge.
  block(m,q,V(-.25,.16,F*2+.95),[1.28,.19,.60],{...o,dark:1.28,warm:.03,yaw:.13,roll:.02,n:[3,1,1]});
  const slot=(at,w,h,d,yaw=0,k=.10)=>block(m,q,at,[w/2,h/2,d/2],{bevel:.1,rough:0,chips:0,n:[1,1,1],moss:0,dark:k,yaw});
  for(let i=0;i<9;i++){const x=lerp(-X+.24,X-.24,i/8);slot(V(x,H-.045,-.005),.13,.06,.13);slot(V(x+.02,H-.20,F*2+g+.055),.105,.24,.02,0,.34);
    const u=lerp(-1.1,1.1,i/8),c=Math.cos(.13),s=Math.sin(.13);slot(V(-.25+u*c-.46*s,.345,F*2+.95-u*s-.46*c),.10,.012,.22,.13,.30);
    if(i===2||i===3||i===6)iron(m,q,[V(x,H-.10,0),V(x+q.in(-.02,.02),H+q.in(.10,.17),q.in(-.02,.02))],.085,.05,{dark:.8,step:.2});}
  const r=V(.95,H+.09,-.55);pole(m,q,[add(r,[-.42,-.03,.10]),add(r,[.24,0,-.06])],.022,.024,{sides:5,step:.4,dark:.8});block(m,q,add(r,[.28,.01,-.07]),[.075,.075,.13],{name:'A2_wood',bevel:.2,chips:0,rough:0,n:[1,1,1],moss:0,dark:.7,yaw:.23});
  for(let i=0;i<13;i++)block(m,q,V(q.in(-1.7,1.8),.02,q.in(1.2,2.1)*(i%4?1:-.75)),[q.in(.05,.16),q.in(.03,.07),q.in(.05,.12)],{yaw:q()*TAU,bevel:.3,chips:1,n:[1,1,1],moss:0,dark:1.2});
  return {body:m};
}
// 잘라 낸 채석면: three courses, straight as the wedges ran. Half of every hole is left along the edges; the top
// course has given up its end, and the bed lies open. Each course stands a hand behind the one below; few joints, for this
// is the hill itself and nobody laid it. The foot of the back stands inside the rock.
export const cut={half:3.2,tall:3,deep:1.1,course:1,back:.22,gone:1.55};
function cutFace(){
  const m=new Model(),q=rng(1741),{half:X,deep:D,course:C,back:S,gone}=cut,o={bevel:.05,rough:.010,chips:2,moss:0,scale:.62};
  const mark=(x,y,z,w,h,lean=0,k=.16)=>sheet(m,(u,v)=>[x+(u-.5)*w+(v-.5)*lean,y+(.5-v)*h,z],{nu:1,nv:1,name:'A2_stone',scale:[w,h],tint:()=>[k,k*.95,k*.9]});
  [[-X,.55,X],[-X,-1.35,X],[-X,-.35,gone,X]].forEach((cuts,row)=>{
    for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i],y=row*C,out=q.in(-.04,.04)-row*S,W=D+out;if(row===2&&a===gone){
        block(m,q,V((a+b)/2,y+.02,-.75),[(b-a)/2,.06,.42],{...o,dark:.72,warm:-.02,n:[1,1,1]});block(m,q,V((a+b)/2,y+C/2,-1.0),[(b-a)/2,C/2,.12],{...o,dark:.5,n:[1,1,1]});
        for(let k=0;k<4;k++)mark(lerp(a+.2,b-.25,k/3),y+C-.14,-.875,.10,.26);continue;}
      const top=.60+.05*row;block(m,q,V((a+b)/2,y+C/2-(row?0:.06),out-W/2),[(b-a)/2-(row?0:.004),C/2+(row?-.006:.05),W/2],{...o,dark:top*q.in(.90,1.06),warm:-.02,n:[2,1,1]});
      // The wedges, a hand apart; then the pick, always from the same shoulder.
      const n=Math.round((b-a)/.36);if(q()<.8)for(let k=0;k<n;k++)mark(lerp(a+.2,b-.2,k/(n-1))+q.in(-.02,.02),y+C-.16,out+.022,.095,q.in(.18,.27));
      for(let k=0;k<(b-a)*5;k++)mark(q.in(a+.25,b-.25),y+q.in(.2,.62),out+.018,.022,q.in(.16,.34),q.in(.07,.12),.36);
    }});
  return {body:m};
}
// 버린 토막: what would not do for a pillar. Square on two sides, and thrown anyhow.
function offcuts(){
  const m=new Model(),q=rng(1753),row=(at,h,yaw,pitch=0,roll=0)=>block(m,q,at,h,{yaw,pitch,roll,bevel:.07,rough:.012,chips:2,n:[1,1,1],moss:0,dark:q.in(.66,.94),warm:-.02});
  row(V(-.35,.30,-.45),[.62,.33,.40],.2,.04,.05);row(V(.62,.26,-.15),[.48,.28,.36],-.5,.08,-.06);row(V(-.55,.22,.52),[.50,.24,.30],.9,-.06,.12);row(V(.25,.20,.78),[.38,.22,.28],-.1,.1,.2);
  row(V(-.05,.72,-.12),[.46,.24,.30],.6,.35,.22);row(V(.42,.62,.42),[.34,.18,.26],-.9,.42,-.3);row(V(-1.18,.18,-.05),[.34,.20,.24],1.4,.1,.25);row(V(1.22,.17,.52),[.30,.18,.22],.3,.15,-.25);
  row(V(.1,1.02,-.42),[.30,.16,.22],-.35,-.3,.28);
  for(let i=0;i<9;i++){const a=i/9*TAU+q.in(-.2,.2),r=q.in(1.35,1.95);block(m,q,V(Math.cos(a)*r,.05,Math.sin(a)*r*.9),[q.in(.08,.19),q.in(.05,.11),q.in(.07,.15)],{yaw:q()*TAU,roll:q.in(-.4,.4),bevel:.2,chips:1,n:[1,1,1],moss:0,dark:.82,faces:40});}
  return {body:m};
}
// 바위에 판 계단: ten steps, each hollowed where the feet go.
export const steps={half:1.15,n:10,rise:.2,run:.4};
function cutSteps(){
  const m=new Model(),q=rng(1759),{half:X,n,rise:h,run:d}=steps,L=n*d/2,rows=[];
  for(let i=0;i<n;i++)rows.push([L-i*d,i*h-.12],[L-i*d-.02,(i+1)*h-.035],[L-i*d-.07,(i+1)*h],[L-(i+1)*d+.01,(i+1)*h-.006]);rows.push([-L-.35,n*h-.01]);
  const own=rows.map((_,i)=>hashOf((i/4|0)*7.3));
  sheet(m,(u,v)=>{const i=Math.round(v*(rows.length-1)),x=(u*2-1),[z,y]=rows[i],s=i/4|0;return [x*X*(1+.05*noise(s*1.7,x*2,0)),y-.055*(1-x*x)**2*(i%4?1:.2)+(noise(x*3+s,s*2.1,1)-.5)*.02,z+(noise(x*2.3,s*3.1,2)-.5)*.07+.03*(1-x*x)];},
    {nu:8,nv:rows.length-1,name:'A2_stone',scale:[X*2*.62,L*3*.62],tint:(u,v)=>{const i=Math.round(v*(rows.length-1)),k=(i%4===0?.34:i%4===3?.56:.74)*(.92+.16*own[i])*lerp(1,1.12,1-(u*2-1)**2);return [k,k*1.0,k*.99];}});
  for(const s of [-1,1])sheet(m,(u,v)=>{const i=Math.round(u*(rows.length-1)),[z,y]=rows[i];return [s*X*(1+.02),lerp(y,Math.max(-.3,y-1.1),v),z];},{nu:rows.length-1,nv:1,name:'A2_stone',scale:[L,1],flip:s>0,tint:()=>[.46,.44,.41]});
  return {body:m};
}
const hashOf=x=>{const s=Math.sin(x*127.1+3.7)*43758.5453;return s-Math.floor(s);};
void clamp;void range;
export default {'flow-scaffold':{make:flowScaffold,bake:{rays:14,reach:.8}},'wedge-block':{make:wedgeBlock,bake:{rays:16,reach:.5}},
  'cut-face':{make:cutFace,bake:{rays:12,reach:.5}},'cut-offcuts':{make:offcuts,bake:{rays:14,reach:.6}},'cut-steps':{make:cutSteps,bake:{rays:12,reach:.4}}};
