// 29장 · 현묵의 흔적과 한태록. A dam across the valley, and in the middle of it a
// gate of five arches with a hall on its deck. Below, a camp that has stood in its
// ranks for eighty years. Two leaves of the old gate stand on the dam: screens to
// shoot from behind, until somebody lets go of the rope.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,fbm,lerp}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const LOW=5,BERM=9,TOP=12.6,SILL=8.2,GX=66,GY=43;
const k=chapter({stage:29,title:'현묵의 흔적과 한태록',size:[134,124],play:[8,12,126,112],campaign:{behaviors:{
  'shield-a':keep('field',12),'shield-b':keep('field',12),'archer-a':keep('dam-w',9),'archer-b':keep('dam-e',9),
  'rear-guard':keep('berm-e',9),'rear-ledger':keep('berm-e',10),
  'camp-human':wait(12,'hunt','camp'),'camp-human-b':wait(12,'hunt','camp'),'camp-ghost':wait(13,'hunt','camp'),'stream-drowned':wait(12,'hunt','stream'),'stream-drowned-b':wait(12,'hunt','stream'),
  'npc-taerok':wait(9)}}});

k.form((x,y,z)=>{
  const n=fbm(x*.045,y*.045,3,51)-.5,valley=Math.min(1,smooth(Math.abs(x-66),40,62)),low=5+n*1.2-1.6*smooth(y,96,122),high=SILL-1+n*1.4;
  const base=lerp(high,low,smooth(y,45,52));return base+valley*(9+4*n)*(1-.55*smooth(y,70,112))+6*smooth(y,18,2);
});
k.grain({relief:2.4,swell:.9,rib:.8,bed:.5});
k.shelf('dam-west',[38,GY,TOP],{shape:[{line:[[20,GY,4],[52.4,GY,4]]}],lip:1.2,exact:true}).shelf('dam-east',[94,GY,TOP],{shape:[{line:[[79.6,GY,4],[112,GY,4]]}],lip:1.2,exact:true});
k.shelf('berm-west',[38,53,BERM],{shape:[{line:[[26,53.2,4],[48,53.2,4]]}],lip:1.6,exact:true}).shelf('berm-east',[94,53,BERM],{shape:[{line:[[84,53.2,4],[106,53.2,4]]}],lip:1.6,exact:true});
k.shelf('field-west',[38,78,LOW],{shape:[{line:[[26,70,8],[50,70,8]]},{line:[[24,88,8],[50,88,8]]}],lip:3}).shelf('field-east',[92,80,LOW],{shape:[{line:[[84,72,8],[104,72,8]]},{line:[[84,90,8],[108,90,8]]}],lip:3});
k.shelf('sunrise',[15,32,15.6],{r:4.6,lip:3}).shelf('up-out',[119,36,13.4],{r:5,lip:3}).shelf('low-out',[118,100,4.6],{r:5,lip:3});
k.trail('road',[[11,101,4.4],[20,95,4.8],[32,88,LOW],[46,82,LOW],[56,80,LOW]],{half:2.2,paved:true});
k.trail('west-up',[[24,74,LOW],[17.6,66,6.6],[20,57,8.4],[28,53,BERM]],{half:1.8,shoulder:1.8}).trail('east-up',[[108,76,LOW],[114,68,6.6],[113,58,8.4],[105,53,BERM]],{half:1.8,shoulder:1.8});
k.trail('to-sunrise',[[20,43,TOP],[14.4,42.8,12.9],[10,39,14],[9.8,34,15.2],[15,32,15.6]],{half:1.5,shoulder:1.8}).trail('to-out',[[112,43,TOP],[117.6,42.4,12.8],[119,36,13.4]],{half:1.8,shoulder:1.8}).trail('low-road',[[76,80,LOW],[92,84,LOW],[106,92,LOW],[118,100,4.6]],{half:2.1});
k.pond('reservoir',{shape:[{line:[[34,24,11],[66,26,13],[98,24,11]]},{line:[[66,30,9],[66,38.6,9]]}],level:SILL-.12,depth:2.2,shore:2,flow:[0,1]});
k.pond('race',{shape:[{line:[[66,52,8.8],[66,62,5.2],[66.6,74,4.2],[65.6,86,4.4],[67,100,5.2],[66,126,6.4]]}],level:3.3,depth:1.5,shore:1.4,flow:[0,1]});
k.touch((x,y,z)=>{const g=Math.abs(x-GX);if(g<9.7&&y>40&&y<47)return SILL-.06;if(g<10.4&&y>=47&&y<53)return Math.min(z,1.9);if(Math.abs(x-98.2)<3.2&&y>48.2&&y<54.4)return Math.min(z,TOP-.5-Math.max(0,y-48.7)*.58);return z;});
k.paint((x,y,q,m)=>q.wet<.2?m:q.slope<20&&y>39&&y<47?'path':q.slope<22&&y>48&&y<58?(fbm(x*.1,y*.1,3,31)>.58?'grass':'dirt'):q.slope<22&&y>62&&y<98?(fbm(x*.09,y*.09,3,33)>.52&&q.way>3?'grass':'dirt'):m);

const lay=(id,asset,x,y,z,yaw=0,o={})=>k.work(id,[x,y],z,{part:[asset]},{face:[x+Math.sin(yaw/57.3)*20,y+Math.cos(yaw/57.3)*20],part:id.split('-')[0],...o});
k.work('water-gate',[GX,GY],SILL,{gate:['act3-water-gate']},{face:[GX,90],floor:true,part:'gate'});
// Two courses of stone hold the dam: berm to crest, field to berm.
for(const s of [-1,1])for(let i=0;i<6;i++){const x=GX+s*(14.2+i*6);if([39.8,86.2,98.2].some(v=>Math.abs(x-v)<1))continue;lay(`bank-${s}${i}`,'act3-revet',x,47.7,BERM,0,{floor:true});}
for(const s of [-1,1])for(let i=0;i<5;i++)lay(`foot-${s}${i}`,'act3-revet',GX+s*(17+i*6),57.9,BERM-3.6,0,{floor:true});
lay('flight','act3-flight',98.2,51.8,BERM,0,{floor:true,part:'bank'});
// The leaves, and the posts their ropes are tied to.
for(const [id,x] of [['w',39.8],['e',86.2]]){const o={pad:false,airborne:true,z:BERM};k.prop(`leaf-${id}-up`,'act3-leaf-up',[x,51.8],{yaw:0,...o,state:{flag:'leaf-'+id,is:false}}).prop(`leaf-${id}`,'act3-leaf-down',[x,51.8],{yaw:0,...o,state:{flag:'leaf-'+id,is:true}});}
k.prop('rope-w','act3-cleat',[45.2,44.8],{yaw:0}).prop('rope-e','act3-cleat',[91.6,44.8],{yaw:0});
k.bridge('low-bridge',[59.6,80,LOW],[72.4,80,LOW],{style:'cave-timber',width:3});
// The camp: two ranks of tents each side of a lane, a table for one before every door.
const table=(i,x,y)=>k.prop('table-'+i,'act3-soban',[x,y],{yaw:(i*37)%90});
for(const [i,x] of [22,29.6,37.2,44.8].entries()){k.prop('tent-a'+i,i%3===1?'act3-tent-shut':'act3-tent',[x,70],{yaw:0});table(i,x+1.6,74.4);}
for(const [i,x] of [22,29.6,37.2].entries()){k.prop('tent-b'+i,i===2?'act3-tent-shut':'act3-tent',[x,94],{yaw:180});table(i+4,x-1.6,89.6);}
for(const [i,x] of [84,91.6,99.2].entries()){k.prop('tent-c'+i,i===1?'act3-tent-shut':'act3-tent',[x,71],{yaw:0});table(i+7,x+1.6,75.4);}
for(const [i,x] of [86,94].entries()){k.prop('tent-d'+i,'act3-tent',[x,96],{yaw:180});table(i+10,x+1.4,91.6);}
for(const [i,[x,y,a]] of [[52,75,'act3-banner'],[52,86,'act3-banner-torn'],[78.6,76,'act3-banner'],[78.6,87,'act3-banner-torn'],[54.4,42.4,'act3-banner'],[77.8,42.4,'act3-banner-torn'],[30,55,'act3-banner-torn'],[104,55,'act3-banner']].entries())k.prop('flag-'+i,a,[x,y],{yaw:(i%3-1)*8});
k.prop('rack-a','act3-spear-rack',[48.6,65],{yaw:0}).prop('rack-b','act3-spear-rack',[80.6,66],{yaw:0}).prop('rack-c','act3-spear-rack',[35,41.2],{yaw:0}).prop('fire-a','act3-brazier',[40.4,80]).prop('fire-b','act3-brazier',[88,81.6]).prop('fire-c','act3-brazier',[50.4,42]).prop('fire-d','act3-brazier',[81.8,42]);
k.prop('screen-a','act3-barricade',[54,70],{face:[46,84]}).prop('screen-b','act3-barricade',[56,88],{face:[46,84]}).prop('screen-c','act3-barricade',[77.6,69.6],{face:[90,82]}).prop('screen-d','act3-barricade',[33,55.2],{face:[36,72]}).prop('screen-e','act3-barricade',[92,55.6],{face:[92,74]});
k.prop('armour-a','act3-fallen-armour',[43,75.4],{yaw:50}).prop('armour-b','act3-fallen-armour',[95,86],{yaw:-30}).prop('goods-a','act3-goods-b',[17,86],{yaw:20}).prop('goods-b','act3-goods-a',[106.6,82],{yaw:-30}).prop('cart','act3-load-cart',[19,81.4],{yaw:80});
k.prop('watch-w','act3-watch-room-cold',[27,41.4],{face:[27,60]}).prop('tower-e','act3-hollow-tower',[107,42.4],{yaw:0}).prop('stake-mark','act3-stake',[95.6,41.2]).prop('stele-top','act3-stele-scratched',[12.2,31.2],{yaw:20}).prop('lamp-top','act2-lantern-post',[18,31.4]);
for(const [i,[x,y,z,yaw]] of [[-10,112,6,90],[-10,84,8,90],[34,132,1.6,0],[96,132,1.6,0]].entries())lay('city-'+i,i%2?'act3-quarter-b':'act3-quarter-a',x,y,z,yaw);
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:4,scale:[.9,1.5],slope:[0,46],way:[4,60],limit:44,density:(x,y)=>x<24&&y<74||x>112||y<16?.7:0});
k.brush({density:.8,where:(x,y)=>y>56||y<38});

k.anchors({start:[13,99],field:[53,79],camp:[36,81],stream:[58.6,75],'dam-w':[44,43],'dam-e':[88.6,43],'berm-w':[37,54],'berm-e':[105,54],gate:[66,43.2,SILL+4.5],'gate-w':[57.6,43,SILL+4.4],'gate-e':[74.4,43,SILL+4.4],mark:[94.6,43],'rope-w':[45.2,43.2],'rope-e':[91.6,43.2],'foot-w':[39.8,54.6],'foot-e':[86.2,54.6],sunrise:[14.6,32.4],
  'exit-up':[119,35],'exit-low':[118,100],out:'exit-up',exit:'exit-up','trace-table':[31.2,76],'trace-table-b':[93.2,77],'trace-stele':[13.8,33.6]});
k.actor('npc-taerok',[66,43.4,SILL+4.5],{kind:'taerok',level:18,role:'BOSS',look:[60,80]});
k.actor('shield-a',[50,77],{kind:'sealGuard',level:18,role:'A1',look:[30,88]}).actor('shield-b',[53,83],{kind:'sealGuard',level:18,role:'A1',look:[30,88]}).actor('archer-a',[38,43],{kind:'sealArcher',level:18,role:'B1',look:[38,80]}).actor('archer-b',[86,43],{kind:'sealArcher',level:18,role:'B1',look:[60,80]});
k.actor('camp-human',[33,79],{kind:'human',level:18,role:'A2',look:[20,94]}).actor('camp-human-b',[41,87],{kind:'human',level:18,role:'A2',look:[20,94]}).actor('camp-ghost',[27,79],{kind:'ghost',level:18,role:'A2',look:[18,94]});
k.actor('stream-drowned',[58,71],{kind:'drowned',level:18,role:'A2',look:[50,82]}).actor('stream-drowned-b',[73.6,88],{kind:'drowned',level:18,role:'A2',look:[60,82]}).actor('rear-guard',[94,54],{kind:'sealGuard',level:18,role:'B2',look:[90,76]}).actor('rear-ledger',[106,53],{kind:'ledgerGhost',level:18,role:'B2',look:[96,76]});
k.spawn('rear/0',[52,43],{kind:'sealGuard',level:18,role:'S1'}).spawn('rear/1',[32.6,43],{kind:'sealGuard',level:18,role:'S1'}).spawn('rear/2',[104,79],{kind:'human',level:18,role:'S1'}).spawn('rear/3',[88,86],{kind:'ghost',level:18,role:'S1'});
k.rest([5,108,4],{name:'봉문군 진영 아래 바위 밑',size:6});
k.walk('start','camp','field','berm-w').walk('field','stream').walk('start','berm-e','dam-e','gate-e','gate','gate-w','dam-w','sunrise').walk('dam-e','exit-up').walk('field','exit-low');
await k.build();
