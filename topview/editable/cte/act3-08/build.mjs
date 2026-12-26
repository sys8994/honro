// 28장 · 지운 이름과 남은 명령. The seat of the town, laid out as a small palace:
// gate, yard, gate, yard, and the great hall on its terrace, all on one line and
// shut in by galleries. It is on fire. One pair comes in from the west, the other
// up out of the ground on the east, and the fire is between them.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,fbm,lerp}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const OUT=4,MID=5.4,MAIN=7,HALL=10.6,EAST=5,POND=8.4;
const k=chapter({stage:28,title:'지운 이름과 남은 명령',size:[132,128],play:[8,12,124,114],campaign:{
  placements:{'p-archer':'start-east','p-mage':'start-east-b','p-knight':'start','p-occultist':'start-b'},behaviors:{
  'west-guard':keep('screen',10),'west-ledger':keep('screen',11),'east-guard':keep('sluice',9),'east-drowned':wait(13,'hunt','pond'),'east-drowned-b':wait(13,'hunt','pond'),
  'mid-guard':keep('mid',10),'mid-guard-b':keep('mid',10),'mid-archer':keep('mid',16),
  'main-guard':keep('court',11),'main-guard-b':keep('court',11),'main-archer':keep('court',20),'main-archer-b':keep('court',20),'main-ledger':keep('court',12)}}});

k.form((x,y,z)=>{const n=fbm(x*.05,y*.05,3,71)-.5;return 4.4+n*.8+9*smooth(y,16,0)+4*smooth(x,8,0)+3*smooth(x,122,132)-1.4*smooth(y,104,122);});
k.grain({relief:.8,swell:.4,rib:.4,bed:.3});
k.shelf('front',[66,103,OUT],{shape:[{line:[[14,103,6.6],[116,103,6.6]]}],lip:2}).shelf('mid',[66,80,MID],{shape:[{line:[[43,75,6.4],[89,75,6.4]]},{line:[[43,87,6.4],[89,87,6.4]]}],lip:1.2,exact:true});
k.shelf('west',[24,72,MID],{shape:[{line:[[20,60,8],[20,86,8]]},{line:[[27,60,7],[27,86,7]]}],lip:1.6,exact:true}).shelf('east',[111,82,EAST],{shape:[{line:[[108,72,7.4],[110,92,8]]}],lip:1.8,exact:true});
k.shelf('main',[66,52,MAIN],{shape:[{line:[[41.4,31.6,4.4],[41.4,46,4.4]]},{line:[[90.4,33,4.2],[90.4,46,4.2]]},{line:[[45,46,6.6],[87,46,6.6]]},{line:[[45,57,6.6],[87,57,6.6]]}],lip:1.2,exact:true}).shelf('hall',[66,26,HALL],{shape:[{line:[[53,24,8],[79,24,8]]},{line:[[53,30,6.6],[79,30,6.6]]}],lip:1.2,exact:true});
k.shelf('garden',[108,44,POND],{shape:[{line:[[104,40,9.6],[110,48,9.6]]}],lip:2.2,exact:true}).shelf('back',[24,32,8.4],{r:7,lip:3});
k.trail('west-lane',[[12,97,OUT],[17,92,4.6],[21,85,MID],[22,74,MID]],{half:2.3,paved:true}).trail('west-mid',[[29,78,MID],[36,78,MID],[43,79,MID]],{half:2.3,paved:true}).trail('west-main',[[27,60,MID],[31,55.4,6],[36,52.2,MAIN],[41,51,MAIN]],{half:2.1,paved:true});
k.trail('east-lane',[[114,93,EAST],[110,84,EAST],[107,74,EAST]],{half:2.3,paved:true}).trail('east-mid',[[103,80,EAST],[97,79,5.3],[90,79,MID]],{half:2.3,paved:true}).trail('east-garden',[[108,69,EAST],[109,62,6.5],[108,54,POND]],{half:2.1,paved:true}).trail('garden-main',[[100,48,POND],[95,50,7.5],[89,51,MAIN]],{half:2,paved:true});
k.trail('axis-low',[[66,109,3.6],[66,98,OUT],[66,92,MID]],{half:2.6,paved:true}).trail('axis-mid',[[66,73,MID],[66,66,6.2],[66,60,MAIN]],{half:2.6,paved:true});
k.trail('to-back',[[36,52.2,MAIN],[33,46.4,7.1],[29,40,7.9],[26,34,8.4],[24,30,8.4]],{half:1.9,shoulder:1.4,paved:true});
k.pond('mirror',{shape:[{line:[[103,38.6,4.6],[109.6,44.4,4.6]]}],level:POND-.8,depth:1.1,shore:.5,flow:[0,0]});
k.touch((x,y,z)=>{const d=Math.hypot(x-106.4,y-41.6);if(d<2.9)return Math.max(z,POND-.1);return Math.abs(x-66)<3.2&&y>35.4&&y<41?Math.min(z,HALL-.5-Math.max(0,y-35.8)*.58):z;});
k.paint((x,y,q,m)=>q.wet<.2?m:q.slope<22&&x>38&&x<94&&y>16&&y<96?'path':q.slope<22&&y>54&&y<106?(fbm(x*.1,y*.1,3,31)>.64&&q.way>4?'grass':'dirt'):q.slope<30?(q.way<1.6?'path':'grass'):m);

const lay=(id,asset,x,y,z,yaw=0,o={})=>k.work(id,[x,y],z,{part:[asset]},{face:[x+Math.sin(yaw/57.3)*20,y+Math.cos(yaw/57.3)*20],part:id.split('-')[0],...o});
// The line: three gates and the hall.
k.work('gate-out',[66,94.6],MID-.08,{gate:['act3-inner-gate']},{face:[66,120],floor:true,part:'gate'}).work('gate-mid',[66,64.6],MAIN-1.0,{gate:['act3-inner-gate']},{face:[66,90],floor:true,part:'gate'});
k.prop('great','act3-great-hall',[66,22.4],{face:[66,60]});
for(const [i,x] of [54.4,60.2,71.8,77.6].entries())k.work('bank-'+i,[x-.4+(x>66?.8:0),36.6],HALL-3.6,{stone:['act3-revet']},{face:[x,60],floor:true,part:'bank'});
k.work('flight',[66,39],HALL-3.6,{stone:['act3-flight']},{face:[66,60],floor:true,part:'bank'});
// Galleries down both sides of both yards; the wall fills what they leave.
for(const [i,[x,y,yaw,a]] of [[37.6,88.6,90,'act3-cloister'],[94.6,88.6,270,'act3-cloister'],[39.6,40.6,90,'act3-cloister'],[91.4,40.4,270,'act3-cloister'],[51.8,94.8,180,'act3-cloister'],[80.2,94.8,180,'act3-cloister'],[52.2,65,0,'act3-cloister'],[79.8,65,0,'act3-cloister']].entries())k.prop('gallery-'+i,a,[x,y],{yaw});
for(const [i,[x,y,yaw]] of [[37.6,70.4,90],[94.6,70.4,90],[39.6,58.4,90],[92.6,59,90],[20,51.6,0],[29,51.6,0],[116.6,66,0],[8.6,70,90],[8.6,79.4,90]].entries())k.prop('wall-'+i,'act3-long-wall',[x,y],{yaw});
k.prop('corner-w','act3-yard-wall',[41.8,95.4],{}).prop('corner-e','act3-yard-wall',[90.2,95.4],{});
k.prop('west-rooms','act3-row-rooms-dark',[14,68],{yaw:90}).prop('west-office','act3-office-dark',[23,56.4],{face:[23,80]}).prop('east-rooms','act3-row-rooms-dark',[117.6,80],{yaw:270}).prop('front-w','act3-row-shops',[33.6,111],{yaw:180}).prop('front-e','act3-row-shops',[95,111],{yaw:180});
for(const [i,[a,x,y,z,yaw]] of [['act3-office-dark',36,18,8,0],['act3-tile-house-dark',12.6,38,7.4,90],['act3-tile-house-b-dark',107,27.4,8,0],['act3-tile-house-dark',121.6,37,7.6,270],['act3-office-dark',22,14,9.4,0],['act3-storehouse',94,20,8.4,0]].entries())lay('back-'+i,a,x,y,z,yaw);
k.prop('east-store','act3-tile-house-dark',[104,94.4],{yaw:180}).prop('west-store','act3-tile-house-cold',[31.4,92.2],{yaw:180}).prop('front-hall-w','act3-row-rooms-dark',[16.4,111.4],{yaw:180}).prop('front-hall-e','act3-row-rooms-dark',[112,111.4],{yaw:180});
k.prop('screen-gate','act3-tall-gate',[31.6,69],{yaw:90}).prop('sluice-wheel','act2-sluice-wheel',[112.4,55.2],{face:[108,66]}).prop('sluice-gate','act2-sluice-gate-closed',[115.8,50.6],{yaw:90,scale:.6});
k.prop('pavilion','act2-pavilion',[106.4,41.6],{face:[106.4,60],scale:.72,pad:false}).bridge('isle-way',[101,49.6,POND],[104.8,44,POND],{style:'cave-slab',width:1.8});
for(let i=0;i<6;i++)lay('flags-a'+i,'act3-paving',66,90.4-i*4.05,MID,0);for(let i=0;i<3;i++)for(const s of [-1,1])lay(`flags-b${i}${s}`,'act3-paving',66+s*(6.3+i*6.2),78.2,MID,0);
for(let i=0;i<4;i++)lay('flags-c'+i,'act3-paving',66,58.4-i*4.05,MAIN,0);for(let i=0;i<3;i++)for(const s of [-1,1])lay(`flags-d${i}${s}`,'act3-paving',66+s*(6.3+i*6.2),50.3,MAIN,0);for(const s of [-1,0,1])lay('flags-e'+s,'act3-paving',66+s*6.2,31.2,HALL,0);
for(const [i,x] of [22,30,46,54,62,70,78,86,102,110].entries())lay('flags-f'+i,'act3-paving',x,103+(i%3-1)*.4,OUT,0);
// Rank stones in the great yard, and what people dropped.
for(let i=0;i<4;i++)for(const s of [-1,1])k.prop(`rank-${i}${s}`,'act3-tomb-post',[66+s*4.4,57-i*3.6],{scale:.62});
k.prop('records','act3-desk',[62,28.6],{face:[62,40]}).prop('shelf-a','act3-bookshelf-fallen',[72,29.4],{yaw:20}).prop('shelf-b','act3-bookshelf',[78,28],{face:[78,44]}).prop('brazier','act3-brazier',[59,45.6]).prop('brazier-b','act3-brazier',[73,45.6]).prop('spears','act3-spear-rack',[84.6,58],{face:[70,58]}).prop('armour','act3-fallen-armour',[52,72.6],{yaw:40}).prop('armour-b','act3-fallen-armour',[80,84],{yaw:-60});
k.prop('cart-w','act3-fallen-cart',[27,86],{yaw:50}).prop('cart-e','act3-load-cart',[107.4,69],{yaw:-70}).prop('goods-w','act3-goods-b',[17.6,78],{yaw:20}).prop('goods-e','act3-goods-a',[111.6,72.4],{yaw:-30}).prop('jars-e','act2-jars',[103.6,71],{yaw:10}).prop('bar','act3-barricade',[45,71.6],{face:[60,84]}).prop('knobs','act3-tag-rack',[18.6,84.6],{face:[26,84]});
k.prop('lamp-w','act3-paper-lamp',[15.6,90]).prop('lamp-e','act3-paper-lamp',[109.6,97]).prop('lamp-pond','act2-lantern-post',[104.6,52.8]).prop('lamp-back','act2-lantern-post',[26.6,31.4]).prop('isle-table','act3-soban',[100.4,52.6]);
for(const [i,[x,y,z,yaw]] of [[14,126,2.4,0],[46,127,2.2,0],[78,127,2.2,0],[110,126,2.4,0],[-7,70,4.6,90],[-7,102,3.6,90],[140,74,4.8,90],[140,104,3.6,90],[20,-4,10.6,0],[112,-4,10.6,0],[50,-9,11.6,0],[82,-9,11.6,0],[-34,40,8,90],[164,44,8,90]].entries())lay('city-'+i,i%2?'act3-quarter-b':'act3-quarter-a',x,y,z,yaw);
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:4,scale:[.9,1.4],slope:[0,46],way:[4,60],limit:26,density:(x,y)=>y<22&&(x<48||x>86)||x<30&&y<48?.5:0});
k.brush({density:.5,where:(x,y)=>y<34&&(x<46||x>88)});

k.anchors({part:[31.6,57],start:[14,95],'start-b':[12.4,97],'start-east':[113,93.6],'start-east-b':[115,92],screen:[29,71],sluice:[110.2,55.8],mid:[66,80],court:[66,51],terrace:[66,32],box:[62,30.4],pond:[101,51.4],isle:[104.6,44.6],gather:[62,53],exit:[24,27.6],out:'exit',
  west:[18,72],'east-door':[113.6,80],'way-out':[18,99],'way-e':[106,98],
  'fire-gate':[66,67.6],'fire-mid':[66,83],'fire-w':[50,53],'fire-e':[82,53],'fire-hall':[66,45],'fire-late-w':[42.6,78.4],'fire-late-e':[90,79],
  'trace-knobs':[19.6,86],'trace-shelf':[72.6,31.2],'trace-isle':[101.8,51.6],'trace-rank':[70.4,52]});
k.actor('npc-gwakjin',[24,80],{role:'NPC',look:[30,80]}).actor('soldier-1',[21.8,81.4],{role:'NPC',look:[24,80]}).actor('townswoman-1',[16.4,66.6],{role:'NPC',look:[24,68]}).actor('townelder-1',[16.4,70.6],{role:'NPC',look:[24,70]}).actor('townsman-2',[115,77.4],{role:'NPC',look:[108,78]}).actor('townswoman-2',[115,83],{role:'NPC',look:[108,82]});
k.actor('west-guard',[28.4,66],{kind:'sealGuard',level:17,role:'A1',look:[22,84]}).actor('west-ledger',[25,63.4],{kind:'ledgerGhost',level:17,role:'A1',look:[22,84]}).actor('west-lantern',[31,82],{kind:'lantern',level:17,role:'A1',look:[20,86]});
k.actor('east-guard',[107,65],{kind:'sealGuard',level:17,role:'A2',look:[108,80]}).actor('east-drowned',[102.6,51.4],{kind:'drowned',level:17,role:'A2',look:[108,60]}).actor('east-drowned-b',[109.4,50.6],{kind:'drowned',level:17,role:'A2',look:[108,60]}).actor('east-ghost',[104,83],{kind:'ghost',level:17,role:'A2',look:[112,90]});
k.actor('mid-guard',[59,76],{kind:'sealGuard',level:17,role:'B1',look:[44,79]}).actor('mid-guard-b',[74,76],{kind:'sealGuard',level:17,role:'B1',look:[90,79]}).actor('mid-archer',[73,87],{kind:'sealArcher',level:17,role:'B1',look:[88,80]});
k.actor('main-guard',[60,48],{kind:'sealGuard',level:17,role:'B2',look:[46,52]}).actor('main-guard-b',[73,48],{kind:'sealGuard',level:17,role:'B2',look:[88,52]}).actor('main-archer',[58,32.6],{kind:'sealArcher',level:17,role:'B2',look:[60,54]}).actor('main-archer-b',[75,32.6],{kind:'sealArcher',level:17,role:'B2',look:[74,54]}).actor('main-ledger',[66,33.6],{kind:'ledgerGhost',level:17,role:'B2',look:[66,54]});
k.spawn('hunt/0',[34,79],{kind:'human',level:17,role:'S1'}).spawn('hunt/1',[22,63],{kind:'ghost',level:17,role:'S1'}).spawn('hunt/2',[30,86],{kind:'shade',level:17,role:'S1'});
k.spawn('last/0',[45,41],{kind:'ghost',level:17,role:'S2'}).spawn('last/1',[52,45],{kind:'human',level:17,role:'S2'}).spawn('last/2',[84,45],{kind:'shade',level:17,role:'S2'});
k.rest([6,106,3.6],{practice:false,name:'관아 서쪽 담 밑',size:6});
k.walk('start','west','screen','mid','court').walk('start-east','sluice','pond','isle').walk('start-east','mid').walk('pond','court','terrace','box').walk('screen','court').walk('court','exit');
await k.build();
