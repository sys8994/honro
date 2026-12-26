// 1막 3장 · 서낭나루. The river bends round three sides of a ferry village:
// a landing on the water, houses on a dry-stone terrace, a store on the bluff.
import {createLand,noise} from '../land.mjs';
import {band} from '../crag.mjs';
import {bankFacing,fieldFacing} from '../fields.mjs';

const grid={cellMeters:.8,cell:.8,width:164,height:144,origin:[-26,-12]};
const WATER=.2;
const RIVER=[[-20,112,-1.2,7,6],[-17,98,-1.2,7.4,6],[-11.5,85,-1.3,7.8,6.4],[-2,76.4,-1.4,8,7],[10,73,-1.5,8.2,7.4],[24,72.6,-1.5,8.2,8.4],[40,73.2,-1.6,8.2,8.6],[56,73.2,-1.6,8.2,8.6],[70,72,-1.6,8,7.6],[82,73,-1.5,7.8,6.4],[92,79,-1.4,7.4,6],[98,89,-1.3,7,6],[101,102,-1.2,7,6]];
const ANCHORS={start:[11.4,35.4],'p-archer':[11.2,34.4],'p-mage':[10.0,36.2],'npc-hwigyeom':[17.4,38.2],guardPost:[46.2,46.2],
  ledger:[60.2,42.2],ferry:[47,60.6],pier:[38.2,61.4],'south-bank':[30.4,57.4],mudflat:[55.4,65.4],roof:[57,24],cargo:[84,43.4],exit:[94,22],
  'midboss-stage3':[47.2,64.6],'dock-beasts':'ledger',yard:[34.6,41.2],steps:[45.4,50.6],stroke:[42.4,57.6],northRoad:[92.6,33],
  // A socket without its post, a meal without its guests; water to drink at the well and by the jars.
  'trace-socket':[14.4,34.6],'trace-supper':[49.0,44.7],'supply-well':[52.5,41.6],'supply-jars':[39.6,37.5]};
const at=name=>{let v=ANCHORS[name];while(typeof v==='string')v=ANCHORS[v];return v;};
const foe=(kind,role,x,y,look,more)=>({site:[x,y],kind,role,level:3,...(look&&{look}),...more});
const FOES={
  // Four who came down for the last boat and were taken where they stood, still facing the water.
  'site-3-patrol-0-0':foe('mourner','E1',29.4,57.0,[30,70]),'site-3-patrol-0-1':foe('human','E1',32.6,57.6,[34,70]),'site-3-patrol-0-2':foe('human','E1',34.6,55.6,[36,68]),'eco-warehouse-guard':foe('mourner','E1',26.8,55.8,[25,68]),
  // Between the houses.
  'site-3-patrol-1-0':foe('mourner','E2',40.2,40.4,[44.6,40.6],{level:4,elite:true}),'site-3-patrol-1-1':foe('mourner','E2',41.6,37.6,[44.6,38.8]),'site-3-patrol-1-2':foe('hound','E2',37.0,40.4,[42.4,39.6]),
  'map3-ferry-crow':foe('crow','E3',54.6,20.4,null,{altitudeAt:'roof',airOffset:4.4}),'site-3-patrol-2-0':foe('crow','E3',62.4,22.0,null,{altitudeAt:'roof',airOffset:4.6}),
  // Round something the river left on the gravel.
  'site-3-patrol-3-0':foe('hound','E4',66.4,58.2,[67.6,59.6]),'site-3-patrol-3-1':foe('hound','E4',68.6,57.8,[67.6,59.6]),'eco-naru-reeds-hound':foe('hound','E4',69.2,60.2,[67.6,59.6]),'site-3-patrol-3-2':foe('ghost','E4',71.8,56.4,[67.6,59.6]),
  // On the refugees' track, looking after them.
  'site-3-patrol-3-3':foe('human','E5',80.4,42.8,[90,38]),'site-3-patrol-3-4':foe('human','E5',82.6,45.0,[90,38]),'eco-roof-flank':foe('human','E5',81.6,40.2,[90,36]),
  // In the dry fields under the knoll, noses in the earth: seen from above before they have heard anything.
  'field-a':foe('boar','E6',8.6,51.7,[11,54]),'field-b':foe('boar','E6',12.2,51.4,[10,54]),'field-c':foe('hound','E6',10.4,56.0,[9,53]),
  // On the lip of the bluff by the stores, over the roofs: what they throw comes down into the yard, and nothing is behind their heels but air.
  'loft-a':foe('ghost','E7',51.4,25.4,[50,42]),'loft-b':foe('ghost','E7',60.6,25.4,[60,42]),'loft-c':foe('mourner','E7',56.2,24.6,[56,34]),
  // Three went on over the shallows and stopped where the river begins.
  'flat-a':foe('human','E8',58.8,66.4,[60,78]),'flat-b':foe('human','E8',61.4,66.9,[62,78]),'flat-c':foe('mourner','E8',63.4,65.6,[66,76]),
};
const WAVES={'dock-beasts/0':foe('hound','R1',74.6,59.2,[60,42]),'dock-beasts/1':foe('hound','R1',76.4,57.8,[60,42]),'dock-beasts/2':foe('crow','R2',69.6,14.6),'dock-beasts/3':foe('bat','R2',71.8,16.2)};
const wait=(anchor,radius)=>({mission:'wait',trigger:'approach',anchor,radius,after:'hunt'});
// The swordsman keeps the head of the steps; the four on the shore and the rest wake when someone comes near.
const BEHAVIORS={'npc-hwigyeom':{mission:'defend',anchor:'guardPost',radius:11},
  ...Object.fromEntries(['site-3-patrol-0-0','site-3-patrol-0-1','site-3-patrol-0-2','eco-warehouse-guard'].map(id=>[id,wait('south-bank',11)])),
  ...Object.fromEntries(['site-3-patrol-1-0','site-3-patrol-1-1','site-3-patrol-1-2'].map(id=>[id,wait('site-3-patrol-1-0',11)])),
  ...Object.fromEntries(['site-3-patrol-3-0','site-3-patrol-3-1','eco-naru-reeds-hound','site-3-patrol-3-2'].map(id=>[id,wait('site-3-patrol-3-0',12)])),
  ...Object.fromEntries(['site-3-patrol-3-3','site-3-patrol-3-4','eco-roof-flank'].map(id=>[id,wait('cargo',14)])),
  ...Object.fromEntries(['field-a','field-b','field-c'].map(id=>[id,wait('field-a',12)])),
  'loft-a':wait('ledger',13),'loft-b':wait('ledger',13),'loft-c':wait('roof',10),
  ...Object.fromEntries(['flat-a','flat-b','flat-c'].map(id=>[id,wait('mudflat',11)]))};

// The village's few dry fields, cut into the slope the road comes round.
const FIELDS=[[3.6,45.0],[8,45.4],[13,46.6],[17.6,49.6],[17.4,55.4],[11,59.4],[3.6,59.4]];
// The bank the houses stand on, open where the steps go down.
const BANKS=[[[29.6,46.6],[34.6,47.8],[40.0,48.4],[43.4,48.6]],[[47.8,48.6],[54.0,48.8],[61.0,48.6],[67.4,47.6],[72.6,45.8]]];
// Level ground under every roof.
const HOUSES=[[34.6,36.6,2.7],[44.8,39.0,2.5],[60.4,38.8,2.7],[70.0,37.2,2.6],[25.8,43.0,2.6],[22.6,56.2,2.9],[53.4,19.4,2.9],[61.4,19.2,2.8]];

export default function(){
  const land=createLand({grid,seed:307});
  const mass=[
    // The hill the road comes down, its shoulder and its foot at the water.
    [-26,-12,24],[-12,-12,25],[2,-12,26],[-26,2,20],[-12,2,20.5],[2,2,20],[-26,14,16.5],[-14,14,16.2],[0,14,16.4],[-26,26,13.4],[-17,27,12.6],[2,24,13.6],[-26,36,11.6],[-26,46,8.4],[-18,44,7.6],[-26,58,5.2],[-16,56,3.6],[-6,53,3.2],[-1,60,1.6],[-20,68,2.6],
    [7,46,5.0],[15,45,4.6],[8,54,2.4],[18,54,1.8],[12,61,1.3],[22,60,1.2],[17,27,11.8],[24,24,12.2],[25,34,7.6],
    // North: the mountain behind the houses.
    [16,-12,27],[34,-12,27],[52,-12,26],[70,-12,24],[86,-12,19],[100,-12,20],[105,-12,22],[16,2,20],[34,2,20.5],[52,2,19.6],[70,2,18.6],[84,2,15],[104,2,20],[14,14,16.4],[30,14,16.2],[44,12,15.4],[58,10,14.8],[72,10,14.4],[82,14,12.6],[104,14,19],
    // The store's shelf and the houses' terrace.
    [50,20,11.0],[57,24,11.0],[64,20,11.1],[70,24,10.4],[42,24,10.2],[36,27,8.6],
    [30,41,5.0],[36,44,4.5],[44,44,4.4],[52,44.6,4.4],[60,44.6,4.4],[68,44,4.6],[74,42,5.0],[40,36,5.0],[50,37,4.8],[60,37,4.8],[70,37,5.4],[33,36,6.0],
    // The landing.
    [30,53,1.9],[38,53.4,1.7],[48,54,1.6],[58,53.6,1.6],[68,53,1.8],[76,52,2.6],[34,59,1.25],[48,59,1.2],[60,59,1.2],[72,59,1.3],
    // The road's mouth and the outcrop over the bend.
    [84,43.4,6.2],[90,40,7.0],[80,34,7.4],[96,46,9.6],[88,53,8.4],[94,58,9.0],[84,60,4.6],[90,67,3.4],[105,30,15],[105,46,14],[105,62,12],[98,70,5.4],[105,78,5.6],[88,26,10.4],[98,30,10],
    // The far bank: a wooded wall across the water.
    [-4,92,7.4],[6,88,5.6],[4,100,12],[18,87,5.0],[18,97,11.4],[32,86.6,5.4],[32,96,12.4],[46,87,6.4],[46,96,13.4],[60,87,6.2],[60,97,12.8],[74,87,5.4],[74,97,11.4],[86,94,6.6],[86,102,11],[-26,84,6],[-26,100,9],[-8,102,9.6],[105,96,7],[105,103,8],
    // The camp: a brow beside the road with the whole bend below it.
    [-10,31,11.8],[-6,33,11.5],[-6.4,37.2,11.3],[-10.4,36.4,11.5],[-3.4,38.8,11.0],[-11,43.6,7.2],[-4,44.2,6.6],[2,42.8,6.8],
  ];
  const ways={
    road:[[-26,31.6,12.4,1.7],[-18,35.6,11.7,1.6],[-11,38.4,11.3,1.5],[-5,39.0,11.0,1.5],[1,37.8,10.4,1.6],[6,36.2,9.95,1.7],[11.4,35.4,9.5,1.9],[16.6,38.0,8.1,1.7],[19.6,42.4,6.4,1.6],[22.2,47.2,4.4,1.6],[26.6,51.2,2.5,1.7],[33.0,53.6,1.75,1.8],[40.4,55.2,1.6,1.9],[48.4,55.8,1.55,1.9],[57.4,55.6,1.55,1.8],[66.0,54.4,1.75,1.8],[73.4,51.6,2.9,1.7],[79.0,47.4,4.8,1.7],[84,43.4,6.2,1.9],[89.4,38.6,7.4,1.8],[92.8,32.4,8.6,1.8],[94,22,10.4,1.8],[93.6,10,12.4,1.7],[92,-2,14.6,1.7],[90,-14,17.6,1.7]],
    lane:[[16.6,38.0,8.1,1.3],[21.8,36.8,7.4,1.3],[27.4,38.6,6.0,1.4],[33.8,40.8,4.9,1.5],[40.2,42.0,4.5,1.6],[46.2,43.6,4.4,1.7],[53.4,43.6,4.4,1.6],[60.2,43.0,4.4,1.7],[67.4,41.8,4.7,1.5],[74.0,41.0,5.2,1.4],[79.4,42.2,5.8,1.4],[84,43.4,6.2,1.6]],
    climb:[[33.8,40.8,4.9,1.2],[31.0,36.6,6.2,1.2],[32.6,31.6,7.8,1.2],[37.6,27.8,9.0,1.2],[43.6,25.6,10.1,1.3],[50.4,24.8,10.8,1.5],[57,24,11.0,1.7],[64.2,24.6,10.9,1.4],[70.4,27.0,10.0,1.2],[75.0,31.0,8.6,1.2],[78.8,35.6,7.2,1.2],[82.0,40.2,6.4,1.3]],
    steps:[[46.2,46.2,4.4,1.3],[45.6,49.2,3.4,1.2],[45.2,51.8,2.1,1.3],[44.8,54.8,1.6,1.4]],
    jetty:[[40.4,55.2,1.6,1.3],[38.6,58.4,1.35,1.4],[38.2,60.4,1.3,1.5]],
    beach:[[48.4,55.8,1.55,1.4],[48.0,58.6,1.25,1.4]],
  };
  const points=[...mass,...Object.values(ways).flatMap(l=>l.filter((_,i)=>i%2===0||l.length<5).map(p=>p.slice(0,3)))];
  land.plate(points);
  for(const [name,line] of Object.entries(ways))land.way(line,{name,cart:name==='road'});
  // Heading east the north side stands higher: the terrace's stone face, then the bluff under the store.
  land.wall(BANKS[0],{lift:2.0,soft:.5,reach:2.4,ragged:.5,clear:1.5});
  land.wall(BANKS[1],{lift:2.0,soft:.5,reach:2.4,ragged:.5,clear:1.5});
  land.wall([[37.0,32.0],[42.4,30.6],[49.0,30.4],[56.0,30.8],[63.0,31.0],[69.0,32.4],[73.2,35.4]],{lift:5.0,soft:1.0,reach:5});
  land.wall([[-13,40.8],[-7,41.4],[-2,40.8],[3,39.8],[9.4,40.6],[13.0,42.6]],{lift:2.8,soft:1.0,reach:4});
  land.wall([[43,17.4],[52,15.4],[62,14.8],[72,17.4]],{lift:3.4,soft:1.3,reach:4.5});
  land.wall([[80.6,53.2],[86.0,57.4],[91.0,62.6],[97.0,65.4]],{lift:4.6,soft:1.2,reach:5});
  land.wall([[84,88.4],[72,86.2],[58,86.0],[44,86.0],[30,86.2],[16,87.2],[4,89.8]].reverse(),{lift:-5.2,soft:1.2,reach:5});
  land.terraces(FIELDS,{rise:1.15,lip:.5,wander:.7,tilt:.05});
  land.weather({swell:.7,rib:.9,bed:.9,hold:12,mask:(x,y)=>y>43&&y<63&&x>-13&&x<78?.25:1});
  land.clearing(11.4,35.6,9.5,3.8,{firm:.7}).clearing(-6.2,33.6,11.32,5.0,{firm:.22}).clearing(45.4,45.0,4.4,3.2).clearing(60.2,43.0,4.4,3.0).clearing(34.4,41.4,4.9,3.0).clearing(57,23.6,11.0,4.6,{firm:.7}).clearing(84,43.4,6.2,3.4).clearing(42.6,57.4,1.45,3.2).clearing(30.6,56.4,1.5,3.0).clearing(94,22,10.4,3).clearing(13.6,32.6,9.7,3.6,{firm:.6});
  land.tread();
  for(const [x,y,r] of HOUSES)land.shelf(x,y,r);
  land.stream(RIVER,{rough:1.6});
  // Where the river turns under the rocks it goes round on itself, and leaves there whatever it was given.
  land.stream([[88.0,71.5,-1.2,2.0,1.6],[88.0,68.6,-.62,1.9,1.4],[87.8,66.7,-.34,1.5,.9]],{rough:.4});
  land.bar([[76.8,61.0,.8,1.4],[79.4,61.7,.72,1.2],[82.2,62.0,.70,1.05],[84.6,62.3,.74,1.2],[86.8,62.8,.78,1.3],[89.0,63.4,.80,1.5],[90.6,64.8,.76,1.6],[91.2,66.8,.72,1.5]],{soft:1.0}).bar([[83.4,65.0,.85,1.6],[84.6,66.2,.72,1.3]],{soft:.8});
  // Shallows before the landing, the gravel they lead to, and the stone the boats lie at.
  land.bar([[46.6,60.4,.75,2.4],[47.2,64.2,-.14,2.7],[51.2,65.4,-.16,2.0],[55.4,65.8,.42,2.6],[60.2,66.2,.55,2.4],[64.4,65.2,.3,2.0]]);
  land.bar([[38.0,72.2,1.12,2.2],[38.9,73.4,1.12,2.0]],{soft:1.3});
  land.bar([[68.6,60.6,.7,2.2],[73.0,61.2,.6,2.0]]);
  land.ease();
  land.bridge({id:'mooring-jetty',start:[38.2,61.0],end:[38.4,71.2],width:2.1,z:1.12,style:'timber',strength:.2,ramp:2.4});
  land.pool({id:'naru-river',level:WATER,at:[-17,98],sill:[101,102],flow:[.4,0],span:90});
  land.settle();

  const crags=()=>[
    ...band({id:'bluff',line:[[36.6,31.0],[43,29.4],[50,29.2],[57,29.6],[64,30.0],[70.6,32.6]],every:5.4,half:[3.0,1.6,4.0],rise:-.12,step:.6}),
    ...band({id:'back',line:[[43,16.0],[52,13.8],[62,13.2],[72,15.6]],every:8.4,half:[3.6,2.0,4.2],rise:-.14,step:.8}),
    ...band({id:'bend',line:[[82.4,56.0],[87.4,60.4],[93.4,64.6]],every:5.6,half:[3.0,1.8,4.2],rise:-.1,step:.62}),
    ...band({id:'far',line:[[6,87.6],[20,86.0],[34,85.2],[48,85.0],[62,85.0],[76,85.8]],every:10.5,half:[4.2,2.4,4.8],rise:-.16,step:1}),
    {id:'shoulder',at:[4.0,41.2],half:[3.0,1.6,3.4],yaw:0,lean:.08,rise:-.1,step:.6},
    {id:'gate-stone',at:[88.4,47.4],half:[1.9,1.6,3.6],kind:'spire',yaw:20,lean:.06,rise:.24,step:.5},
  ];
  // What lies on the water or on posts in it.
  const afloat=(lift=0)=>({airborne:true,z:+(WATER+lift).toFixed(2)});
  const props=()=>[
    // The knoll with its stones and its posts. One of them has gone down to the water.
    {id:'knoll-cairn',asset:'seonang-cairn',x:13.8,y:31.4,rotation:.2,scale:1.35},{id:'knoll-rope',asset:'ritual_rope',x:15.6,y:32.4,rotation:.5,scale:1.2},
    {id:'knoll-post-a',asset:'jangseung-quiet',x:12.6,y:38.0,rotation:-.35,scale:1.24},{id:'knoll-socket',asset:'stump',x:15.4,y:34.6,rotation:0,scale:.62},
    {id:'knoll-altar',asset:'stone-offering-altar',x:12.2,y:32.2,rotation:0,scale:1},
    // Houses along the lane.
    {id:'house-west',asset:'hut',x:34.6,y:36.6,rotation:.10,scale:1},{id:'house-well',asset:'hut',x:44.8,y:39.0,rotation:-.06,scale:1},{id:'house-hongman',asset:'hut',x:60.4,y:38.8,rotation:.04,scale:1.02},{id:'house-east',asset:'hut',x:70.0,y:37.2,rotation:-.18,scale:1},
    {id:'house-low',asset:'hut',x:25.8,y:43.0,rotation:.5,scale:.96},{id:'boat-shed',asset:'shed',x:22.6,y:56.4,rotation:.24,scale:1},
    {id:'store-a',asset:'shed',x:53.4,y:19.2,rotation:.05,scale:1.06},{id:'store-b',asset:'shed',x:61.4,y:19.0,rotation:-.07,scale:1.02},
    {id:'lane-well',asset:'well',x:51.2,y:40.4,rotation:.3,scale:1},{id:'jars-a',asset:'jar_stand',x:39.8,y:36.0,rotation:-.2,scale:1},{id:'jars-b',asset:'jar_stand',x:65.0,y:39.6,rotation:.15,scale:1},
    {id:'supper',asset:'meal_deck',x:49.9,y:46.4,rotation:-.06,scale:1},{id:'wash-a',asset:'wash_line',x:37.4,y:45.2,rotation:.08,scale:1},{id:'wash-b',asset:'wash_line',x:65.6,y:45.0,rotation:-.12,scale:1},
    {id:'wood-a',asset:'firewood-stack',x:30.4,y:37.6,rotation:.6,scale:1.1},{id:'wood-b',asset:'firewood-stack',x:55.8,y:38.8,rotation:1.5,scale:1.1},{id:'press-a',asset:'cargo_basket',x:63.2,y:41.0,rotation:.4,scale:1},{id:'press-b',asset:'cargo_basket',x:47.8,y:41.6,rotation:1.2,scale:1},
    // Boats: two at the stone, two keel-up for tar, one run aground on the gravel.
    {id:'boat-a',asset:'boat',x:42.4,y:70.4,rotation:1.36,scale:1,...afloat()},{id:'boat-b',asset:'boat',x:34.0,y:69.0,rotation:1.72,scale:.94,...afloat()},
    {id:'boat-aground',asset:'boat',x:60.4,y:63.0,rotation:.34,scale:.98,...afloat(.1)},
    {id:'keel-a',asset:'boat_keel',x:33.2,y:52.0,rotation:.12,scale:1},{id:'keel-b',asset:'boat_keel',x:53.2,y:58.2,rotation:-.42,scale:1},
    {id:'net-a',asset:'net_rack',x:27.6,y:52.6,rotation:.5,scale:1},{id:'net-b',asset:'net_rack',x:58.2,y:58.0,rotation:-.12,scale:1},{id:'net-c',asset:'net_rack',x:63.0,y:57.0,rotation:-.34,scale:1},
    {id:'ferry-bell',asset:'bell_rack',x:43.6,y:59.0,rotation:.2,scale:1},{id:'old-pier',asset:'broken_pier',x:70.6,y:63.6,rotation:.1,scale:1,...afloat(.62)},
    ...[['cargo_crate',36.0,57.6,.2],['cargo_crate',36.9,57.2,.9],['cargo_sack',36.2,58.6,.4],['cargo_sack',35.2,58.4,1.4],['cargo_crate',54.8,60.0,.5],['cargo_basket',30.2,54.0,.3],['cargo_sack',55.4,26.2,.2],['cargo_sack',56.4,26.4,1.1],['cargo_crate',59.2,22.4,.1],['cargo_crate',66.0,21.0,.7]].map(([asset,x,y,r],i)=>({id:'freight-'+i,asset,x,y,rotation:r,scale:1})),
    // What the swordsman pulled across the road behind the last of them.
    {id:'road-cart',asset:'grain_cart',x:88.0,y:42.6,rotation:.9,scale:1},{id:'road-pale-a',asset:'palisade',x:86.0,y:39.4,rotation:-.7,scale:1},{id:'road-torch-a',asset:'pine-torch',x:85.2,y:46.4,rotation:0,scale:1.1},{id:'road-torch-b',asset:'pine-torch',x:91.6,y:36.4,rotation:0,scale:1.1},
    {id:'road-post-a',asset:'jangseung-watch',x:95.7,y:24.7,rotation:-.5,scale:1.2},{id:'road-post-b',asset:'jangseung-worn',x:91.2,y:20.8,rotation:.5,scale:1.2},{id:'road-lantern',asset:'stone_lantern',x:96.4,y:28.4,rotation:0,scale:1.1},
    ...[['erratic',16.4,60.2,1.1],['rock_large',24.8,62.6,1.0],['rock_small',29.2,62.2,1.2],['erratic',75.8,62.8,1.0],['rock_large',64.6,68.2,1.0],['rock_small',57.6,68.4,1.2],['erratic',52.2,67.8,.9],['rock_large',36.0,74.8,1.0],['rock_small',41.0,74.8,1.1],['erratic',8.6,63.2,1.2],['rock_large',2.4,66.4,1.1],['rock_large',80.0,64.4,1.1]]
      .map(([asset,x,y,scale],i)=>({id:'river-stone-'+i,asset,x,y,scale,rotation:i*1.7%6.28,slopeAdapt:true,loose:true})),
    ...[['erratic',83.5,65.0,1.75,.6],['rock_large',84.9,66.2,1.5,2.1],['rock_large',82.6,64.3,1.2,4.0],['erratic',92.6,66.0,1.2,1.4]].map(([asset,x,y,scale,rotation],i)=>({id:'eddy-stone-'+i,asset,x,y,scale,rotation,slopeAdapt:true,loose:true})),
    {id:'drift-a',asset:'deadfall',x:69.4,y:63.2,rotation:.3,scale:1.0,loose:true},{id:'drift-b',asset:'deadfall',x:14.0,y:62.0,rotation:-.4,scale:.9,loose:true},
    {id:'camp-log',asset:'cut-log',x:-10.4,y:35.4,rotation:1.0,scale:1},{id:'camp-post',asset:'jangseung-worn',x:2.6,y:38.9,rotation:-1.6,scale:1.2},
  ];
  const spots=()=>[
    ['start','서낭둑','돌무더기와 장승이 선 둑. 물이 마을을 감싸 도는 모습이 한눈에 든다.',1.2],['ledger','홍만의 움막','기록함이 있는 집.',1.5],['guard-post','축대 위 계단 머리','휘겸이 버티는 곳. 우물과 나루터 사이의 목.',1.2,'guardPost'],
    ['ferry','나루터 물목','발목까지 잠기는 얕은 물이 자갈섬으로 이어진다.',1.4],['pier','배 매는 돌로 가는 나무다리','떨어지면 깊은 물이다.',1,'pier'],['south-bank','배를 기다리던 사람들','',1.6,'south-bank'],['mudflat','자갈섬','장승의 등이 보이는 자리.',1.3],
    ['roof','벼랑 위 곳집','나루와 마을이 다 보인다. 장승의 등은 보이지 않는다.',1.8],['cargo','북문 길 어귀','',1.6],['exit','북문으로 오르는 길','',1.6],['midboss-stage3','물에 선 장승','',1.4],
  ].map(([id,name,note,r,anchor])=>({id:'draft-anchor-'+id,name,note,r,at:at(anchor??id)}));
  return {
    land,play:[3,4,100,80],seed:307,crags,props,discharge:16,
    environment:{cameraBounds:[-1,0,102,84],title:'서낭나루',climate:'pass',tileset:'yeonmok'},
    paint:(x,y,m)=>m==='grass'&&x>85.6&&x<93&&y>62.4&&y<69&&land.at(x,y)<1.02?'path':m==='grass'&&x>-10&&x<17.5&&y>44&&y<59&&noise(x*.05+1,land.at(x,y)*.87,9)>.5?'dirt':m,
    keepClear:[[84.6,62.2,1.5],[88.4,63.2,2.0],[91.0,65.6,2.4],[87.8,66.9,2.4],[-6.4,33.4,5.4],[46.4,45,3],[60.2,43,2.6],[47.2,64.4,3.6],[56,65.6,4]],
    wood:{reach:17,veil:1,step:2.9,
      trees:(x,y,{slope,level,way,want})=>{
        if(y>84)return noise(x*.075+3,y*.09,5)>.46?.85:.06; // groves along the wall across the water
        if(x<4&&y>26&&y<40)return want*.10;
        if(x>-14&&x<9&&y>38&&y<70)return want*.10; // the camp's view of the water
        if(x>4&&x<30&&y>30&&y<64)return want*.08;
        if(x>28&&x<80&&y>33&&y<64)return want*(y>50?0:.05);
        if(x>42&&x<72&&y>16&&y<32)return want*.12;
        if(level<2.4)return want*.15;
        return want*.95;
      },
      tall:(x,y,level)=>level>9?1:.7,brush:(x,y,{wet})=>wet<7?1.1:1,
      herb:(x,y,u,{wet})=>wet<7?(u<.88?'mountain-grass':'fern'):undefined},
    scene:()=>({water:{shallow:[.050,.048,.036],deep:[.016,.026,.026],open:1},walls:[...BANKS.flatMap(line=>bankFacing(land,line)),...fieldFacing(land,FIELDS)]}),
    restSpot:l=>l.id==='rest-act1-03'?{...l,name:'서낭나루 내려가는 길',note:'나루로 내려가는 길목의 솔밭 둔덕. 강이 마을을 감아 도는 모습이 처음 보인다.',rect:{x:-13.2,y:28.4,width:13.6,height:12.4}}:l,
    story:()=>({spots:spots(),campaign:{schemaVersion:1,stage:3,mapId:'act1-03-seonangnaru-v4',anchors:ANCHORS,
      placements:{ledger:'ledger','npc-hwigyeom':'npc-hwigyeom','p-archer':'p-archer','p-mage':'p-mage'},
      actorSites:{...FOES,'midboss-stage3':{role:'boss',site:[47.2,64.6],look:[46,50]},'npc-hwigyeom':{kind:'npc',role:'narrative',site:[17.4,38.2],look:[11.4,35.4]}},
      spawnSites:WAVES,behaviors:BEHAVIORS,convoy:[],triggerRadii:{},
      rest:{type:'rest',locationId:'rest-act1-03',center:[-6.6,33.2],heading:[.967,.254],
        sockets:{campfire:[-6.6,33.2],practice:[-4.3,30.6],departure:[-4.7,36.7]},arrival:{stand:[-7.8,31.6],toward:[40,58]},
        camera:{eye:[-11.0,32.0,13.3],target:[-5.4,33.5,12.35],fov:46,portrait:{eye:[-18.2,30.4,16.2],target:[-5.4,33.5,11.9],fov:57}},
        departure:{route:[[-5.56,31.81],[-3.9,33.4],[-3.1,35.8],[-1.4,38.0],[2.0,37.5],[6.5,36.1],[11.4,35.4]]}}}}),
  };
}
