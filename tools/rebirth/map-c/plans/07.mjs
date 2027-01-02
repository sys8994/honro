// 1막 7장 · 돌당골. Three households at three heights round a bowl of rice
// terraces, half of it cut, and nobody left to cut the rest. A stream splits the
// village; the great rock and its shrine look down on all of it.
import * as eco from '../ecology.mjs';
import {createLand,clamp,curve,fbm,hash,lerp,nearest,smooth,within} from '../land.mjs';
import {bankFacing,fieldFacing} from '../fields.mjs';
import {band} from '../crag.mjs';
import {corestones,dome,erode} from '../../../../topview/editable/cte/landform/relief.mjs';

// The house with the smoke: every scarecrow of the valley has turned round to it.
const LIVING=[86,58.6];
const grid={cellMeters:.8,cell:.8,width:146,height:150,origin:[-22,-6]};
const RISE=1.25;
// It comes over the last hard bed in one leap, and has dug itself a bowl under it.
const STREAM=[[69.0,-10,16.9,1.9,2.2],[67.4,-3,16.35,1.9,1.9],[66.5,1.6,16.2,1.7,1.5],[66.2,4.4,16.0,1.35,1.0],[65.8,6.2,9.7,1.7,1.2],[64.9,9.8,9.0,3.1,1.5],[63.9,13.4,9.5,2.3,1.4],[63.1,16.6,9.9,1.7,1.3],[62.6,19.4,8.9,1.6,1.3],[62.2,23,8.8,1.5,1.2],[61.4,30,8.3,1.9,1.4],[60.6,37,7.9,2.2,1.4],[60.0,41.6,5.4,2.6,1.3],[59.2,47,4.9,2.5,1.4],[58.0,53,4.55,2.3,1.4],[56.8,58,4.3,2.6,1.3],[55.6,61.6,2.45,2.4,1.1],[54.6,66,2.25,2.3,1.6],[53.6,73,1.85,2.1,1.7],[52.4,81,1.4,2.2,1.9],[52.6,90,.95,2.4,1.9],[54.4,99,.55,2.6,2.0],[56.0,108,.2,2.8,2.2],[57.4,116,-.1,2.9,2.2]];
const CLEFT=[[66.0,6.2,10.4,2.4,1.7],[64.9,9.8,10.45,4.6,2.7],[63.9,13.6,10.5,3.8,2.8],[63.0,17.0,10.4,3.2,2.4],[62.5,20.2,8.9,2.1,2.0],[61.8,27,8.4,2.2,1.9],[61.0,34,7.9,2.5,2.6],[60.4,39,7.4,2.6,3.2]];
const ANCHORS={start:[12,78],'p-archer':[13.4,77.2],'p-mage':[11.4,79.0],'p-knight':[12.8,79.6],
  'resident-1':[34.0,86.4],'resident-2':[79.6,62.8],'resident-3':[46.2,30.6],
  'resident-marker-1':'resident-1','resident-marker-2':'resident-2','resident-marker-3':'resident-3',resident1:'resident-1',resident2:'resident-2',resident3:'resident-3',
  // The lowest yard, the bend in the middle of the fields, the cleft, the shrine, the way on.
  knot1:'resident-1',turn1:[38,50],hollow:[67.6,23.6],upperShrine:[35.8,27.6],exit:[70.4,25.4],ledge:[24.6,14.8],mill:[48.4,62.6],hearth:[83.6,61.8],
  'trace-lunch':[37.6,64.2],'trace-shrine':[33.8,24.4],'trace-top':[39.0,85.8],
  'supply-well':[78.0,67.4],'supply-hearth':[83.0,60.2],'supply-jars':[37.0,81.0]};
// The village's own tree, on the bank behind the shrine: whoever stands in that yard stands before it, never under it.
const TREE=[40.2,16.4];
// Before the shrine there was the cleft behind it, before the cleft the standing stone, and before that the
// great lids on the lower hill. One man, later, cut stone here to sell. He did not finish.
const CLEFT_SHRINE=[23.4,5.8],STANDING=[7.0,21.4],PIT=[[77.6,13.6],[80,11],[86,10.2],[90.4,12.6],[91.6,19],[87,22],[80.4,21]],PIT_FLOOR=18.7;
const POOL_FIELD=[8.6,98.6];
const BACKS=[dome({at:[7.4,17.6],r:[6.6,8.6],yaw:12,rise:2.5,sheets:3,lift:1.3,seed:71,keep:.4}),dome({at:[87.6,30.6],r:[5.2,7.4],yaw:20,rise:1.9,sheets:3,lift:1.1,seed:73,keep:.4}),
  // The western back goes on north in two lower steps; between the second and the shrine rock one gets through.
  dome({at:[4.8,8.8],r:[3.6,2.5],yaw:-12,rise:1.7,sheets:2,lift:1.1,seed:79,keep:.4}),dome({at:[4.4,.4],r:[5.2,2.7],yaw:8,rise:2.0,sheets:2,lift:1.2,seed:83,keep:.4}),
  // Over the terraces, where the field way has to go round; and by the road in, where loads are put down.
  dome({at:[91.4,95.0],r:[4.3,6.0],yaw:-12,rise:3.0,sheets:3,lift:1.3,seed:89,keep:.4}),dome({at:[16.4,27.4],r:[2.2,3.9],yaw:18,rise:1.3,sheets:2,lift:.9,seed:101,keep:.4}),dome({at:[91.4,109.0],r:[3.6,3.0],yaw:24,rise:1.9,sheets:2,lift:1.0,seed:103,keep:.4}),dome({at:[2.6,74.3],r:[4.6,1.9],yaw:-6,rise:1.2,sheets:2,lift:.8,seed:97,keep:.4})];
const bareAt=(x,y)=>Math.max(...BACKS.map(b=>b.bare(x,y)));
// Lids of stone on small feet: [x,y,r,turn,lean,long].
const LIDS=[[66.6,104.6,2.5,18,.02,1.35],[73.8,105.4,1.6,70,.06,1.3],[79.6,100.8,2.1,-14,-.05,1.4],[85.0,106.4,1.7,40,.30,1.25],[80.7,89.6,1.5,86,.03,1.35],[61.8,101.2,1.25,120,-.04,1.2]];
const FAINT=['pool','over','quarry','brow','sledge','lids','ridgeTop','hidden','seam','pond','back','crown','outlook'];
const at=name=>{let v=ANCHORS[name];while(typeof v==='string')v=ANCHORS[v];return v;};
const foe=(kind,role,x,y,look,more)=>({site:[x,y],kind,role,level:8,...(look&&{look}),...more});
const straw=(role,x,y,look,body,more)=>foe('human',role,x,y,look,{name:'들린 허수아비',body:'straw-'+body,...more});
const FOES={
  // The lowest yard: two dogs at the strands that hold a man, and what waits for them to part.
  'site-7-patrol-0-1':foe('hound','E1',31.9,87.2,[33.2,85.4]),'site-7-patrol-0-3':foe('hound','E1',36.4,86.9,[34.9,85.4]),'site-7-patrol-0-0':foe('shade','E1',39.4,88.6,[34,86.4]),
  'eco-lower-yard-watch':straw('E1',27.4,90.6,LIVING,1),'site-7-patrol-0-2':straw('E1',36.6,95.6,LIVING,2),'site-7-patrol-0-4':straw('E1',29.0,76.2,LIVING,1),
  // Among the men of straw.
  'site-7-patrol-1-1':straw('E2',33.6,66.6,LIVING,2),'site-7-patrol-1-3':straw('E2',41.4,60.4,LIVING,1),'eco-stone-lane-watch':straw('E2',29.2,54.2,LIVING,2),
  'site-7-patrol-1-0':foe('ghost','E2',46.0,53.6,[52,62]),'site-7-patrol-1-2':foe('shade','E2',45.4,64.6,[51,60]),'site-7-patrol-1-5':foe('bat','E2',41.6,47.0,[36,58],{altitudeAt:'turn1',airOffset:4.4}),
  // Two who sit before a tied man's door and call him out by name.
  'eco-upper-house-lintel':foe('mourner','E3',44.0,33.0,[46.2,30.6]),'site-7-patrol-2-2':foe('mourner','E3',48.6,32.8,[46.2,30.6],{level:9,elite:true}),
  'site-7-patrol-2-0':foe('ghost','E3',50.4,29.6,[46.2,30.6]),'site-7-patrol-1-4':foe('mourner','E3',41.0,38.6,[39,46]),'site-7-patrol-2-1':straw('E3',45.4,41.8,LIVING,1),
  // The shrine under the rock.
  'eco-shrine-verge':foe('ghost','E4',31.0,25.6,[36,34]),'site-7-patrol-2-3':foe('shade','E4',37.4,22.4,[36,32],{level:9,elite:true}),
  'site-7-patrol-2-4':foe('crow','E4',28.6,21.6,[36,30],{altitudeAt:'upperShrine',airOffset:5.6}),'site-7-patrol-3-0':foe('crow','E4',49.4,21.2,[46,31],{altitudeAt:'upperShrine',airOffset:6.0}),
  // The middle yard across the water.
  'site-7-patrol-3-1':foe('hound','E5',77.4,63.4,[78.8,62.0]),'site-7-patrol-3-2':foe('hound','E5',81.4,64.4,[80.2,62.2]),'site-7-patrol-3-3':foe('lantern','E5',74.2,61.8,[79.6,62.8]),'eco-east-yard-watch':straw('E5',72.6,74.4,LIVING,2),
  // Rooting along the high road, where the wall is on one side and the drop on the other.
  'high-a':foe('boar','E7',17.4,45.0,[20,48]),'high-b':foe('boar','E7',18.6,41.8,[22,44]),'high-c':foe('hound','E7',21.2,38.0,[24,42]),
  // In the narrow strip between the field wall and the water, below the mill.
  'strip-a':foe('ghost','E8',47.5,73.8,[50,84]),'strip-b':foe('ghost','E8',47.6,77.8,[50,86]),'strip-c':foe('mourner','E8',47.0,81.6,[50,88]),
  // Across the south bridge, in the stubble.
  'stubble-a':foe('boar','E9',72.8,83.6,[62,88]),'stubble-b':foe('boar','E9',76.4,80.8,[64,86]),'stubble-c':foe('shade','E9',70.4,87.6,[60,90]),
  // On the upper road, where the water comes out of the rock.
  'v04-path-sentinel':foe('mourner','E6',71.0,30.0,[64,40]),'v04-yard-sentinel':foe('shade','E6',75.4,38.0,[70,48],{level:9,elite:true}),
};
const WAVES={
  'yard-hounds/0':foe('hound','R1',41.4,101.4,[36,88]),'yard-hounds/1':foe('hound','R1',37.6,103.2,[36,88]),'yard-hounds/2':foe('mourner','R1',33.8,102.4,[36,88]),'yard-hounds/3':foe('bat','R1',46.0,103.0,[42,88]),
  'upper-crows/0':foe('hound','R2',74.4,22.2,[62,26]),'upper-crows/1':foe('mourner','R2',74.6,27.0,[62,26]),'upper-crows/2':foe('crow','R2',72.6,18.8,[56,28]),'upper-crows/3':foe('crow','R2',78.6,20.4,[56,28])};
const wait=(anchor,radius,alarm=anchor)=>({mission:'wait',trigger:'approach',anchor,radius,alarm});
const keep=anchor=>({mission:'defend',anchor,radius:7});
const BEHAVIORS={
  'site-7-patrol-0-1':keep('resident-1'),'site-7-patrol-0-3':keep('resident-1'),'site-7-patrol-0-0':wait('resident-1',9),
  'eco-upper-house-lintel':keep('resident-3'),'site-7-patrol-2-2':keep('resident-3'),'site-7-patrol-2-0':wait('resident-3',8),'site-7-patrol-1-4':wait('resident-3',12),
  'site-7-patrol-3-1':keep('resident-2'),'site-7-patrol-3-2':keep('resident-2'),'site-7-patrol-3-3':wait('resident-2',10),
  'site-7-patrol-1-0':wait('turn1',9),'site-7-patrol-1-2':wait('turn1',10),'site-7-patrol-1-5':wait('turn1',11),
  'eco-shrine-verge':wait('upperShrine',7),'site-7-patrol-2-3':wait('upperShrine',7),'site-7-patrol-2-4':wait('upperShrine',10),'site-7-patrol-3-0':wait('upperShrine',10),
  'high-a':wait('high-a',10),'high-b':wait('high-a',12),'high-c':wait('high-a',14),'strip-a':wait('strip-b',10),'strip-b':wait('strip-b',10),'strip-c':wait('strip-b',12),'stubble-a':wait('stubble-a',11),'stubble-b':wait('stubble-a',13),'stubble-c':wait('stubble-a',11),
  'v04-path-sentinel':wait('hollow',9),'v04-yard-sentinel':wait('hollow',12),
};
// A man of straw gets down from his post for whoever comes close enough to touch his sleeve.
for(const [id,f] of Object.entries(FOES))if(f.kind==='human'){ANCHORS['straw-'+id]=f.site;BEHAVIORS[id]=wait('straw-'+id,6.2,'straw');}

const FIELDS=[
  [[17.6,75.4],[16.8,66],[18.4,57],[20.6,48.6],[24.6,41.6],[31,38.4],[40,38.6],[49,38.8],[54.4,43.4],[54.6,48.6],[50.8,56],[48.6,61.6],[47.4,70],[44.6,77.6],[38,81.4],[30.6,79.4],[23.6,77.2]],
  [[63.4,62.6],[70.6,64.4],[75.6,69.6],[84.4,71.4],[90,77],[89,90],[81.4,97],[71,98.4],[63.6,95.4],[59.6,86],[59.2,75.6]],
  [[14.4,88.4],[23.4,86.6],[30,91.2],[37.6,92.4],[44.2,95.6],[47.4,102],[45,109],[31,110],[18.6,107.6],[13,98.4]],
];
// What people levelled to live on; stone holds up the lower edge and holds back the upper.
// The plot over the road, poorer ground: every spring it brings up new stones.
const PLOT=[[4.2,57.4],[10.2,56.6],[10.6,63],[10.0,69.6],[4.4,70.6]];
// What the empty house on the east bank had for a kitchen garden.
const GARDEN=[[66.2,41.0],[69.4,40.6],[71.4,43.4],[71.0,49.4],[67.8,50.6],[65.7,47.6],[65.2,43.8]];
// Its one wall: along the lower edge, from bank to bank, down in one place.
const GARDEN_WALL=[[68.0,40.3],[66.0,41.2],[65.2,43.8],[65.7,47.6],[67.8,50.6],[70.2,50.4]],GARDEN_GAP=[66.4,48.8];
// What drains the lower field; over it lies ground nobody has planted for years.
const DITCH=[[20,111.6,2.9,.4,1.2],[28,110.2,1.9,.4,1.3],[34.4,109.0,1.15,.45,1.3],[40,107.7,.85,.55,1.1],[45,106.6,.62,.6,1.1],[50,106.2,.5,.7,1.2],[54,106.8,.1,.8,1.2]];
// A spring at the foot of a gully over the terraces: the uppermost step is filled from here.
const SPRING=[89.6,84.4];
const YARDS=[
  {to:5.4,poly:[[27.4,78.4],[33.4,77.0],[38.4,77.4],[45.6,79.8],[46.2,86.6],[41.0,90.6],[32,90.6],[26.8,87.0]]},
  {to:9.2,poly:[[72.4,54.6],[80,53.8],[87.6,53.8],[91.4,57.2],[91.6,62.6],[88.6,68.2],[80,70.2],[74.4,67.8],[71.4,61]]},
  {to:x=>15.5-.35*smooth(x,39.5,44),poly:[[26.8,20.4],[31.6,17.6],[38.6,18.2],[44,22.2],[50.8,22.8],[52.8,27.6],[50.2,33.4],[41,34.2],[31,33.6],[26.2,27.4]]},
  {to:3.6,poly:[[44.6,56.6],[53.2,56.6],[53.2,65.8],[45.2,66.2]]},
];
const BANKS=[[[23.4,38.8],[30.4,35.8],[38.6,34.4],[45.4,35.6],[52.6,33.6]]];
const EDGES=[...BANKS,[[26.8,79.6],[33.4,77.0],[38.4,77.4],[45.6,79.8]],[[71.6,62],[74.4,67.8],[80,70.2],[88.6,68.2]],[[72.4,54.6],[80,53.8],[87.6,53.8],[91.4,57.2]],[[26.6,24],[31.6,17.6],[38.6,18.2],[44,22.2],[50.8,22.8]],[[44.6,62],[44.6,56.6],[53.2,56.6]]];

export default function(){
  const land=createLand({grid,seed:707});
  const mass=[
    // West of the saddle the hill goes down again: that is where the light comes from.
    [-22,-6,13],[-22,14,10.4],[-22,34,8.2],[-22,56,7.4],[-22,72,8.4],[-22,90,8.6],[-22,114,4.2],[-10,-6,18],[-10,12,14.6],[-10,30,12.4],[-10,48,11.2],[-10,64,10.7],[-12,96,8.8],[-10,114,4.8],
    [2,-6,22],[2,10,18.4],[4,26,16.6],[4,42,15.0],[3,56,13.2],[4,68,11.8],[4,92,8.8],[4,104,6.4],[4,114,4.4],
    [16,-6,26],[15,8,20.4],[14,20,18.0],[16,30,16.2],[30,-4,27],[28,20,17.0],[44,-6,24],[44,8,20.2],[46,18,17.4],[54,-6,20.4],[56,6,17.4],[55,16,15.4],[52,25,14.8],
    // The bowl of fields.
    [21,72,9.8],[22,62,11.0],[24,52,12.5],[28,43,13.5],[36,40,13.2],[46,40,12.4],[52,42,11.0],[28,70,8.6],[31,62,9.2],[34,54,9.9],[40,46,11.4],[47,47,9.8],[52,49,7.8],[33,75,7.0],[38,68,6.4],[42,60,7.2],[46,54,7.6],[50,57,6.0],[41,76,4.9],[46,68,4.4],[48.6,62.4,3.9],
    // Below the road.
    [16,92,7.4],[18,106,5.2],[26,96,5.6],[28,108,3.4],[37,96,3.9],[38,108,2.2],[46,98,2.0],[48,110,1.1],[48,84,2.4],
    // The other bank.
    [61,98,1.7],[62,110,.9],[70,102,4.4],[70,113,2.8],[82,104,8.0],[94,100,12.4],[94,114,9.6],[60,82,2.7],[66,90,3.9],[74,88,6.6],[82,90,9.4],[94,86,14.6],[60,70,3.9],[66,72,5.4],[74,76,7.7],[84,76,9.8],[94,72,15.4],[62,62,5.6],[68,64,7.1],[88,66,10.6],[94,58,17],
    [66,48,7.6],[74,50,10.4],[86,50,13.4],[94,42,19.4],[66,38,10.8],[74,36,13.0],[84,34,16.6],[94,26,22.4],[68,30,13.4],[72,16,15.4],[84,16,20.0],[94,8,25],[74,4,17.4],[76,-6,20],[92,-6,28],
  ];
  const ways={
    road:[[-22,83,9.4,1.8],[-15,82.2,9.8,1.7],[-6,80.8,10.4,1.7],[4,79.2,10.8,1.6],[12,78,10.6,1.8],[19.4,80.4,9.1,1.6],[26.8,84.0,7.1,1.5],[34,87.2,5.4,1.7],[41.6,89.4,3.8,1.5],[47.6,90.4,2.45,1.4]],
    ridge:[[12,78,10.6,1.5],[12.0,69,11.8,1.3],[13.4,59.4,13.0,1.3],[15.6,49,14.2,1.3],[19.4,39.2,15.1,1.3],[26.6,31.8,15.5,1.4],[35.8,28.2,15.5,1.7],[45.8,31.2,15.1,1.5],[51.4,28.4,14.7,1.3],[56.6,25.2,14.1,1.4]],
    lower:[[19.4,80.4,9.1,1.1],[25.2,76.6,8.3,1.0],[31.4,73.4,7.2,1.0],[37.4,69.6,6.3,1.0],[41.8,61.4,6.5,1.0],[46.2,56.6,6.6,1.1],[52.8,52.5,6.6,1.3]],
    zigzag:[[40.0,66.2,6.35,1.0],[35.6,60.2,8.4,.95],[34.2,55.0,9.9,.95],[38.4,50.0,10.7,.95],[42.8,45.8,11.6,.95],[41.6,41.0,12.9,.95],[37.8,36.4,14.4,1.1],[36.2,31.4,15.4,1.3]],
    mill:[[46.2,56.6,6.6,1.0],[43.6,60.2,5.4,1.0],[45.4,64.4,4.0,1.2],[47.6,70.0,3.5,1.0],[47.6,77.6,3.1,1.0],[47.0,84.0,2.9,1.1],[45.0,89.95,3.05,1.2]],
    east:[[58.0,91.4,2.45,1.4],[62.6,87.4,3.5,1.2],[66.8,80.6,5.2,1.1],[71.0,73.6,7.0,1.1],[75.0,67.6,8.5,1.2],[80.0,63.8,9.2,1.6],[80.9,58.4,9.25,1.1],[82.0,53.4,10.2,1.15],[83.2,47.0,12.0,1.2],[79.4,37.8,13.7,1.2],[73.2,28.4,14.3,1.4],[67.4,23.7,14.05,1.4],[70.4,25.6,14.2,1.5]],
    yard:[[63.4,54.2,6.65,1.3],[67.2,57.2,7.4,1.1],[72.6,61.2,8.6,1.1],[80.0,63.8,9.2,1.5]],
    // Behind the bank on the west side: not a way, only where children run.
    swing:[[15.3,51.2,14.05,.9],[11.6,51.9,13.95,.9],[8.4,50.4,14.0,.9],[6.9,47.4,14.2,1.1]],
    // Someone keeps the rock swept: a goat's way up to its shoulder.
    rock:[[26.6,31.8,15.5,1.0],[21.4,27.0,16.6,.9],[17.6,20.8,18.3,.9],[18.8,14.8,19.8,.9],[24.6,14.6,21.0,1.4]],
    // To the foot of the fall, where the shrine's water is drawn; over the lip of its pool and up the other side.
    pool:[[51.4,28.4,14.7,1.0],[53.6,24.0,14.7,.9],[54.4,19.4,14.7,.9],[55.6,15.6,13.8,.9],[57.6,12.8,12.1,1.0],[59.8,11.2,10.85,1.2]],
    over:[[59.8,11.2,10.85,1.0],[59.6,14.2,10.7,.9],[61.2,16.9,10.45,.9],[64.8,17.2,10.45,.9],[67.4,15.4,11.2,.9],[69.6,11.8,13.0,.9],[71.8,9.8,14.7,.9],[74.4,11.2,15.9,.9],[76.0,14.6,16.6,1.0],[75.6,20,15.9,1.0],[74.4,25,14.8,1.0],[73.2,28.4,14.3,1.0]],
    // Up to the cutter's floor; round it to the brow; and down the way his stones went.
    quarry:[[76.0,14.6,16.6,1.0],[79.0,16.6,18.2,1.0],[82.6,16.4,PIT_FLOOR,1.2],[84.6,20.0,PIT_FLOOR,1.1]],
    brow:[[74.4,11.2,15.9,.9],[76.4,7.4,17.6,.9],[79.8,5.6,19.4,.9],[84.0,5.6,21.4,.9],[88.0,6.2,23.3,1.2]],
    sledge:[[84.6,20.0,PIT_FLOOR,1.1],[84.4,25,18.0,1.0],[83.4,30,17.0,1.0],[85.0,34.4,16.4,1.0],[86.0,38,15.2,1.0],[86.0,41.4,14.4,1.0],[86.0,45,13.3,1.0],[83.2,48.6,11.6,1.1]],
    // Among the lids, and home by the top of the fields.
    lids:[[58.0,91.4,2.45,1.1],[60.6,95.6,2.2,1.0],[65.0,99.6,2.7,1.0],[70.6,101.6,4.3,1.0],[76.0,103.0,6.1,1.0],[81.4,104.2,7.8,1.0],[85.6,101.2,9.7,1.0],[86.4,95.0,11.5,.9],[86.9,88,12.4,.9],[87.0,80.6,12.4,.9],[85.2,74.6,10.9,.9],[82.2,69.4,9.25,1.0]],
    // West: the back with the stone on it, and down behind the bank to where the children were.
    ridgeTop:[[17.6,20.8,18.3,.9],[13.6,22.4,17.8,.9],[9.8,21.4,18.4,1.0]],
    hidden:[[9.8,21.4,18.4,.9],[8.0,27.0,17.0,.9],[6.2,32.6,16.1,.9],[7.4,38.2,15.0,.9],[8.2,42.4,14.5,.9],[6.9,47.4,14.2,1.0]],
    seam:[[24.6,14.6,21.0,1.0],[24.2,11.4,21.5,.8],[23.6,8.4,22.3,.8],[CLEFT_SHRINE[0],CLEFT_SHRINE[1],22.7,.9]],
    // Up on the brow over the fields.
    outlook:[[85.6,101.2,9.7,.9],[88.4,100.4,11.2,.8],[89.8,97.6,12.9,.8],[89.9,95.4,13.9,.9]],
    // Behind everything: between the shrine rock and the steps of the western back to a corner open to the evening, and home over its crown.
    back:[[18.8,14.8,19.8,.9],[15.2,12.4,19.2,.8],[11.6,11.2,19.5,.8],[8.8,8.2,19.8,.8],[6.4,5.6,19.6,1.0],[5.2,4.8,19.5,1.1]],
    crown:[[5.2,4.8,19.5,.9],[5.2,8.4,20.5,.7],[6.8,12.8,21.1,.7],[8.4,17.2,20.4,.7],[9.8,21.4,18.4,.8]],
    // Down to the pond that waters the lowest steps, and back along their banks.
    pond:[[12,78,10.6,1.0],[9.2,83.4,9.7,.9],[6.4,89.4,8.6,.9],[5.4,95.6,7.4,.9],[6.6,101.4,6.8,.9],[10.6,103.8,6.2,.9]],
    bund:[[10.6,103.8,6.2,.9],[17.4,104.2,5.0,.9],[24.4,102.8,4.4,.9],[31.4,104.2,3.1,.9],[38.0,101.6,2.55,.9],[44.4,99.4,1.95,.9],[47.2,95.0,2.2,.9],[47.6,90.4,2.45,.9]],
  };
  land.plate([...mass,...['road','ridge','east'].flatMap(k=>ways[k].filter((_,i)=>i%2===0).map(p=>p.slice(0,3))),[24.6,14.6,20.6],[17.6,20.8,18.3]]);
  for(const back of BACKS)land.set((x,y,z)=>back(x,y,z));
  // Two spurs come down over the terraces, and between them a gully with a wet foot.
  land.set((x,y,z)=>z+smooth(x,88.2,92.4)*(3.4*Math.exp(-(((y-77.2-.35*(95-x))/3.0)**2))+2.8*Math.exp(-(((y-88.6)/2.6)**2))+2.4*Math.exp(-(((y-103.5)/3.2)**2))));
  land.gorge([[101,74,17.4,.5,3.0],[96.4,78.6,15.0,.5,3.0],[92.6,82.0,12.9,.6,2.6],[90.2,84.2,11.9,1.0,1.7]],{power:.8,rough:1.0});
  // What runs off the upper road has found its own way down to the cleft.
  land.gorge([[74.8,32.6,13.0,.3,1.7],[71.6,33.7,11.7,.4,2.0],[68.6,34.8,10.4,.5,2.0],[65.8,35.4,9.0,.6,1.6]],{power:.8,rough:1.1});
  // The stream has cut the upper road in two.
  land.gorge(CLEFT,{power:.9,rough:.9});
  // A long bank west of the high road. It hides what is behind it from everybody who only passes.
  land.set((x,y,z)=>z+2.0*Math.exp(-(((x-10.6-.5*Math.sin(y*.5))/1.55)**2))*smooth(y,34,38)*(1-smooth(y,48.2,50.6)));
  for(const [name,line] of Object.entries(ways))land.way(line,{name,quiet:name==='swing'||FAINT.includes(name)});
  for(const line of BANKS)land.wall(line,{lift:1.9,soft:.55,reach:3.4,ragged:.6,clear:2.2});
  const housed=(x,y)=>Math.max(...YARDS.map(q=>within(q.poly,x,y)));
  for(const poly of FIELDS)land.terraces(poly,{rise:RISE,lip:.42,wander:.55,tilt:.03});
  land.terraces(PLOT,{rise:.8,lip:1.4,wander:1.9,tilt:.05});
  land.level(GARDEN,x=>8.6+.3*(x-68),{soft:1.2,ragged:.2});
  const tilled=(x,y)=>Math.max(...FIELDS.map(p=>within(p,x,y)),within(PLOT,x,y),within(GARDEN,x,y));
  land.weather({swell:.75,rib:1.2,bed:1.1,hold:9,mask:(x,y)=>smooth(-Math.max(tilled(x,y),housed(x,y)),-.5,4)*(x>14&&x<92&&y>10&&y<100?.6:1)});
  // Rain has opened the hillsides nobody tills. Roads, yards and whoever stands somewhere keep their ground.
  const STANDS=[...Object.values(ANCHORS).filter(Array.isArray),...Object.values({...FOES,...WAVES}).map(f=>f.site),TREE,[28.8,30],[5.5,42.2],[8,49],STANDING,CLEFT_SHRINE,POOL_FIELD,...LIDS];
  const stay=(x,y)=>STANDS.reduce((d,p)=>Math.min(d,Math.hypot(x-p[0],y-p[1])),99),pit=(x,y)=>within(PIT,x,y);
  const wild=(x,y)=>Math.max(1-smooth(x,13,17),smooth(x,74,80),1-smooth(y,15,20),smooth(y,96,101));
  erode(land.z,land,{seed:707,deep:2.8,force:1.7,spread:.8,least:5,steps:36,keep:(k,x,y)=>wild(x,y)*(y>84?smooth(x,5,14):1)*smooth(land.trail[k],.7,4)*smooth(stay(x,y),3,6.4)*(1-.85*bareAt(x,y))*(1-smooth(Math.max(tilled(x,y),housed(x,y),pit(x,y)+3),-3,0))*smooth(land.waterAt(x,y),0,1)*(x>8&&x<13&&y>32&&y<52?0:1)});
  for(const {to,poly} of YARDS)land.level(poly,to,{soft:.55,ragged:.3});
  // The pit. Stone parts along the wedges: the face goes back in square notches and rises in courses.
  land.set((x,y,z)=>{
    if(pit(x,y)<-6)return z;
    const u=Math.floor((x+22.4)/2.4),v=Math.floor((y+6.4)/1.6),d=pit(-22.4+(u+.5)*2.4,-6.4+(v+.5)*1.6)+(hash(u,v,11)-.5)*1.7;
    const step=d>0?PIT_FLOOR:d>-1.5?PIT_FLOOR+1.5+Math.floor(hash(u,v,13)*2)*.7:d>-2.7?PIT_FLOOR+3.6:99;return Math.min(z,step);});
  // Earth has gathered against the foot of the fallen slab.
  land.set((x,y,z)=>z+1.0*(1-smooth(Math.hypot(x-82.5,(y-38.1)*.55),.7,1.9))*smooth(nearest(land.trails.find(l=>l.name==='east'),x,y).d,1.0,1.8));
  land.gorge(DITCH,{power:.8,rough:.7});
  land.set((x,y,z)=>{const d=Math.hypot((x-SPRING[0])/1.25,(y-SPRING[1])/1.0)+(fbm(x*.6,y*.6,2,647)-.5)*.7;return d>2.2?z:lerp(Math.min(z,11.75),z,smooth(d,.9,2.2));});
  // The pond of the lowest steps, dug by hand and leaking a little.
  land.set((x,y,z)=>{const d=Math.hypot((x-POOL_FIELD[0])/1.75,(y-POOL_FIELD[1])/1.2)+(fbm(x*.5,y*.5,2,641)-.5)*.9;return d>4.2?z:lerp(lerp(z,5.35,1-smooth(d,1.5,2.5)),z,smooth(d,2.5,4.2));});
  land.clearing(6.9,45.4,14.25,3.0,{firm:.7}).clearing(12.2,78.2,10.6,3.0,{firm:.7}).clearing(34.2,86.0,5.4,3.6,{firm:.8}).clearing(80.2,62.8,9.2,4.4,{firm:.8}).clearing(46.2,30.6,15.15,3.0,{firm:.8}).clearing(35.4,26.8,15.5,3.8,{firm:.8}).clearing(48.6,62.2,3.6,2.4,{firm:.8}).clearing(70.4,25.6,14.2,2.6)
    .clearing(24.6,14.6,21.0,2.4,{firm:.8}).clearing(-9,80.8,10.35,5.8,{firm:.24});
 land.clearing(59.4,11.2,10.85,1.9,{firm:.8}).clearing(88.0,6.2,23.3,1.7).clearing(CLEFT_SHRINE[0],CLEFT_SHRINE[1],22.7,1.0,{firm:.8});
  land.tread();
  for(const [x,y,r] of [[22.6,31.0,2.8],[73.6,46.4,2.9],[80.0,45.2,2.6],[TREE[0],TREE[1],2.7],[5.4,42.6,1.7],...LIDS.map(([x,y,r])=>[x,y,r*.9]),[STANDING[0],STANDING[1],1.2],[87.9,43.8,1.1]])land.shelf(x,y,r);
  land.stream(STREAM,{rough:1.0});
  land.bar([[48.6,90.6,2.35,1.2],[50.4,90.9,1.6,1.1]]).bar([[57.6,91.4,2.35,1.2],[55.4,91.2,1.5,1.1]]);
  land.ease();
  land.gorge(CLEFT,{power:.9,rough:.9});
  // The race beside the mill: deep to the foot of its wall.
  land.set((x,y,z)=>x<53.1||x>55.6||y<58.4||y>63?z:Math.min(z,2.35));
  land.set((x,y,z)=>pit(x,y)>1.2?lerp(z,PIT_FLOOR-.75,1-smooth(Math.hypot(x-88.2,(y-14.4)*1.1)+(fbm(x*.5,y*.5,2,645)-.5)*1.2,1.0,2.6)):z);
  land.bridge({id:'south-bridge',start:[48.7,90.5],end:[57.3,91.4],width:1.7,z:2.4,style:'seop',ramp:1.4});
  land.bridge({id:'middle-bridge',start:[53.4,52.6],end:[62.8,54.0],width:1.9,z:6.62,style:'timber',strength:.75});
  land.bridge({id:'north-bridge',start:[57.2,25.1],end:[66.8,23.7],width:2.3,z:14.05,style:'granite',skirt:false});
  land.pool({id:'spring-run',level:16.62,at:[67.0,-1],sill:[66.4,3.0]});
  land.pool({id:'plunge',level:10.3,at:[64.8,10],sill:[63.2,16.4]});
  land.pool({id:'upper-run',level:9.35,at:[62.2,24],sill:[60.7,36.6]});
  land.pool({id:'fall-pool',level:5.75,at:[59.8,43.6],sill:[57.0,57.4]});
  land.pool({id:'mill-pool',level:3.05,at:[55.4,62.2],sill:[54.3,67.6]});
  land.pool({id:'lower-run',level:2.32,at:[53.6,72.4],sill:[52.8,78.2]});
  land.pool({id:'south-run',level:1.62,at:[52.4,85],sill:[53.6,95.4]});
  land.pool({id:'valley-run',level:.86,at:[55.2,103],sill:[57,112.6]});
  land.pond({id:'field-pond',level:6.05,at:POOL_FIELD,reach:7}).pond({id:'pit-water',level:PIT_FLOOR-.22,at:[88.2,14.4],reach:4});
  land.pond({id:'spring',level:12.02,at:SPRING,reach:2.2}).pond({id:'ditch-water',level:.98,at:[43.4,106.9],reach:4});
  // The hill beyond the last column is drawn on from it: it must not end in the profile of a spur.
  {const {z,nx,ny,cell}=land,src=Float64Array.from(z);land.set((x,y,h)=>{const far=smooth(x,92,94.6);if(!far)return h;
    const j=Math.round((y+6)/cell);let sum=0,total=0;for(let d=-16;d<=16;d++){const q=Math.max(0,Math.min(ny-1,j+d)),w=Math.exp(-((d/8)**2));sum+=src[q*nx+nx-1]*w;total+=w;}return lerp(h,sum/total,far);});}
  land.settle();
  // What stands in the fields stands in the middle of a step, never on its edge.
  const seat=(x,y,r=.62,most=13)=>{
    for(let d=0;d<4;d+=.2)for(let k=0;k<(d?12:1);k++){
      const a=k/12*Math.PI*2+d,u=x+Math.cos(a)*d,v=y+Math.sin(a)*d;let ok=land.wayAt(u,v).d>1.5;
      for(let i=0;i<8&&ok;i++)ok=land.degrees(u+Math.cos(i*.785)*r,v+Math.sin(i*.785)*r)<most;
      if(ok&&land.degrees(u,v)<most)return [+u.toFixed(2),+v.toFixed(2)];
    }
    console.log('! no level seat near',x,y);return [x,y];
  };
  for(const f of Object.values({...FOES,...WAVES}))if(!f.altitudeAt&&(f.kind==='human'||[0,1,2,3,4,5,6,7].some(i=>land.degrees(f.site[0]+Math.cos(i*.785)*.5,f.site[1]+Math.sin(i*.785)*.5)>24)))f.site.splice(0,2,...seat(...f.site,.4,16));
  const planted=(rows,make,r)=>rows.map((row,i)=>{const [x,y]=seat(row[0],row[1],r);return make(x,y,i,row);});

  const crags=()=>[
    // The rock the valley is named for.
    {id:'shrine-rock',form:'c04-te4',at:[31.4,7.2],half:[8.3,6.1,19],yaw:14,lean:.03,step:1.5},
    {id:'shrine-rock-west',form:'c04-te7',at:[17.4,5.4],half:[5.4,4.6,12.5],yaw:-24,lean:-.04,step:1.3},
    {id:'shrine-rock-east',form:'c04-te5',at:[41.2,7.8],half:[5.2,4.2,8.6],yaw:36,lean:.05,step:1.1},
    ...band({id:'cleft-west',line:[[57.4,19.4],[57.2,23]],every:6.2,half:[2.8,1.6,4.6],rise:-.2,step:.75}),
    ...band({id:'cleft-east',line:[[68.4,17.6],[66.6,21.4]],every:6.2,half:[2.8,1.6,4.6],rise:-.2,step:.75}),
    ...band({id:'cleft-foot',line:[[57.6,31.4],[56.6,38.6]],every:6.0,half:[2.6,1.5,4.0],rise:-.2,step:.7}),
    ...band({id:'cleft-foot-east',line:[[65.4,30.6],[64.8,38.4]],every:6.0,half:[2.6,1.5,4.0],rise:-.2,step:.7}),
    {id:'east-stone',form:'c04-te10',at:[90.2,36.8],half:[4.6,3.6,9.5],yaw:120,lean:.05,step:1.1},
    {id:'east-stone-b',form:'c04-te5',at:[90.6,52.6],half:[3.8,3.2,6.8],yaw:74,lean:-.04,step:.95},
  ];
  const far=(id,x,y,z,hx,hy,hz,yaw,step,lean,seed)=>({version:1,id,step,ops:[],domain:[-1,1].map(s=>[x,y,z].map((v,i)=>+(v+s*([hx,hy,hz][i]*(i<2?1.42:1.24)+4)).toFixed(3))),
    base:{shape:'island',center:[x,y,z],half:[hx,hy,hz],seed,variation:.96,outcrop:{kind:'spire',lean}},surfaceProfile:{version:2,kind:'granite-fractured',seed},transform:{offset:[0,0,0],scale:1,yawDeg:yaw},scenic:true,fixed:true});
  const bodies=()=>[far('summit-a',18,-50,12,12,11,38,25,4,.28,380757283),far('summit-b',62,-58,8,12.5,10.5,34,-24,4,-.15,397534902),far('summit-c',104,-44,14,11.5,9.5,40,37,4,-.15,414312521)];

  const ground=(x,y)=>land.at(x,y),clear=(x,y,r)=>land.at(x,y,land.trail)>r+.9;
  // A stone on a slope lies with it, its upper side in the bank.
  const bedded=(x,y,r,o={})=>{const gx=(ground(x+1,y)-ground(x-1,y))/2,gy=(ground(x,y+1)-ground(x,y-1))/2;return [x,y,r,{yaw:Math.atan2(gy,gx)*57.3,tip:Math.min(.5,Math.hypot(gx,gy)*.8),sit:.42,...o}];};
  const gardenWall=curve(GARDEN_WALL,.5),ditch=curve(DITCH,.8);
  const cores=()=>[
    ...corestones('lids',ground,{rows:LIDS.flatMap(([x,y,r,yaw,tip,long],i)=>{const a=yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a),put=(u,v)=>[x+(u*c-v*s)*r,y+(u*s+v*c)*r],low=tip>.2;
      return [...[[.72,.42],[-.70,.46],[.66,-.46],[-.74,-.40]].filter((_,k)=>!(low&&k%2)).map(([u,v],k)=>[...put(u,v),.44+.05*(k%3),{tall:1.15,long:1.1,sit:.3,worn:.3}]),[x,y,r,{on:low?.1:.66,tall:.36+.05*(i%2),long,yaw,tip,worn:.05}]];})}),
    // The first of them all, taller than a man, its broad side to the evening.
    ...corestones('seam-back',ground,{rows:[[23.3,2.7,1.7,{tall:2.0,long:1.2,yaw:10,worn:.3}],[21.5,3.7,.8],[25.2,4.0,.7],
      [20.9,8.4,1.75,{tall:1.45,long:1.1,yaw:80,worn:.3}],[26.3,8.2,1.75,{tall:1.4,long:1.2,yaw:100,worn:.3}],[20.7,11.2,1.2,{tall:.8}],[23.6,7.6,1.6,{on:4.3,tall:.42,long:1.55,yaw:6,tip:.08,worn:.2}]]}),
    ...corestones('standing',ground,{rows:[[STANDING[0],STANDING[1],.72,{tall:2.75,long:1.35,yaw:78,tip:.05,worn:.5,sit:.35}],[8.6,22.9,.34],[5.7,20.0,.4],[6.0,23.4,.3]]}),
    ...corestones('cleared',ground,{clear,box:[2.6,55,11.4,72.4],where:(x,y)=>{const d=within(PLOT,x,y);return d<-.1&&d>-1.3&&(x<6||y<58.4||y>69.6)?1:0;},count:56,size:[.3,.72],pile:.75,apart:.55}),
    ...corestones('plot-heart',ground,{rows:[[7.3,64.4,1.35,{long:1.4,tall:.62,yaw:30}],[8.8,65.4,.5]]}),
    // Either side of the fall, and what came down with it.
    ...corestones('fall',ground,{rows:[[61.4,3.6,1.5,{tall:1.05,long:1.2,yaw:20}],[73.0,6.4,1.4,{split:true,yaw:70,tall:1.1}],[57.4,8.2,1.0,{tall:.7}],]}),
    // Fallen from the rock over the shrine; stones cleared from the upper plot; the last of the eastern back.
    ...corestones('strays',ground,{clear,rows:[[13.4,17.6,1.3,{long:1.3,tall:.75}],[14.6,19.0,.6],bedded(4.8,27.6,1.1),bedded(10.8,29.6,.8),
      bedded(79.4,26.8,1.25,{tall:.8,long:1.4}),bedded(88.6,24.8,1.5,{tall:1}),bedded(86.9,47.8,.8),bedded(91.6,81.0,1.0),bedded(92.6,83.8,.7)]}),
    // A slab off the eastern stone, come to rest across the cutter's road. He went on using the road.
    ...corestones('leaning-slab',ground,{rows:[[85.4,37.7,1.65,{on:17.2-ground(85.4,37.7),long:2.2,tall:.38,yaw:-5,tip:1,worn:-.35}],
      bedded(83.9,40.4,.55,{tall:.45,long:1.5,worn:0}),bedded(84.0,35.3,.6,{tall:.45,long:1.6,worn:0})]}),
    ...corestones('garden-wall',ground,{clear,box:[64,39.6,71,51.6],where:(x,y)=>{const q=nearest(gardenWall,x,y);return q.d<.42&&Math.hypot(x-GARDEN_GAP[0],y-GARDEN_GAP[1])>1.1?1:0;},count:34,size:[.28,.62],pile:.8,apart:.5}),
  ];

  const laid=(x,y)=>({airborne:true,floor:true,z:+(land.at(x,y)-.06).toFixed(2)});
  const props=()=>[
    // The lowest yard: a carpenter's.
    {id:'deoksu-house',asset:'hut',x:33.4,y:81.5,rotation:0,scale:1},{id:'deoksu-shop',asset:'shed',x:40.6,y:83.2,rotation:-.42,scale:.94},
    {id:'deoksu-jars',asset:'jar_stand',x:37.3,y:79.4,rotation:.1,scale:.9},{id:'deoksu-wood',asset:'firewood-stack',x:30.0,y:80.6,rotation:1.45,scale:1},{id:'deoksu-log-a',asset:'cut-log',x:40.2,y:86.6,rotation:1.2,scale:1},{id:'deoksu-log-b',asset:'cut-log',x:29.6,y:86.4,rotation:.35,scale:.9},{id:'deoksu-stump',asset:'stump',x:37.8,y:85.0,rotation:.4,scale:.9},
    // The middle yard: one house holds its breath, another holds everybody.
    {id:'neighbour-house',asset:'hut',x:86.0,y:58.6,rotation:-.62,scale:1},{id:'wol-house',asset:'hut',x:75.8,y:57.4,rotation:.42,scale:.97},{id:'middle-well',asset:'well',x:77.0,y:68.2,rotation:0,scale:1},{id:'middle-jars',asset:'jar_stand',x:79.9,y:68.1,rotation:.1,scale:1},
    {id:'middle-wash',asset:'wash_line',x:70.6,y:55.0,rotation:.5,scale:1},{id:'middle-shed',asset:'shed',x:86.0,y:66.0,rotation:-.16,scale:.86},
    // The upper yard and the shrine.
    {id:'chil-house',asset:'hut',x:46.8,y:26.0,rotation:.04,scale:1},{id:'chil-wood',asset:'firewood-stack',x:50.4,y:26.2,rotation:-.1,scale:1.05},{id:'chil-jars',asset:'jar_stand',x:43.0,y:27.4,rotation:.6,scale:.8},
    {id:'shrine',asset:'shrine',x:33.2,y:21.2,rotation:.06,scale:1},{id:'shrine-table',asset:'stone-offering-altar',x:33.4,y:24.0,rotation:0,scale:1.15},{id:'shrine-lantern',asset:'stone_lantern',x:36.8,y:24.2,rotation:0,scale:1.05},
    {id:'shrine-post-a',asset:'jangseung-quiet',x:28.8,y:30.0,rotation:-.5,scale:1.15},{id:'shrine-post-b',asset:'jangseung-worn',x:29.8,y:33.4,rotation:-.7,scale:1.1},{id:'shrine-cairn',asset:'seonang-cairn',x:27.4,y:28.0,rotation:.2,scale:1.2},{id:'shrine-cairn-b',asset:'seonang-cairn',x:42.0,y:23.8,rotation:1.1,scale:1.1},
    {id:'dangsan',asset:'dangsan',x:TREE[0],y:TREE[1],rotation:.55,scale:.82},
    // Behind the houses, where the smoke keeps the frost off: this year nobody has picked them.
    ...[['a',42.8,80.5,.4,1],['b',78.7,55.0,2.1,.96],['c',89.4,61.2,4.0,.9],['d',50.3,23.9,1.2,.92],['f',73.0,40.6,3.0,.9]].map(([id,x,y,rotation,scale])=>({id:'persimmon-'+id,asset:'persimmon_tree',x,y,rotation,scale,loose:true})),
    // Houses that stand open.
    {id:'ridge-house',asset:'hut',x:22.4,y:30.8,rotation:.9,scale:.94},{id:'east-house',asset:'hut',x:74.2,y:46.2,rotation:.5,scale:.95},{id:'east-shed',asset:'shed',x:79.8,y:45.4,rotation:-.35,scale:.85},
    {id:'mill',asset:'water_mill',x:50.58,y:61.3,rotation:0,scale:1},
    // Lit when everybody is home (rebirth/act1/scenes/07.mjs `level`).
    {id:'home-lantern',asset:'tavern-eave-lantern',mountTo:'neighbour-house',x:84.47,y:59.50,zOffset:1.72,rotation:-.62,scale:1},
    // The harvest, as it was left.
    ...planted([[31.6,57.6]],(x,y)=>({id:'field-tower',asset:'lookout',x,y,rotation:.35,scale:.9}),1.5),
    ...planted([[30.4,64.6,1.1],[37.0,60.0,-.6],[45.8,48.4,.4],[26.4,58.4,2.0],[36.4,43.4,.3],[21.6,64.2,-.9],[69.4,83.4,.6],[66.0,92.6,-.5],[78.4,82.0,1.4],[24.0,98.4,.2],[40.2,99.4,-.3],[33.0,100.0,.9]],(x,y,i,[,,turn])=>({id:'scarecrow-'+i,asset:'scarecrow',x,y,rotation:Math.atan2(LIVING[0]-x,LIVING[1]-y)+turn*.06,scale:1,loose:true}),.4),
    ...planted([[35.0,70.6],[32.4,71.8],[29.6,73.6],[36.8,74.2],[34.2,75.4],[25.6,72.0],[24.0,69.2],[27.0,46.2],[30.4,44.8],[33.4,46.4],[38.8,44.6],[24.0,49.6],[67.0,69.6],[70.4,69.2],[73.6,80.6],[76.6,79.2],[80.0,86.0],[83.4,84.2],[20.4,92.8],[23.4,91.4],[21.6,96.4],[42.8,103.6],[39.4,105.4]],(x,y,i)=>({id:'stook-'+i,asset:'rice_stook',x,y,rotation:i*2.17%6.28,scale:.92+i%5*.04,loose:true}),.7),
    ...planted([[38.8,78.4,.3,1],[41.4,32.2,.8,.92]],(x,y,i,[,,rotation,scale])=>({id:'rick-'+i,asset:'rice_rick',x,y,rotation,scale,loose:true}),1.5),
    ...planted([[39.6,67.6,.7],[75.6,74.8,-1.0]],(x,y,i,[,,rotation])=>({id:'load-'+i,asset:'jige_load',x,y,rotation,scale:1,loose:true}),.7),{id:'lunch',asset:'field_lunch',x:37.2,y:65.0,rotation:.5,scale:1,loose:true},
    {id:'cart',asset:'grain_cart',x:44.6,y:87.4,rotation:1.2,scale:.95,loose:true},
    ...[['rock_large',60.4,46.4,.9],['erratic',57.4,49.8,.7],['rock_small',59.4,56.2,1.1],['rock_large',53.0,70.4,.9],['erratic',54.8,75.2,.8],['rock_small',51.0,79.2,1.2],['rock_large',54.6,86.4,1.0],['erratic',51.6,95.6,.9],['washstones',50.2,72.8,.9]]
      .map(([asset,x,y,scale],i)=>({id:'stream-stone-'+i,asset,x,y,scale,rotation:i*1.9%6.28,slopeAdapt:true,loose:true})),
    // At the cleft behind the shrine, at the fall, by the pond.
    {id:'seam-altar',asset:'stone-offering-altar',x:CLEFT_SHRINE[0]-.1,y:CLEFT_SHRINE[1]-1.0,rotation:0,scale:.8,...laid(CLEFT_SHRINE[0]-.1,CLEFT_SHRINE[1]-1.0)},{id:'seam-cairn',asset:'seonang-cairn',x:22.6,y:5.6,rotation:.3,scale:.6,...laid(22.6,5.6)},{id:'seam-cairn-b',asset:'seonang-cairn',x:24.6,y:5.2,rotation:2.1,scale:.6,...laid(24.6,5.2)},{id:'fall-cairn',asset:'seonang-cairn',x:58.2,y:10.0,rotation:.8,scale:.7,...laid(58.2,10.0)},
    ...[['rock_large',62.6,7.0,1.1],['erratic',66.9,8.6,.8],['rock_small',61.4,13.2,1.1],['rock_large',61.0,18.6,.8]].map(([asset,x,y,scale],i)=>({id:'fall-stone-'+i,asset,x,y,scale,rotation:i*2.1,slopeAdapt:true,loose:true})),
    {id:'plot-hut',asset:'land-straw-hut',x:7.2,y:54.6,rotation:.25,scale:.9,...laid(7.2,54.6)},{id:'plot-persimmon',asset:'persimmon_tree',x:9.6,y:73.4,rotation:1.4,scale:.95,loose:true},{id:'pit-face',asset:'act2-cut-face',x:84.4,y:12.0,rotation:0,scale:1,airborne:true,floor:true,z:PIT_FLOOR-.15},{id:'pit-face-east',asset:'act2-cut-face',x:90.6,y:18.4,rotation:-1.5708,scale:.9,airborne:true,floor:true,z:PIT_FLOOR-.15},
    {id:'pond-willow',asset:'act2-willow-old',x:13.2,y:94.8,rotation:1.2,scale:.86,...laid(13.2,94.8)},
    // The cutter's floor, as he left it.
    {id:'pit-block',asset:'act2-wedge-block',x:86.0,y:17.4,rotation:.1,scale:.8,...laid(86,17.4)},{id:'pit-chips',asset:'act2-cut-offcuts',x:79.8,y:15.2,rotation:.4,scale:.9,...laid(79.8,15.2)},{id:'pit-tools',asset:'act2-tools',x:83.6,y:15.0,rotation:-.2,scale:1,...laid(83.6,15)},
    {id:'sledge-block',asset:'act2-wedge-block',x:87.9,y:43.8,rotation:1.3,scale:.6,...laid(87.9,43.8)},
    {id:'lid-pine',asset:'naru-pine',x:88.2,y:104.6,rotation:.6,scale:1.35,...laid(88.2,104.6)},
    {id:'outlook-pine-a',asset:'naru-pine',x:92.4,y:91.6,rotation:2.4,scale:1.2,...laid(92.4,91.6)},{id:'outlook-pine-b',asset:'naru-pine',x:93.2,y:97.0,rotation:4.0,scale:1.45,...laid(93.2,97.0)},
    {id:'corner-pine',asset:'naru-pine',x:2.6,y:6.6,rotation:3.4,scale:1.3,...laid(2.6,6.6)},{id:'corner-cairn',asset:'seonang-cairn',x:7.2,y:3.4,rotation:.7,scale:.7,...laid(7.2,3.4)},
    ...planted([[7.4,76.4,1.9]],(x,y,i,[,,rotation])=>({id:'road-load',asset:'jige_load',x,y,rotation,scale:1,loose:true}),.6),{id:'spring-stones',asset:'washstones',x:88.4,y:84.9,scale:.7,rotation:1.4,slopeAdapt:true,loose:true},
    {id:'camp-log',asset:'cut-log',x:-13.6,y:79.4,rotation:.6,scale:1},
    // The north gate's people have a fire of their own a few steps on.
    {id:'shelter-fire',asset:'watch_fire',x:-8.2,y:69.6,rotation:.3,scale:.9},{id:'shelter-roof',asset:'shed',x:-10.6,y:65.6,rotation:.32,scale:.9},{id:'shelter-wood',asset:'firewood-stack',x:-5.4,y:67.4,rotation:-.5,scale:.9},
  ];
  const spots=()=>[
    ['start','돌당골 고개','마을이 한눈에 들어오는 자리.',1.6],['lower','아랫집 마당','목수 덕수의 집.',2.6,'resident-1'],['middle','가운데 마당','월이의 집. 굴뚝 하나에서 연기가 오른다.',2.6,'resident-2'],['upper','윗집 마당','칠복의 집.',2.4,'resident-3'],
    ['turn','다랑이 가운데','',1.6,'turn1'],['shrine','당집 마당','바위 아래 당집과 붉은 당산나무.',2.6,'upperShrine'],['ledge','당바위 어깨','세 마당이 모두 내려다보인다.',1.6],['mill','물레방아','',1.6],['hollow','돌다리목','창고로 넘어가는 길.',2.0],['exit','윗길','창고로 넘어가는 길.',2.0],
  ].map(([id,name,note,r,anchor])=>({id:'draft-anchor-'+id,name,note,r,at:at(anchor??id)}));
  // Which step carries what. Half of the bowl is still standing.
  const crops=[{kind:'rice',poly:FIELDS[0]},{kind:'stubble',poly:FIELDS[0],between:[5.7,7.2]},{kind:'stubble',poly:FIELDS[0],between:[10.7,13.4]},
    {kind:'rice',poly:FIELDS[1]},{kind:'stubble',poly:FIELDS[1],between:[6.9,9.7]},{kind:'rice',poly:FIELDS[2]},{kind:'stubble',poly:FIELDS[2],between:[5.7,7.6]},{kind:'stubble',poly:FIELDS[2],between:[-1,2.6]},
    {kind:'stubble',poly:PLOT},{kind:'rice',poly:GARDEN.map(([x,y])=>[lerp(68.4,x,.72),lerp(45.6,y,.72)]),high:.62,patch:.45},{kind:'reed',poly:[[20,110.8],[27,109.2],[33,108.6],[38,108.6],[43,108.4],[49,107.8],[50,113],[36,116],[20,117]],patch:.1},{kind:'reed',poly:[[88.6,85.8],[91.4,85.4],[91.8,87.4],[89.2,88.4]],patch:.5},{kind:'reed',poly:[[10.4,95.4],[14.6,96.6],[15.0,100.4],[12.6,102.2],[11.4,99.4]],patch:.5},{kind:'reed',poly:[[3.6,97.4],[5.2,97.4],[6.2,100.6],[4.6,102.2],[3,100.6]],patch:.5}];
  const faint=Object.fromEntries(land.trails.filter(l=>FAINT.includes(l.name)).map(l=>[l.name,l])),old=land.trails.filter(l=>!FAINT.includes(l.name)),worn=(x,y)=>old.some(l=>nearest(l,x,y).d<.62);
  return {
    land,play:[4,4,90,108],seed:707,crags,bodies:()=>[...bodies(),...cores().map(b=>({...b,fixed:true}))],props,discharge:2.6,aimed:['site-7-patrol-2-4','site-7-patrol-3-0'],
    environment:{cameraBounds:[1,1,93,106],title:'돌당골',climate:'village',tileset:'yeonmok'},
    paint:(x,y,m,{slope,wet,n,way})=>{
      if(Math.hypot(x-7.5,(y-47.6)*.72)<1.75+n*1.5||Math.hypot((x-5.5)*.6,y-45.4)<.7+n*.5)return 'path'; // many small feet
      if(within([[53,51.4],[63.2,52.8],[63.2,55.2],[53,53.9]],x,y)>-.2||within([[48.6,89.6],[57.4,90.4],[57.4,92.4],[48.6,91.5]],x,y)>-.2)return 'path';
      const fine=(fbm(x*.8,y*.8,2,661)-.5)*2,sunk=(land.at(x+1.2,y)+land.at(x-1.2,y)+land.at(x,y+1.2)+land.at(x,y-1.2))/4-land.at(x,y);
      // Rock shows where it is steep and stands out; earth keeps to the joints and the hollows, grass comes in along them.
      const show=(b,edge)=>{const v=b+fine*.34+(slope-14)*.010-sunk*.5;return v>edge?'rock':v>edge-.13?'dirt':null;};
      if(pit(x,y)>-3.4&&land.at(x,y)<PIT_FLOOR+4.2){const v=show(smooth(pit(x,y),-3,1.5),.5);if(v)return v;}
      if(Math.hypot(x-90.2,y-36.8)<3.2)return 'rock';
      if(within(GARDEN,x,y)<=-.4&&within(GARDEN,x,y)>-3&&x>64)return 'grass';
      if(nearest(ditch,x,y).d<2.8&&m==='rock')return 'grass';
      if(Math.hypot(x-SPRING[0],y-SPRING[1])<2.4+n*2)return 'dirt';
      if(Math.max(within(PLOT,x,y),within(GARDEN,x,y))>-.4)return 'dirt';
      if(bareAt(x,y)>.12){const v=show(bareAt(x,y),.56);if(v)return v;}
      if(Math.hypot(x-23.6,(y-6.6)*.6)<2.6)return 'rock';
      if(Math.hypot(x-64.6,y-9.8)<7&&land.at(x,y)<13)return m==='path'?'dirt':'rock';
      if(m==='path'&&FAINT.some(k=>nearest(faint[k],x,y).d<.62)&&!worn(x,y))return n>.12?'grass':'dirt';
      if(m==='path'||m==='rock')return m;
      if(tilled(x,y)>.2&&slope<30)return 'dirt';
      return m;
    },
    // A worked valley. The terraces, yards and quarry lie open, as people have kept them. Round them the village wood: oaks cut
    // for the stove and sprung again close behind the houses, pines on the thin heights, alders down the stream.
    wood:(()=>{
      const open=(x,y)=>tilled(x,y)>-.9||pit(x,y)>-.8||LIDS.some(([a,b,r])=>Math.hypot(x-a,y-b)<r*1.1+.4),homes=(x,y)=>Math.max(...[[34,84],[80,62],[46,31],[84,62],[36,87]].map(([a,b])=>1-smooth(Math.hypot(x-a,y-b),5,9)));
      return {seed:7,again:()=>2,
        trees:(x,y,{slope,stand,wet})=>{
          if(open(x,y))return 0;const b=bareAt(x,y);if(b>.4)return .13*(1-b);
          // On the banks between two fields only what nobody has got round to cutting.
          const bank=smooth(-tilled(x,y),1.2,4.6),among=y>97&&x>58?.72:1,drained=y>103&&x>20&&x<52?.35:1;
          return Math.min(1,(.46+.62*smooth(stand,.36,.54))*(.20+.80*bank)*among*drained*(1-.66*homes(x,y))*(1+.2*smooth(slope,14,30)));
        },
        kind:(x,y,{level,brow,wet,damp},u,age)=>{
          const stream=smooth(6-wet,0,4),h=homes(x,y),near=1-smooth(-tilled(x,y),2,11);
          if(h>.3)return eco.pick({'act1-zelkova':age==='old'?1:.1,persimmon_tree:age==='old'?0:.8,...eco.oaks(.7)},u);
          return eco.pick({'act1-alder':1.6*stream,...eco.oaks(.55+.75*near+.4*smooth(damp,.5,.64)),...eco.hornbeams(.14),...eco.pines(.55+.9*smooth(level,14,21)+.5*smooth(brow,.1,.9)),'act3-maple-red':.06},u);
        },
        size:(asset,{brow})=>(/oak/.test(asset)?.84:.98)*(1-.14*smooth(brow,.5,1.6)),foot:eco.roots(.9),reach:{'act3-maple-red':.7,persimmon_tree:.6},
        stones:eco.stones({base:.05,bare:bareAt,none:open}),
        under:eco.floor({fern:.38,sasa:.40,grass:.30,seed:7,none:open,open:(x,y)=>1-.5*homes(x,y)}),
      };})(),
    fences:[],hydrology:{},
    scene:()=>({woodland:true,bare:1,water:{shallow:[.040,.044,.034],deep:[.010,.020,.019],open:.8},crops,
      walls:[...EDGES.flatMap(line=>bankFacing(land,line)),...FIELDS.flatMap(poly=>fieldFacing(land,poly)).filter(w=>w[0]<81.6||w[1]<72)],
      sculpts:{'deoksu-house':'hut_v2','deoksu-shop':'shed_v1','neighbour-house':'hut_v1','wol-house':'hut_v4','chil-house':'hut_v3','ridge-house':'hut_v2','east-house':'hut_v3','middle-shed':'shed_v2','east-shed':'shed_v1'}}),
    restSpot:l=>l.id==='rest-act1-07'?{...l,name:'북문 쉼터',note:'돌당골로 넘어가는 고개 바로 아래. 고개 위로 당바위와 붉은 나무 끝이 보인다.',rect:{x:-16.4,y:73.6,width:14.6,height:14.4}}:l,
    story:()=>({spots:spots(),campaign:{schemaVersion:1,stage:7,mapId:'act1-07-cte3',anchors:ANCHORS,
      placements:Object.fromEntries(['p-archer','p-mage','p-knight','resident-1','resident-2','resident-3','resident-marker-1','resident-marker-2','resident-marker-3'].map(k=>[k,k])),
      actorSites:{...FOES,'resident-1':{kind:'npc',role:'rescue',site:at('resident-1'),body:'folk-deoksu',look:[33,96]},'resident-2':{kind:'npc',role:'rescue',site:at('resident-2'),body:'folk-woli',look:[84,59]},'resident-3':{kind:'npc',role:'rescue',site:at('resident-3'),body:'folk-chilbok',look:[44,40]}},
      spawnSites:WAVES,behaviors:BEHAVIORS,triggerRadii:{},convoy:[],
      voices:{'straw-wakes':{after:'woke-straw'}},
      guards:{'resident-1':['site-7-patrol-0-1','site-7-patrol-0-3'],'resident-2':['site-7-patrol-3-1','site-7-patrol-3-2'],'resident-3':['eco-upper-house-lintel','site-7-patrol-2-2']},
      crossingMarkers:{'site-stairs-0':{bridge:'middle-bridge',reverse:false},'site-down-0':{bridge:'middle-bridge',reverse:true},'site-stairs-1':{bridge:'north-bridge',reverse:true},'site-down-1':{bridge:'north-bridge',reverse:false}},
      rest:{type:'rest',locationId:'rest-act1-07',center:[-9,80.8],heading:[.48,-.877],
        sockets:{campfire:[-9,80.8],journal:[-11.3,79.4],practice:[-10.97,77.95],departure:[-5.16,79.82]},arrival:{stand:[-10.6,82.0],toward:[10,50]},
        camera:{eye:[-12.4,87.0,13.3],target:[-8.6,80.0,11.0],fov:52,portrait:{eye:[-14.7,91.2,15.4],target:[-8.6,80,10.8],fov:57}},
        departure:{route:[[-10.02,79.4],[-7.4,78.0],[-3,78.8],[4,78.9],[12,78]]}}}}),
  };
}
