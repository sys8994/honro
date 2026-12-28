// 30장 · what the first hard frost has made of the river: sheets one can walk on, plates that drove against the old
// bridge of boats and froze where they stood, and a fall that stopped on its way down. Rows: catalog.mjs.
import {add,clamp,fbm,lerp,mix,Model,noise,range,rng,smooth,TAU,turner,unit} from './lib.mjs';

const V=(x,y,z)=>[x,y,z],r2=v=>Math.round(v*100)/100,PAD='A2_pad';
const black=[.030,.050,.056],glass=[.10,.165,.175],milk=[.42,.50,.53],snow=[.80,.84,.88];
// Outlines are kept convex: what one sees is what carries one.
export const sheets={a:[[-4.6,-1.2],[-3.1,-3.3],[-.2,-3.9],[3.0,-3.4],[4.7,-1.1],[4.3,1.6],[2.2,3.5],[-1.0,3.8],[-3.7,2.4]]};
export const jamPlates=[ // x,z, half, half, yaw, pitch, roll, top
  [-2.6,-1.5,1.7,1.3,.3,.03,-.05,.20],[.5,-1.7,1.6,1.4,-.5,-.06,.04,.34],[2.9,-1.0,1.3,1.5,.9,.05,.08,.22],[-1.6,1.2,1.8,1.3,-.2,.07,.03,.36],[1.4,1.2,1.7,1.4,.5,-.04,-.07,.26],[-3.6,.4,1.0,1.2,.8,-.03,.06,.14],[3.7,1.5,1.0,.9,-.4,.06,-.03,.16]];
export const jamShards=[[-.6,-.25,1.15,.95,.4,1.05,.15],[2.1,-.15,.95,.75,-.7,.95,-.2],[-3.0,-2.3,.8,.7,.9,1.15,.1]]; // x,z, long, tall, yaw, pitch, roll

const kindOf=(x,z,s,white)=>{const u=x*.94+z*.34,v=z*.94-x*.34,drift=smooth(fbm(u*.17+s,v*.62,1,4)+.10*(noise(x*2.6+s,z*2.6,3)-.5)+white,.525,.575),cloud=smooth(fbm(x*.9+s,z*.9,5,3),.48,.62);return [drift,mix(mix(black,glass,smooth(fbm(x*.22,z*.22+s,7,2),.35,.6)),milk,cloud*.55)];};
// One plate: a skin of ice with dark water seen through it, snow blown into drifts, white cracks, a pale broken rim.
function plate(m,q,ring,{y=.05,thick=.24,white=0,cracks=5,cell=.42,s=q()*40,from=[0,0],place=p=>p,turnN=n=>n}={}){
  const rad=a=>{let best=9e9;for(let i=0;i<ring.length;i++){const A=ring[i],B=ring[(i+1)%ring.length],d=[Math.cos(a),Math.sin(a)],e=[B[0]-A[0],B[1]-A[1]],k=d[0]*e[1]-d[1]*e[0];if(Math.abs(k)<1e-9)continue;const t=(A[0]*e[1]-A[1]*e[0])/k,u=(A[0]*d[1]-A[1]*d[0])/k;if(t>0&&u>=-1e-6&&u<=1+1e-6)best=Math.min(best,t);}return best;};
  const size=Math.max(...ring.map(p=>Math.hypot(...p))),R=Math.max(3,Math.round(size/cell)),angles=[],ids=[];
  // Every corner is kept; between two corners the edge has broken a little unevenly.
  {const corner=ring.map(p=>Math.atan2(p[1],p[0])).sort((a,b)=>a-b);corner.forEach((a,i)=>{const b=i+1<corner.length?corner[i+1]:corner[0]+TAU,n=Math.max(1,Math.round((b-a)*size/cell/1.4));for(let k=0;k<n;k++)angles.push([a+(b-a)*k/n,!k]);});}
  const N=angles.length,edge=angles.map(([a,c],i)=>rad(a+1e-6)*(c?1:1-.045*noise(i*1.7+s,2,3)));
  for(let j=0;j<=R;j++)ids.push(range(j?N:1,i=>{const a=angles[i][0],t=j/R,l=edge[i]*t,x=Math.cos(a)*l,z=Math.sin(a)*l,[drift,ice]=kindOf(x+from[0],z+from[1],s,white),rim=smooth(t,.86,1),g=.86+.28*noise((x+from[0])*3+s,(z+from[1])*3,2);
    const c=mix(mix(ice,milk,rim*.8),snow,clamp(drift+rim*.25)).map(v=>v*g),lean=(1-drift)*(1-rim*.7),w=noise(x*.7+s,z*.7,8)*TAU;
    return m.vertex(PAD,place(V(x,y+drift*(.03+.05*noise(x*2,z*2,4))*(1-rim)+.012*noise(x*4,z*4,6),z)),turnN(unit(V(Math.cos(w)*.85*lean,1,Math.sin(w)*.85*lean))),[x,z],c);}));
  for(let i=0;i<N;i++)m.face(PAD,ids[0][0],ids[1][(i+1)%N],ids[1][i]);
  for(let j=1;j<R;j++)for(let i=0;i<N;i++){const k=(i+1)%N;m.face(PAD,ids[j][i],ids[j][k],ids[j+1][k],ids[j+1][i]);}
  const side=range(3,j=>range(N,i=>{const a=angles[i][0],l=edge[i]*(j===1?1.012:j?.95:1),n=turnN(V(Math.cos(a),.1,Math.sin(a)));return m.vertex(PAD,place(V(Math.cos(a)*l,y-thick*j/2,Math.sin(a)*l)),n,[a,j],mix(milk,[.16,.27,.29],j/2).map(v=>v*(.8+.4*noise(i*.8+s,j,4))));}));
  for(let j=0;j<2;j++)for(let i=0;i<N;i++){const k=(i+1)%N;m.face(PAD,side[j][i],side[j][k],side[j+1][k],side[j+1][i]);}
  // Long cracks, and short ones that leave them.
  const line=(x,z,a,l,w)=>{let L=null;for(let d=0;d<l;d+=.35){const wide=w*(1-d/l*.7),b=a+.8*(noise(d*.7+x,z,9)-.5),nx=-Math.sin(b),nz=Math.cos(b),f=Math.hypot(x,z)<rad(Math.atan2(z,x)+1e-6)*.95;if(!f)break;
      const row=[-1,1].map(k=>m.vertex(PAD,place(V(x+nx*wide*k,y+.022,z+nz*wide*k)),turnN(V(0,1,0)),[d,k],[.66,.74,.78]));if(L)m.face(PAD,L[0],L[1],row[1],row[0]);L=row;x+=Math.cos(b)*.35;z+=Math.sin(b)*.35;}};
  for(let i=0;i<cracks;i++){const a=q()*TAU,x=q.in(-.3,.3)*size,z=q.in(-.3,.3)*size;line(x,z,a,size*1.6,.028);line(x,z,a+Math.PI+q.in(-.3,.3),size*1.6,.024);if(q()<.7)line(x+Math.cos(a)*.7,z+Math.sin(a)*.7,a+q.sign()*.9,size*.6,.014);}
}
// Ice cut to any outline. inside(x,z) > 0 where there is ice. Snow lies on it in drifts with an edge; the rest is dark glass.
// Every triangle of a loose grid is cut along the outline and then along the edge of the drift, so both stay sharp.
function pan(m,inside,[x0,z0,x1,z1],{cell=.5,y=0,thick=.24,snowy=.5,s=1,lines=[],pale=0,place=p=>p,turnN=n=>n,wind=.35}={}){
  const cw=Math.cos(wind),sw=Math.sin(wind),drift=(x,z)=>{const u=x*cw+z*sw,v=z*cw-x*sw;return fbm(u*.13+s*3.7,v*.44+s,3,4)+.30*(noise(x*1.1+s,z*1.1,6)-.5)+.12*(noise(x*3.1,z*3.1+s,3)-.5)-(1-snowy);};
  const nx=Math.ceil((x1-x0)/cell),nz=Math.ceil((z1-z0)/cell),P=(i,j)=>{const x=x0+i*cell+(j%2?cell*.5:0)+(noise(i*3.1+s,j*2.3,5)-.5)*cell*.45,z=z0+j*cell+(noise(i*1.7,j*3.9+s,8)-.5)*cell*.45;return {x,z,e:inside(x,z),d:drift(x,z)};};
  const G=range(nz+2,j=>range(nx+2,i=>P(i-1,j))),mid=(a,b,k)=>{const t=a[k]/(a[k]-b[k]);const o={x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),e:lerp(a.e,b.e,t),d:lerp(a.d,b.d,t)};o[k]=0;return o;};
  const cut=(poly,k,sign)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];if(a[k]*sign>=0)out.push(a);if(a[k]*b[k]<0)out.push(mid(a,b,k));}return out;};
  const ids=new Map(),vertex=(p,snowing)=>{const key=`${snowing}/${p.x.toFixed(3)}/${p.z.toFixed(3)}`;if(ids.has(key))return ids.get(key);
    const {x,z}=p,rim=1-smooth(p.e,.0,.30),g=.88+.24*noise(x*2.7+s,z*2.7,2);let c,n,h=0;
    if(snowing){const lift=smooth(p.d,0,.16);h=.012+.05*lift*(1-rim);c=mix([.62,.68,.74],snow,smooth(p.d,.0,.07)).map(v=>v*(.92+.12*noise(x*1.3,z*4.2+s,4)));n=V((noise(x*1.9+s,z*1.1,3)-.5)*.34,1,(noise(x*1.1,z*2.6+s,7)-.5)*.42);}
    else{const deep=smooth(fbm(x*.16+s,z*.16,7,3),.36,.62),cloud=smooth(noise(x*.55+s,z*.55,9)*.7+noise(x*1.9,z*1.9+s,2)*.3,.56,.74);c=mix(mix(mix(mix(black,glass,deep),milk,cloud*.42),[.52,.62,.66],pale),milk,rim*.75).map(v=>v*g);n=V(0,1,0);}
    const id=m.vertex(PAD,place(V(x,y+h,z)),turnN(unit(n)),[x,z],c);ids.set(key,id);return id;};
  const rimOf=(a,b)=>{const l=Math.hypot(b.x-a.x,b.z-a.z);if(l<.02)return;const n=V((a.z-b.z)/l,.1,(b.x-a.x)/l),row=j=>[a,b].map(p=>m.vertex(PAD,place(V(p.x+(j===1?-n[0]*-.02:0),y+(j?0:.012)-thick*j/2,p.z)),turnN(n),[p.x+p.z,j],mix(milk,[.13,.25,.28],j/2).map(v=>v*(.75+.5*noise(p.x*2.3+j,p.z*2.3,4)))));
    const r=[0,1,2].map(row);for(let j=0;j<2;j++){m.face(PAD,r[j][0],r[j][1],r[j+1][1],r[j+1][0]);}};
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const a=G[j][i],b=G[j][i+1],c=G[j+1][i],d=G[j+1][i+1];
    for(const t of j%2?[[a,c,d],[a,d,b]]:[[a,c,b],[b,c,d]]){let poly=cut(t,'e',1);if(poly.length<3)continue;
      for(let q=0;q<poly.length;q++){const u=poly[q],v=poly[(q+1)%poly.length];if(u.e===0&&v.e===0)rimOf(u,v);}
      for(const [sign,snowing] of [[1,1],[-1,0]]){const f=cut(poly,'d',sign);for(let q=2;q<f.length;q++){const A=vertex(f[0],snowing),B=vertex(f[q-1],snowing),C=vertex(f[q],snowing);if(A!==B&&B!==C&&A!==C)m.face(PAD,A,B,C);}}}}
  // Cracks that wander: [x,z,heading,length,half width,branches].
  const q=rng(Math.round(s*97)+5),run=(x,z,a,l,w,kids)=>{let L=null;const h=q()*30;for(let d=0;d<l;d+=.4){const b=a+1.5*(fbm(d*.16+h,h,3,2)-.5)+.5*(noise(d*1.3+h,2,3)-.5);if(inside(x,z)<.03)break;const k=w*(.55+.9*noise(d*.6,h,2))*(1-.7*d/l),X=-Math.sin(b),Z=Math.cos(b),row=[-1,1].map(o=>m.vertex(PAD,place(V(x+X*k*o,y+.068,z+Z*k*o)),turnN(V(0,1,0)),[d,o],[.70,.78,.82]));
      if(L)m.face(PAD,L[0],L[1],row[1],row[0]);L=row;if(kids&&q()<kids*.4/l)run(x,z,b+q.sign()*q.in(.5,1.1),l*q.in(.15,.35),w*.6,0);x+=Math.cos(b)*.4;z+=Math.sin(b)*.4;}};
  for(const l of lines)run(...l);
}
// What is seen carries: the outline as convex pieces, strip by strip.
const turnOf=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
const hull2=pts=>{pts=[...pts].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const half=l=>{const h=[];for(const p of l){while(h.length>1&&turnOf(h.at(-2),h.at(-1),p)<=.015)h.pop();h.push(p);}h.pop();return h;};return [...half(pts),...half(pts.reverse())];};
const pieces=(inside,[x0,z0,x1,z1],strip,y0,y1)=>{const out=[],g=.2;for(let a=x0;a<x1-.05;a+=strip){const nx=Math.round(strip/g),nz=Math.ceil((z1-z0)/g),on=range(nz+1,j=>range(nx+1,i=>inside(a+i*g,z0+j*g)>.03));
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)if(on[j][i]){const stack=[[i,j]],pts=[];on[j][i]=false;while(stack.length){const [u,v]=stack.pop();pts.push([r2(a+u*g),r2(z0+v*g)]);for(const [p,r] of [[1,0],[-1,0],[0,1],[0,-1]])if(on[v+r]?.[u+p]){on[v+r][u+p]=false;stack.push([u+p,v+r]);}}
      const h=pts.length>5?hull2(pts):[];if(h.length>2)out.push([y0,y1].map(y=>h.map(([x,z])=>[x,y,z])));}}return out;};
const ragged=(seed,a,b,n,{at=[0,0],deep=.36,yaw=0}={})=>{const q=rng(seed),rows=range(n,i=>[(i+q.in(-.36,.36))/n*TAU,1-deep*q()**1.4]).sort((u,v)=>u[0]-v[0]),c=Math.cos(yaw),s=Math.sin(yaw);
  return (x,z)=>{x-=at[0];z-=at[1];[x,z]=[(x*c+z*s)/a,(z*c-x*s)/b];const t=(Math.atan2(z,x)+TAU)%TAU;let i=rows.findIndex(r=>r[0]>t);if(i<0)i=n;const A=rows[(i+n-1)%n],B=rows[i%n],u0=i?A[0]:A[0]-TAU,u1=i<n?B[0]:B[0]+TAU,k=clamp((t-u0)/(u1-u0));
    // Straight from corner to corner, then crumbled a little.
    const w=u1-u0,r=A[1]*B[1]*Math.sin(w)/(A[1]*Math.sin(k*w)+B[1]*Math.sin((1-k)*w));return (r-Math.hypot(x,z))*Math.min(a,b)+.10*(noise(x*a*1.7+seed,z*b*1.7,3)-.5);};};
// The still water behind the sand: one sheet frozen to its banks, and a lead that has opened in it from the river side.
export const fieldBox=[-16.4,-8,16.4,8];
const leadLine=[[-17,-1.4,1.9],[-12.5,-.2,1.25],[-9,1.9,.55],[-5.4,2.3,.85],[-1.6,.9,.42],[2.4,1.5,.62],[5.6,3.2,.26],[8,3.6,.0]],toLead=(x,z)=>{let best=9;for(let i=1;i<leadLine.length;i++){const [a,b]=[leadLine[i-1],leadLine[i]],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));best=Math.min(best,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)-lerp(a[2],b[2],t));}return best;};
export const fieldIn=(x,z)=>Math.min((1-(Math.abs(x/16.2)**3.2+Math.abs(z/7.8)**2.8)**.36)*7.5+1.1*(fbm(x*.33+3,z*.33,3,5)-.5),toLead(x+.5*(noise(z*.9,x*.4,3)-.5),z+.7*(noise(x*.8,z*.5,4)-.5)),Math.hypot(x+2.2,(z+1.7)*1.15)-.42);
const field=()=>{const m=new Model(),q=rng(3143);pan(m,fieldIn,fieldBox,{cell:.62,thick:.30,snowy:.47,s:4.7,y:.03,lines:[[8,3.6,.35,9,.045,2],[-10,-3.6,.25,16,.05,4],[-6,3.4,.5,9,.04,2],[3,1,-1.2,8,.035,2],[12,-4,2.4,10,.035,2]]});
  // Where the two sides of the lead have ground together the edge stands up.
  for(const [x,z,l,w,yaw,lean] of [[-7.6,.6,1.1,.6,.5,.34],[-6.2,1.0,.7,.5,.1,.5],[-3.4,.1,.9,.5,-.5,.28],[.6,2.6,1.2,.6,.2,-.34],[1.9,2.7,.7,.45,.6,-.5],[4.4,3.9,.8,.5,.5,-.3]]){const t=turner(yaw,lean,.06);pan(m,ragged(q()*999|0,l,w,6,{deep:.3}),[-l,-w,l,w],{cell:.42,thick:.2,snowy:.35,s:q()*20,place:p=>add(V(x,.10,z),t(p)),turnN:t});}
  return {body:m};};
export const fieldHulls=()=>pieces(fieldIn,fieldBox,2,-.2,.05);
// Floes: one large, and a drift of small ones that travel together.
export const floeBox=[-5.4,-3.8,5.4,3.8],floeIn=ragged(711,5.3,3.6,13,{deep:.42});
const small4=[ragged(723,2.3,1.6,9,{at:[-2.1,-.5],yaw:.4,deep:.4}),ragged(727,1.3,.9,7,{at:[1.2,-1.6],yaw:-.6}),ragged(731,1.1,.75,7,{at:[1.7,.7],yaw:.9}),ragged(733,.7,.5,6,{at:[-.2,1.9],yaw:.2}),ragged(735,.5,.36,5,{at:[3.4,-.5]}),ragged(737,.42,.3,5,{at:[-3.5,1.9],yaw:1}),ragged(739,.34,.26,5,{at:[.25,.3]})];
export const brashBox=[-4.6,-2.8,4.2,2.8],brashIn=(x,z)=>Math.max(...small4.map(f=>f(x,z)));
const floe=()=>{const m=new Model();pan(m,floeIn,floeBox,{cell:.5,y:.03,thick:.30,pale:.7,snowy:.5,s:2.3,lines:[[-1,.4,.2,7,.04,3],[-1,.4,3.4,6,.035,2],[1.5,.6,1.7,4,.03,0]]});return {body:m};};
const brash=()=>{const m=new Model();pan(m,brashIn,brashBox,{cell:.34,y:.03,thick:.26,pale:.3,snowy:.56,s:7.1,lines:[[-2,-.4,.7,3,.03,1]]});return {body:m};};
export const floeHulls=()=>pieces(floeIn,floeBox,1.8,-.2,.05),brashHulls=()=>pieces(brashIn,brashBox,1.4,-.18,.05);
// The jam. The river pushed from +x: every slab has ridden up on the one before it, steeper the nearer the boats.
export const heapSlabs=[ // x, z, half, half, yaw, lean, roll, top, thick
  [2.6,-1.3,2.3,1.5,.12,.07,.03,.10,.34],[2.9,1.6,1.9,1.3,-.2,.10,-.04,.12,.28],[-.2,.5,2.1,1.5,-.08,.19,.05,.36,.46],[-.5,-2.0,1.5,1.0,.35,.26,-.06,.34,.24],[-2.2,-.8,1.5,1.2,-.3,.40,.08,.58,.40],[-2.0,1.9,1.4,.9,.22,.33,-.10,.42,.22],[-3.7,.6,1.1,1.3,.05,.72,.05,.62,.34],[-3.6,-2.0,.8,.7,.6,.55,.1,.40,.2],[.9,-2.9,.7,.5,-.6,.2,.2,.14,.18]];
// Broken straight across: four or five corners, none of them alike.
const slabIn=(i,a,b)=>{const q=rng(811+i*7),n=4+i%2,c=range(n,k=>{const t=(k+q.in(-.30,.30))/n*TAU+q.in(-.1,.1);const w=Math.max(Math.abs(Math.cos(t)),Math.abs(Math.sin(t)));return [Math.cos(t)/w*a*q.in(.72,1),Math.sin(t)/w*b*q.in(.72,1)];});
  return (x,z)=>Math.min(...c.map((A,k)=>{const B=c[(k+1)%n],ex=B[0]-A[0],ez=B[1]-A[1],l=Math.hypot(ex,ez);return (ex*(z-A[1])-ez*(x-A[0]))/l;}))+.05*(noise(x*2.3+i,z*2.3,3)-.5);},slabTurn=(yaw,lean,roll)=>{const t=turner(yaw,roll,-lean);return t;};
const heap=()=>{const m=new Model(),q=rng(3151);heapSlabs.forEach(([x,z,a,b,yaw,lean,roll,top,thick],i)=>{const t=slabTurn(yaw,lean,roll);pan(m,slabIn(i,a,b),[-a,-b,a,b],{cell:.52,thick,snowy:lean>.35?.26:.42,s:i*3.3+1,pale:.25,place:p=>add(V(x,top,z),t(p)),turnN:t,lines:i<5?[[0,0,q()*6,a*1.4,.03,0]]:[]});});
  // Rubble ground small between them.
  for(let i=0;i<13;i++){const t=turner(q()*TAU,q.in(-.6,.6),q.in(-.6,.6)),x=q.in(-4.2,2.2),z=q.in(-2.8,2.8),a=q.in(.2,.5),b=a*q.in(.5,.9);pan(m,ragged(900+i,a,b,5,{deep:.25}),[-a,-b,a,b],{cell:.4,thick:q.in(.12,.26),snowy:.4,s:i*2.1,place:p=>add(V(x,.12+.10*(2-x)/2,z),t(p)),turnN:t});}
  return {body:m};};
export const heapHulls=()=>heapSlabs.flatMap(([x,z,a,b,yaw,lean,roll,top,thick],i)=>{const t=slabTurn(yaw,lean,roll),pts=[];for(let k=0;k<14;k++){const f=slabIn(i,a,b),w=k/14*TAU;let r=.1;while(r<3&&f(Math.cos(w)*r,Math.sin(w)*r)>.02)r+=.06;pts.push([Math.cos(w)*(r-.06),Math.sin(w)*(r-.06)]);}return [hullOf(hull2(pts),-thick,.01,p=>add(V(x,top,z),t(p)))];});
const one=(id,o)=>()=>{const m=new Model(),q=rng(3100+id.charCodeAt(0));plate(m,q,sheets[id],o);return {body:m};};
const oval=(a,b,q)=>range(7,i=>{const t=i/7*TAU,k=.86+.16*q();return [Math.cos(t)*a*k,Math.sin(t)*b*k];});
export const jamRings=(()=>{const q=rng(3121);return jamPlates.map(([,,a,b])=>oval(a,b,q));})();
const jam=()=>{const m=new Model(),q=rng(3123);
  jamPlates.forEach(([x,z,,,yaw,pitch,roll,top],i)=>{const t=turner(yaw,pitch,roll);plate(m,q,jamRings[i],{y:0,thick:.30,white:(i%3-1)*.10,cracks:2,cell:.5,place:p=>add(V(x,top,z),t(p)),turnN:t});});
  // Those that were pushed up on edge.
  for(const [x,z,l,h,yaw,pitch,roll] of jamShards){const t=turner(yaw,pitch,roll);plate(m,q,oval(l,h,q),{y:.1,thick:.20,white:-.2,cracks:1,cell:.45,place:p=>add(V(x,.50,z),t(p)),turnN:t});}
  for(let i=0;i<9;i++){const t=turner(q()*TAU,q.in(-.5,.5),q.in(-.5,.5)),a=q()*TAU,r=q.in(1.2,4);plate(m,q,oval(q.in(.22,.45),q.in(.2,.35),q),{y:0,thick:.16,white:-.1,cracks:0,cell:.3,place:p=>add(V(Math.cos(a)*r,.36,Math.sin(a)*r*.6),t(p)),turnN:t});}
  return {body:m};};

// 빙폭. Curtains of ice one over another, each hung from its own lip; blue where they are thick. Front is +z.
export const fall={half:2.7,tall:8.6,deep:1.5};
const frozen=()=>{const m=new Model(),q=rng(3131),{half:W,tall:H}=fall;
  const curtain=(x0,x1,y0,y1,z,bulge,seed,blue)=>{const nu=Math.round((x1-x0)/.17),nv=Math.round((y1-y0)/.42),flute=range(nu+1,i=>.5*noise(i*.55+seed,1,1)+.5*noise(i*1.3+seed,3,2)),foot=range(nu+1,i=>y0+(y1-y0)*.34*noise(i*.42+seed,5,3)*(y0>.4?1:0));
    const P=(i,j)=>{const u=i/nu,v=j/nv,y=lerp(y1,foot[i],v),arch=Math.sqrt(Math.max(0,1-(u*2-1)**2*.92));return V(lerp(x0,x1,u)+(noise(y*.7+seed,i,4)-.5)*.06,y,z+arch*bulge*(.35+.65*smooth(v,0,.35))+flute[i]*.44*smooth(v,.03,.2)*(y0>.4?1-.45*v:1)+.10*Math.sin(y*2.3+seed+i*.3)*v);};
    const ids=range(nv+1,j=>range(nu+1,i=>{const p=P(i,j),e=(a,b)=>P(clamp(a,0,nu),clamp(b,0,nv)),a=e(i+1,j),b=e(i-1,j),c=e(i,j-1),d=e(i,j+1),n=unit([ (a[1]-b[1])*(c[2]-d[2])-(a[2]-b[2])*(c[1]-d[1]),(a[2]-b[2])*(c[0]-d[0])-(a[0]-b[0])*(c[2]-d[2]),(a[0]-b[0])*(c[1]-d[1])-(a[1]-b[1])*(c[0]-d[0])]);
      const k=flute[i],t=mix(blue,[.80,.88,.93],smooth(k+.25*noise(p[0]*3,p[1]*1.2,seed),.35,.95)).map(v=>v*(.8+.35*noise(p[0]*5,p[1]*.8,seed+3)));return m.vertex(PAD,p,n,[p[0],p[1]],t);}));
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)m.face(PAD,ids[j][i],ids[j+1][i],ids[j+1][i+1],ids[j][i+1]);
    // Icicles from the torn hem.
    if(y0>.4)for(let i=1;i<nu;i+=1+(q()*2|0)){const p=P(i,nv),l=q.in(.35,1.3)*(1-.5*q()),r=q.in(.05,.12),ring=range(6,a=>m.vertex(PAD,V(p[0]+Math.cos(a/5*TAU)*r,p[1]+.12,p[2]-.05+Math.sin(a/5*TAU)*r),V(Math.cos(a/5*TAU),0,Math.sin(a/5*TAU)),[a,0],[.62,.74,.80])),tip=m.vertex(PAD,V(p[0],p[1]-l,p[2]-.05),V(0,-.6,.8),[0,1],[.80,.88,.92]);for(let a=0;a<5;a++)m.face(PAD,ring[a+1],ring[a],tip);}};
  const deep=[.13,.27,.33],mid=[.20,.36,.42];
  curtain(-2.3,2.0,4.6,H,-.62,.5,1,mid);curtain(-2.7,-.5,1.9,6.1,-.35,.62,2,deep);curtain(-.9,1.5,0,5.4,-.30,.82,3,deep);curtain(1.0,2.75,2.3,7.0,-.42,.5,4,mid);curtain(-2.2,-.8,0,2.9,-.15,.55,5,mid);curtain(1.1,2.4,0,3.1,-.12,.55,6,deep);
  // What dripped, heaped up at the foot.
  for(const [x,z,r,h,s] of [[-1.3,.55,1.05,.75,1],[.5,.8,1.35,1.0,2],[1.9,.5,.9,.6,3],[-.4,1.35,.8,.4,4]]){const N=14,R=5,ids=range(R+1,j=>range(N,i=>{const a=i/N*TAU,t=j/R,k=r*t*(.85+.3*noise(Math.cos(a)+s,Math.sin(a),4)),y=h*(1-t*t)*(.8+.4*noise(Math.cos(a)*2+s,t*2,2));return m.vertex(PAD,V(x+Math.cos(a)*k,y-.02,z+Math.sin(a)*k),unit(V(Math.cos(a)*t,.75,Math.sin(a)*t)),[a,t],mix([.70,.80,.85],mid,smooth(t,.4,1)*.8));}));
    for(let j=0;j<R;j++)for(let i=0;i<N;i++){const k=(i+1)%N;m.face(PAD,ids[j][i],ids[j][k],ids[j+1][k],ids[j+1][i]);}}
  return {body:m};};

const small={rays:12,reach:.5,ratios:[.42,.14],errors:[.03,.09]};
export default {'ice-field':{make:field,bake:small},'ice-sheet':{make:one('a',{}),bake:small},'ice-floe':{make:floe,bake:small},'ice-brash':{make:brash,bake:small},'ice-heap':{make:heap,bake:small},'ice-jam':{make:jam,bake:small},'ice-fall':{make:frozen,bake:small}};
export const hullOf=(ring,y0,y1,place=p=>p)=>[y0,y1].map(y=>ring.map(([x,z])=>place(V(x*.985,y,z*.985)).map(r2)));
export const jamHulls=()=>[...jamPlates.map(([x,z,,,yaw,pitch,roll,top],i)=>hullOf(jamRings[i],-.30,.01,p=>add(V(x,top,z),turner(yaw,pitch,roll)(p)))),...jamShards.map(([x,z,l,h,yaw,pitch,roll])=>hullOf(range(6,i=>[Math.cos(i/6*TAU)*l*.86,Math.sin(i/6*TAU)*h*.86]),-.10,.10,p=>add(V(x,.50,z),turner(yaw,pitch,roll)(p))))];
