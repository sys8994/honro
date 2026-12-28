// 31장 · 강 끝의 갈대. The river lets go of its banks and the sea takes them twice a day.
// Creeks wind and fork through the mud. What stands between them is reed, taller than a man, and the ways are
// trodden down between its walls: one sees nothing, and then all at once a pool, a hut on posts, a boat with a roof.
// Three backs of old granite come up out of it like whales. People who were here before the river had a name put
// their dead on them, and from up there the ways can be read. Far out on the last cape something stands upright.
import {chapter,form} from '../act2-kit/kit.mjs';
import {wallrun} from '../landform/town.mjs';
const {smooth,lerp,fbm,ridged,nearest,curve}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:31,title:'강 끝의 갈대',size:[172,140],play:[8,14,164,130],campaign:{behaviors:{
  'dike-hound':wait(15,'hunt','dike'),'dike-hound-b':wait(14,'hunt','dike'),'reed-drowned':wait(11,'hunt','isle'),'reed-drowned-b':wait(11,'hunt','isle'),'isle-crow':wait(18,'hunt','isle'),
  'bank-human':keep('bank',16),'bank-human-b':keep('bank',16),'bank-drowned':wait(12,'hunt','bank'),'bank-shade':keep('bank',15),'stage-ghost':keep('landing',13),'stage-drowned':keep('landing',12),'salt-drowned':wait(9),'salt-crow':wait(12)}}});

k.sea({levels:{low:-.5,full:.42},open:[-140,82]});
k.mass([[0,0,-4],[60,0,-4.2],[172,0,-3.2],[0,30,-3],[52,30,-2.6],[104,26,-2.2],[132,24,-.9],[150,22,-.2],[172,22,1.4],[0,56,-1.6],[40,58,-.2],[80,56,.3],[120,52,.6],[146,56,4.4],[172,56,6.4],[0,84,.2],[30,92,1.1],[70,92,1.15],[110,90,1.5],[152,84,6],[172,88,9.6],[0,112,.7],[36,116,1.15],[74,114,1.2],[104,116,1.3],[126,114,.9],[150,112,6.4],[172,112,11.6],[0,140,1.3],[50,140,1.7],[104,140,2.2],[134,134,2.4],[156,134,8],[172,140,13]]);
k.grain({relief:1.1,swell:1.1,rib:.4,bed:.2});
// Old high ground: the gate hill, the reed isle, the dike, the landing, the salt spit, the sotdae knoll, a grave hummock, a willow spring.
k.shelf('gate',[142,86,5.2],{r:5.4,lip:7}).shelf('isle',[91,67,1.4],{shape:[{line:[[83,69,3.6],[91,66.6,5.2],[100,68.6,3.8]]}],lip:5});
k.shelf('bank',[50,66,3.6],{shape:[{line:[[56,84,2.4],[52,74,3],[49,62,2.8]]}],lip:4}).shelf('landing',[33,55,1.35],{shape:[{line:[[28,56,3.6],[37,57,4.2]]}],lip:4.5,exact:true});
k.shelf('salt',[113,36.6,1.6],{shape:[{line:[[104,38,3.4],[112,37,5.8],[121,35.6,4.4]]}],lip:5}).shelf('knoll',[20,79,4.9],{r:3.4,lip:4});
k.shelf('grave',[73,30,2.1],{r:3.8,lip:4}).shelf('spring',[104,108,2.2],{r:4.2,lip:4}).shelf('blind',[30,107,1.9],{r:3.3,lip:3}).shelf('mill',[131.6,98.4,3.4],{r:4.2,lip:4}).shelf('west',[10.6,99,1.7],{r:3,lip:3});
// New ground under old work: a boat somebody roofed, the cutters' yard, a farm with no field left, a hollow the wind has dug in the dune.
k.shelf('hull',[50.4,101.6,1.7],{shape:[{line:[[48,102.8,3],[54,97,3.4],[55.4,101.6,3]]}],lip:3}).shelf('cut',[97,124.6,1.35],{shape:[{line:[[91.6,125,3.8],[101.6,124,4.6]]}],lip:3}).shelf('farm',[147.6,120.6,4.4],{shape:[{line:[[144,120.6,3.8],[151,119.8,4.6],[146,116.4,3]]}],lip:4});
k.shelf('blow',[147,39.6,1],{shape:[{line:[[143.4,37.4,2.6],[149.6,41,3.4]]}],lip:6,free:true});

k.trail('road',[[162,95,8.8],[152,90,6.8],[142,86.4,5.2],[133,82.6,3.3],[128.2,82.8,1.9],[124.6,81.4,.34],[122.6,80.2,.10],[119.6,78.4,1.2],[113,75.6,1.6],[104,71.6,1.45],[94,69,1.4]],{half:1.6,paved:true});
k.trail('ford',[[82,69.6,1.35],[74,71.4,.24],[67,72.6,.16],[60,73.4,1.5],[55.6,73.6,3.3]],{half:2.2,shoulder:2});
k.trail('plank-way',[[90,73,1.4],[86,82,.9],[78,88.4,1.5]],{half:1.2,shoulder:1.2}).trail('plank-out',[[63,89.4,1.6],[57.6,86,2.9],[54.4,81,3.6]],{half:1.3,shoulder:1.4});
k.trail('down',[[50,68,3.6],[46,65.6,2.9],[42,62.6,2.1],[38,58.4,1.35]],{half:2,shoulder:1.4,paved:true}).trail('to-knoll',[[50.6,79,3.6],[47.6,81.6,2.6],[44.6,83.2,1.7],[43.9,83.35,1.7]],{half:1.6,shoulder:1.6}).trail('to-knoll-b',[[37.8,84.6,1.66],[35.4,85.1,1.66],[31.4,84.8,2],[25,82.6,3.8],[21,80,4.9]],{half:1.5,shoulder:1.8});
k.trail('salt-way',[[101,65.4,1.4],[106,57,.3],[109,49,.24],[110,42,1.5]],{half:1.7,shoulder:2.2});
// Ways nobody is told about. Where they run through the stand they are worn a knee deeper than the roots.
const low={half:.85,shoulder:.7};
k.trail('grave-way',[[104,40,1.5],[96,36,.5],[88,31.4,.12],[80,30.4,.5],[75,30,1.9]],{half:1.4,shoulder:2.2});                       // a bar the tide leaves
k.trail('weir-way',[[87,62,1.2],[84.6,55,.3],[80,47,.14],[78,39,.2],[75,33,1.7]],{half:1.2,shoulder:2});                             // over the flats, past the stake weir
k.trail('spring-way',[[118.6,78.6,1.4],[116.6,85,.8],[113,90.4,.12],[109,97,.75],[104.4,104,2]],low);                                    // through the reeds to the willow
k.trail('mill-way',[[133,83,3.6],[133.4,90,3.6],[132,96,3.4]],{half:1.2,shoulder:1.6}).trail('mill-race',[[131,98.6,3.4],[127,100.5,3.4]],{half:1.1,shoulder:2.4});
k.trail('dyke',[[121.4,104.8,3.2],[115.6,109.4,3.1],[112.4,115,2.9],[111,117.6,1.9],[110.2,121,.3],[110.4,124.6,1.9],[111,127.6,3],[114.6,133,3.2],[121,136,3.4]],{half:.95,shoulder:2.7}); // the sea wall, and where it went
k.trail('dyke-spring',[[115.6,109.4,3.1],[111.6,108.4,2.2],[107.4,108.4,2.2]],{half:1.1,shoulder:1.4}).trail('field-in',[[118.8,107,3.1],[121.6,109.4,1.9],[126,110.6,.9]],{half:1,shoulder:1.2});
k.trail('field',[[126,110.6,.9],[130,115,.85],[134.6,119.4,1],[139,120.4,2],[143,120.8,4]],{half:.9,shoulder:1.2}).trail('field-gap',[[130,115,.85],[122,118,.8],[115.6,120.4,.5],[110.2,121,.3]],{half:.9,shoulder:1.2});
k.shelf('brow',[156.4,101.4,10.2],{r:2.4,lip:3}).shelf('cap',[72,112.2,4.5],{shape:[{line:[[69,110.8,2.5],[74,112.2,1.5]]}],lip:2.6}).shelf('cap-b',[28.6,118.8,3.9],{shape:[{line:[[27,117.8,2.3],[30,119.4,1.6]]}],lip:2.4});
k.trail('farm-up',[[150.6,117,4.5],[152.6,111,6.4],[154.6,105.4,8.8],[156,101,10.2]],{half:1,shoulder:1.6}).trail('brow-road',[[155,99.4,10],[152.6,95,8],[151,91,6.7]],{half:1,shoulder:1.6});
k.trail('hide-in',[[35.6,85.6,1.62],[35.4,90.6,.7],[33.4,96.6,.62],[31,102,.8],[30,105,1.9]],low).trail('west-way',[[27.6,107.4,1.8],[23,104.6,.7],[17.6,103.4,.65],[13,100.4,1.7]],low).trail('west-knoll',[[10.8,96,1.7],[12.4,90,1.6],[14.6,85,3],[18,81,4.8]],{half:1,shoulder:1.4});
k.trail('hull-in',[[60.6,91.4,1.7],[58,94.6,.72],[59,98,.62],[55.6,100,1.6]],low).trail('hull-hide',[[46,103.6,1.6],[42,102.4,.12],[38.4,105,.62],[33,106.8,1.8]],low).trail('hull-pool',[[50,104.6,1.6],[52.6,107.8,.62],[50.6,110.4,.6],[52.1,113,.60]],low);
k.trail('pool-rock',[[52,112.6,.58],[56.2,113.4,.24],[59.6,115.4,.24],[61.6,114.8,.6],[64,114,1.5],[67.6,113.4,3.6],[72,112.4,4.5]],low).trail('pool-whale',[[52,112.6,.58],[48.4,113.6,.24],[45.8,117,.2],[45.4,121,.24],[42.4,123.4,.6],[38,122.6,.95],[34,121,2.6],[29.6,119.4,3.9]],low).trail('whale-hide',[[29.6,119.4,3.9],[28.4,114.6,2.2],[29.4,110,1.8]],{half:.9,shoulder:1.2});
k.trail('rock-back',[[72,112.4,4.5],[74.4,107.4,3.4],[77,102.6,1.1],[80.4,99,.62],[84,94,.7],[81,89.6,1.4]],low).trail('rock-hut',[[72,112.4,4.5],[76.4,114.8,3.4],[79.9,116,1.63]],{half:.9,shoulder:1.2});
k.trail('back-way',[[100,107.6,2.2],[97,110,.85],[95.6,111.6,1.3]],low).trail('cut-spring',[[100,120.6,1.3],[102.6,115.6,.7],[104.4,111.6,2.1]],low).trail('cut-gap',[[105,123,1.3],[108,121.6,.4],[110.2,121,.3]],low);
k.trail('shore-west',[[9.6,102,1.6],[9.4,110,.9],[13,118,.75],[19.4,121.6,1.1],[23,121.4,2.3],[26.4,119.8,3.8]],{half:1,shoulder:1.4});
// Past the gate, the sand: up behind the dune, down into the hollow, out on the beach, and by the beach to the salt fires.
k.trail('dune-way',[[143,81.6,5.2],[147,75,5.6],[152.4,69.6,5.7],[154.2,63.6,5.5],[150.6,58.6,4.9],[147.2,55,4.6],[148.8,50,3.9],[149.2,45.8,2.3],[147,40.6,1]],{half:.75,shoulder:1.2});
k.trail('beach-way',[[143,37,1],[136.6,34.6,.8],[130,36.6,.75],[125.4,36.4,1.5]],{half:1.5,shoulder:2}).trail('pine-rock',[[141,34.6,1.1],[141.4,29.6,.35],[141.4,25.6,1.6],[141.6,22,3.5]],{half:1,shoulder:1.6});

// Two of the family that kept the gate lie above it, inside an arm of turf, facing the way everybody comes and the water behind.
k.shelf('kin',[156.6,79,7.2],{shape:[{line:[[154,79.8,2.6],[158.6,78,4.2]]}],lip:4}).trail('kin-way',[[146.4,84.4,5.4],[150.4,82.6,6.2],[154,80,7.2]],{half:.7,shoulder:1.4});
k.form((x,y,z)=>{const a=Math.atan2(y-78.4,x-157.6),d=Math.hypot(x-157.6,(y-78.4)*1.08),w=smooth(2.45-Math.abs(a+.25),0,.7);return z+1.5*w*(1-smooth(Math.abs(d-6.4)+(fbm(x*.4,y*.4,2,63)-.5)*.6,.5,2.2));});
// The backs of rock.
k.dome({at:[72,112.6],r:[11.5,7],yaw:18,rise:3.5,sheets:4,lift:1.1,flat:.55,seed:5});
k.dome({at:[29,120.6],r:[8.6,6],yaw:-24,rise:3,sheets:3,lift:1,flat:.5,seed:9});
k.dome({at:[19.4,78.6],r:[10,7.4],yaw:55,rise:2.8,sheets:3,lift:1.1,flat:.5,seed:3});
k.dome({at:[72,29],r:[8.6,6],yaw:14,rise:1.6,sheets:2,lift:.8,flat:.5,seed:21});
k.dome({at:[157.6,105],r:[11,8],yaw:70,rise:3.2,sheets:4,lift:1.5,flat:.5,seed:14});
k.dome({at:[142,20.6],r:[7.4,5],yaw:24,rise:3.6,sheets:3,lift:1.1,flat:.5,seed:27});
k.dome({at:[99.6,97.4],r:[6,4],yaw:-12,rise:1.7,sheets:2,lift:.7,flat:.5,seed:31});
// Rain has cut the hill behind; under the pines it runs in gullies.
k.erode({where:(x,y)=>smooth(x,136,148)*smooth(y,58,70),deep:2.6,force:1.1,spread:1.2});
// A bank the pines still hold by their roots, a slip of sand below it, and two dry gullies on the slope behind the farm.
k.form((x,y,z)=>{const u=(x-149.4)*.8+(y-65)*.6,v=(y-65)*.8-(x-149.4)*.6,d=Math.hypot(u/4,v/5.4)+(fbm(x*.3,y*.3,2,37)-.5)*.5;return z+2.2*(1-smooth(d,.45,1))+1.5*(1-smooth(Math.hypot((x-154.4)/4.4,(y-55)/3.6)+(fbm(x*.3,y*.3,2,39)-.5)*.5,.4,1));});
{const rills=[[[172,137],[166,132.6],[161.6,130.6],[157.4,126.6],[156.6,122.4]],[[172,57],[167,54.6],[162.4,54.4],[158,50.6]]].map(l=>curve(l,1));k.form((x,y,z)=>{for(const l of rills){const n=nearest(l,x,y),d=n.d+(fbm(x*.4,y*.4,2,43)-.5)*1.4;z-=1.5*(1-smooth(d,.7,3.4))*smooth(n.s,0,5);}return z;});}
k.dome({at:[166.4,127],r:[6,4],yaw:50,rise:2.2,sheets:3,lift:1.1,flat:.45,seed:41}).dome({at:[161.4,67.6],r:[5,3.4],yaw:28,rise:1.9,sheets:3,lift:.9,flat:.45,seed:47}).dome({at:[166.6,49.6],r:[5.4,4],yaw:-30,rise:2,sheets:3,lift:1,flat:.45,seed:44});
// The dune the north-west wind has built and is taking down again: a long back, a steep lee, and one hollow blown right through it.
{const crest=curve([[126,47],[136,47.4],[145,48],[153,42],[162,36],[172,33]],1),mouth=curve([[136,32],[143,37],[150,42.4]],1);
k.form((x,y,z,c)=>{const q=nearest(crest,x,y);if(q.d>13)return z;const lee=(x-q.row[0])*.35+(y-q.row[1])*.94,d=q.d*(lee>0?1.15:.86)+(fbm(x*.16,y*.16,2,7)-.5)*3,up=(1.9+1.2*ridged(q.m*.06,1.7,2,5))*smooth(q.m,1,12)*(1-smooth(d,1,10.4));
  const b=nearest(mouth,x,y),cut=1-smooth(b.d,3+1.6*b.s/14,7.6);return z+up*(1-cut);});}
// The field the wall was built for. Low, level, banked in plots; salt has been in it three years.
const field=[[118.4,110],[126.4,104.4],[134,106],[139,113],[139.6,122],[135,129],[124,131],[115.4,126.6],[114.8,117]],plots=[[[121,107],[124.6,117],[122.6,130]],[[131.6,105],[132,113],[130.6,122],[133,130]],[[115,119.6],[124.6,116.6],[132,113],[139,114]],[[116,126],[123,124.4],[130.6,122],[139,121]]].map(l=>curve(l,1));
k.form((x,y,z)=>{const d=form.polygonDistance(field,x,y);if(d>4)return z;return lerp(.74+.10*fbm(x*.2,y*.2,2,3),z,smooth(d,-.4,4));});
k.touch((x,y,z,q)=>{const d=form.polygonDistance(field,x,y);if(d>-.6||q.way<.2)return z;const b=Math.min(...plots.map(l=>nearest(l,x,y).d+(fbm(x*.5,y*.5,2,9)-.5)*.5));return z+.34*(1-smooth(b,.35,1.1))*smooth(-d,.6,2);});
// The web of the tide.
k.creeks('web',[
  {line:[[60,18],[62,38],[69,54],[70,70],[71,86],[69.4,97],[65,106],[57.4,114]],half:3.6,deep:2.2},
  {line:[[88,22],[92,40],[104,51],[116,57.4],[124,60]],half:2.6,deep:1.7},
  {line:[[18,30],[14,50],[23,66],[36,72],[42,90],[43,102],[37,113],[41,130]],half:2.4,deep:1.35},
  {line:[[72,88],[80,94],[89,100],[88,112],[86,122],[79,132]],half:1.9,deep:1.1},
  {line:[[88,99],[100,91],[112,90.6],[120,92]],half:1.4,deep:.8},
  {line:[[0,66],[6,76],[6,85],[0,90]],half:2.2,deep:1.4},{line:[[0,112],[10,114],[20,112],[24,116]],half:1.5,deep:1}],{wind:4.2,wave:27,every:21,depth:2,bank:5.6,rise:.012,levee:.3,keep:.25,box:[1,8,146,137]});
// One finger of it reaches the road by which everybody comes, and crosses it.
k.creeks('gate',[
  {line:[[117,57.6],[121.4,64],[120.6,70.6],[124.6,75.6],[122.4,81],[126,86.4],[122.6,90.4],[117,92]],half:1.5,deep:1.15},
  {line:[[120.6,70.6],[115.4,70],[111,67]],half:.8,deep:.6},
  {line:[[104.6,117.2],[99,117.6],[94,117.8],[88,118]],half:.8,deep:.7}],{wind:1.6,wave:19,every:21,depth:0,bank:4.2,rise:.012,levee:.25,keep:.25});
// Whoever steps off a way finds mud that slopes, not a wall: the crossings are worn wide.
k.touch((x,y,z,q)=>q.way>5||z>.6?z:Math.max(z,.10-Math.max(0,q.way-.3)*.40));
// Two islets the flood would leave alone keep a bar to the next ground.
{const bars=[[[61,55],[62,62],[62.6,71]],[[91,86],[93.4,90],[97,95]]].map(l=>curve(l,1));k.touch((x,y,z)=>{const d=Math.min(...bars.map(l=>nearest(l,x,y).d));return d>7||z>.5?z:Math.max(z,.09-Math.max(0,d-1.1)*.42);});}
// Water that stays: a still round in the heart of the stand, and the hole the flood dug where it came through the wall.
{const still=form.footprint([[53,119,5.4],[57,121.4,3.4],[48.6,118.6,2.6]],3);k.touch((x,y,z,q)=>{const d=still(x,y)+(fbm(x*.4,y*.4,2,6)-.5)*1.2;return d>3||q.way<0?z:lerp(z,Math.min(z,lerp(-.95,Math.min(z,.5),smooth(d,-3.4,.4))),smooth(q.way,0,1));});}
{const hole=curve([[109.4,119.8],[106.6,118.4],[103.6,117.2]],.5);k.touch((x,y,z,q)=>{const n=nearest(hole,x,y),d=n.d+(fbm(x*.45,y*.45,2,19)-.5)*1.3,w=lerp(2.1,1.1,n.s/6.6);return d>w+2?z:lerp(z,Math.min(z,lerp(lerp(-1.25,-.62,n.s/6.6),z,smooth(d,w*.35,w+lerp(.9,2,n.s/6.6)))),smooth(q.way,-.2,1.5));});}

{const gut=[[[-2,107],[4,107.6],[8.2,105.6]],[[-2,114.6],[5,113.4],[7.8,115]],[[-2,125.6],[4.6,124.4],[8,126.6],[12.6,125.4]]].map(l=>curve(l,.8)),edge=y=>3.6+4.6*(fbm(y*.13,3.7,3,61)-.5)*2+1.2*Math.sin(y*.61);
k.touch((x,y,z,q)=>{if(x>17||y<84||y>139)return z;const w=smooth(y,84,96)*smooth(q.way,.2,2.4),e=x-edge(y),k=smooth(e,-3.4,2.2);let v=lerp(-1.3,z,k)-.16*smooth(fbm(x*.5,y*.5,2,71),.5,.62)*smooth(8-e,0,5);for(const g of gut){const n=nearest(g,x,y);v=Math.min(v,lerp(-.85+.07*n.s,v,smooth(n.d,.5,2.6)));}return lerp(z,Math.min(z,v),w);});}
// Past the last reeds, out of reach, the land closes behind the marsh.
const brink=x=>126.4+7*smooth(fbm(x*.11,2.2,3,83),.36,.64)+1.1*Math.sin(x*.83);
k.touch((x,y,z)=>{const a=brink(x)+1;return y<a||x<12?z:Math.max(z,lerp(z,2.9,smooth(y,a,a+6)));});
// Nothing silts up under the planks.
k.touch((x,y,z)=>{const a=78-x,c=Math.abs(y-88.4-a*.0667);return a<.4||a>14.6||c>2.4?z:Math.min(z,a<1.8||a>13.2?1.5:lerp(.8,z,smooth(c,1.5,2.4)));});

const stony=(x,y)=>k.bare(x,y)>.42+.3*(fbm(x*.5,y*.5,2,8)-.5),sand=(x,y)=>x>124&&y>24&&y<51+(x>143&&x<157?9*fbm(x*.24,y*.24,2,47):0);
k.paint((x,y,q,m)=>stony(x,y)&&q.z>.2?'rock':sand(x,y)&&q.z<7&&(q.z<2.4||fbm(x*.16,y*.16,3,12)>.40)?'dirt':form.polygonDistance(field,x,y)<-.3&&q.z<1.4?(fbm(x*.19,y*.19,3,15)>.5?'path':'dirt'):q.z<.62?'dirt':q.slope<24&&q.way<1.1?'path':q.z<1.2&&fbm(x*.12,y*.12,3,5)>.56?'dirt':m==='rock'?'grass':m);
// Reed stands in rings on what the tide leaves dry, and behind that in one piece, over a man's head; where people fight, moor and boil salt it is trodden flat.
const round=(x,y,a,b=a)=>Array.from({length:14},(_,i)=>{const t=i/14*6.283,w=1+.12*Math.sin(i*2.3+x);return [+(x+Math.cos(t)*a*w).toFixed(1),+(y+Math.sin(t)*b*w).toFixed(1)];});
k.sow('reed',{poly:[[0,30],[150,20],[150,64],[118,136],[0,136]],between:[.5,2.6],rings:8.5,high:1.25,way:1.2},{poly:[[0,80],[34,86],[60,82],[130,88],[112,108],[110,137],[0,137]],between:[.30,2.4],patch:.07,high:1.8,way:.7});
k.sow('reed',{poly:[[113,69],[119,65],[129,69],[132.6,78],[131.4,86],[127,92],[113,92]],between:[.34,3.1],patch:.10,high:1.45,way:.95});
k.sow(null,{poly:[...Array.from({length:87},(_,i)=>[i*1.5,+brink(i*1.5).toFixed(1)]),[129,141],[0,141]]});
k.sow('stubble',{poly:round(97,124.6,9.4,4.8)});
k.sow(null,{poly:round(91,67.4,11.5,6.4)},{poly:round(33,56,9,5.6)},{poly:round(113,37.4,11,6)},{poly:round(51,69,6.6,14)},{poly:round(107,74,7,4)},{poly:[[119.6,80.6],[122.4,82],[116,91.4],[112.6,90.4]]},{poly:round(62,72.6,9,4)},{poly:round(73,30,6,5)},{poly:round(104.4,107.6,5,4.6)},{poly:round(50.6,101.6,6,3.8)},{poly:round(30,107,3.2)});
// Where the hill reaches the sea the first rock shows: stumps of it stand off the point.
k.cliffs('point',{levels:[1.6,3.4],min:1.6,steep:30,bold:.7,joint:2.8,talus:1.4,crown:.6,where:(x,y)=>x>150&&y<30,needles:[
  {at:[130,24],r:2.6,top:2.6,long:1.4,yaw:-10},{at:[150,15],r:2.2,top:3.4},{at:[124,18],r:1.8,top:1.4,long:1.5},{at:[158,22],r:3,top:4.8,long:1.3,yaw:50}]});

k.bridge('knoll-planks',[44.6,83.2,1.66],[36.8,84.8,1.66],{style:'cave-timber',width:1.8});
k.touch((x,y,z)=>{const t=(44.6-x)*.98+(y-83.2)*.2,c=Math.abs((x-44.6)*.2+(y-83.2)*.98);return t<1.1||t>6.5||c>4.6?z:Math.min(z,lerp(z,Math.max(-.8,1.4-Math.min(t-1.1,6.5-t)*.8),1-smooth(c,1.2,4.6)));});
// Planks for the salt carts, a stage on posts, a dike people built with their hands.
k.bridge('planks',[78,88.4,1.55],[63,89.4,1.62],{style:'cave-timber',width:2.2});
for(const [i,y] of [49.2,43].entries())k.work('stage-'+i,[31,y],1.4,{deck:[i?'act4-wharf-end':'act4-wharf']},{face:[31,80],floor:true,part:'stage'});
k.work('berth',[34.9,44.4],.06,{hull:['act4-fisher']},{part:'berth',face:[34.9,20],stand:true,state:{flag:'boat',is:true}});
k.work('skiff',[70,60],-.4,{hull:['act4-fisher']},{part:'skiff',face:[74,40]});
wallrun(k,'dike-n',[[48.6,58.2],[51.4,60.8],[52.6,64.2],[53.6,67.4]],{kind:'dyke',part:'dike',sink:.3});wallrun(k,'dike-m',[[53.6,67.4],[54.6,71]],{kind:'dyke',part:'dike',sink:.42,assets:['land-field-dyke-gap']});wallrun(k,'dike-s',[[55.2,76.2],[56.9,79.4]],{kind:'dyke',part:'dike',sink:.42,assets:['land-field-dyke-gap']});wallrun(k,'dike-t',[[56.9,79.4],[59.2,83]],{kind:'dyke',part:'dike',sink:.34});
// Salt works: three beds in a row, the hut that boiled it, jars, a cart that did not leave.
k.prop('salt-hut','act4-port-house-dark',[116.6,33.4],{face:[112,52]}).prop('salt-jars','act2-jars',[118.4,38],{yaw:24}).prop('salt-pan','act4-salt-pan',[106,39.4],{yaw:6}).prop('salt-pan-b','act4-salt-pan',[110.4,35],{yaw:3}).prop('salt-cart','act3-fallen-cart',[111.6,39.4],{yaw:70}).prop('salt-rack','act2-drying-rack',[122,34],{yaw:80}).prop('salt-wood','land-wood-rick',[107,34.6],{yaw:-14});
// The isle: nets, a boat nobody turned over again, a hearth.
k.prop('old-boat','act3-ferry',[97,61.4],{yaw:28,scale:.82}).prop('stake-net','act4-net-rack',[85.6,65],{yaw:8}).prop('nets','act4-net-heap',[95.6,65],{yaw:30}).prop('isle-brazier','act2-drying-rack',[86.4,70.4],{yaw:-6}).prop('isle-post','act2-mist-post',[80.8,68.2],{yaw:0});
k.prop('anchor','act4-anchor',[37.6,57.6],{yaw:130}).prop('lamp-b','act4-sea-lamp',[28.4,53.2]).prop('landing-jars','act2-jars',[33.6,59.2],{yaw:10});
k.prop('sotdae-a','act3-sotdae-a',[17.6,77],{yaw:-120}).prop('sotdae-b','act3-sotdae-b',[19.2,76],{yaw:-132}).prop('knoll-pine','naru-pine',[23.4,77],{scale:1.25}).prop('knoll-stone','act2-cairn',[17.6,80.6]);
// A grave the sea has not reached yet, and the brush weir on the flats before it.
k.prop('kin-a','act3-mound-low',[158.6,76.6],{yaw:14}).prop('kin-b','act3-mound-low',[159,80.8],{yaw:-10,scale:.86}).prop('kin-post','act3-tomb-post',[154.6,77.4],{yaw:80}).prop('kin-post-b','act3-tomb-post',[155,82],{yaw:97,scale:.9});
k.prop('mound','act3-mound-low',[71.8,28.8],{yaw:0}).prop('mound-post','act3-tomb-post',[74.6,31.4],{yaw:180}).prop('mound-pine','naru-pine',[70.4,32],{scale:.9}).prop('mound-offer','act2-offerings',[75.6,28.8],{yaw:180});
for(const [n,line] of [['a',[[70.6,51],[73.6,48.4],[76.4,45],[78,41]]],['b',[[92,48.6],[88.4,46.4],[84.6,43.6],[81.6,40.4]]]]){const pts=curve(line,.1);let m=0,c=0;pts.forEach((p,i)=>{if(i)m+=Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]);if(m<c*.95)return;const q=c++;if(q%7===4)return;k.lay(k=>k.prop(`weir-${n}-${q}`,'act3-stake',[+p[0].toFixed(2),+p[1].toFixed(2)],{yaw:q*67,scale:+(.6+.06*(q%4)).toFixed(2),pad:false,airborne:true,floor:true,part:'weir',z:+(k.ground(...p)+.02).toFixed(2)}));});}
// The sluice in the sea wall. A slab lies over the race; under it, when nobody was looking, the salt went in.
const race=[[128.4,108.2],[124.2,102.65],[119.4,96.4]];
k.bridge('race-slab',[121,105.1,3.2],[127.4,100.2,3.4],{style:'cave-slab'});
k.touch((x,y,z)=>{const q=nearest(race,x,y),side=Math.abs((x-124.2)*.794+(y-102.65)*-.608);return q.d>2.6||side>2.3?z:Math.min(z,lerp(.62,z,smooth(q.d,.9,2.2)));});
k.work('sluice',[122.1,99.9],.75,{gate:['act2-sluice-gate-open']},{face:[116.6,92.7],part:'sluice'}).prop('mill-hut','act2-granary',[133.6,97.4],{face:[122,104]}).prop('mill-wheel','act2-sluice-wheel',[130.2,96.6],{yaw:40}).prop('sluice-flume','act3-flume-broken',[133,109],{yaw:64});
// The farm. Floor stones, a flue that still stands, a fruit tree that has gone on without them.
k.prop('farm-floor','land-hearth-ruin',[147.6,118.6],{yaw:-14}).prop('farm-flue','land-chimney',[152.4,117.6],{yaw:-14}).prop('farm-tree','land-winter-persimmon',[151.4,123.2],{scale:1.15}).prop('farm-jars','act2-jars',[142.6,118],{yaw:60}).prop('farm-trough','land-trough',[145.4,123],{yaw:20});
k.wall('farm-wall',[[141.4,123.4],[143.6,125.6],[148,126],[153,124.8],[155.4,121.4],[154.6,117]],{style:'fieldstone'}).prop('field-tools','act2-tools',[137,116.6],{yaw:50});
for(const [i,[x,y,a]] of [[147.6,114.8,'a']].entries())k.prop('farm-bamboo-'+i,'act4-bamboo-'+a,[x,y],{yaw:i*77,scale:.85+i*.06});
k.prop('spring-willow','act2-willow-old',[106.2,105.6],{scale:1.15}).prop('spring-well','act2-well',[101.8,108.6],{yaw:0}).prop('spring-stones','act2-small-buddhas-rough',[106.8,110.4],{yaw:150});
k.prop('hide','act2-hideaway',[29.6,108.4],{face:[36,98]}).prop('west-boat','act4-bones',[8.8,101],{yaw:20,scale:.6}).prop('west-lamp','act4-sea-lamp',[12.6,97.6]);
// The cutters' stage: planks from the rock to a hut on posts over the creek, and from there two ways.
const walkway=(id,a,b,z)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/5.9));for(let i=0;i<n;i++){const t=(i+.5)/n;k.work(`${id}-${i}`,[+lerp(a[0],b[0],t).toFixed(2),+lerp(a[1],b[1],t).toFixed(2)],z,{deck:['act4-marsh-walk']},{face:b,floor:true,part:'walk',axes:[1,+(L/n/5.9).toFixed(3),1],calm:.01});}};
k.trail('walk-n',[[92.2,114.2,1.66],[94.4,112.3,1.64],[96.4,111,1.2],[98,109.4,1]],{half:.8,shoulder:.8}).trail('walk-s',[[93.6,121.4,1.64],[94.6,123,1.4]],{half:.9,shoulder:.8});
walkway('walk-w',[79.8,116],[86.2,116.2],1.6);walkway('walk-e',[88.8,116.7],[92.9,113.7],1.6);walkway('walk-d',[88.8,118.4],[94,121.8],1.6);
k.work('cut-stage',[87.6,116],1.6,{deck:['act4-wharf']},{face:[87.6,130],floor:true,part:'walk'}).work('cut-hut',[87.5,114.4],1.62,{hut:['land-straw-hut']},{face:[87.5,130],part:'walk'});
walkway('pool-walk',[52.2,113.2],[53.6,119],.44);
for(const [i,[x,y,s]] of [[92.6,127.4,1.2],[94.4,127.8,1.05],[93.7,126,1.15],[99.4,122,1.2],[101.2,122.6,1.1],[100.6,120.9,1],[103.4,126.6,1.15],[89.4,124.2,1.1]].entries())k.prop('stook-'+i,'land-field-stook',[x,y],{yaw:i*51,scale:s});
k.prop('cut-tools','act2-tools',[96.6,122.8],{yaw:20});
// A boat somebody gave a roof.
k.prop('marsh-boat','act4-marsh-boat',[51.4,99.6],{face:[47.4,106.4]}).prop('hull-line','land-wash-line',[55,102.4],{yaw:-50}).prop('hull-wood','land-wood-rick',[56.4,94.8],{yaw:-30,scale:.8}).prop('hull-lamp','act4-sea-lamp',[47,104.4],{scale:.85});
// The dead of before, each under one stone, on the only ground that does not move.
k.prop('dolmen-a','act4-marsh-dolmen',[68.8,110.6],{yaw:24}).prop('dolmen-b','act4-marsh-dolmen',[27,117.6],{yaw:-32,scale:.8});
k.corestones('caps',{rows:[[66.4,115.6,1.5,{tall:.32,long:1.5,yaw:20}],[74.4,116.6,1.2,{tall:.34,long:1.4,yaw:-40}],[32.6,123.4,1.2,{tall:.36,long:1.4,yaw:10}],[63.2,111.4,1.1,{}],[24.2,122.6,1,{}],[99.4,96.4,1.1,{split:true}],[13.8,75.2,1.3,{}],[15,82.4,.9,{}],[77.4,110.4,1.3,{tall:.36,long:1.45,yaw:60}],[160,108,1.7,{split:true,long:1.3}],[162,103,1.2,{}],[152.4,104,1.1,{}],[139,23,1.3,{}],[146,21,1.1,{}],[69,26.4,.9,{}]]});
k.prop('brow-cairn','act2-cairn',[158.6,102.4]).prop('brow-pine','act2-cliff-pine-a',[160.8,106.2],{face:[120,60],scale:1.15});
// In the hollow of the dune the wind has found the ribs of a boat.
k.prop('dune-ribs','act4-bones',[148.4,38.8],{face:[156,46],zOffset:-.7}).prop('dune-pine','act2-cliff-pine-b',[142.4,46.6],{scale:1.1}).prop('dune-pine-b','act2-cliff-pine-a',[154.6,45.4],{face:[140,30],scale:1.1}).prop('beach-net','act4-net-rack',[134,38.4],{yaw:-8}).prop('beach-stake','act3-stake',[138.6,31.6],{yaw:30});
k.prop('shore-oyster','act4-oyster-rack',[9.6,114.6],{yaw:70}).prop('shore-oyster-b','act4-oyster-rack-b',[14.6,121.6],{yaw:24}).prop('shore-post','act4-knot-mark',[11.6,107],{yaw:20});
k.prop('lamp-a','act2-lantern-post',[137,81.4]).prop('gate-pole-a','act3-sotdae-a',[145,81],{yaw:-150}).prop('gate-pine','naru-pine',[146.6,90.4],{scale:1.3}).prop('gate-seat','act3-pallet',[139,89.8],{yaw:-20});
for(const [i,[x,y,a]] of [[88,61.8,10],[83.6,72.6,80],[60.6,93.4,60],[94,106.6,0]].entries())k.prop('stake-'+i,'act3-stake',[x,y],{yaw:a,pad:false});
const dune=(x,y)=>x>124&&y<52;
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:4,scale:[.9,1.5],slope:[0,46],way:[3.2,60],limit:78,density:(x,y,a)=>a.z>4.2&&!dune(x,y)&&k.bare(x,y)<.2&&!(x>134&&x<156&&y>90&&y<106)&&!(x>153&&x<166&&y>123&&y<133)&&!(x<160.5&&Math.hypot(x-157,y-79)<9.5)?.95*smooth(fbm(x*.10,y*.10,2,53),.47,.55):0});
k.scatter({id:'shore-pine',of:{'act2-cliff-pine-a':1,'act2-cliff-pine-b':1},step:5,scale:[.7,1.1],slope:[0,40],way:[2.4,60],limit:12,density:(x,y,a)=>x>134&&y<54&&a.z>2.4?.4:0});
k.scatter({id:'willow',of:{'act2-willow-old':1},step:12,scale:[.7,1.1],way:[6.4,40],limit:7,density:(x,y,a)=>a.z>1.5&&a.z<4&&y>78&&x<146?.6:0});
k.scatter({id:'stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:5,scale:[.5,1.1],way:[1.4,60],limit:34,density:(x,y,a)=>x>116&&y<60&&a.z<3?.4:.03});
k.scatter({id:'dunegrass',of:{'mountain-grass':1},step:1.8,scale:[.8,1.3],way:[.7,60],limit:80,veil:false,density:(x,y,a)=>dune(x,y)&&a.z>2.2?.5*smooth(fbm(x*.14,y*.14,3,41),.44,.6):0});
k.brush({density:.6,where:(x,y)=>!dune(x,y)});

// On the bank, behind the wind: the wall's stones where they rolled, a net to mend, a pine that leans away from the sea.
k.prop('bank-pine','act2-cliff-pine-b',[45.4,76.6],{face:[30,90],scale:1.15}).prop('bank-nets','act4-net-heap',[48,72.6],{yaw:70}).prop('bank-rack','act2-drying-rack',[44.6,69],{yaw:24});
k.corestones('fallen',{rows:[[56.2,75.6,.55,{}],[57.4,74.9,.4,{}],[56,71.6,.5,{}],[59.4,83.2,.5,{}],[47.4,57.2,.6,{}],[110.4,118.9,.55,{}],[108.6,121.2,.42,{}],[109.4,117.2,.7,{tall:.6}],[106.9,119.9,.36,{}]]});
k.scatter({id:'bankgrass',of:{'mountain-grass':1},step:1.5,scale:[.7,1.2],way:[.6,60],limit:46,veil:false,density:(x,y,a)=>x>42&&x<60&&y>56&&y<86&&a.z>1.6?.8*smooth(fbm(x*.22,y*.22,2,57),.46,.6):0});
k.anchors({start:[143,87],dike:[118,77.6],isle:[91,68],bank:[50,69],'bank-low':[60,73.4],landing:[33,56],stage:[31,45,1.42],salt:[112.4,38],knoll:[20.6,79.2],'by-boat':[34.6,44.4],exit:[31,46.4,1.42],out:'exit',planks:[84,85],'trace-boat':[95.4,63.2],'trace-salt':[108,38],'trace-tower':[18.6,78.4],'trace-grave':[74,30.4],'trace-spring':[104,107],'trace-mill':[127.4,99.4],'trace-hide':[30.6,105.4],'trace-west':[11,99],'trace-hull':[49.4,103.4],'trace-pool':[53.4,118.2,.45],'trace-hut':[88.4,117.6,1.62],'trace-dolmen':[71.6,112.4],'trace-dune':[146,40.4],'trace-farm':[147,121.8],'trace-field':[126.4,111.4],'cut':[95.4,124.4],'brow':[156,102],'whale':[29.6,119.6],'walk-end':[95.4,111.7],wave:[40,58],offing:[24,30]});
k.actor('npc-yeonsil',[139.6,84],{role:'NPC',look:[110,74]});
k.actor('dike-hound',[110,75],{kind:'hound',level:20,role:'A1',look:[126,80]}).actor('dike-hound-b',[105,73],{kind:'hound',level:20,role:'A1',look:[126,80]}).actor('reed-drowned',[96,70],{kind:'drowned',level:21,role:'A1',look:[110,74]}).actor('reed-drowned-b',[86,66.6],{kind:'drowned',level:20,role:'A1',look:[104,72]}).actor('isle-crow',[90,65],{kind:'crow',level:21,role:'A1',look:[110,74]});
k.actor('bank-human',[52,70],{kind:'human',level:21,role:'B1',look:[80,70]}).actor('bank-human-b',[52.4,77.6],{kind:'human',level:21,role:'B1',look:[80,72]}).actor('bank-shade',[49,63.6],{kind:'shade',level:21,role:'B1',look:[70,66]}).actor('bank-drowned',[59.6,73.8],{kind:'drowned',level:21,role:'B1',look:[80,70]});
k.actor('stage-ghost',[29,55.6],{kind:'ghost',level:21,role:'B2',look:[46,60]}).actor('stage-drowned',[36,55.4],{kind:'drowned',level:21,role:'B2',look:[46,60]});
k.actor('salt-drowned',[114,38],{kind:'drowned',level:21,role:'X1',look:[108,52]}).actor('salt-crow',[119,36.6],{kind:'crow',level:21,role:'X1',look:[108,52]});
k.spawn('one/0',[27,57],{kind:'drowned',level:21,role:'S1'}).spawn('one/1',[39,57.4],{kind:'drowned',level:21,role:'S1'}).spawn('one/2',[50,61.4],{kind:'human',level:21,role:'S1'}).spawn('one/3',[53,76],{kind:'hound',level:21,role:'S1'}).spawn('one/4',[47.6,65.4],{kind:'hound',level:21,role:'S1'});
k.rest([168,98,9.6],{name:'강이 넓어지는 고개',size:6});
k.walk('trace-farm','brow','start').walk('trace-pool','whale','trace-hide').walk('start','trace-dune','salt').walk('trace-mill','trace-field','trace-farm').walk('trace-pool','trace-dolmen','trace-hut').walk('trace-hut','cut').walk('trace-hut','walk-end','trace-spring').walk('cut','trace-field').walk('trace-hull','trace-pool').walk('trace-hull','trace-hide').walk('start','dike','isle','bank-low','bank','landing','exit').walk('isle','planks','bank').walk('isle','salt','trace-grave').walk('bank','knoll').walk('dike','trace-spring','trace-mill').walk('trace-spring','planks').walk('bank','trace-hide','trace-west','knoll');
await k.build();
