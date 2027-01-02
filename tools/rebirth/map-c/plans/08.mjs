// 1막 8장 · 돌아선 장승골. One long bare ridge under the moon with buckwheat in flower on its
// south side; behind it a bowl in the granite where hundreds of posts stand with their backs to
// whoever comes, and look at one small black hole in the far wall. A slab shuts it. Twelve of the
// posts have a rope over their shoulders and are hauling that slab up its groove.
// The hill is granite. South, it has rotted deep enough to sow; the lee side freezes, and there it has come
// apart: a stream of blocks, a gate of stone in the crest, a ledge under it, a bald back beyond the east post.
import * as eco from '../ecology.mjs';
import {createLand,clamp,curve,fbm,hash,lerp,nearest,smooth,within} from '../land.mjs';
import {blockwork} from '../../../../topview/editable/cte/landform/landform.mjs';
import {arch,corestones,dome,erode,shelter} from '../../../../topview/editable/cte/landform/relief.mjs';
import {bankFacing} from '../fields.mjs';
import {pineKind} from '../wood.mjs';
import {readGimmicks} from '../../../../topview/tools/gimmick-list.mjs';

const grid={cellMeters:.8,cell:.8,width:188,height:178,origin:[-10,-48]};
const CREST=[[-10,21,10.4,1.0],[4,24.8,13.2,1.2],[14,28.2,15.2,1.3],[20.6,30.4,16.4,2.0],[29,29.2,13.9,1.4],[38,27.2,11.5,1.5],[47,25.2,13.2,1.3],[57,24.6,15.0,1.7],[66,25.4,13.6,1.3],[75,27.6,11.6,1.5],[84,30.2,14.3,1.3],[92.4,32.4,17.0,2.0],[100,33.6,14.6,1.2],[110,35.4,11.4,1.2],[121,39,9.0,1.0],[141,46,7.6,1.0]];
const PINE=[60.6,22.4];
const POND={at:[6.4,60.4],r:7.6,level:1.25};
// The hole in the north wall, the groove over it, and the line the rope takes down into the bowl.
const CAVE=[60,-21],SILL=6.6,BENCH=15;
const ANCHORS={start:[55.0,24.9],'p-archer':[56.2,23.9],'p-mage':[53.7,24.4],'p-knight':[55.4,26.2],
  threshold:[60,-20.2],'gate-door':[60,-21.0],'gate-wheel':[60,-26.7],'gate-rope':[60,-15.6],
  'haul-from':[60,-11.0],'haul-to':[59.6,12.0],hollow:[60,-4],shelf:[50.2,-25.6],scree:[78,-11.6],
  exit:[14,28.2],spawn:[72.6,-15.4],westSaddle:[38,27.2],hump:[57,24.6],eastSaddle:[75,27.6],gate:[46.6,24.6],
  flowers:[102.4,56.4],westBay:[42.6,51.0],eastBay:[72.0,54.6],yard:[31.0,65.0],
  'trace-rope':[28.4,64.2],'trace-mouth':[56.6,-17.2],'trace-gate':[47.0,25.9],
  'supply-lamp-east':[90.2,34.2],'supply-lamp-west':[19.4,31.8],'supply-lamp-yard':[34.8,60.2]};
const at=name=>{let v=ANCHORS[name];while(typeof v==='string')v=ANCHORS[v];return v;};
const foe=(kind,role,x,y,look,more)=>({site:[x,y],kind,role,level:8,...(look&&{look}),...more});
const lead={level:9,elite:true};
const straw=(role,x,y,look,body)=>foe('human',role,x,y,look,{name:'들린 허수아비',body:'straw-'+body});
const posted=(role,x,y,look,more)=>foe('warden',role,x,y,look,{name:'걷는 장승',...more});
const DOOR=[60,-21];
const HAUL=Array.from({length:12},(_,i)=>[60-.03*(i>>1)+(i&1?1:-1)*(.86+.1*((i*5)%3)),-8.0+(i>>1)*1.75+(i&1?.26:0)]);
const FOES={
  // Who pulls: two files with the rope between them, faces to the door.
  ...Object.fromEntries(HAUL.map(([x,y],i)=>['pull-'+i,foe('warden','E1',+x.toFixed(2),+y.toFixed(2),[60,-40],{name:'끄는 장승',body:'post-'+(1+i*3%4),...(i<2&&lead)})])),
  // What has come down the scree to wait for the door, and does not look round.
  'mouth-0':foe('hound','E2',72.6,-14.6,DOOR),'mouth-1':foe('hound','E2',75.6,-12.8,DOOR),'mouth-2':foe('hound','E2',78.6,-11.0,DOOR),'mouth-3':foe('ghost','E2',73.8,-11.4,DOOR),'mouth-4':foe('hound','E2',81.0,-8.6,DOOR,lead),'mouth-5':foe('ghost','E2',77.0,-8.4,DOOR),
  // Up on the shelf with the wheel.
  'shelf-0':foe('lantern','E3',55.8,-28.2,[56,0]),'shelf-1':foe('lantern','E3',64.6,-28.2,[64,0]),'shelf-2':foe('crow','E3',57.4,-29.0,[56,10],{altitudeAt:'gate-wheel',airOffset:3.6}),'shelf-3':foe('crow','E3',62.6,-29.0,[62,10],{...lead,altitudeAt:'gate-wheel',airOffset:4.4}),
  // Among the posts some have roots that walk.
  'post-a':posted('E4',46.0,-5.2,DOOR),'post-b':posted('E4',73.4,-3.6,DOOR),'post-c':posted('E4',49.0,6.6,DOOR),'post-d':posted('E4',70.8,6.4,DOOR,lead),
  // Along the ledge under the crest.
  'ledge-0':foe('crow','E5',65.0,18.3,DOOR,{altitudeAt:'ledge-air',airOffset:3.4}),'ledge-1':foe('crow','E5',69.4,18.6,DOOR,{...lead,altitudeAt:'ledge-air',airOffset:4.2}),'ledge-2':foe('bat','E5',45.8,18.7,DOOR,{altitudeAt:'ledge-air',airOffset:2.6}),'ledge-3':foe('bat','E5',39.6,20.4,DOOR,{altitudeAt:'ledge-air',airOffset:3.2}),
  // In the stream of blocks.
  'block-0':foe('boar','E6',30.4,13.6,[44,4],lead),'block-1':foe('hound','E6',33.6,11.0,[44,2]),'block-2':foe('hound','E6',27.2,15.0,[44,4]),'block-3':foe('lantern','E6',34.8,15.6,[46,4]),
  // They weep before a table where the rite was broken off.
  'weep-0':foe('mourner','E7',54.0,-16.4,DOOR),'weep-1':foe('mourner','E7',55.4,-14.6,DOOR),'weep-2':foe('mourner','E7',52.4,-14.2,DOOR),
  // What roots in the fields, and what was put up against the birds.
  'field-0':foe('boar','E8',45.4,37.8,[46,30],lead),'field-1':foe('hound','E8',42.6,39.6,[46,30]),'field-2':straw('E8',50.2,33.0,[57,24],2),'field-3':straw('E9',66.0,33.8,[57,24],1),'field-4':foe('boar','E9',72.2,37.0,[66,28]),'field-5':foe('hound','E9',75.2,34.6,[66,28]),
};
ANCHORS['ledge-air']=[58,18.4];
const WAVES={};
const wait=(anchor,radius,alarm=anchor)=>({mission:'wait',trigger:'approach',anchor,radius,alarm});
const waits=(ids,...a)=>Object.fromEntries(ids.map(id=>[id,wait(...a)]));
// Two lots do not fight for the ground they stand on: the one has a door to raise, the other waits for it (src/cte/gate.mjs).
const bound=alarm=>({mission:'wait',trigger:'flag',flag:'event:'+alarm,alarm});
const GATE={door:'gate-door',inset:.6,threshold:'threshold',from:'haul-from',to:'haul-to',wheel:'gate-wheel',rope:'gate-rope',
  // Metres the slab goes up, how far it stands open when one first sees it, rounds to the top.
  lift:4.5,ajar:.22,rounds:7,least:6,
  crew:HAUL.map((_,i)=>'pull-'+i),rush:['mouth-0','mouth-1','mouth-2','mouth-3','mouth-4','mouth-5'],rushAt:.34};
const BEHAVIORS={
  ...Object.fromEntries(GATE.crew.map(id=>[id,bound('let-go')])),...Object.fromEntries(GATE.rush.map(id=>[id,{...wait('scree',8.5,'rush')}])),
  ...waits(['shelf-0','shelf-1','shelf-2','shelf-3'],'gate-wheel',12,'shelf'),
  ...waits(['ledge-0','ledge-1'],'ledge-air',11,'ledge'),...waits(['ledge-2','ledge-3'],'gate',10,'ledge'),
  ...waits(['block-0','block-1','block-2','block-3'],'blocks',9),...waits(['weep-0','weep-1','weep-2'],'trace-mouth',8,'weep'),
  ...waits(['field-0','field-1','field-2'],'westField',9),...waits(['field-3','field-4','field-5'],'eastField',9),
};
Object.assign(ANCHORS,{blocks:[30.6,13.4],westField:[46.0,36.4],eastField:[70.4,35.2]});
for(const id of ['post-a','post-b','post-c','post-d']){ANCHORS['at-'+id]=FOES[id].site;BEHAVIORS[id]=wait('at-'+id,5.6,'posts');}

// White from the foot of the hill to the road on its back.
const FIELDS=[
  [[62.6,30],[66.4,28.0],[72,25.4],[78.4,26.4],[84,31.6],[87.4,37.6],[91.4,45],[94.6,53],[94.4,61],[88,66.6],[76.4,66.6],[73.0,69.4],[68.6,71.0],[63.4,70.4],[61.8,66.4],[63.4,59],[62.6,50],[62.8,40],[61.6,35]],
  [[31.4,31.2],[35.4,27.0],[42.0,26.4],[48.4,28.0],[51.2,33],[51.4,42],[49.8,52],[48.6,62.6],[42.4,63.6],[38.2,58],[36.0,50],[26,52.6],[21.8,46],[22.4,38.6],[26.4,34.8]],
  [[99.6,62.6],[101.6,55],[103.6,49.6],[108.6,46.8],[112.4,48.4],[113.8,55],[112.6,63],[111.6,69.0],[108.4,71.0],[105.8,70.6],[102.4,67.0]],
];
const YARD=[[20.6,59.4],[23.0,56.0],[29.0,55.2],[37.6,57.0],[39.8,64.6],[36.4,71.4],[27,72.6],[20.4,68.6]];
// The floor of the bowl; from its edge the ground goes up on every side.
const HOLLOW=[[42.4,4.0],[41.0,-3],[42.4,-10],[46.8,-16.4],[53.0,-21.0],[67.0,-21.0],[73.2,-16.4],[77.2,-9],[77.4,-1],[75.4,5.4],[74.6,9.4],[70.8,13.4],[62.4,14.6],[55,15.4],[47.6,15.0],[43.0,13.4],[41.4,9.4]];
// What holds the fields up: each runs along the hill until it dies into a spur or a stone. One has come down, and feet have worn the gap.
const BANKS=[[[36.9,46.4],[41,45.0],[46,43.4],[51.4,41.0]],[[37.0,52.6],[41.6,55.0],[46.4,55.6],[51.8,52.4]],[[61.6,44.6],[65.6,47.0],[70.6,48.2],[75.6,46.2]],[[61.4,63.6],[65.0,62.4],[69.2,62.3],[73.6,61.0],[77.6,58.6]],
  [[79.0,43.0],[84,44.8],[88.4,47.4],[92.6,48.6]],[[80.4,55.4],[85.5,57.6],[90.4,60.2],[94.6,61.2]],[[62.4,67.6],[65.4,69.6],[68.4,69.9],[73.6,67.6]],
  // Under each of the graves on the middle spur.
  [[55.2,44.4],[58.2,45.2],[61.4,44.2]],[[54.6,53.6],[57.8,54.4],[61.4,53.4]],[[54.4,62.8],[57.6,63.6],[61,62.6]]];
// The graves, the newest highest: [x, y, radius, height, arm of the bank behind].
const GRAVES=[[58.4,40.6,1.9,1.2,3.8],[58.0,50.0,1.8,.95,3.5],[57.6,59.4,1.9,.55,0]];
const DOME={at:[102.8,12.8],r:[12.4,9.6],yaw:-14,rise:4.6,sheets:3,lift:1.35,flat:.6,cracks:.4,seed:5,lean:[.03,-.05],keep:.8};
const KNOB={at:[17.4,11.4],r:[6.6,3.9],yaw:12,rise:3.0,sheets:2,lift:1.2,flat:.3,cracks:.4,seed:11,keep:.7};
const BROW={at:[11.4,41.4],r:[4.6,6.8],yaw:14,rise:2.2,sheets:2,lift:1.1,flat:.8,cracks:.2,seed:19,keep:.6};
// The lower bank breaks through the edge of the road, and the road goes round it.
const ROAD={at:[83.6,76.0],r:[5.8,3.2],yaw:-8,rise:1.0,sheets:2,lift:1.0,flat:.7,cracks:.5,seed:27,keep:.5};
// The lee face over the turned posts, west to east: [x, where its foot stands, height of its lip, how far back it leans, how much of a step it has].
const FACE=[[34,13.6,9.6,6.4,0],[42.4,13.8,9.8,5.4,0],[45.4,14.4,9.6,3.0,.2],[48.2,12.4,10.6,3.4,.8],[51.2,11.9,11.6,3.6,1],[53.2,13.4,10.8,2.4,.6],[54.6,16.2,9.2,1.2,0],[58.2,17.1,10.3,.8,0],[60.8,16.4,9.6,1.0,0],[62.6,14.6,10.2,1.6,.4],[64.8,12.8,9.8,3.4,.9],[68.0,12.2,11.7,3.4,.7],[70.2,13.6,9.2,2.6,1],[73,13.6,9.6,4.6,0],[81,13.2,9.6,6.2,0]];
// And once more inside the fork where one sets out.
const FORK={at:[99.4,69.4],r:[4.6,2.9],yaw:-14,rise:.55,sheets:1,lift:1.0,flat:.7,cracks:.4,seed:31,keep:.5};
const facing=x=>{let i=1;while(i<FACE.length-1&&FACE[i][0]<x)i++;const a=FACE[i-1],b=FACE[i],t=smooth(x,a[0],b[0]);return a.map((v,k)=>lerp(v,b[k],t));};
// Blocks from the west head down into the hollow: [x, y, half width].
const BLOCKS=[[11.6,15.0,2.2],[16.4,15.2,1.9],[21.4,13.2,3.2],[27,11.2,3.9],[33,10.8,2.9],[38.6,9.6,1.7]];
const SILVER=[[106.4,31.4],[106.0,25.0],[107.6,20.4],[112.6,15.4],[118.6,14.6],[120,24],[119.6,34],[114.4,33.4],[110.6,32.4]];
// Long grass on the banks below the road.
const LONG=[[[99.6,79.2],[103.6,77.8],[108.2,78.4],[108.6,83],[104,86.6],[98.4,85.4]],[[57,85.6],[66,87.2],[75,86.2],[84,85.4],[90.6,83.6],[94,86.6],[82,89.6],[58,89.4]]];
const MARSH={at:[11.6,80.6],r:[6.2,3.5],level:1.1};
// The lowest of the old road: water stands under the south stone and does not leave.
const SINK={at:[67.6,81.4],r:[7.4,2.0],level:1.42};
// The greatest of them, older than the door, rotten at the foot (editable/cte/gimmicks.json).
const GREAT=Object.fromEntries(readGimmicks()['act1-08'].filter(e=>e.asset==='jangseung-great').map(e=>[e.id,[e.x,e.y,e.scale]]));
const CREST_POSTS=[['watch',44.2,25.9,1.3],['worn',48.9,25.6,1.12],['quiet',52.8,24.4,1.22],['quiet',59.6,23.9,1.1],['worn',65.4,25.6,1.2]];
const at0=(x,y)=>Math.max(...GRAVES.filter(g=>Math.hypot(x-g[0],y-g[1])<6).map(g=>g[1]+g[2]+1.6));
const noise1=v=>fbm(v,7.3,2,119);
const QUIET=new Set(['gap','blocks','rim','ledge','window','dome','silver','brow','gully','shore','link','shrine','over','north']);

export default function(){
  const land=createLand({grid,seed:808}),sown=(x,y)=>Math.max(...FIELDS.map(p=>within(p,x,y)));
  const backs=[DOME,KNOB,BROW,ROAD,FORK].map(dome),bare=(x,y)=>Math.max(...backs.map(f=>f.bare(x,y)));
  const blocks=curve(BLOCKS,.8),stony=(x,y)=>{const q=nearest(blocks,x,y);return smooth(q.row[2]+(fbm(x*.3,y*.3,2,31)-.5)*2.4-q.d,-.4,1);};
  const mass=[
    ...CREST.map(r=>r.slice(0,3)),
    // Behind the hill, as if it had never been hollowed out.
    [-10,-48,20],[8,-48,24],[26,-48,27.5],[44,-48,29.5],[60,-48,28],[78,-48,29.5],[98,-46,27],[118,-48,25],[141,-48,22],[-10,-31,18],[6,-31,20],[22,-31,22.5],[37,-37,25],[49,-38,26],[60,-39,24.6],[72,-38,26],[86,-34,24],[102,-30,21.5],[122,-28,20],[141,-26,18],
    [-10,-14,16.5],[-10,4,14.4],[-10,14,13.6],[8,-15,18.6],[8,-2,18],[7,8,16.4],[14,4,17.0],[7,17,15.0],[17,17.4,12.9],[25,14.6,10.6],[33,12.8,8.4],[24,-15,19.5],[26,2,15.4],[34,4,12.6],[40,-16,17],[40,-6,13.8],[41,20,10.4],[52,19,11.0],[63,19,11.0],[74,20,10.0],[57,8,13],[58,-4,12],[59,-16,14],[74,-6,13.4],[80,-16,17],[86,0,14.4],[87,16.8,10.8],[88,8,11.4],[94,-16,19],[98,2,16.0],[95.6,20.6,13.8],[103,13,14.4],[110,-10,19.5],[113,4,15.0],[113,20,12.4],[114,28,11.2],[126,-12,19],[128,10,15.4],[128,26,10.6],[141,-10,18],[141,14,13.6],[141,32,9.4],
    // The west spur and the bluff over the black water.
    [17.6,40,13.2],[16.6,48,10.4],[15.8,56,7.6],[16.6,63,5.0],[15.6,72,3.4],[4,38,9.6],[-2,46,6.4],[-10,40,9.4],[-10,58,4.0],[-6,70,2.6],[4,74,1.9],[-10,84,2.4],
    [6,52,3.4],[10,60,2.0],[3,62,.9],
    // The west bay.
    [30,38,9.4],[24,46,8.4],[34,46,6.9],[29,52,5.5],[42,38,9.6],[42,47,7.2],[41,55,4.9],[31,59,3.5],[38,63,3.0],[46,62,3.5],
    // The middle spur.
    [57.4,34,13.6],[56.2,44,11.2],[54.8,54,8.0],[53.6,62,5.2],[52.8,69,3.5],
    // The east bay.
    [66,35,11.4],[68,45,8.4],[70,55,5.8],[72,65,3.9],[78,39,9.8],[80,50,7.2],[82,60,5.0],[84,69,3.6],[62.4,50,8.2],[62.4,61,4.7],
    // The east spur and the bay where the road comes in.
    [94.8,42,13.0],[97.4,51,9.3],[99.0,60,6.1],[99.8,67,4.3],[106,44,9.8],[108,53,7.0],[109,61,5.4],[109,68,4.6],[108,75,4.1],[119.4,46,10.0],[121.6,56,8.6],[121,64,6.6],[119,72,4.9],[128,52,8.8],[128,62,7.0],[128.6,72,6.0],[141,58,8.6],[141,70,7.6],[141,84,6.2],[128,86,4.6],[112,88,3.2],
    // The foot of the hill.
    [4,88,2.0],[22,83.4,4.0],[29,75.4,3.4],[33,85.6,5.4],[41,75.6,3.8],[45,86.4,3.6],[53,75.4,3.9],[54,87.4,5.2],[62,76.4,4.6],[74,88.6,5.0],[79,77.2,4.7],[86,88,5.2],[92,75.6,3.9],[98,84.6,5.6],[108,82.6,4.6],[117,82,4.2],[12,94,1.4],[40,94,2.3],[70,94,2.6],[100,94,3.4],
  ];
  const ways={
    ridge:[[8,26.2,14.0,1.2],[14,28.2,15.2,1.2],[20.6,30.4,16.35,1.7],[29,29.2,13.9,1.1],[38,27.2,11.5,1.2],[47,25.2,13.2,1.1],[57,24.6,14.95,1.4],[66,25.4,13.6,1.1],[75,27.6,11.6,1.2],[84,30.2,14.3,1.1],[92.4,32.4,16.95,1.7],[100,33.6,14.6,1.1],[110,35.4,11.4,1.1],[121,39,9.1,1.1],[131,43,8.2,1.0]],
    foot:[[141,64.6,8.0,1.6],[134,67.2,6.9,1.6],[127,69.8,6.0,1.6],[117.6,72.6,4.9,1.5],[108,73.8,4.2,1.6],[98,75,3.7,1.3],[91.6,74.6,3.6,1.1],[86.4,71.7,3.6,.85],[80.4,71.2,3.5,1.0],[73.4,72.2,3.4,1.1],[66.4,73.2,3.4,.85],[60,71.4,3.35,1.2],[50,70.4,3.1,1.3],[39.4,68.2,3.0,1.4],[31.4,65.2,3.0,1.7]],
    // The way the straw rope is carried up every year.
    carry:[[38,27.2,11.5,1.3],[37.2,33.6,10.0,1.25],[34.4,41.0,8.2,1.25],[34.8,48.6,6.3,1.25],[33.2,56.2,4.3,1.3],[31.2,63.6,3.1,1.7]],
    west:[[31.2,65.2,3.1,1.3],[23.4,68.6,3.15,1.2],[18.2,64.4,4.6,1.1],[16.0,57.4,7.0,1.1],[16.6,49.6,9.8,1.1],[17.8,41.0,12.8,1.1],[20.4,32.4,16.1,1.4]],
    east:[[107.6,73.8,4.2,1.2],[104.9,69.6,4.6,1.1],[105.4,63.2,5.4,1.1],[104.2,56.2,6.9,1.2],[100.4,49.0,9.5,1.2],[96.6,41.6,13.0,1.2],[93.0,34.0,16.7,1.5]],
    middle:[[56.6,70.9,3.25,1.1],[53.6,67.0,4.0,1.0],[52.8,61.4,5.6,1.0],[53.2,52.4,8.5,1.0],[54.0,43.4,11.2,1.0],[56.0,34.2,13.6,1.1],[57.2,25.6,14.9,1.4]],
    bay:[[83.4,71.3,3.55,1.1],[80.4,67.6,4.0,1.0],[79.0,62.4,4.7,1.1],[77.0,52.4,6.9,1.1],[77.2,42.2,9.0,1.1],[75.8,33.4,10.9,1.1],[75.2,28.2,11.6,1.2]],
    // Round the back, saddle to saddle, across the floor of the bowl.
    behind:[[38,27.2,11.5,1.2],[34.0,22.6,10.0,1.1],[34.8,16.4,8.2,1.1],[40.0,11.6,6.3,1.2],[47.4,9.6,5.1,1.3],[59.4,9.2,4.75,1.8],[67.2,9.8,5.1,1.3],[74.8,11.8,6.3,1.2],[80.0,16.2,8.2,1.1],[80.0,22.4,10.0,1.1],[75.4,27.2,11.6,1.2]],
    // Where something heavy has been dragged to and fro from the door, year after year.
    haul:[[59.4,11.6,4.9,1.9],[59.8,5,4.5,2.0],[60,-2,4.3,2.1],[60,-9,4.7,2.1],[60,-15,5.7,2.3],[60,-19.6,SILL,2.6]],
    // The old road, down through the scree to the sill.
    scree:[[87.2,8.6,10.9,.9],[88.0,3,10.4,1.0],[86.4,-4,9.4,1.0],[80.4,-10.2,8.2,1.1],[72.6,-15.4,7.1,1.2],[65.6,-18.6,6.65,1.3],[60,-19.6,SILL,1.8]],
    // And by the west, up on the shelf over the hole, past the wheel and round.
    over:[[40.0,11.6,6.3,1.1],[34.6,6.6,8.8,.9],[31.8,-.6,11.0,.9],[32.6,-8,12.6,.9],[37.0,-15,13.8,.9],[43.6,-20.8,14.4,.9],[50.2,-26.2,14.8,1.2],[54.8,-29.0,BENCH,1.3],[60,-29.4,BENCH,1.4],[65.2,-29.0,BENCH,1.3],[70.2,-26.0,14.8,1.0],[77.6,-20.4,13.8,.9],[85.0,-14.0,12.8,.9],[90.0,-5.4,11.8,.9],[88.0,3,10.4,.9]],
    north:[[70.2,-26.0,14.8,.9],[76.8,-30.4,18.2,.9],[74.4,-37,21.6,.9],[66.2,-41,23.8,.9],[60.4,-48,27,.9]],
    // Down the lee side among the blocks, and above them along the rim.
    blocks:[[9.6,26.6,14.3,.9],[8.8,21.6,14.7,.9],[12.6,18.4,14.0,.9],[18.6,17.4,12.7,.9],[24.6,16.0,11.2,.9],[30.0,14.4,9.7,.9],[35.0,13.6,8.0,1.0]],
    rim:[[8.8,21.6,14.7,.9],[6.8,15.6,15.4,.9],[8.4,9.2,16.3,1.0],[14.6,6.2,16.2,.9],[21.4,6.4,14.8,.9],[28.0,6.8,12.2,.9],[34.4,8.2,9.0,.9],[40.4,11.4,6.2,1.0]],
    // Under the crest, over the turned posts; and the gate of stone that lets one down to it.
    ledge:[[34.2,21.0,9.8,.9],[39.6,20.4,10.2,.8],[45.6,18.6,10.2,.85],[52,18.3,10.3,.8],[58,18.4,10.5,1.0],[64,18.2,10.4,.8],[70,18.6,10.2,.8],[75.6,20.0,9.9,.85],[80.1,21.0,9.6,.9]],
    window:[[47.2,25.2,13.2,.9],[47.0,22.4,12.3,.9],[45.8,18.8,10.3,.9]],
    // The gap behind the east post, the bald back, and the long grass past it.
    cleft:[[80.2,18.4,8.9,.9],[86.0,18.0,10.3,.8],[90.6,18.6,12.0,.8],[95.2,22.0,14.2,1.0],[95.8,27.2,15.7,.95],[93.4,31.6,16.85,1.0]],
    dome:[[95.2,22.0,14.2,.9],[99.4,18.4,16.4,1.0],[103.2,13.4,18.5,1.2],[100.4,8.0,16.7,1.0],[94.0,6.8,13.8,.9],[87.2,8.6,10.9,.9],[81.0,11.4,8.0,.9],[76.2,12.4,6.6,1.0]],
    silver:[[110,35.4,11.4,.9],[112.4,29.6,11.4,.9],[113.6,22.4,12.6,.9],[110.6,16.4,15.3,.9],[103.2,13.4,18.5,1.0]],
    brow:[[17.4,44.6,11.5,.9],[13.0,46.4,11.0,1.0],[9.2,45.4,9.4,.9],[6.6,39.4,9.7,.9],[6.8,33,11.6,.9],[8.6,26.6,14.0,.9]],
    gully:[[101.0,47.8,9.7,.9],[105.4,43.0,8.9,1.0],[110,42.2,8.7,1.1],[114.2,44.4,8.5,.9],[116.2,51.6,7.3,.9],[115.6,60,6.0,.9],[114.6,67.4,5.1,.9],[113.2,73.2,4.6,1.0]],
    'gully-up':[[112.6,43.2,8.7,.9],[113.0,38.8,10.1,.9],[110,35.4,11.4,.9]],
    // The black water is held by a bank; the old road came over it, through the wood below the new one.
    shore:[[18.2,64.4,4.6,.9],[15.4,68.2,3.0,.9],[11.8,71.6,2.1,1.0],[5.0,73.6,2.1,1.0]],
    old:[[11.8,71.6,2.1,1.0],[16.6,75.4,2.3,1.1],[24.0,79.2,2.5,1.1],[32,80.0,2.6,1.1],[41,80.8,2.6,1.2],[49.6,80.4,2.4,1.1],[57.4,82.2,1.9,1.1],[66.0,84.0,1.6,1.1],[74.4,82.8,1.6,1.1],[83,82.6,1.9,1.1],[91.4,80.4,2.8,1.1],[98.2,75.4,3.7,1.1]],
    gap:[[92.0,74.7,3.6,.9],[89.4,77.0,3.1,.8],[86.8,80.2,2.3,.8],[82.0,82.7,1.85,.9]],
    shrine:[[107.6,73.8,4.2,1.0],[110.0,78.2,4.3,.9],[110.6,82.4,4.2,1.0]],
    link:[[50.4,70.4,3.1,1.0],[47.8,75.4,2.9,.9],[48.6,80.6,2.45,1.0]],
  };
  land.plate([...mass,...['foot','carry','west','east','middle','bay'].flatMap(k=>ways[k].filter((_,i)=>i%2===1).map(p=>p.slice(0,3)))]);
  land.ridge(CREST,{run:1.5,soft:2.4});
  // North of the crest the hill has fallen away. What is left stands round a bowl, in steps, like the seats of a court.
  const hill=Float64Array.from(land.z),floorAt=(x,y)=>4.35+(fbm(x*.13,y*.13,3,83)-.5)*.7+.5*smooth(y,-2,10)+(SILL-4.4)*smooth(-y,7,18.6);
  land.set((x,y,z)=>{
    const d=within(HOLLOW,x,y)+(fbm(x*.16,y*.16,3,81)-.5)*3.0,out=-d;if(out<=-1.5)return Math.min(z,floorAt(x,y));
    const up=Math.max(0,out+1.5),rise=.60*up+.010*up*up;return Math.min(z,floorAt(x,y)+rise);
  });
  // The far wall comes forward round the hole: a sheer face, a shelf, and another face behind it.
  const foot=x=>-22.2+.036*Math.pow(Math.max(0,Math.abs(x-60)-3),2)+(noise1(x*.4)-.5)*1.1;
  land.set((x,y,z)=>{
    const show=1-smooth(Math.abs(x-60),12,20);if(show<=0||y>-8)return z;
    const t=foot(x)-y+(fbm(x*.4,y*.4,2,87)-.5)*.5;if(t<0)return z;
    const face=lerp(land.at(x,foot(x)+.6),BENCH-.2,smooth(t,0,1.9)),h=t<1.9?face:t<8.6?BENCH-.2+.03*t:lerp(BENCH,23.4,smooth(t,8.6,12.4));
    return lerp(z,t>12.4?Math.max(z,23.4+.3*(t-12.4)):h,show);
  });
  // The lee face: two buttresses, a deep recess between them with what fell out of it, and one joint open to the ledge.
  land.set((x,y,z)=>{
    const show=smooth(x,37,42)*(1-smooth(x,74,79));if(show<=0||y<9||y>21)return z;
    const n=(fbm(x*.45,y*.2,2,91)-.5)*1.3,[,foot,lip,back,step]=facing(x+n*.5),floor=4.9+(fbm(x*.2,y*.2,2,93)-.5)*.6,t=(y-foot-n*.4)/back;
    const h=t<=0?floor:t<1?floor+(lip-floor)*lerp(smooth(t,0,1),smooth(t,0,.26)*.52+smooth(t,.66,1)*.48,step):lerp(lip,land.at(x,y,hill),smooth(y-foot-back,0,2.6));
    const gully=(1-smooth(Math.abs(x-62.7+(y-15)*.18),.5,1.5))*smooth(y,13,14.4);
    return lerp(z,lerp(h,Math.min(h,lerp(5.4,10.2,clamp((y-14.4)/3.4))),gully),show);
  });
  // The spur ends in the water on its west side, and the water has found a joint in it.
  land.set((x,y,z)=>{const d=POND.r+(fbm(x*.24,y*.24,3,85)-.5)*3-Math.hypot(x-POND.at[0],(y-POND.at[1])*.86);return d<=-2.6?z:Math.min(z,lerp(z,-.35,smooth(clamp((d+2.6)/4.0),0,1)));});
  for(const [name,line] of Object.entries(ways))land.way(line,{name,quiet:QUIET.has(name)});
  // Granite comes up through it, water has cut what is soft, and the steep parts have opened along their joints.
  for(const o of [DOME,KNOB,BROW,ROAD,FORK]){const f=dome(o);land.set((x,y,z)=>f(x,y,z,{way:land.at(x,y,land.trail)}));}
  erode(land.z,land,{seed:8,deep:3.2,force:1.0,spread:1.0,least:5,steps:30,keep:(k,x,y)=>{
    const crest=nearest(CREST,x,y).d,fields=Math.max(sown(x,y),within(YARD,x,y));
    return smooth(land.trail[k],.8,4.6)*smooth(crest,2.6,6)*smooth(-fields,0,3.5)*(1-smooth(bare(x,y),.1,.6))*smooth(-within(HOLLOW,x,y),-1,2.5)*(y>74?.4:1)*smooth(Math.hypot(x-POND.at[0],y-POND.at[1]),POND.r,POND.r+4);}});
  {const was=Float64Array.from(land.z),h=(x,y)=>land.at(x,y,was),tilt=(x,y)=>Math.hypot(h(x+1.2,y)-h(x-1.2,y),h(x,y+1.2)-h(x,y-1.2))/2.4;
    land.set(blockwork(h,{size:[3.6,2.6],yaw:8,rise:1.5,settle:.4,tilt:.05,cleft:1.2,seed:23,where:(x,y)=>smooth(tilt(x,y),.78,1.15)*smooth(land.at(x,y,land.trail),1.3,2.4)*(1-smooth(bare(x,y),.05,.4))*(x>40&&x<76&&y>10&&y<19?.55:x>30&&x<90&&y<24&&y>-6?1:x<20&&y>28&&y<60?.8:.5)}));}
  // The gap behind the east post has a wall on either hand, and the old road has been walked down into the ground.
  land.wall([[94.2,21.6],[90.2,20.9],[86,20.4],[83.4,20.6]],{lift:2.6,soft:.5,reach:4.5,ragged:.8,clear:1.9}).wall([[85.0,15.8],[89.6,16.3],[93.6,17.4],[96,18.6]],{lift:2.2,soft:.5,reach:4.5,ragged:.8,clear:1.9});
  {const old=curve(ways.old,.8);land.set((x,y,z)=>{const d=nearest(old,x,y).d;return z+1.0*smooth(d,1.2,2.3)*(1-smooth(d,3.6,8))*smooth(x,20,27)*(1-smooth(x,88,95))*smooth(land.at(x,y,land.trail),1.2,2.3);});}
  const tilled=Float64Array.from(land.z);
  for(const line of BANKS)land.wall(line,{lift:1.7,soft:.5,reach:4.2,ragged:.5,clear:2.0});
  land.set((x,y,z)=>lerp(land.at(x,y,tilled),z,smooth(Math.hypot((x-69.0),(y-62.4)*.6),.9,1.7)));
  land.weather({swell:.8,rib:1.2,bed:1.1,hold:9,mask:(x,y)=>(1-.8*bare(x,y))*(1-.7*stony(x,y))*smooth(-Math.max(sown(x,y),within(YARD,x,y),within(HOLLOW,x,y)),-.5,4)*(x>40&&x<76&&y>10&&y<20?0:1)*(x>10&&x<118&&y>20&&y<84?.55:1)});
  land.level(YARD,3.1,{soft:1.4,ragged:.4});
  land.clearing(103.4,74.4,3.95,3.4,{firm:.7}).clearing(92.2,32.6,16.95,2.9,{firm:.75}).clearing(20.8,30.6,16.35,2.9,{firm:.75}).clearing(31.0,65.0,3.05,4.6,{firm:.7}).clearing(55.0,24.9,14.6,2.6,{firm:.7}).clearing(60.2,18.5,10.4,2.6,{firm:.8}).clearing(60,-18.6,SILL,3.6,{firm:.8}).clearing(60,-27.8,BENCH,2.9,{firm:.8}).clearing(127.4,70.0,6.0,5.8,{firm:.24});
  // A rock floor under the brow; the graves on their steps, the oldest almost gone back into the hill.
  land.set((x,y,z)=>{const e=smooth(x,101.0,103)*(1-smooth(x,111.8,113.8));return e*(1-smooth(Math.abs(y-41.4),2.0,2.7))>0?lerp(z,8.7,e*(1-smooth(Math.abs(y-41.4),2.0,2.7))):z;});
  land.tread();
  {const rise=Float64Array.from(land.z),was=(x,y)=>land.at(x,y,rise);
    {const joint=curve([[6.6,55],[5.4,50.6],[4.4,47.4],[5.0,44.2]],.6);land.set((x,y,z)=>{const q=nearest(joint,x,y),d=q.d+(fbm(x*.5,y*.5,2,95)-.5)*.8;return d>2.2?z:Math.min(z,lerp(-.3,z,smooth(d,1.0,2.1)));});}
    // The lee face comes away in blocks, so that its joints lie as well as stand.
    {const cubes=blockwork(was,{size:[3.0,2.2],yaw:-9,rise:1.7,settle:.5,tilt:.09,cleft:.9,merge:.4,seed:53});
      land.set((x,y,z)=>{const v=smooth(x,43.4,46)*(1-smooth(x,71.5,74))*smooth(y,11,12)*(1-smooth(y,15.6,17));return v<=0?z:lerp(z,Math.max(4.7,cubes(x,y,z)),v*smooth(land.slopeAt(x,y),.5,.9)*smooth(land.at(x,y,land.trail),1.2,2.4));});}
    // Rubble under the recess.
    land.set((x,y,z)=>{const d=Math.hypot((x-58.4)/1.15,y-16.8)+(fbm(x*.5,y*.5,2,97)-.5)*.9;return y>17.4||d>4?z:Math.max(z,z+2.3*Math.pow(1-d/4,1.2)*(1-smooth(z,7,9)));});
    // The crest breaks off beside the road; elsewhere its rock stands up a step along the edge.
    const top=curve(ways.ridge,.6),sheet=blockwork((x,y)=>was(x,y)+.75,{size:[2.8,1.9],yaw:-6,rise:.7,settle:.5,tilt:.05,cleft:.5,seed:37});
    land.set((x,y,z)=>{if(x<36||x>93||y>32)return z;const q=nearest(top,x,y),e=q.row[1]-y;if(e<1||e>7)return z;
      const drop=smooth(x,60.8,62.6)*(1-smooth(x,68.4,70.6))*smooth(Math.hypot(x-PINE[0],y-PINE[1]),1.5,2.4),rib=Math.max(smooth(x,37,40)*(1-smooth(x,44.2,45.4)),smooth(x,48.6,49.8)*(1-smooth(x,53,55)),smooth(x,78,80)*(1-smooth(x,87,89.5)));
      z=lerp(z,Math.max(z,sheet(x,y,z)),rib*smooth(e,1.5,2.1)*(1-smooth(e,3.6,4.8))*smooth(land.at(x,y,land.trail),1.0,1.6));
      return Math.min(z,lerp(z,10.7,drop*smooth(e,1.5,2.7)));});
    // A squeeze behind the east post: stone close on either hand, the south side stepped back.
    const gap=curve(ways.cleft,.6),steps=blockwork((x,y)=>was(x,y),{size:[2.4,1.8],yaw:10,rise:.9,settle:.3,tilt:.04,seed:39});
    land.set((x,y,z)=>{if(x<82||x>92.4||y<13||y>25)return z;const q=nearest(gap,x,y),e=y-q.row[1],a=Math.abs(e),along=smooth(x,83.2,85)*(1-smooth(x,89.4,91.2)),base=q.row[2];
      const up=e>0?1.15*smooth(a,1.0,1.7)+1.7*smooth(a,2.3,3.1):2.6*smooth(a,1.0,1.8)+1.2*smooth(a,2.6,3.6);
      return lerp(z,Math.max(z,base+up),along*(1-smooth(a,4.2,6.4)));});
    // The rock over the water comes away in sheets.
    const sheets=blockwork((x,y)=>was(x,y),{size:[4.4,3.0],yaw:62,rise:1.15,settle:.25,tilt:.02,cleft:1.0,merge:.35,seed:43});
    land.set((x,y,z)=>lerp(z,sheets(x,y,z),smooth(backs[2].bare(x,y),.1,.5)*smooth(land.at(x,y,land.trail),1.1,1.9)));}
  for(const [x0,y0,r,tall,arm] of GRAVES){
    const base=land.at(x0,y0+r+.6);land.set((x,y,z)=>{const d=Math.hypot(x-x0,y-y0),hold=smooth(land.at(x,y,land.trail),1.0,2.0);z=lerp(z,base,(1-smooth(d,arm||r+.8,(arm||r+.8)+1.2))*hold);
      const back=arm&&y<y0+.6?.95*(1-smooth(Math.abs(d-arm),.35,1.25))*smooth(y0+.6-y,0,1.6):0;return z+hold*Math.max(back,tall*(1-smooth(d,.1,r+.75)));});}
  land.set((x,y,z)=>{const d=1-Math.hypot((x-MARSH.at[0])/MARSH.r[0],(y-MARSH.at[1])/MARSH.r[1])+(fbm(x*.24,y*.24,3,87)-.5)*.5;return d<=-.35?z:Math.min(z,lerp(z,MARSH.level-.8,smooth(d,-.35,.35)*smooth(land.at(x,y,land.trail),1.1,2.6)));});
  land.set((x,y,z)=>{const d=Math.hypot((x-45.6)/1.3,y-13.2);return d>2.6?z:Math.min(z,lerp(3.9,z,smooth(d,.8,2.2)));});
  land.set((x,y,z)=>{const d=1-Math.hypot((x-SINK.at[0])/SINK.r[0],(y-SINK.at[1])/SINK.r[1])+(fbm(x*.3,y*.3,3,89)-.5)*.5;return d<=-.3?z:Math.min(z,lerp(z,SINK.level-.75,smooth(d,-.3,.3)*smooth(land.at(x,y,land.trail),1.0,1.9)));});
  land.shelf(PINE[0],PINE[1],1.7);
  for(const [x,y,q] of [[24.2,3.2,2.7],[40.6,76.0,2.9],[54,77.8,3.3],[94.6,76.8,.8],[28.4,76.2,1.4],[10.6,14.9,.8],[58.4,43.2,1.1],[55.9,43.2,.8],[60.9,43.2,.8],[58,52.5,1],[96.4,61,2.6],[8.6,4.6,2.1],[115.8,84.8,2.0],[113.8,81,2.9],[111.6,79.6,.8],[33.6,75.4,3.0],[59.6,19.4,.7],[99.6,11,.8]])land.shelf(x,y,q);
  land.ease();
  land.pond({id:'black-pond',level:POND.level,at:POND.at,flow:[0,0],reach:22});
  land.pond({id:'marsh',level:MARSH.level,at:MARSH.at,flow:[0,0],reach:9});
  land.pond({id:'cold-water',level:4.42,at:[45.6,13.2],flow:[0,0],reach:4});
  land.pond({id:'sunk-water',level:SINK.level,at:SINK.at,flow:[0,0],reach:9});
  land.settle();
  // The hole itself goes in, and it is not clear how far.
  land.set((x,y,z)=>{const a=Math.abs(x-60)+(fbm(x*.9,y*.9,2,99)-.5)*.5;return a<2.9&&y<-20.6&&y>-23.4?Math.min(z,SILL-.02):z;});
  const seat=(x,y,r=.5,most=18)=>{
    for(let d=0;d<4;d+=.2)for(let k=0;k<(d?12:1);k++){
      const a=k/12*Math.PI*2+d,u=x+Math.cos(a)*d,v=y+Math.sin(a)*d;let ok=true;
      for(let i=0;i<8&&ok;i++)ok=land.degrees(u+Math.cos(i*.785)*r,v+Math.sin(i*.785)*r)<most;
      if(ok&&land.degrees(u,v)<most)return [+u.toFixed(2),+v.toFixed(2)];
    }
    console.log('! no level seat near',x,y);return [x,y];
  };
  for(const f of Object.values({...FOES,...WAVES}))if(!f.altitudeAt&&[0,1,2,3,4,5,6,7].some(i=>land.degrees(f.site[0]+Math.cos(i*.785)*.5,f.site[1]+Math.sin(i*.785)*.5)>26))f.site.splice(0,2,...seat(...f.site,.4,24));

  const crags=()=>[
    {id:'west-head',form:'c04-te5',at:[14.8,22.8],half:[3.9,2.7,6.6],yaw:18,lean:.04,step:.95},
    {id:'east-head',form:'c04-te10',at:[101.0,27.0],half:[4.2,3.0,6.2],yaw:-14,lean:-.04,step:.95},
    {id:'bluff',form:'c04-te7',at:[12.2,51.6],half:[2.6,3.8,5.6],yaw:8,lean:-.03,step:.85},
    {id:'south-stone',form:'c04-te5',at:[66.4,79.0],half:[3.4,2.6,4.4],yaw:22,lean:.03,step:.85},
  ];
  const far=(id,x,y,z,hx,hy,hz,yaw,step,lean,seed)=>({version:1,id,step,ops:[],domain:[-1,1].map(s=>[x,y,z].map((v,i)=>+(v+s*([hx,hy,hz][i]*(i<2?1.42:1.24)+4)).toFixed(3))),
    base:{shape:'island',center:[x,y,z],half:[hx,hy,hz],seed,variation:.96,outcrop:{kind:'spire',lean}},surfaceProfile:{version:2,kind:'granite-fractured',seed},transform:{offset:[0,0,0],scale:1,yawDeg:yaw},scenic:true,fixed:true});
  const clear=(x,y,r,wide=1.25)=>{
    const q=land.wayAt(x,y);if(q.d<(q.row?.[3]??1)+r*wide+.25||loud.some(l=>nearest(l,x,y).d<1.7+r*1.75))return false;
    if(Object.values({...FOES,...WAVES}).some(f=>!f.altitudeAt&&Math.hypot(f.site[0]-x,f.site[1]-y)<r*wide+1.2))return false;
    if(spots().some(s=>s.r<9&&Math.max(Math.abs(s.at[0]-x),Math.abs(s.at[1]-y))<s.r+r*wide+.9))return false;
    return (set??=props()).every(e=>Math.hypot(e.x-x,e.y-y)>r*wide+1.7*(e.scale??1));};
  const h=(x,y)=>land.at(x,y);let set;
  // One stone on another: the upper one rests on the crown of the lower, wherever the hill has let that sit.
  const pile=([x,y,r,o],[u,v,q,p])=>{
    if(!clear(x,y,r*.7))return [];
    const foot=Math.min(...[0,1.57,3.14,4.71].map(a=>h(x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6)));
    return [[x,y,r,{...o,tip:0}],[u,v,q,{...p,tip:0,on:foot+r*(o.tall*1.97-.52)-.16*q-h(u,v)}]];};
  // Joint blocks with their edges gone round, one course on another: [x, y, half depth, bottom, top, {long, yaw, tip}], heights in metres of the map.
  const tor=rows=>rows.map(([x,y,r,z0,z1,o])=>[x,y,r,{on:+(z0-h(x,y)).toFixed(2),tall:(z1-z0+.34)/r/1.94,sit:0,worn:0,ring:7,count:11,tip:0,yaw:0,long:1.2,...o}]);
  const stones=()=>[
    // One gate of stone in the crest: through it the turned posts are first seen.
    // Two stacks that were one rock, and the block that came down between them and stuck.
    ...corestones('stone-gate',h,{rows:tor([
      [42.5,22.2,1.95,10.0,13.9,{long:1.2,yaw:6}],[42.4,22.0,1.75,13.75,16.1,{long:1.3,yaw:-8}],[41.6,21.8,1.35,15.95,17.9,{long:1.15,yaw:24,tip:-.05}],[41.4,21.9,.8,17.75,18.6,{long:1.5,yaw:-15}],
      [50.2,22.1,1.35,10.4,13.2,{long:1.05,yaw:12}],[49.9,22.0,1.25,13.0,14.7,{long:1.05,yaw:-14,tip:.06}],[49.7,21.9,1.0,14.5,15.8,{long:1.25,yaw:24}],
      [46.0,22.1,1.4,15.55,17.6,{long:2.4,yaw:-4,tip:.05}],[44.9,22.0,.95,17.35,18.3,{long:1.6,yaw:16,tip:-.05}]])}),
    shelter('noon-brow',h,{line:[[103.6,39.8],[107.0,39.4],[110.2,39.7]],out:3.3,back:1.0,clear:3.2,rise:1.0,thick:1.7,floor:()=>8.7}),
    // What frames the hollow: on the west a stair of blocks, on the east one rock split from top to foot.
    ...corestones('hollow-heads',h,{rows:tor([
      [41.6,5.4,1.7,4.0,7.6,{long:1.35,yaw:30}],[38.6,5.6,1.8,4.6,9.0,{long:1.2,yaw:18}],[40.6,2.4,2.0,5.0,10.6,{long:1.2,yaw:34}],[37.4,2.6,2.1,7.0,12.0,{long:1.3,yaw:20}],[38.9,1.0,1.9,10.0,13.6,{long:1.35,yaw:8}],[36.6,.2,1.7,11.6,15.4,{long:1.2,yaw:40,tip:-.06}],[36.8,.3,1.2,15.2,16.7,{long:1.5,yaw:10}],[43.0,8.4,.75,4.2,6.3,{long:1.5,yaw:70,tip:.35}],
      [75.2,3.4,1.5,4.0,8.6,{long:1.6,yaw:-50}],[75.4,3.2,1.4,8.4,12.4,{long:1.55,yaw:-46,tip:.04}],[75.7,3.0,1.15,12.2,14.6,{long:1.6,yaw:-56,tip:.12}],[78.3,4.7,1.7,4.6,10.4,{long:1.5,yaw:-48}],[78.5,4.5,1.5,10.2,13.0,{long:1.35,yaw:-40,tip:-.05}],[79.6,1.4,1.9,7.0,11.8,{long:1.3,yaw:-20}],[72.9,5.2,.8,3.9,7.4,{long:1.3,yaw:-52,tip:.45}]])}),
    // On the crest: a pair that parted, with the hollow between them, and a row that has half gone.
    ...corestones('crest-tors',h,{rows:tor([
      [63.7,22.3,1.45,9.8,14.3,{long:1.1,yaw:14}],[63.8,22.3,1.1,14.0,16.5,{long:1.05,yaw:4,tip:-.07}],[67.6,22.1,1.6,9.8,13.3,{long:1.2,yaw:-10}],[68.1,22.1,1.25,13.0,14.7,{long:1.25,yaw:-22,tip:.12}],[67.7,22.0,.7,14.5,15.3,{long:1.4,yaw:30}],
      [81.2,26.3,1.65,11.0,14.3,{long:1.25,yaw:20}],[80.9,26.2,1.3,14.0,15.4,{long:1.3,yaw:4,tip:.05}],[84.9,27.0,1.5,12.4,15.2,{long:1.35,yaw:22}],[85.4,26.9,1.0,14.9,15.9,{long:1.4,yaw:50}],[87.0,27.0,1.0,12.8,15.4,{long:1.1,yaw:8,tip:.12}],[82.2,32.5,.95,12.4,14.4,{long:1.3,yaw:18}],
      // The two buttresses under the ledge end in blocks that have not yet gone.
      [50.6,13.4,1.5,4.0,7.6,{long:1.3,yaw:-14}],[50.9,14.2,1.45,7.3,10.4,{long:1.25,yaw:-4,tip:.05}],[51.0,15.0,1.15,10.0,12.2,{long:1.35,yaw:-26}],[49.0,14.6,1.1,4.2,8.8,{long:1.0,yaw:10}],
      [66.6,13.8,1.3,4.0,8.8,{long:1.2,yaw:16}],[69.2,13.9,1.35,4.0,7.4,{long:1.3,yaw:-10}],[68.6,14.8,1.35,7.2,11.0,{long:1.4,yaw:6,tip:-.06}],[70.9,12.4,.7,4.0,6.6,{long:1.4,yaw:40,tip:.4}],
      // Where the lower bank breaks into the road.
      [85.2,75.2,1.35,2.6,6.0,{long:1.35,yaw:-16}],[82.4,75.6,1.5,2.8,5.3,{long:1.45,yaw:8}],[82.0,75.7,.9,5.1,6.1,{long:1.5,yaw:-20}],[79.4,75.4,.95,2.8,4.5,{long:1.4,yaw:24}],
      // Inside the fork: one great stone, half sunk, with its cap slipped and its children round it.
      [98.7,69.4,1.8,2.6,6.1,{long:1.4,yaw:-18}],[98.1,69.1,1.25,5.9,7.2,{long:1.4,yaw:10,tip:.09}],[101.7,68.2,.75,3.2,5.0,{long:1.2,yaw:42}],[96.0,71.2,.85,2.8,4.6,{long:1.35,yaw:20}],
      // Wedged over the squeeze.
      [87.4,20.9,1.0,12.4,14.8,{long:1.1,yaw:30}],[87.6,18.7,.95,14.7,16.0,{long:2.7,yaw:78,tip:.03}]])}),
    ...corestones('crest-stones',h,{clear,rows:[
      // Stones that sit, lean and lie across, each its own way of standing.
      [33.0,25.7,1.15,{tall:1.1,yaw:20}],[41.0,23.6,1.25,{tall:1.0,yaw:-30}],[29.6,26.2,1.2,{long:1.7,tall:.55,yaw:10}],[26.6,26.4,.8],
      [71.0,23.2,1.0,{tall:.7}],
      // Below the gate, below the pair, and in the recess.
      [42.4,18.0,.9,{long:1.5,tall:.6}],[43.9,16.9,.6],[49.6,20.2,.85,{tall:.6}],[51.6,20.6,.55],[50.0,16.4,.6],[65.6,20.6,.7,{long:1.5}],[56.4,14.6,.75],[58.0,15.2,1.25,{long:1.5,tall:.7,yaw:30}],[60.3,14.3,.95,{tall:.6}],[61.6,13.4,.6],[59.4,16.2,.7],[54.6,14.8,.55],[69.8,12.2,.7],
      [76.9,22.4,.75],[79.2,25.4,.7,{long:1.5}],
      [89.2,28.0,.8],[99.2,31.0,.95],[106.8,31.8,1.0,{long:1.5,tall:.6}],[53.0,21.2,.7],
      // The walls of the gap.
      [88.4,21.8,1.6,{tall:1.0,yaw:15}],...pile([91.6,23.6,1.8,{tall:1.1,yaw:-10}],[92.0,23.4,1.3,{tall:.6,yaw:40}]),[84.4,21.2,1.1],[89.0,15.2,1.5,{tall:.9}],[93.0,15.0,1.8,{tall:.95,yaw:30}],[85.8,14.4,1.0],
      // On the bald back.
      ...pile([107.6,10.6,1.15,{tall:.7}],[107.7,10.6,1.65,{tall:.85,long:1.25,yaw:35}]),[98.0,13.2,1.0,{tall:.6}],[105.0,5.8,1.3,{split:.3,yaw:70}],[110.4,10.6,1.1],[97.0,10.4,.7],
      // A knob over the blocks, and a stone split from top to foot.
      ...pile([16.0,11.4,1.4,{tall:.9}],[16.1,11.3,1.2,{tall:.8,yaw:20}]),[19.6,11.6,1.5,{tall:1.1,yaw:-20}],[13.4,11.6,1.0],[21.8,10.8,.9],[10.4,12.6,1.9,{tall:1.45,split:.55,yaw:96}],
      // West, over the water.
      ...pile([11.4,42.2,1.5,{tall:.8}],[11.4,42.3,1.25,{tall:.7,long:1.4,yaw:60}]),[9.6,38.2,1.2],[12.6,37.2,1.7,{split:.3,yaw:20}],[2.6,41.0,1.4],[9.2,34.4,1.1],[4.2,36.4,.7],[9.6,30.4,1.3,{long:1.5}],[4.2,29.0,1.6],
      // What came down on the south side and was ploughed round.
      [107.2,45.8,1.0],[116.2,40.2,1.5,{tall:.9}],[118.6,47.8,1.4],[118.9,55.0,1.1,{long:1.5}],[113.8,53.0,.8],[79.6,85.6,1.5,{tall:.9}],[92.0,78.4,1.3,{split:.3}],[84.6,78.9,.9,{long:1.4}],[80.0,79.4,.7],[64.2,75.9,1.05,{tall:.9,yaw:20}],[68.2,75.6,.7],[69.4,64.0,.45],[69.9,65.2,.35],[68.6,65.0,.55],[70.4,66.2,.4],
      [98.2,66.9,.6],
      [5.6,.2,1.6,{tall:1.1,split:.4,yaw:20}],[77.4,87.2,1.4,{split:.35,tall:.8,yaw:24}],[75.0,86.6,.6,{long:1.5}],[80.0,86.6,.7],[8.6,49.6,.6],[44.6,83.6,1.2],[25.6,81.8,1.0,{long:1.5}],[14.4,69.6,.6],[106.6,79.2,1.3,{tall:.9}],[105.0,80.6,.8],[92.4,48.4,1.2],[94.8,51.0,.7],[18.4,53.8,1.0],[20.2,50.6,.7],[19.6,37.0,1.2,{long:1.5}],[84.8,24.0,.9],[18.0,3.8,.9],[30.6,4.2,1.1],[36.6,83.8,1.3,{long:1.5}],[21.6,74.6,.9]]}),
    ...corestones('blocks',h,{box:[8,5,43,20],where:(x,y)=>stony(x,y)*(x<24?1:.9),count:340,size:[.38,1.5],pile:.6,apart:.62,clear:(x,y,r)=>clear(x,y,r,1.15),seed:808}),
  ].map(b=>({...b,fixed:true}));
  // The lintel of the hole: living rock from side to side, with the shelf on its back.
  const lintel=()=>({...arch('cave-lintel',h,{line:[[53.8,-22.9,14.8,1.5],[60,-22.9,14.9,1.45],[66.2,-22.9,14.8,1.5]],floor:SILL,opening:4.9,from:.26,to:.74,walk:true,rough:.5,cell:.45,seed:88}),fixed:true});
  const bodies=()=>[...stones(),lintel(),far('summit-a',20,-92,16,12,11,36,25,4,.24,380757283),far('summit-b',90,-96,18,13,11,40,-24,4,-.15,397534902),far('summit-c',130,-84,16,11.5,9.5,38,37,4,-.15,414312521)];
  // Carved, carried up and planted by whoever lived under this hill, one lot after another, each rank before the last:
  // every one of them looks at the hole. Nobody set them where feet and the rope have to pass.
  const RANKS=(()=>{
    const out=[],looks=['quiet','watch','worn'],lane=(x,y)=>Math.abs(x-60)<3.9&&y<13.5,stands=[...Object.values(FOES).filter(f=>!f.altitudeAt).map(f=>f.site),...Object.values(GREAT)];
    for(let k=0;k<22;k++){
      const r=8.4+k*1.9,n=Math.ceil(2*Math.PI*r/1.42);
      for(let i=0;i<n;i++){
        const a=(i+.5*(k%2)+(hash(i,k,401)-.5)*.42)/n*2*Math.PI,q=r+(hash(i,k,402)-.5)*.9,x=CAVE[0]+Math.cos(a)*q,y=CAVE[1]+Math.sin(a)*q;
        if(x<27||x>93||y>19.6||y<-33)continue;
        // Over the hole itself stands nobody; to either side they have climbed as far as the shelf.
        if(y<-20.5&&Math.abs(x-60)<9.5||lane(x,y)||land.degrees(x,y)>56||land.waterAt(x,y)<.8)continue;
        if(hash(i,k,403)<.07+.5*smooth(fbm(x*.12,y*.12,2,405),.62,.78))continue;
        const w=land.wayAt(x,y);if(w.d<(w.row?.[3]??1)+.42||stands.some(p=>Math.hypot(p[0]-x,p[1]-y)<1.35))continue;
        // Where the ledge runs out over the bowl they stand on its lip, not under it.
        if(out.some(p=>Math.hypot(p.x-x,p.y-y)<1.08))continue;
        const old=hash(i,k,404);out.push({x:+x.toFixed(2),y:+y.toFixed(2),look:looks[old<.42?0:old<.78?1:2],scale:+(.78+.62*Math.pow(hash(i,k,406),1.5)+(k<4?.16:0)).toFixed(2),steep:land.degrees(x,y)>24});
      }
    }
    return out;
  })();
  const loud=land.trails.filter(l=>!l.quiet),trodden=(x,y)=>loud.some(l=>nearest(l,x,y).d<.9);
  const props=()=>[
    // The shed where the straw is kept, and the yard where the year's new rope is twisted.
    {id:'rope-shed',asset:'shed',x:25.8,y:61.2,rotation:.62,scale:1.35},{id:'rope-poles',asset:'log-pile',x:30.2,y:58.8,rotation:.2,scale:.85},{id:'rope-jars',asset:'jar_stand',x:22.4,y:66.6,rotation:1.2,scale:.8},{id:'rope-load',asset:'jige_load',x:29.4,y:61.2,rotation:.9,scale:1,loose:true},
    {id:'yard-lantern',asset:'stone_lantern',x:34.0,y:59.4,rotation:0,scale:1.05},{id:'yard-cairn',asset:'seonang-cairn',x:39.0,y:71.2,rotation:.4,scale:1.2},{id:'yard-post-a',asset:'jangseung-worn',x:42.2,y:66.0,rotation:-1.9,scale:1.1},
    // Lamps along the back of the hill. Nobody has come up to light them.
    {id:'east-lantern',asset:'stone_lantern',x:89.6,y:34.6,rotation:0,scale:1.05},{id:'west-lantern',asset:'stone_lantern',x:18.6,y:31.9,rotation:0,scale:1.05},
    {id:'east-cairn',asset:'seonang-cairn',x:88.6,y:30.0,rotation:.2,scale:1.1},{id:'west-cairn',asset:'seonang-cairn',x:23.8,y:28.4,rotation:1.4,scale:1.2},{id:'hump-cairn',asset:'seonang-cairn',x:54.2,y:27.2,rotation:.8,scale:1.25},
    // The one tree left on the back of the hill.
    {id:'hump-pine',asset:'pine_b',x:PINE[0],y:PINE[1],rotation:2.3,scale:1.5,...pineKind(808,.62)},
    ...[['a',116.4,68.6,1.3],['b',50.6,76.4,1.35],['c',43.8,74.6,1.2],['d',69.0,77.0,1.25],['e',18.0,74.0,1.2]].map(([id,x,y,scale],i)=>({id:'road-pine-'+id,asset:i%2?'pine_a':'pine_b',x,y,rotation:i*2.1%6.28,scale,...pineKind(820+i*37),loose:true})),
    // Over the blocks someone has gone on piling stones, one for each time up.
    {id:'rim-cairn',asset:'land-round-cairn',x:24.2,y:3.2,rotation:.3,scale:.8},{id:'split-light',asset:'cave-candle',x:10.6,y:14.9,rotation:0,scale:.9},
    // On the graves.
    {id:'grave-table',asset:'act3-tomb-table',x:58.4,y:43.2,rotation:0,scale:.8},{id:'grave-post-a',asset:'act3-tomb-post',x:55.9,y:43.2,rotation:0,scale:.8},{id:'grave-post-b',asset:'act3-tomb-post',x:60.9,y:43.2,rotation:.1,scale:.8},{id:'grave-table-low',asset:'act3-tomb-table',x:58.0,y:52.5,rotation:.05,scale:.7},
    // Where those who carry have always set down their load, out of the wind.
    {id:'brow-poles',asset:'log-pile',x:107.6,y:41.9,rotation:.06,scale:.7},{id:'brow-light',asset:'cave-candle',x:104.9,y:41.6,rotation:0,scale:1},{id:'brow-jige',asset:'jige',x:110.6,y:41.8,rotation:.5,scale:1},
    // Older than any of them.
    {id:'spur-dolmen',asset:'land-dolmen',x:96.4,y:61.0,rotation:.5,scale:.8},
    // Out of the cracks over the hollow.
    ...[[55.2,16.9,.8],[66.8,16.6,.95],[43.2,17.2,.75],[31.6,18.6,.85],[7.0,11.8,1.2]].map(([x,y,scale],i)=>({id:'lee-pine-'+i,asset:i%2?'pine_b':'pine_a',x,y,rotation:i*1.7,scale,...pineKind(860+i*31,.9),slopeAdapt:true,loose:true})),{id:'ledge-cairn',asset:'spirit_cairn',x:62.9,y:19.3,rotation:.4,scale:1},{id:'back-pine',asset:'act2-cliff-pine-b',x:99.6,y:11.0,rotation:1.2,scale:1.15},
    // Whoever sets out with one stops here first.
    {id:'road-shrine',asset:'dangjip',x:113.8,y:81.0,rotation:-.75,scale:1},{id:'road-shrine-stones',asset:'spirit_cairn',x:111.6,y:79.6,rotation:.5,scale:1},
    // The old road, and what stood beside it before the store was moved.
    {id:'old-tree',asset:'dangsan',x:33.6,y:75.4,rotation:.8,scale:1},
    {id:'old-cairn',asset:'seonang_dol',x:40.6,y:76.0,rotation:.3,scale:.8},{id:'old-floor',asset:'land-hearth-ruin',x:54.0,y:77.8,rotation:.12,scale:.68},{id:'old-post',asset:'jangseung-worn',x:94.6,y:76.8,rotation:-.6,scale:1.05},{id:'old-post-down',asset:'cut-log',x:28.4,y:76.2,rotation:.9,scale:1},
    // What closes the hole. The scene draws it and moves it; here it only stands in the way.
    {id:'gate-slab',asset:'act1-seal-slab',x:DOOR[0],y:-21.6,z:SILL,rotation:0,scale:1,airborne:true,state:{flag:'gate-up',is:false}},
    // The rite that was broken off.
    {id:'rite-table',asset:'stone-offering-altar',x:55.4,y:-17.4,rotation:.25,scale:1.15},{id:'rite-light-a',asset:'cave-candle',x:54.0,y:-17.9,rotation:0,scale:1},{id:'rite-light-b',asset:'cave-candle',x:56.8,y:-17.0,rotation:.4,scale:1},
    ...RANKS.map(({x,y,look,scale,steep},i)=>({id:'turned-'+i,asset:'jangseung-'+look,x,y,rotation:+(Math.atan2(CAVE[0]-x,CAVE[1]-y)+(hash(i,7,407)-.5)*.16).toFixed(3),scale,loose:true,...steep&&{airborne:true,floor:true,z:+(Math.min(...[[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]].map(([a,b])=>land.at(x+a,y+b)))-.08).toFixed(3)}})),
    // The few one meets first, by the gate of stone on the crest.
    ...CREST_POSTS.map(([look,x,y,scale],i)=>({id:'crest-post-'+i,asset:'jangseung-'+look,x,y,rotation:+Math.atan2(CAVE[0]-x,CAVE[1]-y).toFixed(3),scale})),
    // The road where it comes in.
    {id:'road-cairn',asset:'seonang-cairn',x:112.4,y:76.6,rotation:.3,scale:1.1},
    // Bees kept in logs under a split rock; and beside the shrine a tree nobody has picked bare.
    {id:'wood-hives',asset:'land-hives',x:8.6,y:4.6,rotation:-.2,scale:.9},{id:'shrine-persimmon',asset:'land-winter-persimmon',x:117.2,y:79.4,rotation:.6,scale:1.1},{id:'shrine-wall',asset:'land-field-dyke-gap',x:115.8,y:84.8,rotation:-.12,scale:1},
    {id:'camp-log',asset:'cut-log',x:123.8,y:73.2,rotation:-.5,scale:1},
    ...[[68.0,38.4,2.4],[83.6,41.0,-.4],[86.0,63.0,.9],[45.8,34.4,.3],[28.6,43.4,1.6],[112.2,51.2,-.7]].map(([x,y,rotation],i)=>({id:'scarecrow-'+i,asset:'scarecrow',x,y,rotation,scale:1,loose:true})),
    ...[['rock_large',65.6,55.4,1.1],['erratic',84.2,52.6,1],['rock_large',89.4,55.0,.9],['bedrock',70.6,42.0,.9],['erratic',46.8,49.4,1],['rock_large',40.0,41.2,1],['bedrock',28.4,47.8,.8],['rock_large',114.0,62.0,1],['erratic',104.8,46.0,.9],['rock_large',80.4,66.4,.9],['erratic',58.8,63.4,1],['rock_small',36.6,53.6,1.2],['erratic',50.6,37.6,.9]]
      .map(([asset,x,y,scale],i)=>({id:'field-stone-'+i,asset,x,y,scale,rotation:i*1.9%6.28,loose:true})),
  ];
  const spots=()=>[
    ['start','문바위 앞','골짜기가 한눈에 내려다보인다.',1.8],['gate','문바위','',1.3],['hump','등마루 허리','',2.0],['yard','새끼 꼬는 마당','해마다 새 금줄을 꼬는 마당.',3.1],
    ['mouth','막힌 굴','부적과 대못으로 막은 돌문.',1.8,'threshold'],['wheel','물레턱','돌문을 끄는 줄이 감기는 자리.',1.0,'gate-wheel'],['hollow','장승골','장승들이 모두 등을 보이고 서 있다.',3.0],['scree','옛길 너덜','',2.0],['exit','윗마당 가는 길','',1.8],['east-bay','동쪽 메밀밭','',2.0,'eastBay'],['west-bay','서쪽 메밀밭','',2.0,'westBay'],
  ].map(([id,name,note,r,anchor])=>({id:'draft-anchor-'+id,name,note,r,at:at(anchor??id)}));
  return {
    land,play:[4,-38,118,86],seed:808,crags,bodies,props,discharge:.4,
    environment:{cameraBounds:[1,-41,121,84],title:'돌아선 장승골',climate:'ridge',tileset:'yeonmok'},
    paint:(x,y,m,{slope})=>{
      // The brow of the hole is stone; nobody walks a path over it.
      if(Math.abs(x-60)<7&&y>-26&&y<-21.4)return 'rock';
      if(GRAVES.some(g=>Math.hypot(x-g[0],y-g[1])<(g[4]||g[2])+1.3)&&y<at0(x,y))return m==='path'&&trodden(x,y)?m:'grass';
      const b=bare(x,y),c=nearest(CREST,x,y),t=trodden(x,y);
      if(m==='rock'||stony(x,y)>.45||b+(fbm(x*.31,y*.31,2,41)-.5)*.5>.45)return 'rock';
      if(m==='path'&&!t&&y>73)return 'dirt';
      if(m==='path'&&!t)return x>102&&x<114&&y>38&&y<44?'dirt':(fbm(x*.5,y*.5,2,45)>.42?'dirt':'grass');
      // Twice the road runs over the stone itself.
      if(m==='path'&&y<34&&c.d<3&&(Math.abs(x-65.6)<3.6||Math.abs(x-83.4)<3.8)&&fbm(x*.4,y*.4,2,47)>.36)return 'rock';
      if(m==='path')return m;
      // The back itself: stone wherever the wind keeps the soil off.
      if(c.d<4.6&&x>6&&x<116&&y<c.row[1]+1.4&&fbm(x*.24,y*.24,3,43)+.12*smooth(c.d,4,1)>.50)return 'rock';
      if(x>82.6&&x<92&&y>14&&y<23.6&&fbm(x*.3,y*.3,2,49)>.34)return 'rock';
      if(sown(x,y)>.2&&slope<34)return 'dirt';
      return m;
    },
    // The back of the hill is bare by the wind, and its slopes are sown with buckwheat: that is the place, and it stays. The wood
    // begins where neither reaches, low and bent at first and close by the time it is out of the wind: behind the ridge, down
    // the gullies between two fields, all round the burnt yard and along the road at the foot.
    wood:(()=>{
      const open=(x,y)=>sown(x,y)>-.9||within(YARD,x,y)>-.8||within(SILVER,x,y)>-.5,lee=(x,y)=>smooth(nearest(CREST,x,y).d,4.5,12);
      const posted=(x,y)=>RANKS.some(p=>Math.hypot(p.x-x,p.y-y)<2.6);return {seed:8,again:()=>2,
        trees:(x,y,{slope,stand,brow})=>{
          if(open(x,y)||stony(x,y)>.3)return 0;const b=bare(x,y);if(b>.4)return .10*(1-b);
          if(within(HOLLOW,x,y)>-.5||posted(x,y))return .16; // the trees of this bowl are the posts in it; a few have come up since
          return Math.min(1,(.44+.64*smooth(stand,.36,.54))*(.05+.95*lee(x,y))*(1+.2*smooth(slope,14,30)));
        },
        kind:(x,y,{level,brow,damp,wet},u,age)=>{
          const l=lee(x,y);if(l<.5&&age==='old')return null;
          return eco.pick({...eco.birches(.30+.8*smooth(level,13,19)),...eco.oaks(.22+.65*smooth(damp,.48,.64)),...eco.hornbeams(.18),...eco.firs(y<24?.5:.04),...eco.pines(.95+.7*smooth(brow,.1,.9)+(1-l)),'act1-alder':.9*smooth(5-wet,0,3.5),'act3-maple-red':.05},u);
        },
        size:(asset,here)=>1-.24*smooth(here.brow,.2,1.2),foot:eco.roots(),reach:{'act3-maple-red':.7},
        stones:eco.stones({base:.07,brow:.28,bare,none:open}),
        under:eco.floor({fern:.34,sasa:.50,grass:.40,brush:.12,seed:8,none:(x,y)=>open(x,y)||stony(x,y)>.3}),
      };})(),
    fences:[],hydrology:{},
    scene:()=>({woodland:true,bare:.8,water:{shallow:[.026,.032,.032],deep:[.004,.009,.013],open:.75},crops:[...FIELDS.map(poly=>({kind:'buckwheat',poly})),{kind:'reed',poly:SILVER,patch:.34},...LONG.map(poly=>({kind:'reed',poly,patch:.3})),
      {kind:'reed',poly:[[4,78],[9,76.8],[16,78.4],[19.4,81.4],[16,85.6],[6,86.4]],between:[MARSH.level-.5,MARSH.level+1.3],patch:.2},{kind:'reed',poly:[[7.6,67],[13.6,64.6],[14.6,67.4],[10.6,70.4],[7.4,71.6],[4,73],[4,69]],between:[.9,2.6]}],
      walls:BANKS.flatMap(line=>bankFacing(land,line)),sculpts:{'rope-shed':'shed_v3'}}),
    restSpot:l=>l.id==='rest-act1-08'?{...l,name:'등성이 아랫길',note:'등성이가 올려다보이는 길가.',rect:{x:119.6,y:62.6,width:18.4,height:18.6}}:l,
    story:()=>({spots:spots(),campaign:{schemaVersion:1,stage:8,mapId:'act1-08-cte3',anchors:ANCHORS,
      placements:Object.fromEntries(['p-archer','p-mage','p-knight'].map(k=>[k,k])),
      actorSites:{'gate-wheel':{kind:'target',role:'gate',site:at('gate-wheel'),name:'물레'},'gate-rope':{kind:'target',role:'gate',site:at('gate-rope'),name:'끄는 줄'},...FOES},
      spawnSites:WAVES,behaviors:BEHAVIORS,gate:GATE,triggerRadii:{},
      voices:{'posts-turn':{after:'woke-posts'},'gate-rush':{after:'gate-rush'},'gate-half':{after:'gate-half'},'gate-fell':{after:'gate-fell'}},
      rest:{type:'rest',locationId:'rest-act1-08',center:[127.8,69.4],heading:[-.69,-.724],
        sockets:{campfire:[127.8,69.4],practice:[124.0,71.0]},arrival:{stand:[128.8,72],toward:[92,32]},
        camera:{eye:[130.8,72.8,8.9],target:[126.7,69.3,6.86],fov:48,portrait:{eye:[135.8,78.0,11.2],target:[126.8,69.2,6.4],fov:60}},
        departure:{route:[[126.0,70.1],[122.6,71.2],[117.6,72.6],[112.6,73.4],[108,73.8],[98,75],[91.6,74.6],[86.4,71.7],[83.4,71.3],[80.4,67.6],[79,62.4],[77,52.4],[77.2,42.2],[75.8,33.4],[75.2,28.2],[66,25.4],[57.4,24.9],[55,24.9]]}}}}),
  };
}
