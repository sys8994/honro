// 16장 · 벼랑의 부처. The stairs end at a drop. Across it a face stands in the
// dark; its knees, its hands and its shoulder are floors one can stand on.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp}=form;

// Two stone lanterns hold the court from its ends. What hangs over the deep only
// lets go when somebody is out on a bridge.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:16,title:'벼랑의 부처',size:[112,116],play:[8,18,104,98],cave:true,campaign:{behaviors:{
  'deep-bat':wait(14,'hunt','deep'),'deep-bat-b':wait(14,'hunt','deep'),'deep-bat-c':wait(14,'hunt','deep'),
  'lantern-west':keep('eye-west',7),'lantern-east':keep('eye-east',12),'court-warden':keep('eye-east',9),
  'court-shade':wait(15,'hunt','west'),'court-shade-b':wait(15,'hunt','west'),'knee-ghost':keep('trace-hand',9)}}});

k.cave('abyss',{floor:0,wall:46,shape:[{line:[[30,44,20],[56,46,26],[82,48,18]]},{line:[[26,74,15],[54,80,17],[76,72,14]]},{line:[[86,44,11],[93,56,8]]},{line:[[17.6,38,3],[14.6,33,2.6],[15.4,27.4,5.8]]}],soft:5,
  // It hangs low over the stairs and the ledges. Out over the deep it lets go, and rises to his brow.
  roof:{neck:4.8,hall:9,domes:[[54,78,11,12.5],[53,61,17,20],[52,38,24,32],[82,47,11,12],[15.4,27.2,5,7]],press:[{line:[[20,66],[22,56]],half:3,clear:4.6},{line:[[82,72],[86,64]],half:3,clear:5.4},{at:[44,82],r:4,clear:4.6}],skylights:[{at:[46,38],r:10.6}],teeth:40,pillars:3}});
k.calm([68,31.4,8.5],[59,29,3],[50,29.3,3],[90,55,8]);

k.shelf('court',[53,41,0],{shape:[{line:[[24,41,6.2],[52,40.8,6.4],[79,41,6.2]]}],lip:1.6}).shelf('temple-foot',[94,58,-.25],{shape:[{line:[[93.8,56.6,3.4],[93.8,61,3.4]]}],lip:1.6});
k.shelf('knee-rock',[68,32,6.72],{shape:[{polygon:[[57.6,27.7],[62.8,27.7],[63.4,30.3],[75,29.6],[76,33],[70,33.4],[62.4,32.8],[60.2,31.8],[59.6,30.3],[57.6,30.3]]}],soft:.4,lip:1.2});
k.trail('to-knee',[[84,41,0],[88.4,37,1.5],[86,32.6,3.8],[80.4,31,5.6],[75,31.3,6.72]],{half:1.6,shoulder:1.6});
k.shelf('stair-end',[54,82,4],{r:6.2,lip:2.4});
k.trail('stairs',[[60,97,8],[57,90,5.6],[54,84,4]],{half:2.2,paved:true});
k.trail('west-way',[[50,82,4],[38,83,3.6],[26,79,3],[17.6,70,2.2],[15.6,58,1.2],[19,47,.2],[24,42,0]],{half:1.9,shoulder:2.2});
k.trail('to-bridge',[[58,82,4],[66,79.6,3.8],[70.2,77,3.6]],{half:1.9,shoulder:1.8});
k.shelf('hall-ledge',[88.4,47.4,3.58],{half:[2.4,2.9],lip:1.1});
k.trail('to-hall',[[95,38,0],[97,42,1.2],[95,46,2.7],[90.6,47.4,3.58]],{half:1.5,shoulder:1.3,paved:true});
k.trail('door-way',[[90,42,0],[95,38,0],[99,34,0]],{half:2.2});

k.chasm('deep',{shape:[{polygon:[[24,50],[40,48.4],[66,48.6],[80,49.4],[85.6,51.4],[87.4,54],[87.4,61],[84.6,66],[84,70],[76,73],[66,74],[56,75],[44,76],[30,74],[23,67],[20.6,58]]}],fall:42,run:4.6,rough:1.6,soft:3});
// Beyond the west end of the court, low enough to bow for: where the ones who cut
// him cut first, and those who could not cut left what they could.
k.trail('first-way',[[21.4,40.6,0],[17.2,37.6,-.2],[14.8,33.4,-.5],[15,29.6,-.6]],{half:1.3,shoulder:1.4,paved:true}).shelf('first-room',[15.4,27.2,-.6],{r:4.2,lip:1.6});
k.shelf('needle',[68,61,2.4],{r:3.8,lip:1.6});
k.bridge('south-span',[70,74.6,3.6],[68.6,64.4,2.4],{style:'cave-timber',width:2.4}).bridge('north-span',[68.6,56.9,2.4],[71,48,0],{style:'cave-timber',width:2.4});

// He fills his own niche; the wall behind him is his back.
k.touch((x,y,z)=>{const d=Math.max(Math.abs(x-50)-20.2,18.6-y,y-26);return d<.8&&z>0?z*smooth(d,-.4,.8):z;});
k.work('buddha',[50,22],0,{buddha:['act2-buddha']},{face:[50,60],stand:true});
k.touch((x,y,z)=>x>84&&x<95&&y>51.4&&y<63.4?Math.min(z,-.15):z);
k.work('hall',[90,56],0,{hall:['act2-jamunsa']},{face:[60,56],stand:true});
k.trail('works-way',[[99,34,0],[103,30,0],[108,25,-.4]],{half:1.7,shoulder:.8,outside:true});
k.prop('works-door','cave-timber-gateway',[100.4,32.4],{face:[92,40.8],pad:false}).prop('works-post','act2-prop-post',[96.6,32.2],{yaw:40});
k.prop('eye-lamp-w','act2-offerings',[36.1,35.4]).prop('eye-lamp-e','act2-offerings',[64.4,35.2]);
k.prop('bowls','act2-offerings',[90,48.4,3.6],{yaw:80,pad:false}).prop('court-lamp-a','act2-lantern-post',[30,45.4]).prop('court-lamp-b','act2-lantern-post',[80.6,45.6]).prop('south-lamp','act2-lantern-post',[49,79.4]).prop('hall-lamp','act2-lantern-post',[91.2,39.4]).prop('bridge-lamp','act2-lantern-post',[66.6,76.6]).prop('west-lamp','act2-lantern-post',[14.4,64]);

k.prop('first-a','act2-small-buddhas',[13.4,24.6,-.6],{face:[15,31],pad:false}).prop('first-b','act2-small-buddhas-rough',[17.4,24.6,-.6],{face:[15.4,31],pad:false}).prop('first-c','act2-small-buddhas-rough',[11.8,27.4,-.6],{face:[17,28],pad:false}).prop('first-d','act2-small-buddhas-rough',[19,27.6,-.6],{face:[13,28],pad:false}).prop('first-lamp','act2-offerings',[15.4,25.6,-.6],{face:[15.4,31],pad:false}).prop('first-tools','act2-tools',[13.6,29,-.6],{yaw:40,pad:false});
k.scree().cover().cavern({density:.5}).fungi({density:.35});

k.anchors({start:[55.6,85,4.2],'npc-jeja':[58.8,28.8,6.72],'npc-nosung':[60.4,29.2,6.72],'hall-porch':[87.8,46.6,3.6],record:[88.5,49.4,3.6],out:[98,36],exit:'out',
  'eye-west':[37.6,36.6],'eye-east':[62.8,36.4],'gaze-west':[31,42],'gaze-east':[68,61,2.4],skylight:[52,44],
  'knee-top':[68,32,6.72],'trace-hand':[50,29.3,7.9],'trace-chain':[92.4,41.6],'trace-bowls':[89.4,47.8,3.6],first:[15.4,28]});
k.actor('npc-jeja','npc-jeja',{kind:'npc',role:'jeja',look:[60.4,29.2]}).actor('npc-nosung','npc-nosung',{kind:'npc',role:'nosung',look:[58.8,28.8]});
k.actor('jeja-spirit',[56,38.6],{kind:'mourner',level:12,role:'B1',look:[60,50]});
k.actor('lantern-west',[41,42],{kind:'stoneLantern',level:12,role:'C1',look:[41,60]}).actor('lantern-east',[74.6,42.6],{kind:'stoneLantern',level:12,role:'C1',look:[70,60]});
k.actor('ledge-warden',[17.4,60.6],{kind:'warden',level:12,role:'A1',look:[24,78]}).actor('court-shade',[31.6,39],{kind:'shade',level:12,role:'A1',look:[20,48]});
k.actor('deep-bat',[66.6,60,2.4],{kind:'bat',level:12,role:'B2',look:[56,80]}).actor('stair-bat',[80,46],{kind:'bat',level:12,role:'B2',look:[60,80]});
k.actor('stair-warden',[34.6,81.6],{kind:'warden',level:12,role:'A1',look:[46,83]}).actor('way-ghost',[23,75.6],{kind:'ghost',level:12,role:'A1',look:[34,82]}).actor('court-shade-b',[27.6,43.4],{kind:'shade',level:12,role:'A2',look:[18,52]});
k.actor('deep-bat-b',[69.8,62.4,2.4],{kind:'bat',level:12,role:'B2',look:[66,76]}).actor('deep-bat-c',[69.6,59.2,2.4],{kind:'bat',level:12,role:'B2',look:[68,76]}).actor('bridge-hound',[62.6,79.6],{kind:'hound',level:12,role:'A3',look:[56,84]});
k.actor('court-warden',[69.6,41.4],{kind:'warden',level:12,role:'C1',look:[70,56]}).actor('court-mourner',[47.6,38.4],{kind:'mourner',level:12,role:'B1',look:[50,52]}).actor('knee-ghost',[72.6,31.4,6.72],{kind:'ghost',level:12,role:'B1',look:[86,34]});
k.spawn('from-abyss/3',[84.4,43],{kind:'geuseundae',level:12,role:'S1'}).spawn('from-abyss/4',[62,45],{kind:'mourner',level:12,role:'S1'}).spawn('from-abyss/5',[27.4,41],{kind:'geuseundae',level:12,role:'S1'});
k.spawn('from-abyss/0',[52,45],{kind:'geuseundae',level:12,role:'S1'}).spawn('from-abyss/1',[79,45.6],{kind:'ghost',level:12,role:'S1'}).spawn('from-abyss/2',[37,45],{kind:'ghost',level:12,role:'S1'});
k.rest([60,107,9],{name:'돌계단 참',size:6});
k.walk('start','eye-west','eye-east').walk('start','gaze-east','eye-east','knee-top','npc-jeja').walk('npc-jeja','hall-porch','out').walk('eye-west','first');
await k.build();
