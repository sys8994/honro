// 1막의 산을 산마다 다르게 하는 나무들. Rows: catalog.mjs. Trunks as in `stems`, which the hulls are cut from.
// `fir`, `fir-b`: 전나무, straight and dark, in wet ravines. `birch`, `birch-b`: 사스래나무, pale, on cold backs.
// `hornbeam`, `hornbeam-b`: 서어나무, grey and ridged like an arm, where a wood has been left alone.
// `zelkova`: 느티나무 as a village keeps one. `alder`: 오리나무 with its feet in the water.
import {add,clamp,cross,frame,leafCard,lerp,mix,Model,mul,noise,rng,smooth,sub,TAU,unit} from './lib.mjs';
import {limb,plates,rod,shoots,skin} from './wood.mjs';

export const stems={
  fir:[[0,-.45,0,.52],[.01,.12,0,.36],[.02,1.0,.01,.30],[.03,2.6,.0,.27],[.0,4.6,.03,.225],[.05,6.8,.0,.170],[.02,9.0,.02,.110],[.04,11.0,.0,.052],[.05,12.4,0,.014]],
  'fir-b':[[0,-.45,0,.40],[.0,.12,0,.27],[.04,1.0,.02,.225],[.02,2.6,.04,.195],[.07,4.4,.0,.150],[.03,6.2,.03,.098],[.06,7.9,.0,.046],[.05,9.0,0,.012]],
  birch:[[0,-.4,0,.34],[.03,.1,0,.215],[.16,1.2,.05,.170],[.20,2.6,.12,.150],[.06,4.2,.10,.122],[.10,5.8,-.02,.090],[.26,7.4,.04,.052],[.22,8.8,.10,.014]],
  'birch-b':[[0,-.4,0,.30],[-.05,.1,.02,.195],[-.34,1.1,.06,.155],[-.56,2.4,.04,.135],[-.50,3.8,-.08,.105],[-.24,5.2,-.10,.072],[-.20,6.6,0,.036],[-.10,7.5,0,.012]],
  hornbeam:[[0,-.45,0,.52],[.0,.1,0,.360],[.05,.9,.02,.290],[-.05,2.0,.05,.262],[.05,3.1,.0,.225],[.20,4.3,-.06,.170],[.16,5.6,.02,.120],[.34,6.9,.06,.070],[.30,8.1,0,.016]],
  'hornbeam-b':[[0,-.45,0,.46],[.03,.1,.0,.310],[.22,.8,-.04,.250],[.52,1.7,-.02,.225],[.62,2.8,.06,.190],[.46,3.9,.10,.145],[.40,5.1,.0,.095],[.48,6.2,-.04,.050],[.44,7.0,0,.014]],
  zelkova:[[0,-.5,0,1.02],[0,.12,0,.70],[.03,1.0,.02,.56],[.02,2.1,.0,.54],[.10,3.0,.04,.40],[.20,4.3,.06,.27],[.10,5.9,.0,.17],[.20,7.6,.06,.085],[.16,9.0,0,.016]],
  alder:[[0,-.45,0,.34],[.02,.1,0,.225],[.10,1.1,.03,.180],[.06,2.4,.06,.158],[.16,3.8,.0,.126],[.10,5.2,.04,.088],[.16,6.6,.0,.046],[.14,7.6,0,.012]],
};
const tones={ // [dark, light, ridge of colour, lichen]
  fir:[.30,.52,[.96,.95,.92],.5],birch:[.92,1.55,[1.10,1.04,.96],.10],hornbeam:[.44,.72,[.96,1.0,1.02],.34],zelkova:[.38,.66,[1.02,.94,.84],.45],alder:[.28,.48,[.98,.94,.88],.30],
};
const bark=([lo,hi,w,green])=>(p,n)=>{const g=noise(p[0]*1.4,p[1]*.9,p[2]*1.4),f=noise(p[0]*6,p[1]*2.2,p[2]*6),v=lerp(lo,hi,g*.6+f*.4),m=green*smooth(-n[2]*.5-n[0]*.2+n[1]*.5+(g-.5)*1.5+smooth(2.4-p[1],0,2.4)*.7,.45,1.05);return mix([v*w[0],v*w[1],v*w[2]],[v*.56,v*.70,v*.34],m);};
// Pale bark comes away in bands that run round the trunk, and is black where a branch was.
const paper=(p,n)=>{const g=noise(p[0]*1.5,p[1]*1.1,p[2]*1.5),b=noise(p[0]*2.2,p[1]*11,p[2]*2.2),s=noise(p[0]*3+9,p[1]*2.4,p[2]*3),v=lerp(.84,1.62,g*.5+b*.5)*lerp(1,.42,smooth(b,.66,.78)*.8)*lerp(1,.30,smooth(s,.72,.80))*lerp(.46,1,smooth(p[1],.1,1.5));return [v*1.10,v*1.02,v*.92];};
const roots=(q,n,foot,l,r)=>[...Array(n)].map((_,i)=>{const a=i*TAU/n+q.in(-.25,.25),L=l*q.in(.75,1.2),R=r*q.in(.85,1.15);return limb([[foot[0]+Math.cos(a)*R*.7,.55,foot[2]+Math.sin(a)*R*.7,R*.8],[foot[0]+Math.cos(a)*(R+.20),.14,foot[2]+Math.sin(a)*(R+.20),R],[Math.cos(a+.2)*L*.7,-.02,Math.sin(a+.2)*L*.7,R*.6],[Math.cos(a+.1)*L,-.28,Math.sin(a+.1)*L,R*.2]],{tiles:1,k:.14});});
const at=(trunk,y)=>trunk.pts.reduce((m,p)=>Math.abs(p[1]-y)<Math.abs(m[1]-y)?p:m);

// What closes a crown: whole sprays of twig, still holding some of their leaves. They carry its outline as far as it is seen;
// `keep`: share of them low and high in the tree, `bare`: how many have let go of nearly everything.
export function crown(leaf,q,shoots_,{name='A2_leaf',keep=[.9,.7],size=[.34,.56],high=9,bare=.5,from=.28}={}){
  const heart=[0,high*.5,0];
  for(const s of shoots_)for(const u of s.pts.length>4?[.5,1]:[1]){const i=Math.max(1,Math.round(u*(s.pts.length-1))),p=s.pts[i].slice(0,3),t=clamp((p[1]-high*from)/(high*.6));if(q()>lerp(...keep,t))continue;
    const d=unit(add(unit(sub(p,s.pts[i-1].slice(0,3))),[q.in(-.35,.35),q.in(-.15,.35),q.in(-.35,.35)])),[x]=frame(d,q()*TAU),w=q.in(...size)*lerp(1.1,.8,t),sparse=q()<bare,e=sparse?1+(q()*3|0):(q()*4|0),row=sparse?.75:.5;
    leafCard(leaf,name,add(p,d,w*.72),mul(x,w*.84),mul(d,w),[e/4,row,(e+1)/4,row+.25],{from:heart,shade:q.in(.72,1.08),sway:.5,hue:q(),soft:.6});}
}
// ------------------------------------------------------------------ 잎 지는 나무
// mains: [height, turn, reach, rise, thickness, elbow]; leaves: how many stay, where, how large, which pictures.
const crowns={
  birch:{mains:[[2.6,.6,1.5,1.3],[3.2,3.7,1.4,1.3],[3.8,2.1,1.6,1.5],[4.3,5.3,1.4,1.4],[4.9,.2,1.4,1.3],[5.4,3.9,1.2,1.2],[5.9,1.7,1.1,1.1],[6.5,5.6,.9,.9],[7.1,2.8,.7,.8]],thick:.44,name:'A2_leaf_gold',keep:[.80,.75],size:[.26,.42],gap:.30,length:.95,droop:.34,tone:'birch',roots:[5,.75,.10],relief:plates({deep:.10,fine:.2})},
  'birch-b':{mains:[[1.9,3.4,1.4,1.4],[2.5,.5,1.5,1.4],[3.1,4.9,1.3,1.3],[3.7,1.9,1.4,1.3],[4.3,3.6,1.1,1.1],[4.9,.3,1.0,1.0],[5.6,4.6,.8,.9]],thick:.46,name:'A2_leaf_gold',keep:[.80,.75],size:[.26,.42],gap:.30,length:.9,droop:.34,tone:'birch',roots:[5,.7,.09],relief:plates({deep:.10,fine:.2})},
  hornbeam:{mains:[[2.1,.9,2.4,1.1],[2.7,4.0,2.5,1.2],[3.2,2.5,2.4,1.2],[3.8,5.5,2.2,1.2],[4.4,.3,2.1,1.2],[5.0,3.5,1.8,1.1],[5.6,1.9,1.6,1.0],[6.2,5.0,1.3,.9],[6.9,.9,1.0,.8]],thick:.56,name:'A2_leaf_rust',keep:[1,.85],size:[.34,.54],gap:.34,length:.95,droop:.10,tone:'hornbeam',roots:[7,1.25,.15],relief:plates({deep:.34,fine:.3,burls:[[.1,1.5,.2,.10]]})},
  'hornbeam-b':{mains:[[1.5,2.9,2.3,1.0],[2.1,.2,2.2,1.1],[2.7,4.4,2.1,1.2],[3.3,1.6,2.0,1.1],[3.9,5.7,1.7,1.0],[4.6,3.1,1.4,.9],[5.3,.9,1.1,.8]],thick:.56,name:'A2_leaf_rust',keep:[1,.85],size:[.34,.54],gap:.34,length:.95,droop:.10,tone:'hornbeam',roots:[6,1.15,.14],relief:plates({deep:.34,fine:.3})},
  zelkova:{mains:[[2.2,.5,4.1,2.5,.30],[2.5,2.6,4.3,2.3,.31],[2.4,4.5,4.2,2.6,.30],[3.1,1.5,3.4,2.5,.22],[3.3,3.6,3.3,2.5,.22],[3.6,5.6,3.2,2.4,.20],[4.6,.2,2.6,2.0],[5.2,2.9,2.4,1.9],[5.8,4.8,2.0,1.7],[6.6,1.2,1.6,1.4]],thick:.56,name:'A2_leaf_rust',keep:[1,.92],size:[.42,.66],gap:.46,length:1.25,droop:.06,tone:'zelkova',roots:[8,2.1,.30],relief:plates({deep:.6,fine:.7,burls:[[.35,1.5,.3,.22],[-.4,.8,-.2,.18]]}),tris:4200},
  alder:{mains:[[2.2,.2,1.5,.7],[2.8,3.2,1.5,.7],[3.4,1.6,1.5,.7],[3.9,4.8,1.4,.7],[4.5,.7,1.2,.6],[5.1,3.7,1.1,.6],[5.7,2.2,.8,.5],[6.2,5.2,.6,.5]],thick:.46,name:'A2_leaf',keep:[.75,.7],size:[.28,.44],gap:.32,length:.8,droop:.02,tone:'alder',roots:[6,.9,.12],relief:plates({deep:.5,fine:.8})},
};
const broad=(kind,seed)=>()=>{
  const c=crowns[kind],body=new Model(),leaf=new Model(),q=rng(seed),line=stems[kind],trunk=limb(line,{tiles:3,k:.22}),strands=[trunk,...roots(q,c.roots[0],[line[1][0],0,line[1][2]],c.roots[1],c.roots[2])];
  const mains=c.mains.map(([y,a,l,up,r0])=>{const b=at(trunk,y),r=r0??b[3]*c.thick,C=Math.cos(a),s=Math.sin(a),k=q.in(-.35,.35);
    return limb([[b[0],y,b[2],r],[b[0]+C*l*.24,y+up*.30,b[2]+s*l*.24,r*.82],[b[0]+(C-s*k*.5)*l*.52,y+up*.52,b[2]+(s+C*k*.5)*l*.52,r*.60],[b[0]+(C-s*k)*l*.78,y+up*.84,b[2]+(s+C*k)*l*.78,r*.36],[b[0]+(C-s*k*.7)*l,y+up*1.02,b[2]+(s+C*k*.7)*l,.012]],{tiles:1,k:.12});});
  strands.push(...mains);const tint=c.tone==='birch'?paper:bark(tones[c.tone]);
  skin(body,'A2_bark',strands,{h:kind==='zelkova'?.075:.055,tris:c.tris??2900,error:.013,relief:c.relief,tint});
  const how={wild:.36,min:.009,n:4,thick:.55,droop:c.droop},second=mains.flatMap(m=>shoots(m,q,{...how,from:.28,gap:c.gap*1.5,length:c.length,taper:.35,lift:.42})),top={...trunk,pts:trunk.pts.slice(trunk.pts.length*.66|0)};
  second.push(...shoots(top,q,{...how,from:.1,gap:c.gap,length:c.length*.8,taper:.4,lift:.5}));
  const twigs=second.flatMap(s=>shoots(s,q,{from:.35,to:1,gap:c.gap,length:c.length*.46,taper:.3,lift:.3,wild:.5,min:.005,n:2,thick:.6,droop:c.droop}));
  for(const s of second)rod(body,'A2_bark',s.pts,{sides:4,tint:p=>mul(tint(p,[0,0,1]),.82),step:.5});for(const s of twigs)rod(body,'A2_bark',s.pts,{sides:3,tint:p=>mul(tint(p,[0,0,1]),.62),step:.6});
  crown(leaf,q,[...second,...twigs],{name:c.name,keep:c.keep,size:c.size,high:line.at(-1)[1]});
  return {body,leaves:leaf};
};

// ------------------------------------------------------------------ 전나무
// Cells of the needle picture: a flat fan, and a fringe that hangs (RB_foliage_pine).
const clump=[.373,.697,.650,.975],wide=[[.010,.836,.340,.725],[.004,.988,.348,.867]];
const fir=(kind,seed,{from,reach,gap})=>()=>{
  const body=new Model(),leaf=new Model(),q=rng(seed),line=stems[kind],high=line.at(-1)[1],trunk=limb(line,{tiles:3,k:.22}),tint=bark(tones.fir);
  skin(body,'A2_bark',[trunk,...roots(q,6,[0,0,0],.95,.13)],{h:.055,tris:1500,error:.013,relief:plates({deep:.5,fine:.9}),tint});
  // Whorl over whorl: the lowest hang and are half dead, the highest point up.
  let roll=0;for(let y=from;y<high-.35;y+=gap*q.in(.8,1.2)*lerp(1,.62,y/high)){
    const t=(y-from)/(high-from),l=reach*(1-t)**.82*lerp(.66,1,smooth(t,0,.14))+.22,b=at(trunk,y),n=t>.86?4:5;roll+=.55;
    for(let i=0;i<n;i++){if(t<.10&&q()<.45)continue;const a=roll+i*TAU/n+q.in(-.2,.2),L=l*q.in(.78,1.12),C=Math.cos(a),s=Math.sin(a),drop=lerp(-.34,.40,t)*L,P=u=>[b[0]+C*L*u,y+drop*u-.10*L*u*(1-u)*2+.14*L*u*u,b[2]+s*L*u];
      rod(body,'A2_bark',[0,.35,.7,1].map(u=>[...P(u),lerp(.045*lerp(1,.5,t),.006,u)]),{sides:4,tint:p=>mul(tint(p,[0,0,1]),.8),step:.6});
      const k=Math.max(2,Math.round(L/.34));for(let j=0;j<k;j++){const u=lerp(.24,1,(j+.5)/k),p=P(u),out=unit(sub(P(Math.min(1,u+.1)),P(u-.1))),side=unit(cross([0,1,0],out)),w=lerp(.30,.52,Math.sin(Math.PI*clamp(u*.9+.1)))*lerp(1.05,.66,t)*q.in(.86,1.14);
        // A branch is a flat spray: one card lies along it, one hangs from it.
        leafCard(leaf,'A2_needles',add(p,[0,.03,0]),mul(unit(add(side,out,q.in(-.3,.3))),w),mul(out,w*.9),clump,{from:[b[0],y-1.4,b[2]],shade:lerp(.46,.92,u)*lerp(.86,1.05,t),sway:.3+.4*u,hue:.05+.22*q()});
        if(j%2===0)leafCard(leaf,'A2_needles',add(p,[0,-.10*w/.4,0]),mul(unit(add(side,out,q.in(-.6,.6))),w*.92),unit(add([0,1,0],out,.45)).map(v=>v*w*.40),wide[q()*2|0],{from:[b[0],y-1,b[2]],shade:lerp(.38,.74,u),sway:.45,hue:.05+.2*q()});}
    }}
  return {body,needles:leaf};
};
const trees={reach:.8,rays:16,ratios:[.34,.10],errors:[.03,.12]};
export default {
  fir:{make:fir('fir',1301,{from:1.9,reach:2.35,gap:.62}),bake:trees},'fir-b':{make:fir('fir-b',1303,{from:.9,reach:2.0,gap:.56}),bake:trees},
  ...Object.fromEntries(Object.keys(crowns).map((k,i)=>[k,{make:broad(k,1311+i*4),bake:trees}])),
};
