// 39장 · 돌아오는 물. A ship that was coming home hangs over the reef in its own net, between three rocks.
// The sea comes back in two steps. What holds the ship can be cut from anywhere a shot will reach.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,fbm,ridged}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:39,title:'돌아오는 물',size:[172,140],play:[8,20,164,130],campaign:{behaviors:{
  'net-ghost':keep('cradle',17),'reef-crab':wait(13),'reef-crab-b':wait(13),'reef-drowned':wait(14),'spine-shade':wait(13),'spine-lamp':wait(17),'east-shade':wait(13),'east-lamp':wait(17),'north-crab':wait(11),'north-drowned':wait(11),'shoal-ghost':wait(10)}}});
const S=[79,58],UP=6.4,DOWN=1.15; // the ship: where it hangs, where it comes to rest

k.sea({levels:{low:0,rising:1.7,full:2.9},open:[-120,150]});
k.mass([[0,0,20],[14,0,22],[34,0,4],[60,0,-7],[110,0,-7],[150,0,6],[172,0,16],[0,40,22],[14,44,20],[30,40,5],[50,40,-3],[86,44,-2],[122,40,-3],[148,40,9],[172,40,20],[0,76,20],[14,76,14],[34,74,3],[60,74,1],[100,74,1],[132,72,3],[156,72,10],[172,72,18],[0,110,14],[20,106,2],[44,100,-2],[90,100,-2],[130,100,-3],[156,104,1],[172,110,8],[0,140,-6],[50,140,-9],[120,140,-9],[172,140,-7]]);
k.grain({relief:1.1,swell:.8,rib:1.1,bed:.9});
// Slate laid nearly flat, broken off in steps where the waves work. Gullies run through it to the sea.
k.form((x,y,z)=>{
  const w=(fbm(x*.08,y*.08,3,39)-.5)*9,ring=Math.hypot((x-80)/47,(y-66)/27)*30+w,inner=1-smooth(ring,27,33);
  const bed=1.0+(fbm(x*.06,y*.06,3,5)-.5)*2.4,g=bed/.5,step=(Math.floor(g)+smooth(g-Math.floor(g),.62,.95))*.5,gully=smooth(ridged(x*.045+3,y*.045,2,41),.80,.93)*3.2;
  const reef=Math.max(-3.4,step-gully),land=z>4?z+(ridged(x*.07,y*.07,3,19)-.4)*3.4:z;
  return lerp(land,z>3.4?Math.max(land,reef):reef,inner);
});
// The hole the ship was dragged out of.
k.touch((x,y,z,q)=>{if(q.way<.8)return z;const d=Math.hypot((x-S[0])/14.4,(y-S[1])/6.2)+(fbm(x*.2,y*.2,2,8)-.5)*.3,t=1-smooth(d,.72,1.04);return t>0?lerp(z,Math.min(z,.72),t):z;});

k.shelf('cave',[19,68,6.4],{r:6,lip:3}).shelf('look',[31,70,5.8],{shape:[{line:[[27,69,4.6],[35,71,4.4]]}],lip:2.4});
// Always dry: a spine of harder rock through the middle, from one shore to the other.
k.trail('spine-w',[[35,71.6,5.8],[42,75,4.6],[50,77,3.7],[58,76,3.6],[65,73.6,3.7]],{half:2.4,shoulder:1.6}).shelf('cradle',[79,69.4,3.7],{shape:[{line:[[67,71.4,4.2],[79,70,5],[91,70.6,4.4]]}],lip:2});
k.shelf('berth',[79,65,3.7],{shape:[{line:[[74,64.4,3.5],[84,64.4,3.5]]}],lip:.8});
k.trail('spine-e',[[92,72,3.7],[101,75.6,3.6],[110,76,3.7],[119,73,4.6],[127,68,6],[134,64,7]],{half:2.3,shoulder:1.6}).shelf('safe',[141,62,7.2],{shape:[{line:[[136,64,4.6],[147,60,6]]}],lip:3});
// Two arms go to the feet of the great rocks; a third lies lower, and is only there while the water is out.
k.trail('arm-w',[[60,74,3.6],[56,68,3.5],[54.6,62,3.5]],{half:1.6,shoulder:1.4}).shelf('foot-w',[54.6,58.4,3.5],{r:4,lip:2});
k.trail('arm-e',[[97,73,3.6],[102,67,3.5],[104,62,3.5]],{half:1.6,shoulder:1.4}).shelf('foot-e',[104.4,58.6,3.5],{r:4,lip:2});
k.trail('low-w',[[51,75,3.6],[46,69,2.2],[45,60,1.2],[50,49,.9],[60,43,.9],[70,42,1.3]],{half:1.7,shoulder:2}).shelf('foot-n',[78,41.6,1.6],{shape:[{line:[[74,42,3.4],[83,41.6,3.2]]}],lip:2}).trail('low-e',[[84,42.4,1.4],[95,45,.9],[108,49,.9],[114,58,1.4],[113,67,2.6],[110,74,3.7]],{half:1.7,shoulder:2});
k.trail('ford',[[90,75.6,3.6],[91,82,1.6],[90,88,1.1]],{half:1.5,shoulder:2}).shelf('shoal',[88,95,2.1],{shape:[{line:[[83,95,3.2],[92,94.4,3.4]]}],lip:3});
// Off the road: a brow over the whole basin, a hold in the wall under the refuge, a sandbar the captain reached.
k.trail('brow-way',[[22,63,6.6],[24,55,8.4],[28,47,10.4],[34,41,12]],{half:1.4,shoulder:1.6}).shelf('brow',[38,38,12.4],{r:4,lip:3});
k.trail('hold-way',[[133,66,7],[131,72,5.6],[134,78,4],[139,82,3.4]],{half:1.4,shoulder:1.6}).shelf('hold',[144,83.4,3.4],{r:4.4,lip:2.4});
k.trail('bar-way',[[29,74,5.6],[27,82,4],[29,90,2.4],[33,98,1.2]],{half:1.5,shoulder:1.8}).shelf('bar',[39,103,1.2],{shape:[{line:[[36,101,3.6],[45,105,3.4]]}],lip:4});
k.trail('east-brow-way',[[144,58,7.4],[146,50,9.4],[143,43,11.6]],{half:1.4,shoulder:1.6}).shelf('east-brow',[139,39,12.2],{r:3.8,lip:3});

for(const [id,at,half,z,lean,yaw] of [['stack-w',[52.6,50.6],[4,3.4,13],9,.05,20],['stack-w2',[47.6,53.6],[2.4,2.2,8],4,-.05,70],['stack-e',[107.4,50.4],[4.2,3.6,14],10,-.05,-30],['stack-e2',[113,52],[2.2,2.4,8],4,.06,10],['stack-n',[79,34.4],[4.6,3.4,15],10,.02,50],['stack-n2',[86.6,33.4],[2.4,2.2,9],4,-.06,100]])k.crag(id,at,half,{kind:'spire',z,lean,yaw});
k.cliffs('slate',{levels:[4.6,9.6,15],bed:1.05,joint:3.2,bold:1.5,crown:1.2,talus:.8,notch:[2.8,4.2,.8],needles:[{at:[24,122],r:3.6,top:9,long:1.4,yaw:20},{at:[34,127],r:2,top:4.6,long:1.4},{at:[118,24],r:3.2,top:10,long:1.3,yaw:40},{at:[128,20],r:2.2,top:6,long:1.5},{at:[122,104],r:3,top:5.6,long:1.7,yaw:-20},{at:[131,110],r:1.8,top:3.4,long:1.5}],where:(x,y)=>(x<40||x>122)&&y>34});
k.reefs('reef',{strike:-14,gap:2.6,size:[.18,1.0],sweep:.5,keep:.85,where:(x,y,z)=>z<2.6&&z>-1.6?.85:0});
k.paint((x,y,q,m)=>q.slope>38?'rock':q.z<3?'rock-wet':q.way<1&&q.z<8?'dirt':m);

// The ship, hung and set down. One of the two is there.
const hull=(id,z,is)=>k.work(id,S,z,{hull:['act4-wreck',{flag:'down',is}]},{face:[S[0]-40,S[1]-3],floor:true,part:id,calm:.01});
hull('ship-up',UP,false);hull('ship-down',DOWN,true);
for(const [i,at] of [[54.6,57.4],[104.4,57.6],[78,40.4],[88,94.4]].entries())k.prop('knot-'+(i+1),'act4-net-knot',at,{yaw:i*70});
k.prop('cave','act4-sea-cave',[18.6,61.4],{face:[19,74],tint:0x8f8d88,pad:false,airborne:true,z:7.3}).prop('look-knot','act4-knot-mark',[34,74.4],{yaw:20}).prop('look-net','act4-net-heap',[25,71.6],{yaw:50});
k.prop('safe-house','act4-port-ruin',[148,56.6],{face:[140,66]}).prop('safe-lamp','act2-sent-lamp',[138.4,60.6]).prop('safe-pine','act2-cloud-pine',[135.4,59.4],{scale:.85}).prop('safe-stele','jangseung-worn',[132.6,60.4],{face:[120,72]}).prop('safe-rack','act4-net-rack',[147,65],{yaw:-20});
k.prop('spar-a','act4-bones',[57,80.4],{yaw:70,scale:.62}).prop('spill-a','act3-goods-a',[69,75.4],{yaw:30}).prop('spill-b','cargo_basket',[94,68.4]).prop('spill-c','cargo_crate',[96,78]).prop('spill-d','act3-goods-b',[60.4,72.4],{yaw:-50}).prop('spill-anchor','act4-anchor',[89.6,72.6],{yaw:40}).prop('spill-net','act4-net-heap',[73,75],{yaw:-15});
k.prop('brow-cairn','spirit_cairn',[39.8,36]).prop('brow-pine','act2-cliff-pine-a',[36.4,40.4],{scale:1.1}).prop('hold-lamp','act2-sent-lamp-out',[146.4,81.4]).prop('hold-jars','act2-jars',[143,80.8],{yaw:20,scale:.9}).prop('hold-buddha','act2-small-buddhas-rough',[146.6,84.6],{face:[138,88]});
k.prop('bar-boat','act4-fisher',[45.4,103.6],{yaw:70}).prop('bar-shoe','act2-straw-shoe',[38,101.4],{yaw:30}).prop('bar-chest','act2-old-plate',[36.6,104],{yaw:10}).prop('shoal-bones','act4-bones',[83,96.4],{yaw:20,scale:.6}).prop('east-brow-signal','act4-signal',[139,36.8],{face:[90,60]});
k.wall('safe-w',[[137,67.6],[143,67.4],[149,68]],{gaps:[[4,7]]}).wall('look-w',[[27,75],[31,76]],{style:'fieldstone'});
k.scatter({id:'cliff-pine',of:{'act2-cliff-pine-a':1,'act2-cliff-pine-b':1},step:6,scale:[.8,1.3],slope:[0,46],way:[2.8,60],limit:26,density:(x,y,a)=>a.z>8?.5:0});
k.scatter({id:'pine',of:{pine_a:1,pine_b:1},step:4.4,scale:[.8,1.2],slope:[0,46],way:[4,80],limit:60,density:(x,y,a)=>a.z>10&&(x<24&&y<60||x>150)?.6:0});
k.scatter({id:'wet-stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:4,scale:[.5,1.3],way:[2.4,60],limit:50,density:(x,y,a)=>a.z<3&&a.z>-.3?.4:0});
k.brush({density:.35}).scree({density:.5});

k.anchors({start:[20,68.6],look:[33,71],west:[52,76.4],cradle:[79,69],bow:[71,69.6],stern:[88,70],'at-1':[55.6,61],'at-2':[103.6,61.4],'at-3':[78,44],'at-4':[88,91.6],east:[118,73.4],safe:[140,62.4],'safe-b':[143.6,60.6],'safe-c':[144,64],'safe-d':[139,65.6],exit:[146,61.4],out:'exit',
  side:[78.6,64.4],'side-b':[80.8,63.8],'side-c':[83,64.4],'side-d':[76,63.8],'ship':[79,58],
  'trace-brow':[38,39.4],'trace-hold':[142.6,83.6],'trace-bar':[37.4,102.6],'trace-shoal':[90.4,95.4],'trace-east':[139.6,40.4],'trace-spill':[69.4,73.4],'trace-house':[143,58.4]});
const foe=(id,at,kind,level,role,look,o={})=>k.actor(id,at,{kind,level,role,look,...o});
foe('net-ghost',[79,68.6],'netGhost',26,'B1',[40,74],{elite:true});
foe('spine-shade',[52,77.6],'drowned',24,'A1',[36,72]);foe('spine-lamp',[57,74.4],'seaLamp',24,'A1',[36,72]);foe('reef-crab',[46,70],'mudCrab',24,'A1',[36,72]);foe('reef-crab-b',[60,77],'mudCrab',24,'A1',[36,72]);
foe('north-crab',[74,43],'mudCrab',24,'X1',[60,44]);foe('north-drowned',[83,43],'drowned',24,'X1',[96,46]);foe('shoal-ghost',[86,93.4],'ghost',24,'X2',[90,82]);
foe('east-shade',[106,75.6],'drowned',24,'C1',[90,72]);foe('east-lamp',[112,72.6],'seaLamp',24,'C1',[90,72]);foe('reef-drowned',[101,75.4],'drowned',24,'C1',[90,72]);
k.spawn('wave-a/0',[66,71],{kind:'drowned',level:24,role:'S1'}).spawn('wave-a/1',[48,73],{kind:'drowned',level:24,role:'S1'}).spawn('wave-a/2',[64,76.6],{kind:'mudCrab',level:24,role:'S1'});
k.spawn('wave-b/0',[96,70],{kind:'drowned',level:24,role:'S2'}).spawn('wave-b/1',[104,78],{kind:'mudCrab',level:24,role:'S2'}).spawn('wave-b/2',[92.4,75],{kind:'seaLamp',level:24,role:'S2'}).spawn('wave-b/3',[99,66],{kind:'drowned',level:24,role:'S2'});
for(const [id,at] of [['npc-dosik',[76.4,58.6]],['npc-sook',[80.4,58.8]],['npc-man',[83,59.4]],['npc-old',[73.6,58]]])k.actor(id,[...at,UP+2.6],{role:'NPC',look:[78,80]});
k.rest([4,68,7],{name:'굴 앞 바위턱',size:4.6,heading:[40,100]});
k.walk('start','look','west','cradle','east','safe','exit').walk('west','at-1').walk('east','at-2').walk('west','at-3','east').walk('cradle','at-4','trace-shoal').walk('start','trace-brow').walk('start','trace-bar').walk('safe','trace-hold').walk('safe','trace-east').walk('cradle','side','safe').walk('safe','trace-house');
await k.build();
