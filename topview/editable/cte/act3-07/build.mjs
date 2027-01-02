// 27장 · 검은 집하장. A gulf nobody has sounded goes through the middle of the stores.
// South of it the rock is as the water left it: they laid a road over it and no more. North
// of it nothing is as it was: floors, faces, cells, a well, all cut to measure, one over another,
// with one man's window above the lot. Light comes in at one hole at the top, and the
// water that comes in with it goes down past every floor and is not heard to land.
// The roads across were hoisted up when the place was shut, and each still hangs
// by a rope tied to a post: let it down and it lies across.
import {chapter,form} from '../act2-kit/kit.mjs';
import {blockwork} from '../landform/landform.mjs';
import {flowstone,fan} from '../landform/relief.mjs';
import {street,face as toward} from '../landform/street.mjs';
const {smooth,lerp,clamp,fbm,ridged,curve,nearest}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const SOUTH=6,NORTH=6,DOCK=2,MID=11,WIN=9,TOP=16;
const k=chapter({stage:27,title:'검은 집하장',size:[128,120],play:[8,12,120,108],cave:true,campaign:{behaviors:{
  'pillar-archer':keep('pillar',5),'north-guard':keep('north',8),'north-guard-b':keep('north',8),'north-archer':keep('north',11),
  'dock-drowned':wait(13,'hunt','dock'),'dock-drowned-b':wait(13,'hunt','dock'),'dock-ghost':wait(14,'hunt','dock'),'east-ledger':keep('east',10),
  'mid-lantern':keep('mid',10),'mid-mourner':wait(12,'hunt','mid'),'top-guard':keep('top',10),'top-archer':keep('top',12),'top-mourner':wait(12,'hunt','top')}}});

k.cave('depot',{floor:4,wall:36,shape:[{line:[[20,94,12],[56,95,14],[96,90,14]]},{line:[[24,68,16],[58,66,24],[98,70,18]]},{line:[[26,44,14],[60,42,16],[96,42,16]]},{line:[[104,34,9],[110,24,6]]},{line:[[110,58,7],[111,42,8]]}],soft:5,
  roof:{neck:6,hall:15,domes:[[58,66,34,26],[94,42,14,15],[79,46,12,23],[62,54,14,24],[88,57,9,20],[28,62,10,18],[62,26,12,10]],press:[],teeth:34,bare:[[60,89,10],[80,45,12]],pillars:0,skylights:[{at:[84.9,35.8],r:1.7,long:1.5}]}});
k.shelf('south',[46,93,SOUTH],{shape:[{line:[[20,94,7],[46,94,8],[64,92,9]]},{line:[[55.6,83.6,2.6],[62.4,83.6,2.6]]},[29.4,85,4.6]],lip:1.4,exact:true}).shelf('pillar',[58,66,SOUTH],{r:6,lip:.8,exact:true}).shelf('north',[60,43,NORTH],{shape:[{line:[[48,42,6.6],[68,42.8,7]]},{line:[[56,38,5.6],[68,38,5.6]]}],lip:1.4,exact:true});
k.shelf('dock',[98,87,DOCK],{shape:[{line:[[90,87,7],[104,86,7.4]]},{line:[[94,79,2.2],[100,79,2.2]]}],lip:1.6,exact:true}).shelf('east',[98,57,DOCK],{shape:[{line:[[92,56,5.6],[103,56,5.6]]},{line:[[94.4,63.8,2.2],[99.6,63.8,2.2]]}],lip:1.4,exact:true});
k.shelf('mid',[28,40,MID],{shape:[{line:[[24,38,7],[32,41,6.6]]},[26,33.4,4.8]],lip:1.3,exact:true}).shelf('window',[16,64,WIN],{r:4.6,lip:1.2,exact:true}).shelf('top',[92,36,TOP],{shape:[{line:[[84,35,6.4],[99,36,7]]},[81.4,37.4,4.6]],lip:1.3,exact:true}).shelf('out',[110,25,TOP],{shape:[[110,25,4.4],[110.6,20.6,3.2]],lip:1.4,exact:true});
k.trail('to-dock',[[70,92,SOUTH],[78,95,4.6],[86,92,2.8],[92,89,DOCK]],{half:2,shoulder:1.2,paved:true});
k.trail('to-mid',[[45,44,NORTH],[41,47.6,7.4],[36,47,9.4],[33,42,MID]],{half:1.8,shoulder:1.6,paved:true});
k.trail('to-window',[[23,45,MID],[18,51,10.4],[14.6,57,9.6],[15,62,WIN]],{half:1.5,shoulder:1.4});
k.trail('to-top',[[73.4,40.4,NORTH],[77,42.6,7.8],[80,46.2,9.9],[83.6,47.6,10.1],[87.6,47.8,10.1],[93,46.8,12.9],[97,41.6,TOP]],{half:1.8,shoulder:1.4,paved:true});
// The east climb: two flights cut in the rock, a landing between them, and from the landing a sill over the east stores where loads were swung in.
k.trail('east-up',[[107,59,DOCK],[111.4,60.6,2.2],[113.4,59.2,2.3],[113.4,52.6,6],[113.4,49.6,6.1],[113.4,46.4,6.2],[113.4,40.2,9.8],[113.2,37,11.2],[110.6,33.6,13.2],[106.6,33,15.1],[103.4,33.4,TOP]],{half:1.8,shoulder:1.2})
  .trail('sill',[[113,49.6,6.1],[108.6,49.6,6.1],[104.6,49.8,6.1]],{half:1.8,shoulder:.7}).trail('brow',[[92.6,40,TOP],[91.8,43,TOP]],{half:1.5,shoulder:.8}).trail('exit-way',[[101,32,TOP],[106,28.6,TOP],[110,25,TOP]],{half:1.9,shoulder:1.4});

// One man's room, half way up the north face, and the bench by which he walked to it from either end.
const ROOM=13.4;
k.trail('watch-way',[[34.5,37,MID],[40,31.4,11.3],[47,27.2,12.2],[53,25.8,13.1],[57,25.8,ROOM]],{half:1.5,shoulder:.9}).shelf('room',[60,25,ROOM],{shape:[{line:[[56.6,24.2,3.4],[64.4,24.2,3.4]]},[60,22.4,4]],lip:.8,exact:true}).trail('watch-way-b',[[64,25.8,ROOM],[69,26.2,13.8],[74,28.2,14.9],[79,32,TOP]],{half:1.5,shoulder:.9});
// Seven metres under the edge of the north floor: the ledge before the cells. A stair goes down to it from the floor's
// east end, a low way runs on to the east stores, and west it follows the wall of the gulf round to a back stair under the window.
const CELL=-1;
const tier=[[70,52.6,CELL],[62,52.4,CELL],[54,52.4,CELL],[46,52.8,CELL],[38,55.4,-1.2],[31,57.6,-1.2],[25.6,59.4,-.4],[23.4,63,1],[23,68,3.2],[19.4,72.6,5.6],[13.6,72.8,7.6],[11.4,67.6,WIN],[13.6,65,WIN]];
const down=[[71.6,45.6,NORTH],[76.4,48.8,4],[77.4,53,1.7],[74.4,53.6,.2],[70,52.6,CELL]],low=[[77.4,53,1.7],[82,55.6,1.3],[87.4,56.4,1.3],[92,56,DOCK]];
k.trail('tier',tier,{half:1.4,shoulder:.7}).trail('cell-stair',down,{half:1.4,shoulder:.7}).trail('low-way',low,{half:1.5,shoulder:1.2});
// A turn of the pillar, below its top.
const turn=[[62.6,69,SOUTH],[60.6,72.6,4.4],[56.4,73,3],[52.4,70.6,2],[50.8,66.6,2]];
k.trail('turn',turn,{half:1.1,shoulder:.6});
// What the rock kept on the south side: a dry hollow behind the yard where the porters slept.
// The rock between the road and the gulf has split once. Through the split one gets down to a ledge the road does not know of.
const split=[[43.4,92,SOUTH],[44,88.6,5.6],[44.6,85.2,3.5],[43.6,82.2,2.6],[39.8,81,2.4],[36.4,81.2,2.6]];
k.trail('split',split,{half:1.15,shoulder:.7});
k.trail('to-hollow',[[58,97,SOUTH],[59.6,101,6.4],[64,103.6,6.9]],{half:1.3,shoulder:1.4}).shelf('hollow',[66,104,6.9],{shape:[{line:[[64,104,2.6],[69,103.8,2.6]]}],lip:1.2});

// Water. One stream crosses the road on the south side and goes over. The other comes in with the light.
k.beck('road-water',[[33,105,8.2,1.1,1.6],[31.6,102.4,8.2,1.2,1.6],[30.4,99.6,5.78,1.3,1.2],[29.4,93.6,5.78,1.4,1.2],[29.2,87,5.78,1.3,1.2],[29.4,82.6,5.78,1.2,1.2],[29.8,78,-14,1.4,2],[31,73,-14.1,1.4,2]],{depth:.36});
k.bridge('road-slab',[25.4,94.4,SOUTH],[33.4,94.4,SOUTH],{style:'cave-slab',width:2.2});
k.beck('light-water',[[85.4,34.4,15.7,1.9,1.2],[84.7,37.4,15.7,1.2,.8],[83.4,41.6,15.7,.7,.6],[83.6,44.4,9.9,1,.5],[84,46.2,9.9,1.1,.9],[84.6,48.4,9.9,.75,.7],[85,51.8,.95,1.9,1],[84.7,54.4,.95,1.3,1.2],[85.5,56.4,.95,1,1.2],[86,61.6,-14,1.4,2],[85.8,66,-14.1,1.4,2]],{depth:.34});
// By the road the lime has built pans, one spilling into the next, on the way to the stream.
const pans=[[34.8,97.6,1.3,5.84],[38.1,96.9,1.2,5.94],[41.4,96,1.2,6.04]];
for(const [i,[x,y,r,z]] of pans.entries())k.pond('pan-'+i,{shape:[[x,y,r],[x+(i-1)*.6,y+.4,r*.8]],level:z,depth:.3,shore:.5});
k.pond('drip-pool',{shape:[[13.8,97.8,2]],level:5.86,depth:.34,shore:1.4});
// The low yard went under. The road goes on down into it.
k.pond('drowned-yard',{shape:[{polygon:[[104.6,90.6],[106.4,86],[110,83.4],[113.4,85.4],[114.4,91.6],[112,96.8],[106,97.6],[102.8,94.6]]}],level:1.62,depth:.95,shore:3.6,flow:[-.02,.02]});

// The gulf. It has no floor that a lamp has ever found.
const run=[[33,67,8],[44,68,10.6],[58,67.6,13.9],[74,67.4,11.6],[97,71.6,5.3],[112,71,5]],keepers=[[curve(tier,.6),1.5],[curve(down,.6),1.5],[curve(low,.6),1.7],[curve(turn,.6),1.2],[curve(split,.6),1.6]];
// On the north side the edge is cut square, bay by bay; on the south it is as the water left it.
const cutSide=(x,y)=>y<62&&x>43&&x<92,deep=(x,y)=>{let d=1e9;const px=x;if(cutSide(x,y))x=Math.floor(x/4.8)*4.8+2.4;for(let i=0;i<run.length-1;i++){const [ax,ay,ar]=run[i],[bx,by,br]=run[i+1],dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));d=Math.min(d,Math.hypot(x-ax-dx*t,y-ay-dy*t)-(ar+(br-ar)*t));}
  d+=(fbm(x*.16,y*.16,3,271)-.5)*3.4*smooth(y,58,72)*smooth(Math.abs(x-58),6,11)*smooth(Math.abs(x-97),3,8);
  x=px;d=Math.max(d,6.4-Math.hypot(x-58,y-66));for(const [line,w] of keepers)d=Math.max(d,w-nearest(line,x,y).d);return d;};
k.touch((x,y,z)=>{const d=deep(x,y);if(d>=0)return z;const s=-d;return Math.min(z,cutSide(x,y)?s<.9?lerp(z,-6,s/.9):s<2.6?-6:s<3.4?lerp(-6,-12,(s-2.6)/.8):s<5?-12:lerp(-12,-24,clamp((s-5)/.8)):z-(z+24)*smooth(s,0,2.6));});

// Where a stream goes over, the ground beside it goes over as it did before.
const stairLine=curve(down,.5),lowLine=curve(low,.5),upway=curve([[73.4,40.4,NORTH],[77,42.6,7.8],[80,46.2,9.9],[83.6,47.6,10.1],[87.6,47.8,10.1]],.5);
k.touch((x,y,z,{wet})=>{
  if(x>70&&x<79&&y>47&&y<54.6){const s=nearest(stairLine,x,y);if(s.d<2.2&&z>s.row[2]+.1)return lerp(s.row[2],Math.min(z,6),smooth(s.d,1.5,2.4));}
  if(x>86.8&&x<93&&y>53&&y<59){const s=nearest(lowLine,x,y);if(s.d<2.6)return lerp(Math.max(s.row[2],1.3),z,smooth(s.d,1.5,2.6));}
  if(wet<1.6||x<70||x>83)return z;const q=nearest(upway,x,y),t=q.row[2];
  if(y>40.2&&y<47.4&&x<80.8){const up=(x-q.row[0])-(y-q.row[1])>0;return up?lerp(t,Math.min(Math.max(z,t),16),smooth(q.d,1.7,3.4)):q.d<1.7?t:lerp(t,Math.min(z,y<44.4?NORTH:9),smooth(q.d,1.7,2.6));}
  if(y>=47.4&&y<50.8&&x>78.2&&z>8)return lerp(t,5,smooth(q.d,1.7,4));return z;});

// The cells: square, dry, a pier of rock left between each two; over them the edge of the floor is a slab, and one of them goes back to the foot of the well.
const splitLine=curve(split,.5);
const cells=[[46.6,50.6,41.8],[51.9,54.9,47.4],[61.2,64.4,47.4],[65.6,69.4,46.9]],well=[46.6,50.6,41.8,45.4];
const inCell=(x,y)=>cells.reduce((n,[a,b,back])=>Math.max(n,Math.min(x-a,b-x,y-back,52-y)),-9);
k.touch((x,y,z)=>{const c=inCell(x,y);if(c>-.4)return Math.min(z,lerp(5.1,CELL,smooth(c,-.4,.25)));
  return x>45&&x<71&&y>46.7&&y<51&&z>5?5.1:z;});
// The next row above it, let into the back wall of the floor on either side of the store. The bench to the window runs over their heads.
const upper=[{x:[43.4,51.4],y:[31,35.2],top:11.1,cells:[[44.4,47],[48.2,50.6]],back:31.9},{x:[67.8,75.4],y:[29.8,33.8],top:12.3,cells:[[68.8,71.3],[72.5,74.7]],back:30.7}];
const watchB=curve([[64,25.8,0],[69,26.2,0],[74,28.2,0],[79,32,0]],.5);
k.touch((x,y,z)=>{if(x>66&&nearest(watchB,x,y).d<2)return z;for(const u of upper){const [a,b]=u.x,[c,d]=u.y;if(x<a-.2||x>b+.2||y<c)continue;
    if(y<d){const q=u.cells.reduce((n,[l,r])=>Math.max(n,Math.min(x-l,r-x,y-u.back)),-9);return q>-.4?lerp(u.top-.9,NORTH,smooth(q,-.4,.25)):u.top-.9;}
    if(y<(a>60?38.4:41))return z>NORTH+.05?lerp(NORTH,z,smooth(Math.max(a-x,x-b),-.2,.6)):z;}
  return z;});
for(const [i,{x:[a,b],y:[c,d],top}] of upper.entries())k.gallery('lip-'+(i?'east':'west'),{shape:[{polygon:[[a,c+.2],...(i?[[73,c+.6],[b,32]]:[[b,c+.2]]),[b,d+.3],[(a+b)/2+.6,d+.3],[(a+b)/2+.6,d+.6],[a,d+.6]]}],z:top,thick:1.5});
k.gallery('lip',{shape:[{polygon:[[51.4,44.2],[71,44.2],[71.4,49.4],[69.6,50.9],[45.4,51],[45.2,45.8],[51.2,45.8]]}],z:NORTH,thick:1.4});

// North, the face went back a block at a time. South, nobody touched it.
k.field((z,{nx,ny,X,Y,way})=>{const old=Float64Array.from(z),at=(x,y)=>old[clamp(Math.round((y-Y(0))/.8),0,ny-1)*nx+clamp(Math.round((x-X(0))/.8),0,nx-1)];
  const face=blockwork(at,{rise:3.6,size:[7.6,2.8],yaw:0,settle:0,tilt:0,skew:0,bend:0,vary:.3,merge:.4,soft:.3,seed:273}),west=blockwork(at,{rise:1.3,size:[3,2.2],yaw:82,settle:.5,seed:277});
  const drips=[flowstone({line:[[10.4,82,2.4],[13.4,86.4,3.2],[16.6,91,2.8]],rise:4.2,lobe:1.1,spread:.7,seed:3}),flowstone({line:[[46,106,2.4],[47,102.6,2.8],[47.4,100,2.4]],rise:3,lobe:1,spread:.6,seed:5}),flowstone({line:[[117,62,2.4],[113,63,3],[108.6,64,3]],rise:3.8,lobe:1.1,spread:.7,seed:8}),flowstone({line:[[77.4,31,2],[76.6,34,2.2],[75.4,36.4,2]],rise:2.2,lobe:.9,spread:.5,seed:12})];
  for(let q=0;q<z.length;q++){const x=X(q%nx),y=Y((q/nx)|0),w=smooth(way[q],.2,1.2);
    if(y<37&&y>12&&x>34&&x<104)z[q]=lerp(z[q],face(x,y,z[q]),smooth(way[q],.1,.7)*smooth(x,34,36)*smooth(x,104,102)*smooth(y,37,36)*smooth(y,12,14));
    if(y<62&&y>46&&x<24)z[q]=lerp(z[q],west(x,y,z[q]),w*smooth(y,62,58)*smooth(y,46,50)*smooth(x,24,21));
    for(const f of drips)z[q]=f(x,y,z[q],{way:way[q]});}});
// The road to the low yard was let down through a back of old rock.
k.touch((x,y,z,{way})=>{const e=Math.hypot((x-79.6)/8.4,(y-85.8)/3);return e<1?Math.max(z,lerp(z,8.6+(ridged(x*.18,y*.2,3,281)-.4)*2.6,smooth(1-e,0,.55)*smooth(way,.05,1.1))):z;});

k.touch((x,y,z)=>{if(z>6.8||z<5)return z;let d=9,level=0;for(const [i,[cx,cy,r,l]] of pans.entries()){const e=Math.min(Math.hypot(x-cx,y-cy)-r,Math.hypot(x-cx-(i-1)*.6,y-cy-.4)-r*.8);if(e<d){d=e;level=l;}}
  d+=(fbm(x*.6,y*.6,2,321)-.5)*.4;return d>1.4?z:d<.1?lerp(level-.32,level+.1,smooth(d,-.8,.1)):lerp(level+.1,z,smooth(d,.2,1.4));});
// The split back beside the road, and a floor that was never level.
k.touch((x,y,z,{wet})=>{
  if(x>31&&x<74&&y>82&&y<103&&z>5.3&&z<7&&wet>.8&&!(x<43&&y>95.6)){const off=smooth(Math.hypot(x-58,(y-85)*.8),4,7)*smooth(x,35,39)*smooth(x,74,70)*smooth(y,103,100);z+=(fbm(x*.13,y*.17,2,291)-.5)*1.3*off;}
  const s=nearest(splitLine,x,y).d;let e=0;for(const [ax,bx,h] of [[34.4,43,2.9],[45.6,49.2,2.3]]){const m=clamp(x,ax,bx);e=Math.max(e,h*smooth(1-Math.hypot((x-m)/2.6,(y-87.4+Math.sin(x*.5)*.5)/2.5),0,.55)*(.72+.6*ridged(x*.2,y*.22,3,293)));}
  return e>0&&wet>.7?z+e*smooth(s,1.1,2):z;});
// The two leaps of the light water stand back in the rock, each between two shoulders.
k.touch((x,y,z,{wet})=>{const n=(fbm(x*.5,y*.5,2,301)-.5)*.9;
  // What the pools need to hold them.
  if(x>78&&x<83.2&&y>52&&y<57.8&&z>.2)return Math.max(z,1.3);if(y>45.2&&y<49.2&&z>9&&z<10&&(x>85.4&&x<89||x>79.6&&x<82.8))return Math.max(z,10);if(x>79.9&&x<82&&y>43.6&&y<45.4&&z>8.9)return Math.max(z,10);
  if(y>58&&y<59&&x>82&&x<85.2||y>57&&y<58.3&&x>81&&x<88.6&&z>-1)return Math.max(z,.98);if(y>49&&y<49.9&&x>82&&x<88)return Math.max(z,9.94);
  if(x>82.7&&x<85&&y>42&&y<45)return Math.min(z,9.62);
  if(wet<.25)return z;
  if(y>40&&y<44.4+n*.5&&(x>80.6&&x<82.3+n*.4&&y<43.4||x>84.9+n*.4&&x<88))return Math.max(z,15.4+n);
  if(y>48.6&&y<51.8+n&&(x>81.6&&x<83.4+n*.5||x>86.4+n*.4&&x<89))return Math.max(z,9.2+n);
  if(y>50&&y<53.6&&x>86.6&&x<90)return Math.max(z,2.4+n);
  return z;});
// Round the hole the top floor goes up in two cut steps, and whoever sits there sits over the water.
k.touch((x,y,z,{way})=>{if(x<83.4||x>96||y>35.4||y<27||z<15.6||z>17.4)return z;const d=Math.max(Math.abs(x-86.4)*.72,(35-y))-2.6;return d<=0?z: Math.max(z,TOP+.7*smooth(d,0,.3)+.7*smooth(d,1.7,2));});
// Across the low yard the carts have worn a groove down to the water; what they waited for stands on a bed of uncut rock.
const rut=curve([[81,93.6,0],[86,90.8,0],[92,88.6,0],[99,88.8,0],[104,90.4,0]],.5);
k.touch((x,y,z)=>{if(y<84||y>97||x<80||x>106||z<1.4)return z;if(x>88.8&&x<98.4&&y>90.8&&y<96)return Math.max(z,2.95);const d=nearest(rut,x,y).d;return d<1.3?z-.34*(1-smooth(d,.45,1.25)):z;});
// West of the window way the wall was opened on the gulf for a few steps, and closes again to a squeeze.
k.touch((x,y,z,{way})=>{if(x>18.6&&x<28&&y>48&&y<55.6&&way>.1){const t=lerp(9.6,5,smooth(x,19.4,26));return Math.min(z,t);}
  if(y>55.2&&y<59.6&&way>.35&&(x>16.6&&x<19.4||x<12.8&&x>10))return Math.max(z,14.4+(fbm(x*.4,y*.4,2,311)-.5)*3);return z;});

// Swept stone where they built; silt and bare rock where they only passed.
k.paint((x,y,q)=>{
  if(q.slope>50)return 'limestone-dry';
  const cut=(y<51&&x>42&&x<76&&q.z>5.6&&q.z<6.4)||(y<48&&q.z>10.7&&q.z<11.3&&x<40)||(y<29&&x>50&&x<70&&q.z>13&&q.z<14)||(y>46&&y<54.2&&x>44&&x<72&&q.z<.2&&q.z>-2)||(x>84&&x<103&&y>50&&y<62&&q.z<2.4),road=x>20&&x<104&&q.z>1.7&&q.z<6.4&&Math.abs(y-94.6+Math.max(0,x-84)*.3)<1.9+q.noise;
  return q.slope<34&&(cut&&q.noise>.2||road&&q.noise>.3)?'slate-weathered':'cave-sediment';});

for(const [id,at,flag] of [['deck-a',[58,76.8,SOUTH],'a'],['deck-b',[58,55.2,NORTH],'b'],['deck-c',[97,71.4,DOCK],'c']])
  k.prop(id+'-up','act3-deck-high',at.slice(0,2),{yaw:90,pad:false,airborne:true,z:at[2],state:{flag:'down-'+flag,is:false}}).prop(id,'act3-deck-down',at.slice(0,2),{yaw:90,pad:false,airborne:true,z:at[2],state:{flag:'down-'+flag,is:true}});
k.prop('cleat-a','act3-cleat',[53.4,84.6],{yaw:0}).prop('cleat-b','act3-cleat',[62,63.2],{yaw:0}).prop('cleat-c','act3-cleat',[91.6,81.8],{yaw:0});
for(const [id,at,face] of [['stake-mid-a',[24,87.4],[24,60]],['stake-mid-b',[29,44.6],[30,60]]])k.prop(id,'act3-stake',at,{face});

k.prop('dock-frame','cave-hoist',[100.6,91],{yaw:270}).prop('north-store','act3-storehouse',[62,37.4],{face:[62,60]}).prop('mid-room','act3-watch-room-cold',[26,34],{face:[27,50]}).prop('hoist-s','cave-hoist',[69,86.6],{yaw:0}).prop('hoist-n','cave-hoist',[48.6,39.6],{yaw:0}).prop('wheel','act2-sluice-wheel',[13.6,63.4],{face:[22,68]});
// A depot needs hands. The porters were lodged by the road, their cookhouse and their mats next door; tall stores went up wherever a
// hoist could reach, and the one under the cells' upper row was joined to it with boards.
const {town,climb,flight,plank}=street(k);
town('q-lodge','act3-two-porter',[37.0,99.6,6.2],toward(180));climb('q-lodge');
town('q-cook','act3-low-shop',[51.4,101.7,6],toward(180));town('q-mats','act3-low-hut',[56.4,101.9,6],toward(180));
town('q-yard','act3-three-store',[60.6,94.0,6],toward(180));climb('q-yard');
town('q-dock','act3-two-board',[87.0,89.0,2],toward(180));climb('q-dock');
town('q-low','act3-three-store',[105.8,83.2,2],toward(-90));climb('q-low');
town('q-sill','act3-three-store',[86.2,57.6,2],toward(0));climb('q-sill');
town('q-north','act3-three-corner',[51.9,36.3,6],toward(0));climb('q-north');
// Laid stone is left at two places only, where loads came down; silt has the rest of it.
for(const [i,[x,y,z,yaw]] of [[98,84.6,DOCK-.07,8],[94.6,59.6,DOCK-.07,-3]].entries())k.prop('flags-'+i,'act3-paving',[x,y],{yaw,pad:false,airborne:true,z});
// What was brought in stands where it was set down in rows, under the hoists; the other floors have only what somebody let fall.
for(const [i,[x,y,yaw,a]] of [[43.6,40,90,'sack-stack'],[43.7,43.6,86,'sack-stack'],[45.3,37.9,92,'sack-stack'],[92,94,0,'sack-stack'],[95.6,94.2,5,'sack-stack'],[94.4,92.4,-3,'sack-stack'],[71.4,96.2,40,'goods-a'],[61.4,69.4,-20,'goods-b'],[106,54.8,20,'goods-a']].entries())k.prop('goods-'+i,'act3-'+a,[x,y],{yaw});
const at=(z,o)=>({pad:false,airborne:true,z:z+.02,...o});
// In the cells it all still stands as it was counted; the last one the rock has begun to take back.
k.prop('cell-load','act3-pallet',[48.6,43.8],at(CELL+.1,{yaw:4})).prop('cell-a','act3-sack-stack',[53.4,48.4],at(CELL,{yaw:2})).prop('cell-b','act2-jars',[62.2,48.6],at(CELL,{yaw:8})).prop('cell-c','act2-jars',[63.7,50.4],at(CELL,{yaw:100,scale:.8})).prop('cell-d','act3-sack-burst',[66.6,50],at(CELL,{yaw:40})).prop('cell-e','act3-block-rack',[68.6,47.7],at(CELL,{yaw:-4,scale:.8}));
k.lay(k=>{const at=(z,o)=>({pad:false,airborne:true,z,...o}),on=(x,y)=>k.ground(x,y)+.06;k.prop('upper-a','act3-sack-stack',[45.8,32.9],at(on(45.8,32.9),{yaw:2,scale:.72})).prop('upper-b','act3-block-rack',[49.4,32.6],at(on(49.4,32.6),{yaw:0,scale:.9})).prop('upper-c','act2-jars',[70,31.8],at(on(70,31.8),{yaw:20,scale:.9})).prop('upper-d','act3-sack-stack',[73.6,31.9],at(on(73.8,31.7),{yaw:0,scale:.72})).prop('well-lamp','act3-paper-lamp',[49.6,47],at(on(49.6,47))).prop('upper-lamp-a','act3-paper-lamp',[46.6,34.4],at(on(46.6,34.4))).prop('upper-lamp-b','act2-lantern-post',[72,34.6],at(on(72,34.6)));});
k.prop('cell-lamp','act2-lantern-post',[51.2,51.4],at(CELL)).prop('cell-lamp-b','act2-lantern-post',[69,51.2],at(CELL)).prop('tier-lamp','act2-lantern-post',[30.8,57],{pad:false}).prop('stair-lamp','act2-lantern-post',[17,74.8],{pad:false}).prop('low-lamp','act2-lantern-post',[79.8,55.4],{pad:false});
k.prop('watch-room','act3-watch-room',[60,22.2],{face:[60,60]}).prop('watch-desk','act3-desk',[61.6,26.9],{face:[60,50],pad:false}).prop('watch-tags','act3-tag-rack',[66.2,23.4],{face:[62,40],pad:false}).prop('watch-books','act3-bookshelf-b',[55,22.6],{face:[60,40],pad:false}).prop('watch-lamp','act3-paper-lamp',[55.4,24.6],{pad:false});
k.prop('east-shed','act3-board-shed',[97,52.8],{face:[97,70]}).prop('east-tags','act3-sack-stack',[91.2,60],{yaw:84});
// What came off the roof on the south side lies where it fell; they built round it.
k.lay(k=>{for(const [i,[x,y,scale,yaw]] of [[44.4,99.4,1.5,20],[46.6,100.6,1.3,80],[54.4,98.8,1.5,140],[63.6,97,1.5,60],[82.3,44.9,1,30],[86.4,51.9,1.5,70],[82.2,54,1.1,10],[88.6,54.2,.8,150]].entries())k.prop('fallen-'+i,'erratic',[x,y],{scale:scale*.73,yaw,pad:false,airborne:true,z:k.ground(x,y)+.03});});
// The two flights of the east climb, and the hoist on the sill.
k.work('flight-a',[113.4,55.9],2.5,{stone:['act3-flight']},{face:[113.4,90],axes:[.58,1,1],floor:true,part:'stair'}).work('flight-b',[113.4,43.3],6.3,{stone:['act3-flight']},{face:[113.4,90],axes:[.58,1,1],floor:true,part:'stair'});
k.lay(k=>{const on=(x,y,o)=>({pad:false,airborne:true,z:k.ground(x,y)+.06,...o});k.prop('hoist-e','cave-hoist',[104.8,49.6],on(104.8,49.6,{yaw:90,})).prop('sill-lamp','act2-lantern-post',[110,51.1],on(110,51.1,{})).prop('ledge-post','cave-stalagmite',[34.8,80.6],on(34.8,80.6,{})).prop('ledge-drip','cave-stalagmite',[38.6,83.2],on(38.6,83.2,{scale:1.5})).prop('ledge-drip-b','cave-stalagmite',[41.2,79.4],on(41.2,79.4,{scale:1.1})).prop('ledge-lamp','act2-sent-lamp',[37,82.6],on(37,82.6,{scale:1.4}));});
k.lay(k=>{for(const [id,asset,x,y,yaw] of [['wedge-a','act2-wedge-block',70.6,41.4,12],['wedge-b','act2-wedge-block',108.6,47.8,80],['brink-lamp','act2-lantern-post',20.2,51,0]])k.prop(id,asset,[x,y],{yaw,pad:false,airborne:true,z:k.ground(x,y)+.06});});
k.prop('hollow-bed','act2-hideaway',[67.4,103.8],{yaw:6,pad:false}).prop('hollow-bowls','act3-soban',[64.4,102.6],{pad:false}).prop('hollow-house','cave-lean-house',[69,101],{face:[67,120]}).prop('hollow-jars','act2-jars',[71,104.8],{pad:false,yaw:30}).prop('hollow-wood','act2-tools',[63.4,105.4],{pad:false,yaw:-20}).prop('hollow-lamp','act2-sent-lamp',[70.4,103.4],{pad:false,scale:1.4});
k.lay(k=>{for(const [id,asset,x,y,o] of [['turn-lamp','act2-sent-lamp',51.4,67.4,{scale:1.5}],['drowned-cart','act3-load-cart',106,90.4,{yaw:72}],['drowned-goods','act3-goods-a',109.4,94,{yaw:30}],['drowned-goods-b','act3-sack-stack',110.4,87.6,{yaw:-24}],['drowned-lamp','act2-lantern-post',108.4,86.4,{}],['drip-a','cave-stalagmite',11.4,96,{scale:1.5}],['drip-b','cave-stalagmite',10.8,98.6,{scale:1.05}],['eaten-lamp','act2-sent-lamp',15.8,93.6,{scale:1.5}],['cut-lamp','act2-lantern-post',81,91.5,{}],['cut-cart','cave-quarry-cart',82.6,95.7,{yaw:104}],['eaten-a','act3-goods-a',15,91.4,{yaw:20}],['eaten-b','act3-goods-a',17.6,89.8,{yaw:-34}],['eaten-c','act3-goods-b',13.4,93.6,{yaw:60}],['cut-frame','cave-timber-gateway',77.4,94.8,{yaw:72}],['cut-frame-b','cave-timber-gateway',84,92.6,{yaw:75}],['bite-door','cave-storage-door',109.2,55.4,{yaw:-60}],['bite-load','act3-sack-stack',107,52.8,{yaw:10}],['bite-burst','act3-sack-burst',107.2,57,{yaw:30}]])k.prop(id,asset,[x,y],{...o,pad:false,airborne:true,z:k.ground(x,y)+.06});});
// Loads that were on their way when the word came. Nobody let them down.
for(const [i,[x,y,z,yaw,bare]] of [[42,76,8.4,12],[45.6,71,5.6,-20,1],[43,64.6,2.8,34],[71,75.4,9.6,-8],[75.6,69,6,26,1],[72.4,62.4,3.4,-30],[36.6,69.6,12,50],[92,69,7.6,16,1],[104,72,5.4,-24],[25.4,52.8,7.4,40]].entries())k.prop('hung-load-'+i,bare?'act3-pallet-bare':'act3-pallet',[x,y],{yaw,pad:false,airborne:true,z});
k.prop('cart-a','act3-load-cart',[24,98.4],{yaw:80}).prop('cart-b','act3-fallen-cart',[72.6,90.4],{yaw:30}).prop('tags','act3-tag-rack',[91,86.4],{face:[96,78]}).prop('spoons','act3-spoons',[66.6,40.6],{face:[64,50]}).prop('desk','act3-desk',[30.6,36.6],{face:[29,46]}).prop('shelf','act3-bookshelf-fallen',[21,36.4],{face:[26,46]});
// One seam of daylight, and what has grown in it.
k.prop('bowls','act3-bowl-tree',[87.6,36.6],{scale:1.5}).prop('bowls-b','act3-soban',[88.4,38.6]);
for(const [i,[x,y]] of [[21,90.6],[33.6,96.8],[52.6,91.6],[65.6,86.4],[55.4,62.8],[54.4,42.8],[91,83.6],[96,79.6],[94,59.4],[24,42.6],[19,60.6],[93.8,42],[91.6,29.8],[107,24]].entries())k.prop('lamp-'+i,i%3?'act2-lantern-post':'act3-paper-lamp',[x,y]);
k.twin('way-out',['cave-stone-gate-closed','cave-stone-gate-open'],[110.6,20.4],{face:[108,34],flag:'open'});
k.hang({on:'depot-roof',count:18}).scree({density:.35}).cavern({density:.35}).fungi({density:.2});

k.anchors({start:[18,95],south:[58,87],pillar:[58,66],north:[58,46],dock:[97,84],east:[97,58],mid:[29,41.6],dark:[17,65.4],top:[93,38],exit:[110,24.4],out:'exit',tree:[84.8,40.6],'cleat-a':[53.4,86],'cleat-b':[62,64.8],'cleat-c':[91.6,83.2],
  'mid-a':[24,89],'mid-b':[28.4,43.6],over:[62,82.6],'trace-tags':[91.4,85],'trace-spoons':[66.4,42.2],'trace-desk':[30.4,38.2],'trace-cart':[73,93],'trace-watch':[63.8,25.4],'trace-cells':[53.4,51.8,CELL]});
k.actor('yard-ghost',[42,94],{kind:'ghost',level:17,role:'A1',look:[20,95]}).actor('yard-cart',[50,96.4],{kind:'minecart',level:17,role:'A1',look:[20,95]}).actor('yard-shade',[56,91],{kind:'shade',level:17,role:'A1',look:[20,95]});
k.actor('pillar-archer',[56,64.4],{kind:'sealArcher',level:17,role:'A2',look:[58,88]});
k.actor('dock-drowned',[95.4,82],{kind:'drowned',level:17,role:'B1',look:[86,90]}).actor('dock-drowned-b',[102.6,83],{kind:'drowned',level:17,role:'B1',look:[88,90]}).actor('dock-ghost',[92,88],{kind:'ghost',level:17,role:'B1',look:[84,92]}).actor('east-ledger',[99.6,58.6],{kind:'ledgerGhost',level:17,role:'B1',look:[97,72]});
k.actor('north-guard',[55.6,48.2],{kind:'sealGuard',level:17,role:'B2',look:[58,66]}).actor('north-guard-b',[61.4,47.6],{kind:'sealGuard',level:17,role:'B2',look:[58,66]}).actor('north-archer',[60,40.8],{kind:'sealArcher',level:17,role:'B2',look:[58,66]});
k.actor('mid-lantern',[32,42.4],{kind:'lantern',level:17,role:'B3',look:[44,42]}).actor('mid-mourner',[24.4,40.4],{kind:'mourner',level:17,role:'B3',look:[36,42]});
k.actor('top-guard',[95,40],{kind:'sealGuard',level:17,role:'C1',look:[92,47]}).actor('top-archer',[88,34.8],{kind:'sealArcher',level:17,role:'C1',look:[90,47]}).actor('top-mourner',[99.4,35],{kind:'mourner',level:17,role:'C1',look:[104,40]});
k.spawn('after/0',[34,43.6],{kind:'shade',level:17,role:'S1'}).spawn('after/1',[22.6,42.4],{kind:'ghost',level:17,role:'S1'}).spawn('after/2',[52,43.6],{kind:'human',level:17,role:'S1'});
k.spawn('last/0',[104,32],{kind:'ghost',level:17,role:'S2'}).spawn('last/1',[90,40],{kind:'human',level:17,role:'S2'}).spawn('last/2',[100,42],{kind:'shade',level:17,role:'S2'});
k.rest([13,111,8],{practice:false,name:'석문 안쪽의 빈 하역칸',size:6});
k.walk('start','south').walk('start','dock').walk('north','mid','dark').walk('north','top','exit').walk('east','top','tree').walk('mid','trace-watch','top').walk('north','trace-cells','east').walk('trace-cells','dark');
await k.build();
