// 18장 · 묵종. A hall wound half round one bell. The road keeps to the wall and
// looks down on it the whole way; everything that ties the bell down is in reach.
import {chapter} from '../act2-kit/kit.mjs';
import {bell,hall,works} from './hall.mjs';

// One to a cord, and the road held above them. The floor fills when the drum turns.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:18,title:'묵종',size:[120,118],play:[9,14,111,104],cave:true,campaign:{behaviors:{
  'cord-ghost':keep('cord-west-at',7),'cord-ghost-b':keep('cord-west-at',7),'gallery-warden':keep('cord-north-at',8),'gallery-lantern':keep('cord-north-at',9),
  'east-mourner':keep('cord-east-at',9),'east-warden':keep('cord-east-at',9),'gallery-shade':wait(14,'hunt','gallery'),'gallery-shade-b':wait(14,'hunt','gallery'),
  'seat-shade':wait(12,'hunt','seat'),'seat-shade-b':wait(12,'hunt','seat')}}});

hall(k);
works(k,{wedge:['act2-bell-wedge',{flag:'bell',is:false}],
  bell:['act2-mukjong',{flag:'bell',is:false},{lift:1.15}],'bell-high':['act2-mukjong',{flag:'bell',is:'raised'},{lift:4.15}]});
k.bend('mukjong',bell,{r:15,z:[0,14],pull:46,vanish:{skill:'A01',r:6.6,z:[.6,12.4]}});

k.prop('cord-west','act2-knot',[36.6,50,3.4],{face:[60,58],pad:false}).prop('cord-east','act2-knot',[81.6,62],{face:[60,58]}).prop('cord-north','act2-knot',[60,28,6.8],{face:[60,58],pad:false});
k.prop('signal-post','act2-prop-post',[71.8,68.6],{yaw:20}).prop('plate-a','act2-old-plate',[49.4,70.6],{face:[56,82]}).prop('jars','act2-jars',[74.6,49.6],{yaw:40}).prop('tools','act2-tools',[79.6,70.4],{yaw:-30});
k.prop('lamp-bell-a','act2-lantern-post',[51.4,66.6]).prop('lamp-bell-b','act2-lantern-post',[70.6,64.4]).prop('lamp-entry','act2-lantern-post',[21.6,64.6,12]).prop('lamp-west','act2-lantern-post',[28,40]).prop('lamp-north','act2-lantern-post',[56.8,27]).prop('lamp-east','act2-lantern-post',[89.6,50]).prop('lamp-floor','act2-lantern-post',[72.4,71.6]).prop('lamp-steps','act2-lantern-post',[37.8,79.4]).prop('lamp-ledge','act2-lantern-post',[52.6,75]);

k.prop('rack-a','act2-bell-rack',[46.4,100.2,-.9],{face:[47.6,95],pad:false}).prop('rack-b','act2-bell-rack',[44.8,98.6,-.9],{face:[48,97.6],pad:false}).prop('rack-lamp','act2-sent-lamp',[48.8,99.4,-.9],{yaw:30,scale:1.3,pad:false});
k.scree().cover().cavern({density:.45});

k.anchors({start:[20.4,69,12],signal:[70.4,66.8],'bell-gap':[60,65.6],'safe-ledge':[41.4,81.2,1.9],chock:[61.8,65.4],'npc-yuheon':[57,68],stands:[58,67.2],'npc-trapped-a':[59,65.6],'npc-trapped-b':[60.4,66.4],'npc-trapped-c':[61.6,65.4],
  'trace-pots':[56,65.4],'trace-inside':[64,65.6],exit:'safe-ledge','cord-west-at':[38.6,50.8,3.4],'cord-east-at':[80,63],'cord-north-at':[60,26,6.8],skylight:[41.4,81,1.9],rack:[47.2,97.6]});
k.actor('npc-yuheon','npc-yuheon',{kind:'keeper',level:16,role:'X1',look:[42,82]});
k.actor('npc-trapped-a','npc-trapped-a',{kind:'npc',role:'trapped-a'}).actor('npc-trapped-b','npc-trapped-b',{kind:'npc',role:'trapped-b'}).actor('npc-trapped-c','npc-trapped-c',{kind:'npc',role:'trapped-c'});
k.actor('gallery-shade',[30.6,35.4],{kind:'shade',level:14,role:'A1',look:[20,60]}).actor('gallery-warden',[62.6,24.4,6.8],{kind:'warden',level:14,role:'A1',look:[40,28]});
k.actor('floor-picks',[69,72.4],{kind:'picks',level:14,role:'B1',look:[50,76]}).actor('floor-muyeo',[50.6,61],{kind:'muyeo',level:14,role:'B1',look:[46,78]});
k.actor('east-mourner',[84,64],{kind:'mourner',level:14,role:'C1',look:[70,68]});
k.actor('gallery-shade-b',[33.4,32.8,9.2],{kind:'shade',level:14,role:'A1',look:[22,58]}).actor('gallery-lantern',[66.4,25,6.4],{kind:'lantern',level:14,role:'A2',look:[48,27]}).actor('cord-ghost',[37.4,51.6,3.4],{kind:'ghost',level:14,role:'B2',look:[40,62]}).actor('cord-ghost-b',[35.2,51.4,3.4],{kind:'ghost',level:14,role:'B2',look:[40,64]});
k.actor('floor-picks-b',[66.6,73.6],{kind:'picks',level:14,role:'B1',look:[50,77]}).actor('seat-shade',[53.6,71],{kind:'shade',level:14,role:'B3',look:[46,78]}).actor('seat-shade-b',[57.4,73.4],{kind:'shade',level:14,role:'B3',look:[46,79]}).actor('east-warden',[82.4,65.8],{kind:'warden',level:14,role:'C1',look:[70,68]}).actor('east-lantern',[87.6,61.6],{kind:'lantern',level:14,role:'C1',look:[72,66]});
k.spawn('crew/2',[90.4,67.4],{kind:'lantern',level:14,role:'S1'}).spawn('crew/3',[86.6,66.6],{kind:'picks',level:14,role:'S1'}).spawn('echo-a/2',[74.4,56],{kind:'resonance',level:14,role:'S2'}).spawn('echo-b/2',[70.4,48.4],{kind:'resonance',level:14,role:'S3'});
k.spawn('crew/0',[88,69],{kind:'picks',level:14,role:'S1'}).spawn('crew/1',[84.6,71],{kind:'geuseundae',level:14,role:'S1'});
k.spawn('echo-a/0',[50.6,54],{kind:'resonance',level:14,role:'S2'}).spawn('echo-a/1',[70,53],{kind:'resonance',level:14,role:'S2'});
k.spawn('echo-b/0',[52,69.6],{kind:'resonance',level:14,role:'S3'}).spawn('echo-b/1',[74,60],{kind:'resonance',level:14,role:'S3'});
k.rest([14,110,8],{name:'벽 뒤의 통로',size:6});
k.walk('start','safe-ledge','signal').walk('start','cord-north-at','cord-east-at','signal').walk('signal','cord-west-at').walk('bell-gap','safe-ledge').walk('safe-ledge','rack');
await k.build();
