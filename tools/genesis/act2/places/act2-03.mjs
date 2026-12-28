// 13장 · a pine that went down with the mountain: it lies from its root plate to where the crown broke off.
// x runs along the trunk, the plate at -half; the back of the trunk is a way across (`pineLog`). Rows: catalog.mjs.
import {fbm,mix,Model,noise,rng,smooth} from './lib.mjs';
import {limb as grow,shoots,skin,rod} from './wood.mjs';

export const pineLog={half:6.3,top:1.0};
const half=pineLog.half,limb=(row,o)=>grow(row.map(([x,...p])=>[x-half,...p]),o);
function fallenPine(){
  const m=new Model(),q=rng(1303);
  const spine=[[-.55,.58,.02,.62],[.2,.56,0,.56],[1.6,.55,.05,.48],[4,.56,.12,.45],[7,.60,.02,.41],[10,.66,-.16,.36],[11.8,.70,-.24,.32],[12.6,.72,-.26,.20],[13.1,.62,-.20,.05]],strands=[limb(spine,{tiles:3,k:.16})];
  // The plate: roots that ran flat through thin soil, torn up all together. Its upper half stands, the lower is crushed under.
  const roots=[];for(let i=0;i<15;i++){const a=i/15*6.283+q.in(-.16,.16),up=Math.sin(a),l=(up>-.2?1.75:1.0)*q.in(.75,1.15),r=q.in(.12,.22),dx=q.in(-.5,.15),z=Math.cos(a);
    roots.push(limb([[-.25,.6+up*.12,z*.12,r],[-.45,.6+up*.5,z*.5,r*.95],[-.5+dx*.4,.62+up*l*.7,z*l*.74+q.in(-.12,.12),r*.55],[-.55+dx,.62+up*l+q.in(-.2,.2),z*l*1.08,r*.16]],{tiles:1,k:.14}));}
  strands.push(...roots);
  const arms=[[[5.2,.75,.2,.13],[5.5,1.35,.7,.10],[6.1,1.9,1.15,.06],[6.5,2.5,1.2,.02]],[[7.6,.75,-.1,.13],[7.9,1.2,-.8,.10],[8.7,1.45,-1.6,.06],[9.6,1.3,-2.2,.02]],[[9.1,.8,.05,.13],[9.4,1.6,.35,.10],[10.1,2.5,.45,.065],[10.3,3.4,.2,.02]],[[10.6,.75,-.2,.12],[11.3,.8,-1.0,.08],[12.3,.55,-1.7,.03]],[[11.2,.8,-.1,.11],[11.8,1.0,.7,.08],[12.8,.8,1.5,.03]],[[3.4,.8,.3,.11],[3.5,1.25,.75,.08]]];
  for(const a of arms)strands.push(limb(a,{tiles:1,k:.09}));
  const tint=([px,...r],n)=>{const p=[px+half,...r],g=noise(p[0]*1.6,p[1]*2,p[2]*2),v=.62+.36*g,wet=smooth(n[1]+(g-.5)*1.3,.25,.95)*smooth(p[0],10.5,6),clay=smooth(p[0],.35,-.5);return mix(mix([v*1.05,v*.93,v*.80],[v*.40,v*.60,v*.20],wet*.8),[v*.92,v*.66,v*.46],clay*.6);};
  skin(m,'A2_wood',strands,{h:.075,tris:4300,error:.016,relief:(x,y,z,r)=>((1-Math.abs(2*noise(x*1.1,y*7,z*7)-1))**2-.3)*.07*Math.min(1,.25+r/.4)+(fbm(x*1.3,y*2,z*2,2)-.5)*.10*Math.min(1,r/.3),tint,mode:'bare'});
  for(const a of strands.slice(-6,-1))for(const s of shoots(a,q,{from:.35,gap:.5,length:.8,taper:.5,lift:.12,wild:.45,min:.012,n:3,thick:.5}))rod(m,'A2_wood',s.pts,{tint,mode:'bare',sides:4,step:.4});
  return {body:m};
}
export default {'fallen-pine':{make:fallenPine,bake:{rays:16,reach:.8}}};
