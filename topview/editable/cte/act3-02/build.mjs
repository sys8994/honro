// 22장 · 옛 장부. A yard where books lie out to dry, a house of records above it,
// and under both a stone store that nobody has aired for eighty years.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,fbm}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const YARD=6,HIGH=9.2; // the airing yard, the terrace of the archive
const k=chapter({stage:22,title:'옛 장부',size:[122,124],play:[10,10,112,114],cave:true,campaign:{behaviors:{
  'terrace-archer':keep('yard',27),'terrace-archer-b':keep('yard',27),'terrace-guard':keep('archive-front',8),
  'stair-guard':keep('door',7),'stair-ledger':keep('door',8),
  'vault-ledger':wait(15,'hunt','vault'),'vault-ledger-b':wait(15,'hunt','vault'),'vault-guard':keep('desk',9),'vault-guard-b':keep('desk',9),'vault-ghost':wait(14,'hunt','vault'),
  'deep-shade':wait(13,'hunt','deep'),'deep-ledger':wait(13,'hunt','deep')}}});

k.cave('vault',{floor:0,wall:16,run:3.4,rough:1.2,niches:0,soft:3,margin:3,shape:[{line:[[32,95,9.5],[52,98,11.5],[72,96,11]]},{line:[[72,96,8],[90,93,7]]},{line:[[76,83,5.2],[76,92,6]]}],
  roof:{neck:5.6,hall:8.2,domes:[[52,99,14,13]],skylights:[{at:[50,95],r:3.6,long:1.3}],open:[{line:[[10,30,40],[60,24,46],[112,30,40]]},{line:[[76,40,14],[76,62,5]]},{line:[[108,86,7],[124,84,9]]}],
    columns:[[43,92.4,1.05],[43,101.6,1.05],[61.4,92.4,1.05],[61.4,101.6,1.05]],teeth:0,pillars:0,ribs:.3,material:'limestone-dry'}});
k.grain({broken:0,swell:.35,rib:.6,bed:.2});
// The town's ground: level where it was built on, a low hill over the store.
k.form((x,y,z)=>{
  const n=(fbm(x*.05,y*.05,3,41)-.5),north=6+3.2*smooth(y,33.4,32.2)+4*smooth(y,15,2)+n*.6;
  const sides=2.6*smooth(x,22,8)*(1-smooth(y,34,46))+1.6*smooth(x,100,114);
  return lerp(north+sides,Math.min(z,14+n*3),smooth(y,60,70));
});
k.shelf('yard',[50,44,YARD],{shape:[{line:[[20,46,8.6],[80,46,8.6]]}],lip:1.4,exact:true}).touch((x,y,z)=>Math.abs(x-56)<2.8&&y>31.2&&y<37?Math.min(z,HIGH-.5-Math.max(0,y-31.8)*.58):z).shelf('terrace',[56,25,HIGH],{shape:[{line:[[21,24,9],[76,23.4,8.2]]}],lip:1.4,exact:true});
k.shelf('garden-seat',[104.6,17,9.4],{r:5.6,lip:3});
k.shelf('garden',[96,28,7.6],{r:8.4,lip:3});
k.trail('gate-lane',[[14,48,YARD],[24,47,YARD],[36,46,YARD],[54,44,YARD],[74,46,YARD]],{half:2.4,paved:true});

k.trail('down',[[75,48,YARD],[76,56,4.9],[76,66,2.9],[76,76,1.1],[76,83,.2]],{half:2,shoulder:1,outside:true,paved:true});
k.trail('garden-way',[[78,28,HIGH],[85,27,8.6],[92,28,7.6]],{half:1.3,shoulder:1.4}).trail('garden-back',[[92,33,7.6],[88,40,6.8],[80,45,YARD]],{half:1.2,shoulder:1.6});
k.trail('aisle',[[34,95,0],[52,97,0],[72,96,0]],{half:2.6}).trail('haul',[[74,95,0],[90,93,.2],[101,89,.9],[109,86,1.6]],{half:2.2,shoulder:1.4});
k.paint((x,y,q,m)=>y<62&&q.slope<22?(x>84&&y<40?'grass':fbm(x*.10,y*.10,3,61)>.62&&q.way>3.4?'grass':q.way<2.4?'path':'dirt'):q.z<3.2&&y>74&&q.slope<24?(q.way<2.6&&x<82?'slate-weathered':'cave-sediment'):m);

// The heart of the town. The yard is shut in by rows on three sides; the house
// of records stands on the axis with a hall to its left; behind them the
// town goes up the slope roof upon roof.
k.prop('archive','act3-archive',[56,19.8],{face:[56,40]}).prop('airing-hall','act3-airing-hall',[39.6,20.4],{face:[39.6,40]}).prop('clerk-row','act3-row-rooms',[74.2,20.2],{face:[74.2,40]}).prop('clerk-house','act3-tile-house-b-dark',[27.6,22.4],{face:[34,40]});
const lay=(id,asset,x,y,z,yaw=0)=>k.work(id,[x,y],z,{part:[asset]},{face:[x+Math.sin(yaw/57.3)*20,y+Math.cos(yaw/57.3)*20],part:id.split('-')[0]});
for(const [i,x] of [31,37,43,49].entries())k.work('bank-w'+i,[x+.6,32.5],HIGH-3.6,{stone:['act3-revet']},{face:[x+.6,60],floor:true,part:'bank'});
for(const [i,x] of [63,69,75,81].entries())k.work('bank-e'+i,[x-.4,32.5],HIGH-3.6,{stone:['act3-revet']},{face:[x-.4,60],floor:true,part:'bank'});
k.work('flight',[56,34.9],HIGH-3.6,{stone:['act3-flight']},{face:[56,60],floor:true,part:'bank'});
// A second gate halfway: a yard for people, a yard for papers.
k.work('gate-mid',[64.4,46],YARD-.08,{gate:['act3-inner-gate']},{face:[80,46],floor:true,part:'gate'});
for(const [i,y] of [35.2,38.2,52.6].entries())k.prop('mid-wall-'+i,'act3-yard-wall'+(i%2?'-b':''),[64.4,y],{yaw:90});
for(let i=0;i<9;i++)for(const [r,y] of [43.4,47.4].entries())lay(`flags-${i}-${r}`,'act3-paving',25+i*6+r*.4,y,YARD);
for(let i=0;i<7;i++)for(const [r,y] of [90.6,94.6,98.6].entries())if(r<2||i<5)lay(`flags-v${i}-${r}`,'act3-paving',36+i*6+r*.5,y,0);
for(let i=0;i<7;i++)lay('flags-t'+i,'act3-paving',38+i*6,27.4,HIGH);
for(const [i,[x,y,z,yaw]] of [[18,5,12.6,0],[49,3.4,13.4,0],[80,5,12.8,0],[110,4,12.4,0],[-7,18,8.8,90],[-8,50,6.4,90],[118,40,8,90]].entries())lay('city-'+i,i%2?'act3-quarter-b':'act3-quarter-a',x,y,z,yaw);
for(const [i,[x,y,yaw]] of [[36,41,4],[42,40.4,-3],[48,41.2,2],[69.6,41.6,5],[40,47.6,-4],[46.4,49,3],[60,49.4,-2],[70,49.6,4],[31,49,6]].entries())k.prop('airing-'+i,'act3-airing-books',[x,y],{yaw});
k.prop('shelf-out-a','act3-bookshelf',[44.4,34.9],{face:[44.4,48]}).prop('shelf-out-b','act3-bookshelf-b',[47.2,34.9],{face:[47.2,48]}).prop('shelf-out-c','act3-bookshelf-fallen',[68.6,36.6],{yaw:16});
k.prop('yard-lamp-a','act3-paper-lamp',[52.2,37.4]).prop('yard-lamp-b','act3-paper-lamp',[60,37.4]).prop('yard-lamp-c','act3-paper-lamp',[30,43]).prop('door-lamp','act2-lantern-post',[72.6,52.4]);
k.work('gate-inner',[18.2,47.8],YARD-.08,{gate:['act3-inner-gate']},{face:[40,47.8],floor:true,part:'gate'});
for(const [i,[x,y,yaw]] of [[29,55.6,0],[38,55.8,0],[47,55.8,0],[56,55.8,0],[65,55.6,0],[18.4,37.4,90],[86.6,19,90],[86.8,48,90]].entries())k.prop('wall-'+i,'act3-long-wall',[x,y],{yaw});
// Beyond the wall: somebody's garden, one lamp, one tree.
k.prop('garden-tree','act3-maple-red',[98,25],{scale:1.6}).prop('garden-lamp','act3-paper-lamp',[95,29.2]).prop('garden-table','act3-soban',[93.6,27.4]).prop('garden-house','act3-tile-house-dark',[104.6,17.6],{face:[94,30]}).prop('garden-stone','act3-tomb-table',[99.4,30.4],{yaw:30}).prop('garden-jar','cave-jar',[101.8,27.6],{scale:.7});
// The store below: rows of shelves with an aisle between them.
for(const [i,[x,y]] of [[36,90.4],[39,90.4],[47,89],[50.4,88.6],[53.8,88.6],[57,89],[66,89.4],[69,89.6],[34,99.4],[37,100],[47.4,103.4],[57.6,103.6],[66,101.4]].entries())k.prop('stack-'+i,i%4===3?'act3-bookshelf-b':'act3-bookshelf',[x,y],{yaw:y>98?180:0});
k.prop('stack-fallen','act3-bookshelf-fallen',[64.6,97.6],{yaw:62}).prop('stack-fallen-b','act3-bookshelf-fallen',[40.6,97.4],{yaw:-28});
k.prop('desk','act3-desk',[50,94.6],{face:[50,104]}).prop('tags-below','act3-tag-rack',[30,92.6],{face:[38,98]}).prop('jars-below','cave-jar',[28.6,97.6]).prop('goods-below','act3-goods-b',[84,90.4],{yaw:20}).prop('goods-below-b','act3-goods-a',[92.4,96.4],{yaw:70}).prop('cart-below','act3-load-cart',[97.6,93.4],{yaw:24});
k.prop('lamp-below-a','cave-oil-lamp',[79.4,88.4]).prop('lamp-below-b','cave-oil-lamp',[80,97.6]).prop('lamp-below-d','cave-oil-lamp',[46.6,96]).prop('lamp-below-e','cave-oil-lamp',[62.4,99.8]).prop('desk-lamp','act3-paper-lamp',[53,94]).prop('lamp-below-c','cave-oil-lamp',[31.6,95.2]);

const wood=(id,o)=>k.scatter({id,of:{pine_a:55,pine_b:45},step:3.2,scale:[.86,1.3],slope:[0,46],...o});
wood('north-wood',{way:[4,60],limit:70,density:(x,y)=>x>104&&y>12&&y<34?.5:0,roofed:false});
k.brush({density:.6,where:(x,y)=>y<14||x>86&&y<44});

k.anchors({'open-sky':[58,13.4],start:[24.6,47.8],yard:[50,44],door:[75.4,52],desk:[50.6,96.8],'archive-front':[56,28],exit:[107.6,86.6],out:'exit',garden:[94,29],
  'trace-tags':[31.6,94.4],'trace-shelf':[65.6,38.2],'trace-ruts':[97,90.6],'trace-table':[94.2,28.4],stairs:[76,72],'store-foot':[76,86]});
k.actor('yard-ledger',[41,44],{kind:'ledgerGhost',level:14,role:'A1',look:[24,47]}).actor('yard-ledger-b',[57,46.4],{kind:'ledgerGhost',level:14,role:'A1',look:[30,46]}).actor('yard-ledger-c',[58.8,43.6],{kind:'ledgerGhost',level:14,role:'A2',look:[40,46]});
k.actor('yard-ledger-d',[34,49.4],{kind:'ledgerGhost',level:14,role:'A1',look:[20,47]}).actor('yard-guard',[70,45.4],{kind:'sealGuard',level:14,role:'A2',look:[40,46]}).actor('yard-guard-b',[67,49.6],{kind:'sealGuard',level:14,role:'A2',look:[40,46]});
k.actor('yard-human',[46,45],{kind:'human',level:14,role:'A1',look:[24,47]}).actor('yard-ghost',[52,49.6],{kind:'ghost',level:14,role:'A1',look:[30,47]});
k.actor('terrace-archer',[48,29.4,HIGH],{kind:'sealArcher',level:14,role:'B1',look:[38,46]}).actor('terrace-archer-b',[65.6,29.4,HIGH],{kind:'sealArcher',level:14,role:'B1',look:[50,46]}).actor('terrace-guard',[56,30.6,HIGH],{kind:'sealGuard',level:14,role:'B1',look:[56,44]});
k.actor('stair-guard',[74.8,54.6],{kind:'sealGuard',level:14,role:'B2',look:[66,46]}).actor('stair-ledger',[78.6,49.6],{kind:'ledgerGhost',level:14,role:'B2',look:[62,46]});
k.actor('vault-ledger',[70.6,93],{kind:'ledgerGhost',level:14,role:'C1',look:[76,82]}).actor('vault-ledger-b',[58,96.6],{kind:'ledgerGhost',level:14,role:'C1',look:[74,88]}).actor('vault-ghost',[66,95],{kind:'ghost',level:14,role:'C1',look:[76,84]});
k.actor('vault-guard',[54.4,94.6],{kind:'sealGuard',level:14,role:'C2',look:[72,92]}).actor('vault-guard-b',[53.6,99.4],{kind:'sealGuard',level:14,role:'C2',look:[72,94]});
k.actor('deep-shade',[36,95.4],{kind:'shade',level:14,role:'C3',look:[50,97]}).actor('deep-ledger',[38.6,94],{kind:'ledgerGhost',level:14,role:'C3',look:[50,97]});
k.spawn('from-dock/0',[101,90],{kind:'sealGuard',level:14,role:'S1'}).spawn('from-dock/1',[103.4,86.4],{kind:'sealArcher',level:14,role:'S1'}).spawn('from-dock/2',[94,94],{kind:'ghost',level:14,role:'S1'}).spawn('from-dock/3',[98.6,86.6],{kind:'human',level:14,role:'S1'});
k.rest([95,6.4,11.6],{name:'문서고 담 밑',size:7});
k.walk('start','yard','door','stairs','store-foot','desk','exit').walk('yard','archive-front','garden','door').walk('desk','trace-tags');
await k.build();
