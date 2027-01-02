// 25장 · 물 아래 묶인 이름. Masons cut a store under a town: a granite quay to the south, a
// quarry up the west side, a vault to the north. To the east they broke into the rock's own
// caves and left them. Then the water rose. A lane with its house stands on the bottom, the
// crown of an older vault has come down in the middle and lets the moon in, and the water
// that the spring still gives runs level through the air.
import {chapter,form} from '../act2-kit/kit.mjs';
import {blockwork,joints,rimstone} from '../landform/landform.mjs';
import {flowstone} from '../landform/relief.mjs';
import {street,face as toward} from '../landform/street.mjs';
const {smooth,lerp,fbm,nearest,curve,footprint,clamp}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const SOUTH=2,PIER=3.6,EAST=3,FAR=8.4,GUT=10,HALL=12.4,SPRING=8.8;
const k=chapter({stage:25,title:'물 아래 묶인 이름',size:[124,116],play:[8,10,116,105],cave:true,campaign:{behaviors:{
  'pier-archer':keep('window',7),'pier-archer-b':keep('window',7),'pier-guard':keep('window',6),
  'east-drowned':wait(12,'hunt','east'),'east-drowned-b':wait(12,'hunt','east'),'east-ghost':wait(13,'hunt','east'),
  'gutter-lantern':keep('gutter',9),'gutter-shade':wait(13,'hunt','gutter'),
  'far-guard':keep('far',9),'far-guard-b':keep('far',9),'far-archer':keep('far',12),
  'hall-mourner':wait(12,'hunt','hall'),'hall-guard':keep('corridor',9)}}});

k.cave('store',{floor:0,wall:32,shape:[{line:[[19,93,11],[50,95,11],[78,94,11],[95,92,10]]},{line:[[27,72,16],[38,64,19],[60,60,20],[76,60,15]]},{line:[[95,61,13],[95,74,11.4]]},{line:[[24,42,11.6],[56,34,14],[90,36,12.6]]},{line:[[56,24,8],[56,14,5],[56,9.4,4.4]]},{line:[[110,95,5.8]]},{line:[[99,31,3.2],[105.4,21,6.4]]}],soft:5,
  roof:{neck:5,hall:9.5,skylights:[{at:[63.4,56.4],r:2.9,long:1.3}],domes:[[62,57,17,25],[38,68,13,15],[56,32,10,11],[26,46,8,10],[91,36,8,9.4],[96,64,10,12],[105.4,20.4,6.6,9.4],[86,82,9,8]],
    press:[{line:[[30,103],[29,92],[27,84]],half:2.2,clear:6},{line:[[74,88],[82,72],[84,56]],half:3,clear:7}],columns:[[20.4,57.4,1.4],[65,102.6,1.2],[88.4,99.4,1.3],[49.4,59.6,1.7],[80.4,63.4,1.9]],teeth:44,pillars:4}});

// The quay, as they cut it: a road two metres over the water, a loading floor above it, a landing below, and one slip let in for boats.
k.shelf('south',[56,95.4,SOUTH],{shape:[{line:[[18,94.6,5.6],[36,96,5],[56,95.6,5],[70,99.8,2.8],[81,95.6,5],[93,94.4,5.2]]}],lip:1.2,exact:true});
k.shelf('stage',[41,86.4,.5],{shape:[{line:[[33,86.4,2.9],[49,86.6,2.9]]}],lip:1,exact:true}).shelf('loft',[48,100,3.2],{shape:[{polygon:[[43,98.4],[53.6,98],[54.4,102],[42.6,102.4]]}],lip:1,exact:true});
k.trail('quay-steps',[[26.2,91.2,SOUTH],[28.4,88.4,1.3],[31.4,86.8,.5]],{half:1.6,shoulder:1,paved:true});
k.trail('to-kiln',[[96,94.6,SOUTH],[102,95,1.5],[106,95,1.2]],{half:1.8,shoulder:1.6}).shelf('kiln',[110,95,1.2],{r:4.4,lip:1.6});

k.shelf('pier',[60.6,66,PIER],{shape:[[60.4,67,4.8],{line:[[57.6,63,3],[66.6,61,3.4]]}],lip:1.1}).shelf('east',[96,64,EAST],{shape:[{line:[[95,60,8],[96.2,70,8]]}],lip:1.4,exact:true});
k.shelf('far',[90,36,FAR],{shape:[{line:[[84,36,6.2],[96,36,6.2]]},{line:[[88,31,5],[95,31,5]]}],lip:1.3,exact:true}).shelf('gutter',[26,44,GUT],{shape:[{line:[[22,46,6],[31,41,6]]}],lip:1.3,exact:true}).shelf('hall',[56,28,HALL],{shape:[{line:[[49,30,6.4],[63,30,6.4]]},{line:[[56,28,6],[56,16,4.2]]}],lip:1.3,exact:true});

// Up the west side goes the quarry, and with it the stair: past the bench where the last stone was marked and never split.
k.trail('west-stair',[[17,92,SOUTH],[13.4,84,3],[12.6,74,5],[13.6,64,7],[17,55,9],[21,48,GUT]],{half:1.8,shoulder:1.4,paved:true});
k.shelf('bench',[19.4,65,7],{shape:[{line:[[16,65.4,2.4],[21.9,64.2,2.9]]}],lip:.9,exact:true});
k.trail('gut-hall',[[31.4,41,GUT],[37.4,38.6,10.6],[42.4,34.4,11.7],[46,31.6,HALL]],{half:1.7,shoulder:1.8});
k.trail('east-stair',[[100,57,EAST],[106,51.4,4.6],[106.5,48.6,5.32],[106.3,45.8,5.38],[105.8,42.6,6.8],[99,37.6,FAR]],{half:1.8,shoulder:1.6,paved:true});

// The ways nobody cut for walking. Through the flooded floor among the tied goods; behind the jars, up a drain; down to a ledge
// at the water; from the check room into the rock where the spring is, and on behind the wall to the hall.
k.trail('wade',[[83.6,90.6,SOUTH],[83.8,87.4,.4],[84.8,83.4,-.28],[91,81.6,-.28],[97.6,81.6,-.28],[102.6,80.2,-.26],[105.8,77.2,.8],[105.6,73.8,2.1],[103.6,70.6,EAST]],{half:1.5,shoulder:1.3});
k.tunnel('jar-drain',[[112.6,91.6,1.2],[113.2,85.6,1.5],[112,79.4,2],[108.4,74.8,2.6],[103.6,71.6,EAST]],{half:1.05,height:2.6,thick:2});
k.trail('ledge-way',[[89,54.6,EAST],[86.6,50.8,1.8],[83.4,48.4,.8],[80,47.4,.55]],{half:1.2,shoulder:1}).shelf('ledge',[78.6,47.2,.55],{shape:[{line:[[76.4,47,2],[80,47.4,2.2]]}],lip:.9});
k.trail('spring-way',[[95.6,33.6,FAR],[99.2,30.6,8.5],[102.4,26.8,8.7],[104.4,23.6,SPRING]],{half:1.3,shoulder:1.2}).shelf('spring',[104.6,22,SPRING],{r:4.4,lip:1.6});
k.tunnel('spring-drain',[[100.4,20.4,8.9],[94,17.6,9.4],[86,16.8,10.1],[78,17.8,10.8],[71,21,11.9],[65.4,25.6,HALL]],{half:1.05,height:2.7,thick:2.2});

// The race was brought along the pass in a trench cut a man deep.
// Black water. Along the quay it stands against cut stone; the rest of its shore the rock made.
k.pond('black',{shape:[{polygon:[[27,83],[23.8,76],[26,67],[25,59],[31.6,54],[40,52],[45.6,46.4],[54,45],[62,46.4],[67,43],[74,45.4],[79,50.6],[84.6,51.6],[84,58],[80.6,65],[84,71],[86,76],[95,77.4],[100,77.6],[104.4,78.6],[104.6,81.6],[99.6,83.4],[96.4,86.6],[86,87.6],[77,86],[73,87.6],[73,95.6],[67.4,95.6],[67,88],[57,87.8],[54,83],[44,82.8],[36,82.4]]}],level:0,depth:5.6,shore:2,flow:[.03,-.05]});
k.pond('race',{shape:[{line:[[20,38,1],[24,37.4,1.1],[28.4,37.6,1],[32.8,35.8,.95],[36.6,32.4,.95],[41.4,29.8,.95]]}],level:9.72,depth:.42,shore:.8,flow:[.4,0]});
k.pond('spring-pool',{shape:[[107.6,19.4,2.2],[104.8,17.2,1.7]],level:8.5,depth:1.3,shore:1.4,flow:[-.1,.05]});
// It runs over into the check room; on the stair, something thinner has been running long enough to leave stone; on the quay a drain still works.
k.pond('rill',{shape:[{line:[[100.9,24.4,.5],[99.6,26.6,.55],[97.4,29,1.15],[95.4,31.4,.7]]}],level:8.22,depth:.3,shore:.7,flow:[-.25,.3]});
k.pond('seep',{shape:[{line:[[107.8,46.6,1],[106.4,47.1,.85],[103,47.7,.8]]}],level:5.2,depth:.26,shore:.7,flow:[-.3,.05]});
k.pond('drain',{shape:[[61,101.2,1.3],{line:[[61,100.6,.6],[61.3,96.6,.5],[62.4,92.6,.5]]}],level:1.84,depth:.3,shore:.6,flow:[.05,-.35]});

// The stair they came down goes on down. At its foot a lane, a yard, a house: the floor there is level, and so is the water over it.
const STREET=-5.7,DOWN=[20.6,89],U=[.52,-.854],lane=curve([[28.4,76.4,0,2],[33,75.6,0,2.2],[41,76.6,0,2.4],[48,72,0,2.4],[53,63,0,2.2]],.8);
const yard=footprint([{polygon:[[29,65],[34,61],[46,62],[49,68],[46,76],[31,77.4]]}],2);
// West of the water the quarry comes down to it: square ledges as high as a man's chest, low enough to look over all the way up.
const face=joints({yaw:84,size:[4.4,2.9],vary:.4,bend:.5,skew:5,merge:.3,seed:293});
k.touch((x,y,z,q)=>{const w=smooth(x,14.6,15.6)*smooth(x,27.4,26.4)*smooth(y,67.4,68.6)*smooth(y,84.6,83.4)*smooth(q.way,.2,1);if(w<=0)return z;
  const b=face(x,y),[a,c]=b.center,way=7-(c-64)*.2;let t=Math.round(lerp(way-.4,-3,clamp((a-15.2)/9.6)**.8+(b.pick(1)-.5)*.16)/1.5)*1.5+(b.pick(2)-.5)*.2;if(t>-1.8&&t<.5)t=b.pick(3)<.4?.6:-1.8;return lerp(z,Math.min(t,way+.4),w);});
k.touch((x,y,z,q)=>{
  // Under the flooded goods floor one can still feel the paving.
  const w=(fbm(x*.3,y*.3,3,249)-.5)*5,flat=smooth(x+w,75.4,78)*smooth(y+w*.6,74.4,76.6)*(1-smooth(x,106,107.4));
  if(flat>0&&z<-.3)z=lerp(z,-.3+(fbm(x*.4,y*.4,2,251)-.5)*.12,flat);
  const n=nearest(lane,x,y),d=Math.min(n.d-n.row[3],yard(x,y));
  if(d<2.4&&z<0&&x<56)z=d<=0?STREET:Math.min(z,STREET+d*1.9);
  const s=(x-DOWN[0])*U[0]+(y-DOWN[1])*U[1],t=Math.abs((x-DOWN[0])*-U[1]+(y-DOWN[1])*U[0]);
  if(s>-1.6&&s<15.4&&t<4.6){const step=lerp(SOUTH,STREET,clamp(s/14.88))-.5;if(s<3&&t>3.2)z=Math.max(z,SOUTH);z=t<3.4?s<.3?SOUTH:step:lerp(step,z,smooth(t,3.4,4.2));}
  return z;});
// Goods were set on dry islands when the first water came.
const isles=[[79.4,83,1.9,1.5,.95,.2],[88,78.9,2.4,1.5,.8,-.3],[89.6,85,2.2,1.4,1.05,.1],[95,84.6,1.8,1.9,.85,.5]];
k.touch((x,y,z)=>{for(const [a,b,rx,ry,top,yaw] of isles){const c=Math.cos(yaw),s=Math.sin(yaw),u=(x-a)*c+(y-b)*s,v=-(x-a)*s+(y-b)*c,e=Math.max(Math.abs(u)-rx,Math.abs(v)-ry);if(e<.7)z=lerp(Math.max(z,top),z,smooth(e,.1,.7));}return z;});
// The north side was the working face. It goes down to the water in blocks as high as a man, some of them out in the water by themselves.
const brink=curve([[24.6,62],[26.6,58],[32,54.4],[40,52],[45.6,46.8],[54,45.2],[62,46.4],[67,43.6]],.7),cuts=joints({yaw:-14,size:[4.2,3],vary:.5,bend:.8,skew:7,merge:.3,seed:271});
const block=(x,y)=>{const b=cuts(x,y),[a,c]=b.center,n=nearest(brink,a,c),[dx,dy]=n.dir,l=Math.hypot(dx,dy)||1,s=((a-n.row[0])*-dy+(c-n.row[1])*dx)/l,T=lerp(9.6,12,smooth(a,34,48)),u=(s+3)/7.4+(b.pick(1)-.5)*.42;return s>5.4||n.d>6?null:Math.round(lerp(T,-3.2,clamp(u))/1.7)*1.7+(b.pick(2)-.5)*.3;};
k.touch((x,y,z,q)=>{if(x<25||x>68||y>66||y<42)return z;const n=nearest(brink,x,y);if(n.d>5.5)return z;let t=block(x,y);if(t===null)return z;if(t>-1.8&&t<.5)t=-1.8;
  const w=smooth(q.way,.5,1.6);return z<9&&t>z?lerp(z,t,w):t<z&&t>z-7?lerp(z,Math.max(t,z-7),w*.9):z;});
// Two places stand in the water and keep their edges: the crown of the old vault, and a ledge under the cliff.
const crown=footprint([[60.4,67,5.2],{line:[[57.4,63,3.2],[67,61,3.8]]}],2.4),shelfRock=footprint([{line:[[76.2,47,2],[80,47.4,2.2]]},{line:[[80,47.4,1.6],[84,48.6,1.4]]}],1.6);
k.touch((x,y,z)=>{const w=(fbm(x*.42,y*.42,3,263)-.5)*1.1,a=crown(x,y),b=shelfRock(x,y);
  if(a<3.2)z=a<0?lerp(PIER,Math.max(z,PIER),smooth(a,-.8,0)):Math.max(z,lerp(PIER,-5.6,smooth(a+w*smooth(a,0,1),.25,3)**.7));
  if(b<2.4)z=b<0?(z<.55?.55:z):Math.max(z,lerp(.55,-5.6,smooth(b+w*smooth(b,0,1),.2,2.2)**.7));
  return z;});
// The ramp they rolled the bales down, worn at the edges.
k.touch((x,y,z)=>{const e=Math.abs(x-84)-1.9;if(e>1.2||y<85||y>91.4)return z;return lerp(lerp(-.3,SOUTH,clamp((y-85.4)/5.4)),z,smooth(e,0,1.2));});
// What fell from the vault lies in a cone under the hole, out of the water on every side.
k.touch((x,y,z,q)=>{const d=Math.hypot((x-63.6)/1.15,y-56.6),r=d+(fbm(x*.33,y*.33,3,257)-.5)*2.4;return r<9?Math.max(z,lerp(4.9,-5.6,smooth(r,1.2,9)**.8)+(fbm(x*.7,y*.7,2,259)-.5)*.5*smooth(y,60.4,58.8)):z;});

// No spur of rubble left between the stair and the landing, and no puddle the lake does not reach.
k.touch((x,y,z)=>{if(x>26.6&&x<33&&y>80&&y<87.6&&z>.5)z=lerp(z,.5,smooth(x,26.6,28)*smooth(x,33,32)*smooth(y,87.6,86.4));for(const [a,b] of [[44.4,47.6],[27.6,86],[75.6,86.8],[92.6,86.4],[97.6,84.8],[87.4,87.4]])if(z<.2&&Math.hypot(x-a,y-b)<1.5)z=.2;return z;});
// The back wall of the quay is cut stone too. One bay for goods, one that has come down over the road, one with a drain at its back.
const bays=[[29,34.6],[58.8,63.2]];
k.touch((x,y,z,q)=>{if(x<26||x>66||y<97||y>106)return z;
  const bay=Math.max(...bays.map(([a,b])=>Math.min(x-a,b-x)))+.4,loft=x>42&&x<57.6,back=smooth(y,99.4,100.1);
  if(!loft){const edge=smooth(x,26,27.6)*smooth(x,66,64.6);z=lerp(z,bay>0&&y<104?q.wet<.6?z:SOUTH:Math.max(z,lerp(SOUTH,5.4+Math.round(fbm(x*.2,3,2,301)*3)*.7,back)),edge*smooth(y,98.4,99.2));}
  if(x>55.6&&x<58.8&&y<102&&z>SOUTH)z=lerp(SOUTH,z,smooth(y,101,102));
  if(x>35&&x<42.6){const d=Math.abs(x-38.6)/3.6,h=lerp(5.2,SOUTH,smooth(104.4-y+(fbm(x*.5,y*.5,3,307)-.5)*3,0,6.6))-d*d*1.1;z=Math.max(SOUTH,y>99.2?Math.min(z,Math.max(h,SOUTH)):h);}
  return z;});
// A cleft in the brink that nobody could climb out of is choked with its own rubble.
k.touch((x,y,z)=>{const d=Math.hypot(x-29.8,y-49.4);return d<2.2&&z>6&&z<8.8?lerp(8.8,z,smooth(d,1.1,2.2)):z;});
// The loading floor comes out level with the head of its steps.
k.touch((x,y,z)=>{const e=Math.max(51.8-x,x-54,98.9-y,y-101.4);return e<1.6&&z<3.2?lerp(3.2,z,smooth(e,0,1.6)):z;});
// The landing has lost two of its edge stones and a corner.
k.touch((x,y,z)=>{const cut=(a,b,c,d,to)=>{const e=Math.max(a-x,x-b,c-y,y-d);if(e<.5&&z>to)z=lerp(to,z,smooth(e,-.1,.5));};
  if(y<88&&z<.8){cut(38.6,40.6,82,85,-1.8);cut(30.4,31.8,82,84.4,-1.8);if(x>48&&x<54&&y<87)z=Math.min(z,lerp(.5,-1.6,clamp((x-48.6)/3)*clamp((87-y)/2.6)));}return z;});
// Flags four paces long, trodden for a hundred years, no two level: silt has found every joint.
const flags=joints({yaw:3,size:[3.8,2.5],vary:.5,bend:.3,skew:3,merge:.2,seed:311});
k.touch((x,y,z,q)=>{if(z<1.85||z>2.15||y<88.6||y>96.4||x<14||x>97)return z;const b=flags(x,y);return z+(-b.pick(4)*.09-(b.edge<.42?.07:0))*smooth(q.wet,.6,1.6);});
// East, nothing was cut. The water made a bowl at the end of the flooded floor and pans up out of it.
let here=0;const pans=rimstone(()=>here,{rise:.42,wander:.5,reach:.13,lip:.07,face:.22,seed:313});
k.touch((x,y,z)=>{const d=Math.hypot(x-102.4,y-80.4),e=Math.hypot(x-105.4,y-77.2);if(Math.hypot(x-100.2,y-77.6)<1.5)return Math.min(z,-3.4);if(d<9)z=Math.min(z,lerp(-.28,Math.max(z,3),smooth(d,3.1,9)));if(e<5.4&&z>-.1&&z<3){here=z;z=lerp(pans(x,y,z),z,smooth(e,3.6,5.4));}return z;});
// Treads two paces deep, cut in the quarry's own floor.
k.touch((x,y,z,q)=>{const w=smooth(x,16.6,15.4)*smooth(q.way,.9,.2)*smooth(z,2.1,2.5)*smooth(z,6.9,6.5);if(w<=0||y<56||y>90)return z;const t=z/.42,n=Math.floor(t);return lerp(z,(n+smooth(t-n,.5,1))*.42,w);});
// The pass over the brink looks out on all of it.
k.touch((x,y,z,q)=>{const w=smooth(x,33.6,35.4)*smooth(x,47.4,45.6)*smooth(y,34.2,35.6)*smooth(y,45.6,44.6);if(x>30.4&&x<41&&y>30.6&&y<39.4&&z>10.5&&q.wet>.9)z=lerp(z,10.5,smooth(x,30.4,31.6)*smooth(x,41,39.4)*smooth(y,31,32)*smooth(q.wet,.9,1.5)*smooth(q.way,-.2,.6));return z>10.9?lerp(z,Math.max(10.7,Math.min(z,10.9+(x-37)*.12)),w*smooth(q.way,.1,.8)):z;});
// They left one rib of the hill standing in the check room; the queue went round it.
k.touch((x,y,z)=>{const u=(x-86)*.94+(y-40.4)*.34,v=-(x-86)*.34+(y-40.4)*.94,e=Math.hypot(u/2.5,v/1.15)+(fbm(x*.6,y*.6,2,317)-.5)*.3;return e<1.4?Math.max(z,lerp(FAR+1.35+(u>.2?.0:-.55),z,smooth(e,.75,1.3))):z;});
// The last vault is shut from rock to rock. Behind the door the stair goes on down.
const DEEP=[56,14.6];
k.touch((x,y,z)=>{const a=Math.abs(x-56);if(y>17.4&&y<22.8&&a>4.9&&a<10.5)z=Math.max(z,lerp(z,17.6,smooth(a,4.9,5.7)*smooth(y,17.4,18.6)*smooth(y,22.8,21.9)));
  if(y<4.4&&a<9)return a<2.6&&y>1.2?HALL-3.84:Math.max(z,20);if(y<DEEP[1]&&a<4.6){const s=DEEP[1]-y,step=lerp(HALL,HALL-3.84,clamp(s/7.44))-.5;z=a<3.4?s<.3?z:step:s<8?Math.max(step,lerp(step,Math.max(z,HALL),smooth(a,3.4,4.3))):z;}return z;});
// Quarry benches: the face went back a block at a time.
k.field((z,{nx,ny,X,Y,way})=>{const old=Float64Array.from(z),at=(x,y)=>{const i=clamp(Math.round((x-X(0))/.8),0,nx-1),j=clamp(Math.round((y-Y(0))/.8),0,ny-1);return old[j*nx+i];};
  const face=blockwork(at,{rise:1.5,size:[3.4,2.4],yaw:86,settle:.45,seed:253}),drip=flowstone({line:[[73,38,2],[74,41.4,2.6],[74.6,46,3]],rise:3,lobe:1.3,spread:.6,seed:4}),drip2=flowstone({line:[[110.4,14.6,2],[108.6,17,2.4],[107,19.6,2.6]],rise:2.6,lobe:.9,spread:.5,seed:9}),drip3=flowstone({line:[[107,62,2.2],[104.4,63.4,2.6],[101.6,65,2.4]],rise:3.4,lobe:1.1,spread:.6,seed:12}),drip4=flowstone({line:[[113,42.8,2],[112.4,46.4,2.4],[111,50,2]],rise:3.6,lobe:1.2,spread:.7,seed:15});
  for(let q=0;q<z.length;q++){const x=X(q%nx),y=Y((q/nx)|0),w=smooth(way[q],.3,1.4);
    if(x<27&&y>50&&y<90)z[q]=lerp(z[q],face(x,y,z[q]),w*smooth(y,50,54)*smooth(y,90,86)*smooth(x,27,24));
    if(x>66&&x<82&&y>34&&y<50)z[q]=drip(x,y,z[q],{way:way[q]});
    if(x>102&&y>40&&y<54)z[q]=drip4(x,y,z[q],{way:way[q]});if(x>98&&y<28)z[q]=drip2(x,y,z[q],{way:way[q]});if(x>96&&y>56&&y<72)z[q]=drip3(x,y,z[q],{way:way[q]});}});

// Set paving only where somebody lived or prayed over it: the drowned lane, and the vaults. Elsewhere bare cut rock, and what the water left on it.
k.paint((x,y,q,m)=>{
  if(q.slope>31)return 'cave-sediment';
  const n=q.noise,f=fbm(x*.16+3,y*.16,3,283)-.5,fray=(fbm(x*.9,y*.9,2,287)-.5)*3.4;
  const under=q.z<-5.5&&x<56,vault=y<37&&y>15&&x>42&&x<70&&q.z>12.2&&q.z<12.6&&Math.abs(x-56)<4.2+f*4+fray,old=y<70&&y>58&&x>54&&x<71&&q.z>3&&q.z<4&&f+fray*.05>.02;
  return (under||vault||old)&&n<.27?'slate-weathered':'cave-sediment';});

// Slabs laid side by side on stone legs, a bay at a time.
const deck=(id,[ax,ay,az],[bx,by,bz],n,asset)=>{k.plan.bridges.push({id,start:[ax,ay],end:[bx,by],z:[az,bz],width:2.8});for(let i=0;i<n;i++){const t=(i+.5)/n;k.work(id+(i?'-'+i:''),[lerp(ax,bx,t),lerp(ay,by,t)],lerp(az,bz,i/n)+.03,{slabs:[asset]},{face:[ax+(ax-bx)*9,ay+(ay-by)*9],floor:true,part:id});}};
deck('pier-bridge',[58.6,90.4,SOUTH],[60,71.8,PIER],4,'act3-slab-span');deck('slip-bridge',[74.7,94,SOUTH],[65.4,94,SOUTH],2,'act3-slab-span-level');
for(const [i,[x,y,yaw,z=2.04]] of [[36.4,84.3,91,.53],[45.2,84.4,88.4,.53],[17.8,90.8,148.7],[20.28,92.3,328.7],[33.6,93,88.6],[38.4,93.2,271],[43.2,93.35,89.6],[36.6,96.2,90],[63.04,94,270],[58.36,94.05,90],[77.06,94,90],[81.74,94.05,270]].entries())k.work('edge-'+i,[x,y],z,{slabs:['act3-slab-span-level']},{yaw,floor:true,part:'edge'});
const sunk={pad:false,airborne:true,z:STREET+.03};
k.prop('house-under','act3-tile-house',[38,68.6],{face:[36,86],...sunk}).prop('house-lamp','act3-paper-lamp',[33.6,73.6],sunk).prop('house-jars','cave-jar',[43.4,72.8],sunk).prop('house-tree','land-winter-persimmon',[45.4,68.4],sunk);
for(const [i,[x,y,yaw,kind]] of [[31.2,71,88,'b'],[31.6,67.8,82,'worn'],[47.4,71.4,100,'b'],[34.6,75,2,'worn'],[43.2,75.2,-4,'fallen']].entries())k.prop('house-wall-'+i,'act3-yard-wall-'+kind,[x,y],{yaw,...sunk});
const on=(s,t)=>[DOWN[0]+U[0]*s-U[1]*t,DOWN[1]+U[1]*s+U[0]*t];
for(const i of [0,1])k.work('drown-'+i,on(3.72+i*7.44,0),SOUTH-3.84*(i+1),{stone:['act3-sunk-stair']},{face:on(60,0),floor:true,part:'drown'});
// Its lamps were lit when the water came up.
for(const [i,[s,t,z]] of [[7.9,2.2,SOUTH-7.9*.516+.24],[16.6,-1.6,STREET+.3]].entries())k.prop('drown-lamp-'+i,'act2-lantern-post',on(s,t),{pad:false,airborne:true,z});
k.work('deep-stair',[DEEP[0],DEEP[1]-3.72],HALL-3.84,{stone:['act3-sunk-stair']},{face:[56,-40],floor:true,part:'deep'});

// The lane had neighbours. They stood as high as the town above let them, so the water came to the third floors and no further:
// one steps off the landing into an inn's top gallery, and a watch-house still looks over the pier of the fallen vault.
const {town,climb,flight,plank}=street(k);
town('q-inn','act3-inn',[42.4,79.1,STREET],toward(180));climb('q-inn','roof');
town('q-store','act3-three-store',[41.8,61.9,STREET],toward(90));town('q-corner','act3-three-corner',[31.4,61.4,STREET],toward(60));climb('q-corner');
town('q-watch','act3-tower',[50.9,66.2,STREET],toward(90));flight('q-watch-top','q-watch','top','right',0,2.65,6.2);
town('q-under-a','act3-two-board',[51.4,76.6,STREET],toward(150));town('q-under-b','act3-low-hut',[36.2,80.2,STREET],toward(165));town('q-under-c','act3-low-hut',[50.4,60.6,STREET],toward(-60));
// Whoever came back for their goods laid planks from roof to roof.
plank('q-over-a',[50.4,71.3,.42],90,1.62);plank('q-over-b',[46.4,65.7,.57],-51,1.7);
plank('q-over-c',[46.1,64.2,3.27],-38,1.85);plank('q-over-e',[53.95,68.3,3.4],0,.55);k.prop('q-over-f','act3-roof-plank',[45.45,82.3],{yaw:90,axes:[.6,1,1],pad:false,airborne:true,floor:true,z:.57,part:'edge'});plank('q-over-d',[36.8,61.4,3],0,1.75);
// Posts driven in pairs: to stand at one is to stand at the other.
for(const [id,at,face] of [['stake-east-a',[86,90.6],[96,80]],['stake-east-b',[92,69.6],[80,80]],['stake-gut-a',[56.4,62.4],[40,50]],['stake-gut-b',[30.6,45.4],[50,60]],['stake-hall-a',[82.6,39.6],[66,34]],['stake-hall-b',[65.6,32.6],[80,40]]])k.prop(id,'act3-stake',at,{face});

k.prop('east-store','act3-storehouse',[98.3,56.4],{face:[96,74]}).prop('far-room','act3-watch-room-cold',[92,30.6],{face:[95.4,43.6]}).prop('gut-house','cave-lean-house',[21,41.4],{face:[28,48]}).prop('gut-wheel','act2-sluice-wheel',[27.4,41.6],{face:[27,50]});
// They built it as they built the ice stores: ribs of granite, and the hill on top. The first such vault is the one that fell.
for(const [i,y] of [30.4,26.8,23.2].entries())k.work('rib-'+i,[56,y],HALL,{stone:['act3-ice-arch']},{face:[56,60],part:'rib'});
k.work('old-rib-0',[63.2,59.4],PIER,{stone:['act3-ice-arch-broken']},{face:[62,90],part:'old-rib'});
k.prop('moon-tree','act3-maple-red',[63.8,56.6],{pad:false,roof:false});
for(const [i,[x,z]] of [[43,2],[49,2],[53.6,2],[79.4,2],[91,2]].entries())k.work('quay-'+i,[x,i<3?90.6:88.9],z-1.9,{stone:['act3-revet-low']},{face:[x,60],floor:true,part:'quay'});
k.work('loft-steps',[55.3,100],SOUTH,{stone:['land-field-steps-low']},{face:[80,100],floor:true,part:'quay'});
k.work('rib-3',[56,21.3],HALL,{stone:['act3-ice-arch']},{face:[56,60],part:'rib'}).work('end-wall',[56,20.72],HALL,{stone:['act3-end-wall']},{face:[56,60],part:'end'});
k.work('deep-gate',[56,5.3],HALL-3.84,{stone:['cave-stone-gate-open']},{face:[56,40],part:'deep'});
k.twin('hall-gate',['cave-stone-gate-closed','cave-stone-gate-open'],[56,20.3],{face:[56,40],flag:'open'});
// The race went out over the brink in a wooden trough. The trough is broken. The water has not noticed.
for(const [i,[x,y]] of [[35.6,46.4],[39.8,50.6]].entries())k.work('flume-'+i,[x,y],GUT+.3-i*.3,{part:['act3-flume'+(i?'-broken':'')]},{face:[x-7,y+7.1],part:'flume'});
k.prop('goods-a','act3-goods-a',[89.8,62.4],{yaw:20}).prop('goods-b','act3-goods-b',[101.6,66],{yaw:-30}).prop('goods-c','act3-goods-a',[95.6,75],{yaw:70}).prop('goods-d','act3-goods-b',[63.4,68],{yaw:10}).prop('goods-e','act3-goods-a',[57.1,67.2],{yaw:-24}).prop('goods-f','act3-goods-b',[90.6,40.6],{yaw:40}).prop('goods-g','act3-goods-a',[45.4,100.2],{yaw:8}).prop('goods-h','act3-sack-stack',[50,100.6],{yaw:-6}).prop('goods-k','act3-goods-b',[80.4,98.4],{yaw:-12});
k.lay(k=>{for(const [i,[asset,x,y,yaw]] of [['act3-goods-a',79.6,83,24],['act3-sack-stack',88,78.9,-17],['act3-goods-a',88.6,85,70],['act3-goods-b',90.9,84.9,8],['act3-goods-b',95,84.7,30]].entries())k.prop('isle-'+i,asset,[x,y],{yaw,pad:false});});
k.prop('tags','act3-tag-rack',[93.6,65.6],{face:[90,74]}).prop('spoons','act3-spoons',[99.6,71.4],{face:[92,74]}).prop('shelf-far','act3-bookshelf-b',[85.6,31.4],{face:[86,44]}).prop('hoist','cave-hoist',[76.4,97.6],{yaw:0}).prop('cart','act3-load-cart',[24.4,97],{yaw:80}).prop('kiln-jars','act2-jars',[110.4,92.8],{yaw:20}).prop('kiln-jars-b','act2-jars',[107.4,97.8],{yaw:-50}).prop('last-table','act3-soban',[111.6,97.4]);
k.lay(k=>{for(const [i,[a,x,y]] of [['act3-goods-b',105.6,78.6],['act2-sent-lamp',86.6,16.2],['cave-oil-lamp',112.2,82.4],['act2-sent-lamp',108.4,48.4],['cave-stalagmite',109.2,44.6],['cave-stalagmite',109.6,49.6]].entries())k.prop('drain-lamp-'+i,a,[x,y],{pad:false,airborne:true,z:k.ground(x,y)+.02});});
k.prop('bench-tools','act2-tools',[17.6,66.6],{yaw:30,pad:false}).prop('ledge-lamp','act2-sent-lamp',[76.4,46.6],{yaw:20,scale:1.5,pad:false}).prop('ledge-lamp-b','act2-sent-lamp-out',[77.4,46.2],{yaw:70,scale:1.5,pad:false}).prop('spring-bowl','act3-soban',[104,21],{pad:false});
for(const [i,[x,y]] of [[29.4,92.6],[50,91.8],[80,97],[64.4,63.4],[90.6,59],[102.6,62.4],[97,41.4],[24.4,40.2],[50,33.8],[62,24.6],[107.6,92.6],[18,63.6],[102.8,22.3],[93.4,71.8],[36.9,36.9]].entries())k.prop('lamp-'+i,i%3?'act2-lantern-post':'act3-paper-lamp',[x,y]);
k.prop('marked-stone','act2-wedge-block',[22.2,64.6],{yaw:112});
k.crag('fall-a',[37.6,99.6],[2.4,1.7,1.9]).crag('fall-b',[86.4,96.6],[1.9,1.4,1.5]).crag('fall-c',[66.4,65.8],[1.5,1.1,1.1]).crag('fall-d',[57.4,59.8],[1.4,1.2,1.3]);
k.prop('bay-sacks','act3-sack-stack',[32.2,100.9],{yaw:4,roof:false}).prop('far-shelf-down','act3-bookshelf-fallen',[81.4,35.2],{yaw:64});
k.lay(k=>k.prop('jar-mouth','cave-stone-gate-open',[112.9,89.5],{face:[112,99],scale:.62,roof:false,pad:false,airborne:true,z:k.ground(112.9,89.5)+.04}));
k.prop('quay-sacks','act3-sack-bare',[31.4,97],{yaw:20}).prop('quay-door','cave-storage-door',[20.4,99.4],{yaw:10,pad:false}).prop('quay-goods','act3-goods-b',[15.6,97.6],{yaw:60});
k.scatter({id:'fall',of:{'cave-fallen-rock':3,rock_small:2},step:1.4,scale:[.6,1.3],way:[-3,8],slope:[0,34],limit:60,veil:false,density:(x,y)=>Math.hypot(x-63,y-58)<8?.5:x>35&&x<42&&y>96?.8:x>40&&x<100&&y>97?.12:0});
// The spring has been building since before the town: posts, teeth, and one of them grown shut.
k.lay(k=>{for(const [i,[a,x,y,s]] of [['cave-stone-column',102.6,19.2,1.2],['cave-stalagmite',108.3,22.8,1.2],['cave-stalagmite',107.7,24.4,.8],['cave-stone-column',106,25.2,1],['cave-stalagmite',101.8,24.6,.8]].entries())k.prop('grown-'+i,a,[x,y],{scale:s,pad:false,yaw:i*50,airborne:true,z:k.ground(x,y)+.1});});
// Nobody has come back for what the hall was built to send.
k.prop('hall-goods-a','act3-sack-stack',[47.6,29.4],{yaw:78}).prop('hall-goods-b','act3-goods-a',[66.2,27.6],{yaw:30}).prop('hall-rack','act3-tag-rack',[60.4,33.4],{yaw:12});
k.work('flat-boat',[70.2,90.6],-.32,{hull:['act3-ferry']},{face:[90,91],stand:true});
k.hang({on:'store-roof',count:16}).hang({id:'root',of:{'cave-root':1},on:'store-roof',count:22,scale:[1.2,1.6],apart:1,where:(x,y)=>Math.hypot(x-63.4,y-57)<10?1:0}).scree({density:.35}).cavern({density:.5}).fungi({density:.5});

k.anchors({start:[18,94.4],landing:[84.8,92.8],window:[59,67.6],east:[93.6,71.4],gutter:[28,45.6],far:[88,38.6],corridor:[56,26],exit:[56,16],out:'exit',house:[33.4,85.4],
  'east-a':[84.6,91.8],'east-b':[90.6,71],'gut-a':[57.6,63.8],'gut-b':[29.6,47],'hall-a':[81.6,38.2],'hall-b':[64.4,31],wheel:[27.6,43.6],bar:[92,34.4],'over-water':[60,60.6],
  'trace-tags':[92.8,67.4],'trace-jars':[108.6,95.6],'trace-spoons':[98.6,72.8],'trace-shelf':[86,33.4],'trace-bench':[19.6,65.6],'trace-spring':[104.6,22.4]});
k.actor('pier-archer',[60.4,61.8],{kind:'sealArcher',level:16,role:'A2',look:[58,90]}).actor('pier-archer-b',[63.6,64.6],{kind:'sealArcher',level:16,role:'A2',look:[60,90]}).actor('pier-guard',[60,69.6],{kind:'sealGuard',level:16,role:'A2',look:[58,90]});
k.actor('shore-ghost',[42,95],{kind:'ghost',level:16,role:'A1',look:[20,95]}).actor('shore-shade',[48,97.4],{kind:'shade',level:16,role:'A1',look:[20,95]}).actor('shore-drowned',[37,88.4],{kind:'drowned',level:16,role:'A1',look:[20,95]});
k.actor('east-drowned',[97,72.6],{kind:'drowned',level:16,role:'B1',look:[88,72]}).actor('east-drowned-b',[100.4,63],{kind:'drowned',level:16,role:'B1',look:[90,70]}).actor('east-ghost',[95,62.6],{kind:'ghost',level:16,role:'B1',look:[90,72]});
k.actor('gutter-lantern',[31.4,39.6],{kind:'lantern',level:16,role:'B2',look:[18,54]}).actor('gutter-shade',[24.4,45],{kind:'shade',level:16,role:'B2',look:[17,56]});
k.actor('far-guard',[93.6,38],{kind:'sealGuard',level:16,role:'B3',look:[104,44]}).actor('far-guard-b',[96.6,35.6],{kind:'sealGuard',level:16,role:'B3',look:[105,44]}).actor('far-archer',[84.6,35],{kind:'sealArcher',level:16,role:'B3',look:[100,40]});
k.actor('hall-mourner',[52,28.6],{kind:'mourner',level:16,role:'C1',look:[46,32]}).actor('hall-guard',[58,24.6],{kind:'sealGuard',level:16,role:'C1',look:[58,40]});
k.spawn('from-water/0',[36,88],{kind:'drowned',level:16,role:'S1'}).spawn('from-water/1',[57,70],{kind:'drowned',level:16,role:'S1'}).spawn('from-water/2',[91,73.4],{kind:'drowned',level:16,role:'S1'});
k.spawn('from-hall/0',[52,31.6],{kind:'ghost',level:16,role:'S2'}).spawn('from-hall/1',[62,29],{kind:'shade',level:16,role:'S2'}).spawn('from-hall/2',[57,23.4],{kind:'mourner',level:16,role:'S2'});
// Water that runs level: over the middle of the basin to the east, and low before
// the stores back to the west.
k.veil('high-run',[39,51.6],[88,49.6],{z:[7.4,10.6],half:1.5,pull:0,drift:[30,0],until:'turned'}).veil('low-run',[88,79],[66,80],{z:[2.4,5],half:1.4,pull:0,drift:[-26,0],until:'turned'});
k.rest([13,109,3],{practice:false,name:'계단 아래 첫 바닥',size:6});
k.walk('start','landing','window').walk('start','gutter','corridor').walk('east','far').walk('start','house').walk('landing','trace-jars').walk('corridor','exit').walk('landing','trace-tags').walk('trace-jars','trace-spoons').walk('trace-spring','hall-b').walk('far','trace-spring').walk('start','trace-bench');
await k.build();
