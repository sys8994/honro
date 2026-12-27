// 35장 · 대숲의 옛길. No sea, no wind, no bird. An old wall goes up through the bamboo; the road
// keeps to it, over a gully on a few felled canes. At the far end the forest folds: whoever
// walks on through the wide gap comes back to where they were.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,fbm}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:35,title:'대숲의 옛길',size:[164,128],play:[8,16,156,116],campaign:{behaviors:{
  'low-shade':wait(13,'hunt','low'),'low-shade-b':wait(13,'hunt','low'),'low-hound':wait(15,'hunt','low'),'low-boar':wait(16,'hunt','low'),'low-ghost':wait(13,'hunt','low'),
  'far-human':keep('mid',15),'far-human-b':keep('mid',15),'far-lamp':wait(16,'hunt','mid'),'far-lamp-b':wait(16,'hunt','mid'),'far-boar':wait(14,'hunt','mid'),
  'wall-stone':wait(12,'hunt','wall'),'wall-shade':wait(13,'hunt','wall'),'wall-shade-b':wait(13,'hunt','wall'),'wall-ghost':wait(14,'hunt','wall'),
  'gully-ghost':wait(11),'gully-drowned':wait(10),'kiln-lamp':wait(12),'kiln-shade':wait(11)}}});

k.mass([[0,0,30],[40,0,34],[82,0,30],[124,0,28],[164,0,26],[0,24,22],[40,24,23],[82,22,20],[124,22,18],[164,24,16],[0,50,15],[40,50,14],[82,50,10.6],[124,50,10],[164,50,9],[0,76,11],[40,76,10.4],[82,76,8.4],[124,74,8],[164,76,6],[0,100,5],[40,100,5],[82,100,3.4],[124,100,3.6],[164,100,3.6],[0,128,1],[82,128,-1],[164,128,1]]);
k.grain({relief:2.6,swell:1.3,rib:.7,bed:.5});
// The gully: it comes down from the north and cuts the road.
const gully=[[90,10,17],[93,24,12.6],[89.6,40,7.8],[92.6,52,4.2],[91,64,3],[94,78,2.4],[90,94,1.2],[92,128,-3]];
k.shelf('low',[128,72,8],{shape:[{line:[[138,74,5.4],[128,72,8],[116,69,6]]}],lip:3}).shelf('mid',[70,60,10],{shape:[{line:[[80,63,5],[70,59,7],[60,57,5.4]]}],lip:3}).shelf('wall',[38,64,12.6],{shape:[{line:[[46,64,5],[38,64,6.6],[29,66,5]]}],lip:3});
k.trail('spring-way',[[92.4,52,4.2],[93,45,5.4]],{half:1.6,shoulder:1});
k.trail('gully-floor',gully.slice(3,7),{half:2.6,shoulder:2.6});
k.trail('stair',[[155,88,3.4],[150,85,4.2],[145,80,6.2],[139,75,8]],{half:2,shoulder:1.2,paved:true});
k.trail('road-a',[[116,69,8],[108,66,8.8],[100,63.6,9.4]],{half:2.1,shoulder:1.6,paved:true}).trail('road-b',[[82,62,10],[74,60,10]],{half:2.1,paved:true}).trail('road-c',[[60,57,10],[54,58.6,11.2],[47,62.6,12.6]],{half:2,shoulder:1.4,paved:true});
k.trail('false',[[29,66,12.6],[22,68,12.8],[14,69,13]],{half:2.4,shoulder:2.4,paved:true});
k.trail('gap',[[42,59,12.6],[41,53,14.6],[36,48.4,16.4],[28,46,17.4],[19,47,17.6]],{half:1.8,shoulder:1.2,paved:true}).shelf('end',[19,47,17.6],{r:5,lip:3});
k.trail('down-e',[[112,75,7.8],[107,80,5.6],[101,82,3.6],[95,79,2.5]],{half:1.8,shoulder:1.2}).trail('down-w',[[89,69,2.8],[82,71.6,5],[78,68.6,7.8],[75,64.6,9.8]],{half:1.8,shoulder:1.2});
k.shelf('spring',[93,44,5.4],{r:3.6,lip:1.6}).trail('kiln-way',[[124,66,8],[122,59,9.6],[116,53,11.4],[110,50,12]],{half:1.7,shoulder:1.2}).shelf('kiln',[108,49.4,12],{r:5.4,lip:2.6});
k.shelf('hide',[64,42,14],{r:4.2,lip:2}).trail('hide-way',[[70,54,10],[72,49,11.6],[69,44,13.4],[65,42.4,14]],{half:1.5,shoulder:1});
k.bridge('canes',[99.4,63.4,9.4],[84,62.2,9.7],{style:'timber',width:2.6});
k.paint((x,y,q,m)=>q.slope>38?'rock':q.wet>0?m:fbm(x*.11,y*.11,3,9)>.60?'grass':m);

// The wall, in stretches, always on the north hand.
const wall=[[137,67.4,12],[129.6,64.8,14],[112.6,62.6,20],[105.6,58.8,14],[78,55.6,8],[62.8,51,-2],[46.8,56.8,-14],[33.4,58.8,4],[26.2,60.6,-8]];
wall.forEach(([x,y,yaw],i)=>k.prop('wall-'+i,i%4===2?'act4-tide-weir-gap':'act4-tide-weir',[x,y],{yaw,scale:1.05}));
const canes=[];
const grove=(id,at,kind='a',scale=1)=>{canes.push(id);k.prop(id,'act4-bamboo-'+kind,at,{yaw:canes.length*67%360,scale});};
// Groves that stand between the clearings and stop a shot: fifteen of them, and each can be felled.
[[121,63.4,'c'],[134.6,71.4,'a'],[119,75,'a'],[110.4,70.6,'c'],[105.6,63.2,'a'],[81.4,59.6,'c'],[69.6,65,'a'],[66,64.4,'c'],[62.6,62.2,'a'],[57.6,60.6,'c'],[50.6,64.4,'a'],[44,59.4,'c'],[37.6,62.2,'a'],[42.4,67.6,'c'],[32.6,68.4,'a'],[82.6,64.6,'a']].forEach(([x,y,kind],i)=>grove('cane-'+i,[x,y],kind,.95+i%3*.08));
k.prop('knot-a','act4-knot-mark',[146.4,76.8],{yaw:20}).prop('knot-b','act4-knot-mark',[40.4,58.6],{yaw:-30}).prop('knot-c','act4-knot-mark',[24.6,43.4],{yaw:10});
k.prop('kiln','act3-forge',[107,46.4],{face:[109,60]}).prop('kiln-wood','firewood-stack',[111.4,46.6],{yaw:20}).prop('kiln-hut','act2-hideaway',[103.6,50.4],{yaw:40});
k.prop('spring-stone','act2-small-buddhas-rough',[92.4,40],{face:[93,54]}).prop('spring-bowls','act2-offerings',[94.4,42],{yaw:10}).prop('spring-lamp','act2-sent-lamp-out',[91.4,43.4]);
k.prop('hide-shelter','act2-drying-rack',[62,40.4],{yaw:20}).prop('hide-shoe','act2-straw-shoe',[65,41]);
k.prop('mound-a','act3-mound-low',[134.4,80.2],{yaw:0}).prop('mound-b','act3-mound-low',[130.2,79.4],{yaw:20}).prop('mound-stone','act3-tomb-post',[131.8,76.8]);
k.prop('gate-a','act2-mist-post',[19.6,65.2]).prop('gate-b','act2-mist-post',[19.6,71.6]).prop('stele','act2-signstone',[143.6,83.4],{yaw:150});
for(const [i,[x,y,yaw]] of [[96.4,70,20],[88,58,70],[99,86,-30],[84,79,10]].entries())k.crag('gully-rock-'+i,[x,y],[1.7,1.3,1.6],{kind:'shelf',yaw:(yaw+180)%180});

// The forest. It never stands where the lens looks down upon a road.
const roads=[[155,88],[145,80],[139,75],[128,72],[116,69],[108,66],[99,63],[84,62],[70,59],[60,57],[47,63],[38,64],[29,66],[14,69],[42,59],[41,53],[36,48],[28,46],[19,47],[122,59],[116,53],[108,49],[72,49],[65,42],[93,43],[107,80],[101,82],[95,79],[91,64],[92,52],[82,71],[78,68]];
const seen=(x,y)=>roads.some(([a,b])=>{const dx=Math.abs(x-a),dy=y-b;return dx<9&&dy>-2.6&&dy<11.5;})||roads.some(([a,b])=>Math.hypot(x-a,y-b)<4.4);
const thick=(x,y)=>seen(x,y)?0:.45+.55*smooth(fbm(x*.06,y*.06,3,35),.36,.60);
k.scatter({id:'bamboo',of:{'act4-bamboo-a':40,'act4-bamboo-b':22,'act4-bamboo-c':38},step:3.1,scale:[.85,1.25],slope:[0,46],way:[3.4,80],limit:560,density:(x,y)=>thick(x,y)});
k.scatter({id:'fern',of:{fern:3,'mountain-grass':1},step:2.6,scale:[.7,1.2],slope:[0,40],way:[1.9,30],limit:120,density:(x,y)=>.4});
k.brush({density:.35});

k.anchors({start:[150.6,84.6],low:[128,72],bridge:[100.4,63.6],mid:[70,60],wall:[40,64.4],false:[21,68.2],back:[72,60],gap:[42.6,57.6],exit:[20,47],out:'exit','trace-kiln':[108.6,49.6],'trace-spring':[93,43.4],'trace-hide':[65,42.8],'trace-mounds':[133.4,76.6],end:[28,46.2]});
const foe=(id,at,kind,level,role,look)=>k.actor(id,at,{kind,level,role,look});
foe('low-shade',[130,70],'shade',22,'A1',[146,82]);foe('low-shade-b',[125,75],'shade',22,'A1',[146,82]);foe('low-hound',[121,70],'hound',22,'A1',[140,76]);foe('low-boar',[114.6,68.6],'boar',22,'A1',[134,74]);foe('low-ghost',[127,67.4],'ghost',22,'A1',[140,76]);
foe('far-human',[78,63],'human',22,'B1',[100,63]);foe('far-human-b',[73,58],'human',22,'B1',[100,63]);foe('far-lamp',[68,63],'dokkaebibul',22,'B1',[100,63]);foe('far-lamp-b',[80.6,66],'dokkaebibul',22,'B1',[100,63]);foe('far-boar',[63,58.6],'boar',22,'B1',[84,62]);
foe('wall-stone',[44,65.4],'stoneLantern',23,'C1',[60,58]);foe('wall-shade',[39,67],'shade',22,'C1',[60,58]);foe('wall-shade-b',[35,63.6],'shade',22,'C1',[60,58]);foe('wall-ghost',[31.6,66.4],'ghost',23,'C1',[60,58]);
foe('gully-ghost',[92,56],'ghost',22,'X1',[94,76]);foe('gully-drowned',[92.6,72],'drowned',22,'X1',[94,82]);foe('kiln-lamp',[110,51.4],'dokkaebibul',22,'X2',[122,60]);foe('kiln-shade',[106.4,52],'shade',22,'X2',[122,60]);
k.spawn('hush/0',[79,64],{kind:'shade',level:23,role:'S1'}).spawn('hush/1',[61,59.4],{kind:'shade',level:23,role:'S1'}).spawn('hush/2',[76,57.6],{kind:'human',level:22,role:'S1'}).spawn('hush/3',[54,60],{kind:'hound',level:22,role:'S1'}).spawn('hush/4',[48,61.6],{kind:'human',level:22,role:'S1'});
k.rest([157.6,92,3.4],{name:'대숲 어귀',size:4.6,heading:[145,80]});
k.walk('start','low','bridge','mid','wall','false').walk('wall','gap','exit').walk('low','trace-kiln').walk('low','trace-spring','mid').walk('mid','trace-hide').walk('low','trace-mounds');
await k.build();
