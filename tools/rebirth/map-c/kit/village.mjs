// Houses, stores and river gear of the valley villages: pine, straw, earth and
// stone, put up by the people who lived there and left standing.
import {add,clamp,cross,curve,fbm,frame,lerp,mix,mul,Model,noise,place,rng,round,smooth,square,sub,sweep,TAU,turn,unit} from '../../map-m1/hero/kit.mjs';
import {dress,granite,rock} from '../../map-m1/hero/stones.mjs';
import {MeshoptSimplifier,log,old,pale,pole,reduce,rope,split,tone} from '../../map-m1/hero/timber.mjs';
import {dyes,strip} from '../../map-m1/hero/tree-dress.mjs';
import {sheet} from './rites.mjs';
import {chopBlock} from '../../map-m1/hero/camp.mjs';

// ------------------------------------------------------------------ the shop
// Surface through a net of points; it faces du x dv.
function skin(m,name,nu,nv,at,{uv=p=>[p[0],p[2]],tint=()=>[1,1,1],back=0,loop=false,skip=null}={}){
  const P=Array.from({length:nv+1},(_,j)=>Array.from({length:nu+1},(_,i)=>at(i/nu,j/nv,i,j))),e=(j,i)=>P[clamp(j,0,nv)][loop?(i+nu)%nu:clamp(i,0,nu)];
  for(const s of back?[1,-1]:[1]){
    const ids=P.map((row,j)=>row.map((p,i)=>{const n=unit(cross(sub(e(j,i+1),e(j,i-1)),sub(e(j+1,i),e(j-1,i)))),c=tint(p,i/nu,j/nv,i,j);return m.vertex(name,p,mul(n,s),uv(p,i/nu,j/nv,i,j),s>0?c:mul(c,back));}));
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)if(!skip?.(i,j)){const f=[ids[j][i],ids[j][i+1],ids[j+1][i+1],ids[j+1][i]];m.face(name,...(s>0?f:f.toReversed()));}
  }
}
// Turned things. prof: [radius, height, v]; a doubled point is a sharp edge.
const upright=[[1,0,0],[0,1,0],[0,0,1]];
function lathe(m,name,prof,{at=[0,0,0],axes=upright,sides=20,uv=(u,v)=>[u,v],tint=()=>[1,1,1],wob=0,seed=0}={}){
  const n=prof.length,same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
  const rows=prof.map(([r,y,v],j)=>{
    const a=prof[Math.max(0,j-1)],b=prof[Math.min(n-1,j+1)],dr=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dr,dy)||1;
    return Array.from({length:sides+1},(_,i)=>{const t=i%sides/sides*TAU,c=Math.cos(t),s=Math.sin(t),k=r*(1+wob*(noise(c*1.3+seed,s*1.3+9,seed)-.5)*2);
      return m.vertex(name,place(at,axes,[c*k,y,s*k]),place([0,0,0],axes,[c*dy/l,-dr/l,s*dy/l]),uv(i/sides,v??j/(n-1)),tint(y,t,j));});});
  for(let j=0;j<n-1;j++)if(!same(prof[j],prof[j+1]))for(let i=0;i<sides;i++)m.face(name,rows[j][i],rows[j+1][i],rows[j+1][i+1],rows[j][i+1]);
}
// Rows of the crockery picture, foot to lip.
const shelf={jar:[.5,0],lid:[.5757,.5024],iron:[.6851,.6353],gourd:[.7632,.7134],garlic:[.8257,.7681],brass:[.7085,.69],corn:[.9194,.8306],chilli:[.9624,.9478],cream:[.9858,.9673],white:[.628,.582]};
const on=(row,v)=>lerp(shelf[row][0],shelf[row][1],clamp(v));

// Boards cut from the grey or the brown half of the old-wood picture, or from HR_wood.
const halves={grey:['HR_old',.008,.366,.62],brown:['HR_old',.384,.742,.62],wood:['HR_wood',0,1,.66],rough:['HR_heart',0,1,.8],bark:['HR_pine',0,1,1.2]};
const cut=(q,kind,w)=>{const [name,lo,hi,s]=halves[kind];return {name,s,u:lo+q()*Math.max(0,hi-lo-w*s),v:q()};};
function board(m,a,b,w,h,{q,up=[0,1,0],kind='grey',dark=1,warm=1,warp=.006,segments=null,bevel=.16,ends=true,taper=1,tint=null}={}){
  const L=Math.hypot(...sub(b,a)),n=segments??Math.max(1,Math.ceil(L/.8)),seed=q()*50,d=unit(sub(b,a)),side=unit(cross(up,d)),y=cross(d,side),v=dark*q.in(.84,1.06),t0=cut(q,kind,w+h),fold=[w-h,w,w,0,0,h,h,w,w-h];
  const path=Array.from({length:n+1},(_,i)=>{const t=i/n;return add(add(mix(a,b,t),y,warp*L*(noise(t*2,seed,1)-.5)*2),side,warp*L*(noise(t*2,seed,4)-.5));});
  sweep(m,t0.name,path,{up:y,ring:square(bevel),soft:false,size:t=>[w/2*lerp(1,taper,t),h/2],uv:(p,l,t,j)=>[t0.u+fold[j]*t0.s,t0.v+l*t0.s],
    tint:(t,j,p)=>{const c=tone(v*(.88+.24*noise(t*L*2+seed,j,2)),warm);return tint?mul(c,tint(p??mix(a,b,t))):c;},caps:ends?{name:'HR_old',cell:[...old[q()*3|0].slice(0,2),.09,Math.min(.09,.09*h/w)],tint:tone(v*.8)}:null});
}
// Lath, shingle, lattice bar: flat faces only.
function bar(m,a,b,w,h,{q,up=[0,1,0],kind='wood',tint=1,ends=true,under=true}={}){
  const d=unit(sub(b,a)),s=unit(cross(up,d)),y=cross(d,s),L=Math.hypot(...sub(b,a)),k=cut(q,kind,w),c=Array.isArray(tint)?tint:tone(tint*q.in(.86,1.08));
  const p=(e,i,j)=>add(add(e?b:a,s,i*w/2),y,j*h/2),put=(pts,n,uv)=>m.face(k.name,...pts.map((v,i)=>m.vertex(k.name,v,n,[k.u+uv[i][0]*k.s,k.v+uv[i][1]*k.s],c)));
  put([p(0,1,1),p(1,1,1),p(1,-1,1),p(0,-1,1)].toReversed(),y,[[0,0],[0,L],[w,L],[w,0]]);if(under)put([p(0,1,-1),p(1,1,-1),p(1,-1,-1),p(0,-1,-1)],mul(y,-1),[[0,0],[0,L],[w,L],[w,0]]);
  for(const o of [1,-1]){const f=[p(0,o,-1),p(1,o,-1),p(1,o,1),p(0,o,1)];put(o>0?f.toReversed():f,mul(s,o),[[0,0],[0,L],[h,L],[h,0]]);}
  for(const e of ends===true?[0,1]:ends?[0]:[]){const f=[p(e,-1,-1),p(e,1,-1),p(e,1,1),p(e,-1,1)];put(e?f:f.toReversed(),mul(d,e?1:-1),[[0,0],[w,0],[w,h],[0,h]]);}
}
// Twisted straw cord: thin, so the twist is in the picture.
function cord(m,pts,r,{q,sides=4,dark=1,step=.18,raw=false}={}){
  const s=q(),v=dark*q.in(.86,1.08);
  sweep(m,'HR_weave',raw?pts:curve(pts,step),{ring:round(sides),soft:true,size:()=>r,uv:(u,l)=>[l*1.4+s,.006+.112*u],tint:(t,j)=>tone(v*(.62+.22*noise(t*30+s*9,j,1)),1.03)});
}
// Posts and beams of crooked pine, stripped, grey.
const beam=(m,q,a,b,r0,r1,{crook=.02,name='HR_heart',sides=8,dark=1,step=.55}={})=>pole(m,[a,...[.33,.68].map(t=>add(mix(a,b,t),[q.in(-1,1),q.in(-.3,.3)*(Math.abs(b[1]-a[1])<.5?1:0),q.in(-1,1)],crook)),b],r0,r1,{q,name,sides,dark,step});
// Field stones [x,y,z, half sizes, yaw], thinned; what something else hides is left out.
function cobbles(m,q,list,{keep=.3,moss=.4,dark=1,hide=null,level=2,error=.03,cut={}}={}){
  const pile=new Model();
  for(const [x,y,z,a,b,c,yaw=0] of list){
    const s=rock(q()*9000|0,[a,b,c],{level,planes:10,round:.10,rough:.04,flat:.5,...cut}),at=p=>add([x,y,z],turn(p,yaw));let faces=s.faces;
    if(hide){const w=s.pts.map(at);faces=faces.filter(f=>!f.every(i=>hide(w[i])));}
    dress(pile,'HR_rock',{pts:s.pts,faces},{at,direct:p=>turn(p,yaw),scale:.75,shift:[q()*3,q()*3],tint:granite(q,{moss:moss*q.in(.3,1),dark:dark*q.in(.8,1.1)})});
  }
  m.add(keep<1?reduce(MeshoptSimplifier,pile,keep,error):pile);
}
const kerb=(q,pts,h,y,{size=[.26,.42],deep=.13}={})=>{ // stones laid along a line
  const out=[];for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx,bz]=pts[i+1],L=Math.hypot(bx-ax,bz-az),yaw=-Math.atan2(bz-az,bx-ax);let s=q.in(-.05,.05);
    while(s<L-.08){const w=q.in(...size),c=(s+w/2)/L;out.push([lerp(ax,bx,c)+q.in(-.02,.02),y+q.in(-.02,.02),lerp(az,bz,c)+q.in(-.02,.02),w*.54,h*q.in(.88,1.12),deep*q.in(.85,1.2),yaw+q.in(-.12,.12)]);s+=w*.98;}}
  return out;
};
const facet=(m,name,pts,uv,tint)=>{const n=unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));m.face(name,...pts.map((p,i)=>m.vertex(name,p,n,uv(p,i),tint)));};
// The inside of a room: floor, walls and lid that keep the light out.
function gloom(m,[x0,x1],[y0,y1],[z0,z1],v=.13){
  const c=[v*.74,v*.88,v],P=(x,y,z)=>[x?x1:x0,y?y1:y0,z?z1:z0],uv=p=>[(p[0]+p[2])*.7,(p[1]+p[2])*.7];
  for(const f of [[P(0,0,1),P(1,0,1),P(1,0,0),P(0,0,0)],[P(0,0,0),P(1,0,0),P(1,1,0),P(0,1,0)],[P(0,0,1),P(0,0,0),P(0,1,0),P(0,1,1)],[P(1,0,0),P(1,0,1),P(1,1,1),P(1,1,0)],[P(0,1,0),P(1,1,0),P(1,1,1),P(0,1,1)]])facet(m,'HR_mud',f,uv,c);
}

// ------------------------------------------------------------- walls and doors
// Earth wall between two posts, smoothed by hand; rain has eaten its foot down to the wattle.
function daub(m,q,a,b,y0,top,{worn=.18,soot=null,tint=[.72,.83,1],thick=.04,cell=.22,rim=0}={}){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),dir=[(b[0]-a[0])/L,0,(b[1]-a[1])/L],out=cross(dir,[0,1,0]),seed=q()*60,h=typeof top==='function'?top:()=>top,sh=[q(),q()];
  const at=(s,y,o)=>[a[0]+dir[0]*s+out[0]*o,y,a[1]+dir[2]*s+out[2]*o],roof=s=>{const p=at(s,0,0);return h(p[0],p[2]);},foot=s=>y0+(worn?worn*clamp(2.6*(fbm(s*2.6+seed,1,y0,3)-.36)+.12,.02,1.15):0);
  const nu=Math.max(2,Math.ceil(L/cell)),nv=Math.max(2,Math.ceil((roof(L/2)-y0)/.3));
  skin(m,'HR_mud',nu,nv+1+rim,(u,v,i,j)=>{const s=u*L;if(!j)return at(s,foot(s)-.012,-.035);if(j>nv+1)return at(s,roof(s)+.012,-.03);const w=(j-1)/nv,y=lerp(foot(s),roof(s),w);return at(s,y,thick*(.55+.45*Math.sin(Math.PI*w))+.035*(fbm(s*2.1+seed,y*2.1,3,2)-.5)-(j===1&&worn?.008:0));},
    {uv:(p,u)=>[u*L*.72+sh[0],-p[1]*.72+sh[1]],tint:(p,u,v,i,j)=>{const f=fbm(p[0]*2.3+seed,p[1]*1.4,p[2]*2.3,3),run=noise((p[0]+p[2])*7+seed,p[1]*.8,5),low=smooth(p[1]-y0+(f-.5)*.5,.0,.62);
      let c=mul(mix(mul(tint,.58),tint,low),(.78+.40*f)*(.90+.18*run)*(j?1:.45));if(soot)c=mul(c,lerp(1,.16,clamp(soot(p)*(.75+.5*f))));return c;}});
  if(worn)skin(m,'HR_weave',Math.max(1,nu>>1),1,(u,v)=>at(u*L,lerp(y0-.03,y0+worn*1.3,v),-.022),{uv:(p,u,v)=>[u*L*.55+sh[0],lerp(.494,.385,v)],tint:()=>[.60,.58,.56]});
}
// Leaves hang on the y axis, run to +x and face +z.
function lattice(q,w,h,{cols=6,bands=[.10,.16,.22,.47,.53,.78,.84,.90],torn=[],dark=.8,paper=[1,.96,.86],back=false}={}){
  const m=new Model(),f=.052,seed=q()*30,wood=(a,b,x,y)=>board(m,a,b,x,y,{q,up:[0,0,1],kind:'wood',dark,segments:1,warp:0});
  for(const x of [f/2,w-f/2])wood([x,0,0],[x,h,0],f,.04);for(const y of [f*.7,h-f*.6])wood([f,y,0],[w-f,y,0],f*1.3,.036);
  const xs=Array.from({length:cols+2},(_,i)=>lerp(f,w-f,i/(cols+1))),ys=[f*1.3,...bands.map(b=>b*h),h-f*1.2];
  for(const x of xs.slice(1,-1))bar(m,[x,f,.006],[x,h-f,.006],.012,.020,{q,up:[0,0,1],tint:dark*1.05,ends:false,under:false});
  for(const y of ys.slice(1,-1))bar(m,[f,y,.003],[w-f,y,.003],.012,.020,{q,up:[0,0,1],tint:dark,ends:false,under:false});
  // Hemp-coloured paper, pasted on from the inside; it meets the bars between its corners, or they would shade it black.
  const nx=Math.max(2,cols>>1),ny=6,px=i=>i===0?f*.6:i===nx?w-f*.6:lerp(xs[0],xs.at(-1),(Math.round(i/nx*(cols+1)-.5)+.5)/(cols+1)),py=j=>j===0?f:j===ny?h-f:lerp(f,h-f,(j+.13)/ny);
  skin(m,'HR_hemp',nx,ny,(u,v,i,j)=>[px(i),py(j),-.012],{uv:p=>[p[0]*1.6+seed,p[1]*1.6],back:back?.8:0,tint:p=>mul(paper,(.66+.62*fbm(p[0]*4+seed,p[1]*4,1,3))*(1-.34*smooth(p[1],.42,.04)))});
  for(const [x,y,r] of torn){const n=7,pts=Array.from({length:n},(_,i)=>{const a=i/n*TAU,k=r*(.6+.7*noise(i*1.7+seed,x*9,y*9));return [x+Math.cos(a)*k,y+Math.sin(a)*k*1.25,-.010];});facet(m,'HR_mud',pts,p=>[p[0],p[1]],[.018,.02,.022]);
    const [a,b]=[pts[n-2],pts[n-1]];facet(m,'HR_hemp',[a,b,add(mix(a,b,.6),[.005,-r*.9,.012])],p=>[p[0]*1.6,p[1]*1.6],mul(paper,.8));}
  return m;
}
const nail=(m,at,w,h,d=.012)=>{const c=[.42,.40,.42],u=()=>[.93,.90],[x,y,z]=at,p=(i,j,k)=>[x+i*w/2,y+j*h/2,z+k*d];for(const f of [[p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1)],[p(1,-1,0),p(1,1,0),p(1,1,1),p(1,-1,1)],[p(-1,1,0),p(-1,-1,0),p(-1,-1,1),p(-1,1,1)],[p(-1,1,0),p(-1,1,1),p(1,1,1),p(1,1,0)],[p(-1,-1,0),p(1,-1,0),p(1,-1,1),p(-1,-1,1)]])facet(m,'HR_iron',f,u,c);};
function leaf(q,w,h,{n=3,kind='brown',dark=.9,thick=.034,battens=[.16,.84]}={}){
  const m=new Model(),b=w/n;
  for(let i=0;i<n;i++)board(m,[b*(i+.5),q.in(0,.012),0],[b*(i+.5),h-q.in(0,.02),0],b*.965,thick,{q,up:[0,0,1],kind,dark,warp:.004});
  for(const y of battens)board(m,[.02,y*h,thick*.5+.014],[w-.02,y*h+q.in(-.01,.01),thick*.5+.014],.075,.032,{q,up:[0,0,1],kind,dark:dark*.86,segments:1});
  for(const y of battens)nail(m,[.0,y*h,thick*.5+.006],.10,.030,.024);
  return m;
}

// ------------------------------------------------------------ household goods
const pots=[ // wide-mouthed, round-bellied, high-shouldered: foot to lip, then in
  [[.60,0],[.72,.12],[.86,.29],[.965,.46],[1,.59],[.985,.70],[.915,.81],[.835,.888],[.80,.925],[.83,.95],[.875,.968],[.86,.994],[.79,.996],[.745,.96],[.76,.90]],
  [[.47,0],[.64,.12],[.83,.28],[.965,.45],[1,.57],[.97,.69],[.86,.805],[.70,.885],[.63,.925],[.665,.948],[.715,.966],[.70,.994],[.62,.996],[.575,.96],[.59,.90]],
  [[.52,0],[.62,.13],[.75,.31],[.89,.50],[.985,.66],[1,.755],[.94,.845],[.80,.908],[.735,.938],[.77,.958],[.82,.974],[.81,.996],[.73,.998],[.69,.965],[.70,.91]]];
const glazes={brown:[1,.95,.88],red:[1,.80,.64],olive:[.84,.88,.70],dark:[.50,.44,.41]};
function jar(m,q,at,h,r,{shape=q()*3|0,lid='bowl',glaze=q.pick(['brown','red','olive','brown']),sides=18,dark=.9,tilt=null,fill=null}={}){
  const prof=[],belt=shape===2?.80:.73,hue=mul(glazes[glaze],dark*q.in(.88,1.04)),seed=q()*40,axes=tilt??upright,s0=q();
  // The picture's wiped waves are jumped over at the raised belt.
  for(const [i,[a,b]] of pots[shape].entries()){const v=i>9?.97:b<belt?.02+.61*b/belt:.82+.16*(b-belt)/(1-belt),last=prof.at(-1);
    if(last&&last[1]<belt*h&&b>=belt&&i<9){const e=lerp(last[0],a*r,(belt*h-last[1])/(b*h-last[1]));prof.push([e+.001,belt*h-.012,on('jar',.63)],[e+.008,belt*h,on('jar',.64)],[e+.008,belt*h,on('jar',.80)],[e+.001,belt*h+.012,on('jar',.82)]);}prof.push([a*r,b*h,on('jar',v)]);}
  lathe(m,'HR_onggi',prof,{at,axes,sides,wob:.014,seed,uv:(u,v)=>[u*(h>.55?2:1)+s0,v],tint:(y,t)=>mul(hue,(.80+.20*smooth(y/h,0,.16))*(.9+.2*noise(t*2,y*5,seed)))});
  if(fill)lathe(m,fill,[[.72*r,h*.86],[.4*r,h*.87],[.001,h*.875]],{at,axes,sides,tint:()=>[.10,.10,.09]});
  if(lid){const R=pots[shape].find((p,i)=>i>8&&p[0]===Math.max(...pots[shape].slice(9).map(p=>p[0])))[0]*r*1.10,L=lid==='bowl'?[[.68,-.006],[.93,-.01],[.96,-.04],[1.02,-.04],[1.03,-.012],[.985,.012],[.90,.08],[.70,.165],[.47,.205],[.45,.245],[.36,.245],[.30,.205],[.01,.205]]:[[.68,-.006],[.90,-.01],[.95,-.045],[1,-.03],[.985,.012],[.84,.085],[.50,.155],[.17,.185],[.125,.215],[.14,.27],[.10,.30],[.01,.30]],hue2=mul(q.pick([[.92,.92,.88],[.92,.80,.66],[.80,.86,.72]]),dark*q.in(.62,.88));
    lathe(m,'HR_onggi',L.map(([a,b],i)=>[a*R,b*R,on('lid',1-i/(L.length-1))]),{at:place(at,axes,[q.in(-.006,.006),h+.035*R,q.in(-.006,.006)]),axes,sides,wob:.012,seed:seed+3,uv:(u,v)=>[u+s0,v],tint:()=>hue2});}
}
// Plaited basket, open to its own y axis.
function basket(m,at,r0,r1,h,{q,axes=upright,sides=16,dark=.8,low=0}={}){
  const k=Math.max(1,Math.round(TAU*(r0+r1)))/2,s0=q(),n=4,out=Array.from({length:n+1},(_,i)=>{const t=i/n;return [lerp(r0,r1,t**.75),h*t,.355-.21*t];}),prof=[[.002,.004,.19],[r0*.96,.004,.36],...out,[r1-.012,h,.16],...out.slice(1,-1).toReversed().map(([a,b,c])=>[a-.012,b,c]),[r0*.9,.014,.36],[.002,.014,.20]];
  lathe(m,'HR_weave',prof,{at,axes,sides,wob:.03,seed:s0*9,uv:(u,v)=>[u*k+s0,v],tint:(y,t,j)=>tone(dark*(j>n+2?.42+.30*y/h:.66+.26*y/h)*(.88+.2*noise(t*2,y*9,s0*9)),.94)});
  for(const [y,k2] of [[h,1.0],[h-.024,1.015]])cord(m,Array.from({length:sides+1},(_,i)=>{const a=i/sides*TAU;return place(at,axes,[Math.cos(a)*(r1*k2-.004),y,Math.sin(a)*(r1*k2-.004)]);}),.010,{q,dark:.62*dark,raw:true});
}
// Straw shoes, toe to +z.
function shoe(q,L=.25){
  const m=new Model(),n=12,wide=a=>.043*(1-.16*Math.cos(a))*(1+.10*Math.abs(Math.sin(a))),rim=(a,h,k=1)=>[Math.sin(a)*wide(a)*k,h,Math.cos(a)*L/2*k],high=a=>.030+.016*Math.max(0,Math.cos(a))+.022*Math.max(0,-Math.cos(a))**3,dark=q.in(.62,.8);
  skin(m,'HR_weave',n,2,(u,v,i,j)=>rim(i%n/n*TAU,j===0?0:j===1?high(i%n/n*TAU)*.55:high(i%n/n*TAU),j===1?1.06:1),{loop:true,uv:(p,u,v)=>[u*.62,.02+v*.09],tint:()=>tone(dark)});
  skin(m,'HR_weave',n,1,(u,v,i,j)=>j?rim(i%n/n*TAU,.008,.55):rim(i%n/n*TAU,high(i%n/n*TAU),.96),{loop:true,uv:(p,u,v)=>[u*.62,.02+v*.09],tint:(p,u,v)=>tone(dark*(v?.30:.6))});
  facet(m,'HR_weave',Array.from({length:n},(_,i)=>rim(i/n*TAU,.009,.57)),p=>[p[0]*2,.45+p[2]*.4],tone(dark*.32));
  skin(m,'HR_weave',4,2,(u,v)=>{const x=u*2-1,z=lerp(L*.485,L*.12,v);return [x*wide(Math.acos(clamp(z/(L/2),-1,1)))*.98*Math.sin(Math.acos(clamp(z/(L/2),-1,1)))**.9,.044+.012*(1-x*x)-(v?0:.012),z];},{uv:(p,u,v)=>[p[0]*2+.3,.02+v*.09],tint:()=>tone(dark*.95)});
  return m;
}
// A tied bundle of straw, butt at the origin, along +y.
function sheaf(q,H=.8,R=.13,{dark=.8,slump=0}={}){
  const m=new Model(),s=q()*20,at=p=>[p[0]+slump*H*(p[1]/H)**2,p[1]-.35*slump*H*(p[1]/H)**2,p[2]],b=new Model();
  lathe(b,'HR_thatch',[[.001,.01],[R*.84,.01],[R*.92,H*.14],[R*.70,H*.50],[R*.98,H*.84],[R*.78,H*.93],[.001,H*.94]],{sides:9,wob:.10,seed:s,uv:(u,v)=>[u*.75+s,v*H*1.0],tint:(y,t,j)=>mul([1,.90,.70],dark*(.52+.34*noise(t*2,y*7,s))*(j<1||j>5?.55:1))});
  for(const [up,n] of [[1,8],[-1,7]])for(let k=0;k<n;k++){const a=(k+q.in(-.3,.3))/n*TAU,c=q()*4|0,o=[Math.cos(a),0,Math.sin(a)],t=[-o[2],0,o[0]],w=R*q.in(.75,1.05),y0=H*(up>0?.74:.20),y1=up>0?H*q.in(1.0,1.18):-H*q.in(-.01,.03),col=mul([1,.92,.74],dark*q.in(.48,.78)),k0=c*.25+.014;
    b.face('HR_fringe',...[[-1,0],[-1,1],[1,1],[1,0]].map(([i,e])=>[i*up,e]).map(([i,e])=>b.vertex('HR_fringe',add(add([0,e?y1:y0,0],o,R*(e?1.08:.93)),t,i*w*(e?.62:.5)),unit(add(o,[0,.3*up,0])),[k0+(i+1)/2*.222,e?.235:.03],col)));}
  cord(b,Array.from({length:11},(_,i)=>{const a=i/9*TAU;return [Math.cos(a)*R*.80,H*.50+i*.0016,Math.sin(a)*R*.80];}),.011,{q,sides:3,dark:.62,raw:true});
  return m.add(b,at,n=>n);
}
// Grain sack on its side: seam end, belly, choked neck, loose mouth.
function sack(m,q,at,yaw,length,r,{tilt=0,dark=1}={}){
  const prof=[[0,.02],[.03,.55],[.10,.84],[.26,1.02],[.44,1.02],[.60,.95],[.72,.74],[.80,.36],[.86,.25],[.92,.44],[1,.46]],n=16,seed=q()*40,v=dark*q.in(.42,.56),ax=[turn([1,0,0],yaw),[0,1,0],turn([0,0,1],yaw)],hem=[];
  skin(m,'HR_hemp',n,prof.length-1,(u,_,i,j)=>{const [t,k]=prof[j],a=-(i%n)/n*TAU,neck=smooth(t,.55,.84),fold=1+neck*.20*Math.sin(a*7+seed)+.07*Math.sin(a*3+seed+t*5)+.11*(noise(t*5,Math.cos(a)*1.6+4,Math.sin(a)*1.6+seed)-.5),x=(t-.45)*length;
    const y=Math.max(-r*.62,Math.sin(a)*r*k*fold*.86)-.045*neck*(1-neck)*4*r+r*.62-(t>.84?r*.45*smooth(t,.8,1):0),p=place(at,ax,[x,y+tilt*x,Math.cos(a)*r*k*fold*1.12]);if(j===8)hem.push(p);return p;},
    {loop:true,uv:(p,u,_,i,j)=>[u*2.6,prof[j][0]*length*1.75],tint:(p,u,_,i,j)=>{const t=prof[j][0],c=v*(.80+.26*noise(p[0]*7,p[1]*7,p[2]*7))*(1-.35*smooth(Math.abs(t-.84),.07,0));return [c,c*.95,c*.84];}});
  cord(m,hem,.011,{q,dark:.7,raw:true});
}
// Straw sack of grain, plugged at both ends, corded three times; it lies along x.
function bale(m,q,at,yaw,L,r,{dark=.8}={}){
  const s0=q()*9,ax=[turn([0,0,1],yaw),turn([1,0,0],yaw),[0,1,0]],n=13,flat=([x,y,z])=>[x,y,Math.max(z,-r*.80)],prof=[[.001,.03],[r*.55,.0],[r*.90,.035],[r,.13],[r*1.03,L*.5],[r,L-.13],[r*.90,L-.035],[r*.55,L],[.001,L-.03]],b=new Model();
  lathe(b,'HR_weave',prof,{sides:n,wob:.05,seed:s0,uv:(u,v)=>[u*TAU*r*1.0+s0,.385+.11*Math.abs(v*L/.115%2-1)],tint:(y,t,j)=>tone(dark*(j<2||j>6?.55:1)*(.70+.30*noise(t*2,y*5,s0)),.98)});
  for(const t of [.17,.5,.83])cord(b,Array.from({length:n+1},(_,i)=>{const a=i/n*TAU,k=r*(t===.5?1.03:1.0)+.006;return [Math.cos(a)*k,L*t+.008*Math.sin(a*2),Math.sin(a)*k];}),.011,{q,sides:3,dark:.62*dark,raw:true});
  m.add(b,p=>{const [x,y,z]=flat(p);return add(at,add(add(mul(ax[0],x),ax[1],y-L/2),[0,z+r*.80,0]));},d=>add(add(mul(ax[0],d[0]),ax[1],d[1]),[0,d[2],0]));
}
// Rolled mat lying along +x.
function rollMat(m,q,at,yaw,L,r,{row=[.632,.745],dark=.8}={}){
  const ax=[turn([1,0,0],yaw),[0,1,0],turn([0,0,1],yaw)],n=14,s=q();
  skin(m,'HR_weave',n,2,(u,v)=>{const a=-u*TAU;return place(at,ax,[(v-.5)*L,r+Math.sin(a)*r*(1+.05*Math.sin(a*2)),Math.cos(a)*r]);},{loop:true,uv:(p,u,v)=>[v*L+s,lerp(row[0],row[1],Math.abs(u*2-1))],tint:(p,u,v)=>tone(dark*(.72+.24*noise(u*9,v*3,s)))});
  for(const e of [-1,1])for(let k=0;k<3;k++){const R=r*(1-k*.3),d=.004*k*0-.012*k;skin(m,'HR_weave',n,1,(u,v)=>{const a=(e>0?-1:1)*u*TAU,w=R*(1-v*.24);return place(at,ax,[e*(L/2+d),r+Math.sin(a)*w,Math.cos(a)*w]);},{loop:true,uv:(p,u,v)=>[u*.4+s,row[0]+v*.02],tint:(p,u,v)=>tone(dark*(v?.34:.74))});}
  facet(m,'HR_weave',Array.from({length:8},(_,i)=>place(at,ax,[L/2-.045,r+Math.sin(-i/8*TAU)*r*.36,Math.cos(-i/8*TAU)*r*.36])),()=>[s,row[0]],tone(dark*.22));
}
function broom(q){ // sorghum besom, head down, along +y
  const m=new Model();pole(m,[[0,.40,0],[.006,.75,0],[0,1.16,.006]],.017,.014,{q,sides:6,dark:.8,step:.5});
  for(let k=0;k<9;k++){const a=k/9*Math.PI+q.in(-.1,.1),t=[Math.cos(a),0,Math.sin(a)],n=[-t[2],0,t[0]],w=q.in(.10,.14),c=.75+(q()*2|0)*.125,l=q.in(-.01,.05),col=mul([1,.96,.9],q.in(.55,.9));
    m.face('HR_fringe',...[[-.4,.58,.26],[-1,l,.49],[1,l,.49],[.4,.58,.26]].map(([i,y,v])=>m.vertex('HR_fringe',add(add([0,y,0],t,i*w),n,y<.2?.03*Math.sin(k*2):0),n,[c+.008+(i>0?.108:0),v],col)));}
  for(const y of [.46,.52])cord(m,Array.from({length:9},(_,i)=>[Math.cos(i/8*TAU)*.034,y,Math.sin(i/8*TAU)*.022]),.007,{q,dark:.6,raw:true});
  return m;
}
function gourd(q,R=.10){ // halved bottle gourd, bowl up, neck to +x
  const m=new Model(),n=14,rows=[[.05,-.72],[.52,-.66],[.88,-.40],[1,-.02],[.93,0],[.80,-.34],[.44,-.56],[.02,-.6]],warp=([x,y,z])=>{const k=smooth(x/R,.3,1);return [x+k*R*.95,y*(1-.45*k),z*(1-.62*k)];},seed=q()*20,b=new Model();
  lathe(b,'HR_onggi',rows.map(([a,y],i)=>[a*R,y*R,on('gourd',i<4?.1+.8*i/3:.5+.4*(i-4)/3)]),{sides:n,uv:(u,v)=>[u*.6+seed,v],tint:(y,t,j)=>mul([1,.90,.76],j<4?.80:.42)});
  return m.add(b,warp);
}

const mortar=(m,q,at)=>{const o={at,sides:14,wob:.04,seed:4};
  lathe(m,'HR_heart',[[.17,0],[.165,.10],[.125,.22],[.12,.27],[.17,.38],[.185,.52],[.18,.545]],{...o,uv:(u,v)=>[u*1.2,v*.6],tint:(y,t)=>tone((.55+.35*smooth(y,0,.3))*(.85+.3*noise(t*2,y*6,1)),.96)});
  lathe(m,'HR_old',[[.18,.545],[.135,.55],[.115,.50],[.07,.42],[.001,.40]],{...o,uv:(u,v)=>{const r=lerp(.10,.002,v),a=u*TAU;return [.875+Math.cos(a)*r,.375+Math.sin(a)*r];},tint:y=>tone(y>.53?.85:.42)});};
function chimney(m,q,at,h){
  const seed=q()*30;lathe(m,'HR_mud',[[.20,-.3],[.20,.1],[.17,h*.5],[.145,h*.95],[.13,h],[.085,h],[.08,h-.12],[.001,h-.14]],{at,sides:12,wob:.09,seed,uv:(u,v)=>[u*.9,v*1.1],tint:(y,t,j)=>mul([.66,.76,.94],(j>4?.10:lerp(1,.34,smooth(y,h*.72,h)))*(.62+.38*smooth(y,0,.4))*(.8+.35*noise(t*2,y*4,seed)))});
  const list=[];for(let y=.05,k=0;y<h*.8;y+=.17,k++)for(let i=0;i<5;i++){const a=(i+k*.5+q.in(-.2,.2))/5*TAU,r=lerp(.17,.125,y/h);list.push([at[0]+Math.cos(a)*r,y,at[2]+Math.sin(a)*r,.085*q.in(.7,1.15),.062*q.in(.8,1.2),.05,-a+Math.PI/2]);}
  cobbles(m,q,list,{keep:.17,moss:.4,dark:.95,hide:p=>Math.hypot(p[0]-at[0],p[2]-at[2])<.11});
}

// Ears of maize under one knot, husks turned back.
function maize(m,q,at,n=4,dark=.85){
  for(let k=0;k<n;k++){
    const a=(k+q.in(-.2,.2))/n*TAU,L=q.in(.15,.19),o=[Math.cos(a),0,Math.sin(a)],d=unit([o[0]*.24,-1,o[2]*.24]),z=unit(cross([-o[2],0,o[0]],d)),x=cross(d,z),p=add(add(at,o,.028),[0,-.05-.03*(k%3),0]),c=mul(q.pick([[1,1,1],[1,.88,.72],[.78,.46,.38]]),dark*q.in(.55,.75)),s0=q();
    lathe(m,'HR_onggi',[[.013,0],[.024,L*.12],[.026,L*.45],[.019,L*.84],[.003,L]],{at:p,axes:[x,d,z],sides:7,uv:(u,v)=>[v*.42+s0,on('corn',1-Math.abs(u*2-1))],tint:()=>c});
  }
  for(let k=0;k<n+2;k++){const a=k*2.2+q(),o=[Math.cos(a),0,Math.sin(a)],t=[-o[2],0,o[0]],l=q.in(.11,.17),c=mul([1,.95,.82],dark*q.in(.55,.85)),u0=q()<.5?.252:.377,p=add(at,[0,.0,0]);
    m.face('HR_fringe',...[[-1,0],[1,0],[1,1],[-1,1]].map(([i,e])=>m.vertex('HR_fringe',add(add(add(p,o,.012+e*.06),[0,-e*l,0]),t,i*.036),o,[u0+(i+1)/2*.120,.628+e*.116],c)));}
  cord(m,Array.from({length:10},(_,i)=>{const a=i/4.5*TAU;return [at[0]+Math.cos(a)*.016,at[1]-.012+i*.003,at[2]+Math.sin(a)*.016];}),.006,{q,dark:.7,raw:true});
}
// A plait of garlic, bulbs packed round its lower end.
function garlic(m,q,at,rows=6,dark=.85){
  const gap=.044,L=.10+rows*gap;cord(m,[[0,.03,0],[.006,-.10,0],[-.005,-L*.6,0],[0,-L,0]].map(p=>add(at,p)),.014,{q,sides:5,dark:.9,step:.12});
  for(let i=0;i<rows;i++)for(let j=0;j<(i<rows-1?3:2);j++){
    const a=j/3*TAU+i*1.05+q.in(-.15,.15),o=[Math.cos(a),0,Math.sin(a)],t=q.in(.85,1.15),d=unit([o[0]*Math.sin(t),-Math.cos(t),o[2]*Math.sin(t)]),z=[-o[2],0,o[0]],x=cross(d,z),r=q.in(.023,.029),c=mul([1,.96,.88],dark*q.in(.56,.78)),s0=q();
    lathe(m,'HR_onggi',[[.005,.0,on('garlic',1)],[r*.66,.022,on('garlic',.7)],[r,.042,on('garlic',.40)],[.004,.060,on('garlic',.05)]],{at:add(add(at,[0,-.10-gap*i,0]),o,.006),axes:[x,d,z],sides:5,uv:(u,v)=>[u*.3+s0,v],tint:()=>c});
  }
}
// Straw mat folded in four.
function foldMat(m,q,at,yaw,w=.62,deep=.40,layers=4){
  const ax=[turn([1,0,0],yaw),[0,1,0],turn([0,0,1],yaw)],h=.030,pts=[],s0=q();
  for(let k=0;k<layers;k++){const f=k%2?-1:1,y=.012+k*h;pts.push([-f*(deep/2-.02),y],[f*.04,y+.004*q()],[f*(deep/2-.02),y]);if(k<layers-1)pts.push([f*(deep/2+.004),y+h*.25],[f*(deep/2+.004),y+h*.75]);}
  const run=[0];for(let i=1;i<pts.length;i++)run.push(run[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  skin(m,'HR_weave',4,pts.length-1,(u,_,i,j)=>place(at,ax,[(.5-u)*w+(j/pts.length-.5)*.02,pts[j][1]+.008*Math.sin(u*5+j),pts[j][0]]),{back:.62,uv:(p,u,_,i,j)=>[u*w+s0,lerp(.632,.744,Math.abs((run[j]/.12)%2-1))],tint:(p,u,_,i,j)=>tone(.74*(.8+.25*noise(u*5,run[j]*4,s0)),1.0)});
}
// A wrapping cloth knotted over somebody's things.
function bundle(m,q,at,r,dye){
  const seed=q()*20,shade=k=>mul(dye,k),fold=(t,y)=>1+.10*Math.sin(t*4+seed)*smooth(y,.2,.9)+.05*Math.sin(t*9+seed*2);
  skin(m,'HR_hemp',16,7,(u,v,i)=>{const t=-(i%16)/16*TAU,y=v,k=[.55,.93,1.05,1.0,.80,.48,.20,.13][Math.round(v*7)]*fold(t,y);return [at[0]+Math.cos(t)*r*k*1.12,at[1]+[0,.10,.34,.60,.82,.95,1.02,1.10][Math.round(v*7)]*r*1.25,at[2]+Math.sin(t)*r*k];},{loop:true,uv:(p,u,v)=>[u*1.6,v*.7],tint:(p,u,v)=>shade((.72+.5*noise(u*16,v*4,seed))*(v>.8?.7:1))});
  for(const [a,l,h] of [[.4,1.0,.35],[3.4,.9,.2],[1.9,.7,-.1],[5.1,.75,.1]]){const o=[Math.cos(a),0,Math.sin(a)],t=[-o[2],0,o[0]],b=add(at,[0,r*1.30,0]);skin(m,'HR_hemp',2,3,(u,v)=>add(add(add(b,o,.01+v*r*l),[0,(h*Math.sin(v*2.2)-.75*v*v)*r+.012*(1-Math.abs(u*2-1)),0]),t,(u-.5)*r*(.16+.62*Math.sin(v*2.4))),{uv:(p,u,v)=>[u*.2,v*.3],tint:(p,u,v)=>shade(.75+.3*u)});}
}

// --------------------------------------------------------------- straw roofs
// Hipped and soft-cornered: courses laid from the eave up, a braided cap on the
// ridge, a net of straw rope tied to poles under the eave.
function thatch(m,q,{x:X=0,z:Z=0,RX,RZ,rx=RX-RZ*.62,peak,eave,thick=.2,sag=.05,courses=7,N=64,power=4.3,round:soft=1.55,moss=.3,dark=1,grey=.4,net=.5,rings=[.33,.60,.86],cap=.25,lumps=.05,rafters=.40,fringe=[.03,.10],tilt=0}){
  const seed=q()*40,dense=Array.from({length:721},(_,i)=>{const a=i/720*TAU,c=Math.cos(a),s=Math.sin(a);return [Math.sign(c)*Math.abs(c)**(2/power)*RX,Math.sign(s)*Math.abs(s)**(2/power)*RZ];}),run=[0];
  for(let i=1;i<721;i++)run.push(run[i-1]+Math.hypot(dense[i][0]-dense[i-1][0],dense[i][1]-dense[i-1][1]));
  const round_=run[720],edge=k=>{const l=(k%1+1)%1*round_;let a=0,b=720;while(b-a>1){const c=a+b>>1;run[c]<=l?a=c:b=c;}return mix(dense[a],dense[b],(l-run[a])/(run[b]-run[a]||1));};
  // e: a point on the eave line, t: 0 at the ridge, 1 at the eave.
  const at=(e,t,off=0)=>{
    const c=clamp(e[0],-rx,rx),dx=e[0]-c,dz=e[1],d=Math.hypot(dx,dz)||1,r=lerp(.1,d,t),x=c+dx/d*r,z=dz/d*r,top=peak-sag*(1-(c/(rx||1))**2),fall=top-eave-.05*(noise(e[0]*.9+seed,e[1]*.9,2)-.5),k=Math.max(0,t);
    const y=top-fall*k**soft+tilt*z/RZ+lumps*2*(fbm(x*1.3+seed,1,z*1.3,2)-.5)*smooth(k,0,.2),s=fall*soft*k**(soft-1)/d,n=unit([dx/d*s,1,dz/d*s]);return add([X+x,y,Z+z],n,off);
  };
  const find=(x,z)=>{x-=X;z-=Z;const c=clamp(x,-rx,rx),dx=x-c,d=Math.hypot(dx,z);if(d<1e-3)return [[c,RZ],0];let a=0,b=60;for(let i=0;i<34;i++){const k=(a+b)/2;Math.abs((c+dx*k)/RX)**power+Math.abs(z*k/RZ)**power<1?a=k:b=k;}return [[c+dx*a,z*a],(d-.1)/(a*d-.1)];};
  const over=(x,z)=>{const [e,t]=find(x,z);return at(e,t)[1];},under=(x,z,gap=0)=>{const [e,t]=find(x,z);return at(e,t,-thick)[1]-gap;};
  const normal=(e,t)=>{const a=at(e,Math.max(0,t-.03)),b=at(e,t+.03),l=Math.hypot(...e)||1,s=[-e[1]/l,0,e[0]/l],d=sub(b,a),n=unit(cross(s,d));return n[1]<0?mul(n,-1):n;};
  const wear=(p,t)=>{const f=fbm(p[0]*1.9+seed,p[1]*2.1,p[2]*1.9,3),v=(.60+.48*f)*dark*lerp(1.04,.86,t),run=noise((p[0]*1.1+p[2])*6+seed,p[1]*.5,3),g=mix([v,v*.93,v*.81],[v*.84,v*.85,v*.84],clamp(grey+.6*(run-.5)));
    return mix(g,[v*.54,v*.58,v*.36],clamp(1.5*moss,0,.88)*smooth(fbm(p[0]*1.5+9+seed,1,p[2]*1.5,3)+.10*t-(p[2]>Z?.05:-.03),.50,.70));};
  const scale=Math.round(round_*.9)/round_,E=Array.from({length:N+1},(_,k)=>edge(k/N));
  for(let c=0;c<courses;c++){
    const a=c/courses,b=(c+1)/courses,last=c===courses-1,shift=[q(),q()],rag=k=>last?0:(noise(k*1.1,c*7+seed,1)-.5)*.26/courses+(noise(k*.33,c*3+seed,4)-.5)*.16/courses;
    const lip=k=>.006+.018*noise(k%N*.31,c*5+seed,7),rows=[[()=>Math.max(0,a-.065),()=>-.018,.70],[()=>a+.40/courses,()=>.003,.98],[k=>b+rag(k%N),lip,1.04]];if(!last)rows.push([k=>b+rag(k%N)+.002,()=>-.018,.60]);
    const ids=rows.map(([t,off,v],j)=>E.map((e,k)=>{const s=t(k),p=at(e,s,off(k)),n=normal(e,s),o=unit([e[0]/RX,-.1,e[1]/RZ]);return m.vertex('HR_thatch',p,j===3?unit(mix(n,o,.75)):j===2?unit(mix(n,o,.28)):n,[k/N*round_*scale+shift[0],s*Math.hypot(e[1],peak-eave)*.9+shift[1]],mul(wear(p,s),v));}));
    for(let j=0;j<rows.length-1;j++)for(let k=0;k<N;k++)m.face('HR_thatch',ids[j][k],ids[j][k+1],ids[j+1][k+1],ids[j+1][k]);
  }
  // Cut ends at the eave, then the dark underside.
  {
    const rim=[[1,.022,0,.98,.25],[1,-.05,.018,.90,-.1],[1,-thick*.62,-.004,.66,-.35],[1,-thick,-.07,.44,-.8]].map(([t,off,out,v,d],j)=>E.map((e,k)=>{const o=unit([e[0]/RX,0,e[1]/RZ]),p=add(at(e,t,off),o,out);return m.vertex('HR_thatch',p,unit([o[0],d,o[2]]),[k/N*round_*scale,j*.06],mul(wear(p,1),v));}));
    for(let j=0;j<3;j++)for(let k=0;k<N;k++)m.face('HR_thatch',rim[j][k],rim[j][k+1],rim[j+1][k+1],rim[j+1][k]);
    const low=[[1,-.07],[.8,0],[.45,0],[0,0]].map(([t,out])=>E.filter((_,k)=>k%2===0).map(e=>{const o=unit([e[0]/RX,0,e[1]/RZ]),p=add(at(e,t,-thick),o,out);return m.vertex('HR_thatch',p,mul(normal(e,t),-1),[(p[0]+p[2])*.8,p[1]*1.4+p[2]*.6],[.30,.255,.195]);}));
    for(let j=0;j<3;j++)for(let k=0;k<N/2;k++)m.face('HR_thatch',low[j][k],low[j][k+1],low[j+1][k+1],low[j+1][k]);
  }
  for(let k=0,n=Math.round(round_/.36);k<n;k++){ // ragged ends below the cut
    const a=edge((k-.72)/n),b=edge((k+.72)/n),e=edge(k/n),o=unit([e[0]/RX,0,e[1]/RZ]),cell=(q()*4|0)*.25,drop=q.in(...fringe),c=mul(tone(1,1.05),q.in(.42,.62)*dark),y=q.in(-.02,.02);
    m.face('HR_fringe',...[[b,0,.02],[b,1,.235],[a,1,.235],[a,0,.02]].map(([p,low,v],i)=>{const r=add(at(p,1,-thick*.55),o,low?-.035:.012);return m.vertex('HR_fringe',[r[0],r[1]+y-low*(thick*.42+drop),r[2]],unit(add(o,[0,.5,0])),[cell+(i<2?.236:.014),v],c);}));
  }
  const cover=z=>cap?(Math.abs(z)<cap?.055-.02*(z/cap)**2:0):0;
  if(cap){ // the braid sheds rain to both sides
    const L=rx+.24,S=[1.05,1,.6,.14,0,-.14,-.6,-1,-1.05],n=Math.round(L*2/.2),s0=q();
    skin(m,'HR_weave',n,8,(u,v,i,j)=>{const x=lerp(-L,L,u),s=S[j],z=s*cap*(1+.10*noise(x*5,s+3,seed)),end=i===0||i===n?-.05:0;return [X+x,over(X+x,Z+z)+(Math.abs(s)>1?-.012:cover(z)+.012*(noise(x*9,s*2,seed)-.5))+end,Z+z];},
      {uv:(p,u,v,i,j)=>[u*L*2*.42+(S[j]<0?.37:0)+s0,.004+.117*Math.min(1,Math.abs(S[j]))],tint:(p,u,v,i,j)=>mul([.92,1,1.22],dark*(.56+.28*noise(p[0]*6,j*.7,seed))*(Math.abs(S[j])>=1?.7:j===4?.62:1))});
  }
  if(net){
    const n=Math.round((rx*2+.9)/net),tie=RZ*.955,zs=[1.012,1.0,.9,.72,.52,.32,cap/RZ+.02,cap/RZ*.7,0];
    for(let i=0;i<=n;i++){
      const x=lerp(-rx-.45,rx+.45,(i+q.in(-.12,.12))/n),pt=(z,lift=.012)=>[X+x+.03*Math.sin(z*5+i),over(X+x,Z+z)+cover(z)+lift,Z+z],e=find(X+x,Z+RZ*.5)[0][1],wrap=s=>[[X+x,under(X+x,Z+s*e*.93)-.05,Z+s*e*.93],[X+x,over(X+x,Z+s*e)-thick-.03,Z+s*e*.99],add(pt(s*e),[0,-thick*.4,s*.03])];
      cord(m,[...wrap(1),...zs.slice(1).map(z=>pt(z*e*(z>.99?.985:1))),...zs.slice(1,-1).toReversed().map(z=>pt(-z*e*(z>.99?.985:1))),...wrap(-1).toReversed()],.0125,{q,dark:.62*dark,raw:true});
    }
    for(const t of rings)cord(m,Array.from({length:N+1},(_,k)=>at(E[k],t+.010*Math.sin(k*.9+t*9)*(k%N?1:0),.028)),.0125,{q,sides:3,dark:.60*dark,raw:true});
    for(const s of [1,-1])for(let k=0;k<3;k++){const e=[s*RX*.985,(k-1)*RZ*.52],f=find(X+e[0]*.9,Z+e[1]*.9)[0];const o=unit([f[0]/RX,0,f[1]/RZ]);cord(m,[add(at(f,.93,-thick),[0,-.045,0]),add(at(f,1,-thick*.9),o,.02),add(at(f,1,-.03),o,.028),...[.985,.8,.55,.3,.06].map(t=>at(f,t,.03))],.0115,{q,dark:.6*dark,raw:true});}
    for(const s of [1,-1])pole(m,[-.74,-.4,0,.4,.74].map(u=>{const e=find(X+RX*u,Z+s*RZ*.5)[0];return add(at(e,.945,-thick),[0,-.035,0]);}),.017,.014,{q,sides:5,dark:.7,step:.9});
  }
  if(rafters)for(let k=0,n=Math.round(round_/rafters);k<n;k++){const e=edge((k+.5+q.in(-.12,.12))/n);pole(m,[at(e,.50,-thick-.05),at(e,.955,-thick-.022)],.036,.029,{q,sides:6,dark:.62,step:9});}
  return {at,over,under,edge};
}

// Split boards or slabs of bark in courses from both eaves, no nail in them:
// poles, stones and rope hold them down.
function shingles(m,q,{x:[x0,x1],z:[zb,zf],zr=(zb+zf)/2,ridge,eave,expose=.33,long=.60,w=[.17,.30],kinds=['grey','grey','brown'],thick=.026,sag=.05,poles=[.24,.56,.86],stones=6,dark=1,ropes=3,curl=0,deck=true}){
  const eaves=Array.isArray(eave)?eave:[eave,eave],seed=q()*30,info={};
  for(const s of [1,-1]){
    const ze=s>0?zf:zb,ye=eaves[s>0?1:0],run=Math.abs(ze-zr),S=Math.hypot(run,ridge-ye),n=unit([0,run,s*(ridge-ye)]),at=(x,d,o=0)=>{const t=d/S,u=(x-x0)/(x1-x0)*2-1,p=[x,lerp(ye,ridge,t)-sag*(1-u*u)*(.4+.6*t)+.03*(noise(x*1.3+seed,t*2,s+2)-.5),lerp(ze,zr,t)];return add(p,n,o);};
    info[s]=at;const rows=Math.ceil((S-long*.55)/expose)+1;
    if(deck){skin(m,'HR_old',4,2,(u,v)=>at(lerp(s>0?x0+.03:x1-.03,s>0?x1-.03:x0+.03,u),lerp(.05,S,v),-.035),{uv:p=>[.40+(p[2]*.3+9)%.2,p[0]*.6],tint:()=>[.12,.11,.10],back:2.2});}
    for(let r=0;r<rows;r++){let x=x0-q()*.08;while(x<x1-.05){
      const b=Math.max(.09,Math.min(q.in(...w),x1+.05-x)),c=x+b/2,d0=Math.max(-.02,r*expose+q.in(-.035,.035)),d1=Math.min(S+(s<0?.07:.02),d0+long*q.in(.9,1.06)),k=q.pick(kinds),lift=.012+thick*(1.6+q()*.7),v=dark*q.in(.62,1.02)*(r===0?.92:1),skew=q.in(-.018,.018);x+=b*.985;
      if(!curl){bar(m,at(c+skew,d0,lift),at(c-skew,d1,.006),b*.98,thick*q.in(.8,1.25),{q,up:n,kind:k,tint:v,ends:1,under:r===0||x<x0+.45||x>x1-.25});continue;}
      const cc=cut(q,k,b),arc=curl*q.in(.6,1.3),side=s;skin(m,cc.name,3,2,(u,t)=>{const e=(u-.5)*side,l=lerp(d0,d1,t);return at(c+e*b*1.04+skew*(1-2*t),l,lerp(lift+.012,.008,t)+arc*(.25-e*e)*b-(t===0?.0:0));},{uv:(p,u,t)=>[cc.u+u*b*cc.s,cc.v+t*long*cc.s],tint:(p,u,t)=>tone(v*(.74+.42*noise(u*4+c*9,t*4,r))*(t===0?.8:1),.95),back:.45});
    }}
    for(const f of poles){const d=S*f*.94;pole(m,[-.02,.3,.66,1.02].map(u=>at(lerp(x0,x1,u),d+q.in(-.05,.05),thick*2+.05+q.in(0,.012))),.036,.028,{q,name:q()<.5?'HR_pine':'HR_heart',sides:6,step:.9,dark:.85});}
    const list=[];for(let i=0;i<stones;i++){const f=poles[i%poles.length],p=at(lerp(x0+.25,x1-.25,(i+q.in(.2,.8))/stones),S*f*.94+.13,thick*2+.055),a=q.in(.10,.16);list.push([...p,a,a*q.in(.42,.6),a*q.in(.7,.95),q()*3]);}
    cobbles(m,q,list,{keep:.15,moss:.35,dark:1.02});
  }
  // Ridge boards, and rope from pole to pole across them.
  for(const s of [1,-1])for(let i=0,k=Math.ceil((x1-x0)/1.5);i<k;i++){const S=Math.hypot(Math.abs((s>0?zf:zb)-zr),ridge-eaves[s>0?1:0]),a=lerp(x0-.04,x1+.04,i/k),b=lerp(x0-.04,x1+.04,(i+1)/k)+.10,p=info[s](a,S-.075,thick*2+.022+i%2*.01),r=info[s](Math.min(b,x1+.05),S-.075,thick*2+.022+i%2*.01);board(m,p,r,.20,.024,{q,up:unit([0,Math.abs((s>0?zf:zb)-zr),s*(ridge-eaves[s>0?1:0])]),dark:.9,segments:2});}
  for(let i=0;i<ropes;i++){const x=lerp(x0+.35,x1-.35,ropes>1?i/(ropes-1):.5)+q.in(-.1,.1),path=[];for(const s of [1,-1]){const S=Math.hypot(Math.abs((s>0?zf:zb)-zr),ridge-eaves[s>0?1:0]),row=[.20,.24,.40,.56,.72,.88,.985].map(f=>info[s](x+.03*Math.sin(f*9+i),S*f*.99,thick*2+(poles.some(p=>Math.abs(p*.94-f*.99)<.04)?.105:.05)));path.push(...(s>0?row:row.toReversed()));}cord(m,path,.013,{q,dark:.66,raw:true});}
  return info;
}
// Logs laid one on the other, notched past the corner, earth pressed between.
function logwall(m,q,a,b,y0,y1,{r=.082,half=0,holes=[],past=.17,dark=.95,bark=.3}={}){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),d=[(b[0]-a[0])/L,0,(b[1]-a[1])/L],out=cross(d,[0,1,0]),at=(s,y,o=0)=>[a[0]+d[0]*s+out[0]*o,y,a[1]+d[2]*s+out[2]*o],pitch=r*2.16;
  for(let k=0,y=y0+r+half*pitch;y<y1;k++,y+=pitch){
    let cuts=[[-past*q.in(.75,1.15),L+past*q.in(.75,1.15)]];for(const [h0,h1,e0,e1] of holes)if(y>e0&&y<e1)cuts=cuts.flatMap(([s,e])=>e<=h0||s>=h1?[[s,e]]:[[s,h0-.02],[h1+.02,e]].filter(([s,e])=>e-s>.08));
    for(const [s,e] of cuts)log(m,at(s,y+q.in(-.006,.006)),at(e,y+q.in(-.006,.006)),r*q.in(.92,1.06),r*q.in(.88,1.0),{q,bark:q()<bark?'HR_pine':'HR_heart',sides:7,bend:.004,dark});
  }
  const solid=[];let s0=0;for(const [h0,h1,e0,e1] of [...holes].sort((x,y)=>x[0]-y[0])){solid.push([s0,h0,y0,y1],[h0,h1,y0,e0],[h0,h1,e1,y1]);s0=h1;}solid.push([s0,L,y0,y1]);
  for(const [s,e,c,f] of solid)if(e-s>.02&&f-c>.02)skin(m,'HR_mud',Math.max(1,Math.round((e-s)/.5)),Math.max(1,Math.round((f-c)/.45)),(u,v)=>at(lerp(s,e,u),lerp(c,f,v),r*.60),{uv:p=>[(p[0]+p[2])*.7,-p[1]*.7],tint:p=>mul([.74,.86,1],.8+.3*noise(p[0]*3,p[1]*3,p[2]*3))});
}

// -------------------------------------------------------------------- houses
// Trodden earth with a stone edge, sunk where the ground falls away.
function terrace(m,q,[x0,x1],[z0,z1],y,{moss=.45,stone=.12,keep=.2}={}){
  const top=(u,v)=>{const x=lerp(x0,x1,u),z=lerp(z1,z0,v);return [x,y+.018*(noise(x*2.2,1,z*2.2)-.5),z];};
  skin(m,'HR_mud',8,6,top,{uv:p=>[p[0]*.7,p[2]*.7],tint:p=>mul([.50,.60,.80],.70+.5*fbm(p[0]*1.8,2,p[2]*1.8,3))});
  for(const [a,b] of [[[x0,z1],[x1,z1]],[[x1,z1],[x1,z0]],[[x1,z0],[x0,z0]],[[x0,z0],[x0,z1]]])facet(m,'HR_mud',[[a[0],-.3,a[1]],[b[0],-.3,b[1]],[b[0],y,b[1]],[a[0],y,a[1]]],p=>[(p[0]+p[2])*.7,p[1]*.7],[.36,.42,.55]);
  const o=.01;cobbles(m,q,kerb(q,[[x0-o,z1+o],[x1+o,z1+o],[x1+o,z0-o],[x0-o,z0-o],[x0-o,z1]],stone,y-stone*.92),{keep,moss,hide:p=>p[1]<-.16||p[0]>x0+.07&&p[0]<x1-.07&&p[2]>z0+.07&&p[2]<z1-.07&&p[1]<y});
}
// A leaf of width w on its hinge, swung out by `open`; side -1 has the hinge on the right.
const hang=(m,door,w,[x,y,z],open,side=1,o={})=>m.stand(door,side>0?{at:[x,y,z],yaw:-open,...o}:{at:[x-w*Math.cos(open),y,z+w*Math.sin(open)],yaw:open,...o});
const step=(m,q,at,size,yaw=0)=>cobbles(m,q,[[...at,...size,yaw]],{keep:.35,level:3,moss:.3,hide:p=>p[1]<-.2});
const frame_=(m,q,x0,x1,y0,y1,z,{dark=.78,w=.075}={})=>{for(const x of [x0,x1])board(m,[x,y0,z],[x,y1,z],w,.08,{q,up:[0,0,1],kind:'wood',dark,segments:1});for(const y of [y0,y1])board(m,[x0-w/2,y,z+.004],[x1+w/2,y,z+.004],.08,w,{q,kind:'wood',dark:dark*.92,segments:1});};
const rail=(m,q,a,b,y,o)=>board(m,[a[0],y,a[1]],[b[0],y,b[1]],.075,.085,{q,kind:'wood',dark:.8,warp:.004,...o});

// Three bays: a kitchen black with smoke, two papered rooms behind a narrow porch.
function hut1(){
  const m=new Model(),q=rng(1101),{under}=thatch(m,q,{RX:2.30,RZ:1.88,z:.075,peak:3.55,eave:2.18,sag:.06,moss:.28}),F=1.04,K=1.42,B=-1.42,W=1.88,y0=.12;
  terrace(m,q,[-2.06,2.08],[-1.62,1.74],y0);
  const sooty=p=>clamp(1.3*Math.exp(-(((p[0]+1.24)/.44)**2))*smooth(p[1],1.10,1.75)+.5*smooth(p[1],1.9,2.3)),top=(x,z)=>under(x,z,-.02),wall=(a,b,y=y0,h=top,o={})=>daub(m,q,a,b,y,h,o);
  wall([-W,K],[-1.60,K],y0,top,{soot:sooty});wall([-.88,K],[-.62,K],y0,top,{soot:sooty});wall([-1.60,K],[-.88,K],1.78,top,{worn:0,soot:p=>sooty(p)*1.2});
  wall([-.62,F],[-.36,F]);wall([.44,F],[.98,F]);wall([1.54,F],[W,F]);wall([-.36,F],[.44,F],1.75,top,{worn:0});wall([.98,F],[1.54,F],1.58,top,{worn:0});wall([.98,F],[1.54,F],y0,.86);wall([-.36,F],[.44,F],y0,.48,{worn:.1});
  wall([-.62,K],[-.62,F]);for(const [z,e] of [[F,-.2],[-.2,B]])wall([W,z],[W,e],y0,top,{worn:.24});for(const [a,b] of [[W,.66],[.66,-.62],[-.62,-W]])wall([a,B],[b,B],y0,top,{worn:.28});
  for(const [z,e] of [[B,-.1],[-.1,K]])wall([-W,z],[-W,e],y0,top,{worn:.24,soot:p=>.45*smooth(p[1],1.3,2.2)});
  for(const [x,z] of [[-W,K],[-.62,K],[-W,B],[-.62,B],[.66,B],[W,B],[W,F],[.66,F],[-W,-.1],[W,-.2]])beam(m,q,[x,-.02,z],[x+q.in(-.02,.02),under(x,z,-.03),z],.080,.066,{crook:.020,dark:x<-.6?.72:.92});
  for(const x of [.66,W]){beam(m,q,[x,.10,K+.02],[x-.02,2.14,K+.02],.070,.058,{crook:.028});cobbles(m,q,[[x,.10,K+.02,.15,.09,.14]],{keep:.4});}
  beam(m,q,[-W-.07,2.16,K+.02],[W+.07,2.19,K+.03],.066,.056,{crook:.012,dark:.8,step:.8});
  rail(m,q,[-W,K+.012],[-.62,K+.012],1.80,{dark:.40});rail(m,q,[-.62,F+.012],[W,F+.012],1.78);rail(m,q,[-.62,F+.012],[W,F+.012],.46);
  for(const y of [.72,1.62]){rail(m,q,[W,B-.012],[-W,B-.012],y);for(const x of [W+.012,-W-.012])rail(m,q,[x,x>0?F:K],[x,B],y);}
  frame_(m,q,-1.60,-.88,.15,1.78,K+.014,{dark:.42});frame_(m,q,-.36,.44,.47,1.77,F+.012);frame_(m,q,.98,1.54,.86,1.60,F+.014);
  gloom(m,[-1.80,-.70],[y0+.01,2.35],[-1.30,K-.02],.12);gloom(m,[-.60,1.82],[y0+.01,2.35],[-1.34,F-.03],.10);
  for(const s of [0,1])m.stand(lattice(q,.375,1.22,{cols:4,torn:s?[[.20,.86,.035],[.09,.22,.045]]:[]}),{at:[s?.043:-.336,.51,F+.022]});
  m.stand(lattice(q,.50,.68,{cols:5,bands:[.2,.4,.6,.8],torn:[[.3,.4,.03]]}),{at:[1.01,.89,F+.022]});
  // The kitchen leaf stands folded back; inside, the hearth and its iron pot.
  m.stand(leaf(q,.33,1.56,{n:2,kind:'wood',dark:.52}),{at:[-1.60,.18,K+.07],yaw:Math.PI+.10});
  skin(m,'HR_mud',5,3,(u,v)=>[lerp(-1.72,-.92,u),[.13,.40,.44,.44][Math.round(v*3)],[.42,.40,.30,-.4][Math.round(v*3)]],{uv:p=>[p[0]*.7,p[1]*.7-p[2]*.7],tint:()=>[.26,.29,.33]});
  lathe(m,'HR_onggi',[[.20,.40,on('iron',.1)],[.27,.52,on('iron',.4)],[.285,.60,on('iron',.6)],[.25,.62,on('iron',.7)],[.12,.67,on('iron',.9)],[.03,.70,on('iron',.95)],[.001,.705,on('iron',.95)]],{at:[-1.30,0,.06],sides:14,uv:(u,v)=>[u*2,v],tint:()=>[.62,.58,.55]});
  // Porch of three long boards on a beam, stepping stone before it.
  for(let i=0;i<3;i++)board(m,[-.55,.445-.004*i,F+.10+i*.124],[W-.02,.448-.004*i,F+.10+i*.124],.118,.042,{q,kind:i===2?'grey':'brown',dark:.98,warp:.003});
  beam(m,q,[-.56,.375,K-.06],[W,.378,K-.06],.048,.044,{crook:.006,dark:.75,step:.9});for(const x of [-.50,.16,1.30])beam(m,q,[x,.02,K-.06],[x,.36,K-.06],.045,.042,{crook:0,dark:.7,sides:7,step:1});
  step(m,q,[.06,.12,1.66],[.40,.15,.17],.05);
  // By the kitchen: water jar with a dipper, mortar and pestle, a besom.
  jar(m,q,[-.70,y0-.02,1.68],.46,.185,{shape:1,lid:null,fill:'HR_onggi'});m.stand(gourd(q,.085),{at:[-.69,.50,1.66],yaw:.7,roll:.12,pitch:.1});
  mortar(m,q,[-1.88,y0-.03,1.72]);beam(m,q,[-1.90,y0+.40,1.74],[-1.73,1.42,1.60],.036,.034,{crook:.008,sides:7,dark:.95});
  m.stand(broom(q),{at:[-1.60,y0+.02,1.68],pitch:-.15,roll:-.05,yaw:.3});
  // A stub of a chimney behind the far room, daub over stones.
  chimney(m,q,[1.34,0,-1.63],1.30);
  return m;
}

// Field stone laid in earth between two corners.
function rubble(m,q,a,b,y0,h,{size=[.22,.40],course=.20,keep=.15,moss=.4,holes=[]}={}){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),d=[(b[0]-a[0])/L,0,(b[1]-a[1])/L],out=cross(d,[0,1,0]),yaw=Math.atan2(-d[2],d[0]),at=(s,y,o)=>[a[0]+d[0]*s+out[0]*o,y,a[1]+d[2]*s+out[2]*o],list=[];
  for(let y=y0-.12;y<h-.04;){const c=course*q.in(.85,1.2)*(y<y0?1.15:1);for(let s=-q()*.14;s<L;){const w=q.in(...size),e=s+w/2;if(!holes.some(([p,r])=>e>p-.03&&e<r+.03))list.push([...at(clamp(e,.05,L-.05),y+c/2,.045+.02*(1-y/h)),w*.54,c*q.in(.56,.66),.10*q.in(.85,1.15),yaw+q.in(-.10,.10)]);s+=w*.97;}y+=c*.94;}
  let s0=0;for(const [s,e] of [...holes,[L,L]]){if(s-s0>.02)skin(m,'HR_mud',Math.max(1,Math.round((s-s0)/.4)),4,(u,v)=>at(lerp(s0,s,u),lerp(y0-.1,h,v),v>.99?.03:.088+.03*(noise(u*(s-s0)*4,v*5,h)-.5)),{uv:p=>[(p[0]+p[2])*.7,-p[1]*.7],tint:(p,u,v)=>mul([.60,.70,.86],.62+.5*noise(p[0]*3+p[2]*3,p[1]*4,3))});s0=e;}
  cobbles(m,q,list,{keep,moss,hide:p=>(p[0]-a[0])*out[0]+(p[2]-a[1])*out[2]<.07||p[1]<-.2});
}
// An old household: field stone to the sill, a ridge that has given way, wood stacked for a winter.
function hut2(){
  const m=new Model(),q=rng(2202),{under}=thatch(m,q,{x:.42,z:.075,RX:1.90,RZ:1.88,rx:.94,peak:3.44,eave:2.14,sag:.23,moss:.8,dark:.82,grey:.7,lumps:.08,net:.64,rings:[.36,.66,.9],cap:.23,N:58}),K=1.38,B=-1.42,E=-1.14,W=1.88,y0=.10,sill=.88,top=(x,z)=>under(x,z,-.02);
  terrace(m,q,[E-.16,2.06],[-1.62,1.70],y0);
  rubble(m,q,[E,K],[W,K],y0,sill,{holes:[[1.16,1.98]]});rubble(m,q,[W,K],[W,B],y0,sill);rubble(m,q,[W,B],[E,B],y0,sill,{size:[.30,.50],course:.23});
  for(const [a,b] of [[E,.02],[.84,W]])daub(m,q,[a,K],[b,K],sill-.03,top,{worn:.05});daub(m,q,[.02,K],[.84,K],1.66,top,{worn:0});
  for(const [z,e] of [[K,0],[0,B]])daub(m,q,[W,z],[W,e],sill-.03,top,{worn:.09});for(const [a,b] of [[W,.38],[.38,E]])daub(m,q,[a,B],[b,B],sill-.03,top,{worn:.09});daub(m,q,[E,B],[E,K],y0,top,{worn:.2});
  for(const [x,z] of [[E,K],[W,K],[E,B],[.38,B],[W,B],[W,0]])beam(m,q,[x,-.02,z],[x+q.in(-.03,.03),under(x,z,-.03),z],.086,.068,{crook:.03,dark:.8});
  beam(m,q,[E-.06,2.10,K+.03],[W+.07,2.13,K+.03],.066,.056,{crook:.02,dark:.72,step:.8});rail(m,q,[E,K+.014],[W,K+.014],1.70,{dark:.62});rail(m,q,[W+.014,K],[W+.014,B],1.60,{dark:.7});rail(m,q,[W,B-.014],[E,B-.014],1.60,{dark:.7});
  frame_(m,q,.06,.80,.24,1.67,K+.02,{dark:.6,w:.08});frame_(m,q,1.18,1.60,1.06,1.46,K+.02,{dark:.7,w:.06});gloom(m,[E+.05,W-.05],[y0+.01,2.3],[B+.08,K-.02],.10);
  m.stand(lattice(q,.35,1.34,{cols:3,dark:.66,torn:[[.20,.55,.05]],paper:[.86,.80,.68]}),{at:[.085,.28,K+.02]});hang(m,lattice(q,.35,1.34,{cols:3,dark:.66,torn:[[.12,.90,.06],[.22,.30,.05]],paper:[.86,.80,.68],back:true}),.35,[.785,.27,K+.05],1.30,-1,{roll:.025});
  m.stand(lattice(q,.35,.34,{cols:3,bands:[.33,.66],dark:.7}),{at:[1.215,1.09,K+.02]});step(m,q,[.40,.10,1.66],[.42,.12,.18],-.06);
  // Food for the winter on a pole under the eave.
  const y=1.86,z=1.68;pole(m,[[-.98,y,z],[.4,y-.03,z+.01],[1.80,y+.01,z]],.017,.015,{q,sides:6,step:.8,dark:.8});for(const x of [-.86,.42,1.70])cord(m,[[x,y-.02,z],[x+.01,under(x,z)+.02,z-.02]],.007,{q,dark:.7});
  for(const x of [-.74,-.46,-.16])maize(m,q,[x,y-.03,z+q.in(-.01,.01)],5);for(const x of [1.12,1.42])garlic(m,q,[x,y-.02,z],6);
  // Lean-to: split wood out of the rain.
  for(const s of [-1.36,1.20])beam(m,q,[-2.20,-.28,s],[-2.18,1.40,s],.052,.044,{crook:.03,dark:.85});beam(m,q,[-2.18,1.42,-1.52],[-2.17,1.40,1.34],.046,.040,{crook:.015,step:.9});
  for(let i=0;i<6;i++){const s=lerp(-1.42,1.24,i/5);pole(m,[[E-.02,1.90,s+q.in(-.04,.04)],[-2.30,1.38,s]],.030,.026,{q,sides:6,step:9,dark:.7});}
  penthouse(m,q,[E+.02,1.97],[-2.33,1.42],[-1.56,1.38]);
  for(const s of [-2.12,-1.60])log(m,[s,.05,-1.24],[s,.05,1.08],.05,.045,{q,sides:6,bend:.005});
  const heap=Array(12).fill(.10);for(let k=0;k<78;k++){let i=0,best=9;heap.forEach((h,j)=>{const v=h+q()*.05+(j>9?(j-9)*.24:0);if(v<best){best=v;i=j;}});if(heap[i]>1.06)break;const r=q.in(.080,.112),half=q()<.22;split(m,[-1.86+q.in(-.03,.03),heap[i]+r*.60,-1.12+i*.186+q.in(-.02,.02)],[1,q.in(-.04,.04),q.in(-.05,.05)],q.in(.54,.62),r*(half?1:1.30),{q,roll:q()*TAU,arc:half?TAU/2:TAU/4,age:q.in(.35,.95)});heap[i]+=r*1.42;}
  return m;
}
// A slope of old straw between a high and a low edge, falling along x.
function penthouse(m,q,[xa,ya],[xb,yb],[z0,z1],{courses=3,thick=.11,dark=.8,moss=.7}={}){
  const seed=q()*30,S=Math.hypot(xb-xa,yb-ya),s=Math.sign(xb-xa),n=unit([(ya-yb)*s,Math.abs(xb-xa),0]),at=(u,t,o=0)=>{const z=s<0?lerp(z1,z0,u):lerp(z0,z1,u),p=[lerp(xa,xb,t),lerp(ya,yb,t)+.05*(fbm(z*1.6+seed,t*2,3,2)-.5)-.03*Math.sin(u*Math.PI),z];return add(p,n,o);},N=12;
  const wear=(p,k)=>{const f=fbm(p[0]*2+seed,p[1]*2,p[2]*2,3),v=(.55+.5*f)*dark*k;return mix([v,v*.94,v*.83],[v*.54,v*.58,v*.36],moss*smooth(fbm(p[0]*1.6+seed,4,p[2]*1.6,3),.46,.66));};
  for(let c=0;c<courses;c++){const a=c/courses,b=(c+1)/courses,sh=q();skin(m,'HR_thatch',N,3,(u,v,i,j)=>at(u,[Math.max(0,a-.04),a+.45/courses,b+(c<courses-1?(noise(i*.9,c*5,seed)-.5)*.10:0),b+(c<courses-1?(noise(i*.9,c*5,seed)-.5)*.10:0)][j],[-.01,.01,.022,-.02][j]),{uv:(p,u,v,i,j)=>[p[2]*.9+sh,(a+[0,.45,1,1][j]/courses)*S*.9+sh],tint:(p,u,v,i,j)=>wear(p,[.7,.98,1.04,.5][j])});}
  for(const [f,g] of [[u=>at(u,1,.0),u=>at(u,1,-thick)]])skin(m,'HR_thatch',N,1,(u,v)=>v?g(u):f(u),{uv:(p,u,v)=>[p[2]*.9,v*.1],tint:(p,u,v)=>wear(p,v?.5:.85)});
  for(const e of [0,1])skin(m,'HR_thatch',4,1,(u,v)=>at(e,e?1-u:u,v?-thick:.0),{uv:(p,u,v)=>[u*S*.3,v*.1],tint:(p,u,v)=>wear(p,v?.45:.8)});
  skin(m,'HR_thatch',4,2,(u,v)=>at(1-u,v,-thick),{uv:p=>[p[2]*.8,p[0]],tint:()=>[.28,.24,.18]});
  for(let k=0;k<9;k++){const a=at((k-.1)/9,1,-thick*.6),b=at((k+1.1)/9,1,-thick*.6),c0=(q()*4|0)*.25,c=mul(tone(1,1.05),q.in(.42,.6)*dark),d=q.in(.10,.17);m.face('HR_fringe',...[[a,0],[b,0],[b,1],[a,1]].map(([p,e],i)=>m.vertex('HR_fringe',[p[0]+s*(.012+e*.02),p[1]-e*d,p[2]],[s,.3,0],[c0+(i===1||i===2?.236:.014),e?.235:.02],c)));}
  for(const t of [.30,.78])pole(m,[at(-.02,t,.05),at(.5,t+.03,.05),at(1.02,t,.05)],.024,.020,{q,sides:5,step:.9,dark:.8});
}

// Mountain house: logs and earth under split boards that only stones hold down.
function hut3(){
  const m=new Model(),q=rng(3303),K=1.30,B=-1.34,W=1.78,y0=.10,H=2.32,zr=.075,ridge=3.34,eave=2.00,fall=z=>ridge-(ridge-eave)*Math.abs(z-zr)/1.87;
  terrace(m,q,[-2.02,2.02],[-1.60,1.74],y0,{stone:.13});
  q.warm=.955;logwall(m,q,[-W,K],[W,K],y0,H,{r:.094,holes:[[1.36,2.08,.1,1.72],[2.66,3.10,1.02,1.42]]});logwall(m,q,[W,B],[-W,B],y0,H,{r:.094});
  logwall(m,q,[W,K],[W,B],y0,H,{r:.094,half:.5});logwall(m,q,[-W,B],[-W,K],y0,H,{r:.094,half:.5});
  shingles(m,q,{x:[-2.24,2.24],z:[-1.80,1.95],zr,ridge,eave,sag:.07,stones:7});
  // Gables of daub with a hole for the smoke.
  for(const s of [1,-1]){const a=[s*W,s>0?K:B],b=[s*W,s>0?B:K];daub(m,q,a,b,H-.04,(x,z)=>fall(z)-.05,{worn:0,soot:p=>smooth(p[1],2.55,3.0)*.8,cell:.3});
    facet(m,'HR_mud',[[s*(W+.075),2.72,zr+s*.26],[s*(W+.075),2.72,zr-s*.26],[s*(W+.075),3.06,zr]],p=>[p[2],p[1]],[.022,.024,.026]);for(const z of [-.14,0,.13])bar(m,[s*(W+.085),2.70,zr+z],[s*(W+.085),3.02-Math.abs(z)*.9,zr+z],.022,.022,{q,up:[s,0,0],kind:'rough',tint:.55,ends:false,under:false});}
  for(const [z,y] of [[zr,ridge-.13],[zr+.95,fall(zr+.95)-.13],[zr-.95,fall(zr-.95)-.13],[K,fall(K)-.13],[B,fall(B)-.13]])log(m,[-2.18,y-.035,z],[2.18,y-.03,z],.062,.056,{q,bark:'HR_heart',sides:7,bend:.004,dark:.8});
  for(let i=0;i<9;i++)for(const [z,e] of [[K-.1,1.90],[B+.1,-1.75]]){const x=lerp(-2.1,2.1,i/8)+q.in(-.05,.05);pole(m,[[x,fall(z)-.10,z],[x,fall(e)-.075,e]],.034,.028,{q,sides:6,step:9,dark:.7});}
  gloom(m,[-W+.05,W-.05],[y0+.01,2.26],[B+.05,K-.06],.10);
  frame_(m,q,-.40,.28,.14,1.70,K+.06,{dark:.66,w:.09});m.stand(leaf(q,.62,1.50,{n:3,kind:'brown',dark:.72}),{at:[-.36,.19,K+.06],yaw:-.24});
  frame_(m,q,.90,1.30,1.02,1.42,K+.06,{dark:.66,w:.07});for(let i=0;i<4;i++)bar(m,[.98+i*.08,1.04,K+.05],[.98+i*.08,1.40,K+.05],.024,.022,{q,up:[0,0,1],kind:'rough',tint:.7,ends:false});
  // Snowshoes on a peg, hives cut from hollow logs, wood by the door.
  for(const [x,r,y] of [[-.86,.10,1.40],[-.70,-.16,1.34]]){const o=[Array.from({length:15},(_,i)=>{const a=i/14*TAU,e=[Math.cos(a)*.095,Math.sin(a)*.21*(Math.sin(a)>0?1:1.12)];return [x+e[0]*Math.cos(r)-e[1]*Math.sin(r),y+e[0]*Math.sin(r)+e[1]*Math.cos(r),K+.115];})][0];sweep(m,'HR_heart',o,{ring:round(5),size:()=>.011,uv:(u,l)=>[u,l],tint:()=>tone(.86)});
    for(const [i,j] of [[1,6],[3,11],[8,13],[2,9]])cord(m,[o[i],o[j]],.005,{q,sides:3,dark:.8});}
  board(m,[-1.02,1.60,K+.10],[-.54,1.62,K+.10],.03,.03,{q,up:[0,0,1],kind:'rough',segments:1});
  for(const [x,z,h,r] of [[-1.62,1.64,.62,.165],[-1.24,1.70,.50,.150]]){lathe(m,'HR_pine',[[r*1.06,-.04],[r,.10],[r*.98,h]],{at:[x,y0,z],sides:12,wob:.05,seed:x*7,uv:(u,v)=>[u*2,v*h*1.3],tint:(y,t)=>tone(.62+.3*noise(t*2,y*5,x))});lathe(m,'HR_mud',[[r*1.02,h-.05],[r*1.0,h+.01],[.001,h+.02]],{at:[x,y0,z],sides:12,wob:.05,seed:x*7,tint:()=>[.6,.7,.86]});
    cobbles(m,q,[[x+.02,y0+h+.05,z,r*1.25,.045,r*1.05,q()*3]],{keep:.4,moss:.3});facet(m,'HR_mud',[[x-.035,y0+.10,z+r*1.03],[x+.035,y0+.10,z+r*1.03],[x+.03,y0+.135,z+r*1.02],[x-.03,y0+.135,z+r*1.02]],p=>[p[0],p[1]],[.02,.02,.02]);}
  for(let i=0;i<15;i++){const k=i%5,r=i/5|0;split(m,[.86+k*.165+r%2*.07,y0+.075+r*.125,1.60+q.in(-.02,.02)],[q.in(-.05,.05),0,1],q.in(.40,.46),.115,{q,roll:q()*TAU,arc:q()<.3?TAU/2:TAU/4,age:q.in(.2,.9)});}
  lathe(m,'HR_pine',[[.15,-.3],[.14,.3],[.125,1.62],[.10,1.63],[.09,1.4],[.001,1.38]],{at:[-1.25,0,-1.62],sides:11,wob:.06,seed:8,uv:(u,v)=>[u*2,v*2.4],tint:(y,t,j)=>tone((j>2?.10:lerp(.8,.30,smooth(y,1.0,1.6)))*(.8+.3*noise(t*2,y*4,2)))});step(m,q,[-.06,.08,1.60],[.36,.11,.16]);
  return m;
}

// One room and an open floor, swept; whoever lived here went without their shoes.
function hut4(){
  const m=new Model(),q=rng(4404),{under}=thatch(m,q,{RX:2.30,RZ:1.88,z:.075,peak:3.52,eave:2.20,sag:.03,moss:.12,grey:.22,net:.47,rings:[.30,.56,.82]}),K=1.40,B=-1.42,W=1.88,D=-.12,y0=.12,fl=.47,top=(x,z)=>under(x,z,-.02),wall=(a,b,y=y0,h=top,o={})=>daub(m,q,a,b,y,h,{tint:[.80,.90,1],...o});
  terrace(m,q,[-2.06,2.08],[-1.62,1.74],y0,{moss:.25});
  wall([-W,K],[-1.34,K]);wall([-.62,K],[D,K]);wall([-1.34,K],[-.62,K],1.76,top,{worn:0});wall([-1.34,K],[-.62,K],y0,.50,{worn:.08});wall([D,K],[D,.62]);wall([D,-.10],[D,B]);wall([D,.62],[D,-.10],1.72,top,{worn:0});wall([D,.62],[D,-.10],y0,.52,{worn:0});
  for(const [z,e] of [[B,0],[0,K]])wall([-W,z],[-W,e]);for(const [a,b] of [[W,D],[D,-W]])wall([a,B],[b,B],y0,top,{worn:.22});skin(m,'HR_mud',5,4,(u,v)=>[lerp(D,W,u),lerp(fl,under(lerp(D,W,u),B+.06,.01),v),B+.05],{uv:p=>[p[0]*.7,-p[1]*.7],tint:p=>mul([.62,.72,.86],.8+.3*noise(p[0]*3,p[1]*3,1))});
  for(const [x,z] of [[-W,K],[D,K],[W,K],[-W,B],[D,B],[W,B],[-W,0],[W,-.02]])beam(m,q,[x,z===K?.06:-.02,z],[x+q.in(-.02,.02),under(x,z,-.03),z],.080,.066,{crook:x>0&&z>0?.032:.02,dark:.95});cobbles(m,q,[D,W].map(x=>[x,.08,K,.16,.09,.15]),{keep:.35});
  beam(m,q,[-W-.07,2.17,K+.02],[W+.07,2.20,K+.02],.066,.056,{crook:.012,step:.8,dark:.86});beam(m,q,[W,2.17,K+.06],[W,2.19,B-.06],.060,.054,{crook:.01,step:.8,dark:.86});
  rail(m,q,[-W,K+.012],[D,K+.012],1.80);rail(m,q,[-W,K+.012],[D,K+.012],.48);rail(m,q,[W,B-.012],[-W,B-.012],.72);rail(m,q,[W,B-.012],[-W,B-.012],1.62);for(const y of [.72,1.62])rail(m,q,[-W-.012,B],[-W-.012,K],y);rail(m,q,[D+.012,K],[D+.012,B],1.74);
  frame_(m,q,-1.34,-.62,.50,1.77,K+.012);m.stand(lattice(q,.325,1.20,{cols:3,torn:[]}),{at:[-1.30,.535,K+.02]});hang(m,lattice(q,.325,1.20,{cols:3,torn:[[.2,.5,.03]],back:true}),.325,[-.66,.535,K+.035],.62,-1);
  m.stand(lattice(q,.62,1.14,{cols:6}),{at:[D+.055,.55,.57],yaw:Math.PI/2});for(const z of [.60,-.08])board(m,[D+.03,.50,z],[D+.03,1.74,z],.075,.07,{q,up:[1,0,0],kind:'wood',dark:.75,segments:1});
  gloom(m,[-W+.05,D-.05],[y0+.01,2.35],[B+.08,K-.02],.10);
  // The open floor: boards worn pale where people sat.
  for(let i=0;i<10;i++){const z=B+.17+i*.288;board(m,[D+.02,fl-.022+q.in(-.003,.003),z],[W+.09,fl-.022+q.in(-.003,.003),z],.280,.040,{q,kind:i>6?'grey':'brown',dark:lerp(.8,1.04,i/9),warp:.002,segments:2});}
  beam(m,q,[D,fl-.09,K-.02],[W+.02,fl-.09,K-.02],.052,.048,{crook:.006,step:.9,dark:.8});for(const [a,b] of [[[D,K-.14],[W-.12,K-.14]],[[W-.12,K-.14],[W-.12,B]]])facet(m,'HR_mud',[[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],fl-.05,b[1]],[a[0],fl-.05,a[1]]],p=>[p[0]+p[2],p[1]],[.07,.08,.09]);for(const [x,z] of [[.86,K-.03],[W-.02,.65],[W-.02,-.7]])beam(m,q,[x,.04,z],[x,fl-.05,z],.046,.044,{crook:0,sides:7,step:1,dark:.75});
  jar(m,q,[1.48,fl,.52],.44,.185,{shape:0,lid:'bowl',glaze:'brown'});foldMat(m,q,[.42,fl,.74],.12);bundle(m,q,[1.02,fl,1.06],.145,[.10,.165,.42]);
  step(m,q,[-.98,.13,1.68],[.42,.14,.16],.03);step(m,q,[.72,.12,1.70],[.44,.15,.17],-.05);
  m.stand(shoe(q),{at:[.60,.262,1.70],yaw:2.95});m.stand(shoe(q),{at:[.80,.262,1.74],yaw:2.2,roll:.10});
  const lie=[[.10,.18,.98],[.92,.36,-.16],[-.38,.92,-.13]].map(unit);basket(m,[1.46,y0+.17,1.70],.10,.165,.17,{q,axes:[lie[2],lie[1].map((v,i)=>v*.0+[.93,.34,.14][i]),cross(lie[2],[.93,.34,.14])].map(unit)});
  return m;
}

// ------------------------------------------------------------- rope and water
// Turns of rope round whatever runs along d.
function wind(m,q,p,d,r,{turns=2,thick=.011,spread=.024,dark=.72,sides=3}={}){
  const [x,y,z]=frame(d),n=turns*6,s=q()*TAU,k=(r+thick*.6)*1.05;
  cord(m,Array.from({length:n+1},(_,i)=>{const a=s+i/6*TAU;return add(add(add(p,x,Math.cos(a)*k),z,Math.sin(a)*k),y,(i/n-.5)*turns*spread);}),thick,{q,sides,dark,raw:true});
}
function coil(m,q,[x,y,z],r,{turns=4,thick=.018,dark=.72,tail=[]}={}){
  const n=turns*11,s=q()*TAU;
  cord(m,[...Array.from({length:n+1},(_,i)=>{const a=s+i/11*TAU,k=r*(1-.13*(i/11%3)+.05*Math.sin(i*1.7));return [x+Math.cos(a)*k,y+thick*(.9+.42*i/11),z+Math.sin(a)*k];}),...tail],thick,{q,dark,raw:true});
}
// Darker and greener the longer it stands in the river.
function soak(m,hi,lo,k=.42){
  for(const p of m.parts.values())for(let i=0;i<p.position.length;i+=3){const f=smooth(p.position[i+1]+.05*(noise(p.position[i]*6,p.position[i+2]*6,3)-.5),hi,lo),c=[lerp(1,k*.88,f),lerp(1,k,f),lerp(1,k*.78,f)];for(let j=0;j<3;j++)p.color[i+j]*=c[j];}
  return m;
}
function bucket(m,q,at,r,h,axes=upright){
  lathe(m,'HR_old',[[.001,.012],[r*.84,.012],[r*.84,0],[r*.90,0],[r,h],[r*.90,h],[r*.78,.03],[.001,.03]],{at,axes,sides:14,uv:(u,v)=>[.40+u*.33,v*h*.8],tint:(y,t,j)=>tone((.62+.30*noise(t*7*2,1,3))*(j>4?.45:1))});
  for(const [y,k] of [[h*.22,.925],[h*.78,.985]])cord(m,Array.from({length:15},(_,i)=>{const a=i/14*TAU;return place(at,axes,[Math.cos(a)*r*k,y,Math.sin(a)*r*k]);}),.010,{q,sides:3,dark:.66,raw:true});
}
// Forked trunk; the crotch opens to both sides of a bar that runs along x.
function fork(m,q,[x,z],h,r,{lean=0,spread=.09,dark=.95,deep=.3,name='HR_heart'}={}){
  beam(m,q,[x,-deep,z],[x+lean,h-.27,z],r,r*.84,{crook:.03,dark,name});
  for(const s of [-1,1])pole(m,[[x+lean,h-.36,z],[x+lean+q.in(-.01,.01),h-.20,z+s*spread*.75],[x+lean+q.in(-.02,.02),h+q.in(-.05,.03),z+s*spread]],r*.66,r*.42,{q,name,sides:6,step:.2,dark});
}
// Pine stake with four strokes of the axe at its head.
function stake(m,q,[x,z],y0,y1,r,{lean=[0,0],name='HR_pine',dark=1,raw=.9,n=8}={}){
  const tip=r*q.in(2.5,4.5),a=[x,y0,z],b=[x+lean[0],y1-tip,z+lean[1]],[ex,ey,ez]=frame(sub(b,a)),seed=q()*50,s0=q()*TAU,rows=4,L=y1-tip-y0,ring=(t,i,d=0)=>{const w=-(i%n)/n*TAU+s0,k=r*lerp(1.05,.92,t)*(1+.12*(noise(t*4+seed,i%n*1.3,2)-.5)),bow=.03*Math.sin(t*2.6+seed)*L/2;return add(add(add(mix(a,b,t),ex,Math.cos(w)*k+bow),ez,Math.sin(w)*k+bow*.5),ey,d);},v=dark*q.in(.78,1.06);
  skin(m,name,n,rows,(u,t,i,j)=>ring(j/rows,i,j===rows&&i%2?-tip*.42:0),{loop:true,uv:(p,u,t)=>[u+seed,t*L*1.1+seed],tint:(p,u,t,i,j)=>tone(v*(.82+.3*noise(p[0]*5,p[1]*3,i)))});
  const top=add(add(b,ey,tip),ex,.03*Math.sin(seed*2.6)*L/2+q.in(-.012,.012)),c=mul([.86,.95,1.10],raw*q.in(.78,1.05)),u0=q.in(0,.12),v0=q.in(0,.5);
  for(let i=0;i<n;i+=2){const f=[ring(1,i),ring(1,i+1,-tip*.42),ring(1,i+2),top],nor=unit(cross(sub(f[2],f[0]),sub(f[3],f[0])));m.face('HR_weave',...f.map((p,k)=>m.vertex('HR_weave',p,nor,[pale[0]+(u0+[.32,.05,.32,.75][k])*pale[2],pale[1]+(v0+[0,.16,.32,.16][k])*pale[3]],k===3?mul(c,.86):c)));}
  return t=>add(mix(a,b,t),ex,.03*Math.sin(t*2.6+seed)*L/2);
}
// A board torn across at b: pale splinters where it parted.
function snapped(m,q,a,b,w,h,o={}){
  const d=unit(sub(b,a)),up=o.up??[0,1,0],s=unit(cross(up,d));board(m,a,b,w,h,{q,segments:1,warp:0,...o});
  for(let k=0;k<4;k++){const x=(k-1.5)*w*.235,l=q.in(.05,.20);const p=add(add(b,s,x),d,-.03);bar(m,p,add(add(p,d,l),s,q.in(-.012,.012)),w*q.in(.12,.22),h*q.in(.3,.75),{q,up,kind:'rough',tint:q.in(.6,.95)});}
}

// --------------------------------------------------------------------- stores
// Brushwood on rails, plastered as high as the mud lasted.
function wattle(m,q,a,b,y0,top,{mud=1.1,worn=.25}={}){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),d=[(b[0]-a[0])/L,0,(b[1]-a[1])/L],out=cross(d,[0,1,0]),at=(s,y,o=0)=>[a[0]+d[0]*s+out[0]*o,y,a[1]+d[2]*s+out[2]*o],roof=s=>{const p=at(s,0);return top(p[0],p[2]);},seed=q()*30,nv=Math.round((roof(L/2)-y0)/.23);
  skin(m,'HR_weave',Math.ceil(L/.6),nv,(u,v)=>at(u*L,lerp(y0-.02,roof(u*L),v)),{uv:(p,u,v,i,j)=>[u*L*.9+seed,j%2?.386:.492],tint:p=>mul([.86,.95,1.12],.60+.3*noise(p[0]*3+p[2]*3,p[1]*3,seed)),back:.78});
  for(let s=.05;s<L;s+=q.in(.10,.17)){const h=roof(s)+q.in(-.16,.02);pole(m,[at(s,y0-.05,.022),at(clamp(s+q.in(-.06,.06),0,L),h,.026)],q.in(.012,.019),.010,{q,name:'HR_twig',sides:4,step:9,dark:1.0});}
  for(const y of [.55,1.15,1.72]){if(y<roof(L/2)-.1)pole(m,[at(-.03,y+q.in(-.03,.03),.052),at(L*.5,y+q.in(-.03,.03),.056),at(L+.03,y+q.in(-.03,.03),.052)],.020,.016,{q,sides:5,step:.9,dark:.8});}
  daub(m,q,a,b,y0,(x,z)=>y0+mud*(.72+.62*fbm((x+z)*1.3+seed,3,1,3)),{worn,rim:1,thick:.07,tint:[.72,.83,1]});
}
// Ox plough: one crook makes the sole and the handle; beam, brace, iron share.
function plough(q){
  const m=new Model(),c=[.55,.52,.52],u=()=>[.93,.90];
  pole(m,[[.50,.05,0],[.10,.05,0],[-.13,.22,0],[-.30,.62,.01],[-.47,1.02,0]],.046,.030,{q,sides:7,step:.2,dark:.95});pole(m,[[-.16,.30,0],[.26,.60,0],[.80,.76,.01],[1.30,.70,0]],.038,.027,{q,sides:6,step:.25,dark:.9});
  pole(m,[[.24,.05,0],[.21,.60,0]],.021,.019,{q,sides:5,step:9,dark:.8});pole(m,[[-.42,.90,-.17],[-.42,.91,.17]],.018,.017,{q,sides:6,step:9,dark:.7});
  const T=[.80,.015,0],A=[.42,.03,.105],B=[.42,.03,-.105],K=[.38,.135,0],E=[.42,.0,.07],F=[.42,.0,-.07];for(const f of [[T,K,A],[T,B,K],[K,B,F,E,A],[T,A,E],[T,F,B],[T,E,F]])facet(m,'HR_iron',f,u,c);
  wind(m,q,[.22,.585,0],[1,.3,0],.045,{turns:3});wind(m,q,[-.14,.29,0],[1,.7,0],.055,{turns:3});return m;
}
// Long-handled hoe, blade up, along +y.
function hoe(q){
  const m=new Model(),c=[.55,.52,.52],u=()=>[.93,.90],p=(x,y,z)=>[x,1.36+y,z],f=[p(-.055,.05,.02),p(.055,.05,.02),p(.085,-.10,.17),p(-.085,-.10,.17)];
  pole(m,[[0,0,0],[.008,.7,0],[0,1.42,0]],.019,.016,{q,sides:6,step:.7,dark:.8});facet(m,'HR_iron',f,u,c);facet(m,'HR_iron',f.toReversed(),u,c);lathe(m,'HR_iron',[[.028,1.34],[.030,1.44],[.001,1.445]],{sides:7,uv:u,tint:()=>c});return m;
}
// Straw trodden into the floor.
const litter=(m,q,x,z,y,w,yaw)=>{const c=q()*4|0,k=tone(q.in(.5,.75),1.03);m.face('HR_fringe',...[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>m.vertex('HR_fringe',add([x,y,z],turn([i*w,0,j*w],yaw)),[0,1,0],[c*.25+.125+i*.115,.875+j*.115],k)));};

// Open store: thatch on three crooked posts, what is left of a harvest inside.
function shed1(){
  const m=new Model(),q=rng(5505),X=2.14,F=1.50,B=-1.42,y0=.08,{under}=thatch(m,q,{RX:2.60,RZ:1.85,rx:1.50,z:.075,peak:3.13,eave:2.10,tilt:.17,sag:.14,moss:.62,dark:.88,grey:.6,courses:6,net:.62,rings:[.36,.66,.9],cap:.22,rafters:.36}),top=(x,z)=>under(x,z,-.01);
  terrace(m,q,[-2.34,2.34],[-1.60,1.72],y0,{stone:.10,moss:.5});
  wattle(m,q,[X,F-.16],[X,B],y0,top,{mud:.95});for(const [a,b] of [[X,.04],[.04,-X]])wattle(m,q,[a,B],[b,B],y0,top,{mud:1.25});wattle(m,q,[-X,B],[-X,F-.30],y0,top,{mud:1.1,worn:.32});
  const head=x=>under(x,F)-.075;pole(m,[-X-.16,-1.1,0,1.1,X+.16].map(x=>[x,head(clamp(x,-X,X)),F]),.078,.066,{q,sides:8,step:.5,dark:.85});
  for(const [x,b] of [[-X,.07],[.10,-.085],[X,-.055]]){pole(m,[[x+b*.4,.02,F+.02],[x-b*.5,.72,F],[x+b*.8,1.42,F+.02],[x,head(x)-.03,F]],.098,.074,{q,sides:9,step:.35,dark:.98});cobbles(m,q,[[x+b*.4,.05,F+.02,.18,.10,.17,q()]],{keep:.35});wind(m,q,[x,head(x)-.01,F],[.35,1,.2],.105,{turns:3,thick:.013});}
  for(const x of [-X,.04,X])beam(m,q,[x,0,B+.04],[x,under(x,B)-.02,B+.04],.078,.066,{crook:.03,dark:.85});
  for(const s of [-1,1])pole(m,[[s*X,under(X,B)-.07,B],[s*X,under(X,0)-.10,0],[s*X,head(X),F]],.055,.050,{q,sides:7,step:.7,dark:.8});
  // Sacks on two logs, a jar, straw to the wall, the plough by the way out.
  for(const z of [.28,.86])log(m,[-1.42,y0+.05,z],[-.18,y0+.05,z],.055,.05,{q,sides:6});
  bale(m,q,[-.82,y0+.10,.78],.05,.92,.205);bale(m,q,[-.80,y0+.10,.34],-.04,.90,.20,{dark:.70});sack(m,q,[-.78,y0+.43,.56],.16,.80,.185,{dark:.78});
  jar(m,q,[.52,y0-.02,.36],.92,.36,{shape:0,glaze:'brown',sides:20,dark:.74});basket(m,[.36,y0,1.02],.13,.19,.17,{q});
  for(const [x,y] of [[.98,0],[1.30,0],[1.62,0],[1.92,0],[1.13,1],[1.46,1],[1.78,1],[1.30,2],[1.62,2]])m.stand(sheaf(q,q.in(.86,1.0),.155,{dark:q.in(.80,1)}),{at:[x+q.in(-.02,.02),y0+.13+y*.235,.98+q.in(-.07,.07)-y*.06],pitch:-1.55+q.in(-.05,.05),yaw:q.in(-.07,.07)});
  m.stand(plough(q),{at:[-1.72,y0-.015,.36],yaw:-1.50,roll:-.0});m.stand(hoe(q),{at:[.10,y0,1.18],pitch:.20,yaw:.25});coil(m,q,[-1.36,y0,1.22],.12,{turns:3});
  for(const [x,z,w] of [[1.2,1.46,.30],[.72,.98,.24],[-.2,1.30,.22]])litter(m,q,x,z,y0+.024,w,q()*6);
  return m;
}
// Closed store: thick planks between heavy posts, off the ground, barred.
function shed2(){
  const m=new Model(),q=rng(6606),X=2.02,F=1.22,B=-1.20,fl=.52,H=2.06,zr=.075,ridge=3.04,eave=1.98,fall=z=>ridge-(ridge-eave)*Math.abs(z-zr)/1.87,dark=.80;
  for(const x of [-1.84,-.64,.64,1.84])for(const z of [F-.10,B+.10]){log(m,[x,-.12,z],[x,.36,z],.155,.145,{q,bark:'HR_heart',sides:9,dark:.8,bend:0});cobbles(m,q,[[x,-.02,z,.27,.13,.24,q()]],{keep:.24});}
  for(const z of [F,B])board(m,[-X-.16,.43,z],[X+.16,.43,z],.20,.20,{q,kind:'brown',dark:.74,segments:3,warp:.003});for(const x of [-X,X])board(m,[x,.44,B],[x,.44,F],.19,.18,{q,kind:'brown',dark:.7,segments:2,warp:.003});
  facet(m,'HR_mud',[[-X,.36,B],[X,.36,B],[X,.36,F],[-X,.36,F]],p=>[p[0],p[2]],[.05,.05,.05]);
  for(const [a,b] of [[[-X,F],[X,F]],[[X,F],[X,B]],[[X,B],[-X,B]],[[-X,B],[-X,F]]])facet(m,'HR_mud',[[a[0]*.985,.45,a[1]*.985],[b[0]*.985,.45,b[1]*.985],[b[0]*.985,H+.1,b[1]*.985],[a[0]*.985,H+.1,a[1]*.985]],p=>[p[0]+p[2],p[1]],[.035,.035,.035]);
  for(const [x,z] of [[-X,F],[X,F],[-X,B],[X,B],[-.80,F],[.80,F],[0,B]])board(m,[x,.50,z],[x,H+.04,z],.20,.20,{q,up:[0,0,1],kind:'brown',dark:.80,segments:1,warp:.004});
  const planks=(a,b,n=6)=>{const d=unit([b[0]-a[0],0,b[1]-a[1]]),o=cross(d,[0,1,0]);for(let i=0;i<n;i++){const y=fl+.02+(i+.5)*(H-fl-.06)/n;board(m,[a[0]+o[0]*.035,y,a[1]+o[2]*.035],[b[0]+o[0]*.035,y,b[1]+o[2]*.035],(H-fl-.06)/n*.965,.07,{q,up:o,kind:q()<.25?'grey':'brown',dark:dark*q.in(.86,1.16),segments:1,warp:.002});}};
  planks([-X+.10,F],[-.90,F]);planks([.90,F],[X-.10,F]);planks([X,F-.10],[X,B+.10]);planks([X-.10,B],[.10,B]);planks([-.10,B],[-X+.10,B]);planks([-X,B+.10],[-X,F-.10]);
  for(const z of [F,B])log(m,[-2.44,H+.10,z],[2.44,H+.11,z],.105,.10,{q,bark:'HR_heart',sides:8,bend:.004,dark:.7});log(m,[-2.46,ridge-.16,zr],[2.46,ridge-.15,zr],.10,.095,{q,bark:'HR_heart',sides:8,bend:.004,dark:.7});
  for(const s of [-1,1])for(let i=0;i<9;i++){const z=lerp(B+.02,F-.02,(i+.5)/9),w=(F-B)/9;board(m,[s*(X+.005),H-.02,z],[s*(X+.005),fall(z)-.10,z],w*.96,.05,{q,up:[s,0,0],kind:q()<.4?'grey':'brown',dark:dark*q.in(.85,1.1),segments:1,warp:0});}
  for(let i=0;i<8;i++)for(const [z,e] of [[F-.1,1.90],[B+.1,-1.75]]){const x=lerp(-2.3,2.3,i/7)+q.in(-.05,.05);pole(m,[[x,fall(z)-.085,z],[x,fall(e)-.065,e]],.044,.036,{q,sides:6,step:9,dark:.62});}
  shingles(m,q,{x:[-2.54,2.54],z:[-1.78,1.93],zr,ridge,eave,sag:.05,kinds:['bark'],curl:.26,w:[.34,.56],long:.86,expose:.52,poles:[.20,.55,.88],stones:8,ropes:4,dark:.66});
  // Door of four planks, battened and nailed; the bar lies in two wooden hooks.
  board(m,[-.80,fl+.03,F+.03],[.80,fl+.03,F+.03],.14,.14,{q,kind:'brown',dark:.7,segments:1});board(m,[-.80,H-.06,F+.03],[.80,H-.06,F+.03],.16,.16,{q,kind:'brown',dark:.66,segments:1});
  for(const s of [-1,1]){hang(m,leaf(q,.68,1.36,{n:2,kind:'brown',dark:.70,thick:.06,battens:[.17,.83]}),.68,[s*.695,fl+.12,F+.075],0,-s);for(const y of [fl+.12+.17*1.36,fl+.12+.83*1.36])for(let k=0;k<4;k++)nail(m,[s*(.10+k*.17),y+q.in(-.01,.01),F+.135],.030,.030,.016);}
  board(m,[-.90,1.24,F+.215],[.90,1.25,F+.215],.13,.10,{q,up:[0,0,1],kind:'grey',dark:.95,segments:2,warp:.003});for(const x of [-.56,.56]){board(m,[x,1.10,F+.17],[x,1.40,F+.17],.12,.08,{q,up:[0,0,1],kind:'brown',dark:.6,segments:1,warp:0});board(m,[x,1.13,F+.215],[x,1.17,F+.215],.12,.16,{q,up:[0,0,1],kind:'brown',dark:.6,segments:1,warp:0});board(m,[x,1.12,F+.285],[x,1.36,F+.285],.12,.045,{q,up:[0,0,1],kind:'brown',dark:.66,segments:1,warp:0});}
  // Two slits to let the grain breathe.
  for(const s of [-1,1]){facet(m,'HR_mud',[[s*1.44-.22,1.72,F+.078],[s*1.44+.22,1.72,F+.078],[s*1.44+.22,1.88,F+.078],[s*1.44-.22,1.88,F+.078]],p=>[p[0],p[1]],[.012,.012,.014]);for(let k=-1;k<=1;k++)bar(m,[s*1.44+k*.10,1.73,F+.085],[s*1.44+k*.10,1.87,F+.085],.026,.022,{q,up:[0,0,1],kind:'brown',tint:.8,ends:false,under:false});for(const y of [1.70,1.90])board(m,[s*1.44-.27,y,F+.095],[s*1.44+.27,y,F+.095],.07,.05,{q,up:[0,0,1],kind:'grey',dark:1.0,segments:1});for(const e of [-1,1])board(m,[s*1.44+e*.235,1.73,F+.092],[s*1.44+e*.235,1.87,F+.092],.07,.046,{q,up:[0,0,1],kind:'grey',dark:.95,segments:1,ends:false});}
  step(m,q,[.02,.05,1.60],[.48,.23,.21],.04);return m;
}

// 상엿집: a house for one bier. Mud to the wind on three sides, the whole front a
// doorway, two logs on the floor to set it on and nothing else worth stealing.
// Its two leaves are pieces of their own (`store_door`), hung from the front posts.
const STORE={X:2.02,D:1.62,F:1.24,B:-1.22,H:2.04,y:.07};
function shed3(){
  const m=new Model(),q=rng(7707),{X,D,F,B,H,y:y0}=STORE,zr=.03,ridge=2.98,eave=1.98,fall=z=>ridge-(ridge-eave)*Math.abs(z-zr)/1.84,dark=.78,top=(x,z)=>Math.min(H+.06,fall(z)-.08);
  terrace(m,q,[-2.26,2.26],[-1.44,1.62],y0,{stone:.12,moss:.6});
  for(const [a,b,mud] of [[[X,F-.10],[X,B],1.25],[[X,B],[-X,B],1.5],[[-X,B],[-X,F-.10],1.3]])wattle(m,q,a,b,y0,top,{mud,worn:.2});
  for(const s of [-1,1])for(let i=0;i<8;i++){const w=(F-B)/8,z=B+(i+.5)*w;board(m,[s*(X+.02),H-.02,z],[s*(X+.02),fall(z)-.10,z],w*.95,.05,{q,up:[s,0,0],kind:q()<.4?'grey':'brown',dark:dark*q.in(.85,1.1),segments:1,warp:0});}
  for(const [x,z] of [[-X,F],[X,F],[-X,B],[X,B]]){log(m,[x,-.05,z],[x,H+.06,z],.115,.098,{q,bark:'HR_heart',sides:9,bend:.012,dark:.78});cobbles(m,q,[[x,.0,z,.25,.13,.23,q()]],{keep:.24});}
  // The doorway: a sill worn low in the middle, two posts, a head beam black with hands.
  board(m,[-X,y0+.05,F],[X,y0+.05,F],.17,.13,{q,kind:'brown',dark:.62,segments:4,warp:.012});
  for(const s of [-1,1]){board(m,[s*D,y0+.08,F],[s*D,H,F],.15,.15,{q,up:[0,0,1],kind:'brown',dark:.72,segments:1,warp:.003});for(let i=0;i<5;i++)board(m,[s*(D+.08+.02),y0+.20+(i+.5)*.34,F],[s*(X-.08),y0+.20+(i+.5)*.34,F],.325,.05,{q,up:[0,0,1],kind:q()<.4?'grey':'brown',dark:dark*q.in(.86,1.1),segments:1,warp:0});}
  for(const z of [F,B])log(m,[-2.40,H+.10,z],[2.40,H+.11,z],.108,.10,{q,bark:'HR_heart',sides:8,bend:.004,dark:.66});log(m,[-2.42,ridge-.16,zr],[2.42,ridge-.15,zr],.10,.095,{q,bark:'HR_heart',sides:8,bend:.004,dark:.66});
  for(let i=0;i<8;i++)for(const [z,e] of [[F-.1,1.88],[B+.1,-1.74]]){const x=lerp(-2.26,2.26,i/7)+q.in(-.05,.05);pole(m,[[x,fall(z)-.085,z],[x,fall(e)-.065,e]],.044,.036,{q,sides:6,step:9,dark:.6});}
  shingles(m,q,{x:[-2.50,2.50],z:[-1.78,1.90],zr,ridge,eave,sag:.07,kinds:['bark'],curl:.28,w:[.34,.56],long:.86,expose:.52,poles:[.22,.56,.88],stones:9,ropes:4,dark:.60});
  // What it is set down on, and what goes with it: a coil of rope, a rolled mat.
  for(const x of [-.88,.88])log(m,[x,y0+.07,-.66],[x,y0+.07,.58],.075,.068,{q,sides:7,dark:.72});
  coil(m,q,[-1.62,y0+.01,-.72],.17,{turns:4});bale(m,q,[1.50,y0+.10,-.86],.08,.86,.105,{dark:.62});
  for(const [x,z,w] of [[-1.2,.9,.24],[1.3,.7,.22]])litter(m,q,x,z,y0+.02,w,q()*6);
  step(m,q,[.03,.0,1.72],[.62,.16,.24],.03);return m;
}
const storeDoor=()=>leaf(rng(7717),STORE.D-.09,STORE.H-STORE.y-.24,{n:5,kind:'brown',dark:.72,thick:.045,battens:[.14,.50,.86]});

// ----------------------------------------------------------------- waterside
function well(){
  const m=new Model(),q=rng(7707),n=9,list=[];
  for(const [y,r,h,o] of [[.07,.72,.19,0],[.40,.69,.165,.5]])for(let i=0;i<n;i++){const a=(i+o+q.in(-.08,.08))/n*TAU,w=TAU*r/n*.53*q.in(.92,1.08);list.push([Math.cos(a)*r,y+q.in(-.02,.02),Math.sin(a)*r,w,h*q.in(.92,1.12),.175*q.in(.9,1.12),Math.PI/2-a]);}
  cobbles(m,q,list,{keep:.16,level:3,moss:.5,dark:1.08,error:.03,cut:{round:.04,planes:12,flat:.85},hide:p=>p[1]<-.2});
  lathe(m,'HR_mud',[[.74,-.1],[.72,.2],[.70,.47],[.54,.48]],{sides:18,uv:(u,v)=>[u*3,v],tint:y=>mul([.42,.50,.56],lerp(.5,1,smooth(y,0,.4)))});
  // Flat stones round about, worn and wet.
  const pave=[];for(let i=0;i<8;i++){const a=(i+.4)/8*TAU,r=.90;pave.push([Math.cos(a)*r*.98,-.05,Math.sin(a)*r*.98,.17,.085,.115,Math.PI/2-a]);}cobbles(m,q,pave,{keep:.12,moss:.6,dark:.72,hide:p=>p[1]<-.12});
  lathe(m,'HR_rock',[[.555,.50],[.53,.34],[.52,.20],[.53,.10]],{sides:18,wob:.05,seed:3,uv:(u,v)=>[u*3,v*.5],tint:(y,t)=>mul([.80,1,.74],lerp(.10,.42,smooth(y,.12,.5))*(.7+.6*noise(t*3,y*8,2)))});
  lathe(m,'HR_onggi',[[.56,.115],[.30,.116],[.001,.117]],{sides:18,uv:(u,v)=>[u*2,on('iron',.55+.3*v)],tint:()=>[.11,.15,.17]});
  // Frame, and a bucket drawn up and left.
  const y=1.40;fork(m,q,[-.84,-.02],1.58,.055,{lean:.02,spread:.075});fork(m,q,[.84,.03],1.56,.058,{lean:-.02,spread:.075});pole(m,[[-.98,y,-.01],[0,y-.012,.01],[.99,y+.005,.02]],.036,.032,{q,sides:7,step:.6,dark:.85});
  wind(m,q,[.10,y-.008,.01],[1,0,0],.036,{turns:6,thick:.012,spread:.027,sides:4});wind(m,q,[.82,y,.02],[1,.2,0],.05,{turns:2});wind(m,q,[-.82,y,-.01],[1,.2,0],.05,{turns:2});
  bucket(m,q,[.17,.70,.03],.125,.21);pole(m,[[.055,.90,.03],[.09,1.035,.03],[.17,1.075,.03],[.25,1.035,.03],[.285,.90,.03]],.011,.011,{q,sides:5,step:.09,dark:.7});cord(m,[[.17,y-.03,.045],[.172,1.24,.036],[.17,1.07,.03]],.011,{q});
  {const s=list[n+3];m.stand(gourd(q,.095),{at:[s[0],s[1]+s[4]*.90+.052,s[2]],yaw:2.4,roll:.05});}return soak(m,.30,.06,.62);
}
// Boards laid across the stringers; a post that comes through shortens them.
function deck(m,q,z0,z1,X,posts,{fresh=-1}={}){
  let z=z0,i=0;while(z<z1-.06){const w=Math.min(q.in(.18,.255),z1-z),c=z+w/2,e=s=>{const p=posts.find(p=>Math.sign(p[0])===s&&Math.abs(p[1]-c)<w/2+p[2]);return s*(p?Math.abs(p[0])-p[2]-.006:X-q()*.045);},y=-.026-(q()<.3?q()*.007:0),k=i++===fresh;
    board(m,[e(-1),y,c],[e(1),y+q.in(-.003,0),c],w,.052,{q,kind:k?'rough':q()<.72?'grey':'brown',dark:k?1:q.in(.80,1.06),segments:1,warp:0,taper:q.in(.96,1.03)});z+=w+q.in(.010,.028);}
}
function pierPost(m,q,x,z,top,r,{lean=[0,0],from=-1.6}={}){pole(m,[[x+lean[0]*-1.6,from,z+lean[1]*-1.6],[x+q.in(-.02,.02)+lean[0]*-.8,-.8,z+lean[1]*-.8],[x,-.02,z],[x+lean[0]*top,top,z+lean[1]*top]],r*1.08,r*.92,{q,sides:9,step:.4,dark:.92});}
function pier(){
  const m=new Model(),q=rng(8808),X=.95,Z=[.34,1.72,3.12,4.42],r=.075,posts=Z.flatMap((z,i)=>[[-.865,z,r+.012],[.865,z+[.03,-.04,.02,0][i],r+.012]]);
  const tops=[.12,.20,.40,.16,.58,.50,.30,.63];posts.forEach(([x,z],i)=>pierPost(m,q,x,z,tops[i],r));deck(m,q,.0,4.58,X,posts,{fresh:12});
  for(const x of [-.56,.02,.58])log(m,[x,-.135,.02],[x+q.in(-.02,.02),-.135,4.52],.078,.070,{q,bark:'HR_heart',sides:7,bend:.004,dark:.8});
  for(const [i,z] of Z.entries()){log(m,[-1.0,-.285,z+.13],[1.0,-.285,z+.13],.070,.064,{q,bark:'HR_heart',sides:7,bend:.004,dark:.75});if(i)for(const s of [-1,1])wind(m,q,[s*.865,-.27,z+.05],[.1,1,.0],.115,{turns:3,thick:.014});}
  for(const s of [-1,1])pole(m,[[s*.93,-.34,1.76],[s*.93,-1.42,3.02]],.045,.040,{q,sides:6,step:9,dark:.8});cobbles(m,q,[[-.62,-.15,.06,.30,.12,.13,.1],[.04,-.17,.05,.34,.12,.12,-.1],[.66,-.15,.07,.28,.12,.13,.2]],{keep:.2,hide:p=>p[2]>.12&&p[1]>-.06});
  // Mooring rope, its end gone slack into the water.
  wind(m,q,[.865,.30,3.14],[0,1,0],r,{turns:4,thick:.016,spread:.030,sides:4});coil(m,q,[.62,0,3.42],.13,{turns:3,thick:.016});cord(m,[[.80,.25,3.14],[.74,.08,3.20],[.70,.02,3.30],[.72,.02,3.40]],.016,{q});cord(m,[[-.865,.50,3.12],[-.98,.36,3.16],[-1.02,-.10,3.24],[-1.05,-.55,3.38]],.015,{q,dark:.8});wind(m,q,[-.865,.50,3.12],[0,1,0],r,{turns:2,thick:.015,sides:4});
  return soak(m,-.12,-.42);
}
function brokenPier(){
  const m=new Model(),q=rng(9909),X=1.42,Z=[.34,1.50,2.44],r=.082,posts=Z.flatMap(z=>[[-1.32,z,r+.012],[1.32,z+.03,r+.012]]);
  posts.forEach(([x,z],i)=>pierPost(m,q,x,z,[.10,.34,.42,.16,.60,.24][i],r));deck(m,q,0,2.62,X,posts);
  for(const [i,z] of Z.entries()){log(m,[-1.46,-.285,z+.14],[1.46,-.285,z+.14],.074,.068,{q,bark:'HR_heart',sides:7,bend:.004,dark:.75});if(i)for(const s of [-1,1])wind(m,q,[s*1.32,-.27,z+.06],[.1,1,0],.12,{turns:3,thick:.014});}
  // Two stringers snapped short; the third still slopes to the bed.
  for(const [x,e] of [[-.92,2.86],[-.05,3.02]]){log(m,[x,-.135,.02],[x+.01,-.14,e],.080,.074,{q,bark:'HR_heart',sides:7,bend:.004,dark:.8,ends:false});for(let k=0;k<6;k++){const a=k/6*TAU,p=[x+.01+Math.cos(a)*.040,-.14+Math.sin(a)*.040,e-.05];bar(m,p,add(p,[q.in(-.02,.02),q.in(-.03,.01),q.in(.10,.30)]),.045,.034,{q,kind:'rough',tint:q.in(.55,.9)});}}
  log(m,[.92,-.135,.02],[.94,-.14,2.66],.080,.076,{q,bark:'HR_heart',sides:7,bend:.004,dark:.8});log(m,[.93,-.10,2.60],[1.06,-1.30,3.74],.076,.070,{q,bark:'HR_heart',sides:7,bend:.006,dark:.75});
  for(const [a,b,w] of [[[1.24,-.20,2.80],[-.10,-.62,3.06],.22],[[1.16,-.44,3.06],[.02,-.98,3.40],.20],[[-1.36,-.20,2.76],[-.62,-.74,3.10],.21],[[1.30,-.62,3.30],[.34,-.72,3.66],.19]])snapped(m,q,a,b,w,.05,{up:unit([.1,1,.35]),kind:'grey',dark:.95});
  snapped(m,q,[-1.38,-.026,2.72],[.18,-.05,2.76],.20,.05,{kind:'grey',dark:.95});
  // The far posts: one leans out, the other is a stump.
  pierPost(m,q,-1.16,3.52,.52,.080,{lean:[-.20,.10]});pierPost(m,q,1.20,3.50,-.34,.080);for(let k=0;k<5;k++){const a=k/5*TAU,p=[1.20+Math.cos(a)*.04,-.38,3.50+Math.sin(a)*.04];bar(m,p,add(p,[q.in(-.02,.02),q.in(.10,.30),q.in(-.02,.02)]),.05,.036,{q,up:[0,0,1],kind:'rough',tint:q.in(.55,.85)});}
  log(m,[-1.30,-.40,3.40],[.10,-1.15,3.62],.066,.060,{q,bark:'HR_heart',sides:7,dark:.75});wind(m,q,[-1.21,-.30,3.48],[-.2,1,.1],.11,{turns:3,thick:.014});cord(m,[[-1.23,-.26,3.44],[-1.08,-.50,3.34],[-.92,-.95,3.30]],.013,{q});
  cobbles(m,q,[[-.95,-.15,.06,.32,.12,.13,.1],[-.2,-.17,.05,.36,.12,.12,-.1],[.58,-.15,.07,.32,.12,.13,.2],[1.14,-.16,.06,.24,.11,.12,0]],{keep:.2,hide:p=>p[2]>.12&&p[1]>-.06});
  return soak(m,-.12,-.42);
}
// Flat-bottomed river boat: lapped strakes, square ends that lift. y is 0 where it floats.
function hull(m,q,{L,w=[.60,.745],e=[.44,.52],y=[-.28,.42],lift=[.34,.42],sheer=.20,strakes=3,n=16,wood='grey',dark=1}){
  const at=(u,t,s,o=0)=>{const c=Math.abs(u*2-1),k=smooth(c,.30,1),r=smooth(c,.60,1.02)**1.25*(u>.5?lift[1]:lift[0]),y0=y[0]+r,y1=y[1]+sheer*c**2.3,b=lerp(lerp(w[0],e[0],k),lerp(w[1],e[1],k),t)+.03*Math.sin(t*Math.PI);return [(u-.5)*(L-.34*(1-t)*c**4),lerp(y0,y1,t)-o*.25,s*(b+o)];};
  const seed=q()*30,wear=(p,v)=>tone(v*dark*(.84+.32*noise(p[0]*1.7+seed,p[1]*5,p[2]*2+seed)));
  for(const s of [1,-1]){
    const X=u=>s>0?u:1-u;for(let k=0;k<strakes;k++){const a=k/strakes,b=(k+1)/strakes,c=cut(q,q()<.7?wood:'brown',.27),v=q.in(.78,1.04);skin(m,c.name,n,3,(u,_,i,j)=>at(X(u),[a-.05,a-.05,b,b][j],s,[.004,.046,.032,.0][j]),{uv:(p,u,_,i,j)=>[c.u+[.0,.012,.15,.165][j],c.v+X(u)*L*.62],tint:(p,u,_,i,j)=>wear(p,v*[.5,.95,1,.8][j])});}
    const c=cut(q,'brown',.5);skin(m,c.name,n,2,(u,v)=>at(1-X(u),v,s,.0),{uv:(p,u,v)=>[c.u+v*.24,p[0]*.62],tint:(p,u,v)=>wear(p,.42+.35*v)});
    sweep(m,'HR_old',Array.from({length:n+1},(_,i)=>add(at(i/n,1,s,.016),[0,.012,0])),{up:[0,1,0],ring:square(.2),soft:false,size:()=>[.042,.020],uv:(p,l)=>[.02+p*.16,l*.62+seed],tint:(t,j)=>tone(dark*(.9+.2*noise(t*14,j,seed)),1.02),caps:null});
  }
  for(const u of [0,1])for(let k=0;k<3;k++){const p=[k/3,(k+1)/3].map(t=>[at(u,t,-1),at(u,t,1)]),c=[0,1].map(i=>mix(p[0][i],p[1][i],.5)),o=unit([u?1:-1,-.35,0]);board(m,add(c[0],o,.012),add(c[1],o,.012),Math.hypot(...sub(p[1][0],p[0][0]))*.99,.040,{q,up:o,kind:wood,dark:dark*.95,segments:1,warp:0});}
  // Bottom planks, seams tarred.
  const P=4;for(let k=0;k<P;k++){const c=cut(q,wood,.32),v=q.in(.78,1.02),d=.006*(k%2);skin(m,c.name,n,3,(u,_,i,j)=>{const z=lerp(-1,1,(k+[.0,.02,.98,1][j])/P),p=at(u,0,1);return [p[0],p[1]-(j%3?.022+d:.004),p[2]*z];},{uv:(p,u,_,i,j)=>[c.u+[0,.01,.17,.18][j],c.v+u*L*.62],tint:(p,u,_,i,j)=>wear(p,j%3?v:.18)});}
  return at;
}
function ferry(){
  const m=new Model(),q=rng(1212),L=5.72,at=hull(m,q,{L,sheer:.18}),fl=.078,half=(u,y)=>{const a=at(u,0,1),b=at(u,1,1);return at(u,clamp((y-a[1])/(b[1]-a[1])),1)[2];};
  // Floor above the water line, end to end, on a dark lining.
  const U=x=>x/L+.5;skin(m,'HR_mud',12,2,(u,v)=>{const x=lerp(2.62,-2.62,u);return [x,.046,(v*2-1)*half(U(x),.05)*.99];},{uv:p=>[p[0],p[2]],tint:()=>[.05,.05,.05]});
  for(let x=-2.02;x<2.06;){const w=q.in(.20,.28),c=x+w/2,h=half(U(c),fl)-.012;board(m,[c,fl-.016,-h],[c,fl-.016,h],w,.032,{q,kind:q()<.5?'grey':'brown',dark:q.in(.7,.92),segments:1,warp:0});x+=w+.012;}
  for(const s of [-1,1])for(let k=0;k<3;k++){const x=s*(2.10+(k+.5)*.225),y=.36+k*.035,h=half(U(x),y)-.004;board(m,[x,y,-h],[x,y,h],.22,.034,{q,kind:'grey',dark:.92,segments:1,warp:0});if(!k)board(m,[x-s*.11,lerp(fl,y,.5)-.01,-h],[x-s*.11,lerp(fl,y,.5)-.01,h],y-fl,.03,{q,up:[-s,0,0],kind:'brown',dark:.62,segments:1,warp:0});}
  for(const x of [-1.30,.12,1.42]){const h=half(U(x),.36)+.075;log(m,[x,.355,-h],[x+q.in(-.02,.02),.36,h],.040,.037,{q,bark:'HR_heart',sides:7,bend:.004,dark:.9});}
  for(const [x,h] of [[-2.66,.70],[2.64,.66]])board(m,[x,.605,-h],[x,.605,h],.12,.075,{q,kind:'grey',dark:.95,segments:1,warp:0});
  // The sweep is shipped: its blade over the stern, a peg to work it on.
  pole(m,[[-2.66,.60,.14],[-2.66,.76,.14]],.022,.016,{q,sides:6,step:9,dark:.8});board(m,[-3.32,.735,.035],[-1.62,.655,.10],.17,.030,{q,up:unit([.05,1,.10]),kind:'grey',dark:1,segments:2,taper:.62,warp:.002});pole(m,[[-2.04,.70,.085],[-.8,.60,.13],[.55,.43,.20]],.034,.026,{q,sides:7,step:.6,dark:.95});for(const x of [-1.98,-1.70])wind(m,q,[x,.683+(-x-1.7)*.05,.09],[1,-.05,.04],.062,{turns:3,thick:.010});
  pole(m,[[-1.95,.425,-.44],[.2,.43,-.42],[2.75,.67,-.30]],.021,.018,{q,sides:6,step:.9,dark:1.02});
  // Mat for whoever crosses, rope in the bow, a gourd to bail with.
  const s0=q();skin(m,'HR_weave',5,3,(u,v)=>add([.80,fl+.012+.012*noise(u*4,v*3,2),.02],turn([(u-.5)*1.02,0,(.5-v)*.66],.10)),{uv:(p,u,v)=>[u*1.02+s0,lerp(.632,.744,Math.abs(v*6%2-1))],tint:(p,u,v)=>mul([.92,1,1.14],.60*(.82+.25*noise(u*4,v*4,7)))});
  coil(m,q,[2.30,.425,.06],.15,{turns:4,thick:.017,tail:[[2.50,.47,.10],[2.62,.655,.16],[2.70,.66,.18]]});wind(m,q,[2.64,.605,.18],[0,0,1],.055,{turns:3,thick:.016,sides:4});m.stand(gourd(q,.085),{at:[-1.72,.135,-.30],yaw:.6,roll:.1});return soak(m,.10,-.06,.50);
}
function skiff(){
  const b=new Model(),m=new Model(),q=rng(1313);hull(b,q,{L:3.56,w:[.43,.545],e:[.29,.36],y:[-.52,0],lift:[.20,.25],sheer:.09,strakes:3,n:12,dark:.92});
  for(const x of [-.75,.62])log(b,[x,-.075,-.56],[x,-.075,.56],.034,.032,{q,bark:'HR_heart',sides:6,dark:.8});
  // A plank let in where a stone went through.
  board(b,[-.20,-.560,.155],[.74,-.558,.150],.25,.030,{q,kind:'rough',dark:1.02,segments:1,warp:0});for(const x of [-.14,.06,.44,.67])for(const z of [.07,.235])b.stand(nailhead(),{at:[x,-.572,z]});
  m.stand(b,{at:[0,.272,0],pitch:Math.PI,yaw:.03});
  for(const x of [-1.02,.98])log(m,[x,.105,-.72],[x+.05,.11,.72],.118,.108,{q,bark:'HR_pine',sides:9,dark:.95});for(const [x,z] of [[-.86,.60],[-1.2,-.58],[1.15,.58],[.84,-.58]])cobbles(m,q,[[x,.02,z,.09,.06,.07,q()*3]],{keep:.3});
  // Paddle against the side, a bailer forgotten under the bow.
  board(m,[.46,.02,.80],[.60,.62,.63],.15,.022,{q,up:[0,.3,1],kind:'grey',dark:1,segments:1,taper:.6,warp:0});pole(m,[[.575,.52,.655],[.80,1.02,.50]],.019,.017,{q,sides:6,step:9});
  return m;
}
const nailhead=()=>{const m=new Model();lathe(m,'HR_iron',[[.001,-.006],[.014,-.004],[.017,.004]],{sides:6,uv:()=>[.93,.90],tint:()=>[.5,.47,.46]});return m;};
// Net hung to dry, fish split and strung beside it.
function netRack(){
  const m=new Model(),q=rng(1414),y=1.60;
  fork(m,q,[-1.52,0],1.86,.052,{lean:.05});fork(m,q,[1.50,.02],1.82,.056,{lean:-.04});pole(m,[[-1.68,y+.01,0],[-.5,y-.03,.01],[.6,y-.035,.01],[1.68,y,.02]],.032,.027,{q,sides:7,step:.6,dark:.95});pole(m,[[-1.50,.60,-.02],[0,.54,-.03],[1.54,.63,0]],.025,.021,{q,sides:6,step:.8,dark:.9});
  for(const [x,s] of [[-1.47,1],[1.46,-1]]){pole(m,[[x,1.22,0],[x+s*.10,-.20,-.40]],.030,.026,{q,sides:6,step:9,dark:.85});wind(m,q,[x,1.20,0],[.1,1,.1],.055,{turns:3});wind(m,q,[x,.61,-.01],[.3,1,.2],.056,{turns:3});}
  const N=30,V=11,X0=-1.34,X1=.90,knots=(i,j)=>{const u=i/N,v=j/V,fold=Math.sin(u*25+1.6*Math.sin(u*6))*(.35+.65*v)*(.6+.4*Math.sin(u*9+2)),hem=.10*Math.sin(u*7+1)+.06*Math.sin(u*15);return [lerp(X0,X1,u)+.040*Math.cos(u*25+1.6*Math.sin(u*6))*(.4+.6*v)+.05*v*Math.sin(u*4),y-.06-.035*Math.sin(u*Math.PI)-v*(1.16+hem)-.012*Math.abs(Math.sin(u*N*.7)),.02+.085*fold-.05*v];};
  // Each strand runs on from edge to edge, so a coarser copy keeps the mesh.
  for(const s of [1,-1])for(let c=-V;c<=N+V;c++){const pts=[];for(let j=0;j<=V;j++){const i=c+s*j;if(i>=0&&i<=N)pts.push(knots(i,j));}if(pts.length<2)continue;const v=q.in(.34,.50),ids=pts.map((p,k)=>{const d=unit(sub(pts[Math.min(k+1,pts.length-1)],pts[Math.max(0,k-1)])),o=unit(cross(d,[0,0,1]));return [-1,1].map(e=>m.vertex('HR_hemp',add(p,o,e*.0046),[0,.25,.97],[k*.11,e*.01+c*.07],[v,v*.80,v*.62]));});for(let k=1;k<ids.length;k++)m.face('HR_hemp',ids[k-1][0],ids[k-1][1],ids[k][1],ids[k][0]);}
  cord(m,Array.from({length:N+1},(_,i)=>knots(i,0)),.010,{q,dark:.7,raw:true});cord(m,Array.from({length:N+1},(_,i)=>knots(i,V)),.008,{q,dark:.55,raw:true});cord(m,Array.from({length:73},(_,i)=>{const t=i/72,a=t*TAU*12;return [lerp(X0-.02,X1+.02,t),y-.030+Math.cos(a)*.045,.01+Math.sin(a)*.042];}),.007,{q,sides:3,dark:.7,raw:true});
  for(let i=1;i<N;i+=3)lathe(m,'HR_onggi',[[.010,-.026],[.021,-.018],[.021,.018],[.010,.026]],{at:knots(i,V),axes:[[0,1,0],[1,0,0],[0,0,-1]],sides:6,uv:(u,v)=>[u*.2,on('jar',.2+.2*v)],tint:()=>[.75,.70,.62]});
  for(let i=2;i<N;i+=5)lathe(m,'HR_pine',[[.001,-.018],[.036,-.018],[.036,.018],[.001,.018]],{at:add(knots(i,0),[0,-.02,.02]),axes:[[1,0,0],[0,0,1],[0,-1,0]],sides:8,uv:(u,v)=>[u*.3+i,v*.2],tint:()=>[.62,.58,.52]});
  for(const [k,x] of [1.02,1.15,1.27,1.39].entries()){const l=q.in(.27,.34),top=y-.13-q.in(0,.03),a=q.in(-.5,.5),W=[.016,.050,.056,.046,.030,.013,.036],R=[0,.12,.32,.55,.75,.88,1],c=q.in(.40,.52);cord(m,[[x,y-.02,.012],[x+.004,top,.012]],.0045,{q,sides:3});
    skin(m,'HR_hemp',4,6,(u,v,i,j)=>add([x,top-R[j]*l,.012],turn([(u*2-1)*W[j],0,.022*(1-(u*2-1)**2)*(1-R[j])],a)).map((v,k)=>k===1&&j===6?v-.02*Math.abs(u*2-1):v),{back:.7,uv:(p,u,v)=>[u*.12+k*.2,v*.3],tint:(p,u,v,i,j)=>mul([1.05,.96,.86],c*(i===2?.42:i%4===0?.78:1)*(j===0?.5:1))});}
  return m;
}
// Sauce jars on their bed of stones: the household's year.
function jarStand(){
  const m=new Model(),set=new Model(),q=rng(1515),y=.235;
  const slab={round:.04,planes:9,flat:.92};cobbles(m,q,kerb(q,[[-.96,.46],[.96,.46],[.96,-.46],[-.96,-.46],[-.96,.46]],.135,.06,{size:[.34,.56],deep:.12}),{keep:.2,moss:.5,cut:slab,hide:p=>p[1]<-.18});
  const flat=[];for(const [z,o] of [[-.36,0],[.0,.13],[.36,-.05]])for(let x=-.92+o*.5;x<1.0;){const w=q.in(.34,.54);flat.push([Math.min(x+w/2,.90),.165,z+q.in(-.02,.02),w*.56,.07,.215,q.in(-.08,.08)]);x+=w;}cobbles(m,q,flat,{keep:.2,moss:.35,cut:slab,hide:p=>p[1]<.14});
  skin(m,'HR_mud',4,2,(u,v)=>[lerp(-1.02,1.02,u),.170,lerp(.5,-.5,v)],{uv:p=>[p[0],p[2]],tint:()=>[.34,.42,.46]});
  const row=[[-.68,-.24,.72,.300,0,'brown'],[-.02,-.25,.79,.325,1,'brown'],[.66,-.23,.66,.285,2,'olive'],[-.88,.27,.38,.175,1,'dark'],[-.44,.30,.47,.205,0,'red'],[.10,.32,.34,.165,2,'brown'],[.50,.29,.42,.190,1,'olive'],[.90,.28,.27,.130,0,'brown']];
  for(const [x,z,h,r,shape,glaze] of row)jar(set,q,[x,y-.008,z],h,r,{shape,glaze,lid:h>.6||q()<.6?'bowl':'knob',sides:h>.6?20:16,dark:.66});m.add(reduce(MeshoptSimplifier,set,.52,.006));
  // A rope with peppers and charcoal keeps bad luck from the biggest; a paper sock, sole up, sends pests the wrong way.
  const [x,z,h,r]=[-.02,-.25,.79,.325],ry=y+h*.825,rr=r*.835+.010;cord(m,Array.from({length:23},(_,i)=>{const a=i/22*TAU;return [x+Math.cos(a)*rr,ry+.010*Math.sin(a*3)-.022*Math.max(0,Math.sin(a)),z+Math.sin(a)*rr];}),.013,{q,dark:.95,raw:true});
  for(const [k,a] of [.62,1.02,1.40,1.85,2.30].entries()){const p=[x+Math.cos(a)*(rr+.014),ry-.03,z+Math.sin(a)*(rr+.014)],d=unit([Math.cos(a)*.35,-1,Math.sin(a)*.35]),zz=unit(cross([-Math.sin(a),0,Math.cos(a)],d)),xx=cross(d,zz);if(k%2)lathe(m,'HR_char',[[.010,0],[.013,.02],[.012,.06],[.001,.066]],{at:p,axes:[xx,d,zz],sides:5,uv:(u,v)=>[u*.1+.1,v*.1],tint:()=>[.5,.5,.5]});else lathe(m,'HR_onggi',[[.005,0],[.012,.014],[.010,.05],[.002,.098]],{at:p,axes:[xx,d,zz],sides:6,uv:(u,v)=>[u*.2+k*.3,on('chilli',v)],tint:()=>[.95,.85,.85]});}
  const J=row[4],sock=[[.0,-.030,.030],[.045,-.034,.033],[.088,-.040,.042],[.116,-.046,.074],[.146,-.040,.080],[.162,-.016,.050]],reach_=t=>J[3]*(t<.29?lerp(.72,.86,(t-.12)/.17):t<.46?lerp(.86,.965,(t-.29)/.17):t<.59?lerp(.965,1,(t-.46)/.13):lerp(1,.97,(t-.59)/.12))+.006;
  skin(m,'HR_hemp',4,5,(u,v,i,j)=>{const [h,a,b]=sock[j],yy=J[2]*.34+h*1.1,k=reach_(yy/J[2]),w=Math.PI/2-.12-lerp(a,b,u)*1.1/k;return [J[0]+Math.cos(w)*k,y+yy,J[1]+Math.sin(w)*k];},{uv:p=>[p[0]*2,p[1]*2],tint:p=>mul([.92,.90,.82],.72+.3*noise(p[0]*30,p[1]*30,1))});return m;
}

// ------------------------------------------------------------- kept at bay
function palisade(patched){
  const m=new Model(),q=rng(patched?1717:1616),rails=[.58,1.42],zr=-.115,xs=[];
  for(let x=-1.62;x<1.66;){const r=q.in(.074,.102);x+=r;if(!(patched&&(x>.18&&x<.98||x>-1.10&&x<-.62)))xs.push([x,r]);x+=r+q.in(.004,.06);}
  const spots=xs.map(([x,r],i)=>{const h=patched?q.in(1.45,2.02):q.in(1.74,2.06),fresh=patched&&q()<.35;return {r,at:stake(m,q,[x,(patched?.0:.045)+q.in(-.02,.025)],-.30,h,r,{lean:[q.in(-.07,.07),q.in(-.02,.05)],name:fresh||q()<.28?'HR_heart':'HR_pine',dark:fresh?1.12:q.in(.72,1),raw:fresh?1.0:.62}),h};});
  for(const y of rails){pole(m,[[-1.72,y+q.in(-.04,.04),zr],[0,y+q.in(-.03,.03),zr-.01],[1.72,y+q.in(-.04,.04),zr]],.052,.044,{q,sides:7,step:.7,dark:.95});
    // One rope, in front of every stake and behind the rail between them.
    const path=[];for(const {r,at,h} of spots){const p=at((y+.3)/(h+.3-r*4));path.push([p[0]-r*1.02,y+.035,-.03],[p[0]-r*.5,y+.02,p[2]+r*.90],[p[0]+r*.5,y-.01,p[2]+r*.90],[p[0]+r*1.02,y-.03,-.03],[p[0]+r*1.25,y-.02,zr-.055]);}cord(m,path.filter((p,i)=>!i||p[0]>path[i-1][0]-.01),.012,{q,dark:.8,raw:true});}
  for(const [x,d] of patched?[[-1.02,.06],[1.12,-.05]]:[[-.92,-.08],[.96,.07]]){pole(m,[[x,1.46,zr-.05],[x+d,.62,-.42],[x+d*1.5,-.18,-.68]],.058,.054,{q,name:'HR_pine',sides:7,step:.6,dark:.95});wind(m,q,[x,1.40,zr-.055],[.1,1,.3],.085,{turns:3,thick:.013});stake(m,q,[x+d*1.5+.10,-.62],-.25,.22,.034,{raw:.8});}
  if(!patched){cobbles(m,q,[[-1.3,.0,.10,.15,.09,.09,.3],[-.35,.0,.09,.17,.10,.09,-.2],[.62,.0,.10,.14,.08,.08,.2],[1.42,.0,.08,.16,.10,.09,0]],{keep:.25});return m;}
  // A door off its hinges and the side of a cart close the gaps.
  m.stand(leaf(q,.82,1.62,{n:3,kind:'brown',dark:.86,battens:[.14,.5,.86]}),{at:[.21,.06,.125],roll:.09,pitch:-.03});nail(m,[.82,.92,.175],.05,.09,.02);
  const c=[];for(const [i,y] of [.52,.80,1.08].entries())board(m,[-1.62,y+.13,.135],[-.14,y-.02,.135],.20,.034,{q,up:[0,0,1],kind:i===1?'brown':'grey',dark:.98,segments:1,warp:.003});for(const x of [-1.42,-.88,-.34])board(m,[x,.44-(x+.88)*.1,.165],[x+.03,1.24-(x+.88)*.1,.165],.075,.045,{q,up:[0,0,1],kind:'wood',dark:.8,segments:1});for(const x of [-1.42,-.88,-.34])for(const y of [.52,1.08])nail(m,[x+.015,y+.06-(x+.88)*.1,.190],.035,.035,.008);
  for(const [x,y] of [[.34,1.42],[.90,1.44],[-1.34,.60],[-.30,.55]])cord(m,[[x-.10,y+.05,-.16],[x-.09,y+.05,.12],[x-.02,y+.02,.19],[x+.07,y-.02,.18],[x+.09,y-.04,-.10],[x-.02,y,-.19],[x-.08,y-.05,.14],[x+.06,y+.05,.185],[x+.10,y+.03,-.12]],.014,{q,step:.12});
  return m;
}
// Four trees with a floor in them.
function lookout(){
  const m=new Model(),cloth=new Model(),q=rng(1818),fl=2.95,leg=(sx,sz,y)=>{const t=y/4.1;return [sx*lerp(1.17,.93,t),y,sz>0?lerp(1.00,.86,t):-lerp(1.03,.88,t)];};
  const roof=thatch(m,q,{RX:1.31,RZ:1.22,z:.02,rx:.05,peak:4.70,eave:3.98,thick:.14,sag:0,courses:4,N:36,power:2.6,round:1.25,moss:.35,grey:.5,net:0,cap:0,rafters:.52,lumps:.03,fringe:[.05,.13]});
  for(const sx of [-1,1])for(const sz of [-1,1]){const o=()=>q.in(-.075,.075),a=leg(sx,sz,-.3),b=leg(sx,sz,4.0);b[1]=roof.under(b[0],b[2])-.01;pole(m,[a,add(leg(sx,sz,1.05),[o(),0,o()]),add(leg(sx,sz,2.05),[o(),0,o()]),leg(sx,sz,2.85),b],.108,.072,{q,name:sx*sz>0?'HR_pine':'HR_heart',sides:9,step:.5,dark:.98});cobbles(m,q,[[a[0],.0,a[2],.19,.10,.17,q()*3],[a[0]+sx*.02,.02,a[2]-sz*.2,.12,.08,.10,q()*3]],{keep:.25});}
  const cross_=(a,b,ya,yb,r=.040)=>{const p=leg(...a,ya),e=leg(...b,yb),d=unit(sub(e,p)),o=unit([p[0]+e[0],0,p[2]+e[2]]);pole(m,[add(add(p,d,-.12),o,.10),add(add(e,d,.12),o,.10)],r,r*.86,{q,sides:6,step:9,dark:.9});for(const v of [p,e])wind(m,q,add(v,o,.04),[.1,1,.1],.115,{turns:3,thick:.012});};
  cross_([-1,-1],[1,-1],.55,2.35);cross_([1,-1],[-1,-1],.75,2.25);cross_([-1,1],[-1,-1],.60,2.30);cross_([1,-1],[1,1],.60,2.30);cross_([-1,1],[1,1],1.42,1.36,.044);
  // Floor: two bearers, joists, boards.
  for(const s of [-1,1])log(m,[-1.24,2.785,s*.90],[1.24,2.79,s*.90],.062,.056,{q,bark:'HR_heart',sides:7,bend:.006,dark:.85});for(const x of [-1.02,-.36,.34,1.02])log(m,[x,2.875,-1.16],[x,2.875,1.16],.045,.042,{q,bark:'HR_heart',sides:6,bend:.004,dark:.8});
  for(let z=-1.14;z<1.10;){const w=q.in(.18,.26),c=z+w/2;board(m,[-1.22-q()*.08,fl-.018,c],[1.22+q()*.08,fl-.018,c],w,.036,{q,kind:q()<.7?'grey':'brown',dark:.98,segments:1,warp:0});z+=w+q.in(.006,.02);}
  // Rails, mats against the wind, a way in at the ladder.
  const P=y=>[leg(-1,1,y),leg(-1,-1,y),leg(1,-1,y),leg(1,1,y)];for(const [y,r] of [[3.74,.032],[3.36,.024]]){const c=P(y);for(let i=0;i<3;i++){const d=unit(sub(c[i+1],c[i]));pole(m,[add(c[i],d,-.14),add(c[i+1],d,.14)],r,r*.9,{q,sides:6,step:9,dark:.9});}for(const s of [-1,1])pole(m,[add(leg(s,1,y),[s*.12,0,.05]),[s*.36,y+q.in(-.02,.02),leg(s,1,y)[2]+.05]],r,r*.9,{q,sides:6,step:9,dark:.9});}
  for(const s of [-1,1])pole(m,[[s*.37,2.86,.94],[s*.37,3.82,.93]],.030,.026,{q,sides:6,step:9,dark:.9});for(const p of P(3.74))wind(m,q,p,[.2,1,.1],.095,{turns:3,thick:.012});
  const mat=(a,b,y0,y1,o)=>{const s0=q(),L=Math.hypot(...sub(b,a)),n=Math.round((y1-y0)/.12);skin(m,'HR_weave',6,n,(u,v)=>{const p=mix(a,b,u);return add([p[0],lerp(y0-.05*noise(u*5,1,s0),y1-.02*Math.sin(u*9),v),p[2]],o,.045+.05*noise(u*3,v*2,s0*9));},{back:.7,uv:(p,u,v,i,j)=>[u*L*.9+s0,j%2?.492:.385],tint:(p,u,v)=>mul([.84,.94,1.14],.74*(.74+.4*noise(u*5,v*4,s0*7))*(v>.95?.7:1))});};
  {const c=P(3.4);mat(c[0],c[1],2.99,3.76,[-1,0,0]);mat(c[1],c[2],3.02,3.72,[0,0,-1]);mat(mix(c[2],c[3],.02),mix(c[2],c[3],.62),2.98,3.74,[1,0,0]);mat([leg(-1,1,3.4)[0],0,.93],[-.37,0,.93],2.99,3.75,[0,0,1]);}
  // Topknot and two rings of rope hold the straw down.
  lathe(m,'HR_thatch',[[.30,4.55],[.20,4.70],[.095,4.76],[.10,4.80],[.13,4.88],[.10,4.935],[.001,4.92]],{at:[0,0,.02],sides:11,wob:.14,seed:3,uv:(u,v)=>[u*.9,v*.7],tint:(y,t)=>tone((.62+.3*noise(t*2,y*9,4))*(y>4.74&&y<4.79?.6:1),1.03)});wind(m,q,[0,4.775,.02],[0,1,0],.10,{turns:3,thick:.013,spread:.02,sides:4});
  for(const t of [.42,.76])cord(m,Array.from({length:33},(_,k)=>roof.at(roof.edge(k/32),t+.012*Math.sin(k%32*1.3),.026)),.014,{q,dark:.65,raw:true});
  // Ladder.
  const R=(s,t)=>[s*lerp(.235,.205,t),lerp(-.18,3.62,t),lerp(1.60,1.00,t)];for(const s of [-1,1])pole(m,[R(s,0),add(R(s,.5),[q.in(-.015,.015),0,.012]),R(s,1)],.036,.030,{q,sides:7,step:.8,dark:1});for(let k=0;k<9;k++){const t=(.18+.30+k*.315)/3.80;pole(m,[add(R(-1,t),[-.07,q.in(-.01,.01),.012]),add(R(1,t),[.07,q.in(-.01,.01),.012])],.021,.018,{q,sides:5,step:9,dark:.92});}
  // Brass to beat when something moves, and the beater.
  const g=[.60,3.55,.99];lathe(m,'HR_onggi',[[.001,.0],[.040,.006],[.085,.0],[.125,.004],[.135,-.004],[.132,-.034],[.124,-.034],[.120,-.006],[.001,-.004]],{at:g,axes:[[1,0,0],[0,0,1],[0,-1,0]],sides:16,uv:(u,v)=>[u,on('brass',v)],tint:(y,t,j)=>mul([1,.90,.74],j>4?.4:.8+.4*noise(t*2,j,1))});for(const s of [-1,1])cord(m,[[.60+s*.07,3.665,.985],[.60+s*.05,3.74,.97]],.005,{q,sides:3});cord(m,[[.80,3.74,.97],[.805,3.60,.985]],.006,{q,sides:3});pole(m,[[.805,3.62,.985],[.80,3.36,.99]],.012,.014,{q,sides:5,step:9});
  strip(cloth,add(leg(-1,1,3.86),[-.05,0,.09]),{yaw:.3,width:.11,length:.78,dye:dyes.wine,phase:.31,q});strip(cloth,add(leg(-1,1,3.86),[-.07,0,.08]),{yaw:1.1,width:.09,length:.52,dye:dyes.wine,phase:.52,q});wind(m,q,leg(-1,1,3.87),[0,1,0],.080,{turns:2,thick:.014});
  return {body:m,cloth};
}
// North gate of the refuge. The marks on its outer face were not made by men alone.
function gate(){
  const m=new Model(),cloth=new Model(),q=rng(1919),X=2.60,Z=-.07;
  const trunks=[-1,1].map(s=>{const a=[s*X,.13,Z],b=[s*(X-.03),2.62,Z-.02],seed=q()*30,n=14,rows=10,surf=(w,t,o=0)=>{const c=Math.cos(w),d=Math.sin(w),r=lerp(.265,.225,t)*(1+.08*Math.exp(-t*8))*(1+.16*(noise(c*1.6+seed,t*4,d*1.6)-.5))+o,p=mix(a,b,t);return [p[0]+c*r+.045*Math.sin(t*3+seed),p[1],p[2]+d*r+.02*Math.sin(t*4+seed)];};
    skin(m,'HR_pine',n,rows,(u,t,i)=>surf(-(i%n)/n*TAU,t),{loop:true,uv:(p,u,t)=>[u*2,t*2.9],tint:(p,u,t)=>tone((.66+.34*noise(p[0]*3,p[1]*2,p[2]*3+seed))*lerp(.72,1,smooth(t,0,.2)))});facet(m,'HR_log',Array.from({length:n},(_,i)=>surf(-i/n*TAU,1)).toReversed(),p=>[.667+(p[0]-b[0])/.25*.14,.255+(p[2]-b[2])/.25*.2],tone(.6));return surf;});
  const feet=[];for(const s of [-1,1])feet.push([s*X,.0,Z-.06,.53,.235,.38,q.in(-.12,.12)],[s*(X+.33),.01,Z-.30,.20,.19,.22,1],[s*(X-.10),-.02,Z-.42,.26,.16,.17,.2]);cobbles(m,q,feet,{keep:.2,level:3,moss:.5,cut:{round:.05,planes:12,flat:.85},hide:p=>p[1]<-.2});
  // Bark torn to the pale wood: scores in fours, and blazes an axe has opened.
  const F=Math.PI/2,scar=(surf,nu,nv,at,tint,name='HR_heart')=>skin(m,name,nu,nv,(u,v,i,j)=>{const [w,t,o]=at(u,v,i,j);return surf(w,t,o);},{uv:(p,u,v)=>[u*.1+at(0,0,0,0)[1],p[1]*.8],tint});
  const claw=(surf,w,t,l,lean,n=4)=>{for(let k=0;k<n;k++){const o=(k-(n-1)/2)*.235+q.in(-.02,.02),t0=t+Math.abs(k-1.4)*.02+q.in(0,.025),t1=t+l-Math.abs(k-1.2)*.025,b=q.in(.075,.105);scar(surf,2,6,(u,v)=>[F-w-o+lean*v+.03*Math.sin(v*4+k)+(.5-u)*2*b*Math.sin(Math.PI*clamp(v*.92+.06))**.6,lerp(t0,t1,v),u===.5?.004:.007],(p,u,v,i)=>i===1?[.20,.13,.09]:i?[.92,.80,.62]:[.52,.40,.29]);}};
  const blaze=(surf,w,t,W,H)=>{const r=q()*9;scar(surf,6,5,(u,v)=>[F-w+(.5-u)*2*W*(.62+.55*noise(v*3,u<.5?1:4,r))*Math.sin(Math.PI*lerp(.16,.84,v)),t+(v-.5)*2*H*(.8+.4*noise(u*3,r,2)),.005],(p,u,v,i,j)=>mul([.94,.80,.62],(i%6===0||j%5===0?.38:.80)*(.8+.35*noise(p[0]*14,p[1]*9,r))));
    for(let k=0;k<4;k++){const y=t+H*(k-1.4)*.42,o=w+q.in(-.14,.14),b=W*q.in(.42,.66),h=q.in(.011,.016),d=q.in(-.012,.012);scar(surf,6,2,(u,v,i,j)=>[F-o+(.5-u)*2*b,y+d*(u-.5)*2+[-.5,0,1][j]*h*Math.sin(Math.PI*lerp(.06,.94,u)),.009],(p,u,v,i,j)=>j===2?[.10,.065,.045]:j?[.20,.13,.09]:[1,.88,.70]);}};
  claw(trunks[0],.10,.60,.20,.34);claw(trunks[0],-.30,.36,.15,-.26);claw(trunks[1],-.14,.50,.25,-.34);claw(trunks[1],.40,.72,.14,.22,3);blaze(trunks[1],.04,.34,.50,.075);blaze(trunks[0],-.04,.22,.40,.05);
  // Double lintel, blocks between, a thin hat of shingles.
  const y1=2.73,y2=3.02;log(m,[-3.10,y1,Z],[3.12,y1+.015,Z],.160,.145,{q,bark:'HR_pine',sides:10,bend:.004,dark:.92});log(m,[-3.02,y2,Z],[3.05,y2-.01,Z],.115,.105,{q,bark:'HR_heart',sides:9,bend:.004,dark:.88});for(const x of [-2.2,-.75,.8,2.25])board(m,[x,y1+.10,Z],[x,y2-.06,Z],.16,.20,{q,up:[0,0,1],kind:'brown',dark:.8,segments:1});
  for(const s of [-1,1])wind(m,q,[s*(X-.02),y1+.02,Z],[1,.0,.0],.165,{turns:5,thick:.020,spread:.045,sides:4});
  const zr=-.14;for(let i=0;i<7;i++){const x=lerp(-2.9,2.9,i/6);pole(m,[[x,3.13,zr-.44],[x,3.17,zr],[x,3.13,zr+.42]],.030,.027,{q,sides:6,step:.5,dark:.75});}
  shingles(m,q,{x:[-3.02,3.02],z:[-.66,.33],zr,ridge:3.42,eave:3.17,expose:.25,long:.40,w:[.15,.26],sag:.05,poles:[.42],stones:7,ropes:5});
  // Leaves stand open inwards.
  for(const s of [-1,1]){const w=2.08,d=new Model(),n=7;for(let i=0;i<n;i++)board(d,[w*(i+.5)/n,q.in(0,.03),0],[w*(i+.5)/n,2.40-q.in(0,.05),0],w/n*.965,.052,{q,up:[0,0,1],kind:q()<.45?'grey':'brown',dark:q.in(.72,.98),segments:1,warp:.003});for(const [y,o] of [[.36,0],[1.22,0],[2.08,0]])board(d,[.0,y,-.055],[w-.03,y+q.in(-.02,.02),-.055],.15,.065,{q,up:[0,0,1],kind:'brown',dark:.76,segments:1});board(d,[.10,.46,-.060],[w-.14,1.98,-.060],.12,.05,{q,up:[0,0,1],kind:'brown',dark:.7,segments:1});
    const hx=s>0?w+.02:-.02;pole(d,[[hx,-.06,-.01],[hx,2.56,-.01]],.055,.050,{q,sides:8,step:9,dark:.8});for(const y of [.36,1.22,2.08])wind(d,q,[hx*.99,y,-.02],[0,1,0],.085,{turns:3,thick:.014});
        hang(m,d,w,[s*2.235,.06,Z-.06],-(Math.PI/2+.02),-s,{});}
  // Bar for the night, leaning where it was last put down.
  board(m,[-2.86,.02,-.62],[-2.50,2.30,-.40],.15,.11,{q,up:[0,0,1],kind:'brown',dark:.82,segments:2});
  // Old rope over the way in, its papers and rags gone grey.
  const hangs=t=>[lerp(-2.42,2.42,t),3.02-.17*Math.sin(t*Math.PI)-.03*Math.sin(t*9),Z+.155+.02*Math.sin(t*7)];rope(m,Array.from({length:13},(_,i)=>hangs(i/12)),.036,{q,turns:6,step:.14,dark:.62});for(const s of [0,1])wind(m,q,hangs(s),[1,0,0],.05,{turns:3,thick:.014});
  for(let i=0;i<9;i++){const t=(i+.5+q.in(-.25,.25))/9,p=add(hangs(t),[0,-.02,.035]);if(i%3===1)for(let k=0;k<3;k++){const a=add(p,[(k-1)*.03,.01,0]);cord(m,[a,add(a,[q.in(-.02,.02),-q.in(.12,.22),.01])],.007,{q,sides:3,dark:.9});}else strip(cloth,p,{yaw:q.in(-.3,.3),width:q.in(.045,.08),length:q.in(.16,.27),dye:i%2?[.80,.78,.70]:mul(dyes[['bone','rust','indigo'][i%3]],.8),phase:q(),q,slack:.6,worn:.7});}
  return {body:m,cloth};
}

// A supper left as it stood: the deck people eat on in the evening, a tray with
// two meals on it, one bowl knocked over, one shoe missing its fellow.
function bowl(m,at,r,h,{tint=[.92,.95,.98],axes=upright,sides=16,fill=null}={}){
  lathe(m,'HR_onggi',[[.001,.004],[.42*r,.004],[.46*r,0],[.50*r,.10*h],[.80*r,.46*h],[.98*r,.94*h],[1.0*r,h],[.94*r,h],[.88*r,.86*h],[.62*r,.36*h],[.001,.24*h]].map(([a,b],i)=>[a,b,on('white',.1+.8*i/10)]),{at,axes,sides,wob:.012,seed:r*90,uv:(u,v)=>[u,v],tint:(y,t,j)=>mul(tint,j>7?.62:.86)});
  if(fill)lathe(m,'HR_onggi',fill.map(([a,b],i)=>[a*r,b*h,on('cream',.3+.1*i)]),{at,axes,sides:12,wob:.10,seed:r*40+1,tint:()=>fill.tint});
}
const rice=Object.assign([[.90,.86],[.78,1.04],[.44,1.20],[.001,1.22]],{tint:[.98,.98,.94]}),halfRice=Object.assign([[.86,.80],[.62,.74],[.30,.92],[.001,.88]],{tint:[.96,.96,.92]}),broth=Object.assign([[.88,.80],[.001,.80]],{tint:[.40,.27,.13]}),greens=Object.assign([[.74,.70],[.42,1.02],[.001,1.08]],{tint:[.22,.28,.12]}),pickle=Object.assign([[.74,.70],[.40,.98],[.001,1.0]],{tint:[.55,.20,.10]});
function spoon(m,q,at,yaw,{flat=true,L=.205}={}){
  const o=new Model(),c=[.92,.74,.42],B=[[0,.016],[.018,.026],[.045,.024],[.062,.008]];
  skin(o,'HR_onggi',4,3,(u,v,i,j)=>[(u*2-1)*B[j][1],.004+.006*(u*2-1)**2,-B[j][0]-L+.05],{back:.6,uv:()=>[.3,on('brass',.5)],tint:()=>c});
  pole(o,[[0,.006,-L+.05],[0,.012,-L*.4],[0,.006,.02]],.0042,.0050,{q,sides:4,step:.08,name:'HR_onggi',dark:1});
  m.stand(o,{at,yaw});
}
function mealDeck(){
  const m=new Model(),q=rng(1616),W=.96,D=.66,y=.40;
  for(const x of [-.80,.80])for(const z of [-.50,.50]){pole(m,[[x,-.30,z],[x+q.in(-.01,.01),y-.06,z]],.062,.056,{q,sides:8,step:.3,dark:.8});cobbles(m,q,[[x,-.03,z,.13,.07,.12,q()*3]],{keep:.5,moss:.4});}
  for(const z of [-.50,.50])board(m,[-W+.02,y-.060,z],[W-.02,y-.060,z],.085,.090,{q,kind:'brown',dark:.75});
  for(const x of [-.80,0,.80])board(m,[x,y-.048,-D+.03],[x,y-.048,D-.03],.075,.06,{q,kind:'brown',dark:.7});
  for(let k=0,z=-D;k<7;k++){const w=.182+q.in(-.012,.010);board(m,[-W+q.in(-.02,.02),y,z+w/2],[W+q.in(-.02,.02),y+q.in(-.003,.003),z+w/2+q.in(-.004,.004)],w-.010,.032,{q,kind:q()<.7?'grey':'brown',dark:.92});z+=w;}
  const top=y+.017,X=.10,Z=-.04,T=top+.255,lacquer=[.50,.30,.20];
  lathe(m,'HR_wood',[[.001,T-.020],[.226,T-.020],[.250,T-.004],[.254,T+.016],[.246,T+.016],[.238,T+.002],[.001,T+.001]].map(([r,h],i)=>[r,h,i/7]),{at:[X,0,Z],sides:12,uv:(u,v)=>[u*1.4,v*.5],tint:(h,t,j)=>mul(lacquer,j>4?1:.7)});
  const legs=[.4,1.97,3.54,5.11].map(a=>[Math.cos(a),Math.sin(a)]);
  for(const [c,s] of legs)pole(m,[[X+c*.175,T-.022,Z+s*.175],[X+c*.212,T-.105,Z+s*.212],[X+c*.172,top+.055,Z+s*.172],[X+c*.196,top+.006,Z+s*.196]],.017,.013,{q,sides:6,step:.05,dark:.5,name:'HR_wood'});
  legs.forEach(([c,s],i)=>{const [d,e]=legs[(i+1)%4];pole(m,[[X+c*.174,top+.062,Z+s*.174],[X+d*.174,top+.062,Z+e*.174]],.008,.008,{q,sides:4,step:.4,dark:.45,name:'HR_wood'});});
  const at=(x,z)=>[X+x,T+.001,Z+z];
  bowl(m,at(-.09,.115),.066,.062,{fill:halfRice});bowl(m,at(.045,.125),.062,.050,{fill:broth});bowl(m,at(.105,-.115),.066,.062,{fill:rice});bowl(m,at(-.03,-.125),.062,.050,{fill:broth});
  for(const [x,z,f] of [[-.13,-.02,greens],[.0,.0,pickle],[.13,.02,greens]])bowl(m,at(x,z),.047,.026,{fill:f,sides:12});
  spoon(m,q,at(.155,.10),.35);spoon(m,q,[X-.52,top+.002,Z+.36],1.9);
  // The third bowl rolled to the edge of the boards.
  const a=1.25,sx=[Math.cos(a),0,Math.sin(a)],sy=[Math.sin(a)*.91,.415,-Math.cos(a)*.91];
  bowl(m,[X-.60,top+.036,Z+.26],.066,.062,{axes:[sx,sy,cross(sx,sy)]});
  for(let k=0;k<26;k++){const r=.05+.16*q()**.7,b=1.9+q.in(-.7,.7);lathe(m,'HR_onggi',[[.001,0],[.007,.002],[.006,.006],[.001,.008]].map(([u,v],i)=>[u*q.in(.7,1.3),v,on('cream',.5)]),{at:[X-.60-Math.cos(b)*r*.4-.02,top,Z+.26+Math.sin(b)*r],sides:5,tint:()=>[.95,.95,.90]});}
  m.stand(shoe(q),{at:[-.30,.002,D+.17],yaw:2.9});m.stand(shoe(q),{at:[.52,.030,D+.46],yaw:.7,roll:1.35});m.stand(shoe(q),{at:[.24,.002,D+.16],yaw:3.3});
  return m;
}
// Washing on a rope between two forked poles: lengths of white cotton, a jacket, trousers.
function washLine(){
  const m=new Model(),cloth=new Model(),q=rng(1717),X=2.0,H=1.92,rope_=x=>H-.02-.16*(1-(x/X)**2)-.05*Math.exp(-(((x+.2)/.5)**2));
  fork(m,q,[-X,0],H+.12,.040,{lean:.03,spread:.07});fork(m,q,[X,.05],H+.14,.043,{lean:-.03,spread:.07});
  cord(m,[[-X-.62,-.04,-.10],[-X,H,0]],.010,{q,dark:.8});cord(m,[[X+.66,-.04,.12],[X,H,.05]],.010,{q,dark:.8});
  for(const [x,z] of [[-X-.62,-.10],[X+.66,.12]])cobbles(m,q,[[x,.05,z,.15,.10,.12,q()*3]],{keep:.4,moss:.4});
  cord(m,Array.from({length:21},(_,i)=>{const x=lerp(-X,X,i/20);return [x,rope_(x),.05*(x+X)/(2*X)];}),.008,{q,dark:.9});
  const white=(u,s,k)=>mul([.90,.94,.96],.80+.22*noise(u*3+k*7,s*2.4,k)),indigo=(u,s,k)=>mul([.27,.38,.52],.8+.3*noise(u*4+k*5,s*3,k));
  const length=(x0,w,l,k,dye,slack=1)=>sheet(cloth,(u,s)=>{const x=x0+(u-.5)*w;return [x+.010*Math.sin(s*9+k),rope_(x)-s-.012*Math.sin(u*Math.PI*3+k)*smooth(s,0,.2),.05*(x+X)/(2*X)+.014+.020*Math.sin(u*TAU*1.3+k*2+s*2)*smooth(s,.05,.4)];},{cols:5,rows:[0,.05,.2,.42,.68,.94,1.2].filter(s=>s<l-.05).concat(l),dye:(u,s)=>dye(u,s,k),phase:k*.23%1,slack});
  length(-1.42,.40,1.22,1,white,1.15);length(-.94,.38,1.02,2,white,1.1);
  // Jacket hung by its hem's edge: body and the two sleeves.
  length(-.10,.46,.46,3,white,.8);for(const s of [-1,1])sheet(cloth,(u,t)=>{const x=-.10+s*(.225+t*.55),y=rope_(-.10+s*.225)-.03-t*.42-(u-.5)*.19*(1-.2*t);return [x,y,.045+.02*Math.sin(t*9+s)];},{cols:2,rows:[0,.12,.26,.40],dye:(u,t)=>white(u,t,4),phase:.4+s*.1,slack:.8});
  length(.56,.30,.16,5,indigo,.6);for(const s of [-1,1])length(.56+s*.085,.150,.84,5+s,indigo,1);
  length(1.28,.42,1.10,8,white,1.15);
  return {body:m,cloth};
}
export const models={
  hut_v1:[hut1,{reach:.8,mid:.40}],
  hut_v2:[hut2,{reach:.8,mid:.40}],
  hut_v3:[hut3,{reach:.8,mid:.40}],
  hut_v4:[hut4,{reach:.8,mid:.40}],
  shed_v1:[shed1,{reach:.8,mid:.40}],
  shed_v2:[shed2,{reach:.7,mid:.40}],
  shed_v3:[shed3,{reach:.8,mid:.40}],store_door:[storeDoor,{mid:.6,far:.4}],
  well:[well,{}],
  pier:[pier,{mid:.45}],
  broken_pier:[brokenPier,{mid:.45}],
  boat_v1:[ferry,{mid:.45}],
  boat_v2:[skiff,{mid:.45}],
  net_rack:[netRack,{mid:.6,far:.35}],
  jar_stand:[jarStand,{mid:.45}],
  meal_deck:[mealDeck,{mid:.55,reach:.3,error:.012}],
  wash_line:[washLine,{mid:.5}],
  palisade_v1:[()=>palisade(false),{mid:.45}],
  palisade_v2:[()=>palisade(true),{mid:.45}],
  lookout:[lookout,{reach:.7,mid:.42}],
  refuge_gate:[gate,{reach:.7,mid:.42}],
  // The inn's chopping block, for any yard where wood is worked.
  block:[()=>{const m=new Model();m.stand(chopBlock(),{scale:1.1});return m;},{reach:.35}],
};
// The same hands made what stands on the fields (harvest.mjs).
export {bar,basket,beam,board,bucket,cobbles,cord,facet,fork,hang,jar,lathe,leaf,litter,on,sheaf,skin,soak,step,terrace,thatch,wattle,wind};
