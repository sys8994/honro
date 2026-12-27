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
k.mass([[0,0,24],[50,0,30],[110,0,32],[168,0,26],[0,22,15],[44,20,22],[90,18,24],[134,20,22],[168,26,16],[0,44,-1.6],[30,48,.0],[70,46,.7],[110,46,.8],[144,44,2.6],[168,50,6.5],[0,74,-2.6],[36,74,-.3],[80,72,.12],[120,74,.12],[168,74,3.6],[0,100,-3.2],[40,100,-1.0],[84,98,-.25],[126,100,-.3],[168,96,1.4],[0,128,-4],[60,128,-3.2],[120,128,-3],[168,128,-1.6]]);
k.bluff([[4,40],[26,37],[46,34],[64,33.6],[86,31],[108,31.4],[128,31],[146,33],[164,38]],{lift:9,reach:12,wander:2.2,uneven:2.4});
k.grain({relief:1,swell:.5,rib:.9,bed:.45});
const isle=[[88,66,1.9],[95,62.5,3.4],[101,65,2.2]],bar=[[92,104,1.35],[102,107,1.7],[112,105.4,1.4]];
k.shelf('gate',[151,60,4.0],{r:6,lip:6}).shelf('isle',[94.4,64.6,2.9],{shape:[{line:[[89,66,4.6],[95,63.4,6.0],[100.6,65.2,4.6]]}],lip:3.4});
k.shelf('bones',[57,71,.95],{shape:[{line:[[50,72.4,4.6],[58,70.6,6.2],[66,71.6,4.4]]}],lip:7}).shelf('bar',[102,106,1.5],{shape:[{line:[[93,104.4,3.2],[102,106.4,4.6],[111,105.6,3.2]]}],lip:7});
k.shelf('nook',[74,39,5.8],{shape:[{line:[[69,39.6,3.4],[75,38.4,4.4],[80,39.4,3]]}],lip:3.4}).shelf('high',[37,44.4,4.8],{shape:[{line:[[32,46,4],[38,44,5.4],[44,43.6,4]]}],lip:3.6});
k.trail('road',[[158,63,5.0],[151,60,4.0],[144,60.4,2.4],[138,62.6,.8],[131,65.6,.24]],{half:2,paved:true});
// The floor of the sea: nothing to follow but the hardest sand.
k.trail('flat',[[131,65.6,.24],[122,68.4,.16],[113,69,.14],[105,68.2,.3],[101.4,66.4,2.2]],{half:3.4,shoulder:4}).trail('flat-west',[[87.6,66.8,2.2],[83.4,68.4,.3],[76,70.4,.16],[69,71.4,.5],[62,71,.95]],{half:3.2,shoulder:4});
k.trail('climb',[[52,69.6,.95],[48,63,1.5],[45.6,56.4,3.0],[43,49,4.6],[39,45,4.8]],{half:2,shoulder:1.6,paved:true}).trail('west',[[33.6,46.4,4.8],[27,49.6,4.2],[20.6,50.6,4.0]],{half:2,shoulder:1.6,paved:true});
// 윗길. Always dry; longer, narrow, and other things use it.
k.trail('high-a',[[147,57.4,3.4],[140,50.4,4.0],[131,46.4,4.6],[120,44.6,5.0],[108,43,5.2],[96,42.2,5.4],[85,40.6,5.7],[78,39.6,5.8]],{half:1.7,shoulder:1.5}).trail('high-b',[[70,40,5.8],[62,42,5.5],[54,43.6,5.1],[46,44,4.8]],{half:1.7,shoulder:1.5});
// 노둣길: stones set for the hour between. From the islet to the high road, and from the ribs.
k.trail('stones-isle',[[96,60,2.6],[97.4,55.4,.92],[98,50.4,.94],[98,46,3.4],[97.6,43,5.3]],{half:1.5,shoulder:2.0}).trail('stones-bar',[[96,101.4,1.4],[95,94,.76],[94.4,86,.74],[94,78,.76],[93.6,70.6,2.5]],{half:1.6,shoulder:2.4});
const channels=[[[[132,128],[126,104],[118,90],[110,82],[100,79],[86,80],[74,84],[58,92],[40,100]],-1.5,2.6,5],[[[126,56],[116,58],[108,56.6]],-.6,1.8,4],[[[78,62],[74,56],[66,54],[56,58]],-.7,1.8,4],[[[0,66],[18,62],[34,62],[42,74],[40,92]],-2.6,5,6]];
k.touch((x,y,z,q)=>{
  for(const [line,deep,half,soft] of channels){const n=nearest(line,x,y),e=(fbm(x*.1,y*.1,3,33)-.5)*4,t=1-smooth(n.d+e,half,half+soft);if(t>0&&q.way>.3)z=lerp(z,Math.min(z,deep),t);}
  // Ripples the ebb leaves: a hand high, water lying between them.
  const flat=1-smooth(Math.abs(z-.1),.5,.95);if(flat>0&&q.way>.0){const w=fbm(x*.05,y*.05,3,8)*9,s=Math.sin((y*.9+x*.32+w)*1.05);z+=flat*(.085*s+(fbm(x*.17,y*.17,3,12)-.5)*.30);}
  return z;
});
k.paint((x,y,q,m)=>q.slope>34?m:q.z<.62?'dirt':q.z<1.5&&fbm(x*.13,y*.13,3,5)>.42?'path':q.way<1.4?'path':m);

for(const [i,[x,y,a]] of [[118.6,77.4,8],[112.4,78.4,2],[106.2,78.2,-8],[124.2,74.6,34],[100.8,75.2,-34]].entries())k.work('weir-'+i,[x,y],.02,{stone:[i===1?'act4-tide-weir-gap':'act4-tide-weir']},{yaw:-a,face:[x+Math.sin(a*Math.PI/180)*9,y+Math.cos(a*Math.PI/180)*9],floor:true,part:'weir'});
for(const [i,[x,y,z]] of [[97.7,54,1.0],[98.1,50.6,1.0],[95.2,95.6,.82],[94.6,90.6,.8],[94.3,85.4,.8],[94.2,81.4,.78],[93.8,75.2,.95]].entries())k.prop('step-'+i,i%2?'act4-step-a':'act4-step-b',[x,y,z],{yaw:i*47,pad:false});
k.prop('bones','act4-bones',[59,66],{yaw:74}).prop('bones-net','act4-net-heap',[52.6,74.6],{yaw:30}).prop('bones-anchor','act4-anchor',[64.6,75.4],{yaw:200}).prop('mark','act4-knot-mark',[54.4,68],{yaw:-20});
k.prop('shrine','act2-hideaway',[95,60.6],{face:[95,70]}).prop('shrine-pine','naru-pine',[90.6,62.6],{scale:1.15}).prop('shrine-pole','act3-sotdae-b',[99.4,62.4],{yaw:-150}).prop('shrine-cairn','act2-cairn',[88.2,63.6]);
k.prop('bar-boat','act4-fisher',[106.6,102.4],{yaw:62}).prop('bar-stone','act3-tomb-post',[99,104.6],{yaw:12}).prop('bar-net','act4-net-rack',[93.4,102.6],{yaw:-10});
k.prop('nook-jars','act2-jars',[78.4,37.4],{yaw:10}).prop('nook-fire','act4-signal',[72.4,40.4]).prop('nook-rack','act2-drying-rack',[70.2,37.6],{yaw:12}).prop('nook-bench','act3-goods-a',[75.4,36.6],{yaw:30});
k.prop('gate-pole','act3-sotdae-a',[147.4,56.2],{yaw:-130}).prop('gate-lamp','act4-sea-lamp',[146.4,63.6]).prop('gate-net','act4-net-rack',[156,55.4],{yaw:16}).prop('high-pole','act4-knot-mark',[42.4,41],{yaw:30}).prop('west-pole','act3-stake',[24.4,47.4]);
for(const [i,[x,y,a]] of [[134,60,10],[126,63.8,40],[116.4,65,80],[107,64.8,0],[72.6,67.4,33]].entries())k.prop('stake-'+i,'act3-stake',[x,y],{yaw:a});
k.crag('stack-a',[28,84],[4.2,3.6,9],{kind:'spire',yaw:20}).crag('stack-b',[20,92],[3,2.6,6],{kind:'spire',yaw:70}).crag('stack-c',[136,104],[3.6,3,4.4],{kind:'spire',yaw:130}).crag('reef',[74,92],[5,2.6,1.5],{kind:'shelf',yaw:24}).crag('reef-b',[84,56],[3.6,2.4,1.8],{kind:'shelf',yaw:60}).crag('reef-c',[122,54],[4.6,2.4,2.2],{kind:'shelf',yaw:10});
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:3.8,scale:[.9,1.4],slope:[0,46],way:[4.4,60],limit:70,density:(x,y,a)=>a.z>9?.8:0});
k.scatter({id:'wet-stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:5,scale:[.5,1.1],way:[3.2,60],limit:34,density:(x,y,a)=>a.z<.8&&a.z>-.4&&y<112?.35:0});
k.brush({density:.5});

k.anchors({start:[152.4,61],flats:[133,65],weir:[112.6,71.6],'weir-pool':[111,74.8],isle:[94.6,65.8],shrine:[95,63.8],bones:[58,71],mark:[54.6,69.6],high:[38,45.4],nook:[74,39.6],bar:[101,106],exit:[23.6,50.2],out:'exit','trace-weir':[113,75],'trace-bar':[99.6,106],'trace-nook':[73,41.4],'trace-shrine':[93.6,64.4],sea:[70,110],channel:[86,80],'by-boat':[96.6,67.6],stones:[98,52]});
k.actor('npc-yeonsil',[154.4,57.8],{role:'NPC',look:[130,70]});
const foe=(id,at,kind,level,role,look)=>k.actor(id,at,{kind,level,role,look});
foe('weir-crab',[118,72],'mudCrab',20,'A1',[134,65]);foe('weir-crab-b',[111,68.4],'mudCrab',20,'A1',[134,65]);foe('weir-crab-c',[106,72.6],'mudCrab',21,'A1',[134,65]);foe('weir-lamp',[113.6,74.6],'seaLamp',21,'A1',[134,65]);foe('weir-crow',[107.4,70.2],'crow',21,'A1',[134,65]);
foe('isle-ghost',[93,63.6],'ghost',21,'B1',[110,70]);foe('isle-drowned',[99.6,66.6],'drowned',21,'B1',[112,70]);foe('isle-drowned-b',[89,67],'drowned',21,'B1',[110,70]);foe('isle-crab',[84,69.4],'mudCrab',21,'B1',[100,68]);
foe('bones-crab',[66.4,70.4],'mudCrab',21,'C1',[84,68]);foe('bones-crab-b',[61,75],'mudCrab',21,'C1',[84,68]);foe('bones-human',[54.6,71.6],'human',21,'C1',[84,68]);foe('bones-lamp',[57,74.8],'seaLamp',21,'C1',[84,68]);
foe('bar-crab',[104.6,106.6],'mudCrab',21,'X1',[96,92]);foe('bar-crab-b',[96.8,104.6],'mudCrab',21,'X1',[96,92]);foe('high-hound',[121,44.6],'hound',21,'X2',[144,54]);foe('high-human',[78,39.8],'human',21,'X2',[100,42]);
k.spawn('tide/0',[50,76],{kind:'drowned',level:21,role:'T1'}).spawn('tide/1',[64,78],{kind:'drowned',level:21,role:'T1'}).spawn('tide/2',[70,68],{kind:'drowned',level:21,role:'T1'}).spawn('tide/3',[52,75],{kind:'mudCrab',level:21,role:'T1'}).spawn('tide/4',[60,79],{kind:'seaLamp',level:21,role:'T1'});
k.spawn('up/0',[53,71],{kind:'seaLamp',level:21,role:'T2'}).spawn('up/1',[50,64.6],{kind:'drowned',level:22,role:'T2'}).spawn('up/2',[27,49],{kind:'human',level:21,role:'T2'});
k.rest([163.6,70,5.6],{name:'갯길 어귀',size:6,heading:[140,66]});
k.walk('start','flats','weir','isle','bones','mark','high','exit').walk('start','nook','high').walk('isle','stones','nook').walk('isle','bar');
await k.build();
