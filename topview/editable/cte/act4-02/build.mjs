// 32장 · 빈 포구. Noon, wind, white light and nobody. A long mole holds a green basin; behind it the
// town goes up the hill in three steps, and at the very top someone has been buried where the sea is seen.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,fbm,nearest}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:32,title:'빈 포구',size:[164,128],play:[8,10,150,118],campaign:{behaviors:{
  'mole-drowned':wait(13,'hunt','mole'),'mole-drowned-b':wait(13,'hunt','mole'),'mole-crow':wait(17,'hunt','mole'),'mole-human':keep('mole-mid',15),'mole-shade':keep('mole-foot',15),
  'quay-human':wait(14,'hunt','quay'),'quay-human-b':keep('quay',17),'quay-hound':wait(15,'hunt','quay'),'quay-ghost':keep('quay-east',14),'quay-crow':wait(17,'hunt','quay'),
  'yard-guard':keep('yard',14),'yard-human':keep('yard',13),'yard-shade':keep('lane',14),'yard-ghost':keep('yard',14),'slip-human':wait(11),'slip-drowned':wait(11),'slip-lantern':wait(12)}}});

k.sea({levels:{mid:0},start:'mid',open:[48,100]});
k.mass([[0,0,15],[40,0,20],[82,0,22],[124,0,17],[164,0,5],[0,30,10],[164,30,-2],[0,60,5.6],[30,60,2.4],[134,60,-1.6],[164,58,-3.2],[0,86,2.6],[164,84,-3.4],[74,74,-2.5],[50,74,-2.3],[112,74,-2.7],[0,110,-2],[40,108,-3.2],[90,110,-3.6],[140,110,-3.4],[0,128,-3.6],[80,128,-4],[164,128,-4]]);
k.grain({relief:1.1,swell:.9,rib:.5,bed:.3});
k.shelf('mole',[134,92,1.6],{shape:[{line:[[137,92,3.6],[112,95,3.2],[84,94.6,3.2],[56,91,3.2],[36,84,3.8]]}],lip:2.4,exact:true});
k.shelf('west',[24,72,1.8],{shape:[{line:[[33,82,4],[24,73,5.4],[25,62,4.8]]}],lip:5});
k.shelf('quay',[70,57,1.7],{shape:[{line:[[32,59,4.2],[56,57,4.8],[84,56.6,4.8],[108,58,4]]}],lip:1.9,exact:true});
k.shelf('yard',[66,38.8,3.3],{half:[14,10],lip:3}).shelf('terrace',[34,35,6],{half:[12,8],lip:3.4}).shelf('upper',[99,30,7],{half:[10.5,8],lip:3.6}).shelf('brow',[122,24,11.6],{r:5.4,lip:5});
k.shelf('slip',[127,50,1.2],{shape:[{line:[[121,48,6],[128,43,7.6],[131,51,5.4]]}],lip:5});
k.shelf('pad-e',[90,48,2.4],{half:[6.6,4.8],lip:2.6}).shelf('pad-f',[45.4,49.4,2.4],{half:[5.6,4.6],lip:2.6});
k.trail('west-way',[[36,84,1.6],[27,74,1.8],[27,64,1.8],[36,59,1.7]],{half:2.6,paved:true});
k.trail('main-steps',[[66,56,1.7],[66,49,3],[66,45,3.3]],{half:2.8,paved:true}).trail('west-lane',[[56,42,3.3],[48,41,4.7],[42,39.4,6]],{half:1.8,paved:true}).trail('east-lane',[[78,41.4,3.3],[84.4,39,4.9],[91,36,7]],{half:1.8,paved:true});
k.trail('brow-lane',[[101,32,7],[108,29.6,8.8],[116,26.4,11.2]],{half:1.5}).trail('slip-way',[[107,57.4,1.7],[114,54,1.5],[121,50,1.2]],{half:2}).trail('back-lane',[[99,37,7],[104,43,4.6],[108,50,2.6],[108,55,1.7]],{half:1.5});
k.trail('leave',[[30,38,6],[22,42,6.4],[14,50,6.8]],{half:2,paved:true}).trail('leave-low',[[24,64,1.8],[19,57,4],[16,51,6.4]],{half:1.8});
k.paint((x,y,q,m)=>q.z<1.05&&q.slope<30?'dirt':q.slope<24&&q.way<1.2?'path':m==='rock'&&q.slope<34?'grass':m);

// The old crossing: two wharves that no longer meet.
for(const [i,y] of [87.8,81.4].entries())k.work('pier-s'+i,[74,y],1.55,{deck:[i?'act4-wharf-end':'act4-wharf']},{face:[74,40],floor:true,part:'pier-s'});
for(const [i,y] of [66,72.4].entries())k.work('pier-n'+i,[74,y],1.62,{deck:[i?'act4-wharf-end':'act4-wharf']},{face:[74,120],floor:true,part:'pier-n'});
for(const [i,y] of [66.4,72.8].entries())k.work('pier-e'+i,[98,y],1.6,{deck:[i?'act4-wharf-end':'act4-wharf']},{face:[98,120],floor:true,part:'pier-e'});
for(const [id,a,x,y,to] of [['boat-a','act4-fisher',69.4,79,[66,60]],['boat-b','act4-fisher',102.6,71,[104,50]],['boat-c','act4-fisher',50,67,[70,68]],['boat-d','act4-fisher-sail',88,84,[60,86]],['boat-e','act4-fisher',116,84,[100,80]]])k.work(id,[x,y],.05,{hull:[a]},{part:id,face:to,stand:true});
k.work('seat-steps-a',[60.4,63.4],.2,{deck:['act4-step-a']},{part:'seat-a',face:[60,40],stand:true});

// Houses with their doors shut. One of them is not empty.
k.prop('home','act4-port-house',[70,33.6],{face:[70,60]}).prop('house-a','act4-port-house-dark',[58,35.4],{face:[59,60]}).prop('house-b','act4-port-house-b-dark',[36,30.6],{face:[37,60]}).prop('house-c','act4-port-house-dark',[94,26],{face:[92,60]}).prop('house-d','act4-port-ruin',[102.4,25.4],{face:[100,60]}).prop('house-e','act4-port-house-b-dark',[90,48],{face:[90,80]}).prop('house-g','act4-port-house-dark',[27,31.4],{face:[28,60]});
k.prop('boathouse','act4-boathouse',[128,43],{face:[127,64]}).prop('new-hull','act4-bones',[128,51.4],{face:[128,80]}).prop('tools','act2-tools',[122.4,47.4],{yaw:40});
k.prop('well','act2-well',[58,45],{}).prop('jars-a','act2-jars',[76,36],{yaw:20}).prop('jars-b','act2-jars',[63.2,34],{yaw:-30}).prop('jars-c','act2-jars',[21,35],{yaw:60}).prop('rack-a','act4-net-rack',[52,53.6],{yaw:4}).prop('rack-b','act4-net-rack',[92,52.8],{yaw:-3}).prop('rack-c','act4-net-rack',[101,52.6],{yaw:3}).prop('rack-d','act4-net-rack',[120,97],{yaw:-8}).prop('fish','act2-drying-rack',[42,55],{yaw:8});
k.prop('heap-a','act4-net-heap',[88,59],{yaw:30}).prop('heap-b','act4-net-heap',[106,94],{yaw:80}).prop('anchor-a','act4-anchor',[64.4,60],{yaw:40}).prop('anchor-b','act4-anchor',[92,96],{yaw:-60}).prop('goods-a','act3-goods-a',[80,54.4],{yaw:12}).prop('goods-b','act3-goods-b',[58,55],{yaw:-20});
k.prop('cloth-a','act2-drying-rack',[104.6,61],{yaw:4}).prop('jars-q','act2-jars',[54.4,60.2],{yaw:50}).prop('heap-c','act4-net-heap',[47,60.6],{yaw:-20}).prop('goods-c','act3-goods-b',[36.4,61.6],{yaw:70}).prop('jars-d','act2-jars',[87,90.6],{yaw:10}).prop('goods-d','act3-goods-a',[124,90.4],{yaw:-30});
k.prop('mole-lamp','act4-sea-lamp',[139.4,91],{scale:1.5}).prop('quay-lamp','act4-sea-lamp',[70.4,59.6]).prop('yard-tree','naru-pine',[53.6,37.4],{scale:1.15}).prop('brow-pine','act2-cliff-pine-a',[127,20.6],{scale:1.1,face:[150,60]});
k.prop('small-mound','act3-mound-low',[122.4,22],{}).prop('small-bird','act3-sotdae-small',[124.6,23.4],{face:[150,40]}).prop('shoe','act2-straw-shoe',[121,24],{yaw:30});
for(const [i,[x,y]] of [[62,30.4],[64.6,29.8],[67.4,29.4],[73,29.2],[76,29.6]].entries())k.prop('bird-'+i,i%2?'act3-sotdae-a':'act3-sotdae-b',[x,y],{face:[150,50]});
for(const [i,x] of [40,50,60,74,84,94].entries())k.prop('post-'+i,'act3-stake',[x,61],{face:[x,90]});
for(const [i,[x,y]] of [[129,94.2],[100,97.4],[66,92.6],[47,87.2]].entries())k.prop('mole-post-'+i,'act3-stake',[x,y],{face:[x,120]});
for(const [i,[x,y,yaw]] of [[50.6,44.4,90],[81,42.6,85],[30.6,42.8,0],[41,43.4,8]].entries())k.prop('wall-'+i,i%2?'act3-yard-wall-b':'act3-yard-wall',[x,y],{yaw});
for(let i=0;i<9;i++)k.crag('mole-rock-'+i,[44+i*11.6,98.4+Math.sin(i*2.3)*1.1],[1.6+i%3*.3,1.3,1.1],{kind:'shelf',yaw:i*47%180});
k.scatter({id:'pine',of:{pine_a:50,pine_b:50},step:4.4,scale:[.85,1.35],slope:[0,46],way:[4.4,60],limit:60,density:(x,y,a)=>a.z>8.5?.62:0});
k.sow('reed',{poly:[[0,64],[22,64],[34,96],[0,110]],between:[.2,1.5],patch:.36});
k.brush({density:.55}).scree({density:.4});

k.anchors({start:[133,92.6],mole:[112,95],'mole-mid':[92,94.6],'mole-foot':[52,90],west:[25,70],quay:[62,57.4],'quay-east':[96,57.4],yard:[66,42.6],lane:[91.6,35],door:[70,38.4],inside:[70,37.6],well:[60,42.6],slip:[122,51],brow:[121,25.4],terrace:[36,38],exit:[15.6,50],out:'exit',pier:[74,87.6,1.56],'pier-n':[74,66,1.63],
  'trace-lamp':[136.4,91.4],'trace-hull':[124.6,52],'trace-mound':[121.4,24.6],'trace-table':[36,34.6],basin:[74,76],offing:[148,102],sound:[44,57.4]});
k.actor('npc-yeonsil',[136,94.6],{role:'NPC',look:[100,80]}).actor('npc-hometown',[70,38],{role:'NPC',look:[70,60]});
k.actor('mole-drowned',[110,93.4],{kind:'drowned',level:21,role:'A1',look:[134,92]}).actor('mole-drowned-b',[104.6,96],{kind:'drowned',level:21,role:'A1',look:[134,92]}).actor('mole-crow',[92,94.4],{kind:'crow',level:21,role:'A1',look:[134,92]}).actor('mole-human',[84,94.6],{kind:'human',level:21,role:'A1',look:[110,94]}).actor('mole-shade',[56,91],{kind:'shade',level:21,role:'A1',look:[90,94]});
k.actor('quay-human',[44,57.6],{kind:'human',level:21,role:'B1',look:[26,70]}).actor('quay-human-b',[60,58],{kind:'human',level:22,role:'B1',look:[30,64]}).actor('quay-hound',[51,59],{kind:'hound',level:21,role:'B1',look:[28,68]}).actor('quay-ghost',[90,57],{kind:'ghost',level:21,role:'B1',look:[60,58]}).actor('quay-crow',[80,57.6],{kind:'crow',level:21,role:'B1',look:[60,58]});
k.actor('yard-guard',[67,41.6],{kind:'human',level:23,role:'C1',look:[66,58],elite:true,name:'들린 도사공'}).actor('yard-human',[58.6,42],{kind:'human',level:21,role:'C1',look:[66,58]}).actor('yard-ghost',[75,42.6],{kind:'ghost',level:22,role:'C1',look:[66,58]}).actor('yard-shade',[91.4,34],{kind:'shade',level:22,role:'C1',look:[70,50]});
k.actor('slip-human',[123.4,50],{kind:'human',level:22,role:'X1',look:[112,54]}).actor('slip-drowned',[131.4,54],{kind:'drowned',level:22,role:'X1',look:[116,54]}).actor('slip-lantern',[121,46.4],{kind:'lantern',level:21,role:'X1',look:[112,54]});
for(const [i,[x,y,kind,l]] of [[36,58,'human',21],[40,60,'hound',21],[104,58,'drowned',22],[99,59.4,'drowned',21],[80,59,'drowned',21],[56,42,'shade',22],[88,56,'ghost',22]].entries())k.spawn('sound/'+i,[x,y],{kind,level:l,role:'S1'});
k.rest([157.6,96,2.2],{name:'포구 어귀',size:6});
k.walk('start','mole','mole-foot','west','quay','yard','door').walk('yard','terrace','exit').walk('yard','lane','brow').walk('quay-east','slip').walk('west','exit');
await k.build();
