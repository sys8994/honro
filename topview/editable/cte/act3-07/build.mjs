// 27장 · 검은 집하장. The far end of the stores hangs over a gulf nobody has
// sounded. The roads across were hoisted up when the place was shut, and each
// still hangs by a rope tied to a post: let it down and it lies across.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const SOUTH=6,NORTH=6,DOCK=2,MID=11,WIN=9,TOP=16;
const k=chapter({stage:27,title:'검은 집하장',size:[128,120],play:[8,12,120,108],cave:true,campaign:{behaviors:{
  'pillar-archer':keep('pillar',5),'north-guard':keep('north',8),'north-guard-b':keep('north',8),'north-archer':keep('north',11),
  'dock-drowned':wait(13,'hunt','dock'),'dock-drowned-b':wait(13,'hunt','dock'),'dock-ghost':wait(14,'hunt','dock'),'east-ledger':keep('east',10),
  'mid-lantern':keep('mid',10),'mid-mourner':wait(12,'hunt','mid'),'top-guard':keep('top',10),'top-archer':keep('top',12),'top-mourner':wait(12,'hunt','top')}}});

k.cave('depot',{floor:4,wall:36,shape:[{line:[[20,94,12],[56,95,14],[96,90,14]]},{line:[[24,68,16],[58,66,24],[98,70,18]]},{line:[[26,44,14],[60,42,16],[96,42,16]]},{line:[[104,34,9],[110,24,6]]},{line:[[110,58,7],[111,42,8]]}],soft:5,
  roof:{neck:6,hall:15,domes:[[58,66,34,26],[94,42,14,15]],press:[],teeth:34,bare:[[60,89,10]],pillars:0,skylights:[{at:[84.9,35.8],r:1.7,long:1.5}]}});
k.shelf('south',[46,93,SOUTH],{shape:[{line:[[20,94,7],[46,94,8],[64,92,9]]}],lip:1.4,exact:true}).shelf('pillar',[58,66,SOUTH],{r:6,lip:.8,exact:true}).shelf('north',[60,43,NORTH],{shape:[{line:[[48,42,6.6],[72,43,7]]}],lip:1.4,exact:true});
k.shelf('dock',[98,87,DOCK],{shape:[{line:[[90,87,7],[104,86,7.4]]}],lip:1.6,exact:true}).shelf('east',[98,57,DOCK],{shape:[{line:[[92,56,5.6],[103,56,5.6]]}],lip:1.4,exact:true});
k.shelf('mid',[28,40,MID],{shape:[{line:[[24,38,7],[32,41,6.6]]}],lip:1.3,exact:true}).shelf('window',[16,64,WIN],{r:4.6,lip:1.2,exact:true}).shelf('top',[92,36,TOP],{shape:[{line:[[84,35,6.4],[99,36,7]]}],lip:1.3,exact:true}).shelf('out',[110,25,TOP],{r:4.4,lip:1.4});
k.trail('to-dock',[[70,92,SOUTH],[78,95,4.6],[86,92,2.8],[92,89,DOCK]],{half:2,shoulder:1.8,paved:true});
k.trail('to-mid',[[45,44,NORTH],[41,47.6,7.4],[36,47,9.4],[33,42,MID]],{half:1.8,shoulder:1.6,paved:true});
k.trail('to-window',[[23,45,MID],[18,51,10.4],[14.6,57,9.6],[15,62,WIN]],{half:1.5,shoulder:1.4});
k.trail('to-top',[[74,41,NORTH],[79,45.6,8.4],[86,47.4,11],[93,46.6,13.6],[97,41.6,TOP]],{half:1.8,shoulder:1.6,paved:true});
k.trail('east-up',[[107,59,DOCK],[113,54,4.6],[113.6,47,8],[111,40.6,11.2],[106,38.4,13.6],[101.6,38,TOP]],{half:1.7,shoulder:1.5,paved:true}).trail('exit-way',[[101,33,TOP],[106,28.6,TOP],[110,25,TOP]],{half:1.9,shoulder:1.4});
// The gulf. It has no floor that a lamp has ever found.
const run=[[27,68,7],[42,67,11],[58,66,16],[74,67,12],[97,71.6,5.3],[112,71,5]];
const deep=(x,y)=>{let d=1e9;for(let i=0;i<run.length-1;i++){const [ax,ay,ar]=run[i],[bx,by,br]=run[i+1],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));d=Math.min(d,Math.hypot(x-ax-dx*t,y-ay-dy*t)-(ar+(br-ar)*t));}return Math.max(d,6.4-Math.hypot(x-58,y-66));};
k.touch((x,y,z)=>{const d=deep(x,y);return d<0?Math.min(z,z-(z+24)*smooth(-d,0,2.6)):z;});

for(const [id,at,flag] of [['deck-a',[58,76.8,SOUTH],'a'],['deck-b',[58,55.2,NORTH],'b'],['deck-c',[97,71.4,DOCK],'c']])
  k.prop(id+'-up','act3-deck-high',at.slice(0,2),{yaw:90,pad:false,airborne:true,z:at[2],state:{flag:'down-'+flag,is:false}}).prop(id,'act3-deck-down',at.slice(0,2),{yaw:90,pad:false,airborne:true,z:at[2],state:{flag:'down-'+flag,is:true}});
k.prop('cleat-a','act3-cleat',[53.4,84.6],{yaw:0}).prop('cleat-b','act3-cleat',[62,63.2],{yaw:0}).prop('cleat-c','act3-cleat',[91.6,81.8],{yaw:0});
for(const [id,at,face] of [['stake-mid-a',[24,87.4],[24,60]],['stake-mid-b',[29,44.6],[30,60]]])k.prop(id,'act3-stake',at,{face});

k.prop('dock-frame','cave-hoist',[106.6,88],{yaw:270}).prop('north-store','act3-storehouse',[62,36.6],{face:[62,60]}).prop('mid-room','act3-watch-room-cold',[26,34],{face:[27,50]}).prop('hoist-s','cave-hoist',[69,86.6],{yaw:0}).prop('hoist-n','cave-hoist',[50.6,38.4],{yaw:0}).prop('wheel','act2-sluice-wheel',[13.6,63.4],{face:[22,68]});
for(const [i,[x,y,z]] of [[34,97.6,SOUTH],[40,97.6,SOUTH],[46,97.6,SOUTH],[58,84.6,SOUTH],[52,88.6,SOUTH],[58,88.6,SOUTH],[58,46.8,NORTH],[52,42.8,NORTH],[58,42.8,NORTH],[64,42.8,NORTH],[97,81,DOCK],[94,85,DOCK],[100,85,DOCK],[97,60.4,DOCK],[90,36,TOP],[96,36,TOP],[90,32,TOP]].entries())k.work('flags-'+i,[x,y],z,{stone:['act3-paving']},{face:[x,y+20],part:'flags'});
for(const [i,[x,y,yaw,a]] of [[30,91,20,'a'],[38,90,-30,'b'],[44,98.6,60,'a'],[66,96,10,'b'],[72,88.6,40,'a'],[54.6,68.6,30,'a'],[61.4,69.4,-20,'b'],[68,45.6,15,'b'],[71.6,38.6,50,'a'],[54,37.4,-15,'a'],[88,90.6,25,'b'],[106,82.6,-35,'a'],[101,55,20,'b'],[92,53,70,'a'],[84,31.6,15,'b'],[33,37,-20,'a']].entries())k.prop('goods-'+i,'act3-goods-'+a,[x,y],{yaw});
k.prop('cart-a','act3-load-cart',[24,98.4],{yaw:80}).prop('cart-b','act3-fallen-cart',[78,90.8],{yaw:30}).prop('tags','act3-tag-rack',[91,86.4],{face:[96,78]}).prop('spoons','act3-spoons',[66.6,40.6],{face:[64,50]}).prop('desk','act3-desk',[30.6,36.6],{face:[29,46]}).prop('shelf','act3-bookshelf-fallen',[21,36.4],{face:[26,46]});
// One seam of daylight, and what has grown in it.
k.prop('bowls','act3-bowl-tree',[84.4,38.4],{scale:1.5}).prop('bowls-b','act3-soban',[86.4,40.2]);
for(const [i,[x,y]] of [[18,90],[33,95],[49.6,91],[65.6,86.4],[55.4,62.8],[52,46.4],[68,40],[91,83.6],[96,79.6],[94,59.4],[24,42.6],[19,60.6],[99,40],[90,30.6],[107,24]].entries())k.prop('lamp-'+i,i%3?'act2-lantern-post':'act3-paper-lamp',[x,y]);
k.twin('way-out',['cave-stone-gate-closed','cave-stone-gate-open'],[110.6,20.4],{face:[108,34],flag:'open'});
k.hang({on:'depot-roof',count:18}).scree({density:.35}).cavern({density:.35}).fungi({density:.2});

k.anchors({start:[18,95],south:[58,87],pillar:[58,66],north:[58,46],dock:[97,84],east:[97,58],mid:[29,41.6],dark:[17,65.4],top:[93,38],exit:[110,24.4],out:'exit',tree:[84.8,40.6],'cleat-a':[53.4,86],'cleat-b':[62,64.8],'cleat-c':[91.6,83.2],
  'mid-a':[24,89],'mid-b':[28.4,43.6],over:[62,82.6],'trace-tags':[91.4,85],'trace-spoons':[66.4,42.2],'trace-desk':[30.4,38.2],'trace-cart':[78.4,93]});
k.actor('yard-ghost',[42,94],{kind:'ghost',level:17,role:'A1',look:[20,95]}).actor('yard-cart',[50,96.4],{kind:'minecart',level:17,role:'A1',look:[20,95]}).actor('yard-shade',[56,91],{kind:'shade',level:17,role:'A1',look:[20,95]});
k.actor('pillar-archer',[56,64.4],{kind:'sealArcher',level:17,role:'A2',look:[58,88]});
k.actor('dock-drowned',[95.4,82],{kind:'drowned',level:17,role:'B1',look:[86,90]}).actor('dock-drowned-b',[102.6,83],{kind:'drowned',level:17,role:'B1',look:[88,90]}).actor('dock-ghost',[92,88],{kind:'ghost',level:17,role:'B1',look:[84,92]}).actor('east-ledger',[99.6,58.6],{kind:'ledgerGhost',level:17,role:'B1',look:[97,72]});
k.actor('north-guard',[55.6,48.2],{kind:'sealGuard',level:17,role:'B2',look:[58,66]}).actor('north-guard-b',[61.4,47.6],{kind:'sealGuard',level:17,role:'B2',look:[58,66]}).actor('north-archer',[60,40.8],{kind:'sealArcher',level:17,role:'B2',look:[58,66]});
k.actor('mid-lantern',[32,42.4],{kind:'lantern',level:17,role:'B3',look:[44,42]}).actor('mid-mourner',[24.4,40.4],{kind:'mourner',level:17,role:'B3',look:[36,42]});
k.actor('top-guard',[95,40],{kind:'sealGuard',level:17,role:'C1',look:[92,47]}).actor('top-archer',[88,34.8],{kind:'sealArcher',level:17,role:'C1',look:[90,47]}).actor('top-mourner',[99.4,35],{kind:'mourner',level:17,role:'C1',look:[104,40]});
k.spawn('after/0',[34,43.6],{kind:'shade',level:17,role:'S1'}).spawn('after/1',[22.6,42.4],{kind:'ghost',level:17,role:'S1'}).spawn('after/2',[52,43.6],{kind:'human',level:17,role:'S1'});
k.spawn('last/0',[104,32],{kind:'ghost',level:17,role:'S2'}).spawn('last/1',[90,40],{kind:'human',level:17,role:'S2'}).spawn('last/2',[100,42],{kind:'shade',level:17,role:'S2'});
k.rest([13,111,8],{practice:false,name:'석문 안쪽의 빈 하역칸',size:6});
k.walk('start','south').walk('start','dock').walk('north','mid','dark').walk('north','top','exit').walk('east','top','tree');
await k.build();
