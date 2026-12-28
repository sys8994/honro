// 34장 · 파도에 깎인 절벽. The headland takes the whole sea on its chin. One road runs along the
// top; one along the shelf the waves have planed, and that one goes under 해문, the arch they
// have cut clean through. Somewhere in between, a cave whose two mouths do not agree.
//
// Four rocks, east to west. Basalt that cooled into posts round a hollow where divers warm themselves (143,56). Slate, and in it a
// sea cave whose roof has fallen in: from the hill one looks down into it (115,37), from the shelf one walks in under what is left
// of the roof. Thin leaves of the same slate, leaning, like books on a shelf (68,58). Granite: a bare back with its cores left on it,
// and a nose with a hole through it (25,70). Between slate and granite a stream has let a small green valley in behind the cliff
// (53,34), where the sea is neither seen nor heard, and leaves it over the edge.
import {chapter,form} from '../act2-kit/kit.mjs';
import {clefts,arch as spanOf,corestones as cores} from '../landform/relief.mjs';
import {blockwork} from '../landform/landform.mjs';
import {shellVertex as vertex} from '../../../src/cte/terrain-sculpt.mjs';
import {wallrun} from '../landform/town.mjs';
const {smooth,lerp,fbm,ridged,footprint,nearest,curve}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:34,title:'파도에 깎인 절벽',size:[176,132],play:[8,22,168,124],campaign:{behaviors:{
  'shelf-crab':wait(13,'hunt','shelf'),'shelf-crab-b':wait(12,'hunt','shelf'),'shelf-drowned':wait(12,'hunt','shelf'),'shelf-crow':wait(17,'hunt','shelf'),'shelf-crow-b':wait(17,'hunt','shelf'),
  'ledge-human':keep('ledge',14),'ledge-human-b':keep('ledge',14),'ledge-shade':keep('ledge',13),'ledge-lamp':wait(17,'hunt','ledge'),
  'arch-crab':wait(13,'hunt','arch'),'arch-crab-b':wait(12,'hunt','arch'),'arch-warden':wait(13,'hunt','arch'),'arch-drowned':wait(12,'hunt','arch'),
  'top-crow':wait(15),'top-crow-b':wait(15),'top-ghost':wait(12),'wreck-drowned':wait(10),'wreck-lamp':wait(13)}}});

k.sea({levels:{low:0},open:[60,170]});
k.mass([[0,0,26],[40,0,30],[88,0,34],[132,0,32],[176,0,28],[0,26,20],[40,24,24],[88,24,24],[132,22,25],[176,26,23],[0,52,9],[176,52,17],[0,70,-3],[24,84,-4],[176,78,3],[0,132,-9],[60,132,-9],[120,132,-9],[176,132,-7],[50,100,-6],[120,96,-5],[176,104,-5]]);
k.grain({relief:.8,swell:.5,rib:1.2,bed:1.1});
// Where the hill ends, and how far the waves have planed its foot.
const plan=[[176,52],[166,50],[156,50],[146,47],[132,45],[126,47],[118,48],[108,48],[100,49],[95,53],[90,56.6],[80,56.6],[74,52],[68,46],[61,45],[58.6,50],[47,51.4],[42,47],[34,45],[22,46],[8,47],[0,48]];
const shelfLine=[[156,64],[138,66],[126,64],[114,63],[104,66],[95,70],[84,72],[73,70],[62,66],[50,64],[36,66],[30,64]];
const along=(line,x,y)=>{let best={d:Infinity,s:1};for(let i=1;i<line.length;i++){const [ax,ay]=line[i-1],[bx,by]=line[i],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy))),px=ax+dx*t,py=ay+dy*t,d=Math.hypot(x-px,y-py);if(d<best.d)best={d,s:Math.sign(dx*(y-py)-dy*(x-px))||1};}return best;};
const rough=(x,y,a=1)=>((fbm(x*.13,y*.13,3,71)-.5)*2.6+(ridged(x*.22,y*.22,2,73)-.5)*1.4)*a;
const pit=footprint([{line:[[112.6,36.4,6.2],[118,37.4,6.2]]}],3),throat=footprint([{line:[[116,40,3.4],[115.6,50,3],[116,58,4]]}],2),posts=footprint([{line:[[141.4,62,3],[143,55.4,4.4]]}],3);
const vale=curve([[66,8,22,2],[63,18,17.2,3],[60,27,14.6,4],[55,34,12.8,5],[52,41,10.8,3.6],[51.6,48,9.2,3],[51.4,52,8,3]],1),eye=[[36.4,65.4,2.5],[30,67.2,2.4],[24,68.4,2],[17.4,66.4,1.6]],nose=footprint([{line:[[26,52,7],[25.6,64,6.4],[22.8,75,5.6]]}],3),horn=footprint([{line:[[159,46,6],[162.6,54.4,2.6]]}],3),stack=(x,y)=>Math.hypot(x-163.6,y-65.4)-4.4;
const over=curve([[144,40.6,18.4],[137,33,21],[127.6,25.6,23],[116,24.4,22.6],[105.4,25.2,21.4],[98,27.6,21],[94,36,21.8]],1),saddle=curve([[94,36,21.8],[86,33.6,21],[78,32.8,18.6],[70,32.6,15.8],[63,35.8,13.9]],1);
const bed=(x,y)=>{const foot=along(shelfLine,x,y),w=(fbm(x*.09,y*.09,3,34)-.5)*5,lie=2.5+(fbm(x*.10,y*.10,3,5)-.5)*2.2+(x-90)*.004-(y-64)*.05,q=lie/.62,step=(Math.floor(q)+smooth(q-Math.floor(q),.66,.96))*.62;
  return Math.max(-8,step-smooth(foot.s<0?foot.d+w*.7+(ridged(x*.07,y*.07,2,9)-.5)*4:0,9,14.5)*7.5);};
k.form((x,y,z)=>{
  const w=(fbm(x*.09,y*.09,3,34)-.5)*5+(fbm(x*.035+4,y*.05,2,61)-.5)*9,a=along(plan,x,y),inside=a.s*a.d+w*.6,r=rough(x,y);
  // Three backs with two hollows between them, not one lawn.
  let top=21.4+(y<40?(40-y)*.12:0)+(fbm(x*.05,y*.05,3,11)-.5)*5-smooth(x,136,172)*4.5-(1-smooth(x,4,46))*8.5+3.4*(1-smooth(Math.hypot((x-131)/1.5,y-27),2,11))+2*(1-smooth(Math.hypot((x-86)/1.3,y-26),2,10))-2.4*(1-smooth(Math.abs(x-101)+Math.abs(y-24)*.6,2,9));
  // The green valley leans back, so that grass can hold on to it.
  const v=nearest(vale,x,y);top=Math.min(top,v.row[2]+Math.max(0,v.d+r*.5-v.row[3])*(lerp(.36,.72,smooth(y,36,42))+.3*fbm(x*.1,y*.1,2,19)));
  top=Math.min(top,13.5+Math.max(0,Math.hypot((x-45)/1.15,y-31.4)+r*.4-5.6)*.52);
  if(y<38){const s=nearest(saddle,x,y);top=Math.min(top,s.row[2]+Math.max(0,s.d+r*.4-2)*.55);}
  {const s=nearest(over,x,y);top=Math.min(top,s.row[2]+Math.max(0,s.d+r*.5-2.4)*(.34+.4*smooth(fbm(x*.07,y*.07,2,23),.45,.7)));}
  // The rim of the fallen cave is let down, so that one sees into it from the road.
  top=lerp(top,Math.min(top,22.4-Math.max(0,y-25.4)*.28),smooth(x,104,108)*(1-smooth(x,125,129))*smooth(y,22,25.4));
  top=lerp(top,Math.max(z*.3+top*.7,top),smooth(v.d,8,16));
  let q=lerp(bed(x,y),top,smooth(inside,-1.5,1.7));
  // The cave whose roof has gone; what the sea still walks in by.
  q=Math.min(q,1.6+smooth(pit(x,y)+r*.8,-.2,2.4)*40,1.7+smooth(throat(x,y)+r*.35,-.1,1.7)*40);
  // Hollow of the posts: the rock goes up in steps the width of a man.
  const f=posts(x,y)+r*.45;q=Math.min(q,Math.max(2.5,1.4+Math.max(0,f)*2.05));
  // Granite never breaks, it rounds.
  const n=nose(x,y)+r*.35;if(n<5)q=Math.max(q,-3+12.4*Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,(n+4.4)/7),2.2))));
  q=Math.min(q,1.8+smooth(nearest(eye,x,y).d+r*.4,1.7,3)*40);
  const h=horn(x,y)+r*.5;q=lerp(Math.max(q,14.2),q,smooth(h,-.4,1.6));
  q=lerp(-3,q,Math.max(smooth(Math.abs(y-59.9-(x-163)*.12)+Math.max(0,157-x)*.8,1.5,2.6),0));
  return lerp(14.2,q,smooth(stack(x,y)+r*.45,-.3,1.5));
});
// Slate leaves lie on their side under the west bay: the pavement goes up and breaks, up and breaks.
k.form(blockwork(bed,{rise:1.05,dip:[.25,.05],yaw:98,size:[7,2.6],settle:.18,seed:41,where:(x,y)=>smooth(x,55,60)*(1-smooth(x,82,88))*smooth(y,54,60)*(1-smooth(y,73,77))}));
k.field((z,{nx,ny,X,Y,way})=>{const cut=clefts({yaw:78,gap:7.5,half:.95,deep:4.6,cross:.35,seed:9,floor:-1.7,keep:1.3,where:(x,y,h)=>h>5||y<58?0:x>56&&x<150?smooth(-along(shelfLine,x,y).s*along(shelfLine,x,y).d,1.5,4.5):0});
  for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++)if(Y(j)>58&&Y(j)<90)z[q]=cut(X(i),Y(j),z[q],{way:way[q]});});
k.dome({at:[21,32],r:[21,13],yaw:-12,rise:5.4,sheets:4,lift:1.8,seed:4}).dome({at:[131,27],r:[10,6],yaw:14,rise:2.4,sheets:3,lift:1.2,seed:8}).dome({at:[153.4,25],r:[10,5.6],yaw:-9,rise:3,sheets:4,lift:1.3,seed:15}).dome({at:[25,64],r:[7,15],yaw:4,rise:1.2,sheets:3,lift:.9,seed:12});
k.erode({deep:2.6,force:1.1,spread:.9,beds:{thick:2.2,dip:[.05,-.03]},where:(x,y)=>(1-smooth(y,40,46))*(1-k.bare(x,y))*smooth(pit(x,y),2,5)*smooth(nearest(vale,x,y).d,5,10)});
// 숨구멍: the swell comes in below and goes out at the top.
const lung=[66,75.6];k.touch((x,y,z,q)=>{const r=(fbm(x*.4,y*.4,2,91)-.5)*1.6,u=x-lung[0],v=y-lung[1],d=Math.hypot(u*1.1+v*.3,v*.85)+r;if(d>8)return z;const lip=3.9+u*.34-v*.2+(ridged(x*.24,y*.24,2,95)-.5)*2.6;const hill=lerp(z,Math.max(z,lip),(1-smooth(d+(fbm(x*.17,y*.17,2,97)-.5)*4,2.4,6))*smooth(q.way,.1,2));return lerp(-2.2,hill,smooth(d,1.1,1.9));});
// Rain and spring tides stand under the west wall of the fallen cave.
// Before the seat the granite has broken away: the only place in the west where the open sea comes back.
k.touch((x,y,z,q)=>{if(z<9.6||y<39.6||y>47||x<14||x>29)return z;const u=Math.abs(x-20.6)+(fbm(x*.3,y*.3,2,61)-.5)*2,to=16.2-Math.max(0,y-40)*.5+(fbm(x*.5,y*.5,2,62)-.5)*.8;return lerp(Math.min(z,to),z,smooth(u,3.4,6.4));});
// The two mouths open in standing rock, not in front of it.
k.touch((x,y,z,q)=>{const r=(fbm(x*.3,y*.3,2,55)-.5)*1.6,low=smooth(x+r,85,87.6)*(1-smooth(x+r,95.4,97.6))*(1-smooth(y+r*.4,55,56.2))*smooth(y,46,49),high=smooth(x+r,60.6,62.4)*(1-smooth(x+r,69,72))*(1-smooth(y+r*.4,43.6,44.6))*smooth(y,36,40);
  if(Math.abs(x-91.4)<2.7&&y>56.3&&y<60)return Math.min(z,2.5);if(Math.abs(x-65.4)<2.7&&y>44.3&&y<48)return Math.min(z,9.8);
  return Math.max(z,lerp(z,13.5+(x-91)*-.5+r,low*smooth(q.way,.3,1.6)),lerp(z,17.4+r,high*smooth(q.way,.3,1.8)));});
// What came down with the roof brought its turf along, and the tree that stood in it.
const turf=[120.4,39.2];k.touch((x,y,z,q)=>{const d=Math.hypot(x-turf[0],(y-turf[1])*1.15)+(fbm(x*.5,y*.5,2,57)-.5)*1.4;return d>3.7?z:Math.max(z,lerp(z,1.7+3*(1-smooth(d,.9,3.7)),smooth(q.way,0,1.2)));});
// The west shore. Granite goes out in a spur with a sheer nose; on both sides of it the sea has taken a bay out of the hill.
const shore=y=>3.4-1.6*Math.exp(-(((y-23)/3.6)**2))+4.6*Math.exp(-(((y-13)/4.2)**2))+5.2*Math.exp(-(((y-32.5)/3.9)**2))-1.4*Math.exp(-(((y-41)/3)**2))+3*smooth(8-y,0,8)+3*smooth(y,44,48);
k.touch((x,y,z,q)=>{if(x>20||y>50)return z;const d=x-shore(y)-(fbm(x*.24,y*.24,3,121)-.5)*3.2-(ridged(x*.4,y*.4,2,122)-.5)*1.1;if(d>7)return z;
  const free=smooth(q.way,.2,1.6),roll=z-2.6*(1-smooth(d,0,7))*(1-smooth(d,0,7))*free;if(d>=0)return roll;
  const u=-d,face=z-2.6-smooth(u,0,.9)*3.4-smooth(u,1.3,2.1)*4.6-smooth(u,2.7,3.4)*9-u*.35;return lerp(z,Math.max(-5,face),free);});
// The keeper's plots: three strips held up by dry stone, each let into the bank where the one before it ended.
const plots=[[12.15,(x,y)=>x-44.1-(y-41)*.05],[13.45,(x,y)=>x-41.3+(y-41)*.12],[14.9,(x,y)=>x-38.3+(y-41)*.06]];
k.touch((x,y,z,q)=>{if(x<35||x>46||y<35.6||y>46.6)return z;const w=(fbm(x*.35,y*.35,2,131)-.5)*1.1;let to=z;
  for(const [level,edge] of plots){const e=edge(x,y)+w*.5;if(e<.35)to=lerp(level+(y-41)*-.03,Math.min(to,z),smooth(e,-.35,.35));}
  const back=smooth(x+w,36.4,38)*(1-smooth(y+w*.6,45.4,46.6))*smooth(y+w,35.8,37.4)*smooth(q.way,-.2,.5);return lerp(z,to,back);});
// South of the plots the granite goes down to the road in broken blocks, not in one cut.
k.touch((x,y,z,q)=>{if(x<31||x>44.4||y<42.6||y>48)return z;const w=(fbm(x*.5,y*.5,2,135)-.5)*1.5+(Math.floor(x/2.3+.4)%2?.45:-.35),v=y+w,to=(x<38.4?15.7:14.3)-smooth(v,44.6,45)*1.5-smooth(v,45.7,46.1)*1.7-smooth(v,46.6,47)*1.6-smooth(x+w,41.6,42.4)*1.3;
  return lerp(z,Math.min(z,Math.max(9.2,to)),smooth(q.way,0,.6)*smooth(x,31,33));});
// Halfway down, room for two to stand and look over the reeds.
k.touch((x,y,z,q)=>{const d=Math.hypot(x-47.4,y-42.4)+(fbm(x*.4,y*.4,2,133)-.5);return q.wet<.4?z:lerp(10.7,z,smooth(d,1.5,2.7));});
// 바깥 기둥섬: what the arch still holds on to.
k.touch((x,y,z,q)=>{const w=(fbm(x*.13,y*.13,3,77)-.5)*2.6,d=Math.hypot((x-85)*.92,y-99)+w;const t=1-smooth(d,8.4,10.6);return t>0?lerp(z,q.way<1?z:22+(fbm(x*.16,y*.16,2,3)-.5)*.6,t):z;});

// Over the top.
k.trail('road',[[170,44,17.5],[161,45,16.4],[154,46,15.6]],{half:2.2,paved:true});
k.trail('top',[[154,46,15.6],[144,40.6,18.4],[137,33,21],[127.6,25.6,23],[116,24.4,22.6],[105.4,25.2,21.4],[98,27.6,21],[94,36,21.8],[91,44,22.2],[87,50,22.2]],{half:1.7,shoulder:1.8});
k.trail('rim-way',[[114,24.4,22.6],[116.4,28.4,21.6]],{half:1.2,shoulder:1.4});
k.trail('saddle',[[94,36,21.8],[86,33.6,21],[78,32.8,18.6],[70,32.6,15.8],[63,35.8,13.9],[60.4,40.4,11.8],[57.8,46,9.8]],{half:1.4,shoulder:1.8});
k.shelf('yard',[46.6,32,13.2],{shape:[{line:[[43.6,30,5],[50,31.4,3.8]]}],lip:2.6}).trail('stones',[[64,33.8,14.2],[60.6,31.4,13.2],[57.6,30.6,13],[52.6,32.4,13.2]],{half:1.2,shoulder:1.6});
k.trail('spur',[[21,36.6,17],[16.6,38.9,17.2],[12.6,37,17.2],[11.4,32,17],[11,27.6,16.8],[9.6,23.8,16.6]],{half:1.15,shoulder:1.5});
k.trail('yard-down',[[46.6,34,13.2],[45.4,40,11],[45.6,48,9.4]],{half:1.3,shoulder:1.6}).trail('yard-west',[[43,31.4,13.2],[38.4,36,14],[33.4,40.6,14]],{half:1.2,shoulder:1.6});
k.shelf('mouth',[91.6,60.8,2.5],{r:3.6,lip:1}).shelf('gate',[156,45.4,15.8],{r:5.4,lip:5}).shelf('head',[86,52,22],{r:3.6,lip:2.4}).trail('head-way',[[87,50,22.2],[85.8,56.6,22]],{half:1.5,shoulder:.8}).shelf('stack',[85,99,22],{r:7,lip:1.6}).shelf('camp',[171.4,40,18.2],{r:6.4,lip:3});
// 끼인 바위: a stack cut off from the road by three metres of air, and one boulder that did not fall all the way.
k.trail('horn',[[156,45.4,15.8],[160.4,49.4,15],[162.4,54,14.2]],{half:1.5,shoulder:1}).shelf('horn-end',[162.6,55,14.2],{r:2.5,lip:1.2}).shelf('horn-stack',[163.6,65.4,14.2],{r:4,lip:1});
k.gallery('wedge',{shape:[{line:[[162.5,56.4,1.25],[162.9,60,1.3],[163.4,63.4,1.25]]}],z:14.2,thick:1.1,cell:.5,soft:.6});
// Down, and along the shelf.
k.trail('down',[[154,46,15.6],[152.6,52,13.2],[153,58,10.6],[151,64.4,7.9],[145,69,4.9],[138.4,66.4,2.7]],{half:1.9,shoulder:1,paved:true});
k.trail('bench',[[138,65.4,2.7],[126,64.4,2.5],[113,63.6,2.5],[101,67,2.5],[92,71,2.5],[80,71.6,2.5],[70,68.4,2.5],[59,63.6,2.5],[53,62.6,2.5]],{half:1.8,shoulder:1.1});
// Rock pools, each its own size; and what came down when the roof went.
const pools=[[109,40.4,2.7,1.4],[122.4,67.2,2.1,2.2],[106.8,69.6,1.7,2.1],[98.6,63.6,1.3,2.3],[78.6,66.2,1.8,2.2],[64.4,64.6,1.6,2.2],[62.2,67.2,1,2.2],[134.4,69.6,1.5,2.1]];
// The planed shelf is not a floor: a few long beds, all leaning one way. Their backs are dry and pale; each ends in a scarp up to the knee, and the sea
// stays lying at the foot of it.
const still=[...pools.map(([x,y,r])=>[x,y,r-.2]),[92,62.8,2.4],[86,71.6,1.6],[96.4,71.6,1.4],[97.4,72.8,1.4],[128,64.4,1.4],[91.4,58,4]];
k.touch((x,y,z,q)=>{if(z<1.9||z>4.1||x>134&&y<63||x<57||x>151||y<57||y>76)return z;let keep=1-smooth(along(shelfLine,x,y).d,6,9);for(const [u,v,r] of still)keep*=smooth(Math.hypot(x-u,y-v),r,r+1.8);if(keep<=0)return z;
  const s=(x*.93+y*.36+(fbm(x*.07,y*.07,2,64)-.5)*9)/11.6,n=Math.floor(s),f=s-n,road=1-smooth(q.way,-.4,1),turn=lerp(.93,.80,road),up=f<turn?(f/turn)**.8:(1-f)/(1-turn);
  return z+keep*(up*(1.05+.35*Math.abs(Math.sin(n*12.9)))-.55)*lerp(1,.5,road);});
for(const [i,[x,y,r,z]] of pools.entries())k.pond('tidepool-'+i,{shape:[[x,y,r]],level:z,depth:.34,shore:1.2});
k.crag('fallen-a',[110.6,58.4],[2.9,1.7,1.7],{kind:'shelf',yaw:24,lean:.25}).crag('fallen-b',[121.4,58.6],[2.1,1.5,2.2],{kind:'wall',yaw:-38,lean:.3}).crag('fallen-c',[107.4,66.6],[1.5,1,1.1],{kind:'shelf',yaw:70,lean:.2}).crag('fallen-d',[77.4,63.2],[1.9,1.2,1.7],{kind:'wall',yaw:15,lean:.3});
k.trail('posts-way',[[138.4,65.4,2.7],[141.4,61.4,2.6],[142.6,56.6,2.6]],{half:1.6,shoulder:1});
k.shelf('pool',[139,76.6,2.0],{shape:[{line:[[133,75,2.6],[140,76.6,3.4]]}],lip:3}).trail('pool-way',[[131,67,2.5],[133,72,2.2],[136,75.6,2.0]],{half:1.6,shoulder:1.8});
// 가라앉은 굴. Ledge, floor and hill, joined by a stair the wall has left on its east side and a joint one can just walk in on its west.
k.trail('maw',[[116,63.6,2.5],[116,56,2],[115.6,49,1.7],[115.4,40,1.6]],{half:1.9,shoulder:.9}).trail('spiral',[[117,34,1.6],[122.6,35,3.6],[125,40.4,6.2],[124.6,46.4,8.2],[123,50.6,8.6]],{half:1.35,shoulder:.7});
k.trail('slot',[[107,51.6,8.6],[103,47.4,10.6],[101.4,41,13.4],[102.4,35,16.2],[101.2,30,18.8],[98,27.6,21]],{half:1.2,shoulder:.7});
k.shelf('ledge-w',[108,51.4,8.6],{shape:[{line:[[106.6,51.8,2.4],[110.6,50.8,2.6]]}],lip:1.4}).shelf('ledge-e',[123.6,51,8.6],{shape:[{line:[[121,50.6,2.4],[125.4,51.4,2.6]]}],lip:1.4});
k.gallery('ledge-roof',{shape:[{line:[[109.6,50.6,2.9],[116,49.4,3.5],[120.8,50.4,2.6]]}],z:8.6,thick:1.9,cell:.7});
k.trail('ledge-east',[[136,63.4,2.7],[134.6,58,4.6],[130.6,54,6.8],[124.6,51.4,8.6]],{half:1.7,shoulder:1}).trail('ledge-west',[[106.4,52,8.6],[101.4,53.8,6.7],[97.8,57.4,4.7],[97.4,62,2.9]],{half:1.7,shoulder:1});
// Under the arch and round to the seaward side of the stack; up a split in the leaves; the brow over them.
k.trail('under',[[89,71.4,2.5],[97,76.4,1.9],[101,84,1.3],[101.4,94,1.1],[98.4,104,1.2],[93,110,1.4],[88,112.8,1.4]],{half:1.4,shoulder:1.6}).shelf('lee',[86,113.4,1.4],{r:3.8,lip:2.6});
k.trail('split',[[71,67.4,2.5],[73.4,62,3.6],[72.8,57.4,6],[69.4,53.4,8.4],[65.6,50.4,9.8]],{half:1.15,shoulder:.7});
k.shelf('brow',[62,49.6,9.8],{shape:[{line:[[57.8,49.8,3],[62.4,48.4,4.6],[69,51,3]]}],lip:1.4}).trail('brow-way',[[57,49,9.8],[51.4,48.6,9.2],[45,48.6,9.3],[38,49.6,9.2],[32,50.2,9]],{half:1.8,shoulder:1.3,paved:true});
k.trail('brow-climb',[[46.4,64,2.6],[41.8,61,4.5],[38.4,56.4,6.7],[36.6,51,9]],{half:1.7,shoulder:1.1}).trail('wreck-way',[[53,62.6,2.5],[48.4,65.4,2.6]],{half:2,shoulder:1}).shelf('wreck-rock',[42,72,2.6],{shape:[{line:[[38.4,72.4,7.6],[46,71.6,7.4],[52,71,7]]}],lip:3});
k.shelf('cradle',[40.8,71.9,2.6],{half:[12.2,5.2],exact:true,lip:2});
// Granite.
k.shelf('west',[26,50.6,9],{r:4.6,lip:3}).trail('west-way',[[26,50.6,9],[18,52,8.4],[12,52.6,8]],{half:2,paved:true}).trail('west-top',[[28,50.6,9],[33,46.4,11.4],[33.4,40.6,14],[23.6,37.4,16.8]],{half:1.3,shoulder:1.4}).shelf('seat',[21,36.6,17],{r:3,lip:2.6});
k.trail('nose',[[26,51,9],[26.4,58,9.2],[25.4,63.4,9.4]],{half:1.4,shoulder:1.4}).trail('prayer-way',[[24.4,72.6,9.4],[23.2,75.9,9.4],[20.2,78,8.4],[18.6,82.2,6.2]],{half:1.3,shoulder:1}).shelf('prayer',[22.6,82.2,6.2],{shape:[{line:[[19,82.2,1.6],[25.6,82.2,1.9]]}],lip:1});
k.trail('needle-eye',eye,{half:1.4,shoulder:.8}).gallery('nose-roof',{shape:[{line:[[25.4,62.8,2.6],[25,67.6,3.6],[24.6,72.4,2.5]]}],z:9.4,thick:2,cell:.6});
k.shelf('cove',[13.2,64.8,1.4],{r:6.8,lip:2.4});
// The stream: out of the hill, through the green valley, over the road and off the edge.
k.beck('spring',[[65,14,16.4,1,3],[62.6,20,16.4,1.2,3],[61.8,22,14.4,1.2,3],[60,27,14.4,1.4,2.4],[58.8,28.6,12.8,1.5,2.4],[56.6,32.6,12.8,1.7,2],[55.4,34.8,10.4,1.2,2.4],[52.4,41.4,10.4,1.2,2.4],[52,43.6,8.95,1.3,2.4],[51.4,50.6,8.95,1.4,2],[51.2,52.6,2.2,1.6,2],[52,57.6,2.2,2.6,2],[54.4,66.6,2.2,1.6,2],[55.6,69,1.1,1.3,2],[57.4,74.6,1.1,1.3,2],[58,77.4,-.4,1.3,2]],{depth:.36});

// 해문. The back of it goes down in beds towards the crown, where it is hardly wider than a cart; one joint has opened on the east side and shows the water.
const span=curve([[86,56.4,22,3.1],[87,62,22,3.7],[87.3,67,21.8,3.3],[86.3,71.6,21.4,2.1],[85.9,76.4,21,1.7],[85.1,81,21.2,2.3],[85.4,86,21.7,3.6],[85,92.4,22,3.8]],.5);
const spanTop=(x,y)=>{const q=nearest(span,x,y),t=q.row[2]+(x-86)*.05*smooth(Math.abs(y-74),24,14)+(fbm(x*.2,y*.2,2,143)-.5)*.25,u=t/.36,n=Math.floor(u);return Math.min(21.92,(n+smooth(u-n,.70,1))*.36);};
const spanEdge=(x,y)=>{const q=nearest(span,x,y),bite=(fbm(x*.42,y*.42,3,141)-.5)*2.6+(ridged(x*.23,y*.23,2,142)-.5)*1.2,open=x>86.6?.55-Math.abs(y-69.6-(x-88)*.35):-1;return Math.max(q.d-q.row[3]*1.04+bite*.55*smooth(q.d,.9,1.8),open);};
// The head runs in under the first bed of it.
k.touch((x,y,z)=>{if(y<56||y>60||x<81||x>91)return z;const d=spanEdge(x,Math.max(y,57.5));return lerp(z,22.02-.2*smooth(y,58,58.9),(1-smooth(d,-.3,.5))*(1-smooth(y,59.2,60))*smooth(y,56,56.6));});
k.rock(()=>{const body=spanOf('arch',()=>-20,{line:[[86,56,22,4],[86,75,22,4],[85,93,22,4]],floor:0,opening:1,cell:.5,walk:true,seed:7}),part=body.base.parts[0],{origin:[ox,oy],cell,width,height}=part.grid,W=width+1,solid=[];
  const at=(i,j)=>vertex(part,i,j);
  for(let j=0;j<=height;j++)for(let i=0;i<=width;i++){const [x,y]=at(i,j),d=-spanEdge(x,y);if(d<=0||y<57.3||y>94||!i||!j||i===width||j===height){solid.push(null);continue;}
    const top=spanTop(x,y)-.2*(1-smooth(d,0,.7)),t=Math.abs((y-56)/37.4*2-1),low=Math.min(top-.8,top-1-.5*fbm(x*.7,y*.7,2,149)-6*(1-Math.sqrt(Math.max(0,1-t**2.4)))-(ridged(x*.5,y*.5,2,147)-.5)*.6);solid.push([low,top]);}
  part.under=[];part.over=[];solid.forEach((row,n)=>{if(row){part.under.push(+row[0].toFixed(2));part.over.push(+row[1].toFixed(2));return;}let z=0,c=0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const x=n%W+a,y=(n/W|0)+b,q=x<0||y<0||x>width||y>height?null:solid[y*W+x];if(q){z+=q[0]*.45+q[1]*.55;c++;}}const v=c?z/c:0;part.under.push(+(v+.12).toFixed(2));part.over.push(+(v-.12).toFixed(2));});
  const zs=[...part.under,...part.over],lo=[ox,oy,Math.min(...zs)],hi=[ox+width*cell,oy+height*cell,Math.max(...zs)];
  body.domain=[lo.map(v=>+(v-1).toFixed(2)),hi.map(v=>+(v+1).toFixed(2))];body.base.center=lo.map((v,i)=>+((v+hi[i])/2).toFixed(2));body.base.half=hi.map((v,i)=>+((v-lo[i])/2).toFixed(2));return [body];});
const leaves=(x,y)=>x>44&&x<80&&y<66,basalt=(x,y)=>x>127&&x<154&&y<66||x>155&&y>53,granite=x=>x<=44,hollow=(x,y)=>pit(x,y)<4.6&&y<47;
k.cliffs('sunk',{levels:[12],bed:.98,joint:2.6,bold:1,crown:.2,talus:.5,dip:[.05,-.03],where:(x,y)=>hollow(x,y)?1:0});
k.cliffs('slate',{levels:[5.6,14,19],bed:.98,joint:3.9,bold:1.6,crown:1.2,talus:.8,notch:[2.4,4.4,1],where:(x,y)=>leaves(x,y)||basalt(x,y)||granite(x)||hollow(x,y)?0:1,needles:[
  {at:[59,97],r:4.4,top:17,long:1.3,yaw:30},{at:[52.4,101],r:2.4,top:8.5,long:1.2,yaw:80},{at:[66,103],r:1.9,top:5.2},
  {at:[112,88],r:3.4,top:11.5,long:1.5,yaw:-20},{at:[118.6,93],r:2,top:6.4},
  {at:[141.4,99.6],r:2.3,top:4.2,long:1.4,yaw:30},{at:[150,108],r:4.6,top:13,long:1.2,yaw:60}],gaps:[[91.4,57.2,3],[65.4,45,3]]});
k.cliffs('leaf',{levels:[5.6,14],bed:.46,soft:.5,dip:[.24,-.05],fold:4,joint:4.6,bold:1.1,crown:1,talus:.6,where:(x,y)=>leaves(x,y)?1:0,gaps:[[65.4,45,3]]});
k.cliffs('post',{levels:[7,14],bed:3.4,soft:.06,dip:[.02,.02],joint:1.25,bold:.8,crown:1.6,talus:.5,where:(x,y)=>x<154&&basalt(x,y)?1:0});
k.columns('stair',{box:[131,47,152,66],size:1.35,where:(x,y)=>{const f=posts(x,y);return y>56&&(x>144.6||x<137)?0:smooth(f,-.2,.5)*(1-smooth(f,7,8));},top:(x,y)=>Math.min(17,2.9+Math.max(0,posts(x,y))*2.3),broken:.45,limit:300});
k.columns('horn-posts',{box:[156,58,168,73.4],size:1.3,where:(x,y)=>{const d=stack(x,y);return d>-1&&d<3.4&&y>60.6?1:0;},top:(x,y)=>14-Math.max(0,stack(x,y)+.4)**1.35*2.3+(fbm(x*.3,y*.3,2,9)-.5)*3,broken:.35,limit:80});
k.corestones('jammed',{rows:[[162.9,60.1,2.9,{on:10.15,tall:.66,long:1.25,yaw:8,worn:.8,tip:.04}],[162.9,61.75,1.45,{on:-1.56,tall:.62,long:2.1,yaw:2,worn:.3,tip:0}],[161.2,59.8,1.1,{on:9.6,tall:.8,yaw:40}]]});
k.columns('floor',{box:[125,71,149,86],size:1.3,where:(x,y)=>smooth(fbm(x*.11,y*.11,2,5)+.25-Math.abs(y-78)*.045,.38,.5),top:(x,y)=>2.5-(y-74)*.17+(fbm(x*.2,y*.2,2,6)-.5)*1.6,broken:.3,step:.45,least:.25,limit:190});
k.reefs('reef',{strike:14,gap:2.7,size:[.2,1.1],sweep:.5,keep:.6,where:(x,y,z)=>z<4.4&&z>-1.4&&y>54&&x>74&&x<128&&(x<83||x>97)?.95:0});
k.corestones('cores',{rows:[[12,30,2.6,{yaw:20}],[15.4,28.6,1.9,{split:true,yaw:70}],[27.6,33,1.7],[16.4,41.6,1.5],[9.6,37,2.1],[25,27.6,2.2,{split:true}],[21.6,60,1.5],[29.6,62.6,1.1],[27.4,74.4,1.2],[126.6,30.6,2],[43,46,1.8,{yaw:30,tall:.9}],[38.4,45.6,1.6],[147.4,24.6,1.9,{yaw:20}],[158.6,27.8,1.5,{split:true}],[150.6,29.4,1.1],[10.4,18.8,1.2],[4.6,15,2.4],[6.6,12.4,1.5],[6.2,33.4,2.3,{yaw:70}],[8,36,1.4],[2.4,27.4,1.8],[134,24,2.2,{split:true,yaw:30}],[122.8,28.8,1.2],[30.6,85.6,1.6],[17.4,88,2],[9,75,1.7],[6.8,71,1.3]],box:[8,24,44,48],where:(x,y)=>.35,count:9,size:[.6,1.5]});
// A core as big as a hut, come to rest on the brow of the ledge and on two stones under its chin: who sits below it stays dry.
k.rock(()=>cores('prayer-cap',()=>0,{rows:[[26.2,77.6,2.3,{on:7.9,tall:.76,long:1.0,yaw:40,worn:.55,tip:-.05}],[27.6,78.9,.9,{on:5.6,tall:1.35,long:1.1,yaw:30,worn:.3}],[24.5,78.7,.8,{on:6,tall:1.5,long:1.15,yaw:75,worn:.35}],
  // On 해문: a block that has not gone over yet.
  [84.2,84,1.05,{on:21.2,tall:.62,long:1.35,yaw:64,worn:.15}],[85.2,66.4,.6,{on:21.7,tall:.6,long:1.5,yaw:20,worn:.2}]]}));

k.prop('mouth-low','act4-sea-cave',[91.4,58],{face:[92,72],tint:0x6c7888,pad:false,airborne:true,z:2.55}).prop('mouth-high','act4-sea-cave',[65.4,46],{face:[64.8,58],tint:0x6c7888,pad:false,airborne:true,z:9.82});
k.prop('wreck','act4-wreck',[40.8,72.4],{yaw:86,pad:false}).prop('wreck-mast','act4-net-heap',[41,66.4],{yaw:70,pad:2}).prop('knot-a','act4-knot-mark',[148.6,45.4],{yaw:40}).prop('knot-b','act4-knot-mark',[97.4,72.8],{yaw:-10}).prop('knot-c','act4-knot-mark',[29.6,48],{yaw:0});
k.prop('beacon','act4-signal',[85,100]).prop('beacon-cairn','act2-cairn',[81.4,98]).prop('beacon-bench','act3-goods-a',[89,97.4],{yaw:40});
k.prop('gate-stone','act2-signstone',[158.4,41.6],{yaw:180}).prop('gate-pine','act2-cloud-pine',[88.6,29.6]).prop('saddle-cairn','land-round-cairn',[82.4,36.8],{scale:.7,pad:2.4}).prop('ledge-net','act4-net-heap',[125.4,51],{yaw:60,scale:.55}).prop('pool-anchor','act4-anchor',[142.6,75],{yaw:50});
k.prop('pit-tree','act2-maple',turf,{pad:.7}).prop('pit-lamp','act2-sent-lamp-out',[116.6,36.2]).prop('bones','act4-bones',[113.8,35.6],{yaw:20,scale:.74,tint:0xf4ecd6,pad:4}).prop('divers-fire','land-fire-ring',[143.4,54.4],{scale:.8,face:[141,62]}).prop('divers-net','act4-net-rack',[140,57.6],{yaw:70,scale:.7});
k.prop('arch-pine','act2-cliff-pine-b',[89.1,65.2],{yaw:200,scale:1.25,pad:false,airborne:true,z:21.96}).prop('spur-pine','act2-cliff-pine-b',[7.6,19.6],{yaw:120,scale:1.55}).prop('spur-sotdae','act3-sotdae-small',[9.4,22.4],{yaw:70,pad:.3});
k.prop('horn-pine','act2-cliff-pine-b',[165.6,66.8],{yaw:40,scale:1.4}).prop('horn-rope','act4-net-heap',[162.4,67],{yaw:20,scale:.8});
k.prop('hut','land-straw-hut',[45.4,28.4],{face:[47,36],pad:2.9}).prop('hut-wood','land-wood-rick',[49.6,28.8],{yaw:12}).prop('hut-jars','act2-jars',[41.4,29],{yaw:30}).prop('hut-persimmon','land-winter-persimmon',[41.6,33],{pad:1}).prop('hut-trough','land-trough',[49.4,34.8],{yaw:60,pad:1.1});
wallrun(k,'plot-a',[[44.5,39.4],[44.5,42.6],[44.3,45.6]],{kind:'dyke',sink:.3});wallrun(k,'plot-b',[[41.9,38.4],[41.5,41.4],[41.1,45]],{kind:'dyke',sink:.35});
k.sow('buckwheat',{poly:[[42.4,38],[43.6,38],[43.7,44.6],[42.2,44.4]]},{poly:[[39.8,38.2],[41.2,38],[41,44],[39.4,43.8]]},{poly:[[39.8,24.6],[43,24],[42.6,26.6],[39.6,28.6]]}).sow('reed',{poly:[[49.4,36.6],[52.8,35.6],[52,43.6],[48.8,43]],patch:.25,way:.7},{poly:[[57,24],[59.4,24],[56.6,28.6],[54.4,29]],patch:.25,way:.7});
k.prop('brook-willow','act2-willow-old',[54,23.8],{yaw:60,pad:1.7}).prop('saddle-maple','act3-maple-red',[70.6,28],{pad:1});
k.prop('prayer-stones','act2-small-buddhas-rough',[25.8,81.4],{yaw:-10}).prop('prayer-cup','act2-offerings',[23.4,80.8],{yaw:175,scale:.8});
k.prop('lee-offer','act2-offerings',[85,115.4],{yaw:180}).prop('lee-post','act3-sotdae-small',[86.8,112.6],{yaw:20,pad:.3}).prop('cove-boat','act4-fisher',[13.6,64.8],{yaw:64,pad:4.4}).prop('cove-net','act4-net-heap',[9.6,69.4],{yaw:30}).prop('cove-stones','act4-tablets-low',[8.6,66.4],{yaw:120});
k.prop('look-shoe','act2-straw-shoe',[127.4,28],{yaw:30,pad:1}).prop('look-cairn','act2-cairn',[131.6,30.4]).prop('seat-cairn','act2-cairn',[19.4,35.2],{scale:.9});
k.scatter({id:'cane',of:{'act4-bamboo-a':2,'act4-bamboo-b':2,'act4-bamboo-c':1},step:2.3,scale:[.55,.85],slope:[0,40],way:[1.3,50],limit:30,density:(x,y,a)=>y<29&&y>19&&x>36&&x<58&&a.wet>1.6?.85:x<13&&y>38&&y<48?.6:0});
k.scatter({id:'cliff-pine',of:{'act2-cliff-pine-a':1,'act2-cliff-pine-b':1},step:7,scale:[.8,1.35],slope:[0,44],way:[2.2,50],limit:26,density:(x,y,a)=>a.z>11&&pit(x,y)>2.5&&x>14?.55:0});
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:4,scale:[.8,1.2],slope:[0,46],way:[3,70],limit:80,density:(x,y,a)=>a.z>15&&y<31&&k.bare(x,y)<.3&&smooth(fbm(x*.06,y*.06,2,8),.36,.56)>.4?.85:0});
k.scatter({id:'iris',of:{'act2-asters':1},step:2.4,scale:[.8,1.2],slope:[0,34],way:[.4,9],limit:22,density:(x,y,a)=>x>40&&x<74&&y>24&&y<46?.35:0});
k.scatter({id:'wet-stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:4.4,scale:[.5,1.2],way:[2.2,60],limit:26,density:(x,y,a)=>a.z<4&&a.z>-.2?.4:0});
k.scatter({id:'fallen',of:{rock_large:3,schist:3,rock_small:3},step:1.7,scale:[.8,1.5],slope:[0,46],way:[.5,20],limit:46,density:(x,y,a)=>pit(x,y)<3&&y<47&&a.z<6?.55:x>55&&x<82&&y>52&&y<64&&a.z<5?.3:0});
k.scatter({id:'nose-pine',of:{'act2-cliff-pine-a':1,'act2-cliff-pine-b':1},step:4,scale:[1,1.6],slope:[0,40],way:[1,20],limit:5,density:(x,y,a)=>x>18&&x<33&&y>54&&y<64&&a.z>7?.6:0});
k.brush({density:.55});
k.paint((x,y,q,m)=>x>37.6&&x<44&&y>37&&y<45.6&&q.slope<26&&q.z>11.4?'dirt':Math.hypot(x-turf[0],y-turf[1])<2.6?'grass':k.bare(x,y)>.45&&q.z>4&&q.core>q.half*.5?'rock':q.z<3.6&&q.slope<34&&x>56&&x<152&&y>55?(q.core<q.half*.55?'dirt':'rock'):q.z<4.6&&q.slope<32?'dirt':q.slope>36?'rock':m);

k.anchors({start:[155,45.6],shelf:[128,64.4],ledge:[116,49.6,8.6],arch:[86,71.6,2.5],'cave-low':[92,62.8,2.5],'cave-high':[64.6,50],brow:[59.4,51],west:[27,50.8],exit:[17,52.2],out:'exit',head:[87,53,22],stack:[85,98,22],'trace-beacon':[86.6,98,22],'trace-pit':[116.4,36.6,1.6],'trace-keeper':[47,32],'trace-prayer':[21.2,81.6,6.2],'trace-pool':[139.6,76.8],'trace-wreck':[45.6,68.4],pool:[137,75.8],wreck:[46,69],'trace-knot':[96.4,71.6,2.5],sea:[120,100]}).anchor('arch-top',[86,76,21],{on:'arch'});
const foe=(id,at,kind,level,role,look,o={})=>k.actor(id,at,{kind,level,role,look,...o});
foe('shelf-crab',[127,65.6],'mudCrab',21,'A1',[146,62]);foe('shelf-crab-b',[121,62],'mudCrab',21,'A1',[146,62]);foe('shelf-drowned',[118,65.4],'drowned',21,'A1',[146,62]);foe('shelf-crow',[131,69],'crow',21,'A1',[150,56]);foe('shelf-crow-b',[112,64.6],'crow',21,'A1',[150,56]);
foe('ledge-human',[121,50.4,8.6],'human',21,'B1',[134,62]);foe('ledge-human-b',[112,49.8,8.6],'human',21,'B1',[126,64]);foe('ledge-shade',[117.4,49.8,8.6],'shade',21,'B1',[126,64]);foe('ledge-lamp',[103.4,63],'seaLamp',21,'B1',[120,64]);
foe('arch-crab',[93,70.4],'mudCrab',21,'C1',[106,66]);foe('arch-crab-b',[88.6,69],'mudCrab',22,'C1',[106,66]);foe('arch-warden',[82,71.4],'warden',22,'C1',[104,68]);foe('arch-drowned',[78,69.4],'drowned',22,'C1',[104,68]);
foe('top-crow',[86,88,22],'crow',21,'X1',[87,56],{on:'arch'});foe('top-crow-b',[82.6,98,22],'crow',21,'X1',[87,60]);foe('top-ghost',[86.6,99.2,22],'ghost',22,'X1',[87,60]);foe('wreck-drowned',[49.4,67.4],'drowned',22,'X2',[58,64]);foe('wreck-lamp',[33.4,68],'seaLamp',21,'X2',[56,64]);
k.spawn('slip/0',[62,51.4],{kind:'human',level:22,role:'S1'}).spawn('slip/1',[66,52],{kind:'human',level:21,role:'S1'}).spawn('slip/2',[57,50.2],{kind:'shade',level:22,role:'S1'}).spawn('slip/3',[58.4,63.2],{kind:'mudCrab',level:22,role:'S1'}).spawn('slip/4',[60,65],{kind:'drowned',level:22,role:'S1'});
k.actor('slipper',[95.6,68],{role:'NPC',look:[91,60]});
k.rest([171.6,40,18.2],{name:'벼랑길 마루',size:5,heading:[150,56]});
k.walk('start','shelf','arch','brow','exit').walk('shelf','ledge','arch').walk('start','head','arch-top','stack').walk('shelf','pool').walk('brow','wreck');
await k.build();
