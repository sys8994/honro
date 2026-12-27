// 34장 · 파도에 깎인 절벽. The headland takes the whole sea on its chin. One road runs along the
// top; one along the shelf the waves have planed, and that one goes under 해문, the arch they
// have cut clean through. Somewhere in between, a cave whose two mouths do not agree.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,fbm,ridged}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:34,title:'파도에 깎인 절벽',size:[176,132],play:[8,22,168,124],campaign:{behaviors:{
  'shelf-crab':wait(13,'hunt','shelf'),'shelf-crab-b':wait(12,'hunt','shelf'),'shelf-drowned':wait(12,'hunt','shelf'),'shelf-crow':wait(17,'hunt','shelf'),'shelf-crow-b':wait(17,'hunt','shelf'),
  'ledge-human':keep('ledge',14),'ledge-human-b':keep('ledge',14),'ledge-shade':keep('ledge',13),'ledge-lamp':wait(17,'hunt','ledge'),
  'arch-crab':wait(13,'hunt','arch'),'arch-crab-b':wait(12,'hunt','arch'),'arch-warden':wait(13,'hunt','arch'),'arch-drowned':wait(12,'hunt','arch'),
  'top-crow':wait(15),'top-crow-b':wait(15),'top-ghost':wait(12),'wreck-drowned':wait(10),'wreck-lamp':wait(13)}}});

k.sea({levels:{low:0},open:[60,170]});
k.mass([[0,0,26],[40,0,34],[88,0,40],[132,0,34],[176,0,30],[0,26,20],[40,24,27],[88,24,31],[132,22,27],[176,26,24],[0,52,9],[176,52,17],[0,70,-3],[24,84,-4],[176,78,3],[0,132,-9],[60,132,-9],[120,132,-9],[176,132,-7],[50,100,-6],[120,96,-5],[176,104,-5]]);
k.grain({relief:.8,swell:.5,rib:1.2,bed:1.1});
// The headland, a wall of slate; its foot planed flat; the stack that was once part of it.
const plan=[[176,52],[160,50],[146,47],[132,44],[118,41],[106,42],[99,47],[95,53],[90,56.6],[80,56.6],[74,52],[68,46],[58,41],[46,40],[34,41],[22,43],[8,46],[0,48]];
const shelfLine=[[150,66],[138,66],[126,64],[114,63],[104,66],[95,70],[84,72],[73,70],[62,64],[50,62],[40,62]];
const along=(line,x,y)=>{let best={d:Infinity,s:1};for(let i=1;i<line.length;i++){const [ax,ay]=line[i-1],[bx,by]=line[i],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy))),px=ax+dx*t,py=ay+dy*t,d=Math.hypot(x-px,y-py);if(d<best.d)best={d,s:Math.sign(dx*(y-py)-dy*(x-px))||1};}return best;};
k.form((x,y,z)=>{
  // Points of the headland stand out, coves are let in, and the foot of it goes down in low flagged steps.
  const w=(fbm(x*.09,y*.09,3,34)-.5)*5+(fbm(x*.035+4,y*.05,2,61)-.5)*11,a=along(plan,x,y),inside=a.s*a.d+w*.6;
  const top=22+(y<40?(40-y)*.32:0)+(fbm(x*.05,y*.05,3,11)-.5)*4.6-smooth(x,120,172)*4.5-(1-smooth(x,4,46))*9;
  const foot=along(shelfLine,x,y),lie=2.5+(fbm(x*.10,y*.10,3,5)-.5)*2.2+(x-90)*.004-(y-64)*.05,q=lie/.62,step=(Math.floor(q)+smooth(q-Math.floor(q),.66,.96))*.62;
  const bench=step-smooth(foot.s<0?foot.d+w*.7+(ridged(x*.07,y*.07,2,9)-.5)*4:0,9,14.5)*7.5;
  const wall=smooth(inside,-1.5,1.7);return lerp(Math.max(bench,-8),Math.max(z*.3+top*.7,top),wall);
});
// 바깥 기둥섬: what the arch still holds on to.
k.touch((x,y,z,q)=>{const w=(fbm(x*.13,y*.13,3,77)-.5)*2.6,d=Math.hypot((x-85)*.92,y-99)+w;const t=1-smooth(d,8.4,10.6);return t>0?lerp(z,q.way<1?z:22+(fbm(x*.16,y*.16,2,3)-.5)*.6,t):z;});
k.trail('road',[[170,44,17.5],[161,45,16.4],[154,46,15.6]],{half:2.2,paved:true});
k.trail('down',[[154,46,15.6],[151.6,52,13.2],[152,58,10.6],[150,64,7.9],[144,68.5,4.9],[138.4,66.4,2.7]],{half:2,shoulder:1.2,paved:true});
k.trail('top',[[154,46,15.6],[143,41,18.4],[130,38,21],[116,36.4,22.4],[104,38.4,22.6],[94,44,22.4],[87,50,22.2]],{half:1.8,shoulder:2});
k.shelf('gate',[156,45.4,15.8],{r:5.4,lip:5}).shelf('ledge',[116,49.4,8.6],{shape:[{line:[[107,51.6,2.8],[116,49.4,4],[126,51.4,3]]}],lip:1.6});
k.trail('ledge-east',[[136,63.4,2.7],[134.6,58,4.6],[130.6,54,6.8],[124,51.4,8.6]],{half:1.7,shoulder:1}).trail('ledge-west',[[106.4,52,8.6],[101.4,53.8,6.7],[97.8,57.4,4.7],[97.4,62,2.9]],{half:1.7,shoulder:1});
k.shelf('brow',[62,49.6,9.8],{shape:[{line:[[55,49,3],[62.4,48,5.6],[69,51,3]]}],lip:1.6}).trail('brow-way',[[56,49.4,9.8],[49,48.6,9.4],[41,48.6,9.2],[32,49.8,9]],{half:2,shoulder:1.3,paved:true});
k.trail('brow-climb',[[46.4,62.6,2.6],[41.8,60,4.5],[38.6,55.4,6.7],[36,50.4,9]],{half:1.8,shoulder:1.2}).shelf('west',[26,50.6,9],{r:5,lip:3}).trail('west-way',[[26,50.6,9],[18,52,8.4],[12,52.6,8]],{half:2,paved:true});
k.trail('bench',[[138,65.4,2.7],[126,64.4,2.5],[113,63.6,2.5],[101,67,2.5],[92,71,2.5],[80,71.6,2.5],[70,68.4,2.5],[59,63.6,2.5],[53,62.6,2.5]],{half:2,shoulder:3});
k.shelf('head',[86,52,22],{r:3.6,lip:2.4}).shelf('stack',[85,99,22],{r:7,lip:1.6}).trail('wreck-way',[[53,62.6,2.5],[48.4,65.4,2.6]],{half:2,shoulder:1}).trail('head-way',[[87,50,22.2],[85.8,56.6,22]],{half:1.5,shoulder:.8}).shelf('camp',[171.4,40,18.2],{r:6.4,lip:3});
k.shelf('pool',[139,76.6,2.0],{shape:[{line:[[133,75,2.6],[140,76.6,3.4]]}],lip:4}).trail('pool-way',[[131,67,2.5],[133,72,2.2],[136,75.6,2.0]],{half:1.6,shoulder:1.8});
// Off the road: under the arch and round to the seaward side of the stack; up a split in the wall; along the foot of the west cliff; out on the brow of the hill.
k.trail('under',[[89,71.4,2.5],[97,76.4,1.9],[101,84,1.3],[101.4,94,1.1],[98.4,104,1.2],[93,110,1.4],[88,112.8,1.4]],{half:1.4,shoulder:1.6}).shelf('lee',[86,113.4,1.4],{r:3.8,lip:2.6});
k.trail('split',[[71,67.4,2.5],[73.4,62,3.6],[72.8,57.4,6],[69.4,53.4,8.4],[65.6,50.4,9.8]],{half:1.15,shoulder:.7});
k.trail('west-foot',[[30,74,2.6],[21,71.4,1.9],[13.6,66.4,1.5]],{half:1.5,shoulder:1.8}).shelf('cove',[13.4,64.6,1.4],{r:6.6,lip:2.4});
k.trail('hill',[[130,38,21],[127,33.4,23.4],[122.4,29.6,25.6]],{half:1.3,shoulder:2}).shelf('lookout',[120.4,28.8,25.8],{r:3,lip:3});
k.trail('west-top',[[26,50.6,9],[32,45.8,11.4],[33.4,40.6,14],[23.6,37.4,16.8]],{half:1.3,shoulder:1.4}).shelf('seat',[21,36.6,17],{r:3,lip:2.6});
k.shelf('wreck-rock',[40,72,2.6],{shape:[{line:[[28,73,7.4],[52,71,8]]}],lip:4});
// 해문.
k.gallery('arch',{shape:[{line:[[85.6,59.2,3.3],[86.4,67,2.8],[86,77,2.7],[85.4,86,3.0],[85,91.4,3.6]]}],z:22,thick:3.4,cell:.7,arch:{from:[86,56],to:[85,93.4],deep:6}});
k.cliffs('slate',{levels:[5.6,14,19],bed:.98,joint:3.9,bold:1.6,crown:1.2,talus:.8,notch:[2.4,4.4,1],needles:[
  {at:[59,97],r:4.4,top:17,long:1.3,yaw:30},{at:[52.4,101],r:2.4,top:8.5,long:1.2,yaw:80},{at:[66,103],r:1.9,top:5.2},
  {at:[112,88],r:3.4,top:11.5,long:1.5,yaw:-20},{at:[118.6,93],r:2,top:6.4},
  {at:[133,95],r:3.8,top:7.6,long:1.7,yaw:12},{at:[141.4,99.6],r:2.3,top:4.2,long:1.4,yaw:30},{at:[150,108],r:4.6,top:13,long:1.2,yaw:60},
  {at:[21,87],r:3.8,top:13,long:1.3,yaw:-30},{at:[14,92.6],r:2.4,top:6.6},{at:[30,94],r:1.7,top:3.4,long:1.6,yaw:10}],gaps:[[91.4,60.4,2.6],[62.4,44.4,2.6]]});
k.reefs('reef',{strike:14,gap:2.7,size:[.18,.95],sweep:.5,keep:.9,where:(x,y,z)=>z<4.4&&z>-1.4&&y>54?.9:0});
k.prop('mouth-low','act4-sea-cave',[91.4,60.4],{face:[92.6,72],tint:0x8f8d88,pad:false,airborne:true,z:2.55}).prop('mouth-high','act4-sea-cave',[62.4,44.4],{face:[62.4,58],tint:0x8f8d88,pad:false,airborne:true,z:9.82});
k.prop('wreck','act4-wreck',[39,72],{yaw:84,pad:false}).prop('wreck-mast','act4-net-heap',[47.4,66.8],{yaw:70}).prop('knot-a','act4-knot-mark',[148.6,45.4],{yaw:40}).prop('knot-b','act4-knot-mark',[97.4,72.8],{yaw:-10}).prop('knot-c','act4-knot-mark',[29.6,47.4],{yaw:0});
k.prop('beacon','act4-signal',[85,100]).prop('beacon-cairn','act2-cairn',[81.4,98]).prop('beacon-bench','act3-goods-a',[89,97.4],{yaw:40});
k.prop('gate-stone','act2-signstone',[158.4,41.6],{yaw:180}).prop('gate-pine','act2-cloud-pine',[136,30]).prop('ledge-net','act4-net-heap',[112.4,49.6],{yaw:60,pad:false}).prop('pool-anchor','act4-anchor',[142.6,75],{yaw:50}).prop('bones','act4-bones',[113,57.6],{yaw:96,scale:.7});
k.prop('lee-offer','act2-offerings',[85,115.4],{yaw:180}).prop('lee-post','act3-sotdae-small',[86.8,112.6],{yaw:20,pad:.3}).prop('cove-boat','act4-fisher',[13,64.4],{yaw:64,pad:false}).prop('cove-net','act4-net-heap',[17.6,68.4],{yaw:30}).prop('cove-stones','act4-tablets-low',[8.6,66.4],{yaw:120});
k.prop('look-shoe','act2-straw-shoe',[119.4,30.2],{yaw:30}).prop('look-cairn','act2-cairn',[118.4,27.6]).prop('seat-stones','act2-small-buddhas-rough',[19.4,35.2],{yaw:0});
k.scatter({id:'cliff-pine',of:{'act2-cliff-pine-a':1,'act2-cliff-pine-b':1},step:7,scale:[.8,1.35],slope:[0,44],way:[2.8,50],limit:26,density:(x,y,a)=>a.z>16?.55:0});
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:4,scale:[.8,1.2],slope:[0,46],way:[5,70],limit:60,density:(x,y,a)=>a.z>21&&y<32?.7:0});
k.scatter({id:'wet-stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:4.4,scale:[.5,1.2],way:[2.8,60],limit:36,density:(x,y,a)=>a.z<4&&a.z>-.2?.4:0});
k.brush({density:.4});
k.paint((x,y,q,m)=>q.z<4.6&&q.slope<32?'dirt':q.slope>36?'rock':m);

k.anchors({start:[155,45.6],shelf:[128,64.4],ledge:[116,49.6],arch:[86,71.6,2.5],'cave-low':[92.4,68,2.5],'cave-high':[62.8,51.8],brow:[59.4,51],west:[27,50.8],exit:[17,52.2],out:'exit',head:[87,53,22],stack:[85,98,22],'trace-beacon':[86.6,98,22],'trace-pool':[139.6,76.8],'trace-wreck':[45.6,68.4],pool:[137,75.8],wreck:[46,69],'arch-top':[86,76,22],'trace-knot':[96.4,71.6,2.5],sea:[120,100]});
const foe=(id,at,kind,level,role,look,o={})=>k.actor(id,at,{kind,level,role,look,...o});
foe('shelf-crab',[127,65.6],'mudCrab',21,'A1',[146,62]);foe('shelf-crab-b',[121,62],'mudCrab',21,'A1',[146,62]);foe('shelf-drowned',[118,65.4],'drowned',21,'A1',[146,62]);foe('shelf-crow',[131,69],'crow',21,'A1',[150,56]);foe('shelf-crow-b',[112,64.6],'crow',21,'A1',[150,56]);
foe('ledge-human',[121,50.4],'human',21,'B1',[134,62]);foe('ledge-human-b',[112,49.8],'human',21,'B1',[126,64]);foe('ledge-shade',[117.4,49.8],'shade',21,'B1',[126,64]);foe('ledge-lamp',[103.4,63],'seaLamp',21,'B1',[120,64]);
foe('arch-crab',[93,70.4],'mudCrab',21,'C1',[106,66]);foe('arch-crab-b',[88.6,69],'mudCrab',22,'C1',[106,66]);foe('arch-warden',[82,71.4],'warden',22,'C1',[104,68]);foe('arch-drowned',[78,69.4],'drowned',22,'C1',[104,68]);
foe('top-crow',[86.6,88,22],'crow',21,'X1',[87,56]);foe('top-crow-b',[82.6,98,22],'crow',21,'X1',[87,60]);foe('top-ghost',[86.6,99.2,22],'ghost',22,'X1',[87,60]);foe('wreck-drowned',[49.4,67.4],'drowned',22,'X2',[58,64]);foe('wreck-lamp',[33.4,68],'seaLamp',21,'X2',[56,64]);
k.spawn('slip/0',[62,51.4],{kind:'human',level:22,role:'S1'}).spawn('slip/1',[66,52],{kind:'human',level:21,role:'S1'}).spawn('slip/2',[57,50.2],{kind:'shade',level:22,role:'S1'}).spawn('slip/3',[53,62.4],{kind:'mudCrab',level:22,role:'S1'}).spawn('slip/4',[60,65],{kind:'drowned',level:22,role:'S1'});
k.actor('slipper',[95.6,68],{role:'NPC',look:[91,60]});
k.rest([171.6,40,18.2],{name:'벼랑길 마루',size:5,heading:[150,56]});
k.walk('start','shelf','arch','brow','exit').walk('shelf','ledge','arch').walk('start','head','arch-top','stack').walk('shelf','pool').walk('brow','wreck');
await k.build();
