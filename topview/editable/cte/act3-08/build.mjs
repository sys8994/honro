// 28장 · 지운 이름과 남은 명령. The magistrate's seat, on fire. It was laid out as a small palace against the foot of
// a granite hill, and only its two courts and the hall keep the line. The hill was there first: a back of rock comes
// through the wall between the courts, a stream is led round a carved stone into the garden pond, and what belongs to
// no court (clerks, kitchens, horses, the hole where papers were buried) has been fitted into what the rock left.
// One pair comes in from the west, the other up out of a cellar on the east, and the fire is between them.
import {chapter,form} from '../act2-kit/kit.mjs';
import {terrace} from '../landform/landform.mjs';
import {wallrun} from '../landform/town.mjs';
import {street,face} from '../landform/street.mjs';
const {smooth,fbm,lerp}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const OUT=4,MID=5.4,MAIN=7,HALL=10.6,EAST=5,POND=8.4,PIT=5.6;
const k=chapter({stage:28,title:'지운 이름과 남은 명령',size:[132,128],play:[8,8,124,114],campaign:{
  placements:{'p-archer':'start-east','p-mage':'start-east-b','p-knight':'start','p-occultist':'start-b'},behaviors:{
  'west-guard':keep('screen',10),'west-ledger':keep('screen',11),'east-guard':keep('sluice',9),'east-drowned':wait(13,'hunt','pond'),'east-drowned-b':wait(13,'hunt','pond'),
  'mid-guard':keep('mid',10),'mid-guard-b':keep('mid',10),'mid-archer':keep('mid',16),
  'main-guard':keep('court',11),'main-guard-b':keep('court',11),'main-archer':keep('court',20),'main-archer-b':keep('court',20),'main-ledger':keep('court',12)}}});

// ── The hill, and what came down from it.
k.form((x,y,z)=>{const n=fbm(x*.05,y*.05,3,71)-.5,flank=Math.max(smooth(x,50,42),smooth(x,82,88));
  return 4.4+n*.9+8*smooth(y,20,-2)+3.6*smooth(y,56,34)*flank+3*smooth(x,9,-2)*smooth(y,96,66)
    +3.8*smooth(x,88,101)*smooth(y,31,15)+2.3*smooth(x,113,118.4)*smooth(y,66,54)+2.5*Math.max(smooth(x,22,13)*smooth(y,58,47),smooth(x,36,28)*smooth(y,53,46)*smooth(y,33,39))*smooth(y,24,32)-1.3*smooth(y,101,109)-1.8*smooth(y,114,126);});
k.grain({relief:.8,swell:.45,rib:.5,bed:.3});
k.erode({deep:3,force:1.3,where:(x,y)=>smooth(y,15,6)});
k.dome({at:[66,3],r:[34,12],yaw:1,rise:10,sheets:5,seed:61});                                  // what the hall leans on
k.dome({at:[36.4,59.6],r:[6.2,6.6],yaw:14,rise:3.6,sheets:3,seed:63,where:(x,y)=>smooth(y,69,65)*smooth(x,44.6,42)}); // through the wall between the courts
k.dome({at:[12.4,36.4],r:[7,11],yaw:-12,rise:4.6,sheets:4,seed:67,lean:[-.2,.2]});             // over the west alley
k.dome({at:[119,28],r:[8.6,13],yaw:10,rise:5.6,sheets:4,seed:71,lean:[-.3,.1]});               // the garden's rock
k.dome({at:[125,114.5],r:[8.5,6],yaw:-20,rise:3.8,sheets:3,seed:83,lean:[-.2,-.1]});             // where the stream turns under the hill
k.dome({at:[123,9.6],r:[8.4,8],yaw:24,rise:5,sheets:4,seed:89,lean:[-.25,.2]});                 // over the head of the led water
k.dome({at:[131,79],r:[6,14],yaw:4,rise:5,sheets:3,seed:97,lean:[-.4,0]});                      // the far side of the stream
k.dome({at:[121,90.4],r:[5,4],yaw:0,rise:3.2,sheets:2,seed:73});                               // the cellar is cut into it
k.dome({at:[96.6,64.4],r:[6,4.6],yaw:-18,rise:2,sheets:2,seed:79});                            // the pond stands behind this

// ── Made ground. The courts are level; nothing else is.
k.shelf('front',[66,99,OUT],{shape:[{line:[[20,99,3.6],[50,99.4,3.2]]},{line:[[82,99.4,3.2],[99,98.8,3.6]]}],lip:2.4}).shelf('mid',[66,80,MID],{shape:[{line:[[43,74.2,6.4],[89,74.2,6.4]]},{line:[[43,87,6.4],[89,87,6.4]]}],lip:1.2,exact:true});
k.shelf('west',[24,72,MID],{shape:[{line:[[20,61,8],[20,77,7.6]]},{line:[[27,60,6.6],[27,79.4,7.4]]}],lip:1.8,exact:true}).shelf('east',[111,82,EAST],{shape:[{line:[[108,74,6],[110.6,87.6,6.6]]}],lip:2.4,exact:true});
k.shelf('main',[66,52,MAIN],{shape:[{line:[[41.4,36,4.6],[41.4,46.6,4.6]]},{line:[[90,40.6,4.2],[90,46,4.2]]},{line:[[45,46,6.6],[87,46,6.6]]},{line:[[51,55.4,6.6],[87,55.4,6.6]]}],lip:1.2,exact:true}).shelf('hall',[66,26,HALL],{shape:[{line:[[55,24,7.6],[79,24,8]]},{line:[[53,30,6.6],[79,30,6.6]]}],lip:1.2,exact:true});
k.shelf('garden',[106,51,POND],{shape:[{line:[[100.4,51,4.4],[111.8,51.8,5.8]]}],lip:2.4}).shelf('back',[24,30.6,8.4],{r:4.6,lip:3}).shelf('stream-stone',[110,22.6,10.95],{r:4.6,lip:1.6});
k.shelf('pit',[37,30,PIT],{shape:[{line:[[35.4,29.8,3],[38.8,29.8,3]]}],lip:1.1,exact:true});

// ── Ways. West: the clerks' lane, the way behind their rows, the way by the ginkgo.
k.trail('west-lane',[[12,97,OUT],[17,92,4.6],[21,85.4,5.2],[22,78,MID],[22,74,MID]],{half:1.7}).trail('west-mid',[[29,78,MID],[36,78,MID],[43,79,MID]],{half:2}).trail('west-main',[[27,60,MID],[31,55.4,6],[36,52.2,MAIN],[41,51,MAIN]],{half:1.8});
k.trail('west-back',[[12.4,97,OUT],[10.6,88,4.2],[9.8,79,4.8],[9.4,70,5.4],[10,60,6.1],[11.6,51.6,7.2],[14.6,44,8.7],[13,37,10.2]],{half:1.1,shoulder:1.2}).trail('west-over',[[13,37,10.2],[17.6,33,9.1],[24,30,8.4]],{half:1.1,shoulder:1.4});
k.trail('blind',[[36,99,OUT],[33.2,94,4.4],[33.4,88.4,5.2],[35,82,MID]],{half:1.1,shoulder:.9}).trail('ginkgo',[[35.4,78,MID],[41,72,5.8],[43.4,65.6,6.6],[47.4,60,MAIN]],{half:1.3,shoulder:1});
k.trail('to-back',[[36,52.2,MAIN],[33,46.4,7.1],[29,40,7.9],[25.6,34.6,8.4],[24,30,8.4]],{half:1.6,shoulder:1.4}).trail('pit-down',[[29.4,39,7.9],[33.6,36.8,7],[37,33.4,PIT]],{half:1.3,shoulder:.7});
k.trail('pit-rim',[[24,30,8.4],[28.6,25.2,8.5],[36,24.2,8.7],[43,24.2,9.1],[47.4,26,10.3],[50,27.4,HALL]],{half:1.2,shoulder:.9}).trail('over-wall',[[24,28,8.4],[23.8,23,8.2],[21,18.8,7.1],[18.6,16.8,6.6]],{half:1.5});
// Over the hall: along the bare back, and down into the garden.
k.trail('crest',[[43,24.2,9.1],[43.6,19,11.4],[47.4,14.2,14.1],[53,11.6,16.5],[59,10.4,18.3],[66,10,18.9],[73,10.4,18.3],[79,11.6,16.6],[86,14,14],[95,16.6,12.4]],{half:1.6,shoulder:.8}).trail('flower-way',[[95,16.6,12.4],[98.6,22,11],[99.6,28,9.5],[98,34,8.6],[97.4,41,POND],[98.4,48,POND]],{half:1.2,shoulder:1});
k.trail('hall-east',[[84.6,28.6,HALL],[89.4,31.8,9.8],[94.6,33.4,9],[97.8,36.4,8.5]],{half:1.2,shoulder:1}).trail('stone-way',[[99.4,29,9.4],[104,27,10],[107.6,24.4,10.9]],{half:1.1,shoulder:1});
// East: up from the cellar, the kitchens, the pond, and round behind over the rock.
k.trail('east-lane',[[114,93,EAST],[110,84,EAST],[107,74,EAST]],{half:1.9}).trail('east-mid',[[103,80,EAST],[97,79,5.3],[90,79,MID]],{half:1.9}).trail('east-garden',[[107,72,EAST],[109,63,6.5],[108.6,55.4,POND]],{half:1.7}).trail('garden-main',[[99,50,POND],[95,50.4,7.5],[89,51,MAIN]],{half:1.8});
k.trail('east-gap',[[90.6,77,MID],[91.6,68.6,6.2],[88.6,60,MAIN]],{half:1.1,shoulder:.9}).trail('east-street',[[113,93.6,EAST],[109,96.6,4.6],[104,98.4,4.1],[98,98.6,OUT]],{half:1.7}).trail('stable-gap',[[96.4,97.6,OUT],[95.4,91,4.8],[92.6,87.6,5.2],[88,87.4,MID]],{half:1.2,shoulder:.9});
k.trail('east-back',[[108,72,EAST],[113.6,68.6,5.2],[118,64,6],[118.8,55,7.4],[118.2,46.6,8.3],[117.2,38,9.6],[116.4,30,11.8],[116.8,22,13.4],[111.4,13.4,13.7],[103,13.6,13.2],[95,16.6,12.4]],{half:1.1,shoulder:1});
// The line of the courts, and the far bank of the stream.
k.trail('axis-low',[[66,111.4,3.5],[66,99.4,OUT],[66,94,MID],[66,90,MID]],{half:2.8,paved:true}).trail('axis-mid',[[66,86,MID],[66,69.4,MID]],{half:2,paved:true}).trail('axis-main',[[66,63,MAIN],[66,43,MAIN]],{half:2,paved:true});
k.trail('far-bank',[[34.4,111.8,2.9],[52,112.4,3],[66,111.6,3.5],[78,112.4,3.1],[88,111,3.1],[100,110.8,3],[110,109.6,3]],{half:1.2,shoulder:1.6}).trail('ford',[[110,109.6,3],[106.8,104.4,2.4],[104.6,99,OUT]],{half:1.4,shoulder:1.6}).trail('slab-way',[[31,104,3.7],[30.4,99,OUT]],{half:1.2});

// ── Water. One stream comes out from under the garden rock, runs down behind the kitchens and passes before the gate.
k.beck('ditch',[[125.6,62,4.1,.8,1.6],[123.4,65,4.1,.9,1.6],[123,69,4.1,.9,1.6],[123.8,75,4.1,.9,1.5],[124.6,82,4.1,1,1.5],[124.6,86,3.4,1,1.5],[123.8,93,3.4,1.1,1.6],[121.4,98.6,2.5,1.2,2],[115.6,103.4,2.5,1.3,2.4],[106.8,104.6,2.5,1.5,3.8],[96,105,2.5,1.5,2],[66,105.2,2.5,1.6,1.8],[48,106.2,2.5,1.5,1.8],[44.6,106.6,1.8,1.5,1.8],[30,109,1.8,1.4,1.8],[18,113.2,1.8,1.4,2],[14,115,1.2,1.4,2],[-3,118.6,1.2,1.5,2]],{depth:.36,flow:.3});
// The other is led round the carved stone and let fall into the pond.
k.beck('led',[[113.6,1,16.4,.7,1.6],[113.3,4.4,16.4,.7,1.6],[112.6,8.6,13.3,.8,1.4],[112.4,14.6,13.3,1,1.6],[112.2,18,10.72,.9,.7],[108.8,19.6,10.72,.75,.6],[107.4,22.2,10.72,.75,.6],[110,24,10.72,.75,.6],[112.4,24.6,10.72,.75,.6],[112.6,27,10.72,.75,.6],[112.2,28.8,8.7,1.5,1],[110.8,31.6,8.7,1.5,1],[109.8,34.2,7.6,1.2,1.2],[109,35.6,7.6,1.2,1.2]],{depth:.34,flow:.3});
// And beyond the back wall the river has already begun.
k.beck('river-head',[[28,1,9.6,1.2,2.6],[24.8,6,9.6,1.3,2.4],[21.6,10.4,6.3,1.6,2.6],[15.4,15.4,6.3,1.8,2.6],[9,18.2,6.3,1.8,2.6],[6,19.2,5,1.8,3],[-3,21.6,5,2,3]],{depth:.36,flow:.4});
k.pond('mirror',{shape:[{line:[[103,38.6,4.6],[109.6,44.4,4.6]]}],level:POND-.8,depth:1.1,shore:.5,flow:[0,0]});

// The kit draws the lip of every fall right across the ground of any other water near it: thin dams, far from their own stream.
// They are taken out again, and the ground is closed over from both sides.
{const lips=[10.72,8.7,7.6,4.1,3.4,2.5,1.8,9.6,6.3,5].map(v=>v+.1),seen=new Map(),key=(x,y)=>Math.round(x*5)+','+Math.round(y*5);
k.touch((x,y,z,q)=>{seen.set(key(x,y),q.wet>1.9&&lips.some(v=>Math.abs(v-z)<1e-6)?null:z);return z;});
k.touch((x,y,z)=>{if(seen.get(key(x,y))!==null)return z;let sum=0,all=0;
  for(const [a,b] of [[1,0],[0,1],[1,1],[1,-1]]){const side=[1,-1].map(s=>{for(let i=1;i<6;i++){const v=seen.get(key(x+a*i*s*.8,y+b*i*s*.8));if(v!=null)return [i,v];}return null;});
    if(side[0]&&side[1]){const [[i,u],[j,v]]=side,w=1/(i+j)**3;sum+=w*(u*j+v*i)/(i+j);all+=w;}}
  return all?sum/all:z;});}
// What the led stream runs over between its pools, and the rock that shuts it in on the east.
k.touch((x,y,z)=>{for(const [x0,x1,y0,top] of [[110,116.4,4.6,16.55],[109.8,115,27.1,10.84]])if(x>x0&&x<x1&&Math.abs(y-y0)<.7)z=Math.max(z,top);
  return x>113.9&&x<117&&y>18.6&&y<28.6?Math.max(z,lerp(11.3+fbm(x*.6,y*.6,2,41)*.8,z,smooth(y,27.4,28.6))):z;});
// The basin under the fall keeps a rim of its own; the pond below it lies a man's height lower.
k.touch((x,y,z)=>{if(y<27.4||y>34)return z;const d=form.nearest([[112.4,28],[112.2,28.8],[110.6,32]],x,y).d;
  return d<1.25?(y>31.7?Math.max(z,8.8):y>28.4&&y<31.3?Math.min(z,8.32):z):Math.max(z,lerp(9.05+fbm(x*.5,y*.5,2,23)*.3,z,x<110?smooth(x,105.4,102.6)+smooth(x,102.6,105.4)*smooth(y,32,34):smooth(d,2.3,4)));});
k.touch((x,y,z)=>{const d=Math.hypot(x-106.4,y-41.6);if(d<3.8)return d<3.3?POND:Math.max(z,POND-.5);
  const deep=form.nearest([[103,38.6],[109.6,44.4]],x,y).d-4.6+(fbm(x*.3,y*.3,2,17)-.5);if(deep<-.2)return Math.min(z,POND-.8-.95*smooth(-deep,.2,1.5));
  if(Math.abs(x-66)<3.2&&y>35.4&&y<41)return Math.min(z,HALL-.5-Math.max(0,y-35.8)*.58);
  return Math.abs(x-66)<3.2&&y>62.6&&y<66.2?Math.min(z,MAIN-.5-Math.max(0,y-63)*.53):z;});
// The channel the water will take when the sluice is opened: out of the pond's bank, down past the jars, along the lower court and under the front wall.
const channel=form.curve([[110.4,57.6,7.4],[106.8,60,6.3],[104.8,63.4,5.5],[105.4,67.4,5],[104.2,71,4.9],[100,73.8,4.86],[95,77.8,5],[90.4,81.2,5.18],[88,81.4,5.22],[72.4,81.4,5.22],[72.2,82.4,5.22],[72.2,93.4,5.2]],.5);
k.touch((x,y,z)=>{const q=form.nearest(channel,x,y);if(y<76&&q.d<6)z=Math.max(z,lerp(q.row[2]+.35,z,smooth(q.d,3.5,6)));z=q.d<1.45?lerp(q.row[2],z,smooth(q.d,.5,1.45)):z;
  // Between the pond's bank and the way behind it the ground comes down as one bank, not as a hole.
  return y>55.5&&y<68&&x>111&&x<120?Math.max(z,lerp(z,8.3-(y-56)*.36,smooth(x,111,113)*smooth(x,120,117.5)*smooth(y,55.5,57)*smooth(y,68,65))):z;});
// Over the stream the ground goes down in small paddies that follow the slope, each with a bank to hold its water; some still do.
const paddy=(x,y)=>{const t=(y-113-1.5*Math.sin(x*.085+.6)-1.1*Math.sin(x*.21))/5.2,n=Math.floor(t);return {n,f:t-n,e:[36,62.6+n*7,87-n*6,108].reduce((d,v)=>Math.min(d,Math.abs(x-v-(y-116-n*5)*(v%2>.7?.55:-.4)-Math.sin(y*1.1)*.3)),9)};};
k.touch((x,y,z)=>{if(y<110.6)return z;const {n,f,e}=paddy(x,y);if(n<0)return z;
  const on=smooth(y,111,113)*smooth(x,30,36)*smooth(x,114,109);
  return lerp(z,2.7-n*.5+.4*Math.max(smooth(f,.60,.72)*(f>.94?.6:1),smooth(e,1.5,.8),n?0:smooth(f,.16,.04)),on);});
k.pond('paddy-a',{at:[75.05,116.03],shape:[{line:[[72,116,1],[80,116,1]]}],level:2.86,depth:.1,shore:.3,flow:[0,0]}).pond('paddy-b',{at:[50.05,117.4],shape:[{line:[[47,117.4,1],[54,117.6,1]]}],level:2.36,depth:.1,shore:.3,flow:[0,0]});
// The rock the hall leans on comes down to its back wall, and the bank to the clerks' office: nobody walks behind either.
k.touch((x,y,z)=>{const n=(fbm(x*.35,y*.35,3,91)-.5)*1.5;
  if(y<18.9&&y>9)z=Math.max(z,lerp(z,Math.min(16.9+n*1.1,HALL-.2+(17.5-y)*2.9+n*smooth(y,17.4,16)),smooth(x,49.5,53)*smooth(x,82.5,79)*smooth(y,9.6,11.6)));
  if(y<52.4&&y>44&&x<33)z=Math.max(z,lerp(z,Math.min(8.7,MID+(51.6-y)*1.5+n*.4*smooth(y,51.4,50.4)),smooth(x,13,15)*smooth(x,31.2,29.6)));
  // The west end of the pit's wall runs into the rock.
  if(y>24.6&&y<29.4&&x<33.4)z=Math.max(z,lerp(z,PIT+3.3+n*.3,smooth(x,33.2,32)*smooth(y,29.2,27.6)));
  // Fallen stone and earth along the foot of the hall terrace.
  if(y>36&&y<40.4&&x>43&&x<89&&Math.abs(x-66)>4.2)z=Math.max(z,MAIN+(.62+n*.3)*smooth(y,40.2,37.9));
  // The spring under the pond's bank.
  if(x>109.8&&x<117&&y>62.6&&y<70.4){const d=Math.hypot((x-112.4)/1.25,y-66.4);z=d<1.75?Math.min(z,lerp(4.5,5.2,smooth(d,1.1,1.75))):d<3.4?Math.max(z,5.24):z;}
  return z;});
k.pond('spring',{at:[112.45,66.43],shape:[{line:[[112,66.4,1],[112.8,66.4,1]]}],level:4.95,depth:.4,shore:.4,flow:[0,.02]});
const yard=(x,y)=>x>44&&x<89&&y>16&&y<94.4||x>12&&x<34&&y>53&&y<86;
const fires=[[65,83.2],[64.9,67.9],[49.7,52],[82.2,52],[65,44.8],[42.2,77.6],[90,79.6]];
// Earth has crept over the old paving and frost has let it down: the courts are level only from far off.
k.touch((x,y,z)=>{const court=x>45&&x<88.4&&(y>41&&y<60||y>67&&y<93.6);if(!court&&!(Math.abs(x-66)<13&&y>28.6&&y<34.4))return z;
  const at=y<36?HALL:y<62?MAIN:MID;if(Math.abs(z-at)>.12||form.nearest(channel,x,y).d<1.7)return z;
  const axis=smooth(Math.abs(x-66),1.2,3),n=y<36?fbm(x*.5+3,y*.5,2,103)-.03:fbm(x*.26+3,y*.26,2,101)*.7+fbm(x*.62,y*.62,2,107)*.3,burnt=Math.min(...fires.map(f=>Math.hypot(x-f[0],y-f[1])));
  return z+((y<36?.2:.3)*smooth(n,.44,.68)*lerp(.45,1,axis)-.05)*smooth(burnt,2.6,4);});
k.touch((x,y,z)=>x>40.2&&x<44.4&&y>36.6&&y<50?Math.max(z,MAIN+.34*smooth(y,49.8,48.6)*smooth(x,44.4,43.6)):z);           // what the west cloister stood on
// Kitchen plots, ridged by the hoe.
const plots=[[[18.6,99.2],[20.6,94.4],[23.2,94.6],[23,99.6]],[[95.4,101],[101,101.6],[107.6,100.6],[107,102.6],[96,103]]],inside=(p,x,y)=>p.reduce((c,a,i)=>{const b=p[(i+1)%p.length];return (a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]?!c:c;},false);
k.touch((x,y,z)=>plots.some(p=>inside(p,x,y))?z+.13+.13*Math.cos((y+x*.12)*Math.PI/.8/1.5):z);
k.paint((x,y,q,m)=>{const b=k.bare(x,y)+(fbm(x*.3,y*.3,2,9)-.5)*.5,n=fbm(x*.1,y*.1,3,31);
  if(Math.hypot(x-110,y-22.6)<4.6+n)return 'rock';
  if(y>11.4&&y<18.4&&x>50.5&&x<81.5&&q.way>.8+n)return 'rock';
  if(plots.some(p=>inside(p,x,y)))return 'dirt';
  if(y>112.4&&x>34&&x<110){const c=paddy(x,y);if(c.n>=0)return c.f>.6||c.e<1.2?'grass':'dirt';}
  if(b>.44&&!(yard(x,y)&&q.slope<6))return 'rock';
  if(form.nearest(channel,x,y).d<.62)return 'rock';
  if(q.wet<.2)return m;
  if(Math.abs(x-66)<2.2&&y>38&&y<112&&q.slope<24)return 'path';
  if(q.slope<24&&yard(x,y))return n>.7&&q.way>3?'grass':fbm(x*.23+7,y*.23,2,53)>.6?'path':'dirt';
  if(q.slope<24&&x>31&&x<42&&y>25&&y<35)return 'dirt';
  if(q.slope<30&&q.way<1.1+n*2.2)return 'dirt';
  return q.slope<26&&(x>93&&y>60||x<44&&y>84)&&n>.6?'dirt':m;});

const lay=(id,asset,x,y,z,yaw=0,o={})=>k.work(id,[x,y],z,{part:[asset]},{face:[x+Math.sin(yaw/57.3)*20,y+Math.cos(yaw/57.3)*20],part:id.split('-')[0],...o});
// Laid on ground of any slope and let into it a little.
const lie=(id,asset,x,y,{sink=.12,...o}={})=>k.lay(k=>k.prop(id,asset,[x,y],{pad:false,airborne:true,floor:true,z:+(k.ground(x,y)-sink).toFixed(2),...o}));
const on=(id,asset,x,y,o={})=>k.lay(k=>k.prop(id,asset,[x,y],{pad:false,...o}));

// ── The line: bridge, gate, lower court, burnt gate, great court, hall.
k.bridge('front-bridge',[66,109.4,3.5],[66,101.2,OUT],{style:'granite'});
k.work('gate-out',[66,94.6],MID-.08,{gate:['act3-inner-gate']},{face:[66,120],floor:true,part:'gate'});
k.prop('gate-burnt','act3-gate-burnt',[66,59.4],{face:[66,90],pad:false}).prop('great','act3-great-hall',[66,22.4],{face:[66,60]});
for(const [i,x] of [48,54,59.8,72.2,78,84].entries())k.work('bank-'+i,[x,36.6],HALL-3.6,{stone:['act3-revet']},{face:[x,60],floor:true,part:'bank'});
k.work('flight',[66,39],HALL-3.6,{stone:['act3-flight']},{face:[66,60],floor:true,part:'bank'});
for(const [i,x] of [53.8,59.8,72.2,78.2,84.2].entries())k.work('step-'+i,[x,63.8],MAIN-1.9,{stone:['act3-revet-low']},{face:[x,90],floor:true,part:'step'});
k.work('flight-low',[66,64.8],MAIN-1.8,{stone:['act3-flight-low']},{face:[66,90],floor:true,part:'step'});
// Rooms with their backs to the higher ground: the clerks' office, and the one like it that is gone.
k.prop('office','act3-office',[85,71.8],{yaw:270}).prop('office-gone','act3-burnt-house-b',[53.4,71.4],{face:[53.4,90]});
// The west cloister is down, the length of it. What burns in the courts is what fell there or was dropped there.
for(const [i,[x,y,yaw,scale]] of [[41.8,39.4,86,1],[41.5,46.6,274,.94],[49.2,50.7,12,.96],[63.6,44.5,84,.72],[63.4,68.6,196,.72],[42.2,76.6,150,.62]].entries())k.prop('bay-'+i,'act3-fallen-bay',[x,y],{yaw,scale,pad:false});
k.prop('burnt-cart','act3-fallen-cart',[63.4,83.8],{yaw:38}).prop('burnt-shelf','act3-bookshelf-fallen',[82.8,50.6],{yaw:98}).prop('burnt-goods','act3-goods-b',[90.4,80.6],{yaw:12});on('papers-c','act3-airing-books',68,85.6,{yaw:50});on('papers-d','act3-airing-books',81.6,53.2,{yaw:-24});on('papers-e','act3-airing-books',51.4,54.2,{yaw:76});on('armour-d','act3-fallen-armour',66.6,45.4,{yaw:30});
// Ledgers let fall on the way from the hall to the gate, and a bay of the east side that went the same way.
k.prop('bay-6','act3-fallen-bay',[78.4,44.8],{yaw:-32,scale:.86,pad:false}).prop('drop-shelf','act3-bookshelf-fallen',[55.6,45.6],{yaw:-35});on('drop-a','act3-airing-books',57.4,48.4,{yaw:15});on('drop-b','act3-airing-books',59.2,56.2,{yaw:-50});on('drop-c','act3-airing-books',62.4,75.4,{yaw:28});
k.prop('gallery-e','act3-burnt-house',[91.4,43.2],{yaw:270});
wallrun(k,'front-wall',[[43.4,94.8],[60.8,94.8]],{kind:'long'});wallrun(k,'front-wall-e',[[71.2,94.8],[89.4,94.8]],{kind:'long'});
wallrun(k,'court-w',[[43.4,94.6],[43.2,82]],{kind:'yard'});
wallrun(k,'court-e',[[89.4,94.6],[89.6,76.6]],{kind:'yard',gaps:[[89.6,87.4,3.2],[89.6,79,4.6]]});
wallrun(k,'upper-w',[[51,61.9],[60,61.9]],{kind:'yard'});wallrun(k,'upper-e',[[71.6,63.1],[77.4,63.1]],{kind:'yard',part:'step'});wallrun(k,'upper-e4',[[77.4,63.1],[80.3,63.1]],{assets:['act3-yard-wall-fallen'],part:'step'});wallrun(k,'upper-e2',[[92.8,62],[92.6,55.4]],{kind:'yard'});wallrun(k,'upper-e3',[[92.4,48.4],[92.2,48]],{kind:'yard'});
wallrun(k,'rock-wall',[[44.6,57.4],[41,55.2]],{kind:'yard'});
for(let i=0;i<5;i++)lay('flags-a'+i,'act3-paving',66,90.4-i*4.3,MID,0);for(let i=0;i<4;i++)lay('flags-c'+i,'act3-paving',66,57.4-i*4.3,MAIN,0);for(const s of [-1,0,1])lay('flags-e'+s,'act3-paving',66+s*6.2,31.2,HALL,0);
for(const [i,[x,y,yaw,w,d]] of [[59.7,49.6,2,1,1],[72.6,51.4,-1,1.1,1.25],[53.8,48.4,-4,.86,.7],[78.6,48.6,3,.8,.8],[47.4,50.6,5,1,.5],[85.6,50.8,-3,1,.5],[59.8,78.6,-2,1,1.1],[72.4,77.6,2,1,.8],[58.4,82.4,6,.9,.5],[53,79.6,-8,.6,.5],[48.4,79.4,3,.9,.5],[79,75.2,1,1.1,.5],[42.6,43,90,.9,.7]].entries())lay('flags-b'+i,'act3-paving',x,y,x<44?MAIN+.3:y>64?MID:MAIN,yaw,{axes:[w,1,d]});
for(const [i,[x,y,yaw]] of [[49,40.7,0],[56,40.7,0],[76,40.7,0],[83,40.7,0]].entries())lay('gutter-'+i,'land-street-drain',x,y,MAIN-.1,yaw);
for(let i=0;i<4;i++)for(const s of [-1,1])k.prop(`rank-${i}${s}`,'act3-tomb-post',[66+s*4.4,56-i*3.6],{scale:.62});
// Lower court: the well, what was carried out and dropped.
k.prop('court-well','act2-well',[52,81.6],{yaw:20}).prop('court-trough','land-trough',[54.4,82.8],{yaw:70}).prop('main-pine','act2-cloud-pine',[87.2,56.6],{yaw:200,scale:.72,pad:false}).prop('armour','act3-fallen-armour',[52,77],{yaw:40}).prop('armour-b','act3-fallen-armour',[80,86.4],{yaw:-60}).prop('spears','act3-spear-rack',[85.4,60],{face:[70,58]}).prop('bar','act3-barricade',[47.4,75.6],{face:[60,84]}).prop('bar-b','act3-barricade',[71.4,76.4],{face:[72,90]}).prop('papers','act3-bookshelf-fallen',[77.6,77.6],{yaw:130}).prop('papers-b','act3-goods-b',[78.8,68.8],{yaw:40}).prop('court-pine','pine_b',[85.6,90.6],{scale:.8}).prop('court-maple','act3-maple-red',[77.6,91],{yaw:40,pad:false,scale:.9}).prop('guard-shed','act3-fallen-house',[50.4,89.6],{yaw:8}).prop('banner-w','act3-banner-torn',[57.6,42.4],{yaw:15}).prop('banner-e','act3-banner',[73.4,42.4],{yaw:-10}).prop('chest-court','act3-bookshelf-b',[78.8,54],{yaw:64}).prop('armour-c','act3-fallen-armour',[55.4,50.4],{yaw:110}).prop('drum-w','act3-goods-b',[86,42],{yaw:15});
// Hall terrace.
k.prop('records','act3-desk',[62,28.6],{face:[62,40]}).prop('shelf-a','act3-bookshelf-fallen',[72,29.4],{yaw:20}).prop('shelf-b','act3-bookshelf',[78,28],{face:[78,44]}).prop('brazier','act3-brazier',[59,45.6]).prop('brazier-b','act3-brazier',[73,45.6]).prop('water-jar','cave-jar',[56,34.6],{scale:1.5}).prop('water-jar-b','cave-jar',[76.4,34.6],{scale:1.5});

// The drain of the lower court, cut stone, dry until someone opens the pond.
for(const [i,[x,y,yaw]] of [[86.7,81.4,0],[81,81.4,0],[75.3,81.4,0],[72.2,85.2,90],[72.2,90.9,90]].entries())lay('drain-'+i,'land-street-drain',x,y,MID-.13,yaw);

// ── The rock and the ginkgo.
k.prop('ginkgo','act3-ginkgo-burnt',[37.4,67.6],{yaw:-10});

// ── West yard, and the clerks' lanes under it.
k.prop('west-rooms','act3-row-rooms-dark',[14,68],{yaw:90}).prop('west-office','act3-office-dark',[23,55],{face:[23,80]}).prop('screen-gate','act3-tall-gate',[31.6,69],{yaw:90});
wallrun(k,'screen',[[31.6,60.6],[31.6,66.6]],{kind:'yard'});wallrun(k,'screen-b',[[31.6,71.4],[31.8,75.4]],{kind:'yard'});
wallrun(k,'west-south',[[12,85.8],[19.4,87]],{kind:'yard'});wallrun(k,'west-south-b',[[23.4,87],[31.6,88.8]],{kind:'yard'});wallrun(k,'west-south-c',[[35.2,88],[43,87]],{kind:'yard'});
k.prop('clerk-a','act3-tile-house-b-dark',[26.8,94.2],{yaw:268}).prop('clerk-b','act3-shop',[38.6,93],{yaw:-6}).prop('clerk-c','act3-straw-house-b',[5.8,90],{yaw:64});
k.prop('dry-well','act2-well',[23.8,100.6],{yaw:-15}).prop('persimmon','land-winter-persimmon',[21.8,97.6],{pad:false}).prop('wash-stone','bedrock-slab',[24.6,69.4],{yaw:20,scale:.6}).prop('yard-shrub','pine_a',[23.6,73.6],{pad:false,scale:.7}).prop('lane-maple','act2-maple',[31,98],{yaw:50,pad:false}).prop('hives','land-hives',[14.4,54.8],{yaw:78}).prop('buckets','act2-jars',[26.4,100],{yaw:12,scale:.8}).prop('lamp-w','act3-paper-lamp',[13.62,96.42]).prop('lane-goods','act3-goods-a',[14.1,93.4],{yaw:35}).prop('lane-jars','act2-jars',[18.9,91.6],{yaw:66,scale:.9}).prop('back-lamp','act2-lantern-post',[12.4,87.2]).prop('back-maple','act3-maple-red',[7.6,85.8],{yaw:60,pad:false,scale:1.05}).prop('knobs','act3-tag-rack',[21.3,85.6],{face:[26,84]}).prop('cart-w','act3-load-cart',[27.25,81.39],{yaw:50}).prop('goods-w','act3-goods-b',[18.4,75.4],{yaw:20}).prop('yard-tree','act2-maple',[29.4,73.6],{pad:false}).prop('west-jars','act2-jars',[28.2,63.4],{yaw:4}).prop('west-rick','land-wood-rick',[17.6,63.4],{yaw:90}).prop('blind-lean','act3-lean-to-b',[31.6,85.4],{yaw:12});
wallrun(k,'lane-wall-b',[[19.4,94],[22.4,90.2]],{kind:'mud'});
wallrun(k,'alley-w',[[7.6,84],[7.4,74],[7.6,64]],{kind:'mud'});

// ── Behind: the paper store, the hole they buried it in, the fallen wall, the river.
k.prop('store','act3-storehouse',[34.2,19.4],{face:[35,60]});
for(const [i,[x,y,yaw]] of [[33.6,25.9,2],[38.9,26.4,-2],[42.6,29.6,268]].entries())k.work('pitwall-'+i,[x,y],PIT-.5,{stone:['act3-revet']},{face:[x+Math.sin(yaw/57.3)*20,y+Math.cos(yaw/57.3)*20],floor:true,part:'pitwall'});
k.prop('pit-books','act3-airing-books',[35.2,29.4],{yaw:24}).prop('pit-books-b','act3-airing-books',[39.6,29],{yaw:80}).prop('pit-ladder','act3-goods-a',[33.4,32],{yaw:30});
wallrun(k,'back-wall',[[8.4,31.4],[13.4,28],[20.6,24.6],[28.2,21]],{kind:'yard',gaps:[[23.8,23.1,3]]});
k.prop('lamp-back','act2-lantern-post',[27.4,31.4]).prop('river-pine','pine_b',[27.4,12],{pad:false,scale:1.1});

// ── The garden: carved stone, pond, flower terraces.
k.prop('sluice-wheel','act2-sluice-wheel',[112.4,55.2],{face:[108,66]}).prop('sluice-gate','act2-sluice-gate-closed',[115.4,51],{yaw:90,scale:.6});
k.prop('pavilion','act2-pavilion',[106.4,41.6],{face:[106.4,60],scale:.72,pad:false}).bridge('isle-way',[101,49.6,POND],[104.8,44,POND],{style:'timber',width:1.8});
const beds=(x,y,c)=>smooth(x,97.6,96.4)*smooth(c.way,.3,1.2);
terrace(k,'bed-a',[[90.4,29.2],[94.4,29.2]],{top:10.4,back:2.6,front:1.4,where:beds});terrace(k,'bed-b',[[90.4,25.2],[94.4,25.2]],{top:11.6,back:2.6,front:1.4,where:beds});terrace(k,'bed-c',[[90.4,21.2],[94.4,21.2]],{top:12.7,back:3.4,front:1.4,where:beds});
on('bed-maple','act3-maple-red',91.4,20,{scale:.9});on('chimney','land-chimney',91.4,23.5);on('chimney-b','land-chimney',89.8,27.2);on('az-a','act2-asters',91.6,27.2);on('az-c','act2-asters',95.2,27.3);on('az-d','act2-asters',93.8,23.5);
// Two sat by the carved stone long enough to cut a board into it.
k.prop('stone-pine','act2-cloud-pine',[105.4,18.6],{yaw:35,pad:false,scale:.8});on('stone-board','act2-baduk',109.6,22.2,{yaw:20});on('stone-cup','act3-soban',111.4,23.2);
for(const [i,[x,y,yaw,scale]] of [[106.2,21.4,80,1],[111.2,21,100,.9]].entries())on('seat-'+i,'act2-pond-stone-a',x,y,{yaw,scale});
k.prop('lamp-pond','act2-lantern-post',[104.6,53]).prop('isle-table','act3-soban',[100.4,52.6]).prop('pond-maple','act3-maple-red',[99.4,55]);
on('lily-a','act2-lilies',101.8,38.8,{z:POND-.78,airborne:true});on('lily-b','act2-lilies',110.8,45.4,{z:POND-.78,airborne:true});

// ── East: kitchens, horses, the cellar mouth.
k.prop('cellar','act2-door-shut',[118,90.2],{face:[112,96]}).prop('east-rooms','act3-row-rooms-cold',[117.4,79],{yaw:270}).prop('kitchen','act3-tile-house-cold',[102.4,88.6],{yaw:-7}).prop('kitchen-well','act2-well',[108.4,79.4],{yaw:40}).prop('kitchen-trough','land-trough',[106.6,81.4],{yaw:15}).prop('kitchen-rick','land-wood-rick',[98,85],{yaw:8}).prop('stable','act3-lean-to',[92.6,92.4],{yaw:90,scale:1.2}).prop('stable-trough','land-trough',[96.6,94],{yaw:80}).prop('rick','land-field-stook',[101,95.6],{}).prop('cart-e','act3-load-cart',[103.6,75],{yaw:-60}).prop('goods-e','act3-goods-a',[110.4,87.4],{yaw:-30}).prop('wash-line','land-wash-line',[110.56,82.36],{yaw:12}).prop('orchard-a','act2-willow-old',[114.4,61.6],{yaw:140,pad:false,scale:.7,airborne:true,floor:true,z:6.1}).prop('lamp-e','act3-paper-lamp',[110.07,96.67]).prop('east-pine','pine_a',[106.6,94.6],{yaw:70,pad:false,scale:.9});
lie('street-mill','land-millstone',93.4,98.4,{yaw:20,sink:.05});
wallrun(k,'plot-dyke',[[97.8,100.7],[102.4,100.9],[107.2,99.9]],{kind:'dyke',gaps:[[105,100.4,3]]});wallrun(k,'kitchen-wall',[[107.4,92.2],[103.6,93.4],[98.8,94]],{kind:'low',gaps:[[102.4,93.6,1.8]]});
for(const [i,[x,y,yaw]] of [[111,71.6,80],[110.3,77.2,86]].entries())lay('spill-'+i,'land-street-drain',x,y,EAST-.12,yaw);
for(const [i,[a,x,y,yaw,scale]] of [['bedrock-slab',112.4,64.3,10,1.5],['act2-pond-stone-b',110.8,65,60,1],['act2-pond-stone-a',111.2,68.2,20,.9],['bedrock-slab',114.6,65.4,70,1],['act2-pond-stone-c',114,67.6,0,.9]].entries())lie('spring-'+i,a,x,y,{yaw,scale});
// Where the made banks end they have come apart.
for(const [i,[a,x,y,yaw,scale]] of [['act2-pond-stone-b',95,71.4,70,1],['erratic',97.4,30.6,10,.7],['bedrock-slab',97,25.9,50,1],['act2-pond-stone-b',97.2,22.2,20,.9],['erratic',87.4,30.6,0,.8],['bedrock-slab',97.3,20.4,100,1.4],['bedrock-slab',97.2,24.4,60,1.2],['act2-pond-stone-b',97.6,28.6,10,1],['erratic',47.2,39,40,.7],['bedrock-slab',58.6,38.9,15,1],['bedrock-slab',75.4,38.8,190,1.1],['erratic',86.6,38.8,0,.8],['erratic',32.6,28.6,30,.9]].entries())lie('loose-'+i,a,x,y,{yaw,scale});
terrace(k,'jar-bank',[[97.6,70.8],[101.6,70.8]].map(r=>r),{top:6.7,back:3.2,front:1.4,where:(x,y,c)=>smooth(c.way,.3,1.2)});
on('jars-a','act2-jars',97,68.8,{yaw:6});on('jar-shrub','shrub',104.2,70.6,{scale:1.2});on('jars-b','act2-jars',99.8,68.4,{yaw:-9,scale:1.12});


// ── The town the office ruled. It stands as close to the walls as it was let: clerks' lodgings on the west, cooks and grooms
// on the east, and along the stream before the gate a street of wine shops whose windows lie in the water all night.
const {town,climb,lamps,stand}=street(k);
town('q-ringE-a','act3-low-hut',[14.0,88.9,4.3],face(-79));town('q-ringE-b','act3-low-hut',[13.04,83.63,4.46],face(-85));town('q-ringE-c','act3-two-front',[13.00,79.03,4.74],face(-86));
town('q-ringE-d','act3-low-hut',[13.17,58.28,5.61],face(-98));town('q-ringE-f','act3-three-corner',[17.1,47.0,8.4],face(-111));
town('q-ringW-a','act3-two-round',[8.91,95.46,4.25],face(102));town('q-ringW-c','act3-two-front',[7.14,57.48,5.65],face(81));
town('q-ringW-e','act3-two-round',[9.5,47.6,8.1],face(67));town('q-clerkW-b','act3-two-front',[18.21,82.45,5.34],face(80));town('q-clerkW-c','act3-low-hut',[19.09,77.97,5.40],face(87));
town('q-clerkE-a','act3-two-front',[16.15,97.42,4.27],face(-136));town('q-clerkE-b','act3-two-round',[24.35,84.09,5.40],face(-102));town('q-yardS-a','act3-two-front',[38.72,81.59,5.40],face(172));
town('q-midL-a','act3-low-hut',[34.65,74.68,5.41],face(45));town('q-midL-b','act3-low-hut',[36.97,72.32,5.40],face(47));town('q-midL-c','act3-two-front',[40.78,64.42,6.11],face(64));
town('q-midR-b','act3-low-store',[45.76,68.87,5.54],face(-110));town('q-frontS-a','act3-three-store',[15.28,102.32,4.19],face(177));town('q-frontS-b','act3-two-round',[27.38,102.59,3.88],face(177));
town('q-frontE-a','act3-three-loft',[70.79,101.71,4.09],face(180));town('q-frontE-b','act3-two-front',[85.66,101.71,4.01],face(180));town('q-frontM-a','act3-three-loft',[39.3,101.49,4.01],face(180));
town('q-frontM-b','act3-three-store',[47.48,101.69,4.01],face(180));town('q-frontM-c','act3-low-shop',[53.52,101.19,4.15],face(180));town('q-frontM-d','act3-two-round',[59.11,101.29,4.38],face(180));
town('q-wayeS-a','act3-low-shop',[109.36,99.49,4.46],face(-154));town('q-wayeS-b','act3-low-hut',[113.85,96.75,4.89],face(-141));town('q-dockL-b','act3-low-store',[110.37,103.89,2.35],face(-61));
town('q-farN-a','act3-two-front',[37.23,108.73,2.85],face(-3));town('q-farN-b','act3-two-round',[42.30,109.05,2.96],face(-2));
town('q-farN-c','act3-two-straw',[47.15,109.22,2.96],face(-2));town('q-farN-d','act3-low-hut',[55.81,109.35,3.14],face(4));town('q-farN-e','act3-two-front',[60.38,108.72,3.35],face(4));
town('q-farN-f','act3-three-loft',[70.63,108.63,3.42],face(-5));town('q-farN-g','act3-low-shop',[83.07,108.71,3.08],face(9));town('q-farN-h','act3-two-round',[88.93,107.92,3.09],face(3));
town('q-farN-i','act3-two-straw',[93.69,107.80,3.06],face(0));town('q-farN-j','act3-low-hut',[97.75,107.97,3.03],face(1));town('q-farN-l','act3-low-hut',[104.31,107.45,2.97],face(7));
town('q-farS-a','act3-two-front',[36.94,115.11,2.92],face(177));town('q-farS-c','act3-two-round',[48.64,115.44,2.70],face(179));town('q-farS-h','act3-two-round',[73.70,115.25,3.24],face(175));
town('q-farS-j','act3-low-hut',[82.83,114.71,3.10],face(-170));town('q-kitW-a','act3-two-round',[109.87,91.45,5.00],face(115));town('q-kitW-b','act3-low-hut',[107.15,84.51,4.89],face(110));
town('q-kitW-c','act3-low-hut',[105.10,77.88,4.96],face(106));town('q-kitE-b','act3-low-hut',[113.09,83.88,4.84],face(-68));town('q-officeL-b','act3-two-round',[33.23,40.90,7.60],face(-58));
town('q-officeL-c','act3-low-hut',[35.15,44.41,7.19],face(-60));town('q-officeR-b','act3-two-round',[25.27,39.95,8.05],face(123));town('q-officeR-d','act3-two-round',[29.67,46.94,7.36],face(121));
town('q-officeR-e','act3-low-hut',[31.95,50.59,7.00],face(117));town('q-eastL-b','act3-low-hut',[120.55,41.70,8.99],face(-83));town('q-eastL-c','act3-two-front',[121.81,51.53,7.68],face(-86));
town('q-eastL-d','act3-two-round',[121.86,56.86,7.03],face(-91));town('q-eastL-e','act3-low-hut',[121.33,61.99,6.26],face(-98));town('q-eastL-f','act3-two-front',[119.23,67.24,5.73],face(-126));
town('q-eastR-d','act3-two-round',[113.82,35.68,10.16],face(97));town('q-eastR-f','act3-two-front',[114.67,43.87,8.60],face(97));town('q-eastR-h','act3-two-round',[115.67,55.20,7.66],face(90));
town('q-stabL-a','act3-two-front',[94.86,75.93,5.15],face(-1));town('q-stabL-b','act3-low-hut',[99.52,76.55,5.20],face(-8));
town('q-dockR-a','act3-two-front',[103.45,104.51,2.49],face(115));climb('q-frontS-a');climb('q-frontM-b');
// ── Before the gate: the stream, the stones with names on them.
for(const [i,[x,a,yaw]] of [[50.2,'act3-stele',3],[52.2,'act3-stele-scratched',-5],[54.1,'act3-stele-scratched',2],[56.4,'act3-stele',-2],[58.2,'act3-stele-scratched',6]].entries())k.prop('stele-'+i,a,[x,96.8],{yaw});
// Harvest left standing on the far bank, and the hut of whoever watched it.
for(const [i,[x,y,yaw]] of [[44.6,115.4,0],[74.8,121,40],[70.6,121.4,80],[90.4,116,20],[93.2,117.6,60]].entries())k.prop('stook-'+i,'land-field-stook',[x,y],{yaw});
k.prop('field-hut','land-straw-hut',[103.6,113.4],{yaw:-24,scale:.9}).prop('sotdae','act3-sotdae-b',[59.4,115.6],{yaw:15}).prop('bank-maple','pine_b',[75.6,109.2],{yaw:210,pad:false,scale:1.05}).prop('far-stone','erratic',[112.4,112.4],{yaw:60});
k.prop('red-gate','act3-red-gate',[66,112.6],{}).prop('willow','act2-willow-old',[78.6,110],{yaw:30}).prop('willow-b','act2-willow-old',[53,110.3],{yaw:200,scale:.86}).prop('front-room','act3-watch-room-cold',[80,99.2],{yaw:0,scale:.9}).prop('front-goods','act3-goods-b',[74.21,98.88],{yaw:-30}).prop('front-cart','act3-load-cart',[87.08,98.39],{yaw:80}).bridge('slab',[33.6,111.8,2.9],[31.2,104.2,3.6],{style:'cave-slab',width:1.7});

for(const [i,[a,x,y,z,yaw]] of [['c',18,141,.6,0],['a',50,138,1,180],['b',84,138,1,0],['c',117,140,.8,180],['b',-17,62,3.4,90],['c',-18,95,2.4,270],['a',149,60,3,90],['c',149,94,2,270],['d',152,28,6,90],['b',-20,28,5,270]].entries())lay('city-'+i,'act3-quarter-'+a,x,y,z,yaw);
for(const [i,[a,x,y,yaw,scale=1]] of [['bedrock-slab',45.4,57.6,30,.8],['erratic',34.4,63.2,0],['act2-pond-stone-a',97.6,49,20],['act2-pond-stone-b',114.4,40,70],['act2-pond-stone-c',106.4,50.6,10],['act2-pond-stone-b',102.4,32.6,200],['erratic',21,20.6,40],['bedrock-slab',16.4,39.6,70,.7]].entries())k.prop('stone-'+i,a,[x,y],{yaw,scale});
const field=(x0,x1,n)=>{const line=(f,rev)=>{const o=[];for(let x=x0;x<=x1;x+=2)o.push([x,+(113+(n+f)*5.2+1.5*Math.sin(x*.085+.6)+1.1*Math.sin(x*.21)).toFixed(2)]);return rev?o.reverse():o;};return [...line(.12),...line(.62,true)];};
k.sow('stubble',{poly:field(38.4,61,0),patch:.25},{poly:field(66,79,1),patch:.3},{poly:plots[0]},{poly:plots[1]}).sow('rice',{poly:field(89.6,106,0),patch:.38},{poly:field(83,106,1),patch:.3},{poly:field(40,60,2),patch:.3},{poly:field(78,104,2),patch:.35}).sow('reed',{poly:[[16,108],[46,102.4],[64,102],[64,109],[46,110.4],[20,117]],between:[1.95,3],patch:.35,high:1.1,way:.9},{poly:[[69,102],[118,98],[122,104],[104,108.6],[69,109]],between:[2.65,3.3],patch:.45,high:1,way:.9});
k.scatter({id:'pine',of:{pine_a:38,pine_b:32,'act1-hornbeam':10,'act1-hornbeam-b':10,'act1-oak-b':10},step:3.8,scale:[.9,1.4],slope:[0,46],way:[2.2,60],limit:51,density:(x,y)=>y<16||x<30&&y<46||x>112&&y<34?.85:0});
k.scatter({id:'bamboo',of:{'act4-bamboo-a':1,'act4-bamboo-b':1,'act4-bamboo-c':1},step:2,scale:[.62,.86],way:[.4,9],slope:[0,40],limit:12,density:(x,y)=>x>119.6&&y>34&&y<62?.8:0});
k.scatter({id:'grove',of:{'act4-bamboo-a':1,'act4-bamboo-b':1,'act4-bamboo-c':1},step:1.7,scale:[.5,.72],way:[.5,9],slope:[0,42],limit:16,density:(x,y)=>x>93.4&&x<103.4&&y>57.6&&y<67?.75:0});
k.brush({density:.8,where:(x,y)=>Math.hypot(x-110,y-22.6)>5.4&&(y<36&&(x<46||x>86)||x>113&&y<70||x<12||x<24&&y>87||y>101||x>106&&y>62&&y<100||x>31&&x<42&&y>54&&y<67||y>37.6&&y<40.2&&x>44&&x<88||x>44&&x<89&&(y>42&&y<60||y>67&&y<93)&&fbm(x*.2,y*.2,2,113)>.6&&Math.abs(x-66)>5)});
k.bank({id:'shore',density:.8});

k.anchors({part:[31.6,57],start:[14,95],'start-b':[12.4,97],'start-east':[113,93.6],'start-east-b':[115,92],screen:[29,71],sluice:[110.2,55.8],mid:[66,80],court:[66,51],terrace:[66,32],box:[62,30.4],pond:[101,51.4],isle:[104.6,44.6],gather:[62,53],exit:[24,27.6],out:'exit',
  west:[18,72],'east-door':[113.6,80],'way-out':[18,99],'way-e':[106,98],
  'fire-gate':[66,67.6],'fire-mid':[66,83],'fire-w':[50,53],'fire-e':[82,53],'fire-hall':[66,45],'fire-late-w':[42.6,78.4],'fire-late-e':[90,79],
  'trace-knobs':[19.6,86],'trace-shelf':[72.6,31.2],'trace-isle':[101.8,51.6],'trace-rank':[70.4,52],
  crest:[66,10],overlook:[13,37],'trace-pit':[36.6,31.4],'trace-steles':[54.2,98.6],'trace-ginkgo':[40.4,70.6]});
k.actor('npc-gwakjin',[24,80],{role:'NPC',look:[30,80]}).actor('soldier-1',[21.8,81.4],{role:'NPC',look:[24,80]}).actor('townswoman-1',[16.4,66.6],{role:'NPC',look:[24,68]}).actor('townelder-1',[16.4,70.6],{role:'NPC',look:[24,70]}).actor('townsman-2',[115,77.4],{role:'NPC',look:[108,78]}).actor('townswoman-2',[115,83],{role:'NPC',look:[108,82]});
k.actor('west-guard',[28.4,66],{kind:'sealGuard',level:17,role:'A1',look:[22,84]}).actor('west-ledger',[25,63.4],{kind:'ledgerGhost',level:17,role:'A1',look:[22,84]}).actor('west-lantern',[31,82],{kind:'lantern',level:17,role:'A1',look:[20,86]});
k.actor('east-guard',[107,65],{kind:'sealGuard',level:17,role:'A2',look:[108,80]}).actor('east-drowned',[102.6,51.4],{kind:'drowned',level:17,role:'A2',look:[108,60]}).actor('east-drowned-b',[109.4,50.6],{kind:'drowned',level:17,role:'A2',look:[108,60]}).actor('east-ghost',[104,83],{kind:'ghost',level:17,role:'A2',look:[112,90]});
k.actor('mid-guard',[59,76],{kind:'sealGuard',level:17,role:'B1',look:[44,79]}).actor('mid-guard-b',[74,76],{kind:'sealGuard',level:17,role:'B1',look:[90,79]}).actor('mid-archer',[74.8,87.4],{kind:'sealArcher',level:17,role:'B1',look:[88,80]});
k.actor('main-guard',[60,48],{kind:'sealGuard',level:17,role:'B2',look:[46,52]}).actor('main-guard-b',[73,48],{kind:'sealGuard',level:17,role:'B2',look:[88,52]}).actor('main-archer',[58,32.6],{kind:'sealArcher',level:17,role:'B2',look:[60,54]}).actor('main-archer-b',[75,32.6],{kind:'sealArcher',level:17,role:'B2',look:[74,54]}).actor('main-ledger',[66,33.6],{kind:'ledgerGhost',level:17,role:'B2',look:[66,54]});
k.spawn('hunt/0',[34,79],{kind:'human',level:17,role:'S1'}).spawn('hunt/1',[22,65],{kind:'ghost',level:17,role:'S1'}).spawn('hunt/2',[30,86],{kind:'shade',level:17,role:'S1'});
k.spawn('last/0',[45,41],{kind:'ghost',level:17,role:'S2'}).spawn('last/1',[52,45],{kind:'human',level:17,role:'S2'}).spawn('last/2',[84,45],{kind:'shade',level:17,role:'S2'});
k.rest([6,106,3.6],{practice:false,name:'관아 서쪽 담 밑',size:6});
k.walk('start','west','screen','mid','court').walk('start-east','sluice','pond','isle').walk('start-east','mid').walk('pond','court','terrace','box').walk('screen','court').walk('court','exit');
await k.build();
