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
  const n=(fbm(x*.05,y*.05,3,41)-.5),north=6+3.2*smooth(y,33.4,32.2)+5*smooth(y,17,4)+n*1.2;
  const sides=2.6*smooth(x,22,8)*(1-smooth(y,34,46))+1.6*smooth(x,100,114);
  return lerp(north+sides,Math.min(z,14+n*3),smooth(y,60,70));
});
k.shelf('yard',[50,44,YARD],{shape:[{line:[[26,45,7.4],[78,45,7.4]]}],lip:1.6}).shelf('terrace',[56,25,HIGH],{shape:[{line:[[34,24.4,7.2],[76,24.4,7.2]]}],lip:1.4,exact:true});
k.shelf('clerk-seat',[22,29,7.6],{r:6.4,lip:2.4}).shelf('garden-seat',[104.6,17,9.4],{r:5.6,lip:3});
k.shelf('garden',[96,28,7.6],{r:8.4,lip:3});
k.trail('gate-lane',[[14,48,YARD],[24,47,YARD],[36,46,YARD],[54,44,YARD],[74,46,YARD]],{half:2.4,paved:true});
k.trail('steps',[[56,40.4,YARD],[56,36.2,YARD+1.6],[56,31.2,HIGH]],{half:2.6,shoulder:.8,paved:true});
k.trail('west-steps',[[31,41,YARD],[29,36,7],[28.6,31,8.4],[33,26,HIGH]],{half:1.5});
k.trail('down',[[75,48,YARD],[76,56,4.9],[76,66,2.9],[76,76,1.1],[76,83,.2]],{half:2,shoulder:1,outside:true,paved:true});
k.trail('garden-way',[[78,28,HIGH],[85,27,8.6],[92,28,7.6]],{half:1.3,shoulder:1.4}).trail('garden-back',[[92,33,7.6],[88,40,6.8],[80,45,YARD]],{half:1.2,shoulder:1.6});
k.trail('aisle',[[34,95,0],[52,97,0],[72,96,0]],{half:2.6}).trail('haul',[[74,95,0],[90,93,.2],[101,89,.9],[109,86,1.6]],{half:2.2,shoulder:1.4});
k.paint((x,y,q,m)=>y<62&&q.slope<22?(x>84&&y<40?'grass':fbm(x*.10,y*.10,3,61)>.62&&q.way>3.4?'grass':q.way<2.4?'path':'dirt'):q.z<3.2&&y>74&&q.slope<24?(q.way<2.6&&x<82?'slate-weathered':'cave-sediment'):m);

// The house of records, and the hall where its books are aired.
k.prop('archive','act3-archive',[56,20.6],{face:[56,40]}).prop('airing-hall','act3-airing-hall',[36,21.6],{face:[38,40]}).prop('clerk-room','act3-watch-room',[74,21.4],{face:[70,40]}).prop('clerk-house','act3-tile-house-b-dark',[22,30],{face:[34,44]});
for(const [i,[x,y,yaw]] of [[36,41,4],[42,40.4,-3],[48,41.2,2],[64,40.8,-2],[69.6,41.6,5],[40,47.6,-4],[46.4,49,3],[60,49.4,-2],[66,48.6,4],[31,49,6]].entries())k.prop('airing-'+i,'act3-airing-books',[x,y],{yaw});
k.prop('shelf-out-a','act3-bookshelf',[44.4,34.9],{face:[44.4,48]}).prop('shelf-out-b','act3-bookshelf-b',[47.2,34.9],{face:[47.2,48]}).prop('shelf-out-c','act3-bookshelf-fallen',[66,36.4],{yaw:16});
k.prop('yard-lamp-a','act3-paper-lamp',[52.2,37.4]).prop('yard-lamp-b','act3-paper-lamp',[60,37.4]).prop('yard-lamp-c','act3-paper-lamp',[30,43]).prop('door-lamp','act2-lantern-post',[72.6,52.4]);
k.prop('gate-tall','act3-tall-gate',[18.6,47.8],{yaw:90});
for(const [i,[x,y,yaw]] of [[18.4,41.6,90],[18.4,38.4,90],[18.4,54.4,90],[86.6,21,90],[86.6,18,90],[86.6,33.2,90],[86.4,36.4,86],[70.4,55.4,90],[81.6,55.4,90]].entries())k.prop('wall-'+i,'act3-yard-wall'+(i%2?'-b':''),[x,y],{yaw});
// Beyond the wall: somebody's garden, one lamp, one tree.
k.prop('garden-tree','act3-maple-red',[98,25],{scale:1.6}).prop('garden-lamp','act3-paper-lamp',[95,29.2]).prop('garden-table','act3-soban',[93.6,27.4]).prop('garden-house','act3-tile-house-dark',[104.6,17.6],{face:[94,30]}).prop('garden-stone','act3-tomb-table',[99.4,30.4],{yaw:30}).prop('garden-jar','cave-jar',[101.8,27.6],{scale:.7});
// The store below: rows of shelves with an aisle between them.
for(const [i,[x,y]] of [[36,90.4],[39,90.4],[47,89],[50.4,88.6],[53.8,88.6],[57,89],[66,89.4],[69,89.6],[34,99.4],[37,100],[47.4,103.4],[57.6,103.6],[66,101.4]].entries())k.prop('stack-'+i,i%4===3?'act3-bookshelf-b':'act3-bookshelf',[x,y],{yaw:y>98?180:0});
k.prop('stack-fallen','act3-bookshelf-fallen',[64.6,97.6],{yaw:62}).prop('stack-fallen-b','act3-bookshelf-fallen',[40.6,97.4],{yaw:-28});
k.prop('desk','act3-desk',[50,94.6],{face:[50,104]}).prop('tags-below','act3-tag-rack',[30,92.6],{face:[38,98]}).prop('jars-below','cave-jar',[28.6,97.6]).prop('goods-below','act3-goods-b',[84,90.4],{yaw:20}).prop('goods-below-b','act3-goods-a',[92.4,96.4],{yaw:70}).prop('cart-below','act3-load-cart',[97.6,93.4],{yaw:24});
k.prop('lamp-below-a','cave-oil-lamp',[79.4,88.4]).prop('lamp-below-b','cave-oil-lamp',[80,97.6]).prop('lamp-below-d','cave-oil-lamp',[46.6,96]).prop('lamp-below-e','cave-oil-lamp',[62.4,99.8]).prop('desk-lamp','act3-paper-lamp',[53,94]).prop('lamp-below-c','cave-oil-lamp',[31.6,95.2]);

const wood=(id,o)=>k.scatter({id,of:{pine_a:55,pine_b:45},step:3.2,scale:[.86,1.3],slope:[0,46],...o});
wood('north-wood',{way:[4,60],limit:70,density:(x,y)=>y<13||x<12&&y<36||x>108&&y<60?.6:0,roofed:false});
k.brush({density:.6,where:(x,y)=>y<14||x>86&&y<44});

k.anchors({'open-sky':[58,13.4],start:[15,48],yard:[50,44],door:[75.4,52],desk:[50.6,96.8],'archive-front':[56,28],exit:[107.6,86.6],out:'exit',garden:[94,29],
  'trace-tags':[31.6,94.4],'trace-shelf':[65.6,38.2],'trace-ruts':[97,90.6],'trace-table':[94.2,28.4],stairs:[76,72],'store-foot':[76,86]});
k.actor('yard-ledger',[41,44],{kind:'ledgerGhost',level:14,role:'A1',look:[24,47]}).actor('yard-ledger-b',[57,46.4],{kind:'ledgerGhost',level:14,role:'A1',look:[30,46]}).actor('yard-ledger-c',[63,43.6],{kind:'ledgerGhost',level:14,role:'A2',look:[40,46]});
k.actor('yard-ledger-d',[34,49.4],{kind:'ledgerGhost',level:14,role:'A1',look:[20,47]}).actor('yard-guard',[70,45.4],{kind:'sealGuard',level:14,role:'A2',look:[40,46]}).actor('yard-guard-b',[67,49.6],{kind:'sealGuard',level:14,role:'A2',look:[40,46]});
k.actor('yard-human',[46,45],{kind:'human',level:14,role:'A1',look:[24,47]}).actor('yard-ghost',[52,49.6],{kind:'ghost',level:14,role:'A1',look:[30,47]});
k.actor('terrace-archer',[48,29.4,HIGH],{kind:'sealArcher',level:14,role:'B1',look:[38,46]}).actor('terrace-archer-b',[65.6,29.4,HIGH],{kind:'sealArcher',level:14,role:'B1',look:[50,46]}).actor('terrace-guard',[56,30.6,HIGH],{kind:'sealGuard',level:14,role:'B1',look:[56,44]});
k.actor('stair-guard',[74.8,54.6],{kind:'sealGuard',level:14,role:'B2',look:[66,46]}).actor('stair-ledger',[78.6,49.6],{kind:'ledgerGhost',level:14,role:'B2',look:[62,46]});
k.actor('vault-ledger',[70.6,93],{kind:'ledgerGhost',level:14,role:'C1',look:[76,82]}).actor('vault-ledger-b',[58,96.6],{kind:'ledgerGhost',level:14,role:'C1',look:[74,88]}).actor('vault-ghost',[66,95],{kind:'ghost',level:14,role:'C1',look:[76,84]});
k.actor('vault-guard',[54.4,94.6],{kind:'sealGuard',level:14,role:'C2',look:[72,92]}).actor('vault-guard-b',[53.6,99.4],{kind:'sealGuard',level:14,role:'C2',look:[72,94]});
k.actor('deep-shade',[36,95.4],{kind:'shade',level:14,role:'C3',look:[50,97]}).actor('deep-ledger',[38.6,94],{kind:'ledgerGhost',level:14,role:'C3',look:[50,97]});
k.spawn('from-dock/0',[101,90],{kind:'sealGuard',level:14,role:'S1'}).spawn('from-dock/1',[103.4,86.4],{kind:'sealArcher',level:14,role:'S1'}).spawn('from-dock/2',[94,94],{kind:'ghost',level:14,role:'S1'}).spawn('from-dock/3',[98.6,86.6],{kind:'human',level:14,role:'S1'});
k.rest([30,3.6,11.6],{name:'문서고 담 밑',size:7});
k.walk('start','yard','door','stairs','store-foot','desk','exit').walk('yard','archive-front','garden','door').walk('desk','trace-tags');
await k.build();
