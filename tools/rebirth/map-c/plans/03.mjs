// 1막 3장 · 서낭나루. The river bends round three sides of a ferry village:
// a landing on the water, houses on a dry-stone terrace, a store on the bluff.
// Where the bend strikes the hill the water has cut a cliff in leaning beds, and people have cut a way along it.
// It drops what it carries inside the bend: an island, a bar with a dead arm behind it. A brook comes down from the
// wood where the boats are built; over everything lies a back of bare rock from which all of it is seen at once.
import * as eco from '../ecology.mjs';
import {createLand,noise,smooth,lerp,curve,nearest,within,fbm} from '../land.mjs';
import {erode,dome,corestones,shelter} from '../../../../topview/editable/cte/landform/relief.mjs';
import {blockwork} from '../../../../topview/editable/cte/landform/landform.mjs';

const grid={cellMeters:.8,cell:.8,width:164,height:144,origin:[-26,-12]};
const WATER=.2;
const RIVER=[[-20,112,-1.2,7,6],[-17,98,-1.2,7.4,6],[-11.5,85,-1.3,7.8,6.4],[-2,76.4,-1.4,8,7],[10,73,-1.5,8.2,7.4],[24,72.6,-1.5,8.2,8.4],[40,73.2,-1.6,8.2,8.6],[56,73.2,-1.6,8.2,8.6],[70,72,-1.6,8,7.6],[82,73,-1.5,7.8,6.4],[92,79,-1.4,7.4,6],[98,89,-1.3,7,6],[101,102,-1.2,7,6]];
// [x, y, level of the water, half width, reach of the banks]: steps and small falls down to the dead arm of the river.
const BROOK=[[31,-10,19.6,.6,2.4],[30.2,-3,19.6,.6,2.4],[29.8,-1.4,18.0,.6,2.2],[29.6,3.6,18.0,.6,2.2],[29.2,5.2,16.3,.8,2.2],[28.6,10.6,16.3,.8,2.0],[28.2,12.2,14.8,.7,2.0],[27.4,15.6,14.8,.7,2.0],[27.0,17.0,13.2,.7,2.0],[26.4,20.2,13.2,.7,2.0],
  [26.1,21.6,11.9,.8,1.8],[25.6,24.6,11.9,.9,1.6],[25.3,26.0,8.3,2.0,1.6],[25.0,29.6,8.3,2.1,1.8],[24.6,31.6,6.5,.9,1.8],[23.6,38.4,6.5,.8,1.8],[23.1,39.8,5.4,.8,1.6],[22.8,41.8,5.4,.8,1.6],[22.3,43.2,4.5,.9,1.6],[18.7,46.9,4.5,.8,1.6],[18.3,48.4,3.3,.8,1.6],[18.4,50.6,3.3,.8,1.6],[18.5,52.0,1.5,.8,1.6],[18.5,54.6,1.5,.8,1.6],[18.2,56.2,.75,.8,1.6],[17.0,59.0,.75,.8,1.6],[15.8,60.4,.2,1.0,1.8],[13.6,62.0,.2,1.4,1.8]];
// Sand the river has laid across its old mouth, and what is left of the water behind it.
const SPIT=[[24.6,61.6,.98,1.6],[20.0,64.4,.95,1.5],[14.6,66.6,.92,1.6],[9.0,67.8,.85,1.7],[3.6,68.2,.8,1.6],[-3,67.6,.9,1.6]];
const SLACK=[[16.4,61.0,-.35,1.3,1.4],[12.6,62.6,-.5,2.2,1.6],[7.8,63.6,-.5,2.3,1.6],[3.0,63.6,-.35,1.9,1.6],[-1.4,62.8,-.2,1.3,1.6]];
// The river island, head to tail.
const ISLE=[[56.4,65.9,.5,2.4],[60.6,66.6,.72,2.9],[65.2,68.2,1.0,3.3],[69.6,70.2,1.05,3.1],[73.4,72.2,.8,2.5],[76.6,74.4,.42,1.5]];
// The cliff the bend has cut, from its low end; [x,y] of its foot.
const CLIFF=[[75.6,54.6],[79.4,57.4],[83.4,59.4],[87.6,60.3],[91.6,61.4],[95.4,63.8]];
const BLUFF=[[36.6,32.2],[40.6,30.6],[45.2,31.2],[49.6,29.4],[53.6,29.0],[57.4,30.6],[62.6,30.2],[67.4,31.8],[73.2,35.6]];
// The wall across the water: bays and noses, one ravine, one place where it has come down.
const FAR=[[4,90.4],[11,86.6],[17,85.6],[22,88.8],[28,90.6],[34,87.0],[41,84.8],[47,85.4],[51,89.4],[56,89.8],[60,85.8],[67,84.8],[74,87.6],[84,88.8]],RAVINE=[[53.2,84.4,.4,1.4,3],[53.6,90,4.0,1.0,3.6],[51.4,97,9.5,.9,4],[53,104,14,.8,4]];
const spit=curve(SPIT,1);
// Pines that were to be the boat, and the trough their trunks were dragged along.
const STUMPS=[[2.4,5.8,1.0],[5.4,3.4,.8],[4.6,8.6,.95],[1.2,9.4,.9],[8.6,3.0,.85]],DRAG=[[2.6,6.6],[5.6,8.2],[8.6,11.2],[11.4,13.0]];
const DECK=[[8.6,17.4],[9.2,8.6],[15.4,6.2],[22.0,8.8],[22.6,16.0],[15.4,18.0]];
// Kitchen plots in ridge and furrow, two rows of the grid to a ridge; between them the wet bed the spring's overflow feeds.
const PLOTS=[[[46.6,50.2],[52.0,50.2],[51.8,53.3],[47.4,53.3]],[[57.2,50.0],[67.0,49.7],[66.2,52.6],[57.2,53.3]],[[36.6,50.0],[42.6,50.2],[42.4,52.5],[37.6,52.4]]];
const CRESS=[[52.8,50.6],[56.2,50.6],[56.3,52.3],[52.8,52.3]];
const RUNNEL=[[53.0,33.0],[54.6,35.8],[54.2,39.0],[53.6,42.0],[53.8,45.4],[54.4,48.0]],DRAIN=[[54.6,53.2],[54.9,55.6],[54.4,58.0],[54.7,61.2]];
const HEAP=[10.3,31.2];
const GROTTO=[52.2,31.4];
const DOME={at:[39.6,10.6],r:[10.2,6.8],yaw:-8,rise:3.2,sheets:3,lift:1.3,seed:31,keep:.3};
const ANCHORS={start:[11.4,35.4],'p-archer':[11.2,34.4],'p-mage':[10.0,36.2],'npc-hwigyeom':[17.4,38.2],guardPost:[46.2,46.2],
  ledger:[60.2,42.2],ferry:[47,60.6],pier:[38.2,61.4],'south-bank':[30.4,57.4],mudflat:[55.4,65.4],roof:[57,24],cargo:[84,43.4],exit:[94,22],
  'midboss-stage3':[47.2,64.6],'dock-beasts':'ledger',yard:[34.6,41.2],steps:[45.4,50.6],stroke:[42.4,57.6],northRoad:[92.6,33],
  // A socket without its post, a meal without its guests; water to drink at the well and by the jars.
  'trace-socket':[14.4,34.6],'trace-supper':[49.0,44.7],'supply-well':[52.5,41.6],'supply-jars':[39.6,37.5]};
const at=name=>{let v=ANCHORS[name];while(typeof v==='string')v=ANCHORS[v];return v;};
const foe=(kind,role,x,y,look,more)=>({site:[x,y],kind,role,level:3,...(look&&{look}),...more});
const FOES={
  // Four who came down for the last boat and were taken where they stood, still facing the water.
  'site-3-patrol-0-0':foe('mourner','E1',29.4,57.0,[30,70]),'site-3-patrol-0-1':foe('human','E1',32.6,57.6,[34,70]),'site-3-patrol-0-2':foe('human','E1',34.6,55.6,[36,68]),
  // Between the houses.
  'site-3-patrol-1-0':foe('mourner','E2',40.2,40.4,[44.6,40.6],{level:4,elite:true}),'site-3-patrol-1-1':foe('mourner','E2',41.6,37.6,[44.6,38.8]),'site-3-patrol-1-2':foe('hound','E2',37.0,40.4,[42.4,39.6]),
  'map3-ferry-crow':foe('crow','E3',54.6,20.4,null,{altitudeAt:'roof',airOffset:4.4}),'site-3-patrol-2-0':foe('crow','E3',62.4,22.0,null,{altitudeAt:'roof',airOffset:4.6}),
  // Round something the river left on the gravel.
  'site-3-patrol-3-0':foe('hound','E4',66.4,58.2,[67.6,59.6]),'site-3-patrol-3-1':foe('hound','E4',68.6,57.8,[67.6,59.6]),'site-3-patrol-3-2':foe('ghost','E4',71.8,56.4,[67.6,59.6]),
  // On the refugees' track, looking after them.
  'site-3-patrol-3-3':foe('human','E5',80.4,42.8,[90,38]),'site-3-patrol-3-4':foe('human','E5',82.6,45.0,[90,38]),
  // In the dry fields under the knoll, noses in the earth: seen from above before they have heard anything.
  'field-a':foe('boar','E6',8.4,49.8,[11,52]),'field-b':foe('boar','E6',12.0,49.9,[10,53]),'field-c':foe('hound','E6',11.4,54.0,[9,51]),
  // On the lip of the bluff by the stores, over the roofs: what they throw comes down into the yard, and nothing is behind their heels but air.
  'loft-a':foe('ghost','E7',51.4,25.4,[50,42]),'loft-c':foe('mourner','E7',56.2,24.6,[56,34]),
  // Three went on over the shallows and stopped where the river begins.
  'flat-a':foe('human','E8',58.8,66.4,[60,78]),'flat-b':foe('human','E8',61.4,66.9,[62,78]),'flat-c':foe('mourner','E8',63.4,65.6,[66,76]),
};
const WAVES={'dock-beasts/0':foe('hound','R1',74.6,59.2,[60,42]),'dock-beasts/1':foe('hound','R1',76.4,57.8,[60,42]),'dock-beasts/2':foe('crow','R2',69.6,14.6),'dock-beasts/3':foe('bat','R2',71.8,16.2)};
const wait=(anchor,radius)=>({mission:'wait',trigger:'approach',anchor,radius,after:'hunt'});
// The swordsman keeps the head of the steps; the four on the shore and the rest wake when someone comes near.
const BEHAVIORS={'npc-hwigyeom':{mission:'defend',anchor:'guardPost',radius:11},
  ...Object.fromEntries(['site-3-patrol-0-0','site-3-patrol-0-1','site-3-patrol-0-2'].map(id=>[id,wait('south-bank',11)])),
  ...Object.fromEntries(['site-3-patrol-1-0','site-3-patrol-1-1','site-3-patrol-1-2'].map(id=>[id,wait('site-3-patrol-1-0',11)])),
  ...Object.fromEntries(['site-3-patrol-3-0','site-3-patrol-3-1','site-3-patrol-3-2'].map(id=>[id,wait('site-3-patrol-3-0',12)])),
  ...Object.fromEntries(['site-3-patrol-3-3','site-3-patrol-3-4'].map(id=>[id,wait('cargo',14)])),
  ...Object.fromEntries(['field-a','field-b','field-c'].map(id=>[id,wait('field-a',12)])),
  'loft-a':wait('ledger',13),'loft-c':wait('roof',10),
  ...Object.fromEntries(['flat-a','flat-b','flat-c'].map(id=>[id,wait('mudflat',11)]))};

// The village's few dry fields, cut into the slope the road comes round.
// Three steps and a wet bed at the bottom; the edges run whole from the hill to the brook.
const FIELDS=[[-3,45.6],[3,45.2],[8,45.4],[13,46.0],[16.6,47.4],[16.4,54.4],[15.4,59.0],[3,59.6],[-3,58]];
const EDGES=[[[-2.6,48.9],[1.6,48.9],[5.4,48.3],[9.4,47.6],[13.2,47.6],[16.4,48.4]],[[-2.6,52.7],[1.2,53.0],[5.2,52.6],[9.0,51.7],[12.6,51.7],[16.6,52.6]],[[-2.6,56.8],[1.4,56.6],[5.6,56.0],[9.6,55.9],[13.0,56.4],[16.0,57.0]]];
const STEPS=[5.0,3.75,2.45,1.2],PADDY=[[6.8,57.4],[13.6,57.4],[13.4,59.0],[7.4,59.0]];
// The bank the houses stand on, open where the steps go down.
const BANKS=[[[29.6,46.6],[34.6,47.8],[40.0,48.4],[43.4,48.6]],[[47.8,48.6],[54.0,48.8],[61.0,48.6],[67.4,47.6],[72.0,46.2]]];
// Where the bank runs out: a back of rock the two roads go round.
const KNOLL={at:[74.0,45.9],r:[3.4,2.3],yaw:-24,rise:1.9,sheets:2,lift:.7,seed:71,keep:.3};
// Level ground under every roof.
const HOUSES=[[34.6,36.6,2.7],[44.8,39.0,2.5],[60.4,38.8,2.7],[70.0,37.2,2.6],[27.0,43.4,3.0],[22.6,56.2,2.9],[52.4,20.4,3.0],[61.4,19.2,2.8],[80.2,6.2,3.2],[15.4,11.2,4.8]];

// Half the ground a thing needs to stand on, metres; and small things that stand on a slope.
const BULK={hut:3.2,shed:3.4,'act4-bones':4.9,'act3-straw-house-b':3.5,boat:2.6,boat_keel:1.6,net_rack:1.7,'log-pile':1.7,'act2-thick-tree':1.8,'act2-willow-old':1.2,'land-dolmen':2.3,stump:.35,'act3-brazier':.6,'tavern-daybed':1,scarecrow:.4,'act2-lantern-post':.4,'act2-cloud-pine':2.2,'land-straw-hut':2.0,'seonang-cairn':1.1,seonang_dol:2.2,'act2-cairn':.8,'act2-jars':1.4,'land-field-dyke-b':2.1,jar_stand:1.3,bell_rack:1.5,stone_lantern:.8,rice_stook:.7,'act2-drying-rack':1.3,'cut-log':.9,'jangseung-worn':.7,'pine-torch':.6,ritual_rope:1.2};
const SEAT=new Set(['knoll-socket','knoll-pine','felled-cord','cliff-pine-a','cliff-pine-b','foot-rope','isle-sotdae-a','isle-sotdae-b','spring-altar','spring-trough','inn-persimmon','inn-lamp','yard-tools','yard-block']);

const FENCES=[{curve:true,gaps:[],id:'plot-hedge-c',points:[[36.8,52.7],[39.6,53.0],[42.8,53.0],[43.4,51.4]],style:'brush',surfaceId:'ground'},{curve:true,gaps:[],id:'plot-hedge-a',points:[[46.7,50.8],[47.0,53.0],[49.4,53.8],[52.0,53.6]],style:'brush',surfaceId:'ground'},{curve:true,gaps:[],id:'plot-hedge',points:[[57.6,53.7],[60.6,53.75],[63.6,53.3],[66.6,52.6],[67.8,51.0]],style:'brush',surfaceId:'ground'},{curve:true,gaps:[],id:'west-yard-screen',points:[[42.1,45.5],[42.4,46.2],[42.0,47.1]],style:'brush',surfaceId:'ground'},{curve:true,gaps:[[1.9,3.45]],id:'store-yard-screen',points:[[28.5,42.4],[30.2,40.8],[33,40.9],[34.5,43.4]],style:'brush',surfaceId:'ground'}];

// Dry stone against a cut, laid for its whole length: where the bank runs out the stones grow small with it. [x, y, height, turn, length, rise, lean]
function dressed(land,line,{miss=[],clear=.7}={}){
  const l=curve(line,.25),out=[],fall=(x,y,e=.45)=>{const a=land.at(x+e,y)-land.at(x-e,y),b=land.at(x,y+e)-land.at(x,y-e),n=Math.hypot(a,b)||1;return [-a/n,-b/n,n/(2*e)];};
  for(let i=2;i<l.length-1;){
    const [x,y]=l[i],a=l[Math.max(0,i-3)],b=l[Math.min(l.length-1,i+3)],n=Math.hypot(b[0]-a[0],b[1]-a[1])||1,ux=-(b[1]-a[1])/n,uy=(b[0]-a[0])/n;
    let best=[0];for(let d=-1.8;d<=1.8;d+=.2){const f=fall(x+ux*d,y+uy*d)[2];if(f>best[0])best=[f,x+ux*d,y+uy*d];}
    if(best[0]<.42||miss.some(([p,q,m])=>Math.hypot(x-p,y-q)<m)||land.wayAt(best[1],best[2]).d<clear){i+=2;continue;}
    const [,cx,cy]=best,[dx,dy]=fall(cx,cy),walk=k=>{let d=0;while(d<2&&fall(cx+k*dx*(d+.15),cy+k*dy*(d+.15))[2]>.3)d+=.15;return d;},down=walk(1),up=walk(-1);
    const z=land.at(cx+dx*down,cy+dy*down),rise=land.at(cx-dx*up,cy-dy*up)-z;
    if(rise<.22){i+=2;continue;}
    const long=rise<.75?1.3:2.4;out.push([cx+dx*down,cy+dy*down,z,Math.atan2(dx,dy),long*1.1,rise,down+up].map(v=>+v.toFixed(2)));i+=Math.round(long/.25);
  }
  return out;
}

// The same for a step cut along `line`, its low side to the right of travel: one even face from end to end, lower where a path goes through.
function stepped(land,line){
  const l=curve(line,.25),out=[];
  for(let i=2;i<l.length-2;){
    const at=k=>{const [x,y]=l[k],a=l[Math.max(0,k-4)],b=l[Math.min(l.length-1,k+4)],n=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=-(b[1]-a[1])/n,dy=(b[0]-a[0])/n,z=land.at(x+dx*.85,y+dy*.85);return [x+dx*.72,y+dy*.72,z,Math.atan2(dx,dy),land.at(x-dx*.2,y-dy*.2)-z];};
    let long=2.4,[x,y,z,turn,rise]=at(Math.min(l.length-3,i+4));if(rise<.95){long=1.2;[x,y,z,turn,rise]=at(Math.min(l.length-3,i+2));}
    if(rise>.24&&land.wayAt(x,y).d>.75)out.push([x,y,z,turn,long*1.1,Math.min(rise,1.28),.8].map(v=>+v.toFixed(2)));
    i+=Math.round(long/.25);
  }
  return out;
}

export default function(){
  const land=createLand({grid,seed:307});
  const mass=[
    // The hill the road comes down, its shoulder and its foot at the water.
    [-26,-12,24],[-12,-12,25],[2,-12,26],[-26,2,20],[-12,2,20.5],[2,2,20],[-26,14,16.5],[-14,14,16.2],[0,14,16.4],[-26,26,13.4],[-17,27,12.6],[2,24,13.6],[3.4,31.2,11.2],[-26,36,11.6],[-26,46,8.4],[-18,44,7.6],[-26,58,5.2],[-16,56,3.6],[-6,53,3.2],[-1,60,1.6],[-20,68,2.6],
    [7,46,5.0],[15,45,4.6],[8,54,2.4],[18,54,1.8],[12,61,1.3],[22,60,1.2],[17,27,11.8],[24,24,12.2],[25,34,7.6],
    // North: the mountain behind the houses.
    [16,-12,27],[34,-12,27],[52,-12,26],[70,-12,24],[86,-12,19],[100,-12,20],[105,-12,22],[16,2,20],[34,2,20.5],[52,2,19.6],[70,2,18.6],[84,2,15],[104,2,20],[14,14,16.4],[30,14,16.2],[44,12,15.4],[58,10,14.8],[72,10,14.4],[82,14,12.6],[104,14,19],
    // The store's shelf and the houses' terrace.
    [50,20,11.0],[57,24,11.0],[64,20,11.1],[70,24,10.4],[42,24,10.2],[36,27,8.6],
    [30,41,5.0],[36,44,4.5],[44,44,4.4],[52,44.6,4.4],[60,44.6,4.4],[68,44,4.6],[74,42,5.0],[40,36,5.0],[50,37,4.8],[60,37,4.8],[70,37,5.4],[33,36,6.0],
    // The landing.
    [30,53,1.9],[38,53.4,1.7],[48,54,1.6],[58,53.6,1.6],[68,53,1.8],[76,52,2.6],[34,59,1.25],[48,59,1.2],[60,59,1.2],[72,59,1.3],
    // The road's mouth and the outcrop over the bend.
    [84,43.4,6.2],[90,40,7.0],[80,34,7.4],[97,46,11.4],[83,53.6,8.6],[88,55,11.6],[93,55.6,12.8],[99,58,12.6],[105,30,15],[105,46,14],[105,62,13],[105,72,10],[104,80,8],[88,26,10.4],[98,30,10],
    // The far bank: a wooded wall across the water.
    [-4,92,8.4],[6,88,7.6],[4,100,14],[18,87,8.0],[18,97,15.4],[32,86.6,9.4],[32,96,17.4],[46,87,10.4],[46,96,18.4],[60,87,8.2],[60,97,16],[74,87,6.4],[74,97,12.4],[86,94,6.6],[86,102,11],[-26,84,6],[-26,100,9],[-8,102,9.6],[105,96,7],[105,103,8],
    // The camp: a brow beside the road with the whole bend below it.
    [-10,31,11.8],[-6,33,11.5],[-6.4,37.2,11.3],[-10.4,36.4,11.5],[-3.4,38.8,11.0],[-11,43.6,7.2],[-4,44.2,6.6],[2,42.8,6.8],
  ];
  const ways={
    road:[[-26,31.6,12.4,1.7],[-18,35.6,11.7,1.6],[-11,38.4,11.3,1.5],[-5,39.0,11.0,1.5],[1,37.8,10.4,1.6],[6,36.2,9.95,1.7],[11.4,35.4,9.5,1.9],[16.6,38.0,8.1,1.7],[19.2,42.2,5.5,1.6],[20.4,44.7,4.35,1.6],[21.6,47.2,4.9,1.6],[24.2,49.8,3.9,1.6],[27.4,51.8,2.6,1.7],[33.0,53.6,1.75,1.8],[40.4,55.2,1.6,1.9],[48.4,55.8,1.55,1.9],[57.4,55.6,1.55,1.8],[66.0,54.4,1.75,1.8],[73.4,51.6,2.9,1.7],[79.0,47.4,4.8,1.7],[84,43.4,6.2,1.9],[89.4,38.6,7.4,1.8],[92.8,32.4,8.6,1.8],[94,22,10.4,1.8],[93.6,10,12.4,1.7],[92,-2,14.6,1.7],[90,-14,17.6,1.7]],
    lane:[[16.6,38.0,8.1,1.3],[21.0,37.2,7.05,1.3],[28.8,38.9,6.5,1.4],[33.8,40.8,4.9,1.5],[40.2,42.0,4.5,1.6],[46.2,43.6,4.4,1.7],[53.4,43.6,4.4,1.6],[60.2,43.0,4.4,1.7],[67.4,41.8,4.7,1.5],[74.0,41.0,5.2,1.4],[79.4,42.2,5.8,1.4],[84,43.4,6.2,1.6]],
    climb:[[33.8,40.8,4.9,1.2],[31.0,36.6,6.2,1.2],[32.6,31.6,7.8,1.2],[37.6,27.8,9.0,1.2],[43.6,25.6,10.1,1.3],[50.4,24.8,10.8,1.5],[57,24,11.0,1.7],[64.2,24.6,10.9,1.4],[70.4,27.0,10.0,1.2],[75.0,31.0,8.6,1.2],[78.8,35.6,7.2,1.2],[82.0,40.2,6.4,1.3]],
    steps:[[46.2,46.2,4.4,1.3],[45.6,49.2,3.4,1.2],[45.2,51.8,2.1,1.3],[44.8,54.8,1.6,1.4]],
    jetty:[[40.4,55.2,1.6,1.3],[38.6,58.4,1.35,1.4],[38.2,60.4,1.3,1.5]],
    beach:[[48.4,55.8,1.55,1.4],[48.0,58.6,1.25,1.4]],
    // The old way over the pass goes up behind the stones, worn deep, to where the boats are built.
    old:[[11.0,34.8,9.55,1.2],[8.2,34.2,9.8,1.1],[6.7,31.8,10.4,1.0],[6.7,27.8,11.9,1.0],[7.6,23.6,13.7,1.0],[9.6,19.4,15.4,1.0],[12.6,15.4,16.8,1.1],[17.2,13.6,17.1,1.3],[22.6,12.4,16.9,1.0],[26.4,9.6,16.6,1.0],[31.0,9.4,16.7,1.0],[34.0,11.4,17.9,1.0],[38.0,12.4,19.2,1.3]],
    // Up beside the brook.
    gully:[[28.8,38.9,6.5,1.0],[28.8,34.6,7.4,.9],[28.4,30.8,8.7,1.0],[30.6,27.4,10.4,.9],[31.6,23.0,12.6,.9],[31.2,18.6,14.6,.9],[31.6,14.0,16.2,.9],[31.0,9.4,16.7,1.0]],
    pool:[[32.6,31.6,7.8,1.0],[28.4,30.8,8.7,1.0]],
    // Over the bare back, along the edge above the stores, or straight down to them.
    edge:[[38.0,12.4,19.2,1.3],[43.0,11.6,18.6,1.1],[48.0,10.4,17.2,1.0],[54.0,9.2,16.0,1.0],[60.4,9.0,15.4,1.0],[66.6,10.8,14.6,1.0],[71.4,14.0,13.6,1.1]],
    down:[[38.0,12.4,19.2,1.2],[37.2,16.4,17.4,1.0],[36.4,20.4,15.0,.9],[39.0,23.4,12.9,.9],[43.4,23.4,11.3,1.0],[47.2,25.0,10.5,1.1]],
    // From the stores to the inn by the north road, a lane sunk between its banks.
    lane2:[[64.2,24.6,10.9,1.3],[68.6,21.4,11.4,1.1],[71.4,17.6,12.6,1.0],[73.4,13.4,13.6,1.0],[77.4,11.2,14.0,1.2],[82.6,11.0,13.8,1.2],[88.0,11.8,12.9,1.1],[93.6,10.0,12.4,1.4]],
    // Behind the houses.
    behind:[[41.4,42.2,4.5,1.0],[41.2,37.4,4.8,.9],[42.4,34.6,4.95,.9],[47.4,34.4,4.95,1.0],[52.4,34.2,4.9,1.3],[58.6,34.4,4.95,.9],[64.2,34.6,5.0,.9],[66.2,37.6,4.9,.9],[66.2,41.9,4.65,1.0]],
    // The way cut along the cliff, the brow over it, and the foot where the straw boats come in.
    cliffway:[[77.4,48.8,4.1,1.1],[79.6,52.6,5.2,1.0],[82.8,55.0,6.0,.9],[87.2,56.2,6.4,.9],[91.8,57.2,6.5,1.0],[95.6,59.4,6.7,.9],[98.4,61.8,7.2,1.0],[98.6,58.0,9.0,.9],[97.4,54.4,10.8,.9],[94.6,52.2,12.0,1.0]],
    brow:[[83.4,44.4,5.9,1.1],[88.0,46.2,7.6,1.0],[91.8,47.2,9.1,1.0],[95.2,49.0,10.8,1.0],[94.6,52.2,12.0,1.0],[90.4,51.8,12.4,1.4]],
    foot:[[70.6,53.2,2.2,1.1],[74.4,57.4,1.35,1.1],[77.2,60.4,.85,1.0]],
    cleft:[[91.2,66.4,.8,.9],[94.0,65.6,1.9,.9],[97.0,66.4,3.4,.9],[99.0,64.8,4.9,.9],[98.4,61.8,7.2,1.0]],
    // Along the sand between the river and the dead arm, and home by the edge of the fields.
    spit:[[27.4,53.0,2.3,1.2],[27.6,58.6,1.3,1.1],[24.6,61.6,1.0,1.1],[20.0,64.4,.95,1.1],[14.6,66.6,.92,1.1],[9.0,67.8,.85,1.1],[5.2,66.4,.7,1.0],[4.8,63.6,-.08,1.0],[5.0,60.6,1.0,1.0],[4.4,57.8,1.5,.9],[4.0,55.2,2.45,.9],[4.0,53.8,2.7,.9],[4.4,50.8,3.75,.9],[5.2,47.4,5.0,.9],[7.6,45.4,5.7,1.0],[11.4,43.6,7.0,1.0],[16.6,42.0,7.0,1.1],[18.8,41.0,7.0,1.2]],
  };
  const points=[...mass,...Object.values(ways).flatMap(l=>l.filter((_,i)=>i%2===0||l.length<5).map(p=>p.slice(0,3)))];
  land.plate(points);
  for(const [name,line] of Object.entries(ways))land.way(line,{name,cart:name==='road',quiet:!['road','lane','climb','steps','jetty','beach'].includes(name)});
  // What lies on the water or on posts in it.
  const afloat=(lift=0)=>({airborne:true,z:+(WATER+lift).toFixed(2)});
  const props=()=>[
    // The knoll with its stones and its posts. One of them has gone down to the water.
    {id:'knoll-cairn',asset:'seonang-cairn',x:16.6,y:33.0,rotation:.2,scale:1.2},{id:'knoll-rope',asset:'ritual_rope',x:15.0,y:31.8,rotation:-.12,scale:1.5},
    {id:'knoll-post-a',asset:'jangseung-quiet',x:12.6,y:38.0,rotation:-.35,scale:1.24},{id:'knoll-socket',asset:'stump',x:15.4,y:34.6,rotation:0,scale:.62},
    {id:'knoll-altar',asset:'stone-offering-altar',x:13.7,y:33.3,rotation:-.12,scale:1},
    // Houses along the lane.
    {id:'house-west',asset:'hut',x:34.6,y:36.6,rotation:.10,scale:1},{id:'house-well',asset:'hut',x:44.8,y:39.0,rotation:-.06,scale:1},{id:'house-hongman',asset:'hut',x:60.4,y:38.8,rotation:.04,scale:1.02},{id:'house-east',asset:'hut',x:70.0,y:37.2,rotation:-.18,scale:1},
    {id:'house-low',asset:'hut',x:27.0,y:43.4,rotation:.5,scale:.96},{id:'boat-shed',asset:'shed',x:22.6,y:56.4,rotation:.24,scale:1},
    {id:'store-a',asset:'shed',x:52.4,y:20.4,rotation:.46,scale:1.06},{id:'store-b',asset:'shed',x:61.4,y:19.0,rotation:-.07,scale:1.02},
    {id:'lane-well',asset:'well',x:51.2,y:40.4,rotation:.3,scale:1},{id:'jars-a',asset:'jar_stand',x:39.8,y:36.0,rotation:-.2,scale:1},{id:'jars-b',asset:'jar_stand',x:65.0,y:39.6,rotation:.15,scale:1},
    {id:'supper',asset:'meal_deck',x:49.9,y:46.4,rotation:-.06,scale:1},{id:'wash-a',asset:'wash_line',x:37.4,y:45.2,rotation:.08,scale:1},{id:'wash-b',asset:'wash_line',x:64.6,y:45.4,rotation:-.12,scale:1},
    {id:'wood-a',asset:'firewood-stack',x:30.4,y:37.6,rotation:.6,scale:1.1},{id:'wood-b',asset:'firewood-stack',x:56.7,y:38.6,rotation:1.5,scale:1.1},{id:'press-a',asset:'cargo_basket',x:63.2,y:41.0,rotation:.4,scale:1},{id:'press-b',asset:'cargo_basket',x:47.8,y:41.6,rotation:1.2,scale:1},
    // Boats: two at the stone, two keel-up for tar, one run aground on the gravel.
    {id:'boat-a',asset:'boat',x:42.4,y:70.4,rotation:1.36,scale:1,...afloat()},{id:'boat-b',asset:'boat',x:34.0,y:69.0,rotation:1.72,scale:.94,...afloat()},
    {id:'boat-aground',asset:'boat',x:60.4,y:63.0,rotation:.34,scale:.98,...afloat(.1)},
    {id:'keel-a',asset:'boat_keel',x:33.2,y:52.0,rotation:.12,scale:1},{id:'keel-b',asset:'boat_keel',x:53.2,y:58.2,rotation:-.42,scale:1},
    {id:'net-a',asset:'net_rack',x:27.6,y:52.6,rotation:.5,scale:1},{id:'net-b',asset:'net_rack',x:58.2,y:58.6,rotation:-.12,scale:1},{id:'net-c',asset:'net_rack',x:61.6,y:58.0,rotation:-.5,scale:1},{id:'yard-fire',asset:'act3-brazier',x:50.8,y:60.0,rotation:.3,scale:.8},{id:'wait-bed',asset:'meal_deck',x:36.0,y:57.3,rotation:.15,scale:1},{id:'wait-lamp',asset:'act2-lantern-post',x:34.6,y:57.9,rotation:0,scale:1},
    {id:'ferry-bell',asset:'bell_rack',x:43.6,y:59.0,rotation:.2,scale:1},{id:'old-pier',asset:'broken_pier',x:70.6,y:63.6,rotation:.1,scale:1,...afloat(.62)},
    ...[['cargo_crate',31.0,51.9,.2],['cargo_crate',30.3,51.0,.9],['cargo_sack',31.4,51.0,.4],['cargo_sack',31.2,50.3,1.4],['cargo_crate',50.4,58.6,.5],['cargo_basket',30.2,54.0,.3],['cargo_sack',55.4,26.2,.2],['cargo_sack',56.4,26.4,1.1],['cargo_crate',57.4,20.0,.5],['cargo_crate',58.0,19.0,1.2],['cargo_sack',57.0,21.2,.8],['cargo_crate',66.0,21.0,.7]].map(([asset,x,y,r],i)=>({id:'freight-'+i,asset,x,y,rotation:r,scale:1})),
    // What the swordsman pulled across the road behind the last of them.
    {id:'road-cart',asset:'grain_cart',x:88.8,y:43.2,rotation:.9,scale:1},{id:'road-pale-a',asset:'palisade',x:85.1,y:38.8,rotation:-.7,scale:1},{id:'road-torch-a',asset:'pine-torch',x:85.2,y:46.4,rotation:0,scale:1.1},{id:'road-torch-b',asset:'pine-torch',x:91.6,y:36.4,rotation:0,scale:1.1},
    {id:'road-post-a',asset:'jangseung-watch',x:95.7,y:24.7,rotation:-.5,scale:1.2},{id:'road-post-b',asset:'jangseung-worn',x:91.2,y:20.8,rotation:.5,scale:1.2},{id:'road-lantern',asset:'stone_lantern',x:95.8,y:28.4,rotation:0,scale:1.1},
    ...[['erratic',26.0,63.6,.8],['erratic',2.6,65.8,.7],['erratic',80.2,64.2,.9],['washstones',27.0,62.4,1.1],['washstones',29.4,62.0,1.3],['washstones',22.2,65.9,1.0],['washstones',52.6,67.6,1.1],['washstones',57.6,68.8,1.2],['washstones',75.8,62.6,1.1]].map(([asset,x,y,scale],i)=>({id:'river-stone-'+i,asset,x,y,scale,rotation:i*1.7%6.28,slopeAdapt:true,loose:true,...asset==='erratic'&&{zOffset:-.34}})),
    // The pass: a tree older than the stones under it.
    {id:'pass-tree',asset:'act2-thick-tree',x:16.2,y:29.6,rotation:.6,scale:.9},{id:'pass-post',asset:'jangseung-worn',x:4.8,y:26.6,rotation:.9,scale:1.15},
    // Up in the wood somebody is building a boat. It has stood in its ribs through one winter already.
    {id:'yard-ribs',asset:'act4-bones',x:15.4,y:10.4,rotation:1.32,scale:.92},{id:'yard-logs-a',asset:'log-pile',x:9.8,y:13.0,rotation:1.2,scale:1.1},{id:'yard-logs-b',asset:'log-pile',x:20.6,y:15.6,rotation:.2,scale:1},{id:'yard-hut',asset:'land-straw-hut',x:22.6,y:9.6,rotation:-.5,scale:1.1},{id:'yard-tools',asset:'act2-tools',x:12.2,y:13.8,rotation:.3,scale:1},{id:'yard-block',asset:'chop_block',x:18.8,y:14.2,rotation:.3,scale:1},{id:'yard-log',asset:'cut-log',x:17.0,y:16.0,rotation:1.4,scale:1},
    // Whoever wanted the boat from up here rang for it.
    {id:'edge-bell',asset:'bell_rack',x:57.2,y:10.9,rotation:.1,scale:1},{id:'edge-seat',asset:'cut-log',x:59.0,y:10.8,rotation:1.4,scale:1},{id:'edge-lamp',asset:'stone_lantern',x:53.4,y:11.0,rotation:0,scale:1},
    // Where the keel came from.
...STUMPS.map(([x,y,scale],i)=>({id:'felled-'+i,asset:'stump',x,y,rotation:i*2.1,scale})),{id:'felled-log',asset:'act2-fallen-pine',x:5.0,y:11.8,rotation:1.9,scale:.6,slopeAdapt:true,loose:true},{id:'felled-cord',asset:'firewood-stack',x:7.6,y:4.6,rotation:.3,scale:1.1},
    // The bare back.
    {id:'back-pine',asset:'act2-cloud-pine',x:38.2,y:8.8,rotation:2.4,scale:.62},
    // The inn at the head of the sunken lane. Its door has been shut since the road was.
    {id:'inn',asset:'act3-straw-house-b',x:80.2,y:6.0,rotation:.08,scale:1.05},{id:'inn-bed',asset:'tavern-daybed',x:78.0,y:9.2,rotation:.1,scale:1.2},{id:'inn-bed-b',asset:'meal_deck',x:83.6,y:10.0,rotation:-.25,scale:1},{id:'inn-jars',asset:'jar_stand',x:75.4,y:7.4,rotation:.9,scale:1},{id:'inn-lamp',asset:'act2-lantern-post',x:85.6,y:9.6,rotation:0,scale:1},{id:'inn-persimmon',asset:'land-winter-persimmon',x:86.0,y:6.0,rotation:1.2,scale:1.25},{id:'inn-wood',asset:'firewood-stack',x:84.2,y:5.4,rotation:1.4,scale:1},
    // Behind the houses, water comes out of the rock, and all three wells of the village are younger than that.
    {id:'spring-altar',asset:'stone-offering-altar',x:53.8,y:32.0,rotation:-.5,scale:.7},{id:'spring-trough',asset:'land-trough',x:50.4,y:33.0,rotation:.4,scale:1},{id:'spring-candle-a',asset:'cave-candle',x:53.4,y:31.0,rotation:0,scale:1.1,loose:true},{id:'spring-candle-b',asset:'cave-candle',x:54.0,y:31.2,rotation:1,scale:.9,loose:true},
    {id:'behind-persimmon',asset:'persimmon_tree',x:49.0,y:36.6,rotation:.7,scale:1},{id:'behind-rack',asset:'act2-drying-rack',x:56.6,y:36.2,rotation:.1,scale:1},{id:'behind-wood',asset:'firewood-stack',x:63.6,y:36.2,rotation:.1,scale:1},
    {id:'behind-jars',asset:'act2-jars',x:60.4,y:32.8,rotation:.1,scale:1},{id:'behind-dyke-a',asset:'land-field-dyke-b',x:46.0,y:36.2,rotation:-.12,scale:.9},{id:'behind-trough',asset:'jar_stand',x:43.4,y:32.6,rotation:.3,scale:.9},
{id:'knoll-pine',asset:'act2-cliff-pine-b',x:75.6,y:45.2,rotation:2.4,scale:1.5},{id:'knoll-seat',asset:'cut-log',x:70.6,y:43.8,rotation:1.2,scale:.62},
    // The fields. Whoever ploughs here ploughs round the old grave.
    ...[[48.4,51.2,.6],[50.4,51.2,2.0],[40.2,51.2,1.1],[38.4,51.3,2.7]].map(([x,y,rotation],i)=>({id:'plot-stook-'+i,asset:'rice_stook',x,y,rotation,scale:.95,loose:true})),{id:'field-dolmen',asset:'land-dolmen',x:7.6,y:53.7,rotation:.22,scale:.78},{id:'field-crow',asset:'scarecrow',x:14.0,y:54.4,rotation:-.5,scale:1.05},...[[8.8,46.4,.3],[10.6,46.2,1.9],[13.6,50.2,3.4],[6.8,50.9,1]].map(([x,y,rotation],i)=>({id:'field-stook-'+i,asset:'land-field-stook',x,y,rotation,scale:1,loose:true})),
    // The island, the sand and the dead arm.
    {id:'isle-willow-a',asset:'act2-willow-old',x:67.6,y:66.6,rotation:.5,scale:1.05},{id:'isle-willow-b',asset:'act2-willow-old',x:75.6,y:73.0,rotation:2.4,scale:.8},{id:'isle-sotdae-a',asset:'act3-sotdae-a',x:62.8,y:68.8,rotation:.3,scale:1},{id:'isle-sotdae-b',asset:'act3-sotdae-a',x:63.9,y:69.5,rotation:1.0,scale:.84},{id:'isle-drift',asset:'deadfall',x:68.6,y:68.0,rotation:.5,scale:1.2,loose:true},
    {id:'arm-boat',asset:'boat',x:10.4,y:63.0,rotation:2.9,scale:.9,airborne:true,z:.16},{id:'arm-willow',asset:'act2-willow-old',x:20.4,y:61.2,rotation:1.8,scale:.95},{id:'spit-net',asset:'net_rack',x:16.4,y:65.0,rotation:-.35,scale:1},
    // Nets on the beach, in a row like a street.
    {id:'net-d',asset:'net_rack',x:69.6,y:59.6,rotation:-.5,scale:1},{id:'net-heap',asset:'act4-net-heap',x:64.4,y:57.8,rotation:.5,scale:.7},
    // The niche in the cliff's foot: whoever goes on the water leaves something here.
    {id:'foot-altar',asset:'stone-offering-altar',x:85.0,y:61.5,rotation:0,scale:.8},{id:'foot-rope',asset:'ritual_rope',x:87.0,y:61.9,rotation:.1,scale:1.0},...[[84.2,61.5],[83.9,62.0],[85.9,61.6],[86.1,62.1],[83.3,61.6]].map(([x,y],i)=>({id:'foot-candle-'+i,asset:'cave-candle',x,y,rotation:i,scale:.8+.12*(i%3),loose:true})),
    // Along the cliff way and on the brow.
    {id:'cliff-pine-a',asset:'act2-cliff-pine-a',x:92.6,y:53.9,rotation:1.2,scale:1.5},{id:'cliff-pine-b',asset:'act2-cliff-pine-b',x:93.6,y:59.6,rotation:2.0,scale:1.4},{id:'brow-pine',asset:'act2-cloud-pine',x:88.2,y:50.6,rotation:.8,scale:.72},{id:'brow-cairn',asset:'act2-cairn',x:92.2,y:51.2,rotation:.4,scale:1},
    {id:'camp-log',asset:'cut-log',x:-10.4,y:35.4,rotation:1.0,scale:1},{id:'camp-post',asset:'jangseung-worn',x:2.6,y:38.9,rotation:-1.6,scale:1.2},
  ];
  const trail=(x,y)=>land.at(x,y,land.trail),lived=(x,y)=>Math.min(1,...HOUSES.map(([a,b,c])=>smooth(Math.hypot(x-a,y-b),c+.6,c+3.4)));
  const brook=curve(BROOK,.7),river=curve(RIVER,.8),cliff=curve(CLIFF,.6),bluff=curve(BLUFF,.6),far=curve(FAR,.8);
  // The brook has a small valley of its own.
  land.set((x,y,z)=>{const q=nearest(brook,x,y);return q.d>9?z:lerp(q.row[2]+.5+Math.max(0,q.d-q.row[3])*.24,z,smooth(q.d,1.8,7.6));});
  const runnel=curve(RUNNEL,.5),drain=curve(DRAIN,.5),drag=curve(DRAG,.5);
  const back=dome(DOME);land.set((x,y,z)=>back(x,y,z,{way:trail(x,y)}));
  // Heading east the north side stands higher: the terrace's stone face, then the bluff under the store.
  land.wall(BANKS[0],{lift:2.0,soft:.5,reach:2.4,ragged:.5,clear:1.5});
  land.wall(BANKS[1],{lift:2.0,soft:.5,reach:2.4,ragged:.5,clear:1.5});
  land.wall(BLUFF,{lift:5.0,soft:.8,reach:4.4,ragged:2.2,clear:1.5});
  land.wall([[-13,40.8],[-7,41.4],[-2,40.8],[3,39.8],[9.4,40.6],[13.0,42.6]],{lift:2.8,soft:1.0,reach:4});
  land.wall([[43,17.0],[48,15.6],[53,15.0],[58,13.6],[63,14.4],[68,13.8]],{lift:3.4,soft:1.0,reach:4.2,ragged:2.4,clear:1.6});
  land.wall(CLIFF,{lift:3.8,soft:.8,reach:3.4,ragged:1.5,clear:1.5});
  land.wall([[81.6,52.6],[86.4,53.6],[91.4,54.6],[95.4,56.6],[97.6,59.6]],{lift:3.0,soft:.7,reach:3,ragged:1.2,clear:1.3});
  land.wall(FAR.slice().reverse(),{lift:6.4,soft:1.2,reach:5,ragged:1.6});
  land.weather({swell:.7,rib:.9,bed:.6,hold:12,mask:(x,y)=>y>43&&y<63&&x>-13&&x<78?.25:1});
  // Rain on everything nobody uses.
  const wild=(x,y)=>Math.max(1-smooth(y,27,33),smooth(x,78,84),smooth(y,85,88))*lived(x,y)*smooth(Math.hypot(x+6,y-34),9,14);
  erode(land.z,land,{seed:303,deep:3.6,force:1.4,spread:.9,least:5,steps:32,keep:(k,x,y)=>wild(x,y)*smooth(land.trail[k],1.2,5)*(1-.85*back.bare(x,y))*smooth(nearest(brook,x,y).d,2.4,6)*(1-smooth(within(DECK,x,y),-2,1))});
  // Stone. The bluff and the shelf above it are granite, split square; the cliff of the bend lies in thin beds that lean upstream.
  const was=Float64Array.from(land.z),lies=(x,y)=>land.at(x,y,was),leans=(x,y)=>Math.hypot(lies(x+1.6,y)-lies(x-1.6,y),lies(x,y+1.6)-lies(x,y-1.6))/3.2;
  land.set(blockwork(lies,{size:[3.6,2.3],yaw:5,skew:14,rise:1.7,dip:[.04,-.02],settle:.45,cleft:1.6,master:.34,merge:.34,seed:33,where:(x,y)=>Math.max(1-smooth(nearest(bluff,x,y).d,2.6,4.4),(1-smooth(Math.hypot((x-55.6)/14,(y-14.6)/3.4),.8,1.1)))*smooth(leans(x,y),.42,.8)*smooth(trail(x,y),1.2,2.6)*lived(x,y)}));
  land.set(blockwork(lies,{size:[6.4,1.7],yaw:22,skew:8,rise:.95,dip:[.17,.02],settle:.35,cleft:1.3,master:.3,merge:.45,seed:35,where:(x,y)=>Math.max(1-smooth(nearest(cliff,x,y).d,6.6,8.4),1-smooth(nearest(far,x,y).d,5,8))*smooth(leans(x,y),.5,.85)*smooth(trail(x,y),1.1,2.2)}));
  // A spring has eaten a hollow into the foot of the bluff.
  land.set((x,y,z)=>{const d=Math.hypot((x-GROTTO[0])/2.7,(y-GROTTO[1]-.2)/2.3)+(fbm(x*.5,y*.5,2,37)-.5)*.35;return d<1.25?lerp(Math.min(z,4.95),z,smooth(d,.86,1.2)):z;});
  // The river has undercut the cliff where the straw boats land: a floor of sand under a brow.
  land.set((x,y,z)=>{const d=Math.max(Math.abs(x-85-(y-61)*.2)-3.0,59.1+(x-85)*.16-y,y-62.4)+(fbm(x*.6,y*.6,2,39)-.5)*.6;return d<.8?lerp(Math.min(z,.85),z,smooth(d,0,.8)):z;});
  // The fields are cut level, a low lip along each edge.
  {const edge=EDGES.map(e=>curve(e,.4));land.set((x,y,z)=>{const inside=smooth(within(FIELDS,x,y),-1.4,.7);if(inside<=0)return z;let to=STEPS[0];
    edge.forEach((l,n)=>{const q=nearest(l,x,y),side=(x-q.row[0])*-q.dir[1]+(y-q.row[1])*q.dir[0],s=(side<0?-1:1)*q.d;to=lerp(to,STEPS[n+1],smooth(s,-.05,.75));if(s<=0)to+=.20*smooth(s,-1.0,-.1)*smooth(q.d,-1,.2);});
    return lerp(z,to,inside*smooth(trail(x,y),.9,1.9));});}
  land.clearing(11.4,35.6,9.5,3.8,{firm:.7}).clearing(-6.2,33.6,11.32,5.0,{firm:.22}).clearing(45.4,45.0,4.4,3.2).clearing(60.2,43.0,4.4,3.0).clearing(34.4,41.4,4.9,3.0).clearing(57,23.6,11.0,4.6,{firm:.7}).clearing(84,43.4,6.2,3.4).clearing(42.6,57.4,1.45,3.2).clearing(30.6,56.4,1.5,3.0).clearing(94,22,10.4,3).clearing(13.6,32.6,9.7,3.6,{firm:.6}).clearing(12.4,31.0,9.75,4.4,{firm:.86}).clearing(15.8,30.6,9.75,3.2,{firm:.86})
    .clearing(15.4,11.4,17.1,6.2,{firm:.9}).clearing(80.8,7.8,13.95,5.4,{firm:.9}).clearing(90.4,52.4,12.4,2.4,{firm:.8}).clearing(28.4,30.6,8.7,1.7).clearing(38.2,12.4,19.2,2.0);
  land.tread();
  for(const [x,y,r] of HOUSES)land.shelf(x,y,r);
  const knoll=dome(KNOLL);land.set((x,y,z)=>knoll(x,y,z,{way:trail(x,y)}));
  {const l=curve(DRAG,.5);land.set((x,y,z)=>{const q=nearest(l,x,y);return q.d>2.4?z:z-.34*(1-smooth(q.d,.35,1.0))+.16*smooth(q.d,.8,1.2)*(1-smooth(q.d,1.3,2.3));});}
  // Beyond the ravine and the slide the far wall stands in whole faces.
  land.gorge(RAVINE,{rough:1.6});
  land.set((x,y,z)=>{const d=Math.hypot((x-28.4)/4.4,(y-88.6)/5.4)+(fbm(x*.4,y*.4,2,81)-.5)*.3;return d>1||y<82?z:Math.min(z,lerp(z,.6+Math.max(0,y-83.4)*.95,1-smooth(d,.55,1)));});
  // Ways worn down between banks: the old road over the pass, and the lane to the inn.
  for(const [name,a,b,high] of [['old',12,37,1.5],['lane2',9,29,1.7]]){
    const l=land.trails.find(t=>t.name===name).slice(a,b);
    land.set((x,y,z)=>{const q=nearest(l,x,y);if(q.d>8)return z;const n=(fbm(x*.34,y*.34,3,51)-.5)*1.4,end=smooth(Math.min(q.s,l.length-1-q.s)*.75,.8,4);
      const others=Math.min(9,...land.trails.filter(t=>t.name!==name).map(t=>nearest(t,x,y).d),...land.flats.map(f=>Math.hypot(x-f[0],y-f[1])-f[3]));
      return z+(high+n*.6)*end*smooth(q.d+n*.45,1.3,2.5)*(1-smooth(q.d,3.4,8))*smooth(others,1.4,3.4);});
  }
  // Ridge and furrow, and what runs off the spring: under the lane, over the bank, into the wet bed, across the road and out.
  for(const p of PLOTS)land.set((x,y,z)=>{const k=smooth(within(p,x,y),-.7,1.0)*smooth(trail(x,y),1.7,2.3);return z+k*.42*Math.max(0,Math.cos((y-50.4)/1.6*Math.PI*2));});
  for(const [line,deep] of [[RUNNEL,.36],[DRAIN,.24]]){const l=curve(line,.4);land.set((x,y,z)=>{const q=nearest(l,x,y);return z-deep*(1-smooth(q.d,.3,1.05))*smooth(trail(x,y),.9,1.9);});}
  land.stream(RIVER,{rough:1.6});
  // The dead arm, and the bar that shuts it in.
  land.stream(SLACK,{rough:.9});
  land.bar(SPIT,{soft:1.9});
  land.bar([[5.2,66.4,.3,1.3],[4.8,64.6,-.06,1.3],[4.8,62.4,-.06,1.3],[5.2,60.4,.5,1.3]],{soft:1.2});
  // Where the river turns under the rocks it goes round on itself, and leaves there whatever it was given.
  land.stream([[88.0,71.5,-1.2,2.0,1.6],[88.0,68.6,-.62,1.9,1.4],[87.8,66.7,-.34,1.5,.9]],{rough:.4});
  land.bar([[76.8,61.0,.8,1.4],[79.4,61.7,.72,1.2],[82.2,62.0,.70,1.05],[84.6,62.3,.74,1.2],[86.8,62.8,.78,1.3],[89.0,63.4,.80,1.5],[90.6,64.8,.76,1.6],[91.2,66.8,.72,1.5]],{soft:1.0}).bar([[83.4,65.0,.85,1.6],[84.6,66.2,.72,1.3]],{soft:.8});
  // Shallows before the landing, the island they lead to, a way back over its tail, and the stone the boats lie at.
  land.bar([[46.6,60.4,.75,2.4],[47.2,64.2,-.14,2.7],[51.2,65.4,-.16,2.0],[55.4,65.8,.42,2.6]]);
  land.bar(ISLE,{soft:2.0});
  land.bar([[73.6,60.8,.5,1.6],[73.8,64.0,-.12,1.5],[73.0,67.0,-.12,1.5],[71.8,70.0,.7,1.6]],{soft:1.2});
  land.bar([[38.0,72.2,1.12,2.2],[38.9,73.4,1.12,2.0]],{soft:1.3});
  land.bar([[68.6,60.6,.7,2.2],[73.0,61.2,.6,2.0]]);
  // Floods have run over the island and left it in ridges.
  const isle=curve(ISLE,.7);
  land.set((x,y,z)=>{const q=nearest(isle,x,y),k=1-smooth(q.d,q.row[3]*.6,q.row[3]*1.1);return k<=0||z<.4?z:z+k*(.34*Math.sin((y-x*.5)*1.5+fbm(x*.3,y*.3,2,61)*3));});
  land.stream(BROOK.map(([x,y,level,half,run])=>[x,y,level-.32,half,run]),{rough:.3,bowl:.1});
  // Its banks hold it, all the way down.
  land.set((x,y,z)=>{const q=nearest(brook,x,y),d=q.d-q.row[3];return d<.75||d>3.4||q.s>brook.length-5?z:Math.max(z,q.row[2]+.38-.3*smooth(d,2,3.4));});
  land.ease();
  land.bridge({id:'mooring-jetty',start:[38.2,61.0],end:[38.4,71.2],width:2.1,z:1.12,style:'timber',strength:.2,ramp:2.4});
  land.bridge({id:'brook-slab',start:[20.4,36.9],end:[26.9,38.3],width:1.9,z:7.0,style:'seop',ramp:1.5,low:.7});
  land.pool({id:'naru-river',level:WATER,at:[-17,98],sill:[101,102],flow:[.4,0],span:90});
  const dry=Float64Array.from(land.z),on=land.streams.length-1;
  for(let i=0,n=1;i<BROOK.length-3;){let j=i;while(BROOK[j+1]?.[2]===BROOK[i][2])j++;if(j>i){const a=BROOK[i],b=BROOK[j];land.pool({id:'brook-'+n++,level:a[2],at:[(a[0]+b[0])/2,(a[1]+b[1])/2],sill:b.slice(0,2),on,span:14});}i=j+1;}
  // A sill holds its water back across the bed, not across the hill beside it.
  land.set((x,y,z)=>{const q=nearest(brook,x,y),d=q.d-q.row[3];return lerp(z,land.at(x,y,dry),smooth(d,1.9,3.4));});
  // The way along the cliff is as wide as a man with a load on his back.
  {const l=land.trails.find(t=>t.name==='cliffway'),part=l.slice(l.findIndex(p=>p[0]>82),l.findIndex(p=>p[0]>96));
    land.set((x,y,z)=>{const q=nearest(part,x,y);if(q.d>4.2)return z;const north=q.dir[0]*(y-q.row[1])-q.dir[1]*(x-q.row[0])<0,n=(fbm(x*.6,y*.6,2,65)-.5)*.9,end=smooth(Math.min(q.s,part.length-1-q.s)*.75,0,3)*smooth(Math.min(...land.trails.filter(t=>t!==l).map(t=>nearest(t,x,y).d)),1.4,3);
      return north?lerp(z,Math.max(z,q.row[2]+3.3*smooth(q.d+n*.6,1.2,2.2)),end):lerp(z,Math.min(z,q.row[2]-2.4*smooth(q.d+n*.6,1.4,2.6)),end*smooth(land.at(x,y),1.2,2.2));});}
  // The end of the cliff: the path climbs on a ledge, the river under it open to the eye, and the rock over it is split from top to bottom.
  {const l=land.trails.find(t=>t.name==='cleft');land.set((x,y,z)=>{const q=nearest(l,x,y);if(x<94||y<63)return z;const out=(x-q.row[0])*-q.dir[1]+(y-q.row[1])*q.dir[0]>0||y>q.row[1]+.4;return out&&q.d>1.2?Math.min(z,Math.max(.55,q.row[2]-.25-(q.d-1.2)*1.15)+(fbm(x*.7,y*.7,2,83)-.5)*.5):z;});}
  for(const [a,b,floor,half,run] of [[[98.9,58.6],[104,56.4],9.2,.35,1.0],[[100.0,63.4],[105.4,61.0],6.4,.5,1.3],[[86.0,55.0],[86.9,51.6],7.4,.3,1.0],[[95.4,56.6],[96.6,52.8],8.4,.3,1.0]]){const l=curve([[...a,0],[(a[0]+b[0])/2+.4,(a[1]+b[1])/2-.3,0],[...b,0]],.4);
    land.set((x,y,z)=>{const q=nearest(l,x,y),d=q.d+(fbm(x*.8,y*.8,2,85)-.5)*.5;return d>half+run?z:Math.min(z,lerp(floor+q.s*.32,z,smooth(d,half,half+run)*smooth(trail(x,y),-1,0)+(1-smooth(trail(x,y),1.0,1.7))));});}
  // What stands, stands level; [asset's share of ground] from BULK.
  for(const e of props())if(BULK[e.asset]&&!e.airborne&&!e.loose&&!/^(house|store|knoll|pass-c|wait-)/.test(e.id)||SEAT.has(e.id))land.shelf(e.x,e.y,(BULK[e.asset]??.7)*(e.scale??1)+.25);
  for(const f of [...Object.values(FOES),...Object.values(WAVES)])if(!['crow','bat'].includes(f.kind)&&land.degrees(...f.site)>22)land.shelf(...f.site,1.7);
  land.pond({id:'dead-arm',level:WATER,at:[9,63.4],reach:18});
  // Two beds held level behind low mud banks.
  for(const [bed,floor,lip] of [[CRESS,1.64,2.06],[PADDY,1.0,1.40]])land.set((x,y,z)=>{const d=within(bed,x,y),t=smooth(trail(x,y),.8,1.5);return d<-2.6||t<=0?z:lerp(z,d>-.25?floor:Math.max(lip,z>lip+.3?z:lip),t*smooth(d,-2.5,-1.5));});
  land.pond({id:'cress',level:1.86,at:[54.5,51.6],reach:4});
  land.pond({id:'paddy',level:1.2,at:[11,58.4],reach:6});
  land.pond({id:'spring',level:4.86,at:[GROTTO[0]-.7,GROTTO[1]-.6],reach:1.7});
  land.settle();

  const crags=()=>[
    {id:'shoulder',at:[4.0,41.2],half:[3.0,1.6,3.4],yaw:0,lean:.08,rise:-.1,step:.6},
  ];
  const ground=(x,y)=>land.at(x,y),STANDS=[...Object.values(ANCHORS).filter(Array.isArray),...[...Object.values(FOES),...Object.values(WAVES)].map(f=>f.site)];
  const clear=(x,y,r)=>trail(x,y)>r*1.2+1.2&&STANDS.every(p=>Math.hypot(x-p[0],y-p[1])>r+1.5)&&props().every(e=>e.loose||Math.hypot(x-e.x,y-e.y)>r*1.2+1+(BULK[e.asset]??1)*(e.scale??1));
  const wetAt=(x,y)=>nearest(brook,x,y).d-nearest(brook,x,y).row[3];
  const far3=(x,y,r)=>clear(x,y,r)&&wetAt(x,y)>r*1.6+.9;
  // Its top leans back into the cliff, and two joints have broken the lip.
  const brow=b=>{for(const p of b.base.parts){const {origin:[ox,oy],cell,width}=p.grid;p.over=p.over.map((v,k)=>{const x=ox+k%(width+1)*cell,y=oy+(k/(width+1)|0)*cell,back=(59.2+(x-85)*.16)-y+2.9,joint=Math.max(...[[83.5,.25],[87.1,-.2]].map(([a,m])=>1-smooth(Math.abs(x-a-(y-61)*m),.15,.75)));
    return v<=p.under[k]?v:+Math.max(p.under[k]+.25,v-.5+.24*Math.max(0,back)+(fbm(x*.55,y*.55,3,87)-.5)*1.1-joint*.9*(1-smooth(back,1.2,2.6))).toFixed(2);});}
    b.domain[1][2]+=3;b.base.half[2]+=1.5;b.base.center[2]+=1.5;return b;};
  const bodies=()=>[
    // The heap: every traveller for some hundred years has added one, and someone sets it right again.
    ...corestones('pass-heap',ground,{rows:[[0,0,0,1.2],...[[11,1.66,.0,.47],[10,1.36,.40,.43],[8,1.05,.80,.39],[6,.74,1.18,.35],[4,.42,1.52,.32]].flatMap(([n,R,on,r],k)=>Array.from({length:n},(_,i)=>[R,(i+k*.5+.22*Math.sin(i*5.1+k))/n,on,r*(1+.2*Math.sin(i*3.7+k*2))])),[0,0,1.80,.36]]
      .map(([R,t,on,r],i)=>[HEAP[0]+Math.cos(t*6.283)*R,HEAP[1]+Math.sin(t*6.283)*R*.94,r,{on,tall:i?(i>39?1.25:.72):.8,long:i?1.25:1.05,yaw:t*360+90}])}),
    // Where the two banks end, and where the spring has pushed the wall out.
    ...corestones('bank-stones',ground,{rows:[[70.9,46.8,.8,{long:1.4,tall:.75,yaw:-30}],[72.0,47.4,.5],[69.8,47.9,.4],[53.1,48.7,.45],[55.6,48.8,.5,{long:1.4}],[54.3,48.6,.42],[43.9,49.4,.6],[47.2,49.3,.55]],clear:(x,y,r)=>STANDS.every(p=>Math.hypot(x-p[0],y-p[1])>r+1.6)}),
    // Let go by the bluff.
    ...corestones('bluff-stones',ground,{rows:[[39.0,34.4,1.0,{tall:.7}],[45.4,32.2,1.2,{split:true,yaw:30}],[56.6,32.4,1.1,{tall:.72}],[62.0,32.4,.9],[70.6,35.4,1.3,{tall:.66,yaw:50}]],clear:far3}),
    ...corestones('slump-stones',ground,{rows:[[63.2,48.7,.5,{long:1.4}],[64.1,48.5,.42],[63.8,49.3,.36]]}),
    ...corestones('knoll-stones',ground,{rows:[[73.0,46.7,.95,{split:true,yaw:40}],[73.9,47.4,.5]]}),
    // On the bare back: one that has stood there on another since before the village.
    ...corestones('back-stones',ground,{rows:[[42.6,8.2,1.55,{tall:.6,long:1.4,yaw:20}],[42.8,8.0,1.05,{on:1.75,tall:.8,long:1.35,yaw:70}],[34.4,7.6,1.3,{split:true,yaw:60}],[45.4,14.2,.9]],clear:far3}),
    ...corestones('brook-stones',ground,{rows:[[22.6,24.2,1.6,{tall:.72}],[28.6,24.6,1.35,{tall:.8,yaw:40}],[22.4,27.6,1.15],[21.8,30.4,.9,{split:true}],[25.6,34.6,.9],[27.2,20.0,.8]],box:[20,9,33,33.4],count:26,size:[.35,.95],pile:.2,apart:.85,where:(x,y)=>{const d=wetAt(x,y);return d>1.3&&d<3?.9:0;},clear:far3}),
    // Down from the cliff, at its foot.
    ...corestones('foot-stones',ground,{rows:[[80.6,60.0,1.1,{tall:.6,long:1.5,yaw:20}],[101.6,65.4,.9,{split:true}],[102.6,66.6,.7],[100.8,66.9,.5]],clear}),
    brow(shelter('foot-brow',ground,{line:[[81.6,58.5],[85.0,59.2],[88.6,59.7]],out:3.2,back:1.4,clear:3.1,rise:1.1,thick:1.5,rough:1.5,floor:()=>.8})),
  ].map(b=>({...b,fixed:true}));
  const spots=()=>[
    ['start','서낭둑','돌무더기와 장승이 선 둑. 물이 마을을 감싸 도는 모습이 한눈에 든다.',1.2],['ledger','홍만의 움막','기록함이 있는 집.',1.5],['guard-post','축대 위 계단 머리','휘겸이 버티는 곳. 우물과 나루터 사이의 목.',1.2,'guardPost'],
    ['ferry','나루터 물목','발목까지 잠기는 얕은 물이 자갈섬으로 이어진다.',1.4],['pier','배 매는 돌로 가는 나무다리','떨어지면 깊은 물이다.',1,'pier'],['south-bank','배를 기다리던 사람들','',1.6,'south-bank'],['mudflat','자갈섬','장승의 등이 보이는 자리.',1.3],
    ['roof','벼랑 위 곳집','나루와 마을이 다 보인다. 장승의 등은 보이지 않는다.',1.8],['cargo','북문 길 어귀','',1.6],['exit','북문으로 오르는 길','',1.6],['midboss-stage3','물에 선 장승','',1.4],
  ].map(([id,name,note,r,anchor])=>({id:'draft-anchor-'+id,name,note,r,at:at(anchor??id)}));
  return {
    land,play:[3,4,100,80],seed:307,crags,props,discharge:16,bodies,fences:FENCES,hydrology:{},
    environment:{cameraBounds:[-1,0,102,84],title:'서낭나루',climate:'pass',tileset:'yeonmok'},
    paint:(x,y,m)=>{
      if(m!=='path'&&(back.bare(x,y)>.5||knoll.bare(x,y)>.5||Math.hypot(x-HEAP[0],y-HEAP[1])<2.1))return 'rock';
      if(PLOTS.some(p=>within(p,x,y)>-.3)||within(CRESS,x,y)>-1)return 'dirt';
      if(x>81&&x<89&&y>59&&y<62.6&&land.at(x,y)<1.2)return 'dirt';
      if(m!=='grass')return m;
      if(nearest(cliff,x,y).d<7&&land.degrees(x,y)>30||x>94&&y>54&&land.degrees(x,y)>34)return 'rock';
      if((nearest(isle,x,y).d<3||nearest(spit,x,y).d<1.7)&&fbm(x*.5,y*.5,2,7)>.42||x>85.6&&x<93&&y>62.4&&y<69&&land.at(x,y)<1.02)return 'path';
      if(nearest(runnel,x,y).d<.7||nearest(drain,x,y).d<.8||nearest(drag,x,y).d<.6)return 'dirt';
      return within(FIELDS,x,y)>0&&noise(x*.05+1,land.at(x,y)*.87,9)>.5?'dirt':m;},
    // A river village: the hill behind it is the village's own wood, the pass has trees nobody may cut, the flats belong to
    // alder and flood. Fields, yards, slipway and bare rock are open because people and water keep them so.
    wood:(()=>{
      const open=(x,y)=>within(FIELDS,x,y)>-.5||PLOTS.some(p=>within(p,x,y)>-.5)||within(CRESS,x,y)>-.6||within(DECK,x,y)>-1||nearest(drag,x,y).d<1.1,
        pass=(x,y)=>1-smooth(Math.hypot(x-10,(y-31)*1.1),8,17),homes=(x,y)=>smooth(x,26,31)*(1-smooth(x,78,84))*smooth(y,31,35)*(1-smooth(y,50,55)),yardWood=(x,y)=>smooth(y,30,24)*smooth(x,18,26);
      return {seed:3,again:(x,y)=>y<32||x>80?2:1,
        trees:(x,y,{slope,level,wet,stand,brow})=>{
          if(open(x,y))return 0;const rock=Math.max(back.bare(x,y),knoll.bare(x,y));if(rock>.35)return .16*(1-rock);
          if(y>62&&x>28&&x<82&&level<1.5||nearest(spit,x,y).d<2.2)return .10; // sand and shingle the river moves
          const flood=level<1.5?.20:level<2.6?.46:level<4?.78:1;
          if(y>84)return Math.min(1,(.50+.7*smooth(stand,.34,.52))*flood+.25*smooth(slope,20,36));
          const grove=.52+.62*smooth(stand,.34,.52);
          return Math.min(1,grove*flood*(1-.80*homes(x,y))*(1-.3*pass(x,y))*(1+.2*smooth(slope,14,28)));
        },
        kind:(x,y,{level,brow,wet,damp},u,age)=>{
          const p=pass(x,y),h=homes(x,y),water=smooth(4.6-level,0,2.4)*smooth(8-wet,0,5);
          if(h>.4)return eco.pick({'act1-zelkova':age==='old'?1.1:.15,...eco.oaks(.5),...eco.pines(.5)},u);
          return eco.pick({'act1-alder':2.6*water*(1-p),'act1-zelkova':.9*p*(age==='old'?1:0),...eco.hornbeams(1.3*p+.10),...eco.oaks(.34+.7*smooth(damp,.48,.64)+.5*smooth(-brow,.05,.8)),...eco.pines((y>84?1.5:1.05)*(1-water*.9)*(1-.5*p)+.5*smooth(brow,.1,.9)),'act3-maple-red':.05+.10*(y>84)},u);
        },
        // The boatbuilders took the straight ones out of the wood above their yard and let the next grow up close.
        size:(asset,{brow})=>(/oak|horn/.test(asset)?.94:1)*(1-.14*smooth(brow,.5,1.6)),foot:eco.roots(),reach:{'act3-maple-red':.7},
        stones:eco.stones({base:.06,bare:(x,y)=>Math.max(back.bare(x,y),knoll.bare(x,y)),none:(x,y)=>open(x,y)||homes(x,y)>.5}),
        under:eco.floor({fern:.42,sasa:.55,grass:.26,seed:3,none:open,open:(x,y)=>1-.7*homes(x,y)}),
      };})(),
    scene:()=>({woodland:true,rivers:land.streams.map(l=>l.filter((_,i)=>i%3===0||i===l.length-1).map(([x,y,bed,half])=>[+x.toFixed(2),+y.toFixed(2),+half.toFixed(2),l===land.streams.at(-1)?.42:l===land.streams[0]?.58:l===land.streams[1]?.14:.3])),water:{shallow:[.050,.048,.036],deep:[.016,.026,.026],open:1},crops:[...[[57.4,66.6,50.4],[57.4,66.0,52.0],[47.2,51.8,50.4],[47.6,51.6,52.0],[36.6,42.2,50.4],[37.8,42.0,52.0]].map(([a,b,y])=>({kind:'rice',poly:[[a,y-.45],[b,y-.45],[b,y+.45],[a,y+.45]]})),{kind:'reed',poly:[[52.6,50.2],[56.4,50.2],[56.6,53.0],[52.6,53.2]],patch:.45},{kind:'stubble',poly:FIELDS},{kind:'reed',poly:[[-2,60.6],[6,60.4],[12,59.6],[17.4,58.4],[19.0,61.0],[17,64.2],[10,66.2],[2,66.2],[-3,65]],patch:.18},{kind:'reed',poly:[[8,59.6],[17,56.4],[21.4,59.6],[23.6,63],[18,64.8],[8,67.0],[-2,67],[-2,60]],patch:.3},{kind:'reed',poly:[[63,71],[69,72.8],[74,74.8],[78,75.6],[76.6,72.6],[72.6,70.6],[69,68.4]],patch:.34}],walls:[...dressed(land,BANKS[0]),...dressed(land,BANKS[1],{miss:[[54.3,48.8,1.2],[63.6,48.3,1.1],[72.6,46.2,2.3]]}),...EDGES.flatMap(line=>stepped(land,line))]}),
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
