// Yard, camp and wreck: work that stopped in the middle.
import {add,clamp,cross,curve,dot,fbm,frame,len,lerp,mix,mul,Model,noise,rng,round,smooth,square,sub,sweep,TAU,unit} from './kit.mjs';
import {dress,granite,rock} from './stones.mjs';
import {log,old,plank,pole,rings,rope,split,tone} from './timber.mjs';

const iron=(m,name,pts,size,o={})=>sweep(m,'HR_iron',pts,{ring:square(.2),soft:false,size:()=>size,uv:(u,l)=>[.905+u*.05,.86+(l*.3)%.08],tint:()=>[.8,.78,.8],caps:{name:'HR_iron',cell:[.93,.9,.01,.01]},...o});

function axe(m,at,yaw,tilt,q){
  const c=Math.cos(yaw),s=Math.sin(yaw),r=([x,y,z])=>{const [a,b]=[x*Math.cos(tilt)-y*Math.sin(tilt),x*Math.sin(tilt)+y*Math.cos(tilt)];return [c*a+s*z,b,c*z-s*a];},to=p=>add(at,r(p));
  // Handle runs +x from the eye; the edge points down.
  pole(m,[[0,.02,0],[.22,.035,0],[.48,.01,0],[.66,.03,0]].map(to),.019,.017,{q,name:'HR_wood',sides:7,dark:1.05,step:.08});
  const prof=[[-.035,.055,.024],[.035,.055,.024],[.040,-.02,.020],[.062,-.115,.003],[-.056,-.125,.003],[-.040,-.02,.020]];
  const put=(p,n)=>m.vertex('HR_iron',to(p),r(n),[.93+p[0]*.2,.9+p[1]*.2],[.62,.61,.64]);
  for(const o of [1,-1]){const ids=prof.map(([x,y,z])=>put([x,y,z*o],unit([0,.14,o])));m.face('HR_iron',...(o>0?ids.toReversed():ids));}
  prof.forEach((p,i)=>{const e=prof[(i+1)%6],n=unit([p[1]-e[1],e[0]-p[0],0]);m.face('HR_iron',put([p[0],p[1],-p[2]],mul(n,-1)),put([e[0],e[1],-e[2]],mul(n,-1)),put([e[0],e[1],e[2]],mul(n,-1)),put([p[0],p[1],p[2]],mul(n,-1)));});
}
export function chopBlock(){
  const m=new Model(),q=rng(17),n=22,R=.33,H=.50;
  // A pine butt, flared at the foot, its top hacked soft.
  const rows=[[-.08,1.16],[.05,1.10],[.18,1.0],[.36,.97],[H-.02,.96],[H,.90]].map(([y,k],j)=>Array.from({length:n+1},(_,i)=>{const a=i%n/n*TAU,r=R*k*(1+.07*Math.sin(a*3+1)+.05*Math.sin(a*7)+.04*(noise(a*3,y*6,2)-.5));return m.vertex('HR_pine',[Math.cos(a)*r,y,Math.sin(a)*r],unit([Math.cos(a),j>4?.6:.05,Math.sin(a)]),[i/n*3,y/.75],tone(lerp(.62,.92,smooth(y,0,.4))));}));
  for(let j=0;j<5;j++)for(let i=0;i<n;i++)m.face('HR_pine',rows[j][i],rows[j+1][i],rows[j+1][i+1],rows[j][i+1]);
  const c=rings[1],grid=[],K=6;for(let j=0;j<=K;j++)grid.push(Array.from({length:n+1},(_,i)=>{const a=i%n/n*TAU,r=R*.90*(j/K)*(1+.07*Math.sin(a*3+1)+.05*Math.sin(a*7)),x=Math.cos(a)*r,z=Math.sin(a)*r,cut=.012*(noise(x*30,1,z*30)-.5)-.03*Math.exp(-(((x-.04)/.03)**2))*smooth(Math.abs(z),.16,.02)-.022*Math.exp(-(((x*.8+z*.6+.09)/.022)**2));return m.vertex('HR_log',[x,H+cut*(j<K?1:0)-(j===K?0:.0),z],unit([0,1,cut*6]),[c[0]+x/R*c[2]*1.05,c[1]+z/R*c[3]*1.05],tone(.86+cut*8));}));
  for(let j=0;j<K;j++)for(let i=0;i<n;i++)m.face('HR_log',grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]);
  axe(m,[.05,H+.06,-.02],.7,.62,q);
  // The last billet lies where it fell open.
  for(const [x,z,a,r,g] of [[.52,.22,.4,.10,.1],[.46,-.32,2.2,.11,.2],[-.50,.30,1.2,.10,.1],[-.42,-.42,.2,.09,.5],[.20,.62,2.7,.10,.1],[.74,-.06,1.7,.085,.3]])split(m,[x,r*.52,z],[Math.cos(a),0,Math.sin(a)],.46,r*1.35,{q,roll:q()*TAU,age:g,arc:q()<.4?TAU/2:TAU/4});
  return m;
}
export function rick(seed,L,H,{age=.6,fallen=.3}={}){
  const m=new Model(),q=rng(seed),deep=.52,columns=[];let x=-L/2+.05;
  for(const s of [-1,1])for(const z of [-.13,.14])pole(m,[[s*(L/2+.03),-.25,z],[s*(L/2+.06+q()*.05),H+.12+q()*.1,z*1.1]],.032,.026,{q,name:'HR_pine',sides:6});
  for(const z of [-.17,.17])log(m,[-L/2,.04,z],[L/2,.05,z],.045,.04,{q,sides:6,bend:.005});
  const stacks=Array(Math.round(L/.125)).fill(.085);
  for(let guard=0;guard<900;guard++){
    let k=0,best=9;for(let i=0;i<stacks.length;i++){const v=stacks[i]+q()*.05;if(v<best){best=v;k=i;}}
    const u=(k+.5)/stacks.length,limit=H*(1-fallen*smooth(u,.62,1)-.10*smooth(.12-u,0,.12));if(stacks[k]>limit){stacks[k]=9;if(stacks.every(v=>v>8))break;continue;}
    const r=q.in(.062,.095),half=q()<.26;split(m,[-L/2+u*L+q.in(-.02,.02),stacks[k]+r*.62,q.in(-.035,.035)],[q.in(-.05,.05),q.in(-.04,.04),1],deep*q.in(.92,1.07),r*(half?1.0:1.32),{q,roll:q()*TAU,arc:half?TAU/2:TAU/4,age:clamp(age+q.in(-.35,.35))});
    stacks[k]+=r*1.42;for(const o of [-1,1])if(stacks[k+o]!==undefined&&stacks[k+o]<stacks[k]-.16)stacks[k+o]+=.03;
  }
  // Bark slabs keep the rain off; one has slid.
  for(let i=0;i<Math.round(L/.42);i++){const u=(i+.5)/Math.round(L/.42);if(u>.74)break;const px=-L/2+u*L;plank(m,[px+q.in(-.03,.03),H+.05+q.in(0,.03),-.36],[px+q.in(-.03,.03),H+.09,.38],.40,.025,{q,name:'HR_pine',warp:.03,dark:.8});}
  for(const [px,z] of [[L/2+.35,.32],[L/2+.10,.52],[L/2-.35,.46]])split(m,[px,.05,z],[Math.cos(px*9),0,Math.sin(px*9)],.5,.12,{q,roll:q()*TAU,age:.4});
  return m;
}
export function jige(){
  const m=new Model(),q=rng(61),x=(s,y)=>s*lerp(.30,.105,y/1.28),z=y=>-.16*(y/1.28)**1.3;
  for(const s of [-1,1]){
    // Each leg is one forked limb of pine: the fork carries the load.
    pole(m,[[x(s,0),0,.02],[x(s,.45),.45,z(.45)],[x(s,.9),.9,z(.9)],[x(s,1.28),1.28,z(1.28)-.01]],.034,.022,{q,sides:8,step:.16});
    pole(m,[[x(s,.40),.40,z(.40)],[x(s,.45),.47,-.22],[x(s,.52),.62,-.47],[x(s,.56)*1.04,.72,-.60]],.028,.017,{q,sides:7,step:.12});
  }
  for(const [y,o] of [[.20,.06],[.52,.04],[.84,.035],[1.12,.03]])plank(m,[x(-1,y)-o,y,z(y)],[x(1,y)+o,y,z(y)],.045,.026,{q,up:[0,.3,1],name:'HR_heart',segments:2});
  // Straw pad for the back, shoulder ropes.
  const pad=(u,v)=>[lerp(-1,1,u)*lerp(.19,.13,v),.50+v*.42,z(.5+v*.42)+.045+.05*Math.sin(u*Math.PI)];
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){const c=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>m.vertex('HR_weave',pad(a/4,b/4),unit([(a/4-.5)*.8,0,1]),[.05+a/4*.2,.52+b/4*.10],tone(.8)));m.face('HR_weave',...c);}
  for(const s of [-1,1])rope(m,[[s*.10,.90,z(.9)+.03],[s*.17,.82,.20],[s*.24,.55,.22],[s*.25,.24,.05]],.013,{q,turns:26,strands:2,step:.05,dark:.9});
  // Its load, still tied.
  const bed=y=>[0,y,-.36];
  for(let j=0;j<4;j++)for(let i=0;i<6-j;i++){const r=.058;split(m,add(bed(.60+j*.092),[q.in(-.04,.04),0,-.20+(i+j*.5)*.075+j*.02]),[1,q.in(-.05,.05),q.in(-.05,.05)],q.in(.62,.78),r*1.35,{q,roll:q()*TAU,age:q.in(.2,.7),arc:q()<.3?TAU/2:TAU/4});}
  for(const s of [-.18,.17])rope(m,[[s,.52,-.10],[s,.80,-.09],[s*1.02,1.0,-.26],[s,.84,-.58],[s,.60,-.62]],.010,{q,turns:30,strands:2,step:.06});
  // The staff that props it, forked at the head.
  const head=[.02,.86,-.28+.18];pole(m,[[.12,-.02,.62],[.06,.45,.30],[.0,.88,.0]],.019,.016,{q,sides:7});pole(m,[[.0,.86,.02],[-.05,.96,-.02],[-.06,1.0,-.03]],.014,.010,{q,sides:6});pole(m,[[.0,.86,.02],[.06,.95,-.01],[.075,.99,-.02]],.014,.010,{q,sides:6});
  return m;
}
function bough(m,at,d,size,q,cell,tint,sag=.15){ // one cut pine branch: bent card
  const [u0,v0,u1,v1,foot]=cell,x=unit(cross(d,[q.in(-.35,.35),1,q.in(-.35,.35)])),n=unit(cross(x,d)),k=3,rows=[];
  for(let j=0;j<=k;j++){const t=j/k,p=add(add(at,d,t*size),[0,-sag*size*t*t,0]);rows.push([-1,0,1].map(s=>m.vertex('HR_needle',add(add(p,x,s*size*.5),n,-Math.abs(s)*size*.10),unit(add(n,mul(x,s*.4))),[lerp(u0,u1,.5+s*.5),lerp(foot?v1:v0,foot?v0:v1,t)],[.55+.45*t,t*.4,q()].map((v,i)=>i===0?v*tint:v))));}
  for(let j=0;j<k;j++)for(let i=0;i<2;i++)m.face('HR_needle',rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]);
}
const fans=[[.385,.775,.645,.985,true],[.20,.415,.0,.0,true],[.02,.40,.235,.665,true],[.265,.40,.49,.665,true],[.51,.44,.735,.665,true],[.755,.40,.98,.665,true]].filter(c=>c[2]>0);
export function leanTo(){
  const m=new Model(),q=rng(207),L=2.9,top=1.72,back=-1.95; // open to +z
  const y=z=>top*(z-back)/(-back)+.02;
  for(const s of [-1,1]){pole(m,[[s*L/2,-.3,.02],[s*(L/2-.02),.9,.0],[s*(L/2-.04),top+.02,.0]],.055,.045,{q,name:'HR_pine',sides:8});pole(m,[[s*(L/2-.03),top-.12,.0],[s*(L/2+.05),top+.17,.03]],.034,.022,{q,name:'HR_pine',sides:6});}
  pole(m,[[-L/2-.24,top+.05,0],[0,top+.02,.02],[L/2+.26,top+.06,-.01]],.045,.036,{q,name:'HR_heart',sides:8});
  for(let i=0;i<10;i++){const x=lerp(-L/2+.04,L/2-.04,i/9)+q.in(-.05,.05);pole(m,[[x+q.in(-.05,.05),top+.10+q.in(0,.16),.09+q.in(0,.10)],[x,y(back*.5)+.05,back*.5],[x+q.in(-.12,.12),-.10,back-.08]],.028,.034,{q,name:q()<.5?'HR_pine':'HR_heart',sides:6,step:.6});}
  for(const z of [-.45,-.95,-1.45])pole(m,[[-L/2-.1,y(z)+.10,z],[0,y(z)+.08,z],[L/2+.12,y(z)+.10,z]],.020,.016,{q,sides:5,step:.8});
  // Boughs, laid from the foot upward, butts high.
  for(let row=0;row<6;row++){
    const z=lerp(back+.10,.02,row/5);
    for(let i=0;i<9;i++){if(row===5&&q()<.25)continue;const x=lerp(-L/2-.12,L/2+.12,(i+q.in(.1,.9))/9),down=unit([q.in(-.30,.30),-top*.86,back]);bough(m,[x,y(z)+.13+q.in(0,.05)+row*.006,z+.12],down,q.in(.72,1.0),q,q.pick(fans),q.in(.62,1),.05);}
  }
  // Two slabs of bark where the boughs gave out.
  plank(m,[-.5,y(-.3)+.16,-.3],[-.62,y(-1.3)+.16,-1.3],.42,.02,{q,up:unit([0,1,-.8]),name:'HR_pine',warp:.03,dark:.85});
  // Bed: boughs under a rolled-out mat, one corner turned.
  for(let i=0;i<13;i++)bough(m,[q.in(-1.1,1.1),.05+q()*.03,q.in(-1.2,-.35)],unit([q.in(-1,1),.02,q.in(-.5,.5)]),q.in(.55,.8),q,q.pick(fans),q.in(.5,.8),.02);
  const mat=(u,v)=>{const x=lerp(-.95,.72,u),z=lerp(-1.18,-.40,v);return [x+.03*Math.sin(v*5),.105+.025*(noise(x*4,1,z*4)-.5)+.17*Math.max(0,u+v-1.72)**1.3*3,z-.35*Math.max(0,u+v-1.72)];};
  for(let j=0;j<5;j++)for(let i=0;i<9;i++){const c=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]].map(([a,b])=>m.vertex('HR_weave',mat(a/9,b/5),[0,1,0],[.02+a/9*.8,.385+b/5*.10],tone(.72+.2*noise(a,b,3))));m.face('HR_weave',...c);m.face('HR_weave',...c.toReversed());}
  // Things left: a bundle, a wooden bowl, a water gourd on the post.
  sack(m,[.98,.04,-.66],2.7,.54,.15,q);
  lump(m,[-L/2+.11,1.12,.11],[.085,.11,.085],'HR_wood',q,[1.0,.80,.52],3);lump(m,[-L/2+.11,1.26,.11],[.045,.055,.045],'HR_wood',q,[1.0,.80,.52],2);rope(m,[[-L/2+.11,1.29,.11],[-L/2+.05,1.42,.05],[-L/2,1.50,.05]],.007,{q,turns:30,strands:1});
  return m;
}
function lump(m,at,size,name,q,tint,level=3,flat=.0,slump=0){
  const {pts,faces}=rock(q()*900|0,[1,1,1],{level,planes:40,round:.22,rough:.03}),map=p=>{const s=1+slump*clamp(-p[1])*.35;return [p[0]*size[0]*s,Math.max(-1+flat,p[1])*size[1],p[2]*size[2]*s];};
  dress(m,name,{pts:pts.map(map),faces},{at:p=>add(at,p),scale:name==='HR_hemp'?1.7:1.1,shift:[q(),q()],tint:p=>mul(tint,.80+.40*noise(p[0]*9,p[1]*9,p[2]*9))});
}
// A full grain sack on its side: seam end, belly, choked neck, loose mouth.
function sack(m,at,yaw,length,r,q,{burst=false,tilt=0}={}){
  const prof=[[0,.02],[.03,.55],[.10,.84],[.24,1],[.42,1.03],[.58,.97],[.70,.80],[.78,.50],[.825,.27],[.86,.25],[.91,.42],[.98,.50],[1,.46]],n=20,c=Math.cos(yaw),s=Math.sin(yaw),seed=q()*40,rows=[],v=q.in(.44,.62);
  for(const [j,[t,k]] of prof.entries())rows.push(Array.from({length:n+1},(_,i)=>{
    const a=i%n/n*TAU,neck=smooth(t,.55,.84),fold=1+neck*.20*Math.sin(a*7+seed)+.07*Math.sin(a*3+seed+t*5)+.11*(noise(t*5,a*1.6,seed)-.5)-.05*Math.abs(Math.sin(t*11+a*1.3+seed))*smooth(t,.1,.3),x=(t-.45)*length;
    let y=Math.sin(a)*r*k*fold*.86,z=Math.cos(a)*r*k*fold*1.12;const flat=burst?.45:.62;y=Math.max(-r*flat,y*(burst?.72:1))-.05*neck*(1-neck)*4*r;
    const p=[x,y+r*flat-(t>.84?r*.45*smooth(t,.8,1):0),z];return [at[0]+c*p[0]+s*p[2],at[1]+p[1]+tilt*p[0],at[2]+c*p[2]-s*p[0]];
  }));
  const put=rows.map((row,j)=>row.map((p,i)=>{const e=(b,a)=>rows[clamp(b,0,prof.length-1)][(a+n)%n],nor=unit(cross(sub(e(j+1,i),e(j-1,i)),sub(e(j,i+1),e(j,i-1)))),t=prof[j][0],shade=v*(.80+.26*noise(p[0]*7,p[1]*7,p[2]*7))*(1-.35*smooth(Math.abs(t-.84),.07,0));return m.vertex('HR_hemp',p,nor,[i/n*2.6,t*length*1.75],[shade,shade*.90,shade*.70]);}));
  for(let j=0;j<prof.length-1;j++)for(let i=0;i<n;i++)m.face('HR_hemp',put[j][i],put[j+1][i],put[j+1][i+1],put[j][i+1]);
  const at84=rows[8];sweep(m,'HR_thatch',[...at84.slice(0,n),at84[0],at84[1]].map((p,i,l)=>add(p,unit(sub(p,mix(l[0],l[n/2],.5))),.008)),{ring:round(5),size:()=>.011,uv:(u,l)=>[u*.3,l*2],tint:()=>[.8,.72,.55]});
}
export function fireRing(){
  const m=new Model(),q=rng(313);
  for(let i=0;i<11;i++){const a=(i+q.in(-.18,.18))/11*TAU,r=.46+q.in(-.03,.05),s=q.in(.095,.15);const base=granite(q,{dark:q.in(.6,.95)}),c=[Math.cos(a)*r,s*.35,Math.sin(a)*r];dress(m,'HR_rock',rock(700+i,[s*1.15,s*.80,s],{level:2,planes:10,flat:.4}),{at:p=>add(c,p),scale:.8,shift:[q(),q()],tint:(p,n)=>mul(base(p,n),lerp(.24,1,smooth(Math.hypot(p[0],p[2]),r-.09,r+.05)))});}
  // Dead ash; rain has already pitted it.
  const ids=[];for(let j=0;j<=6;j++)ids.push(Array.from({length:7},(_,i)=>{const x=i/6*2-1,z=j/6*2-1;return m.vertex('HR_ash',[x*.62,.035*(1-Math.hypot(x,z)*.8)+.018*noise(x*5,1,z*5)+.012,z*.62],[0,1,0],[.75+x*.225,.255+z*.225],[.46,.52,.60]);}));
  for(let j=0;j<6;j++)for(let i=0;i<6;i++)m.face('HR_ash',ids[j][i],ids[j+1][i],ids[j+1][i+1],ids[j][i+1]);
  for(const [a,l,h] of [[.4,.50,.05],[1.9,.44,.09],[3.3,.52,.06],[4.7,.36,.05]]){const d=[Math.cos(a),0,Math.sin(a)];sweep(m,'HR_char',curve([add([0,h+.03,0],d,.05),add([0,h,0],d,.05+l*.5),add([0,.05,0],d,.05+l)],.12),{ring:round(8),size:t=>lerp(.028,.046,t),uv:(u,x)=>[.02+u*.42,.03+x*.5],tint:()=>tone(.9),caps:{name:'HR_char',cell:[.625,.625,.10,.10]}});}
  // Forked sticks and the crossbar where a pot hung.
  for(const s of [-1,1]){pole(m,[[s*.62,-.15,.05],[s*.60,.45,.03],[s*.58,.70,.02]],.020,.017,{q,name:'HR_pine',sides:6});pole(m,[[s*.585,.66,.02],[s*.64,.80,.04]],.013,.009,{q,name:'HR_pine',sides:5});}
  pole(m,[[-.72,.715,.02],[0,.70,.03],[.71,.722,.01]],.016,.013,{q,name:'HR_char',sides:6,dark:1.4});
  return m;
}

// ------------------------------------------------------------- the ox cart
const R=.60;
function felloe(m,a0,a1,q,{tyre=true,dark=1,w=.075}={}){
  const n=Math.max(2,Math.round((a1-a0)/.22)),v=dark*q.in(.85,1.05),u0=q();
  const arc=r=>Array.from({length:n+1},(_,i)=>{const a=lerp(a0,a1,i/n);return [Math.cos(a)*r,Math.sin(a)*r,0];});
  sweep(m,'HR_wood',arc(R-.045),{up:[0,0,1],ring:square(.18),soft:false,size:()=>[.045,w/2],uv:(u,l)=>[u0+u*.2,l/1.4],tint:(t,j)=>tone(v*(.84+.3*noise(t*5,j,u0*9))),caps:{name:'HR_old',cell:[...old[1].slice(0,2),.05,.05],tint:tone(v*.9)}});
  if(tyre)iron(m,'HR_iron',arc(R+.006),[.008,w/2+.004],{up:[0,0,1],tint:t=>mix([.60,.50,.44],[.46,.30,.20],noise(t*9,u0,2))});
}
function spoke(m,a,r0,r1,q,{broken=false}={}){
  const d=[Math.cos(a),Math.sin(a),0],mid=lerp(r0,r1,.5);
  sweep(m,'HR_wood',[mul(d,r0),mul(d,mid),mul(d,r1)],{up:[0,0,1],ring:square(.35),soft:false,size:t=>broken?lerp(.022,.006,t**3):[.018,.024],uv:(u,l)=>[a+u*.12,l/1.4],tint:()=>tone(q.in(.74,.95))});
}
function hub(m,q,l=.30){
  const prof=[[-l/2,.070],[-l/2+.05,.085],[-.05,.115],[.05,.115],[l/2-.05,.085],[l/2,.070]];
  sweep(m,'HR_wood',prof.map(p=>[0,0,p[0]]),{ring:round(12),size:t=>prof[Math.round(t*5)][1],uv:(u,x)=>[u*.5,x/1.4],tint:()=>tone(.72),caps:{name:'HR_old',cell:old[2],tint:tone(.7)}});
  for(const z of [-l/2+.035,l/2-.035])iron(m,'HR_iron',Array.from({length:13},(_,i)=>[Math.cos(i/12*TAU)*.088,Math.sin(i/12*TAU)*.088,z]),[.006,.014],{up:[0,0,1]});
}
export function wheel(q,{missing=()=>false,rim=[[0,TAU]]}={}){
  const m=new Model();hub(m,q);
  for(const [a,b] of rim){const n=Math.max(1,Math.round((b-a)/(TAU/6)));for(let i=0;i<n;i++)felloe(m,lerp(a,b,i/n)+.006,lerp(a,b,(i+1)/n)-.006,q);}
  for(let i=0;i<12;i++){const a=(i+.5)/12*TAU;if(missing(i))spoke(m,a,.09,q.in(.18,.36),q,{broken:true});else spoke(m,a,.09,R-.08,q);}
  return m;
}
export function cart(){
  const q=rng(808),bed=new Model(),W=.52; // built upright: +x forward, y up, axle at y = R
  const y0=R+.12;
  // Shafts run the whole length; the near one snapped ahead of the bed.
  const shaft=(z,to,snap)=>{pole(bed,[[-1.25,y0,z],[.2,y0,z],[1.2,y0+.02,z*.92],...(to>1.4?[[lerp(1.2,to,.5),y0-.02,z*.84],[to,y0-.10,z*.78]]:[])],.050,snap?.044:.036,{q,name:'HR_wood',sides:8,dark:.92});
    if(snap)for(let i=0;i<7;i++){const a=i/7*TAU;sweep(bed,'HR_weave',[[1.17,y0+.02+Math.cos(a)*.026,z*.92+Math.sin(a)*.026],[1.24+q.in(.02,.20),y0+.02+Math.cos(a)*.034,z*.92+Math.sin(a)*.034]],{ring:round(4),size:t=>lerp(.014,.002,t),uv:(u,l)=>[.70+l,.80+u*.05],tint:()=>tone(1.0)});}};
  shaft(-W,2.55,false);shaft(W,1.2,true);
  for(let i=0;i<7;i++)if(i!==4)plank(bed,[-1.12+i*.30+q.in(-.01,.01),y0+.065,-W-.06],[-1.12+i*.30+q.in(-.02,.02),y0+.065+(i===5?.02:0),W+.06],.27,.032,{q,dark:.92});
  // Rails, stakes; the far side torn open.
  for(const s of [-1,1]){for(const x of [-1.05,-.35,.35,.80])if(!(s>0&&x>.3))pole(bed,[[x,y0-.04,s*(W+.02)],[x,y0+.42,s*(W+.07)]],.022,.018,{q,sides:6});
    plank(bed,[-1.16,y0+.22,s*(W+.05)],[s>0?.10:.90,y0+.22+(s>0?.05:0),s*(W+.05)],.10,.026,{q,up:[0,0,1],dark:.9});if(s<0)plank(bed,[-1.16,y0+.39,s*(W+.07)],[.90,y0+.39,s*(W+.07)],.09,.026,{q,up:[0,0,1],dark:.86});}
  log(bed,[-.1,R,-W-.36],[-.1,R,W+.36],.055,.055,{q,bark:'HR_wood',sides:8,bend:0,wrap:1});
  for(const s of [-1,1])plank(bed,[-.1,R+.055,s*W-.05],[-.1,R+.055,s*W+.05],.16,.09,{q,up:[0,1,0],dark:.8});
  // The sound wheel, high in the air.
  const whole=wheel(q);bed.stand(whole,{at:[-.1,R,-W-.22]});
  // Broken wheel on its axle: three felloes gone.
  const broken=wheel(q,{missing:i=>i>=1&&i<=6,rim:[[TAU*7/12,TAU]]});bed.stand(broken,{at:[-.1,R,W+.22],roll:.5});
  // Harness ropes still knotted to the shafts, ends frayed.
  rope(bed,[[2.42,y0-.09,-W*.78],[2.46,y0-.05,-W*.70],[2.40,y0-.14,-W*.72]],.020,{q,turns:18,strands:2});
  // Over on its near side, nose down the slope.
  const m=new Model(),roll=1.72,pivot=[0,y0-.02,W+.10],c=Math.cos(roll),s=Math.sin(roll),spin=p=>{const y=p[1]-pivot[1],z=p[2]-pivot[2];return [p[0],c*y-s*z,s*y+c*z];},dir=n=>[n[0],c*n[1]-s*n[2],s*n[1]+c*n[2]];
  m.add(bed,p=>spin(p),dir);
  // Settle: the lowest wood presses into the ground.
  const drop=-m.bounds()[0][1]-.16;const out=new Model();out.add(m,p=>[p[0],p[1]+drop+.045*p[0],p[2]]);
  // What the wheel lost, thrown wide.
  const loose=(make,at,yaw,pitch,rollBy)=>{const o=new Model();make(o);out.stand(o,{at,yaw,pitch,roll:rollBy});};
  loose(o=>felloe(o,-.5,.5,q),[.15,.035,1.75],.6,Math.PI/2,0);loose(o=>felloe(o,.2,1.22,q,{tyre:false}),[-1.35,.03,1.35],2.2,Math.PI/2-.06,0);loose(o=>felloe(o,2.2,2.9,q),[1.9,.04,1.05],1.3,Math.PI/2+.05,0);
  for(let i=0;i<9;i++){const a=q()*TAU,p=[q.in(-.9,1.7),.025,q.in(.95,2.15)];sweep(out,'HR_wood',[p,add(p,[Math.cos(a)*.40*q.in(.5,1),q.in(0,.03),Math.sin(a)*.40])],{up:[0,1,0],ring:square(.35),soft:false,size:t=>[.020,.016*(t>.5?.5:1)],uv:(u,l)=>[a+u*.12,l/1.4],tint:()=>tone(q.in(.8,1.05))});}
  // Yoke, wrenched off, its bow split; the lead rope simply ends.
  const yoke=[[-.46,.10,0],[-.30,.045,.05],[0,.17,.0],[.30,.05,-.03],[.47,.09,0]].map(p=>{const a=.9,ca=Math.cos(a),sa=Math.sin(a);return [2.75+ca*p[0]+sa*p[2],p[1],.55+ca*p[2]-sa*p[0]];});
  pole(out,yoke,.048,.040,{q,name:'HR_wood',sides:9,dark:1.0,step:.12});
  rope(out,[yoke[0],add(yoke[0],[.10,-.06,.25]),[2.60,.025,1.45],[2.05,.022,1.75],[2.30,.022,2.15],[2.95,.022,2.05],[3.20,.03,2.35]],.017,{q,turns:20,strands:2,dark:.85});
  rope(out,[yoke[4],add(yoke[4],[.15,-.06,-.12]),[3.55,.022,-.10],[3.95,.022,.28],[4.35,.022,.12]],.017,{q,turns:20,strands:2,dark:.85});
  // Load: sacks slid from the bed, one burst; billets everywhere.
  sack(out,[-.30,0,1.02],-.7,.72,.235,q);sack(out,[-1.12,0,.90],-2.3,.66,.215,q);sack(out,[.70,0,1.34],-.35,.70,.225,q,{burst:true});sack(out,[-.78,.24,1.02],1.2,.62,.20,q,{tilt:-.10});
  { // millet run out of the split seam
    const n=16,f=(a,r)=>{const t=a/n*TAU,k=r/5*.36*(1+.35*Math.sin(t*2+.7)+.14*Math.sin(t*5)+.10*Math.sin(t*9)),x=Math.cos(t)*k*1.3,z=Math.sin(t)*k;return out.vertex('HR_mud',[1.36+x,.115*(1-r/5)**1.3+.006+.01*noise(x*9,1,z*9),1.30+z],unit([x*.9,1,z*.9]),[x*3,z*3],mul([.98,.74,.36],.7+.4*noise(x*14,3,z*14)));};
    for(let j=0;j<5;j++)for(let i=0;i<n;i++)out.face('HR_mud',f(i,j),f(i+1,j),f(i+1,j+1),f(i,j+1));
  }
  for(let i=0;i<19;i++){const near=i<11,a=q()*TAU,p=near?[q.in(-1.2,1.3),0,q.in(.85,1.9)]:[q.in(-2.2,3.0),0,q.in(-.9,2.7)];split(out,[p[0],.045+(near&&i<5?.09:0),p[2]],[Math.cos(a),q.in(-.05,.05),Math.sin(a)],q.in(.42,.54),q.in(.09,.13),{q,roll:q()*TAU,age:q.in(.3,.9),arc:q()<.3?TAU/2:TAU/4});}
  return out;
}

export const models={
  chop_block:[chopBlock,{reach:.35}],
  wood_rick_v1:[()=>rick(401,2.5,1.12),{reach:.3,mid:.45}],
  wood_rick_v2:[()=>rick(402,1.7,.82,{age:.35,fallen:.5}),{reach:.3,mid:.45}],
  jige:[jige,{reach:.3}],
  lean_to:[leanTo,{reach:.8,mid:.5}],
  fire_ring:[fireRing,{reach:.25}],
  cart_wreck:[cart,{reach:.4,mid:.42}],
};
