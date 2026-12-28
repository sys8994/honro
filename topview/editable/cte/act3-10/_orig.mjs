// 30장 · 남겨진 길. The river at its widest and the first white frost. One boat, two
// crossings. Downstream lies half of a bridge of boats; it still reaches the bar.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,fbm,nearest}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const YARD=3.6,QUAY=1.5;
const k=chapter({stage:30,title:'남겨진 길',size:[146,120],play:[8,8,138,110],campaign:{behaviors:{
  'quay-drowned':keep('pier',12),'quay-drowned-b':keep('pier',12),'quay-ghost':keep('pier',14),'quay-shade':wait(14,'hunt','pier'),'yard-human':wait(15,'hunt','yard'),'yard-human-b':wait(15,'hunt','yard'),'yard-hound':wait(16,'hunt','yard'),
  'bar-drowned':wait(8),'west-guard':keep('west',13),'west-archer':keep('west',18),'west-human':wait(13,'hunt','west')}}});

k.mass([[0,0,9],[73,0,10],[146,0,11],[0,14,4],[73,13,3.6],[146,14,5],[0,26,-1.8],[146,26,-1.8],[0,52,-1.9],[146,52,-1.7],[0,66,.2],[73,66,.4],[146,66,1],[0,78,3.2],[73,80,YARD],[146,78,4.6],[0,98,4.6],[73,98,4.2],[146,98,6],[0,120,7],[146,120,8.4]]);
k.grain({relief:1.8,swell:.9,rib:.7,bed:.4});
k.shelf('yard',[74,84,YARD],{shape:[{line:[[46,85,7],[74,85,8],[102,84,7]]}],lip:2.6}).shelf('quay',[74,67,QUAY],{shape:[{line:[[52,67.4,5],[76,66.6,5.6],[98,67.6,4.8]]}],lip:1.6,exact:true});
k.shelf('west',[22,80,4.2],{shape:[{line:[[20,82,6],[30,78,5]]}],lip:3}).shelf('tavern-seat',[112,76,3.8],{shape:[{line:[[109,75,5.4],[116,76,5.4]]}],lip:2.4}).shelf('far',[76,14,2.2],{shape:[{line:[[62,13,6],[92,13,6]]}],lip:2.4});
k.trail('road',[[132,88,5.4],[122,87,4.9],[112,85.6,4],[100,84,YARD]],{half:2.4,paved:true}).trail('ramp',[[74,79,YARD],[74.6,75.6,2.7],[75,71,QUAY]],{half:3,shoulder:.8,paved:true}).trail('ramp-e',[[97,79,YARD],[99,75.4,2.6],[97,70.6,QUAY]],{half:2,shoulder:1,paved:true});
k.trail('to-west',[[48,84,YARD],[38,82,3.9],[30,80,4.2]],{half:2.2,paved:true}).trail('to-bridge',[[52,70,QUAY],[45,70,1.6],[38.6,67.6,1.5]],{half:2,shoulder:1.4}).trail('old-road',[[22,81,4.2],[14.6,86,4.8],[11,94,5.4]],{half:2.1,paved:true});
k.trail('far-road',[[92,14,2.2],[104,11.4,3.6],[118,8,5.8]],{half:2});
k.pond('river',{shape:[{line:[[-5,41,18],[40,39,18],[80,39,18.6],[151,40,20]]}],level:0,depth:2,shore:3,flow:[-.20,0]});
const isle=[[20,38,1.05],[28,37,1.15],[35,38.6,1.0]],boats=[[37,58.2],[36.1,54],[35.2,49.4],[34.4,45.4],[29,27],[27.76,20.95]],land=[[38.6,67.6,1.5],[37.5,62.4,1.2]];
k.touch((x,y,z)=>{if(Math.abs(x-74)<2.9&&y>55.9&&y<64)return QUAY;const n=(fbm(x*.26,y*.26,3,91)-.5)*1.6,up=(q,h,half,soft)=>lerp(z,Math.max(z,h),1-smooth(q.d+n,half,half+soft));const h=Math.max(up(nearest(isle,x,y),nearest(isle,x,y).row[2],4.4,5),up(nearest(land,x,y),nearest(land,x,y).row[2],2.2,2.4));return boats.some(([a,b])=>Math.abs(x-a)<4.8&&Math.abs(y-b)<1.75)?Math.min(h,-.7):h;});
k.paint((x,y,q,m)=>q.wet<.4?m:y<52&&y>28?(fbm(x*.13,y*.13,3,7)>.55?'grass':'dirt'):q.slope<22&&y>58&&y<96?(q.way<2.6||y<73&&x>46?'path':fbm(x*.09,y*.09,3,13)>.54?'grass':'dirt'):m);

// The landing: cut stone along the water, a stone pier, the boat's berth at its end.
for(let i=0;i<9;i++)k.work('wharf-'+i,[50+i*6,62.1],QUAY-1.9,{stone:['act3-revet-low']},{face:[50+i*6,40],floor:true,part:'bank'});
for(let i=0;i<8;i++){const x=48+i*6.2;if(Math.abs(x-74)<4||Math.abs(x-98)<3)continue;k.work('bank-'+i,[x,75.2],QUAY-1.5,{stone:['act3-revet']},{face:[x,40],floor:true,part:'bank'});}
for(const [i,[x,y,yaw]] of [[71.7,59.2,-90],[76.3,59.2,90]].entries())k.work('pier-side-'+i,[x,y],QUAY-1.9,{stone:['act3-revet-low']},{face:[x+(yaw>0?20:-20),y],floor:true,part:'bank'});
k.work('pier-end',[74,56.2],QUAY-1.9,{stone:['act3-revet-low']},{face:[74,20],floor:true,part:'bank'});
k.work('ferry',[79.6,55.2],-.14,{hull:['act3-ferry']},{part:'bank',face:[79.6,30],stand:true,state:{flag:'away',is:false}});
k.work('boat-old',[90,55.4],-.14,{hull:['act3-ferry']},{face:[60,56],stand:true}).prop('boat-dry','act3-ferry',[56,70.6],{yaw:84,scale:.8});
// 배다리: six boats are still in line; the seventh went down the river long ago.
k.bridge('boat-bridge',[37.7,62.4,1.25],[33.7,41.8,1.25],{style:'cave-timber',width:3.2});
for(const [i,[x,y]] of [[37,58.6],[36.1,54],[35.2,49.4],[34.4,45]].entries())k.work('under-'+i,[x,y],-.15,{hull:['act3-ferry']},{face:[x+20,y+3.9],part:'bridge'});
for(const [i,[x,y]] of boats.slice(4).entries())k.work('pontoon-n'+i,[x,y],-.12,{hull:['act3-pontoon']},{face:[x+20,y+4.1],floor:true,part:'pontoon'});
k.prop('gate-red','act3-red-gate',[38.8,69.6],{yaw:12});
// Thirteen poles. Two of them are small.
const poles=[[18.6,36.4],[20.8,38.9],[22.4,35.6],[24.2,38.2],[26,34.8],[27.6,37.4],[29.4,34.9],[30.8,38.1],[32.8,35.8],[21.4,41.0],[27.2,40.6]];
poles.forEach(([x,y],i)=>k.prop('pole-'+i,i%3===1?'act3-sotdae-b':'act3-sotdae-a',[x,y],{yaw:(i*7)%22-100}));k.prop('pole-11','act3-sotdae-small',[24.6,41.2],{yaw:-96}).prop('pole-12','act3-sotdae-small',[25.5,41.7],{yaw:-88});
// The ferry village: a tavern, a warehouse, people's houses with their backs to the hill.
k.prop('tavern','act3-tile-house',[112,74.4],{face:[104,84]}).prop('granary','act3-storehouse',[61,93.6],{face:[61,60]}).prop('shop','act3-shop',[86,93.4],{face:[86,60]}).prop('house-a','act2-house-a',[46,95.6],{face:[46,60]}).prop('house-b','act2-house-b',[100,96],{face:[96,60]}).prop('house-c','act2-house-c',[116.6,97.4],{face:[108,60]});
k.prop('pavilion','act2-pavilion',[126,72],{face:[96,56]}).prop('watch','act3-watch-room',[57,81.6],{face:[68,88]});
k.prop('table','act2-set-table',[107.6,80],{yaw:20}).prop('jars','act2-jars',[118,81.4],{yaw:10}).prop('nets','act2-drying-rack',[93,72.6],{yaw:4}).prop('cart-a','act3-load-cart',[66.6,81],{yaw:64}).prop('cart-b','act3-fallen-cart',[88,80.4],{yaw:-24}).prop('spoons','act3-spoons',[67.4,72.6],{face:[72,60]});
for(const [i,[x,y,yaw]] of [[70,71.6,10],[64,71.4,40],[82,71.6,-14],[60.4,66,70],[90.6,68.6,20],[79.6,87.6,40],[52.4,87.6,10],[94.6,86.4,-30]].entries())k.prop('goods-'+i,i%3===1?'act3-goods-b':'act3-goods-a',[x,y],{yaw});
for(const [i,[x,y]] of [[66,64.4],[70,60.4],[82.6,64.2]].entries())k.prop('screen-'+i,i===1?'act2-cairn':'act3-barricade',[x+(i===1?14:0),y+(i===1?8:0)],{face:[x,20]});
k.prop('fire-a','act3-brazier',[69.6,67]).prop('fire-b','act3-brazier',[80.6,82.6]).prop('lamp-a','act2-lantern-post',[72,64]).prop('lamp-b','act2-lantern-post',[104.6,76.6]).prop('lamp-c','act3-paper-lamp',[107,78]).prop('lamp-d','act2-lantern-post',[36,70.6]).prop('lamp-far','act2-lantern-post',[70,12.6]).prop('lamp-far-b','act2-lantern-post',[84,12]);
k.prop('hut-far','act2-house-a',[78,9.4],{face:[78,30]}).prop('stone-w','act3-stele',[16.8,78.6],{yaw:-20}).prop('banner-w','act3-banner-torn',[26.4,75.4],{yaw:0}).prop('armour-w','act3-fallen-armour',[29.6,84.4],{yaw:30});
k.scatter({id:'willow',of:{'act2-willow-old':100},step:15,scale:[.8,1.15],slope:[0,26],way:[4,40],limit:7,density:(x,y)=>y>62&&y<76&&(x>112||x<30&&x>10)||y<18&&y>9&&(x<56||x>98)?.8:0});
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:3.6,scale:[.9,1.45],slope:[0,46],way:[4.4,60],limit:52,density:(x,y)=>y<9||y>101||x>132||x<9?.7:0});
k.brush({density:.6,where:(x,y)=>x<44||x>104||y>90||y<20});

k.anchors({start:[122,87],yard:[88,85],crowd:[70,86],'crowd-b':[60,85],pier:[74,66.4],dock:[74.6,58],'by-boat':[75.4,59.6],west:[26,79.6],far:[74,14.4],'far-b':[84,15],'far-road':[96,13.4],bridge:[38.6,66.4],bar:[27,38.8],small:[24.4,39.8],tavern:[107.6,78],exit:[11.6,93],out:'exit','ferryman':[68.6,65],
  wave:[56,66],'trace-table':[107.4,81.6],'trace-spoons':[68.8,71.4],'trace-gate':[39.4,71.6]});
k.actor('npc-yeonsil',[75,57.6],{role:'NPC',look:[74,80]}).actor('npc-gwakjin',[74,83.4],{role:'NPC',look:[74,60]}).actor('npc-boatman',[70.6,64.6],{role:'NPC',look:[74,72]});
const folk=[['townselder-1'],['townelder-1',68,84.6],['townswoman-1',69.6,86.4],['towngirl-1',70.9,87],['townsman-1',67,86.8],['townsman-2',63,84.4],['townswoman-2',61.6,86],['towngirl-2',60.4,87.2],['townelder-2',59.4,84.6]].slice(1);
for(const [id,x,y] of folk)k.actor(id,[x,y],{role:'NPC',look:[74,70]});
k.actor('quay-drowned',[69,69],{kind:'drowned',level:18,role:'A1',look:[80,84]}).actor('quay-drowned-b',[80,66.6],{kind:'drowned',level:18,role:'A1',look:[84,84]}).actor('quay-ghost',[86.4,66],{kind:'ghost',level:18,role:'A1',look:[90,84]}).actor('quay-shade',[92,70],{kind:'shade',level:18,role:'A1',look:[96,84]});
k.actor('yard-human',[92.6,83],{kind:'human',level:18,role:'A1',look:[116,86]}).actor('yard-human-b',[86,82.4],{kind:'human',level:18,role:'A1',look:[116,86]}).actor('yard-hound',[96,88.4],{kind:'lantern',level:18,role:'A1',look:[116,86]});
k.actor('bar-drowned',[31.4,39],{kind:'drowned',level:18,role:'B1',look:[34,48]}).actor('west-guard',[33,80],{kind:'sealGuard',level:18,role:'B2',look:[56,82]}).actor('west-archer',[25,82],{kind:'sealArcher',level:18,role:'B2',look:[56,82]}).actor('west-human',[29,76.6],{kind:'human',level:18,role:'B2',look:[56,82]});
k.spawn('one/0',[62.4,66.6],{kind:'drowned',level:18,role:'S1'}).spawn('one/1',[56,68],{kind:'drowned',level:18,role:'S1'}).spawn('one/2',[92,66.4],{kind:'drowned',level:18,role:'S1'}).spawn('one/3',[101,81.6],{kind:'ghost',level:18,role:'S1'}).spawn('one/4',[52,83],{kind:'shade',level:18,role:'S1'});
k.spawn('two/0',[88,64.4],{kind:'drowned',level:18,role:'S2'}).spawn('two/1',[60,64.6],{kind:'drowned',level:18,role:'S2'}).spawn('two/2',[96,82],{kind:'sealGuard',level:18,role:'S2'}).spawn('two/3',[104,85],{kind:'sealArcher',level:18,role:'S2'}).spawn('two/4',[50,86],{kind:'human',level:18,role:'S2'}).spawn('two/5',[46.4,83.6],{kind:'human',level:18,role:'S2'});
k.rest([141,90,5.6],{name:'나루가 내려다보이는 고개',size:6});
k.walk('start','yard','crowd','pier','dock').walk('pier','west','exit').walk('bridge','bar').walk('pier','bridge').walk('start','tavern').walk('far','far-road');
await k.build();
