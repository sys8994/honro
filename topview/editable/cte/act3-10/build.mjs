// 30장 · 남겨진 길. The river comes round its last bend before the sea road, and the first hard frost has been at it.
// Outside the bend it stands black under a wall of rock with a path cut into it; inside it has laid sand, reeds and a slack
// water that is frozen white. The ferry village climbs the bank between a brook and the pass road. One boat, two crossings.
// Downstream lies half of a bridge of boats: it ends on the bar, and the ice has driven into the gap beyond.
import {chapter,form} from '../act2-kit/kit.mjs';
import {wallrun} from '../landform/town.mjs';
import {street,face} from '../landform/street.mjs';
const {smooth,lerp,fbm,nearest}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const YARD=3.6,QUAY=1.5;
const k=chapter({stage:30,title:'남겨진 길',size:[146,120],play:[8,8,138,110],campaign:{behaviors:{
  'quay-drowned':keep('pier',12),'quay-drowned-b':keep('pier',12),'quay-ghost':keep('pier',14),'quay-shade':wait(14,'hunt','pier'),'yard-human':wait(15,'hunt','yard'),'yard-human-b':wait(15,'hunt','yard'),'yard-hound':wait(16,'hunt','yard'),
  'bar-drowned':wait(8),'west-guard':keep('west',13),'west-archer':keep('west',18),'west-human':wait(13,'hunt','west')}}});

// The rock wall in the north by its large parts: a nose the path goes out round, a hollow it has fallen from, a lesser nose, a slot.
const hump=(x,at,w)=>Math.exp(-(((x-at)/w)**2)),nose=x=>5.4*hump(x,115.4,3.6)+2.6*hump(x,93.4,2.4)-4.4*hump(x,104.6,3.9)-2.6*hump(x,122.2,1.7)-1.2*hump(x,129,3.4)+(fbm(x*.21,6.1,2,43)-.5)*1.6;
// ── The ground. South of the river a bank that gets steeper; west the pass; north the wall the river leans on.
k.form((x,y0,z)=>{const n=fbm(x*.05,y0*.05,3,71)-.5,y=y0>30?y0:y0-(fbm(x*.045,2.3,2,41)-.47)*9*smooth(y0,13,6)*smooth(x,46,52)*smooth(x,98,88)-nose(x)*smooth(y0,24,17),south=-1.9+3.4*smooth(y,58,70)+2.2*smooth(y,72,80)+3.6*smooth(y,90,103)+4.4*smooth(y,102,118);
  const north=2+7*smooth(y,13,5)*smooth(x,34,14)+11*smooth(y,8.8,5)*smooth(x,30,44)*smooth(x,74,58)+5*smooth(y,8,0)*smooth(x,50,70)*smooth(x,96,86)+(9+3*smooth(x,96,130))*smooth(y,9.6-1.4*smooth(x,100,120),4.6)*smooth(x,88,100)+5*smooth(x,92,114)*smooth(y,16.4,13);
  const west=smooth(x,30,10)*(1.6*smooth(y,66,76)+3.4*smooth(y,84,96)+2.2*smooth(y,96,110))+5*smooth(x,8,-3)*smooth(y,60,72);
  const east=smooth(x,124,142)*(1.8*smooth(y,70,86)+2*smooth(y,96,112))+4*smooth(x,139,147)*smooth(y,46,66)+2.4*smooth(x,134,139)*smooth(y,60,69);
  const crown=y<38?(5.5*hump(x,115,4.6)+2.5*hump(x,93,3.2)-3.4*hump(x,104.6,4.2))*smooth(y,8.4,4.4):0;
  return (y<38?north+crown:south+west+east)+n*(y<38?.9:1.3);});
k.grain({relief:1.2,swell:.7,rib:.25,bed:.5});
k.erode({deep:3.4,force:1.5,where:(x,y)=>Math.max(.35*smooth(y,11,6),smooth(y,98,106),smooth(x,14,8)*smooth(y,72,80)),beds:{thick:2.2,hard:.3,soft:1,dip:[.05,.02],fold:2}});
k.dome({at:[10,71],r:[8.4,7],yaw:-12,rise:6.4,sheets:5,seed:61,lean:[.2,-.3]});        // the rock the west road goes round
k.dome({at:[129,71.4],r:[7.6,5.6],yaw:16,rise:3.4,sheets:4,seed:63,lean:[-.2,-.3]});    // the rock the pavilion stands on
k.dome({at:[83.4,76.6],r:[5.2,2.7],yaw:-9,rise:1.9,sheets:2,seed:67,lean:[0,-.3]});     // it was too hard to clear out of the landing
k.dome({at:[36.6,98.6],r:[6.6,5.4],yaw:30,rise:4.2,sheets:4,seed:71,lean:[.3,-.1]});    // the brook turns round it
k.dome({at:[80,110.6],r:[7,4.4],yaw:8,rise:2.6,sheets:3,seed:73,lean:[-.1,-.2]});       // above the roofs
k.dome({at:[18.6,101.6],r:[5.4,4.6],yaw:20,rise:2.2,sheets:4,seed:79});k.dome({at:[2.6,86],r:[6,8],yaw:0,rise:5,sheets:4,seed:83}); // the two shoulders of the pass

k.dome({at:[57,17.6],r:[6.4,4.6],yaw:14,rise:3.2,sheets:3,seed:89,lean:[-.1,.3]});    // a nose of rock the frozen fall hides behind
k.dome({at:[21.6,10.4],r:[5.4,3.4],yaw:-8,rise:3.4,sheets:3,seed:91});

// ── Made ground.
k.shelf('yard',[74,85,YARD],{shape:[{line:[[51,85,4.4],[60,85.8,5.6],[70,85.4,5],[78,84.2,4.2],[90,84.6,5],[99,83.6,4]]}],lip:2.6});
const quay=[[49.4,66.6],[55.2,64.2],[61.4,62.6],[67.8,62],[71,62]],quayE=[[77,62],[83.4,62.2],[89.4,63.8],[95,66.8]];
k.shelf('quay',[74,67,QUAY],{shape:[{line:[[52,69.4,3.4],[58,67.8,4.2],[66,66.8,4.7],[80,66.8,4.7],[88,68,4],[93.6,70.6,3.2]]}],lip:1.6,exact:true});
k.shelf('west',[25,79.6,4.2],{shape:[{line:[[20,81.6,5],[30,78.4,4.6]]}],lip:3}).shelf('tavern-seat',[112,76,3.8],{shape:[{line:[[107.4,75.6,6],[115,76,5.8]]}],lip:2.4}).shelf('far',[76,14,2.2],{shape:[{line:[[61,13.4,4],[74,13,5.4],[90,14,4.4]]}],lip:2.4});
k.shelf('terrace-b',[80.6,96.6,4.8],{shape:[{line:[[78.6,96,4.1],[84.6,96.4,4.2]]}],lip:2}).shelf('terrace-c',[101,94,4.9],{shape:[{line:[[96,95,3.6],[102,94.2,3.7],[108,92.4,3.9]]}],lip:1.8}).shelf('terrace-e',[65.4,113.6,10],{shape:[{line:[[62,113.4,3.4],[68.6,113.9,3.6]]}],lip:2.6}).shelf('terrace-f',[97,116,10.6],{shape:[{line:[[93.4,115.6,3.8],[101,116.2,4]]}],lip:2.8});
k.shelf('slip',[22.8,72.4,1.7],{r:5,lip:1.8,exact:true}).shelf('lookout',[8.2,82.4,9.8],{r:3.2,lip:1.6}).shelf('granary',[60.4,95.4,4.7],{half:[6.5,3.6],lip:1.4,exact:true}).shelf('pavilion',[128.4,72.2,6.4],{r:3,lip:1.6}).shelf('ledge',[133.6,10.2,8.4],{r:2.6,lip:1.4}).shelf('hollow',[12.6,13.6,1.9],{r:3,lip:2}).shelf('crown',[10.6,71.6,8.9],{r:2.2,lip:1.4}).shelf('apron',[46.9,12.9,1.98],{r:3.7,lip:1.6}).shelf('hill',[80,107,9.4],{r:2.4,lip:1.6});

// ── Ways the ferry made.
k.trail('road',[[132,88,5.4],[122,87,4.9],[112,86,4.1],[100,84.4,YARD]],{half:2,paved:true}).trail('ramp',[[74,80,YARD],[74.6,75.6,2.7],[75,71,QUAY]],{half:2.6,shoulder:.8,paved:true}).trail('ramp-e',[[96,81,YARD],[97.6,76.4,2.7],[94.6,71.4,QUAY]],{half:1.6,shoulder:1});
k.trail('ramp-w',[[60,81,YARD],[57.4,76.6,2.8],[58.6,71.4,QUAY]],{half:1.2,shoulder:1});
k.trail('to-west',[[50,85,YARD],[45,84,3.3],[39,83,3.3],[34,81,4],[30,80,4.2]],{half:2,paved:true}).trail('old-road',[[21,81.6,4.2],[17.4,86.4,5.5],[14.6,90,7],[11.4,93,8],[8.6,97,8.4],[4,104,8]],{half:1.9,paved:true});
k.trail('to-bridge',[[41,68.8,1.5],[38.6,66.4,1.4]],{half:1.8,shoulder:1.4}).trail('to-brush',[[52,69,QUAY],[49.6,69.6,1.6]],{half:1.8,shoulder:1.2});
k.trail('far-road',[[88,14,2.2],[96,13.6,3],[101,11.8,4.4],[106.4,11.4,5.8],[110.4,14,6.8],[114.6,16.6,7.4],[118.6,15.4,7.7],[122,11.8,7.9],[127,10.4,8.1],[133,10.2,8.4]],{half:1.5,shoulder:.8});
// Ways of those who live here. West: the beach under the rock, and over its back.
k.trail('beach',[[30.4,78.4,4.2],[32.2,74,3.5],[32.4,69.8,2.2],[29.6,65.6,1.2],[21.4,62.4,.9],[13,60.6,.8]],{half:1.3}).trail('beach-east',[[29.6,65.6,1.2],[33,65.6,1.2],[38,66,1.4]],{half:1.3}).trail('rock-way',[[17,80.6,4.2],[13.4,79.4,5.2],[10.8,76,7.4],[10.6,72,8.9]],{half:1.1,shoulder:.8});
k.trail('cairns',[[12,92.6,7.9],[9.6,88.4,8.7],[8.6,83.6,9.8]],{half:1.1,shoulder:1});
// Up through the houses.
k.trail('brook-lane',[[51,88,3.7],[51.4,93,4.8],[51.2,97.4,6],[52.8,101.6,6.7],[58,103,6.9],[66,104,7.5],[74,101,7.2],[82,103.2,7.7],[90,103.8,7.9],[99,102,7.6],[107,98.6,6.7],[113,93.4,5.5],[117.6,88.6,4.7]],{half:1.25,shoulder:1.2}).trail('steep',[[70.4,90,3.8],[71.2,95,5.5],[73.6,101,7.2]],{half:1.1,shoulder:.9}).trail('steep-b',[[89.4,89.6,3.8],[91.2,94.6,5.6],[89.6,99,7.1],[90,103,7.9]],{half:1.1,shoulder:.9}).trail('to-hill',[[74.4,101,7.2],[72.8,104.8,8.3],[75.6,108,9.2],[80,107,9.4]],{half:1.1,shoulder:.9});
k.trail('street',[[100,84.4,YARD],[93,84,YARD],[85,85,YARD],[76,84.8,YARD],[68,84.4,YARD],[59,85.2,YARD],[50,85,YARD]],{half:2.1,paved:true}).trail('inn-yard',[[114.4,85.2,4.2],[110.4,81.8,3.8],[105.4,81.8,3.7],[100,81.4,YARD],[96,81,YARD]],{half:2.5}).trail('inn-door',[[108.8,81.4,3.8],[108.6,78.2,3.8]],{half:1.7}).trail('well-way',[[74.4,84.4,YARD],[79.4,82.4,YARD],[84,84,YARD]],{half:1.2});
k.trail('to-terrace',[[103.4,86,3.7],[103.6,89.6,4.9]],{half:.9,shoulder:.6});
k.trail('brook-up',[[51.2,97.4,6],[47,100.6,6.2],[41,104,7.2],[36,101,8.6],[35.6,98.4,9]],{half:1,shoulder:.9});
// East: over the rock to the still water, round behind it, out on the sand.
k.trail('to-pavilion',[[121,85.6,4.9],[125.4,79.6,5.2],[128,74.6,6.4]],{half:1.3,shoulder:1}).trail('ice-steps',[[118,82,4.2],[120.6,76,3.6],[119.6,71.6,2.1],[116.6,67.2,.7]],{half:1.2,shoulder:1}).trail('round',[[130.4,73.4,6.4],[133.4,71.6,5.3],[135.4,68.4,3.8],[135.8,63.6,2],[136.4,58.4,1.1],[136.4,54.6,.9],[134.6,50.4,.8],[126,48.8,.8],[117,51.2,.75],[108,53.2,.65]],{half:1.7,shoulder:2}).trail('shore-e',[[94,70,QUAY],[99,68.4,1.1],[104,67.4,.9],[111,66.8,.75],[116.6,67.2,.7]],{half:1.3,shoulder:1.2});
// North, for whoever got over: under the rock, by the frozen fall.
k.trail('north-shore',[[27.7,17.4,1.1],[34,15.6,1.5],[40.6,14,1.9],[46.6,13.4,2],[52.6,14.4,3],[57,15.4,3.6],[62,14.4,2.2]],{half:1.3}).trail('north-west',[[27.7,17.4,1.1],[20,15.4,1.5],[13.4,14,1.9]],{half:1.2});

// ── Water.
k.pond('river',{shape:[{line:[[-5,38,17.5],[14,39.4,18.4],[30,39.2,18.8],[45,39,20],[60,40.5,18],[80,40.6,19.6],[100,36.4,17],[120,31,13.4],[151,26,13]]},{line:[[44,24,5],[47.6,19.6,2.6]]},{line:[[88,22,3],[92,20,2]]},{line:[[49,58,4.4],[58,58,4.8],[70,57.6,4.6],[82,58,4.6],[92,59.6,4.4],[98,57.6,3.2],[104,59.2,4.2],[112,60.6,5.3],[121,61.4,6.6],[129,59.6,5],[132.4,57,3]]}],level:0,depth:2,shore:3,flow:[-.20,0]});
k.beck('brook',[[54.6,124,7.4,1,2.4],[52,112,7.4,1.1,2.4],[49.4,108.6,5.4,1.2,2.4],[44.8,99,5.4,1.2,2.2],[44,95.6,3.4,1.6,2.4],[44.6,91,3.4,2.1,2.4],[43.4,87,3.4,1.5,2.2],[42.6,85.4,2.9,1.6,2.6],[42,81,2.9,1.6,2.4],[42.6,78,1.5,1.4,2.4],[45,72,1.5,1.5,2.4],[45.6,68.4,.5,1.6,2.2],[45.4,65.4,.5,1.7,2.4],[44.8,64,-.35,2.6,3.4],[44,59.6,-.6,4,4]],{depth:.34,flow:.35});
const isle=[[17,37.2,1.05,4.2],[26,37,1.2,4.8],[35,38.6,1.0,4.2],[43,41.2,.8,2.8],[50,43,.62,2.2],[55,43.6,.4,1.4]],boats=[[37,58.2],[36.1,54],[35.2,49.4],[34.4,45.4],[29,27],[27.76,20.95]],land=[[38.6,67.6,1.5],[37.5,62.4,1.2]];
const river=k.plan.ponds.at(-1),mouth=[[45.6,69],[45.4,66],[44.8,64],[44,59.6]],quayLine=[...quay,...quayE];
const front=x=>{for(let i=1;i<quayLine.length;i++){const [a,b]=[quayLine[i-1],quayLine[i]];if(x>=a[0]&&x<=b[0])return lerp(a[1],b[1],(x-a[0])/(b[0]-a[0]));}return null;};
// The river's own edge. Nothing beside it lies lower than the water; the low banks run out into it as gravel, and it stands against the quay.
k.touch((x,y,z,q)=>{if(y<11||y>75)return z;const e=river.edge(x,y),n=(fbm(x*.2,y*.2,3,95)-.5);z=Math.max(z,-2); // a hole in the bed takes the surface with it: the flood stops at any lip
  if(e>0&&nearest(mouth,x,y).d>3.2)z=Math.max(z,.14+.10*Math.min(e,7)+n*.3*smooth(e,1,4));
  if(e>0&&y<26&&(x<91||x>150)&&!(x>50.5&&x<64&&k.bare(x,y)>.25)&&q.way>.7)z=Math.min(z,Math.max(.16+.30*e+n*.5,lerp(z,0,smooth(e,7,4))));
  const f=x>50.4&&x<94.4?front(x):null;if(f!==null&&Math.abs(x-74)>2.9){if(y>=f&&y<f+3)z=Math.max(z,QUAY);else if(y<f&&y>f-4)z=Math.min(z,lerp(-1.2,-.5,smooth(Math.abs(x-73),14,21)));}
  return z;});
const slack=(x,y)=>Math.max(smooth(x+(fbm(x*.2,y*.2,2,93)-.5)*5,100,108)*smooth(y,50,54),0);
k.touch((x,y,z)=>{if(Math.abs(x-74)<2.9&&y>55.9&&y<64)return QUAY;if(z<-.3&&slack(x,y)>.5)z=-.2;const n=(fbm(x*.26,y*.26,3,91)-.5)*1.6,up=(q,h,half,soft)=>lerp(z,Math.max(z,h),1-smooth(q.d+n,half,half+soft));const a=nearest(isle,x,y),b=nearest(land,x,y);const h=Math.max(up(a,a.row[2],a.row[3],4.2),up(b,b.row[2],2.2,2.4));return boats.some(([a,b])=>Math.abs(x-a)<4.8&&Math.abs(y-b)<1.75)?Math.min(h,-.7):h;});
// The fall has cut itself a slot: a stream bed that comes to a lip, a cheek of rock on either hand, a floor the spray has levelled.
k.touch((x,y,z,q)=>{if(y>13||Math.abs(x-46.4)>10)return z;const n=fbm(x*.4,y*.4,2,107)-.5,d=Math.abs(x-46.4-(9-y)*.12)+n*1.1,cheek=smooth(d,8.6,5.6)*smooth(q.way,.1,.9);
  z=Math.max(z,lerp(z,2+(11.6+3*n)*smooth(y+n*1.6+(x>46?.9:0),11.9,8.8),cheek));return d<2.7?(y>8.6?Math.min(z,2.05):Math.min(z,10.1+.34*(8.6-y))):lerp(y>8.6?Math.min(z,2.05):Math.min(z,10.1+.34*(8.6-y)),z,smooth(d,2.7,3.5));});
// The wall over the river wears back in beds: each leaves a sill where the frost stays.
k.touch((x,y,z,q)=>{const on=smooth(q.way,.5,1.6)*smooth(z,2.6,4)*(y<13&&x>28?1:0)*(Math.abs(x-46.4)<8?0:1);if(!on)return z;const u=(z+x*.05+(fbm(x*.05,y*.05,2,97)-.5)*3.4)/(1.5+3.2*fbm(x*.03,1.7,2,99)),f=Math.floor(u),v=(f+smooth(u-f,.5,1)-u)*2.9;return z+on*v*smooth(fbm(x*.06+f*3.1,2.2,2,101),.36,.5);});
// The wall over and under the path runs across the grid: it leans back a step or two, or it would stand in even pleats.
k.ease((x,y,z,q)=>x>84&&x<140&&y>4&&y<28&&z>-1.2?smooth(q.way,.3,.9):0,5);
const worn=[[[119.5,83,3],[112,81.4,4.4],[105,82,4.2],[99,81.6,3.4]],[[97,84.4,2.4],[88,84,2.2],[78,84.4,3],[70,84.8,4.4],[60,85,3.6]]];
k.paint((x,y,q,m)=>{if(q.slope<20&&y>74&&worn.some(l=>{const d=nearest(l,x,y);return d.d+(fbm(x*.35,y*.35,3,19)-.5)*3.4<d.row[2];}))return 'path';const bare=k.bare(x,y);if(q.wet<.4)return m;if(bare>.42&&q.way>.2)return 'rock';
  if(y<52&&y>27&&x<60||y>44&&y<56&&x>101&&x<137)return fbm(x*.13,y*.13,3,7)>.55?'grass':'dirt';
  if(q.wet<2.6&&y>50)return 'dirt';
  return q.slope<24&&y>58&&y<92&&x>44&&x<104?(q.core<q.half+.2||y<71&&fbm(x*.16,y*.16,2,5)>.42?'path':fbm(x*.09,y*.09,3,13)>.5?'grass':'dirt'):m;});

// ── The landing: cut stone along the bend, a stone pier, the boat's berth at its end.
const lay=(id,rows)=>{let n=0;for(let i=1;i<rows.length;i++){const [a,b]=[rows[i-1],rows[i]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),many=Math.max(1,Math.round(L/6)),dx=(b[0]-a[0])/L,dy=(b[1]-a[1])/L;for(let q=0;q<many;q++){const t=(q+.5)/many,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;k.work(`${id}-${n++}`,[x,y],QUAY-1.9,{stone:['act3-revet-low']},{face:[x+dy*20,y-dx*20],axes:[+(L/many/6+.03).toFixed(3),1,1],floor:true,part:'bank'});}}};
lay('wharf-w',quay);lay('wharf-e',quayE);
for(const [i,[x,y,yaw]] of [[71.7,59.2,-90],[76.3,59.2,90]].entries())k.work('pier-side-'+i,[x,y],QUAY-1.9,{stone:['act3-revet-low']},{face:[x+(yaw>0?20:-20),y],floor:true,part:'bank'});
k.work('pier-end',[74,56.2],QUAY-1.9,{stone:['act3-revet-low']},{face:[74,20],floor:true,part:'bank'});
for(const [i,[x,y,fx]] of [[66.4,74.6,64],[69.8,75.4,69]].entries())k.work('scarp-'+i,[x,y],QUAY-1.5,{stone:['act3-revet']},{face:[fx,40],axes:[.62,1,1],floor:true,part:'bank'});
k.work('ferry',[79.6,55.2],-.14,{hull:['act3-ferry']},{part:'bank',face:[79.6,30],stand:true,state:{flag:'away',is:false}});
k.work('boat-old',[91.6,57],-.14,{hull:['act3-ferry']},{face:[60,50],stand:true});
// 배다리: four boats are still in line, then the bar, then two more, held low in the ice; the seventh went down the river long ago.
k.bridge('boat-bridge',[37.7,62.4,1.25],[33.7,41.8,1.25],{style:'cave-timber',width:3.2}).bridge('brush-bridge',[50,69.4,1.62],[41,68.8,1.55],{style:'seop'});
for(const [i,[x,y]] of [[37,58.6],[36.1,54],[35.2,49.4],[34.4,45]].entries())k.work('under-'+i,[x,y],-.15,{hull:['act3-ferry']},{face:[x+20,y+3.9],part:'bridge'});
for(const [i,[x,y]] of boats.slice(4).entries())k.work('pontoon-n'+i,[x,y],i?-.52:-.82,{hull:['act3-pontoon']},{face:[x+20,y+4.1],floor:true,part:'pontoon'});
k.prop('gate-red','act3-red-gate',[38.8,71],{yaw:12});

// ── Ice. What carries one lies a hand above the water.
const sheet=(id,kind,x,y,yaw,z=.0,scale=1)=>k.work(id,[x,y],z,{ice:['act3-ice-'+kind]},{yaw,...(scale!==1&&{scale}),floor:true,part:'pontoon',calm:.1});
k.work('ice-field',[119.6,60.6],.0,{ice:['act3-ice-field']},{yaw:3,floor:true,part:'pontoon',calm:.1});
// Floes: [x, y, yaw, scale, kind]. The river brings them down to the bridge of boats; the banks keep some.
const floes=[[100.6,58.4,147,.62],[99.4,53.6,125,.7,'brash'],[53,57.6,191,.86],[60.6,58.6,50,.6,'brash'],[66.6,54.6,200,.56,'brash'],[16.6,54.6,8,1.05],[27,54.6,135,.72,'brash'],[9,53.6,119,.8],[24.8,50.2,275,.6,'brash'],[45,49.8,-12,.9],[51.4,50.2,164,.8,'brash'],[41.4,33.8,8,.74],[47.4,31.6,135,.62,'brash'],[52,27.6,111,1.2],[60.4,32.6,279,.56],[66.8,27.4,50,.8,'brash'],[95.6,46.4,144,.95],[102.4,48.4,-34,.66,'brash'],[90.2,49.6,215,.56],[109.6,42.4,81,.7],[116,37,235,1.1,'brash'],[98,31.8,32,1.25],[107,28,160,.55],[89.6,21.6,6,.7],[33.6,21.8,155,.9],[21.4,21.6,107,1.1],[14.6,27,255,.6,'brash'],[13,46,100,.56,'brash'],[38.6,24.8,30,.8,'brash']];
floes.forEach(([x,y,yaw,scale,kind='floe'],i)=>sheet('floe-'+i,kind,x,y,yaw,.02+.015*(i%3),scale));
for(const [i,[x,y,yaw,scale,z=0]] of [[35,29.4,6,1.12,.03],[33.6,24.4,-14,.82,-.02],[24.9,30.4,-10,.8,0],[23.4,25.4,16,.95,-.03]].entries())sheet('heap-'+i,'heap',x,y,yaw,z,scale);
sheet('landing-ice','floe',30.2,31.1,8,.2,.74);
// At the foot of the frozen fall the spray has laid ice over the path and down to the river.
sheet('apron-0','floe',46.6,13.1,8,2.02,.78);sheet('apron-2','floe',49.2,12.7,100,2.0,.56);sheet('apron-1','brash',46,18.4,80,.12,.9);

// Thirteen poles. Two of them are small.
const poles=[[18.6,36.4],[20.8,38.9],[22.4,35.6],[24.2,38.2],[26,34.8],[27.6,37.4],[29.4,34.9],[30.8,38.1],[32.8,35.8],[21.4,41.0],[27.2,40.6]];
poles.forEach(([x,y],i)=>k.prop('pole-'+i,i%3===1?'act3-sotdae-b':'act3-sotdae-a',[x,y],{yaw:(i*7)%22-100}));k.prop('pole-11','act3-sotdae-small',[24.6,41.2],{yaw:-96}).prop('pole-12','act3-sotdae-small',[25.5,41.7],{yaw:-88});

// ── The ferry village: a tavern, a warehouse, people's houses with their backs to the hill.
const doodads=k.doodads,house=(id,asset,at,o={})=>{const [w,d]=doodads[asset].act1Model.solid;return k.prop(id,asset,at,{pad:+((Math.hypot(w,d)/2+.35)*(o.scale??1)).toFixed(2),...o});};
house('tavern','act3-tile-house',[111.4,74],{pad:false,face:[106,84]});k.work('granary',[60.4,95.4],4.7,{house:['act3-storehouse']},{face:[61.6,60],floor:true});house('house-b','act3-tile-house-b',[81.2,95.6],{pad:false,face:[77,60]});house('house-c','act3-straw-house',[98.2,95],{pad:false,face:[93,60]});house('house-d','act3-straw-house-b',[107.4,92.4],{pad:false,face:[113,60]});
house('house-e','act3-straw-house-old',[65.4,113.6],{pad:false,face:[70,80]});house('house-f','act3-straw-house-b',[97.6,115.2],{pad:false,yaw:12});house('watch','act3-slate-shed',[53.6,79.6],{face:[60,88]});house('shop','act3-shop',[111.4,109.4],{face:[104,80]});
k.work('boathouse',[22.4,72.8],1.7,{shed:['act4-boathouse']},{face:[27,50],scale:.74,floor:true}).prop('pavilion','act2-pavilion',[128.6,71.6],{face:[122,40],scale:.8});k.lay(k=>k.prop('mill','land-water-mill',[47,97],{yaw:96,pad:false,airborne:true,floor:true,z:k.ground(47,97)+.05}));
k.prop('zelkova','act2-thick-tree',[118.4,78.6],{yaw:40});
k.prop('well-low','act2-well',[98.8,79.4]).prop('rick','land-wood-rick',[56.8,83],{yaw:70}).prop('bed-a','act2-set-table',[103.8,79.2],{yaw:24,scale:1.6}).prop('lean','act3-lean-to',[93.6,77.6],{face:[93,84]});
k.prop('table','act2-set-table',[107.6,80],{yaw:20}).prop('jars','act2-jars',[115.8,83.2],{yaw:10}).prop('nets','act4-net-rack',[86.4,69.4],{yaw:-8,pad:3.3}).prop('cart-a','act3-load-cart',[66.6,81],{yaw:64}).prop('cart-b','act3-fallen-cart',[90,81.2],{yaw:-24}).prop('spoons','act3-spoons',[67.4,72.2],{face:[72,60]});
for(const [i,[x,y,yaw]] of [[70,71.2,10],[64,70.8,40],[80.6,68.4,-14],[53.4,69.4,70],[93.6,72.6,20],[79.6,88.6,40],[54.6,89,10],[63.2,88.6,-30]].entries())k.prop('goods-'+i,['act3-goods-a','act3-goods-b','act3-sack-stack'][i%3],[x,y],{yaw});
for(const [i,[x,y]] of [[65.4,65.4],[82.6,65]].entries())k.prop('screen-'+i,'act3-barricade',[x,y],{face:[x,20]});
k.prop('fire-a','act3-brazier',[69.6,67]).prop('fire-b','act3-brazier',[80.6,83]).prop('lamp-a','act2-lantern-post',[72,64.6]).prop('lamp-b','act2-lantern-post',[104.4,77.6]).prop('lamp-c','act3-paper-lamp',[108.8,77.6]).prop('lamp-d','act2-lantern-post',[36,69.6]).prop('lamp-far','act2-lantern-post',[70,12.2]).prop('lamp-far-b','act2-lantern-post',[84,12]);
k.prop('rick-far','land-wood-rick',[72.4,9.8],{yaw:8}).prop('boat-far','act3-ferry',[65,15],{yaw:68,scale:.8}).prop('post-far','jangseung-worn',[90.6,11.6],{yaw:10}).prop('hut-far','act2-house-a',[78,9.4],{face:[78,30]}).prop('stone-w','act3-stele',[16.6,83],{yaw:-20}).prop('banner-w','act3-banner-torn',[35.6,81.6],{yaw:0}).prop('tent-w','act3-tent',[22.6,79],{yaw:20,scale:.9,pad:3.4}).prop('spears-w','act3-spear-rack',[27.6,83.6],{yaw:12}).prop('bar-w2','act3-barricade',[34,78.4],{yaw:75}).prop('fire-w','act3-brazier',[31.4,77.6]).prop('armour-w','act3-fallen-armour',[31.4,83.4],{yaw:30});
const lie=(id,asset,[x,y],o={})=>k.lay(k=>k.prop(id,asset,[x,y],{...o,pad:false,airborne:true,z:o.z??+(k.ground(x,y)+.03).toFixed(2)}));
// Boats out of the water for the winter.

// The pass: every one who went over laid a stone.
k.prop('cairn-b','act2-cairn',[13.8,95.6]).prop('cairn-c','act2-cairn',[17.4,90.6],{scale:.8}).prop('cairn-d','seonang-cairn',[10.8,96.6],{scale:1.4}).prop('pass-pine','act2-cloud-pine',[4.6,93.6],{yaw:120,pad:3}).prop('rock-pine','act2-cliff-pine-b',[7.6,69.4],{yaw:-40,pad:1.2}).prop('hill-pine','act2-cloud-pine',[74.6,112],{yaw:30,scale:.8,pad:2.4});
// By the pass road: a stubble field and the two who watch it. In the yard, what was being done when people left.
wallrun(k,'d-road',[[120.4,91.4],[125,92.6],[131.6,91.8],[136,93],[140,92.4]],{kind:'dyke',gaps:[[128,92.3,2.4]]});
k.prop('watch-m','jangseung-watch',[126.4,90.6],{yaw:-10}).prop('watch-f','jangseung-worn',[124.8,90.9],{yaw:14}).prop('stook-a','land-field-stook',[124.6,95.4],{yaw:20}).prop('stook-b','land-field-stook',[128,96.6],{yaw:80,scale:.9}).prop('millstone','land-millstone',[91.8,86.4],{yaw:30,pad:2.5}).prop('sack-open','act3-sack-burst',[88.4,86.8],{yaw:50});
// Where water comes out of the wall it has frozen on its way down.
0&&k.lay(k=>[[108.4,9.5,.62],[120.6,8.9,.8],[72,7.2,.5]].forEach(([x,y,scale],i)=>{const z=k.ground(x,y);if(i<2)k.prop('seep-'+i,'act3-ice-fall',[x,y],{face:[x-2+i*5,40],scale,pad:false,airborne:true,z:z+.03});}));
k.corestones('wall-foot',{rows:[[99.6,9.4,1.3,{long:1.4,yaw:20}],[101.6,8.4,1.8,{split:.12,yaw:70}],[113.4,8.6,1.5,{long:1.3,yaw:-20}],[115.6,7.8,2.2,{yaw:40,split:.1}],[126.6,7.6,1.8,{long:1.4,yaw:10}],[129,7.6,1.2],[34.6,11,1.7,{split:.12,yaw:30}],[37,10.4,1.1],[66,7.4,1.6,{long:1.4}],[88.6,9.4,1.5,{yaw:60}],[41.6,97.6,1.3],[4.6,79.4,1.6],[119.4,91.2,1.1,{split:.1}],[127,91.9,.8,{split:.1}],[129.2,92.4,.6],[100.2,8.6,2.3,{yaw:30,split:.14}],[103,7.4,1.5],[104.6,8.8,1.1,{long:1.5}],[107.4,8.4,1.9,{yaw:80}],[105.8,14.6,1.2]]});
// Under the wall, north.
k.prop('hearth','land-fire-ring',[12.2,13.2],{scale:.7}).prop('offer','act2-offerings',[132.2,11],{yaw:10});
k.lay(k=>k.prop('icefall','act3-ice-fall',[46.4,9.9],{face:[47.4,40],part:'pontoon',pad:false,airborne:true,z:k.ground(46.4,9.9)+.02}));
lie('hauled-a','act4-fisher',[29.6,61.4],{yaw:-78});lie('hauled-b','act3-ferry',[14.6,63.6],{yaw:76,scale:.8});lie('cairn-a','land-round-cairn',[5.4,85],{scale:.62});lie('buddhas','act2-small-buddhas',[135,8.8],{face:[130,40]});lie('ledge-pine','act2-cliff-pine-a',[129.4,13.4],{yaw:160});lie('heap','act4-net-heap',[34.4,64],{yaw:30});
// On the still water somebody cut a hole.
lie('hole-fire','act3-brazier',[119.4,58.6],{z:.08,scale:.6,part:'pontoon'});lie('hole-seat','act3-soban',[118.4,57.6],{z:.09,yaw:30,part:'pontoon'});lie('hole-net','act4-net-heap',[116.6,59.8],{z:.08,yaw:80,scale:.7,part:'pontoon'});
k.work('boat-ice',[106.2,58.2],.0,{hull:['act3-ferry']},{yaw:62,stand:true,part:'pontoon'});
for(const [i,[x,y,b,s]] of [[42.4,85.2,'a',1],[42.3,83.55,'a',.95],[42.6,82,'a',.95],[45.4,90.6,'c',1.1],[46.6,92.6,'a',1.3]].entries())lie('step-'+i,'act2-pond-stone-'+b,[x,y],{yaw:i*70,scale:s,floor:true,z:i>2?3.36:2.86});
lie('wash','land-wash-line',[50.4,91.6],{yaw:80});

// Walls that go with the lanes.
wallrun(k,'w-gran',[[54.8,100.8],[61,100],[67.8,99.8],[69.2,96]],{kind:'mud',gaps:[[58.6,99.4,2]]});
wallrun(k,'w-mid',[[78.6,90.2],[74.8,91.4],[74.2,96],[76,100.4],[81.6,101],[87,100.6],[88.4,96.6],[88,92.6]],{kind:'low',gaps:[[84.6,100.8,2]]});
wallrun(k,'w-east',[[92.4,95.4],[92.6,98.8],[97,99.8],[102.4,98.2],[106.4,96.4],[111,95.2]],{kind:'mud'});
wallrun(k,'r-yard',[[91.4,90.2],[96.4,90.8],[101,89.6],[105.6,88.4],[111,88],[113.6,89.8]],{kind:'dyke',sink:.05,gaps:[[103.6,88.9,2.2]]});
wallrun(k,'w-top',[[68.8,107],[62.6,106.6],[57.4,105.4]],{kind:'mud',gaps:[[64.8,106.7,2.2]]});wallrun(k,'w-top-b',[[92,108.6],[94,106.8],[99.4,105.4],[105.4,102.6],[110.4,99.6]],{kind:'low'});
k.lay(k=>[[65,77.9,-4]].forEach(([x,y,yaw],i)=>k.prop('old-wall-'+i,'land-field-dyke-b',[x,y],{yaw,pad:false,airborne:true,floor:true,z:k.ground(x,y)-.3,part:'wall'})));
wallrun(k,'w-inn',[[103,78.6],[102.8,74.6],[104.6,70.6],[107.8,69.6]],{kind:'low'});wallrun(k,'d-brook',[[39.4,89.6],[36.8,86.6],[33,86]],{kind:'dyke'});


// Roofs going back up the hill from the water, one row looking over the next: ferrymen on the wharf, carters along the road,
// and over them on the slope whoever had no business with the river but to look at it.
const {town,climb,lamps,stand}=street(k);
town('q-quayN-a','act3-low-shop',[117.70,93.54,4.87],face(-134));town('q-quayN-b','act3-three-corner',[113.94,98.01,5.38],face(-137));town('q-quayN-c','act3-low-store',[88.35,107.43,7.76],face(-180));
town('q-quayN-g','act3-low-shop',[53.32,104.83,6.76],face(155));town('q-backs-b','act3-low-hut',[49.95,101.86,6.51],face(122));town('q-backs-d','act3-low-hut',[75.93,104.23,7.37],face(165));
town('q-backs-e','act3-two-round',[83.43,106.37,7.74],face(171));town('q-wharf-h','act3-three-store',[78.4,72.5,1.50],face(178));town('q-wharf-i','act3-two-front',[84.2,72.4,1.50],face(178));
town('q-wharf-a','act3-two-round',[58.96,68.25,1.50],face(-164));
town('q-westE-a','act3-two-front',[25.54,67.32,1.09],face(157));
town('q-westE-b','act3-low-hut',[29.49,70.95,2.51],face(99));town('q-exitS-a','act3-two-round',[14.49,85.13,4.99],face(53));
town('q-exitN-a','act3-two-front',[21.94,85.67,4.11],face(-127));town('q-exitN-b','act3-low-hut',[19.09,88.96,5.09],face(-127));
town('q-tavW-a','act3-two-front',[98.35,65.38,1.13],face(15));town('q-mid-a','act3-two-front',[55.05,73.40,2.15],face(79));
town('q-far-a','act3-low-hut',[37.63,17.53,1.67],face(-166));town('q-far-b','act3-low-hut',[40.81,16.83,1.87],face(-169));town('q-far-d','act3-low-hut',[60.15,17.68,2.20],face(-168));
town('q-farL-a','act3-two-straw',[28.97,13.92,1.24],face(16));town('q-farL-c','act3-two-straw',[37.11,11.74,1.73],face(13));town('q-farL-d','act3-low-hut',[56.81,12.38,2.54],face(-4));
town('q-farE-a','act3-low-hut',[89.56,16.75,2.20],face(-179));town('q-farE-c','act3-two-straw',[97.45,16.09,3.05],face(-165));town('q-farE-d','act3-low-hut',[101.20,14.77,4.05],face(-162));
town('q-quayN-f','act3-low-hut',[70.51,105.94,7.45],face(-155));

// ── What grows.
k.sow('reed',{patch:.34,poly:[[101,55.4],[108,49.2],[120,45.4],[134,44.6],[137,52],[126,53.6],[112,55]]},{patch:.4,poly:[[39,38.6],[47,40.4],[54,42.2],[48,46],[38,43.6]]},{patch:.4,poly:[[12,33],[22,32.6],[20,36],[13,40]]},{patch:.3,poly:[[8,16],[20,17.6],[25,20.6],[8,22]]},{patch:.4,poly:[[47,58.6],[52,60],[49,65],[46.6,65]]},{patch:.35,poly:[[99,69.8],[106,66.6],[113,67.6],[104,71]]});
k.wall('plot',[[84.2,88.6],[87.4,87.9],[90,88.2],[90.4,91.2]],{style:'brush'});
k.sow('stubble',{patch:.12,poly:[[84.8,89.4],[89.4,88.9],[89.6,93],[85,92.6]]},{patch:.2,poly:[[120.6,93],[127,94],[134,93.6],[133,99.4],[121,99.4]]},{poly:[[62.4,79.4],[65.4,80.4],[64,82.6],[61,81.4]]},{poly:[[75,103.4],[80.6,103.6],[79,105.6],[76,106]]},{poly:[[33,87.4],[38.4,88],[38,92.6],[32,92.4]]},{poly:[[109.4,96.6],[114.4,95.2],[116,99.4],[110.6,102]]});
for(const [i,[a,x,y,s,yaw]] of [['act2-willow-old',49.6,77.4,1,20],['land-winter-persimmon',78.4,81.4,1.2,30],['act3-plum-tree',101.4,108,1,0],['act2-willow-old',24.6,59.8,.95,140],['act2-willow-old',101.4,72.2,.9,60],['act2-willow-old',54,12.2,.9,10],['act2-willow-old',67.6,10.4,.8,80],['land-winter-persimmon',93,101,1.1,0],['act2-willow-old',62.4,76.2,1,200],['act2-cliff-pine-b',85.8,79,1.2,50],['act2-willow-old',69.6,79,.8,90]].entries())k.prop('tree-'+i,a,[x,y],{scale:s,yaw,pad:1.6});
k.scatter({id:'pine',of:{pine_a:36,pine_b:28,'act1-birch':10,'act1-birch-b':8,'act1-oak-b':10,'act1-hornbeam-b':8},step:3.4,scale:[.9,1.45],slope:[0,46],way:[3.6,60],limit:119,density:(x,y)=>y<7||y>107||x>137&&y>64||x<7&&y>70?.92:x<34&&y>94?.7:0});
k.scatter({id:'cliffpine',of:{'act2-cliff-pine-a':50,'act2-cliff-pine-b':50},step:3.4,scale:[.8,1.3],slope:[20,60],way:[1,9],limit:16,density:(x,y)=>y<20&&(x>94||x<62)||k.bare(x,y)>.4?.4:0});
k.brush({density:.6,where:(x,y)=>x<44||x>100||y>88||y<20});k.bank({density:.7});k.scree({density:.8,where:(x,y)=>y<20||x<20});
k.shelter('wall-brow',{line:[[123.6,7.6],[127.6,6.9],[131.6,7.2],[136,7.8]],out:3.6,clear:4.4,thick:3,rise:1.4});k.shelter('brow',{line:[[5,9.4],[11.4,8.2],[18,9.2]],out:3.3,clear:4.2,thick:2.2,rise:1.6});

k.anchors({start:[122,87],yard:[88,85],crowd:[70,86],'crowd-b':[60,85],pier:[74,66.4],dock:[74.6,58],'by-boat':[75.4,59.6],west:[26,79.6],far:[74,14.4],'far-b':[84,15],'far-road':[96,13.4],bridge:[38.6,66.4],bar:[27,38.8],small:[24.4,39.8],tavern:[107.6,78],exit:[11.6,93],out:'exit','ferryman':[68.6,65],
  wave:[56,66],'trace-hole':[118.7,59.4,.1],'trace-ledge':[131.4,10.4],'trace-cairn':[9.4,84.2],'trace-table':[107.4,81.6],'trace-spoons':[68.8,71.4],'trace-gate':[39.4,71.6]});
k.actor('npc-yeonsil',[75,57.6],{role:'NPC',look:[74,80]}).actor('npc-gwakjin',[74,83.4],{role:'NPC',look:[74,60]}).actor('npc-boatman',[70.6,64.6],{role:'NPC',look:[74,72]});
const folk=[['townselder-1'],['townelder-1',68,84.6],['townswoman-1',69.6,86.4],['towngirl-1',70.9,87],['townsman-1',67,86.8],['townsman-2',63,84.4],['townswoman-2',61.6,86],['towngirl-2',60.4,87.2],['townelder-2',59.4,84.6]].slice(1);
for(const [id,x,y] of folk)k.actor(id,[x,y],{role:'NPC',look:[74,70]});
k.actor('quay-drowned',[69,69],{kind:'drowned',level:18,role:'A1',look:[80,84]}).actor('quay-drowned-b',[80,66.6],{kind:'drowned',level:18,role:'A1',look:[84,84]}).actor('quay-ghost',[86.4,66],{kind:'ghost',level:18,role:'A1',look:[90,84]}).actor('quay-shade',[92,70],{kind:'shade',level:18,role:'A1',look:[96,84]});
k.actor('yard-human',[92.6,83],{kind:'human',level:18,role:'A1',look:[116,86]}).actor('yard-human-b',[86,82.4],{kind:'human',level:18,role:'A1',look:[116,86]}).actor('yard-hound',[96,88.4],{kind:'lantern',level:18,role:'A1',look:[116,86]});
k.actor('bar-drowned',[31.4,39],{kind:'drowned',level:18,role:'B1',look:[34,48]}).actor('west-guard',[33,80],{kind:'sealGuard',level:18,role:'B2',look:[56,82]}).actor('west-archer',[25,82],{kind:'sealArcher',level:18,role:'B2',look:[56,82]}).actor('west-human',[29,76.6],{kind:'human',level:18,role:'B2',look:[56,82]});
k.spawn('one/0',[62.4,66.6],{kind:'drowned',level:18,role:'S1'}).spawn('one/1',[56,68],{kind:'drowned',level:18,role:'S1'}).spawn('one/2',[92,66.4],{kind:'drowned',level:18,role:'S1'}).spawn('one/3',[101,81.6],{kind:'ghost',level:18,role:'S1'}).spawn('one/4',[52,83],{kind:'shade',level:18,role:'S1'});
k.spawn('two/0',[88,64.4],{kind:'drowned',level:18,role:'S2'}).spawn('two/1',[60,64.6],{kind:'drowned',level:18,role:'S2'}).spawn('two/2',[96,82],{kind:'sealGuard',level:18,role:'S2'}).spawn('two/3',[104,85],{kind:'sealArcher',level:18,role:'S2'}).spawn('two/4',[50,86],{kind:'human',level:18,role:'S2'}).spawn('two/5',[46.4,83.6],{kind:'human',level:18,role:'S2'});
k.rest([141,90,5.6],{name:'나루가 내려다보이는 고개',size:6});
k.walk('start','yard','crowd','pier','dock').walk('pier','west','exit').walk('bridge','bar').walk('pier','bridge').walk('start','tavern').walk('far','far-road');
await k.build();
