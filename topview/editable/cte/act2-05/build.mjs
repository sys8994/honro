// 15장 · 거꾸로 흐르는 물. Both approaches meet at the dry cleft.
import {chapter,form} from '../act2-kit/kit.mjs';
import {flowstone} from '../landform/relief.mjs';
import {skin} from '../act2-kit/cliff.mjs';
const {smooth,lerp,clamp,ridged,fbm,curve,nearest}=form;
// The works are held; the way up is not, and nothing ever comes there.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:15,title:'거꾸로 흐르는 물',size:[112,146],play:[8,66,104,136],cave:true,campaign:{behaviors:{
  'fall-shade':wait(13,'hunt','fall'),'fall-shade-b':wait(13,'hunt','fall'),'fall-mourner':wait(13,'hunt','fall'),
  'pipe-bat':wait(15,'hunt','pipe'),'pipe-bat-b':wait(15,'hunt','pipe'),'pipe-bat-c':wait(15,'hunt','pipe'),
  'yard-warden':keep('sluice',9),'yard-warden-b':keep('sluice',9),'yard-picks':keep('sluice',11),'yard-picks-b':keep('sluice',11),'ledge-picks':keep('trace-old-hoist',7)}}});

// What made this place: a spring once came up from under the mountain, and the water climbed through the rock under
// its own weight. Everything it left points upward: tubes that dip and rise again, walls hollowed in shells, and
// level lines where it stood. People came long after and cut a sluice into it.
k.cave('works',{floor:0,wall:27,run:4,rough:2,shape:[{line:[[22,121.6,8.6],[36,118,11],[52,114.6,14],[78,114,14.6]]},{line:[[31,100,10.4],[54,100,11],[82,99,12]]},
    {line:[[27,127.4,3.4],[36,131.4,4.4],[46,132.4,4.8],[56,131.4,4.4],[68,129.4,4.4],[78,129,4.8]]},{line:[[34,89,3.4],[39,84.6,4.4],[47,82.6,5],[55,82.4,6],[64,81.4,4.6],[72,79.4,3.6]]},{line:[[84.6,92,4],[87,82,2.7],[86.4,77,2.6],[86.2,72,2.6]]}],soft:3,niches:4,
  roof:{neck:4.4,hall:8.4,domes:[[36,106,11,15],[84,100,7,11],[54.6,82,6.4,11],[75.4,127,5,7.6]],
    press:[{line:[[62,88],[60,104],[58,124]],half:3,clear:4.8},{line:[[34,130.6],[46,132.6],[56,131.6]],half:3.4,clear:4.4},{line:[[17,111],[17,103]],half:2.6,clear:4.4},{line:[[36,87],[44,83]],half:2.6,clear:4.4},{line:[[64,81.4],[74,79]],half:2.6,clear:4.4}],
    skylights:[{at:[54.4,81.4],r:2.6,long:1.35}],columns:[[56,99.4,1.6],[66.4,108.6,1.3]],teeth:26,pillars:4,bare:[[92,121,9],[85,130,8],[99,115,6],[86,97,5]]}});
k.shelf('landing',[22.6,122.4,1.4],{shape:[{line:[[20.6,121.6,4.2],[26,123.4,3.6]]}],lip:3}).shelf('sluice-yard',[81,99,2.2],{shape:[{line:[[75,99,5.4],[86,99,5]]}],lip:2}).shelf('wheel-ledge',[33,97,7.4],{shape:[{line:[[27,97,4.6],[38,96,4.6]]}],lip:1.6}).shelf('stair-head',[91.4,122.6,6.4],{r:4.6,lip:2.4});
k.trail('quay',[[28,122.6,1.4],[40,122.6,.8],[54,122.4,.7],[66,119.4,.9],[74,112,1.4],[79,104,2.2]],{half:2});
k.trail('rock-way',[[22,117,1.5],[16.6,111,3.8],[17.4,103,6],[24,98,7.4]],{half:1.5,shoulder:1.4});
k.trail('over-pipe',[[40,95,7.4],[50,91.4,6.4],[60,91,4.6],[70,96,2.4]],{half:1.6,shoulder:1.8});
k.trail('channel',[[82.4,104,2.2],[88.2,110.2,.2],[92.4,112.4,0],[97,114.6,1.8],[98.6,119,4.4],[93.4,122.4,6.4]],{half:1.8,shoulder:2,paved:true});
k.pond('basin',{shape:[{line:[[32,114.6,2.6],[43,112.6,4.6],[55,112,5.4],[64,110,3]]},{line:[[57,109,2.6],[61.4,102.6,2]]},{line:[[33,113.6,2],[28.6,114.4,1.2]]},{line:[[64,111,2],[67.4,112,1.9],[70,112,1.5]]}],level:-.2,depth:1.5});
// Across the drowned end a ford, a hand under water, to the rock the great wheel stands on; and from there up to the ledge.
k.shelf('wheel-rock',[34.6,104.6,1.5],{shape:[{line:[[32.4,104.4,2.6],[37.4,104.6,2.2]]}],lip:1.4});
k.trail('ford',[[44,120.4,.6],[43.4,116.6,-.5],[41.6,112,-.52],[39,108,.2],[37.4,105.4,1.5]],{half:1.1,shoulder:1.2});
k.trail('wheel-climb',[[30.6,104.6,1.5],[25.4,106.6,2.6],[21.6,105.4,4.2],[18.4,102.4,6]],{half:1.1,shoulder:1.2});
// The sump: behind the quay a tube goes down until it stands in water, and comes up again far higher than it went in.
k.trail('sump',[[25.6,126,1.4],[31,130.4,.7],[38,132,-.42],[46,132.6,-.56],[53,131.8,-.1],[60,130.6,2.2],[67,129.6,4.4],[73,128.4,5.6]],{half:1.5,shoulder:1.4});
k.shelf('sill-window',[75.4,127.4,5.6],{r:2.8,lip:1.5}).trail('window-steps',[[74.8,125.4,5.6],[73,121.6,3.6],[70.4,117.6,1.2]],{half:1.2,shoulder:1.4});
k.trail('to-drowned',[[77.6,128.4,5.6],[81,130.2,6.8],[84.6,130.6,8.2]],{half:1.1,shoulder:1.2}).shelf('drowned-window',[86.2,130.2,8.4],{r:2,lip:1});
// The shell tube: off the hoist ledge, over the heads of everyone below, into the crack from its side.
k.trail('shell-way',[[34,93,7.4],[34.6,88.4,8.4],[39.4,84.4,9.6],[47,82.6,10.2],[55,82.6,10.2],[64,81.4,9.7],[71.6,79.6,8.8],[79,76.4,7.6],[86,73.4,6.7]],{half:1.4,shoulder:1.2});
k.shelf('shaft',[54.6,82.6,10.2],{r:3.4,lip:1.4});
// A black hole in the wall over the great wheel, as one sees it from the quay.
k.trail('high-hole',[[47.6,83.6,10.2],[47,87,10]],{half:1.2,shoulder:.9});

// The crack: one body wide, climbing all the way.
k.trail('narrow',[[84,95.6,2.2],[86.4,86,4],[86.4,77,5.8]],{half:1.5,shoulder:1});
k.trail('cleft',[[86.4,77,5.8],[86.2,72.4,6.8]],{half:1.65,shoulder:1.1});
const works=(x,y)=>smooth(y,72,77);
// Shells: where fast water rubs a wall it hollows it in scoops with sharp rims between. On a height field a scoop is a bite out of height.
const shells=(x,y,z,size)=>{const u=x/size,v=y/size,w=z/size*1.25;let a=9,b=9;const i0=Math.floor(u),j0=Math.floor(v),k0=Math.floor(w);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let l=-1;l<=1;l++){const p=i0+i,q=j0+j,r=k0+l,h=n=>form.hash(p*31+n,q*57+r*131,77),d=Math.hypot(p+.15+.7*h(1)-u,q+.15+.7*h(2)-v,r+.15+.7*h(3)-w);if(d<a){b=a;a=d;}else if(d<b)b=d;}return [a,b-a];};
// The levels at which the water stood, longest at the fourth.
const lines=[1.9,3.3,4.9,7,9.1,11.6,14.2];
k.field((z,{nx,ny,X,Y,way,cell,cave})=>{const src=Float64Array.from(z);
  for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const q=j*nx+i,x=X(i),y=Y(j),on=works(x,y)*(1-smooth(cave[q],3,6));if(!on)continue;
    const off=smooth(way[q],.2,1.8),lean=Math.hypot(src[q+1]-src[q-1],src[q+nx]-src[q-nx])/(2*cell);if(!off)continue;let h=src[q];
    // Benches, dead level all round the hall: tread narrow, riser steep.
    const stay=smooth(h,.4,1.2)*(1-smooth(h,15,17))*lerp(1,.5,Math.max(smooth(x,70,76),1-smooth(y,88,94)));
    if(stay){let n=0;while(n<lines.length&&lines[n]<h)n++;const held=smooth(fbm(x*.06+n*9.1,y*.06-n*5.7,2,88),.44,.58);const lo=n?lines[n-1]:0,hi=lines[n]??17,t=(h-lo)/(hi-lo);h=lerp(h,lo+(hi-lo)*(t<.52?t*.16:.083+smooth(t,.52,1)*.917),stay*.9*held);}
    const [a,rim]=shells(x,y,src[q],3.4),steep=smooth(lean,.5,1.6);
    h+=off*steep*((a-.62)*2.3+(1-smooth(rim,0,.22))*.7);
    h+=off*(1-steep)*((a-.6)*.8+(1-smooth(rim,0,.16))*.3);
    z[q]=lerp(z[q],h,off*on);}});
// Stone the water let fall where it ran down the walls once, before it turned.
for(const f of [flowstone({line:[[23,107,2.6],[23.4,111,3]],rise:2.6,lobe:1,seed:3}),flowstone({line:[[57,75.4,2.6],[57.4,79.6,3]],rise:3,lobe:1.1,seed:5}),flowstone({line:[[79,88.4,2.6],[78.4,93.4,2.8]],rise:3,lobe:1.1,seed:8}),flowstone({line:[[62,125.2,2],[62,122.6,2.4]],rise:1.6,lobe:.8,seed:9})])k.field((z,{nx,ny,X,Y,way})=>{for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++)z[q]=f(X(i),Y(j),z[q],{way:way[q]});});
// The sump holds water a knee deep; the ford lies as deep across the lake.
k.pond('sump-pool',{shape:[{line:[[38.6,132,1.7],[45,132.8,2.3],[51.6,132,1.6]]}],level:-.12,depth:.4,shore:1.2});
const fordLine=[[44,121,.6],[43.4,117.4,-.5],[41.6,112,-.56],[39.6,109,-.2],[37.6,106,1.5]];
k.touch((x,y,z)=>{const q=nearest(fordLine,x,y);return q.d<2.2&&q.row[2]<.2?lerp(q.row[2],z,smooth(q.d,1.1,2.2)):z;});
// Beds the climbing water has worn for itself (topview/src/rebirth/act2/05.mjs draws it in them).
const beds=[[[24.8,115.6],[20.4,114.2],[15.2,110.6],[14.6,105.4],[16.6,100.2],[21.4,96.6]],[[60,100.4],[56.6,96],[55.4,92.6],[53.4,88.4],[53.6,84.8]],[[55.4,132.6],[61.6,132.2],[67.6,131.2],[73.4,130]],[[37.8,86],[42,83.6],[48.4,81.4],[54,81.2]],[[67,113.6],[67.8,115.8],[69.6,118.2],[72.2,121],[74,123.6],[75.2,125.6]],[[65.6,100.4],[66.4,96.6],[67,92.6],[67.2,88.6],[67.8,84.4]]].map(l=>curve(l.map(p=>[...p,0]),.6));
k.touch((x,y,z)=>{if(y<76)return z;let d=9;for(const l of beds)d=Math.min(d,nearest(l,x,y).d);return d<1.3?z-.2*(1-smooth(d,.3,1.3)):z;});
// The shut channel feeds the crack: its bed is the deepest of them all.
const crackBed=curve([[91.8,96.8,0],[89.8,94.4,0],[88,92,0],[87.2,88.6,0],[87.2,84,0]],.6);
k.touch((x,y,z)=>{if(y<80||y>100||x<82||x>96)return z;const q=nearest(crackBed,x,y),t=q.m/q.total;return q.d<2.6?lerp(Math.min(z,lerp(1.5,4.1,t)),z,smooth(q.d,.5,2.6)):z;});
k.touch((x,y,z)=>y>129&&x>34&&x<57?Math.max(z,-.5):z);
// South of the shell tube the floor has broken away: from its edge one looks down on the yard.
k.touch((x,y,z)=>{const e=y-(84.9+(fbm(x*.35,3,2,61)-.5)*1.6),on=smooth(x,60,64)*(1-smooth(x,74,76))*smooth(e,0,2.2)*(1-smooth(y,89,93));return z>4?lerp(z,Math.min(z,lerp(4.6,3.4,smooth(y,86,91))),on):z;});
k.touch((x,y,z)=>{const c=1-smooth(Math.abs(y-84.4-(fbm(x*.4,7,2,63)-.5)*.5),.2,.9),on=smooth(x,63.6,65)*(1-smooth(x,71.6,73));return lerp(z,Math.max(z,9.35),c*on);});
const perch=curve([[66.6,83,0],[69.5,82.6,0]],.5);
k.touch((x,y,z)=>{const q=nearest(perch,x,y);return q.d<2?lerp(8.56,z,smooth(q.d,.75,1.75)):z;});
k.pond('perch',{shape:[{line:[[66.7,83,1.4],[69.4,82.7,1.4]]}],level:8.9,depth:.34,shore:.9});
// The first of the springs that turned: a pot beside the way in, and the water leaves it upward.
k.pond('first-pot',{shape:[[25.6,117.4,1.35],[24.8,116.6,.9]],level:1.12,depth:.36,shore:.9});
// The sill of the drowned window stays under one's eyes.
k.touch((x,y,z)=>{const d=Math.hypot((x-90.4)/3.4,(y-126.6)/3.2);return d<1.4?lerp(Math.min(z,7.6),z,smooth(d,.8,1.4)):z;});
// A low rib of rock parts the sump from the quay.
k.ridge([[31,126.6,2.4,.5],[38,127.6,3,.6],[50,127.6,3.1,.7],[60,126,2.6,.6]],{foot:1.7,broken:.8});

// Only what people laid is flagged: the yard before the sluice, the towing side of the quay, the stair out.
k.paint((x,y,q,m)=>{if(!(q.inside||y>70))return m;const n=q.noise*2.4;
  const yard=Math.hypot((x-80.4)/7.2,(y-98.6)/4.4)+n*.35<1,quay=q.core<1.5+n*.6&&Math.abs(y-122.4)<2.6&&x>34&&x<58,stair=x>87&&y>109&&q.core<1.4;
  return yard||quay||stair?'slate-weathered':'cave-sediment';});
k.twin('sluice-gate',['act2-sluice-gate-closed','act2-sluice-gate-open'],[88.4,110.4],{flag:'drained',yaw:45}).prop('wheel-works','cave-waterwheel',[33.4,103.4],{pad:2.2});
k.prop('handle-stump','act2-broken-handle',[81,96.4]).prop('board-a','act2-prop-post',[83,93.4],{yaw:20,state:{flag:'narrow-open',is:false}}).prop('board-b','act2-prop-post',[84.8,93.6],{yaw:-14,state:{flag:'narrow-open',is:false}});
// What was the mouth of the tube, before the lake took the floor away.
k.arch('old-mouth',{line:[[31.6,119.2,5.6,.7],[31.8,120.6,6.8,1.1],[31.6,125.6,6.8,1.2],[31.2,128.4,5.4,1]],floor:1.2,opening:4.6,from:.10,to:.76,walk:false});
// Where the shell tube turns it closes to a man's width.
k.arch('shell-neck',{line:[[73.4,74.8,12.6,1],[74.2,77,12.4,.8],[75.4,80,12.2,.8],[76.4,82.4,12.6,1]],floor:8.1,opening:3.5,from:.2,to:.8,walk:false,cell:.5,rough:.7});
// Shells one can see. The height field is too coarse to hold a scoop two paces wide, so on the walls beside the ways the rock
// itself carries them: rows of hollows with sharp rims, laid over whatever face the ground has there.
const scoops=(id,line,{into,low,high,size=2,deep=.7,lean=.1,step=.34,back=1.4,seed=7})=>{
  const l=curve(line,step),n=l.length,m=Math.ceil((high-low)/step)+1,wide=size,tall=size*.72,rise=3.4;
  const dir=l.map((p,i)=>{const a=l[Math.max(0,i-3)],b=l[Math.min(n-1,i+3)];let dx=-(b[1]-a[1]),dy=b[0]-a[0];const q=(Math.hypot(dx,dy)||1)*(dx*into[0]+dy*into[1]<0?-1:1);return [dx/q,dy/q];});
  // The hill behind stands back from the shell and never shows through it; at the ends it closes over it again.
  k.touch((x,y,h)=>{if(x<l[0][0]-6&&x<l[n-1][0]-6)return h;let d=9,at=0;for(let i=0;i<n;i+=2){const e=Math.hypot(x-l[i][0],y-l[i][1]);if(e<d){d=e;at=i;}}if(d>5)return h;
    const t=(x-l[at][0])*dir[at][0]+(y-l[at][1])*dir[at][1],side=Math.min(at,n-1-at)*step;if(t<.1||side<.01)return h;const cut=low+.5+Math.max(0,t-1.3)*rise;return cut>high?h:lerp(h,Math.min(h,cut),smooth(side,.2,1.6));});
  const e=(f,r,g)=>form.hash(f*13+g,r*29,seed);
  const bite=(s,u)=>{const p=s/wide,q=u/tall;let d=9;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const r=Math.floor(q)+b,f=Math.floor(p-(r&1)*.5)+a;d=Math.min(d,Math.hypot(f+(r&1)*.5+.5+(e(f,r,1)-.5)*.45-p,(r+.5+(e(f,r,2)-.5)*.36-q)*(q>r+.5?1.3:.9)));}return Math.max(0,1-(d/.70)**2);};
  return k.rock(h=>{
    // It ends under the brow the hill has there, wherever that is.
    let tops=l.map((p,i)=>{let g=low+.8;for(let t=.8;t<4.4;t+=.2)g=Math.max(g,h(p[0]+dir[i][0]*t,p[1]+dir[i][1]*t));return Math.min(high,g+.1);});
    for(let q=0;q<10;q++)tops=tops.map((v,i)=>Math.min(v,((tops[i-1]??v)+v+(tops[i+1]??v))/3+.02));
    const z=(i,j)=>low+(tops[i]-low)*j/(m-1),points=[],put=(i,t,zz)=>points.push(...[l[i][0]+dir[i][0]*t,l[i][1]+dir[i][1]*t,zz].map(v=>Math.round(v*100)));
    for(let i=0;i<n;i++){const s=i*step,side=Math.min(i,n-1-i)*step;
      for(let j=0;j<m;j++){const u=z(i,j)-low,hill=1.3+Math.max(0,u-.5)/rise+.35,open=smooth(side,0,1.5+form.noise(u*.7,i>n/2?5:1,seed))*smooth(tops[i]-z(i,j),0,1+.5*form.noise(s*.4,2,seed));
        put(i,lerp(hill,lean*u+(fbm(s*.2,u*.2,2,seed)-.5)*.5+bite(s+form.noise(u*.6,3,seed)*.6,u)*deep,open),z(i,j));}
      put(i,1.65+(tops[i]-low)/rise+back*.5,tops[i]);put(i,1.65+back,low);}
    return [skin(id,[{ring:m+2,count:n,wrap:false,points}],{visualMaterial:'limestone-dry'})];});
};
scoops('shells-shaft',[[41,78.8],[48,78.2],[56,78],[63,78.2],[71,77]],{into:[0,-1],low:9,high:14.6,size:2.3,deep:.85,seed:3});
scoops('shells-ledge',[[20.4,94],[24,91.7],[30.6,91.2]],{into:[-.3,-1],low:6.8,high:11,size:2,seed:11});
scoops('shells-rib',[[33,129.2],[40,129.3],[50,129.3],[57.6,128.4]],{into:[0,-1],low:-.4,high:3.8,size:2,deep:.6,back:.6,seed:41});
scoops('shells-yard',[[73.2,91.8],[77.4,92.2],[81,91.8]],{into:[0,-1],low:1.8,high:6,size:2.2,deep:.8,seed:47});
// The land ends to the south of the drowned tube; the mountain does not.
k.rock(()=>{const points=[];for(let i=0;i<=24;i++){const x=30+i*2.6,y=144.2+(form.noise(i*.7,2,5)-.5)*.8;for(const [d,z] of [[.4,1],[0,8],[-.5+form.noise(i*.9,4,5)*.8,14],[.2,24],[1,24],[1,1]])points.push(...[x,y+d,z].map(v=>Math.round(v*100)));}
  return [skin('south-wall',[{ring:6,count:25,wrap:false,points}],{overhead:true,environmentZone:'cave',visualMaterial:'limestone-dry'})];});
// Lamps people send off in the village below. They are meant to go down with the water.
for(const [i,[x,y,lit]] of [[52.4,83.8],[53.4,84.6,1],[56.4,84.2],[76.6,129],[62.4,130.2],[25,115.2],[91.2,103.6],[71.2,119.4,1],[25.9,118.9]].entries())k.lay(k=>k.prop('sent-'+i,'act2-sent-lamp'+(lit?'':'-out'),[x,y],{yaw:i*70,scale:1.5,pad:false,airborne:true,z:k.ground(x,y)+.03}));
for(const [i,[x,y,lean]] of [[90.4,113.6,-.1],[94.4,110.6,.14],[96,117,.05],[99.6,114,-.12]].entries())k.lay(k=>k.prop('drowned-post-'+i,'act2-prop-post',[x,y],{yaw:i*50,pad:false,airborne:true,z:Math.max(...[[0,0],[.4,0],[-.4,0],[0,.4],[0,-.4]].map(([a,b])=>k.ground(x+a,y+b)))+.04}));
for(const [i,[x,y,lit]] of [[66.9,83.3],[69.2,82.8,1]].entries())k.lay(k=>k.prop('perched-'+i,'act2-sent-lamp'+(lit?'':'-out'),[x,y],{yaw:40+i*110,scale:1.5,pad:false,airborne:true,z:8.92}));
// Posts of the trough that once carried the wheel's water along the ledge to the yard; the trough itself is gone.
for(const [i,[x,y,yaw]] of [[40.6,92.8,10],[46,90.6,24],[51.6,89.4,8],[63.4,90,-30]].entries())k.prop('trough-post-'+i,'act2-prop-post',[x,y],{yaw,pad:.6});
k.prop('trough-end','act2-axle',[43.4,91.4],{yaw:-22});
k.prop('stair-lamp','act2-lantern-post',[94.2,120.8],{pad:.7}).prop('shaft-lamp','act2-lantern-post',[45.6,85.4],{pad:.7}).prop('window-lamp','act2-lantern-post',[77.6,126],{pad:.7}).prop('quay-lamp','act2-lantern-post',[27.4,119.4]).prop('yard-lamp','act2-lantern-post',[78.2,95.4]).prop('ledge-lamp','act2-lantern-post',[28.6,94.4]);
k.hang({on:'works-roof',count:22});
k.scree({density:.5}).cover().cavern({density:.55,of:{schist:22,rock_small:22}}).fungi({density:.4});

k.anchors({start:[22,123],'start-high':[18.4,104,6],sluice:[80.4,98],'narrow-foot':[84.4,94],
  passage:[86.4,75.4,6],exit:'passage','high-hole':[47,86.4,10],shaft:[54.6,83.6,10.2],
  'drowned-window':[86.2,130.2,8.4],'sill-window':[75.4,127,5.6],'trace-axle-hole':[76.4,96.4],
  'trace-old-hoist':[36,94.4],'trace-sent-lamp':[54.2,84],'trace-water-line':[17.4,106]});
// Two sheets of falling water hang between the ways in and the sluice.
k.veil('fall-west',[45.6,103],[45.6,127],{z:[-1.6,24],until:'drained'}).veil('fall-pipe',[76,90.6],[71.3,101.8],{z:[.6,24],until:'drained'});
k.veil('shaft-climb',[53,81.2],[56.2,81.2],{z:[10,24],pull:-46,half:.9,until:'drained'});
// By the great wheel the water climbs: what crosses it is carried up.
k.veil('climbing',[28.4,101.9],[41.6,101.3],{z:[-.6,10.5],pull:-46,half:1.3,until:'drained'});
k.actor('great-wheel',[36.8,104.8],{kind:'waterwheel',level:12,role:'B1',look:[50,104]}).actor('quay-lantern',[56.6,121.6],{kind:'lantern',level:12,role:'A1',look:[40,123]}).actor('quay-shade',[62,117.6],{kind:'shade',level:12,role:'A1',look:[44,122]});
k.actor('pipe-bat',[59.6,90.6],{kind:'bat',level:12,role:'B2',look:[40,95]}).actor('yard-warden',[79.6,101.6],{kind:'warden',level:12,role:'C1',look:[60,116]}).actor('yard-picks',[75.4,103.4],{kind:'picks',level:12,role:'C1',look:[60,118]});
// Under each falling sheet something stands with the water running over it.
k.actor('quay-shade-b',[58.4,119.6],{kind:'shade',level:12,role:'A1',look:[44,122]}).actor('fall-shade',[47.6,121.4],{kind:'shade',level:12,role:'A2',look:[36,123]}).actor('fall-shade-b',[48.4,125],{kind:'shade',level:12,role:'A2',look:[36,123]}).actor('fall-mourner',[69,115.6],{kind:'mourner',level:12,role:'A3',look:[58,121]});
k.actor('ledge-picks',[37.6,95.4],{kind:'picks',level:12,role:'B1',look:[24,99]}).actor('pipe-bat-b',[57.4,92.4],{kind:'bat',level:12,role:'B2',look:[40,95]}).actor('pipe-bat-c',[62.4,91.8],{kind:'bat',level:12,role:'B2',look:[40,95]});
k.actor('yard-warden-b',[77.4,97.6],{kind:'warden',level:12,role:'C1',look:[64,95]}).actor('yard-picks-b',[83,102.6],{kind:'picks',level:12,role:'C1',look:[70,116]}).actor('yard-lantern',[85.6,97.4],{kind:'lantern',level:12,role:'C2',look:[70,112]});
k.rest([102,142,2],{name:'등잔집 마당',size:8});
await k.build();
