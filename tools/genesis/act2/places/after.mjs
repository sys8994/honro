// 20장 · the same ground, seventy years on. A tavern under moss; the tree that
// has eaten an arrow; the willow by the ferry, thicker than anyone remembers.
import {add,beam,block,boulder,clamp,cord,cross,curve,dot,fbm,frame,jar,lathe,leafCard,lerp,len,mix,Model,moss,mul,noise,pole,range,Rays,rng,rope,round,sheet,smooth,sub,sweep,TAU,turner,unit,woods} from './lib.mjs';
import {limb,plates,rod,shoots,skin} from './wood.mjs';
import {mass} from './works.mjs';

const cell=(col,row,rows=4)=>[col/4,row/rows,(col+1)/4,(row+1)/rows];
// Foundation stone of the tavern: square cut on top, sunk and tipped since.
const footing=(m,q,x,z,s=.30,o={})=>block(m,q,[x,-.02+q.in(-.05,.05),z],[s,.17,s*.92],{yaw:q.in(-.2,.2),pitch:q.in(-.10,.10),roll:q.in(-.10,.10),bevel:.22,chips:6,rough:.04,n:[3,2,3],moss:.85,dark:.86,...o});
// ---------------------------------------------------------------- 주막 터
export function tavernRuin(){
  const body=new Model(),green=new Model(),q=rng(2001);
  for(const [x,z] of [[-2.6,-1.55],[-.95,-1.62],[.85,-1.50],[2.55,-1.58],[-2.55,1.45],[-.80,1.55],[1.0,1.42]])footing(body,q,x,z,q.in(.26,.33));
  // Sill stones of the yard side: a line that still means a wall.
  for(const [x,z,w,y] of [[-2.05,1.56,.36,.12],[-1.35,1.50,.33,.05],[.05,1.52,.42,.02],[1.62,1.50,.30,-.05],[-2.62,.70,.30,.0],[-2.60,-.10,.34,.05],[-2.66,-.85,.30,-.03]])block(body,q,[x,-.03+y*.5,z],Math.abs(x)>2.4&&z<1?[.17,.14,w]:[w,.14,.17],{yaw:q.in(-.12,.12),roll:q.in(-.08,.08),bevel:.3,chips:5,rough:.05,n:[3,2,2],moss:.9,dark:.84});
  // Hearth: two cheeks, one still up, the lintel slid down between them; the soot stayed.
  const soot={tint:(p,n)=>{const g=noise(p[0]*4,p[1]*4,p[2]*4),v=.20+.22*g;return mix([v,v*.95,v*.9],[.34,.42,.18],.75*smooth(n[1]+(g-.5)*.9,.35,.95));}};
  block(body,q,[1.42,.26,-.62],[.19,.34,.42],{roll:.05,bevel:.2,chips:5,n:[2,3,3],...soot});block(body,q,[2.32,.12,-.55],[.18,.24,.40],{roll:-.42,yaw:.15,bevel:.22,chips:6,n:[2,2,3],...soot});
  block(body,q,[1.86,.24,-.30],[.60,.11,.24],{roll:-.27,pitch:.20,yaw:.12,bevel:.2,chips:6,n:[4,2,2],moss:.8,dark:.80});block(body,q,[1.86,.02,-.78],[.36,.16,.30],{bevel:.3,chips:5,n:[2,2,2],...soot});
  for(const [x,z,s] of [[1.20,-.02,.16],[2.62,-.12,.19],[2.25,.12,.13],[1.55,.20,.11],[2.85,-.80,.15],[.98,-.88,.14]])boulder(body,Math.round(x*77),[x,s*.28,z],[s*1.15,s*.72,s],{moss:.85,dark:.82});
  // One jar, on its side in the earth, its mouth full of leaves.
  const lean=turner(.7,0,1.02);jar(body,q,[-1.48,.02,-.42],.72,{lid:false,broken:true,tilt:lean,dark:.72,moss:.9});
  // Everything soft has gone over it all: hugging pads, thick in the angles.
  const world=new Rays([body]),top=(x,z)=>{const h=world.hit([x,3,z],[0,-1,0],4);return Math.max(.005+.02*noise(x*2,z*2,4),h>=4?-1:3-h);};
  for(const [x,z,a,b,t] of [[1.86,-.42,.70,.52,.055],[1.40,-.60,.34,.55,.06],[-1.52,-.40,.62,.48,.05],[-2.58,.30,.29,.92,.06],[-1.5,1.52,.82,.27,.055],[.35,1.50,.66,.25,.05],[-2.6,-1.5,.52,.50,.06],[.85,-1.5,.46,.44,.05],[2.55,-1.55,.50,.42,.06],[-.90,-1.60,.40,.38,.045],[2.45,.05,.40,.30,.05],[.95,1.45,.44,.40,.05]])moss(green,q,[x,0,z],a,b,top,{thick:t,n:17,yaw:q.in(-.12,.12),dark:q.in(.82,1.05)});
  // A beam end, soft as cake.
  beam(body,q,[-.35,.05,.62],[1.28,.10,.86],.20,.15,{kind:'grey',dark:.58,moss:.95,step:.25,hewn:.14,taper:.6});
  body.add(green);return {body};
}
// ------------------------------------------------------------- 굵은 나무
const barkTint=(lo=.55,hi=.95,green=.6,top=2.2)=>(p,n)=>{const g=noise(p[0]*1.3,p[1]*1.1,p[2]*1.3),f=noise(p[0]*5,p[1]*4,p[2]*5),v=lerp(lo,hi,g*.7+f*.3),m=green*smooth(-n[2]*.35-n[0]*.25+n[1]*.7+(g-.5)*1.6+smooth(top-p[1],0,top)*.75,.38,1.05);return mix([v,v*.97,v*.92],[v*.52,v*.72,v*.26],m);};
export const arrowAt=[.10,1.56,1.0];
export function thickTree(){
  const body=new Model(),leaf=new Model(),arrow=new Model(),stones=new Model(),q=rng(2010);
  // The corner of a house it grew over: cut stones between the roots, one lifted.
  footing(stones,q,-1.72,1.02,.33,{roll:.16});footing(stones,q,1.62,1.12,.34,{roll:-.24,pitch:.12});footing(stones,q,-1.55,-1.32,.32);footing(stones,q,1.75,-1.05,.31,{roll:-.12});
  block(stones,q,[-.05,.05,1.72],[.46,.15,.20],{yaw:.14,roll:.10,bevel:.26,chips:6,rough:.05,n:[3,2,2],moss:.9,dark:.84});block(stones,q,[-2.15,.0,-.15],[.18,.15,.44],{yaw:-.1,bevel:.3,chips:5,rough:.05,n:[2,2,3],moss:.9,dark:.82});
  const L=(pts,tiles=2,k=.2,o={})=>limb(pts,{tiles,k,step:.22,...o}),ground=new Rays([stones]),lie=(x,z)=>{const h=ground.hit([x,3,z],[0,-1,0],4);return h>=4?0:3-h;};
  const trunk=L([[0,-.6,0,1.16],[0,.0,0,1.06],[.05,.9,.0,.95],[.02,1.8,-.04,.94],[-.05,2.8,-.08,.98],[-.10,3.6,-.08,.88]],7,.5),strands=[trunk];
  for(const [i,[a,l,r]] of [[.30,2.4,.40],[1.02,2.0,.34],[2.02,2.1,.36],[2.75,2.5,.42],[3.55,2.2,.36],[4.30,2.6,.40],[5.05,2.1,.34],[5.75,2.5,.42]].entries()){
    const pts=[[Math.cos(a-.2)*.62,2.2,Math.sin(a-.2)*.62,r*.72],[Math.cos(a-.1)*.70,1.15,Math.sin(a-.1)*.70,r*.95],[Math.cos(a)*.92,.50,Math.sin(a)*.92,r]];
    for(let j=1;j<=6;j++){const t=j/6,b=a+(i%2?.34:-.30)*t*t+.12*Math.sin(j*1.9+i),R=1.05+(l-1.05)*t,x=Math.cos(b)*R,z=Math.sin(b)*R,s=r*lerp(.86,.14,t**.8);pts.push([x,Math.max(lerp(.30,-.10,t)-s*.35,lie(x,z)>.02?lie(x,z)+s*.25:-9),z,s]);}
    strands.push(L(pts,2,.30));}
  // Where an old fork healed over, and the great limbs, open like a hand.
  const limbs=[
    [[-.05,3.2,-.05,.66],[-.85,4.5,.35,.50],[-1.95,5.5,.30,.41],[-2.75,6.9,.85,.33],[-4.05,7.9,.75,.25],[-4.75,9.4,1.25,.16],[-5.7,10.3,1.1,.07],[-6.0,11.2,1.3,.03]],
    [[.0,3.3,-.05,.68],[.45,4.8,-.30,.55],[.25,6.4,-.05,.45],[.95,7.9,-.35,.36],[.70,9.5,.0,.27],[1.35,11.1,-.30,.18],[1.15,12.7,-.1,.09],[1.4,13.9,-.2,.03]],
    [[.10,3.1,.05,.60],[1.25,4.3,.55,.46],[2.45,5.0,.45,.38],[3.45,6.3,.95,.29],[4.75,6.9,.70,.21],[5.55,8.2,1.05,.13],[6.4,8.8,.9,.05]],
    [[-.05,3.2,-.20,.56],[-.40,4.7,-1.25,.42],[-.15,6.1,-2.05,.33],[-.95,7.6,-2.85,.25],[-.75,9.1,-3.75,.16],[-1.4,10.4,-4.2,.06]],
    [[.05,3.3,.20,.44],[.35,4.9,1.35,.33],[.05,6.4,2.10,.25],[.65,7.7,3.05,.17],[.45,8.9,3.75,.07]],
  ],mains=limbs.map(p=>L(p,3,.30));
  strands.push(...mains);
  const second=[];for(const m of mains)for(const s of shoots(m,q,{from:.30,to:.97,gap:.66,length:3.1,taper:.42,lift:.34,wild:.30,min:.020,n:6,thick:.52}))second.push(s);
  for(const s of second)if(s.pts[0][3]>.115)strands.push(L(s.pts,1,.10));
  // The arrow: bark lips swell round it, and only the feathers are left outside.
  const [ax,ay]=arrowAt,mouth=(x,y,z,r)=>smooth(z,.4,.7)*.070*Math.exp(-((Math.hypot(x-ax,(y-ay)*.72)/.17)**2));
  const rough=plates({deep:1.05,burls:[[-.85,1.1,.35,.24],[.80,2.35,.45,.24],[-.35,2.55,.85,.18],[.55,.95,-.80,.26]]}),tint=barkTint(.27,.56,.75,2.6);
  const {field,listAt}=skin(body,'A2_bark',strands,{h:.075,tris:13000,error:.008,relief:(x,y,z,r)=>rough(x,y,z,r)+mouth(x,y,z,r),tint});
  const third=[];for(const s of second){const parent={pts:curve(s.pts,.3).map(p=>[p[0],p[1],p[2],p[3]])};if(s.pts[0][3]<=.115)rod(body,'A2_bark',s.pts,{sides:5,tint:p=>tint(p,[0,0,1]),step:.45});for(const t of shoots(parent,q,{from:.26,to:1,gap:.52,length:1.20,taper:.30,lift:.26,wild:.36,min:.009,n:3,thick:.5}))third.push(t);}
  for(const t of third)rod(body,'A2_bark',t.pts,{sides:3,tint:p=>tint(p,[0,0,1]),step:.6});
  // Late leaves: thin enough to see the limbs through.
  const heart=[0,6.5,0];for(const [i,t] of third.entries())for(const [k,u] of [[0,.55],[1,1]]){if(q()<.16)continue;const p=mix(t.pts[1],t.pts[3],u),d=unit(add(t.d,[q.in(-.5,.5),q.in(-.35,.35),q.in(-.5,.5)])),[x]=frame(d,q()*TAU),s=q.in(.38,.56),kind=q()*8|0,c=[(kind%4)/4,.5+(kind/4|0)*.25,(kind%4+1)/4,.75+(kind/4|0)*.25],out=clamp(len(sub(p,heart))/7);leafCard(leaf,'A2_leaf',add(p.slice(0,3),d,s*.80),mul(x,s),mul(d,s),c,{from:heart,shade:lerp(.50,1,out)*q.in(.8,1),sway:.5+.4*q(),hue:q(),soft:.55});}
  body.add(stones);
  // Read the bark where the shaft goes in.
  let z=1.6;for(;z>.3;z-=.005)if(field.distance(ax,ay,z,listAt(ax,ay,z))<0)break;
  const A=[ax,ay,z],dir=unit([.13,.10,1]),P=t=>add(A,dir,t);
  // The lip: rolled bark, fold inside fold, closed on the shaft.
  for(const [R,r,out,seed] of [[.062,.034,-.026,1],[.033,.021,-.003,2],[.0135,.0115,.010,3]]){
    const [X,,Z]=frame(dir),n=30,k=10,rows=range(n+1,i=>{const a=i/n*TAU,c=add(mul(X,Math.cos(a)),Z,Math.sin(a)),w=noise(Math.cos(a)*1.6+seed*7,Math.sin(a)*1.6,seed),RR=R*(.80+.46*w)*(1+.42*Math.abs(c[1])),rr=r*(.72+.6*noise(Math.cos(a)*2.4+seed,Math.sin(a)*2.4,9));
      return range(k+1,j=>{const b=lerp(-.35,Math.PI+.35,j/k),o=Math.cos(b)*rr,h=Math.sin(b)*rr*.95,crease=.0035*(noise(a*7+seed*3,j*.5,2)-.5)*2,skirt=j<k*.5?0:0,p=add(P(out-.012+h+crease+skirt),c,RR+(o>0?o*(seed===1?1.9:1.2):o)),nn=unit(add(mul(c,Math.cos(b)),dir,Math.sin(b))),g=noise(p[0]*40,p[1]*40,p[2]*40),v=lerp(.24,.50,smooth(Math.sin(b),.1,1))*(.75+.5*g)*(j>k*.62?.62:1);return body.vertex('A2_bark',p,nn,[i/n*1.4+seed*.3,j/k*.22+seed],[v,v*.94,v*.86]);});});
    for(let i=0;i<n;i++)for(let j=0;j<k;j++)body.face('A2_bark',rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j]);
  }
  sweep(arrow,'A2_wood',[P(-.03),P(.10),P(.232)],{ring:round(7),size:()=>.0046,uv:(u,l)=>[woods.grey[0]+.05*u,l],tint:()=>[.72,.68,.62],caps:{cell:[.875,.375,.02,.02],tint:[.6,.55,.5]}});
  const [X,,Z]=frame(dir,.35);for(let k=0;k<3;k++){const a=k/3*TAU,o=add(mul(X,Math.cos(a)),Z,Math.sin(a)),side=unit(cross(dir,o));
    // Feathers: frayed, a barb or two missing.
    for(const s of [1,-1])sheet(arrow,(u,v)=>{const h=.0225*Math.sin(clamp(.10+v*.98)*Math.PI*.93)**.55*(1-.35*(noise(v*16+k*3,k,2)>.70?1:0)*u);return add(add(P(.040+v*.150+u*.012),o,.0045+u*h),side,.0004*s+.002*Math.sin(v*4+k)*u);},{nu:2,nv:18,name:'A2_ceramic',flip:s<0,tint:(u,v)=>{const g=1.12-.42*noise(v*40,u*1.2,k)-.18*u;return [g,g*.97,g*.89];},scale:[.03,0],from:[.4,.585]});}
  // Her tying: white cotton, one turn of red.
  for(const [a,b,c,n] of [[.022,.040,[.95,.93,.86],6],[.190,.206,[.95,.93,.86],5],[.0405,.0465,[.62,.045,.03],2]]){const pts=range(n*8+1,i=>{const w=i/8*TAU,p=P(lerp(a,b,i/(n*8)));return add(add(p,X,Math.cos(w)*.0058),Z,Math.sin(w)*.0058);});cord(arrow,q,pts,.0015,{mat:'cloth',tint:c,sides:4,step:.01});}
  cord(arrow,q,[add(P(.043),X,.006),add(P(.044),[.012,-.012,.012]),add(P(.040),[.016,-.040,.014]),add(P(.036),[.010,-.066,.016])],.0014,{mat:'cloth',tint:[.62,.045,.03],sides:4,step:.01});
  return {body,leaves:leaf,arrow:{model:arrow,at:A}};
}
// ----------------------------------------------------------------- 버드나무
export function willowOld(){
  const body=new Model(),leaf=new Model(),q=rng(2020),L=(pts,tiles=2,k=.18)=>limb(pts,{tiles,k});
  const strands=[L([[0,-.5,0,.86],[.02,.1,0,.74],[.10,.9,.02,.62],[.02,1.8,.05,.62],[-.10,2.5,.02,.60]],5,.4)];
  for(const [a,l,r] of [[.4,1.7,.28],[1.5,1.4,.24],[2.4,1.7,.27],[3.6,1.5,.25],[4.6,1.6,.26],[5.6,1.5,.24]])strands.push(L([[Math.cos(a)*.35,.95,Math.sin(a)*.35,r*.8],[Math.cos(a)*.62,.32,Math.sin(a)*.62,r],[Math.cos(a+.15)*l*.7,.04,Math.sin(a+.15)*l*.7,r*.6],[Math.cos(a+.05)*l,-.18,Math.sin(a+.05)*l,r*.2]],1,.22));
  const mains=[
    [[-.10,2.2,.0,.42],[-.85,3.2,.25,.33],[-1.85,4.2,.20,.25],[-2.75,5.0,.60,.17],[-3.55,5.35,.70,.09],[-4.2,5.2,.9,.035]],
    [[-.05,2.3,.02,.44],[.25,3.5,-.20,.35],[.05,4.8,.10,.27],[.70,5.9,-.10,.19],[.50,6.7,.35,.11],[1.0,7.1,.5,.04]],
    [[.05,2.1,.05,.38],[1.05,2.9,.45,.29],[2.15,3.7,.50,.22],[3.0,4.7,.95,.15],[3.9,5.0,1.0,.08],[4.5,4.8,1.2,.03]],
    [[-.05,2.3,-.12,.34],[-.30,3.5,-1.05,.26],[.25,4.7,-1.95,.18],[.05,5.6,-2.85,.10],[.5,5.7,-3.6,.035]],
    [[.0,2.3,.15,.32],[-.25,3.6,1.10,.24],[.35,4.7,1.95,.17],[.15,5.4,2.90,.09],[.5,5.3,3.6,.035]],
    [[.05,4.6,.08,.20],[-.70,5.6,-.55,.14],[-1.6,6.2,-.95,.09],[-2.3,6.2,-1.5,.035]],
    [[.50,5.4,.0,.16],[1.30,6.0,-.85,.11],[2.1,6.2,-1.55,.06],[2.7,6.0,-1.9,.03]],
  ].map(p=>L(p,2,.22));
  strands.push(...mains);
  const second=[];for(const m of mains)second.push(...shoots(m,q,{from:.30,to:1,gap:.52,length:1.55,taper:.30,lift:.42,wild:.26,min:.016,n:5,thick:.5,droop:.22}));
  const tint=barkTint(.26,.50,.55,1.8);
  skin(body,'A2_bark',strands,{h:.06,tris:7600,error:.010,relief:plates({deep:1.25,fine:1.2,burls:[[-.55,1.5,.30,.22],[.45,1.0,-.40,.22]]}),tint});
  for(const s of second)rod(body,'A2_bark',s.pts,{sides:4,tint:p=>tint(p,[0,0,1]),step:.45});
  // Falling strands: they start upright off the twig and hang to a man's height.
  const heart=[0,5.2,0];for(const [n,s] of [...second,...mains.map(m=>({pts:m.pts.slice(m.pts.length*.55|0)})),...mains.map(m=>({pts:m.pts.slice(m.pts.length*.62|0)}))].entries())for(let k=0;k<(n<second.length?4:6);k++){const u=.15+.85*(k+q())/(n<second.length?4:6),i=u*(s.pts.length-1),j=Math.min(s.pts.length-2,i|0),p=mix(s.pts[j].slice(0,3),s.pts[j+1].slice(0,3),i-j),low=q.in(1.6,3.6),h=clamp(p[1]-low,1.1,q.in(2.6,4.2))/2,a=q()*TAU,x=[Math.cos(a),0,Math.sin(a)],w=q.in(.26,.40),c=q()*4|0,out=unit([p[0],0,p[2]+.01]);
    // Two lengths, the lower swinging a little free, so that the fall is a curve.
    const P=t=>add(add(p,[0,-2*h*t+.10*Math.sin(t*Math.PI),0]),out,.34*Math.sin(t*1.9)*(.4+.6*q.in(.9,1))),light=lerp(.50,.96,clamp(Math.hypot(p[0],p[2])/3.6))*q.in(.82,1),hue=q();
    for(let e=0;e<2;e++){const A=P(e/2),B=P((e+1)/2),mid=mix(A,B,.5),d=mul(sub(A,B),.5);leafCard(leaf,'A2_leaf',mid,mul(x,w),d,[c/4,e*.25,(c+1)/4,e*.25+.25],{from:heart,shade:light,sway:.25+.65*e,hue,soft:.75});}}
  return {body,leaves:leaf};
}
export default {
  'tavern-ruin':{make:tavernRuin,bake:{reach:.6}},
  'thick-tree':{make:thickTree,bake:{reach:1.1,rays:22,ratios:[.46,.15],errors:[.014,.05]}},
  'willow-old':{make:willowOld,bake:{reach:.9,ratios:[.40,.13]}},
};
