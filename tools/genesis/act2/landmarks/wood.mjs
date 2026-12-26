// The timbered pieces of act 2: bell cradle and lifting frame, shaft hoist, and
// the cliff hall of Jamunsa. Straight geometry with shared tiles.
import * as P from './parts.mjs';
import {noise,step} from './field.mjs';
import {writeGLB} from './glb.mjs';
const {Model,add,sub,mul,unit,len,lerp,clamp,TAU,rng,beam,log,rope,iron,hoop,block,tones,sweep,round,square,shadeAll}=P;
const V=(x,y,z)=>[x,y,z];
const parts=(m,o=[0,0,0])=>[...m.parts].filter(([,p])=>p.index.length).map(([n,p])=>[n,{...p,position:p.position.map((v,i)=>v-o[i%3])}]);
const pin=(m,at,axis,r=.05,l=.05)=>iron(m,[add(at,axis,-.02),add(at,axis,l)],r,{sides:6,tone:[.22,.19,.17]});
const lash=(m,at,axis,r,n,{q,thick=.045,tone}={})=>{ // turns of rope round a joint
  const [x,y,z]=P.frame(axis),row=Array.from({length:n*10+1},(_,i)=>{const a=i/10*TAU;return add(add(add(at,x,Math.cos(a)*r),z,Math.sin(a)*r),y,(i/10-n/2)*thick*1.8);});
  sweep(m,'A2_rope',row,{ring:round(5),size:()=>thick,uv:(u,l)=>[u,l/(thick*7)],tint:()=>tone??[.44,.39,.31]});};
const flat=(at,r,n,phase=0)=>Array.from({length:n},(_,i)=>{const a=phase+i/n*TAU;return [at[0]+Math.cos(a)*r,at[1],at[2]+Math.sin(a)*r];});

// ---- act2-bell-seat --------------------------------------------------------
// Eight granite blocks in a ring, a step cut in each for the lip at y 1.15, one
// block missing toward +z: the gap a wedge was driven into.
export async function buildSeat(out){
  const q=rng(31),m=new Model(),wedge=new Model(),n=9,lip=1.15;
  for(let i=0;i<n;i++){
    const a=Math.PI/2+i/n*TAU;if(i===0)continue;const c=Math.cos(a),s=Math.sin(a),yaw=Math.PI/2-a,w=2.95+q.in(-.12,.08),o={q,yaw,moss:.8,damp:1,cell:.5,edge:.13,rough:.07,tone:[.40,.385,.345]};
    // sole, then the outer cheek standing past the lip
    block(m,[c*4.05,lip/2-.5+q.in(-.03,.0),s*4.05],[w,lip+1.0,2.05],{...o,skip:[3]});
    const h=q.in(.75,1.15);block(m,[c*4.72,lip+h/2-.08,s*4.72],[w*.97+q.in(-.15,.05),h,.86],{...o,skip:[3]});
  }
  for(const s of [-1,1])block(m,[s*1.72,.06,4.55],[.62,.9,1.7],{q,yaw:s*.18,moss:.7,damp:1,cell:.4,edge:.12,tone:[.38,.365,.33]}); // kerbs of the gap
  // The wedge: oak, iron shod, driven in from the front.
  const oak=(x,w)=>beam(wedge,[x,.62,6.6],[x,.80,3.25],w,1.0,{q,tone:'old',taper:.62,hewn:.02});for(const x of [-.42,0,.42])oak(x,.43);
  for(const [z,h] of [[6.2,1.04],[4.9,.92]])P.iron(wedge,[[-.68,.66-h/2,z],[-.68,.66+h/2,z],[.68,.66+h/2,z],[.68,.66-h/2,z],[-.68,.66-h/2,z]],.05,{ring:square(.1),size:()=>[.035,.09],tone:[.20,.17,.15]});
  shadeAll([m],{reach:1.6,ground:0,floor:.34,lift:.16,against:[wedge]});shadeAll([wedge],{reach:1.2,ground:0,floor:.34,against:[m]});
  const t=await P.tiles(['stone','wood','iron']);
  return writeGLB(out,{nodes:[{name:'seat',parts:parts(m)},{name:'wedge',parts:parts(wedge)}],...t});
}

// ---- act2-bell-frame -------------------------------------------------------
export const frameAt={axle:[0,14.55,0],hook:11.55};
export async function buildFrame(out){
  const q=rng(57),old=new Model(),young=new Model(),axle=new Model(),drum=new Model(),ropes=new Model(),Y=frameAt.axle[1];
  const feet=[];for(const sx of [-1,1])for(const sz of [-1,1])feet.push([sx*7.1,sz*5.1,sx,sz]);
  for(const [x,z,sx,sz] of feet){ // sockets of the first builders, gone to moss
    const o={q,moss:1.15,damp:1,cell:.55,edge:.24,rough:.16,tone:[.33,.325,.285]};
    block(old,[x,.10,z],[3.3,1.9,3.1],{...o,yaw:q.in(-.18,.18),skip:[3]});const lean=q.in(-.1,.1);
    for(const [a,b,w,d] of [[1.05,0,.8,2.3],[-1.05,0,.8,2.3],[0,1.0,1.35,.7],[0,-1.0,1.35,.7]])block(old,[x+a,1.45+q.in(-.12,.12),z+b],[w,q.in(1.0,1.5),d],{...o,edge:.18,yaw:lean,cell:.45,skip:[3]});
    // a stump of the first leg beside the new one
    log(old,[x-sx*.46,.9,z+sz*.42],[x-sx*.42,2.35+q.in(0,.5),z+sz*.36],.27,.23,{q,tone:[.105,.098,.070],sides:9});
  }
  // The young frame: four squared legs a side leaning to a head, tied and braced.
  const head=[];
  for(const sx of [-1,1]){
    const X=sx*7.1,top=sz=>[sx*5.55,Y-.55,sz*.82];
    for(const sz of [-1,1]){const foot=[X,1.0,sz*5.1],tip=top(sz);beam(young,foot,tip,.74,.70,{q,tone:'new',up:[sx,.2,0],taper:.86,bow:-.004});
      const at=t=>add(foot,sub(tip,foot),t);for(const t of [.13,.52,.9])P.iron(young,ringOf(at(t),unit(sub(tip,foot)),[sx,.2,0],.42-.05*t,.40-.05*t),.05,{ring:square(.1),size:()=>[.03,.10],tone:[.21,.18,.155]});
      wedgeIn(young,[X,1.75,sz*5.1],sx,sz,q);}
    const y1=5.2,y2=9.6,z=(y)=>lerp(5.1,.82,(y-1)/(Y-1.55)),x=y=>lerp(7.1,5.55,(y-1)/(Y-1.55))*sx;
    for(const [y,w] of [[y1,.46],[y2,.42]]){beam(young,[x(y)-sx*.46,y,-z(y)-.75],[x(y)-sx*.46,y,z(y)+.75],w*.75,w,{q,tone:'new'});for(const s of [-1,1])pin(young,[x(y)-sx*.62,y,s*z(y)],[-sx,0,0],.07,.10);}
    for(const s of [-1,1])beam(young,[x(y1)+sx*.02,y1,s*.2],[x(y2)+sx*.02,y2,s*z(y2)*.86],.30,.34,{q,tone:'new',up:[sx,0,0]});
    // Head block carrying the axle in an iron shoe.
    beam(young,[sx*5.5,Y-.58,-1.55],[sx*5.5,Y-.58,1.55],.86,.62,{q,tone:'new'});
    for(const s of [-1,1])beam(young,[sx*5.5,Y-.32,s*.78],[sx*5.5,Y+.62,s*.60],.62,.42,{q,tone:'new',up:[0,0,1]});
    P.iron(young,Array.from({length:9},(_,i)=>{const a=Math.PI+i/8*Math.PI;return [sx*5.5,Y+Math.sin(a)*.44,Math.cos(a)*.44];}),.05,{ring:square(.1),size:()=>[.38,.05],up:[1,0,0],tone:[.19,.165,.15]});
    head.push(sx);
  }
  // Two long ties between the sides, below the drum.
  for(const s of [-1,1]){beam(young,[-6.6,Y-1.32,s*1.18],[6.6,Y-1.32,s*1.18],.50,.60,{q,tone:'new',bow:.004});for(const sx of [-1,1])lash(young,[sx*5.72,Y-1.32,s*1.18],[1,0,0],.44,4,{q,thick:.06});}
  for(const sx of [-1,1])for(const s of [-1,1])beam(young,[sx*6.12,Y-4.6,s*1.8],[sx*3.3,Y-1.5,s*1.2],.32,.34,{q,tone:'new'});
  // Axle, drum with two windings, and the great hauling wheel outside the frame.
  log(axle,[-6.35,Y,0],[7.7,Y,0],.36,.34,{q,tone:'new',sides:14,bend:.001});for(const x of [-6.3,-5.05,5.05,6.3])hoop(axle,[x,Y,0],[1,0,0],.385,.16,.06,{sides:14,tone:[.22,.19,.165]});
  const W=7.35,R=2.65,k=16;for(const dx of [-.20,.20])for(let i=0;i<k;i++){const a=i/k*TAU,b=(i+1)/k*TAU,p=t=>[W+dx,Y+Math.sin(t)*R,Math.cos(t)*R];beam(axle,p(a-.02),p(b+.02),.11,.30,{q,tone:'worn',up:[0,Math.sin((a+b)/2),Math.cos((a+b)/2)],parts:1,hewn:.02});}
  for(let i=0;i<8;i++){const a=i/8*TAU;beam(axle,[W,Y+Math.sin(a)*.25,Math.cos(a)*.25],[W,Y+Math.sin(a)*R,Math.cos(a)*R],.19,.20,{q,tone:'old',up:[1,0,0],parts:2});}
  for(let i=0;i<k;i++){const a=(i+.5)/k*TAU;log(axle,[W-.42,Y+Math.sin(a)*(R-.02),Math.cos(a)*(R-.02)],[W+.42,Y+Math.sin(a)*(R-.02),Math.cos(a)*(R-.02)],.055,.055,{q,tone:'worn',sides:6,parts:1});}
  const D=.92;for(let i=0;i<14;i++){const a=i/14*TAU;beam(drum,[-3.3,Y+Math.sin(a)*(D-.09),Math.cos(a)*(D-.09)],[3.3,Y+Math.sin(a)*(D-.09),Math.cos(a)*(D-.09)],.42,.17,{q,tone:'old',up:[0,Math.sin(a),Math.cos(a)],hewn:.015,parts:3});}
  for(const x of [-3.35,0,3.35]){const row=Array.from({length:21},(_,i)=>[x,Y+Math.sin(i/20*TAU)*.80,Math.cos(i/20*TAU)*.80]);sweep(drum,'A2_wood',row,{up:[1,0,0],ring:square(.08),soft:false,size:()=>[.46,.10],uv:(u,l)=>[u*1.6,l/1.5],tint:(t,j)=>tones.new.map(v=>v*(.75+.4*noise(t*24,j,x)))});hoop(drum,[x,Y,0],[1,0,0],1.27,.20,.06,{sides:20,tone:[.20,.17,.15]});}
  const winds=[-1.75,1.75],rr=.115;for(const x of winds){const turns=8,row=Array.from({length:turns*14+1},(_,i)=>{const a=i/14*TAU;return [x-(turns*.5-i/14)*rr*2.02,Y-Math.sin(a+Math.PI/2)*(D+rr),-Math.cos(a+Math.PI/2)*(D+rr)];});sweep(drum,'A2_rope',row,{ring:round(6),size:()=>rr,uv:(u,l)=>[u,l/(rr*7)],tint:t=>[.54,.48,.385].map(v=>v*(.8+.3*noise(t*40,x,1)))});}
  // Falls down both sides of the drum to an iron yoke through the bell's loop.
  const hook=frameAt.hook;for(const x of winds)for(const s of [-1,1])rope(ropes,[[x+s*.5,Y,s*(D+rr)],[x*.93+s*.42,lerp(Y,hook,.5),s*(D*.62)],[x*.80+s*.10,hook+.42,s*.16]],rr,{q,step:.6});
  iron(ropes,[[-1.95,hook+.30,0],[-1.2,hook+.36,0],[0,hook+.30,0],[1.2,hook+.36,0],[1.95,hook+.30,0]],.17,{ring:square(.18),size:t=>[.13,.17+.12*Math.sin(t*Math.PI)],tone:[.235,.205,.18]});
  for(const x of [-1.42,1.42])lash(ropes,[x,hook+.34,0],[1,0,0],.24,3,{q,thick:.07,tone:[.46,.41,.33]});
  const link=Array.from({length:15},(_,i)=>{const a=i/14*TAU;return [0,hook-.32+Math.cos(a)*.72,Math.sin(a)*.42];});iron(ropes,link,.095,{sides:8,caps:false,tone:[.235,.205,.18]});
  shadeAll([old],{lift:.16,reach:1.6,ground:0,floor:.32,against:[young]});shadeAll([young],{reach:1.4,floor:.36,against:[old,drum],rays:16});shadeAll([axle,drum],{reach:1.0,floor:.36,against:[young],rays:16});shadeAll([ropes],{reach:.5,floor:.45,rays:12});
  const t=await P.tiles(['stone','wood','iron','rope']),at=frameAt.axle;
  return writeGLB(out,{nodes:[{name:'sockets',parts:parts(old)},{name:'frame',parts:parts(young)},{name:'axle',at,parts:parts(axle,at)},{name:'drum',at,parts:parts(drum,at)},{name:'ropes',at,parts:parts(ropes,at)}],...t});
}
const ringOf=(at,d,up,w,h)=>{const y=unit(sub(up,mul(d,P.dot(up,d)))),x=P.cross(y,d);return [[1,-1],[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>add(add(at,x,a*w),y,b*h));};
const wedgeIn=(m,[x,y,z],sx,sz,q)=>{for(const [a,b,c] of [[.52,0,1],[-.52,0,1],[0,.50,0],[0,-.50,0]])beam(m,[x+a,y-.9,z+b],[x+a*1.05,y+q.in(.25,.5),z+b*1.05],c?.46:.18,c?.16:.42,{q,tone:'worn',taper:1.35,parts:1,up:[0,0,1]});};

// ---- act2-hoist ------------------------------------------------------------
// Stands over a 3.6 m shaft. Floor at y 0; the platform hangs level with it.
export const hoistAt={axle:[0,4.35,0]};
export async function buildHoist(out){
  const q=rng(83),m=new Model(),axle=new Model(),line=new Model(),deck=new Model(),Y=hoistAt.axle[1],H=2.35;
  for(const sx of [-1,1]){
    beam(m,[sx*H,.02,-2.9],[sx*H,.02,2.9],.46,.42,{q,tone:'old'});
    for(const sz of [-1,1]){beam(m,[sx*H,.2,sz*2.2],[sx*H,Y-.32,sz*.52],.36,.36,{q,tone:'old',up:[sx,0,0]});
      block(m,[sx*H,-.12,sz*2.75],[1.0,.62,.9],{q,yaw:q.in(-.1,.1),moss:.5,damp:.6,cell:.3,edge:.06,rough:.05,skip:[3]});}
    beam(m,[sx*H-sx*.0,2.15,-1.65],[sx*H,2.15,1.65],.24,.28,{q,tone:'old'});for(const s of [-1,1])pin(m,[sx*(H+.13),2.15,s*1.36],[sx,0,0],.055,.08);
    // The seat: a bearing block with an iron shoe, plain to see when the axle is out.
    beam(m,[sx*H,Y-.40,-.95],[sx*H,Y-.40,.95],.50,.40,{q,tone:'worn'});
    for(const s of [-1,1])beam(m,[sx*H,Y-.22,s*.42],[sx*H,Y+.30,s*.36],.44,.24,{q,tone:'worn',up:[0,0,1],parts:1});
    iron(m,Array.from({length:9},(_,i)=>{const a=Math.PI+i/8*Math.PI;return [sx*H,Y+Math.sin(a)*.235,Math.cos(a)*.235];}),.03,{ring:square(.1),size:()=>[.25,.03],up:[1,0,0],tone:[.27,.235,.205]});
    for(const s of [-1,1])iron(m,[[sx*H,Y-.62,s*.62],[sx*H,Y-.18,s*.62]],.05,{ring:square(.1),size:()=>[.27,.03],up:[0,0,1],tone:[.19,.165,.15]});
  }
  for(const s of [-1,1])beam(m,[-H-.4,.10,s*2.32],[H+.4,.10,s*2.32],.40,.36,{q,tone:'old'});
  for(const s of [-1,1])beam(m,[-H,Y-1.0,s*.80],[H,Y-1.0,s*.80],.22,.26,{q,tone:'old'});
  // Axle: drum, two ratchet cheeks, crank bars on both ends.
  log(axle,[-3.05,Y,0],[3.05,Y,0],.18,.175,{q,tone:'new',sides:10,bend:.001});for(const x of [-H,H])hoop(axle,[x,Y,0],[1,0,0],.20,.40,.05,{sides:12,tone:[.30,.26,.23]});
  log(axle,[-1.05,Y,0],[1.05,Y,0],.36,.36,{q,tone:'worn',sides:12,bend:0});for(const x of [-1.12,1.12]){const row=Array.from({length:17},(_,i)=>[x,Y+Math.sin(i/16*TAU)*.33,Math.cos(i/16*TAU)*.33]);sweep(axle,'A2_wood',row,{up:[1,0,0],ring:square(.08),soft:false,size:()=>[.24,.06],uv:(u,l)=>[u,l/1.5],tint:()=>tones.old});hoop(axle,[x,Y,0],[1,0,0],.58,.12,.04,{sides:16});}
  for(const sx of [-1,1])for(let i=0;i<4;i++){const a=i/4*TAU+(sx>0?0:.4);log(axle,[sx*2.86,Y,0],[sx*2.86,Y+Math.sin(a)*1.08,Math.cos(a)*1.08],.05,.042,{q,tone:'worn',sides:7,parts:1});}
  const r=.07;{const turns=9,row=Array.from({length:turns*12+1},(_,i)=>{const a=i/12*TAU;return [-.62+i/12*r*2.05,Y-Math.sin(a+Math.PI/2)*(.36+r),-Math.cos(a+Math.PI/2)*(.36+r)];});sweep(axle,'A2_rope',row,{ring:round(5),size:()=>r,uv:(u,l)=>[u,l/(r*7)],tint:t=>[.54,.48,.385].map(v=>v*(.8+.3*noise(t*30,2,1)))});}
  // One metre of rope, scaled to whatever length hangs; then the sling and deck.
  const ring=2.05;rope(line,[[0,0,.0],[0,-.5,0],[0,-1,0]],r,{q,step:.5});
  for(const [x,z] of [[-1.3,-1.3],[1.3,-1.3],[-1.3,1.3],[1.3,1.3]])rope(deck,[[x,.05,z],[x*.5,lerp(.05,ring,.52),z*.5],[0,ring,0]],.05,{q,step:.9,sides:6});
  iron(deck,Array.from({length:11},(_,i)=>{const a=i/10*TAU;return [Math.sin(a)*.17,ring+.14+Math.cos(a)*.2,0];}),.045,{sides:6,caps:false});
  for(const z of [-1.15,0,1.15])beam(deck,[-1.62,-.30,z],[1.62,-.30,z],.26,.26,{q,tone:'old'});
  for(let i=0;i<9;i++){const x=-1.5+i*.375;beam(deck,[x,-.085,-1.62+q.in(-.06,.06)],[x,-.085,1.62+q.in(-.06,.06)],.355,.17,{q,tone:i%4===1?'worn':'old',up:[0,1,0],parts:2,hewn:.02});}
  for(const [x,z] of [[-1.3,-1.3],[1.3,-1.3],[-1.3,1.3],[1.3,1.3]])iron(deck,[[x,-.42,z],[x,.06,z]],.06,{ring:square(.1),size:()=>[.09,.09]});
  shadeAll([m],{reach:1.0,floor:.36,against:[axle],ground:-.2});shadeAll([axle],{reach:.6,floor:.4,against:[m]});shadeAll([deck],{reach:.7,floor:.36});
  const t=await P.tiles(['stone','wood','iron','rope']),at=hoistAt.axle;
  return writeGLB(out,{nodes:[{name:'frame',parts:parts(m)},{name:'axle',at,parts:parts(axle,at)},{name:'rope',at:[0,Y-.42,0],scale:[1,Y-.42-ring-.33,1],parts:parts(line),extras:{unit:1}},{name:'platform',parts:parts(deck),extras:{ring:ring+.32}}],...t});
}

// ---- act2-jamunsa ----------------------------------------------------------
// Three bays by two on stilts. x -6..6, z -4 (rock) .. 4 (air), floor at y 3.6.
// The room is the back half; the front half is an open floor with a low rail.
export const hallAt={floor:3.6,columns:[-5.4,-1.85,1.85,5.4],lines:[-3.6,.4,3.4],eave:6.45,ridge:9.35};
const roofY=(x,z)=>{const s=Math.abs(z+.1)/5.05,e=Math.abs(x)/7.2;return hallAt.ridge-2.75*(1.32*s-.32*s*s)+.26*e**3*(.35+.65*s)-.10*Math.cos(clamp(x/7.2,-1,1)*Math.PI/2)*(1-s*.5)+(noise(x*.45,s*2,z>0?3:8)-.5)*.10;};
// Pigment that outlived the rain: only where the noise says, never whole.
const trace=(m,{red=[.30,.115,.075],green=[.115,.185,.150],amount=.55,split}={})=>{for(const [name,p] of m.parts)if(name==='A2_wood')for(let i=0;i<p.position.length;i+=3){
  const x=p.position[i],y=p.position[i+1],z=p.position[i+2],under=p.normal[i+1]<-.2?.25:0,k=amount*step(noise(x*1.1,y*2.3,z*1.1)*.7+noise(x*4,y*4,z*4)*.3+under,.46,.66),c=split(x,y,z)?red:green;for(let j=0;j<3;j++)p.color[i+j]=lerp(p.color[i+j],c[j],k);}return m;};
const stick=(m,a,b,w,h,tone,up)=>sweep(m,'A2_wood',[a,b],{up,ring:square(.1),soft:false,size:()=>[w/2,h/2],uv:(u,l)=>[u*.12+a[0],l/1.5+a[1]],tint:t=>tone.map(v=>v*(.85+.3*noise(a[0]*7,t*3,b[1]*5)))});
const quad=(m,mat,p,n,tone,scale=1/2.4)=>{const at=[[0,0],[1,0],[1,1],[0,1]].map((_,i)=>{const c=p[i],flatU=Math.abs(n[0])>.5?c[2]:c[0];return m.vertex(mat,c,n,[flatU*scale,(Math.abs(n[1])>.5?c[2]:-c[1])*scale],tone.map(v=>v*(.8+.35*noise(c[0]*1.3,c[1]*1.3,c[2]*1.3))));});m.face(mat,...at);};
const panel=(m,mat,[x0,y0],[x1,y1],z,tone,{side=1,axis='z',cells=[3,3]}={})=>{ // a plane of wall, cut fine enough to stain
  const [a,b]=cells;for(let i=0;i<a;i++)for(let j=0;j<b;j++){const u=[i/a,(i+1)/a].map(t=>lerp(x0,x1,t)),v=[j/b,(j+1)/b].map(t=>lerp(y0,y1,t)),P0=(s,t)=>axis==='z'?[s,t,z]:[z,t,s],n=axis==='z'?[0,0,side]:[side,0,0],c=[P0(u[0],v[0]),P0(u[1],v[0]),P0(u[1],v[1]),P0(u[0],v[1])];quad(m,mat,(axis==='z')===(side>0)?c:c.toReversed(),n,tone);}};
export async function buildHall(out){
  const q=rng(109),m=new Model(),bars=new Model(),paint=new Model(),skin=new Model(),roof=new Model(),stones=new Model(),F=hallAt.floor,E=hallAt.eave,C=hallAt.columns,L=hallAt.lines;
  // Legs: whatever trunk reached. The back row stands in the rock.
  for(const z of L)for(const x of C){const back=z<-3,foot=back?1.6:-2.4;log(m,[x+q.in(-.12,.12),foot,z+q.in(-.08,.08)],[x,F-.62,z],back?.2:.30,back?.2:.25,{q,tone:'damp',sides:10,bend:.018,parts:5});
    if(!back)block(stones,[x,-.12,z],[.95,.55,.95],{q,yaw:q.in(0,3),moss:.9,damp:1,cell:.6,edge:.12,rough:.10,skip:[3]});}
  for(const z of L.slice(1)){beam(m,[-6.1,1.75,z+.02],[6.1,1.75,z+.02],.20,.26,{q,tone:'damp'});for(const [a,b] of [[0,1],[3,2]])beam(m,[C[a],.35,z-.16],[C[b],F-.85,z-.16],.13,.20,{q,tone:'damp'});}
  for(const x of C)beam(m,[x,1.45,-3.9],[x,1.45,3.7],.18,.24,{q,tone:'damp'});
  // Floor: bearers run into the rock, joists, wide boards.
  for(const x of C)beam(m,[x,F-.45,-4.7],[x,F-.45,4.15],.32,.36,{q,tone:'damp'});for(let z=-3.8;z<=4.05;z+=1.12)beam(m,[-6.15,F-.21,z],[6.15,F-.21,z],.20,.18,{q,tone:'old'});
  for(let i=0;i<26;i++){const z=-3.86+i*.312;if(z<.4&&z>-3.4&&i%1)continue;beam(m,[-6.05+q.in(-.05,.05),F-.055,z],[6.05+q.in(-.05,.05),F-.055,z],.30,.11,{q,tone:z>.4?'grey':'worn',parts:3,hewn:.015,bevel:.06});}
  beam(m,[-6.2,F-.16,4.08],[6.2,F-.16,4.08],.14,.36,{q,tone:'old'});for(const s of [-1,1])beam(m,[s*6.14,F-.16,-3.95],[s*6.14,F-.16,4.1],.14,.36,{q,tone:'old'});
  // Posts and the plain frame over them.
  const Y=E-.35;for(const z of L)for(const x of C)log(m,[x,F-.05,z],[x,Y,z],.205,.18,{q,tone:'old',sides:12,bend:.004,parts:4});
  for(const z of L){beam(paint,[-6.35,Y-.10,z],[6.35,Y-.10,z],.20,.34,{q,tone:'old',parts:16});log(paint,[-7.0,Y+.26,z],[7.0,Y+.26,z],.17,.17,{q,tone:'old',sides:10,bend:0,parts:14});}
  for(const x of C){beam(paint,[x,Y+.02,-3.9],[x,Y+.02,3.95],.30,.40,{q,tone:'old',parts:16});beam(m,[x,Y+.2,-.1],[x,hallAt.ridge-.62,-.1],.22,.24,{q,tone:'old'});}
  for(const s of [-1,1])for(const z of [-2.0,1.85])log(m,[-7.0,roofY(0,z)-.40,z],[7.0,roofY(0,z)-.40,z],.14,.14,{q,tone:'old',sides:8,parts:4});log(m,[-7.05,hallAt.ridge-.52,-.1],[7.05,hallAt.ridge-.52,-.1],.16,.16,{q,tone:'old',sides:8});
  trace(paint,{split:(x,y)=>y<Y-.04,amount:.88,red:[.40,.135,.085],green:[.150,.255,.200]});
  // Rafters, their ends still a little red.
  const raft=new Model();for(let i=0;i<29;i++){const x=-6.9+i*13.8/28+q.in(-.03,.03);for(const s of i%2?[1]:[1,-1]){const a=[1.6,3.4,4.92].map(z=>[x,roofY(x,s*z-.1)-.235,s*z-.1]);sweep(raft,'A2_wood',a,{ring:round(6),size:t=>lerp(.085,.07,t),uv:(u,l)=>[u*.4+x,l/1.5+x],tint:t=>tones.old.map(v=>v*(.7+.3*t)),caps:{name:'A2_wood',cell:[x,.4,.04,.01],tint:[.21,.105,.075]}});}}
  // Walls: earth between timbers, dark boards below, and paper doors in the front.
  const earth=[.40,.345,.265],paper=[.62,.555,.43],W=L[1],sill=F+.12,head=F+2.18;
  for(const [a,b] of [[0,1],[1,2],[2,3]]){const x0=C[a]+.17,x1=C[b]-.17,mid=(x0+x1)/2;
    beam(m,[x0,sill,W],[x1,sill,W],.20,.18,{q,tone:'worn'});beam(m,[x0,head+.09,W],[x1,head+.09,W],.18,.18,{q,tone:'old'});panel(skin,'RB_rock_dressed',[x0,head+.18],[x1,Y-.24],W+.02,earth,{cells:[5,1]});
    for(const s of [-1,1]){ // two leaves; the middle pair stands open
      const open=a===1,w=(x1-x0)/2,leaf=new Model(),grille=new Model(),pw=w-.02,top=head-sill-.1;
      for(const x of [.05,pw-.05])stick(leaf,[x,0,0],[x,top,0],.09,.07,tones.old,[0,0,1]);for(const y of [.05,.55,top-.05])stick(leaf,[0,y,0],[pw,y,0],.09,.07,tones.old,[0,0,1]);
      panel(leaf,'A2_wood',[.05,.05],[pw-.05,.55],-.005,tones.old,{cells:[2,1]});panel(leaf,'RB_rock_dressed',[.05,.55],[pw-.05,top-.05],-.02,paper,{cells:[3,3]});panel(leaf,'RB_rock_dressed',[.05,.05],[pw-.05,top-.05],-.03,paper,{cells:[2,2],side:-1});
      const n=Math.round((pw-.1)/.155);for(let i=1;i<n;i++)stick(grille,[.05+(pw-.1)*i/n,.55,0],[.05+(pw-.1)*i/n,top-.05,0],.022,.035,tones.old,[0,0,1]);
      for(const c of [.72,1.24,top-.24])for(const d of [-.07,0,.07])stick(grille,[.05,c+d,.004],[pw-.05,c+d,.004],.022,.032,tones.old,[0,0,1]);
      // hung on the outer jamb
      const yaw=open?(s<0?-1.95:1.35):q.in(-.015,.015);
      const flip=s<0?1:-1,turnY=(p,k)=>{const x=p[0]*flip,c=Math.cos(yaw),n=Math.sin(yaw);return [c*x+n*p[2],p[1],c*p[2]-n*x];},at=[s<0?x0:x1,sill+.09,W+(open?.06:.02)];
      for(const [part,to] of [[leaf,m],[grille,bars]]){if(flip<0)for(const p of part.parts.values())for(let i=0;i<p.index.length;i+=3)[p.index[i+1],p.index[i+2]]=[p.index[i+2],p.index[i+1]];to.add(part,p=>add(at,turnY(p)),n=>turnY(n));}
    }}
  for(const s of [-1,1]){const x=s*5.4;beam(m,[x,F+1.15,L[0]],[x,F+1.15,W],.16,.18,{q,tone:'old'});log(m,[x,F,-1.6],[x,Y-.2,-1.6],.11,.11,{q,tone:'old',sides:8,parts:2});
    for(let i=0;i<13;i++)beam(m,[x+s*.02,F+.02,L[0]+.3+i*.29],[x+s*.02,F+1.08,L[0]+.3+i*.29],.05,.275,{q,tone:'old',parts:1,up:[0,0,1],hewn:.01});
    for(const f of [-1,1])panel(skin,'RB_rock_dressed',[L[0],F+1.2],[W,Y-.2],x+f*.05,earth,{axis:'x',side:f,cells:[6,3]});}
  for(let i=0;i<30;i++){const x=-5.35+i*.369;beam(m,[x,F,L[0]],[x,Y-.2,L[0]],.35,.06,{q,tone:'soot',parts:1,up:[0,0,1],hewn:.01});}
  // Low altar board at the back of the empty room, and a blank name board.
  beam(m,[-1.7,F+.86,-3.0],[1.7,F+.86,-3.0],.80,.09,{q,tone:'worn'});for(const s of [-1,1])beam(m,[s*1.45,F,-3.0],[s*1.45,F+.82,-3.0],.60,.10,{q,tone:'old',up:[1,0,0]});
  beam(m,[-.92,Y-.36,3.68],[.92,Y-.36,3.68],.07,.66,{q,tone:'soot',up:[0,1,.28],parts:3,hewn:.01});for(const y of [-.36,.36])stick(m,[-1.0,Y-.36+y,3.73+y*.28],[1.0,Y-.36+y,3.73+y*.28],.08,.09,tones.old,[0,1,.28]);
  // Rail of the open floor; the left end is left open for whoever climbs up.
  const rail=(a,b)=>{const l=len(sub(b,a)),n=Math.max(1,Math.round(l/1.15));for(let i=0;i<=n;i++){const p=add(a,sub(b,a),i/n);beam(m,p,add(p,[0,.80,0]),.09,.09,{q,tone:'grey',parts:1});}
    log(m,add(a,[0,.84,0]),add(b,[0,.84,0]),.055,.055,{q,tone:'grey',sides:7});stick(m,add(a,[0,.50,0]),add(b,[0,.50,0]),.05,.08,tones.grey,[0,1,0]);const u=unit(sub(b,a));stick(m,add(a,[0,.17,0]),add(b,[0,.17,0]),.035,.24,tones.old,[0,1,0]);};
  rail([-5.95,F,3.93],[5.95,F,3.93]);rail([5.95,F,3.9],[5.95,F,.75]);rail([-5.95,F,3.9],[-5.95,F,2.6]);
  // Roof: boards beneath, a bed of dark clay, and rows of round tiles.
  const X=7.2,N=24,K=7,grid=(mat,low,tone,side,uv)=>{for(const s of [1,-1]){const id=[];for(let i=0;i<=N;i++)for(let k=0;k<=K;k++){const x=lerp(-X,X,i/N),z=-.1+s*5.05*k/K,e=.03,n=unit([-(roofY(x+e,z)-roofY(x-e,z))/(2*e),1,-(roofY(x,z+e)-roofY(x,z-e))/(2*e)]);id.push(roof.vertex(mat,[x,roofY(x,z)-low,z],mul(n,side),uv(x,k/K*5.6),tone.map(v=>v*(.75+.5*noise(x*1.2,k*.8,s+5)))));}
    for(let i=0;i<N;i++)for(let k=0;k<K;k++){const a=i*(K+1)+k,b=a+K+1,c=[a,b,b+1,a+1];roof.face(mat,...((s>0)===(side>0)?c.toReversed():c).map(v=>id[v]));}}};
  grid('A2_tile',.06,[.075,.074,.070],1,(x,l)=>[x*.9,l/.95]);grid('A2_wood',.17,tones.soot,-1,(x,l)=>[l/1.5,x/1.5]);
  const half=[[1,-.15],[.80,.62],[0,1],[-.80,.62],[-1,-.15]],rows=37;
  for(const s of [1,-1])for(let r=0;r<rows;r++){const x=lerp(-X+.12,X-.12,r/(rows-1))+q.in(-.02,.02),slip=q()<.12?q.in(.06,.22):0,short=s>0&&r>27&&r<31?q.in(.72,.86):1,v=q.in(.72,1.25),n=5;
    sweep(roof,'A2_tile',Array.from({length:n},(_,i)=>{const z=-.1+s*(5.12*short*i/(n-1)+.05+slip*(i/(n-1)));return [x+(noise(r,i*.7,s)-.5)*.05,roofY(x,z)+.015+(noise(r*.7,i,s+4)-.5)*.03,z];}),{up:[0,1,0],ring:half,soft:true,size:()=>[.098,.105],uv:(u,l)=>[u*.5+r*.37,l/.95+r*.21],tint:(t,j)=>[.150*v,.150*v,.146*v].map((c,i)=>lerp(c,[.120,.125,.070][i],step(noise(x*.8,t*3,s*3),.58,.74)*.6)),caps:{name:'A2_tile',cell:[.5,.5,.04,.04],tint:[.10,.098,.094]}});}
  // Ridge, gable rakes, and the boards that keep the wind off.
  const top=Array.from({length:13},(_,i)=>{const x=lerp(-X-.02,X+.02,i/12);return [x,roofY(x,-.1)+.20,-.1];});sweep(roof,'A2_tile',top,{up:[0,1,0],ring:square(.12),soft:false,size:()=>[.15,.24],uv:(u,l)=>[l/1.3,u*3.2],tint:(t,j)=>[.12,.12,.115].map(v=>v*(.8+.4*noise(t*14,j,2))),caps:{name:'A2_tile',cell:[.5,.5,.1,.1],tint:[.11,.108,.10]}});
  sweep(roof,'A2_tile',top.map(p=>[p[0],p[1]+.26,p[2]]),{up:[0,1,0],ring:half,soft:true,size:()=>[.14,.13],uv:(u,l)=>[u*.6,l/.95],tint:t=>[.15,.15,.145].map(v=>v*(.75+.5*noise(t*20,3,2))),caps:{name:'A2_tile',cell:[.5,.5,.1,.1],tint:[.11,.108,.10]}});
  for(const sx of [-1,1]){const x=sx*7.12;for(const s of [1,-1]){const a=Array.from({length:6},(_,i)=>{const z=-.1+s*5.1*i/5;return [x,roofY(x,z)-.20,z];});sweep(m,'A2_wood',a,{up:[0,1,0],ring:square(.1),soft:false,size:t=>[.045,.20],uv:(u,l)=>[u,l/1.5],tint:t=>tones.old.map(v=>v*(.75+.4*noise(t*9,x,s))),caps:{name:'A2_wood',cell:[.5,.5,.1,.02],tint:tones.damp}});}
    for(let i=0;i<19;i++){const z=-2.9+i*.311,yb=E+.18+.12*Math.abs(z)*.2+q.in(-.05,.05)+(q()<.12?q.in(.3,.7):0);beam(m,[x-sx*.09,yb,z],[x-sx*.09,roofY(x,z)-.22,z],.045,.295,{q,tone:'old',up:[0,0,1],parts:1,hewn:.012});}}
  shadeAll([m,paint,skin],{reach:2.2,floor:.30,against:[roof,raft],rays:18});shadeAll([bars],{reach:1.4,floor:.34,against:[m,roof],rays:12});shadeAll([raft],{reach:1.2,floor:.34,against:[roof,m],rays:12});shadeAll([roof],{reach:.7,floor:.42,rays:12});shadeAll([stones],{lift:.12,reach:1.2,floor:.35,ground:-.1,against:[m]});
  const t=await P.tiles(['stone','wood','tile']);
  return writeGLB(out,{nodes:[{name:'legs',parts:parts(stones)},{name:'hall',parts:parts(m.add(paint).add(raft).add(skin).add(bars))},{name:'roof',parts:parts(roof)}],...t});
}
// ---- act2-jamunsa-stair ------------------------------------------------------
// Rises 3.6 m toward -z over 4.8 m. Foot of the first tread at the origin.
export const stairAt={rise:3.6,run:4.8,steps:12,width:1.7};
export async function buildStair(out){
  const q=rng(131),m=new Model(),{rise,run,steps,width}=stairAt,base=new Model();
  for(const s of [-1,1]){beam(m,[s*width/2,-.25,.25],[s*width/2,rise-.05,-run-.05],.13,.40,{q,tone:'damp',parts:6});for(const t of [.12,.52,.94]){const y=rise*t,z=-run*t;if(s>0){beam(m,[s*(width/2+.02),y-.1,z],[s*(width/2+.02),y+1.0,z],.10,.10,{q,tone:'grey',parts:1});}}for(const t of [.45,.92])log(m,[s*width/2*1.02,-1.6,-run*t],[s*width/2,rise*t-.2,-run*t],.13,.11,{q,tone:'damp',sides:8});}
  log(m,[width/2+.02,rise*.05+1.0,-run*.05],[width/2+.02,rise+1.0,-run],.05,.05,{q,tone:'grey',sides:7});
  for(let i=0;i<steps;i++){const t=(i+.5)/steps;beam(m,[-width/2-.05,rise*(i+1)/steps-.05,-run*t],[width/2+.05,rise*(i+1)/steps-.05,-run*t],.40,.10,{q,tone:i%3?'old':'worn',parts:2,hewn:.02});}
  block(base,[0,-.06,.42],[2.2,.42,.95],{q,moss:.8,damp:1,cell:.4,edge:.08,skip:[3]});
  shadeAll([m,base],{reach:1.1,floor:.34,ground:-.1});const t=await P.tiles(['stone','wood']);
  return writeGLB(out,{nodes:[{name:'stair',parts:parts(m.add(base))}],...t});
}
if(import.meta.url===`file://${process.argv[1]}`){const [,,,which,out]=process.argv;await {seat:buildSeat,frame:buildFrame,hoist:buildHoist,hall:buildHall,stair:buildStair}[which](out);}
