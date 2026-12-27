// 29장의 수문. Modelled on 화홍문 of Suwon: seven of its arches made five, the river
// let down through them over a stepped sill, and an open hall seated on the deck.
import {add,beam,block,cord,lerp,Model,pole,range,rng,rope,TAU} from './lib.mjs';
import {ashlar,granite,hall,painted,paints} from './town.mjs';
import {lifted} from './castle.mjs';

const V=(x,y,z)=>[x,y,z];
/** half: of one arch · pitch: arch to arch · wide, deep: half of the whole · low: how far the footing goes down in front. */
export const sluice={n:5,half:1.42,pitch:4.0,wide:10.6,deep:3.3,spring:1.55,top:2.95,deck:4.4,low:6};
export const sluiceHall={seed:2302,bays:['open','open','open'],w:[2.7,3.2,2.7],depth:4.1,hip:2.0,rise:2.0,over:1.4,base:.14,sill:.04,H:2.9,colours:true,back:'open',sides:'open',floor:false,steps:false,lift:.6,plaster:true};
const waterGate=()=>{
  const body=new Model(),q=rng(2300),{n,half:A,pitch:P,wide:W,deep:D,spring:S,top:T,deck:H,low}=sluice,at=range(n,i=>(i-(n-1)/2)*P),rise=T-S;
  for(const s of [1,-1]){
    const z=s*D,flip=s>0,run=(x0,x1,y0,h,o)=>ashlar(body,q,flip?[x0,y0,z]:[x1,y0,z],flip?[x1,y0,z]:[x0,y0,z],h,o);
    // Piers with a cutwater, voussoirs, spandrels, a course that stands out under the deck.
    const edges=[-W,...at.flatMap(x=>[x-A,x+A]),W];for(let i=0;i<edges.length;i+=2)run(edges[i],edges[i+1],-.4,S+.4,{thick:.6,courses:4,size:[.6,1.2],batter:.03,damp:.5,moss:.30});
    for(const x of at){for(let i=0;i<11;i++){const a=Math.PI*(i+.5)/11,slope=Math.atan2(Math.cos(a)*(rise+.24),Math.sin(a)*(A+.24));block(body,q,[x-Math.cos(a)*(A+.24),S+Math.sin(a)*(rise+.24),z-s*.32],[(A+.24)*Math.PI/11*.48,.27,.40],{roll:slope,bevel:.12,chips:2,rough:.012,n:[2,2,1],dark:granite*q.in(.95,1.12),moss:.12});}}
    const rows=5,cover=y=>y<T+.5?(A+.5)*Math.sqrt(Math.max(0,1-((y-S)/(rise+.5))**2)):0;
    for(let r=0;r<rows;r++){const y0=lerp(S,H-.28,r/rows),y1=lerp(S,H-.28,(r+1)/rows),k=cover((y0+y1)/2);let from=-W;for(const x of [...at,null]){const to=x===null?W:k>.15?x-k:null;if(to===null)continue;if(to-from>.12)run(from,to,y0,y1-y0,{thick:.5,courses:1,size:[.6,1.3],batter:0,moss:.12});if(x!==null)from=x+k;}}
    ashlar(body,q,flip?[-W-.05,H-.28,z+.14]:[W+.05,H-.28,z-.14],flip?[W+.05,H-.28,z+.14]:[-W-.05,H-.28,z-.14],.28,{thick:.6,courses:1,size:[1.1,1.9],batter:0,moss:.14,blind:false});
    for(let i=1;i<n;i++)block(body,q,[at[i]-P/2,.62,z+s*.42],[.40,1.0,.44],{bevel:.34,chips:3,rough:.03,n:[2,2,2],dark:granite*.86,moss:.35});
  }
  // Under the arches: sides of the piers and the barrels.
  for(const x of at){for(const s of [-1,1])ashlar(body,q,s>0?[x-A,-.4,D-.3]:[x+A,-.4,-D+.3],s>0?[x-A,-.4,-D+.3]:[x+A,-.4,D-.3],S+.5,{thick:.3,courses:4,size:[.8,1.4],batter:0,dark:granite*.62,moss:.3,damp:.6});
    const nu=10,nv=5,id=range(nv+1,j=>range(nu+1,i=>{const a=Math.PI*i/nu;return body.vertex('A2_stone',[x-Math.cos(a)*A,S+Math.sin(a)*rise,lerp(-D+.05,D-.05,j/nv)],[Math.cos(a),-Math.sin(a),0],[i*.4,j*1.1],[.42,.44,.46]);}));for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)body.face('A2_stone',id[j][i],id[j][i+1],id[j+1][i+1],id[j+1][i]);}
  // The sill, and the steps the water is let down by.
  for(let i=0;i<13;i++)block(body,q,[-W+(i+.5)*W*2/13,-.22,0],[W/13-.01,.20,D+.1],{bevel:.05,chips:1,n:[1,1,3],faces:14,dark:granite*.6,moss:.3});
  for(let r=0;r<4;r++){const y=-.5-r*1.35,z=D+.35+r*.62;ashlar(body,q,[-W,y-1.4,z],[W,y-1.4,z],1.4,{thick:.8,courses:2,size:[.8,1.7],batter:.02,moss:.32,damp:.8,blind:false,dark:granite*.84});}
  for(const s of [-1,1])ashlar(body,q,s>0?[W,-low,D]:[-W,-low,-D],s>0?[W,-low,-D]:[-W,-low,D],H+low,{courses:13,thick:.5,size:[.8,1.5],moss:.14,damp:.2});
  for(let i=0;i<18;i++)for(let j=0;j<6;j++)block(body,q,[-W+(i+.5)*W*2/18,H-.05,-D+(j+.5)*D*2/6],[W/18-.005,.07,D/6-.005],{bevel:.10,chips:1,rough:.015,n:[1,1,1],faces:14,blind:[0,-1,0],dark:granite*q.in(.80,1),moss:.10});
  // A low wall of stone along both sides, and four beasts that look at the water.
  for(const s of [-1,1])for(let i=0;i<15;i++){const w=W*2/15;block(body,q,[-W+(i+.5)*w,H+.40,s*(D-.16)],[w/2-.008,.38,.15],{bevel:.10,chips:2,n:[2,2,1],dark:granite*q.in(.92,1.08),moss:.1});}
  for(const sx of [-1,1])for(const s of [-1,1]){const x=sx*(W-.35),z=s*(D-.18);block(body,q,[x,H+.62,z],[.27,.62,.27],{bevel:.14,chips:2,n:[2,2,2],dark:granite});block(body,q,[x,H+1.42,z-s*.02],[.21,.24,.30],{bevel:.4,chips:5,rough:.05,n:[3,3,3],dark:granite*1.05,moss:.12});block(body,q,[x,H+1.74,z+s*.17],[.19,.18,.20],{bevel:.42,chips:6,rough:.05,n:[3,3,3],dark:granite*1.1,moss:.1});for(const e of [-1,1])block(body,q,[x+e*.12,H+1.9,z+s*.08],[.05,.08,.05],{bevel:.4,n:[1,1,1],dark:granite});}
  const up=lifted(hall(sluiceHall),H-.02);
  for(const s of [-1,1])painted(up.body,s>0?[-2.9,0,2.0]:[2.9,0,-2.0],s>0?[2.9,0,2.0]:[-2.9,0,-2.0],H+2.28,H+2.72,paints.cloud,{n:4,shade:1.1});
  body.add(up.body);
  return {body,roof:up.roof,...(up.window?{window:up.window}:{})};
};
// A leaf of the old water gate: on end it hides what is behind it, let down it is a way up.
export const leaf={half:2.3,rise:3.6,run:6.2};
const gateLeaf=down=>()=>{
  const m=new Model(),q=rng(2310),{half:B,rise:R,run:L}=leaf,len=Math.hypot(R,L),foot=V(0,R,-L/2),dir=down?[0,-R/len,L/len]:[0,Math.cos(.10),Math.sin(.10)],nor=down?[0,L/len,R/len]:[0,-Math.sin(.10),Math.cos(.10)],P=(u,v,w=0)=>add(add(add(foot,[u,0,0]),dir,v),nor,w-(down?.09:0));
  for(let i=0;i<9;i++){const u=-B+(i+.5)*B*2/9;beam(m,q,P(u,q.in(-.05,.05)),P(u,len+q.in(-.12,.1)),B*2/9-.02,.13,{up:nor,kind:i%3?'brown':'grey',dark:q.in(.45,.72),step:1.1});}
  for(const v of [.7,len*.38,len*.66,len-.6])beam(m,q,P(-B,v,.13),P(B,v,.13),.24,.13,{up:nor,dark:.42});
  for(const v of [.7,len*.38,len*.66,len-.6])for(let i=0;i<6;i++)block(m,q,P(-B+.35+i*(B*2-.7)/5,v,.21),[.05,.05,.05],{name:'A2_iron',bevel:.5,chips:0,n:[1,1,1],tint:()=>[.10,.095,.09]});
  if(down)for(const u of [-B-.05,B+.05])rope(m,q,[P(u,len-.6,.1),P(u*1.12,len*.6,.12),P(u*1.05,len*.2,.05),V(u*1.2,R+.1,-L/2-1.2)],.045,{strands:2,sides:4,step:.6,dark:.6});
  else for(const u of [-B+.2,B-.2]){pole(m,q,[V(u*1.12,R-.4,-L/2-.5),V(u*1.12,R+5.4,-L/2-.7)],.17,.13,{sides:8,step:.6,dark:.5});rope(m,q,[P(u,len-.6,.1),V(u*1.12,R+5.3,-L/2-.7),V(u*1.2,R+2,-L/2-2.3),V(u*1.24,R+.2,-L/2-3.6)],.045,{strands:2,sides:4,step:.6,dark:.6});}
  return {body:m};
};
export default {
  'water-gate':{make:waterGate,bake:{rays:14,reach:1.1,ratios:[.40,.12],errors:[.05,.16],keep:.8}},
  'leaf-up':{make:gateLeaf(false),bake:{rays:12,reach:.9}},'leaf-down':{make:gateLeaf(true),bake:{rays:12,reach:.9}},
};
