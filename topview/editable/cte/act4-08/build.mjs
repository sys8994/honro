// 38장 · 어긋난 해식굴. The sea has hollowed the cape out. It glows where anything touches it, and the
// moon comes down through two holes. Three rock gates here open on the wrong places; the wrong places are of use.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,fbm,ridged,nearest}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:38,title:'어긋난 해식굴',size:[164,132],play:[8,16,156,124],cave:true,campaign:{behaviors:{
  'tide-crab':wait(12,'hunt','tide'),'tide-crab-b':wait(12,'hunt','tide'),'tide-drowned':wait(13,'hunt','tide'),'tide-lamp':wait(15,'hunt','tide'),
  'hall-bat':wait(16,'hunt','hall'),'hall-bat-b':wait(16,'hunt','hall'),'hall-ring':keep('gulf',16),'hall-ghost':wait(13,'hunt','hall'),'hall-ghost-b':wait(13,'hunt','hall'),
  'perch-shade':wait(9),'far-archer':keep('far',9),'far-picks':keep('far',9),'far-picks-b':keep('far',9),'bone-drowned':wait(10),'bone-ghost':wait(10)}}});
k.sea({levels:{low:0},open:[-90,30]});

k.cave('grotto',{floor:1.8,wall:42,shape:[{line:[[20,104,9],[34,98,13],[48,90,13]]},{line:[[72,66,17],[88,58,19],[106,60,17]]},{line:[[80,42,10],[94,40,9]]},{line:[[132,54,13],[144,42,18],[150,30,20]]},[26,68,8]],soft:5,
  roof:{neck:5.4,hall:16,domes:[[38,96,20,21],[84,62,25,27],[108,60,16,23],[136,52,18,22],[80,44,14,17]],skylights:[{at:[40,93],r:5.4,long:1.5},{at:[96,58],r:7,long:1.35},{at:[26,67],r:2.6}],open:[{line:[[146,32,20],[150,10,34]]}],teeth:50,pillars:6}});

k.shelf('landing',[19,105,1.6],{r:5.4,lip:3}).trail('in',[[19,105,1.6],[28,102,1.4],[37,99,1.2],[46,94,1.4],[53,86,2],[58,78,2.4],[66,72,2.2]],{half:2.1,shoulder:2});
k.shelf('hall',[74,69,2],{shape:[{line:[[68,70,5],[80,68,6.4]]}],lip:4}).shelf('gulf',[88,66,2.2],{shape:[{line:[[84,67,5],[90,65.4,3.8]]}],lip:2});
// The perch over the hall. On foot it is a long way round; through the split rock it is one step.
k.shelf('perch',[80,41.6,10],{shape:[{line:[[73,41,4.8],[87,40.6,4.6]]}],lip:1.8});
k.trail('north-side',[[66,66,2.2],[63.6,59,2.4],[66,53.6,2.8],[72,51.6,3]],{half:1.7,shoulder:2}).shelf('north-floor',[76,53.4,3],{shape:[{line:[[73,53,4.4],[81,53,4.6]]}],lip:2.4});
// The long way: out of the tide hall by a crack, past the bone room, up behind the wall of the hall.
k.trail('crack',[[35,94,1.4],[31,87,2.4],[28,79,3],[26.6,71,2.6]],{half:1.5,shoulder:1.6}).shelf('bone-room',[26,68,2.4],{r:4.6,lip:2.4});
k.trail('climb',[[26,65,2.4],[27,57,4.6],[33,51,6.4],[42,48,7.6],[51,46.6,8.6],[60,45.6,9.4],[70,44,10]],{half:1.5,shoulder:1.6});
k.shelf('window',[50,52.4,8.6],{r:3,lip:1.8});
// The far side, which one sees at once and cannot reach.
k.shelf('far',[116,58,4.4],{shape:[{line:[[112,56,5],[118,60,5.4]]}],lip:2}).trail('far-out',[[120,58,4.4],[125,56,4],[131,53,3.4],[137,49,2.8],[142,44,2]],{half:2.2,shoulder:2}).shelf('outer-floor',[142,44,2],{shape:[{line:[[136,50,4.6],[147,42,6.4]]}],lip:3});
k.shelf('altar',[136,66,5.4],{r:3.4,lip:2}).trail('altar-way',[[126,57,4],[130,62,4.8],[135,65.4,5.4]],{half:1.3,shoulder:1.4});
k.shelf('isle',[98.4,55,1.5],{r:6,lip:2.4});
// What the sea took: a channel through the tide hall, the gulf, and the way out to open water.
const water=[{line:[[52,104,5],[44,103,5],[36,109,4]],d:-1.7},{line:[[47,82,4.4],[41,85.6,4]],d:-1.2},{line:[[97,78,11],[100,66,8.6],[107,53,5],[102,42,6],[91,48,5],[90,57,3.4]],d:-3.6},{line:[[108,72,6],[113,82,8]],d:-3.4},{line:[[148,25,9],[150,8,24],[150,-8,34]],d:-4.4}];
k.touch((x,y,z,q)=>{if(q.way<.6)return z;let d=Infinity,deep=0;for(const w of water)for(let i=1;i<w.line.length;i++){const [ax,ay,ar]=w.line[i-1],[bx,by,br]=w.line[i],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy))),e=Math.hypot(x-ax-dx*t,y-ay-dy*t)-lerp(ar,br,t);if(e<d){d=e;deep=w.d;}}
  const i=Math.hypot(x-98.4,y-55),keep=1-smooth(i,5.8,8),e=d+(fbm(x*.17,y*.17,3,38)-.5)*3.4,t=(1-smooth(e,-3,1.4))*(1-keep);const w=t*smooth(q.way,.5,2.6);return w>0&&(z<7||x>118&&y<40)?lerp(z,deep+(fbm(x*.21,y*.21,2,9)-.5)*.8,w):z;});
// Bedded floors, ankle deep in places.
k.touch((x,y,z,q)=>{if(q.way<1.2||z<-.2||z>5)return z;const r=z+(ridged(x*.10,y*.10,3,5)-.55)*1.5,g=r/.42,s=(Math.floor(g)+smooth(g-Math.floor(g),.6,.95))*.42;return lerp(z,s,smooth(q.way,1.2,4)*.8);});
k.paint((x,y,q,m)=>q.slope>40?'rock':q.z<1?'rock-wet':q.way<1?'cave-sediment':m);

// Gates. Each one is a shape; its other end has the same shape.
const gate=(id,asset,at,face,o={})=>k.prop(id,'act4-rift-'+asset,at,{face,...o});
gate('rift-1','a',[62.4,65],[74,68]).prop('rift-1-far','act4-rift-a',[73.4,39.6],{face:[78,48],scale:.8});
gate('rift-2','b',[79,51.4],[78,62]).prop('rift-2-far','act4-rift-b',[98.4,53],{face:[98,66],scale:.7});
gate('rift-3','c',[87.6,62],[84,74]).prop('rift-3-far','act4-rift-c',[111.4,54],{face:[118,62]});
for(const [n,at] of [[1,[86.4,42.4]],[2,[100.6,56.8]],[3,[83.6,63.4]]])k.prop('peg-'+n,'act3-stake',at,{state:{flag:'peg-'+n,is:true},yaw:n*50});

// What people left.
k.prop('land-boat','act4-fisher',[25.6,95.6],{yaw:-20}).prop('land-net','act4-net-heap',[24.4,107],{yaw:60}).prop('land-knot','act4-knot-mark',[23.4,100.6],{yaw:30}).prop('tide-lamp-a','act4-sea-lamp',[31,104.6]).prop('tide-knot','act4-knot-mark',[55.6,84.4],{yaw:-30});
k.prop('tide-bones','act4-bones',[41,93.6],{yaw:-30,scale:.56}).prop('hall-lamp','act2-sent-lamp-out',[70,73.4]).prop('hall-goods','act2-jars',[66.6,75],{yaw:20,scale:.9}).prop('hall-fire','act2-hideaway',[77,72.4],{yaw:-20}).prop('hall-knot','act4-knot-mark',[65.4,68.6],{yaw:70}).prop('hall-knot-b','act4-knot-mark',[83.4,54],{yaw:10}).prop('hall-knot-c','act4-knot-mark',[84,70.6],{yaw:-60});
k.prop('bone-a','act2-small-buddhas-rough',[24.6,63.8],{face:[26,74]}).prop('bone-b','act2-offerings',[26.6,66],{yaw:180}).prop('bone-lamp','act2-sent-lamp',[28.8,65.6]).prop('window-cairn','act2-cairn',[48.6,51],{yaw:40}).prop('perch-cairn','act2-cairn',[89,40],{yaw:10});
k.prop('altar-stone','act4-tablets-low',[137,63.6],{yaw:0}).prop('altar-shoe','act2-straw-shoe',[134.4,67],{yaw:40}).prop('far-net','act4-net-rack',[118,56],{yaw:-30,scale:.8}).prop('far-basket','cargo_basket',[116.6,54]).prop('out-lamp','act4-sea-lamp',[137,45.6]).prop('out-net','act4-net-heap',[149,46],{yaw:30}).prop('out-stake','act3-stake',[150,40]).prop('isle-lamp','act2-sent-lamp-out',[94.4,57]);
// What waits outside: a cargo ship lifted clear of the water, net and all, between three rocks.
for(const [i,[x,y,a,b,h]] of [[134,17,2.4,2.2,17],[158,15,2.8,2.6,20],[147,6,2.6,2.2,18]].entries())k.crag('post-'+i,[x,y],[a,b,h/2+2],{kind:'spire',z:h/2-3,lean:(i-1)*.05,yaw:i*50});
k.prop('lifted','act4-wreck',[146,15],{yaw:14,pad:false,airborne:true,z:4.4});
k.hang({on:'grotto-roof',count:30});
k.scree({density:.45}).cavern({density:.4});
k.scatter({id:'wet-stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:3.8,scale:[.5,1.2],way:[2.4,60],limit:40,density:(x,y,a)=>a.z<2.4&&a.z>-.3?.5:0});

k.anchors({start:[20,104.4],tide:[42,95],hall:[73,69.4],gulf:[88.4,66],far:[116,58.4],isle:[98,57],perch:[80,41],mouth:[141,45],exit:[146.6,41],out:'exit','wreck-view':[146,39.6],
  'gate-1':[64.4,66],'gate-1b':[75.4,42.4],'gate-2':[78.6,54.6],'gate-2b':[98.2,55.4],'gate-3':[86.6,65],'gate-3b':[113.6,57],'at-peg-1':[85,41],'at-peg-2':[99.6,57.6],'at-peg-3':[83,65.4],
  'trace-bone':[26.4,68.4],'trace-window':[50.4,53],'trace-altar':[136,65.6],'trace-hearth':[76,70.4],'trace-keel':[44.4,95.4],'trace-net':[119,57.6]});
const foe=(id,at,kind,level,role,look,o={})=>k.actor(id,at,{kind,level,role,look,...o});
foe('tide-crab',[42,97.6],'mudCrab',24,'A1',[28,102]);foe('tide-crab-b',[47,91.4],'mudCrab',24,'A1',[30,100]);foe('tide-drowned',[49.6,95],'drowned',24,'A1',[30,100]);foe('tide-lamp',[40,90.6],'seaLamp',24,'A1',[28,100]);
foe('hall-bat',[75,61],'bat',24,'B1',[64,72]);foe('hall-bat-b',[82,59.6],'bat',24,'B1',[66,72]);foe('hall-ring',[88.6,68.6],'resonance',25,'B1',[70,72]);foe('hall-ghost',[80,70.6],'ghost',24,'B1',[66,72]);foe('hall-ghost-b',[70,53],'ghost',24,'B1',[66,68]);
foe('perch-shade',[84,40.6],'shade',24,'X1',[74,43]);foe('bone-drowned',[27.6,71],'drowned',24,'X2',[30,82]);foe('bone-ghost',[24,69.4],'ghost',24,'X2',[30,82]);
foe('far-archer',[119.6,61.6],'sealArcher',24,'F1',[110,56]);foe('far-picks',[121.6,59.4],'picks',24,'F1',[110,56]);foe('far-picks-b',[120.6,63],'picks',24,'F1',[110,56]);
k.spawn('last/0',[141,41.4],{kind:'drowned',level:25,role:'S1'}).spawn('last/1',[148,43.6],{kind:'mudCrab',level:24,role:'S1'}).spawn('last/2',[136,50.6],{kind:'ghost',level:24,role:'S1'}).spawn('last/3',[145.6,46.4],{kind:'seaLamp',level:24,role:'S1'}).spawn('last/4',[150.6,41.6],{kind:'drowned',level:24,role:'S1'});
k.actor('npc-dosik',[111.6,57.4],{role:'NPC',look:[96,64]}).actor('npc-sook',[113.6,55],{role:'NPC',look:[96,62]}).actor('npc-man',[111.6,59.6],{role:'NPC',look:[100,62]}).actor('npc-old',[110,57],{role:'NPC',look:[96,62]});
k.rest([10,126,1.6],{name:'굴 어귀',size:4.6,heading:[20,106]});
k.walk('start','tide','hall','gulf').walk('hall','gate-1').walk('hall','gate-2').walk('gulf','gate-3').walk('tide','trace-bone','trace-window','perch','at-peg-1').walk('isle','at-peg-2').walk('far','mouth','exit').walk('far','trace-altar').walk('far','gate-3b');
await k.build();
