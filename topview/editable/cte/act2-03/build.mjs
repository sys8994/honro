// 13장 · 매달린 돌. A cavern whose roof fell in. The path clings to the wall and
// winds down to one shaft of day; what hangs over the gate is as heavy as the gate.
import {chapter,form} from '../act2-kit/kit.mjs';

const k=chapter({stage:13,title:'매달린 돌',size:[108,112],play:[8,14,100,98],cave:true});

k.cave('sink',{floor:0,wall:27,shape:[[56,60,27],{line:[[28,72,15],[26,50,14],[40,42,13],[60,40,12],[82,44,13],[86,60,12]]},{line:[[17.4,70,6],[17.6,54,6]]},{line:[[60,42,11],[60,33.6,9.4]]},{line:[[60,29.6,5],[60,20,5.4]]}],
  roof:{neck:4.4,hall:8.6,skylights:[{at:[60,57],r:5,long:1.3}],domes:[[59,56,15,18],[29,48,8,17]],
    press:[{line:[[40,68],[43,58],[45,46]],half:2.8,clear:4.4},{line:[[74,72],[80,62],[78,48]],half:2.6,clear:4.8},{line:[[52,43],[66,43]],half:2,clear:6}],teeth:40,pillars:7}});

// Down from the rim by the west wall, round to the ledge the hoist hangs from.
k.trail('stair',[[20,84,17.6],[15.6,76,16.4],[16,67,14.7]],{half:1.8,shoulder:2.4});
k.trail('planks-end',[[17,56,14.7],[18.4,49,13.4],[21.6,42,13]],{half:1.7,shoulder:2.2});
k.shelf('hoist-ledge',[29,41,13],{shape:[{line:[[23.4,41,5],[35.6,40.4,5]]}],lip:1.5});
k.trail('west-wall',[[36.6,39.4,13],[42.6,37.6,11],[47,41.6,8.4],[44.4,48.4,5.6],[38.6,54.6,2.6],[40,62,.4]],{half:1.7,shoulder:2});
k.bridge('wall-planks',[16.6,66,14.7],[17.3,57.3,14.7],{style:'cave-timber',width:2.4});
// The working level comes out halfway up the other wall.
k.trail('work-road',[[96,47,11],[90,48.6,10.6],[91,55,8.6],[92,64,5.6],[86,71,2.8],[76,71,.6],[69,65.4,.5],[62,58,.1]],{half:1.8,shoulder:2.2});
k.trail('foot-way',[[29.4,52.4,.4],[34.6,56.6,.9],[41,60.6,.5],[48,58,0]],{half:1.6,shoulder:2}).trail('mid-way',[[56,54,.1],[58.6,46,.3],[60,38,0]],{half:1.8,shoulder:2});
k.shelf('overlook',[84.6,47.6,10.6],{r:4.4,lip:1.6});

k.shelf('floor',[56,58,0],{r:14,lip:7}).shelf('sill',[60,36,0],{half:[9.6,5.4],lip:1.4});
k.shelf('lift-foot',[29.4,51.4,.4],{r:3.4,lip:2.6});
// The hoist straddles a slot in the ledge, open to the south.
k.touch((x,y,z)=>{const d=Math.max(Math.abs(x-29)-1.85,40.6-y);return y<50&&d<.4?z+(.4-z)*form.smooth(d,.4,-.1):z;});
k.shelf('pool-side',[78,55,0],{r:6.4,lip:4});
k.pond('still',{shape:[[76,56,4.4],[79,51,3]],level:-.35,depth:1.5});

k.trail('gate-way',[[60,38,0],[60,30,0],[60,21,0]],{half:3.2,shoulder:1.2});
k.crag('fallen-roof',[52,66],[3.4,2.8,3.4],{kind:'shelf'}).crag('fallen-slab',[66,63.4],[2.6,2.2,2.4],{kind:'shelf',yaw:24}).crag('pillar',[44,69],[3,2.6,8],{kind:'spire'}).crag('gate-left',[48.6,30.6],[3.2,3,12]).crag('gate-right',[71.6,30.6],[3.2,3,12]).crag('west-tooth',[34,66],[2.8,2.4,5]);

k.work('stone-gate',[60,31.6],0,{gate:['act2-stone-gate'],
  'gate-slab':['act2-stone-gate-slab',{flag:'gate-open',is:false}],'gate-slab-up':['act2-stone-gate-slab-up',{flag:'gate-open',is:true}],
  weight:['act2-stone-gate-weight',{flag:'pulled',is:false}],'weight-down':['act2-stone-gate-weight-down',{flag:'pulled',is:true}]},{face:[60,60]});
k.work('hoist',[29,42.4],13,{hoist:['act2-hoist'],'hoist-axle':['act2-hoist-axle'],'hoist-up':['act2-hoist-platform',{flag:'lift',is:false}],'hoist-low':['act2-hoist-platform-low',{flag:'lift',is:'low'}]},{face:[29,60]});


k.mount('gate-lamp','cave-work-lamp',[52.6,33.4,3]).mount('gate-lamp-b','cave-work-lamp',[70,33.4,3]).mount('ledge-lamp','cave-work-lamp',[25,36.4,15]).mount('stair-lamp','cave-work-lamp',[13.6,78,18.4]);
k.prop('lunch','act2-tools',[24.2,41.6],{yaw:30,pad:false}).prop('foot-crate','cargo_crate',[33.4,54.6],{yaw:20}).prop('foot-prop','act2-prop-post',[32.4,51.2],{yaw:12}).prop('sill-stone','cut-log',[70.6,38.6],{yaw:70});
k.hang({on:'sink-roof',count:26});
k.scree().cover().cavern().fungi({density:.6});

k.anchors({start:[20,82.4,17.4],'start-high':[93.4,47.8,10.8],gate:[60,34.6],through:[60,26],exit:'through',weight:[65.5,30.7],'weight-foot':[65.6,33.6],
  'lift-top':[33.2,41.2,13],'lift-bottom':[29.4,52],'mason-seat':[43,60],'mason-gate':[56.4,36.4],'trace-groove':[53.6,34.6],'trace-lunch':[22.6,43.4,13],'trace-tally':[84,46,10.6]});
k.actor('npc-seokgong',[29.6,49.6],{kind:'npc',role:'mason',look:[29,41]});
k.actor('rope-spirit',[31.6,50.6],{kind:'ghost',level:11,role:'B1',look:[36,60]});
k.actor('wall-lantern',[17.6,53,13.8],{kind:'lantern',level:10,role:'A1',look:[16,66]}).actor('wall-bat',[46,56],{kind:'bat',level:10,role:'A1',look:[16,66]});
k.actor('floor-picks',[62,49],{kind:'picks',level:11,role:'B1',look:[50,60]}).actor('gate-picks',[66.4,35.4],{kind:'picks',level:11,role:'C1',look:[60,50]}).actor('gate-warden',[64,37.4],{kind:'warden',level:11,role:'C1',look:[60,52]});
k.actor('high-crow',[66,54],{kind:'crow',level:10,role:'D1',look:[88,52]});
k.spawn('behind-gate/0',[59,27],{kind:'shade',level:11,role:'S1'}).spawn('behind-gate/1',[61.4,25],{kind:'mourner',level:11,role:'S1'});
k.rest([99,103,3],{name:'돌계단 참',size:8});
k.walk('start','lift-top','gate').walk('start-high','gate','through').walk('gate','lift-bottom','mason-seat');

await k.build();
