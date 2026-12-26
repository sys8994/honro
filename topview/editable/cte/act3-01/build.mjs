// 21장 · 성문 아래. One straight slope runs from the river to a gate in a stone
// wall. The wall goes north to south, so that both its sides are always seen.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,fbm}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const G=5,W=72,top=G+4.8; // street level, the line of the wall, its walk
const k=chapter({stage:21,title:'성문 아래',size:[142,112],play:[12,10,130,98],campaign:{behaviors:{
  'gate-guard':keep('gate-front',9),'gate-guard-b':keep('gate-front',9),
  'wall-archer':keep('wall-south',9),'wall-archer-b':keep('wall-south',9),
  'ditch-ghost':wait(13,'hunt','ditch'),'ditch-ghost-b':wait(13,'hunt','ditch'),'ditch-lantern':wait(13,'hunt','ditch'),
  'haulcart-2':wait(17,'hunt','market'),'market-guard':wait(15,'hunt','market'),'market-ghost':wait(15,'hunt','market')}}});

k.mass([[2,2,2],[2,40,-1],[2,80,-2.6],[2,110,-3],[24,2,7],[26,24,3.4],[24,50,.4],[24,80,-.6],[26,108,-1.6],[46,2,13],[46,20,9],[48,40,4.6],[48,58,2.8],[46,76,1.6],[50,96,1.2],[50,110,1],
  [62,8,14],[60,24,9.4],[62,40,5.4],[60,72,3.4],[60,90,2.8],[60,110,3],[84,4,15],[84,16,11],[84,32,6.2],[84,56,5],[84,76,5],[86,96,5.2],[90,110,5.4],[110,4,15],[110,20,10],[110,38,7],[110,60,5.8],[110,84,5.8],[112,110,6],[140,4,18],[140,40,9.4],[140,80,7.6],[140,110,8]]);
k.pond('river',{shape:[{line:[[3,-3,5.4],[4,30,6.2],[2.4,60,7],[5,90,7.2],[2,114,7]]}],level:-2.5,depth:1.7,shore:5,flow:[.01,.12]});
k.stream('ditch',[[62,86,1.7,1.7,1.6,.7],[54,92,1.1,1.8,2,.7],[40,96,-.4,2,2,.7],[22,97,-2.4,2.2,2,.7],[8,98,-4.2,2.6,2,.8]]);

// The road: a hundred and fifty paces without a bend. Whatever rolls here rolls far.
k.trail('gate-road',[[18,71,-.4],[30,67.4,.5],[42,63.9,1.9],[54,60.4,3.5],[64,57.5,G],[72,56,G],[84,56,G]],{half:2.9,shoulder:2.6,paved:true});
k.trail('main-street',[[84,56,G],[96,53.4,5.4],[108,49.6,6.2],[118,45.4,6.9],[127,42,7.4]],{half:2.8,shoulder:2,paved:true});
k.trail('fields',[[32,67,.6],[34,56,1.6],[42,47,4],[52,42.4,5]],{half:1.5}).trail('under-wall',[[52,42.4,5],[60,44,5],[65,49,G]],{half:1.5});
k.trail('hill-path',[[52,42.4,5],[50,33,6.6],[56,25.4,8.6],[64,19.6,top]],{half:1.3,shoulder:1.6});
k.trail('ditch-path',[[44,63,2.2],[49,73,1.9],[56,79.6,2.5],[64.4,81.4,3.6]],{half:1.4}).trail('breach',[[64.4,81.4,3.6],[72,81.6,G+.4],[79,80,G]],{half:1.3,shoulder:1.6});
k.trail('back-lane',[[79,80,G],[88,77,5],[95,67,5.3],[96,56,5.4]],{half:1.6}).trail('stair-lane',[[80,54,G],[78,44,G+.2]],{half:1.8});
k.trail('hill-lane',[[80,40,G+.3],[86,31,6.6],[84,22.6,8.6],[77,18,top]],{half:1.3,shoulder:1.6});

k.shelf('wall-line',[W,58,G],{shape:[{line:[[W+1.4,31,5],[W+1.4,95,5]]}],lip:2.6});
k.shelf('gate-yard',[84,56,G],{shape:[{line:[[80,56,8],[88,56,8]]}],lip:3});
k.shelf('tree-seat',[27,52,1.4],{r:4,lip:3}).shelf('house-f-seat',[97.6,28.6,8.2],{r:5.4,lip:3}).shelf('hill-tree-seat',[90.4,20,10],{r:3.4,lip:3});
k.shelf('market',[104,58,5.7],{r:7.4,lip:3}).shelf('tower-hill',[W-1,18.4,top],{half:[8.4,6.2],lip:2.6}).shelf('bank-shelf',[52,79.4,1.9],{r:4,lip:2});
k.bluff([[34,44],[44,37],[56,33.4],[66,31]],{lift:2.4,reach:4});
// Trodden earth inside the wall; grass only where nobody walks.
k.paint((x,y,q,m)=>x>W+1&&y>36&&y<92&&x<130&&q.slope<20?(fbm(x*.11,y*.11,3,77)>.60&&q.way>3?'grass':q.way<2.6?'path':'dirt'):m);
k.crag('field-rock',[40.6,55.4],[2.6,2.2,2.6],{kind:'shelf'}).crag('road-rock',[50.6,51.4],[2.8,2.4,3.2],{kind:'shelf',yaw:24}).crag('ditch-rock',[45,81],[2.4,2,2.6],{kind:'shelf'});

// The wall. Field side west, street side east; its walk is one level all along.
const west=y=>({face:[W-20,y]}),wall=(id,y,asset='act3-town-wall',z=G)=>k.work(id,[W,y],z,{wall:[asset]},{...west(y),floor:true,part:'town-wall'});
k.work('gate',[W,56],G,{gate:['act3-town-gate']},{...west(56),floor:true,part:'town-wall'});
for(const [i,y] of [47.8,41.8,35.8,29.8,23.8].entries())wall('wall-n'+i,y,i%2?'act3-town-wall-b':'act3-town-wall');
for(const [i,y] of [64.2,70.2,76.2].entries())wall('wall-s'+i,y,i%2?'act3-town-wall-b':'act3-town-wall');
wall('wall-broken',82.2,'act3-town-wall-broken');for(const [i,y] of [88.2,94.2,100.2,106.2].entries())wall('wall-e'+i,y,i%2?'act3-town-wall':'act3-town-wall-b');
k.work('stair-n',[W+2.42,43.2],G,{stair:['act3-wall-stair']},{...west(43.2),floor:true,part:'town-wall'}).work('stair-s',[W+2.42,72.6],G,{stair:['act3-wall-stair']},{...west(72.6),floor:true,part:'town-wall'});
k.prop('tower','act2-pavilion',[W-2.4,17.6],{face:[40,30]});

// What people were carrying when the road shut.
k.prop('threshold-cart','act3-fallen-cart',[60.6,55],{yaw:64}).prop('goods-road','act3-goods-a',[52.4,57.6],{yaw:30}).prop('goods-road-b','act3-goods-b',[46.4,65.6],{yaw:110}).prop('bar-a','act3-barricade',[66,52.4],{face:[50,56]}).prop('bar-b','act3-barricade',[65.6,62],{face:[50,64]});
k.prop('gate-fire','act3-brazier',[78.4,51.4]).prop('gate-fire-b','act3-brazier',[78.4,60.8]).prop('gate-spears','act3-spear-rack',[82,49.4],{face:[82,60]});
k.prop('road-tree','ginkgo',[27,52],{scale:.72}).prop('field-rack','act3-goods-b',[37.4,69.4],{yaw:50}).prop('ditch-grate','act2-old-plate',[66.4,86.2],{face:[50,90]});
// The street inside: roofs to the north, low things to the south.
k.prop('house-a','act3-tile-house-dark',[90,43.6],{face:[90,60]}).prop('house-b','act3-tile-house-b',[101.6,41.4],{face:[103,56]}).prop('shop-a','act3-shop',[112.6,58.4],{face:[104,57]}).prop('shop-b','act3-shop',[97.6,65.2],{face:[104,56]});
k.prop('store','act3-storehouse',[115.6,36],{face:[118,50]}).prop('watch','act3-watch-room',[88.6,64.6],{face:[86,56]}).prop('house-c','act3-tile-house-dark',[104,74],{face:[96,64]}).prop('house-d','act3-tile-house-b-dark',[90.4,86.6],{face:[90,74]}).prop('house-e','act3-tile-house',[121.6,55.6],{face:[114,50]}).prop('house-f','act3-tile-house-dark',[97.6,28.6],{face:[92,44]});
k.prop('street-spoons','act3-spoons',[108.4,54.2],{face:[104,58]}).prop('street-tags','act3-tag-rack',[100.6,48.4],{face:[101,60]}).prop('street-jars','cave-jar',[93.8,47.6]).prop('street-jars-b','cave-jar',[95,47.2],{scale:.8}).prop('street-well','act2-well',[104.6,60.4]).prop('street-cart','act3-load-cart',[110.4,62.8],{yaw:70}).prop('street-lamp','act3-paper-lamp',[95.4,49.8]).prop('street-lamp-b','act3-paper-lamp',[113,49.4]).prop('street-tree','act2-maple',[84.6,69.6]).prop('hill-tree','ginkgo',[90.4,20],{scale:.6});
for(const [i,[x,y,yaw]] of [[84.4,40.6,0],[87.4,40.6,0],[108.8,43.6,-18],[111.7,42.6,-18],[93,69.6,0],[96,71,30]].entries())k.prop('yard-'+i,'act3-yard-wall'+(i%2?'-b':''),[x,y],{yaw});
k.prop('tower-seat','act3-soban',[W-5.4,20.8]).prop('flower-a','act2-asters',[62.2,17.2],{pad:false}).prop('flower-b','act2-asters',[60.4,20.8],{pad:false,scale:.8});

const wood=(id,o)=>k.scatter({id,of:{pine_a:55,pine_b:45},step:3,scale:[.86,1.3],slope:[0,46],wet:[2,99],...o});
wood('grove',{way:[2.4,40],limit:120,density:(x,y)=>x<66&&y<44?.8*smooth(fbm(x*.08,y*.08,3,21),.36,.58)*smooth(y,27,18):x>74&&y<34?.5:y>100?.22:0});
k.brush({density:.8,where:(x,y)=>x<68||y<34}).scree({density:.5,where:(x,y)=>x<70||y<32}).bank({density:1.1}).cover({where:(x,y)=>x<70});

k.anchors({start:[20,70.4],'gate-front':[62.4,58],safe:[86,55],'gate-inner':[79,56],exit:[124.6,43],out:'exit','wall-south':[W,70.4,top],'under-cart':[58.8,57.4],'ditch-seat':[53.6,80.6],'wall-foot':[64.6,47],
  armour:[90.4,52.6],tower:[W-4.4,20.6],'tower-look':[62,19.6],'trace-dragon':[70.4,56],'trace-spoons':[107.4,55.8],'trace-tags':[100.8,50],'trace-grate':[61.6,82.4],'stair-foot':[W+2.46,78.6],'stair-top':[W+2.42,68.9,top],'wall-n':[W,40,top]});
k.prop('old-armour','act3-fallen-armour',[91.8,51.2],{yaw:40,state:{flag:'emptied',is:true}});
k.actor('npc-gwakjin','gate-inner',{kind:'npc',role:'officer',look:[60,57]}).actor('soldier-1',[78.4,53.4],{kind:'npc',role:'soldier',look:[60,56]}).actor('soldier-2',[78.4,58.6],{kind:'npc',role:'soldier',look:[60,58]});
k.actor('townsman-1','under-cart',{kind:'npc',role:'resident',look:[46,62]}).actor('townswoman-1','ditch-seat',{kind:'npc',role:'resident',look:[48,70]}).actor('townelder-1','wall-foot',{kind:'npc',role:'resident',look:[56,52]});
k.actor('haulcart-1',[62.6,58],{kind:'minecart',level:14,role:'A1',look:[30,67.4]});
k.actor('road-ghost',[53.6,55.6],{kind:'ghost',level:14,role:'A1',look:[36,66]}).actor('road-human',[48.4,60.4],{kind:'human',level:14,role:'A1',look:[32,66]}).actor('road-crow',[44,52],{kind:'crow',level:14,role:'A1',look:[28,66]}).actor('road-crow-b',[47.6,49.4],{kind:'crow',level:14,role:'A1',look:[30,64]});
k.actor('gate-guard',[64.6,54.2],{kind:'sealGuard',level:14,role:'B1',look:[46,62]}).actor('gate-guard-b',[65,60.4],{kind:'sealGuard',level:14,role:'B1',look:[46,64]});
k.actor('wall-archer',[W,67,top],{kind:'sealArcher',level:14,role:'B2',look:[52,66]}).actor('wall-archer-b',[W,73.4,top],{kind:'sealArcher',level:14,role:'B2',look:[52,72]});
k.actor('ditch-ghost',[56.4,83],{kind:'shade',level:14,role:'C1',look:[48,74]}).actor('ditch-ghost-b',[50.6,83.4],{kind:'ghost',level:14,role:'C1',look:[46,72]}).actor('ditch-lantern',[59.6,80.6],{kind:'lantern',level:14,role:'C1',look:[48,74]});
k.actor('field-shade',[57.4,43.6],{kind:'shade',level:14,role:'C2',look:[42,48]}).actor('field-human',[60.6,46.8],{kind:'human',level:14,role:'C2',look:[44,50]});
k.actor('haulcart-2',[112.6,48],{kind:'minecart',level:14,role:'D1',look:[96,53]}).actor('market-guard',[106.6,57],{kind:'sealGuard',level:14,role:'D1',look:[92,56]}).actor('market-ghost',[101.6,60.6],{kind:'ghost',level:14,role:'D1',look:[90,58]});
k.spawn('from-river/0',[27.4,70.8],{kind:'sealGuard',level:14,role:'S1'}).spawn('from-river/1',[30.6,65],{kind:'ghost',level:14,role:'S1'}).spawn('from-river/2',[24.4,66.4],{kind:'sealArcher',level:14,role:'S1'}).spawn('from-river/3',[33,73],{kind:'shade',level:14,role:'S1'});
k.spawn('from-street/0',[118.4,42.4],{kind:'sealGuard',level:14,role:'S2'}).spawn('from-street/1',[121,46.8],{kind:'sealGuard',level:14,role:'S2'}).spawn('from-street/2',[122.6,41],{kind:'sealArcher',level:14,role:'S2'}).spawn('from-street/3',[115,46.6],{kind:'ghost',level:14,role:'S2'});
k.rest([22,106,-1.4],{name:'읍성 앞 나루터',size:9});
k.walk('start','under-cart','gate-front','gate-inner','safe','armour','exit').walk('start','ditch-seat','trace-grate').walk('start','wall-foot','tower').walk('safe','tower').walk('safe','stair-foot','stair-top','wall-south','wall-n','tower');
await k.build();
