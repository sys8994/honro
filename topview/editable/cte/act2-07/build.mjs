// 17장 · 빠진 축. A works hung over an abyss. Every side of it was made by something else:
// the south bank by what the masons threw away, the north by what they cut out of the
// wall, the west by a roof that came down, the east by water, and it is still at it.
// One frame as tall as a pagoda stands on the brink; its pin was wrapped in oilcloth
// and thrown where nobody looks.
import {chapter,form} from '../act2-kit/kit.mjs';
import {stacks,joints} from '../landform/landform.mjs';
import {fan,flowstone} from '../landform/relief.mjs';
const {smooth,lerp,fbm,ridged,hash,clamp,nearest,curve}=form;

// Whoever holds a crossing stands under a hung stone. The yard only wakes to noise.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:17,title:'빠진 축',size:[116,110],play:[8,16,108,97],cave:true,campaign:{behaviors:{
  'pier-warden':keep('rock-b',5),'pier-picks':keep('rock-b',5),'pier-lantern':keep('rock-b',5),
  'ledge-picks':keep('rock-a',6),'ledge-picks-b':keep('rock-a',6),'ledge-ghost':keep('rock-a',7),
  'yard-cart':wait(17,'hunt','yard'),'yard-picks-b':wait(17,'hunt','yard'),'yard-picks-c':wait(17,'hunt','yard')}}});

k.grain({broken:.55});
k.cave('works',{floor:2.4,wall:32,shape:[{line:[[25,85,13],[48,81,14],[72,80,14],[90,82,11]]},{line:[[24,58,13],[58,57,22],[94,58,14]]},{line:[[36,33,11],[58,31,13],[82,32,11.4]]},{line:[[24,44,3.4],[18.4,46.4,2.8],[14.8,43.6,6]]},{line:[[14.6,57,4.6],[13.2,51,3.8]]},[98.6,41,6.6],[90,87.6,8]],soft:5,
  // As low as a mine gets, but for the shaft they cut upward to stand the frame in.
  roof:{neck:4.6,hall:8.8,domes:[[54,45,15,18.5],[52,62,13,13.5],[70,62,9,12],[40,58,8,13],[14.8,43.6,5.6,6.8],[99,42,8,12],[100,61,11,13.5],[61,69,10,14]],press:[{line:[[27,66],[34,65],[42,65]],half:2.6,clear:4.8},{line:[[78,28],[82,38]],half:2.6,clear:4.8},{line:[[48,84],[52,74]],half:2.4,clear:5},{line:[[27,92],[31,84]],half:2.6,clear:4.4}],teeth:34,pillars:4}});

// South bank: the bridgehead between the heaps, and the long way down to the ledge.
k.trail('arrive',[[21,93,6],[25,88,5.4],[34,83,4.6],[46,81,4.4]],{half:2});
k.shelf('south',[56,79,4.4],{shape:[{line:[[44,81,4],[56,79.8,5],[68,77.6,6]]}],lip:1.8});
k.trail('down',[[42,82,4.4],[33,77.6,3.2],[25,73.6,.6],[20.4,68,-1.8],[24,63.6,-3.6],[30,63.4,-4]],{half:1.7,shoulder:1.6});
k.shelf('ledge',[36,63,-4],{shape:[{line:[[30,63.6,3.4],[42,62.6,4.4]]}],lip:1.3});
// Where the bank goes on east: a cart road through the waste, a trial pit, and the back of the old rock over the gulf.
k.trail('spoil-way',[[72,78.6,4.4],[79,79.4,4.5],[86,77.6,4.3],[92.4,76.4,3.9],[97.6,74.6,3.4]],{half:1.7,shoulder:1.8});
k.trail('pit-way',[[80.4,79.6,4.5],[80.8,85,3.4],[82.6,91.4,2.2],[88.4,94.8,.9],[94.8,92.8,-.3],[95,88,-1.2]],{half:1.3,shoulder:1}).shelf('pit',[89.6,86.4,-1.4],{r:6.1,lip:1});

// The gulf. It opens under the frame and closes to the west among fallen roof.
k.chasm('gulf',{shape:[{polygon:[[19.6,58.6],[23,53.6],[30,51.4],[36,50],[45,51.4],[63,52],[78,51.4],[92,53],[114,54.6],[114,66],[98,69],[90,71],[78,71],[66,71.4],[54,72.4],[44,71],[34,70.4],[25,67]]}],fall:44,run:4.4,rough:1.3,soft:2.4});
k.shelf('pier',[70,60.6,3.5],{r:4,lip:1.3});
k.bridge('south-bridge',[70.6,71.4,4.4],[70.2,64.2,3.5],{style:'cave-timber',width:3}).bridge('north-bridge',[70,57,3.5],[71.4,49.4,2.4],{style:'cave-timber',width:3});
k.shelf('low-landing',[38,47,-3.4],{r:2.8,lip:1.4});
k.bridge('low-bridge',[38.6,59.4,-4],[38,49.4,-3.4],{style:'cave-platform',width:2.2});
k.trail('climb',[[38,47,-3.4],[32,44.4,-1.4],[26.6,40.6,.6],[28.4,35.4,2.4]],{half:1.6,shoulder:1.4});
k.shelf('bridge-s',[98,74.2,3.4],{r:2.6,lip:1.6}).shelf('bridge-n',[101.8,48.8,3.4],{r:2,lip:1.4});
k.gallery('old-bridge',{shape:[{line:[[98,73.6,2],[100.6,67,1.5],[102,60,1.35],[102.2,54,1.5],[101.6,49.6,2]]}],z:3.4,thick:1.6,arch:{from:[98,72.6],to:[101.6,49.8],deep:8}});

// Along the foot of the brink, under the frame: how the first of them got about, before there was a floor.
k.trail('under-way',[[38.4,47.4,-3.4],[43,51.6,-5.6],[47.8,53.6,-8],[54,53,-10.2],[60.4,53.8,-8.4],[66,54,-6.2],[71.6,53.8,-5.2],[78,53.4,-5],[85,53.8,-5],[91,55,-5]],{half:1.3,shoulder:1.1});
k.shelf('under-drum',[54,48.4,-10.4],{shape:[{line:[[54,46,2.4],[54,52,3]]}],lip:.9});
k.shelf('fall-ledge',[91.4,55.2,-5],{shape:[[91.2,55,2.2],[95.6,54.6,3.1]],lip:1.1});
const cleft=[[84.4,53.6,-5],[87.2,51.8,-3.7],[88,47.8,-1.4],[88.8,43.4,.7],[89.6,39,2.4]];
k.trail('cleft',cleft,{half:1.2,shoulder:.9});

// Round the head of the gulf over what fell, to the room behind the works.
k.trail('fallen-way',[[24,63.8,-3.6],[18.6,61.6,-4.2],[14,57.4,-3.4],[12.6,52,-2],[13.8,47.4,-.9]],{half:1.4,shoulder:1.6});
// Off the climb, behind the wall of the works: where one man put every pin that
// did not hold, in the order they did not hold. Past them, a hole he never spoke of.
k.trail('pins-way',[[26.4,42.6,.2],[22.6,45.4,-.4],[18.4,46,-.7],[15.6,44.6,-.8]],{half:1.3,shoulder:1.3}).shelf('pins-room',[14.4,43.4,-.8],{r:4.6,lip:1.2});
k.tunnel('crawl',[[12.4,39.8,-.7],[12,35.4,.2],[15,30.8,1.5],[20.4,28.2,2.7],[25.6,28.4,3.6]],{half:1.05,height:2.9,skirt:2.6,thick:2.2});

// The works: a floor swept flat by forty years of feet. It gives way at the brink where the legs of the frame do not need it.
k.shelf('floor',[62,37,2.4],{shape:[{line:[[32,35,4.6],[46,35.4,5.6],[62,36.4,6.6],[80,37,6.8]]},{line:[[46.6,42,3.2],[46.6,47,2.4]]},{line:[[62.6,42,4],[63,47,2.6]]},[66,44.6,2.6],{line:[[70,42,3.6],[71.4,47,2.6]]},{line:[[79.6,38,6],[82.6,40.4,4.2]]}],lip:1.2});
k.trail('yard',[[34,35,2.4],[50,34,2.4],[66,38,2.4],[78,38,2.4],[88,36,2.4]],{half:2});
k.trail('mouth',[[88,36,2.4],[92.4,30.4,2.2],[96.4,25,1.2],[97.6,21.4,.6],[97.8,18.8,.6]],{half:1.9,shoulder:.9});
k.shelf('spring',[97.6,42,2.85],{shape:[[99,41,3.8],{line:[[95.6,38,2.8],[96.6,45.8,3]]}],lip:1.2});
k.trail('spring-way',[[90.6,37.4,2.4],[95,39,2.6],[99.8,43.4,2.85],[101.8,48.6,3.4]],{half:1.3,shoulder:1.3});

// The face. They began at the top of it and worked down, and the way they carried the stone is the way up.
k.trail('quarry-way',[[33,33,2.4],[30.4,28.8,3.8],[34.6,25.2,5.8],[41,23.8,8],[48,23.4,10.2],[54,24.4,11.4]],{half:1.35,shoulder:.9});
k.shelf('bench-top',[59,24,11.4],{shape:[{line:[[54,24.2,2.2],[60,24.6,2.6],[67,23.8,2.6]]}],lip:1});
k.gallery('balcony',{shape:[{line:[[59.6,27.6,2.4],[60,31,2.3]]}],z:11.4,thick:1.7});
k.trail('hoist-way',[[67,23.8,11.4],[73.4,22.8,9.8],[80,22,7.2],[86,23.6,4.6],[88.2,28.4,2.8],[88.2,33,2.4]],{half:1.35,shoulder:.9});

// Cut stone: every block has one top, and the tops go down in steps the way a wedge splits them.
const top=x=>{const r=[[28,3],[34,5.8],[41,8],[48,10.2],[54,11.4],[68,11.4],[74,9.6],[80,7.2],[86,4.6],[90,3]];for(let i=1;i<r.length;i++)if(x<r[i][0])return lerp(r[i-1][1],r[i][1],clamp((x-r[i-1][0])/(r[i][0]-r[i-1][0])));return 3;};
const face=(x,y)=>{const nook=smooth(Math.abs(x-59.6),7.4,3.4),a=lerp(30.6,26.8,nook),b=lerp(25.4,25.8,nook);return 2.4+(top(x)-2.4)*smooth(y,a,b);};
const cuts=joints({yaw:-3,size:[3.8,2.5],vary:.42,bend:.5,skew:5,merge:.34,seed:171}),bed=1.25;
const block=(x,y)=>{const b=cuts(x,y),[cx,cy]=b.center;return 2.4+Math.max(0,Math.round((face(cx,cy)-2.4)/bed+(b.pick(1)-.5)*.9))*bed+(b.pick(2)-.5)*.12;};
// Tools, tables and beds that stand against the face keep their floor.
const used=[[43.9,30.8,3.3],[75.6,32.6],[83,32.4],[76.6,30.2],[82.8,29.6],[66.4,32.6],[57.2,30.4,3.2],[62.8,30.4],[51.4,31.8],[72.4,31.4],[85.6,31.6],[73.6,29.6]];
const quarry=(x,y)=>used.reduce((n,[a,b,c=2])=>Math.min(n,smooth(Math.hypot(x-a,y-b),c,c+.8)),1)*smooth(x,30,33)*smooth(x,90,86)*smooth(y,31.6,30.8)*smooth(y,20.6,21.8);
k.touch((x,y,z,c)=>{const u=Math.max(1-used.reduce((n,[a,b,c=2])=>Math.min(n,smooth(Math.hypot(x-a,y-b),c,c+1)),1),smooth(y,30.8,31.5)*smooth(y,36,34.6)*smooth(x,35,37)*smooth(x,88,86.6));if(u>0)z=lerp(z,2.4,u);
  const w=quarry(x,y)*smooth(c.way,.15,.7)*smooth(Math.hypot(x-79,y-28.8),2.4,3.2);if(w<=0)return z;const n=(block(x-.25,y-.2)+block(x+.25,y+.2))/2;return lerp(z,Math.min(n,z+6.5),w);});
// The same courses as squared stone, wherever nobody walks: straight edges, tops one can stand on.
for(const [id,box,limit] of [['cut-west',[32,24.4,56,31.4],22],['cut-east',[64,24.4,88,31.4],18]])k.rock((h,c)=>stacks(id,h,{box,size:[3.1,1.9],yaw:-3,skew:3,bend:.2,vary:.45,merge:.3,seed:171,bed:1.25,settle:.18,stand:[.5,4.6],round:.14,taper:.015,tilt:.012,gap:.07,miss:.08,shelf:.4,cell:.5,limit,material:'limestone-dry',where:(x,y)=>c.clear(x,y,.45)?1:0}));
k.calm([58,38,16],[40,35,10],[80,38,10],[54,48,5],[40,25,4],[52,24,4],[62,24,6],[78,23,5],[89.6,86.4,6]);

// Under the drum the brink was cut back by hand: a shaft as wide as the load, square, with a floor.
k.touch((x,y,z)=>{const d=Math.max(Math.abs(x-54)-3.2,43-y);return y<51.6&&d<.4&&z>-10.4?z+(-10.4-z)*smooth(d,.4,-.3):z;});

// Forty years of waste. It lies where the barrow was tipped, and over the brink where it was tipped too far.
const heaps=[fan({at:[37,73.6],r:6.4,rise:3.6,to:-70,open:300,seed:3}),fan({at:[50.6,74],r:6.6,rise:3.9,to:-90,open:320,seed:5}),fan({at:[82.6,73.4],r:5.6,rise:3.2,to:-90,open:300,seed:9}),
  fan({at:[59.6,88.6],r:7.4,rise:3,to:90,open:330,seed:7}),fan({at:[45,90],r:8,rise:3.2,to:100,open:330,seed:11}),fan({at:[73,88],r:6.4,rise:2.6,to:80,open:330,seed:13}),fan({at:[47.4,68.2],r:6.6,rise:4.6,to:150,open:190,seed:15})];
k.field((z,{nx,ny,X,Y,way})=>{for(let q=0;q<z.length;q++){const x=X(q%nx),y=Y((q/nx)|0);if(y>64&&y<99)for(const f of heaps)z[q]=f(x,y,z[q],{way:way[q]});}});

// The white wall. Water comes out of the rock here and leaves some of itself on everything it runs over.
const white=flowstone({line:[[106.4,35.6,2],[104,38.6,2.6],[101.8,41.4,3]],rise:5.4,lobe:1.3,spread:.7,seed:4,keep:.1}),brink=flowstone({line:[[76,47.4,2.4],[77,50,2.6],[77.4,52.6,2.4]],rise:1.6,lobe:1.1,spread:.4,seed:8,keep:.1});
k.field((z,{nx,ny,X,Y,way})=>{for(let q=0;q<z.length;q++){const x=X(q%nx),y=Y((q/nx)|0);if(x>94&&y>28&&y<48)z[q]=white(x,y,z[q],{way:way[q]});else if(x>70&&x<84&&y>44&&y<56)z[q]=brink(x,y,z[q],{way:way[q]});}});
k.beck('spring-water',[[103,40.4,2.35,1.4,1.6],[100.6,41.4,2.35,1.7,1.4],[97.7,42.8,2.35,.9,.8],[97.2,44.6,2.35,.9,.8],[97,46.8,2.35,.9,.8],[96.8,50,-5.4,1.4,1.4,.45],[95.8,53,-5.4,1.6,1.4,.45],[95.4,56.4,-5.4,1.2,1.2,.45],[95.2,59.4,-12,1.4,2]],{depth:.36,flow:.34});

// The dam of the pool runs nine metres to both sides; the cleft goes through it.
const cleftLine=curve(cleft,.6);
k.touch((x,y,z)=>{if(x<84||x>93||y<41||y>49.6)return z;const q=nearest(cleftLine,x,y);return q.d<2.4&&z>q.row[2]?lerp(q.row[2],Math.min(z,2.4),smooth(q.d,1.35,2.4)):z;});

// Level ground carries dust and mud; only the court under the frame was ever paved.
k.paint((x,y,q,m)=>{
  if(q.wet<1&&q.inside)return 'rock-wet';
  if(x>46.4&&x<62&&y>39&&y<51&&q.z>1.8)return 'slate-weathered';
  return q.slope<27?'cave-sediment':'limestone-dry';});

k.work('frame',[54,42.4],2.4,{frame:['act2-bell-frame'],'frame-axle':['act2-bell-axle'],'frame-ropes':['act2-bell-ropes']},{face:[54,70]});
k.prop('old-pin','act2-axle',[42.6,63.4,-4],{yaw:24,pad:false,state:{flag:'carried',is:false}}).prop('pin-seat','act2-axle',[65.9,45.8],{yaw:88,pad:false,airborne:true,z:2.42,state:{flag:'turning',is:true}});
k.prop('hung-a','act2-hung-rock-high',[34.6,62.6,-4],{pad:false,roof:false}).prop('hung-b','act2-hung-rock-high',[70.2,60.6,3.5],{pad:false,roof:false}).prop('hung-c','act2-hung-rock-high',[44.6,35,2.4],{pad:false,roof:false});

// The yard. What is used every day stands where a hand finds it.
k.crag('hearth',[79,28.8],[1.7,1.3,1.05],{kind:'shelf'});
k.prop('anvil-a','act2-anvil',[75.6,32.6],{yaw:16}).prop('tools-a','act2-tools',[72.4,31.4],{yaw:8}).prop('tools-b','act2-tools',[83,32.4],{yaw:-24}).prop('works-cart','cave-quarry-cart',[38.8,32.8],{yaw:74}).prop('plate','act2-old-plate',[83.8,42],{face:[76,50]}).prop('spare','log-pile',[51.4,31.8],{yaw:6}).prop('crate-a','cargo_crate',[73.4,29.8],{yaw:22});
k.prop('trough','land-trough',[76.6,30.2],{yaw:-30}).prop('ricks','land-wood-rick',[82.8,29.6],{yaw:62}).prop('bench-w','cave-workbench',[66.4,32.6],{yaw:12});
k.prop('first-scaffold','act2-flow-scaffold',[99.4,34.8],{face:[98.6,46]}).prop('split-stone','act2-wedge-block',[43.9,31.2],{yaw:-7});
k.prop('mouth-gate','cave-timber-gateway',[92.6,30],{face:[86,38],pad:false}).prop('mouth-end','cave-stone-gate-closed',[97.8,20.6],{face:[96.8,27]});
k.prop('nook-bed','act2-hideaway',[57.6,30.6],{yaw:4}).prop('nook-jars','act2-jars',[62.8,30.4],{yaw:-10});

k.prop('lamp-start','act2-lantern-post',[30.6,86.4]).prop('lamp-south','act2-lantern-post',[61.4,82.4]).prop('lamp-bridge','act2-lantern-post',[74.8,76]).prop('lamp-ledge','act2-lantern-post',[29,66.2,-4]).prop('lamp-west','act2-lantern-post',[36.6,38.4]).prop('lamp-east','act2-lantern-post',[75.8,42.6]).prop('lamp-frame','act2-lantern-post',[65,34.4]).prop('lamp-brink','act2-lantern-post',[43.6,39]).prop('lamp-mouth','act2-lantern-post',[85.6,31.6]);
k.prop('lamp-top','act2-lantern-post',[63.6,25.4,11.4],{pad:false}).prop('lamp-under','act2-lantern-post',[56.4,45.4,-10.4],{pad:false}).prop('lamp-pit','act2-lantern-post',[93.6,82.9,-1.4],{pad:false}).prop('lamp-old','act2-lantern-post',[95.2,72.8]).prop('lamp-cut','act2-lantern-post',[39.4,22.8,7.6],{pad:false}).prop('lamp-spring','act2-lantern-post',[95.6,41.6]);
k.prop('top-hoist','cave-hoist',[67.4,24.8],{face:[67.6,40],pad:false,airborne:true,z:11.42}).prop('top-crate','cargo_crate',[66.2,22.2,11.4],{yaw:18,pad:false}).prop('top-basket','cargo_basket',[55.2,23.2,11.4],{pad:false}).prop('top-bench','cut-log',[64.6,22.6,11.4],{yaw:80,pad:false});
// What was going over the edge that day, and what holds the low roof behind it.
k.prop('spoil-cart','cave-quarry-cart',[53.4,76.6],{yaw:172}).prop('spoil-logs','log-pile',[64.6,82.6],{yaw:14}).prop('roof-post-a','act2-prop-post',[46.4,85],{yaw:20}).prop('roof-post-b','act2-prop-post',[55.4,84.6],{yaw:-14}).prop('spoil-basket','cargo_basket',[78.8,76.6],{yaw:30});
k.prop('pit-seat','act2-bell-seat',[89.9,86.7,-1.4],{yaw:12,scale:.6});
k.prop('under-weight','act2-counterweight',[52.2,46.2,-10.4],{yaw:30,pad:false}).prop('under-anchor','cave-hoist-anchor',[55,49,-10.4],{yaw:-12,pad:false});

for(const [i,[x,y,f]] of [[11.4,43.6,[16,43.8]],[14.4,41,[14.6,46]],[16.8,41.4,[14.8,46]],[17.6,43.6,[13,44]]].entries())k.prop('pins-'+i,'act2-failed-pins',[x,y,-.8],{face:f,pad:false});
k.prop('pins-lamp','act2-sent-lamp',[13.6,42.6,-.8],{yaw:20,scale:1.3,pad:false}).prop('fall-lamp','act2-sent-lamp',[89.2,55.6,-5],{yaw:40,scale:1.3,pad:false}).prop('crawl-lamp','act2-sent-lamp-out',[12.7,36.2,.1],{yaw:-15,scale:1.3,pad:false}).prop('pins-tools','act2-tools',[12.2,46.2,-.8],{yaw:-30,pad:false});

k.scatter({id:'chips',of:{schist:46,rock_small:40,rock_large:14},step:1.5,scale:[.6,1.15],way:[.5,14],slope:[6,44],limit:110,veil:false,density:(x,y,a)=>y>68&&y<96&&x>30&&x<92?.34:0});
k.scree({density:.7}).cover().cavern({density:.4});

k.anchors({start:[27,87,5.2],axle:[41,64.8,-4],repair:[64,42.4,2.4],'work-mason':[65.4,40.4],'work-gilchan':[66.4,37.4],out:[89.6,34.2],exit:'out',
  'rock-a':[34.6,62.6,-4],'rock-b':[70.2,60.6,3.5],'rock-c':[44.6,35,2.4],'trace-tools':[73.6,35],'trace-log':[83.4,34.6],'trace-plate':[82.4,41],'trace-scaffold':[98.4,38.4],'trace-seat':[93.6,86.6],pins:[14.6,44.6]});
k.actor('npc-seokgong','npc-seokgong',{kind:'npc',role:'mason',look:[60,60]}).actor('npc-gilchan','npc-gilchan',{kind:'npc',role:'son',look:[60,60]});
k.anchors({'npc-seokgong':[50,81.6],'npc-gilchan':[52.4,82.8]});
k.actor('pier-warden',[69,60.2,3.5],{kind:'warden',level:13,role:'A1',look:[66,80]}).actor('ledge-picks',[33.4,64.4,-4],{kind:'picks',level:13,role:'A1',look:[24,66]});
k.actor('gulf-bat',[79.4,42],{kind:'bat',level:13,role:'B2',look:[56,80]}).actor('yard-cart',[47.4,33.4],{kind:'minecart',level:13,role:'B1',look:[34,36]});
k.actor('yard-picks',[72.6,42],{kind:'picks',level:13,role:'B1',look:[71,60]}).actor('yard-shade',[84,38.6],{kind:'shade',level:13,role:'C1',look:[70,50]});
k.actor('pier-picks',[71.6,61.6,3.5],{kind:'picks',level:13,role:'A2',look:[68,80]}).actor('pier-lantern',[70.8,58.6,3.5],{kind:'lantern',level:13,role:'A2',look:[62,79]}).actor('ledge-picks-b',[36.4,64.2,-4],{kind:'picks',level:13,role:'A1',look:[24,67]}).actor('ledge-ghost',[32.6,62.2,-4],{kind:'ghost',level:13,role:'A1',look:[22,68]}).actor('way-shade',[24.4,72,0],{kind:'shade',level:13,role:'A3',look:[34,78]});
k.actor('yard-picks-b',[50.4,35.6],{kind:'picks',level:13,role:'B1',look:[36,36]}).actor('yard-picks-c',[45,37.4],{kind:'picks',level:13,role:'B1',look:[36,38]}).actor('gulf-bat-b',[80.8,41.4],{kind:'bat',level:13,role:'B2',look:[60,80]}).actor('yard-shade-b',[80.6,40.6],{kind:'shade',level:13,role:'C1',look:[70,52]}).actor('mouth-warden',[86,35.6],{kind:'warden',level:13,role:'C1',look:[70,42]});
k.spawn('hammer-sound/3',[88,35],{kind:'picks',level:13,role:'S1'}).spawn('hammer-sound/4',[36,36.4],{kind:'mourner',level:13,role:'S1'}).spawn('over-bridge/2',[66,77.6],{kind:'hound',level:13,role:'S2'}).spawn('over-bridge/3',[73.4,74.6],{kind:'warden',level:13,role:'S2'});
k.spawn('hammer-sound/0',[31.6,35.4],{kind:'picks',level:13,role:'S1'}).spawn('hammer-sound/1',[89,38.6],{kind:'geuseundae',level:13,role:'S1'}).spawn('hammer-sound/2',[34.6,33.2],{kind:'ghost',level:13,role:'S1'});
k.spawn('over-bridge/0',[68.6,75.4],{kind:'warden',level:13,role:'S2'}).spawn('over-bridge/1',[71.8,77],{kind:'hound',level:13,role:'S2'});
k.rest([24,102.6,6.4],{name:'작업장 어귀',size:6});
k.walk('start','axle','repair').walk('npc-seokgong','work-mason').walk('npc-gilchan','work-gilchan').walk('repair','out').walk('axle','pins');
await k.build();
