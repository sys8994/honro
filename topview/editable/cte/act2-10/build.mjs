// 20장 · 돌아가는 길. Three ways lead out of the rock, and a road that nobody has walked for seventy years goes on from there.
// The middle way is the one the people take: low, then higher at every turn, over the lip of a fallen roof into the light.
// Above it the roots of the wood come through the ceiling, and that gallery ends in a window high in the cliff.
// Below it the water goes out by itself, and carries out whatever was set on it.
// Outside lay an inn on a road, and fields in steps under it down to the brook. The wood has all of it now.
import {chapter,form} from '../act2-kit/kit.mjs';
import {flowstone,fan} from '../landform/relief.mjs';
import {blockwork,rimstone} from '../landform/landform.mjs';
import {wallrun} from '../landform/town.mjs';
const {smooth,lerp,ridged,fbm,curve,nearest,hash}=form;

// Nothing holds a place here. It lies along the way, and comes together.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:20,title:'돌아가는 길',size:[156,122],play:[8,12,146,108],cave:true,campaign:{behaviors:{
  'dark-shade':wait(13,'hunt','dark'),'dark-shade-b':wait(13,'hunt','dark'),'ledge-bat':wait(14,'hunt','ledge'),'ledge-bat-b':wait(14,'hunt','ledge'),
  'hall-warden':keep('way-3',9),'hall-warden-b':keep('way-3',9),'hall-shade':wait(12)}}});

k.grain({broken:.8});
k.cave('way-out',{floor:0,wall:30,lens:8,shape:[[20,60,8],{line:[[24,58,5.4],[33,51.4,6]]},{line:[[42,48.6,10.4],[49,49.4,9]]},{line:[[57,46.6,7.4],[68,45,9.6],[79,46.6,11]]},
  {line:[[50,25.6,6.6],[61,24,7.4]]},{line:[[68,25,3],[82,25.8,3.2]]},{line:[[57,64,3],[63,70,4]]},{line:[[65,74.4,7],[72,74.4,7]]},{line:[[78,73,6.4],[90,73,6.8]]}],soft:4,
  // Bent low where they start, and a little more room at every turn.
  roof:{neck:4,hall:7.6,domes:[[46,46,10,11],[69.4,41,11,17.5],[82,46.6,12,15],[56,25,9,7],[68.6,74,8.4,8.8]],press:[{line:[[24,58],[31,53]],half:2.4,clear:3.7},{line:[[55,41],[57,50]],half:2.2,clear:4},{at:[77,25.4],r:4.6,clear:3.8},{line:[[56,61],[61,68]],half:2.6,clear:3.5},{at:[80,71.6],r:4.4,clear:4.6}],
    skylights:[],open:[{line:[[90,46.6,14],[114,46,28]]},{line:[[93,27.6,7],[104,28,12]]},{line:[[95,72,8],[108,74,16]]},[98,86,10]],teeth:34,pillars:4,columns:[[52.4,41.6,1.3],[64,42,1.1]]}});

// The brook, from under the rock to the edge of the land.
const brook=curve([[86,72,-3.2],[93,74,-3.8],[103.4,80,-4.5],[108.6,87,-5.8],[112,97,-7.6],[113,109,-9],[113,123,-10]],.8);
const oldRoad=curve([[84,47,0],[92,48.6,0],[100,50,0],[108,48,0],[116,45.6,0],[124,45,0],[131,44.4,0],[137,43.6,0],[146,40,0],[153,37,0]],.8),onRoad=(x,y)=>nearest(oldRoad,x,y).d;
const dripLine=curve([[37.4,54.6,0],[40,55,0],[43.6,56.8,0],[46.6,58.8,0],[49.6,61.4,0],[53,64.4,0]],.8);
const oldPath=curve([[45,51,0],[54,47.6,0],[62,46.4,0],[67.8,47.4,0],[72.6,46.6,0],[76.4,46.6,0],[84,47,0]],.8);
const outdoors=(x,y)=>smooth(x+(fbm(x*.07,y*.07,3,31)-.5)*6,80,87);
// The fields under the inn: how high the hill was before anyone cut it into steps, and the steps.
const RISE=1.2,hill=(x,y)=>{const q=nearest(brook,x,y);return q.row[2]+.7+.25*Math.max(0,q.d-3)+(fbm(x*.05,y*.05,3,43)-.5)*6*smooth(q.d,3,12);};
const road=x=>1.4-smooth(x,88,120)*1.1+smooth(x,124,136)*2.2-smooth(x,139,154)*1.4;
const field=(x,y)=>smooth(road(x)-.1-hill(x,y),-.3,.9)*smooth(y,56,61)*smooth(x,92.5,96)*smooth(nearest(brook,x,y).d,2.8,4.6);
// Out of the rock: the hill keeps to the north and lets the ground run down.
k.form((x,y,z,{way})=>{
  const out=outdoors(x,y);if(!out)return z;
  const north=smooth(y+(fbm(x*.05,y*.05,3,33)-.5)*10,39,15)*(11+ridged(x*.05,y*.05,3,35)*9),front=(1-smooth(x+(ridged(x*.1,y*.1,2,45)-.5)*5,85,95))*smooth(Math.abs(y-46.6),10,16)*smooth(Math.abs(y-73),6.6,10)*(15+ridged(x*.11,y*.11,3,37)*6);
  const upper=road(x)+north+smooth(x,138,150)*(1-smooth(y,40,56))*2-smooth(x,136,152)*smooth(y,56,72)*2.6,a=hill(x,y),t=smooth(y,53,60),low=lerp(upper,-1.2*Math.log(Math.exp(-a/1.2)+Math.exp(-upper/1.2)),t);
  return lerp(z,Math.max(low+front,front),out);
});
k.dome({at:[116,23],r:[17,10.5],yaw:-8,rise:8,sheets:4,lift:1.5,lean:[0,.05],seed:5,where:(x,y)=>smooth(x,97,102)});
k.erode({where:(x,y)=>x>92&&y<42?.8:x>138?.8:0,deep:2.4,force:.8});
// Steps. Earth has slid over the edges, and the edges have crept: no line runs true any more.
const phase=(x,y)=>(hill(x,y)+3)/RISE,step=u=>{const n=Math.floor(u),t=u-n;return (n+smooth(t,.66,1)+.05*(1-smooth(t,0,.3)))*RISE-3;};
k.field((z,{nx,X,Y,way})=>{for(let q=0;q<z.length;q++){const x=X(q%nx),y=Y((q/nx)|0);if(x<90||y<54)continue;const w=field(x,y)*smooth(way[q],0,1.6);if(w)z[q]=lerp(z[q],step(phase(x,y)),w);}});
// Two hundred years of feet and hooves had worn the road below its banks. The banks are still there.
k.field((z,{nx,X,Y,way})=>{for(let q=0;q<z.length;q++){const x=X(q%nx),y=Y((q/nx)|0);if(x<88||x>146||y<36||y>58)continue;const w=Math.min(way[q],Math.hypot(x-112,y-50)-2),n=fbm(x*.13,y*.13,2,57);z[q]+=smooth(x,88,93)*(.45+1.1*n)*(1-.55*smooth(x,93,97)*(1-smooth(x,107,111)))*smooth(w,.3,1.8)*(1-smooth(w,3+n*2,6+n*3));}});
// What came off the roof of the hall, what the water left on its north wall, and what the bats left under the dome.
const lay=(f,[x0,y0,x1,y1])=>k.field((z,{nx,X,Y,way})=>{for(let q=0;q<z.length;q++){const x=X(q%nx),y=Y((q/nx)|0);if(x>x0&&x<x1&&y>y0&&y<y1)z[q]=f(x,y,z[q],{way:way[q]});}});
lay(flowstone({line:[[61,34.6,2.2],[62,37.6,3],[63.4,40.6,3.6]],rise:4.4,lobe:1.2,spread:.7,seed:4,keep:.1}),[54,30,70,45]);
lay(fan({at:[70.4,40.6],r:5.2,rise:3,to:90,open:330,seed:3,ribs:.2}),[62,34,76,46]);
lay(fan({at:[53,24.4],r:4.4,rise:2.2,to:90,open:320,seed:6}),[46,18,60,31]);
lay(blockwork((x,y)=>2.6+smooth(Math.hypot(x-79,y-55),7,0)*2.6,{where:(x,y)=>smooth(Math.hypot((x-79)*.8,y-54.6),5.6,3.6),rise:1.1,yaw:20,size:[3.4,2.4],dip:[.1,.18],settle:.4,tilt:.1,seed:9}),[68,46,90,64]);

// Earth and grass have come in over the lip as far as the light does.
const tongue=(x,y)=>smooth(x+(fbm(x*.2,y*.2,2,71)-.5)*5,77.4,79.6)*(1-smooth(Math.abs(y-46.4)+(fbm(x*.3,y*.3,2,73)-.5)*3,lerp(1.6,5,smooth(x,77,85)),lerp(2.6,6.4,smooth(x,77,85))));
const drip=(x,y)=>1-smooth(nearest(dripLine,x,y).d+(fbm(x*.3,y*.3,2,77)-.5)*2,1.9,2.8);
// Under the dome: what the bats have let fall since before there was a road.
const dome=[67.8,41.6],dung=(x,y)=>1-smooth(Math.hypot((x-dome[0])*.9,y-dome[1])+(fbm(x*.35,y*.35,3,79)-.5)*2.4,3.4,5.4);
const natural=(x,y,q,was)=>{if(outdoors(x,y)<.5){if(tongue(x,y)>.5)return q.core<1&&fbm(x*.5,y*.5,2,75)>.42?'dirt':'grass';
    if(drip(x,y)>.5)return 'rock-wet';if(dung(x,y)>.35)return 'cave-sediment';return was;}if(k.bare(x,y)>.5)return 'rock';if(q.slope+q.noise*10>42&&field(x,y)<.3)return 'rock';
  // The old road: worn through where carts went, closed again between, and nowhere cut off short.
  const n=fbm(x*.34,y*.34,2,51)-.5,old=onRoad(x,y);
  if(old<2.4)return old+n*2.4<.95+.5*smooth(fbm(x*.08,y*.08,2,53),.38,.62)?'dirt':'grass';
  return q.core+n*1.6<q.half*.5?'dirt':'grass';};
// Nobody ever paved anything here: bare rock is bedrock, not flags.
k.paint((x,y,q,was)=>{const m=natural(x,y,q,was),stone=m==='rock'||m==='rock-wet'||m==='slate-weathered'||m==='limestone-dry';return !stone?m:outdoors(x,y)>.5?(q.slope<34&&q.wet>.4?(q.core<1.1||q.slope>25?'dirt':'grass'):x>92&&y>57&&q.slope<56&&q.wet>.6?'grass':'rock'):q.slope<37?'cave-sediment':'limestone-dry';});

// The people's way.
k.shelf('start',[20,60,0],{r:5.6,lip:2}).shelf('rest-by-water',[45,51,.8],{r:6,lip:2.4}).shelf('last-hall',[68,46.4,2],{r:5,lip:2.4});
k.trail('road',[[20,60,0],[27,56,.2],[33,51.4,.5],[45,51,.8],[54,47.6,1.2],[62,46,1.8],[70,46.6,2],[76.4,46.6,3.3],[84,47,2]],{half:2.6,shoulder:2});
k.trail('wood-road',[[84,47,2],[92,48.6,1.5],[100,50,1.1],[108,48,.8],[116,45.6,.5],[124,45,.7],[131,44.4,2],[137,43.6,2.4],[146,40,1.6],[153,37,1]],{half:2,shoulder:2.2,outside:true});
k.shelf('threshold',[83.6,47,2],{r:5.2,lip:2.4,outside:true}).shelf('tavern',[104.6,57,1],{shape:[{line:[[101,56.6,5],[108,57.4,5]]}],lip:3,outside:true}).shelf('under-tree',[97.6,45,1.4],{r:3.6,lip:2,outside:true}).shelf('road-end',[135,43.8,2.3],{r:4,lip:2.4,outside:true});
k.pond('still-water',{shape:[[41.4,43.6,1.3],[44.6,42.8,2.1],[47.4,44.4,2.3],[50,42.6,1.2],[46.6,46.8,.9]],level:.42,depth:.8});
// It drips on the other side too, and there it has built its own basins, one below another, down to the low way.
const pans=[['pan-a',[[38.4,54.6,1.5],[40,54,1]],.56],['pan-b',[[43.4,57.4,1.6],[44.8,56.8,.9]],.3],['pan-c',[[47.8,61.6,1.5],[49.2,62.6,.9]],.02]];
for(const [id,shape,level] of pans)k.pond(id,{shape,level,depth:.34,shore:.8});

// The floor of the hall as it was left: a cone in the middle that everybody has walked round, the flowstone come down
// on the west of it, a fall of slabs on the south that one can climb; and at the lip the last of the roof, lying as it fell.
const heap=(x,y)=>Math.min(1,Math.max(0,1-Math.hypot((x-dome[0])*.92,y-dome[1])/4.7));
const lobes=flowstone({line:[[61.6,37.4,1.6],[62.6,39.8,2],[63.6,42.4,2.1]],rise:1.5,lobe:.9,spread:.5,seed:14,keep:0});
const slabsAt=(x,y)=>smooth(Math.hypot((x-68.6)*.72,y-54.2)+(fbm(x*.2,y*.2,2,81)-.5)*2,4.6,2.6),lipAt=(x,y)=>smooth(Math.hypot(x-79,(y-42.2)*.95),3.9,2.2)+smooth(Math.hypot((x-78.6)*.8,y-51.4),3.9,2.3);
const slabs=blockwork((x,y)=>2.1+smooth(y,50.4,54.6)*2.9,{where:slabsAt,rise:.72,yaw:-24,size:[3.3,2.2],dip:[.12,-.1],settle:.5,tilt:.12,cleft:.4,seed:19});
const broken=blockwork((x,y)=>3+smooth(Math.abs(y-46.7),1.4,4.6)*2.6,{where:(x,y)=>Math.min(1,lipAt(x,y)),rise:.95,yaw:34,size:[2.9,2.1],dip:[-.16,.08],settle:.6,tilt:.14,cleft:.5,seed:23});
k.touch((x,y,z,q)=>{if(x<58||x>85||y<34||y>60||outdoors(x,y)>.6)return z;const road=nearest(oldPath,x,y).d,off=smooth(road,1.5,2.7);
  const h=heap(x,y);z+=2.1*h**1.15*off+(h>0?(ridged(x*.42,y*.42,2,83)-.5)*.16:0);
  if(y>36&&x<68)z=lerp(z,lobes(x,y,z,{way:9}),off);
  z=lerp(z,slabs(x,y,z),off*smooth(y,49.4,50.6));return lerp(z,broken(x,y,z),off);});
// Stone has run down from the ledge into the still water, and stands in it.
const drape=flowstone({line:[[45.2,39.8,1],[45.5,42,1.3],[46.2,44.6,1.25]],rise:2.6,lobe:.8,spread:.45,seed:31,keep:0});
const ledge=curve([[36,49,0],[38,42.6,0],[43.6,39.6,0],[51,38.6,0],[57,40.6,0],[61,43.6,0]],.8),offLedge=(x,y)=>nearest(ledge,x,y).d-1.4;
k.touch((x,y,z)=>x>38&&x<52&&y>38&&y<47?drape(x,y,z,{way:Math.max(0,offLedge(x,y)-.1)}):z);
// Shores run out; only the back wall of the pool goes straight down.
k.ease((x,y,z,q)=>x>34&&x<54&&(y>44&&y<65||x>47.6&&y>41||x<43&&y>42)&&q.way>-4?smooth(q.wet,-.6,.4)*(1-smooth(q.wet,1.8,3.2))*smooth(offLedge(x,y),.5,1.4)*.85:0,5);
// Under the roots the floor lies open, and the earth stands sheer behind it where they came through.
k.touch((x,y,z)=>{const w=Math.max(smooth(Math.hypot((x-61.6)*.8,y-26),4.4,3),smooth(Math.hypot(x-48.4,y-25.2),4,2.6));return w?lerp(z,Math.min(z,6.95+(fbm(x*.4,y*.4,2,87)-.5)*.3),w):z;});

// The high way: up the north wall, under the roots, and out of a window in the cliff.
k.trail('ledge',[[36,49,.6],[38,42.6,2.6],[43.6,39.6,4.2],[51,38.6,4.8],[57,40.6,3.6],[61,43.6,1.9]],{half:1.4,shoulder:1.3});
k.trail('root-way',[[51,38.6,4.8],[51.4,33.6,5.8],[53.4,29,6.6],[59,27,6.8],[66,25.4,7.4],[73,25,8.4],[79,25.6,9.2],[84.4,27,9.6]],{half:1.5,shoulder:1.2}).shelf('root-room',[57,27.4,6.7],{r:2.4,lip:2.4});
k.trail('gallery-way',[[70,25.2,8],[70.4,29.4,8.2],[70,33.6,8]],{half:1.2,shoulder:.8}).shelf('gallery-end',[70,34,8],{r:2.1,lip:.9});
k.shelf('window',[88,27.8,9.6],{r:3,lip:1.4,outside:true});
k.trail('cliff-way',[[84.4,27,9.6],[88,27.8,9.6],[92.6,30.2,8.4],[97,33.4,6],[101.4,37.4,3.6],[103.4,42,1.8],[103.4,48,1]],{half:1.4,shoulder:1.5,outside:true});
// Over the bare back above the road, where one sees the fields from.
k.trail('back-way',[[92.6,30.2,8.4],[98.6,27.6,9.4],[105,25.4,11],[112,25.6,12.2],[119,25.8,11.6],[125.4,28.4,8.8],[129,33.4,5.8],[130.6,39,3.4],[131,44,2]],{half:1.3,shoulder:1.8,outside:true}).shelf('back-top',[113,25.4,12.2],{r:1.9,lip:2.4,outside:true});

// The low way: with the water, past what came to rest on it.
k.trail('low-way',[[49.6,54.6,.8],[53.4,59.4,-.2],[58,64.4,-1],[64,69,-1.6],[71,70,-1.8],[78,69.6,-2.2],[86,69.2,-2.9]],{half:1.4,shoulder:1.3});
k.trail('low-out',[[86,69.2,-2.9],[92,70,-3.2],[97.4,72.2,-3.6],[102,75.6,-4]],{half:1.4,shoulder:1.8,outside:true});
k.beck('under-water',[[54.6,66,-1.35,.8,1],[60.4,72,-1.35,1.1,1.2],[62,73,-2.05,1.5,1.4],[67,75,-2.05,3.2,1.6],[72,75.4,-2.05,3,1.6],[75.6,74.8,-2.05,1.4,1.4],[77.4,74.4,-2.65,1.6,2],[83,73.8,-2.65,1.8,2.2],[84.6,73.2,-3.3,1.3,1.6],[89.6,73.2,-3.3,1.4,2],[91.4,73.8,-3.95,1.4,2],[96,75.8,-3.95,1.4,2],[98.4,77.6,-4.5,2.6,2],[103.4,80.2,-4.5,4,2],[107,82.6,-4.5,2,2],[108.6,85.4,-5.5,1.4,2.4],[110.4,90,-5.5,1.5,2.4],[111.2,92.4,-6.7,1.7,2.4],[112.2,98,-6.7,1.8,2.4],[112.4,101,-7.8,1.6,2.4],[113,109,-7.8,1.8,2.4],[113,112,-9,1.6,2.4],[113,121.4,-9,2,2.4]],{depth:.36,flow:.3});

// Down through the fields: the way the ploughs went, from the inn to the brook, over it, and back up by the west bank.
k.trail('water-way',[[109.4,61.6,1],[112.4,66,-.8],[110.6,71,-2.7],[106.4,74.8,-4]],{half:1.4,shoulder:2,outside:true}).shelf('water-side',[104.4,76,-4.1],{r:3,lip:2.2,outside:true});
k.trail('field-way',[[111.4,58,.9],[118,60.6,.2],[124,64.6,-.9],[126,70.6,-1.6],[124.6,78,-2.8],[121.6,83.6,-4],[117.4,88.6,-5],[111,89.8,-5.4],[104.6,89.4,-4.6],[99.8,85,-4],[98.6,80,-4]],{half:1.3,shoulder:1.6,outside:true});
k.trail('east-way',[[126,70.6,-1.6],[132.4,67,-.4],[134.8,60,1],[135,52,2],[134,44.4,2.3]],{half:1.2,shoulder:1.6,outside:true});
// Lowest of all the fields goes round by the brook. The way keeps to the steps as they lie.
const low=curve([[117.4,88.6],[121.6,92.6],[124.8,97.4],[125,102],[121.4,104.6],[117.4,104.4]],2).map(([x,y])=>[x,y,Math.min(-4.6,step(phase(x,y)))]);low[0][2]=-5;
k.trail('low-fields',low,{half:1.5,shoulder:3.4,outside:true});
k.trail('grave-way',[[121.6,92.6,-4.9],[123.4,96,-4.6],[125.6,98.8,-4.4]],{half:1.2,shoulder:1.8,outside:true}).shelf('graves',[128.4,98.4,-4.4],{r:4,lip:1.8,outside:true});
k.trail('brook-west',[[117.4,104.4,low.at(-1)[2]],[114.6,103.8,-7.4],[112.6,103.6,-7.9],[110.2,103,-7.2],[106.6,99.6,-6],[104.2,95,-5],[103.4,90,-4.6]],{half:1.3,shoulder:2.6,outside:true});
// Two graves at the edge of the last field. Nobody has cut the grass; out of one a pine has grown.
const graves=[[127,97,2,1.3],[131,98.4,1.9,1.1]];
k.touch((x,y,z)=>{for(const [a,b,r,h] of graves){const d=Math.hypot(x-a,y-b);z+=h*(1-smooth(d,r*.35,r+.7));}return z;});
k.ease((x,y,z,q)=>x>122&&x<136&&q.way>.6?smooth(y,99.5,101)*(1-smooth(y,105,107))*.9:0,6);
k.touch((x,y,z,q)=>x>124&&x<140&&y>99&&y<109?lerp(z,Math.min(z,-4.4-smooth(y,101.5,107)*1.9),smooth(q.way,.2,1.6)*smooth(x,125,127)*(1-smooth(x,135,139))*(1-smooth(y,106,109))):z);
k.shelf('house',[130.2,76.4,-1.6],{r:5.4,lip:2,outside:true});
k.pond('dumbeong',{shape:[[126.4,92,3.2],[130.6,90.6,2.4]],level:-4.2,depth:.42,shore:1.6});
k.ease((x,y,z,q)=>q.way>.4?smooth(x,109,111.5)*(1-smooth(x,118,121))*smooth(y,26.8,28.4)*(1-smooth(y,33,35)):0,6);
// The banks of the water run out softly, but for the lips it falls over.
k.ease((x,y,z,q)=>(x>63&&x<72||x>78.6&&x<82)&&y>63&&y<79&&q.way>.5?smooth(q.wet,.3,.9)*(1-smooth(q.wet,3,4.4))*.9:0,4);
// So do the banks between the fields and the brook: what the ploughs left there has long since slid.
k.ease((x,y,z,q)=>x>95.5&&x<121&&y>81.6&&y<112&&Math.hypot(x-127,y-92)>8&&q.way>.3?smooth(q.wet,.5,1.2)*(1-smooth(q.wet,5,8)):0,9);

// The stones that held the fields. Where the bank has slid they are gone.
k.lay(k=>{
  const grad=(x,y)=>[(phase(x+.4,y)-phase(x-.4,y))/.8,(phase(x,y+.4)-phase(x,y-.4))/.8],put=[];
  const settle=(x,y,level)=>{for(let i=0;i<6;i++){const [a,b]=grad(x,y),g=a*a+b*b;if(g<1e-4)return null;const d=(phase(x,y)-level)/g;x-=a*Math.max(-2,Math.min(2,d));y-=b*Math.max(-2,Math.min(2,d));}return Math.abs(phase(x,y)-level)<.05?[x,y]:null;};
  const fit=(x,y)=>x>94&&x<144&&y>60&&y<112&&field(x,y)>.95&&k.land.sample(k.land.way,x,y)>2.1&&k.land.sample(k.land.wet,x,y)>2.2&&k.land.slopeAt(x,y)>15&&Math.hypot(...grad(x,y))<.42;
  const free=(x,y)=>put.every(p=>Math.hypot(p[0]-x,p[1]-y)>2.8);
  // A wall goes on along its step until the bank has slid; then nothing, then it goes on. Never one stone alone.
  let n=0;
  for(let y=61;y<110;y+=1.7)for(let x=95;x<143;x+=1.7){
    const level=Math.floor(phase(x,y))+.86,from=settle(x,y,level);if(!from||Math.hypot(from[0]-x,from[1]-y)>1.4||!fit(...from)||!free(...from))continue;
    const chain=[from];put.push(from);
    for(const side of [1,-1]){let [a,b]=from;for(let i=0;i<14;i++){
      const [gx,gy]=grad(a,b),l=Math.hypot(gx,gy)||1,next=settle(a-gy/l*3*side,b+gx/l*3*side,level);if(!next||!fit(...next)||!free(...next))break;
      const [hx,hy]=grad(...next);if((gx*hx+gy*hy)/(l*(Math.hypot(hx,hy)||1))<.87)break;
      [a,b]=next;put.push(next);side>0?chain.push(next):chain.unshift(next);}}
    let run=[];const lay=()=>{if(run.length>2&&n<96)run.forEach(([a,b],i)=>{const [gx,gy]=grad(a,b),end=i===0||i===run.length-1,h=hash(n,i,7);n++;
      k.work('field-stone-'+n,[a,b],(Math.floor(level)+1)*RISE-3-1.2-(end?.5:.10)-h*.09,{stone:['land-field-bank-low'+(h<.4?'-b':'')]},{yaw:Math.atan2(-gx,-gy)*180/Math.PI+(end?(h-.5)*34:(h-.5)*7),axes:[.8,1,1],floor:true,part:'field-stone'});});run=[];};
    chain.forEach((p,i)=>{if(fbm(p[0]*.10,p[1]*.10,2,61)>.34)run.push(p);else lay();});lay();
  }
});

// The inn, and the tree its guests hung their packs on.
k.prop('tavern-site','act2-tavern-ruin',[106.4,59],{face:[102.6,70],pad:false,part:'inn'}).prop('thick-tree','act2-thick-tree',[96.8,42.2],{face:[97.4,52],part:'old-tree',state:{flag:'vanished',is:false}}).prop('thick-tree-after','act2-thick-tree-arrow',[96.8,42.2],{face:[97.4,52],part:'old-tree',state:{flag:'vanished',is:true}});
k.lay(k=>k.prop('inn-floor','act2-inn-floor',[106.4,59],{face:[102.6,70],pad:false,airborne:true,floor:true,part:'inn',z:k.ground(106.4,59)-.36}));
// Its roots have lifted the ground as far as the road.
k.lay(k=>{for(const [i,[x,y,yaw,scale]] of [[97.6,43.6,14,1],[95.4,43,-52,.9],[98.4,42.2,78,.8]].entries())k.prop('tree-root-'+i,'act2-root-run',[x,y],{yaw,scale,pad:false,airborne:true,floor:true,part:'old-tree',z:k.ground(x,y)+.02});});
k.prop('inn-pine','pine_b',[110.6,52.8],{scale:1.3,yaw:80}).prop('inn-millstone','land-millstone',[97.4,55.4],{yaw:35,scale:.8}).prop('inn-well','act2-well',[112.6,56],{yaw:-24});
// The yard wall runs out of the bank on the west, along the edge of the field, and comes apart towards the willow.
wallrun(k,'inn-wall',[[94.6,57.2],[96.4,60.4],[99.4,63.4],[104,65],[107,65]],{kind:'dyke',gaps:[[98.2,62.2,2.6]]});
k.lay(k=>{for(const [i,[x,y,yaw,sink]] of [[109.2,64.6,8,.45],[114.9,52.2,70,.5]].entries())k.prop('inn-wall-fallen-'+i,'land-field-dyke-gap',[x,y],{yaw,pad:false,airborne:true,floor:true,z:+(k.ground(x,y)-sink).toFixed(2),part:'wall'});});
wallrun(k,'inn-wall-east',[[115.6,53.6],[116.6,57.2]],{kind:'dyke'});
k.prop('willow','act2-willow-old',[116.6,62.4],{yaw:40});
// The road after the inn. Two pines stand in the middle of it.
k.prop('road-pine-a','pine_a',[119.4,44.6],{scale:1.35,yaw:30}).prop('road-pine-b','pine_b',[127,42],{scale:1.2,yaw:140}).prop('road-stone','act2-signstone',[131.4,47.4],{face:[126,56]}).prop('pass-cairn','land-round-cairn',[138.6,47],{yaw:20,scale:.9});
wallrun(k,'road-wall',[[112.6,41.6],[118,40.8],[124,41.4]],{kind:'dyke',gaps:[[121,41,3]]});
// South of it the wall of a field still follows the lane, and asters have the grass under two pines.
wallrun(k,'lane-wall',[[120.4,48.6],[122.6,51.6],[123.4,55.2],[122,58.4]],{kind:'dyke',gaps:[[122.9,53.2,2.2]]});
k.prop('lane-pine-a','pine_a',[131.6,55.4],{scale:1.3,yaw:210}).prop('lane-pine-b','pine_b',[125.6,57.6],{scale:1.1,yaw:20});
// The house among the fields.
k.prop('house-hearth','land-hearth-ruin',[129.8,76.2],{yaw:-12}).prop('house-chimney','land-chimney',[132.6,73.2],{yaw:20}).prop('persimmon','land-winter-persimmon',[136,74.6],{yaw:70,scale:1.25}).prop('house-jars','act2-jars',[134.4,77.6],{yaw:50,scale:.8});
k.lay(k=>k.prop('grave-pine','pine_a',[131,98.4],{scale:1.15,yaw:60,pad:false,airborne:true,z:k.ground(131,98.4)+.03}));
k.prop('pond-willow','act2-willow-old',[122.4,88.4],{yaw:150,scale:.9});
k.prop('back-pine','act2-loop-pine',[111.4,24.4],{yaw:20});
k.prop('maple-a','act3-maple-red',[120.6,76],{yaw:20,scale:1.2}).prop('maple-b','act3-maple-red',[98.4,68.4],{yaw:160,scale:1.1}).prop('maple-c','act3-maple-red',[120,54.6],{yaw:90,scale:1.25});
// One tree came through with the earth it stood in.
// And the big roots came down with it, over the wall and out across the floor.
k.lay(k=>{for(const [i,[x,y,yaw,scale]] of [[48.2,22.6,16,.95],[62.4,23.4,-10,1]].entries())k.prop('root-fall-'+i,'act2-root-fall',[x,y],{yaw,scale,pad:false,airborne:true,roof:false,z:k.ground(x,y)+.02});});
k.lay(k=>k.prop('fallen','act2-fallen-pine',[57.6,21.8],{yaw:12,pad:false,airborne:true,roof:false,z:k.ground(57.6,21.8)+.03}));

k.prop('lamp-a','act2-lantern-post',[24.6,61.4]).prop('lamp-b','act2-lantern-post',[36.4,55]).prop('lamp-c','act2-lantern-post',[51,49.8]).prop('lamp-root','act2-lantern-post',[55.2,30.4],{pad:.5});
k.prop('waited-pack','cargo_basket',[73.6,42.4],{yaw:200});
k.prop('jars-left','act2-jars',[17,57],{yaw:30}).prop('root-bed','act2-hideaway',[52.4,29.4],{yaw:60});

// What was set on the water inside. Some of it is still alight.
const afloat=[[55.6,67.2,-1.35,1],[59.6,71.4,-1.35,0],[64.6,75.4,-2.05,1],[66.4,73.8,-2.05,0],[67.6,76.6,-2.05,1],[70.4,74.6,-2.05,1],[71.4,77,-2.05,0],[73.8,75.6,-2.05,1],[80.2,73.9,-2.65,0],[87,73.4,-3.3,1],[94,74.6,-3.95,0],[99.6,77.6,-4.5,1],[101.4,79.8,-4.5,1],[102.4,81.2,-4.5,0],[103.6,79.2,-4.5,1],[105.4,80.8,-4.5,0],[104.4,82.4,-4.5,1],[106.6,82,-4.5,1],[100.4,81.6,-4.5,0],[109.8,89,-5.5,0]];
for(const [i,[x,y,level,lit]] of afloat.entries())k.prop('drift-'+i,lit?'act2-sent-lamp':'act2-sent-lamp-out',[x,y],{yaw:i*67,scale:1.5,pad:false,airborne:true,z:+(level-.04).toFixed(2)});
k.prop('drift-sign','act2-sent-lamp-out',[111.4,63.6],{yaw:40,scale:1.5});

// Roots of the wood overhead.
// The largest came all the way down. They stand on both sides of the way like posts.
const posts=[[50.4,29.8,1.4],[49.6,26.4,1.55],[52.4,22.6,1.5],[55.2,24.2,1.3],[56.6,21.4,1.5],[59,23.2,1.55],[62.6,22.4,1.4],[64.6,27.6,1.2],[56,30.4,1.25],[61.8,30,1.3],[53.8,26.2,1.2],[66.4,22.8,1.3]];
for(const [i,[x,y,s]] of posts.entries())k.mount('root-post-'+i,'cave-root',[x,y,14],{scale:s,yaw:i*71,axes:[1.6,1.6,4],reach:4.6});
const rooted=(x,y)=>posts.some(p=>Math.hypot(p[0]-x,p[1]-y)<3.4)?0:smooth(Math.hypot((x-56)*.7,y-24.6),13,8);
k.hang({id:'roots-long',on:'way-out-roof',of:{'cave-root':1},count:60,scale:[1,1.55],axes:[1.5,1.5,4],apart:1.8,where:rooted});
k.hang({id:'roots',on:'way-out-roof',of:{'cave-root':1},count:40,scale:[.8,1.5],axes:[1,1,1.9],apart:1.6,where:rooted});
k.hang({id:'roots-near-day',on:'way-out-roof',of:{'cave-root':1},count:22,scale:[.8,1.5],axes:[1,1,2.2],where:(x,y)=>smooth(Math.abs(x-80),9,4)});
k.hang({on:'way-out-roof',count:16});

const clear=(x,y)=>x>80&&x<95&&y>48&&y<57||x>119&&x<136&&y>47&&y<60||Math.hypot(x-124,y-101)<8||Math.hypot(x-98,y-38)<5.4||x>116&&x<134&&y>46&&y<53||Math.hypot(x-97,y-43)<6.5||Math.hypot((x-105)*.8,y-56.6)<8.6||Math.hypot(x-103,y-79)<7||Math.hypot(x-130,y-77)<6.5||Math.hypot(x-128,y-91.6)<5.6||Math.hypot(x-136,y-74.6)<4.4||Math.hypot((x-112)*.6,y-26)<5.4;
k.scatter({id:'dawn-wood',of:{pine_a:55,pine_b:45},step:2.9,scale:[.95,1.55],way:[1.6,60],wet:[1.6,99],slope:[0,46],limit:230,density:(x,y,a)=>outdoors(x,y)<.9||clear(x,y)||k.bare(x,y)>.6?0:x>139?.12:y<44?.5:.08+.5*smooth(fbm(x*.07,y*.07,2,63),.44,.6)});
k.scatter({id:'wood-maple',of:{'act3-maple-red':1},step:5.4,scale:[.8,1.3],way:[1.6,20],wet:[1.4,99],slope:[0,40],limit:16,density:(x,y)=>outdoors(x,y)<.9||clear(x,y)?0:.22});
k.scatter({id:'field-grass',of:{'mountain-grass':70,fern:18,shrub:12},step:1.5,scale:[.8,1.4],way:[.3,30],wet:[.3,99],slope:[0,40],veil:false,limit:260,density:(x,y,a)=>field(x,y)>.5||a.wet<3&&x>90?.5*smooth(fbm(x*.16,y*.16,2,65),.40,.62):0});
k.scatter({id:'lane-asters',of:{'act2-asters':1},step:1.2,scale:[.8,1.25],way:[.3,30],wet:[1,99],slope:[0,34],veil:false,limit:40,density:(x,y)=>Math.max(1-smooth(Math.hypot((x-128)*.8,y-54.4),2,4.6),1-smooth(Math.hypot(x-129,y-96),2.6,4.6),1-smooth(Math.hypot(x-93.6,y-52.6),1,3))*.8*smooth(fbm(x*.3,y*.3,2,91),.36,.56)});
// Along the old road, where the hedge was.
k.scatter({id:'verge',of:{'mountain-grass':46,shrub:34,fern:20},step:1.25,scale:[.8,1.5],way:[-.8,30],wet:[1,99],slope:[0,40],limit:110,density:(x,y)=>{const d=onRoad(x,y)+(fbm(x*.2,y*.2,2,93)-.5)*2.6;return x>87&&x<140?.75*smooth(d,1.9,2.6)*(1-smooth(d,4,5.6))*smooth(fbm(x*.13,y*.13,2,95),.38,.55):0;}});
k.scatter({id:'dome-fungi',of:{'cave-fungi':1},step:1.1,scale:[.8,1.5],way:[-4,14],slope:[0,40],veil:false,limit:18,density:(x,y)=>dung(x,y)*.6});
k.scatter({id:'pond-iris',of:{'act2-irises':1},step:1.3,scale:[.8,1.2],way:[.2,30],wet:[-.4,1.4],veil:false,limit:16,density:(x,y)=>Math.hypot(x-128.4,y-91.4)<6.4?.6:0});
k.scatter({id:'first-green',of:{fern:46,'mountain-grass':30,'cave-fungi':8,shrub:16},step:1.15,scale:[.6,1.25],way:[-.6,14],slope:[0,42],veil:false,limit:90,density:(x,y)=>x>62&&x<88&&y<82?.42*smooth(x,62,86)*smooth(fbm(x*.2,y*.2,2,67),.38,.6):0});
k.brush({density:1.1,limit:240}).scree({density:.7}).bank({density:.7}).cover().cavern({density:.5}).fungi({density:.6});

k.anchors({start:[20.6,59.6],'way-1':[32.4,51.8],'way-2':[45,51.4],'way-3':[62,46],'way-4':[83.6,47],tree:[97.4,45.4],arrow:[95.6,44.8],'tree-side':[100,49.6],'trunk-east':[98.34,42.1],'trunk-west':[96.07,43.56],out:[135,43.8],
  passage:[58,46.4],mouth:[80,46.8],dawn:[112,50],
  'npc-seokgong':[17.4,61.8],'npc-gilchan':[16.4,59.6],'npc-okbun':[18.4,64],'npc-child':[19.6,63.6],'npc-mansu':[15.8,62.4],'npc-jeja':[17,65],
  'trace-shoes':[89,50],'trace-hearth':[105.4,55],drift:[104.4,76],'trace-roots':[57,27.4,6.7],'trace-lamps':[66.6,69.8],'trace-house':[125.4,74],'trace-pass':[136.6,45.4],'trace-graves':[127.8,100.4],exit:'out'});
for(const id of ['seokgong','gilchan','okbun','child','mansu','jeja'])k.actor('npc-'+id,'npc-'+id,{kind:'npc',role:id,look:[26,56]});
k.actor('dark-shade',[35.6,47.6],{kind:'shade',level:14,role:'A1',look:[24,58]}).actor('dark-ghost',[38.6,53.6],{kind:'ghost',level:14,role:'A1',look:[24,58]});
k.actor('water-muyeo',[49.6,46.6],{kind:'muyeo',level:14,role:'B1',look:[36,52]}).actor('ledge-bat',[51,38.8,4.8],{kind:'bat',level:14,role:'B1',look:[40,50]});
k.actor('hall-warden',[66,49.4],{kind:'warden',level:14,role:'C1',look:[52,48]}).actor('hall-shade',[69.4,42.4],{kind:'shade',level:14,role:'C1',look:[52,48]});
k.actor('dark-shade-b',[38.4,48.8],{kind:'shade',level:14,role:'A1',look:[24,58]}).actor('water-lantern',[52.6,51],{kind:'lantern',level:14,role:'B1',look:[38,52]}).actor('ledge-bat-b',[53.4,39.4,4.6],{kind:'bat',level:14,role:'B1',look:[40,50]});
k.actor('hall-warden-b',[67.4,44.6],{kind:'warden',level:14,role:'C1',look:[52,47]}).actor('hall-picks',[73,48.6],{kind:'picks',level:14,role:'C1',look:[56,48]});
k.spawn('behind/2',[19.4,55.4],{kind:'shade',level:14,role:'S1'}).spawn('mouth/3',[90.2,43.8],{kind:'hound',level:14,role:'S2'});
k.spawn('behind/0',[17,58],{kind:'ghost',level:14,role:'S1'}).spawn('behind/1',[22,63.4],{kind:'ghost',level:14,role:'S1'});
k.spawn('mouth/0',[86.6,43.6],{kind:'hound',level:14,role:'S2'}).spawn('mouth/1',[87.4,50.8],{kind:'hound',level:14,role:'S2'}).spawn('mouth/2',[90.6,47],{kind:'boar',level:14,role:'S2'});
k.rest([14,114,3],{name:'굴 안쪽',size:6});
k.walk('trace-roots','trace-pass').walk('drift','trace-house','out').walk('start','way-1','way-2','way-3','way-4','tree','out').walk('way-4','tree-side','trace-hearth','drift');
await k.build();
