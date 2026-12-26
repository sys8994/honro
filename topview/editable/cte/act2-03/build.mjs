// 13장 · 매달린 돌. A cavern whose roof fell in. The path clings to the wall and
// winds down to one shaft of day; what hangs over the gate is as heavy as the gate.
import {chapter,form} from '../act2-kit/kit.mjs';

// The guard of the gate stands where the weight will fall, and does not leave it.
const keep=(anchor,radius)=>({mission:'defend',anchor,radius}),wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})});
const k=chapter({stage:13,title:'매달린 돌',size:[108,112],play:[8,14,100,98],cave:true,campaign:{behaviors:{
  'gate-picks':keep('weight-foot',7),'gate-picks-b':keep('weight-foot',7),'gate-picks-c':keep('weight-foot',7),'gate-warden':keep('weight-foot',7),
  'ledge-picks':keep('lift-top',6),'floor-shade':wait(12,'hunt','floor'),'floor-shade-b':wait(12,'hunt','floor')}}});

k.cave('sink',{floor:0,wall:27,shape:[[56,60,27],{line:[[28,72,15],[26,50,14],[40,42,13],[60,40,12],[82,44,13],[86,60,12]]},{line:[[17.4,70,6],[17.6,54,6]]},{line:[[60,42,11],[60,33.6,9.4]]},{line:[[60,29.6,5],[60,20,5.4]]},{line:[[85.6,72,3],[87,79,2.6],[86.6,85,5.6]]}],
  roof:{neck:4.4,hall:8.6,skylights:[{at:[60,57],r:5,long:1.3},{at:[87,84.4],r:2.3,long:1.2}],domes:[[59,56,15,18],[29,48,8,17],[86.8,84.6,5,10]],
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
// A crack in the south wall that a body has to turn sideways for. Behind it the
// roof has let in one more small piece of day, and something has grown in it.
k.trail('leaf-way',[[85.4,70.8,2.8],[86.4,75,2.7],[86.6,79.4,2.5]],{half:1.2,shoulder:1.2}).shelf('leaf-room',[86.6,84.4,2.4],{r:4.4,lip:1.4});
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
k.prop('leaf-tree','act2-maple',[87.8,83],{yaw:.7,scale:1.05}).prop('leaf-stone','act2-pond-stone-b',[84.2,82.8],{yaw:.4}).prop('leaf-seat','act2-pond-stone-a',[85,86.6],{yaw:.3,scale:.9}).prop('leaf-sign','act2-asters',[84.4,73.4],{scale:.7,pad:false});
for(const [i,[x,y,a,z]] of [[89.6,85.2,'act2-asters',1],[88.6,87,'act2-irises',.9],[83.6,85,'act2-asters',.8],[86.2,81.4,'act2-asters',.7]].entries())k.prop('leaf-'+i,a,[x,y],{scale:z,yaw:i*1.9,pad:false});
k.hang({on:'sink-roof',count:26});
k.scree().cover().cavern().fungi({density:.6});

k.anchors({start:[20,82.4,17.4],'start-high':[93.4,47.8,10.8],gate:[60,34.6],through:[60,26],exit:'through',weight:[65.5,30.7],'weight-foot':[65.6,33.6],
  'lift-top':[33.2,41.2,13],'lift-bottom':[29.4,52],'mason-seat':[43,60],'mason-gate':[56.4,36.4],'trace-groove':[53.6,34.6],'trace-lunch':[22.6,43.4,13],'trace-tally':[84,46,10.6],leaf:[86.2,84.6]});
k.actor('npc-seokgong',[29.6,49.6],{kind:'npc',role:'mason',look:[29,41]});
k.actor('rope-spirit',[31.6,50.6],{kind:'ghost',level:11,role:'B1',look:[36,60]});
// The wall: nothing here can stand beside anything else, and every step has a drop.
k.actor('wall-lantern',[17.6,53,13.8],{kind:'lantern',level:10,role:'A1',look:[16,66]}).actor('wall-bat',[46,56],{kind:'bat',level:10,role:'A1',look:[16,66]}).actor('wall-bat-b',[44,58.4],{kind:'bat',level:10,role:'A1',look:[16,66]}).actor('ledge-picks',[24.6,40.6,13],{kind:'picks',level:10,role:'A2',look:[18,50]}).actor('west-lantern',[45.2,40.2,9.4],{kind:'lantern',level:10,role:'A2',look:[36,40]});
k.actor('floor-picks',[62,49],{kind:'picks',level:11,role:'B2',look:[50,60]}).actor('floor-picks-b',[64.4,51.4],{kind:'picks',level:11,role:'B2',look:[52,60]}).actor('floor-shade',[50.4,52.6],{kind:'shade',level:11,role:'B2',look:[42,60]}).actor('floor-shade-b',[70.6,57],{kind:'shade',level:11,role:'B2',look:[78,64]});
// Four under one stone.
k.actor('gate-picks',[66.4,35.4],{kind:'picks',level:11,role:'C1',look:[60,50]}).actor('gate-picks-b',[63.4,35.6],{kind:'picks',level:11,role:'C1',look:[56,50]}).actor('gate-picks-c',[67.6,33.8],{kind:'picks',level:11,role:'C1',look:[66,50]}).actor('gate-warden',[64.8,37.4],{kind:'warden',level:11,role:'C1',look:[60,52]});
k.actor('high-crow',[66,54],{kind:'crow',level:10,role:'D1',look:[88,52]}).actor('high-crow-b',[72,60.6],{kind:'crow',level:10,role:'D1',look:[90,56]}).actor('road-lantern',[91,59.4],{kind:'lantern',level:10,role:'D1',look:[90,48]});
k.spawn('behind-gate/0',[59,27],{kind:'shade',level:11,role:'S1'}).spawn('behind-gate/1',[61.4,25],{kind:'mourner',level:11,role:'S1'});
k.spawn('behind-gate/2',[58.6,23.4],{kind:'shade',level:11,role:'S1'}).spawn('behind-gate/3',[61.6,22.2],{kind:'ghost',level:11,role:'S1'});
k.rest([99,103,3],{name:'돌계단 참',size:8});
k.walk('start','lift-top','gate').walk('start-high','gate','through').walk('gate','leaf').walk('gate','lift-bottom','mason-seat');

await k.build();
