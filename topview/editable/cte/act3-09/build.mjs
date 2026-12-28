// 29장 · 현묵의 흔적과 한태록. A river comes out of the granite, and eighty years ago the gap it had cut was shut.
// The dam is only as much wall as the rock left to be built: between a shoulder, two knuckles and a back of granite, with
// the gate of five arches in the middle. Behind it a hamlet went under with its road; the road can still be waded, past the
// ridge of a roof and in under the arches. The people were moved to the foot of the hill below, where a race cut through
// the rock turned their mill, and then the company came and pitched its ranks in their yards.
import {chapter,form} from '../act2-kit/kit.mjs';
import {terrace,blockwork,slabs} from '../landform/landform.mjs';
import {wallrun} from '../landform/town.mjs';
const {smooth,fbm,lerp}=form;

const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const LOW=5,BERM=9,TOP=12.6,SILL=8.2,LAKE=SILL-.12,GX=66,GY=43;
const k=chapter({stage:29,title:'현묵의 흔적과 한태록',size:[134,124],play:[8,12,126,112],campaign:{behaviors:{
  'shield-a':keep('field',12),'shield-b':keep('field',12),'archer-a':keep('dam-w',9),'archer-b':keep('dam-e',9),
  'rear-guard':keep('berm-e',9),'rear-ledger':keep('berm-e',10),
  'camp-human':wait(12,'hunt','camp'),'camp-human-b':wait(12,'hunt','camp'),'camp-ghost':wait(13,'hunt','camp'),'stream-drowned':wait(12,'hunt','stream'),'stream-drowned-b':wait(12,'hunt','stream'),
  'npc-taerok':wait(9)}}});


// ── The valley: a shelf above, a gap, and the bowl below it.
k.form((x,y)=>{
  const n=fbm(x*.045,y*.045,3,51)-.5;
  const low=5.1+n*.9-1.5*smooth(y,101,120)+8*smooth(x,8,-4)+4.4*smooth(x,25,11)*smooth(y,76,54)+3.4*smooth(x,98,113)*smooth(y,86,58)+8*smooth(x,117,132)*(1-.65*smooth(y,90,104));
  const high=8.5+n*1.2+8*smooth(y,13,-3)+7.4*smooth(x,25,11)*smooth(y,16,28)+5*smooth(x,18,2)+5.4*smooth(x,103,120);
  return lerp(high,low,smooth(y,45,53));
});
k.grain({relief:.9,swell:.6,rib:.8,bed:.4});
k.erode({deep:3.4,force:1.3,where:(x,y)=>Math.max(smooth(y,11,5),smooth(x,10,4)*smooth(y,48,56),smooth(x,120,126)*smooth(y,44,52))});
// What the dam leans on, from west to east: the shoulder, the two knuckles beside the gate, the back under the tower.
k.dome({at:[21.6,48],r:[9,6.6],yaw:-12,rise:5.4,sheets:4,seed:61,lean:[-.05,-.1]});
k.dome({at:[50,49.6],r:[4.6,5.6],yaw:0,rise:7.6,sheets:3,lift:1.2,seed:63});
k.dome({at:[81.2,49.8],r:[4.2,5.4],yaw:10,rise:7.2,sheets:3,lift:1.2,seed:67});
k.dome({at:[108.6,46.4],r:[9,7.4],yaw:14,rise:5.8,sheets:4,seed:71,lean:[.05,-.12]});
// The nose that hides the falls from the camp; the pavilion's rock; the hill's bare feet.
k.dome({at:[51.4,61.4],r:[5.6,4.6],yaw:-18,rise:4.2,sheets:3,lift:1.1,seed:73});
k.dome({at:[69.4,99.4],r:[4.8,7.4],yaw:8,rise:3.4,sheets:4,lift:.9,seed:79});
k.dome({at:[4,94],r:[8,9],yaw:20,rise:6,sheets:4,seed:83});
k.dome({at:[124.6,88],r:[8,10],yaw:-10,rise:5.4,sheets:4,seed:89,lean:[-.1,0]});
k.dome({at:[126,56],r:[10,8],yaw:30,rise:6,sheets:4,seed:97});
k.dome({at:[48,3],r:[13,6.6],yaw:4,rise:5.6,sheets:4,seed:101}).dome({at:[96,4],r:[14,7.4],yaw:-8,rise:6.4,sheets:4,seed:103}).dome({at:[5,17],r:[8,9],yaw:0,rise:6,sheets:4,seed:107});

// ── Made ground.
k.shelf('dam-west',[44,GY,TOP],{shape:[{line:[[34,GY,4],[52.4,GY,4]]}],lip:1.2,exact:true}).shelf('dam-east',[92,GY,TOP],{shape:[{line:[[79.6,GY,4],[99,GY,4]]}],lip:1.2,exact:true});
k.shelf('berm-west',[38,53,BERM],{shape:[{line:[[33.4,53.2,4],[44,53.2,4]]}],lip:1.6,exact:true}).shelf('berm-east',[94,53,BERM],{shape:[{line:[[86.4,53.2,4],[105,53.2,4]]}],lip:1.6,exact:true});
k.shelf('field',[51,80,LOW],{shape:[{line:[[36,83,3.4],[50,79.6,5.4]]}],lip:3}).shelf('field-east',[90,82,LOW],{shape:[{line:[[82,81,3.6],[93,83,4]]}],lip:3});
k.shelf('sunrise',[15,32,15.6],{r:4,lip:3}).shelf('up-out',[119,36,13.4],{r:4,lip:3}).shelf('low-out',[118,100,4.6],{r:4,lip:3});

// ── Ways. Below: the road, the village lane along the race, the far side of the brook.
k.trail('road',[[11,101,4.4],[20,95.4,4.7],[27,91.4,4.9],[35,86.4,LOW],[46,81.6,LOW],[56,80,LOW]],{half:1.8});
k.trail('lane',[[17.6,96.8,4.6],[15.8,89,4.9],[16.6,81,5.3],[16,73,6],[17.6,66,7],[20.4,60,8.1],[24.4,55.2,BERM],[28.4,53.4,BERM]],{half:1.2,shoulder:1.2}).trail('over-shoulder',[[20.4,60,8.1],[17.2,54.8,9.7],[14.2,49.6,11.7],[14.4,43,12.9]],{half:1,shoulder:.9});
k.trail('nose',[[43,54,BERM],[47,56.6,8.9],[50.8,60,8.9]],{half:1.2,shoulder:1}).trail('west-bank',[[55.4,79,LOW],[58.2,73,4.9],[58.8,67,4.6],[59.6,62,3.9]],{half:1,shoulder:1.2}).trail('east-bank',[[76,80,LOW],[78.6,72.6,5.1],[77.4,66,4.8],[74.6,61.6,3.9]],{half:1.1,shoulder:1.2});
k.trail('low-road',[[76,80,LOW],[86,82.4,LOW],[95,86.4,LOW],[104,91,LOW],[112,96.6,4.8],[118,100,4.6]],{half:1.7}).trail('east-up',[[96,85.4,LOW],[104,81,5.7],[110.6,76,6.6],[114.8,69,7.6],[115,61,8.5],[111.4,55.4,BERM],[105,53,BERM]],{half:1.3,shoulder:1.3});
k.trail('to-rock',[[76,81,LOW],[74,87,4.9],[72,92.4,5.4],[70.4,97,7]],{half:1.1,shoulder:.9}).trail('landing',[[50,86,LOW],[52.6,92,4.3],[53.4,97.6,3]],{half:1.2,shoulder:1.4});
k.trail('south',[[14,100,4.4],[21,105,4.1],[31,107.4,3.8],[42,107.8,3.5],[53.6,107.6,2.6]],{half:1.1,shoulder:1.3}).trail('south-east',[[64.4,107.6,2.7],[72,112.4,2.6],[83,109.8,3.1],[96,107.8,4],[106,104.8,4.4],[113.6,98.4,4.7]],{half:1.1,shoulder:1.3});
// Above: the crest from rock to rock, the round of the lake, the ramp from the drowned road to the crest.
k.trail('to-sunrise',[[34,GY,TOP],[27,43,12.7],[21,42.6,13.5],[14.4,43,12.9],[10,39,14],[9.8,34,15.2],[15,32,15.6]],{half:1.4,shoulder:1.2}).trail('to-out',[[99,GY,TOP],[105,41.6,13.5],[111,40.6,14],[116.4,40,13.7],[119,36,13.4]],{half:1.5,shoulder:1.4});
k.trail('round',[[15,32,15.6],[10.8,27,13.9],[12.8,21.6,11.9],[18.6,17.6,10],[25,16.2,9],[33,14.8,8.9],[44,13.4,9],[56,13.2,9],[63,13.4,8.8],[76,13.8,8.9],[90,14.4,9],[102,16.6,9.4],[110,22.4,10.7],[115,29,12.2],[119,36,13.4]],{half:1.1,shoulder:1.3});
k.trail('west-shore',[[25,16.2,9],[23.4,23,8.7],[25.4,30,8.5],[30.2,34.6,8.3]],{half:1.2,shoulder:1.3}).trail('east-shore',[[102,16.6,9.4],[104,21,8.9],[103.6,25.4,8.3]],{half:1.2,shoulder:1.3}).trail('ramp',[[85,35.4,8.1],[92,36.2,9.6],[99,37.2,11.5],[103,40.6,12.9]],{half:1.1,shoulder:.8});

// ── Water. The lake behind the dam; the river under it; the race through the rock; a spring among the boulders.
k.pond('reservoir',{at:[60.05,26.03],shape:[{line:[[37,24.6,7],[52,27,9.4],[66,27.6,9.6],[82,26.4,9],[95,25.4,6]]},{line:[[42,33,4.6],[66,33,5.4],[88,32,4.6]]},{line:[[31.4,30.6,2.6],[40,30,4]]}],level:LAKE,depth:3.4,shore:3,flow:[0,1]});
k.beck('inflow',[[73,-2,14.6,1.5,2.4],[72,2,14.6,1.6,2.4],[70.6,5,11.6,1.8,2.6],[69.4,8.4,11.6,1.8,2.6],[69,10.6,8.62,2.4,2.4,.3],[69,14.6,8.62,2.8,2.4,.3],[69,17,8.2,2.8,2,.4],[69,18.4,8.2,2.8,2,.4]],{depth:.4,flow:.4});
k.beck('river',[[66,46.6,3.3,9,1.6,1.5],[66,53,3.3,8.4,2.4,1.5],[66.6,58,3.3,6.4,3,1.1],[67,61.4,3.3,5.4,3,.3],[66.8,64.4,2.7,4.6,3.4,.8],[66,70,2.7,4.3,3.4,1.2],[65.6,76,2.7,4.4,3.4,1.2],[66,82,2.7,4.3,3.4,.9],[65.8,86.4,2.7,4.4,3.4,.3],
  [63.6,90.6,2,3.7,3.4,.7],[60.2,96,2,3.5,3.4,1.1],[58.4,102,2,3.5,3.4,1],[59,107.6,2,3.8,3,.3],[62,112.4,1.4,4.4,3.6,.6],[66,118,1.4,4.8,4,.9],[67,127,1.4,5,4,.9]],{flow:.5});
k.beck('race',[[30.4,37.4,7.72,.9,.7],[30.5,42,7.72,.9,.6],[30.7,48,7.72,.9,.7],[30.2,54,7.72,.9,.8],[29.4,57.8,7.72,.8,1],[28.9,59.8,5.9,1.1,1.6],[27.6,63.4,5.9,1,1.6],[26.2,66.6,5.3,1,1.6],[23.8,71,5.3,1,1.6],[22.4,74.6,5.3,1.1,1.6],[21.4,78,4.7,1.7,1.8],[21.4,82.4,4.7,1.7,1.8],[22.6,86,4.2,1,1.6],[24,90,4.2,1,1.6],[25.4,94.6,4.2,1,1.6],[29,99.8,3.5,1,1.6],[37,102.4,3.5,1,1.6],[43.4,102.4,3.5,1,1.6],[49.4,103.6,2.7,1.1,1.8],[53,104.6,2.7,1.1,1.8]],{depth:.3,flow:.3});
k.beck('brook',[[110.2,59.4,8.3,.9,1.6],[109.2,62.6,8.3,1.1,1.6],[108.4,65.6,6.8,.9,1.6],[107.4,69.4,6.8,1,1.6],[105.6,74,5.3,.9,1.6],[103.4,79.4,5.3,1,1.6],[101.4,84,4.6,.9,1.6],[99,90,4.6,1,1.6],[96.4,95.4,3.9,1,1.8],[91,100.6,3.9,1.1,1.8],[84.6,102.8,3.1,1.1,1.8],[78.6,105.4,3.1,1.2,1.8],[73.6,108.6,2.2,1.2,2],[69,110.4,2.2,1.2,2]],{depth:.28,flow:.3});

// The kit draws the lip of every fall right across low ground beside it. Away from its own bed it is taken out again.
{const beds=k.plan.streams.map(s=>form.curve(s.points,.7)),lips=k.plan.pools.map(p=>[+(p.level+.1).toFixed(6),p.stream]),seen=new Map(),key=(x,y)=>Math.round(x*5)+','+Math.round(y*5);
const names=k.plan.streams.map(s=>s.id);
k.touch((x,y,z)=>{const lip=lips.find(([v])=>Math.abs(v-z)<1e-6),q=lip&&form.nearest(beds[names.indexOf(lip[1])],x,y);seen.set(key(x,y),q&&q.d>q.row[3]+1.6?null:z);return z;});
k.touch((x,y,z)=>{if(seen.get(key(x,y))!==null)return z;let sum=0,all=0;
  for(const [a,b] of [[1,0],[0,1],[1,1],[1,-1]]){const side=[1,-1].map(s=>{for(let i=1;i<6;i++){const v=seen.get(key(x+a*i*s*.8,y+b*i*s*.8));if(v!=null)return [i,v];}return null;});
    if(side[0]&&side[1]){const [[i,u],[j,v]]=side,w=1/(i+j)**3;sum+=w*(u*j+v*i)/(i+j);all+=w;}}
  return all?sum/all:z;});}

// The road that went under: a hand of water stands on it.
const sunk=form.curve([[24.6,27.6],[33,30.6],[44,33.6],[56,35.2],[66,35.8],[77,35.2],[87,32.6],[96,28.6],[103.6,25.2]],.6);
k.touch((x,y,z)=>{const g=Math.abs(x-GX);
  if(g<9.7&&y>40&&y<47)return SILL-.06;if(g<9.7&&y>36&&y<=40)return LAKE-.2;if(g<10.4&&y>=47&&y<53)return Math.min(z,1.9);
  if(y<38.6&&y>20){const q=form.nearest(sunk,x,y);if(q.d<3.4&&z<LAKE)z=Math.max(z,lerp(LAKE-.24-.06*fbm(x*.7,y*.7,2,5),LAKE-3,smooth(q.d,1.35+.4*fbm(x*.4,y*.4,2,7),3.4)));}
  // The rock in the lake.
  const d=Math.hypot((x-75)/4.6,(y-24.4)/3.4)+(fbm(x*.3,y*.3,2,19)-.5)*.5;if(d<1)z=Math.max(z,5.4+5.4*Math.sqrt(1-d*d));
  // The way down into the race, and the stair up to the crest.
  if(Math.abs(x-30.4)<1.2&&y>35.4&&y<39.4)return lerp(8.22,7.46,smooth(y,36,39.2));
  if(Math.abs(x-98.2)<3.2&&y>48.2&&y<54.4)return Math.min(z,TOP-.5-Math.max(0,y-48.7)*.58);
  return z;});
// Granite comes apart in sheets where the river has bared it, and in blocks where the hill has.
{let copy=new Map();const key=(x,y)=>Math.round(x/.8)+','+Math.round(y/.8),at=(x,y)=>{const i=Math.floor(x/.8),j=Math.floor(y/.8),f=x/.8-i,g=y/.8-j,v=(a,b)=>copy.get((i+a)+','+(j+b))??copy.get(key(x,y))??5;return lerp(lerp(v(0,0),v(1,0),f),lerp(v(0,1),v(1,1),f),g);};
k.touch((x,y,z)=>{copy.set(key(x,y),z);return z;});
const banks=slabs(at,{yaw:24,size:[5.6,3.2],seed:29}),faces=blockwork(at,{yaw:-14,rise:1.3,size:[3.6,2.6],settle:.4,seed:31});
k.touch((x,y,z,c)=>{if(c.wet<.25)return z;const river=x>50&&x<82&&y>56?smooth(c.wet,.3,1.3)*smooth(c.wet,7.6,5)*smooth(fbm(x*.07,y*.07,2,37),.36,.5):0;
  const berm=(y>55&&y<61.5&&(x>33&&x<48||x>84&&x<108)||y>47&&y<51&&(x>100&&x<116))?1:0;
  const keep=smooth(c.way,-.1,1);
  if(river>0)z=lerp(z,banks(x,y,z),river*keep);
  return berm?lerp(z,faces(x,y,z),berm*keep):z;});}
// The terrace the first rank stands on: somebody's vegetable plots, once.
terrace(k,'camp',[[28,77.2],[32,77.2],[36,78],[40,77.2],[44,76.4]],{top:6.2,back:11,ease:2.4,steps:[2],part:'terrace'});
// Paddies going down to the river, each with a lip to hold its water.
const paddy=(x,y)=>{const t=(y-109.4-1.3*Math.sin(x*.12+.4)-.8*Math.sin(x*.31))/4.6,n=Math.floor(t);return {n,f:t-n,e:[25+n*3,37.5-n*2.4,48].reduce((d,v)=>Math.min(d,Math.abs(x-v-(y-111)*.4)),9)};};
k.touch((x,y,z,c)=>{if(y<108.6||x<13||x>54)return z;const {n,f,e}=paddy(x,y);if(n<0)return z;const on=smooth(x,14,18)*smooth(x,53,49)*smooth(c.way,-.1,.6);
  return lerp(z,3.35-n*.5+.36*Math.max(smooth(f,.66,.78)*(f>.95?.6:1),smooth(e,1.1,.6)),on);});

const strip=(p,x,y)=>p.reduce((c,a,i)=>{const b=p[(i+1)%p.length];return (a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]?!c:c;},false);
const plots=[[[30,101],[33,104.2],[44,105.2],[45.6,104.4],[43,101],[37,100.8]],[[104.4,95],[108,98],[103.6,101.6],[99.6,98]],[[8.6,76],[13.4,76.2],[13.6,78.8],[8.4,78.8]]];
k.touch((x,y,z,c)=>plots.some(p=>strip(p,x,y))&&c.wet>1.4&&c.way>.4?z+.11*Math.cos((y+x*.3)*Math.PI/.8/1.5):z);
k.paint((x,y,q,m)=>{const b=k.bare(x,y)+(fbm(x*.3,y*.3,2,9)-.5)*.5,n=fbm(x*.1,y*.1,3,31);
  if(Math.hypot(x-75,y-24.4)<5)return 'rock';
  if(form.nearest(sunk,x,y).d<1.5&&q.wet<.4)return 'path';
  if(b>.46&&q.way>.2)return 'rock';
  if(y>108.6&&x>15&&x<53&&paddy(x,y).n>=0)return paddy(x,y).f>.66||paddy(x,y).e<1?'grass':'dirt';
  if(plots.some(p=>strip(p,x,y)))return 'dirt';
  if(x>50&&x<82&&y>56&&q.wet>.2&&q.wet<4.6&&n>.42&&q.way>.3)return 'rock';
  if(q.wet<.2)return m;
  if(q.slope<20&&y>39&&y<47&&x>32&&x<101)return n>.62&&q.way<-1?'grass':'path';
  if(q.slope<22&&(y>49&&y<57.4&&x>32&&x<107||y>64&&y<92&&(x>28&&x<58||x>78&&x<98)))return n>.56?'grass':'dirt';
  if(q.slope<26&&x>9&&x<19&&y>60&&y<98)return n>.6&&q.way>1?'grass':'dirt';
  return m;});

const lay=(id,asset,x,y,z,yaw=0,o={})=>k.work(id,[x,y],z,{part:[asset]},{face:[x+Math.sin(yaw/57.3)*20,y+Math.cos(yaw/57.3)*20],part:id.split('-')[0],...o});
const lie=(id,asset,x,y,{sink=.1,...o}={})=>k.lay(k=>k.prop(id,asset,[x,y],{pad:false,airborne:true,floor:true,z:+(k.ground(x,y)-sink).toFixed(2),...o}));
const P=(id,asset,x,y,o={})=>k.prop(id,asset,[x,y],o);
k.work('water-gate',[GX,GY],SILL,{gate:['act3-water-gate']},{face:[GX,90],floor:true,part:'gate'});
// The wall stands only where there was no rock.
for(const [i,x] of [34.2,45.6,92.2].entries())lay('bank-'+i,'act3-revet',x,47.7,BERM,0,{floor:true});
for(const [i,x] of [37,43,89.6,95.6].entries())lay('foot-'+i,'act3-revet',x,57.9,BERM-3.6,0,{floor:true});
lay('flight','act3-flight',98.2,51.8,BERM,0,{floor:true,part:'bank'});
// The leaves, and the posts their ropes are tied to.
for(const [id,x] of [['w',39.8],['e',86.2]]){const o={pad:false,airborne:true,z:BERM};k.prop(`leaf-${id}-up`,'act3-leaf-up',[x,51.8],{yaw:0,...o,state:{flag:'leaf-'+id,is:false}}).prop(`leaf-${id}`,'act3-leaf-down',[x,51.8],{yaw:0,...o,state:{flag:'leaf-'+id,is:true}});}
k.prop('rope-w','act3-cleat',[45.2,44.8],{yaw:0}).prop('rope-e','act3-cleat',[91.6,44.8],{yaw:0});
k.bridge('low-bridge',[59.4,80,LOW],[72.6,80,LOW],{style:'cave-timber',width:3});
k.bridge('slot-bridge',[27.4,43,12.6],[33.4,43,12.6],{style:'timber'}).bridge('race-bridge',[27,53.4,BERM],[33.4,53.4,BERM],{style:'seop'}).bridge('road-bridge',[21.4,94.6,4.8],[27.6,91,4.9],{style:'granite'}).bridge('yard-bridge',[18.2,80.6,5.3],[24.8,80.2,5.1],{style:'seop'}).bridge('brook-bridge',[97,87.4,LOW],[103,90.6,LOW],{style:'seop'});

// ── The company: twelve tents, four ranks, and a table for one before every door.
const table=(i,x,y)=>P('table-'+i,'act3-soban',x,y,{yaw:(i*37)%90});let tents=0;
const rank=(row,x0,y,yaw,step,many,shut)=>{for(let i=0;i<many;i++){const x=x0+i*step,s=Math.cos(yaw/57.3);P(`tent-${row}${i}`,i===shut?'act3-tent-shut':'act3-tent',x,y,{yaw});table(tents++,x+s*1.4,y+s*4.6);}};
rank('a',29.8,69.8,0,4.9,4,1);rank('b',31.4,95.4,180,5,3,2);rank('c',86.6,70.8,0,5,3,1);rank('d',84.6,95.2,180,5,2);
P('quarters','act3-tile-house-cold',52.2,68.2,{yaw:4});P('rack-a','act3-spear-rack',47.2,74.4,{yaw:8});P('flag-0','act3-banner',49.4,73,{yaw:-6});P('flag-1','act3-banner-torn',55.4,73.2,{yaw:10});
for(const [i,[x,y,a]] of [[78.8,77,'act3-banner'],[80.4,88.4,'act3-banner-torn'],[54.4,42.4,'act3-banner'],[77.8,42.4,'act3-banner-torn'],[24.6,57.4,'act3-banner-torn'],[104,56,'act3-banner'],[20.6,98,'act3-banner-torn']].entries())P('flag-'+(i+2),a,x,y,{yaw:(i%3-1)*8});
P('rack-b','act3-spear-rack',82.4,75.8,{yaw:-12});P('rack-c','act3-spear-rack',36,41.2);P('fire-a','act3-brazier',40.4,81.6);P('fire-b','act3-brazier',88,81.6);P('fire-c','act3-brazier',50.4,42);P('fire-d','act3-brazier',81.8,42);P('fire-e','act3-brazier',18.6,76);
P('screen-a','act3-barricade',54.6,85.6,{face:[44,90]});P('screen-b','act3-barricade',44.6,86,{face:[36,92]});P('screen-c','act3-barricade',79.6,84.6,{face:[90,86]});P('screen-d','act3-barricade',35,55.4,{face:[36,72]});P('screen-e','act3-barricade',92,55.6,{face:[92,74]});
P('armour-a','act3-fallen-armour',45.6,78.4,{yaw:50});P('armour-b','act3-fallen-armour',92,88.6,{yaw:-30});P('goods-a','act3-goods-b',13.4,87.4,{yaw:20});P('goods-b','act3-goods-a',101.6,75.6,{yaw:-30});P('cart','act3-load-cart',26.6,85.6,{yaw:70});P('sacks','act3-sack-stack',47.8,90.6,{yaw:14});
P('watch-w','act3-watch-room-cold',22.4,38.4,{face:[24,60]});P('tower-e','act3-hollow-tower',108.4,45.4,{yaw:8});P('stake-mark','act3-stake',95.6,41.2);P('stele-top','act3-stele-scratched',12.2,31.2,{yaw:20});P('lamp-top','act2-lantern-post',18,31.4);

// ── The people who were moved here.
P('mill','land-water-mill',26.7,59.8,{yaw:0});P('millstone','land-millstone',22.4,64.2,{yaw:30});
P('house-a','act3-straw-house',9.8,83,{face:[20,85]});P('house-b','act3-bent-house',9.4,70.6,{face:[17,75]});P('house-c','act3-straw-house-b',11.2,61.6,{face:[20,66]});P('house-d','act3-tile-house-b-dark',117.4,81.4,{face:[104,84]});P('shed-a','act3-slate-shed',24.4,104.2,{face:[24,96],pad:true});P('shed-b','act3-board-shed',109.2,103.4,{face:[104,96]});
wallrun(k,'mud-a',[[13.4,95],[12.8,91],[13.8,88.6]],{kind:'mud'});wallrun(k,'mud-b',[[13.8,79.2],[13.4,75.6],[10.4,75.2]],{kind:'mud',assets:['act3-mud-wall','act3-mud-wall-fallen']});wallrun(k,'mud-c',[[14.2,66.8],[14.8,64.4]],{kind:'mud'});
wallrun(k,'yard-d',[[111.4,86.6],[113.4,89],[117,89.6]],{kind:'low'});wallrun(k,'yard-e',[[111.6,78],[113.4,75.4]],{kind:'low'});
P('jars-a','act2-jars',13.2,72.4,{yaw:80});P('jars-b','act2-jars',113,78.4,{yaw:-40});P('trough','land-trough',19,72.6,{yaw:60});P('well','act2-well',111.2,92.6,{yaw:20});P('rick','land-wood-rick',8,65.6,{yaw:60});P('hives','land-hives',119.6,73.6,{yaw:-70});
P('dangsan','act2-thick-tree',19.4,86.6,{yaw:140});P('cairn','act2-cairn',17.6,84.2);
P('willow-a','act2-willow-old',50,99,{yaw:60});P('willow-b','act2-willow-old',79.4,97.4,{yaw:200});P('wash-line','land-wash-line',49.6,94,{yaw:70});lie('wash-a','washstones',54.6,97.6);lie('wash-b','washstones',19.6,79.4);
for(const [i,[x,y,a,s]] of [[14.4,58.6,'land-winter-persimmon',1.1],[33.6,111.4,'land-winter-persimmon',1.2],[27.2,72.6,'act3-plum-tree',1],[48.6,64.6,'act3-maple-red',1.1],[82.6,64.4,'act2-maple',1],[112.6,71.6,'land-winter-persimmon',1],[104.6,86,'act3-plum-tree',1.1],[41.4,99.8,'act2-maple',.9],[76.6,92.6,'act3-maple-red',1]].entries())P('tree-'+i,a,x,y,{yaw:i*77,scale:s});
P('pine-a','act2-cliff-pine-a',48.6,48.4,{yaw:200,pad:false});P('pine-b','act2-cliff-pine-b',82.6,49.4,{yaw:20,pad:false});P('pine-c','act2-cloud-pine',72.4,101.2,{yaw:30,scale:.8});P('pine-d','act2-cliff-pine-a',74.6,24,{yaw:60,pad:false});P('pine-e','act2-cloud-pine',47.8,60.4,{yaw:80,scale:.7});
for(const [i,[x,y,a]] of [[5.4,77,'a'],[4.8,73.6,'c'],[6.6,66,'a'],[5.6,88.6,'b'],[122.6,77.4,'a'],[123,84,'c'],[30.6,111.6,'b']].entries())P('bamboo-'+i,'act4-bamboo-'+a,x,y,{yaw:i*50});
// What is left of the pavilion on its rock.
P('bay','act3-fallen-bay',69.6,99.4,{yaw:24,scale:.8});for(const [i,[x,y]] of [[66.9,97.4],[67.4,101.6],[72,98]].entries())lie('stump-'+i,'act3-tomb-post',x,y,{sink:.7,yaw:i*30});P('board','act2-baduk',68.4,95.6,{yaw:20});

// ── Under the lake.
const sink=(id,a,x,y,z,o={})=>k.lay(k=>k.prop(id,a,[x,y],{pad:false,airborne:true,z,...o}));
sink('drowned-house','act3-tile-house-dark',41.4,23.4,LAKE-3.5,{yaw:-24});sink('drowned-hut','act3-straw-house-old',52,28.6,LAKE-3.3,{yaw:38});
for(const [i,[x,y,yaw,z]] of [[34,27.8,-22,-1.3],[37,28.9,-17,-1.45],[39.8,30.6,-30,-1.7],[47.6,31,-14,-1.35],[50.6,31.8,-12,-1.6]].entries())sink('drowned-wall-'+i,i%2?'act3-yard-wall-worn':'act3-yard-wall-b',x,y,LAKE+z,{yaw});
sink('drowned-tree','land-winter-persimmon',45.4,30.4,LAKE-1.6,{scale:1.3});sink('drowned-pole','act3-sotdae-a',57.4,33.2,LAKE-1.8,{yaw:40});sink('drowned-pole-b','act3-sotdae-b',59,33,LAKE-2.2,{yaw:10});
P('hearth','land-hearth-ruin',30.4,20.8,{yaw:-16});P('chimney','land-chimney',26.8,20);P('jars-c','act2-jars',29.6,11.4,{yaw:10});P('tree-cove','land-winter-persimmon',35.4,11.2,{scale:1.2});P('willow-c','act2-willow-old',21,26.4,{yaw:20});
P('boat','act3-ferry',98.6,21.6,{yaw:66});P('keeper-hut','act3-lean-to',107.6,18.2,{yaw:-30});P('stakes-a','act3-stake',101.6,28.4);P('nets','act2-drying-rack',106.8,26.4,{yaw:60});
k.corestones('river-stones',{rows:[[58.6,59.4,1.5,{on:-.5}],[61,60.8,.9,{on:-.35}],[63.2,62.4,.8,{on:-.35}],[65.4,61.2,1,{on:-.4}],[68.2,62.6,.75,{on:-.3}],[70.6,61.4,1,{on:-.4}],[73.4,59.6,1.7,{on:-.5}],[75.6,57.4,1.2,{on:-.4}],[61.6,68.8,1.5,{on:-.5}],[70.8,73.4,1.9,{on:-.6,split:true}],[61.4,85.4,1.2,{on:-.4}],[70.4,86.6,1.6,{on:-.5}],[66.6,87.8,1,{on:-.4}],[63.8,88.6,.8,{on:-.3}],[56,93.4,1.4,{on:-.4}],[64.2,97.4,1.6,{on:-.5}],[62,104,1.3,{on:-.4}],[57.4,109.6,1,{on:-.4}],[61.6,110,1.4,{on:-.4}],[65.4,108.8,.9,{on:-.3}],[74.8,110.2,1.2,{on:-.3}]]});
k.corestones('grove',{rows:[[80.6,68.4,2.6,{tall:.9}],[83,64.8,1.9,{}],[82.4,66.6,1.3,{on:2.4}],[103.6,69.6,2.8,{split:true}],[101,66.4,1.7],[112.4,66,2.2],[106.4,63,1.6],[80.6,101,1.9],[88,104.6,2.2,{tall:.95}],[93.6,103.6,1.5],[104.4,74.8,1.3],[78.4,64.6,1.4],[98.6,96,1.6],[119.4,93.6,2.4,{split:true}],[24.4,67.2,.9],[60.4,8.6,1.8],[79.6,9.6,2.2],[37.6,10.2,1.6],[88.6,18.6,1.3],[25.4,26.4,1.1]],box:[78,60,122,110],count:12,size:[.6,1.6],where:(x,y)=>smooth(fbm(x*.09,y*.09,2,43),.46,.6)});

for(const [i,[x,y,z,yaw]] of [[-10,112,6,90],[-10,84,8,90],[34,134,1.6,0],[96,134,1.6,0]].entries())lay('city-'+i,['act3-quarter-c','act3-quarter-a','act3-quarter-b','act3-quarter-c'][i],x,y,z,yaw+(i===3?180:0));
k.sow('stubble',{poly:[[17,109.6],[52,108.8],[50,120],[18,120]],patch:.3},{poly:plots[1]}).sow('reed',{poly:[[24,19],[38,16.6],[38,22],[30,27],[24.6,26]],between:[7.6,8.7],patch:.4,way:.9},{poly:[[84,17],[102,18],[104,30],[96,31],[88,22]],between:[7.6,8.6],patch:.4,way:.9},{poly:[[70,60],[80,56],[80,66],[72,76],[70,70]],between:[2.6,4],patch:.4,way:.9},{poly:[[50,88],[58,88],[56,112],[50,112]],between:[1.8,3.2],patch:.4,way:.9});
k.scatter({id:'pine',of:{pine_a:55,pine_b:45},step:4,scale:[.9,1.5],slope:[0,46],way:[3,60],limit:70,density:(x,y)=>y<9||x<8&&y<58||x>117&&y<74?.7:x>76&&y>88||x>100&&y>58?.34:x<24&&y<30?.4:0});
k.brush({density:1}).bank({density:.7});

k.anchors({start:[13,99],field:[53,79],camp:[36,81],stream:[58.6,75],'dam-w':[44,43],'dam-e':[88.6,43],'berm-w':[37,54],'berm-e':[105,54],gate:[66,43.2,SILL+4.5],'gate-w':[57.6,43,SILL+4.4],'gate-e':[74.4,43,SILL+4.4],mark:[94.6,43],'rope-w':[45.2,43.2],'rope-e':[91.6,43.2],'foot-w':[39.8,54.6],'foot-e':[86.2,54.6],sunrise:[14.6,32.4],
  'exit-up':[119,35],'exit-low':[118,100],out:'exit-up',exit:'exit-up','trace-table':[31.2,76],'trace-table-b':[93.2,77],'trace-stele':[13.8,33.6],'trace-drowned':[28.6,25.6],'trace-arch':[62,41.4]});
k.actor('npc-taerok',[66,43.4,SILL+4.5],{kind:'taerok',level:18,role:'BOSS',look:[60,80]});
k.actor('shield-a',[50,78],{kind:'sealGuard',level:18,role:'A1',look:[30,88]}).actor('shield-b',[53,83],{kind:'sealGuard',level:18,role:'A1',look:[30,88]}).actor('archer-a',[38,43],{kind:'sealArcher',level:18,role:'B1',look:[38,80]}).actor('archer-b',[86,43],{kind:'sealArcher',level:18,role:'B1',look:[60,80]});
k.actor('camp-human',[33,79],{kind:'human',level:18,role:'A2',look:[20,94]}).actor('camp-human-b',[41,87],{kind:'human',level:18,role:'A2',look:[20,94]}).actor('camp-ghost',[27,79],{kind:'ghost',level:18,role:'A2',look:[18,94]});
k.actor('stream-drowned',[58.6,71],{kind:'drowned',level:18,role:'A2',look:[50,82]}).actor('stream-drowned-b',[73.4,87.6],{kind:'drowned',level:18,role:'A2',look:[60,82]}).actor('rear-guard',[94,54],{kind:'sealGuard',level:18,role:'B2',look:[90,76]}).actor('rear-ledger',[106,53],{kind:'ledgerGhost',level:18,role:'B2',look:[96,76]});
k.spawn('rear/0',[52,43],{kind:'sealGuard',level:18,role:'S1'}).spawn('rear/1',[32.6,43],{kind:'sealGuard',level:18,role:'S1'}).spawn('rear/2',[104,79],{kind:'human',level:18,role:'S1'}).spawn('rear/3',[88,86],{kind:'ghost',level:18,role:'S1'});
k.rest([5,108,4],{name:'봉문군 진영 아래 바위 밑',size:6});
k.walk('start','camp','field','berm-w').walk('field','stream').walk('start','berm-e','dam-e','gate-e','gate','gate-w','dam-w','sunrise').walk('dam-e','exit-up').walk('field','exit-low').walk('start','rope-w');
await k.build();
