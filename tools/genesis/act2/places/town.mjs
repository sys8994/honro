// 3막 · 강변 읍성. Cut stone, tiled roofs, plaster and paper: what a living town
// keeps standing for three hundred years. One roof, one wall and one hall are
// written here; every building of the act is a line of numbers to them.
import {add,beam,block,boulder,clamp,clayPanel,cord,cross,curve,door,dot,dryWall,fbm,hoop,iron,jar,lathe,len,lerp,mix,Model,moss,mul,noise,pole,range,rng,rope,sheet,smooth,stoneTint,sub,sweep,TAU,tone,turner,unit,window} from './lib.mjs';

export const pigment=(m,[r,g,b],wear=.2)=>{for(const p of m.parts.values())for(let i=0;i<p.position.length;i+=3){
  const [x,y,z]=p.position.slice(i,i+3),l=(p.color[i]+p.color[i+1]+p.color[i+2])/3,old=wear*smooth(noise(x*2.1+7,y*3,z*2.1)*.6+noise(x*9,y*6,z*9)*.4,.46,.80);
  [r,g,b].forEach((c,k)=>p.color[i+k]=lerp(c*(.45+.62*l),l*.9,old));}return m;};
export const red=[1.20,.40,.27],green=[.40,.76,.60],ochre=[1.35,.98,.50],lime=[1.62,1.56,1.42],granite=1.30;
const slate=(p,v=1)=>{const g=noise(p[0]*1.3,p[1]*2.2,p[2]*1.3),f=noise(p[0]*8,p[1]*8,p[2]*8),c=v*(.70+.42*g+.18*(f-.5));return [c*.53,c*.62,c*.71];};
const arc=[[1,-.25],[.80,.55],[0,1],[-.80,.55],[-1,-.25]],bar4=[[-1,-1],[1,-1],[1,1],[-1,1]];

// ------------------------------------------------------------------ 기와지붕
// Ridge along x at height `top`, eaves at `eave`, half extents W and D at the
// eave. hip>0 (팔작): the gable stands `hip` metres inside the end. `gone(x,z)`
// leaves tiles and boards out; the rafters under them stay.
export function tiledRoof({roof,frame:wood,ends},q,{W,D,eave,top,hip=0,lift=.34,gap=.34,gone=null,plaster=false,shade=1,at=[0,0,0],rafter=.44,inner=.55}){
  const G=hip?W-hip:W,zg=hip?D*.46:0,rise=top-eave,P0=p=>add(at,p);
  const slope=t=>eave+rise*((1-t)*.56+(1-t)**2*.44),corner=(x,z)=>lift*(Math.min(1,Math.abs(x)/W)**5)*(Math.min(1,Math.abs(z)/D)**3);
  const front=(x,z)=>slope(Math.min(1.06,Math.abs(z)/D))+corner(x,z),side=(x,z)=>{const u=clamp((Math.abs(x)-G)/Math.max(.01,W-G),0,1.06);return slope(lerp(zg,D,u)/D)+corner(x,z);};
  const height=(x,z)=>hip&&Math.abs(x)>G&&Math.abs(z)<lerp(zg,D,(Math.abs(x)-G)/(W-G))?side(x,z):front(x,z);
  const out=(x)=>D*(1+.035*(Math.abs(x)/W)**5),past=z=>W*(1+.02*(Math.abs(z)/D)**5),hipZ=x=>Math.abs(x)<=G?0:lerp(zg,D,(Math.abs(x)-G)/(W-G));
  const lost=(x,z)=>!!gone?.(x,z);
  // A strip of the skin between two lines, tiles above and boards below.
  const patch=(A,B,nu,nv,fn)=>{for(const [mat,o,shadeOf,flip] of [['A2_tile',0,p=>slate(p,.46*shade),false],['A2_wood',-.12,()=>[.60*shade,.40*shade,.29*shade],true]]){
    const m=mat==='A2_tile'?roof:wood,pts=range(nv+1,j=>range(nu+1,i=>{const u=i/nu,v=j/nv,[x,z]=mix([...A(u),0],[...B(u),0],v);return [x,fn(x,z)+o,z];}));
    const e=(j,i)=>pts[clamp(j,0,nv)][clamp(i,0,nu)],ids=pts.map((row,j)=>row.map((p,i)=>{let n=unit(cross(sub(e(j+1,i),e(j-1,i)),sub(e(j,i+1),e(j,i-1))));if(!Number.isFinite(n[1]))n=[0,1,0];if(n[1]<0!==flip)n=mul(n,-1);return m.vertex(mat,P0(p),n,mat==='A2_tile'?[p[0]*.6,p[2]*.6]:[.40+.3*((p[0]*.4)%1+1)%1*.5,p[2]*.5],shadeOf(p));}));
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=pts[j][i],c=pts[j+1][i+1];if(lost((a[0]+c[0])/2,(a[2]+c[2])/2))continue;
      const f=[ids[j][i],ids[j][i+1],ids[j+1][i+1],ids[j+1][i]],n=cross(sub(pts[j][i+1],a),sub(pts[j+1][i],a));const up=(n[1]>0||n[1]===0&&cross(sub(pts[j+1][i+1],pts[j][i+1]),sub(a,pts[j][i+1]))[1]>0);m.face(mat,...(up!==flip?f:f.reverse()));}}};
  const nx=Math.max(8,Math.round(W*2/(gone?.5:.8)));
  for(const s of [1,-1]){
    patch(u=>{const x=lerp(-W,W,u);return [x,s*hipZ(x)];},u=>{const x=lerp(-W,W,u);return [x,s*out(x)];},nx,gone?10:7,front);
    if(hip)patch(u=>{const z=lerp(-D,D,u),k=Math.max(0,(Math.abs(z)-zg)/(D-zg));return [s*lerp(G,W,k),z];},u=>{const z=lerp(-D,D,u);return [s*past(z),z];},12,5,side);
  }
  // Round tiles run down the slope; a course shows every foot.
  const run=(from,to,fn,v)=>{
    const L=Math.hypot(to[0]-from[0],to[1]-from[1]);if(L<.12)return;const n=Math.max(2,Math.ceil(L/.62));let line=[];
    const flush=()=>{if(line.length>1){const len_=line.length;sweep(roof,'A2_tile',line,{up:[0,1,0],ring:arc,soft:true,size:()=>[.066,.074],uv:(u,l)=>[u*.5+v*3.7,l*.7+v*2.1],tint:(t,j,p)=>{const k=(t*(len_-1)*.62/.31)%1;return slate(p,v*shade*(1.03-.30*smooth(k,.80,.98)));},caps:{name:'A2_tile',cell:[.5,.5,.06,.06],tint:[.72*shade,.76*shade,.80*shade]}});}line=[];};
    for(let i=0;i<=n;i++){const x=lerp(from[0],to[0],i/n),z=lerp(from[1],to[1],i/n);if(lost(x,z)){flush();continue;}line.push(P0([x,fn(x,z)+.02,z]));}
    flush();
  };
  const cols=Math.round(2*(W-.10)/gap);
  for(let i=0;i<=cols;i++){const x=lerp(-W+.07,W-.07,i/cols);for(const s of [1,-1])run([x,s*(hipZ(x)+.08)],[x,s*out(x)*1.012],front,q.in(.84,1.15));}
  if(hip){const n=Math.round(2*(D-.10)/gap);for(let i=0;i<=n;i++){const z=lerp(-D+.07,D-.07,i/n),k=Math.max(0,(Math.abs(z)-zg)/(D-zg));for(const s of [1,-1])run([s*(lerp(G,W,k)+.06),z],[s*past(z)*1.01,z],side,q.in(.84,1.15));}}
  // Ridges: flat tiles laid up, one round tile on top, a mask tile at the end.
  const ridge=(pts,h,w)=>{const line=pts.filter(p=>!lost(p[0],p[2]));if(line.length<2)return;
    sweep(roof,plaster?'A2_clay':'A2_tile',line.map(p=>P0(add(p,[0,h*.5,0]))),{up:[0,1,0],ring:bar4,soft:false,size:()=>[w,h*.5],uv:(u,l)=>[u,l*.8],tint:(t,j,p)=>plaster?lime.map(c=>c*.86*(.8+.3*noise(p[0]*2,p[1]*5,p[2]*2))):slate(p,shade*(.70+.24*(j%2))),caps:{name:'A2_tile',cell:[.5,.5,.06,.06],tint:[.52,.56,.60]}});
    sweep(roof,'A2_tile',line.map(p=>P0(add(p,[0,h+.02,0]))),{up:[0,1,0],ring:arc,soft:true,size:()=>[w*1.05,.075],uv:(u,l)=>[u*.5,l*.8],tint:(t,j,p)=>slate(p,shade*1.02),caps:{name:'A2_tile',cell:[.5,.5,.06,.06],tint:[.70,.74,.78]}});
    for(const [a,b] of [[line[0],line[1]],[line.at(-1),line.at(-2)]]){const d=unit(sub(a,b));block(roof,q,P0(add(add(a,d,.02),[0,h*.62,0])),[w*1.25,h*.75,.035],{name:'A2_tile',yaw:Math.atan2(d[0],d[2]),bevel:.4,rough:0,chips:0,n:[2,2,1],tint:p=>slate(p,.95*shade)});}};
  ridge(range(13,i=>{const x=lerp(-G-(hip?.12:.02),G+(hip?.12:.02),i/12);return [x,top+.02+.16*(Math.abs(x)/G)**3,0];}),.30,.13);
  if(hip){for(const sx of [-1,1])for(const s of [1,-1]){ridge(range(5,i=>{const z=lerp(.12,zg+.10,i/4);return [sx*(G-.02),front(G,z)+.02,s*z];}),.20,.10);ridge(range(7,i=>{const u=lerp(0,.96,i/6),x=lerp(G,W,u),z=lerp(zg,D,u);return [sx*x,front(x,z)+.03+.10*u**5,s*z];}),.18,.10);}
    // The gable: boards, or a plaster face with its two windbreaks.
    for(const sx of [-1,1]){const x=sx*(G-.16),n=10,base=slope(zg/D)-.02;if(lost(x,0))continue;for(let i=0;i<n;i++){const z=lerp(-zg,zg,(i+.5)/n),y=front(G*.6,z)-.10;if(y-base>.08)beam(wood,q,P0([x,base-.12,z]),P0([x,y,z]),zg*2/n*.97,.035,{up:[sx,0,0],kind:'brown',dark:.62*shade,step:2});}}}
  else for(const sx of [-1,1])for(const s of [1,-1]){ridge(range(6,i=>{const z=lerp(.10,D*.97,i/5);return [sx*(W-.10),front(W*.9,z)+.03,s*z];}),.12,.09);
    beam(ends??wood,q,P0([sx*(W-.03),slope(0)-.12,0]),P0([sx*(W-.03),front(W,D)-.16,s*D*.99]),.05,.30,{up:[sx,0,0],kind:'brown',dark:.85*shade,step:.6});}
  // Rafters and the board along their ends.
  const reach=Math.min(D*.72,1.7),rafters=(n,fromTo,fn)=>{for(let i=0;i<n;i++){const [a,b]=fromTo((i+.5)/n),to=P0([b[0],fn(...b)-.185,b[1]]),from=P0([a[0],fn(...a)-.20,a[1]]);pole(wood,q,[from,to],.052,.046,{kind:'brown',sides:5,knots:0,step:3,dark:.85*shade,caps:false});if(ends){const d=unit(sub(to,from));pole(ends,q,[add(to,d,-.12),add(to,d,.012)],.055,.050,{kind:'brown',sides:5,knots:0,step:1});}}};
  for(const s of [1,-1]){
    rafters(Math.round(W*2/rafter),u=>{const x=lerp(-W+.12,W-.12,u),z=Math.max(hipZ(x)+.05,gone?.15:D-reach);return [[Math.abs(x)>G&&hip?lerp(x,Math.sign(x)*G,.25):x,s*Math.min(z,D*.9)],[x,s*out(x)*.955]];},front);
    if(hip)rafters(Math.round(D*2/rafter),u=>{const z=lerp(-D+.15,D-.15,u),k=Math.max(0,(Math.abs(z)-zg)/(D-zg));return [[s*Math.min(W*.96,lerp(G,W,k)+.05),z],[s*past(z)*.965,z]];},side);
    if(!gone)sweep(wood,'A2_wood',range(17,i=>{const x=lerp(-W,W,i/16);return P0([x,front(x,out(x))-.08,s*out(x)*.985]);}),{up:[0,1,0],ring:bar4,soft:false,size:()=>[.028,.055],uv:(u,l)=>[.42+u*.05,l*.5],tint:()=>[.8*shade,.8*shade,.8*shade]});
    if(hip&&!gone)sweep(wood,'A2_wood',range(11,i=>{const z=lerp(-D,D,i/10);return P0([s*past(z)*.985,side(past(z),z)-.08,z]);}),{up:[0,1,0],ring:bar4,soft:false,size:()=>[.028,.055],uv:(u,l)=>[.42+u*.05,l*.5],tint:()=>[.8*shade,.8*shade,.8*shade]});
  }
  return {height,G,zg};
}

// -------------------------------------------------------------------- 단청
// Pictures of dancheong_c.webp: [u0,v0,u1,v1], v from the top. See paint.py.
export const paints={beam:[0,.004,1,.121],between:[0,.127,1,.248],taegeuk:[.003,.253,.247,.497],goblin:[.253,.253,.497,.497],flower:[.503,.253,.747,.497],boards:[.753,.253,.997,.497],name:[.002,.502,.498,.748],cloud:[.502,.502,.998,.748]};
// One picture on an upright face from a to b (b to the right of a, seen from outside).
export function painted(m,a,b,y0,y1,cell,{n=1,shade=1,off=0,rows=1}={}){
  const d=unit(sub(b,a)),out=[-d[2],0,d[0]],[u0,v0,u1,v1]=cell,P=(t,y)=>{const p=add(lerp3(a,b,t),out,off);return [p[0],y,p[2]];};
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){const [t0,t1]=[i/n,(i+1)/n],[ya,yb]=[lerp(y0,y1,j/rows),lerp(y0,y1,(j+1)/rows)],va=lerp(v1,v0,j/rows),vb=lerp(v1,v0,(j+1)/rows);
    m.face('A3_paint',...[[t0,ya,u0,va],[t1,ya,u1,va],[t1,yb,u1,vb],[t0,yb,u0,vb]].map(([t,y,u,v])=>m.vertex('A3_paint',P(t,y),out,[u,v],[shade,shade,shade])));}
}
const lerp3=(a,b,t)=>[lerp(a[0],b[0],t),0,lerp(a[2],b[2],t)];

// -------------------------------------------------------------------- 석축
// Courses of squared stone between two feet. Big below, small above.
export function ashlar(m,q,a,b,height,{thick=.34,courses=null,dark=granite,warm=.02,moss:green=.10,batter=.05,size=[.55,1.15],faces=22,damp=null,blind=true,top=null}={}){
  const L=len(sub(b,a)),d=unit(sub(b,a)),out=[-d[2],0,d[0]],yaw=Math.atan2(-d[2],d[0]),n=courses??Math.max(2,Math.round(height/.52)),rows=range(n,i=>lerp(1.25,.80,i/Math.max(1,n-1))),sum=rows.reduce((s,v)=>s+v,0);let y=0;
  for(let r=0;r<n;r++){const h=rows[r]/sum*height;let x=0;
    while(x<L-.01){let w=q.in(...size)*lerp(1.12,.86,r/n);if(L-x-w<size[0]*.6)w=L-x;const mid=x+w/2;
      if(!(top&&y+h*.5>top(mid/L)))block(m,q,add(add(add(a,d,mid),out,-thick/2-batter*(y+h/2)/height),[0,y+h/2,0]),[w/2-.004,h/2-.004,thick/2],{yaw,bevel:q.in(.10,.18),chips:3,rough:q.in(.012,.028),n:[2,2,1],faces,blind:blind?mul(out,-1):null,moss:green*q.in(0,1.6),dark:dark*q.in(.78,1.12),warm:warm+q.in(-.03,.04),damp});
      x+=w;}
    y+=h;}
}

// ---------------------------------------------------------------------- 채
// bays: ['paper','open',…] along the front, `back` and `sides` one word each.
// Widths in metres; the floor of every room is F over the ground.
export function hall({seed,bays,w=2.3,depth=3.6,base=.42,sill=.42,H=2.55,hip=1.5,rise=1.55,over=1.0,colours=false,round:roundPosts=colours,back='plaster',sides='plaster',plaster=false,floor=true,steps=true,glow=true,shade=1,within=null,gone=null,extra=null,lift=.34,pitchTop=null,wall=lime,cover=null,cell=.22,paper=null,plinth=true,apron=.62}){
  const body=new Model(),reds=new Model(),greens=new Model(),win=new Model(),roof=new Model(),q=rng(seed),wood=colours?reds:body,trim=colours?greens:body,n=bays.length,ws=Array.isArray(w)?w:range(n,()=>w),X=ws.reduce((s,v)=>s+v,0)/2,Z=depth/2,F=base+sill,top=F+H,xs=[-X];for(const v of ws)xs.push(xs.at(-1)+v);
  const dk=.80*shade,sq={up:[0,0,1],kind:'brown',step:1.2,hewn:.01,warp:.002};
  // Base: kerb of cut granite, beaten earth and flags inside.
  const bx=X+apron,bz=Z+apron;if(plinth)for(const [a,b] of [[[-bx,0,bz],[bx,0,bz]],[[bx,0,bz],[bx,0,-bz]],[[bx,0,-bz],[-bx,0,-bz]],[[-bx,0,-bz],[-bx,0,bz]]])ashlar(body,q,add(a,[0,-.12,0]),add(b,[0,-.12,0]),base+.12,{courses:base>.6?2:1,thick:.42,size:[.8,1.5],batter:.01,dark:granite*shade,damp:.10});
  if(plinth){const nx=Math.round(bx*2/.9),nz=Math.round(bz*2/.9);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=lerp(-bx+.3,bx-.3,(i+.5)/nx),z=lerp(-bz+.3,bz-.3,(j+.5)/nz);if(floor&&Math.abs(x)<X-.5&&Math.abs(z)<Z-.5)continue;block(body,q,[x,base-.06,z],[(bx-.3)/nx-.006,.07,(bz-.3)/nz-.006],{bevel:.08,chips:1,rough:.01,n:[1,1,1],faces:14,blind:[0,-1,0],dark:granite*.86*shade*q.in(.85,1.1),moss:.10});}}
  if(steps){const sw=Math.min(1.5,ws[n>>1]*.42),k=Math.max(1,Math.round(base/.22));for(let i=0;i<k;i++)block(body,q,[xs[n>>1]+ws[n>>1]/2,base*(k-i)/(k+1)-.10,bz+.17+i*.32],[sw-.02*i,.12+.02*i,.19],{bevel:.14,chips:3,rough:.015,n:[4,1,1],dark:granite*.95*shade,moss:.12});}
  if(floor&&steps)block(body,q,[xs[n>>1]+ws[n>>1]/2,base+sill*.26,Z+.36],[.62,sill*.27,.22],{bevel:.16,chips:3,rough:.02,n:[3,1,2],dark:granite*.9*shade,moss:.08});
  const deep=depth>4?2:1,zs=range(deep+1,i=>lerp(-Z,Z,i/deep));
  for(const x of xs)for(const z of zs){const inside=x>-X&&x<X&&z>-Z&&z<Z;if(inside)continue;
    if(plinth)lathe(body,'A2_stone',[x,base-.02,z],[[.25,0],[.26,.06],[.20,.14],[.001,.145]],{sides:roundPosts?12:4,seed:x*3+z,uv:(u,i)=>[u*1.2,i*.12],tint:stoneTint(q,{dark:granite*shade})});
    if(roundPosts)pole(wood,q,[[x,base+.10,z],[x,top,z]],.135,.122,{kind:'brown',sides:10,step:2,knots:.02,dark:.92*shade});else beam(wood,q,[x,base+.10,z],[x,top,z],.20,.20,{...sq,dark:dk});}
  // Beams that go round: sill, head, plate; colour on the upper two.
  const ring=(y,ww,h,m,past=.18,o={})=>{for(const z of [Z,-Z])beam(m,q,[-X-past,y,z],[X+past,y,z],ww,h,{kind:'brown',step:1.2,hewn:.008,warp:.002,dark:dk,...o});for(const x of [-X,X])beam(m,q,[x,y,-Z-past],[x,y,Z+past],ww,h,{kind:'brown',step:1.2,hewn:.008,warp:.002,dark:dk,...o});};
  if(floor)ring(F-.10,.15,.20,wood,0);ring(top-.32,.12,.20,trim,.04);ring(top-.04,.20,.18,trim,.30);
  if(colours)for(const x of xs)for(const z of [Z,-Z]){const s=Math.sign(z);for(const [l,y,h] of [[.62,-.05,.14],[.44,-.22,.12]])beam(greens,q,[x,top+y,z-s*.08],[x,top+y+.05,z+s*l],.09,h,{kind:'brown',step:1,hewn:0,bevel:.2,taper:.62});}
  if(colours){
    // Every bay's beam is dressed; brackets stand over it, close together.
    const deepZ=depth>4?2:1,zz=range(deepZ+1,i=>lerp(-Z,Z,i/deepZ)),runs=[...xs.slice(1).map((x,i)=>[[xs[i],0,Z],[x,0,Z]]),...xs.slice(1).map((x,i)=>[[x,0,-Z],[xs[i],0,-Z]]),...zz.slice(1).map((z,i)=>[[X,0,z],[X,0,zz[i]]]),...zz.slice(1).map((z,i)=>[[-X,0,zz[i]],[-X,0,z]])];
    for(const [a,b] of runs){const L=len(sub(b,a)),d=unit(sub(b,a)),o=[-d[2],0,d[0]],yaw=Math.atan2(o[0],o[2]),k=Math.max(2,Math.round(L/.62));
      painted(body,add(a,d,.10),add(b,d,-.10),top-.45,top-.19,paints.beam,{off:.075,shade:shade*1.25});painted(body,add(b,d,-.10),add(a,d,.10),top-.45,top-.19,paints.beam,{off:.075,shade:shade*.9});
      painted(body,a,b,top-.15,top+.07,[0,paints.between[1],Math.min(1,k/8),paints.between[3]],{off:.118,shade:shade*1.2});
      for(let i=0;i<k;i++){const c=add(a,d,L*(i+.5)/k);for(const [l,y,w] of [[.34,-.02,.20],[.52,.06,.30]]){beam(greens,q,add(c,[0,top+y,0]),add(add(c,[0,top+y+.03,0]),o,l),.075,.085,{kind:'brown',step:2,hewn:0,bevel:.15,taper:.7});}
        const e=add(add(c,[0,top+.03,0]),o,.36);beam(reds,q,add(e,d,-.17),add(e,d,.17),.06,.06,{kind:'brown',step:2,hewn:0,bevel:.15});}}
  }
  if(floor){const L=X*2-.16,k=Math.round(depth/.30);for(let i=0;i<k;i++){const z=lerp(-Z+.06,Z-.06,(i+.5)/k);beam(body,q,[-L/2,F-.03,z],[L/2,F-.03,z],(depth-.12)/k-.006,.06,{kind:'brown',dark:q.in(.80,1.0)*shade,step:3,hewn:.004,warp:.001,bevel:.05});}}
  // Walls between posts.
  const panel=(kind,a,b,out)=>{
    const d=unit(sub(b,a)),L=len(sub(b,a)),yaw=Math.atan2(out[0],out[2]),P=(t,y,o=0)=>add([a[0]+d[0]*t,y,a[2]+d[2]*t],out,o),mid=L/2,hi=top-.42,lo=floor?F:base+.04;
    const clay=(y0,y1,hole)=>{for(const s of [1,-1]){const A=P(.09,0,.03*s),B=P(L-.09,0,.03*s);clayPanel(body,q,s>0?A:B,s>0?B:A,y0,y1,mul(out,s),{tint:wall.map(c=>c*shade),soot:.30,hole,cell});}},rail=(y,h=.12)=>beam(wood,q,P(.05,y),P(L-.05,y),.13,h,{kind:'brown',step:2,dark:dk*.95,hewn:.008});
    if(kind==='open')return;
    if(kind==='board'){const k=Math.round(L/.27);for(let i=0;i<k;i++)beam(wood,q,P((i+.5)*L/k,lo-.05),P((i+.5)*L/k,hi+.04),L/k-.008,.05,{up:out,kind:q()<.75?'brown':'grey',dark:q.in(.62,.90)*shade,step:3});for(const t of [.22,.78])beam(wood,q,P(.05,lerp(lo,hi,t),.05),P(L-.05,lerp(lo,hi,t),.05),.09,.10,{kind:'brown',dark:.66*shade,step:3});return;}
    if(kind==='painted'){const k=Math.max(1,Math.round(L/1.0));painted(body,P(.08,0),P(L-.08,0),lo,hi,paints.boards,{shade:shade*.8});for(let i=0;i<k;i++)painted(body,P(.10+(L-.2)*i/k,0),P(.10+(L-.2)*(i+1)/k-.03,0),lo+.12,hi-.02,(i+Math.round(a[0]+a[2]+9))%2?paints.goblin:paints.taegeuk,{off:.05,shade:shade*1.2});rail(lo+.06,.14);rail(hi,.10);return;}
    if(kind==='slat'){clay(lo,lerp(lo,hi,.52));rail(lerp(lo,hi,.55));const k=Math.round(L/.16);for(let i=1;i<k;i++)beam(wood,q,P(i*L/k,lerp(lo,hi,.57)),P(i*L/k,hi+.02),.05,.05,{up:out,kind:'brown',dark:.72*shade,step:3});return;}
    if(kind==='paper'){const wide=L-.36,leaf=Math.max(2,Math.round(wide/.82)),y0=lo+.16,h=hi-y0-.10;for(let i=0;i<leaf;i++)window(wood,win,q,P(.18+wide*(i+.5)/leaf,y0+h/2,0),yaw,wide/leaf-.14,h-.10,{bars:[3,7],dark:.70*shade,frame:.06,within});rail(lo+.05,.14);rail(hi,.10);return;}
    if(kind==='door'){clay(hi-.02,top-.30);door(wood,q,P(mid,lo,0),yaw,Math.min(1.5,L-.5),hi-lo-.12,{boards:6,dark:.70*shade,frame:.12});for(const s of [0,1])clay(lo,hi,c=>Math.abs(dot(sub(c,a),d)-mid)<Math.min(1.5,L-.5)/2+.10);return;}
    // Plaster over a stone or brick foot, one small window when asked.
    const foot=lo+.72,hole=kind==='window'?(c,y)=>Math.abs(dot(sub(c,a),d)-mid)<.46&&Math.abs(y-lo-1.42)<.40:null;
    ashlar(body,q,add(P(.10,lo-.02,.10),[0,0,0]),P(L-.10,lo-.02,.10),foot-lo,{courses:3,thick:.12,size:[.28,.52],batter:0,dark:.92*shade,warm:.10,moss:.04,faces:20});
    clay(foot-.70,hi,hole);clay(hi,top-.30);rail(foot+.03,.12);rail(hi,.10);if(kind==='window')window(wood,win,q,P(mid,lo+1.42,.05),yaw,.86,.74,{within:within&&[2,2],bars:[5,4],dark:.68*shade});
  };
  for(let i=0;i<n;i++)panel(bays[i],[xs[i],0,Z],[xs[i+1],0,Z],[0,0,1]);
  for(let i=n-1;i>=0;i--)panel(Array.isArray(back)?back[i]:back,[xs[i+1],0,-Z],[xs[i],0,-Z],[0,0,-1]);
  for(let i=0;i<deep;i++){const a=zs[i],b=zs[i+1],[l,r]=Array.isArray(sides)?sides:[sides,sides];panel(r,[X,0,b],[X,0,a],[1,0,0]);panel(l,[-X,0,a],[-X,0,b],[-1,0,0]);}
  // `cover` lays the roof piece by piece, once for each distance (roofs.mjs, covers.mjs).
  const E=top+.10,ctx={X,Z,W:X+over,D:Z+over,eave:E,top:E+rise,rise,over,hip,lift,shade,seed,xs,F},far=[],shape=cover?cover(ctx,{roof,frame:colours?reds:body,ends:colours?greens:null},q,0):tiledRoof({roof,frame:colours?reds:body,ends:colours?greens:null},q,{W:X+over,D:Z+over,eave:E,top:E+rise,hip,lift,gone,plaster,shade});
  extra?.({body,reds,greens,win,roof,q,X,Z,F,top,E,xs,base,shape});
  if(cover)for(const detail of [1,2]){const m=new Model();cover(ctx,{roof:m,frame:new Model(),ends:null},rng(seed+detail),detail);far.push(m);}
  body.add(pigment(reds,red)).add(pigment(greens,green,.24));
  if(paper&&win.parts.has('A2_paper')){win.parts.set(paper,win.parts.get('A2_paper'));win.parts.delete('A2_paper');}
  return {body,roof:cover?{model:roof,far}:roof,...(win.parts.size?{window:win}:{})};
}
/** What stops a body and an arrow: base, rooms or posts, two planes of roof. */
export function hallHulls({bays,w=2.3,depth=3.6,base=.42,sill=.42,H=2.55,rise=1.55,over=1.0,back='plaster',sides='plaster',floor=true,hip=1.5,apron=.62},{boxHull,roundHull,bar}){
  const n=bays.length,ws=Array.isArray(w)?w:range(n,()=>w),X=ws.reduce((s,v)=>s+v,0)/2,Z=depth/2,F=floor?base+sill:base,top=base+sill+H,E=top+.10,xs=[-X];for(const v of ws)xs.push(xs.at(-1)+v);
  const out=[boxHull(-X-apron,X+apron,-Z-apron,Z+apron,-.12,base)],solid=v=>v!=='open',open=!bays.every(solid),mid=n>>1,cx=xs[mid]+ws[mid]/2,k=Math.max(1,Math.round(base/.22));
  if(base>.3){const z=r3(Z+apron-.02);out.push(clampHull([[cx-1,-.1,z],[cx+1,-.1,z],[cx+1,-.1,z+k*.36],[cx-1,-.1,z+k*.36]],[[cx-1,base,z],[cx+1,base,z],[cx+1,.02,z+k*.36],[cx-1,.02,z+k*.36]]));}
  if(floor&&open)out.push(boxHull(cx-.62,cx+.62,Z,Z+.58,base,base+sill*.53));
  if(floor)out.push(boxHull(-X-.08,X+.08,-Z-.08,Z+.08,base,F));
  if(open){
    // Rooms that can be entered: thin walls, and round posts where there is none.
    for(let i=0;i<n;i++)if(solid(bays[i]))out.push(boxHull(xs[i],xs[i+1],Z-.10,Z+.10,F,top));
    for(let i=0;i<n;i++)if(solid(Array.isArray(back)?back[i]:back))out.push(boxHull(xs[i],xs[i+1],-Z-.10,-Z+.10,F,top));
    const [l,r]=Array.isArray(sides)?sides:[sides,sides];if(solid(r))out.push(boxHull(X-.10,X+.10,-Z,Z,F,top));if(solid(l))out.push(boxHull(-X-.10,-X+.10,-Z,Z,F,top));
    for(const x of xs)for(const z of [Z,-Z])out.push(roundHull(x,z,[[.13,base],[.13,top]],6));
  }else out.push(boxHull(-X-.10,X+.10,-Z-.10,Z+.10,F,top));
  const W=X+over,D=Z+over;for(const s of [1,-1])out.push(clampHull([[-W,E-.12,s*D],[W,E-.12,s*D],[W-hip*.8,E+rise-.1,0],[-W+hip*.8,E+rise-.1,0]].slice(0,4),[[-W,E+.14,s*D],[W,E+.14,s*D],[W-hip*.8,E+rise+.2,0],[-W+hip*.8,E+rise+.2,0]]));
  return out;
}
const r3=v=>+v.toFixed(3);
export const clampHull=(a,b)=>[a,b].map(ring=>ring.map(p=>p.map(r3)));
