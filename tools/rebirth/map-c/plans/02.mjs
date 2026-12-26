// 1막 2장 · 강 건너 상여길. The ridge 설오 walks bends round a loop of the river;
// the bier goes down the far bank, past a gate of rock, to the ferry.
import fs from 'node:fs';
import {createLand,kept,smooth,curve} from '../land.mjs';
import {band} from '../crag.mjs';

const camp=JSON.parse(fs.readFileSync(new URL('./02-camp.json',import.meta.url))),old=kept(camp);
const grid={cellMeters:.8,cell:.8,width:110,height:138,origin:[0,0]};

// The river comes in from the south, runs under the ridge in a wide loop, is
// pressed between two walls at the rock gate and opens toward the ferry.
const RIVER=[[53,113,.55,5.0,5],[51,104,.45,5.0,5],[48.6,97.4,.75,4.8,4.6],[46.6,93.2,1.55,4.6,4.4],[43.6,88.6,.1,4.8,3.4],[39.8,83.4,-.6,4.9,3.0],[36.4,78.6,-.8,4.8,3.2],[37.8,74.6,.1,4.5,3.4],[41.4,71.4,1.02,4.5,3.6],
  [45.4,68.6,.1,4.2,3.6],[47.2,64.8,-.4,4.0,3.4],[46.6,60.6,-.4,4.0,3.2],[44.2,56.2,-.6,4.0,3.0],[42.0,52,-1.0,3.8,2.8],[40.5,47.6,-1.3,3.6,2.6],[40,42.6,-1.1,3.8,2.8],[39,38,-.3,4.4,3.4],[37,34.2,.5,5.0,4],[34.4,28.6,-.8,5.2,4.4],[32.2,22,-1.1,5.4,4.4],[31.1,14.6,-1.2,4.5,4],[31.8,7,-1.0,5.8,5],[33.4,-3,-1.0,6.6,5]];
// Each event speaks when the bier has left the point before it: the ferry's pack
// is heard at the rock gate and comes up the open road while the bier goes down.
const convoy=['procession',[63.4,87.6],'leftBasin',[58.8,76],'road-pressure',[55.4,63],'rightBasin','sniper-seen','right-cliff','last-flight',[44.5,30.5],[43.4,24],[45,18],'exit'];
const ANCHORS={start:[30.4,91.4],archerPerch:[32.8,88.9],overwatchMiddle:[27.4,57.0],overwatchFerry:[21.2,35.2],safeDescentUpper:[35.4,65.0],safeDescentLower:[22.6,12.2],
  leftBasin:[60.6,82],rightBasin:[53.2,56.4],rightShelf:[57.6,38.6],firstWing:'leftBasin',eastWing:[46.6,37],procession:[66.2,93],exit:[47,12],'procession-seen':[26.6,75.2],'road-pressure':[57.2,70],'sniper-seen':[50.2,49.6],'right-cliff':[48.4,43.4],'last-flight':[46.6,37],
  'marker-0':'archerPerch','marker-1':'procession','marker-2':'leftBasin','marker-3':'rightBasin','marker-4':'overwatchMiddle','marker-5':'eastWing','marker-6':'exit',
  leadBearer:[65.2,91.6],rearBearer:[67,94.3],priest:[67.7,92.3],family:[66.05,94.35]};
const at=name=>{let v=ANCHORS[name];while(typeof v==='string')v=ANCHORS[v];return v;};
const foe=(kind,role,x,y,look,more)=>({site:[x,y],kind,role,level:2,...(look&&{look}),...more});
// Watching, eating, waiting: nobody here has noticed 설오.
const FOES={
  'foe-0':foe('hound','E1',26.6,75.2,[44,84]),'foe-0-cluster':foe('hound','E1',25.0,73.6,[42,80]),'eco-west-pine-hound':foe('hound','E1',23.2,75.6,[27,74.6]),
  'foe-3':foe('hound','E2',23.6,45.4,[27,43]),'foe-3-cluster':foe('stag','E2',22.6,41.8,[40,46]),
  'foe-5':foe('hound','E3',57.2,75.0,[60.5,82]),'foe-5-cluster':foe('hound','E3',59.4,73.4,[61,81]),'eco-bier-terrace-hound':foe('hound','E3',61.8,74.6,[61.5,84]),'foe-2':foe('boar','E3',56.2,78.6,[60,84]),
  'foe-2-cluster':foe('ghost','E4',53.8,59.6,[53.4,56.4]),'foe-4':foe('hound','E4',54.9,55.4,[53.4,56.4]),'foe-4-cluster':foe('hound','E4',54.4,58.0,[53.4,56.4]),'eco-middle-shore-hound':foe('hound','E4',52.6,54.4,[53.4,56.4]),
  // Down at the water inside the loop, all four with their backs to the pool: seen whole from the brow.
  'eco-drink-a':foe('hound','E6',44.2,76.4,[46.6,77.6]),'eco-drink-b':foe('hound','E6',43.0,78.2,[41.0,79.4]),'eco-drink-c':foe('hound','E6',44.6,78.6,[43.4,80.6]),'eco-drink-d':foe('hound','E6',42.6,76.6,[40.4,76.0]),
  // On the hillside above the road, over the lip of the wall: what comes down on the bier from there comes down steeply.
  'eco-slope-a':foe('boar','E7',69.2,73.6,[62,75]),'eco-slope-b':foe('hound','E7',68.0,76.6,[61,79]),'eco-slope-c':foe('hound','E7',70.2,70.4,[62,71]),'eco-slope-d':foe('boar','E7',65.8,55.8,[56,58]),
  'foe-1':foe('crow','E5',36.4,81.8,null,{altitudeAt:'archerPerch',airOffset:1.8}),'foe-1-cluster':foe('crow','E5',47.2,39.4),
};
const WAVES={
  'road-pressure/0':foe('hound','R1',64.4,72.0),'road-pressure/1':foe('hound','R1',62.8,72.4),'road-pressure/2':foe('hound','R1',63.8,74.2),
  // Lying up behind the rock at the ferry, on the last bend.
  'last-flight/0':foe('hound','R3',57.4,5.4,[47,12]),'last-flight/1':foe('hound','R3',59.4,6.4,[47,12]),'last-flight/2':foe('boar','R3',60.4,8.0,[47,12]),
  'sniper-seen/0':foe('crow','R2',56.4,40.8),'sniper-seen/1':foe('bat','R2',57.6,42.6),'sniper-seen/2':foe('crow','R2',58.8,40.2),
};
const wait=(anchor,radius)=>({mission:'wait',trigger:'approach',anchor,radius,after:'hunt'});
const BEHAVIORS={'foe-0':wait('foe-0',9),'foe-0-cluster':wait('foe-0',9),'eco-west-pine-hound':wait('foe-0',9),'foe-3':wait('foe-3',12),'foe-3-cluster':wait('foe-3',12),
  'foe-2-cluster':wait('rightBasin',13),'foe-4':wait('rightBasin',13),'foe-4-cluster':wait('rightBasin',13),'eco-middle-shore-hound':wait('rightBasin',13),
  ...Object.fromEntries(['a','b','c','d'].map(k=>['eco-drink-'+k,wait('eco-drink-a',15)])),...Object.fromEntries(['a','b','c'].map(k=>['eco-slope-'+k,wait('road-pressure',11)])),'eco-slope-d':wait('rightBasin',10)};

export default function(before){
  const land=createLand({grid,seed:211});
  const near=(x,y)=>old.at(x,y);
  // The lie of the land: west massif, the loop's bench inside the bend, the east wall.
  const mass=[
    ...[[0,112],[10,112],[20,112],[30,112],[0,102],[8,101],[17,101],[26,101],[34,101],[0,95],[9,95],[18,95]].map(([x,y])=>[x,y,near(x,Math.min(110,y))]),
    [40,112,9.4],[45,111,3.2],[41,104,8.6],[41,97.6,7.4],[37.8,93,11.6],
    [0,86,17.5],[9,87,17.2],[17,87,15.6],[0,76,21],[8,77,19.4],[15.4,78,15.8],[0,66,23],[8,67,21.2],[15,67.6,15.4],[19,68,11.6],
    [0,56,24],[9,57,22.6],[17,57,17.6],[0,46,21.5],[8,46,20.8],[15,46,16.6],[0,36,19],[8,36,18.4],[14.6,36,15.6],[0,26,17],[8,26,15],[13,26,12.4],[0,16,14.5],[8,16,10.6],[14.6,16,6.8],[0,6,9.5],[8,6,6],[16,6,3],[4,-3,5],[14,-3,2.2],[24,-3,1.6],
    [31.4,84.4,9.8],[28.6,80.4,8.6],[29.4,75,8.6],[31.6,72.2,6.2],[34.6,61.6,4.6],[31.4,57,9.4],[36.4,55,2.6],[29.6,49.6,8.8],[35.4,47,2.4],[27.6,42,8.4],[34,40,2.4],[25.8,34.4,8.2],[31,33.4,2.0],[24.2,28,5.4],[25.4,21,2.4],
    // Inside the bend and down the far bank.
    [47,86,2.4],[50,80,2.3],[46,77.4,2.0],[53,74,2.6],[56.6,92,2.7],[58,100,2.6],[60.5,108,2.8],
    [66,104,3.8],[74,107,5.4],[84,110,7.6],[72,93,4.8],[79,97,6.8],[88,98,9.2],[69,87,5.0],[76,87,8.6],[87,87,12],[67.4,80.4,5.2],[74,79,9.4],[82,78,13.2],[89,77,14],
    [65.4,73,4.6],[71.4,71.4,8.8],[79,69,14.4],[89,68,16.5],[60.6,64.6,4.8],[65,63,8.8],[73,61,13.6],[82,59,17.5],[89,58,18.5],
    [57.4,57.6,4.6],[61.4,55,9.6],[69,53,14.6],[78,50,18.6],[89,48,20],[54.4,49.4,5.6],[57.4,48,9.2],[64.6,45,13.8],[75,41,18.2],[89,38,18.5],
    [52,42.4,4.4],[56.8,42.6,8.2],[63.4,37,11.8],[72,32,15],[89,28,16],[49.6,34,2.9],[54.4,30,5.6],[61,28,8.4],[70,22,11.4],[89,17,13],[48.6,24,2.7],[55,20,5.0],[63,15,7.4],[74,10,9.6],[89,6,11],[52,12,3.0],[58,7,4.4],[48,4,2.5],[56,-3,3.6],[74,-3,7],[89,-3,9.4],[40.4,20,1.7],[40.6,8,1.6],[41,-3,1.4],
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
    road:[[88,110,7.8,1.9],[80,105.4,5.8,1.9],[73,99,4.4,1.9],[66.2,93,3.7,2.1],[63.4,87.6,3.45,2.0],[60.6,82,3.25,2.0],[58.8,76,3.1,1.9],[57.2,70,3.0,1.9],[55.4,63,2.95,1.8],[53.2,56.4,2.85,1.8],[50.2,49.6,2.95,1.8],[48.4,43.4,2.8,1.8],[46.6,37,2.4,1.8],[44.5,30.5,2.05,1.9],[43.4,24,1.9,1.9],[45,18,1.95,2.0],[47,12,2.25,2.2],[49.6,5,2.6,1.9],[52,-3,2.9,1.9]],
    far:[[52.0,61.8,2.7,1.5],[55.4,63,2.95,1.6]],
    ferry:[[36.6,15.2,2.05,1.5],[40.6,16.6,1.95,1.5],[45,18,1.95,1.6]],
    shelf:[[46.6,37,2.4,1.2],[50.4,33.8,3.8,1.1],[54.4,34.8,6.0,1.1],[57.6,38.6,7.6,1.3],[58.6,44.4,8.5,1.2],[60.6,49.8,9.6,1.3],[65.6,55.4,11.0,1.1],[69.6,62,11.2,1.1],[70.4,69.2,9.6,1.1],[69.0,75.8,7.4,1.1],[65.6,80.0,5.0,1.1],[60.6,82,3.25,1.4]],
  };
  const points=[...mass,...Object.values(ways).flatMap(l=>l.filter((_,i)=>i%2===0||l.length<5).map(p=>p.slice(0,3)))];
  land.keep((x,y)=>old.at(x,y),(x,y)=>smooth(y,94.5,99)*(1-smooth(x,39,44)));
  land.plate(points);
  for(const [name,line] of Object.entries(ways))land.way(line,{name,cart:name==='road'});
  // Cliffs. Heading north the west side stands higher; heading south, the east.
  land.wall([[39.6,99],[37.4,93.6],[36.2,89.4],[34.2,86.4],[30.6,85.2],[27.4,83.0],[26.6,79.4],[28.8,76.8],[29.2,73.0]],{lift:5.2,soft:1.1,reach:5.4,ragged:1.7});
  land.wall([[32.0,62.4],[30.8,58.6],[29.8,54.6]],{lift:5,soft:1.1,reach:5});
  land.wall([[27.6,48.6],[25.8,43.6],[24.8,38.8],[23.8,33.6],[22.6,28.8]],{lift:4.6,soft:1.1,reach:4.6});
  land.wall([[35.0,58.6],[33.8,53.4],[33.0,48.0]],{lift:2.4,soft:.9,reach:3.2});
  land.wall([[18.4,72.6],[17.6,79],[17.8,84.6]].reverse(),{lift:3,soft:1.4,reach:5});
  land.wall([[19.6,56.6],[17.6,50.4],[16.2,43.6],[15.6,36.4],[14.4,29.4]],{lift:4,soft:1.5,reach:6});
  land.wall([[51.6,39.6],[52.4,45.0],[53.8,50.0],[56.8,54.6],[59.6,59.2],[62.6,63.4],[67.4,65.4],[72,65.6]],{lift:5,soft:1.1,reach:5});
  land.wall([[64,30],[65.4,38],[65.8,46],[70.6,53],[75,61],[76.6,70],[77,80],[81,90]],{lift:4.6,soft:1.5,reach:6.5});
  land.weather({swell:.8,rib:1,bed:1,hold:12,mask:(x,y)=>1-.65*smooth(8-Math.min(...RIVER.map(r=>Math.hypot(x-r[0],y-r[1])-r[3])),0,8)});
  land.clearing(30.8,91.0,13.0,3.4,{firm:.7}).clearing(27.2,57.4,13.15,3.0).clearing(21.2,35.6,13.3,3.0).clearing(60.4,49.6,9.55,2.8).clearing(57.6,38.8,7.6,2.8).clearing(66.4,93.2,3.7,4.6,{firm:.8}).clearing(34.6,92.8,12.55,3.0).clearing(53.6,56.4,2.85,3.6).clearing(47,12,2.25,4.6).clearing(25.6,75,12.2,2.8);
  land.tread();
  land.stream(RIVER,{rough:1.4});
  // Gravel dropped on the inside of the loop, and a spit below the gate.
  land.bar([[42.8,79.8,1.55,1.6],[42.4,77.2,1.5,1.9],[45.0,75.0,1.6,1.6]]).bar([[36.8,41.2,.95,1.1],[36.2,37.6,.95,1.5],[35.2,33.6,.9,1.5]]).bar([[32.0,39.0,3.85,.9],[33.4,36.6,2.35,.9],[34.5,34.2,1.0,1.1]],{soft:1.2}).bar([[52.2,83.6,1.9,1.4],[49.8,87.4,2.0,1.5]]);
  land.shelf(28.7,72.1,1.0);
  land.bar([[37.0,68.9,1.9,.8],[36.0,69.8,1.62,.75],[34.8,71.2,1.55,.8],[33.7,72.9,1.52,.9],[32.9,75.0,1.55,1.5],[32.5,77.2,1.6,1.8],[32.7,79.0,1.5,1.2]],{soft:1.0}).bar([[36.5,73.0,1.5,1.9],[36.7,74.6,1.45,1.9]],{soft:.7});
  land.ease();
  land.bridge({id:'willow-bridge',start:[42.2,62.7],end:[51.6,61.7],width:2.18,z:2.7,style:'timber',strength:.188});
  land.bridge({id:'ferry-bridge',start:[26,13.55],end:[36.05,15.15],width:2.25,z:2.05,style:'seop',ramp:4});
  land.pool({id:'south-reach',level:1.75,at:[51,104],sill:[46.6,93.2],flow:[-.2,-.5]});
  land.pool({id:'loop-pool',level:1.2,at:[36.8,79],sill:[41.4,71.4],flow:[.2,-.5]});
  land.pool({id:'gate-pool',level:.68,at:[40.6,48.4],sill:[37,34.2],flow:[-.2,-.5]});
  land.pool({id:'north-reach',level:.2,at:[31.4,15],sill:[33.4,-3],flow:[0,-.5]});
  land.settle();

  const crags=()=>[
    {id:'brow',at:[36.4,95.4],half:[2.4,2.0,3.9],yaw:80,lean:-.1,rise:-.1,step:.56},
    {id:'bay-a',at:[31.0,84.0],half:[3.2,1.7,4.0],yaw:8,lean:.1,rise:-.12,step:.6},
    {id:'bay-b',at:[27.4,79.6],half:[2.6,1.6,3.9],yaw:78,lean:.1,rise:-.1,step:.6},
    {id:'rim',at:[29.6,74.0],half:[2.4,1.7,3.6],yaw:70,lean:-.1,rise:-.1,step:.56},
    {id:'middle-a',at:[30.8,60.6],half:[3.2,1.6,4.0],yaw:80,lean:.08,rise:-.12,step:.6},
    {id:'middle-b',at:[30.2,54.0],half:[2.6,1.7,3.8],yaw:98,lean:-.1,rise:-.1,step:.56},
    ...band({id:'north',line:[[26.6,46.4],[24.8,40],[23.6,33],[22.4,28.4]],every:6.2,half:[2.7,1.6,3.6],rise:-.12,step:.62}),
    ...band({id:'west',line:[[18.6,55],[16.6,47],[15.4,38],[14,29]],every:9.5,half:[3.6,2.2,4.4],rise:-.15,step:.85}),
    ...band({id:'gate-wall',line:[[52,40.6],[52.6,45.6],[54.4,50.8],[57.6,55.6],[61,60.6],[66,64.6]],every:6.0,half:[3.1,1.8,4.3],rise:-.12,step:.62}),
    ...band({id:'east',line:[[65,32],[66,44],[71.4,54],[75.6,63],[76.8,75],[80,88]],every:11,half:[4.4,2.6,4.8],rise:-.2,step:1}),
    // The road goes between this stone and the wall: the gate.
    {id:'gate-post',at:[46.3,50.9],half:[1.25,1.9,4.8],kind:'spire',yaw:12,lean:.06,rise:.36,step:.46},
    {id:'needle',at:[16.0,20.2],half:[2.0,1.7,5.2],kind:'spire',yaw:20,lean:.08,rise:.1,step:.6},
    {id:'ferry-rock',at:[54.2,13.4],half:[2.8,2.0,2.6],kind:'shelf',yaw:-18,rise:0,step:.55},
  ];
  const props=()=>[
    ...camp.entities.filter(e=>e.y>96.5&&e.x<43),
    // The bier came along this road through the night; these are its people's things, and the road's.
    {id:'white-funeral-flags',asset:'funeral_flags',x:69.4,y:96.6,rotation:.44,scale:.98},
    {id:'ferry-funeral-flags',asset:'funeral_flags',x:50.6,y:14.4,rotation:.9,scale:1.0},
    {id:'road-cairn',asset:'seonang-cairn',x:60.8,y:69.6,rotation:.3,scale:1.15},
    {id:'road-knot',asset:'ritual_rope',x:61.9,y:71.4,rotation:1.5,scale:1.2},
    {id:'ferry-cairn',asset:'seonang-cairn',x:43.2,y:9.6,rotation:0,scale:1.3},
    {id:'ferry-post-a',asset:'jangseung-worn',x:44.1,y:7.0,rotation:.5,scale:1.2},
    {id:'ferry-post-b',asset:'jangseung-quiet',x:52.6,y:8.6,rotation:-.6,scale:1.2},
    {id:'ferry-lantern-a',asset:'stone_lantern',x:41.3,y:10.0,rotation:0,scale:1.1},
    {id:'ferry-lantern-b',asset:'stone_lantern',x:50.4,y:10.2,rotation:0,scale:1.1},
    {id:'west-post',asset:'jangseung-worn',x:20.2,y:11.2,rotation:-.4,scale:1.12},
    {id:'road-lantern',asset:'stone_lantern',x:58.6,y:66.2,rotation:0,scale:1.1},
    ...[[72.6,87.6,.2],[70.2,88.4,.1]].map(([x,y,r],i)=>({id:'field-wall-'+i,asset:'terrace_wall',x,y,rotation:r,scale:1.05,loose:true})),
    ...[['erratic',33.6,81.8,1.2],['rock_large',39.8,86.4,1.1],['erratic',49.4,61.2,.9],['erratic',35.8,31.4,1.1],['rock_large',44.0,57.2,1.0],['rock_large',47.6,94.4,.9],['rock_small',44.8,92.4,1.2],['rock_large',38.2,33.2,.9],['rock_small',35.0,34.8,1.3],['erratic',29.8,24.4,1.2],['rock_large',44.2,46.0,1.0]]
      .map(([asset,x,y,scale],i)=>({id:'river-stone-'+i,asset,x,y,scale,rotation:i*1.7%6.28,slopeAdapt:true,loose:true})),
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
    land,play:[4,4,84,107],seed:211,crags,props,
    environment:{cameraBounds:[1,1,87,109.4],title:'강 건너 상여길',climate:'pass',tileset:'yeonmok'},
    paint:(x,y,m)=>y>99&&x<40?old.ground(x,y)??m:m,
    keepClear:[[32.7,75.6,2.4],[34.6,71.3,1.6],[36.2,69.6,1.4],[34.5,78.0,2.2],[66.2,93,3.4],[47,12,3.2],[33,108.4,3.4],...convoy.filter(Array.isArray).map(p=>[...p,2.2]),...curve(ways.road,1).map(p=>[p[0],p[1],2.1])],
    wood:{reach:17,veil:1,step:2.9,
      trees:(x,y,{slope,level,way,want})=>{
        // The valley floor stays open: grass, gravel and a few leaning trees. The woods stand on both walls.
        if(y>97&&x<42)return 0;
        if(x>31&&x<44&&y>80&&y<99||x>43&&x<67&&y>88.5&&y<97)return 0; // what the first look needs
        if(level<4.4)return want*.12;
        if(x>27&&x<42&&y>74&&y<92)return want*.12;
        return want*(x<40?.75:.9);
      },
      tall:(x,y,level)=>level<4.4?.55:1,brush:(x,y,{wet})=>wet<7?1.5:1,herb:(x,y,u,{wet})=>wet<6?(u<.62?'mountain-grass':u<.9?'shrub':'fern'):undefined},
    story:(land,before)=>{
      const {rest}=before.campaign;
      return {spots:spots(),campaign:{schemaVersion:1,stage:2,mapId:'act1-02-cte2',eventRounds:{'road-pressure':3,'sniper-seen':5},anchors:ANCHORS,
        placements:{'p-archer':'start','ally-bokman':'leadBearer','ally-baeksan':'rearBearer','npc-damheo':'priest','npc-yeonsil':'family'},
        actorSites:{objective:{site:'procession',role:'bier'},...FOES},spawnSites:WAVES,behaviors:BEHAVIORS,convoy,flightRegion:[9,6,78,104],triggerRadii:{'procession-seen':4},
        rest:{...rest,departure:{route:[...rest.departure.route.slice(0,4),[30.7,101],[30.6,96],ANCHORS.start]}}}};
    },
  };
}
