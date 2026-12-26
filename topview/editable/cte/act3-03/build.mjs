// 23장 · 사라진 짐. Three steps of a river town: storehouses under the wall, a
// yard of carts, a quay. The river takes the south and the fog comes off it.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,fbm}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const TOP=8,YARD=4.4,QUAY=1.2;
const k=chapter({stage:23,title:'사라진 짐',size:[138,112],play:[8,12,130,104],campaign:{behaviors:{
  'store-shade':wait(15,'hunt','store'),'store-ghost':wait(15,'hunt','store'),'store-human':wait(15,'hunt','store'),
  'top-archer':keep('banner-top',26),'top-archer-b':keep('banner-top',26),'top-guard':keep('banner-top',12),
  'quay-drowned':wait(13,'hunt','quay'),'quay-drowned-b':wait(13,'hunt','quay'),'quay-drowned-c':wait(13,'hunt','quay-east'),'quay-ghost':wait(14,'hunt','quay'),
  'gate-guard':keep('banner-gate',13),'gate-guard-b':keep('banner-gate',13),'gate-archer':keep('banner-gate',22)}}});

k.mass([[0,0,13],[40,0,14],[90,0,15],[138,0,15],[0,24,8.6],[60,22,TOP],[138,22,11],[0,48,5.6],[60,46,YARD],[138,48,8],[0,66,3],[60,66,QUAY],[138,66,3.4],[0,84,-1.4],[60,84,-1.8],[138,84,-1.2],[0,112,-2.6],[138,112,-2.6]]);
k.grain({relief:2,swell:.9,rib:.8,bed:.4});
k.shelf('top',[50,25,TOP],{shape:[{line:[[27,24.4,7.4],[50,25.4,8],[74,24.4,7]]}],lip:1.5,exact:true});
k.shelf('yard',[58,46,YARD],{shape:[{line:[[25,45.4,6],[44,47,7],[66,46.4,6.6],[92,43.4,7]]}],lip:1.5,exact:true});
k.shelf('quay',[60,67,QUAY],{shape:[{line:[[44,68,6],[70,67,7],[102,68,6.4]]}],lip:1.2,exact:true});
k.shelf('inlet',[114,38,6.2],{shape:[{line:[[114,41,7],[115,26,8]]}],lip:2}).shelf('wall-foot',[42,10.6,TOP+1.2],{shape:[{line:[[12,10.6,3.2],[72,10.6,3.2]]}],lip:2.4,exact:true}).shelf('shed-seat',[34,59,2.4],{r:6.6,lip:2.4});
k.trail('from-store',[[10,44,5.2],[18,45,4.8],[26,46,YARD]],{half:2});
k.trail('ramp-top',[[70,39.6,YARD],[78.6,37,5.4],[82,31,6.8],[78,26,TOP]],{half:2.3,paved:true});
k.trail('stair-top',[[36,41,YARD],[36,36,6.1],[36,31,TOP]],{half:2,shoulder:.8,paved:true});
k.trail('ramp-quay',[[56,51,YARD],[57,56.6,2.8],[58,62.4,QUAY]],{half:2.8,shoulder:.8,paved:true});
k.trail('stair-quay',[[88,51,YARD],[92,56.4,2.8],[95,62,QUAY]],{half:1.8,shoulder:.8,paved:true});
k.trail('to-inlet',[[90,45,YARD],[100,42.6,5.3],[110,40.6,6.2]],{half:2.3,paved:true});
k.trail('inlet-in',[[114,38,6.2],[115,30,6.2],[115,24.6,6.2]],{half:2.4,shoulder:1});
k.pond('river',{shape:[{line:[[-4,99,20],[40,98,22.6],[80,98,22.4],[142,99,22]]}],level:0,depth:1.9,shore:3.2,flow:[.16,.02]});
// The bar in the river, and the gravel that runs out to it.
const {nearest}=form,dry=[[108,72,1.2],[113,77,.7],[111,83,.42],[104,88,.38],[95,90.4,.5]],isle=[[77,91.4,.75],[86,90.4,.95],[92,90.2,.8]];
k.touch((x,y,z)=>{const a=nearest(dry,x,y),b=nearest(isle,x,y),n=(fbm(x*.3,y*.3,3,71)-.5)*1.4,up=(q,h,half,soft)=>lerp(z,Math.max(z,h),1-smooth(q.d+n,half,half+soft));return Math.max(up(a,a.row[2],1.5,2.6),up(b,b.row[2],3.2,4));});
k.paint((x,y,q,m)=>q.wet<.4?m:x>72&&y>84?(fbm(x*.12,y*.12,3,7)>.52?'grass':'dirt'):q.slope<24&&y>17&&y<73&&x>18+fbm(y*.13,2,3,5)*9&&x<100+fbm(y*.13,7,3,5)*12?(fbm(x*.09,y*.09,3,9)>.60&&q.way>2.6?'grass':q.way<2.6||y>58?'path':'dirt'):m);

// Storehouses under the town wall.
for(let i=0;i<9;i++)k.work('wall-'+i,[18+i*6,10.6],TOP+1.2,{part:[i===5?'act3-town-wall-b':'act3-town-wall','static']},{face:[18+i*6,40],part:'town-wall'});
k.prop('store-a','act3-storehouse',[33,20.6],{face:[33,40]}).prop('store-b','act3-storehouse',[48.6,20.2],{face:[48.6,40]}).prop('store-c','act3-storehouse',[64.4,20.8],{face:[64,40]});
k.prop('shop','act3-shop',[25,44],{face:[30,50]}).prop('watch','act3-watch-room',[92.6,41],{face:[86,52]}).prop('shed','act3-workshop',[34,58.4],{face:[34,74]}).prop('quay-shop','act3-shop',[79,64],{face:[79,78]});
k.prop('hoist','cave-hoist',[70.6,70.2],{yaw:0}).prop('boat-keel','act3-ferry',[46,69.6],{yaw:78,scale:.8}).prop('nets','act2-drying-rack',[36,69],{yaw:8});
k.work('boat-a',[59,79.6],-.42,{hull:['act3-ferry','static']},{face:[50,80],stand:true}).work('ferry',[75,82.6],-.42,{hull:['act3-ferry','static']},{face:[84,84],stand:true});
const goods=[[41,48.6,8],[44.4,47,70],[50,41.4,-12],[74,48.6,24],[79.4,47,80],[62.6,71,10],[66,68.4,40],[53,70.6,-8],[83.4,70.8,12],[100.6,69.4,60],[40,24.6,4],[56.6,25.2,20],[71.6,22,-14]];
goods.forEach(([x,y,yaw],i)=>k.prop('goods-'+i,i%3===1?'act3-goods-b':'act3-goods-a',[x,y],{yaw}));
k.prop('cart-a','act3-load-cart',[60.6,43.4],{yaw:70}).prop('cart-b','act3-fallen-cart',[66,48.4],{yaw:-28}).prop('cart-c','act3-load-cart',[106,45],{yaw:-60}).prop('tags','act3-tag-rack',[84,41.4],{face:[80,50]});
k.prop('linen','act3-goods-b',[72.6,65.8],{yaw:-16}).prop('spoons','act3-spoons',[74.4,65],{face:[72,70]}).prop('bowls','act3-soban',[31,66.6]);
// Cut stone holds the three levels apart, except where it has given way.
const bank=(id,x,y,z,yaw=0,asset='act3-revet')=>k.work(id,[x,y],z,{stone:[asset]},{face:[x+Math.sin(yaw)*20,y+Math.cos(yaw)*20],floor:true,part:'bank'});
for(const [i,x] of [45,51,57,63].entries())bank('bank-top-'+i,x,32.7,TOP-3.6,0);
for(const [i,x] of [29,35,41,47,66,72,78].entries())bank('bank-yard-'+i,x,x<50?53.4:52.6,YARD-3.6,0);
for(let i=0;i<9;i++)bank('wharf-'+i,46+i*6,74.4,QUAY-1.9,0,'act3-revet-low');
for(const [i,[x,y,yaw]] of [[57,65,0],[63,65,0],[69,65.2,0],[57,69.1,0],[63,69.1,0],[87,66,0],[93,66.4,0],[46,46,0],[52,45.6,0],[58,45.8,0],[64,45.4,0],[70,45.8,0]].entries())k.work('flags-'+i,[x,y],y>55?QUAY:YARD,{stone:['act3-paving']},{face:[x,y+20],part:'flags'});
// The old army's poles. While one stands, what lies round it gets up again.
k.prop('banner-yard','act3-banner',[52.6,48],{face:[30,50]}).prop('banner-top','act3-banner',[57,29.4],{face:[52,46]}).prop('banner-gate','act3-banner',[108,37],{face:[96,46]});
for(const [i,[x,y,yaw,flag]] of [[49.6,45.6,20,'risen-yard'],[55.4,50.2,-40,'risen-yard'],[54,28,70,'risen-top'],[60.4,30,10,'risen-top'],[105,39.6,30,'risen-gate'],[110.6,43.4,-60,'risen-gate']].entries())k.prop('husk-'+i,'act3-fallen-armour',[x,y],{yaw,state:{flag,is:false}});
k.prop('lamp-a','act3-paper-lamp',[30.4,41.6]).prop('lamp-b','act3-paper-lamp',[54,53.6]).prop('lamp-c','act2-lantern-post',[61.6,64]).prop('lamp-d','act2-lantern-post',[98,65]).prop('lamp-e','act3-paper-lamp',[111.6,34.6]).prop('lamp-f','act3-paper-lamp',[40.6,29.6]).prop('lamp-g','act2-lantern-post',[86,73]);
// The old intake: an arch in the foot of the hill.
k.bluff([[103,28],[110.4,27.6]],{lift:6.5,reach:7,soft:1.2,wander:.5}).bluff([[119.6,27.6],[131,30]],{lift:6.5,reach:7,soft:1.2,wander:.5});
k.prop('intake','act2-stone-gate',[115,25.8],{face:[115,40],scale:.62});
k.prop('bar-crane-a','act3-crane',[86,90.6],{face:[70,96],state:{flag:'flown',is:false}}).prop('bar-crane-b','act3-crane',[88.2,89.2],{face:[80,80],state:{flag:'flown',is:false}}).prop('bar-crane-c','act3-crane',[83.4,89.2],{face:[90,100],state:{flag:'flown',is:false}});

// Behind the wall the town goes on; its lamps are the only ones over the fog.
for(const [i,[x,y,z,yaw]] of [[14,-9,13.2,0],[46,-10,14,0],[78,-10,14.6,0],[-8,24,8.4,90]].entries())k.work('city-'+i,[x,y],z,{part:[i%2?'act3-quarter-b':'act3-quarter-a']},{face:yaw?[x+20,y]:[x,y+20],part:'city'});
k.scatter({id:'willow',of:{'act2-willow-old':100},step:15,scale:[.8,1.1],slope:[0,26],way:[4,40],limit:5,density:(x,y)=>x>108&&y>52&&y<72||x<20&&y>54&&y<74?.8:0});
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:3.4,scale:[.9,1.4],slope:[0,46],way:[4,60],limit:46,density:(x,y)=>x>86&&y<22||y<8||x>124&&y<62?.6:0});
k.brush({density:.55,where:(x,y)=>x>74&&y>84||x>100&&y<34||x<22&&y>52||x>108&&y>50});

k.anchors({start:[12,44.6],yard:[50,46],'banner-yard':[52.6,46.4],'banner-top':[57,28],'banner-gate':[108,39],quay:[66,65.4],parcels:[72,68],store:[45,27.6],inlet:[114.6,34],exit:[115,29],out:'exit',bar:[88,87.4],'over-river':[60,63.4],
  'trace-tags':[83.4,43.4],'trace-bowls':[32,68],'trace-net':[37,66.8],'trace-keel':[48.4,70]});
k.actor('porter-1',[45,25.6,TOP],{role:'NPC',look:[45,40]});
k.actor('haulcart-1',[49.4,29,TOP],{kind:'minecart',level:15,role:'A1',look:[45,25]}).actor('store-shade',[40,28.6,TOP],{kind:'shade',level:15,role:'A2',look:[45,26]}).actor('store-ghost',[52.4,26.6,TOP],{kind:'ghost',level:15,role:'A2',look:[45,26]}).actor('store-human',[37,26,TOP],{kind:'human',level:15,role:'A2',look:[45,27]});
k.actor('yard-guard',[47.4,44.6],{kind:'sealGuard',level:15,role:'A1',look:[24,45]}).actor('yard-guard-b',[48,49],{kind:'sealGuard',level:15,role:'A1',look:[24,46]}).actor('yard-human',[58,46],{kind:'human',level:15,role:'A1',look:[30,46]}).actor('haulcart-2',[72,43.6],{kind:'minecart',level:15,role:'A2',look:[40,46]});
k.actor('top-archer',[60.6,27.6,TOP],{kind:'sealArcher',level:15,role:'B1',look:[50,46]}).actor('top-archer-b',[70,27.6,TOP],{kind:'sealArcher',level:15,role:'B1',look:[60,46]}).actor('top-guard',[63.4,29.6,TOP],{kind:'sealGuard',level:15,role:'B1',look:[56,40]});
k.actor('quay-drowned',[56,70.4],{kind:'drowned',level:15,role:'B2',look:[58,60]}).actor('quay-drowned-b',[68,72],{kind:'drowned',level:15,role:'B2',look:[60,60]}).actor('quay-drowned-c',[98,69],{kind:'drowned',level:15,role:'B2',look:[92,58]}).actor('quay-ghost',[77,68],{kind:'ghost',level:15,role:'B2',look:[62,62]});
k.actor('gate-guard',[104,42.6],{kind:'sealGuard',level:15,role:'C1',look:[90,46]}).actor('gate-guard-b',[106.6,41.2],{kind:'sealGuard',level:15,role:'C1',look:[90,46]}).actor('gate-archer',[113,42.4],{kind:'sealArcher',level:15,role:'C1',look:[92,46]});
k.spawn('rise-yard/0',[49.6,45.6],{kind:'sealGuard',level:15,role:'S1'}).spawn('rise-yard/1',[55.4,50.2],{kind:'sealGuard',level:15,role:'S1'}).spawn('rise-yard-again/0',[50.6,49.4],{kind:'sealGuard',level:15,role:'S1'}).spawn('rise-yard-again/1',[55,44.8],{kind:'sealArcher',level:15,role:'S1'});
k.spawn('rise-top/0',[54,28],{kind:'sealGuard',level:15,role:'S2'}).spawn('rise-top/1',[60.4,30],{kind:'sealArcher',level:15,role:'S2'});
k.spawn('rise-gate/0',[105,39.6],{kind:'sealGuard',level:15,role:'S3'}).spawn('rise-gate/1',[110.6,43.4],{kind:'sealGuard',level:15,role:'S3'}).spawn('rise-gate/2',[113.4,37],{kind:'sealArcher',level:15,role:'S3'});
k.spawn('from-water/0',[82,71],{kind:'drowned',level:15,role:'S4'}).spawn('from-water/1',[50.6,68],{kind:'drowned',level:15,role:'S4'}).spawn('from-water/2',[74,70],{kind:'drowned',level:15,role:'S4'});
k.rest([64,6.4,9.2],{name:'하역장 위 창고 처마',size:7});
k.walk('start','yard','quay','parcels').walk('yard','store','banner-top').walk('quay','bar').walk('yard','banner-gate','inlet','out');
await k.build();
