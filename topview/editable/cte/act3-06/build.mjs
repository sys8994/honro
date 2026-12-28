// 26장 · 지상에 남은 증언. A street of workshops that burnt, a hill of graves behind
// it with stone men on watch, and beyond the hill the town asleep under first snow.
// Every workshop has its yard, its wall and its back way. A brook runs behind the
// south lots; iron went under the hill by a hole of its own; and in the pines to the
// west lie those the workshops buried without a name. The lane goes round the rock
// the hill put in its way. Water comes off the scar, freezes as it falls, and cuts the
// east lots from the west ones; the brook is shut under ice, and people walk on it.
import {chapter,form} from '../act2-kit/kit.mjs';
import {enclosure} from '../landform/places.mjs';
import {wallrun} from '../landform/town.mjs';
const {smooth,fbm,lerp,nearest,curve}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const LANE=3,YARD=4.6,MID=9,TOP=13.6;
const k=chapter({stage:26,title:'지상에 남은 증언',size:[126,116],play:[8,14,118,106],campaign:{behaviors:{
  'shop-picks':wait(14,'hunt','shop'),'shop-picks-b':wait(14,'hunt','shop'),'shop-human':wait(13,'hunt','shop'),
  'grave-lamp':wait(13,'hunt','grave'),'grave-mourner':wait(13,'hunt','grave'),'grave-ghost':wait(15,'hunt','grave'),'grave-shade':wait(15,'hunt','grave'),
  'gate-human':keep('rear',10),'gate-lantern':keep('rear',11)}}});

k.mass([[0,-6,3],[40,-6,3],[84,-6,3],[126,-6,3],[0,3,7],[40,3,8],[84,3,8],[126,3,6],[0,18,13],[40,16,14.6],[66,18,TOP],[96,18,13],[126,20,10],[0,40,10.4],[36,40,10.6],[62,40,MID+1],[92,42,8.6],[126,44,6],[0,62,6],[36,62,5.6],[64,62,YARD],[96,62,4.8],[126,64,7],[120,54,7.4],[121,72,5.4],[122,86,4],[0,86,3.4],[60,86,LANE],[126,86,3.6],[0,116,2],[126,116,2.4]]);
k.grain({relief:1.6,swell:1,rib:.7,bed:.4});
const lane=[[10,87.4,3],[19.6,86.8,LANE],[27,84.4,3.3],[33,84.6,3.4],[40,87.2,LANE],[48.6,89.2,2.8],[55,86.4,3.2],[62,83.8,3.7],[70,83.4,4],[77,86.6,3.7],[83,89,3.2],[91,88.6,LANE],[98,86,LANE],[104,86,LANE]];
k.erode({where:(x,y)=>smooth(x,50,58)*(1-smooth(x,96,102))*smooth(y,46,50)*(1-smooth(y,59,63))*.9,deep:2.4,force:1.5,spread:.9,least:4});
// What the hill put in the way: one back in the bend of the lane, one over the brook, one where the last way goes out.
k.dome({at:[51.8,80.4],r:[4.8,3.6],yaw:18,rise:3,sheets:3,lift:1.1,seed:3}).dome({at:[70.6,94],r:[7,4],yaw:-10,rise:2.7,sheets:3,lift:1.2,seed:11}).dome({at:[124,53],r:[6,8],yaw:20,rise:4.2,sheets:4,lift:1.4,seed:19});
// Shovelled snow: a bank along either side of the lane, broken where somebody goes in.
k.form((x,y,z,c)=>{if(y<76||y>97||x<8||x>106)return z;const q=nearest(curve(lane,1.2),x,y).d;return z+.75*smooth(q,2,3)*(1-smooth(q,3.4,5.4))*smooth(fbm(x*.17,y*.17,2,31),.42,.62);});
k.shelf('shop-yard',[62,69,YARD],{shape:[{line:[[52,69,7],[74,68,7.4]]}],lip:1.8,exact:true}).shelf('west-yard',[30,71,4],{shape:[{line:[[24,71,5.6],[36,71,5.6]]}],lip:2});
k.shelf('graves-low',[58,43.6,MID],{shape:[{line:[[44,44,6],[72,42.6,6.6]]},{line:[[45,38,5.4],[71,37,5.4]]}],lip:2.4}).shelf('graves-top',[62,24,TOP],{shape:[{line:[[52,24.4,6.6],[74,23.4,6.6]]},[57,14,6]],lip:3}).shelf('rear',[106,58,5],{r:6,lip:3});
// The brook: down the east side, past the mill, and west behind the lots.
k.beck('brook',[[124,57,5.2,1.0],[119.4,63,5.2,1.1],[118.4,65.6,3.4,1.6,3,.7],[116.4,72.6,3.4,1.4,2.4],[116,74.8,2.2,1.6,3],[113.4,84,2.2,1.5],[111,93,2.2,1.6],[104,99,1.9,1.7],[92,100.6,1.5,1.7,3.6,.38],[74,99.4,1.5,1.9,3.6,.38],[68,99.6,1.2,2.0,3.6,.38],[46,100.4,1.2,2.1,3.6,.38],[42,100.2,.9,2.0,3.6,.38],[20,99,.9,2.2,3.6],[7,100.6,.9,2.2],[3.4,101.2,.6,2.2],[0,102,.6,2.2]],{depth:.5});
k.shelf('potter-lot',[25.6,73,4],{half:[5.6,6],lip:1.8}).shelf('wash',[31,96.4,1.5],{half:[4.2,1.3],lip:1.8}).shelf('bank-east',[84,96.6,2.0],{half:[5,1.5],lip:1.8}).shelf('kiln-yard',[21,62,6.2],{half:[6.4,5.2],lip:2.6}).shelf('nameless',[21,37,10.4],{shape:[{line:[[17,38,5],[25,36,5]]}],lip:3}).shelf('jaesil',[93,36,8.8],{half:[8.4,7],lip:2.8}).shelf('mill',[109.4,73,3.9],{r:4.6,lip:2});
k.trail('lane-way',lane.slice(0,10).concat([[80.6,88.4,3.3],[85,88.9,3.15]]),{half:1.9,shoulder:1.6,paved:true}).trail('lane-east',[[91.4,88.5,3.15],...lane.slice(12)],{half:1.9,shoulder:1.6,paved:true}).bridge('gutter',[85.6,88.8,3.15],[91.2,88.5,3.15],{style:'granite'}).bridge('gully-foot',[84.6,66.4,4.8],[90,64.8,4.85],{style:'seop'}).trail('up-shop',[[62,84,3.7],[59.6,79.6,4.2],[62,75,YARD]],{half:2,shoulder:1.2});
k.trail('hill-way',[[54,64,YARD],[46,59,6],[42,52,7.8],[46,46,MID]],{half:2,shoulder:1.6}).trail('hill-top',[[70,41,MID],[78,36,10.6],[78,30,12.4],[72,25.6,TOP]],{half:1.9,shoulder:1.6});
k.trail('to-rear',[[78,68,YARD],[84.4,66.5,4.8]],{half:1.9,shoulder:1.2}).trail('to-rear-b',[[90.2,64.7,4.85],[98,60,5],[106,58,5]],{half:2.1,shoulder:1.4}).trail('lane-rear',[[102.4,85.4,LANE],[108,76,3.8],[108,66,4.8],[106,60,5]],{half:2,shoulder:1.6}).trail('ridge-rear',[[76,42,MID],[88,45.4,8.8],[98,52,6.2],[104,56,5]],{half:1.7,shoulder:1.6}).trail('exit-way',[[106,58,5],[112,52,5.4],[115,47,5.8]],{half:2,shoulder:1.4});
// The gully: off the shoulder of the grave hill, over the scar, under the lane, into the brook.
k.beck('gully',[[88.8,48.8,9,.7,2.2],[87.6,53.4,8.7,.8,2],[87.2,55.4,4.55,1.7,2.4,.36],[87.8,60,4.55,1.2,1.8,.36],[87.4,63,4.1,1.1,1.6,.36],[86.8,71,4.1,1.1,1.6,.36],[87,72.6,3.4,1.1,1.6,.36],[88.4,82,3.4,1.1,1.6,.36],[88.6,83.6,2.35,1.1,1.5,.36],[88.4,90.8,2.35,1.1,1.5,.36],[88.6,92.4,1.75,1.1,1.8,.36],[88.8,100.4,1.7,1.2,1.6,.36]],{depth:.36,flow:.12});
k.shelf('spring',[85.2,58.4,5.05],{half:[1.3,1.5],lip:1.4}).trail('spring-way',[[84.6,66,4.75],[83.6,62,4.95],[85.2,58.6,5.05]],{half:1.1,shoulder:1}).trail('fall-head',[[73.6,60.4,5.1],[78.6,57.6,6.3],[81.8,52.6,8],[85,48.6,9.2],[86,45,8.9]],{half:1.2,shoulder:1.2}).trail('behind-shop',[[69.6,70,YARD],[68,66,4.7],[68.4,60.8,5],[73.6,60.4,5.1]],{half:1.2,shoulder:1});
k.shelf('south-top',[70.6,93,5.1],{r:2.5,lip:1.6});
k.trail('rock-way',[[56.4,83.2,3.6],[54.6,80.6,4.7],[51.6,79.6,5.8]],{half:1.1,shoulder:.6}).trail('south-rock',[[73.6,87.4,3.8],[71.4,90.6,4.6],[70.6,93.6,5.2]],{half:1.1,shoulder:.8});
// Beyond the brook: four wet plots under snow, and the one house that still has smoke.
k.shelf('paddy-a',[107,98.6,2.35],{shape:[{line:[[104.4,103,2.4],[110,103.4,2.4]]}],lip:1}).shelf('paddy-b',[116,97.4,2.7],{shape:[{line:[[115.8,98,1.8],[116.2,100,2]]}],lip:1}).shelf('paddy-c',[117,105,2.15],{shape:[{line:[[115.6,105.4,1.8],[120,105,2.2]]}],lip:1}).shelf('last-house',[117,92.6,3.3],{half:[2.8,3],lip:1.6});
k.trail('dyke-way',[[82,102.7,2],[88,104.4,2.3],[93.6,103.2,2.6],[99,102.4,2.8],[103,99.6,2.9]],{half:1.1,shoulder:1.1}).trail('dyke-east',[[103,100,2.9],[108,100.2,2.95],[112.6,101.6,3],[113,106.4,2.7]],{half:.9,shoulder:.8}).trail('dyke-north',[[112.6,101.4,3],[112.6,97.6,3.1],[114.6,94.6,3.3],[116.6,94,3.3]],{half:.9,shoulder:.8});
k.trail('ice-in',[[12.6,88.6,LANE],[10.8,92.4,2.6],[11,96,1.5],[12.4,98.4,1.1]],{half:1.2,shoulder:1.2}).trail('ice-out',[[104,87,LANE],[105,92,2.5],[104.4,96.4,2.2]],{half:1.1,shoulder:1.2});
// Ways nobody is told about.
k.trail('to-wash',[[26,87,LANE],[24.2,90.4,2.7],[24.4,94.4,2.0],[28,96.2,1.5]],{half:1.3,shoulder:1.2,paved:true}).trail('bank-way',[[33,96.4,1.35],[41,95.8,1.6],[46.6,95,2.2],[47.6,90.6,2.9]],{half:1.1,shoulder:1.2});
k.trail('far-bank',[[33,96.6,1.35],[34,100.2,1.05],[36,104.4,2.0],[48,105,2.3],[62,104.6,2.2],[76,104.4,2.3],[80,100.6,1.55],[82,97,2.0]],{half:1.1,shoulder:1.4}).trail('bank-lane',[[84.6,95.6,2.1],[85,92,2.75],[84.4,89.2,3.2]],{half:1.2,shoulder:1.2});
k.trail('kiln-way',[[24,87,LANE],[24.4,80.6,3.7],[30.6,77,4.1],[31,70,4.8],[28.8,64.4,5.7],[27,60.6,6.2]],{half:1.4,shoulder:1.4}).trail('pine-way',[[26.6,58,6.4],[23.6,53,7.2],[17.4,49.6,8.4],[14.6,45.4,9.4],[18,40.6,10.3]],{half:1.2,shoulder:1.6}).trail('pine-hill',[[25,36,10.4],[32,32.6,11.6],[40,27.6,13],[47,25,TOP]],{half:1.2,shoulder:1.6});
k.trail('hut-way',[[17.4,35,10.4],[13.6,28,11.6],[17,21.6,12.6]],{half:1.1,shoulder:1.4}).trail('hut-ridge',[[21,20,12.8],[30,18.6,13.2],[40,21,13.5],[46,23,TOP]],{half:1.1,shoulder:1.6});
k.trail('jaesil-way',[[80,40.6,8.9],[86,38.6,8.8]],{half:1.5,shoulder:1.2}).trail('jaesil-out',[[100.6,38,8.7],[106,41.6,7.4],[111,46,6]],{half:1.3,shoulder:1.6}).trail('jaesil-top',[[88,31,9.2],[84,26,11.6],[77,23.6,TOP]],{half:1.2,shoulder:1.6});
k.trail('mill-way',[[106.4,73,3.9],[109,74,3.9]],{half:1.3,shoulder:1.2}).trail('alley-east',[[85.4,87.6,3.1],[84.6,80,3.8],[83.4,72,4.6],[84.4,66.4,4.7]],{half:1.2,shoulder:1});
// Iron went in behind the forge and came out among the pines.
k.trail('hole-in',[[47.6,66,YARD],[45,60.4,4.9]],{half:1.4,shoulder:1.2}).tunnel('iron-hole',[[44.4,58.6,5],[40,54,5.4],[35.4,50,6.2],[31.6,45.6,7.6]],{half:1.8,height:3.6,thick:1.8,skirt:2.2}).trail('hole-out',[[31,44.6,7.8],[28.4,41,9.4],[25,38,10.4]],{half:1.5,shoulder:1.4});
k.cliffs('scar',{levels:[7.2,10.4],min:1.6,steep:34,bold:.8,joint:2.6,talus:1.2,where:(x,y)=>y>44&&y<66&&x>26&&x<88});
const thaw=[[54,67.4,5],[24,61.6,5],[95.6,79.6,3],[17.6,21.6,3.6],[85.4,58.6,2.4],[116,94,3],[46.8,62.4,2.4],[52,73.6,2.4],[93.4,38,3.6]];
const yards=[[24,72,8,7],[38,74,6,6],[82,72,7,5],[96,74,6,5],[21,62,6,5],[93,36,8,6]];
k.paint((x,y,q,m)=>k.bare(x,y)>.45&&fbm(x*.3,y*.3,2,6)>.42?'rock':q.slope>32?m:q.wet<.5?'rock':thaw.some(([a,b,w])=>Math.hypot(x-a,y-b)<w*(.65+.7*fbm(x*.4,y*.4,2,4)))?'dirt':yards.some(([a,b,w,h])=>Math.hypot((x-a)/w,(y-b)/h)<1)&&fbm(x*.16,y*.16,3,9)>.40?'dirt':y>62&&y<92&&x>16&&x<104?(q.way<1.1?'path':fbm(x*.11,y*.11,3,5)>.36?'grass':'dirt'):q.way<1.4?'path':'grass');

// The street. South side low walls; north side what is left of nine workshops.
const north=[['burnt-a','act3-burnt-house',[24.6,71.6],[30,100]],['burnt-b','act3-burnt-house-b',[40.4,68.8],[34,100]],['burnt-c','act3-burnt-house',[78.4,76.6],[93,100]],['burnt-d','act3-burnt-house-b',[96.4,75.2],[84,96]]];
for(const [id,a,at,face] of north)k.prop(id,a,at,{face});
k.prop('workshop','act3-workshop',[62,65],{face:[62,86]}).prop('shop-store','act3-slate-shed',[72.2,63.2],{yaw:14}).prop('shop-shed','act3-board-shed',[79.8,63],{yaw:-9}).prop('west-house','act3-straw-house-old',[13.4,76.4],{face:[20,96]}).prop('east-house','act3-shop',[97.6,92.8],{face:[90,84]});
// South side: sheds and low walls, each turned to its own piece of the bend; what lies behind them looks at the water.
k.prop('tannery','act3-board-shed',[41.4,93],{yaw:-24}).prop('south-lean','act3-lean-to',[59.4,90.6],{yaw:148}).prop('south-tree','land-winter-persimmon',[80.6,92.4],{scale:1.1});
wallrun(k,'south-a',[[31,89.2],[34,90.4],[36.8,90.4]],{kind:'low'});wallrun(k,'south-b',[[52.4,92.8],[57,90.8],[63,88.6]],{kind:'low',gaps:[[59.6,89.8,3.6]]});wallrun(k,'south-c',[[75.8,92.8],[74.6,95.8]],{kind:'mud'});
wallrun(k,'start-s',[[4.6,91.4],[9,90.8]],{kind:'mud'});wallrun(k,'start-t',[[14,90.4],[17,91]],{kind:'mud',assets:['act3-mud-wall-fallen']});
wallrun(k,'rock-wall',[[63.6,79.4],[68.8,78.8],[72.6,80.2]],{kind:'yard'});
k.prop('forge','act3-forge',[53.4,66.6],{face:[56,80]}).prop('mould','act3-bell-mould',[52,73.4],{yaw:20}).prop('anvil','act2-anvil',[56.4,70.6],{yaw:30}).prop('knobs','act3-tag-rack',[70.6,69],{face:[68,80]}).prop('chest','act3-desk',[79.4,68.6],{face:[78,80]}).prop('goods','act3-goods-b',[69,73.6],{yaw:30}).prop('goods-b','act3-goods-a',[67.2,81.2],{yaw:-10}).prop('cart','act3-fallen-cart',[93.8,84.9],{yaw:60}).prop('well','act2-well',[44.6,90.6]);
k.prop('lamp-lane','act3-paper-lamp',[18,83.6]).prop('lamp-shop','act3-paper-lamp',[67.6,77.4]).prop('lamp-rear','act2-lantern-post',[109.6,61.6]).prop('lamp-grave','act2-lantern-post',[48,49.4]);

// Yards. A wall, a way in, and somewhere at the back a way out.
enclosure(k,'potter',[[19.2,66.4],[33,66],[33.6,73.6],[31.6,80],[25.6,81.8],[18.6,80]],{style:'drystone',open:[[24.6,81.2,2.8],[29.4,66,3],[33,74.6,1.5]]});
enclosure(k,'joiner',[[35.6,67],[40.6,64.4],[46.4,65.6],[47,72],[44.8,79.6],[39.6,82],[35,79]],{style:'fieldstone',open:[[41,81.8,2.6],[35.3,73.4,1.8],[46.8,68.6,2.6]]});
enclosure(k,'dyer',[[90.4,71.4],[96,68.6],[103.4,69.6],[104.6,76],[102,82.4],[95.6,83],[91.4,79.6]],{style:'drystone',open:[[97.6,82.9,2.6],[90.8,75.6,1.8]]});
enclosure(k,'jaesil-wall',[[86.4,29.4],[94,28],[101.2,31.2],[101.6,38],[98.4,43.6],[90,44],[85,40.4]],{style:'drystone',open:[[85.4,38.6,2.8],[101.4,38.2,2.4],[87.6,29.4,2.4]]});
k.wall('brook-wall',[[42.8,96],[50,95.6],[57,96.2],[62.6,95]],{style:'drystone'}).wall('kiln-wall',[[27.8,58.6],[28.4,64],[26,67.4]],{style:'fieldstone'});
// The potter: his kiln climbs the slope behind, and what cracked lies where he threw it.
k.prop('kiln','land-kiln',[21.4,60.4],{yaw:-8}).prop('wasters','act2-jars',[21,77.2],{yaw:90}).prop('kiln-rick','land-wood-rick',[13.6,60.6],{yaw:84}).prop('kiln-shed','land-straw-hut',[26.4,57.2],{yaw:200}).prop('potter-jars','act2-jars',[23,79.4],{yaw:170}).prop('clay-trough','land-trough',[27.6,76.6],{yaw:20}).prop('potter-tree','land-winter-persimmon',[31.6,68.4]);
// The joiner: nothing stands but the floor and the chimney.
k.prop('floor','land-hearth-ruin',[39.6,75.8],{yaw:4}).prop('chimney','land-chimney',[45,73.4]).prop('joiner-logs','act2-tools',[36.6,80],{yaw:12}).prop('joiner-block','act2-anvil',[40.6,79.4]);
// The dyer: frames in rows, vats, a line that is still up.
for(const [i,[x,y,a]] of [[92.4,80.4,4],[99.6,80.2,-3]].entries())k.prop('frame-'+i,'act2-drying-rack',[x,y],{yaw:a});
k.prop('dye-jars','act2-jars',[101.8,72],{yaw:-60}).prop('dye-line','land-wash-line',[97,66.4],{yaw:4}).prop('dye-kettle','act3-brazier',[95.6,79.6]).prop('dye-well','land-trough',[102.4,77],{yaw:92});
// Behind the lots: where they washed, and what the water kept.
k.prop('wash-line','land-wash-line',[35.6,94.4],{yaw:-10}).prop('wash-willow','land-winter-persimmon',[22.6,92],{scale:1.15}).prop('brook-lamp','act3-paper-lamp',[27.4,93]).prop('far-seat','act2-set-table',[56,104.4],{yaw:6}).prop('far-tree','act3-maple-red',[60.6,105.4]).prop('far-stones','act2-tally',[52,105.4],{yaw:8}).prop('bank-boat','act2-old-plate',[82.4,95.8],{yaw:30}).prop('bank-stack','land-wood-rick',[78,96],{yaw:4}).prop('bank-sotdae','act3-sotdae-small',[36.6,104.8]);
for(const [i,[x,y,s]] of [[32.0,98.9,.8],[32.8,100.8,.8],[33.6,102.8,.8],[82.4,98.9,.8],[81.6,100.8,.8],[80.8,102.7,.8]].entries())k.prop('step-'+i,'act4-step-a',[x,y],{yaw:i*50,scale:s,pad:false});
// Ice: what fell stopped in the air, what ran can be walked on.
const ice=(id,kind,x,y,yaw,z,scale=1)=>k.work(id,[x,y],z,{ice:['act3-ice-'+kind]},{yaw,scale,floor:true,part:'ice',calm:.1});
k.lay(k=>k.prop('gully-fall','act3-ice-fall',[87.2,55.8],{face:[87.2,70],scale:.56,pad:false,airborne:true,z:+(k.ground(87.2,55.8)+.02).toFixed(2)}));ice('mill-jam','jam',117.2,69.4,64,3.3,.6);
for(const [i,[x,y,yaw,z,kind='sheet',scale=1]] of [[10.4,100.3,4,.80],[17.6,99.2,-7,.84],[25,99.4,8,.80],[30.6,99.2,-40,.85,'sheet-b',.8],[39.4,100.2,12,.82,'sheet',.9],[57.4,100.2,-8,1.14],[65,99.8,9,1.18],[90.4,100.8,-12,1.44,'sheet',.9]].entries())ice('ice-'+i,kind,x,y,yaw,z,scale);
k.prop('ice-hole','act2-tally',[14.8,95.4],{yaw:16}).prop('ice-lamp','act3-paper-lamp',[9.8,97.4]).prop('ice-pine','act2-cliff-pine-b',[7.4,97.4],{yaw:90});
k.prop('spring-stone','act2-pond-stone-c',[84.2,57.2],{yaw:30}).prop('spring-jar','act2-jars',[83,59.2],{yaw:70,scale:.8}).prop('spring-lamp','act3-paper-lamp',[84.2,60.4]);
k.prop('back-jars','act2-jars',[75.8,59],{yaw:-14}).prop('back-tree','land-winter-persimmon',[81.6,59.6],{scale:1.1});
k.prop('rock-pine','act2-cliff-pine-a',[48,81.6],{yaw:60}).prop('south-pine','act2-cliff-pine-b',[69,93.4],{yaw:-30}).prop('rock-seat','act3-soban',[71.4,93.8]);
// The last house: a few plots, a stack for each, and a child's sled on the one that froze flat.
k.prop('last-roof','act3-straw-house-b',[117.4,90.6],{face:[114,100]}).prop('last-rick','land-wood-rick',[119.4,95],{yaw:78}).prop('last-tree','land-winter-persimmon',[100.6,105],{scale:1.2});
for(const [i,[x,y,s]] of [[106.2,104.2,1],[110.2,103,.9],[117,98.4,1],[114.6,99.6,.85]].entries())k.prop('stook-'+i,'land-field-stook',[x,y],{scale:s,yaw:i*50});
k.sow('stubble',{poly:[[102.6,101],[111.8,101.6],[111.6,105.6],[102.4,105.4]]},{poly:[[113.8,96.6],[118.6,96.6],[118.6,101.6],[114,101.2]]});
ice('paddy-ice','sheet',116.8,105.2,8,2.12,.8);
// The wall of the government yard, and the small door in it that nobody shut.
wallrun(k,'court',[[103.4,44.6],[112.3,42.6]],{kind:'long'});wallrun(k,'court-e',[[117,42.4],[126,43.6]],{kind:'long'});k.prop('court-gate','act3-tall-gate',[114.6,42.4],{face:[115.4,60]});
// The mill that blew the bellows.
k.prop('mill','land-water-mill',[110.8,71.6],{yaw:0}).prop('mill-stone','land-millstone',[104.4,65],{yaw:30}).prop('mill-lamp','act3-paper-lamp',[107.4,72]);
// Under the hill.
k.prop('hole-iron','act3-tag-rack',[41.4,53.4],{yaw:-45,scale:.8,roof:false}).prop('hole-pile','act2-old-plate',[36.8,52.6],{yaw:130,roof:false}).prop('hole-tools','act2-tools',[34,46.4],{yaw:-50,roof:false}).prop('hole-lamp','act3-brazier',[46.8,62.4]);
// In the pines: nine low mounds, no stone, and one who kept them.
for(const [i,[x,y,s]] of [[14.6,35.6,.78],[18,33.8,.72],[21.6,33,.8],[25.2,32.4,.7],[16.2,39.8,.7],[20.2,38.4,.62],[24.4,40.6,.74],[28,36.6,.66],[28.6,33,.62]].entries())k.prop('nameless-'+i,'act3-mound-low',[x,y],{scale:s,yaw:i*40});
k.prop('nameless-stone','act3-tomb-table',[21.6,36],{yaw:-6}).prop('nameless-hut','land-straw-hut',[19,18.6],{face:[19,40]}).prop('hut-rick','land-wood-rick',[23,17.6],{yaw:8}).prop('hut-fire','act3-brazier',[17.4,22.4]).prop('hut-jige','act2-offerings',[14.4,19.6],{yaw:30}).prop('hut-hives','land-hives',[27,16.4],{yaw:6}).prop('pine-cairn','act2-cairn',[12,48.6]);
// The house that looks after the graves; somebody swept its yard this evening.
k.prop('jaesil','act3-tile-house-dark',[93.4,33.4],{face:[93.4,50]}).prop('jaesil-tree','act3-plum-tree',[99,41]).prop('jaesil-jars','act2-jars',[87.4,33],{yaw:90}).prop('jaesil-chimney','land-chimney',[99.2,32]).prop('jaesil-well','act2-well',[88.4,41]).prop('jaesil-lamp','act2-lantern-post',[84.4,40.8]).prop('jaesil-table','act3-soban',[93.4,37.4]);
k.prop('lane-mould','act3-bell-mould',[74.4,82.6],{yaw:12}).prop('lane-rack','act2-bell-rack',[80.4,85.2],{yaw:-30}).prop('lane-pins','act2-failed-pins',[66,86.4],{yaw:40}).prop('lane-stele','act3-stele',[46.8,85.4],{face:[40,100]});
k.work('lane-gate',[19.6,86.8],LANE,{'lane-gate':['act3-tall-gate']},{face:[40,86.8],floor:true});
k.prop('gate-wall-n','act3-yard-wall',[19.6,82.9],{yaw:90}).prop('gate-wall-s','act3-yard-wall-b',[19.6,90.7],{yaw:90}).prop('gate-cart','act3-load-cart',[13.4,81.6],{yaw:60}).prop('gate-sotdae','act3-sotdae-b',[11.6,90.6],{yaw:-20});
// Before the graves: the walk of flat stones, one guardian on his side, what grows along the edge.
for(const [i,[x,y]] of [[48,46.4],[54,43.8]].entries())k.prop('graves-pave-'+i,'act3-paving',[x,y],{yaw:i?0:24,pad:false});
k.prop('graves-lamp-b','act2-lantern-post',[72.6,45.4]).prop('graves-pine','act2-cloud-pine',[78,47.4],{yaw:200,scale:.8}).prop('graves-pine-b','act2-cliff-pine-a',[43,49.2],{yaw:30}).prop('graves-low-a','act3-mound-low',[52.6,49],{scale:.7}).prop('graves-low-b','act3-mound-low',[66.6,47],{scale:.8}).prop('hill-rick','land-wood-rick',[71.4,57.4],{yaw:-12}).prop('hill-tree','land-winter-persimmon',[59,55.6],{scale:1.2}).prop('hill-hives','land-hives',[64,57],{yaw:10});
k.work('graves-wall',[57,17.6],TOP,{'graves-wall':['land-grave-wall']},{face:[57,60],part:'tomb'});

// The graves: each has its table, its two posts, and somebody of stone who stands.
const graves=[['a',[47,38.6,MID],1],['b',[58,37.4,MID],1],['c',[69,36.6,MID],.9],['d',[57,18.6,TOP],1.15],['e',[69,18,TOP],1.05]];
for(const [n,[x,y],s] of graves)(n==='d'?k.work('mound-'+n,[x,y],TOP+.04,{['mound-'+n]:['act3-mound']},{scale:s,part:'tomb'}):k.prop('mound-'+n,'act3-mound',[x,y],{scale:s})).prop('table-'+n,'act3-tomb-table',[x,y+3],{face:[x,y+20]});
for(const [i,[x,y]] of [[41.6,38.4],[63.6,36.8],[74.4,37.6]].entries())k.prop('low-'+i,'act3-mound-low',[x,y]);
for(const [i,[x,y,f]] of [[52.6,42.6,1],[63.6,42,-1],[42.4,43.4,1],[74.4,40,-1],[51.6,23.4,1],[62.8,24.6,1],[64.6,22.6,-1],[75.4,21.8,-1]].entries())k.prop('man-'+i,'act3-stone-man',[x,y],{face:[x+f*8,y+7]});
for(const [i,[x,y]] of [[54.4,40.8],[61.4,40.6],[52.8,21.6],[73.6,20.6]].entries())k.prop('post-'+i,'act3-tomb-post',[x,y]);
k.prop('stele','act3-stele-scratched',[49.4,28],{face:[54,44]}).prop('hill-table','act3-soban',[60.4,27.6]);
// Over the hill, the town: hundreds of roofs, some lamps.
for(const [i,[x,y,z,yaw,q]] of [[6,-12,5.6,12,'c'],[39,-17,5,-9,'a'],[72,-13,5.2,7,'b'],[106,-17,5.8,-14,'d'],[58,-43,3.4,16,'c'],[144,34,4.8,78,'b'],[142,68,4,104,'c']].entries())k.work('city-'+i,[x,y],z,{part:['act3-quarter-'+q]},{yaw,part:'city'});

k.scatter({id:'pine-dark',of:{pine_a:55,pine_b:45},step:2.9,scale:[.9,1.4],slope:[0,46],way:[1.5,60],limit:70,density:(x,y)=>x<33&&y<56&&y>13&&Math.hypot((x-21)/9.5,(y-36)/5.6)>1&&!(x>12&&x<27&&y>15&&y<31)?.86:0});
k.scatter({id:'slope-stone',of:{'act2-pond-stone-a':1,'act2-pond-stone-b':2,'act2-cliff-pine-b':1},step:4,scale:[.7,1.2],slope:[4,44],way:[1.4,60],limit:40,density:(x,y,a)=>y>46&&y<63&&x>44&&x<102?.42:0});
k.scatter({id:'yard-stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':2},step:3.2,scale:[.5,1.1],way:[1.2,60],limit:60,density:(x,y,a)=>a.wet<2.6?.55:0});
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:3.6,scale:[.9,1.5],slope:[0,46],way:[4.4,60],limit:52,density:(x,y)=>y<56&&y>14&&(x>33&&x<38||x>103)?.62:0});
k.brush({density:.6,where:(x,y)=>y<60&&y>14});

k.anchors({'trace-spring':[84.8,59.6],'trace-ice':[11.2,95.4],'trace-last':[115.4,94.6],wash:[31,95.8],under:[84,96.6],kiln:[18,66],nameless:[21.4,37],hut:[18.4,21],jaesil:[93,39.4],mill:[108.6,75],hole:[42,57],'trace-kiln':[25.4,64.4],'trace-floor':[39.6,79],'trace-wash':[32,96.2],'trace-nameless':[21.6,37.4],'trace-hut':[19,21],'trace-hole':[38.6,53.2],'trace-jaesil':[93.4,38.6],'trace-mill':[107.8,73.6],'trace-dye':[94.6,80.4],'trace-far':[56,103.2],start:[13,86.6],lane:[40,87],shop:[62,72.6],beam:[65.6,70.8],chest:[78.4,70.6],hill:[56,45],graves:[60,43.6],ward:[58,44.4],'ward-b':[55.6,44.8],top:[63,27.6],lookout:[66.4,26.4],rear:[106,59],exit:[114,48.6],out:'exit',forge:[55.4,69],hide:[74.6,24.4],
  'trace-forge':[54.6,69.4],'trace-knobs':[70.4,71],'trace-stele':[50.6,30],'trace-table':[59.4,29]});
k.actor('townsman-1',[61.6,70.4],{role:'NPC',look:[62,80]}).actor('towngirl-1',[74.4,23.2],{role:'NPC',look:[70,30]});
k.actor('shop-spirit',[63,71.4],{kind:'ghost',level:16,role:'A2',look:[62,82]}).actor('shop-picks',[56,72.6],{kind:'picks',level:16,role:'A2',look:[60,84]}).actor('shop-picks-b',[68,71.6],{kind:'picks',level:16,role:'A2',look:[62,84]}).actor('shop-human',[73.6,74],{kind:'human',level:16,role:'A2',look:[62,84]});
k.actor('lane-ghost',[36,86.6],{kind:'ghost',level:16,role:'A1',look:[14,87]}).actor('lane-human',[42.6,88.2],{kind:'human',level:16,role:'A1',look:[14,87]}).actor('lane-lantern',[50.6,86],{kind:'lantern',level:16,role:'A1',look:[14,87]});
k.actor('grave-lamp',[55.6,45.6],{kind:'stoneLantern',level:16,role:'B1',look:[44,54]}).actor('grave-mourner',[63.4,44.6],{kind:'mourner',level:16,role:'B1',look:[46,52]}).actor('grave-ghost',[57.4,27.4],{kind:'ghost',level:16,role:'B2',look:[74,32]}).actor('grave-shade',[68.4,28],{kind:'shade',level:16,role:'B2',look:[78,34]});
k.actor('gate-human',[104.4,60.6],{kind:'human',level:16,role:'C1',look:[90,66]}).actor('gate-lantern',[107.6,56],{kind:'lantern',level:16,role:'C1',look:[94,62]});
k.spawn('late/0',[103,86],{kind:'ghost',level:16,role:'S1'}).spawn('late/1',[92,66.6],{kind:'human',level:16,role:'S1'}).spawn('late/2',[82.4,87.2],{kind:'shade',level:16,role:'S1'}).spawn('late/3',[50,86.6],{kind:'ghost',level:16,role:'S1'});
k.rest([3.4,88,3],{practice:false,name:'공방 골목 어귀',size:6});
k.walk('start','trace-kiln','kiln','nameless','hut','graves').walk('forge','trace-hole','nameless').walk('lane','trace-wash','trace-far','under','lane').walk('graves','trace-jaesil','exit').walk('rear','trace-mill').walk('lane','trace-floor').walk('lane','trace-dye').walk('start','lane','shop','chest','rear','exit').walk('shop','hill','top').walk('graves','rear').walk('start','rear').walk('lane','trace-spring').walk('start','trace-ice','trace-wash').walk('trace-far','trace-last','lane').walk('shop','graves');
await k.build();
