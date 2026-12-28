// 23장 · what the landing lives on: grain in straw sacks, laid on two rails so that the wet stays out of it.
// A stack of them; one that fell and burst; and the rails with nothing on them. Rows: catalog.mjs.
import {add,cord,fibre,lathe,lerp,Model,noise,pole,range,rng,rope,sheet,TAU,turner} from './lib.mjs';
import {tag} from './craft.mjs';

const V=(x,y,z)=>[x,y,z],tri=v=>{v=((v%1)+1)%1;return v<.5?2*v:2-2*v;};
const R=.275,L=.46;
// A sack lies along z. Woven straw, a round lid of plait let in at either end, three ropes.
function sack(m,q,at,{yaw=0,pitch=0,roll=0,l=L,r=R,sag=.90,old=1,tagged=false}={}){
  const t=turner(yaw,pitch,roll),s=q()*9,g=old*q.in(.82,1.08),green=q.in(.86,.96),lie=([x,y,z])=>t([x,(z)*sag,y]);
  lathe(m,'A2_straw',at,[[.001,-l*1.10],[r*.42,-l*1.07],[r*.80,-l*.97],[r*1.0,-l*.80],[r*1.07,-l*.45],[r*.97,-l*.06],[r*.97,l*.06],[r*1.07,l*.45],[r*1.0,l*.80],[r*.80,l*.97],[r*.42,l*1.07],[.001,l*1.10]],
    {sides:8,tilt:lie,wobble:.10,seed:s,uv:(u,i,[p,y])=>i<2||i>9?[u*2+s,.2+.3*p/r]:[y*1.3+s,.19+.37*tri(u*2)],tint:(w,n,i)=>{const v=g*(i<2||i>9?.98:i===2||i===9?.62:1.12)*(.66+.62*noise(w[0]*4+s,w[1]*4,w[2]*4));return [v*.90,v*green*1.02,v*1.02];}});
  for(const z of [-.62,0,.62])rope(m,q,range(8,i=>{const a=i/7*TAU;return add(at,lie([Math.cos(a)*(r*(z?1.05:.98)+.014),z*l,Math.sin(a)*(r*(z?1.05:.98)+.014)]));}),.020,{strands:1,sides:3,step:.21,dark:.42});
  if(tagged)tag(m,q,add(at,lie([r*.2,l*1.02,r*.55])),{yaw:yaw,l:.15});
}
const rails=(m,q,w)=>{for(const z of [-.30,.32])pole(m,q,[V(-w,.055,z+q.in(-.03,.03)),V(w,.055,z+q.in(-.03,.03))],.062,.055,{sides:7,dark:.72,step:.9});};
const small={rays:14,reach:.6,ratios:[.42,.13],errors:[.02,.07],first:[.7,.02]};

const stack=()=>{const m=new Model(),q=rng(2303),up=.11+R*.9,rise=R*1.62,w=R*2.09;rails(m,q,1.62);
  for(let i=0;i<6;i++)sack(m,q,V((i-2.5)*w,up,q.in(-.05,.05)),{yaw:q.in(-.05,.05),tagged:i===4});
  for(let i=0;i<5;i++)sack(m,q,V((i-2)*w,up+rise,q.in(-.07,.07)),{yaw:q.in(-.07,.07),tagged:i===1});
  // Two are gone from the right of the top row; one was let drop beside the rest.
  for(const i of [0,1])sack(m,q,V((i-1.5)*w,up+rise*2,q.in(-.08,.08)),{yaw:q.in(-.12,.12)});sack(m,q,V(1.06,up+rise*2+.02,.16),{yaw:.62,pitch:.06,tagged:true});
  return {body:m};};
const burst=()=>{const m=new Model(),q=rng(2311);sack(m,q,V(0,R*.80,0),{yaw:1.2+Math.PI,pitch:-.06,sag:.78,old:.92,tagged:true});
  // The grain that ran out of it, grey now.
  lathe(m,'A2_straw',V(.60,.0,.20),[[.56,-.01],[.46,.025],[.30,.085],[.14,.135],[.001,.155]],{sides:11,wobble:.55,seed:4,uv:(u,i,[p])=>[u*2,.2+.3*p],tint:w=>{const g=1.35+.5*noise(w[0]*9,1,w[2]*9);return [g*.96,g*.97,g*.92];}});
  cord(m,q,[V(.45,.03,-.3),V(.7,.02,-.42),V(.95,.02,-.25),V(1.05,.02,-.4)],.012,{sides:4});return {body:m};};
const bare=()=>{const m=new Model(),q=rng(2317);for(const z of [-.32,.34])pole(m,q,[V(-1.62,.07,z+q.in(-.05,.05)),V(1.62,.07,z+q.in(-.05,.05))],.095,.08,{sides:7,kind:'grey',dark:.62,step:.9});
  // The straw is pressed into the shape of what stood here.
  sheet(m,(u,v)=>{const e=Math.min(u,1-u,v,1-v)*6;return V((u-.5)*3.1*(1+.06*noise(v*7,u*2,3)),.018+.03*Math.min(1,e)*noise(u*14,v*8,5),(v-.5)*1.3*(.72+.5*noise(u*7,1,v*3)));},{nu:12,nv:6,name:'A2_straw',scale:[1.9,.37],from:[0,.19],tint:(u,v)=>{const g=.30+.42*noise(u*9,v*7,9);return [g,g*.98,g*.92];},flip:true});
  cord(m,q,[V(-1.2,.10,.1),V(-.8,.045,-.12),V(-.5,.05,.12),V(-.15,.05,-.05),V(.1,.05,.2)],.013,{sides:4});cord(m,q,[V(.9,.06,-.2),V(1.1,.05,.05),V(1.5,.03,.0),V(1.8,.02,.3)],.013,{sides:4});
  tag(m,q,V(.42,.055,.05),{yaw:.5,roll:0,l:.19});return {body:m};};
void fibre;void lerp;
export default {'sack-stack':{make:stack,bake:small},'sack-burst':{make:burst,bake:small},'sack-bare':{make:bare,bake:{rays:10,reach:.5}}};
