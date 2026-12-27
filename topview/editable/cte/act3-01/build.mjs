// 21장 · 성문 아래. One straight slope runs from the river to a gate in a stone
// wall. The wall goes north to south, so that both its sides are always seen.
import {chapter,form} from '../act2-kit/kit.mjs';
import {dykes,terrace} from '../landform/landform.mjs';
import {enclosure} from '../landform/places.mjs';
import {FIELDS} from '../../../src/rebirth/act3/fields.mjs';
const {smooth,lerp,fbm}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const inside=(p,x,y)=>p.reduce((a,[x0,y0],i)=>{const [x1,y1]=p[(i+1)%p.length];return (y0>y)!==(y1>y)&&x<x0+(y-y0)/(y1-y0)*(x1-x0)?!a:a;},false);
const G=5,W=72,top=G+4.8; // street level, the line of the wall, its walk
const k=chapter({stage:21,title:'성문 아래',size:[142,112],play:[12,10,130,98],campaign:{behaviors:{
  'gate-guard':keep('gate-front',9),'gate-guard-b':keep('gate-front',9),
  'wall-archer':keep('horn',9),'wall-archer-b':keep('wall-south',9),
  'ditch-ghost':wait(13,'hunt','ditch'),'ditch-ghost-b':wait(13,'hunt','ditch'),'ditch-lantern':wait(13,'hunt','ditch'),
  'haulcart-2':wait(17,'hunt','market'),'market-guard':wait(15,'hunt','market'),'market-ghost':wait(15,'hunt','market')}}});

k.mass([[2,2,2],[2,40,-1],[2,80,-2.6],[2,110,-3],[24,2,7],[26,24,3.4],[24,50,.4],[24,80,-.6],[26,108,-1.6],[46,2,13],[46,20,9],[48,40,4.6],[48,58,2.8],[46,76,1.6],[50,96,1.2],[50,110,1],
  [62,8,14],[60,24,9.4],[62,40,5.4],[60,72,3.4],[60,90,2.8],[60,110,3],[84,4,13],[84,16,11],[84,32,6.2],[84,56,5],[84,76,5],[86,96,5.2],[90,110,5.4],[104,4,9.6],[108,20,8.4],[110,38,6.8],[110,60,5.8],[110,84,5.8],[112,110,6],[140,4,10],[140,20,9.2],[140,40,8.4],[140,80,7],[140,110,8]]);
k.pond('river',{shape:[{line:[[3,-3,5.4],[4,30,6.2],[2.4,60,7],[5,90,7.2],[2,114,7]]}],level:-2.5,depth:1.7,shore:5,flow:[.01,.12]});
k.stream('ditch',[[62,86,1.7,1.7,1.6,.7],[54,92,1.1,1.8,2,.7],[40,96,-.4,2,2,.7],[22,97,-2.4,2.2,2,.7],[8,98,-4.2,2.6,2,.8]]);

// The road: a hundred and fifty paces without a bend. Whatever rolls here rolls far.
k.trail('gate-road',[[18,71,-.4],[30,67.4,.5],[42,63.9,1.9],[54,60.4,3.5],[64,57.5,G],[72,56,G],[84,56,G]],{half:2.9,shoulder:2.6,paved:true});
k.trail('main-street',[[84,56,G],[96,52.1,5.68],[108,48.2,6.36],[118,45,6.93],[127,42,7.44]],{half:3.2,shoulder:2,paved:true});
k.trail('fields',[[32,67,.6],[34,56,1.6],[42,47,4],[52,42.4,5]],{half:1.5}).trail('under-wall',[[52,42.4,5],[55,46.4,4.4],[54.6,52,3.8],[57,58.6,4]],{half:1.5});
k.trail('hill-path',[[52,42.4,5],[50,33,6.6],[56,25.4,8.6],[64,19.6,top]],{half:1.3,shoulder:1.6});
k.trail('ditch-path',[[44,63,2.2],[49,73,1.9],[56,79.6,2.5],[64.4,83.4,3.6]],{half:1.4}).trail('breach',[[64.4,83.4,3.6],[72,83.6,G+.4],[79,80,G]],{half:1.3,shoulder:1.6});
k.trail('back-lane',[[79,80,G],[88,77,5],[95,67,5.3],[96,56,5.4]],{half:1.6}).trail('stair-lane',[[80,54,G],[78,44,G+.2]],{half:1.8});
k.trail('hill-lane',[[80,41,G+.3],[86,31,6.6],[84,22.6,8.6],[77,18,top]],{half:1.3,shoulder:1.6});

// Off the road: the ferry bank and its mill under the ditch, the stones older than the town on the field hill,
// the altar for the dead who have nobody, the garden behind the last wall.
k.trail('bank-way',[[49,73,1.9],[46.4,81,1.6],[42,85.4,.9],[37.4,87.6,.5],[33.6,90.6,-.1],[27,90.6,-.9],[18,88,-1.5]],{half:1.3,shoulder:1.8}).trail('river-way',[[18,88,-1.5],[16.4,80,-1.2],[18.6,73,-.5]],{half:1.4,shoulder:1.6});
k.shelf('mill',[42.6,89.4,.9],{half:[3.6,2.6],lip:2.4}).shelf('landing',[16.6,88,-1.5],{half:[4.6,4],lip:2.4}).shelf('camp',[22.8,59.6,.5],{shape:[{line:[[18.6,59.6,4.6],[29.4,58.4,5]]}],lip:4});
k.trail('stones-way',[[42,47,4],[37.6,41.4,5.2],[36.8,33.6,7.2],[38,27.6,9]],{half:1.2,shoulder:1.8}).shelf('stones',[40,23.6,9.8],{half:[7,4.6],lip:4}).trail('stones-shrine',[[33.6,25,9.2],[28.6,27.6,7],[27.4,31.4,5.5]],{half:1.1,shoulder:1.6}).trail('stones-hill',[[46.6,24.6,9.8],[52,24,9.4],[56,24.4,8.8]],{half:1.2,shoulder:1.6});
k.trail('altar-way',[[92.4,20.8,10],[95.8,17.6,10.6],[99,15.6,11.2]],{half:1.2,shoulder:1.6}).shelf('altar',[104,14.6,11.4],{half:[6,3.8],lip:2.6});
k.trail('garden-way',[[97,70.6,5.2],[97.2,76,5.3],[98.6,81.6,5.4],[102,85.4,5.4]],{half:1.3,shoulder:1.4}).shelf('garden',[114,88,5.4],{half:[13.4,7.6],lip:1.4});
k.pond('garden-pond',{shape:[{line:[[111,89.4,3],[118,89.4,3]]}],level:4.95,depth:.8,shore:.5,flow:[0,0]});
k.shelf('wall-line',[W,58,G],{shape:[{line:[[W+1.4,31,5],[W+1.4,95,5]]}],lip:2.6});
k.shelf('gate-yard',[84,56,G],{shape:[{line:[[80,56,8],[88,56,8]]}],lip:3});
k.shelf('tree-seat',[27,52,1.4],{r:4,lip:3}).shelf('house-f-seat',[97.6,28.6,8.2],{r:5.4,lip:3}).shelf('hill-tree-seat',[90.4,20,10],{r:3.4,lip:3});
// Level seats for the rows: ends of each line, height.
for(const [id,x,y,z,l,r] of [['row-a',91.9,46.4,5.5,5.5,3.2],['row-b',109.1,40.9,6.3,5.5,3.2],['row-c',126.2,35.3,7.2,5.5,3.2],['row-e',106,62.4,6,5.5,3.8],['row-d',122.4,53.4,7,5.5,3.2],['house-a',92.2,37.2,6.0,1.4,3.4],['house-b',103.2,33,6.9,2.2,3.2],['store',116.8,26.4,7.9,4.2,3.6],['house-e',120,63.6,6.6,3,3.4]])k.shelf(id+'-seat',[x,y,z],{shape:[{line:[[x-l*.951,y+l*.309,r],[x+l*.951,y-l*.309,r]]}],lip:1.2});
k.shelf('town-line',[114,21.6,8.4],{shape:[{line:[[97,25.6,1.4],[132,17,1.4]]}],lip:2});
k.shelf('field-shrine-seat',[26.6,33.6,5.3],{r:4.4,lip:3}).shelf('tower-hill',[W-1,18.4,top],{half:[8.4,6.2],lip:2.6}).shelf('bank-shelf',[52,79.4,1.9],{r:4,lip:2});
k.bluff([[34,44],[44,37],[56,33.4],[66,31]],{lift:2.4,reach:4});
// Trodden earth inside the wall; grass only where nobody walks.
k.paint((x,y,q,m)=>x>W+1&&y>36&&y<92&&x<130&&q.slope<20?(fbm(x*.11,y*.11,3,77)>.70&&q.way>9?'grass':q.way<3.4||fbm(x*.16+4,y*.16,3,79)>.46?'path':'dirt'):FIELDS.some(f=>f.kind==='stubble'&&inside(f.poly,x,y))?'dirt':m);
k.crag('field-rock',[40.6,55.4],[2.6,2.2,2.6],{kind:'shelf'}).crag('road-rock',[50.6,51.4],[2.8,2.4,3.2],{kind:'shelf',yaw:24}).crag('ditch-rock',[45,81],[2.4,2,2.6],{kind:'shelf'});

// The street itself is one plane, gutter to gutter.
k.touch((x,y,z)=>{const a=((x-86.4)*.951-(y-55.22)*.309)/5.99,s=Math.abs((x-86.4)*.309+(y-55.22)*.951),w=smooth(a,-.6,-.2)*(1-smooth(a,7.3,7.8))*(1-smooth(s,3.2,4));return w>0?lerp(z,G+.10+a*.324,w):z;});
// Under the wall the slope was made into fields a strip at a time, wherever the ground let a wall stand.
const off=(x,y,c)=>smooth(c.way,.1,1.6)*smooth(Math.hypot(x-57.6,y-56),3.4,5);
terrace(k,'field-a',[[30,38.8],[34,38],[38,37.2],[42,36.4],[46,36.4]],{top:5.3,back:3.6,where:off});
terrace(k,'field-b',[[22,46],[26,46],[30,46]],{top:3.5,tall:2.4,back:4.2,where:off});
terrace(k,'field-c',[[34,45.2],[38,44.4]],{top:3.5,back:4.2,front:3.4,steps:[0],where:off});
terrace(k,'field-g',[[44,56.4],[48,55.6]],{top:4.1,back:4,where:off});
terrace(k,'field-d',[[24,74],[28,74],[32,73.2],[36,73.2]],{top:1.3,back:3.4,steps:[3],where:off});
terrace(k,'field-e',[[22,85.2],[26,84.4],[30,84.4],[34,83.6],[38,83.6]],{top:.7,back:5.4,miss:[3],where:off});
terrace(k,'field-f',[[58,74],[62,73.2]],{top:3.9,back:4.6,front:3.4,steps:[0],where:off});

// The wall. Field side west, street side east; its walk is one level all along.
const west=y=>({face:[W-20,y]}),wall=(id,y,asset='act3-town-wall',z=G)=>k.work(id,[W,y],z,{wall:[asset]},{...west(y),floor:true,part:'town-wall'});
k.work('gate',[W,56],G,{gate:['act3-town-gate']},{...west(56),floor:true,part:'town-wall'}).work('horn',[W,56],G,{ring:['act3-barbican']},{...west(56),floor:true,part:'town-wall'});
for(const [i,y] of [45.8,39.8,33.8,27.8].entries())wall('wall-n'+i,y,['act3-town-wall-plain','act3-town-wall','act3-town-wall-b','act3-town-wall'][i]);
for(const [i,y] of [66.2,72.2,78.2].entries())wall('wall-s'+i,y,['act3-town-wall-b','act3-town-wall-plain','act3-town-wall'][i]);
wall('wall-broken',84.2,'act3-town-wall-broken');for(const [i,y] of [90.2,96.2,102.2].entries())wall('wall-e'+i,y,i%2?'act3-town-wall':'act3-town-wall-b');
k.work('bastion',[W,72.2],G,{stone:['act3-bastion']},{...west(72.2),floor:true,part:'town-wall'}).work('hollow-tower',[W-4.3,33.8],G,{tower:['act3-hollow-tower']},{...west(33.8),floor:true,part:'town-wall'});
k.work('stair-n',[W+2.42,38.6],G,{stair:['act3-wall-stair']},{...west(38.6),floor:true,part:'town-wall'}).work('stair-s',[W+2.42,73.6],G,{stair:['act3-wall-stair']},{...west(73.6),floor:true,part:'town-wall'});
k.prop('tower','act2-pavilion',[W-2.4,17.6],{face:[40,30]});

// What people were carrying when the road shut.
k.prop('threshold-cart','act3-fallen-cart',[57.6,56],{yaw:64}).prop('goods-road','act3-goods-a',[52.4,57.6],{yaw:30}).prop('goods-road-b','act3-goods-b',[46.4,65.6],{yaw:110}).prop('bar-a','act3-barricade',[66,52.4],{face:[50,56]}).prop('bar-b','act3-barricade',[65.6,62],{face:[50,64]});
k.prop('gate-fire','act3-brazier',[78.4,51.4]).prop('gate-fire-b','act3-brazier',[78.4,60.8]).prop('gate-spears','act3-spear-rack',[82,49.4],{face:[82,60]});
k.prop('road-tree','ginkgo',[27,52],{scale:.72}).prop('field-rack','act3-goods-b',[37.4,69.4],{yaw:50}).prop('ditch-grate','act2-old-plate',[66.4,86.2],{face:[50,90]});
// The street inside runs straight uphill between two rows built eave to eave; the
// yards behind them are shut by walls, and past the walls the town goes on.
const lay=(id,asset,x,y,z,yaw=0)=>k.work(id,[x,y],z,{part:[asset]},{face:[x+Math.sin(yaw/57.3)*20,y+Math.cos(yaw/57.3)*20],part:id.split('-')[0]});
k.prop('row-a','act3-row-shops',[91.9,46.4],{yaw:18}).prop('row-b','act3-row-rooms',[109.1,40.9],{yaw:18}).prop('row-c','act3-row-shops',[126.2,35.3],{yaw:18}).prop('row-d','act3-row-shops',[122.4,53.4],{yaw:198});
k.prop('house-a','act3-tile-house-dark',[92.2,37.2],{yaw:18}).prop('house-b','act3-tile-house-b',[103.2,33],{yaw:18}).prop('store','act3-storehouse',[116.8,26.4],{yaw:18});
k.prop('row-e','act3-row-shops',[106,62.4],{yaw:198}).prop('watch','act3-watch-room',[88.6,66.2],{face:[86,56]}).prop('house-c','act3-tile-house-dark',[105,72],{face:[98,60]}).prop('house-d','act3-tile-house-b-dark',[91,87],{face:[90,74]}).prop('house-e','act3-tile-house',[120,63.6],{yaw:198});
for(const [i,[x,y,yaw]] of [[100,24.6,14],[109,22.4,14],[118,20.2,14],[127,18,14],[109.6,79.2,2],[123,78.6,2],[128,70,-80]].entries())k.prop('town-wall-'+i,'act3-long-wall',[x,y],{yaw});
for(const [i,[x,y,z,yaw]] of [[131,7,8.8,12],[142,2,9.4,12],[149,28,8.4,18],[148,57,7.6,18],[118,105,6.6,0],[148,88,7,0]].entries())lay('city-'+i,i%2?'act3-quarter-b':'act3-quarter-a',x,y,z,yaw);
for(let i=0;i<8;i++)lay('flags-'+i,'act3-paving-rise',86.4+i*5.7,55.22-i*1.852,G+.17+i*.324,18);
for(let i=0;i<8;i++)for(const s of [-1,1])lay('drain-'+(s<0?'n':'s')+i,'land-street-drain-rise',86.4+i*5.7+s*.309*2.66,55.22-i*1.852+s*.951*2.66,G+.14+i*.324,18);
k.prop('street-spoons','act3-spoons',[108.4,54.2],{face:[104,58]}).prop('street-tags','act3-tag-rack',[101.8,49.2],{face:[101,60]}).prop('street-jars','cave-jar',[104.4,47.2]).prop('street-jars-b','cave-jar',[105.6,46.9],{scale:.8}).prop('street-well','act2-well',[95.6,60.6]).prop('street-cart','act3-load-cart',[97.6,57.4],{yaw:70}).prop('street-lamp','act3-paper-lamp',[100.4,47.8]).prop('street-lamp-b','act3-paper-lamp',[113,49.4]).prop('street-tree','act2-maple',[84.6,69.6]).prop('hill-tree','ginkgo',[90.4,20],{scale:.6});
for(const [i,[x,y,yaw]] of [[82.6,45,90],[93,71.6,0],[92.8,74.8,30]].entries())k.prop('yard-'+i,'act3-yard-wall'+(i%2?'-b':''),[x,y],{yaw});
for(const [id,asset,at,o] of [['yard-jars-a','act2-jars',[107.6,75.6],{yaw:12}],['yard-jars-b','act2-jars',[88.4,41],{yaw:100}],['yard-logs','cut-log',[88.6,72.8],{yaw:4}],['yard-tree-a','act3-maple-red',[95.8,69.6],{scale:.9}],['yard-tree-b','act3-maple-red',[86.4,74.4],{scale:1}],['yard-rack','act2-drying-rack',[92.4,81.2],{yaw:4}],
  ['field-stook-b','land-field-stook',[36.4,71.4],{yaw:70}],['field-stook-c','land-field-stook',[32.4,80.4],{yaw:130}],['field-stook-d','land-field-stook',[36.8,79.6],{yaw:210}],['field-stook-e','land-field-stook',[60.4,69.8],{yaw:10}],['field-stook-f','land-field-stook',[58.4,71],{yaw:80}],['field-stook-g','land-field-stook',[31.4,42.6],{yaw:10}],['field-stook-h','land-field-stook',[33.6,41.6],{yaw:50}],['field-tree','act3-maple-red',[26.4,33.6],{scale:1.25}],['field-cairn','act2-cairn',[29,32.4],{}],['field-man','act3-stone-man',[25.6,36.8],{yaw:20}]])k.prop(id,asset,at,o);
// Outside the shut gate. People have waited here long enough to hang out washing.
k.prop('camp-tent-a','act3-tent',[18.6,57.6],{face:[21,74]}).prop('camp-tent-b','act3-tent-shut',[30.4,58],{face:[30,74]}).prop('camp-fire','watch_fire',[24.4,60.6]).prop('camp-wash','land-wash-line',[24.8,56],{yaw:-6}).prop('camp-table','act3-soban',[21.6,61.4],{yaw:20}).prop('camp-goods','act3-goods-a',[15.4,62],{yaw:40}).prop('camp-goods-b','act3-goods-b',[29.4,62.6],{yaw:-20}).prop('camp-shoe','act2-straw-shoe',[23.2,62],{yaw:40}).prop('camp-tally','act2-tally-one',[33.6,60.2]);
// The ferry bank, and the mill that took the water of the ditch.
k.prop('mill','land-water-mill',[41.6,89.8],{yaw:180}).prop('mill-stone','land-millstone',[34.6,87],{yaw:30}).prop('mill-sacks','act3-goods-b',[45.4,86.6],{yaw:60}).prop('landing-post','act3-cleat',[13.8,85.6]).prop('landing-post-b','act3-stake',[14.4,90.4]).prop('landing-goods','act3-goods-a',[17.6,91],{yaw:-30}).prop('landing-willow','act2-willow-old',[21.6,93.6],{scale:.8}).prop('landing-crane','act3-crane',[13.6,81.6],{yaw:-60}).prop('landing-lamp','act2-lantern-post',[20.6,90.4]);
k.work('landing-boat',[8.6,87.4],-2.45,{hull:['act3-ferry']},{part:'landing-boat',face:[8,60],stand:true});
// Stones set up before there was a town to shut its gate.
k.prop('stones-a','land-dolmen',[38.6,22.6],{yaw:8}).prop('stones-b','land-dolmen',[45,24],{yaw:-24,scale:.72}).prop('stones-c','act2-pond-stone-b',[33.8,22.6],{scale:1.1}).prop('stones-tree','act2-cloud-pine',[42.4,19.6],{yaw:40,scale:.9}).prop('stones-gift','act2-offerings',[38.8,26],{yaw:180});
k.prop('altar-stone','act3-tomb-table',[104,13.2],{face:[104,30]}).prop('altar-stele','act3-stele-scratched',[104,11.4],{face:[104,30]}).prop('altar-post-a','act3-tomb-post',[100.6,12.2]).prop('altar-post-b','act3-tomb-post',[107.4,12.2]).prop('altar-bowls','act3-spoons',[106.4,15.4],{face:[104,30]}).prop('altar-fire','act3-brazier',[101,15.8]);
enclosure(k,'altar-wall',[[98.8,10.6],[109.8,10.6],[110.2,17.6],[98.6,17.8]],{open:[[98.8,15.2,3],[104.4,17.8,3.4]]});
// The garden nobody told the magistrate about: water, one rock, a plum tree, a floor to sit on.
k.prop('garden-hall','act2-pavilion',[106,86.6],{yaw:20,scale:.85}).prop('garden-plum','act3-plum-tree',[122.6,85],{}).prop('garden-lily','act2-lilies',[113,90.4],{pad:false}).prop('garden-lily-b','act2-lilies',[117.6,88.6],{pad:false,yaw:70}).prop('garden-rock','act2-pond-stone-b',[115.4,84.4],{scale:.9}).prop('garden-rock-b','act2-pond-stone-a',[104.6,92.6],{}).prop('garden-rock-c','act2-pond-stone-c',[121.4,92.6],{}).prop('garden-lamp','act3-paper-lamp',[117,83.6]).prop('garden-maple','act3-maple-red',[125.4,91.4],{scale:.9}).prop('garden-iris','act2-irises',[119.8,85.6],{}).prop('garden-books','act3-desk',[111.8,83],{yaw:10});
for(const [i,[x,y,yaw]] of [[128.4,86.4,90]].entries())k.prop('garden-wall-'+i,'act3-long-wall',[x,y],{yaw});
// Behind the rows: whose jars, whose wood, whose well.
k.prop('lane-persimmon','land-winter-persimmon',[113.4,69.6],{scale:1.2}).prop('lane-wood','land-wood-rick',[116.6,71.6],{yaw:4}).prop('lane-jars','act2-jars',[125,70],{yaw:80}).prop('lane-trough','land-trough',[84,74.6],{yaw:60}).prop('lane-anvil','act2-tools',[79.4,68],{yaw:80}).prop('lane-wash','land-wash-line',[108.6,24.6],{yaw:14}).prop('lane-wood-b','land-wood-rick',[84.4,33.8],{yaw:100}).prop('stair-goods','act3-goods-a',[78.6,46.4],{yaw:20});
k.prop('tower-seat','act3-soban',[W-5.4,20.8]).prop('flower-a','act2-asters',[62.2,17.2],{pad:false}).prop('flower-b','act2-asters',[60.4,20.8],{pad:false,scale:.8});

const wood=(id,o)=>k.scatter({id,of:{pine_a:55,pine_b:45},step:3,scale:[.86,1.3],slope:[0,46],wet:[2,99],...o});
wood('grove',{way:[2.4,40],limit:120,density:(x,y)=>x<66&&y<44?.8*smooth(fbm(x*.08,y*.08,3,21),.36,.58)*smooth(y,27,18):x>74&&x<98&&y<34?.5:y>100?.22:0});
k.brush({density:.8,where:(x,y)=>x<68||y<34}).scree({density:.5,where:(x,y)=>x<70||y<32}).bank({density:1.1}).cover({where:(x,y)=>x<70});

k.anchors({start:[20,70.4],'gate-front':[62.4,58],safe:[86,55],'gate-inner':[79,56],exit:[124.6,43],out:'exit','wall-south':[W,70.4,top],'under-cart':[58.8,57.4],'ditch-seat':[53.6,80.6],'wall-foot':[65.6,41.6],
  armour:[90.4,52.6],tower:[W-4.4,20.6],'tower-look':[62,19.6],'trace-dragon':[70.4,56],'trace-spoons':[107.4,55.8],'trace-tags':[101.2,51.6],'trace-grate':[61.6,82.4],'trace-camp':[20.6,62.8],'camp-side':[26,62.4],'trace-mill':[37.4,91],'trace-crane':[16.4,83],'trace-stones':[38.4,26.8],'trace-altar':[104,15.4],'trace-garden':[111,84.8],'stair-foot':[W+2.46,79.4],'stair-top':[W+2.42,69.9,top],'wall-n':[W,40,top],horn:[62.6,48.2,top],deck:[W+3.6,56,G+6]});
k.prop('old-armour','act3-fallen-armour',[91.8,51.2],{yaw:40,state:{flag:'emptied',is:true}});
k.actor('npc-gwakjin','gate-inner',{kind:'npc',role:'officer',look:[60,57]}).actor('soldier-1',[78.4,53.4],{kind:'npc',role:'soldier',look:[60,56]}).actor('soldier-2',[78.4,58.6],{kind:'npc',role:'soldier',look:[60,58]});
k.actor('townsman-1','under-cart',{kind:'npc',role:'resident',look:[46,62]}).actor('townswoman-1','ditch-seat',{kind:'npc',role:'resident',look:[48,70]}).actor('townelder-1','wall-foot',{kind:'npc',role:'resident',look:[56,52]});
k.actor('haulcart-1',[62.6,58],{kind:'minecart',level:14,role:'A1',look:[30,67.4]});
k.actor('road-ghost',[52.6,56.6],{kind:'ghost',level:14,role:'A1',look:[36,66]}).actor('road-human',[48.4,60.4],{kind:'human',level:14,role:'A1',look:[32,66]}).actor('road-crow',[44,52],{kind:'crow',level:14,role:'A1',look:[28,66]}).actor('road-crow-b',[45.4,46.6],{kind:'crow',level:14,role:'A1',look:[30,64]});
k.actor('gate-guard',[64.6,54.2],{kind:'sealGuard',level:14,role:'B1',look:[46,62]}).actor('gate-guard-b',[65,60.4],{kind:'sealGuard',level:14,role:'B1',look:[46,64]});
k.actor('wall-archer',[60.9,50.4,top],{kind:'sealArcher',level:14,role:'B2',look:[52,66]}).actor('wall-archer-b',[W-3,72.4,top],{kind:'sealArcher',level:14,role:'B2',look:[52,72]});
k.actor('ditch-ghost',[56.4,83],{kind:'shade',level:14,role:'C1',look:[48,74]}).actor('ditch-ghost-b',[50.6,83.4],{kind:'ghost',level:14,role:'C1',look:[46,72]}).actor('ditch-lantern',[59.6,80.6],{kind:'lantern',level:14,role:'C1',look:[48,74]});
k.actor('field-shade',[54.4,41.6],{kind:'shade',level:14,role:'C2',look:[42,48]}).actor('field-human',[57.4,45],{kind:'human',level:14,role:'C2',look:[44,50]});
k.actor('haulcart-2',[112.6,48],{kind:'minecart',level:14,role:'D1',look:[96,53]}).actor('market-guard',[105,55.4],{kind:'sealGuard',level:14,role:'D1',look:[92,56]}).actor('market-ghost',[101.6,57],{kind:'ghost',level:14,role:'D1',look:[90,58]});
k.spawn('from-river/0',[27.4,70.8],{kind:'sealGuard',level:14,role:'S1'}).spawn('from-river/1',[30.6,65],{kind:'ghost',level:14,role:'S1'}).spawn('from-river/2',[24.4,66.4],{kind:'sealArcher',level:14,role:'S1'}).spawn('from-river/3',[36,68],{kind:'shade',level:14,role:'S1'});
k.spawn('from-street/0',[117,45.8],{kind:'sealGuard',level:14,role:'S2'}).spawn('from-street/1',[121,46.8],{kind:'sealGuard',level:14,role:'S2'}).spawn('from-street/2',[122.6,41],{kind:'sealArcher',level:14,role:'S2'}).spawn('from-street/3',[115,46.6],{kind:'ghost',level:14,role:'S2'});
k.rest([22,106,-1.4],{name:'읍성 앞 나루터',size:9});
// Stones picked out of the fields went to the side of the road; each house keeps its yard
// behind a fieldstone wall, and what lies between two walls is a lane.
dykes(k,'dyke',[[24.6,65.2,16,'-b'],[34.2,62.6,17,''],[38.2,61.4,17,'-gap'],[47.4,59.2,18,'-b'],[33.2,70.2,16,'-gap'],[48.4,67.2,-62,''],[53.2,76,-46,'-b']]);
dykes(k,'yard-dyke',[[88.6,70.4,0,'-gap'],[82.6,72.2,90,'-b'],[99.4,69.6,90,''],[99.4,73.6,90,'-b'],[101.6,78.4,4,''],[101.6,81.8,90,''],[110.6,74.4,90,'-b'],[110.6,70.4,90,''],
  [86.4,82.6,90,'-b'],[96.4,83.4,90,''],[97.6,41.2,18,''],[86.6,38.6,96,'-b'],[109.8,31.6,98,'']]);
k.walk('start','under-cart','gate-front','gate-inner','safe','armour','exit').walk('start','ditch-seat','trace-grate').walk('start','wall-foot','tower').walk('safe','tower').walk('safe','stair-foot','stair-top','wall-south','deck','wall-n','horn').walk('start','trace-camp').walk('ditch-seat','trace-mill','trace-crane','start').walk('wall-foot','trace-stones','tower').walk('tower','trace-altar').walk('safe','trace-garden');
await k.build();
