// 10장 · how far one tree reaches. Its roots have come up out of the hill a long way from its foot.
// `root-arch`: a root that crossed a bank which has since gone; one walks under it (it runs along x).
// `root-back`: a root lying half in the ground, over which one steps where it dips. Rows: catalog.mjs.
// `ginkgo-child`: what a root sends up where it has come near the light, three stems from one foot.
import {add,clamp,fbm,frame,leafCard,len,lerp,mix,Model,mul,noise,rng,smooth,sub,TAU,unit} from './lib.mjs';
import {limb as L,plates,shoots,skin,rod} from './wood.mjs';

export const archLimbs=[
  [[-6.6,-.9,.5,.50],[-5.4,.5,.25,.66],[-3.9,2.35,-.1,.60],[-1.8,3.35,-.35,.56],[.6,3.45,-.1,.52],[2.7,2.75,.35,.50],[4.3,1.35,.45,.48],[5.5,-.1,.2,.42],[6.2,-.9,-.1,.30]],
  [[-4.6,1.55,.1,.36],[-3.5,1.9,.75,.32],[-2.3,1.3,1.35,.27],[-1.9,.1,1.75,.22],[-1.7,-.6,1.95,.12]],
  [[1.7,3.2,.1,.32],[2.9,3.1,-.7,.28],[4.2,2.0,-1.35,.26],[5.0,.6,-1.7,.22],[5.4,-.6,-1.9,.14]],
];
export const backLimbs=[
  [[-7.0,-.75,.4,.44],[-5.6,.02,.1,.52],[-4.0,.34,-.45,.55],[-2.3,.16,-.35,.48],[-.9,-.26,.25,.42],[.5,-.24,.75,.40],[1.9,.14,.65,.42],[3.4,.22,-.05,.36],[4.9,-.02,-.55,.28],[6.3,-.36,-.5,.18]],
  [[-4.3,.2,-.4,.38],[-3.1,.12,-1.35,.33],[-1.6,.02,-1.95,.26],[.1,-.10,-2.05,.20],[1.4,-.34,-2.5,.12]],
  [[2.6,.1,.35,.30],[3.7,.05,1.25,.25],[5.1,-.10,1.65,.18],[6.2,-.34,2.3,.10]],
];
const tint=(moss,top)=>([x,y,z],n)=>{const g=noise(x*1.5,y*1.5,z*1.5),v=.40+.36*g,clay=smooth(.45-y+(g-.5)*.5,.0,.45)*.5,green=smooth(n[1]+(g-.5)*1.3,.35,.95)*smooth(y,top,top*.3);return mix(mix([v*1.06,v*.94,v*.80],[v*.84,v*.66,v*.48],clay),[v*.52,v*.66,v*.30],green*moss);};
const relief=(x,y,z,r)=>((1-Math.abs(2*noise(x*1.6,y*3.6,z*4.2)-1))**2-.3)*.085*Math.min(1,.25+r/.4)+(fbm(x*1.5,y*1.5,z*1.5,2)-.5)*.14*Math.min(1,r/.35);
function make(limbs,o,hair){
  const m=new Model(),t=tint(o.moss,o.top),strands=limbs.map((p,i)=>L(p,{tiles:i?2:3,k:.24}));
  skin(m,'A2_wood',strands,{h:.085,tris:o.tris,error:.018,relief,tint:t,mode:'bare'});hair?.(m,t);return {body:m};
}
const rootArch=()=>make(archLimbs,{moss:.6,top:6,tris:3400},(m,t)=>{const q=rng(1010);
  for(let i=0;i<30;i++){const s=q.in(-3.6,3.6),y=3.4-.085*(s+.3)**2-.35,l=q.in(.4,1.25),z=q.in(-.45,.35);rod(m,'A2_wood',[[s,y+.1,z,.024],[s+q.in(-.12,.12),y-l*.5,z+q.in(-.08,.08),.015],[s+q.in(-.22,.22),y-l,z+q.in(-.14,.14),.005]],{tint:t,mode:'bare',sides:3,step:.6});}});
const rootBack=()=>make(backLimbs,{moss:.75,top:3,tris:2400});
export const childStems=[
  [[0,-.3,0,.20],[.03,.5,.02,.150],[.10,1.6,-.03,.120],[.06,2.9,.05,.090],[.16,4.2,.02,.055],[.14,5.4,.0,.016]],
  [[-.12,-.2,.10,.14],[-.34,.6,.20,.105],[-.55,1.7,.30,.080],[-.66,2.8,.28,.055],[-.80,3.9,.36,.014]],
  [[.16,-.2,-.06,.12],[.44,.6,-.16,.085],[.70,1.5,-.24,.062],[.92,2.6,-.28,.012]],
];
function child(){
  const body=new Model(),leaf=new Model(),q=rng(1011),strands=childStems.map(p=>L(p,{tiles:1,k:.14})),mains=[];
  for(const [n,y,a,l] of [[0,1.5,.3,1.15],[0,1.9,2.5,1.2],[0,2.4,4.5,1.15],[0,2.9,1.2,1.0],[0,3.4,3.4,.9],[0,3.9,5.4,.75],[0,4.4,.6,.55],[1,1.6,3.6,.8],[1,2.3,2.0,.7],[2,1.4,5.8,.65]]){
    const b=strands[n].pts.reduce((m,p)=>Math.abs(p[1]-y)<Math.abs(m[1]-y)?p:m),c=Math.cos(a),k=Math.sin(a);mains.push(L([[b[0],y,b[2],.042],[b[0]+c*l*.45,y+.26*l,b[2]+k*l*.45,.030],[b[0]+c*l,y+.42*l,b[2]+k*l,.010]],{tiles:1,k:.06}));}
  const tone=p=>{const g=noise(p[0]*3,p[1]*1.4,p[2]*3);return [.40+.26*g,.37+.24*g,.32+.20*g];};
  skin(body,'A2_bark',strands,{h:.045,tris:900,error:.012,relief:plates({deep:.18,fine:.4}),tint:tone});for(const s of mains)rod(body,'A2_bark',s.pts,{sides:4,tint:tone,step:.3});
  const twigs=[...mains.flatMap(m=>shoots(m,q,{from:.25,to:1,gap:.24,length:.55,taper:.4,lift:.18,wild:.3,min:.006,n:3,thick:.5})),...strands.map(s=>({...s,pts:s.pts.slice(s.pts.length*.45|0)}))],heart=[0,2.8,0];
  for(const s of twigs){const many=s.tiles?14:5;for(let k=0;k<many;k++){if(q()<.10)continue;const u=(k+q())/many,i=u*(s.pts.length-1),j=Math.min(s.pts.length-2,i|0),p=mix(s.pts[j].slice(0,3),s.pts[j+1].slice(0,3),i-j),d=unit(add(unit(sub(p,heart)),[q.in(-.8,.8),q.in(-.7,.2),q.in(-.8,.8)])),[x]=frame(d,q()*TAU),w=q.in(.17,.27),kind=q()*8|0,c=[(kind%4)/4,.5+(kind/4|0)*.25,(kind%4+1)/4,.75+(kind/4|0)*.25];
    leafCard(leaf,'A2_leaf',add(p,d,w*.6),mul(x,w),mul(d,w),c,{from:heart,shade:lerp(1.05,1.7,clamp(len(sub(p,heart))/2.4))*q.in(.9,1.1),sway:.55,hue:q(),soft:.6});}}
  return {body,leaves:leaf};
}
export default {'ginkgo-child':{make:child,bake:{reach:.7,ratios:[.42,.13]}},'root-arch':{make:rootArch,bake:{rays:14,reach:.8}},'root-back':{make:rootBack,bake:{rays:14,reach:.5}}};
