// 35장 · 대숲의 옛길. No sea, no wind, no bird. Before the bamboo this was the outer hamlet of 저문골: a spring under
// granite, its brook, a pond and the terraces it fed, a house on a stone bank, walls along every lane. People left in
// the year the bamboo flowered. It died of that and came back over everything, and only the walls still say where one went.
// The one straight, wide road in it leads nowhere: whoever takes it comes back to where they were.
import {chapter,form} from '../act2-kit/kit.mjs';
import {embank} from '../landform/landform.mjs';
import {wallrun} from '../landform/town.mjs';
const {smooth,lerp,fbm,curve,nearest,hash}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:35,title:'대숲의 옛길',size:[164,128],play:[8,16,156,116],campaign:{behaviors:{
  'low-shade':wait(13,'hunt','low'),'low-shade-b':wait(13,'hunt','low'),'low-hound':wait(15,'hunt','low'),'low-boar':wait(16,'hunt','low'),'low-ghost':wait(13,'hunt','low'),
  'far-human':keep('mid',15),'far-human-b':keep('mid',15),'far-lamp':wait(16,'hunt','mid'),'far-lamp-b':wait(16,'hunt','mid'),'far-boar':wait(14,'hunt','mid'),
  'wall-stone':wait(12,'hunt','wall'),'wall-shade':wait(13,'hunt','wall'),'wall-shade-b':wait(13,'hunt','wall'),'wall-ghost':wait(14,'hunt','wall'),
  'gully-ghost':wait(11),'gully-drowned':wait(10),'kiln-lamp':wait(12),'kiln-shade':wait(11)}}});


// What is set by hand, so that the forest keeps off it.
const set=[],wallsOf=[],spots=[];{const {prop,wall,anchors,actor,spawn}=k;
  k.prop=(id,asset,at,o={})=>{const w=k.doodads[asset]?.act1Model?.solid??[1,1];set.push([at[0],at[1],Math.min(4,Math.max(w[0]*(o.axes?.[0]??1),w[1])/2)*(o.scale??1)]);return prop(id,asset,at,o);};
  k.wall=(id,p,o)=>{wallsOf.push(curve(p,.8));return wall(id,p,o);};k.anchors=a=>{spots.push(...Object.values(a).filter(Array.isArray));return anchors(a);};k.actor=(id,at,o)=>{spots.push(at);return actor(id,at,o);};k.spawn=(id,at,o)=>{spots.push(at);return spawn(id,at,o);};}
/** Rooted in whatever slope there is: its foot goes down to the lowest ground under it. */
const rooted=(id,asset,[x,y],{r=.8,...o}={})=>k.lay(k=>k.prop(id,asset,[x,y],{part:'canes',...o,pad:false,airborne:true,floor:true,z:+(Math.min(...[0,1,2,3,4,5,6].map(q=>k.ground(x+(q<6?Math.cos(q*1.047)*r:0),y+(q<6?Math.sin(q*1.047)*r:0))))-.06).toFixed(2)}));
// ------------------------------------------------------------ the hill
k.mass([[0,0,40],[40,0,42],[78,0,36],[104,0,25],[128,0,12],[164,0,6],[0,22,31],[40,20,34],[72,22,30],[96,24,23],[112,26,15],[128,20,8],[146,20,7],[164,22,6],[0,40,20],[104,34,17],[0,56,15],[84,42,14],[100,48,12],[150,40,11],[164,52,8],[0,76,11],[40,76,10.4],[82,76,8.4],[104,78,8],[140,86,5],[164,76,6],
  [0,94,7],[24,92,8],[0,112,3],[24,110,3.4],[72,84,8],[66,110,1.6],[84,104,2.2],[100,96,3.6],[104,112,-.4],[130,92,4.6],[128,116,-1.4],[146,112,.6],[164,100,2.6],[0,128,0],[40,124,.4],[82,128,-2.6],[124,128,-4],[164,128,-1]]);
k.grain({relief:5,swell:1.2,rib:1,bed:.5});
// Granite holds the hill up behind the graves; the forest hangs from its edge.
k.bluff([[4,36],[22,33.4],[40,28.6],[56,29.6],[70,33],[84,29.4]],{lift:7,reach:9,wander:3});
k.erode({where:(x,y)=>Math.max(1-smooth(y,36,46),smooth(y,96,108)*.7*smooth(Math.abs(x-92),9,16)),deep:4,force:1.2,spread:1});

// ------------------------------------------------------------ places
// The first is two old plots, the western one a step higher; the second goes round one old clump on a mound.
k.shelf('low',[130,72,8],{shape:[{line:[[137,73.4,4],[131,72.2,5.4],[127,71,5]]}],lip:3}).shelf('low-west',[119,69.6,8.8],{shape:[{line:[[122.4,70.6,5],[117.4,69,3.6]]}],lip:3}).shelf('mid',[70,60,10],{shape:[{line:[[77,61.4,3.4],[70,59.6,5.8],[61.4,58.6,5]]}],lip:3}).shelf('wall',[38,64,12.6],{shape:[{line:[[45.6,63.8,3.8],[39,64,5.6],[31.6,65.4,4.4]]}],lip:3});
const mound=[65.2,60.2];k.touch((x,y,z)=>z+1.5*(1-smooth(Math.hypot(x-mound[0],(y-mound[1])*1.1),1,2.7)));
const baulk=curve([[122.6,63.6],[124,67],[126,70.4],[125.4,74],[127.2,78.6]],.5);
k.touch((x,y,z,c)=>{const q=nearest(baulk,x,y);if(q.d>2.6||q.m<.1||q.m>q.total-.1)return z;const [dx,dy]=q.dir,s=((x-q.row[0])*dy-(y-q.row[1])*dx)/(Math.hypot(dx,dy)||1),W=lerp(.45,2.1,1-smooth(Math.abs(y-71.3),1.4,2.8)),f=smooth(-s,-W,W);return lerp(z,lerp(Math.min(z,8.1),Math.max(z,8.85),f),1-smooth(q.d,1.6,2.6));});
// The old road comes in below the fields, worn a man's depth into the hill.
k.trail('stair',[[155,88,3.4],[151.6,85.4,3.9],[148.6,81.6,5],[144.8,79.2,6.2],[141.4,75.4,7.6],[138,73.6,8]],{half:1.7,shoulder:.9,paved:true});
k.trail('road-a',[[116,69,8.8],[108,66,9],[100,63.6,9.4]],{half:2,shoulder:1.4,paved:true}).trail('road-b',[[82,62,10],[74,60,10]],{half:2,paved:true}).trail('road-c',[[60,57,10],[55.4,57.2,10.8],[51.6,60.4,11.9],[47,62.8,12.6]],{half:1.4,shoulder:.8,paved:true});
// The false road: the only thing in the forest that is straight.
k.trail('false',[[31,65.9,12.6],[14,69.2,12.8]],{half:3.3,shoulder:1.8,paved:true});
k.trail('gap',[[42.4,59.6,12.6],[41.4,54.6,14.2],[38.6,50.4,15.8],[33.6,47,17],[27,45.6,17.5],[19,47,17.6]],{half:1.2,shoulder:.9}).shelf('end',[20,47,17.6],{shape:[{line:[[22,46.6,3.8],[18,47.4,3]]}],lip:3}).trail('down',[[17,47.5,17.4],[13.4,47.4,16.9],[9.4,47,16.6],[4.4,46.6,16.6]],{half:1.4,shoulder:2,paved:true});
// The brook, its falls and its floor.
const floor=[[95.8,48.6,5.35],[96.4,53.4,4.1],[95.8,59.6,4],[94.8,63.4,3.2],[95.4,69.6,3.15],[95.6,74,2.6],[95.6,79.6,2.5]];
k.trail('gully-floor',floor,{half:1.7,shoulder:1.6}).trail('spring-way',[[95.8,48.6,5.35],[95.2,45.4,5.45]],{half:1.4,shoulder:1.2}).shelf('spring',[95.4,43,5.5],{shape:[{line:[[95.8,41.8,2.4],[95,44.6,2.2]]}],lip:2});
k.trail('fall-way',[[95.6,79.6,2.5],[98.4,83.4,1.9],[98.2,88,.7],[95.4,91.4,0]],{half:1.2,shoulder:1.2}).shelf('fall-pool',[95.6,91,0],{shape:[{line:[[96.4,89.6,1.8],[94.6,93.4,2]]}],lip:2.4});
k.trail('down-e',[[117,71.4,8.8],[112,74.6,7.7],[107,79.4,5.8],[101.6,80.6,3.8],[95.6,79,2.5]],{half:1.5,shoulder:1.2}).trail('ford',[[95.4,75,2.6],[91.6,73.4,2.3],[88.6,72.2,2.45]],{half:1.3,shoulder:1.2}).trail('down-w',[[88.6,72.2,2.45],[86.2,72.6,3.7],[83.4,72.6,5],[79,69.4,7.4],[75.4,64.6,9.8]],{half:1.4,shoulder:1.2});
// Up on the granite.
k.shelf('yard',[125,57,9.4],{shape:[{line:[[121.4,57.6,3.8],[128.4,56.6,4]]}],lip:2.6}).trail('yard-way',[[117.4,66.4,8.8],[117.4,61.6,9],[119,58.4,9.4]],{half:1.5,shoulder:1.2});
k.trail('kiln-way',[[120,56,9.5],[115.4,52.4,11],[111,50,12]],{half:1.4,shoulder:1.2}).shelf('kiln',[108,49.4,12],{r:5,lip:2.6});
k.trail('back-west',[[111,47,12.2],[116.6,43.6,13.6],[121.4,40.2,16],[126,37.4,18.6],[130,36.4,20]],{half:1.1,shoulder:.8}).shelf('back',[133,36.4,20.4],{shape:[{line:[[129.6,36.4,1.8],[134,36,2.8],[137.4,37,1.6]]}],lip:2});
k.trail('back-east',[[137.4,37,20.2],[142,39.6,17.6],[146.4,43.4,14.4],[149.4,48.6,11.8]],{half:1.1,shoulder:.8}).trail('cane-lane',[[149.4,48.6,11.8],[151,55,10],[148.4,61.4,8.8],[151,68,7.4],[152.4,75,6],[149.6,81,5]],{half:1.2,shoulder:.7});
k.dome({at:[133,37.4],r:[16.5,9.6],yaw:4,rise:8.4,sheets:4,lift:1.5,seed:5,keep:.4});
// Along the west rim of the brook, to a hiding place and the graves.
k.shelf('hide',[64.4,42.6,14],{r:3.4,lip:2}).trail('hide-way',[[69,53.6,10.4],[71.6,49.6,11.6],[69.4,45.4,13],[65.6,43,14]],{half:1.2,shoulder:1}).trail('rim',[[73.4,56.4,10.1],[78.6,56,10.9],[83,52.6,11.8],[84.6,46,13],[82.4,39.6,14.8],[75.6,38.4,15.4],[69.6,40.4,14.6],[66,42,14]],{half:1.1,shoulder:1});
k.shelf('graves',[50,38,17.2],{shape:[{line:[[44.6,38.2,4.4],[50.6,37,4.8],[56,37.8,4]]}],lip:2.4}).trail('graves-way',[[38.6,50.4,15.8],[42.6,46,16.4],[45,41.6,17.1]],{half:1.1,shoulder:1.1}).trail('graves-hide',[[56.4,39.8,17],[58,44,15.8],[61.6,44.6,14.3]],{half:1.1,shoulder:1.1});
// The house, its jars, and what the storm threw down behind it.
k.shelf('ruin',[117,91,4.2],{shape:[{line:[[111.6,90.8,3.6],[117,90.6,4.2],[123.6,90.6,3.8]]}],lip:2.6}).shelf('jars',[123.8,82.6,5.4],{shape:[{line:[[121.4,82.8,2.2],[126.6,82.6,2.4]]}],lip:2});
k.shelf('mounds',[133.6,79,7.9],{shape:[{line:[[131.6,79.2,2.6],[135.4,78.4,2.8]]}],lip:2}).trail('ruin-way',[[134.4,78,8],[132.4,82.6,6.4],[129.4,87,4.8],[126,90,4.3]],{half:1.2,shoulder:1.1}).trail('ruin-gully',[[109,91,3.9],[103.4,92.4,2],[97.6,91.6,.2]],{half:1.2,shoulder:1.2});
k.shelf('lodged',[125,105,1.8],{shape:[{line:[[118,104,4.6],[126,105.6,5.6],[131,104,2.8]]}],lip:4}).trail('lodged-way',[[118,96.4,3],[118,98.8,3],[118.8,101,2.4],[121,103.4,1.8]],{half:1.3,shoulder:1.2}).trail('sight-west',[[133,103.4,1.9],[136.6,101.4,3.2],[140.6,100.4,4.9]],{half:1.1,shoulder:1.1});
k.shelf('sight',[143,100.6,5.4],{r:2.8,lip:2.4}).trail('sight-way',[[151,86.4,3.9],[149,92,4],[146,97.4,5]],{half:1.2,shoulder:1.2}).dome({at:[143,102.4],r:[7,4.8],yaw:-12,rise:3.4,sheets:3,lift:.9,seed:9,keep:.3});
k.trail('south-way',[[96,94,0],[99.6,99,.3],[106,102.4,.9],[113.6,103.4,1.6]],{half:1.2,shoulder:1.1});
// The pond, its terraces, and the grove that flowered.
k.shelf('pool-side',[57,79.4,8.6],{shape:[{line:[[51.6,79.4,3.4],[62,79,4.2]]}],lip:3}).trail('pool-way',[[68,65,9.8],[66,70,9.2],[63,75,8.8]],{half:1.2,shoulder:1.2}).trail('pool-wall',[[48.6,77.4,8.9],[44,74.4,10.4],[41.4,69,12.4]],{half:1.1,shoulder:1.1});
k.pond('mirror',{shape:[{line:[[52,86,2.8],[59,87,3.6]]}],level:7.7,depth:.44,shore:1.6});
k.shelf('flowered',[74,97.4,4.2],{r:7.4,lip:4}).trail('flower-west',[[65.4,84,8.3],[68,88.6,6.8],[70,92.6,5]],{half:1.2,shoulder:1.2}).trail('flower-east',[[81,98,3.8],[86,97.4,1.6],[89.4,96,.1],[93.4,94.6,0]],{half:1.2,shoulder:1.2});
k.shelf('village',[5,47.4,16.6],{half:[6.6,13],free:true}).shelf('west-end',[13.4,80,10.6],{r:3.8,lip:3}).trail('west-end-way',[[27,68.6,12.5],[22.4,73.6,11.6],[16.8,78.6,10.8]],{half:1.2,shoulder:1.2}).trail('field-way',[[16,82.6,10.3],[21,87.6,9],[27.6,91.6,7.6],[33,94.6,6.8]],{half:1.2,shoulder:1.2}).trail('field-pond',[[45.4,82,8.3],[41,87,7.6],[38.4,92,6.8]],{half:1.2,shoulder:1.2});

// Ground held by banks: each of them [x,y] from west to east, high to the north. Dressed stone and a stair only before the house;
// in the fields dry stone, and only where it has not come down (dry: stretches of x). ramp: [x,half] where the earth has slid and one walks up.
const banks={
  dam:{top:7.9,line:[[44.4,91],[49,92.8],[55,93.8],[61,93.2],[65.4,91.2]],back:3.4,dry:[[43,66]]},
  one:{top:6.7,line:[[31,97.4],[36.4,99.6],[43,101],[50,101],[56.6,99.4],[61.4,96.8]],back:6,dry:[[43.6,62]],ramp:[40,2.2]},
  two:{top:5.5,line:[[27.6,103],[33.6,105.8],[40.4,107.4],[47.4,107.4],[54,105.6],[59,102.8]],back:6,dry:[[32.6,47.6]],ramp:[50.8,1.6]},
  three:{top:4.3,line:[[27,109.6],[33,112],[40,113.2],[47,112.8],[53.4,110.8]],back:5.4,dry:[[41,46]],ramp:[36,2.4]},
  house:{top:4.2,line:[[109.4,95],[114,96.2],[120,96.2],[125.6,94.8]],back:4,stair:[118,.9]},
  jars:{top:5.4,line:[[119.4,85.4],[124,86],[128.4,85.2]],back:3.6,dry:[[119,124.8]],ramp:[126.8,1.6]}};
for(const b of Object.values(banks)){b.path=curve(b.line,.5);k.form(embank(b.line.map(([x,y])=>[x,y,b.top]),{back:b.back,foot:b.top-1.2,ease:2.4,front:1.6}));
  const loose=x=>{if(!b.dry)return .08;let d=-9;for(const [p,q] of b.dry)d=Math.max(d,Math.min(x-p,q-x));const w=lerp(1.15,.08,smooth(d,-.7,.3));return b.ramp?Math.max(w,2.1*(1-smooth(Math.abs(x-b.ramp[0]),b.ramp[1],b.ramp[1]+1.2))):w;};
  k.touch((x,y,z,c)=>{const q=nearest(b.path,x,y);if(q.d>3.2||q.m<.2||q.m>q.total-.2)return z;const [dx,dy]=q.dir,n=Math.hypot(dx,dy)||1,s=((x-q.row[0])*dy-(y-q.row[1])*dx)/n,L=loose(x),far=Math.max(2.2,L+1),w=1-smooth(q.d,far-1.1,far),u=Math.max(0,Math.min(1,(s+L)/(2*L)));return lerp(z,lerp(Math.min(z,b.top-1.2),b.top,u),w);});}
// Earth has washed up to the foot of the stair.
for(const b of Object.values(banks))if(b.stair)k.touch((x,y,z)=>{const u=Math.abs(x-b.stair[0]),v=y-b.path.find(p=>p[0]>=b.stair[0])[1];return v>0&&v<6&&u<3.4?Math.max(z,b.top-1.22-Math.max(0,v-2.4)*.42-Math.max(0,u-1.5)*.7):z;});
k.pond('old-paddy',{shape:[{line:[[36,103,1.5],[43,104.2,1.9],[50,103.6,1.7]]}],level:5.4,depth:.32,shore:1});
// Lanes run between banks: [half, north or right-hand bank, the other].
const sunk=[[[[153.6,87],[151.6,85.4],[148.6,81.6],[144.8,79.2],[142,76]],1.7,2.1,1.1],[[[58.6,57],[55.4,57.2],[51.6,60.4],[48.6,62]],1.4,1.7,.9],[[[42,57.4],[41.4,54.6],[38.6,50.4],[33.6,47],[29,46]],1.2,1.7,1],[[[115,68.7],[108,66],[102.6,64.3]],1.7,1.6,1.3],[[[82.8,62.1],[79,61.2],[75.8,60.4]],1.6,1.4,1.1],[[[30,66.1],[14,69.2]],3.5,1.4,1],[[[150.6,53],[151,55],[148.4,61.4],[151,68],[152,72.6]],1.2,1.4,1.2]].map(([l,...o])=>[curve(l,.8),...o]);
k.form((x,y,z)=>{for(const [l,half,a,b] of sunk){const q=nearest(l,x,y);if(q.d>half+9)continue;const [dx,dy]=q.dir,n=Math.hypot(dx,dy)||1,s=((x-q.row[0])*dy-(y-q.row[1])*dx)/n,end=smooth(q.m,-.1,3)*smooth(q.total-q.m,-.1,3);z+=(s<0?a:b)*end*smooth(q.d,half+.1,half+1.5)*(1-smooth(q.d,half+2.6,half+9));}return z;});

k.beck('brook',[[90.4,39.6,5.25,1.6,1.8,.4],[91.2,44.6,5.25,1.4,1.8],[90.6,48,5.25,1.1,2],[90.2,49.7,3.9,1.5,2.2],[91.4,54.6,3.9,1.3,2.2],[90.8,59.4,3.9,1.1,2.2],[90.4,61.2,3.05,1.4,2.2],[91.6,68,3.05,1.4,2.2],[91,71,2.4,1.5,2.4],[90.6,76,2.4,1.4,2.2],[91.8,81.4,2.4,1.2,1.8],[91.6,83.2,-.3,2.8,2.6,.42],[90.6,88.6,-.3,3.6,2.8,.44],[91.2,92.4,-.3,2.4,2.4,.36],[92.4,97.4,-.3,1.5,2.4],[92.2,99,-1,1.4,3],[90,104.6,-1,1.4,3],[93.4,109,-1,1.4,3],[94.2,111,-1.8,1.4,3],[91.6,118,-1.8,1.4,3],[90.8,120,-2.9,1.5,3],[92,128,-2.9,1.6,3]],{depth:.36,flow:.3});
// The rim of the back has broken away where the tower stands behind it.
k.touch((x,y,z)=>{const dx=x-133.6,dy=y-36.4,m=-dx*.617-dy*.787,w=(1-smooth(Math.abs(dx*.787-dy*.617),2.6,5))*smooth(m,1,2.4)*(1-smooth(m,13,17));return w>0?lerp(z,Math.min(z,21.1),w):z;});
// Nowhere over the knee: whoever goes in comes out again.
k.touch((x,y,z)=>{for(const [a,b,c,d,level] of [[32,100.6,60,104.6,5.4],[47.6,82,66,90.4,7.7],[88,49.2,94.6,60,3.9],[88,61.4,94.6,70.2,3.05]])if(x>=a&&x<=c&&y>=b&&y<=d)return Math.max(z,level-.44);return z;});
k.bridge('canes',[99.4,63.4,9.4],[84,62.2,9.7],{style:'timber',width:2.6});
k.paint((x,y,q,m)=>{const bare=k.bare(x,y);if(bare>.5&&q.way>-.6&&fbm(x*.3,y*.3,2,4)<.62)return 'rock';if(q.slope>39)return 'rock';if(q.wet<1&&q.wet<q.way+2)return m;
  return m==='grass'&&fbm(x*.09,y*.09,3,9)>.38&&q.way>.4?'dirt':m;});

// ------------------------------------------------------------ stone that people laid
k.lay(k=>{for(const [id,b] of Object.entries(banks)){const l=b.line;let n=0;for(let i=1;i<l.length;i++){const [ax,ay]=l[i-1],[bx,by]=l[i],L=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/L,uy=(by-ay)/L,many=Math.max(1,Math.round(L/3.7)),each=L/many;
    for(let q=0;q<many;q++){const m=(q+.5)*each,x=ax+ux*m-uy*.35,y=ay+uy*m+ux*.35,stair=b.stair&&Math.abs(x-b.stair[0])<each/2,yaw=-Math.atan2(uy,ux)*180/Math.PI,z=+(b.top-1.2+.01).toFixed(2),o={pad:false,airborne:true,floor:true,part:'bank-'+id};n++;
      if(!b.dry)k.prop(`bank-${id}-${n}`,stair?'land-field-steps-low':'land-field-bank-low'+(n%3?'':'-b'),[+(x-uy*(stair?.8:0)).toFixed(2),+(y+ux*(stair?.8:0)).toFixed(2)],{...o,yaw,axes:[+((each+.12)/(stair?2.9:4)).toFixed(3),1,1],z});
      else if(b.dry.some(([p,q])=>x>p&&x<q))k.prop(`bank-${id}-${n}`,'land-field-dyke'+(n%2?'':'-b'),[+(x+uy*.2).toFixed(2),+(y-ux*.2).toFixed(2)],{...o,yaw:yaw+(n*37%7-3),axes:[+((each+.3)/4).toFixed(3),1,1],z:z-(n%3===1?.12:.02)});}}}
  // Four stones somebody set in the slide, to get up with a load.
  for(const [i,[x,y]] of [[50.2,108],[51.1,107.2],[50.4,106.4],[51.2,105.6]].entries())k.prop('tread-'+i,i%2?'act4-step-b':'act4-step-a',[x,y],{yaw:i*47,scale:.6,pad:false,airborne:true,floor:true,part:'tread',z:+(k.ground(x,y)-.02).toFixed(2)});});
// The wall, in stretches, on the north hand; where it has come down one steps through. Lower ones mark fields that are forest now.
k.wall('old-a',[[153,80.4],[149.6,76.6],[145,74],[141.6,69.6],[134,66],[127.6,64.4]]).wall('old-b',[[115,61.6],[110,59.6],[104,57.6]]).wall('old-d',[[66.6,52.2],[61,52.4],[56,53],[51.4,55.8],[47.4,58.6]]).wall('old-f',[[37.4,58],[30,59.4],[22,60.8]],{gaps:[[9,10.4]]});
k.wall('old-g',[[139.6,82],[136,82.2],[131.4,81],[127,77.8],[121,76.4],[113.6,74]],{gaps:[[8,11]]}).wall('old-i',[[58.6,61.8],[55,62.8],[52,65.4],[48.6,68.6]],{gaps:[[6.4,8]]})
// One wall still crosses the clearing before the false road. A cane came up through it and pushed it over.
  .wall('old-k',[[38.2,58.2],[38,60.6],[37,63]],{gaps:[[2,4.2]]}).wall('old-j',[[35.8,67.2],[35.6,69.4],[33.8,71.4],[30.6,72.6]]);
k.wall('field-a',[[107.6,88.6],[108,84.4],[111.6,82],[116.4,82]]).wall('grave-wall',[[40.2,38],[41.6,34.8],[45,33.6],[50.6,32.9],[56.6,33.8],[60,36.6]],{style:'fieldstone'}).wall('yard-wall',[[120.4,61.8],[124.6,62.4],[128.4,61.6],[131,59.6]],{style:'fieldstone'});

// ------------------------------------------------------------ things
k.prop('ruin-house','act4-port-ruin',[116,88],{face:[116.6,100]}).prop('ruin-jars','act2-jars',[122,82.4],{yaw:12}).prop('ruin-jars-b','jar_stand',[126.4,81.8],{yaw:-20}).prop('ruin-tree','act2-thick-tree',[109.8,88],{scale:.8}).prop('ruin-hearth','act2-old-plate',[121.6,92.6],{yaw:40}).prop('ruin-well','act2-well',[125.4,92],{yaw:20}).prop('ruin-persimmon','land-winter-persimmon',[112.2,93.2],{scale:1.15}).prop('ruin-dolhwak','land-trough',[123.4,89],{yaw:70});
k.prop('pool-lamp','act2-sent-lamp',[57,81.6]).prop('pool-seat','act2-pond-stone-a',[52.6,81.2]).prop('pool-willow','act2-willow-old',[47.6,83.4],{scale:.9}).prop('pool-birds','act3-crane',[62.8,82.4],{yaw:200});
k.prop('sight-cairn','act2-cairn',[145,101.4]).prop('sight-pine','act2-cliff-pine-a',[140.6,103],{face:[140,120],scale:1.1}).prop('sight-lamp','act4-sea-lamp',[142.4,98.8]);
for(const [i,[x,y,s]] of [[45.2,36.4,.84],[48.6,35.8,.9],[52,35.6,.78],[55.4,36.2,.86],[47.2,39.9,.66],[51.2,39.4,.72],[54.8,39.8,.6]].entries()){k.prop('old-grave-'+i,'act3-mound-low',[x,y],{yaw:i*23,scale:s}).prop('grave-no-'+i,'act2-pond-stone-b',[x+.1,y+1.5*s+.7],{yaw:i*31,scale:.56});}
k.prop('grave-post','act3-tomb-post',[58,40.6]).prop('grave-man','act3-stone-man',[42.4,39.8],{face:[52,43]}).prop('west-guard','jangseung-worn',[11.4,78],{face:[24,72]}).prop('west-guard-b','jangseung-quiet',[14.8,77],{face:[24,72]}).prop('west-cairn','act2-tally',[12.4,82.6]);
// Cutters worked here until the last autumn: canes still lie with their leaves on.
k.prop('yard-hut','land-straw-hut',[129.6,54],{face:[126,62]}).prop('yard-block','chop_block',[122.2,58.8]).prop('yard-tools','act2-tools',[127.4,59],{yaw:30}).prop('yard-jige','jige',[119.6,58.8],{yaw:70}).prop('yard-rick','land-wood-rick',[116.8,57],{yaw:64});
for(const [i,[x,y,yaw,s]] of [[123.4,53.7,4,.62],[123.2,54.9,-3,.6]].entries())k.prop('yard-cut-'+i,'act4-bamboo-lodged',[x,y],{yaw,scale:s});
k.prop('kiln','act3-forge',[107,46.4],{face:[109,60]}).prop('kiln-wood','firewood-stack',[111.6,46],{yaw:20}).prop('kiln-hut','act2-hideaway',[103.8,50.4],{yaw:40});
k.prop('spring-stone','act2-small-buddhas-rough',[96.6,40.6],{face:[93,54]}).prop('spring-bowls','act2-offerings',[94.4,41.4],{yaw:10}).prop('spring-lamp','act2-sent-lamp-out',[94.6,44.8]);
k.prop('hide-shelter','act2-drying-rack',[62.2,41],{yaw:20}).prop('hide-shoe','act2-straw-shoe',[65.4,41.8]);
k.prop('mound-a','act3-mound-low',[132.8,79.6],{yaw:0}).prop('mound-b','act3-mound-low',[135.8,78.4],{yaw:20,scale:.8}).prop('mound-stone','act3-tomb-post',[130.6,78.6]);
k.prop('gate-a','act2-mist-post',[26,63.4]).prop('gate-b','act2-mist-post',[26.2,71.4]).prop('stele','act2-signstone',[146.2,83.6],{yaw:150}).prop('hamlet-poles','land-three-poles-down',[60.4,57],{yaw:84});
k.prop('field-poles','land-field-stook',[34,97.2]).prop('field-crow','scarecrow',[47,97.6],{yaw:10}).prop('lodged-cart','cart_wreck',[121.4,110.8],{yaw:50});
// The first roofs of 저문골, past the last of the canes.
k.prop('roof-a','act4-port-house-dark',[7,41.6],{face:[17,45]}).prop('roof-b','act4-port-house-b-dark',[4.8,52.8],{face:[14,45]}).prop('roof-rick','land-wood-rick',[10,48.9],{yaw:70}).prop('roof-jars','jar_stand',[11,44.6],{yaw:50});
wallrun(k,'roof-yard',[[11.4,36.6],[13.4,40],[13.2,43.6]],{kind:'dyke'});wallrun(k,'roof-yard-b',[[12.4,50.8],[12.4,54.2],[10.8,57.6]],{kind:'dyke'});
for(const [i,[x,y,r]] of [[93,73.9,.74],[91.4,73.2,.78],[89.8,72.3,.72],[92.2,95,.78],[90.5,95.6,.74]].entries())k.lay(k=>k.prop('step-'+i,i%2?'act4-step-b':'act4-step-a',[x,y],{yaw:i*70,scale:r,pad:false,airborne:true,floor:true,z:i<3?2.42:-.28}));

// Canes that no longer stand straight. Over the way out they have been bowed so long that they make a roof.
let bows=0;const bow=(x,y,to,scale=1)=>rooted('bow-'+bows++,bows%3===1?'act4-bamboo-bow-b':'act4-bamboo-bow-a',[x,y],{face:to,scale});
for(const [x,y,tx,ty,s] of [[44.6,56.2,41.4,55.6,.95],[38.2,55.4,41.2,54.6,.9],[36.6,52.6,39.4,51.2,.95],[36.6,45.8,36,49,1],[32.6,43.6,32.4,47,1.05],[28.4,42.6,28,46,.95],
  [154.2,55.6,151,55.6,1],[145.4,60,148.6,60.8,1],[151.8,62.6,148.8,62,.95],[154,67,151,67.6,1.05],[148.2,69.6,151.4,70,.95],[156,73.4,152.6,74,.9],[60,43.4,63,42,.85],[66.8,39.4,64,41.6,.85],[151.4,78.8,149,81.6,.95],[143.4,83.4,146,80.6,.9],[24.4,42.8,24,46,1]])bow(x,y,[tx,ty],s);
for(const [i,[x,y,yaw,s]] of [[118.4,101.6,-32,1],[122.6,107.4,-46,1.1],[127.6,107.8,-24,1],[131.8,105.8,-38,.95],[123,100.8,-20,.8],[111.8,107.8,-18,.8],[133.4,100.6,-34,.85],[134.6,75,196,.8],[63,46.6,28,.8],[86,80.4,-60,.95],[108.4,105,-25,.85],[102.6,103.4,24,.7],[118.8,76.2,10,.6],[77.4,65.4,14,.75],[57.4,72.6,16,.9]].entries())rooted('lodged-'+i,'act4-bamboo-lodged',[x,y],{yaw,scale:s,r:.3});
for(const [i,[x,y,kind,s]] of [[74,53.4,'a',1],[76.4,52.8,'c',.95],[79,53,'tall',1],[75.4,50.6,'tall',1.05],[78,50.6,'c',1],[80.8,50.8,'a',.95],[71.8,54.6,'b',1],[13.6,60.8,'c',1.05],[16.2,60.2,'c',1.1],[18.9,60.4,'a',1.05],[14.8,58,'a',1],[17.4,57.9,'c',.95]].entries())rooted('dark-'+i,'act4-bamboo-'+kind,[x,y],{yaw:i*77,scale:s});
const canes=[];
const grove=(id,at,kind='a',scale=1)=>{canes.push(id);rooted(id,'act4-bamboo-'+kind,at,{yaw:canes.length*67%360,scale});};
// Groves that stand between the clearings and stop a shot: sixteen of them, and each can be felled.
[[113.2,64,'c'],[134.6,71.4,'a'],[113.6,71.8,'a'],[110.4,70.6,'c'],[105.6,63.2,'a'],[81.4,59.6,'c'],[65.8,59.1,'tall'],[64,60.6,'tall'],[66.2,61.3,'tall'],[58.4,59.6,'c'],[45.6,67.2,'a'],[46,60.2,'c'],[37.8,61.2,'tall'],[33.4,61.2,'c'],[33.4,69,'tall'],[66.4,55.2,'a']].forEach(([x,y,kind],i)=>grove('cane-'+i,[x,y],kind,.95+i%3*.08));
rooted('ruin-cane','act4-bamboo-b',[117.4,87.9],{yaw:40,scale:.9,part:'ruin-house'});k.prop('new-cane','act4-bamboo-b',[74,96.4],{yaw:10,scale:.62});
rooted('knot-a','act4-knot-mark',[146.6,81.9],{yaw:20,r:.3});k.prop('knot-b','act4-knot-mark',[40.2,58.2],{yaw:-30}).prop('knot-c','act4-knot-mark',[26,49],{yaw:10});

// Half the first clearing was cut the last autumn anyone came. The stools are still sharp.
for(const [i,[x,y,s]] of [[131.8,75.4,1.05],[132.6,73.4,.75],[121.6,73.4,.9],[122.6,70.2,.8],[120.6,68.6,.85],[119,65.2,.9],[130,66.4,1],[118.8,72.6,.9],[129.2,76.4,.9],[133.2,69.6,.95],[131.6,68.2,1.1],[128.6,67,.9],[123.4,74,1.1],[121,76,.95],[122.4,68.2,1.05],[120,66.6,.9],[117,72.4,.85],[124.2,77,.8],[127.4,74.4,.8]].entries())rooted('stool-'+i,'act4-bamboo-cut',[x,y],{yaw:i*71,scale:s,r:.5});
for(const [i,[x,y,s]] of [[122.8,65.4,1],[125.9,65.2,.92],[135.4,67.6,.95],[120.6,73.8,.9],[17.6,43.6,.95],[17.2,51.6,1.05],[22.6,51.4,.95]].entries())rooted('left-'+i,'act4-bamboo-tall',[x,y],{yaw:i*97,scale:s});

// The step between the two plots, where its stones still hold.
k.lay(k=>{for(const [i,[x,y,yaw,w]] of [[123.9,65.6,-68,.8],[124.9,68.4,-62,.7],[125.9,75.4,-74,.8],[126.9,78,-66,.6]].entries())k.prop('baulk-'+i,'land-field-dyke'+(i%2?'':'-b'),[x,y],{yaw,axes:[w,1,1],pad:false,airborne:true,floor:true,part:'canes',z:+(8.02-(i%2)*.12).toFixed(2)});});

// Granite that stayed when the rest rotted, moss to the shoulders.
k.corestones('cores',{rows:[[61,39.4,1.7],[63.6,38.6,2.1,{split:true,yaw:80}],[67.2,39.6,1.5],[59.2,41.4,1],[88,82.4,1.5],[95.4,84.6,1.3],[88.6,86.6,1.2],[86.4,41,1.4],[87.4,48,1.2],[98.8,55.4,1.1],[98.2,72.4,1.4],[87.4,64.8,1.2],[116,46.4,1.8],[119.4,49.4,1.1],[143.6,48.8,1.8,{long:1.5}],[140.6,51,1.2],[70.6,36.4,1.3],[79.6,36.2,1.7],[77.6,35.4,1.2],[22,41.4,1.7],[30.6,40.6,1.3],[66.4,104.8,1.4],[80,88.6,1.2],[106.4,96.6,1.6,{split:true,long:1.7,yaw:15}],[104.4,98.4,.6],[108,98.6,.7],[119.2,62,.9],[132.2,59,1.2],[67.4,51.6,.9],[30,73,1.1],[63,58.6,.6],[67.7,59.4,.7],[36.9,63.8,.45],[35.9,66.2,.55],[37.6,64.5,.3],[36.5,62.9,.35],[109,106.4,1.2],[137.6,98.6,1.3],[24,96.4,1.5],[20,104,1.1]]});
k.corestones('neodeol',{box:[70,24,88,42],where:(x,y)=>smooth(6-Math.abs(x-79-(y-32)*.35),0,3),count:34,size:[.6,1.7],pile:.4});

// ------------------------------------------------------------ the forest
// Where no cane stands: the open rooms.
const inside=(poly,x,y)=>{let r=false;for(let a=0,b=poly.length-1;a<poly.length;b=a++){const [p,q]=poly[a],[s,t]=poly[b];if(q>y!==t>y&&x<(s-p)*(y-q)/(t-q)+p)r=!r;}return r;};
const open=[[[105,56],[114.4,57],[113.4,61.6],[105,60]],[[15,48.5],[30,49],[31,57.5],[15,57.5]],[[29,94],[44,88],[66,90],[62,100],[59,107],[53,114],[28,114],[26,102]],[[112,99],[136,99],[138,108],[128,113],[114,110]],[[46,82],[54,78],[64,80],[66,88],[60,94],[46,92]],[[39,34],[50,30.6],[60,34],[60,42],[42,43]],[[116,50],[131,50],[134,58],[120,63]],[[86,82],[98,82],[99,95],[86,97]],[[107,84],[129,79],[130,96],[109,98]],[[136,97],[150,97],[149,107],[137,108]]];
const CANES=600,rooted2=(k,id,q)=>{let z=Infinity;for(let n=0;n<7;n++)z=Math.min(z,k.ground(q.x+(n<6?Math.cos(n*1.047)*q.r*.75:0),q.y+(n<6?Math.sin(n*1.047)*q.r*.75:0)));k.prop(id,'act4-bamboo-'+q.kind,[+q.x.toFixed(2),+q.y.toFixed(2)],{yaw:Math.round(q.yaw),scale:+q.scale.toFixed(2),pad:false,airborne:true,floor:true,part:'canes',z:+(z-.06).toFixed(2)});};
let stand;const height=k=>stand??=(()=>{const l=k.land,rows=[];for(const t of l.trails)t.line.forEach((p,i)=>{if(i%2===0)rows.push([p[0],p[1],p[2],1,/^(gap|rim|hide-way|graves|down|pool)/.test(t.id)]);});for(const s of l.shelves)if(s.id!=='rest-act4-05')for(let y=s.at[1]-12;y<s.at[1]+12;y+=2)for(let x=s.at[0]-16;x<s.at[0]+16;x+=2)if(l.sample(l.way,x,y)<-.8&&!l.trails.some(t=>nearest(t.line,x,y).d<t.half))rows.push([x,y,l.at(x,y),0,Math.hypot(x-64.4,y-42.6)<4]);for(let i=0;i<=8;i++)rows.push([84+i*1.925,62.2+i*.15,9.6]);return rows;})();
// The lens looks from the south, 42 degrees down: heads of cane may not come between it and anyone on a way. An old cane carries its head
// so high that it may stand close before one: then only its stems cross the picture.
const heads={low:[3.2,9.4,13.6],tall:[6.4,11.6,13]};
const hides=(x,y,z,kind='low',wood=false)=>{const [from,to,room]=heads[kind];return height(k).some(([a,b,c,walked,byway])=>{const d=y-b;if(wood&&byway||d<.4||d>15||Math.abs(x-a)>(walked?1.7:3))return false;const line=c+1+d*.9;return line>z+from&&line<z+(walked?to:room);});};
// Farther off the forest has a grain: it followed the strips of the old fields downhill, and between two strands one looks far in.
const strand=(x,y)=>{if(y>98&&Math.abs(x-92)<6.5)return false;const u=(x+3.2*Math.sin(y*.075)+2.4*fbm(x*.05,y*.05,2,71))/8.6;return u-Math.floor(u)<.46;};
// Where it stands close in spite of that, over the byways too: behind the rooms, so that each has a dark side to the north.
const thick=[[[71.5,46],[80,42],[82,50],[77,55],[72.8,55]],[[103,52],[106,53.6],[116,54.6],[115.6,61],[104,57]],[[118,58],[137,58],[143,66],[140,70],[134,66],[118,65]],[[56,46],[68,46.6],[68,54],[50,55]]];
// Lanes with cane set tight on both hands: [line, half, rows on the north or right, rows on the other].
const lanes=[[[[115,68.7],[108,66],[102.6,64.3]],1.7,2,2],[[[82.8,62.1],[79,61.2],[75.8,60.4]],1.6,3,2],[[[30,66.1],[14,69.2]],3.4,2,1],[[[12,64],[11.4,74]],-1,2,1],[[[150.8,52],[151,55],[148.4,61.4],[151,68],[152,72.6]],1.2,2,2]].map(([l,...o])=>[curve(l,.5),...o]);
// The tower is seen from the granite back between two shoulders of forest.
const seaward=(x,y)=>{const dx=x-133.6,dy=y-36.4,m=-dx*.617-dy*.787;return m>0&&Math.abs(dx*.787-dy*.617)<4.4+m*.06;};
const ring=(x,y)=>Math.hypot(x-74,(y-97.4)*1.06);
// Dense along every way and room, thinner behind; what is far from any feet goes first when there are too many.
k.lay(k=>{const l=k.land,rows=[],at=(f,x,y)=>l.sample(f,x,y),clear=(x,y,r)=>set.every(([a,b,c])=>Math.hypot(x-a,y-b)>c+r+.3)&&spots.every(([a,b])=>Math.hypot(x-a,y-b)>r+.7)&&wallsOf.every(p=>nearest(p,x,y).d>r+.15);
  const plant=(tag,step,want)=>{for(let j=0;j*step<112;j++)for(let i=0;i*step<158;i++){const h=n=>hash(i,j,n+tag.length*91),x=3+(i+.5+(h(1)-.5)*.9)*step,y=11+(j+.5+(h(2)-.5)*.9)*step,way=at(l.way,x,y);
    if(at(l.wet,x,y)<1.3||l.slopeAt(x,y)>54||l.trails.some(t=>nearest(t.line,x,y).d<t.half+1.15))continue;const [kind,scale,p]=want(x,y,way,h)??[];if(!kind||h(3)>p)continue;
    const r=(k.doodads['act4-bamboo-'+kind].act1Model.solid[0]/2)*scale;if(way<r+.25||!clear(x,y,r*1.05+.1)||rows.some(q=>Math.hypot(q.x-x,q.y-y)<(q.r+r)*1.0+.06))continue;rows.push({x,y,r,kind,scale,yaw:h(5)*360,tag,far:way+(x<8||x>156||y<16||y>116?16:0)+h(6)*4});}};
  for(const [n,[line,half,a,b]] of lanes.entries())for(const side of [-1,1])for(let j=0;j<(side<0?a:b);j++){const total=nearest(line,...line.at(-1)).total,off=half+1.75+j*2.15;
    for(let m=.6+j%2;m<total;m+=2.05){const i=Math.min(line.length-2,Math.floor(m/total*(line.length-1))),p=line[i],q=line[i+1],L=Math.hypot(q[0]-p[0],q[1]-p[1])||1,h=u=>hash(Math.round(m*10),j+n*7+(side>0?3:0),u),x=p[0]+(q[1]-p[1])/L*side*off+(h(1)-.5)*.5,y=p[1]-(q[0]-p[0])/L*side*off+(h(2)-.5)*.5;
      const kind=side<0&&j?h(3)<.5?'a':'c':'tall',scale=.92+.22*h(4),r=(kind==='tall'?.95:k.doodads['act4-bamboo-'+kind].act1Model.solid[0]/2)*scale;
      if(at(l.wet,x,y)<1||l.slopeAt(x,y)>58||l.trails.some(t=>nearest(t.line,x,y).d<t.half+r+.1)||!clear(x,y,r)||rows.some(q=>Math.hypot(q.x-x,q.y-y)<(q.r+r)*.92))continue;rows.push({x,y,r,kind,scale,yaw:h(5)*360,tag:'lane',far:-9});}}
  plant('dead',2.15,(x,y,way,h)=>{const r=ring(x,y);return r>6&&r<14.4?['flowered',.82+.3*h(4),.97]:null;});
  plant('bamboo',2.6,(x,y,way,h)=>{if(open.some(p=>inside(p,x,y))||k.bare(x,y)>.35||ring(x,y)<14.6||seaward(x,y)||x<14&&y>34&&y<59.4)return null;
    const wood=thick.some(p=>inside(p,x,y));if(way>5.5&&!strand(x,y)&&!wood)return null;const z=l.at(x,y),low=!hides(x,y,z),high=!hides(x,y,z,'tall',wood);if(!low&&!high)return null;
    return [high&&(!low||way>5.5&&h(7)<.6||h(7)<.3)?'tall':h(8)<.42?'a':h(8)<.58?'b':'c',.88+.3*h(4),y>108?.6:way<14?.96:.8];});
  rows.sort((a,b)=>a.far-b.far);console.log('대',rows.length,rows.filter(q=>q.tag==='dead').length);rows.slice(0,CANES).forEach((q,i)=>rooted2(k,`${q.tag}-${i}`,q));});
const all=[[8,16],[156,16],[156,116],[8,116]];
k.sow('sasa',{poly:all,between:[-9,60],patch:.42,high:1.2,way:1.4});
k.sow('sasa',{poly:[[66,90],[82,90],[82,105],[66,105]],patch:.8,high:.5,way:-6});
k.sow('reed',{poly:[[31,94],[60,93],[60,99],[33,98]],patch:.6,high:.95,way:.6},{poly:[[29,101],[58,101],[53,106.6],[32,106]],patch:.55,high:1.05,way:.6},{poly:[[47,83],[66,83],[66,92],[46,91]],patch:.7,high:.9,way:1.4});
{const round=(x,y,a,b=a)=>Array.from({length:14},(_,i)=>{const t=i/14*6.283,w=1+.13*Math.sin(i*2.3+x);return [+(x+Math.cos(t)*a*w).toFixed(1),+(y+Math.sin(t)*b*w).toFixed(1)];});
  k.sow(null,...[[131,72,6,2.8],[119,69.8,4.6,2.4],[72.4,60,4.6,3.6],[65,56,6,1.5],[65,64,4.6,1.2],[41,64.6,5,3.6],[32,65.6,2.6,2.8],[57,79.4,6,2.6],[117,91,6,2.6],[108,50,4.4,3.6],[50,38.6,7,3.6],[19,47,4.6,3.2],[14,80,3.4,3],[125,57,6,3.4],[133,37,10,6]].map(a=>({poly:round(...a)})));}
k.scatter({id:'fern',of:{fern:3,'mountain-grass':1},step:2.4,scale:[.7,1.3],slope:[0,42],way:[.8,30],limit:130,density:(x,y,a)=>a.wet<4?.8:.3});
k.bank({limit:50}).brush({density:.3});

k.anchors({start:[150.4,84],low:[128,72],bridge:[100.4,63.6],mid:[70,60],wall:[40,64.4],false:[21,68],back:[72,60],gap:[42.4,57.8],exit:[19.6,47],out:'exit','trace-kiln':[108.6,49.6],'trace-spring':[95.2,43],'trace-hide':[65,43],'trace-ruin':[119,92.8],'trace-pool':[58,80.4],'trace-sight':[143.4,100],'trace-graves':[49,41.6],'trace-west':[14,79.8],'trace-mounds':[133.6,78.2],'trace-flower':[74,99.4],'trace-back':[133.6,36.4],'trace-yard':[124.6,57.6],end:[27.6,45.8]});
const foe=(id,at,kind,level,role,look)=>k.actor(id,at,{kind,level,role,look});
foe('low-shade',[130,70],'shade',22,'A1',[146,82]);foe('low-shade-b',[125,75],'shade',22,'A1',[146,82]);foe('low-hound',[121,70],'hound',22,'A1',[140,76]);foe('low-boar',[114.6,68.6],'boar',22,'A1',[134,74]);foe('low-ghost',[127,67.4],'ghost',22,'A1',[140,76]);
foe('far-human',[77,60.8],'human',22,'B1',[100,63]);foe('far-human-b',[73,58],'human',22,'B1',[100,63]);foe('far-lamp',[68,63],'dokkaebibul',22,'B1',[100,63]);foe('far-lamp-b',[74.4,64],'dokkaebibul',22,'B1',[100,63]);foe('far-boar',[61.4,56.6],'boar',22,'B1',[84,62]);
foe('wall-stone',[44,65.4],'stoneLantern',23,'C1',[60,58]);foe('wall-shade',[39,67],'shade',22,'C1',[60,58]);foe('wall-shade-b',[35.4,65],'shade',22,'C1',[60,58]);foe('wall-ghost',[31.6,66.4],'ghost',23,'C1',[60,58]);
foe('gully-ghost',[94.6,57],'ghost',22,'X1',[94,76]);foe('gully-drowned',[92.6,72],'drowned',22,'X1',[94,82]);foe('kiln-lamp',[110,51.4],'dokkaebibul',22,'X2',[122,60]);foe('kiln-shade',[106.4,52],'shade',22,'X2',[122,60]);
k.spawn('hush/0',[73.4,62.6],{kind:'shade',level:23,role:'S1'}).spawn('hush/1',[60.4,61],{kind:'shade',level:23,role:'S1'}).spawn('hush/2',[76,57.6],{kind:'human',level:22,role:'S1'}).spawn('hush/3',[54,60],{kind:'hound',level:22,role:'S1'}).spawn('hush/4',[48,61.6],{kind:'human',level:22,role:'S1'});
k.rest([157.6,92,3.4],{name:'대숲 어귀',size:4.6,heading:[145,80]});
k.walk('start','low','bridge','mid','wall','false').walk('wall','gap','exit').walk('low','trace-yard','trace-kiln','trace-back','start').walk('low','trace-spring','mid').walk('mid','trace-hide').walk('low','trace-mounds').walk('trace-mounds','trace-ruin','trace-flower','trace-pool').walk('start','trace-sight','trace-ruin').walk('trace-pool','wall','trace-west','trace-pool').walk('gap','trace-graves','trace-hide');
await k.build();
