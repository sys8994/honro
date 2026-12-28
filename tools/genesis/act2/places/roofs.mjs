// 3막 · 지붕. Every roof of the river town is laid here tile by tile: what it is
// made of (`lay`), what happened to it (`age`) and its shape are three separate
// rows of numbers, so that no two houses need share one. The far tiers are laid
// again with larger pieces, not thinned: colour and outline stay where they were.
import {add,beam,block,clamp,cross,dot,fbm,len,lerp,mix,Model,mul,noise,pole,range,rng,smooth,stoneTint,sub,sweep,TAU,unit} from './lib.mjs';

export const H=(...k)=>{let h=2166136261;for(const v of k){h=Math.imul(h^Math.round(v*97.3+13),16777619);h^=h>>>13;}h=Math.imul(h^h>>>15,2246822519);return ((h^h>>>13)>>>0)/4294967296;};
const bar4=[[-1,-1],[1,-1],[1,1],[-1,1]],T='A2_tile';
export const quad=(m,name,pts,n,uv,tint)=>{const g=cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])),h=cross(sub(pts[2],pts[0]),sub(pts[3],pts[0])),flip=dot(add(g,h),Array.isArray(n[0])?n[0]:n)<0,id=pts.map((p,i)=>m.vertex(name,p,Array.isArray(n[0])?n[i]:n,uv[i],Array.isArray(tint[0])?tint[i]:tint));
  if(len(g)>1e-7)m.face(name,...(flip?[id[0],id[2],id[1]]:[id[0],id[1],id[2]]));if(len(h)>1e-7)m.face(name,...(flip?[id[0],id[3],id[2]]:[id[0],id[2],id[3]]));};

// ------------------------------------------------------------------ colours
// Over the stone picture, whose mean is .30. Fired black in a closed kiln, washed
// to ash by the years, red where the fire was poor.
export const fired={ink:[.24,.31,.41],slate:[.35,.43,.53],ash:[.74,.80,.84],pale:[.92,.95,.94],brown:[.64,.47,.35],red:[.66,.40,.28],umber:[.44,.37,.32],coal:[.17,.19,.23]};
export const straw={gold:[1,.84,.52],dry:[.88,.80,.62],grey:[.62,.62,.58],rot:[.34,.30,.25]};
export const mossy=[.30,.35,.16],bed=[.50,.48,.43],white=[1,.985,.93];
// Quiet places of the stone picture, away from its cracks: a fired tile is smooth.
const calm=[[.58,.13],[.03,.30],[.40,.05],[.54,.62],[.14,.38],[.11,.23],[.31,.24],[.20,.79],[.64,.04],[.06,.22],[.35,.97],[.40,.80],[.93,.63],[.10,.90],[.23,.96],[.01,.23]],calmAt=(...k)=>calm[H(...k,71)*calm.length|0];
/** What a tile looks like where it lies. u along the eave, s metres up from it. */
const painter=(face,age,seed)=>{
  const {base=fired.slate,spread=.12,odd=0,kiln=[fired.brown],lichen=0,moss=0,runs=0,soot=[],patches=[],drips=0}=age,k=face.no*31+seed,north=face.name==='back'?1.5:face.name==='front'?.8:1;
  const mine=patches.filter(p=>p.face===face.name);
  return (u,s,i,j,cover)=>{
    const a=H(k,i,j,cover?1:0),v=1+spread*(a-.5)*2+.05*(H(k,j,7)-.5),top=face.hi(u);let c=base;
    for(const p of mine){const e=.34;if(u>p.u[0]+e*(H(k,j,i,3)-.5)*1.6&&u<p.u[1]+e*(H(k,j,i,4)-.5)*1.6&&s>p.s[0]+e*(H(k,i,5)-.5)&&s<p.s[1]+e*(H(k,i,6)-.5))c=p.tint;}
    if(H(k,i,j,cover?9:8)<odd)c=kiln[H(k,i,j,11)*kiln.length|0];
    c=mul(c,v*(cover?1.06:.94));
    if(lichen){const g=noise(u*.75+seed,s*.8,face.no)*.65+noise(u*2.6,s*2.6+seed,3)*.35;c=mix(c,[.66,.67,.55],Math.min(.85,lichen*north*smooth(g,.50,.70)*(cover?1:.6)));}
    if(runs)c=mix(c,[.78,.77,.72],runs*smooth(top-s,1.5,.1)*smooth(noise(u*2.4+seed,1,face.no),.38,.72)*.62);
    if(drips)c=mix(c,[.17,.18,.17],drips*smooth(noise(u*1.7+seed,s*.35,face.no+5),.52,.74)*.7);
    if(moss){const g=noise(u*1.1+seed,s*1.3,face.no+9)*.6+noise(u*4,s*4,seed)*.4,wet=smooth(s,1.5,.0)*.30+(face.wet?.(u,s)??0)*.45+(face.name==='back'?.10:0);c=mix(c,mossy,Math.min(.92,moss*smooth(g+wet,.60,.80)*(cover?.55:1.1)));}
    for(const f of soot)if(f.face===face.name){const d=Math.hypot((u-f.u)/(f.r??.9),(s-f.s)/((f.r??.9)*(s>f.s?1.7:.7)));c=mul(c,lerp(.34,1,smooth(d+.35*(noise(u*3,s*3,seed)-.5),.35,1.05)));}
    return c;};
};
const inside=(list,face,u,s,k=0)=>{for(const h of list)if(h.face===face.name){const d=Math.hypot((u-h.u)/h.r[0],(s-h.s)/h.r[1])+.55*(fbm(u*1.6+k,s*1.6,face.no,2)-.5);if(d<1)return d;}return null;};
/** Has the end of this slope gone? */
export const openEnd=(shape,age,seed,sx,s=1)=>!!age.holes?.length&&inside(age.holes,shape.face(s>0?'front':'back'),sx*shape.W*.94,shape.D*.5,seed)!==null;
const torn=(list,face,u,s,i)=>list?.some(p=>p.face===face.name&&u>p.u[0]&&u<p.u[1]&&s>p.s[0]+.9*(H(i,face.no,1)-.5)&&s<p.s[1]+.9*(H(i,face.no,2)-.5));

// ---------------------------------------------------------------- one slope
const normalOf=(f,u,s)=>{const e=.06,n=unit(cross(sub(f.P(u+e,s),f.P(u-e,s)),sub(f.P(u,s+e),f.P(u,s-e))));return n[1]<0?mul(n,-1):n;};
// Round tiles end to end along `at(d)` → [point,normal,across]. Each rides on the head of the one below.
function coverRun(m,at,L,{r,step,tint,detail=0,loose=0,seed=0,cap=null,from=0,skip=null,capTint}){
  const arc=detail?[[1,-.3],[0,1],[-1,-.3]]:[[1,-.35],[.62,.72],[-.62,.72],[-1,-.35]],n=Math.max(1,Math.round((L-from)/step)),l=(L-from)/n,rise=r*.95;
  const hand=(()=>{const [p,N,X]=at(0),[p1]=at(Math.min(L,.1));return dot(cross(X,sub(p1,p)),N)<0;})(),ringAt=(d,k,side,up)=>{const [p,N,X]=at(clamp(d,0,L));return arc.map(([a,b])=>[add(add(p,X,a*r*k+side),N,b*rise*k+up),unit(add(mul(X,a),N,Math.max(.12,b)))]);};
  for(let j=0;j<n;j++){if(skip?.(from+(j+.5)*l,j))continue;const o=loose*(H(seed,j,1)-.5)*2,w=loose*(H(seed,j,2)-.5)*1.4,A=ringAt(from+j*l-(j?.02:0),detail>1?1:1.05,o,.014),B=ringAt(from+(j+1)*l+.01,detail>1?1:.95,o+w,0),c=[tint(from+j*l,j,0),tint(from+(j+1)*l,j,1)],q=calmAt(seed,j,3);
    const id=[A,B].map((R,e)=>R.map(([p,N],i)=>m.vertex(T,p,N,[q[0]+.004+i*.005,q[1]+.004+e*.016],mul(c[e],e&&!detail?.80:1))));
    for(let i=0;i<arc.length-1;i++){const f=[id[0][i],id[0][i+1],id[1][i+1],id[1][i]];m.face(T,...(hand?f:f.reverse()));}
    if(cap&&j===0&&detail<2){const [p,N,X]=at(from),[p1]=at(Math.min(L,from+.1)),out=unit(sub(p,p1)),cc=add(add(p,out,.012),N,r*.15),pts=range(7,i=>{const a=Math.PI*(i/6)*1.16-.25;return add(add(cc,X,Math.cos(a)*r*1.12),N,Math.sin(a)*r*1.08);});const name=cap==='lime'?'A2_cloth':T,t=capTint,mid=m.vertex(name,add(cc,out,cap==='lime'?.045:.012),out,[.5,.5],cap==='seal'?mul(t,1.5):t),e=pts.map((v,i)=>m.vertex(name,v,unit(add(out,sub(v,cc),cap==='lime'?6:0)),[.5+Math.cos(i)*.05,.5+Math.sin(i)*.05],mul(t,.86)));
      for(let i=0;i<6;i++){const f=[mid,e[i],e[i+1]],P=k=>m.part(name).position.slice(k*3,k*3+3);m.face(name,...(dot(cross(sub(P(f[1]),P(f[0])),sub(P(f[2]),P(f[0]))),out)>0?f:[f[0],f[2],f[1]]));}}
  }
}
function tileFace({roof,under},f,lay,age,seed,detail){
  const {gap=.34,course=.31,r=.074,lip=.030,cover=true,cap='lime',dish=0,tongue=false,loose=.006,wobble=.10,pans=1.22,rows:bright=1}=lay,colour=painter(f,age,seed),paint=(u,s,i,j,up)=>mul(colour(u,s,i,j,up),!cover?1:up?bright:pans),holes=age.holes??[],n=Math.max(1,Math.round((f.u1-f.u0)/gap)),g=(f.u1-f.u0)/n,k=f.no*17+seed;
  const c=course*(detail>1?3.4:detail?2:1),rows=Math.ceil(f.max/c),lowS=(u,s)=>clamp(s,f.lo(u),f.hi(u)),slip=age.slips??[];
  const at=(u,s,h)=>add(f.P(u,s),normalOf(f,u,s),h),wide=dish&&detail<2;
  const wear=(age.loose??0)*.03+loose;
  // Pans between the rows, each course over the one below.
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
    const u=f.u0+(i+.5)*g,ua=u-g/2,ub=u+g/2,w=j&&detail<2?wobble*course*(H(k,i,j)-.5):0,s0=j*c+w,s1=(j+1)*c+(detail<2?.05:0),sm=lowS(u,(s0+s1)/2);
    const cols=wide?[ua,u,ub]:[ua,ub],lo=cols.map(x=>lowS(x,s0)),hi=cols.map(x=>lowS(x,s1));if(Math.max(...hi.map((v,q)=>v-lo[q]))<.03)continue;
    const d=holes.length?inside(holes,f,u,sm,seed):null;if(d!==null&&d<.86)continue;
    const N=normalOf(f,u,sm),X=unit(sub(f.P(ub,sm),f.P(ua,sm)));
    if(d!==null){const c=[[ua,lo[0]],[ub,lo.at(-1)],[ub,hi.at(-1)],[ua,hi[0]]].filter(([x,s])=>(inside(holes,f,x,s,seed)??2)>.82);if(c.length>2)quad(roof,'A2_clay',[...c,c.at(-1)].slice(0,4).map(([x,s])=>at(x,s,-.05)),N,[...c,c.at(-1)].slice(0,4).map(v=>mul(v,.42)),mul(bed,.55+.4*H(k,i,j,5)));continue;}
    const bend=cover?.42:.30,h=q=>wide&&q!==1?dish:0,nor=cols.map((_,q)=>unit(add(N,X,cols.length>2?[bend,0,-bend][q]*1.5:[bend,-bend][q]))),tn=cols.map((x,q)=>paint(x,lo[q],i,j,false)),tf=cols.map((x,q)=>mul(paint(x,hi[q],i,j,false),detail>1?1:.72)),q0=H(k,i,j,2)*4;
    const L=cols.map((x,q)=>at(x,lo[q],lip+h(q))),U=cols.map((x,q)=>at(x,hi[q],h(q))),Q=calmAt(k,i,j),uv=(x,s)=>[Q[0]+.006+(x-ua)*.05,Q[1]+.005+(s-s0)*.05/(detail>1?3:detail?2:1)];
    for(let q=0;q<cols.length-1;q++)quad(roof,T,[L[q],L[q+1],U[q+1],U[q]],[nor[q],nor[q+1],nor[q+1],nor[q]],[uv(cols[q],s0),uv(cols[q+1],s0),uv(cols[q+1],s1),uv(cols[q],s1)],[tn[q],tn[q+1],tf[q+1],tf[q]]);
    if(!detail||!j){const drop=j?.012:tongue?.10:.055,out=unit(sub(f.P(u,lowS(u,s0)),f.P(u,lowS(u,s0)+.1))),F=unit(add(mul(out,.9),[0,1,0],j?.35:.1)),D=cols.map((x,q)=>add(at(x,lo[q],h(q)*(j?1:.6)-drop+(j?0:lip*.4)),[0,0,0]));
      for(let q=0;q<cols.length-1;q++)quad(roof,T,[D[q],D[q+1],L[q+1],L[q]],F,[[0,0],[.1,0],[.1,.03],[0,.03]].map(v=>add([...v,0],[q0,q0,0]).slice(0,2)),mul(tn[q],j?1.10:tongue?1.35:1));}
  }
  // The rows of round tiles; where they slid off, the clay they were bedded in.
  if(cover)for(let i=0;i<=n;i++){const u=clamp(f.u0+i*g,f.u0+.05,f.u1-.05),a=f.lo(u),L=f.hi(u);if(L-a<.10)continue;
    const spot=s=>[f.P(u,s),normalOf(f,u,s),unit(sub(f.P(u+.05,s),f.P(u-.05,s)))],gone=s=>torn(slip,f,u,s,i)||holes.length&&inside(holes,f,u,s,seed)!==null,start=Math.max(a-(a?0:.035),0);
    const long=at(u,0,0);void long;
    coverRun(roof,d=>spot(d),L,{r,step:course*(detail>1?4:detail?2:1),tint:(s,j)=>paint(u,s,i,j,true),detail,loose:detail?0:wear,seed:k*3+i,cap:a<.01?cap:null,capTint:cap==='lime'?mul(white,.42+.25*H(k,i,8)):paint(u,.05,i,99,true),from:start,skip:s=>gone(s)});
    if(slip.length||holes.length){const st=detail>1?.9:.45;for(let s=start;s<L-.1;s+=st){if(!torn(slip,f,u,s+st/2,i)||holes.length&&inside(holes,f,u,s+st/2,seed)!==null)continue;const [A,,X]=spot(s),[B]=spot(Math.min(L,s+st)),N=normalOf(f,u,s),v=mul(bed,.62+.38*H(k,i,s));const P=(p,a,h)=>add(add(p,X,a*r*1.25),N,h);
      quad(roof,'A2_clay',[P(A,1,.004),P(A,0,.034),P(B,0,.034),P(B,1,.004)],unit(add(N,X,.5)),[[u,s],[u+.1,s],[u+.1,s+st],[u,s+st]].map(v=>mul(v,.5)),v);quad(roof,'A2_clay',[P(A,0,.034),P(A,-1,.004),P(B,-1,.004),P(B,0,.034)],unit(add(N,X,-.5)),[[u,s],[u+.1,s],[u+.1,s+st],[u,s+st]].map(v=>mul(v,.5)),v);
      // One in five lies where it stopped, across the row.
      if(!detail&&H(k,i,s,4)<.22){const c=add(add(A,X,.12*(H(i,s)-.5)),N,.05),w=(H(i,s,3)-.5)*1.6,dir=unit(sub(B,A)),D=unit(add(mul(dir,Math.cos(w)),X,Math.sin(w))),Y=cross(N,D);coverRun(roof,d=>[add(c,D,d),N,Y],.30,{r,step:.30,tint:()=>paint(u,s,i,77,true),seed:i});}}}
  }
}
// The boards seen from below, and what a hole shows round its edge.
function underside(m,f,age,seed,shade,off=-.12){const holes=age.holes??[],step=holes.length?.42:.95,nu=Math.max(2,Math.round((f.u1-f.u0)/step)),nv=Math.max(2,Math.round(f.max/step));
  const p=(i,j)=>{const u=lerp(f.u0+.03,f.u1-.03,i/nu),lo=f.lo(u),hi=f.hi(u);return [u,lerp(Math.min(hi,lo+.03),hi,j/nv)];};
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const c=[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],mid=[(c[0][0]+c[2][0])/2,(c[0][1]+c[2][1])/2],d=holes.length?inside(holes,f,...mid,seed):null;if(d!==null&&d<.90)continue;
    quad(m,'A2_wood',c.map(([u,s])=>add(f.P(u,s),[0,1,0],off)),mul(normalOf(f,...mid),-1),c.map(([u,s])=>[.42+.28*Math.abs((u*.9)%2-1)*.9,s*.5]),[.55*shade,.38*shade,.28*shade]);
    if(d!==null)quad(m,'A2_wood',c.map(([u,s])=>add(f.P(u,s),[0,1,0],off+.035)),normalOf(f,...mid),c.map(([u,s])=>[.42+.28*Math.abs((u*.9)%2-1)*.9,s*.5]),[.42*shade,.34*shade,.27*shade]);}}

// ------------------------------------------------------------------- 마루
// Flat tiles laid up in courses with a round row on top. stack | lime | half | low
export function ridgeLine(roof,pts,{layers=4,w=.13,h=.046,style='stack',end='mask',gone=null,r=.078},tint,seed,detail=0){
  const parts=[];let run=[];for(let i=0;i<pts.length;i++){if(gone&&gone(i/(pts.length-1))){if(run.length>1)parts.push(run);run=[];}else run.push(pts[i]);}if(run.length>1)parts.push(run);
  for(const line of parts){const whole=line.length===pts.length;let L=0;const D=[0];for(let i=1;i<line.length;i++)D.push(L+=len(sub(line[i],line[i-1])));
    const strip=(y,hw,hh,name,col)=>sweep(roof,name,line.map(p=>add(p,[0,y+hh,0])),{up:[0,1,0],ring:bar4,soft:false,size:()=>[hw,hh],uv:(u,l)=>[u*.7+y*3,l*.6+y*5],tint:col,caps:{name,cell:[.5,.5,.06,.06],tint:col(0,0,line[0])}});let y=0;
    const dark=(l)=>(t,j,p)=>mul(tint(p),(.74+.34*H(seed,l,Math.round(t*(line.length-1))))*(j<2?.72:1));
    if(detail<2&&w>.10)strip(-.13,w*.72,.07,'A2_clay',()=>mul(bed,.55));
    if(style==='lime'){const H0=layers*h;strip(0,w,H0/2,'A2_cloth',(t,j,p)=>mul(white,(j<2?.9:1)*(.82+.34*noise(p[0]*1.7+seed,p[1]*4,p[2]*1.7))));y=H0;if(detail<2){strip(y,w*1.18,h*.42,T,dark(3));y+=h*.84;}}
    else if(style==='half'&&detail<2){strip(0,w*1.1,h*.5,T,dark(1));strip(h,w,h*.5,T,dark(2));y=h*2;const rr=w*.98,n=Math.max(2,Math.round(L/(rr*2)));strip(y,w*.55,rr*.5,'A2_clay',()=>mul(bed,.52));
      for(let i=0;i<n;i++){const d=(i+.5)*L/n;let q=1;while(q<D.length-1&&D[q]<d)q++;const a=line[q-1],b=line[q],p=mix(a,b,(d-D[q-1])/(D[q]-D[q-1])),x=unit(sub(b,a)),z=[-x[2],0,x[0]];for(const s of [1,-1]){const c=add(add(p,[0,y,0]),z,s*w*.62),o=mul(z,s),v=tint(p),mid=roof.vertex(T,add(c,o,.01),o,[i*.3,.2],mul(v,.45)),e=range(6,k=>{const A=Math.PI*k/5;return roof.vertex(T,add(add(add(c,x,Math.cos(A)*rr),[0,Math.sin(A)*rr,0]),o,.028),unit(add(o,[0,1,0],.4)),[i*.3+Math.cos(A)*.05,.2+Math.sin(A)*.05],mul(v,1.16));});for(let k=0;k<5;k++){const P=i=>roof.part(T).position.slice(i*3,i*3+3),f=[mid,e[k],e[k+1]];roof.face(T,...(dot(cross(sub(P(f[1]),P(f[0])),sub(P(f[2]),P(f[0]))),o)>0?f:[f[0],f[2],f[1]]));}}}
      y+=rr;strip(y,w*1.12,h*.5,T,dark(4));y+=h;}
    else if(detail){strip(0,w,layers*h/2,T,dark(1));y=layers*h;}
    else for(let l=0;l<layers;l++){strip(y,w*(l%2?1.13:.97),h*.5,T,dark(l));y+=h;}
    const at=d=>{let q=1;while(q<D.length-1&&D[q]<d)q++;const t=(d-D[q-1])/(D[q]-D[q-1]||1),x=unit(sub(line[q],line[q-1])),z=unit(cross([0,1,0],x));return [add(mix(line[q-1],line[q],clamp(t,-.2,1.2)),[0,y+.022,0]),[0,1,0],z];};
    coverRun(roof,at,L,{r:Math.max(r,w*.62),step:detail>1?2.4:detail?.9:.36,tint:(d,j)=>mul(tint(at(d)[0]),.9+.3*H(seed,j,4)),detail:detail>1?2:1,seed});
    if(end!=='none')for(const [a,b,own] of [[line[0],line[1],line[0]===pts[0]],[line.at(-1),line.at(-2),line.at(-1)===pts.at(-1)]]){if(!own)continue;const d=unit(sub(a,b)),name=end==='lime'?'A2_cloth':T,q=rng(seed+7),hh=(y+.10)/2;if(end==='lime')block(roof,q,add(add(a,d,.02),[0,hh,0]),[w*.95,hh,.035],{name,yaw:Math.atan2(d[0],d[2]),bevel:.45,rough:0,chips:0,n:[1,1,1],faces:14,tint:()=>mul(white,.62)});
      else block(roof,q,add(add(a,d,.02),[0,hh*1.06,0]),[w*1.18,hh*1.12,.035],{name,yaw:Math.atan2(d[0],d[2]),bevel:.45,rough:0,chips:0,n:[1,1,1],faces:14,tint:()=>mul(tint(a),1.12)});}}
}

// ------------------------------------------------------------- 돌·널·굴피
// Plates of any stuff, course over course. Each is a top, a lower edge and two sides.
function plateFace(roof,f,{name='A2_wood',size=[.24,.42],row=.42,over=.16,thick=.030,ragged=.10,twist=.05,tints,curl=0},age,seed,detail){
  const n=Math.ceil(f.max/row),k=f.no*13+seed,holes=age.holes??[],col=painter(f,{...age,base:[1,1,1],spread:0,odd:0},seed);
  for(let j=0;j<n;j++){let u=f.u0-.02-.12*H(k,j),i=0;while(u<f.u1-.02){let w=lerp(...size,H(k,j,i))*(detail>1?2.6:detail?1.6:1);if(f.u1-u-w<size[0]*.5)w=f.u1+.03-u;const m=clamp(u+w/2,f.u0+.01,f.u1-.01),a0=f.lo(m),L=f.hi(m),j0=(H(k,j,i,1)-.5)*2*ragged*row,s0=Math.max(a0-(j?0:.06),j*row+j0+(j?0:-.04)),s1=Math.min(L+.02,(j+1)*row+over);i++;
      if(s1-s0>.10&&s0<L-.02&&!(holes.length&&inside(holes,f,m,(s0+s1)/2,seed)!==null)&&!torn(age.slips,f,m,(s0+s1)/2,i)){
        const N=normalOf(f,m,(s0+s1)/2),X=unit(sub(f.P(m+.05,s0),f.P(m-.05,s0))),tw=(H(k,j,i,2)-.5)*2*twist,th=thick*lerp(.75,1.35,H(k,j,i,3)),hw=w/2*.985,lift=th*1.6+curl*H(k,j,i,8),bot=f.P(m,s0),up=f.P(m,s1),dir=unit(sub(up,bot)),e=[-1,1].map(q=>[add(add(add(bot,X,q*hw),dir,q*hw*tw),N,lift),add(add(add(up,X,q*hw),dir,q*hw*tw),N,th*.6)]),t=tints(H(k,j,i,4),H(k,j,i,5)),c0=mul(t,1),shade=[0,1].map(q=>{const p=col(m,q?s1:s0,i,j,true),b=1/1.06;return t.map((v,z)=>v*p[z]*b*(q?.74:1));}),out=unit(sub(bot,up)),q0=H(k,j,i,6);void c0;
        const uv=name==='A2_wood'?(a,b)=>[.012+.34*(H(k,j,i,7)*.45+a*Math.min(.5,w*.9)),q0*3+b*.52*(s1-s0)]:name==='A2_bark'?(a,b)=>[q0+a*w*.8,q0+b*(s1-s0)*.8]:(a,b)=>[q0*3+a*w*.6,q0+b*(s1-s0)*.6];
        const cut=name==='A2_stone'&&!detail?[.10+.25*H(k,j,i,11),.10+.25*H(k,j,i,12)]:null;
        if(cut){const L0=mix(e[0][0],e[0][1],.22*cut[0]*3),R0=mix(e[1][0],e[1][1],.22*cut[1]*3),A=mix(e[0][0],e[1][0],cut[0]),B=mix(e[1][0],e[0][0],cut[1]),ids=[[A,cut[0],0],[B,1-cut[1],0],[R0,1,.2],[e[1][1],1,1],[e[0][1],0,1],[L0,0,.2]].map(([p,a,b])=>roof.vertex(name,p,N,uv(a,b),shade[b>.5?1:0])),P=q=>roof.part(name).position.slice(ids[q]*3,ids[q]*3+3),ok=dot(cross(sub(P(1),P(0)),sub(P(2),P(0))),N)>0;roof.face(name,...(ok?ids:ids.toReversed()));
          for(const [a,b] of [[L0,A],[A,B],[B,R0]])quad(roof,name,[add(a,N,-lift),add(b,N,-lift),b,a],unit(add(add(out,X,a===L0?-.7:b===R0?.7:0),N,.3)),[[0,0],[.1,0],[.1,.03],[0,.03]].map(v=>[v[0]+q0,v[1]+q0]),mul(shade[0],1.12));}
        else{const flat=[e[0][0],e[1][0],e[1][1],e[0][1]];quad(roof,name,flat,N,[uv(0,0),uv(1,0),uv(1,1),uv(0,1)],[shade[0],shade[0],shade[1],shade[1]]);
          quad(roof,name,[add(flat[0],N,-lift),add(flat[1],N,-lift),flat[1],flat[0]],out,[uv(0,0),uv(1,0),uv(1,.06),uv(0,.06)],mul(shade[0],.78));
          if(!detail)for(const q of [0,1])quad(roof,name,[add(e[q][0],N,-lift),add(e[q][1],N,-th),e[q][1],e[q][0]],mul(X,q?1:-1),[uv(0,0),uv(0,1),uv(.05,1),uv(.05,0)],mul(shade[0],.6));}}
      u+=w*lerp(.96,1.0,H(k,j,i,9));}}
}
// Stones and poles that hold a light roof down.
export function weights(roof,f,q,{poles=0,stones=6,lift=.08}){
  for(let i=0;i<poles;i++){const s=lerp(.35,f.max-.35,poles>1?i/(poles-1):.5),e=u=>add(f.P(u,Math.min(s,f.hi(u)-.02)),normalOf(f,u,s),lift+.05);pole(roof,q,range(5,k=>e(lerp(f.u0+.12+q()*.2,f.u1-.12-q()*.2,k/4))),.042,.034,{kind:'grey',sides:5,dark:.82,step:2,knots:.08});}
  for(let i=0;i<stones;i++){const u=lerp(f.u0+.3,f.u1-.3,(i+.2+.6*q())/stones),row=poles?(i%poles)/(Math.max(1,poles-1)):q(),s=clamp(lerp(.35,f.max-.35,row)+(poles?.10:0),.15,f.hi(u)-.2);if(s<f.lo(u))continue;stoneOn(roof,f,q,u,s,lift);}
}
export const stoneOn=(roof,f,q,u,s,lift=.05,r=1)=>block(roof,q,add(f.P(u,s),normalOf(f,u,s),lift+.05),[.13*r*q.in(.8,1.3),.07*r*q.in(.8,1.2),.10*r*q.in(.8,1.3)],{yaw:q()*6,bevel:.5,chips:4,rough:.06,n:[1,1,1],faces:18,dark:q.in(.8,1.15),moss:.15});

// ------------------------------------------------------------------- 덧댄 것
/** Straw, mats or boards over a leak: u0..u1 along the eave, s0..s1 up it. */
export function patchOn(roof,f,q,{u,s,kind='mat',lift=.13,stones=4,tint=null,ropes=0},seed,detail=0){
  const nu=detail?3:7,nv=detail?2:5,name=kind==='straw'?'A2_thatch':'A2_straw',S=q()*9,col=tint??(kind==='straw'?straw.dry:[.40,.41,.42]);
  const P=(a,b)=>{const rag=kind==='straw'?.16:.05,x=lerp(u[0],u[1],a)+(a===0||a===1?rag*(noise(b*5+S,a*3,1)-.5):0),y=lerp(s[0],s[1],b)+(b===0?rag*(noise(a*9+S,2,2)-.5)*2:b===1?rag*(noise(a*7+S,4,2)-.5):0),e=Math.min(a,1-a,b,1-b);return add(f.P(x,Math.min(y,f.hi(x))),normalOf(f,x,y),lift*(e<=0?.42:1)+(e<=0?0:.04*(noise(a*4+S,b*4,3)-.5)));};
  const ids=range(nv+1,j=>range(nu+1,i=>{const a=i/nu,b=j/nv,p=P(a,b),N=normalOf(f,lerp(u[0],u[1],a),lerp(s[0],s[1],b)),v=(.72+.4*noise(a*6+S,b*5,6))*(b===0?.8:1);return roof.vertex(name,p,N,kind==='straw'?[lerp(u[0],u[1],a)*.6,lerp(s[0],s[1],b)*.6]:[lerp(s[0],s[1],b)*.5,lerp(.19,.57,(a*2.2)%1)],col.map(c=>c*v));}));
  const at=k=>roof.part(name).position.slice(k*3,k*3+3);for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const c=[ids[j][i],ids[j][i+1],ids[j+1][i+1],ids[j+1][i]],ok=cross(sub(at(c[1]),at(c[0])),sub(at(c[2]),at(c[0])))[1]>0;roof.face(name,...(ok?c:c.toReversed()));}
  // Its edge has a thickness that casts a line on the tiles.
  if(detail<2)for(const [A,B] of [[[0,0],[1,0]],[[1,0],[1,1]],[[0,1],[0,0]]]){const n=detail?2:5;for(let i=0;i<n;i++){const a=mix([...A,0],[...B,0],i/n),b=mix([...A,0],[...B,0],(i+1)/n),p=P(a[0],a[1]),r=P(b[0],b[1]),N=normalOf(f,(u[0]+u[1])/2,s[0]),mid=P(.5,.5),out=unit(sub(mix(p,r,.5),mid));quad(roof,name,[add(p,N,-lift*.42),add(r,N,-lift*.42),r,p],out,[[0,.2],[.1,.2],[.1,.25],[0,.25]],col.map(c=>c*.55));}}
  if(ropes&&!detail)for(let i=0;i<ropes;i++){const x=lerp(u[0]+.2,u[1]-.2,ropes>1?i/(ropes-1):.5);cordOn(roof,range(5,k=>{const y=lerp(s[0]-.15,s[1],k/4);return add(f.P(x,clamp(y,.0,f.hi(x))),normalOf(f,x,y),lift+.03);}));}
  if(detail<2)for(let i=0;i<stones;i++){const a=(i+.5)/stones,x=lerp(u[0]+.1,u[1]-.1,a),y=i%2?lerp(s[0],s[1],.80):lerp(s[0],s[1],.16);stoneOn(roof,f,q,x,y,lift,.9);}
}
// A rope lying on something: three visible sides are enough.
export const cordOn=(m,pts,r=.020,tint=[.70,.66,.54])=>sweep(m,'A2_straw',pts,{up:null,ring:[[1,-.6],[0,1.1],[-1,-.6]],soft:true,size:()=>r,uv:(u,l)=>[l*.5,.93+.05*u],tint:()=>tint});
/** Grass, and the little spires of rock pine, where silt gathers. */
export function growth(roof,f,q,{u,s,r=.6,n=10,kind='grass'}){
  for(let i=0;i<n;i++){const x=clamp(u+(q()+q()-1)*r,f.u0+.1,f.u1-.1),y=clamp(s+(q()+q()-1)*r*.8,.08,f.hi(x)-.1),p=f.P(x,y),N=unit(add(normalOf(f,x,y),[0,1.2,0])),h=kind==='pine'?q.in(.10,.22):q.in(.16,.40),k=kind==='pine'?1:3;
    for(let b=0;b<k;b++){const a=q()*TAU,w=kind==='pine'?.034:.022,side=[Math.cos(a)*w,0,Math.sin(a)*w],o=[Math.cos(a+1.5)*.05*b,0,Math.sin(a+1.5)*.05*b],top=add(add(add(p,o),N,h*q.in(.7,1)),[q.in(-.10,.10)*(k>1?1:.1),0,q.in(-.10,.10)*(k>1?1:.1)]),t=kind==='pine'?[.9,.62,.40]:mix([.62,.70,.26],[1,.86,.40],q()*.8);
      if(kind==='pine'){const c=range(3,e=>add(add(p,o),[Math.cos(a+e*TAU/3)*w,.03,Math.sin(a+e*TAU/3)*w]));for(let e=0;e<3;e++){const A=c[e],B=c[(e+1)%3],nn=unit(cross(sub(B,A),sub(top,A))),flip=dot(nn,sub(A,p))<0,v=[A,B,top].map((g,z)=>roof.vertex('A2_moss',g,flip?mul(nn,-1):nn,[z*.1,.3],z===2?t:mul(t,.6)));roof.face('A2_moss',...(flip?[v[0],v[2],v[1]]:v));}}
      else for(const z of [1,-1]){const v=[add(add(p,o),side,-1),add(add(p,o),side),top].map((g,e)=>roof.vertex('A2_moss',g,[0,1,0],[e*.05,.2],e===2?t:mul(t,.5)));roof.face('A2_moss',...(z>0?v:[v[0],v[2],v[1]]));}}}
}

// ---------------------------------------------------------------- the shape
/** Slopes of a roof with its ridge along x. hip 0 맞배, hip>0 팔작, all:true 우진각, single 부섭(높은 쪽 -z). */
export function shapeOf({W,D,eave,top,back=D,hip=0,all=false,single=false,lift=.10,sag=0,settle=.02,seed=1,belly=.44}){
  const G=all?Math.max(.05,W-hip):hip?W-hip:W,zg=hip&&!all?D*.46:0,rise=top-eave,prof=t=>eave+rise*((1-t)*(1-belly)+(1-t)**2*belly);
  const corner=(x,z)=>lift*(Math.min(1.05,Math.abs(x)/W)**5)*(Math.min(1.05,Math.abs(z)/(z<0?back:D))**3),drop=(x,z,y)=>y-sag*(1-Math.min(1,(x/W)**2))*lerp(.45,1,clamp((y-eave)/rise))+settle*2*(fbm(x*.55+seed,z*.55,seed,2)-.5);
  const front=(x,z)=>drop(x,z,single?lerp(top,eave,clamp((z+back)/(D+back),0,1.06)):prof(Math.min(1.06,Math.abs(z)/(z<0?back:D)))+corner(x,z)),side=(x,z)=>{const u=clamp((Math.abs(x)-G)/Math.max(.01,W-G),0,1.06);return drop(x,z,prof(lerp(zg,D,u)/D)+corner(x,z));};
  const out=(x,d)=>d*(1+(hip?.035:.012)*(Math.abs(x)/W)**5),past=z=>W*(1+.02*(Math.abs(z)/D)**5),hipZ=x=>!hip||Math.abs(x)<=G?0:lerp(zg,D,(Math.abs(x)-G)/(W-G)),faces=[];
  const slope=(name,u0,u1,hi,P)=>{const f={name,no:faces.length+1,u0,u1,lo:()=>0,hi,P};f.max=Math.max(...range(21,i=>hi(lerp(u0,u1,i/20))));faces.push(f);return f;};
  if(single)slope('front',-W,W,()=>D+back,(x,s)=>{const z=D-s;return [x,front(x,z),z];});
  else for(const [name,s,d] of [['front',1,D],['back',-1,back]])slope(name,-W,W,x=>out(x,d)-hipZ(x)*d/D,(x,v)=>{const z=s*(out(x,d)-v);return [x,front(x,z),z];});
  if(hip)for(const [name,s] of [['right',1],['left',-1]])slope(name,-D,D,z=>past(z)-lerp(G,W,Math.max(0,(Math.abs(z)-zg)/(D-zg))),(z,v)=>{const x=s*(past(z)-v);return [x,side(x,z),z];});
  return {faces,face:n=>faces.find(f=>f.name===n),front,side,G,zg,W,D,back,eave,top,rise,hip,all,single,hipZ,out,past};
}

/**
 * One roof, laid. `out` {roof,frame,ends}: the skin goes to roof; the timber to frame.
 * skin 'tile' | 'plate'; see `laying` for ready rows. detail 0..2.
 */
export function layRoof(out,q,shape,{skin='tile',lay={},age={},ridge={},verge='ridge',rafters=true,gable='boards',shade=1,seed=1,detail=0,rafter=.44,ridgeTint=null,wall=null}={}){
  const {roof,frame:wood,ends}=out,{faces,front,G,zg,W,D,back,eave,top,hip,all,single,hipZ}=shape,far=detail>0,frame=far?new Model():wood,under=frame;
  for(const f of faces){if(skin==='tile')tileFace({roof,under},f,lay,age,seed,detail);else plateFace(roof,f,lay,age,seed,detail);if(!far)underside(under,f,age,seed,shade);}
  const base=mul(ridgeTint??age.base??fired.slate,1.05),tint=p=>{let c=mul(base,.86+.32*noise(p[0]*1.4+seed,p[1]*3,p[2]*1.4));if(age.lichen)c=mix(c,[.66,.67,.55],age.lichen*.8*smooth(noise(p[0]*1.1+seed,2,p[2]),.45,.7));if(age.moss)c=mix(c,mossy,age.moss*.5*smooth(noise(p[0]*1.9+seed,5,p[2]*1.9),.55,.75));return c;};
  const seg=detail>1?5:9,over=hip?.12:.02,crown=ridge.curve??.14;
  if(skin==='tile'||ridge.on){
    if(!single)ridgeLine(roof,range(seg,i=>{const x=lerp(-G-over,G+over,i/(seg-1)),X=clamp(x,-G,G);return [x,front(X,0)+(hip&&!all?0:0)+crown*(Math.abs(x)/G)**3+.01,0];}),{layers:4,...ridge},tint,seed,detail);
    if(hip){const side={layers:2,w:.095,h:.05,style:ridge.style==='lime'?'lime':'stack',r:.07,end:ridge.end??'mask',...ridge.side};for(const sx of [-1,1])for(const s of [1,-1]){if(!all)ridgeLine(roof,range(4,i=>{const z=lerp(.12,zg+.10,i/3);return [sx*(G-.02),front(G,z)+.02,s*z];}),side,tint,seed+3,detail);
      ridgeLine(roof,range(detail>1?3:6,i=>{const u=lerp(all?.04:0,.97,i/(detail>1?2:5)),x=lerp(G,W,u),z=lerp(zg,D,u);return [sx*x,front(x,z)+.03+.08*u**5,s*z];}),side,tint,seed+5,detail);}}
    else if(!single&&verge==='ridge')for(const sx of [-1,1])for(const [s,d] of [[1,D],[-1,back]])if(!openEnd(shape,age,seed,sx,s))ridgeLine(roof,range(detail>1?3:5,i=>{const z=lerp(.10,d*.97,i/(detail>1?2:4));return [sx*(W-.10),front(W*.985,s*z)+.03,s*z];}),{layers:1,w:.09,h:.06,r:.075,end:ridge.end??'mask'},tint,seed+9,detail);
  }
  if(far)return shape;
  // The gable: boards that hang below the verge (풍판), or a small face over the hip.
  if(hip&&!all)for(const sx of [-1,1]){const x=sx*(G-.16),n=8,b=eave+(top-eave)*((1-zg/D)*.56+(1-zg/D)**2*.44)-.02;if(gable==='plaster'){const N=[sx,0,0],P=range(7,i=>{const z=lerp(-zg,zg,i/6);return [x,front(G*.6,z)-.08,z];});for(let i=0;i<6;i++)quad(wood,'A2_clay',[[x,b-.1,P[i][2]],[x,b-.1,P[i+1][2]],P[i+1],P[i]],N,[[0,0],[.3,0],[.3,.3],[0,.3]].map(v=>[v[0]+i*.3,v[1]]),[.95*shade,.90*shade,.80*shade]);}
    else for(let i=0;i<n;i++){const z=lerp(-zg,zg,(i+.5)/n),y=front(G*.6,z)-.10;if(y-b>.08)beam(wood,q,[x,b-.12,z],[x,y,z],zg*2/n*.97,.035,{up:[sx,0,0],kind:'brown',dark:.62*shade,step:2});}}
  if(!hip&&!single&&rafters)for(const sx of [-1,1])for(const [s,d] of [[1,D],[-1,back]]){if(openEnd(shape,age,seed,sx,s))continue;const e=t=>[sx*(W-.03),front(W,s*d*t)-.15,s*d*t];for(const [a,b] of [[0,.5],[.5,.99]])beam(ends??wood,q,e(a),e(b),.05,.27,{up:[sx,0,0],kind:'brown',dark:.85*shade,step:2});
    if(verge==='boards'){const n=5;for(let i=0;i<n;i++){const z=s*d*(i+.5)/n*.86,y=front(W,z)-.26;beam(wood,q,[sx*(W-.10),lerp(y,eave-.55,.86),z],[sx*(W-.10),y,z],d*.86/n*.97,.03,{up:[sx,0,0],kind:q()<.6?'brown':'grey',dark:.66*shade,step:3});}}}
  // Where the skin is gone one sees the pole the rafters hang from.
  if((age.holes??[]).length&&!hip&&!single&&age.bare!==1)pole(wood,q,range(4,i=>{const x=lerp(-W+.1,W-.1,i/3);return [x,front(x,0)-.34,0];}),.10,.095,{kind:'brown',sides:7,step:3,knots:.05,dark:.7*shade});
  // Rafters, and a square board along their ends.
  const holes=age.holes??[],reach=Math.min(D*.72,1.7),stick=(a,b)=>{pole(wood,q,[a,b],.052,.046,{kind:'brown',sides:4,knots:0,step:4,dark:.85*shade,caps:false});if(ends){const d=unit(sub(b,a));pole(ends,q,[add(b,d,-.12),add(b,d,.012)],.055,.050,{kind:'brown',sides:5,knots:0,step:1});}};
  if(rafters)for(const f of faces){const n=Math.round((f.u1-f.u0)/rafter),hole=holes.some(h=>h.face===f.name);for(let i=0;i<n;i++){const u=lerp(f.u0+.13,f.u1-.13,(i+.5)/n),L=f.hi(u);if(L<.35)continue;const s1=single?L-.1:hole?L-.08:Math.min(L-.05,reach),y=[0,-.185,0],pts=range(hole?3:2,k=>add(f.P(u,lerp(.10,s1,k/(hole?2:1))),y));for(let k=1;k<pts.length;k++){if(hole&&age.bare&&inside(holes,f,u,lerp(.10,s1,(k-.5)/2),seed)!==null&&H(seed,f.no,i,k)<age.bare)continue;stick(pts[k],pts[k-1]);}}
    if(!hole||f.fascia)sweep(wood,'A2_wood',range(9,i=>{const u=lerp(f.u0+.02,f.u1-.02,i/8);return add(f.P(u,.05),[0,-.085,0]);}),{up:[0,1,0],ring:bar4,soft:false,size:()=>[.028,.055],uv:(u,l)=>[.42+u*.05,l*.5],tint:()=>[.8*shade,.8*shade,.8*shade]});}
  return shape;
}

// --------------------------------------------------------------------- 초가
/**
 * Thatch over a rounded plan: courses of straw, a plaited ridge, ropes over all.
 * half: half length of the ridge. net 'diamond' | 'rows' | 'stones'. fresh: upper part laid anew, 0..1.
 */
export function layStraw(out,q,{W,D,eave,top,half=W*.55,corner=.9,thick=.30,sag=.05,at=[0,0,0]},{base=straw.grey,crown=null,fresh=0,moss=0,ruts=.5,net='diamond',bald=[],lump=.05,ropeTint=[.42,.42,.38]},seed,detail=0){
  const m=out.roof,wood=out.frame,step=detail>1?.95:detail?.62:.36,rows=detail>1?3:detail?5:8,rise=top-eave,c=Math.min(corner,W-.1,D-.1),o=[];
  // Outline, walked with the roof on the left.
  const arc=(cx,cz,a0)=>{const n=detail>1?2:detail?3:5;for(let i=0;i<=n;i++){const a=a0+Math.PI/2*i/n;o.push([cx+Math.cos(a)*c,cz+Math.sin(a)*c]);}},line=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/step));for(let i=1;i<n;i++)o.push([lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n)]);};
  arc(W-c,D-c,0);line([W-c,D],[-W+c,D]);arc(-W+c,D-c,Math.PI/2);line([-W,D-c],[-W,-D+c]);arc(-W+c,-D+c,Math.PI);line([-W+c,-D],[W-c,-D]);arc(W-c,-D+c,Math.PI*1.5);line([W,-D+c],[W,D-c]);
  const n=o.length,run=[0];for(let i=1;i<=n;i++)run.push(run[i-1]+Math.hypot(o[i%n][0]-o[i-1][0],o[i%n][1]-o[i-1][1]));
  const P=(i,t,h=0)=>{const [x,z]=o[((i%n)+n)%n],R=clamp(x,-half,half),px=lerp(x,R,t),pz=lerp(z,0,t),a=run[((i%n)+n)%n],rut=ruts*.07*smooth(noise(a*1.5+seed,1,1),.45,.75)*(1-t),y=eave+rise*(t*1.18-.18*t*t)-sag*(1-(px/W)**2)*(.4+.6*t)+lump*2*(fbm(px*.8+seed,pz*.8,seed,2)-.5)-rut;return [at[0]+px,at[1]+y+h,at[2]+pz];};
  const N=(i,t)=>{const v=unit(cross(sub(P(i+1,t),P(i-1,t)),sub(P(i,Math.min(1,t+.05)),P(i,t-.05))));return v[1]<0?mul(v,-1):v;};
  const col=(i,t,j)=>{const a=run[((i%n)+n)%n],p=P(i,t),v=(.80+.30*noise(a*2.1,t*7,seed)+.10*(H(seed,i,j)-.5)),cut=1-fresh+.10*(noise(a*.9,3,seed)-.5);let k=mix(base,straw.rot,ruts*.8*smooth(noise(a*1.5+seed,1,1),.42,.72)*(1-t));if(fresh&&t>cut)k=crown??straw.gold;for(const b of bald){const d=Math.hypot(p[0]-at[0]-b.x,p[2]-at[2]-b.z)/b.r+.5*(noise(p[0]*2,p[2]*2,seed)-.5);k=mix(straw.rot,k,smooth(d,.6,1.1));}
    if(moss)k=mix(k,[.30,.36,.16],moss*smooth(noise(a*.8+seed,t*3,8)*.7+(1-t)*.25+(p[2]<at[2]?.18:0),.50,.78));return k.map(x=>x*v*(net==='lines'?(j%2?.95:1.02)*(i%2?.93:1.03):1));};
  const uv=(i,t)=>[run[i]*.42,t*D*.55];
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const t1=(j+1)/rows,lo=k=>Math.max(0,(j+(j&&!detail?.20*(H(seed,k%n,j)-.5)+.34*(noise(run[k%n]*.8,j*3,seed)-.5):0))/rows),lip=detail>1?0:.030,a=P(i,lo(i),lip),b=P(i+1,lo(i+1),lip),d=P(i+1,t1),e=P(i,t1);
    if(len(sub(a,b))+len(sub(d,e))<.02)continue;const na=N(i,lo(i)),nb=N(i+1,lo(i+1)),nd=N(i+1,Math.min(.96,t1)),ne=N(i,Math.min(.96,t1));
    quad(m,'A2_thatch',[a,b,d,e],[na,nb,nd,ne],[uv(i,lo(i)),[run[i+1]*.42,lo(i+1)*D*.55],[run[i+1]*.42,t1*D*.55],uv(i,t1)],[col(i,lo(i),j),col(i+1,lo(i+1),j),mul(col(i+1,t1-.02,j),.86),mul(col(i,t1-.02,j),.86)]);
    if(j&&detail<2)quad(m,'A2_thatch',[P(i,lo(i),-.01),P(i+1,lo(i+1),-.01),b,a],unit(add(N(i,lo(i)),[0,-.4,0])),[uv(i,0),[run[i+1]*.42,0],[run[i+1]*.42,.06],uv(i,.06)],mul(col(i,lo(i),j),.70));}
  // The cut edge, and the dark underneath.
  for(let i=0;i<n;i++){const inn=(k,f,y)=>{const p=P(k,0),x=p[0]-at[0],z=p[2]-at[2];return [at[0]+x*(1-f/W),p[1]+y,at[2]+z*(1-f/D)];},hang=.05*(H(seed,i,99)-.5),a=P(i,0,.030),b=P(i+1,0,.030),c1=inn(i+1,.10,-thick-hang),d=inn(i,.10,-thick-hang),out_=unit([a[0]-at[0],0,(a[2]-at[2])*W/D]);
    quad(m,'A2_thatch',[d,c1,b,a],unit(add(out_,[0,.15,0])),[uv(i,0),[run[i+1]*.42,0],[run[i+1]*.42,.2],uv(i,.2)],[mul(col(i,0,0),.42),mul(col(i+1,0,0),.42),mul(col(i+1,0,0),.92),mul(col(i,0,0),.92)]);
    quad(m,'A2_thatch',[inn(i,1.25,.10),inn(i+1,1.25,.10),c1,d],[0,-1,0],[uv(i,.5),[run[i+1]*.42,.5],[run[i+1]*.42,0],uv(i,0)],mul(straw.rot,.6));}
  // 용마름: plaited, thick, its ends turned down.
  {const seg=detail>1?5:detail?9:21,e=half+.22,c0=fresh?(crown??straw.gold):mix(base,straw.dry,.4),y=x=>{const X=clamp(x,-half,half);return at[1]+eave+rise-sag*(1-(X/W)**2)+.05-.22*smooth(Math.abs(x),half*.86,e)+lump*2*(fbm(X*.8+seed,seed*0,seed,2)-.5);};
    sweep(m,'A2_thatch',range(seg,i=>{const x=lerp(-e,e,i/(seg-1));return [at[0]+x,y(x),at[2]];}),{up:[0,1,0],ring:[[1,-1.9],[.55,.45],[0,1],[-.55,.45],[-1,-1.9]],soft:true,size:t=>[.30+(detail?0:.03*(Math.round(t*(seg-1))%2)),.13],uv:(u,l)=>[l*.5,u*.5],tint:(t,j)=>mul(c0,(Math.round(t*(seg-1))%2?.78:1.02)*(j===2?1.08:.86)),caps:{name:'A2_thatch',cell:[.5,.5,.1,.1],tint:mul(c0,.5)}});}
  if(detail>1)return {eave,top};
  // Ropes: rows round the roof, and lines over it.
  const on=(i,t)=>P(i,t,.075),every=detail?2:1,tie=(pts)=>cordOn(m,pts,detail?.022:.019,ropeTint);
  if(net!=='stones')for(const t of net==='rows'?[.10,.30,.50,.70,.88]:[.12,.62])tie(range(Math.floor(n/2/every)*1+1,k=>on(k*2*every,t)));
  if(net==='diamond'){const sp=Math.max(3,Math.round(.95/step));for(let i=0;i<n;i+=sp)for(const d of [1,-1])if(!detail||d>0)tie(range(5,k=>{const t=k/4*.93;const ii=i+d*sp*1.5*t;const f=Math.floor(ii),u=ii-f;return mix(on(f,t),on(f+1,t),u);}));}
  else {const sp=Math.max(3,Math.round((net==='stones'?1.15:1.0)/step));for(let i=0;i<n;i+=sp){tie(range(5,k=>on(i,k/4*.93)));if(net==='stones'&&!detail){const a=P(i,0,.06),w=unit([a[0]-at[0],0,(a[2]-at[2])*W/D]),p=add(add(a,w,.02),[0,-thick*.85,0]);tie([a,add(a,w,.045),p]);block(m,q,add(p,[0,-.08,0]),[.075,.10,.075],{bevel:.5,chips:3,n:[1,1,1],faces:14,dark:q.in(.8,1.1),moss:.1});}}}
  // A pole under the eave that the ropes are tied to.
  if(!detail&&wood){for(const s of [1,-1])pole(wood,q,[[at[0]-W+c*.8,at[1]+eave-thick-.02,at[2]+s*(D-.16)],[at[0]+W-c*.8,at[1]+eave-thick-.02,at[2]+s*(D-.16)]],.035,.03,{kind:'grey',sides:5,step:9,knots:.05,dark:.75,caps:false});
    const nr=Math.round(W*2/.62);for(let i=0;i<nr;i++)for(const s of [1,-1]){const x=lerp(-W+.45,W-.45,(i+.5)/nr);pole(wood,q,[[at[0]+x,at[1]+eave-.06,at[2]+s*(D-1.5)],[at[0]+x,at[1]+eave-thick+.02,at[2]+s*(D-.14)]],.045,.038,{kind:'brown',sides:4,step:9,knots:0,dark:.7,caps:false});}}
  return {eave,top};
}

// -------------------------------------------------------------- ready rows
export const laying={
  // 관아: close rows of heavy tile, seals on their ends.
  court:{gap:.33,course:.30,r:.082,lip:.032,cap:'seal',tongue:true,loose:.002,wobble:.04},
  hall:{gap:.40,course:.34,r:.100,lip:.036,cap:'seal',tongue:true,loose:.002,wobble:.04},
  // 살림집: no seals; lime stops the ends.
  house:{gap:.37,course:.30,r:.072,cap:'lime',loose:.008,wobble:.14},
  tight:{gap:.29,course:.27,r:.062,lip:.026,cap:'lime',loose:.005,wobble:.10},
  broad:{gap:.50,course:.36,r:.092,lip:.034,cap:'open',loose:.008,wobble:.12,dish:.035},
  poor:{gap:.46,course:.27,r:.066,cap:'open',loose:.020,wobble:.30,dish:.030},
  // 암키와만: pans edge to edge, no round rows.
  pan:{gap:.30,course:.25,lip:.036,cover:false,dish:.052,wobble:.22},
  panWide:{gap:.38,course:.30,lip:.040,cover:false,dish:.060,wobble:.32},
  boards:{name:'A2_wood',size:[.22,.42],row:.52,over:.18,thick:.032,ragged:.12,twist:.05,tints:(a,b)=>b<.18?[.92,.70,.50]:mul([.92,.95,.98],.55+.45*a)},
  bark:{name:'A2_bark',size:[.55,1.0],row:.62,over:.14,thick:.026,ragged:.10,twist:.05,curl:.035,tints:(a,b)=>mul(b<.25?[.80,.70,.60]:[.66,.68,.70],.55+.45*a)},
  slab:{name:'A2_stone',size:[.34,.72],row:.40,over:.20,thick:.038,ragged:.16,twist:.10,tints:(a,b)=>mul(b<.2?[.72,.62,.52]:b<.4?[.46,.54,.60]:[.58,.61,.62],.60+.5*a)},
};

/** The same trade at another place: fn lays into fresh models, which then move. */
export function shifted(out,[dx,dy,dz],yaw,fn){const t={roof:new Model(),frame:new Model(),ends:out.ends?new Model():null},c=Math.cos(yaw),s=Math.sin(yaw),r=([x,y,z])=>[c*x+s*z,y,c*z-s*x],at=p=>add(r(p),[dx,dy,dz]),shape=fn(t);
  out.roof.add(t.roof,at,r);out.frame.add(t.frame,at,r);if(t.ends)out.ends.add(t.ends,at,r);return shape;}
/** Wall under a verge, from the roof line down to y0. x: where; s: the side it faces. */
export function gableFace(m,shape,x,s,y0,{reach=.86,tint=[.80,.75,.66],name='A2_clay',lower=null}={}){const n=8,zs=range(n+1,i=>lerp(-shape.back*reach,shape.D*reach,i/n)),X=clamp(x,-shape.W+.02,shape.W-.02),top=z=>shape.front(X,z)-.13,low=z=>Math.min(top(z),lower?lower(z):y0);
  for(let i=0;i<n;i++){const [a,b]=[zs[i],zs[i+1]];if(top(a)-low(a)+top(b)-low(b)<.04)continue;quad(m,name,[[x,low(a),a],[x,low(b),b],[x,top(b),b],[x,top(a),a]],[s,0,0],[[a*.4,low(a)*.4],[b*.4,low(b)*.4],[b*.4,top(b)*.4],[a*.4,top(a)*.4]],mul(tint,.86+.2*noise(a*2,1,x)));}}

/**
 * ㄱ자 지붕: two ridges of one height that meet over (cx,0). The main one runs from
 * -W to cx along x, the wing from 0 to Zend along z. A valley inside, a hip outside.
 */
export function layBent(out,q,{W,cx,Zend,D,eave,top,sag=.05,settle=.03,belly=.44},{lay={},age={},ridge={},shade=1,seed=1,detail=0,rafter=.5}={}){
  const {roof,frame}=out,rise=top-eave,E=cx+D,prof=d=>{const t=clamp(d/D,0,1.06);return eave+rise*((1-t)*(1-belly)+(1-t)**2*belly);},y=(x,z,d)=>prof(d)-sag*lerp(.4,1,1-Math.min(1,d/D))*Math.sin(Math.PI*clamp(Math.max((cx-x)/(cx+W),z/Zend)))+settle*2*(fbm(x*.55+seed,z*.55,seed,2)-.5);
  const faces=[],add_=(name,u0,u1,lo,hi,P,wet)=>{const f={name,no:faces.length+1,u0,u1,lo,hi,P,wet};f.max=D;faces.push(f);return f;};
  add_('back',-W,E,()=>0,x=>x<cx?D:Math.max(0,D-(x-cx)),(x,s)=>{const z=-(D-s);return [x,y(x,z,D-s),z];});
  add_('front',-W,cx,x=>clamp(D-(cx-x),0,D),()=>D,(x,s)=>{const z=D-s;return [x,y(x,z,z),z];},(x,s)=>smooth(Math.abs(s-(D-(cx-x)))*.7,.75,.0));
  add_('outer',-D,Zend,()=>0,z=>z>0?D:Math.max(0,D+z),(z,s)=>{const x=cx+D-s;return [x,y(x,z,D-s),z];});
  add_('inner',0,Zend,z=>clamp(D-z,0,D),()=>D,(z,s)=>{const x=cx-(D-s);return [x,y(x,z,D-s),z];},(z,s)=>smooth(Math.abs(s-(D-z))*.7,.75,.0));
  for(const f of faces){tileFace({roof},f,lay,age,seed,detail);if(!detail)underside(frame,f,age,seed,shade);}
  const base=mul(age.base??fired.slate,1.05),tint=p=>mul(base,.86+.32*noise(p[0]*1.4+seed,p[1]*3,p[2]*1.4)),n=detail>1?4:8,R={layers:4,...ridge},at=(x,z,d)=>[x,y(x,z,d)+.02,z];
  ridgeLine(roof,range(n,i=>at(lerp(-W-.02,cx,i/(n-1)),0,0)),R,tint,seed,detail);ridgeLine(roof,range(n,i=>at(cx,lerp(0,Zend+.02,i/(n-1)),0)),R,tint,seed+2,detail);
  ridgeLine(roof,range(n>>1,i=>{const d=lerp(.05,D*.97,i/((n>>1)-1));return at(cx+d,-d,d);}),{layers:2,w:.095,h:.05,r:.07},tint,seed+4,detail);
  // 회첨골: a trough of broad pans where the two slopes empty into each other.
  {const m=detail?3:8,on=(i,o)=>{const d=lerp(.10,D*1.01,i/m),w=.17*o;return add(at(cx-d,d,d),[w*.7,.045+Math.abs(o)*.05,w*.7]);};for(let i=0;i<m;i++)for(const o of [-1,1]){const a=on(i,o),c=mul(mix(tint(a),mossy,.55*(age.moss??0)+.15),.75+.3*H(seed,i,2));quad(roof,T,[on(i,0),on(i+1,0),on(i+1,o),a],unit([-o*.35-.3,1,-o*.35+.3]),[[0,i*.1],[0,i*.1+.1],[.03,i*.1+.1],[.03,i*.1]],[mul(c,.6),mul(c,.8),c,c]);}}
  if(!detail){
    for(const [s,d] of [[1,D],[-1,D]])ridgeLine(roof,range(5,i=>{const z=lerp(.1,d*.97,i/4);return add(at(-W+.10,s*z,z),[0,.02,0]);}),{layers:1,w:.09,h:.06,r:.075},tint,seed+6,0);for(const s of [1,-1])ridgeLine(roof,range(5,i=>{const x=lerp(.1,D*.97,i/4);return add(at(cx+s*x,Zend-.10,x),[0,.02,0]);}),{layers:1,w:.09,h:.06,r:.075},tint,seed+7,0);
    const board=(a,b,up)=>beam(frame,q,a,b,.05,.26,{up,kind:'brown',dark:.85*shade,step:2});for(const s of [1,-1]){board(add(at(-W+.03,0,0),[0,-.16,0]),add(at(-W+.03,s*D*.99,D),[0,-.15,0]),[-1,0,0]);board(add(at(cx,Zend-.03,0),[0,-.16,0]),add(at(cx+s*D*.99,Zend-.03,D),[0,-.15,0]),[0,0,1]);}
    for(const f of faces){const m=Math.round((f.u1-f.u0)/rafter);for(let i=0;i<m;i++){const u=lerp(f.u0+.13,f.u1-.13,(i+.5)/m),a=f.lo(u),L=Math.min(f.hi(u)-.05,1.6);if(L-a<.3)continue;pole(frame,q,[add(f.P(u,L),[0,-.185,0]),add(f.P(u,a+.1),[0,-.185,0])],.052,.046,{kind:'brown',sides:4,knots:0,step:4,dark:.85*shade,caps:false});}
      const u0=f.lo(f.u0)>0?f.u0+D:f.u0,u1=f.name==='front'?cx-D:f.u1;sweep(frame,'A2_wood',range(7,i=>add(f.P(lerp(f.name==='inner'?D:f.u0,u1,i/6)*1,.05),[0,-.085,0])),{up:[0,1,0],ring:bar4,soft:false,size:()=>[.028,.055],uv:(u,l)=>[.42+u*.05,l*.5],tint:()=>[.8*shade,.8*shade,.8*shade]});void u0;}
  }
  return {faces,face:n=>faces.find(f=>f.name===n),W,D,cx,Zend,eave,top,at};
}
