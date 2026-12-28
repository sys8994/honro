// 18장 · 묵종. The bell was cast in this room, and has never left it. South of it lies the pit it was
// poured in; the floor is still hollow where it was dragged to its seat. North of it the rock was cut into
// benches for those who were next. Above them, behind the pillars, is the ledge of the one who counted.
// The road keeps to the wall and comes down by the east, over pans no water has filled for years.
import {chapter,form} from '../act2-kit/kit.mjs';
import {floorLevel} from '../act2-kit/vault.mjs';
import {blockwork} from '../landform/landform.mjs';
import {flowstone,corestone} from '../landform/relief.mjs';
import {bell,pit,bench,worn,rings,pull,along,panHeight} from '../../../src/rebirth/act2/08-ground.mjs';
const {smooth,lerp,fbm,noise,clamp,hash}=form;

const radians=Math.PI/180;

// One to a cord, and the road held above them. The floor fills when the drum turns.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:18,title:'묵종',size:[120,118],play:[9,14,111,104],cave:true,campaign:{behaviors:{
  'cord-ghost':keep('cord-west-at',7),'cord-ghost-b':keep('cord-west-at',7),'gallery-warden':keep('cord-north-at',8),'gallery-lantern':keep('cord-north-at',9),
  'east-mourner':keep('cord-east-at',9),'east-warden':keep('cord-east-at',9),'gallery-shade':wait(14,'hunt','gallery'),'gallery-shade-b':wait(14,'hunt','gallery'),
  'seat-shade':wait(12,'hunt','seat'),'seat-shade-b':wait(12,'hunt','seat')}}});

k.grain({broken:.5});
// Posts of dripstone from floor to roof, older than anything people brought in here.
const posts=[[53.4,40.6,1.1],[55.6,35.4,1.5],[64.4,33,1.4],[69.6,36.6,1.1],[71.8,41.8,1.4]],rail=[[45,21.5,.8],[51.6,20.9,.7],[57,19.9,.9]],door=[[86.8,29,1.1],[24.4,61.6,1],[14.4,66.2,.9]];
k.cave('hall',{floor:0,wall:34,shape:[[60,58,38],{line:[[20,66,12],[22,46,12]]},{line:[[92,50,14],[90,74,14]]},{line:[[49.6,90,3.4],[48.6,94.6,2.6],[47,98.4,5]]},{line:[[96,35,3.4],[100,31,3.2],[104.8,27.4,6.8]]},[26.6,95,3.6],{line:[[17,52,4],[13.4,51.4,3]]},{line:[[77.4,20,3.6],[77,16.8,2.8]]}],soft:6,
  roof:{neck:4.8,hall:8.6,domes:[[47,98.2,5,6.6],[104.6,26.6,5.6,11],[88,84,10,12]],skylights:[{at:[44,79],r:2.7,long:1.5},{at:[105.4,25],r:1.5,long:2.6}],columns:[...posts,...rail,...door],
    press:[{line:[[66,25],[72,26.6],[78,29]],half:2.6,clear:4.8},{line:[[20,52],[23,44]],half:3,clear:5},{line:[[30,80],[36,84]],half:2.6,clear:4.8},{line:[[95,34.4],[99,31]],half:2,clear:3.6},{line:[[16.4,80],[25.4,91.6]],half:1.8,clear:3.8},{line:[[31,98.4],[39.6,98.4]],half:1.8,clear:3.4}],teeth:40,pillars:2}});
// One vault over the bell and everything that looks at it: from the way in, from the benches, from the ledge above. The kit
// measures a roof from the floor below it; here the height is given in the open and taken back to that.
k.lay(k=>{const c=k.plan.caves[0],{level}=floorLevel(c,k.land,k.plan,[4,4,116,114]),put=(x,y,z,r=5.6)=>c.roof.domes.push([x,y,r,z+(noise(x*.11,y*.11,5)-.5)*2-level(x,y)]);
  for(let y=16;y<92;y+=3.6)for(let x=16;x<92;x+=3.6){const d=Math.hypot(x-60,y-58);
    if(d<27)put(x,y,21.8-.0042*d*d);else if(x>22&&x<66&&y<42)put(x,y,20.6);else if(x<40&&Math.abs(y-lerp(67,62,(x-18)/20))<5.5)put(x,y,18.6);}});

// In at the west wall, over the north, down by the east.
k.shelf('entry',[19,68,12],{shape:[[19,68,4.6],{line:[[20,67.4,3.6],[24.6,66.4,2.6]]}],lip:1.6});
k.trail('gallery',[[12,75,12.6],[19,68,12],[19.6,56,11.4],[24,43,10.4],[33.6,32.6,9.2],[47,26,8],[61,24.4,6.8],[75,27.4,5.6],[84,31.6,4.7],[91.6,37,3.7],[95.8,44,2.3],[96.4,52,1],[93.6,60,.2],[87,66,0]],{half:2.2,shoulder:1.4});
// Two places where the brow has gone and one looks straight down, and a bay in the wall across from the first.
k.shelf('west-brow',[23,53.4,11.2],{shape:[{line:[[21.6,55,2.2],[23.6,52.4,2.6],[24,48.6,1.6]]}],lip:.6}).shelf('west-bay',[14.6,51.6,11.5],{shape:[{line:[[17.4,52,2.2],[14.4,51.4,2.4]]}],lip:.8});
k.shelf('north-brow',[47.4,28.4,7.9],{shape:[[45,28.4,2.3],[49,28.2,2.4]],lip:.4}).shelf('side-bay',[77.2,18.6,8.2],{shape:[{line:[[77.4,19.6,1.7],[77,17.4,2]]}],lip:.8});
k.shelf('north-turn',[60,26,6.8],{shape:[[60,25,3.8],[60,27.8,2.4]],lip:1}).shelf('west-turn',[25,42.4,10.3],{r:4.2,lip:1.6});
// The ledge above the road: up behind the west turn, along behind the pillars, and down again in the north east.
k.trail('upper-way',[[23.4,41,10.4],[19.4,34.6,12.2],[22,27.6,14],[28.4,22.6,15],[36,20.2,15.2],[46,18.3,15.1],[52,17.8,15],[57.4,17.3,14.8],[65,17.2,12.6],[72.4,18.4,10],[79,21.6,7.4],[82.8,26,5.6],[83.6,31,4.7]],{half:1.4,shoulder:1.1});
k.shelf('eyrie',[36,22,15.2],{shape:[[35.6,22.2,3.4],[38.4,23.2,2.6]],lip:1.2}).shelf('colonnade',[50,19.6,15],{shape:[{line:[[42,20.6,2],[50,19.8,2.2],[57,18.8,2.2]]}],lip:1.1});
// Straight down, for people in a hurry.
k.trail('steps',[[20,70,12],[25.6,77.4,9],[32.6,82.6,5.6],[39,83,2]],{half:1.8,shoulder:1.4,paved:true});
k.shelf('light-ledge',[41,81.6,1.9],{shape:[{line:[[38.6,82.6,3.6],[43.4,80.4,3.6]]}],lip:1.7});
k.trail('steps-foot',[[44.4,79.6,1.9],[48.4,76.6,.7],[51.6,73.6,0],[55,70.6,0]],{half:1.9,shoulder:1.8,paved:true});
// The third way out of the first ledge: a crack that draws air. Halfway down it is a wall somebody has worn.
k.trail('slot',[[15.4,74,12.2],[15.8,80,11],[19.8,86.2,8.7],[24.6,91.4,6.2],[28.6,96.6,3.6],[34.4,100,1],[40.4,98,-.6],[44.2,96.2,-.9]],{half:1.15,shoulder:.8});
k.shelf('knock-room',[25.4,94.8,4.8],{shape:[[25.2,94.8,2.6],[27,95,2]],lip:.9});
k.trail('low-way',[[48.4,78,.6],[50.4,84,.1],[49.6,90,-.4],[48.4,94.4,-.8]],{half:1.3,shoulder:1.6}).shelf('low-room',[47,98,-.9],{r:4,lip:1.2});

k.shelf('floor',[60,60,0],{shape:[[60,60,17.4]],lip:2.2});
k.trail('village-way',[[84,67,0],[92,70,0],[99,75,-1.4],[108,82,-4]],{half:1.8,shoulder:1,outside:true});
k.shelf('east-floor',[84,67,0],{shape:[{line:[[78,66,5],[88,68,5]]}],lip:2.4});
// Where the water used to come in. It can still be heard.
k.trail('spring-way',[[92.4,37.4,3.6],[95.6,33.8,4.3],[98.8,30.2,5],[102,27,5.5]],{half:1.2,shoulder:.9}).shelf('spring-room',[103,26,5.5],{r:3.4,lip:1.1});

// From the bell to the pit it came out of, and round the pit both ways.
k.trail('drag',[[62.2,68.4,-.3],[64,73.4,-.9],[65.8,79.4,-1.4],[66.9,85.4,-2.4]],{half:2,shoulder:.7});
k.shelf('pit-rim',[67,89.4,.4],{r:9.6,lip:2});
k.trail('pit-west',[[50.2,85,.1],[55,87.4,.6],[59.6,88.6,.4]],{half:1.4,shoulder:1.4}).trail('pit-east',[[74.6,87,.4],[78.4,86.4,.6],[82,88.6,1.6],[86.6,91,2.9],[92.4,90,4.1],[96.4,86.4,4],[96.6,81.6,2.4],[93.8,77,.6],[90.6,72.4,-.1]],{half:1.35,shoulder:1.2});
k.shelf('blocks-top',[93.4,89,4.1],{r:3,lip:1.3});

// Black water lies under the gallery where the first builders cut their stone.
k.chasm('cut-west',{shape:[{line:[[33,66,3.4],[31.6,54,4.2],[37,42,4],[45,35,2.8],[47.6,32.2,1.6]]}],fall:26,run:3.2,rough:1.2,soft:2});
k.chasm('cut-east',{shape:[{line:[[75.4,36.6,2.2],[79.4,41.4,2.6]]}],fall:26,run:3,rough:1,soft:2});
k.shelf('stub',[36,49.6,3.4],{shape:[[36.6,49.9,3],[34.4,48.6,2.1],[35.6,52,2.2]],lip:1.4});
k.trail('to-stub',[[43.6,67,0],[39.8,63.2,1],[38.4,58,2.5],[37.6,53.4,3.4],[36.4,49.6,3.4]],{half:1.5,shoulder:1.3});
k.trail('benches-up',[[69.4,33.6,4.2],[74.6,31.4,4.7],[80,30.2,5.1]],{half:1.2,shoulder:1});

// Roof that came down in the south east, split along its joints as it lies.
const lie=(x,y)=>4.4*smooth((x-76)*.62+(y-79)*.8,0,19)-3.4*smooth(x,95,103),blocks=blockwork(lie,{rise:1.3,size:[4.8,3.3],yaw:-28,settle:.5,cleft:1.7,open:.8,soft:1.6,seed:18});
k.field((z,{nx,ny,X,Y,way})=>{for(let q=0;q<z.length;q++){const x=X(q%nx),y=Y((q/nx)|0);if(x<74||y<74||x>106||y>100)continue;
  const w=smooth(x,75.6,79)*smooth((x-76)*.5+y,80,84)*(1-smooth(Math.hypot(x-60,y-58),42,46))*smooth(way[q],.1,1);if(w>0)z[q]=lerp(z[q],blocks(x,y,z[q]),w);}});

// The banks of the road are broken along the same joints: blocks have dropped out of them, some whole, some halfway.
const road=form.curve([[12,75],[19,68],[19.6,56],[24,43],[33.6,32.6],[47,26],[61,24.4],[75,27.4],[84,31.6],[91.6,37]],.5);
k.field((z,{nx,ny,X,Y,way})=>{const old=Float64Array.from(z),h=(x,y)=>{const i=clamp(Math.round((x-X(0))/(X(1)-X(0))),0,nx-1),j=clamp(Math.round((y-Y(0))/(Y(1)-Y(0))),0,ny-1);return old[j*nx+i];},
    cut=blockwork(h,{rise:1.15,size:[3.6,2.5],yaw:24,settle:.55,cleft:1.3,open:.7,soft:.9,seed:41});
  for(let q=0;q<z.length;q++){const x=X(q%nx),y=Y((q/nx)|0);if(x<12||y<15||x>90||y>70||x>40&&y>34)continue;const {d}=form.nearest(road,x,y);if(d>8.5)continue;
    const w=smooth(d,2.3,3.1)*(1-smooth(d,6.6,8.4))*smooth(way[q],.25,1);if(w>0&&old[q]>-3)z[q]=lerp(z[q],cut(x,y,z[q]),w);}});
// Where the brow has gone, nothing is left before the drop.
k.touch((x,y,z,{way})=>{let w=0;for(const [ax,ay,bx,by,wide] of [[27.4,55.6,28.6,46,3.4],[31.6,40,36,36.6,3.2],[43,32.6,51.4,32,2.4]])w=Math.max(w,1-smooth(along([[ax,ay],[bx,by]],x,y).d,wide*.6,wide));
  return w>0?lerp(z,Math.min(z,3.2-.5*way),w*smooth(way,.1,1.5)):z;});

// The benches. Four of them, each a knee's breadth above the last, facing the bell. Two ways up are worn hollow.
k.touch((x,y,z,{way,deep})=>{const dx=x-60,dy=y-58,r=Math.hypot(dx,dy)+0,a=Math.atan2(dy,dx)*180/Math.PI;if(r<15||r>31||a>-50||a<-128)return z;
  const w=smooth(a,-126,-119)*(1-smooth(a,-58,-53))*smooth(r,15.4,16.6)*(1-smooth(r,28.4,30.2))*smooth(way,.05,.7)*smooth(deep,.4,1.8);if(w<=0)return z;
  let n=0;for(const [at,h] of bench)n=lerp(n,h,smooth(r,at+.35,at+.95));
  const hollow=Math.max(...worn.map(m=>1-smooth(Math.abs(a-m)*r*radians,.8,1.6)));
  n=lerp(n,4.2*clamp((r-16.6)/10),hollow);
  return lerp(z,n+(fbm(x*.4,y*.4,2,63)-.5)*.12,w);});

// The ground under what was dragged: a trough as wide as the bell, from its seat to the pit.
k.touch((x,y,z)=>{if(y<65||y>86||x<54||x>75)return z;const {d,i,t}=along(pull,x,y),deep=lerp(pull[i][2],pull[i+1][2],t);
  // Nothing beside it stands higher than a knee; what was pushed out of it lies along both edges.
  const was=z,on=smooth(y,66.6,68.6);z=Math.min(z,lerp(.35+.32*Math.max(0,d-4.4),z,smooth(d,6.4,8.4)));z+=.34*smooth(d,2.2,2.9)*(1-smooth(d,3.2,4.3))*(.55+.9*noise(x*.5,y*.5,77));
  return lerp(was,Math.min(z,lerp(-deep+(d/2.5)**2*.12,z,smooth(d,2,2.7))),on);});

// The crack is a crack: both sides stand up at a man's shoulders.
const crack=form.curve([[15.8,79,11.2],[16.6,81.6,10.4],[19.8,86.2,8.7],[23,89.7,7.1]],.5);
k.touch((x,y,z)=>{if(x<10||x>30||y<76||y>94)return z;const q=form.nearest(crack,x,y),end=smooth(q.m,0,1.6)*(1-smooth(q.m,q.total-2,q.total)),lean=q.d+(noise(x*.6,y*.6,31)-.5)*.5;
  return Math.max(z,lerp(z,q.row[2]+3.5+(noise(x*.5,y*.5,17)-.5)*1.6,smooth(lean,1.2,1.9)*(1-smooth(q.d,2.6,4.2))*end));});
// The wall he wore. It stands across from the way in; behind it are the small bells.
const knock={at:[29,92.3],e:[.86,.51],n:[-.51,.86],z:4.8};
k.touch((x,y,z)=>{const dx=x-knock.at[0],dy=y-knock.at[1],u=dx*knock.e[0]+dy*knock.e[1],v=dx*knock.n[0]+dy*knock.n[1];if(Math.abs(u)>4||v>0||v<-5)return z;
  return Math.max(z,lerp(z,knock.z+2.9+(noise(x*.7,y*.7,83)-.5)*1.2,(1-smooth(Math.abs(u),1.9,3.6))*smooth(-v,.5,1.2)*(1-smooth(-v,2.2,4.6))));});

// The pit: three steps let into the floor, a channel as wide as the bronze was thick, and the core it was poured round, broken off.
k.touch((x,y,z)=>{const dx=x-pit[0],dy=y-pit[1],r=Math.hypot(dx,dy);if(r>14)return z;
  if(r>8.6)return x>76?z:Math.min(z,lerp(.45+.35*Math.max(0,r-9.6),z,smooth(r,11,14)));
  const gate=dy<0?1-smooth(Math.abs(dx+.1),1.6,2.4):0;let n=.42;for(const [at,h] of rings)n=lerp(h,n,smooth(r,at+.3,at+.85));
  const core=(1-smooth(r+(noise(x*.9,y*.9,7)-.5)*.5,2,2.6))*(1.35+(noise(x*.7+3,y*.7,9)-.5)*.8);
  return lerp(n,Math.min(z,n),gate)+core;});

// White stone the same water left: under the west ledge, and down the north east in pans, dry to the floor.
const white=flowstone({line:[[23.4,60.6,2],[27,59.6,2.8],[31,58.4,3.4]],rise:3.6,lobe:1.5,spread:.8,seed:14,keep:.4}),low=flowstone({line:[[33.4,75.4,1.6],[36.6,72.4,2.2],[38.8,69,2.6]],rise:2,lobe:1.1,spread:.6,seed:22,keep:.4});
k.field((z,{nx,ny,X,Y,way})=>{for(let q=0;q<z.length;q++){const x=X(q%nx),y=Y((q/nx)|0);if(x>18&&x<44&&y>50&&y<80)z[q]=low(x,y,white(x,y,z[q],{way:way[q]}),{way:way[q]});}});
k.touch((x,y,z,{way})=>x>74&&x<98&&y>36&&y<63?lerp(z,panHeight(x,y,z),smooth(way,.05,.9)):z);

// The edge over the black water wears round; it does not end like a sawn board.
k.ease((x,y,z)=>{const d=Math.hypot(x-35.8,y-49.8);return z>-14?smooth(d,2.6,3.4)*(1-smooth(d,5.6,7)):0;},3);

k.calm([14.4,51.4,2.4],[23,53,2.6],[47.4,28.4,3],[77.2,18.4,2],[60,58,9],[60,68,9],[86,67,5],[36,22,3],[67,89.4,10],[64.6,76,4],[36,49.6,4]);
k.paint((x,y,q,m)=>{if(m==='rock-wet')return m;const r=Math.hypot(x-60,y-58);
  if(r<7.4+q.noise*1.6)return 'slate-weathered';
  return 'cave-sediment';});

// Stone and burnt clay with an edge of its own: what the height of the ground cannot draw.
k.rock(h=>{const parts=[],cm=v=>Math.round(v*100);
  // Any closed piece: a loop of `count` columns, each `ring` points from the middle of its foot to the middle of its top.
  const piece=(count,ring,f)=>{const points=[];for(let i=0;i<count;i++)for(let j=0;j<ring;j++)points.push(...f(i,j).map(cm));parts.push({ring,count,wrap:true,points});};
  // A stone laid along a circle, r0..r1 from its middle, from bearing a0 to a1.
  const arc=([cx,cy],r0,r1,a0,a1,foot,top,{seed=1,round=.07,lean=()=>0,rows=0}={})=>{const n=Math.max(1,Math.ceil((a1-a0)*radians*r0/.85)),loop=[];for(let i=0;i<=n;i++)loop.push([r1,lerp(a0,a1,i/n)]);for(let i=n;i>=0;i--)loop.push([r0,lerp(a0,a1,i/n)]);
    const ring=5+rows;piece(loop.length,ring,(i,j)=>{const [r,a]=loop[i],mid=j===0||j===ring-1,end=loop[i][1]===a0||loop[i][1]===a1,in_=j===ring-2,zt=top(a,r),z=j<2?foot:j>=ring-2?zt:lerp(foot,zt-round,(j-1)/(ring-3||1)),
      way=r===r1?-1:1,rr=mid?(r0+r1)/2:r+(in_?way*round:0)+(noise(a*.5,j*.7+z,seed)-.5)*.10+lean(z,a),aa=a+(in_&&end?(a===a0?1:-1)*round/r0/radians:0);
      return [cx+Math.cos(aa*radians)*rr,cy+Math.sin(aa*radians)*rr,z];});};
  // The edges of the benches: cut from the rock they stand in, a length at a time, and gone at both ends and beside the two ways up.
  for(const [i,[at,top,from,to]] of bench.entries()){const reach=at*radians;let open=[[from,to]];
    const shut=[...worn.map(w=>[w-1.2/reach,w+1.2/reach]),...posts.flatMap(([x,y,q])=>{const pa=Math.atan2(y-bell[1],x-bell[0])/radians,pr=Math.hypot(x-bell[0],y-bell[1]);return Math.abs(pr-at-.5)<q*1.3+.3?[[pa-q*1.05/reach,pa+q*1.05/reach]]:[];})];
    for(const [s0,s1] of shut)open=open.flatMap(([a,b])=>[[a,Math.min(b,s0)],[Math.max(a,s1),b]].filter(([a,b])=>b-a>1.6));
    let n=0;for(const [p,q] of open){let a=p;while(a<q-.6){let b=Math.min(q,a+lerp(1.3,3.7,hash(i,n,5))/reach);if(q-b<1.2)b=q;const mid=(a+b)/2,last=Math.min(mid-from,to-mid)<5,broken=(b===q||a===p)&&hash(i,n,9)>.35;
      const sunk=(last?.34:broken?.20:0)+(hash(i,n,6)>.8?.16:hash(i,n,6)*.04),tip=(hash(i,n,7)-.5)*(last||broken?.10:.02),out=(hash(i,n,8)-.5)*(broken?.24:.10);
      arc(bell,at-.05+out,at+1.2,a+.12,b-.12,top-1.6,v=>top+.05-sunk+(v-mid)*tip,{seed:i*31+n});a=b;n++;}}}
  // The steps of the pit, faced with clay that the pour has burnt to brick.
  for(const [i,[at]] of rings.entries()){const top=[.44,-.48,-1.43][i];let a=-66,n=0;while(a<246){const b=Math.min(246,a+lerp(12,34,hash(i,n,15))),gone=hash(i,n,16);if(!(gone<.13&&b-a<26))arc(pit,at-.02,at+.95,a+.35,b-.35,top-1.3,()=>top+(gone>.8?-.16:.02),{seed:60+i*17+n,round:.10});a=b;n++;}}
  // A kerb along the brow of the road, knee high, as far as it still stands.
  for(const [n,[a0,a1,low]] of [[-120,-113.4,.12],[-113,-109.5,0],[-109.1,-103,.02],[-97.6,-94,.25],[-93.6,-87.5,.04]].entries())arc([50.6,58],27.1,27.75,a0,a1,h(50.6+27.4*Math.cos(a0*radians),58+27.4*Math.sin(a0*radians))-.7,()=>8.38-(a0+120)*.022-low,{seed:90+n,round:.09});
  // What is left of the mould: the bell turned inside out. It was broken away from the south, where they took hold.
  const wall=t=>4.3-.30*t-.42*t*t*t+.26*(1-smooth(t,0,.10)),mould=(a0,a1,tall,seed)=>{const n=Math.ceil((a1-a0)/6.5),loop=[],foot=-2.6;for(let i=0;i<=n;i++)loop.push([1,lerp(a0,a1,i/n)]);for(let i=n;i>=0;i--)loop.push([0,lerp(a0,a1,i/n)]);const ring=11;
    piece(loop.length,ring,(i,j)=>{const [o,a]=loop[i],e=smooth(Math.min(a-a0,a1-a),0,22),top=tall*(.42+.58*e)*(.80+.42*noise(a*.09,3,seed)),k=clamp((j-1)/(ring-3)),z=foot+top*k,r=wall(top*k/6)+(j===0||j===ring-1?.24:o?.48:0)+(o?(noise(a*.12,z,seed)-.5)*.16:(Math.abs(z-foot-1.1)<.3||Math.abs(z-foot-4)<.3?.10:0));
      return [pit[0]+Math.cos(a*radians)*r,pit[1]+Math.sin(a*radians)*r,z];});};
  mould(-64,4,5.6,3);mould(176,240,4.7,9);mould(30,66,1.5,14);mould(112,150,1.1,21);

  // One post did not hold. It lies as it fell, broken across in three places, its foot standing behind it.
  const drum=(A,B,r0,r1,seed,{ends=.8,roll=0,cap=[seed,seed]}={})=>{
    const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],l=Math.hypot(...d),w=d.map(v=>v/l),up=Math.abs(w[2])>.8?[1,0,0]:[0,0,1],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    let p=cross(up,w);const n=Math.hypot(...p);p=p.map(v=>v/n);const q=cross(w,p),count=20,ring=13;
    piece(count,ring,(i,j)=>{const a=i/count*6.2832,b=a+roll,end=j===0||j===ring-1,t=clamp((j-1)/(ring-3)),r=end?0:lerp(r0,r1,t)*(.93+.075*Math.cos(b*6+3)+.05*Math.sin(t*l*2.6+seed)+.22*(noise(Math.cos(b)*1.6+3,Math.sin(b)*1.6+t*l*.5,seed)-.5))*(j===1||j===ring-2?.95:1),
      first=j<=1,s=(first?0:end?l:lerp(0,l,t))+(j<=1||j>=ring-2?(noise(Math.cos(b)*1.3*(end?0:1)+7,Math.sin(b)*1.3*(end?0:1)+2,cap[first?0:1])-.5)*ends:0);
      return [0,1,2].map(m=>A[m]+w[m]*s+(p[m]*Math.cos(a)+q[m]*Math.sin(a))*r);});};
  const A=[89.6,84.6],B=[71.8,77.6],size=t=>lerp(1.72,1.2,t),za=h(...A)+.9,zb=h(...B)+.62;let lift=0;for(let t=0;t<=1;t+=.05)lift=Math.max(lift,h(lerp(A[0],B[0],t),lerp(A[1],B[1],t))+size(t)*.3-lerp(za,zb,t));
  const axis=(t,side=0)=>[lerp(A[0],B[0],t)-.366*side,lerp(A[1],B[1],t)+.93*side,lerp(za,zb,t)+Math.min(lift,.9)];
  [[0,.285,0,0,0],[.318,.55,.16,.30,.10],[.582,.775,-.10,-.16,-.08],[.822,1,.34,.62,.22]].forEach(([a,b,s0,s1,roll],i)=>drum(axis(a,s0),axis(b,s1),size(a),size(b),3,{ends:.55,roll,cap:[40+i,41+i]}));
  drum([92,85.6,h(92,85.6)-1],[91.8,85.4,h(92,85.6)+2.5],2,1.74,3,{cap:[39,40]});
  // The feet of those that still stand, swollen by what has run down them.
  for(const [i,[x,y,q]] of [...posts,...rail,...door].entries()){const g=h(x,y);drum([x,y,g-1.2],[x+.1,y,g+2.2+q],q*1.5,q*1.02,20+i);}

  // A leaf of the roof lies across the road; one goes round it.
  const slab=(at,yaw,half,thick,[z,du,dv],seed)=>{const c=Math.cos(yaw*radians),s=Math.sin(yaw*radians),rim=[[1,-.5],[.94,.55],[.45,.96],[-.3,.86],[-.72,1],[-1,.35],[-.86,-.6],[-.2,-.94],[.5,-.82]];
    piece(rim.length,6,(i,j)=>{const m=j===0||j===5?0:j===4?.93:1,wob=1+(noise(i*1.7,j,seed)-.5)*.10,u=rim[i][0]*half[0]*m*wob,v=rim[i][1]*half[1]*m*wob;return [at[0]+u*c-v*s,at[1]+u*s+v*c,z+u*du+v*dv+(j<2?-thick:j===2?-thick*.45:j===3?-.09:0)];});};
  slab([70.4,28.2],12,[3,1.9],.85,[h(70.4,28.2)+1.35,-.05,-.17],5);slab([74.6,25.3],-38,[1.1,.75],.6,[h(74.6,25.3)+.45,.10,.05],8);
  slab([32.2,37.2],-50,[2.1,1.2],.8,[h(32.2,37.2)+.7,.08,.16],11);

  // A stone that never reached the bottom of the crack.
  parts.push(corestone([18.7,84.4,12.1],1.55,{long:1.35,tall:.62,yaw:.6,sit:0,seed:6,worn:.5,ring:7,count:12}));

  // The wall he knocked on, with the hollow at the height of a fist, and another, higher, from when he was younger.
  {const cols=25,ring=19,tall=3.3,{at,e,n,z}=knock,dent=(u,v)=>.62*Math.exp(-(((u-.1)/.36)**2)-(((v-1.12)/.27)**2))+.34*Math.exp(-(((u+.85)/.24)**2)-(((v-1.5)/.2)**2));
  piece(cols+3,ring,(i,j)=>{const front=i<cols,u=front?lerp(1.95,-1.95,i/(cols-1)):[-1.7,0,1.7][i-cols],k=clamp((j-1)/(ring-3)),mid=j===0||j===ring-1,v=lerp(-.7,tall*(.86+.2*noise(u*.8,2,9)),k),out=mid?-.9:front?(noise(u*.9,v*.7,12)-.5)*.34+.12*(1-k)-dent(u,v)-.35*smooth(Math.abs(u),1.3,1.95):-1.5;
    return [at[0]+e[0]*u+n[0]*out,at[1]+e[1]*u+n[1]*out,z+v];});}

  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const {points:v} of parts)for(let i=0;i<v.length;i++){lo[i%3]=Math.min(lo[i%3],v[i]/100);hi[i%3]=Math.max(hi[i%3],v[i]/100);}
  const r2=v=>Math.round(v*100)/100;
  return [{version:1,id:'posts',step:.5,embed:true,ops:[],domain:[lo.map(v=>r2(v-1)),hi.map(v=>r2(v+1))],base:{shape:'skin',center:lo.map((v,i)=>r2((v+hi[i])/2)),half:hi.map((v,i)=>r2((v-lo[i])/2)),parts},visualMaterial:'limestone-dry'}];});

k.work('seat',bell,0,{seat:['act2-bell-seat'],frame:['act2-bell-frame'],'frame-axle':['act2-bell-axle'],'frame-ropes':['act2-bell-ropes'],wedge:['act2-bell-wedge',{flag:'bell',is:false}],
  bell:['act2-mukjong',{flag:'bell',is:false},{lift:1.15}],'bell-high':['act2-mukjong',{flag:'bell',is:'raised'},{lift:4.15}]},{face:[60,90]});
k.bend('mukjong',bell,{r:15,z:[0,14],pull:46,vanish:{skill:'A01',r:6.6,z:[.6,12.4]}});

k.prop('cord-west','act2-knot',[36.6,50,3.4],{face:[60,58],pad:false}).prop('cord-east','act2-knot',[81.6,62],{face:[60,58]}).prop('cord-north','act2-knot',[60,28,6.8],{face:[60,58],pad:false});
k.prop('signal-post','act2-prop-post',[71.8,68.6],{yaw:20}).prop('tools','act2-tools',[79.6,70.4],{yaw:-30});
k.prop('lamp-bell-a','act2-lantern-post',[51.4,66.6]).prop('lamp-bell-b','act2-lantern-post',[70.6,64.4]).prop('lamp-entry','act2-lantern-post',[21.6,64.6,12]).prop('lamp-west','act2-lantern-post',[28,40]).prop('lamp-north','act2-lantern-post',[56.8,27]).prop('lamp-east','act2-lantern-post',[98.6,49.4]).prop('lamp-floor','act2-lantern-post',[72.4,71.6]).prop('lamp-steps','act2-lantern-post',[37.8,79.4]).prop('lamp-ledge','act2-lantern-post',[52.6,75]);

k.prop('rack-a','act2-bell-rack',[46.4,100.2,-.9],{face:[47.6,95],pad:false}).prop('rack-b','act2-bell-rack',[44.8,98.6,-.9],{face:[48,97.6],pad:false}).prop('rack-lamp','act2-sent-lamp',[48.8,99.4,-.9],{yaw:30,scale:1.3,pad:false});

// What was not melted.
k.lay(k=>{const on=(id,asset,x,y,o={})=>k.prop(id,asset,[x,y],{pad:false,airborne:true,z:k.ground(x,y)+.05,...o});
  on('jars','act2-jars',75.6,94.4,{yaw:40});on('cast-plate-a','act2-old-plate',57,92.8,{yaw:70});on('cast-plate-b','act2-old-plate',58.6,95.6,{yaw:20,scale:.8});on('cast-tools','act2-tools',75.8,83.4,{yaw:-60});on('cast-offcuts','act2-cut-offcuts',70.6,95.8,{yaw:10,scale:.8});
  // What was left on the benches, and the one lamp that was not blown out.
  on('wait-bowls','act2-set-table',54.2,31,{yaw:20});on('wait-lamp','act2-sent-lamp',58.6,42.2,{yaw:50,scale:1.4});
  for(const [i,[x,y,yaw]] of [[61.6,42.6,10],[61.95,42.7,-6],[62.5,42.55,24],[62.8,42.7,8],[63.5,42.8,-30],[63.75,43.05,12],[66.4,36.5,80],[56.4,43.2,-15],[56.75,43.15,4]].entries())on('shoe-'+i,'act2-straw-shoe',x,y,{yaw,scale:1.35});
  // Threes. The ledge is where he slept, and where he kept count.
  on('keeper-bed','act2-hideaway',33.6,20.6,{yaw:12});on('keeper-lamp','act2-sent-lamp',35.6,19.9,{yaw:-20,scale:1.4});
  for(let r=0;r<7;r++)for(let c=0;c<3;c++)if(r<6||c<1)on(`count-${r}-${c}`,'act2-tally-one',37.4+r*1.0,18.7-r*.1+c*.78-(c===1?.05:0),{yaw:r*50+c*97,scale:1.25-.05*((r*2+c)%4)});
  on('slot-lamp','act2-sent-lamp',16.5,80.6,{yaw:10,scale:1.3});on('knock-lamp','act2-sent-lamp',28,93.5,{yaw:30,scale:1.4});on('knock-bowl','act2-offerings',30,94.4,{yaw:20,scale:.85});
  // Rollers, where the bell came off them: thick at the start, then whatever was left.
  [[62.7,69.7,14,1],[63.3,71.6,20,1],[63.9,73.4,12,.95],[64.4,76.2,31,.8],[65.4,78.5,9,1],[66.9,82.9,-8,.7]].forEach(([x,y,yaw,l],i)=>on('roller-'+i,'cut-log',x,y,{yaw:yaw+90,axes:[.52,.52,3.1*l]}));
  // What came down by this road was let down here.
  on('brow-hoist','cave-hoist',23.9,50.8,{face:[31,51]});on('bay-axle','act2-axle',13.6,50.4,{yaw:70,scale:1.5});on('bay-tools','act2-tools',14.4,53,{yaw:-20});on('bay-lamp','act2-sent-lamp',15.8,50.2,{yaw:15,scale:1.4});
  [[16.2,53.6,8],[16,52.9,3]].forEach(([x,y,yaw],i)=>on('bay-log-'+i,'cut-log',x,y,{yaw:yaw+90,axes:[.85,.85,2.6]}));
  for(const [i,[x,y]] of [[44.3,29.7],[44.9,29.6],[45.6,29.5]].entries())on('brow-lamp-'+i,'act2-sent-lamp-out',x,y,{yaw:i*40,scale:1.25});
  // The first three, at the foot of his way up.
  [[21.5,40.2],[21.2,39.3],[20.7,38.5]].forEach(([x,y],i)=>on('count-foot-'+i,'act2-tally-one',x,y,{yaw:i*70,scale:1.5}));on('foot-lamp','act2-sent-lamp',22.3,39.2,{yaw:20,scale:1.3});
  // Someone passed the time with a chisel.
  on('side-buddhas','act2-small-buddhas-rough',76.8,16.7,{yaw:0,scale:1.15});on('side-lamp','act2-sent-lamp',78.4,17.4,{yaw:-20,scale:1.4});
  // Who tied the west cord took his shoes off first.
  on('cord-shoe-a','act2-straw-shoe',34.3,49.9,{yaw:-80,scale:1.4});on('cord-shoe-b','act2-straw-shoe',34.35,50.3,{yaw:-88,scale:1.4});on('cord-bowl','act2-offerings',35.2,47.6,{yaw:30,scale:.8});});
k.prop('lamp-village','act2-lantern-post',[92.8,66]).prop('village-basket','cargo_basket',[91.4,65],{yaw:30}).prop('lamp-pit','act2-lantern-post',[57,90.6]).prop('lamp-eyrie','act2-lantern-post',[33.4,22.6,15.2]).prop('lamp-blocks','act2-sent-lamp',[94.8,90.6],{scale:1.5,pad:false});
k.cavern({density:.6,of:{'cave-stalagmite':60,'cave-fallen-rock':16}});

k.anchors({start:[20.4,69,12],signal:[70.4,66.8],'bell-gap':[60,65.6],'safe-ledge':[41.4,81.2,1.9],chock:[61.8,65.4],'npc-yuheon':[57,68],stands:[58,67.2],'npc-trapped-a':[59,65.6],'npc-trapped-b':[60.4,66.4],'npc-trapped-c':[61.6,65.4],
  'trace-pots':[56,65.4],'trace-inside':[64,65.6],exit:'safe-ledge','cord-west-at':[38.6,50.8,3.4],'cord-east-at':[80,63],'cord-north-at':[60,26,6.8],skylight:[41.4,81,1.9],rack:[47.2,97.6],
  'trace-count':[38.8,21.4,15.2],'trace-knock':[25.6,94.8,4.8],'trace-cast':[57.2,88.2,.5],'trace-water':[102.8,26.4,5.5],blocks:[93.2,88.8,4.1],benches:[59.2,31.4,4.2]});
k.actor('npc-yuheon','npc-yuheon',{kind:'keeper',level:16,role:'X1',look:[42,82]});
k.actor('npc-trapped-a','npc-trapped-a',{kind:'npc',role:'trapped-a'}).actor('npc-trapped-b','npc-trapped-b',{kind:'npc',role:'trapped-b'}).actor('npc-trapped-c','npc-trapped-c',{kind:'npc',role:'trapped-c'});
k.actor('gallery-shade',[30.6,35.4],{kind:'shade',level:14,role:'A1',look:[20,60]}).actor('gallery-warden',[62.6,24.4,6.8],{kind:'warden',level:14,role:'A1',look:[40,28]});
k.actor('floor-picks',[69,72.4],{kind:'picks',level:14,role:'B1',look:[50,76]}).actor('floor-muyeo',[50.6,61],{kind:'muyeo',level:14,role:'B1',look:[46,78]});
k.actor('east-mourner',[84,64],{kind:'mourner',level:14,role:'C1',look:[70,68]});
k.actor('gallery-shade-b',[33.4,32.8,9.2],{kind:'shade',level:14,role:'A1',look:[22,58]}).actor('gallery-lantern',[66.4,25,6.4],{kind:'lantern',level:14,role:'A2',look:[48,27]}).actor('cord-ghost',[37.4,51.6,3.4],{kind:'ghost',level:14,role:'B2',look:[40,62]}).actor('cord-ghost-b',[35.2,51.4,3.4],{kind:'ghost',level:14,role:'B2',look:[40,64]});
k.actor('floor-picks-b',[68.6,74],{kind:'picks',level:14,role:'B1',look:[50,77]}).actor('seat-shade',[53.6,71],{kind:'shade',level:14,role:'B3',look:[46,78]}).actor('seat-shade-b',[57.4,73.4],{kind:'shade',level:14,role:'B3',look:[46,79]}).actor('east-warden',[82.4,65.8],{kind:'warden',level:14,role:'C1',look:[70,68]}).actor('east-lantern',[87.6,61.6],{kind:'lantern',level:14,role:'C1',look:[72,66]});
k.spawn('crew/2',[90.4,67.4],{kind:'lantern',level:14,role:'S1'}).spawn('crew/3',[86.6,66.6],{kind:'picks',level:14,role:'S1'}).spawn('echo-a/2',[74.4,56],{kind:'resonance',level:14,role:'S2'}).spawn('echo-b/2',[70.4,48.4],{kind:'resonance',level:14,role:'S3'});
k.spawn('crew/0',[88,69],{kind:'picks',level:14,role:'S1'}).spawn('crew/1',[84.6,71],{kind:'geuseundae',level:14,role:'S1'});
k.spawn('echo-a/0',[50.6,54],{kind:'resonance',level:14,role:'S2'}).spawn('echo-a/1',[70,53],{kind:'resonance',level:14,role:'S2'});
k.spawn('echo-b/0',[52,69.6],{kind:'resonance',level:14,role:'S3'}).spawn('echo-b/1',[74,60],{kind:'resonance',level:14,role:'S3'});
k.rest([14,110,8],{name:'벽 뒤의 통로',size:6});
k.walk('start','safe-ledge','signal').walk('start','cord-north-at','cord-east-at','signal').walk('signal','cord-west-at').walk('bell-gap','safe-ledge').walk('safe-ledge','rack').walk('start','trace-knock','rack','trace-cast','blocks','signal').walk('start','trace-count','cord-north-at').walk('signal','benches','cord-north-at','trace-water');
await k.build();
