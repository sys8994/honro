// 18장 · 묵종. The bell was cast in this room, and has never left it. South of it lies the pit it was
// poured in; the floor is still hollow where it was dragged to its seat. North of it the rock was cut into
// benches for those who were next. Above them, behind the pillars, is the ledge of the one who counted.
// The road keeps to the wall and comes down by the east, over pans no water has filled for years.
import {chapter,form} from '../act2-kit/kit.mjs';
import {floorLevel} from '../act2-kit/vault.mjs';
import {blockwork} from '../landform/landform.mjs';
import {flowstone} from '../landform/relief.mjs';
const {smooth,lerp,fbm,noise,clamp}=form;

const bell=[60,58],pit=[67,89.4];

// One to a cord, and the road held above them. The floor fills when the drum turns.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:18,title:'묵종',size:[120,118],play:[9,14,111,104],cave:true,campaign:{behaviors:{
  'cord-ghost':keep('cord-west-at',7),'cord-ghost-b':keep('cord-west-at',7),'gallery-warden':keep('cord-north-at',8),'gallery-lantern':keep('cord-north-at',9),
  'east-mourner':keep('cord-east-at',9),'east-warden':keep('cord-east-at',9),'gallery-shade':wait(14,'hunt','gallery'),'gallery-shade-b':wait(14,'hunt','gallery'),
  'seat-shade':wait(12,'hunt','seat'),'seat-shade-b':wait(12,'hunt','seat')}}});

k.grain({broken:.5});
// Posts of dripstone from floor to roof, older than anything people brought in here.
const posts=[[53.4,40.6,1.1],[55.6,35.4,1.5],[64.4,33,1.4],[69.6,36.6,1.1],[71.8,41.8,1.4]],rail=[[45,21.5,.8],[51.6,20.9,.7],[57,19.9,.9]],door=[[86.8,29,1.1],[24.4,61.6,1],[14.4,66.2,.9]];
k.cave('hall',{floor:0,wall:34,shape:[[60,58,38],{line:[[20,66,12],[22,46,12]]},{line:[[92,50,14],[90,74,14]]},{line:[[49.6,90,3.4],[48.6,94.6,2.6],[47,98.4,5]]},{line:[[96,35,3.4],[100,31,3.2],[104.8,27.4,6.8]]},[26.6,95,3.6]],soft:6,
  roof:{neck:4.8,hall:8.6,domes:[[47,98.2,5,6.6],[104.6,26.6,5.6,11],[88,84,10,12]],skylights:[{at:[44,79],r:2.7,long:1.5},{at:[105.4,25],r:1.5,long:2.6}],columns:[...posts,...rail,...door],
    press:[{line:[[66,25],[72,26.6],[78,29]],half:2.6,clear:4.8},{line:[[20,52],[23,44]],half:3,clear:5},{line:[[30,80],[36,84]],half:2.6,clear:4.8},{line:[[95,34.4],[99,31]],half:2,clear:3.6},{line:[[16.4,80],[25.4,91.6]],half:1.8,clear:3.8},{line:[[31,98.4],[39.6,98.4]],half:1.8,clear:3.4}],teeth:40,pillars:2}});
// One vault over the bell and everything that looks at it: from the way in, from the benches, from the ledge above. The kit
// measures a roof from the floor below it; here the height is given in the open and taken back to that.
k.lay(k=>{const c=k.plan.caves[0],{level}=floorLevel(c,k.land,k.plan,[4,4,116,114]),put=(x,y,z,r=5.6)=>c.roof.domes.push([x,y,r,z+(noise(x*.11,y*.11,5)-.5)*2-level(x,y)]);
  for(let y=16;y<92;y+=3.6)for(let x=16;x<92;x+=3.6){const d=Math.hypot(x-60,y-58);
    if(d<27)put(x,y,21.8-.0042*d*d);else if(x>22&&x<66&&y<42)put(x,y,20.6);else if(x<40&&Math.abs(y-lerp(67,62,(x-18)/20))<5.5)put(x,y,18.6);}});

// In at the west wall, over the north, down by the east.
k.shelf('entry',[19,68,12],{shape:[[19,68,4.6],{line:[[20,67.4,3.6],[24.6,66.4,2.6]]}],lip:1.6});
k.trail('gallery',[[12,75,12.6],[19,68,12],[19.6,56,11.4],[24,43,10.4],[33.6,32.6,9.2],[47,26,8],[61,24.4,6.8],[75,27.4,5.6],[84,31.6,4.7],[91.6,37,3.7],[95.8,44,2.3],[96.4,52,1],[93.6,60,.2],[87,66,0]],{half:2.2,shoulder:1.4});
k.shelf('north-turn',[60,26,6.8],{shape:[[60,25,3.8],[60,27.8,2.4]],lip:1}).shelf('west-turn',[25,42.4,10.3],{r:4.2,lip:1.6});
// The ledge above the road: up behind the west turn, along behind the pillars, and down again in the north east.
k.trail('upper-way',[[23.4,41,10.4],[19.4,34.6,12.2],[22,27.6,14],[28.4,22.6,15],[36,20.2,15.2],[46,18.3,15.1],[52,17.8,15],[57.4,17.3,14.8],[65,17.2,12.6],[72.4,18.4,10],[79,21.6,7.4],[82.8,26,5.6],[83.6,31,4.7]],{half:1.4,shoulder:1.1});
k.shelf('eyrie',[36,22,15.2],{shape:[[35.6,22.2,3.4],[38.4,23.2,2.6]],lip:1.2}).shelf('colonnade',[50,19.6,15],{shape:[{line:[[42,20.6,2],[50,19.8,2.2],[57,18.8,2.2]]}],lip:1.1});
// Straight down, for people in a hurry.
k.trail('steps',[[20,70,12],[25.6,77.4,9],[32.6,82.6,5.6],[39,83,2]],{half:1.8,shoulder:1.4,paved:true});
k.shelf('light-ledge',[41,81.6,1.9],{shape:[{line:[[38.6,82.6,3.6],[43.4,80.4,3.6]]}],lip:1.7});
k.trail('steps-foot',[[44.4,79.6,1.9],[48.4,76.6,.7],[51.6,73.6,0],[55,70.6,0]],{half:1.9,shoulder:1.8,paved:true});
// The third way out of the first ledge: a crack that draws air. Halfway down it is a wall somebody has worn.
k.trail('slot',[[15.4,74,12.2],[15.8,80,11],[19.8,86.2,8.7],[24.6,91.4,6.2],[28.6,96.6,3.6],[34.4,100,1],[40.4,98,-.6],[44.2,96.2,-.9]],{half:1.15,shoulder:.8});
k.shelf('knock-room',[25.4,94.8,4.8],{shape:[[25.2,94.8,2.6],[27,95,2]],lip:.9});
k.trail('low-way',[[48.4,78,.6],[50.4,84,.1],[49.6,90,-.4],[48.4,94.4,-.8]],{half:1.3,shoulder:1.6}).shelf('low-room',[47,98,-.9],{r:4,lip:1.2});

k.shelf('floor',[60,60,0],{shape:[[60,60,17.4]],lip:2.2});
k.trail('village-way',[[84,67,0],[92,70,0],[99,75,-1.4],[108,82,-4]],{half:1.8,shoulder:1,outside:true});
k.shelf('east-floor',[84,67,0],{shape:[{line:[[78,66,5],[88,68,5]]}],lip:2.4});
// Where the water used to come in. It can still be heard.
k.trail('spring-way',[[92.4,37.4,3.6],[95.6,33.8,4.3],[98.8,30.2,5],[102,27,5.5]],{half:1.2,shoulder:.9}).shelf('spring-room',[103,26,5.5],{r:3.4,lip:1.1});

// From the bell to the pit it came out of, and round the pit both ways.
k.trail('drag',[[62.2,68.4,-.3],[64,73.4,-.9],[65.8,79.4,-1.4],[66.9,85.4,-2.4]],{half:2,shoulder:.7});
k.shelf('pit-rim',[67,89.4,.4],{r:8.6,lip:2});
k.trail('pit-west',[[50.2,85,.1],[55,87.4,.6],[59.6,88.6,.4]],{half:1.4,shoulder:1.4}).trail('pit-east',[[74.6,87,.4],[78.4,86.4,.6],[82,88.6,1.6],[86.6,91,2.9],[92.4,90,4.1],[96.4,86.4,4],[96.6,81.6,2.4],[93.8,77,.6],[90.6,72.4,-.1]],{half:1.35,shoulder:1.2});
k.shelf('blocks-top',[93.4,89,4.1],{r:3,lip:1.3});

// Black water lies under the gallery where the first builders cut their stone.
k.chasm('cut-west',{shape:[{line:[[33,66,3.4],[31.6,54,4.2],[37,42,4],[45,35.6,2.8]]}],fall:26,run:3.2,rough:1.2,soft:2});
k.chasm('cut-east',{shape:[{line:[[75.4,36.6,2.2],[79.4,41.4,2.6]]}],fall:26,run:3,rough:1,soft:2});
k.shelf('stub',[36,49.6,3.4],{r:3.8,lip:1.4});
k.trail('to-stub',[[43.6,67,0],[39.8,63.2,1],[38.4,58,2.5],[37.6,53.4,3.4],[36.4,49.6,3.4]],{half:1.5,shoulder:1.3});
k.trail('benches-up',[[69.4,33.6,4.2],[74.6,31.4,4.7],[80,30.2,5.1]],{half:1.2,shoulder:1});

// Roof that came down in the south east, split along its joints as it lies.
const lie=(x,y)=>4.4*smooth((x-76)*.62+(y-79)*.8,0,19)-3.4*smooth(x,95,103),blocks=blockwork(lie,{rise:1.3,size:[4.8,3.3],yaw:-28,settle:.5,cleft:1.7,open:.8,soft:1.6,seed:18});
k.field((z,{nx,ny,X,Y,way})=>{for(let q=0;q<z.length;q++){const x=X(q%nx),y=Y((q/nx)|0);if(x<74||y<74||x>106||y>100)continue;
  const w=smooth(x,75.6,79)*smooth((x-76)*.5+y,80,84)*(1-smooth(Math.hypot(x-60,y-58),42,46))*smooth(way[q],.1,1);if(w>0)z[q]=lerp(z[q],blocks(x,y,z[q]),w);}});

// The benches. Four of them, each a knee's breadth above the last, facing the bell. Two ways up are worn hollow.
const bench=[[17.6,1.05],[20.4,2.1],[23,3.15],[25.4,4.2]];
k.touch((x,y,z,{way,deep})=>{const dx=x-60,dy=y-58,r=Math.hypot(dx,dy)+0,a=Math.atan2(dy,dx)*180/Math.PI;if(r<15||r>31||a>-50||a<-128)return z;
  const w=smooth(a,-126,-119)*(1-smooth(a,-58,-53))*smooth(r,15.4,16.6)*(1-smooth(r,28.4,30.2))*smooth(way,.05,.7)*smooth(deep,.4,1.8);if(w<=0)return z;
  let n=0;for(const [at,h] of bench)n=lerp(n,h,smooth(r,at+.1,at+.6));
  const worn=Math.max(...[-92,-73].map(m=>1-smooth(Math.abs(a-m)*r*Math.PI/180,.8,1.7)));
  n=lerp(n,4.2*clamp((r-16.6)/10),worn);
  return lerp(z,n+(fbm(x*.4,y*.4,2,63)-.5)*.12,w);});

// The ground under what was dragged: a trough as wide as the bell, from its seat to the pit.
const pull=form.curve([[62,67.4,.35],[63.2,71,.7],[64.6,76,.95],[65.9,80,1.25],[66.7,84.4,2.2],[66.9,86,2.4]],.5);
k.touch((x,y,z)=>{if(y<65||y>87||x<56||x>72)return z;const q=form.nearest(pull,x,y);return Math.min(z,lerp(-q.row[2]+(q.d/2.6)**2*.2,z,smooth(q.d,2.3,3)));});

// The wall he wore: it stands up straight, and is no thicker than an arm where the passage runs behind it.
k.touch((x,y,z)=>{if(x>27||y<92.6||y>102)return z;const d=Math.hypot(x-25.4,(y-95)*.9);return Math.max(z,lerp(z,10.4+(fbm(x*.4,y*.4,2,83)-.5)*2,smooth(d,2.9,3.7)*smooth(x,26,24.6)*smooth(y,92.8,93.8)));});

// The pit: three rings let into the floor, a channel as wide as the bronze was thick, and the core it was poured round, broken off.
k.touch((x,y,z,{way})=>{const dx=x-pit[0],dy=y-pit[1],r=Math.hypot(dx,dy);if(r>8.8)return z;
  const w=1-smooth(r,7.4,8.4),gate=Math.max(1-smooth(Math.abs(dx+.3),1.7,2.5),0)*(dy<0?1:0);
  let n=.4;for(const [at,h] of [[7,-.35],[5.9,-1.2],[4.9,-2.4]])n=lerp(h,n,smooth(r,at-.35,at+.35));
  const core=(1-smooth(r+(noise(x*.9,y*.9,7)-.5)*.5,2.3,2.9))*(1.25+(noise(x*.7+3,y*.7,9)-.5)*.7);
  return lerp(z,lerp(n,Math.min(z,n),gate)+core,w*(gate&&r>5?1-gate:1));});

// White stone the same water left: under the west ledge, and down the north east in pans, dry to the floor.
const white=flowstone({line:[[23.4,60.6,2],[27,59.6,2.8],[31,58.4,3.4]],rise:3.6,lobe:1.5,spread:.8,seed:14,keep:.4}),low=flowstone({line:[[33.4,75.4,1.6],[36.6,72.4,2.2],[38.8,69,2.6]],rise:2,lobe:1.1,spread:.6,seed:22,keep:.4});
k.field((z,{nx,ny,X,Y,way})=>{for(let q=0;q<z.length;q++){const x=X(q%nx),y=Y((q/nx)|0);if(x>18&&x<44&&y>50&&y<80)z[q]=low(x,y,white(x,y,z[q],{way:way[q]}),{way:way[q]});}});
const pans=[[89.4,42,2.9,2.3,-20,2.9],[84.6,42.4,2.7,2.3,10,2.45],[90.6,47,2.7,2.5,15,2.1],[85.4,47.2,2.9,2.4,-15,1.7],[80.6,45.6,2.3,2.4,20,1.35],[90.6,52.2,2.6,2.6,0,1.2],[85.2,52.2,3,2.5,-10,.85],[80.8,51.2,2.3,2.6,10,.55],[88.6,57.2,3.2,2.3,-16,.5],[83,57,2.9,2.4,8,.15]].map(([x,y,a,b,turn,level])=>({x,y,a,b,c:Math.cos(turn*Math.PI/180),s:Math.sin(turn*Math.PI/180),r:Math.sqrt(a*b),level}));
const near=(p,x,y)=>{const u=(x-p.x)*p.c+(y-p.y)*p.s,v=(y-p.y)*p.c-(x-p.x)*p.s;return (Math.hypot(u/p.a,v/p.b)-1)*p.r;};
const panAt=(x,y,z)=>{const wx=x+(fbm(x*.34,y*.34,2,201)-.5)*2.6,wy=y+(fbm(x*.34+7,y*.34,2,203)-.5)*2.6;let a,b,da=99,db=99;
  for(const p of pans){const d=near(p,wx,wy);if(d<da){b=a;db=da;a=p;da=d;}else if(d<db){b=p;db=d;}}
  if(da>2.2)return z;const floor=a.level-.30,top=a.level+.09;if(da>.55)return lerp(top,z,smooth(da,1.05,2.2));
  const t=(db-da)/2,between=db<2.2;if(between&&b.level>a.level)return lerp(b.level+.09,lerp(top,floor,smooth(-da,-.4,.9)),smooth(t,.05,1.3));
  return lerp(top,floor,smooth(Math.min(-da+.3,between?t:9),.7,1.7));};
k.touch((x,y,z,{way})=>x>74&&x<98&&y>36&&y<63?lerp(z,panAt(x,y,z),smooth(way,.05,.9)):z);

k.calm([60,58,9],[60,68,9],[86,67,5],[36,22,3],[67,89.4,8],[36,49.6,4]);
k.paint((x,y,q,m)=>{if(m==='rock-wet')return m;const r=Math.hypot(x-60,y-58);
  if(r<7.4+q.noise*1.6)return 'slate-weathered';
  return 'cave-sediment';});

// One post did not hold. It lies as it fell, in drums, its broken foot standing behind it.
k.rock(h=>{const parts=[],cm=v=>Math.round(v*100),drum=(A,B,r0,r1,seed,sunk=.7)=>{
    const d=[B[0]-A[0],B[1]-A[1],(B[2]??0)-(A[2]??0)],l=Math.hypot(...d),w=d.map(v=>v/l),up=Math.abs(w[2])>.8?[1,0,0]:[0,0,1],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    let p=cross(up,w);const n=Math.hypot(...p);p=p.map(v=>v/n);const q=cross(w,p),count=20,ring=13,points=[];
    for(let i=0;i<count;i++)for(let k=0;k<ring;k++){const a=i/count*6.2832,end=k===0||k===ring-1,t=clamp((k-1)/(ring-3)),r=end?0:lerp(r0,r1,t)*(.93+.045*Math.cos(a*4+seed)+.06*Math.sin(t*l*4.4+seed)+.26*(noise(Math.cos(a)*1.6+seed,Math.sin(a)*1.6+t*l*.5,seed)-.5))*(k===1||k===ring-2?.9:1);
      const s=(end?t*l:lerp(0,l,t)+(k===1?-1:k===ring-2?1:0)*(noise(Math.cos(a)*1.3+seed*3,Math.sin(a)*1.3+k,seed)-.35)*.8);
      for(let m=0;m<3;m++)points.push(cm(A[m]+w[m]*s+(p[m]*Math.cos(a)+q[m]*Math.sin(a))*r));}
    parts.push({ring,count,wrap:true,points});};
  const lay=(a,b,r0,r1,seed)=>drum([...a,h(...a)+r0*.62],[...b,h(...b)+r1*.62],r0,r1,seed);
  drum([91.2,85.2,h(91.2,85.2)-1],[91,84.9,h(91.2,85.2)+2.1],2.5,2.1,3);
  lay([88,84.2],[83.8,82],2,1.85,5);lay([82,81.6],[78.6,79.4],1.75,1.6,8);lay([76.4,78.9],[73.6,77.9],1.45,1.3,11);
  // The feet of those that still stand, swollen by what has run down them.
  for(const [i,[x,y,q]] of [...posts,...rail,...door].entries()){const g=h(x,y);drum([x,y,g-1.2],[x+.1,y,g+2.2+q],q*1.5,q*1.02,20+i);}
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const {points:v} of parts)for(let i=0;i<v.length;i++){lo[i%3]=Math.min(lo[i%3],v[i]/100);hi[i%3]=Math.max(hi[i%3],v[i]/100);}
  const r2=v=>Math.round(v*100)/100;
  return [{version:1,id:'posts',step:.5,embed:true,ops:[],domain:[lo.map(v=>r2(v-1)),hi.map(v=>r2(v+1))],base:{shape:'skin',center:lo.map((v,i)=>r2((v+hi[i])/2)),half:hi.map((v,i)=>r2((v-lo[i])/2)),parts},visualMaterial:'limestone-dry'}];});

k.work('seat',bell,0,{seat:['act2-bell-seat'],frame:['act2-bell-frame'],'frame-axle':['act2-bell-axle'],'frame-ropes':['act2-bell-ropes'],wedge:['act2-bell-wedge',{flag:'bell',is:false}],
  bell:['act2-mukjong',{flag:'bell',is:false},{lift:1.15}],'bell-high':['act2-mukjong',{flag:'bell',is:'raised'},{lift:4.15}]},{face:[60,90]});
k.bend('mukjong',bell,{r:15,z:[0,14],pull:46,vanish:{skill:'A01',r:6.6,z:[.6,12.4]}});

k.prop('cord-west','act2-knot',[36.6,50,3.4],{face:[60,58],pad:false}).prop('cord-east','act2-knot',[81.6,62],{face:[60,58]}).prop('cord-north','act2-knot',[60,28,6.8],{face:[60,58],pad:false});
k.prop('signal-post','act2-prop-post',[71.8,68.6],{yaw:20}).prop('tools','act2-tools',[79.6,70.4],{yaw:-30});
k.prop('lamp-bell-a','act2-lantern-post',[51.4,66.6]).prop('lamp-bell-b','act2-lantern-post',[70.6,64.4]).prop('lamp-entry','act2-lantern-post',[21.6,64.6,12]).prop('lamp-west','act2-lantern-post',[28,40]).prop('lamp-north','act2-lantern-post',[56.8,27]).prop('lamp-east','act2-lantern-post',[98.6,49.4]).prop('lamp-floor','act2-lantern-post',[72.4,71.6]).prop('lamp-steps','act2-lantern-post',[37.8,79.4]).prop('lamp-ledge','act2-lantern-post',[52.6,75]);

k.prop('rack-a','act2-bell-rack',[46.4,100.2,-.9],{face:[47.6,95],pad:false}).prop('rack-b','act2-bell-rack',[44.8,98.6,-.9],{face:[48,97.6],pad:false}).prop('rack-lamp','act2-sent-lamp',[48.8,99.4,-.9],{yaw:30,scale:1.3,pad:false});

// What was not melted.
k.lay(k=>{const on=(id,asset,x,y,o={})=>k.prop(id,asset,[x,y],{pad:false,airborne:true,z:k.ground(x,y)+.05,...o});
  on('jars','act2-jars',75.4,91.2,{yaw:40});on('cast-plate-a','act2-old-plate',58.9,91.4,{yaw:70});on('cast-plate-b','act2-old-plate',60.4,94.6,{yaw:20,scale:.8});on('cast-tools','act2-tools',74.2,84.4,{yaw:-60});on('cast-offcuts','act2-cut-offcuts',70.6,95.8,{yaw:10,scale:.8});
  // The benches were cut to a line, a stone's length at a time.
  for(const [i,[at]] of bench.entries())for(const [j,[a,wide]] of [[-106.5,1],[-82.5,.48],[-58.5,1]].entries()){const t=a*Math.PI/180,x=60+Math.cos(t)*(at-.1),y=58+Math.sin(t)*(at-.1),over=k.ground(60+Math.cos(t)*(at+1.6),58+Math.sin(t)*(at+1.6));if(over<(i+1)*1.05-.35)continue;
    k.prop(`bench-${i}-${j}`,'act2-cut-face',[x,y],{face:bell,axes:[at*.0465*wide,.9,.352],pad:false,airborne:true,floor:true,z:i*1.05+.03});}
  // What was left on the benches, and the one lamp that was not blown out.
  on('wait-bowls','act2-set-table',54.2,31,{yaw:20});on('wait-lamp','act2-sent-lamp',58.6,42.2,{yaw:50,scale:1.4});
  for(const [i,[x,y,yaw]] of [[61.6,42.6,10],[61.95,42.7,-6],[62.5,42.55,24],[62.8,42.7,8],[63.5,42.8,-30],[63.75,43.05,12],[66.4,36.5,80],[56.4,43.2,-15],[56.75,43.15,4]].entries())on('shoe-'+i,'act2-straw-shoe',x,y,{yaw,scale:1.35});
  // Threes. The ledge is where he slept, and where he kept count.
  on('keeper-bed','act2-hideaway',33.6,20.6,{yaw:12});on('keeper-lamp','act2-sent-lamp',35.6,19.9,{yaw:-20,scale:1.4});
  for(let r=0;r<7;r++)for(let c=0;c<3;c++)if(r<6||c<1)on(`count-${r}-${c}`,'act2-tally-one',37.4+r*1.0,18.7-r*.1+c*.78-(c===1?.05:0),{yaw:r*50+c*97,scale:1.25-.05*((r*2+c)%4)});
  on('slot-lamp','act2-sent-lamp',16.7,79.6,{yaw:10,scale:1.3});on('knock-lamp','act2-sent-lamp',23.4,94.2,{yaw:30,scale:1.4});on('knock-bowl','act2-offerings',24.2,96.4,{yaw:60});
  [[62.6,69.6,8],[63.5,71.9,16],[63.9,73.6,10],[64.9,77,20],[65.6,79.4,-12],[69.6,80.6,70]].forEach(([x,y,yaw],i)=>on('roller-'+i,'cut-log',x,y,{yaw,scale:1.25}));});
k.prop('lamp-pit','act2-lantern-post',[60.6,83.8]).prop('lamp-eyrie','act2-lantern-post',[33.4,22.6,15.2]).prop('lamp-blocks','act2-sent-lamp',[94.8,90.6],{scale:1.5,pad:false});
k.cavern({density:.6,of:{'cave-stalagmite':60,'cave-fallen-rock':16}});

k.anchors({start:[20.4,69,12],signal:[70.4,66.8],'bell-gap':[60,65.6],'safe-ledge':[41.4,81.2,1.9],chock:[61.8,65.4],'npc-yuheon':[57,68],stands:[58,67.2],'npc-trapped-a':[59,65.6],'npc-trapped-b':[60.4,66.4],'npc-trapped-c':[61.6,65.4],
  'trace-pots':[56,65.4],'trace-inside':[64,65.6],exit:'safe-ledge','cord-west-at':[38.6,50.8,3.4],'cord-east-at':[80,63],'cord-north-at':[60,26,6.8],skylight:[41.4,81,1.9],rack:[47.2,97.6],
  'trace-count':[38.8,21.4,15.2],'trace-knock':[25.6,94.8,4.8],'trace-cast':[59.4,86.4,.4],'trace-water':[102.8,26.4,5.5],blocks:[93.2,88.8,4.1],benches:[59.2,31.4,4.2]});
k.actor('npc-yuheon','npc-yuheon',{kind:'keeper',level:16,role:'X1',look:[42,82]});
k.actor('npc-trapped-a','npc-trapped-a',{kind:'npc',role:'trapped-a'}).actor('npc-trapped-b','npc-trapped-b',{kind:'npc',role:'trapped-b'}).actor('npc-trapped-c','npc-trapped-c',{kind:'npc',role:'trapped-c'});
k.actor('gallery-shade',[30.6,35.4],{kind:'shade',level:14,role:'A1',look:[20,60]}).actor('gallery-warden',[62.6,24.4,6.8],{kind:'warden',level:14,role:'A1',look:[40,28]});
k.actor('floor-picks',[69,72.4],{kind:'picks',level:14,role:'B1',look:[50,76]}).actor('floor-muyeo',[50.6,61],{kind:'muyeo',level:14,role:'B1',look:[46,78]});
k.actor('east-mourner',[84,64],{kind:'mourner',level:14,role:'C1',look:[70,68]});
k.actor('gallery-shade-b',[33.4,32.8,9.2],{kind:'shade',level:14,role:'A1',look:[22,58]}).actor('gallery-lantern',[66.4,25,6.4],{kind:'lantern',level:14,role:'A2',look:[48,27]}).actor('cord-ghost',[37.4,51.6,3.4],{kind:'ghost',level:14,role:'B2',look:[40,62]}).actor('cord-ghost-b',[35.2,51.4,3.4],{kind:'ghost',level:14,role:'B2',look:[40,64]});
k.actor('floor-picks-b',[68.6,74],{kind:'picks',level:14,role:'B1',look:[50,77]}).actor('seat-shade',[53.6,71],{kind:'shade',level:14,role:'B3',look:[46,78]}).actor('seat-shade-b',[57.4,73.4],{kind:'shade',level:14,role:'B3',look:[46,79]}).actor('east-warden',[82.4,65.8],{kind:'warden',level:14,role:'C1',look:[70,68]}).actor('east-lantern',[87.6,61.6],{kind:'lantern',level:14,role:'C1',look:[72,66]});
k.spawn('crew/2',[90.4,67.4],{kind:'lantern',level:14,role:'S1'}).spawn('crew/3',[86.6,66.6],{kind:'picks',level:14,role:'S1'}).spawn('echo-a/2',[74.4,56],{kind:'resonance',level:14,role:'S2'}).spawn('echo-b/2',[70.4,48.4],{kind:'resonance',level:14,role:'S3'});
k.spawn('crew/0',[88,69],{kind:'picks',level:14,role:'S1'}).spawn('crew/1',[84.6,71],{kind:'geuseundae',level:14,role:'S1'});
k.spawn('echo-a/0',[50.6,54],{kind:'resonance',level:14,role:'S2'}).spawn('echo-a/1',[70,53],{kind:'resonance',level:14,role:'S2'});
k.spawn('echo-b/0',[52,69.6],{kind:'resonance',level:14,role:'S3'}).spawn('echo-b/1',[74,60],{kind:'resonance',level:14,role:'S3'});
k.rest([14,110,8],{name:'벽 뒤의 통로',size:6});
k.walk('start','safe-ledge','signal').walk('start','cord-north-at','cord-east-at','signal').walk('signal','cord-west-at').walk('bell-gap','safe-ledge').walk('safe-ledge','rack').walk('start','trace-knock','rack','trace-cast','blocks','signal').walk('start','trace-count','cord-north-at').walk('signal','benches','cord-north-at','trace-water');
await k.build();
