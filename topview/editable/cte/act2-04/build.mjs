// 14장 · 가만한 등잔. Three streets of stone houses, one above another, inside a
// mountain. People keep a lamp that stands still. What is not a lamp gutters.
import {chapter,form} from '../act2-kit/kit.mjs';

// Each house is held by something of its own: on the top street by weight, in the
// middle by fire on a narrow ledge, below by what lies flat until somebody comes near.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:14,title:'가만한 등잔',size:[106,106],play:[7,12,100,95],cave:true,campaign:{behaviors:{
  'gilchan-guard':keep('npc-gilchan',6),'top-warden':keep('npc-gilchan',11),'top-hound':wait(13,'hunt','top'),'top-hound-b':wait(13,'hunt','top'),
  'okbun-fire':keep('npc-okbun',7),'okbun-fire-b':keep('npc-okbun',7),
  'mansu-shade':wait(12,'hunt','low'),'mansu-shade-b':wait(12,'hunt','low')}}});

k.cave('hollow',{floor:0,wall:30,shape:[{line:[[28,72,17],[54,70,20],[82,68,16]]},{line:[[28,46,15],[56,42,16],[80,44,15]]},{line:[[26,28,13],[56,25,13],[82,28,13]]},{line:[[17.6,79,4.4],[16.4,85.6,6]]},{line:[[92,72,4],[91.6,79.6,5.6]]}],
  roof:{neck:5,hall:9.4,skylights:[{at:[60.4,76.4],r:3,long:1.25}],domes:[[57,71,17,16],[16.6,85,6,8.4],[92,79.6,5.4,7.6]],
    press:[{line:[[20,58],[28,54],[38,54]],half:2.6,clear:5},{line:[[72,56],[84,54],[92,58]],half:2.6,clear:5},{at:[47,34],r:4.4,clear:7}],columns:[[90,52,1.7]],teeth:36,pillars:5}});

// The three streets.
k.shelf('yard',[54,67,0],{r:12.5,lip:4}).shelf('low-west',[27,68,1.2],{r:6,lip:3}).shelf('low-east',[82,66,1.4],{r:6,lip:3});
k.shelf('mid-west',[36,46.4,6.2],{shape:[{line:[[30,45,6.4],[42,45,6.4]]}],lip:1.4}).shelf('mid-east',[68,46.4,6.2],{shape:[{line:[[61,45.4,6.4],[76,44.8,6.8]]}],lip:1.4});
k.shelf('top-west',[33,27.4,12.8],{shape:[{line:[[28,27,6.4],[39,26,6]]}],lip:1.4}).shelf('top-mid',[56,25.4,12.8],{r:5.6,lip:1.6}).shelf('top-east',[77,28,12.2],{shape:[{line:[[72,27.4,6.6],[83,26.8,6.8]]}],lip:1.4});
k.trail('entry',[[80,87,-.2],[74,81,-.1],[66,76,0]],{half:2.2});
k.trail('low-road-w',[[44,68,0],[34,69,.8],[28,69,1.2]],{half:1.9}).trail('low-road-e',[[66,67,0],[74,67,.8],[81,67,1.4]],{half:1.9});
k.trail('stair-west',[[30,63.6,1.2],[21,60,3],[20.6,53,4.8],[27,48,6.2]],{half:1.6,shoulder:1.8,paved:true});
k.trail('stair-mid',[[45.6,60.4,.2],[47.6,56,1.9],[53.4,53,4],[60.4,50.6,6.2]],{half:1.6,shoulder:1.8,paved:true});
k.trail('mid-way',[[42,46.6,6.2],[51,47.4,6.2],[61,47,6.2]],{half:1.7,shoulder:1.8});
k.trail('stair-up-west',[[31,42.6,6.2],[23,40,8.4],[20.6,34,10.6],[26,29,12.8]],{half:1.5,shoulder:1.8,paved:true});
k.trail('stair-up-east',[[77,41.8,6.2],[85,39,8.4],[87.6,33.4,10.4],[83,29,12.2]],{half:1.5,shoulder:1.8,paved:true});
k.trail('top-way',[[61,26.2,12.8],[67,28.2,12.4],[72,28.8,12.2]],{half:1.6,shoulder:1.8});
// Below the street a stair nobody sweeps. One house, and the table still laid.
k.trail('sunk-way',[[24.6,72.4,1],[20.4,75.6,-.4],[17.6,79.6,-1.8]],{half:1.4,shoulder:1.6,paved:true}).shelf('sunk-court',[16.4,85.4,-2],{r:5,lip:1.6});
// Where the water leaves the village: a stone to kneel on, and what was sent from it.
k.trail('adrift-way',[[87.6,69.4,1.2],[91.6,73.4,.3],[92.6,76.6,-.2]],{half:1.3,shoulder:1.5}).shelf('adrift',[92.4,77.6,-.2],{r:2.6,lip:1.2});
k.pond('adrift-water',{shape:[[92.6,81.8,2.7],[90.2,82.6,2]],level:-.62,depth:.9});
k.bridge('high-bridge',[41.4,27,12.8],[50.8,26.4,12.8],{style:'cave-timber',width:2.2});
// Two ways out: under with the water, or over the rocks.
k.trail('water-way',[[86,66,1.2],[92,60,-.4],[95,52,-1.4],[95.4,46,-1.8]],{half:1.8,shoulder:2});
k.trail('rock-way',[[24,28,12.8],[17,25,14.4],[13.6,19,16.2]],{half:1.6,shoulder:2});

// Older than the temple: two pairs of cradles cut for something enormous.
k.touch((x,y,z)=>{let d=9;for(const a of [47.2,51.4])for(const b of [69.4,75.6])d=Math.min(d,Math.max(Math.abs(x-a)-.95,Math.abs(y-b)-2.5));return d<.9?z-.42*(1-form.smooth(d,-.3,.9)):z;});
k.pond('mirror',{shape:[[66,72.6,4.2],[71,74.4,3]],level:-.22,depth:1});
k.crag('yard-tooth',[37,76],[2.6,2.2,3]).crag('street-tooth',[45,37.6],[2.6,2.2,5.6],{kind:'spire'}).crag('east-tooth',[92,72],[2.6,2.4,6],{kind:'spire'});

// Houses with somebody at home, and houses with something.
const S=[0,40];
k.prop('lamp-house','act2-house-c',[56,61.6],{scale:1.5}).prop('house-gilchan','act2-house-a',[30.6,25],{scale:1.2}).prop('house-okbun','act2-house-b',[70.4,43.4],{scale:1.2}).prop('house-mansu','act2-house-a',[24.6,65.4],{scale:1.2});
for(const [id,kind,at] of [['a','b',[82.6,63]],['b','c',[36.6,43]],['c','a',[73.6,25.6]]])
  k.twin('house-'+id,[`act2-house-${kind}-cold`,`act2-house-${kind}-dark`],at,{flag:'cold-'+id,scale:1.2});
k.prop('house-d','act2-house-b-dark',[82.4,25],{scale:1.2}).prop('house-e','act2-house-a-dark',[60.6,43],{scale:1.1}).prop('granary','act2-granary',[43.4,43]).prop('granary-low','act2-granary',[88,64.6],{yaw:-20});
k.prop('sunk-house','act2-house-b-dark',[13.8,82.6],{scale:1.15,yaw:18}).prop('sunk-table','act2-set-table',[17.8,85.8],{yaw:12,pad:false}).prop('sunk-lamp','act2-lantern-post',[19.8,88.4],{yaw:50,pad:.7}).prop('sunk-jars','act2-jars',[12.6,87.4],{yaw:80});
k.prop('adrift-a','act2-sent-lamp',[91,77.2],{yaw:.4,scale:1.5,pad:false}).prop('adrift-b','act2-sent-lamp-out',[93.9,77.9],{yaw:1.4,scale:1.5,pad:false}).prop('adrift-c','act2-sent-lamp-out',[91.4,80.8],{yaw:2.2,scale:1.5,pad:false,airborne:true,z:-.66}).prop('adrift-d','act2-sent-lamp',[93.6,82.2],{yaw:.9,scale:1.5,pad:false,airborne:true,z:-.66}).prop('adrift-e','act2-sent-lamp-out',[90,82.4],{yaw:3,scale:1.5,pad:false,airborne:true,z:-.66});
k.prop('temple-gate','cave-stone-gate-closed',[56,20.8],{pad:4.4});
for(const [i,at] of [[72,78.6],[61.4,65],[45,64.4],[33,66],[76,64],[55.6,50],[33.8,49.4],[66.4,49.4],[26,30.4],[37,30.4],[53,28.4],[60,28.6],[79,31]].entries())k.prop('post-'+i,'act2-lantern-post',at,{yaw:(i*47)%360,pad:.7});
k.prop('well','act2-well',[42.4,60.6]).prop('rack','act2-drying-rack',[74.6,49.6],{yaw:8}).prop('rack-low','act2-drying-rack',[30.6,71.6],{yaw:-14}).prop('jars-a','act2-jars',[74.6,42.6]).prop('jars-b','act2-jars',[29.4,62.6],{yaw:30}).prop('jars-c','act2-jars',[35,24]).prop('jars-d','act2-jars',[60.6,60.4],{yaw:-20});
k.prop('tools-gilchan','act2-tools',[34.2,28.4],{yaw:24,pad:false}).prop('tools-mansu','act2-anvil',[29.2,65.6],{yaw:-16});

k.hang({on:'hollow-roof',count:24});
k.scree({density:.6}).cover().cavern({density:.7}).fungi({density:.5});

k.anchors({start:[78.4,85.4],'lamp-house':[54.6,66],'npc-gilchan':[31.6,28],'npc-okbun':[69.6,46.8],'npc-mansu':[25.8,68.2],'npc-child':[70.9,47],
  'seat-gilchan':[51.6,65.2],'seat-okbun':[58.2,66.2],'seat-mansu':[54,68.8],'exit-low':[95.2,48],'exit-high':[14.4,20.4],out:'exit-low',exit:'exit-low',
  'door-a':[82,66.2],'door-b':[36.4,46.2],'door-c':[74.8,28.6],'door-d':[81.8,28.2],'trace-well':[44,61.8],'trace-lamps':[61.8,67.4],'trace-steps':[53.4,53],sunk:[16.8,83.6],adrift:[92.4,76.4]});
k.actor('npc-gilchan','npc-gilchan',{kind:'npc',role:'gilchan',look:[40,34]}).actor('npc-okbun','npc-okbun',{kind:'npc',role:'okbun',look:[60,56]}).actor('npc-mansu','npc-mansu',{kind:'npc',role:'mansu',look:[40,70]}).actor('npc-child','npc-child',{kind:'npc',role:'child',look:[60,56]});
k.actor('gilchan-spirit',[35,30.6],{kind:'ghost',level:11,role:'A1',look:[31,28]}).actor('okbun-spirit',[66,49],{kind:'mourner',level:11,role:'B1',look:[69,47]}).actor('mansu-spirit',[29.8,70.6],{kind:'ghost',level:11,role:'C1',look:[26,68]});
k.actor('street-fire',[50,47.2],{kind:'dokkaebibul',level:11,role:'B2',look:[56,56]}).actor('yard-hound',[61.4,69.6],{kind:'hound',level:11,role:'C2',look:[70,76]}).actor('top-warden',[66,28.2],{kind:'warden',level:11,role:'A2',look:[56,30]});
k.actor('gilchan-guard',[36.2,28.2],{kind:'warden',level:11,role:'A1',look:[44,30]}).actor('top-hound',[72,29],{kind:'hound',level:11,role:'A2',look:[84,34]}).actor('top-hound-b',[74.6,30.2],{kind:'hound',level:11,role:'A2',look:[84,34]});
k.actor('okbun-fire',[64,46.4],{kind:'dokkaebibul',level:11,role:'B1',look:[56,48]}).actor('okbun-fire-b',[73.2,47],{kind:'dokkaebibul',level:11,role:'B1',look:[80,42]}).actor('stair-lantern',[50.6,55.4],{kind:'lantern',level:11,role:'B2',look:[46,62]});
k.actor('mansu-shade',[33.6,71.4],{kind:'shade',level:11,role:'C1',look:[42,69]}).actor('mansu-shade-b',[31.4,66.6],{kind:'shade',level:11,role:'C1',look:[42,68]}).actor('yard-hound-b',[62.6,71.4],{kind:'hound',level:11,role:'C2',look:[72,78]}).actor('yard-hound-c',[60.2,72.6],{kind:'hound',level:11,role:'C2',look:[70,80]});
k.spawn('cold-a/2',[80,69.4],{kind:'dokkaebibul',level:11,role:'S1'}).spawn('cold-b/2',[38.8,48.6],{kind:'shade',level:11,role:'S2'}).spawn('cold-c/2',[72,31],{kind:'dokkaebibul',level:11,role:'S3'});
k.spawn('from-temple/3',[54.4,28],{kind:'warden',level:11,role:'S4'}).spawn('from-temple/4',[45.6,47.6],{kind:'picks',level:11,role:'S4'}).spawn('from-temple/5',[60.4,28],{kind:'ghost',level:11,role:'S4'});
k.spawn('cold-a/0',[79.6,65],{kind:'dokkaebibul',level:11,role:'S1'}).spawn('cold-a/1',[85.2,66.4],{kind:'dokkaebibul',level:11,role:'S1'});
k.spawn('cold-b/0',[39.6,46.6],{kind:'shade',level:11,role:'S2'}).spawn('cold-b/1',[33.4,46.8],{kind:'dokkaebibul',level:11,role:'S2'});
k.spawn('cold-c/0',[70.8,28.6],{kind:'mourner',level:11,role:'S3'}).spawn('cold-c/1',[78.4,28.8],{kind:'dokkaebibul',level:11,role:'S3'});
k.spawn('from-temple/0',[55,25],{kind:'warden',level:11,role:'S4'}).spawn('from-temple/1',[57.6,27],{kind:'picks',level:11,role:'S4'}).spawn('from-temple/2',[57,48],{kind:'lantern',level:11,role:'S4'});
k.rest([98,100,1],{name:'석문 안쪽 길목',size:8});
k.walk('start','lamp-house','npc-mansu','door-b','npc-okbun','door-c','npc-gilchan','exit-high').walk('lamp-house','door-a','exit-low').walk('npc-okbun','door-d').walk('npc-mansu','sunk').walk('door-a','adrift');

await k.build();
