// 3막 · what holds up a town from below, what a fire leaves, and where an army slept.
import {add,beam,block,cord,fbm,iron,Model,pole,range,rng,rope,sheet,TAU} from './lib.mjs';
import {bundle} from './craft.mjs';
import {granite} from './town.mjs';

const V=(x,y,z)=>[x,y,z],small={rays:14,reach:.6};
// 진목: a squared post of black oak driven into the rock. A face cut on one side,
// a cord round its neck, the grain still damp.
const stake=()=>{const m=new Model(),glow=new Model(),q=rng(2401);
  beam(m,q,V(0,-.3,0),V(0,1.72,0),.34,.34,{up:[0,0,1],dark:.42,bevel:.22,step:.25,hewn:.05});beam(m,q,V(0,1.70,0),V(0,1.84,0),.42,.42,{up:[0,0,1],dark:.34,bevel:.3,step:1});
  for(const s of [-1,1])beam(m,q,V(s*.035,1.42,.175),V(s*.12,1.46,.175),.05,.03,{up:[0,0,1],dark:.12,step:1,warp:0});beam(m,q,V(0,1.40,.18),V(0,1.22,.19),.05,.05,{up:[0,0,1],dark:.5,step:1,warp:0});beam(m,q,V(-.08,1.12,.175),V(.08,1.12,.175),.03,.03,{up:[0,0,1],dark:.12,step:1,warp:0});
  for(let k=0;k<4;k++)rope(m,q,range(17,i=>{const a=i/16*TAU,r=.225;return V(Math.max(-.19,Math.min(.19,Math.cos(a)*r)),.92+k*.035,Math.max(-.19,Math.min(.19,Math.sin(a)*r)));}),.018,{strands:2,sides:4,step:.12});
  for(let i=0;i<5;i++){const y=.74-i*.115;for(const [a,b] of [[[-.06,y],[.06,y-.02]],[[.0,y+.03],[.0,y-.05]]])beam(glow,q,V(a[0],a[1],.176),V(b[0],b[1],.176),.014,.008,{up:[0,0,1],step:1,warp:0,name:'A3_ink'});}
  for(const [x,z,r] of [[-.30,.06,.17],[.26,.18,.15],[.05,-.32,.18],[.24,-.2,.12],[-.14,.32,.12]])block(m,q,V(x,.05,z),[r,.12,r*.8],{yaw:q()*3,bevel:.4,dark:granite*.7});
  return {body:m,ink:glow};};
// 나무 홈통: a flume on trestles, six metres of it, jointed end to end.
const flume=(broken=false)=>()=>{const m=new Model(),q=rng(broken?2403:2402),L=3;
  for(const x of broken?[-2.4,.2]:[-2.4,0,2.4]){for(const s of [-1,1])pole(m,q,[V(x,-2.4,s*.95),V(x,.0,s*.52)],.10,.085,{sides:7,dark:.55});beam(m,q,V(x,-.02,-.78),V(x,-.02,.78),.16,.14,{dark:.55});beam(m,q,V(x,-1.4,-.86),V(x,-1.4,.86),.09,.10,{dark:.5});}
  const end=broken?.9:L;for(let i=0;i<3;i++)beam(m,q,V(-L,.10,-.36+i*.36),V(end-(broken?q()*.7:0),.10,-.36+i*.36),.35,.07,{dark:.5,moss:.3});for(const s of [-1,1])for(let k=0;k<2;k++)beam(m,q,V(-L,.24+k*.24,s*.56),V(end-(broken?q()*1.1:0),.24+k*.24,s*.56),.08,.23,{dark:q.in(.46,.6),moss:.35});
  for(let x=-2.7;x<end;x+=1.35)for(const s of [-1,1])iron(m,q,[V(x,.02,s*.62),V(x,.55,s*.62)],.05,.02);return {body:m};};
// 매단 짐: a pallet of planks on four chains, loaded, two metres and a half across.
const pallet=(load=true)=>()=>{const m=new Model(),q=rng(2404);for(const z of [-1.0,0,1.0])beam(m,q,V(-1.5,-.12,z),V(1.5,-.12,z),.15,.16,{dark:.6});for(let i=0;i<9;i++)beam(m,q,V(-1.36+i*.34,0,-1.35),V(-1.36+i*.34,0,1.35),.32,.07,{kind:i%3?'brown':'grey',dark:q.in(.62,.85)});
  if(load){for(const [x,y,z,a,b,c] of [[-.8,.04,-.7,.40,.28,.36],[.1,.04,-.75,.38,.26,.32],[.9,.04,-.6,.36,.30,.36]])bundle(m,q,V(x,y,z),[a,b,c],{yaw:q.in(-.2,.2)});}
  for(const [x,z] of [[-1.4,-1.2],[1.4,-1.2],[-1.4,1.2],[1.4,1.2]])rope(m,q,[V(x,-.05,z),V(x*.55,1.6,z*.55),V(x*.10,3.3,z*.10)],.026,{strands:2,sides:4,step:.4,dark:.7});rope(m,q,[V(0,3.3,0),V(.02,6.5,0),V(0,9.5,0)],.045,{strands:2,sides:4,step:.6,dark:.6});iron(m,q,[V(-.16,3.3,0),V(0,3.5,0),V(.16,3.3,0)],.06,.05);return {body:m};};
// 하역판: the long loading floor. Hung high on its ropes it is a load; let down, it lies across.
const deck=(high)=>()=>{const m=new Model(),q=rng(2420),y=high?3.3:0;for(const z of [-1.15,0,1.15])beam(m,q,V(-5.3,y-.16,z),V(5.3,y-.16,z),.22,.24,{dark:.55});
  for(let i=0;i<26;i++)beam(m,q,V(-5.2+i*.416,y,-1.5+q.in(-.05,.05)),V(-5.2+i*.416,y,1.5+q.in(-.05,.05)),.39,.08,{kind:i%4?'brown':'grey',dark:q.in(.55,.85)});
  for(const s of [-1,1])for(const x of [-4.8,-1.6,1.6,4.8])pole(m,q,[V(x,y,s*1.42),V(x,y+.42,s*1.42)],.05,.045,{sides:6,dark:.6});
  bundle(m,q,V(-3.6,y+.04,-.85),[.40,.28,.36],{yaw:.1});bundle(m,q,V(3.7,y+.04,.85),[.40,.28,.36],{yaw:-.2});
  for(const s of [-1,1]){const x=s*4.2;for(const z of [-1.3,1.3])rope(m,q,[V(x,y-.05,z),V(x-s*.2,y+(high?1.8:1.4),z*.5),V(x-s*.3,y+3.4,0)],.034,{strands:2,sides:4,step:.6,dark:.7});rope(m,q,[V(x-s*.3,y+3.4,0),V(x-s*.3,y+8,0),V(x-s*.3,18,0)],.05,{strands:2,sides:4,step:.9,dark:.6});}
  return {body:m};};
// 빛받이: a cedar grown out of a stack of bowls is bowl-tree; this is the chock the rope is tied to.
const cleat=()=>{const m=new Model(),q=rng(2421);for(const x of [-.5,.5]){pole(m,q,[V(x,-.2,0),V(x,1.7,0)],.13,.11,{sides:8,dark:.6});block(m,q,V(x,.12,0),[.26,.14,.26],{bevel:.3,dark:granite*.7});}pole(m,q,[V(-.85,1.2,0),V(.85,1.2,0)],.10,.10,{sides:8,dark:.75});
  for(let k=0;k<5;k++)cord(m,q,Array.from({length:9},(_,i)=>{const a=i/8*TAU;return V(-.24+k*.11,1.2+Math.cos(a)*.15,Math.sin(a)*.15);}),.03,{sides:5});rope(m,q,[V(.2,1.32,-.1),V(.25,5,-1.4),V(.3,11,-3.4)],.045,{strands:2,sides:4,step:.6,dark:.6});return {body:m};};
// 탄 집: what stands after a roof has come down. Three bays, some of their posts.
const burnt=(seed,keep)=>()=>{const m=new Model(),q=rng(seed),char={dark:.10,warm:.8,hewn:.12};
  for(let i=0;i<4;i++)for(const z of [-1.8,1.8]){const x=-3.9+i*2.6;block(m,q,V(x,.10,z),[.28,.17,.28],{bevel:.3,dark:granite*.62});const h=keep[(i*2+(z>0?1:0))%keep.length];if(h)pole(m,q,[V(x,.2,z),V(x+q.in(-.05,.05),h,z+q.in(-.06,.06))],.13,h>2.4?.11:.05,{sides:8,step:.25,...char});}
  for(let i=0;i<14;i++){const s=i/14;block(m,q,V(-4.5+s*9.2,.02,(i%2?-2.3:2.3)+q.in(-.12,.12)),[.36,.14,.26],{yaw:q()*.4,bevel:.35,dark:granite*.55});}
  beam(m,q,V(-3.9,2.75,-1.8),V(1.4,2.72,-1.8),.17,.2,{...char});beam(m,q,V(-3.9,2.72,-1.8),V(-1.2,.25,1.2),.15,.17,{...char});beam(m,q,V(1.4,2.7,-1.8),V(3.6,.22,.4),.15,.17,{...char});beam(m,q,V(-1.3,.16,.9),V(2.6,.24,1.7),.16,.16,{...char});
  for(let i=0;i<7;i++)pole(m,q,[V(-3+i*.95,.12+q()*.1,q.in(-1.3,1.2)),V(-2.6+i*.9,.18+q()*.4,q.in(-1.6,1.6))],.045,.02,{sides:5,...char});
  for(let i=0;i<34;i++){const x=q.in(-4,4),z=q.in(-2.1,2.1);block(m,q,V(x,.05+q()*.1,z),[.15,.02,.12],{yaw:q()*6,pitch:q.in(-.5,.5),roll:q.in(-.5,.5),bevel:.2,chips:0,n:[1,1,1],name:'A2_tile',dark:.38});}
  return {body:m};};
// 군막: hemp over a ridge pole, one flap tied back.
const tent=(open=true)=>()=>{const m=new Model(),q=rng(open?2408:2409),L=2.5,W=1.95,H=2.5;for(const z of [-L,L]){pole(m,q,[V(0,-.1,z),V(0,H+.2,z)],.055,.05,{sides:7,dark:.7});}pole(m,q,[V(0,H,-L-.3),V(0,H,L+.3)],.05,.045,{sides:7,dark:.7});
  const c=(x,z)=>{const g=.62+.5*fbm(x*1.7,z*1.3,2,3);return [.52*g,.50*g,.44*g];};
  for(const s of [-1,1])sheet(m,(u,v)=>{const sag=Math.sin(u*Math.PI)*.12+Math.sin(v*Math.PI)*.16,y=H*(1-v)+.10*v;return V(s*(W*Math.pow(v,.92)-.02)-s*sag*.5,y-sag*.6,-L+u*2*L);},{nu:10,nv:7,tint:(u,v)=>c(u*4+s,v*3),flip:s>0,scale:[2.6,1.8]});
  for(const [z,sgn] of [[-L,1],[L,-1]])for(const s of [-1,1]){if(open&&z>0&&s>0){sheet(m,(u,v)=>V(s*(W*v*(1-.62*u)+W*.62*u*v+.02),H*(1-v)+.06,z+.10+u*.5*v),{nu:4,nv:6,tint:(u,v)=>c(v*3,u*2),scale:[.8,1.8]});continue;}sheet(m,(u,v)=>V(s*W*v*u,H*(1-v)+.06,z+Math.sin(u*5+v*3)*.05),{nu:5,nv:6,tint:(u,v)=>c(v*3+z,u*2),flip:s*sgn>0,scale:[1.4,1.8]});}
  for(const s of [-1,1])for(const z of [-L,0,L]){cord(m,q,[V(s*W*.9,.3,z),V(s*(W+.9),.02,z*1.15)],.012,{sides:4});pole(m,q,[V(s*(W+.92),-.1,z*1.15),V(s*(W+.98),.22,z*1.17)],.028,.02,{sides:5});}return {body:m};};
// 봉분: turf over somebody, a skirt of stones round it.
const mound=(seed,r=1.7)=>()=>{const m=new Model(),q=rng(seed),k=9;
  sheet(m,(u,v)=>{const x=(u*2-1)*r*1.04,z=(v*2-1)*r*1.04,d=Math.hypot(x,z)/r;return V(x,.10+(d<1?r*.80*Math.sqrt(1-d*d):-1.2)+(d<1?.05*fbm(x*2,z*2,seed,2):0),z);},{nu:k*2,nv:k*2,name:'A2_moss',tint:(u,v)=>{const g=.40+.42*fbm(u*9,v*5,seed,3);return [g*1.12,g*1.02,g*.72];},scale:[2.6,2.6],flip:true});
  for(let i=0;i<15;i++){const a=i/15*TAU;block(m,q,V(Math.cos(a)*r,.10,Math.sin(a)*r),[.30,.17,.17],{yaw:-a+Math.PI/2+q.in(-.1,.1),bevel:.35,dark:granite*q.in(.6,.85)});}return {body:m};};
// 석빙고의 홍예: one rib of a granite vault. Voussoirs on two piers, a tie of slab over
// the crown; a row of them carries a hill.
export const rib={span:4.6,pier:2.0,rise:3.9,n:11,deep:.62,thick:.78};
const iceArch=(broken=false)=>()=>{const m=new Model(),q=rng(broken?2413:2412),{span:R,pier:P,rise:H,n,deep,thick}=rib;
  for(const s of [-1,1])for(let k=0;k<3;k++)block(m,q,V(s*(R+thick/2),.33+k*.67,0),[thick/2+q.in(0,.05),.335,deep+q.in(-.03,.04)],{bevel:.09,chips:4,dark:granite*q.in(.72,.92),moss:.35});
  for(let i=0;i<n;i++){if(broken&&i>2&&i<9)continue;const a=(i+.5)/n*Math.PI,c=Math.cos(a),d=Math.sin(a),x=c*(R+thick/2),y=P+d*(H+thick/2-.1),t=Math.atan2(d*(H+.3)*(R/H),c*R),w=Math.PI*(R+H)/2/n*.52;
    block(m,q,V(x,y,0),[thick/2,w,deep+q.in(-.03,.03)],{roll:t,bevel:.08,chips:4,dark:granite*q.in(.70,.92),moss:.3});}
  if(broken)for(const [x,z,r] of [[-2.2,.7,.4],[-3.0,-.5,.9],[-1.3,.1,1.7]])block(m,q,V(x,.32,z),[.40,.34,.58],{yaw:r,roll:.2,bevel:.1,dark:granite*.8});
  return {body:m};};
export default {
  'deck-high':{make:deck(true),bake:small},'deck-down':{make:deck(false),bake:small},cleat:{make:cleat,bake:small},
  'ice-arch':{make:iceArch(),bake:small},'ice-arch-broken':{make:iceArch(true),bake:small},
  stake:{make:stake,bake:small},flume:{make:flume(),bake:small},'flume-broken':{make:flume(true),bake:small},pallet:{make:pallet(),bake:small},'pallet-bare':{make:pallet(false),bake:small},
  'burnt-house':{make:burnt(2405,[2.8,1.2,2.75,.7,2.8,0,1.6,.9]),bake:small},'burnt-house-b':{make:burnt(2406,[2.8,2.6,1.0,0,2.7,.5,.8,1.9]),bake:small},
  tent:{make:tent(),bake:small},'tent-shut':{make:tent(false),bake:small},mound:{make:mound(2410),bake:small},'mound-low':{make:mound(2411,1.25),bake:small},
};
