// 11장 · 외문 아래 피난처. A stream valley that narrows as it climbs, from the
// town's outer gate in the south to the falls that close it in the north.
import {chapter,form} from '../act2-kit/kit.mjs';
import {blockwork,slabs} from '../landform/landform.mjs';
import {wallrun} from '../landform/town.mjs';
import {shellVertex} from '../../../src/cte/terrain-sculpt.mjs';

// A pack that lies in wait rises together when somebody comes within `radius`.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:11,title:'외문 아래 피난처',size:[108,134],play:[10,10,99,124],campaign:{behaviors:{
  'slab-hound-a':wait(15,'hunt','slab'),'slab-hound-b':wait(15,'hunt','slab'),'slab-hound-c':wait(15,'hunt','slab'),
  'west-shade':keep('knot-west',9),'west-ghost':keep('knot-west',11),
  'ledge-crow':keep('ledge-roost',14),'ledge-crow-b':keep('ledge-roost',14),
  'top-warden':keep('falls-top',8),'top-warden-b':keep('falls-top',8)}}});

// Granite, all of it. One round back fills the west; the east came down in cores and
// slabs. Over the falls and behind the east wall hang two more valleys.
const {smooth,lerp,fbm,noise,hash,nearest,curve}=form,ring=(x,y,cx,cy,a,b=a)=>Math.hypot((x-cx)/a,(y-cy)/b);
k.mass([
  [0,130,24],[30,134,20],[86,134,21],[112,128,27],[58,134,10],[40,119,16.5],[78,120,18],[14,120,17.5],[96,121,20],[44,96,7.2],[74,95,9.6],
  [48,22.4,18.6],[57.6,22.4,18.7],[42,24,18.6],[45,32,7.6],[61.6,31.6,7.9],[66,22.5,18.4],
  [2,108,14],[0,70,18],[0,40,24],[4,8,30],[30,2,29],[56,0,29],[84,2,32],[110,8,36],
  [112,44,30],[112,76,24],[110,104,24],[101,94,18],[99,60,23],[100,43,25],[98,28,27],[91,60.5,16],[14,84,9],[43,80.6,5.2],[41,89.6,5.2],[36,84.6,4.6],[62,96,8.6],[68,55,9.6],[63,63,7.6],
]);

// The main stream begins again under the falls, goes round the bar, out by the west.
k.stream('main',[[52.8,31,6.3,3.5,.9],[52,33.6,6,4.8,2],[51,37,5.9,5.2,2.6],[47,45,5.6,3.2,2.6],
  [45,54,4.5,3,2.1],[40.6,63,3.7,3.6,2],[35.6,73.2,2.35,3.6,1.2],[25,84,1.9,3.2,3.4],[14,94,.9,3.4,4],[-3,103,-.4,4,5]]);
k.pond('brow',{shape:[{line:[[49.4,1.4,1.7],[51.2,6,2],[53.6,10.4,2.2],[53.4,15.4,2.3],[53.2,20.4,1.8]]}],level:17.95,depth:.45,shore:1.6,flow:[0,.7]});
k.pool('basin',{at:[51,36],sill:[47.6,43.6],level:7.1});
k.pool('ford',{at:[41.4,61.5],sill:[37.4,69.4],level:4.75});
k.pool('lower',{at:[26,83],sill:[17,91.5],level:2.85});
// The side valley lets its water down over the east wall and across the stair.
k.beck('side',[[93.2,18,20.9,1.2,1.6],[92.8,23,20.9,1.2,1.6],[92.4,25.4,18.6,1.3,2],[92.4,29.6,18.6,1.2,2],[92.5,32,16.25,1.7,2.6],[91.4,40,16.25,2.6,2.6],[85.4,46.6,16.25,1.4,1.4],[83,48.6,11.7,1.5,1.2],[80.4,50.6,11.7,1.3,1.2],[78.4,52,10.75,1.3,1.5],[75,54,10.75,1.3,1.5],[72.6,55.2,9.2,1.3,1.6],[69.4,55.8,9.2,1.3,1.6],[67,54.2,7.36,1.4,1.6],[64.6,49.8,7.36,1.4,1.5],[62.4,46.6,7.36,1.6,1.2],[60,45.2,7.1,1.8,1.3],[57,44.1,7.1,2.1,1.4],[55.2,43,7,2.2,1.5],[53.6,41,6.85,2.4,1.6]],{depth:.36});
// And under the refuge a spring comes out of the rock and runs down past the road.
k.beck('spring',[[87.2,77,7.5,1.7,1.4],[85.4,80,7.5,1.4,1.3],[81.6,83.4,7.5,1.3,1.4],[79,85,6.7,1.3,1.6],[69,89,6.7,1.3,1.6],[66.4,90.2,6.05,1.4,1.6],[55,92.2,6.05,1.5,1.4],[52.4,91.4,5,1.4,1.6],[48,89.2,5,1.3,1.6],[45.6,87.4,3.6,1.3,1.8],[40,82.8,3.6,1.3,1.8],[37.2,80.4,2.8,1.4,1.8]],{depth:.36});

// What seeps out over the falls never dries, and at the head of the side valley a crack in the granite holds a spring.
k.pond('seep',{shape:[{line:[[58,13,.55],[57.1,15.8,.8],[56.6,18.2,.6]]}],level:18.2,depth:.16,shore:1,flow:[0,.02]});
k.pond('crack',{shape:[[98.9,11.5,1.5]],at:[98.9,11.5],level:24.1,depth:.34,shore:.7,flow:[0,.02]});

// Down from the gate, along the east bank, and over to the west by the ford.
k.trail('gate-road',[[58,120,10.2],[58,113,10],[58,104,9.2],[55.6,96.6,7.4],[56.6,92,6.2],[58,88,6.4],[62,83,6.5],[69,76,7.4]],{half:2.1});
k.trail('bank',[[58,88,6.4],[52,83,5.9],[50,75,5.7],[51.5,66,5.9],[55,57,6.9],[56.5,48,7.6],[60.5,40,7.7]],{half:1.5});
k.trail('west-way',[[52,83,5.9],[46.5,78.5,5.4],[41.6,73.4,4.85],[37.4,70.2,4.65],[33.4,68.8,4.95],[29.2,71,6.6],[25.6,69.2,7.9]],{half:1.5});
k.trail('west-stair',[[25.4,65,8],[22,58,9.8],[24.4,48,12.2],[29,40,14.3],[32.6,31.4,16.6],[37.6,22.6,18.3],[42.4,17.2,18.5],[47.4,15,18.6]],{half:1.4});
k.trail('east-stair',[[69,76,7.4],[76,66,8.9],[77,56,10.9],[72,47,12.6],[67.5,39.5,13.4],[72.6,32,15.2],[74.6,24.4,17],[70.6,17.4,18.4],[62,14.6,18.9]],{half:1.4});

k.shelf('start',[58,104,9.2],5);
k.shelf('refuge',[73,77,7.6],{r:8.4,lip:3});
k.shelf('slab',[26,65,8],{r:5.2,lip:1.5});
k.shelf('bar',[49.4,60,5.7],{r:3.4,lip:1.4});
k.shelf('shore',[61.5,37.6,7.75],{r:3.6,lip:1.6});
k.shelf('ledge',[67,39.5,13.4],{r:3.5,lip:1.3});
k.shelf('top',[61,14.5,18.9],{r:4.4});
k.shelf('mud',[57.6,15,18.6],{r:2.4,lip:1.2});
k.shelf('top-west',[46,13.5,18.6],{r:3});

k.bridge('ford-planks',[53.8,50.6,7.8],[38.2,49.6,7.8],{style:'timber',width:2.2});
k.trail('plank-west',[[38.2,49.6,7.8],[34,53.4,8],[29,61,8]],{half:1.3});
k.trail('plank-east',[[53.8,50.6,7.8],[57,49,7.6]],{half:1.3});

// Round behind the falls. The stream leaps clear of its own wall; what it hollowed out in
// wetter years is a floor under a brow, from one shore of the basin to the other.
const behind=[[60.6,36.8,7.7],[59.7,33.4,7.7],[60.4,30.2,7.72],[59.6,27.4,7.74],[56.8,25.5,7.74],[53,25,7.74],[48.8,25.8,7.74],[45,28.4,7.72],[42.6,32.4,7.7],[41.4,37,7.7],[39.8,43.4,7.75],[38.2,48,7.8]],hollow=curve(behind,.6);
k.trail('lee-way',behind,{half:1.2,shoulder:1,free:true});
k.trail('lee-room',[[59.6,27.4,7.74],[63.4,27.6,7.9],[66.4,27.4,8.1],[69,27.8,8.25]],{half:2.5,shoulder:1,free:true});
k.touch((x,y,z)=>{const q=nearest(hollow,x,y);return y>34||q.d>2?z:lerp(7.74,z,smooth(q.d,1.3,2));});

// Over the west back: up beside the stair, across bare stone, down at the head of the falls.
k.trail('back-way',[[24.6,49.4,11.9],[18.6,43.4,14.8],[15.6,36,17.8],[18.6,28.8,20.8],[24,24.4,22.4],[31,19.4,20.8],[39,14.8,19.2],[46,13.5,18.6]],{half:1.2,shoulder:1.6});
k.shelf('crown',[23.4,25,22.4],{r:3.2,lip:3.4});
// From the refuge up under the brow, round it, and into the valley nobody sees from below.
k.trail('nook-way',[[79.6,73.6,7.6],[85.4,72.6,9.3],[90,70.6,10.4]],{half:1.2});
k.shelf('nook',[90.8,70.4,10.4],{half:[4.6,2.6],lip:1.4,exact:true});
k.trail('side-way',[[84.6,72.4,9.1],[82.6,67,11.2],[84.6,60.4,13.8],[88.4,54,15.8],[88.6,47.4,16.6],[88.4,40,16.8],[88.6,31.6,18],[86.4,25,20.4],[80.4,22.4,18.9],[74.6,24.4,17]],{half:1.2});
k.shelf('field',[88.4,51.4,16.4],{half:[4.4,3],lip:1.6}).shelf('brow-top',[90.6,61.6,16.3],{r:2.6,lip:2.4}).shelf('eyrie',[85.6,24.4,20.5],{r:2.8,lip:2});
k.trail('brow-way',[[87.4,55.6,15.6],[90.4,61.4,16.3]],{half:1.1});
// Up the crack the side stream comes from, and out on a ledge above the lookout.
k.trail('crack-way',[[85.6,24.4,20.5],[90,22.8,20.95],[93,21.6,20.8],[95.8,18.6,21.8],[96.2,15.4,23],[94.9,12.2,24.3],[92,10.9,25.8],[88.6,13,26.4]],{half:1.05,shoulder:1});
k.shelf('high-ledge',[88.4,13.2,26.4],{r:2.3,lip:1.4});
// Along the lower water, through the stones that jammed there, up to where the watch stood.
k.trail('low-way',[[55.8,97,7.4],[48.6,95.8,6.2],[41,93.4,4.9],[34,93.4,3.9],[28,95.8,3.5],[22.4,99,3.7],[16.8,102.4,5.3],[14.6,107.8,7.9],[18.6,112.4,10.6],[24.8,112.4,13.2],[30.4,108.6,15.7]],{half:1.3});
k.trail('watch-way',[[30.4,108.6,15.7],[38,110,14.7],[45,108.8,12.7],[51.4,106.6,10.4],[56,104.6,9.3]],{half:1.3});
k.shelf('gravel',[31,92.6,3.8],{r:4,lip:2.4}).shelf('watch',[30.6,107.8,15.8],{r:3.4,lip:1.8});
// East along the old wall to a stone older than the wall, and down to the huts from behind.
k.trail('wall-way',[[60.4,106.4,9.5],[67,109.4,11.6],[75,109,14.2],[83,105.4,16.4],[88.6,100.4,16.6],[90.6,93.4,14.4],[88.4,86.4,10.6],[85.8,84.2,8.8],[83.4,82.4,7.6],[80.6,80.6,7.6],[77,80,7.6]],{half:1.3});
k.shelf('elder',[89,101,16.6],{r:4.2,lip:2.4});
// Between the bank and the stair: a middle way through the cores.
k.trail('core-way',[[66.4,71.4,7.4],[63.8,65.4,8.2],[66.6,59.4,9],[70.4,57.4,9.2],[72,54.2,9.6],[72.6,50.6,11.2],[71.9,47.2,12.6]],{half:1.1});
// A shelf nobody climbs to: one old pine, flowers, and the gate far below.
k.trail('glade-way',[[25.6,69.2,7.9],[21.4,71.8,9.2],[17.4,75.4,10.6]],{half:1.2}).shelf('glade',[15.4,77,10.8],{r:3.9,lip:1.6});

// Rock that stands in the way of a straight line, and lets one jump down.
k.bluff([[56.6,24.4],[61,24.6],[66,27],[74,31],[79,28]],{lift:5,reach:4});
k.bluff([[28,55],[33,46],[34.4,40],[37,32.4],[41.4,25.4]],{lift:4.5,reach:4});
k.bluff([[69.6,49],[64,56],[60.8,63],[58.6,71]],{lift:2.8,reach:4,soft:.9});
k.bluff([[79.8,27],[79.6,37],[79.6,47],[79.8,57],[79.6,65]],{lift:4.6,reach:5,soft:1});
k.bluff([[84,67.6],[90,66.4],[96.6,67.6]],{lift:4.6,reach:4.4,soft:.9,wander:.8});
k.ridge([[96.5,88,6],[99,72,7],[102,52,8]],{half:3,foot:7});
k.ridge([[9,62,7],[5,46,8]],{half:4,foot:9});

k.dome({at:[25,34],r:[15,17],yaw:-20,rise:6.4,sheets:5,lift:1.9,seed:5,where:(x,y)=>1-smooth(ring(x,y,23,31,17,19),.92,1.1)});
k.dome({at:[30,102],r:[12,8],yaw:8,rise:5,sheets:4,lift:1.5,seed:9,where:(x,y)=>smooth(y,95,98)});
k.dome({at:[100,14],r:[8,10],yaw:10,rise:3.4,sheets:4,lift:1.7,seed:17,where:(x,y)=>smooth(x,92,95)});
k.dome({at:[16,129],r:[9,4.6],yaw:-16,rise:2,sheets:4,lift:1.3,seed:19});
k.dome({at:[92,103],r:[10,8],yaw:-14,rise:3,sheets:3,lift:1.2,seed:13});
const outer=(x,y)=>Math.max(1-smooth(x,12,24),smooth(x,84,92),smooth(y,92,100),1-smooth(y,10,18));
k.erode({where:(x,y)=>outer(x,y)*(1-smooth(ring(x,y,52,34,16),.8,1.2))*(1-k.bare(x,y)),deep:4.5,force:1.15,spread:1});
// The walls round the basin and under the side valley come away in blocks.
const read=(z,{nx,ny,cell,X,Y})=>{const s=Float64Array.from(z);return (x,y)=>{const u=Math.max(0,Math.min(nx-1.001,(x-X(0))/cell)),v=Math.max(0,Math.min(ny-1.001,(y-Y(0))/cell)),i=u|0,j=v|0,f=u-i,g=v-j,q=j*nx+i;return lerp(lerp(s[q],s[q+1],f),lerp(s[q+nx],s[q+nx+1],f),g);};};
const over=(z,g,make)=>{const h=read(z,g),f=make(h,(x,y)=>Math.hypot(h(x+1,y)-h(x-1,y),h(x,y+1)-h(x,y-1))/2);for(let j=0,q=0;j<g.ny;j++)for(let i=0;i<g.nx;i++,q++)z[q]=f(g.X(i),g.Y(j),z[q]);};
k.field((z,g)=>over(z,g,(h,tilt)=>blockwork(h,{size:[4.4,3],yaw:12,rise:1.9,dip:[.04,-.03],settle:.42,cleft:1.3,seed:27,where:(x,y)=>(1-smooth(Math.min(ring(x,y,54,30,24,14),ring(x,y,81,48,8,24),ring(x,y,90,66,10,5)),.75,1.05))*smooth(tilt(x,y),.6,1)*(1-k.bare(x,y))})));
// Broad slabs down both sides of the ford.
const slab=(x,y)=>1-smooth(Math.min(ring(x,y,48.6,63,6.6,9),ring(x,y,33,65,6,6.6),ring(x,y,45.6,75.6,3.4,4)),.7,1.05)*smooth(Math.hypot(x-37.4,y-69.4),3.4,6);
k.field((z,g)=>over(z,g,h=>slabs((x,y)=>Math.min(h(x,y),x>41?5.9:8.1),{rise:.5,size:[5.4,3.2],yaw:-62,seed:33,where:slab})));
// A sill raises its whole line of ground to hold its pool. Beyond the banks that dyke is taken out again.
let field;k.field(z=>{field=z;});
{let done=false;k.touch((x,y,z,q)=>{
  if(!done){done=true;const {cell,width}=k.plan.grid,nx=width+1,out=new Set();
    for(const p of k.plan.pools){const s=k.plan.streams.find(s=>s.id===(p.stream??'main')),line=curve(s.points,.7),stop=nearest(line,...p.sill).m;
      for(let n=0;n<field.length;n++){if(Math.abs(field[n]-p.level-.1)>.002)continue;const a=nearest(line,(n%nx)*cell,((n/nx)|0)*cell);if(Math.abs(a.m-stop)<=.8&&a.d>a.row[3]+3)out.add(n);}}
    for(const n of out)field[n]=NaN;
    for(let left=[...out];left.length;){const near=left.map(n=>[1,-1,nx,-nx,nx+1,nx-1,1-nx,-nx-1].map(d=>field[n+d]).filter(Number.isFinite));let any=false;
      left=left.filter((n,i)=>{if(near[i].length<2)return true;field[n]=near[i].reduce((a,b)=>a+b)/near[i].length;any=true;return false;});if(!any){for(const n of left)field[n]=6;break;}}

    return field[0];}
  return field[Math.round(y/k.plan.grid.cell)*(k.plan.grid.width+1)+Math.round(x/k.plan.grid.cell)];});}
// Stones across the tail of the ford: ankle-deep, and shelving off into the pool above and the water below.
k.touch((x,y,z)=>{const t=Math.min(1,Math.max(0,((x-41.6)*-8.2+(y-73.4)*-4.6)/88.4)),d=Math.hypot(x-41.6+8.2*t,y-73.4+4.6*t),up=(x-41.6)*4.6-(y-73.4)*8.2;if(d>=1.5&&up<0)return z;const n=1.5+2.4*(fbm(x*.42,y*.42,2,61)-.32);return d<5&&z>1?Math.max(z,4.62-.08*Math.max(0,d-.9)-.62*Math.max(0,d-n)+(d>1.2?.1*(noise(x*1.3,y*1.3,63)-.5):0)):z;});
// Its lower edge is a broken line of stones, and the water goes over between them.
k.touch((x,y,z)=>{const t=((x-41.6)*-8.2+(y-73.4)*-4.6)/88.4,d=(-(x-41.6)*4.6+(y-73.4)*8.2)/9.4;if(t<.08||t>.95||d<.7||d>1.5||z<4.4)return z;const n=noise(t*7.5+.3,3.1,67)+.25*(noise(x*2,y*2,69)-.5);return lerp(z,Math.max(z,4.96),smooth(n,.60,.74)*smooth(d,.7,1.1));});
// Out of the ford on the west side, and out of both brooks: the banks are worn down to a ramp.
for(const line of [[[34.8,68.7,4.72],[33.2,69,4.8],[29,71.1,6.75]],[[84.2,83,7.55],[88.4,86.4,10.6],[90.6,93.4,14.4],[89.2,97.2,16.5]],[[72.2,53.4,9.6],[72.6,50.6,11.2],[71.9,47.2,12.6]],[[95.8,18.6,21.8],[96.2,15.4,23],[94.9,12.2,24.6],[92,10.9,25.8]]]){const out=curve(line,.4);
  k.touch((x,y,z)=>{const q=nearest(out,x,y);return q.d<2.2?lerp(q.row[2],z,smooth(q.d,1.1,2.2)):z;});}
k.touch((x,y,z)=>x>41.8&&z<5&&z>4.3?lerp(4.98,z,smooth(ring(x,y,44,76.4,3.6),.7,1.1)):z);

// ---- The wall of the falls. It gives way along one joint west of the water, stands out in one pier east of it, and past that
// the middle bed is let out over the ground where people lay.
const pier=[59.2,22.6],joint=curve([[48.4,25.2,7.9],[47.2,22.8,9.6],[46,20.4,13]],.4),lodge=curve([[59.6,27.4],[63.4,27.6],[66.4,27.4],[69,27.8]],.6);
const tops=['west-stair','east-stair'].map(id=>curve(k.plan.trails.find(t=>t.id===id).points,.8));
const bedTop=x=>lerp(12.9,14.9,smooth(x,60,69.5)),bedReach=x=>4*smooth(x,59.6,62.6)*(1-smooth(x,67.4,71.4));
const rim=x=>18.7-3.1*smooth(x,41,45.4)*(1-smooth(x,47.4,49.8))-2.6*smooth(x,62,64.4)*(1-smooth(x,66.4,69.4))+1.1*(1-smooth(Math.abs(x-pier[0]),1.2,2.6));
// s: metres into the rock from the foot of the wall.
const foot=(x,y)=>{const a=nearest(hollow,x,y),b=nearest(lodge,x,y);return {s:Math.min(a.d-1.75,b.d-2.1),out:(y<34||x<44)&&!(a.side>0&&a.d<b.d)&&!(b.side<0&&b.d<=a.d)};};
const face=(x,y)=>{const {s}=foot(x,y),wide=.8+4*(1-smooth(x,42.6,47))+.6*smooth(x,60,63),n=(fbm(x*.3,y*.3,2,77)-.5)*1.4;
  if(x>60.4&&x<71)return s<.8?lerp(8,bedTop(x)-.6,smooth(s,0,.8)):s<2.6?bedTop(x)-.25+.1*s:lerp(bedTop(x)+.1,rim(x),smooth(s+n*.5,2.6,4));
  return lerp(7.74,rim(x),Math.min(1,Math.max(0,(s+n*.6)/wide)));};
const broken=blockwork(face,{size:[2.7,1.9],yaw:8,rise:2.3,dip:[.05,-.02],settle:.45,tilt:.06,merge:.35,seed:44,soft:.35});
// West of the joint the wall stands back behind two piers of unequal height, one with a tree on its head; what fell lies between them.
const piers=[[37.7,37.4,1.9,2.4,15.4],[39.2,30,2.6,2.5,12.2],[42.6,25,1.4,1.3,14.2]];
const west=(x,y,z)=>{const q=nearest(hollow,x,y),s=q.d-1.75,b=2.6+.7*(noise(q.m*.5,3,51)-.5),top=Math.max(z,12);
  let h=s<b?7.8+1.5*smooth(s,.6,b)*noise(x*.6,y*.6,52)*1.6:lerp(8.6,top,smooth(s,b,b+.9));
  for(const [cx,cy,a,c,t] of piers){const d=Math.hypot((x-cx)/a,(y-cy)/c)+.25*(noise(x*.8,y*.8,53)-.5);h=Math.max(h,lerp(t,7.7,smooth(d,.86,1.14)));}
  return h;};
k.touch((x,y,z,q)=>{
  if(x<30||x>72.4||y>(x<44?46:33)||y<17)return z;const {s,out}=foot(x,y);if(!out||s<=0)return z;
  const calm=Math.min(...tops.map(l=>nearest(l,x,y).d)),w=smooth(calm,1.6,2.8)*(1-smooth(x,70.6,72.4))*(1-smooth(y,42,46))*smooth(y,17.6,19.4);if(w<=0)return z;
  let h=x>60.4&&x<71?face(x,y):x<45.4?(foot(x,y).s>3.6?z:west(x,y,z)):broken(x,y,z);
  // The water keeps the lip it has.
  const brook=smooth(Math.abs(x-53.1),3.1,4.2);h=lerp(z,h,brook);
  h=lerp(h,rim(x)+.3,(1-smooth(Math.hypot((x-pier[0])/1.5,(y-pier[1])/1.9),.75,1.05))*smooth(s,.1,.6));
  const j=nearest(joint,x,y);h=lerp(Math.min(h,j.row[2]+.5*noise(x*1.4,y*1.4,5)),h,smooth(j.d,.75,1.3));
  return lerp(z,Math.max(7.74,h),w);});
// The lip the water goes over is worn smooth.
k.touch((x,y,z)=>Math.abs(x-53.2)<2.2&&y>20.4&&y<23&&z>17.98?lerp(17.98,z,smooth(Math.abs(x-53.2),1.6,2.2)):z);
// Between the way and the pool only a low bank is left, so that the water is seen from behind and the wall from the shore.
k.touch((x,y,z)=>{if(x<41||x>62||y<25||y>38||z<8)return z;const a=nearest(hollow,x,y);return a.side>0&&a.d>1?Math.min(z,8.1+.9*fbm(x*.5,y*.5,2,83)+.3*Math.max(0,a.d-2)):z;});
// And it goes down into the water over a few steps' breadth. Dropped within one cell its edge ran in teeth.
k.ease((x,y,z)=>{if(x<41||x>63||y<25||y>39||z>9.2||z<6)return 0;const a=nearest(hollow,x,y);return a.side>0?smooth(a.d,1.2,2):0;});
// Below the ford the bed goes down in broken steps, and the west bank of the lower water over a few cells.
k.touch((x,y,z)=>{const t=((x-41.6)*-8.2+(y-73.4)*-4.6)/88.4,d=(-(x-41.6)*4.6+(y-73.4)*8.2)/9.4;if(t<.02||t>1.02||d<-.4||d>4.4||z>4.7)return z;return Math.max(z,4.71-1.25*Math.max(0,d-2.35)+.6*(noise(x*.8,y*.8,71)-.5)*smooth(d,2.4,3.2));});
k.ease((x,y,z,{way})=>x>24&&x<33.6&&y>70.6&&y<80&&z<7?smooth(way,.2,1.2):0);
// A trodden wet hollow over the falls, down to the brink.
const mire=curve([[59.4,11.2,18.5],[58,13,18.1],[57.1,15.8,18.05],[56.6,18,18.1],[56.3,19.6,18.28],[56.1,21.4,18.24]],.5);
k.touch((x,y,z)=>{if(z<17||x<54.9)return z;const m=nearest(mire,x,y),n=.25*(noise(x*.9,y*.9,91)-.5);return m.d<2.9?lerp(Math.min(18.6,m.row[2]+.26*smooth(m.d,.5,1.3)+.05*(noise(x*1.7,y*1.7,93)-.5)),z,smooth(m.d+n,1.35,2.8)):z;});
k.touch((x,y,z)=>{const d=Math.hypot(x-98.9,y-11.5);return d<2.9?lerp(23.74,Math.max(z,24.32),smooth(d,1.3,2)):z;});
k.touch((x,y,z,q)=>q.wet>.15&&z>18.4?lerp(18.42,z,smooth(ring(x,y,55.6,20.6,1.7,2.4),.75,1.15)):z);
// In the south-west the rain has cut down behind the gate wall to the lower water.
const gully=curve([[25,125.4,17.4],[17.4,121.8,15.3],[12.4,117.8,12.6],[8,112.4,8.6],[5.8,106.4,4.4],[5,101,.9]],.6);
k.touch((x,y,z,q)=>{if(x>28||y<101)return z;const m=nearest(gully,x,y),b=m.row[2]+Math.max(0,m.d-.8-.7*noise(x*.4,y*.4,95))*(1.15+.5*noise(x*.25,y*.25,97));return lerp(z,Math.min(z,b),smooth(q.way,.4,1.6));});
k.paint((x,y,a,m)=>{
  if(nearest(mire,x,y).d<1.7+a.noise*.9&&y<22.6)return 'cave-sediment';
  if(m==='path'||a.deep<0)return;
  if(y<33&&nearest(hollow,x,y).d<2.4)return 'rock';
  if(ring(x,y,57.4,15.6,4.6,5)<1+a.noise*.8&&a.slope<28)return 'dirt';
  if(nearest(gully,x,y).d<1+a.noise*1.2&&x<26&&y>100)return a.noise>.5?'dirt':'rock';
  if(k.bare(x,y)>.5+a.noise*.5&&(a.way>-.4||a.core>.5))return 'rock';
  if(slab(x,y)>.45+a.noise*.6&&a.way>-.6)return 'rock';});

// Stone roofs: over the hollow either side of the water, over the refugees' ledge, and one that jammed.
// The bed over the dry room: its back is the ledge in the wall, so that no upper edge stands free.
k.rock((h,{guard})=>{
  const cell=.55,[x0,y0,w,n]=[58.6,18.6,26,22],part={seed:31,grid:{origin:[x0,y0],cell,width:w,height:n},under:[],over:[]},rows=[];
  for(let j=0;j<=n;j++)for(let i=0;i<=w;i++){const [x,y]=shellVertex(part,i,j),{s:deep,out}=foot(x,y),s=out?deep:-2.1-nearest(lodge,x,y).d,block=Math.floor(x/2.3+.3*Math.sin(y)),reach=bedReach(x)*(.86+.3*hash(block,3,31))-(-s),t=bedTop(x)+.12+(hash(block,5,31)-.5)*.36+.1*Math.min(0,s);
    if(!i||!j||i===w||j===n||bedReach(x)<.25||reach<=0||s>2.4){rows.push(null);continue;}
    const back=smooth(s,.6,2.2),edge=smooth(reach,0,1.1),over=lerp(t-.55*(1-edge),h(x,y)-.25,back),under=s>1?Math.min(over-.5,h(x,y)-.8):Math.max(guard(x,y),t-1.25-.75*edge+.5*(noise(x*.7,y*.7,33)-.5));
    rows.push(over-under>.3?[under,over]:null);}
  rows.forEach((row,q)=>{if(row){part.under.push(+row[0].toFixed(2));part.over.push(+row[1].toFixed(2));return;}
    let z=0,c=0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const x=q%(w+1)+a,y=((q/(w+1))|0)+b,v=x<0||y<0||x>w||y>n?null:rows[y*(w+1)+x];if(v){z+=v[0]*.45+v[1]*.55;c++;}}
    const v=c?z/c:0;part.under.push(+(v+.12).toFixed(2));part.over.push(+(v-.12).toFixed(2));});
  const all=rows.filter(Boolean),lo=[x0,y0,Math.min(...all.map(v=>v[0]))-1],hi=[x0+w*cell,y0+n*cell,Math.max(...all.map(v=>v[1]))+1],f=v=>+v.toFixed(2);
  for(const a of [part.under,part.over])a.forEach((v,q)=>{if(v===.12||v===-.12)a[q]=f(lo[2]+1+v);});
  return [{version:1,id:'lodge-roof',step:cell,embed:true,ops:[],domain:[lo.map((v,i)=>f(i<2?v-1:v)),hi.map((v,i)=>f(i<2?v+1:v))],base:{shape:'shell',center:lo.map((v,i)=>f((v+hi[i])/2)),half:hi.map((v,i)=>f((v-lo[i])/2)),parts:[part]}}];});
k.corestones('fall-blocks',{seed:41,rows:[[47.4,22.9,1.15,{on:3.6,tall:.8,worn:0,yaw:20}],[46,20.6,1.2,{worn:.1}],[37.9,33.4,1.5,{worn:0,tall:.9,yaw:25}],[38.6,41.2,1.3,{worn:0,yaw:60,split:true}],[38.9,34.9,.7,{worn:0}],[41.6,27.6,.9,{worn:0,yaw:10}],[48.6,28.9,1.5,{worn:0,tall:.7,yaw:35}],[46.9,30.8,1.1,{worn:.1}],[49.8,31,.8,{worn:0}],[50.6,29.3,.7,{worn:0}],[47.6,33,.7,{worn:.2}],
  [65.6,31.4,1.2,{worn:0,tall:.6,yaw:-15}],[63.7,32,.7,{worn:0}],[67.6,31.2,.75,{worn:0}],[39.9,66.9,.7],[41.8,68.6,.45],[38.2,65.6,.4],[39.2,74.4,.7],[36.6,73.4,.85],[37.8,74.6,.5],[34.6,72.3,.65],[39.4,75.2,.45],
  [13.2,116.4,.9,{worn:0}],[11.9,117.2,.6,{worn:0}],[12.7,114.6,.7,{worn:0}],[94.6,24.6,1.2,{split:true}]]});
k.shelter('nook-brow',{line:[[86.2,67.3],[90.4,66.4],[95.2,67.3]],out:2.7,back:2.4,clear:3.4,rise:1.1,thick:2.3,floor:()=>10.4});
k.corestones('stream-cores',{seed:3,rows:[[41,57.4,2.5,{tall:.62}],[43.6,55.4,1.3],[47.6,48.4,1.5],[45,42.4,1.7,{split:true}],[58.6,41.2,1.2],[33.4,76.4,1.7],[31.4,79.2,1.1],[23.4,89.4,1.8],[27.4,88.4,.9],[36.4,87.6,1.5,{split:true}],
  [19.4,97.4,2.3,{tall:1,yaw:70}],[22.6,102.6,2.4,{tall:.95,yaw:40}],[20.6,100,2.3,{on:5.7,tall:.5,long:1.6,yaw:62,tip:.1}],[13.6,99.6,1.9]]});
k.corestones('bar-cores',{seed:8,rows:[[62.4,60.6,2.1],[64.4,57.6,1.4],[61.6,57.8,1.1],[69.6,63.4,2.3,{split:true,yaw:20}],[69.4,57.4,1.6],[64.6,47.6,2.2],[66.6,49.4,1.4],[62.4,46,1],[60.2,68.8,1.9],[58.2,71.2,1.1],[66.4,44.4,1.8,{tall:1}],[57.6,64.4,1.2],[72.6,60.6,1.5]]});
k.corestones('high-cores',{seed:14,rows:[[20.4,21.4,2.5,{tall:.72}],[20.2,21.2,1.7,{on:3.4,tall:.95,yaw:30}],[26.8,20.6,1.6],[28.6,28.4,1.5],[14.6,40.6,1.8],[50.4,9.6,1.7],[43.4,18.6,1.6],[64.8,20.6,1.6],[67.4,12.4,2,{split:true}],[89.6,24,2.2,{tall:.9}],[82.4,27.4,1.5],[94.4,45,1.7],[84,41,1.4],[94.6,58,1.9]]});
k.corestones('south-cores',{seed:21,rows:[[84.6,85.6,2.7,{split:true,yaw:-18,tall:.9}],[88.4,81.4,1.8],[80.6,88.6,1.4],[47.4,103,2.5],[44.6,100.8,1.4],[49.8,100.4,1],[66.4,98.6,2],[68.8,96.6,1.2],[35.6,103.6,1.5],[25.4,104.4,1.4],[84.4,97.8,2,{tall:.95}],[94,97.4,1.6],[76,103.4,1.9],[73.4,101.6,1]]});

// Things people made.
k.prop('outer-gate','act2-outer-gate',[58,113.4],{face:[58,100]});
// The wall that belonged to it still goes up both hills, where it goes.
wallrun(k,'old-wall-w',[[53.9,113.9],[48.6,115.4],[42.8,115.9],[37.6,114.8],[32,114],[26.4,115.6],[20.8,118],[15.4,118.4],[11.8,114.4],[10.9,109.6],[11,107]],{kind:'dyke',gaps:[[45.6,115.6,5],[23.6,116.8,6.4],[13,115.8,2.6]],part:'old-wall'});
wallrun(k,'old-wall-e',[[62.1,113.9],[67.6,115.2],[73.2,115.4],[78.6,114],[84,112.8],[89.6,113.6],[95,115.6]],{kind:'dyke',gaps:[[70.4,115.4,5],[86.8,113.2,6]],part:'old-wall'});
k.prop('hut-a','hut',[77.5,79.5],{face:[70,74],scale:1.05}).prop('hut-b','hut',[76.4,73],{face:[69,77]}).prop('shed-a','shed',[70.5,83],{face:[72,76]});
k.prop('refuge-wood','wood_rick_v1',[80,75.6],{face:[73,76]}).prop('refuge-jar','cave-jar',[74.8,81.6]).prop('refuge-jar-b','cave-jar',[73.9,80.8],{scale:.8});
k.prop('refuge-pot','chop_block',[73.4,75.2]).prop('refuge-jige','jige',[69.4,80.2],{yaw:40}).prop('refuge-line','land-wash-line',[67.6,73],{yaw:62}).prop('refuge-straw','land-straw-hut',[58.6,77.6],{face:[57,70]}).prop('refuge-rack','act2-drying-rack',[70.6,69.4],{yaw:20}).prop('refuge-trough','land-trough',[81.4,79.2],{yaw:-40});
k.prop('nook-bed','act2-hideaway',[92.4,70.4],{yaw:.05}).prop('nook-jars','cave-jar',[88,69.6],{yaw:4,scale:.8}).prop('nook-basket','cargo_basket',[89.5,69.2],{yaw:.7}).prop('nook-sack','cargo_sack',[94.4,71]).prop('nook-hearth','watch_fire',[88.9,71.6],{scale:.6});
k.prop('field-lunch','cargo_basket',[85.4,52.8]).prop('field-hives','land-hives',[90.2,51.9],{face:[86,52],scale:.85}).prop('field-tool','act2-tools',[87.2,53.8],{yaw:70}).prop('field-persimmon','land-winter-persimmon',[90.8,55],{scale:1.15}).prop('side-maple','act2-maple',[86.4,32.8],{scale:1.3}).prop('side-maple-b','act2-maple',[86.4,36.4]);
// Rows along the slope, thin where the rock is near, with a strip lying fallow.
k.sow('buckwheat',{poly:[[84.4,48.4],[88,47.9],[92.4,48.7],[92,50.2],[88.4,49.5],[84.8,50]],patch:.22},{poly:[[84.8,51],[87.2,50.6],[87.4,52.2],[85.4,52.5]],patch:.3},{poly:[[89.2,50.8],[92.8,51.4],[92.6,54.6],[90.4,53.8],[89.4,52.4]],patch:.3});
k.prop('watch-hearth','watch_fire',[31.8,105.4]).prop('watch-wood','wood_rick_v2',[28.4,109.4],{yaw:12}).prop('watch-pine','act2-cliff-pine-b',[27.4,105.4],{scale:1.5,face:[40,96]});
k.prop('elder-stone','land-dolmen',[89.8,102.6],{yaw:-20,scale:.8}).prop('elder-tree','act2-thick-tree',[85.2,102],{scale:.72}).prop('elder-cairn','act2-cairn',[92.6,100.2]);
k.prop('crown-pine','act2-cliff-pine-a',[27.4,23.6],{face:[40,30],scale:1.4}).prop('crown-cairn','act2-tally',[23.2,27],{yaw:18});
k.prop('low-cairn','act2-tally-one',[30.4,90.4]).prop('low-cairn-b','act2-tally-one',[31.6,89.8],{scale:1.3}).prop('low-willow','act2-willow-old',[38.6,90.4],{scale:.95}).prop('ford-maple','act2-maple',[53.4,72.4],{scale:1.35}).prop('road-cherry','act2-cherry',[62.8,97.6],{scale:.95});
k.prop('crack-jar','cave-jar',[93.2,10.8],{scale:.6}).prop('ledge-pine','act2-cliff-pine-b',[85,9.4],{scale:1.2,face:[80,26]});
k;
k.lay(k=>k.prop('pier-pine','act2-cliff-pine-b',[39.2,30],{scale:.75,face:[52,38],pad:false,airborne:true,floor:true,z:+(k.ground(39.2,30)-.08).toFixed(2)}));
k.prop('eyrie-pine','act2-cloud-pine',[82.4,19.6],{scale:.62,face:[70,34]});
k.prop('knot-west','act2-knot',[24,63.5],{face:[52,40],state:{flag:'cord-west',is:[false,'cut']}}).prop('knot-west-loose','act2-knot-loose',[24,63.5],{face:[52,40],state:{flag:'cord-west',is:'gathered'}});
k.prop('knot-ford','act2-knot',[50,59.2],{face:[54,40],state:{flag:'cord-ford',is:[false,'cut']}}).prop('knot-ford-loose','act2-knot-loose',[50,59.2],{face:[54,40],state:{flag:'cord-ford',is:'gathered'}});
k.prop('knot-falls','act2-knot',[66.2,37.6],{face:[56,40],state:{flag:'cord-falls',is:[false,'cut']}}).prop('knot-falls-loose','act2-knot-loose',[66.2,37.6],{face:[56,40],state:{flag:'cord-falls',is:'gathered'}});
k.prop('gate-cairn','seonang-cairn',[63.6,101.4]).prop('ledge-post','jangseung-worn',[62.4,17],{face:[60,30]});
// Nobody tells of these.
k.prop('lee-sign','cave-jar',[59.6,39.4],{scale:.72,yaw:.6}).prop('lee-bed','act2-hideaway',[67.4,27],{yaw:.12,scale:.86}).prop('lee-bed-b','act2-hideaway',[63.4,27.8],{yaw:-.25,scale:.74})
  .prop('lee-shoe','act2-straw-shoe',[66.4,29],{yaw:.9}).prop('mud-shoe','act2-straw-shoe',[56.7,19.8],{yaw:20,pad:false}).prop('mud-shoe-b','act2-straw-shoe',[56.3,19.4],{yaw:130,pad:false});
k.prop('glade-pine','act2-cliff-pine-a',[13.6,75],{face:[24,78],scale:1.5}).prop('glade-guard','jangseung-quiet',[16.2,74.4],{face:[22,84],scale:.8});
for(const [i,[x,y,a,z]] of [[13.6,78.2,'act2-azalea',1.15],[12.9,76.7,'act2-azalea',.9],[17.4,73.2,'act2-azalea',.9],[16.4,79,'act2-asters',1.2],[14.8,79.6,'act2-asters',1],[18.2,77,'act2-irises',1],
  [24.6,28,'act2-asters',1],[20.6,26.4,'act2-azalea',.9],[53.4,57.4,'act2-azalea',.9],[56,74.6,'act2-azalea',1.1],[65.4,62.6,'act2-azalea',1]].entries())k.prop('glade-'+i,a,[x,y],{scale:z,yaw:i*1.7,pad:false});
// The falls stay in sight from the gate: nothing tall stands in that lane.
const lane=(x,y)=>Math.abs(x-58+(104-y)*.064)<3.2+(104-y)*.05&&y>27;
const wood=(id,o)=>k.scatter({id,of:{pine_a:55,pine_b:45},step:2.7,scale:[.88,1.5],slope:[0,46],wet:[1.2,99],...o,density:(x,y,a)=>lane(x,y)||(x>56&&x<74&&y>25&&y<37)||(x>91&&y>11&&y<31)||k.bare(x,y)>.4?0:o.density(x,y,a)});
wood('grove',{way:[1.4,40],limit:80,density:(x,y)=>y>86?.55*smooth(fbm(x*.09,y*.09,2,17),.42,.56)*Math.min(1,Math.abs(x-58)/16):0});
wood('pine',{way:[1.3,26],limit:110,density:(x,y)=>y<=86?.8*smooth(fbm(x*.085+4,y*.085-2,3,41),.44,.6)+.02:0});
k.scatter({id:'wetfoot',of:{'act2-irises':3,'act2-asters':2},step:1.7,scale:[.75,1.15],way:[.4,9],wet:[.3,2],slope:[0,27],limit:46,density:(x,y)=>x>48&&y>30?.5*smooth(fbm(x*.16,y*.16,2,71),.45,.6):0});
k.brush({density:1.1,where:(x,y)=>nearest(mire,x,y).d>1.9}).scree().bank({density:1.1}).cover({density:.6});

// Who and where.
k.anchors({start:[58,104],exit:'falls-top','knot-west':[25.2,65],'knot-ford':[50.8,60.6],'knot-falls':[66.8,39.4],resident:[60.6,37.6],'slab-ford':[33.2,68.9],
  'falls-top':[59.6,14.6],'shelter-seat':[71,74],'trace-shelter':[73.4,76.8],'trace-shoes':[60.8,41],'trace-post':[54.4,107],'trace-cliff':[70.6,32.6],'ledge-roost':[68.4,40.6],lee:[66.2,28.4],glade:[15.8,76.8],
  crown:[24.6,25.6],'trace-nook':[91,70.2],field:[88.4,47],'trace-watch':[31.4,107],eyrie:[85.4,24.8],'high-ledge':[88.6,13.4],elder:[87.6,99.8],gravel:[30.4,93]});
k.actor('npc-resident-11',[59.5,36.6],{kind:'npc',role:'resident',look:[53,26]});
k.actor('caller',[61.4,34.8],{kind:'ghost',level:10,role:'caller',name:'부르는 혼',look:[59.5,36.6]});
// The bar: a boar in the road to stop you, two hounds in the water to go round.
k.actor('bar-boar',[53.5,70],{kind:'boar',level:10,role:'F1',look:[52,84]}).actor('bar-hound',[56,56],{kind:'hound',level:10,role:'F1',look:[52,70]}).actor('bar-hound-b',[49.6,64.6],{kind:'hound',level:10,role:'F1',look:[50,78]});
// The slab: three hounds asleep in one heap at the end of the ford; behind and
// above them something that does not leave the cord.
k.actor('slab-hound-a',[27.4,67.2],{kind:'hound',level:10,role:'W1',look:[40,80]}).actor('slab-hound-b',[25.5,67.6],{kind:'hound',level:10,role:'W1',look:[36,78]}).actor('slab-hound-c',[28.6,64.8],{kind:'hound',level:10,role:'W1',look:[42,74]});
k.actor('west-shade',[23.5,57.5],{kind:'warden',level:10,role:'W2',look:[30,70]}).actor('west-ghost',[24.6,49.5],{kind:'ghost',level:10,role:'W2',look:[30,64]});
// The refuge: two stags among the huts. The ledge: crows over the only stair.
k.actor('refuge-stag',[72,70],{kind:'stag',level:10,role:'E1',look:[68,82]}).actor('refuge-stag-b',[74.6,70.4],{kind:'stag',level:10,role:'E1',look:[66,80]});
k.actor('ledge-crow',[70.5,43],{kind:'crow',level:10,role:'E2',look:[60,60]}).actor('ledge-crow-b',[66.4,39.8],{kind:'crow',level:10,role:'E2',look:[58,56]}).actor('stair-boar',[76.8,58.6],{kind:'boar',level:10,role:'E2',look:[74,70]});
// The top: two who hold the head of the falls, a crow and a voice before them.
k.actor('top-crow',[61.4,17.6],{kind:'crow',level:10,role:'E3',look:[56,34]}).actor('top-warden',[63.6,17],{kind:'warden',level:10,role:'E3',look:[68,30]}).actor('top-warden-b',[56.6,15.6],{kind:'warden',level:10,role:'E3',look:[48,20]}).actor('top-ghost',[47.4,14.6],{kind:'ghost',level:10,role:'E3',look:[42,26]});
k.spawn('cut-west/0',[22.4,66.2],{kind:'shade',level:10,role:'K1'}).spawn('cut-west/1',[27.6,62],{kind:'ghost',level:10,role:'K1'});
k.spawn('cut-west/2',[28.8,66.6],{kind:'shade',level:10,role:'K1'});
k.spawn('cut-ford/0',[53.4,61.2],{kind:'shade',level:10,role:'K2'}).spawn('cut-ford/1',[52,63],{kind:'ghost',level:10,role:'K2'});
k.spawn('cut-ford/2',[48,61.2],{kind:'shade',level:10,role:'K2'});
k.spawn('cut-falls/0',[68.6,37.6],{kind:'shade',level:10,role:'K3'}).spawn('cut-falls/1',[68.8,41.6],{kind:'ghost',level:10,role:'K3'});
k.spawn('cut-falls/2',[65.4,38.6],{kind:'shade',level:10,role:'K3'});
k.rest([70,129.1,12],{name:'외문 안쪽',size:9});
k.walk('eyrie','high-ledge').walk('knot-falls','lee').walk('slab-ford','glade');
k.walk('start','slab-ford','knot-west').walk('start','knot-ford','resident').walk('start','knot-west','falls-top').walk('start','shelter-seat','knot-falls','falls-top');

await k.build();
