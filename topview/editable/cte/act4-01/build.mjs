// 31장 · 강 끝의 갈대. The river lets go of its banks and the sea takes them twice a day.
// Creeks wind and fork through the mud; what stands between them is reed, and in the reed
// are all the things people did here. Far out on the last cape something stands upright.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,fbm,ridged}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:31,title:'강 끝의 갈대',size:[172,140],play:[8,14,164,130],campaign:{behaviors:{
  'dike-hound':wait(15,'hunt','dike'),'dike-hound-b':wait(14,'hunt','dike'),'reed-drowned':wait(11,'hunt','isle'),'reed-drowned-b':wait(11,'hunt','isle'),'isle-crow':wait(18,'hunt','isle'),
  'bank-human':keep('bank',16),'bank-human-b':keep('bank',16),'bank-drowned':wait(12,'hunt','bank'),'bank-shade':keep('bank',15),'stage-ghost':keep('landing',13),'stage-drowned':keep('landing',12),'salt-drowned':wait(9),'salt-crow':wait(12)}}});

k.sea({levels:{low:-.5,full:.42},open:[-140,82]});
k.mass([[0,0,-4],[60,0,-4.2],[172,0,-3],[0,30,-3],[52,30,-2.6],[104,26,-2.2],[140,22,.4],[172,26,3.6],[0,56,-1.6],[40,58,-.2],[80,56,.3],[120,52,.5],[172,56,5.6],[0,84,.1],[30,92,1.1],[70,92,1.1],[110,90,1.7],[150,86,5.4],[172,88,8],[0,112,.9],[36,116,1.1],[74,114,1.3],[112,112,2.2],[146,116,6.4],[0,140,2.2],[50,140,2.6],[110,140,5.2],[172,140,12]]);
k.grain({relief:1.1,swell:1.4,rib:.4,bed:.2});
// Old high ground: the gate hill, the reed isle, the dike, the landing, the salt spit, the sotdae knoll, a grave hummock, a willow spring.
k.shelf('gate',[142,86,5.2],{r:6,lip:8}).shelf('isle',[91,67,1.4],{shape:[{line:[[83,69,3.6],[91,66.6,5.2],[100,68.6,3.8]]}],lip:7});
k.shelf('bank',[50,66,3.6],{shape:[{line:[[56,84,2.6],[52,74,3.2],[49,62,3]]}],lip:5}).shelf('landing',[33,55,1.35],{shape:[{line:[[28,56,3.6],[37,57,4.2]]}],lip:4.5,exact:true});
k.shelf('salt',[113,36.6,1.6],{shape:[{line:[[104,38,3.4],[121,35.6,5]]}],lip:6}).shelf('knoll',[20,79,4.6],{r:4,lip:6});
k.shelf('grave',[73,30,1.9],{r:4.2,lip:6}).shelf('spring',[104,108,2.4],{r:4.4,lip:5}).shelf('blind',[30,107,1.9],{r:3,lip:4}).shelf('mill',[128,101,3.4],{r:4,lip:5}).shelf('west',[10.6,99,1.7],{r:3,lip:4});
k.trail('road',[[162,95,8.8],[152,90,6.8],[142,86.4,5.2],[132,82,3.4],[122,79.4,2.1],[113,75.6,1.6],[104,71.6,1.45],[94,69,1.4]],{half:1.7,paved:true});
k.trail('ford',[[82,69.6,1.35],[74,71.4,.24],[67,72.6,.16],[60,73.4,1.5],[55.6,73.6,3.3]],{half:2.2,shoulder:2});
k.trail('plank-way',[[90,73,1.4],[86,82,1.1],[78,88.4,1.5]],{half:1.3,shoulder:1.4}).trail('plank-out',[[63,89.4,1.6],[57.6,86,2.9],[54.4,81,3.6]],{half:1.4,shoulder:1.4});
k.trail('down',[[50,68,3.6],[46,65.6,2.9],[42,62.6,2.1],[38,58.4,1.35]],{half:2,shoulder:1.4,paved:true}).trail('to-knoll',[[50.6,79,3.6],[42,83.6,1.9],[32,84,2],[24,80.6,4.4]],{half:1.3,shoulder:1.8});
k.trail('salt-way',[[101,65.4,1.4],[106,57,.3],[109,49,.24],[110,42,1.5]],{half:1.8,shoulder:2.4});
// Ways nobody is told about.
k.trail('grave-way',[[104,40,1.5],[96,36,.5],[88,31.4,.12],[80,30.4,.5],[75,30,1.8]],{half:1.4,shoulder:2.2});                       // a bar the tide leaves
k.trail('spring-way',[[118,79,1.8],[114.6,88,1.8],[108,96,1.7],[104.4,104,2.3]],{half:1.1,shoulder:1.4});                             // through the reeds to the willow
k.trail('mill-way',[[132,83,3.5],[131,91,3.4],[128.6,98,3.4]],{half:1.3,shoulder:1.6}).trail('mill-spring',[[125,102.4,3.3],[117,106.4,2.6],[108,108,2.4]],{half:1.1,shoulder:1.4});
k.trail('blind-way',[[40,85,1.9],[35.4,93,1.4],[31,101,1.6],[30,105,1.9]],{half:1.0,shoulder:1.2}).trail('west-way',[[27.6,107.4,1.8],[20,105,1.4],[13,100.4,1.7]],{half:1,shoulder:1.2}).trail('west-knoll',[[10.8,96,1.7],[13.4,88,2.4],[17.4,82.6,4.4]],{half:1,shoulder:1.4});
k.trail('back-way',[[100,107.6,2.3],[90,103.6,1.7],[80,101,1.5],[70,98.4,1.5],[61.6,91.4,1.7]],{half:1.1,shoulder:1.4});             // the long way round, behind the dike
// The web of the tide.
k.creeks('web',[
  {line:[[60,20],[63,40],[70,56],[71,72],[71,88],[76,104],[84,120],[88,134]],half:4,deep:2.6},
  {line:[[88,22],[92,40],[104,51],[118,58],[132,66],[144,70]],half:3,deep:2.0},
  {line:[[18,30],[14,50],[22,66],[36,72],[42,92],[48,110],[46,130]],half:3,deep:2.0},
  {line:[[0,66],[8,74],[10,88],[4,104]],half:2.2,deep:1.4}],{wind:4.6,wave:30,every:10,bank:3.4,levee:.55,keep:.4,box:[2,8,150,134]});
k.paint((x,y,q,m)=>q.z<.62?'dirt':q.slope<24&&q.way<1.1?'path':q.z<1.2&&fbm(x*.12,y*.12,3,5)>.56?'dirt':m==='rock'?'grass':m);
// Reed stands in rings on what the tide leaves dry; where people fight, moor and boil salt it is trodden flat.
const round=(x,y,a,b=a)=>Array.from({length:14},(_,i)=>{const t=i/14*6.283,w=1+.12*Math.sin(i*2.3+x);return [+(x+Math.cos(t)*a*w).toFixed(1),+(y+Math.sin(t)*b*w).toFixed(1)];});
k.sow('reed',{poly:[[0,30],[150,20],[150,64],[118,136],[0,136]],between:[.5,2.6],rings:8.5,high:1.25,way:1.3},{poly:[[0,78],[130,86],[128,136],[0,136]],between:[.7,2.2],patch:.34,high:1.5,way:.9});
k.sow('samphire',{poly:[[60,24],[150,24],[150,60],[60,66]],between:[.44,.9],rings:6,way:.9});
k.sow(null,{poly:round(91,67.4,11.5,6.4)},{poly:round(33,56,9,5.6)},{poly:round(113,37.4,11,6)},{poly:round(51,69,7,14)},{poly:round(108,74,8,4.4)},{poly:round(62,72.6,9,4)},{poly:round(73,30,6,5)},{poly:round(104.4,107.6,5,4.6)});
// Where the hill reaches the sea the first rock shows: stumps of it stand off the point, with pines on the largest.
k.cliffs('point',{levels:[1.6,3.4],min:1.6,steep:30,bold:.7,joint:2.8,talus:1.4,crown:.6,where:(x,y)=>x>126&&y<52,needles:[
  {at:[141,20],r:4.4,top:5.2,long:1.5,yaw:20},{at:[130,24],r:2.6,top:2.6,long:1.4,yaw:-10},{at:[150,18],r:2.2,top:3.4},{at:[124,18],r:1.8,top:1.4,long:1.5},{at:[156,28],r:3,top:4.8,long:1.3,yaw:50}]});

// Planks for the salt carts, a stage on posts, a dike people built with their hands.
k.bridge('planks',[78,88.4,1.55],[63,89.4,1.62],{style:'cave-timber',width:2.2});
for(const [i,y] of [49.2,43].entries())k.work('stage-'+i,[31,y],1.4,{deck:[i?'act4-wharf-end':'act4-wharf']},{face:[31,80],floor:true,part:'stage'});
k.work('berth',[34.9,44.4],.06,{hull:['act4-fisher']},{part:'berth',face:[34.9,20],stand:true,state:{flag:'boat',is:true}});
k.work('skiff',[70,60],-.4,{hull:['act4-fisher']},{part:'skiff',face:[74,40]});
for(let i=0;i<5;i++)k.work('dike-'+i,[57.4,58+i*4.4+(i>2?7:0)],1.7,{stone:['act3-revet-low']},{face:[90,58+i*4.4+(i>2?7:0)],floor:true,part:'dike'});
// Salt works: three beds in a row, the hut that boiled it, jars, a cart that did not leave.
k.prop('salt-hut','act4-port-house-dark',[116.6,33.4],{face:[112,52]}).prop('salt-jars','act2-jars',[118.4,38],{yaw:24}).prop('salt-pan','act4-salt-pan',[106,39.4],{yaw:6}).prop('salt-pan-b','act4-salt-pan',[110.4,35],{yaw:3}).prop('salt-cart','act3-fallen-cart',[111.4,40.8],{yaw:70}).prop('salt-rack','act2-drying-rack',[123,34.6],{yaw:80});
// The isle: nets, a boat nobody turned over again, a hearth.
k.prop('old-boat','act3-ferry',[97,60.8],{yaw:28,scale:.82}).prop('stake-net','act4-net-rack',[84.4,64],{yaw:8}).prop('nets','act4-net-heap',[95.6,64.6],{yaw:30}).prop('isle-brazier','act2-drying-rack',[86,71.4],{yaw:-6}).prop('isle-post','act2-mist-post',[80.6,67.2],{yaw:0});
k.prop('anchor','act4-anchor',[37.6,57.6],{yaw:130}).prop('lamp-b','act4-sea-lamp',[28.4,53.2]).prop('landing-jars','act2-jars',[33.6,59.6],{yaw:10});
k.prop('sotdae-a','act3-sotdae-a',[17.4,76.4],{yaw:-120}).prop('sotdae-b','act3-sotdae-b',[19,75.4],{yaw:-132}).prop('knoll-pine','naru-pine',[23.2,76.6],{scale:1.25}).prop('knoll-stone','act2-cairn',[17.6,80.6]);
// A grave the sea has not reached yet. A sluice the last flood broke. A spring under a willow. A hide for wild geese, and what the last hunter saw.
k.prop('mound','act3-mound-low',[71.8,28.6],{yaw:0}).prop('mound-post','act3-tomb-post',[74.6,31.4],{yaw:180}).prop('mound-pine','naru-pine',[71.4,32.4],{scale:.9}).prop('mound-offer','act2-offerings',[76,28.8],{yaw:180});
k.prop('sluice','act2-sluice-gate-open',[125.4,97.6],{face:[118,90]}).prop('sluice-flume','act3-flume-broken',[126.2,103.8],{yaw:70}).prop('mill-hut','act2-granary',[131.4,100.6],{face:[122,104]}).prop('mill-wheel','act2-sluice-wheel',[129,97.6],{yaw:40});
k.prop('spring-willow','act2-willow-old',[106.4,105.4],{scale:1.15}).prop('spring-well','act2-well',[102,108.4],{yaw:0}).prop('spring-stones','act2-small-buddhas-rough',[107,110],{yaw:150});
k.prop('hide','act2-hideaway',[29.6,108.4],{face:[36,98]}).prop('west-boat','act4-bones',[8.8,101],{yaw:20,scale:.6}).prop('west-lamp','act4-sea-lamp',[12.6,97.4]);
k.prop('lamp-a','act2-lantern-post',[137,81.4]).prop('gate-pole-a','act3-sotdae-a',[145,81],{yaw:-150}).prop('gate-pine','naru-pine',[146.6,90.4],{scale:1.3}).prop('gate-seat','act3-pallet',[139,89.8],{yaw:-20});
for(const [i,[x,y,a]] of [[88,61.6,10],[84,73.6,80],[46,55,0],[110.6,82.6,30],[59,95,60],[92.4,107,0],[36.2,89,20]].entries())k.prop('stake-'+i,'act3-stake',[x,y],{yaw:a});
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:4,scale:[.9,1.5],slope:[0,46],way:[3.6,60],limit:80,density:(x,y,a)=>a.z>4.2?.75:0});
k.scatter({id:'shore-pine',of:{'act2-cliff-pine-a':1,'act2-cliff-pine-b':1},step:5,scale:[.7,1.1],slope:[0,40],way:[2.8,60],limit:12,density:(x,y,a)=>x>132&&y<48&&a.z>1.4?.7:0});
k.scatter({id:'willow',of:{'act2-willow-old':1},step:12,scale:[.7,1.1],way:[3.4,40],limit:9,density:(x,y,a)=>a.z>1.5&&a.z<4&&y>78?.6:0});
k.scatter({id:'stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:5,scale:[.5,1.1],way:[1.4,60],limit:34,density:(x,y,a)=>x>116&&y<60&&a.z<3?.5:.03});
k.brush({density:.6});

k.anchors({start:[143,87],dike:[118,77.6],isle:[91,68],bank:[50,69],'bank-low':[60,73.4],landing:[33,56],stage:[31,45,1.42],salt:[112.4,38],knoll:[20.6,79.2],'by-boat':[34.6,44.4],exit:[31,46.4,1.42],out:'exit',planks:[84,85],'trace-boat':[95.4,63.2],'trace-salt':[108,38],'trace-tower':[18.6,78.4],'trace-grave':[74,30.4],'trace-spring':[104,107],'trace-mill':[127.4,99.4],'trace-hide':[30.6,105.4],'trace-west':[11,99],wave:[40,58],offing:[24,30]});
k.actor('npc-yeonsil',[139.6,84],{role:'NPC',look:[110,74]});
k.actor('dike-hound',[110,75],{kind:'hound',level:20,role:'A1',look:[126,80]}).actor('dike-hound-b',[105,73],{kind:'hound',level:20,role:'A1',look:[126,80]}).actor('reed-drowned',[96,70],{kind:'drowned',level:21,role:'A1',look:[110,74]}).actor('reed-drowned-b',[86,66.6],{kind:'drowned',level:20,role:'A1',look:[104,72]}).actor('isle-crow',[90,65],{kind:'crow',level:21,role:'A1',look:[110,74]});
k.actor('bank-human',[52,70],{kind:'human',level:21,role:'B1',look:[80,70]}).actor('bank-human-b',[52.4,77.6],{kind:'human',level:21,role:'B1',look:[80,72]}).actor('bank-shade',[49,63.6],{kind:'shade',level:21,role:'B1',look:[70,66]}).actor('bank-drowned',[59.6,73.8],{kind:'drowned',level:21,role:'B1',look:[80,70]});
k.actor('stage-ghost',[29,55.6],{kind:'ghost',level:21,role:'B2',look:[46,60]}).actor('stage-drowned',[36,55.4],{kind:'drowned',level:21,role:'B2',look:[46,60]});
k.actor('salt-drowned',[114,38],{kind:'drowned',level:21,role:'X1',look:[108,52]}).actor('salt-crow',[119,36.6],{kind:'crow',level:21,role:'X1',look:[108,52]});
k.spawn('one/0',[27,57],{kind:'drowned',level:21,role:'S1'}).spawn('one/1',[39,57.4],{kind:'drowned',level:21,role:'S1'}).spawn('one/2',[50,61.4],{kind:'human',level:21,role:'S1'}).spawn('one/3',[53,76],{kind:'hound',level:21,role:'S1'}).spawn('one/4',[47.6,65.4],{kind:'hound',level:21,role:'S1'});
k.rest([168,98,9.6],{name:'강이 넓어지는 고개',size:6});
k.walk('start','dike','isle','bank-low','bank','landing','exit').walk('isle','planks','bank').walk('isle','salt','trace-grave').walk('bank','knoll').walk('dike','trace-spring','trace-mill').walk('trace-spring','planks').walk('bank','trace-hide','trace-west','knoll');
await k.build();
