// 33장 · 물 빠진 갯길. The sea has gone out and left its floor shining. One can walk straight
// across, for a while. A stone weir, an islet with a shrine, the ribs of a boat; and above them
// all, under the cliff, the high road that people take who know what the water does next.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,fbm,nearest}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:33,title:'물 빠진 갯길',size:[168,128],play:[8,16,160,120],campaign:{behaviors:{
  'weir-crab':wait(13,'hunt','weir'),'weir-crab-b':wait(12,'hunt','weir'),'weir-crab-c':wait(12,'hunt','weir'),'weir-lamp':wait(17,'hunt','weir'),'weir-crow':wait(17,'hunt','weir'),
  'isle-drowned':wait(11,'hunt','isle'),'isle-drowned-b':wait(11,'hunt','isle'),'isle-ghost':keep('isle',12),'isle-crab':wait(12,'hunt','isle'),
  'bones-crab':wait(12,'hunt','bones'),'bones-crab-b':wait(12,'hunt','bones'),'bones-human':keep('bones',13),'bones-lamp':wait(16,'hunt','bones'),
  'bar-crab':wait(11),'bar-crab-b':wait(11),'high-hound':wait(13,'hunt','high'),'high-human':keep('nook',14)}}});

k.sea({levels:{low:-.02,rising:.44,full:1.12},open:[-20,200]});
k.mass([[0,0,24],[50,0,30],[110,0,32],[168,0,26],[0,22,15],[44,20,22],[90,18,24],[134,20,22],[168,26,16],[0,44,-1.6],[30,48,.0],[70,46,.7],[110,46,.8],[144,44,2.6],[168,50,6.5],[0,74,-2.6],[30,74,-.4],[80,72,.3],[120,74,.4],[168,74,3.6],[0,100,-3.0],[30,100,-.9],[60,98,.18],[90,98,.3],[126,100,.34],[168,96,2.2],[0,128,-4],[40,128,-2.2],[84,128,-1.0],[128,128,-.7],[168,128,1.2]]);
k.bluff([[4,40],[26,37],[46,34],[64,33.6],[86,31],[108,31.4],[128,31],[146,33],[164,38]],{lift:9,reach:12,wander:2.2,uneven:2.4});
k.grain({relief:1,swell:.5,rib:.9,bed:.45});
const isle=[[88,66,1.9],[95,62.5,3.4],[101,65,2.2]],bar=[[92,104,1.35],[102,107,1.7],[112,105.4,1.4]];
k.shelf('gate',[151,60,4.0],{r:6,lip:6}).shelf('isle',[94.4,64.6,2.9],{shape:[{line:[[89,66,4.6],[95,63.4,6.0],[100.6,65.2,4.6]]}],lip:3.4});
k.shelf('bones',[57,71,.95],{shape:[{line:[[50,72.4,4.6],[58,70.6,6.2],[66,71.6,4.4]]}],lip:7}).shelf('bar',[102,106,1.5],{shape:[{line:[[93,104.4,3.2],[102,106.4,4.6],[111,105.6,3.2]]}],lip:7});
k.shelf('nook',[74,39,5.8],{shape:[{line:[[69,39.6,3.4],[75,38.4,4.4],[80,39.4,3]]}],lip:3.4}).shelf('high',[37,44.4,4.8],{shape:[{line:[[32,46,4],[38,44,5.4],[44,43.6,4]]}],lip:3.6});
// Off the road. The fishers' hut on its bank of shells, a skerry with a hole through it, the oyster ground, a cleft in the cliff, a ledge over it all.
k.shelf('hut',[139,86,2.4],{shape:[{line:[[134,86,3.6],[143,86.6,4.4]]}],lip:6}).shelf('skerry',[70,115,1.7],{shape:[{line:[[65,115.6,2.6],[74,114.6,3]]}],lip:5}).shelf('oyster',[73,82.6,.42],{shape:[{line:[[67,82,3],[79,82.4,3]]}],lip:4}).shelf('ledge',[128,38.6,9.4],{r:2.8,lip:3}).shelf('grot',[108,40,5.4],{r:2.2,lip:2}).shelf('west-rock',[17,43,8.2],{r:3,lip:4});
k.trail('hut-way',[[150,64.6,4],[147,72,3],[142,80,2.5],[140,83,2.4]],{half:1.5,shoulder:2}).trail('hut-out',[[134,87.4,2.2],[126,91,.5],[118,97,.36],[112,101.6,1.2]],{half:1.8,shoulder:3}).trail('oyster-way',[[76,72.4,.24],[74,78,.36]],{half:1.8,shoulder:3}).trail('skerry-way',[[92,103.6,1.4],[84,108,.4],[78,112,.8]],{half:1.8,shoulder:3}).trail('ledge-way',[[140,49.6,4.1],[138,45,5.6],[134,41,8],[130.6,39.4,9.2]],{half:1.1,shoulder:1.2}).trail('rock-way',[[31,46.4,4.8],[26.6,46,5.5],[22.8,45,6.9],[19,44,8]],{half:1.1,shoulder:1.4});
k.trail('road',[[158,63,5.0],[151,60,4.0],[144,60.4,2.4],[138,62.6,.8],[131,65.6,.24]],{half:2,paved:true});
// The floor of the sea: nothing to follow but the hardest sand.
k.trail('flat',[[131,65.6,.24],[122,68.4,.16],[113,69,.14],[105,68.2,.3],[101.4,66.4,2.2]],{half:3.4,shoulder:4}).trail('flat-west',[[87.6,66.8,2.2],[83.4,68.4,.3],[76,70.4,.16],[69,71.4,.5],[62,71,.95]],{half:3.2,shoulder:4});
k.trail('climb',[[52,69.6,.95],[48,63,1.5],[45.6,56.4,3.0],[43,49,4.6],[39,45,4.8]],{half:2,shoulder:1.6,paved:true}).trail('west',[[33.6,46.4,4.8],[27,49.6,4.2],[20.6,50.6,4.0]],{half:2,shoulder:1.6,paved:true});
// 윗길. Always dry; longer, narrow, and other things use it.
k.trail('high-a',[[147,57.4,3.4],[140,50.4,4.0],[131,46.4,4.6],[120,44.6,5.0],[108,43,5.2],[96,42.2,5.4],[85,40.6,5.7],[78,39.6,5.8]],{half:1.7,shoulder:1.5}).trail('high-b',[[70,40,5.8],[62,42,5.5],[54,43.6,5.1],[46,44,4.8]],{half:1.7,shoulder:1.5});
// 노둣길: stones set for the hour between. From the islet to the high road, and from the ribs.
k.trail('stones-isle',[[96,60,2.6],[97.4,55.4,.92],[98,50.4,.94],[98,46,3.4],[97.6,43,5.3]],{half:1.5,shoulder:2.0}).trail('stones-bar',[[96,101.4,1.4],[95,94,.76],[94.4,86,.74],[94,78,.76],[93.6,70.6,2.5]],{half:1.6,shoulder:2.4});
// What the ebb has cut: one drowned valley to the west, and a tree of creeks that empties into it.
const channels=[[[[0,66],[18,62],[32,64],[40,76],[36,94],[24,112]],-2.6,4.4,6]];
k.touch((x,y,z,q)=>{
  for(const [line,deep,half,soft] of channels){const n=nearest(line,x,y),e=(fbm(x*.1,y*.1,3,33)-.5)*4,t=1-smooth(n.d+e,half,half+soft);if(t>0&&q.way>.3)z=lerp(z,Math.min(z,deep),t);}
  // Ripples the ebb leaves: a hand high, water lying between them.
  const flat=1-smooth(Math.abs(z-.2),.5,.95);if(flat>0&&q.way>.0){const w=fbm(x*.05,y*.05,3,8)*9,s=Math.sin((y*.9+x*.32+w)*1.05);z+=flat*(.085*s+(fbm(x*.17,y*.17,3,12)-.5)*.42);}
  return z;
});
k.creeks('web',[
  {line:[[34,100],[50,96],[66,90],[84,84],[100,80],[114,84],[128,92],[142,96]],half:3.0,deep:1.9},
  {line:[[44,120],[58,110],[74,106],[88,112],[108,116],[128,112],[144,114]],half:2.6,deep:1.7},
  {line:[[40,74],[50,62],[62,57],[76,56],[84,58]],half:2.0,deep:1.3},
  {line:[[116,80],[121,66],[118,57],[128,52]],half:1.7,deep:1.0}],{wind:4.2,wave:24,every:8,bank:2.4,levee:.16,keep:.6,rise:.026,box:[6,48,160,126]});
k.paint((x,y,q,m)=>q.slope>34?m:q.z<.62?'dirt':q.z<1.5?'dirt':q.way<1.2?'path':m);

// The cliff in its beds, and dark ribs of the same rock coming up through the sand.
k.cliffs('wall',{levels:[8.4,13],bed:.92,joint:3.6,bold:1.7,crown:1.2,talus:1,notch:[4.6,6.4,.8],gaps:[[128,38.6,4],[134,41,3],[17,43,4.4],[22.6,46.8,5.4]],where:(x,y)=>y<50,needles:[
  {at:[26,86],r:3.6,top:9,long:1.3,yaw:20,foot:1.2},{at:[19,93],r:2.4,top:5.4,long:1.5,yaw:60},{at:[13,82],r:1.9,top:3.2,long:1.4},{at:[57,122],r:2.4,top:5.4,long:1.4,yaw:100},{at:[53,116],r:1.8,top:3,long:1.6,yaw:80},{at:[10,54],r:3,top:7,long:1.4,yaw:-20}]});
k.reefs('ribs',{strike:17,gap:3,size:[.4,.95],keep:.8,where:(x,y,z)=>z>1.3||z<-1||Math.hypot(x-69,y-116)<11?0:fbm(x*.045,y*.045,2,71)>.50?1:.06});
// Oysters on their stakes; crimson samphire where only the highest tide comes.
for(let j=0;j<2;j++)for(let i=0;i<3;i++)k.prop(`oyster-${j}-${i}`,(i+j)%2?'act4-oyster-rack':'act4-oyster-rack-b',[67.4+i*5.2+j*.6,80.2+j*2.2],{yaw:-3+i*3,pad:false});
k.sow('samphire',{poly:[[60,48],[164,48],[164,118],[96,118],[60,92]],between:[.56,1.75],rings:7,way:.9}).sow('reed',{poly:[[128,50],[168,50],[168,124],[128,124]],between:[1.5,2.7],rings:6,high:1.05,way:1.2});
k.prop('hut-shed','act2-hideaway',[141,83.4],{face:[138,94]}).prop('hut-jars','act2-jars',[144.6,87],{yaw:20}).prop('hut-rack','act4-net-rack',[135.6,83.6],{yaw:12}).prop('hut-boat','act4-bones',[132.6,90.6],{yaw:70,scale:.6}).prop('hut-lamp','act4-sea-lamp',[137,89.6]);
k.prop('skerry-post','act3-sotdae-small',[72.6,113.2],{yaw:200}).prop('skerry-gift','act2-offerings',[71,114.4],{yaw:180}).prop('ledge-cairn','act2-cairn',[126.6,37.8]).prop('ledge-pine','act2-cliff-pine-b',[129.8,36.6],{scale:.8}).prop('grot-buddha','act2-small-buddhas-rough',[108,38.8],{face:[108,50]}).prop('rock-pine','act2-cliff-pine-a',[15,41.6],{face:[0,60]}).prop('rock-seat','act2-pond-stone-a',[18.4,42]);
for(const [i,[x,y,a]] of [[118.6,77.4,8],[112.4,78.4,2],[106.2,78.2,-8],[124.2,74.6,34],[100.8,75.2,-34]].entries())k.work('weir-'+i,[x,y],.02,{stone:[i===1?'act4-tide-weir-gap':'act4-tide-weir']},{yaw:-a,face:[x+Math.sin(a*Math.PI/180)*9,y+Math.cos(a*Math.PI/180)*9],floor:true,part:'weir'});
for(const [i,[x,y,z]] of [[97.7,54,1.0],[98.1,50.6,1.0],[95.2,95.6,.82],[94.6,90.6,.8],[94.3,85.4,.8],[94.2,81.4,.78],[93.8,75.2,.95]].entries())k.prop('step-'+i,i%2?'act4-step-a':'act4-step-b',[x,y,z],{yaw:i*47,pad:false});
k.prop('bones','act4-bones',[59.6,68],{yaw:74}).prop('bones-net','act4-net-heap',[52.6,74.6],{yaw:30}).prop('bones-anchor','act4-anchor',[63.4,73.4],{yaw:200}).prop('mark','act4-knot-mark',[52.6,69.6],{yaw:-20});
k.prop('shrine','act2-hideaway',[95,60.6],{face:[95,70]}).prop('shrine-pine','naru-pine',[90.6,62.6],{scale:1.15}).prop('shrine-pole','act3-sotdae-b',[99.4,62.4],{yaw:-150}).prop('shrine-cairn','act2-cairn',[88.2,63.6]);
k.prop('bar-boat','act4-fisher',[106.6,102.4],{yaw:62}).prop('bar-stone','act3-tomb-post',[99,104.6],{yaw:12}).prop('bar-net','act4-net-rack',[93.4,102.6],{yaw:-10});
k.prop('nook-jars','act2-jars',[78.4,37.4],{yaw:10}).prop('nook-fire','act4-signal',[72.4,40.4]).prop('nook-rack','act2-drying-rack',[70.2,37.6],{yaw:12}).prop('nook-bench','act3-goods-a',[75.4,36.6],{yaw:30});
k.prop('gate-pole','act3-sotdae-a',[147.4,56.2],{yaw:-130}).prop('gate-lamp','act4-sea-lamp',[146.4,63.6]).prop('gate-net','act4-net-rack',[156,55.4],{yaw:16}).prop('high-pole','act4-knot-mark',[42.4,41],{yaw:30}).prop('west-pole','act3-stake',[25.4,51.4]);
for(const [i,[x,y,a]] of [[134,60,10],[126,63.8,40],[116.4,65,80],[107,64.8,0],[72.6,67.4,33]].entries())k.prop('stake-'+i,'act3-stake',[x,y],{yaw:a});
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:3.8,scale:[.9,1.4],slope:[0,46],way:[4.4,60],limit:70,density:(x,y,a)=>a.z>9?.8:0});
k.scatter({id:'wet-stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:5,scale:[.5,1.1],way:[3.2,60],limit:34,density:(x,y,a)=>a.z<.8&&a.z>-.4&&y<112?.35:0});
k.brush({density:.5});

k.anchors({'trace-hut':[139,86.6],'trace-skerry':[70,116],'trace-oyster':[72,84.6],'trace-ledge':[128,39.4],'trace-grot':[108,41],'trace-rock':[17,43.6],start:[152.4,61],flats:[133,65],weir:[112.6,71.6],'weir-pool':[111,74.8],isle:[94.6,65.8],shrine:[95,63.8],bones:[58,71],mark:[54.6,69.6],high:[38,45.4],nook:[74,39.6],bar:[101,106],exit:[23.6,50.2],out:'exit','trace-weir':[113,75],'trace-bar':[99.6,106],'trace-nook':[73,41.4],'trace-shrine':[93.6,64.4],sea:[70,110],channel:[86,80],'by-boat':[96.6,67.6],stones:[98,52]});
k.actor('npc-yeonsil',[154.4,57.8],{role:'NPC',look:[130,70]});
const foe=(id,at,kind,level,role,look)=>k.actor(id,at,{kind,level,role,look});
foe('weir-crab',[118,72],'mudCrab',20,'A1',[134,65]);foe('weir-crab-b',[111,68.4],'mudCrab',20,'A1',[134,65]);foe('weir-crab-c',[106,72.6],'mudCrab',21,'A1',[134,65]);foe('weir-lamp',[113.6,74.6],'seaLamp',21,'A1',[134,65]);foe('weir-crow',[107.4,70.2],'crow',21,'A1',[134,65]);
foe('isle-ghost',[93,63.6],'ghost',21,'B1',[110,70]);foe('isle-drowned',[99.6,66.6],'drowned',21,'B1',[112,70]);foe('isle-drowned-b',[89,67],'drowned',21,'B1',[110,70]);foe('isle-crab',[84,69.4],'mudCrab',21,'B1',[100,68]);
foe('bones-crab',[66.4,70.4],'mudCrab',21,'C1',[84,68]);foe('bones-crab-b',[61,75],'mudCrab',21,'C1',[84,68]);foe('bones-human',[54.6,71.6],'human',21,'C1',[84,68]);foe('bones-lamp',[57,74.8],'seaLamp',21,'C1',[84,68]);
foe('bar-crab',[104.6,106.6],'mudCrab',21,'X1',[96,92]);foe('bar-crab-b',[96.8,104.6],'mudCrab',21,'X1',[96,92]);foe('high-hound',[121,44.6],'hound',21,'X2',[144,54]);foe('high-human',[78,39.8],'human',21,'X2',[100,42]);
k.spawn('tide/0',[50,76],{kind:'drowned',level:21,role:'T1'}).spawn('tide/1',[64,78],{kind:'drowned',level:21,role:'T1'}).spawn('tide/2',[70,68],{kind:'drowned',level:21,role:'T1'}).spawn('tide/3',[52,75],{kind:'mudCrab',level:21,role:'T1'}).spawn('tide/4',[60,79],{kind:'seaLamp',level:21,role:'T1'});
k.spawn('up/0',[53,71],{kind:'seaLamp',level:21,role:'T2'}).spawn('up/1',[50,64.6],{kind:'drowned',level:22,role:'T2'}).spawn('up/2',[27,49],{kind:'human',level:21,role:'T2'});
k.rest([163.6,70,5.6],{name:'갯길 어귀',size:6,heading:[140,66]});
k.walk('start','flats','weir','isle','bones','mark','high','exit').walk('start','nook','high').walk('isle','stones','nook').walk('isle','bar').walk('start','trace-hut','bar','trace-skerry').walk('isle','trace-oyster').walk('high','trace-rock').walk('nook','trace-grot','trace-ledge');
await k.build();
