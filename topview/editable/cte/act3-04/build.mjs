// 24장 · 휘겸의 문장. A great house of the old town, shut for years: a gate with a
// raised roof, then one walled yard behind another, a square pond, a shrine on
// its terrace. The walls stop arrows. The sky over them does not.
import {chapter,form} from '../act2-kit/kit.mjs';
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
k.shelf('house',[60,62,G],{shape:[{line:[[28,58,6],[92,58,6]]},{line:[[28,78,7.4],[92,78,7.4]]},{line:[[29,49,5.8],[50,48,7],[92,46,7]]},{line:[[56,40,6.4],[90,38,6]]}],lip:1.4,exact:true});
k.shelf('shrine-seat',[82,20.6,HIGH],{shape:[{line:[[75.6,19.4,8.4],[89,19.4,8.4]]}],lip:1.2,exact:true}).shelf('garden-seat',[54,20,4.8],{shape:[{line:[[46,18.6,8.4],[60,18.6,8.2]]}],lip:2.4,exact:true});
k.shelf('lane-seat',[108,66,LANE],{shape:[{line:[[109,66,4],[118,66,4.4]]}],lip:3}).shelf('front',[58,97,LANE],{shape:[{line:[[14,97.4,4.4],[104,97.4,4.4]]}],lip:2});
k.trail('front-road',[[10,98,2.9],[34,97.4,LANE],[58,97,LANE]],{half:2.4,paved:true}).trail('gate-way',[[58,97,LANE],[58,91,3.5],[58,85,G]],{half:2.2,paved:true});
k.shelf('under-seat',[30,24,1],{shape:[{line:[[28.4,22.4,5],[31.6,22.4,5]]}],lip:1.6});
k.trail('down',[[30,44.4,G],[30,36.5,2.9],[30,28.6,1],[30,23.6,1]],{half:2.5,shoulder:.8,paved:true});
k.trail('to-lane',[[93,66,G],[99,66,3.5],[106,66,LANE]],{half:2.3,paved:true}).trail('to-garden',[[68,35,G],[66,29,4.4],[60,23,4.8]],{half:1.8,shoulder:1.4});
k.pond('mirror',{shape:[{line:[[33,69.4,2.7],[37.4,69.4,2.7]]}],level:G-.7,depth:.9,shore:.5,flow:[0,0]});
k.touch((x,y,z)=>{const a=Math.max(Math.abs(x-35.2)-5.4,Math.abs(y-69.4)-2.9),isle=Math.hypot(x-35.2,y-69.4);if(isle<1.7)return Math.max(z,G-.35);if(a<0)return Math.min(z,G-1.7);return Math.abs(x-82)<3.2&&y>27.6&&y<35?Math.min(z,HIGH-.5-Math.max(0,y-28.4)*.58):z;});
k.paint((x,y,q,m)=>q.wet<.2?m:y<34&&x>42&&x<68?(q.way<1.6?'path':'grass'):q.slope<22&&x>21&&x<99&&y>32&&y<88?(fbm(x*.1,y*.1,3,31)>.66&&q.way>4?'grass':'dirt'):q.slope<22&&y>88&&y<104?'dirt':m);

const lay=(id,asset,x,y,z,yaw=0,o={})=>k.work(id,[x,y],z,{part:[asset]},{face:[x+Math.sin(yaw/57.3)*20,y+Math.cos(yaw/57.3)*20],part:id.split('-')[0],...o});
// The front: servants' rows either side of the raised gate.
k.prop('gate','act3-tall-gate',[58,87.2],{yaw:0}).prop('row-w','act3-row-rooms-dark',[45.4,87],{yaw:180}).prop('row-e','act3-row-rooms-cold',[70.6,87],{yaw:180});
const line=(name,rows)=>rows.forEach(([x,y,yaw=0],i)=>k.prop(`${name}-${i}`,'act3-long-wall',[x,y],{yaw}));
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
for(const [i,[x,y,z,yaw]] of [[10,-3,9.6,0],[42,-3,9.4,0],[74,-4,9.8,0],[106,0,8.6,0],[-3,27,7,90],[-5,60,4.6,90],[-5,92,3.6,90],[126,34,5,90],[136,97,3.2,0],[143,56,3.4,90]].entries())lay('city-'+i,i%2?'act3-quarter-b':'act3-quarter-a',x,y,z,yaw);

k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:4,scale:[.9,1.3],slope:[0,46],way:[4,60],limit:20,density:(x,y)=>x>100&&y>14&&y<56?.4:x<42&&y>11&&y<20?.6:0});
k.brush({density:.7,where:(x,y)=>y<30&&x>40&&x<68||x>100&&y<60||x<18});

k.anchors({start:[30,98],pond:[43,64.6],well:[66,71.6],inner:[60,50],'under-gate':[30,43.6],'under-exit':[30,28],'lane-gate':[91,66],'lane-exit':[108,66],shrine:[82,25.6],crest:[82,24],garden:[56,24.6],out:'under-exit',exit:'under-exit',
  'trace-marks':[63.6,45.6],'trace-tags':[80,64],'trace-desk':[41,57.6],'trace-plum':[55.6,23.6]});
k.actor('gate-ghost',[60,78],{kind:'ghost',level:15,role:'A1',look:[58,96]}).actor('gate-human',[55,74.6],{kind:'human',level:15,role:'A1',look:[58,96]}).actor('gate-lantern',[66,77.6],{kind:'lantern',level:15,role:'A1',look:[58,92]}).actor('gate-cart',[70,70.6],{kind:'minecart',level:15,role:'A1',look:[58,82]});
k.actor('pond-guard',[44,68],{kind:'sealGuard',level:15,role:'A2',look:[52,66]}).actor('pond-guard-b',[42.6,62],{kind:'sealGuard',level:15,role:'A2',look:[52,66]}).actor('pond-archer',[28,62.6],{kind:'sealArcher',level:15,role:'A2',look:[52,72]});
k.actor('inner-shade',[56,52.6],{kind:'shade',level:15,role:'B1',look:[61,62]}).actor('inner-ghost',[64.6,50.6],{kind:'ghost',level:15,role:'B1',look:[61,62]}).actor('inner-human',[66,56.6],{kind:'human',level:15,role:'B1',look:[61,62]});
k.actor('under-drowned',[29,33],{kind:'drowned',level:15,role:'B2',look:[30,50]}).actor('under-drowned-b',[32,37.4],{kind:'drowned',level:15,role:'B2',look:[30,50]}).actor('under-ghost',[26,45],{kind:'ghost',level:15,role:'B2',look:[36,60]});
k.actor('lane-guard',[90.6,63.8],{kind:'sealGuard',level:15,role:'B3',look:[70,66]}).actor('lane-guard-b',[90,69],{kind:'sealGuard',level:15,role:'B3',look:[70,66]}).actor('lane-archer',[89.4,74.4],{kind:'sealArcher',level:15,role:'B3',look:[70,68]});
k.actor('shrine-mourner',[82,22.6],{kind:'mourner',level:15,role:'C1',look:[82,40]}).actor('shrine-lantern',[78.8,25.6],{kind:'stoneLantern',level:15,role:'C1',look:[82,40]});
k.spawn('from-below/0',[29.4,27],{kind:'drowned',level:15,role:'S1'}).spawn('from-below/1',[31.6,30],{kind:'drowned',level:15,role:'S1'}).spawn('from-below/2',[30,33.6],{kind:'ghost',level:15,role:'S1'});
k.spawn('from-lane/0',[106,64.6],{kind:'sealGuard',level:15,role:'S2'}).spawn('from-lane/1',[109,67.4],{kind:'human',level:15,role:'S2'}).spawn('from-lane/2',[112,65],{kind:'sealArcher',level:15,role:'S2'});
k.rest([126,77,3],{name:'빈 저택의 바깥 행랑',size:7});
k.walk('start','well','pond','under-gate','under-exit').walk('well','inner','shrine','crest').walk('well','lane-gate','lane-exit').walk('inner','garden');
await k.build();
