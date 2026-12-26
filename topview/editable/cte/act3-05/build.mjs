// 25장 · 물 아래 묶인 이름. A store cut under a town and then let fill. Shores,
// a pier, two high rooms, and over the black water a stream that runs level.
import {chapter} from '../act2-kit/kit.mjs';


const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const SOUTH=2,PIER=3.6,EAST=3,FAR=8.4,GUT=10,HALL=12.4;
const k=chapter({stage:25,title:'물 아래 묶인 이름',size:[124,116],play:[8,10,116,105],cave:true,campaign:{behaviors:{
  'pier-archer':keep('window',7),'pier-archer-b':keep('window',7),'pier-guard':keep('window',6),
  'east-drowned':wait(12,'hunt','east'),'east-drowned-b':wait(12,'hunt','east'),'east-ghost':wait(13,'hunt','east'),
  'gutter-lantern':keep('gutter',9),'gutter-shade':wait(13,'hunt','gutter'),
  'far-guard':keep('far',9),'far-guard-b':keep('far',9),'far-archer':keep('far',12),
  'hall-mourner':wait(12,'hunt','hall'),'hall-guard':keep('corridor',9)}}});

k.cave('store',{floor:0,wall:32,shape:[{line:[[20,92,12],[56,94,13],[98,90,13]]},{line:[[26,66,17],[60,62,22],[96,62,17]]},{line:[[24,42,12],[56,36,15],[90,36,13]]},{line:[[56,24,8],[56,14,5]]},{line:[[104,94,6],[110,95,6.4]]}],soft:5,
  roof:{neck:5,hall:9.5,domes:[[60,64,24,24],[56,36,10,11],[26,46,8,10],[92,38,8,10],[96,66,9,13]],press:[{line:[[20,82],[34,84],[44,84]],half:2.6,clear:6}],teeth:44,pillars:6}});

k.shelf('south',[56,95,SOUTH],{shape:[{line:[[20,95,6],[56,95,6],[92,94,6.4]]}],lip:1.6}).shelf('pier',[60,66,PIER],{r:6.2,lip:1.2}).shelf('east',[96,64,EAST],{shape:[{line:[[95,60,8.6],[96,70,8]]}],lip:1.4,exact:true});
k.shelf('far',[90,36,FAR],{shape:[{line:[[84,36,6.6],[96,36,6.6]]},{line:[[88,31,5],[95,31,5]]}],lip:1.3,exact:true}).shelf('gutter',[26,44,GUT],{shape:[{line:[[22,46,6],[31,41,6]]}],lip:1.3,exact:true}).shelf('hall',[56,28,HALL],{shape:[{line:[[49,30,6.4],[63,30,6.4]]},{line:[[56,28,6],[56,16,4.2]]}],lip:1.3,exact:true});
k.trail('west-stair',[[17,92,SOUTH],[13.4,84,3],[12.6,74,5],[13.6,64,7],[17,55,9],[21,48,GUT]],{half:1.8,shoulder:1.8,paved:true});
k.trail('gut-hall',[[32,40,GUT],[38,35,11],[45,31,HALL]],{half:1.7,shoulder:1.8});
k.trail('east-stair',[[100,57,EAST],[106,51,4.6],[106,43,6.6],[99,37.6,FAR]],{half:1.8,shoulder:1.8,paved:true});
k.trail('quay-steps',[[34,90,SOUTH],[34.6,86,1],[35,83,.5]],{half:1.8,shoulder:1.2}).trail('to-kiln',[[96,94.6,SOUTH],[102,95,1.5],[106,95,1.2]],{half:1.8,shoulder:1.6}).shelf('kiln',[110,95,1.2],{r:4.4,lip:1.6});
k.pond('black',{shape:[{line:[[31,67,13],[40,68,12],[46,56,9],[60,49,8.6],[74,54,9.6],[76.6,66,9.6],[72,77,6.6],[60,79,5.2],[46,76,7],[38,72,10]]}],level:0,depth:6.2,shore:2.4,flow:[.03,-.05]});
// The floor of the drowned house is level, and so is the water over it.
k.touch((x,y,z)=>{const d=Math.hypot((x-38)/8.4,(y-70)/6);return d<1?Math.min(z,-4.75):d<1.35&&z<-1?Math.min(z,-4.75+(d-1)*9):z;});

k.bridge('pier-bridge',[58.6,89.4,SOUTH],[60,71.8,PIER],{style:'cave-slab',width:2.8});
k.prop('house-under','act3-tile-house',[38,69.4],{face:[36,86],pad:false,airborne:true,z:-4.7}).prop('house-lamp','act3-paper-lamp',[34,74.4],{pad:false,airborne:true,z:-4.7}).prop('house-jars','cave-jar',[43,73.4],{pad:false,airborne:true,z:-4.7}).prop('house-wall','act3-yard-wall',[33,65.4],{yaw:90,pad:false,airborne:true,z:-4.7});

// Posts driven in pairs: to stand at one is to stand at the other.
for(const [id,at,face] of [['stake-east-a',[86,90.6],[96,80]],['stake-east-b',[92,69.6],[80,80]],['stake-gut-a',[56.4,62.4],[40,50]],['stake-gut-b',[30.6,45.4],[50,60]],['stake-hall-a',[82.6,39.6],[66,34]],['stake-hall-b',[65.6,32.6],[80,40]]])k.prop(id,'act3-stake',at,{face});

k.prop('east-store','act3-storehouse',[99,56.4],{face:[96,74]}).prop('far-room','act3-watch-room-cold',[92,30.6],{face:[90,44]}).prop('gut-house','cave-lean-house',[21,41.4],{face:[28,48]}).prop('gut-wheel','act2-sluice-wheel',[27.4,41.6],{face:[27,50]});
// They built it as they built the ice stores: ribs of granite, and the hill on top.
for(const [i,y] of [30.4,26.8,23.2].entries())k.work('rib-'+i,[56,y],HALL,{stone:['act3-ice-arch']},{face:[56,60],part:'rib'});
for(const [i,x] of [43,49,68,74,80].entries())k.work('quay-'+i,[x,88.6],SOUTH-1.9,{stone:['act3-revet-low']},{face:[x,60],floor:true,part:'quay'});
for(const [i,[x,y,z]] of [[40,95,SOUTH],[46,95.4,SOUTH],[52,95,SOUTH],[64,95.2,SOUTH],[70,94.8,SOUTH],[53,30,HALL],[59,30,HALL],[56,25.8,HALL],[84,37.4,FAR],[90,37,FAR],[91,66,EAST],[97,66.4,EAST]].entries())k.work('flags-'+i,[x,y],z,{stone:['act3-paving']},{face:[x,y+20],part:'flags'});
k.twin('hall-gate',['cave-stone-gate-closed','cave-stone-gate-open'],[56,20.6],{face:[56,40],flag:'open'});
const flume=[[37,42.4],[43,40.6]];for(const [i,[x,y]] of flume.entries())k.work('flume-'+i,[x,y],GUT+.9-i*.12,{part:['act3-flume'+(i?'-broken':'')]},{face:[x+6,y+20],part:'flume'});
k.prop('goods-a','act3-goods-a',[90.6,60],{yaw:20}).prop('goods-b','act3-goods-b',[101.6,66],{yaw:-30}).prop('goods-c','act3-goods-a',[95.6,75],{yaw:70}).prop('goods-d','act3-goods-b',[64.6,67.4],{yaw:10}).prop('goods-e','act3-goods-a',[56.6,67.6],{yaw:-24}).prop('goods-f','act3-goods-b',[88,41],{yaw:40}).prop('goods-g','act3-goods-a',[44,92],{yaw:8}).prop('goods-h','act3-goods-b',[72,97],{yaw:-12});
k.prop('tags','act3-tag-rack',[93.6,65.6],{face:[90,74]}).prop('spoons','act3-spoons',[99.6,71.4],{face:[92,74]}).prop('shelf-far','act3-bookshelf-b',[85.6,31.4],{face:[86,44]}).prop('hoist','cave-hoist',[76,91],{yaw:0}).prop('cart','act3-load-cart',[24,96.6],{yaw:80}).prop('kiln-jars','act2-jars',[110.4,92.8],{yaw:20}).prop('last-table','act3-soban',[111.6,97.4]);
for(const [i,[x,y]] of [[28,90.4],[50,91],[80,95.4],[62.6,61.8],[92,58],[103,62],[97,41.4],[24,49],[50,33.8],[62,24.6],[107.6,92.6]].entries())k.prop('lamp-'+i,i%3?'act2-lantern-post':'act3-paper-lamp',[x,y]);
k.work('flat-boat',[46,78],-.32,{hull:['act3-ferry']},{face:[60,80],stand:true});
k.hang({on:'store-roof',count:16}).scree({density:.4}).cavern({density:.4}).fungi({density:.35});

k.anchors({start:[18,94.4],landing:[84,93],window:[59,67.6],east:[93.6,71.4],gutter:[28,45.6],far:[88,38.6],corridor:[56,26],exit:[56,16],out:'exit',house:[35,83.6],
  'east-a':[84.6,91.8],'east-b':[90.6,71],'gut-a':[57.6,63.8],'gut-b':[29.6,47],'hall-a':[81.6,38.2],'hall-b':[64.4,31],wheel:[27.6,43.6],bar:[92,34.4],'over-water':[60,60.6],
  'trace-tags':[92.8,67.4],'trace-jars':[108.6,95.6],'trace-spoons':[98.6,72.8],'trace-shelf':[86,33.4]});
k.actor('pier-archer',[60.4,61.8],{kind:'sealArcher',level:16,role:'A2',look:[58,90]}).actor('pier-archer-b',[63.6,64.6],{kind:'sealArcher',level:16,role:'A2',look:[60,90]}).actor('pier-guard',[60,69.6],{kind:'sealGuard',level:16,role:'A2',look:[58,90]});
k.actor('shore-ghost',[42,95],{kind:'ghost',level:16,role:'A1',look:[20,95]}).actor('shore-shade',[48,97.4],{kind:'shade',level:16,role:'A1',look:[20,95]}).actor('shore-drowned',[37,88.4],{kind:'drowned',level:16,role:'A1',look:[20,95]});
k.actor('east-drowned',[97,72.6],{kind:'drowned',level:16,role:'B1',look:[88,72]}).actor('east-drowned-b',[100.4,63],{kind:'drowned',level:16,role:'B1',look:[90,70]}).actor('east-ghost',[95,62.6],{kind:'ghost',level:16,role:'B1',look:[90,72]});
k.actor('gutter-lantern',[31.4,39.6],{kind:'lantern',level:16,role:'B2',look:[18,54]}).actor('gutter-shade',[24.4,45],{kind:'shade',level:16,role:'B2',look:[17,56]});
k.actor('far-guard',[93.6,38],{kind:'sealGuard',level:16,role:'B3',look:[104,44]}).actor('far-guard-b',[96.6,35.6],{kind:'sealGuard',level:16,role:'B3',look:[105,44]}).actor('far-archer',[84.6,35],{kind:'sealArcher',level:16,role:'B3',look:[100,40]});
k.actor('hall-mourner',[52,28.6],{kind:'mourner',level:16,role:'C1',look:[46,32]}).actor('hall-guard',[58,24.6],{kind:'sealGuard',level:16,role:'C1',look:[58,40]});
k.spawn('from-water/0',[36,88],{kind:'drowned',level:16,role:'S1'}).spawn('from-water/1',[57,70],{kind:'drowned',level:16,role:'S1'}).spawn('from-water/2',[91,73.4],{kind:'drowned',level:16,role:'S1'});
k.spawn('from-hall/0',[52,31.6],{kind:'ghost',level:16,role:'S2'}).spawn('from-hall/1',[62,29],{kind:'shade',level:16,role:'S2'}).spawn('from-hall/2',[57,23.4],{kind:'mourner',level:16,role:'S2'});
// Water that runs level: over the middle of the basin to the east, and low before
// the stores back to the west.
k.veil('high-run',[30,52],[86,50],{z:[7.4,10.6],half:1.5,pull:0,drift:[30,0],until:'turned'}).veil('low-run',[88,79],[66,80],{z:[2.4,5],half:1.4,pull:0,drift:[-26,0],until:'turned'});
k.rest([13,109,3],{practice:false,name:'계단 아래 첫 바닥',size:6});
k.walk('start','landing','window').walk('start','gutter','corridor').walk('east','far').walk('start','house').walk('landing','trace-jars').walk('corridor','exit');
await k.build();
