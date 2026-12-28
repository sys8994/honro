// 39장 · 돌아오는 물. A ship that was coming home hangs over the reef in its own net, between three rocks.
// The sea comes back in two steps. What holds the ship can be cut from anywhere a shot will reach.
//
// Two capes, and between them the beds of one hill the sea has taken down. They all lean the same way: a long back
// going up from the north, then a broken edge to the south, row behind row, out into the water as fins. Only one bed
// is hard enough to stand over every tide, and the way goes along it. Along the joints the swell has opened slots,
// and runs in them as in a pipe. Behind each edge, for a few steps, there is no wind at all.
import {chapter,form} from '../act2-kit/kit.mjs';
import {blockOf,skin} from '../act2-kit/cliff.mjs';
import {stacks} from '../landform/landform.mjs';
import {clefts} from '../landform/relief.mjs';
import {wallrun} from '../landform/town.mjs';
const {smooth,lerp,clamp,fbm,ridged,hash,curve,nearest}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:39,title:'돌아오는 물',size:[172,140],play:[8,20,164,130],campaign:{behaviors:{
  'net-ghost':keep('cradle',17),'reef-crab':wait(13),'reef-crab-b':wait(13),'reef-drowned':wait(14),'spine-shade':wait(13),'spine-lamp':wait(17),'east-shade':wait(13),'east-lamp':wait(17),'north-crab':wait(11),'north-drowned':wait(11),'shoal-ghost':wait(10)}}});
const S=[79,58],UP=6.4,DOWN=1.15; // the ship: where it hangs, where it comes to rest

k.sea({levels:{low:0,rising:1.7,full:2.9},open:[-120,150]});
k.mass([[0,0,14],[14,0,16],[34,0,4],[60,0,-7],[110,0,-7],[150,0,6],[172,0,16],[0,30,24],[10,30,23],[0,46,24],[14,46,19],[30,30,14],[34,22,6],[46,24,0],[52,40,-2],[86,44,-2],[122,34,-1],[140,30,12],[152,30,17],[172,30,21],[164,42,15],[172,46,16],[0,76,18],[8,78,15],[34,78,3],[60,74,1],[100,74,1],[130,75,2],[163,78,10],[172,72,14],[0,98,12],[8,96,8],[18,104,2],[14,116,-2],[44,112,-3],[90,108,-3],[130,104,-3],[158,94,5],[172,96,11],[172,112,4],[0,140,-6],[50,140,-9],[120,140,-9],[172,140,-7]]);
k.grain({relief:1.1,swell:.8,rib:1.1,bed:.9});

// ---- the beds ------------------------------------------------------------------------------------------------
const spine=curve([[28,68.4],[35,71.6],[42,75],[50,77],[58,76],[66,73.4],[79,72.4],[92,73.4],[101,75.8],[110,76],[119,73],[128,67.6],[138,62]],1);
// Each row: metres south of the spine, height of its broken edge, how deep the trough behind it lies, from and to (east).
const south=[[3.4,4.1,.2,30,140],[9.6,2.7,-.45,50,134],[15.4,2.2,-.7,46,132],[22.6,2.6,-.9,48,130],[28.4,2,-1.7,56,122],[35.4,1.7,-2.6,54,132],[44,1.3,-3.4,64,124]];
const north=[[-8.6,2.6,.2,40,134],[-15,2.5,-.5,42,130],[-21.6,2.9,-.6,46,122],[-28.4,2.4,-1,52,118],[-37,2.8,-2.6,54,114]];
const rows=[...north.toReversed(),...south];
const HARD=north.length;
const beds=(x,y)=>{
  const n=nearest(spine,x,y),far=-n.side*n.d,u=x+(fbm(x*.05,y*.05,2,3)-.5)*3; // south of the spine is plus
  const s=far+(fbm(x*.075,y*.075,3,39)-.5)*3.6*smooth(Math.abs(far),2,9);
  // Cross joints part a row into blocks; each has slid a little and broken at its own height, and some have gone.
  const edge=i=>{const [at,top,,a,b]=rows[i],long=5.4+3*hash(i,1,39),q=Math.floor(u/long+hash(i,2,39)),r=n=>hash(q,i*7+n,39);
    const gone=i!==HARD&&r(4)>.80,end=smooth(u,a-1,a+4)*(1-smooth(u,b-4,b+1));return {at:at+(i===HARD?0:(r(5)-.5)*2.6),top:(gone?.25:lerp(.62,1.12,r(6)))*top*end-2.6*(1-end)};};
  let i=rows.findIndex((_,i)=>edge(i).at>=s);if(i<0)i=rows.length;
  const up=i<rows.length?edge(i):{at:s+9,top:-3.4},back=i?edge(i-1):{at:s-9,top:-2.4},low=i<rows.length?rows[i][2]:-3.4,t=clamp((s-back.at)/Math.max(1,up.at-back.at));
  const lie=low+(fbm(x*.09+7,y*.09,2,41)-.45)*2.2,rise=lerp(lie,Math.max(up.top,lie),t**1.15);
  return lerp(Math.max(back.top,rise),rise,smooth(s-back.at,0,.95));
};
// Noses and coves of the two capes; no shore here is a line for more than a few steps.
k.form((x,y,z,c)=>{const cape=Math.max(1-smooth(x,38,50),smooth(x,118,130)),off=cape*smooth(c.way,2.5,14),e=smooth(z,-5,0)*(1-.55*smooth(z,9,16));return z+off*e*((ridged(x*.043+(fbm(x*.06,y*.06,2,4)-.5)*1.4,y*.043,2,19)-.55)*13+(ridged(x*.115,y*.115,2,23)-.55)*5);});
k.form((x,y,z)=>{
  const w=(fbm(x*.08,y*.08,3,39)-.5)*9,ring=Math.hypot((x-83)/50,(y-71)/36)*30+w,inner=1-smooth(ring,28,33);
  const land=z,reef=inner>0?beds(x,y):-3;
  return lerp(land,z>3.4?Math.max(land,reef):reef,inner);
});
// 몽돌: the shingle stands as each storm has left it, one bank over another, and behind the highest is still water that comes in through the stones.
const crest=curve([[17,94],[22,94.6],[27,96.8],[33,97.6],[39.4,96.4],[44.6,92.4]].map(p=>[...p,0]),1);
{let m=0;crest.forEach((p,i)=>{if(i)m+=Math.hypot(p[0]-crest[i-1][0],p[1]-crest[i-1][1]);p[3]=m;});}
const along=m=>{const i=Math.max(1,crest.findIndex(p=>p[3]>=m)),a=crest[i-1],b=crest[i],l=b[3]-a[3]||1,t=(m-a[3])/l,dx=(b[0]-a[0])/l,dy=(b[1]-a[1])/l;return [a[0]+dx*l*t,a[1]+dy*l*t,-dy,dx];}; // place, and the way to the sea
k.form((x,y,z)=>{const n=nearest(crest,x,y),e=-n.side*n.d,end=smooth(Math.min(n.m,n.total-n.m),-.5,3);if(n.d>13||e<-9)return z;
  const w=end;if(e<0){const pool=1-smooth(Math.hypot((x-33.6)/5.2,(y-91)/3)+(fbm(x*.3,y*.3,2,5)-.5)*.4,.55,1.15);const h=3.5-1.5*smooth(-e,.8,3.4);return lerp(z,lerp(Math.min(Math.max(z,h),z>3.6?z:h),-.28,pool),w*(1-smooth(-e,5,9)));}
  const u=e/3.1+(fbm(x*.16,y*.16,2,8)-.5)*.8,f=u-Math.floor(u),h=3.6-e*.36+(smooth(f,0,.62)*(1-smooth(f,.70,1))-.4)*.34;return lerp(z,Math.max(z>4?z:-2.8,h),w*(1-smooth(e,9,13)));});
// Fins farther out: what is left of the outermost rows.
const fins=[[60,112,5,1.3,2.6],[71,116.6,3.4,1,1.7],[92,111,6,1.4,2.4],[108,109,4,1.2,3.1],[117,115,5,1.1,2],[84,122,3,1,1.4],[60,33,4.4,1.3,3.2],[69,29,3.2,1.1,2.2],[95,30,4,1.3,3.4],[104,34,3.4,1.2,2.4]];
k.form((x,y,z)=>{for(const [a,b,long,wide,top] of fins){const c=Math.cos(-.3),s=Math.sin(-.3),u=(x-a)*c+(y-b)*s,v=-(x-a)*s+(y-b)*c+(fbm(x*.3,y*.3,2,7)-.5)*1.2,e=Math.abs(u)/long+(fbm(u*.4,a,2,9)-.5)*.5;
  if(e>1.1||v>wide*1.2||v<-wide*3.4)continue;const face=v>0?1-smooth(v,wide*.3,wide):1-smooth(-v,.4,wide*3.4);z=Math.max(z,lerp(-3,top*(.75+.5*fbm(x*.25,y*.25,2,b)),face*(1-smooth(e,.7,1.05))));}return z;});

// ---- the slots ------------------------------------------------------------------------------------------------
// [x,y,half width,floor]. The swell comes up them from the open sea; each ends against something.
const guts=[
  [[58,116,5,-3.2],[54.4,106,3.2,-2.4],[51.6,97,1.9,-1.6],[48,88.6,1.7,-1.5],[44.2,81,1.6,-1.4],[42.6,75,1.55,-1.4],[41.6,68,1.8,-1.3],[40,61.6,1.4,-1]],
  [[84,116,5,-3.2],[80,105,3,-2.4],[77.6,98,1.7,-1.4],[76.2,90,1.4,-1.1],[76,83,1.5,-1.2],[77,78.4,1.9,-1.3]],
  [[104,115,5,-3.2],[101.6,104,3,-2.4],[99.8,96,1.6,-1.5],[98.6,88,1.4,-1.3],[97.6,81,1.7,-1.4],[97.2,78.2,1.2,-1.2]],
  [[126,115,5,-3.2],[122.6,104,3,-2.4],[120.4,95,1.7,-1.5],[121,86,1.5,-1.3],[123.6,79.4,1.8,-1.3],[126.4,75,1.1,-1]],
  [[68,30,4,-3.2],[66.4,38,2.4,-2.2],[64,45,1.7,-1.4],[63,52,1.9,-1.2],[65,57,2.2,-.9]],
  [[92,30,4,-3.2],[92.6,38,2.2,-2.2],[95,46,1.7,-1.4],[96,54,2,-1.2],[94,61,2,-.9]]].map(r=>curve(r,1));
const slot=(x,y)=>{let e=Infinity,row;for(const g of guts){const q=nearest(g,x,y),d=q.d-q.row[2]*(.25+1.5*fbm(q.m*.23,g.length,2,5));if(d<e){e=d;row=q.row;}}return [e+(fbm(x*.42,y*.42,2,13)-.5)*1.5,row];};
k.touch((x,y,z,q)=>{const [e,row]=slot(x,y);if(e>1)return z;const t=(1-smooth(e,-.1,.9))*smooth(q.way,.15,1.2);return lerp(z,Math.min(z,row[3]+(fbm(x*.3,y*.3,2,15)-.5)*.6),t);});

// Smaller joints, open a hand or a stride, cross everything the sea reaches.
k.form(clefts({yaw:71,gap:6.4,half:.75,deep:2,cross:.35,seed:39,floor:-1,keep:.5,where:(x,y,z)=>x>42&&x<132&&z<3.2&&z>-.6&&Math.hypot((x-S[0])/17,(y-S[1])/8)>1?1:0}));

// ---- what one walks on ---------------------------------------------------------------------------------------
k.shelf('cave',[19,68,6.4],{shape:[{line:[[16.4,67.6,3.4],[19.8,68.4,3.2]]},{line:[[17.4,62.4,2.6],[19.8,62.4,2.6]]}],lip:2.2}).shelf('look',[31,70,5.8],{shape:[{line:[[29,69.2,2.7],[32.4,70.6,3]]}],lip:1.8});
k.trail('mouth',[[21,68.4,6.4],[29,69.2,5.8]],{half:1.8,shoulder:1.6});
// Always dry: the hard bed, from one shore to the other. Where the first slot has gone through it, a lintel is left.
k.shelf('gate-w',[39,73.4,4.6],{r:1.3,lip:1.4}).shelf('gate-e',[47,76.2,4.6],{r:1.5,lip:1.4});
k.trail('spine-0',[[32.6,70.6,5.8],[36,72.2,5.1],[39,73.4,4.6]],{half:1.8,shoulder:1.2});
k.gallery('gate-back',{shape:[{line:[[38.6,73.2,1.8],[42.6,75,1.5],[46.8,76.1,1.8]]}],z:4.6,thick:.6,arch:{from:[40.2,74],to:[45.2,75.8],deep:4.4}});
k.trail('spine-w',[[47,76.2,4.6],[50,77,4.1],[54,76.8,3.6],[58,76,3.6],[65,73.6,3.7]],{half:2.1,shoulder:1.3}).shelf('cradle',[79,69.4,3.7],{shape:[{line:[[67,71.4,3.4],[73,70,4.1],[80,70.4,4.4],[86,69.8,4],[91,70.8,3.5]]}],lip:1.7});
k.shelf('berth',[79,65,3.7],{shape:[{line:[[74,64.4,3.3],[84,64.4,3.3]]}],lip:.8});
k.trail('spine-e',[[92,72,3.7],[97,74.6,3.6],[101,75.6,3.6],[110,76,3.7],[119,73,4.6],[127,68,6],[134,64,7]],{half:1.9,shoulder:1.3}).shelf('safe',[141,62,7.2],{shape:[{line:[[136,64,3.8],[147,60,4.6]]}],lip:2.4});
// Two arms go to the feet of the great rocks; a third lies lower, and is only there while the water is out.
k.trail('arm-w',[[60,74,3.6],[56,68,3.5],[54.6,62,3.5]],{half:1.4,shoulder:1.2}).shelf('foot-w',[54.6,58.4,3.5],{r:3.6,lip:1.8});
k.trail('arm-e',[[97,73,3.6],[102,67,3.5],[104,62,3.5]],{half:1.4,shoulder:1.2}).shelf('foot-e',[104.4,58.6,3.5],{r:3.6,lip:1.8});
k.trail('low-w',[[52,75,3.6],[47.6,70,2.2],[45.4,62,1.2],[45.6,54.6,.9],[48,47.8,.6],[53.4,44.6,.4],[59,43.2,.2],[64,43.2,-.1],[70,42,1.3]],{half:1.4,shoulder:1.8}).shelf('foot-n',[78,41.6,1.6],{shape:[{line:[[74,42,3],[83,41.6,2.8]]}],lip:1.8});
k.trail('low-e',[[84,42.4,1.4],[91,43.4,.4],[96,45.6,-.1],[102,48,.5],[109,48.6,.7],[114.6,53,1],[115,61,1.8],[113,68,2.8],[110,74,3.7]],{half:1.4,shoulder:1.8});
k.trail('ford',[[90,75.6,3.6],[91.4,82,1.6],[90,88,1.1],[88.6,92,1.9]],{half:1.3,shoulder:1.6}).shelf('shoal',[88,95,2.1],{shape:[{line:[[84,95.2,2.4],[91.4,94.4,2.8]]}],lip:2.2});
// The rib: a seam of harder stone that crosses the beds and goes out through all of them. One can walk to its end.
k.trail('rib',[[60.6,77.4,3.6],[62.4,82,3.7],[64.6,87.4,3.5],[66.4,92,3.5],[68.4,97.6,3.6],[70.4,102.4,3.7]],{half:1.05,shoulder:.8}).shelf('rib-end',[71.4,105,3.8],{r:2.8,lip:1.2});
// Under it, from beach to beach, while the sea is out: over the slots on what has jammed in them.
k.trail('under-w',[[47,99.6,1.2],[51.8,97.4,.2],[56.6,94.6,.6],[61,93.6,1.9],[66,92,3.5],[70.4,93.4,2.2],[74,95,.8],[78,95.6,.2],[82.4,95.2,1.9]],{half:1.1,shoulder:1.4});
k.trail('under-e',[[92,95.4,1.9],[96,96.4,.8],[100,96.2,.1],[105,94,.6],[111,91,.5],[116,90.8,.6],[120.6,91.4,.1],[126,90,.7],[132,87.4,1.4],[139,84.6,3.2]],{half:1.2,shoulder:1.6});
// Off the road. West: the brow over the basin, the seat of those who watched, and down the seaward side to the old weir.
k.trail('brow-way',[[22,64,6.4],[23.4,57,8.2],[27.6,49.6,10.2],[33,42.6,12]],{half:1.2,shoulder:1.4}).shelf('brow',[38,38,12.4],{shape:[{line:[[35.6,39,2.4],[40,37,2.8]]}],lip:2.2});
k.trail('seat-way',[[35,37.4,12.6],[30.6,33.6,14.8],[25.6,31.6,17],[21,30.6,18.6]],{half:1.1,shoulder:1.4}).shelf('seat',[17,31,19],{shape:[{line:[[14.6,31.4,3.8],[19,30.6,3.6]]}],lip:2.4});
k.trail('weir-stair',[[40.4,35,12.2],[43.4,31,10.2],[47.6,28.6,8],[51.8,31,5.8],[52.6,36,3.7],[52.4,40.6,2],[52.8,44.6,.5]],{half:1.05,shoulder:1.3});
// South of the cave: where boats were drawn up, and the shingle under it.
k.trail('slip-way',[[21,71.6,6.3],[19.8,76.6,5.1],[20.2,81.6,4.8],[22.4,87.6,3.6],[26.4,92.6,3.3],[31.4,95.4,3.5]],{half:1.2,shoulder:1.6}).shelf('slip',[17,81.4,4.8],{shape:[{line:[[14,81.6,4.4],[17.4,81.6,4]]}],lip:2});
k.trail('bar-way',[[29.4,72.6,5.7],[27.4,78,4.5],[28,84,2.8],[30,89.6,2.2],[32.6,95.4,3.5],[35.6,100.4,1.3]],{half:1.05,shoulder:1.2}).shelf('bar',[39,103,1.2],{shape:[{line:[[36,101.6,2.8],[45,104.4,3]]}],lip:3});
// East: the hold under the refuge, the houses above it, the signal, and down the far side to the hole in the cape.
k.trail('hold-way',[[133.4,66,7],[131,71,5.6],[133.4,77,4.2],[139,81.4,3.4]],{half:1.2,shoulder:1.4}).shelf('hold',[144,83.4,3.4],{shape:[{line:[[140.4,82.6,2.1],[145,82.2,2.3],[149,83,2]]}],lip:2});
k.trail('east-brow-way',[[144,58,7.4],[145.4,50.6,9.4],[142.6,43.6,11.6]],{half:1.2,shoulder:1.4}).shelf('east-brow',[139,39,12.2],{shape:[{line:[[137.4,39.6,2.4],[141,38.4,2.8]]}],lip:2.4});
k.trail('yard-way',[[147,60,7.3],[151.4,60.8,8.5],[154.6,63,9.9],[155.6,65.4,10.8]],{half:1.2,shoulder:1.4}).shelf('yard',[156,70,10.8],{shape:[{line:[[153,69.6,3.8],[160.4,69.4,4.8]]}],lip:2.2}).trail('back-way',[[156.6,74,10.6],[157.4,79,8.8],[156,84,6.8],[152.6,85.4,5],[149,83.6,3.4]],{half:1.05,shoulder:1.4});
k.trail('upper-way',[[145.6,51,9.3],[150.6,50,10.8],[155,52.4,12.3]],{half:1.1,shoulder:1.4}).shelf('upper',[158,52.6,12.4],{shape:[{line:[[154.6,51.6,3.4],[158.6,50.4,5]]}],lip:2.2}).trail('upper-down',[[159,56.4,12.4],[157.4,61,11.8],[155.6,65,10.9]],{half:1.05,shoulder:1.4});
k.trail('hole-way',[[137.4,37,12.1],[134,34.6,10.4],[130,37.4,8.2],[127.2,41.4,6],[122.6,45,3.8],[118,48.6,2],[114.4,51.6,1]],{half:1.05,shoulder:1.4});
k.trail('lee-way',[[121,45.8,3.2],[121.4,40.6,1.8],[123.4,35,1],[125.4,30,.8],[129.4,25.6,1.2]],{half:1.1,shoulder:1.6}).shelf('lee',[134,23.8,1.6],{shape:[{line:[[132.6,23.6,2.6],[137,23,3]]}],lip:2});

// The hole the ship was dragged out of.
k.touch((x,y,z,q)=>{if(q.way<.8)return z;const d=Math.hypot((x-S[0])/14.4,(y-S[1])/6.2)+(fbm(x*.2,y*.2,2,8)-.5)*.3,t=1-smooth(d,.72,1.04);return t>0?lerp(z,Math.min(z,.72),t):z;});
// Even the hard bed lies tipped: it is crossed in treads a hand high, each broken along the same line.
k.touch((x,y,z,q)=>{if(x<46||x>126||z<1.4||z>5.4||q.way>.8)return z;let m=1;for(const p of k.plan.pads)m=Math.min(m,smooth(Math.hypot(x-p.at[0],y-p.at[1])-p.r,.6,2));if(!m)return z;
  const v=(x*.045-y*.105+(fbm(x*.13,y*.13,3,61)-.5)*1.5)/.36,f=v-Math.floor(v);return z+m*.36*.85*(smooth(f,.62,.98)-f+.3);});
// 돌개구멍: pots the swell has turned in the shelf with one stone each. The great one breathes: it is open to the slot below.
const pots=[[56.8,87.4,2.1,-1.4],[60.2,88.6,.8,.1],[108.4,85.6,1.7,-.3],[111.4,86.6,1,-.2],[106.2,87.8,.8,0],[113.4,84.4,.7,.1],[70.6,84.4,1.1,-.2],[86,85.4,1.5,-.3],[83.6,87,.8,0],[104.6,52.6,1.4,-.3],[59,49.6,2.8,-.3],[128.6,83.8,1.3,-.2]];
k.touch((x,y,z,q)=>{for(const [a,b,r,f] of pots){const e=Math.hypot(x-a,y-b)-r+(fbm(x*.6,y*.6,2,a|0)-.5)*.5;if(e<1&&q.way>.2)z=lerp(z,Math.min(z,f),1-smooth(e,-.25,.7));}return z;});
// Clear of the spine nothing dry stands alone that a tide could leave somebody on.
k.erode({where:(x,y)=>Math.max(1-smooth(x,34,42),smooth(x,126,134))*smooth(nearest(crest,x,y).d,9,14)*smooth(y,8,16)*(1-smooth(y,104,112)),deep:4.4,force:1.15,least:5,spread:.8,beds:{thick:2.4,hard:.12,soft:1,dip:[.05,-.03],fold:2.6}});
for(const [id,at,half,z,lean,yaw] of [['stack-w',[52.6,50.6],[4,3.4,13],9,.05,20],['stack-w2',[41.4,49.6],[2,2.2,8],3,-.05,70],['stack-e',[107.4,50.4],[4.2,3.6,14],10,-.05,-30],['stack-e2',[112.6,49],[2,2.2,8],4,.06,10],['stack-n',[79,34.4],[4.6,3.4,15],10,.02,50],['stack-n2',[86.6,33.4],[2.4,2.2,9],4,-.06,100]])k.crag(id,at,half,{kind:'spire',z,lean,yaw,...(half[0]<3&&{step:.9})});
// The cape grows old towards the north: a wall, a hole through it, a pair, one alone.
k.arch('cape-hole',{line:[[131,30.4,9.8,1.8],[125,30.6,9.4,2],[118.6,29.6,8.8,2.8]],floor:.6,opening:5.8,from:.16,to:.74,rough:1});
k.cliffs('slate',{levels:[4.6,9.6,15],bed:1.05,joint:3.2,bold:1.5,crown:1.2,talus:.8,notch:[2.8,4.2,.8],needles:[{at:[113,26.4],r:3,top:9.4,long:1.5,yaw:-20},{at:[108.4,24.4],r:1.9,top:6.6,long:1.4,yaw:-20},{at:[97,21],r:2.4,top:8,long:1.3,yaw:30},{at:[24,122],r:3.4,top:8,long:1.4,yaw:20},{at:[33,126],r:2,top:4.4,long:1.4},{at:[80,115.6],r:2.6,top:6.4,long:1.6,yaw:-18},{at:[133,106],r:3,top:5.6,long:1.7,yaw:-20},{at:[140,112],r:1.8,top:3.4,long:1.5}],where:(x,y)=>x<40||x>122});
k.shelter('hold-brow',{line:[[136.8,79.4],[143.4,78.2],[150.4,79.2]],out:3.5,back:3,clear:3.3,rise:1.2,thick:2.2,floor:()=>3.4});
k.reefs('reef',{strike:-14,gap:3.4,size:[.16,.7],sweep:.5,keep:.85,where:(x,y,z)=>z<2.6&&z>-1.2?.6:0});
// What has broken off the hard bed and lies on it, to stand behind; and what fills the foot of each edge.
const lie=[[50.4,73.4,1.2],[55.4,79.6,1.1],[56.6,80.6,.7],[63,70.6,1],[66,76.2,.8],[94.6,76.6,1],[95.6,77.4,.6],[105.4,73.2,1.1],[106.6,72.4,.6],[113.6,78.6,1.3],[115,73.2,.9],[122.8,69,1.2],[124.2,68.4,.7],[44.6,66,1.3],[43.8,64.6,.8],[60.4,41,1.1],[90.4,40.6,1],[98.6,43.2,1.1],[118.4,56.6,1.2],[119,58,.8],[59.6,84.4,1],[71.4,75.9,1.3],[73,76.4,.8],[84.4,75.6,1.4],[86.2,76,.8],[66.8,66.6,1.2],[91.4,66,1.2],[141.6,86.4,1.2],[143,87,.7],[147.6,86.4,1.4],[113,46.4,1],[107,46,1.2],[126.6,33.6,1],[122,37,.9],[43.6,58.4,1],[47.6,64.6,1.1],[48.4,65.8,.7],[61,95.8,.9],[73.4,97.4,1],[94,98.4,1.1],[108.4,92.8,1],[118.4,88.6,1.1],[129.6,86.6,1.2],[23.6,60.6,1.1],[36.4,44.6,1],[131.4,73.4,1.2],[134.6,79.4,.9],[73.6,103,.8],[125,43.6,1],[120,51,1.3],[129,28.4,.9]];
k.rock((h,c)=>{const parts=lie.filter(([x,y,r])=>c.clear(x,y,r*.75)).map(([x,y,r],i)=>blockOf(x,y,h(x,y),r,3900+i,{tall:1.05}));return parts.length?[skin('fallen',parts)]:[];});
// 몽돌. Large at the horns of the bay, a fist or a head in its middle; thick along the top of each bank, few between.
k.rock((h,c)=>{const parts=[];for(let i=0;i<2600&&parts.length<230;i++){const q=n=>hash(i,n,1739),m=q(1)*crest.at(-1)[3],e=-3.4+q(2)*14.4,at=along(m),x=at[0]+at[2]*e,y=at[1]+at[3]*e,z=h(x,y),end=Math.min(m,crest.at(-1)[3]-m);
  if(z<-.5||z>4.2||q(3)>.25+.75*smooth(fbm(x*.34,y*.34,2,17),.42,.62))continue;const r=lerp(.17,.40,q(4)**2)+.42*(1-smooth(end,1,8))*q(5);if(!c.clear(x,y,r+.55)||parts.some(p=>Math.hypot(p.at[0]-x,p.at[1]-y)<(p.at[2]+r)*.9))continue;
  const yaw=q(6)*6.28,flat=.62+.3*q(7),points=[];for(let a=0;a<6;a++){const t=yaw+a*1.0472,k=r*(.86+.28*hash(i*7+a,8,3)),put=(w,up)=>points.push(...[x+Math.cos(t)*k*w,y+Math.sin(t)*k*w*flat,z+up*r].map(v=>Math.round(v*100)));put(.8,-.35);put(1,.22);put(.66,.72);points.push(...[x,y,z+r*.86].map(v=>Math.round(v*100)));points.push(...[x,y,z-r*.35].map(v=>Math.round(v*100)));}
  parts.push({at:[x,y,r],ring:5,count:6,wrap:true,points});}
  return parts.length?[skin('cobble',parts.map(({at,...p})=>p))]:[];});
const reef=(x,y)=>x>37&&x<126-Math.max(0,60-y)*.2&&y>36; // bare to the bone, whatever the season
k.paint((x,y,q,m)=>q.slope>38?'rock':q.z<3?'rock-wet':reef(x,y)&&q.z<5.6?'rock':q.way<1&&q.z<8?'dirt':m);

// The ship, hung and set down. One of the two is there.
const hull=(id,z,is)=>k.work(id,S,z,{hull:['act4-wreck',{flag:'down',is}]},{face:[S[0]-40,S[1]-3],floor:true,part:id,calm:.01});
hull('ship-up',UP,false);hull('ship-down',DOWN,true);
for(const [i,at] of [[54.6,57.4],[104.4,57.6],[78,40.4],[88,94.4]].entries())k.prop('knot-'+(i+1),'act4-net-knot',at,{yaw:i*70});
// The mouth of the cave, the ledge that looks out, the slip below.
k.prop('cave','act4-sea-cave',[18.6,61.4],{face:[19,74],tint:0x8f8d88,pad:false,airborne:true,z:7.3}).prop('mouth-rack','act4-net-rack',[25.4,64.4],{yaw:-20}).prop('mouth-wood','firewood-stack',[13,65],{yaw:60}).prop('mouth-jars','act2-jars',[13.4,69.4],{yaw:70,scale:.9});
k.prop('look-knot','act4-knot-mark',[33.4,73.4],{yaw:20}).prop('look-net','act4-net-heap',[25.4,71.8],{yaw:50}).prop('look-pine','act2-cliff-pine-b',[32.8,67.2],{scale:1.2,face:[60,60]});
k.prop('slip-boat','act4-fisher',[15.8,81.4],{yaw:64}).prop('slip-net','act4-net-heap',[19.4,79],{yaw:12,scale:.8});
k.prop('safe-house','act4-port-ruin',[147.4,56.8],{face:[140,66],pad:4.6}).prop('safe-lamp','act2-sent-lamp',[138.4,60.6]).prop('safe-pine','act2-cloud-pine',[135.4,59.4],{scale:.85}).prop('safe-stele','jangseung-worn',[132.6,60.4],{face:[120,72]}).prop('safe-rack','act4-net-rack',[140.4,58.4],{yaw:8});
k.prop('spill-a','act3-goods-a',[69,74.2],{yaw:30}).prop('spill-b','cargo_basket',[94,69.6]).prop('spill-c','cargo_crate',[95.4,71]).prop('spill-d','act3-goods-b',[62.4,73.4],{yaw:-50}).prop('spill-anchor','act4-anchor',[88.6,73],{yaw:40}).prop('spill-net','act4-net-heap',[74,74],{yaw:-15});
k.prop('brow-cairn','spirit_cairn',[41.4,36]).prop('brow-pine','act2-cliff-pine-a',[34.4,41],{scale:1.2});
// Those who waited sat here in a row, each on the stone they had carried up.
for(const [i,[x,y]] of [[13,30.2],[14.4,29.4],[16,29],[17.6,28.7],[19.2,28.6],[20.6,28.9]].entries())k.lay(k=>k.prop('seat-'+i,'act2-pond-stone-a',[x,y],{yaw:-12+i*9,scale:.62,pad:false,airborne:true,z:Math.max(k.ground(x-.4,y-.3),k.ground(x+.4,y+.3),k.ground(x,y))+.03}));
k.prop('seat-poles','land-three-poles',[11.8,32.6],{yaw:40}).prop('seat-pine','act2-cloud-pine',[23.4,28.6],{scale:.6});
// The hold, the yard above it, the last house.
k.prop('hold-lamp','act2-sent-lamp-out',[147.6,81.2]).prop('hold-jars','act2-jars',[141.4,80.8],{yaw:20,scale:.9}).prop('hold-buddha','act2-small-buddhas-rough',[147.4,83.6],{face:[140,88]}).prop('hold-fire','watch_fire',[144.6,81.4]);
k.prop('yard-house','act4-port-house-dark',[160,67.2],{face:[157.4,76],pad:4.8}).prop('yard-hut','land-straw-hut',[152.6,70],{face:[157,71]}).prop('yard-jars','act2-jars',[157,73.8],{yaw:-30}).prop('yard-tree','land-winter-persimmon',[154.4,73.6],{scale:1.1});
k.prop('upper-ruin','act4-port-house-b-dark',[157.6,48.4],{face:[157,58]}).prop('upper-lamp','act4-sea-lamp',[155.4,53.4]).prop('upper-line','land-wash-line',[161,53.6],{yaw:60});
wallrun(k,'yard-wall',[[149.4,72],[151.6,74.4],[154.6,75.4]],{kind:'dyke'});wallrun(k,'yard-wall-b',[[158.8,75.4],[162,74.6],[165,72.4]],{kind:'dyke'});wallrun(k,'upper-wall',[[151.6,53],[153.8,55.4],[156.6,56]],{kind:'dyke'});
k.prop('bar-boat','act4-fisher',[43.2,104.2],{yaw:74}).prop('bar-shoe','act2-straw-shoe',[38,101.4],{yaw:30}).prop('bar-chest','act2-old-plate',[36.6,104],{yaw:10}).prop('bar-log','deadfall',[27.6,100.6],{yaw:70}).prop('bar-spar','cut-log',[36.6,98.2],{yaw:8}).prop('bar-bones','act4-bones',[24.4,99.4],{yaw:104,scale:.7});
k.prop('shoal-bones','act4-bones',[83,96.4],{yaw:20,scale:.6}).prop('east-brow-signal','act4-signal',[139,36.8],{face:[90,60]}).prop('rib-pole','act3-sotdae-a',[71.8,105.6],{yaw:150,scale:1.5}).prop('rib-cairn','act2-cairn',[73.2,104.4]);
// 돌살: a wall of stones where the ebb left fish behind it. The sea has taken the middle.
k.lay(k=>{for(const [i,[x,y,a,of]] of [[55.6,41.6,-22],[61.2,39.2,-24,'act4-tide-weir-gap'],[69,38.8,14]].entries())k.prop('weir-'+i,of??'act4-tide-weir',[x,y],{yaw:a,pad:false,airborne:true,floor:true,z:Math.max(-.5,Math.min(k.ground(x-2,y),k.ground(x,y),k.ground(x+2,y)))-.1});});
k.prop('weir-spar','cut-log',[54,43],{yaw:58}).prop('weir-basket','cargo_basket',[50,48.6]);
k.prop('lee-boat','boat',[137.4,22.6],{yaw:70}).prop('lee-wood','firewood-stack',[133.4,21.8],{yaw:10}).prop('lee-basket','cargo_basket',[135,21.6]);
k.wall('safe-w',[[137,67.6],[143,67.4],[149,68]],{gaps:[[4,7]]});
k.scatter({id:'cliff-pine',of:{'act2-cliff-pine-a':1,'act2-cliff-pine-b':1},step:6,scale:[.8,1.3],slope:[0,46],way:[1.8,60],limit:34,density:(x,y,a)=>a.z>7?.5:0});
k.scatter({id:'pine',of:{pine_a:1,pine_b:1},step:4,scale:[.8,1.2],slope:[0,46],way:[3,80],limit:70,density:(x,y,a)=>a.z>10&&(x<26||x>148)&&!(x<27&&y>31&&y<44)?.6:0});
k.scatter({id:'wet-stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:4,scale:[.5,1.3],way:[1.6,60],limit:56,density:(x,y,a)=>a.z<3&&a.z>-.3?.4:0});
k.brush({density:.42,where:(x,y)=>!reef(x,y)||k.ground(x,y)>5.6}).brush({id:'tuft',of:{'mountain-grass':1},scale:[.5,.8],limit:26,density:.12,where:(x,y)=>reef(x,y)&&k.ground(x,y)>3.3}).scree({density:.5});

k.anchors({start:[20,68.6],look:[32.6,70.8],west:[52,76.8],cradle:[79,69],bow:[71,69.6],stern:[88,70],'at-1':[55.6,61],'at-2':[103.6,61.4],'at-3':[78,44],'at-4':[88,91.6],east:[118,73.4],safe:[140,62.4],'safe-b':[143.6,60.6],'safe-c':[144,64],'safe-d':[139,65.6],exit:[146,61.4],out:'exit',
  side:[78.6,64.4],'side-b':[80.8,63.8],'side-c':[83,64.4],'side-d':[76,63.8],'ship':[79,58],
  'trace-brow':[38,39.4],'trace-hold':[143.4,82.8],'trace-bar':[37.4,102.6],'trace-shoal':[90.4,95.4],'trace-east':[139.6,40.4],'trace-spill':[69.4,72.6],'trace-house':[143,58.4],
  'trace-rib':[70.4,103.4],'trace-seat':[17,31.4],'trace-weir':[57.4,43.6],'trace-lee':[133.4,24],'trace-yard':[156,70.6]});
const foe=(id,at,kind,level,role,look,o={})=>k.actor(id,at,{kind,level,role,look,...o});
foe('net-ghost',[79,68.6],'netGhost',26,'B1',[40,74],{elite:true});
foe('spine-shade',[52,77.4],'drowned',24,'A1',[36,72]);foe('spine-lamp',[57,75.2],'seaLamp',24,'A1',[36,72]);foe('reef-crab',[47.4,70],'mudCrab',24,'A1',[36,72]);foe('reef-crab-b',[60.6,76],'mudCrab',24,'A1',[36,72]);
foe('north-crab',[74,43],'mudCrab',24,'X1',[60,44]);foe('north-drowned',[83,43],'drowned',24,'X1',[96,46]);foe('shoal-ghost',[86,93.4],'ghost',24,'X2',[90,82]);
foe('east-shade',[106,75.6],'drowned',24,'C1',[90,72]);foe('east-lamp',[112,74.6],'seaLamp',24,'C1',[90,72]);foe('reef-drowned',[101,75.4],'drowned',24,'C1',[90,72]);
k.spawn('wave-a/0',[66,71],{kind:'drowned',level:24,role:'S1'}).spawn('wave-a/1',[49.4,73.4],{kind:'drowned',level:24,role:'S1'}).spawn('wave-a/2',[63.8,75.4],{kind:'mudCrab',level:24,role:'S1'});
k.spawn('wave-b/0',[96,71.6],{kind:'drowned',level:24,role:'S2'}).spawn('wave-b/1',[104,76.8],{kind:'mudCrab',level:24,role:'S2'}).spawn('wave-b/2',[92.4,74],{kind:'seaLamp',level:24,role:'S2'}).spawn('wave-b/3',[100.4,68.6],{kind:'drowned',level:24,role:'S2'});
for(const [id,at] of [['npc-dosik',[76.4,58.6]],['npc-sook',[80.4,58.8]],['npc-man',[83,59.4]],['npc-old',[73.6,58]]])k.actor(id,[...at,UP+2.6],{role:'NPC',look:[78,80]});
k.rest([4,68,7],{name:'굴 앞 바위턱',size:4.6,heading:[40,100]});
k.walk('start','look','west','cradle','east','safe','exit').walk('west','at-1').walk('east','at-2').walk('west','at-3','east').walk('cradle','at-4','trace-shoal').walk('start','trace-brow','trace-seat').walk('start','trace-bar').walk('safe','trace-hold').walk('safe','trace-east').walk('cradle','side','safe').walk('safe','trace-house');
k.walk('west','trace-rib').walk('trace-bar','trace-shoal','trace-hold').walk('trace-brow','trace-weir').walk('trace-east','trace-lee','at-3').walk('exit','trace-yard','trace-hold');
await k.build();
