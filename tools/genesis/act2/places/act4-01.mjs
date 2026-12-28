// 31장 · what stands in the reed marsh and nowhere else: a boat somebody has roofed and lived in,
// and the planks the reed cutters laid over the mud. Rows: catalog.mjs `act4-marsh-*`.
import {add,beam,block,boulder,cord,fbm,jar,lerp,mix,Model,noise,pole,range,rng,rope,sheet,TAU} from './lib.mjs';

const V=(x,y,z)=>[x,y,z];
// 널길: one plank wide enough for a man with a load. Deck at 0; the middle sags, some boards are gone.
export const marshWalk={half:.72,length:6};
const walk=()=>{const m=new Model(),q=rng(4101),{half:W,length:L}=marshWalk,sag=z=>-.03-.05*Math.cos(z/L*Math.PI);
  for(const [z,l,r] of [[-2.55,.10,.62],[.25,-.12,-.10],[2.5,.42,-.10]])for(const [s,h] of [[-1,l],[1,r]])pole(m,q,[V(s*(W+.10)+q.in(-.08,.08),-3.4,z+q.in(-.2,.2)),V(s*(W+.02),-.8,z),V(s*(W-.02),h,z+q.in(-.05,.05))],.075,.055,{kind:'grey',sides:6,dark:.62,moss:.4,step:.9});
  for(const z of [-2.55,.25,2.5])beam(m,q,V(-W-.16,-.23,z),V(W+.16,-.21,z),.10,.12,{dark:.55,step:1.2});
  for(const x of [-.46,.46])beam(m,q,V(x,-.13,-L/2),V(x,-.13,L/2),.12,.12,{dark:.55,step:1.5});
  for(let i=0;i<24;i++){if([5,14].includes(i))continue;const z=-L/2+(i+.5)*L/24,short=i%9===4?-.34:0;beam(m,q,V(-W-q()*.10,sag(z),z+q.in(-.03,.03)),V(W+q()*.10+short,sag(z)+q.in(-.015,.01),z+q.in(-.05,.05)),L/24*q.in(.76,.96),.045,{kind:i%3===1?'brown':'grey',dark:q.in(.56,.92),step:.8,warp:.010,moss:q.in(0,.35)});}
  for(let k=0;k<3;k++)rope(m,q,range(9,i=>{const a=i/8*TAU;return V(-W+.02+Math.cos(a)*.09,-.10+k*.045,2.5+Math.sin(a)*.09);}),.018,{strands:1,sides:4,step:.12,dark:.7});
  return {body:m};};

// 배집: a river lighter the flood set down among the reeds. Its bow is gone; one walks in over the floor boards.
export const marshBoat={L:4.7,W:1.72,H:1.15,floor:.30};
const boat=()=>{const m=new Model(),roof=new Model(),q=rng(4111),{L,W,H,floor:F}=marshBoat;
  const lift=t=>.42*Math.max(0,-t-.45)**2*3.3,half=(t,s)=>W*lerp(.62,1,s**.8)*(1-.42*Math.max(0,Math.abs(t)-.35)**1.7*1.9*(t>0?.55:.9)),at=(t,s,side,out=0)=>V(side*(half(t,s)+out),lift(t)*(1-.25*s)+s*H,t*L);
  const gone=(t,s,side)=>t>.80-.22*s+(side>0?.05:-.12);
  for(const side of [-1,1])for(let k=0;k<4;k++)for(let i=0;i<8;i++){const a=-1+i/4,b=a+.25;if(gone((a+b)/2,(k+.5)/4,side))continue;beam(m,q,at(a,(k+.5)/4,side,k*.012),at(b,(k+.5)/4,side,k*.012),.07,H/4*1.08,{kind:(k+i)%3?'brown':'grey',dark:q.in(.50,.74),step:2,moss:.4*(1-k/4),warp:.003});}
  for(let k=0;k<4;k++){const s=(k+.5)/4;beam(m,q,at(-1,s,-1),at(-1,s,1),.07,H/4*1.08,{dark:q.in(.5,.7),step:1.2});}
  for(const t of [-.72,-.40,-.08,.24,.56])for(const side of [-1,1])pole(m,q,[V(0,lift(t)+.07,t*L),at(t,.05,side,-.12),at(t,.95,side,-.09)],.06,.05,{sides:5,dark:.5,kind:'grey',step:.8});
  for(const side of [-1,1])for(let i=0;i<6;i++)beam(m,q,at(-1+i*.26,1.03,side,.03),at(-1+(i+1)*.26,1.03,side,.03),.13,.09,{dark:.6,step:2});
  // Floor boards, running out over the broken bow as a step.
  for(let i=0;i<19;i++){const z=-4+i*.45,w=half(z/L,.3)-.08;if(i===16)continue;beam(m,q,V(-w,F-.03-(i>16?.05*(i-16):0),z),V(w,F-.03-(i>16?.05*(i-16):0),z),.42,.05,{kind:i%3?'grey':'brown',dark:q.in(.62,.9),step:2.4});}
  // Props under the bilge, because she lies on one side.
  for(const [x,z] of [[2.15,-1.6],[2.2,1.3],[-2.2,-2.4],[-2.15,.6]])pole(m,q,[V(x,-.3,z),V(x*.76,1.0,z*.98)],.06,.05,{sides:5,dark:.6});
  // The house: two end frames, a ridge, thatch to the gunwale, mats at the gable.
  const z0=-4.1,z1=1.5,ridge=2.95,eave=1.32,X=2.02;
  for(const z of [z0+.25,-1.3,z1-.15]){for(const s of [-1,1])pole(m,q,[V(s*1.46,.7,z),V(s*1.5,1.62,z),V(0,ridge-.08,z)],.055,.045,{sides:6,dark:.7});}
  pole(m,q,[V(0,ridge-.05,z0-.2),V(.02,ridge-.11,-1.3),V(0,ridge-.05,z1+.25)],.07,.06,{sides:7,dark:.7});
  const top=(u,z)=>{const a=Math.abs(u);return ridge+.10-(ridge-eave)*a**1.12-.09*Math.sin((z-z0)/(z1-z0)*Math.PI)+.05*fbm(u*2.1,z*1.3,4,2);};
  const straw=(u,v)=>{const g=.52+.46*fbm(u*7,v*9,5,3);return [g,g*.93,g*.78];};
  sheet(roof,(u,v)=>{const x=lerp(-1,1,u),z=lerp(z0-.25,z1+.35,v);return V(x*X,top(x,z),z);},{nu:14,nv:14,name:'A2_thatch',scale:[3,4],tint:straw});
  for(const s of [-1,1])sheet(roof,(u,v)=>{const z=lerp(z0-.25,z1+.35,u);return V(s*(X-.16*v),top(1,z)-.26*v-.05*noise(u*17,v,3),z);},{nu:14,nv:1,name:'A2_thatch',scale:[4,.3],tint:(u,v)=>straw(u*3,v).map(c=>c*lerp(.7,.35,v)),flip:s>0});
  for(const [z,f] of [[z0-.25,false],[z1+.35,true]])sheet(roof,(u,v)=>{const x=lerp(-1,1,u);return V(x*X*(1-.03*v),top(x,z)-.22*v,z+(f?-.05:.05)*v);},{nu:14,nv:1,name:'A2_thatch',scale:[4,.3],tint:(u,v)=>straw(u*3,v).map(c=>c*lerp(.7,.32,v)),flip:!f});
  for(let i=0;i<9;i++){const z=lerp(z0,z1,i/8);cord(roof,q,range(9,j=>{const x=lerp(-1,1,j/8);return V(x*X*1.01,top(x,z)+.025,z);}),.018,{sides:3,dark:.6,step:.7});}
  for(const u of [-.72,-.36,.36,.72])cord(roof,q,range(6,j=>{const z=lerp(z0-.2,z1+.3,j/5);return V(u*X,top(u,z)+.03,z);}),.018,{sides:3,dark:.6,step:.9});
  const mat=(a,b)=>{const g=.56+.30*noise(a*22,b*3,2)+.12*((Math.floor(a*9)+Math.floor(b*7))%2);return [g,g*.92,g*.74];};
  sheet(m,(u,v)=>{const x=lerp(-1.42,1.42,u),h=Math.max(1.02,ridge-.18-Math.abs(x)*.92);return V(x,lerp(.45,h,v),z0+.12);},{nu:8,nv:3,name:'A2_straw',scale:[2,1.4],tint:mat,flip:true});
  // At the front one mat hangs, the other is tied up.
  sheet(m,(u,v)=>{const x=lerp(-1.42,-.34,u),h=ridge-.2-Math.abs(x)*.92;return V(x,lerp(F+.06,h,v),z1-.02+.05*Math.sin(u*9)*(1-v));},{nu:6,nv:4,name:'A2_straw',scale:[1,1.4],tint:mat});
  pole(m,q,[V(-.2,2.42,z1+.06),V(.5,2.30,z1+.10),V(1.1,1.80,z1+.06)],.10,.09,{name:'A2_straw',sides:6,dark:.8,step:.5});
  // Fire box, a jar, what they slept on.
  jar(m,q,[1.0,F,2.2],.48);jar(m,q,[.62,F,2.55],.32);for(const [x,z] of [[-.75,2.3],[-.45,2.55],[-1.0,2.55],[-.72,2.75]])block(m,q,[x,F+.09,z],[.14,.10,.12],{yaw:q()*3,chips:3,dark:.4});
  sheet(m,(u,v)=>V(lerp(-1.1,.5,u),F+.05+.02*noise(u*5,v*5,1),lerp(-3.2,-1.2,v)),{name:'A2_straw',scale:[1.6,1.6],tint:()=>[.60,.55,.45],nu:4,nv:4,flip:true});
  // The tiller, tied up along the roof where it is no use.
  pole(m,q,[V(1.6,1.86,-3.6),V(1.66,1.84,-1),V(1.7,1.72,1.9)],.05,.06,{sides:6,dark:.85});
  return {body:m,roof};};

// 갯벌의 고인돌: one thick weathered stone, nobody squared it. It rides on two low slabs and a wedge; the tide wind has bared its back.
export const marshDolmen={cap:[2.5,.60,1.76],y:1.80};
const dolmen=()=>{const m=new Model(),q=rng(4127),{cap,y}=marshDolmen,wind={moss:.05,warm:.30,scale:.34};
  boulder(m,4135,V(.05,y,.02),cap,{yaw:.10,pitch:.05,roll:-.06,level:3,planes:15,round:.13,rough:.075,flat:.25,dark:.98,...wind});
  for(const [x,h,r] of [[-1.05,.86,.05],[1.12,.82,-.06]])block(m,q,V(x,h-.22,.04),V(.30,h,1.12),{yaw:q.in(-.06,.06),roll:r,chips:11,rough:.09,bevel:.25,n:[2,4,4],dark:.80,...wind});
  boulder(m,4151,V(.12,.34,-1.02),V(.74,.62,.20),{yaw:.12,level:2,planes:8,dark:.76,...wind});
  // What slid off its shoulder long ago, and packing stones at the feet.
  boulder(m,4157,V(-2.15,.10,1.35),V(.95,.24,.62),{yaw:.7,roll:.12,level:2,planes:9,dark:.9,...wind});
  for(const [x,z,r] of [[1.7,1.25,.26],[2.0,-.75,.34],[-1.55,-1.15,.24],[.75,1.45,.17]])boulder(m,4160+Math.round(x*7),V(x,r*.25,z),V(r*1.2,r*.75,r),{level:1,planes:7,dark:q.in(.7,.95),...wind});
  return {body:m};};

const small={ratios:[.40,.13],errors:[.03,.10]};
export default {'marsh-dolmen':{make:dolmen,bake:{...small,rays:16,reach:1.1}},'marsh-walk':{make:walk,bake:{...small,rays:12,reach:.5}},'marsh-boat':{make:boat,bake:{first:[.66,.014],ratios:[.40,.12],errors:[.05,.16],rays:14,reach:1}}};
