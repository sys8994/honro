// 22장 · 옛 장부. The archive was built where the town had water and nobody wanted to live: at the foot of a
// whale of granite. A brook comes off the hill, makes paper for the scholars on its bank, turns along the
// archive's south wall and goes into a crack of the rock. Eighty years ago somebody dug the store behind that crack.
// Inside the wall everything stands on an axis. Outside it nothing does.
import fs from 'node:fs';
import {chapter,form} from '../act2-kit/kit.mjs';
import {wallrun} from '../landform/town.mjs';
import {blockwork} from '../landform/landform.mjs';
import {street,face} from '../landform/street.mjs';
const {smooth,clamp,lerp,fbm,round,curve,nearest,polygonDistance}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const FLIGHTS=[[58.6,62,4.9,3.1,3.3],[66.2,69.6,3.1,1.3,3.3]]; // [from, to, upper, lower, half width]
const YARD=6,HIGH=9.2,ROCK=11.2; // the airing yard, the terrace of the archive, the floor of the school
const k=chapter({stage:22,title:'옛 장부',size:[146.4,124],origin:[-24,0],play:[-14,10,112,114],cave:true,campaign:{behaviors:{
  'terrace-archer':keep('yard',27),'terrace-archer-b':keep('yard',27),'terrace-guard':keep('archive-front',8),
  'stair-guard':keep('door',7),'stair-ledger':keep('door',8),
  'vault-ledger':wait(15,'hunt','vault'),'vault-ledger-b':wait(15,'hunt','vault'),'vault-guard':keep('desk',9),'vault-guard-b':keep('desk',9),'vault-ghost':wait(14,'hunt','vault'),
  'deep-shade':wait(13,'hunt','deep'),'deep-ledger':wait(13,'hunt','deep')}}});
k.plan.open=true;
// What lies under the sky makes no room in the rock below it.
const {trail,shelf}=k;k.trail=(id,points,o={})=>trail(id,points,{outside:points.every(p=>p[1]<82),...o});k.shelf=(id,at,o=4)=>shelf(id,at,{outside:at[1]<82,...(typeof o==='number'?{r:o}:o)});

// ---- under the rock ----
// A hall cut out of the granite, its middle carried by four pillars nobody dared to take. The floor falls to the
// west, where the water that goes into the crack outside comes out again. In the south wall a loft was left standing.
k.cave('vault',{floor:0,wall:16,run:3.2,rough:1.3,niches:.6,soft:3,margin:2.6,shape:[{line:[[31.4,94,9.4],[52,96.6,12.4],[72,96,11.2]]},{line:[[29.6,97,7.4],[33,103.8,7.6]]},{line:[[72,96,8],[90,93,7]]},{line:[[76,83,4.4],[76,92,6]]},{line:[[93.6,86.6,4.2],[104,85.6,4.8]]},{line:[[92,92.6,6],[101,92,4.4]]},{line:[[71,101,3.2],[74.4,102.6,2.2],[78.2,103.9,1.1],[81.4,105,1.9],[86,106.2,3.4],[92,105.4,5]]},{line:[[92,104,4],[95,96,4]]}],
  roof:{neck:5.4,hall:8.2,thick:2.6,domes:[[52,99,14,10.6],[33,101,8,8.6],[92,104.6,6,8.4],[99,88,9,8.8]],press:[{line:[[74.4,102.6,1.6],[78.2,103.9,1.8],[82,105.2,1.6]],clear:2.9}],skylights:[{at:[50,95],r:3.4,long:1.3},{at:[92.4,104],r:1.7,long:1.5}],open:[{line:[[-24,20,60],[60,20,60],[124,20,60]]},{line:[[30,60,8],[30.4,85.6,3.6]]},{line:[[109,86,5.4],[114,80,5],[118,72,7],[122,66,9]]}],
    columns:[[42.6,92.6,1.05],[43,101.6,1.05],[61.4,92.4,1.05],[61.4,101.6,1.05],[84.6,99.6,1.5],[99.4,94.2,1.25]],teeth:0,pillars:0,ribs:.4,material:'limestone-dry'}});
k.grain({broken:0,swell:.4,rib:.6,bed:.2});

// ---- the hill, the quarter, the whale ----
const land=(x,y)=>{const n=fbm(x*.05,y*.05,3,41)-.5,f=(y0,y1)=>smooth(y,y0,y1);
  const west=4.5+1.6*(1-f(44,60))+2.3*(1-f(26,42))+3.6*(1-f(10,28))+3.4*(1-f(-2,12)),mid=6+3.2*(1-f(32.2,33.4))+3.4*(1-f(8,16))+2.4*(1-f(-2,8))-.8*f(56,60),east=5.6+1.7*(1-f(34,48))+2.4*(1-f(12,26))+2.6*(1-f(-2,12));
  let z=lerp(west,mid,smooth(x,12,19));z=lerp(z,east,smooth(x,84,90));
  return z+n*1.1+5.5*smooth(x,-9,-22)*(1-.5*f(44,60))+3*smooth(x,107,118);};
k.form((x,y,z)=>lerp(land(x,y),Math.min(z,12.6+(fbm(x*.07,y*.07,3,43)-.5)*4),smooth(y,72,80)));
k.dome({at:[46,75],r:[27,16],yaw:3,rise:7.4,sheets:5,lift:1.3,seed:23}).dome({at:[11,74],r:[17,12.6],yaw:-14,rise:6.2,sheets:4,lift:1.2,seed:29}).dome({at:[92,75.6],r:[14,11],yaw:12,rise:6.2,sheets:4,lift:1.2,seed:31});
// Its toe comes in under the archive's wall. They built up to it on both sides and left it.
k.dome({at:[25.8,54.6],r:[5.6,4],yaw:16,rise:2,sheets:2,lift:.7,seed:37}).dome({at:[11,29.6],r:[3.4,2.4],yaw:60,rise:1.6,sheets:2,lift:.6,seed:47}).dome({at:[107.6,31],r:[5,7],yaw:-20,rise:3.6,sheets:3,lift:1,seed:53}).dome({at:[104,28.4],r:[3.6,3],yaw:20,rise:1.9,sheets:2,lift:.8,seed:59}).dome({at:[33.8,12.9],r:[2.7,1.7],yaw:8,rise:1.7,sheets:2,lift:.7,seed:61});
// Past the crest the rock goes level: whoever stands on it sees over it. Below, the walls were taken out in blocks:
// wedge by wedge, a bench at a time, and where they stopped the last benches are still there.
k.field((z,{nx,ny,X,Y,way,cave})=>{for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++){const x=X(i),y=Y(j);if(y>73)z[q]=Math.min(z[q],lerp(20,12.4+(fbm(x*.09,y*.09,3,45)-.5)*3,smooth(y,73,78.5)));}
  const was=z.slice(),x0=X(0),y0=Y(0),c=X(1)-X(0),at=(x,y)=>{const u=clamp((x-x0)/c,0,nx-1.01),v=clamp((y-y0)/c,0,ny-1.01),a=u|0,b=v|0,f=u-a,g=v-b,q=b*nx+a;return lerp(lerp(was[q],was[q+1],f),lerp(was[q+nx],was[q+nx+1],f),g);};
  const cut=blockwork(at,{rise:1.35,size:[3.4,2.3],yaw:7,settle:.42,cleft:.2,tilt:.03,seed:223,soft:.45});
  for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++){const x=X(i),y=Y(j),w=y>80&&x>24&&cave[q]<7?smooth(way[q],.7,2)*smooth(y,81,84)*smooth(Math.hypot(x-34,(y-104.6)*1.2),3.6,6)*(x<40&&y<92?0:1):0;if(w>.01)z[q]=lerp(z[q],cut(x,y,z[q]),w);}
return z;});
k.erode({where:(x,y)=>Math.max(1-smooth(y,12,24),smooth(x,-6,-13))*(x>16&&x<88&&y>9?0:1),deep:2.4,force:1.1,beds:{thick:2,hard:.3}});

k.shelf('yard',[50,44,YARD],{shape:[{line:[[31,46,8.2],[79,46,8.2]]}],lip:1.4,exact:true}).touch((x,y,z)=>Math.abs(x-56)<2.8&&y>31.2&&y<37?Math.min(z,HIGH-.5-Math.max(0,y-31.8)*.58):z).shelf('terrace',[56,25,HIGH],{shape:[{line:[[27,24,9],[77,23.6,8.4]]}],lip:1.4,exact:true});
k.shelf('garden-seat',[104.6,17,9.4],{r:5.6,lip:3}).shelf('garden',[95.4,27.6,7.6],{r:7,lip:3});
k.trail('gate-lane',[[14,48,YARD],[24,47,YARD],[36,46,YARD],[54,44,YARD],[74,46,YARD]],{half:2.4,paved:true});
k.trail('down',[[75.4,48,YARD],[76,54.6,5],[76,58.6,4.9]],{half:2,shoulder:1.4,outside:true,paved:true}).trail('stair',[[76,57.4,4.9],[76,58.8,4.9],[76,62,3.1],[76,66.2,3.1],[76,69.6,1.3],[76,72,1.3]],{half:3.1,shoulder:.7,outside:true}).trail('throat',[[76,71,1.3],[76,73.6,1.3],[76,81.6,.2],[76,84,.2]],{half:2.2,shoulder:.7,outside:true,paved:true}).shelf('niche',[71.7,64.2,3.1],{half:[1.7,1.3],exact:true,lip:.5});
k.touch((x,y,z)=>{if(Math.abs(x-76)>3.3||y<58.4||y>79.6)return z;for(const [y0,y1,a,b,w] of FLIGHTS)if(y>y0-.9&&y<y1&&Math.abs(x-76)<w)return Math.min(z,lerp(a,b,clamp((y-y0)/(y1-y0)))-.5);return z;});
k.trail('garden-way',[[78,28,HIGH],[84,27.2,8.9],[92,28,7.6]],{half:1.3,shoulder:1.4}).trail('garden-back',[[92,33,7.6],[88,40,6.8],[80,45,YARD]],{half:1.2,shoulder:1.6});
// West: out of the gate, up between the brook and the wall, over the hill behind the archive and down to the garden.
k.trail('west-road',[[14,48,YARD],[8.6,48.6,5.8],[6.6,48.8,5.7]],{half:2,shoulder:1.6}).trail('west-out',[[-1,49.2,5.6],[-7,50,5.7],[-15,51.4,6.4]],{half:1.5,shoulder:1.6});
k.trail('west-lane',[[9.4,47,5.9],[7.2,41,6.3],[8.4,34.6,7],[6.4,28,8.2],[8.6,21.6,9.9],[13.4,15.4,11.6],[23,11.6,12.4]],{half:1.2,shoulder:1.2}).trail('hill-lane',[[21.4,12.2,12.3],[28,12.6,12.5],[33,9.3,12.8],[38.4,10.6,12.7],[43.4,12.9,12.6],[50.6,12.6,12.7],[57.4,11.2,12.8],[61.6,9,12.9],[66,10.4,12.6],[71.4,8.2,12.5],[77,10.8,12.2],[82,10.6,12]],{half:.95,shoulder:1.2}).trail('hill-down',[[81,10.6,12.1],[86,13.4,11.4],[91.6,15.8,10.3],[95,17.4,9.9],[99,18.6,9.4]],{half:1.35,shoulder:1.2});
k.shelf('paper-yard',[-7.6,36.4,6.1],{shape:[{line:[[-9.4,32.6,3.6],[-7,38.4,4.6],[-6,41.6,3.4]]},{line:[[-9,39.6,3],[-13,43,3.8]]}],lip:1.6,exact:true}).trail('paper-way',[[-1.6,40.6,6.05],[-6,39,6.1]],{half:1.2,shoulder:1}).trail('paper-south',[[-6.4,44,6],[-6.8,50,5.7]],{half:1,shoulder:1});
k.trail('bamboo-way',[[-12,31,6.1],[-12.6,25,8],[-7.2,18.6,10.4],[-7.4,14.2,11.6]],{half:1,shoulder:1.2}).shelf('fall-head',[-7.2,13.4,11.6],{r:2,lip:1.4});
// South: a lane between wall and ditch; from it steps go up the whale to the school and along its back.
k.trail('ditch-lane',[[8.6,49,5.7],[9.6,54,5.2],[14,57.4,4.9],[24,58,4.8],[36,58,4.9],[48,58.6,4.9],[62,58.4,5],[71.6,57.6,4.9],[75.4,57,4.8]],{half:1.1,shoulder:1});
k.trail('school-steps',[[37,58.4,4.9],[37.6,62,6.4],[41.6,65.4,8.3],[40.6,69.6,10],[43.6,74.6,ROCK]],{half:1.1,shoulder:.9}).shelf('school',[51,76,ROCK],{shape:[{line:[[45.4,75.2,3.4],[57,75,3.6]]},{line:[[47.4,71.6,3],[55.2,71.6,3]]}],lip:1.2,exact:true});
k.trail('whale-east',[[58,75.4,ROCK],[64.8,73.6,10.9],[71.8,74.6,10.4]],{half:1.2,shoulder:1.4}).bridge('stair-slab',[71.9,74.6,10.4],[80.2,74.6,10.4],{style:'cave-platform',width:1.3}).trail('whale-end',[[80.3,74.6,10.4],[87,73,10.6],[93.6,68.4,9.2],[97.4,63,6.8],[97.4,57.6,5.9]],{half:1.2,shoulder:1.2});
k.trail('whale-west',[[41,70.2,10.1],[37.4,73,10.4],[34.2,73.4,10.2]],{half:1.1,shoulder:1}).bridge('crack-slab',[34,73.4,10.2],[27,73,10.2],{style:'cave-slab',width:1.8}).trail('whale-foot',[[26.6,73,10.2],[20,72.8,10.6],[14.4,73,9.9],[11.4,72,8.6],[9.2,70.2,7.1],[8.3,67.4,5.8],[8.2,65.4,4.9],[8.5,62,3.36],[8.8,59.4,4.3],[8.9,57,5]],{half:1.4,shoulder:1.2}).shelf('pine-seat',[17.6,74.4,10.8],{r:2.6,lip:1.4});
// East: a lane that goes round the block store and comes home by the garden.
k.trail('east-lane',[[80,47,YARD],[86.6,45.8,6],[91.6,50,5.8],[98,53,5.6],[103.8,50.8,5.9],[106.4,44.4,6.5],[104.2,37.6,7.2],[100,32.6,7.6]],{half:1.4,shoulder:1.4}).trail('east-down',[[98,53,5.6],[97.4,57.6,5.9]],{half:1.3,shoulder:1.2});
k.trail('bamboo-room-way',[[97.4,57.6,5.9],[98.4,62,6.2],[101.2,68,6.4],[106.6,70.8,6.4]],{half:1,shoulder:1}).shelf('bamboo-room',[106.8,70.6,6.4],{r:2.5,lip:1.2});
k.shelf('store-yard',[96.6,47.4,6],{half:[5.4,2.4],exact:true,lip:1.4});
// Each house its own floor in the slope: [x, y, z, reach].
const yards={paper:[-8,28,6.1,4],'lane-a':[13.4,36.4,6.7,3.9],'lane-b':[12.6,23.4,9.3,3.9],'east-a':[87.6,59.8,5.6,6.4],'east-b':[107,57.4,6,5],'east-c':[112.6,48,6.6,4.6]};
for(const [id,[x,y,z,r]] of Object.entries(yards))k.shelf('yard-'+id,[x,y,z],{r,exact:true,lip:1.4});
// The brook. Rows of one level are pools; the hands of the paper-makers held each of them back with stones.
k.beck('brook',[[-3.6,2,13.4,.9,1.6],[-3.4,8,12.2,1,1.5],[-3.2,13.6,12.2,1.2,1.6],[-2.6,15.8,8.5,1.6,1.6],[-1.4,20.6,8.5,1.5,1.6],[.2,23.6,8.5,1,1.4],[.8,25.8,5.9,1.8,1.6],[1.6,31,5.9,1.6,1.6],[1.4,33.8,5.9,1.1,1.3],[1.4,35.6,5.2,1.7,1.4],[2,42,5.2,1.5,1.4],[2.6,45,5.2,1.1,1.3],[2.9,46.6,4.7,1.3,1.6],[2.8,51,4.7,1.4,1.5],[2.6,52.4,4.1,1.9,1.6],[3.6,57,4.1,1.7,1.5],[6,61,4.1,1.1,1.2],[8.6,62,3.5,1.1,1],[15,61.6,3.5,1.2,1],[21.6,61.8,3.5,1,1.1],[23.4,62.7,2.9,1,.8],[28.4,63.1,2.9,1.1,.8],[30,64.6,2.9,.9,.8],[30.2,66.2,2.1,1,.8],[31.2,71,2.1,1,.8],[30.5,73,2.1,.8,.8],[30,75,1.5,.9,.8],[29.8,77,1,1,.8],[29.8,80,1,1,.8],[30.2,81,1,.9,.8],[30.4,83,.35,.9,1],[30.4,85.2,.35,.9,1],[30.2,87.2,-.3,1.1,1],[28,92,-.3,1.1,1],[27.2,97,-.3,1.2,1.2],[29.4,101.4,-.3,1.8,1.6],[33.6,104.4,-.3,2.6,1.8],[36.4,105,-.3,1.4,1.4]],{depth:.34,flow:.28});
k.beck('seep',[[85.8,107.6,-1.42,.8,.7],[91.4,107.7,-1.42,1.2,.8]],{depth:.2,flow:.12});
k.trail('crack-in',[[20.6,58,4.8],[24.6,58.6,4.35],[27.2,60,3.6],[29.4,62.3,2.8]],{half:1.1,shoulder:.6,outside:true}).trail('crack',[[29.4,62.3,2.8],[30.2,64.4,2.6],[30.2,66.4,1.95],[30.8,70.6,1.8],[30.6,72.6,1.8],[29.9,75,1.25],[29.8,77.2,.75],[29.9,80,.75],[30.5,83.6,.2],[31.2,87.2,-.25],[32,90.4,0]],{half:1,shoulder:.8,outside:true});
k.bridge('road-slab',[7,48.8,5.75],[-1.2,49.2,5.65],{style:'granite',width:2.8}).bridge('paper-slab',[6,40.4,6.2],[-1.8,40.6,6.05],{style:'seop',width:1.9});
k.trail('aisle',[[34,95,0],[52,97,0],[72,96,0]],{half:2.6}).trail('haul',[[74,95,0],[90,93,.2],[101,89.6,.8],[109,86,1.6]],{half:2.2,shoulder:1.4}).trail('cutting',[[107.6,86.6,1.5],[112.4,82.6,2.6],[115.4,77,4.4],[118,70,6.4]],{half:1.8,shoulder:.8,outside:true});
// Where the carts were loaded: a quay the height of a cart bed, and a pillar nobody finished.
k.shelf('quay',[99,84.4,2],{half:[4.6,1.8],exact:true,lip:.6}).trail('quay-ramp',[[90.6,91,.3],[92.2,87.6,1],[95,84.8,2]],{half:.9,shoulder:.7});
// Two benches along the north wall, faced with dressed stone: paper was not to stand on the floor.
k.shelf('bench-w',[52,89,1.2],{half:[6.2,1.5],exact:true,lip:.7}).shelf('bench-e',[67.4,89.2,1.2],{half:[3.4,1.5],exact:true,lip:.7}).trail('bench-ramp',[[41,93.6,0],[43,90.4,.6],[46.4,89.6,1.2]],{half:.9,shoulder:.6}).trail('bench-ramp-e',[[72.6,92,0],[73,90,.5],[70,89.4,1.2]],{half:.9,shoulder:.6});
// The loft, and the low way round by the copyist's cell.
k.shelf('loft',[64.4,106.2,2.1],{half:[6.4,1.7],exact:true,lip:.6}).trail('loft-ramp',[[50.6,103.4,0],[54,106.2,.9],[58.4,106.3,2.1]],{half:1,shoulder:.7});
k.trail('low-way',[[72.6,98.6,0],[74.8,102.4,-.05],[76.2,103.1,-.45],[79,104,-.5],[80.2,104.5,-.95],[85,105.2,-1.05],[91.6,104.6,-1.3]],{half:.9,shoulder:.5}).shelf('cell',[92.4,104.4,-1.3],{r:3.2,lip:1}).trail('cell-up',[[93.6,102.4,-1.3],[95.2,98.4,-.35],[94.6,94,.35]],{half:1.1,shoulder:1});
const SPRING=[[99.4,28.4],[100.8,27.7],[101.9,28.6],[101.8,30],[100.4,30.7],[99.3,29.9]];k.pond('spring',{shape:[{polygon:SPRING}],level:7.5,depth:.42,shore:.4,flow:[0,.02]});k.touch((x,y,z)=>{if(Math.hypot(x-100.6,y-29.2)>4)return z;const d=polygonDistance(SPRING,x,y);return d<.9?Math.min(z,lerp(7.08,7.62,smooth(d,-.7,.5))):z;});
// Two small wet plots by the road, each held by its own bank.
const plots=[[[[-13.6,54],[-8.6,53.4],[-3.4,54],[-3,57],[-8,57.8],[-13.6,57.4]],5],[[[-13.6,59.6],[-8,60],[-2.6,59.2],[-1,61.6],[-6,64.2],[-13.6,63.4]],4.4]];
for(const [i,[poly,floor]] of plots.entries()){k.pond('plot-'+i,{shape:[{polygon:poly}],level:floor+.13,depth:.13,shore:.3,flow:[0,0]});
  k.touch((x,y,z)=>{if(x>4||y<51||y>67)return z;const d=polygonDistance(poly,x,y)+(fbm(x*.7,y*.7,2,23)-.5)*.3;if(i&&d>-.1&&y<58.4)return z;return d<-.2?floor:d<1.2?floor+.34*smooth(d,-.2,.15):d<2.6?lerp(floor+.34,z,smooth(d,1.2,2.6)):z;});}

// The town side of the whale goes up in three lifts, with nothing to stand on. On the stair's east side the quarrymen
// went down bench by bench and left the last ones. In the airing yard the rock comes through once more.
const lift=(d,rows)=>{for(let i=1;i<rows.length;i++)if(d<rows[i][0])return lerp(rows[i-1][1],rows[i][1],clamp((d-rows[i-1][0])/(rows[i][0]-rows[i-1][0])));return rows.at(-1)[1];};
k.touch((x,y,z)=>{const w=smooth(x,44.2,46)*(1-smooth(x,68,71));if(w<=0||y<59.8||y>69.6)return z;
  const rib=Math.max(1-smooth(Math.abs(x-47.8),.6,1.7),1-smooth(Math.abs(x-66.4),.6,1.7),.55*(1-smooth(Math.abs(x-57),.5,1.6))),d=y-60.5+(fbm(x*.23,3,3,71)-.5)*2.2+2*rib*smooth(y,59.8,61.4);return lerp(z,lift(d,[[0,4.8],[1.1,6.7],[2.9,8.1],[3.9,9.6],[5.6,10.9],[6.3,11.9],[9,11.2]]),w*(1-smooth(y,68.4,69.6)));});
k.touch((x,y,z)=>{if(x<79.3||x>87||y<58||y>71.6)return z;const u=x-79.3+(Math.floor((y+Math.floor(x/1.9)*.9)/2.7)%2?.45:0),n=Math.floor(u/1.75),base=y<64?4.4:3.1,b=base+1.15*(n+1)+.10*Math.sin(n*5+Math.floor(y/2.7)*3);
  return lerp(z,Math.min(z,b),smooth(y,58,59.4)*(1-smooth(y,70.2,71.6)));});
k.touch((x,y,z)=>x>44.4&&x<71&&y>67&&y<72.6?Math.max(z,lerp(z,10.95,smooth(x,44.4,45.6)*(1-smooth(x,69,71))*smooth(y,67,68)*(1-smooth(y,71.4,72.6)))):z);
k.touch((x,y,z)=>x>35.4&&x<45.4&&y>68.8&&y<77?Math.max(z,lerp(z,10,smooth(x,35.4,36.8)*smooth(y,68.8,70))):z);
// No hole between the school steps and the rock face.
k.touch((x,y,z)=>x>41.8&&x<46&&y>60.6&&y<70?Math.max(z,lerp(z,4.9+.42*(y-60.6),smooth(x,41.8,42.8)*(1-smooth(x,45,46)))):z);
// A trodden ramp out of the ford.
k.touch((x,y,z)=>y>62.6&&y<67.6&&Math.abs(x-8.4)<2.2?lerp(z,lerp(3.24,5.8,clamp((y-62.8)/4.7)),1-smooth(Math.abs(x-8.4),1.1,2.2)):z);
const reef=(x,y)=>{const u=(x-45.6)*.97+(y-52.2)*.24,v=(y-52.2)*.97-(x-45.6)*.24;return Math.hypot(u/3.9,v/1.7)+(fbm(x*.6,y*.6,2,77)-.5)*.5;};
k.touch((x,y,z)=>{const d=reef(x,y);return d<1.1?z+.62*(1-smooth(d,.86,1.08))+.5*(1-smooth(d,.38,.6)):z;});
// Behind the archive the bank has slid against the wall here and there.
k.touch((x,y,z)=>{if(y<8.6||y>15.1||x<21||x>87)return z;const top=12.5-Math.max(0,x-80)*.24-Math.max(0,y-10.9)*.52+(fbm(x*.19,y*.12,2,91)-.5)*1.3*smooth(y,11.4,12.6);return Math.max(z,lerp(z,top,smooth(x,21,23.5)*(1-smooth(x,84.5,87))*smooth(y,8.6,9.6)));});
const rocky=(x,y)=>Math.max(k.bare(x,y),reef(x,y)<1.05?1:0,x>44.6&&x<70&&y>60.4&&y<68.2||x>79.4&&x<86.6&&y>58.6&&y<71?.8:0);
k.paint((x,y,q,m)=>{const n=fbm(x*.3,y*.3,2,9)-.5;
  if(q.inside&&x>73&&x<98&&y>99.5)return q.wet<.9?'rock-wet':q.core<.75+n?'slate-weathered':q.slope>30?'limestone-dry':'cave-sediment';
  if(q.inside&&x>93&&y>80&&q.wet>1)return q.slope>30||q.z>1.7&&x<104&&y<86?'limestone-dry':x>106&&q.core>q.half?'grass':q.core<q.half*.75+n*2?'slate-weathered':'cave-sediment';
  if(q.inside&&y>80)return q.wet<.8?'rock-wet':q.slope>26?'limestone-dry':q.core<q.half*.9+n*3&&y>93&&y<100.4||x>73.4&&x<78.6&&y<90?'slate-weathered':'cave-sediment';
  if(q.wet<.5)return y>61&&x>22?'rock-wet':'rock';
  if(rocky(x,y)>.42+n*.5||q.slope>42)return fbm(x*.3,y*.3,2,61)>.66&&q.slope<18&&q.way>.6?'grass':'rock';
  if(x>20&&x<62&&y>41.4&&y<51&&Math.abs(Math.abs(y-46.2)-2.9)<.8&&fbm(x*.33,y*.2,2,67)>.47)return 'grass';
  if(x>87.4&&x<105&&y>19&&y<35)return q.slope>30||k.bare(x,y)>.5?'rock':q.core<q.half*.55+n*1.2||Math.hypot(x-97.6,(y-29.6)*1.3)<1.9+n*2?'dirt':'grass';
  if(x>18.4&&x<86&&y>15&&y<55)return fbm(x*.10,y*.10,3,61)>.60&&q.way>-1.4?'grass':q.core<q.half*.9?'path':'dirt';
  if(q.core<q.half*.8+n)return 'dirt';if(q.way<.4&&q.slope<20)return fbm(x*.22,y*.22,2,33)>.6?'grass':'dirt';
  return fbm(x*.13,y*.13,3,31)+n*.25>.40?'grass':'dirt';});

// ---- the archive ----
/** What is rooted stands in the slope as it is; what was built got its own level. */
const rooted=/tree|willow|pine|maple|cherry|persimmon|plum|bamboo|shoe|paper-wall|vat|baduk/;
const F={pad:false},P=(id,asset,at,o={})=>rooted.test(asset)?k.lay(()=>k.prop(id,asset,at,{pad:false,airborne:true,floor:true,z:round(k.ground(...at)-.12),...o})):k.prop(id,asset,at,o);
const lay=(id,asset,x,y,z,yaw=0,axes)=>k.work(id,[x,y],z,{part:[asset]},{...(axes&&{axes}),face:[x+Math.sin(yaw/57.3)*20,y+Math.cos(yaw/57.3)*20],part:id.split('-')[0]});
k.prop('archive','act3-archive',[56,19.8],{face:[56,40]}).prop('airing-hall','act3-airing-hall',[39.6,20.4],{face:[39.6,40]}).prop('clerk-row','act3-row-rooms',[74.2,20.2],{face:[74.2,40]}).prop('clerk-house','act3-tile-house-b-dark',[27.6,22.4],{face:[34,40]});
for(const [i,x] of [31,37,43,49].entries())k.work('bank-w'+i,[x+.6,32.5],HIGH-3.6,{stone:['act3-revet']},{face:[x+.6,60],floor:true,part:'bank'});
for(const [i,x] of [63,69,75,81].entries())k.work('bank-e'+i,[x-.4,32.5],HIGH-3.6,{stone:['act3-revet']},{face:[x-.4,60],floor:true,part:'bank'});
k.work('flight',[56,34.9],HIGH-3.6,{stone:['act3-flight']},{face:[56,60],floor:true,part:'bank'});
for(const [i,[y0,y1,,b,w]] of FLIGHTS.entries())k.work('stair-'+i,[76,(y0+y1)/2],b,{stone:['act3-flight-low']},{face:[76,120],floor:true,part:'stair'});
k.work('gate-mid',[64.4,46],YARD-.08,{gate:['act3-inner-gate']},{face:[80,46],floor:true,part:'gate'}).work('gate-inner',[18.2,47.8],YARD-.08,{gate:['act3-inner-gate']},{face:[40,47.8],floor:true,part:'gate'});
lay('landing-a','act3-paving',76,64.1,3.1);lay('landing-b','act3-paving',76,72.2,1.3,0,[.72,1,1]);lay('stair-drain','land-street-drain',79,64.1,3.1,90,[.72,.8,1]);
k.prop('niche-lamp','act2-lantern-post',[70.8,62.9],{pad:false,airborne:true,floor:true,z:3.05}).prop('niche-books','act3-bookshelf-fallen',[70.9,65],{yaw:90,scale:.8,pad:false,airborne:true,floor:true,z:3.05}).prop('landing-goods','act3-goods-b',[73.9,71.2],{yaw:12,pad:false,airborne:true,floor:true,z:1.3});
wallrun(k,'mid',[[64.4,34],[64.4,40.8]]);wallrun(k,'mid-s',[[64.4,51.2],[64.4,55.4]]);
// Paving where feet and carts went; the rest was never finished.
for(const [i,[x,y,yaw,axes]] of [[24.4,46],[30.4,46],[36.35,46],[42.3,46],[48.3,46],[54.25,46],[60.2,46],[70.4,46],[24.4,49.98],[56.2,41,90],[75.4,49,90,[1.6,1,1]],[33.2,42.9,0,[.42,.54,1]],[41,42.95,0,[.4,.5,1]],[50.4,42.8,0,[.5,.56,1]],[29.6,49.1,0,[.7,.54,1]],[58.8,49,0,[.45,.5,1]]].entries())lay('flags-'+i,'act3-paving',x,y,YARD,yaw,axes);
for(const [i,x] of [36.6,42.3,48,53.7].entries())lay('court-drain-'+i,'land-street-drain',x,48.65,YARD-.03);
for(const [i,x] of [44.2,50.2,56.15,62.1,68.05].entries())lay('flags-t'+i,'act3-paving',x,27.2,HIGH);lay('flags-top','act3-paving',56.15,30.45,HIGH,0,[.72,.62,1]);
// The books lie by the shelves they came from, close together; somebody was still carrying them toward the gate.
for(const [i,[x,y,yaw]] of [[36.8,39,3],[39.6,38.6,-2],[38,41,-4],[40.9,40.6,3],[43.7,40.9,-3],[33.2,40.2,9],[29.8,41.6,-14],[70,41.4,4],[72.8,41,-3],[70.9,43.3,2],[60.9,52.2,-3],[42.5,38.6,4],[46.6,40.6,-2],[45.6,38.4,-5]].entries())k.prop('airing-'+i,'act3-airing-books',[x,y],{yaw});
k.prop('shelf-out-a','act3-bookshelf',[44.4,34.9],{face:[44.4,48]}).prop('shelf-out-b','act3-bookshelf-b',[47.2,34.9],{face:[47.2,48]}).prop('shelf-out-c','act3-bookshelf-fallen',[68.6,36.6],{yaw:16});
k.prop('yard-lamp-a','act3-paper-lamp',[52.2,37.4]).prop('yard-lamp-b','act3-paper-lamp',[60,37.4]).prop('yard-lamp-c','act3-paper-lamp',[30.2,43]).prop('door-lamp','act2-lantern-post',[72.6,52.4]);
P('yard-pine','act2-cloud-pine',[23.4,39.2],{yaw:70});P('yard-plum','act3-plum-tree',[80.6,38.6],{yaw:20});P('yard-shed','act3-lean-to-b',[35,36.2]);
wallrun(k,'west',[[18,42.4],[17.2,34],[16.6,26],[18.6,18],[24,15.4]],{kind:'long'});wallrun(k,'west-s',[[18.4,53.2],[18.8,56]],{});wallrun(k,'south-w',[[18.8,56],[24,56.6]],{kind:'yard'});
wallrun(k,'south',[[31.4,56.4],[45,55.6],[58,56],[70.4,55.5]],{kind:'long'});wallrun(k,'south-e',[[80.8,55.4],[86.4,53.4],[87.2,48.8]],{});wallrun(k,'east',[[87.4,42.8],[86.4,36],[87,30.6]],{});
wallrun(k,'north',[[24,15.4],[42,14.6],[60,14],[78,14.8],[86.4,18],[87,23.6]],{kind:'long'});

// ---- the paper-makers ----
P('gate-tree','act2-thick-tree',[12.6,42.4],{yaw:30});k.prop('tree-altar','act2-offerings',[10.6,44.8],{yaw:20});
P('vat-a','act3-paper-vat',[-4.4,35.4],{yaw:-62,...F});P('vat-b','act3-paper-vat',[-9.4,38],{yaw:14,...F});
P('dry-a','act3-paper-wall',[-7.6,32.2],{yaw:-10,...F});P('dry-b','act3-paper-wall-b',[-11.6,34.4],{yaw:52,...F});P('dry-c','act3-paper-wall',[-5,43.4],{yaw:12,...F});
P('paper-house','act3-straw-house-b',yards.paper.slice(0,2),{yaw:5,...F});P('paper-shed','act3-slate-shed',[-13,43],{yaw:84,...F});P('paper-rick','land-wood-rick',[-9.2,43.6],{yaw:-20});P('paper-lamp','act3-paper-lamp',[-6.2,39.4]);
P('mulberry-a','act2-maple',[-14.6,28.4],{yaw:40});P('mulberry-b','act2-maple',[-14.8,34],{yaw:140,scale:.8});P('wash-willow','act2-willow-old',[-1.6,54.6],{yaw:50});
P('lane-a','act3-shop',yards['lane-a'].slice(0,2),{yaw:-84,...F});P('lane-b','act3-watch-room-dark',yards['lane-b'].slice(0,2),{yaw:-68,...F});P('lane-c','act3-lean-to',[3.40,18.60],{yaw:64});
// Two graves of the archive's first keepers, on the hill behind it.
P('keeper-a','act3-mound',[45,8],{pad:false,airborne:true,floor:true,z:12.9});P('keeper-b','act3-mound-low',[49.4,7.6],{pad:false,airborne:true,floor:true,z:12.9});P('keeper-stele','act3-stele',[48,10.9],{yaw:4});P('keeper-man','act3-stone-man',[42.6,10.2],{yaw:12});P('keeper-tree','act2-cliff-pine-b',[53.4,8],{yaw:120,scale:1.1});P('wall-pine','pine_a',[61.2,12.4],{scale:.95});
P('pass-cairn','act2-cairn',[11,12.6],{yaw:30});P('pass-pine','act2-cliff-pine-b',[8.2,11.4],{yaw:200,scale:1.2});P('rest-hives','land-hives',[109.4,12.6],{yaw:-34,...F});P('door-pine','act2-cliff-pine-a',[85.3,49.4],{yaw:20,scale:1.1});
for(const [i,x] of [96.8,102.8].entries())k.work('quay-stone-'+i,[x,86.55],2-1.9,{stone:['act3-revet-low']},{face:[x,120],floor:true,part:'bank'});
const on=(id,asset,x,y,yaw)=>k.prop(id,asset,[x,y],{yaw,pad:false,airborne:true,floor:true,z:2});on('quay-sacks','act3-sack-stack',97.4,83.6,4);on('quay-goods','act3-goods-a',100.9,83.7,-12);on('quay-lamp','act2-lantern-post',99.4,84.9,0);
P('spring-stone','act2-pond-stone-b',[102.6,29.9],{yaw:40});P('spring-stone-b','act2-pond-stone-a',[100.2,31.3],{yaw:-12});k.prop('dock-hoist','cave-hoist',[104.4,83.4],{yaw:0}).prop('dock-rick','act3-goods-b',[95.8,94.6],{yaw:34}).prop('mouth-lamp','act2-lantern-post',[106.6,88.6]);P('mouth-pine','pine_b',[117.4,80.4],{scale:1.1});
P('fall-seat','act2-baduk',[-7.2,13.4],F);

// ---- the whale ----
P('school-house','act3-tile-house-b',[51.2,71.6],{yaw:-3,...F});P('school-shoes','act2-straw-shoe',[52.6,74.6],{yaw:40});P('school-desk','act3-desk',[57.8,75],{yaw:-20,...F});P('school-lamp','act3-paper-lamp',[45.2,74.4],F);P('school-pine','act2-cliff-pine-a',[62,67.4],{scale:1.5});P('school-persimmon','land-winter-persimmon',[46.4,76.6]);
wallrun(k,'school-wall',[[56.8,71.6],[60.4,70.4]],{kind:'low'});wallrun(k,'school-wall-w',[[45.4,72.8],[45.4,69.9]],{kind:'low'});
for(const [i,[x,y,a,r]] of [[10,60.6,'a',6],[9.5,62.1,'a',-10],[9.8,63.6,'c',8]].entries())k.prop('ford-'+i,'act2-pond-stone-'+a,[x,y],{yaw:r,pad:false,airborne:true,floor:true,z:3.27});
P('seat-pine','act2-cloud-pine',[15.2,70.2],{yaw:160});

// ---- the copyists ----
k.prop('garden-tree','act3-maple-red',[98,25],{scale:1.6}).prop('garden-lamp','act3-paper-lamp',[101.6,27.2]).prop('garden-table','act3-soban',[98.3,30.2]).prop('garden-house','act3-tile-house-dark',[104.6,17.6],{face:[94,30]}).prop('garden-stone','act3-tomb-table',[97,31.2],{yaw:12}).prop('garden-jar','cave-jar',[99,27.4],{scale:.7});
wallrun(k,'garden-wall',[[90,35.4],[94.6,34.6],[97.6,34.8]],{kind:'low',assets:['act3-yard-wall-worn','act3-yard-wall-fallen']});
P('block-store','act3-storehouse',[96.8,41.8],{yaw:-6});P('rack-a','act3-block-rack',[94.55,48.12],{yaw:18});P('rack-b','act3-block-rack',[99.67,47.12],{yaw:-14});P('rack-c','act3-block-rack',[96.6,46],{yaw:-6});P('store-lamp','act3-paper-lamp',[101.8,49.4]);
P('east-a','act3-bent-house-dark',[87.6,59.8],{yaw:10,...F});P('east-b','act3-tile-house-cold',[107,57.4],{yaw:196,...F});P('east-c','act3-straw-house-old',[112.6,48],{yaw:-76,...F});
k.prop('east-well','act2-well',[100.8,56]);P('east-tree','land-winter-persimmon',[93.6,54.6]);P('east-jars','act2-jars',[101.58,63.57],{yaw:-40});P('east-line','land-wash-line',[107.4,51],{yaw:-60});
wallrun(k,'east-mud',[[109.6,41],[107.6,37],[108,34]],{kind:'mud'});wallrun(k,'east-mud-b',[[104.4,62.2],[107,62.2]],{kind:'mud'});
for(const [i,[x,y,a,s]] of [[104.4,66.2,'a',1],[107.4,67.2,'b',.95],[110.4,68.2,'c',1],[109.4,64.4,'c',.9],[111.4,72,'a',.9],[-10.2,9.4,'a',1],[-5.8,8.8,'b',.9],[-13.2,12,'c',1],[-15.4,17,'a',.95]].entries())P('bamboo-'+i,'act4-bamboo-'+a,[x,y],{yaw:i*47,scale:s});
P('bamboo-board','act2-baduk',[107.6,70.6]);P('bamboo-lamp','act3-paper-lamp',[104.2,69]);

// ---- the store ----
for(const [i,[x,y,z]] of [[38,90.8,0],[47.2,88.6,1.2],[50,88.5,1.2],[52.8,88.5,1.2],[56,88.6,1.2],[65.6,88.7,1.2],[68.2,88.7,1.2]].entries())k.prop('stack-'+i,i%3===2?'act3-bookshelf-b':'act3-bookshelf',[x,y],{pad:false,airborne:true,floor:true,z});
for(const [i,[x,y]] of [[49,90.9],[55.2,90.9],[67.4,91.1]].entries())k.work('bench-stone-'+i,[x,y],1.2-1.9,{stone:['act3-revet-low']},{face:[x,120],floor:true,part:'bank'});
for(const [i,[x,y,yaw]] of [[37.6,99.6,176],[48.6,100.8,184],[66.4,100.6,180],[69.4,101,172]].entries())k.prop('stack-s'+i,i%2?'act3-bookshelf-b':'act3-bookshelf',[x,y],{yaw});
for(const [i,x] of [61,64.2,67.4].entries())k.prop('loft-'+i,i===1?'act3-bookshelf-b':'act3-bookshelf',[x,107.2]);
k.prop('stack-fallen','act3-bookshelf-fallen',[62.6,93],{yaw:62}).prop('stack-fallen-b','act3-bookshelf-fallen',[36,103.4],{yaw:-28,pad:false,airborne:true,floor:true,z:-.42});
k.prop('desk','act3-desk',[50,94.2],{face:[50,104]}).prop('tags-below','act3-tag-rack',[31.6,92],{face:[36,98]}).prop('drip-jar','cave-jar',[34.8,100.2],{scale:.9}).prop('goods-below','act3-goods-b',[84,90.4],{yaw:20}).prop('goods-below-b','act3-goods-a',[90,97],{yaw:70}).prop('cart-below','act3-load-cart',[104,90.4],{yaw:-72});
// Boards over the wet end, and what was not carried up in time.
k.prop('cell-desk','act3-desk',[93.8,105.6],{yaw:200}).prop('cell-shelf','act3-bookshelf-b',[88.8,103],{yaw:40}).prop('cell-jar','cave-jar',[95.2,103.6],{scale:.8}).prop('cell-lamp','cave-oil-lamp',[91.4,103.2]);
k.prop('cut-cart','cave-quarry-cart',[72.4,103.6],{yaw:-70}).prop('cut-tools','act2-tools',[84,103.6],{yaw:20}).prop('low-lamp','cave-oil-lamp',[80.8,103.8]).prop('lamp-below-a','cave-oil-lamp',[78.8,86.6]).prop('lamp-below-b','cave-oil-lamp',[80,97.6]).prop('lamp-below-d','cave-oil-lamp',[46.6,96]).prop('lamp-below-e','cave-oil-lamp',[62.4,99.4]).prop('desk-lamp','act3-paper-lamp',[53,94]).prop('lamp-below-c','cave-oil-lamp',[33.6,97.2]).prop('lamp-bench','act3-paper-lamp',[58.6,92.2]).prop('lamp-loft','cave-oil-lamp',[69.6,106]);
for(const [i,x] of [40.6,46.57,52.54,58.5,64.47,70.4].entries())lay('stone-'+i,'act3-paving',x,96.8,0);
lay('stone-a','act3-paving',50.6,93.8,0,0,[.8,.5,1]);lay('stone-b','act3-paving',60.4,99.7,0,0,[.7,.45,1]);


// Where scholars came there had to be beds, ink and soup. Along the brook the lodging houses stand on one another's shoulders,
// behind the store the block-cutters have their huts, and over the wall, on the hill, live those who swept the yard.
const {town,climb,lamps,stand}=street(k);
town('q-westout-a','act3-two-front',[5.39,45.33,6.03],face(111));town('q-westout-b','act3-three-corner',[4.27,38.81,6.21],face(81));town('q-westout-c','act3-low-hut',[5.5,32.8,7.05],face(96));
town('q-westout-d','act3-two-front',[5.30,21.43,9.60],face(64));town('q-westout-e','act3-three-corner',[7.97,16.35,10.77],face(53));
town('q-westout-g','act3-two-round',[18.26,10.01,12.05],face(19));town('q-westin-a','act3-two-round',[10.35,30.95,7.50],face(-72));
town('q-south-b','act3-low-row',[19.34,60.77,4.46],face(178));town('q-south-c','act3-two-round',[33.19,60.98,4.90],face(-180));town('q-south-d','act3-two-round',[69.60,60.80,4.96],face(-174));
town('q-yards-c','act3-low-row',[37.05,52.81,6.03],face(0));town('q-yards-d','act3-two-board',[43.21,52.56,6.02],face(0));town('q-yards-f','act3-low-row',[52.52,52.81,6.00],face(0));
town('q-easti-a','act3-low-hut',[92.20,46.61,6.21],face(-43));town('q-easti-b','act3-low-hut',[99.46,49.76,5.71],face(14));town('q-easti-c','act3-low-hut',[99.96,36.84,7.32],face(131));
town('q-easto-a','act3-low-hut',[89.58,51.95,5.93],face(142));town('q-easto-b','act3-low-hut',[105.15,53.20,5.97],face(-140));town('q-easto-d','act3-low-hut',[109.03,42.99,6.63],face(-84));
town('q-easte-a','act3-two-round',[101.05,59.62,5.71],face(-76));town('q-eastd-a','act3-low-hut',[94.88,59.65,6.11],face(102));town('q-hill-b','act3-low-straw',[29.62,8.25,12.68],face(33));
town('q-hill-c','act3-two-straw',[35.70,6.87,12.75],face(-10));town('q-hill-f','act3-low-hut',[56.00,8.62,12.68],face(18));
town('q-hill-i','act3-low-straw',[68.81,6.16,12.52],face(20),[0.8,1,1]);town('q-hill-k','act3-low-hut',[78.24,7.95,12.48],face(-7));town('q-hd-a','act3-two-round',[84.68,9.24,11.79],face(-29));
town('q-hd-b','act3-low-straw',[88.37,11.32,11.17],face(-25),[0.8,1,1]);town('q-hd-d','act3-low-straw',[96.23,14.69,9.88],face(-21));town('q-paper-a','act3-two-straw',[-9.34,53.33,5.76],face(-170));
climb('q-westout-b');climb('q-westout-e');climb('q-yards-d','back');
lamps('lights-west',[6.6,38.0],[10.9,37.6],9.6);
// The town beyond, on the hill and across the fields.
for(const [i,[x,y,z,yaw]] of [[12,-14,17,8],[48,-15,18,180],[86,-13,17,-6],[-42,30,10,90],[-40,62,6,80],[140,36,9,-90]].entries())lay('city-'+i,'act3-quarter-'+'acbdca'[i],x,y,z,yaw);

const day=(x,y)=>y<79;
k.scatter({id:'hill-wood',of:{pine_a:32,pine_b:26,'act1-oak-a':16,'act1-oak-b':14,'act1-hornbeam':6,'act1-hornbeam-b':6},step:3.2,scale:[.86,1.35],slope:[0,46],way:[1.6,60],limit:153,roofed:false,density:(x,y)=>day(x,y)&&(y<9||x<-12||x>111)?.9:day(x,y)&&y>62&&!(x>40&&x<62)?.24:0});
k.brush({density:.9,limit:260,where:(x,y)=>day(x,y)&&!(x>18&&x<87&&y>15&&y<55)});
k.bank({density:.9,where:day});k.scree({density:.4,limit:50,where:day});

k.anchors({'open-sky':[57.4,11.2],start:[24.6,47.8],yard:[50,44],door:[75.4,52],desk:[50.6,96.8],'archive-front':[56,28],exit:[107.6,86.6],out:'exit',garden:[94,29],
  'trace-tags':[31.6,94.4],'trace-shelf':[65.6,38.2],'trace-ruts':[97,90.6],'trace-table':[97.6,29.2],stairs:[76,72.6],'store-foot':[76,86],
  'trace-vat':[-5.4,36.6],'trace-school':[53.4,76.2],'trace-blocks':[97.4,48.2],'trace-cell':[92.4,104]});
k.actor('yard-ledger',[41,44],{kind:'ledgerGhost',level:14,role:'A1',look:[24,47]}).actor('yard-ledger-b',[57,46.4],{kind:'ledgerGhost',level:14,role:'A1',look:[30,46]}).actor('yard-ledger-c',[58.8,43.6],{kind:'ledgerGhost',level:14,role:'A2',look:[40,46]});
k.actor('yard-ledger-d',[34,49.4],{kind:'ledgerGhost',level:14,role:'A1',look:[20,47]}).actor('yard-guard',[70,45.4],{kind:'sealGuard',level:14,role:'A2',look:[40,46]}).actor('yard-guard-b',[67,49.6],{kind:'sealGuard',level:14,role:'A2',look:[40,46]});
k.actor('yard-human',[46,45],{kind:'human',level:14,role:'A1',look:[24,47]}).actor('yard-ghost',[52,49.6],{kind:'ghost',level:14,role:'A1',look:[30,47]});
k.actor('terrace-archer',[48,29.4,HIGH],{kind:'sealArcher',level:14,role:'B1',look:[38,46]}).actor('terrace-archer-b',[65.6,29.4,HIGH],{kind:'sealArcher',level:14,role:'B1',look:[50,46]}).actor('terrace-guard',[56,30.6,HIGH],{kind:'sealGuard',level:14,role:'B1',look:[56,44]});
k.actor('stair-guard',[74.8,54.6],{kind:'sealGuard',level:14,role:'B2',look:[66,46]}).actor('stair-ledger',[78.6,49.6],{kind:'ledgerGhost',level:14,role:'B2',look:[62,46]});
k.actor('vault-ledger',[70.6,93],{kind:'ledgerGhost',level:14,role:'C1',look:[76,82]}).actor('vault-ledger-b',[58,96.6],{kind:'ledgerGhost',level:14,role:'C1',look:[74,88]}).actor('vault-ghost',[66,95],{kind:'ghost',level:14,role:'C1',look:[76,84]});
k.actor('vault-guard',[54.4,94.6],{kind:'sealGuard',level:14,role:'C2',look:[72,92]}).actor('vault-guard-b',[53.6,99.4],{kind:'sealGuard',level:14,role:'C2',look:[72,94]});
k.actor('deep-shade',[36,95.4],{kind:'shade',level:14,role:'C3',look:[50,97]}).actor('deep-ledger',[38.6,94],{kind:'ledgerGhost',level:14,role:'C3',look:[50,97]});
k.spawn('from-dock/0',[101,90],{kind:'sealGuard',level:14,role:'S1'}).spawn('from-dock/1',[99.8,84.9,2],{kind:'sealArcher',level:14,role:'S1'}).spawn('from-dock/2',[94,94],{kind:'ghost',level:14,role:'S1'}).spawn('from-dock/3',[97.4,89.6],{kind:'human',level:14,role:'S1'});
const CROPS=[...plots.map(([poly])=>({kind:'rice',poly})),{kind:'reed',poly:[[4,58],[7,58.6],[22,60],[22,63.4],[8,63],[4,61]]},{kind:'reed',poly:[[-3,50.6],[.8,50.6],[1,57.4],[-1.6,58]]},{kind:'sasa',poly:[[101,63],[112,62],[112,76],[101,76]]},{kind:'sasa',poly:[[-15,14],[-4,14],[-4.4,24],[-15,26]]},{kind:'stubble',poly:[[102.6,24],[108,22],[109,28],[103.4,29.6]]}];
k.rest([95,6.4,11.6],{name:'문서고 담 밑',size:7});
k.walk('start','yard','door','stairs','store-foot','desk','exit').walk('yard','archive-front','garden','door').walk('desk','trace-tags').walk('start','trace-vat').walk('door','trace-school').walk('garden','trace-blocks').walk('desk','trace-cell','exit').walk('start','trace-tags');
await k.build();

// The kit writes the worn ways and the sown ground of a chapter under the open sky by itself; this one has a cave too.
const dry=process.argv.includes('--dry');
if(!dry)fs.writeFileSync(new URL('../../../src/rebirth/act3/lands/02.mjs',import.meta.url),`// Written by topview/editable/cte/act3-02/build.mjs. World metres: x east, y south.\nexport default ${JSON.stringify({ways:k.land.trails.filter(t=>t.line.every(p=>p[1]<80)).map(t=>t.line.filter((_,i)=>i%3===0||i===t.line.length-1).map(q=>[+q[0].toFixed(2),+q[1].toFixed(2)])),carts:[],crops:CROPS})};\n`);
