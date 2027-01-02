// 23장 · 사라진 짐. The landing of a river town, by night, with the fog coming off the water.
//
// The river cuts against one hard rock (90,73) and lets its silt fall on either side of it. On the lee side people cut two
// stone landings; the bay between them has since filled, and the keel that lies in it will not go out again (46,69). A cart road
// winds up from the slips round a back of granite (72,35) to the stores, which stand each on the level it could get under the
// town wall. West, a stream leaves the town by a hole under the wall, stops at a washing place (23,24), goes under a plank bridge
// and is lost in reeds (20,71). East, in the lee of the rock, the porters: straw huts on a slope, and through the middle
// of them a cut (106,56) by which boats were once hauled up from the cove to the old intake, behind the shoulder of the hill.
// Over all of it goes the wall, up and down the rock; under the wall a path nobody was meant to use.
import {chapter,form} from '../act2-kit/kit.mjs';
import {rampart,wallrun} from '../landform/town.mjs';
const {smooth,lerp,fbm,nearest,curve,hash}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const TOP=8,YARD=4.4,EAST=5.2,QUAY=1.2;
const k=chapter({stage:23,title:'사라진 짐',size:[138,112],play:[8,9.4,130,106.6],campaign:{behaviors:{
  'store-shade':wait(15,'hunt','store'),'store-ghost':wait(15,'hunt','store'),'store-human':wait(15,'hunt','store'),
  'top-archer':keep('banner-top',26),'top-archer-b':keep('banner-top',26),'top-guard':keep('banner-top',12),
  'quay-drowned':wait(13,'hunt','quay'),'quay-drowned-b':wait(13,'hunt','quay'),'quay-drowned-c':wait(13,'hunt','quay-east'),'quay-ghost':wait(14,'hunt','quay'),
  'gate-guard':keep('banner-gate',13),'gate-guard-b':keep('banner-gate',13),'gate-archer':keep('banner-gate',22)}}});


k.mass([[0,0,14],[40,0,13],[90,0,15],[138,0,20],[0,20,11],[12,14,11.4],[40,14,10],[64,14,10.4],[96,16,13],[118,14,16],[138,20,17],
  [0,36,8],[12,34,7],[24,34,6.6],[60,36,6.4],[92,31,9],[126,34,11],[138,40,12],
  [0,50,5.4],[11,52,4.6],[32,48,4.6],[60,47,YARD],[86,46,EAST],[104,45,5.8],[122,49,6.4],[138,54,8],
  [8,60,3.6],[14,62,3.2],[34,60,2.2],[58,58,2.4],[74,57,2.8],[86,58,2.6],[102,55,3.6],[115,55,4.6],[126,58,4.4],[138,64,4],
  [8,68,1],[30,68,1],[60,68,QUAY],[88,66,1.6],[92,74,1.4],[104,67,1],[116,66,2.2],[138,72,1],
  [0,84,-1.4],[60,84,-1.8],[90,84,-1.8],[138,84,-1.2],[0,112,-2.6],[138,112,-2.6]]);
k.grain({relief:1.4,swell:.9,rib:1,bed:.5});

// Rock first. The shoulder that hides the intake; the back the cart road goes round; sills of it in the yard, by the alley, between two stores.
k.dome({at:[96,30.5],r:[11,8.4],yaw:16,rise:5.6,sheets:4,lift:1.7,seed:3}).dome({at:[127.4,34],r:[7.4,12],yaw:-10,rise:4.6,sheets:3,lift:1.6,seed:5});
k.dome({at:[72.4,35.6],r:[7,3.8],yaw:-10,rise:2.9,sheets:3,lift:1.1,seed:7}).dome({at:[57,18.6],r:[4.2,4],yaw:30,rise:2.6,sheets:2,lift:1,seed:9});
k.dome({at:[29.4,53.4],r:[6.4,3.8],yaw:14,rise:1.7,sheets:2,lift:.8,seed:11}).dome({at:[79.4,54.6],r:[6.6,4],yaw:-16,rise:2.3,sheets:3,lift:.9,seed:13});
k.dome({at:[9,17],r:[9,6],yaw:20,rise:3.4,sheets:3,lift:1.2,seed:15}).dome({at:[8.6,60],r:[5,6],yaw:0,rise:1.4,sheets:2,lift:.8,seed:17});
k.dome({at:[90.8,72.4],r:[9,6.6],yaw:68,rise:4.6,sheets:4,lift:1.3,seed:19,keep:.2}).dome({at:[113,17],r:[15,6],yaw:-8,rise:3,sheets:3,lift:1.2,seed:21});
k.erode({deep:1.5,force:1,spread:.8,where:(x,y)=>(1-k.bare(x,y))*(y<34||x>112||x<14?1:.35)*(1-smooth(y,60,66))});

// What people levelled.
k.shelf('top',[50,27,TOP],{shape:[{polygon:[[36.4,24],[41,22],[54,22.6],[61,23],[72,22.6],[80,24.4],[80.6,29.4],[74.6,31],[66,32.2],[58,33.4],[50,32.4],[42,33],[36.4,31.6]]}],lip:1.5,exact:true});
k.shelf('yard',[58,46,YARD],{shape:[{polygon:[[29.6,42.4],[31,41],[38,40],[52,38],[61,38.4],[67,40.4],[74,42],[75,48],[72.6,51.2],[66,52.6],[60,52],[52,51.6],[44.6,53.2],[37,51.4],[29.2,50.4]]}],lip:1.5,exact:true});
k.shelf('yard-east',[90,44,EAST],{shape:[{polygon:[[82,41.4],[90,39.6],[98,40.4],[97.6,47],[90.4,50.4],[83,48.6]]}],lip:2,exact:true});
k.shelf('slipyard',[45,60,1.9],{shape:[{polygon:[[38.6,57],[52,56.4],[51.6,63.6],[39,63.6]]}],lip:1.6}).shelf('shed-seat',[33.6,58,2.4],{r:3,lip:2.4});
k.shelf('quay',[66,67,QUAY],{shape:[{polygon:[[52,61.4],[58,60],[66,60.6],[75,60],[83,61.4],[86,65],[84.4,70],[79.4,73],[75.4,74],[70.6,76.6],[64.6,75],[60,74.4],[55.4,74.8],[49.4,71],[49.4,64.4]]}],lip:1,exact:true});
k.shelf('landing',[33,68,1.1],{shape:[{polygon:[[29.6,64.4],[36.8,63.8],[38,68.6],[36,72.6],[30.4,71.8]]}],lip:1.1,exact:true});
k.shelf('cove',[103,68.6,1.05],{shape:[{line:[[98.6,67.4,2.6],[105,68.8,3],[111,69,2.4]]}],lip:3.4});
k.shelf('inlet',[114,38,6.2],{shape:[{line:[[112,40.8,4],[115,34,5.4],[115,27,5.6]]}],lip:1.8});
k.shelf('intake-seat',[115,25.8,6.2],{r:5.9,lip:1.2,exact:true}).shelf('knoll',[121.4,63,3.3],{r:3.2,lip:2.6}).shelf('shrine-seat',[12,60.6,3.6],{r:3,lip:2.2}).shelf('head',[91,74.6,4.5],{r:2.3,lip:1.4});

// In from the west, over the stream.
k.trail('from-store',[[8,43.6,5.3],[12,44.4,5.2],[16.6,45,5.2]],{half:1.9}).trail('from-bridge',[[24.4,45.9,5.2],[26.2,45.9,5.05],[29.8,44.6,YARD]],{half:1.7});
k.bridge('plank',[16.2,45,5.2],[24.6,45.9,5.2]);
// Lanes and yards trodden bare between the doors.
k.walked([[38,27.4],[46,27.4],[54,27.6],[62,27.4],[72,26.4],[79,26.6]],[[40,29.8],[48,30.4],[56,30.4],[64,29.4]],[[42,24.6],[50,25.4],[58,25.2],[66,25]],[[28.4,44.4],[34,43.2],[40,43.4],[46,43],[52,45],[60,46],[70,44]],[[28.8,46],[28.7,48.6],[33,48.9],[36,47.8],[40,48.9],[45,49],[52,49.6],[60,49.4],[68,48.6]],[[44,41.4],[50,41.2],[56,42.4],[62,41.6],[69,42.6]],[[38.6,41],[38.4,46]],
  [[44.4,49],[44.6,53],[42.4,57],[42,62],[40.4,65.6]],[[36,55],[36.6,59.6],[35.8,65]],[[46,57.6],[52,58.4],[57.4,58]],[[52,64],[60,62.6],[68,62.4],[76,64],[83,65]],[[54,69],[62,68],[70,68.4],[78,68]],[[58,65.4],[66,65.4],[74,66]],[[64,71.6],[72,71.6]],
  [[12.6,46.4],[12.4,42],[14.6,38.4]],[[21.4,36.6],[21,33],[23,30.8],[27,29.4],[31,28.2],[36,28]],[[26.6,31.4],[27.4,36],[27.4,41],[28,44]],[[26.9,50.4],[26.9,55],[26.8,60]],[[84,44.6],[92,44],[97,43.4]],[[84,47],[92,47.4]]);
k.trail('ramp-top',[[70,42.4,YARD],[77,41,4.9],[82.8,36.6,6.2],[83,31,7.4],[79,26.6,TOP]],{half:2.1,shoulder:1.4,paved:true});
k.trail('stair-top',[[37,41,YARD],[37.2,36,6.1],[37.8,31,TOP]],{half:1.6,shoulder:.8,paved:true});
k.trail('ramp-quay',[[55.6,51,YARD],[57.4,56.6,2.8],[58.4,62.4,QUAY]],{half:2.4,shoulder:.8,paved:true});
k.trail('stair-quay',[[87.4,49.6,EAST],[91,55,3.4],[93.6,61.6,1.3]],{half:1.5,shoulder:.9,paved:true});
k.trail('to-inlet',[[74,44.6,YARD],[82,44.6,EAST],[90,44.6,EAST],[94,45.7,5.25],[97,46.2,5.2],[101.2,46.3,5.35],[104.4,45.2,5.95],[109,41,6.2]],{half:2.1,paved:true});
k.trail('inlet-in',[[114,38,6.2],[115,30,6.2],[115,24.6,6.2]],{half:2.4,shoulder:1});
// Upstream: the washing place, the alley, a door that is shut.
k.trail('west-up',[[12.6,44,5.2],[12.6,38.4,5.9],[13.4,33.4,6.8],[19.6,26.2,7.25]],{half:1.2,shoulder:1.4}).trail('wash-side',[[25.8,25.2,7.25],[28.4,25.4,7.7],[33,26.6,TOP],[38,27,TOP]],{half:1.3,shoulder:1.2});
k.trail('alley',[[28,44,YARD],[27.6,38.6,5.6],[26.2,32.4,7.35],[26.6,26,7.45]],{half:1.15,shoulder:.8}).trail('blind',[[28.4,25.4,7.7],[28,20.6,8.6],[27.6,17,9.2]],{half:1.1,shoulder:.9});
// Down both banks to the water.
k.trail('west-down',[[11,45,5.2],[9.6,50.4,4.6],[13,54.6,3.9],[14,59.6,3.6],[13.6,62.6,3.5],[14.6,64.8,2.6],[16.6,67.6,1.2],[19,70.4,.25]],{half:1.2,shoulder:1.2}).trail('east-bank',[[28.2,46.8,YARD],[27.9,51,3.6],[25.8,54.6,2.6],[25.8,58.6,2.2],[27.2,62.4,1.5],[30,66.2,1.1]],{half:1.2,shoulder:1});
k.trail('shed-way',[[33.6,66.6,1.1],[37,65.6,1.3],[39.2,64.4,1.6],[40.2,65.6,1.3],[41.2,68.4,.35]],{half:1.2,shoulder:1.2});
// Over the rock, and behind it.
k.trail('head-up',[[83.6,66.4,QUAY],[86.4,67,2.1],[88.6,69.6,3.4],[91,74.4,4.5]],{half:1.1,shoulder:.6}).trail('head-down',[[91,74.4,4.5],[94,71,3.2],[96,68.2,1.7],[98.6,67.2,1.05]],{half:1.05,shoulder:.6});
k.trail('lee',[[83,63,QUAY],[88.6,62.6,1.3],[93.6,62.4,1.3],[98.6,66,1.05]],{half:1.5,shoulder:1});
// The porters' slope: a lane along it, the haul-way through it, a way out at the far end.
k.trail('hut-lane',[[91.4,55.6,3.2],[96.4,54.4,3.9],[102.8,54.2,4.6]],{half:1.2,shoulder:1}).trail('hut-lane-b',[[109.4,54.6,4.6],[114.4,55.4,4.7],[120,52,5.4],[120.2,46.8,6],[117,42,6.2]],{half:1.3,shoulder:1.1});
k.trail('haul',[[112,43.6,6.2],[109.4,47.6,4.7],[106.2,54,2.1],[105.4,59.6,1.5],[103.8,66,1.05]],{half:1.25,shoulder:.8});
k.bridge('leak-plank',[59.7,66.3,1.2],[64.7,66.3,1.2],{width:1.8});
k.bridge('haul-plank',[102.9,54.3,4.6],[109.3,54.6,4.6],{width:1.8});
k.trail('east-shore',[[110.6,68.8,1.05],[115.4,67,1.9],[120.6,63.6,3.3],[121.8,57.6,4.6],[119.8,52.4,5.4]],{half:1.2,shoulder:1.4}).trail('spit',[[116,67,1.9],[120.6,69.4,1.1],[125.4,70.4,.7]],{half:1.2,shoulder:2});
// Under the town wall, over the intake.
k.trail('under-wall',[[118,41.6,6.3],[122,38,7.6],[124.2,31.6,10.2],[122.6,24.4,12.4],[118.6,18.8,13.8],[112.6,17,14.2],[106.4,18.2,13.8],[101,21.8,12.6],[95,22.4,11],[88.4,22.6,9.2],[80,26,TOP]],{half:1.6,shoulder:1.2});

const stream=[[28.6,7,8.4,1,1.6],[26.8,12,8.4,1,1.6],[24.8,16.6,8.4,1.1,1.8],[23,19.2,7.05,1.4,2],[21.2,23,7.05,2.4,1.8],[22.6,27,7.05,1.9,1.8],[21.8,29.4,7.05,1.1,2],[19.6,32,5,1,2],[17.8,36.8,5,1.2,2.2],[18.2,39.6,2.8,1.4,2.6],[20.6,47.2,2.8,1.4,2.4],[21.6,50,1.1,1.3,2.2],[18.8,56.8,1.1,1.6,2.4],[18.6,59.8,-.1,1.8,2.4]];
k.beck('town-stream',stream,{depth:.36,flow:.3});
// A spring at the foot of the granite back leaks across the yard, falls beside the ramp and leaves by a slip. A cart did not get over it.
k.beck('leak',[[65.8,39,4.12,1.2,1.2],[63.6,40.8,4.12,.95,1.4],[62.8,44,4.12,.95,1.6],[62.9,48.6,4.12,1,1.8],[63,52.4,4.12,.95,1],[62.3,57.8,.96,1,1.3],[61.8,63,.96,.9,1.2],[62.3,67,.96,.9,1.2],[62.2,70.4,.96,.9,1.2],[62.4,72.8,.02,1,1]],{depth:.26,flow:.24});
k.pond('river',{at:[66,92],shape:[{polygon:[[-6,66],[6,67.6],[13,70],[15.6,65],[17,60.6],[22.4,60.6],[24,65],[27.4,69.4],[30.4,73],[36.2,73.8],[39.2,69],[40,65.6],[43,64.4],[46.6,64.4],[49.4,66.4],[49.6,71.4],[55,76],[60,75.6],[64.6,76.2],[70.8,77.8],[75.8,75.2],[79.8,74.2],[86.2,71.1],[87.4,76],[90.6,79],[94,76.6],[96,72.8],[100,72.6],[105,74.4],[110,73],[115,71],[120,72.4],[127,73],[133,70],[146,71],[146,116],[-6,116]]}],level:0,depth:1.9,shore:3.4,flow:[.16,.02]});
// Shoals: the bar in the river and the gravel that runs out to it; reeds at the stream mouth; mud between the landings; two slips.
const dry=curve([[108,71,1.05],[113,76.4,.7],[111.6,83,.42],[105,88.4,.38],[95,90.4,.5]],1),isle=curve([[73,92.6,.35],[79,91.8,.8],[86,90.4,.95],[92,90.2,.8]],1),shoal=curve([[36,90,0],[46,88.4,0],[55,91.6,0]],1),weir=curve([[96,86.6,-.2],[99.4,84.8,-.28],[104.6,83.8,-.28],[109,85.2,.1]],1),slips=[[[62.2,71.6,.35],[62.4,73.6,-.12],[62.8,81,-.62]],[[77.6,70.4,1.1],[77.6,74,.6],[78.2,80,-.62]]];
const sills=[[69.6,47.6,3.6,2.1,18,1.3],[43.6,30.4,2.8,1.6,10,1],[76.6,29.4,2.2,1.4,-30,.95],[68,41.4,2.2,1.3,15,.9],[88.6,43.4,2,1.2,-20,.7],[56.2,24.2,3.1,1.7,14,1.25],[70.4,31.4,2.6,1.2,-12,.9]].filter(r=>r[2]);
const sillAt=(x,y)=>sills.some(([a,b,c,d,w])=>{const t=w/57.3,p=x-a,q=y-b;return Math.hypot((p*Math.cos(t)+q*Math.sin(t))/c,(-p*Math.sin(t)+q*Math.cos(t))/d)<1.05;});
// Ways down into the reeds and the mud.
const downs=[curve([[13.6,62.6,3.55],[13.9,65,3.1],[14.4,67,2],[15.8,68.8,.75],[17.6,70.2,-.1]],.6),curve([[24.4,68.2,-.05],[27.2,67,.85],[29.8,65.8,1.15]],.6),curve([[38.8,62.8,1.85],[39.6,64.8,1.4],[41.6,66,.75],[44.8,66.6,.32]],.6)];
// Where wheels and feet have gone for three hundred years the yard is worn down: from the bridge to the ford, to the ramp and the stair, and round the place where carts were loaded.
const worn=[[[26,46.2],[28.6,43.6],[34.8,42.5],[37.1,43.3],[43.4,43.4],[44.3,41.3],[50,41.4],[52.4,44.4],[58.6,47.2]],[[51,46.2],[54,48.6],[55.6,51.4]],[[37,41.4],[37.6,43.8]],[[66,45.6],[71,45.2],[76.2,46.4],[78.6,49],[82.4,50.2],[86.2,48.4],[86.6,45]],[[38,30.2],[43,27.6],[50,27],[57,28.2],[66,27],[73,26.2],[79.4,27]],[[57,60.6],[57,66]],[[57.4,65.6],[54.8,71.4]],[[67.4,66],[70,65.2],[76,66.4],[83.6,66]],[[70,65.2],[71.8,69.4],[70,74]]].map(l=>curve(l.map(([x,y])=>[x,y,0]),1));
const ruts=(x,y)=>Math.min(...worn.map(l=>nearest(l,x,y).d)),plot=[32.4,50.2,2.9,1.2];
// Hollows in the banks of the two cut ways: [along, half width, how far in]. Between them the rock stands out.
const under=curve([[124.2,31.6,10.2],[122.6,24.4,12.4],[118.6,18.8,13.8],[112.6,17,14.2],[106.4,18.2,13.8],[101,21.8,12.6]],.6),nooks=[[104.6,1.3],[111,2.5],[117.2,1.4]],haul=curve([[112,43.6,6.2],[109.4,47.6,4.7],[106.2,54,2.1],[105.4,59.6,1.5],[103.8,66,1.05]],.6);
const nook=(rows,t)=>Math.max(...rows.map(([c,w])=>1-smooth(Math.abs(t-c),w*.7,w*.7+1)));
// A ledge of wet stone at the foot of the east bank, under the bridge: one goes along it bent a little, and up behind the houses.
const ledge=curve([[25.2,49.4,4.5],[23.7,49.4,3.6],[22.2,49.3,2.98],[22.1,47.4,2.96],[22.1,44.8,2.96],[22,42.4,3.0],[21.5,40,3.35],[20.8,37.4,4.6],[20.75,34.8,5.8],[21.2,33,6.6],[22.5,31.3,7.2],[24.1,30.7,7.35],[25.9,29.8,7.42]],.5);
k.touch((x,y,z)=>{
  if(x>18.5&&x<27.5&&y>28&&y<50){const q=nearest(ledge,x,y);if(q.d<1.7)z=lerp(q.row[2],z,smooth(q.d,.62,1.35));}
  // The quay runs up to the foot of the rock and ends there.
  if(x>79.5&&x<86.3&&y>69.4&&y<76.4){const edge=74-(x-79.8)*.46;z=y<=edge?Math.min(z,QUAY):Math.min(z,-.35-(y-edge)*.3);}
  if(x>86.3&&x<90&&y>71&&y<80)z=Math.min(z,5.5);
  // Worn ways, the banks of them, the root mound of the old tree, a bed of earth for the porters' greens.
  if((y>38&&y<52&&x>25&&x<90||y>22.6&&y<33&&x>38&&x<79||y>60&&y<74&&x>50&&x<84&&Math.abs(x-62.3)>2.8)&&!(Math.abs(x-40)<3.6&&y>38&&y<47.6)&&!sillAt(x,y)){const d=ruts(x,y)+(fbm(x*.4,y*.4,2,61)-.5)*.8,deep=y<34||y>58?.17:.3;z+=.24*smooth(d,1.1,2)*(1-smooth(d,2.4,4.2))*(.4+1.2*fbm(x*.22,y*.22,2,63))*deep/.3-deep*(1-smooth(d,.7,1.7));}
  {const d=Math.hypot(x-31.6,y-40.8);if(d<4&&y>38.9)z+=.34*(1-smooth(d,1.5,3.6));}
  {const d=Math.max(Math.abs(x-plot[0])/plot[2],Math.abs(y-plot[1]-(x-33)*.06)/plot[3]);if(d<1.5&&y<51.6)z=lerp(z,YARD+.42,1-smooth(d,.86,1.16));}
  // Under the wall: a niche to sit in, ribs of rock beside it, a ledge over the drop.
  if(x>101&&x<124&&y<24&&y>11){const q=nearest(under,x,y),z0=q.row[2],n=nook(nooks,x+(fbm(x*.5,y*.5,2,67)-.5)*1.2);
    if(y<q.row[1]&&q.d<6&&x<120){const up=q.d<3.4?0:q.d<4.3?1.1:9;z=lerp(Math.max(z,z0+2.5*smooth(q.d,1.7,2.6)-.6*smooth(q.d,3,5)),Math.min(z,z0+up),n);}
    if(y>q.row[1]&&q.d>1.9&&x>102&&x<113.4){const rib=1-smooth(Math.abs(x-107.2+(y-19)*.25),.8,1.7);z=lerp(z,Math.max(z,z0-.1-(q.d-1.9)*.42),rib*(1-smooth(y,21.8,23)));const seat=1-smooth(Math.abs(x-110.6),1.2,2);if(q.d<4.2)z=lerp(z,z0-.5,seat);}}
  if(x>99&&x<114&&y>46&&y<62.5&&Math.abs(y-54.4)>1.9){const q=nearest(haul,x,y),w=x<q.row[0],n=nook(w?[[49.2,1.2],[58.6,1.5]]:[[57.8,1.3]],y);if(q.d>1.2&&q.d<4)z=lerp(z,Math.min(z,q.row[2]+(q.d<2.3?0:q.d<3.2?1:9)),n);}
  const n=(fbm(x*.3,y*.3,3,71)-.5)*1.4,up=(z,q,h,half,soft)=>lerp(z,Math.max(z,h),1-smooth(q.d+n,half,half+soft));
  if(y>63.6&&y<82&&x<32){const d=Math.hypot((x-20.6)/11,(y-71)/8.6)+(fbm(x*.16,y*.16,3,31)-.5)*.5;z=lerp(z,Math.max(z,-.24+(fbm(x*.42,y*.42,2,33)-.45)*.7),1-smooth(d,.62,1));}
  if(x>38&&x<50.4&&y>63.6&&y<80){const w=Math.min(1,smooth(x,38.4,40)*(1-smooth(y,72,79)));const thread=Math.abs(x-42.4-Math.sin(y*.55)*1.6);z=lerp(z,Math.max(z,Math.min(.55,.42-(y-64)*.045+(fbm(x*.35,y*.35,2,37)-.5)*.5)-(1-smooth(thread,.3,1.5))*.5),w);}
  for(const [cx,cy,a,b,yaw,rise] of sills){const w=yaw/57.3,dx=x-cx,dy=y-cy;if(Math.abs(dx)>7||Math.abs(dy)>7)continue;const u=(dx*Math.cos(w)+dy*Math.sin(w))/a,v=(-dx*Math.sin(w)+dy*Math.cos(w))/b,d=Math.hypot(u,v)+(fbm(x*.5,y*.5,2,51)-.5)*.5,step=1-smooth(d,.62,1.02);z+=rise*step*(.72+.28*(1-smooth(d,.2,.55))+(u*.16));}
  const wide=(fbm(x*.11,y*.11,2,43)-.45)*3;z=up(z,nearest(dry,x,y),nearest(dry,x,y).row[2],1.35+Math.max(0,wide*.5),3.4);const b=nearest(isle,x,y);z=up(z,b,b.row[2]+(fbm(x*.2,y*.2,2,41)-.5)*.35,Math.max(2,1.6+wide),4);
  if(x>92&&x<113&&y>79&&y<90){const w=nearest(weir,x,y);z=up(z,w,w.row[2]+(fbm(x*.4,y*.4,2,47)-.5)*.25,1.5,3.6);}
  const s0=nearest(shoal,x,y);z=up(z,s0,.12+(fbm(x*.25,y*.25,2,45)-.5)*.5,.5+wide*.6,6);
  for(const s of slips){const q=nearest(s,x,y);if(q.d<2.4&&y>71)z=lerp(q.row[2],z,smooth(q.d,1.6,2.3));}
  for(const w of downs){const q=nearest(w,x,y);z=lerp(q.row[2],z,smooth(q.d,1,2.1));}
  return z;});
k.paint((x,y,q,m)=>{const n=fbm(x*.13,y*.13,3,7);
  if(k.bare(x,y)>.42+(n-.5)*.5&&q.core>q.half*.7&&q.z>.4||sillAt(x,y))return 'rock';
  if(q.z<.75&&q.wet<3&&y>62)return x>38&&x<51&&y<80?'dirt':n>.55?'dirt':m;
  if(y>79&&x>70)return n>.5?'grass':'dirt';if(q.wet<.4)return m;
  const cut=x>100&&x<126&&y>11&&y<25||x>99&&x<114&&y>46&&y<63;if(x>109.4&&x<113.6&&y>14&&y<16.4&&q.slope<40)return 'dirt';if(cut&&q.slope>25)return 'rock';
  if(y>38&&y<52&&x>25&&x<90||y>22.6&&y<33&&x>38&&x<79||y>60&&y<74&&x>50&&x<84){const d=ruts(x,y);if(d<1+n*.5)return 'path';if(d<1.8)return 'dirt';if(Math.hypot(x-31.6,y-40.8)<3.4)return 'dirt';if(Math.abs(x-plot[0])<4.6&&Math.abs(y-plot[1])<1.9)return 'dirt';}
  if(x>72&&y>84)return n>.52?'grass':'dirt';if(q.slope>36)return 'rock';if(q.slope>24)return m;
  const yard=y>37&&y<53&&x>26&&x<98,quay=y>59&&y<77&&x>29&&x<86,top=y>22&&y<33&&x>36&&x<81;
  if(quay)return q.way<.4?'path':n>.5?'grass':'dirt';if(yard||top)return q.way<1.2?(n>.66?'grass':n>.42?'dirt':'path'):n>.58?'grass':'dirt';
  if(x>97&&y>48&&y<71)return q.way<1+n*2.4?'dirt':m;return m;});

// The wall. It keeps to the top of the rock.
// One walk from end to end, with the stream under it at the mouth and a gap where the rock let it down.
const PLAIN='act3-town-wall-plain',west=rampart(k,'wall-w',[[2,24],[7,18.4],[13.6,14.4],[23.1,12.05],[29.8,11.5],[41,11],[53,12.4],[59,12.7],[71,12.5],[82.6,14.4],[93.4,16.6],[101,14.2]],{at:[[26.4,12,'act3-wall-culvert'],[98,15.2,PLAIN]]});
rampart(k,'wall-e',[[107,12.2],[112.4,10.9],[118.6,11.6],[127.6,17.8],[133,24]]);
k.lay(k=>{k.prop('wall-breach','act3-town-wall-broken',[104,13.4],{yaw:12,pad:false,airborne:true,floor:true,z:k.ground(104,13.4)-.5,part:'town-wall'});
  // Steps up to the walk, on the near side, beside the length that has no parapet.
  const w=west.at(-1),out=2.55,along=-1,x=w.x+w.ux*along-w.uy*out,y=w.y+w.uy*along+w.ux*out;k.prop('wall-steps','act3-wall-stair',[x,y],{yaw:w.yaw,pad:false,airborne:true,floor:true,z:+w.z.toFixed(2),part:'town-wall'});});

// Stores, each on what level it could get.
// Small things lie on the ground as it is.
const lie=(id,asset,[x,y],o={})=>k.lay(k=>k.prop(id,asset,[x,y],{...o,pad:false,airborne:true,z:+(k.ground(x,y)+.03).toFixed(2)}));
// A house stands on ground made level for it, at a height that was chosen.
const house=(id,asset,[x,y,z],yaw)=>{const s=k.doodads[asset].act1Model.solid,r=+(Math.hypot(s[0],s[1])/2+.3).toFixed(2);k.shelf(id+'-seat',[x,y,z],{r,lip:1.7,exact:true});return k.prop(id,asset,[x,y],{yaw,pad:r});};
const homes={};
const town=(id,asset,[x,y,z],front,axes=[1,1,1])=>{const s=k.doodads[asset].act1Model.solid,t=Math.atan2(front[0],front[1]),c=Math.cos(t),v=Math.sin(t),w=s[0]*axes[0]/2+.1,d=s[1]*axes[1]/2+.1;homes[id]={x,y,z,t,axes};
  k.shelf(id+'-seat',[x,y,z],{shape:[{polygon:[[-w,-d],[w,-d],[w,d],[-w,d]].map(([a,b])=>[+(x+a*c+b*v).toFixed(2),+(y-a*v+b*c).toFixed(2)])}],lip:.9,exact:true});
  return k.prop(id,asset,[x,y],{face:[x+front[0]*20,y+front[1]*20],axes,pad:false,airborne:true,floor:true,z:z+.02,part:'town'});};
// What is built against a house is given in the house's own measures: [along its front, out from its middle], height over its ground.
const fit=(id,home,asset,[a,b],up,turn=0,axes)=>{const h=homes[home],c=Math.cos(h.t),v=Math.sin(h.t);return k.prop(id,'act3-'+asset,[+(h.x+a*c+b*v).toFixed(3),+(h.y-a*v+b*c).toFixed(3)],{yaw:h.t*180/Math.PI+turn,...(axes&&{axes}),pad:false,airborne:true,floor:true,z:+(h.z+.02+up).toFixed(3),part:'town'});};
// A stair along one side of a house, `edge` from its middle; going up it, the house is on the right. One that starts on the ground has a level foot.
const flight=(id,home,kind,side,along,edge,up)=>{const o=edge+.5,foot=.5*.245*14+.55;if(kind==='ground'){const h=homes[home],c=Math.cos(h.t),v=Math.sin(h.t),[a,b]={back:[along+foot,-o],right:[o,along+foot],left:[-o,along-foot],front:[along-foot,o]}[side];k.shelf(id+'-foot',[+(h.x+a*c+b*v).toFixed(2),+(h.y-a*v+b*c).toFixed(2),h.z],{r:.95,lip:1.2,exact:true});}
  const [at,turn]={back:[[along,-o],0],right:[[o,along],-90],left:[[-o,along],90],front:[[along,o],180]}[side];return fit(id,home,'steep-flight-'+kind,at,up,turn);};
house('store-b','act3-storehouse',[47,18,8.4],5);house('store-c','act3-workshop',[67,18.4,8.9],-9);house('store-d','act3-slate-shed',[77.4,20,8.6],-28);house('store-e','act2-granary',[87,28,9.4],-60);
// The town on the water. Every house is given the level of its floor; eaves and galleries meet because the storeys are of one height
// (waterside.mjs). `front` is the way it looks. Ground under it is cut to its own foot and no further.
const N=[0,-1],S=[0,1],E=[1,0],W=[-1,0];
const plank=(id,[x,y,z],yaw=0,long=1)=>k.prop(id,'act3-roof-plank',[x,y],{yaw,axes:[long,1,1],pad:false,airborne:true,floor:true,z,part:'town'});
// West bank: two rows with the lane between them, backs to the stream.
town('w-gallery','act3-two-front',[9.9,35.4,6.2],[1,.10],[1.12,1,1]);town('w-low','act3-low-shop',[15.1,37.6,5.4],W,[1,.86,1]);town('w-hut','act3-low-hut',[15.7,30.9,7.2],[-.3,1],[.86,.86,1]);
town('w-corner','act3-two-round',[9.6,49.8,4.8],[1,.1]);town('w-store','act3-low-store',[16.2,50.9,4.3],[-1,.1],[1,.94,1]);
// East bank: backs over the water, galleries over the alley.
town('e-board','act3-two-board',[23.55,34.2,6.75],[1,-.14],[.86,1,1]);town('e-front','act3-two-front',[24.75,40.5,4.9],[1,-.06],[.96,.95,1]);town('e-low','act3-low-row',[25.0,53.8,3.5],E,[.96,.84,1]);
town('alley-hut','act3-low-hut',[30.3,22.6,8.2],[-1,.3],[.9,.9,1]);town('tree-row','act3-low-row',[32.3,37.5,4.7],S,[1,.84,1]);
// Along the upper street.
town('top-shop','act3-low-shop',[35.3,22.9,TOP],S,[1.1,.9,1]);town('top-hut','act3-low-hut',[41.4,23.4,TOP],S,[1.1,1,1]);town('top-round','act3-two-round',[56.0,20.8,TOP],S);town('top-hut-b','act3-low-hut',[61.0,22.4,TOP],[-.1,1]);
town('brink-store','act3-low-store',[46.6,31.3,TOP],N,[1.06,.9,1]);town('brink-round','act3-two-round',[52.4,31.5,TOP],N,[.84,.9,1]);
// The yard. The road goes under the upper rooms of the inn.
town('inn','act3-inn',[40.05,42.7,YARD],E);town('inn-hut','act3-low-hut',[40.9,36.1,YARD],E);town('yard-store','act3-low-store',[32.4,45.5,YARD],N,[.94,.86,1]);
town('yard-round','act3-two-round',[47.5,44.2,YARD],S);town('tower','act3-tower',[52.3,38.2,YARD],S);town('yard-back','act3-two-front',[40.3,51.2,YARD],N);town('yard-low','act3-low-store',[48.3,50.3,YARD],N,[.96,.86,1]);
town('yard-east','act3-two-front',[69.6,50.6,YARD],N,[.96,.9,1]);
// Below the yard: their eaves are at the feet of whoever stands on its edge.
town('slip-low','act3-low-row',[46.45,55.2,1.5],S);town('slip-shop','act3-low-shop',[38.4,58.7,1.65],E,[.96,.9,1]);town('landing-shop','act3-low-shop',[33.0,63.3,1.15],S,[.94,.94,1]);town('ramp-row','act3-low-row',[52.6,58.8,1.2],W,[.96,.86,1]);
town('bank-low','act3-low-store',[29.3,58.4,2.1],[-1,0],[1,.62,1]);town('quay-front','act3-two-front',[65.9,57.6,1.35],S,[.78,.95,1]);town('quay-store','act3-three-store',[79.5,61.2,QUAY],S);
// Over the water to the east, where the carriers live: poorer, older, and only one of them has an upper floor.
town('carrier-front','act3-two-front',[119.2,43.6,5.9],S,[.94,.9,1]);town('carrier-hut-b','act3-low-hut',[119.4,54.0,5.15],W,[.95,.95,1]);
// Three storeys where the lanes meet: the cloth merchant between the inn and the tower, the eating house over the alley.
town('loft','act3-three-loft',[46.0,37.3,YARD],S,[.82,1,1]);town('alley-corner','act3-three-corner',[32.3,31.2,6.95],W);
// Up the outsides of them. The tower can be gone up to its open floor, and from there, while its roof is being mended, on to the tiles.
flight('tower-up','tower','upper','back',0,2.70,3.3);flight('tower-top','tower','top','right',0,2.65,6.2);flight('tower-roof','tower','roof','front',-.45,2.45,8.9);
flight('loft-up','loft','upper','front',0,2.55,3.3);flight('inn-up','inn','upper','back',-1.0,2.6,3.3);flight('inn-roof','inn','roof','back',2.05,2.6,6.2);
flight('corner-foot','alley-corner','ground','right',.665,2.95,0);flight('corner-up','alley-corner','upper','right',.40,2.95,3.3);
flight('quay-foot','quay-store','ground','right',.665,3.10,0);flight('quay-up','quay-store','upper','right',.40,3.10,3.3);
fit('brink-staging','brink-store','roof-staging',[3.82,0],0,90);
// Covered ways over the alley and, higher up, over the water, from one bank's galleries to the other's.
const sky=(id,[x0,y0],[x1,y1],z)=>k.prop(id,'act3-sky-walk',[(x0+x1)/2,(y0+y1)/2],{yaw:-Math.atan2(y1-y0,x1-x0)*180/Math.PI,axes:[+(Math.hypot(x1-x0,y1-y0)/4.2).toFixed(3),1,1],pad:false,airborne:true,floor:true,z,part:'town'});
sky('sky-alley',[26.0,32.25],[29.56,32.15],10.17);sky('sky-water-a',[12.42,37.45],[16.78,37.2],9.72);sky('sky-water-b',[16.78,37.2],[21.0,35.55],9.91);
k.prop('sky-water-pier','act3-sky-pier',[16.78,37.2],{yaw:3,pad:false,airborne:true,floor:true,z:9.72,part:'town'});
// Drying floors on two ridges.
fit('perch-back','yard-back','roof-perch',[0,0],6.98);fit('perch-front','e-front','roof-perch',[.2,0],6.98);
// Ways over the roofs. Most gaps are left as they are.
plank('way-street',[40.9,34.2,8.02],90,.92);plank('way-inn',[42.15,38.1,7.68],90,.92);plank('way-round',[44.0,46.05,7.68],0);plank('way-tower',[50.3,42.0,7.68],90);plank('way-back',[42.1,48.3,7.68],90,.95);
plank('way-slip',[41.6,55.0,4.98],0,1.05);plank('way-landing',[36.5,62.45,4.46],-10,1.05);plank('way-ramp',[50.5,56.4,4.66],0);plank('way-ramp-b',[53.0,54.4,4.62],90);
k.prop('tower-stair','act3-gallery-stair',[57.5,39.0],{pad:false,airborne:true,floor:true,z:YARD-.02,part:'town'});
k.prop('ledge-stair','act3-water-stair',[23.6,49.45],{yaw:180,scale:.84,pad:false,airborne:true,floor:true,z:2.95,part:'town'});
house('alley-house','act3-tile-house',[35.8,18.3,8.5],-12);house('wash-house','act3-straw-house-b',[11.4,27.2,7.4],38);
house('watch','act3-watch-room',[93,38.2,5.7],-18);town('shed','act3-board-shed',[33.6,56.3,2.4],[.1,1]);town('boathouse','act4-boathouse',[45.4,60.7,1.8],[.1,1],[.9,.85,1]);house('quay-shop','act3-shop',[72,59.8,1.4],9);
house('shrine','act3-shrine-hall',[8.4,58.8,3.6],24);
house('hut-a','act3-straw-house',[98.6,51,5.05],-13);house('hut-b','act3-straw-house-old',[114.6,49.4,5.6],21);house('hut-c','land-straw-hut',[112.4,58.6,3.2],-30);house('hut-d','act3-straw-house-b',[125.6,55.8,4.9],-62);house('hut-e','land-straw-hut',[99,60.6,2.2],34);house('hut-f','act3-lean-to',[108.8,62.6,2.2],16);
k.lay(k=>k.prop('blind-door','act3-tall-gate',[27.6,14.8],{yaw:-6,scale:.8,pad:false,airborne:true,z:Math.max(k.ground(27.6,14.8),k.ground(26.4,14.8),k.ground(28.8,14.8))+.03}));

// The carriers' village over the water. They sleep over the frames they carry with, and build on posts where the bank gives out:
// straw, clay and bark, nothing bought. The long lodge looks on the place where the carts turn.
const face=a=>[Math.sin(a*Math.PI/180),Math.cos(a*Math.PI/180)];
town('lodge','act3-two-porter',[100,42.35,5.3],S,[.84,1,1]);town('straw-high','act3-two-straw',[124.8,46.9,6.7],face(-75));town('straw-lane','act3-low-straw',[107.9,57.1,4.35],W,[.85,.92,1]);
town('straw-shore','act3-two-straw',[92.0,60.7,1.7],face(8));town('straw-mid','act3-low-straw',[116.4,63.3,2.8],face(-160),[.95,1,1]);
town('ring-round','act3-two-round',[84.2,53.4,4.75],N,[1,.92,1]);town('ring-row','act3-low-row',[75.7,53.5,4.1],N,[.94,.9,1]);
town('brink-east','act3-two-board',[71.9,31.9,TOP],N,[.94,.96,1]);town('brink-hut','act3-low-hut',[76.8,31.8,TOP],N);
flight('lodge-stair','lodge','ground','front',-.95,2.55,-.16);
const lamps=(id,[x0,y0],[x1,y1],z)=>k.prop(id,'act3-lamp-line',[(x0+x1)/2,(y0+y1)/2],{yaw:-Math.atan2(y1-y0,x1-x0)*180/Math.PI,axes:[+(Math.hypot(x1-x0,y1-y0)/6).toFixed(3),1,1],pad:false,airborne:true,z,part:'lights'});
lamps('lights-alley',[26.3,39.6],[30.2,38.2],8.2);lamps('lights-lane',[26.2,30.0],[29.7,30.4],9.8);lamps('lights-street',[54.6,22.9],[52.9,29.6],11.1);lamps('lights-street-b',[41.6,25.0],[45.0,29.3],11.2);
lamps('lights-quay',[63.4,59.5],[58.2,62.6],4.9);lamps('lights-carriers',[116.2,45.2],[113.4,47.0],8.8);lamps('lights-lodge',[103.2,43.0],[106.6,46.6],8.6);
const stand=(id,asset,[x,y],yaw,scale=1)=>lie(id,'act3-'+asset,[x,y],{yaw,scale});
stand('stall-a','stall-fish',[66.5,63.6],-12);stand('stall-b','stall-brass',[69.4,67.2],160);stand('stall-e','stall-cloth',[58.4,26.0],170);
stand('frames-lodge','jige-row',[96.6,47.5],180);stand('frames-gate','jige-row',[115.6,39.4],0,.95);
for(const [i,[x,y,yaw,of]] of [[102.9,47.2,170,'jige-wood'],[102.4,48.3,200,'jige'],[110.5,53.8,10,'jige-sacks'],[122.0,52.2,-80,'jige-wood'],[107.5,56.9,30,'jige'],[114.8,61.0,160,'jige-jars'],[88.8,63.6,20,'jige-wood'],[79.2,49.2,180,'jige-sacks'],[73.6,49.1,30,'jige'],[56.6,64.8,-40,'jige-jars'],[36.2,26.4,20,'jige-wood']].entries())stand('frame-'+i,of,[x,y],yaw);
stand('seat-persimmon','bench',[120.4,47.6],70);stand('seat-ring','bench',[86.6,50.9],-20);stand('seat-lane','bench',[106.3,49.3],15,.9);stand('seat-wash','bench',[15.6,27.6],40,.9);

// Cut stone holds the levels apart where rock does not, except where it has given way.
const bank=(id,rows,top,{asset='act3-revet',tall=3.6,skip=[]}={})=>{let n=0;for(let i=1;i<rows.length;i++){const [a,b]=[rows[i-1],rows[i]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),c=Math.max(1,Math.round(L/6)),yaw=-Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;for(let q=0;q<c;q++,n++){if(skip.includes(n))continue;const t=(q+.5)/c;k.work(`${id}-${n}`,[+lerp(a[0],b[0],t).toFixed(2),+lerp(a[1],b[1],t).toFixed(2)],top-tall,{stone:[asset]},{yaw,floor:true,part:'bank',axes:[+(L/c/6+.02).toFixed(3),1,1],calm:.1});}}};
bank('bank-top',[[39.2,33.2],[50,33.5],[58,34.1],[66,32.9]],TOP);
bank('bank-yard',[[36.6,53.6],[43.2,53.3]],YARD);bank('bank-yard-b',[[65.4,53.2],[72.6,51.9]],YARD);
// The stream goes between cut stone as far as the houses do.
bank('canal-e',[[23.05,37.6],[23.15,44.0]],4.85);bank('canal-w',[[16.9,42.9],[16.85,37.4]],5.5);bank('canal-w-b',[[18.7,54.2],[18.8,47.6]],4.2);
const low={asset:'act3-revet-low',tall:1.9};
bank('wharf',[[48.8,64],[48.8,71.2],[55.2,75.4],[60.4,75]],QUAY,low);bank('wharf-b',[[64.6,75.7],[70.6,77.2],[75.6,74.6]],QUAY,low);bank('wharf-c',[[79.6,74.1],[86,71.2]],QUAY,low);
bank('landing-w',[[29.8,72.4],[36.4,73.2],[38.7,68.4]],1.1,low);

// What was left on the way. The rice is all here. The rails beside it are empty.
const goods={
  'act3-sack-stack':[[56.4,41.2,-6],[43.3,47.1,66],[65.2,25.2,8],[66.4,30,-14],[88.6,47.8,24],[78.2,71.3,-28],[53.2,70.4,-58]],
  'act3-sack-bare':[[83.4,47.6,10],[82.2,46.2,14],[49.4,24.2,4],[66.4,73,-8],[56.8,69.2,-62]],
  'act3-sack-burst':[[61.6,49.9,30],[43.6,42.4,-40],[75.6,69.4,140],[68.8,24.8,70]],
  'act3-goods-a':[[66.6,44.7,-20],[41.0,27.9,70],[100.4,70,60]],
  'act3-goods-b':[[61,40.6,20],[58.6,51.2,30],[36.4,28.4,20],[107.4,67.2,-20]]};
for(const [asset,rows] of Object.entries(goods))rows.forEach(([x,y,yaw],i)=>lie(asset.slice(5)+'-'+i,asset,[x,y],{yaw}));
k.prop('cart-a','act3-load-cart',[59.4,44.2],{yaw:64}).prop('cart-b','act3-fallen-cart',[63.4,47.4],{yaw:-34}).prop('cart-c','act3-load-cart',[105.4,44.8],{yaw:-60}).prop('tags','act3-tag-rack',[84,42],{face:[80,50]});
k.prop('linen','act3-goods-b',[72.6,65.8],{yaw:-16}).prop('spoons','act3-spoons',[74.4,65],{face:[72,70]}).prop('bowls','act3-soban',[30.6,67]).prop('nets','act4-net-rack',[35.6,69.6],{yaw:64,scale:.8});
k.prop('hoist','cave-hoist',[72.8,72.8],{yaw:12});
k.lay(k=>k.prop('boat-keel','act3-ferry',[43.4,69.8],{yaw:34,scale:.8,pad:false,airborne:true,z:k.ground(43.4,69.8)+.3}));
k.work('boat-a',[56.6,79.4],-.14,{hull:['act3-ferry']},{yaw:72,stand:true}).work('ferry',[71.4,81],-.14,{hull:['act3-ferry']},{yaw:112,stand:true}).work('boat-b',[84.4,76.4],-.1,{hull:['act4-fisher']},{yaw:-50,stand:true});
k.prop('cove-boat','act4-fisher',[105.4,71],{yaw:62,scale:.8,pad:2.2});
// The old army's poles. While one stands, what lies round it gets up again.
k.prop('banner-yard','act3-banner',[53.2,48.2],{face:[30,50]}).prop('banner-top','act3-banner',[57,29.4],{face:[52,46]}).prop('banner-gate','act3-banner',[108,37],{face:[96,46]});
for(const [i,[x,y,yaw,flag]] of [[51.6,44.9,20,'risen-yard'],[55.4,50.2,-40,'risen-yard'],[54,28,70,'risen-top'],[60.4,30,10,'risen-top'],[105,39.6,30,'risen-gate'],[110.6,43.4,-60,'risen-gate']].entries())k.prop('husk-'+i,'act3-fallen-armour',[x,y],{yaw,state:{flag,is:false}});
k.prop('lamp-a','act3-paper-lamp',[29.6,42.2]).prop('lamp-b','act3-paper-lamp',[53.9,52.1]).prop('lamp-l','act3-paper-lamp',[37.3,44.9]).prop('lamp-m','act3-paper-lamp',[35.9,45.4]).prop('lamp-n','act3-paper-lamp',[12.3,41.4]).prop('lamp-o','act3-paper-lamp',[11.6,55.4]).prop('lamp-p','act3-paper-lamp',[44.9,41.9]).prop('lamp-q','act2-lantern-post',[51.2,64.2]).prop('lamp-r','act3-paper-lamp',[28.7,33.2]).prop('lamp-c','act2-lantern-post',[60.6,65]).prop('lamp-d','act2-lantern-post',[97.2,66]).prop('lamp-e','act3-paper-lamp',[111.6,34.6]).prop('lamp-f','act3-paper-lamp',[38.9,29.2]).prop('lamp-g','act2-lantern-post',[84.4,67.6]).prop('lamp-h','act3-paper-lamp',[116.4,52.6]).prop('lamp-i','act3-paper-lamp',[28.9,26.9]).prop('lamp-j','act2-lantern-post',[12.8,60]);
// The old intake: an arch in the foot of the hill, and the walls of rock that close on it.
k.cliffs('gate-rock',{levels:[9.6],min:2.6,steep:44,bed:2.1,soft:.1,joint:3.1,bold:1.1,crown:.8,talus:.8,where:(x,y)=>x>88&&x<125&&y<40&&y>(x>105?24:21)?1:0});
k.bluff([[104,31],[107.6,28],[110.4,25.6]],{lift:6,reach:7,soft:1.2,wander:.5}).bluff([[119.6,25.6],[121.4,29],[121.6,35]],{lift:3.6,reach:6,soft:1.2,wander:.5});
k.prop('intake','act2-stone-gate',[115,25.8],{face:[115,40],scale:.62});
// Somebody still keeps a fish fence in the slack water behind the bar.
for(const [i,[x,y,yaw,of]] of [[98.4,84.7,24,'act4-tide-weir'],[104.8,83.6,-4,'act4-tide-weir-gap']].entries())k.work('weir-'+i,[x,y],-.3,{stone:[of]},{yaw,floor:true,part:'weir',stand:true});lie('weir-net','act4-net-heap',[97.4,88.6],{yaw:30,scale:.8});
k.prop('bar-crane-a','act3-crane',[86,90.6],{face:[70,96]}).prop('bar-crane-b','act3-crane',[88.2,89.2],{face:[80,80]}).prop('bar-crane-c','act3-crane',[83.4,89.2],{face:[90,100]});

// Places nobody is sent to.
k.prop('wash-line','land-wash-line',[16.4,24.2],{yaw:52});
for(const [i,[x,y,yaw,b]] of [[24.7,22.4,80,'a'],[25,27.2,110,'a'],[25,29.8,60,'c'],[18.2,21.6,20,'b'],[17.8,24.6,70,'b'],[20.6,28.8,0,'c']].entries())lie('pool-stone-'+i,'act2-pond-stone-'+b,[x,y],{yaw});
k.lay(k=>k.prop('yard-tree','act2-thick-tree',[31.6,40.8],{yaw:40,scale:.72,pad:false,airborne:true,floor:true,z:+(k.ground(31.6,40.8)-.16).toFixed(2),part:'town'}));k.prop('yard-tree-cup','act2-offerings',[34.2,42.3],{yaw:30,scale:.7});
k.prop('head-pine','act2-cloud-pine',[89.1,73.7],{yaw:30,scale:.72,pad:1.6}).prop('head-cup','act2-offerings',[91.6,76.2],{yaw:190,scale:.7,pad:.6});
k.prop('shrine-pole','act3-sotdae-a',[9.8,63],{pad:.8}).prop('shrine-pole-b','act3-sotdae-small',[14.8,63.8],{pad:.8}).prop('shrine-cup','act2-offerings',[12.8,62.6],{yaw:200,scale:.8});
k.prop('stones-shoe','act2-straw-shoe',[121.6,64.6],{yaw:30,pad:.5});
house('hut-g','act3-slate-shed',[126.3,40.7,7.9],-90);
k.prop('hut-well','act2-well',[117.6,59],{yaw:20});
k.prop('knoll-pine','act2-cloud-pine',[127.8,63.6],{pad:2,yaw:200,scale:.7}).prop('store-pine','pine_b',[57.4,17.6],{scale:.9,pad:1.2});
k.corestones('loose',{rows:[[95.6,80.6,1.5,{yaw:30}],[99,78.6,.9],[86.6,81.4,1.1,{yaw:80}],[17,20.6,1.5,{split:true}],[101.4,27,1.8,{split:true,yaw:70}],[126.4,29,1.7,{yaw:50}],[7.4,54.6,1.2]],box:[88,16,128,42],where:(x,y)=>.3,count:6,size:[.6,1.5]});
lie('hut-jars','act2-jars',[104.2,49.4],{yaw:80});lie('hut-stook','land-field-stook',[103.6,58.7]);lie('hut-stook-b','land-field-stook',[101.6,59.8],{yaw:50});lie('hut-net','act4-net-rack',[106.6,61.6],{yaw:78,scale:.6});
lie('hut-line','land-wash-line',[117,56.8],{yaw:12});lie('shore-keel','act4-fisher',[112.4,71.4],{yaw:-30,scale:.75});lie('hut-persimmon','land-winter-persimmon',[121.8,49.4]);lie('sill-maple','act3-maple-red',[74.4,50.4]);
lie('top-tree','act3-maple-red',[59.0,20.4],{scale:.9});lie('shop-tree','land-winter-persimmon',[61.6,37.2],{scale:1.1});lie('lane-tree','land-winter-persimmon',[94.8,57],{scale:1.1});
lie('neck-willow','act2-willow-old',[117.8,69.2],{yaw:20,scale:.9});lie('gate-pine','act2-cliff-pine-b',[101,37.8],{yaw:120,scale:1.6});lie('intake-stone','act2-signstone',[110.4,31.4],{yaw:30});lie('intake-post','act3-tomb-post',[119.6,38],{yaw:10});
lie('wash-trough','land-trough',[28.2,28.6],{yaw:80});lie('wash-stone','act2-pond-stone-a',[27.2,22.8],{yaw:70});lie('cove-heap','act4-net-heap',[101.4,66],{yaw:40});
lie('stones-a','act2-cairn',[121,60.4]);lie('stones-b','act2-cairn',[123.2,62.2],{scale:.8});lie('stones-c','act2-cairn',[119.2,61.2],{scale:1.2});lie('cove-net','act4-net-rack',[111.2,66.6],{yaw:-24,scale:.8});
lie('cove-willow','act2-willow-old',[113.6,64.4],{yaw:200,scale:.9});lie('mouth-willow','act2-willow-old',[25.0,61.6],{yaw:70});lie('quay-willow','act2-willow-old',[87.4,60.4]);lie('rock-maple','act3-maple-red',[79.6,53.6]);
lie('rock-pine','act2-cliff-pine-b',[76,37.6],{yaw:60,scale:1.15});
lie('yard-persimmon','land-winter-persimmon',[58.6,41.2],{scale:1.15});lie('inlet-maple','act2-cliff-pine-b',[119.8,36.2],{scale:1.1});lie('inlet-pine','act2-cliff-pine-b',[109.6,37],{yaw:70,scale:1.4});lie('ramp-maple','act3-maple-red',[79.4,31.6],{scale:.9});lie('mud-willow','act2-willow-old',[51.8,67.4],{scale:.7,yaw:140});
for(const [i,[x,y,z,b,scale]] of [[95.6,74.4,-1,'a',1.6],[90.6,79.2,-1,'c',1.6]].entries())k.lay(k=>k.prop('river-stone-'+i,'act2-pond-stone-'+b,[x,y],{yaw:i*70,scale,pad:false,airborne:true,z:Math.max(z,k.ground(x,y)+.05)}));
// Where people sit down: the porters' rest by the tags, the tables of the quay shop, the net-menders' landing, the poles at the town's end.
k.prop('rest-roof','act3-lean-to-b',[87.2,41],{yaw:-8});lie('rest-jars','act2-jars',[84,40.4],{yaw:12,scale:.8});lie('rest-wood','land-wood-rick',[90.6,42.6],{yaw:70,scale:.8});
lie('shop-table','act2-set-table',[69.2,63.2],{yaw:20});lie('shop-table-b','act2-set-table',[71.6,63.2],{yaw:-30});lie('shop-jars','act2-jars',[76.3,56.8],{yaw:80});
lie('mend-heap','act4-net-heap',[30.9,70.2],{yaw:-20});lie('mend-anchor','act4-anchor',[35.4,66.4],{yaw:30,scale:.6});
lie('end-pole','act3-sotdae-b',[14.4,42.2],{yaw:10});lie('end-pole-b','act3-sotdae-small',[15.2,42.6],{yaw:30});lie('end-pine','act2-cloud-pine',[9.2,41.6],{yaw:60,scale:.7});lie('lamp-k','act3-paper-lamp',[112.9,15.7]);lie('watch-board','act2-baduk',[112,15.4],{yaw:25});lie('watch-seat','act2-pond-stone-a',[110.6,15.5],{yaw:70,scale:.6});lie('watch-pine','act2-cliff-pine-b',[107.6,14.8],{yaw:150,scale:.9});lie('leak-stone','act2-pond-stone-c',[64.6,37.7],{yaw:30});lie('leak-stone-b','act2-pond-stone-c',[67.4,39.6],{yaw:-30});lie('leak-stone-c','act2-pond-stone-a',[61.2,55.6],{yaw:10,scale:1.2});
// Party walls and back fences.
wallrun(k,'well-wall',[[28.6,51.9],[36.2,52.1]],{kind:'yard'});
wallrun(k,'hut-wall',[[92.2,47.2],[93,53]],{kind:'mud'});wallrun(k,'west-dyke',[[2,41.4],[6.6,40.6],[7.0,36.4],[6.6,32.4]],{kind:'dyke'});

k.sow('reed',{poly:[[8,67],[17,62],[24,62],[29.6,66],[29.6,74],[27,82],[12,82]],between:[-.42,.8],patch:.16,high:1.35,way:.9},{poly:[[38,64],[50,64],[50,72],[39,76]],between:[-.3,.5],patch:.62,way:.9},{poly:[[70,86],[96,86],[96,97],[70,97]],between:[-.2,.7],patch:.5,way:.6},{poly:[[112,69],[130,67],[130,76],[112,77]],between:[-.3,.8],patch:.2,way:.8});
k.sow('buckwheat',{patch:.3,poly:[[29.8,49.2],[35,49.3],[35,51.3],[30,51.3]]});lie('plot-stook','land-field-stook',[30.6,50.1],{yaw:20,scale:.8});lie('plot-stook-b','land-field-stook',[32.6,50.6],{yaw:80,scale:.8});
// What is behind the houses. The yard of the well: three kitchens wash here, and each has worn its own way to it.
k.prop('yard-well','act2-well',[36.3,48.7],{yaw:30,scale:.8,pad:.9});lie('well-trough','land-trough',[34.2,48.1],{yaw:12,scale:.8});lie('well-line','land-wash-line',[32.6,52.9],{yaw:4,scale:.8});lie('well-wood','land-wood-rick',[28.9,50.2],{yaw:84,scale:.7});
// Under the bridge somebody sleeps when it rains, and somebody brings him a bowl.
lie('under-mat','act2-offerings',[22.9,44.3],{yaw:80,scale:.7});lie('under-stone','act2-pond-stone-b',[20.9,42.8],{yaw:40,scale:.7});lie('under-net','act4-net-heap',[21.4,47.0],{yaw:60,scale:.62});
// Work left in the lanes.
for(const [id,x,y,yaw,z] of [['a',27.9,41.4,90],['b',34.9,40.9,0],['c',45.9,41.3,180],['d',48.6,26.9,0],['f',69.2,47.0,180],['g',31.2,67.0,8],['h',82.2,64.4,4]])lie('awning-'+id,'act3-lane-awning',[x,y],{yaw,scale:.9});
lie('alley-jars','act2-jars',[28.3,36.2],{yaw:40,scale:.8});lie('alley-wood','land-wood-rick',[28.4,31.2],{yaw:84,scale:.7});lie('alley-chimney','land-chimney',[35.5,40.3],{yaw:10,scale:.8});
lie('west-jars','act2-jars',[7.4,46.2],{yaw:200,scale:.8});lie('west-goods','act3-goods-a',[12.6,53.3],{yaw:30,scale:.8});lie('ramp-jars','act2-jars',[54.9,62.9],{yaw:80,scale:.7});
lie('tower-table','act2-set-table',[55.6,47.6],{yaw:30});lie('tower-baduk','act2-baduk',[60.4,42.2],{yaw:70});lie('street-sacks','act3-sack-stack',[53.0,24.6],{yaw:30,scale:.9});
// The market, packed up in a hurry: what was on the mats is still on the mats.
for(const row of `
table act2-set-table 44.2 25.6 20 .8|rack act3-tag-rack 49.6 28.9 180 .8|table act2-set-table 46.2 47.6 -30 .8|jars act2-jars 55.6 43.4 10 .7|goods-b act3-goods-b 48.6 41.8 20 .7|wood land-wood-rick 54.9 46.2 80 .7
brazier act3-brazier 50.2 47.6 0 .8|goods-a act3-goods-a 54.2 65.8 -20 .8|rack act3-tag-rack 62.8 61.6 180 .8|heap act4-net-heap 80.2 66.9 10 .8|goods-b act3-goods-b 78.4 65.9 70 .8|jars act2-jars 8.4 54.9 80 .7
stook land-field-stook 8.6 31.2 0 .8|table act2-set-table 108.8 50.6 40 .8|line land-wash-line 104.9 51.2 80 .7|net act4-net-rack 120.0 50.8 30 .6|goods-a act3-goods-a 101.0 46.6 20 .7|stook land-field-stook 123.0 58.2 30 .9
trough land-trough 119.8 57.2 70 .8|heap act4-net-heap 104.4 65.2 30 .7|goods-b act3-goods-b 43.4 28.2 0 .6|jars act2-jars 57.6 47.9 0 .7|heap act4-net-heap 39.8 66.4 20 .6
wood land-wood-rick 72.6 46.6 10 .6|table act2-set-table 76.4 65.9 20 .8|pallet act3-pallet 62.0 72.6 40 .7`.trim().split(/[|\n]/).entries()){
  const [i,text]=row,[id,asset,x,y,yaw,scale]=text.trim().split(' ');lie(`market-${id}-${i}`,asset,[+x,+y],{yaw:+yaw,scale:+scale});}
// Below the shrine: two boards and the stone they both lie on.
k.prop('low-plank-a','act3-roof-plank',[17.0,57.6],{yaw:0,axes:[1.3,1,1],pad:false,airborne:true,floor:true,z:3.34,part:'low'});k.prop('low-plank-b','act3-roof-plank',[21.2,57.6],{yaw:3,axes:[1.3,1,1],pad:false,airborne:true,floor:true,z:3.05,part:'low'});
k.work('low-pier',[19.15,57.6],1.9,{stone:['act2-pond-stone-c']},{yaw:20,scale:1.4,part:'low',stand:true});
// A roof that was being mended, with the tiles still laid out on it.
k.prop('mending-a','act3-roof-mending',[40.3,59.9],{face:[60,59.9],pad:false,airborne:true,floor:true,z:5.02,part:'town'});k.prop('mending-b','act3-roof-mending',[32.3,44.5],{face:[32.3,20],pad:false,airborne:true,floor:true,z:7.95,part:'town'});
lie('plot-persimmon','land-winter-persimmon',[35.4,50.6],{scale:.9,yaw:120});
k.sow('buckwheat',{poly:[[114.6,57.4],[119,57],[118.6,60],[114.6,60]]},{poly:[[13.6,33.4],[9.8,38],[8,35],[12,30.8]]}).sow('stubble',{poly:[[100.6,56.6],[104,56.4],[103.4,63],[100.4,62]]},{poly:[[12.8,47.8],[16,48.8],[15.6,53],[12.8,52]]});

// Behind the wall the town goes on; its lamps are the only ones over the fog.
for(const [i,[x,y,z,yaw]] of [[14,-9,13.2,0],[46,-10,14,0],[78,-10,14.6,0],[-8,24,8.4,90]].entries())k.work('city-'+i,[x,y],z,{part:[i%2?'act3-quarter-b':'act3-quarter-a']},{face:yaw?[x+20,y]:[x,y+20],part:'city'});
k.scatter({id:'willow',of:{'act2-willow-old':100},step:9,scale:[.8,1.1],slope:[0,30],way:[2.5,40],limit:5,density:(x,y)=>x>112&&y>64&&y<72||x<10&&y>61?.7:0});
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:3.4,scale:[.9,1.4],slope:[0,46],way:[2.6,60],limit:46,density:(x,y)=>x>88&&y<37||y<9||x>124&&y<52||x<8&&y<40?.5:0});
k.scatter({id:'bamboo',of:{'act4-bamboo-a':2,'act4-bamboo-b':2,'act4-bamboo-c':1},step:2.3,scale:[.6,.9],slope:[0,40],way:[1.4,50],limit:22,density:(x,y,a)=>x>125&&y>43&&y<58||x>38&&x<44&&y<16&&y>13||x>14&&x<20&&y<20?.8:0});
k.scatter({id:'flowers',of:{'act2-asters':3,'act2-irises':2,'act2-azalea':2},step:2.2,scale:[.8,1.25],slope:[0,36],way:[.3,9],limit:60,density:(x,y,a)=>a.wet<3.4&&x<30&&y<62?.35:k.bare(x,y)>.05&&k.bare(x,y)<.6?.2:.03});
k.scatter({id:'wet-stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:3,scale:[.5,1.2],way:[1,60],wet:[-.4,1.6],limit:34,density:(x,y,a)=>x<30&&y<64?.4:x>84&&y<78?.3:0});
k.brush({density:.7});

k.anchors({start:[12,44.6],yard:[52.4,46.6],'banner-yard':[53.2,46.6],'banner-top':[57,28],'banner-gate':[108,39],quay:[66,65.4],parcels:[72,68],store:[45,27.6],inlet:[114.6,34],exit:[115,29],out:'exit',bar:[88,87.4],'over-river':[60,63.4],
  'trace-tags':[83.4,43.4],'trace-stand':[83.8,46.6],'trace-bowls':[32,68],'trace-net':[37,66.8],'trace-keel':[46.6,67],wash:[27,26],head:[91.2,74.8],shrine:[13.4,61.8],stones:[121.4,62.8],'wall-top':[112.6,17],'trace-stones':[121,62],'trace-wash':[26.4,25.4],'trace-shrine':[13.8,61.8]});
k.actor('porter-1',[45,25.6,TOP],{role:'NPC',look:[45,40]});
k.actor('haulcart-1',[49.6,27.6,TOP],{kind:'minecart',level:15,role:'A1',look:[45,25]}).actor('store-shade',[40,28.6,TOP],{kind:'shade',level:15,role:'A2',look:[45,26]}).actor('store-ghost',[52.4,26.6,TOP],{kind:'ghost',level:15,role:'A2',look:[45,26]}).actor('store-human',[37,26,TOP],{kind:'human',level:15,role:'A2',look:[45,27]});
k.actor('yard-guard',[44.2,43.6],{kind:'sealGuard',level:15,role:'A1',look:[24,45]}).actor('yard-guard-b',[44.7,49.0],{kind:'sealGuard',level:15,role:'A1',look:[24,46]}).actor('yard-human',[58,46],{kind:'human',level:15,role:'A1',look:[30,46]}).actor('haulcart-2',[72,43.6],{kind:'minecart',level:15,role:'A2',look:[40,46]});
k.actor('top-archer',[60.6,27.6,TOP],{kind:'sealArcher',level:15,role:'B1',look:[50,46]}).actor('top-archer-b',[70,27.6,TOP],{kind:'sealArcher',level:15,role:'B1',look:[60,46]}).actor('top-guard',[63.4,29.6,TOP],{kind:'sealGuard',level:15,role:'B1',look:[56,40]});
k.actor('quay-drowned',[56,70.4],{kind:'drowned',level:15,role:'B2',look:[58,60]}).actor('quay-drowned-b',[68,72],{kind:'drowned',level:15,role:'B2',look:[60,60]}).actor('quay-drowned-c',[98,69],{kind:'drowned',level:15,role:'B2',look:[92,58]}).actor('quay-ghost',[77,68],{kind:'ghost',level:15,role:'B2',look:[62,62]});
k.actor('gate-guard',[104,42.6],{kind:'sealGuard',level:15,role:'C1',look:[90,46]}).actor('gate-guard-b',[106.6,41.2],{kind:'sealGuard',level:15,role:'C1',look:[90,46]}).actor('gate-archer',[113,42.4],{kind:'sealArcher',level:15,role:'C1',look:[92,46]});
k.spawn('rise-yard/0',[51.6,44.9],{kind:'sealGuard',level:15,role:'S1'}).spawn('rise-yard/1',[55.4,50.2],{kind:'sealGuard',level:15,role:'S1'}).spawn('rise-yard-again/0',[52.2,50.4],{kind:'sealGuard',level:15,role:'S1'}).spawn('rise-yard-again/1',[55,44.8],{kind:'sealArcher',level:15,role:'S1'});
k.spawn('rise-top/0',[54,28],{kind:'sealGuard',level:15,role:'S2'}).spawn('rise-top/1',[60.4,30],{kind:'sealArcher',level:15,role:'S2'});
k.spawn('rise-gate/0',[105.7,39.3],{kind:'sealGuard',level:15,role:'S3'}).spawn('rise-gate/1',[110.6,43.4],{kind:'sealGuard',level:15,role:'S3'}).spawn('rise-gate/2',[113.4,37],{kind:'sealArcher',level:15,role:'S3'});
k.spawn('from-water/0',[82,71],{kind:'drowned',level:15,role:'S4'}).spawn('from-water/1',[50.6,68],{kind:'drowned',level:15,role:'S4'}).spawn('from-water/2',[74,70],{kind:'drowned',level:15,role:'S4'});
k.rest([64,6.4,9.2],{name:'하역장 위 창고 처마',size:7});
k.walk('start','wash','store','wall-top','banner-gate').walk('start','shrine').walk('quay','head','bar').walk('banner-gate','stones','bar').walk('start','yard','quay','parcels').walk('yard','store','banner-top').walk('quay','bar').walk('yard','banner-gate','inlet','out');
await k.build();
