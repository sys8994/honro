// 망해탑. A building of real size, hollow from the rock it stands on to its ninth roof. One side of one
// storey is the unit: sixty metres of wall with its eave outside and its gallery inside. Every storey is
// the same four sides, smaller. In the middle one post goes all the way up.
import {beam,block,cord,fbm,hoop,lathe,lerp,mix,Model,noise,pole,range,rng,rope,sheet,TAU,unit,add} from './lib.mjs';
import {granite,pigment,red} from './town.mjs';

const V=(x,y,z)=>[x,y,z];
/** half: wall line, inner: edge of the gallery, H: floor to floor, wall: top of the wall, eave: out and low, top: where the roof meets the next wall. */
export const side={half:30,inner:21,H:17,wall:12.4,eave:[36,11.7],top:[27.4,16.7],bay:6,gaps:[[-21,-10.6],[-2.8,2.8],[10.6,21]],gate:[4.6,8.6]};
export const post={r:2.4,H:17},stair={half:1.9,run:17,rise:8.5},landing={half:2.2},boards={half:5};
const slate=(p,v=1)=>{const g=noise(p[0]*1.1,p[1]*2,p[2]*1.1),c=v*(.62+.5*g);return [c*.50,c*.58,c*.66];};
const plank=(m,q,x,y,z,w,h,o={})=>beam(m,q,V(x,y,z),V(x+q.in(-.03,.03),y-h,z+q.in(-.03,.03)),w,.05,{up:[0,0,1],step:3,warp:0,...o});
const roofAt=(x,t)=>{const {eave:[e,ey],top:[r,ry]}=side,z=lerp(r,e,t),k=Math.abs(x)/z;return V(x,lerp(ry,ey,t)-.9*Math.sin(t*Math.PI)+1.9*k**5*t*t,z);};
const roof=(m,wood,q)=>{const {eave:[e],top:[r]}=side,n=78,d=2*e/n;
  sheet(m,(u,v)=>{const z=lerp(r,e,v);return roofAt((u*2-1)*z,v);},{nu:40,nv:6,name:'A2_tile',tint:(u,v)=>slate([u*60,v*9,3],.6),scale:[40,6]});
  sheet(wood,(u,v)=>{const z=lerp(r,e,v),p=roofAt((u*2-1)*z,v);return add(p,V(0,-.34,0));},{nu:40,nv:3,name:'A2_wood',tint:()=>[.36,.22,.16],scale:[8,2],flip:true});
  for(let i=0;i<n;i++){const x=-e+(i+.5)*d,t0=Math.max(0,(Math.abs(x)-r)/(e-r));if(t0>.94)continue;const v=q.in(.8,1.1),pts=range(4,k=>add(roofAt(x,lerp(t0,1.01,k/3)),V(0,.07,0)));
    pole(m,q,pts,.17,.17,{name:'A2_tile',sides:5,step:9,knots:0,dark:v*.62});
    if(i%2)beam(wood,q,add(roofAt(x,Math.max(t0,.3)),V(0,-.52,0)),add(roofAt(x,1.0),V(0,-.46,0)),.20,.26,{dark:.62,step:9,warp:0});}
  for(const s of [-1,1]){const at=t=>{const z=lerp(r,e+.5,t);return add(roofAt(s*z*.999,Math.min(1,t)),V(0,.26,0));};pole(m,q,range(6,i=>at(i/5)),.42,.34,{name:'A2_tile',sides:6,step:9,knots:0,dark:.55});}
  beam(wood,q,add(roofAt(-e+2,1),V(0,-.24,-.1)),add(roofAt(0,1),V(0,-.24,-.1)),.24,.34,{dark:.7,step:6});beam(wood,q,add(roofAt(0,1),V(0,-.24,-.1)),add(roofAt(e-2,1),V(0,-.24,-.1)),.24,.34,{dark:.7,step:6});};
// The tags people brought: a name, a day, a knot.
const row=(m,q,a,b,y,{gap=.34,keep=.86,size=[.17,.46]}={})=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.floor(L/gap);for(let i=0;i<n;i++){if(q()>keep)continue;const t=(i+.5)/n,x=lerp(a[0],b[0],t),z=lerp(a[1],b[1],t);beam(m,q,V(x,y,z),V(x+q.in(-.03,.03),y-size[1]*q.in(.8,1.15),z+q.in(-.03,.03)),size[0]*q.in(.8,1.15),.03,{up:[0,0,1],kind:q()<.5?'grey':'brown',dark:q.in(.75,1.5),step:3,warp:0,bevel:0});}};
// A tall window: paper in the middle, uprights outside, cross-bars inside, all stout enough to be seen from the sea.
const light=(m,win,q,x,y0,y1,z,w)=>{const o={dark:.5,step:4,warp:0};for(const s of [-1,1])beam(m,q,V(x+s*w/2,y0,z),V(x+s*w/2,y1,z),.13,.22,{...o,up:[0,0,1]});for(let i=1;i<4;i++)beam(m,q,V(x-w/2+i*w/4,y0,z+.12),V(x-w/2+i*w/4,y1,z+.12),.13,.13,{...o,up:[0,0,1]});
  for(let i=0;i<=8;i++){const y=lerp(y0,y1,i/8);beam(m,q,V(x-w/2,y,z-.07),V(x+w/2,y,z-.07),.09,.10,{...o,up:[0,1,0]});}
  const n=[0,0,1],P=(u,v)=>win.vertex('A2_paper',V(x+(u-.5)*w,lerp(y0,y1,v),z),n,[u,1-v*3],[1,1,1]),id=range(5,j=>range(3,i=>P(i/2,j/4)));for(let j=0;j<4;j++)for(let i=0;i<2;i++){if(q()<.05)continue;win.face('A2_paper',id[j][i],id[j][i+1],id[j+1][i+1],id[j+1][i]);}};
const sideOf=(seed,{gallery=false,gate=false,open=false}={})=>()=>{
  const {half:A,inner:I,wall:W,bay:B}=side,[gw,gh]=side.gate,q=rng(seed),body=new Model(),reds=new Model(),win=new Model(),tile=new Model(),n=2*A/B;
  roof(tile,body,q);
  for(let i=0;i<=n;i++){const x=-A+i*B;if(gate&&Math.abs(x)<gw-.1)continue;if(i<n||open)pole(reds,q,[V(x,-.4,A),V(x,W*.5,A),V(x,W+.6,A)],.50,.42,{sides:12,step:3,dark:.8,knots:.03});
    block(body,q,V(x,.10,A),[.72,.22,.72],{bevel:.14,dark:granite*.75,n:[2,1,2],chips:2});
    // Brackets, three deep, out to the eave and in to the light.
    for(let k=0;k<3;k++){const y=W-.2+k*.42,r=1.1+k*.75;beam(reds,q,V(x,y,A-r*.7),V(x,y,A+r),.34,.30,{dark:.8,step:4});beam(reds,q,V(x-r*.8,y+.2,A+r*.5),V(x+r*.8,y+.2,A+r*.5),.26,.24,{dark:.86,step:4});}}
  for(const [y,h] of [[W,.62],[W-1.5,.36]])for(const s of [-1,1])beam(reds,q,V(s<0?-A:0,y,A),V(s<0?0:A,y,A),.40,h,{dark:.72,step:4});
  if(!open)for(let i=0;i<n;i++){const x=-A+(i+.5)*B,w=B-.96;if(gate&&Math.abs(x)<gw+.4)continue;const kind=(i*7+seed)%5;
    beam(reds,q,V(x-w/2,1.5,A),V(x+w/2,1.5,A),.30,.34,{dark:.8});for(let k=0;k<9;k++)plank(body,q,x-w/2+(k+.5)*w/9,1.35,A,w/9*.97,1.4,{dark:q.in(.42,.6)});
    if(kind===1&&!gate||kind===3){ // Boards, and shelves of tags on the inside.
      for(let k=0;k<11;k++)plank(body,q,x-w/2+(k+.5)*w/11,W-1.7,A+.04,w/11*.98,W-3.2,{dark:q.in(.42,.66)});
      for(let r=0;r<9;r++){const y=2.5+r*.94;beam(body,q,V(x-w/2,y+.02,A-.22),V(x+w/2,y+.02,A-.22),.14,.07,{dark:.5,step:3});row(body,q,[x-w/2+.1,A-.30],[x+w/2-.1,A-.30],y-.05,{keep:.8,size:[.20,.52]});}
    }else{const leaf=3,ww=w/leaf;for(let k=0;k<leaf;k++)light(body,win,q,x-w/2+(k+.5)*ww,1.75,W-1.75,A,ww-.14);}}
  if(gate){for(const s of [-1,1]){pole(reds,q,[V(s*gw,-.4,A),V(s*gw,W,A)],.62,.55,{sides:12,step:3,dark:.8});
      // The leaves stand open. One has come off its pin.
      for(let k=0;k<6;k++)beam(body,q,V(s*(gw-.1),0+.1,A-.6-k*.70),V(s*(gw-.1+(s>0?k*.05:0)),gh-.3,A-.6-k*.70),.68,.16,{up:[0,0,1],dark:q.in(.5,.66),step:3});for(const y of [1.2,4.2,7.2])beam(body,q,V(s*(gw-.22),y,A-.3),V(s*(gw-.22),y,A-4.5),.12,.34,{dark:.4});}
    beam(reds,q,V(-gw-.4,gh,A),V(gw+.4,gh,A),.7,.8,{dark:.7});beam(body,q,V(-gw,.05,A),V(gw,.05,A),.5,.22,{dark:.55});for(let k=0;k<14;k++)plank(body,q,-gw+(k+.5)*gw/7,W-1.6,A,gw/7*.97,W-1.6-gh-.3,{dark:q.in(.42,.66)});
    row(body,q,[-gw+.4,A+.5],[gw-.4,A+.5],gh-.5,{gap:.36,size:[.22,.7]});row(body,q,[-gw+.4,A+.52],[gw-.4,A+.52],gh-1.4,{gap:.36,keep:.6,size:[.22,.7]});}
  if(gallery||open){
    for(let i=0;i<108;i++){const x=-A+(i+.5)*A/54,z0=Math.max(I-.12,Math.abs(x));if(A-z0<.3)continue;beam(body,q,V(x,-.06,z0),V(x+q.in(-.02,.02),-.06,A+.2),A/54*.96,.12,{kind:i%4===1?'grey':'brown',dark:q.in(.46,.80),step:2.4,warp:.003});}
    for(let i=0;i<=n;i++){const x=-A+i*B,z0=Math.max(I,Math.abs(x));if(A-z0<1)continue;beam(body,q,V(x,-.45,z0-.3),V(x,-.45,A),.42,.60,{dark:.5,step:4});pole(reds,q,[V(x,-4.2,A-.4),V(x,-.7,Math.max(z0,A-5.6))],.24,.20,{sides:7,dark:.7,step:4});}
    beam(reds,q,V(-I,-.42,I),V(0,-.42,I),.46,.72,{dark:.74,step:4});beam(reds,q,V(0,-.42,I),V(I,-.42,I),.46,.72,{dark:.74,step:4});for(const z of [24,27])for(const s of [-1,1])beam(body,q,V(0,-.30,z),V(s*z,-.30,z),.26,.34,{dark:.48,step:4});
    const rail=(z,L,gaps)=>{let a=-L;for(const [u,v] of [...gaps,[L,L]]){if(u-a>.6){const k=Math.max(1,Math.round((u-a)/1.5));for(let i=0;i<=k;i++){const t=lerp(a,u,i/k);beam(reds,q,V(t,-.2,z),V(t,i%2?1.04:1.30,z),.17,.17,{up:[0,0,1],dark:.7});}for(const [y,h] of [[.34,.10],[.68,.10],[1.0,.14]])beam(reds,q,V(a,y,z),V(u,y,z),.12,h,{dark:.7,step:3});}a=v;}};
    rail(I+.06,I,side.gaps);if(open)rail(A-.1,A,[]);
    // Names over the edge, where whoever looks up from below can read the end of one.
    for(const [a,b] of [[-I,I]])for(const y of [-.86,-1.52])row(body,q,[a+.4,I-.12],[b-.4,I-.12],y,{gap:.42,keep:.72,size:[.24,.56]});
  }
  body.add(pigment(reds,red,.42)).add(tile);return {body,...(open?{}:{window:win})};};
// The last roof, and what the mast stands on.
const capOf=()=>{const m=new Model(),q=rng(4210),R=28,Y=16.7,T=25;for(let s=0;s<4;s++){const turn=p=>{let [x,y,z]=p;for(let i=0;i<s;i++)[x,z]=[z,-x];return V(x,y,z);},at=(x,t)=>V(x,lerp(Y,T,t**1.25),lerp(R,1.6,t));
  sheet(m,(u,v)=>{const t=1-v,z=lerp(R,1.6,t);return turn(at((u*2-1)*z,t));},{nu:18,nv:7,name:'A2_tile',tint:(u,v)=>slate([u*50+s*9,v*20,1],.6),scale:[30,18]});
  for(let i=0;i<54;i++){const x=-R+(i+.5)*2*R/54,t1=Math.min(.98,(R-Math.abs(x))/(R-1.6));if(t1<.06)continue;pole(m,q,range(5,k=>turn(add(at(x,t1*k/4),V(0,.07,0)))),.18,.18,{name:'A2_tile',sides:5,step:9,knots:0,dark:.62});}
  pole(m,q,range(6,k=>turn(add(at(lerp(R,1.6,k/5),k/5),V(0,.25,0)))),.45,.35,{name:'A2_tile',sides:6,step:9,knots:0,dark:.55});}
  block(m,q,V(0,T+.5,0),[2,.8,2],{dark:granite*.8,bevel:.12});return {body:m};};
// 심주. Not one tree but many, scarfed and bound; the iron that bound them has been drawn, and rope put in its place.
const postOf=()=>{const m=new Model(),q=rng(4220),{r:R,H}=post;
  for(let i=0;i<10;i++){const a=i/10*TAU,c=R*.72;pole(m,q,range(6,k=>V(Math.cos(a)*c+q.in(-.04,.04),-.1+k*(H+.2)/5,Math.sin(a)*c+q.in(-.04,.04))),.80,.80,{sides:9,step:1.6,dark:q.in(.46,.66),knots:.08});}
  for(const y of [1.6,7.2,12.8])for(let k=0;k<7;k++)rope(m,q,range(33,i=>{const a=i/32*TAU;return V(Math.cos(a)*(R*1.06),y+k*.13+.04*Math.sin(a*3),Math.sin(a)*(R*1.06));}),.075,{strands:2,sides:4,step:.3});
  for(const y of [4.4,10,15.4])hoop(m,q,V(0,y,0),V(0,1,0),R*1.0,.16,.55,{sides:24,dark:.35});
  for(let ring=0;ring<12;ring++){const y=2.9+ring*1.08+q.in(-.1,.1);if([7.2,12.8].some(b=>Math.abs(y-b-.3)<.7))continue;for(let i=0;i<34;i++){if(q()<.24)continue;const a=(i+q.in(-.2,.2))/34*TAU,c=Math.cos(a),s=Math.sin(a),l=q.in(.42,.66),e=R*1.10;beam(m,q,V(c*e,y,s*e),V(c*e,y-l,s*e),.24*q.in(.8,1.1),.035,{up:[c,0,s],kind:q()<.5?'grey':'brown',dark:q.in(.8,1.6),step:3,warp:0,bevel:0});}}
  return {body:m};};
// Half a storey of stair, hung from the floor above.
const stairOf=()=>{const m=new Model(),q=rng(4230),{half:W,run:L,rise:H}=stair,at=t=>V(0,H*t,lerp(-L/2,L/2,t)),n=40;
  for(let i=0;i<n;i++){const p=at((i+.5)/n);beam(m,q,add(p,V(-W,-.04,0)),add(p,V(W,-.04,0)),L/n*1.05,.09,{up:unit(V(0,L,-H*.55)),kind:i%5===2?'grey':'brown',dark:q.in(.5,.85),step:2,warp:.004});}
  for(const s of [-1,1]){beam(m,q,add(at(-.005),V(s*(W+.02),-.24,0)),add(at(1.005),V(s*(W+.02),-.24,0)),.20,.62,{dark:.52,step:3});const k=11;for(let i=0;i<=k;i++){const p=at(i/k);beam(m,q,add(p,V(s*W,-.1,0)),add(p,V(s*W,1.10,0)),.12,.12,{up:[0,0,1],dark:.5});}for(const y of [.55,1.08])pole(m,q,[add(at(0),V(s*W,y,0)),add(at(1),V(s*W,y,0))],.07,.07,{sides:6,dark:.56,step:3});
    for(const t of [.3,.75])rope(m,q,[add(at(t),V(s*(W+.12),-.3,0)),add(at(t),V(s*(W+.12),5,0)),add(at(t),V(s*(W+.12),lerp(17,8.6,t),0))],.05,{strands:2,sides:4,step:.6});}
  return {body:m};};
const landingOf=()=>{const m=new Model(),q=rng(4231),W=landing.half;for(let i=0;i<10;i++){const z=-W+(i+.5)*W/5;beam(m,q,V(-W,-.05,z),V(W,-.05,z),W/5*.95,.11,{kind:i%3?'brown':'grey',dark:q.in(.5,.85),step:2});}
  for(const x of [-W+.2,0,W-.2])beam(m,q,V(x,-.28,-W),V(x,-.28,W),.24,.34,{dark:.48,step:2});for(const x of [-W+.1,W-.1])for(const z of [-W+.1,W-.1])rope(m,q,[V(x,-.3,z),V(x,4,z),V(x,8.6,z)],.05,{strands:2,sides:4,step:.6});return {body:m};};
const boardsOf=()=>{const m=new Model(),q=rng(4232),W=boards.half;for(let i=0;i<20;i++){const x=-W+(i+.5)*W/10;beam(m,q,V(x,-.06,-W),V(x,-.06,W),W/10*.96,.12,{kind:i%4===1?'grey':'brown',dark:q.in(.46,.8),step:2.4,warp:.003});}
  for(const z of [-W+.3,-1.7,1.7,W-.3])beam(m,q,V(-W,-.38,z),V(W,-.38,z),.36,.5,{dark:.48,step:4});for(const x of [-W+.2,W-.2])beam(m,q,V(x,-.36,-W),V(x,-.36,W),.3,.54,{dark:.5,step:4});return {body:m};};
// 부도: a keeper or a drowned man nobody could name. Eight-sided, no two of a height.
const stupaOf=(seed,{h=1,fallen=false}={})=>()=>{const m=new Model(),q=rng(seed),stone=(y,r0,r1,hh)=>lathe(m,'A2_stone',V(0,y,0),[[0,0],[r0,0],[r0*1.02,hh*.15],[lerp(r0,r1,.5)*1.04,hh*.5],[r1*1.02,hh*.86],[r1*.9,hh],[0,hh]],{sides:16,wobble:.02,seed,tint:p=>{const g=granite*(.52+.3*noise(p[0]*3,p[1]*3,p[2]*3+seed));return [g,g*1.0,g*.93];}});
  block(m,q,V(0,.16,0),[.86,.22,.86],{bevel:.1,chips:4,dark:granite*.6,moss:.4,n:[3,1,3]});stone(.36,.66,.52,.34*h);stone(.36+.34*h,.44,.62,.28);stone(.62+.34*h,.56,.40,1.05*h);
  const y=.64+1.37*h;if(!fallen){block(m,q,V(0,y+.16,0),[.84,.17,.84],{bevel:.35,chips:4,dark:granite*.6,moss:.5,n:[3,1,3],yaw:.1});stone(y+.3,.30,.18,.26);stone(y+.54,.20,.05,.34);}else block(m,q,V(1.05,.2,.5),[.84,.17,.84],{bevel:.35,chips:4,dark:granite*.55,moss:.6,n:[3,1,3],roll:.35,yaw:.8});return {body:m};};
const lampOf=()=>{const m=new Model(),q=rng(4244),o={bevel:.12,chips:4,dark:granite*.62,moss:.35};block(m,q,V(0,.18,0),[.80,.24,.80],{...o,n:[3,1,3]});block(m,q,V(0,.52,0),[.55,.16,.55],o);lathe(m,'A2_stone',V(0,.66,0),[[0,0],[.27,0],[.21,.4],[.24,.8],[.20,1.2],[.29,1.6],[0,1.6]],{sides:8,tint:()=>[granite*.66,granite*.66,granite*.6]});block(m,q,V(0,2.36,0),[.56,.14,.56],o);
  for(const [x,z] of [[1,1],[-1,1],[1,-1],[-1,-1]])block(m,q,V(x*.32,2.82,z*.32),[.10,.36,.10],o);block(m,q,V(0,3.30,0),[.80,.16,.80],{...o,bevel:.35,n:[3,1,3]});block(m,q,V(0,3.55,0),[.22,.16,.22],o);block(m,q,V(0,3.8,0),[.12,.14,.12],o);return {body:m};};

// What the ones who waited had: a mat, a quilt, a pillow of wood, a chest; and paper to undress behind.
const dye=(c,s)=>(u,v)=>{const g=.62+.55*fbm(u*4+s,v*4,s,3);return c.map(x=>x*g);};
const bedOf=(seed,{made=false,tint=[.34,.38,.46]}={})=>()=>{const m=new Model(),q=rng(seed);
  sheet(m,(u,v)=>V(lerp(-.62,.62,u),.03+.01*Math.sin(v*40),lerp(-1.05,1.05,v)),{nu:3,nv:14,tint:dye([.62,.52,.34],seed),scale:[1,2]});
  if(made)for(let k=0;k<3;k++)sheet(m,(u,v)=>{const a=u*TAU;return V(Math.cos(a)*(.44-k*.02)+.02*k,.12+k*.17+Math.sin(a)*.085,lerp(-.36,.36,v)-.45);},{nu:14,nv:4,tint:dye(k%2?tint:[.55,.5,.44],seed+k),scale:[1,1]});
  else sheet(m,(u,v)=>{const x=lerp(-.70,.74,u),z=lerp(-.35,1.12,v)+.10*Math.sin(u*5+seed),h=.10+.10*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)**.6+.045*Math.sin(u*9+v*4+seed)*Math.sin(v*11);return V(x,Math.max(.05,h),z);},{nu:12,nv:12,tint:dye(tint,seed),scale:[1.4,1.4]});
  pole(m,q,[V(-.26,.13,-.80),V(.26,.13,-.80)],.10,.10,{sides:8,step:.3,dark:.8});block(m,q,V(1.02,.23,-.68),[.30,.22,.22],{bevel:.03,dark:.4,n:[2,1,1]});beam(m,q,V(.72,.47,-.68),V(1.32,.47,-.68),.48,.04,{dark:.5});
  for(const s of [-1,1])block(m,q,V(.86+s*.09,.05,.72),[.05,.04,.13],{bevel:.02,dark:.55});return {body:m};};
const screenOf=()=>{const m=new Model(),win=new Model(),q=rng(4254);let x=-1.7,z=0;for(let i=0;i<4;i++){const s=i%2?-1:1,x1=x+.86,z1=z+s*.32;for(const [a,b] of [[x,z],[x1,z1]])beam(m,q,V(a,0,b),V(a,1.85,b),.05,.05,{up:[0,0,1],dark:.5,step:3});for(const y of [.05,.55,1.82])beam(m,q,V(x,y,z),V(x1,y,z1),.045,.06,{dark:.5,step:3});
    const n=unit(V(-(z1-z),0,x1-x)),id=[[x,.55,z],[x1,.55,z1],[x1,1.82,z1],[x,1.82,z]].map(([a,b,c],k)=>win.vertex('A2_paper',V(a,b,c),n,[k===1||k===2?1:0,k>1?0:1],[1,1,1]));win.face('A2_paper',id[0],id[1],id[2],id[3]);for(let k=0;k<5;k++){const t=(k+.5)/5;beam(m,q,V(lerp(x,x1,t),.52,lerp(z,z1,t)),V(lerp(x,x1,t),.07,lerp(z,z1,t)),.16,.02,{up:n,dark:q.in(.5,.7),step:3});}x=x1;z=z1;}return {body:m,window:win};};
// A wall of names, tall as two men, to walk between.
const wallOfNames=(seed,keep)=>()=>{const m=new Model(),q=rng(seed),W=2.7,H=4.1;for(const x of [-W,0,W]){beam(m,q,V(x,0,0),V(x,H,0),.17,.17,{up:[0,0,1],dark:.5,step:2});beam(m,q,V(x,.09,-.62),V(x,.09,.62),.17,.17,{dark:.46});beam(m,q,V(x,.16,.5),V(x,1.1,.05),.09,.09,{dark:.46});}
  beam(m,q,V(-W-.3,H,0),V(W+.3,H,0),.26,.2,{dark:.5,step:3});for(let k=0;k<6;k++){const y=.95+k*.60;beam(m,q,V(-W,y,0),V(W,y,0),.07,.08,{dark:.5,step:3});for(const s of [-1,1])row(m,q,[-W+.12,s*.07],[W-.12,s*.07],y-.02,{gap:.235,keep,size:[.15,.42]});}
  for(let i=0;i<5;i++)beam(m,q,V(q.in(-W,W),.03,q.in(.2,.9)),V(q.in(-W,W),.03,q.in(.2,.9)),.15,.03,{dark:.9,step:3});return {body:m};};
// A boat whose people did not come back, slung in the hollow where they can find it.
const slung=()=>{const m=new Model(),q=rng(4258),L=3.4,W=1.1,at=(t,s,side)=>V(side*W*lerp(.5,1,s)*(1-.55*Math.abs(t)**2.4),.72*s+.30*t*t*(t>0?1.4:.8),t*L);
  for(const side of [-1,1])for(let k=0;k<4;k++)for(let i=0;i<8;i++){if(q()<.05)continue;beam(m,q,at(-1+i/4,(k+.5)/4,side),at(-1+(i+1)/4,(k+.5)/4,side),.06,.25,{up:[0,1,0],kind:(k+i)%3?'brown':'grey',dark:q.in(.5,.8),step:2,warp:.002});}
  for(let i=0;i<8;i++)beam(m,q,at(-1+i/4,0,0),at(-1+(i+1)/4,0,0),1.05*(1-.5*Math.abs(-.9+i/4)**2),.07,{dark:.55,step:2});for(const t of [-.7,-.1,.5]){const p=at(t,.8,1);beam(m,q,V(-p[0]-.1,p[1],p[2]),V(p[0]+.1,p[1],p[2]),.16,.1,{dark:.6});}
  for(const t of [-.72,.62])for(const s of [-1,1]){const p=at(t,.95,s);rope(m,q,[p,V(p[0]*.6,4,p[2]),V(0,9.5,p[2]*.9)],.05,{strands:2,sides:4,step:.7});}
  for(let i=0;i<9;i++){const t=-.85+i*.2,p=at(t,.92,i%2?1:-1);beam(m,q,p,V(p[0],p[1]-q.in(.7,1.1),p[2]),.17,.03,{up:[1,0,0],dark:q.in(.9,1.5),step:3});}return {body:m};};

const big={rays:8,reach:3,first:[.62,.02],ratios:[.36,.09],errors:[.02,.12]},mid={rays:12,reach:1.4,ratios:[.34,.10],errors:[.06,.18]};
export default {
  'pg-side':{make:sideOf(4201,{gallery:true}),bake:big},'pg-wall':{make:sideOf(4202),bake:big},'pg-gate':{make:sideOf(4203,{gate:true}),bake:big},'pg-open':{make:sideOf(4204,{open:true}),bake:big},'pg-cap':{make:capOf,bake:big},
  'pg-post':{make:postOf,bake:{...big,first:[.7,.008]}},'pg-stair':{make:stairOf,bake:mid},'pg-landing':{make:landingOf,bake:mid},'pg-boards':{make:boardsOf,bake:mid},
  'wait-bed-a':{make:bedOf(4250),bake:mid},'wait-bed-b':{make:bedOf(4251,{tint:[.50,.30,.24]}),bake:mid},'wait-bed-c':{make:bedOf(4252,{made:true}),bake:mid},'wait-screen':{make:screenOf,bake:mid},'names-wall':{make:wallOfNames(4255,.9),bake:mid},'names-wall-b':{make:wallOfNames(4256,.45),bake:mid},'slung-boat':{make:slung,bake:mid},
  'stupa-a':{make:stupaOf(4240),bake:mid},'stupa-b':{make:stupaOf(4241,{h:.66}),bake:mid},'stupa-c':{make:stupaOf(4242,{h:.86,fallen:true}),bake:mid},'court-lamp':{make:lampOf,bake:mid},
};
