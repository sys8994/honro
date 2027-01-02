// 29장 · 현묵의 흔적과 한태록. A river comes out of the granite, and eighty years ago the gap it had cut was shut.
// The dam is only as much wall as the rock left to be built: between a shoulder, two knuckles and a back of granite, with
// the gate of five arches in the middle. Behind it a hamlet went under with its road; the road can still be waded, past the
// ridge of a roof and in under the arches. The people were moved to the foot of the hill below, where a race cut through
// the rock turned their mill, and then the company came and pitched its ranks in their yards.
import {chapter,form} from '../act2-kit/kit.mjs';
import {terrace,blockwork,slabs} from '../landform/landform.mjs';
import {wallrun} from '../landform/town.mjs';
import {street,face} from '../landform/street.mjs';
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
  const low=5.1+n*.9-1.5*smooth(y,101,120)+8*smooth(x,5,-5)+4.4*smooth(x,25,11)*smooth(y,76,54)+3.4*smooth(x,98,113)*smooth(y,86,58)+8*smooth(x,121,133)*(1-.65*smooth(y,90,104));
  const high=8.5+n*1.2+8*smooth(y,13,-3)+7.4*smooth(x,25,11)*smooth(y,16,28)+5*smooth(x,18,2)+5.4*smooth(x,103,120)+8.5*smooth(x,112,131)*smooth(y,46,34);
  return lerp(high,low,smooth(y,45,53));
});
k.grain({relief:.9,swell:.6,rib:.8,bed:.4});
k.erode({deep:3.4,force:1.3,where:(x,y)=>Math.max(smooth(y,11,5),smooth(x,10,4)*smooth(y,48,56),smooth(x,120,126)*smooth(y,44,52))});
// The whole east side is a hill the rain has been at: gullies down to the round path, spurs between them.
k.erode({deep:4.6,force:1.9,spread:.8,least:3,where:(x,y)=>Math.max(smooth(x,109,114)*smooth(y,50,44),smooth(x,117,122)*smooth(y,42,48))});
// What the dam leans on, from west to east: the shoulder, the two knuckles beside the gate, the back under the tower.
k.dome({at:[21.6,48],r:[9,6.6],yaw:-12,rise:5.4,sheets:4,seed:61,lean:[-.05,-.1]});
k.dome({at:[50,49.6],r:[4.6,5.6],yaw:0,rise:7.6,sheets:3,lift:1.2,seed:63});
k.dome({at:[81.2,49.8],r:[4.2,5.4],yaw:10,rise:7.2,sheets:3,lift:1.2,seed:67});
k.dome({at:[108.6,46.4],r:[9,7.4],yaw:14,rise:5.8,sheets:4,seed:71,lean:[.05,-.12]});
// The nose that hides the falls from the camp; the pavilion's rock; the hill's bare feet.
k.dome({at:[51.4,60.2],r:[5,4],yaw:-10,rise:4.2,sheets:3,lift:1.1,seed:73});
k.dome({at:[69.4,99.4],r:[4.8,7.4],yaw:8,rise:3.4,sheets:4,lift:.9,seed:79});
k.dome({at:[4,94],r:[8,9],yaw:20,rise:6,sheets:4,seed:83});
k.dome({at:[124.6,88],r:[8,10],yaw:-10,rise:5.4,sheets:4,seed:89,lean:[-.1,0]});
k.dome({at:[126,56],r:[10,8],yaw:30,rise:6,sheets:4,seed:97});
// A back of granite comes down to the round path; the rock the soldiers' rank stops at; the one behind the grave keeper's hut.
k.dome({at:[119.4,23.6],r:[7.4,5],yaw:-34,rise:4.4,sheets:5,lift:1,seed:113,lean:[-.12,.04]}).dome({at:[104.4,69.4],r:[4.2,4.4],yaw:20,rise:1.7,sheets:3,lift:.6,seed:127}).dome({at:[127,107],r:[6.4,5.4],yaw:10,rise:4.6,sheets:4,seed:131});
k.dome({at:[48,3],r:[13,6.6],yaw:4,rise:5.6,sheets:4,seed:101}).dome({at:[96,4],r:[14,7.4],yaw:-8,rise:6.4,sheets:4,seed:103}).dome({at:[5,17],r:[8,9],yaw:0,rise:6,sheets:4,seed:107});

// ── Made ground.
k.shelf('dam-west',[44,GY,TOP],{shape:[{line:[[34,GY,4],[52.4,GY,4]]}],lip:1.2,exact:true}).shelf('dam-east',[92,GY,TOP],{shape:[{line:[[79.6,GY,4],[99,GY,4]]}],lip:1.2,exact:true});
k.shelf('berm-west',[38,53,BERM],{shape:[{line:[[33.4,53.2,4],[44,53.2,4]]}],lip:1.6,exact:true}).shelf('berm-east',[94,53,BERM],{shape:[{line:[[86.4,53.2,4],[105,53.2,4]]}],lip:1.6,exact:true});
k.shelf('field',[51,80,LOW],{shape:[{line:[[36,83,3.4],[50,79.6,5.4]]}],lip:3}).shelf('field-east',[90,82,LOW],{shape:[{line:[[82,81,3.6],[93,83,4]]}],lip:3});
k.shelf('pavilion',[69.6,99.6,7.4],{r:2.7,lip:1.4,exact:true}).shelf('tower',[109,35.8,14.1],{r:4,lip:1.4,exact:true}).shelf('yard-b',[10.2,70.4,6.2],{half:[4.6,4.4],lip:2,exact:true}).shelf('sunrise',[15,32,15.6],{r:4,lip:3}).shelf('up-out',[119,36,13.4],{r:4,lip:3}).shelf('lookout',[121.6,18.6,17.2],{r:2.5,lip:2.4}).shelf('hut-yard',[121.4,110,5.7],{r:3.8,lip:2.4}).shelf('low-out',[118,100,4.6],{r:4,lip:3});

// ── Ways. Below: the road, the village lane along the race, the far side of the brook.
k.trail('road',[[11,101,4.4],[20,95.4,4.7],[27,91.4,4.9],[35,86.4,LOW],[46,81.6,LOW],[56,80,LOW]],{half:1.8});
k.trail('lane',[[17.6,96.8,4.6],[15.8,89,4.9],[16.6,81,5.3],[16,73,6.1],[16.8,66,7.2],[18.6,60.2,8.3],[21.6,56,BERM],[27,53.4,BERM]],{half:1.2,shoulder:1.2}).trail('over-shoulder',[[18.6,60.2,8.3],[16.6,54.8,9.9],[14.2,49.6,11.7],[14.4,43,12.9]],{half:1,shoulder:.9});
k.trail('nose',[[43,54,BERM],[47,56.6,8.9],[50.8,59.4,8.9]],{half:1.2,shoulder:1}).trail('west-bank',[[55.4,79,LOW],[58.2,73,4.9],[58.8,67,4.6],[59.6,62,3.9]],{half:1,shoulder:1.2}).trail('east-bank',[[76,80,LOW],[78.6,72.6,5.1],[77.4,66,4.8],[74.6,61.6,3.9]],{half:1.1,shoulder:1.2});
k.trail('low-road',[[76,80,LOW],[86,82.4,LOW],[95,86.4,LOW],[104,91,LOW],[112,96.6,4.8],[118,100,4.6]],{half:1.7}).trail('east-up',[[96,85.4,LOW],[104,81,5.7],[110.6,76,6.6],[114.8,69,7.6],[115,61,8.5],[111.4,55.4,BERM],[105,53,BERM]],{half:1.3,shoulder:1.3});
k.trail('to-rock',[[76,81,LOW],[74,87,4.9],[72,92.4,5.4],[70.4,97,7]],{half:1.1,shoulder:.9}).trail('landing',[[50,86,LOW],[52.6,92,4.3],[53.4,97.6,3]],{half:1.2,shoulder:1.4});
k.trail('south',[[14,100,4.4],[21,105,4.1],[31,107.4,3.8],[42,107.8,3.5],[53.6,107.6,2.6]],{half:1.1,shoulder:1.3}).trail('south-east',[[64.4,107.6,2.7],[69.4,113,2.4],[74,112.4,2.6],[83,109.8,3.1],[96,107.8,4],[106,104.8,4.4],[113.6,98.4,4.7]],{half:1.1,shoulder:1.3});
// Above: the crest from rock to rock, the round of the lake, the ramp from the drowned road to the crest.
k.trail('to-sunrise',[[34,GY,TOP],[27,43,12.7],[21,42.6,13.5],[14.4,43,12.9],[10,39,14],[9.8,34,15.2],[15,32,15.6]],{half:1.4,shoulder:1.2}).trail('to-out',[[99,GY,TOP],[105,41.6,13.5],[111,40.6,14],[116.4,40,13.7],[119,36,13.4]],{half:1.5,shoulder:1.4});
k.trail('round',[[15,32,15.6],[10.8,27,13.9],[12.8,21.6,11.9],[18.6,17.6,10],[25,16.2,9],[33,14.8,8.9],[44,13.4,9],[56,13.2,9],[63,13.4,8.8],[76,13.8,8.9],[90,14.4,9],[102,16.6,9.4],[110,22.4,10.7],[115,29,12.2],[119,36,13.4]],{half:1.1,shoulder:1.3});
k.trail('to-lookout',[[110,22.4,10.7],[111.8,18.4,12.4],[115,15.8,14.4],[118.6,16.2,16.1],[121.6,18.6,17.2],[125,23.4,16.6],[124.6,29.4,15.2],[121.6,34,13.9],[119,36,13.4]],{half:.9,shoulder:1}).trail('to-hut',[[99.6,109.4,3.9],[107,111.2,4.7],[114.6,112.6,5.2],[121.4,111,5.7]],{half:.8,shoulder:1.4});
k.trail('west-shore',[[25,16.2,9],[23.4,23,8.7],[25.4,30,8.5],[30.2,34.6,8.3]],{half:1.2,shoulder:1.3}).trail('east-shore',[[102,16.6,9.4],[104,21,8.9],[103.6,25.4,8.3]],{half:1.2,shoulder:1.3}).trail('ramp',[[85,35.4,8.1],[92,36.2,9.6],[99,37.2,11.5],[103,40.6,12.9]],{half:1.1,shoulder:.8});

// ── Water. The lake behind the dam; the river under it; the race through the rock; a spring among the boulders.
k.pond('reservoir',{at:[60.05,26.03],shape:[{line:[[37,24.6,7],[52,27,9.4],[66,27.6,9.6],[82,26.4,9],[95,25.4,6]]},{line:[[42,33,4.6],[66,33,5.4],[88,32,4.6]]},{line:[[31.4,30.6,2.6],[40,30,4]]},{line:[[33,20.6,2],[39,22,4]]},{line:[[97,29,4],[100.4,31.4,2]]}],level:LAKE,depth:3.4,shore:3,flow:[0,1]});
k.beck('inflow',[[74,-3,11.6,1.4,2.2],[73.2,1.6,11.6,1.3,2.2],[73.1,3.6,11.6,1.1,2],[73,5,10.1,1.1,2],[70.9,7.4,10.1,1.1,2],[70.7,8.6,10.1,1.1,2],[70.6,10,8.62,1.5,2.2,.3],[68.2,13.8,8.62,2.7,2.4,.3],[67,16.4,8.2,1.5,2,.4],[66.4,18.4,8.2,1.7,2,.4]],{depth:.4,flow:.4});
k.beck('river',[[66,46.6,3.3,9,1.6,1.5],[66,53,3.3,8.4,2.4,1.5],[66.6,58,3.3,6.4,3,1.1],[67,61.4,3.3,5.4,3,.3],[66.8,64.4,2.7,4.6,3.4,.8],[66,70,2.7,4.3,2.6,1.2],[65.6,76,2.7,4.4,2.4,1.2],[66,82,2.7,4.3,2.4,.9],[65.8,86.4,2.7,4.4,3.4,.3],
  [63.6,90.6,2,3.7,3.4,.7],[60.2,96,2,3.5,3.4,1.1],[58.4,102,2,3.5,3.4,1],[59,107.6,2,3.8,3,.3],[62,112.4,1.4,4.4,3.6,.6],[66,118,1.4,4.8,4,.9],[67,127,1.4,5,4,.9]],{flow:.5});
k.beck('race',[[30.4,37.4,7.72,.9,.7],[30.5,42,7.72,.9,.6],[30.7,48,7.72,.9,.7],[30.2,54,7.72,.9,.8],[29.4,57.8,7.72,.8,1],[28.9,59.8,5.9,1.1,1.6],[27.6,63.4,5.9,1,1.6],[26.2,66.6,5.3,1,1.6],[23.8,71,5.3,1,1.6],[22.4,74.6,5.3,1.1,1.6],[21.4,78,4.7,1.7,1.8],[21.4,82.4,4.7,1.7,1.8],[22.6,86,4.2,1,1.6],[24,90,4.2,1,1.6],[25.4,94.6,4.2,1,1.6],[29,99.8,3.5,1,1.6],[37,102.4,3.5,1,1.6],[43.4,102.4,3.5,1,1.6],[49.4,103.6,2.62,1.1,1.8],[53,104.6,2.62,1.1,1.8]],{depth:.3,flow:.3});
k.beck('brook',[[110.2,59.4,8.3,.9,1.6],[109.2,62.6,8.3,1.1,1.6],[108.4,65.6,6.8,.9,1.6],[107.4,69.4,6.8,1,1.6],[105.6,74,5.3,.9,1.6],[103.4,79.4,5.3,1,1.6],[101.4,84,4.3,.9,1.6],[99,90,4.3,1,1.6],[96.4,95.4,3.7,1,1.8],[91,100.6,3.7,1.1,1.8],[84.6,102.8,3.1,1.1,1.8],[78.6,105.4,3.1,1.2,1.8],[73.6,108.6,2.2,1.2,2],[69,110.4,2.2,1.2,2]],{depth:.28,flow:.3});

// Water weeps from the foot of the east wall and goes over the edge of the berm; and the company let a little off the brook for its horses.
k.beck('seep',[[83.6,48.8,8.77,.7,1],[83.4,52,8.77,.7,1],[82.6,55.2,8.77,.7,1],[81.8,57.4,5,.9,1.2],[80,58.2,5,.9,1.2],[78.4,57.6,5,.7,1.2],[76.6,56.6,5,.7,1.2]],{depth:.25,flow:.2});
k.beck('ditch',[[100.2,80.9,4.76,.8,1],[96.6,81.1,4.76,.65,.9],[92.4,79.9,4.76,.8,.9],[88.4,80,4.76,.65,.9],[85,77.9,4.76,.8,.9],[82,77.2,4.76,.65,.9],[78.6,75.2,4.76,.8,1],[75.8,74.4,4.76,.8,1],[74.2,74,3.05,.9,1.2],[71.6,73.4,3.05,.9,1.2]],{depth:.25,flow:.2});

// The kit draws the lip of every fall right across low ground beside it. Away from its own bed the ground is made again
// as it was: the land before any water, and every bed cut into it.
let bare=null;
k.field((z,g)=>{const c=Float64Array.from(z);bare=(x,y)=>c[Math.round(y/g.cell)*g.nx+Math.round(x/g.cell)];});
{const beds=k.plan.streams.map(s=>({id:s.id,line:form.curve(s.points,.7)})),lips=k.plan.pools.map(p=>[+(p.level+.1).toFixed(6),p.stream]);
const cut=(x,y,z,q)=>{const [,,floor,half,reach]=q.row;if(q.d>half+reach)return z;const v=floor+.3*Math.min(1,(q.d/half)**2);return v<z?lerp(v,z,smooth((q.d-half)/reach,0,1)):z;};
k.touch((x,y,z)=>{const own=lips.filter(([v])=>Math.abs(v-z)<1e-6);if(!own.length)return z;
  if(own.some(([,id])=>{const l=beds.find(b=>b.id===id).line,q=form.nearest(l,x,y);return q.d<=q.row[3]+4.7&&q.m<q.total-.8;}))return z;
  let v=bare(x,y);for(const {line} of beds)v=cut(x,y,v,form.nearest(line,x,y));return v;});
k.touch((x,y,z)=>{const d=k.plan.ponds[0].edge(x,y);return d<0&&y<39.4&&y>19.4?Math.min(z,LAKE-3.4*smooth(-d,-.2,3)+.04):z;});}

// The road that went under: a hand of water stands on it.
const sunk=form.curve([[24.6,27.6],[33,30.6],[44,33.6],[56,35.2],[66,35.8],[77,35.2],[87,32.6],[96,28.6],[103.6,25.2]],.6);
k.touch((x,y,z)=>{const g=Math.abs(x-GX);
  if(g<9.7&&y>40&&y<47)return SILL-.06;if(g<9.7&&y>36&&y<=40)return LAKE-.2;if(g<10.4&&y>=47&&y<53)return Math.min(z,1.9);
  if(y<38.6&&y>20){const q=form.nearest(sunk,x,y);if(q.d<3.4&&z<LAKE)z=Math.max(z,lerp(LAKE-.24-.06*fbm(x*.7,y*.7,2,5),LAKE-3,smooth(q.d,1.35+.4*fbm(x*.4,y*.4,2,7),3.4)));}
  if(x>76&&x<88&&y>33&&y<38.4){const q=form.nearest([[77,35.2],[82,35.5],[88,35.5]],x,y);if(q.d<2.8)z=Math.max(z,lerp(lerp(LAKE-.26,8.35,smooth(x,81.4,85.4)),LAKE-3,smooth(q.d,1.4,2.8)));}
  if(form.nearest([[85,35.6],[91.6,36.4]],x,y).d<2.2&&y<38)z=Math.max(z,8.35);
  // The rock in the lake.
  const d=Math.hypot((x-75)/4.6,(y-24.4)/3.4)+(fbm(x*.3,y*.3,2,19)-.5)*.5;if(d<1)z=Math.max(z,5.4+5.4*Math.sqrt(1-d*d));
  // A tongue of land that was a knoll above the roofs.
  const t=Math.hypot((x-59.4-(y-17)*.25)/3.2,(y-16)/7)+(fbm(x*.35,y*.35,2,23)-.5)*.5;if(y>14.8&&t<1.3)z=Math.max(z,lerp(9.1,6,smooth(t,.72,1.3)));
  // The way down into the race, and the stair up to the crest.
  if(Math.abs(x-30.4)<1.2&&y>35.4&&y<39.4)return lerp(8.22,7.46,smooth(y,36,39.2));
  if(Math.abs(x-98.2)<3.2&&y>48.2&&y<54.4)return Math.min(z,TOP-.5-Math.max(0,y-48.7)*.58);
  return z;});
// Granite comes apart in sheets where the river has bared it, and in blocks where the hill has.
{let copy=new Map();const key=(x,y)=>Math.round(x/.8)+','+Math.round(y/.8),at=(x,y)=>{const i=Math.floor(x/.8),j=Math.floor(y/.8),f=x/.8-i,g=y/.8-j,v=(a,b)=>copy.get((i+a)+','+(j+b))??copy.get(key(x,y))??5;return lerp(lerp(v(0,0),v(1,0),f),lerp(v(0,1),v(1,1),f),g);};
k.touch((x,y,z)=>{copy.set(key(x,y),z);return z;});
const banks=slabs(at,{yaw:24,size:[5.6,3.2],seed:29}),faces=blockwork(at,{yaw:-14,rise:1.3,size:[3.6,2.6],settle:.4,seed:31});
k.touch((x,y,z,c)=>{if(c.wet<.9||[[58.6,80],[73.2,80]].some(p=>Math.hypot(x-p[0],y-p[1])<4.4))return z;const river=x>50&&x<82&&y>56?smooth(c.wet,.9,2)*smooth(c.wet,7.6,5)*smooth(fbm(x*.07,y*.07,2,37),.36,.5):0;
  const berm=c.wet>5&&(y>55&&y<61.5&&(x>33&&x<48||x>84&&x<108)||y>47&&y<51&&(x>100&&x<116))?1:0;
  const keep=smooth(c.way,-.1,1);
  if(river>0)z=lerp(z,banks(x,y,z),river*keep);
  return berm?lerp(z,faces(x,y,z),berm*keep):z;});}
// Boulders the river could not move. They are part of the ground: one can stand on them, and water parts round them.
const stones=[[58.4,58.8,1.7,4.5],[61.4,60.4,1.1,3.75],[64.2,61.9,1.1,3.7],[70.6,61.2,1.1,3.7],[74.8,58.4,1.9,4.7],[62,68.6,1.7,3.9],[70,73.6,2.1,4.3],[61.6,84.6,1.3,3.6],[70.2,85.2,1.7,3.9],[66.4,88,1.1,3.1],[56.8,93.6,1.5,3.2],[63.6,97.2,1.8,3.5],[61.6,104,1.4,2.9],[56.6,110.2,1.2,2.5],[64.2,111.4,1.6,2.9],[57,116,1.2,2.4]];
const boulder=(x,y,z)=>{for(const [a,b,r,top] of stones){const d=Math.hypot(x-a,(y-b)*1.15)/r+(fbm(x*.7,y*.7,2,41)-.5)*.35;if(d<1)z=Math.max(z,top-r*.95*(1-Math.sqrt(1-Math.max(0,d)**2)));}return z;};
k.touch(boulder);
// The crest goes on west as a neck of ground, over the bridge and onto the shoulder.
const neck=form.curve([[27.4,43.6,12.6],[23,44.2,12.6],[19,44.2,13.05],[15,43.4,12.9]],.6);
k.touch((x,y,z)=>{const q=form.nearest(neck,x,y);return q.d<2.6?lerp(q.row[2],z,smooth(q.d,1.3,2.6)):z;});
// Upstream, too, the wall is only between rocks: two noses go down into the lake, and where the brow slid between them one can climb out.
const nose=[[44.6,37.8,3,3.1,12.9],[35.4,37.4,2.9,3.9,12.2],[37.4,34.4,1.5,1.4,9.3],[80.9,38.6,1.7,1.5,11.4]],slide=form.curve([[39.2,31.6,7.8],[39.9,34,8.5],[40.6,37.6,10.6],[39.8,41.4,12.55]],.5);
k.touch((x,y,z)=>{if(y>42||y<30||x<30||x>84)return z;
  for(const [a,b,u,v,top] of nose){const d=Math.hypot((x-a)/u,(y-b)/v)+(fbm(x*.55,y*.55,2,83)-.5)*.5;if(d<1.12)z=Math.max(z,top-(top-5)*Math.max(0,d)**3.2-1.1*Math.round(1.6*fbm(x*.42+3,y*.3,2,89)));}
  const q=form.nearest(slide,x,y);if(q.d<2.9)z=lerp(q.row[2]+(fbm(x*.9,y*.9,2,91)-.5)*.16,z,smooth(q.d,1.1,2.9));
  return z;});
// The berm's own wall has come down once, and the company never put it back.
const fall=form.curve([[43.6,63,5.1],[43,59.4,7],[42.6,55.2,9]],.5);
k.touch((x,y,z)=>{const q=form.nearest(fall,x,y);return q.d<3.4&&y>55&&y<63.6?lerp(q.row[2]+(fbm(x*.9,y*.9,2,93)-.5)*.14,z,smooth(q.d,1.3,3.4)):z;});
// A bed of rock stands a step above the drill ground: the east rank is pitched on it. Two ruts go up.
const brow=form.curve([[80,74.4],[84.6,75.4],[88.6,77.4],[94,78.7],[98,77.4],[103,76]],.6),ruts=[[[86.4,82.6],[88.8,79],[89.3,74.4],[89.1,69]],[[96,86],[94.6,81],[94.2,76],[94.1,69]]].map(l=>form.curve(l,.6));
const rut=(x,y)=>Math.min(...ruts.map(l=>form.nearest(l,x,y).d));
k.touch((x,y,z)=>{if(x<80||x>103||y<63||y>82)return z;const q=form.nearest(brow,x,y),s=(q.row[1]-y>0?q.d:-q.d)+(fbm(x*.5,y*.5,2,95)-.5)*1.1,soft=smooth(rut(x,y),2.6,1.2);
  const h=.95+.5*Math.round(fbm(x*.3,y*.3,2,99)*1.6);return z+lerp(.85,h,smooth(q.d,3,1.2)*(1-soft))*lerp(smooth(s,-.05,.35),smooth(s,-1.2,1.7),soft)*smooth(x,80.6,83.4)*smooth(x,102,99.4)*smooth(y,64,67.4);});
// Three rocks lean together at the end of the rank, with a room between them no wider than two men.
const lean=[[101,69.4,1.9,3.1,10.3],[105.2,69.7,1.6,2.7,8.7],[103.2,65.2,3.2,1.8,9.4]];
k.touch((x,y,z)=>{if(x<98.9||x>109||y<61||y>75)return z;let v=z;for(const [a,b,u,w,top] of lean){const d=Math.hypot((x-a)/u,(y-b)/w)+(fbm(x*.5,y*.5,2,103)-.5)*.35;if(d<1.05)v=Math.max(v,top-(top-5.2)*smooth(d,.55,1.05)-.9*Math.round(1.5*fbm(x*.4,y*.5,2,107)));}
  return Math.abs(x-103.2)<1&&y>66.8&&y<75?lerp(5.5,z,smooth(y,72.5,75)):v;});
// The lookout looks out: the hill falls away before it, down to the lake.
k.touch((x,y,z,c)=>{if(x<104||x>121||y<14.5||y>27)return z;const cap=16.2-(120-x)*.44;return z>cap?lerp(z,cap,smooth(c.way,.1,1.6)*smooth(y,15,17.4)*smooth(y,27,23.6)):z;});
k.touch((x,y,z)=>x>60.4&&x<74&&Math.abs(y-61.7)<1.3?Math.max(z,3.05):z);
// The bank it leans on stands out of the water, so the river goes over the stones and not round them.
k.touch((x,y,z)=>x>70&&x<74&&y>60.2&&y<65.4?Math.max(z,lerp(z,3.46+.3*(fbm(x*1.1,y*1.1,2,167)-.5),smooth(x,70,71)*smooth(y,65.4,64.2))):z);
// Where feet have worn the bank down to the low ford.
const ford=[[[45,107.8,3.2],[52,107.9,2.9],[55.4,107.8,2.15],[58,107.7,1.74]],[[58,107.7,1.74],[61.4,108,1.74],[63.4,108.5,1.94],[66,110.9,1.94],[69.2,113,2.25],[73.4,112.6,2.55]]].map(l=>form.curve(l,.6));
k.touch((x,y,z)=>{for(const l of ford){const q=form.nearest(l,x,y);if(q.d<2.4)z=lerp(q.row[2],z,smooth(q.d,1.2,2.4));}return z;});
// A bar of gravel lies askew under the ford; the water finds its way round the east end of it.
const bar=form.curve([[54.6,110.8,2.7],[57.4,111,2.32],[59.4,110.2,2.22],[60.6,109.2,2.06]],.5);
k.touch((x,y,z)=>{const q=form.nearest(bar,x,y);return q.d<2.1?Math.max(z,lerp(q.row[2]+(fbm(x*.8,y*.8,2,109)-.5)*.2,z,smooth(q.d,.9,2.1))):z;});
// The terrace the first rank stands on: somebody's vegetable plots, once.
terrace(k,'camp',[[28,77.2],[32,77.2],[36,78],[40,77.2],[44,76.4],[48,76.4],[52,75.6]],{top:6.2,back:10.4,ease:2.4,steps:[2],part:'terrace'});
// Above the south way, the one strip of field the race still waters.
terrace(k,'strip',[[33.6,106],[37.6,106.4],[41.6,106.4]],{top:4.8,back:1.7,ease:1.2,front:.5,steps:[1]});
// Paddies going down to the river, each with a lip to hold its water.
const paddy=(x,y)=>{const t=(y-109.4-1.3*Math.sin(x*.12+.4)-.8*Math.sin(x*.31))/4.6,n=Math.floor(t);return {n,f:t-n,e:[25+n*3,37.5-n*2.4,48].reduce((d,v)=>Math.min(d,Math.abs(x-v-(y-111)*.4)),9)};};
k.touch((x,y,z,c)=>{if(y<108.6||x<13||x>54)return z;const {n,f,e}=paddy(x,y);if(n<0)return z;const on=smooth(x,14,18)*smooth(x,53,49)*smooth(c.way,-.1,.6);
  return lerp(z,3.35-n*.5+.36*Math.max(smooth(f,.66,.78)*(f>.95?.6:1),smooth(e,1.1,.6)),on);});

const strip=(p,x,y)=>p.reduce((c,a,i)=>{const b=p[(i+1)%p.length];return (a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]?!c:c;},false);
const plots=[[[8,102.8],[13.4,104.2],[19.6,106.8],[19,109.4],[8,108.6]],[[32,103.8],[43.4,104.2],[43.4,106],[32,105.4]],[[104.4,95],[108,98],[103.6,101.6],[99.6,98]],[[8.6,76],[13.4,76.2],[13.6,78.8],[8.4,78.8]]];
k.touch((x,y,z,c)=>plots.some(p=>strip(p,x,y))&&c.wet>1.4&&c.way>.4?z+.11*Math.cos((y+x*.3)*Math.PI/.8/1.5):z);
k.paint((x,y,q,m)=>{const b=k.bare(x,y)+(fbm(x*.3,y*.3,2,9)-.5)*.5,n=fbm(x*.1,y*.1,3,31);
  if(Math.hypot(x-75,y-24.4)<5)return 'rock';
  if(stones.some(([a,b,r])=>Math.hypot(x-a,y-b)<r+.5))return 'rock';
  if(form.nearest(sunk,x,y).d<1.5&&q.wet<.4)return 'path';
  if(b>.46&&q.way>.2)return 'rock';
  if(y>108.6&&x>15&&x<53&&paddy(x,y).n>=0)return paddy(x,y).f>.66||paddy(x,y).e<1?'grass':'dirt';
  if(plots.some(p=>strip(p,x,y)))return 'dirt';
  if(x>50&&x<82&&y>56&&q.wet>.2&&q.wet<4.6&&n>.42&&q.way>.3)return 'rock';
  if(nose.concat(lean).some(([a,c,u,v])=>Math.hypot((x-a)/u,(y-c)/v)<1.25))return 'rock';
  if(q.wet>.1&&rut(x,y)<1.1+n*.5)return 'path';
  if(x>81&&x<102){const e=form.nearest(brow,x,y);if(e.d<1.2&&rut(x,y)>1.5)return 'rock';}
  if(form.nearest(slide,x,y).d<1.7||y>54&&form.nearest(fall,x,y).d<1.9)return n>.5?'rock':'dirt';
  if(q.wet<.2)return m;
  if(q.slope<20&&y>39&&y<47&&x>32&&x<101)return n>.62&&q.way<-1?'grass':'path';
  if(q.slope<22&&(y>49&&y<57.4&&x>32&&x<107||y>64&&y<92&&(x>28&&x<58||x>78&&x<98)))return n>.56?'grass':'dirt';
  if(q.slope<26&&x>9&&x<19&&y>60&&y<98)return n>.6&&q.way>1?'grass':'dirt';
  return m;});

// Only water that hangs together is water.
k.lay(k=>{const {w,h,cell,ox,oy,nx,z,pools}=k.land;for(const p of k.plan.pools){const own=new Set(pools[p.id].map(([i,j])=>j*w+i)),wet=q=>{const a=q%w+((q/w)|0)*nx;return Math.min(z[a],z[a+1],z[a+nx],z[a+nx+1])<p.level-.02;};
  const edge=(q,s)=>{const a=q%w+((q/w)|0)*nx,[u,v]=s===1?[a+1,a+nx+1]:s===-1?[a,a+nx]:s===w?[a+nx,a+nx+1]:[a,a+1];return Math.min(z[u],z[v])<p.level-.02;};
  const first=Math.floor((p.at[1]-oy)/cell)*w+Math.floor((p.at[0]-ox)/cell),seen=new Set([first]),todo=[first];
  while(todo.length){const q=todo.pop();for(const s of [1,-1,w,-w]){const n=q+s;if(own.has(n)&&!seen.has(n)&&wet(n)&&edge(q,s)){seen.add(n);todo.push(n);}}}
  // A sill that lies askew to the grid is cut square, and it is held all round except there.
  const s=k.land.streams.find(s=>s.id===p.stream).line,end=form.nearest(s,...p.sill);
  if(/^(race-3|brook-1)$/.test(p.id)){const row=q=>(q/w)|0,near=q=>Math.hypot((q%w+.5)*cell-p.sill[0],(row(q)+.5)*cell-p.sill[1])<3,over=[...seen].filter(q=>!seen.has(q+w)&&near(q)&&edge(q,w)),last=Math.min(...over.map(row));
    for(const q of [...seen])if(row(q)>last&&near(q))seen.delete(q);
    const i0=Math.min(...over.map(q=>q%w))-1,i1=Math.max(...over.map(q=>q%w))+2;for(let i=i0;i<=i1;i++)for(const j of [last+2,last+3]){const v=j*nx+i;z[v]=Math.min(z[v],+(p.level-.2-.12*(j-last-1)).toFixed(2));}}
  for(const q of seen)for(const n of [1,-1,w,-w])if(!seen.has(q+n)){const a=q%w+((q/w)|0)*nx;for(const v of n===1?[a+1,a+nx+1]:n===-1?[a,a+nx]:n===w?[a+nx,a+nx+1]:[a,a+1]){const x=ox+v%nx*cell,y=oy+((v/nx)|0)*cell,l=form.nearest(s,x,y);
    if(z[v]<p.level+.05&&!(l.m>end.m-1.4&&l.d<l.row[3]*.85))z[v]=+(p.level+.1).toFixed(2);}}
  pools[p.id]=[...seen].sort((a,b)=>a-b).map(q=>[q%w,(q/w)|0]);}});

const lay=(id,asset,x,y,z,yaw=0,o={})=>k.work(id,[x,y],z,{part:[asset]},{face:[x+Math.sin(yaw/57.3)*20,y+Math.cos(yaw/57.3)*20],part:id.split('-')[0],...o});
const lie=(id,asset,x,y,{sink=.1,...o}={})=>k.lay(k=>k.prop(id,asset,[x,y],{...o,pad:false,airborne:true,floor:true,z:+(k.ground(x,y)-sink).toFixed(2)}));
const P=(id,asset,x,y,o={})=>k.prop(id,asset,[x,y],o);
k.work('water-gate',[GX,GY],SILL,{gate:['act3-water-gate']},{face:[GX,90],floor:true,part:'gate'});
// The wall stands only where there was no rock.
for(const [i,x] of [34.2,45.6,92.2].entries())lay('bank-w'+i,'act3-revet',x,47.7,BERM,0,{floor:true});
for(const [x,z] of [[53.2,9],[53.2,5.4],[47.4,9],[47.4,5.4],[78.6,9],[78.6,5.4]])lay('lake-'+x+(z>6?'':'-low'),'act3-revet',x,38.3,z,180,{floor:true,part:'bank'});
for(const [i,x] of [37,null,89.6,95.6].entries())if(x)lay('foot-'+i,'act3-revet',x,57.9,BERM-3.6,0,{floor:true});
lay('flight','act3-flight',98.2,51.8,BERM,0,{floor:true,part:'bank'});
// The leaves, and the posts their ropes are tied to.
for(const [id,x] of [['w',39.8],['e',86.2]]){const o={pad:false,airborne:true,z:BERM};k.prop(`leaf-${id}-up`,'act3-leaf-up',[x,51.8],{yaw:0,...o,state:{flag:'leaf-'+id,is:false}}).prop(`leaf-${id}`,'act3-leaf-down',[x,51.8],{yaw:0,...o,state:{flag:'leaf-'+id,is:true}});}
k.prop('rope-w','act3-cleat',[45.2,44.8],{yaw:0}).prop('rope-e','act3-cleat',[91.6,44.8],{yaw:0});
k.bridge('low-bridge',[58.6,80,LOW],[73.2,80,LOW],{style:'cave-timber',width:3});
k.bridge('slot-bridge',[27.4,43,12.6],[35.4,43,12.6],{style:'timber'}).bridge('race-bridge',[27,53.4,BERM],[33.4,53.4,BERM],{style:'seop'}).bridge('road-bridge',[20.6,95,4.8],[28.4,90.8,4.9],{style:'granite'}).bridge('yard-bridge',[16.6,81.2,5.3],[26.2,82,5.1],{style:'seop'}).bridge('brook-bridge',[96,86.8,LOW],[103.8,91,LOW],{style:'seop'});

// ── The company: twelve tents, four ranks, and a table for one before every door.
const table=(i,x,y)=>P('table-'+i,'act3-soban',x,y,{yaw:(i*37)%90});let tents=0;
const rank=(row,x0,y,yaw,step,many,shut)=>{for(let i=0;i<many;i++){const x=x0+i*step,s=Math.cos(yaw/57.3);P(`tent-${row}${i}`,i===shut?'act3-tent-shut':'act3-tent',x,y,{yaw});table(tents++,x+s*1.4,y+s*4.6);}};
rank('a',29.4,69.8,0,4.7,4,1);rank('b',32.6,94,180,5,3,2);rank('c',86.6,70.8,0,5,3,1);rank('d',83.6,94.4,180,5,2);
P('quarters','act3-tile-house-cold',49.9,69,{yaw:3});P('rack-a','act3-spear-rack',47,73.6,{yaw:8});P('flag-0','act3-banner',49.4,73,{yaw:-6});P('flag-1','act3-banner-torn',53.4,73.4,{yaw:10});
for(const [i,[x,y,a]] of [[79,78.6,'act3-banner'],[80.4,88.4,'act3-banner-torn'],[54.4,42.4,'act3-banner'],[77.8,42.4,'act3-banner-torn'],[38.4,56.2,'act3-banner-torn'],[104,56,'act3-banner'],[20.6,98,'act3-banner-torn']].entries())P('flag-'+(i+2),a,x,y,{yaw:(i%3-1)*8});
P('rack-b','act3-spear-rack',81.8,79.6,{yaw:-12});P('rack-c','act3-spear-rack',36,41.2);P('fire-a','act3-brazier',40.4,81.6);P('fire-b','act3-brazier',90.4,82.6);P('fire-c','act3-brazier',50.4,42);P('fire-d','act3-brazier',81.8,42);P('fire-e','act3-brazier',18.6,76);
P('screen-a','act3-barricade',52.8,84.2,{face:[44,90]});P('screen-b','act3-barricade',44.6,86,{face:[36,92]});P('screen-c','act3-barricade',79.6,84.6,{face:[90,86]});P('screen-d','act3-barricade',35,55.4,{face:[36,72]});P('screen-e','act3-barricade',101.4,56.6,{face:[92,74]});
P('armour-a','act3-fallen-armour',47.8,80,{yaw:50});P('armour-b','act3-fallen-armour',92,88.6,{yaw:-30});P('goods-a','act3-goods-b',17.6,85.8,{yaw:20});P('goods-b','act3-goods-a',84.4,66,{yaw:-30});P('cart','act3-load-cart',31.6,85.8,{yaw:70});P('sacks','act3-sack-stack',47.8,90.6,{yaw:14});
P('watch-w','act3-watch-room-cold',22.4,38,{face:[24,60],pad:5});k.work('tower-e',[109,35.8],14.05,{tower:['act3-hollow-tower']},{face:[110,60],floor:true,part:'tower'});P('stake-mark','act3-stake',95.6,41.2);P('stele-top','act3-stele-scratched',12.2,31.2,{yaw:20});P('lamp-top','act2-lantern-post',18,31.4);

// ── The people who were moved here.
k.work('mill',[26.9,61.2],6,{mill:['land-water-mill']},{face:[26.9,90],floor:true,part:'mill'});lie('millstone','land-millstone',22.6,68,{yaw:30});
P('house-a','act3-straw-house',9.6,83,{face:[20,85],pad:4.7});k.work('house-b',[10.2,70.4],6.15,{house:['act3-bent-house']},{face:[10.2,90],floor:true,part:'house'});P('house-c','act3-straw-house-b',11,61.6,{face:[20,66],pad:4.6});P('house-d','act3-tile-house-b-dark',116.6,81.8,{face:[104,84],pad:5.7});P('shed-a','act3-slate-shed',24.4,104.2,{face:[24,96],pad:true});P('shed-b','act3-board-shed',111.4,106.8,{face:[106,99]});
wallrun(k,'mud-a',[[13.4,95],[12.8,91],[13.8,88.6]],{kind:'mud'});wallrun(k,'mud-b',[[14.2,79.6],[13.8,76.4]],{kind:'mud',assets:['act3-mud-wall','act3-mud-wall-fallen']});wallrun(k,'mud-c',[[14.9,65],[14.7,61.6]],{kind:'mud'});
wallrun(k,'yard-d',[[111.4,86.6],[113.4,89],[117,89.6]],{kind:'low'});wallrun(k,'yard-e',[[111.6,78],[113.4,75.4]],{kind:'low'});
P('jars-a','act2-jars',7,77.4,{yaw:80});P('jars-b','act2-jars',111.6,81.6,{yaw:-40});P('trough','land-trough',19,72.6,{yaw:60});P('well','act2-well',111.2,92.6,{yaw:20});lie('rick','land-wood-rick',9.2,88.6,{yaw:20});P('hives','land-hives',119.4,74.4,{yaw:-70,pad:2.2});
lie('dangsan','act2-thick-tree',19.4,91.4,{yaw:200});lie('cairn','act2-cairn',16.4,93.2);lie('round-a','land-round-cairn',9.4,97.6,{yaw:30,scale:.7});P('notice','act3-tag-rack',15.2,96,{yaw:10});P('post-a','act3-sotdae-a',10.2,101.8,{yaw:20});P('post-b','act3-sotdae-small',11.2,102.6,{yaw:50});
lie('willow-d','act2-willow-old',111.6,72.2,{yaw:140,scale:.85});lie('willow-a','act2-willow-old',50,99,{yaw:60});lie('willow-b','act2-willow-old',79.4,97.4,{yaw:200});P('wash-line','land-wash-line',49.6,94,{yaw:70});lie('wash-a','washstones',54.6,97.6);lie('wash-b','washstones',19.6,79.4);
for(const [i,[x,y,a,s]] of [[14.4,58.6,'land-winter-persimmon',1.1],[25.6,75.8,'act3-maple-red',.9],[48.6,64.6,'act3-maple-red',1.1],[121.4,95.6,'act3-maple-red',1.1],[76.6,92.6,'act3-maple-red',1]].entries())lie('tree-'+i,a,x,y,{yaw:i*77,scale:s,sink:.25});
lie('pine-a','act2-cliff-pine-a',50.6,47.4,{yaw:200,sink:.3});lie('pine-b','act2-cliff-pine-b',82.6,49.4,{yaw:20,sink:.3});lie('pine-c','act2-cloud-pine',65.8,103.2,{yaw:30,scale:.75});lie('pine-d','act2-cliff-pine-a',74.6,24,{yaw:60,sink:.3});lie('pine-e','act2-cloud-pine',47.8,60.4,{yaw:80,scale:.7,sink:.3});
for(const [i,[x,y,a]] of [[3.6,79.8,'a'],[3.4,76.2,'c'],[5.4,64,'a'],[5.6,88.6,'b'],[122.6,77.4,'a'],[123,84,'c'],[30.6,111.6,'b']].entries())lie('bamboo-'+i,'act4-bamboo-'+a,x,y,{yaw:i*50,sink:.25});

// The valley was fuller than the company thought: along the race, on the round of the eastern hill and up by the lake
// people built again, lower than in the towns, two floors at the most, with the thatch they could cut themselves.
const {town,climb,lamps,stand}=street(k);

town('q-westE-e','act3-low-hut',[20.32,64.00,7.55],face(-106));town('q-westW-a','act3-low-hut',[13.09,86.22,5.14],face(84));town('q-southN-a','act3-low-hut',[18.36,99.79,4.38],face(-38));
town('q-southN-e','act3-two-straw',[46.79,104.66,3.12],face(1));town('q-southN-f','act3-low-hut',[50.92,104.77,2.92],face(1));
town('q-southS-b','act3-low-row',[19.74,107.38,4.28],face(155));town('q-southS-c','act3-two-round',[25.34,109.50,4.23],face(167));town('q-southS-d','act3-two-straw',[34.25,110.74,3.67],face(177));
town('q-southS-e','act3-low-hut',[38.23,110.67,3.58],face(180));town('q-southS-f','act3-two-front',[42.59,110.98,3.39],face(-180));town('q-southS-g','act3-low-row',[48.47,110.70,3.12],face(-179));
town('q-eastE-b','act3-low-hut',[111.54,60.37,8.63],face(116));town('q-eastE-c','act3-low-hut',[112.41,63.98,8.26],face(93));town('q-eastE-d','act3-low-hut',[112.09,67.51,7.67],face(78));
town('q-eastE-e','act3-two-front',[107.92,73.87,6.53],face(46));town('q-eastE-g','act3-low-hut',[96.36,81.94,5.07],face(28));town('q-eastW-c','act3-low-hut',[117.51,59.77,8.53],face(-73));
town('q-eastW-d','act3-two-front',[118.35,64.89,8.03],face(-91));town('q-eastW-g','act3-low-hut',[106.57,82.77,5.53],face(-147));
town('q-eastW-h','act3-two-front',[102.83,85.33,4.45],face(-151));town('q-low-a','act3-two-front',[81.44,106.98,3.12],face(13));town('q-low-b','act3-low-row',[87.46,106.09,3.54],face(8));
town('q-low-c','act3-two-round',[92.98,105.17,3.92],face(9));town('q-low-d','act3-two-straw',[97.59,104.27,4.17],face(13));town('q-low-f','act3-low-hut',[105.00,101.92,4.46],face(31));
town('q-low-g','act3-two-round',[108.20,99.18,4.67],face(42));town('q-lowS-d','act3-low-hut',[106.26,107.80,4.40],face(-155));town('q-exit-f','act3-low-store',[105.59,88.06,4.94],face(-31));
town('q-exit-g','act3-two-round',[114.81,94.41,4.73],face(-31));town('q-exitR-f','act3-two-round',[103.65,94.75,5.00],face(146));town('q-lake-c','act3-low-hut',[25.31,13.29,8.96],face(10));
town('q-lake-e','act3-low-hut',[32.96,11.99,8.88],face(9));town('q-lake-g','act3-low-straw',[43.51,10.63,8.96],face(4));town('q-lake-j','act3-low-hut',[55.19,10.41,8.98],face(0));
town('q-lake-m','act3-two-straw',[72.10,10.68,8.67],face(-2));town('q-lake-o','act3-low-hut',[80.65,11.14,8.93],face(-1));town('q-lake-r','act3-low-hut',[92.98,11.93,9.05],face(-7));
town('q-lakeR-c','act3-low-hut',[20.39,20.04,9.78],face(-161));town('q-lakeR-d','act3-low-hut',[40.30,16.58,8.93],face(-173));town('q-lakeR-g','act3-low-hut',[52.96,15.99,8.98],face(180));
town('q-lakeR-l','act3-low-hut',[75.16,16.56,8.86],face(178));town('q-lakeR-p','act3-low-straw',[91.53,17.44,9.02],face(174));
// What is left of the pavilion on its rock.
lie('bay','act3-fallen-bay',69.6,99.4,{yaw:24,scale:.8});for(const [i,[x,y]] of [[66.9,97.4],[68.6,102.4],[72.2,98]].entries())lie('stump-'+i,'act3-tomb-post',x,y,{sink:.7,yaw:i*30});P('board','act2-baduk',68.4,95.6,{yaw:20});

// ── Under the lake.
const sink=(id,a,x,y,z,o={})=>k.lay(k=>k.prop(id,a,[x,y],{pad:false,airborne:true,floor:true,z,...o}));
sink('drowned-house','act3-tile-house-dark',41.4,23.4,LAKE-3.5,{yaw:-24});sink('drowned-hut','act3-straw-house-old',55,26.8,LAKE-3.3,{yaw:38});
for(const [i,[x,y,yaw,z]] of [[34,27.8,-22,-1.3],[37,28.9,-17,-1.45],[39.8,30.6,-30,-1.7],[47.6,31,-14,-1.35],[50.6,31.8,-12,-1.6]].entries())sink('drowned-wall-'+i,i%2?'act3-yard-wall-worn':'act3-yard-wall-b',x,y,LAKE+z,{yaw});
sink('drowned-tree','land-winter-persimmon',45.4,30.4,LAKE-1.6,{scale:1.3});sink('drowned-pole','act3-sotdae-a',57.4,33.2,LAKE-1.8,{yaw:40});sink('drowned-pole-b','act3-sotdae-b',59,33,LAKE-2.2,{yaw:10});
lie('hearth','land-hearth-ruin',30.4,20.4,{yaw:-16,pad:5.4});P('chimney','land-chimney',25.2,21.6);P('jars-c','act2-jars',29.6,11.4,{yaw:10});lie('tree-cove','act2-cliff-pine-b',36,10.8,{yaw:110,sink:.3});lie('willow-c','act2-willow-old',21,26.4,{yaw:20});
sink('boat','act3-ferry',92.8,23,LAKE-.35,{yaw:64});P('keeper-hut','act3-lean-to',107.6,18.2,{yaw:-30});lie('stakes-a','act3-stake',101.6,28.4);lie('knoll-pine','act2-cloud-pine',60.4,18.4,{yaw:120,scale:.9,sink:.2});lie('knoll-seat','act2-pond-stone-a',58.6,20,{yaw:20});P('nets','act2-drying-rack',106.8,26.4,{yaw:60});
k.corestones('grove',{rows:[[106.2,73.4,1.4],[112.4,66,2.2],[106.4,63,1.6],[80.6,101,1.9],[88,104.6,2.2,{tall:.95}],[93.6,103.6,1.5],[104.4,74.8,1.3],[78.4,64.6,1.4],[98.6,96,1.6],[119.4,93.6,2.4,{split:true}],[24.4,67.2,.9],[60.4,8.6,1.8],[77.4,9.4,2],[37.6,10.2,1.6],[88.6,18.6,1.3],[25.4,26.4,1.1]],box:[78,60,122,110],count:12,size:[.6,1.6],where:(x,y)=>x>76&&x<101&&y>56&&y<92?0:smooth(fbm(x*.09,y*.09,2,43),.46,.6)});

for(const [i,[x,y,s,yaw]] of [[62.6,66.4,.8,20],[67.6,59.4,.9,70],[73,62.6,.8,10],[60.4,71.6,.9,130],[71.4,70.8,1,40],[60.6,77,.8,60],[62.6,87.4,.9,0],[68.6,87.4,.8,90],[59.4,92.6,.8,30],[56.6,99.6,1,150],[61.6,99.6,.8,60],[57.6,106.2,.8,20],[61.2,105.4,.9,100],[60,113,.9,45],[74.4,107,.7,0],[82.4,102,.8,80],[95.4,93,.7,40],[102,80.6,.7,10],[107,67,.8,70],[24.3,78,1.2,100],[72.2,83.9,1.2,30],[71.8,85.8,.9,110],[71.4,14.6,1.1,30],[64.6,16,.8,100],[68,9.6,1.1,60],[74.6,7,.9,10],[37.2,33.2,1.2,20],[42.2,34.4,1.1,80],[38,36.4,.8,50],[45.4,34.4,1,0],[44.8,60.8,.8,20],[41.2,61.4,.7,90]].entries())k.lay(k=>k.prop('stone-'+i,i%3===2?'schist':'rock_large',[x,y],{yaw,scale:s,pad:false,airborne:true,floor:true,z:+(Math.min(...[[0,0],[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>k.ground(x+a*.8*s,y+b*.8*s)+(a||b?.2:-.26*s)))-.12).toFixed(2)}));

// A mason's block, wedged and left; what somebody was cutting on the brook side of the great rock.
lie('block','act2-wedge-block',92.4,51.7,{yaw:8,sink:.15});lie('block-tools','act2-tools',89.6,54.9,{yaw:-20});for(const [i,[x,y]] of [[91.2,54.3],[93.4,54.2],[92.4,55]].entries())lie('chip-'+i,'rock_small',x,y,{yaw:i*70,scale:.8+i*.15,sink:.15});
for(const [i,[x,y,a]] of [[41.2,58.4,-70],[45.4,56.2,60]].entries())lie('fallen-'+i,'land-field-dyke-gap',x,y,{yaw:a,sink:.3});
lie('buddhas','act2-small-buddhas-rough',103.2,67.7,{yaw:0,sink:.12});lie('rock-pine','act2-cliff-pine-a',100.6,69,{yaw:20,sink:.35});
// From up here one sees where they used to live.
lie('home-stone','stone-offering-altar',120.4,18.8,{yaw:-75});lie('home-seat','act2-pond-stone-a',122.8,18.2,{yaw:40});lie('home-pine','act2-cloud-pine',122.6,15.6,{yaw:200,scale:1.1,sink:.3});P('home-pole','act3-sotdae-small',120,17,{yaw:-70});
// Whoever wipes the table at the mounds sleeps here.
P('keeper-straw','land-straw-hut',121.8,109,{face:[116,114]});P('keeper-fire','act3-brazier',118.4,109.4);P('keeper-jar','act2-jars',124.6,111.6,{yaw:-60});
// Twelve who are not on the stone any more.
for(const [i,[x,y,s]] of [[82.2,112.6,.62],[84.7,113.4,.74],[87.2,111.6,.8],[90.4,112.2,.66],[92.8,111.2,.72],[95.9,112.4,.86],[83.6,116,.7],[86.4,115.6,.58],[89,114.7,.76],[92,114.4,.6],[94.8,115.6,.66],[98.6,114.4,.64]].entries())lie('mound-'+i,i%4===2?'act3-mound':'act3-mound-low',x,y,{yaw:i*40,sink:.3,scale:s});
P('man-a','act3-stone-man',120.8,97.4,{yaw:-60});P('man-b','act3-stone-man',116.6,102.8,{yaw:150});lie('plot-stook','land-field-stook',12.6,105.4);lie('plot-stook-b','land-field-stook',15.4,106.8,{yaw:50});P('mound-table','act3-tomb-table',89.6,109.2,{yaw:4});lie('mound-pine','act2-cloud-pine',103,112.2,{yaw:200,scale:1.1,sink:.2});
for(const [i,[x,y,z,yaw]] of [[-10,112,6,90],[-10,84,8,90],[34,134,1.6,0],[96,134,1.6,0]].entries())lay('city-'+i,['act3-quarter-c','act3-quarter-a','act3-quarter-b','act3-quarter-c'][i],x,y,z,yaw+(i===3?180:0));
k.sow('stubble',{poly:[[17,109.6],[52,108.8],[50,120],[18,120]],patch:.3},{poly:plots[0],patch:.2},{poly:plots[1],patch:.2},{poly:plots[2]}).sow('reed',{poly:[[24,19],[38,16.6],[38,22],[30,27],[24.6,26]],between:[7.6,8.7],patch:.4,way:.9},{poly:[[84,17],[102,18],[104,30],[96,31],[88,22]],between:[7.6,8.6],patch:.4,way:.9},{poly:[[70,60],[80,56],[80,66],[72,76],[70,70]],between:[2.6,4],patch:.4,way:.9},{poly:[[50,88],[58,88],[56,112],[50,112]],between:[1.8,3.2],patch:.4,way:.9});
k.scatter({id:'pine',of:{pine_a:34,pine_b:28,'act1-oak-a':12,'act1-oak-b':10,'act1-hornbeam':8,'act1-fir-b':8},step:3.6,scale:[.9,1.5],slope:[0,46],way:[3,60],limit:119,density:(x,y)=>y<9||x<8&&y<58||x>117&&y<74?.9:x>76&&y>101||x>104&&y>58?.6:x<24&&y<30?.7:0});
k.brush({density:1}).bank({density:.7});

k.anchors({start:[13,99],field:[53,79],camp:[36,81],stream:[58.6,75],'dam-w':[44,43],'dam-e':[88.6,43],'berm-w':[37,54],'berm-e':[105,54],gate:[66,43.2,SILL+4.5],'gate-w':[57.6,43,SILL+4.4],'gate-e':[74.4,43,SILL+4.4],mark:[94.6,43],'rope-w':[45.2,43.2],'rope-e':[91.6,43.2],'foot-w':[39.8,54.6],'foot-e':[86.2,54.6],sunrise:[14.6,32.4],
  'exit-up':[119,35],'exit-low':[118,100],out:'exit-up',exit:'exit-up','trace-table':[31.2,76],'trace-table-b':[93.2,77],'trace-stele':[13.8,33.6],'trace-mounds':[91.8,109],'trace-drowned':[28.6,25.6],'trace-arch':[62,41.4,SILL],'trace-lookout':[121.4,19.4]});
k.actor('npc-taerok',[66,43.4,SILL+4.5],{kind:'taerok',level:18,role:'BOSS',look:[60,80]});
k.actor('shield-a',[50,78],{kind:'sealGuard',level:18,role:'A1',look:[30,88]}).actor('shield-b',[53,83],{kind:'sealGuard',level:18,role:'A1',look:[30,88]}).actor('archer-a',[38,43],{kind:'sealArcher',level:18,role:'B1',look:[38,80]}).actor('archer-b',[86,43],{kind:'sealArcher',level:18,role:'B1',look:[60,80]});
k.actor('camp-human',[33,79],{kind:'human',level:18,role:'A2',look:[20,94]}).actor('camp-human-b',[41,87],{kind:'human',level:18,role:'A2',look:[20,94]}).actor('camp-ghost',[27,79],{kind:'ghost',level:18,role:'A2',look:[18,94]});
k.actor('stream-drowned',[58,71.8],{kind:'drowned',level:18,role:'A2',look:[50,82]}).actor('stream-drowned-b',[73.4,87.6],{kind:'drowned',level:18,role:'A2',look:[60,82]}).actor('rear-guard',[94,54],{kind:'sealGuard',level:18,role:'B2',look:[90,76]}).actor('rear-ledger',[106,53],{kind:'ledgerGhost',level:18,role:'B2',look:[96,76]});
k.spawn('rear/0',[52,43],{kind:'sealGuard',level:18,role:'S1'}).spawn('rear/1',[32.6,43],{kind:'sealGuard',level:18,role:'S1'}).spawn('rear/2',[104,79],{kind:'human',level:18,role:'S1'}).spawn('rear/3',[88,86],{kind:'ghost',level:18,role:'S1'});
k.rest([5,108,4],{name:'봉문군 진영 아래 바위 밑',size:6});
k.walk('start','camp','field','berm-w').walk('field','stream').walk('start','berm-e','dam-e','gate-e','gate','gate-w','dam-w','sunrise').walk('dam-e','exit-up').walk('field','exit-low').walk('start','rope-w');
await k.build();
