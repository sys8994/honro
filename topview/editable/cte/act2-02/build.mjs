// 12장 · 세 번 나온 바위. One ridge folds back on itself three times over a sea
// of white mist. On each fold stand the same rock, the same pine, the same cart.
import {chapter,form} from '../act2-kit/kit.mjs';
import {shellVertex} from '../../../src/cte/terrain-sculpt.mjs';
import {blockwork} from '../landform/landform.mjs';
import {arch,corestones} from '../landform/relief.mjs';

// What waits in the mist rises when somebody comes within `radius`, all of it at once.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:12,title:'세 번 나온 바위',size:[104,122],play:[9,9,95,113],campaign:{behaviors:{
  'mist-bat-a':wait(13,'hunt','mist'),'mist-bat-b':wait(13,'hunt','mist'),'mist-bat-c':wait(13,'hunt','mist'),
  'fold-warden':keep('sign-b',9),'fold-warden-b':keep('sign-b',9),
  'high-warden':keep('sign',8),'high-ghost':keep('sign',10)}}});
const A=[29,91,7.2],B=[67,72,12.4],C=[33,41,17.6];

// Above 3.4 m is the ridge that gives everyone back; below it lies white mist until the sign is undone, and then a second country:
// the bed of a stream that left the middle hollow under the road, through a natural bridge, and fell into the great hole.
const {smooth,lerp,fbm,noise,hash,nearest,curve}=form,ring=(x,y,cx,cy,a,b=a)=>Math.hypot((x-cx)/a,(y-cy)/b);
k.grain({rib:.7});
k.mass([
  [0,0,20],[18,4,30],[50,0,9],[72,0,3],[104,0,-3],[104,40,-3],[104,80,-2],[104,122,-6],[60,122,-9],[20,122,-4],[0,122,-1],[0,98,4],[0,80,13],[0,64,19],[2,48,25],[2,36,27],[9,22,31],
  [36,71,.4],[28,74,1],[42,63,1.4],[30,64,2.4],[74,50,.4],[66,46,4],[78,53,.6],[76,60,3],[62,41,7],[79,27,-2],[88,30,-2],[70,26,-.4],[88,92,-4],
  [48,98,-2.6],[34,104,-1.4],[24,108,-.6],[40,110,-4],[60,99,-4.4],[84,104,-6],[62,88,3.4],[96,66,2],[97,50,1],
]);
// The ridge itself, in one breath, but for one breath held where it crosses its own water.
k.trail('spine',[[A[0]-1,A[1],A[2]],[36,90.6,7.8],[42.4,89.4,8.5]],{half:2.1,shoulder:3.4});
k.trail('spine-high',[[53,85.4,9.95],[56.6,82.4,10.6],[60,79,11.2],[B[0],B[1],B[2]],[67.5,62,13.4],[59,54,14.7],[47,49,16],[C[0]+3,C[1]+1,C[2]],[C[0],C[1]-2,17.8]],{half:2.1,shoulder:3.2});
k.trail('north-end',[[33,39,17.8],[39,29,17.2],[49,23,13.2],[60,20,7.6],[70,19.6,1.6],[77,20.6,-1.7]],{half:1.5,shoulder:2.6});
k.trail('south-end',[[28,91,7.2],[20,97,4.6],[13,103,1.2],[20,107.4,-.7],[33,104.6,-1.5],[43,100.6,-2.4],[50,97.6,-3],[60,98.8,-4.5],[71,100,-5.2]],{half:1.4,shoulder:2.4});
k.trail('work-road',[[C[0]-1,C[1]-1,17.7],[25,35,19.6],[18.5,30.5,21.6]],{half:1.8,shoulder:2.4});
k.trail('stairs',[[B[0]+2,B[1]+1,12.4],[78,76,8.6],[84,84,4.2],[81.5,93,-.6],[73,99,-5]],{half:1.5,shoulder:2.2});
// Round the west under the bald back: from the first rock to the third without passing the second.
k.trail('west-way',[[22.4,90,7.2],[17.4,84,7.5],[14.2,75.5,8.8],[13.8,66.8,10.2],[16.6,58.4,12.4],[16,51,15],[19.6,45.4,16.6],[27,43,17.5]],{half:1.3,shoulder:1.8});
// A spur runs out into the white like a pier. From its end all three rocks stand round one in a ring.
k.trail('pier',[[13.8,67.4,10.1],[19.6,68.4,9],[25.4,67.2,8.3],[30.6,68.6,8.7],[34,70,9.2]],{half:1.05,shoulder:1.5}).shelf('pier-end',[35.4,70.6,9.3],{r:3.7,lip:1.5});
k.trail('bald-way',[[19.6,45.4,16.6],[15.6,45,18.4],[13.4,42,20.2],[13.4,37.4,21.2],[14,33.6,21.7],[17.4,29.8,21.8]],{half:1.2,shoulder:1.8}).shelf('bald',[13.4,40.2,20.6],{r:2.8,lip:2});
// A saddle off the stair, and a terrace nobody passes: from here the folds are seen from outside, and they are one ridge.
// Past it the rib that crosses behind everything, up to the third rock from the back.
k.trail('tally-way',[[80.2,77.8,7.5],[85.2,74.2,7.7],[89,68.4,7.6],[90.4,62,7.8]],{half:1.3,shoulder:2.2}).shelf('tally',[90.4,58.4,7.9],{r:5,lip:2.2});
k.trail('rib',[[90,56,7.9],[89.4,49.6,6.6],[85,43.6,5.4],[78.4,40.4,7.4],[70.6,37.4,9.8],[62.4,33.6,11.8],[55.4,28.4,12.8],[49.6,23.4,13.2]],{half:1.15,shoulder:1.7});
// Ways that only stand open when the mist has gone down.
k.trail('hollow-way',[[17.6,83,7.4],[22.6,79.4,4],[28.6,75.4,1.2,1],[35.4,77.2,.5,.75],[41,79.6,.1,.6],[44.6,82.4,-.5],[47.6,87.6,-1.4],[48,93.4,-2.4],[47.6,98.8,-2.8]],{half:1.2,shoulder:2,free:true});
k.trail('maple-way',[[85,43.6,5.4],[81,46.8,3.5],[77.2,50.6,.9],[79,55.6,1.8],[81.4,62,4.9],[81.6,69,7.2],[80.8,75.4,7.9]],{half:1.1,shoulder:1.8});
k.trail('tarn-way',[[85,43.6,5.4],[88.4,38.6,2.6],[88.6,31.6,-1.4],[85.6,23,-1.7],[78,20.4,-1.7]],{half:1.2,shoulder:2});
k.trail('gully-way',[[72.6,102.4,-5.2],[74.4,105.4,-5.5],[77,108.4,-6.3],[80.6,108.6,-6]],{half:.9,shoulder:1.8});
// Out of the white a cut stair comes down to the hole, and on inside its wall to a door.
const flights=[['road-stair',[80.9,93.4],[73.2,98.8],-.9],['road-stair-low',[76.35,96.55],[73.2,98.8],-2.9],['hole-stair',[66.7,104.5],[58,107.4],-5.2],['hole-stair-low',[61.9,105.9],[57,105.1],-7.2]]
  .map(([id,a,to,top])=>{const l=Math.hypot(to[0]-a[0],to[1]-a[1]);return {id,a,d:[(to[0]-a[0])/l,(to[1]-a[1])/l],top};});
k.trail('hole-way',[[63.4,99.6,-4.8],[66.7,104.5,-5.2],[62.4,105.9,-7.2],[57.6,105.2,-9.2]],{half:1.3,shoulder:.8,free:true}).shelf('door',[57.6,104.8,-9.2],{r:2.9,lip:.8});
// Half way along the bridge of the ridge a bare nose of granite looks back: the pine on its pier, the road's own arch.
k.trail('nose-way',[[57.4,53.6,14.95],[55.4,56,13.9],[53,58,13]],{half:1,shoulder:1.4}).shelf('nose',[51.8,58.6,12.7],{r:2.5,lip:1.6});
k.shelf('fold-a',A,{r:7,lip:2.8}).shelf('fold-b',B,{r:7,lip:2.8}).shelf('fold-c',C,{r:7,lip:2.8});
k.shelf('fork',[11.4,68.2,10.2],{r:2.7,lip:1.6});
k.shelf('mouth',[18,30.2,21.8],{r:3.3});
k.shelf('rim',[71,100,-5.2],{r:5.2});
k.shelf('maple',[75.4,48.8,.7],{r:3.2,lip:3});

k.bluff([[24,86],[34,84],[41,83]],{lift:3.4,reach:4}).bluff([[74,66],[73,58],[66,49],[54,43]],{lift:4,reach:4}).bluff([[44,53],[34,51],[25,52]],{lift:-4,reach:4});
k.pond('tarn',{shape:[{line:[[74,29,3.6],[79,27.4,4.6],[83,28.4,3]]}],at:[79,27.4],level:-2.3,depth:.4,shore:2.4,flow:[0,.01]});
// What the mist was hiding: the lip of a great hole, and the notch the stream had cut in it.
k.chasm('sink',{shape:[[58,112,10.4],{line:[[52.6,106,3.4],[55,109,5]]}],fall:44,run:6});

// Granite. Three bare backs, and weather on everything between.
k.dome({at:[15,41],r:[9,13],yaw:12,rise:3.2,sheets:4,lift:1.5,seed:5});
k.dome({at:[60,35],r:[13,6],yaw:24,rise:2.6,sheets:4,lift:1.3,seed:11});
// Below the first rock the way down goes through a split back of granite, waist deep, with the white at its end.
k.dome({at:[17,99],r:[8,5.4],yaw:-40,rise:2.7,sheets:4,lift:1.3,seed:37});
k.dome({at:[52.4,57],r:[5.4,4],yaw:-40,rise:1.6,sheets:4,lift:1.2,seed:33});
k.dome({at:[64,86],r:[12,7],yaw:-32,rise:2.4,sheets:4,lift:1.5,seed:21});
const floor=(x,y)=>Math.min(ring(x,y,37,71,13,10),ring(x,y,75,51,8,7),ring(x,y,80,27,14,10),ring(x,y,40,104,30,8));
k.erode({where:(x,y)=>smooth(floor(x,y),.7,1.15)*(1-k.bare(x,y)),deep:4.6,force:1.2,spread:.95});
// Granite comes away in blocks wherever the ground stands steep.
const read=(z,{nx,ny,cell,X,Y})=>{const s=Float64Array.from(z);return (x,y)=>{const u=Math.max(0,Math.min(nx-1.001,(x-X(0))/cell)),v=Math.max(0,Math.min(ny-1.001,(y-Y(0))/cell)),i=u|0,j=v|0,f=u-i,g=v-j,q=j*nx+i;return lerp(lerp(s[q],s[q+1],f),lerp(s[q+nx],s[q+nx+1],f),g);};};
k.field((z,g)=>{const h=read(z,g),tilt=(x,y)=>Math.hypot(h(x+1,y)-h(x-1,y),h(x,y+1)-h(x,y-1))/2,f=blockwork(h,{size:[4.6,3],yaw:-24,rise:2.2,dip:[.05,-.04],settle:.42,cleft:1.2,seed:27,where:(x,y)=>smooth(tilt(x,y),.75,1.15)*(1-k.bare(x,y))});
  for(let j=0,q=0;j<g.ny;j++)for(let i=0;i<g.nx;i++,q++)z[q]=f(g.X(i),g.Y(j),z[q]);});
// Each fold carries the same ground too: one low bank behind the rock, one step beside the pine.
k.touch((x,y,z,q)=>{for(const [cx,cy,cz] of [A,B,C]){const u=x-cx,v=y-cy;if(Math.abs(u)>9||v>-5.4||v<-11)continue;
  const h=cz+2.3*(1-smooth(Math.hypot((u+2.6)/4.6,(v+8)/2.5),.35,1))+1.1*(1-smooth(Math.hypot((u-4.8)/2.8,(v+7.6)/1.9),.4,1));if(h>cz+.02&&h>z)z=h;
  if(u>-1&&u<4.4&&v>-8)z=Math.max(z,cz-.12+.12*(v+5.4));}return z;}); // no pit between the two
// Where the south-east lies open rain has cut its own gully to the hole, and the wood stands on both its banks.
const gully=curve([[95,103,-1.6],[89,106.4,-3.4],[82.6,107.4,-5.4],[76.4,110.4,-7.2],[69.6,111,-9]],.6);
k.touch((x,y,z,q)=>{const m=nearest(gully,x,y);if(m.d>9||x<67||y<99)return z;const w=m.d+1.6*(fbm(x*.28,y*.28,3,63)-.5),bank=m.row[2]+3.4*smooth(w,.7,3.6)*(1-.55*smooth(w,4.6,9));return lerp(z,lerp(bank,z,smooth(m.d,6,9)),smooth(q.way,.3,2.2)*smooth(m.m,0,3)*(1-smooth(m.m,m.total-1.5,m.total)*.0));});
// The dry bed: down the fall under the third rock, through the hollow, under the road, over the lip.
const bed=curve([[27.4,49.6,14.6],[29.6,54.6,10.4],[31.4,58,6],[35.6,61.4,2.2],[41.6,64.6,.4],[45.4,71,-.1],[47.8,79,-.6],[49.4,87,-1.4],[51.4,93.4,-2.4],[51.6,98,-3.1],[52.4,102,-4.4]],.6);
k.touch((x,y,z,q)=>{const m=nearest(bed,x,y);if(m.d>9||q.deep<0)return z;const t=m.m/m.total,half=1+1.5*smooth(t,.1,.45)-.5*smooth(t,.6,.75),b=m.row[2]+.22*(noise(x*1.1,y*1.1,31)-.5)+Math.max(0,m.d-half-.8*(noise(x*.4,y*.4,33)-.5))*lerp(1.5+1.7*smooth(y,76,81)*(1-smooth(y,92,97)),.5,smooth(y,60,65)*(1-smooth(y,73,78)));
  return lerp(z,Math.min(z,b),y<70||x<41?smooth(q.way,.2,1.4):1);});
// Under the bridge the bed has the whole width, wall to wall.
k.touch((x,y,z,q)=>{const m=nearest(bed,x,y);if(y<82.5||y>94||m.d>5.4)return z;const e=smooth(y,82.5,85)*(1-smooth(y,91.4,94)),w=m.d+1.1*(fbm(x*.3,y*.3,2,37)-.5);return lerp(z,Math.min(z,m.row[2]+.12*m.d+Math.max(0,w-3)*7),e);});
// Under the shoulder of the bald hill a hollow goes in: s metres inward, w metres to its right.
const inX=-.787,inY=-.617,mouth=(s,w)=>[16.2+inX*s-inY*w,28.4+inY*s+inX*w],brow=[[-5,25.4,1.5],[-2.6,26.4,1.8],[0,26.9,1.9],[2.6,26.6,1.8],[5,25.6,1.5]].map(([w,z,half])=>[...mouth(3,w),z,half]);
k.touch((x,y,z,q)=>{const u=x-16.2,v=y-28.4,s=u*inX+v*inY,w=-u*inY+v*inX,t=Math.abs(w);if(s<-3||s>12||t>11)return z;if(t<1.75+.3*(noise(x,y,53)-.5)&&s<4.9)return 21.8;
  const n=fbm(x*.3,y*.3,3,55)-.5,h=21.8+(4.7+2*n)*smooth(s+1.4*n,-.1,1.5)*(1-smooth(t,4.6,10+2*n))-1.5*smooth(s,7,12);return lerp(z,Math.max(z,h),smooth(q.way,.1,1));});
const over=curve([[40.4,89.9,8.2],[44.4,88.8,8.65],[48.6,87.4,9.2],[52.8,85.5,9.85],[56.4,82.8,10.42]],.6);
k.touch((x,y,z)=>{for(const {a,d,top} of flights){const u=x-a[0],v=y-a[1],s=u*d[0]+v*d[1],t=Math.abs(u*d[1]-v*d[0]);if(s<-1.2||s>5||t>1.75)continue;return s<.2?top:s>3.8?top-2:top-s/2-.4;}return z;});
k.touch((x,y,z)=>x>52.8&&x<59.2&&y>104.1&&y<(x<57.8?106:104.4)||x>54.2&&x<57.9&&y>102.7&&y<104.2?-9.2:x>51.6&&x<60&&y>100.6&&y<=104.1?Math.max(z,-4.9+.5*noise(x,y,47)-1.5*smooth(y,103.2,104.1)):z);
k.lay(()=>{for(const {id,a,d,top} of flights)k.prop(id,'act2-cut-steps',[a[0]+d[0]*2,a[1]+d[1]*2],{face:[a[0]+d[0]*9,a[1]+d[1]*9],pad:false,airborne:true,floor:true,z:top-2.04});});
k.paint((x,y,a,m)=>{
  const q=nearest(bed,x,y);if(a.z<6&&nearest(over,x,y).d<4.6)return 'rock';if(q.d<1.3+a.noise*2.4&&a.deep>0)return a.noise>.02?'rock':'dirt';
  if(m==='path'&&y>72&&y<99&&x>24.5&&x<50.5&&a.z<2.4&&hash(Math.round(x/.8),Math.round(y/.8),57)<smooth(x,25,33))return a.noise>-.05?'rock':'dirt';
  if(m==='path'&&q.d<2.4)return 'rock';
  if(m==='path'&&nearest(over,x,y).d<5.4&&(x<44.6||x>50.6))return 'dirt';
  if(m==='path'||a.deep<0)return;
  if(k.bare(x,y)>.5+a.noise*.5&&(a.way>-.4||a.core>.5))return 'rock';
  if(ring(x,y,35.4,70.6,3.6)<1+a.noise)return a.noise>0?'rock':'dirt';});
// The road goes over on what the water left.
// Both roots go down under the road with a broken edge; the back is trodden a little hollow, and comes away in sheets toward the brinks.
const bedded=(body,h,line,shape)=>{for(const part of body.base.parts){const w=part.grid.width+1;part.over.forEach((v,i)=>{const [x,y]=shellVertex(part,i%w,(i/w)|0),q=nearest(line,x,y),to=shape(x,y,q,Math.min(q.m,q.total-q.m),h(x,y),v);
  if(v<part.under[i]){if(v>to){part.under[i]=+(part.under[i]-v+to).toFixed(2);part.over[i]=+to.toFixed(2);}return;} // the rim, where the rock closes
  if(v>to){part.over[i]=+to.toFixed(2);part.under[i]=+Math.min(part.under[i],to-.6).toFixed(2);}});}return body;};
k.rock(h=>{const [body]=[arch('road-bridge',h,{line:[[40.4,89.9,8.2],[44.4,88.8,8.65],[48.6,87.4,9.2],[52.8,85.5,9.85],[56.4,82.8,10.42]].map((p,i)=>[p[0],p[1],p[2]+.2,[2.2,2.5,2.6,2.5,2.2][i]]),floor:-1.4,opening:7.4,from:.2,to:.82,walk:true,rough:.8,cell:.55,seed:9})].flat();
  return [bedded(body,h,over,(x,y,q,end)=>{const root=smooth(end+1.9*(noise(x*.75,y*.75,41)-.5),.5,2.8),wide=2.05+.9*(noise(x*.42,y*.42,43)-.5)+.3*smooth(end,2,5),out=Math.max(0,q.d-wide);
    return q.row[2]+.03-1.15*(1-root)-.07*(1-smooth(q.d,.2,1.2))+.10*(fbm(x*.8,y*.8,2,45)-.5)*smooth(q.d,.7,1.5)-(out>0?.16+.16*Math.floor(out/.55)+out*lerp(2.6,.35,smooth(end,1.2,4)):0);})];});

const at3=(rows)=>[A,B,C].flatMap(([x,y])=>rows.map(([u,v,r,o])=>[x+u,y+v,r,o]));
k.corestones('fold-stones',{seed:12,rows:at3([[-5.2,-7.9,1.75,{on:-1.95,long:1.35,tall:.8,yaw:24,tip:.05,seed:3}],[-3,-6.7,.62,{on:-.35,long:1.4,tall:.6,yaw:70,tip:.1,seed:4}],[-6.7,-6.5,.45,{on:-.25,long:1.2,tall:.7,yaw:10,tip:0,seed:5}],[6.6,-7.4,1.25,{on:-.8,long:1.5,tall:.68,yaw:-12,tip:.04,seed:6}]])});
// Tors: a stack that is seen from everywhere, a rocking stone on the bald back, teeth along the rib.
k.corestones('tors',{seed:3,rows:[[9.2,40.8,1.7,{on:-.4,tall:.8,long:1.5,yaw:20,worn:1,ring:11,count:16}],[9.3,40.6,1.35,{on:1.95,tall:.85,long:1.3,yaw:75,tip:.1,worn:1,ring:11,count:16}],
  [8.6,24.6,3.2,{tall:.95,long:1.35,yaw:35,worn:1,ring:11,count:16}],[10.6,21,2.6,{tall:1.1,worn:1,ring:11,count:16}],[6.4,28.4,2.4],
  [58.2,60.8,2.1,{tall:1,split:true,yaw:30}],[56.2,58.7,.8,{on:-.35,tall:.7}],[55.6,65.8,1.7,{tall:.9}],[50.2,66.4,1.3],
  [77.6,43.4,2.1,{tall:1,split:true,yaw:62}],[74.2,40.8,1.2],[65.8,39.8,1.5,{tall:.8}],[66.2,39.6,1,{on:2,tall:.9}],[57.2,32.6,1.5],
  [79,103.6,2.4,{split:true,yaw:-20,tall:.9}],[82.2,101.4,1.4],[76.4,105.4,1.1],[93.6,62.2,1.5],[86.4,55,1.3]]});
// The bed is all block, no soil: one stone three times the rest where the fall lands.
k.corestones('bed-stones',{seed:17,rows:[[34.6,59.4,2.3,{on:-.5,tall:.8,yaw:40}],[48.6,75.6,1.5,{tall:.7}],[53.6,93.6,1.5,{tall:.7,yaw:20}],[38.6,75.2,1.2,{on:-.6,long:1.5,yaw:20}],[39.6,81.2,.9,{on:-.4}],[36.6,79.4,.6,{on:-.25}]],box:[26,52,54,102],where:(x,y)=>nearest(bed,x,y).d<2.8?.9:0,count:70,size:[.3,1.1],pile:.2});
// A river of blocks out of the north, black between the stones, down to the tarn.
const blocks=curve([[63,8.5],[67,13],[73,15.6],[77.4,17.6]],.6);
k.corestones('block-stream',{seed:29,box:[58,8,82,25],where:(x,y)=>1-smooth(nearest(blocks,x,y).d,2.4,4.4),count:46,size:[.5,2.2],pile:.3});
k.reefs('ribs',{strike:-34,gap:4.2,size:[.3,1],keep:.7,where:(x,y,z)=>x<26&&y>52&&y<86||x>42&&x<66&&y>44&&y<60||x>14&&x<46&&y>104&&y<113||x>78&&y>84&&y<98||x>66&&x<92&&y>8&&y<18?.8:0});
k.corestones('bed-nook',{seed:51,rows:[[22.4,102.6,1.5,{tall:.9}],[28.6,102.8,1.7,{long:1.5,tall:.8,yaw:15,split:true}],[31.6,102.6,.9]]});

// The same four things, three times. Two of the three only look it, and each of the two is wrong in one thing:
// at the first rock the stone turns its blank back to the road, at the second the pine leans the other way, back over the road.
const set=[['rock','act2-loop-rock',[-3.7,-2.7],0],['pine','act2-loop-pine',[4.1,-3.3],0],['cart','act2-loop-cart',[4,1.6],0],['sign','act2-signstone',[.7,-3.3],0]];
for(const [fold,at] of [['a',A],['b',B]])for(const [name,asset,[dx,dy],yaw] of set)
  k.prop(`shade-${name}-${fold}`,asset,[at[0]+dx,at[1]+dy],{yaw:fold==='a'&&name==='sign'?180:fold==='b'&&name==='pine'?180:yaw,state:{flag:'shade-'+fold,is:false}});
for(const [name,asset,[dx,dy],yaw] of set)k.prop(name+'-c',asset,[C[0]+dx,C[1]+dy],{yaw,...(name==='cart'&&{state:{flag:'sign',is:false}})});
k.prop('straw-shoe','act2-straw-shoe',[C[0]+1.7,C[1]-2.9],{yaw:35,pad:false});

k.prop('tally-first','act2-tally-one',[83,75.2],{yaw:.5});
k.prop('tally-a','act2-tally',[92.6,59.4],{face:[86,59]}).prop('tally-b','act2-tally',[87.2,56.2],{face:[92,59],scale:.8}).prop('tally-c','act2-tally',[86.8,59.8],{face:[92,58],scale:.74}).prop('tally-pine','act2-cliff-pine-b',[93.8,54.6],{face:[86,58],scale:1.5});
k.prop('pier-pine','act2-cloud-pine',[35.4,70]).prop('maple-tree','act3-maple-red',[73.6,47.2],{scale:1.2});
k.scatter({id:'bed',of:{washstones:45,rock_small:55},step:1.05,scale:[.8,1.5],way:[.3,99],slope:[0,50],limit:130,density:(x,y)=>nearest(bed,x,y).d<2.6?.6:0,veil:false});
k.lay(()=>k.prop('hole-door','cave-stone-gate-closed',[56,103,-9.2],{face:[56.2,112],pad:false,airborne:true,floor:true,z:-9.22}));
// The rock closes over it: a brow on the lintel, a shoulder at either side, and what has come down since.
const seat=(id,rows)=>k.rock(h=>corestones(id,h,{seed:61,rows:rows.map(([x,y,r,z,o])=>[x,y,r,{...o,on:z-h(x,y)}])}));
seat('door-brow',[[55.8,102.7,1.45,-5.95,{long:2.3,tall:.62,yaw:4,tip:.05,worn:.5}],[53.4,103.6,1.25,-9.5,{long:1.1,tall:1.75,yaw:70,tip:0,worn:.5}],[58.7,103.2,1.2,-9.5,{long:1.1,tall:1.8,yaw:100,tip:0,worn:.5}],
  [53.3,104.9,.5,-9.35,{long:1.4,yaw:30}],[54,105.3,.3,-9.3,{}],[52.9,105.6,.36,-9.3,{}]]);
// One of them has come down over the gully with its roots still on the bank: a way across, and a way under.
k.work('gully-log',[84.4,106.6],-2.6,{pine:['act2-fallen-pine']},{yaw:82,floor:true,calm:0});
k.prop('fork-cairn','land-round-cairn',[11.2,68.2]);
// Set down where the finished ground is most nearly level within a step or two.
const stand=(id,asset,[x,y],o)=>k.lay(()=>{let best=[9,x,y];for(let r=0;r<=2.1;r+=.3)for(let a=0;a<6.2;a+=.5){const u=x+r*Math.cos(a),v=y+r*Math.sin(a),h=[[.8,0],[-.8,0],[0,.8],[0,-.8],[.4,.4],[-.4,-.4]].map(([p,q])=>k.ground(u+p,v+q)),t=Math.max(...h)-Math.min(...h)+r*.12;if(t<best[0])best=[t,u,v];}k.prop(id,asset,[best[1],best[2]],{...o,pad:false});});
// Somebody drove stakes from the first rock through the white to the hole, and another row that goes down into the tarn and does not come out.
for(const [i,[x,y]] of [[15.4,104],[22.4,108.8],[29.6,106.8],[37,104.6],[43.6,102.4],[45.2,95.4],[55.4,97]].entries())stand('stake-'+i,'act2-mist-post',[x,y],{yaw:i*47});
for(const [i,[x,y]] of [[90.4,31.6],[86.8,30.6],[83.6,29.3],[80.6,28.2],[77.8,27.6]].entries())stand('tarn-stake-'+i,'act2-mist-post',[x,y],{yaw:20+i*31});
stand('nose-pine','act2-cliff-pine-a',[50.8,60.4],{face:[44,68],scale:1.15});stand('tarn-pine','act2-loop-pine',[84.6,33.4],{yaw:150,scale:.8});stand('tarn-iris','act2-irises',[84.6,24.2],{scale:1.2});stand('tarn-iris-b','act2-irises',[86.4,26.4],{});
k.prop('brow-bed','act2-hideaway',[25.2,103.4],{yaw:-10});
// The upper mouth: a hollow under the shoulder of the hill, a lintel of the same granite, timbers set in it by those who carried bells.
k.rock((h,{guard})=>{const [body]=[arch('mouth-brow',h,{guard,line:brow.map(p=>[...p]),floor:21.7,opening:4.1,from:.3,to:.7,rough:.8,cell:.55,seed:15})].flat(),line=curve(brow,.6);
  return [bedded(body,h,line,(x,y,q,end,g,v)=>{if(end<2.6||g>v-1.7&&Math.abs(q.m-q.total/2)>2)return g-.7;if(guard(x,y)>-1e3)return v;const root=smooth(end+1.2*(noise(x*.8,y*.8,51)-.5)*.6,2.5,3.6);return lerp(g-.5,v,root);})];});
k.lay(()=>k.prop('work-mouth','cave-timber-gateway',mouth(.7,0),{face:mouth(-9,0),pad:false,airborne:true,floor:true,z:21.78}));
k.prop('work-brace','cave-quarry-brace',[20.4,27.6],{face:[24,33]});
k.prop('rim-hoist','cave-hoist',[72.4,103],{face:[58,112]}).prop('rim-crate','cargo_crate',[75.4,101.6]).prop('camp-log','cut-log',[34.4,94.4],{yaw:20});
k.scatter({id:'ridge-pine',of:{pine_a:50,pine_b:50},step:3,scale:[.8,1.35],way:[1.8,20],slope:[0,44],limit:120,density:(x,y,a)=>a.z>4.6?.5:.12});
k.scatter({id:'hill-pine',of:{pine_a:50,pine_b:50},step:2.8,scale:[.9,1.4],way:[6,60],slope:[0,46],limit:150,density:(x,y,a)=>a.z>8?.6:a.z<0?.22:0});
k.scatter({id:'gully-pine',of:{pine_a:50,pine_b:50},step:2.4,scale:[.7,1.3],way:[1.8,40],slope:[0,46],limit:34,density:(x,y)=>x>70&&y>99?smooth(nearest(gully,x,y).d,2,4)*.75:0});
// Reeds stand round the tarn, dwarf bamboo on the slope under the first rock and over the two banks of the gully.
k.sow('reed',{poly:[[72,22],[84,15],[95,16],[95,33],[88,36],[72,34]],between:[-2.5,-.7],patch:.35});
k.sow('sasa',{poly:[[9,90],[16,92],[22,96],[30,97],[31,101],[20,105],[9,101]],patch:.4},{poly:[[9,70],[13,72],[15,82],[9,84]],patch:.35},{poly:[[72,113],[95,113],[95,107],[84,109]],patch:.4});
k.brush({density:1.1}).scree({density:1.2}).cover({density:.6});

const off=([x,y],dx,dy)=>[x+dx,y+dy];
k.anchors({start:[27.2,93.4],'first-rock':[28.6,92.4],exit:'exit-low','sign-a':off(A,.8,-1.9),'sign-b':off(B,.8,-1.9),sign:off(C,.8,-1.9),
  out:'exit-low','exit-low':[70.6,99.6,-5.2],'exit-high':[20.4,31.2],'trace-notches':[37.4,92.6],'trace-camp':[62.4,75.6],'trace-cart':off(C,2.2,2.8),tally:[89.4,59.4],'trace-ring':[34.4,72.6],'trace-stakes':[87.6,29.4]});
// One ridge, one front: what comes along it comes in a line, and falls a long way.
k.actor('road-hound',[46,88.2,8.9],{on:'road-bridge',kind:'hound',level:10,role:'A1',look:[32,92]}).actor('road-hound-b',[48.6,87.3,9.2],{on:'road-bridge',kind:'hound',level:10,role:'A1',look:[32,92]}).actor('road-boar',[59.4,79.6],{kind:'boar',level:10,role:'A1',look:[36,91]}).actor('road-crow',[57.6,80.6],{kind:'crow',level:10,role:'A1',look:[34,92]});
k.actor('fold-warden',[65.6,67.4],{kind:'warden',level:10,role:'B1',look:[66,76]}).actor('fold-warden-b',[63.8,71.8],{kind:'warden',level:10,role:'B1',look:[58,80]}).actor('fold-boar',[70.6,74.8],{kind:'boar',level:10,role:'B1',look:[58,80]}).actor('fold-ghost',[69.6,68.4],{kind:'ghost',level:10,role:'B1',look:[62,78]});
k.actor('mist-bat-a',[61.8,56.2],{kind:'bat',level:10,role:'M1',look:[66,66]}).actor('mist-bat-b',[60,55.2],{kind:'bat',level:10,role:'M1',look:[66,64]}).actor('mist-bat-c',[60.6,53.2],{kind:'bat',level:10,role:'M1',look:[66,62]});
k.actor('high-stag',[46,48.6],{kind:'stag',level:10,role:'C1',look:[58,54]}).actor('high-stag-b',[43.4,47],{kind:'stag',level:10,role:'C1',look:[56,53]}).actor('high-warden',[35.6,44.6],{kind:'warden',level:10,role:'C2',look:[46,48]}).actor('high-ghost',[37.2,41.2],{kind:'ghost',level:10,role:'C2',look:[42,46]});
k.spawn('shade-a/0',[25.4,89.4],{kind:'ghost',level:10,role:'S1'}).spawn('shade-a/1',[33,87.8],{kind:'ghost',level:10,role:'S1'});
k.spawn('shade-a/2',[29.4,86.2],{kind:'shade',level:10,role:'S1'});
k.spawn('shade-b/0',[63.4,70.2],{kind:'ghost',level:10,role:'S2'}).spawn('shade-b/1',[71,69],{kind:'shade',level:10,role:'S2'});
k.spawn('shade-b/2',[66.2,75.6],{kind:'ghost',level:10,role:'S2'});
k.spawn('cart/0',off(C,3.5,1.5),{kind:'minecart',level:11,elite:true,role:'S3'});
k.spawn('after-bell/0',[23.4,33.6],{kind:'picks',level:10,role:'S4'}).spawn('after-bell/1',[76.6,75.4],{kind:'lantern',level:10,role:'S4'}).spawn('after-bell/2',[83.6,85],{kind:'ghost',level:10,role:'S4'});
k.spawn('after-bell/3',[20.8,32],{kind:'picks',level:10,role:'S4'}).spawn('after-bell/4',[83,87.6],{kind:'hound',level:10,role:'S4'}).spawn('after-bell/5',[82,91.4],{kind:'lantern',level:10,role:'S4'});
k.rest([88,8,-1],{name:'안개 걷힌 자리',size:9});
k.walk('start','sign-a','sign-b','sign','exit-high').walk('sign','exit-low').walk('sign-b','tally');

await k.build();
