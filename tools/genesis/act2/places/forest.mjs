// 12장 · the ridge that returns to itself: one rock, one dead pine, one cart.
// 20장 · seventy years later: a tavern under moss, and the tree that grew there.
import {add,beam,bent,block,boulder,clamp,cord,cross,curve,dress,fbm,fibre,frame,MeshoptSimplifier,reduce,hoop,iron,jar,lerp,len,lighten,mix,Model,moss,mul,noise,pole,range,Rays,rng,rock,rope,round,sheet,shingles,smooth,stoneTint,sub,sweep,TAU,turner,unit,woods} from './lib.mjs';
import {card,limb,plates,rod,shoots,skin} from './wood.mjs';

// ------------------------------------------------------------------ 12장
// A great slab leaning on a squat block, a smaller one caught between them: from
// every side one long back, one raised corner, one window of daylight.
export function loopRock(){
  const m=new Model(),q=rng(1201);
  // Each piece is a fine ball cut by the same few planes as granite breaks.
  const mass=(seed,at,half,turn,cuts,o={})=>{
    const r=turner(...turn),shape=rock(seed,half,{level:5,planes:o.planes??9,round:.035,rough:.035,flat:o.flat??0});
    for(const p of shape.pts){
      for(const [n,h] of cuts){const e=p[0]*n[0]+p[1]*n[1]+p[2]*n[2]-h;if(e>0){p[0]-=n[0]*e*.95;p[1]-=n[1]*e*.95;p[2]-=n[2]*e*.95;}}
      // Sheeting joints: shelves a hand deep, weathered along their lips.
      const y=p[1]/half[1],k=(y*3.1+noise(p[0]*.8+seed,1,p[2]*.8)*.9),f=k-Math.floor(k),lip=smooth(f,.80,.97)*(1-smooth(f,.97,1)),d=1-.045*lip-.02*(fbm(p[0]*3+seed,p[1]*3,p[2]*3,3)-.5);
      p[0]*=d;p[2]*=d;
    }
    dress(m,'A2_stone',lighten(shape,o.keep??1500,.006),{at:p=>add(at,r(p)),direct:r,scale:.30,shift:[q()*3,q()*3],tint:stoneTint(q,{moss:o.moss??.6,dark:o.dark??1,warm:o.warm??0,damp:.35})});
  };
  mass(5,[1.05,1.02,.05],[1.45,1.22,1.25],[.3,0,.06],[[[.2,1,0],.95],[[1,.1,.1],1.25]],{keep:2200,moss:.7,dark:.94});
  mass(9,[-.42,2.38,-.08],[2.55,.62,1.12],[-.10,.05,.56],[[[0,1,0],.50],[[0,-1,.05],.50],[[-.94,.34,0],2.05],[[.93,-.36,0],2.2],[[.3,0,.95],1.0]],{keep:3000,moss:.8,dark:1.06,flat:.4});
  mass(14,[-1.72,.42,.35],[.92,.72,.80],[1.1,0,-.1],[],{moss:.7,dark:.9});
  mass(23,[2.55,.32,.72],[.62,.48,.55],[.5,0,.1],[],{moss:.6});mass(31,[-.35,.18,1.15],[.52,.36,.44],[2,0,0],[],{moss:.7,dark:.92});
  // A split fir has rooted in the raised corner and died there.
  return {body:m};
}
export function loopPine(){
  const body=new Model(),q=rng(1212);
  // It bent under one winter, rose again, and bent once more.
  const spine=[[.0,-.5,0,.46],[.02,.15,.0,.34],[.16,.9,.03,.265],[.62,1.75,.06,.245],[1.42,2.35,.0,.225],[2.18,2.95,-.10,.20],[2.42,3.85,-.12,.175],[2.02,4.75,-.02,.145],[1.22,5.45,.10,.115],[.52,6.15,.10,.085],[.30,6.85,.02,.045],[.36,7.15,.0,.016]];
  const strands=[limb(spine,{tiles:3,k:.2})];
  for(const [a,l,r] of [[.4,1.35,.17],[1.7,1.1,.15],[2.8,1.6,.19],[4.1,1.2,.15],[5.3,1.45,.17]])strands.push(limb([[Math.cos(a)*.10,.55,Math.sin(a)*.10,r],[Math.cos(a)*.34,.16,Math.sin(a)*.34,r*.92],[Math.cos(a+.15)*l*.62,.03,Math.sin(a+.15)*l*.62,r*.55],[Math.cos(a+.05)*l,-.12,Math.sin(a+.05)*l,r*.25]],{tiles:1,k:.18}));
  const arms=[
    [[1.40,2.33,0,.13],[2.1,2.0,.45,.095],[2.95,2.12,.80,.07],[3.45,2.45,.95,.045],[3.72,2.42,1.05,.02]],
    [[2.25,3.05,-.1,.125],[3.0,3.35,-.45,.09],[3.72,3.3,-.55,.062],[4.2,3.62,-.8,.035],[4.45,3.60,-.9,.014]],
    [[2.38,3.95,-.1,.105],[2.85,4.55,.35,.075],[3.4,4.8,.55,.05],[3.65,5.2,.6,.02]],
    [[1.85,4.9,0,.095],[1.75,5.6,-.55,.065],[2.15,6.05,-1.0,.042],[2.1,6.45,-1.3,.016]],
    [[1.15,5.5,.1,.085],[.35,5.35,.55,.06],[-.45,5.55,.75,.04],[-.95,5.35,.9,.016]],
    [[.60,6.05,.1,.06],[.0,6.45,-.25,.042],[-.45,6.40,-.45,.014]],
    [[.60,1.72,.06,.11],[.18,2.2,.42,.085],[.02,2.42,.62,.075]],
  ];
  for(const a of arms)strands.push(limb(a,{tiles:1,k:.10}));
  const tint=(p,n)=>{const g=noise(p[0]*2,p[1]*1.4,p[2]*2),v=.86+.42*g,low=smooth(.9-p[1]+(g-.5),.1,.9);return mix([v*1.02,v,v*.96],[v*.48,v*.58,v*.30],low*.55*smooth(n[1]+.6,.1,1));};
  skin(body,'A2_wood',strands,{h:.045,tris:6400,error:.012,relief:(x,y,z,r)=>{const b=2*noise(y*.7,x,z);return ((1-Math.abs(2*noise(x*8+b,y*.8,z*8)-1))**2-.3)*.045*Math.min(1,.2+r/.2)+(fbm(x*2,y*1.4,z*2,2)-.5)*.07*Math.min(1,r/.2);},tint,mode:'bare'});
  for(const a of strands.slice(6,12)){const second=shoots(a,q,{from:.34,gap:.34,length:.85,taper:.45,lift:.10,wild:.40,min:.010,n:4,thick:.5});for(const s of second){rod(body,'A2_wood',s.pts,{tint,mode:'bare',sides:4,step:.3});if(q()<.7)for(const t of shoots(s,q,{from:.35,gap:.22,length:.34,lift:.05,wild:.4,min:.006,n:3,thick:.6}))rod(body,'A2_wood',t.pts,{tint,mode:'bare',sides:3,step:.4});}}
  // Bark still holds on in two plates near the root.
  return {body};
}
// A spoked wheel in its own plane (axle along x).
export function wheel(m,q,at,R,{lay=p=>p,broken=null,spokes=10,dark=.9,kind='grey',iron:tyre=true,wide=.075}={}){
  const P=(a,r,x=0)=>add(at,lay([x,Math.sin(a)*r,Math.cos(a)*r])),axis=lay([1,0,0]),gone=a=>broken&&((a%TAU+TAU)%TAU)>broken[0]&&((a%TAU+TAU)%TAU)<broken[1];
  const fell=broken?[[broken[1],broken[0]+TAU]]:[[0,TAU]];
  for(const [a,b] of fell){const n=Math.round((b-a)/TAU*26);bent(m,q,range(n+1,i=>P(lerp(a,b,i/n),R-.05)),axis,wide,.095,{kind,dark});if(tyre)hoopArc(m,q,range(n+1,i=>P(lerp(a,b,i/n),R+.004)),axis,wide*.86,.014);}
  for(let i=0;i<spokes;i++){const a=(i+.5)/spokes*TAU;if(gone(a)){if(i%2)pole(m,q,[P(a,.09),P(a,R*q.in(.30,.55))],.026,.016,{kind,dark,sides:6});continue;}pole(m,q,[P(a,.08),P(a,R-.08)],.030,.024,{kind,dark,sides:6});}
  pole(m,q,[P(0,0,-.15),P(0,0,-.05),P(0,0,.05),P(0,0,.15)],.105,.10,{kind,dark:dark*.86,sides:12,step:.1});
  for(const x of [-.12,.12])hoop(m,q,add(at,lay([x,0,0])),axis,.106,.03,.012,{sides:14});
}
const hoopArc=(m,q,pts,axis,w,h)=>{const s=q(),n=pts.length;iron(m,q,pts,h,w,{up:axis,step:9});};
export function loopCart(){
  const m=new Model(),q=rng(1220);
  // The bed has tipped over the side whose wheel gave way.
  const tilt=-.27,lift=turner(0,.262,tilt),at=[0,.70,0],P=(x,y,z)=>add(at,lift([x,y,z])),n=lift([0,1,0]),w=.62;
  const b=(a,c,ww,h,o={})=>beam(m,q,P(...a),P(...c),ww,h,{up:n,kind:'grey',dark:q.in(.78,.98),step:.5,...o});
  for(const x of [-w,w])b([x,0,-1.10],[x*.86,.0,2.35],.10,.12);for(const z of [-1.05,-.35,.42,1.02])b([-w,.02,z],[w,.02,z],.09,.08);
  for(let i=0;i<7;i++){const x=lerp(-w+.05,w-.05,i/6);if(i===4){b([x,.09,-1.08],[x+.02,.09,-.10],.17,.026,{dark:.8});continue;}b([x,.09,-1.10-q()*.05],[x,.09,1.06+q()*.04],.172,.026);}
  for(const x of [-w,w]){for(const z of [-1.04,-.02,1.0])b([x,.08,z],[x*1.05,.50,z],.05,.05,{up:lift([0,0,1])});if(x<0||1)b([x*1.05,.47,-1.12],[x*1.05,.47,x>0?.55:1.10],.05,.06);b([x*1.03,.28,-1.10],[x*1.03,.28,1.05],.035,.12,{dark:.8});}
  b([-w,.30,-1.10],[w,.30,-1.10],.035,.26,{up:lift([0,0,1]),dark:.8});
  // Yoke bar between the shafts, and what is left of its cords.
  pole(m,q,[P(-.70,.03,2.27),P(.68,.03,2.30)],.045,.042,{kind:'grey',dark:.95,sides:7});
  for(const x of [-.545,.545])rope(m,q,range(26,i=>{const a=i/25*TAU*2.2;return P(x+(i/25-.5)*.09,.015+Math.cos(a)*.085,2.28+Math.sin(a)*.085);}),.011,{strands:1,sides:5});
  rope(m,q,[P(-.52,-.03,2.28),add(P(-.50,-.35,2.32),[0,0,0]),[-.62,.03,2.48],[-.35,.02,2.72]],.012,{strands:2});
  // Axle; one wheel still under it, the other fallen open beside.
  b([-.98,-.12,-.10],[.98,-.12,-.10],.10,.10,{dark:.74});
  const good=P(-.86,-.12,-.10);wheel(m,q,[good[0],.62,good[2]],.62,{lay:turner(0,.3,tilt*.55)});
  const bad=turner(.5,.9,1.36);wheel(m,q,[1.22,.115,.34],.62,{lay:bad,broken:[.5,2.35]});
  // A piece of the felloe, spokes, and the stone it struck.
  bent(m,q,range(7,i=>{const a=lerp(.2,1.5,i/6);return [1.55+Math.cos(a)*.5,.05,1.0+Math.sin(a)*.5];}),[0,1,0],.095,.075,{kind:'grey',dark:.8});
  pole(m,q,[[.85,.04,1.12],[1.32,.05,1.28]],.026,.022,{kind:'grey',sides:6});boulder(m,71,[.72,.14,-.18],[.30,.22,.26],{moss:.5});
  // An empty sack and a basket nobody came back for.
  const s=P(.10,.115,-.45);sheet(m,(u,v)=>{const x=(u-.5)*.72,z=(v-.5)*.95,e=smooth(1-Math.max(Math.abs(u-.5),Math.abs(v-.5))*2,0,.35);return add(s,lift([x*(1-.16*noise(v*3,1,1)),.012+e*(.035+.16*fbm(u*3.1,v*3.4,2,2)),z]));},{nu:9,nv:11,tint:(u,v,p)=>{const k=.55+.35*noise(p[0]*6,p[1]*6,p[2]*6);return [k*.70,k*.60,k*.46];},flip:true,scale:[1.1,1.5]});
  return {body:m};
}
// 길표: a waist-high stone with rings cut over older rings, and one stroke left open.
export function signstone(){
  const m=new Model(),q=rng(1231),W=.42,H=.86,D=.20,n=72,k=132,seed=41;
  const front=(x,y)=>{ // how deep the face is at x,y (outline and carving)
    const u=x/W,v=(y-H)/H,edge=Math.max(Math.abs(u)**2.6+Math.max(0,v)**3.2*.9,0);
    const cut=(d,w=.021)=>-.024*smooth(d,w,w*.35);let c=0;
    // One road ring, cut again and again a little beside itself; under it, a stroke a day.
    for(const [cx,cy,r,a0,a1] of [[-.035,1.06,.215,1.75,7.35],[.045,.99,.225,3.4,8.95],[-.005,.885,.205,-.6,4.75]]){const d=Math.abs(Math.hypot(x-cx,(y-cy)*1.04)-r),a=((Math.atan2(y-cy,x-cx)-a0)%TAU+TAU)%TAU;if(a<a1-a0)c=Math.min(c,cut(d));}
    for(let i=0;i<7;i++){const ax=-.235+i*.075+(i>3?.02:0),h=.10+.025*((i*7)%3),t=clamp((y-.42)/h),lean=(i%2?.012:-.008);if(i===4){const e=clamp((x+.24)/.26);c=Math.min(c,cut(Math.hypot(x-(-.24+.26*e),y-(.44+.09*e)),.013));continue;}c=Math.min(c,cut(Math.hypot(x-ax-lean*t,y-(.42+h*t)),.014));}
    return {edge,c:c*(.70+.45*noise(x*7,y*7,2))};
  };
  const outline=y=>{const t=y/(2*H);return W*(1-.10*t+.05*(noise(y*3,seed,1)-.5)*2)*Math.sqrt(Math.max(0,1-smooth(t,.80,1.0)**2.1*.93));},skew=y=>.05*(y/1.6)**2;
  for(const s of [1,-1]){
    const N=s>0?n:12,K=s>0?k:18,P=range(K+1,j=>range(N+1,i=>{const y=lerp(-.18,1.66,j/K),w=outline(clamp(y,0,1.72)),u=i/N*2-1,x=u*w,{c}=front(x,y),r=Math.sqrt(Math.max(0,1-Math.abs(u)**5)),z=D*r*(1-.22*smooth(y,.9,1.7))+.035*(fbm(x*3+s*5,y*3,seed,3)-.5)+(s>0?c:0);return [x+skew(y),y,s*Math.max(.004,z)];}));
    const ids=P.map((row,j)=>row.map((p,i)=>{const e=(x,y)=>P[clamp(y,0,K)][clamp(x,0,N)],a=sub(e(i+1,j),e(i-1,j)),b=sub(e(i,j+1),e(i,j-1)),nn=unit(mul(cross(a,b),s)),{c}=front(p[0]-skew(p[1]),p[1]);
      const g=noise(p[0]*5,p[1]*5,p[2]*5+s),old=smooth(p[1]+g*.5,1.35,1.75)*.55+smooth(.45-p[1]+(g-.5)*.4,0,.5)*.6;let t=mix([1.02,1,.95].map(v=>v*(.82+.3*g)),[.40,.52,.22],old);if(s>0)t=mix(t,[.20,.21,.15],smooth(-c,.004,.014)*.92);return m.vertex('A2_stone',p,nn,[p[0]*.62+s,p[1]*.62],t);}));
    for(let j=0;j<K;j++)for(let i=0;i<N;i++){const f=[ids[j][i],ids[j][i+1],ids[j+1][i+1],ids[j+1][i]];m.face('A2_stone',...(s>0?f:f.reverse()));}
  }
  const cutStone=reduce(MeshoptSimplifier,m,.30,.0022),stone=new Model();stone.add(cutStone);
  for(const [x,z,s] of [[-.42,.18,.20],[.40,.12,.23],[.10,.30,.14],[-.15,-.28,.22],[.34,-.22,.17],[-.52,-.10,.12]])boulder(stone,Math.round(x*100+700),[x,s*.25,z],[s,s*.6,s*.85],{moss:.6,dark:.95});
  return {body:stone};
}
// One small straw shoe, sole up to the light, a red thread at the heel.
export function straw(m,q,at,yaw,l=.17,{pitch=0,roll=0}={}){
  const r=turner(yaw,pitch,roll),P=p=>add(at,r(p)),w=t=>.030*l/.17*(1.0+.32*Math.sin(clamp(t*1.12)*Math.PI)-.12*t),straws=[.90,.86,.74],line=(pts,s,o={})=>rope(m,q,pts.map(P),s,{strands:1,sides:5,tint:straws,step:.012,fuzz:.18,...o});
  // Sole woven across: tight rows of twisted straw.
  const rows=19;for(let i=0;i<rows;i++){const t=(i+.5)/rows,z=(t-.5)*l,k=w(t);line([[-k,.006,z],[-k*.4,.0075+.002*(i%2),z],[k*.4,.0075+.002*((i+1)%2),z],[k,.006,z]],l/rows*.56,{dark:q.in(.72,1.05)});}
  const edge=range(29,i=>{const a=i/28*TAU,t=.5-.5*Math.cos(a);return [Math.sin(a)*w(t)*1.06/Math.max(.35,Math.abs(Math.sin(a)))**.35,.009,(t-.5)*l*1.02];});line(edge,.0042,{dark:.95});
  // Fan of straws over the toe, gathered at the tip; a few loops at the waist.
  const k=l/.17,rim=t=>[w(t)*.80,lerp(.030,.021,smooth(t,.30,.58))+.012*smooth(t,.66,.95)];
  for(let i=0;i<11;i++){const a=(i/10-.5)*2,e=.36-.10*(1-Math.abs(a)),z=(e-.5)*l;line([[a*.010*k,.010*k,-l*.515],[a*w(.12)*.80,.024*k,(.11-.5)*l],[a*rim(.34)[0],(.034-.006*a*a)*k,z]],.0030*k,{dark:q.in(.74,1.0)});}
  line(range(9,i=>{const a=i/8*2-1;return [a*rim(.34)[0]*1.02,(.035-.006*a*a)*k,(.36-.10*(1-Math.abs(a))-.5)*l];}),.0040*k,{dark:1.02});
  for(const s of [-1,1])for(const t of [.47,.57,.67]){const z=(t-.5)*l;line([[s*w(t),.008*k,z-.004*k],[s*w(t)*.96,rim(t)[1]*k,z],[s*w(t),.008*k,z+.005*k]],.0024*k,{dark:.92});}
  for(const s of [-1,1])line([[s*rim(.34)[0],.029*k,-.14*l],[s*w(.52)*.97,.021*k,.02*l],[s*w(.72)*.95,.024*k,.22*l],[s*.016*k,.040*k,.43*l],[0,.046*k,.485*l]],.0034*k,{dark:1.0});
  for(let i=0;i<5;i++){const x=(i-2)*.0085*k;line([[x*1.25,.008*k,l*.45],[x*1.1,.028*k,l*.505],[x*.55,.046*k,l*.475]],.0032*k,{dark:q.in(.8,1)});}
  cord(m,q,[[-.014*k,.041*k,l*.44],[0,.049*k,l*.492],[.014*k,.041*k,l*.44]].map(P),.0030*k,{mat:'cloth',tint:[.60,.05,.035],sides:5,step:.02});
}
export function strawShoe(){const m=new Model(),q=rng(1240);straw(m,q,[0,.004,0],0,.17,{roll:.0});return {body:m};}
// A post for a path that fog closes: two bells of wood, a rag, a band of pale cloth.
export function mistPost(){
  const m=new Model(),q=rng(1250),cloth=[1,.985,.93];
  pole(m,q,[[0,-.25,0],[.015,.9,.01],[-.03,1.95,.0],[-.02,2.34,.01]],.075,.058,{kind:'grey',sides:9,knots:.18,step:.2});
  beam(m,q,[-.38,1.98,.02],[.50,2.05,.02],.07,.06,{kind:'grey',dark:.92});rope(m,q,range(34,i=>{const a=i/33*TAU*2.7;return [-.02+Math.cos(a)*.072,2.00+(i/33-.5)*.12,.01+Math.sin(a)*.085];}),.012,{strands:2,sides:4});
  for(const [x,l] of [[-.30,.18],[.42,.26]]){const y=x<0?1.96:2.02;cord(m,q,[[x,y,.02],[x+.005,y-l,.02]],.006);
    const c=[x+.005,y-l,.02];sweep(m,'A2_wood',[c,add(c,[0,-.02,0]),add(c,[0,-.13,0]),add(c,[0,-.20,0])],{ring:round(9),size:t=>lerp(.028,.052,t),uv:(u,s)=>[woods.brown[0]+u*.2,s],tint:()=>[.85,.80,.74],caps:{cell:[.875,.625,.05,.05],tint:[.22,.18,.15]}});cord(m,q,[add(c,[0,-.12,0]),add(c,[.004,-.27,0])],.004);beam(m,q,add(c,[.004,-.26,0]),add(c,[.004,-.35,.0]),.05,.008,{kind:'brown',up:[0,0,1]});}
  // Pale strips to be seen by, tied where a hand reaches.
  rope(m,q,range(30,i=>{const a=i/29*TAU*2.4;return [Math.cos(a)*.078-.01,1.42+(i/29-.5)*.11,Math.sin(a)*.078+.01];}),.016,{mat:'cloth',tint:cloth,strands:2,sides:4});
  for(const [a,l,w] of [[.4,.78,.085],[1.5,.62,.07],[2.6,.86,.09],[4.2,.55,.07]])sheet(m,(u,v)=>{const d=[Math.cos(a),0,Math.sin(a)],s=[-d[2],0,d[0]],t=v*l;return add(add(add([-.01,1.43-t*.95,.01],d,.082+.05*Math.sin(v*2.6)+.03*Math.sin(v*7+a)),s,(u-.5)*w*(1-.25*v)+.03*Math.sin(v*5+a*2)),d,.012*Math.sin(u*3+v*9));},{nu:3,nv:12,tint:(u,v)=>{const k=.95-.42*smooth(v,.55,1)*noise(u*3,v*6,a);return cloth.map((c,i)=>c*k*(1-.08*i*smooth(v,.6,1)));},scale:[w*4,l*4]});
  for(const [x,z,s] of [[-.14,.10,.13],[.13,.07,.12],[.02,-.15,.14],[.16,-.10,.09]])boulder(m,Math.round(x*100+900),[x,.03,z],[s,s*.62,s*.8],{moss:.5});
  return {body:m};
}
export default {
  'loop-rock':{make:loopRock,bake:{reach:1.6,rays:22,floor:.10}},
  'loop-pine':{make:loopPine,bake:{reach:.9,ratios:[.40,.14],errors:[.03,.10]}},
  'loop-cart':{make:loopCart,bake:{reach:.8}},
  signstone:{make:signstone,bake:{reach:.12,floor:.35,ratios:[.40,.10]}},
  'straw-shoe':{make:strawShoe,bake:{reach:.06,floor:.25,ground:false,ratios:[.35,.12],errors:[.05,.12]}},
  'mist-post':{make:mistPost,bake:{reach:.4}},
};
