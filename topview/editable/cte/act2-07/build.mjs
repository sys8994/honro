// 17장 · 빠진 축. A works hung over the same abyss. One frame as tall as a pagoda
// stands on the brink; its pin was wrapped in oilcloth and thrown where nobody looks.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth}=form;

// Whoever holds a crossing stands under a hung stone. The yard only wakes to noise.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:17,title:'빠진 축',size:[116,110],play:[8,16,108,97],cave:true,campaign:{behaviors:{
  'pier-warden':keep('rock-b',5),'pier-picks':keep('rock-b',5),'pier-lantern':keep('rock-b',5),
  'ledge-picks':keep('rock-a',6),'ledge-picks-b':keep('rock-a',6),'ledge-ghost':keep('rock-a',7),
  'yard-cart':wait(17,'hunt','yard'),'yard-picks-b':wait(17,'hunt','yard'),'yard-picks-c':wait(17,'hunt','yard')}}});

k.cave('works',{floor:2.4,wall:32,shape:[{line:[[26,84,13],[48,80,15],[72,80,13]]},{line:[[24,58,19],[58,56,24],[92,58,19]]},{line:[[32,38,11],[58,38,13],[88,37,11]]},{line:[[24,44,3.4],[18.4,46.4,2.8],[14.8,43.6,6]]}],soft:5,
  // As low as a mine gets, but for the shaft they cut upward to stand the frame in.
  roof:{neck:4.6,hall:8.8,domes:[[54,45,15,18.5],[52,62,13,13.5],[70,62,9,12],[40,58,8,13],[14.8,43.6,5.6,6.8]],press:[{line:[[27,66],[34,65],[42,65]],half:2.6,clear:4.8},{line:[[78,28],[82,38],[80,46]],half:2.6,clear:4.8},{line:[[36,30],[40,40]],half:2.6,clear:4.6},{line:[[48,84],[52,74]],half:2.4,clear:5}],teeth:42,pillars:6}});

// South bank, the bridgehead, and the long way down to the ledge.
k.trail('arrive',[[21,93,6],[25,88,5.4],[34,83,4.6],[46,81,4.4]],{half:2,paved:true});
k.shelf('south',[56,79,4.4],{shape:[{line:[[42,81,5.4],[56,79.4,6.2],[70,78,6.4]]}],lip:1.8});
k.trail('down',[[42,82,4.4],[33,77.6,3.2],[25,73.6,.6],[20.4,68,-1.8],[24,63.6,-3.6],[30,63.4,-4]],{half:1.7,shoulder:1.6});
k.shelf('ledge',[36,63,-4],{shape:[{line:[[30,63.6,3.4],[42,62.6,4.4]]}],lip:1.3});

// The gulf, with a slot cut back under the drum.
k.chasm('gulf',{shape:[{polygon:[[2,51],[22,51.4],[36,50],[45,50.6],[50.4,49.4],[51,41.6],[57,41.6],[57.6,49.4],[63,50.4],[78,50.4],[92,51],[114,50],[114,69],[94,71.4],[78,71],[66,71.4],[54,72.4],[44,71],[34,70.4],[24,68],[2,66]]}],fall:44,run:4.4,rough:1.6,soft:2.4});
k.shelf('pier',[70,60.6,3.5],{r:4,lip:1.3});
k.bridge('south-bridge',[70.6,71.4,4.4],[70.2,64.2,3.5],{style:'cave-slab',width:3}).bridge('north-bridge',[70,57,3.5],[71.4,49.4,2.4],{style:'cave-slab',width:3});
k.shelf('low-landing',[38,47,-3.4],{r:2.8,lip:1.4});
k.bridge('low-bridge',[38.6,59.4,-4],[38,49.4,-3.4],{style:'cave-timber',width:2.2});
k.trail('climb',[[38,47,-3.4],[32,44.4,-1.4],[26.6,40.6,.6],[28.4,35.4,2.4]],{half:1.6,shoulder:1.4});

// Off the climb, behind the wall of the works: where one man put every pin that
// did not hold, in the order they did not hold.
k.trail('pins-way',[[26.4,42.6,.2],[22.6,45.4,-.4],[18.4,46,-.7],[15.6,44.6,-.8]],{half:1.3,shoulder:1.3}).shelf('pins-room',[14.4,43.4,-.8],{r:4.6,lip:1.2});
// The works: a floor swept flat by forty years of feet.
k.shelf('floor',[62,37,2.4],{shape:[{line:[[31,34.4,5],[46,35,6.6],[62,36.6,8],[80,37,8],[92,37,5.6]]},{line:[[46.6,42,3.2],[46.6,47,2.6]]},{line:[[62,42,4],[62,47,2.8]]}],lip:1.5});
k.trail('yard',[[34,35,2.4],[50,34,2.4],[66,38,2.4],[78,38,2.4],[88,36,2.4]],{half:2});
k.trail('mouth',[[88,36,2.4],[92.4,30.4,2.2],[96.6,24,1.4],[100,17,.6]],{half:1.9,shoulder:.9,outside:true});

k.touch((x,y,z)=>{const d=Math.max(Math.abs(x-54)-3.1,41.4-y);return y<51&&d<.3?z+(-30-z)*smooth(d,.3,-.3):z;});
k.work('frame',[54,42.4],2.4,{frame:['act2-bell-frame'],'frame-axle':['act2-bell-axle'],'frame-ropes':['act2-bell-ropes']},{face:[54,70]});
k.prop('old-pin','act2-axle',[42.6,63.4,-4],{yaw:24,pad:false,state:{flag:'carried',is:false}}).prop('pin-seat','act2-axle',[65.9,45.8],{yaw:88,pad:false,state:{flag:'turning',is:true}});

k.prop('hung-a','act2-hung-rock-high',[34.6,62.6,-4],{pad:false,roof:false}).prop('hung-b','act2-hung-rock-high',[70.2,60.6,3.5],{pad:false,roof:false}).prop('hung-c','act2-hung-rock-high',[44.6,35,2.4],{pad:false,roof:false});
k.crag('hearth',[79,28.8],[1.7,1.3,1.05],{kind:'shelf'});
k.prop('anvil-a','act2-anvil',[75,33.4],{yaw:16}).prop('tools-a','act2-tools',[72.4,30.6],{yaw:8}).prop('tools-b','act2-tools',[82.6,32],{yaw:-24}).prop('works-cart','cave-quarry-cart',[40,31.6],{yaw:74}).prop('plate','act2-old-plate',[87.6,41],{face:[80,48]}).prop('post-a','act2-prop-post',[90.6,29.4],{yaw:32}).prop('spare','cut-log',[52,30.6],{yaw:84}).prop('crate-a','cargo_crate',[84.6,43],{yaw:22}).prop('crate-b','cargo_crate',[33,30.6],{yaw:50});
k.prop('mouth-gate','cave-timber-gateway',[92.6,30],{face:[86,38],pad:false});
k.prop('lamp-start','act2-lantern-post',[30.6,86.4]).prop('lamp-south','act2-lantern-post',[61.4,82.4]).prop('lamp-bridge','act2-lantern-post',[74.8,76]).prop('lamp-ledge','act2-lantern-post',[29,66.2,-4]).prop('lamp-west','act2-lantern-post',[36.6,38.4]).prop('lamp-east','act2-lantern-post',[76.6,46.2]).prop('lamp-frame','act2-lantern-post',[65,34.4]).prop('lamp-brink','act2-lantern-post',[43.6,39]).prop('lamp-mouth','act2-lantern-post',[87,31]);

for(const [i,[x,y,f]] of [[11.4,43.6,[16,43.8]],[13,41,[14.6,46]],[15.4,41,[14.8,46]],[17,42.4,[13,44]]].entries())k.prop('pins-'+i,'act2-failed-pins',[x,y,-.8],{face:f,pad:false});
k.prop('pins-lamp','act2-sent-lamp',[14.2,42.2,-.8],{yaw:20,scale:1.3,pad:false}).prop('pins-tools','act2-tools',[12.6,46.4,-.8],{yaw:-30,pad:false});
k.scree().cover().cavern({density:.4});

k.anchors({start:[27,87,5.2],axle:[41,64.8,-4],repair:[64,42.4,2.4],'work-mason':[65.4,40.4],'work-gilchan':[66.4,37.4],out:[89.6,34.2],exit:'out',
  'rock-a':[34.6,62.6,-4],'rock-b':[70.2,60.6,3.5],'rock-c':[44.6,35,2.4],'trace-tools':[73.6,35],'trace-log':[83.4,34.6],'trace-plate':[86.4,43],pins:[14.6,44.6]});
k.actor('npc-seokgong','npc-seokgong',{kind:'npc',role:'mason',look:[60,60]}).actor('npc-gilchan','npc-gilchan',{kind:'npc',role:'son',look:[60,60]});
k.anchors({'npc-seokgong':[50,81.6],'npc-gilchan':[52.4,82.8]});
k.actor('pier-warden',[69,60.2,3.5],{kind:'warden',level:13,role:'A1',look:[66,80]}).actor('ledge-picks',[33.4,64.4,-4],{kind:'picks',level:13,role:'A1',look:[24,66]});
k.actor('gulf-bat',[79.4,44],{kind:'bat',level:13,role:'B2',look:[56,80]}).actor('yard-cart',[47.4,33.4],{kind:'minecart',level:13,role:'B1',look:[34,36]});
k.actor('yard-picks',[72.6,42],{kind:'picks',level:13,role:'B1',look:[71,60]}).actor('yard-shade',[84,38.6],{kind:'shade',level:13,role:'C1',look:[70,50]});
k.actor('pier-picks',[71.6,61.6,3.5],{kind:'picks',level:13,role:'A2',look:[68,80]}).actor('pier-lantern',[70.8,58.6,3.5],{kind:'lantern',level:13,role:'A2',look:[62,79]}).actor('ledge-picks-b',[36.4,64.2,-4],{kind:'picks',level:13,role:'A1',look:[24,67]}).actor('ledge-ghost',[32.6,62.2,-4],{kind:'ghost',level:13,role:'A1',look:[22,68]}).actor('way-shade',[24.4,72,0],{kind:'shade',level:13,role:'A3',look:[34,78]});
k.actor('yard-picks-b',[50.4,35.6],{kind:'picks',level:13,role:'B1',look:[36,36]}).actor('yard-picks-c',[45,37.4],{kind:'picks',level:13,role:'B1',look:[36,38]}).actor('gulf-bat-b',[82.4,45],{kind:'bat',level:13,role:'B2',look:[60,80]}).actor('yard-shade-b',[80.6,40.6],{kind:'shade',level:13,role:'C1',look:[70,52]}).actor('mouth-warden',[86,35.6],{kind:'warden',level:13,role:'C1',look:[70,42]});
k.spawn('hammer-sound/3',[88,35],{kind:'picks',level:13,role:'S1'}).spawn('hammer-sound/4',[36,36.4],{kind:'mourner',level:13,role:'S1'}).spawn('over-bridge/2',[66,77.6],{kind:'hound',level:13,role:'S2'}).spawn('over-bridge/3',[73.4,74.6],{kind:'warden',level:13,role:'S2'});
k.spawn('hammer-sound/0',[31.6,35.4],{kind:'picks',level:13,role:'S1'}).spawn('hammer-sound/1',[89,38.6],{kind:'geuseundae',level:13,role:'S1'}).spawn('hammer-sound/2',[34.6,33.2],{kind:'ghost',level:13,role:'S1'});
k.spawn('over-bridge/0',[68.6,75.4],{kind:'warden',level:13,role:'S2'}).spawn('over-bridge/1',[71.8,77],{kind:'hound',level:13,role:'S2'});
k.rest([24,102.6,6.4],{name:'작업장 어귀',size:6});
k.walk('start','axle','repair').walk('npc-seokgong','work-mason').walk('npc-gilchan','work-gilchan').walk('repair','out').walk('axle','pins');
await k.build();
