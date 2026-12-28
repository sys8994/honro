// 38장 · 어긋난 해식굴. The sea has hollowed the cape out. It glows where anything touches it, and the
// moon comes down through two holes. Three rock gates here open on the wrong places; the wrong places are of use.
import {chapter,form} from '../act2-kit/kit.mjs';
import {stacks} from '../landform/landform.mjs';
import {corestones} from '../landform/relief.mjs';
import {skin} from '../act2-kit/cliff.mjs';
const {smooth,lerp,fbm,ridged,nearest,hash}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:38,title:'어긋난 해식굴',size:[164,132],play:[8,16,156,124],cave:true,campaign:{behaviors:{
  'tide-crab':wait(12,'hunt','tide'),'tide-crab-b':wait(12,'hunt','tide'),'tide-drowned':wait(13,'hunt','tide'),'tide-lamp':wait(15,'hunt','tide'),
  'hall-bat':wait(16,'hunt','hall'),'hall-bat-b':wait(16,'hunt','hall'),'hall-ring':keep('gulf',16),'hall-ghost':wait(13,'hunt','hall'),'hall-ghost-b':wait(13,'hunt','hall'),
  'perch-shade':wait(9),'far-archer':keep('far',9),'far-picks':keep('far',9),'far-picks-b':keep('far',9),'bone-drowned':wait(10),'bone-ghost':wait(10)}}});
k.sea({levels:{low:0},open:[-90,30]});

// Every room is a different work of the same sea: pebbles heaped in a notch, beds worn into seats, a joint opened into a long
// tube, a flow of basalt that cooled into posts, a dome whose crown has gone, a chimney the rain comes down, an old shore left high and dry.
k.cave('grotto',{floor:1.8,wall:42,margin:2.5,niches:4,shape:[
    {line:[[17,103,9],[25,102,8]]},[42,95,10],{line:[[54,102,6],[70,103,5.6],[84,102,8]]},[94,100.6,11.4],{line:[[101,94,3.4],[107.6,87,4],[112,79,6.4]]},
    {line:[[70,67,13],[88,58,18],[106,60,16]]},{line:[[53.4,54.6,3],[59,59.6,4.6]]},{line:[[78,42,9],[93,40,8]]},{line:[[132,54,12],[144,42,17],[150,30,20]]},[26,68,6.4],[35.4,35,6]],soft:4,
  roof:{neck:5,hall:9.5,arc:6,domes:[[20,103,11,7.6],[42,94,14,15],[74,66,16,14],[97,58,22,26],[94,100,13,12.5],[26,67.4,7,26],[116,60,13,13],[140,48,20,22],[80,43,12,13],[35,35,7,7]],
    press:[{line:[[52,87],[58,78],[63,74]],half:3,clear:4.2},{line:[[19.6,66.2],[13,71],[12.4,79],[14.6,87]],half:2.4,clear:2.9},{line:[[58,102],[80,102.6]],half:6,clear:5.6},{line:[[32,84],[28,77]],half:2.6,clear:4},{line:[[128,60],[134,65]],half:3,clear:3.6},{line:[[40,45],[37,39]],half:2.4,clear:3.3}],
    skylights:[{at:[37.4,90],r:2.2,long:2.9},{at:[97,57.4],r:7.4,long:1.2},{at:[26,67],r:2.5}],open:[{line:[[146,32,20],[150,10,34]]}],teeth:18,pillars:3,bare:[[74,66,13],[42,94,8],[20,103,7]]}});

// 1 · 몽돌 굴. The way in, and the seat above it that the way in does not lead to.
k.shelf('landing',[19,105,1.8],{r:4.6,lip:4}).trail('in',[[19,105,1.8],[28,102,1.5],[37,98.6,1.2],[46,94,1.3],[53,86,2],[58,78,2.3],[66,72,2.2]],{half:1.7,shoulder:1.8});
k.shelf('eyrie-back',[18,89.4,7.5],{shape:[{line:[[14.6,89.8,2],[21,90,1.8]]}],lip:1.2});
k.gallery('eyrie',{shape:[{line:[[13.2,92.8,2],[18.2,93.5,2.5],[23.4,93,2.1]]}],z:7.5,thick:.7});
// 2 · 바위문 굴 and its water.
k.shelf('hall',[74,69.4,2],{r:2.2,lip:3}).trail('hall-way',[[66,72,2.2],[74,69.4,2],[81,69.6,2.1],[88,66,2.2]],{half:1.3}).trail('hall-gate',[[73,69,2],[64.6,66,2.2]],{half:1.6}).trail('hall-north',[[75.4,68,2],[78.2,61.4,2.3],[78.6,54.8,3]],{half:1.2}).shelf('gulf',[88.4,66,2.2],{shape:[{line:[[84.2,64.8,3],[89.6,64.8,3.6]]}],lip:2});
// 3 · The perch over the hall. On foot it is a long way round; through the split rock it is one step.
k.shelf('perch',[80,41.6,10],{shape:[{line:[[73.6,42,3],[80,41,2.4],[87.6,41,2.8]]}],lip:4.4});
k.trail('north-side',[[66,66,2.2],[63.6,59,2.4],[66,53.6,2.8],[72,51.6,3]],{half:1.7,shoulder:2}).shelf('north-floor',[76,53.4,3],{shape:[{line:[[72,52.6,2.8],[79,53.6,3.8]]}],lip:2.4});
// 4 · The long way: a crack, the chimney, the old shore behind the wall of the hall; a side room where that shore was lived on.
k.trail('crack',[[35,94,1.4],[31,87,2.4],[28,79,3],[26.6,71,2.6]],{half:1.3,shoulder:1.4}).shelf('bone-room',[26,68,2.4],{r:4.2,lip:2});
k.trail('climb',[[26,65,2.4],[27,57,4.6],[33,51,6.4],[42,48,7.6],[51,46.6,8.6],[60,45.6,9.4],[70,44,10]],{half:1.5,shoulder:1.6});
k.trail('midden-way',[[42,48,7.6],[38.6,42.4,8.4],[36.4,37,9]],{half:1.2,shoulder:1.2}).shelf('midden',[35.4,35,9],{r:3.8,lip:2});
// A hollow in the wall of the climb, where the seep of the whole hill comes out at one point.
k.trail('drip-way',[[34.4,51,6.5],[34.2,48.4,6.7]],{half:1,shoulder:1}).shelf('drip',[34,47.4,6.7],{r:1.9,lip:1.1});
k.shelf('window',[50,52.4,8.6],{r:3,lip:1.6});
// The crawl: out of the chimney on hands and knees, and into the open seven metres above the boat one came in by.
k.trail('crawl',[[23,66.6,2.4],[17.4,66.2,3.1],[13.4,70.4,4.3],[12.6,77.6,5.5],[13.4,84,6.8],[16.4,88.6,7.5]],{half:.95,shoulder:1.1});
k.calm([37.4,90,1.4]);
// 5 · The tube. One joint, opened by the swell; a ledge on either hand and a back of rock left across it.
k.trail('north-ledge',[[46,95,1.3],[53,98.6,1.1],[59,100,1.1],[64,100.4,1.6],[70,100.2,1.6],[76,98.8,1.3],[82,95.4,1.6],[88,92.4,1.8]],{half:1.1,shoulder:1});
k.trail('south-ledge',[[61,107.6,1.3],[66.6,107.6,1.6],[71,107.6,1.6],[76,107.8,1.3],[84,109.4,1.4],[92,111,1.6],[100,108.8,1.8],[104.8,103,2],[106,98,2.2]],{half:1.15,shoulder:1});
k.gallery('swell-back',{shape:[{line:[[67,99.6,1.5],[67.4,103.8,1.05],[67,108.2,1.5]]}],z:1.6,thick:.5,arch:{from:[67,100.6],to:[67,107],deep:3}});
k.trail('ford',[[81,95.8,1.6],[81.4,102.4,-.28],[82,109.2,1.4]],{half:1.5,shoulder:1.6});
// 6 · The net room, and the way up out of it to the hall.
k.shelf('net-shore',[89,92,1.8],{shape:[{line:[[85,93,2],[93,91.4,2.4]]}],lip:2}).trail('net-up',[[88,91.4,1.8],[84.6,86,2.1],[80,79.6,2.1],[76,73,2]],{half:1.3,shoulder:1.4});
k.shelf('net-look',[105.6,98.6,2.2],{r:2.4,lip:1.6});
// Between the hall and the tube the flow came down in a heap. Over its back there is air enough to stand, and a sight of both.
k.trail('heap',[[70.4,76.4,2],[70.4,80.8,3.4],[67.6,86.2,5.4],[70.6,91,5.2],[73.6,95.4,3.3],[74.6,99.6,1.6]],{half:1.3,shoulder:1.3}).shelf('heap-top',[67.2,87.4,5.5],{r:2.2,lip:1.4});
// 7 · The far side, which one sees at once and cannot reach; the dry niche behind it; the mouth, and the shore under it.
k.shelf('far',[116,58,4.4],{shape:[{line:[[112,56,5],[118,60,5.4]]}],lip:2}).trail('far-out',[[120,58,4.4],[125,56,4],[131,53,3],[137,49,2.1],[142,44,1.5]],{half:2,shoulder:2}).shelf('outer-floor',[142,44,1.5],{shape:[{line:[[138.2,48.8,2.4],[146.8,42.6,3.2]]}],lip:3});
k.shelf('altar',[136,66,5.4],{r:3.2,lip:1.6}).trail('altar-way',[[126,57,4],[130,62,4.8],[135,65.4,5.4]],{half:1.2,shoulder:1.2});
k.trail('east-way',[[137.6,65.6,5.4],[143.6,63.4,4.4],[149.4,58.4,3],[151,52,2],[149,46.4,1.5]],{half:1.2,shoulder:1.4});
k.shelf('isle',[98.4,55,1.5],{shape:[[98,55,5.8],[101.6,53.4,3.4]],lip:1.6});

// Nothing is dug or stepped where a thing is set down or someone stands.
const off=(x,y)=>{let m=1;for(const p of k.plan.pads)m=Math.min(m,smooth(Math.hypot(x-p.at[0],y-p.at[1])-p.r,.7,2.2));for(const [a,b] of k.plan.calm)m=Math.min(m,smooth(Math.hypot(x-a,y-b),1,2.4));return m;};
// The boat lies under the brow, where the notch goes back.
k.touch((x,y,z)=>{const w=smooth(x,8.4,10.4)*(1-smooth(x,25.4,27.8)),lip=92+(fbm(x*.3,3.1,2,38)-.5)*1.2,t=smooth(y,lip,lip+1)*(1-smooth(y,100,103))*w;return t>0&&z>1.9?lerp(z,1.7+.5*(1-smooth(y,lip,97)),t):z;});
// Over the heap before the boat one sees it from the landing, and the landing from the seat above.
k.touch((x,y,z)=>{const w=smooth(x,11.6,13.6)*(1-smooth(x,22,24))*smooth(y,99.6,100.6)*(1-smooth(y,103,104.4));return w>0&&z>2.05?lerp(z,2.05+(z-2.05)*.12,w):z;});
k.touch((x,y,z)=>{const w=smooth(x,12.6,14)*(1-smooth(x,21.6,22.6))*smooth(y,89,90.2);return w>0&&z>6.4&&z<8?lerp(z,lerp(7.62,7.36,smooth(y,90.6,91.8)),w):z;});
// What the sea took: a channel through the tide hall, the tube, the net room and the low way under the rock to the gulf, and open water.
const water=[{line:[[50,102.8,4.4],[44,101.9,3.9],[38,106.4,4]],d:-1.5},{line:[[52,103.8,4.6],[62,104,3.8],[74,103.8,3.8],[84,102.4,4.6]],d:-.44},{line:[[93,101.6,7.8],[96,100,6.6]],d:-2},{line:[[99,96.6,3.4],[106.4,88.4,3.4],[112,79,6]],d:-2},{line:[[48.6,82.6,4.4],[43.4,87,4]],d:-1.2},{line:[[97,78,10],[100,66,8.6],[107,53,5],[102,42,6],[91,48,5],[90,57,3.4]],d:-3.6},{line:[[108,72,6],[113,80,7]],d:-3.4},{line:[[148,25,9],[150,8,24],[150,-8,34]],d:-4.4},{line:[[147,27,5],[142.4,34.6,3],[137.4,38.6,2.2]],d:-1.1}];
k.touch((x,y,z,q)=>{if(q.way<.4)return z;let d=Infinity,deep=0;for(const w of water)for(let i=1;i<w.line.length;i++){const [ax,ay,ar]=w.line[i-1],[bx,by,br]=w.line[i],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy))),e=Math.hypot(x-ax-dx*t,y-ay-dy*t)-lerp(ar,br,t);if(e<d){d=e;deep=w.d;}}
  const i=Math.min(Math.hypot(x-98,y-55)-5.8,Math.hypot(x-101.6,y-53.4)-3.4),keep=1-smooth(i,0,2),e=d+(fbm(x*.17,y*.17,3,38)-.5)*(y>90?1.6:3.4),t=(1-smooth(e,-3,1.4))*(1-keep);const w=t*smooth(q.way,.4,2.2);return w>0&&(z<7||x>118&&y<40)?lerp(z,deep+(fbm(x*.21,y*.21,2,9)-.5)*Math.min(.8,-deep*.3),w):z;});
// Pools the ebb leaves in the floor of the mouth and of the tide room.
const pans=[[139.4,42.6,2.2,1.5],[146.6,47.4,2,1.2],[134.4,47,1.6,1.1],[152,44.6,1.7,1.2],[143.4,37.6,2.4,1.3],[34.4,103.4,1.5,1.1],[50.6,97.6,1.5,1.1],[92,71.6,1.5,1]];
k.touch((x,y,z,q)=>{for(const [a,b,r,s] of pans){const e=Math.hypot((x-a)/s,y-b)+(fbm(x*.4,y*.4,2,71)-.5)*1.1;if(e<r+2.8){const w=smooth(q.way,-.3,1)*off(x,y);if(w>0)z=lerp(z,Math.min(z,lerp(-.26,Math.max(z,-.26),Math.max(0,Math.min(1,(e-r*.7)/(r*.3+2.8))))),w);}}return z;});
// Beds: seats an ell high round the tide room and under the far side, tilted all one way; pebble bars in the first room, one for each storm.
k.touch((x,y,z,q)=>{const m=Math.hypot(x-42,y-92),w=1-smooth(m,7,10.5);return w>0&&z>1.3?lerp(z,1.3+(z-1.3)*.25,w*smooth(q.way,.2,1.6)*off(x,y)):z;});
k.touch((x,y,z,q)=>{if(q.way<.7||z<-.2||z>7)return z;const r=z+(ridged(x*.10,y*.10,3,5)-.55)*1.5+x*.035-y*.02,big=Math.hypot(x-42,y-90)<14||x>108&&x<140&&y<72,step=big?1.25:.42,g=r/step,s=(Math.floor(g)+smooth(g-Math.floor(g),big?.74:.62,.96))*step-x*.035+y*.02;return lerp(z,s,smooth(q.way,.7,big?1.8:3)*(big?1:.85)*off(x,y));});
k.touch((x,y,z,q)=>{const d=Math.hypot(x-39,(y-110)*1.1),w=(1-smooth(Math.hypot(x-21,y-103),8,12))*(1-smooth(z,2.6,3.6))*smooth(d,8,11);if(w<=0)return z;const u=(d+(fbm(x*.12,y*.12,2,12)-.5)*3)/3.3,f=u-Math.floor(u);return z+w*.30*(smooth(f,0,.75)*(1-smooth(f,.82,1))*2-.8)*smooth(q.way,-3,-.5)*off(x,y);});
// The tide room keeps a line for every height the ebb has stood at: low rims, one outside the other, about the place it drains to.
k.touch((x,y,z,q)=>{const m=Math.hypot(x-42,y-92),w=(1-smooth(m,8,11.5))*smooth(q.way,-3,-.6);if(w<=0||z<.5||z>3)return z;const d=Math.hypot((x-45.6)*.8,y-85.4)+(fbm(x*.13,y*.13,3,44)-.5)*4.4,u=Math.max(0,d-2.4)/2.05,f=u-Math.floor(u);return z+w*off(x,y)*((Math.floor(u)+smooth(f,.62,1))*.36-f*.16-.55);});
// Out of the joint by which one comes up from there a runnel goes back down beside the feet.
const runnel=[[60.2,75.4,2.1,.5],[57.4,76.4,1.5,.6],[54.2,79.2,.7,.75],[51.2,82.4,.05,1],[48.8,84,-.5,1.5]],line=(row,x,y)=>{let best=[1e9,0,0];for(let i=1;i<row.length;i++){const [ax,ay,az,ar]=row[i-1],[bx,by,bz,br]=row[i],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy))),d=Math.hypot(x-ax-dx*t,y-ay-dy*t)-lerp(ar,br,t);if(d<best[0])best=[d,lerp(az,bz,t),(i-1+t)/(row.length-1)];}return best;};
k.touch((x,y,z,q)=>{const [d,b]=line(runnel,x,y);return d<1.5?Math.min(z,lerp(b,z,smooth(d,0,1.5))):z;});
// The floor of the hall is the top of the flow: each post stopped at its own height. One drain takes the wet of it to the gulf.
const drain=[[66.4,77.6,1.72,.3],[71.4,75,1.62,.4],[76,75.4,1.55,.45],[81,75,1.4,.5],[85.6,73.6,1.15,.6],[90.4,71.4,.6,.9]];
const hexed=(x,y,size)=>{let a=1e9,id=[0,0];const j0=Math.round(y/(size*.866));for(let j=j0-1;j<=j0+1;j++){const o=(j&1)/2,i0=Math.round(x/size-o);for(let i=i0-1;i<=i0+1;i++){const d=Math.hypot(x-(i+o)*size,y-j*size*.866);if(d<a){a=d;id=[i,j];}}}return id;};
k.touch((x,y,z,q)=>{if(x<60||x>91||y<56||y>84||z>3.4||z<1)return z;const w=smooth(x,60,63)*(1-smooth(x,88,91))*smooth(y,56,59)*(1-smooth(y,81,84)),h=hexed(x+(fbm(x*.3,y*.3,2,6)-.5)*.8,y,3.1),n=Math.floor(hash(h[0],h[1],381)*4)/3,rise=.62*smooth(q.way,-.3,1.1)+.10,[d,b]=line(drain,x,y);
  z+=w*off(x,y)*(n*rise-.08);return d<2?Math.min(z,lerp(b,z,smooth(d,0,2))):z;});
// The heap goes up in the same posts, seat over seat.
k.touch((x,y,z,q)=>{const w=smooth(x,57,60)*(1-smooth(x,78,81))*smooth(y,79,82)*(1-smooth(y,91,94));if(w<=0||z>9)return z;const h=hexed(x,y,2.7),t=smooth(q.way,.1,1.1);return lerp(z,Math.round((z+(hash(h[0],h[1],77)-.5)*1.5)/.7)*.7,w*t*off(x,y));});
// Far side: one bed, tilted, broken across; the wet lies under the break. The climb: the same beds seen from their ends.
const brink=[[123.4,49.6,0,0],[126.2,52.8,0,0],[127.2,55.8,0,0],[126.2,58.4,0,0],[127.4,61,0,0]];
k.touch((x,y,z,q)=>{if(x<113||x>136||y<49||y>62||z>7)return z;const [e]=line(brink,x,y),v=y<55.8?(x-123.4)*.82-(y-49.6)*.5:x-126.8-(y-58)*.2,s=Math.sign(v)*e,w=smooth(x,115,118)*(1-smooth(x,131,135))*smooth(y,49.6,52)*(1-smooth(y,57.6+(x<126?3:0),60+(x<126?2:0))),k0=lerp(2.7,.35,smooth(q.way,.1,1.4)),keep=1-smooth(Math.abs(z-4.2),1.6,2.8);
  return lerp(z,lerp(4.42+.34*smooth(s,-9,-.5),3.5-.075*Math.max(0,s)-.22*(1-smooth(s,.6,3)),smooth(s,-k0,k0)),w*keep*off(x,y));});
k.touch((x,y,z,q)=>{const w=smooth(x,26,29)*(1-smooth(x,56,60))*smooth(y,43,45.4)*(1-smooth(y,59,62));if(w<=0||q.way<.3||z>12)return z;const g=(z+x*.05+(ridged(x*.09,y*.09,2,19)-.5)*1.1)/.85;return lerp(z,(Math.floor(g)+smooth(g-Math.floor(g),.72,.97))*.85-x*.05,w*smooth(q.way,.3,1.1)*off(x,y));});
// The flow stands free of the wall where the long way passes it.
k.touch((x,y,z,q)=>{const w=smooth(x,57.6,59.4)*(1-smooth(x,68.6,70.4))*smooth(y,40.6,41.6)*(1-smooth(y,44,45));return w>0&&z>9.9?lerp(z,9.9,w):z;});
// A gutter the tide still comes up: over the room from the landing water to the deep hole, a long step wide.
const gutter=[[48.4,83.4,-.7,.9],[50.6,87.4,-.36,.5],[50.8,90.4,-.34,.3],[52.8,93.4,-.34,.5],[52.2,97.4,-.36,.6],[50.6,101,-.7,1.1]];
k.touch((x,y,z,q)=>{const [d,b]=line(gutter,x,y),wide=lerp(5.2,1.8,smooth(q.way,.2,2.4));return d<wide&&z<4?Math.min(z,lerp(z,lerp(Math.max(b,-.34-.34*smooth(q.way,.1,1.3)),Math.max(z,1.3),Math.max(0,d)/wide),off(x,y))):z;});
// The shell heap: what was eaten here, for longer than anyone has counted.
k.touch((x,y,z)=>{const d=Math.hypot((x-33.4)*.8,y-32.6)+(fbm(x*.5,y*.5,2,5)-.5)*.8;return z+1.7*(1-smooth(d,.2,2.7))*off(x,y);});
// Basalt under the hall and the perch is laid in close joints; the rest is bedded stone.
const basalt=(x,y)=>x>60&&x<96&&y>36&&y<80&&!(x>90&&y>50);
const paved=(x,y)=>{const n=(fbm(x*.3,y*.3,2,61)-.5)*2.2;return y<51?x<69+n||y<42.4+n||y>47.6+n:Math.min(...[...posts,...low].map(([a,b,r])=>Math.hypot(x-a,y-b)-r))+n<1.7;};
k.paint((x,y,q,m)=>q.slope>40&&!(q.way<1)?'limestone-dry':q.z<.9||line(drain,x,y)[0]<.35||line(runnel,x,y)[0]<.3?'rock-wet':basalt(x,y)&&paved(x,y)?'rock':'cave-sediment');

// Posts. The wall of the perch is the front of the old flow; what broke off it stands about the hall, and round the isle.
const near=(x,y,rows)=>rows.reduce((m,[a,b,r,t])=>{const d=1-Math.hypot(x-a,y-b)/r;return d>m[0]?[d,t]:m;},[0,0]);
const posts=[[64.6,75.4,3.2,6.4],[70.4,61.4,2.3,5.2],[85.4,56.6,2.4,5.4],[79.4,78.4,3.4,5.2],[71,79.4,2.6,4.2],[60.4,60.6,3,8],[60.6,68.4,2,6],[62.4,84.4,2.2,8.4],[73.6,85.6,2,8.2]],low=[[76.6,65.2,2.6,2.7],[69,66,1.8,2.7],[82.8,72.6,2.4,2.9],[66,58,2,3.4]];
const noise=(x,y)=>fbm(x*.21,y*.21,3,88);
k.columns('organ',{box:[62,36,97,51.6],size:1.35,step:1,broken:.5,where:(x,y)=>Math.max(smooth(x,67.4,70)*(y>43.4?1:0)*(1-smooth(y,49.4+(fbm(x*.3,2,2,4)-.5)*2.4,51.6)),y<38.6&&x>70?1:0),
  top:(x,y)=>y<39?11.4+(39-y)*1.5+3*noise(x*1.6,y):y<46.2?10.3+1.6*Math.max(0,noise(x,y)-.42):lerp(10.2,4.4,smooth(y+(fbm(x*.4,y*.4,2,9)-.5)*2,46.6,50.4))-(x>91?(x-91)*.9:0)});
k.columns('posts',{box:[56,54,89.4,89],size:1.25,step:.55,broken:.62,least:.3,limit:330,where:(x,y)=>Math.max(near(x,y,posts)[0]>.12?1:0,near(x,y,low)[0]>.2?1:0,noise(x,y)>.475&&x<88&&y<82&&k.ground(x,y)>1.2?1:0),
  top:(x,y)=>{const a=near(x,y,posts),b=near(x,y,low),c=2.3+Math.min(1.5,(noise(x,y)-.47)*9);return a[0]>.12?a[1]*(.62+.55*a[0]):b[0]>.2?Math.max(b[1],c):c;}});
// Some lean where the floor went from under them.
k.columns('leaning',{box:[80,56,91,63],size:1.25,step:.8,broken:.3,tilt:[-.30,.16],where:(x,y)=>Math.hypot(x-87.6,y-57.6)<1.9?1:0,top:()=>6.2});
k.columns('isle-foot',{box:[88,45,109,65],size:1.3,step:.7,broken:.35,least:.4,where:(x,y)=>{const i=Math.min(Math.hypot(x-98,y-55)-5.8,Math.hypot(x-101.6,y-53.4)-3.4);return i>-.2&&i<2.6+(fbm(x*.35,y*.35,2,3)-.5)*3?1:0;},top:(x,y)=>1.5-Math.max(0,Math.min(Math.hypot(x-98,y-55)-5.8,Math.hypot(x-101.6,y-53.4)-3.4))*.42});
// Where the long way comes out over the hall it goes between two stands of them.
k.columns('post-gate',{box:[58,39.4,70,51],size:1.3,step:.55,broken:.5,where:(x,y)=>y<43.9?(x>59.4&&x<69&&y>40.8&&y<43.9-.8*Math.sin(x*1.1)**2&&k.ground(x,y-.7)<11?1:0):x<66-(fbm(y*.5,3,2,4)-.5)*2&&x>60.4&&y>46.4+1.4*Math.sin(x*.9+1)**2&&y<51?1:0,top:(x,y)=>(y<43.9?10.4+(43.9-y)*1.1:9.7+(y-46.8)*.5)+2.4*(hash(Math.round(x/1.3*2),Math.round(y/1.12),7)-.35)});
k.columns('mouth-posts',{box:[152,34,160,46],size:1.45,step:1.1,broken:.6,where:(x,y)=>x>153&&y<44?1:0,top:(x,y)=>7.6-Math.abs(x-157)*.6-(44-y)*.25});
// Posts that came down whole and lie where they rolled: [x,y,length,half width,bearing,rise].
const fallen=[[64.4,81.4,3.8,.62,-28,.10],[73.2,82.4,3.2,.6,64,.16],[64.6,89.8,3.4,.6,12,0],[74.6,89.6,2.4,.56,60,.05],[60.4,80.8,2.2,.52,-50,.2],[40.2,51.6,2.9,.58,24,.1]];
k.rock((h,c)=>[skin('fallen-posts',fallen.flatMap(([x,y,l,r,yaw,rise])=>{const a=yaw*Math.PI/180,d=[Math.cos(a),Math.sin(a)],ends=[-l/2,0,l/2].map(t=>[x+d[0]*t,y+d[1]*t]);if(!ends.every(e=>c.clear(...e,r*.8))){console.log('! 누운 기둥',x,y,'자리가 길에 걸립니다');return [];}
  const z=Math.max(...ends.map((e,i)=>h(...e)-(i-1)*l/2*rise))+r*.62,rows=[],put=(t,q,m)=>{const u=Math.cos(q)*r*m,v=Math.sin(q)*r*m;rows.push(...[x+d[0]*t-d[1]*u,y+d[1]*t+d[0]*u,z+t*rise+v].map(n=>Math.round(n*100)));};
  for(let q=0;q<6;q++){const g=q*1.0472+.12;put(-l/2,g,1);put(l/2-.1,g,1);put(l/2,g,.9);put(l/2+.01,0,0);put(-l/2,0,0);}return [{ring:5,count:6,wrap:true,points:rows}];}))]);
// Bedded rock comes away in square blocks: the back of the tide room, and the shelves the people on the far side sit among.
k.rock((h,c)=>stacks('books',h,{box:[33,82,57,93],size:[4.2,2.3],yaw:-14,bed:.62,stand:[.45,3.2],settle:.5,miss:.1,limit:14,cell:.55,where:(x,y)=>c.clear(x,y,.5)?1:0,dip:[.05,-.04]}));
k.rock((h,c)=>stacks('shelves',h,{box:[109,54,131,71],size:[3.8,2.2],yaw:18,bed:.6,stand:[.45,3],settle:.5,miss:.15,limit:13,cell:.55,where:(x,y)=>c.clear(x,y,.5)?1:0,dip:[-.05,.04]}));
k.shelter('altar-brow',{line:[[131.4,62.6],[136.4,61.2],[141,62.6]],out:3.2,clear:3.3,thick:2,floor:()=>5.4});
k.corestones('mongdol',{rows:[[12,99.6,.75],[13.6,101,.5],[11.4,103.6,.6],[27.6,107.8,.62],[29.4,106.8,.45],[26.4,110.4,.8],[16.4,112,.7],[32.4,97,.7],[33.8,96.2,.45],[23,111.4,.5],[10.6,107.6,.9],[36,102.2,.5],[93.6,90,.6],[82.6,93.6,.5],[108,100.4,.7],[134.6,50.6,1.1],[136.2,51.4,.7],[133.6,49,.6],[150.4,49.6,1.3],[152.2,48.6,.8],[140.6,37.6,.9],[139,36.6,.6],[128.6,49,.9],[153.4,41,.9],[31.4,92.2,.6]].map(([x,y,r])=>[x,y,r,{tall:.6,worn:1}])});

// Gates. Each one is a shape; its other end has the same shape.
const gate=(id,asset,at,face,o={})=>k.prop(id,'act4-rift-'+asset,at,{face,...o});
gate('rift-1','a',[62.4,65],[74,68]).prop('rift-1-far','act4-rift-a',[73.4,39.6],{face:[78,48],scale:.8});
gate('rift-2','b',[79,51.4],[78,62]).prop('rift-2-far','act4-rift-b',[98.4,53],{face:[98,66],scale:.7});
gate('rift-3','c',[87.6,62],[84,74]).prop('rift-3-far','act4-rift-c',[111.4,54],{face:[118,62]});
for(const [n,at] of [[1,[86.4,42.4]],[2,[100.6,56.8]],[3,[83.6,63.4]]])k.prop('peg-'+n,'act3-stake',at,{state:{flag:'peg-'+n,is:true},yaw:n*50});

// What people left.
k.prop('land-boat','act4-fisher',[18,97.3],{yaw:74}).prop('land-net','act4-net-heap',[25.6,107.6],{yaw:60}).prop('land-knot','act4-knot-mark',[23.4,100.6],{yaw:30}).prop('tide-lamp-a','act4-sea-lamp',[31,104.6]).prop('tide-knot','act4-knot-mark',[55.6,84.4],{yaw:-30});
k.prop('tide-bones','act4-bones',[41,93.6],{yaw:-30,scale:.56}).prop('hall-lamp','act2-sent-lamp-out',[70,73.4]).prop('hall-goods','act2-jars',[66.6,75],{yaw:20,scale:.9}).prop('hall-fire','act2-hideaway',[77,72.4],{yaw:-20}).prop('hall-knot','act4-knot-mark',[65.4,68.6],{yaw:70}).prop('hall-knot-b','act4-knot-mark',[83.4,54],{yaw:10}).prop('hall-knot-c','act4-knot-mark',[84,70.6],{yaw:-60});
k.prop('bone-a','act2-small-buddhas-rough',[24.6,63.8],{face:[26,74]}).prop('bone-b','act2-offerings',[26.6,66],{yaw:180}).prop('bone-lamp','act2-sent-lamp',[28.8,65.6]).prop('window-cairn','act2-cairn',[48.6,51],{yaw:40}).prop('perch-cairn','act2-cairn',[89,40],{yaw:10});
k.prop('altar-stone','act4-tablets-low',[137,63.6],{yaw:0}).prop('altar-shoe','act2-straw-shoe',[134.4,67],{yaw:40}).prop('far-net','act4-net-rack',[118,56],{yaw:-30,scale:.8}).prop('far-basket','cargo_basket',[116.6,54]).prop('out-lamp','act4-sea-lamp',[137,45.6]).prop('out-net','act4-net-heap',[149,46],{yaw:30}).prop('out-stake','act3-stake',[150,40]).prop('isle-lamp','act2-sent-lamp-out',[94.4,57]);
// The net room: a skiff hung clear of the water, and the bedding of whoever slept in it.
k.prop('hung-boat','act4-slung-boat',[92.4,98],{yaw:72,pad:false,airborne:true,z:3.5,scale:1.1}).prop('net-rack','act4-net-rack',[91,90],{yaw:4,scale:.8}).prop('net-knot','act4-knot-mark',[84.2,90.6],{yaw:20}).prop('tube-knot','act4-knot-mark',[56.4,95.6],{yaw:-10}).prop('net-lamp','act4-sea-lamp',[96,90.4]).prop('look-jars','act2-jars',[108,97.4],{yaw:-70,scale:.8}).prop('south-anchor','act4-anchor',[93,113],{yaw:24,scale:.9});
k.prop('eyrie-lamp','act4-sea-lamp',[20.6,94.6,7.5],{on:'eyrie',pad:false}).prop('eyrie-shoe','act2-straw-shoe',[16.2,94.1,7.5],{on:'eyrie',pad:false,yaw:30});
k.prop('midden-fire','land-fire-ring',[38,36.2],{yaw:100,scale:.72}).prop('midden-jar','cave-jar',[33,37.4]);
k.prop('tube-lamp','act4-sea-lamp',[57.4,97.6]).prop('joint-lamp','act4-sea-lamp',[60.9,73.2]).prop('drip-jar','cave-jar',[33.3,46.7]).prop('drip-bowl','act2-offerings',[35.4,46.6],{yaw:20,scale:.7});
// Whoever tied up the ship outside set a mast of hers in stone, and made the lines fast to it.
k.prop('line-mast','act4-mast',[147.2,55.9],{yaw:35,tint:0x6d6a62});
k.rock(h=>corestones('eyrie-blocks',h,{rows:[[14.2,92.2,.5],[15.1,92.5,.32],[16.2,92.3,.42],[16.9,92.6,.24],[21.2,92.2,.5],[22,92.6,.3]].map(r=>[...r,{tall:.62}])}));
k.lay(k=>[[72.6,104.8,8,''],[74.4,102.9,-4,'-b'],[58.6,104.4,-12,'']].forEach(([x,y,yaw,b],i)=>k.prop('oyster-'+i,'act4-oyster-rack'+b,[x,y],{yaw,pad:false,airborne:true,z:+(k.ground(x,y)+.03).toFixed(2)})));
k.prop('far-lamp','act4-sea-lamp',[112.4,62]).prop('far-bed','act4-wait-bed-a',[114.6,62.4],{yaw:30}).prop('far-jars','act2-jars',[120.4,56],{yaw:-40,scale:.8});
// One tree. A seed fell through the hole.
k.prop('isle-pine','act2-cliff-pine-a',[103,55],{yaw:200,scale:1.55,roof:false});
k.scatter({id:'isle-green',of:{fern:3,'mountain-grass':4,shrub:1},step:1.15,scale:[.7,1.2],way:[-9,1.4],slope:[0,34],veil:false,limit:44,where:(x,y)=>Math.hypot(x-98.6,y-54.4)<8.4&&k.ground(x,y)>.8,density:.62});
k.scatter({id:'chimney-green',of:{fern:4,'mountain-grass':1},step:.9,scale:[.55,1.1],way:[-9,3],slope:[0,38],veil:false,limit:30,where:(x,y)=>{const d=Math.hypot(x-26,y-67);return d<1.9||d>3.6&&d<6.4;},density:.62});
// What waits outside: a cargo ship lifted clear of the water, net and all, between three rocks.
for(const [i,[x,y,a,b,h]] of [[134,17,2.4,2.2,17],[158,15,2.8,2.6,20],[147,6,2.6,2.2,18]].entries())k.crag('post-'+i,[x,y],[a,b,h/2+2],{kind:'spire',z:h/2-3,lean:(i-1)*.05,yaw:i*50});
k.prop('lifted','act4-wreck',[146,15],{yaw:14,pad:false,airborne:true,z:4.4});
k.hang({on:'grotto-roof',count:30});
k.scree({density:.4}).cavern({density:.32});

k.anchors({start:[20,104.4],tide:[42,95],hall:[73,69.4],gulf:[88.4,66],far:[116,58.4],isle:[98,57],perch:[80,41],mouth:[141,45],exit:[146.6,41],out:'exit','wreck-view':[146,39.6],
  'gate-1':[64.4,66],'gate-1b':[75.4,42.4],'gate-2':[78.6,54.6],'gate-2b':[98.2,55.4],'gate-3':[86.6,65],'gate-3b':[113.6,57],'at-peg-1':[85,41],'at-peg-2':[99.6,57.6],'at-peg-3':[83,65.4],
  'trace-bone':[26.4,68.4],'trace-window':[50.4,53],'trace-altar':[136,65.6],'trace-hearth':[76,70.4],'trace-keel':[44.4,95.4],'trace-net':[119,57.6],
  'trace-eyrie':[18.4,93.7,7.5],'trace-hung':[90.4,93.4],'trace-midden':[35.8,35.6],'trace-pine':[100.4,55.2],'trace-mast':[145.4,61.8],'net-look':[105.4,98.8],'north-ledge-foot':[74.6,99.6]});
const foe=(id,at,kind,level,role,look,o={})=>k.actor(id,at,{kind,level,role,look,...o});
foe('tide-crab',[42,97.6],'mudCrab',24,'A1',[28,102]);foe('tide-crab-b',[47,91.4],'mudCrab',24,'A1',[30,100]);foe('tide-drowned',[49.6,95],'drowned',24,'A1',[30,100]);foe('tide-lamp',[40,90.6],'seaLamp',24,'A1',[28,100]);
foe('hall-bat',[75,61],'bat',24,'B1',[64,72]);foe('hall-bat-b',[82,59.6],'bat',24,'B1',[66,72]);foe('hall-ring',[88.6,68.6],'resonance',25,'B1',[70,72]);foe('hall-ghost',[80,70.6],'ghost',24,'B1',[66,72]);foe('hall-ghost-b',[70,53],'ghost',24,'B1',[66,68]);
foe('perch-shade',[84,40.6],'shade',24,'X1',[74,43]);foe('bone-drowned',[27.6,71],'drowned',24,'X2',[30,82]);foe('bone-ghost',[24,69.4],'ghost',24,'X2',[30,82]);
foe('far-archer',[119.6,61.6],'sealArcher',24,'F1',[110,56]);foe('far-picks',[121.6,59.4],'picks',24,'F1',[110,56]);foe('far-picks-b',[120.6,63],'picks',24,'F1',[110,56]);
k.spawn('last/0',[141,41.4],{kind:'drowned',level:25,role:'S1'}).spawn('last/1',[148,43.6],{kind:'mudCrab',level:24,role:'S1'}).spawn('last/2',[136,50.6],{kind:'ghost',level:24,role:'S1'}).spawn('last/3',[145.6,46.4],{kind:'seaLamp',level:24,role:'S1'}).spawn('last/4',[150.6,41.6],{kind:'drowned',level:24,role:'S1'});
k.actor('npc-dosik',[111.6,57.4],{role:'NPC',look:[96,64]}).actor('npc-sook',[113.6,55],{role:'NPC',look:[96,62]}).actor('npc-man',[111.6,59.6],{role:'NPC',look:[100,62]}).actor('npc-old',[110,57],{role:'NPC',look:[96,62]});
k.rest([10,126,1.6],{name:'굴 어귀',size:4.6,heading:[20,106]});
k.walk('start','tide','hall','gulf').walk('hall','gate-1').walk('hall','gate-2').walk('gulf','gate-3').walk('tide','trace-bone','trace-window','perch','at-peg-1').walk('isle','at-peg-2').walk('far','mouth','exit').walk('far','trace-altar').walk('far','gate-3b');
k.walk('tide','net-look').walk('trace-hung','hall').walk('trace-bone','trace-eyrie').walk('trace-window','trace-midden').walk('trace-altar','trace-mast','exit').walk('hall','north-ledge-foot');
await k.build();
