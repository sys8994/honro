// 37장 · 망해탑. Night. The road along the cliff comes up at the foot of the tower, and then the chapter goes in.
// It is hollow. From the rock to the lamp there is one post and one air, and six storeys of the people who waited.
import {chapter} from '../act2-kit/kit.mjs';
import {furnish,put} from './rooms.mjs';
import {T,play,site,size} from './site.mjs';
import {foot} from './foot.mjs';
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:37,title:'망해탑',size,play,campaign:{behaviors:{
  'road-guard':wait(14,'hunt','court'),'road-archer':keep('court',16),'road-picks':wait(14,'hunt','court'),'road-hound':wait(15,'hunt','court'),'road-archer-b':keep('court',16),
  'nave-stone':keep('nave',16),'nave-ghost':wait(14,'hunt','nave'),'nave-ghost-b':wait(14,'hunt','nave'),'nave-shade':wait(13,'hunt','nave'),'nave-lantern':wait(16,'hunt','nave'),
  'second-shade':wait(12),'second-ghost':wait(12),'third-ledger':wait(16,'hunt','third'),'third-ledger-b':wait(16,'hunt','third'),'third-mourner':wait(14,'hunt','third'),'third-lamp':wait(18,'hunt','third'),
  'fourth-shade':wait(12),'fifth-warden':wait(13),'fifth-lantern':wait(14),'cove-crab':wait(11),'cove-drowned':wait(11),'grove-ghost':wait(11)}}});
const {G}=site(k),[X,Y]=T,low='act4-tablets-low';
foot(k);
furnish(k,G);
// 6 · the lamp, on the head of the post.
k.work('lamp-cold',[X,Y],G(6),{cold:['firewood-stack',{flag:'beacon',is:false}],fire:['act4-signal',{flag:'beacon',is:true},{scale:1.6}]},{part:'tower',face:[X,150],scale:1.6,calm:.01});
put(k,G,6,[['act2-jars',-17.6,-12,{yaw:90}],['act2-jars',-16.4,-15.6,{yaw:60}],['firewood-stack',16.6,-14,{yaw:-60}],['firewood-stack',17.4,-9,{yaw:-90}],['act2-bell-rack',-6,-17.6],['act2-bell-rack',6,-17.6],['act2-sent-lamp-out',-9,9],['act2-sent-lamp-out',9,9],[low,17.6,6,{yaw:-90}],[low,-17.6,4,{yaw:90}]]);

const on=(s,x,y)=>[+(X+x).toFixed(2),+(Y+y).toFixed(2),G(s)];
k.anchors({start:[168,86.4],ledge:[149,96.6],court:[97,95],door:[90,85],'door-in':[90,69],nave:[88,62],desk:[82,67.6],root:[99,55],mouth:[89,33.4],exit:[92,33.4],out:'exit',
  second:on(2,-17.4,-21.6),'second-n':on(2,0,-22),third:on(3,16,-21),heart:on(3,0,6.4),'third-w':on(3,-20,-6),fourth:on(4,-15.6,-19.6),shun:on(4,3,-19.4),wait:on(4,-18.4,-6),fifth:on(5,14.6,-18.4),keep:on(5,-17,1.6),lamp:on(6,3.6,4.6),'lamp-fire':on(6,0,3),rail:on(6,2,8.6),hoist:on(5,-1,-17.6),'hoist-down':'hoist','hoist-up':'hoist-in','hoist-in':[84.6,42.6],'lift-third':on(3,-6,-5.6),'far-rock':[150,136],
  'trace-grove':[47,63.4],'trace-hall':[136,69.6],'trace-point':[77,110.4],'trace-landing':[45,132.6],'trace-prow':[32.6,23],'trace-watch':[69.4,115.4],'trace-return':[9.4,103.8],'trace-ring':[120.4,118],'trace-slip':[91.2,111.6],'trace-quarry':[150.6,75.4],'trace-graves':[166.4,54.4],'trace-buddha':[80,27],'trace-desk':[69,59.6],'trace-marks':on(2,21.4,4.8),'trace-table':on(2,-21.6,6),'trace-ledger':on(3,19.8,3),'trace-bells':on(4,-19,8),'trace-bed':on(5,-17,4.4),'trace-wicks':on(5,16.4,2)});
const foe=(id,at,kind,level,role,look,o={})=>k.actor(id,at,{kind,level,role,look,...o});
foe('road-guard',[121,107.6],'sealGuard',23,'A1',[150,96]);foe('road-archer',[108,99],'sealArcher',23,'A1',[130,108]);foe('road-picks',[113.4,101.4],'picks',23,'A1',[150,96]);foe('road-hound',[126,109],'hound',23,'A1',[150,96]);foe('road-archer-b',[100,96.4],'sealArcher',22,'A1',[113,103]);
foe('nave-stone',[96,66],'stoneLantern',24,'B1',[90,80]);foe('nave-ghost',[80,54],'ghost',23,'B1',[90,74]);foe('nave-ghost-b',[106,58.6],'ghost',23,'B1',[90,74]);foe('nave-shade',[74,50],'shade',23,'B1',[90,74]);foe('nave-lantern',[86,64],'lantern',23,'B1',[90,74]);
foe('second-shade',on(2,-10,-22),'shade',23,'C1',[70,30]);foe('second-ghost',on(2,6,-22.6),'ghost',23,'C1',[70,30]);
foe('third-ledger',on(3,4.8,-4.6),'ledgerGhost',24,'C2',[108,64]);foe('third-ledger-b',on(3,-5,4.6),'ledgerGhost',23,'C2',[108,64]);foe('third-mourner',on(3,20,-10),'mourner',24,'C2',[108,64]);foe('third-lamp',on(3,20,-3),'seaLamp',23,'C2',[108,64]);
foe('fourth-shade',on(4,6,-18.6),'shade',24,'C3',[108,32]);foe('fifth-warden',on(5,-17,-7),'warden',24,'C4',[72,64]);foe('fifth-lantern',on(5,6,-17.6),'lantern',24,'C4',[72,64]);
foe('deck-keeper',on(6,-3,-6),'lampKeeper',25,'D1',[76,36]);foe('deck-lantern',on(6,8,-3),'lantern',24,'D1',[76,36]);foe('deck-lantern-b',on(6,-9,5),'lantern',24,'D1',[76,36]);
foe('cove-crab',[52,132],'mudCrab',23,'X1',[40,126]);foe('cove-drowned',[48,134.4],'drowned',23,'X1',[40,126]);foe('grove-ghost',[46,58],'ghost',23,'X2',[52,72]);
k.spawn('rise/0',[74,62],{kind:'drowned',level:24,role:'S1'}).spawn('rise/1',[106,64],{kind:'drowned',level:24,role:'S1'}).spawn('rise/2',[100,42],{kind:'drowned',level:23,role:'S1'}).spawn('rise/3',[78,44],{kind:'ghost',level:24,role:'S1'}).spawn('rise/4',[92,66],{kind:'seaLamp',level:23,role:'S1'});
k.rest([176.6,83.6,22.6],{name:'벼랑길 어귀',size:4.2,heading:[150,92]});
k.walk('start','ledge','court','door','door-in','nave','desk','root','mouth').walk('court','trace-grove').walk('court','trace-hall').walk('court','trace-point').walk('court','trace-landing').walk('nave','trace-buddha');
if(process.env.CLIMB)k.walk('nave','second');
await k.build();
