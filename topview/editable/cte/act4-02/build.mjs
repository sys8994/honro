// 32장 · 빈 포구. Noon, wind, white light and nobody. A long mole holds a green basin; behind it the
// town goes up the hill in three steps, and at the very top someone has been buried where the sea is seen.
import {chapter,form} from '../act2-kit/kit.mjs';
import {enclosure} from '../landform/places.mjs';
const {smooth,lerp,fbm,nearest}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:32,title:'빈 포구',size:[164,128],play:[8,10,156,118],campaign:{behaviors:{
  'mole-drowned':wait(13,'hunt','mole'),'mole-drowned-b':wait(13,'hunt','mole'),'mole-crow':wait(17,'hunt','mole'),'mole-human':keep('mole-mid',15),'mole-shade':keep('mole-foot',15),
  'quay-human':wait(14,'hunt','quay'),'quay-human-b':keep('quay',17),'quay-hound':wait(15,'hunt','quay'),'quay-ghost':keep('quay-east',14),'quay-crow':wait(17,'hunt','quay'),
  'yard-guard':keep('yard',14),'yard-human':keep('yard',13),'yard-shade':keep('lane',14),'yard-ghost':keep('yard',14),'slip-human':wait(11),'slip-drowned':wait(11),'slip-lantern':wait(12)}}});

k.sea({levels:{mid:0},start:'mid',open:[48,100]});
k.mass([[0,0,15],[40,0,20],[82,0,22],[124,0,19],[164,0,16],[0,30,10],[146,14,15],[150,26,13.6],[164,22,10],[160,40,-2.6],[164,32,-1.6],[0,60,5.6],[30,60,2.4],[134,60,-1.6],[164,58,-3.2],[0,86,2.6],[164,84,-3.4],[74,74,-2.5],[50,74,-2.3],[112,74,-2.7],[0,110,-2],[40,108,-3.2],[90,110,-3.6],[140,110,-3.4],[0,128,-3.6],[80,128,-4],[164,128,-4]]);
k.grain({relief:1.1,swell:.9,rib:.5,bed:.3});
k.shelf('mole',[134,92,1.6],{shape:[{line:[[137,92,3.6],[112,95,3.2],[84,94.6,3.2],[56,91,3.2],[36,84,3.8]]}],lip:2.4,exact:true});
k.shelf('west',[24,72,1.8],{shape:[{line:[[33,82,4],[24,73,5.4],[25,62,4.8]]}],lip:5});
k.shelf('quay',[70,57,1.7],{shape:[{line:[[32,59,4.2],[56,57,4.8],[84,56.6,4.8],[108,58,4]]}],lip:1.9,exact:true});
k.shelf('yard',[67.4,38.8,3.3],{half:[15.2,10],lip:3}).shelf('alley',[60,29.4,3.3],{shape:[{line:[[54.6,29.8,1.7],[60,29.5,1.7],[67.4,29.2,1.8]]}],lip:1.8,exact:true}).shelf('terrace',[29.4,34.6,6],{half:[17,9],lip:3.4}).shelf('upper',[98.6,30,7],{half:[11.4,8],lip:3.6}).shelf('pad-l',[76,51.6,2.2],{half:[5.4,3.8],lip:2.4}).shelf('brow',[122,24,11.6],{r:5.4,lip:5});
k.shelf('pad-q',[57.4,51,2.2],{half:[6,4.2],lip:2.2}).shelf('slip',[127,50,1.2],{shape:[{line:[[121,48,6],[128,43,7.6],[131,51,5.4]]}],lip:5});
k.shelf('pad-e',[90,48,2.4],{half:[6.6,4.8],lip:2.6}).shelf('pad-f',[45.4,49.4,2.4],{half:[5.6,4.6],lip:2.6});
// The headland past the slip, the sacred knoll over the roofs, the rock under the mole, the beach where boats are laid up.
k.shelf('head',[146,24,13],{r:4.4,lip:5}).shelf('shrine',[58,14.6,15],{shape:[{line:[[48.6,16,3.4],[54,15,4],[62,14,4.6]]}],lip:4}).shelf('pools',[98,103.4,.62],{shape:[{line:[[88,103,2.6],[98,104,3.6],[108,103,2.6]]}],lip:3}).shelf('beach',[13,82,1.2],{shape:[{line:[[12,76,3],[13.4,90,4.6]]}],lip:7}).shelf('plot',[78,24.4,8.4],{half:[7,4],lip:3}).shelf('perch',[8.6,37,10.6],{r:2.6,lip:4});
k.trail('head-way',[[126.4,24.4,11.7],[134,22.6,12.6],[141,23.6,13]],{half:1.2,shoulder:2}).trail('head-down',[[148,27.6,12.8],[150.6,33,8.4],[146.6,38,4.6],[140,42,1.7],[134.6,45.6,1.2]],{half:1.2,shoulder:1.6});
k.trail('shrine-way',[[44.4,26,6],[42.6,23.6,6.3],[37,22.4,8.8],[32,21.4,11.2],[31,19.4,12.3]],{half:1.2,shoulder:1.8}).trail('shrine-plot',[[64.6,16.4,14.8],[73,16.6,12.6],[80,18.6,10.6],[79.6,23,8.6]],{half:1.1,shoulder:1.6}).trail('plot-lane',[[84,27,8.2],[90.4,29.6,7]],{half:1.2,shoulder:1.4});
k.trail('pool-steps',[[99.6,96,1.6],[99.4,99.6,.9],[99,102,.62]],{half:1.2,shoulder:.8}).trail('beach-way',[[22,76.4,1.8],[17,79,1.3]],{half:1.6}).trail('perch-way',[[14,47,7],[10.6,42.4,9],[9,39.4,10.4]],{half:1.1,shoulder:1.6});
k.trail('west-way',[[36,84,1.6],[27,74,1.8],[27,64,1.8],[36,59,1.7]],{half:2.6,paved:true});
k.trail('main-steps',[[66,56,1.7],[66,49,3],[66,45,3.3]],{half:2.8,paved:true}).trail('west-lane',[[56,42,3.3],[48,41,4.7],[42,39.4,6]],{half:1.8,paved:true}).trail('east-lane',[[78,41.8,3.3],[82,40.6,3.5],[88,38.6,5.6],[93,36,7]],{half:1.8,paved:true});
k.trail('brow-lane',[[104,31,7],[107,30.6,7.2],[113,28.6,9.2],[119,26,11.4]],{half:1.5}).trail('slip-way',[[107,57.4,1.7],[114,54,1.5],[121,50,1.2]],{half:2}).trail('back-lane',[[99,37,7],[104,43,4.6],[108,50,2.6],[108,55,1.7]],{half:1.5});
k.trail('leave',[[30,38,6],[22,42,6.4],[14,50,6.8]],{half:2,paved:true}).trail('leave-low',[[24,64,1.8],[19,57,4],[16,51,6.4]],{half:1.8});
// What the port keeps to itself. A dead man's field on the west slope; bamboo behind the last roof, where the
// children had a house of thirteen rooms; a lamp out on the rock, reached over the fish weir when the sea is
// down; a cove round the foot of the headland; the salt fire; the mill under its tree.
k.shelf('grave',[29.6,17,12.4],{half:[5,3.8],lip:3}).trail('grave-way',[[33.4,18.8,12.3],[38,19.4,12.2],[42.4,19.8,12.4],[45.4,17.8,13.5],[48.6,16.4,14.9]],{half:1.1,shoulder:1.4});
k.shelf('bower',[89,14,13.4],{shape:[{line:[[84.6,12.4,7],[94.4,12.2,7]]}],lip:3.4}).trail('bower-way',[[71.6,15,13.1],[75.6,12.4,13.3],[80,13.6,13.4]],{half:1.05,shoulder:1.2});
k.shelf('skerry',[70.6,111.6,1.5],{r:4.4,lip:2}).trail('weir-way',[[91,104.4,.6],[86,107.4,.42],[80,108.8,.5],[75,110.4,1.2]],{half:1.15,shoulder:1.3});
k.shelf('cove',[149.6,49.4,.95],{shape:[{line:[[146,47.6,2.6],[150,49.6,3.8]]}],lip:3}).trail('cove-way',[[140.4,43,1.6],[143.4,45.6,1.2],[146,47.4,.95]],{half:1.2,shoulder:1.2});
k.shelf('salt',[15.6,66,3],{r:4.6,lip:3.6}).trail('salt-way',[[25,73,1.8],[20.6,72.4,2.3],[16,69.4,3]],{half:1.4}).shelf('mill',[9.6,58,5.4],{r:4,lip:4}).trail('mill-way',[[17,55.6,5],[13,57,5.3]],{half:1.4});
{const run=[[44,102.6],[60,104],[74,104.2],[84,102.6],[91,99.6]],pts=form.curve(run,1);k.form((x,y,z)=>{const d=nearest(pts,x,y).d;return d>4?z:lerp(z,-2,1-smooth(d,1,3.4));});}
k.trail('mole-crest',[[93,97,1.6],[87,97.2,2.9],[76,97.3,3.1],[66,95.9,2.9],[60.6,94.6,1.6]],{half:.95,shoulder:.8});
k.paint((x,y,q,m)=>y>83&&y<99&&x>34&&x<142&&q.z>1.1&&fbm(x*.21,y*.3,3,9)>.41?'rock':y>83&&y<99&&x>34&&x<142&&q.z>1.1||y>53&&y<62.4&&x>33&&x<112&&q.slope<20&&fbm(x*.17,y*.25,3,5)>.36?'path':q.z<1.05&&q.slope<30?'dirt':q.slope<24&&q.way<1.2?'path':m==='rock'&&q.slope<34?'grass':m);

k.cliffs('head-rock',{levels:[2.2,6.6,10.6],bed:.86,joint:3.4,bold:1.5,crown:1,talus:.8,gaps:[[150.6,33,4],[146.6,38,4],[140,42,4]],where:(x,y)=>x>132&&y<43,needles:[
  {at:[159,46],r:3.2,top:6.4,long:1.4,yaw:30},{at:[156.6,53],r:2,top:3.2,long:1.5,yaw:10},{at:[161,54],r:1.7,top:1.6,long:1.6},{at:[158,37],r:2.4,top:5.2,long:1.3,yaw:-30}]});
k.reefs('ribs',{strike:12,gap:3.4,size:[.5,.9],where:(x,y)=>y>100&&y<112&&x>30&&x<138||x>134&&y>44&&y<66});
// Boats lie behind a wall that has been mended every spring: big stone laid wet, both faces.
{const row=(id,line,face)=>{const pts=form.curve(line,.2);let m=0,n=0;for(let i=1;i<pts.length;i++){m+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(m<4.02)continue;m=0;const a=pts[Math.max(0,i-9)],b=pts[Math.min(pts.length-1,i+9)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);const [x,y]=pts[i];k.work(id+'-'+n,[+x.toFixed(2),+y.toFixed(2)],id==='quay-f'?1.62:1.5,{stone:[n%2?'act4-seawall-b':'act4-seawall']},{part:'seawall',face:[x-dy/l*face*9,y+dx/l*face*9],floor:true,calm:.01});n++;}};
  row('mole-in',[[132,88],[112,90.8],[84,90.4],[57,86.8],[41,80.2]],1);row('mole-out',[[132,96.6],[112,99.2],[86,98.8],[56,95.2]],-1);row('quay-f',[[36,64],[56,62.9],[84,62.5],[108,63.1]],-1);}

// The old crossing: two wharves that no longer meet.
for(const [i,y] of [87.8,81.4].entries())k.work('pier-s'+i,[74,y],1.55,{deck:[i?'act4-wharf-end':'act4-wharf']},{face:[74,40],floor:true,part:'seawall'});
for(const [i,y] of [66,72.4].entries())k.work('pier-n'+i,[74,y],1.62,{deck:[i?'act4-wharf-end':'act4-wharf']},{face:[74,120],floor:true,part:'seawall'});
for(const [i,y] of [66.4,72.8].entries())k.work('pier-e'+i,[98,y],1.6,{deck:[i?'act4-wharf-end':'act4-wharf']},{face:[98,120],floor:true,part:'seawall'});
for(const [id,a,x,y,to] of [['boat-a','act4-fisher',69.4,79,[66,60]],['boat-b','act4-fisher',102.6,71,[104,50]],['boat-c','act4-fisher',50,67,[70,68]],['boat-d','act4-fisher-sail',87,81.6,[60,86]],['boat-e','act4-fisher',116,84,[100,80]]])k.work(id,[x,y],.05,{hull:[a]},{part:id,face:to,stand:true});
k.work('seat-steps-a',[60.4,65],.2,{deck:['act4-step-a']},{part:'seat-a',face:[60,40],stand:true});

// The town: every yard has its wall, and the walls make the lanes.
// Three poles across the gap: nobody home. Poles down: somebody is, or means to be back by dark.
const lot=(id,points,[x,y,w=2.7],poles='land-three-poles')=>{enclosure(k,id,points,{open:[[x,y,w]]});if(poles)k.work(id+'-poles',[x,y],0,{poles:[poles]},{face:[x,y+9],floor:true,part:id});};
lot('lot-home',[[64.4,30.8],[74.8,30.6],[75.2,40],[64.2,40.2]],[70,40.2,3.4],null);lot('lot-a',[[53.2,31.8],[62.4,31.6],[62.4,39.8],[53,40]],[57.6,40]);
lot('lot-b',[[31.8,26.8],[41.2,26.8],[41.4,36.6],[31.8,36.6]],[36.6,36.6],'land-three-poles-down');lot('lot-g',[[22.8,27.4],[30.6,27.2],[30.8,36.4],[22.8,36.6]],[26.8,36.5]);lot('lot-n',[[14,28],[22,27.8],[22,36.6],[14.4,36.4]],[18.6,36.5]);
lot('lot-c',[[89.4,22.6],[98.2,22.6],[98.4,31],[89.4,31]],[94,31]);lot('lot-l',[[71.4,47.4],[81.8,47.4],[82,55.2],[71.4,55.2]],[76.6,55.2]);lot('lot-e',[[84.8,43.8],[96,44],[96.2,52.4],[84.8,52.4]],[90.4,52.4]);
enclosure(k,'lot-q',[[52.4,47.8],[62,47.6],[62.2,54.6],[52.4,54.8]],{open:[[57.4,54.7,3],[62.1,50,2.2],[52.4,51,2.6]]});
k.wall('yard-w4',[[62.4,45.8],[54,45.8],[51.4,43.8]]).wall('terr-1',[[22,42.6],[31,42.8],[40,42.6]],{gaps:[[8,10.8]]}).wall('upper-1',[[89.6,37.4],[96,37.6]],{curve:false}).wall('upper-2',[[102,37.4],[109,36.6],[109.4,27]]);
k.wall('plot-1',[[71.4,29],[85,29.2]],{style:'fieldstone',curve:false,gaps:[[6,7.6]]}).wall('plot-2',[[71.2,23],[71.2,28.8]],{style:'fieldstone',curve:false,gaps:[[0,1.6]]}).wall('shrine-1',[[51,18.4],[58,18.8],[65.6,17.8]],{gaps:[[5.6,8.4]]}).wall('low-2',[[40,46],[39.6,53.4],[50.6,53.6]],{gaps:[[9,11.6]]});
// Kale and radish still in the rows on the plot; the shrine; what children left; whoever laid up boats on the beach.
k.sow('stubble',{poly:[[72.6,23.6],[84,23.6],[84,28.2],[72.6,28.2]]},{poly:[[23,37.2],[30.6,37.2],[30.6,41.6],[23,41.6]]}).sow('buckwheat',{poly:[[100.6,33.6],[107.6,33.4],[107.8,35.8],[100.6,36.4]]});
k.prop('shrine-house','shrine',[56,12.6],{face:[57,30]}).prop('shrine-tree','naru-pine',[63,12.4],{scale:1.4}).prop('shrine-stones','spirit_cairn',[51.6,14.4],{}).prop('shrine-pole','jangseung-worn',[49,14.4],{face:[40,26]}).prop('shrine-pole-b','jangseung-quiet',[50.6,17.2],{face:[40,26]}).prop('shrine-gift','act2-offerings',[57,15.6],{yaw:180});
k.prop('house-h','act4-port-house-b-dark',[106,33],{face:[96,36],scale:.8}).prop('house-j','act4-port-ruin',[45,50],{face:[45,70],scale:.9});
k.prop('persimmon-a','persimmon_tree',[60.4,39.2]).prop('persimmon-b','persimmon_tree',[39.8,34.6],{scale:.9}).prop('persimmon-c','persimmon_tree',[93.6,31.6],{scale:.85}).prop('wash-a','wash_line',[60.6,41.4],{yaw:80}).prop('wash-b','wash_line',[29.6,34.6],{yaw:4}).prop('wood-a','firewood-stack',[62.4,43],{yaw:90}).prop('wood-b','firewood-stack',[101.6,30.6],{yaw:80}).prop('jar-e','jar_stand',[33.4,35],{yaw:-90}).prop('jar-f','jar_stand',[98,50],{yaw:-60});
k.prop('beach-a','boat_keel',[11.4,74.6],{yaw:30}).prop('beach-b','boat_keel',[9,86],{yaw:70}).prop('beach-c','act4-bones',[7,79.6],{yaw:-15,scale:.72}).prop('beach-net','net_rack',[19,85.6],{yaw:100}).prop('beach-lamp','act4-sea-lamp',[17.6,77]);
k.prop('perch-seat','act2-small-buddhas-rough',[7.6,35.6],{face:[14,44]}).prop('perch-pine','act2-cliff-pine-b',[6.4,38.4],{scale:.9}).prop('head-cairn','act2-cairn',[148.6,22.6]).prop('head-signal','act4-signal',[145,21.2]).prop('head-pine','act2-cliff-pine-a',[150.4,24.6],{face:[162,30],scale:1.1}).prop('pool-basket','cargo_basket',[104.4,102.8]).prop('pool-post','act4-knot-mark',[90,102.2],{yaw:20});
k.prop('play-birds','act3-sotdae-small',[100.6,38.6],{yaw:20}).prop('play-shoe','act2-straw-shoe',[99.4,39],{yaw:60});
// The dead man's field: a wall all round him, and one gap in it no wider than a man, for him.
enclosure(k,'grave-wall',[[25.6,13.8],[33.4,13.6],[33.6,19.6],[25.8,19.8]],{style:'fieldstone',open:[[29.8,19.8,1.5]]});
k.prop('grave-mound','act3-mound',[29.6,16],{scale:.8}).prop('grave-boy','act3-stone-man',[27,18.6],{face:[29.6,30],scale:.6}).prop('grave-boy-b','act3-stone-man',[32.2,18.6],{face:[29.6,30],scale:.6});
for(const [i,[x,y]] of [[80,12.6],[83,9.8],[86.6,8.8],[90.4,8.6],[94.2,9.2],[97.6,11.6],[97.4,15.6]].entries())k.prop('bower-bamboo-'+i,'act4-bamboo-'+'accb'[i%4],[x,y],{yaw:i*77%360,scale:.9+i%5*.07});
for(let i=0;i<13;i++){if(i===10)continue;const a=i/13*6.283,r=i%2?3.3:2.1;k.prop('play-room-'+i,'act2-pond-stone-c',[89+Math.cos(a)*r*1.25,14.8+Math.sin(a)*r*1.05],{scale:.6,yaw:i*83%360,pad:false});}
k.prop('play-house-bird','act3-sotdae-small',[89,11.4],{face:[150,50]}).prop('play-house-shoe','act2-straw-shoe',[90,14.2],{yaw:-30}).prop('play-house-bowl','act3-spoons',[88.6,13.6],{yaw:20});
// Behind the sleeping houses there is an alley one man wide, and in the rock behind the lit house a low door.
k.work('cellar',[64,27.9],3.3,{door:['cave-storage-door']},{face:[64,40],floor:true}).prop('cellar-jar','act2-jars',[59.6,28.6],{yaw:10,scale:.7});
k.prop('skerry-tower','land-lamp-tower',[70,111.6],{yaw:0}).prop('skerry-post','act3-stake',[75.6,111.8]);
k.work('weir',[87.4,109.6],.05,{a:['act4-tide-weir',,{yaw:0}]},{part:'weir',face:[86,100],stand:true}).work("weir-b",[80,113],.05,{a:['act4-tide-weir-gap']},{part:'weir',face:[80,100],stand:true});
k.work('cove-cave',[151.4,44.6],.9,{mouth:['act4-sea-cave']},{face:[150,60],floor:true,part:'cove'}).prop('cove-keel','boat_keel',[151.6,49.4],{yaw:75}).prop('cove-lamp','act4-sea-lamp',[147.2,46],{scale:.8}).prop('cove-basket','cargo_basket',[148.4,51.2]);
k.prop('salt-pan','act4-salt-pan',[15,65],{face:[17,80]}).prop('salt-wood','land-wood-rick',[11.8,67],{yaw:80}).prop('salt-hut','land-straw-hut',[18.4,62.6],{yaw:8});
k.prop('mill-stone','land-millstone',[9.4,58],{yaw:20}).prop('mill-tree','naru-pine',[6,54.6],{scale:1.3});
k.wall('olle-a',[[20.8,76],[23.2,69.6],[23.4,62.8],[26.6,58.4]],{style:'fieldstone',gaps:[[3.4,7]]}).wall('olle-b',[[31,73.4],[30.4,66],[32.6,61.8]],{style:'fieldstone'}).prop('olle-tree','naru-pine',[33.4,69.4],{scale:1.2}).prop('olle-seat','act2-pond-stone-a',[31.8,71],{yaw:20,scale:.8});
k.prop('foot-fish','act2-drying-rack',[46.6,85.4],{yaw:18}).prop('foot-heap','act4-net-heap',[53,93],{yaw:40}).prop('start-jars','act2-jars',[137.6,94.4],{yaw:30,scale:.9});
k.prop('ward-a','land-round-cairn',[33.6,75.6],{scale:.75}).prop('ward-b','land-round-cairn',[25.4,82],{scale:.9}).prop('beach-ring','land-fire-ring',[13.6,91.6],{}).prop('mole-keel','boat_keel',[125.4,94.4],{yaw:12}).prop('mole-keel-b','boat_keel',[116.6,96.6],{yaw:-6}).prop('mole-nets','net_rack',[104,94],{yaw:95}).prop('quay-keel','boat_keel',[45.4,55.6],{yaw:8}).prop('quay-keel-b','boat_keel',[82,60],{yaw:-6}).prop('quay-trough','land-trough',[62.6,57.6],{yaw:12});
k.scatter({id:'shore',of:{'act2-pond-stone-a':2,'act2-pond-stone-c':2,rock_small:2},step:3.4,scale:[.5,1.2],slope:[0,38],way:[.8,60],limit:60,density:(x,y,a)=>a.z<1.5&&(y>98||x<20||x>120)?.6:0});
k.scatter({id:'windbreak',of:{'act2-cliff-pine-a':1,'act2-cliff-pine-b':2},step:4.2,scale:[.8,1.2],slope:[0,44],way:[2.6,60],limit:16,density:(x,y,a)=>x<24&&y>44&&y<74&&a.z>1.6||x>132&&a.z>9?.7:0});

k.prop('house-k','act4-port-house-dark',[79.6,35.4],{face:[74,48],scale:.8}).prop('house-l','act4-port-house-dark',[76.6,51],{face:[78,70],scale:.86}).prop('house-n','act4-port-house-dark',[18.4,32.4],{face:[24,44],scale:.9});
// Houses with their doors shut. One of them is not empty.
k.prop('home','act4-port-house',[70,33.6],{face:[70,60]}).prop('house-a','act4-port-house-dark',[58,35.4],{face:[59,60]}).prop('house-b','act4-port-house-b-dark',[36,30.6],{face:[37,60]}).prop('house-c','act4-port-house-dark',[94,26],{face:[92,60]}).prop('house-d','act4-port-ruin',[102.4,25.4],{face:[100,60]}).prop('house-e','act4-port-house-b-dark',[90,48],{face:[90,80]}).prop('house-g','act4-port-house-dark',[27,31.4],{face:[28,60]});
k.prop('boathouse','act4-boathouse',[128,43],{face:[127,64]}).prop('new-hull','act4-bones',[128,51.4],{face:[128,80]}).prop('tools','act2-tools',[122.4,47.4],{yaw:40});
k.prop('well','act2-well',[57.4,43.6],{}).prop('jars-a','act2-jars',[75,41],{yaw:20}).prop('jars-b','act2-jars',[63.2,34],{yaw:-30}).prop('jars-c','act2-jars',[24,40.4],{yaw:60}).prop('rack-a','act4-net-rack',[98,60.6],{yaw:4}).prop('rack-b','act4-net-rack',[93,55],{yaw:-3}).prop('rack-c','act4-net-rack',[101,52.6],{yaw:3}).prop('rack-d','act4-net-rack',[121,95.6],{yaw:-8}).prop('fish','act2-drying-rack',[42,55],{yaw:8});
k.prop('heap-a','act4-net-heap',[88,59],{yaw:30}).prop('heap-b','act4-net-heap',[107,95],{yaw:80}).prop('anchor-a','act4-anchor',[64.4,60],{yaw:40}).prop('anchor-b','act4-anchor',[94,96],{yaw:-60}).prop('goods-a','act3-goods-a',[70.4,57.6],{yaw:12}).prop('goods-b','act3-goods-b',[53.4,57],{yaw:-20});
k.prop('cloth-a','act2-drying-rack',[104.6,61],{yaw:4}).prop('jars-q','act2-jars',[57.6,60.6],{yaw:50}).prop('heap-c','act4-net-heap',[41,57],{yaw:-20}).prop('goods-c','act3-goods-b',[36.4,61.6],{yaw:70}).prop('jars-d','act2-jars',[87,93],{yaw:10}).prop('goods-d','act3-goods-a',[117.6,92.6],{yaw:-30});
k.prop('mole-lamp','act4-sea-lamp',[139.4,91],{scale:1.5}).prop('quay-lamp','act4-sea-lamp',[70.4,59.6]).prop('yard-tree','naru-pine',[53.6,37.4],{scale:1.15}).prop('brow-pine','act2-cliff-pine-a',[127,20.6],{scale:1.1,face:[150,60]});
k.prop('small-mound','act3-mound-low',[122.4,22],{}).prop('small-bird','act3-sotdae-small',[124.6,23.4],{face:[150,40]}).prop('shoe','act2-straw-shoe',[121,24],{yaw:30});
for(const [i,[x,y]] of [[59,24],[63,24.6],[66,24.8],[70,24.6],[76,29.4]].entries())k.prop('bird-'+i,i%2?'act3-sotdae-a':'act3-sotdae-b',[x,y],{face:[150,50]});
for(const [i,x] of [40,50,60,74,84,94].entries())k.prop('post-'+i,'act3-stake',[x,61],{face:[x,90]});
for(const [i,[x,y]] of [[129,94.2],[100,97.4],[66,92.6],[47,87.2]].entries())k.prop('mole-post-'+i,'act3-stake',[x,y],{face:[x,120]});
for(let i=0;i<9;i++)k.crag('mole-rock-'+i,[44+i*11.6,98.4+Math.sin(i*2.3)*1.1],[1.6+i%3*.3,1.3,1.1],{kind:'shelf',yaw:i*47%180});
k.scatter({id:'pine',of:{pine_a:50,pine_b:50},step:4.4,scale:[.85,1.35],slope:[0,46],way:[4.4,60],limit:60,density:(x,y,a)=>a.z>8.5?.62:0});
k.sow('reed',{poly:[[0,64],[22,64],[34,96],[0,110]],between:[.2,1.5],patch:.36});
// Nobody has weeded since summer. Terraced plots climb the west slope; silver grass has walked into the yards.
k.sow('stubble',{poly:[[41,47.2],[49.6,47.2],[49.6,52.4],[41,52.4]]},{poly:[[12,24.6],[22.6,23.4],[22.8,26.6],[12.2,27.8]]},{poly:[[110.4,40.4],[117.6,37.6],[118.8,40.6],[111.6,43.6]]});
k.sow('buckwheat',{poly:[[11.4,19],[24,17.6],[24.2,21.4],[11.6,22.8]]},{poly:[[42.6,22.6],[51.4,21],[52,25.4],[43.4,27]]},{poly:[[86.4,20],[92.6,20.4],[92.4,23.6],[86.6,23.4]]});
k.sow('reed',{poly:[[47,42.8],[52,43.6],[51.6,46],[46.6,45.6]],patch:.22},{poly:[[33.4,45],[39,46.6],[38.6,55],[32,55]],patch:.22},{poly:[[97.6,43.6],[103,46],[104,54],[97.6,51.6]],patch:.22},{poly:[[109,45.4],[119,42],[119.6,46.6],[110,52]],patch:.22},{poly:[[79.8,24],[86,24.6],[85.4,29],[80,28.6]],patch:.22},{poly:[[56,26.4],[64,26],[64,29.4],[56,29.6]],patch:.22},{poly:[[76,58.6],[84,58.4],[84,60.4],[76,60.6]],patch:.22});
k.wall('field-1',[[11.4,23.6],[17,23.4],[23.4,22.2]],{style:'fieldstone'}).wall('field-2',[[12,28.6],[17.4,28.4],[23,27.4]],{style:'fieldstone'}).wall('field-3',[[46,27.6],[47.6,27.4],[52.4,26.2]],{style:'fieldstone'}).wall('field-4',[[110,44.6],[114.4,42.8],[119.4,41]],{style:'fieldstone'}).wall('field-5',[[86,24.4],[93,24.4]],{style:'fieldstone',curve:false});
k.prop('house-q','act4-port-ruin',[57.6,51.2],{face:[58,70],scale:.86}).prop('trestle','act4-bones',[105,55],{yaw:88,scale:.6}).prop('scare-a','scarecrow',[17.6,20.2],{yaw:-20}).prop('field-basket','cargo_basket',[18.4,28.8]).prop('field-tools','act2-tools',[42,53.4],{yaw:70}).prop('aster-a','act2-asters',[63.4,48.6]).prop('aster-b','act2-asters',[34,41.4]).prop('aster-c','act2-asters',[103.4,38.6]).prop('ginkgo','ginkgo',[103.4,41.4],{scale:.8}).prop('rack-h','act4-net-rack',[84,56],{yaw:88}).prop('fish-b','act2-drying-rack',[37,56],{yaw:-6}).prop('fish-c','act2-drying-rack',[111,55.4],{yaw:30});
k.scatter({id:'yardstone',of:{'act2-pond-stone-c':1,rock_small:4},step:3,scale:[.35,.8],slope:[0,40],way:[1.4,60],limit:70,density:(x,y,a)=>a.z>1.4&&y<64&&x<120?.34:0});
k.brush({density:.95}).scree({density:.6});

k.anchors({start:[133,92.6],mole:[112,95],'mole-mid':[92,94.6],'mole-foot':[52,90],west:[25,70],quay:[60,57.4],'quay-east':[96,57.4],yard:[66,42.6],lane:[91.6,35],door:[70,38.4],inside:[70,37.6],well:[60,42.6],slip:[122,51],brow:[121,25.4],terrace:[36,38],exit:[15.6,50],out:'exit',pier:[74,87.6,1.56],'pier-n':[74,66,1.63],
  'trace-shrine':[57,16.4],'trace-pools':[98,102.8],'trace-beach':[13,83],'trace-head':[146,24.4],'trace-perch':[9,38],'trace-plot':[78,26],'trace-play':[100.4,39.6],'trace-lamp':[136.4,91.4],'trace-hull':[124.6,52],'mound':[121.4,24.6],'trace-table':[36,34.6],basin:[74,76],'trace-grave':[29.8,18.4],'trace-bower':[89,16.6],'trace-cellar':[64,29.6],'trace-tower':[72.8,112.6],'trace-cove':[148.4,48.8],'trace-salt':[17,67.4],'trace-mill':[12.6,58],'trace-ring':[15.6,88.4],'ring-seat':[13.4,88],offing:[148,102],sound:[44,57.4]});
k.actor('npc-yeonsil',[136,94.6],{role:'NPC',look:[100,80]}).actor('npc-hometown',[70,38],{role:'NPC',look:[70,60]});
k.actor('mole-drowned',[110,93.4],{kind:'drowned',level:21,role:'A1',look:[134,92]}).actor('mole-drowned-b',[104.6,96],{kind:'drowned',level:21,role:'A1',look:[134,92]}).actor('mole-crow',[99,92.8],{kind:'crow',level:21,role:'A1',look:[134,92]}).actor('mole-human',[84,94.6],{kind:'human',level:21,role:'A1',look:[110,94]}).actor('mole-shade',[56,91],{kind:'shade',level:21,role:'A1',look:[90,94]});
k.actor('quay-human',[44,57.6],{kind:'human',level:21,role:'B1',look:[26,70]}).actor('quay-human-b',[60,58],{kind:'human',level:22,role:'B1',look:[30,64]}).actor('quay-hound',[51,59],{kind:'hound',level:21,role:'B1',look:[28,68]}).actor('quay-ghost',[90,57],{kind:'ghost',level:21,role:'B1',look:[60,58]}).actor('quay-crow',[80,57.6],{kind:'crow',level:21,role:'B1',look:[60,58]});
k.actor('yard-guard',[67,41.6],{kind:'human',level:23,role:'C1',look:[66,58],elite:true,name:'들린 도사공'}).actor('yard-human',[58.6,42],{kind:'human',level:21,role:'C1',look:[66,58]}).actor('yard-ghost',[75,42.6],{kind:'ghost',level:22,role:'C1',look:[66,58]}).actor('yard-shade',[91.4,34],{kind:'shade',level:22,role:'C1',look:[70,50]});
k.actor('slip-human',[123.4,50],{kind:'human',level:22,role:'X1',look:[112,54]}).actor('slip-drowned',[131.4,54],{kind:'drowned',level:22,role:'X1',look:[116,54]}).actor('slip-lantern',[121,46.4],{kind:'lantern',level:21,role:'X1',look:[112,54]});
for(const [i,[x,y,kind,l]] of [[36,58,'human',21],[40,60,'hound',21],[104,58,'drowned',22],[99,59.4,'drowned',21],[80,59,'drowned',21],[56,42,'shade',22],[88,56,'ghost',22]].entries())k.spawn('sound/'+i,[x,y],{kind,level:l,role:'S1'});
k.spawn('cove/0',[152.6,53],{kind:'drowned',level:21,role:'X2'}).spawn('cove/1',[146.6,51.6],{kind:'drowned',level:21,role:'X2'});
k.rest([157.6,96,2.2],{name:'포구 어귀',size:6});
k.walk('start','mole','mole-foot','west','quay','yard','door').walk('yard','terrace','exit').walk('yard','lane','brow').walk('quay-east','slip').walk('west','exit').walk('terrace','trace-shrine','trace-plot','lane').walk('brow','trace-head','slip').walk('mole-mid','trace-pools').walk('west','trace-beach').walk('exit','trace-perch').walk('lane','trace-play').walk('trace-plot','trace-bower').walk('terrace','trace-grave').walk('trace-pools','trace-tower').walk('slip','trace-cove').walk('west','trace-salt').walk('exit','trace-mill').walk('trace-beach','trace-ring');
await k.build();
