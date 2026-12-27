// Ground held up by hand: fieldstone banks, the steps let into them, and the low
// walls round a yard. Every act may use them. Stones are what the hill gave, laid
// big ones low, the head never quite level (Yangdong, Naganeupseong, Buseoksa).
import {add,block,boulder,clamp,cord,dryWall,lerp,Model,noise,pole,range,rng,smooth,TAU} from './lib.mjs';

const uneven=(seed,H,by)=>t=>H+(noise(t*3.1+seed%89,seed*.37,.5)-.5)*by;
// The held ground is level with y=H. Front +Z; its foot goes .6 into the ground.
const bank=(seed,H,W=4)=>()=>{const m=new Model(),q=rng(seed),head=uneven(seed,H+.6-.20,.10);
  dryWall(m,q,[-W/2,-.6,.12],[W/2,-.6,.12],{height:H+.6,thick:.74,size:[.26,1.05],top:head,flat:[.46,.86],moss:.34,dark:1.04,warm:.03,batter:.10,blind:true,faces:40});
  // Long stones tie the head into the ground behind it.
  for(let x=-W/2;x<W/2-.01;){let w=q.in(.55,1.25);if(W/2-x-w<.4)w=W/2-x;block(m,q,[x+w/2,H-.14+q.in(-.02,.03),q.in(-.24,-.18)],[w/2-.008,.13,q.in(.62,.72)],{yaw:q.in(-.05,.05),roll:q.in(-.02,.02),bevel:q.in(.25,.5),chips:5,rough:.04,n:[3,1,2],moss:q.in(.12,.42),dark:q.in(.78,1.12),warm:q.in(-.02,.05)});x+=w;}
  // What has worked loose lies at the foot.
  for(const x of range(3,()=>q.in(-W/2+.3,W/2-.3)))boulder(m,seed*7+Math.round(x*50),[x,q.in(-.02,.05),q.in(.72,1.05)],[q.in(.13,.26),q.in(.09,.17),q.in(.12,.22)],{moss:.4,level:1,dark:q.in(.8,1.05)});
  return {body:m};};
// Slabs let into the bank. High end at -Z, level with a terrace of H.
export const stepRun={'field-steps-low':[1.2,2.3],'field-steps':[2.4,4.6]};
const steps=(seed,H,run,W=1.15)=>()=>{const m=new Model(),q=rng(seed),n=Math.round(H/.2);
  for(let i=0;i<n;i++){const y=H*(n-i)/n,z=-run/2+run*(i+.5)/n;let x=-W-q.in(0,.12);const end=W+q.in(0,.12);
    while(x<end-.01){let w=q.in(.7,1.7);if(end-x-w<.45)w=end-x;block(m,q,[x+w/2,y-.13,z+.05+q.in(-.03,.03)],[w/2-.006,.13,run/n/2+q.in(.09,.16)],{yaw:q.in(-.04,.04),roll:q.in(-.02,.02),bevel:q.in(.22,.42),chips:4,rough:.03,n:[3,1,2],moss:i%3?.16:.30,dark:q.in(.84,1.10),warm:q.in(-.02,.05)});x+=w;}}
  for(const s of [-1,1])for(let i=0;i<Math.ceil(run/.62);i++){const z=-run/2+.3+i*.62,t=clamp((z+run/2)/run,0,1),y=H*(1-t);
    boulder(m,seed+i*3+(s>0?50:0),[s*(W+.30+q.in(0,.10)),y-.10,z],[q.in(.24,.34),q.in(.26,.40),q.in(.30,.42)],{moss:.34,level:1,flat:.3,dark:q.in(.84,1.08)});}
  return {body:m};};
// A yard wall one can look over: two faces, a rounded head.
const dyke=(seed,H,W=4,broken=null)=>()=>{const m=new Model(),q=rng(seed),foot=.75,head=t=>foot+uneven(seed,H,.20)(t)*(broken?broken(t):1);
  dryWall(m,q,[-W/2,-foot,0],[W/2,-foot,0],{height:H+foot,thick:.56,size:[.18,.66],top:head,flat:[.46,.9],moss:.36,dark:1.02,warm:.04,batter:.10,faces:36});
  if(broken)for(let i=0;i<14;i++){const x=q.in(-.9,1.5),z=q.sign()*q.in(.3,1.1);boulder(m,seed*5+i,[x,q.in(.02,.12),z],[q.in(.12,.28),q.in(.09,.18),q.in(.12,.24)],{moss:.36,level:1,dark:q.in(.8,1.08)});}
  return {body:m};};
// Cut stalks stood up to dry: sheaves leaning on each other, tied under the ears.
const stook=(seed,n)=>()=>{const m=new Model(),q=rng(seed);
  for(let i=0;i<n;i++){const a=i/n*TAU+q.in(-.15,.15),r=n>1?.34:.0,top=[Math.cos(a)*.07,1.02+q.in(-.05,.08),Math.sin(a)*.07],foot=[Math.cos(a)*r,-.04,Math.sin(a)*r],at=t=>[lerp(foot[0],top[0],t),lerp(foot[1],top[1],t),lerp(foot[2],top[2],t)];
    for(let k=0;k<5;k++){const b=k/5*TAU+q.in(-.3,.3),e=q.in(.06,.10),p=t=>add(at(t),[Math.cos(b)*e*(t>.72?(t-.72)*3.4+.62:1.15-t*.74),(t>.95?q.in(-.03,.06):0),Math.sin(b)*e*(t>.72?(t-.72)*3.4+.62:1.15-t*.74)]);
      pole(m,q,[p(0),p(.4),p(.72),p(1)],.075,.055,{sides:5,step:.5,knots:.02,name:'A2_straw',dark:q.in(.8,1.1)});}
    cord(m,q,range(9,j=>add(at(.72),[Math.cos(j/8*TAU)*.115,0,Math.sin(j/8*TAU)*.115])),.014);}
  return {body:m};};
// The gutter of a street: two kerbs, a silted bed, a slab across where people step over. 5.7 long; rise as the paving beside it.
const drain=(seed,rise)=>()=>{const m=new Model(),q=rng(seed),L=5.72,at=x=>x*rise;
  for(const s of [-1,1])for(let x=-L/2;x<L/2-.01;){let w=q.in(.6,1.3);if(L/2-x-w<.4)w=L/2-x;block(m,q,[x+w/2,at(x+w/2)-.10+q.in(-.02,.025),s*.37],[w/2-.008,.19,q.in(.09,.13)],{yaw:q.in(-.03,.03),bevel:q.in(.2,.4),chips:4,rough:.03,n:[3,1,1],moss:q.in(.1,.4),dark:q.in(.8,1.05),warm:q.in(-.02,.04)});x+=w;}
  for(let x=-L/2;x<L/2-.01;x+=L/6)block(m,q,[x+L/12,at(x+L/12)-.16,0],[L/12,.08,.32],{bevel:.1,chips:2,rough:.02,n:[2,1,2],moss:.5,dark:.42});
  for(const x of [-1.62,1.2])for(const k of [0,1])block(m,q,[x+k*.44,at(x+k*.44)+.10,q.in(-.04,.04)],[.205,.055,q.in(.52,.60)],{yaw:q.in(-.07,.07),bevel:.3,chips:4,rough:.03,n:[1,1,3],moss:.12,dark:q.in(.88,1.1)});
  return {body:m};};
const small={ratios:[.40,.13],errors:[.03,.10]};
export default {
  'field-bank':{make:bank(5101,2.4),bake:small},'field-bank-b':{make:bank(5107,2.4),bake:small},
  'field-bank-low':{make:bank(5113,1.2),bake:small},'field-bank-low-b':{make:bank(5119,1.2),bake:small},
  'field-steps':{make:steps(5123,...stepRun['field-steps']),bake:small},'field-steps-low':{make:steps(5129,...stepRun['field-steps-low']),bake:small},
  'field-dyke':{make:dyke(5131,1.25),bake:{...small,keep:.8}},'field-dyke-b':{make:dyke(5137,1.05),bake:{...small,keep:.8}},
  'street-drain':{make:drain(5153,0),bake:small},'street-drain-rise':{make:drain(5159,.054),bake:small},
  'field-stook':{make:stook(5147,5),bake:small},
  'field-dyke-gap':{make:dyke(5141,1.2,4,t=>lerp(1,.34,smooth(t,.30,.46)*(1-smooth(t,.74,.92)))),bake:{...small,keep:.8}},
};
