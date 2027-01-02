// 1막 5장 · 폭포 틈의 한 발. The mountain with its four falls stays as it was made.
// Below it the open meadow becomes the gorge the water cut for itself: a way up
// beside the stream, a neck between two rocks, and only then the pool and the fall.
import * as eco from '../ecology.mjs';
import {clamp,curve,fbm,hash,lerp,nearest,smooth,within} from '../land.mjs';
import {base as saved,over} from '../base.mjs';
import {pineKind} from '../wood.mjs';
import {blockwork} from '../../../../topview/editable/cte/landform/landform.mjs';
import {corestones,dome,erode,shelter} from '../../../../topview/editable/cte/landform/relief.mjs';

const old=saved(5);
// The drop in the south was one sheer cut along the grid. Here it is opened again, to be broken in benches below.
// Three lone notches a cell wide under the fall's shoulder stood up as needles; they are slope now.
{const t=old.map.terrain,[ox,oy]=old.map.grid.origin,w=old.map.grid.width,south=(x,y)=>x+ox>=38&&x+ox<=96&&y+oy>=84.5||x+ox>=44&&x+ox<=51&&y+oy>=39&&y+oy<=42;
  t.cliffEdges=t.cliffEdges.filter(e=>!south(e.x,e.y));t.splitVertices=t.splitVertices.filter(v=>!south(v.x,v.y));
  t.voidMask=t.voidMask.map((v,k)=>v&&!south(k%w,(k/w)|0));
  // The shoulder beside the fall stood over a slot a cell wide, a black wedge against the sky. It is a low rim round the pool now, and the slot a slope.
  for(const [i,j,z] of [[80,93,15.3],[80,94,15.2],[81,94,15.35],[82,94,15.2],[82,95,15.3],[83,95,15.15],[82,96,15.2],[83,96,15.1],[82,97,14.9],[83,97,15.2],[83,98,14.2],[79,94,13.6],[80,95,12.2],[81,95,12.6],[81,96,10.8],[81,97,8.6],[82,98,11.2]])t.heights[j*(w+1)+i]=z;}
// Everything inside this line is new ground.
const NEW=[[7,33],[22,34],[34,33],[43,37],[50,42.5],[55,42.5],[61,41.5],[67,42.5],[74,45],[80,49],[82.5,52],[85.6,49.6],[88.6,47.4],[93.6,47.2],[96.2,53],[98.5,60],[100,67],[99.6,75],[99.2,83],[99.2,106],[36,106],[36,101],[6,101]];
// From the foot of the fall through the pool, out at the neck and down past the camp.
const WATER=[[60.4,37.4,-2.1,3.4,2.4],[64.8,42.6,-2.7,5.6,2.4],[69.6,49.4,-2.5,9.2,2.6],[67.2,57.4,-1.6,6.4,2.4],[59.8,64.0,-.9,3.4,2.2],[52.6,67.8,-.55,2.1,1.9],[45.8,70.8,-.85,2.0,2.0],[39.4,73.2,-1.05,2.2,2.1],[35.0,75.2,-1.1,2.3,2.0],[33.0,78.0,-.9,2.0,1.6],[32.8,81.6,-2.6,2.2,1.8],[32.4,85.0,-3.5,3.7,2.0],[32.0,89.6,-3.0,1.7,2.6],[31.6,95,-2.9,1.6,2.4],[31.2,101,-4.0,2.0,2.4]];
// Before it broke through at the neck the river ran over the hill in the south and off the mountain there.
// The bed is dry now; what it bored is still in it. [x,y,radius,floor]: two that have met, one alone, and the great one that has lost its side.
const BORES=[[46.9,77.0,1.7,4.95],[50.3,77.5,2.7,4.2],[58.2,80.5,1.9,3.0],[70.2,79.8,3.0,4.7]],RIM=6.95;
const bore=(x,y)=>BORES.reduce((q,b)=>{const d=Math.hypot(x-b[0],y-b[1])/b[2]+(fbm(x*.45+b[0],y*.45,2,551)-.5)*.22;return d<q.d?{d,b}:q;},{d:99});
// The runs the last water kept to, from bore to bore and over the edge.
const RUNS=[[[85.4,74.2],[81.0,75.6],[77.0,75.3],[73.8,76.4]],[[70.0,75.0],[67.2,75.6],[65.4,77.0],[64.4,79.0]],[[58.6,76.9],[57.2,77.4],[55.6,78.4],[53.6,78.9]],[[48.6,80.8],[46.0,80.4],[43.0,81.2],[40.6,81.6]]].map(l=>curve(l,.6));
const run=(x,y)=>RUNS.reduce((d,l)=>Math.min(d,nearest(l,x,y).d),99);
// Where the ground ends in the south, and what has broken off it.
const DROP=[[40.4,140],[40.2,95],[42.4,90.8],[46,87.6],[50.6,89.0],[54.6,87.0],[58.4,87.9],[61.0,86.3],[63.4,86.7],[67,89.1],[71.6,87.2],[76,89.5],[80.4,87.7],[84.6,88.5],[88.6,86.7],[93,86.9],[96.5,85.2],[140,85.2],[140,140]];
const fallen=(x,y,z)=>{
  z=lerp(z,Math.min(z,2.75),smooth(y,85.2,86.6));
  // Joints cut the edge into blocks of unequal breadth.
  const u=x/2.7+fbm(x*.13,3,2,661)*3,q=within(DROP,x+(fbm(x*.3,y*.3,2,663)-.5)*1.4,y)+(hash(Math.floor(u),4,667)-.5)*1.7;
  if(q<=0)return z;
  const slump=1-smooth(Math.abs(x-62.2-(y-86)*.35),1.4,4.2),n=fbm(x*.11,7,2,669),m=fbm(x*.13+9,2,2,671);
  const one=1.0+4.2*smooth(n,.3,.7),two=.6+3.4*smooth(m,.3,.7),high=1.5+2.2*m,low=2.4+2.6*n;
  const steps=high*smooth(q,0,1.0)+low*smooth(q,1+one,2.1+one)+3*smooth(q,2.1+one+two,3.2+one+two)+.16*q+5.6*Math.max(0,q-3.4-one-two);
  return Math.max(z-lerp(steps,1.15*q+4.4*Math.max(0,q-5),slump*.9),-46);
};
// Bare granite: the rib that hides the cleft in the west, the back the camp leans on, a knob on the shelf.
const BACKS=[dome({at:[12.0,55.0],r:[8.6,3.5],yaw:88,rise:3.4,sheets:3,lift:1.2,seed:51,keep:.7}),dome({at:[24.0,84.2],r:[6.0,3.9],yaw:104,rise:2.4,sheets:3,lift:1.0,seed:53,keep:.7}),dome({at:[38.8,43.0],r:[5.0,3.3],yaw:-24,rise:2.3,sheets:2,lift:1.0,seed:57,keep:.5}),
  // Rock that comes through the turf beside the way: under the brow, over the river, on the shelf, by the high water.
  dome({at:[27.6,63.2],r:[4.6,2.1],yaw:-14,rise:1.2,sheets:3,lift:.7,seed:59,keep:.4}),dome({at:[29.6,71.6],r:[3.9,1.9],yaw:18,rise:.9,sheets:2,lift:.7,seed:61,keep:.4}),dome({at:[38.2,54.4],r:[5.0,1.7],yaw:4,rise:.8,sheets:2,lift:.5,seed:63,keep:.4}),dome({at:[18.8,23.6],r:[5.4,3.2],yaw:-24,rise:2.0,sheets:3,lift:1.0,seed:67,keep:.7})];
const bareAt=(x,y)=>Math.max(...BACKS.map(b=>b.bare(x,y)));
const ANCHORS={start:[16.6,71.4],'p-archer':[15.6,70.4],'p-mage':[17.4,72.6],exit:[91.6,49.4],
  // The seal in the rock by the water, and what it opens.
  receiver:[54.0,55.4],'receiver-5':'receiver',ritualWest:[52.0,55.4],ritualEast:[56.0,55.4],
  cleat:[57.45,36.1],'cliff-cleat':'cleat','marker-5':'cleat',shotGap:[58.025,37.689],waterfallFoot:[61.375,42.815],
  // Places that see into the gap: the near shore, the stone in the pool, the ledge, the bench beside the fall.
  shoreShot:[75.0,63.0],islet:[69.0,51.8],ledge:[88.6,49.6],bench:[76.6,35.6],
  gorge:[37.4,66.0],neck:[48.2,62.6],shelf:[37.4,49.6],upperShot:[46.4,50.0],upperEntry:[24.4,54.2],lowerApproach:[33,66.6],basin:[67,49],
  'marker-0':'lowerApproach','marker-1':'upperEntry','marker-2':'receiver','marker-3':'shoreShot','marker-4':'ledge',roost:[18,27],pineSentry:[30.6,52.0],
  'trace-line':[45.2,62.2],'trace-persimmon':[87.3,53.9],'supply-spring':[40.6,48.2],'supply-lamp':[87.8,49.6]};
const at=name=>{let v=ANCHORS[name];while(typeof v==='string')v=ANCHORS[v];return v;};
const foe=(kind,role,x,y,look,more)=>({site:[x,y],kind,role,level:5,...(look&&{look}),...more});
const FALL=[59.5,35.4];
export const RILL=curve([[17.9,45.6],[18.0,48.6],[18.4,52.6],[18.7,57.0],[19.4,61.0],[21.0,65.0],[23.6,68.6],[26.6,71.6],[28.4,73.4],[30.2,74.7],[31.8,75.4],[33.4,75.8]],.75);
const FOES={
  // Drinking where the stream is shallow, their backs to the way up.
  'eco-ravine-approach-hound':foe('hound','E1',37.6,68.2,[38,74]),'s5-entry-ghost':foe('hound','E1',40.2,67.4,[41,73]),'watch-5-low-entry-1-1':foe('hound','E1',34.8,69.4,[36,76]),
  's5-entry-boar':foe('boar','E1',32.8,61.4,[36,58]),
  // By the seal, all turned to the falling water.
  'eco-waterfall-skirt':foe('mourner','E2',53.2,53.6,FALL),'s5-cave-ghost':foe('mourner','E2',54.8,58.6,FALL),'s5-cave-hound':foe('mourner','E2',56.4,50.4,FALL,{level:6,elite:true}),'s5-cave-shade':foe('shade','E2',56.6,54.0,FALL),
  // The one who points for them (점복무녀).
  's5-entry-hound':foe('hound','E2',52.8,58.8,FALL),
  // On the shelf over the way up.
  'watch-5-pine-shot-5-1':foe('human','E3',36.4,51.4,[37,66]),'s5-pine-archer':foe('mourner','E3',41.4,50.6,[42,66]),'watch-5-pine-shot-3-1':foe('mourner','E3',28.2,52.6,[30,66]),
  // Along the far shore and up its ledge.
  'eco-upper-ledge-watch':foe('human','E4',80.6,64.2,FALL),'s5-upper-archer':foe('human','E4',84.6,63.8,FALL),'watch-5-upper-crossfire-2-1':foe('human','E4',90.0,49.0,FALL,{level:6,elite:true}),'s5-upper-crow':foe('crow','E4',88.0,47.8,FALL),
  // On the gravel over the lip, noses down: whoever crosses to the far shore comes out in front of them.
  'lip-a':foe('hound','E6',60.8,70.6,[56,71]),'lip-c':foe('boar','E6',66.0,69.2,[60,70]),
  // Where the ledge is narrowest, one behind the other.
  'narrow-a':foe('boar','E7',91.4,57.2,[88,63]),'narrow-b':foe('hound','E7',91.2,55.2,[88,62]),
  // High beside the falling water, over the pool.
  'bench-a':foe('ghost','E5',74.6,35.6,[68,50]),'bench-b':foe('ghost','E5',77.2,36.0,[70,56]),
  'watch-5-cave-mouth-4-1':foe('crow','E5',77.4,35.5,[68,50]),'watch-5-upper-crossfire-2-2':foe('crow','E5',76.0,35.5,[68,50]),
};
const NECK=[52,60];
const WAVES={'lower-beasts/0':foe('hound','R1',36.4,66.2,NECK),'lower-beasts/1':foe('hound','R1',34.2,67.4,NECK),'lower-beasts/2':foe('ghost','R1',32.0,65.2,NECK),
  // Over the edge of the fall, out of the wood above it.
  'pine-flight/0':foe('crow','R2',66.0,27.2,[74,60]),'pine-flight/1':foe('crow','R2',66.6,28.8,[74,60]),'pine-flight/2':foe('crow','R2',65.2,28.2,[74,60]),'pine-flight/3':foe('bat','R2',62.0,20.8,[74,60])};
const wait=(anchor,radius)=>({mission:'wait',trigger:'approach',anchor,radius});
const BEHAVIORS={};
for(const id of ['eco-ravine-approach-hound','s5-entry-ghost','watch-5-low-entry-1-1','s5-entry-boar'])BEHAVIORS[id]=wait('gorge',12);
for(const id of ['eco-waterfall-skirt','s5-cave-ghost','s5-cave-hound','s5-cave-shade','s5-entry-hound'])BEHAVIORS[id]=wait('receiver',11);
for(const id of ['watch-5-pine-shot-5-1','s5-pine-archer','watch-5-pine-shot-3-1'])BEHAVIORS[id]=wait('gorge',15);
for(const id of ['eco-upper-ledge-watch','s5-upper-archer','watch-5-upper-crossfire-2-1','s5-upper-crow'])BEHAVIORS[id]=wait('shoreShot',13);
for(const id of ['watch-5-cave-mouth-4-1','watch-5-upper-crossfire-2-2'])BEHAVIORS[id]=wait('islet',17);
for(const id of ['lip-a','lip-c'])BEHAVIORS[id]=wait('lip-a',11);
for(const id of ['narrow-a','narrow-b'])BEHAVIORS[id]=wait('narrow-a',9);
for(const id of ['bench-a','bench-b'])BEHAVIORS[id]=wait('islet',20);

// Ways nobody made: along water, along ledges, up what the rain has opened. [x,y,z,half width]
const FAINT={
  // Between the west wall and the rib that split from it, up to the tarn.
  cleft:[[8.6,73.4,2.7,1.0],[6.9,69.0,2.7,.9],[6.6,63.4,3.0,.8],[7.2,58.0,3.5,.8],[6.5,53.0,4.3,.8],[7.0,48.4,5.5,.8],[8.0,44.4,6.8,.9],[10.4,39.6,6.95,.9]],
  // From the wood on the shelf into the high valley, along the brow, to where the river leaves the mountain.
  climb:[[27.0,46.4,8.2,.9],[29.6,42.0,9.6,.9],[29.4,38.0,10.8,.9],[25.6,35.4,12.4,.9],[21.4,33.0,14.2,.9],[20.6,28.8,15.4,1.1]],
  brow:[[20.6,28.8,15.4,1.0],[26.6,30.2,16.0,.9],[33.0,30.6,16.5,.9],[39.0,30.2,16.5,.9],[44.0,29.0,16.8,1.0],[47.8,27.6,15.7,1.0],[51.0,31.4,15.6,1.2]],
  down:[[40.4,31.0,16.4,.9],[39.4,35.0,14.6,.9],[36.4,38.6,12.4,.9],[33.8,42.6,10.4,.9],[31.8,47.0,8.4,.9],[31.6,50.8,7.2,.9]],
  // The cave behind the ledge comes out on a bench beside the fall. From there down into its spray, and home along the water.
  bench:[[76.6,35.7,6.1,1.1],[74.0,35.1,6.0,1.0],[71.4,34.4,4.6,.9],[69.2,35.2,3.2,.9],[68.2,37.2,1.9,.9],[69.2,39.4,.8,.9]],
  spray:[[82.2,62.4,1.75,1.0],[83.4,59.2,1.85,.9],[83.1,56.0,1.7,.9],[82.5,53.2,1.45,.9],[80.8,50.0,.75,.9],[77.4,45.8,.6,.9],[73.4,41.4,.55,.9],[69.2,39.4,.8,1.1]],
  // Over the slide from the camp's side, and the river's old bed.
  slide:[[26.0,74.6,2.5,.9],[29.2,76.7,1.0,.9],[31.6,77.0,-.2,.9],[34.2,76.8,-.4,.9],[36.2,77.0,.2,.9],[37.4,78.6,1.1,.9],[38.0,80.2,1.9,.9],[38.8,81.6,2.8,.9],[41.0,81.6,4.4,1.0]],
  bed:[[41.0,81.6,4.4,1.2],[45.4,81.2,6.0,1.3],[50.2,81.8,6.7,1.2],[54.0,80.0,7.0,1.4],[57.6,77.0,7.1,1.2],[63.0,76.6,7.0,1.4],[69.0,75.7,6.95,1.2],[75.0,77.2,6.8,1.7],[81.0,75.8,6.6,1.6],[86.4,73.6,5.8,1.2],[85.6,68.4,3.6,1.0],[81.6,64.0,1.75,1.0]],
  window:[[61.8,77.2,7.05,1.3],[61.2,75.8,7.3,1.5]],
  // Where the old river went over: down the smooth of it, and along the last ground there is.
  smooth:[[64.9,77.4,6.95,1.4],[63.7,80.7,4.95,1.5],[62.2,84.3,2.75,1.5]],
  last:[[38.8,81.6,2.8,.9],[39.6,84.6,2.6,1.0],[46.0,85.2,2.4,1.0],[53.0,85.0,2.45,1.2],[57.8,84.5,2.7,1.0],[62.0,84.4,2.7,1.2],[69.0,84.4,2.7,1.0],[77.0,84.8,2.75,1.0],[82.4,85.2,2.7,1.0],[87.4,84.2,2.6,1.0],[92.2,81.0,3.2,.9],[91.0,76.8,5.0,.9],[86.4,73.6,5.8,1.0]],
  // Out of the pot by the side it has lost, down to the last ledge; and the dip in the high valley where the water stands.
  breach:[[70.4,80.6,4.7,.9],[70.9,82.4,3.7,.9],[71.2,84.4,2.7,.9]],
  high:[[20.6,28.8,15.4,1.0],[17.2,28.4,14.3,.9],[14.6,27.0,13.35,1.0]],
};
const VALLEY=[[6,20],[14,18.6],[24,20],[26,25],[24,31],[17,35],[8,34],[5.4,28]];
const BED=curve(FAINT.bed.slice(1,9),.75);
// How the old current ran: long grooves with it, a low riser wherever a bed of the rock ends.
const current=(x,y)=>{const q=nearest(BED,x,y),[dx,dy]=q.dir,n=Math.hypot(dx,dy)||1,side=((x-q.row[0])*dy-(y-q.row[1])*dx)/n,m=q.s*.75;
  const u=side/3.5+fbm(m*.07,side*.05,2,681)*2.2,v=(m+side*.7)/9+fbm(x*.1,y*.1,2,683)*.8;
  return {groove:Math.pow(Math.abs(Math.cos(u*Math.PI)),3),step:v-Math.floor(v),in:smooth(x,43,46)*(1-smooth(x,82,86))*(1-smooth(Math.abs(side),3.0,5.4))};};
const FAINT_LINES=Object.values(FAINT).map(l=>curve(l,.75)),faintAt=(x,y)=>FAINT_LINES.reduce((d,l)=>{const q=nearest(l,x,y);return Math.min(d,q.d-q.row[3]);},99);

export default function(){
  // `made` is the ground this plan lays; the faint ways also cut into what was there before.
  const made=(x,y)=>smooth(within(NEW,x,y),0,3.4),valley=(x,y)=>smooth(within(VALLEY,x,y),0,3),cave=(x,y)=>smooth(Math.max(77.6-x,x-94,y-46.4),0,1.4),free=(x,y)=>Math.max(made(x,y),valley(x,y),(1-smooth(faintAt(x,y),1.0,3.6))*cave(x,y));
  const land=over(old,{seed:529071,free});
  const mass=[
    // The west wall and the shelf that hangs over the way up.
    [6,34,10],[14,35,9.6],[22,35.6,10.8],[30,35,12.6],[38,37,13.4],[43,40,11.8],
    [6,44,7.6],[14,45,6.6],[20,46,6.4],[30,46,8.2],[38,46,9.2],[43.4,46,9.4],[47,47.6,9.0],[47.6,53,8.7],[47.4,57,7.0],[44,54.6,8.2],[38,53.4,7.8],[31,54,6.8],[25,56,4.9],
    [6,54,5.6],[7,64,4.4],[10,60,4.0],[14,65,3.0],[18,60.6,4.0],
    // The way up beside the stream.
    [10,72,3.4],[8,80,4.0],[16,82,2.7],[9,90,4.0],[16,90,2.5],[23,84,2.9],[24,93,2.9],[14,98,3.0],[30,61.4,3.0],[37,60.8,3.1],[43,61.2,2.9],
    // Under the shelf by the pool.
    [52.0,46.6,2.0],[53,50.6,1.4],[56,48,1.1],[58.4,45.6,.7],[56.6,55,1.05],[57.0,59.4,.9],
    // The low side: a bank, then the rim that keeps the drop out of sight.
    [25,76.4,2.9],[38,78,3.0],[45,75.2,5.0],[53,74.4,4.0],[62,72.6,2.6],[72,70.4,2.3],[81,70,3.0],[90,69,4.6],[97,68,5.0],[96,61,5.6],
    [45,78,6.6],[50.4,76.6,9.4],[56.4,76.0,9.8],[61.6,75.6,7.4],[66,75.4,9.4],[72,75.2,10.2],[78,74.6,8.8],[89,75.6,6.2],[39,90,2.6],
    [45,83,6.2],[50.4,82.4,8.0],[57,82.2,8.2],[63,81.4,6.4],[68.4,82.4,8.4],[76,81.6,8.4],[84,79.4,7.8],
    // The far shore and its ledge.
    [58,68,1.5],[80,60.4,1.6],[84,57.4,2.8],[86.4,53.4,4.4],[88,48,5.0],[92.4,49,5.0],[95,51.6,7.6],[95,55.6,6.4],
  ];
  const ways={
    road:[[16,101,2.7,1.6],[16,90,2.5,1.7],[16,80.4,2.55,1.5],[17,72.4,2.4,1.7],[25.6,68.6,2.45,1.5],[35,66.4,2.3,1.4],[43.4,64.4,2.0,1.3],[49.0,62.2,1.6,1.3],[52.8,58.8,1.25,1.4],[54.0,55.4,1.2,1.6]],
    shelf:[[23.4,69.6,2.5,1.1],[20.4,63.4,3.5,1.1],[22.4,57.0,4.8,1.1],[26.4,53.0,6.2,1.1],[31.6,50.8,7.2,1.2],[39,49.6,8.2,1.3],[46.4,50.0,8.8,1.5]],
    // Up along the rill, for anyone who wonders where the red leaves come from.
    rill:[[20.9,61.4,3.75,.8],[19.9,57.4,4.65,.8],[20.0,53.0,5.55,.8],[19.9,49.6,6.1,.8],[20.3,47.0,6.75,.9],[21.2,45.0,6.95,1.1]],
    shore:[[54.6,70.8,1.4,1.1],[61,69.4,1.35,1.2],[67.6,66.6,1.25,1.3],[75.0,63.0,1.25,1.5],[81,63.8,1.7,1.3],[87.4,63.0,2.6,1.2],[91.6,58.8,3.9,1.1],[91.2,53.8,4.9,1.2],[88.6,49.6,5.1,1.5]],
  };
  const shape=(()=>{const points=[...mass,...Object.values(ways).flatMap(l=>l.filter((_,i)=>i%2===0||l.length<8).map(p=>p.slice(0,3)))];const probe=over(old,{seed:529071,free});probe.plate(points);return probe;})();
  land.set((x,y,z)=>{const f=made(x,y);return f<=0?z:z+(shape.at(x,y)-z)*f;});
  for(const [name,line] of Object.entries(ways))land.way(line,{name,quiet:name==="rill"});
  for(const [name,line] of Object.entries(FAINT))land.way(line,{name,quiet:true});
  // Down to where the pool spills over its lip, and up the other bank; nobody trod it flat.
  land.way([[48.2,63.4,1.6,1.1],[49.8,65.8,.4,1.0],[50.6,68.4,.02,1.0],[51.8,70.6,.35,1.0],[54.2,71.0,1.3,1.1]],{name:'ford',flat:false});
  land.wall([[24,57.4],[30,56.6],[36.4,56.2],[42,57.2],[47.2,59.4]],{lift:3.6,soft:.9,reach:4.6,clear:2.4});
  land.wall([[50.0,59.6],[49.2,55.2],[49.0,50.6],[49.6,45.6]],{lift:4.6,soft:.9,reach:3.6,ragged:1.4,clear:2.0});
  land.weather({swell:.7,rib:1,bed:.9,hold:9,mask:(x,y)=>made(x,y)*(y>84&&x<28?.3:1)});
  const stands=[...Object.values(ANCHORS).filter(Array.isArray),...Object.values(FOES).map(f=>f.site)],stay=(x,y)=>stands.reduce((d,p)=>Math.min(d,Math.hypot(x-p[0],y-p[1])),99);
  // Rain on whatever slope is left between the ways.
  erode(land.z,land,{seed:505,deep:3.2,force:1.7,spread:.8,least:4,steps:34,keep:(k,x,y)=>made(x,y)*smooth(land.trail[k],.8,4)*smooth(stay(x,y),2.4,5)*(1-.8*bareAt(x,y))*(y>84&&x<28?0:1)*smooth(Math.hypot(x-17.4,(y-42.4)*1.3),8.5,12)});
  for(const back of BACKS)land.set((x,y,z)=>lerp(z,back(x,y,z,{way:land.at(x,y,land.trail)}),smooth(stay(x,y),1.7,3.4)));
  // The walls of the old bed have parted along their joints.
  {const before=Float64Array.from(land.z),was=(x,y)=>land.at(x,y,before),f=blockwork(was,{rise:1.5,size:[4.6,3.2],yaw:12,seed:5051,dip:[.03,-.04],settle:.3,tilt:.05,cleft:1.2,where:(x,y)=>x>41&&x<88&&y>73&&y<84.5?made(x,y)*smooth(land.at(x,y,land.trail),1.9,3.4):0});land.set((x,y,z)=>f(x,y,z));}

  land.set((x,y,z)=>{const c=current(x,y);return z+c.in*(.55*(c.step-.5)-.42*c.groove);});
  // Where the high valley sags the water stands, and leaves by a notch over the wood.
  land.set((x,y,z)=>{const q=Math.hypot((x-12.6)/4.2,(y-25.2)/3.3)+(fbm(x*.3,y*.3,2,691)-.5)*.5;return lerp(Math.min(z,12.15+.75*q*q),z,smooth(q,.95,1.7));});

  land.clearing(16.6,71.4,2.4,3.6).clearing(54.0,55.4,1.2,3.4,{firm:.85}).clearing(75.0,63.0,1.2,2.6).clearing(88.6,49.6,5.1,2.8).clearing(46.4,50.0,8.8,2.6).clearing(37.4,65.6,2.25,3.2).clearing(16,89.7,2.5,5.6,{firm:.17}).clearing(36.4,59.6,3.0,2.4).clearing(49.2,85.4,2.45,2.2);
  land.tread();
  land.set((x,y,z)=>{const c=current(x,y),f=c.in*(1-smooth(faintAt(x,y),0,2));return z+f*(.55*(c.step-.5)-.40*c.groove);});
  land.shelf(63.2,70.5,1.6);
  land.stream(WATER,{rough:1.2,bowl:.34});
  // The lip of the pool: gravel runs down from both banks to an ankle-deep riffle.
  land.bar([[49.0,63.9,1.50,1.5],[49.8,65.4,.80,1.5],[50.3,66.9,.16,1.5],[50.7,68.6,-.10,1.5],[51.5,70.0,.12,1.5],[52.8,71.0,.72,1.5],[54.4,71.0,1.32,1.4]],{soft:1.3});
  // A stone in the pool, and the shallows one can wade to it.
  land.bar([[74.8,62.6,.95,1.4],[73.6,61.8,.20,1.4],[72.2,60.6,-.26,1.3],[71.2,58.6,-.30,1.3],[70.6,56.6,-.32,1.2],[69.4,53.4,-.26,1.3],[68.8,51.4,.42,1.9]],{soft:1.5});
  // Wet rock along the foot of the cliff, where the spray falls.
  land.bar([[68.9,38.9,.8,1.1],[71.6,40.6,.5,1.2],[74.8,42.8,.45,1.2],[77.8,46.0,.5,1.2],[80.6,49.8,.75,1.1]],{soft:1.1});
  // Knee deep over the head of the slide.
  land.bar([[30.0,76.8,.7,1.1],[31.4,77.0,-.35,1.1],[33.0,77.0,-.62,1.2],[34.6,77.0,-.55,1.1],[36.3,77.2,.2,1.0]],{soft:1.0});
  land.ease();
  // Turf and roots under the camp; nobody levelled it.
  land.set((x,y,z)=>z+.06*Math.sin(x*1.7+.6)*Math.cos(y*1.5+1)*(1-smooth(Math.hypot(x-16,y-89.7),3.6,5.6)));
  land.settle();
  land.pool({id:'deep-receiver',level:0,at:[66,49],sill:[50.6,68.4]});
  land.pool({id:'gorge-run',level:-.36,at:[43,71.8],sill:[33.0,78.0]});
  // Below the ford the bed is one tilted sheet of rock; the water slides down it.
  land.pool({id:'camp-run',level:-2.3,at:[32.4,85.4],sill:[31.6,95]});
  land.settle();
  land.set((x,y,z)=>{const u=y-78,d=Math.abs(x-32.5-.3*Math.sin(u*1.1));if(u<0||u>4.6||d>4.6)return z;
    const floor=-.42-.50*u+.035*d*d+(u>.5?(fbm(x*.6,y*.6,2,571)-.5)*.16:0);return d<1.8?floor:Math.max(floor+smooth(d,1.5,2.7),d<2.7?-99:z);});
  {const run=land.pools['gorge-run'];run.cells=run.cells.filter(([,j])=>land.Y(j)<77.5);}
  // The bank on the camp's side is laid back, so that the white of it is seen from the road.
  land.set((x,y,z)=>{const q=smooth(x,23.6,25)*(1-smooth(x,30,31.2))*smooth(y,73.6,75)*(1-smooth(y,78.4,80.4));return q>0?lerp(z,Math.min(z,2.45-.40*(x-24.4)),q):z;});
  land.set((x,y,z)=>y>75.6&&y<77.5&&Math.abs(x-33.4)<1.9?Math.min(z,-.6):y>75.6&&y<77.5&&x>36.5&&x<40.4?Math.max(z,-.05):z);
  land.shelf(41.6,62.0,1.2).shelf(37.6,68.0,1.2).shelf(40.6,48.2,1.1);
  // The tarn: a hollow under the west wall that nothing below gives away.
  const tarn=(x,y)=>{const a=Math.atan2(y-41.4,x-17.4),d=Math.hypot((x-17.4)/5.6,(y-41.4)/3.1);return d+.10*Math.sin(a*3+1)+.05*Math.sin(a*7);};
  land.set((x,y,z)=>{const d=tarn(x,y),q=1-smooth(d,.94,1.30);if(q<=0)return z;const bed=6.62-1.35*(1-smooth(d,.30,1.02));return z+(Math.min(z,bed)-z)*q;});
  land.pond({id:'tarn',level:6.5,at:[17.4,41.4],reach:9});
  // The bores of the old river: polished rims, sheer sides, a floor of sand.
  land.set((x,y,z)=>{const {d,b}=bore(x,y);if(d>2.3)return z;const rim=lerp(RIM-.6*(1-smooth(d,1.05,1.7)),z,Math.max(smooth(d,1.7,2.3),smooth(y,82.2,83.6)));return d<1.3?Math.min(rim,lerp(b[3]+.1*d,rim,smooth(d,.80,1.3))):rim;});
  land.set((x,y,z)=>z-.72*(1-smooth(run(x,y),.35,2.1))*smooth(bore(x,y).d,1.15,1.5));
  // One stands a little over the rim there, and sees the whole of the fall and the pool.
  land.set((x,y,z)=>{const d=Math.hypot(x-61.3,(y-76.0)*1.3);if(y>74.6)return lerp(Math.max(z,7.35),z,smooth(d,1.0,3.4));return Math.abs(x-61.6)<4.2&&y>72.4?lerp(Math.min(z,y>73.5?6.1:4.0),z,smooth(Math.abs(x-61.6),2.4,4.2)):z;});
  // The wall between the first two is broken down; the great one has lost its side, and opens on the ledge below.
  land.bar([[46.9,77.0,5.0,.8],[48.6,77.2,4.9,.8],[50.3,77.5,4.25,.9]],{soft:.6});
  land.bar([[55.0,79.2,6.9,.9],[53.6,78.9,6.0,.9],[52.2,78.4,5.1,.9],[50.9,77.8,4.3,.9]],{soft:.7});
  land.bar([[72.6,76.9,6.8,.9],[72.2,78.2,5.9,.9],[71.0,79.4,4.9,.9],[70.4,80.4,4.7,1.0],[70.8,82.2,3.7,1.0],[71.2,84.2,2.7,1.0]],{soft:.8});
  land.pond({id:'bore-chain',level:4.55,at:[50.3,77.3],reach:5});
  land.pond({id:'bore-lone',level:3.95,at:[58.2,80.5],reach:4});
  // What the last fall struck out: a round of still water on the brink.
  land.set((x,y,z)=>{const d=Math.hypot((x-61.6)/2.5,(y-84.7)/1.35)+(fbm(x*.4,y*.4,2,561)-.5)*.3;return d>1.6?z:lerp(2.12+.42*d*d,Math.max(z,2.7),smooth(d,1.05,1.6));});
  land.pond({id:'last-pool',level:2.42,at:[61.6,84.6],reach:4});
  land.set(fallen);
  land.pond({id:'high-water',level:12.72,at:[12.6,25.2],reach:7});
  land.pools['high-water'].autoFlow=false; // the runnel out of it is the scene's
  land.bar([[12.4,27.4,12.45,.6],[12.3,29.0,12.68,.6],[12.5,30.4,12.35,.6],[12.9,32.2,11.2,.6],[13.3,34.4,9.2,.6],[13.8,36.4,7.7,.6],[14.2,37.8,6.8,.6]],{soft:.9});
  // What runs over goes down a groove of its own to the stream.
  land.set((x,y,z)=>{const n=nearest(RILL,x,y);return z-.17*(1-smooth(n.d,.3,1.2))*smooth(y,45.4,47)*(1-smooth(y,72,73));});
  // The last of it is a notch in the bank, down into the river.
  {const notch=curve([[27.4,72.4,1.95],[28.6,73.6,1.45],[30.2,74.7,.75],[31.8,75.4,-.05],[33.6,75.9,-.8]],.5);
    land.set((x,y,z)=>{const n=nearest(notch,x,y);if(n.d>2.6||n.s<=0&&n.d>1)return z;return Math.min(z,lerp(n.row[2],z,smooth(n.d,.55,2.3)));});}
  // The pool keeps the corner the fall has always dropped into.
  const pool=land.pools['deep-receiver'],row=old.map.water.find(w=>w.id==='deep-receiver'),have=new Set(pool.cells.map(String)),low=(i,j)=>Math.min(...[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>land.z[(j+b)*land.nx+i+a]))<-.02;
  for(const c of row.cells)if(!have.has(String(c))&&Math.hypot(land.X(c[0])+.5-60,land.Y(c[1])+.5-38)<9&&low(...c))pool.cells.push(c);

  const road=curve(ways.road,.75);
  const crags=()=>[
    // The neck.
    {id:'neck-north',form:'c04-te5',at:[47.4,57.4],half:[3.4,2.5,5.2],yaw:104,lean:-.04,step:.8},
    {id:'shore-stone',at:[78.8,57.8],half:[2.0,1.6,1.7],kind:'shelf',yaw:30,lean:.05,step:.45},
    {id:'bend-stone',form:'c04-te10',at:[96.4,62.4],half:[2.6,2.2,4.4],yaw:80,lean:.05,step:.7},
    {id:'tarn-a',at:[15.3,47.4],half:[1.8,1.1,2.1],yaw:12,lean:.06,rise:-.05,step:.46},{id:'tarn-b',at:[23.4,46.4],half:[1.7,1.1,2.4],yaw:-28,lean:-.06,rise:-.05,step:.46},
    {id:'islet-stone',at:[67.4,49.9],half:[1.1,.8,.8],kind:'shelf',yaw:-20,step:.32},
  ];
  const ground=(x,y)=>land.at(x,y),clear=(x,y,r)=>land.at(x,y,land.trail)>r+1.0&&stands.every(p=>Math.hypot(x-p[0],y-p[1])>r+1.2);
  const rocks=()=>[
    // A dry brow over the way up, and one under the old river's bed at the edge of everything.
    shelter('dry-brow',ground,{line:[[29.4,57.6],[33.6,57.0],[38.6,56.9],[43.0,57.8]],out:3.9,back:2.0,clear:3.3,rise:1.3,thick:2.3,floor:()=>3.0}),
    shelter('last-brow',ground,{line:[[45.4,84.2],[49.0,83.6],[52.8,84.0]],out:3.4,back:1.1,clear:3.1,rise:1.2,thick:2.4,floor:()=>2.45}),
    ...corestones('cores',ground,{rows:[
      // One that came down the west wall and never reached the ground.
      [8.0,56.4,2.3,{on:3.0,long:1.45,tall:.72,yaw:8}],[13.6,62.6,1.0],[12.0,64.4,.6],[12.4,75.0,1.4,{long:1.4,tall:.7}],[13.9,76.3,.7],[20.6,80.6,1.1,{split:true,yaw:30}],
      // On the knob of the shelf, one on another.
      [38.2,43.4,1.5,{long:1.3,tall:.62,yaw:-20}],[38.4,43.3,1.05,{on:1.75,long:1.35,tall:.7,yaw:40,tip:.10}],[42.6,45.4,.9],
      // Under the brow, and what has rolled to the road.
      [29.2,60.2,1.3,{split:true,yaw:50}],[44.4,59.6,.9],
      // The grindstone still lies in the largest bore.
      [68.9,79.6,.7,{long:1.1,tall:.85}],[75.4,80.8,1.2,{long:1.4,tall:.7}],[65.6,74.8,1.1,{tall:.9}],[54.6,76.2,1.4,{split:true,yaw:80}],
      // By the fall, wet through.
      [73.8,39.6,1.5,{tall:.7}],[76.4,43.2,.9],[78.0,44.0,.6],
      // Where the wood stands on the far bank.
      [82.4,68.6,1.7,{split:true,yaw:20}],[89.6,69.8,1.4,{tip:.12}],[90.9,70.9,.8],
      // Where the river turns under the old bed.
      [41.2,79.0,1.35,{long:1.35,tall:.62,yaw:24}],[43.0,79.9,.8,{tall:.7}],
      [82.0,82.4,1.45,{split:true,yaw:70}],[80.2,82.9,.6],
      // Come off the edge, and stayed on the first bench.
      [57.0,89.6,1.3,{long:1.5,tall:.6,yaw:20}],[63.4,88.6,.9],[65.0,89.8,1.5,{tall:.8,tip:.1}],[79.4,89.8,1.6,{long:1.4,tall:.66,yaw:-15}],
      // In the high valley and at the head of the fall.
      [15.4,27.4,1.9,{long:1.35,tall:.75,yaw:30}],[15.6,27.2,1.2,{on:2.3,long:1.3,tall:.6,yaw:80,tip:.08}],[17.8,29.0,.8],[43.0,26.2,1.3],[36.0,28.6,1.2]],
      clear:(x,y,r)=>x<9&&y<60||clear(x,y,r)}),
  ].map(b=>({...b,fixed:true}));
  // The peaks far down in the drop, seen only from the lens of a hawk, make room for the new
  // rocks; so does a boulder that hung on the bare cliff beside the high fall.
  const bodies=()=>old.map.terrainBodies.filter(b=>!/^abyss-[a-e]$|^west-knee$/.test(b.id)).map(b=>({...structuredClone(b),fixed:true})).concat(rocks());
  const props=()=>[
    // What someone set round the seal, and at the edge of the water.
    {id:'seal-offering',asset:'stone-offering-altar',x:51.8,y:56.0,rotation:1.4,scale:.9},{id:'seal-lamp',asset:'cave-oil-lamp',x:55.4,y:53.2,rotation:0,scale:1},{id:'seal-post',asset:'jangseung-worn',x:55.6,y:60.2,rotation:2.6,scale:1.0},
    {id:'neck-post',asset:'jangseung-quiet',x:44.6,y:62.2,rotation:.3,scale:1.2},{id:'neck-rope',asset:'ritual_rope',x:41.6,y:62.0,rotation:.2,scale:1},
    {id:'foot-post',asset:'jangseung-worn',x:21.4,y:66.6,rotation:.5,scale:1.2},{id:'foot-cairn',asset:'seonang-cairn',x:13.0,y:68.0,rotation:.3,scale:1.25},{id:'foot-lantern',asset:'stone_lantern',x:20.2,y:74.4,rotation:0,scale:1.1},
    {id:'shore-cairn',asset:'seonang-cairn',x:77.4,y:65.6,rotation:.8,scale:1.1},{id:'ledge-post',asset:'jangseung-quiet',x:88.0,y:52.8,rotation:-.9,scale:1.15},{id:'ledge-lamp',asset:'cave-oil-lamp',x:89.6,y:47.4,rotation:0,scale:1.1},
    ...[['rock_large',41.6,72.4,.8],['erratic',47.4,71.4,.8],['rock_small',36.6,70.2,1.1],['rock_small',28.0,79.4,1.0],['rock_small',36.9,85.0,1.2],['erratic',28.4,86.4,.8],['rock_small',33.6,93.0,1.1],['rock_large',58.8,60.4,.9],['rock_small',62.2,65.0,1.2],['erratic',71.6,63.6,.7],['rock_large',77.4,54.2,.9],['rock_small',57.0,49.6,1.1],['erratic',55.8,45.0,.8],['washstones',53.6,66.0,1],['washstones',49.0,69.6,1],['washstones',64.8,66.0,1]]
      .map(([asset,x,y,scale],i)=>({id:'stream-stone-'+i,asset,x,y,scale,rotation:i*1.9%6.28,slopeAdapt:true,loose:true})),
    {id:'stream-log',asset:'deadfall',x:40.2,y:73.6,rotation:.5,scale:.9,loose:true},{id:'shore-log',asset:'deadfall',x:69.4,y:68.6,rotation:1.2,scale:.95,loose:true},
    // Flat, dry and in the sun: somebody dried her socks here and forgot them.
    {id:'wash-stone',asset:'bedrock',x:63.2,y:70.7,rotation:.12,scale:.86,zOffset:-.24},
    // Pines where they close a view or stand against the light.
    ...[[11.2,79.2],[13.2,81.4],[10.4,83.8],[82.0,70.6],[88.8,71.9],[91.6,69.0],[92.6,73.4],[89.0,66.6],[28.2,48.4],[33.8,46.8],[35.6,48.1],[43.2,47.3],[46.0,48.3],[23.6,60.6],[26.0,63.0],[13.2,69.4]]
      .map(([x,y],i)=>({id:'stood-'+i,asset:i%3?'pine_b':'pine_a',x,y,rotation:i*2.3%6.28,scale:+(.95+.45*((i*7)%10)/10).toFixed(2),slopeAdapt:true,loose:true,...pineKind(5100+i*31)})),
    {id:'window-pine',asset:'act2-cliff-pine-b',x:58.2,y:75.7,rotation:1.2,scale:1.0,airborne:true,floor:true,z:+(land.at(58.2,75.7)-.2).toFixed(2)},
    {id:'last-pine',asset:'pine_a',x:75.4,y:87.0,rotation:2.6,scale:1.15,slopeAdapt:true,...pineKind(5207)},
    // Rooted in the broken edge, where nobody can cut them.
    ...[['act2-cliff-pine-b',56.2,88.6,.4,.95],['act2-cliff-pine-a',74.6,90.2,2.2,.9],['act2-cliff-pine-b',85.2,89.2,1.5,.85]].map(([asset,x,y,rotation,scale],i)=>({id:'edge-pine-'+i,asset,x,y,rotation,scale,airborne:true,floor:true,z:+(land.at(x,y)-.25).toFixed(2)})),
    // Somebody sat out the rain under the brow.
    {id:'last-cairn',asset:'seonang-cairn',x:56.2,y:85.6,rotation:.8,scale:.8},
    {id:'camp-log',asset:'cut-log',x:19.3,y:92.6,rotation:1.9,scale:1},
  ];
  const spots=()=>[
    ['start','물소리 나는 골짜기','',1.4],['neck','바위 목','두 바위 사이로 물안개가 새어 나온다.',1.5,'neck'],['receiver','물길진 바위','',2.0,'receiver'],['shore-shot','건너편 물가','',1.6,'shoreShot'],
    ['islet','못 가운데 너럭바위','',1.2,'islet'],['ledge','오른쪽 바위턱','',1.8,'ledge'],['upper-shot','골짜기 위 선반','',1.6,'upperShot'],
  ].map(([id,name,note,r,anchor])=>({id:'draft-anchor-'+id,name,note,r,at:at(anchor??id)}));
  return {
    base:old.map,aimed:['cleat','shotGap','waterfallFoot','basin'],land,play:[5,-52,112,85.7],seed:529071,crags,bodies,props,
    water:old.map.water.filter(w=>w.id!=='deep-receiver'),
    oldThings:e=>(e.y<44||e.x>96)&&!(e.asset.startsWith('pine')&&(Math.hypot(e.x-61,e.y-34)<5||Math.hypot(e.x-13.4,e.y-32.6)<3.4)),
    environment:{title:'폭포 틈의 한 발'},
    paint:(x,y,m,{slope,wet,n})=>{
      const main=nearest(road,x,y).d,seal=Math.hypot(x-54.0,y-55.4)/3.4+n;
      if(m==='rock')return m;
      const faint=faintAt(x,y);
      if(bareAt(x,y)>.5&&faint>.2)return 'rock';
      // The old bed is polished; soil has only come back where the wind leaves it.
      if(y>84&&x>38&&within(DROP,x,y)>-.6)return n>.16&&slope<30?'grass':'rock';
      if(x>27&&x<38.5&&y>75.6&&y<90)return x>36&&y>80&&n>.02?'grass':'rock';
      if(x>58.5&&x<67&&y>77&&y<84.4)return 'rock';
      if(x>43&&x<86&&y>74&&y<84){const {d}=bore(x,y);if(d<.8||run(x,y)<.8)return 'dirt';if(d<1.9)return 'rock';const c=current(x,y);return c.in>.4&&c.groove>.5&&n>-.12?'dirt':'rock';}
      if(valley(x,y)>.6&&x<17&&faint>.3&&wet<2.4)return 'rock';
      if(y>=61&&y<76&&m!=='path'&&nearest(RILL,x,y).d<.8+n)return 'rock';
  if(faint<.1&&main>2)return n>.02?'grass':'dirt';
      if(slope>33||wet<1.7+n*1.6)return 'rock';
      if(seal<.8)return 'path';
      // Nobody has worn a path up there: a line in the grass, here and there bare.
      if(x>12&&x<25&&y<61&&main>3)return nearest(RILL,x,y).d<.6||n>.17?'dirt':'grass';
      // Spray keeps the turf thin round the pool.
      if(wet<4+n*4&&x>49)return n>.06?'dirt':'rock';
      if((m==='path'||m==='dirt')&&main>2&&n>.08)return 'grass';
      return m;
    },
    // Spray, shade and cold rock: firs and ferns down in the gorge, hornbeam and maple where a little light gets in, birches
    // on the high shelf. The bed the old river polished has no soil yet, and carries nothing but what roots in its cracks.
    wood:(()=>{
      const polished=(x,y)=>x>43&&x<86&&y>73&&y<84.4,spray=(x,y)=>1-smooth(Math.hypot(x-61,y-43),7,20);
      // The mountain of the older map: what is neither its road, its water nor the lip of a cliff carries the wood on up.
      const [ox,oy]=old.map.grid.origin,c=old.map.grid.cellMeters,w=old.map.grid.width,flood=new Set(old.map.water.flatMap(r=>r.cells.map(([i,j])=>j*w+i))),
        about=(x,y,r,f)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(f(Math.floor((x-ox)/c)+i,Math.floor((y-oy)/c)+j))return true;return false;},
        carved=old.map.terrain.volumeSculpt?.cells??[0,0,-1,-1],kept_=(x,y)=>!about(x,y,3,(i,j)=>i>=carved[0]&&j>=carved[1]&&i<=carved[2]&&j<=carved[3])&&land.cliffAt(x,y)>1.9&&!about(x,y,1,(i,j)=>flood.has(j*w+i)||old.map.terrain.materials[j*w+i]==='path'||old.map.terrain.voidMask[j*w+i]);
      return {seed:5,again:()=>2,old:kept_,
        trees:(x,y,{slope,level,wet,stand})=>{
          if(bareAt(x,y)>.45||polished(x,y)||faintAt(x,y)<.1)return polished(x,y)?.05:.12;
          if(wet<1.5||Math.hypot(x-13.0,y-35.2)<3.2)return 0;
          const grove=.56+.60*smooth(stand,.34,.52);
          return Math.min(1,grove*(1-.45*spray(x,y))*(y>86&&x>38?.55:1)*(1+.2*smooth(slope,14,32)));
        },
        kind:(x,y,{level,brow,wet,damp},u,age)=>{
          const high=smooth(level,8,20),gorge=smooth(9-wet,0,6)+.5*smooth(-brow,.05,.8);
          return eco.pick({...eco.firs(1.15*gorge+.35*(1-high)+.25),...eco.hornbeams(.42*(1-high)),...eco.birches(1.1*high),...eco.oaks(.20*(1-high)*smooth(damp,.46,.6)),...eco.pines(.42+.9*smooth(brow,.15,.9)),'act3-maple-red':.16*(1-high)+.16*smooth(9-wet,0,6)},u);
        },
        size:(asset,{brow})=>(/fir/.test(asset)?1.04:.94)*(1-.18*smooth(brow,.4,1.5)),foot:eco.roots(),reach:{'act3-maple-red':.7},
        stones:eco.stones({base:.14,steep:.40,brow:.26,bare:bareAt}),
        under:eco.floor({fern:.85,sasa:.28,grass:.14,brush:.08,fallen:.018,seed:5,none:(x,y)=>polished(x,y)}),
      };})(),
    scene:()=>({woodland:true,bare:1,plunges:[[60.8,38.6,1.3,5.4]],water:{shallow:[.022,.036,.030],deep:[.005,.014,.013],open:.55}}),
    restSpot:l=>l.id==='rest-act1-05'?{...l,name:'폭포 아래 바위턱',rect:{x:10.4,y:83.6,width:13.4,height:13.0}}:l,
    story:()=>({spots:spots(),campaign:{schemaVersion:1,stage:5,mapId:'act1-05-cte3',anchors:ANCHORS,
      placements:{'cliff-cleat':'cleat','p-archer':'p-archer','p-mage':'p-mage'},
      actorSites:FOES,spawnSites:WAVES,waveSites:old.campaign.waveSites,approach:{event:'fall-seen',anchor:'neck',radius:6.5,also:['receiver-5','upperShot','shoreShot','ledge'],name:'붉은 실',note:'두 바위 사이로 들어갑니다.'},behaviors:BEHAVIORS,convoy:[],triggerRadii:{},
      rest:{type:'rest',locationId:'rest-act1-05',center:[16,89.7],heading:[.55,-.835],
        sockets:{campfire:[16,89.7],practice:[13.94,86.47],departure:[19.9,89.04],journal:[13.5,89.3]},arrival:{stand:[13.6,90.9],toward:[46,64]},
        camera:{eye:[13.3,93.75,4.75],target:[16.96,88.7,3.6],fov:49,portrait:{eye:[9.1,99.5,7.6],target:[16.3,88.7,3.2],fov:58}},
        departure:{route:[[15.01,88.27],[15.4,85.4],[16.0,80.4],[16.5,75.4],[16.6,71.4]]}}}}),
  };
}
