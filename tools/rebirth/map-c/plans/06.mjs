// 1막 6장 · 끊어진 나무다리. The bridge between two rims has lost its first span, so the
// other side is a stone's throw away and an hour off: down one wall of the gorge,
// over the stream, and up the other with somebody's life on two poles.
import * as eco from '../ecology.mjs';
import {createLand,clamp,curve,fbm,hash,lerp,nearest,smooth,within} from '../land.mjs';
import {band} from '../crag.mjs';
import {blockwork,slabStone,stacks} from '../../../../topview/editable/cte/landform/landform.mjs';
import {corestones,dome,erode,fan} from '../../../../topview/editable/cte/landform/relief.mjs';

const grid={cellMeters:.8,cell:.8,width:140,height:160,origin:[0,-16]};
// Where the walls begin and end, by how far south one stands.
const along=rows=>y=>{const i=Math.max(1,Math.min(rows.length-1,rows.findIndex(r=>r[0]>=y)<0?rows.length-1:rows.findIndex(r=>r[0]>=y))),[a,p]=rows[i-1],[b,q]=rows[i],[c,r]=rows[Math.max(0,i-2)],[d,s]=rows[Math.min(rows.length-1,i+1)],
  h=b-a,t=clamp((y-a)/h),m=c===a?(q-p)/h:(q-r)/(b-c),n=d===b?(q-p)/h:(s-p)/(d-a);return p*(2*t**3-3*t*t+1)+h*m*(t**3-2*t*t+t)+q*(3*t*t-2*t**3)+h*n*(t**3-t*t);};
// It opens where the span came down, closes to a throat above it, and lets go of the mountain under the arch.
const westTop=along([[-16,42],[8,43.4],[16,42.6],[24,44.4],[31,44.8],[37,43.8],[40,43.4],[46,41.2],[52,40.4],[58,39.4],[66,37.4],[74,36.2],[82,35.2],[92,35],[112,36]]);
const westFoot=along([[-16,47],[8,48],[16,47.2],[24,48.6],[31,47.8],[37,45.8],[40,45.2],[46,45.6],[52,46.8],[58,47.8],[66,48.4],[74,50.4],[82,51.2],[92,52.6],[112,54]]);
const eastFoot=along([[-16,60],[8,59.6],[16,59.4],[24,57.0],[31,56.4],[37,57.2],[40,57.9],[46,61.4],[52,63.6],[58,62.6],[66,60.8],[74,62.2],[82,64.2],[92,66],[112,68]]);
const eastTop=along([[-16,65],[8,63.4],[16,61.6],[24,61.0],[31,60],[37,59.4],[40,59.2],[46,64.2],[52,70.6],[58,74.6],[66,76.8],[74,79],[82,80.6],[92,80],[112,80]]);
const bottom=along([[-16,.3],[12,.7],[26,1.0],[36,1.35],[46,1.8],[56,1.9],[66,2.3],[76,2.7],[86,3.1],[98,3.5],[112,4.0]]);
// The brink on the north side, where all of this ends in air.
const edge=along([[0,-4],[16,-2],[30,2.4],[42,4.6],[48,7.4],[58,7.8],[64,5.0],[74,2.2],[88,-1.4],[112,-5]].map(([x,y])=>[x,y]));
// Twice the hill behind it has gone down after it: a wide bite in the west, a small one under the bare
// back in the east. Where the water leaves, the rock was harder and still stands out.
const hump=(x,c,half,flat=.35)=>1-smooth(Math.abs(x-c),half*flat,half);
const brink=x=>edge(x)+11.6*hump(x,19.8,7.6)+6.6*hump(x,10.4,5.6,.3)+8.4*hump(x,100.5,8)-3.4*hump(x,54,6.4,.6);
const STREAM=[[60.6,116,2.6,2.8,2.2],[59.4,104,2.35,2.7,2.0],[57.0,94,2.0,2.8,1.8],[55.4,86,1.78,2.6,1.7],[56.0,80,1.66,2.0,1.5],[57.8,74,1.2,2.9,1.6],[57.6,68,1.1,2.6,1.5],[55.8,63.4,1.3,1.9,1.4],[55.2,58.4,.72,2.7,1.3],[55.0,53,.74,2.1,1.2],[56.2,49.4,.98,1.9,1.2],[57.0,45,.56,2.4,1.2],[55.6,39.4,.56,2.1,1.1],[54.0,34,.60,1.9,1.1],[53.6,29.6,.72,1.7,1.1],[54.4,24,.10,2.7,1.2],[54.8,16,.0,2.9,1.3],[54.0,10.8,.04,2.4,1.2],[53.7,8.4,.1,1.5,.9],[53.9,6.6,-.35,.95,.6],[54.1,4.6,-1.3,.85,.6],[54.2,2,-3.4,.85,.6]];
const STREAM_LINE=curve(STREAM,.8);
// Bare granite: over the edge in the east, at the corner of the west, and under the pines above the cairns.
const BACKS=[dome({at:[99.4,10.6],r:[11.5,7.6],yaw:14,rise:3.0,sheets:3,lift:1.4,seed:61,keep:.5}),dome({at:[8.4,6.4],r:[6.6,4.4],yaw:-20,rise:2.0,sheets:3,lift:.9,seed:63,keep:.4}),dome({at:[9.4,39.0],r:[8.2,4.8],yaw:72,rise:2.6,sheets:3,lift:1.2,seed:67,keep:.8}),
  // A nose in the turf over the last of the gorge, the rock the crest gate stands on, a low sheet on the east brow, and what the stones slid off in the south.
  dome({at:[39.6,10.6],r:[5.6,3.5],yaw:64,rise:1.7,sheets:2,lift:1.0,seed:71,keep:.5}),dome({at:[100.8,53.2],r:[7.4,4.0],yaw:-18,rise:1.5,sheets:2,lift:.8,seed:73,keep:.2}),dome({at:[65.0,26.6],r:[5.4,2.7],yaw:84,rise:1.0,sheets:2,lift:.6,seed:79,keep:.3}),dome({at:[71.4,9.6],r:[5.4,3.0],yaw:-14,rise:1.3,sheets:2,lift:.8,seed:97,keep:.4}),dome({at:[85.6,30.0],r:[5.4,2.7],yaw:-32,rise:1.4,sheets:2,lift:.9,seed:101,keep:.5}),dome({at:[25.6,75.9],r:[4.3,2.4],yaw:-24,rise:1.1,sheets:2,lift:.7,seed:103,keep:.5}),dome({at:[18.8,83.6],r:[4.2,2.3],yaw:-30,rise:.55,sheets:2,lift:.4,seed:87,keep:.3}),dome({at:[103.4,88.0],r:[6.6,3.8],yaw:-28,rise:2.0,sheets:3,lift:.9,seed:83,keep:.5})];
const bareAt=(x,y)=>Math.max(...BACKS.map(b=>b.bare(x,y)));
// A river of stones without a stream, from the broken rock on the crest down to the brow over the climb: [x,y,half width].
const STONES=curve([[101.4,79.6,2.4],[96.6,82.4,3.0],[91.4,84.0,2.8],[87.0,87.6,2.4],[82.4,91.0,2.0]],.8);
// Where the keeper of the bridge lets his hemp rot in the water, at the foot of his field.
const RET=[13.2,77.6];
const LEDGE=[[71.0,22.6],[72.8,21.0],[74.2,24],[74.0,30.6],[71.8,31.2],[71.2,27]];
const FALLEN=fan({at:[80.4,14.0],r:9.5,rise:2.2,to:105,open:120,seed:89,ribs:.5});
const FIELD=[[4.4,61.6],[8.6,60.2],[13.6,61.6],[17.6,64.4],[19.0,67.6],[17.2,71.0],[11.8,72.2],[6.2,71.0],[3.8,66.8]];
// Three steps, their stone faces bent round the hill: how far south each face stands, and the ground between them.
const FACES=[x=>64.7-.034*(x-10.5)**2,x=>68.6-.030*(x-10.5)**2],STEPS=[19.5,18.6,17.7];
const stepAt=(x,y)=>FACES.reduce((z,f,i)=>z-(STEPS[i]-STEPS[i+1])*smooth(y-f(x),-.3,.4),STEPS[0]);
// What the hemp water has over: across the road where they come out of the pines, and off the rim. [x,y,bed,half width]
const BROOK=[[15.6,78.4,15.80,.9],[17.6,79.2,15.74,.7],[20.2,80.5,15.62,.6],[23.4,80.3,15.50,.6],[26.2,79.4,15.38,.65],[28.7,80.5,15.20,.7],[31.2,82.0,14.9,.6],[33.4,83.2,14.3,.55],[35.4,84.6,13.2,.5],[37.4,86.6,11.4,.5]],BROOK_LINE=curve(BROOK,.5);
// Rain comes off the cairn meadow in one groove; the rib beside it carries whoever wants to be down on the road sooner.
const GROOVES=[curve([[21.2,42.2,.4],[24.6,45.6,.8],[25.0,49.8,1.1],[28.2,52.8,1.3],[28.8,56.6,1.0],[33.4,59.6,.7]],.6),
  // The other way it goes over the edge that broke off.
  curve([[20.8,25.6,.3],[20.4,23.6,.8],[18.6,20.0,1.0],[19.0,16.4,1.0],[17.6,12.4,.9]],.6)];
const grooveAt=(x,y)=>GROOVES.map(g=>({...nearest(g,x,y),last:g.length-1})).reduce((a,b)=>a.d<b.d?a:b);
const STACK={x:48.0,y:40,half:[3.0,2.3],z:14.6};
const ANCHORS={start:[26.4,83.4],'p-archer':[27.6,82.4],'p-mage':[25.2,84.4],'p-knight':[27.0,84.9],exit:[75.0,44.6],'marker-7':'exit',
  objective:[49.4,47.2],rescue:'objective','ally-ropeguard':[50.5,48.8],'midboss-stage6':[61.4,51.2],pillarNest:'midboss-stage6',
  westHead:[40.4,41.8],westDeck:[41.4,40.4],stack:[48.2,40.0],midDeck:'stack',eastHead:[63.4,40.9],archWest:[38.4,19.4],archEast:[67.0,16.6],
  descent:[36.4,75.8],descentFoot:[47.9,51.0],crossing:[60.8,54.2],climb:[63.8,62.6],hairpin:[74.4,81.0],eastTop:[73.4,52.6],
  'haul-1':[51.2,50.4],'haul-2':[51.4,52.5],'haul-3':[60.0,54.0],'haul-4':[61.8,56.4],'haul-5':[63.8,62.6],'haul-6':[66.8,69.4],'haul-7':[69.4,75.6],'haul-8':[71.6,80.2],'haul-9':[74.6,81.4],'haul-10':[76.8,78.4],'haul-11':[76.6,73.4],'haul-12':[75.6,66.8],'haul-13':[74.2,60.0],'haul-14':[72.8,54.0],
  'trace-edge':[41.2,42.8],'trace-knot':[47.3,40.7],'trace-hut':[13.4,56.4],'trace-cairns':[22.6,33.4],'trace-mountain':[89.2,66.4],'supply-spring':[49.4,20.6],'supply-fire':[48.6,45.4]};
const at=name=>{let v=ANCHORS[name];while(typeof v==='string')v=ANCHORS[v];return v;};
const foe=(kind,role,x,y,look,more)=>({site:[x,y],kind,role,level:7,...(look&&{look}),...more});
// The red strand that was let down from the pier: nothing under it looks at anything else.
const STRAND=[49.05,43.2,8.6];
const FOES={
  // On the west rim, over the way down: they too have only the strand in their eyes.
  'foe-0':foe('hound','E1',35.6,63.8,STRAND),'foe-0-cluster':foe('hound','E1',33.6,70.8,STRAND),'foe-1':foe('boar','E1',34.4,60.2,STRAND),'foe-1-cluster':foe('boar','E1',36.6,57.2,STRAND),
  // Under the line that hangs from the pier. The wounded lie between them and it.
  'eco-east-approach-guard':foe('mourner','E2',46.8,53.6,STRAND),'foe-2':foe('mourner','E2',50.4,57.0,STRAND),'foe-2-cluster':foe('mourner','E2',51.0,54.8,STRAND,{level:8,elite:true}),'foe-3':foe('hound','E2',52.0,46.4,STRAND),'foe-3-cluster':foe('hound','E2',47.2,49.6,STRAND),
  // On the way up the other wall.
  'eco-lower-bypass-hound':foe('hound','E3',64.6,64.4,[56,52]),'foe-4-cluster':foe('hound','E3',67.4,70.6,[56,56]),'foe-4':foe('stag','E3',74.8,80.6,[66,66]),'foe-5':foe('hound','E3',70.4,77.6,[60,62]),'foe-5-cluster':foe('lantern','E3',76.4,71.6,[62,62]),
  // On the east rim, where the climb comes out.
  'foe-6':foe('mourner','E4',72.0,48.4,[56,46]),'foe-6-cluster':foe('mourner','E4',70.0,45.6,[56,44],{level:8,elite:true}),'foe-7':foe('lantern','E4',76.4,47.4,[62,52]),'foe-7-cluster':foe('crow','E4',66.2,43.6,[54,46]),
  // Across from the broken end. They see whoever steps out on the west head, and nobody who goes below.
  'span-a':foe('lantern','E6',65.0,41.6,[41,41]),'span-b':foe('mourner','E6',66.8,40.4,[41,41]),'span-c':foe('mourner','E6',68.2,37.4,[41,41]),
  // On the far end of the stone that lies across the gorge.
  'arch-a':foe('mourner','E7',68.2,20.4,[56,16]),'arch-b':foe('ghost','E7',69.6,24.6,[56,16]),'arch-c':foe('boar','E7',69.8,28.6,[60,16]),
  // Drinking upstream. From the bed one hardly sees them; from the ledge in the west wall they stand right below.
  'upstream-a':foe('hound','E8',51.2,74.4,[56,74]),'upstream-b':foe('hound','E8',50.4,71.6,[56,72]),'upstream-c':foe('boar','E8',50.8,78.2,[55,80]),'upstream-d':foe('boar','E8',51.6,81.2,[56,84]),
  // Under the arch and along what is left of the bridge.
  'eco-west-pillar-crow':foe('crow','E5',47.3,39.0,[50,48]),'foe-8':foe('crow','E5',48.8,40.6,[50,48]),'foe-8-cluster':{...foe('crow','E5',0,0,[53,48]),site:{surfaceId:'east-span',xy:[55.4,40.2]}},'foe-9':foe('bat','E5',52.4,19.2,[52,40],{altitudeAt:'supply-spring',airOffset:4.6}),'foe-9-cluster':foe('bat','E5',55.0,17.4,[54,40],{altitudeAt:'supply-spring',airOffset:5.0}),
};
const WAVES={
  'pursuit/0':foe('hound','R1',22.5,78.0,[46,58]),'pursuit/1':foe('hound','R1',23.5,72.0,[46,58]),'pursuit/2':foe('mourner','R1',21.0,75.0,[46,58]),
  'bridge-boars/0':foe('boar','R2',74.6,49.2,[76,70]),'bridge-boars/1':foe('boar','R2',76.6,46.6,[76,70]),'bridge-boars/2':foe('hound','R2',73.0,46.8,[76,70]),
  'bridge-crows/0':foe('crow','R3',76.4,62.6,[65,65]),'bridge-crows/1':foe('crow','R3',76.0,69.6,[65,65]),'bridge-crows/2':foe('bat','R3',75.8,66.2,[65,65])};
// Granite here breaks along the gorge first and across it second. What it does to
// the walls it does to the shoulders above them and to the sheets beside the water.
const JOINT={yaw:81,seed:6061},CLIFF={...JOINT,size:[4.8,3.0],skew:16},BENCH={...JOINT,size:[5.0,3.4],skew:20,seed:6067},SHEET={...JOINT,yaw:66,size:[5.2,3.2],seed:6073};
const STANDS=[...Object.values(ANCHORS),...Object.values(FOES).map(f=>f.site),...Object.values(WAVES).map(f=>f.site)].filter(Array.isArray);
// The bridge head with its fallen span, and the cleft with the shoes, are fitted to the ground they have.
const kept=(x,y)=>Math.min(smooth(Math.max(Math.abs(x-46.2)-6.4,Math.abs(y-41.2)-6.2),0,1.6),smooth(Math.max(Math.abs(x-44.2)-4.6,Math.abs(y-81.6)-4.6),0,1.4));
// Where the water is quiet somebody cut a board into the rock, and the game was left as it stood (scenes/06.mjs).
const BOARD={at:[62.8,84.4],half:[2.7,1.9],yaw:70,top:4.98};
const FAINT=['nose','over','rib','corner','scar','under','saddle','crest','stones','hemp','lip','back'];
const wait=(anchor,radius)=>({mission:'wait',trigger:'approach',anchor,radius,alarm:anchor});
// What looks at the strand lets go of it when the litter is lifted, or when one of them is struck.
const held=alarm=>({mission:'wait',trigger:'flag',flag:'event:pursuit',alarm});
const BEHAVIORS={};
for(const [id,f] of Object.entries(FOES))BEHAVIORS[id]={E1:held('rim'),E2:held('strand'),E3:wait('crossing',5),E4:wait('eastTop',11),E5:wait('stack',5.5),E6:wait('westHead',4.6),E7:wait('arch-a',12),E8:wait('upstream-a',12)}[f.role];
// It stands at the end of the stone bridge like a post that belongs to it.
BEHAVIORS['midboss-stage6']={mission:'wait',trigger:'flag',flag:'event:midboss-stage6-seen'};

export default function(){
  const land=createLand({grid,seed:606});
  const mass=[
    [0,-16,25],[14,-8,23],[28,0,20],[36,5,16.8],[42,8,15.0],[0,14,27],[14,16,21],[26,16,17.6],[35,16,15.2],[42,16,14.6],[0,38,23],[14,34,19.4],[25,34,17],[34,33,15.6],[41,34,15.2],[0,56,20.5],[12,52,18.2],[22,52,16.6],[31,54,15.6],[38,52,15.0],
    [0,74,19],[10,72,17.4],[20,70,16.4],[28,72,15.6],[35,70,15.1],[6,92,17.4],[12,86,16.9],[16,96,16.3],[26,92,15.8],[34,88,15.3],[0,108,18],[15,108,16.4],[30,108,15.4],[35,100,15.0],[36,112,14.6],
    [66,6,14.4],[72,2,16.5],[82,-2,20],[96,-6,25],[112,-12,30],[65,16,13.4],[70,15,14.6],[80,16,19],[94,14,23],[112,4,28],[64,28,14.9],[71,28,15.2],[82,26,18.2],[94,38,20.2],[112,32,25],[61,40,14.7],[68,40,14.9],[77,40,15.4],[88,42,17.6],[100,46,20.4],[112,50,23],
    [72,50,15.2],[80,50,17],[92,56,21],[108,64,25],[77,60,15.4],[84,62,19.5],[96,72,24],[112,80,27],[80,72,16.4],[88,76,21],[82,84,17],[92,90,21.5],[106,96,25],[80,98,16.5],[94,106,20],[112,112,24],[79,112,15.6],
  ];
  const ways={
    rim:[[20.4,96.4,16.2,1.7],[23.4,91,15.9,1.4],[26.2,84,15.7,1.7],[29.8,79.6,15.5,1.5],[32.0,73,15.3,1.4],[33.6,66,15.2,1.4],[35.6,59,15.1,1.4],[37.8,51.6,15.0,1.4],[39.6,45.6,15.0,1.5],[41.6,40.4,15.0,1.7]],
    north:[[41.6,40.4,15,1.5],[38.6,34.8,15.2,1.3],[37.4,27.8,15.3,1.2],[38.0,22.4,15.0,1.2],[39.4,18.8,14.8,1.2]],
    down:[[29.8,79.6,15.5,1.4],[33.6,78.4,14.9,1.3],[38.0,73.2,13.2,1.2],[41.8,66,10.2,1.2],[45.4,58,6.6,1.2],[47.7,51.4,3.4,1.3],[49.4,47.6,1.9,1.6]],
    // A tread along the wall, out of sight of everything: those who were about to cross went this way first.
    shoes:[[43.7,62.6,8.3,1.0],[45.0,66.4,7.8,.9],[45.1,71.2,7.4,.9],[44.7,76.4,7.5,.9],[44.3,80.0,7.6,1.1],[44.2,82.8,7.6,1.5]],
    bar:[[49.4,47.6,1.85,1.7],[50.6,50.4,1.75,1.6],[51.4,52.6,1.75,1.7]],
    climb:[[59.4,53.9,1.75,1.7],[61.8,56.4,1.95,1.9],[63.8,62.6,3.7,1.7],[66.8,69.4,5.8,1.7],[69.4,75.6,7.7,1.7],[71.6,80.2,9.0,1.9],[74.6,81.6,9.7,2.0],[76.9,78.4,10.5,1.8],[76.6,73.4,11.7,1.6],[75.6,66.8,13.3,1.6],[74.2,60,14.8,1.7],[72.8,54,15.2,1.9],[74.0,48.6,15.1,1.8],[75.6,43.4,15.2,1.9],[81,38.6,16.0,1.7],[88,34.2,17.6,1.6],[96,29.6,19.8,1.5],[105,24,22.2,1.5],[115,18,24.6,1.5]],
    head:[[73.6,49.8,15.1,1.4],[69.0,45.4,14.9,1.4],[64.6,41.4,14.65,1.5],[61.6,40.5,14.6,1.5]],
    // Off the road. The rope-keeper's house on the upper meadow, and from it round behind the tall stones to the arch;
    // over the road to the gate a shrine to the mountain.
    house:[[32,73,15.3,1.1],[26.6,69,15.9,1.0],[21.4,63.6,17.3,1.0],[16.8,59.2,18.8,1.0],[13.2,55.6,19.7,1.4]],
    behind:[[13.2,55.6,19.7,1.2],[15.4,47.6,19.6,1.0],[19.4,40.4,19.0,1.0],[22.6,33.4,18.2,1.2],[25.4,25.6,17.4,1.0],[30.6,19.6,16.2,1.0],[37.6,24,15.2,1.1]],
    shrine:[[88,34.2,17.6,1.1],[90.6,42,19.2,1.0],[92.6,50,20.9,1.0],[91.2,58,22.0,1.0],[89.4,65,22.4,1.4]],
    // From the cairns to the corner of the mountain, and back to the arch along the place that broke away;
    // half way a tread goes down to what has stayed hanging under it.
    corner:[[22.6,33.4,18.2,1.0],[18.0,27.4,18.9,.9],[14.6,20.6,19.7,.9],[12.4,13.4,21.3,.9],[8.8,6.8,24.6,1.3]],
    scar:[[14.6,20.6,19.7,.9],[19.6,16.6,18.4,.9],[25.4,15.4,17.0,1.0],[30.6,19.6,16.2,1.0]],
    under:[[27.0,15.6,16.8,.9],[26.2,11.6,15.6,.9],[23.4,8.6,14.2,1.0],[19.4,7.0,13.3,1.3]],
    // Between the two towers in the east, over the bare back, down to the road.
    saddle:[[67.6,18.6,13.8,1.0],[71.6,13.2,15.0,1.0],[76.0,13.6,16.6,.9],[80.0,18.2,18.2,.9],[85.6,20.6,19.4,.9],[91.0,18.4,21.3,.9],[98.6,7.8,26.6,1.5],[101.8,18.6,23.2,1.0],[101.0,26.4,21.1,1.0]],
    // The crest: from the road between two stones to the shrine's back.
    crest:[[97.4,28.8,20.2,1.0],[99.4,36,20.9,.9],[98.8,44,21.6,.9],[100.6,52.4,23.0,.9],[99.2,61,23.8,.9],[97.6,69.6,23.6,.9],[93.4,75.4,21.6,1.0]],
    // Beside the stones, from the shrine to the bend of the climb.
    stones:[[89.4,66,22.4,1.1],[92.4,71.6,22.0,1.0],[92.2,78,20.2,1.0],[87.6,82.8,17.2,1.0],[82.2,84.4,14.0,1.0],[77.8,83.4,11.0,1.1],[74.8,81.6,9.7,1.3]],
    // Up the back of the rock over the road to the cairns.
    back:[[15.4,47.0,19.6,.9],[12.4,44.6,20.8,.9],[9.8,41.4,22.5,.9],[9.0,37.4,23.9,1.1]],
    // By the keeper's field to the water under it, and out on the road where one sleeps.
    hemp:[[13.2,55.6,19.7,1.0],[9.0,60.4,19.6,.9],[6.6,66.2,18.9,.9],[7.0,72.4,17.4,.9],[8.8,78.6,16.3,1.0],[11.2,84.6,16.2,.9],[14.8,88.4,16.1,.9],[19.8,88.6,16.0,.9],[24.4,87.6,15.8,1.0]],
    rib:[[15.6,46.8,19.6,.9],[19.6,45.0,18.9,.8],[21.8,48.6,18.0,.8],[24.0,53.0,16.9,.8],[27.0,57.6,15.9,.8],[31.0,61.4,15.4,.8],[35.0,61.6,15.1,.9]],
    // Out on the bare nose; and between the stones of the river to the hollow on its far side.
    nose:[[39.4,18.8,14.8,1.0],[38.8,15.8,15.2,.8],[39.6,12.8,16.2,.8],[40.6,10.2,16.9,1.0]],
    over:[[92.2,78,20.2,.9],[94.2,81.6,20.9,.7],[95.8,85.0,21.9,.7],[98.4,87.2,23.3,.8],[102.4,88.2,25.2,1.1]],
    // To the last stone the water passes.
    lip:[[49.2,20.6,1.05,.9],[48.8,14.6,1.15,.9],[49.4,10.4,1.25,.9],[50.6,6.6,1.6,1.1]],
    east:[[64.6,41.4,14.65,1.3],[68.4,35.8,14.9,1.2],[69.4,28.6,14.8,.8],[68.6,21.6,14.1,.8],[66.4,16.6,13.5,1.5]],
  };
  land.plate([...mass,...['rim','north','east','head','house','behind','shrine'].flatMap(k=>ways[k].filter((_,i)=>i%2===0).map(p=>p.slice(0,3)))]);
  // The gorge itself. Steep where it is narrow, a slope one can cut a path into where it opens.
  land.set((x,y,z)=>{
    const n=(fbm(x*.26,y*.26,3,71)-.5)*2.2,w0=westTop(y)+n*.8,w1=westFoot(y)+n*.5,e1=eastFoot(y)-n*.5,e0=eastTop(y)-n*.8,low=bottom(y)+(fbm(x*.4,y*.4,3,73)-.5)*.5;
    if(x<=w0||x>=e0)return z;if(x>=w1&&x<=e1)return low;
    const west=x<w1,wide=west?w1-w0:e0-e1,t=west?(x-w0)/wide:(e0-x)/wide,k=clamp((wide-4.5)/6);return lerp(z,low,lerp(smooth(t,0,1),t,k));
  });
  // North of the arch there is no mountain any more.
  land.set((x,y,z)=>{const d=brink(x)+(fbm(x*.21,y*.21,3,74)-.5)*3.4-y;return d<=0?z:lerp(z,-35+(fbm(x*.09,y*.09,3,76)-.5)*11,smooth(Math.pow(clamp(d/6.6),.8),0,1));});
  for(const [name,line] of Object.entries(ways))land.way(line,{name,quiet:['shoes',...FAINT].includes(name)});
  // Rock steps in the slopes. Heading south the east side stands higher, heading north the west side.
  land.wall([[77.8,53],[79.0,61],[80.4,69],[80.8,77]],{lift:5.4,soft:.7,reach:7});
  land.wall([[67.8,58.6],[70.6,65.6],[73.0,72.0]],{lift:3.0,soft:.8,reach:3.2,clear:1.8});
  land.wall([[44.4,63],[42.4,70],[41.0,77],[40.2,84]].reverse(),{lift:3.0,soft:.9,reach:3.6,clear:1.8});
  land.wall([[29.0,70],[30.8,61],[32.8,52],[34.6,44]].reverse().reverse(),{lift:-2.6,soft:1.0,reach:4.4});
  // South of the stones the hill breaks off once more.
  land.wall([[98.4,90.2],[101,88],[104,86.2],[109,84.8]],{lift:3.7,soft:.6,reach:6,clear:2});
  // The meadow under the rim is two meadows, one a man's height above the other.
  land.wall([[5,70],[12,74.5],[19.6,72.4],[24.4,66.4],[26.8,57.6],[27.4,48]],{lift:3.4,soft:.7,reach:8,clear:3.4});
  // Beside the first fork the meadow has slipped and shows its rock.
  land.wall([[21.4,75.6],[23.6,74.2],[25.8,74.4],[27.8,72.6],[28.4,69.4],[27.0,65.0]],{lift:1.7,soft:.35,reach:4.6,ragged:1.4,clear:1.7});
  // Either end of the stone bridge lies in the lee of a step.
  land.wall([[34.8,37],[33.4,29],[34.2,21],[35.6,12.6]],{lift:3.0,soft:.6,reach:6,clear:2.8}).wall([[72.6,13],[73.8,20],[73.4,29],[72.0,35.4]],{lift:3.2,soft:.6,reach:6,clear:2.8});
  land.wall([[80.2,38.4],[81.0,44],[79.6,49.4]].reverse(),{lift:-2.6,soft:.6,reach:6,clear:2.8}).wall([[79.4,36],[73.4,36.6],[70.2,34.4]].reverse(),{lift:2.6,soft:.6,reach:6,clear:2.6});
  // Two knolls the road goes between: the rest and the gorge do not see each other.
  land.set((x,y,z)=>z+1.5*(1-smooth(Math.hypot((x-15.2)/1.25,y-85.4)+(fbm(x*.3,y*.3,2,621)-.5)*1.6,1.0,3.6))+2.2*(1-smooth(Math.hypot(x-32.6,(y-87.6)/1.2)+(fbm(x*.3,y*.3,2,623)-.5)*1.6,1.2,4.4)));
  land.weather({swell:.7,rib:1.2,bed:1.1,hold:9,mask:(x,y)=>x>westFoot(y)-.5&&x<eastFoot(y)+.5?.2:1});
  // Rain has opened the two hillsides: gullies that join, with ribs between them. The rims, the road and whoever stands there keep their ground.
  land.set((x,y,z)=>{const d=within(FIELD,x,y);return d<-1.8?z:lerp(z,stepAt(x,y),smooth(d,-1.6,.2));});
  const wild=(x,y)=>Math.max(smooth(westTop(y)-x,7,13),smooth(x-eastTop(y),6,11)),stay=(x,y)=>STANDS.reduce((d,p)=>Math.min(d,Math.hypot(x-p[0],y-p[1])),99);
  erode(land.z,land,{seed:606,deep:4.4,force:1.9,spread:.8,least:5,steps:38,keep:(k,x,y)=>wild(x,y)*smooth(land.trail[k],.7,4.4)*smooth(stay(x,y),2.6,6)*(1-.85*bareAt(x,y))*(1-smooth(within(FIELD,x,y),-2,1))*smooth(Math.hypot(x-RET[0],y-RET[1]),4,7)});
  for(const back of BACKS)land.set((x,y,z)=>back(x,y,z,{way:land.at(x,y,land.trail)}));
  land.set((x,y,z)=>{const q=grooveAt(x,y),end=Math.min(q.s,q.last-q.s)*.6,k=smooth(end,-.3,3)*smooth(land.at(x,y,land.trail),.5,1.6);
    return z-1.3*k*(1-smooth(q.d,q.row[2]*.4,q.row[2]+1.1))+(q.side>0?1:.25)*.9*k*smooth(q.d,1.2,2.2)*(1-smooth(q.d,2.6,4.2));});
  // The foot of the tower in the east comes out to the way in two low sheets.
  land.set((x,y,z)=>{const n=(fbm(x*.5,y*.5,2,651)-.5)*1.1,d=within(LEDGE,x,y)+n;return d<-.6||z>16.6?z:Math.max(z,lerp(z,15.55+.7*smooth(x-72.2+n,-.25,.25),smooth(d,-.5,.15)));});
  // Under the blue crown lies what it has let fall.
  land.set((x,y,z)=>FALLEN(x,y,z,{way:land.at(x,y,land.trail)}));
  // The stones lie in the trough they came down.
  land.set((x,y,z)=>{const q=nearest(STONES,x,y),half=q.row[2];return z-1.0*(1-smooth(q.d,half*.5,half+1.8));});
  land.set((x,y,z)=>{const d=Math.hypot((x-RET[0])/1.35,y-RET[1])+(fbm(x*.5,y*.5,2,641)-.5)*1.1;return d>4.6?z:lerp(15.56,Math.max(z,y>RET[1]?15.7:16.1),smooth(d,1.9,4.6));});
  // Where the hill is steep it has come apart: tall blocks in the walls, steps a
  // man can leap on the shoulders, sheets by the water.
  const free=(x,y)=>smooth(land.at(x,y,land.trail),2.3,3.7)*smooth(STANDS.reduce((d,p)=>Math.min(d,Math.hypot(x-p[0],y-p[1])),99),1.2,2.5)*kept(x,y);
  const lay=make=>{const was=Float64Array.from(land.z),grade=Float64Array.from(land.z,(_,k)=>{const x=land.X(k%land.nx),y=land.Y((k/land.nx)|0);return Math.hypot(land.at(x+1.6,y,was)-land.at(x-1.6,y,was),land.at(x,y+1.6,was)-land.at(x,y-1.6,was))/3.2;});
    return land.set(make((x,y)=>land.at(x,y,was),(x,y)=>land.at(x,y,grade)));};
  const inGorge=(x,y)=>x>westFoot(y)-1.2&&x<eastFoot(y)+1.2;
  lay((h,g)=>blockwork(h,{...CLIFF,rise:2.3,dip:[.06,-.05],settle:.34,tilt:.06,cleft:1.5,where:(x,y)=>inGorge(x,y)?0:free(x,y)*smooth(g(x,y),.82,1.1)}));
  // The floor rises from the stream to the walls; the sheets lie on that.
  land.set((x,y,z)=>{if(!inGorge(x,y))return z;const q=nearest(STREAM_LINE,x,y);return z+2.1*free(x,y)*smooth(y,57,61)*smooth(q.d-q.row[3],.4,6.4);});
  // The last bed of the stream is harder than the rest: the water has only sawn a slot in it. West of the slot it is low enough to climb, east of it stands a brow.
  land.set((x,y,z)=>{if(y>12||x<46||x>61)return z;const d=y-brink(x),n=(fbm(x*.55,y*.55,2,643)-.5)*.9,side=x<54?1.5:3.1,u=smooth(d,.2,1.6)*(1-smooth(y+n,x<54?8.2:9.0,x<54?10.6:11.2))*(1-smooth(Math.abs(x-54)+n,5.2,7));
    const t=Math.floor((Math.abs(x-54)+n)/1.6);return Math.max(z,lerp(z,side+(x<54?.12:.5)*t,u));});
  land.set((x,y,z)=>{
    const d=Math.max(Math.abs(x-STACK.x)-STACK.half[0],Math.abs(y-STACK.y)-STACK.half[1])+(fbm(x*.6,y*.6,2,75)-.5)*.5;
    return d<=0?STACK.z:d>1.6?z:Math.max(z,STACK.z-13*smooth(d,-.1,1.6));
  });
  land.clearing(26.4,83.6,15.7,3.2,{firm:.7}).clearing(41.0,41.8,15.0,2.7,{firm:.8}).clearing(49.6,48.2,1.8,3.6,{firm:.8}).clearing(61.0,53.0,1.75,2.8,{firm:.8}).clearing(61.0,48.8,1.8,1.9).clearing(49.2,20.6,1.05,1.3).clearing(74.6,81.0,9.7,2.7,{firm:.7}).clearing(73.6,50.4,15.15,3.4).clearing(75.2,44.2,15.15,3.4).clearing(20.4,96.4,16.2,5.6,{firm:.25});
  land.clearing(44.2,82.6,7.6,2.3,{firm:.8}).clearing(12.4,53.0,19.7,7.6,{firm:.97}).clearing(22.6,32.4,18.2,4.4,{firm:.9}).clearing(89.8,64.4,22.4,5.6,{firm:.95});
  land.tread();
  land.stream(STREAM,{rough:1.1});
  land.bar([[51.6,49.4,1.72,1.3],[51.8,52.4,1.72,1.4]]).bar([[51.8,47.6,1.74,1.2],[53.2,46.2,1.34,1.2],[54.3,44.6,.86,1.2],[54.8,42.6,.66,1.1]]).bar([[59.8,51.2,1.72,1.2],[59.4,54.0,1.72,1.4]]);
  land.ease();
  // Between the rim and the pier there is nothing left to catch a foot: a leap wide, and a long way down.
  land.set((x,y,z)=>x<43.6||x>45.2||Math.abs(y-STACK.y)>4.6?z:Math.min(z,2.9+(fbm(x*.5,y*.5,2,77)-.5)*.8));
  // The brook, no deeper than a sole.
  land.set((x,y,z)=>{const q=nearest(BROOK_LINE,x,y);if(q.d>q.row[3]+4.4||x<16.4)return z;const bed=q.row[2]+.05*Math.sin(q.s*.9);const bank=x<33?Math.max(z,lerp(bed+.12,z,smooth(q.d,q.row[3]+.6,q.row[3]+4.4))):z;return lerp(Math.min(z,bed),bank,smooth(q.d,q.row[3]*.8,q.row[3]+1.5));});
  // Whoever comes down here on his back can still walk out to the wounded.
  land.set((x,y,z)=>{const p=nearest([[44.4,42.4,2.8],[44.8,44.0,2.55],[46.4,45.9,1.86]],x,y);return p.d<.95?p.row[2]:z;});
  land.bridge({id:'east-span',start:[49.6,40],end:[60.4,40.5],width:2.3,z:14.6,style:'timber',strength:.3,skirt:false});
  land.bridge({id:'slab-bridge',start:[52.1,52.6],end:[59.0,53.8],width:2.5,z:1.75,style:'granite',ramp:1.5});
  land.pool({id:'upper-run',level:2.42,at:[56.6,92],sill:[55.9,80.6]});
  land.pool({id:'turn-pool',level:1.86,at:[57.7,71],sill:[55.9,63.6]});
  land.pool({id:'crossing-run',level:1.42,at:[55.1,57],sill:[56.2,49.6]});
  land.pool({id:'pier-run',level:1.0,at:[56.8,43],sill:[53.7,30.2]});
  land.pool({id:'arch-pool',level:.62,at:[54.6,18],sill:[53.8,9.6]});
  land.pond({id:'hemp-water',level:15.9,at:RET,reach:6});
  land.settle();

  const crags=()=>[
    // The bridge was hung between the tallest stones on either rim.
    {id:'tower-west',form:'c04-te7',at:[31.4,31.0],half:[4.8,4.2,17],yaw:20,lean:.04,step:1.3},
    {id:'tower-west-b',form:'c04-te5',at:[31.2,40.6],half:[3.6,2.8,7.5],yaw:64,lean:-.05,step:.95},
    {id:'tower-east',form:'c04-te4',at:[77.4,28.4],half:[5.2,4.6,21],yaw:158,lean:.03,step:1.4},
    {id:'tower-east-b',form:'c04-te10',at:[84.2,48.6],half:[3.8,3.2,9],yaw:140,lean:.04,step:.95},
    // Where the mountain lets go, it shows its bones.
    {id:'brink-west',form:'c04-te5',at:[43.6,5.4],half:[4.4,2.1,9.5],yaw:9,z:3.6,step:1.45},
    {id:'brink-east',form:'c04-te4',at:[62.4,5.0],half:[4.2,2.1,10],yaw:-12,z:2.4,step:1.45},
    {id:'brink-far-east',form:'c04-te7',at:[72.6,2.2],half:[5.0,2.3,10.5],yaw:-16,z:4.8,step:1.6},
    ...band({id:'west-face',line:[[45.4,10],[45.8,22],[45.8,34]],every:6.4,half:[3.2,1.7,5.4],rise:-.25,step:.8}),
    ...band({id:'east-face',line:[[62.2,10],[60.8,20],[58.8,33]],every:6.4,half:[3.2,1.7,5.4],rise:-.25,step:.8}),
    // The cleft: a slab that stands off from the wall by the length of a man.
    {id:'cleft-slab',form:'c04-te5',at:[47.6,82.4],half:[5.0,1.6,6.9],yaw:93,lean:-.03,rise:0,step:.7},{id:'cleft-door',at:[42.3,78.2],half:[1.2,1.5,3.2],yaw:30,lean:.05,rise:-.1,step:.55},
    ...band({id:'east-back',line:[[79.2,56],[80.4,64],[81.6,73]],every:6.2,half:[3.0,1.7,3.4],rise:-.12,step:.66}),
  ];
  // What the older map had put up behind the gorge, moved with it.
  const far=(id,x,y,z,hx,hy,hz,yaw,step,lean,kind='spire',seed,ops=[])=>({version:1,id,step,...(kind!=='scenic'&&{embed:true}),ops,
    domain:[-1,1].map(s=>[x,y,z].map((v,i)=>+(v+s*([hx,hy,hz][i]*(i<2?1.42:1.24)+1.117)).toFixed(3))),base:{shape:'island',center:[x,y,z],half:[hx,hy,hz],seed,variation:.96,outcrop:{kind:kind==='scenic'?'spire':kind,lean}},
    surfaceProfile:{version:2,kind:'granite-fractured',seed},transform:{offset:[0,0,0],scale:1,yawDeg:yaw},...(kind==='scenic'&&{scenic:true}),fixed:true});
  // Its back broke once and slid by a step. Weather has filled the step since, so a sure foot gets over.
  const stroke=(tool,radius,depth,more)=>([x,y,top,r],i)=>({tool,shape:'circle',center:[x,y,tool==='pull'?top-depth:top],direction:[0,0,1],normal:[0,0,1],radius:r??radius,depth,variationMeters:1.4,seed:6100+i+(tool==='pull'?0:50),...more});
  const worn=[...[[56.9,14.4,15.0],[56.8,16.2,14.95],[56.4,17.8,14.9,1.1],[58.2,15.2,14.85,1.2],[55.0,14.6,15.55],[55.0,16.2,15.5],[54.6,17.6,15.3,1.0],[56.2,15.4,15.25]].map(stroke('pull',1.3,1.1,{softness:.9,randomness:.35})),
    ...[[56.0,14.9,15.4],[56.0,16.3,15.35],[55.7,17.2,15.2,1.5],[59.3,15.4,14.75,1.8]].map(stroke('smooth',1.9,.83,{softness:1,randomness:0}))];
  const bodies=()=>[
    far('wind-window',53.6,16,10.4,17.4,4.4,5.4,4,.83,0,'stone-arch',1286136119,worn),
    far('hare-ear',30.5,8.6,25,5.2,4.25,18.5,24,1.55,.31,'spire',1643337293),
    far('blue-crown',86,9.6,33,7.9,6,26,-27,2.3,-.29,'spire',565441096),
    far('summit-a',30,-52,10,10,11,36,25,4,.28,'scenic',380757283),far('summit-b',63,-66,4,11.5,10.5,30,-24,4,-.15,'scenic',397534902),far('summit-c',95,-50,12,10.5,8.5,38,37,4,-.15,'scenic',414312521),
  ];
  const props=()=>[
    // The west head: what those who could not cross have left standing.
    {id:'west-post-a',asset:'jangseung-watch',x:37.4,y:42.6,rotation:.5,scale:1.2},{id:'west-post-b',asset:'jangseung-worn',x:41.0,y:45.6,rotation:-.2,scale:1.16},{id:'west-cairn',asset:'seonang-cairn',x:38.6,y:47.0,rotation:.2,scale:1.2},
    {id:'west-basket',asset:'cargo_basket',x:38.0,y:38.6,rotation:.4,scale:1},{id:'west-sack',asset:'cargo_sack',x:38.8,y:37.9,rotation:1.4,scale:1},
    // By the stream: a night's fire, and the span that came down.
    {id:'bar-fire',asset:'watch_fire',x:47.7,y:46.2,rotation:.4,scale:1},{id:'bar-wood',asset:'firewood-stack',x:46.6,y:47.6,rotation:1.35,scale:.8,loose:true},
    {id:'fallen-b',asset:'cut-log',x:51.8,y:50.0,rotation:.9,scale:.8,loose:true},
    // The east rim, on the road to the gate.
    {id:'east-post-a',asset:'jangseung-watch',x:78.6,y:42.6,rotation:-.5,scale:1.2},{id:'east-post-b',asset:'jangseung-quiet',x:72.4,y:41.6,rotation:.3,scale:1.16},{id:'east-lantern',asset:'stone_lantern',x:79.2,y:40.4,rotation:0,scale:1.05},{id:'east-cairn',asset:'seonang-cairn',x:66.6,y:38.4,rotation:.6,scale:1.1},
    {id:'east-seat',asset:'cut-log',x:66.4,y:43.2,rotation:1.72,scale:.9},
    {id:'board-pine',asset:'pine_b',x:66.0,y:82.4,rotation:2.1,scale:1.25,slopeAdapt:true,trunkExtension:2.5,variation:{version:1,seed:6099,strength:.49,profile:'red-pine',parameters:{bend:.8,crown:.2,spread:.6,tint:-.1}}},
    // He keeps the bridge. His house is where he can hear it.
    {id:'keeper-house',asset:'hut',x:11.6,y:51.4,rotation:0,scale:1},{id:'keeper-jars',asset:'jar_stand',x:16.4,y:52.8,rotation:-.6,scale:1},{id:'keeper-line',asset:'wash_line',x:8.6,y:57.2,rotation:.2,scale:1},{id:'keeper-wood',asset:'firewood-stack',x:16.8,y:56.6,rotation:1.4,scale:.9},{id:'keeper-rack',asset:'net_rack',x:10.6,y:59.0,rotation:.1,scale:1},
    // One stone for each crossing.
    ...[[20.2,31.0,1.4],[25.2,30.6,1.35],[24.4,33.6,1.0],[20.0,35.0,1.25],[22.0,28.6,1.4]].map(([x,y,scale],i)=>({id:'crossing-cairn-'+i,asset:'seonang-cairn',x,y,rotation:i*1.7%6.28,scale})),
    {id:'mountain-shrine',asset:'shrine',x:89.4,y:62.6,rotation:0,scale:1.15},{id:'mountain-altar',asset:'stone-offering-altar',x:89.4,y:64.8,rotation:0,scale:.9},{id:'mountain-lantern',asset:'stone_lantern',x:92.4,y:65.6,rotation:0,scale:1},{id:'mountain-post',asset:'jangseung-worn',x:93.6,y:58.8,rotation:.4,scale:1.1},{id:'mountain-seat',asset:'cut-log',x:86.6,y:66.6,rotation:1.2,scale:.9},
    // Under the brow a pine has kept its hold. By the water his poles, and what is drying.
    {id:'under-pine',asset:'act2-cliff-pine-a',x:21.6,y:9.2,rotation:2.4,scale:1.05,airborne:true,floor:true,z:+(land.at(21.6,9.2)-.2).toFixed(2)},
    {id:'hemp-rack',asset:'net_rack',x:9.8,y:81.6,rotation:1.2,scale:1},{id:'hemp-rick',asset:'land-wood-rick',x:6.4,y:77.4,rotation:.4,scale:.8},
    // The faces are laid dry against the bank; at the ends they have gone down into it.
    ...[[8.9,0,.78,.55],[12.35,0,.86,.24],[15.7,0,.78,.5],[9.3,1,.72,.5],[12.75,1,.86,.24],[16.3,1,.86,.36]].map(([x,i,scale,sink],j)=>{const f=FACES[i],a=Math.atan2(f(x+1)-f(x-1),2);return {id:'hemp-dyke-'+j,asset:j%3===2?'land-field-dyke-b':'land-field-dyke',x,y:+(f(x)+.3).toFixed(2),rotation:+(-a).toFixed(3),scale,airborne:true,floor:true,z:+(STEPS[i+1]-sink).toFixed(2)};}),
    ...[[28.0,81.5,.6],[28.7,80.5,.62],[29.4,79.6,.6]].map(([x,y,scale],i)=>({id:'brook-step-'+i,asset:'act2-pond-stone-'+'aca'[i],x,y,rotation:i*1.4,scale,airborne:true,floor:true,z:+(land.at(x,y)-.12).toFixed(2)})),
    {id:'camp-log',asset:'cut-log',x:16.2,y:98.8,rotation:.5,scale:1},
    ...[['rock_large',56.6,33.4,.9],['erratic',54.2,43.6,.7],['rock_small',57.4,45.8,1.1],['rock_large',57.6,58.6,.9],['erratic',54.4,61.8,.8],['rock_large',54.6,68.4,1.0],['rock_small',59.4,72.4,1.2],['erratic',58.6,78.0,.9],['rock_large',54.0,85.2,1.0],['rock_large',51.6,22.4,.9],['erratic',57.2,18.2,.8]]
      .map(([asset,x,y,scale],i)=>({id:'stream-stone-'+i,asset,x,y,scale,rotation:i*1.9%6.28,slopeAdapt:true,loose:true})),
  ];
  const spots=()=>[
    ['start','능선 끝','',1.4],['west','끊긴 다리목','첫 칸이 내려앉아 건널 수 없다.',2.0,'westHead'],['litter','다리 아래 자갈밭','들것과 줄잡이가 밤을 샌 자리.',2.2,'objective'],
    ['crossing','돌다리','',1.8],['climb','동쪽 벼랑길','',1.6],['turn','벼랑길 굽이','협곡 바닥이 발아래로 물러난다.',2.0,'hairpin'],['exit','동쪽 다리목','북문 쉼터로 가는 길.',2.2],
    ['stack','남은 교각','다리에서 혼자 남은 바위기둥.',1.6],['arch','바람문','바위가 골짜기를 건너지른 자리.',1.3,'archWest'],
  ].map(([id,name,note,r,anchor])=>({id:'draft-anchor-'+id,name,note,r,at:at(anchor??id)}));
  // Stone that stands out of the slopes, block by block.
  const pooled=new Set(Object.values(land.pools).flatMap(p=>p.cells).flatMap(([i,j])=>[-1,0,1].flatMap(a=>[-1,0,1].map(b=>(j+b)*land.w+i+a)))),drawn=(x,y)=>pooled.has(Math.floor((y-land.Y(0))/land.cell)*land.w+Math.floor((x-land.X(0))/land.cell));
  const named=spots(),stood=props().filter(e=>!e.loose);
  const roomy=(x,y)=>land.at(x,y,land.trail)>2.0&&STANDS.every(p=>Math.hypot(x-p[0],y-p[1])>1.5)&&named.every(q=>Math.abs(x-q.at[0])>q.r+.95||Math.abs(y-q.at[1])>q.r+.95)&&stood.every(p=>Math.hypot(x-p.x,y-p.y)>2.5)&&land.bridges.every(b=>[b.start,b.end].every(e=>Math.hypot(x-e[0],y-e[1])>4.6))&&kept(x,y)>.9&&land.at(x,y,land.wet)>.3&&!drawn(x,y)?1:0;
  const ground=(x,y)=>land.at(x,y),grade=(x,y)=>Math.hypot(land.at(x+1.6,y)-land.at(x-1.6,y),land.at(x,y+1.6)-land.at(x,y-1.6))/3.2;
  // Whole stretches have kept their turf.
  const clear=(x,y,r)=>land.at(x,y,land.trail)>r+1.15&&STANDS.every(p=>Math.hypot(x-p[0],y-p[1])>r+1.3);
  // Loose stone for the one body all single stones share: rows by chance where a thing fell or was washed together.
  const strewn=(seed,[x0,y0,x1,y1],count,[a,b],where)=>{const rows=[];for(let i=0;i<count*30&&rows.length<count;i++){
    const x=lerp(x0,x1,hash(i,1,seed)),y=lerp(y0,y1,hash(i,2,seed)),r=lerp(a,b,hash(i,3,seed)**2.2);if(hash(i,4,seed)<where(x,y,r)&&clear(x,y,r)&&rows.every(p=>Math.hypot(p[0]-x,p[1]-y)>(p[2]+r)*.72))rows.push([+x.toFixed(2),+y.toFixed(2),+r.toFixed(2)]);}return rows;};
  // The slit through the river of stones is no wider than whoever squeezes through.
  const slit=land.trails.find(l=>l.name==='over'),rest=land.trails.filter(l=>l!==slit),besides=(x,y,r)=>nearest(slit,x,y).d>r*.85+.42&&rest.every(l=>nearest(l,x,y).d>r+1.15)&&STANDS.every(p=>Math.hypot(x-p[0],y-p[1])>r+1.3);
  const cores=()=>[
    ...corestones('stone-river',ground,{box:[80,76,104,94],where:(x,y)=>{const q=nearest(STONES,x,y);return 1-smooth(q.d,q.row[2]*.75,q.row[2]*1.3);},count:92,size:[.42,1.45],pile:.5,apart:.72,clear:besides}),
    // The rock they came from; the gate on the crest; and single stones that stopped on the way.
    ...corestones('crest-stones',ground,{rows:[[101.8,77.6,2.3,{split:true,yaw:60,tall:1.05,long:1.2}],[98.6,79.2,1.3,{tip:.12}],[102.4,82.0,1.2],
      [98.0,52.4,1.55,{tall:.95,long:1.55,yaw:18,tip:.42}],[103.5,51.6,2.3,{tall:1.25,long:1.2,yaw:112,tip:-.1}],[104.6,54.2,1.2,{tall:.7,long:1.4,yaw:40}],[96.0,55.0,.95,{tip:.2}],[94.9,53.0,.6],[96.9,56.8,.5],
      [22.4,19.4,1.5,{long:1.3,tall:.8,yaw:30}],[24.2,20.4,.8],[17.0,8.6,.6],[21.6,5.9,.55],
      // Pieces of the tower, in the saddle under it.
      [84.6,17.0,1.55,{long:1.5,tall:.65,yaw:-20}],[82.2,22.6,1.7,{long:1.35,tall:.7,yaw:50,tip:.12}],
      // One went as far as the bend of the way below.
      [72.6,17.2,1.35,{long:1.8,tall:.75,yaw:64,tip:.14}],
      ...strewn(907,[73,14,88,25],30,[.32,1.15],(x,y)=>(1-smooth(Math.abs(Math.atan2(y-13.2,x-80.6)-1.83),.45,.85))*(1-.8*smooth(Math.hypot(x-80.6,y-13.2),4,11))),
      ...strewn(911,[20,42,34,61],18,[.28,.8],(x,y)=>1-smooth(grooveAt(x,y).d,.4,1.2)),...strewn(919,[16,13,25,24.6],11,[.28,.75],(x,y)=>1-smooth(grooveAt(x,y).d,.4,1.2)),
      [6.6,41.0,1.3,{long:1.35,tall:.7,yaw:20}],[6.7,41.0,.8,{on:1.35,long:1.3,tall:.6,yaw:70}]],clear}),
  ];
  const bold=(x,y)=>fbm(x*.075,y*.075,2,617);
  const blocks=()=>[
    ...stacks('step-west',ground,{box:[8,10,39,96],...BENCH,cell:.74,bed:.95,stand:[.6,4],dip:[.04,-.03],limit:60,where:roomy,from:(x,y)=>x<westTop(y)-2&&(y<40||x<30||y>84)&&grade(x,y)>.34&&bold(x,y)>.38?1:0}),
    ...stacks('wall-west',ground,{box:[34,54,53,104],...CLIFF,size:[5.6,3.4],cell:.78,vary:.7,bed:1.7,stand:[.9,7.5],dip:[.05,-.03],taper:.05,back:.8,limit:120,where:roomy,from:(x,y)=>!inGorge(x,y)&&grade(x,y)>.4&&bold(x,y)>.38?1:0}),
    ...stacks('wall-east',ground,{box:[59,12,87,104],...CLIFF,seed:6087,cell:.78,size:[5.2,3.3],vary:.7,bed:1.4,stand:[.9,6.5],dip:[-.04,-.05],taper:.05,back:.8,limit:120,where:roomy,from:(x,y)=>!inGorge(x,y)&&grade(x,y)>.4&&bold(x,y)>(x>82?.52:.43)?1:0}),
    ...stacks('sheet',ground,{box:[44,58,68,104],...SHEET,extra:[slabStone(ground,BOARD)],bed:.44,stand:[.2,1.8],back:.9,proud:.2,taper:.06,round:1.6,shelf:.2,settle:.16,miss:.2,share:.3,limit:60,where:roomy,from:(x,y)=>grade(x,y)<.62&&land.at(x,y,land.wet)<8.5&&Math.hypot(x-BOARD.at[0],y-BOARD.at[1])>4.2?1:0}),
  ].map(b=>({...b,fixed:true}));
  const faint=Object.fromEntries(land.trails.filter(l=>FAINT.includes(l.name)).map(l=>[l.name,l])),old=land.trails.filter(l=>!FAINT.includes(l.name)),trodden=(x,y)=>old.some(l=>nearest(l,x,y).d<.62);
  return {
    land,play:[6,4,104,89],seed:606,crags,bodies:()=>[...bodies(),...blocks(),...cores().map(b=>({...b,fixed:true}))],props,discharge:3.6,
    environment:{cameraBounds:[3,3,106,86],title:'끊어진 나무다리',climate:'ravine',tileset:'yeonmok'},
    paint:(x,y,m,{slope,wet,way})=>{
      const n=fbm(x*.42,y*.42,3,61)-.5,low=x>westFoot(y)-1&&x<eastFoot(y)+1;
      if(x>39.6&&x<61.4&&Math.abs(y-(40.47-(x-40.75)*.063))<1.5&&(x<43.6||x>45.2&&x<51.2||x>59.8))return 'path';  // nothing grows up through the boards
      if(y<10.4&&x>48.4&&x<60)return 'rock';
      if(bareAt(x,y)>.45&&nearest(BROOK_LINE,x,y).d>1)return 'rock';if(Math.hypot(x-14.4,(y-89.2)*1.3)<2.2+n*1.6)return 'dirt';
      if(within(FIELD,x,y)>.2+n*.6)return 'dirt';
      const b=nearest(BROOK_LINE,x,y);if(b.d<b.row[3]*.8+n&&x>16.4)return x>30||n>.05?'rock':'dirt';if(within(LEDGE,x,y)>-.2)return 'rock';
      const c=grooveAt(x,y);if(way>1&&c.d<c.row[2]*.8+n)return 'rock';if(way>1&&c.side>0&&c.d>1.7+n&&c.d<2.9+n)return 'rock';
      if(way>.9&&x>72&&x<89&&y<25&&Math.hypot(x-80.6,y-13.2)<8.6+n*6&&Math.abs(Math.atan2(y-13.2,x-80.6)-1.83)<.66+n*.6)return n>.08?'dirt':'rock';
      const q=nearest(STONES,x,y);if(q.d<q.row[2]*.95+n*1.2&&(way>1.2||nearest(faint.over,x,y).d<1.4))return n>.16?'dirt':'rock';
      if(m==='path'&&FAINT.some(k=>nearest(faint[k],x,y).d<.62)&&!trodden(x,y))return n>.12?'grass':'dirt';
      if(m==='rock'||slope>36)return m;
      if(Math.hypot(x-44.2,(y-82.2)*.8)<1.9+n*1.4)return 'path';
      if(low&&wet<4.5+n*5)return m==='path'?'path':n>.02?'dirt':'rock';
      return m;
    },
    // Cold and windy: birch and bent pine on the shoulders, hornbeam in the lee of the stones. Close wood comes down to the
    // broken abutment on both sides. Open are the keeper's hemp field, the cairn meadow under the wind, and naked rock.
    wood:(()=>{
      const river_=(x,y)=>{const q=nearest(STONES,x,y);return q.d-q.row[2];},meadow=(x,y)=>1-smooth(Math.hypot((x-20)/8.5,(y-92)/9),.7,1.15),
        wall=(x,y)=>y>54&&(x>westTop(y)+1&&x<westFoot(y)-1||x>eastFoot(y)+1&&x<eastTop(y)-1),low=(x,y)=>x>westFoot(y)-1&&x<eastFoot(y)+1;
      return {seed:6,again:(x,y)=>wall(x,y)?3:2,
        trees:(x,y,{slope,wet,stand})=>{
          if(within(FIELD,x,y)>-.6||river_(x,y)<.6)return 0;const b=bareAt(x,y);if(b>.4)return .14*(1-b);
          if(low(x,y)&&y>8)return wet<2?0:.34; // the floods go through here
          const grove=.50+.62*smooth(stand,.35,.53);
          return Math.min(1,grove*(1-.72*meadow(x,y))*(wall(x,y)?.72:1)*(y-brink(x)<3?.5:1));
        },
        kind:(x,y,{level,brow,damp,wet},u,age)=>{
          const high=smooth(level,15,21),lee=smooth(-brow,.05,.8);
          if(low(x,y))return eco.pick({'act1-alder':1,...eco.firs(.6),'act3-maple-red':.3},u);
          return eco.pick({...eco.birches(.38+.95*high),...eco.hornbeams(.30+.5*lee),...eco.firs(.14+.45*lee+(wall(x,y)?.3:0)),...eco.oaks(.16*(1-high)),...eco.pines(.80+.8*smooth(brow,.1,.9)),'act3-maple-red':.07},u);
        },
        size:(asset,{brow,level})=>(1-.26*smooth(brow,.3,1.3))*(1-.10*smooth(level,18,24)),foot:eco.roots(),reach:{'act3-maple-red':.7},
        stones:eco.stones({base:.12,steep:.38,brow:.30,bare:bareAt,none:(x,y)=>within(FIELD,x,y)>-.5}),
        under:eco.floor({fern:.40,sasa:.75,grass:.36,brush:.12,seed:6,none:(x,y)=>within(FIELD,x,y)>-.3||river_(x,y)<.3}),
      };})(),
    fences:[],hydrology:{},
    scene:()=>({woodland:true,bare:1,crops:[
        // Seed hemp still stands on the two upper steps, row beside row round the hill; the lowest is cut.
        ...[[STEPS[0],y=>FACES[0](y)-3.7,3],[STEPS[1],FACES[0],3],[STEPS[2],FACES[1],3]].flatMap(([,top],i)=>[0,1,2].map(n=>{const xs=[8.8,10.6,12.4,14.2,15.8].map(x=>x+(i?.6:-.4)),a=x=>+(top(x)+.95+n*.95).toFixed(2);
          return {kind:i>1?'stubble':n===1?'rice':'sasa',...(i<2&&{high:n===1?1.9:2.0+.15*i}),poly:[...xs.map(x=>[x,a(x)]),...xs.slice().reverse().map(x=>[x,+(a(x)+.58).toFixed(2)])]};})),
        // Dwarf bamboo has the ground where the pines let light through.
        ...[[[4,18],[12,22],[15,31],[10,34],[4,32]],[[22.6,44],[27.6,42],[28.4,54],[25.2,64],[21.6,60]],[[93.6,36],[97.6,36],[97.4,46],[98.0,49],[94.4,52]],[[101.6,56],[107,54],[108,72],[102,72]],[[82.6,64],[86.6,70],[90.4,73.6],[90,78],[83.6,76]],[[89,13],[93,20],[96,24],[90,28],[87.6,24]],[[2,82],[7,80],[9,90],[4,95]],[[95,88],[103,90],[108,88],[108,96],[94,96]]].map((poly,i)=>({kind:'sasa',poly,patch:.44+.03*(i%3)}))],water:{shallow:[.030,.044,.040],deep:[.006,.018,.019],open:.7}}),
    restSpot:l=>l.id==='rest-act1-06'?{...l,name:'나무다리 위 길목',note:'협곡이 처음 내려다보이는 능선. 건너편으로 끊어진 다리가 보인다.',rect:{x:13.4,y:90.0,width:13.8,height:13.0}}:l,
    story:()=>({spots:spots(),campaign:{schemaVersion:1,stage:6,mapId:'act1-06-cte3',anchors:ANCHORS,
      placements:{'p-archer':'p-archer','p-knight':'p-knight','p-mage':'p-mage'},
      actorSites:{...FOES,objective:{kind:'target',role:'rescue',site:at('objective'),name:'부상자 들것'},'ally-ropeguard':{kind:'ally',role:'rescue',site:at('ally-ropeguard'),look:[48,58]},'midboss-stage6':{kind:'boss',role:'rescue',site:at('midboss-stage6'),look:[54,50]},'marker-7':{kind:'site',role:'rescue',site:at('exit')}},
      spawnSites:WAVES,behaviors:BEHAVIORS,triggerRadii:{},
      convoy:['objective','haul-1','haul-2',{surfaceId:'slab-bridge',xy:[55.5,53.2]},'haul-3','haul-4','haul-5','haul-6','haul-7','haul-8','haul-9','haul-10','haul-11','haul-12','haul-13','haul-14','exit'],
      rest:{type:'rest',locationId:'rest-act1-06',center:[20.4,96.6],heading:[.45,-.893],
        sockets:{campfire:[20.4,96.6],journal:[18.17,95.7],practice:[18.33,93.81],departure:[24.2,95.49]},arrival:{stand:[18.62,97.38],toward:[49,40]},
        camera:{eye:[18.29,100.8,18.7],target:[20.9,95.6,17.2],fov:49,portrait:{eye:[15.1,107.1,21.4],target:[20.7,96,16.6],fov:57}},
        departure:{route:[[19.25,95.3],[21.4,93.4],[23.4,91],[25.2,87.4],[26.4,83.4]]}}}}),
  };
}
