// What people leave where they lived and worked: a climbing kiln, the flues of a
// house that burnt, a chimney without its house, the wall behind a grave, and of
// the coast the three poles of a gate, the ring where divers warm themselves, a
// lamp tower one can climb. Every act may use them.
import {add,beam,block,boulder,clamp,cord,dryWall,fbm,hoop,jar,lathe,lerp,mix,Model,noise,pole,range,rng,sheet,smooth,TAU,turner} from './lib.mjs';

const small={ratios:[.40,.13],errors:[.03,.10]},stones={...small,keep:.8};
const ringAt=(r,a,y=0)=>[Math.cos(a)*r,y,Math.sin(a)*r];
// A drystone ring built course by course: radius by height, open where `skip` says.
function round(m,q,{radius,height,thick=.42,size=[.34,.62],row=.27,skip=()=>false,moss=.3,dark=1,faces=30,foot=.4}){
  for(let y=-foot;y<height-.05;){const h=row*q.in(.8,1.15)*lerp(1.15,.85,clamp(y/height)),R=radius(clamp(y/height));let a=q()*TAU;const end=a+TAU;
    while(a<end-.02){let w=q.in(...size)/R;if(end-a-w<size[0]*.6/R)w=end-a;const c=a+w/2;
      if(!skip(((c%TAU)+TAU)%TAU,y))block(m,q,ringAt(R-thick/2,c,y+h/2),[w*R/2+.01,h/2+.012,thick/2*q.in(.9,1.12)],{yaw:-c+Math.PI/2+q.in(-.05,.05),roll:q.in(-.05,.05),bevel:q.in(.25,.5),chips:4,rough:.04,n:[2,2,1],faces,moss:moss*q.in(.2,1.4),dark:dark*q.in(.8,1.12),warm:q.in(-.02,.05)});a+=w;}
    y+=h;}
}

export const kiln={long:9.4,wide:3.3,rise:1.7,rooms:4};
const kilnTop=(z,x)=>{const {long,rise,rooms}=kiln,t=clamp((long/2-z)/long),b=Math.abs(Math.sin(t*rooms*Math.PI))**.5;return [lerp(1.0,1.5,t)*(.86+.16*b),lerp(1.15,1.45,t)*(.80+.24*b),t*rise];};
const props={
  // Four rooms of clay climbing a stone plinth. The mouth is at +Z, the flue behind.
  kiln:{make(){const m=new Model(),q=rng(6101),{long:L,rooms,rise}=kiln,s=17,nu=22,nv=52;
    sheet(m,(u,v)=>{const z=L/2-v*L,[w,h,y]=kilnTop(z),a=Math.PI*u,k=1+.09*(fbm(Math.cos(a)*1.7+s,z*.9,Math.sin(a)*1.7,3)-.5),e=Math.sin(v*Math.PI)<.12?lerp(.72,1,Math.sin(v*Math.PI)/.12):1;return [-Math.cos(a)*w*k*e,y+.18+Math.sin(a)**.86*h*k*e,z];},
      {nu,nv,name:'A2_clay',scale:[3.2,7],tint:(u,v)=>{const g=noise(u*7,v*30,3),r=Math.abs(Math.sin(v*rooms*Math.PI)),c=.40+.30*g-.16*smooth(1-r,.6,1);return [c*1.10,c*.86,c*.70];}});
    // The plinth: stones under each flank, higher behind.
    for(const x of [-1,1])for(let z=L/2-.3;z>-L/2;){const w=q.in(.45,.95),[wide,,y]=kilnTop(z-w/2);for(let h=-.4;h<y+.22;){const t=q.in(.26,.40);block(m,q,[x*(wide+.14),h+t/2,z-w/2],[q.in(.22,.32),t/2+.01,w/2],{bevel:q.in(.3,.5),chips:4,rough:.05,n:[1,2,2],faces:34,moss:q.in(.2,.5),dark:q.in(.72,1.0)});h+=t;}z-=w;}
    // Mouth: cheeks, lintel, soot.
    for(const x of [-1,1])for(const y of [.16,.52,.86])block(m,q,[x*.56,y,L/2+.02],[.24,.19,.26],{chips:4,rough:.05,moss:.05,dark:.34});
    block(m,q,[0,1.17,L/2],[.86,.16,.30],{chips:5,rough:.05,moss:.1,dark:.36});block(m,q,[0,.5,L/2-.34],[.5,.55,.06],{moss:0,dark:.05,chips:0});
    // Side doors, one for each room, bricked up but one.
    for(let i=0;i<rooms;i++){const z=L/2-(i+.5)*L/rooms,[w,,y]=kilnTop(z),x=w*.93;block(m,q,[x,y+.62,z],[.10,.38,.30],{moss:0,dark:i===2?.05:.42,chips:2,roll:.22});if(i!==2)for(const k of [0,1,2])block(m,q,[x+.07,y+.36+k*.24,z],[.08,.11,.27],{roll:.2,chips:3,rough:.05,moss:.05,dark:q.in(.5,.75),warm:.14});}
    for(let i=0;i<5;i++)boulder(m,6200+i,[kilnTop(-1)[0]+.7+q.in(0,.5),.05,-1.4+i*.35+q.in(-.2,.2)],[.16,.10,.13],{moss:.1,dark:.7,warm:.12,level:1});
    // Flue: a stack of cracked jars without bottoms.
    for(const x of [-.55,.55])for(const k of [0,1])lathe(m,'A2_ceramic',[x,rise+.75+k*.55,-L/2-.02],[[.17,0],[.21,.18],[.20,.45],[.15,.60]],{sides:12,wobble:.1,seed:x+k,uv:(u,i)=>[u*2,.1+.08*i],tint:()=>[.34,.27,.22]});
    // Wasters and split wood before the mouth.
    for(let i=0;i<9;i++)pole(m,q,[[-2.0+q.in(-.1,.1)+(i%5)*.17,.07+(i/5|0)*.14,L/2-.2],[-2.0+q.in(-.1,.1)+(i%5)*.17,.07+(i/5|0)*.14,L/2+1.0]],.07,.06,{sides:6,dark:.8});
    jar(m,q,[1.55,-.02,L/2+.2],.52,{lid:false,broken:true,moss:.2});jar(m,q,[2.05,.10,L/2-.35],.44,{lid:false,tilt:turner(.4,0,1.25)});
    return {body:m};},bake:stones},
  // The floor of a house after the fire: flues of stone, half its floor slabs, the threshold.
  'hearth-ruin':{make(){const m=new Model(),q=rng(6131),W=2.9,D=1.9;
    for(const [x0,x1,z] of [[-W,W,D],[-W,W,-D]])for(let x=x0;x<x1-.01;){let w=q.in(.45,.95);if(x1-x-w<.35)w=x1-x;block(m,q,[x+w/2,.02,z],[w/2-.01,.36,.20],{yaw:q.in(-.05,.05),bevel:.35,chips:5,rough:.05,moss:q.in(.1,.4),dark:q.in(.55,.95)});x+=w;}
    for(const x of [-W,W])for(let z=-D+.2;z<D-.2;z+=.62)block(m,q,[x,.02,z+.3],[.20,.35,.30],{yaw:q.in(-.05,.05),bevel:.35,chips:5,rough:.05,moss:q.in(.1,.4),dark:q.in(.55,.95)});
    block(m,q,[0,-.10,0],[W-.15,.18,D-.15],{moss:0,dark:.13,warm:.04,chips:0,n:[3,1,3]});
    for(let i=0;i<5;i++)for(let x=-W+.45;x<W-.5;x+=.48)if(q()<.86)block(m,q,[x,.18,-D+.5+i*.72],[.21,.14,.10],{yaw:q.in(-.12,.12),bevel:.35,chips:4,rough:.06,n:[2,1,1],moss:.05,dark:q.in(.22,.48),warm:.06});
    for(const [x,z,w,d,r] of [[-2.2,-1.1,.52,.55,.03],[-1.2,-1.2,.5,.45,-.04],[-2.1,.0,.55,.5,.02],[-1.0,-.15,.5,.5,-.03],[1.9,1.0,.6,.45,.16],[.2,-1.2,.42,.45,.05]])block(m,q,[x,.36,z],[w,.055,d],{yaw:q.in(-.1,.1),roll:r,bevel:.3,chips:6,rough:.05,moss:.08,dark:q.in(.42,.72),warm:.04});
    for(const [x,z,h] of [[-W+.1,-D+.1,1.25],[0,-D+.05,.55],[W-.1,-D+.1,1.75],[W-.1,D-.1,.4]])pole(m,q,[[x,.2,z],[x+q.in(-.05,.05),h,z+q.in(-.05,.05)]],.125,.05,{dark:.16,knots:.3});
    pole(m,q,[[W-.1,1.7,-D+.1],[1.2,.62,-.9],[.4,.44,-.4]],.10,.06,{dark:.15,knots:.3});
    // The kitchen end: two pot holes, one pot.
    block(m,q,[W+.62,.12,-.3],[.45,.34,.95],{bevel:.3,chips:5,rough:.05,moss:.05,dark:.3,warm:.05});lathe(m,'A2_iron',[W+.62,.34,-.65],[[.05,.02],[.24,.06],[.31,.18],[.33,.19]],{sides:14,uv:(u,i)=>[u,i*.1],tint:()=>[.3,.3,.32]});
    block(m,q,[-.4,-.02,D+.42],[.55,.16,.24],{bevel:.35,chips:5,moss:.15,dark:.95});
    return {body:m};},bake:small},
  chimney:{make(){const m=new Model(),q=rng(6151);
    for(let i=0,y=-.2;i<11;i++){const h=.21,w=lerp(.50,.36,i/10);for(const [x,z,a,b] of i%2?[[-.5,0,.5,1],[.5,0,.5,1]]:[[0,-.5,1,.5],[0,.5,1,.5]])block(m,q,[x*w,y+h/2,z*w],[w*a+.0,h/2-.006,w*b],{yaw:q.in(-.03,.03),bevel:.3,chips:4,rough:.04,n:[2,1,2],faces:40,moss:i<3?.35:.12,dark:q.in(.66,1.0),warm:q.in(-.01,.08)});y+=h;}
    block(m,q,[0,2.17,0],[.52,.05,.46],{chips:4,moss:.2,dark:.8});for(const x of [-.3,.3])block(m,q,[x,2.30,0],[.10,.10,.30],{moss:0,dark:.5});
    for(const z of [-1,1])for(let i=0;i<7;i++){const x=-.48+i*.16;beam(m,q,[x,2.60,0],[x,2.40,z*.46],.15,.04,{name:'A2_stone',dark:.42});}
    block(m,q,[0,2.63,0],[.56,.055,.07],{bow:.03,moss:.1,dark:.42});return {body:m};},bake:small},
  // The wall that bends round the back of a grave; open to +Z.
  'grave-wall':{make(){const m=new Model(),q=rng(6173),R=4.3,n=11,a0=Math.PI*1.06,a1=Math.PI*1.94;
    const P=i=>ringAt(R,lerp(a0,a1,i/n));for(let i=0;i<n;i++){const h=1.02+.42*Math.sin((i+.5)/n*Math.PI);const a=P(i),b=P(i+1);dryWall(m,q,[a[0],-.4,a[2]],[b[0],-.4,b[2]],{height:h+.4,thick:.50,size:[.22,.60],moss:.4,dark:.94,batter:.05,faces:30});
      const yaw=Math.atan2(-(b[2]-a[2]),b[0]-a[0]),c=mix(a,b,.5),L=Math.hypot(b[0]-a[0],b[2]-a[2]);block(m,q,[c[0],h+.03,c[2]],[L/2+.02,.05,.44],{yaw,chips:4,n:[3,1,2],moss:.3,dark:.62});for(const k of [-1,1])block(m,q,add([c[0],h+.12,c[2]],turner(yaw)([0,0,k*.17])),[L/2+.02,.045,.21],{yaw,pitch:k*.38,chips:3,n:[4,1,1],moss:.35,dark:.40});block(m,q,[c[0],h+.22,c[2]],[L/2+.01,.06,.08],{yaw,chips:3,n:[3,1,1],moss:.2,dark:.42});}
    return {body:m};},bake:stones},
  // Three poles across: nobody home for long. All down: come in.
  ...Object.fromEntries([['three-poles',0],['three-poles-down',1]].map(([name,down])=>[name,{make(){const m=new Model(),q=rng(6191);
    for(const x of [-1.32,1.32]){boulder(m,6192+x,[x,.52,0],[.25,.72,.17],{yaw:x*.06,moss:.35,dark:.62,flat:.3,level:2});for(const y of [.34,.66,.98])hoop(m,q,[x-Math.sign(x)*.02,y,.17],[0,0,1],.065,.03,.03,{sides:10,dark:.3});}
    for(const [i,y] of [.34,.66,.98].entries())down?pole(m,q,[[-1.25+i*.05,.06,.32+i*.17],[1.35-i*.12,.07,.40+i*.13+q.in(-.05,.05)]],.05,.042,{dark:.95,kind:'grey'}):pole(m,q,[[-1.52,y+q.in(-.03,.03),.02],[0,y-.02,.03],[1.52,y+q.in(-.03,.03),.02]],.052,.042,{dark:.95,kind:'grey',knots:.14});
    return {body:m};},bake:small}])),
  // A ring of stones against the wind, a fire in the middle, flat stones to sit on.
  'fire-ring':{make(){const m=new Model(),q=rng(6211);
    round(m,q,{radius:t=>2.35-.10*t,height:1.08,skip:(a,y)=>Math.abs(a-Math.PI/2)<.34+.1*y||y>.72&&noise(a*2.2,y*2,5)<.30,dark:.72,moss:.28});
    for(let i=0;i<7;i++)boulder(m,6220+i,ringAt(.50,i/7*TAU+q.in(-.1,.1),.04),[.17,.12,.13],{dark:.42,moss:0,level:1});
    block(m,q,[0,-.03,0],[.42,.05,.42],{moss:0,dark:.12,chips:2});for(let i=0;i<4;i++)pole(m,q,[ringAt(.36,i*1.6+.3,.05),ringAt(.10,i*1.6+2.9,.14)],.045,.03,{dark:.16});
    for(const a of [3.4,4.2,5.0,5.8,.2])block(m,q,ringAt(1.42,a,.10),[.33,.13,.24],{yaw:-a+Math.PI/2,bevel:.4,chips:5,rough:.05,moss:.1,dark:.82});
    return {body:m};},bake:stones},
  // A lamp for boats, of piled stone, with a stair up its side: +Z is the harbour.
  'lamp-tower':{make(){const m=new Model(),q=rng(6231),H=2.4,A=1.75,B=1.35;
    for(let y=-.4,r=0;y<H-.02;r++){const h=Math.min(H-y,.30*q.in(.85,1.15)),k=lerp(A,B,clamp((y+h/2)/H));for(const f of [0,1,2,3]){const t=turner(f*Math.PI/2);let x=-k;while(x<k-.02){let w=q.in(.40,.85);if(k-x-w<.3)w=k-x;block(m,q,add([0,y+h/2,0],t([x+w/2,0,k-.24])),[w/2-.006,h/2+.004,.26],{yaw:f*Math.PI/2+q.in(-.03,.03),bevel:q.in(.22,.42),chips:4,rough:.04,n:[2,2,1],faces:34,moss:q.in(.05,.35),dark:q.in(.60,.88),warm:q.in(-.02,.05)});x+=w;}}y+=h;}
    for(const x of [-1,0,1])for(const z of [-1,0,1])block(m,q,[x*.88,H-.06,z*.88],[.44,.08,.44],{yaw:q.in(-.03,.03),bevel:.3,chips:5,rough:.04,moss:.12,dark:q.in(.7,.95)});
    // The stair climbs along the west face.
    const n=12,run=4.0;for(let i=0;i<n;i++){const y=H*(n-i)/n,z=-1.7+run*(i+.5)/n;block(m,q,[-A-.18,y-.12-(y*.5-.06),z],[.76,Math.max(.12,y*.5+.06),run/n/2+.03],{yaw:q.in(-.03,.03),bevel:.16,chips:4,rough:.03,n:[2,3,1],faces:44,moss:.14,dark:q.in(.66,.92)});}
    for(const [x,z] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]])pole(m,q,[[x,H-.05,z],[x*.9,H+1.35,z*.9]],.06,.05,{kind:'grey',dark:.9});
    for(const z of [-.46,.46])beam(m,q,[-.62,H+1.33,z],[.62,H+1.33,z],.09,.09,{kind:'grey'});for(const z of [-1,1])for(let i=0;i<6;i++){const x=-.66+i*.264;beam(m,q,[x,H+1.80,0],[x,H+1.36,z*.78],.255,.035,{kind:'grey',dark:q.in(.6,.9)});}
    lathe(m,'A2_ceramic',[0,H,0],[[.20,0],[.23,.05],[.12,.12],[.10,.34],[.24,.42],[.25,.47],[.19,.45]],{sides:14,uv:(u,i)=>[u*2,.1+i*.05],tint:()=>[.42,.38,.34]});cord(m,q,[[-.45,H+.95,-.45],[0,H+.80,-.47],[.45,H+.95,-.45]],.018);
    return {body:m};},bake:stones},
  // Raised where a village lies open to the wind: a cone of field stone with a bird on it.
  'round-cairn':{make(){const m=new Model(),q=rng(6251);round(m,q,{radius:t=>lerp(1.72,1.02,t**.9),height:2.7,thick:.5,row:.31,size:[.36,.72],moss:.34,dark:.78});
    for(let i=0;i<9;i++)boulder(m,6260+i,[q.in(-.7,.7),2.62,q.in(-.7,.7)],[.26,.16,.22],{level:1,dark:.8,moss:.3});
    boulder(m,6271,[0,2.95,0],[.24,.34,.20],{dark:.7,moss:.2,flat:.2});block(m,q,[.04,3.36,0],[.30,.10,.12],{roll:.14,bevel:.45,chips:5,dark:.66,moss:.1});block(m,q,[.38,3.46,0],[.12,.08,.08],{roll:-.2,bevel:.5,chips:4,dark:.66,moss:0});
    return {body:m};},bake:stones},
  // A mill an ox walks round: the lying stone, the standing stone, the beam.
  millstone:{make(){const m=new Model(),q=rng(6281);round(m,q,{radius:()=>1.72,height:.52,thick:.6,row:.30,moss:.3,dark:.95,faces:36});
    const stone=(p,o)=>lathe(m,'A2_stone',p,o.rows,{sides:26,tilt:o.tilt,wobble:.03,seed:o.seed,uv:(u,i,[r])=>[u*4,r*.6+i*.1],tint:()=>[.92*o.v,.90*o.v,.86*o.v]});
    stone([0,.46,0],{rows:[[1.66,0],[1.68,.12],[1.58,.17],[1.30,.13],[.55,.13],[.45,.20],[.001,.22]],seed:3,v:.92});
    const t=turner(0,0,Math.PI/2);stone([1.18,1.28,0],{rows:[[.001,0],[.62,.01],[.70,.06],[.71,.36],[.66,.52],[.001,.54]],seed:7,v:1.05,tilt:p=>t(p)});
    pole(m,q,[[0,.55,0],[0,1.75,0]],.11,.09,{dark:.8});beam(m,q,[-.55,1.29,0],[2.75,1.29,0],.13,.12,{dark:.85});beam(m,q,[.40,1.29,-.86],[.40,1.29,.86],.11,.10,{dark:.8});beam(m,q,[1.45,1.29,-.86],[1.45,1.29,.86],.11,.10,{dark:.8});for(const z of [-.82,.82])beam(m,q,[-.1,1.40,z*.4],[1.55,1.38,z],.10,.09,{dark:.8});
    return {body:m};},bake:small},
  // Hollow logs with a slate each, along the foot of a warm rock.
  hives:{make(){const m=new Model(),q=rng(6301);for(let i=0;i<5;i++){const x=-1.5+i*.76+q.in(-.08,.08),z=q.in(-.14,.14),h=q.in(.62,.86),r=q.in(.20,.25);
      for(const k of [0,1,2])boulder(m,6310+i*3+k,add([x,.05,z],ringAt(r*.7,k*2.1)),[.12,.09,.11],{level:1,moss:.3});
      pole(m,q,[[x,.13,z],[x+.01,.13+h,z]],r,r*.95,{sides:12,dark:q.in(.7,.95),knots:.16,moss:.2});block(m,q,[x,.17+h,z],[r+.13,.035,r+.11],{yaw:q()*2,roll:q.in(-.06,.06),chips:6,moss:.25,dark:.7});if(i%2)boulder(m,6340+i,[x,.27+h,z],[.12,.08,.10],{level:1});
      block(m,q,[x,.36,z+r*.97],[.045,.02,.02],{moss:0,dark:.05,chips:0});}
    return {body:m};},bake:small},
  // Split wood under a roof of bark, for the winter.
  'wood-rick':{make(){const m=new Model(),q=rng(6401);for(const x of [-1.35,1.35])for(const z of [-.24,.24])pole(m,q,[[x,-.1,z],[x*1.02,1.35,z]],.045,.035,{dark:.8});
    for(let y=.10,r=0;y<1.02;y+=.145,r++)for(let x=-1.2+(r%2)*.08;x<1.22;x+=q.in(.15,.19)){const R=q.in(.055,.085);pole(m,q,[[x,y+q.in(-.01,.01),-.36+q.in(-.05,.05)],[x+q.in(-.02,.02),y,.36+q.in(-.05,.07)]],R,R*.95,{sides:5,step:1,dark:q.in(.62,1.05),kind:q()<.3?'grey':'brown'});}
    for(let i=0;i<8;i++)beam(m,q,[-1.4+i*.4,1.26,-.52],[-1.4+i*.4+q.in(-.03,.03),1.10,.56],.42,.035,{kind:'grey',dark:q.in(.6,.9),moss:.3});return {body:m};},bake:small},
  // A persimmon in winter: bare, but for the fruit left for the magpies.
  'winter-persimmon':{make(){const m=new Model(),fruit=new Model(),q=rng(6421),tips=[];
    const limb=(a,dir,len,r,depth)=>{const b=add(a,dir,len*.55),bend=[q.in(-.22,.22)*len,q.in(.02,.18)*len,q.in(-.22,.22)*len],c=add(add(a,dir,len),bend);pole(m,q,[a,add(b,[bend[0]*.2,0,bend[2]*.2]),c],r,r*.58,{sides:depth?5:9,step:.35,knots:.22,kind:'grey',dark:.56});
      if(depth>=3||r<.02){tips.push(c);return;}const n=depth?2+(q()<.5):4;for(let i=0;i<n;i++){const t=i/n*TAU+q.in(-.5,.5),up=q.in(.15,.75),k=Math.hypot(1,up);limb(depth&&i===0?c:add(a,add(dir,bend,.4/len),len*q.in(.62,.98)),[Math.cos(t)/k,up/k,Math.sin(t)/k],len*q.in(.55,.78),r*q.in(.48,.62),depth+1);}};
    limb([0,-.15,0],[.10,.98,.05],2.0,.19,0);
    for(const [i,t] of tips.entries())if(i%2===0)for(let k=0;k<1+(q()<.4);k++)lathe(fruit,'A2_ceramic',add(t,[q.in(-.09,.09),-.12-k*.12,q.in(-.09,.09)]),[[.001,0],[.05,.012],[.068,.045],[.055,.082],[.001,.095]],{sides:7,uv:(u,j)=>[u*.4,.1+j*.03],tint:()=>[1.0,.30,.07]});
    return {body:m,fruit};},bake:{...small,skip:/none/}},
  // A small mill over a race: the wheel at +X, the hut a roof on four posts, a stone that turned.
  'water-mill':{make(){const m=new Model(),wheel=new Model(),q=rng(6441);
    for(const x of [-1.7,.7])for(const z of [-1.2,1.2]){block(m,q,[x,.02,z],[.24,.16,.24],{chips:4,moss:.3});pole(m,q,[[x,.12,z],[x,2.25,z]],.11,.10,{dark:.85});}
    for(const z of [-1.2,1.2])beam(m,q,[-2.0,2.28,z],[1.0,2.28,z],.16,.16);for(const x of [-1.7,-.5,.7])beam(m,q,[x,2.40,-1.4],[x,2.40,1.4],.13,.13);
    for(const x of [-1.7,.7])for(let i=0;i<7;i++)beam(m,q,[x,.42+i*.27,-1.15],[x,.42+i*.27,x>0?-.35:1.15],.25,.05,{up:[1,0,0],dark:q.in(.55,.9),kind:'grey'});for(let i=0;i<7;i++)beam(m,q,[-1.65,.42+i*.27,-1.22],[.65,.42+i*.27,-1.22],.25,.05,{up:[0,0,1],dark:q.in(.55,.9),kind:'grey'});
    beam(m,q,[-2.1,3.42,0],[1.1,3.42,0],.13,.13);for(const s of [-1,1])for(let i=0;i<10;i++){const x=-2.15+i*.36;pole(m,q,[[x,3.44,0],[x,2.86,s*.95],[x+q.in(-.03,.03),2.12,s*1.75]],.22,.17,{name:'A2_straw',warm:.84,sides:7,dark:q.in(.62,.92),knots:.1});}
    pole(m,q,[[-2.2,3.60,0],[1.15,3.60,0]],.17,.17,{name:'A2_straw',warm:.84,sides:8,dark:.7});
    lathe(m,'A2_stone',[-.6,.02,.2],[[.62,0],[.64,.34],[.56,.40],[.18,.34],[.001,.33]],{sides:18,uv:(u,i)=>[u*3,i*.15],tint:()=>[.8,.8,.78]});pole(m,q,[[-.6,.35,.2],[-.6,2.5,.2]],.09,.08,{dark:.8});
    pole(m,q,[[-.9,1.25,0],[2.0,1.25,0]],.13,.12,{dark:.7});for(const z of [-.8,.8]){pole(m,q,[[1.95,-.9,z],[1.95,1.25,z*.12]],.10,.09,{dark:.7});}
    for(const x of [1.12,1.70]){hoop(wheel,q,[x,1.25,0],[1,0,0],1.42,.07,.20,{sides:28,name:'wood',dark:.7});for(let i=0;i<8;i++){const a=i/8*TAU;beam(wheel,q,[x,1.25,0],[x,1.25+Math.sin(a)*1.4,Math.cos(a)*1.4],.09,.06,{up:[1,0,0],dark:.7});}}
    for(let i=0;i<20;i++){const a=i/20*TAU,c=[1.41,1.25+Math.sin(a)*1.40,Math.cos(a)*1.40];beam(wheel,q,add(c,[-.33,0,0]),add(c,[.33,0,0]),.30,.035,{up:[0,Math.cos(a),-Math.sin(a)],dark:q.in(.5,.85),kind:'grey',moss:.3});}
    beam(m,q,[1.41,2.86,-3.4],[1.41,2.76,-.35],.44,.05,{kind:'grey',dark:.6});for(const s of [-.22,.22])beam(m,q,[1.41+s,2.98,-3.4],[1.41+s,2.88,-.35],.05,.24,{kind:'grey',dark:.6});for(const z of [-3.2,-1.5])for(const s of [-.3,.3])pole(m,q,[[1.41+s*1.7,-.9,z],[1.41+s*.6,2.82,z]],.06,.05,{dark:.7});
    return {body:m,wheel:{model:wheel,at:[1.41,1.25,0]}};},bake:small},
  // A line between two forked poles, and what was left on it.
  'wash-line':{make(){const m=new Model(),cloth=new Model(),q=rng(6461),L=2.1,hang=x=>1.72-.16*(1-(x/L)**2);
    for(const x of [-L,L]){pole(m,q,[[x*1.05,-.1,.05],[x,1.75,0]],.045,.035,{dark:.8});pole(m,q,[[x,1.55,0],[x*1.04,1.92,.05]],.025,.02,{dark:.8});}
    cord(m,q,range(9,i=>{const x=lerp(-L,L,i/8);return [x,hang(x),0];}),.012);
    for(const [x,w,h,c,s] of [[-1.25,.95,.92,[.86,.85,.80],1],[.05,.62,.70,[.50,.56,.62],2],[1.12,1.0,1.02,[.80,.78,.72],3]])for(const side of [-1,1])sheet(cloth,(u,v)=>{const X=x+(u-.5)*w,k=side>0?h:h*.45;return [X+.03*Math.sin(v*4+s),hang(X)+.02-v*k,side*(.02+.03*v)+.045*Math.sin(u*9+s)*v];},{nu:9,nv:5,tint:(u,v)=>{const g=.86+.24*noise(u*4+s,v*5,1);return c.map(k=>k*g);},flip:side<0});
    return {body:m,cloth};},bake:small},
  // Where somebody sleeps who will be here a while: poles, straw, a mat, a fire outside.
  'straw-hut':{make(){const m=new Model(),q=rng(6481);for(const x of [-1.5,1.5]){pole(m,q,[[x,-.1,.85],[x*.96,1.95,.1]],.06,.05,{dark:.8});pole(m,q,[[x,-.1,-1.3],[x*.96,2.0,.12]],.06,.05,{dark:.8});}
    pole(m,q,[[-1.75,1.92,.1],[1.75,1.92,.1]],.06,.055,{dark:.8});for(let r=0;r<3;r++)for(let i=0;i<13;i++){const x=-1.75+i*.292,t0=r/3,t1=Math.min(1,t0+.46),P=t=>[x+q.in(-.03,.03),lerp(.02,1.98,t)+.10*(r+1)*.35,lerp(-1.45,.12,t)];pole(m,q,[P(t0),P((t0+t1)/2),P(t1)],.17,.12,{name:'A2_straw',warm:.84,sides:6,step:.6,dark:q.in(.60,.95),knots:.1});}
    pole(m,q,[[-1.85,2.12,.1],[1.85,2.12,.1]],.13,.13,{name:'A2_straw',warm:.84,sides:7,dark:.7});sheet(m,(u,v)=>[lerp(-1.1,1.0,u),.05+.02*noise(u*5,v*5,1),lerp(.35,-.75,v)],{name:'A2_straw',scale:[2,1],tint:()=>[.72,.70,.62],flip:false});
    jar(m,q,[1.15,0,-.25],.46);block(m,q,[-1.25,.14,.5],[.24,.16,.2],{chips:4});return {body:m};},bake:small},
  // Older than the town and its walls: one great stone laid on two.
  'dolmen':{make(){const m=new Model(),q=rng(6521);
    for(const x of [-1.0,1.05])block(m,q,[x,.72,.05],[.24,.92,1.15],{yaw:q.in(-.05,.05),roll:x>0?-.05:.06,chips:9,rough:.07,moss:.4,dark:.92});
    block(m,q,[.05,.62,-1.0],[.80,.62,.16],{chips:7,rough:.06,moss:.4,dark:.85});
    block(m,q,[.05,1.98,.05],[2.15,.42,1.75],{yaw:.12,pitch:.045,roll:-.035,chips:14,rough:.07,bevel:.2,n:[5,2,5],moss:.5,dark:.96});
    for(const [x,z,r] of [[-2.2,1.2,.34],[2.4,-.7,.28],[1.9,1.6,.22]])block(m,q,[x,r*.4,z],[r*1.2,r*.7,r],{yaw:q()*6,chips:6,rough:.08,moss:.5});return {body:m};},bake:small},
  // A trough cut from one stone, water to its lip, a split bamboo that brings it.
  trough:{make(){const m=new Model(),q=rng(6321);for(const z of [-.27,.27])block(m,q,[0,.24,z],[.74,.27,.09],{chips:5,bevel:.3,rough:.04,moss:.5,dark:.8});for(const x of [-.66,.66])block(m,q,[x,.24,0],[.09,.27,.2],{chips:4,bevel:.3,moss:.5,dark:.8});
    block(m,q,[0,.24,0],[.6,.19,.2],{moss:0,dark:.06,chips:0,wet:1});pole(m,q,[[-.15,.72,-1.3],[-.05,.62,-.1]],.05,.045,{kind:'grey',warm:.9});for(const s of [-1,1])pole(m,q,[[-.15+s*.16,-.1,-.62],[-.10-s*.05,.78,-.60]],.025,.02,{dark:.8});
    for(let i=0;i<4;i++)boulder(m,6330+i,[q.in(-.9,.9),.02,.52+q.in(0,.2)],[.2,.09,.15],{level:1,moss:.6});return {body:m};},bake:small},
};
export default props;
