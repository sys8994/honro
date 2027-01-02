// 21장 · 성문 아래. One straight slope runs from the river to a gate in a stone
// wall. The wall goes north to south, so that both its sides are always seen.
// The town was made by its water: a brook comes down between the yards, goes out through
// a hole under the wall, fills the ditch at the wall's foot, turns the mill, and is let into
// the river by the landing. People live along it on both sides of the wall, and the wall
// itself climbs from the brook to bare granite.
import {chapter,form} from '../act2-kit/kit.mjs';
import {terrace} from '../landform/landform.mjs';
import {enclosure} from '../landform/places.mjs';
import {rampart,wallrun} from '../landform/town.mjs';
import {street,face} from '../landform/street.mjs';
import {FIELDS} from '../../../src/rebirth/act3/fields.mjs';
const {smooth,lerp,fbm}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const inside=(p,x,y)=>p.reduce((a,[x0,y0],i)=>{const [x1,y1]=p[(i+1)%p.length];return (y0>y)!==(y1>y)&&x<x0+(y-y0)/(y1-y0)*(x1-x0)?!a:a;},false);
const G=5,W=72,top=G+4.8; // street level, the line of the wall, its walk
const k=chapter({stage:21,title:'성문 아래',size:[142,120],play:[12,10,130,103],campaign:{behaviors:{
  'gate-guard':keep('gate-front',9),'gate-guard-b':keep('gate-front',9),
  'wall-archer':keep('horn',9),'wall-archer-b':keep('wall-south',9),
  'ditch-ghost':wait(13,'hunt','ditch'),'ditch-ghost-b':wait(13,'hunt','ditch'),'ditch-lantern':wait(13,'hunt','ditch'),
  'haulcart-2':wait(17,'hunt','market'),'market-guard':wait(15,'hunt','market'),'market-ghost':wait(15,'hunt','market')}}});

k.mass([[2,2,2],[2,40,-1],[2,80,-2.6],[2,118,-3],[24,2,7],[26,24,3.4],[24,50,.4],[24,80,-.6],[26,104,-.6],[26,118,-1.2],[46,2,13],[46,20,9],[48,40,4.6],[48,58,2.8],[46,76,1.6],[40,103,1.4],[52,103,2.8],[50,118,3.4],
  [62,8,14],[60,24,9.4],[62,40,5.4],[60,72,3.4],[60,90,2.8],[60,104,3.9],[62,118,4.6],[84,4,13],[84,16,11],[84,32,6.2],[84,56,5],[84,76,5],[86,96,5.1],[90,118,5.6],[104,4,9.6],[108,20,8.4],[110,38,6.8],[110,60,5.8],[110,84,5.8],[112,118,6.4],[140,4,10],[140,20,9.2],[140,40,8.4],[140,80,7],[140,118,8]]);
k.pond('river',{shape:[{line:[[3,-3,5.4],[4,30,6.2],[2.4,60,7],[5,90,7.2],[2,114,7]]},{line:[[8,71.2,3.4],[11.8,71.4,2.5],[14.2,72.4,1.4]]},{line:[[8,48.6,3],[11,47.6,1.9]]},{line:[[7,37.4,3.4],[10.8,36,2],[12.4,35.6,1]]}],level:-2.5,depth:1.7,shore:5,flow:[.01,.12]});
// One brook, from behind the town to the river. Two rows of a level are a pool; between levels it falls over stones.
k.beck('brook',[[148,65,5.9,1.5,2],[131,71,5.9,1.5,1.8],[128,72.6,5.3,1.4,1.5],[119,76,5.3,1.4,1.4],[117,76.6,4.85,1.4,1.3],[107,77.7,4.85,1.3,1.2],[104.6,77.9,4.5,1.3,1.2],[95.4,78.8,4.5,1.4,1.3],[93.4,79.4,4,1.4,1.4],[89.4,82,4,1.4,1.4],[87.4,83.4,2.95,1.6,1.4],[84,86,2.95,1.9,1.6],[78,89.4,2.95,2.1,1.4],[71.6,90.2,2.95,2.1,1.2],[66.6,90.2,2.95,2.1,1.6],
  [64.6,90,2.5,2.8,2],[59.6,89.4,2.5,2.6,2],[57.4,89.8,1.6,1.7,1.8],[51.6,91.8,1.6,1.7,1.8],[49.6,92.8,.3,1.8,1.6],[43.6,95,.3,1.7,1.5],[42,95.6,-.4,1.6,1.4],[34,95.8,-.4,1.6,1.5],[31.6,95.4,-1.5,1.7,1.7],[24,95.8,-1.5,1.9,1.8],[21.6,96,-2.3,1.6,1.2],[12,97.4,-2.4,1.9,1.4],[6,98,-2.5,2.6,2]],{depth:.35,flow:.14});
// The field ditch: it comes from under the terraces, runs over the road where the carts have worn a dip, and goes
// along the foot of the south fields to the cove where people wait for the ferry.
k.beck('field-rill',[[45.8,46.4,3.55,.6,1],[45.6,49.6,3.55,.6,1],[45.1,51.8,1.95,.6,1.1],[44.7,58,1.95,.7,1.1],[44.1,63,1.95,.9,1.8],[43.5,65.8,1.95,.8,1.4],[42.6,68,1.1,.7,1.2],[40.2,70.8,1.1,.7,1],[38,72.8,-.05,.9,1],[36,75.4,-.05,.9,1],[32.4,76,-.05,.9,1],[30.6,76,-.35,.8,1],[28.4,75.6,-.35,.8,1],[26.6,75,-.65,.8,1.1],[24.7,74.6,-.65,.9,1.1],[23.2,74.3,-.95,.8,1.1],[18.6,73.9,-.95,.9,1.3],[17,73.6,-2.35,.9,1.2],[14.6,72.8,-2.45,1.2,1.4]],{depth:.27,flow:.16});
// The street water: from a spout under the rock, over the paving, past the old tree and down behind the guard room to the brook.
k.beck('street-rill',[[99.6,38.8,5.85,.7,1],[99.6,42,5.85,.6,1],[99.2,44.2,5.4,.6,1],[98.5,51.6,5.4,.8,1.1],[98,53.4,4.72,.8,1.1],[95.6,56.6,4.72,.9,1.1],[91.6,58.2,4.72,.9,1.2],[86,60.8,4.72,.9,1.2],[83.8,63.2,4.72,.8,1.2],[82.8,69,4.72,.8,1.2],[82.8,76.4,4.72,.9,1.4],[84.2,79.2,4.72,.9,1.3],[85.6,81.4,3.05,.9,1.1],[86.4,83.2,2.95,1,1.2]],{depth:.27,flow:.16});
// The ditch under the wall, dug by hand and long since let go: still water, lilies, willows.
k.pond('moat',{shape:[{line:[[63.2,67.6,1.5],[61.6,72.2,2.3],[62.2,76.6,1.5]]}],level:3.15,depth:.45,shore:.5,flow:[0,.01]});

// The road: a hundred and fifty paces without a bend. Whatever rolls here rolls far.
k.trail('gate-road',[[18,71,-.4],[30,67.4,.5],[42,63.9,1.9],[54,60.4,3.5],[64,57.5,G],[72,56,G],[84,56,G]],{half:2.9,shoulder:2.6,paved:true});
k.trail('main-street',[[84,56,G],[96,52.1,5.68],[108,48.2,6.36],[118,45,6.93],[127,42,7.44]],{half:3.2,shoulder:2,paved:true});
k.trail('fields',[[32,67,.6],[35.6,56,1.7],[42,47,4],[52,42.4,5]],{half:1.5}).trail('under-wall',[[52,42.4,5],[55,46.4,4.4],[54.6,52,3.8],[57,58.6,4]],{half:1.5});
k.trail('hill-path',[[52,42.4,5],[50,33,6.6],[56,25.4,8.6],[64,19.6,top]],{half:1.3,shoulder:1.6});
k.trail('ditch-path',[[44,63,2.2],[49,73,1.9],[56,79.6,2.5],[64.4,83.4,3.6]],{half:1.4}).trail('breach',[[64.4,83.4,3.6],[72,83.6,G+.4],[79,80,G]],{half:1.3,shoulder:1.6});
k.trail('back-lane',[[79,80,G],[87.6,76.4,5],[94.6,67.6,5.3],[96,56,5.4]],{half:1.6}).trail('stair-lane',[[80,54,G],[78,44,G+.2]],{half:1.8});
k.trail('hill-lane',[[80,41,G+.3],[86,31,6.6],[84,22.6,8.6],[77,18,top]],{half:1.3,shoulder:1.6});

// Behind the street the lanes go where the rock and the yards let them.
k.trail('lane-well',[[102,50,5.95],[102.2,45.4,6.1],[101,40.4,6.3],[97.9,36,6.8],[98,30.4,7.8],[97.6,26.6,8.3],[99.4,22.8,8.9],[97.2,20.2,9.6],[93.4,20.9,10]],{half:1.2,shoulder:1.2});
k.trail('lane-rock',[[112.6,46.6,6.5],[112,41,6.9],[113.8,35.4,7.6],[111.6,30,8.2],[112.8,24.6,9.1],[109.6,19.6,10.5],[106.6,16.2,11.4]],{half:1.2,shoulder:1.2});
k.trail('lane-store',[[112.8,24.6,9.1],[115,20.6,9.4],[117.8,19.3,9.4],[123,18.8,9.5],[127.8,21.8,9],[128.4,28.4,8.4],[126,32.2,8],[119.6,33,7.9],[113.8,35.4,7.6]],{half:1.1,shoulder:1.2});
k.trail('lane-yards',[[95.4,65,5.3],[101.6,66.6,5.7],[108.6,68,6.1],[115.6,69,6.4],[123.4,67.8,6.8],[127.6,61,7],[127.6,50,7.2],[126.8,44,7.4]],{half:1.2,shoulder:1.2});
k.trail('lane-brook',[[99.4,84,5.4],[93,84.8,5.2],[88.4,88.4,5],[84.4,93.4,5],[86,99,5.1],[94,99.8,5.2],[103,99.4,5.4],[112,100.2,5.6],[120.4,99.4,5.7],[125.4,95.4,5.6],[124.6,90.4,5.4]],{half:1.1,shoulder:1.2}).trail('brook-ford',[[79,80,G],[81.2,82.2,4.1],[82.8,84.6,2.9],[83.8,88,2.8],[84.3,90.6,3.7],[84.6,93.4,5]],{half:1.3,shoulder:2});
k.trail('postern-way',[[61,43.6,4.7],[65.6,41.4,4.9],[69.4,39.8,G],[75.4,39.8,G],[78.6,42.4,G+.1]],{half:1,shoulder:1.2});
k.bridge('brook-bridge',[97.2,73.9,5.3],[98.2,82.4,5.4],{style:'granite'});
// Outside: the far bank of the brook and its houses, the fishing rock up the river, the hollow under the brow.
k.trail('far-bank',[[18.4,91,-1.5],[19.8,95.8,-2.4],[20.4,98.6,-2.1],[21.8,101.2,-1.1],[29,101,-.1],[38,100.4,.9],[47,99.2,1.7],[55,97.8,2.6],[62.2,97.4,3.3]],{half:1.2,shoulder:1.6}).trail('wash-way',[[46.4,81,1.6],[48.2,86,1.3],[47.6,89.8,.8],[47,93,.3],[46.8,96,1],[47,99.2,1.7]],{half:1.2,shoulder:1.4}).trail('wall-ford',[[62.2,97.4,3.3],[61.4,94.4,2.5],[60.4,89.6,2.2],[60.8,86.6,2.6],[61.8,84.8,3.1],[64.4,83.4,3.6]],{half:1.1,shoulder:1.4});
k.shelf('wall-spring',[62.8,98.6,3.4],{r:2.4,lip:2});
k.trail('river-walk',[[18.4,69.6,-.5],[16.2,65.4,-.6],[13.8,60,-.8],[13.4,54,-1],[13.2,48,-2],[15.6,41.6,-.4],[18.8,35.4,1.3],[19.8,31,2.5],[20.4,27.4,3.6],[25.6,21.6,6],[30.4,20.6,7.6],[34,23,9.2]],{half:1.2,shoulder:1.6}).trail('rock-way',[[20.4,27.4,3.6],[17.4,24.4,5.2],[16.6,20,6.9]],{half:1.1,shoulder:1.4});
k.shelf('rock-seat',[16.4,18,7.2],{half:[2.6,2.2],lip:1.6});
k.trail('hollow-way',[[51.6,24,9.4],[51,19.6,10.4],[48.6,15.8,11]],{half:1.2,shoulder:1.4}).shelf('hollow',[46.4,14.8,11],{half:[5,1.9],lip:1.4});

// Off the road: the ferry bank and its mill under the ditch, the stones older than the town on the field hill,
// the altar for the dead who have nobody, the garden behind the last wall.
k.trail('bank-way',[[49,73,1.9],[46.4,81,1.6],[42,85.4,.9],[37.4,87.6,.5],[33.6,90.6,-.1],[27,90.6,-.9],[18,88,-1.5]],{half:1.3,shoulder:1.8}).trail('river-way',[[18,88,-1.5],[16.6,80,-1.2],[19.4,77,-.8],[20.7,75,-.9],[20.7,73,-.8],[20,71.2,-.45]],{half:1.4,shoulder:1.6});
k.shelf('mill',[42.6,89.4,.9],{half:[3.6,2.6],lip:2.4}).shelf('landing',[16.6,88,-1.5],{half:[4.6,4],lip:2.4}).shelf('camp',[22.8,59.6,.5],{shape:[{line:[[18.6,59.6,4.6],[29.4,58.4,5]]}],lip:4});
k.trail('stones-way',[[42,47,4],[37.6,41.4,5.2],[36.8,33.6,7.2],[38,27.6,9]],{half:1.2,shoulder:1.8}).shelf('stones',[40,23.6,9.8],{half:[7,4.6],lip:4}).trail('stones-shrine',[[30.4,20.8,7.6],[28,23.6,6.6],[27.2,27,5.7],[26.8,30.4,5.3]],{half:1.1,shoulder:1.6}).trail('stones-hill',[[46.6,24.6,9.8],[52,24,9.4],[56,24.4,8.8]],{half:1.2,shoulder:1.6});
k.trail('altar-way',[[92.4,20.8,10],[95.8,17.6,10.6],[99,15.6,11.2]],{half:1.2,shoulder:1.6}).shelf('altar',[104,14.6,11.4],{half:[6,3.8],lip:2.6});
k.trail('garden-way',[[97,70.6,5.2],[97.2,76,5.3],[98.6,81.6,5.4],[102,85.4,5.4]],{half:1.3,shoulder:1.4}).shelf('garden',[114,88,5.4],{half:[13.4,7.6],lip:1.4});
k.pond('garden-pond',{shape:[{line:[[111,89.4,3],[118,89.4,3]]}],level:4.95,depth:.5,shore:2.4,flow:[0,0]});
k.shelf('wall-line',[W,58,G],{shape:[{line:[[W+1.4,29,5],[W+1.4,114,5]]}],lip:2.6});
k.shelf('gate-yard',[84,56,G],{shape:[{line:[[80,56,8],[88,56,8]]}],lip:3});
k.shelf('tree-seat',[27,52,1.4],{r:4,lip:3}).shelf('house-f-seat',[97.6,28.6,8.2],{r:5.4,lip:3}).shelf('hill-tree-seat',[90.4,20,10],{r:3.4,lip:3});
k.shelf('field-shrine-seat',[26.6,33.6,5.3],{r:4.4,lip:3}).shelf('tower-hill',[W-1,18.4,top],{half:[8.4,6.2],lip:2.6}).shelf('bank-shelf',[52,79.4,1.9],{r:4,lip:2});
k.bluff([[34,44],[44,37],[56,33.4],[66,31]],{lift:2.4,reach:4});
// Trodden earth inside the wall; grass only where nobody walks.
const strand=(x,y)=>x<22&&y>28&&y<87&&k.plan.ponds[0].edge(x,y)<1.5+(fbm(x*.4,y*.4,2,31)-.5)*2;
k.paint((x,y,q,m)=>strand(x,y)?'path':k.bare(x,y)>.45+(fbm(x*.3,y*.3,2,9)-.5)*.5&&q.way>.2?'rock':x>W+1&&y>36&&y<92&&x<130&&q.slope<20?(fbm(x*.11,y*.11,3,77)>.70&&q.way>9?'grass':q.way<3.4||fbm(x*.16+4,y*.16,3,79)>.46?'path':'dirt'):FIELDS.some(f=>f.kind==='stubble'&&inside(f.poly,x,y))?'dirt':m);

// The granite the town leans on. It comes up under the wall, in the lanes, and stands out into the river.
k.dome({at:[15,18.6],r:[9,8],yaw:20,rise:4.4,sheets:3,seed:61,lean:[-.1,-.06]}).dome({at:[46,8],r:[13,6],yaw:4,rise:6,sheets:3,seed:62}).dome({at:[62,29],r:[7,9],yaw:12,rise:2.2,sheets:3,seed:63}).dome({at:[74,4],r:[13,9],yaw:-8,rise:4,sheets:4,seed:64})
 .dome({at:[104,22.6],r:[6.4,3.6],yaw:-10,rise:2.6,sheets:2,seed:65}).shelf('ruin-yard-seat',[119,14.4,9.5],{shape:[{line:[[115.4,14.4,2.6],[122.8,14.4,2.8]]}],lip:1.4}).dome({at:[122,2.6],r:[15,7],yaw:6,rise:5.4,sheets:3,seed:66}).dome({at:[82.4,37.4],r:[3.4,4.6],yaw:30,rise:1.7,sheets:2,seed:67,keep:.2}).dome({at:[56,31],r:[4,4],rise:1.6,sheets:2,seed:68});
k.erode({where:(x,y)=>x<70&&y<34||y<12?1:0,deep:2.6,force:.9,spread:1});

// The street itself is one plane, gutter to gutter.
k.touch((x,y,z,q)=>{const a=((x-86.4)*.951-(y-55.22)*.309)/5.99,s=Math.abs((x-86.4)*.309+(y-55.22)*.951),w=smooth(a,-.6,-.2)*(1-smooth(a,7.3,7.8))*(1-smooth(s,3.2,4))*smooth(q.wet,.2,1.5);return w>0?lerp(z,G+.10+a*.324,w):z;});
// The river takes its bank away and leaves gravel: a strand, not a kerb.
k.touch((x,y,z)=>{if(x>22||y<29||y>83)return z;const d=k.plan.ponds[0].edge(x,y);return d<=0||d>3.6?z:Math.min(z,-2.4+d*.3+Math.max(0,d-2.2)**2*.55);});
// Where the way to the ferry goes through the ditch, its banks are trodden down.
k.touch((x,y,z)=>{const w=(1-smooth(Math.abs(x-20.7),.9,1.5))*smooth(y,70.8,71.6)*(1-smooth(y,76.6,77.4));return w>0?lerp(z,y<73.9?lerp(-.5,-1.2,smooth(y,71.4,73.7)):lerp(-1.2,-.78,smooth(y,74.2,76.4)),w):z;});
// Under the wall the slope was made into fields a strip at a time, wherever the ground let a wall stand.
const off=(x,y,c)=>smooth(c.way,.1,1.6)*smooth(Math.hypot(x-57.6,y-56),3.4,5);
terrace(k,'field-a',[[30,38.8],[34,38],[38,37.2],[42,36.4],[46,36.4]],{top:5.3,back:3.6,where:off});
terrace(k,'field-b',[[22,46],[26,46],[30,46]],{top:3.5,tall:2.4,back:4.2,where:off});
terrace(k,'field-c',[[34,45.2],[38,44.4]],{top:3.5,back:4.2,front:3.4,steps:[0],where:off});
terrace(k,'field-d',[[24,74],[28,74],[32,73.2],[36,73.2]],{top:1.3,back:3.4,steps:[3],where:off});
terrace(k,'field-e',[[22,85.2],[26,84.4],[30,84.4],[34,83.6],[38,83.6]],{top:.7,back:5.4,miss:[3],where:off});


// The wall. Field side west, street side east; its walk is one level all along.
const west=y=>({face:[W-20,y]}),wall=(id,y,asset='act3-town-wall',z=G)=>k.work(id,[W,y],z,{wall:[asset]},{...west(y),floor:true,part:'town-wall'});
k.work('gate',[W,56],G,{gate:['act3-town-gate']},{...west(56),floor:true,part:'town-wall'}).work('horn',[W,56],G,{ring:['act3-barbican']},{...west(56),floor:true,part:'town-wall'});
for(const [i,y] of [45.8,39.8,33.8,27.8].entries())wall('wall-n'+i,y,['act3-town-wall-plain','act3-wall-postern','act3-town-wall-b','act3-town-wall'][i]);
for(const [i,y] of [66.2,72.2,78.2].entries())wall('wall-s'+i,y,['act3-town-wall-b','act3-town-wall-plain','act3-town-wall'][i]);
wall('wall-broken',84.2,'act3-town-wall-broken');wall('culvert',90.2,'act3-wall-culvert');for(const [i,y] of [96.2,102.2,108.2,114.2].entries())wall('wall-e'+i,y,i%2?'act3-town-wall':'act3-town-wall-b');
// Past the tower the wall goes on up the rock, one walk from the steps at its foot to where it meets the crest.
const upper=rampart(k,'wall-up',[[74.4,17.4],[74.4,12.8],[74.1,7.6],[73.8,2.4]],{sink:1.1,at:[[74.4,15.1,'act3-town-wall-plain']]});
k.lay(k=>{const w=upper[0],out=2.55,along=-1.9,x=w.x+w.ux*along-w.uy*out,y=w.y+w.uy*along+w.ux*out;k.prop('wall-up-steps','act3-wall-stair',[x,y],{yaw:w.yaw+180,pad:false,airborne:true,floor:true,z:+w.z.toFixed(2),part:'town-wall'});});
k.work('bastion',[W,72.2],G,{stone:['act3-bastion']},{...west(72.2),floor:true,part:'town-wall'}).work('hollow-tower',[W-4.3,33.8],G,{tower:['act3-hollow-tower']},{...west(33.8),floor:true,part:'town-wall'});
k.work('stair-n',[W+2.42,31.8],G,{stair:['act3-wall-stair']},{...west(38.6),floor:true,part:'town-wall'}).work('stair-s',[W+2.42,73.6],G,{stair:['act3-wall-stair']},{...west(73.6),floor:true,part:'town-wall'});
k.prop('tower','act2-pavilion',[W-2.4,17.6],{face:[40,30]});

// What people were carrying when the road shut.
k.prop('threshold-cart','act3-fallen-cart',[57.6,56],{yaw:64}).prop('goods-road','act3-goods-a',[52.4,57.6],{yaw:30}).prop('goods-road-b','act3-goods-b',[47.6,66],{yaw:110}).prop('bar-a','act3-barricade',[66,52.4],{face:[50,56]}).prop('bar-b','act3-barricade',[65.6,62],{face:[50,64]});
k.prop('gate-fire','act3-brazier',[78.4,51.4]).prop('gate-fire-b','act3-brazier',[78.4,60.8]).prop('gate-spears','act3-spear-rack',[77.4,64],{face:[88,64]});
k.prop('road-tree','act2-thick-tree',[27,52],{yaw:30}).prop('road-cairn','seonang-cairn',[23.8,53.4],{}).prop('road-sotdae','act3-sotdae-a',[19.4,65.2],{}).prop('road-sotdae-b','act3-sotdae-b',[20.8,64.2],{yaw:20}).prop('road-post','jangseung-watch',[22.6,67],{face:[14,72]}).prop('road-post-b','jangseung-worn',[25.4,70.8],{face:[15,72],pad:.9});
// The street inside runs straight uphill between two rows built eave to eave; the
// yards behind them are shut by walls, and past the walls the town goes on.
const lay=(id,asset,x,y,z,yaw=0,o={})=>k.work(id,[x,y],z,{part:[asset]},{...o,face:[x+Math.sin(yaw/57.3)*20,y+Math.cos(yaw/57.3)*20],part:id.split('-')[0]});
const wide={'tile-house':[7.8,4.6],'tile-house-b':[9.6,4.8],'tile-house-b-dark':[9.6,4.8],'straw-house':[7.5,4.2],'straw-house-old':[7.5,4.2],'straw-house-b':[5.6,3.9],shop:[5.8,4.2],'step-shop':[7.5,4.2],'board-shed':[5.6,3.8],'fallen-house':[7.8,4.6],'tile-house-dark':[7.8,4.6]};
const house=(id,asset,at,yaw,o={})=>k.prop(id,'act3-'+asset,at,{yaw,...(wide[asset]&&{pad:+(Math.hypot(...wide[asset])/2+.35).toFixed(2)}),...o});
k.shelf('row-a-seat',[91.3,46.5,5.6],{shape:[{line:[[85.4,48.4,3.1],[96.4,45.6,2.4]]}],lip:1.2}).shelf('store-seat',[120.8,26.8,8.2],{shape:[{line:[[117.9,28,3.6],[125.4,29.2,3.4]]}],lip:1.2});
k.prop('street-elm','act2-thick-tree',[94,50.2],{yaw:120,scale:.84,pad:1.6}).prop('stall','act3-lean-to',[91,48.4],{yaw:16,pad:1.8}).prop('stall-goods','act3-goods-b',[87.69,50.31],{yaw:15,pad:.9}).prop('stall-lamp','act3-brazier',[89.6,50.6],{pad:.6});house('row-d','straw-house',[127.4,36.4],12);
house('house-a','tile-house',[91,36.8],24,{pad:4.6});house('house-hill','straw-house-b',[90.2,27.2],-14,{pad:3.6});house('house-b','tile-house-b',[105.2,31.6],4);house('store','storehouse',[121.8,28.7],-8,{pad:3});house('ruin','fallen-house',[119,13.4],-10);
house('row-f','tile-house-dark',[113.6,62.2],192,{pad:4.4});house('house-e','board-shed',[123.5,63.6],170);
k.prop('watch','act3-watch-room',[90.4,66.6],{face:[86,56]});k.prop('house-c','land-straw-hut',[107.6,72.6],{yaw:16,pad:2.4});house('house-d','tile-house-b-dark',[96,93.4],-9);
// The market climbs with the hill. On both its sides the houses have storeys, each a step above the last, and lean over what
// is sold under them; behind them lanes as wide as one laden carrier go round the rock and the yards to poorer roofs.
const {town,climb,lamps,stand,plank,fit}=street(k);
town('north-a','act3-inn',[85.88,47.88,5.36],face(18));town('north-b','act3-three-corner',[92.24,45.66,5.32],face(18));town('north-c','act3-two-front',[97.22,44.35,5.37],face(18));
town('north-d','act3-three-store',[105.06,41.49,6.34],face(18));town('north-e','act3-two-board',[117.94,37.60,7.04],face(18));
town('shade-a','act3-two-front',[110.68,54.89,5.73],face(-162));town('shade-b','act3-three-loft',[116.58,53.11,6.32],face(-162));town('shade-c','act3-two-round',[122.02,51.14,6.47],face(-162));
// Behind, along the lanes.
town('well-hut','act3-low-straw',[96.84,39.68,6.22],face(127),[.8,.95,1]);town('well-top','act3-low-hut',[95.70,23.91,8.20],face(65));town('rock-hut','act3-low-hut',[109.30,26.84,8.29],face(75));
town('yards-a','act3-two-round',[99.24,62.71,5.44],face(-15));town('yards-b','act3-low-row',[104.59,64.05,5.69],face(-12));town('yards-c','act3-two-front',[101.05,69.81,5.67],face(167));town('yards-d','act3-two-round',[115.57,72.09,6.38],face(178));
town('yards-e','act3-low-hut',[115.87,65.97,6.33],face(-1));town('yards-f','act3-two-straw',[128.41,66.66,6.79],face(-123));
town('back-a','act3-two-board',[92.19,60.18,5.00],face(86));town('back-b','act3-low-row',[80.72,75.92,5.05],face(19));town('back-c','act3-low-straw',[87.65,80.04,4.80],face(-151),[.8,.95,1]);
town('brook-a','act3-two-straw',[97.46,87.25,5.40],face(-175));town('brook-b','act3-low-row',[94.08,81.86,5.34],face(13));town('brook-c','act3-low-straw',[122.07,93.92,5.43],face(86));
// Under the wall the hill is steep and the houses on it are small.
town('hill-a','act3-two-round',[78.75,37.40,5.60],face(55));town('hill-b','act3-low-hut',[81.19,34.13,5.98],face(57));town('hill-c','act3-low-straw',[82.83,27.01,7.69],face(107),[.8,.95,1]);
town('hill-d','act3-low-row',[84.15,40.27,5.70],face(-125));town('hill-e','act3-low-hut',[88.34,32.63,6.59],face(-108));town('hill-f','act3-low-hut',[87.35,22.84,8.19],face(-63));
for(const [i,[of,x,y,yaw]] of [['stall-fish',101.8,53.4,198],['stall-cloth',105.6,53.73,198],['jige-row',96.76,56.36,10],['jige-sacks',102.39,58.08,40],['jige-wood',88.2,57.9,200],['jige',99.85,50.43,20],['jige-jars',113.75,65.3,100],
  ['bench',108.41,58.58,200],['jige-wood',86.45,41.6,30],['jige-sacks',99,66.3,0],['jige',110.85,31.6,80],['jige-jars',122.02,47.49,200]].entries())stand('carried-'+i,of,[x,y],yaw);
lamps('lights-gate',[90.4,49.9],[91.2,57.5],8.9);lamps('lights-court',[105.6,44.3],[108.9,52.3],10);lamps('lights-brow',[116.2,41.2],[115.3,50.4],10.7);
climb('north-a');climb('north-a','roof');climb('north-d');climb('north-e');climb('back-a');
// Across the south edge the town goes on: roofs seen from behind, smoke, other people's trees.
house('south-a','straw-house',[83,109],-12);house('south-b','tile-house',[93.6,108],8);house('south-c','straw-house-old',[104.8,110],-20);house('south-d','tile-house-b',[117,108.6],14);
for(const [i,[q,x,y,z,yaw]] of [['a',154,12,10,12],['d',155,42,8.4,14],['b',155,70,7.8,190],['c',153,98,8,8],['c',122,126,6.4,184],['b',89,127,5.6,4]].entries())lay('city-'+i,'act3-quarter-'+q,x,y,z,yaw);
// The paving, as three hundred years of carts, one tree and one ditch have left it: [metres along, off the middle, yaw, size].
for(const [i,[m,off,yaw,w,h]] of [[.2,-.4,21.5,.88,.86],[5.9,.5,14,.86,.72],[18.7,-.3,19.5,1,1],[23.4,.2,17,.96,.94],[33.6,-.55,20.5,.8,.76],[38.8,.3,16.4,.98,1]].entries())lay('flags-'+i,'act3-paving-rise',86.4+m*.951+off*.309,55.22-m*.309+off*.951,G+.17+m*.0541,yaw,{axes:[w,1,h]});
for(const [i,[m,off,yaw]] of [[19,-2.7,18],[24.8,-2.6,17],[20.6,2.7,19],[38.6,-2.7,18],[33,2.5,20]].entries())lay('drain-'+i,'land-street-drain-rise',86.4+m*.951+off*.309,55.22-m*.309+off*.951,G+.12+m*.0541,yaw);
k.lay(k=>[[89.4,56.2,30],[86.6,57.4,-8,1],[92.2,54.6,12,1],[95.4,55,66],[84.2,52.8,40,1],[98.4,52.4,24],[97.4,50.8,70,1],[89.2,53.6,64],[113.2,46.6,30],[111.6,48.4,-14,1],[84,57.8,50],[18.6,73.9,80],[43.9,63.4,70,1],[44.3,65.2,20],[82.7,77.6,10],[83.4,66.4,30,1]].forEach(([x,y,yaw,b],i)=>k.prop('loose-flag-'+i,b?'act2-pond-stone-c':'act2-pond-stone-a',[x,y],{yaw,scale:.8,pad:false,airborne:true,floor:true,z:+(k.ground(x,y)-.06).toFixed(2)})));
k.prop('street-spoons','act3-spoons',[109.53,52.25],{face:[104,58]}).prop('street-tags','act3-tag-rack',[101.2,49.4],{face:[101,60],pad:.4}).prop('street-jars','cave-jar',[104.4,47.2]).prop('street-jars-b','cave-jar',[105.6,46.9],{scale:.8}).prop('street-well','act2-well',[97.19,59.01]).prop('street-cart','act3-load-cart',[105.0,59.3],{yaw:70}).prop('street-lamp','act3-paper-lamp',[100.4,47.8]).prop('street-lamp-b','act3-paper-lamp',[113,49.4]).prop('hill-tree','act2-thick-tree',[89.2,19.6],{yaw:200,scale:.9});

for(const [id,asset,at,o] of [['yard-jars-a','act2-jars',[102.32,73.33],{yaw:12}],['yard-jars-b','act2-jars',[93.8,41.6],{yaw:20}],['yard-logs','cut-log',[91.6,69.4],{yaw:4}],
  ['field-stook-b','land-field-stook',[36.4,71.4],{yaw:70}],['field-stook-c','land-field-stook',[32.4,80.4],{yaw:130}],['field-stook-d','land-field-stook',[36.8,79.6],{yaw:210}],['field-stook-g','land-field-stook',[31.4,42.6],{yaw:10}],['field-stook-h','land-field-stook',[33.6,41.6],{yaw:50}],['field-tree','act3-maple-red',[26.4,33.6],{scale:1.25}],['field-cairn','act2-cairn',[29,32.4],{}],['field-man','act3-stone-man',[25.6,36.8],{yaw:20}]])k.prop(id,asset,at,o);
// Outside the shut gate. People have waited here long enough to hang out washing.
k.prop('camp-tent-a','act3-tent',[19.4,57.4],{face:[21,74]}).prop('camp-tent-b','act3-tent-shut',[30.4,58],{face:[30,74]}).prop('camp-fire','watch_fire',[24.4,60.6]).prop('camp-wash','land-wash-line',[24.8,56],{yaw:-6}).prop('camp-table','act3-soban',[21.6,61.4],{yaw:20}).prop('camp-goods','act3-goods-a',[15.4,62],{yaw:40}).prop('camp-shoe','act2-straw-shoe',[23.2,62],{yaw:40}).prop('camp-tally','act2-tally-one',[33.6,60.2]);
// The ferry bank, and the mill that took the water of the ditch.
k.prop('mill','land-water-mill',[41.6,89.8],{yaw:180}).prop('mill-stone','land-millstone',[34.6,87],{yaw:30}).prop('mill-sacks','act3-goods-b',[45.4,86.6],{yaw:60}).prop('landing-post','act3-cleat',[13.8,85.6]).prop('landing-post-b','act3-stake',[14.4,90.4]).prop('landing-goods','act3-goods-a',[17.6,91],{yaw:-30}).prop('landing-willow','act2-willow-old',[21.6,93.6],{scale:.8}).prop('landing-crane','act3-crane',[13.6,81.6],{yaw:-60}).prop('landing-lamp','act2-lantern-post',[20.6,90.4]);
k.work('landing-boat',[8.6,87.4],-2.45,{hull:['act3-ferry']},{part:'landing-boat',face:[8,60],stand:true});
// Stones set up before there was a town to shut its gate.
k.prop('stones-a','land-dolmen',[38.6,22.6],{yaw:8}).prop('stones-b','land-dolmen',[45,24],{yaw:-24,scale:.72}).prop('stones-c','act2-pond-stone-b',[33.8,22.6],{scale:1.1}).prop('stones-tree','act2-cloud-pine',[42.4,19.6],{yaw:40,scale:.9}).prop('stones-gift','act2-offerings',[38.8,26],{yaw:180});
k.prop('altar-stone','act3-tomb-table',[104,13.2],{face:[104,30]}).prop('altar-stele','act3-stele-scratched',[104,11.4],{face:[104,30]}).prop('altar-post-a','act3-tomb-post',[100.6,12.2]).prop('altar-post-b','act3-tomb-post',[107.4,12.2]).prop('altar-bowls','act3-spoons',[106.4,15.4],{face:[104,30]}).prop('altar-fire','act3-brazier',[101,15.8]);
enclosure(k,'altar-wall',[[98.8,10.6],[109.8,10.6],[110.2,17.6],[98.6,17.8]],{open:[[98.8,15.2,3],[104.4,17.8,3.4]]});
// The garden nobody told the magistrate about: water, one rock, a plum tree, a floor to sit on.
k.prop('garden-hall','act2-pavilion',[106,86.6],{yaw:20,scale:.85}).prop('garden-plum','act3-plum-tree',[122.6,85],{pad:.9}).prop('garden-lily','act2-lilies',[113,90.4],{pad:false}).prop('garden-lily-b','act2-lilies',[117.6,88.6],{pad:false,yaw:70}).prop('garden-rock','act2-pond-stone-b',[115.4,84.4],{scale:.9}).prop('garden-rock-b','act2-pond-stone-a',[104.6,92.6],{}).prop('garden-rock-c','act2-pond-stone-c',[120.95,90.91],{}).prop('garden-lamp','act3-paper-lamp',[117,83.6]).prop('garden-maple','act3-maple-red',[125.4,91.4],{scale:.9}).prop('garden-iris','act2-irises',[119.8,85.6],{}).prop('garden-books','act3-desk',[111.8,83],{yaw:10});
wallrun(k,'garden-wall',[[128.8,80.6],[129,90],[127.4,93.4]],{kind:'long'});wallrun(k,'garden-south',[[124,97],[116,97.4],[108,96.6],[101.4,95]],{kind:'yard'});wallrun(k,'garden-north',[[126,79.4],[118,79.6],[110,80.4],[104,80.9]],{kind:'yard'});
// Behind the rows: whose jars, whose wood, whose well.
k.prop('lane-wood','land-wood-rick',[115.81,69.55],{yaw:4,pad:.9}).prop('lane-trough','land-trough',[80.4,71.6],{yaw:60,pad:.9}).prop('lane-anvil','act2-tools',[79.4,68],{yaw:80}).prop('lane-wood-b','land-wood-rick',[78.52,32.58],{yaw:100}).prop('stair-goods','act3-goods-a',[80.22,48.25],{yaw:20});
house('stable','board-shed',[88.4,73.6],80);k.prop('guard-shed','act3-lean-to',[77.6,28.6],{yaw:90}).prop('postern-rick','land-wood-rick',[78.2,48.6],{yaw:80,scale:.8});
// North of the street: a spring under the rock, the lane that climbs to it, whose yard is whose.
k.prop('spring-well','act2-well',[114.4,27],{scale:.9,pad:1.4}).prop('spring-trough','land-trough',[114.6,29.4],{yaw:30,pad:.9}).prop('spring-pine','act2-cloud-pine',[101.6,28],{scale:.7,pad:.9}).prop('lane-n-lamp','act3-paper-lamp',[100.9,38.4],{pad:.9}).prop('lane-n-lamp-b','act3-paper-lamp',[114.8,42],{pad:.9}).prop('hill-persimmon','land-winter-persimmon',[101.6,35.8],{scale:1.1,pad:.8}).prop('row-lean','act3-lean-to-b',[113.24,40.52],{yaw:14}).prop('b-jars','cave-jar',[108.4,35.6]).prop('hill-sotdae','act3-sotdae-small',[93.4,22],{pad:.7});
wallrun(k,'yard-hill',[[96,30.8],[95.1,28.2],[94.7,26]],{kind:'mud'});wallrun(k,'yard-b-e',[[111.6,38.6],[111.4,33.8]],{kind:'yard'});wallrun(k,'yard-b-s',[[103,37],[105.6,37.6],[110.6,36.8]],{kind:'dyke',gaps:[[106,37.4,2.4]]});
wallrun(k,'yard-ruin',[[112.8,10.4],[113.2,14.2],[114.2,17.2]],{kind:'mud'});wallrun(k,'yard-ruin-b',[[122.4,17.2],[125.2,16.6],[126.4,13]],{kind:'mud'});k.lay(k=>k.prop('yard-ruin-down','act3-mud-wall-fallen',[116.2,17.5],{yaw:-6,pad:false,airborne:true,floor:true,z:k.ground(116.2,17.5)-.1})).prop('ruin-lamp','act3-bowl-tree',[113.8,19],{pad:.7}).prop('ruin-pine','pine_b',[127.6,11.4],{scale:1.1});
// South of it: yards let down to the brook.
wallrun(k,'yard-c',[[111.4,69.6],[112.6,73.4]],{kind:'mud'});wallrun(k,'yard-g',[[125.6,57.4],[125.9,54.4],[125.6,51.6]],{kind:'mud'});wallrun(k,'yard-plot',[[119.6,70.6],[123,70.6],[127,69.6]],{kind:'dyke'});
wallrun(k,'yard-d',[[89.4,88.8],[87.8,93.4],[89.6,97],[98,97.6]],{kind:'low',gaps:[[88.4,91.4,2]]});wallrun(k,'south-yards',[[79.4,99.8],[82,103.4],[90,103],[99,102.8]],{kind:'mud'});wallrun(k,'south-yards-b',[[99,102.8],[108,103.6],[117,103.4],[127,102.2]],{kind:'low'});
k.prop('rock-pine-a','pine_b',[82.8,36.4],{scale:.9}).prop('rock-pine-b','pine_a',[101.2,21.6],{}).prop('rock-pine-c','pine_b',[107.6,22.6],{scale:1.1});
k.prop('brook-willow','act2-willow-old',[78,84],{scale:.9,pad:.9}).prop('brook-line','land-wash-line',[93.65,73.60],{yaw:35,pad:.9}).prop('brook-maple','act3-maple-red',[100.2,73.8],{scale:.8,pad:.9}).prop('brook-lamp','act3-paper-lamp',[96.38,83.45],{pad:.9}).prop('south-jars','act2-jars',[90.4,101.4],{yaw:0});
// The suburb: whoever came late and built outside.
house('sub-inn','straw-house',[52,68.8],10);house('sub-road','straw-house-old',[39.2,56.4],-16);house('sub-mill','straw-house-b',[42.8,77.4],24);house('sub-elder','straw-house-b',[58.4,36.8],14);house('sub-shop','shop',[51.2,53.4],2);
house('far-a','straw-house-old',[33,108.8],8);house('far-b','straw-house',[45,107.8],-10);house('far-c','straw-house-b',[54.6,107.4],16);house('far-d','straw-house',[64.2,106.8],-14);
k.prop('inn-bed','tavern-daybed',[53,73.8],{yaw:10}).prop('inn-bed-b','tavern-daybed',[55.8,73.6],{yaw:-6}).prop('inn-table','act3-soban',[54.2,75.6],{pad:.9}).prop('inn-lamp','act2-lantern-post',[51.2,73],{pad:.9}).prop('road-jars','cave-jar',[43.4,59]).prop('sub-persimmon','land-winter-persimmon',[36,52.6],{scale:1.2}).prop('mill-jars','act2-jars',[37.8,80.6],{yaw:30}).prop('elder-jars','cave-jar',[61.4,38.8]);
wallrun(k,'sub-road-yard',[[36.6,59.8],[40.4,60.7],[43.6,60.2]],{kind:'mud',gaps:[[41.8,60.6,1.8]]});wallrun(k,'sub-mill-yard',[[40.6,72.6],[45.8,73],[47.2,75.8]],{kind:'mud',gaps:[[46.6,74.6,1.4]]});wallrun(k,'elder-yard',[[53.6,38.6],[55.8,41],[61.6,40.4],[62.8,39]],{kind:'mud',gaps:[[58.6,40.8,2]]});
wallrun(k,'far-yards',[[31.4,102.4],[40,102],[44,102.4]],{kind:'mud'});wallrun(k,'far-yards-b',[[44,102.4],[52,101.4],[62.4,101.2]],{kind:'mud',gaps:[[50,101.6,1.8]]});
k.prop('far-jars','act2-jars',[53,99],{yaw:-10,pad:.9});
k.prop('wash-line','land-wash-line',[51.4,87.6],{yaw:-24}).prop('step-a','act2-pond-stone-a',[48.9,92.4],{pad:false,scale:.7}).prop('step-b','act2-pond-stone-c',[45.6,94.8],{pad:false,scale:.7,yaw:40});
k.prop('wall-shrine','dangjip',[64.6,102.4],{pad:2.3,face:[60,88]}).prop('wall-shrine-cairn','seonang-cairn',[62.2,99.4],{}).prop('wall-willow','act2-willow-old',[57.4,95.2],{scale:.9,pad:1.5});
k.prop('moat-willow','act2-willow-old',[59,64.8],{scale:.95,pad:1.5}).prop('moat-willow-b','act2-willow-old',[59,74],{scale:.9,yaw:120,pad:1.2}).prop('moat-lily','act2-lilies',[61.6,72.2],{pad:false,scale:.7}).prop('moat-lily-b','act2-lilies',[62.6,69.6],{pad:false,yaw:80,scale:.6});
// Up the river.
house('east-a','straw-house',[134.4,57],256);house('east-b','tile-house',[134.8,46.6],284);
wallrun(k,'east-yard',[[130.4,63.6],[130.2,58],[130.8,52],[130.4,46]],{kind:'mud',gaps:[[130.3,56,2.4]]});
k.prop('east-persimmon','land-winter-persimmon',[133.4,51.8],{scale:1.2,yaw:70,pad:.8});
k.prop('river-pine-a','pine_b',[33,18.4],{scale:1}).prop('river-pine-b','pine_a',[26.4,18.4],{scale:1.1}).prop('street-logs','cut-log',[111.25,52.25],{yaw:24,pad:.8});
k.prop('street-goods','act3-goods-a',[114.29,50.89],{yaw:20,pad:.8}).prop('spring-maple','act3-maple-red',[117.6,24.2],{scale:.9,pad:.8}).prop('ruin-tools','act2-tools',[121.6,20.8],{yaw:20,pad:.8})
 .prop('e-rack','act2-drying-rack',[105.40,67.00],{yaw:8,pad:.9}).prop('e-jars','cave-jar',[103.08,67.59]).prop('g-goods','act3-goods-a',[121.4,58.6],{yaw:50,pad:.9})
 .prop('shed-rick','land-wood-rick',[49.6,46.4],{yaw:20,pad:.9});
k;
// Where one waits for the boat: a hut with a lamp, a boat drawn up in the cove, stones set across the ditch.
k.prop('ferry-hut','land-straw-hut',[27.5,63],{yaw:-30,pad:2.2}).prop('ferry-lamp','act2-lantern-post',[23.6,65],{pad:.8}).prop('cove-willow','act2-willow-old',[12.9,78.2],{scale:.85,yaw:200,pad:1.2});
k.work('cove-boat',[12.6,71.4],-2.45,{hull:['act3-ferry']},{part:'cove-boat',face:[20,74],stand:true});
k.prop('rock-pine','act2-cloud-pine',[13.4,16.4],{scale:.8,yaw:80}).prop('rock-shoe','act2-straw-shoe',[17.6,17.4],{yaw:30}).prop('rock-basket','cargo_basket',[18.2,18.6]).prop('river-net','act4-net-rack',[17.4,49],{yaw:80}).prop('river-willow-b','act2-willow-old',[19.4,37.4],{scale:.8,yaw:90,pad:.9});
k.work('river-boat',[8.8,46.6],-2.45,{hull:['act3-ferry']},{part:'river-boat',face:[10,60],stand:true});
k.shelter('brow',{line:[[40.6,11.6],[46,11],[52,11.8]],out:3.4,back:4.4,clear:2.9,rise:.7,thick:3.4,rough:.2});
k.prop('hollow-buddhas','act2-small-buddhas-rough',[45.8,13],{face:[45.8,30]}).prop('hollow-gift','act2-offerings',[45.8,14.6],{yaw:180}).prop('hollow-lamp','cave-oil-lamp',[43.4,13.2]);
k.corestones('town-stones',{rows:[[9.8,21,2.1,{long:1.5,yaw:80}],[10.6,31.4,1.3],[9.6,43.6,1.1,{long:1.5,yaw:70}],[10.8,67.6,1.2],[10.6,79,.9],[60.6,31.4,1.7,{long:1.4,yaw:30}],[64.6,25.4,2.1,{long:1.2,yaw:70,split:.14}],[20.6,16.4,1.9,{long:1.3,yaw:10}],[12.6,23.4,1.5],[57.4,14.4,2.2,{long:1.4,yaw:-20}],[100.6,21.6,1.6,{yaw:20}],[108.4,23,1.3],[83.4,35.6,1.4,{yaw:60}],[128.4,14,1.9],[132,8,2.1,{long:1.4,yaw:40}],[28.4,18.6,1.6,{long:1.4,yaw:30}],[32.6,20,1],[126.6,71.2,1],[88.8,81.8,.9],[36.4,97,.8]],box:[34,10,68,34],where:(x,y)=>k.bare(x,y)<.4?.6:.1,count:10,size:[.5,1.4]});
k.prop('tower-seat','act3-soban',[W-5.4,20.8]).prop('flower-a','act2-asters',[62.2,17.2],{pad:false}).prop('flower-b','act2-asters',[60.4,20.8],{pad:false,scale:.8});

const wood=(id,o)=>k.scatter({id,of:{pine_a:34,pine_b:28,'act1-oak-a':13,'act1-oak-b':12,'act1-hornbeam':7,'act1-hornbeam-b':6},step:3,scale:[.86,1.3],slope:[0,46],wet:[2,99],...o});
wood('grove',{way:[2.4,40],limit:120,density:(x,y)=>x<66&&y<44?.95*smooth(fbm(x*.08,y*.08,3,21),.36,.58)*smooth(y,27,18):x>74&&x<98&&y<34?.8:y>100?.5:0});
k.scatter({id:'bamboo',of:{'act4-bamboo-a':40,'act4-bamboo-b':35,'act4-bamboo-c':25},step:2,scale:[.62,.9],slope:[0,40],way:[.5,99],wet:[.8,99],limit:60,density:(x,y)=>y>97.4&&y<108&&x>99&&x<128?.85:y<14&&x>108&&x<128?.6:Math.hypot(x-97,y-18)<4?.5:0});
k.brush({density:.8,where:(x,y)=>x<70||y<34||y>76}).brush({id:'weeds',density:.55,where:(x,y)=>x>76&&y>33&&y<77}).scree({density:.5,where:(x,y)=>x<70||y<32}).bank({density:1.4}).cover({where:(x,y)=>x<70&&Math.hypot(x-20,y-69)>6});

k.prop('ruin-bamboo-b','act4-bamboo-c',[131.6,12.6],{scale:.75,pad:.8}).prop('yard-tree','act2-cloud-pine',[124.2,59.4],{scale:.6,pad:.8,yaw:30}).prop('elder-pine','pine_a',[52.6,35.4],{scale:.9}).prop('shed-tree','pine_b',[49.4,49.8],{scale:.95}).prop('far-pine','pine_b',[23.4,106],{scale:1.2}).prop('south-bow','act4-bamboo-bow-a',[81.4,96.6],{yaw:60,pad:.9}).prop('rill-willow','act2-willow-old',[81,68],{scale:.85,yaw:30,pad:1.1}).prop('spoon-jars','act2-jars',[112.6,58.4],{yaw:16,pad:1.1}).prop('spoon-lamp','act3-paper-lamp',[105.6,57],{pad:.8});
k.anchors({start:[20,70.4],'gate-front':[62.4,58],safe:[86,55],'gate-inner':[79,56],exit:[124.6,43],out:'exit','wall-south':[W,70.4,top],'under-cart':[58.8,57.4],'ditch-seat':[53.6,80.6],'wall-foot':[65.6,41.6],
  armour:[90.4,52.6],tower:[W-4.4,20.6],'tower-look':[62,19.6],'trace-dragon':[70.4,56],'trace-spoons':[107,54.3],'trace-tags':[101.2,51.6],'trace-grate':[61.8,85.4],'trace-camp':[20.6,62.8],'camp-side':[24,62.8],'trace-mill':[37.4,91],'trace-crane':[16.4,83],'trace-stones':[38.4,26.8],'trace-altar':[104,15.4],'trace-garden':[111,84.8],'stair-foot':[W+2.46,79.4],'stair-top':[W+2.42,69.9,top],'wall-n':[W,40,top],'trace-postern':[68.8,39.8],'trace-rock':[16.6,18.6],hollow:[47,15],'far-bank':[47,99.2],'wall-spring':[62.2,97.6],'bamboo-lane':[112,100.2],spring:[112,28.2],'ruin-yard':[119,19],'culvert-in':[76.4,89],'culvert-out':[67.6,89],horn:[62.6,48.2,top],deck:[W+3.6,56,G+6]});
k.prop('old-armour','act3-fallen-armour',[91.8,51.2],{yaw:40,state:{flag:'emptied',is:true}});
k.actor('npc-gwakjin','gate-inner',{kind:'npc',role:'officer',look:[60,57]}).actor('soldier-1',[78.4,53.4],{kind:'npc',role:'soldier',look:[60,56]}).actor('soldier-2',[78.4,58.6],{kind:'npc',role:'soldier',look:[60,58]});
k.actor('townsman-1','under-cart',{kind:'npc',role:'resident',look:[46,62]}).actor('townswoman-1','ditch-seat',{kind:'npc',role:'resident',look:[48,70]}).actor('townelder-1','wall-foot',{kind:'npc',role:'resident',look:[56,52]});
k.actor('haulcart-1',[62.6,58],{kind:'minecart',level:14,role:'A1',look:[30,67.4]});
k.actor('road-ghost',[52.6,56.6],{kind:'ghost',level:14,role:'A1',look:[36,66]}).actor('road-human',[48.4,60.4],{kind:'human',level:14,role:'A1',look:[32,66]}).actor('road-crow',[43,51],{kind:'crow',level:14,role:'A1',look:[28,66]}).actor('road-crow-b',[43.2,46.2],{kind:'crow',level:14,role:'A1',look:[30,64]});
k.actor('gate-guard',[64.6,54.2],{kind:'sealGuard',level:14,role:'B1',look:[46,62]}).actor('gate-guard-b',[65,60.4],{kind:'sealGuard',level:14,role:'B1',look:[46,64]});
k.actor('wall-archer',[60.9,50.4,top],{kind:'sealArcher',level:14,role:'B2',look:[52,66]}).actor('wall-archer-b',[W-3,72.4,top],{kind:'sealArcher',level:14,role:'B2',look:[52,72]});
k.actor('ditch-ghost',[56.4,83],{kind:'shade',level:14,role:'C1',look:[48,74]}).actor('ditch-ghost-b',[50.6,83.4],{kind:'ghost',level:14,role:'C1',look:[46,72]}).actor('ditch-lantern',[59.6,80.6],{kind:'lantern',level:14,role:'C1',look:[48,74]});
k.actor('field-shade',[54.4,41.6],{kind:'shade',level:14,role:'C2',look:[42,48]}).actor('field-human',[57.4,45],{kind:'human',level:14,role:'C2',look:[44,50]});
k.actor('haulcart-2',[112.6,48],{kind:'minecart',level:14,role:'D1',look:[96,53]}).actor('market-guard',[105,55.4],{kind:'sealGuard',level:14,role:'D1',look:[92,56]}).actor('market-ghost',[101.6,57],{kind:'ghost',level:14,role:'D1',look:[90,58]});
k.spawn('from-river/0',[27.4,70.8],{kind:'sealGuard',level:14,role:'S1'}).spawn('from-river/1',[30.6,65],{kind:'ghost',level:14,role:'S1'}).spawn('from-river/2',[24.4,66.4],{kind:'sealArcher',level:14,role:'S1'}).spawn('from-river/3',[36,68],{kind:'shade',level:14,role:'S1'});
k.spawn('from-street/0',[117,45.8],{kind:'sealGuard',level:14,role:'S2'}).spawn('from-street/1',[121,46.8],{kind:'sealGuard',level:14,role:'S2'}).spawn('from-street/2',[122.6,41],{kind:'sealArcher',level:14,role:'S2'}).spawn('from-street/3',[115,46.6],{kind:'ghost',level:14,role:'S2'});
k.rest([22,111.6,-1.2],{name:'읍성 앞 나루터',size:9});
// Stones picked out of the fields went to the side of the road; each house keeps its yard
// behind a fieldstone wall, and what lies between two walls is a lane.
wallrun(k,'road-wall',[[30.8,62.8],[33.4,62],[36.6,59.8]],{kind:'dyke'});wallrun(k,'field-wall',[[31,71.4],[36.4,70.6]],{kind:'dyke'});
k.walk('start','under-cart','gate-front','gate-inner','safe','armour','exit').walk('start','ditch-seat','trace-grate').walk('start','wall-foot','tower').walk('safe','tower').walk('safe','stair-foot','stair-top','wall-south','deck','wall-n','horn').walk('start','trace-camp').walk('ditch-seat','trace-mill','trace-crane','start').walk('wall-foot','trace-stones','tower').walk('tower','trace-altar').walk('safe','trace-garden');
k.walk('start','trace-rock','trace-stones').walk('trace-stones','hollow').walk('wall-foot','trace-postern','gate-inner').walk('trace-crane','far-bank','wall-spring','trace-grate').walk('safe','spring','ruin-yard','exit').walk('safe','bamboo-lane','trace-garden').walk('culvert-in','culvert-out');
k.plan.pads.sort((a,b)=>a.r-b.r); // a tree's footing never spoils the seat of a house
await k.build();
