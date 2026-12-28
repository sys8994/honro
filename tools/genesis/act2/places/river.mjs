// 30장 · the crossing: a bridge of moored boats, the red gate a king's road put at
// each end of one, and the people of a town sitting very still in a ferry.
import {add,beam,blockShape,cord,dress,fbm,lathe,lerp,Model,pole,range,rng,turner} from './lib.mjs';
import craft,{bundle} from './craft.mjs';
import {pigment,red} from './town.mjs';

const V=(x,y,z)=>[x,y,z],small={rays:14,reach:.6};
// 배다리: one boat of the bridge, lying along the current, carrying six metres of road.
export const pontoon={length:6.1,half:1.7,deck:1.28};
const pontoonBoat=()=>{const {body}=craft.ferry.make(),m=body,q=rng(3001),{length:L,half:W,deck:H}=pontoon;
  for(const z of [-W+.2,W-.2])beam(m,q,V(-L/2,H-.22,z),V(L/2,H-.22,z),.18,.20,{dark:.72,step:1});for(const x of [-.75,.75])for(const z of [-1.3,1.3])pole(m,q,[V(x,.15,z),V(x,H-.3,z)],.07,.065,{sides:7,dark:.75});
  for(let i=0;i<18;i++){const x=-L/2+(i+.5)*L/18;if(i===11)continue;beam(m,q,V(x,H-.06,-W-q()*.1),V(x+q.in(-.02,.02),H-.06,W+q()*.1),L/18*.93,.07,{kind:i%3?'grey':'brown',dark:q.in(.72,1.02),step:1.1,warp:.006});}
  for(const s of [-1,1]){const z=s*(W-.05);for(const x of [-2.2,0,2.2])pole(m,q,[V(x,H-.2,z),V(x+q.in(-.03,.03),H+.82,z)],.045,.04,{sides:6,dark:.85});cord(m,q,range(25,i=>{const x=lerp(-L/2,L/2,i/24),u=(x/2.2+10)%1;return V(x,H+.74-.30*u*(1-u),z);}),.017,{tint:[.72,.68,.58]});}
  return {body:m};};
// 홍살문: two posts, two rails, a row of red spikes and the three-comma wheel. It keeps nothing out.
const redGate=()=>{const m=new Model(),q=rng(3002),W=2.1,H=5.6,feet=[];
  for(const s of [-1,1]){pole(m,q,[V(s*W,-.4,0),V(s*W,H*.5,0),V(s*W*.985,H,0)],.17,.13,{sides:12,knots:.05});feet.push(()=>lathe(m,'A2_stone',V(s*W,-.1,0),[[.42,0],[.40,.30],[.30,.42],[.18,.44]],{sides:10,uv:(u,i)=>[u*2,i*.2],tint:()=>[1,1,.96]}));}
  // The rails stop at the posts and the arrows stand high and close over them: a fence of spikes, not a lintel.
  for(const y of [H-1.35,H-.45])beam(m,q,V(-W-.24,y,0),V(W+.24,y,0),.14,.16,{step:1.2});
  for(let i=0;i<13;i++){const x=lerp(-W+.27,W-.27,i/12),h=H+.62+.42*(1-Math.abs(i-6)/6)+q.in(-.02,.02);if(i===10)continue;pole(m,q,[V(x,H-1.62,0),V(x,h-.26,0)],.043,.040,{sides:6,knots:0});lathe(m,'A2_wood',V(x,h-.28,0),[[.036,0],[.075,.05],[.001,.30]],{sides:6,uv:(u,i)=>[u*.3,i*.1],tint:()=>[1,1,1]});}
  pigment(m,red,.34);for(const f of feet)f();
  // 삼태극 on both faces, faded.
  const c=V(0,H-.42,0),comma=[[1.05,.30,.20],[.95,.72,.30],[.22,.36,.46]];
  lathe(m,'A2_wood',c,[[.001,-.13],[.12,-.13],[.24,-.13],[.36,-.13],[.45,-.13],[.50,-.10],[.50,.10],[.45,.13],[.36,.13],[.24,.13],[.12,.13],[.001,.13]],{sides:42,tilt:turner(0,Math.PI/2),uv:(u,i)=>[u*2,i*.1],
    tint:(p,n,i,u)=>{const r=[0,.12,.24,.36,.45,.5,.5,.45,.36,.24,.12,0][i];return r>.44?[.50,.30,.20]:comma[Math.floor(((u+r*1.15)%1)*3)%3];}});
  return {body:m};};
// Twelve people in a boat, wrapped against the cold; one stands and steers.
const cloaks=[[.70,.69,.64],[.36,.40,.46],[.52,.44,.36],[.60,.58,.52],[.30,.34,.33],[.56,.36,.32]];
const person=(m,q,at,yaw,k,hat,tint)=>{const r=turner(yaw),s=q()*30,cloth=p=>{const g=.72+.5*fbm(p[0]*5+s,p[1]*3,p[2]*5,2);return tint.map(v=>v*g);};
  lathe(m,'A2_cloth',add(at,V(0,0,0)),[[.30,0],[.33,.10],[.30,.30],[.24,.52],[.20,.66],[.10,.75],[.001,.76]].map(([a,b])=>[a*k,b*k]),{sides:14,uv:(u,i)=>[u*2,i*.2],tint:cloth});
  const knee=blockShape(q,[.25*k,.13*k,.20*k],{bevel:.8,rough:.05,chips:0,n:[3,2,3]});dress(m,'A2_cloth',knee,{at:p=>add(at,r([p[0],p[1]+.15*k,p[2]+.24*k])),direct:r,scale:1.6,tint:cloth});
  const head=add(at,r([0,.80*k,.05*k]));lathe(m,'A2_cloth',head,[[.001,-.09],[.09,-.07],[.125,.02],[.118,.11],[.07,.175],[.001,.19]].map(([a,b])=>[a*(.6+.4*k),b*(.6+.4*k)]),{sides:12,uv:(u,i)=>[u,i*.1],tint:hat?()=>[.13,.11,.10]:cloth});
  if(hat)lathe(m,'A2_straw',add(head,V(0,.06,0)),[[.40,0],[.40,.012],[.20,.12],[.03,.22],[.001,.225],[.18,.10],[.38,-.004]].map(([a,b])=>[a*k,b*k]),{sides:18,uv:(u,i,[a])=>[u*3,a],tint:()=>[.86,.82,.66]});};
const aboard=()=>{const m=new Model(),q=rng(3003);let n=0;
  for(const [x,z,yaw,k,hat] of [[-.45,-2.0,.2,1,0],[.42,-1.85,-.3,.94,1],[-.42,-1.05,.1,.95,1],[.36,-.95,-.2,1,0],[.02,-.70,0,.62,0],[-.46,.02,.4,1.02,0],[.42,.12,-.3,.96,0],[-.10,.45,0,.66,0],[-.44,1.05,.3,.92,1],[.44,1.10,-.4,1,0],[-.05,1.75,.1,.97,0]])person(m,q,V(x,.18,z),yaw,k,hat,cloaks[(n+++q()*2|0)%6]);
  bundle(m,q,V(.55,.2,-2.6),[.26,.2,.22],{});bundle(m,q,V(-.5,.2,1.9),[.24,.18,.2],{});
  return {body:m};};
// The one with the oar.
const rower=()=>{const m=new Model(),q=rng(3004),at=V(.05,.32,-3.0),tint=[.40,.50,.52];lathe(m,'A2_cloth',at,[[.30,0],[.27,.35],[.19,.78],[.20,1.0],[.17,1.22],[.07,1.32],[.001,1.33]],{sides:14,uv:(u,i)=>[u*2,i*.25],tint:()=>tint});lathe(m,'A2_cloth',add(at,V(0,1.42,.02)),[[.001,-.10],[.09,-.07],[.115,.02],[.105,.10],[.001,.17]],{sides:12,uv:(u,i)=>[u,i*.1],tint:()=>[.12,.10,.09]});
  pole(m,q,[add(at,V(-.17,1.18,.02)),add(at,V(-.30,.98,.14)),add(at,V(-.36,1.10,.30))],.055,.045,{sides:7,name:'A2_cloth',dark:.55,knots:0});pole(m,q,[add(at,V(.17,1.18,.02)),add(at,V(.14,.95,.18)),add(at,V(-.18,.94,.34))],.055,.045,{sides:7,name:'A2_cloth',dark:.55,knots:0});
  pole(m,q,[add(at,V(-.62,1.62,.5)),add(at,V(-.28,.92,.2)),add(at,V(.5,-.62,-.55)),add(at,V(.95,-1.35,-1.0))],.028,.045,{sides:7,dark:.9});return {body:m};};

export default {pontoon:{make:pontoonBoat,bake:small},'red-gate':{make:redGate,bake:small},aboard:{make:aboard,bake:small},rower:{make:rower,bake:small}};
