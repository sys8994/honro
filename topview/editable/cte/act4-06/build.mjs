// 36장 · 쇠가 없는 마을 (저문골). A hollow in granite hills with one brook through it. The water came first and the people
// after: every kin built where a bend of the brook or a back of rock left them a level place, and the lanes are what was left
// between. Nothing here is iron, and nothing says so but the holes: in the anvil stone, the tree, the well, the doorposts.
import {chapter,form} from '../act2-kit/kit.mjs';
import {embank,rimstone} from '../landform/landform.mjs';
import {wallrun} from '../landform/town.mjs';
import {fencePath} from '../../../src/cte/boundaries.mjs';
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
const road=(id,pts,o={})=>k.trail(id,pts,{half:1.5,shoulder:1,paved:true,...o}),lane=(id,pts,o={})=>k.trail(id,pts,{half:.95,shoulder:.8,...o}),path=(id,pts,o={})=>k.trail(id,pts,{half:1.1,shoulder:1.2,...o});
k.shelf('start',[158,78.6,11.4],{r:4.4,lip:3}).shelf('gate',[141.4,92.4,7.6],{shape:[{line:[[137.6,93,3.4],[144.6,90.8,3.2]]}],lip:2});
road('in',[[158,79,11.4],[153.4,83,10],[149.6,87.6,8.4],[142,92,7.6]],{half:1.5}).trail('main',[[139,91.4,7.6],[134,90,7.2],[128.6,87,6.8],[123,87.6,6.5],[117.4,91,6.2],[110.6,89.6,6.1],[105,85.4,6.5],[99.8,80.6,6.9],[94,76.8,7.15],[88.6,76.4,7.8],[83.4,75,8.35],[80.6,74.6,8.5]],{half:1.6,shoulder:1,paved:true});
// The village before the tree: the one level place that belongs to everybody.
k.shelf('green',[74.6,73,8.6],{shape:[{line:[[69.6,71,3.4],[74,70,3],[75,73.4,5],[81,74.6,3]]}],lip:1.8});
lane('up-east',[[128,88,6.8],[127.4,84.8,7.45],[125,80.2,8.1],[122.6,75.4,9.1],[116.8,71.4,10],[110.4,69,10.6],[105.4,64.2,11.4],[107.4,57.8,12.4],[113,53.4,13.2],[110.8,47,14],[104,43.4,14.6],[98,42.6,14.65],[93.6,41.4,14.65],[89.8,38,15.4],[87,34.4,16]],{half:1.05});
lane('up-west',[[69,67.2,9.5],[66.6,63.4,10.5],[61,59,11.7],[60,52.6,12.8],[65,47.2,13.6],[72.6,45,14.2],[78.6,40.4,15],[84,36,15.9]],{half:1}).trail('brook-lane',[[77.2,69,9.3],[77.6,67,9.8],[77.8,62.4,11],[76.4,57.4,11.9],[77.2,51.6,12.8],[75.8,47.4,13.8],[73.4,45,14.2]],{half:.75,shoulder:.7});
road('west',[[69,77.2,8.5],[66.4,78.6,8.3],[60.6,80.6,7.9],[55.4,78.8,8.1],[52.4,73.8,8.7],[47.4,72.4,8.6],[43.4,77,8.2],[43.6,85.4,7.6]],{half:1.15}).trail('out',[[44,86,7.6],[37.6,84,9.2],[32.8,79.4,11.2],[28.6,72.4,13.8],[24.6,65,16.6],[21,58,18.8]],{half:1.8,shoulder:1.4,paved:true}).shelf('rim',[20,54,19],{r:5.2,lip:3}).trail('rim-on',[[18,50,19],[14,44,19.8],[10,40,20.4]],{half:1.7,shoulder:2,paved:true});
lane('low',[[138,97,7.4],[132,101.4,5.9],[125,103.2,4.6],[117,101.4,4],[110,103.8,3.5],[101,102.4,3.5],[93,104,3],[85.4,104.2,2.4],[79.6,102,3.3],[73,99.6,4.2],[65,96,5.1],[57.4,93,6],[50.6,91.6,6.7],[44.6,87.4,7.5]],{half:1.1});
path('pot-way',[[79.6,49.4,13.9],[77.6,48.6,13.85],[75.8,47.2,13.8]],{half:1}).trail('paper-way',[[122.4,74.8,9.2],[123.4,72,10],[125.6,70.8,10.6]],{half:1}).trail('between',[[117.4,91,6.2],[119.8,95,5.3],[119.4,99,4.5],[117.6,101.4,4]],{half:.7,shoulder:.8}).trail('bank',[[105.4,86.6,6.4],[103.4,89,5.7],[101.8,91.8,4.9],[100.6,95,4.3],[100.2,98.4,3.9],[101,102,3.5]],{half:.85,shoulder:.8}).trail('down',[[75,79.4,8.3],[76.4,83.4,7],[72.6,88.6,5.8],[72.4,95,4.6],[73,99,4.2]],{half:.95,shoulder:.9});
// Over the brook by a slab, from the lane of one kin to the lane of the other.
k.bridge('slab',[79,62.2,11],[88.4,60.6,11],{style:'cave-slab'}).shelf('slab-e',[89.4,60.6,11],2).trail('over-e',[[88.4,60.6,11],[93,60.8,11.5],[99.6,63.6,11.5],[104.6,64.4,11.4]],{half:1,shoulder:1});
// By the river.
k.shelf('wash',[92,110.6,1.9],{shape:[{line:[[90.6,111.6,1.8],[96.6,110,2.4]]}],lip:1.4});
path('wash-way',[[93.6,104,3],[95.6,107,2.5],[94.6,110.2,1.9]],{half:.9}).trail('river-way',[[97,110.6,1.9],[104,111,2],[113,109,2.5],[121,111,2.8],[126,111.4,3]],{half:1.1,shoulder:1.2}).shelf('mill',[126.6,111.2,3],{shape:[{line:[[123.4,111.6,2.6],[129.4,110.4,3]]}],lip:1.6}).trail('mill-way',[[125.4,103.6,4.6],[127.4,107.6,3.5],[127,110.6,3]],{half:1.2});
path('gorge',[[130,110.6,3],[137,112,3.4],[143,111,4.4],[149,109,6.4],[155,108,7.8],[160.4,104.6,8.6],[162.6,98,9.8],[161.8,89,11],[161,86,11.3]],{half:.7,shoulder:.8}).trail('stones',[[105,111.4,2],[106.6,117.4,1.1],[107.4,122.6,2.2],[105,126,3]],{half:1.1,shoulder:1});
path('gorge-out',[[146,118.4,2.4],[141.6,121.4,2.9],[138,125,4]],{half:.9,shoulder:1}).trail('south',[[104.6,126,3],[97,127.4,3.4],[86,126.4,3],[74,127.4,3],[63,127.4,2.4],[57.8,125.6,2]]).bridge('seop',[57.6,125,1.9],[57.2,115.4,1.9],{style:'seop'}).trail('south-e',[[105.4,126,3],[117,125.4,3.4],[130,125.6,3.8],[143,124.6,4.6],[151.6,123,6],[157.4,120,6.6],[160,115,6.3],[159.6,112.4,6.15],[160.2,105.6,8.4]],{half:1.1,shoulder:1.2});
path('seop-up',[[57.2,114.8,1.9],[59.8,109.6,2.6],[62.2,105,3.8],[64.6,101,4.3],[65.4,96.6,5]]).shelf('threshing',[70,101.6,4.2],{shape:[{line:[[67,102.8,4],[72.6,101.4,4.2]]}],lip:1.5});
path('paddy-way',[[57,111.6,2],[50,109.6,2.6],[43,108.2,2.8],[37.6,105,3.6],[33.4,100.6,4.9],[31.4,95,6.2],[35,89.6,7.8],[37.4,85.4,9]],{half:.6,shoulder:.6}).trail('paddy-mid',[[44.6,108,2.8],[46.4,102,4],[47,96.4,5.4],[47.4,92,6.6]],{half:.55,shoulder:.6});
// Above the roofs.
k.bluff([[156,123.6],[163,125.6],[172,124]],{lift:2.4,reach:6});
path('shoe-step',[[94.8,99.8,4.3],[96.2,101.4,3.8],[96.8,102.9,3.5]],{half:.7,shoulder:.6});k.shelf('door-step',[129.3,84.9,7.7],{r:1.7,lip:1});k.shelf('pit',[141,69,13.4],{shape:[{line:[[138,69.4,4],[145,67.6,4.2]]}],lip:3});
path('pit-way',[[131.4,88.4,7],[135,84,8.6],[137,79,10.9],[137.4,73.4,13.3]],{half:1.4}).trail('pit-in',[[153.6,74.6,11.7],[151,73.4,12.4],[147,70.4,13.4]],{half:.8,shoulder:1});
k.shelf('graves',[133,44,19],{shape:[{line:[[128,45,3.6],[138,42,4]]}],lip:3});
path('graves-way',[[113.6,53.6,13.2],[118.6,55,14.2],[123.4,53.4,16.2],[127.4,49.4,18.7]]).trail('graves-pit',[[138,46,19],[141.4,51,17.6],[142.6,58,15.4],[142,64,13.5]],{half:1.2,shoulder:1.2}).trail('kiln-way',[[142.4,57,15.6],[147.6,56.4,16.4],[152,55.6,17]],{half:1.2,shoulder:1.2}).shelf('kiln',[152.6,54.6,17],{shape:[{line:[[150,55.4,3],[155.4,54.6,3]]}],lip:2}).trail('back-way',[[156,53,17.2],[160,47,19.4],[160.4,40,22],[156.6,34,24.2],[149,30.6,24.6],[141.6,26.4,24.4],[133,20,25],[124,14.4,25.4],[116.4,12.4,25.5],[112.8,12,25.35],[109.4,12.4,25.3],[106.2,13.5,24.2],[103,13.9,23]],{half:1.1,shoulder:1.3}).trail('back-graves',[[149,30.6,24.6],[144.6,35,22.4],[140.4,39.6,19.6]],{half:1,shoulder:1.2});
k.shelf('big',[85.6,26.6,16],{shape:[{line:[[76,27.6,5],[86,26.4,6.4],[95.6,27.8,4.6]]}],lip:1.8});
k.shelf('behind',[104,13.2,23],{shape:[{line:[[99.6,13.8,2.4],[102.6,13.8,2]]}],lip:3}).shelf('pool',[105.4,21,19.6],{shape:[{line:[[104.4,20,2],[106,23,1.6]]}],lip:1.6});
path('pool-way',[[96.6,30.6,16],[100.2,28.8,17],[103.4,25.8,18.7],[105,23,19.6]],{half:1}).trail('fall-way',[[103.4,21.8,19.6],[99.8,21.6,20.4],[97.4,18.4,21.8],[97.8,14.4,22.9]],{half:.95,shoulder:1});
path('behind-way',[[73.6,25.4,16.1],[72.6,21,17.8],[77,16,19.8],[86,14,21.6],[97.4,13.6,23]],{half:1.05}).trail('ridge',[[74.6,17,19.4],[66,13.4,22],[56,12.6,24.4],[44,13.4,26.4],[31,14.6,27.8],[20,20,27.2],[13.4,30,24.4],[14.4,40,20.6],[17.4,48.6,19]],{half:1.05,shoulder:1.3}).trail('refuge-way',[[72.4,22,17.6],[66,24.6,17.6],[61.6,28.6,17.7],[57,28.6,17.8]],{half:.85,shoulder:.9});
k.shelf('refuge',[54.6,26.4,17.8],{shape:[{line:[[52.4,28.6,1.6],[54.6,25.6,2.4],[57.4,27.8,1.6]]}],lip:1.4});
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
 ['back','hut',[72.2,64.6,10.2],-10,[[72.3,66.4,1]],1.02],
 ['bend','act3-straw-house-old',[81.8,87.4,5.8],-34,[[79.4,87.6,1.8],[80.6,90.6,1.6]],.92],
 ['lane-hut','hut',[63.9,55.3,12.1],-62,[[62.6,56.4,1.2]],.94],
 ['ditch','act2-house-a-dark',[110.6,107.2,3.2],-12,[[110.4,109.6,1.6]],.94],
 ['spring-b','act3-lean-to',[73.4,40.4,14.9],-28,[[73.4,42.4,1.3]],1],
];
PADS['act3-lean-to']=1.9;
for(const [id,asset,[x,y,z],yaw,yard,scale=1] of HOMES){const r=PADS[asset]*scale;k.shelf('yard-'+id,[yard[0][0],yard[0][1],z],{shape:[{line:[[x,y,r],...yard]}],lip:1.5,free:true});k.prop('house-'+id,asset,[x,y],{yaw,scale,pad:PADS[asset]*scale});}

// ------------------------------------------------------------------ rock, weather, fields
const near=(line,x,y)=>nearest(line,x,y).d,brookLine=curve(BROOK,1.2),wild=(x,y)=>Math.max(smooth(y,34,26),smooth(x,32,24)*smooth(y,96,86),smooth(x,140,150)*smooth(y,106,98),smooth(y,60,50)*Math.max(smooth(x,124,132),smooth(x,58,50)));
k.dome({at:[43,50.6],r:[14,10],yaw:-14,rise:4.8,sheets:4,lift:1.5,flat:.5,seed:11}).dome({at:[157,28],r:[17,13],yaw:28,rise:6,sheets:5,lift:1.8,seed:17,flat:.4}).dome({at:[24,13],r:[18,10],yaw:-24,rise:5,sheets:4,lift:1.7,seed:23}).dome({at:[128,30],r:[11,8],yaw:12,rise:4,sheets:3,lift:1.5,seed:29})
 .dome({at:[59,75.4],r:[4.6,3.2],yaw:-20,rise:2.6,sheets:2,lift:.8,flat:.5,seed:31}).dome({at:[96,50],r:[6,4.4],yaw:60,rise:3,sheets:3,lift:1,flat:.5,seed:37}).dome({at:[112.4,77.8],r:[6,3.6],yaw:-24,rise:2.8,sheets:3,lift:.9,flat:.55,seed:41}).dome({at:[12,8],r:[8,5],yaw:24,rise:3.4,sheets:3,lift:1.3,flat:.4,seed:43}).dome({at:[169,130],r:[8,4],yaw:-18,rise:3,sheets:3,lift:1.1,seed:61}).dome({at:[150,104],r:[9,4.6],yaw:-20,rise:3.4,sheets:3,lift:1.2,seed:47}).dome({at:[136,82.6],r:[4,7],yaw:20,rise:2,sheets:2,lift:1,seed:53});
k.erode({where:(x,y)=>wild(x,y)*(1-k.bare(x,y)),deep:3.4,force:1.1,least:6,spread:1,beds:{thick:2.6,hard:.2,dip:[.05,-.02],fold:3}});
// Paddies: level pans behind banks of earth, laid out by nothing but the slope.
const PADDY=[[20,99],[29,91],[40,90],[48,95],[58,99],[61.6,106],[57,113.6],[44,116.4],[30,118],[19,112]],inside=(poly,x,y)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[d,e]=poly[j];if(b>y!==e>y&&x<(d-a)*(y-b)/(e-b)+a)c=!c;}return c;};
const edge=(poly,x,y)=>{let d=99;for(let i=0;i<poly.length;i++){const [a,b]=poly[i],[c,e]=poly[(i+1)%poly.length],t=clamp(((x-a)*(c-a)+(y-b)*(e-b))/((c-a)**2+(e-b)**2));d=Math.min(d,Math.hypot(x-a-(c-a)*t,y-b-(e-b)*t));}return inside(poly,x,y)?d:-d;};
const slopeOf=(x,y)=>1.5+Math.max(0,115.4-y-3.4*Math.sin((x-24)*.13))*.225+Math.max(0,32-x)*.09;
// A pan is level to its own bank: the bank is one spade wide, stands a hand above the water, and is what people walk on.
const RISE=1.25,pans=(x,y)=>{const f=slopeOf(x,y)/RISE,n=Math.floor(f),t=f-n;return n*RISE+.3*(1-smooth(t,.12,.24))-(1-smooth(t,0,.05))*.1+RISE*smooth(t,.86,1)*.8;};
k.touch((x,y,z,c)=>{const w=smooth(edge(PADDY,x,y),0,1.6)*smooth(c.way,.05,.7)*smooth(c.wet,1.2,3.4)*k.plan.pads.reduce((n,p)=>Math.min(n,smooth(Math.hypot(x-p.at[0],y-p.at[1])-p.r,.5,2)),1);return w?lerp(z,pans(x,y),w):z;});
// Each face is held by stones laid dry along the contour, from one end of the field to the other.
const contour=n=>{const out=[];for(let x=20;x<=62;x+=.8){let lo=90,hi=117;if(slopeOf(x,hi)>n*RISE||slopeOf(x,lo)<n*RISE)continue;for(let q=0;q<24;q++){const m=(lo+hi)/2;if(slopeOf(x,m)>n*RISE)lo=m;else hi=m;}out.push([+x.toFixed(2),+lo.toFixed(2)]);}return out;};
k.lay(()=>{for(let n=2;n<6;n++){const l=contour(n).filter(([x,y])=>edge(PADDY,x,y)>-.2);if(l.length<6)continue;const c=curve(l,.4);let at=0,run=[];const lay=()=>{if(run.length>2)for(const f of run)f();run=[];};for(let i=1,m=0;i<c.length;i++){m+=Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]);if(m<3.7)continue;const [ax,ay]=c[at],[bx,by]=c[i],x=(ax+bx)/2,y=(ay+by)/2+.35;at=i;m=0;if(k.plan.trails.some(t=>[[x,y],[ax,ay+.35],[bx,by+.35]].some(([p,q])=>nearest(curve(t.points,.6),p,q).d<t.half+.75))||k.plan.pads.some(p=>Math.hypot(p.at[0]-x,p.at[1]-y)<p.r+.5)){lay();continue;}
  run.push(()=>k.prop(`terrace-${n}-${i}`,'land-field-dyke'+(i%2?'-b':''),[+x.toFixed(2),+y.toFixed(2)],{yaw:-Math.atan2(by-ay,bx-ax)*57.2958,axes:[.98,1.12,1.1],pad:false,airborne:true,floor:true,z:+(k.ground(x,y-1.1)-1.12).toFixed(2),part:'terrace'}));}lay();}});
k.pond('dumbeong',{shape:[[27,87.4,2.6],[30,86.2,2]],level:9.1,depth:.9,shore:1.6});
// Kitchen plots: [id, middle, how the rows lie, wide, deep, what stands in the rows]. Every scrap between two walls is dug.
const PLOTS=[['kin-b',[122,95.4],-10,4.4,7.6,'samphire'],['loop',[49.4,77.2],8,7.4,4.8,'sasa'],['orch',[97.4,65.9],4,9,2.8,'rice'],['dome',[102.6,69.9],2,7.6,2.8,'sasa'],['meadow',[78.6,97.6],-14,6.4,4.6,'samphire'],
 ['low-e',[117.4,106.2],-4,7.6,3.2,'sasa'],['low-w',[104.4,106.8],6,6,3.4,'rice'],['lane',[63.4,50.2],-34,3.2,4,'sasa'],['brook',[84.6,82],-4,7,2.8,'sasa'],['loom',[116.8,59.9],2,8,2.4,'rice'],['kin-a',[117.4,76],-20,3.6,3,'samphire'],['west',[33.6,69],22,3,4,'sasa'],['up',[79,39.6],-36,5,3.2,'samphire'],['east',[122.6,65.2],-14,3,3.4,'sasa'],['paper',[129.4,72.8],-8,4,2.2,'samphire'],['field',[59.4,97.6],24,4.6,3.4,'samphire'],['thresh',[79.4,105.6],8,3,3,'rice']].filter(p=>p[3]);
const inPlot=(x,y,m=0)=>PLOTS.some(([,[a,b],yaw,w,d])=>{const t=yaw*Math.PI/180,u=(x-a)*Math.cos(t)+(y-b)*Math.sin(t),v=(y-b)*Math.cos(t)-(x-a)*Math.sin(t);return Math.abs(u)<w/2+m&&Math.abs(v)<d/2+m;});
for(const [id,[a,b],yaw,w,d,kind] of PLOTS){const t=yaw*Math.PI/180,at=(u,v)=>[+(a+u*Math.cos(t)-v*Math.sin(t)).toFixed(2),+(b+u*Math.sin(t)+v*Math.cos(t)).toFixed(2)];
  for(let v=-d/2+.4,n=0;v<d/2;v+=1.15,n++)k.sow(kind,{poly:[at(-w/2+.2,v-.24),at(w/2-.3*(n%3),v-.24),at(w/2-.3*(n%3),v+.24),at(-w/2+.2,v+.24)],patch:.12,...(kind==='sasa'?{high:1.05}:kind==='samphire'?{high:1.9}:{high:.85})});}
// Where people have trodden all their lives nothing grows: round every door, and all of the court under the tree.
const COURT=[74.6,74.2],trod=(x,y)=>Math.max(1-smooth(Math.hypot((x-COURT[0])*.8,y-COURT[1]),5.2,7),...HOMES.map(([,asset,[a,b],yaw,yard,s=1])=>1-smooth(Math.min(Math.hypot(x-a,y-b)-PADS[asset]*s,...yard.map(([p,q,r])=>Math.hypot(x-p,y-q)-r)),.2,1.5)));
const FAINT=k.plan.trails.filter(t=>['gorge','gorge-out','pit-in','between','over-e','seop-up','names-n','names-w','bier-up','ridge','back-way','back-graves','behind-way','refuge-way','south-e','shoe-step'].includes(t.id)).map(t=>curve(t.points,1));
k.pond('pan-a',{shape:[{line:[[35.8,94.3,1.6],[39.6,94.6,1.8],[43.8,95.2,1.5]]}],level:4.96,depth:.28,shore:.7}).pond('pan-b',{shape:[{line:[[33,111.6,1.8],[38,111.8,2],[42.6,112.4,1.7]]}],level:2.34,depth:.28,shore:.7});
k.paint((x,y,q,m)=>{if(m==='path'&&FAINT.some(l=>nearest(l,x,y).d<1)&&q.wet>.6)m=q.noise>.05?'path':q.noise>-.12?'dirt':'grass';if(edge(PADDY,x,y)>.4&&q.wet>1&&m!=='path')return q.slope>19?'grass':slopeOf(x,y)/RISE%1<.24?'grass':'dirt';if(k.bare(x,y)>.42&&q.way>.5&&q.wet>.2)return 'rock';
  if(q.wet>.8&&q.slope<26){if(inPlot(x,y,.35))return 'dirt';const t=trod(x,y)+q.noise*.7;if(t>.74)return 'path';if(t>.4&&m!=='path')return 'dirt';if(Math.hypot(x-141.4,(y-68.4)*1.15)<5.6+q.noise*3)return 'path';}return q.slope>41?'rock':m;});
k.cliffs('back',{levels:[20,24,28],bed:1.6,joint:2.9,bold:1.2,crown:1,talus:1.4,steep:44,min:2.8,where:(x,y)=>y<30&&x>60&&x<132||x<16&&y>50&&y<90});

// Dry fields the hill was cut into, between one kin and the next: the ground behind the line is level, the face is held by stones.
// The bank that keeps the pool under the big house in.
k.touch((x,y,z,c)=>{const r=Math.hypot(x-141.4,(y-69.4)*1.15),up=smooth(r,5.4,6.9)*(1-smooth(r,8.6,13))*smooth(y,69.5,66.5);return up>0?z+3*up*smooth(c.way,.2,1.6):z;});
const HOLLOWS=[[[[154.6,82,1],[151,85.6,1],[148.6,88.2,1]],1.9],[[[30.6,76,1],[27,69.4,1],[23.6,63,1]],1.5],[[[97.8,79,1],[102,82.6,1],[106,86,1]],1],[[[132,101.4,1],[125,103.2,1]],1]].map(([l,h])=>[curve(l,.8),h]);
k.touch((x,y,z,c)=>{let up=0;for(const [l,h] of HOLLOWS){const d=nearest(l,x,y).d;if(d<7)up=Math.max(up,h*(1-smooth(d,4,7)));}return up?z+up*k.plan.pads.reduce((n,p)=>Math.min(n,smooth(Math.hypot(x-p.at[0],y-p.at[1])-p.r,.5,2)),1)*smooth(c.way,.3,2)*smooth(c.wet,1,3)*(.8+.4*fbm(x*.5,y*.5,2,9)):z;});
k.touch((x,y,z,c)=>{const r=Math.hypot(x-95.4,y-34.8);return r<5&&c.wet>.2?Math.max(z,lerp(15.95,z,smooth(r,2.6,5))):z;});
const STEPS=[['s-smith',[[44.6,63.4,11.2],[49,64,11.2],[54,62.4,11.2]],3.4],['s-loom',[[109.8,61.4,12.8],[114.6,62.6,12.8],[121,60.8,12.8]],3.6],['s-loom-b',[[116,57.6,14.2],[121.6,58.4,14.2],[127,56.6,14.2]],3],['s-dome',[[99,71.6,9.6],[103.6,72.4,9.6],[108.6,71.6,9.6]],3.6],['s-herbs',[[63,54,13.2],[66,54.6,13]],2],['s-low',[[104.4,93,5.6],[100.6,92.6,5.6]],1],['s-west',[[45.6,80.6,8.6],[50,81.8,8.6],[53,81.4,8.4]],3.4],['s-jars',[[58.4,95,5.6]],1],['s-orch',[[92.6,66.4,10.6],[97.6,68,10.6],[103,67.2,10.6]],4]].filter(r=>r[1].length>2);
for(const [,line,back] of STEPS){const f=embank(line,{back,front:1.2,ease:2.6});k.touch((x,y,z,c)=>{const w=smooth(c.way,.1,1.1)*smooth(c.wet,.8,2.6)*(1-k.bare(x,y))*k.plan.pads.reduce((n,p)=>Math.min(n,smooth(Math.hypot(x-p.at[0],y-p.at[1])-p.r,.5,2)),1);return w>0?lerp(z,f(x,y,z),w):z;});}

// ------------------------------------------------------------------ yards
// One line round each yard: it starts at a corner of the house or in the rock, bends with the lane and comes home again. What
// is open is open because a lane goes through or because it fell, and there the stones lie.
const YARDS=[
 ['start-s','drystone',[[159.8,84],[157,85.8],[154.6,88.4],[153.4,92]]],
 ['pots','drystone',[[110,85.4],[111.2,87.8],[114.6,89],[118.4,87.6],[120.8,85],[121.2,82.2]]],
 ['road','drystone',[[103.6,92],[102.4,94.6],[102.6,98.8],[105,100.8],[109.4,100.8],[112.8,99.4],[113,96.6]]],
 ['shoes','drystone',[[90.4,93.6],[88.8,97],[89.8,101],[94,102],[97.6,101.2],[98.2,97.6],[97.4,93]]],
 ['loom','drystone',[[112.2,64.2],[111.4,67.4],[114,69.9],[118.4,70.3],[121,68.2],[121.2,63.6],[121,61]]],
 ['side','fieldstone',[[94.6,54],[93.8,58],[95.2,61.4]]],['side-e','drystone',[[97.4,61.7],[101,62],[103.6,60],[104,56],[102.6,53.4]]],
 ['joined','drystone',[[109.6,44.2],[109.4,48],[111.4,51.4],[115.6,52],[119.6,50.8],[123.2,48.4],[124,45.4]]],
 ['ruin','fieldstone',[[100.6,46],[99.8,50],[102.6,53],[104.2,53.2]]],
 ['herbs','drystone',[[67.4,58.4],[68.4,60.6],[71.6,61.3],[74.4,60.2],[75,57],[74.6,54],[72.4,52]]],
 ['spring','drystone',[[63.4,36.8],[62.2,40],[63.2,44],[66.4,45.4],[67.6,45.2]]],
 ['jars','fieldstone',[[63.6,86.4],[63.6,89.4],[67,90.8],[70.4,89.4],[71.8,86],[70.6,81.8]]],
 ['dog','drystone',[[50.8,85],[50.8,88.6],[53.6,90.9],[58.4,91.4],[61.6,89.4],[61.8,86.6]]],
 ['corner','drystone',[[125.6,95],[125.8,97],[127,99.2],[131,99.8],[134.4,97.6]]],
 ['paper','fieldstone',[[126.4,66.6],[129.6,65.4],[133,67],[134,71],[133.4,75.4]]],
 ['kin-d','drystone',[[37,65.4],[36.2,69.4],[34.2,72.6],[34,77],[36.4,79.8]]],
 ['thresh','drystone',[[60.8,99.4],[61.2,103.4],[63.6,107.4],[69,108.4],[74.6,106.8],[77.4,103.4]]],
 ['miller','fieldstone',[[131.6,102.6],[136,102.4],[138.4,105.4],[137.4,108.4]]],
 ['bend','drystone',[[84.6,91.2],[80.4,92.2],[77.8,90],[78,86],[80,83.8]]],
 ['big-e','drystone',[[94.4,32.6],[97.4,31.8],[99.2,29.4],[98.4,26.2]]],
 ['gate-s','drystone',[[148.4,94],[145,96],[141.6,96.6]]],
];
const DOORS={pots:[113.2,88.6],road:[107.4,100.8],shoes:[96.4,101.6],loom:[116,70.1],'side-e':[104,57.6],joined:[113.4,51.8],herbs:[75,56.6],jars:[65,89.9],dog:[56,91.2],'kin-d':[34,75],miller:[137.2,104],bend:[77.9,88],'big-e':[98.6,30.2]};
const gapAt=(style,line,[x,y],w=2)=>{const p=fencePath({id:'gap',style,points:line,curve:true,gaps:[]});let at=0,low=99;for(let i=1;i<p.points.length;i++){const [a,b]=[p.points[i-1],p.points[i]],l=(b[0]-a[0])**2+(b[1]-a[1])**2,t=clamp(((x-a[0])*(b[0]-a[0])+(y-a[1])*(b[1]-a[1]))/l),d=Math.hypot(a[0]+(b[0]-a[0])*t-x,a[1]+(b[1]-a[1])*t-y);if(d<low){low=d;at=p.sums[i-1]+t*Math.sqrt(l);}}return [[+Math.max(0,at-w/2).toFixed(2),+Math.min(p.length-.01,at+w/2).toFixed(2)]];};
for(const [id,style,line] of YARDS)k.wall('y-'+id,line,{style,...(DOORS[id]&&{gaps:gapAt(style,line,DOORS[id])})});
// Brushwood round the plots, tied to a wall or a bank at both ends.
for(const [id,line] of [['kin-b',[[119.8,91.4],[124.6,91.2],[125.4,95],[124.4,99.6]]],['loop',[[45.4,75.4],[45.4,79.6],[49.6,80.6],[53.2,79.8],[53.7,77.6]]],['orch',[[92.6,64.8],[92.6,67.6],[97.6,68.2],[102.4,67.6]]],['dome',[[98.4,71.8],[103,72.2],[107,71.6],[108.4,75]]],['meadow',[[75.2,95.8],[75,99.6],[78,101.2],[80.6,100]]],
 ['low-e',[[113.2,104.6],[121.6,104.2],[121.8,108.2],[113.4,108.6]]],['low-w',[[101.2,105.2],[107.6,104.8]]],['brook',[[80.8,80.2],[80.6,83.4],[86,84],[89.4,83]]],['lane',[[61.4,47.6],[64,48.2]]],['west',[[31,66.4],[35.4,66.6]]],['up',[[76.4,41.2],[80.6,41.6],[82.4,39.4]]]])k.wall('f-'+id,line,{style:'brush'});
// Hedges of dwarf bamboo along the outside of the yards, thick enough that one hears the lane before one sees it.
for(const line of [[[101.2,87.6],[99,90.6],[98.4,94]],[[62.4,60],[65.4,64.4],[69,68]],[[75.6,66],[75.8,61],[74.6,57]],[[106.6,60.4],[107,64],[109,67]],[[120.6,79],[122.6,82.6],[125,86]],[[79.2,50.8],[79.2,55],[79,60]],[[66.6,84],[66.4,80.8]],[[104.6,42],[108.4,43],[109,45.6]],[[56,92.6],[61,93.2],[66,94.6]],[[118.4,103.2],[111,102.6],[106,103]],[[62,52],[61.6,56],[63,59.6]],[[73.4,48],[74.4,51.4]],[[151.6,87],[154.4,84.6],[156.6,83.6]],[[118.6,92.6],[120.4,95.4],[120.2,99]],[[137.6,99.2],[142,99.4],[146.6,97.4]],[[91,130.4],[96,131.2],[101,130.6],[106,131.4],[111,130.2]],[[113,131],[118,130],[124,131]]]){
  const l=curve(line,.8),side=line.map((p,i)=>{const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],n=Math.hypot(b[0]-a[0],b[1]-a[1]);return [-(b[1]-a[1])/n*.55,(b[0]-a[0])/n*.55];});
  k.sow('sasa',{poly:[...line.map(([x,y],i)=>[+(x+side[i][0]).toFixed(2),+(y+side[i][1]).toFixed(2)]),...line.map(([x,y],i)=>[+(x-side[i][0]).toFixed(2),+(y-side[i][1]).toFixed(2)]).toReversed()],high:2,way:.95});}

// ------------------------------------------------------------------ what stands in the village
k.prop('big-house','act3-tile-house-b-dark',[86,24],{yaw:-6,pad:5.4}).prop('big-wing','act2-house-b-dark',[77.6,28.6],{yaw:52,pad:2.9}).prop('big-store','act2-granary',[96.2,26],{yaw:-34,pad:2.1}).prop('big-gate','act3-tall-gate',[91.6,32.6],{yaw:8});
wallrun(k,'big-wall-w',[[81.4,33],[76.4,32.2],[72.4,30.8],[70.2,26.6]],{});wallrun(k,'big-wall-e',[[94.2,32.4],[96.6,31.8]],{kind:'low'});
k.prop('gate-door','act4-ironless',[129.2,82.8],{yaw:-6});wallrun(k,'door-w',[[127.4,82.8],[125.4,81.8],[125.2,78.6]],{kind:'dyke'});wallrun(k,'door-e',[[131,82.8],[133,82],[133.6,78.6]],{kind:'dyke'});
for(let i=0;i<11;i++){const a=(-215+i*31)*Math.PI/180;k.lay(()=>{const x=73.4+Math.cos(a)*3.15,y=70.6+Math.sin(a)*3.15;k.prop('seat-'+i,'land-field-dyke'+(i%2?'-b':''),[+x.toFixed(2),+y.toFixed(2)],{yaw:90-a*57.2958+0,axes:[.44,.42,1.3],pad:false,airborne:true,floor:true,z:+(k.ground(x,y)-.08).toFixed(2),part:'seat'});});}
for(let i=0;i<8;i++){const a=i*Math.PI/4+.3,x=73.4+Math.cos(a)*1.72,y=70.6+Math.sin(a)*1.72;k.lay(()=>k.prop('hub-rope-'+i,'ritual_rope',[+x.toFixed(2),+y.toFixed(2)],{yaw:90-a*57.2958,scale:1.05,part:'hub-tree',pad:false,airborne:true,floor:true,z:+(k.ground(73.4,70.6)+1.5).toFixed(2)}));}
for(const [i,[x,y,a]] of [[72.2,76.3,166],[73.2,76.7,176],[74.2,76.9,182],[76.2,76.9,186],[77.2,76.6,196],[78.2,76.1,204]].entries())k.prop('hub-shoe-'+i,'act2-straw-shoe',[x,y],{yaw:a,pad:false});
wallrun(k,'court-s',[[63.4,82.2],[67.4,80.6],[72.4,79.6]],{kind:'mud',assets:['act3-mud-wall','act3-mud-wall-fallen']});wallrun(k,'court-e',[[77.4,79.6],[81.4,79],[85.6,79.2],[88.6,80.6]],{kind:'mud',assets:['act3-mud-wall']});wallrun(k,'court-w',[[60,67.4],[60,72.4]],{kind:'mud',assets:['act3-mud-wall']});
k.prop('hub-tree','act2-thick-tree',[73.4,70.6],{scale:1.3,pad:2.7}).prop('hub-gift','act2-offerings',[70.7,75],{yaw:-28}).prop('well','act2-well',[79.4,72.4],{yaw:24}).prop('bell-post','act2-prop-post',[80.4,77.6],{yaw:30});
k.prop('luck-heap','land-round-cairn',[151.4,79],{yaw:30,scale:.62,pad:1.7}).prop('luck-rope','act3-sotdae-small',[154.4,77.4],{face:[160,84]}).prop('luck-tree','land-winter-persimmon',[148.8,76.4],{scale:1.15}).prop('gate-cart','act3-fallen-cart',[140.2,96],{yaw:70});k.prop('gate-man','jangseung-worn',[147.2,86.4],{face:[153,86],scale:1.25}).prop('gate-man-b','jangseung-quiet',[147.4,91.8],{face:[153,87],scale:1.25}).prop('gate-birds','act3-sotdae-a',[141.2,85.2],{face:[86,60]}).prop('gate-birds-b','act3-sotdae-b',[142.4,84.4],{face:[86,60]}).prop('gate-stone','act2-signstone',[144.8,93.2],{yaw:150});

k.prop('wash-stone','act2-pond-stone-b',[90.4,113.2]).prop('wash-stone-b','act2-pond-stone-a',[93.2,113],{yaw:20}).prop('wash-basket','cargo_basket',[95.6,111.6]).prop('wash-line','land-wash-line',[96.8,107.8],{yaw:16});
k.prop('mill-house','land-water-mill',[131.4,114],{yaw:262,pad:2.4}).prop('mill-axle','act2-axle',[122.4,111],{yaw:70}).prop('mill-goods','act3-goods-b',[130.8,108.6],{yaw:20});
k.prop('paddy-man','scarecrow',[40.8,106],{yaw:10,pad:1}).prop('paddy-man-b','scarecrow',[29,103],{yaw:-30,pad:1}).prop('paddy-hut','land-straw-hut',[41,88.8],{yaw:-10,pad:2.3});
k.prop('thresh-rick','rice_rick',[75.6,103.6]).prop('thresh-rick-b','rice_rick',[63.6,101.4],{scale:.85}).prop('thresh-mill','land-millstone',[68.4,103],{yaw:30}).prop('thresh-shed','lean_to',[64.4,106],{yaw:20});
k.prop('pit-forge','act3-forge',[141.4,66],{face:[142,80]}).prop('pit-pots','act2-old-plate',[137.6,67.6],{yaw:30}).prop('pit-anvil','act2-anvil',[144.6,69.4],{yaw:30}).prop('pit-jars','act2-jars',[146.6,65.8],{yaw:-30}).prop('pit-wood','firewood-stack',[138.4,65.6],{yaw:20}).prop('pit-goods','act3-goods-a',[147.4,68.8],{yaw:50});
for(const [i,[x,y]] of [[127,43.4],[130.6,42.2],[134.6,40.6],[138.4,39.2],[131.8,46.4],[136.4,44.8]].entries())k.prop('grave-'+i,i%3?'act3-mound-low':'act3-mound',[x,y],{yaw:i*31,scale:.92});
k.prop('grave-post','act3-tomb-post',[128.6,46.6]).prop('grave-pine','naru-pine',[142,42.6],{scale:1.3}).prop('grave-seat','act2-offerings',[133.6,43.6],{yaw:180});
k.prop('name-rock','act4-name-rock',[43.8,46.6],{yaw:-4,pad:3.9});
k.lay(()=>k.prop('kiln','land-kiln',[153.4,49],{yaw:6,pad:false,airborne:true,floor:true,z:+(k.ground(153.6,54)+.02).toFixed(2)}));k.prop('kiln-jars','act2-jars',[149.4,54],{yaw:40}).prop('kiln-rick','land-wood-rick',[157.4,55.4],{yaw:-60}).prop('kiln-hut','land-straw-hut',[147.8,52.4],{yaw:50});
k.prop('bier-house','shed',[27,30.8],{face:[26,50]}).prop('bier-post','act2-mist-post',[23.6,34.6]).prop('bier-cairn','act2-tally',[30.4,35]);
k.prop('cellar-bed','act2-hideaway',[54.4,25.2],{yaw:12}).prop('cellar-shoe','act2-straw-shoe',[57.8,28.4],{yaw:30});
k.prop('behind-seat','act2-small-buddhas-rough',[100.4,12.6],{face:[102,40]}).prop('behind-pine','act2-cliff-pine-a',[97,11.4],{face:[112,40],scale:1.05}).prop('behind-shoe','act2-straw-shoe',[101.8,14.8],{yaw:80});
k.prop('rim-post','act2-mist-post',[24.8,55]).prop('rim-cairn','act2-cairn',[15.4,56]).prop('rim-pine','act2-cloud-pine',[14.6,51.6],{scale:1.1}).prop('rim-knot','act4-knot-mark',[22.4,51.4],{yaw:20}).prop('gate-knot','act4-knot-mark',[47.4,83],{yaw:-20});

// Between one house and the next: walls of earth and of field stones, down where nobody has mended them.
wallrun(k,'w-gate',[[139.4,86.6],[142.6,86.8],[145.8,85.6]],{kind:'mud',assets:['act3-mud-wall','act3-mud-wall-fallen']});
// The trees people planted, and the ones that follow water.
k.prop('willow-a','act2-willow-old',[79.6,92.4],{scale:.9}).prop('willow-b','act2-willow-old',[96.6,71.8],{scale:1}).prop('willow-c','act2-willow-old',[99.6,44.8],{scale:.85}).prop('willow-d','act2-willow-old',[80.6,108.8],{scale:.8}).prop('ginkgo','ginkgo',[70.4,36],{scale:1}).prop('plum-b','persimmon_tree',[57.6,96.8]).prop('plum-c','land-winter-persimmon',[108.6,55.4]).prop('maple-a','act3-maple-red',[95.6,46.4]).prop('maple-b','act3-maple-red',[91.6,37.8]).prop('maple-c','act3-maple-red',[50.4,54.4]).prop('persimmon-a','land-winter-persimmon',[62,92.4]).prop('persimmon-b','persimmon_tree',[125.8,65.2]).prop('persimmon-d','persimmon_tree',[45.6,70]);

// Beside the houses: what each kin kept.
k.prop('pots-shed','act3-lean-to',[111.4,84.4],{yaw:30}).prop('jar-shed','shed',[61.4,84.6],{yaw:12,pad:2.2}).prop('west-rick','land-wood-rick',[43.6,74.2],{yaw:-60}).prop('shoe-rick','rice_stook',[89.6,98.6]);
k.prop('jars-a','act2-jars',[119.4,86.6],{yaw:60}).prop('jars-b','jar_stand',[64,88.2],{yaw:20}).prop('jars-c','act2-jars',[71,86],{yaw:-40}).prop('jars-d','act2-jars',[108.6,60.6],{yaw:50}).prop('jars-e','act2-jars',[82.4,31.6],{yaw:4}).prop('jars-f','jar_stand',[92.4,29.4],{yaw:-8});
k.prop('line-a','land-wash-line',[101.8,98.6],{yaw:-60}).prop('line-b','wash_line',[117.6,69.6],{yaw:40}).prop('rack-a','act2-drying-rack',[73.6,58.4],{yaw:-40}).prop('rack-c','act2-drying-rack',[111.6,50],{yaw:60}).prop('dog-house','chop_block',[59,90]).prop('wood-a','firewood-stack',[97.4,101],{yaw:10}).prop('wood-b','firewood-stack',[62.6,68],{yaw:60}).prop('wood-c','land-wood-rick',[120.8,49.6],{yaw:50}).prop('trough','land-trough',[82.6,70.6],{yaw:-30}).prop('hives','land-hives',[62.6,77.6],{yaw:-36}).prop('shoes','act2-straw-shoe',[93,99.4],{yaw:20});
// South of the river the water leaves the valley: a tower of stones was raised there to hold the luck in, an iron pot under it. The pot is gone, and one side with it.
k.prop('mouth-cairn','land-round-cairn',[66,130.4],{yaw:20,pad:2.7}).prop('mouth-rubble','seonang_dol',[71,128.8],{scale:.7,yaw:40}).prop('mouth-man','jangseung-watch',[60.4,127.6],{face:[58,120]}).prop('mouth-sotdae','act3-sotdae-small',[63.4,130.6],{face:[80,60]}).prop('flat-game','act2-baduk',[96.8,126.4]).prop('mouth-pine','naru-pine',[90,130.6],{scale:1.25}).prop('mouth-pine-b','naru-pine',[111.6,129.4],{scale:1.1}).prop('mouth-pine-c','naru-pine',[77.6,131.4],{scale:1.35});
// The ford: stones in the shallows beside the way over.
k.prop('ford-a','act2-pond-stone-a',[108.6,115.4]).prop('ford-b','act2-pond-stone-c',[108.9,117.6],{yaw:40}).prop('ford-c','act2-pond-stone-b',[109.2,120],{yaw:80}).prop('ford-d','act2-pond-stone-c',[104.6,119.2],{yaw:10});
k.shelter('refuge-brow',{line:[[50.2,23.4],[54.6,22.2],[59,23.4]],out:4,back:2,clear:3.4,rise:.5,thick:1.9});
k.prop('big-wood','firewood-stack',[96.4,29.6],{yaw:70}).prop('big-basket','cargo_basket',[82.8,27.2]);
for(const [i,[x,y]] of [[68.6,98],[67.2,99],[50,103],[52,102],[53.4,103.6],[45,100.4],[43.6,101.4]].entries())k.prop('stook-'+i,'land-field-stook',[x,y],{yaw:i*47});
k.prop('thresh-tree','persimmon_tree',[76,96.4]);
k.corestones('stones',{rows:[[57.4,74.6,1.1,{long:1.4}],[60.8,76.2,.8],[97.4,51.6,1.5,{split:.12,yaw:40}],[94.6,53,.9],[110,79,1.2,{long:1.5,yaw:20}],[114.6,78.6,.8],[9.6,11.4,1.5,{long:1.4,yaw:40}],[162.4,128.6,1.3,{split:.14,yaw:20}],[164.6,130,.8],[149.4,93,1.7,{long:1.3,yaw:-24}],[151.6,92,.9],[147,104.4,1.8,{long:1.4,yaw:-20}],[151,106,1.2],[143.6,114.6,1],[36,48,1.7,{yaw:30}],[52,51.6,1.3],[134.6,84.4,1.2],[108.4,16,1.7],[115.8,19.4,2.1,{long:1.3}],[115.4,24,1.4],[90.4,56.4,.9],[93,83.6,.8],[82,95,.9],[166.6,107,1.6],[158,116.4,1.2]]});
// Rice stands in rows that follow the bank: some cut, some left when the sickles went.
for(let n=2;n<6;n++){const l=contour(n).filter(([x,y])=>edge(PADDY,x,y)>1.2);if(l.length<4)continue;for(const [q,off] of [-1.5,-2.35,-3.2,-4.05].entries())for(let a=0;a+7<l.length;a+=9){const seg=l.slice(a,a+8),kind=(n*3+Math.floor(a/9)*2)%5<2?'rice':'stubble';if((n+a)%4===3)continue;k.sow(kind,{poly:[...seg.map(([x,y])=>[x,+(y+off-.25).toFixed(2)]),...seg.map(([x,y])=>[x,+(y+off+.25).toFixed(2)]).toReversed()],patch:.08,...(kind==='stubble'&&{high:1.7})});}}
k.sow('reed',{poly:[[33,111],[47,111.6],[50,116],[33,117.4]],patch:.55,high:1.05,way:1},{poly:[[20,99],[26,96],[27,103],[23,108]],patch:.6,high:1.05,way:1});
k.sow('sasa',{poly:[[86,130],[96,129.8],[108,130.6],[118,129],[118,136],[86,136]],rings:3.4,way:1.4,high:1.3},{poly:[[0,0],[34,0],[30,12],[10,30],[0,34]],rings:3.6,way:1.3,high:1.4},{poly:[[158,122],[176,120],[176,136],[160,136]],rings:3.8,way:1.3,high:1.3});
k.sow('sasa',{poly:[[60,9],[100,9],[98,20],[60,24]],rings:4,way:1.1,high:1.1},{poly:[[8,60],[40,60],[36,92],[8,92]],rings:4.4,way:1.4,high:1},{poly:[[120,30],[168,30],[168,62],[120,62]],rings:4.4,way:1.4,high:.9});

const CLUMPS=[[162,75.6,2.6],[158,72.6,2],[146.8,82,2],[154.6,87.6,2.6],[159.4,86,2],[112,78.6,2.6],[100.6,52.6,2],[112.6,41.6,3],[133.8,75.6,2],[122.4,62.6,2],[67.4,37.6,1.6],[40,62.6,3],[101.4,93.4,1.8]];
const grove=(x,y)=>Math.max(...CLUMPS.map(([a,b,r])=>1-smooth(Math.hypot(x-a,y-b),r-.4,r+.6)),smooth(y,25,21)*smooth(x,56,62)*smooth(x,102,97),smooth(edge([[46,20],[66,16],[76,20],[70,30],[62,36],[50,38],[44,32]],x,y),-1,1),smooth(x,146,149)*smooth(y,62,66)*smooth(y,102,96)*(1-smooth(x,166,168)));
k.scatter({id:'bamboo',of:{'act4-bamboo-a':40,'act4-bamboo-b':22,'act4-bamboo-c':38},step:2.1,scale:[.85,1.2],slope:[0,46],way:[1.2,80],limit:190,density:(x,y)=>x>143&&x<162&&y>52&&y<65?0:.9*grove(x,y)});
k.scatter({id:'yard-tree',of:{persimmon_tree:3,'land-winter-persimmon':1},step:5,scale:[.7,1],slope:[0,34],way:[1.4,30],limit:22,density:(x,y,a)=>x>46&&x<126&&y>36&&y<106?.4:0});
k.scatter({id:'pine',of:{pine_a:50,pine_b:50},step:4.4,scale:[.85,1.35],slope:[0,46],way:[1.8,80],limit:150,density:(x,y,a)=>grove(x,y)>.2||x>143&&x<162&&y>52&&y<65||Math.hypot(x-26,y-40)<6.5||edge(PADDY,x,y)>-3||x>44&&x<128&&y>34&&y<114||y>100&&y<113&&x>60?0:(.62*smooth(fbm(x*.05,y*.05,3,71),.36,.56)+.06)*(1-.8*k.bare(x,y))});
k.scatter({id:'fern',of:{fern:2,'mountain-grass':2},step:3,scale:[.7,1.2],slope:[0,40],way:[.8,30],limit:70,density:(x,y)=>inPlot(x,y,.6)||trod(x,y)>.3?0:.3});
k.brush({density:.6}).scree({density:.4}).bank({density:.8});

const LAMPS={'lamp-1':[115,86.8],'lamp-2':[90.8,99],'lamp-3':[55,89.8],'lamp-4':[114,68.8],'lamp-5':[105.4,98.6],'lamp-6':[67.2,72.6],'lamp-7':[125.8,70.6],'lamp-8':[71.2,59.4],'lamp-9':[68.6,87.2],'lamp-10':[115.4,49.8],'lamp-11':[78.8,49.6],'lamp-12':[66.4,43.6]};
for(const [id,[x,y]] of Object.entries(LAMPS))k.prop('dish-'+id,'act2-sent-lamp-out',[x+1.3,+(y+.2).toFixed(2)],{yaw:x*7%360});
k.anchors({start:[156,79.6],gate:[141,92],yard:[88,76.2],door:[129.2,85.4],tree:[75,74.8],well:[80,74.4],big:[86,30],numbers:[81.4,28.6],west:[44,86],rim:[21,56],exit:[17.6,49],out:'exit',view:[24,62],...LAMPS,
  'trace-wash':[92.6,111],'trace-mill':[126.4,111.6],'trace-paddy':[37.8,105.4],'trace-pit':[140.6,69],'trace-graves':[133,44.6],'trace-bier':[26.6,34.6],'trace-behind':[102.4,13.8],'trace-cellar':[55.4,27],'trace-stone':[146,90.6],'trace-smithy':[50.6,71],'trace-names':[43.6,50.4],'trace-tower':[64,125.8]});
const foe=(id,at,kind,level,role,look)=>k.actor(id,at,{kind,level,role,look});
foe('gate-guard',[137.4,94],'sealGuard',23,'A1',[152,84]);foe('gate-human',[141,90.4],'human',22,'A1',[152,84]);foe('gate-shade',[136,90.6],'shade',23,'A1',[152,84]);foe('gate-hound',[145.6,89.6],'hound',22,'A1',[154,82]);
foe('mill-drowned',[123.6,110.6],'drowned',23,'X1',[126,100]);foe('mill-ghost',[127.4,108.4],'ghost',22,'X1',[126,100]);foe('pit-lamp',[143,68],'dokkaebibul',22,'X2',[136,74]);foe('pit-lamp-b',[139,68.4],'dokkaebibul',22,'X2',[136,74]);foe('pit-stone',[145.6,70.6],'stoneLantern',23,'X2',[136,74]);
for(const [i,[x,y,kind,l]] of [[34.6,81.6,'sealGuard',24],[31,76.4,'picks',23],[38.6,84.6,'human',23],[27.6,70.4,'sealArcher',23],[46.6,97,'human',22],[45.8,104,'hound',22]].entries())k.spawn('take/'+i,[x,y],{kind,level:l,role:'S1'});
k.rest([171.6,74,11.6],{name:'저문골 어귀',size:4.4,heading:[86,70]});
k.walk('start','gate','yard','tree','big','numbers').walk('gate','door','tree').walk('gate','well','trace-wash').walk('tree','west','rim','exit').walk('well','lamp-3','west').walk('trace-paddy','west').walk('lamp-1','trace-mill').walk('start','trace-pit','trace-graves','lamp-10').walk('big','trace-behind','trace-cellar','lamp-12').walk('exit','trace-bier').walk('lamp-2','trace-paddy').walk('lamp-4','lamp-7','lamp-8','lamp-9','lamp-10','lamp-11','lamp-12').walk('lamp-6','lamp-5','trace-pit');
{const clear=[],roads=k.plan.trails.map(t=>({h:t.half,l:curve(t.points,1)})),pads=[...k.plan.pads,...HOMES.map(([,a,at,,,s=1])=>({at,r:PADS[a]*s})),...Object.values(LAMPS).map(([x,y])=>({at:[x+.7,y],r:1})),{at:[129.2,85],r:1.6}];for(const row of k.plan.berms){let run=[];for(const p of row){if(pads.some(q=>Math.hypot(p[0]-q.at[0],p[1]-q.at[1])<q.r+2.9)||roads.some(t=>near(t.l,p[0],p[1])<t.h+2.1)){if(run.length>1)clear.push(run);run=[];}else run.push(p);}if(run.length>1)clear.push(run);}k.plan.berms=clear;}
await k.build();
