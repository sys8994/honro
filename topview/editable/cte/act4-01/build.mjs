// 31장 · 강 끝의 갈대. The river lets go of its banks. Sky, reeds, mud and one narrow
// stage where a boat can lie. Far out on the last cape something stands upright.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,fbm,nearest}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:31,title:'강 끝의 갈대',size:[156,124],play:[8,14,148,114],campaign:{behaviors:{
  'dike-hound':wait(15,'hunt','dike'),'dike-hound-b':wait(14,'hunt','dike'),'reed-drowned':wait(11,'hunt','isle'),'reed-drowned-b':wait(11,'hunt','isle'),'isle-crow':wait(18,'hunt','isle'),
  'bank-human':keep('bank',16),'bank-human-b':keep('bank',16),'bank-drowned':wait(12,'hunt','bank'),'bank-shade':keep('bank',15),'stage-ghost':keep('landing',13),'stage-drowned':keep('landing',12),'salt-drowned':wait(9),'salt-crow':wait(12)}}});

k.sea({levels:{low:0,full:.42},open:[-140,82]});
k.mass([[0,0,-3.4],[60,0,-3.6],[156,0,-2.6],[0,34,-2.8],[52,36,-2.6],[104,30,-2.4],[156,26,.6],[0,60,-1.8],[40,64,-.7],[80,62,-.6],[120,58,-.2],[156,54,3.4],[0,84,-.6],[30,92,.8],[70,94,1.0],[110,92,1.6],[156,86,6.4],[0,124,1.6],[50,124,2.4],[110,124,4.6],[156,124,9]]);
k.grain({relief:.9,swell:1.1,rib:.3,bed:.2});
const isle=[[80,68,1.3],[91,65.6,1.55],[101,68,1.4]],far=[[26,50,1.5],[33,46.4,1.7],[39,48,1.3]],salt=[[105,38,1.5],[114,35.4,1.8],[121,38.6,1.5]],spit=[[12,74,1.7],[19,79,2.6],[27,83,1.9]];
k.shelf('gate',[137,84,4.2],{r:6,lip:7}).shelf('isle',[91,67,1.4],{shape:[{line:[[81,69,4.6],[91,66.6,6.6],[101,68.6,4.8]]}],lip:6});
k.shelf('bank',[50,66,3.4],{shape:[{line:[[55,82,3.8],[51,72,4.2],[49,60,3.8]]}],lip:5}).shelf('landing',[33,55,1.35],{shape:[{line:[[27,56,5.2],[38,57,5.6]]}],lip:4.5,exact:true});
k.shelf('salt',[113,36.6,1.6],{shape:[{line:[[106,38,4.4],[119,36.4,6]]}],lip:6}).shelf('knoll',[20,79,3.6],{r:4.8,lip:4.6});
k.trail('road',[[146,88,5.4],[137,84.6,4.2],[126,80,2.6],[115,75.6,1.7],[104,71.6,1.45],[92,69,1.4]],{half:1.9,paved:true});
k.trail('ford',[[82,69.6,1.35],[74,71.4,.24],[67,72.6,.16],[60,73.4,1.5],[55,73.6,3.2]],{half:2.4,shoulder:2.2});
k.trail('plank-way',[[90,73,1.4],[86,82,1.1],[78,88.4,1.5]],{half:1.5,shoulder:1.6}).trail('plank-out',[[63,89.4,1.6],[57,86,2.6],[54.4,81,3.4]],{half:1.6,shoulder:1.6});
k.trail('down',[[50,68,3.4],[46,65.6,2.9],[42,62.6,2.1],[38,58.4,1.35]],{half:2.2,shoulder:1.4,paved:true}).trail('to-knoll',[[50,78,3.4],[41,82.6,1.7],[31,82.6,1.9],[23,80,3.5]],{half:1.5,shoulder:1.5});
k.trail('salt-way',[[101,65.4,1.4],[106,57,.26],[109,49,.2],[111,42,1.5]],{half:2.1,shoulder:2.4});
// Two channels: one the river cut, one the tide.
k.touch((x,y,z,q)=>{
  const cut=(line,deep,half,soft)=>{const n=nearest(line,x,y),e=(fbm(x*.11,y*.11,3,31)-.5)*3;const t=1-smooth(n.d+e,half,half+soft);return t>0&&q.way>.2?lerp(z,Math.min(z,deep),t):z;};
  z=cut([[70,104],[71,90],[69,78],[70,64],[66,50],[58,34],[50,14]],-1.7,3,3.2);
  z=cut([[118,66],[108,54],[96,50],[84,48],[68,44]],-1.15,2.6,4);
  z=cut([[44,44],[31,43],[14,48],[0,52]],-2.4,5,3.4);
  return z;
});
k.paint((x,y,q,m)=>q.z<.55?'dirt':q.slope<24&&q.way<1.4?'path':q.z<1.2&&fbm(x*.12,y*.12,3,5)>.5?'dirt':m==='rock'?'grass':m);
k.sow('reed',{poly:[[0,40],[156,28],[156,124],[0,124]],between:[.06,1.22],patch:.30},{poly:[[60,74],[126,78],[124,112],[56,112]],between:[.0,1.9],patch:.24});

// A plank causeway for salt carts, a stage of four posts, a dike people built with their hands.
k.bridge('planks',[78,88.4,1.55],[63,89.4,1.62],{style:'cave-timber',width:2.4});
for(const [i,y] of [49.2,43].entries())k.work('stage-'+i,[31,y],1.4,{deck:[i?'act4-wharf-end':'act4-wharf']},{face:[31,80],floor:true,part:'stage'});
k.work('berth',[34.9,44.4],.06,{hull:['act4-fisher']},{part:'berth',face:[34.9,20],stand:true,state:{flag:'boat',is:true}});
k.work('skiff',[75,58],-.3,{hull:['act4-fisher']},{part:'skiff',face:[70,40]});
for(let i=0;i<5;i++)k.work('dike-'+i,[57.4,58+i*4.4+(i>2?7:0)],1.5,{stone:['act3-revet-low']},{face:[90,58+i*4.4+(i>2?7:0)],floor:true,part:'dike'});
k.prop('salt-hut','act4-port-house-dark',[115.6,34.6],{face:[112,52]}).prop('salt-jars','act2-jars',[107.4,36],{yaw:24}).prop('salt-pan','act4-salt-pan',[108.4,40.4],{yaw:10});
k.prop('old-boat','act3-ferry',[97,60.8],{yaw:28,scale:.82}).prop('stake-net','act4-net-rack',[84,63.4],{yaw:8}).prop('stake-net-b','act4-net-rack',[24.6,58],{yaw:-14}).prop('nets','act4-net-heap',[95.6,64.6],{yaw:30}).prop('anchor','act4-anchor',[37.6,57.6],{yaw:130});
k.prop('sotdae-a','act3-sotdae-a',[17.4,76.4],{yaw:-120}).prop('sotdae-b','act3-sotdae-b',[19,75.4],{yaw:-132}).prop('knoll-pine','naru-pine',[23.6,76.2],{scale:1.2}).prop('knoll-stone','act2-cairn',[17.6,80.6]);
k.prop('lamp-a','act2-lantern-post',[133,81.4]).prop('lamp-b','act4-sea-lamp',[28.4,53.2]).prop('gate-pole-a','act3-sotdae-a',[139,80],{yaw:-150});
for(const [i,[x,y,a]] of [[88,62,10],[70.8,66.4,40],[84,72.4,80],[46,55,0]].entries())k.prop('stake-'+i,'act3-stake',[x,y],{yaw:a});
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:4,scale:[.9,1.4],slope:[0,46],way:[4.6,60],limit:40,density:(x,y)=>x>138||y>110?.7:0});
k.scatter({id:'willow',of:{'act2-willow-old':1},step:13,scale:[.8,1.1],way:[4,40],limit:6,density:(x,y)=>x>112&&y>84&&y<106||x<48&&y>94?.7:0});
k.brush({density:.5});

k.anchors({start:[139,85.4],dike:[116,76],isle:[91,68],bank:[50,69],'bank-low':[60,73.4],landing:[33,56],stage:[31,45,1.42],salt:[112.4,40.6],knoll:[20.6,79.6],'by-boat':[34.6,44.4],exit:[31,46.4,1.42],out:'exit',planks:[84,85],'trace-boat':[95.4,63.2],'trace-salt':[110.6,41.4],'trace-tower':[18.6,78.4],wave:[40,58],offing:[24,30]});
k.actor('npc-yeonsil',[134.6,82.6],{role:'NPC',look:[110,74]});
k.actor('dike-hound',[108,73],{kind:'hound',level:18,role:'A1',look:[126,80]}).actor('dike-hound-b',[103,75.4],{kind:'hound',level:18,role:'A1',look:[126,80]}).actor('reed-drowned',[95,70.6],{kind:'drowned',level:19,role:'A1',look:[110,74]}).actor('reed-drowned-b',[86,66],{kind:'drowned',level:18,role:'A1',look:[104,72]}).actor('isle-crow',[90,64.6],{kind:'crow',level:19,role:'A1',look:[110,74]});
k.actor('bank-human',[52,70],{kind:'human',level:19,role:'B1',look:[80,70]}).actor('bank-human-b',[51,77.6],{kind:'human',level:19,role:'B1',look:[80,72]}).actor('bank-shade',[48.6,63.4],{kind:'shade',level:19,role:'B1',look:[70,66]}).actor('bank-drowned',[60.4,74.4],{kind:'drowned',level:19,role:'B1',look:[80,70]});
k.actor('stage-ghost',[29,55.6],{kind:'ghost',level:19,role:'B2',look:[46,60]}).actor('stage-drowned',[36.4,55],{kind:'drowned',level:19,role:'B2',look:[46,60]});
k.actor('salt-drowned',[115,41],{kind:'drowned',level:19,role:'X1',look:[108,52]}).actor('salt-crow',[118,39.4],{kind:'crow',level:19,role:'X1',look:[108,52]});
k.spawn('one/0',[25,57],{kind:'drowned',level:19,role:'S1'}).spawn('one/1',[41,54.8],{kind:'drowned',level:19,role:'S1'}).spawn('one/2',[52,60],{kind:'human',level:19,role:'S1'}).spawn('one/3',[52.6,75],{kind:'hound',level:19,role:'S1'}).spawn('one/4',[48,58.4],{kind:'hound',level:19,role:'S1'});
k.rest([151.4,93,6.6],{name:'강이 넓어지는 고개',size:6});
k.walk('start','dike','isle','bank-low','bank','landing','exit').walk('isle','planks','bank').walk('isle','salt').walk('bank','knoll');
await k.build();
