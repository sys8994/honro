// 4막 · what people build where the land stops: a wharf, low houses roped down
// against the wind, boats, nets, a bamboo grove, and the tower that looks out to sea.
import {add,beam,block,boulder,clamp,cord,cross,door,dryWall,fbm,hoop,iron,leafCard,len,lerp,mix,Model,mul,noise,pole,range,rng,rope,sheet,smooth,sub,TAU,unit} from './lib.mjs';
import {ashlar,granite,hall,pigment,red} from './town.mjs';
import {lifted} from './castle.mjs';
import {bundle} from './craft.mjs';

const V=(x,y,z)=>[x,y,z],small={rays:14,reach:.6},broad={rays:14,reach:1.2,ratios:[.40,.12],errors:[.05,.16]};
const joined=(a,b)=>{for(const [k,m] of Object.entries(b))if(a[k])a[k].add(m);else a[k]=m;return a;};
// 선창: piles, two stringers, planks that no longer quite meet. Deck at 0.
export const wharf={half:1.7,length:6.4};
const wharfOf=(end=false)=>()=>{const m=new Model(),q=rng(end?4002:4001),{half:W,length:L}=wharf;
  for(const z of [-2.5,.0,2.5])for(const s of [-1,1]){pole(m,q,[V(s*(W-.10),-4.6,z+q.in(-.1,.1)),V(s*(W-.14),-1,z),V(s*(W-.16),end&&z<-2?.95:s>0&&z===2.5?.82:-.12,z)],.135,.115,{kind:'grey',sides:9,dark:.70,moss:.35});}
  for(const z of [-2.5,0,2.5]){beam(m,q,V(-W-.12,-.27,z),V(W+.12,-.27,z),.18,.20,{dark:.62});if(z)beam(m,q,V(-W+.1,-2.2,z),V(W-.1,-.6,z),.08,.14,{kind:'grey',dark:.6,moss:.4});}
  for(const x of [-1.2,0,1.2])beam(m,q,V(x,-.12,-L/2),V(x,-.12,L/2),.17,.14,{dark:.62,step:1.2});
  for(let i=0;i<19;i++){const z=-L/2+(i+.5)*L/19;beam(m,q,V(-W-q()*.12,-.025,z),V(W+q()*.12,-.025,z+q.in(-.025,.025)),L/19*q.in(.86,.95),.06,{kind:i%4===1?'brown':'grey',dark:q.in(.74,1.06),step:.9,warp:.007});}
  if(end){for(let k=0;k<4;k++)rope(m,q,range(15,i=>{const a=i/14*TAU;return V(-W+.16+Math.cos(a)*.18,.30+k*.05,-2.5+Math.sin(a)*.18);}),.028,{strands:2,sides:4,step:.12});rope(m,q,[V(-W+.2,.34,-2.4),V(-1.0,.03,-1.9),V(-.6,.03,-1.3),V(-.95,.03,-.9),V(-1.2,.04,-1.4),V(-.8,.05,-1.7)],.028,{strands:2,sides:4,step:.12});}
  return {body:m};};
// A hull of the coast: flat bottom, straight strakes, square bow that lifts.
// t runs -1..1 from stern to bow, s 0..1 from the bottom to the gunwale.
const hullOf=({L,W,H,sheer=.55,flat=.58})=>{const lift=t=>sheer*Math.max(0,Math.abs(t)-.45)**2*3.3*(t>0?1.35:1),half=(t,s)=>W*lerp(flat,1,s**.8)*(1-.46*Math.max(0,Math.abs(t)-.35)**1.7*1.9*(t>0?1:.62));
  return {L,W,H,lift,half,at:(t,s,side,out=0)=>V(side*(half(t,s)+out),lift(t)*(1-.25*s)+s*H,t*L)};};
const plank=(m,q,h,{rows=5,seg=8,gone=null,dark=.8,thick=.07,moss=0}={})=>{const wide=h.H/rows*1.08;
  for(const side of [-1,1])for(let k=0;k<rows;k++)for(let i=0;i<seg;i++){const a=-1+2*i/seg,b=-1+2*(i+1)/seg;if(gone?.((a+b)/2,(k+.5)/rows,side))continue;const A=h.at(a,(k+.5)/rows,side,k*.012),B=h.at(b,(k+.5)/rows,side,k*.012);
    beam(m,q,A,B,thick,wide,{up:[0,1,0],kind:(k+i)%3?'brown':'grey',dark:dark*q.in(.82,1.1),step:2,moss,warp:.002});}
  const n=5;for(let j=0;j<n;j++)for(let i=0;i<seg;i++){const a=-1+2*i/seg,b=-1+2*(i+1)/seg,s=(j+.5)/n*2-1;if(gone?.((a+b)/2,0,s))continue;const p=t=>V(s*h.half(t,0)*.98,h.lift(t)-.02,t*h.L);beam(m,q,p(a),p(b),h.half((a+b)/2,0)*2/n*1.02,thick,{kind:j%2?'brown':'grey',dark:dark*.8,step:2});}
  for(const [t,e] of [[1,1],[-1,-1]])for(let k=0;k<rows;k++){if(gone?.(t*.97,(k+.5)/rows,0))continue;const s=(k+.5)/rows;beam(m,q,add(h.at(t,s,-1),V(0,0,e*.02)),add(h.at(t,s,1),V(0,0,e*.02)),thick,wide,{up:[0,1,0],dark:dark*q.in(.8,1),step:1});}};
const ribs=(m,q,h,list,{dark=.6,gone=null,tall=1}={})=>{for(const t of list)for(const side of [-1,1]){const top=gone?.(t,side)??tall;if(top<=0)continue;const pts=[V(0,h.lift(t)+.07,t*h.L),h.at(t,.04,side,-.12),h.at(t,.45*top,side,-.08),h.at(t,top,side,-.06)];pole(m,q,pts,.075*Math.max(1,h.H*.7),.055*Math.max(1,h.H*.7),{sides:6,dark,step:.5,kind:'grey'});}};
const cloth=(x,y,s)=>{const g=.70+.40*fbm(x*1.9+s,y*1.2,s,3);return [.86*g,.66*g,.44*g];};
const sail=(m,q,{at,w,h,yaw=0,belly=.34})=>{const c=Math.cos(yaw),d=Math.sin(yaw),P=(x,y,z=0)=>V(at[0]+x*c+z*d,at[1]+y,at[2]-x*d+z*c);
  sheet(m,(u,v)=>{const x=(u-.28)*w*(1-.10*v),k=Math.sin(u*Math.PI)*belly*(.6+.4*Math.sin(v*Math.PI))+.05*Math.abs(Math.sin(v*18.8));return P(x,h*(1-v),k);},{nu:8,nv:18,tint:(u,v)=>cloth(u*3,v*5,7),scale:[w*.7,h*.7]});
  for(let i=0;i<=6;i++){const y=h*(1-i/6);pole(m,q,range(7,j=>{const u=j/6;return P((u-.28)*w*(1-.10*i/6)*1.02,y,Math.sin(u*Math.PI)*belly*(.6+.4*Math.sin(i/6*Math.PI))+.03);}),i%6?.022:.04,i%6?.018:.035,{sides:5,step:.6,dark:.8});}};
// 고깃배: two people and a net. Mast down, sail rolled on it, or the sail up.
const fisher=(up,seed)=>()=>{const m=new Model(),q=rng(seed),h=hullOf({L:3.7,W:1.28,H:.86});plank(m,q,h,{rows:4,seg:8,dark:.82});ribs(m,q,h,[-.6,-.2,.2,.6]);
  for(const side of [-1,1])for(let i=0;i<8;i++)beam(m,q,h.at(-1+i/4,1.03,side,.03),h.at(-1+(i+1)/4,1.03,side,.03),.13,.09,{dark:.7,step:2});
  for(const t of [-.86,-.42,.12,.62,.94]){const y=h.at(t,.78,1)[1];beam(m,q,V(-h.half(t,.8)-.14,y,t*h.L),V(h.half(t,.8)+.14,y,t*h.L),.17,.12,{dark:.68});}
  for(let i=0;i<7;i++)beam(m,q,V(-.78,.17,-1.35+i*.38),V(.78,.17,-1.35+i*.38),.35,.035,{kind:'grey',dark:q.in(.8,1),step:2});
  if(up){pole(m,q,[V(0,.05,.45),V(0,3,.40),V(.02,6.3,.28)],.085,.05,{sides:8,dark:.85});sail(m,q,{at:V(0,1.45,.42),w:3.5,h:4.4,yaw:1.05});rope(m,q,[V(.02,6.2,.28),V(.4,3.2,-1.6),V(.9,.95,-2.9)],.012,{strands:1,sides:4,step:.6});}
  else{pole(m,q,[V(.18,1.02,-3.3),V(.14,1.10,0),V(.10,1.30,3.2)],.07,.05,{sides:7,dark:.85});for(let i=0;i<3;i++)bundle(m,q,V(.16,1.0+i*.02,-1.7+i*1.4),[.17,.13,.74],{});}
  pole(m,q,[V(-.62,.92,-4.3),V(-.42,1.02,-2.6),V(-.2,1.3,-1.1)],.03,.045,{sides:6});for(let k=0;k<5;k++)cord(m,q,range(13,i=>{const a=i/12*TAU;return V(.35+Math.cos(a)*(.34-k*.03),.24+k*.05,1.5+Math.sin(a)*(.30-k*.02));}),.022,{sides:4,dark:.55});
  return {body:m};};
// 고향으로 가는 배: broad enough to walk about in. Deck at .62.
export const homeboat={L:6.6,W:2.35,H:1.5,deck:.62};
const home=()=>{const m=new Model(),cloths=new Model(),q=rng(4010),h=hullOf(homeboat);plank(m,q,h,{rows:6,seg:10,dark:.80,thick:.09});
  for(const side of [-1,1])for(let i=0;i<10;i++)beam(m,q,h.at(-1+i/5,1.03,side,.04),h.at(-1+(i+1)/5,1.03,side,.04),.18,.12,{dark:.66,step:2});
  for(let i=0;i<27;i++){const z=-5.3+i*.41,w=h.half(z/h.L,.4)-.05;beam(m,q,V(-w,homeboat.deck-.03,z),V(w,homeboat.deck-.03,z),.39,.06,{kind:i%3?'grey':'brown',dark:q.in(.78,1.05),step:2.4});}
  for(const t of [-.92,.9]){const y=h.at(t,1,1)[1]+.06;beam(m,q,V(-h.half(t,1)-.3,y,t*h.L),V(h.half(t,1)+.3,y,t*h.L),.26,.20,{dark:.6});}
  pole(m,q,[V(0,.1,1.6),V(0,4,1.5),V(.02,8.6,1.2)],.14,.075,{sides:10,dark:.82});sail(cloths,q,{at:V(0,2.7,1.55),w:5.2,h:5.4,yaw:1.12,belly:.5});rope(m,q,[V(.02,8.4,1.2),V(.9,4.4,-2.2),V(1.7,1.5,-5.0)],.018,{strands:1,sides:4,step:.8});rope(m,q,[V(.02,8.4,1.2),V(-.3,4.6,4.2),V(0,1.9,6.5)],.018,{strands:1,sides:4,step:.8});
  bundle(m,q,V(-1.35,.62,3.0),[.36,.26,.34],{});bundle(m,q,V(-1.3,.62,2.2),[.30,.22,.28],{});pole(m,q,[V(-1.0,1.55,-7.4),V(-.7,1.7,-5.6),V(-.2,2.0,-3.9)],.045,.06,{sides:7});return {body:m,sail:cloths};};
// 난파선: a trading hull thrown up on the rocks. Its deck slopes; half its side is ribs.
export const wreckSize={L:10.4,W:3.7,H:3.5,deck:2.55};
const wreck=()=>{const m=new Model(),q=rng(4012),h=hullOf({...wreckSize,sheer:1.7}),hole=(t,s,side)=>side>0&&t>-.55&&t<.30&&s>.22+.2*Math.sin(t*9)||side<0&&t<-.55&&s>.4||t<-.84&&s>.25;
  plank(m,q,h,{rows:9,seg:13,gone:hole,dark:.50,thick:.13,moss:.55});ribs(m,q,h,range(13,i=>-.90+i*.15),{dark:.42,gone:(t,side)=>side>0&&t>-.5&&t<.2?.78+.22*Math.sin(t*23):side<0&&t<-.6?.8:1.02});
  for(let i=0;i<35;i++){const z=-6.6+i*.44,w=h.half(z/h.L,.72)-.12;if([3,4,11,18,19].includes(i))continue;beam(m,q,V(-w,wreckSize.deck-.05,z),V(i%7===2?w*.55:w,wreckSize.deck-.05+q.in(-.02,.02),z),.41,.10,{kind:i%3?'grey':'brown',dark:q.in(.42,.68),step:2.4,moss:.3});}
  for(const z of [-6,-3,0,3,6])beam(m,q,V(-h.half(z/h.L,.7),wreckSize.deck-.25,z),V(h.half(z/h.L,.7),wreckSize.deck-.25,z),.24,.26,{dark:.4});
  pole(m,q,[V(.1,.3,1.8),V(.2,3.6,1.7),V(.7,6.0,1.4)],.24,.20,{sides:10,dark:.45});pole(m,q,[V(.7,5.8,1.5),V(3.6,3.5,.4),V(7.0,.4,-1.2)],.19,.12,{sides:9,dark:.45});
  for(let k=0;k<4;k++)rope(m,q,[V(.6,5.7,1.4),V(-1.5-k*.4,4.2-k*.2,3.8+k*.6),V(-2.7+k*.5,3.6,6+k*.5)],.03,{strands:1,sides:4,step:.7,dark:.5});return {body:m};};
// 배의 갈비: what the tide leaves of one after that.
const bones=()=>{const m=new Model(),q=rng(4013),h=hullOf({L:4.6,W:1.9,H:2.2,sheer:.9});for(let i=0;i<10;i++){const a=-1+i/5,b=a+.2;beam(m,q,V(0,h.lift(a),a*h.L),V(0,h.lift(b),b*h.L),.30,.26,{kind:'grey',dark:.55,step:1,moss:.4});}
  ribs(m,q,h,range(10,i=>-.86+i*.19),{dark:.58,gone:(t,side)=>.40+.62*noise(t*3+side,side*2,5)});for(let k=0;k<2;k++)for(let i=1;i<6;i++){const a=-1+i/5,b=a+.2;if((i+k)%4===0)continue;beam(m,q,h.at(a,.16+k*.2,-1),h.at(b,.16+k*.2,-1),.08,.28,{dark:.5,moss:.6,step:1});}return {body:m};};
// A net, hung or thrown: lines both ways over a surface f(u,v).
const net=(m,q,f,{nu=12,nv=9,r=.007,dark=.6,floats=true}={})=>{for(let i=0;i<=nu;i++)cord(m,q,range(7,j=>f(i/nu,j/6)),r,{sides:3,step:.34,dark});for(let j=0;j<=nv;j++)cord(m,q,range(9,i=>f(i/8,j/nv)),r,{sides:3,step:.34,dark});
  if(floats)for(let i=0;i<=nu;i+=2){const p=f(i/nu,1);block(m,q,p,[.055,.045,.075],{name:'A2_wood',bevel:.7,chips:0,n:[1,1,1],tint:()=>[.72,.52,.34]});}};
const netRack=seed=>()=>{const m=new Model(),q=rng(seed);for(const x of [-2.3,0,2.3])for(const s of [-1,1])pole(m,q,[V(x,-.15,s*.62),V(x+q.in(-.05,.05),2.35,-s*.10)],.05,.035,{sides:6,kind:'grey',dark:.85});pole(m,q,[V(-2.8,2.18,0),V(0,2.10,.02),V(2.8,2.2,0)],.045,.04,{sides:7,kind:'grey',dark:.9});
  net(m,q,(u,v)=>V(lerp(-2.4,1.1,u),2.24-v*1.75+.22*Math.sin(u*9)*v-.12*Math.sin(u*Math.PI*3)*(1-v),.10+.55*v+.10*Math.sin(u*7)));for(let i=0;i<9;i++){const x=1.35+i*.13;pole(m,q,[V(x,2.16,.03),V(x+q.in(-.03,.03),1.86,.05),V(x,1.60,.04)],.035,.012,{sides:5,name:'A2_ceramic',dark:1.2,knots:0,caps:false});}return {body:m};};
const netHeap=()=>{const m=new Model(),q=rng(4022);const f=(u,v)=>{const x=(u-.5)*2.7,z=(v-.5)*2.0,d=Math.hypot(x/1.35,z/1.0);return V(x*(.9+.1*Math.sin(v*9)),.04+.42*Math.max(0,1-d*d)*(.7+.5*noise(x*2,z*2,3)),z);};net(m,q,f,{nu:15,nv:12,r:.011,floats:false});net(m,q,(u,v)=>add(f(v,u),V(.1,.05,.05)),{nu:10,nv:10,r:.010,dark:.75,floats:false});for(let i=0;i<9;i++)block(m,q,V(q.in(-1.2,1.2),.12+q()*.18,q.in(-.8,.8)),[.07,.05,.09],{name:'A2_wood',yaw:q()*3,bevel:.7,chips:0,n:[1,1,1],tint:()=>[.74,.54,.36]});return {body:m};};
// 샛지붕: thick grass pulled down over the walls, roped in squares, stones on the rope ends.
const grassRoof=(m,q,{W,D,eave,rise,at=V(0,0,0),dark=1,stones=true})=>{
  const top=(x,z)=>{const u=Math.min(1,Math.abs(x)/W),v=Math.min(1,Math.abs(z)/D),e=Math.max(u**3.2,0),r=Math.pow(Math.max(0,1-(v**1.7)),.92);return eave+rise*r*(1-.80*e)-.22*u**6-.10*v**8+.05*fbm(x*1.3,z*1.3,2,2);},S=q()*9;
  const tint=(u,v)=>{const g=dark*(.62+.46*fbm(u*7+S,v*6,S,3));return [g*1.0,g*.95,g*.82];};
  sheet(m,(u,v)=>{const x=lerp(-W,W,u),z=lerp(-D,D,v);return add(at,V(x,top(x,z),z));},{nu:22,nv:18,name:'A2_thatch',scale:[W*1.0,D*1.4],tint,flip:false});
  for(const [a,b] of [[V(-W,0,D),V(W,0,D)],[V(W,0,D),V(W,0,-D)],[V(W,0,-D),V(-W,0,-D)],[V(-W,0,-D),V(-W,0,D)]])sheet(m,(u,v)=>{const p=mix(a,b,u);return add(at,V(p[0]*(1-.09*v),top(p[0],p[2])-.30*v,p[2]*(1-.12*v)));},{nu:20,nv:2,name:'A2_thatch',scale:[4,.3],tint:(u,v)=>tint(u*3,v).map(c=>c*lerp(.72,.34,v)),flip:false});
  const line=f=>rope(m,q,range(13,i=>add(at,f(i/12))),.020,{strands:1,sides:4,step:.5,dark:.72*dark});
  const nx=Math.round(W*2/.75),nz=Math.round(D*2/.75);for(let i=1;i<nx;i++){const x=lerp(-W,W,i/nx);line(t=>{const z=lerp(-D*1.01,D*1.01,t);return V(x,top(x,z)+.025,z);});if(stones)for(const s of [-1,1]){cord(m,q,[add(at,V(x,top(x,s*D),s*D*1.01)),add(at,V(x,eave-.62,s*D*.97))],.014,{sides:3,dark:.6});boulder(m,i*7+(s>0?3:90),add(at,V(x,eave-.72,s*D*.97)),V(.12,.13,.10),{level:1,moss:.1,dark:granite*.55});}}
  for(let i=1;i<nz;i++){const z=lerp(-D,D,i/nz);line(t=>{const x=lerp(-W*1.01,W*1.01,t);return V(x,top(x,z)+.03,z);});}
  return top;};
// 바닷가 집: black field stone to the eaves, one low door.
export const portHouse={W:3.5,D:2.3,eave:2.05,rise:1.45};
const port=(seed,{dark=1,shed=false,ruin=false,doorless=false,W=portHouse.W,D=portHouse.D,eave=portHouse.eave,rise=portHouse.rise}={})=>()=>{const body=new Model(),roof=new Model(),win=new Model(),q=rng(seed),X=W-.55,Z=D-.5,wall={height:eave+.12,thick:.48,size:[.26,.60],dark:granite*.52*dark,moss:.16,blind:true,faces:13,batter:.04};
  const head=t=>eave+.12-(ruin?1.25*smooth(noise(t*4+seed,1,2),.35,.75):0),gap=(a,b,h)=>(x,y)=>x>a&&x<b&&y<h;
  dryWall(body,q,V(-X,0,Z),V(X,0,Z),{...wall,...(ruin&&{top:head}),skip:shed?gap(.45,X*2-.45,9):gap(X-.55,X+.55,1.86)});dryWall(body,q,V(X,0,Z),V(X,0,-Z),{...wall,...(ruin&&{top:head})});dryWall(body,q,V(X,0,-Z),V(-X,0,-Z),{...wall,...(ruin&&{top:head})});dryWall(body,q,V(-X,0,-Z),V(-X,0,Z),{...wall,...(ruin&&{top:head})});
  if(shed)for(const x of [-X*.4,X*.4])pole(body,q,[V(x,0,Z),V(x,eave,Z)],.12,.10,{sides:8,dark:.6});else{beam(body,q,V(-.85,1.93,Z),V(.85,1.93,Z),.44,.16,{dark:.55*dark});if(!doorless)door(body,q,V(0,.02,Z-.08),0,1.0,1.76,{boards:4,dark:.62*dark,frame:.10});if(!ruin)for(const x of [-X*.62])block(win,q,V(x,1.28,Z+.225),[.26,.20,.02],{name:'A2_paper',bevel:.1,chips:0,n:[1,1,1],rough:0,tint:()=>[1,1,1]});}
  if(!ruin)grassRoof(roof,q,{W,D,eave,rise,dark});else{for(let i=0;i<6;i++){const x=lerp(-X,X,(i+.5)/6);pole(body,q,[V(x,eave,Z),V(x+q.in(-.1,.1),eave+rise*.8,0)],.05,.04,{sides:5,dark:.4});if(i%2)pole(body,q,[V(x,eave+rise*.8,0),V(x+.2,eave*.4,-Z*.8)],.05,.04,{sides:5,dark:.4});}pole(body,q,[V(-X,eave+rise*.8,0),V(X*.5,eave+rise*.82,0)],.09,.08,{sides:7,dark:.4});}
  return {body,...(roof.parts.size?{roof}:{}),...(win.parts.size?{window:win}:{})};};
// 쇠 없는 문: boards held by straw rope only. It leans, or it has fallen.
const ironless=(down)=>()=>{const m=new Model(),q=rng(4035);const P=down?(x,y,z=0)=>V(x,.07+z,y-.9):(x,y,z=0)=>V(x,y,z);
  for(let i=0;i<4;i++){const x=-.42+i*.28;beam(m,q,P(x,.02),P(x,1.80),.27,.05,{up:down?[0,1,0]:[0,0,1],dark:q.in(.6,.85),kind:'grey',step:1});}for(const y of [.4,1.35])beam(m,q,P(-.55,y,.05),P(.55,y,.05),.10,.05,{up:down?[0,1,0]:[0,0,1],dark:.6});
  for(const y of [.4,1.35])for(let k=0;k<3;k++)rope(m,q,range(9,i=>{const a=i/8*TAU;return P(-.55+Math.cos(a)*.07,y+k*.03,Math.sin(a)*.07+.03);}),.012,{strands:2,sides:4,step:.1});return {body:m};};
// 대: seven or so canes from one root, their heads bent by their own leaves.
const bamboo=(seed,{n=7,R=1.05,H=[8.6,11.5],lean=1}={})=>()=>{const m=new Model(),leaf=new Model(),q=rng(seed);
  for(let k=0;k<n;k++){const a=k*2.39996+q()*.6,r=R*Math.sqrt((k+.4)/n),h=q.in(...H)*(k%4===3?.72:1),d=a+q.in(-.7,.7),bend=lean*q.in(.10,.24),foot=V(Math.cos(a)*r,-.1,Math.sin(a)*r),P=t=>add(foot,V(Math.cos(d)*bend*h*t**2.4,h*(t-.06*t**5),Math.sin(d)*bend*h*t**2.4)),r0=q.in(.042,.062),old=q()<.22;
    const nodes=11,tint=(t,j,p)=>{const u=(t*nodes)%1,ringed=smooth(u,.90,.97)-smooth(u,.97,1)*.4,g=(.80+.3*noise(p[0]*4,p[1]*1.3,p[2]*4));const c=old?[.34,.30,.13]:mix([.115,.205,.075],[.25,.31,.12],smooth(t,.05,.9));return c.map((v,i)=>lerp(v*g,[.42,.46,.36][i],ringed*.55));};
    const pts=range(13,i=>P(i/12));let path=pts;const s=[];for(let i=0;i<12;i++)s.push(pts[i]);
    pole(m,q,path,r0,r0*.32,{sides:6,step:h/22,knots:.02,name:'A4_cane',caps:false});{const p=m.part('A4_cane'),from=p.colorDone??0;for(let i=from;i<p.color.length;i+=3){const y=p.position[i+1]/h;const c=tint(clamp(y),0,[p.position[i],p.position[i+1],p.position[i+2]]);p.color[i]=c[0];p.color[i+1]=c[1];p.color[i+2]=c[2];}p.colorDone=p.color.length;}
    const L=k%2?17:20;for(let i=0;i<L;i++){const t=lerp(.38,1,Math.pow((i+.5)/L,.72)),c=P(t),b=i*2.39996+k,out=V(Math.cos(b),q.in(-.55,.02),Math.sin(b)),size=lerp(.78,.46,t)*q.in(.85,1.2),tip=add(c,unit(out),size*.95),y=unit(sub(c,tip)),x=unit(cross(y,V(q.in(-.5,.5),1,q.in(-.5,.5)))),cell=(q()*4)|0,u=(cell%2)*.5,v=(cell>>1)*.5;
      leafCard(leaf,'A4_bamboo',add(tip,V(0,-.05,0)),mul(x,size),mul(y,size),[u+.004,v+.004,u+.496,v+.496],{from:add(foot,V(0,h*.62,0)),shade:lerp(.55,1,smooth(t,.35,.95))*q.in(.8,1),sway:.35+.65*t,hue:q(),soft:.72});}}
  return {body:m,leaves:leaf};};
// 이름패 걸이: every tablet a person the sea kept. Some are blank on both sides.
const tablets=(seed,rows=3,W=2.6)=>()=>{const m=new Model(),q=rng(seed);for(const x of [-W/2-.1,W/2+.1])pole(m,q,[V(x,-.2,0),V(x,2.35,0)],.075,.065,{sides:8,dark:.62});for(let r=0;r<rows;r++){const y=2.12-r*.62;pole(m,q,[V(-W/2-.25,y,0),V(W/2+.25,y,0)],.04,.038,{sides:6,dark:.7});
    const n=Math.round(W/.21);for(let i=0;i<n;i++){if(q()<.10)continue;const x=lerp(-W/2+.08,W/2-.08,i/(n-1)),l=.30+q()*.09,t=q.in(-.05,.05);cord(m,q,[V(x,y+.02,.045),V(x+t*.1,y-.10,.05)],.005,{sides:3});beam(m,q,V(x+t*.1,y-.10,.05),V(x+t,y-.10-l,.05+q.in(-.02,.05)),.13,.018,{up:[0,0,1],kind:q()<.5?'grey':'brown',dark:q.in(.78,1.25),step:1,warp:0});if(q()<.86)for(let k=0;k<3;k++)beam(m,q,V(x+t*.4-.02,y-.17-k*.075,.064),V(x+t*.5+.02,y-.172-k*.075,.064),.030,.004,{up:[0,0,1],dark:.10,step:1,warp:0});}}
  beam(m,q,V(-W/2-.35,2.42,0),V(W/2+.35,2.42,0),.34,.06,{dark:.6});return {body:m};};
// 물가 등: a stone post with a shade of paper, for who comes back at night.
const seaLamp=()=>{const m=new Model(),win=new Model(),q=rng(4050);block(m,q,V(0,.14,0),[.40,.18,.40],{bevel:.25,dark:granite*.7});pole(m,q,[V(0,.2,0),V(.01,1.65,0)],.085,.075,{sides:8,kind:'grey',dark:.8});beam(m,q,V(-.27,1.66,0),V(.27,1.66,0),.54,.06,{dark:.6});for(const x of [-1,1])for(const z of [-1,1])beam(m,q,V(x*.2,1.66,z*.2),V(x*.2,2.16,z*.2),.04,.04,{dark:.6});
  for(const [x,z] of [[0,1],[1,0],[0,-1],[-1,0]])block(win,q,V(x*.185,1.92,z*.185),[z?.17:.006,.22,z?.006:.17],{name:'A2_paper',bevel:.05,chips:0,rough:0,n:[1,1,1],tint:()=>[1,1,1]});grass:{const e=[[.42,2.14],[.06,2.42]];for(let i=0;i<8;i++){const a=i/8*TAU,b=(i+1)/8*TAU,p=(r,y,t)=>V(Math.cos(t)*r,y,Math.sin(t)*r);const n=unit(V(Math.cos((a+b)/2),1.1,Math.sin((a+b)/2)));m.face('A2_tile',...[p(e[0][0],e[0][1],a),p(e[1][0],e[1][1],a),p(e[1][0],e[1][1],b),p(e[0][0],e[0][1],b)].map(P=>m.vertex('A2_tile',P,n,[P[0],P[2]],[.40,.46,.50])));}}return {body:m,window:win};};
// 신호 불: a stone ring, a tripod of poles, and the fire people see from the water.
const signal=()=>{const m=new Model(),fire=new Model(),q=rng(4051);for(let i=0;i<11;i++){const a=i/11*TAU;block(m,q,V(Math.cos(a)*.86,.18,Math.sin(a)*.86),[.27,.22,.19],{yaw:-a+1.57,bevel:.3,dark:granite*.5});}for(let i=0;i<9;i++){const a=i*2.4;pole(m,q,[V(Math.cos(a)*.62,.08,Math.sin(a)*.62),V(Math.cos(a+2.8)*.2,.75+q()*.2,Math.sin(a+2.8)*.2)],.07,.05,{sides:6,dark:.16});}
  for(let i=0;i<7;i++){const a=i*2.4,x=unit(V(Math.cos(a),0,Math.sin(a))),r=.28,h=q.in(.9,1.5),c=V(Math.cos(a*1.7)*.18,.3,Math.sin(a*1.7)*.18);sheet(fire,(u,v)=>add(add(c,x,(u-.5)*2*r*Math.sin((1-v)**.7*Math.PI*.98+.05)),V(0,h*(1-v),0)),{nu:2,nv:5,name:'A2_flame',tint:(u,v)=>[1,lerp(.65,1,v),lerp(.4,1,v)]});}return {body:m,flame:fire};};
// 닻: two arms of oak and a stone tied across.
const anchor=()=>{const m=new Model(),q=rng(4052);pole(m,q,[V(-1.1,.16,0),V(.2,.30,0),V(1.5,.52,.05)],.085,.07,{sides:8,dark:.6});for(const s of [-1,1])pole(m,q,[V(-1.05,.18,0),V(-.75,.35,s*.42),V(-.2,.22,s*.86)],.08,.035,{sides:7,dark:.6});block(m,q,V(.95,.50,0),[.16,.13,.72],{bevel:.3,dark:granite*.6});for(let k=0;k<5;k++)rope(m,q,range(9,i=>{const a=i/8*TAU;return V(.86+k*.045,.47+Math.cos(a)*.20,Math.sin(a)*.19);}),.02,{strands:1,sides:4,step:.1});rope(m,q,[V(1.45,.55,.05),V(1.9,.05,.3),V(1.5,.03,.9),V(.8,.03,.95),V(1.1,.04,1.3)],.026,{strands:2,sides:4,step:.14});return {body:m};};
// 소금가마: a shallow clay pan over a stone hearth.
const saltPan=()=>{const m=new Model(),q=rng(4053);for(let i=0;i<13;i++){const a=i/13*TAU;if(i===3)continue;block(m,q,V(Math.cos(a)*1.25,.26,Math.sin(a)*.9),[.30,.28,.22],{yaw:-a+1.57,bevel:.3,dark:granite*.45});}sheet(m,(u,v)=>{const x=(u*2-1)*1.42,z=(v*2-1)*1.05,d=Math.max(Math.abs(u*2-1),Math.abs(v*2-1));return V(x*(d>.98?1.02:1),.56+(d>.85?.20*(d-.85)/.15:0),z);},{nu:10,nv:8,name:'A2_clay',tint:(u,v)=>{const g=fbm(u*6,v*6,3,3);return g>.52?[1.5,1.48,1.42]:[.55,.50,.46];},scale:[2,1.5],flip:true});return {body:m};};
// 노둣돌: one flat stone a stride across, footed in the mud.
const stepStone=seed=>()=>{const m=new Model(),q=rng(seed);boulder(m,seed,V(0,-.22,0),V(1.02,.40,.86),{flat:.9,level:3,moss:.05,dark:granite*.62,round:.12});return {body:m};};

// 망해탑. Three storeys under tile, and over the third a broad deck held out on
// struts, where the lamp is. People carried it up one board at a time.
export const tower={deck:17.2,half:7.1,house:[0,-3.6],gate:1.7,low:[5.25,4.4,3.55]};
const tag=(m,q,p,l=.34)=>{const t=q.in(-.07,.07);cord(m,q,[p,add(p,V(t*.2,-.14,0))],.006,{sides:3});beam(m,q,add(p,V(t*.2,-.14,0)),add(p,V(t,-.14-l,q.in(-.03,.03))),.14,.02,{up:[0,0,1],kind:q()<.6?'grey':'brown',dark:q.in(.9,1.35),step:1,warp:0});};
const towerOf=()=>{
  const [a,b,c]=tower.low,rows=[
    {seed:4101,bays:['slat','board','door','board','slat'],w:a*2/5,depth:a*2,over:1.75,hip:3.3,rise:4.2,base:1.15,sill:.06,H:4.1,back:'board',sides:'slat',steps:true},
    {seed:4102,bays:['slat','paper','slat','paper','slat'],w:b*2/5,depth:b*2,over:1.6,hip:2.9,rise:3.6,base:.02,sill:.02,H:3.35,back:'slat',sides:'slat',steps:false},
    {seed:4103,bays:['slat','paper','slat'],w:c*2/3,depth:c*2,over:1.45,hip:2.5,rise:1.6,base:.02,sill:.02,H:3.1,back:'slat',sides:'slat',steps:false}],up=[0,6.35,11.45];
  let parts={};rows.forEach((r,i)=>{parts=joined(parts,lifted(hall({colours:true,floor:false,lift:.55,plaster:true,shade:.82,...r}),up[i]));});
  const body=parts.body,q=rng(4104),{deck:Y,half:R}=tower;
  // Struts out of the third storey, a frame, and boards.
  const trim=new Model();for(const s of [-1,1])for(let i=0;i<5;i++){const u=lerp(-c,c,i/4),v=lerp(-R+.5,R-.5,i/4);pole(trim,q,[V(u,Y-3.1,s*c),V(v,Y-.42,s*(R-.5))],.13,.12,{sides:7,dark:.8,step:1.6});pole(trim,q,[V(s*c,Y-3.1,u),V(s*(R-.5),Y-.42,v)],.13,.12,{sides:7,dark:.8,step:1.6});}
  for(const v of [-R+.2,-R*.5,0,R*.5,R-.2]){beam(trim,q,V(-R,Y-.36,v),V(R,Y-.36,v),.24,.28,{dark:.8,step:2});beam(trim,q,V(v,Y-.20,-R),V(v,Y-.20,R),.20,.16,{dark:.8,step:2});}
  parts.body.add(pigment(trim,red,.3));
  for(let i=0;i<34;i++){const z=-R+(i+.5)*2*R/34;beam(body,q,V(-R-.06,Y-.05,z),V(R+.06,Y-.05,z),2*R/34*.95,.09,{kind:i%3?'grey':'brown',dark:q.in(.66,.95),step:2.6,warp:.002});}
  // Rail, open where a gangway lands on the east and the west side: 1.0 high, and names on it all the way round.
  const G=tower.gate;for(const [A,B] of [[V(-R,0,R),V(R,0,R)],[V(R,0,R),V(R,0,G)],[V(R,0,-G),V(R,0,-R)],[V(R,0,-R),V(-R,0,-R)],[V(-R,0,-R),V(-R,0,-G)],[V(-R,0,G),V(-R,0,R)]]){if(Math.abs(A[2])===G)beam(body,q,V(A[0],Y-.3,A[2]),V(A[0],Y+1.1,A[2]),.14,.14,{up:[0,0,1],dark:.62});if(Math.abs(B[2])===G)beam(body,q,V(B[0],Y-.3,B[2]),V(B[0],Y+1.1,B[2]),.14,.14,{up:[0,0,1],dark:.62});for(let i=0;i<8;i++){const p=mix(A,B,i/8);beam(body,q,V(p[0],Y-.3,p[2]),V(p[0],Y+(i%4?.86:1.10),p[2]),.12,.12,{up:[0,0,1],dark:.62});}for(const y of [.42,.82])beam(body,q,V(A[0],Y+y,A[2]),V(B[0],Y+y,B[2]),.09,.08,{dark:.66,step:2});
    if(A[2]!==B[2]||A[2]>0)for(let i=0;i<30;i++){if(q()<.18)continue;const p=mix(A,B,(i+.5)/30);tag(body,q,V(p[0]*1.012,Y+.40,p[2]*1.012));}}
  // The lamp house on the north side: four posts, one roof, and the light.
  const [hx,hz]=tower.house,lampHouse=lifted(hall({seed:4105,bays:['open'],w:3.4,depth:3.4,over:1.35,hip:2.2,rise:2.5,base:.14,sill:.02,H:3.0,colours:true,floor:false,steps:false,back:'open',sides:'open',lift:.7,plaster:true,shade:.86}),Y,[hx,hz]);parts=joined(parts,lampHouse);
  const lamp=new Model(),iron_=body;for(let i=0;i<8;i++){const t0=i/8*TAU,t1=(i+1)/8*TAU,p=(t,r,y)=>V(hx+Math.cos(t)*r,Y+y,hz+Math.sin(t)*r),n=unit(V(Math.cos((t0+t1)/2),0,Math.sin((t0+t1)/2)));for(const [r0,y0,r1,y1] of [[.42,.75,.66,1.15],[.66,1.15,.66,1.95],[.66,1.95,.40,2.3]])lamp.face('A2_paper',...[p(t0,r0,y0),p(t0,r1,y1),p(t1,r1,y1),p(t1,r0,y0)].map((v,k)=>lamp.vertex('A2_paper',v,n,[k>1?.9:.1,k%3?.1:.9],[1,1,1])));pole(iron_,q,[p(t0,.44,.72),p(t0,.69,1.15),p(t0,.69,1.95),p(t0,.42,2.33)],.022,.022,{sides:5,dark:.4,knots:0});}
  lathe8(body,q,hx,Y,hz);parts.lamp=lamp;
  // 상륜: an iron spire over all of it.
  const topY=Y+.16+3.1+2.5;pole(body,q,[V(hx,topY-.2,hz),V(hx,topY+2.3,hz)],.07,.03,{sides:7,dark:.3});for(let i=0;i<5;i++)hoop(body,q,V(hx,topY+.55+i*.28,hz),V(0,1,0),.30-i*.045,.05,.05,{sides:12});
  return parts;};
const lathe8=(m,q,x,Y,z)=>{block(m,q,V(x,Y+.24,z),[.62,.14,.62],{bevel:.12,dark:granite*.8});pole(m,q,[V(x,Y+.36,z),V(x,Y+.74,z)],.16,.22,{sides:8,dark:.6});};

// 망해탑, 아홉 층. One storey, stacked nine times and each time smaller: a gallery with its rail, seven bays
// of wall, and the eave. The names hang along the rail and under the eave on their cords.
export const storey={half:9,gallery:11.1,H:5.0,rise:7.4,eave:12.2};
const storeyOf=(seed,{names=1,foot=false}={})=>()=>{
  const {half:A,gallery:G,H}=storey,q=rng(seed+1);
  const parts=hall({seed,bays:['slat','paper','slat','door','slat','paper','slat'],w:A*2/7,depth:A*2,over:2.3,hip:5.6,rise:5.6,base:.02,sill:.02,H,colours:true,floor:false,steps:false,plaster:true,lift:.95,shade:.80,back:['slat','paper','slat','door','slat','paper','slat'],sides:['slat','slat'],gone:(x,z)=>Math.max(Math.abs(x),Math.abs(z))<7.2});
  const body=parts.body,trim=new Model();
  if(!foot){
    // 평좌: struts out of the wall below, a frame, boards laid outwards, a rail.
    for(const s of [-1,1])for(let i=0;i<8;i++){const u=lerp(-A+.6,A-.6,i/7),v=lerp(-G+.4,G-.4,i/7);pole(trim,q,[V(u,-1.5,s*(A-.7)),V(v,-.36,s*(G-.35))],.12,.10,{sides:6,dark:.74,step:2});pole(trim,q,[V(s*(A-.7),-1.5,u),V(s*(G-.35),-.36,v)],.12,.10,{sides:6,dark:.74,step:2});}
    for(const s of [-1,1]){beam(trim,q,V(-G,-.26,s*(G-.2)),V(G,-.26,s*(G-.2)),.24,.30,{dark:.8,step:2.4});beam(trim,q,V(s*(G-.2),-.26,-G),V(s*(G-.2),-.26,G),.24,.30,{dark:.8,step:2.4});}
    const n=54,d=2*G/n;for(let i=0;i<n;i++){const z=-G+(i+.5)*d;for(const s of [-1,1]){const inner=Math.abs(z)>A-.05?0:A-.1;if(!inner&&s>0)continue;beam(body,q,V(inner?s*inner:-G-.05,-.05,z),V(inner?s*(G+.05):G+.05,-.05,z),d*.94,.09,{kind:i%3?'grey':'brown',dark:q.in(.60,.92),step:2.6,warp:.002});}}
    // The south rail is open in the middle and near both ends, where a way comes up or a storm took it.
    const rail=(P,L,gaps)=>{let a=-L;for(const [u,v] of [...gaps,[L,L]]){if(u-a>.6){const k=Math.max(1,Math.round((u-a)/1.5));for(let i=0;i<=k;i++){const t=lerp(a,u,i/k);beam(body,q,P(t,-.3),P(t,i%2?.86:1.08),.13,.13,{up:[0,0,1],dark:.6});}for(const y of [.40,.80])beam(body,q,P(a,y),P(u,y),.09,.08,{dark:.64,step:2.4});}a=v;}};
    const E=G-.12;rail((t,y)=>V(t,y,E),E,[[-10.6,-6],[6,10.6]]);rail((t,y)=>V(t,y,-E),E,[]);rail((t,y)=>V(E,y,t),E,[[-1.7,1.7]]);rail((t,y)=>V(-E,y,t),E,[[-1.7,1.7]]);
    for(let side=0;side<4;side++)for(let i=0;i<44;i++){if(q()>.62*names)continue;const t=lerp(-E+.4,E-.4,(i+.5)/44);if(side===0&&Math.abs(Math.abs(t)-8.3)<2.4||side>1&&Math.abs(t)<1.8)continue;const p=side===0?V(t,.76,E+.05):side===1?V(t,.76,-E-.05):side===2?V(E+.05,.76,t):V(-E-.05,.76,t);tag(body,q,p,.30);}
  }
  // Under the eave, where the wind bells were, only the hooks; and more names, in rows, thicker toward the doors.
  for(const s of [-1,1])for(let i=0;i<40;i++){const t=lerp(-A+.3,A-.3,(i+.5)/40);if(q()<(1-.7*Math.abs(t)/A)*names){tag(body,q,V(t,H-.52,s*(A+.72)),.36);}if(q()<.4*names)tag(body,q,V(s*(A+.72),H-.52,t),.36);}
  parts.body.add(pigment(trim,red,.3));return parts;};
// The stone it stands on, two steps of it, and the stair up the middle of each side.
export const plinth={half:13.4,top:3.0};
const plinthOf=()=>{const m=new Model(),q=rng(4120),{half:R,top:Y}=plinth;
  for(const [r,y0,y1,s] of [[R,-1.6,1.5,.95],[R-1.7,1.5,Y,.8]]){for(const [a,b] of [[V(-r,y0,r),V(r,y0,r)],[V(r,y0,r),V(r,y0,-r)],[V(r,y0,-r),V(-r,y0,-r)],[V(-r,y0,-r),V(-r,y0,r)]])ashlar(m,q,a,b,y1-y0,{courses:Math.round((y1-y0)/.62),thick:.5,size:[1.0,2.0],batter:.03,dark:granite*.92,damp:.3,moss:.16});}
  for(const [r0,r1,y] of [[R-1.9,R,1.5],[8.6,R-1.7,Y]])for(let i=0;i<4;i++){const n=Math.round(2*r1/1.4);for(let k=0;k<n;k++){const t=lerp(-r1,r1,(k+.5)/n),mid=(r0+r1)/2;if(i>1&&Math.abs(t)>r0)continue;const p=i===0?[t,mid]:i===1?[t,-mid]:i===2?[mid,t]:[-mid,t];block(m,q,V(p[0],y-.08,p[1]),i<2?[r1/n-.006,.09,(r1-r0)/2]:[(r1-r0)/2,.09,r1/n-.006],{bevel:.1,chips:2,rough:.015,n:[2,1,3],faces:16,blind:[0,-1,0],dark:granite*q.in(.8,1),moss:.14});}}
  for(let i=0;i<14;i++){const y=Y*(14-i)/15;block(m,q,V(0,y-.2,R-1.7+.2+i*.42),[2.1,.22,.24],{bevel:.12,chips:3,rough:.015,n:[4,1,1],dark:granite*.95,moss:.12});}
  return {body:m};};
// 상륜: the mast over the ninth roof. The rings are wood now; the bronze ones went with the bells.
const mastOf=()=>{const m=new Model(),q=rng(4121);block(m,q,V(0,.45,0),[1.1,.45,1.1],{bevel:.16,dark:granite*.8});pole(m,q,[V(0,.4,0),V(.04,6,0),V(0,12,0)],.24,.09,{sides:9,dark:.45,step:2});
  for(let i=0;i<9;i++)hoop(m,q,V(0,2.2+i*.86,0),V(0,1,0),1.10-i*.085,.10,.12,{sides:20});for(let i=0;i<9;i+=2)for(const a of [0,1.571])beam(m,q,V(-Math.cos(a)*(1.1-i*.085),2.2+i*.86,-Math.sin(a)*(1.1-i*.085)),V(Math.cos(a)*(1.1-i*.085),2.2+i*.86,Math.sin(a)*(1.1-i*.085)),.07,.07,{dark:.5});
  for(const [x,z] of [[1,1],[-1,1],[1,-1],[-1,-1]])cord(m,q,[V(0,10.2,0),V(x*1.5,4.6,z*1.5),V(x*3.3,.2,z*3.3)],.035,{sides:4});return {body:m};};
// 비계: half a storey of the climb. Boards at a slope a loaded back can take, on poles lashed to poles.
export const flight={half:1.5,run:7.6,rise:3.7};
const flightOf=seed=>()=>{const m=new Model(),q=rng(seed),{half:W,run:L,rise:H}=flight,at=t=>V(0,H*t,lerp(-L/2,L/2,t));
  const n=30;for(let i=0;i<n;i++){const p=at((i+.5)/n);beam(m,q,add(p,V(-W-q.in(.02,.16),-.05,0)),add(p,V(W+q.in(.02,.16),-.05,0)),L/n*.92,.08,{up:unit(V(0,L,-H)),kind:i%4===2?'brown':'grey',dark:q.in(.6,1),step:1.4,warp:.006});if(i%3===1)beam(m,q,add(p,V(-W+.1,.02,0)),add(p,V(W-.1,.02,0)),.07,.05,{dark:.6});}
  for(const x of [-W+.2,W-.2])pole(m,q,[add(at(-.02),V(x,-.22,0)),add(at(1.02),V(x,-.22,0))],.13,.12,{sides:6,dark:.6,step:1.8});
  for(const s of [-1,1])for(let i=0;i<4;i++){const p=at((i+.25)/3.5),x=s*(W+.12);pole(m,q,[add(p,V(x-s*q.in(.05,.3),-4.6,q.in(-.2,.2))),add(p,V(x,0,0)),add(p,V(x-s*.05,q.in(1.2,2.5),q.in(-.1,.1)))],.12,.07,{sides:6,dark:q.in(.5,.72),step:2.4,kind:'grey'});if(i)for(const y of [.95,-3.4]){const o=at((i-.75)/3.5);pole(m,q,[add(o,V(x,y,0)),add(p,V(x,y,0))],.055,.05,{sides:5,dark:.62,step:2.4,kind:'grey'});}if(i<3){const o=at((i+1.25)/3.5);pole(m,q,[add(p,V(x,-3.4,0)),add(o,V(x,-.3,0))],.055,.05,{sides:5,dark:.55,step:3});}}
  for(let i=0;i<4;i++){const p=at((i+.25)/3.5);for(const y of [-3.4])pole(m,q,[add(p,V(-W-.3,y,0)),add(p,V(W+.3,y,0))],.06,.05,{sides:5,dark:.6,step:2.4});}
  return {body:m};};

// One square of the scaffold: boards, ledgers, and the poles they are lashed to.
export const stagePart={half:1.7,length:3.3};
const stageOf=seed=>()=>{const m=new Model(),q=rng(seed),{half:W,length:L}=stagePart;
  for(let i=0;i<13;i++){const z=-L/2+(i+.5)*L/13;beam(m,q,V(-W-q.in(0,.1),-.05,z),V(W+q.in(0,.1),-.05,z),L/13*.94,.09,{kind:i%5===2?'brown':'grey',dark:q.in(.6,1),step:1.4,warp:.006});}
  for(const x of [-W+.2,0,W-.2])pole(m,q,[V(x,-.2,-L/2-.1),V(x,-.2,L/2+.1)],.10,.09,{sides:6,dark:.6,step:1.6});
  for(const [s,t] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const x=s*(W-.08),z=t*(L/2-.1);pole(m,q,[V(x+q.in(-.15,.15),-4.5,z+q.in(-.1,.1)),V(x,-.1,z)],.12,.10,{sides:6,dark:q.in(.5,.72),step:2.4,kind:'grey'});}
  for(const y of [-3.2]){for(const s of [-1,1]){pole(m,q,[V(-W-.3,y,s*(L/2-.1)),V(W+.3,y,s*(L/2-.1))],.055,.05,{sides:5,dark:.6,step:2.4,kind:'grey'});pole(m,q,[V(s*(W-.08),y+.1,-L/2-.2),V(s*(W-.08),y+.1,L/2+.2)],.055,.05,{sides:5,dark:.6,step:2.4,kind:'grey'});}pole(m,q,[V(-W,y,L/2),V(W,y+3.1,L/2)],.05,.045,{sides:5,dark:.55,step:3});}
  return {body:m};};

// What the scaffold stands on: nine metres of poles, spliced to the nine above.
const legsOf=()=>{const m=new Model(),q=rng(4133),{half:W,length:L}=stagePart,H=9;
  for(const [s,t] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const x=s*(W-.08),z=t*(L/2-.1),a=q.in(-.18,.18);pole(m,q,[V(x+a,-H-.7,z),V(x,-H*.5,z+a),V(x-a,.7,z)],.14,.11,{sides:6,dark:q.in(.5,.72),step:2.6,kind:'grey'});hoop(m,q,V(x-a*.8,.1,z),V(0,1,0),.13,.05,.05,{sides:6});}
  for(const y of [-2.6,-6.0]){for(const s of [-1,1]){pole(m,q,[V(-W-.4,y,s*(L/2-.1)),V(W+.4,y,s*(L/2-.1))],.06,.05,{sides:5,dark:.6,step:2.4,kind:'grey'});pole(m,q,[V(s*(W-.08),y+.1,-L/2-.3),V(s*(W-.08),y+.1,L/2+.3)],.06,.05,{sides:5,dark:.6,step:2.4,kind:'grey'});}pole(m,q,[V(-W,y-2.8,L/2),V(W,y+2.6,L/2)],.05,.045,{sides:5,dark:.55,step:3});}
  return {body:m};};

// 구름다리: a gangway in the air. One span, its rails, and either a strut or the long legs of a trestle that has been mended with whatever came ashore.
export const gangway={half:1.35,length:6.2,legs:17};
const gangwayOf=(legs=false)=>()=>{const m=new Model(),q=rng(legs?4007:4006),{half:W,length:L,legs:D}=gangway;
  for(let i=0;i<24;i++){const z=-L/2+(i+.5)*L/24;beam(m,q,V(-W-q.in(.02,.12),-.05,z),V(W+q.in(.02,.12),-.05,z),L/24*.92,.09,{kind:i%4===1?'brown':'grey',dark:q.in(.62,1),step:1.4,warp:.006});}
  for(const x of [-W+.25,0,W-.25])beam(m,q,V(x,-.22,-L/2),V(x,-.22,L/2),.17,.26,{dark:.62,step:1.6});
  for(const s of [-1,1]){for(let i=0;i<4;i++){const z=-L/2+.2+i*(L-.4)/3;beam(m,q,V(s*W,-.30,z),V(s*W+q.in(-.03,.03),i%3?.92:1.04,z),.11,.11,{up:[0,0,1],dark:.6});}for(const y of [.46,.86])pole(m,q,[V(s*W,y+q.in(-.03,.03),-L/2-.05),V(s*W+q.in(-.03,.03),y-.03,0),V(s*W,y+q.in(-.03,.03),L/2+.05)],.05,.045,{sides:5,dark:.66,kind:'grey',step:.8});}
  if(legs)for(const z of [-.9,.9]){const P=(s,t)=>V(s*lerp(W-.15,2.9,t),-.34-t*D,z+Math.sign(z)*t*1.5);
    for(const s of [-1,1])pole(m,q,[P(s,0),P(s,.5),P(s,1)],.15,.19,{sides:7,dark:.55,step:1.6});
    for(let i=1;i<5;i++){const t=i/5;beam(m,q,P(-1,t),P(1,t),.15,.10,{up:[0,0,1],dark:.6,step:1.6});if(i<4){beam(m,q,P(-1,t),P(1,t+.2),.11,.07,{up:[0,0,1],dark:.72,step:1.6});rope(m,q,[P(1,t),V(P(1,t)[0]-.2,P(1,t)[1]-.1,P(1,t)[2]+.1)],.03,{strands:2,sides:4,step:.1});}}}
  else for(const s of [-1,1])pole(m,q,[V(s*(W-.2),-.3,-L/2+.3),V(s*(W-.3),-1.5,0),V(s*(W-.2),-.3,L/2-.3)],.07,.07,{sides:6,dark:.6,step:.9});
  return {body:m};};
// 물막이 석축: the face of a mole or a quay, big rubble laid wet, green where the tide reaches. Its top is flush with the origin.
export const quayFace={L:4.1,H:3.0};
const seawall=seed=>()=>{const m=new Model(),q=rng(seed),{L,H}=quayFace;
  dryWall(m,q,V(-L/2,-H,.0),V(L/2,-H,.0),{height:H+.06,thick:1.0,size:[.42,1.15],flat:[.50,.86],moss:.26,batter:.10,dark:.86});
  for(let i=0;i<5;i++)boulder(m,seed*9+i,V((i-2)*.84+q.in(-.2,.2),-H+q.in(.2,.75),.95+q.in(0,.6)),V(q.in(.45,.8),q.in(.35,.55),q.in(.4,.7)),{level:1,moss:.4,dark:granite*q.in(.36,.5)});return {body:m};};
// 굴 덕: split stakes in the mud, a rail along them, and strings of shell grown over everything the tide covers.
const oysterRack=seed=>()=>{const m=new Model(),q=rng(seed);
  for(const z of [-.42,.42]){for(let i=0;i<5;i++){const x=-2.1+i*1.05+q.in(-.08,.08);pole(m,q,[V(x,-.7,z+q.in(-.05,.05)),V(x+q.in(-.06,.06),q.in(.62,.86),z)],.038,.030,{sides:5,dark:.5,kind:'grey'});}
    pole(m,q,[V(-2.35,.52+q.in(-.03,.03),z),V(0,.54,z),V(2.35,.50+q.in(-.03,.03),z)],.032,.028,{sides:5,dark:.55,kind:'grey'});}
  for(let i=0;i<9;i++){const x=-2.0+i*.5+q.in(-.05,.05);pole(m,q,[V(x,.56,-.55),V(x+q.in(-.04,.04),.57,.55)],.020,.017,{sides:4,dark:.6,kind:'grey'});
    for(let k=0;k<4;k++)boulder(m,seed*17+i*5+k,V(x+q.in(-.06,.06),.44-q.in(0,.32),-.42+k*.28+q.in(-.05,.05)),V(q.in(.05,.09),q.in(.05,.11),q.in(.04,.07)),{level:0,moss:.05,dark:granite*q.in(.7,1.25),rough:.12});}
  for(let i=0;i<14;i++)boulder(m,seed*23+i,V(q.in(-2.2,2.2),q.in(.0,.03),q.in(-.7,.7)),V(q.in(.05,.10),q.in(.02,.05),q.in(.04,.08)),{level:0,moss:0,dark:granite*q.in(.8,1.3)});
  return {body:m};};
// 독살: a low bow of stones across the flats. The tide comes in over it and the fish stay behind.
export const weir={L:6.6,H:1.25,bow:.55};
const weirOf=(seed,broken=false)=>()=>{const m=new Model(),q=rng(seed),{L,H,bow}=weir,at=t=>V((t-.5)*L,0,bow*(1-4*(t-.5)**2)-bow*.5);
  for(let k=0;k<4;k++)for(let i=0,n=[9,10,9,10][k];i<n;i++){const t=(i+.5+(k%2?.0:.0)+q.in(-.12,.12))/n;if(broken&&Math.abs(t-.62)<.15&&k>(Math.abs(t-.62)<.09?0:1))continue;const p=at(t),w=.62-.07*k;for(const side of k<3?[-1,1]:[0])boulder(m,seed*7+k*40+i*2+(side>0),add(p,V(0,.12+k*.31+q.in(-.03,.03),side*w*.55)),V(L/n*.60,.21,(k===3?.54:.38)*q.in(.9,1.12)),{flat:k===3?.8:.5,level:1,round:.16,moss:k<2?.45:.12,dark:granite*[.42,.5,.62,.74][k],yaw:q.in(-.25,.25)});}
  for(let i=0;i<7;i++){const t=q.in(.05,.95),p=at(t),s=q.sign();boulder(m,seed*9+i,add(p,V(0,.02,s*q.in(.8,1.3))),V(q.in(.2,.42),q.in(.12,.22),q.in(.2,.35)),{level:1,moss:.4,dark:granite*.44});}return {body:m};};
// 매듭 표식: a stake, a strip of sail tied to it, and a knot only one village ties.
const knotMark=()=>{const m=new Model(),q=rng(4072);pole(m,q,[V(0,-.4,0),V(.05,.9,0),V(-.02,1.86,.02)],.052,.040,{sides:7,dark:.95,kind:'grey'});for(let k=0;k<6;k++)rope(m,q,range(9,i=>{const a=i/8*TAU;return V(.015+Math.cos(a)*.066,1.40+k*.036,Math.sin(a)*.066);}),.017,{strands:2,sides:4,step:.08,dark:1.5});
  for(const [x,y,z,l] of [[.07,1.42,.04,.52],[-.05,1.44,.06,.40]])rope(m,q,[V(x*.6,y,z),V(x*2.2,y-l*.3,z+.05),V(x*1.6,y-l,z+.02)],.018,{strands:2,sides:4,step:.08,dark:1.5});
  sheet(m,(u,v)=>V(.05+u*.62,1.72-.05*u-v*.20-.16*u*u,.02+.07*Math.sin(u*5+v)),{nu:7,nv:2,name:'A2_cloth',tint:()=>[1.25,.52,.34],scale:[.6,.3]});return {body:m};};
// 해식굴: a mouth the waves have worn, black two steps in.
export const mouthSize={half:2.15,high:3.5,deep:2.6};
const caveMouth=()=>{const m=new Model(),q=rng(4080),{half:W,high:H,deep:D}=mouthSize,ring=a=>V(Math.cos(a)*(W+.75),.1+Math.sin(a)*(H+.55),0);
  // The lip: the wall itself swells round the opening, then breaks inward over the dark.
  const wob=(x,y,z)=>Math.sin(x*1.9+y*2.7+z)*.5+Math.sin(x*4.3-z*3.1+y*1.7)*.28+Math.sin(y*7.1+x*2.3)*.16+Math.sin(z*6.7+x*8.3+y*5.1)*.12,
    run=[[2.3,-1.5],[1.7,-.75],[1.15,-.18],[.62,.22],[.22,.34],[0,.12],[-.06,-.45],[-.02,-1.1]],
    mouth=v=>{const a=(-.04+1.08*v)*Math.PI,c=Math.cos(a),e=Math.sin(a),n=wob(c*2.6,e*2.6,1);return [c*(W+.05+.34*n),Math.max(-.5,e*(H+.42*n)),c,e];};
  // Bedded like the wall it opens in: course by course, some out, some gone.
  sheet(m,(u,v)=>{const k=u*(run.length-1),i=Math.min(run.length-2,Math.floor(k)),f=k-i,off=(run[i][0]*(1-f)+run[i+1][0]*f)*.86,z=run[i][1]*(1-f)+run[i+1][1]*f,[x,y,c,e]=mouth(v),h=y+e*off,bed=h*1.55+Math.sin(h*1.7)*.5+x*.08,n=Math.floor(bed),t=bed-n,r=Math.abs(Math.sin(n*12.9898+(x<0?3.1:0))*43758.5453)%1,b=Math.abs(Math.sin(n*4.1+Math.floor(x*.7+n*.4)*7.7)*9631.7)%1,seam=t<.16?-.22:0,k2=Math.min(1,off*1.3+.18);
    return V(x+c*off+c*((r-.5)*.5+seam)*k2,Math.max(-.5,h),z+((r-.4)*.62+(b-.5)*.36+seam)*k2);},{nu:25,nv:84,name:'A2_stone',tint:(u,v,p)=>{const n=Math.floor(p[1]*1.55+Math.sin(p[1]*1.7)*.5+p[0]*.08),r=Math.abs(Math.sin(n*12.9898)*43758.5453)%1,k=(.30+.20*r)*(u<.6?1:1-.92*Math.min(1,(u-.6)/.3));return r>.66?[k*1.12,k*.88,k*.62]:[k*.96,k*.92,k*.86];},scale:[2.4,2.4],flip:true});
  sheet(m,(u,v)=>{const [x,y]=mouth(v),r=1.04-1.04*u;return V(x*r,.0+y*r+(1-r)*.6,-.72-.5*u);},{nu:5,nv:30,name:'A2_stone',tint:u=>{const k=.003*(1-u);return [k*.7+.0004,k*.9+.0004,k*1.2+.0005];},scale:[3,3],flip:true});
  for(let i=0;i<5;i++)boulder(m,4130+i,V((i-2)*.95+q.in(-.2,.2),.0,1.3+q.in(-.2,.7)),V(q.in(.25,.5),q.in(.10,.2),q.in(.25,.4)),{level:1,moss:.1,dark:granite*.3});return {body:m};};
// 그물 매듭: what holds the ship up. Three stakes driven together and wound with every rope there was; wet nets hang off it.
const netKnot=()=>{const m=new Model(),q=rng(4210);
  for(const a of [0,2.1,4.3])pole(m,q,[V(Math.cos(a)*.62,-.4,Math.sin(a)*.62),V(Math.cos(a)*.10,1.45,Math.sin(a)*.10),V(-Math.cos(a)*.34,2.75,-Math.sin(a)*.34)],.13,.09,{sides:7,dark:.55,kind:'grey'});
  for(let k=0;k<13;k++){const y=1.02+k*.075,r=.30+.17*Math.sin(k/12*Math.PI)+q.in(-.02,.03),t=q.in(-.05,.05);rope(m,q,range(13,i=>{const a=i/12*TAU+k;return V(Math.cos(a)*r,y+t*Math.cos(a*1+k)+.03*Math.sin(a*2),Math.sin(a)*r);}),.055,{strands:2,sides:5,step:.12,dark:q.in(.7,1.15)});}
  for(let i=0;i<7;i++){const a=i/7*TAU+q.in(-.2,.2),l=q.in(1.0,1.7);rope(m,q,[V(Math.cos(a)*.36,1.3,Math.sin(a)*.36),V(Math.cos(a)*.62,.95,Math.sin(a)*.62),V(Math.cos(a)*l*.6,.35,Math.sin(a)*l*.6),V(Math.cos(a+.3)*l,.04,Math.sin(a+.3)*l)],.030,{strands:2,sides:4,step:.14,dark:.8});}
  net(m,q,(u,v)=>{const a=u*4.4+.4,r=.34+v*(.75+.18*Math.sin(u*11));return V(Math.cos(a)*r,1.35-v*1.28+.08*Math.sin(u*17)*v,Math.sin(a)*r);},{nu:15,nv:9,r:.010,dark:.62});return {body:m};};
// 바위문: an arch the water left standing. One walks through it, so it has two faces. Three shapes nobody confuses in the dark.
export const riftSize={a:{W:1.05,H:4.3,T:1.0,lean:.5},b:{W:2.3,H:2.5,T:1.15,lean:-.1},c:{W:1.6,H:3.1,T:.95,lean:0,round:true}};
const rift=(seed,{W,H,T,lean,round})=>()=>{const m=new Model(),q=rng(seed);
  const hash=n=>Math.abs(Math.sin(n*12.9898+seed)*43758.5453)%1,path=v=>{const a=(-.03+1.06*v)*Math.PI,c=Math.cos(a),e=Math.sin(a),p=round?1:.62,x=Math.sign(c)*Math.abs(c)**p*(W+T*.62),y=e<0?e*.8:e**(round?.86:p)*(H+T*.5)*(1+.10*Math.sin(c*2.3+seed));return [x*(round?1+.30*Math.sin(Math.max(0,e)*Math.PI*.8):1)+lean*Math.max(0,e)**1.4,y,c,Math.max(0,e)];};
  sheet(m,(u,v)=>{const [x,y,c,e]=path(v),a=u*Math.PI*2,foot=(1-e)**2,r=T*(1+.75*foot+.16*Math.sin(v*17+seed)),out=Math.cos(a),side=Math.sin(a),sq=1/Math.max(Math.abs(out),Math.abs(side))**.55;
    const ox=out*r*(out>0?1.35:.72)*sq,oz=side*r*1.12*sq,h=y+e*ox,bed=h*1.7+Math.sin(h*1.3+seed)*.6+x*.10,n=Math.floor(bed),t=bed-n,joint=Math.floor(x*.9+oz*.8+n*.6),k=(hash(n)-.5)*.72+(hash(n*3+joint*7)-.5)*.5+(t<.17?-.26:0)+Math.sin(x*3.1+oz*2.3+h*1.9)*.07;
    return V(x+c*ox*(1+.2*k)+c*k*.62*(out>0?1:.4),Math.max(-.6,h),oz*(1+.40*k)+Math.sign(side)*k*.40);},{nu:30,nv:76,name:'A2_stone',tint:(u,v,p)=>{const n=Math.floor(p[1]*1.7+Math.sin(p[1]*1.3+seed)*.6+p[0]*.10),r=hash(n),k=.26+.20*r,w=.5+.5*Math.min(1,Math.max(0,p[1])/.6);return r>.7?[k*1.10*w+.05,k*.90*w+.05,k*.68*w+.05]:[k*.92*w+.03,k*.93*w+.05,k*.92*w+.06];},scale:[2.4,2.4],flip:true});
  for(let i=0;i<7;i++){const s=i%2?1:-1;boulder(m,seed*3+i,V(s*(W+T+q.in(-.1,1.1)),.02,q.in(-1.3,1.3)),V(q.in(.28,.62),q.in(.14,.34),q.in(.28,.5)),{level:1,moss:.1,dark:granite*.34});}
  return {body:m};};
export default {
  'rift-a':{make:rift(4201,riftSize.a),bake:{rays:14,reach:1.4}},'rift-b':{make:rift(4202,riftSize.b),bake:{rays:14,reach:1.4}},'rift-c':{make:rift(4203,riftSize.c),bake:{rays:14,reach:1.4}},
  'net-knot':{make:netKnot,bake:small},
  'sea-cave':{make:caveMouth,bake:{rays:14,reach:1.6}},
  'tide-weir':{make:weirOf(4070),bake:small},'tide-weir-gap':{make:weirOf(4071,true),bake:small},'knot-mark':{make:knotMark,bake:small},
  'oyster-rack':{make:oysterRack(4100),bake:small},'oyster-rack-b':{make:oysterRack(4101),bake:small},seawall:{make:seawall(4096),bake:small},'seawall-b':{make:seawall(4097),bake:small},
  wharf:{make:wharfOf(),bake:small},'wharf-end':{make:wharfOf(true),bake:small},gangway:{make:gangwayOf(),bake:small},'gangway-legs':{make:gangwayOf(true),bake:small},fisher:{make:fisher(false,4003),bake:small},'fisher-sail':{make:fisher(true,4004),bake:small},homeboat:{make:home,bake:small},wreck:{make:wreck,bake:broad},bones:{make:bones,bake:small},
  'net-rack':{make:netRack(4020),bake:small},'net-heap':{make:netHeap,bake:small},
  'port-house':{make:port(4030),bake:broad},'port-house-b':{make:port(4031,{W:4.3,D:2.5,rise:1.6}),bake:broad},boathouse:{make:port(4032,{shed:true,W:5.0,D:3.6,eave:2.6,rise:2.1}),bake:broad},'port-ruin':{make:port(4033,{ruin:true,doorless:true,dark:.9}),bake:broad},'moon-house':{make:port(4034,{doorless:true,dark:.86}),bake:broad},
  ironless:{make:ironless(false),bake:small},'ironless-down':{make:ironless(true),bake:small},
  'bamboo-a':{make:bamboo(4040),bake:{rays:10,reach:.6}},'bamboo-b':{make:bamboo(4041,{n:5,R:.8,H:[7.4,10]}),bake:{rays:10,reach:.6}},'bamboo-c':{make:bamboo(4042,{n:9,R:1.35,H:[9,12.4],lean:.7}),bake:{rays:10,reach:.6}},
  tablets:{make:tablets(4045),bake:small},'tablets-low':{make:tablets(4046,2,1.8),bake:small},'sea-lamp':{make:seaLamp,bake:small},signal:{make:signal,bake:small},anchor:{make:anchor,bake:small},'salt-pan':{make:saltPan,bake:small},'step-a':{make:stepStone(4060),bake:small},'step-b':{make:stepStone(4061),bake:small},
  storey:{make:storeyOf(4110),bake:{rays:10,reach:1.8,first:[.42,.008],ratios:[.24,.07],errors:[.07,.16]}},'storey-foot':{make:storeyOf(4111,{foot:true,names:.7}),bake:{rays:10,reach:1.8,first:[.42,.008],ratios:[.24,.07],errors:[.07,.16]}},plinth:{make:plinthOf,bake:broad},mast:{make:mastOf,bake:broad},flight:{make:flightOf(4130),bake:broad},stage:{make:stageOf(4131),bake:broad},'stage-b':{make:stageOf(4132),bake:broad},'stage-legs':{make:legsOf,bake:broad},
  tower:{make:towerOf,bake:{rays:12,reach:1.6,first:[.5,.006],ratios:[.34,.16],errors:[.05,.07]}},
};
