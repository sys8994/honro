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
import {street,face} from '../landform/street.mjs';
const {smooth,fbm,lerp,nearest,curve}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const LANE=3,YARD=4.6,MID=9,TOP=13.6;
const k=chapter({stage:26,title:'지상에 남은 증언',size:[126,109.6],play:[8,14,118,106],campaign:{behaviors:{
  'shop-picks':wait(14,'hunt','shop'),'shop-picks-b':wait(14,'hunt','shop'),'shop-human':wait(13,'hunt','shop'),
  'grave-lamp':wait(13,'hunt','grave'),'grave-mourner':wait(13,'hunt','grave'),'grave-ghost':wait(15,'hunt','grave'),'grave-shade':wait(15,'hunt','grave'),
  'gate-human':keep('rear',10),'gate-lantern':keep('rear',11)}}});

k.mass([[0,-6,3],[40,-6,3],[84,-6,3],[126,-6,3],[0,3,7],[40,3,8],[84,3,8],[126,3,6],[0,18,13],[40,16,14.6],[66,18,TOP],[96,18,13],[126,20,10],[0,40,10.4],[36,40,10.6],[62,40,MID+1],[92,42,8.6],[126,44,6],[0,62,6],[36,62,5.6],[64,62,YARD],[96,62,4.8],[126,64,7],[120,54,7.4],[121,72,5.4],[122,86,4],[0,86,3.4],[60,86,LANE],[126,86,3.6],[0,116,2],[126,116,2.4]]);
k.grain({relief:.8,swell:.7,rib:.35,bed:0});
const lane=[[10,87.4,3],[19.6,86.8,LANE],[27,84.4,3.3],[33,84.6,3.4],[40,87.2,LANE],[48.6,89.2,2.8],[55,86.4,3.2],[62,84.2,3.7],[70,84.8,4],[77,87,3.7],[83,89,3.2],[91,88.6,LANE],[98,86,LANE],[104,86,LANE]];
// What the hill put in the way: one back in the bend of the lane, one over the brook.
k.dome({at:[51.8,80.4],r:[4.8,3.6],yaw:18,rise:3,sheets:3,lift:1.1,seed:3}).dome({at:[70.6,94],r:[7,4],yaw:-10,rise:2.7,sheets:3,lift:1.2,seed:11})
  .dome({at:[97.6,57],r:[5.6,3.5],yaw:12,rise:2.9,sheets:3,lift:1.1,seed:5});
// Shovelled snow: a bank along either side of the lane, broken where somebody goes in.
k.form((x,y,z,c)=>{if(y<76||y>97||x<8||x>106)return z;const q=nearest(curve(lane,1.2),x,y).d;const mid=smooth(x,57,61)*(1-smooth(x,74,78));return z+(.75+.25*mid)*smooth(q,2-.3*mid,3.1)*(1-smooth(q,3.4,5.4))*smooth(fbm(x*.17,y*.17,2,31),.42-.2*mid,.62-.16*mid);});
k.shelf('shop-yard',[62,69,YARD],{shape:[{line:[[52,69,7],[74,68,7.4]]}],lip:1.8,exact:true}).shelf('west-yard',[30,71,4],{shape:[{line:[[24,71,5.6],[36,71,5.6]]}],lip:2});
k.shelf('graves-low',[58,43.6,MID],{shape:[{line:[[44,44,6],[72,42.6,6.6]]},{line:[[45,38,5.4],[71,37,5.4]]}],lip:2.4}).shelf('graves-top',[62,24,TOP],{shape:[{line:[[52,24.4,6.6],[74,23.4,6.6]]},[57,14,6]],lip:3}).shelf('rear',[106,58,5],{r:6,lip:3});
// The brook: down the east side, past the mill, and west behind the lots.
k.beck('brook',[[123,58.4,5.2,1.0],[119.4,63,5.2,1.1],[118.4,65.6,3.4,1.6,3,.7],[116.4,72.6,3.4,1.4,2.4],[116,74.8,1.9,1.6,3],[111,93,1.9,1.6],[104,98.6,1.9,1.7],
  [96,100.2,1.35,1.8,3.2,.24],[88,101,1.35,2.2,3,.24],[80,99.2,1.35,1.4,2.6,.24],[71,97.9,1.35,1,1.8,.3],[63,99.3,1.35,1.5,2.6,.24],[54,101.5,1.35,1.9,3.2,.24],[46.6,101.3,1.35,1.5,2.6,.24],
  [42,100.8,.9,2,3,.3],[37,99.9,.9,2.3,3,.3],[31,99.3,.9,2.9,2.6,.3],[24,99.5,.9,2,3,.3],[17,100.9,.9,2,3,.3],[8,100.3,.9,2.4,3.4,.3],[3.4,101.2,.6,2.2],[0,102,.6,2.2]],{depth:.5});
k.shelf('potter-lot',[25.6,73,4],{half:[5.6,6],lip:1.8}).shelf('wash',[31,96.4,1.5],{half:[4.2,1.3],lip:1.8}).shelf('bank-east',[84,96.6,2.0],{half:[5,1.5],lip:1.8}).shelf('kiln-yard',[21,62,6.2],{half:[6.4,5.2],lip:2.6}).shelf('nameless',[21,37,10.4],{shape:[{line:[[17,38,5],[25,36,5]]}],lip:3}).shelf('jaesil',[93,36,8.8],{half:[8.4,7],lip:2.8}).shelf('mill',[109.4,73,3.9],{r:4.6,lip:2});
k.trail('lane-way',lane.slice(0,10).concat([[80.6,88.4,3.3],[84,88.9,3.15]]),{half:1.9,shoulder:1.6,paved:true}).trail('lane-east',[[92.8,88.4,3.15],...lane.slice(12)],{half:1.9,shoulder:1.6,paved:true}).bridge('gutter',[84.6,88.9,3.15],[92.2,88.5,3.15],{style:'seop',width:3}).bridge('gully-foot',[83.8,66.6,4.8],[90.8,64.6,4.85],{style:'seop'}).trail('up-shop',[[62,84,3.7],[59.6,79.6,4.2],[62,75,YARD]],{half:2,shoulder:1.2});
k.trail('hill-way',[[54,64,YARD],[50.6,58.6,6.4],[48.4,51.4,8.7],[47,46,MID]],{half:2,shoulder:1.6}).trail('hill-top',[[70,41,MID],[78,36,10.6],[78,30,12.4],[72,25.6,TOP]],{half:1.9,shoulder:1.6});
k.trail('to-rear',[[78,68,YARD],[83.4,66.7,4.8]],{half:1.9,shoulder:1.2}).trail('to-rear-b',[[91.2,64.5,4.85],[95.6,62.8,4.8],[100.4,61.2,5],[106,58,5]],{half:1.8,shoulder:1.4}).trail('lane-rear',[[102.4,85.4,LANE],[108,76,3.8],[108,66,4.8],[106,60,5]],{half:2,shoulder:1.6}).trail('ridge-rear',[[76,42,MID],[88,45.4,9.2],[94.6,46.2,9.1],[100,50.6,7],[104,56,5]],{half:1.7,shoulder:1.6}).trail('exit-way',[[106,58,5],[112,52,5.4],[115,47,5.8]],{half:2,shoulder:1.4});
// The gully: off the shoulder of the grave hill, over the scar, under the lane, into the brook.
k.beck('gully',[[88.8,48.8,8.7,.8,2.2],[87.4,54.1,8.7,.8,1.6],[87.2,55.3,4.4,1.6,2,.36],[87.8,60,4.4,1.2,1.8,.36],[86.8,71,4.4,1.1,1.6,.36],[87,72.6,3.35,1.1,1.6,.36],[88.4,81.8,3.35,1.1,1.6,.36],[88.6,83.4,2.1,1.1,1.5,.36],[88.8,97.6,2.1,1.1,1.6,.36],[88.8,100.4,1.7,1.2,1.6,.36]],{depth:.36,flow:.12});
k.shelf('head-rim',[92.2,50.6,9.5],{shape:[{line:[[92.2,48.4,1.2],[91.8,52.6,1.2]]}],lip:1.8}).shelf('head-rim-w',[85.3,51.8,9.1],{shape:[{line:[[85.6,50.4,.8],[85,53.8,.9]]}],lip:1.2}).shelf('spring',[85.2,58.4,5.05],{half:[1.3,1.5],lip:1.4}).trail('spring-way',[[84.6,66,4.75],[83.6,62,4.95],[85.2,58.6,5.05]],{half:1.1,shoulder:1}).trail('fall-head',[[73.6,58.2,5.4],[78.6,56.8,6.5],[81.8,52.6,8],[85,48.6,9.2],[86,45,8.9]],{half:1.2,shoulder:1.2}).trail('behind-shop',[[69.6,70,YARD],[68,66,4.7],[68.4,59.6,5],[73.6,58.2,5.4]],{half:1.2,shoulder:1});
k.shelf('south-top',[70.6,93,5.1],{r:2.5,lip:1.6});
k.trail('rock-way',[[56.4,83.2,3.6],[54.6,80.6,4.7],[51.6,79.6,5.8]],{half:1.1,shoulder:.6}).trail('south-rock',[[73.6,87.4,3.8],[71.4,90.6,4.6],[70.6,93.6,5.2]],{half:1.1,shoulder:.8});
// Beyond the brook: four wet plots under snow, and the one house that still has smoke.
k.shelf('last-house',[117,92.6,3.3],{half:[2.8,3],lip:1.6});
k.trail('dyke-way',[[82,102.7,2],[88,104.4,2.3],[93.6,103.2,2.6],[99,102.4,2.8],[103,99.6,2.9]],{half:1.1,shoulder:1.1}).trail('dyke-east',[[103,100,2.9],[108,100.2,2.95],[112.6,101.6,3],[113,106.4,2.7]],{half:.9,shoulder:.8}).trail('dyke-north',[[112.6,101.4,3],[112.6,97.6,3.1],[114.6,94.6,3.3],[116.6,94,3.3]],{half:.9,shoulder:.8});
const plots=[[[[90,105],[95.4,104.4],[100.6,103.4],[102,105],[101.8,110],[89,110]],2.1],[[[103,101],[108,101.4],[111.8,102.6],[112.2,106.4],[109,109],[103,109]],2.2],[[[113.8,98.6],[118.8,97],[122,98],[122,102.2],[118,102],[113.9,101.2]],2.55],[[[115,102.6],[118,103],[121.8,102.8],[122.4,107.4],[116,108]],1.9]];
const inPlot=(x,y,p)=>{let d=99,c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[j],[e,f]=p[i],t=Math.max(0,Math.min(1,((x-a)*(e-a)+(y-b)*(f-b))/((e-a)**2+(f-b)**2)));d=Math.min(d,Math.hypot(a+(e-a)*t-x,b+(f-b)*t-y));if((f>y)!==(b>y)&&x<(a-e)*(y-f)/(b-f)+e)c=!c;}return c?d:-d;};
// A plot lies level inside its own dyke, and each a step above or below the next.
k.touch((x,y,z,q)=>{if(x<86||y<94||q.wet<1)return z;for(const [p,floor] of plots){const d=inPlot(x,y,p)+(fbm(x*.3,y*.3,2,17)-.5)*.5;if(d>0)return lerp(floor+.62,floor,smooth(d,.5,1.25));if(d>-1.5)z=Math.max(z,lerp(floor+.62,z,smooth(-d,.35,1.5)));}return z;});
// South of the brook the old fields go down by a broken step, with stubble under it.
const step=x=>105.3+3.2*Math.exp(-(((x-56.8)/6.6)**4))+.9*Math.sin(x*.15+1)+1.6*(fbm(x*.09,1,2,3)-.5);
k.touch((x,y,z,q)=>{if(x<36||x>90||y<103||q.wet<1.4)return z;const e=smooth(x,36,41)*(1-smooth(x,84,90));return z+e*(.3*smooth(y,step(x)-1.6,step(x)-.3)*(q.way>.2)-1.35*smooth(y,step(x),step(x)+1));});
// The sill of the fall must not run on across the hillside to the west as a dam.
k.touch((x,y,z)=>x>70&&x<84.4&&y>49.6&&y<56.4?z-Math.max(0,z-6.5-(56.8-y)*.33-(x-78.6)*.03)*(1-smooth(x,83.4,84.4)):z);
// Two shoulders of the scar the fall is let in between.
k.touch((x,y,z,q)=>{if(q.wet<.2&&y<54.6)return z;let h=z;for(const [a,b,rx,ry,t] of [[84.7,55.3,1.7,1.5,8.9],[89.9,55.5,1.9,1.9,9],[92,57,1.5,1.2,7],[85.3,53.4,1.1,1.5,8.95]]){const d=Math.hypot((x-a)/rx,(y-b)/ry)+(fbm(x*.6,y*.6,2,8)-.5)*.3;h=Math.max(h,lerp(t,z,smooth(d,.62,1.08)));}return h;});
k.trail('ice-in',[[12.6,88.6,LANE],[10.8,92.4,2.6],[11,96,1.5],[12.4,98.4,1.1]],{half:1.2,shoulder:1.2}).trail('ice-out',[[104,87,LANE],[105,92,2.5],[104.4,96.4,2.2]],{half:1.1,shoulder:1.2});
// Ways nobody is told about.
k.trail('to-wash',[[26,87,LANE],[24.2,90.4,2.7],[24.4,94.4,2.0],[28,96.2,1.5]],{half:1.3,shoulder:1.2,paved:true}).trail('bank-way',[[33,96.4,1.35],[41,95.8,1.6],[46.6,95,2.2],[47.6,90.6,2.9]],{half:1.1,shoulder:1.2});
k.trail('far-bank',[[33.6,103,1.3],[36.4,104.6,2.0],[48,105,2.3],[60,104.2,2.2],[69,102.2,2.0],[75,102.8,2.1],[80,101.4,1.5],[82,97,2.0]],{half:1.1,shoulder:1.4}).trail('bank-lane',[[84.2,95.6,2.1],[83.6,92,2.75],[83,89.2,3.2]],{half:1.2,shoulder:1.2});
k.trail('kiln-way',[[24,87,LANE],[24.4,80.6,3.7],[30.4,77,4],[30.6,70.6,4],[30.6,65.4,4.1],[29.8,61.4,5.3],[26.6,58.6,6.3]],{half:1.4,shoulder:1.4}).trail('pine-way',[[26.6,58,6.4],[23.6,53,7.2],[17.4,49.6,8.4],[14.6,45.4,9.4],[18,40.6,10.3]],{half:1.2,shoulder:1.6}).trail('pine-hill',[[25,36,10.4],[32,32.6,11.6],[40,27.6,13],[47,25,TOP]],{half:1.2,shoulder:1.6});
k.trail('hut-way',[[17.4,35,10.4],[13.6,28,11.6],[17,21.6,12.6]],{half:1.1,shoulder:1.4}).trail('hut-ridge',[[21,20,12.8],[30,18.6,13.2],[40,21,13.5],[46,23,TOP]],{half:1.1,shoulder:1.6});
k.trail('jaesil-way',[[80,40.6,8.9],[86,38.6,8.8]],{half:1.5,shoulder:1.2}).trail('jaesil-out',[[100.6,38,8.7],[106,41.6,7.4],[111,46,6]],{half:1.3,shoulder:1.6}).trail('jaesil-top',[[88,31,9.2],[84,26,11.6],[77,23.6,TOP]],{half:1.2,shoulder:1.6});
k.trail('mill-way',[[106.4,73,3.9],[109,74,3.9]],{half:1.3,shoulder:1.2}).trail('alley-east',[[83.2,88.4,3.2],[83.8,80,3.8],[83.4,72,4.6],[84.4,66.4,4.7]],{half:1.2,shoulder:1});
// Iron went in behind the forge and came out among the pines.
k.trail('hole-in',[[47.6,66,YARD],[45,60.4,4.9]],{half:1.4,shoulder:1.2}).tunnel('iron-hole',[[44.4,58.6,5],[40,54,5.4],[35.4,50,6.2],[31.6,45.6,7.6]],{half:1.8,height:3.6,thick:1.8,skirt:1.6,cell:1.1}).trail('hole-out',[[31,44.6,7.8],[28.4,41,9.4],[25,38,10.4]],{half:1.5,shoulder:1.4});
const thaw=[[54,67.4,5],[24,61.6,5],[95.6,79.6,3],[17.6,21.6,3.6],[85.4,58.6,2.4],[116,94,3],[46.8,62.4,2.4],[52,73.6,2.4],[93.4,38,3.6]];
const yards=[[24,72,8,7],[38,74,6,6],[82,72,7,5],[96,74,6,5],[21,62,6,5],[93,36,8,6]];
const onDyke=(x,y)=>x>88&&y>95&&plots.some(([p])=>Math.abs(inPlot(x,y,p)-.1)<.75);
k.paint((x,y,q,m)=>onDyke(x,y)&&q.wet>1||x>40&&x<86&&y>104&&Math.abs(y-step(x)-.5)<.8?'dirt':Math.abs(x-88)<6&&Math.abs(y-55)<2.6&&q.wet>.6?'rock':k.bare(x,y)>.45&&fbm(x*.14,y*.14,1,6)>.36?'rock':q.slope>32?m:q.wet<.5?'rock':thaw.some(([a,b,w])=>Math.hypot(x-a,y-b)<w*(.7+.6*fbm(x*.25,y*.25,1,4)))?'dirt':yards.some(([a,b,w,h])=>Math.hypot((x-a)/w,(y-b)/h)<1)&&fbm(x*.1,y*.1,2,9)>.36?'dirt':y>62&&y<92&&x>16&&x<104?(q.way<1.1?'path':fbm(x*.08,y*.08,2,5)>.34?'grass':'dirt'):q.way<1.4?'path':'grass');

// Heights in whole centimetres: nobody sees the rest, and the map is lighter for it.
k.touch((x,y,z)=>{if(x>26&&x<50&&y>40&&y<64)return z;const n=x<5||x>121||y<11?25:100;return Math.round(z*n)/n;});

// The street. South side low walls; north side what is left of nine workshops.
const north=[['burnt-a','act3-burnt-house',[24.6,71.6],[30,100]],['burnt-b','act3-burnt-house-b',[40.4,68.8],[34,100]],['burnt-c','act3-burnt-house',[78.4,76.6],[93,100]],['burnt-d','act3-burnt-house-b',[96.6,76],[91,100]]];
for(const [id,a,at,face] of north)k.prop(id,a,at,{face});
k.prop('workshop','act3-workshop',[62,65],{face:[62,86]}).prop('shop-store','act3-slate-shed',[72.4,64.2],{yaw:10}).prop('shop-shed','act3-board-shed',[79.8,63],{yaw:-9}).prop('west-house','act3-straw-house-old',[13.4,76.4],{face:[20,96]}).prop('east-house','act3-shop',[98.2,93.6],{face:[90,84]});
// South side: sheds and low walls, each turned to its own piece of the bend; what lies behind them looks at the water.
k.prop('tannery','act3-board-shed',[41.4,93],{yaw:-24,part:'ice'}).prop('south-lean','act3-lean-to',[59.4,90.6],{yaw:148}).prop('south-tree','act2-cloud-pine',[78.6,93],{scale:.8,yaw:60});
wallrun(k,'south-a',[[31,89.2],[34,90.4],[36.8,90.4]],{kind:'low'});wallrun(k,'south-b',[[52.4,92.8],[57,90.8],[63,88.6]],{kind:'low',gaps:[[59.6,89.8,3.6]]});
wallrun(k,'start-s',[[4.6,91.4],[9,90.8]],{kind:'mud'});wallrun(k,'start-t',[[14,90.4],[17,91]],{kind:'mud',assets:['act3-mud-wall-fallen']});
wallrun(k,'rock-wall',[[64.2,80.4],[69.6,79.4],[73.4,80.1]],{kind:'yard'});
k.prop('forge','act3-forge',[53.4,66.6],{face:[56,80]}).prop('mould','act3-bell-mould',[52,73.4],{yaw:20}).prop('anvil','act2-anvil',[56.4,70.6],{yaw:30}).prop('knobs','act3-tag-rack',[70.6,69],{face:[68,80]}).prop('chest','act3-desk',[79.4,68.6],{face:[78,80]}).prop('goods','act3-goods-b',[69,73.6],{yaw:30}).prop('goods-b','act3-goods-a',[65,81.9],{yaw:-10}).prop('cart','act3-fallen-cart',[76,72.4],{yaw:35}).prop('well','act2-well',[44.6,90.6]);
k.prop('lamp-lane','act3-paper-lamp',[18,83.6]).prop('lamp-shop','act3-paper-lamp',[78,80.4]).prop('lamp-rear','act2-lantern-post',[109.6,61.6]).prop('lamp-grave','act2-lantern-post',[45,48.6]);


// Nine workshops burnt, and the street that lived off them did not: the men who drew the wire, mixed the dye and carried
// the coal lodged over the shops, two and three floors up, and behind them in huts wherever the slope would take a floor.
const {town,climb,lamps,stand}=street(k);
town('q-laneN-a','act3-two-front',[12.55,83.61,3.03],face(2));town('q-laneN-b','act3-low-row',[31.65,81.14,3.85],face(-7));town('q-laneN-c','act3-three-corner',[38.3,82.3,3.42],face(-22));
town('q-laneN-e','act3-two-round',[77.85,83.53,3.68],face(-21));town('q-laneS-a','act3-low-hut',[28.53,87.73,3.33],face(-174));
town('q-laneS-b','act3-low-hut',[65.55,87.64,3.85],face(175));town('q-laneS-c','act3-low-hut',[68.93,88.09,3.98],face(170));town('q-laneS-d','act3-low-hut',[75.38,90.04,3.72],face(160));
town('q-east2N-a','act3-two-front',[93.83,84.20,3.13],face(24));town('q-east2N-b','act3-low-hut',[99.01,82.92,3.03],face(5));town('q-east2S-a','act3-low-hut',[95.55,90.45,3.15],face(-152));
town('q-east2S-b','act3-low-hut',[101.31,89.00,3.00],face(179));town('q-millW-c','act3-low-hut',[104.35,76.76,3.71],face(64));town('q-millW-e','act3-low-hut',[105.12,67.42,4.57],face(98));
town('q-millE-a','act3-three-store',[108.70,84.85,3.2],face(-124));town('q-millE-b','act3-two-board',[110.31,78.31,3.79],face(-112));town('q-millE-c','act3-low-store',[111.30,66.41,4.50],face(-82));
town('q-gateN-a','act3-two-front',[92.56,60.47,4.83],face(21));town('q-gateS-a','act3-two-front',[95.41,66.44,4.79],face(-160));town('q-shaftL-a','act3-two-round',[75.07,54.77,6.26],face(14));
town('q-shaftL-b','act3-low-hut',[78.94,51.91,7.86],face(55));town('q-gully-a','act3-low-hut',[80.95,80.88,3.89],face(88));town('q-kilnE-b','act3-low-hut',[32.89,77.26,4.01],face(-113));
town('q-kilnE-c','act3-low-store',[33.48,64.71,4.27],face(-84));town('q-kilnE-d','act3-low-hut',[31.34,59.29,5.45],face(-52));town('q-far-a','act3-low-straw',[77.78,105.14,1.84],face(-167));
town('q-far-b','act3-two-straw',[84.13,100.03,1.44],face(-111));town('q-far2-a','act3-low-straw',[98.81,105.20,2.61],face(-165));town('q-far2-b','act3-low-hut',[103.13,103.14,1.53],face(-143));
town('q-courtL-a','act3-low-row',[92.49,43.15,9.12],face(-8));town('q-courtL-d','act3-low-store',[104.09,50.84,5.54],face(-53));
climb('q-laneN-c');k.shelf('late-3',[50,86.6,3.3],{r:.7});climb('q-millE-a');climb('q-millE-b');
// Yards. A wall, a way in, and somewhere at the back a way out.
enclosure(k,'potter',[[19.2,66.4],[33,66],[33.6,73.6],[31.6,80],[25.6,81.8],[18.6,80]],{style:'drystone',open:[[24.6,81.2,2.8],[30.4,66,3.2],[33,74.6,1.5]]});
k.wall('joiner-lane',[[36,66.4],[34.8,73],[34.6,80.2],[39.4,81.5]],{style:'fieldstone',curve:false,gaps:[[6.2,8.2]]}).wall('joiner-corner',[[43,82.2],[47,80.6],[47.2,74.8],[45.8,72.6]],{style:'fieldstone',curve:false});
k.wall('dyer-back',[[92.6,69],[97.4,67.4],[103.2,68.8],[104.6,73.6],[103.2,79.4],[100.8,82.4]],{style:'drystone',curve:false});
enclosure(k,'jaesil-wall',[[86.4,29.4],[94,28],[101.2,31.2],[101.6,38],[98.4,43.6],[90,44],[85,40.4]],{style:'drystone',open:[[85.4,38.6,2.8],[101.4,38.2,2.4],[87.6,29.4,2.4]]});
k.wall('brook-wall',[[42.8,96],[50,95.6],[57,96.2],[62.6,95]],{style:'drystone'});
// The potter: his kiln climbs the slope behind, and what cracked lies where he threw it.
k.prop('kiln','land-kiln',[21.4,60.4],{yaw:-8}).prop('wasters','act2-jars',[21,77.2],{yaw:90}).prop('kiln-rick','land-wood-rick',[13.6,60.6],{yaw:84}).prop('kiln-shed','land-straw-hut',[26.4,57.2],{yaw:200}).prop('potter-jars','act2-jars',[23,79.4],{yaw:170}).prop('clay-trough','land-trough',[27.6,76.6],{yaw:20}).prop('lot-lean','act3-lean-to-b',[33,83],{yaw:14}).prop('potter-tree','land-winter-persimmon',[31.6,68.4]);
// The joiner: nothing stands but the floor and the chimney.
k.prop('floor','land-hearth-ruin',[39.6,75.8],{yaw:4}).prop('chimney','land-chimney',[44.6,73.2]).prop('joiner-logs','act2-tools',[36.05,79.17],{yaw:12}).prop('joiner-block','act2-anvil',[40.6,79.4]);
// The dyer: frames in rows, vats, a line that is still up.
for(const [i,[x,y,a]] of [[92.4,80.4,4],[99.6,80.2,-3]].entries())k.prop('frame-'+i,'act2-drying-rack',[x,y],{yaw:a});
k.prop('dye-jars','act2-jars',[101.8,72],{yaw:-60}).prop('dye-line','land-wash-line',[94.12,64.28],{yaw:14}).prop('dye-kettle','act3-brazier',[96.6,79.4]).prop('dye-well','land-trough',[101.78,78.08],{yaw:92});
// Behind the lots: where they washed, and what the water kept.
k.prop('wash-line','land-wash-line',[35.6,94.4],{yaw:-10,part:'ice'}).prop('wash-willow','act2-cliff-pine-a',[22.2,92.4],{yaw:120,scale:1.3,part:'ice'}).prop('brook-lamp','act3-paper-lamp',[28.4,91.6]).prop('far-seat','act2-set-table',[56,104.4],{yaw:6}).prop('far-tree','act3-maple-red',[60.6,105.4]).prop('far-stones','act2-tally',[53,106],{yaw:8}).prop('bank-boat','act2-old-plate',[82.4,95.8],{yaw:30}).prop('bank-sotdae','act3-sotdae-small',[36.6,104.8],{part:'ice'});
for(const [i,[x,y,s]] of [[31.2,97.7,.8],[81,99.6,.6],[80.2,101,.7]].entries())k.prop('step-'+i,'act4-step-a',[x,y],{yaw:i*50,scale:s,pad:false,part:'ice'});
// Ice: what fell stopped in the air, what ran can be walked on.
const ice=(id,kind,x,y,yaw,z,scale=1)=>k.work(id,[x,y],z,{ice:['act3-ice-'+kind]},{yaw,scale,floor:true,part:'ice',calm:.1});
k.lay(k=>k.prop('gully-fall','act3-ice-fall',[87.2,55.2],{face:[87.2,70],scale:.58,tint:0xa9b7bf,pad:false,airborne:true,floor:true,part:'ice',z:3.55}));ice('mill-jam','jam',117.2,69.4,64,3.3,.6);
// One sheet from bank to bank, open only where they broke it to wash; then what the brook pushed against its edge; then running water.
ice('brook-ice','field',23.6,100.2,180,.9);ice('brook-heap','heap',43.4,100.9,4,.98,.82);ice('brook-brash','brash',65,99,14,1.33,.62);ice('head-ice','floe',88.1,51,84,8.66,.55);
k.prop('ice-hole','act2-tally',[7.2,93],{yaw:16,part:'ice'}).prop('ice-lamp','act3-paper-lamp',[8.8,95.2],{part:'ice'}).prop('ice-pine','act2-cliff-pine-b',[5.8,95.2],{yaw:90});
k.prop('spring-jar','act2-jars',[83,59.2],{yaw:70,scale:.8}).prop('spring-lamp','act3-paper-lamp',[84.2,60.4]);
k.prop('back-jars','act2-jars',[76,60],{yaw:-14}).prop('back-tree','land-winter-persimmon',[81.6,59.6],{scale:1.1});
k.prop('rock-pine','act2-cliff-pine-a',[47.9,80.9],{yaw:60}).prop('south-pine','act2-cliff-pine-b',[69,93.4],{yaw:-30}).prop('rock-seat','act3-soban',[71.4,93.4]);
// The last house: a few plots, a stack for each, and a child's sled on the one that froze flat.
k.prop('last-roof','act3-straw-house-b',[117.4,90.6],{face:[114,100]}).prop('last-rick','land-wood-rick',[119.4,95],{yaw:78});
for(const [i,[x,y,s]] of [[110.4,104,1],[110.7,105.4,.9],[109.2,105.9,.85],[117.2,99.9,.9]].entries())k.prop('stook-'+i,'land-field-stook',[x,y],{scale:s,yaw:i*50});
k.sow('stubble',{poly:[[104.2,102.4],[110.4,103.4],[110.6,106],[104,106]]},{poly:[[115,98.8],[118.6,98.2],[118.6,101],[115,100.4]]},{poly:[[91.4,105.8],[100.4,104.4],[100.4,107],[91.4,107]]},{poly:[[40,107],[52,107.4],[66,106.8],[80,107],[80,109],[40,109]]});
ice('paddy-ice','floe',117.9,105.1,0,2.04,1.15);
// The wall of the government yard, and the small door in it that nobody shut.
wallrun(k,'court',[[103.4,44.6],[112.3,42.6]],{kind:'long'});wallrun(k,'court-e',[[117,42.4],[126,43.6]],{kind:'long'});k.prop('court-gate','act3-tall-gate',[114.6,42.4],{face:[115.4,60]});
// The mill that blew the bellows.
k.prop('mill','land-water-mill',[110.8,71.6],{yaw:0}).prop('mill-stone','land-millstone',[101.4,64.2],{yaw:30}).prop('mill-lamp','act3-paper-lamp',[107.4,72]);
// Under the hill.
k.lay(k=>k.prop('lane-rick','land-wood-rick',[55,83.9],{yaw:28,pad:false,airborne:true,floor:true,z:+(Math.min(k.ground(54,83.5),k.ground(56,84.3))-.05).toFixed(2)}));
k.prop('foot-pine','act2-cliff-pine-b',[99.4,56.2],{yaw:140,scale:1.2}).prop('hole-iron','act3-tag-rack',[41.4,53.4],{yaw:-45,scale:.8,roof:false}).prop('hole-pile','act2-old-plate',[36.8,52.6],{yaw:130,roof:false}).prop('hole-tools','act2-tools',[34,46.4],{yaw:-50,roof:false}).prop('hole-lamp','act3-brazier',[46.8,62.4]);
// In the pines: nine low mounds, no stone, and one who kept them.
for(const [i,[x,y,s]] of [[14.6,35.6,.78],[18,33.8,.72],[21.6,33,.8],[25.2,32.4,.7],[16.2,39.8,.7],[20.2,38.4,.62],[24.4,40.6,.74],[28,36.6,.66],[28.6,33,.62]].entries())k.prop('nameless-'+i,'act3-mound-low',[x,y],{scale:s,yaw:i*40});
k.prop('nameless-stone','act3-tomb-table',[21.6,36],{yaw:-6}).prop('nameless-hut','land-straw-hut',[19,18.6],{face:[19,40]}).prop('hut-rick','land-wood-rick',[23,17.6],{yaw:8}).prop('hut-fire','act3-brazier',[17.4,22.4]).prop('hut-jige','act2-offerings',[14.4,19.6],{yaw:30}).prop('hut-hives','land-hives',[27,16.4],{yaw:6}).prop('pine-cairn','act2-cairn',[12,48.6]);
// The house that looks after the graves; somebody swept its yard this evening.
k.prop('jaesil','act3-tile-house-dark',[93.4,33.4],{face:[93.4,50]}).prop('jaesil-tree','act3-plum-tree',[99,41]).prop('jaesil-jars','act2-jars',[87.4,33],{yaw:90}).prop('jaesil-chimney','land-chimney',[99.2,32]).prop('jaesil-well','act2-well',[88.4,41]).prop('jaesil-lamp','act2-lantern-post',[84.4,40.8]).prop('jaesil-table','act3-soban',[93.4,37.4]);
k.prop('lane-mould','act3-bell-mould',[70,82.5],{yaw:12}).prop('lane-rack','act2-bell-rack',[78.48,86.33],{yaw:-30}).prop('lane-pins','act2-failed-pins',[72.8,82.2],{yaw:80}).prop('lane-stele','act3-stele',[48.05,85.40],{face:[40,100]});
k.work('lane-gate',[19.6,86.8],LANE,{'lane-gate':['act3-tall-gate']},{face:[40,86.8],floor:true});
k.prop('gate-wall-n','act3-yard-wall',[19.6,82.9],{yaw:90}).prop('gate-wall-s','act3-yard-wall-b',[19.6,90.7],{yaw:90}).prop('gate-cart','act3-load-cart',[16.06,80.89],{yaw:60}).prop('gate-sotdae','act3-sotdae-b',[11.6,90.6],{yaw:-20});
// Before the graves: the walk of flat stones, one guardian on his side, what grows along the edge.
for(const [i,[x,y,s]] of [[47.4,46.4,.8],[50,44.7,.62],[52.4,45,.85],[55,43,.66]].entries())k.prop('graves-pave-'+i,'act4-step-a',[x,y],{yaw:i*67,scale:s,pad:false});
k.prop('graves-lamp-b','act2-lantern-post',[72.6,45.4]).prop('graves-pine','act2-cloud-pine',[78,47.4],{yaw:200,scale:.8}).prop('graves-pine-b','act2-cliff-pine-a',[43,49.2],{yaw:30}).prop('graves-low-a','act3-mound-low',[52.6,49],{scale:.7}).prop('graves-low-b','act3-mound-low',[66.6,47],{scale:.8}).prop('hill-rick','land-wood-rick',[73.96,51.66],{yaw:-22}).prop('hill-tree','act2-cliff-pine-b',[59,55.6],{yaw:50,scale:1.3}).prop('hill-hives','land-hives',[64,57],{yaw:10});
k.work('graves-wall',[57,17.6],TOP,{'graves-wall':['land-grave-wall']},{face:[57,60],part:'tomb'});

// The graves: each has its table, its two posts, and somebody of stone who stands.
const graves=[['a',[47,38.6,MID],1],['b',[58,37.4,MID],1],['c',[69,36.6,MID],.9],['d',[57,18.6,TOP],1.15],['e',[69,18,TOP],1.05]];
for(const [n,[x,y],s] of graves)(n==='d'?k.work('mound-'+n,[x,y],TOP+.04,{['mound-'+n]:['act3-mound']},{scale:s,part:'tomb'}):k.prop('mound-'+n,'act3-mound',[x,y],{scale:s})).prop('table-'+n,'act3-tomb-table',[x,y+3],{face:[x,y+20]});
for(const [i,[x,y]] of [[41.6,38.4],[63.6,36.8],[74.4,37.6]].entries())k.prop('low-'+i,'act3-mound-low',[x,y]);
for(const [i,[x,y,f]] of [[52.6,42.6,1],[63.6,42,-1],[42.4,43.4,1],[74.4,40,-1],[51.6,23.4,1],[62.8,24.6,1],[64.6,22.6,-1],[75.4,21.8,-1]].entries())k.prop('man-'+i,'act3-stone-man',[x,y],{face:[x+f*8,y+7]});
for(const [i,[x,y]] of [[54.4,40.8],[61.4,40.6],[52.8,21.6],[73.6,20.6]].entries())k.prop('post-'+i,'act3-tomb-post',[x,y]);
k.prop('stele','act3-stele-scratched',[49.4,28],{face:[54,44]}).prop('hill-table','act3-soban',[60.4,27.6]);
// Over the hill, the town: hundreds of roofs, some lamps.
for(const [i,[x,y,z,yaw,q]] of [[10,-13,5.6,8,'c'],[42,-16,5,-10,'a'],[74,-13.4,5.2,7,'b'],[107,-16,5.8,-12,'d'],[59,-42,3.4,14,'c'],[90,-41,3.4,188,'a'],[142,32,4.8,82,'b'],[142,64,4,100,'c']].entries())k.work('city-'+i,[x,y],z,{part:['act3-quarter-'+q]},{yaw,part:'city'});

k.scatter({id:'pine-dark',of:{pine_a:36,pine_b:30,'act1-birch':10,'act1-birch-b':8,'act1-fir':8,'act1-fir-b':8},step:2.9,scale:[.9,1.4],slope:[0,46],way:[1.5,60],limit:68,density:(x,y)=>x<33&&y<56&&y>13&&Math.hypot((x-21)/9.5,(y-36)/5.6)>1&&!(x>12&&x<27&&y>15&&y<31)?.86:0});
k.scatter({id:'slope-stone',of:{'act2-pond-stone-a':1,'act2-pond-stone-b':2,'act2-cliff-pine-b':1},step:4,scale:[.7,1.2],slope:[4,44],way:[1.4,60],limit:40,density:(x,y,a)=>y>46&&y<63&&x>44&&x<102?.42:0});
k.scatter({id:'yard-stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':2},step:3.2,scale:[.5,1.1],way:[1.2,60],limit:14,density:(x,y,a)=>a.wet<2.6?.55:0});
k.scatter({id:'pine',of:{pine_a:36,pine_b:30,'act1-birch':10,'act1-birch-b':8,'act1-fir':8,'act1-fir-b':8},step:3.6,scale:[.9,1.5],slope:[0,46],way:[4.4,60],limit:88,density:(x,y)=>y<56&&y>14&&(x>33&&x<38||x>103)&&Math.hypot(x-117,y-17)>5?.85:0});
k.brush({density:.45,where:(x,y)=>y<60&&y>14});

k.anchors({'trace-spring':[84.9,58.8],'trace-ice':[11.2,95.4],'trace-last':[115.4,94.6],wash:[31,95.8],under:[84,96.6],kiln:[18,66],nameless:[21.4,37],hut:[18.4,21],jaesil:[93,39.4],mill:[108.6,75],hole:[42,57],'trace-kiln':[25.4,64.4],'trace-floor':[39.6,79],'trace-wash':[32,96.2],'trace-nameless':[21.6,37.4],'trace-hut':[19,21],'trace-hole':[38.6,53.2],'trace-jaesil':[93.4,38.6],'trace-mill':[107.8,73.6],'trace-dye':[94.6,80.4],'trace-far':[56,103.2],start:[13,86.6],lane:[40,87],shop:[62,72.6],beam:[65.6,70.8],chest:[78.4,70.6],hill:[56,45],graves:[60,43.6],ward:[58,44.4],'ward-b':[55.6,44.8],top:[63,27.6],lookout:[66.4,26.4],rear:[106,59],exit:[114,48.6],out:'exit',forge:[55.4,69],hide:[74.6,24.4],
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
