// 1막 2장 · what stands and creeps in the wood between the pines. Rows: catalog.mjs.
// `oak-a`, `oak-b`: 참나무 late in the year, a few dry leaves still on the twigs. Trunks as in `oakTrunks`.
// `pine-foot-a`, `-b`, `-c`: the roots of an old pine where the slope has washed out from under them (+z is downhill).
// `sasa-a`, `sasa-b`: 조릿대, knee to hip high, green all winter under the trees.
import {add,clamp,cross,fbm,frame,leafCard,lerp,len,mix,Model,mul,noise,pole,rng,smooth,sub,TAU,unit} from './lib.mjs';
import {limb,plates,rod,shoots,skin} from './wood.mjs';

const bark=(lo,hi,green)=>(p,n)=>{const g=noise(p[0]*1.4,p[1]*.9,p[2]*1.4),f=noise(p[0]*6,p[1]*2.2,p[2]*6),v=lerp(lo,hi,g*.6+f*.4),m=green*smooth(-n[2]*.5-n[0]*.2+n[1]*.5+(g-.5)*1.5+smooth(2.4-p[1],0,2.4)*.7,.45,1.05);return mix([v*1.02,v*.95,v*.86],[v*.56,v*.70,v*.34],m);};
export const oakTrunks={
  a:[[0,-.45,0,.50],[.02,.10,0,.335],[.05,.8,.03,.262],[-.06,1.9,.06,.235],[-.02,3.0,.0,.215],[.16,4.2,-.08,.180],[.10,5.5,.02,.135],[.30,6.8,.10,.090],[.24,8.1,.0,.050],[.40,9.0,.05,.018]],
  b:[[0,-.45,0,.46],[-.03,.10,.02,.310],[-.16,.9,.05,.245],[-.42,1.9,.02,.215],[-.58,3.0,-.10,.185],[-.40,4.1,-.20,.150],[-.10,5.2,-.10,.110],[.10,6.3,.0,.070],[.02,7.3,.10,.022]],
};
const arms={
  a:[[2.5,.5,2.6,.9],[3.0,3.5,2.4,1.1],[3.6,2.0,2.7,1.2],[4.1,5.2,2.3,1.1],[4.7,.1,2.2,1.2],[5.2,3.9,2.0,1.1],[5.8,1.6,1.8,1.0],[6.3,5.7,1.6,.9],[6.9,2.9,1.3,.8],[7.5,.8,1.1,.7]],
  b:[[2.0,3.2,2.7,1.0],[2.6,.3,2.1,1.0],[3.1,4.6,2.3,1.1],[3.6,1.9,2.2,1.0],[4.2,5.9,1.9,1.1],[4.7,3.3,1.7,.9],[5.3,.9,1.5,.9],[5.9,4.4,1.2,.7]],
};
const oak=(kind,seed)=>()=>{
  const body=new Model(),leaf=new Model(),q=rng(seed),trunk=limb(oakTrunks[kind],{tiles:3,k:.22}),strands=[trunk],root=trunk.pts.find(p=>p[1]>.1);
  for(let i=0;i<6;i++){const a=i*1.05+q.in(-.2,.2),l=q.in(.75,1.2),r=q.in(.11,.16);strands.push(limb([[root[0]+Math.cos(a)*.10,.55,Math.sin(a)*.10,r*.8],[Math.cos(a)*.32,.14,Math.sin(a)*.32,r],[Math.cos(a+.2)*l*.7,-.02,Math.sin(a+.2)*l*.7,r*.6],[Math.cos(a+.1)*l,-.28,Math.sin(a+.1)*l,r*.2]],{tiles:1,k:.14}));}
  const mains=arms[kind].map(([y,a,l,up])=>{const b=trunk.pts.reduce((m,p)=>Math.abs(p[1]-y)<Math.abs(m[1]-y)?p:m),r=b[3]*.56,c=Math.cos(a),s=Math.sin(a),k=q.in(-.35,.35);
    // An oak limb leaves level, elbows, and goes up to the light.
    return limb([[b[0],y,b[2],r],[b[0]+c*l*.30,y+up*.16,b[2]+s*l*.30,r*.80],[b[0]+(c-s*k*.5)*l*.58,y+up*.22,b[2]+(s+c*k*.5)*l*.58,r*.60],[b[0]+(c-s*k)*l*.80,y+up*.72,b[2]+(s+c*k)*l*.80,r*.40],[b[0]+(c-s*k*.7)*l,y+up*1.05,b[2]+(s+c*k*.7)*l,.014]],{tiles:1,k:.12});});
  strands.push(...mains);const tint=bark(.30,.60,.55);
  skin(body,'A2_bark',strands,{h:.055,tris:3000,error:.013,relief:plates({deep:.75,fine:1.1,burls:[[oakTrunks[kind][3][0]+.18,1.9,.1,.12]]}),tint});
  const second=mains.flatMap(m=>shoots(m,q,{from:.26,to:1,gap:.50,length:1.0,taper:.35,lift:.42,wild:.42,min:.010,n:4,thick:.55})),top={...trunk,pts:trunk.pts.slice(trunk.pts.length*.66|0)};second.push(...shoots(top,q,{from:.1,to:1,gap:.34,length:.85,taper:.4,lift:.5,wild:.4,min:.010,n:4,thick:.5}));
  const twigs=second.flatMap(s=>shoots(s,q,{from:.35,to:1,gap:.34,length:.46,taper:.3,lift:.3,wild:.5,min:.005,n:2,thick:.6}));
  for(const s of second)rod(body,'A2_bark',s.pts,{sides:4,tint:p=>tint(p,[0,0,1]),step:.5});for(const s of twigs)rod(body,'A2_bark',s.pts,{sides:3,tint:p=>tint(p,[0,0,1]),step:.6});
  // The dry leaves of an oak stay on till the buds push them off: low and inside, hardly any at the top.
  const heart=[0,4.2,0];for(const s of [...twigs,...second]){const p=s.pts.at(-1).slice(0,3);if(q()>lerp(.92,.30,clamp((p[1]-2.5)/5)))continue;const d=unit(add(unit(sub(p,s.pts.at(-2).slice(0,3))),[q.in(-.4,.4),q.in(-.3,.3),q.in(-.4,.4)])),[x]=frame(d,q()*TAU),w=q.in(.20,.31),c=q()<.5?(q()*4|0):(q()*3|0),row=q()<.45?.5:.75;
    leafCard(leaf,'A2_leaf',add(p,d,w*.7),mul(x,w),mul(d,w),[c/4,row,(c+1)/4,row+.25],{from:heart,shade:q.in(.8,1.1),sway:.5,hue:.85+.15*q(),soft:.6});}
  return {body,leaves:leaf};
};

// [turn from downhill, reach, thickness, lift where it leaves the ground, swing]
const feet={
  a:[[.1,2.5,.13,.20,.3],[.9,1.9,.12,.14,-.3],[-.75,2.2,.14,.18,.35],[1.9,1.4,.10,.07,.2],[-1.8,1.5,.11,.08,-.25],[3.0,1.0,.09,.03,.1],[-2.5,1.1,.09,.04,.2]],
  b:[[-.25,2.9,.14,.22,-.4],[.55,2.0,.11,.16,.3],[-1.1,1.7,.12,.12,.2],[1.5,1.6,.11,.10,-.2],[2.6,1.1,.09,.04,.15],[-2.2,1.3,.10,.06,-.2]],
  c:[[.3,1.7,.11,.10,.25],[-.6,1.9,.12,.12,-.3],[1.4,1.3,.10,.07,.2],[-1.6,1.4,.10,.07,.2],[2.8,1.0,.08,.03,0]],
};
const pineFoot=(kind,seed)=>()=>{
  const m=new Model(),q=rng(seed),strands=[];
  for(const [a,l,r,up,w] of feet[kind]){
    const P=(t,y,k,swing=0)=>{const b=a+swing;return [Math.sin(b)*l*t,y,Math.cos(b)*l*t,r*k];},line=[P(.05,.34,1.15),P(.16,.17+up*.3,1.1),P(.34,up,.95,w*.3),P(.55,up*.62,.74,w*.1),P(.78,.02,.5,w*.5),P(1,-.16,.18,w*.4)];
    strands.push(limb(line,{tiles:1,k:.12}));
    for(const [n,s] of [[2,1],[3,-1]]){const o=line[n],g=a+s*q.in(.6,1.0),k=l*q.in(.28,.46);strands.push(limb([[o[0],o[1],o[2],o[3]*.66],[o[0]+Math.sin(g)*k*.5,o[1]*.5+.02,o[2]+Math.cos(g)*k*.5,o[3]*.46],[o[0]+Math.sin(g+.2*s)*k,-.10,o[2]+Math.cos(g+.2*s)*k,o[3]*.14]],{tiles:1,k:.07}));}
  }
  const tint=([x,y,z],n)=>{const g=noise(x*3,y*3,z*3),v=.40+.34*g,worn=smooth(n[1]+(g-.5)*.8,.5,1)*smooth(y,.06,.2),green=smooth(g+(.16-y)*2.2,.75,1.25);return mix(mix([v*.92,v*.66,v*.46],[v*1.3,v*1.02,v*.78],worn*.6),[v*.50,v*.60,v*.27],green*.6);};
  skin(m,'A2_wood',strands,{h:.045,tris:1300,error:.014,relief:(x,y,z,r)=>((1-Math.abs(2*noise(x*4,y*5,z*4)-1))**2-.3)*.030+(fbm(x*3,y*3,z*3,2)-.5)*.045*Math.min(1,r/.12),tint,mode:'bare'});
  return {body:m};
};

const sasa=(seed,n,R,tall)=>()=>{
  const stem=new Model(),leaf=new Model(),q=rng(seed);
  for(let k=0;k<n;k++){const a=k*2.39996+q()*.6,r=R*Math.sqrt((k+.3)/n),h=q.in(...tall)*(1.1-.35*r/R),lean=q.in(.05,.30),foot=[Math.cos(a)*r,-.06,Math.sin(a)*r],b=a+q.in(-.8,.8),tip=add(foot,[Math.cos(b)*lean*h,h,Math.sin(b)*lean*h]);
    pole(stem,q,[foot,mix(foot,tip,.55),tip],.0065,.004,{sides:3,step:.6,knots:0,name:'A4_cane',caps:false});
    for(let i=0;i<4;i++){const c=mix(foot,tip,[.55,.72,.88,1][i]),g=b+i*2.2+q.in(-.5,.5),s=q.in(.15,.23),out=unit([Math.cos(g),q.in(-.15,.35),Math.sin(g)]),at=add(c,out,s*.85),y=unit(sub(c,at)),x=unit(cross(y,[q.in(-.4,.4),1,q.in(-.4,.4)])),e=(q()*4)|0,u=(e%2)*.5,v=(e>>1)*.5;
      leafCard(leaf,'A4_bamboo',at,mul(x,s),mul(y,s),[u+.004,v+.004,u+.496,v+.496],{from:[foot[0]*.4,-.5,foot[2]*.4],shade:lerp(.52,1,i/3)*q.in(.82,1),sway:.25+.2*i/3,hue:q(),soft:.75});}}
  const part=stem.part('A4_cane');for(let i=0;i<part.color.length;i+=3)part.color.splice(i,3,.20,.22,.09);
  return {body:stem,leaves:leaf};
};
const trees={reach:.8,rays:16,ratios:[.34,.10],errors:[.03,.12]};
export default {
  'oak-a':{make:oak('a',1201),bake:trees},'oak-b':{make:oak('b',1207),bake:trees},
  'pine-foot-a':{make:pineFoot('a',1211),bake:{rays:12,reach:.35,ratios:[.34,.12],errors:[.03,.08]}},'pine-foot-b':{make:pineFoot('b',1213),bake:{rays:12,reach:.35,ratios:[.34,.12],errors:[.03,.08]}},'pine-foot-c':{make:pineFoot('c',1217),bake:{rays:12,reach:.35,ratios:[.34,.12],errors:[.03,.08]}},
  'sasa-a':{make:sasa(1221,26,.72,[.55,.92]),bake:{rays:10,reach:.4,ratios:[.4,.15]}},'sasa-b':{make:sasa(1223,16,.50,[.42,.70]),bake:{rays:10,reach:.4,ratios:[.4,.15]}},
};
