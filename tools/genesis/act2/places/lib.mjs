// Workshop of the act 2 places: worked stone, timber, slate, rope, iron, cloth.
// Metres, Y up, foot at the origin. A prop is a set of named parts, each one a
// Model; material names (A2_*) are given their pictures in rebirth/act2/places.mjs.
import {writeFileSync} from 'node:fs';
import {add,bakeAO,clamp,cross,curve,dot,fbm,frame,len,lerp,mix,mul,Model,noise,Rays,rng,round,smooth,square,sub,sweep,TAU,turn,unit} from '../../../rebirth/map-m1/hero/kit.mjs';
import {dress,granite,rock} from '../../../rebirth/map-m1/hero/stones.mjs';
import {MeshoptSimplifier,reduce} from '../../../rebirth/map-m1/hero/timber.mjs';
export * from '../../../rebirth/map-m1/hero/kit.mjs';
export {dress,granite,rock,reduce,MeshoptSimplifier};

export const tone=(v,w=1)=>[v*w,v,v/w];
export const turner=(yaw=0,pitch=0,roll=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);return ([x,y,z])=>{[x,y]=[cr*x-sr*y,sr*x+cr*y];[y,z]=[cp*y-sp*z,sp*y+cp*z];return [c*x+s*z,y,c*z-s*x];};};
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
export {range};

// ---------------------------------------------------------------- stone
// Colours over the stone picture (mean .30 linear). `moss` 0..1 grows on what faces up.
export const stoneTint=(q,{moss=.2,dark=1,warm=0,wet=0,damp=null}={})=>{
  const w=q.in(.95,1.06)+warm,v=q.in(.78,1.10)*dark,s=q()*40;
  return (p,n)=>{
    const g=noise(p[0]*2.3+s,p[1]*2.3,p[2]*2.3),f=noise(p[0]*9+s,p[1]*9,p[2]*9),k=v*(.86+.28*g);
    let c=[k*w,k,k/w*.98];
    const m=moss*smooth(n[1]+(f-.5)*.9+(g-.5)*.7,.42,.98);
    c=mix(c,[k*.50,k*.66,k*.26],m);
    if(damp!==null)c=mix(c,c.map((x,i)=>x*[.50,.54,.50][i]),smooth(damp+(g-.5)*.5-p[1],-.12,.30)*.8);
    return wet?c.map(x=>x*(1-wet*.4)):c;
  };
};
// Field stone: broken along a few planes.
export function boulder(m,seed,at,half,{yaw=null,pitch=0,roll=0,moss=.3,dark=1,warm=0,level=2,planes=11,round=.09,rough=.05,flat=0,scale=.62,damp=null,taper=0,name='A2_stone'}={}){
  const q=rng(seed*31+7),r=turner(yaw??q()*TAU,pitch,roll),shape=rock(seed,half,{level,planes,round,rough,flat});
  if(taper)for(const p of shape.pts){const k=1-taper*p[1]/half[1];p[0]*=k;p[2]*=k;}
  return dress(m,name,shape,{at:p=>add(at,r(p)),direct:r,scale,shift:[q()*3,q()*3],tint:stoneTint(q,{moss,dark,warm,damp})});
}
// Worked stone: a box whose edges were knocked off. half: half extents.
export function blockShape(q,half,{bevel=.10,rough=.02,chips=3,n=[3,3,3],bow=0}={}){
  const small=Math.min(...half),b=bevel*small*1.6,cut=range(chips,()=>{const d=unit([q.sign()*half[0]**.5*q.in(.5,1),q.sign()*half[1]**.5*q.in(.3,1),q.sign()*half[2]**.5*q.in(.5,1)].map((v,i)=>v/half[i]**.35)),reach=Math.abs(d[0])*half[0]+Math.abs(d[1])*half[1]+Math.abs(d[2])*half[2];return [d,reach-small*q.in(.10,.42)];});
  const s=q()*90,pts=[],faces=[],ids=new Map();
  const shape=p=>{
    const inner=p.map((v,i)=>clamp(v,-half[i]+b,half[i]-b)),d=sub(p,inner),l=len(d);let o=l>1e-9?add(inner,mul(d,1/l),b):p;
    if(l<=1e-9)o=p;
    const w=(fbm(o[0]*3.1/small*.12+s,o[1]*3.1/small*.12,o[2]*3.1/small*.12,3)-.5)*rough*4;o=o.map((v,i)=>v+w*small*unit(p.map((x,k)=>x/half[k]))[i]);
    for(const [n,h] of cut){const e=dot(o,n)-h;if(e>0)o=add(o,n,-e*.92);}
    if(bow)o[1]+=bow*(o[0]/half[0])**2;
    return o;
  };
  const ts=range(3,a=>{const c=Math.min(.45,b/half[a]),k=n[a];return [-1,...range(k+1,i=>lerp(-1+c,1-c,i/k)),1];});
  const id=p=>{const k=p.map(v=>Math.round(v*1e4)).join();if(!ids.has(k)){ids.set(k,pts.length);pts.push(shape(p));}return ids.get(k);};
  for(const a of [0,1,2])for(const o of [-1,1]){const u=(a+1)%3,v=(a+2)%3,U=ts[u],V=ts[v];
    for(let j=0;j<V.length-1;j++)for(let i=0;i<U.length-1;i++){
      const c=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([x,y])=>{const p=[0,0,0];p[a]=o*half[a];p[u]=U[x]*half[u];p[v]=V[y]*half[v];return id(p);});
      if(o<0)c.reverse();if(new Set(c).size<3)continue;
      const flip=(i+j)%2;faces.push(...(flip?[[c[0],c[1],c[2]],[c[0],c[2],c[3]]]:[[c[1],c[2],c[3]],[c[1],c[3],c[0]]]));
    }}
  return {pts,faces:faces.filter(([x,y,z])=>x!==y&&y!==z&&x!==z)};
}
// Faces nobody can see: those looking along `away`.
const hide=(shape,turn,away)=>({pts:shape.pts,faces:shape.faces.filter(f=>dot(unit(turn(cross(sub(shape.pts[f[1]],shape.pts[f[0]]),sub(shape.pts[f[2]],shape.pts[f[0]])))),away)<.55)});
export function block(m,q,at,half,{yaw=0,pitch=0,roll=0,name='A2_stone',scale=.62,tint=null,moss=.15,dark=1,warm=0,wet=0,damp=null,grain=null,faces=0,blind=null,...shape}={}){
  const r=turner(yaw,pitch,roll),longest=Math.max(...half);
  shape.n??=half.map(h=>clamp(Math.round(h/longest*4),1,5));
  let cut=blockShape(q,half,shape);if(faces)cut=lighten(cut,faces,.08);if(blind)cut=hide(cut,r,blind);
  return dress(m,name,cut,{at:p=>add(at,r(p)),direct:r,scale,shift:[q()*3,q()*3],tint:tint??stoneTint(q,{moss,dark,warm,wet,damp})});
}
// Dry wall between two feet, laid the way hands do it: the lowest gap next, big
// stones low, small ones to level up. `top(t)` 0..1 along it gives a broken head.
export function dryWall(m,q,a,b,{height=1.6,thick=.42,size=[.20,.52],top=null,moss=.2,dark=1,warm=0,batter=.06,skip=null,flat=[.42,.80],level=null,core=true,clay=null,blind=false,faces=32}={}){
  const L=len(sub(b,a)),along=unit(sub(b,a)),out=[along[2],0,-along[0]],yaw=Math.atan2(-along[2],along[0]),cell=.04,N=Math.max(4,Math.round(L/cell)),H=new Float32Array(N),head=top??(()=>height),x=i=>(i+.5)/N*L;
  // An opening: the skyline inside it starts at its top.
  const open=(i,y)=>skip?.(x(i),y);
  for(let turn=0;turn<900;turn++){
    let at=-1,low=1e9;for(let i=0;i<N;i++){while(open(i,H[i]+.05))H[i]+=.04;const need=H[i]-head(x(i)/L)+.10;if(need<0&&H[i]+q()*.05<low){low=H[i];at=i;}}
    if(at<0)break;
    let i0=at,i1=at;while(i0>0&&Math.abs(H[i0-1]-H[at])<.07&&!open(i0-1,H[at]+.05))i0--;while(i1<N-1&&Math.abs(H[i1+1]-H[at])<.07&&!open(i1+1,H[at]+.05))i1++;
    const t=H[at]/height,wide=(i1-i0+1)*cell,want=lerp(size[1],size[0]*1.35,t**.7)*q.in(.62,1.18);let w=Math.min(wide,want);if(wide-w<size[0]*.45)w=wide;
    const left=q()<.5,j0=left?i0:Math.max(i0,i1-Math.round(w/cell)+1),j1=left?Math.min(i1,i0+Math.round(w/cell)-1):i1;
    let base=0;for(let i=j0;i<=j1;i++)base+=H[i];base/=j1-j0+1;const c=(x(j0)+x(j1))/2,span=(j1-j0+1)*cell;
    let h=Math.max(.075,Math.min(w,want)*q.in(...flat));const rest=head(c/L)-base;h=Math.min(h,Math.max(.08,rest+.06));if(span>h*3.2)h=Math.max(h,span*.32);
    if(level&&level(c))h=Math.max(.06,level(c)-base);
    const tilt=clamp((H[j1]-H[j0])/Math.max(.1,span),-.25,.25),d=thick*(1-batter*2*t)*q.in(.93,1.10),p=add(add(a,along,c),out,q.in(-.03,.03));
    block(m,q,[p[0],a[1]+base+h*.49,p[2]],[span/2+.012,h/2+.012,d/2],{yaw:yaw+q.in(-.06,.06),roll:tilt*.8+q.in(-.05,.05),pitch:q.in(-.05,.05),bevel:q.in(.26,.55),rough:q.in(.03,.07),chips:5,n:[2,2,1],faces,blind:blind?out:null,moss:moss*q.in(.2,1.4),dark:dark*q.in(.68,1.14),warm:warm+q.in(-.05,.05)});
    for(let i=j0;i<=j1;i++)H[i]=base+h*q.in(.94,1.0);
  }
  // The core keeps light from leaking between the stones.
  if(core){const n=10,rows=range(n+1,i=>Math.max(0,Math.min(...range(3,k=>H[clamp(Math.round((i/n)*(N-1))+k-1,0,N-1)]))-.08));for(const o of blind?[-1]:[-1,1])for(let i=0;i<n;i++){const f=[[i,0],[i+1,0],[i+1,1],[i,1]].map(([k,e])=>{const s=k/n*L,y=e?rows[k]:0;if(skip&&skip(s,y*.5))return null;const p=add(add(a,along,s),out,o*thick*(clay?.44:.30));return m.vertex(clay?'A2_clay':'A2_stone',[p[0],a[1]+y,p[2]],mul(out,o),[s*.5,y*.5],clay??[.085,.078,.072]);});if(f.includes(null))continue;m.face('A2_stone',...(o>0?f.reverse():f));}}
  return x=>H[clamp(Math.round(x/L*N),0,N-1)];
}

// --------------------------------------------------------------- timber
// One sheet (props.glb RB_wood_old): silver boards, brown boards, end grain.
export const woods={grey:[.008,.352],brown:[.384,.352]};
const ends=[[.875,.125],[.875,.375],[.875,.625],[.875,.875]],metre=1/1.9;
const tri=x=>{const f=((x%2)+2)%2;return f>1?2-f:f;};
// A sawn or hewn bar; `up` fixes its broad face. w across, h thick.
export function beam(m,q,a,b,w,h,{up=[0,1,0],kind='brown',dark=1,warm=1,bevel=.10,warp=.004,step=.6,hewn=.03,end=null,sag=0,moss=0,name='A2_wood',taper=1}={}){
  const L=len(sub(b,a)),n=Math.max(1,Math.ceil(L/step)),d=unit(sub(b,a)),side=unit(cross(up,d)),y=cross(d,side),s=q()*60,v=dark*q.in(.86,1.10),[u0,uw]=woods[kind];
  const path=range(n+1,i=>{const t=i/n;return add(add(mix(a,b,t),y,warp*L*(noise(t*2.1,s,1)-.5)*2-sag*Math.sin(t*Math.PI)),side,warp*L*(noise(t*2.1,s,4)-.5)*2);});
  const around=(w+h)*2,fit=Math.min(around*metre/uw,1),shift=q(),v0=q()*3;
  sweep(m,name,path,{up:y,ring:square(bevel*Math.min(1,.09/Math.max(.02,Math.min(w,h)))+.04),soft:false,size:t=>{const k=(1+hewn*2*(noise(t*L*1.7,s,9)-.5))*lerp(1,taper,t);return [w/2*k,h/2*k];},
    uv:(p,l)=>[u0+uw*tri(p*around*metre/uw+shift*(1-fit)),v0+l*metre],
    tint:(t,j,p)=>{const g=.84+.30*noise(t*L*1.3+s,j*.8,2),c=tone(v*g,warm);return moss?mix(c,[v*g*.55,v*g*.72,v*g*.32],moss*smooth(noise(p[0]*3+s,p[1]*3,p[2]*3),.35,.75)):c;},
    caps:{cell:[...(end??ends[(kind==='grey'?[0,2]:[1,3])[q()*2|0]]),.105*Math.min(1,w/h),.105*Math.min(1,h/w)],tint:tone(v*.80,warm)}});
}
// Round timber, peeled. `points` may bend.
export function pole(m,q,points,r0,r1=r0,{kind='brown',dark=1,warm=1,sides=9,step=.4,knots=.10,wave=0,name='A2_wood',moss=0,ring=null,caps=true}={}){
  const path=curve(points,step),s=q()*70,v=dark*q.in(.88,1.08),[u0,uw]=woods[kind];let L=0;for(let i=1;i<path.length;i++)L+=len(sub(path[i],path[i-1]));
  sweep(m,name,path,{ring:ring??round(sides),size:t=>lerp(r0,r1,t)*(1+knots*(noise(t*L*2.2,s,1)-.5)),jitter:(t,j)=>1+knots*1.1*(noise(t*L*1.6+s,j*1.4,3)-.5),roll:wave,
    uv:(u,l)=>[u0+uw*tri(u*2*Math.max(1,Math.round(TAU*r0*metre/uw/2))),l*metre+s],
    tint:(t,j,p)=>{const g=.84+.32*noise(t*L*1.2+s,j,5),c=tone(v*g,warm);return moss?mix(c,[v*g*.55,v*g*.72,v*g*.32],moss*smooth(noise(p[0]*3+s,p[1]*2,p[2]*3),.4,.7)):c;},
    caps:caps?{cell:[...ends[(kind==='grey'?[0,2]:[1,3])[q()*2|0]],.108,.108],tint:tone(v*.80,warm)}:null});
}

// ------------------------------------------------------------ line work
const fibre={rope:[.020,.135],straw:[.918,.990],mat:[.185,.575],basket:[.61,.89]};
export {fibre};
// Laid rope. mat 'straw' (thatch cord) or 'cloth' (cotton).
export function rope(m,q,points,r,{turns=null,strands=3,dark=1,mat='straw',tint=null,step=.05,sides=5,fuzz=.06}={}){
  const path=curve(points,step),n=path.length,along=[0];for(let i=1;i<n;i++)along.push(along[i-1]+len(sub(path[i],path[i-1])));
  const spin=turns??.42/r/TAU*2.2,name=mat==='straw'?'A2_straw':'A2_cloth',base=tint??(mat==='straw'?[.84,.85,.80]:[1,.985,.93]);
  for(let k=0;k<strands;k++){
    let side=null;const s=q()*50,strand=path.map((p,i)=>{const d=unit(sub(path[Math.min(n-1,i+1)],path[Math.max(0,i-1)]));side??=frame(d)[0];const x=unit(sub(side,mul(d,dot(side,d))));side=x;const y=cross(d,x),a=-along[i]*spin*TAU+k*TAU/strands,o=strands>1?r*.52:0;return add(add(p,x,Math.cos(a)*o),y,Math.sin(a)*o);});
    sweep(m,name,strand,{ring:round(sides),size:t=>r*(strands>1?.60:1)*(1+fuzz*(noise(t*along[n-1]*30,s,1)-.5)*2),
      uv:(u,l)=>mat==='straw'?[l*.5+s,lerp(...fibre.straw,tri(u*2))]:[u*r*8+s,l*2.2],
      tint:(t,j)=>{const v=dark*(.80+.30*noise(t*along[n-1]*9,k*3,j));return base.map(c=>c*v);},caps:{cell:mat==='straw'?[.3,.95,.05,.02]:[.5,.5,.05,.05],tint:base.map(c=>c*dark*.7)}});
  }
  return path;
}
// One thread or cord, round.
export const cord=(m,q,points,r,o={})=>rope(m,q,points,r,{strands:1,...o});
// Coils round a pole along an axis a→b.
export const coil=(a,b,r,turns,per=10)=>{const [x,,z]=frame(sub(b,a));return range(Math.round(turns*per)+1,i=>{const t=i/(turns*per),w=t*turns*TAU;return add(add(mix(a,b,t),x,Math.cos(w)*r),z,Math.sin(w)*r);});};
// Forged bar, band, ring, chain.
export function iron(m,q,points,w,h=w,{up=null,dark=1,step=.2,ring=null,caps=true}={}){
  const s=q()*9,v=dark*q.in(.88,1.1);
  sweep(m,'A2_iron',curve(points,step),{up,ring:ring??square(.22),soft:!!ring,size:()=>[w/2,h/2],uv:(u,l)=>[u*(w+h)*2*1.4+s,l*1.4+s],tint:(t,j)=>tone(v*(.84+.3*noise(t*5+s,j,2))),caps:caps?{cell:[.5,.5,w*.7,h*.7]}:null});
}
export function hoop(m,q,at,axis,r,w,h,{sides=20,dark=1,arc=[0,TAU],name='iron'}={}){
  const [x,y,z]=frame(axis),pts=range(sides+1,i=>{const a=lerp(...arc,i/sides);return add(add(at,x,Math.cos(a)*r),z,Math.sin(a)*r);}),s=q()*5,v=dark*q.in(.9,1.1);
  const base=m.part('A2_iron').position.length/3;
  sweepFlat(m,'A2_iron',pts,y,w,h,(u,l)=>[u*(w+h)*2*1.4+s,l*1.4+s],()=>tone(v),base);
}
// A bar whose broad side keeps facing `y` (hoops, felloes, bent bands).
function sweepFlat(m,name,pts,y,w,h,uv,tint){
  const n=pts.length,ring=square(.18),closed=len(sub(pts[0],pts[n-1]))<1e-6;let l=0,last=null;
  const rows=pts.map((p,i)=>{
    const a=pts[i?i-1:closed?n-2:0],b=pts[i<n-1?i+1:closed?1:n-1],d=unit(sub(b,a)),x=unit(cross(y,d));if(i)l+=len(sub(p,pts[i-1]));
    return ring.map(([c,e],j)=>{const [c1,e1]=ring[(j+1)%8],[c0,e0]=ring[(j+7)%8],nn=unit(add(mul(x,(e1-e0)),y,-(c1-c0)));return m.vertex(name,add(add(p,x,c*h/2),y,e*w/2),nn,uv(j/8,l,j,p),tint(i/(n-1),j,p));}).concat([null]);
  });
  for(let i=0;i<n-1;i++)for(let j=0;j<8;j++){const k=(j+1)%8;m.face(name,rows[i][j],rows[i][k],rows[i+1][k],rows[i+1][j]);}
  if(!closed)for(const i of [0,n-1])m.face(name,...(i?rows[i].slice(0,8):rows[i].slice(0,8).toReversed()));
}
export const bent=(m,q,pts,y,w,h,{kind='brown',dark=1}={})=>{const [u0,uw]=woods[kind],s=q(),v=dark*q.in(.9,1.1),k=q()*9;sweepFlat(m,'A2_wood',pts,y,w,h,(u,l)=>[u0+uw*tri(u*(w+h)*2*metre/uw+s*.3),l*metre+k],t=>tone(v*(.86+.26*noise(t*14+k,1,1))));};
export function chain(m,q,points,{link=.11,wire=.016,wide=.036,dark=1}={}){
  const path=curve(points,.02),L=[0];for(let i=1;i<path.length;i++)L.push(L[i-1]+len(sub(path[i],path[i-1])));
  const at=d=>{let i=1;while(i<L.length-1&&L[i]<d)i++;const t=(d-L[i-1])/(L[i]-L[i-1]||1);return [mix(path[i-1],path[i],clamp(t)),unit(sub(path[i],path[i-1]))];},pitch=link-wire*2.2,count=Math.max(1,Math.round(L.at(-1)/pitch));
  for(let k=0;k<count;k++){
    const [c,d]=at((k+.5)*pitch),[x,y,z]=frame(d,k%2?Math.PI/2:0),half=link/2-wide,pts=range(13,i=>{const a=i/12*TAU,s=Math.sin(a),co=Math.cos(a);return add(add(c,x,co*(wide-wire)),y,s*(wide-wire)+Math.sign(Math.round(s*1e3))*half);});
    sweep(m,'A2_iron',pts,{ring:round(5),size:()=>wire,uv:(u,l)=>[u*.12+k*.37,l*1.4],tint:()=>tone(dark*(.8+.35*noise(k*.7,3,1)))});
  }
}

// --------------------------------------------------------------- lathes
// profile: [radius,height,v][]; v is the picture row for the sheet in use.
export function lathe(m,name,at,profile,{sides=20,uv=null,tint=()=>[1,1,1],tilt=null,wobble=0,seed=1,inside=false}={}){
  const r=tilt??(p=>p),n=profile.length,rows=profile.map(([R,y],i)=>{
    const [R0,y0]=profile[Math.max(0,i-1)],[R1,y1]=profile[Math.min(n-1,i+1)],d=[y1-y0,-(R1-R0)];
    return range(sides+1,j=>{const a=-j/sides*TAU,k=1+wobble*(noise(Math.cos(a)*1.3+seed,y*2,Math.sin(a)*1.3)-.5),p=[Math.cos(a)*R*k,y,Math.sin(a)*R*k],q=unit([Math.cos(a)*d[0],d[1],Math.sin(a)*d[0]]);const w=add(at,r(p)),o=r(inside?mul(q,-1):q);return m.vertex(name,w,o,uv?uv(j/sides,i,profile[i],p):[j/sides,y],tint(w,o,i,j/sides));});
  });
  for(let i=0;i<n-1;i++)for(let j=0;j<sides;j++)m.face(name,...(inside?[rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1]]:[rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j]]));
}
// Onggi: big shouldered jar of the sheet in the tavern yard.
export function jar(m,q,at,h,{lid=true,tilt=null,broken=null,dark=1,moss=0,sides=22,fat=1}={}){
  const R=h*.44*fat,s=q()*3,prof=[[.52,0],[.56,.02],[.74,.16],[.93,.38],[1,.56],[.95,.74],[.80,.88],[.66,.955],[.63,.975],[.70,.985],[.72,1.0],[.67,1.012],[.60,1.0],[.58,.95]].map(([r,y])=>[r*R,y*h]);
  const tint=(p,n)=>{const v=dark*(.82+.3*noise(p[0]*4+s,p[1]*4,p[2]*4));const c=[v*.66,v*.70,v*.72];return moss?mix(c,[.32,.42,.16],moss*smooth(n[1]+noise(p[0]*6,p[1]*6,p[2]*6)-.5,.1,.7)):c;};
  const rows=broken?prof.filter(([,y])=>y<=h*.9):prof;
  lathe(m,'A2_ceramic',at,rows,{sides,tilt,wobble:.03,seed:s,uv:(u,i,[,y])=>[u*2+s,lerp(.455,.025,clamp(y/h))],tint});
  const inner=[...rows].reverse().filter(([r,y])=>y<h*.97).map(([r,y])=>[r*.94,Math.max(.02*h,y)]);
  if(broken||!lid)lathe(m,'A2_ceramic',at,[...inner,[.001,.03*h]],{sides,tilt,uv:(u,i,[,y])=>[u*2,lerp(.455,.2,clamp(y/h))],tint:()=>[.17,.14,.12],inside:false});
  if(lid){const y=h*.995,k=R*.74;lathe(m,'A2_ceramic',at,[[k*1.05,y],[k*1.08,y+h*.035],[k*.98,y+h*.055],[k*.55,y+h*.085],[k*.26,y+h*.10],[k*.24,y+h*.145],[k*.17,y+h*.16],[.001,y+h*.162]],{sides,tilt,uv:(u,i,[r])=>[u*2,lerp(.50,.56,r/k)],tint});}
}
// ----------------------------------------------------------------- roofs
// A plane of thick stone shingles or boards laid from the eave up.
// Frame of the slope: origin at the eave's left end, x along it, s up the slope.
export function shingles(m,q,{o,x,s,width,run,row=.46,over=.34,size=[.34,.62],thick=.035,name='slate',sag=0,moss=.35,dark=1,ragged=.07,lift=0,droop=null}={}){
  const n=unit(cross(s,x)),nn=n[1]<0?mul(n,-1):n,rows=Math.ceil(run/row);
  const bend=droop??((u,t)=>-sag*Math.sin(clamp(u/width)*Math.PI)*Math.sin(clamp(.25+t*.75)*Math.PI*.9));
  for(let j=0;j<rows;j++){
    let u=-q.in(.05,.18);const base=j*row;
    while(u<width+.05){
      const w=q.in(...size),mid=clamp(u+w/2,.02,width-.02),l=row+over*q.in(.85,1.2),from=base-(j?0:.07)+q.in(-ragged,ragged)*(j?1:.7),to=Math.min(run+.06,from+l),c=(from+to)/2,t=c/run,h=(to-from)/2;if(h<.05){u+=w;continue;}
      // Each course rides on the head of the one below.
      const tip=thick*(name==='slate'?1.5:1.25),y=thick*.6+lift+bend(mid,t)+tip*.5,tilt=-Math.atan2(tip,l)*1.15;
      const X=unit(add(x,nn,q.in(-.03,.03))),S=unit(add(add(s,nn,tilt+q.in(-.012,.012)),x,q.in(-.035,.035))),N=unit(cross(S,X)),Y=N[1]<0?mul(N,-1):N,Z=S;
      const at=add(add(add(o,x,mid),s,c),nn,y);
      const x1=dot(cross(X,Y),Z)>0?1:-1,place=p=>[0,1,2].map(i=>x1*X[i]*p[0]+Y[i]*p[1]+Z[i]*p[2]);
      if(name==='slate'){
        let shape=lighten(blockShape(q,[w/2*.985,thick/2*q.in(.8,1.3),h],{bevel:.30,rough:.05,chips:4,n:[2,1,2]}),26,.05);shape=hide(shape,p=>p,[0,-1,0]);
        dress(m,'A2_stone',shape,{at:p=>add(at,place(p)),direct:place,scale:.62,shift:[q()*3,q()*3],tint:stoneTint(q,{moss:moss*q.in(.2,1.4),dark:dark*q.in(.60,.98),warm:q.in(-.05,.02)})});
      }else beam(m,q,add(at,S,-h),add(at,S,h),w*.985,thick*q.in(.8,1.2),{up:Y,kind:q()<.72?'grey':'brown',dark:dark*q.in(.68,1.06),warp:.010,step:2,moss:moss*q.in(0,1.2),bevel:.08});
      u+=w*q.in(.93,1.0);
    }
  }
  return nn;
}

// Mud plaster on lath: a panel from a to b, y0..y1, facing n; hollowed by hands.
export function clayPanel(m,q,a,b,y0,y1,n,{tint=[.86,.86,.86],soot=.35,hole=null,cell=.22}={}){
  const L=len(sub(b,a)),nu=Math.max(cell>.3?1:3,Math.round(L/cell)),nv=Math.max(cell>.3?1:3,Math.round((y1-y0)/(cell*1.09))),s=q()*30,P=(i,j)=>{const p=mix(a,b,i/nu),y=lerp(y0,y1,j/nv);return add([p[0],y,p[2]],n,.022*(fbm(p[0]*2+s,y*2,p[2]*2,3)-.5));};
  const ids=range(nv+1,j=>range(nu+1,i=>{const p=P(i,j),c=(x,y)=>P(clamp(x,0,nu),clamp(y,0,nv)),t=sub(c(i+1,j),c(i-1,j)),u=sub(c(i,j+1),c(i,j-1));let k=unit(cross(t,u));if(dot(k,n)<0)k=mul(k,-1);const v=(.86+.26*fbm(p[0]*1.6+s,p[1]*1.6,p[2]*1.6,2))*(1-soot*smooth(1-(p[1]-y0)/(y1-y0),.55,1)*.8);return m.vertex('A2_clay',p,k,[(i/nu*L)*.42+s,p[1]*.42],tint.map(c=>c*v));}));
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const c=mix(a,b,(i+.5)/nu),y=lerp(y0,y1,(j+.5)/nv);if(hole?.(c,y))continue;const f=[ids[j][i],ids[j][i+1],ids[j+1][i+1],ids[j+1][i]];const w=dot(cross(sub(b,a),[0,1,0]),n)>0;m.face('A2_clay',...(w?f:f.reverse()));}
}
// ------------------------------------------------------------- windows
// Paper on a lattice, facing +n. The paper is its own part so that light can go out.
export function window(frame_,paper,q,at,yaw,w,h,{bars=[4,5],deep=.07,frame=.07,dark=.72,within=null}={}){
  const r=turner(yaw),P=(x,y,z=0)=>add(at,r([x,y,z])),n=r([0,0,1]),b=(a,c,ww,hh,o={})=>beam(frame_,q,a,c,ww,hh,{up:n,dark:dark*q.in(.9,1.1),warp:.002,...o});
  b(P(-w/2-frame,-h/2-frame/2,.02),P(w/2+frame,-h/2-frame/2,.02),frame*1.15,deep*1.5);b(P(-w/2-frame,h/2+frame/2,.02),P(w/2+frame,h/2+frame/2,.02),frame*1.1,deep*1.4);
  for(const s of [-1,1])b(P(s*(w/2+frame/2),-h/2,.01),P(s*(w/2+frame/2),h/2,.01),frame,deep*1.2);
  for(let i=1;i<=bars[0];i++){const x=lerp(-w/2,w/2,i/(bars[0]+1));b(P(x,-h/2,0),P(x,h/2,0),.017,.024,{dark:dark*.8});}
  for(let i=1;i<=bars[1];i++){const y=lerp(-h/2,h/2,i/(bars[1]+1));b(P(-w/2,y,.004),P(w/2,y,.004),.017,.024,{dark:dark*.8});}
  // A room that is walked into shows the lattice and its rails on that side too.
  if(within){for(let i=1;i<=within[0];i++){const x=lerp(-w/2,w/2,i/(within[0]+1));b(P(x,-h/2,-.045),P(x,h/2,-.045),.020,.024,{dark:dark*.9});}for(let i=1;i<=within[1];i++){const y=lerp(-h/2,h/2,i/(within[1]+1));b(P(-w/2,y,-.049),P(w/2,y,-.049),.020,.024,{dark:dark*.9});}for(const s of [-1,1]){b(P(s*w/2,-h/2,-.05),P(s*w/2,h/2,-.05),.055,.05,{dark:dark*.8});b(P(-w/2,s*h/2,-.05),P(w/2,s*h/2,-.05),.055,.05,{dark:dark*.8});}}
  const N=2,id=range(N+1,j=>range(N+1,i=>paper.vertex('A2_paper',P(lerp(-w/2,w/2,i/N),lerp(-h/2,h/2,j/N),-.018),n,[i/N,1-j/N],[1,1,1])));
  for(let j=0;j<N;j++)for(let i=0;i<N;i++)paper.face('A2_paper',id[j][i],id[j][i+1],id[j+1][i+1],id[j+1][i]);
}
// Board door on ledges, facing +n.
export function door(m,q,at,yaw,w,h,{boards=4,dark=.75,gap=.0,ring=true,frame=.11,kind='brown'}={}){
  const r=turner(yaw),P=(x,y,z=0)=>add(at,r([x,y,z])),n=r([0,0,1]),b=(a,c,ww,hh,o={})=>beam(m,q,a,c,ww,hh,{up:n,dark:dark*q.in(.88,1.12),kind,...o});
  for(const s of [-1,1])b(P(s*(w/2+frame/2),-.03,.02),P(s*(w/2+frame/2),h+.02,.02),frame,frame*1.1,{dark:dark*.95});
  b(P(-w/2-frame*1.5,h+frame/2,.03),P(w/2+frame*1.5,h+frame/2,.03),frame*1.15,frame*1.25,{dark:dark*.9});b(P(-w/2-frame,.02,.04),P(w/2+frame,.02,.04),.10,.12,{dark:dark*.8});
  for(let i=0;i<boards;i++){const x=lerp(-w/2,w/2,(i+.5)/boards);b(P(x,.07,-.01),P(x,h-.01,-.01),w/boards*.965,.035);}
  for(const y of [.24,.80])b(P(-w/2+.02,h*y,.022),P(w/2-.02,h*y,.022),.075,.032,{dark:dark*.8});
  if(ring){const c=P(w*.30,h*.48,.045);hoop(m,q,c,n,.042,.010,.012,{sides:12});iron(m,q,[add(c,[0,.05,0],1),add(c,n,-.03)],.02,.02);}
}

// ---------------------------------------------------------- cloth, moss
// A small sheet hung or folded: grid function (u,v)->point.
export function sheet(m,f,{nu=6,nv=8,tint=()=>[1,1,1],name='A2_cloth',scale=[1.6,1.6],from=[0,0],flip=false}={}){
  const P=range(nv+1,j=>range(nu+1,i=>f(i/nu,j/nv))),ids=P.map((row,j)=>row.map((p,i)=>{const e=(x,y)=>P[clamp(y,0,nv)][clamp(x,0,nu)],n=unit(cross(sub(e(i+1,j),e(i-1,j)),sub(e(i,j+1),e(i,j-1))));return m.vertex(name,p,flip?mul(n,-1):n,[from[0]+i/nu*scale[0],from[1]+j/nv*scale[1]],tint(i/nu,j/nv,p));}));
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const c=[ids[j][i],ids[j][i+1],ids[j+1][i+1],ids[j+1][i]];m.face(name,...(flip?c.reverse():c));}
}
// Moss cushion draped over whatever `height(x,z)` says is there.
export function moss(m,q,at,rx,rz,height,{thick=.05,n=9,yaw=q()*TAU,dark=1}={}){
  const s=q()*40,c=Math.cos(yaw),d=Math.sin(yaw),rows=[];
  for(let j=0;j<=n;j++)rows.push(range(n+1,i=>{let u=i/n*2-1,v=j/n*2-1;const k=Math.max(Math.abs(u),Math.abs(v)),l=Math.hypot(u,v)||1,edge=k*(1-.34*noise(Math.cos(Math.atan2(v,u))*1.7+s,Math.sin(Math.atan2(v,u))*1.7,1)-.30*noise(Math.cos(Math.atan2(v,u))*5+s,Math.sin(Math.atan2(v,u))*5,4));u=u/l*edge;v=v/l*edge;
    const x=at[0]+(c*u*rx+d*v*rz),z=at[2]+(c*v*rz-d*u*rx),y=height(x,z);return [x,y===null?at[1]:y+thick*(1-k**2.2)*(.40+1.2*fbm(x*9+s,z*9,1,2))-.016*k**4,z];}));
  const ids=rows.map((r,j)=>r.map((p,i)=>{const e=(x,y)=>rows[clamp(y,0,n)][clamp(x,0,n)],nor=unit(cross(sub(e(i,j+1),e(i,j-1)),sub(e(i+1,j),e(i-1,j)))),v=dark*(.75+.5*noise(p[0]*7+s,p[1]*7,p[2]*7));return m.vertex('A2_moss',p,nor,[p[0]*1.6+s,p[2]*1.6],[v,v,v*.9]);}));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)m.face('A2_moss',ids[j][i],ids[j+1][i],ids[j+1][i+1],ids[j][i+1]);
}

// ---------------------------------------------------------------- output
// parts: {name:Model} or {name:{model,at}}; `at` is the pivot (the model stays in prop space).
export function bake(parts,{rays=26,reach=.9,floor=.14,ground=true,strength=1,skip=/needles|leaf|paper/,floors={}}={}){
  const list=Object.values(parts).map(p=>p.model??p),least=new Map(Object.entries(floors).flatMap(([k,v])=>parts[k]?[parts[k].model??parts[k],...(parts[k].far??[])].map(m=>[m,v]):[]));
  for(const m of list)bakeAO(m,{rays,reach,floor:least.get(m)??floor,ground,strength,against:list.filter(o=>o!==m),skip});
  // Tiers laid by hand (`far`) stand in the same shade as the first.
  for(const p of Object.values(parts))for(const m of p.far??[])bakeAO(m,{rays,reach,floor:least.get(m)??floor,ground,strength,against:list.filter(o=>o!==p.model),skip});
  return parts;
}
// Fewer faces for a bare shape, before it is dressed and cut along its charts.
export function lighten(shape,count,error=.01){
  const P=new Float32Array(shape.pts.flat()),I=new Uint32Array(shape.faces.flatMap(f=>f.length>3?[f[0],f[1],f[2],f[0],f[2],f[3]]:f));
  const [out]=MeshoptSimplifier.simplify(I,P,3,Math.min(I.length,count*3),error),map=new Map(),pts=[],faces=[];
  for(let i=0;i<out.length;i+=3)faces.push([0,1,2].map(k=>{const v=out[i+k];if(!map.has(v)){map.set(v,pts.length);pts.push(shape.pts[v]);}return map.get(v);}));
  return {pts,faces};
}
// Leaf cards (four corners each) are thinned whole, and the rest grow to fill in.
function thin(model,keep){
  const out=new Model(),grow=Math.min(1.75,keep**-.42);
  for(const [name,p] of model.parts){
    const d=out.part(name),n=p.position.length/12;let made=0;
    for(let k=0;k<n;k++){
      if(Math.floor((k+1)*keep)===Math.floor(k*keep))continue;
      const c=[0,1,2].map(a=>(p.position[k*12+a]+p.position[k*12+3+a]+p.position[k*12+6+a]+p.position[k*12+9+a])/4);
      for(let v=0;v<4;v++){const i=k*4+v;for(let a=0;a<3;a++)d.position.push(c[a]+(p.position[i*3+a]-c[a])*grow);d.normal.push(...p.normal.slice(i*3,i*3+3));d.uv.push(...p.uv.slice(i*2,i*2+2));d.color.push(...p.color.slice(i*3,i*3+3));}
      const o=made*4;d.index.push(o,o+1,o+2,o,o+2,o+3);made++;
    }
  }
  return out;
}
// A wall of many stones thins away stone by stone: each is smaller than the error of a far tier, so all go. `keep` holds
// that much of the surface, taking a finer error until it does.
const surface=m=>{let area=0;for(const {position:p,index:ix} of m.parts.values())for(let i=0;i<ix.length;i+=3){const [a,b,c]=[0,1,2].map(k=>p.slice(ix[i+k]*3,ix[i+k]*3+3)),n=cross(sub(b,a),sub(c,a));area+=len(n)/2;}return area;};
const solid=(m,ratio,error,keep)=>{let out=reduce(MeshoptSimplifier,m,ratio,error);if(!keep)return out;
  for(const all=surface(m)*keep;surface(out)<all&&error>.004;){error*=.72;ratio=Math.min(.7,ratio*1.12);out=reduce(MeshoptSimplifier,m,ratio,error);}return out;};
export function tiers(parts,ratios=[.36,.10],errors=[.035,.12],keep=0){
  return [parts,...ratios.map((k,i)=>Object.fromEntries(Object.entries(parts).map(([n,p])=>{const m=p.model??p,leaves=[...m.parts.keys()].every(name=>/needles|leaf/.test(name));return [n,{model:p.far?.[i]??(leaves?thin(m,[.42,.15][i]):solid(m,k,errors[i],keep)),at:p.at}];})))];
}
// One leaf card: centre, its half axes, picture cell [u0,v0,u1,v1] (v0 at the top).
// Colour: light that reaches it, how far it sways, its place in the hue range.
export function leafCard(m,name,c,x,y,cell,{from,soft=.7,shade=1,sway=.5,hue=.5}){
  let f=unit(cross(x,y));const away=unit(sub(c,from));if(dot(f,away)<0)f=mul(f,-1);
  const ids=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const p=add(add(c,x,i),y,j),n=unit(add(mul(f,1-soft),unit(sub(p,from)),soft));return m.vertex(name,p,n,[lerp(cell[0],cell[2],(i+1)/2),lerp(cell[3],cell[1],(j+1)/2)],[shade,sway,hue]);});
  m.face(name,ids[0],ids[1],ids[2]);m.face(name,ids[0],ids[2],ids[3]);
}
export function writePlace(file,levels){
  const chunks=[],views=[],accessors=[],materials=[],meshes=[],nodes=[],names=new Map(),scene=[];let offset=0;
  const put=(array,type,component,target,bounds)=>{const b=Buffer.from(array.buffer,array.byteOffset,array.byteLength),pad=(4-b.length%4)%4;chunks.push(b,Buffer.alloc(pad));views.push({buffer:0,byteOffset:offset,byteLength:b.length,target});offset+=b.length+pad;
    const width={SCALAR:1,VEC2:2,VEC3:3}[type],a={bufferView:views.length-1,componentType:component,count:array.length/width,type};if(bounds){a.min=Array(width).fill(Infinity);a.max=Array(width).fill(-Infinity);for(let i=0;i<array.length;i++){a.min[i%width]=Math.min(a.min[i%width],array[i]);a.max[i%width]=Math.max(a.max[i%width],array[i]);}}
    accessors.push(a);return accessors.length-1;};
  // Half a millimetre of place, half a degree of normal: what is finer only costs bytes.
  const grid=k=>v=>Math.round(v*k)/k,size=Object.values(levels[0]).map(p=>(p.model??p).bounds()).reduce((s,[a,b])=>Math.max(s,...b.map((v,i)=>v-a[i])),0);
  const place=grid(size>1?2048:8192),turn=grid(64),picture=grid(2048),shade=grid(64);
  for(const [lod,parts] of levels.entries()){
    const children=[];
    for(const [name,row] of Object.entries(parts)){
      const model=row.model??row,at=row.at??[0,0,0],primitives=[];
      for(const [mat,p] of model.parts){
        if(!p.index.length)continue;
        if(!names.has(mat)){names.set(mat,materials.length);materials.push({name:mat,pbrMetallicRoughness:{roughnessFactor:1-materials.length/256}});}
        primitives.push({attributes:{POSITION:put(Float32Array.from(p.position,(v,i)=>place(v-at[i%3])),'VEC3',5126,34962,true),NORMAL:put(Float32Array.from(p.normal,turn),'VEC3',5126,34962),TEXCOORD_0:put(Float32Array.from(p.uv,picture),'VEC2',5126,34962),
          COLOR_0:put(Float32Array.from(p.color,v=>shade(clamp(v))),'VEC3',5126,34962)},indices:put(Uint32Array.from(p.index),'SCALAR',5125,34963),material:names.get(mat)});
      }
      if(!primitives.length)continue;
      meshes.push({name,primitives});nodes.push({name:lod?`${name}_${lod}`:name,mesh:meshes.length-1,...(at.some(Boolean)?{translation:at}:{})});children.push(nodes.length-1);
    }
    nodes.push({name:'lod'+lod,children});scene.push(nodes.length-1);
  }
  const json=Buffer.from(JSON.stringify({asset:{version:'2.0',generator:'tools/genesis/act2/places'},scene:0,scenes:[{nodes:scene}],nodes,meshes,materials,accessors,bufferViews:views,buffers:[{byteLength:offset}]}));
  const pj=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]),bin=Buffer.concat(chunks),head=Buffer.alloc(20),mid=Buffer.alloc(8);
  head.write('glTF',0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+pj.length+bin.length,8);head.writeUInt32LE(pj.length,12);head.write('JSON',16);mid.writeUInt32LE(bin.length,0);mid.write('BIN\0',4);
  writeFileSync(file,Buffer.concat([head,pj,mid,bin]));
}
// ------------------------------------------------------------ solid hulls
const r3=v=>+v.toFixed(3);
// Rings run as the catalogue has them: clockwise seen from above is wrong, so x then z.
export const boxHull=(x0,x1,z0,z1,y0,y1,{top=[0,0]}={})=>[y0,y1].map((y,i)=>{const [a,b]=i?top:[0,0];return [[x0+a,y,z0+b],[x1-a,y,z0+b],[x1-a,y,z1-b],[x0+a,y,z1-b]].map(p=>p.map(r3));});
export const roundHull=(x,z,rows,sides=8,squash=1)=>rows.map(([r,y])=>range(sides,i=>{const a=i/sides*TAU;return [r3(x+Math.cos(a)*r),r3(y),r3(z+Math.sin(a)*r*squash)];}));
export const turned=(hull,yaw,at=[0,0,0])=>hull.map(ring=>ring.map(p=>add(at,turn(p,yaw)).map(r3)));
