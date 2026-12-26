// 20장 · 돌아가는 길. A cave that grows taller as it nears its end, the end of it,
// and the wood outside at first light. Everything leans toward the east.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,ridged,fbm}=form;

// Nothing holds a place here. It lies along the way, and comes together.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:20,title:'돌아가는 길',size:[136,98],play:[8,12,128,86],cave:true,campaign:{behaviors:{
  'dark-shade':wait(13,'hunt','dark'),'dark-shade-b':wait(13,'hunt','dark'),'ledge-bat':wait(14,'hunt','ledge'),'ledge-bat-b':wait(14,'hunt','ledge'),
  'hall-warden':keep('way-3',9),'hall-warden-b':keep('way-3',9),'hall-shade':wait(12)}}});

k.cave('way-out',{floor:0,wall:30,lens:8,shape:[[20,60,8],{line:[[24,58,5.4],[33,51.4,6]]},{line:[[42,48.6,10.4],[49,49.4,10]]},{line:[[57,46.6,7.4],[68,46,9.6],[79,46.6,13.4]]}],soft:4,
  // Bent low where they start, and a little more room at every turn.
  roof:{neck:4,hall:7.6,domes:[[46,46,10,11],[70,45.6,10,12],[82,46.6,13,16.5]],press:[{line:[[24,58],[31,53]],half:2.4,clear:3.7},{line:[[55,41],[57,50]],half:2.2,clear:4}],
    skylights:[],open:[{line:[[88,46,15],[112,46,26]]}],teeth:30,pillars:4,columns:[[52.4,41.6,1.3]]}});
// Out of the rock: the hill keeps to the north and lets the ground run down.
const outdoors=(x,y)=>smooth(x+(fbm(x*.07,y*.07,3,31)-.5)*6,79,86);
k.form((x,y,z,{way})=>{
  const out=outdoors(x,y);if(!out)return z;
  const north=smooth(y+(fbm(x*.05,y*.05,3,33)-.5)*10,38,16)*(12+ridged(x*.05,y*.05,3,35)*9),front=(1-smooth(x,84,95))*smooth(Math.abs(y-46.6),11,17)*(15+ridged(x*.11,y*.11,3,37)*6);
  const ground=1.4-smooth(x,88,126)*1.6+(fbm(x*.06,y*.06,4,39)-.5)*2.6-smooth(y,62,84)*5.5;
  return lerp(z,Math.max(ground+north,front),out);
});
const natural=(x,y,q,was)=>outdoors(x,y)<.5?was:q.slope+q.noise*10>40?'rock':q.core<q.half*.62?'dirt':q.way<q.noise*2.4-.1?'dirt':'grass';
k.paint(natural);

k.shelf('start',[20,60,0],{r:5.6,lip:2}).shelf('rest-by-water',[45,51,.8],{r:6.4,lip:2.4}).shelf('last-hall',[70,46.4,1.6],{r:6,lip:2.4});
k.trail('road',[[20,60,0],[27,56,.2],[33,51.4,.5],[45,51,.8],[54,47.6,1.1],[62,46,1.4],[72,46.4,1.6],[84,47,1.5]],{half:2.6,shoulder:2});
k.trail('wood-road',[[84,47,1.5],[92,48.6,1.4],[100,50,1.1],[108,48,.8],[116,44.6,.5],[124,42.4,.2],[132,41,0]],{half:2.1,shoulder:2.6,outside:true});
k.shelf('threshold',[83.6,47,1.5],{r:5.4,lip:2.4,outside:true}).shelf('tavern',[104.6,57,1],{shape:[{line:[[101,56.6,5],[108,57.4,5]]}],lip:3,outside:true}).shelf('under-tree',[97.6,45,1.4],{r:3.6,lip:2,outside:true}).shelf('road-end',[121,43.2,.3],{r:4.4,lip:2.4,outside:true});
// Down through the wood behind the tavern the water of the mountain comes out,
// and with it whatever was set on the water inside.
k.trail('water-way',[[109.4,61.6,1],[112.4,66,-.8],[110.6,71,-2.7],[106.4,74.8,-4]],{half:1.4,shoulder:2.4,outside:true}).shelf('water-side',[104.6,76,-4.1],{r:3.2,lip:2.2,outside:true});
k.pond('gathered',{shape:[[103,80.2,3.4],[107.4,80.6,2.6]],level:-4.5,depth:.9});
// A shelf along the north wall: a longer way, and over everyone's head.
k.trail('ledge',[[36,49,.6],[38,42.6,2.6],[43.6,39.6,4.2],[51,38.6,4.8],[57,40.6,3.6],[61,43,1.5]],{half:1.4,shoulder:1.3});
k.pond('still-water',{shape:[[44,43.4,2.4],[48,43.6,2.2]],level:.42,depth:.8});

k.prop('tavern-site','act2-tavern-ruin',[106,57.6],{face:[98,52]}).prop('thick-tree','act2-thick-tree',[96.8,42.2],{face:[97.4,52],state:{flag:'vanished',is:false}}).prop('thick-tree-after','act2-thick-tree-arrow',[96.8,42.2],{face:[97.4,52],state:{flag:'vanished',is:true}});
k.prop('road-stone','act2-signstone',[118.6,46.6],{face:[118,56]}).prop('willow','act2-willow-old',[113.4,60.6],{yaw:40});
k.prop('lamp-a','act2-lantern-post',[24.6,61.4]).prop('lamp-b','act2-lantern-post',[36.4,55]).prop('lamp-c','act2-lantern-post',[52,54]);
k.prop('jars-left','act2-jars',[17,57],{yaw:30});

const clear=(x,y)=>Math.hypot(x-97,y-43)<6.5||Math.hypot((x-105)*.8,y-56.6)<9||y>50&&y<72&&x<118||Math.hypot(x-104.6,y-78.6)<6.4;
k.prop('drift-sign','act2-sent-lamp-out',[111.4,63.6],{yaw:40,scale:1.5});
for(const [i,[x,y,lit]] of [[102.4,78.8,1],[104.6,79.6,0],[101.4,80.8,0],[106.8,79.6,1],[103.8,81.4,0],[108,81,0],[105.6,80.6,1],[100.8,79.4,0]].entries())k.prop('drift-'+i,lit?'act2-sent-lamp':'act2-sent-lamp-out',[x,y],{yaw:i*67,scale:1.5,pad:false,airborne:true,z:-4.54});
k.scatter({id:'dawn-wood',of:{pine_a:55,pine_b:45},step:2.9,scale:[.95,1.55],way:[2.2,60],slope:[0,44],limit:130,density:(x,y,a)=>outdoors(x,y)<.9||clear(x,y)?0:y<40?.62:.34});
k.brush({density:1}).scree({density:.7}).cover().cavern({density:.4});
k.hang({on:'way-out-roof',count:14});

k.anchors({start:[20.6,59.6],'way-1':[32.4,51.8],'way-2':[45,51.4],'way-3':[62,46],'way-4':[83.6,47],tree:[97.4,45.4],arrow:[95.6,44.8],'tree-side':[100,49.6],'trunk-east':[98.34,42.1],'trunk-west':[96.07,43.56],out:[121,43.2],
  passage:[58,46.4],mouth:[80,46.8],dawn:[112,50],
  'npc-seokgong':[17.4,61.8],'npc-gilchan':[16.4,59.6],'npc-okbun':[18.4,64],'npc-child':[19.6,63.6],'npc-mansu':[15.8,62.4],'npc-jeja':[17,65],
  'trace-shoes':[89,50],'trace-hearth':[105.4,55],drift:[104.6,76.4],exit:'out'});
for(const id of ['seokgong','gilchan','okbun','child','mansu','jeja'])k.actor('npc-'+id,'npc-'+id,{kind:'npc',role:id,look:[26,56]});
k.actor('dark-shade',[35.6,47.6],{kind:'shade',level:14,role:'A1',look:[24,58]}).actor('dark-ghost',[38.6,53.6],{kind:'ghost',level:14,role:'A1',look:[24,58]});
k.actor('water-muyeo',[49.6,46.6],{kind:'muyeo',level:14,role:'B1',look:[36,52]}).actor('ledge-bat',[51,38.8,4.8],{kind:'bat',level:14,role:'B1',look:[40,50]});
k.actor('hall-warden',[66,49.4],{kind:'warden',level:14,role:'C1',look:[52,48]}).actor('hall-shade',[69.4,42.4],{kind:'shade',level:14,role:'C1',look:[52,48]});
k.actor('dark-shade-b',[38.4,48.8],{kind:'shade',level:14,role:'A1',look:[24,58]}).actor('water-lantern',[52.6,51],{kind:'lantern',level:14,role:'B1',look:[38,52]}).actor('ledge-bat-b',[53.4,39.4,4.6],{kind:'bat',level:14,role:'B1',look:[40,50]});
k.actor('hall-warden-b',[67.4,44.6],{kind:'warden',level:14,role:'C1',look:[52,47]}).actor('hall-picks',[73,48.6],{kind:'picks',level:14,role:'C1',look:[56,48]});
k.spawn('behind/2',[19.4,55.4],{kind:'shade',level:14,role:'S1'}).spawn('mouth/3',[90.2,43.8],{kind:'hound',level:14,role:'S2'});
k.spawn('behind/0',[17,58],{kind:'ghost',level:14,role:'S1'}).spawn('behind/1',[22,63.4],{kind:'ghost',level:14,role:'S1'});
k.spawn('mouth/0',[86.6,43.6],{kind:'hound',level:14,role:'S2'}).spawn('mouth/1',[87.4,50.8],{kind:'hound',level:14,role:'S2'}).spawn('mouth/2',[90.6,47],{kind:'boar',level:14,role:'S2'});
k.rest([10,92,3],{name:'굴 안쪽',size:6});
k.walk('start','way-1','way-2','way-3','way-4','tree','out').walk('way-4','tree-side','trace-hearth','drift');
await k.build();
