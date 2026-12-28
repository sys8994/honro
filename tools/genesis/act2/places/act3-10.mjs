// 30장 · what the first hard frost has made of the river: sheets one can walk on, plates that drove against the old
// bridge of boats and froze where they stood, and a fall that stopped on its way down. Rows: catalog.mjs.
import {add,clamp,fbm,lerp,mix,Model,noise,range,rng,smooth,TAU,turner,unit} from './lib.mjs';

const V=(x,y,z)=>[x,y,z],r2=v=>Math.round(v*100)/100,PAD='A2_pad';
const black=[.030,.050,.056],glass=[.10,.165,.175],milk=[.42,.50,.53],snow=[.80,.84,.88];
// Outlines are kept convex: what one sees is what carries one.
export const sheets={a:[[-4.6,-1.2],[-3.1,-3.3],[-.2,-3.9],[3.0,-3.4],[4.7,-1.1],[4.3,1.6],[2.2,3.5],[-1.0,3.8],[-3.7,2.4]],b:[[-3.4,-1.6],[-1.2,-2.7],[1.9,-2.4],[3.4,-.6],[2.8,1.7],[.4,2.6],[-2.5,1.9]]};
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
// The still water behind the sand froze in one night and cracked as it settled: plates that still fit each other.
const clip=(poly,nx,nz,d)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=a[0]*nx+a[1]*nz-d,db=b[0]*nx+b[1]*nz-d;if(da<=0)out.push(a);if(da*db<0){const t=da/(da-db);out.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)]);}}return out;};
export const fieldPlates=(()=>{const q=rng(3141),shore=range(18,i=>{const a=i/18*TAU,k=.93+.09*q();return [Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.8*14.4*k,Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.9*5.9*k];});
  const seeds=[];for(let t=0;t<900&&seeds.length<19;t++){const p=[q.in(-14,14),q.in(-6,6)];if((p[0]/14.6)**2+(p[1]/6.2)**2<1&&seeds.every(o=>Math.hypot(o[0]-p[0],(o[1]-p[1])*1.2)>3.5))seeds.push(p);}
  return seeds.map((p,i)=>{let poly=shore;const w=.05+.09*q();for(const o of seeds){if(o===p)continue;const d=[o[0]-p[0],o[1]-p[1]],l=Math.hypot(...d),nx=d[0]/l,nz=d[1]/l;poly=clip(poly,nx,nz,(p[0]+o[0])/2*nx+(p[1]+o[1])/2*nz-w);}
    poly=poly.filter((v,j)=>{const o=poly[(j+1)%poly.length];return Math.hypot(v[0]-o[0],v[1]-o[1])>.35;});const c=[0,1].map(k=>poly.reduce((n,v)=>n+v[k],0)/poly.length);
    return {at:c,top:.03+.05*q(),ring:poly.map(v=>[v[0]-c[0],v[1]-c[1]]),lean:[q.in(-.012,.012),q.in(-.012,.012)],i};}).filter(p=>p.ring.length>2);})();
const field=()=>{const m=new Model(),q=rng(3143);for(const {at,top,ring,lean,i} of fieldPlates){const t=turner(0,...lean);plate(m,q,ring,{y:0,thick:.22,s:4.7,from:at,white:-.03,cracks:2,cell:.72,place:p=>add(V(at[0],top,at[1]),t(p)),turnN:t});void i;}return {body:m};};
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
export default {'ice-field':{make:field,bake:small},'ice-sheet':{make:one('a',{}),bake:small},'ice-sheet-b':{make:one('b',{white:.06,cracks:4}),bake:small},'ice-jam':{make:jam,bake:small},'ice-fall':{make:frozen,bake:small}};
export const hullOf=(ring,y0,y1,place=p=>p)=>[y0,y1].map(y=>ring.map(([x,z])=>place(V(x*.985,y,z*.985)).map(r2)));
export const fieldHulls=()=>fieldPlates.map(({at,top,ring})=>hullOf(ring,-.18,top+.01,p=>add(V(at[0],0,at[1]),p)));
export const jamHulls=()=>[...jamPlates.map(([x,z,,,yaw,pitch,roll,top],i)=>hullOf(jamRings[i],-.30,.01,p=>add(V(x,top,z),turner(yaw,pitch,roll)(p)))),...jamShards.map(([x,z,l,h,yaw,pitch,roll])=>hullOf(range(6,i=>[Math.cos(i/6*TAU)*l*.86,Math.sin(i/6*TAU)*h*.86]),-.10,.10,p=>add(V(x,.50,z),turner(yaw,pitch,roll)(p))))];
