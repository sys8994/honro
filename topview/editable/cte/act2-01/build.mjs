// 11장 · 외문 아래 피난처. A stream valley that narrows as it climbs, from the
// town's outer gate in the south to the falls that close it in the north.
import {chapter,form} from '../act2-kit/kit.mjs';

// A pack that lies in wait rises together when somebody comes within `radius`.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:11,title:'외문 아래 피난처',size:[108,134],play:[10,10,99,124],campaign:{behaviors:{
  'slab-hound-a':wait(15,'hunt','slab'),'slab-hound-b':wait(15,'hunt','slab'),'slab-hound-c':wait(15,'hunt','slab'),
  'west-shade':keep('knot-west',9),'west-ghost':keep('knot-west',11),
  'ledge-crow':keep('ledge-roost',14),'ledge-crow-b':keep('ledge-roost',14),
  'top-warden':keep('falls-top',8),'top-warden-b':keep('falls-top',8)}}});

// The gate stands on the saddle; both flanks climb out of the picture.
k.mass([
  [0,130,24],[30,134,20],[86,134,21],[112,128,27],[58,134,10],[38,117,17.5],[33,104,13.5],[78,117,18],[85,104,16],[44,96,8.4],[74,95,9.4],
  [46,23,18.7],[61,22.6,18.8],[42,24,18.4],[45,32,10],[61,31.6,9.6],
  [2,108,14],[0,70,18],[0,40,26],[4,8,33],[30,2,31],[56,0,29],[84,2,32],[110,8,36],
  [112,44,27],[112,76,20],[110,104,24],[98,92,15],[92,58,15],[18,44,17],[14,84,9],
]);

// The stream: over the lip, into the basin, round the bar, out by the west.
k.stream('main',[[53,2,18.2,1.7,3.2],[54,14,17.3,1.9,3],[53.2,22.6,17.1,1.6,1.8],[52.9,24.6,16.8,1.7,1.6],[52.6,26.6,8.8,2.6,2.2],[52.4,29,6.4,3.8,2.8],[51,36,5.9,5.2,3],[47,45,5.6,3.2,2.6],
  [45,54,4.5,3,2.3],[40.6,63,3.7,3.7,2.4],[36,72.4,3,3,2.6],[25,84,1.9,3.2,3.4],[14,94,.9,3.4,4],[-3,103,-.4,4,5]]);
k.pool('brow',{at:[54,14],sill:[53.2,22.2],level:17.95});
k.pool('basin',{at:[51,36],sill:[47.6,43.6],level:7.1});
k.pool('ford',{at:[41.4,61.5],sill:[37.4,69.4],level:4.75});
k.pool('lower',{at:[26,83],sill:[17,91.5],level:2.85});

// Down from the gate, along the east bank, and over to the west by the ford.
k.trail('gate-road',[[58,120,10.2],[58,113,10],[58,104,9.2],[55.6,96,7.8],[57,89.5,6.6],[62,83,6.5],[69,76,7.4]],{half:2.1});
k.trail('bank',[[57,89.5,6.6],[52,83,5.9],[50,75,5.7],[51.5,66,5.9],[55,57,6.9],[56.5,48,7.6],[60.5,40,7.7]],{half:1.6});
k.trail('west-way',[[52,83,5.9],[46.5,78.5,5.4],[41.6,73.4,4.85],[37.4,70.2,4.65],[33.4,68.8,4.95],[29.2,71,6.6],[25.6,69.2,7.9]],{half:1.5});
k.trail('west-stair',[[25.4,65,8],[22,58,9.8],[25,48,12.2],[32,40,14.2],[38,31,16.4],[43,22,18.3],[48,15,18.9]],{half:1.4});
k.trail('east-stair',[[69,76,7.4],[76,66,8.9],[77,56,10.9],[72,47,12.6],[67.5,39.5,13.4],[72.6,32,15.2],[74.6,24.4,17],[70.6,17.4,18.4],[62,14.6,18.9]],{half:1.4});

k.shelf('start',[58,104,9.2],5);
k.shelf('refuge',[73,77,7.6],{r:8.4,lip:3});
k.shelf('slab',[26,65,8],{r:5.2,lip:1.5});
k.shelf('bar',[49,60,5.7],{r:3,lip:1.4});
k.shelf('shore',[61.5,37.6,7.75],{r:3.6,lip:1.6});
k.shelf('ledge',[67,39.5,13.4],{r:3.5,lip:1.3});
k.shelf('top',[61,14.5,18.9],{r:4.4});
k.shelf('top-west',[46,13.5,18.9],{r:3.2});

// Rock that stands in the way of a straight line, and lets one jump down.
k.bluff([[56.6,25],[61,25.4],[66,29],[74,33],[84,26]],{lift:5,reach:4});
k.bluff([[27,55],[31,47],[37,38],[44,29.5],[49.6,25]],{lift:4.5,reach:4});
k.bluff([[74,52],[70,60],[64,64],[60,70]],{lift:3,reach:4});
k.ridge([[88,90,6],[84,70,8],[88,50,10]],{half:3,foot:9});
k.ridge([[12,60,7],[14,36,9]],{half:4,foot:10});

k.bridge('ford-planks',[53.8,50.6,7.8],[38.2,49.6,7.8],{style:'timber',width:2.2});
k.trail('plank-west',[[38.2,49.6,7.8],[34,53.4,8],[29,61,8]],{half:1.3});
k.trail('plank-east',[[53.8,50.6,7.8],[57,49,7.6]],{half:1.3});

k.crag('leap-rock',[41,57.6],[2.4,2,2.6],{kind:'shelf'}).crag('west-tower',[16.5,52],[4.4,4.8,9],{kind:'spire'}).crag('fall-tooth',[45.6,28.5],[3.2,2.6,8],{kind:'spire'})
  .crag('fall-tooth-e',[63.2,34.6],[2.9,1.6,6.4],{kind:'spire',yaw:30}).crag('gate-rock',[47.5,103],[3.6,3,5]).crag('refuge-rock',[85,82],[3.8,3.2,5.4]);
// Behind the falls: a way as wide as one body along the basin, and a pocket the
// water has hidden from every voice. Seen from the south there is only the rock.
k.trail('lee-way',[[60.6,36.6,7.7],[58.2,34.4,7.65],[58.6,33,7.75],[60.8,31.9,7.85],[63.4,29.7,8.05]],{half:1.15,shoulder:1,free:true});
k.trail('lee-room',[[64.4,28.6,8.1],[66.6,27.6,8.2],[69.4,27.8,8.25]],{half:2.9,shoulder:1,free:true});
k.crag('lee-screen',[69,32.8],[3.6,1.5,5],{kind:'wall',yaw:-8}).crag('lee-lintel',[66.8,25.4],[4.4,2.7,1.5],{kind:'shelf',z:14.2,yaw:6}).crag('lee-lean',[62.4,27.4],[1.8,2.2,4.6],{kind:'wall',yaw:62,lean:.2});
// A shelf nobody climbs to: one old pine, flowers, and the gate far below.
k.trail('glade-way',[[25.6,69.2,7.9],[21.4,71.8,9.2],[17.4,75.4,10.6]],{half:1.2}).shelf('glade',[15.4,77,10.8],{r:3.9,lip:1.6});
k.outcrops({count:7});
// Stones across the tail of the ford: ankle-deep.
k.touch((x,y,z)=>{const t=Math.min(1,Math.max(0,((x-41.6)*-8.2+(y-73.4)*-4.6)/88.4)),d=Math.hypot(x-41.6+8.2*t,y-73.4+4.6*t);return d<1.5?Math.max(z,4.62-.1*Math.max(0,d-.9)):z;});

// Things people made.
k.prop('outer-gate','act2-outer-gate',[58,113.4],{face:[58,100]});
k.prop('hut-a','hut',[77.5,79.5],{face:[70,74],scale:1.05}).prop('hut-b','hut',[76.4,73],{face:[69,77]}).prop('shed-a','shed',[70.5,83],{face:[72,76]});
k.prop('refuge-wood','wood_rick_v1',[81.2,76],{face:[73,76]}).prop('refuge-jar','cave-jar',[74.8,81.6]).prop('refuge-jar-b','cave-jar',[75.7,82.3],{scale:.8});
k.prop('refuge-pot','chop_block',[73.4,75.2]).prop('refuge-jige','jige',[69.4,80.2],{yaw:40});
k.prop('knot-west','act2-knot',[24,63.5],{face:[52,40],state:{flag:'cord-west',is:[false,'cut']}}).prop('knot-west-loose','act2-knot-loose',[24,63.5],{face:[52,40],state:{flag:'cord-west',is:'gathered'}});
k.prop('knot-ford','act2-knot',[50,59.2],{face:[54,40],state:{flag:'cord-ford',is:[false,'cut']}}).prop('knot-ford-loose','act2-knot-loose',[50,59.2],{face:[54,40],state:{flag:'cord-ford',is:'gathered'}});
k.prop('knot-falls','act2-knot',[66.2,37.6],{face:[56,40],state:{flag:'cord-falls',is:[false,'cut']}}).prop('knot-falls-loose','act2-knot-loose',[66.2,37.6],{face:[56,40],state:{flag:'cord-falls',is:'gathered'}});
k.prop('gate-cairn','seonang-cairn',[63.6,101.4]).prop('ledge-post','jangseung-worn',[63.2,18.6],{face:[60,30]});
// Nobody tells of these.
k.prop('lee-sign','cave-jar',[59.6,37.8],{scale:.72,yaw:.6}).prop('lee-bed','act2-hideaway',[67.9,27.6],{yaw:.12,scale:.86}).prop('lee-bed-b','act2-hideaway',[65.2,26.6],{yaw:-.25,scale:.74})
  .prop('lee-shoe','act2-straw-shoe',[67.6,30],{yaw:.9});
k.prop('glade-pine','act2-cliff-pine-a',[13.6,75],{face:[24,78],scale:1.5}).prop('glade-guard','jangseung-quiet',[16.2,74.4],{face:[22,84],scale:.8});
for(const [i,[x,y,a,z]] of [[13.6,78.2,'act2-azalea',1.15],[12.9,76.7,'act2-azalea',.9],[17.4,73.2,'act2-azalea',.9],[16.4,79,'act2-asters',1.2],[14.8,79.6,'act2-asters',1],[18.2,77,'act2-irises',1]].entries())k.prop('glade-'+i,a,[x,y],{scale:z,yaw:i*1.7,pad:false});
// The falls stay in sight from the gate: nothing tall stands in that lane.
const lane=(x,y)=>Math.abs(x-58+(104-y)*.064)<3.2+(104-y)*.05&&y>27;
const wood=(id,o)=>k.scatter({id,of:{pine_a:55,pine_b:45},step:2.7,scale:[.88,1.5],slope:[0,46],wet:[1.5,99],...o,density:(x,y,a)=>lane(x,y)?0:o.density(x,y,a)});
wood('grove',{way:[2,40],limit:130,density:(x,y)=>y>86?(y>122?.7:.58)*Math.min(1,Math.abs(x-58)/20):0});
wood('pine',{way:[1.4,26],limit:210,density:(x,y)=>y<=86?.95*form.smooth(form.fbm(x*.085+4,y*.085-2,3,41),.38,.6)+.04:0});
k.brush({density:1.2}).scree().bank({density:1.2}).cover();

// Who and where.
k.anchors({start:[58,104],exit:'falls-top','knot-west':[25.2,65],'knot-ford':[50.8,60.6],'knot-falls':[66.8,39.4],resident:[60.6,37.6],'slab-ford':[33.2,68.9],
  'falls-top':[59.6,14.6],'shelter-seat':[71,74],'trace-shelter':[73.4,76.8],'trace-shoes':[60.8,41],'trace-post':[54.4,107],'trace-cliff':[70.6,32.6],'ledge-roost':[68.4,40.6],lee:[66.2,29.4],glade:[15.8,76.8]});
k.actor('npc-resident-11',[59.5,36.6],{kind:'npc',role:'resident',look:[53,26]});
k.actor('caller',[61.4,34.8],{kind:'ghost',level:10,role:'caller',name:'부르는 혼',look:[59.5,36.6]});
// The bar: a boar in the road to stop you, two hounds in the water to go round.
k.actor('bar-boar',[53.5,70],{kind:'boar',level:10,role:'F1',look:[52,84]}).actor('bar-hound',[56,56],{kind:'hound',level:10,role:'F1',look:[52,70]}).actor('bar-hound-b',[49.6,64.6],{kind:'hound',level:10,role:'F1',look:[50,78]});
// The slab: three hounds asleep in one heap at the end of the ford; behind and
// above them something that does not leave the cord.
k.actor('slab-hound-a',[27.4,67.2],{kind:'hound',level:10,role:'W1',look:[40,80]}).actor('slab-hound-b',[25.5,67.6],{kind:'hound',level:10,role:'W1',look:[36,78]}).actor('slab-hound-c',[28.6,64.8],{kind:'hound',level:10,role:'W1',look:[42,74]});
k.actor('west-shade',[23.5,57.5],{kind:'warden',level:10,role:'W2',look:[30,70]}).actor('west-ghost',[24.6,49.5],{kind:'ghost',level:10,role:'W2',look:[30,64]});
// The refuge: two stags among the huts. The ledge: crows over the only stair.
k.actor('refuge-stag',[72,70],{kind:'stag',level:10,role:'E1',look:[68,82]}).actor('refuge-stag-b',[74.6,70.4],{kind:'stag',level:10,role:'E1',look:[66,80]});
k.actor('ledge-crow',[70.5,43],{kind:'crow',level:10,role:'E2',look:[60,60]}).actor('ledge-crow-b',[66.4,39.8],{kind:'crow',level:10,role:'E2',look:[58,56]}).actor('stair-boar',[76.8,58.6],{kind:'boar',level:10,role:'E2',look:[74,70]});
// The top: two who hold the head of the falls, a crow and a voice before them.
k.actor('top-crow',[60,19.5],{kind:'crow',level:10,role:'E3',look:[56,34]}).actor('top-warden',[63.6,17],{kind:'warden',level:10,role:'E3',look:[68,30]}).actor('top-warden-b',[56.6,15.6],{kind:'warden',level:10,role:'E3',look:[48,20]}).actor('top-ghost',[47.4,14.6],{kind:'ghost',level:10,role:'E3',look:[42,26]});
k.spawn('cut-west/0',[22.4,66.2],{kind:'shade',level:10,role:'K1'}).spawn('cut-west/1',[27.6,62],{kind:'ghost',level:10,role:'K1'});
k.spawn('cut-west/2',[28.8,66.6],{kind:'shade',level:10,role:'K1'});
k.spawn('cut-ford/0',[53.4,61.2],{kind:'shade',level:10,role:'K2'}).spawn('cut-ford/1',[52,63],{kind:'ghost',level:10,role:'K2'});
k.spawn('cut-ford/2',[48,61.2],{kind:'shade',level:10,role:'K2'});
k.spawn('cut-falls/0',[68.6,37.6],{kind:'shade',level:10,role:'K3'}).spawn('cut-falls/1',[68.8,41.6],{kind:'ghost',level:10,role:'K3'});
k.spawn('cut-falls/2',[65.4,38.6],{kind:'shade',level:10,role:'K3'});
k.rest([70,129.1,12],{name:'외문 안쪽',size:9});
k.walk('knot-falls','lee').walk('slab-ford','glade');
k.walk('start','slab-ford','knot-west').walk('start','knot-ford','resident').walk('start','knot-west','falls-top').walk('start','shelter-seat','knot-falls','falls-top');

await k.build();
