// 33장 · 물 빠진 갯길. The sea has gone out and left its floor shining. One can walk straight
// across, for a while. A stone weir, an islet with a shrine, the ribs of a boat; and above them
// all, under the cliff, the high road that people take who know what the water does next.
import {chapter,form} from '../act2-kit/kit.mjs';
import {wallrun} from '../landform/town.mjs';
import {fan} from '../landform/relief.mjs';
import {blockOf,skin} from '../act2-kit/cliff.mjs';
const {smooth,lerp,fbm,nearest,clamp}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:33,title:'물 빠진 갯길',size:[168,128],play:[8,16,160,120],campaign:{behaviors:{
  'weir-crab':wait(13,'hunt','weir'),'weir-crab-b':wait(12,'hunt','weir'),'weir-crab-c':wait(12,'hunt','weir'),'weir-lamp':wait(17,'hunt','weir'),'weir-crow':wait(17,'hunt','weir'),
  'isle-drowned':wait(11,'hunt','isle'),'isle-drowned-b':wait(11,'hunt','isle'),'isle-ghost':keep('isle',12),'isle-crab':wait(12,'hunt','isle'),
  'bones-crab':wait(12,'hunt','bones'),'bones-crab-b':wait(12,'hunt','bones'),'bones-human':keep('bones',13),'bones-lamp':wait(16,'hunt','bones'),
  'bar-crab':wait(11),'bar-crab-b':wait(11),'high-hound':wait(13,'hunt','high'),'high-human':keep('nook',14)}}});

k.sea({levels:{low:-.02,rising:.44,full:1.12},open:[123,111]});
k.mass([[60,0,17],[110,0,18],[150,0,15],[168,0,13],[168,30,11],[0,20,-3],[0,44,-2.4],[2,54,-2],[30,52,3.4],[70,46,3.6],[110,46,4.2],[142,46,5],[168,50,6.5],[70,57,.5],[110,57,.6],[136,57,3],[0,74,-2.8],[24,74,-1.4],[80,72,.3],[120,74,.35],[150,74,3.8],[168,74,5],[166,86,2],[168,97,-2.8],[0,100,-3.4],[24,100,-2],[60,98,.18],[90,98,.3],[126,100,.4],[142,102,.1],[160,108,-2.4],[0,128,-5],[40,128,-3],[84,128,-1.8],[128,128,-2],[168,128,-5]]);
k.grain({relief:1,swell:.5,rib:.9,bed:.45});

// The cliff. Noses stand out to the south, coves are let in between them, joints open into chimneys, and in one place a whole valley ends in the air.
const edge=[[7,-6],[5,6],[8,14],[5,22],[6,30],[10,35.4],[16,38.6],[24,36.2],[31,38.4],[38,36],[44,37],[51,34.6],[58,33],[64,34.6],[70,32.6],[76,31],[81.6,33],[85.6,37.4],[90.6,37.6],[94.6,33],[100.4,28.8],[108,28.4],[114,32],[117.6,38],[122.6,39.4],[125.6,35],[128.4,31.4],[133,33.6],[137.6,39.6],[143,44.4],[149,45],[155,41.6],[161,37],[168,33]];
const glen=[[60,-2,22,3],[60,8,16.4,4],[59,15,14.4,6],[58.6,22,13.3,8.6],[59,28,13.2,6],[59.4,32,13,2.6],[59.4,36,12.8,2.2]];
const chimneys=[[42.4,1.1,5],[72.6,1.3,6],[97,1,5],[111.4,1.2,5],[140.6,1.1,5]];
const seen=new Map(),inland=(x,y)=>{const key=x*1e4+y;let d=seen.get(key);if(d===undefined){const n=nearest(edge,x,y);seen.set(key,d=-n.side*n.d);}return -d;};
k.form((x,y,z,c)=>{
  if(y>52)return z;
  let d=inland(x,y)+(fbm(x*.11,y*.11,3,33)-.5)*3.4+(c.ridged(x*.21,y*.21,2,35)-.5)*1.8;
  for(const [at,half,deep] of chimneys)d-=deep*(1-smooth(Math.abs(x-at+(fbm(y*.2,at,2,9)-.5)*3),half*.4,half+.9));
  if(d<-3)return z;
  const low=smooth(x,134,160),top=15.6-low*2.6+(fbm(x*.06,y*.06,3,41)-.5)*5.2+.2*Math.max(0,d-4)-3*(1-smooth(x,8,30));
  // It goes up in beds: two harder ones stand out as ledges, a stride wide here, a whole pasture for goats there, and pinch out.
  const wide=q=>.3+3.4*smooth(fbm(x*.075+q*7,y*.03,2,47+q),.42,.66),a=wide(1),b=wide(2),one=Math.min(top-1,8.5+(fbm(x*.05,3,2,49)-.5)*1.6),two=Math.min(top-.4,12.5+(fbm(x*.05,9,2,49)-.5)*1.4);
  const up=z+(one-z)*smooth(d,-2.3,-1)+(two-one)*smooth(d,-1+a,.1+a)+(top-two)*smooth(d,.1+a+b,1.2+a+b);
  z=Math.max(z,up);
  const v=nearest(glen,x,y);if(v.d<26&&d>-1.5){if(y<31)z=lerp(z,Math.max(z,v.row[2]+.05*v.d),smooth(d,1.4,2.4)*(1-smooth(v.d,v.row[3]+1,v.row[3]+4)));const e=v.d-v.row[3]+(fbm(x*.16,y*.16,3,51)-.5)*2.6;z=Math.min(z,v.row[2]+.05*v.d+Math.max(0,e)*1.55);}
  return z;
});
// Under the high road the land ends a second time, lower: a bench the old sea cut, bitten into bays.
const brink=[[62,48],[67,51.4],[73,49],[79,53.6],[86,52],[91,48.6],[97,48],[103,50.6],[108,54.6],[114,50.4],[121,51.4],[127,53],[132,52.4],[137,54],[141,58]];
k.form((x,y,z,c)=>{if(x<62||x>141||y<44||y>62)return z;const n=nearest(brink,x,y),d=n.side*n.d+(fbm(x*.17,y*.17,3,61)-.5)*3.2,t=smooth(x,62,66)*(1-smooth(x,136,141));return lerp(z,lerp(Math.min(z,.9),Math.max(z,3.4+(fbm(x*.12,y*.12,2,63)-.5)*1.2),smooth(d,-1.1,1.1)),t*smooth(y,44,48)*(1-smooth(y,58,62)));});
// At the end of the road from the camp the land breaks off, and the road goes down through the break to the mud.
const lip=[[131,52.2],[136.6,53.8],[140.6,57.4],[144.6,58.8],[147.6,60.6],[147.8,64],[148.6,67.6],[147.2,72],[144.6,76],[139.6,79.4]];
k.form((x,y,z,c)=>{if(x<134||x>158||y<52||y>83)return z;const n=nearest(lip,x,y),d=n.side*n.d+(fbm(x*.23,y*.23,3,65)-.5)*2.4,t=smooth(x,134,139)*(1-smooth(y,77,81))*(1-smooth(d,5,10)),
  steps=lerp(.34+(fbm(x*.2,y*.2,2,67)-.5)*.3,2.2,smooth(d,-1.5,-.7))+1.7*smooth(d,.2+1.6*fbm(x*.13,y*.13,2,69),1+1.6*fbm(x*.13,y*.13,2,69));
  return lerp(z,d>1.6?Math.max(z,steps):steps,t);});
// The back of rock beside that cut, where the old pine holds on.
k.form((x,y,z)=>{const u=(x-145.4)/3.6,v=(y-56.2)/2.5,q=Math.hypot(u,v)+(fbm(x*.3,y*.3,3,66)-.5)*.5;return q>1?z:Math.max(z,3.9+1.7*smooth(1-q,0,.34)+.5*smooth(1-q,.42,.62));});
// The west end is the oldest rock: gnawed back into a notch, one joint opened to the sea.
const west=[[19,58],[16.4,53],[12.6,50.6],[14.6,47.4],[11.4,45.4],[12.8,41.6],[9.6,38.4],[11.6,34]],slot=[[1,48],[7,46.4],[12.4,47.6],[16,46.6]];
k.form((x,y,z,c)=>{if(x>22||y<33||y>60)return z;const n=nearest(west,x,y),d=-n.side*n.d+(fbm(x*.21,y*.21,3,73)-.5)*3,e=nearest(slot,x,y),t=smooth(y,33,37)*(1-smooth(y,56,60)),
  floor=1.5-.24*Math.max(0,-d-2)-.03*d*d*(d<0)+(fbm(x*.3,y*.3,3,77)-.5)*1.7,face=lerp(floor,4.2,smooth(d,-1.2,-.3))+3.6*smooth(d,.3+1.9*fbm(x*.15,y*.15,2,79),1.2+1.9*fbm(x*.15,y*.15,2,79));
  z=lerp(z,d<0?Math.min(z,face):Math.max(Math.min(z,face+1),z*.0+face),t*(1-smooth(d,3,6)));return lerp(z,Math.min(z,-1.3+.12*Math.max(0,x-6)),(1-smooth(e.d+(fbm(x*.3,y*.3,2,81)-.5)*1.1,.8,1.7))*(1-smooth(x,13,17)));});
// Between the climb and the fall of the spring the shore is bitten in too.
const bite=[[46.6,66],[48.6,60],[49.8,55.4],[53,53],[57.4,54.4]];
k.form((x,y,z)=>{if(x<44||x>58||y<49||y>68)return z;const n=nearest(bite,x,y),d=n.side*n.d+(fbm(x*.25,y*.25,3,68)-.5)*2;return lerp(z,Math.min(z,.5),smooth(-d,-.3,1)*(1-smooth(-d,8,11)));});
// 기운 너럭바위: one bed of the cliff, tipped, that goes up out of the flat to a broken western edge. Sheets of it have gone, each to the next joint.
const slab=[[51,83],[55,90],[53,99],[45,102.6],[36,101],[33.4,93],[34,85],[41,81.6]];
k.form((x,y,z,c)=>{const q=form.polygonDistance(slab,x,y)+(fbm(x*.2,y*.2,3,71)-.5)*2.6;if(q>3)return z;
  const s=54-x+.16*(y-92),up=.62+Math.max(0,s-1.5)*.17+(fbm(x*.10,y*.10,2,75)-.5)*.5;
  return lerp(z,Math.max(z,up),1-smooth(q,-.7,smooth(x,40,50)*1.6+.5));});
// 층바위: the same beds lying flat, in low steps one hops from one to another.
const flags=[[114,92],[121,88.6],[131,93],[132,101],[125,106.6],[116,105]];
k.form((x,y,z,c)=>{const q=form.polygonDistance(flags,x,y)+(fbm(x*.22,y*.22,3,81)-.5)*4.6+(c.ridged(x*.16,y*.16,2,82)-.5)*2;if(q>1.2)return z;const v=(fbm(x*.085+y*.05,y*.10,3,83)-.30)*6+(y-98)*-.07,i=Math.floor(v),h=.95+(i+smooth(v-i,.84,.99))*.55;return lerp(z,Math.max(z,Math.max(.7,Math.min(2.6,h))),1-smooth(q,-.5,.6));});
// The same beds once more, tipped, where they come up through the mud: a long back that sinks into it northward, a broken front to the sea, blocks at its foot.
// [x, y, length, width, height, yaw, blocks]
const scars=[[104.4,82.8,16,6.4,1.8,12,8],[100.4,93.6,7.4,3.6,1.2,-10,3],[139.4,121,19,7,1.9,10,8],[73,122.4,12,5,1.5,24,5],[83,99.4,8,4,1.15,8,3],[134.4,73.6,9,4.4,1.5,22,5],[80.4,61.4,9.6,4,1.55,-6,4],[62.6,86,7,3.4,1.2,20,3]];
const scarAt=([cx,cy,len,wide,high,yaw],x,y)=>{const a=yaw*Math.PI/180,X=x-cx,Y=y-cy,u=X*Math.cos(a)+Y*Math.sin(a),v=-X*Math.sin(a)+Y*Math.cos(a);if(Math.abs(u)>len*.75||Math.abs(v)>wide*1.3)return null;
  const j=u/2.7+(fbm(u*.2,cx,2,87)-.5)*1.4,i=Math.floor(j),back=q=>form.hash(i+q*31,Math.round(cx),871)*1.5+(fbm(x*.4,y*.4,2,89+q)-.5)*1.3,front=wide*.36-back(1),w=v+(fbm(x*.13,y*.13,2,85)-.5)*1.8,e=Math.abs(u)/(len*.5)+(fbm(x*.18,y*.18,3,86)-.5)*.7;
  const crack=1-.42*(1-smooth(Math.abs(j-i-.5),.08,.2)),leaf=h=>{const t=h/.55,f=Math.floor(t);return lerp(h,(f+smooth(t-f,.6,.96))*.55,.75);};
  return {u,v,front,wide,e,h:crack*leaf(high*(.62*(1-smooth(w,front-.2,front+.7))+.38*(1-smooth(w,front-1.5-back(2),front-.7-back(2))))*(1-smooth(-w,wide*.02,wide*.72))*(1-smooth(e,.62,1.04)))};};
k.form((x,y,z)=>{for(const s of scars){const q=scarAt(s,x,y);if(q&&q.h>.04)z=Math.max(z,.12+q.h+(fbm(x*.35,y*.35,2,88)-.5)*.3*Math.min(1,q.h));}return z;});
// 자갈부리: shingle the winter seas have thrown up, hooked at the end.
const spit=[[148,90,2.9,3],[153.4,97,2.5,2.4],[154,104,2.2,2],[149.4,110.4,2,1.8],[142,114,1.8,1.7],[134,115,1.5,1.6],[127,113.4,1.1,1.2]];
k.form((x,y,z)=>{const n=nearest(spit,x,y);if(n.d>9)return z;const sea=n.side>0,run=sea?6.5:4.2,t=1-smooth(n.d+(fbm(x*.25,y*.25,2,91)-.5)*1.2,n.row[3]*.6,n.row[3]+run);return Math.max(z,lerp(z,n.row[2]+(.34*Math.abs(Math.sin(n.d*1.05+fbm(x*.12,y*.12,2,92)*2))**.7-.17)*smooth(n.d,.8,2),t));});
const stone=(x,y)=>1-Math.min(smooth(Math.min(form.polygonDistance(slab,x,y),form.polygonDistance(flags,x,y)),.6,2.6),...scars.map(s=>{const q=scarAt(s,x,y);return q&&q.h>.05?0:1;}),...k.plan.pads.map(({at:[a,b],r})=>smooth(Math.hypot(x-a,y-b),r+.9,r+2.4)));
k.erode({where:(x,y)=>smooth(y,2,8)*(1-smooth(y,60,66))*smooth(x,10,16),deep:3.2,force:.8,least:7,spread:.7,beds:{thick:2.2,hard:.12,soft:1,dip:[.05,-.03],fold:2.4}});

k.form(fan({at:[111.4,34.6],r:10,rise:2.4,to:92,open:130}));
k.shelf('gate',[153,60.4,4.1],{r:3.4,lip:2.4}).shelf('isle',[94.4,64.6,2.9],{shape:[{line:[[89,66,4.6],[95,63.4,6.0],[100.6,65.2,4.6]]}],lip:3.4});
k.shelf('bones',[57,71,.64],{shape:[{line:[[50,72.4,4.6],[58,70.6,6.2],[66,71.6,4.4]]}],lip:7}).shelf('bar',[102,106,1.5],{shape:[{line:[[93,104.4,3.2],[102,106.4,4.6],[111,105.6,3.2]]}],lip:7});
k.shelf('nook',[74,39,5.8],{shape:[{line:[[69,39.6,3.4],[75,38.4,4.4],[80,39.4,3]]}],lip:3.4}).shelf('high',[37,44.4,4.8],{shape:[{line:[[32,46,4],[38,44,5.4],[44,43.6,4]]}],lip:3.6});
// Off the road.
k.shelf('hut',[139,86,2.4],{shape:[{line:[[134,86,3.6],[143,86.6,4.4]]}],lip:6}).shelf('skerry',[70,115,1.7],{shape:[{line:[[65,115.6,2.6],[74,114.6,3]]}],lip:5}).shelf('oyster',[73,82.6,.42],{shape:[{line:[[67,82,3],[79,82.4,3]]}],lip:4}).shelf('ledge',[128,38.6,9.4],{r:2.8,lip:2}).shelf('grot',[107,33.6,5.6],{shape:[{line:[[103.6,33,2.4],[110,33.6,2.6]]}],lip:2}).shelf('west-rock',[17,43,8.2],{r:3,lip:4});
k.trail('hut-way',[[152.6,63.4,4.1,1.8],[151.6,68,3.9,1.1],[150.6,73,3.4,1.5],[147,78.4,2.9,1],[143,82,2.5,1.6],[140,83,2.4]],{half:1.5,shoulder:2}).trail('hut-out',[[134,87.4,2.2],[128,90.6,1.1,1],[121,97,1.35,.8],[115,101.4,1.25,.9],[111,104,1.4]],{half:1.5,shoulder:1.6}).trail('oyster-way',[[76,72.4,.24],[74,78,.36]],{half:1.8,shoulder:3}).trail('skerry-way',[[92,103.6,1.4],[84,108,.72],[78,112,.9]],{half:1.6,shoulder:2.4}).trail('rock-way',[[31,46.4,4.8],[26.6,46,5.5],[22.8,45,6.9],[19,44,8]],{half:1.1,shoulder:1.4});
k.trail('ledge-way',[[140,49.6,4.1],[138,45,5.6],[134,41,8],[130.6,39.4,9.2]],{half:1.1,shoulder:1.2});
// 벼랑 위: up the east shoulder through the pines, along the edge from nose to nose, down a chimney to the ledge, or on into the hidden valley and out by its stair.
k.shelf('glen',[62,23.4,13.4],{shape:[{line:[[63.4,20,2.6],[63.6,25,2.8]]}],lip:1.6,free:true}).shelf('nose',[88,32.4,16.4],{r:3,lip:1.6,free:true}).shelf('look',[119.6,33.4,16],{shape:[{line:[[117.6,30.6,3.6],[121.4,35,2.8]]}],lip:1.6,free:true});
k.trail('glen-stair',[[52.6,43.6,5.1],[49.4,40,6],[47.8,36,7.7],[48.4,31.8,9.6],[51,28,11.5,1.5],[55.4,25.4,13.35,1.6]],{half:1.3,shoulder:1.7,free:true,paved:true}).trail('glen-out',[[63.8,22.9,13.4],[66.4,22.7,13.8],[69.6,22,15],[74,24,16.2],[80,27.4,16.8],[85,30,16.6]],{half:1.2,shoulder:1.2,free:true});
k.trail('top',[[84,29.4,16.6],[90,28,17],[95.6,24.4,17.4],[102,22.6,17.6],[109,23,17.4],[114,25.8,16.8],[119.6,26.4,16.1],[125,27.6,16]],{half:1.3,shoulder:1.4,free:true}).trail('top-east',[[121,31.6,16],[125,27.6,16],[131,25,15.8],[136,25.4,15.8,1],[141,29.4,15.5,.9],[146,35,14.9,1.8],[150.6,37.6,13.5,.9],[155.4,41.4,10.9,1.1],[157.4,47.4,7.8],[155.8,53.6,5.6],[153,57,4.2]],{half:1.4,shoulder:.8,free:true});
k.trail('chimney',[[130.4,25.6,15.8],[134,28,14.6],[134.8,31.8,12.8],[132,35.2,10.9],[129.6,37,9.6]],{half:1.05,shoulder:.9,free:true});
// Beyond the ribs: up the tipped slab, over the ford, through the rock door, to the skerry.
k.trail('slab-way',[[49.6,75.6,.66],[48,79.6,.74],[48.4,84,.95],[46,88,1.5]],{half:1.3,shoulder:1.6}).trail('door-way',[[45,97,1.9],[47.4,102.4,.85],[52,106.2,.74],[55,110,.8],[56.4,114.6,.9],[61,116.4,1.3]],{half:1.4,shoulder:1.6});
k.trail('pine-way',[[142.6,83.6,2.5],[147,86,2.9,.8],[151,91,2.8,1],[153,95,2.55,.7]],{half:1.2,shoulder:1.8}).trail('spit-way',[[134.4,115,1.5,.9],[128.6,113.6,1.05,.8],[125,111.8,.85],[119,109,.74],[112,106.4,1.3]],{half:1.2,shoulder:1.8});
k.trail('grot-way',[[108,42.6,5.2],[107.4,38,5.5]],{half:1.4,shoulder:1.6});
k.trail('road',[[158,63,5.0],[153,60.6,4.1],[150,61,3.8,1.6],[146.4,62.2,2.1,1.3],[142.6,63.4,.6,1.9],[138,64.4,.3,2.6],[131,65.6,.24]],{half:2,shoulder:1.1,paved:true});
// The floor of the sea: nothing to follow but the hardest sand.
k.trail('flat',[[131,65.6,.24],[122,68.4,.16],[113,69,.14],[105,68.2,.3],[101.4,66.4,2.2]],{half:3.4,shoulder:4}).trail('flat-west',[[87.6,66.8,2.2],[83.4,68.4,.3],[76,70.4,.16],[69,71.4,.44],[62,71,.64]],{half:3.2,shoulder:4});
k.trail('climb',[[52,69.6,.66],[48,63,1.5,1.5],[45.6,56.4,3.0,1],[43.4,51,4.3,1.4],[39,45,4.8]],{half:2,shoulder:1.6,paved:true}).trail('west',[[33.6,46.4,4.8],[27,49.6,4.2],[20.6,50.6,4.0]],{half:2,shoulder:1.6,paved:true});
// 윗길. Always dry; longer, narrow, and other things use it. It goes out round every nose.
k.trail('high-a',[[153.4,57.4,4.2,1.7],[149.4,54,4.5,1],[145.6,52.2,4.4,1.3],[141,50.8,4.2],[136.6,48.4,4.4,1],[132,46.6,4.6],[125,46.6,4.8],[119,45.6,5.0],[108,42.6,5.2,1.9],[97,41.6,5.4,1.1],[90,43.4,5.5],[84,42.6,5.7],[78,39.8,5.8]],{half:1.7,shoulder:1.5}).trail('high-b',[[70,40,5.8],[64,42,5.4],[58.6,42.8,5.05],[53,43.4,5.1],[46,44,4.8]],{half:1.7,shoulder:1.5});
// 노둣길: stones set for the hour between. From the islet to the high road, and from the ribs.
k.trail('stones-isle',[[96,60,2.6],[97.4,55.4,.92],[98,50.4,.94],[98,46,3.4],[97.6,42.4,5.3]],{half:1.5,shoulder:1.6}).trail('stones-bar',[[96,101.4,1.4],[95,94,.76],[94.4,86,.74],[94,78,.76],[93.6,70.6,2.5]],{half:1.6,shoulder:2.4});
// Sweet water. It keeps the valley green, jumps, is waded on the high road, and is lost in the first creek.
k.beck('spring',[[60,6,16,1,3],[59.6,11,14.7,1.1,2.6],[59,16,14.7,1.4,2.2],[58.4,18.6,13.05,1.5,2],[58.4,24,13.05,2.1,2],[59.2,30.4,13.05,1.2,1.8],[59.6,34.6,4.95,2.6,2],[59,39,4.95,2.1,1.8],[58.4,45.4,4.95,1.5,1.6],[59.2,48.6,2.6,1.6,1.6],[60.4,52.4,2.6,1.5,1.6],[61.4,56,.3,1.6,2]],{depth:.34});
// Joints the sea has bored out to its own level: long wells in the bare stone, each with one end one can walk down by.
const wells=[[[121,97.8],[128.4,100.4],.95],[[121.6,93.2],[115.4,91.6],.85],[[118.6,103.2],[125,105],.75],[[52.4,86.6],[50.4,93],.85],[[47.6,99.6],[50.6,94.8],.8]];

// What the ebb has cut: one drowned valley to the west, and trees of creeks that empty into it and to the south.
const channels=[[[[0,68],[14,64],[25,67],[28,78],[25,94],[18,114]],-2.6,3.6,5]];
k.touch((x,y,z,q)=>{
  for(const [line,deep,half,soft] of channels){const n=nearest(line,x,y),e=(fbm(x*.1,y*.1,3,33)-.5)*4,t=1-smooth(n.d+e,half,half+soft);if(t>0&&q.way>.3&&z<3)z=lerp(z,Math.min(z,deep),t*(1-stone(x,y)));}
  // Ripples a hand high.
  const flat=(1-smooth(Math.abs(z-.2),.5,.95))*smooth(y,56,62)*(1-stone(x,y));if(flat>0&&q.way>0){const w=fbm(x*.05,y*.05,3,8)*9;z+=flat*(.05*Math.sin((y*.9+x*.32+w)*1.05)+(fbm(x*.17,y*.17,3,12)-.5)*.26);}
  return z;
});
k.creeks('web',[
  {line:[[86,127],[87,117],[82,108],[82,98],[90,90],[100,83],[111,84.6],[122,85],[133,81]],half:3.0,deep:1.9},
  {line:[[26,78],[38,79],[52,81],[61,90],[69,96],[78,92]],half:2.4,deep:1.6},
  {line:[[116,126],[120,118],[125,110.6],[134,106],[143,104],[147,97]],half:2.5,deep:1.5},
  {line:[[28,108],[42,107],[54,103.4],[64,105],[74,104]],half:2.1,deep:1.5},
  {line:[[34,72],[41,73],[50,62],[62,57],[76,57.6],[86,58]],half:2.0,deep:1.3},
  {line:[[116,80],[121,66],[119,60],[128,60]],half:1.7,deep:1.0}],{wind:3.6,wave:22,every:8,bank:2.2,levee:.16,keep:.6,rise:.026,box:[6,55,160,126]});
// They leave the two tables of bare stone alone.
const web=k.plan.touches.pop();k.touch((x,y,z,q)=>lerp(web(x,y,z,q),z,stone(x,y)));
// Sand the ebb has combed into long backs, steep on the side it ran to, with the water it left lying behind each; and two guts that cross the way.
const bars=[[[[136,71.4],[128,71.2],[121,69.8],[115,66.6],[111.4,63.6]],.46,1.9],[[[131,61.6],[125,63.4],[118,62.2],[112,58.8]],.5,1.6],[[[86,74],[81.6,73],[76.6,74.4],[71,77.8]],.5,1.8],[[[86,63.8],[79,66],[71,66.4],[64,63.6]],.45,1.6],[[[122,85.6],[117,88.6],[112,91.4],[107,92.4]],.46,1.8],[[[90,102.6],[84,105.4],[77,105.6],[70,101.6]],.55,2],[[[91,109.4],[84,111.8],[77,111]],.45,1.6],[[[132,86],[126,84.4],[121,81]],.5,1.7],[[[147,101],[141,99],[135,97.6]],.5,1.6]],
  guts=[[[[131,57.6],[127,60],[123.6,63.4],[120.6,66.4],[119.6,69],[118.8,71.6],[117.8,74.8]],.7,1.5],[[[84.6,57.4],[80.6,63],[77.2,66.6],[77.4,70],[80.6,74],[82.4,79],[86,84.4]],.8,1.4],[[[133,81],[138,77.6],[138.6,72.6],[139.4,68.6],[141.4,65.6]],1.3,.55]].map(([l,a,b])=>[form.curve(l.map((p,i)=>[...p,a+(b-a)*i/(l.length-1)]),.6)]);
// What falls over the broken front of a scar digs a trough before it.
k.touch((x,y,z,q)=>{if(q.way<.2||z<-.3)return z;for(const s of scars.slice(0,6)){const g=scarAt(s,x,y);if(!g)continue;const v=g.v-g.front;z=lerp(z,Math.min(z,-.36),smooth(v,.5,1.3)*(1-smooth(v,1.9,3.6))*(1-smooth(g.e,.35,.72))*smooth(q.way,.3,1.6));}return z;});
k.touch((x,y,z,q)=>{if(z<0)return z;for(const [a,b,half] of wells){const n=nearest([a,b],x,y);if(n.d>half+2)continue;const e=n.d+(fbm(x*.33,y*.33,3,103)-.5)*1.1;z=lerp(z,Math.min(z,lerp(z,-.36,clamp(n.m/3.8))),(1-smooth(e,half*.6,half+.7))*smooth(q.way,.1,1));}return z;});
const paces=k.plan.trails.filter(t=>/^flat|^road/.test(t.id)).map(t=>form.curve(t.points.map(p=>p.slice(0,3)),.75));
k.touch((x,y,z,q)=>{if(y<55||z>1||z<-.9||q.way<-9)return z;const free=1-stone(x,y);if(free<=0)return z;const on=smooth(q.way,-1.6,.6);
  for(const [line,h,half] of bars){const n=nearest(line,x,y);if(n.d>half+4)continue;const s=n.side*n.d+(fbm(x*.16,y*.16,3,93)-.5)*1.5,end=smooth(Math.min(n.m,n.total-n.m),0,4.5)*free*(.45+.55*on);
    // s>0: the gentle side. The lee side falls to a trough.
    const back=s>0?1-smooth(s,.3,half+1.2):1-smooth(-s,.2,1.15),low=smooth(-s,.6,1.5)*(1-smooth(-s,2,3.7));
    z=lerp(z,Math.max(z,.14+h*(.85+.3*fbm(x*.2,y*.2,2,95))),back*end);z=lerp(z,Math.min(z,q.way>1?-.12:-.05),low*end);}
  for(const [line] of guts){const n=nearest(line,x,y),half=n.row[2];if(n.d>half+3)continue;const cross=Math.min(...paces.map(p=>nearest(p,x,y).d)),e=n.d+(fbm(x*.3,y*.3,2,99)-.5)*.7,bed=lerp(-.05,-.38,smooth(cross,1.5,2.7));
    const bank=.42*smooth(e,half+.4,half+1.1)*(1-smooth(e,half+1.2,half+3))*smooth(q.way,.4,1.6);z=lerp(z+bank*free,Math.min(z,bed),(1-smooth(e,half*.75,half+.75))*free);}
  return z;});
const ledges=[[[30,46],[45,43]],[[88,65],[101,64.4]],[[64,115.6],[75,114.4]]];
k.paint((x,y,q,m)=>{const d=y<50?inland(x,y):-9,crown=d>-1&&d<2.6+q.noise*5&&q.z>10,s=form.polygonDistance(slab,x,y);
  if(q.slope>34||crown&&q.way>-.2)return 'rock';if(s<0||form.polygonDistance(flags,x,y)<.6&&q.z>.55||scars.some(r=>(scarAt(r,x,y)?.h??0)>.16))return 'rock';
  if(x>134&&x<152&&y>52&&y<80&&q.way>-.3&&Math.abs(nearest(lip,x,y).d)<2.6+q.noise*3||Math.hypot((x-145.4)/3.4,(y-56.2)/2.4)<1&&q.way>0||x<19&&y>34&&y<58&&q.way>.2&&q.z<8+q.noise*2)return 'rock';
  // Where people stop, the floor is the rock itself, with turf in its hollows.
  const tread=q.core<q.half*.8,open=fbm(x*.13,y*.13,3,97);
  if(!tread&&(form.nearest(ledges[0],x,y).d<7||form.nearest(ledges[1],x,y).d<6.4||form.nearest(ledges[2],x,y).d<6)&&open>.44)return 'rock';
  if(!tread&&x>60&&x<142&&y>43&&y<58&&q.z>1.6&&open>.52)return 'rock';
  if(y>87&&nearest(spit,x,y).d<nearest(spit,x,y).row[3]+2.5&&q.way>-.4&&x<158)return 'dirt';
  return q.z<.62?'dirt':q.z<1.5?'dirt':q.way<1.2&&q.core>1?m:q.way<1.2?'path':m;});

// The cliff in its beds; stacks that were once part of it; the tipped slab in leaves as thin as a book.
k.cliffs('wall',{levels:[8.4,12.4],bed:.92,joint:3.6,bold:1.5,crown:1.2,talus:1,notch:[4.6,6.4,.8],gaps:[[52.6,28,4.4],[128,38.6,4],[134,41,3],[17,43,4.4],[22.6,46.8,5.4]],where:(x,y)=>y<50,needles:[
  {at:[22,86],r:3.6,top:9,long:1.3,yaw:20,foot:-1.6},{at:[17,95],r:2.4,top:5.4,long:1.5,yaw:60},{at:[11,83],r:1.9,top:3.2,long:1.4},{at:[58,123.4],r:2.4,top:5.4,long:1.4,yaw:100},{at:[45,119],r:2,top:6.4,long:1.4,yaw:80},{at:[40,113],r:1.6,top:3,long:1.6,yaw:80},{at:[10,54],r:3,top:7,long:1.4,yaw:-20},
  {at:[85.8,56.8],r:2.2,top:5.2,long:1.5,yaw:14,foot:.6}]});
k.cliffs('book',{levels:[2.4],min:2.2,steep:42,bed:.30,soft:.4,joint:3,bold:.7,crown:.3,talus:.8,where:(x,y)=>x<44&&y>79&&y<106});
// Out of the great joint west of the mullet watch a piece of the cliff has come down over the high road to the sand. It lies as it fell, one stone far bigger than the rest.
k.rock((h,c)=>{const run=form.curve([[111.4,35,1],[111.8,39,2.4],[111,47.5,3.4],[110.4,52,4.6],[112,57.4,6]],.5),rows=[[108.6,50.4,2.7],[114.6,48.6,1.7],[111.8,37.6,1.5],[107.6,57.4,1.9],[115.4,56.6,1.6]],out=[];
  for(let i=0;i<900&&rows.length<72;i++){const p=run[Math.floor(form.hash(i,1,333)*run.length)],a=form.hash(i,2,333)*6.283,q=p[2]*Math.sqrt(form.hash(i,3,333)),x=p[0]+Math.cos(a)*q*1.3,y=p[1]+Math.sin(a)*q,r=.32+1.0*form.hash(i,4,333)**2;if(rows.every(([m,n,s])=>Math.hypot(m-x,n-y)>(s+r)*.74))rows.push([x,y,r]);}
  rows.forEach(([x,y,r],i)=>{if(c.clear(x,y,r+.5))out.push(blockOf(x,y,h(x,y),r,3300+i,{tall:r>1.4?1.05:.8}));});return [skin('fall',out,{})];});
// The edges of the leaves, one behind another up the slab.
k.reefs('leaves',{strike:97,gap:2.7,size:[.22,.62],sweep:.12,keep:.5,where:(x,y)=>form.polygonDistance(slab,x,y)<-1.2?1:0});
k.arch('door',{line:[[46.4,112,5.4,2.8],[51,110.6,7.6,2.2],[57,110,8.2,2.2],[63,109,5,3]],floor:.8,opening:4.4,from:.27,to:.73,rough:1.1});
k.shelter('brow',{line:[[100,31.2],[104.6,29.8],[108.6,30]],out:4.4,back:3,clear:3.6,rise:1.2,thick:2.4});
k.rock((h,c)=>{const rows=[[7.4,49.4,2],[4.8,43,1.5],[9.4,51.8,1.1],[6.4,52.6,.8],[8.4,43.4,1],[5.8,40,1.2],[146.2,65.4,1.1],[145.6,69.8,1.5],[143.9,71.4,.8],[146.4,73.2,.7]],out=[];
  scars.forEach(([cx,cy,len,wide,high,yaw,count],q)=>{const a=yaw*Math.PI/180,m=(form.hash(q,1,77)-.5)*len*.5;for(let i=0;i<count;i++){const u=m+(form.hash(q,i+2,78)-.5)*len*.55,v=wide*.36+.7+form.hash(q,i+2,79)*2.6,r=i===0?high*.62:.28+.55*form.hash(q,i+2,80)**2;rows.push([cx+u*Math.cos(a)-v*Math.sin(a),cy+u*Math.sin(a)+v*Math.cos(a),r]);}});
  const kept=[];for(const [x,y,r] of rows)if(kept.every(([a,b,s])=>Math.hypot(a-x,b-y)>(r+s)*.8)&&c.clear(x,y,r+.5)){kept.push([x,y,r]);out.push(blockOf(x,y,h(x,y),r,5100+kept.length,{tall:r>1?.95:.7}));}
  return [skin('strewn',out,{})];});

// Oysters on their stakes; crimson samphire where only the highest tide comes.
for(let j=0;j<2;j++)for(let i=0;i<3;i++)k.prop(`oyster-${j}-${i}`,(i+j)%2?'act4-oyster-rack':'act4-oyster-rack-b',[67.4+i*5.2+j*.6,80.2+j*2.2],{yaw:-3+i*3,pad:false});
k.sow('samphire',{poly:[[60,54],[113,56],[112,86],[60,92]],between:[.62,1.6],rings:7,way:.9},{poly:[[113,56],[133,58],[142,84],[113,86]],between:[.62,1.6],rings:7,way:.9},{poly:[[134.6,90],[150,96],[146,108],[134,112],[128,109],[134,102]],between:[.62,1.6],rings:7,way:.9},{poly:[[92,99],[112,99],[111,112],[92,113]],between:[.62,1.4],rings:7,way:.9}).sow('reed',{poly:[[128,58],[168,72],[156,92],[146,108],[128,112]],between:[1.2,2.6],rings:6,high:1.05,way:1.2});
k.sow('rice',{poly:[[55.6,16.4],[57,16],[57,28],[53.4,25.6],[52.8,20]],between:[12.4,14.6],rings:4,way:.4});
k.prop('hut-shed','act2-hideaway',[141,83.4],{face:[138,94]}).prop('hut-jars','act2-jars',[144.6,87],{yaw:20}).prop('hut-rack','act4-net-rack',[135.6,83.6],{yaw:12}).prop('hut-boat','act4-bones',[132.6,90.6],{yaw:70,scale:.6}).prop('hut-lamp','act4-sea-lamp',[137,89.6]);
k.prop('skerry-post','act3-sotdae-small',[72.6,113.2],{yaw:200}).prop('skerry-gift','act2-offerings',[71,114.4],{yaw:180}).prop('ledge-cairn','act2-cairn',[126.6,37.8]).prop('ledge-pine','act2-cliff-pine-b',[129.8,36.6],{scale:.8}).prop('grot-buddha','act2-small-buddhas-rough',[107,32],{face:[107,50]}).prop('rock-pine','act2-cliff-pine-a',[15,41.6],{face:[0,60]}).prop('rock-seat','act2-pond-stone-a',[18.4,42]);
for(const [i,[x,y,a]] of [[118.6,77.4,8],[112.4,78.4,2],[106.2,78.2,-8],[124.2,74.6,34],[100.8,75.2,-34],[128.6,70.2,52]].entries())k.work('weir-'+i,[x,y],.02,{stone:[i===1?'act4-tide-weir-gap':'act4-tide-weir']},{yaw:-a,face:[x+Math.sin(a*Math.PI/180)*9,y+Math.cos(a*Math.PI/180)*9],floor:true,part:'weir'});
// 묵은 돌그물: nobody has put its stones back for years.
for(const [i,[x,y,a,z]] of [[131.6,102.6,-26,-.35],[137.6,104.8,-10,-.62],[143.6,104.6,14,-.5]].entries())k.work('oldweir-'+i,[x,y],z,{stone:[i===1?'act4-tide-weir-gap':'act4-tide-weir']},{yaw:-a,face:[x+Math.sin(a*Math.PI/180)*9,y+Math.cos(a*Math.PI/180)*9],floor:true,part:'oldweir'});
for(const [i,[x,y,z]] of [[97.4,55.6,1.0],[97.9,53.4,1.0],[98.1,51.2,1.0],[98,49,1.2],[95.5,98.6,.9],[95.2,96.3,.86],[94.9,94,.8],[94.6,91.7,.8],[94.5,89.4,.8],[94.4,87.1,.8],[94.3,84.8,.78],[94.2,82.5,.78],[94.1,80.2,.78],[94,77.9,.78],[93.8,75.6,.9],[58.6,42.7,5.1]].entries())k.prop('step-'+i,i%2?'act4-step-a':'act4-step-b',[x,y,z],{yaw:i*47,scale:.78,pad:false});
for(const [i,[x,y]] of [[121.7,67.5],[120.4,68.9],[119,68.1],[117.7,69.2],[74.8,70.1],[76.3,71.2],[77.7,70],[79.2,69.2]].entries())k.lay(k=>k.prop('ford-'+i,i%3?'act4-step-a':'act4-step-b',[x,y],{yaw:i*71,scale:.62,pad:false,airborne:true,floor:true,z:Math.max(k.ground(x,y),-.04)}));
k.prop('bones','act4-bones',[59.6,68],{yaw:74}).prop('bones-net','act4-net-heap',[52.6,74.6],{yaw:30}).prop('bones-anchor','act4-anchor',[63.4,73.4],{yaw:200}).prop('mark','act4-knot-mark',[52.6,69.6],{yaw:-20});
k.prop('shrine','act2-hideaway',[95,60.6],{face:[95,70]}).prop('shrine-pine','naru-pine',[90.6,62.6],{scale:1.15}).prop('shrine-pole','act3-sotdae-b',[99.4,62.4],{yaw:-150}).prop('shrine-cairn','act2-cairn',[86.4,64.2]);
k.prop('bar-boat','act4-fisher',[106.6,102.4],{yaw:62}).prop('bar-stone','act3-tomb-post',[99,104.6],{yaw:12}).prop('bar-net','act4-net-rack',[93.4,102.6],{yaw:-10});
k.prop('high-stone','act2-pond-stone-b',[33.4,41.6],{scale:1.5}).prop('high-stone-b','act2-pond-stone-a',[41.6,47.4],{yaw:30,scale:1.3}).prop('high-cairn','act2-cairn',[35.8,41.4]);
k.prop('nook-jars','act2-jars',[78.4,37.4],{yaw:10}).prop('nook-fire','act4-signal',[72.4,40.4]).prop('nook-rack','act2-drying-rack',[70.2,37.6],{yaw:12}).prop('nook-bench','act3-goods-a',[75.4,36.6],{yaw:30});
k.prop('gate-pole','act3-sotdae-a',[151.4,55.4],{yaw:-130}).prop('gate-lamp','act4-sea-lamp',[149.4,58.6]).prop('gate-pine','act2-cliff-pine-a',[145.8,56],{face:[139,64],scale:1.5,pad:.7}).prop('gate-net','act4-net-rack',[158,58.6],{yaw:8}).prop('high-pole','act4-knot-mark',[42.4,41],{yaw:30}).prop('west-pole','act3-stake',[25.4,51.4]).prop('gate-boat','act4-fisher',[141.2,68.4],{yaw:16});
for(const [i,[x,y,a]] of [[134,60,10],[126,63.8,40],[116.4,65,80],[107,64.8,0],[72.6,67.4,33]].entries())k.prop('stake-'+i,'act3-stake',[x,y],{yaw:a});
// The mullet watch on its nose, the bare nose west of it, the valley behind the cliff.
k.prop('look-hut','land-straw-hut',[117.8,29.8],{face:[121,42]}).prop('look-seat','act2-pond-stone-a',[121.4,35.6]).prop('look-pole','act3-sotdae-small',[123,33.6]).prop('nose-pine','act2-cliff-pine-a',[90.4,33.2],{face:[100,60],scale:1.3}).prop('nose-stones','act2-cairn',[86.2,33]);
k.prop('glen-persimmon','land-winter-persimmon',[66.4,25.6],{scale:1.25}).prop('glen-stook','land-field-stook',[55.9,20]).prop('glen-stook-b','land-field-stook',[55.4,22.8],{yaw:40}).prop('glen-jars','act2-jars',[65.6,20.6],{yaw:-12}).prop('glen-trough','land-trough',[61.4,20.4],{yaw:80});
k.prop('spit-pole','act4-knot-mark',[155.4,102.6],{yaw:60}).prop('spit-log','deadfall',[150.6,111.4],{yaw:30}).prop('spit-net','act4-net-heap',[143.4,112.6],{yaw:14}).prop('spit-cairn','act2-cairn',[132.4,117]);
// 건간망: nets hung on stakes across the run of the ebb, bowed towards the sea.
for(const [i,[x,y,a]] of [[69.4,88.4,-34],[75.4,91.8,-20],[81.6,93.6,-8],[88,93.6,8]].entries())k.prop('stakenet-'+i,'act4-net-rack',[x,y],{yaw:a});
wallrun(k,'gate-dyke',[[160,66.6],[155.6,67],[154,70.6],[153.2,75.4],[150.4,81]],{kind:'dyke',gaps:[]});
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:3.6,scale:[.9,1.4],slope:[0,46],way:[2.2,60],limit:80,density:(x,y,a)=>a.z>9?(y<27||a.way>5?.75:.25):0});
// 솔밭: a wood set out against the wind behind the shore, all of it leaning from the sea.
k.scatter({id:'windbreak',of:{pine_a:40,pine_b:60},step:3,scale:[1,1.45],slope:[0,30],way:[1.5,60],limit:40,density:(x,y,a)=>x>147&&y>73&&y<97&&a.z>1.9?.85:0});
k.scatter({id:'glen-cane',of:{'act4-bamboo-a':1,'act4-bamboo-b':1},step:2,scale:[.55,.75],slope:[0,40],way:[1,60],limit:16,density:(x,y,a)=>x>52&&x<71&&y>8&&y<19?.8:0});
k.scatter({id:'wet-stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:5,scale:[.5,1.1],way:[2.4,60],limit:40,density:(x,y,a)=>a.z<.8&&a.z>-.4&&y<112&&form.polygonDistance(slab,x,y)>1?.35:0});
k.prop('drift-0','deadfall',[151.6,101.4],{yaw:70,scale:1.3}).prop('drift-1','cut-log',[146.8,113.6],{yaw:24}).prop('drift-2','deadfall',[139.4,112.2],{yaw:-60}).prop('drift-3','deadfall',[155.6,97.4],{yaw:110,scale:1.2});
const off=(x,y)=>form.polygonDistance(slab,x,y)>1&&form.polygonDistance(flags,x,y)>1&&!(x<16&&y>34)&&nearest(spit,x,y).d>2.6&&!scars.some(s=>scarAt(s,x,y));k.brush({density:.5,of:{fern:46,'mountain-grass':46,shrub:8},slope:[0,24],where:off}).scree({density:.7,where:off}).bank({density:.6,slope:[0,24],where:off});

k.anchors({'trace-hut':[139,86.6],'trace-look':[120.4,33.4],'trace-glen':[62.6,24],'trace-door':[55.4,112.4],'trace-slab':[42.4,93],'trace-skerry':[70,116],'trace-oyster':[72,84.6],'trace-ledge':[128,39.4],'trace-grot':[107,34.6],'trace-rock':[17,43.6],start:[152.4,61],flats:[133,65],weir:[112.6,71.6],'weir-pool':[111,74.8],isle:[94.6,65.8],shrine:[95,63.8],bones:[58,71],mark:[54.6,69.6],high:[38,45.4],nook:[74,39.6],bar:[101,106],exit:[23.6,50.2],out:'exit','trace-weir':[113,75],'trace-bar':[99.6,106],'trace-nook':[73,41.4],'trace-shrine':[93.6,64.4],sea:[70,110],channel:[86,80],'by-boat':[96.6,67.6],stones:[98,52]});
k.actor('npc-yeonsil',[154.4,57.8],{role:'NPC',look:[130,70]});
const foe=(id,at,kind,level,role,look)=>k.actor(id,at,{kind,level,role,look});
foe('weir-crab',[118,72],'mudCrab',20,'A1',[134,65]);foe('weir-crab-b',[111,68.4],'mudCrab',20,'A1',[134,65]);foe('weir-crab-c',[106,72.6],'mudCrab',21,'A1',[134,65]);foe('weir-lamp',[113.6,74.6],'seaLamp',21,'A1',[134,65]);foe('weir-crow',[107.4,70.2],'crow',21,'A1',[134,65]);
foe('isle-ghost',[93,63.6],'ghost',21,'B1',[110,70]);foe('isle-drowned',[99.6,66.6],'drowned',21,'B1',[112,70]);foe('isle-drowned-b',[89,67],'drowned',21,'B1',[110,70]);foe('isle-crab',[84,69.4],'mudCrab',21,'B1',[100,68]);
foe('bones-crab',[66.4,70.4],'mudCrab',21,'C1',[84,68]);foe('bones-crab-b',[61,75],'mudCrab',21,'C1',[84,68]);foe('bones-human',[54.6,71.6],'human',21,'C1',[84,68]);foe('bones-lamp',[57,74.8],'seaLamp',21,'C1',[84,68]);
foe('bar-crab',[104.6,106.6],'mudCrab',21,'X1',[96,92]);foe('bar-crab-b',[96.8,104.6],'mudCrab',21,'X1',[96,92]);foe('high-hound',[121,44.6],'hound',21,'X2',[144,54]);foe('high-human',[78,39.8],'human',21,'X2',[100,42]);
k.spawn('tide/0',[50,76],{kind:'drowned',level:21,role:'T1'}).spawn('tide/1',[64,78],{kind:'drowned',level:21,role:'T1'}).spawn('tide/2',[70,68],{kind:'drowned',level:21,role:'T1'}).spawn('tide/3',[52,75],{kind:'mudCrab',level:21,role:'T1'}).spawn('tide/4',[60,79],{kind:'seaLamp',level:21,role:'T1'});
k.spawn('up/0',[53,71],{kind:'seaLamp',level:21,role:'T2'}).spawn('up/1',[50,64.6],{kind:'drowned',level:22,role:'T2'}).spawn('up/2',[27,49],{kind:'human',level:21,role:'T2'});
k.rest([163.6,70,5.6],{name:'갯길 어귀',size:6,heading:[140,66]});
k.walk('start','flats','weir','isle','bones','mark','high','exit').walk('start','nook','high').walk('isle','stones','nook').walk('isle','bar').walk('start','trace-hut','bar','trace-skerry').walk('isle','trace-oyster').walk('high','trace-rock').walk('nook','trace-grot','trace-ledge').walk('start','trace-look','trace-glen','high').walk('trace-look','trace-ledge').walk('bones','trace-slab','trace-door','trace-skerry');
// The corner of the spring's sill: a hand higher, or the pool runs through it and hangs over the drop.
k.touch((x,y,z)=>Math.abs(x-59.2)<.3&&Math.abs(y-44.8)<.3?Math.max(z,5.05):z);
await k.build();
