// 13장 · 매달린 돌. A piece of the mountain went down in one night and took its wood along. What is
// left is a well of beds: five hard courses stand out as shelves all round, one above another. The wood lies
// under the hole as a hill; a stream comes over the lip in the east, goes round that hill and into the ground.
// People came later. They walk the shelves, and let themselves down on ropes.
import {chapter,form} from '../act2-kit/kit.mjs';
import {floorLevel} from '../act2-kit/vault.mjs';
import {arch} from '../landform/relief.mjs';
const {smooth,lerp,clamp,fbm,ridged,nearest,curve,hash}=form;

// The guard of the gate stands where the weight will fall, and does not leave it.
const keep=(anchor,radius)=>({mission:'defend',anchor,radius}),wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})});
const k=chapter({stage:13,title:'매달린 돌',size:[108,112],play:[8,14,100,98],cave:true,campaign:{behaviors:{
  'gate-picks':keep('weight-foot',7),'gate-picks-b':keep('weight-foot',7),'gate-picks-c':keep('weight-foot',7),'gate-warden':keep('weight-foot',7),
  'ledge-picks':keep('lift-top',6),'floor-shade':wait(12,'hunt','floor'),'floor-shade-b':wait(12,'hunt','floor')}}});
k.grain({broken:.55,swell:.5});

const day=[54.6,63],hill=[54.6,64.4];
k.cave('sink',{floor:0,wall:33,run:4,shape:[[56,60,27],{line:[[29,70,14],[27,50,13],[40,42,13],[60,40,12],[82,44,13],[86,60,12]]},{line:[[17.4,70,6],[17.6,54,6]]},{line:[[33,27.4,5],[44,26.6,6]]},{line:[[60,42,11],[60,33.6,9.4]]},{line:[[60,29.6,5],[60,20,5.4]]},{line:[[85.6,72,3],[87,79,2.6],[86.6,85,5.6]]},{line:[[95.4,50,8],[95,44,7.4],[93,34,6.5],[95,27,5]]}],
  roof:{neck:4.4,hall:8.6,thick:3.4,skylights:[{at:day,r:15.6,long:1.16},{at:[92.6,33],r:4.6,long:1.1},{at:[87,84.4],r:2.3,long:1.2},{at:[21,82.6],r:4.6,long:1.2}],domes:[[86.8,84.6,5,10]],teeth:24,bare:[[98,48,10],[63,104,12]],pillars:0}});

// ---- ways ----
// Down from the rim by the west wall, round to the ledge the hoist hangs from.
k.trail('stair',[[20,84,17.6],[15.6,76,16.4],[16,67,14.7]],{half:1.8,shoulder:1.4});
k.trail('planks-end',[[17,56,14.7],[18.4,49,13.4],[21.6,42,13]],{half:1.7,shoulder:1.2});
k.shelf('hoist-ledge',[29,41,13],{shape:[{line:[[23.4,41,5],[33.8,40.6,5]]}],lip:1.2});
k.trail('west-wall',[[36,39.6,13],[41,38,11.3],[44,41.2,9.2],[45.6,44.8,7.4],[44.2,48.8,5.4],[41,52.4,3.4],[38.2,55.2,1.9],[38.4,58.4,.7],[40.6,62,.4]],{half:1.7,shoulder:1.4});
k.bridge('wall-planks',[16.6,66,14.7],[17.3,57.3,14.7],{style:'cave-timber',width:2.4});
// A nose of rock right under the first stair: the whole well from its lip.
k.trail('nose-way',[[19.6,83.4,17.4],[23.6,81,16.7],[27,78.6,16.2]],{half:1.3,shoulder:.9}).shelf('nose',[27.8,78,16.2],{r:2.1,lip:.9});
// The other way round: the south shelf, where the first ropes went down.
const south=[[21,85.6,17.4,1.8],[28,89,15.4,1.6],[35,90.4,13.6,1.1],[41,90.8,12.4,1.2],[48,91,11,1.8],[55,90.8,10.2,1.8],[61.6,90.4,9.7,2.3]],east=[[67.6,89.8,8.8,2.2],[72,88.8,7.9,1.8],[78,88.8,6.2,1.8],[83.6,86.4,2.8,1.8]];
k.trail('south-shelf',south,{shoulder:1.2}).trail('east-shelf',east,{shoulder:1.2}).shelf('rope-yard',[50.6,90.6,10.6],{shape:[{line:[[47.4,91,2.3],[54.4,90.4,2.6]]}],lip:1.1});
// For six metres the shelf is gone. One slab of its bed stayed behind across the gap.
k.rock(h=>arch('shelf-slab',h,{line:[[60.8,90.5,9.72,1.4],[62.4,90.4,9.7,1.4],[65.4,90.1,9.35,1.35],[68.8,89.9,8.82,1.4]],floor:5,opening:3.1,from:.2,to:.74,rough:.35,cell:.5,walk:true}));
// Where that shelf broke, its stones still lie as they stopped: a stair for whoever does not mind.
const run=[[69.6,89,8.8],[73,86.8,7.7],[73.4,83.4,6],[75.2,79.8,4],[77.8,75.6,1.6],[79.4,71.6,.7],[79.4,67.6,.2]];
k.trail('stone-run',run,{half:1.4,shoulder:1.6});
// The working level comes out halfway up the other wall.
k.trail('work-road',[[96,47,11],[90,48.6,10.6],[91,55,8.6],[92,64,5.6],[86,71,2.8],[81,68.6,.8],[78.4,66.8,.1],[75.6,64.8,-.4],[70.8,61.8,.2],[67,56.6,.2],[62,52,.1]],{half:1.8,shoulder:1.4});
k.shelf('east-lip',[87.6,58.6,7.3],{shape:[{line:[[90,58.6,2.2],[86.8,58.8,3.3]]}],lip:.8}).shelf('seep',[94.4,57.6,7.8],{r:2,lip:.7}).shelf('east-bay',[93.6,68.8,4.7],{r:2.3,lip:1});
k.shelf('overlook',[84.6,47.6,10.6],{r:4.2,lip:1.2});
// Above the working level, a valley that ends in the air.
k.trail('valley-way',[[93.6,47,11],[96.4,41.4,11.4],[97,35,12],[96.4,28.6,12.4]],{half:1.4,shoulder:1.8});
k.trail('fall-way',[[95.8,38.4,11.6],[91.4,36.2,11.35],[88,35.2,11.2],[84.6,34.8,11.2],[78.4,35.4,11.2],[74.6,36.2,11]],{half:1.2,shoulder:1.1}).shelf('fall-head',[74.4,36.2,11],{r:1.9,lip:.9});
k.trail('foot-way',[[29.4,52.4,.4],[34.6,56.6,.9],[41,59.6,.5],[48,56,0]],{half:1.6,shoulder:1.6}).trail('mid-way',[[56,52,.1],[58.6,46,.3],[60,38,0]],{half:1.8,shoulder:2});
// Over the wood that came down.
k.trail('wood-way',[[57,51.6,.1],[60.4,56.4,2],[58.6,61.6,4.8],[54.6,64.2,6.4],[49.4,66.4,4.6],[44.6,68.4,2],[40.6,69.6,.6],[36.6,69.8,.2]],{half:1.3,shoulder:1.4});
k.shelf('wood-top',[54.6,64.2,6.4],{r:2.3,lip:1.6});
// One pine came to rest across the water, plate on the hill, broken crown on the stones.
k.trail('log-way',[[56.4,64.4,6.2],[61,65.8,4.4],[64.6,69.8,2.2]],{half:1.2,shoulder:1.4}).shelf('log-foot',[64.8,70.8,2.2],{r:1.9,lip:1.4}).shelf('log-head',[74,78,2.2],{r:1.5,lip:1.4});
k.work('log-bridge',[68.2,74.1],1.24,{pine:['act2-fallen-pine']},{yaw:-28.6,floor:true,calm:0}).work('log-hill',[47.4,62],4.1,{pine:['act2-fallen-pine']},{yaw:205,scale:.86,calm:0}).work('log-sink',[33.8,74],-1.05,{pine:['act2-fallen-pine']},{yaw:172,scale:.66,calm:0});
k.calm([46,41.6,1.5],[79,67.4,1.6],[84.7,34.8,1.2]);
k.trail('sink-way',[[31.4,54.6,.5],[31.6,62,.3],[33.4,67.6,.1],[36.6,69.8,.2]],{half:1.4,shoulder:1.4});
// A crack in the south wall that a body has to turn sideways for. Behind it the
// roof has let in one more small piece of day, and something has grown in it.
k.trail('leaf-way',[[85.4,70.8,2.8],[86.4,75,2.7],[86.6,79.4,2.5]],{half:1.2,shoulder:1}).shelf('leaf-room',[86.6,84.4,2.4],{r:4.4,lip:1.2});
// They cut the hanging stone out of the north wall from inside. The hole it left looks down on the gate.
// Through a low hole behind the hoist ledge one comes out into their quarry, stepped up the wall as they left it.
k.tunnel('stone-way',[[31.4,37.6,13],[30.8,35,12.9],[31,32.2,12.5]],{half:1.35,height:3.2,skirt:1.7,thick:1.2});
k.trail('quarry-way',[[31,32.2,12.5],[33.2,29.2,11.5],[39.2,28,9.7],[45,28.4,8.2]],{half:1.7,shoulder:1.2});
k.shelf('window',[47.8,33.4,7.8],{shape:[{line:[[46,30.4,2.6],[48,35.4,2.3]]},[44.6,33,1.9]],lip:.8}).trail('window-way',[[47.8,34.6,7.8],[49,40,7.9],[46.6,45,7.4]],{half:1.2,shoulder:.9});

k.shelf('floor',[56,50,0],{shape:[{line:[[48,53,4],[58,48.4,5],[67,52,4.6]]}],lip:3}).shelf('sill',[60,36,0],{half:[9.6,5.4],lip:1.4});
k.shelf('lift-foot',[29.4,51.4,.4],{r:3.4,lip:2});
// The hoist straddles a slot in the ledge, open to the south.
k.touch((x,y,z)=>{const d=Math.max(Math.abs(x-29)-1.85,40.6-y);return y<50&&d<.4?z+(.4-z)*smooth(d,.4,-.1):z;});
k.trail('gate-way',[[60,38,0],[60,30,0],[60,21,0]],{half:3.2,shoulder:1.2});

// ---- the well ----
// Every place is a room with a floor of its own; from its edge the beds climb. [x,y,floor,radius].
const rooms=[
  [[44,57,0,11],[58,54,0,13],[74,56,0,10.4]],[[60,44,0,9.6],[60,35,0,9.8]],[[60,30,0,4.6],[60,16,0,4.6]],[[29.6,51,0,5.6],[33,62,0,6.4],[36,73,0,5.6]],[[44,71,0,7],[60,72,0,7],[73,70,0,6]],[[75.4,46,0,5]],[[82,60,1,6],[86,70,2.6,3.4]],
  [[86.2,70,2.7,2],[86.6,84.6,2.4,1.6]],[[86.6,84.6,2.4,5.2]],
  [[19.6,85,17.4,4.2],[15.8,76,16.4,2.8],[16,67,14.7,2.8],[17,56,14.7,2.8],[18.4,49,13.4,2.8],[22,42,13,4.6],[34.4,40.6,13,4.6],[42.6,37.8,11,2.6],[47,41.4,8.4,2.4]],
  [[18,79,17,2.4],[22,79.4,16.9,2.6],[24,81,16.7,2.4],[27.6,78.2,16.2,2.4]],
  [[31,32,12.5,1.6],[33.6,28.6,11.4,2.4],[37.4,27.2,10.2,3.2],[42.6,27.6,8.9,2.8],[47.6,32,7.8,2.4]],
  south.map(([x,y,z,w])=>[x,y,z,w+1.1]),east.map(([x,y,z,w])=>[x,y,z,w+1.1]),
  [[95,48,11,4],[90,48.6,10.6,3.4],[91,55,8.6,3],[92,64,5.6,3],[86,71,2.8,2.6]],[[97,50,11,4.6],[96,43,11.3,4.8],[94.6,36,11.6,5.4],[94,28,12.2,4.6]],[[92,36.4,11.5,3.4],[82,37.6,11.2,2.7],[75,36.2,11,2.2]],
].map(r=>({line:curve(r,1),bank:r[0][1]>84&&r[0][2]>8&&(r.length===south.length||r.length===east.length)&&(r[0][0]===21||r[0][0]===67.6)}));
const beds=[0,3.6,7.8,11.2,15.4,19.4,25.4,34],benches=(x,y)=>beds.map((h,i)=>i?2.9*smooth(fbm(x*.055+i*5.7,y*.055+i*2.3,2,91),.40,.66)+.15:0);
// Height reached `e` metres back from a floor at z0: riser, bench, riser.
function climb(z0,e,wide,x,y){
  if(e<=0)return z0;let z=z0;
  for(let i=1;i<beds.length;i++){const top=beds[i]+(fbm(x*.03,y*.03,2,17)-.5)*2.6+x*.012;if(top<=z+.4)continue;
    const run=(top-z)*.17+.25;if(e<run)return lerp(z,top,smooth(e/run,-.15,1.05));e-=run;z=top;if(e<wide[i])return z+e*.10;e-=wide[i];z+=wide[i]*.10;}
  return z;
}
k.field((z,{nx,ny,X,Y})=>{for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++){
  const x=X(i),y=Y(j),wide=benches(x,y),rag=(fbm(x*.11,y*.11,3,61)-.5)*4.4+(ridged(x*.17,y*.17,2,63)-.5)*1.8+(fbm(x*.5,y*.5,2,65)-.5)*.9;let low=99;
  for(const room of rooms){const p=nearest(room.line,x,y);let e=p.d-p.row[3];if(e>16)continue;
    // Behind whoever walks the south side the rock leans back: the lens hangs there.
    const s=p.d>.1?(y-p.row[1])/p.d:0;
    // Behind the south shelf the old scree of the wall lies as steep as it holds, below the lens.
    if(room.bank&&s>.3&&e>0){low=Math.min(low,p.row[2]+1.1*smooth(e,0,.9)+.72*Math.max(0,e-.7)+(ridged(x*.13,y*.19,2,83)-.45)*1.7*smooth(e,.8,3));continue;}
    e*=1-.62*smooth(s,.35,.9);low=Math.min(low,climb(p.row[2],e+(e>-1?rag*smooth(e,-1,2)*(p.row[2]>6?.5:1):0),wide,x,y));}
  if(low>90)low=climb(0,40,wide,x,y);
  // Past the edge of every room the mountain closes with its roof.
  low=Math.max(low,33*smooth(k.plan.caves[0].edge(x,y),2.2,5.4),x<90?33*smooth(y,x<26||x>86?101:106.2,x<26||x>86?105.6:110):0);
  z[q]=low+(low<3?(fbm(x*.09,y*.09,3,71)-.5)*.9:0);
}});
// What fell: a hill of rock and wood under the hole, steep to the south where the last of it came down.
k.field((z,{nx,ny,X,Y,way})=>{for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++){const x=X(i),y=Y(j),a=Math.atan2(y-hill[1],x-hill[0]),d=Math.hypot((x-hill[0])/1.12,y-hill[1])/(12.6*(1+.4*(fbm(Math.cos(a)*1.3+4,Math.sin(a)*1.3,2,41)-.5)));
  if(d>=1)continue;const t=1-d,lump=(ridged(x*.16,y*.16,3,43)-.5)*1.7+(fbm(x*.34,y*.34,2,45)-.5)*.9;z[q]=Math.max(z[q],z[q]+7*t+lump*smooth(t,.05,.3)*smooth(way[q],.2,2.4));}});

// Whoever cut the groove also laid a floor before the gate. The mountain came down on it: its plates have sunk,
// tipped and gone under the silt, each by itself.
const causeway=curve([[56.6,55,0],[58.4,47,0],[60,38,0],[60,15,0]],1),plates=[];
for(let j=0;j<20;j++)for(let i=0;i<8;i++)plates.push({x:50+i*2.5+(hash(i,j,5)-.5)*1.9+(j%2)*1.2,y:13+j*2.3+(hash(i,j,6)-.5)*1.7,down:hash(i,j,7),tx:hash(i,j,8)-.5,ty:hash(i,j,9)-.5});
const plateAt=(x,y)=>{let a=null,b=99,d=99;for(const p of plates){const q=Math.hypot(p.x-x,p.y-y);if(q<d){b=d;d=q;a=p;}else if(q<b)b=q;}return {...a,rim:b-d};};
const paved=(x,y)=>{const q=nearest(causeway,x,y);if(q.d>5||y>56)return null;const p=plateAt(x,y),m=nearest(causeway,p.x,p.y);return m.d<2.9+p.tx*1.6&&p.down>.24+.42*smooth(p.y,41,53)-.1*(p.y<30)?p:null;};
// The stone they let down from the window was dragged this way to its place beside the gate.
const drag=curve([[50.4,37.2,0],[53.6,37.4,0],[57,39,0],[60.4,40.4,0],[63.6,39.4,0]],.6);
const still=[[57.2,41.6,2.2],[53.4,39.4,1.6],[56.4,36.4],[53.6,34.6],[66.4,35.4],[63.4,35.6],[67.6,33.8],[64.8,37.4],[65.6,33.6],[60,34.6],[62,49],[64.4,51.4],[50.4,52.6],[59,27],[61.4,25],[58.6,23.4],[61.6,22.2],[60,26]];
k.touch((x,y,z,{wet})=>{if(z>1.6||z<-.5||x<48||x>71||y>55||wet<.6)return z;const p=paved(x,y),g=nearest(drag,x,y).d,calm=still.reduce((m,[a,b,c=.7])=>Math.min(m,smooth(Math.hypot(x-a,y-b),c,c+1.5)),1)*smooth(Math.hypot(Math.max(0,Math.abs(x-60)-9),Math.max(0,Math.abs(y-31)-3)),.2,2)*(1-smooth(y,52,55));
  const flag=p?(.06+(p.down-.6)*.55+(p.tx*(x-p.x)+p.ty*(y-p.y))*.16)*calm:-.16*smooth(y,34,38)*(nearest(causeway,x,y).d<5?1:.3)*calm;
  return z+flag-(g<2?.36*(1-smooth(Math.hypot(x-57.2,y-41.6),3.4,2.2))*(1-smooth(g,.4,1.5))-.16*smooth(g,.9,1.3)*(1-smooth(g,1.3,2)):0);});
// Everywhere else silt and rock lie as height has it.
k.paint((x,y,c)=>c.z<1.4&&paved(x,y)&&nearest(drag,x,y).d>.9?'slate-weathered':'cave-sediment');

// The quarry: two courses taken out of the north wall, a third begun. Its south side is a low rib.
k.touch((x,y,z)=>{if(x<32.6||x>45||y>37||y<16)return z;
  if(y>29.6)return Math.min(z,x>32.6&&x<43?lerp(z,14.3+(fbm(x*.3,y*.3,2,97)-.5)*2.4,smooth(x,32.5,33.4)*(1-smooth(x,41.4,43))*smooth(y,29.6,31)):z);
  const face=x<37.6?24.6:x<41.6?23.8:25.4,t=face-y,fl=x<37.6?10.3:x<41.6?9.5:9;if(x<33.2||x>44.2||t<=0)return z;
  return t<1.7?fl+(x<41.6?1.7:2.4):t<3.4?fl+(x>37.6&&x<41.6?3.1:3.9):t<4.6?fl+6.2:z;});
// The foot of the south wall stands back from the stream, or it would hide whoever wades there.
k.touch((x,y,z,{way})=>x>42&&x<62&&y>76.4&&y<87.2?lerp(z,Math.min(z,Math.max(.2,(y-77.6)*.86+(fbm(x*.25,y*.25,2,87)-.5)*1.6)),smooth(x,42,45.5)*(1-smooth(x,59,62))*(1-smooth(y,86,87.2))*smooth(way,.1,1)):z);
// South of the bay the wall leans back, below the lens.
k.touch((x,y,z,{way})=>x>90.6&&x<101&&y>69.4&&y<82?lerp(z,Math.min(z,5+(y-70)*.62+(fbm(x*.3,y*.3,2,89)-.5)*1.4),smooth(way,-.3,.2)*smooth(x,90.6,92)*(1-smooth(x,97.5,101))*(1-smooth(y,78,82))):z);
// The broken shelf: a gully through its bed, down to the stones that were its floor.
const notch=curve([[64,92.4,5.6],[64.4,89,5.1],[66.8,85.4,4.9],[69,83.2,4.7],[71.4,81,4.3],[74.4,79.8,3.9]],.6);
const runway=curve(run,.6);
k.touch((x,y,z)=>{const q=nearest(notch,x,y);return q.d>3||x<61||x>75?z:lerp(z,Math.min(z,q.row[2]+Math.max(0,q.d-1)*3.1+(fbm(x*.6,y*.6,2,99)-.5)*.5),smooth(nearest(runway,x,y).d,1.5,2.6));});

// ---- water ----
k.beck('fall',[[93.6,22.6,12,.8,2.4],[91.6,28,12,.9,2.2],[90.8,31.4,11.5,1,2,.34],[88.6,34,11.5,1,1.8,.34],[86,37.6,11.1,1.3,1.5],[83.2,38.4,11.1,1.5,1.3],
  [82,39.6,5.4,1.8,1.3,.8],[80,41.4,5.4,2.2,1.3,.8],[78.2,43.2,-.3,2.6,1.4],[76.4,45,-.3,3.6,2.6,.95],[76,50.6,-.3,2,2.8,.5],[77.4,56,-.3,1.4,2.8,.34],[77.2,61,-.3,1.7,2.8,.34],[75.4,65,-.3,1.4,2.8,.32],[70.4,74.6,-.3,1.7,2.8,.34],[61,77.4,-.3,1.3,2.6,.36],[56,77.6,-.85,1.5,2.6,.4],[48,76.4,-.85,1.3,2.6,.4],[43,75.4,-.85,1.7,2.6,.5],[38,74.6,-.85,2.2,2.6,.7],[33.4,73.8,-.85,2,1.8,.9],[28.6,73.6,-.85,1.6,1,1]]);
k.ease((x,y,z,{way})=>Math.max(1-smooth(Math.hypot(x-35.6,(y-73.6)*1.1),4,7),1-smooth(Math.hypot(x-75,y-47),4,6.4))*smooth(way,.3,1.4)*.8,3);
// It goes in under a brow, and that is the last one sees of it.
k.arch('sink-mouth',{line:[[28.6,67.6,6,1.2],[28.8,73.6,5,1.6],[28.6,79.8,6,1.2]],floor:-.9,opening:2.9,from:.12,to:.9});

k.work('stone-gate',[60,31.6],0,{gate:['act2-stone-gate'],
  'gate-slab':['act2-stone-gate-slab',{flag:'gate-open',is:false}],'gate-slab-up':['act2-stone-gate-slab-up',{flag:'gate-open',is:true}],
  weight:['act2-stone-gate-weight',{flag:'pulled',is:false}],'weight-down':['act2-stone-gate-weight-down',{flag:'pulled',is:true}]},{face:[60,60]});
k.work('hoist',[29,42.4],13,{hoist:['act2-hoist'],'hoist-axle':['act2-hoist-axle'],'hoist-up':['act2-hoist-platform',{flag:'lift',is:false}],'hoist-low':['act2-hoist-platform-low',{flag:'lift',is:'low'}]},{face:[29,60]});

// ---- things ----
k.mount('gate-lamp','cave-work-lamp',[51,37.4,3]).mount('gate-lamp-b','cave-work-lamp',[70,33.4,3]).mount('ledge-lamp','cave-work-lamp',[25,36.4,15]).mount('stair-lamp','cave-work-lamp',[13.6,78,18.4]).mount('rope-lamp','cave-work-lamp',[52,94,12.6]);
k.prop('lunch','act2-tools',[24.2,41.6],{yaw:30,pad:false}).prop('foot-crate','cargo_crate',[33.4,54.6],{yaw:20}).prop('foot-prop','act2-prop-post',[32.4,51.2],{yaw:12}).prop('sill-stone','cut-log',[69,40],{yaw:70});
k.prop('leaf-tree','act2-maple',[87.8,83],{yaw:.7,scale:1.05}).prop('leaf-stone','act2-pond-stone-b',[84.2,82.8],{yaw:.4}).prop('leaf-seat','act2-pond-stone-a',[85,86.6],{yaw:.3,scale:.9}).prop('leaf-sign','act2-asters',[85.6,74.2],{scale:.7,pad:false});
for(const [i,[x,y,a,z]] of [[88.8,85.4,'act2-asters',1],[87.6,86.8,'act2-irises',.9],[83.6,85,'act2-asters',.8],[86.2,81.4,'act2-asters',.7]].entries())k.prop('leaf-'+i,a,[x,y],{scale:z,yaw:i*1.9,pad:false});
k.prop('foot-bench','cave-workbench',[26.8,57.6],{yaw:75}).prop('foot-jar','cave-jar',[27.4,60],{yaw:10}).prop('foot-logs','log-pile',[28.6,62.6],{yaw:35,scale:.8}).mount('foot-lamp','cave-work-lamp',[23.6,58.6,2.6]);
k.prop('old-frame','cave-hoist',[52.4,89.4],{face:[53,60]}).prop('old-anchor','cave-hoist-anchor',[47.6,92],{yaw:20}).prop('old-logs','log-pile',[53.8,92.6],{yaw:80});

// ---- roof ----
// One great brow round the hole, so high that the first stair still looks up at it; low only at the gate and in the side rooms.
k.lay(k=>{const c=k.plan.caves[0],{level}=floorLevel(c,k.land,k.plan,[4,4,104,108]);
  for(let y=14;y<104;y+=3.4)for(let x=6;x<104;x+=3.4){
    if(c.plan(x,y)>5||Math.hypot(x-86.6,y-84.4)<7||Math.abs(x-60)<9&&y<29)continue;
    const off=Math.max(0,Math.hypot((x-day[0])/1.16,y-day[1])-15),east=smooth(x,82,89)*(1-smooth(y,44,56)),h=lerp(29.6-.16*off,25.4,east)+(fbm(x*.09,y*.09,2,53)-.5)*3;
    // Where the lens hangs behind a high way there is room for it.
    const lens=y>86?14.4+5*smooth(y,93,98)+lerp(lerp(17.4,10.6,smooth(x,20,52)),4,smooth(x,60,88)):0;c.roof.domes.push([x,y,5.4,Math.max(5,h-level(x,y),lens-level(x,y))]);}
});
// Pieces of the old roof, as they stopped rolling; then what light has done with them since.
const lit=(x,y)=>1-smooth(Math.hypot((x-55)/1.25,y-62),13,23),vale=(x,y)=>x>85&&y<43?1:0;
for(const [id,x,y,a,b,c,yaw,kind='shelf'] of [['roof-a',70.6,50.4,2.5,1.9,2.4,30],['roof-b',67.4,47.8,1.2,1,.9,70],['roof-c',51.6,47.6,1.9,1.5,1.7,-24],['roof-d',65.6,62.4,2.3,1.8,2.3,12],['roof-e',50.4,70.6,2.2,1.7,2.1,48],['roof-f',35.4,65,2.3,1.9,3.4,-10,'spire'],['roof-g',32.4,58.4,1.1,.9,1,25],['roof-h',80.6,61.6,1.7,1.3,1.8,64],['roof-i',55.8,72.6,1.6,1.3,1.5,-35],['roof-k',58.6,69.8,1.5,1.2,1.4,15],['roof-l',47.8,57.8,1.3,1.1,1.2,-40],['sink-brow',26.6,73.6,2.1,3,3.6,82,'wall'],['roof-m',52.4,42.6,2,1.6,1.9,25],['roof-n',69.4,43,1.6,1.4,1.5,-20],['roof-p',63.6,43.6,2.1,1.2,.9,-52],['roof-j',90.4,30.2,1.7,1.4,2,20]])k.crag(id,[x,y],[a,b,c],{kind,yaw});
k.woods({density:1.5,step:2.8,scale:[.62,1.25],way:[1,30],slope:[0,44],where:(x,y)=>lit(x,y)>.45&&y<74&&y>52||vale(x,y),limit:34});
k.scatter({id:'fern',of:{fern:70,shrub:16,'mountain-grass':14},step:1.35,scale:[.7,1.45],way:[.2,30],slope:[0,38],wet:[.3,99],veil:false,limit:230,density:(x,y,a)=>Math.max(lit(x,y),vale(x,y),x>84&&x<97&&y>52&&y<71?.8:0)*(.04+.75*smooth(fbm(x*.17,y*.17,3,313),.5,.64)+(a.wet<2?.25:0))});
k.scatter({id:'fall-stone',of:{rock_large:40,schist:34,rock_small:40},step:1.9,scale:[.7,1.5],way:[.5,30],slope:[0,40],veil:false,limit:120,where:(x,y)=>Math.hypot(x-55,y-60)<25,density:(x,y,a)=>.04+.4*smooth(ridged(x*.12,y*.12,2,317),.55,.8)});
k.scatter({id:'stand',of:{pine_a:50,pine_b:50},step:2.7,scale:[.6,1.2],way:[.7,20],slope:[0,40],veil:false,limit:15,where:(x,y)=>Math.hypot(x-hill[0],y-hill[1])<12&&y<74||vale(x,y)>0,density:.5});
k.scatter({id:'down',of:{stump:45,'cut-log':55},step:2.3,scale:[1,1.6],way:[.3,20],slope:[0,33],veil:false,limit:16,where:(x,y)=>Math.hypot(x-hill[0],y-hill[1])<13,density:.42});
k.lay(k=>k.work('stone-bed',[43.6,33],k.ground(43.6,33)+.02,{face:['act2-cut-face']},{face:[50,33.6],scale:.82,calm:0}));
k.prop('quarry-chips','act2-cut-offcuts',[39.8,25.8],{yaw:120,scale:.6});
k.mount('quarry-lamp','cave-work-lamp',[38.6,23.6,11.6]);
for(const [i,[x,y,a,c,yaw]] of [[78.4,44.8,'act2-pond-stone-b',1.6,20],[77.3,43,'act2-pond-stone-b',1.25,130],[75.7,42.4,'act2-pond-stone-b',1.5,250],[78.2,47.2,'act2-pond-stone-a',1.5,210]].entries())k.lay(k=>k.work('spray-'+i,[x,y],Math.max(-1.02,k.ground(x,y)+.03),{['spray-'+i]:[a]},{yaw,scale:c,calm:0}));
// The first stone broke on the way. They went back and cut another.
k.prop('dropped','act2-wedge-block',[57.2,41.6],{yaw:-64,scale:1.15}).prop('dropped-chips','act2-cut-offcuts',[53.4,39.4],{yaw:70,scale:.8});
k.prop('road-cairn','act2-cairn',[86.4,58.7],{yaw:30,pad:false}).prop('road-pine','act2-cliff-pine-b',[84.7,58.7],{yaw:-70,pad:false}).prop('seep-jar','cave-jar',[94.3,56.8],{yaw:20,pad:false}).prop('bay-seat','act2-pond-stone-a',[93.9,68.2],{yaw:60,scale:.8,pad:false});
k.prop('roller','cut-log',[60.4,42.6],{yaw:75}).prop('roller-b','cut-log',[62.8,40.6],{yaw:58}).prop('roller-c','cut-log',[55.4,38.4],{yaw:-30}).prop('back-brace','cave-quarry-brace',[56.8,18.6],{yaw:20}).prop('back-chips','act2-cut-offcuts',[62.4,19],{yaw:30,scale:.8});
k.scatter({id:'gate-rubble',of:{rock_large:26,schist:44,rock_small:30},step:1.15,scale:[.6,1.5],way:[-4,30],slope:[0,34],veil:false,limit:46,density:(x,y)=>[[53.4,44.4,3.6],[68.4,44.6,3.4],[63.8,45,2.6]].reduce((m,[a,b,r])=>Math.max(m,.6*(1-smooth(Math.hypot(x-a,(y-b)*.8),r*.35,r))),0)});
k.lay(k=>k.work('quarry-face',[35.4,25.6],k.ground(35.4,25.6)+.02,{'quarry-face':['act2-cut-face']},{face:[35.4,40],scale:.8,calm:0}).work('quarry-wedge',[43.4,25.6],k.ground(43.4,25.6)+.02,{'quarry-wedge':['act2-wedge-block']},{yaw:104,scale:.8,calm:0}));
k.prop('bed-chips','act2-cut-offcuts',[46.4,31.4],{yaw:40,scale:.6});
k.prop('lip-pine','act2-cliff-pine-a',[77,33.6],{yaw:200}).prop('nose-pine','act2-cliff-pine-b',[23.4,85.4],{yaw:120}).prop('hoist-pine','act2-cliff-pine-b',[37.4,42],{yaw:40}).prop('vale-pine','act2-cloud-pine',[98.4,33],{yaw:140}).prop('rope-pine','act2-cliff-pine-a',[57.6,88.4],{yaw:-60});
k.hang({on:'sink-roof',count:26});
k.scree().cavern({density:.6}).fungi({id:'fungi',density:2.4,limit:22,where:(x,y)=>Math.hypot(x-73.6,y-91)<3.4||Math.hypot(x-17,y-53)<3||Math.hypot(x-35,y-27)<3||Math.hypot(x-31,y-78)<4});

k.anchors({start:[20,82.4,17.4],'start-high':[93.4,47.8,10.8],gate:[60,34.6],through:[60,26],exit:'through',weight:[65.5,30.7],'weight-foot':[65.6,33.6],
  'lift-top':[33.2,41.2,13],'lift-bottom':[29.4,52],'mason-seat':[43,59.6],'mason-gate':[56.4,36.4],'trace-groove':[53.6,34.6],'trace-lunch':[22.6,43.4,13],'trace-tally':[84,46,10.6],leaf:[86.2,84.6],
  'trace-wood':[54.8,64.8,6.4],'trace-window':[48.2,34.6,7.8],'trace-rope':[49.4,89.8,10.6],'trace-sink':[35.6,69.6]});
k.actor('npc-seokgong',[29.6,49.6],{kind:'npc',role:'mason',look:[29,41]});
k.actor('rope-spirit',[31.6,50.6],{kind:'ghost',level:11,role:'B1',look:[36,60]});
// The wall: nothing here can stand beside anything else, and every step has a drop.
k.actor('wall-lantern',[17.6,53,13.8],{kind:'lantern',level:10,role:'A1',look:[16,66]}).actor('wall-bat',[46,54],{kind:'bat',level:10,role:'A1',look:[16,66]}).actor('wall-bat-b',[44,57.4],{kind:'bat',level:10,role:'A1',look:[16,66]}).actor('ledge-picks',[24.6,40.6,13],{kind:'picks',level:10,role:'A2',look:[18,50]}).actor('west-lantern',[44,41.2,9.5],{kind:'lantern',level:10,role:'A2',look:[36,40]});
k.actor('floor-picks',[62,49],{kind:'picks',level:11,role:'B2',look:[50,60]}).actor('floor-picks-b',[64.4,51.4],{kind:'picks',level:11,role:'B2',look:[52,60]}).actor('floor-shade',[50.4,52.6],{kind:'shade',level:11,role:'B2',look:[42,60]}).actor('floor-shade-b',[70.6,57],{kind:'shade',level:11,role:'B2',look:[78,64]});
// Four under one stone.
k.actor('gate-picks',[66.4,35.4],{kind:'picks',level:11,role:'C1',look:[60,50]}).actor('gate-picks-b',[63.4,35.6],{kind:'picks',level:11,role:'C1',look:[56,50]}).actor('gate-picks-c',[67.6,33.8],{kind:'picks',level:11,role:'C1',look:[66,50]}).actor('gate-warden',[64.8,37.4],{kind:'warden',level:11,role:'C1',look:[60,52]});
k.actor('high-crow',[66,54],{kind:'crow',level:10,role:'D1',look:[88,52]}).actor('high-crow-b',[72,60.6],{kind:'crow',level:10,role:'D1',look:[90,56]}).actor('road-lantern',[91,59.4],{kind:'lantern',level:10,role:'D1',look:[90,48]});
k.spawn('behind-gate/0',[59,27],{kind:'shade',level:11,role:'S1'}).spawn('behind-gate/1',[61.4,25],{kind:'mourner',level:11,role:'S1'});
k.spawn('behind-gate/2',[58.6,23.4],{kind:'shade',level:11,role:'S1'}).spawn('behind-gate/3',[61.6,22.2],{kind:'ghost',level:11,role:'S1'});
k.rest([99,103,3],{name:'돌계단 참',size:8});
k.walk('start','lift-top','gate').walk('start-high','gate','through').walk('gate','leaf').walk('gate','lift-bottom','mason-seat').walk('start','leaf');

await k.build();
