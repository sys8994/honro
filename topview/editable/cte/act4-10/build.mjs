// 40장 · 돌아가는 배. The same rock as chapter 37, by daylight: the road along the cliff, the court, the hollow tower
// with its fire still in, and the keepers' stair down to the boats. People have come to put the lamp out; people are coming home by it.
import {chapter,form} from '../act2-kit/kit.mjs';
import {furnish,put} from '../act4-07/rooms.mjs';
import {T,site} from '../act4-07/site.mjs';
import {furnishShore,play,shore,size} from './shore.mjs';
const {lerp,smooth}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:40,title:'돌아가는 배',size,play,seed:20261262,campaign:{behaviors:{
  'road-guard':wait(14,'hunt','road'),'road-picks':wait(13,'hunt','road'),'road-archer':keep('road',16),'road-hound':wait(15,'hunt','road'),
  'lamp-guard':keep('terrace',15),'lamp-guard-b':keep('terrace',15),'lamp-archer':keep('terrace',18),'lamp-archer-b':keep('terrace',18),'lamp-captain':keep('terrace',14),
  'shore-crab':wait(11),'shore-crab-b':wait(11),'wall-shade':wait(11)}}});
// The head is chapter 37's; what this chapter adds behind and below it is paid for with trees nobody stands near.
const sprinkle=k.scatter;k.scatter=o=>sprinkle({...o,limit:Math.round(o.limit*(o.id==='pine'?.6:.75))});
// Nor does its sea floor drop at once, as it may where the tide always stands over it; and its low scarps lie under the beds laid bare here.
const {touch,reefs}=k;let first=true;k.touch=f=>{if(first){first=false;return touch((x,y,z)=>z<-2?lerp(z,-3.4,smooth(z,-2,-3)):z);}return touch(f);};k.reefs=()=>k;
const {G}=site(k),[X,Y]=T;
Object.assign(k,{scatter:sprinkle,touch,reefs});
shore(k);
furnish(k,G);furnishShore(k);
k.work('lamp-fire',[X,Y],G(6),{fire:['act4-signal']},{part:'tower',face:[X,150],scale:1.6,calm:.01});
put(k,G,6,[['act2-jars',-17.6,-12,{yaw:90}],['firewood-stack',16.6,-14,{yaw:-60}],['firewood-stack',17.4,-9,{yaw:-90}],['act2-bell-rack',-6,-17.6],['act2-bell-rack',6,-17.6]]);
// What they carried up to drown it with; and the landing, busy for the first time in a year.
k.prop('water-pails','cargo_basket',[90.6,95]).prop('water-pails-b','cargo_basket',[106,97.6]);
for(const [i,y] of [138.6,144.9].entries())k.work('pier-'+i,[46,y],1.4,{deck:[i?'act4-wharf-end':'act4-wharf']},{part:'wharf',face:[46,y+30],floor:true,calm:.01});
k.prop('home-boat','act4-homeboat',[54,144.4],{yaw:176,pad:false,airborne:true,z:-1.28});

const on=(s,x,y)=>[+(X+x).toFixed(2),+(Y+y).toFixed(2),G(s)];
k.anchors({start:[168,86.4],fork:[149,96.6],road:[127,108.6],terrace:[97,95],door:[90,85],names:[88,66],desk:[82,67.6],landing:[46,132],pier:[46,139,1.4],exit:[48,132.8],out:'exit',boat:[46,143.6,1.4],
  'hoist-in':[84.6,42.6],'lift-third':on(3,-6,-5.6),hoist:on(5,-1,-17.6),rail:on(6,2,8.6),
  'trace-point':[77,110.4],'trace-hall':[136,69.6],'trace-grove':[47,63.4],'bench':[96.4,85],'trace-net':[41.4,133],'trace-row':on(4,3,-19.4),'trace-high':on(6,2,8.6),'trace-rock':[150.2,137.4],'trace-weir':[24.6,135],'trace-look':[182.8,47.4],'trace-graves':[167.2,57.4],col:[195,49.4],cove:[188.8,118.6]});
const foe=(id,at,kind,level,role,look,o={})=>k.actor(id,at,{kind,level,role,look,...o});
foe('road-guard',[130,108.4],'sealGuard',24,'A1',[150,96]);foe('road-picks',[124,109],'picks',24,'A1',[150,96]);foe('road-archer',[120,107.6],'sealArcher',24,'A1',[150,96]);foe('road-hound',[135,106.4],'hound',24,'A1',[150,96]);
foe('lamp-captain',[91,89],'sealGuard',26,'B1',[113,103],{elite:true,name:'불 끄러 온 두령'});foe('lamp-guard',[103,97.8],'sealGuard',25,'B1',[113,103]);foe('lamp-guard-b',[84,94.4],'sealGuard',25,'B1',[113,103]);foe('lamp-archer',[93.6,95.6],'sealArcher',25,'B1',[113,103]);foe('lamp-archer-b',[80,97],'sealArcher',24,'B1',[113,103]);
foe('shore-crab',[52,132.6],'mudCrab',24,'X1',[40,126]);foe('shore-crab-b',[41,133],'mudCrab',24,'X1',[40,126]);foe('wall-shade',[46,58],'shade',24,'X2',[52,72]);
k.spawn('late/0',[80.6,59.6],{kind:'sealGuard',level:25,role:'S1'}).spawn('late/1',[95,58],{kind:'picks',level:25,role:'S1'}).spawn('late/2',[86.6,43],{kind:'sealArcher',level:24,role:'S1'}).spawn('late/3',[99,64],{kind:'sealGuard',level:24,role:'S1'});
k.actor('npc-dosik',[171.4,86],{role:'NPC',look:[150,90]}).actor('npc-man',[171.6,84.2],{role:'NPC',look:[150,90]}).actor('npc-yeonsil',[43.6,133.6],{role:'NPC',look:[46,120]}).actor('npc-aunt',[49,134],{role:'NPC',look:[46,120]});
k.rest([206.2,77,24.2],{name:'벼랑길 어귀',size:7.4,heading:[184,80]});
k.walk('start','fork','road','terrace','door','names','desk').walk('terrace','landing','pier').walk('terrace','trace-point').walk('terrace','trace-hall').walk('terrace','trace-grove').walk('door','bench').walk('landing','trace-net').walk('names','hoist-in').walk('start','col','trace-look').walk('start','cove').walk('landing','trace-weir').walk('landing','trace-rock').walk('start','trace-graves');
await k.build();
