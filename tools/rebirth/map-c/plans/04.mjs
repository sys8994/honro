// 1막 4장 · 문 밖에 남은 사람들. One granite ridge lies across the mouth of the valley
// and falls to pieces from the middle outwards. The village took the crack in it for
// its north gate. West of it a creek has gone dry; east of it rain sinks into a river
// of stones, comes out below as a spring, once watered a few fields, and leaves the
// valley through the trees that were planted to hide the village from the road.
import * as eco from '../ecology.mjs';
import {createLand,curve,fbm,nearest,smooth,lerp,within} from '../land.mjs';
import {band} from '../crag.mjs';
import {bankFacing,fieldFacing} from '../fields.mjs';
import {erode,dome,corestones,shelter} from '../../../../topview/editable/cte/landform/relief.mjs';
import {fencePath} from '../../../../topview/src/cte/boundaries.mjs';
import {pineKind} from '../wood.mjs';
import {stacks,blockwork} from '../../../../topview/editable/cte/landform/landform.mjs';

const grid={cellMeters:.8,cell:.8,width:138,height:142,origin:[0,0]};
// Stones, a trickle, three pools left at the bends.
const CREEK=[[4.6,-6,19.4,.6,3.4],[7.6,-1.6,17.8,.7,3.2],[9.4,1.8,16.3,.8,2.8],[10.8,4.6,14.8,1.2,2.4],[11.4,6.6,9.7,2.3,2.4],[12.2,9.6,9.55,2.5,3],[13.4,13.6,9.35,2.0,3],[14.9,18,8.5,2.1,3],[18,26,7.0,2.3,3],[23,33,5.6,2.5,3],[29,39.4,4.9,2.6,3],[33.2,45.4,4.45,2.8,3],[34.4,51.6,4.1,2.8,3],[31.6,58.4,3.7,2.8,3],[30.8,65.2,3.2,2.9,3.2],[34.6,72.2,2.75,3.1,3.4],[36.6,79,2.4,3,3.4],[34.4,87,2.0,3,3.4],[29.6,96,1.6,3.2,3.6],[26,106,1.2,3.4,4],[24,119,.8,3.6,4]];
// The water of the stones: [x, y, level, half width, reach of the banks]. Level reaches, and a step down between them.
const BROOK=[[95.0,46.8,15.2,1.4,2.0],[96.0,48.6,15.2,.9,2.0],[96.2,50.8,15.2,.6,1.8],[96.5,52.2,14.4,.6,1.7],[98.6,54.4,14.4,.6,1.7],[98.2,57.4,14.4,.6,1.7],[99.0,60.0,14.4,.6,1.7],[99.0,61.3,13.2,.6,1.7],[97.4,63.8,13.2,.6,1.7],[98.0,66.6,13.2,.6,1.7],[97.6,68.0,11.9,.6,1.7],[95.6,70.2,11.9,.6,1.8],[95.4,72.4,11.9,.6,1.8],[95.0,73.6,10.6,.6,1.8],[93.2,75.4,10.6,.7,1.8],[91.0,75.6,10.6,.7,1.8],
  [89.7,75.7,8.9,.9,2.2],[87.4,77.4,8.9,1.2,2.4],[85.4,79.8,8.9,.9,2.2],[83.2,80.2,8.9,.7,2.0],[81.8,80.3,7.7,.7,2.0],[79.6,82.4,7.7,.7,2.0],[76.8,83.0,7.7,.7,2.0],[75.4,83.2,6.7,.7,2.0],[73.6,85.4,6.7,.9,2.0],[70.4,85.8,6.7,.7,2.0],[69.0,86.0,5.6,.7,2.0],[66.4,87.8,5.6,.8,2.0],[62.8,87.6,5.6,.7,2.0],[61.4,87.7,4.2,.8,2.2],[57.4,89.2,4.2,1.0,2.4],[52.6,88.5,4.2,1.4,2.4],[48.2,88.0,4.2,.9,2.2],[45.6,88.2,4.2,.7,2.0],[44.2,88.4,3.0,.7,2.0],[41.8,90.4,3.0,.8,2.0],[38.4,90.8,3.0,.7,2.0],[37.0,91.0,2.1,.8,2.0],[33.4,92.6,2.1,1.0,2.0],[31.4,95.0,1.6,1.4,3]];
// Fields nobody has worked for years.
const FIELD=[[83.4,56.6],[88.6,53.2],[94.6,53.4],[97.2,58.4],[96.4,66.4],[93.2,70.6],[88.6,74.6],[83.6,73.6],[80.9,66.4],[80.9,60.8]];
// The kitchen plot below the house by the water.
const GARDEN=[[100.2,90.6],[104.0,90.0],[107.2,90.6],[107.6,94.4],[103.4,95.8],[100.4,94.6]];
// Rain that people never led anywhere: [x, y, depth, half width].
const RILLS=[
  [[84.6,61.4,.5,.5],[81.8,61.6,.7,.5],[77.6,60.9,.9,.5],[75.6,61.7,1.1,.5],[73.6,61.2,1.0,.6],[72.2,60.4,.6,.6]], // out of the fields, over the road and off the shelf
  [[19.8,54.6,.3,.4],[21.8,55.8,.7,.6],[23.8,57.0,1.0,.9],[25.8,58.8,1.1,.7],[28.0,60.4,.8,.8]],                 // the west lane sheds into the creek
  [[90.6,25.6,.5,.6],[87.4,28.0,1.0,.7],[84.4,30.6,1.2,.7],[81.6,33.4,1.0,.7],[79.4,36.0,.6,.7]],                 // between the poles and the stones
];
// A tongue of the river of stones that left it for the west.
const TONGUE=[[99.4,31.6,1.8],[95.8,30.8,1.6],[92.0,30.8,1.4],[88.4,31.6,1.7],[85.4,33.2,1.3],[83.4,34.8,.8]];
const RIVER=[[103.4,21.5,3.0],[102.2,28.5,4.0],[100.4,35.5,4.4],[97.6,41.8,3.6],[95.6,45.6,1.8]];
const ANCHORS={start:[49.0,51.6],'p-archer':[49.8,50.4],'p-mage':[48.0,52.0],gate:[52,30],objective:'gate',exit:[53.6,15],yard:[51.4,41],
  'npc-hwigyeom':[54.2,37.4],'npc-chunrye':[54.0,32.9],guardPost:[50.8,37.4],
  // Where they wait inside, the way out, and the fire they are brought to.
  'refuge-1':[52,27],'refuge-2':[51.7,37.6],'refuge-3':[50.0,47.6],'refuge-4':[47.2,55.4],'refuge-5':[46.8,62.6],'refuge-6':[51.4,67.6],'refuge-fire':[56.8,69.4],
  watch:[71.0,33.6],westVantage:[18.6,50.6],leftLane:[33.2,49.0],rightLane:[69.6,50.4],cartChoke:[45.2,57.8],creekMouth:[42.0,39.4],
  'siege-0':[21.8,31.6],'siege-1':[92,33],'siege-mid':[53.4,17],
  'trace-posts':[55.6,28.4],'trace-shoes':[41.0,64.8],'supply-fire':[56.8,69.4],'supply-jars':[64.2,41.6]};
const at=name=>{let v=ANCHORS[name];while(typeof v==='string')v=ANCHORS[v];return v;};
const foe=(kind,role,x,y,look,more)=>({site:[x,y],kind,role,level:4,...(look&&{look}),...more});
const FOES={
  // Up the creek bed, below the edge of the yard.
  'eco-west-gate-foreguard':foe('hound','E1',26.0,36.8,[42,39]),'foe-0':foe('mourner','E1',22.6,32.0,[42,39]),'foe-0-cluster':foe('mourner','E1',20.2,29.6,[42,39]),'foe-1':foe('shade','E1',17.0,24.6,[42,39],{level:5,elite:true}),
  // The lower bend, coming out by the road.
  'foe-3-cluster':foe('human','E3',30.6,63.6,[45,60]),'foe-4':foe('mourner','E3',31.4,66.8,[45,60]),'foe-4-cluster':foe('hound','E3',34.0,57.4,[45,60]),
  // Still far down the creek.
  'foe-2-cluster':foe('hound','E2',37.2,78.6,[33,66]),'foe-3':foe('hound','E2',35.4,81.0,[33,66]),'foe-1-cluster':foe('boar','E2',34.2,84.6,[33,66]),'foe-2':foe('boar','E2',36.4,86.0,[33,66]),
  // On the shelf, and in the trees above it.
  'eco-gate-east-lookout':foe('human','E4',84.8,50.4,[72,50]),'foe-5':foe('human','E4',87.0,46.4,[72,50]),'foe-5-cluster':foe('mourner','E4',86.4,54.4,[72,50]),
  // On the lip of the shelf, over the yard and the way out: they throw from up there, and stand with their toes in the air.
  'lip-a':foe('ghost','E6',74.0,36.2,[55,46]),'lip-b':foe('ghost','E6',77.0,39.4,[52,50]),'lip-c':foe('mourner','E6',79.6,42.8,[54,50]),
  // Below the fire, in the dip beside the road.
  'dip-a':foe('hound','E7',62.4,82.4,[56,72]),'dip-c':foe('boar','E7',65.6,83.4,[57,72]),
  'foe-6':foe('crow','E5',90.4,38.0,[60,40]),'foe-6-cluster':foe('crow','E5',92.6,41.6,[60,40]),
};
const WAVES={'siege-0/0':foe('hound','R1',21.8,31.6),'siege-0/1':foe('hound','R1',19.2,28.8),'siege-0/2':foe('boar','R1',16.4,23.6),
  // Neighbours. They come down the lane behind the others.
  'siege-mid/0':foe('human','R2',55.4,11.2,[52,30]),'siege-mid/1':foe('human','R2',53.8,9.4,[52,30]),'siege-mid/2':foe('mourner','R2',56.8,9.0,[52,30]),
  'siege-1/0':foe('crow','R3',94.0,31.4,[60,40]),'siege-1/1':foe('crow','R3',96.0,34.6,[60,40]),'siege-1/2':foe('crow','R3',92.0,28.6,[60,40]),'siege-1/3':foe('bat','R3',95.0,37.6,[60,40])};
// Eight who can still walk, two by two. They stand in the lane where the party
// can see them and set out a turn apart (topview/src/cte/refuge.mjs).
const FOLK={
  'refugee-1':['분이 어머니','folk-mother',50.9,25.6,1,2.6,0],'refugee-2':['분이','folk-child',52.6,24.9,1,2.6,.35,.68],
  'refugee-3':['물레집 할머니','folk-grandmother',51.3,21.8,2,2.1,0],'refugee-4':['물레집 딸','folk-daughter',53.1,21.0,2,2.1,.2],
  'refugee-5':['옹기장이 아버지','folk-grandfather',52.6,17.9,3,2.3,0],'refugee-6':['옹기장이','folk-father',54.4,17.2,3,2.3,.45],
  'refugee-7':['문지기 판돌','folk-hurt',53.6,14.2,4,2.2,.3],'refugee-8':['감나무집 댁','folk-aunt',55.3,13.6,4,2.2,0],
};
const REFUGE={gate:'gate',route:['refuge-1','refuge-2','refuge-3','refuge-4','refuge-5','refuge-6'],fire:'refuge-fire',
  people:Object.fromEntries(Object.entries(FOLK).map(([id,[,body,,,leave,pace,delay,scale]])=>[id,{body,leave,pace,delay,...(scale&&{scale})}]))};
const BEHAVIORS={'npc-hwigyeom':{mission:'defend',anchor:'guardPost',radius:12},
  ...Object.fromEntries(['lip-a','lip-b','lip-c'].map(id=>[id,{mission:'wait',trigger:'approach',anchor:'refuge-3',radius:7,after:'hunt'}])),
  ...Object.fromEntries(['dip-a','dip-c'].map(id=>[id,{mission:'wait',trigger:'approach',anchor:'refuge-6',radius:8,after:'hunt'}]))};
// The foot of the gate's platform, and what holds the road up above the creek.
const BANKS=[[[41.6,34.9],[45.4,35.3],[49.0,35.5]],[[55.0,35.5],[57.6,35.3],[60.2,35.0]],[[43.4,64.2],[43.6,68.4],[46.2,73.2]].reverse()];
// Level places for things that stand on a slope: [x, y, r].
// Trees that were planted across the valley, and those the sunken road has undercut.
const GROVE=[[58.6,93.6,1.3,1],[63.4,92.8,1.45,2],[67.2,94.6,1.2,3],[70.8,91.8,1.5,4],[75.4,90.8,1.35,5],[79.2,88.8,1.5,6],[83.4,87.0,1.3,7],[73.0,96.0,1.4,8],[66.2,75.8,1.3,9],[79.2,74.2,1.5,10],[82.4,73.0,1.2,11],[62.8,77.6,1.35,12],[87.6,87.8,1.4,13],[49.8,77.4,1.2,14],[48.0,81.4,1.35,15],[60.8,80.0,1.15,16],[45.2,84.6,1.3,17]];
const SEATS=[[56.4,55.2,1.9],[58.0,62.0,1.7],[70.4,78.0,1.2],[75.6,76.0,1.8],[13.0,81.6,2.2],[20.6,79.4,2.0],[24.0,75.6,1.6],[86.4,54.4,1.2],[62.4,82.4,1.6],[64.6,81.0,1.5],[65.6,83.4,1],[19.2,28.8,1.1],[16.4,23.6,1.1],[49.2,14.0,1.2],[34.2,84.6,1.0],[36.4,86.0,1.0],[56.8,69.4,1.6],[44.8,20.2,1.4],[67.2,9.0,1.2],[58.6,14.8,1.0],[100.4,88.2,1.2],[46.0,92.6,1.6],[43.5,53.4,2.2]];
// Cut before the houses emptied.
const PLOT=[[52.8,53.2],[56.6,51.6],[59.6,52.2],[59.8,57.2],[60.6,61.8],[59.0,65.2],[54.4,65.4],[51.8,62.4],[51.6,57.6]];
// The ditch that brought water round the yard to those steps, dry since summer.
const DITCH=[[58.6,45.2],[55.8,46.4],[54.2,48.4],[53.2,51.2],[51.3,54.2],[50.2,57.4],[50.0,61.6],[51.6,65.4]];
// What the dry creek keeps under its outer banks: [x, y, r].
const LEFT=[[36.0,51.6,1.9],[31.6,42.0,1.6]];
// Lines that few feet have used: grass has most of them back.
const FAINT=new Set(['crown','graves','graves-in','clay','high','house','brow','head','field','lower','fall']);
const PADS=[[11.4,71.4,8.5,2.7,6.0,.12],[96.6,81.8,10.6,4.4,3.4,.25],[93.2,44.6,16.3,1.2,1.0,0]];
const HOUSES=[[62.6,39.2,2.6],[66.6,57.6,2.7],[45.2,15.4,2.7],[63.2,17.0,2.7],[49.8,5.8,2.7],[62.0,6.8,2.7],[40.6,8.0,2.7],[69.8,10.4,2.7]];

export default function(){
  const land=createLand({grid,seed:404});
  const mass=[
    // The mountain behind, split by the lane that goes in.
    [0,-4,21],[20,-4,16.5],[34,-2,20],[46,-2,18.4],[66,-2,18],[80,-2,23],[96,-2,26],[110,-2,27],[51,-2,17.0],[60.6,-2,16.4],
    [49.6,6,14.9],[62,7,15.0],[40.6,8,16.2],[69.8,10.4,16.4],[42,15,13.4],[66,16,13.4],[47,21,11.8],[58,21,12.0],[34.6,14,19.0],[36,24,14.8],[28,18,16.0],[27,8,16.8],[6,10,13.6],[22,24,10.8],
    [72,20,18.4],[84,16,18.6],[78,9,17.4],[98,16,23.5],[110,18,25],[72,8,19.6],[88,6,24],
    // The shelf.
    [68,30.4,16.4],[76,33,16.3],[84,34,17.0],[96,35,19.4],[110,38,21.6],[80,45,14.8],[90,47,16.6],[103,50,18.6],[80.4,57,12.7],[90,60,13.8],[105,64,15.4],[75.6,66.4,10.4],[87,73,11.4],[100,79,12.4],[110,86,12.8],
    // The platform, the yard and the hollow under the shelf.
    [44,33.6,9.5],[60,33.4,9.5],[46,38,8.7],[58,38,8.8],[51,43,8.55],[44.6,45,8.4],[58,45,8.5],[64,39.6,8.7],[66,47.6,8.4],[51,50,8.0],[60,54,7.5],[66,57.6,7.2],[53,59,6.9],[58,64,6.5],
    [44.4,51,7.9],[43.6,58,6.7],[43.4,66,5.7],[52,72,5.5],[60,73.4,6.5],[51,80,4.9],[59,82,5.7],[52,90,4.5],[61,92,5.2],[45,83,4.4],[44.6,92,3.9],[70,84,7.6],[81,91,8.8],[96,95,10],[110,104,10.8],
    // Across the creek.
    [6,28,13.4],[0,18,16.4],[10,40,11.6],[0,44,14.4],[20,47,9.4],[12,55,11.8],[0,60,13.4],[21.6,58,8.0],[11,68,10.2],[22.6,69,6.6],[0,76,11.6],[14,82,8.2],[25,84,4.8],[0,95,9.4],[16,98,6.6],[18,111,5.2],[0,114,8.8],
    // The way they came up.
    [46,100,4.0],[58,99,4.7],[52,107,3.8],[43,108,3.2],[66,104,5.4],[78,108,6.8],[52,114,3.5],[36,104,3.0],
  ];
  const ways={
    road:[[57,-3,13.8,1.5],[55.4,8,12.2,1.5],[53,17,10.9,1.6],[52,25,9.8,1.7],[52,30.6,9.5,1.9],[51.8,36.4,8.8,2.2],[52.4,42.2,8.55,1.7],[50.6,48.2,8.1,1.7],[47.3,54.6,7.35,1.8],[46.4,61,6.5,1.8],[47.6,67.6,5.8,1.8],[51.4,72.8,5.3,1.7],[55.4,77.4,5.0,1.5],[56.0,82.0,4.85,1.5],[53.6,85.8,4.7,1.5],[52.0,91.4,4.7,1.5],[50.8,95,4.4,1.7],[51.6,99.8,4.15,1.9],[51.2,107,3.8,1.8],[50,116,3.5,1.8]],
    // Carts that came up to the gate went round here to go down again.
    turn:[[51.6,38.4,8.7,1.2],[48.7,41.4,8.5,1.1],[47.7,45.0,8.35,1.1],[48.5,49.4,7.95,1.2],[47.5,53.8,7.45,1.3]],
    shelf:[[47.6,67.6,5.8,1.0],[53.0,70.8,6.0,1.0],[58.4,73.8,6.7,1.0],[64.0,74.6,7.7,1.0],[69.8,70.6,9.3,1.0],[72.6,68.4,10.0,1.0],[78.4,64.2,11.5,.8],[79.2,60.6,12.0,.7],[80.6,57.0,12.6,.8],[78.8,51.2,13.7,.9],[81.2,45.2,14.8,1.2],[77.4,38.8,15.9,1.4],[71.2,33.8,16.3,1.7]],
    // Beyond the end of the shelf, between two stones, to where the poles stand.
    rite:[[72.6,32.4,16.35,1.1],[75.4,30.8,17.0,.9],[77.6,28.4,18.2,.9],[78.8,25.6,17.9,1.0],[79.4,22.4,17.6,1.4]],
    slip:[[79.8,51.4,13.7,1.2],[74.6,51.6,11.5,1.3],[68.6,49.8,8.9,1.4],[62,46.6,8.5,1.5],[56,43.4,8.55,1.6]],
    climb:[[27.6,38.4,5.2,1.3],[32.6,37.6,6.6,1.2],[37.6,37.8,8.0,1.2],[42.6,39.4,8.6,1.4],[48,41.4,8.55,1.6]],
    bend:[[32.6,58.2,4.0,1.3],[36.6,58.8,5.1,1.2],[41.2,59.2,6.1,1.3],[46.4,60.4,6.55,1.5]],
    ford:[[47.6,67.6,5.8,1.1],[42.4,70.8,4.5,1.1],[36.4,72.6,3.1,1.2],[30.2,73.0,4.2,1.1],[24.6,71.4,5.9,1.1]],
    // Behind the houses, and up onto the back of the ridge on either side of the gate.
    'back-west':[[54.4,12.4,11.7,1.0],[50.4,11.0,12.8,1.0],[45.4,10.6,14.6,1.0],[40.6,12.8,16.0,1.0],[37.6,17.2,17.1,1.0],[34.2,22.0,18.2,1.3]],
    'back-east':[[54.8,10.8,11.9,1.0],[58.6,11.6,13.2,1.0],[63.4,11.6,14.7,1.0],[67.4,14.0,15.9,1.0],[70.6,17.6,17.3,1.0],[73.0,21.4,18.0,1.1],[76.0,25.6,18.1,1.0],[78.4,26.6,18.1,.9]],
    brow:[[73.0,21.4,18.0,1.0],[68.6,20.8,17.9,1.3]],
    // Down the end of the ridge into the head of the creek, where the fall was.
    head:[[34.2,22.0,18.2,1.1],[29.6,18.8,17.2,1.0],[26.6,14.0,15.8,1.0],[23.2,10.6,14.2,1.0],[19.6,12.0,12.5,1.0],[17.6,15.8,10.7,1.0],[15.2,18.2,8.8,1.1],[13.4,15.0,9.6,1.1],[10.2,14.9,10.2,1.2]],
    // A scramble from under the brow to the lip the water fell from.
    fall:[[10.4,14.6,10.2,.9],[10.3,13.0,10.3,.8],[8.9,11.2,11.3,.8],[7.0,9.6,12.6,.8],[6.7,7.9,13.4,.8],[6.6,6.4,13.9,1.0]],
    // The west side: over the spurs to two graves, and down to the potter's kiln.
    graves:[[15.2,18.2,8.8,1.0],[13.2,23.6,10.6,1.0],[11.4,30.2,12.4,1.0],[11.0,37.0,12.6,1.0],[14.4,42.0,11.6,1.0],[15.7,46.0,11.7,1.0],[14.6,50.0,12.2,1.0],[11.2,52.0,12.8,1.2]],
    'graves-in':[[19.0,45.6,9.0,1.0],[16.4,43.0,10.2,.9],[13.2,42.6,11.6,1.0]],
    kiln:[[11.2,52.0,12.8,1.1],[8.8,58.0,12.2,1.0],[10.6,62.4,11.4,1.0],[15.8,66.0,9.8,1.0],[17.8,71.6,8.5,1.0],[16.2,78.0,7.7,1.5],[21.0,75.2,6.8,1.1],[24.6,71.4,5.9,1.1]],
    clay:[[16.2,78.0,7.7,1.1],[19.8,83.0,6.1,1.0],[25.4,86.6,4.2,1.0],[32.0,86.4,2.2,1.1]],
    // The east side: along the ridge, down beside the river of stones to where the water comes out.
    high:[[80.4,22.4,17.6,1.1],[85.6,19.0,18.6,1.0],[91.4,18.8,20.3,1.0],[96.6,21.6,21.2,1.5],[96.6,28.2,20.4,1.0],[95.0,35.0,18.9,1.0],[92.4,41.0,17.2,1.0],[92.2,46.4,16.1,1.3]],
    // Up behind the eastern dome and out onto its bare crown.
    crown:[[91.4,18.8,20.3,1.0],[88.4,15.0,22.3,1.0],[88.8,11.0,24.2,1.0],[92.6,8.8,26.2,1.0],[97.4,10.2,28.0,1.0],[102.8,11.8,28.4,1.3]],
    field:[[92.2,46.4,16.2,1.0],[91.4,52.0,15.6,1.0],[88.6,57.6,13.5,1.0],[84.6,59.6,12.8,1.0],[80.6,57.2,12.6,1.1]],
    lower:[[84.6,59.6,12.8,1.0],[86.6,65.6,11.6,1.0],[85.0,71.6,10.2,1.0],[82.0,76.4,9.4,1.0],[76.0,79.8,8.2,1.0],[69.8,82.2,7.1,1.1],[64.0,84.8,6.2,1.2],[59.6,84.4,5.4,1.2],[55.6,83.0,4.8,1.2]],
    // Somebody lived on the far side of the water.
    house:[[82.0,76.4,9.4,1.0],[86.8,78.0,8.62,1.1],[90.2,81.8,9.9,1.0],[93.0,86.2,10.4,1.0],[97.6,86.6,10.6,1.3],[102.4,83.6,11.0,1.0],[102.6,78.4,12.0,1.0],[101.8,68.6,13.6,1.0],[102.2,58.6,15.2,1.0],[102.0,53.0,15.9,1.0],[100.2,49.4,16.1,1.0],[95.8,49.9,14.95,1.0],[92.0,49.6,15.9,1.0]],
    west:[[24.6,71.4,5.9,1.1],[19.8,63.6,8.4,1.1],[18.2,54,9.8,1.2],[19.0,45.6,9.0,1.1],[22.8,39.6,7.0,1.1],[27.6,38.4,5.2,1.2]],
  };
  land.plate([...mass,...Object.values(ways).flatMap(l=>l.filter((_,i)=>i%2===0||l.length<6).map(p=>p.slice(0,3)))]);
  // The water has a valley of its own.
  const brook=curve(BROOK,.7),river=curve(RIVER,.8);
  land.set((x,y,z)=>{const q=nearest(brook,x,y);return q.d>11?z:lerp(q.row[2]+.6+Math.max(0,q.d-q.row[3])*.2,z,smooth(q.d,2.2,9));});
  for(const [name,line] of Object.entries(ways))land.way(line,{name,cart:name==='road'||name==='turn',quiet:FAINT.has(name)});
  // Heading east the north side stands higher, heading south the east side.
  land.wall([[17,27.0],[24,28.2],[31,29.0],[38.4,30.2]],{lift:5.4,soft:1.1,reach:5});
  land.wall(BANKS[0],{lift:.9,soft:.45,reach:2.2,ragged:.4,clear:1.4});
  land.wall(BANKS[1],{lift:.9,soft:.45,reach:2.2,ragged:.4,clear:1.4});
  land.wall([[41.6,42.6],[41.0,47.2],[40.2,51.6],[39.8,55.2]],{lift:2.9,soft:.8,reach:3});
  land.wall([[43.4,64.2],[43.6,68.4],[46.2,73.2]],{lift:1.2,soft:.45,reach:2.2,ragged:.4,clear:1.4});
  land.wall([[64.6,32.0],[66.6,37.2],[70.6,42.2],[74.4,46.8]],{lift:6.0,soft:1.0,reach:5});
  land.wall([[74.6,55.6],[73.2,61.0],[68.6,65.6],[62.6,67.4]],{lift:4.4,soft:1.1,reach:4.5});
  land.wall([[14.4,42.0],[13.4,49],[14.0,57],[13.0,64]].reverse(),{lift:3.0,soft:1.2,reach:4});
  land.weather({swell:.7,rib:1.0,bed:.9,hold:12,mask:(x,y)=>x>41&&x<70&&y>31&&y<74?.22:1});
  // Rain has worked on everything people do not use.
  const core=(x,y)=>smooth(Math.max(40.5-x,x-75,31-y,y-76),0,6),lived=(x,y)=>Math.min(1,...HOUSES.map(([a,b,c])=>smooth(Math.hypot(x-a,y-b),c+1,c+5)));
  erode(land.z,land,{seed:414,deep:4.6,force:1.9,spread:.8,least:5,steps:40,keep:(k,x,y)=>core(x,y)*lived(x,y)*smooth(land.trail[k],.6,4.6)*(1-smooth(within(FIELD,x,y),-2,1))*smooth(nearest(brook,x,y).d,3,8)});
  land.terraces(PLOT,{rise:.62,lip:.3,wander:.8,tilt:.05});
  land.terraces(FIELD,{rise:1.5,lip:.34,wander:1.3,tilt:.05});
  // The ridge itself: backs of bare stone, sheet over sheet.
  const backs=[dome({at:[33.0,23.6],r:[11.5,7.4],yaw:8,rise:3.4,sheets:3,lift:1.5,seed:41,keep:.9}),dome({at:[70.6,22.6],r:[10.5,6.6],yaw:-6,rise:3.0,sheets:3,lift:1.4,seed:43,keep:.9}),dome({at:[97.4,15.4],r:[12.5,8.4],yaw:12,rise:4.2,sheets:4,lift:1.5,seed:47,keep:.9}),
    dome({at:[14.2,2.6],r:[5.6,4.0],yaw:-14,rise:2.2,sheets:3,lift:.8,seed:53,keep:.9}),
    dome({at:[1.4,10.0],r:[4.2,2.8],yaw:24,rise:1.3,sheets:3,lift:.55,seed:61,keep:.9}),dome({at:[58.0,41.2],r:[2.9,1.7],yaw:30,rise:.75,sheets:2,lift:.4,seed:67,keep:.4})];
  const bare=(x,y)=>Math.max(...backs.map(d=>d.bare(x,y)))*lived(x,y);
  land.set((x,y,z)=>{const way=land.at(x,y,land.trail),k=lived(x,y);return k<=0?z:lerp(z,backs.reduce((v,d)=>d(x,y,v,{way}),z),k);});
  // It has cracked along its joints, and block after block has let go of its south face.
  const was=Float64Array.from(land.z),lies=(x,y)=>land.at(x,y,was),leans=(x,y)=>Math.hypot(lies(x+1.6,y)-lies(x-1.6,y),lies(x,y+1.6)-lies(x,y-1.6))/3.2;
  const block=blockwork(lies,{size:[4.6,3.4],yaw:7,skew:16,rise:2.3,dip:[.05,-.03],settle:.45,cleft:2.0,master:.34,merge:.34,seed:57,where:(x,y)=>Math.max(1-smooth(Math.hypot((x-32)/13,(y-27)/7.5),.8,1.05),1-smooth(Math.hypot((x-68)/11.5,(y-27)/6.5),.8,1.05),.8*(1-smooth(Math.hypot((x-97)/14,(y-13)/9),.8,1.05)))*smooth(leans(x,y),.5,.85)*smooth(land.at(x,y,land.trail),1.4,3)*lived(x,y)});
  land.set(block);
  // The face over the yard has gone the same way, in smaller pieces.
  const face=curve([[64.4,32.2],[66.8,37.4],[70.6,42.2],[74.8,47.0]],.6);
  land.set(blockwork(lies,{size:[2.9,2.0],yaw:48,skew:15,rise:1.35,dip:[.04,.03],settle:.4,cleft:1.1,master:.3,merge:.3,seed:59,where:(x,y)=>(1-smooth(nearest(face,x,y).d,2.8,4.2))*smooth(leans(x,y),.45,.8)*smooth(land.at(x,y,land.trail),1.4,3)*lived(x,y)}));
  // The bed of the river of stones lies a little lower than the grass beside it.
  const tongue=curve(TONGUE,.8);
  land.set((x,y,z)=>{const q=nearest(tongue,x,y),w=q.row[2]+(fbm(x*.3,y*.3,2,46)-.5)*2;return z-.55*(1-smooth(q.d,w-1.0,w+.6))*smooth(land.at(x,y,land.trail),1,2.4);});
  land.set((x,y,z)=>{const q=nearest(river,x,y),w=q.row[2]+(fbm(x*.3,y*.3,2,44)-.5)*2.4;return z-.7*(1-smooth(q.d,w-1.2,w+.6))*smooth(land.at(x,y,land.trail),1,2.4);});
  land.wall([[8.0,19.6],[7.0,15.4],[8.0,11.0]],{lift:5.4,soft:.6,reach:4,ragged:.6,clear:1.8});
  land.clearing(9.9,15.0,10.2,2.6,{firm:.85}).clearing(34.0,22.4,18.2,2.2).clearing(68.4,20.8,17.9,2.0).clearing(96.8,21.8,21.2,2.6,{firm:.7}).clearing(8.6,50.6,12.8,4.6,{firm:.8}).clearing(16.2,78.0,7.7,4.4,{firm:.8}).clearing(96.6,82.8,10.6,5.6,{firm:.9}).clearing(11.4,71.6,8.5,5.6,{firm:.94}).clearing(71.6,79.4,7.7,4.2,{firm:.8}).clearing(91.8,47.0,16.0,2.4);
  land.clearing(51.6,41.0,8.6,6.8,{firm:.5}).clearing(52,31.4,9.5,3.2,{firm:.7}).clearing(71.0,33.6,16.3,2.8).clearing(79.6,21.6,17.55,4.2,{firm:.45}).clearing(56.8,69.2,6.35,4.0,{firm:.75}).clearing(49,51.4,7.75,2.8).clearing(52.4,99.6,4.2,5.6,{firm:.3}).clearing(18.4,51.4,9.7,2.8).clearing(53.4,17.4,10.9,2.6);
  land.tread();
  for(const [x,y,r] of HOUSES)land.shelf(x,y,r);
  // A bank of earth holds the two graves from behind, open to the south.
  land.set((x,y,z)=>{const u=x-7.4,v=y-49.6,q=Math.hypot(u,v),n=(fbm(x*.5,y*.5,2,77)-.5)*.5;return z+(1.0+n)*Math.exp(-(((q-5.5-n*.5)/.9)**2))*smooth(-v,-.8,2.4)*smooth(land.at(x,y,land.trail),.8,2);});
  for(const rows of RILLS){
    const line=curve(rows,.6);
    land.set((x,y,z)=>{const q=nearest(line,x,y),n=(fbm(x*.45,y*.45,2,87)-.5)*1.1,[,,deep,half]=q.row;return q.d>4?z:z-deep*(1-smooth(q.d+n,half,half+1.7))*smooth(Math.min(q.s,line.length-1-q.s)*.6,0,1.6)*smooth(land.at(x,y,land.trail),.7,1.9);});
  }
  // The shelf road was cut into the hill: its upper side is a bank.
  const side=curve([[78.2,65.4],[79.2,60.6],[80.6,57.0],[78.9,51.4]],.6);
  land.set((x,y,z)=>{
    const q=nearest(side,x,y),east=(q.dir[0]*(y-q.row[1])-q.dir[1]*(x-q.row[0]))>0?1:0,n=(fbm(x*.4,y*.4,2,89)-.5)*.9,others=nearest(land.trails.find(l=>l.name==='field'),x,y).d;
    return !east||q.d>6?z:z+(1.05+n*.5)*smooth(q.d+n,1.25,2.2)*(1-smooth(q.d,2.8,6))*smooth(Math.min(q.s,side.length-1-q.s)*.6,.3,2.4)*smooth(others,1,2.6);
  });
  // High water has gone round behind the slab bridge more than once, and left a bank to the south.
  land.set((x,y,z)=>z+1.2*Math.exp(-(((x-38.6)/5.2)**2)-(((y-98.0+(x-38)*.12)/1.7)**2)));
  land.gorge([[45.6,93.7,3.75,.5,1.5],[42.6,95.0,3.4,.7,1.7],[38.8,95.0,2.9,.8,1.7],[35.4,93.6,2.3,.8,1.6]],{rough:1.1});
  // Grass grows on what the wheels leave standing between the two tracks.
  land.set((x,y,z)=>z+.26*(1-smooth(Math.hypot((x-50.0)/1.2,(y-44.2)/2.4),.45,1.1)));
  const plot=GARDEN.reduce((t,p)=>t+land.at(...p)/GARDEN.length,0);
  land.level(GARDEN,(x,y)=>plot-(y-93)*.06+Math.sin((x*.35+y)*4.2)*.05,{soft:.8,ragged:.5});
  const ditch=curve(DITCH,.6);
  land.set((x,y,z)=>{const q=nearest(ditch,x,y),n=(fbm(x*.4,y*.4,2,79)-.5)*.5;return q.d>3?z:z+(.28*Math.exp(-(((q.d-1.8)/.6)**2))-.75*(1-smooth(q.d+n,.35,1.4)))*smooth(Math.min(q.s,ditch.length-1-q.s)*.6,.3,2.2)*smooth(Math.min(...land.trails.map(l=>{const w=nearest(l,x,y);return w.d-w.row[3];})),.15,1.2);});
  // Carts have worn the road down between its banks for longer than anybody remembers.
  const cut=curve(ways.road.slice(11,15),.75);
  land.set((x,y,z)=>{
    const q=nearest(cut,x,y),n=(fbm(x*.34,y*.34,3,51)-.5)*1.5,end=smooth(Math.min(q.s,cut.length-1-q.s)*.75,1.2,4.2),others=Math.min(...Object.entries(ways).filter(([k])=>k!=='road'&&k!=='turn').map(([k])=>nearest(land.trails.find(l=>l.name===k),x,y).d));
    return q.d>12?z:z+(2.35+n*.8)*end*smooth(q.d+n*.5,2.2,3.3)*(1-smooth(q.d,5.4,11))*smooth(y,73,76)*smooth(others,1.3,3.2)*Math.min(1,...land.flats.map(f=>smooth(Math.hypot(x-f[0],y-f[1])-f[3],.2,2.6)));
  });
  for(const [x,y,r] of SEATS)land.shelf(x,y,r);
  // The potter dug here for as long as the clay was good, and threw what he did not want beside it.
  land.set((x,y,z)=>{const n=(fbm(x*.5,y*.5,2,93)-.5)*.5,u=(x-8.0)/2.9,v=(y-84.6)/2.0,q=Math.hypot(u,v)+n;return z-1.9*(1-smooth(q,.66,1.06))*smooth(-v,-1.3,.5)+.95*(1-smooth(Math.hypot((x-5.4)/2.3,(y-80.4)/1.6)+n,.2,1.2));});
  // What needs more than a step to stand on: [x, y, height, half east, half south, turn].
  // Where the party rests before the gate, the verge lies nearer the level of the road, and still rolls.
  land.set((x,y,z)=>lerp(lerp(4.3-(y-93)*.018,z,.45)+(fbm(x*.36,y*.36,2,61)-.5)*.5,z,smooth(Math.hypot(Math.max(0,44.8-x,x-59.8),Math.max(0,94.6-y,y-106.6)),.1,4.2)));
  for(const [px,py,level,a,b,turn] of PADS)land.set((x,y,z)=>{const c=Math.cos(turn),s=Math.sin(turn),u=Math.abs((x-px)*c-(y-py)*s),v=Math.abs((x-px)*s+(y-py)*c);return lerp(level,z,smooth(Math.hypot(Math.max(0,u-a),Math.max(0,v-b)),.1,2.2));});
  land.stream(CREEK,{rough:1.3});
  land.stream(BROOK.map(([x,y,level,half,reach])=>[x,y,level-.33,half,reach]),{rough:.5,bowl:.1});
  const kept=LEFT.map(([x,y,r])=>[x,y,r,land.at(x,y)-.02]);
  for(const [px,py,r,level] of kept)land.set((x,y,z)=>{const q=Math.hypot(x-px,(y-py)*.72)/r;return q<1.15?Math.min(z,level-.34*(1-smooth(q,.35,1.15))+.02):z;});
  land.ease();
  land.bridge({id:'road-slab',start:[53.5,86.1],end:[52.3,91.1],width:2.3,z:4.72,style:'granite',ramp:1.6});
  const dry=Float64Array.from(land.z),creek=land.streams[0];
  for(let i=0,n=1;i<BROOK.length-1;){let j=i;while(BROOK[j+1]?.[2]===BROOK[i][2])j++;if(j>i){const m=(i+j)/2,a=BROOK[Math.floor(m)],b=BROOK[Math.ceil(m)];land.pool({id:'brook-'+n++,level:BROOK[i][2],at:[(a[0]+b[0])/2,(a[1]+b[1])/2],sill:BROOK[j].slice(0,2),on:1,span:18});}i=j+1;}
  land.pool({id:'fall-pool',level:9.98,at:[11.8,8.2],sill:[13.0,12.2],span:9});
  // A sill holds its water back across the bed, not across the hill beside it.
  land.set((x,y,z)=>{const q=nearest(y<20?creek:brook,x,y),d=q.d-q.row[3];return lerp(z,land.at(x,y,dry),smooth(d,2.4,4.4));});
  kept.forEach(([x,y,r,level],i)=>land.pond({id:'left-'+(i+1),level,at:[x,y],reach:r*1.35}));
  land.settle();

  const road=curve(ways.road,.75),rills=RILLS.map(l=>curve(l,.6)),flood=curve([[45.4,93.8],[42.6,95.0],[38.8,95.0],[35.4,93.6]],.6);
  // A dry wall runs as far as the ground lets it and stops for whoever walks through.
  const wall=(id,points,style)=>{
    const row={id,style,curve:true,points,surfaceId:'ground',gaps:[]},{points:p,sums,length}=fencePath(row),gaps=[];
    const sound=m=>{let i=1;while(i<p.length-1&&sums[i]<m)i++;const t=(m-sums[i-1])/(sums[i]-sums[i-1]),x=lerp(p[i-1][0],p[i][0],t),y=lerp(p[i-1][1],p[i][1],t);
      return land.degrees(x,y)<33&&[[.35,0],[-.35,0],[0,.35],[0,-.35]].every(([a,b])=>Math.abs(land.at(x+a,y+b)-land.at(x,y))<.24)&&land.at(x,y,land.wet)>1.2&&land.trails.every(l=>{const q=nearest(l,x,y);return q.d>q.row[3]*.7+.35;});};
    let from=null;for(let m=0;;m=Math.min(length,m+.15)){const ok=sound(m);if(!ok&&from===null)from=Math.max(0,m-.2);if(ok&&from!==null&&m-from>.9){gaps.push([+from.toFixed(2),+m.toFixed(2)]);from=null;}if(m>=length)break;}
    if(from!==null)gaps.push([+from.toFixed(2),length]);
    if(gaps.reduce((s,[a,b])=>s+b-a,0)>length-1.2){console.log('no wall',id);return [];}
    return [{...row,gaps}];
  };
  const crags=()=>[
    // 문바위: the two towers the village took its gate from.
    {id:'tower-west',form:'c04-te7',at:[42.0,28.0],half:[5.4,4.5,16],yaw:-6,lean:.03,step:1.2},
    {id:'tower-west-b',form:'c04-te5',at:[37.2,28.0],half:[2.9,2.6,6.4],yaw:14,lean:-.04,step:.85},
    {id:'tower-west-c',at:[45.2,31.8],half:[2.0,1.6,2.6],kind:'shelf',yaw:-30,lean:.06,step:.5},
    {id:'tower-east',form:'c04-te4',at:[62.2,27.4],half:[5.6,4.7,18.5],yaw:174,lean:.02,step:1.25},

    {id:'tower-east-c',at:[58.8,31.8],half:[1.8,1.5,3.8],yaw:36,lean:-.12,step:.7},
    ...band({id:'shelf-face',line:[[66.0,34.4],[68.8,39.6],[72.6,44.2]],every:4.6,half:[2.7,1.6,3.9],rise:-.12,step:.62}),
    ...band({id:'shelf-foot',line:[[75.2,57.0],[72.4,62.6],[67.0,66.4]],every:5.0,half:[2.6,1.5,3.0],rise:-.12,step:.6}),
    ...band({id:'creek-bank',line:[[40.4,44.6],[39.6,49.8],[39.2,54.0]],every:4.8,half:[2.0,1.2,2.0],rise:-.1,step:.5}).filter(c=>c.id!=='creek-bank-2'), // the pine has that brow
    ...band({id:'west-hill',line:[[14.0,43.0],[13.0,51.0],[13.4,59.4]],every:7.4,half:[2.8,1.7,2.8],rise:-.12,step:.6}),
    {id:'rite-a',at:[74.9,26.9],half:[1.7,1.2,2.7],yaw:52,lean:.06,rise:-.05,step:.5},{id:'rite-b',at:[81.0,28.6],half:[1.8,1.2,2.9],yaw:38,lean:-.06,rise:-.05,step:.5},
    {id:'yard-stone',at:[58.6,48.8],half:[1.7,1.3,1.4],kind:'shelf',yaw:24,lean:.04,step:.4},
  ];
  const props=()=>[
    // Before the gate: what was dragged up in the night, and light to see faces by.
    {id:'torch-west',asset:'pine-torch',x:48.2,y:34.0,rotation:0,scale:1.15},{id:'torch-east',asset:'pine-torch',x:55.8,y:34.0,rotation:0,scale:1.15},
    {id:'pale-creek-a',asset:'palisade',x:42.6,y:41.6,rotation:-1.36,scale:1},{id:'pale-creek-b',asset:'palisade',x:43.0,y:45.4,rotation:-1.62,scale:1},
    {id:'yard-cart',asset:'grain_cart',x:45.8,y:43.6,rotation:.5,scale:1},{id:'road-cart',asset:'grain_cart',x:43.8,y:61.8,rotation:1.3,scale:1},
    {id:'watchtower',asset:'lookout',x:44.6,y:48.6,rotation:.35,scale:1},
    {id:'yard-crate-a',asset:'cargo_crate',x:60.4,y:43.0,rotation:.3,scale:1},{id:'yard-crate-b',asset:'cargo_crate',x:61.3,y:43.5,rotation:1.0,scale:1},{id:'yard-sack-a',asset:'cargo_sack',x:47.4,y:38.2,rotation:.7,scale:1},{id:'yard-sack-b',asset:'cargo_sack',x:46.6,y:38.8,rotation:1.9,scale:1},
    // Houses by the gate, every eave hung with red thread.
    {id:'house-chunrye',asset:'hut',x:62.6,y:39.0,rotation:-.42,scale:1},{id:'house-hollow',asset:'hut',x:66.6,y:57.6,rotation:-.7,scale:.98},
    {id:'house-inner-a',asset:'hut',x:45.2,y:15.2,rotation:.42,scale:1},{id:'house-inner-b',asset:'hut',x:63.2,y:16.8,rotation:-.5,scale:1},
    {id:'house-inner-c',asset:'hut',x:49.8,y:5.8,rotation:.22,scale:1},{id:'house-inner-d',asset:'hut',x:62.0,y:6.8,rotation:-.34,scale:.98},{id:'house-inner-e',asset:'hut',x:40.6,y:8.0,rotation:.5,scale:1},{id:'house-inner-f',asset:'shed',x:69.8,y:10.4,rotation:-.6,scale:.92},
    {id:'wood-inner',asset:'firewood-stack',x:49.2,y:14.0,rotation:.2,scale:1},
    {id:'jars-chunrye',asset:'jar_stand',x:65.6,y:42.8,rotation:-.5,scale:1},{id:'wood-chunrye',asset:'firewood-stack',x:59.6,y:36.6,rotation:.1,scale:1.05},{id:'wash-hollow',asset:'wash_line',x:62.2,y:55.4,rotation:-.5,scale:1},
    // The fire down the road.
    {id:'refuge-deck',asset:'meal_deck',x:59.8,y:68.2,rotation:.2,scale:1},{id:'refuge-wood',asset:'firewood-stack',x:57.4,y:73.5,rotation:.35,scale:1},{id:'refuge-fire-stones',asset:'watch_fire',x:56.8,y:69.4,rotation:.3,scale:1.1},{id:'refuge-sack-a',asset:'cargo_sack',x:54.6,y:71.4,rotation:.4,scale:1},{id:'refuge-sack-b',asset:'cargo_basket',x:55.4,y:72.2,rotation:1.2,scale:1},{id:'refuge-jars',asset:'jar_stand',x:61.4,y:71.2,rotation:-.9,scale:.9},
    // The village's edge on the road.
    {id:'road-post-a',asset:'jangseung-watch',x:50.2,y:85.0,rotation:.1,scale:1.24},{id:'road-post-b',asset:'jangseung-worn',x:56.8,y:86.0,rotation:-.3,scale:1.2},{id:'road-cairn',asset:'seonang-cairn',x:70.4,y:78.0,rotation:.2,scale:1.5},{id:'road-cairn-b',asset:'seonang-cairn',x:77.6,y:78.0,rotation:1.4,scale:1.2,loose:true},{id:'grove-tree',asset:'act2-thick-tree',x:75.6,y:76.0,rotation:1.1,scale:.9},
    ...GROVE.map(([x,y,scale,seed],i)=>({id:'grove-pine-'+i,asset:i%3?'pine_a':'pine_b',x,y,rotation:seed*1.7%6.28,scale,slopeAdapt:true,loose:true,...pineKind(7000+seed)})),
    // The potter's: his kiln up the slope, what cracked, and the wood that was to have been burnt this week.
    {id:'potter-kiln',asset:'land-kiln',x:11.4,y:71.4,rotation:.12,scale:.9},{id:'potter-roof',asset:'lean_to',x:13.0,y:81.6,rotation:.9,scale:1},{id:'potter-jars',asset:'act2-jars',x:20.6,y:79.4,rotation:-.7,scale:1},{id:'potter-wood',asset:'land-wood-rick',x:24.0,y:75.6,rotation:-.8,scale:1},
    // Two graves that look at the road.
    {id:'grave-a',asset:'act3-mound-low',x:5.6,y:48.4,rotation:.1,scale:1},{id:'grave-b',asset:'act3-mound-low',x:9.0,y:47.4,rotation:-.1,scale:.9},{id:'grave-table',asset:'stone-offering-altar',x:7.6,y:50.8,rotation:.2,scale:.9},
    // Under the brow somebody has slept more than one night.
    {id:'brow-jige',asset:'jige',x:11.7,y:15.7,rotation:.9,scale:1,loose:true},{id:'brow-basket',asset:'cargo_basket',x:12.2,y:16.6,rotation:.3,scale:.9,loose:true},
    // Behind the houses.
    {id:'back-persimmon-a',asset:'land-winter-persimmon',x:44.8,y:20.2,rotation:.6,scale:1.05},{id:'back-persimmon-b',asset:'land-winter-persimmon',x:67.2,y:9.0,rotation:2.6,scale:1},{id:'back-jars',asset:'jar_stand',x:58.6,y:14.8,rotation:.3,scale:.9},
    // The house by the water. Its fields went first.
    {id:'old-hearth',asset:'land-hearth-ruin',x:96.6,y:81.8,rotation:.25,scale:1},{id:'field-straw',asset:'scarecrow',x:54.4,y:59.6,rotation:-2.2,scale:1},{id:'old-maple',asset:'act3-maple-red',x:103.2,y:89.0,rotation:1.1,scale:1.1,loose:true},{id:'old-persimmon',asset:'land-winter-persimmon',x:100.4,y:88.2,rotation:1.2,scale:1.25},{id:'old-jars',asset:'jar_stand',x:94.6,y:88.4,rotation:.5,scale:.85,loose:true},{id:'old-mortar',asset:'land-trough',x:99.6,y:80.6,rotation:1.1,scale:1,loose:true},
    // Cut and stooked, and nobody came to carry it in.
    ...[[55.8,54.6,.3,1],[57.4,54.2,1.9,.94],[56.9,55.9,3.4,1.04],[54.9,56.0,5,.9]].map(([x,y,rotation,scale],i)=>({id:'plot-stook-'+i,asset:'rice_stook',x,y,rotation,scale})),
    {id:'plot-rick',asset:'rice_rick',x:58.0,y:62.0,rotation:.6,scale:1},
    // Carried as far as the ditch in the night, and put down there.
    {id:'left-load',asset:'jige_load',x:57.0,y:49.6,rotation:2.4,scale:1},{id:'left-basket',asset:'cargo_basket',x:56.2,y:50.2,rotation:.8,scale:.9,loose:true},{id:'left-sack',asset:'cargo_sack',x:55.0,y:51.4,rotation:1.4,scale:.9,loose:true},
    {id:'ditch-log',asset:'deadfall',x:54.0,y:49.0,rotation:1.9,scale:1.5,loose:true},{id:'turn-stone',asset:'rock_small',x:49.6,y:43.3,rotation:.7,scale:.8,loose:true},
    {id:'bank-stone-a',asset:'rock_large',x:43.4,y:67.0,rotation:.8,scale:.9,slopeAdapt:true,loose:true},{id:'bank-stone-b',asset:'rock_small',x:44.5,y:69.8,rotation:2.1,scale:1.1,slopeAdapt:true,loose:true},
    {id:'clay-basket',asset:'cargo_basket',x:10.0,y:86.6,rotation:.4,scale:1,loose:true},{id:'clay-jars',asset:'act2-jars',x:11.2,y:85.6,rotation:1.9,scale:.8,loose:true},
    {id:'side-pine',asset:'pine_a',x:82.4,y:62.4,rotation:2.2,scale:1.15,slopeAdapt:true,loose:true,...pineKind(7031)},
    ...[['rock_small',104.0,96.8,.9],['rock_small',104.9,97.3,.7],['rock_small',104.4,95.9,.6],['rock_large',108.5,89.0,1.1]].map(([asset,x,y,scale],i)=>({id:'plot-stone-'+i,asset,x,y,scale,rotation:i*2.1,slopeAdapt:true,loose:true})),{id:'plot-hives',asset:'land-hives',x:105.6,y:92.0,rotation:-.5,scale:.9,loose:true},
    // High water keeps this one company.
    {id:'flood-willow',asset:'act2-willow-old',x:46.0,y:92.6,rotation:.8,scale:.85},
    // It has leaned out over the creek longer than the tower has stood beside it.
    {id:'bank-pine',asset:'act2-cloud-pine',x:43.5,y:53.4,rotation:2.6,scale:.9},
    {id:'spring-altar',asset:'stone-offering-altar',x:93.2,y:44.6,rotation:-.6,scale:.7},
    {id:'road-lantern',asset:'stone_lantern',x:44.6,y:56.0,rotation:0,scale:1.1},
    ...[['rock_large',26.8,41.6,.9],['rock_small',29.6,43.6,1.1],['erratic',32.0,46.6,.8],['rock_small',31.0,54.4,1.2],['rock_large',28.6,62.0,.9],['rock_small',33.6,69.0,1.1],['erratic',37.4,75.0,.8],['rock_small',33.4,83.2,1.2],['rock_large',15.6,16.4,.9],['rock_small',20.2,33.0,1.0]]
      .map(([asset,x,y,scale],i)=>({id:'creek-stone-'+i,asset,x,y,scale,rotation:i*1.9%6.28,slopeAdapt:true,loose:true})),
    {id:'creek-log-a',asset:'deadfall',x:36.0,y:54.6,rotation:1.1,scale:.9,loose:true},{id:'creek-log-b',asset:'deadfall',x:29.4,y:68.6,rotation:.5,scale:.9,loose:true},
    {id:'camp-log',asset:'cut-log',x:47.6,y:101.4,rotation:.2,scale:1},
  ];
  // Things that stand still, for the stone that is laid round them.
  const STANDS=[...Object.values(ANCHORS).filter(Array.isArray),...[...Object.values(FOES),...Object.values(WAVES)].map(f=>f.site),...Object.values(FOLK).map(f=>[f[2],f[3]])],ground=(x,y)=>land.at(x,y);
  const clear=(x,y,r)=>land.at(x,y,land.trail)>r+1.5&&land.at(x,y,land.wet)>r+1.3&&STANDS.every(p=>Math.hypot(x-p[0],y-p[1])>r+1.4)&&props().every(e=>e.loose||Math.hypot(x-e.x,y-e.y)>r+2.2);
  const grade=(x,y)=>Math.hypot(land.at(x+1.6,y)-land.at(x-1.6,y),land.at(x,y+1.6)-land.at(x,y-1.6))/3.2;
  // A stone on a stone: the upper is measured off the crown of the lower, and stays home if the lower has no room.
  const perch=(x,y,r,o,r2,o2)=>{
    if(!clear(x,y,r*.7))return [];
    const foot=Math.min(...[0,1.57,3.14,4.71].map(a=>ground(x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6))),x2=x+r*.08,y2=y-r*.06;
    return [[x,y,r,o],[x2,y2,r2,{...o2,on:foot+r*(2*o.tall-.5)-ground(x2,y2)-.16*r2}]];
  };
  // Piled stones are set down on what is under them, however the piles were measured.
  const rest=body=>{
    const span=p=>{let x=0,y=0,lo=1e9,hi=-1e9;const v=p.points,n=v.length/3;for(let i=0;i<v.length;i+=3){x+=v[i]/n/100;y+=v[i+1]/n/100;lo=Math.min(lo,v[i+2]/100);hi=Math.max(hi,v[i+2]/100);}return {x,y,lo,hi};};
    const all=body.base.parts.map(p=>({p,...span(p)}));
    for(const s of all){
      if(s.lo<land.at(s.x,s.y)-.02)continue;
      const seat=Math.max(land.at(s.x,s.y),...all.filter(q=>q!==s&&q.lo<s.lo&&Math.hypot(q.x-s.x,q.y-s.y)<1.6).map(q=>q.hi)),down=Math.round((s.lo-seat+.14)*100);
      if(down>0){for(let i=2;i<s.p.points.length;i+=3)s.p.points[i]-=down;s.lo-=down/100;s.hi-=down/100;}
    }
    return body;
  };
  const bodies=()=>[
    // Too many to have fallen from anywhere: they came down with the thaw, a hand's breadth a year, and the soil went out from under them.
    ...corestones('stone-river',ground,{rows:[[101.0,31.6,2.3,{tall:.7}],[98.9,39.6,1.9,{tall:.62,split:true}],[102.6,25.0,1.9,{tall:.66}]],box:[93,20,106,43.4],count:88,size:[.55,1.5],pile:.3,apart:.72,where:(x,y)=>{const q=nearest(river,x,y);return q.d<q.row[2]*(.75+.5*fbm(x*.2,y*.2,2,45))?1:0;},clear}).map(rest),
    ...corestones('stone-tongue',ground,{rows:[[88.6,31.4,1.5,{tall:.66,yaw:.6}],[85.2,33.0,1.0,{split:true}]],box:[82,28,97,36.5],count:40,size:[.4,1.05],pile:.2,apart:.74,where:(x,y)=>{const q=nearest(tongue,x,y);return q.d<q.row[2]*(.8+.5*fbm(x*.2,y*.2,2,47))?1:0;},clear}).map(rest),
    // What has come off the face over the yard, and off the fall.
    ...corestones('face-scree',ground,{rows:[[72.3,46.4,1.05,{tall:.68,yaw:.5}],[70.4,44.8,.8]],box:[67.6,42.4,74,47.4],count:14,size:[.35,.7],pile:0,apart:.9,where:(x,y)=>{const q=nearest(face,x,y);return q.d>1.6&&q.d<3.9&&y>q.row[1]?.8:0;},clear}).map(rest),
    ...corestones('fall-stones',ground,{rows:[[9.0,.8,1.0,{tall:.7}],[7.0,2.6,.7],[11.9,3.4,.8,{split:true}],[6.2,-2.6,1.1],[8.2,3.6,.45],[15.6,6.6,.9,{tall:.62}]],clear}).map(rest),
    // The creek rolled these when it still had the strength, and left them where it turned.
    ...corestones('creek-stones',ground,{rows:[[37.2,45.6,1.4,{tall:.7}],[29.2,41.4,1.5,{split:true,yaw:.7}],[35.6,55.6,1.25,{tall:.62}],[28.2,65.2,1.5,{tall:.66,yaw:1.1}],[27.4,63.4,.9],[36.6,68.6,1.2],[20.4,26.2,1.4,{tall:.7}],[33.6,77.4,1.3]],box:[17,22,39.4,83.5],count:46,size:[.35,.95],pile:.2,apart:.9,where:(x,y)=>{const q=nearest(creek,x,y);return q.d<q.row[3]+1?.15+.85*smooth(fbm(x*.22,y*.22,2,83),.5,.66):0;},
      clear:(x,y,r)=>land.trails.every(l=>{const q=nearest(l,x,y);return q.d>r*1.4+q.row[3]*.8+.8;})&&LEFT.every(p=>Math.hypot(x-p[0],y-p[1])>p[2]*1.6+r*1.5+1.2)&&nearest(brook,x,y).d>r+2.4&&STANDS.every(p=>Math.hypot(x-p[0],y-p[1])>r*1.3+2.4+6*Math.max(0,fbm(x*.45,y*.45,2,91)-.42))}).map(rest),
    // What is left at either end of the ridge.
    ...corestones('ridge-cores',ground,{rows:[...perch(28.6,22.8,1.9,{tall:.74},1.25,{tall:.8,long:1.4}),[26.2,22.6,1.5,{split:true}],[24.2,24.6,1.1],[22.6,17.6,1.3],[74.6,18.0,1.6,{tall:.8}],[77.6,15.4,1.2],...perch(100.2,15.4,2.1,{tall:.72},1.5,{tall:.78,long:1.5,yaw:20}),[92.4,14.6,1.6,{split:true}],[88.4,23.2,1.2],[6.6,35.6,2.1,{tall:.72,yaw:30}],[4.0,37.4,1.7],[7.4,39.4,1.5,{split:.5,yaw:70}]],clear}).map(rest),
    ...stacks('shelf-blocks',ground,{box:[66,35,77,48.5],size:[2.8,2.0],yaw:46,seed:61,cell:.55,vary:.6,bed:1.2,stand:[.6,4.2],taper:.05,back:.7,round:.9,limit:16,where:(x,y)=>clear(x,y,.5)?1:0,from:(x,y)=>grade(x,y)>.62&&nearest(face,x,y).d<3.6?1:0}),
    // Joints: the ridge comes away in blocks as big as a house, and they stand on one another's shoulders.
    ...stacks('ridge-west',ground,{box:[20,20,43,33],size:[4.4,3.2],yaw:6,seed:51,cell:.62,vary:.6,bed:1.5,stand:[.8,7],taper:.05,back:.8,round:1.1,limit:34,where:(x,y)=>clear(x,y,.6)?1:0,from:(x,y)=>grade(x,y)>.62?1:0}),
    ...stacks('ridge-east',ground,{box:[56,20,79,34],size:[4.2,3.0],yaw:-8,seed:53,cell:.62,vary:.6,bed:1.4,stand:[.8,6],taper:.05,back:.8,round:1.1,limit:30,where:(x,y)=>clear(x,y,.6)?1:0,from:(x,y)=>grade(x,y)>.62?1:0}),
    shelter('creek-brow',ground,{line:[[7.9,18.2],[7.0,15.2],[7.9,12.4]],out:3.6,back:2.2,clear:3.2,thick:2.2,floor:()=>10.3}),
  ].map(b=>({...b,fixed:true}));
  const spots=()=>[
    ['start','문으로 오르는 길','',1.4],['gate','북문','문바위 두 봉우리 사이에 선 마을 어귀 문.',2.4],['yard','문 앞 마당','개울 쪽은 바닥이 깊어 여기서 보이지 않는다.',2.4,'yard'],
    ['watch','벼랑 선반 끝','문 지붕과 마당이 발아래 놓인다.',1.6,'watch'],['west','개울 건너 등성이','개울 바닥이 처음부터 끝까지 보인다.',1.6,'westVantage'],
    ['left-lane','마른 개울','',1.6,'leftLane'],['right-lane','무너진 벼랑길','선반에서 마당으로 내려오는 돌무더기.',1.6,'rightLane'],['refuge','화톳불','먼저 나온 사람들이 모인 자리.',2.2,'refuge-fire'],
  ].map(([id,name,note,r,anchor])=>({id:'draft-anchor-'+id,name,note,r,at:at(anchor??id)}));
  return {
    land,play:[6,6,104,91],seed:404,crags,bodies,props,discharge:.17,hydrology:{containFlow:true},
    environment:{cameraBounds:[3,4,104,86],title:'문 밖에 남은 사람들',climate:'pass',tileset:'yeonmok'},
    // Many feet went over the yard last night; hardly any ever go up to the shelf.
    paint:(x,y,m,{slope,wet})=>{
      const n=fbm(x*.42,y*.42,3,41)-.5,main=nearest(road,x,y).d,yard=Math.hypot((x-51.6)/9.4,(y-40.2)/7.4)+n*1.5,fire=Math.hypot(x-56.8,y-69.2)/4.6+n*1.2,lane=Math.hypot((x-53.6)/5.2,(y-19.5)/9.5)+n*1.4;
      if(m==='rock'&&y<6&&slope<34&&wet>-.5+n*2.4)m='grass';
      if(m==='rock'||slope>31)return m;
      if(Math.hypot((x-50)/1.25,(y-44.2)/2.5)+n<.95)return 'grass';
      for(const line of rills){const g=nearest(line,x,y);if(g.d<g.row[3]*.9+n*1.2&&m!=='path')return 'dirt';}
      if(m!=='path'&&x<50&&nearest(flood,x,y).d<.9+n*1.6)return 'rock';
      if(Math.hypot((x-8.0)/2.9,(y-84.6)/2.0)+n*.6<1||Math.hypot((x-5.4)/2.3,(y-80.4)/1.6)+n*.6<.8)return 'dirt';
      const p=nearest(tongue,x,y);if(m!=='path'&&p.d<p.row[2]+n*2)return 'rock';
      if(within(PLOT,x,y)>.1||within(GARDEN,x,y)>.1)return 'dirt';
      if(m!=='path'&&nearest(ditch,x,y).d<.7+n)return 'dirt';
      if(m==='path'||m==='dirt'){
        let own=99,trod=99;for(const l of land.trails){const d=nearest(l,x,y);if(FAINT.has(l.name))own=Math.min(own,d.d);else trod=Math.min(trod,d.d-d.row[3]);}
        if(own<1.6&&trod>.3)m=fbm(x*.33,y*.33,3,23)+(own<.5?.10:-.04)>.5?'dirt':'grass';
      }
      const q=nearest(river,x,y);if(m!=='path'&&q.d<q.row[2]+n*2)return 'rock';
      if(m!=='path'&&bare(x,y)+n*.5>.55)return 'rock';
      if(yard<.62||lane<.72)return 'path';
      if(yard<1.02||fire<.95||lane<1.05)return main<1.1?'path':'dirt';
      if((m==='path'||m==='dirt')&&main>2.4&&wet>1&&!(Math.hypot(x-52.4,y-99.6)<6)&&fbm(x*.21+7,y*.21,3,19)+n*.5>.42)return 'grass';
      return m;
    },
    // Granite with little soil on it: pines and hornbeam in its joints. Where the creek keeps the ground wet stand alders; and
    // across the valley the village planted a wood of its own, zelkova and oak in rows gone wild, so that no road should see it.
    wood:(()=>{
      const yards=(x,y)=>Math.max(1-smooth(Math.hypot((x-51.6)/9.6,(y-40)/8),.8,1.25),1-smooth(Math.hypot((x-54)/10,(y-19)/8),.8,1.2),1-smooth(Math.hypot((x-62)/6,(y-54)/8),.8,1.2)),
        planted=(x,y)=>smooth(x,55,60)*(1-smooth(x,84,90))*smooth(y,73,78)*(1-smooth(y,97,102)),
        open=(x,y)=>within(GARDEN,x,y)>-.6||within(PLOT,x,y)>-.5||Math.hypot(x-8.8,(y-54)*.8)<4.4, // mown every autumn: kitchen plots and two graves
        water=(x,y)=>{const q=nearest(river,x,y);return q.d-q.row[2];};
      return {seed:4,again:()=>2,
        trees:(x,y,{slope,wet,stand})=>{
          if(open(x,y)||water(x,y)<1.0)return 0;const b=bare(x,y);if(b>.45)return .13*(1-b);
          if(within(FIELD,x,y)>-.6)return .16; // given up years ago: the wood is coming back into it
          const p=planted(x,y),grove=.46+.60*smooth(stand,.36,.54);
          return Math.min(1,(Math.max(grove,p*.95))*(1-.86*yards(x,y))*(1-.35*b)*(1+.2*smooth(slope,14,30)));
        },
        kind:(x,y,{brow,wet,damp,slope},u,age)=>{
          const p=planted(x,y),creek=smooth(7-wet,0,5),field=within(FIELD,x,y)>-1;
          if(field)return age==='old'?null:eco.pick({'act1-alder':.7,...eco.pines(.6),...eco.oaks(.3)},u);
          if(p>.5)return eco.pick({'act1-zelkova':age==='old'?1.3:.2,...eco.oaks(.9),...eco.hornbeams(.5),...eco.pines(.3)},u);
          return eco.pick({'act1-alder':1.5*creek,...eco.hornbeams(.28+.55*smooth(-brow,.05,.7)),...eco.oaks(.16+.6*smooth(damp,.50,.64)),...eco.pines(1.25*(1-.6*creek)+.5*smooth(brow,.1,.8)),'act3-maple-red':.07},u);
        },
        size:(asset,{brow,slope})=>(/pine/.test(asset)?.96:.92)*(1-.20*smooth(brow,.4,1.4)),foot:eco.roots(1.1),reach:{'act3-maple-red':.7},
        stones:eco.stones({base:.16,steep:.40,brow:.30,bare,none:open}),
        under:eco.floor({fern:.34,sasa:.35,grass:.34,brush:.13,seed:4,none:open,open:(x,y)=>1-.6*yards(x,y)}),
      };})(),
    // Stakes close what is left between the rock and the posts of the gate.
    fences:[{id:'wing-west',style:'stockade',curve:false,gaps:[],points:[[47.7,30.5],[49.2,30.2]],surfaceId:'ground'},{id:'chunrye-yard',style:'stockade',curve:false,gaps:[[4.6,6.8]],points:[[69.3,43.1],[67.8,44.9],[64.8,45.0],[61.9,44.4]],surfaceId:'ground'},{id:'wing-east',style:'stockade',curve:false,gaps:[],points:[[54.8,30.2],[56.3,30.5]],surfaceId:'ground'},
      // Walls behind the houses, round a kitchen garden, and what is left of a yard by the water.
      ...[['back-a',[[43.4,13.0],[46.4,12.4],[49.2,12.7]]],['back-b',[[43.6,8.4],[46.4,9.2]]],['back-c',[[58.8,9.8],[62.0,9.9],[65.4,10.2]]],['back-d',[[60.6,13.4],[63.6,13.4],[66.0,14.8]]],['garden-a',[[62.6,61.2],[61.2,57.8],[60.8,53.8],[59.5,50.4],[58.9,49.2]]],['garden-b',[[63.8,61.6],[67.2,62.4],[69.4,63.4],[71.2,64.4]]],['old-yard-a',[[91.4,79.2],[94.0,78.0],[98.4,78.4]]],['old-yard-b',[[101.0,82.6],[101.4,86.4],[99.6,89.0]]],['plot-wall',[[99.5,89.2],[98.7,92.0],[99.8,95.0],[102.0,96.3],[103.2,96.5]]],['plot-wall-b',[[105.6,96.2],[107.9,95.2],[108.9,92.8],[108.6,89.8]]]].flatMap(([id,points])=>wall(id,points,id.startsWith('back')?'drystone':'fieldstone'))],
    scene:()=>({woodland:true,bare:.9,
      // The plot by the road was cut before everyone left. Reeds have the wet terraces.
      crops:[{kind:'stubble',poly:PLOT},{kind:'stubble',poly:GARDEN},{kind:'reed',poly:[[89.2,55.6],[94.0,54.8],[95.4,59.4],[92.4,60.6],[89.6,60.8]],patch:.5},{kind:'reed',poly:[[88.8,64.6],[94.6,63.4],[93.6,68.4],[89.4,70.6]],patch:.42},{kind:'reed',poly:[[80.4,59.6],[84.2,59.4],[84.6,63.4],[80.2,63.6]],patch:.5},{kind:'reed',poly:[[72.4,59.6],[78.4,59.6],[78.4,62.8],[73.0,62.8]],patch:.55},{kind:'reed',poly:[[36.6,92.8],[42.2,92.6],[46.6,92.0],[46.2,95.2],[41.4,96.6],[36.4,96.4]],patch:.5}],
      walls:[...BANKS.slice(0,2).flatMap(line=>bankFacing(land,line,{steep:.5,low:.4})),...fieldFacing(land,FIELD,{keep:.78,low:.45,steep:.62,clear:1.3}),...bankFacing(land,DITCH.slice(0,4),{every:1.9,steep:.4,low:.34,clear:1.1})]}),
    restSpot:l=>l.id==='rest-act1-04'?{...l,name:'북문 바깥 길목',note:'문으로 오르는 길가. 동트기 전, 문바위 사이로 횃불이 보인다.',rect:{x:44.6,y:93.0,width:15.2,height:13.2}}:l,
    story:()=>({spots:spots(),campaign:{schemaVersion:1,stage:4,mapId:'act1-04-cte3',anchors:ANCHORS,
      placements:{'p-archer':'p-archer','p-mage':'p-mage'},
      actorSites:{...FOES,...Object.fromEntries(Object.entries(FOLK).map(([id,[name,,x,y]])=>[id,{kind:'npc',role:'refugee',name,site:[x,y],look:[52,40]}])),'npc-chunrye':{kind:'npc',role:'defense',site:at('npc-chunrye'),look:[52,40]},'npc-hwigyeom':{kind:'ally',role:'defense',site:at('npc-hwigyeom'),look:[49,52]},objective:{kind:'target',role:'defense',site:at('gate')}},
      spawnSites:WAVES,behaviors:BEHAVIORS,refuge:REFUGE,convoy:[],triggerRadii:{},
      rest:{type:'rest',locationId:'rest-act1-04',center:[52.2,99.6],heading:[0,-1],
        sockets:{campfire:[52.2,99.6],practice:[49.1,98.04],departure:[55.1,96.9]},arrival:{stand:[50.96,101.1],toward:[52,30]},
        camera:{eye:[52.2,104.3,6.4],target:[52.2,98.6,5.55],fov:48,portrait:{eye:[52.4,111.4,9.2],target:[52.2,98.6,5.2],fov:57}},
        departure:{route:[[50.59,98.95],[51.0,97.2],[51.0,95.0],[52.2,91.2],[53.4,86.1],[56.0,82.0],[55.0,77.2],[51.4,72.8],[47.8,68.2],[46.6,61.4],[47.6,55.2],[49.0,51.6]]}}}}),
  };
}
