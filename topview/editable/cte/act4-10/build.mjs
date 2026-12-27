// 40장 · 돌아가는 배. First light under 망해탑. The bay the boats come home to, the terrace before the tower,
// a high road and a shore road to it. People have come to put the lamp out; people are coming home by it.
import {chapter,form} from '../act2-kit/kit.mjs';
import {floors,mastFoot,mastScale,scales} from '../../../src/rebirth/act4/pagoda-plan.mjs';
const {smooth,lerp,fbm,ridged}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:40,title:'돌아가는 배',size:[172,140],play:[8,22,164,128],campaign:{behaviors:{
  'road-guard':wait(14,'hunt','road'),'road-picks':wait(13,'hunt','road'),'road-archer':keep('road',16),'road-hound':wait(15,'hunt','road'),
  'lamp-guard':keep('terrace',15),'lamp-guard-b':keep('terrace',15),'lamp-archer':keep('terrace',18),'lamp-archer-b':keep('terrace',18),'lamp-captain':keep('terrace',14),
  'shore-crab':wait(11),'shore-crab-b':wait(11),'wall-shade':wait(11)}}});
const T=[84,46],BASE=7.4,G=i=>+(BASE+floors[i-1]).toFixed(3);

k.sea({levels:{low:0},open:[90,170]});
k.mass([[0,0,24],[40,0,30],[84,0,20],[130,0,34],[172,0,40],[0,30,18],[40,30,22],[84,24,9],[126,30,24],[172,30,34],[0,60,8],[40,58,12],[84,56,8],[126,62,14],[172,60,22],[0,86,-2],[36,86,1],[84,84,1],[126,90,1],[160,88,4],[172,92,8],[0,110,-6],[60,110,-4],[120,112,-4],[172,112,-2],[0,140,-9],[84,140,-9],[172,140,-8]]);
k.grain({relief:1.4,swell:.9,rib:1.0,bed:.8});
// Two headlands and a bay between them; where the hill has been cut by the sea it stands up in ledges.
k.form((x,y,z)=>{
  const w=(fbm(x*.08,y*.08,3,40)-.5)*8,edge=88+16*Math.cos((x-84)/172*Math.PI*2.2)*-.5-10*(1-smooth(x,14,48))+w*.5,out=y-edge,shore=lerp(1.5,-7,smooth(out,8,34));
  const n=6.8,t=z/n,ledge=z>3?(Math.floor(t)+smooth(t-Math.floor(t),.36,.86))*n:z,land=lerp(z,ledge,.55*smooth(fbm(x*.05,y*.05,2,14),.34,.6));
  return lerp(land,Math.min(shore+(fbm(x*.12,y*.12,3,9)-.5)*1.4,z+2),smooth(out,-7,2));
});
k.shelf('beach',[148,92,1.8],{shape:[{line:[[141,93,5],[154,91.4,5]]}],lip:4});
k.trail('high-1',[[150,86,2.4],[151,80,4.4],[147,74,6.8],[142,70.4,9],[136,67.6,11],[130,66.4,12]],{half:2.1,shoulder:1.6}).shelf('road',[127,66,12],{shape:[{line:[[123,66.6,4.2],[132,66,4.4]]}],lip:2.6}).trail('high-2',[[120,67.4,11.8],[114.6,69,9.6],[109.4,69.4,7.9],[103,68,7.4]],{half:2.1,shoulder:1.6});
k.shelf('terrace',[84,66,BASE],{shape:[{line:[[70,66,9.4],[98,66,9.4]]},{line:[[70,46,15],[98,46,15]]}],lip:4});
k.trail('shore-1',[[140,95,1.7],[130,96,1.5],[118,95,1.6],[107,92,1.7],[98,90.6,1.8]],{half:2.1,shoulder:2.4}).shelf('strand',[84,91,1.8],{shape:[{line:[[72,91,4.4],[98,91,4.6]]}],lip:3});
k.trail('steps',[[84,87,1.9],[84,82,4.4],[84,77,7.0],[84,74,BASE]],{half:2.4,shoulder:.9,paved:true});
k.trail('jetty-way',[[74,92,1.8],[66,94,1.6],[58,95.4,1.5]],{half:2,shoulder:2}).shelf('landing',[51,95,1.5],{shape:[{line:[[46,94,4.4],[55,95.4,4.4]]}],lip:3});
// Off the road: the brow with thirteen stones, the keeper's garden, the ridge that looks inland, a spit with a stone Buddha.
k.trail('brow-way',[[68,65,7.5],[60,64,8.4],[52,60,10.8],[45,55,13],[39,53,14]],{half:1.4,shoulder:1.6}).shelf('brow',[34,53,14.2],{r:5,lip:3}).trail('brow-down',[[33,58.6,13.6],[36,66,10.6],[42,73,7.4],[46,80,4.4],[49,88,1.9]],{half:1.4,shoulder:1.6});
k.trail('garden-way',[[106,56,7.4],[113,56,7.6],[119,52,9],[123,47,9.9]],{half:1.4,shoulder:1.4}).shelf('garden',[126,43,10],{shape:[{line:[[123,43.6,5],[130,42,5]]}],lip:2});
k.trail('ridge-way',[[133,61.6,12.4],[136,56.6,14.4],[139.6,51,17],[143,45,19.6],[144,39,21.4]],{half:1.4,shoulder:1.6}).shelf('ridge',[140,34.6,22],{r:4.6,lip:3});
k.trail('spit-way',[[43,98,1.3],[36,101,1.1],[29,103,1.2]],{half:1.5,shoulder:2}).shelf('spit',[23,103,1.6],{r:4.2,lip:3});

k.cliffs('slate',{levels:[5.2,11,18],bed:1.05,joint:3.4,bold:1.5,crown:1.2,talus:.9,notch:[2.4,4.2,.8],needles:[{at:[17,112],r:3.2,top:8,long:1.4,yaw:20},{at:[26,118],r:2,top:4.4,long:1.4},{at:[160,108],r:3,top:7,long:1.5,yaw:-30},{at:[150,114],r:1.9,top:3.6,long:1.4}],where:(x,y)=>y>26});
k.reefs('reef',{strike:-12,gap:3,size:[.18,.8],sweep:.5,keep:.85,where:(x,y,z)=>z<1.2&&z>-1.4&&(x<44||x>112)?.8:0});
k.paint((x,y,q,m)=>q.slope>38?'rock':m);

// 망해탑, whole, and the light still in it.
k.work('tower',T,BASE,{body:['act4-plinth']},{part:'tower',face:[84,100],floor:true});
for(const [i,n] of scales.entries())k.work('storey-'+(i+1),T,G(i+1),{body:[i?'act4-storey':'act4-storey-foot']},{part:'tower',face:[84,100],floor:true,scale:n,calm:.01});
k.work('mast',T,BASE+mastFoot,{body:['act4-mast']},{part:'tower',face:[84,100],scale:mastScale,calm:.01});
// The court of the tower: flags walked smooth, two open cloisters where the families slept, and the steles.
for(let r=0;r<3;r++)for(let i=0;i<5-(r===2?2:0);i++)k.work(`flags-${r}-${i}`,[84+(i-(r===2?1:2))*6.02,65.4+r*4.04],BASE,{stone:['act3-paving']},{face:[84,100],part:'flags',calm:.01});
for(const [i,[x,y,yaw]] of [[63.4,50,90],[104.6,50,270]].entries())k.prop('cloister-'+i,'act3-cloister',[x,y],{yaw});
for(const [i,[x,y]] of [[73,70.4],[76.4,71.6],[92,71.6],[95.4,70.4]].entries())k.prop('stele-'+i,'act3-stele',[x,y],{face:[x,y+20],scale:.9});
k.prop('mast-a','act2-lantern-post',[76.6,74.6],{yaw:20}).prop('mast-b','act2-lantern-post',[91.4,74.6],{yaw:-20}).prop('water-cart','act3-load-cart',[90,67.6],{yaw:70}).prop('court-tree','act2-willow-old',[107.4,63],{scale:.7}).prop('court-pine','act2-cliff-pine-b',[62,66],{scale:1.2});
k.prop('names-a','act4-tablets',[72.6,65],{yaw:8}).prop('names-b','act4-tablets',[95.4,65],{yaw:-8}).prop('names-low','act4-tablets-low',[68,58],{yaw:30}).prop('gift','act2-offerings',[79,66],{yaw:180}).prop('stone-lamp-a','act2-mist-post',[80.4,74]).prop('stone-lamp-b','act2-mist-post',[87.8,74]).prop('bench','act3-goods-b',[99.6,60],{yaw:30,scale:.8});
k.prop('water-pails','cargo_basket',[93.4,65.4]).prop('water-jars','act2-jars',[100,68],{yaw:20});
const wharf=(id,line)=>line.forEach(([x,y],i)=>k.work(id+'-'+i,[x,y],1.5,{deck:[i===line.length-1?'act4-wharf-end':'act4-wharf']},{part:'wharf',face:[x,y+30],floor:true,calm:.01}));
wharf('pier',[[51,101.6],[51,107.9]]);
k.prop('home-boat','act4-homeboat',[45.6,108.6],{yaw:4,pad:false,airborne:true,z:.02}).prop('landing-net','act4-net-rack',[45,90.6],{yaw:14}).prop('landing-heap','act4-net-heap',[56.6,91],{yaw:40}).prop('landing-house','act4-port-house',[62,88.6],{face:[60,110],scale:.9}).prop('landing-post','act3-stake',[54.4,98.4]).prop('landing-pots','act2-jars',[67.6,91],{yaw:30,scale:.8});
k.prop('beach-boat','act4-homeboat',[151,108],{yaw:80,pad:false,airborne:true,z:.06}).prop('beach-wreck','act4-bones',[133,91],{yaw:30,scale:.6}).prop('strand-boat','act4-fisher',[92,95],{yaw:70}).prop('strand-boat-b','act4-fisher',[78,95.6],{yaw:100}).prop('strand-net','act4-net-rack',[101,88],{yaw:-10});
for(let i=0;i<8;i++)k.prop('stone-'+i,i%3?'act2-tally':'act2-cairn',[30.4+(i%5)*2.3,49.6+Math.floor(i/5)*2.6],{yaw:i*50,scale:.8});
k.prop('brow-pine','act2-cliff-pine-a',[38.6,57],{scale:1}).prop('garden-house','act4-moon-house',[127,42],{face:[125,60],scale:.8}).prop('garden-rack','act2-drying-rack',[131,43],{yaw:20}).prop('garden-jars','act2-jars',[120.6,42.6],{yaw:10}).prop('ridge-stone','act2-signstone',[137,33],{yaw:160}).prop('ridge-knot','act4-knot-mark',[143,33.4],{yaw:30}).prop('ridge-shoe','act2-straw-shoe',[139.4,37],{yaw:40});
k.prop('spit-buddha','act2-small-buddhas-rough',[21,104.4],{face:[60,104]}).prop('spit-lamp','act2-sent-lamp',[23.6,101]).prop('road-post','jangseung-worn',[129,62.6],{face:[130,80]}).prop('road-goods','act3-goods-a',[122,63.4],{yaw:20}).prop('sotdae-a','act3-sotdae-a',[70,86.6],{face:[80,120]}).prop('sotdae-b','act3-sotdae-b',[97.6,86.4],{face:[80,120]});
k.prop('road-cart','act3-fallen-cart',[132.6,64.6],{yaw:30}).prop('road-bar','act3-barricade',[124.4,68.6],{yaw:96});
k.sow('reed',{poly:[[106,74],[146,78],[138,90],[104,86]],patch:.45,high:.8,way:1.6});
k.wall('terrace-w',[[60,71],[68,74.4],[80,75.4]],{style:'fieldstone'}).wall('terrace-e',[[88.4,75.4],[100,74.6],[103,73.6]],{style:'fieldstone'}).wall('garden-w',[[127,48.6],[132,47]]).wall('house-w',[[57,85.4],[62,84.4],[68,85.6]]);
const open=[[148,90],[151,80],[140,70],[127,66],[108,67],[84,66],[84,90],[60,64],[36,54],[126,44],[139,50],[144,40],[42,74]];
k.scatter({id:'pine',of:{pine_a:1,pine_b:1},step:4.4,scale:[.85,1.3],slope:[0,46],way:[4,80],limit:90,density:(x,y,a)=>a.z>8&&Math.hypot(x-T[0],y-T[1])>24&&!open.some(([u,v])=>Math.abs(x-u)<8&&y-v>-3&&y-v<11)?.6*smooth(fbm(x*.05,y*.05,3,71),.34,.56):0});
k.scatter({id:'cliff-pine',of:{'act2-cliff-pine-a':1,'act2-cliff-pine-b':1},step:7,scale:[.8,1.3],slope:[0,44],way:[2.8,50],limit:18,density:(x,y,a)=>a.z>9&&y>40?.5:0});
k.scatter({id:'maple',of:{'act2-maple':2,'act3-maple-red':1},step:6.4,scale:[.7,1.1],slope:[0,34],way:[3.2,40],limit:26,density:(x,y,a)=>a.z>3&&y>66&&x>100&&Math.abs(x-127)>9?.62:0});
k.scatter({id:'hill-stone',of:{'act2-pond-stone-a':1,'act2-pond-stone-b':1},step:5.4,scale:[.8,1.5],way:[1.9,12],limit:34,density:(x,y,a)=>a.z>3.4&&Math.hypot(x-84,y-56)>22?.34:0});
k.scatter({id:'wet-stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:4.4,scale:[.5,1.2],way:[2.6,60],limit:36,density:(x,y,a)=>a.z<2&&a.z>-.3?.4:0});
k.sow('reed',{poly:[[100,36],[134,36],[134,62],[108,60]],patch:.4,high:.85,way:1.8},{poly:[[20,60],[56,62],[60,84],[30,84]],patch:.42,high:.85,way:1.8});
k.brush({density:.55}).scree({density:.4});

k.anchors({start:[149,92],fork:[143,92],road:[127,66.4],terrace:[84,68],names:[84,65.6],door:[84,63.4],strand:[84,90.6],landing:[51,94.6],pier:[51,104,1.5],exit:[51,96.6],out:'exit',boat:[48.9,104],
  'trace-brow':[35,54.6],'trace-garden':[122.6,45.6],'trace-ridge':[140,36.4],'trace-spit':[25,103],'trace-bench':[97,62],'trace-net':[104,91.6]});
const foe=(id,at,kind,level,role,look,o={})=>k.actor(id,at,{kind,level,role,look,...o});
foe('road-guard',[130,67],'sealGuard',24,'A1',[140,72]);foe('road-picks',[126,64.4],'picks',24,'A1',[140,72]);foe('road-archer',[122.6,67.6],'sealArcher',24,'A1',[136,70]);foe('road-hound',[133,66],'hound',24,'A1',[140,72]);
foe('lamp-captain',[84,67],'sealGuard',26,'B1',[84,90],{elite:true,name:'불 끄러 온 두령'});foe('lamp-guard',[78,69],'sealGuard',25,'B1',[84,90]);foe('lamp-guard-b',[91,71.4],'sealGuard',25,'B1',[104,66]);foe('lamp-archer',[74.6,68.6],'sealArcher',25,'B1',[84,90]);foe('lamp-archer-b',[94,62],'sealArcher',24,'B1',[110,66]);
foe('shore-crab',[118,96],'mudCrab',24,'X1',[136,94]);foe('shore-crab-b',[108,93],'mudCrab',24,'X1',[130,94]);foe('wall-shade',[45,78.6],'shade',24,'X2',[50,90]);
k.spawn('late/0',[62,65.4],{kind:'sealGuard',level:25,role:'S1'}).spawn('late/1',[104,65],{kind:'picks',level:25,role:'S1'}).spawn('late/2',[66,68],{kind:'sealArcher',level:24,role:'S1'}).spawn('late/3',[103,69],{kind:'sealGuard',level:24,role:'S1'});
k.actor('npc-dosik',[152.6,90],{role:'NPC',look:[140,90]}).actor('npc-man',[154,92],{role:'NPC',look:[140,90]}).actor('npc-yeonsil',[52,92.6],{role:'NPC',look:[80,96]}).actor('npc-aunt',[49,92.4],{role:'NPC',look:[80,96]});
k.rest([168,84,8.6],{name:'동쪽 언덕',size:4.6,heading:[140,90]});
k.walk('start','fork','road','terrace','names','strand','landing','pier').walk('fork','strand').walk('terrace','trace-brow','landing').walk('terrace','trace-garden').walk('road','trace-ridge').walk('landing','trace-spit').walk('terrace','trace-bench').walk('strand','trace-net');
await k.build();
