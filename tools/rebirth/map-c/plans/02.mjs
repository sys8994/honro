// 1막 2장 · 강 건너 상여길. The ridge 설오 walks bends round a loop of the river;
// the bier goes down the far bank, past a gate of rock, to the ferry.
// The river has lain elsewhere. High behind the east wall is a bend it left, with a pool that never
// drained and the cliff it undercut; below, a wood of willows it still floods; at the ferry the house
// places it took. A brook comes in from the east, and somebody set a mill on it.
import fs from 'node:fs';
import {createLand,kept,smooth,curve,nearest,within,fbm,lerp,hash} from '../land.mjs';
import {band} from '../crag.mjs';
import {bankFacing,fieldFacing} from '../fields.mjs';
import {erode,dome,fan,corestones} from '../../../../topview/editable/cte/landform/relief.mjs';
import {blockwork} from '../../../../topview/editable/cte/landform/landform.mjs';

const camp=JSON.parse(fs.readFileSync(new URL('./02-camp.json',import.meta.url))),old=kept(camp);
const grid={cellMeters:.8,cell:.8,width:110,height:138,origin:[0,0]};

// The river comes in from the south, runs under the ridge in a wide loop, is
// pressed between two walls at the rock gate and opens toward the ferry.
const RIVER=[[53,113,.55,5.0,5],[51,104,.45,5.0,5],[48.6,97.4,.75,4.8,4.6],[46.6,93.2,1.55,4.6,4.4],[43.6,88.6,.1,4.8,3.4],[39.8,83.4,-.6,4.9,3.0],[36.4,78.6,-.8,4.8,3.2],[37.8,74.6,.1,4.5,3.4],[41.4,71.4,1.02,4.5,3.6],
  [45.4,68.6,.1,4.2,3.6],[47.2,64.8,-.4,4.0,3.4],[46.6,60.6,-.4,4.0,3.2],[44.2,56.2,-.6,4.0,3.0],[42.0,52,-1.0,3.8,2.8],[40.5,47.6,-1.3,3.6,2.6],[40,42.6,-1.1,3.8,2.8],[39,38,-.3,4.4,3.4],[37,34.2,.5,5.0,4],[34.4,28.6,-.8,5.2,4.4],[32.2,22,-1.1,5.4,4.4],[31.1,14.6,-1.2,4.5,4],[31.8,7,-1.0,5.8,5],[33.4,-3,-1.0,6.6,5]];
// Out of the spring under the rock, held up for the wheel, under the road and over the shingle to the river.
const BROOK=[[80.6,82.4,6.5,1.0,1.2],[79.2,83.2,6.35,1.7,1.4],[76.6,84.5,6.25,2.4,1.5],[73.6,85.0,6.3,1.7,1.2],[72.2,85.2,3.3,1.5,1.3],[69.6,85.6,2.95,2.0,1.5],[66.2,85.2,2.85,1.2,1.4],[62.1,85.1,1.95,1.3,1.5],[59.4,86.0,1.95,1.4,1.7],[57.2,87.3,1.95,1.3,1.6],[55,89.7,1.45,1.5,1.7],[53.0,92.0,1.0,1.6,1.6]];
// Each event speaks when the bier has left the point before it: the ferry's pack
// is heard at the rock gate and comes up the open road while the bier goes down.
const convoy=['procession',[64.1,89.3],[62.05,85.1],'leftBasin',[58.8,76],'road-pressure',[55.4,63],'rightBasin','sniper-seen','right-cliff','last-flight',[44.5,30.5],[43.4,24],[45,18],'exit'];
const ANCHORS={start:[30.4,91.4],archerPerch:[32.8,88.9],overwatchMiddle:[27.4,57.0],overwatchFerry:[21.2,35.2],safeDescentUpper:[35.4,65.0],safeDescentLower:[22.6,12.2],
  leftBasin:[60.6,82],rightBasin:[53.2,56.4],rightShelf:[57.6,38.6],firstWing:'leftBasin',eastWing:[46.6,37],procession:[66.2,93],exit:[47,12],'procession-seen':[26.6,75.2],'road-pressure':[57.2,70],'sniper-seen':[50.2,49.6],'right-cliff':[48.4,43.4],'last-flight':[46.6,37],
  'marker-0':'archerPerch','marker-1':'procession','marker-2':'leftBasin','marker-3':'rightBasin','marker-4':'overwatchMiddle','marker-5':'eastWing','marker-6':'exit',
  leadBearer:[65.2,91.6],rearBearer:[67,94.3],priest:[67.7,92.3],family:[66.05,94.35]};
const at=name=>{let v=ANCHORS[name];while(typeof v==='string')v=ANCHORS[v];return v;};
const foe=(kind,role,x,y,look,more)=>({site:[x,y],kind,role,level:2,...(look&&{look}),...more});
// Watching, eating, waiting: nobody here has noticed 설오.
const FOES={
  'foe-0':foe('hound','E1',26.6,75.2,[44,84]),'foe-0-cluster':foe('hound','E1',25.0,73.6,[42,80]),
  'foe-3':foe('hound','E2',23.6,45.4,[27,43]),'foe-3-cluster':foe('stag','E2',22.6,41.8,[40,46]),
  'foe-5':foe('hound','E3',57.2,75.0,[60.5,82]),'foe-5-cluster':foe('hound','E3',59.4,73.4,[61,81]),'foe-2':foe('boar','E3',56.2,78.6,[60,84]),
  'foe-2-cluster':foe('ghost','E4',53.8,59.6,[53.4,56.4]),'foe-4':foe('hound','E4',54.9,55.4,[53.4,56.4]),'foe-4-cluster':foe('hound','E4',54.4,58.0,[53.4,56.4]),
  // Down at the water inside the loop, all four with their backs to the pool: seen whole from the brow.
  'eco-drink-a':foe('hound','E6',44.2,76.4,[46.6,77.6]),'eco-drink-b':foe('hound','E6',43.0,78.2,[41.0,79.4]),
  // On the hillside above the road, over the lip of the wall: what comes down on the bier from there comes down steeply.
  'eco-slope-a':foe('boar','E7',68.7,71.6,[62,75]),'eco-slope-b':foe('hound','E7',68.8,74.8,[61,79]),'eco-slope-d':foe('boar','E7',65.8,55.8,[56,58]),
  'foe-1':foe('crow','E5',36.4,81.8,null,{altitudeAt:'archerPerch',airOffset:1.8}),'foe-1-cluster':foe('crow','E5',47.2,39.4),
};
const WAVES={
  'road-pressure/0':foe('hound','R1',68.0,71.4,[60,74]),'road-pressure/1':foe('hound','R1',66.8,73.0,[60,75]),
  // Lying up behind the rock at the ferry, on the last bend.
  'last-flight/0':foe('hound','R3',57.4,5.4,[47,12]),'last-flight/1':foe('hound','R3',59.4,6.4,[47,12]),'last-flight/2':foe('boar','R3',60.4,8.0,[47,12]),
  'sniper-seen/0':foe('crow','R2',56.4,40.8),'sniper-seen/1':foe('bat','R2',57.6,42.6),
};
const wait=(anchor,radius)=>({mission:'wait',trigger:'approach',anchor,radius,after:'hunt'});
// The pack by the bier lies still until the first shot, the bier or he comes near:
// three were on him before he had learnt what his bow can do.
const BEHAVIORS={...Object.fromEntries(['foe-5','foe-5-cluster','foe-2'].map(k=>[k,wait('foe-5',14)])),'foe-0':wait('foe-0',9),'foe-0-cluster':wait('foe-0',9),'foe-3':wait('foe-3',12),'foe-3-cluster':wait('foe-3',12),
  'foe-2-cluster':wait('rightBasin',13),'foe-4':wait('rightBasin',13),'foe-4-cluster':wait('rightBasin',13),
  ...Object.fromEntries(['a','b'].map(k=>['eco-drink-'+k,wait('eco-drink-a',15)])),...Object.fromEntries(['a','b'].map(k=>['eco-slope-'+k,wait('road-pressure',11)])),'eco-slope-d':wait('rightBasin',10)};

// The bend the river left, from its upper mouth above the mill to the lip over the shelf.
const OLD=[[64.6,79.6,5.2,3.0],[67.6,74.8,7.6,3.6],[69.8,69.0,8.8,4.4],[70.2,62.6,8.85,5.2],[67.4,56.6,9.0,4.6],[62.6,51.4,9.3,3.8],[59.4,45.6,8.7,2.8]];
// Terraces that were a village. The upper one still carries a roof.
const LOWER=[[51.6,17.2],[54.4,14.8],[62.0,14.8],[62.0,20.0],[60.4,26.8],[56.2,28.4],[52.2,26.6]],UPPER=[[63.4,15.4],[67.2,13.8],[71.0,16.0],[72.0,21.4],[68.2,25.0],[64.0,23.4]];
// Plots round the head of a hollow: rings of level ground, each on its own bank. [reach from the hollow, height]
const FIELDS=[[73.2,17.4],[72.8,11.4],[74.2,6.4],[78.6,4.2],[84.4,5.0],[87,9],[87,19],[82.4,22.2],[76.4,22.6]],HOLLOW=[72.4,23.2],RINGS=[[0,8.9],[6.4,10.1],[10.6,11.35],[14.6,12.5]];
const ring=(x,y)=>Math.hypot(x-HOLLOW[0],y-HOLLOW[1])+(fbm(x*.13,y*.13,2,91)-.5)*4.2;
// The kiln on the south face of the spur, and the yard before it.
const KILN=[83.6,33.4,.78],YARD=[[79.4,42.6],[79.2,38.4],[81.2,36.9],[86.4,36.9],[87.4,40.0],[85.6,42.8]];
const WILLOWS=[[59.6,97.2,.72,.3],[67.0,99.8,.8,1.9],[66.4,105.6,.66,4],[48.6,80.6,.6,2.2],[55.0,80.0,.66,5.1],[38.0,21.4,.55,.9],[63.0,53.6,.62,2.6]];
const HIGH=[[8.4,60.5],24.6];

export default function(before){
  const land=createLand({grid,seed:211});
  const STANDS=[...Object.values(ANCHORS),...Object.values(FOES).map(f=>f.site),...Object.values(WAVES).map(f=>f.site)].filter(Array.isArray);
  const stood=(x,y)=>smooth(STANDS.reduce((d,p)=>Math.min(d,Math.hypot(x-p[0],y-p[1])),99),1.6,4);
  const near=(x,y)=>old.at(x,y);
  const mass=[
    ...[[0,112],[10,112],[20,112],[30,112],[0,102],[8,101],[17,101],[26,101],[34,101],[0,95],[9,95],[18,95]].map(([x,y])=>[x,y,near(x,Math.min(110,y))]),
    [40,112,9.4],[45,111,3.2],[41,104,8.6],[41,97.6,7.4],[37.8,93,11.6],
    // West: from the granite back the hill goes down north to a spur with the river on two sides.
    [0,86,17.5],[9,87,17.0],[17,87,15.4],[0,76,20],[7,78,17.4],[15.4,78,16.4],[17.0,84.8,16.2],[0,66,22],[15,67.6,15.4],[19,68,11.6],
    [0,56,22.5],[17,57,16.6],[0,46,20.5],[7,45,18.9],[15,46,15.8],[0,36,18.4],[7,36,17.2],[14.6,36,15.6],[0,26,15.4],[5,25,13.6],[13,26,12.4],[0,16,12.0],[6,14,9.4],[11,13.2,8.4],[0,6,8.5],[8,6,4.8],[16,6,2.6],[4,-3,5],[14,-3,2.2],[24,-3,1.6],
    [31.4,84.4,9.8],[28.6,80.4,8.6],[29.4,75,8.6],[31.6,72.2,6.2],[34.6,61.6,4.6],[31.4,57,9.4],[36.4,55,2.6],[29.6,49.6,8.8],[35.4,47,2.4],[27.6,42,8.4],[34,40,2.4],[25.8,34.4,8.2],[31,33.4,2.0],[24.2,28,5.4],[25.4,21,2.4],
    // Inside the bend and down the far bank.
    [47,86,2.0],[50,80,2.1],[46,77.4,2.0],[53,74,2.5],[55.6,92,2.4],[57.6,100,2.9],[62,100,2.4],[59.5,108,2.9],[63.6,105,2.6],
    [67.6,103,3.9],[74,107,5.4],[84,110,7.6],[88,98,9.2],
    // The spur between the road and the brook, the brook's valley, the wall north of it.
    [72,92.6,5.2],[78,96,7.8],[84,92,10.6],[77.4,90.4,8.0],[69,88.6,4.6],[69.6,82.6,4.3],[73.4,79.0,6.0],[77.4,81,7.1],[79.6,87.2,7.6],[83,84.4,9.8],[74.4,76.4,9.6],[79,76.4,12.8],[85,75.4,14.6],[89,77,15],
    // The rim of the old bend toward the road, and the hill behind it.
    [61.4,74.6,3.7],[63.4,72.8,4.6],[65.4,72.2,6.4],[64.0,66.6,8.3],[64.2,61.8,9.3],[62.4,57.4,10.2],[60.2,64.2,4.8],[80,69,15.6],[89,68,16.5],[81.4,60,16.2],[89,58,18.5],[85,54,19.4],[77,51,17.4],[89,48,20],[83,43,18.6],[70,44,14.8],[65,43,12.6],[89,38,18.8],[77.6,34,15.4],[67,34.6,12.0],
    [57.4,57.6,4.6],[54.4,49.4,5.6],[56.8,48,8.6],[52,42.4,4.4],[56.2,42.6,7.8],[62.4,37.6,10.2],
    // The ferry's side.
    [49.6,34,2.9],[54.4,30,5.0],[61,29.4,7.6],[56,22.6,4.7],[67.6,19.4,8.1],[48.6,24,2.6],[58,13.6,4.0],[63.6,10.6,6.0],[71,28.6,11.2],[76,20,9.2],[80,30,16.6],[85,29.6,17.8],[84.6,25,14.4],[85,17,12.2],[74,9,11.2],[89,28,18.2],[89,17,13.6],[89,6,13],[52,12,2.8],[58,6.6,4.0],[49,3,2.5],[57,-3,4.2],[66,-3,6.4],[76,-3,10.4],[89,-3,12.4],[40.4,20,1.7],[40.6,8,1.6],[41,-3,1.4],
  ];
  // Where feet go. [x,y,z,half width]
  const ways={
    ridge:[[30.8,104.5,near(30.8,104.5),1.3],[30.6,98,near(30.6,98),1.4],[30.4,91.4,13.0,1.6],[27.0,88.2,13.3,1.4],[23.0,84.6,13.6,1.4],[21.2,79.4,13.1,1.4],[22.4,75.0,12.3,1.4],[22.2,70.6,10.7,1.3],[23.6,66.8,9.7,1.3],[23.4,62.4,11.4,1.3],[25.0,58.4,13.0,1.4],[24.8,53.0,13.3,1.4],[22.6,47.4,13.0,1.3],[21.0,41.2,13.2,1.4],[20.6,35.4,13.3,1.4],[18.6,30.0,11.8,1.3],[18.0,25.2,9.6,1.3],[20.2,20.8,7.0,1.3],[20.0,16.0,4.5,1.3],[22.4,12.6,2.6,1.4],[25.6,13.5,2.05,1.4]],
    brow:[[30.4,91.4,13.0,1.6],[32.8,88.9,13.1,1.7]],
    rim:[[22.4,75.0,12.3,1.4],[26.6,75.0,12.2,1.5]],
    middle:[[25.0,58.4,13.0,1.4],[27.4,57.0,13.2,1.5]],
    gully:[[23.6,66.8,9.7,1.3],[27.6,66.4,8.2,1.2],[31.8,65.8,5.9,1.2],[35.4,65.0,4.1,1.4],[39.4,63.4,2.9,1.4],[41.8,62.7,2.7,1.5]],
    ford:[[35.4,65.0,4.1,1.2],[37.8,68.0,2.3,1.1],[39.2,70.2,1.4,1.1]],
    // From the ford one can go on, close under the cliff, past the stone that stands in the water.
    cove:[[37.8,68.0,2.2,.9],[36.2,69.6,1.7,.8],[34.6,71.3,1.6,.8],[33.4,73.2,1.55,.9],[32.7,75.6,1.6,1.4]],
    ledge:[[24.8,53.0,13.3,1.2],[28.0,50.6,11.0,1.0],[29.6,46.0,8.2,1.0],[31.4,42.0,5.4,1.0],[32.0,39.0,3.85,1.0],[33.4,36.6,2.35,1.0],[34.5,34.2,1.0,1.1]],
    // Up on the back of the mountain, along it over the river of stones, and down by the graves.
    high:[[21.2,79.4,13.1,1.1],[17.0,81.2,14.5,.9],[12.4,78.6,16.6,.9],[9.6,73.6,19.0,.9],[9.4,67.6,22.0,.9],[8.4,61.6,24.5,1.3],[9.2,55.4,22.6,.9],[10.6,49.6,19.8,.9],[11.4,43.4,17.8,.9],[11.8,37.0,16.8,.9],[11.2,30.4,14.6,.9],[9.8,24.8,12.0,.9],[9.4,20.8,10.4,1.2],[12.4,20.4,10.3,1.0],[14.2,18.6,9.6,.9],[16.0,15.2,7.5,.9],[17.2,11.6,5.4,.9],[19.6,10.8,4.0,1.1],[22.4,12.6,2.5,1.3]],
    saddle:[[11.2,30.4,14.6,.9],[14.8,27.6,12.2,.9],[18.0,25.2,9.6,1.1]],
    road:[[79.4,115,7.6,1.9],[79.3,109.8,6.7,1.9],[78.2,105.6,5.7,1.9],[76.0,102.0,4.95,1.9],[73,99,4.4,1.9],[66.2,93,3.7,2.1],[63.6,88.0,3.45,2.0],[60.6,82,3.3,2.0],[58.8,76,3.1,1.9],[57.2,70,3.0,1.9],[55.4,63,2.95,1.8],[53.2,56.4,2.85,1.8],[50.2,49.6,2.95,1.8],[48.4,43.4,2.8,1.8],[46.6,37,2.4,1.8],[44.5,30.5,2.05,1.9],[43.4,24,1.9,1.9],[45,18,1.95,2.0],[47,12,2.25,2.2],[46.8,8.6,2.0,2.0],[44.8,5.6,1.5,1.8],[41.8,4.2,.95,1.7],[38.8,3.6,.35,1.5]],
    far:[[52.0,61.8,2.7,1.5],[55.4,63,2.95,1.6]],
    ferry:[[36.6,15.2,2.05,1.5],[40.6,16.6,1.95,1.5],[45,18,1.95,1.6]],
    // The dry bed.
    shelf:[[46.6,37,2.4,1.2],[50.4,33.8,3.8,1.1],[54.4,34.8,6.0,1.1],[57.6,38.6,7.6,1.3],[58.6,44.4,8.5,1.2],[60.6,49.8,9.3,1.3],[65.0,55.4,9.1,1.1],[67.6,61.6,9.0,1.1],[68.4,68.6,8.8,1.1],[67.4,74.6,7.4,1.1],[65.0,79.6,5.0,1.1],[60.6,82,3.3,1.4]],
    bier:[[68.2,69.6,8.8,1.0],[70.8,71.2,9.0,1.0],[73.2,71.4,9.1,1.2]],
    // The mill, the pond over it, the spring, and up the end of the wall to the top of the hill.
    mill:[[65.0,79.6,5.0,1.0],[65.2,78.0,5.3,.7],[66.8,77.4,5.5,.6],[69.0,78.4,5.1,.8],[72.2,78.9,5.7,.9],[75.8,80.4,7.1,1.0],[79.6,79.8,8.9,1.1],[82.2,78.0,10.4,.9],[82.6,73.6,12.8,.9],[80.8,69.0,15.2,.9],[80.2,64.6,16.2,1.0],[80.0,60.0,15.2,1.0],[79.0,55.4,16.6,1.0],[77.0,50.0,17.8,1.0],[73.6,45.6,18.4,1.0],[70.4,43.2,18.9,1.4]],
    fields:[[66.2,93,3.7,1.2],[69.6,89.8,4.8,1.0],[73.4,88.6,6.2,.9],[73.8,85.0,6.45,.9],[74.4,82.2,6.85,.9],[75.8,80.4,7.1,.9]],
    // Off the gate rock by its back, to the houses.
    back:[[73.6,45.6,18.4,1.0],[76.2,41.6,16.8,1.0],[76.2,37.0,15.0,.9],[74.4,32.6,13.0,.9],[71.4,28.8,11.1,1.1],[68.6,25.0,9.4,1.0],[67.0,21.0,8.1,1.3],[62.4,20.8,6.6,1.0],[57.6,22.4,4.8,1.2],[52.4,21.8,3.8,1.2],[48.4,20.6,2.6,1.2],[44.4,20.4,1.95,1.2]],
    over:[[71.4,28.8,11.1,1.0],[67.6,31.0,10.9,1.0],[64.0,33.2,10.3,1.0],[60.4,35.6,8.8,1.0],[57.6,38.6,7.6,1.1]],
    // Down among the willows and along the shingle.
    willows:[[66.2,93,3.7,1.2],[63.0,97.4,3.05,1.0],[59.6,101.4,3.0,1.0],[57.4,97.0,2.8,1.0],[58.2,92.0,2.6,1.0],[57.6,87.4,2.1,.8],[55.6,84.2,2.3,1.0],[51.6,81.6,2.0,1.1],[51.6,77.6,2.25,1.1],[55.0,73.8,2.75,1.1],[58.2,73.4,3.0,1.2]],
    // Over the spur from the road, and the mill lies below.
    spur:[[76.6,102.8,5.1,1.2],[78.4,101.2,6.0,1.0],[79.4,98.4,7.6,1.0],[79.6,93.0,9.2,1.1],[80.4,88.2,8.8,.9],[80.6,84.2,8.95,.9],[79.6,79.8,8.9,1.0]],
    plots:[[67.0,21.0,8.1,1.0],[70.4,20.9,8.4,.9],[73.8,20.4,8.9,.9],[77.6,20.6,9.3,.9],[80.6,19.0,10.3,.9],[82.6,16.0,11.2,.9],[82.8,12.2,12.0,.9],[80.6,8.8,12.5,.9],[76.6,7.2,12.3,.9]],
    // On over the brow of the plots and down to the boats.
    north:[[76.6,7.2,12.3,.9],[73.0,6.0,10.9,.9],[69.4,5.2,9.0,.9],[65.6,4.8,7.0,.9],[61.6,4.6,5.2,1.0],[57.4,5.2,4.0,1.1],[53.4,6.4,3.0,1.0],[50.4,7.6,2.35,1.0],[46.8,8.6,2.0,1.2]],
    // From the gate rock's back to a kiln in the wood, over the spur beside it and down into the plots.
    kiln:[[76.2,41.6,16.8,.9],[79.2,41.4,16.1,.9],[82.4,39.6,15.7,1.3],[80.2,36.6,16.0,.9],[79.4,32.6,16.9,.9],[80.0,28.4,15.8,.9],[80.8,24.2,13.2,.9],[80.6,19.0,10.3,.9]],
    // A pulpit of rock over the old bend.
    pulpit:[[77.0,50.0,17.8,.9],[74.4,51.0,16.0,.8],[71.8,52.6,14.8,1.2]],
    spit:[[43.4,25.4,1.9,1.2],[39.6,25.6,.95,1.1],[36.0,23.2,.75,1.3]],
  };
  const points=[...mass,...Object.values(ways).flatMap(l=>l.filter((_,i)=>i%2===0||l.length<5).map(p=>p.slice(0,3)))];
  land.keep((x,y)=>old.at(x,y),(x,y)=>smooth(y,94.5,99)*(1-smooth(x,39,44)));
  land.plate(points);
  for(const [name,line] of Object.entries(ways))land.way(line,{name,cart:name==='road',quiet:!['ridge','brow','rim','middle','gully','ford','ledge','road','far','ferry'].includes(name)});
  const trail=(x,y)=>land.at(x,y,land.trail);
  const lay=form=>land.set((x,y,z)=>form(x,y,z,{way:trail(x,y)}));
  // Granite: the back over the ridge, and the rock the road's gate is cut under.
  const back=dome({at:[7.4,62.4],r:[13.5,7.6],yaw:80,rise:3.6,sheets:3,lift:1.5,seed:5,keep:.5}),nose=dome({at:[16.4,76.0],r:[4.4,2.7],yaw:78,rise:1.7,sheets:2,lift:.9,seed:13,keep:.3}),gate=dome({at:[69.6,44.6],r:[6.6,6.0],yaw:66,rise:4.4,sheets:3,lift:1.5,seed:9,keep:.4});
  lay(back);lay(nose);lay(gate);
  // Cliffs. Heading north the west side stands higher; heading south, the east.
  land.wall([[39.6,99],[37.4,93.6],[36.2,89.4],[34.2,86.4],[30.6,85.2],[27.4,83.0],[26.6,79.4],[28.8,76.8],[29.2,73.0]],{lift:5.2,soft:1.1,reach:5.4,ragged:1.7});
  land.wall([[32.0,62.4],[30.8,58.6],[29.8,54.6]],{lift:5,soft:1.1,reach:5});
  land.wall([[27.6,48.6],[25.8,43.6],[24.8,38.8],[23.8,33.6],[22.6,28.8]],{lift:4.6,soft:1.1,reach:4.6});
  land.wall([[35.0,58.6],[33.8,53.4],[33.0,48.0]],{lift:2.4,soft:.9,reach:3.2});
  land.wall([[18.6,71.6],[18.4,75],[18.6,79.2]].reverse(),{lift:2.6,soft:1.0,reach:4.4,clear:2.2}).wall([[18.2,82.2],[18.6,86.4],[19.6,90]].reverse(),{lift:2.6,soft:1.0,reach:4.4,clear:2.2});
  land.wall([[18.8,59.6],[17.4,54.0],[17.0,49.0]],{lift:3.6,soft:1.2,reach:5});
  land.wall([[16.6,40.6],[15.8,36.0],[14.8,31.6]],{lift:3.0,soft:1.2,reach:5});
  land.wall([[51.6,39.6],[52.4,45.0],[53.8,50.0],[56.8,54.6],[59.6,58.6],[61.0,60.8]],{lift:5,soft:1.0,reach:4.6});
  // The river stood against this one for a long time.
  land.wall([[77.0,65.0],[77.4,69.0],[76.6,74.0],[73.6,77.2]],{lift:5.6,soft:.8,reach:5,ragged:1.5,clear:1.9});
  land.wall([[73.4,76.6],[76.6,77.4],[80.0,76.4],[84.6,77.4],[88,76]].reverse(),{lift:3.4,soft:.8,reach:4.4,ragged:1.3,clear:1.8});
  // The step from the road down to the ground the river floods.
  land.wall([[53.0,69.6],[55.0,75.6],[57.6,80.2],[59.0,83.0]],{lift:.9,soft:.5,reach:3,ragged:.9,clear:1.8}).wall([[60.2,88.4],[62.0,93.6],[65.4,98.6],[67.6,105]],{lift:1.0,soft:.6,reach:3,ragged:.9,clear:1.8});
  // At the ferry the river cut a bank once, and boats were drawn up under it.
  land.wall([[56.0,-2],[54.0,2.4],[53.2,6.4],[54.4,9.4],[57.6,11.6]],{lift:2.1,soft:.4,reach:3.6,ragged:.7,clear:1.4});
  // The dry bed: level, wide, one side low and the other undercut.
  const bed=curve(OLD,.7);
  // The wall over it, in four masses: a buttress with a flat head, a gully that broke through the brow and
  // threw its stones into the water, a wall, and the bank over the bier-house. [y, foot x, run, brow]
  const FACE=[[43.6,64.6,2.4,15.6],[46.4,66.2,2.6,16.6],[48.6,67.8,2.0,15.0],[50.4,69.0,1.5,14.7],[53.2,69.2,1.5,14.7],[55.0,70.4,1.8,14.4],[56.6,73.6,2.4,14.6],[58.2,75.4,3.6,14.2],[60.4,75.8,4.2,14.4],[62.0,74.8,2.6,15.4],[64.6,75.0,1.7,16.0],[67.0,75.6,1.8,15.6]];
  const face=y=>{let i=1;while(i<FACE.length-1&&FACE[i][0]<y)i++;const a=FACE[i-1],b=FACE[i],t=smooth(y,a[0],b[0]);return a.map((v,k)=>lerp(v,b[k],t));};
  const joint=y=>[[47.3,.8,.35],[51.9,1.0,.5],[54.2,.6,.3],[63.3,.9,.4],[65.6,.6,.7]].reduce((s,[at,d,w])=>s+d*Math.max(0,1-Math.abs(y-at)/w),0);
  const cut=(x,y)=>smooth(y,43.2,46)*(1-smooth(y,64.4,67.4))*smooth(x,62.5,65)*(1-smooth(x,78.6,81));
  const wall=()=>land.set((x,y,z)=>{const e=cut(x,y);if(e<=0)return z;const [,foot0,run,brow]=face(y),foot=foot0+(fbm(x*.21+3,y*.34,3,71)-.5)*1.3+joint(y),t=(x-foot)/run;
    // Talus at the foot, a step half way that wanders, and the ground of the hill behind.
    const step=.42+.25*(fbm(y*.23,4.1,2,73)-.5),k=t<=0?0:t>=1?1:t<step?smooth(t,0,step*.8)*.55:.55+.45*smooth(t,step+.12,1);
    const low=Math.min(z,9.0+.9*smooth(t,-.9,0)*smooth(fbm(x*.3,y*.3,2,75),.42,.6)),high=lerp(brow,Math.max(z,brow),smooth(x,foot+run+.6,foot+run+4.2));
    return lerp(z,t<=0?low:lerp(low,high,k),e*smooth(trail(x,y),.7,2.0));});
  land.set((x,y,z)=>{const q=nearest(bed,x,y),half=q.row[3]+(fbm(x*.2,y*.2,2,31)-.5)*1.8,k=1-smooth(q.d,half,half+2.6);return k<=0?z:lerp(z,Math.min(z,q.row[2]+.5*smooth(q.d,half*.4,half)+(fbm(x*.5,y*.5,2,33)-.5)*.3),k);});
  land.weather({swell:.8,rib:1,bed:.6,hold:12,mask:(x,y)=>(1-.65*smooth(8-Math.min(...RIVER.map(r=>Math.hypot(x-r[0],y-r[1])-r[3])),0,8))*(1-.8*smooth(3-nearest(bed,x,y).d+nearest(bed,x,y).row[3],0,3))});
  // Water on every slope nobody walks: gullies between spurs, and where the stone is in beds, ledges.
  const lawn=[LOWER,UPPER,FIELDS],dry=(x,y)=>stood(x,y)*smooth(trail(x,y),2.2,6)*Math.min(1,smooth(Math.min(...lawn.map(p=>-within(p,x,y))),.6,3))*smooth(Math.min(...[...RIVER,...BROOK].map(r=>Math.hypot(x-r[0],y-r[1])-r[3])),2,6);
  erode(land.z,land,{keep:(k,x,y)=>x<40&&y>90?0:dry(x,y)*(1-cut(x,y))*(1-.8*nose.bare(x,y))*(1-.8*back.bare(x,y))*(1-.8*gate.bare(x,y)),deep:4.2,force:1.25,spread:.9,least:5,seed:17,beds:{thick:2.3,hard:.2,soft:1,dip:[.05,-.03],fold:2}});
  const was=Float64Array.from(land.z),grade=(x,y)=>Math.hypot(land.at(x+1.6,y,was)-land.at(x-1.6,y,was),land.at(x,y+1.6,was)-land.at(x,y-1.6,was))/3.2;
  land.set(blockwork((x,y)=>land.at(x,y,was),{rise:1.5,size:[3.8,2.4],yaw:62,dip:[.05,-.03],settle:.3,tilt:.05,cleft:1.1,seed:23,where:(x,y)=>x<42&&y>90?0:stood(x,y)*(1-cut(x,y))*smooth(fbm(x*.09,y*.09,2,57),.46,.60)*smooth(grade(x,y),.85,1.15)*smooth(trail(x,y),1.7,3)}));
  wall();
  land.fields.push({poly:FIELDS,rise:1.2});
  land.set((x,y,z)=>{const d=within(FIELDS,x,y);if(d<-2.2)return z;const q=ring(x,y);let to=RINGS[0][1];RINGS.forEach(([from,level],i)=>{if(i)to=lerp(to,level,smooth(q,from-.45,from+.45));});return lerp(z,to+(x-79)*.012,smooth(d,-2.2,.6)*smooth(trail(x,y),.9,2.0));});
  // The kiln climbs the spur; before it a yard, trodden hard.
  land.level(YARD,15.7,{soft:1.3,ragged:.5});
  land.set((x,y,z)=>{const [kx,ky,k]=KILN,a=Math.abs(x-kx),v=y-ky,half=4.9*k,d=Math.max(a-2.0*k,Math.abs(v)-half);return d>1.6?z:lerp(15.7+1.7*k*Math.max(0,Math.min(1,(half-v)/(2*half))),z,smooth(d,.1,1.6));});
  // House places cut into the slope.
  land.level(LOWER,4.7,{soft:.8,ragged:.35}).level(UPPER,8.1,{soft:.8,ragged:.35}).level([[4.6,20.6],[7.0,15.4],[12.4,16.4],[13.0,21.0],[9.0,23.4]],(x,y)=>10.5-(18.5-y)*-.02,{soft:1.8,ragged:.6}).level([[65.6,80.4],[70.8,78.6],[73.4,80.0],[72.6,82.8],[66.4,83.2]],4.8,{soft:1.0,ragged:.4});
  lay(fan({at:[13.4,45.2],r:7.4,rise:1.1,to:12,open:120,seed:3}));
  land.clearing(30.8,91.0,13.0,3.4,{firm:.7}).clearing(27.2,57.4,13.15,3.0).clearing(21.2,35.6,13.3,3.0).clearing(60.4,49.6,9.3,2.8).clearing(57.6,38.8,7.6,2.8).clearing(66.4,93.2,3.7,4.6,{firm:.8}).clearing(34.6,92.8,12.55,3.0).clearing(53.6,56.4,2.85,3.6).clearing(47,12,2.25,4.6).clearing(25.6,75,12.2,2.8)
    .clearing(HIGH[0][0],HIGH[0][1],HIGH[1],2.2,{firm:.7}).clearing(70.4,43.4,18.9,2.2,{firm:.7}).clearing(9.4,18.8,10.4,3.0).clearing(73.0,71.0,9.1,3.3);
  land.tread();
  land.stream(RIVER,{rough:1.4});
  land.stream(BROOK,{rough:.5,bowl:.16});
  // Gravel dropped on the inside of the loop, and a spit below the gate.
  land.bar([[42.8,79.8,1.55,1.6],[42.4,77.2,1.5,1.9],[45.0,75.0,1.6,1.6]]).bar([[36.8,41.2,.95,1.1],[36.2,37.6,.95,1.5],[35.2,33.6,.9,1.5]]).bar([[32.0,39.0,3.85,.9],[33.4,36.6,2.35,.9],[34.5,34.2,1.0,1.1]],{soft:1.2}).bar([[52.2,83.6,2.0,1.6],[50.6,85.6,1.9,1.2]]);
  land.bar([[41.6,26.4,1.5,1.2],[38.4,25.4,.8,1.5],[35.4,22.6,.7,1.9],[34.4,18.8,.55,1.2]],{soft:1.5});
  // What floods leave across the inside of the bend: ridges of shingle with a channel between them.
  land.set((x,y,z)=>{const d=Math.hypot(x-39.5,y-81)+(fbm(x*.16,y*.16,2,41)-.5)*3,k=smooth(d,8.6,10)*(1-smooth(d,16,18))*smooth(x,45,47)*smooth(land.at(x,y,land.wet),1,2.4)*smooth(y,71,74)*(1-smooth(y,84,87));return z+k*(.38*Math.sin(d*2.0)-.08);});
  land.bar([[45.4,6.2,1.7,1.7],[43.2,4.8,1.2,1.8],[41.0,4.0,.75,1.9],[38.6,3.4,.22,1.8],[36.8,3.0,-.15,1.4]],{soft:1.8});
  // Below the boats the river drops what it carries: a bar with two mouths in it.
  land.set((x,y,z)=>{if(y>5||x<20||x>42)return z;const k=smooth(2.7+(fbm(x*.33,7.7,2,81)-.5)*3-y,-.7,.8),gap=Math.max(...[29.2,35.6].map(c=>1-smooth(Math.abs(x-c-y*.25),.7,1.7)));return lerp(z,Math.max(z,.5+(fbm(x*.5,y*.5,2,83)-.5)*.5),k*(1-gap));});
  land.shelf(28.7,72.1,1.0);
  land.bar([[37.0,68.9,1.9,.8],[36.0,69.8,1.62,.75],[34.8,71.2,1.55,.8],[33.7,72.9,1.52,.9],[32.9,75.0,1.55,1.5],[32.5,77.2,1.6,1.8],[32.7,79.0,1.5,1.2]],{soft:1.0}).bar([[36.5,73.0,1.5,1.9],[36.7,74.6,1.45,1.9]],{soft:.7});
  land.ease();
  land.bridge({id:'willow-bridge',start:[42.2,62.7],end:[51.6,61.7],width:2.18,z:2.7,style:'timber',strength:.188});
  land.bridge({id:'ferry-bridge',start:[26,13.55],end:[36.05,15.15],width:2.25,z:2.05,style:'seop',ramp:4});
  land.bridge({id:'mill-bridge',start:[63.3,87.6],end:[60.8,82.6],width:2.9,z:3.4,style:'granite',ramp:1.5});
  land.pool({id:'south-reach',level:1.75,at:[51,104],sill:[46.6,93.2],flow:[-.2,-.5]});
  land.pool({id:'loop-pool',level:1.2,at:[36.8,79],sill:[41.4,71.4],flow:[.2,-.5]});
  land.pool({id:'gate-pool',level:.68,at:[40.6,48.4],sill:[37,34.2],flow:[-.2,-.5]});
  land.pool({id:'north-reach',level:.2,at:[31.4,15],sill:[33.4,-3],flow:[0,-.5]});
  // The brook, step by step; nowhere deeper than a knee. Its banks hold it.
  const brook=curve(BROOK,.7),banks=[[77.6,7.1],[73.4,7.0],[71.2,3.7],[65.8,3.6],[63.4,2.7],[56.6,2.6],[50,2.05]];
  land.set((x,y,z)=>{const q=nearest(brook,x,y),half=q.row[3];if(x<54.6||x>84||q.d<half+.9||q.d>half+4.4)return z;const bank=banks.find(b=>q.row[0]>=b[0])?.[1]??0;return Math.max(z,bank-.25*smooth(q.d,half+3,half+4.4));});
  // What stands, stands level.
  for(const [x,y,r] of [[70.9,68.9,.7],[20.6,9.0,.9],[66.6,79.4,1.7],[78.4,80.7,.8],[67.0,16.6,3.4],[70.4,18.2,1.2],[64.4,22.8,1.7],[70.2,22.8,1.7],[72.7,102.5,.8],[80.6,101.4,.8],[86.0,38.9,1.3],[80.6,42.4,1.0],[80.4,39.0,1.2],[84.9,41.6,.6],[77.0,31.2,2.0],[62.6,46.8,2.4],[62.8,1.4,1.6],[41.7,7.3,.7],[43.4,10.6,1.1],[60.6,10.2,1.6],[63.6,11.6,1.6],[70.4,51.0,.8],[85.0,14.6,.7],[81.8,95.4,1.4],[76.6,93.6,1.6],[60.8,69.6,1.0],[61.9,71.4,.8],...WILLOWS.map(w=>[w[0],w[1],.7+1.2*w[2]])])land.shelf(x,y,r);
  land.level([[4.0,21.8],[4.4,14.4],[9,13.4],[13.0,14.4],[12.6,19.4],[9.4,23]],10.4,{soft:1.1,ragged:.3});
  const still=Float64Array.from(land.z);
  land.pool({id:'mill-pond',on:1,level:6.68,at:[76.2,84.6],sill:[73.6,85.0],flow:[-.3,0]});
  land.pool({id:'mill-race',on:1,level:3.24,at:[69.6,85.6],sill:[67.8,85.4],flow:[-.4,0]});
  land.pool({id:'bridge-run',on:1,level:2.26,at:[61.9,85.1],sill:[59.8,85.9],flow:[-.4,.1]});
  // A sill is a line right across the land; past the brook's own banks nothing of it stays.
  for(let k=0;k<land.z.length;k++){const q=nearest(brook,land.X(k%land.nx),land.Y((k/land.nx)|0));const x=q.row[0],wide=q.row[3];if(q.d>wide+4.4)land.z[k]=still[k];
    else if(x<59.1&&x>53.4){const bed=x>56?1.88+.02*(x-56):lerp(1.6,1.88,(x-53.4)/2.6),mid=q.d<wide*.85;land.z[k]=mid?bed:Math.max(land.z[k],2.3-.35*smooth(q.d,wide+3.2,wide+4.4));}}
  // Both heads of the bridge, level again.
  {const [[ax,ay],[bx,by]]=[[63.3,87.6],[60.8,82.6]],L=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/L,uy=(by-ay)/L;land.set((x,y,z)=>{const a=(x-ax)*ux+(y-ay)*uy,c=Math.abs((x-ax)*-uy+(y-ay)*ux);return c<2.5&&(a>-2.4&&a<.95||a>L-.95&&a<L+2.4)?3.4:c<2.6&&a>=.95&&a<=L-.95?Math.min(z,3.05):z;});}
  // Two waters that do not run: the last of the old river, and what the floods leave behind the levee.
  // The old river's last water: one long pool in under the wall, and a shallow thread down the middle of the gravel.
  const POOLS={'old-water':[[[74.0,65.6,.5],[73.6,63.0,1.2],[73.2,60.2,1.5],[71.6,57.8,1.5],[69.4,56.0,1.0],[67.6,53.8,.7],[66.8,51.4,.45]],.7],'old-pool':[[[65.8,67.0,.35],[65.4,65.6,.6],[65.2,63.8,1.0],[64.4,61.0,.8],[63.8,58.6,.4]],.32]};
  for(const [id,[line,deep]] of Object.entries(POOLS)){const l=curve(line,.5);
    land.set((x,y,z)=>{const q=nearest(l,x,y),half=q.row[2],d=q.d+(fbm(x*.6,y*.6,2,47)-.5)*.5;return d>half+2.6?z:d<half?Math.min(z,8.68-deep*(1-.6*(Math.max(0,d)/half)**2)):d<half+.9?Math.max(8.68-deep*.4+(d-half)*.6,Math.min(z,8.86)):Math.max(8.86-.5*smooth(d,half+1.7,half+2.6),Math.min(z,lerp(8.86,Math.max(8.86,z),smooth(d,half+.9,half+2.6))));});
    const m=l[l.length>>1];land.pond({id,level:8.68,at:[m[0],m[1]],reach:14});}
  land.set((x,y,z)=>z-.9*(1-smooth(Math.hypot((x-63.6)/1.3,(y-103.2)/1.8)+(fbm(x*.4,y*.4,2,45)-.5)*.7,1.0,2.2)));
  land.pond({id:'willow-water',level:2.18,at:[63.6,103.2],reach:7});
  land.settle();
  // Under the bier house's brow the old bank still stands sheer.
  land.set((x,y,z)=>{const e=smooth(y,61.6,64.4)*(1-smooth(y,73.6,76.4));if(e<=0||x<74.6||x>80)return z;const foot=75.6+(fbm(y*.45,2.3,2,41)-.5)*1.5,q=smooth(x,foot,foot+1.3);return Math.max(z,lerp(z,8.9+3.4*q+2.7*smooth(x,foot+1.6,foot+2.7)+(fbm(x*.5,y*.5,2,43)-.5)*.6,e*smooth(x,foot-.3,foot+.3)*(1-smooth(x,79,80))));});
  // Floors that people cut: [x, y, half, half, turn, level].
  for(const [px,py,a,b,turn,level] of [[69.7,81.6,2.4,2.2,0,4.75],[56.8,18.0,3.8,2.2,.18,4.7],[55.5,26.0,3.0,1.9,-.25,4.7],[60.4,17.4,1.5,1.5,0,4.7],[7.6,17.4,2.0,1.9,0,10.4],[10.8,17.2,2.2,2.4,0,10.4],[73.2,66.8,1.9,1.7,0,9.1]]){
    const c=Math.cos(turn),q=Math.sin(turn);land.set((x,y,z)=>{const u=(x-px)*c-(y-py)*q,v=(x-px)*q+(y-py)*c,d=Math.max(Math.abs(u)-a,Math.abs(v)-b);return d<=.4?level:d<1.2?lerp(level,z,(d-.4)/.8):z;});}
  // Two ways down to the water, sloped as feet need them.
  for(const l of [[[35.6,65.4,3.85],[36.8,67.0,2.75],[38.2,68.8,1.7],[39.4,70.6,1.05]]]){const line=curve(l,.4);land.set((x,y,z)=>{const q=nearest(line,x,y);return q.d<1.25?q.row[2]:q.d<2.05?lerp(q.row[2],z,(q.d-1.25)/.8):z;});}
  land.set((x,y,z)=>{const a=(x-31.8)*.4599-(y-39.6)*.8880,c=Math.abs((x-31.8)*.8880+(y-39.6)*.4599),k=(1-smooth(c,1.3,2.1))*smooth(a,-1.6,.4)*(1-smooth(a,6.3,7.1));return lerp(z,3.75-.524*Math.max(-1.6,Math.min(6.0,a)),k);});
  land.set((x,y,z)=>x>29.4&&x<33.6&&y>33.4&&y<38||x>33&&x<36.2&&y>36.6&&y<42.6?Math.max(z,.95):z);
  land.footing();

  const crags=()=>[
    {id:'brow',at:[36.4,95.4],half:[2.4,2.0,3.9],yaw:80,lean:-.1,rise:-.1,step:.56},
    {id:'bay-a',at:[31.0,84.0],half:[3.2,1.7,4.0],yaw:8,lean:.1,rise:-.12,step:.6},
    {id:'bay-b',at:[27.4,79.6],half:[2.6,1.6,3.9],yaw:78,lean:.1,rise:-.1,step:.6},
    {id:'rim',at:[29.6,74.0],half:[2.4,1.7,3.6],yaw:70,lean:-.1,rise:-.1,step:.56},
    {id:'middle-a',at:[30.8,60.6],half:[3.2,1.6,4.0],yaw:80,lean:.08,rise:-.12,step:.6},
    {id:'middle-b',at:[30.2,54.0],half:[2.6,1.7,3.8],yaw:98,lean:-.1,rise:-.1,step:.56},
    ...band({id:'north',line:[[26.6,46.4],[24.8,40],[23.6,33],[22.4,28.4]],every:6.2,half:[2.7,1.6,3.6],rise:-.12,step:.62}),
    ...band({id:'gate-wall',line:[[52,40.6],[52.6,45.6],[54.4,50.8],[57.6,55.6],[60.2,59.2]],every:6.0,half:[3.1,1.8,4.3],rise:-.12,step:.62}),
    // The road goes between this stone and the wall: the gate.
    {id:'gate-post',at:[46.3,50.9],half:[1.25,1.9,4.8],kind:'spire',yaw:12,lean:.06,rise:.36,step:.46},
    {id:'needle',at:[15.6,21.6],half:[2.0,1.7,5.2],kind:'spire',yaw:20,lean:.08,rise:.1,step:.6},
    {id:'ferry-rock',at:[54.8,11.0],half:[2.8,2.0,2.6],kind:'shelf',yaw:-18,rise:0,step:.55},
  ];
  // Loose stone keeps off trodden ground, water, bridge heads and whoever stands somewhere.
  const ground=(x,y)=>land.at(x,y);
  const BULK={hut:3.6,dangjip:2.8,'land-water-mill':3.4,'act2-granary':2.4,'land-hearth-ruin':4,'act3-mound':2.6,'act3-mound-low':2,'land-millstone':2.8,'land-straw-hut':2.4,'act2-willow-old':1.6,'act2-thick-tree':2,boat:3,boat_keel:1.8,net_rack:1.6};
  const pooled=new Set(Object.values(land.pools).flatMap(p=>p.cells).map(([i,j])=>j*land.w+i)),dryAt=(x,y)=>!pooled.has(Math.floor(y/land.cell)*land.w+Math.floor(x/land.cell));
  const clear=(x,y,r)=>trail(x,y)>r*1.5+1.35&&STANDS.every(p=>Math.hypot(x-p[0],y-p[1])>r+1.5)&&land.bridges.every(b=>[b.start,b.end].every(e=>Math.hypot(x-e[0],y-e[1])>r+3))&&[[0,0],[r*1.5+.8,0],[-r*1.5-.8,0],[0,r*1.5+.8],[0,-r*1.5-.8],[r+.7,r+.7],[-r-.7,r+.7],[r+.7,-r-.7],[-r-.7,-r-.7]].every(([a,b])=>dryAt(x+a,y+b))&&props().every(e=>e.loose||Math.hypot(x-e.x,y-e.y)>r*1.4+1+(BULK[e.asset]??1.2)*(e.scale??1));
  const run=curve([[7.6,43.4,2.2],[12.6,45.0,2.6],[16.4,45.8,2.4],[19.4,46.6,1.8]],.7);
  const bodies=()=>[
    // A river of stones comes off the hill and stops at the ridge road.
    ...corestones('stone-river',ground,{box:[5,39,21,51],where:(x,y)=>{const q=nearest(run,x,y);return 1-smooth(q.d,q.row[2]*.7,q.row[2]*1.25);},count:74,size:[.42,1.5],pile:.5,apart:.72,clear}),
    // On the back: one that sits, one that leans, one that has split.
    ...corestones('back-stones',ground,{rows:[[5.2,57.0,1.5,{long:1.3,tall:.62,yaw:70}],[5.3,57.0,.95,{on:.95,long:1.35,tall:.6,yaw:20}],[5.6,66.4,1.7,{split:true,yaw:80,tall:.85}],[11.0,63.6,.8],[4.6,71.0,1.2,{tip:.14}]],clear}),
    ...corestones('gate-stones',ground,{rows:[[72.6,42.0,1.35,{long:1.4,tall:.6,yaw:30}],[66.6,42.4,1.1,{tip:-.1}],[69.0,41.0,.7]],clear}),
    // Rolled round by a river that is not here any more.
    ...corestones('old-cobbles',ground,{box:[57,42,75,80],where:(x,y)=>{const q=nearest(bed,x,y);return 1-smooth(q.d,q.row[3]*.8,q.row[3]*1.15)*(Math.hypot(x-73.2,y-68.6)>4.8?1:0);},count:64,size:[.24,.9],pile:.12,clear}),
    ...corestones('fall-stones',ground,{rows:[[73.0,82.7,1.0],[72.9,87.4,1.15,{tall:.9}],[71.3,88.2,.7],[78.6,80.9,.9],[66.8,82.9,.55],[67.6,87.9,.8]],clear}),
    ...corestones('north-stones',ground,{rows:[[67.6,8.4,1.35,{long:1.3,tall:.7,yaw:20}],[69.6,9.4,.85],[66.2,7.4,.5],[70.6,8.2,.5],[73.6,3.0,1.1],[72.0,2.4,.6]],clear}),
    // Older than the bend itself: a stone laid on two, by the bank the river still had then.
    ...corestones('old-dolmen',ground,{rows:[[61.5,46.0,.72,{tall:1.3,long:1.5,yaw:62,tip:0}],[63.8,47.3,.75,{tall:1.25,long:1.45,yaw:55,tip:0}],[62.7,46.7,1.8,{on:1.3,tall:.26,long:1.35,yaw:-24,tip:.05}],[60.2,45.0,.4]],clear:()=>true}),
    // What came down the gully; what lies under the buttress.
    ...corestones('gully-stones',ground,{box:[70.5,54.5,78,62.5],where:(x,y)=>smooth(x,71,73.5)*(1-smooth(Math.abs(y-59.2-(x-75)*.12),1.2,2.4)),count:22,size:[.3,1.1],pile:.35,apart:.7,clear:(x,y,r)=>trail(x,y)>r+1.2&&[[0,0],[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,-.7],[.7,-.7],[-.7,.7]].every(([a,b])=>dryAt(x+a*(r*1.6+.8),y+b*(r*1.6+.8)))}),
    // Along the edge of the map the hill goes on.
    ...corestones('spur-stones',ground,{rows:[[84.6,51.6,1.4,{tall:.8,long:1.1}],[83.0,53.4,.8],[84.8,65.0,1.2,{long:1.3}],[84.4,86.4,1.3,{split:true,yaw:50,long:1.2}],[84.8,81.2,.9],[84.6,103.0,1.1],[84.9,106.4,1.25,{long:1.3,yaw:70}],[83.4,107.8,.6]],clear}),
    ...corestones('spit-stones',ground,{box:[33,17,42,28],count:7,size:[.3,.7],clear}),
  ].map(b=>({...b,fixed:true}));
  // Set on the finished ground as it is, without a level place of its own.
  const laid=(e,sink=.06)=>({...e,airborne:true,floor:true,z:+(land.at(e.x,e.y)-sink).toFixed(3)});
  const props=()=>[
    ...camp.entities.filter(e=>e.y>96.5&&e.x<43),
    // The bier came along this road through the night; these are its people's things, and the road's.
    {id:'white-funeral-flags',asset:'funeral_flags',x:69.4,y:96.6,rotation:.44,scale:.98},
    {id:'ferry-funeral-flags',asset:'funeral_flags',x:50.6,y:14.4,rotation:.9,scale:1.0},
    {id:'road-cairn',asset:'seonang-cairn',x:60.8,y:69.6,rotation:.3,scale:1.15},
    {id:'road-knot',asset:'ritual_rope',x:61.9,y:71.4,rotation:1.5,scale:1.2},
    {id:'ferry-cairn',asset:'seonang-cairn',x:43.4,y:10.6,rotation:0,scale:1.3},
    {id:'ferry-post-a',asset:'jangseung-worn',x:46.8,y:3.8,rotation:.5,scale:1.2},
    {id:'ferry-post-b',asset:'jangseung-quiet',x:49.6,y:4.8,rotation:-.6,scale:1.2},
    {id:'ferry-lantern-a',asset:'stone_lantern',x:41.7,y:7.3,rotation:0,scale:1.1},
    {id:'ferry-lantern-b',asset:'stone_lantern',x:50.6,y:10.8,rotation:0,scale:1.1},
    {id:'west-post',asset:'jangseung-worn',x:20.6,y:9.0,rotation:-.4,scale:1.12},
    {id:'road-lantern',asset:'stone_lantern',x:58.6,y:66.2,rotation:0,scale:1.1},
    ...[['erratic',33.6,81.8,1.2],['rock_large',39.8,86.4,1.1],['erratic',49.4,61.2,.9],['erratic',35.8,31.4,1.1],['rock_large',44.0,57.2,1.0],['rock_large',47.6,94.4,.9],['rock_small',44.8,92.4,1.2],['rock_large',38.2,33.2,.9],['rock_small',35.0,34.8,1.3],['erratic',29.8,24.4,1.2],['rock_large',44.2,46.0,1.0]]
      .map(([asset,x,y,scale],i)=>({id:'river-stone-'+i,asset,x,y,scale,rotation:i*1.7%6.28,slopeAdapt:true,loose:true})),
    // The dead lie high, with the river on two sides of them.
    {id:'grave-a',asset:'act3-mound',x:7.2,y:17.2,rotation:.2,scale:1},{id:'grave-b',asset:'act3-mound-low',x:10.8,y:17.9,rotation:-.1,scale:1},{id:'grave-table',asset:'act3-tomb-table',x:7.8,y:20.4,rotation:.05,scale:.9},
    {id:'grave-man',asset:'act3-stone-man',x:5.6,y:20.2,rotation:.3,scale:.9},
    // Where the bier is kept from one death to the next: under the bank of a river that has gone.
    {id:'bier-house',asset:'dangjip',x:73.2,y:66.8,rotation:.06,scale:1},{id:'bier-lamp',asset:'act3-paper-lamp',x:70.9,y:68.9,rotation:.5,scale:1},laid({id:'bier-flags',asset:'funeral_flags',x:70.6,y:72.2,rotation:-.35,scale:.9}),
    // The mill.
    {id:'mill',asset:'water_mill',x:69.6,y:81.6,rotation:0,scale:1},{id:'mill-stone',asset:'land-millstone',x:66.6,y:79.5,rotation:.5,scale:.6},{id:'mill-trough',asset:'land-trough',x:78.4,y:80.7,rotation:.15,scale:1},
    // The ferry's houses. The river has been in the lower ones.
    {id:'ruin-a',asset:'land-hearth-ruin',x:56.2,y:18.2,rotation:.18,scale:1},{id:'ruin-chimney',asset:'land-chimney',x:60.4,y:17.4,rotation:.3,scale:1},{id:'ruin-b',asset:'land-hearth-ruin',x:55.0,y:25.8,rotation:-.25,scale:.8},{id:'ruin-persimmon',asset:'land-winter-persimmon',x:59.4,y:15.4,rotation:.4,scale:1.1},
    {id:'ferry-house',asset:'hut',x:67.0,y:16.6,rotation:.12,scale:1},{id:'ferry-jars',asset:'jar_stand',x:70.4,y:18.2,rotation:-.7,scale:1},{id:'ferry-nets',asset:'net_rack',x:64.4,y:22.8,rotation:.1,scale:1},{id:'ferry-slung',asset:'boat_keel',x:70.2,y:22.8,rotation:1.2,scale:1},
    {id:'plot-persimmon',asset:'persimmon_tree',x:85.0,y:14.6,rotation:1,scale:1},
    ...[[76.0,16.4,.2],[77.4,15.6,1.4],[75.4,14.8,2.2],[84.6,8.0,.6],[85.8,9.4,2],[83.4,6.8,1.1],[78.4,5.8,.3]].map(([x,y,rotation],i)=>({id:'plot-stook-'+i,asset:'land-field-stook',x,y,rotation,scale:1})).map(e=>laid(e)),{id:'plot-man',asset:'scarecrow',x:77.4,y:12.2,rotation:2.6,scale:1},
    // Pots went from here to the boats.
    {id:'kiln',asset:'land-kiln',x:KILN[0],y:KILN[1],rotation:0,scale:KILN[2]},{id:'kiln-rick',asset:'wood_rick_v1',x:86.0,y:38.9,rotation:1.4,scale:1},{id:'kiln-logs',asset:'firewood-stack',x:80.6,y:42.4,rotation:.3,scale:1},{id:'kiln-jars',asset:'act2-jars',x:80.4,y:39.0,rotation:1.2,scale:1},{id:'kiln-jar',asset:'cave-jar',x:84.9,y:41.6,rotation:.7,scale:.9},laid({id:'kiln-lean',asset:'land-straw-hut',x:77.0,y:31.2,rotation:.25,scale:1}),
    // Under the ferry bank: a flat boat for beasts and biers, a tree people tied to, the end of a wall.
    {id:'ferry-flat',asset:'act3-ferry',x:35.7,y:6.6,rotation:.12,scale:1,airborne:true,z:.02},{id:'ferry-tree',asset:'act2-thick-tree',x:62.8,y:1.4,rotation:2.1,scale:.72},
    {id:'mouth-pine',asset:'pine_a',x:81.6,y:109.4,rotation:.8,scale:1.05},...[[86.3,58.2],[86.1,70.8],[85.9,79.0],[86.4,83.6],[86.0,89.4],[86.2,96.8]].map(([x,y],i)=>({id:'edge-pine-'+i,asset:i%2?'pine_b':'pine_a',x,y,rotation:i*1.9,scale:1.05+.1*(i%3),loose:true})),laid({id:'ferry-jars-out',asset:'act2-jars',x:59.4,y:8.2,rotation:.25,scale:1}),laid({id:'ferry-hauled',asset:'boat',x:58.6,y:1.9,rotation:.35,scale:.9}),
    // Stones across the river's last reach.
    ...[[27.0,2.6,1.1],[31.4,2.9,.9],[32.8,2.0,1.4],[38.9,1.7,1.2],[25.4,2.2,1.3]].map(([x,y,scale],i)=>({id:'reach-stone-'+i,asset:i%2?'erratic':'rock_large',x,y,scale,rotation:i*2.1%6.28,slopeAdapt:true,loose:true})),
    laid({id:'ferry-wall-a',asset:'land-field-dyke',x:60.6,y:10.2,rotation:.12,scale:1}),laid({id:'ferry-wall-b',asset:'land-field-dyke-gap',x:63.6,y:11.6,rotation:.35,scale:.9}),
    // Where the way up the hill leaves the ridge.
    laid({id:'gully-cairn',asset:'seonang-cairn',x:18.7,y:78.4,rotation:.5,scale:1.3}),
    // Left by the last water that came through.
    laid({id:'old-drift',asset:'act2-fallen-pine',x:63.0,y:63.4,rotation:1.25,scale:.58}),laid({id:'fallen-west',asset:'act2-fallen-pine',x:13.4,y:44.0,rotation:1.9,scale:.66}),laid({id:'fallen-east',asset:'act2-fallen-pine',x:77.4,y:49.6,rotation:.5,scale:.6}),laid({id:'pulpit-pine',asset:'act2-cliff-pine-a',x:70.4,y:51.0,rotation:2.4,scale:1.2}),
    // The road's own.
    {id:'spur-post-a',asset:'jangseung-worn',x:72.7,y:102.5,rotation:.3,scale:1.2},{id:'spur-post-b',asset:'jangseung-quiet',x:80.6,y:101.4,rotation:-.4,scale:1.15},{id:'spur-cairn',asset:'seonang-cairn',x:81.8,y:95.4,rotation:.2,scale:1.4},{id:'spur-tree',asset:'act2-thick-tree',x:76.6,y:93.6,rotation:.4,scale:.62},
    // Willows where the river still comes.
    ...WILLOWS.map(([x,y,scale,rotation],i)=>({id:'willow-'+i,asset:'act2-willow-old',x,y,rotation,scale})),
    ...Array.from({length:120},(_,i)=>{const t=(i+.5)/120,q=bed[Math.min(bed.length-2,Math.floor(t*(bed.length-1)))],n=bed[Math.min(bed.length-1,Math.floor(t*(bed.length-1))+1)],l=Math.hypot(n[0]-q[0],n[1]-q[1])||1,off=(hash(i,3,61)-.5)*2*q[3];return {id:'shingle-'+i,asset:hash(i,5,61)<.42?'washstones':'rock_small',x:+(q[0]-(n[1]-q[1])/l*off).toFixed(2),y:+(q[1]+(n[0]-q[0])/l*off).toFixed(2),rotation:+(hash(i,7,61)*6.28).toFixed(2),scale:+(.45+.6*hash(i,9,61)).toFixed(2),slopeAdapt:true,loose:true};}).filter(e=>trail(e.x,e.y)>1.5&&dryAt(e.x,e.y)&&STANDS.every(p=>Math.hypot(e.x-p[0],e.y-p[1])>1.6)),
    // Somebody's boat, out of sight of the road.
    {id:'cove-pine',asset:'pine_a',x:28.7,y:72.1,rotation:1.1,scale:1.18},
    {id:'cove-boat',asset:'boat',x:34.5,y:78.0,rotation:1.30,scale:.92,airborne:true,z:1.2},
    {id:'drift-a',asset:'deadfall',x:44.8,y:80.4,rotation:.9,scale:1.0,loose:true},{id:'drift-b',asset:'deadfall',x:35.0,y:36.0,rotation:2.2,scale:.9,loose:true},
  ];
  const spots=()=>[
    ['start','설오 · 고개 아래 첫 등성이','새벽에 야영지를 떠나 처음 골짜기를 내려다보는 자리.',.85],['archer-perch','굽이를 굽어보는 바위턱','벼랑이 강굽이를 감싸 안는다. 안개 위로 흰 깃발이 처음 보이는 곳.',.65,'archerPerch'],
    ['overwatch-middle','솔숲 중턱','상여가 바위문을 지날 때 바위 뒤로 가려진다. 문의 앞과 뒤를 갈라 볼 수 있다.',.66,'overwatchMiddle'],['overwatch-ferry','나루 쪽 등성이','아래 여울과 나루 어귀가 한눈에 든다.',.68,'overwatchFerry'],
    ['procession','상여가 멈춘 굽이','담허와 두 상여꾼, 연실이 상여 곁에 있다.',2.05],['left-basin','풀밭 어귀','',1,'leftBasin'],['road-pressure','돌무더기 갈림길','버들다리와 동쪽 산비탈 길이 만난다.',1.1],['right-basin','짐승이 머문 물가','',1,'rightBasin'],
    ['east-wing','바위문 아래 여울','',1,'eastWing'],['right-cliff','나루 앞 굽이','',1.1],['exit','나루 도착','상여가 이곳에 닿으면 끝난다.',2],['right-shelf','바위문 위 턱','동쪽 비탈길로 오른다.',.65,'rightShelf'],
    ['safe-descent-upper','버들다리로 내려가는 골','',.56,'safeDescentUpper'],['safe-descent-lower','나루다리로 내려가는 길','',.58,'safeDescentLower'],
  ].map(([id,name,note,r,anchor])=>({id:'draft-anchor-'+id,name,note,r,at:at(anchor??id)}));
  return {
    land,play:[4,4,84,107],seed:211,crags,bodies,props,
    environment:{cameraBounds:[1,1,87,109.4],title:'강 건너 상여길',climate:'pass',tileset:'yeonmok'},
    paint:(x,y,m,{slope,wet})=>{
      if(y>99&&x<40)return old.ground(x,y)??m;
      const q=nearest(bed,x,y),n=fbm(x*.55,y*.55,3,63)-.5,way=land.trails.reduce((b,l)=>{const d=nearest(l,x,y).d;return d<b.d?{d,l}:b;},{d:99});
      if((m==='path'||m==='dirt')&&way.l?.quiet&&!land.flats.some(f=>Math.hypot(x-f[0],y-f[1])<f[3]))m=n>(m==='path'?-.06:.10)?'dirt':'grass';
      // Worn rock on the way up out of the ridge; clay and ash before the kiln; the gravel of the old bed comes of its water.
      if(x>14&&x<20.4&&y>78&&y<83&&way.d<1.2&&n>-.2)return 'rock';
      if(within(YARD,x,y)>n*2.4)return 'dirt';
      if(Math.hypot(x-73.0,y-71.2)<3.4+n*2)return 'dirt';
      // What the river rolled lies bare along its old bed, but for islands where the grass has begun.
      if(slope<26&&q.d<q.row[3]*(1.02+n*.7)&&n>-.24)return 'dirt';
      if(slope<20&&x>54.6&&x<62.5&&y>1.5&&y<9&&n>-.02||slope<22&&x>38&&x<46&&y<8.4&&n>-.16)return 'dirt';
      // Under the edge of the wood lie needles.
      if(m==='grass'&&slope<30&&x>84.4+n*10)return 'dirt';
      // Under the buckwheat and the stubble the soil is turned.
      if(within(FIELDS,x,y)>.4&&slope<16&&n>-.10)return 'dirt';
      if(m==='grass'&&slope<26&&nearest(run,x,y).d<nearest(run,x,y).row[2]*(1+n))return 'rock';
      if(m==='grass'&&x>47&&x<58&&y>76&&y<92&&n>.02||m==='grass'&&x>33&&x<43&&y>15&&y<28&&n>-.05)return 'dirt';
      return m;
    },
    keepClear:[[32.7,75.6,2.4],[34.6,71.3,1.6],[36.2,69.6,1.4],[34.5,78.0,2.2],[66.2,93,3.4],[47,12,3.2],[33,108.4,3.4],...convoy.filter(Array.isArray).map(p=>[...p,2.2]),...curve(ways.road,1).map(p=>[p[0],p[1],2.1]),[9.4,18.8,4.2],[8.4,61.6,3],[70.4,43.4,3.2],[73.0,70.8,4.6],[83.0,39.6,4.4],[71.8,52.6,2.6],[75.4,31.0,1.5],[42,5,3],[58.6,1.9,2.4]],
    fences:[],hydrology:{},
    scene:()=>({woodland:true,crops:[{kind:'reed',poly:[[61.0,100.6],[63.6,99.6],[66.6,102.6],[66.4,106.4],[62.4,107.4],[60.4,104.4]]},{kind:'reed',poly:[[74.6,59.4],[75.4,62],[75.2,66],[73.6,67],[72.0,65.4],[71.4,62.0],[72.4,60]],patch:.3},{kind:'reed',poly:[[65.6,50],[68.8,52.6],[70.6,55.4],[69.0,57.6],[66.4,55.6],[65.2,52.4]],patch:.35},{kind:'reed',poly:[[24,0],[28,0],[28.4,2.4],[24.6,2.6]],patch:.3},{kind:'reed',poly:[[30.6,0],[34.4,0],[34.6,2.6],[31,2.4]],patch:.2},{kind:'reed',poly:[[33.4,16.8],[36.4,17.4],[37.2,20.6],[34.6,20.6]]},{kind:'stubble',poly:FIELDS,between:[8.5,9.3]},{kind:'buckwheat',poly:FIELDS,between:[9.95,10.5],patch:.40},{kind:'buckwheat',poly:FIELDS,between:[11.2,11.7],patch:.56},{kind:'stubble',poly:[[73,4],[80,4],[79.6,15],[73,15]],between:[11.2,11.7]},{kind:'stubble',poly:FIELDS,between:[12.3,13.2]}],
      walls:[...fieldFacing(land,FIELDS,{steep:.55,low:.6,clear:1.3,every:1.9}),...bankFacing(land,[[56.0,-1],[54.0,2.4],[53.2,6.4],[54.4,9.4],[57.6,11.6]],{steep:.5,low:.6}),...bankFacing(land,[[62.8,24.0],[62.2,19.6],[62.8,14.6]],{steep:.6,low:.6}),...bankFacing(land,[[51.4,17.0],[54.4,14.6]],{steep:.5,low:.5}),...bankFacing(land,[[52.0,27.0],[51.8,23.6]],{steep:.5,low:.5}),...bankFacing(land,[[68.0,84.0],[72.4,83.8]],{steep:.6,low:.6,clear:.6})]}),
    // The wood stands where a wood stands. Nothing is left out of it for a view, a shot or an easier way:
    // what stays open is water, gravel the floods turn over, rock without soil, and ground people keep open.
    wood:{seed:0,forest:{
      again:(x,y)=>x>64&&y<92?4:1, // ledges and ways break the spur up; its wood closes again between them
      trees:(x,y,{slope,level,wet,stand,brow})=>{
        if(Math.hypot(x-KILN[0],y-KILN[1])<5||within(YARD,x,y)>-.8||Math.hypot(x-73.2,y-67.6)<4.4)return 0;
        if([LOWER,UPPER].some(p=>within(p,x,y)>-.3))return .05;
        if(within(FIELDS,x,y)>-.4||nearest(bed,x,y).d<nearest(bed,x,y).row[3]*.92)return 0;
        if(y>97&&x<42)return 0; // the camp's own map
        if(nearest(run,x,y).d<nearest(run,x,y).row[2]*.9&&x<20)return 0;
        const bald=Math.max(back.bare(x,y),gate.bare(x,y),nose.bare(x,y));if(bald>.35)return .14*(1-bald);
        // The floods come over the inside of the bend, the willow ground and the ferry's shingle.
        const flood=level<3.0?smooth(wet,.8,6.5)*.52+.04:level<4.4?.62:1;
        // The back of the spur has the deepest soil on the map: one wood from the mill to the kiln.
        const grove=Math.max(.58+.62*smooth(stand,.33,.50),1.15*smooth(x,65,72)*(1-smooth(y,86,92)));
        return Math.min(1,grove*flood*(1+.25*smooth(slope,14,30)));
      },
      // Pines hold the ridges, the brows and the thin soil; oaks the hollows and the foot of the slopes, where it is deep and damp.
      kind:(x,y,{level,brow,wet,damp,slope},u,age)=>{
        const low=smooth(7.5-level,0,4)*.34+smooth(-brow,.05,.9)*.38+smooth(damp,.50,.66)*.34-smooth(brow,.1,.9)*.4,oak=Math.max(.05,Math.min(.72,low+(age==='young'?.05:0)));
        if(u<oak)return u<oak*.56?'act1-oak-a':'act1-oak-b';
        return (u-oak)/(1-oak)<.55?'pine_a':'pine_b';
      },
      size:(asset,{slope,level,brow})=>(/oak/.test(asset)?.92:1)*(1-.16*smooth(brow,.5,1.6)),
      // Roots lie bare where the slope drains: down the hill from big pines, more of them beside a trodden way.
      foot:stems=>stems.flatMap((t,i)=>{const pine=/^pine/.test(t.asset),u=hash(i,t.x*10|0,311);if(!pine||t.scale<.95||u>(t.slope>13?.72:.34)+(t.way<4?.25:0)||t.slope>40)return [];
        const [fx,fy]=t.fall,turn=Math.atan2(fx,fy)+(hash(i,7,313)-.5)*.5;return [{asset:'act1-pine-foot-'+(u<.24?'a':u<.48?'b':'c'),id:'roots',x:t.x,y:t.y,scale:Math.min(1.1,t.scale*(.68+.24*hash(i,9,317))),rotation:turn,extra:{part:t.id}}];}),
      stones:(x,y,{slope,brow,level,stand})=>Math.min(.5,.030+.17*smooth(slope,19,36)+.14*smooth(brow,.35,1.3)+.22*smooth(Math.max(back.bare(x,y),gate.bare(x,y),nose.bare(x,y)),.02,.3))*(within(FIELDS,x,y)>-.5||[LOWER,UPPER,YARD].some(p=>within(p,x,y)>-.3)?0:1),
      // Ferns in the wet hollows, low bamboo in beds on the shoulders, bare shrubs at the edge of the light, tall grass where no crown closes.
      under:(x,y,{slope,wet,shade,brow,level,damp,way},u,v)=>{
        if(within(FIELDS,x,y)>-.3||within(YARD,x,y)>-.2||[LOWER,UPPER].some(p=>within(p,x,y)>.4))return null;
        const bed_=fbm(x*.075+11,y*.075-4,3,331),fernery=smooth(6-wet,0,4.5)*.5+smooth(-brow,.05,.8)*.5+smooth(damp,.48,.64)*.25,sasa=smooth(bed_,.50,.58)*smooth(shade,.05,.5)*(1-smooth(-brow,.5,1.2)*.6);
        if(nearest(bed,x,y).d<nearest(bed,x,y).row[3])return v<.05?'mountain-grass':null;
        // What the last storms brought down lies where it fell.
        if(v>.984&&shade>.2&&slope<30)return 'deadfall';
        if(sasa>.25&&v<sasa*.80)return u<.62?'act1-sasa-a':'act1-sasa-b';
        if(v<.10+.34*fernery&&shade>.12)return u<.74?'fern':u<.90?'shrub':'mountain-grass';
        if(shade<.22&&v<.20)return u<.66?'mountain-grass':'shrub';
        return v>.90?(u<.68?'shrub':'fern'):null;
      },
    }},
    story:(land,before)=>{
      const {rest}=before.campaign;
      return {spots:spots(),campaign:{schemaVersion:1,stage:2,mapId:'act1-02-cte2',eventRounds:{'road-pressure':4,'sniper-seen':7},anchors:ANCHORS,
        placements:{'p-archer':'start','ally-bokman':'leadBearer','ally-baeksan':'rearBearer','npc-damheo':'priest','npc-yeonsil':'family'},
        // Who lies in wait is set in campaign.json since; the map is written round them.
        actorSites:before.campaign.actorSites??{objective:{site:'procession',role:'bier'},...FOES},spawnSites:before.campaign.spawnSites??WAVES,behaviors:before.campaign.behaviors??BEHAVIORS,convoy,flightRegion:[9,6,78,104],triggerRadii:{'procession-seen':4},
        rest:{...rest,departure:{route:[...rest.departure.route.slice(0,4),[30.7,101],[30.6,96],ANCHORS.start]}}}};
    },
  };
}
