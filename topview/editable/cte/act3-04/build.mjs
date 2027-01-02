// 24장 · 휘겸의 문장. A great house set into the foot of a granite hill and shut for years. Nobody drew
// it on squares: each hall was put where the rock left room, on its own level, turned to its own view,
// and the walls went round what could not be moved. A stream comes off the hill, runs through the house
// between two halls, under a wall into the square pond and out through the servants' yards.
// The walls stop arrows. The sky over them does not.
import {chapter,form} from '../act2-kit/kit.mjs';
import {wallrun} from '../landform/town.mjs';
import {blockwork} from '../landform/landform.mjs';
import {street,face} from '../landform/street.mjs';
const {smooth,clamp,lerp,fbm,round,curve,nearest,polygonDistance}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:24,title:'휘겸의 문장',size:[134,114],play:[8,7,118,106],campaign:{behaviors:{
  'pond-guard':keep('pond',11),'pond-guard-b':keep('pond',11),'pond-archer':keep('pond',22),
  'inner-shade':wait(14,'hunt','inner'),'inner-ghost':wait(14,'hunt','inner'),'inner-human':wait(14,'hunt','inner'),
  'under-drowned':wait(14,'hunt','under'),'under-drowned-b':wait(14,'hunt','under'),'under-ghost':wait(14,'hunt','under'),
  'lane-guard':keep('lane-gate',12),'lane-guard-b':keep('lane-gate',12),'lane-archer':keep('lane-gate',24),
  'shrine-mourner':wait(12,'hunt','shrine'),'shrine-lantern':wait(12,'hunt','shrine')}}});
const deg=57.29578,out=yaw=>[Math.sin(yaw/deg),Math.cos(yaw/deg)];

// The hill.
k.mass([[0,-2,17],[34,-4,18],[66,-4,17],[100,-4,19],[134,0,19],[0,20,11],[24,16,11.4],[60,11,11.6],[128,24,13],[0,44,8],[20,44,8.6],[38,34,9.6],[128,48,6.4],[0,64,5.4],[17,66,5.2],[48,34,9],[60,30,9],[74,34,9],[100,40,10],[60,50,6.8],[88,58,5.4],[128,68,3.8],[0,84,3.4],[60,76,4.4],[100,82,3.4],[0,98,2.8],[58,98,3],[128,98,2.8],[0,114,2.2],[128,114,2.4]]);
k.grain({relief:1.4,swell:.6,rib:.6,bed:.3});

// Levels of the house. Each is one floor; a later one lies over an earlier.
const FRONT=4.4,POND=4.9,SARANG=6.1,INNER=6.8,WORK=5.2,FOOT=8,SHRINE=11.6,GARDEN=9.2;
const levels=[
  [12.1,[[49.6,8.6],[57,9.4],[57,13.2],[50,13.9]],1.2],
  [FRONT,[[39,82.6],[46.6,86.6],[56,89.4],[70,88.4],[80,86.8],[86,81],[81.5,73],[80,62],[72,60.4],[62,62],[52.6,60.4],[50.6,68],[49,77]],1.8],
  [WORK,[[85.4,87.2],[98.6,76.4],[98.4,66],[99.4,57],[97.6,48.4],[86,48.6],[79.6,55],[79.4,63],[80.6,73]],2.6],
  [POND,[[23.6,76.6],[31,80.6],[40,82.4],[48.2,81],[49.6,70],[50.2,61],[47,57.6],[41,57],[24,58],[21.6,66]],1.2],
  [SARANG,[[20.8,52],[21.6,61.6],[28.4,62],[42,57.4],[43.2,50.6],[39.6,46],[36,42],[24.4,42],[21.4,46]],0],
  [INNER,[[52.4,60.4],[61.8,62],[72,59.8],[78,57],[79,48],[76.4,39.4],[66,37],[54,37.4],[51.4,45],[51.2,53]],0],
  [6.6,[[88.4,47.2],[91.6,46.2],[95.2,45],[96.2,47.6],[93.4,49],[91.4,48.5]],.5],
  [FOOT,[[76.4,46.8],[74.8,39.6],[75.4,29],[94,27.6],[94,42],[88,47.4]],0],
  [8,[[52.6,38],[57,38.6],[66,38],[73.4,39.6],[75,35],[72,31],[60,31],[52.6,33]],0],
  // Kitchen plots, one over another, up to the rock behind the small door.
  [5.9,[[100,57.2],[105,57.1],[106.4,55.4],[105.2,51.8],[100.2,51.6]],.7],[7.1,[[99.8,50.6],[104.6,50.5],[105.8,48.8],[106.4,46],[99.8,45.6]],.7],[8.3,[[98.8,44.4],[103,44.8],[106.6,43.4],[108.8,40],[97.8,39.4]],.8],
  [GARDEN,[[52.4,33.6],[58,35],[66,34.4],[71.6,34.6],[72.4,22],[71,16.4],[62,14.6],[52,14.8],[50.7,22]],0],
  [SHRINE,[[74.2,27.6],[84,27.2],[95.4,25.8],[98.4,20],[94.6,13.6],[84,11.6],[75,13.8],[73.6,20]],0],
];
// The stair behind the men's hall: two flights down into the rock, and the floor of the old conduit.
const down=[[4.3,[[27,40.7],[33.8,40.7],[33.8,30],[27,30]]],[2.5,[[27,33.2],[33.8,33.2],[34.4,27.6],[37.6,25.8],[37.6,19.4],[23.2,19.4],[23.2,25.8],[26.4,27.6]]]];
// Rock the builders left where it was: [x,y,along,across,yaw,height].
const whales=[[41.6,91,2.6,1.6,14,1.4],[36.8,101.4,4.2,1.7,-10,1.1],[100.6,79.4,2.8,1.5,64,1],[61.4,30,2.8,1.4,-14,.9],[57,68,2.3,1.2,-20,.7],[12,101.6,3,1.6,12,.9],[77.6,69,6.6,2.5,76,1.5],[24.4,53.6,3.6,1.7,100,1.2],[45.6,76.2,2.7,1.5,-30,.8],[89.6,38.6,3.2,1.9,20,1.3],[69.4,79.8,2.6,1.4,10,.7]];
const whale=(x,y)=>{let h=0;for(const [cx,cy,a,b,yaw,rise] of whales){const c=Math.cos(yaw/deg),s=Math.sin(yaw/deg),dx=x-cx,dy=y-cy,u=(dx*c+dy*s)/a,v=(-dx*s+dy*c)/b,d=Math.hypot(u,v)*(1+(fbm(x*.4,y*.4,2,71)-.5)*.6);if(d<1)h=Math.max(h,rise*(1-d*d)**.7);}return h;};
// Flights of field stone: [x,y,yaw,top,height,kind]; x,y is the middle of the edge they lead up to, yaw the way they face.
const flights=[[61.8,62.2,-3,INNER,2.4],[29.8,62.2,9,SARANG,1.2],[41.9,54.2,82,SARANG,1.2],[68.6,38.75,-12,8,1.2],[68,34.9,0,GARDEN,1.2]];
const run=h=>h>2?4.6:2.3;
// And the dressed ones: up to the shrine, and the two down to the conduit. Last: how deep the flight is.
const great=[[82.56,27.4,-3,SHRINE,3.6,6.2],[30.4,42,180,SARANG,1.8,3.4],[30.4,34.4,180,4.3,1.8,3.4]];

// Backs of granite: over the west lane, behind the bamboo, between stair and stream, over the east lane.
k.dome({at:[119.6,5.6],r:[9,4],yaw:-12,rise:2.6,sheets:3,seed:67}).dome({at:[114.4,49.4],r:[4,5],yaw:14,rise:2.8,sheets:3,seed:61}).dome({at:[9.6,38],r:[8.6,17],yaw:8,rise:5.4,sheets:4,seed:41,lean:[-.3,.2]}).dome({at:[109.6,25],r:[13,15],yaw:-24,rise:6.4,sheets:4,seed:43}).dome({at:[66,-1],r:[42,9],yaw:3,rise:7,sheets:4,seed:47}).dome({at:[112.6,90],r:[6,4.6],yaw:30,rise:2.2,sheets:2,seed:53}).dome({at:[39.4,32.6],r:[6,11],yaw:-8,rise:2.6,sheets:3,lift:1.1,seed:59});
k.erode({where:(x,y)=>smooth(x,99,102)*(1-smooth(y,60,74))+(1-smooth(y,9,13))*.8,deep:2.2,force:1.1,beds:{thick:2.2,hard:.3}});
// Where the pass goes over, the west side has come away: a floor of rock stands out over the yards, and one sees down into the house.
const brow=[[98.8,25],[100.8,22.8],[105.6,22.6],[108,26.6],[106.8,30.4],[102.6,31.2],[99.4,29]],gone=[[94.6,27.6],[98.6,24.6],[101,31],[108.4,31],[107.4,38.6],[96,39.4]];
// Rock that has come away along its joints: a face is made of blocks, and on each step some earth has stayed.
const hewn=(x,y)=>Math.max(smooth(k.bare(x,y),.12,.4),1-smooth(y+(fbm(x*.2,1,2,5)-.5)*2,8.6,9.8))*(Math.abs(x-49.6)<3.6&&y<17||Math.hypot(x-76,y-6.4)<4.4?0:1);
k.field((z,{nx,ny,X,Y,way})=>{const was=z.slice(),at=(x,y)=>{const i=clamp((x-X(0))/(X(1)-X(0)),0,nx-1.01),j=clamp((y-Y(0))/(Y(1)-Y(0)),0,ny-1.01),a=i|0,b=j|0,u=i-a,v=j-b,q=b*nx+a;return lerp(lerp(was[q],was[q+1],u),lerp(was[q+nx],was[q+nx+1],u),v);};
  const cut=blockwork(at,{rise:1.5,size:[3.8,2.7],yaw:24,settle:.32,cleft:.9,tilt:.06,seed:311,soft:.6});
  for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++){const x=X(i),y=Y(j);
    let w=polygonDistance(gone,x,y);if(w<2)was[q]=z[q]=lerp(Math.min(z[q],8.5+Math.max(0,x-95.5)*.33+(fbm(x*.4,y*.4,2,7)-.5)*.9),z[q],smooth(w,-.4,2));}
  for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++){const x=X(i),y=Y(j),w=hewn(x,y)*smooth(way[q],1.1,2.6);if(w>.01)z[q]=lerp(z[q],cut(x,y,z[q]),w*.9);
    const face=smooth(x,107.4,109)*(1-smooth(x,115,117))*smooth(y,13,15)*(1-smooth(y,33,36))*smooth(way[q],.8,1.8);if(face>.01){const h=(z[q]-14.3+(fbm(x*.16,y*.16,2,77)-.5)*1.6)/3,f=h-Math.floor(h);z[q]=lerp(z[q],z[q]+3*(smooth(f,.5,1)-f)*.9,face);}
    const d=polygonDistance(brow,x,y);if(d<.9){z[q]=lerp(14.5,z[q],smooth(d+(fbm(x*.5,y*.5,2,9)-.5)*.6,.1,.9));way[q]=Math.min(way[q],Math.max(0,d));}}
return z;});
k.field((z,{nx,ny,X,Y,way})=>{for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++){
  const x=X(i),y=Y(j);let near=99;
  for(const [level,poly,lip] of levels){const d=polygonDistance(poly,x,y);near=Math.min(near,d);const w=lip?1-smooth(d,0,lip):1-clamp((d-.45)/.6);if(w>0)z[q]=lerp(z[q],level,w);}
  for(const [level,poly] of down){const d=polygonDistance(poly,x,y);near=Math.min(near,d);const w=1-smooth(d+(fbm(x*.5,y*.5,2,17)-.5)*.5,.1,1.5);if(w>0)z[q]=Math.min(z[q],lerp(z[q],level,w));}
  const h=whale(x,y);if(h&&(near<1||way[q]>.6))z[q]+=h;
  // Stone comes out of the ground at a slant: at its head and its foot the soil lies a little over it.
  const under=(t,top,tall)=>top-Math.min(tall,.64*Math.max(0,t));
  for(const [fx,fy,yaw,top,tall] of flights){const [a,b]=out(yaw),dx=x-fx,dy=y-fy,t=dx*a+dy*b,s=Math.abs(dx*b-dy*a);if(t<-.9||t>run(tall)+.9||s>2.6)continue;
    z[q]=Math.max(z[q],under(t,top,tall)-(tall+.4)*smooth(s,1.45,2.5));}
  for(const [fx,fy,yaw,top,tall,deep] of great){const [a,b]=out(yaw),dx=x-fx,dy=y-fy,t=dx*a+dy*b,s=Math.abs(dx*b-dy*a);if(t>-1.8&&t<deep+.9&&s<3.3)z[q]=under(t,top,tall);}
  way[q]=Math.min(way[q],near);
}return z;});

// Ways outside the walls. The front road passes the gate at a slant before one sees it.
k.trail('front-road',[[9,98.8,2.9],[17.6,97.2,3.1],[30,98,3.1],[42,95.4,3.2],[54,97.4,3.1],[70,97.2,3],[85,97.8,2.9],[98,95.4,3]],{half:1.7,shoulder:1.8}).trail('gate-way',[[50.6,96.6,3.1],[54,93.4,3.6],[56.4,89.4,FRONT]],{half:1.9,shoulder:1.4,paved:true});
k.trail('to-lane',[[95,66.4,WORK],[98.6,65.8,5],[103.6,66,4.1],[108,66,3.8]],{half:1.9,shoulder:1.2});
k.trail('west-lane',[[17,96.6,3.1],[15.6,91,3.3],[17.4,84.6,3.8],[15,77,4.4],[16.8,69.4,5],[14.6,62.6,5.7],[16.2,56,6.6],[13.8,51.4,7.6]],{half:1.15,shoulder:.8}).trail('west-rock',[[13.8,51.4,7.6],[10.6,46.6,9],[11.8,41.4,10.6],[10.2,36.6,11.6]],{half:1.1,shoulder:1.2});
k.trail('hill-path',[[10.2,36.6,11.6],[12.6,29.6,11.4],[13,22.6,11.2],[18.6,16.4,11.6],[28,15.4,12.2],[36.6,12.4,12.2],[44,13,12],[51,11,12.1],[60,11.8,12],[69,10.8,12.4],[76,11.2,12.7],[83,9.2,13],[92,9.6,13.4],[99.6,14.8,13.4]],{half:1.05,shoulder:1.3});
k.trail('east-lane',[[108,66,3.8],[109.6,58.6,4.6],[106.8,51.6,6],[108.8,45,7.8]],{half:1.4,shoulder:1}).trail('east-rock',[[108.8,45,7.8],[113.2,38.6,10.4],[111.4,31.6,12.8],[106.8,25.4,14.8]],{half:1.2,shoulder:1.2}).trail('quarry-way',[[99.6,14.8,13.4],[104.4,11.4,15],[110,9.8,16.6],[116.8,12,17.3]],{half:1,shoulder:1.2}).trail('shrine-back',[[106.8,25.4,14.8],[102.6,18.4,13.8],[99.6,14.8,13.4]],{half:1.1,shoulder:1.2}).trail('shrine-side',[[99.6,14.8,13.4],[99.4,19,12.2],[95.8,21,SHRINE]],{half:1.1,shoulder:1.1});
k.trail('east-down',[[108,66,3.8],[107,74,3.3],[104,81,3.1],[105,89,3.1],[98,95.4,3]],{half:1.4,shoulder:1});
// Inside: up past the store to the foot of the shrine, from the garden by the corner to the shrine, from the garden over the stream to the rock.
k.trail('corner-ramp',[[72.6,41.9,INNER],[73.6,41.7,INNER],[77.6,40.8,FOOT]],{half:1,shoulder:.7}).trail('store-way',[[83.4,54,WORK],[82.8,48.4,6.8],[83,43,FOOT]],{half:1.5,shoulder:1.2}).trail('corner-way',[[68.6,25,GARDEN],[72.6,24.4,10],[77,22.6,SHRINE]],{half:1.2,shoulder:.9});
// Where the hill rock is split there is room for two to stand and a hand of water at the back of it.
k.shelf('brow-nook',[108.9,23.8,14.6],{half:[1.6,1.6],exact:true,lip:.9});k.shelf('rift',[76,6.4,12.7],{half:[1.6,2.8],exact:true,lip:.5});
k.trail('garden-door',[[57.6,11.6,12.1],[58.4,14.4,11.2],[57.6,17.4,9.9],[56.4,19.4,GARDEN]],{half:1.1,shoulder:1});
k.trail('rock-way',[[53,26.6,GARDEN],[47.4,26.4,9],[43.2,27.6,9.8],[42.4,31.6,10.3],[40,34.8,10.6]],{half:1.1,shoulder:1.2}).shelf('rock-seat',[38.8,33.8,10.6],{r:3.8,exact:true,lip:1.2});
k.trail('stream-side',[[42.8,51,SARANG],[42.3,46.4,6.5],[42.1,40.6,7.2],[42.9,35.4,8],[42.8,30.8,9.2],[43.2,27.6,9.8]],{half:.9,shoulder:.9});
// Water.
k.beck('stream',[[50.6,2,12.6,1,1.4],[49.4,8,11.75,1.1,1.2],[47.8,13.6,11.75,1.2,1.2],[47.2,16,8.85,1.3,1.2],[47.4,23,8.85,1.3,1.4],[46.8,29.4,8.85,1.4,1.1],[46.6,31.8,6.6,1.7,1],[47,37,6.6,1.8,1.2],[46.8,41.4,6.6,1.3,1.1],[46.6,43.4,5.5,1.2,1.2],[47,49,5.5,1.3,1.4],[46.4,54.6,5.5,1.1,1],[45.2,57.2,4.62,1,1.4],[43,62.8,4.62,.9,1.3],[41,66,3.9,.9,.8]],{depth:.36,flow:.3});
k.beck('drain',[[28.4,73.6,3.95,.8,1.2],[27.8,76.4,3.95,.9,1.3],[27.2,78.6,2.65,1,1.3],[26.2,81.4,2.65,1,1.4],[23.6,88,2.65,1.3,1.4],[22,94,2.65,1.2,1.2],[21.6,99,2.65,1.2,1.2],[20.6,103,1.95,1.2,1.2]],{depth:.34,flow:.3});
k.beck('ditch',[[-3,106.6,2,1.5,1.2],[16,104.6,2,1.4,1],[30,105.4,2,1.5,1.2],[46,103.8,2,1.4,1.2],[60,104.8,2,1.6,1.2],[63,104.8,1.5,1.6,1.1],[69.6,103.6,1.5,1.2,1],[75.4,105.8,1.5,1.5,1.6],[81.6,107.4,1.5,2.3,2.2],[88.4,106.6,1.5,1.9,1.4],[93.6,103.6,1.5,1.2,1],[100,102.6,1.5,1.3,1.2],[107,104.8,1.5,2,2],[118,106.8,1.5,1.7,1.4],[136,107,1.5,1.8,1.4]],{depth:.35,flow:.3});
k.shelf('road-head',[27,98,3.1],{r:2.6,exact:true}).shelf('road-head-b',[15.2,97.4,3.1],{r:3.2,exact:true}).bridge('road-bridge',[25.4,97.7,3.1],[16,97.4,3.1],{style:'granite',width:2.6});
// A cut no wider than a stride takes water from the stream, goes round the ground where the cups were set down, and sinks among stones.
// What the pond cannot hold crosses the front yard in a ditch, bends round the rock and goes out by the porter's room.
k.bridge('yard-slab',[58.2,77.2,FRONT],[59.4,72.8,FRONT],{style:'cave-slab',width:1.7}).bridge('road-stone',[37.2,96.2,3.2],[42.2,95.6,3.2],{style:'cave-slab',width:2}).bridge('road-slab',[69.8,97.2,3.05],[65,97.2,3.05],{style:'seop',width:2.4});
// The square pond, set square to the hall that looks on it and to nothing else.
const PY=18,[pa,pb]=out(PY),PC=[35,70],pool=(x,y)=>{const dx=x-PC[0],dy=y-PC[1];return [dx*pb-dy*pa,dx*pa+dy*pb];},pondAt=(u,v)=>[PC[0]+u*pb+v*pa,PC[1]-u*pa+v*pb],PW=5.7,PH=3.7,TOP=POND-.7;
k.pond('mirror',{shape:[{line:[[...pondAt(-2.6,0),2.6],[...pondAt(2.6,0),2.6]]}],level:TOP,depth:.9,shore:.5,flow:[0,0]});
k.pond('stream-end',{shape:[{line:[[42.6,64.4,1.2],[42.1,66.6,1.1]]}],level:4,depth:.4,shore:.6,flow:[-.03,.1]});
// What the old conduit still gives back: a hand of water under the arch.
k.pond('seep',{shape:[{line:[[27.4,24,1.5],[31,23.2,1.9],[34.4,24.2,1.3]]}],level:2.36,depth:.4,shore:1,flow:[0,-.02]});
// The head of the stream is held behind the garden wall, not by a bar across the plum garden: only the path to the small door runs out of it.
k.touch((x,y,z)=>{if(y<14.9||y>19||x<52||x>60.6||polygonDistance([[52.4,33.6],[72.4,22],[71,16.4],[62,14.6],[52,14.8],[50.7,22]],x,y)>-.2)return z;const at=y<17.4?lerp(58.4,57.6,(y-14.4)/3):lerp(57.6,56.4,(y-17.4)/2);return Math.min(z,Math.max(GARDEN+whale(x,y),(y<17.4?lerp(11.2,9.9,(y-14.4)/3):lerp(9.9,GARDEN,(y-17.4)/1.6))-.75*Math.max(0,Math.abs(x-at)-1.2)));});
k.touch((x,y,z)=>y>25.7&&y<30.8&&polygonDistance(down[1][1],x,y)<-.2?Math.min(z,2.5):z);
k.touch((x,y,z)=>x>60&&x<66&&y>16.4&&y<20?Math.min(z,GARDEN+.05):z);
// Narrow cuts a stride wide, dug by hand: [id, line, water level, half width, flow]. The one from the pond goes under the wall in a covered drain.
const cuts=[['cup-water',[[50.4,21],[53,20.8],[56.6,21.2],[59.2,22.8],[59.8,25.4],[57.8,27.2],[55.4,27.4],[53.2,28.4]],GARDEN-.35,.55,[.03,.04]],
  ['yard-ditch',[[43.8,70.4],[46.4,73.2],[50.2,73.9],[54.4,74.3],[58.8,75],[62.6,77.4],[65.4,81],[68.6,83.6],[69.8,87]],3.88,.6,[.1,.14]],
  ['row-drain',[[52,91.4],[49.6,91],[47.4,90.9],[46,90.8]],3.12,.8,[-.08,.02]],['row-out',[[40,94.4],[39.3,95.8],[39.4,98.6],[38.4,101.4]],2.78,.7,[-.03,.16]],
  ['yard-out',[[69.5,90.6],[67.8,93.6],[67.4,97],[66.9,100]],2.62,.75,[-.03,.2]]];
for(const [id,line,level,half,flow] of cuts){const l=curve(line,.4),xs=l.map(p=>p[0]),ys=l.map(p=>p[1]),x0=Math.min(...xs)-2.4,x1=Math.max(...xs)+2.4,y0=Math.min(...ys)-2.4,y1=Math.max(...ys)+2.4;
  k.pond(id,{shape:[{line:line.slice(1).map(([x,y])=>[x,y,round(half+.35)])}],level,depth:.33,shore:.6,flow});
  k.touch((x,y,z)=>{if(x<x0||x>x1||y<y0||y>y1||z>level+1.8)return z;const d=Math.min(...l.map(p=>Math.hypot(p[0]-x,p[1]-y))),run=half+1.05;return d<run?Math.min(z,lerp(level-.33,Math.max(level+.2,z),smooth(d,half,run))):z;});}
k.touch((x,y,z)=>{const [u,v]=pool(x,y),a=Math.max(Math.abs(u)-PW,Math.abs(v)-PH),isle=Math.hypot(u+1.6,v);if(isle<2)return Math.max(z,POND-.3);return a<0?Math.min(z,TOP-1):a<1.6&&z<POND-.05&&!(Math.hypot(x-28.6,y-73.4)<2.4||Math.hypot(x-42.2,y-64.6)<2.2)?POND:z;});

// Two small wet plots under the rock west of the lane, each held by its own bank of earth.
const plots=[[[[4,61.6],[8.4,61],[11.6,61.7],[11.3,63.6],[8,64.4],[4,64.2]],5.72],[[[4,66.4],[8.2,66.8],[11.2,66.2],[11.4,68],[8.4,68.2],[4,68.2]],5.2]];
for(const [i,[poly,floor]] of plots.entries()){k.pond('plot-water-'+i,{shape:[{polygon:poly}],level:floor+.14,depth:.14,shore:.3,flow:[0,0]});
  k.touch((x,y,z)=>{if(x>15||y<59||y>70)return z;const d=polygonDistance(poly,x,y)+(fbm(x*.7,y*.7,2,23)-.5)*.3;if(i&&d>-.1&&y<67)return Math.max(z,floor+.36);return d<-.2?floor:d<1.2?floor+.36*smooth(d,-.2,.15):d<2.4?lerp(floor+.36,z,smooth(d,1.2,2.4)):z;});}
// A dry gully comes down the north-west corner; above it the ground was made level for two graves.
const gully=curve([[17,1],[13,4.4],[6.4,6.4],[3.4,11],[2.4,17],[-1,25]],.5);
k.touch((x,y,z)=>{if(x>21||y>30)return z;const d=Math.min(...gully.map(p=>Math.hypot(p[0]-x,p[1]-y)))+(fbm(x*.35,y*.35,3,41)-.5)*1.6;return z-2.3*(1-smooth(d,.5,3.6));});
// What was dug out of the ditch lies along its far side.
k.touch((x,y,z)=>y<107.6||x<62?z:z+(.5+1.5*fbm(x*.11,2,3,57))*smooth(x,62,68)*(1-smooth(Math.abs(y-111.2+(fbm(x*.09,5,2,3)-.5)*3),.6,2.4)));
// Hollows of the yards where the rain has stayed: [x,y,level,reach,longer,yaw].
for(const [i,[px,py,level,reach,long,yaw]] of [[70.4,75.8,FRONT-.07,1.1,1.7,.7],[86.6,69.4,WORK-.07,1.15,1.7,-.4],[60.4,53.6,INNER-.07,1.4,1.35,.4]].entries()){const c=Math.cos(yaw)*reach*(long-1),s=Math.sin(yaw)*reach*(long-1);
  k.pond('rain-'+i,{shape:[{line:[[px-c,py-s,reach],[px+c,py+s,reach*.7]]}],level,depth:.16,shore:.5,flow:[0,0]});
  k.touch((x,y,z)=>{const u=clamp(((x-px+c)*c*2+(y-py+s)*s*2)/(4*(c*c+s*s))),d=Math.hypot(x-px+c-2*c*u,y-py+s-2*s*u)-reach*(1-.3*u)+(fbm(x*.6,y*.6,2,29)-.5)*.5;return d<0?level-.16:d<3?Math.min(z,level+.07):z;});}

const rocky=(x,y)=>Math.max(k.bare(x,y),whale(x,y)>.22?1:0);
k.paint((x,y,q,m)=>{const n=fbm(x*.3,y*.3,2,9)-.5,deepcut=polygonDistance(down[0][1],x,y)<1.6||polygonDistance(down[1][1],x,y)<1.8;
  if(q.wet<.5&&y>14&&y<62&&x>42&&x<51)return 'rock-wet';if(deepcut)return q.slope>32?'rock':'path';
  if(q.slope<15&&hewn(x,y)>.4&&q.way>.8&&fbm(x*.35,y*.35,2,61)>.46)return 'grass';if(polygonDistance(brow,x,y)<.6&&fbm(x*.3,y*.3,2,63)<.56)return 'rock';
  if(rocky(x,y)>.42+n*.5||q.slope>44)return 'rock';if(q.wet<.3)return m;
  if(q.way>.4||q.slope>26)return q.core<q.half*.8+n?'dirt':m==='path'?'dirt':m;
  const tended=x>50&&y>14&&y<37&&x<73?.2:y<30?.5:.62;return fbm(x*.13,y*.13,3,31)+n*.25>tended?'grass':'dirt';});

// ---- hands of men ----
const P=(id,asset,[x,y],o={})=>k.prop(id,asset,[x,y],{pad:false,...o});
/** Stone facing along the edge of a level, west to east, the high side on the left. */
const bank=(id,line,top,tall,gaps=[])=>k.lay(()=>{let n=0;for(let i=1;i<line.length;i++){const [ax,ay]=line[i-1],[bx,by]=line[i],L=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/L,uy=(by-ay)/L;
  let at=0;const runs=[];for(const [m,w] of gaps.map(([x,y,w])=>[(x-ax)*ux+(y-ay)*uy,w,Math.abs((y-ay)*ux-(x-ax)*uy)]).filter(g=>g[2]<1.2&&g[0]>-g[1]&&g[0]<L+g[1]).sort((a,b)=>a[0]-b[0])){if(m-w>at)runs.push([at,m-w]);at=Math.max(at,m+w);}if(at<L)runs.push([at,L]);
  for(const [from,to] of runs){const many=Math.max(1,Math.round((to-from)/4)),each=(to-from)/many;if(each<.7)continue;
  for(let q=0;q<many;q++,n++){const m=from+(q+.5)*each,x=ax+ux*m-uy*.5,y=ay+uy*m+ux*.5;
    k.prop(`${id}-${n}`,`land-field-bank${tall<2?'-low':''}${n%2?'-b':''}`,[x,y],{yaw:round(-Math.atan2(uy,ux)*deg),axes:[round(each/4+.02),1,1],pad:false,airborne:true,floor:true,z:round(top-tall+.01),part:'bank'});}}}});
for(const [i,[x,y,yaw,top,tall]] of flights.entries()){const [a,b]=out(yaw),t=run(tall)/2;k.lay(()=>k.prop('steps-'+i,'land-field-steps'+(tall<2?'-low':''),[x+a*t,y+b*t],{yaw,pad:false,airborne:true,floor:true,z:round(top-tall-.05),part:'bank'}));}
bank('sarang-bank',[[21.8,61.8],[28.4,62.1],[42,57.5]],SARANG,1.2,[[29.8,62.2,1.5]]);bank('sarang-side',[[42.1,57.4],[43.2,51]],SARANG,1.2,[[42,54.2,1.5]]);
bank('inner-bank',[[52.4,60.5],[61.8,62.1],[72,59.9],[78,57.1]],INNER,2.4,[[61.8,62.2,1.5]]);
bank('foot-bank',[[75.75,43.2],[76.5,46.6],[82,47.2]],FOOT,1.2,[]);
bank('flower-a',[[52.6,38.1],[57,38.7],[66,38.1],[73.4,39.7]],8,1.2,[[68.6,38.75,1.5]]);bank('flower-b',[[52.4,33.7],[58,35.1],[66,34.5],[71.6,34.7]],GARDEN,1.2,[[68,34.9,1.5]]);

bank('plot-a',[[100.3,57.35],[104.9,57.2],[106.1,55.7],[105.7,53]],5.9,1.2);bank('plot-b',[[100.2,50.8],[104,50.6],[105,49.4],[105.2,47.2]],7.1,1.2);bank('plot-c',[[98.4,44.4],[103,44.9],[105.6,44.2],[107.2,42.4]],8.3,1.2);
// The gate, turned to the road that comes from the west, and the rows that hold it.
P('gate','act3-tall-gate',[57.2,88.2],{yaw:-14});P('row-w','act3-row-rooms-dark',[46.7,85.4],{yaw:166});P('porter','act3-watch-room-dark',[63.3,86.4],{yaw:172});
wallrun(k,'west',[[37.9,82.9],[31.4,81.9],[25.2,78.2],[21.7,71.6],[20.4,63.4],[19.6,55.6],[20.4,48],[23.4,41.6]],{kind:'long',gaps:[[27,79.6,2.8],[20,59.6,3]]});
wallrun(k,'south',[[70,89.8],[74.8,89.3],[81,87.6]],{kind:'long'});
P('row-e','act3-row-rooms-cold',[89.8,79.8],{yaw:-141.6});
wallrun(k,'east',[[96,73.6],[98.3,70],[98.7,68.4]],{kind:'yard'});wallrun(k,'east-c',[[99.2,62.8],[99.8,57]],{kind:'yard'});wallrun(k,'east-b',[[99.8,56.8],[99.3,52.8],[98.6,49.2]],{kind:'yard'});wallrun(k,'east-d',[[96.4,44.4],[95.7,40.6],[95.4,34.6],[95.2,28.6]],{kind:'yard'});
P('lane-door','act3-tall-gate',[98.7,65.8],{yaw:92});
k.lay(()=>P('west-breach','act3-yard-wall-fallen',[20,57.6],{yaw:87,airborne:true,z:round(k.ground(20,59.6)-.1),floor:true,part:'wall'}));
// Walls between the yards. No door looks at another.
wallrun(k,'mid',[[49.6,82.4],[50.4,75.4],[49.6,69.6],[51,64.6],[51.5,62.2]],{gaps:[[50,67.6,4.2]]});
wallrun({lay:k.lay,prop:k.prop,ground:()=>INNER+.06},'inner',[[52.5,60.95],[61.8,62.5],[72.1,60.3],[77.7,57.6]],{gaps:[[61.8,62.4,4.6]],part:'bank'});wallrun(k,'inner-e',[[78,56.6],[78,50.6]],{});
wallrun(k,'water',[[52,58.6],[51.9,53],[52.2,45.4],[53.6,39.4]],{gaps:[[52,49.2,2.2]]});
P('inner-gate','act3-tall-gate',[61.9,60.55],{yaw:-3});
wallrun(k,'work',[[80.4,59.4],[80.2,63.6],[81.4,72.4],[84.2,80]],{kind:'low',gaps:[[80.2,65.6,5],[83.4,77.6,3.4]]});
// Two lengths of wall stand over running water: the stream goes in under one and out under the other.
const over=(id,asset,at,yaw,z)=>k.lay(()=>k.prop(id,asset,at,{yaw,pad:false,airborne:true,floor:true,z,part:'wall'}));
over('water-in','act3-yard-wall-b',[49.8,13.8],-1,12.05);over('water-in-b','act3-yard-wall-b',[46.8,13.9],4,12.05);wallrun(k,'garden-w',[[45.3,14],[42.7,15.7],[41.4,18]],{kind:'low'});
over('water-out','act3-yard-wall',[27.7,79.7],-31,4.75);over('ditch-in','act3-yard-wall',[50.1,74],88,FRONT+.1);over('ditch-out','act3-yard-wall-worn',[69,88.2],-24,FRONT-.1);
// Whoever stands at the gate sees a wall before the inner stair, not the women's yard.
wallrun(k,'screen',[[63.4,70.6],[69.2,68.7]],{});
wallrun(k,'garden',[[51.4,13.8],[60,13.3],[66,13.6],[74,13.4]],{kind:'low',gaps:[[58.2,13.4,3]]});
wallrun(k,'shrine-w',[[74.4,14.4],[73.8,20],[74.8,27]],{gaps:[[74.2,23.5,3]]});wallrun(k,'shrine-n',[[75.6,14],[84,12],[93.6,13.8],[96.6,17.4]],{});wallrun(k,'shrine-e',[[96.6,23.2],[94.8,26.2]],{});
// 사랑채 over the pond, 안채 and its two wings, 별채 in the garden, the store, the shrine.
P('sarang','act3-airing-hall',[33.6,53.8],{yaw:18});P('anchae','act3-tile-house-b-dark',[60.4,43.4],{yaw:-9});P('wing-w','act3-tile-house-dark',[55.4,51.6],{yaw:83});P('wing-e','act3-tile-house-cold',[73.4,49],{yaw:-66});
P('byeol','act3-fallen-house',[66.6,20.6],{yaw:-24});P('store','act3-storehouse',[91.8,55],{yaw:-14});P('shed','act3-slate-shed',[75.4,83.8],{yaw:190});
P('shrine','act3-shrine-hall',[83,17.4],{yaw:-7});P('shrine-lamp','act2-lantern-post',[78.2,23.2]);P('shrine-lamp-b','act2-lantern-post',[88.2,22.4]);P('shrine-pine','act2-cloud-pine',[91.6,17.4],{yaw:40});
k.lay(()=>{k.work('flight',[82.4,30.5],SHRINE-3.66,{stone:['act3-flight']},{yaw:-3,floor:true,part:'bank'});for(const [i,[x,y,yaw]] of [[76.2,27.9,2],[88.6,27.2,-7],[93.6,26.5,-7]].entries())k.work('shrine-bank-'+i,[x,y+.3],SHRINE-3.6,{stone:['act3-revet']},{yaw,floor:true,part:'bank'});
  k.work('under-flight',[30.4,40.3],SARANG-1.86,{stone:['act3-flight-low']},{yaw:180,floor:true,part:'under'});k.work('under-flight-b',[30.4,32.7],2.44,{stone:['act3-flight-low']},{yaw:180,floor:true,part:'under'});
  for(const [i,[u,v,yaw]] of [[-2.9,-3.4,0],[2.9,-3.4,0],[-2.9,3.4,180],[2.9,3.4,180],[-5.4,0,90],[5.4,0,-90]].entries())k.work('kerb-'+i,pondAt(u,v),POND-1.9,{stone:['act3-revet-low']},{yaw:yaw+PY,floor:true,part:'kerb'});});
P('under-arch','act2-stone-gate',[30.4,22],{yaw:0,scale:.62});
P('rock-hall','act2-pavilion',[38.2,32],{yaw:-28,scale:.8});

// ---- outside the walls: the people the house lived on ----
// The old tree at the fork, with the ground under it trodden round.
k.shelf('tree-round',[32,91,3.6],{r:3.6,exact:true,lip:1.4});P('old-tree','act2-thick-tree',[32.4,90.2],{yaw:30});P('tree-cairn','act2-cairn',[29.6,89.4]);
k.shelf('yard-a',[10.8,88.2,3.7],{half:[3,4.6],exact:true,lip:1.2}).shelf('yard-b',[10.4,74.4,4.7],{half:[2.8,3.8],exact:true,lip:1.2}).shelf('yard-c',[8.8,58.2,6.4],{half:[3.2,2.7],exact:true,lip:1.2});
P('west-a','act3-straw-house',[10.2,88.6],{yaw:78});P('west-b','act3-straw-house-b',[9.8,74.7],{yaw:104});P('west-c','act2-house-b-cold',[8.4,58.2],{yaw:10});P('west-c-stook','land-field-stook',[14.70,58.80],{scale:.85});
wallrun(k,'mud-a',[[8.4,82.6],[13.4,82],[13.6,79.6]],{kind:'mud'});wallrun(k,'mud-b',[[13.4,71],[12.9,70],[8.4,69.9]],{kind:'mud'});
k.prop('west-jars','act2-jars',[20.3,91.9],{yaw:70});P('west-rick','land-wood-rick',[11.4,78.4],{yaw:12});P('west-tree','land-winter-persimmon',[18.6,79.4]);P('west-line','land-wash-line',[14.9,86.2],{yaw:84});P('west-lamp','act3-paper-lamp',[15.55,67.53]);k.prop('rock-buddha','act2-small-buddhas',[8.6,33.4],{face:[20,60]});
// Along the front, backs to the wall of the great house.
k.shelf('front-a',[76.4,93,3.1],{half:[4.6,2.8],exact:true,lip:1.4}).shelf('front-b',[90.6,90.8,3.1],{half:[3.4,2.8],exact:true,lip:1.4});
P('front-a','act3-straw-house',[76.4,93],{yaw:7});P('front-b','act3-straw-house-b',[91.4,90.6],{yaw:-24});P('front-shed','act3-lean-to',[64.2,91.2],{yaw:-10});P('front-rack','act2-drying-rack',[95.6,88.4],{yaw:24});P('front-tree','land-winter-persimmon',[84.4,92.6]);P('front-cart','act3-load-cart',[63.2,95],{yaw:-62});P('front-step','act4-step-a',[52.7,91.4],{airborne:true,z:3.9,scale:.8});P('gate-lamp','act3-paper-lamp',[60.6,83.4]);P('front-lamp','act3-paper-lamp',[51.6,93.4]);P('front-rick','land-wood-rick',[82.2,90.6],{yaw:-10});
k.prop('willow','act2-willow-old',[39.4,108],{yaw:50});
wallrun(k,'plot-dyke-e',[[85.8,99.9],[89.6,99.5],[93,100],[94.6,101.4]],{kind:'dyke'});wallrun(k,'plot-dyke',[[47.4,101.4],[56,100.6],[65.6,101.6]],{kind:'dyke'});
k.sow('stubble',[[47.6,98.8],[64.6,98.9],[64.6,101],[56,100.1],[47.4,100.9]],[[41.4,99],[45,98.6],[45.2,102],[41.2,102.2]]).sow('rice',[[100.8,56.4],[103,56.5],[105.2,55.2],[104.6,52.6],[100.8,52.2]]).sow('stubble',[[100.6,49.8],[102.6,50],[104.4,48.8],[105,46.8],[100.6,46.3]]).sow('rice',[[99.8,43.6],[103,43.9],[104.2,43.4],[104.2,41.6],[99,40.8]]).sow('sasa',[[16,13],[27,12.8],[33,10.6],[24,10]],[[60,9.6],[72,9.8],[72,8],[60,7.6]]).sow('rice',[[101,81.8],[103,82],[102.6,87],[100.8,86.6]]).sow('rice',[[86.4,100.6],[90.4,100],[91.6,101.8],[88,102.8]]).sow('rice',[[18.6,88.4],[20.8,87.8],[20.6,83.4],[19,83.2]]).sow('rice',[[8.2,61.5],[11.4,62],[11.2,63.3],[9.6,63.9]]).sow('stubble',[[6,61.6],[8,61.6],[9,64],[6,64.2]],[[8.6,67],[11,66.7],[11,67.6],[8.6,67.7]]).sow('reed',[[66.4,106],[70.2,105.8],[71,107.6],[67.6,108]],[[85,108.3],[89.4,108.2],[92.6,106.2],[93,107.4],[88.6,109.6],[85.6,109.2]],[[96.6,100.6],[98.4,100.4],[98,101.2]],[[75.8,103],[78.6,103.8],[80.8,105],[79,105.2],[76.2,104.2]]).sow('sasa',[[17.6,71],[19.8,71],[18.8,63],[17.4,63.6]]).sow('buckwheat',[[73.2,100],[75.8,99.6],[76.6,101.2],[74.6,101.6]],[[81,101.8],[82.4,100.4],[85.2,101],[84.6,103],[82.6,103.2]],[[78.6,100.2],[79.6,99.9],[79.8,100.8]]);
// East of the small door: the well row, where the house's own people lived.
k.shelf('yard-d',[114.4,58.4,4.6],{half:[2.8,3.2],exact:true,lip:1.2}).shelf('yard-e',[114.6,77.4,3.7],{half:[5.4,5.6],exact:true,lip:1.2});
P('east-a','act2-house-b-cold',[114.8,58.4],{yaw:-74});P('east-b','act3-bent-house-dark',[114.6,77.2],{yaw:-34});P('east-well','act2-well',[103.8,61.4]);P('east-trough','land-trough',[101.6,61.2],{yaw:70});P('east-line','land-wash-line',[112.4,68.2],{yaw:64});P('east-jars','act2-jars',[112,55],{yaw:-60});P('east-lamp','act3-paper-lamp',[106.2,60.6]);P('plot-stook','land-field-stook',[104.8,42.4]);P('plot-jar','cave-jar',[103.2,46.8],{scale:.9});P('plot-tree','act2-maple',[100.6,47.4],{scale:1.1});P('east-tree','act3-maple-red',[103.4,70.4]);P('east-shed','act3-slate-shed',[99.6,85.4],{yaw:38});k.prop('east-persimmon','land-winter-persimmon',[106.8,84.4]);
wallrun(k,'mud-f',[[121.6,82.9],[119.8,85.8],[116.6,87.6]],{kind:'mud'});k.sow('stubble',[[114.6,83.4],[117.4,82.4],[117.6,85],[114.8,86]]);P('plot-jars','act2-jars',[115.4,84.6],{yaw:-60});P('plot-rick','land-wood-rick',[120.4,79.4],{yaw:80});wallrun(k,'mud-e',[[111.4,61.8],[111.8,64.6],[117,65.6]],{kind:'mud'});
P('tree-stone','rock_large',[27.8,92.8]);P('rock-pine','pine_b',[110.4,56.6],{yaw:70});P('start-post','act3-sotdae-a',[35.4,99.8],{yaw:20});P('start-post-b','act3-sotdae-small',[36.3,100.4],{yaw:50});P('start-lamp','act3-paper-lamp',[35.45,95.29]);P('goods-lane','act3-goods-b',[104,68.4],{yaw:30});P('grave-a','act3-mound-low',[8,11.8]);P('grave-b','act3-mound-low',[11.2,11.4],{scale:.86});P('grave-table','act3-tomb-table',[8.2,14],{scale:.7});
P('quarry-man','act3-stone-man',[117.4,9.6],{yaw:-14});k.lay(()=>{for(const [id,asset,x,y,scale,yaw,sink] of [['corner-rock','rock_large',72.7,40.2,.7,120,.3],['corner-rock-b','rock_large',79.6,58.3,1.25,10,.5],['joint-rock','rock_large',96.9,45.7,1.5,75,.9],['dyke-end','rock_large',86.6,101.2,.8,50,.35],['dyke-end-b','rock_large',96.2,102.3,.7,110,.35],['plot-end-a','rock_large',105.8,53.1,.62,20,.35],['plot-end-b','rock_large',105.3,47.2,.55,100,.3],['plot-end-c','rock_large',107.3,42.2,.55,60,.3],['quarry-pine','pine_b',122.8,7.8,1.1,40,.3],['quarry-rock','rock_large',123.4,11.6,1.2,15,.5],['ledge-pine','act2-cliff-pine-b',112,22.4,1.2,80,.15],['front-maple','act3-maple-red',40.2,89.9,.95,160,.15],['brow-pine','act2-cliff-pine-a',100.3,27.2,1.5,200,.05],['grave-pine','pine_a',13.8,9.2,1.1,0,.2],['grave-pine-b','pine_b',5.2,9.4,1,90,.3],['quarry-stele','act3-stele-scratched',114.4,8.8,1,12,.15],['quarry-block','act2-pond-stone-a',120.2,10.8,1,30,.2]])P(id,asset,[x,y],{scale,yaw,airborne:true,floor:true,z:round(k.ground(x,y)-sink),...(/rock|plot-end/.test(id)?{part:'bank'}:{})});});P('brow-seat','act2-pond-stone-c',[101.4,24.4],{yaw:60});k.prop('brow-stone','act2-cairn',[104.2,23.8]);

// The house had a town because it had rice to give away. The front street faces its gate with inns and grain shops;
// round the side walls are the cooks, the grooms and the washerwomen, and on the hill behind, those who cut its wood.
const {town,climb,lamps,plank}=street(k);
town('q-frontn-a','act3-low-shop',[11.35,94.61,3.07],face(12));town('q-frontn-c','act3-two-round',[24.3,94.0,2.94],face(-6));
town('q-frontn-e','act3-low-row',[34.70,93.20,3.15],face(15));
town('q-fronts-a','act3-three-loft',[12.6,101.95,3.06],face(-168));
town('q-fronts-b','act3-two-front',[19.15,101.18,2.52],face(177));town('q-fronts-c','act3-inn',[26.79,101.63,3.01],face(178));
town('q-fronts-f','act3-two-front',[75.2,101.5,2.80],face(179));town('q-fronts-g','act3-low-store',[82.0,101.5,2.95],face(176));
town('q-wlw-b','act3-two-board',[12.33,65.65,5.59],face(106));town('q-wlw-c','act3-low-hut',[12.64,57.90,6.22],face(72));
town('q-wle-b','act3-low-store',[19.97,86.87,3.67],face(-101));town('q-wle-c','act3-low-hut',[18.30,77.33,4.35],face(-82));
town('q-wle-f','act3-low-hut',[17.19,51.16,7.29],face(-57));town('q-wnw-b','act3-low-row',[9.99,24.34,11.26],face(83));town('q-wnw-c','act3-two-straw',[12.28,18.03,11.37],face(53));
town('q-wne-b','act3-two-straw',[15.16,31.78,11.44],face(-104));town('q-wne-d','act3-low-hut',[16.07,23.46,11.22],face(-116));town('q-elw-a','act3-two-round',[97.91,91.58,3.03],face(37));
town('q-elw-c','act3-two-round',[101.55,79.75,3.13],face(79));town('q-elw-d','act3-low-hut',[103.18,75.45,3.23],face(63));town('q-ele-a','act3-two-front',[101.2,97.0,3.03],face(-142));
town('q-ele-b','act3-three-corner',[106.51,92.28,3.08],face(-126));town('q-ele-c','act3-low-hut',[107.11,82.24,3.10],face(-81));
town('q-elne-b','act3-low-hut',[115.91,36.82,10.93],face(-87));
town('q-rear-d','act3-low-row',[57.81,8.52,12.04],face(-5));town('q-rear-f','act3-low-hut',[77.94,7.62,12.81],face(19));
town('q-rear-g','act3-low-straw',[97.32,9.38,13.43],face(-36));
climb('q-fronts-c');plank('q-fronts-c-wharf',[20.75,104.2,3.02],90);plank('q-fronts-c-ledge',[22.05,102.5,2.97],90);plank('q-fronts-c-alley',[22.05,100.5,2.88],90);plank('q-fronts-c-turn',[21.9,103.55,3.06]);climb('q-wlw-b');climb('q-ele-b');
lamps('lights-front',[50.6,93.6],[52,100.2],6.4);
// ---- inside ----
P('isle-pine','act2-cliff-pine-b',pondAt(-1.6,0),{scale:1.25,yaw:120});P('pond-maple','act3-maple-red',[24.2,65],{yaw:40});P('pond-lamp','act2-lantern-post',[42.6,74.6]);P('pond-lily','act2-lilies',pondAt(2.6,1.2),{airborne:true,z:TOP+.02});P('pond-lily-b','act2-lilies',pondAt(3.4,-1.4),{airborne:true,z:TOP+.02,yaw:80,scale:.7});P('pond-seat','act2-pond-stone-a',[31.4,77.6],{yaw:24});
P('baduk','act2-baduk',[38.8,55.8]);P('sarang-pine','pine_b',[24,57.4],{scale:.8});P('lamp-under','act3-paper-lamp',[25.4,44]);P('bar-under','act3-barricade',[35.8,46.4],{yaw:20});P('armour','act3-fallen-armour',[25,67.6],{yaw:50});
P('well','act2-well',[67.6,73.6]);P('yard-tree','act2-willow-old',[74,77.4],{scale:.7,yaw:30});P('lamp-yard','act3-paper-lamp',[54.2,64.6]);P('jars-hm','cave-jar',[70.6,64]);P('jars-hm-b','cave-jar',[71.6,64.6],{scale:.8});P('stable-trough','land-trough',[77.4,80.4],{yaw:100});P('goods-hm','act3-goods-a',[54.4,82.2],{yaw:-20});
P('hearth-jars','act2-jars',[74.2,55.2],{yaw:-60});P('jang-a','act2-jars',[56,37.3],{yaw:4,scale:.8});P('jang-b','cave-jar',[59.4,37.5]);P('chimney','land-chimney',[62.6,37.4]);P('steps-aster','act2-asters',[65.6,37.2]);P('inner-persimmon','land-winter-persimmon',[68.4,45.8]);P('inner-line','land-wash-line',[66.4,57.4],{yaw:-14});P('inner-jar','cave-jar',[59.4,50.4]);P('inner-stand','act2-drying-rack',[71.4,55.6],{yaw:20});
P('stable-straw','land-field-stook',[72,81],{scale:1.2});P('stable-straw-b','land-field-stook',[73.2,80.6]);P('hm-rick','land-wood-rick',[51.8,79.4],{yaw:84});P('hm-line','act2-drying-rack',[75.4,64.2],{yaw:-30});P('hm-pine','act2-cliff-pine-a',[53.4,77.6],{scale:1.5,yaw:60});
P('work-goods','act3-goods-a',[94.6,59.8],{yaw:14});P('work-goods-b','act3-goods-b',[91.6,59.4],{yaw:-20});P('work-rick','land-wood-rick',[96.6,60.8],{yaw:88});P('work-lean','act3-lean-to',[82,61.6],{yaw:88});P('stook-d','land-field-stook',[92.4,73.6]);P('work-spears','act3-spear-rack',[93.6,68.8],{yaw:-60});
P('foot-post','act3-tomb-post',[78.4,34.2]);P('hm-tub','land-trough',[69.8,71.2],{yaw:-30});P('hm-stool','act2-pond-stone-c',[66,75.6],{yaw:50});P('hm-aster','act2-asters',[72.6,67.4]);P('hives','land-hives',[69.6,18.6],{yaw:-30});P('hm-wood','land-wood-rick',[67.4,63.8],{yaw:-6});P('foot-goods','act3-goods-b',[86.4,42.4],{yaw:50});P('foot-trough','land-trough',[84.6,44.6],{yaw:20});
P('garden-rock','act2-pond-stone-b',[55.2,18.9],{yaw:20});P('garden-rock-b','act2-pond-stone-b',[51.2,27.6],{yaw:120,scale:.9});P('garden-rock-c','rock_large',[52.8,24.4]);P('garden-iris-b','act2-irises',[54.2,23.8]);P('garden-aster','act2-asters',[61.6,20.2]);P('garden-aster-b','act2-asters',[57.2,18.4]);P('garden-jars','act2-jars',[70,28.6],{yaw:-80,scale:.9});
P('sarang-rock','act2-pond-stone-b',[41.2,48.4],{yaw:60});P('sarang-iris','act2-asters',[40.6,50.4]);P('pond-iris','act2-irises',[41,76]);P('pond-iris-b','act2-irises',[27.4,69.6]);P('pond-seat-b','act2-pond-stone-c',[43.6,77.8],{yaw:-30});
P('tag','act3-tag-rack',[84.4,57.6],{yaw:12});P('mill','land-millstone',[87.6,73],{yaw:12});P('work-cart','act3-load-cart',[84.2,69.4],{yaw:-80});P('stook','land-field-stook',[82.6,79]);P('stook-b','land-field-stook',[84,78.6],{scale:.85});P('bar-lane','act3-barricade',[94.8,62.6],{yaw:-70});P('armour-b','act3-fallen-armour',[89.8,62],{yaw:-30});P('lamp-lane','act3-paper-lamp',[96,68.4]);
P('foot-pine','act2-cloud-pine',[90.4,43.6],{yaw:200,scale:.9});P('foot-stele','act3-stele',[86.8,34.6],{yaw:-10});P('foot-maple','land-winter-persimmon',[79.6,44.6]);P('chest','act3-desk',[83.3,22.2],{yaw:-7});
P('plum','act3-plum-tree',[53,17.8]);P('garden-bowls','act3-soban',[55.2,23]);P('garden-stone','bedrock-slab',[54.8,25.2],{yaw:20});P('garden-lamp','act2-lantern-post',[64,31.6]);P('garden-iris','act2-irises',[52,30.4]);
P('stream-maple','act3-maple-red',[54.6,31]);
const flag=(id,x,y,yaw,z)=>k.lay(()=>k.prop('flags-'+id,'act3-paving',[x,y],{yaw,pad:false,airborne:true,z:z+.02}));
flag('a',58,84.6,-14,FRONT);flag('f',82.3,25.2,-5,SHRINE);
// Stepping stones, one long stride apart, bending as people walk: gate to inner gate, inner yard, the two banks of the stream, up to the shrine, to the small door.
const treads=(id,line,z,gap=2.25)=>k.lay(()=>{const l=curve(line,.2);let m=0,next=.4,n=0;for(let i=1;i<l.length;i++){m+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);if(m<next)continue;next+=gap;const h=form.hash(n,3,form.seedOf(id)),[x,y]=l[i];
  k.prop(`${id}-${n}`,n%2?'act4-step-a':'act4-step-b',[round(x+(h-.5)*.35),round(y+(form.hash(n,5,form.seedOf(id))-.5)*.35)],{yaw:round(h*360),scale:round(.55+.25*form.hash(n,7,9)),pad:false,airborne:true,z:round((z??k.ground(x,y))+.02)});n++;}});
treads('tread-front',[[58.6,82.4],[58,78.6]],FRONT);treads('tread-front-b',[[61.2,69.6],[61.6,68.8],[61.8,67.8]],FRONT);treads('tread-mid',[[57.6,71.8],[54.2,70.8],[50.4,67.8]],FRONT+.02);treads('tread-inner',[[61.8,58.4],[60.2,54.6],[61.4,50.6],[60.4,47.4]],INNER);
treads('tread-inner-b',[[64,54],[69.8,51.8]],INNER);treads('tread-foot',[[77.4,41.4],[80.4,40.6],[82.2,37.6],[82.4,34.6]],FOOT);treads('tread-pond',[[38.6,79],[36.6,76.4]],POND);treads('tread-sarang',[[33.4,59],[30,60.6]],SARANG);treads('tread-lane',[[83.6,65.4],[88,66.6],[93,65.6],[96.4,65.8]],WORK);treads('tread-garden',[[68.4,33],[66,28.8],[62.8,25.6]],GARDEN);

// What grows. Bamboo closes the back of the house; pine stands on the rock.
const grove=(x,y)=>Math.max(1-smooth(Math.hypot((x-24)/11,(y-10.6)/3.4),.8,1.15),1-smooth(Math.hypot((x-67)/11,(y-6.4)/3),.8,1.15),1-smooth(Math.hypot((x-41)/2.2,(y-19.6)/4),.8,1.2),1-smooth(Math.hypot((x-1)/2,(y-15)/7),.8,1.2),1-smooth(Math.hypot((x-90)/8,(y-5)/3),.8,1.2));
k.scatter({id:'bamboo',of:{'act4-bamboo-a':30,'act4-bamboo-b':40,'act4-bamboo-c':30},step:2.3,scale:[.75,1.1],slope:[0,46],way:[1.1,60],limit:46,veil:false,density:(x,y)=>grove(x,y)*.95});
k.scatter({id:'pine',of:{pine_a:40,pine_b:30,'act1-oak-a':10,'act1-oak-b':10,'act1-hornbeam-b':10},step:3.6,scale:[.8,1.25],slope:[0,46],way:[1.6,60],limit:44,density:(x,y)=>x<16&&y<24||x>113&&y<20||polygonDistance(brow,x,y)<4||polygonDistance(gone,x,y)<0?0:x>98&&y>8&&y<52?.7:x<22&&y>12&&y<52?.62:y<6?.8:0});
for(const [i,[x,y,tx,ty,s]] of [[20.6,13.6,21.6,16,1],[24.8,13.4,25.2,15.6,1.1],[28.6,12.9,28.8,15.4,1],[33,11.6,33.8,13.6,1.05],[37.6,10.2,38.2,12.4,.95]].entries())P('bow-'+i,i%3===1?'act4-bamboo-bow-b':'act4-bamboo-bow-a',[x,y],{face:[tx,ty],scale:s});
P('rift-gods','act2-small-buddhas-rough',[76,4.8],{face:[76,12]});P('rift-bowl','act2-offerings',[76,6.2],{yaw:20,scale:.8});
k.brush({density:1,way:[.3,22],where:(x,y)=>y<94||y>99});
const edge=(x,y)=>Math.min(...levels.map(l=>Math.abs(polygonDistance(l[1],x,y))));
k.scatter({id:'weed',of:{'mountain-grass':46,fern:26,shrub:28},step:1.4,scale:[.7,1.25],way:[-20,.2],slope:[0,30],wet:[.4,99],veil:false,limit:330,density:(x,y)=>(1-smooth(edge(x,y),.7,2.6))*.5+smooth(fbm(x*.16,y*.16,3,83),.58,.72)*.3});
k.bank({density:1,limit:60});
// A brow of rock hangs over the pass. Somebody sat under it with a small table and watched the house.
k.shelter('brow-roof',{line:[[110.8,19.4],[111.2,22.8],[113.8,25.6]],out:3,back:3,clear:3.1,rise:.6,thick:1.7,rough:.25,floor:()=>14.6});P('nook-table','act3-soban',[109.7,23.4],{yaw:30});P('nook-lamp','act3-paper-lamp',[109.9,25.1],{yaw:90});
k.corestones('hill-stones',{rows:[[3.2,12.4,.9],[2.4,16,1.2,{long:1.4,yaw:80}],[4.6,8.6,.8],[1.2,20,.7],[7.4,6.2,.7],[2.8,14.2,.5],[113,7.4,1.4,{long:1.5,yaw:20}],[9.6,29.6,1.7,{long:1.5,yaw:30,split:.12}],[102,31.4,1.9,{long:1.2,yaw:70}],[116,32,2.4,{long:1.4,yaw:10,split:.16}],[97.4,38,1.3],[19.4,41.6,1.6,{yaw:40}],[42.6,20.6,1.4,{long:1.5}],[17.6,72.6,1.1,{on:-.4}],[112.2,83.4,1.2,{split:.14}]],box:[8,8,118,50],where:(x,y)=>k.bare(x,y)>.05&&k.bare(x,y)<.4&&levels.every(l=>polygonDistance(l[1],x,y)>2.5)?.6:0,count:9,size:[.5,1.2],pile:0});
for(const [i,[kind,x,y,yaw]] of [['c',-16,30,90],['a',-15,62,90],['b',-16,94,95],['d',145,30,268],['b',144,60,86],['c',145,96,90]].entries())k.work('city-'+i,[x,y],i<3?[9,5,2.8][i]:[11,4,2.6][i-3],{far:['act3-quarter-'+kind]},{yaw,part:'city'});

k.anchors({start:[30,98],pond:[45.4,67.6],well:[66,71.6],inner:[62,51],'under-gate':[30.4,43.8],'under-exit':[30.4,27.6],'lane-gate':[91,66],'lane-exit':[108,66],shrine:[82.4,25.4],crest:[82.4,24],garden:[57,24.8],out:'under-exit',exit:'under-exit',
  'rock-back':[10.4,37],brow:[106.6,26],'shrine-rear':[95.4,21,SHRINE],
  'trace-marks':[63.6,47.8],'trace-tags':[84.6,60],'trace-desk':[38.4,57.2],'trace-plum':[56.8,23.8],'trace-rift':[76,8.4],'trace-pavilion':[41.2,34.2],'trace-hives':[70.4,23.4]});
k.actor('gate-ghost',[60.6,80],{kind:'ghost',level:15,role:'A1',look:[57,96]}).actor('gate-human',[55.6,71],{kind:'human',level:15,role:'A1',look:[57,96]}).actor('gate-lantern',[66,76.6],{kind:'lantern',level:15,role:'A1',look:[57,92]}).actor('gate-cart',[71,71],{kind:'minecart',level:15,role:'A1',look:[57,82]});
k.actor('pond-guard',[47.6,69.8],{kind:'sealGuard',level:15,role:'A2',look:[52,67]}).actor('pond-guard-b',[47.6,63.4],{kind:'sealGuard',level:15,role:'A2',look:[52,67]}).actor('pond-archer',[27.4,65],{kind:'sealArcher',level:15,role:'A2',look:[52,72]});
k.actor('inner-shade',[60.4,53.6],{kind:'shade',level:15,role:'B1',look:[61,62]}).actor('inner-ghost',[66,50.6],{kind:'ghost',level:15,role:'B1',look:[61,62]}).actor('inner-human',[66,56.4],{kind:'human',level:15,role:'B1',look:[61,62]});
k.actor('under-drowned',[29,29.4],{kind:'drowned',level:15,role:'B2',look:[30,50]}).actor('under-drowned-b',[32,36.2],{kind:'drowned',level:15,role:'B2',look:[30,50]}).actor('under-ghost',[25.6,47.4],{kind:'ghost',level:15,role:'B2',look:[36,60]});
k.actor('lane-guard',[90.6,63.8],{kind:'sealGuard',level:15,role:'B3',look:[70,66]}).actor('lane-guard-b',[90,69],{kind:'sealGuard',level:15,role:'B3',look:[70,66]}).actor('lane-archer',[84.8,71.6],{kind:'sealArcher',level:15,role:'B3',look:[70,68]});
k.actor('shrine-mourner',[82.4,22.6],{kind:'mourner',level:15,role:'C1',look:[82,40]}).actor('shrine-lantern',[79.4,25.2],{kind:'stoneLantern',level:15,role:'C1',look:[82,40]});
k.spawn('from-below/0',[29.2,26.4],{kind:'drowned',level:15,role:'S1'}).spawn('from-below/1',[32,29],{kind:'drowned',level:15,role:'S1'}).spawn('from-below/2',[29.4,36],{kind:'ghost',level:15,role:'S1'});
k.spawn('from-lane/0',[106,64.6],{kind:'sealGuard',level:15,role:'S2'}).spawn('from-lane/1',[109,67.4],{kind:'human',level:15,role:'S2'}).spawn('from-lane/2',[107.6,69.6],{kind:'sealArcher',level:15,role:'S2'});
k.rest([126,77,3],{name:'빈 저택의 바깥 행랑',size:7});
k.walk('start','well','pond','under-gate','under-exit').walk('well','inner','shrine','crest').walk('well','lane-gate','lane-exit').walk('inner','garden','shrine').walk('start','rock-back','garden').walk('lane-exit','brow','shrine-rear').walk('lane-exit','start');
await k.build();
