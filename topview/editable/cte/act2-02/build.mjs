// 12장 · 세 번 나온 바위. One ridge folds back on itself three times over a sea
// of white mist. On each fold stand the same rock, the same pine, the same cart.
import {chapter,form} from '../act2-kit/kit.mjs';

// What waits in the mist rises when somebody comes within `radius`, all of it at once.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:12,title:'세 번 나온 바위',size:[104,122],play:[9,9,95,113],campaign:{behaviors:{
  'mist-bat-a':wait(13,'hunt','mist'),'mist-bat-b':wait(13,'hunt','mist'),'mist-bat-c':wait(13,'hunt','mist'),
  'fold-warden':keep('sign-b',9),'fold-warden-b':keep('sign-b',9),
  'high-warden':keep('sign',8),'high-ghost':keep('sign',10)}}});
const A=[29,91,7.2],B=[67,72,12.4],C=[33,41,17.6];

k.mass([
  [0,0,20],[18,4,30],[50,0,6],[104,0,-3],[104,40,-3],[104,80,-2],[104,122,-6],[60,122,-9],[20,122,-4],[0,122,-3],[0,96,0],[0,64,4],[2,36,26],[9,22,31],
  [46,70,-1],[50,100,-3],[84,56,-1],[84,30,-2],[56,34,2],[14,70,2],[40,108,-4],[84,104,-6],[30,66,1],[88,92,-4],
]);
// The ridge itself, in one breath.
k.trail('spine',[[A[0]-1,A[1],A[2]],[40,90,8.2],[51,86.5,9.6],[60,79,11.2],[B[0],B[1],B[2]],[67.5,62,13.4],[59,54,14.7],[47,49,16],[C[0]+3,C[1]+1,C[2]],[C[0],C[1]-2,17.8]],{half:2.1,shoulder:3.4});
k.trail('north-end',[[33,39,17.8],[39,29,17.2],[49,23,13.2],[60,20,7.6],[71,19,1.4],[79,19,-1.6]],{half:1.7,shoulder:3});
k.trail('south-end',[[28,91,7.2],[20,97,4.6],[13,104,.8]],{half:1.6,shoulder:3});
k.trail('work-road',[[C[0]-1,C[1]-1,17.7],[25,35,19.6],[18.5,30.5,21.6]],{half:1.8,shoulder:2.4});
k.trail('stairs',[[B[0]+2,B[1]+1,12.4],[78,76,8.6],[84,84,4.2],[81.5,93,-.6],[73,99,-5]],{half:1.7,shoulder:2.6});
// A saddle off the stair, and a terrace nobody passes: from here the three folds
// are seen from outside, and they are one ridge.
k.trail('tally-way',[[80.2,77.8,7.5],[85.2,74.2,7.7],[89,68.4,7.6],[90.4,62,7.8]],{half:1.3,shoulder:2.4}).shelf('tally',[90,58.4,7.9],{r:4.4,lip:2.2});
k.shelf('fold-a',A,{r:7,lip:2.8}).shelf('fold-b',B,{r:7,lip:2.8}).shelf('fold-c',C,{r:7,lip:2.8});
k.shelf('mouth',[17.4,29.8,21.8],{r:4.6});
k.shelf('rim',[71,100,-5.2],{r:5.8});

k.bluff([[24,86],[34,84],[44,83],[52,79]],{lift:4,reach:4}).bluff([[74,66],[73,58],[66,49],[54,43]],{lift:4,reach:4});
// What the mist was hiding: the lip of a great hole.
k.chasm('sink',{shape:[[58,112,11]],fall:44,run:6});

k.crag('horn',[8.6,24],[5,4.6,13],{kind:'spire'}).crag('fold-a-back',[20.4,83.4],[3.4,2.6,5]).crag('fold-b-back',[76,64.6],[3.2,2.8,5.4]).crag('fold-c-back',[24.4,47.6],[3,2.6,4.6])
  .crag('lone-tooth',[88,40],[3.6,3.2,9],{kind:'spire'}).crag('lone-tooth-b',[52,66],[2.8,2.6,8],{kind:'spire'}).crag('north-tooth',[60,30],[3,2.8,8],{kind:'spire'}).crag('rim-rock',[79,103],[3.4,3,5]);

// The same four things, three times. Two of the three only look it.
const set=[['rock','act2-loop-rock',[-3.7,-2.7],0],['pine','act2-loop-pine',[4.1,-3.3],0],['cart','act2-loop-cart',[4,1.6],0],['sign','act2-signstone',[.7,-3.3],0]];
for(const [fold,at] of [['a',A],['b',B]])for(const [name,asset,[dx,dy],yaw] of set)
  k.prop(`shade-${name}-${fold}`,asset,[at[0]+dx,at[1]+dy],{yaw,state:{flag:'shade-'+fold,is:false}});
for(const [name,asset,[dx,dy],yaw] of set)k.prop(name+'-c',asset,[C[0]+dx,C[1]+dy],{yaw,...(name==='cart'&&{state:{flag:'sign',is:false}})});
k.prop('straw-shoe','act2-straw-shoe',[C[0]+1.7,C[1]-2.9],{yaw:35,pad:false});

k.prop('tally-first','act2-tally-one',[83,75.2],{yaw:.5});
k.prop('tally-a','act2-tally',[90.6,55.6],{face:[88,64]}).prop('tally-b','act2-tally',[92.6,58.6],{face:[86,60],scale:.86}).prop('tally-c','act2-tally',[87.4,55.9],{yaw:.35,scale:.74}).prop('tally-pine','act2-cliff-pine-b',[93,55.6],{face:[86,58],scale:1.5});
k.prop('work-mouth','cave-rock-portal',[14.6,27.2],{face:[22,33]}).prop('work-brace','cave-quarry-brace',[20.4,27.6],{face:[24,33]});
k.prop('rim-hoist','cave-hoist',[71.4,101.6],{face:[58,112]}).prop('rim-crate','cargo_crate',[75.4,101.6]).prop('camp-log','cut-log',[43,92.4],{yaw:20});
k.scatter({id:'ridge-pine',of:{pine_a:50,pine_b:50},step:3,scale:[.8,1.35],way:[1.8,20],slope:[0,44],limit:120,density:(x,y,a)=>a.z>4.6?.5:.12});
k.scatter({id:'hill-pine',of:{pine_a:50,pine_b:50},step:2.8,scale:[.9,1.4],way:[6,60],slope:[0,46],limit:150,density:(x,y,a)=>a.z>8?.6:a.z<0?.22:0});
k.brush({density:1.1}).scree({density:1.2}).cover({density:.6});

const off=([x,y],dx,dy)=>[x+dx,y+dy];
k.anchors({start:[27.2,93.4],'first-rock':[28.6,92.4],exit:'exit-low','sign-a':off(A,.8,-1.9),'sign-b':off(B,.8,-1.9),sign:off(C,.8,-1.9),
  out:'exit-low','exit-low':[70.6,99.6,-5.2],'exit-high':[20.4,31.2],'trace-notches':[45.4,87.2],'trace-camp':[62.4,75.6],'trace-cart':off(C,2.2,2.8),tally:[89.4,59.4]});
// One ridge, one front: what comes along it comes in a line, and falls a long way.
k.actor('road-hound',[46,87.6],{kind:'hound',level:10,role:'A1',look:[32,92]}).actor('road-hound-b',[48.4,86.4],{kind:'hound',level:10,role:'A1',look:[32,92]}).actor('road-boar',[53.6,84.8],{kind:'boar',level:10,role:'A1',look:[36,91]}).actor('road-crow',[57.6,80.6],{kind:'crow',level:10,role:'A1',look:[34,92]});
k.actor('fold-warden',[65.4,65.6],{kind:'warden',level:10,role:'B1',look:[66,76]}).actor('fold-warden-b',[63.8,71.8],{kind:'warden',level:10,role:'B1',look:[58,80]}).actor('fold-boar',[70.6,74.8],{kind:'boar',level:10,role:'B1',look:[58,80]}).actor('fold-ghost',[69.6,68.4],{kind:'ghost',level:10,role:'B1',look:[62,78]});
k.actor('mist-bat-a',[61.8,56.2],{kind:'bat',level:10,role:'M1',look:[66,66]}).actor('mist-bat-b',[60,55.2],{kind:'bat',level:10,role:'M1',look:[66,64]}).actor('mist-bat-c',[60.6,53.2],{kind:'bat',level:10,role:'M1',look:[66,62]});
k.actor('high-stag',[46,48.6],{kind:'stag',level:10,role:'C1',look:[58,54]}).actor('high-stag-b',[43.4,47],{kind:'stag',level:10,role:'C1',look:[56,53]}).actor('high-warden',[35.6,44.6],{kind:'warden',level:10,role:'C2',look:[46,48]}).actor('high-ghost',[37.2,41.2],{kind:'ghost',level:10,role:'C2',look:[42,46]});
k.spawn('shade-a/0',[25.4,89.4],{kind:'ghost',level:10,role:'S1'}).spawn('shade-a/1',[33,87.8],{kind:'ghost',level:10,role:'S1'});
k.spawn('shade-a/2',[29.4,86.2],{kind:'shade',level:10,role:'S1'});
k.spawn('shade-b/0',[63.4,70.2],{kind:'ghost',level:10,role:'S2'}).spawn('shade-b/1',[71,69],{kind:'shade',level:10,role:'S2'});
k.spawn('shade-b/2',[66.2,75.6],{kind:'ghost',level:10,role:'S2'});
k.spawn('cart/0',off(C,3.5,1.5),{kind:'minecart',level:11,elite:true,role:'S3'});
k.spawn('after-bell/0',[23.4,33.6],{kind:'picks',level:10,role:'S4'}).spawn('after-bell/1',[76.6,75.4],{kind:'lantern',level:10,role:'S4'}).spawn('after-bell/2',[83.6,85],{kind:'ghost',level:10,role:'S4'});
k.spawn('after-bell/3',[20.8,32],{kind:'picks',level:10,role:'S4'}).spawn('after-bell/4',[83,87.6],{kind:'hound',level:10,role:'S4'}).spawn('after-bell/5',[82,91.4],{kind:'lantern',level:10,role:'S4'});
k.rest([88,8,-1],{name:'안개 걷힌 자리',size:9});
k.walk('start','sign-a','sign-b','sign','exit-high').walk('sign','exit-low').walk('sign-b','tally');

await k.build();
