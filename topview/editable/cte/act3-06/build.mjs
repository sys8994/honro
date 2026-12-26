// 26장 · 지상에 남은 증언. A street of workshops that burnt, a hill of graves behind
// it with stone men on watch, and beyond the hill the town asleep under first snow.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,fbm,lerp}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const LANE=3,YARD=4.6,MID=9,TOP=13.6;
const k=chapter({stage:26,title:'지상에 남은 증언',size:[126,116],play:[8,14,118,106],campaign:{behaviors:{
  'shop-picks':wait(14,'hunt','shop'),'shop-picks-b':wait(14,'hunt','shop'),'shop-human':wait(13,'hunt','shop'),
  'grave-lamp':wait(13,'hunt','grave'),'grave-mourner':wait(13,'hunt','grave'),'grave-ghost':wait(15,'hunt','grave'),'grave-shade':wait(15,'hunt','grave'),
  'gate-human':keep('rear',10),'gate-lantern':keep('rear',11)}}});

k.mass([[0,-6,3],[40,-6,3],[84,-6,3],[126,-6,3],[0,3,7],[40,3,8],[84,3,8],[126,3,6],[0,18,13],[40,16,14.6],[66,18,TOP],[96,18,13],[126,20,10],[0,40,10.4],[36,40,10.6],[62,40,MID+1],[92,42,8.6],[126,44,6],[0,62,6],[36,62,5.6],[64,62,YARD],[96,62,4.8],[126,64,4.6],[0,86,3.4],[60,86,LANE],[126,86,3.6],[0,116,2],[126,116,2.4]]);
k.grain({relief:1.6,swell:1,rib:.7,bed:.4});
k.shelf('lane',[56,87,LANE],{shape:[{line:[[14,87,4.2],[60,87.4,4.6],[104,86,4.4]]}],lip:2.6,exact:true});
k.shelf('shop-yard',[62,69,YARD],{shape:[{line:[[52,69,7],[74,68,7.4]]}],lip:1.8,exact:true}).shelf('west-yard',[30,71,4],{shape:[{line:[[24,71,5.6],[36,71,5.6]]}],lip:2});
k.shelf('graves-low',[58,43.6,MID],{shape:[{line:[[44,44,6],[72,42.6,6.6]]},{line:[[45,38,5.4],[71,37,5.4]]}],lip:2.4}).shelf('graves-top',[62,24,TOP],{shape:[{line:[[52,24.4,6.6],[74,23.4,6.6]]}],lip:3}).shelf('rear',[106,58,5],{r:6,lip:3});
k.trail('lane-way',[[10,87.4,3],[34,87,LANE],[60,87.4,LANE],[88,86.6,LANE],[104,86,LANE]],{half:2.2,paved:true}).trail('up-shop',[[60,87,LANE],[61,81,3.6],[62,75,YARD]],{half:2.4,shoulder:1.2});
k.trail('hill-way',[[54,64,YARD],[46,59,6],[42,52,7.8],[46,46,MID]],{half:2,shoulder:1.6}).trail('hill-top',[[70,41,MID],[78,36,10.6],[78,30,12.4],[72,25.6,TOP]],{half:1.9,shoulder:1.6});
k.trail('to-rear',[[78,68,YARD],[88,65,4.8],[98,60,5],[106,58,5]],{half:2.2,shoulder:1.4}).trail('lane-rear',[[102,85,LANE],[108,76,3.8],[108,66,4.8],[106,60,5]],{half:2,shoulder:1.6}).trail('ridge-rear',[[76,42,MID],[88,46,8],[98,52,6.2],[104,56,5]],{half:1.7,shoulder:1.6}).trail('exit-way',[[106,58,5],[112,52,5.4],[115,47,5.8]],{half:2,shoulder:1.4});
k.paint((x,y,q,m)=>q.slope>32?m:y>60&&y<92&&x>16&&x<104?(q.way<2.2?'path':fbm(x*.11,y*.11,3,5)>.60?'grass':'dirt'):q.way<1.4?'path':'grass');

// The street. South side low walls; north side what is left of nine workshops.
const north=[['burnt-a','act3-burnt-house',[24,71]],['burnt-b','act3-burnt-house-b',[36.4,72]],['burnt-c','act3-burnt-house',[81.6,75.6]],['burnt-d','act3-burnt-house-b',[93.6,74.6]]];
for(const [id,a,at] of north)k.prop(id,a,at,{face:[at[0],100]});
k.prop('workshop','act3-workshop',[62,65],{face:[62,86]}).prop('shop-store','act3-storehouse',[76,63.4],{face:[76,86]}).prop('west-house','act3-tile-house-dark',[13.6,76],{face:[14,96]}).prop('east-house','act3-tile-house-b-dark',[108,92.6],{face:[96,86]});
for(const [i,[x,y,yaw]] of [[20,93.6,0],[29.2,93.8,0],[38.4,93.6,0],[72,93.8,0],[81.2,93.8,0],[90.4,93.4,0]].entries())k.prop('wall-s'+i,'act3-long-wall',[x,y],{yaw});
for(const [i,[x,y,yaw]] of [[45.6,77.6,0],[72,79.2,0],[98.6,69,90],[43.4,70,90]].entries())k.prop('wall-n'+i,'act3-yard-wall'+(i%2?'-b':''),[x,y],{yaw});
k.prop('forge','act3-forge',[53.4,66.6],{face:[56,80]}).prop('mould','act3-bell-mould',[52,73.4],{yaw:20}).prop('anvil','act2-anvil',[56.4,70.6],{yaw:30}).prop('knobs','act3-tag-rack',[70.6,69],{face:[68,80]}).prop('chest','act3-desk',[79.4,68.6],{face:[78,80]}).prop('goods','act3-goods-b',[69,73.6],{yaw:30}).prop('goods-b','act3-goods-a',[41,83.6],{yaw:-10}).prop('cart','act3-fallen-cart',[87,82],{yaw:60}).prop('jars','act2-jars',[30.4,77.6],{yaw:10}).prop('well','act2-well',[46.6,88.6]);
k.prop('lamp-lane','act3-paper-lamp',[18,83.6]).prop('lamp-shop','act3-paper-lamp',[67.6,77.4]).prop('lamp-rear','act2-lantern-post',[109.6,61.6]).prop('lamp-grave','act2-lantern-post',[48,49.4]);

// The graves: each has its table, its two posts, and somebody of stone who stands.
const graves=[['a',[47,38.6,MID],1],['b',[58,37.4,MID],1],['c',[69,36.6,MID],.9],['d',[57,18.6,TOP],1.15],['e',[69,18,TOP],1.05]];
for(const [n,[x,y],s] of graves)k.prop('mound-'+n,'act3-mound',[x,y],{scale:s}).prop('table-'+n,'act3-tomb-table',[x,y+3],{face:[x,y+20]});
for(const [i,[x,y]] of [[41.6,38.4],[63.6,36.8],[74.4,37.6]].entries())k.prop('low-'+i,'act3-mound-low',[x,y]);
for(const [i,[x,y,f]] of [[52.6,42.6,1],[63.6,42,-1],[42.4,43.4,1],[74.4,40,-1],[51.6,23.4,1],[62.8,24.6,1],[64.6,22.6,-1],[75.4,21.8,-1]].entries())k.prop('man-'+i,'act3-stone-man',[x,y],{face:[x+f*8,y+7]});
for(const [i,[x,y]] of [[54.4,40.8],[61.4,40.6],[52.8,21.6],[73.6,20.6]].entries())k.prop('post-'+i,'act3-tomb-post',[x,y]);
k.prop('stele','act3-stele-scratched',[49.4,28],{face:[54,44]}).prop('hill-table','act3-soban',[60.4,27.6]);
// Over the hill, the town: hundreds of roofs, some lamps.
for(const [i,[x,y,z,yaw]] of [[12,-13,5.6,0],[44,-14,5,0],[76,-14,5.2,0],[108,-13,5.8,0],[28,-40,3.6,0],[60,-41,3.2,0],[92,-40,3.6,0],[141,30,4.8,90],[141,62,4,90]].entries())k.work('city-'+i,[x,y],z,{part:[i%2?'act3-quarter-b':'act3-quarter-a']},{face:yaw?[x-20,y]:[x,y+20],part:'city'});

k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:3.6,scale:[.9,1.5],slope:[0,46],way:[4.4,60],limit:52,density:(x,y)=>y<56&&y>14&&(x<38||x>88)?.62:0});
k.brush({density:.6,where:(x,y)=>y<60&&y>14});

k.anchors({start:[13,86.6],lane:[40,87],shop:[62,72.6],beam:[65.6,70.8],chest:[78.4,70.6],hill:[56,45],graves:[60,43.6],ward:[58,44.4],'ward-b':[55.6,44.8],top:[63,27.6],lookout:[66.4,26.4],rear:[106,59],exit:[114,48.6],out:'exit',forge:[55.4,69],hide:[74.6,24.4],
  'trace-forge':[54.6,69.4],'trace-knobs':[70.4,71],'trace-stele':[50.6,30],'trace-table':[59.4,29]});
k.actor('townsman-1',[61.6,70.4],{role:'NPC',look:[62,80]}).actor('towngirl-1',[74.4,23.2],{role:'NPC',look:[70,30]});
k.actor('shop-spirit',[63,71.4],{kind:'ghost',level:16,role:'A2',look:[62,82]}).actor('shop-picks',[56,72.6],{kind:'picks',level:16,role:'A2',look:[60,84]}).actor('shop-picks-b',[68,71.6],{kind:'picks',level:16,role:'A2',look:[62,84]}).actor('shop-human',[73.6,74],{kind:'human',level:16,role:'A2',look:[62,84]});
k.actor('lane-ghost',[36,86.6],{kind:'ghost',level:16,role:'A1',look:[14,87]}).actor('lane-human',[42,89.4],{kind:'human',level:16,role:'A1',look:[14,87]}).actor('lane-lantern',[50.6,86],{kind:'lantern',level:16,role:'A1',look:[14,87]});
k.actor('grave-lamp',[55.6,45.6],{kind:'stoneLantern',level:16,role:'B1',look:[44,54]}).actor('grave-mourner',[63.4,44.6],{kind:'mourner',level:16,role:'B1',look:[46,52]}).actor('grave-ghost',[57.4,27.4],{kind:'ghost',level:16,role:'B2',look:[74,32]}).actor('grave-shade',[68.4,28],{kind:'shade',level:16,role:'B2',look:[78,34]});
k.actor('gate-human',[104.4,60.6],{kind:'human',level:16,role:'C1',look:[90,66]}).actor('gate-lantern',[107.6,56],{kind:'lantern',level:16,role:'C1',look:[94,62]});
k.spawn('late/0',[100,80],{kind:'ghost',level:16,role:'S1'}).spawn('late/1',[92,66.6],{kind:'human',level:16,role:'S1'}).spawn('late/2',[86.4,86.6],{kind:'shade',level:16,role:'S1'}).spawn('late/3',[50,86.6],{kind:'ghost',level:16,role:'S1'});
k.rest([4,98,2.6],{practice:false,name:'공방 골목 어귀',size:6});
k.walk('start','lane','shop','chest','rear','exit').walk('shop','hill','top').walk('graves','rear').walk('start','rear');
await k.build();
