// 24장 · 휘겸의 문장. A great house of the old town, shut for years: a gate with a
// raised roof, then one walled yard behind another, a square pond, a shrine on
// its terrace. The walls stop arrows. The sky over them does not.
// The house was set into the foot of a granite hill: bedrock comes up in the lanes,
// under the walls and behind the shrine, and the lanes go round it.
import {chapter,form} from '../act2-kit/kit.mjs';
import {dome} from '../landform/relief.mjs';
import {wallrun,alley} from '../landform/town.mjs';
const {smooth,fbm}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const G=4,HIGH=7.6,LANE=3;
const k=chapter({stage:24,title:'휘겸의 문장',size:[134,114],play:[8,11,118,106],campaign:{behaviors:{
  'pond-guard':keep('pond',11),'pond-guard-b':keep('pond',11),'pond-archer':keep('pond',22),
  'inner-shade':wait(14,'hunt','inner'),'inner-ghost':wait(14,'hunt','inner'),'inner-human':wait(14,'hunt','inner'),
  'under-drowned':wait(14,'hunt','under'),'under-drowned-b':wait(14,'hunt','under'),'under-ghost':wait(14,'hunt','under'),
  'lane-guard':keep('lane-gate',12),'lane-guard-b':keep('lane-gate',12),'lane-archer':keep('lane-gate',24),
  'shrine-mourner':wait(12,'hunt','shrine'),'shrine-lantern':wait(12,'hunt','shrine')}}});

k.mass([[0,0,10],[40,0,9.6],[84,0,10.4],[128,0,10],[0,20,7],[30,16,8.4],[56,18,5],[84,20,HIGH],[110,20,7.4],[128,24,7],[0,44,4.4],[40,44,G],[70,44,G],[96,44,G],[114,44,3.6],[128,50,3.6],[0,72,3.6],[40,72,G],[80,72,G],[112,68,LANE],[128,72,LANE],[0,98,2.8],[58,98,LANE],[128,98,2.8],[0,114,2.2],[128,114,2.4]]);
k.grain({relief:1.2,swell:.6,rib:.5,bed:.3});
// The hill: a back beside the west lane one can look over the wall from, the shoulder the shrine leans on, and the brow over the east lane.
const yards=(x,y)=>1-smooth(Math.min(x-17.2,100.6-x,y-9),0,1.8);
k.dome({at:[10.6,38],r:[8.4,17],yaw:8,rise:6.2,sheets:4,seed:41,lean:[-.3,.2],where:yards}).dome({at:[109,25],r:[13,15],yaw:-24,rise:7,sheets:4,seed:43,where:yards}).dome({at:[66,5],r:[34,8],yaw:2,rise:6.4,sheets:3,seed:47,where:yards}).dome({at:[112,87.6],r:[6,4.6],yaw:30,rise:2.3,sheets:2,seed:53});
k.shelf('house',[60,62,G],{shape:[{line:[[28,58,6],[92,58,6]]},{line:[[28,78,7.4],[92,78,7.4]]},{line:[[29,49,5.8],[50,48,7],[92,46,7]]},{line:[[56,40,6.4],[90,38,6]]}],lip:1.4,exact:true});
k.shelf('shrine-seat',[82,20.6,HIGH],{shape:[{line:[[75.6,19.4,8.4],[89,19.4,8.4]]}],lip:1.2,exact:true}).shelf('garden-seat',[54,20,4.8],{shape:[{line:[[46,18.6,8.4],[60,18.6,8.2]]}],lip:2.4,exact:true});
k.shelf('lane-seat',[108,66,LANE],{shape:[{line:[[109,66,4],[118,66,4.4]]}],lip:3}).shelf('front',[58,97,LANE],{shape:[{line:[[14,97.4,4.4],[104,97.4,4.4]]}],lip:2});
k.trail('front-road',[[10,98,2.9],[34,97.4,LANE],[58,97,LANE]],{half:2.4,paved:true}).trail('gate-way',[[58,97,LANE],[58,91,3.5],[58,85,G]],{half:2.2,paved:true});
k.shelf('under-seat',[30,24,1],{shape:[{line:[[28.4,22.4,5],[31.6,22.4,5]]}],lip:1.6});
k.trail('down',[[30,44.4,G],[30,36.5,2.9],[30,28.6,1],[30,23.6,1]],{half:2.5,shoulder:.8,paved:true});
k.trail('to-lane',[[93,66,G],[99,66,3.5],[106,66,LANE]],{half:2.3,paved:true}).trail('to-garden',[[68,35,G],[66,29,4.4],[60,23,4.8]],{half:1.8,shoulder:1.4});
// West lane, up the rock; the east lane, round under the brow to the back of the shrine; the ditch before the house.
k.trail('west-lane',[[15.4,95,3],[16,86,3.3],[15.6,76,3.6],[16.8,66,4],[15.4,58.6,4.8],[13.8,53.4,6.2]],{half:1.2,shoulder:.8}).trail('west-rock',[[13.8,53.4,6.2],[10.4,48.6,8],[11.4,42.4,9.8],[10.2,36.6,10.6]],{half:1.1,shoulder:1.2});
k.trail('west-back',[[10.2,36.6,10.6],[12.2,29.6,9.4],[13.4,22,8.2],[19.4,16,8.4],[29,13.4,8.2],[40.4,13.4,6.4],[44,18,4.8]],{half:1.1,shoulder:1.4});
k.trail('east-lane',[[108,66,LANE],[109.4,58,3.6],[107,51,4.6],[108.6,44.6,5.8]],{half:1.5,shoulder:1}).trail('east-rock',[[108.6,44.6,5.8],[113.4,38.6,8],[111.6,31.6,10.4],[106.8,25.4,12.2]],{half:1.2,shoulder:1.2}).trail('shrine-back',[[106.8,25.4,12.2],[101.4,19.4,10.6],[97.4,16.4,8.6],[95.8,21.6,HIGH]],{half:1.1,shoulder:1.3});
k.trail('east-down',[[108,66,LANE],[107.4,74,2.9],[104.6,82,2.9],[104.4,90,LANE],[98,96.4,LANE]],{half:1.5,shoulder:1});
k.beck('ditch',[[-3,106.6,2,1.5,1.2],[16,104.6,2,1.4,1],[30,105,1.9,1.4,1],[52,104.4,1.8,1.4,1],[74,105.2,1.7,1.5,1],[94,104,1.6,1.6,1.1],[112,106,1.4,1.7,1.2],[136,107,1.3,1.8,1.4]],{depth:.35,flow:.3});
k.pond('mirror',{shape:[{line:[[33,69.4,2.7],[37.4,69.4,2.7]]}],level:G-.7,depth:.9,shore:.5,flow:[0,0]});
k.touch((x,y,z)=>{const a=Math.max(Math.abs(x-35.2)-5.4,Math.abs(y-69.4)-2.9),isle=Math.hypot(x-35.2,y-69.4);if(isle<1.7)return Math.max(z,G-.35);if(a<0)return Math.min(z,G-1.7);return Math.abs(x-82)<3.2&&y>27.6&&y<35?Math.min(z,HIGH-.5-Math.max(0,y-28.4)*.58):z;});
k.paint((x,y,q,m)=>k.bare(x,y)>.42+(fbm(x*.3,y*.3,2,9)-.5)*.5?'rock':x<20&&y>50||x>99&&y>34&&y<100?(q.way<1.5+fbm(x*.3,y*.3,2,5)*2.4?'dirt':m):q.wet<.2?m:y<34&&x>42&&x<68?(q.way<1.6?'path':'grass'):q.slope<22&&x>21&&x<99&&y>32&&y<88?(fbm(x*.1,y*.1,3,31)>.66&&q.way>4?'grass':'dirt'):q.slope<22&&y>88&&y<104?'dirt':m);

const lay=(id,asset,x,y,z,yaw=0,o={})=>k.work(id,[x,y],z,{part:[asset]},{face:[x+Math.sin(yaw/57.3)*20,y+Math.cos(yaw/57.3)*20],part:id.split('-')[0],...o});
// The front: servants' rows either side of the raised gate.
k.prop('gate','act3-tall-gate',[58,87.2],{yaw:0}).prop('row-w','act3-row-rooms-dark',[45.4,87],{yaw:180}).prop('row-e','act3-row-rooms-cold',[70.6,87],{yaw:180});
const line=(name,rows)=>rows.forEach(([x,y,yaw=0],i)=>wallrun(k,`${name}-${i}`,yaw?[[x,y-4.5],[x,y+4.5]]:[[x-4.5,y],[x+4.5,y]],{kind:'long'}));
k.prop('row-w2','act3-row-rooms-dark',[28,87],{yaw:180}).prop('row-e2','act3-row-shops',[88.2,87],{yaw:180}).prop('west-row','act3-row-rooms-dark',[24,71],{yaw:90}).prop('east-row','act3-row-rooms',[94.2,75.8],{yaw:270}).prop('well-house','act3-watch-room-dark',[72.6,79],{yaw:0}).prop('store-b','act3-shop',[82.4,54],{face:[82,70]});line('west',[[19.6,82.4,90],[19.6,73.2,90],[19.6,54.8,90],[19.6,45.6,90]]);line('east',[[98.6,57.6,90],[98.6,48.4,90],[98.6,39.2,90]]);
line('mid',[[51,79.6,90],[51,56,90],[77.6,79.6,90],[77.6,52.4,90]]);line('inner',[[71.8,61.4],[45.6,60.6]]);
k.prop('mid-gate','act3-tall-gate',[51,66.6],{yaw:90}).prop('mid-fill','act3-yard-wall',[51,72.6],{yaw:90}).prop('gate-inner','act3-inner-gate',[61.4,61.6],{yaw:0}).prop('lane-door','act3-tall-gate',[98.6,65.6],{yaw:90});
k.prop('mid-broken','act3-yard-wall-b',[77.6,72.6],{yaw:90}).prop('mid-broken-b','act3-yard-wall',[77.6,59],{yaw:90,scale:.9});
// 사랑채 over its square pond, 안채 and its wing, the store, the shrine.
k.prop('sarang','act3-office-dark',[36,52.6],{face:[36,70]}).prop('anchae','act3-tile-house-b-dark',[58,41],{face:[58,60]}).prop('wing','act3-tile-house-cold',[70.6,47.4],{face:[58,47.4]}).prop('store','act3-storehouse',[93,49.6],{face:[80,49.6]});
k.prop('shrine','act3-shrine-hall',[82,18.2],{face:[82,40]}).prop('shrine-lamp','act2-lantern-post',[77.4,23.4]).prop('shrine-lamp-b','act2-lantern-post',[86.6,23.4]);
for(const [i,x] of [75.6,69.6,88.4,94.4].entries())k.work('bank-'+i,[x,28.2],HIGH-3.6,{stone:['act3-revet']},{face:[x,60],floor:true,part:'bank'});
k.work('flight',[82,31],HIGH-3.6,{stone:['act3-flight']},{face:[82,60],floor:true,part:'bank'});
line('shrine',[[72,20,90],[92.6,18,90],[77,12.4],[86.4,12.4]].map(r=>r));
for(const [i,[x,y,yaw]] of [[32.2,66,0],[38.2,66,0],[32.2,72.8,180],[38.2,72.8,180],[29.2,69.4,90],[41.2,69.4,270]].entries())k.work('kerb-'+i,[x,y],G-1.9,{stone:['act3-revet-low']},{face:[x+Math.sin(yaw/57.3)*20,y+Math.cos(yaw/57.3)*20],floor:true,part:'kerb'});
k.prop('isle-pine','pine_b',[35.2,69.4],{scale:.55,pad:false});
k.prop('yard-pine','pine_b',[47,79.4],{scale:.9}).prop('yard-tree','ginkgo',[84,76],{scale:.62}).prop('yard-tree-b','pine_a',[66.6,53.4],{scale:.7}).prop('stone-lamp','act2-lantern-post',[45,70.6]);
for(const [i,x] of [40,46,52,58,64,70,82,88].entries())lay('flags-j'+i,'act3-paving',x,97.2+(i%3-1)*.4,LANE,0);k.prop('front-cart','act3-load-cart',[78,95],{yaw:80}).prop('front-goods','act3-goods-b',[40.6,92.6],{yaw:20}).prop('front-lamp','act3-paper-lamp',[27,93.4]);
for(let i=0;i<3;i++)lay('flags-g'+i,'act3-paving',35+i*6,60.2,G,0);for(let i=0;i<3;i++)lay('flags-h'+i,'act3-paving',30+i*6,77,G,0);for(let i=0;i<3;i++)lay('flags-i'+i,'act3-paving',82,59+i*4.05,G,0);
for(let i=0;i<5;i++)lay('flags-a'+i,'act3-paving',58,83-i*4.05,G,0);for(let i=0;i<3;i++)lay('flags-b'+i,'act3-paving',82,37+i*4.05,G,0);for(let i=0;i<4;i++)lay('flags-c'+i,'act3-paving',64.8+i*6,66,G,0);for(let i=0;i<3;i++)lay('flags-d'+i,'act3-paving',53+i*6,49,G,0);lay('flags-e0','act3-paving',82,25.4,HIGH);lay('flags-f0','act3-paving',88.6,66,G);
// The way under: a cut in the hill behind the men's quarters, and the water in it.
k.bluff([[17,26],[24.8,24.4]],{lift:4,reach:6,soft:1.1,wander:.4}).bluff([[35.2,24.4],[41,26]],{lift:4,reach:6,soft:1.1,wander:.4});
k.prop('under-arch','act2-stone-gate',[30,22.6],{face:[30,40],scale:.62});
// What was left.
k.prop('well','act2-well',[67.4,73.4]).prop('jars','cave-jar',[73.6,56.4]).prop('jars-b','cave-jar',[74.8,55.6],{scale:.8}).prop('jars-c','cave-jar',[73.4,54.6],{scale:.7}).prop('gate-cart','act3-fallen-cart',[66,81],{yaw:40}).prop('bar-under','act3-barricade',[36.4,43],{face:[34,60]}).prop('bar-lane','act3-barricade',[95.6,61.6],{face:[80,60]});
k.prop('goods-lane','act3-goods-b',[104.6,69],{yaw:30}).prop('goods-shed','act3-goods-a',[88.6,81],{yaw:-20}).prop('tag','act3-tag-rack',[79.6,62],{face:[80,64]}).prop('chest','act3-desk',[82.9,22.2],{face:[82,40]}).prop('armour','act3-fallen-armour',[44.6,63.8],{yaw:50}).prop('armour-b','act3-fallen-armour',[91,62.4],{yaw:-30});
k.prop('lamp-gate','act3-paper-lamp',[54.4,91.6]).prop('lamp-lane','act3-paper-lamp',[102,62.4]).prop('lamp-yard','act3-paper-lamp',[64.4,70.4]).prop('lamp-under','act3-paper-lamp',[25,41.4]);
k.prop('plum','act3-plum-tree',[52,17.6],{pad:false}).prop('garden-stone','bedrock-slab',[57.6,21],{yaw:20,scale:.7}).prop('garden-bowls','act3-soban',[56.2,22.6]).prop('garden-stele','act2-lantern-post',[46.6,22.6]);
line('north',[[50.2,12.2],[59.4,12.2]]);
for(const [i,[x,y,z,yaw]] of [[10,-3,9.6,0],[42,-3,9.4,0],[74,-4,9.8,0],[108,-8,8.6,0],[-16,27,7,90],[-14,60,4.6,90],[-15,92,3.6,90],[144,24,5,90],[136,97,3.2,0],[143,56,3.4,90]].entries())lay('city-'+i,i%2?'act3-quarter-b':'act3-quarter-a',x,y,z,yaw);

// The west lane: neighbours' yards let into the slope, each with its own door on the lane.
wallrun(k,'west-yards',[[13,94],[13.4,85.6],[12.8,76],[14,67],[12.4,60.6]],{gaps:[[13.2,89.4,2.4],[13.4,71.6,2.4]]});wallrun(k,'west-party',[[5,83.6],[12.6,83]]);wallrun(k,'west-party-b',[[5,65],[13.6,66]]);
k.prop('west-house','act2-house-b-cold',[7,86.6],{face:[9,100]}).prop('west-jars','act2-jars',[10.6,79.6],{yaw:20}).prop('west-tree','land-winter-persimmon',[9.4,70.4],{pad:false}).prop('west-rick','land-wood-rick',[8.6,75.8],{yaw:90});
k.prop('west-lamp','act3-paper-lamp',[14.4,64.4]).prop('rock-buddha','act2-small-buddhas',[8.4,33.4],{face:[20,60]});
// East of the small door: the row where the house's own people lived.
k.prop('east-house','act2-house-a-cold',[114.6,57],{face:[106,60]}).prop('east-house-b','act2-house-c-dark',[114.4,75],{face:[104,78]}).prop('east-well','act2-well',[103.4,55.6]).prop('east-line','land-wash-line',[112.6,66.4],{yaw:70}).prop('east-trough','land-trough',[103.2,58.6],{yaw:90}).prop('east-millstone','land-millstone',[104.6,77.4],{yaw:12}).prop('east-lamp','act3-paper-lamp',[104.6,49.6]);
wallrun(k,'east-yards',[[111.6,51],[111.2,60.4]],{gaps:[[111.4,56,2.4]]});wallrun(k,'east-yards-b',[[110.2,70],[109.6,78],[107.2,85]],{gaps:[[109.8,75,2.6]]});
wallrun(k,'east-under',[[101.4,46],[103.6,41],[108,38.4]],{kind:'dyke'});
k.prop('brow-stone','act2-cairn',[104.2,23.4]);
k.corestones('hill-stones',{rows:[[9.4,30.4,1.7,{long:1.5,yaw:30,split:.12}],[100.4,24.6,2.1,{long:1.2,yaw:70}],[116,31,2.4,{long:1.4,yaw:10,split:.16}],[97.2,34.6,1.3],[24.6,16.4,1.5,{yaw:40}],[44.6,10,1.9,{long:1.5}],[116.4,45.6,1.2]],box:[92,10,120,46],where:(x,y)=>k.bare(x,y)<.3?.6:0,count:8,size:[.5,1.3]});
// The ditch before the house, faced with stone on the street side.
for(const [i,[x,y]] of [[36,103.6],[48,103.2],[66,103.8]].entries())k.prop('ditch-slab-'+i,'act2-slab-bridge',[x,104.7],{yaw:0,pad:false,airborne:true,z:2.75});
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:4,scale:[.9,1.3],slope:[0,46],way:[4,60],limit:20,density:(x,y)=>x>98&&y>8&&y<50?.3:x<42&&y>11&&y<20?.6:0});
k.brush({density:.7,where:(x,y)=>y<30&&x>40&&x<68||x>100&&y<60||x<18});

k.anchors({'rock-back':[10.4,37],brow:[106.6,26],'shrine-rear':[95.8,21,7.6],start:[30,98],pond:[43,64.6],well:[66,71.6],inner:[60,50],'under-gate':[30,43.6],'under-exit':[30,28],'lane-gate':[91,66],'lane-exit':[108,66],shrine:[82,25.6],crest:[82,24],garden:[56,24.6],out:'under-exit',exit:'under-exit',
  'trace-marks':[63.6,45.6],'trace-tags':[80,64],'trace-desk':[41,57.6],'trace-plum':[55.6,23.6]});
k.actor('gate-ghost',[60,78],{kind:'ghost',level:15,role:'A1',look:[58,96]}).actor('gate-human',[55,74.6],{kind:'human',level:15,role:'A1',look:[58,96]}).actor('gate-lantern',[66,77.6],{kind:'lantern',level:15,role:'A1',look:[58,92]}).actor('gate-cart',[70,70.6],{kind:'minecart',level:15,role:'A1',look:[58,82]});
k.actor('pond-guard',[44,68],{kind:'sealGuard',level:15,role:'A2',look:[52,66]}).actor('pond-guard-b',[42.6,62],{kind:'sealGuard',level:15,role:'A2',look:[52,66]}).actor('pond-archer',[28,62.6],{kind:'sealArcher',level:15,role:'A2',look:[52,72]});
k.actor('inner-shade',[56,52.6],{kind:'shade',level:15,role:'B1',look:[61,62]}).actor('inner-ghost',[64.6,50.6],{kind:'ghost',level:15,role:'B1',look:[61,62]}).actor('inner-human',[66,56.6],{kind:'human',level:15,role:'B1',look:[61,62]});
k.actor('under-drowned',[29,33],{kind:'drowned',level:15,role:'B2',look:[30,50]}).actor('under-drowned-b',[32,37.4],{kind:'drowned',level:15,role:'B2',look:[30,50]}).actor('under-ghost',[26.4,47.6],{kind:'ghost',level:15,role:'B2',look:[36,60]});
k.actor('lane-guard',[90.6,63.8],{kind:'sealGuard',level:15,role:'B3',look:[70,66]}).actor('lane-guard-b',[90,69],{kind:'sealGuard',level:15,role:'B3',look:[70,66]}).actor('lane-archer',[89.4,74.4],{kind:'sealArcher',level:15,role:'B3',look:[70,68]});
k.actor('shrine-mourner',[82,22.6],{kind:'mourner',level:15,role:'C1',look:[82,40]}).actor('shrine-lantern',[78.8,25.6],{kind:'stoneLantern',level:15,role:'C1',look:[82,40]});
k.spawn('from-below/0',[29.4,27],{kind:'drowned',level:15,role:'S1'}).spawn('from-below/1',[31.6,30],{kind:'drowned',level:15,role:'S1'}).spawn('from-below/2',[30,33.6],{kind:'ghost',level:15,role:'S1'});
k.spawn('from-lane/0',[106,64.6],{kind:'sealGuard',level:15,role:'S2'}).spawn('from-lane/1',[109,67.4],{kind:'human',level:15,role:'S2'}).spawn('from-lane/2',[112,65],{kind:'sealArcher',level:15,role:'S2'});
k.rest([126,77,3],{name:'빈 저택의 바깥 행랑',size:7});
k.walk('start','well','pond','under-gate','under-exit').walk('well','inner','shrine','crest').walk('well','lane-gate','lane-exit').walk('inner','garden').walk('start','rock-back','garden').walk('lane-exit','brow','shrine-rear').walk('lane-exit','start');
await k.build();
