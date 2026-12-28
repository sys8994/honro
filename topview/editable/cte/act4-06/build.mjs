// 36장 · 쇠가 없는 마을 (저문골). A hollow in granite hills with one brook through it. The water came first and the people
// after: every kin built where a bend of the brook or a back of rock left them a level place, and the lanes are what was left
// between. Nothing here is iron, and nothing says so but the holes: in the anvil stone, the tree, the well, the doorposts.
import {chapter,form} from '../act2-kit/kit.mjs';
import {embank,rimstone} from '../landform/landform.mjs';
import {wallrun} from '../landform/town.mjs';
const {smooth,lerp,fbm,nearest,curve,clamp}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})});
const k=chapter({stage:36,title:'쇠가 없는 마을',size:[176,140],play:[8,8,168,128],campaign:{behaviors:{
  'gate-guard':wait(14,'hunt','gate'),'gate-human':wait(14,'hunt','gate'),'gate-shade':wait(14,'hunt','gate'),'gate-hound':wait(15,'hunt','gate'),
  'mill-drowned':wait(10),'mill-ghost':wait(11),'pit-lamp':wait(11),'pit-lamp-b':wait(11),'pit-stone':wait(10)}}});

// ------------------------------------------------------------------ the hills
k.mass([[0,0,40],[44,0,38],[88,0,37],[132,0,37],[176,0,36],[0,26,33],[26,6,33],[64,3,31],[150,8,31],[176,26,30],[0,56,24],[0,84,16],[24,96,8],[176,56,19],[170,90,11],[176,120,11],[166,122,9.6],[176,104,12],[168,104,10],
  [6,108,9],[8,118,5],[0,140,9],[26,138,4],[44,140,6],[66,138,7],[88,140,8],[110,138,7],[132,140,9],[154,130,9.4],[176,140,13],[112,34,17],[122,40,17.4],[128,60,13.6],[134,66,12.8],[62,34,16],[36,64,14],[30,44,20],[100,20,19.6],[72,26,17],[74,112.6,2.3],[68,113.4,2.2],[80,111,2.6]]);
k.grain({relief:2.4,swell:1.4,rib:.8,bed:.5});

// ------------------------------------------------------------------ the water
// The river below, from a slot in the rock at the east to the flats at the west; the brook from the fall down through the houses.
k.beck('stream',[[179,111,7.4,1.5,3],[170,111.4,7.4,2,3],[164,112,6.2,2],[156.4,113.4,6.2,2,4,.34],[152.6,115.2,2.5,3.4,4,.36],[145,117.8,2.5,2.2],[139.6,118.6,1.75,2.2],[127,117.8,1.75,2.4],[118.6,115.8,1.75,2],[114.8,115.8,1.15,2],[107,117.4,1.15,2.7,3,.32],[99,118.4,1.15,2.4],[88,118.6,1.15,3.2],[80.6,118.4,1.15,2.2],[77,118.4,.55,2.4],[66,119.6,.55,2.8],[52,120.2,.55,2.4],[48,121,0,2.4],[34,124.4,0,3],[18,130,0,3.4],[2,137,0,3.6]],{depth:.36});
const BROOK=[[113,1,25.4,1.1],[112.6,12.6,25.4,1.2],[112,17,19.4,2],[110.6,21.6,19.4,2.2],[108.6,25.4,17.7,1.3],[106.2,29,17.7,1.4],[101.6,33.8,15.6,1.2],[97.8,36.4,15.6,1.3],[95.4,39.4,14.7,1.2],[92,43,14.7,1.5],[89,46.4,13.8,1.3],[86,50.4,13.8,1.5],[83.6,54.2,10.8,1.5],[82.4,57.6,10.8,1.5],[82.6,61.4,8.6,1.3],[84,65,8.6,1.5],[86,68,7.9,1.3],[89,71,7.9,1.5],[91.6,74,7.2,1.4],[94.4,78,7.2,1.6],[95.2,81,6,1.1],[94,85.2,6,1.3],[91.4,88.4,4.3,1.1],[88,92,4.3,1.3],[85.8,94.8,3.4,1.1],[84.4,99,3.4,1.2],[84.6,101.6,2.45,1.2],[86.4,107.6,2.45,1.5],[88,113.2,1.15,1.7]];
k.beck('brook',BROOK.map(([x,y,z,h])=>[x,y,z,h,2.5,.3]),{flow:.34});

// ------------------------------------------------------------------ the ways
const road=(id,pts,o={})=>k.trail(id,pts,{half:1.5,shoulder:1,paved:true,...o}),path=(id,pts,o={})=>k.trail(id,pts,{half:1.1,shoulder:1.2,...o});
k.shelf('start',[158,78.6,11.4],{r:4.4,lip:3}).shelf('gate',[141.4,92.4,7.6],{shape:[{line:[[137.4,93.4,4],[145.6,90.6,4.6]]}],lip:2.6});
road('in',[[158,79,11.4],[153.4,83,10],[149.6,87.6,8.4],[142,92,7.6]],{half:1.9}).trail('main',[[139,91.4,7.6],[134,90,7.2],[128.6,87,6.8],[123,87.6,6.5],[117.4,91,6.2],[110.6,89.6,6.1],[105,85.4,6.5],[99.8,80.6,6.9],[94,76.8,7.15],[88.6,76.4,7.8],[81.4,74.6,8.5],[74,75.4,8.6]],{half:1.6,shoulder:1,paved:true});
// The village before the tree: the one level place that belongs to everybody.
k.shelf('green',[74.6,73,8.6],{shape:[{line:[[69.6,71,3.4],[74,70,3],[75,73.4,5],[81,74.6,3]]}],lip:1.8});
road('up-east',[[123,87.6,6.5],[125.2,81.4,7.8],[122.6,75.4,9.1],[116.8,71.4,10],[110.4,69,10.6],[105.4,64.2,11.4],[107.4,57.8,12.4],[113,53.4,13.2],[110.8,47,14],[104,43.4,14.6],[98,42.6,14.65],[93.6,41.4,14.65],[89.8,38,15.4],[87,34.4,16]],{half:1.35});
road('up-west',[[70.4,69.4,9],[66.6,63.4,10.5],[61,59,11.7],[60,52.6,12.8],[65,47.2,13.6],[72.6,45,14.2],[78.6,40.4,15],[84,36,15.9]],{half:1.3}).trail('brook-lane',[[76,72,8.6],[77.6,67,9.8],[77.8,62.4,11],[76.4,57.4,11.9],[77.2,51.6,12.8],[75.8,47.4,13.8],[73.4,45,14.2]],{half:.95,shoulder:.7,paved:true});
road('west',[[71,75.6,8.6],[66.4,78.6,8.3],[60.6,80.6,7.9],[55.4,78.8,8.1],[52.4,73.8,8.7],[47.4,72.4,8.6],[43.4,77,8.2],[43.6,85.4,7.6]],{half:1.35}).trail('out',[[44,86,7.6],[37.6,84,9.2],[32.8,79.4,11.2],[28.6,72.4,13.8],[24.6,65,16.6],[21,58,18.8]],{half:1.8,shoulder:1.4,paved:true}).shelf('rim',[20,54,19],{r:5.2,lip:3}).trail('rim-on',[[18,50,19],[14,44,19.8],[10,40,20.4]],{half:1.7,shoulder:2,paved:true});
road('low',[[138,97,7.4],[132,101.4,5.9],[125,103.2,4.6],[117,101.4,4],[110,103.8,3.5],[101,102.4,3.5],[93,104,3],[85.4,104.2,2.4],[79.6,102,3.3],[73,99.6,4.2],[65,96,5.1],[57.4,93,6],[50.6,91.6,6.7],[44.6,87.4,7.5]],{half:1.3});
path('pot-way',[[79.6,49.4,13.9],[77.6,48.6,13.85],[75.8,47.2,13.8]],{half:1}).trail('paper-way',[[122.4,74.8,9.2],[123.4,72,10],[125.6,70.8,10.6]],{half:1}).trail('door-way',[[128,88,6.8],[128.8,85.6,7.4],[129.2,83.6,7.9]],{half:1}).trail('between',[[117.4,91,6.2],[119.8,95,5.3],[119.4,99,4.5],[117.6,101.4,4]]).trail('bank',[[104,85.6,6.5],[100.4,91,5],[99.8,97,4],[101,102,3.5]],{half:1,shoulder:.9,paved:true}).trail('down',[[74,77.6,8.6],[76.4,83.4,7],[72.6,88.6,5.8],[72.4,95,4.6],[73,99,4.2]],{half:1.2,shoulder:.9,paved:true});
// Over the brook by a slab, from the lane of one kin to the lane of the other.
k.bridge('slab',[79,62.2,11],[88.4,60.6,11],{style:'cave-slab'}).shelf('slab-e',[89.4,60.6,11],2).trail('over-e',[[88.4,60.6,11],[93,60.8,11.5],[99.6,63.6,11.5],[104.6,64.4,11.4]],{half:1,shoulder:1});
// By the river.
k.shelf('wash',[92,110.6,1.9],{shape:[{line:[[90.6,111.6,1.8],[96.6,110,2.4]]}],lip:1.4});
path('wash-way',[[100.6,103,3.5],[97.8,107,2.6],[95,110.2,1.9]]).trail('river-way',[[97,110.6,1.9],[104,111,2],[113,109,2.5],[121,111,2.8],[126,111.4,3]],{half:1.1,shoulder:1.2}).shelf('mill',[126.6,111.2,3],{shape:[{line:[[123.4,111.6,2.6],[129.4,110.4,3]]}],lip:1.6}).trail('mill-way',[[125.4,103.6,4.6],[127.4,107.6,3.5],[127,110.6,3]],{half:1.2});
path('gorge',[[130,110.6,3],[137,112,3.4],[143,111,4.4],[149,109,6.4],[155,108,7.8],[160.4,104.6,8.6],[162.6,98,9.8],[161.4,89,11],[159,81,11.4]]).trail('stones',[[105,111.4,2],[106.6,117.4,1.1],[107.4,122.6,2.2],[105,126,3]],{half:1.1,shoulder:1});
path('gorge-out',[[146,118.4,2.4],[141.6,121.4,2.9],[138,125,4]],{half:.9,shoulder:1}).trail('south',[[104.6,126,3],[97,127.4,3.4],[86,126.4,3],[74,127.4,3],[63,127.4,2.4],[57.8,125.6,2]]).bridge('seop',[57.6,125,1.9],[57.2,115.4,1.9],{style:'seop'}).trail('south-e',[[105.4,126,3],[117,125.4,3.4],[130,125.6,3.8],[143,124.6,4.6],[151.6,123,6],[157.4,120,6.6],[160,115,6.3],[159.6,112.4,6.15],[160.2,105.6,8.4]],{half:1.1,shoulder:1.2});
path('seop-up',[[57.2,114.8,1.9],[59.8,109.6,2.6],[62.2,105,3.8],[64.6,101,4.3],[65.4,96.6,5]]).shelf('threshing',[70,101.6,4.2],{shape:[{line:[[67,102.8,4],[72.6,101.4,4.2]]}],lip:1.5});
path('paddy-way',[[57,111.6,2],[50,109.6,2.6],[43,108.2,2.8],[37.6,105,3.6],[33.4,100.6,4.9],[31.4,95,6.2],[35,89.6,7.8],[37.4,85.4,9]],{half:.9,shoulder:.8}).trail('paddy-mid',[[44.6,108,2.8],[46.4,102,4],[47,96.4,5.4],[47.4,92,6.6]],{half:.9,shoulder:.8});
// Above the roofs.
k.shelf('pit',[141,69,13.4],{shape:[{line:[[138,69.4,4],[145,67.6,4.2]]}],lip:3});
path('pit-way',[[131.4,88.4,7],[135,84,8.6],[137,79,10.9],[137.4,73.4,13.3]],{half:1.4}).trail('pit-in',[[155,75.4,11.5],[151,73.4,12.4],[147,70.4,13.4]],{half:1.4,shoulder:1.4});
k.shelf('graves',[133,44,19],{shape:[{line:[[128,45,3.6],[138,42,4]]}],lip:3});
path('graves-way',[[113.6,53.6,13.2],[118.6,55,14.2],[123.4,53.4,16.2],[127.4,49.4,18.7]]).trail('graves-pit',[[138,46,19],[141.4,51,17.6],[142.6,58,15.4],[142,64,13.5]],{half:1.2,shoulder:1.2}).trail('kiln-way',[[142.4,57,15.6],[147.6,56.4,16.4],[152,55.6,17]],{half:1.2,shoulder:1.2}).shelf('kiln',[152.6,54.6,17],{shape:[{line:[[150,55.4,3],[155.4,54.6,3]]}],lip:2}).trail('back-way',[[156,53,17.2],[160,47,19.4],[160.4,40,22],[156.6,34,24.2],[149,30.6,24.6],[141.6,26.4,24.4],[133,20,25],[124,14.4,25.4],[116.4,12.4,25.5],[112.8,12,25.35],[109.4,12.4,25.3],[106.2,13.5,24.2],[103,13.9,23]],{half:1.1,shoulder:1.3}).trail('back-graves',[[149,30.6,24.6],[144.6,35,22.4],[140.4,39.6,19.6]],{half:1,shoulder:1.2});
k.shelf('big',[85.6,26.6,16],{shape:[{line:[[76,27.6,5],[86,26.4,6.4],[95.6,27.8,4.6]]}],lip:1.8});
k.shelf('behind',[104,13.2,23],{shape:[{line:[[99.6,13.8,2.4],[102.6,13.8,2]]}],lip:3}).shelf('pool',[105.4,21,19.6],{shape:[{line:[[104.4,20,2],[106,23,1.6]]}],lip:1.6});
path('pool-way',[[96.6,30.6,16],[100.2,28.8,17],[103.4,25.8,18.7],[105,23,19.6]],{half:1}).trail('fall-way',[[103.4,21.8,19.6],[99.8,21.6,20.4],[97.4,18.4,21.8],[97.8,14.4,22.9]],{half:.95,shoulder:1});
path('behind-way',[[73.6,25.4,16.1],[72.6,21,17.8],[77,16,19.8],[86,14,21.6],[97.4,13.6,23]],{half:1.05}).trail('ridge',[[74.6,17,19.4],[66,13.4,22],[56,12.6,24.4],[44,13.4,26.4],[31,14.6,27.8],[20,20,27.2],[13.4,30,24.4],[14.4,40,20.6],[17.4,48.6,19]],{half:1.05,shoulder:1.3}).trail('refuge-way',[[72.4,22,17.6],[66,24.6,17.6],[61.6,28.6,17.7],[57,28.6,17.8]],{half:.85,shoulder:.9});
k.shelf('refuge',[54.6,27.6,17.8],{shape:[{line:[[51,28.4,2.4],[57.4,27.4,2.4]]}],lip:1.6});
k.shelf('names',[43.6,49.6,20.4],{shape:[{line:[[40.2,49,3.2],[43.8,47,4.4],[47.2,48.6,3.2]]}],lip:1.8});
path('names-w',[[23.6,57,18.8],[29.6,58.4,18.6],[35.6,55.4,19.2],[41,51.4,20.4]]).trail('names-e',[[47.4,48.6,20.4],[52,45,18.6],[56,48.6,16],[59.4,52.4,13.2]],{half:1,shoulder:1.2}).trail('names-n',[[52,44.6,18.6],[49.4,38,18.4],[50.6,31.6,17.9],[52,29.4,17.8]],{half:.95,shoulder:1});
k.shelf('bier',[27,34,24.4],{r:4,lip:3});
path('bier-way',[[21,49.6,19.4],[23,43,22],[26,37.6,24.2]]).trail('bier-up',[[25,31,24.6],[21.4,25.4,26],[20,20.6,27.2]],{half:1,shoulder:1.2});

// ------------------------------------------------------------------ the households
// [id, thing, where it stands, the way it looks (degrees from south, + to the east), the yard, scale]
const PADS={hut:1.9,'act2-house-a-dark':2.8,'act2-house-b-dark':2.9,'act2-house-c-dark':2.4,'act4-port-house-dark':4.2,'act4-port-house-b-dark':4.9,'act4-moon-house-dark':3.4,'act4-port-ruin':3.9,'act3-burnt-house-b':5,'act2-granary':2.1,'act4-smithy-bare':3.4,'act3-straw-house-old':4.3,'act3-straw-house-b':3.4,'act3-board-shed':3.4,'act3-slate-shed':3.4};
const HOMES=[
 ['pots','hut',[116,83.6,7],14,[[116.6,87,2.4],[113.4,87.4,1.6]],1.05],
 ['road','act4-port-house-dark',[106.6,95.8,4.7],-24,[[105.4,99,2],[109.4,99.4,1.8]],.98],
 ['corner','act2-house-b-dark',[129.6,95,6.4],38,[[131.4,97.6,1.6]],1],
 ['door','act4-port-ruin',[129.6,76.8,7.9],-14,[[129,80.8,2.4],[129.2,83.2,1.1]],1],
 ['loom','act2-house-a-dark',[115.4,66,11],-20,[[114.4,69,1.8],[118.4,67.4,2]],1.02],
 ['paper','hut',[129.8,69.2,10.6],-50,[[126.2,70.6,2]],1],
 ['side','act4-port-house-b-dark',[99.4,57.4,12.6],34,[[102.8,60.4,2.2],[97.6,61,1.6]],.86],
 ['joined','act4-port-house-dark',[114.2,46.6,14.6],-10,[[114.4,50,2.2],[118.8,49.4,1.6]],1],
 ['joined-b','hut',[122,46,14.6],-52,[[120,47.4,1.6]],.96],
 ['herbs','hut',[70.2,56.8,11.9],24,[[71.2,59.4,1.8]],1.04],
 ['spring','act2-house-b-dark',[67,41,14.8],-10,[[66.4,44,1.8]],1.05],
 ['pot','act4-moon-house-dark',[81.2,46.2,13.9],-18,[[79.4,48.6,1.7]],.9],
 ['smith','act4-smithy-bare',[50.4,67.6,9.4],16,[[51.4,71,2.2],[47.6,70,1.6]],1],
 ['kin-a','hut',[119.8,79.4,8.2],44,[[121.8,81,1.4]],1],
 ['kin-b','hut',[114,96.4,4.5],28,[[115,99,1.5]],1],
 ['hill','act2-house-c-dark',[104.4,77,7.8],-40,[[101.8,79.8,1.6]],1.02],
 ['lane-ruin','act4-port-ruin',[104.4,48.6,14.2],26,[[105.4,52,1.8]],.92],
 ['over','act2-house-b-dark',[113.6,58.7,13],-66,[[110.2,59.4,1.5]],.96],
 ['old-ruin','act4-port-ruin',[68.4,50,13.2],-6,[[68,52.8,1.6]],.9],
 ['kin-c','act2-house-c-dark',[57.8,64,10.6],-14,[[56.4,66.8,1.5]],.96],
 ['kin-d','hut',[40.8,68.4,10],22,[[42.4,70.4,1.6]],1],
 ['miller','hut',[134.6,105,4.6],-34,[[133.2,107.2,1.4]],1],
 ['tree-house','act4-port-house-dark',[64.6,70.8,9.2],62,[[67.4,73,1.9]],.94],
 ['gate-hut','act3-board-shed',[136.4,87.4,7.6],14,[[137.4,90.6,2]],.9],
 ['west','act2-house-a-dark',[37.6,75.4,9.8],48,[[40.4,78,1.7]],1.04],
 ['dog','act4-port-house-b-dark',[56,86.6,7.2],-8,[[54.6,90,1.7],[58.4,89.6,1.6]],.84],
 ['jars','hut',[66.6,84.6,7],30,[[68.6,87.6,1.9],[65.4,88,1.8]],1.06],
 ['shoes','act3-straw-house-old',[94.2,96.4,4.3],-30,[[92,99.8,1.8],[95.4,100,1.6]],.95],
];
for(const [id,asset,[x,y,z],yaw,yard,scale=1] of HOMES){const r=PADS[asset]*scale;k.shelf('yard-'+id,[yard[0][0],yard[0][1],z],{shape:[{line:[[x,y,r],...yard]}],lip:1.5,free:true});k.prop('house-'+id,asset,[x,y],{yaw,scale,pad:PADS[asset]*scale});}

// ------------------------------------------------------------------ rock, weather, fields
const near=(line,x,y)=>nearest(line,x,y).d,brookLine=curve(BROOK,1.2),wild=(x,y)=>Math.max(smooth(y,34,26),smooth(x,32,24)*smooth(y,96,86),smooth(x,140,150)*smooth(y,106,98),smooth(y,60,50)*Math.max(smooth(x,124,132),smooth(x,58,50)));
k.dome({at:[43,50.6],r:[14,10],yaw:-14,rise:4.8,sheets:4,lift:1.5,flat:.5,seed:11}).dome({at:[157,28],r:[17,13],yaw:28,rise:6,sheets:5,lift:1.8,seed:17,flat:.4}).dome({at:[24,13],r:[18,10],yaw:-24,rise:5,sheets:4,lift:1.7,seed:23}).dome({at:[128,30],r:[11,8],yaw:12,rise:4,sheets:3,lift:1.5,seed:29})
 .dome({at:[59,75.4],r:[4.6,3.2],yaw:-20,rise:2.6,sheets:2,lift:.8,flat:.5,seed:31}).dome({at:[96,50],r:[6,4.4],yaw:60,rise:3,sheets:3,lift:1,flat:.5,seed:37}).dome({at:[112.4,77.8],r:[6,3.6],yaw:-24,rise:2.8,sheets:3,lift:.9,flat:.55,seed:41}).dome({at:[99,132.4],r:[10,4.6],yaw:4,rise:1.8,sheets:3,lift:.8,flat:.6,seed:43}).dome({at:[150,104],r:[9,4.6],yaw:-20,rise:3.4,sheets:3,lift:1.2,seed:47}).dome({at:[136,82.6],r:[4,7],yaw:20,rise:2,sheets:2,lift:1,seed:53});
k.erode({where:(x,y)=>wild(x,y)*(1-k.bare(x,y)),deep:3.4,force:1.1,least:6,spread:1,beds:{thick:2.6,hard:.2,dip:[.05,-.02],fold:3}});
// Paddies: level pans behind banks of earth, laid out by nothing but the slope.
const PADDY=[[20,99],[29,91],[40,90],[48,95],[58,99],[61.6,106],[57,113.6],[44,116.4],[30,118],[19,112]],inside=(poly,x,y)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[d,e]=poly[j];if(b>y!==e>y&&x<(d-a)*(y-b)/(e-b)+a)c=!c;}return c;};
const edge=(poly,x,y)=>{let d=99;for(let i=0;i<poly.length;i++){const [a,b]=poly[i],[c,e]=poly[(i+1)%poly.length],t=clamp(((x-a)*(c-a)+(y-b)*(e-b))/((c-a)**2+(e-b)**2));d=Math.min(d,Math.hypot(x-a-(c-a)*t,y-b-(e-b)*t));}return inside(poly,x,y)?d:-d;};
const slopeOf=(x,y)=>1.5+Math.max(0,115.4-y-3.4*Math.sin((x-24)*.13))*.225+Math.max(0,32-x)*.09+(fbm(x*.045,y*.045,2,61)-.5)*3.4,pans=rimstone(slopeOf,{rise:1.35,wander:.3,reach:.06,lip:.16,face:.13,seed:4});
k.touch((x,y,z,c)=>{const w=smooth(edge(PADDY,x,y),0,1.6)*smooth(c.way,.1,.9)*smooth(c.wet,1.2,3.4)*k.plan.pads.reduce((n,p)=>Math.min(n,smooth(Math.hypot(x-p.at[0],y-p.at[1])-p.r,.5,2)),1);return w?lerp(z,pans(x,y,z),w):z;});
k.pond('dumbeong',{shape:[[27,87.4,2.6],[30,86.2,2]],level:9.1,depth:.9,shore:1.6});
const fieldAt=(x,y)=>STEPS.some(([,l,back])=>{const n=nearest(l,x,y);return n.d>.7&&n.d<back-.2&&y<n.row[1]&&x>l[0][0]&&x<l.at(-1)[0];});
k.paint((x,y,q,m)=>{if(edge(PADDY,x,y)>.4&&q.wet>1&&m!=='path')return q.slope>24?'grass':fbm(x*.09,y*.09,2,7)>.56?'grass':'dirt';if(k.bare(x,y)>.42&&q.way>.5&&q.wet>.2)return 'rock';const f=fieldAt(x,y);if(f&&q.slope<20&&q.way>.7&&q.wet>.8)return 'dirt';return q.slope>41?'rock':m;});
k.cliffs('back',{levels:[20,24,28],bed:1.6,joint:2.9,bold:1.2,crown:1,talus:1.4,steep:44,min:2.8,where:(x,y)=>y<30&&x>60&&x<132||x<16&&y>50&&y<90});

// Dry fields the hill was cut into, between one kin and the next: the ground behind the line is level, the face is held by stones.
// The bank that keeps the pool under the big house in.
k.touch((x,y,z,c)=>{const r=Math.hypot(x-95.4,y-34.8);return r<5&&c.wet>.2?Math.max(z,lerp(15.95,z,smooth(r,2.6,5))):z;});
const STEPS=[['s-smith',[[44.6,63.4,11.2],[49,64,11.2],[54,62.4,11.2]],3.4],['s-loom',[[109.8,61.4,12.8],[114.6,62.6,12.8],[121,60.8,12.8]],3.6],['s-loom-b',[[116,57.6,14.2],[121.6,58.4,14.2],[127,56.6,14.2]],3],['s-dome',[[99,71.6,9.6],[103.6,72.4,9.6],[108.6,71.6,9.6]],3.6],['s-herbs',[[63,54,13.2],[66,54.6,13]],2],['s-low',[[104.4,93,5.6],[100.6,92.6,5.6]],1],['s-west',[[45.6,80.6,8.6],[50,81.8,8.6],[53,81.4,8.4]],3.4],['s-jars',[[58.4,95,5.6]],1],['s-orch',[[92.6,66.4,10.6],[97.6,68,10.6],[103,67.2,10.6]],4]].filter(r=>r[1].length>2);
for(const [,line,back] of STEPS){const f=embank(line,{back,front:1.2,ease:2.6});k.touch((x,y,z,c)=>{const w=smooth(c.way,.1,1.1)*smooth(c.wet,.8,2.6)*(1-k.bare(x,y))*k.plan.pads.reduce((n,p)=>Math.min(n,smooth(Math.hypot(x-p.at[0],y-p.at[1])-p.r,.5,2)),1);return w>0?lerp(z,f(x,y,z),w):z;});}

// ------------------------------------------------------------------ banks of fieldstone
// Where a yard stands above a lane. The stones are laid when the ground is known; none stands in a way.
const lanes=()=>k.plan.trails.map(t=>({h:t.half,line:curve(t.points,.6)}));
const bank=(id,line,o={})=>{k.lay(()=>{const w=lanes(),pts=curve(line.map(([x,y])=>[x,y]),.25);let m=0,n=0,last=0;for(let i=1;i<pts.length;i++){m+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(m-last<(n?3.9:1.9))continue;last=m;n++;
  const [x,y]=pts[i],a=pts[Math.max(0,i-7)],b=pts[Math.min(pts.length-1,i+7)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l,top=k.ground(x-nx*1.2,y-ny*1.2),foot=Math.min(k.ground(x+nx*1.3,y+ny*1.3),k.ground(x+nx*1.3+dx/l*1.4,y+ny*1.3+dy/l*1.4)),drop=top-foot;
  if(drop<.55||w.some(t=>near(t.line,x+nx*.7,y+ny*.7)<t.h+1.5&&Math.abs(nearest(t.line,x,y).row[2]-foot)>.5))continue;const tall=drop>1.45||o.tall;
  k.prop(`${id}-${n}`,(tall?'land-field-bank':'land-field-bank-low')+(n%2?'-b':''),[+x.toFixed(2),+y.toFixed(2)],{yaw:Math.atan2(nx,ny)*57.2958,pad:false,airborne:true,floor:true,z:+(top-(tall?2.4:1.2)+.03).toFixed(2),part:'bank'});}});return k;};

for(const [id,line] of STEPS)bank(id,line);
bank('b-pots',[[110.6,88],[113.4,89.4],[117.4,89.4]]);bank('b-loom',[[110.6,70.8],[114,71],[118.6,69.8],[121,68.4]]);bank('b-side',[[95,62.2],[98.4,63],[102.6,62.8]]);bank('b-joined',[[111.6,51.4],[115,52.4],[120.4,51]]);bank('b-herbs',[[67.4,60],[70.4,61],[73,60]]);bank('b-spring',[[63.6,45.4],[66.6,46],[69,45.4]]);bank('b-big',[[70.6,32],[76,33.6],[82.6,33.4]]);bank('b-big-e',[[89.4,33.4],[95,33.4],[99.6,31.4]]);bank('b-green',[[66.4,75.4],[71,77.6],[78,79.2],[84,77.4]]);bank('b-jars',[[63,89.6],[67,90.4],[70.4,89.2]]);bank('b-dog',[[52.4,91],[56,91.9],[60,91]]);bank('b-shoes',[[89,101],[93,102.2],[97,101]]);bank('b-road',[[103,100.6],[107,102],[111.6,101]]);bank('b-corner',[[128.6,99],[131.6,99.8],[134,98.4]]);bank('b-thresh',[[63,106.4],[68,107.6],[74.6,106],[77,103]]);bank('b-names',[[38.4,53],[42,53.4],[47,52.4]]);

// ------------------------------------------------------------------ what stands in the village
k.prop('big-house','act3-tile-house-b-dark',[86,24],{yaw:-6,pad:5.4}).prop('big-wing','act2-house-b-dark',[77.6,28.6],{yaw:52,pad:2.9}).prop('big-store','act2-granary',[96.2,26],{yaw:-34,pad:2.1}).prop('big-gate','act3-tall-gate',[91.6,32.6],{yaw:8});
wallrun(k,'big-wall-w',[[81.4,33],[76.4,32.2],[72.4,30.8],[70.2,26.6]],{});wallrun(k,'big-wall-e',[[94.2,32.4],[96.6,31.8]],{kind:'low'});
k.prop('gate-door','act4-ironless',[129.2,82.8],{yaw:-6});wallrun(k,'door-w',[[127.4,82.8],[125.4,81.8],[125.2,78.6]],{kind:'dyke'});wallrun(k,'door-e',[[131,82.8],[133,82],[133.6,78.6]],{kind:'dyke'});
k.prop('hub-tree','act2-thick-tree',[73.4,70.6],{scale:1.3,pad:2.7}).prop('hub-stones','spirit_cairn',[69.8,69.4]).prop('hub-gift','act2-offerings',[76.8,71.4],{yaw:170}).prop('well','act2-well',[79.4,72.4],{yaw:24}).prop('bell-post','act2-prop-post',[80.4,77.6],{yaw:30});
k.prop('gate-man','jangseung-worn',[138.4,97.6],{face:[150,88]}).prop('gate-man-b','jangseung-quiet',[145.6,95.4],{face:[152,86]}).prop('gate-birds','act3-sotdae-a',[139.6,87.6],{face:[86,60]}).prop('gate-birds-b','act3-sotdae-b',[141.6,87],{face:[86,60]}).prop('gate-stone','act2-signstone',[147.6,92.4],{yaw:120});

k.prop('wash-stone','act2-pond-stone-b',[90.4,113.2]).prop('wash-stone-b','act2-pond-stone-a',[93.2,113],{yaw:20}).prop('wash-basket','cargo_basket',[95.6,111.6]).prop('wash-line','land-wash-line',[96.8,107.8],{yaw:16});
k.prop('mill-house','land-water-mill',[128.4,113.6],{yaw:176,pad:false}).prop('mill-axle','act2-axle',[122.4,111],{yaw:70}).prop('mill-goods','act3-goods-b',[130.8,108.6],{yaw:20});
k.prop('paddy-man','scarecrow',[40.8,106],{yaw:10}).prop('paddy-man-b','scarecrow',[29,103],{yaw:-30}).prop('paddy-hut','land-straw-hut',[41,88.8],{yaw:-10,pad:2.3});
k.prop('thresh-rick','rice_rick',[75.6,103.6]).prop('thresh-rick-b','rice_rick',[63.6,101.4],{scale:.85}).prop('thresh-mill','land-millstone',[68.4,103],{yaw:30}).prop('thresh-shed','lean_to',[64.4,106],{yaw:20});
k.prop('pit-forge','act3-forge',[141.4,66],{face:[142,80]}).prop('pit-pots','act2-old-plate',[137.6,67.6],{yaw:30}).prop('pit-anvil','act2-anvil',[144.6,69.4],{yaw:30}).prop('pit-jars','act2-jars',[146.6,65.8],{yaw:-30}).prop('pit-wood','firewood-stack',[136.6,66.2],{yaw:60}).prop('pit-goods','act3-goods-a',[147.4,68.8],{yaw:50});
for(const [i,[x,y]] of [[127,43.4],[130.6,42.2],[134.6,40.6],[138.4,39.2],[131.8,46.4],[136.4,44.8]].entries())k.prop('grave-'+i,i%3?'act3-mound-low':'act3-mound',[x,y],{yaw:i*31,scale:.92});
k.prop('grave-post','act3-tomb-post',[128.6,46.6]).prop('grave-pine','naru-pine',[142,42.6],{scale:1.3}).prop('grave-seat','act2-offerings',[133.6,43.6],{yaw:180});
k.prop('name-rock','act4-name-rock',[43.8,46.6],{yaw:-4,pad:3.9});
k.lay(()=>k.prop('kiln','land-kiln',[153.4,49],{yaw:6,pad:false,airborne:true,floor:true,z:+(k.ground(153.6,54)+.02).toFixed(2)}));k.prop('kiln-jars','act2-jars',[149.4,54],{yaw:40}).prop('kiln-rick','land-wood-rick',[157.4,55.4],{yaw:-60}).prop('kiln-hut','land-straw-hut',[147.8,52.4],{yaw:50});
k.prop('bier-house','shed',[27,30.8],{face:[26,50]}).prop('bier-post','act2-mist-post',[23.6,34.6]).prop('bier-cairn','act2-tally',[30.4,35]);
k.prop('cellar-bed','act2-hideaway',[55,26],{yaw:20}).prop('cellar-shoe','act2-straw-shoe',[57.8,28.4],{yaw:30});
k.prop('behind-seat','act2-small-buddhas-rough',[100.4,12.6],{face:[102,40]}).prop('behind-pine','act2-cliff-pine-a',[97,11.4],{face:[112,40],scale:1.05}).prop('behind-shoe','act2-straw-shoe',[101.8,14.8],{yaw:80});
k.prop('rim-post','act2-mist-post',[24.8,55]).prop('rim-cairn','act2-cairn',[15.4,56]).prop('rim-pine','act2-cloud-pine',[14.6,51.6],{scale:1.1}).prop('rim-knot','act4-knot-mark',[22.4,51.4],{yaw:20}).prop('gate-knot','act4-knot-mark',[47.4,83],{yaw:-20});

// Between one house and the next: walls of earth and of field stones, down where nobody has mended them.
wallrun(k,'w-gate',[[141.6,85.6],[146.4,84.4]],{kind:'mud',assets:['act3-mud-wall-fallen','act3-mud-wall']});
for(const [id,line,kind] of [['w-pots',[[108.6,83],[108.4,87.6]],'mud'],['w-road',[[111.6,92.4],[111.4,97.6]],'dyke'],['w-corner',[[125.4,94],[126.6,98.6]],'mud'],['w-loom',[[110.6,64.4],[110.4,68]],'dyke'],['w-loom-e',[[120.4,63.4],[121.2,67.6]],'mud'],['w-side',[[94.4,55.4],[94,60.2]],'mud'],['w-joined',[[109,45.4],[110,49.6]],'dyke'],['w-herbs',[[73.6,54],[74.4,58]],'dyke'],['w-spring',[[62.8,39.6],[62.4,44.4]],'dyke'],['w-spring-n',[[61.6,37.4],[66.4,36.8]],'dyke'],['w-tree',[[59.6,69],[60,72.4]],'mud'],['w-jars',[[73,81.4],[72.8,84.6]],'mud'],['w-dog',[[51.4,86.4],[51.2,90.6]],'mud'],['w-shoes',[[88.6,96],[88.4,100.4]],'dyke'],['w-west',[[33.8,72.4],[34.6,76.8]],'dyke'],['w-kin-d',[[37.6,67],[38,71]],'mud'],['w-pit',[[133.2,68],[134,72.4]],'dyke'],['w-thresh',[[60.4,99.6],[60.6,104]],'dyke']])wallrun(k,id,line,{kind,...(kind==='mud'&&{assets:['act3-mud-wall','act3-mud-wall-fallen']})});
// The trees people planted, and the ones that follow water.
k.prop('willow-a','act2-willow-old',[79.6,92.4],{scale:.9}).prop('willow-b','act2-willow-old',[96.6,71.8],{scale:1}).prop('willow-c','act2-willow-old',[99.6,44.8],{scale:.85}).prop('willow-d','act2-willow-old',[80.6,108.8],{scale:.8}).prop('ginkgo','ginkgo',[70.4,36],{scale:1}).prop('plum-b','persimmon_tree',[57.6,96.8]).prop('plum-c','land-winter-persimmon',[108.6,55.4]).prop('maple-a','act3-maple-red',[95.6,46.4]).prop('maple-b','act3-maple-red',[91.6,37.8]).prop('maple-c','act3-maple-red',[50.4,54.4]).prop('persimmon-a','land-winter-persimmon',[62,92.4]).prop('persimmon-b','persimmon_tree',[125.8,65.2]).prop('persimmon-c','land-winter-persimmon',[80.2,82.6]).prop('persimmon-d','persimmon_tree',[45.6,70]);

// Beside the houses: what each kin kept.
k.prop('pots-shed','act3-lean-to',[111.4,84.4],{yaw:30}).prop('jar-shed','shed',[61.4,84.6],{yaw:12,pad:2.2}).prop('west-rick','land-wood-rick',[43.6,74.2],{yaw:-60}).prop('shoe-rick','rice_stook',[89.6,98.6]);
k.prop('jars-a','act2-jars',[119.4,86.6],{yaw:60}).prop('jars-b','jar_stand',[64,88.2],{yaw:20}).prop('jars-c','act2-jars',[71,86],{yaw:-40}).prop('jars-d','act2-jars',[108.6,60.6],{yaw:50}).prop('jars-e','act2-jars',[82.4,31.6],{yaw:4}).prop('jars-f','jar_stand',[92.4,29.4],{yaw:-8});
k.prop('line-a','land-wash-line',[101.8,98.6],{yaw:-60}).prop('line-b','wash_line',[117.6,69.6],{yaw:40}).prop('rack-a','act2-drying-rack',[73.6,58.4],{yaw:-40}).prop('rack-b','act2-drying-rack',[66,59.6],{yaw:30}).prop('rack-c','act2-drying-rack',[111.6,50],{yaw:60}).prop('dog-house','chop_block',[59,90]).prop('wood-a','firewood-stack',[97.4,101],{yaw:10}).prop('wood-b','firewood-stack',[62.6,68],{yaw:60}).prop('wood-c','land-wood-rick',[120.8,49.6],{yaw:50}).prop('trough','land-trough',[82.6,70.6],{yaw:-30}).prop('hives','land-hives',[62.6,77.6],{yaw:-36}).prop('shoes','act2-straw-shoe',[93,99.4],{yaw:20});
// South of the river the water leaves the valley: a tower of stones was raised there to hold the luck in, an iron pot under it. The pot is gone, and one side with it.
k.prop('mouth-cairn','land-round-cairn',[66,130.4],{yaw:20,pad:2.7}).prop('mouth-rubble','seonang_dol',[71,128.8],{scale:.7,yaw:40}).prop('mouth-man','jangseung-watch',[60.4,127.6],{face:[58,120]}).prop('mouth-sotdae','act3-sotdae-small',[63.4,130.6],{face:[80,60]}).prop('flat-game','act2-baduk',[96.8,126.4]).prop('mouth-pine','naru-pine',[90,130.6],{scale:1.25}).prop('mouth-pine-b','naru-pine',[111.6,129.4],{scale:1.1}).prop('mouth-pine-c','naru-pine',[77.6,131.4],{scale:1.35});
// The ford: stones in the shallows beside the way over.
k.prop('ford-a','act2-pond-stone-a',[108.6,115.4]).prop('ford-b','act2-pond-stone-c',[108.9,117.6],{yaw:40}).prop('ford-c','act2-pond-stone-b',[109.2,120],{yaw:80}).prop('ford-d','act2-pond-stone-c',[104.6,119.2],{yaw:10});
k.shelter('refuge-brow',{line:[[50.2,23.4],[54.6,22.2],[59,23.4]],out:4,back:2,clear:3.4,rise:.5,thick:1.9});
k.prop('big-wood','firewood-stack',[96.4,29.6],{yaw:70}).prop('big-basket','cargo_basket',[82.8,27.2]);
for(const [i,[x,y]] of [[68.6,98],[67.2,99],[50,103],[52,102],[53.4,103.6],[41.4,99.4],[39.8,100.6]].entries())k.prop('stook-'+i,'land-field-stook',[x,y],{yaw:i*47});
k.prop('thresh-tree','persimmon_tree',[76,96.4]);
k.corestones('stones',{rows:[[57.4,74.6,1.1,{long:1.4}],[60.8,76.2,.8],[97.4,51.6,1.5,{split:.12,yaw:40}],[94.6,53,.9],[110,79,1.2,{long:1.5,yaw:20}],[114.6,78.6,.8],[103,132.6,1.3,{yaw:60}],[147,104.4,1.8,{long:1.4,yaw:-20}],[151,106,1.2],[143.6,114.6,1],[36,48,1.7,{yaw:30}],[52,51.6,1.3],[134.6,84.4,1.2],[108.4,16,1.7],[115.8,19.4,2.1,{long:1.3}],[115.4,24,1.4],[90.4,56.4,.9],[93,83.6,.8],[82,95,.9],[166.6,107,1.6],[158,116.4,1.2]]});
k.sow('rice',{poly:[[24,101],[32,100],[33,105],[25,107]],patch:.3},{poly:[[41,97.6],[50,100],[50,104.6],[42,104]],patch:.42});
k.sow('reed',{poly:[[33,108],[47,109.6],[50,116],[33,117.4]],patch:.55,high:1.05,way:1},{poly:[[21,100],[31,96],[33,104],[24,109]],patch:.6,high:1.05,way:1}).sow('stubble',{poly:[[37,91],[46,93],[45,101],[37,100]],patch:.4},{poly:[[49,99],[57,101],[59,109],[50,107]],patch:.4});
for(const [i,[,l]] of STEPS.entries())k.sow(['stubble','buckwheat','reed'][i%3],{poly:[...l.map(([x,y])=>[x,y-3.4]),...l.toReversed().map(([x,y])=>[x,y-.8])],patch:.3,...(i%3===2&&{high:.8})});
k.sow('sasa',{poly:[[60,9],[100,9],[98,20],[60,24]],rings:4,way:1.1,high:1.1},{poly:[[8,60],[40,60],[36,92],[8,92]],rings:4.4,way:1.4,high:1},{poly:[[120,30],[168,30],[168,62],[120,62]],rings:4.4,way:1.4,high:.9});

const CLUMPS=[[112,78.6,2.6],[100.6,52.6,2],[112.6,41.6,3],[62.4,66.6,2],[133.8,75.6,2],[122.4,62.6,2],[67.4,37.6,1.6],[40,62.6,3],[101.4,93.4,1.8],[74.4,64.4,1.6]];
const grove=(x,y)=>Math.max(...CLUMPS.map(([a,b,r])=>1-smooth(Math.hypot(x-a,y-b),r-.4,r+.6)),smooth(y,25,21)*smooth(x,56,62)*smooth(x,102,97),smooth(edge([[46,20],[66,16],[76,20],[70,30],[62,36],[50,38],[44,32]],x,y),-1,1),smooth(x,146,149)*smooth(y,62,66)*smooth(y,102,96)*(1-smooth(x,166,168)));
k.scatter({id:'bamboo',of:{'act4-bamboo-a':40,'act4-bamboo-b':22,'act4-bamboo-c':38},step:2.9,scale:[.85,1.2],slope:[0,46],way:[1.3,80],limit:185,density:(x,y)=>x>143&&x<162&&y>52&&y<65?0:.9*grove(x,y)});
k.scatter({id:'yard-tree',of:{persimmon_tree:3,'land-winter-persimmon':1},step:5,scale:[.7,1],slope:[0,34],way:[1.4,30],limit:22,density:(x,y,a)=>x>46&&x<126&&y>36&&y<106?.4:0});
k.scatter({id:'pine',of:{pine_a:50,pine_b:50},step:4.4,scale:[.85,1.35],slope:[0,46],way:[1.8,80],limit:150,density:(x,y,a)=>grove(x,y)>.2||x>143&&x<162&&y>52&&y<65||Math.hypot(x-26,y-40)<6.5||edge(PADDY,x,y)>-3||x>44&&x<128&&y>34&&y<114||y>100&&y<113&&x>60?0:(.62*smooth(fbm(x*.05,y*.05,3,71),.36,.56)+.06)*(1-.8*k.bare(x,y))});
k.scatter({id:'aster',of:{'act2-asters':3,'act2-irises':1},step:3,scale:[.8,1.1],slope:[0,34],way:[.3,2.4],limit:34,density:(x,y)=>x>42&&x<134&&y>36?.3:0});
k.scatter({id:'fern',of:{fern:2,'mountain-grass':2},step:3,scale:[.7,1.2],slope:[0,40],way:[.8,30],limit:110,density:()=>.35});
k.brush({density:.6}).scree({density:.4}).bank({density:.8});

const LAMPS={'lamp-1':[115,86.8],'lamp-2':[90.8,99],'lamp-3':[55,89.8],'lamp-4':[114,68.8],'lamp-5':[105.4,98.6],'lamp-6':[67.2,72.6],'lamp-7':[125.8,70.6],'lamp-8':[71.2,59.4],'lamp-9':[68.6,87.2],'lamp-10':[115.4,49.8],'lamp-11':[78.8,49.6],'lamp-12':[66.4,43.6]};
for(const [id,[x,y]] of Object.entries(LAMPS))k.prop('dish-'+id,'act2-sent-lamp-out',[x+1.3,+(y+.2).toFixed(2)],{yaw:x*7%360});
k.anchors({start:[156,79.6],gate:[141,92],yard:[88,76.2],door:[129.2,85.4],tree:[74.6,73.8],well:[80,74.4],big:[86,30],numbers:[81.4,28.6],west:[44,86],rim:[21,56],exit:[17.6,49],out:'exit',view:[24,62],...LAMPS,
  'trace-wash':[92.6,111],'trace-mill':[126.4,111.6],'trace-paddy':[37.8,105.4],'trace-pit':[140.6,69],'trace-graves':[133,44.6],'trace-bier':[26.6,34.6],'trace-behind':[102.4,13.8],'trace-cellar':[56,28.4],'trace-stone':[146,90.6],'trace-smithy':[50.6,71],'trace-names':[43.6,50.4],'trace-tower':[64,125.8]});
const foe=(id,at,kind,level,role,look)=>k.actor(id,at,{kind,level,role,look});
foe('gate-guard',[137.4,94],'sealGuard',23,'A1',[152,84]);foe('gate-human',[141,90.4],'human',22,'A1',[152,84]);foe('gate-shade',[136,90.6],'shade',23,'A1',[152,84]);foe('gate-hound',[145.6,89.6],'hound',22,'A1',[154,82]);
foe('mill-drowned',[123.6,110.6],'drowned',23,'X1',[126,100]);foe('mill-ghost',[127.4,108.4],'ghost',22,'X1',[126,100]);foe('pit-lamp',[143,68],'dokkaebibul',22,'X2',[136,74]);foe('pit-lamp-b',[139,68.4],'dokkaebibul',22,'X2',[136,74]);foe('pit-stone',[145.6,70.6],'stoneLantern',23,'X2',[136,74]);
for(const [i,[x,y,kind,l]] of [[34.6,81.6,'sealGuard',24],[31,76.4,'picks',23],[38.6,84.6,'human',23],[27.6,70.4,'sealArcher',23],[46.6,97,'human',22],[45.8,104,'hound',22]].entries())k.spawn('take/'+i,[x,y],{kind,level:l,role:'S1'});
k.rest([171.6,74,11.6],{name:'저문골 어귀',size:4.4,heading:[86,70]});
k.walk('start','gate','yard','tree','big','numbers').walk('gate','door','tree').walk('gate','well','trace-wash').walk('tree','west','rim','exit').walk('well','lamp-3','west').walk('trace-paddy','west').walk('lamp-1','trace-mill').walk('start','trace-pit','trace-graves','lamp-10').walk('big','trace-behind','trace-cellar','lamp-12').walk('exit','trace-bier').walk('lamp-2','trace-paddy').walk('lamp-4','lamp-7','lamp-8','lamp-9','lamp-10','lamp-11','lamp-12').walk('lamp-6','lamp-5','trace-pit');
await k.build();
