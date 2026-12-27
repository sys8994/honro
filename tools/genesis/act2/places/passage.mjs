// 11장 · the valley behind the outer gate: spirit knots and the gate itself.
import {add,beam,block,boulder,coil,cord,curve,door,dryWall,fbm,hoop,iron,lerp,len,mix,Model,moss,mul,noise,pole,range,Rays,reduce,MeshoptSimplifier,rng,rope,sheet,shingles,smooth,sub,TAU,turner,unit} from './lib.mjs';

// Where a line laid round a thing touches it: rays from outside, hollows spanned.
export function girdle(model,[cx,cy,cz],{y=()=>0,off=.02,n=28,reach=2,from=0,to=TAU}={}){
  const world=new Rays([model]),pts=range(n+1,i=>{const a=lerp(from,to,i/n),d=[Math.cos(a),0,Math.sin(a)],o=[cx+d[0]*reach,cy+y(a),cz+d[2]*reach],h=world.hit(o,mul(d,-1),reach);return [a,h>=reach?.05:reach-h,cy+y(a)];});
  const span=pts.map(([a,r,h],i)=>{let best=r;for(let j=1;j<6;j++){const p=pts[i-j],q=pts[i+j];if(!p||!q)continue;const k=(p[1]*q[1]*Math.sin(q[0]-p[0]))/(p[1]*Math.sin(a-p[0])+q[1]*Math.sin(q[0]-a)||1);if(Number.isFinite(k))best=Math.max(best,k*.995);}return [cx+Math.cos(a)*(best+off),h,cz+Math.sin(a)*(best+off)];});
  return span;
}
const white=[1,.985,.93],red=[.62,.045,.03];
// Rope with the one red thread that runs along it.
function bound(m,q,points,r,o={}){
  const path=rope(m,q,points,r,{mat:'cloth',tint:white,step:.05,strands:2,...o});
  const n=path.length;let along=0;const thread=path.map((p,i)=>{if(i)along+=len(sub(p,path[i-1]));const d=unit(sub(path[Math.min(n-1,i+1)],path[Math.max(0,i-1)])),x=unit([d[2]+1e-4,0,-d[0]]),y=[d[1]*x[2]-d[2]*x[1],d[2]*x[0]-d[0]*x[2],d[0]*x[1]-d[1]*x[0]],a=along*6.5;return add(add(p,x,Math.cos(a)*r*1.06),y,Math.sin(a)*r*1.06);});
  cord(m,q,thread,r*.24,{mat:'cloth',tint:red,step:.05,sides:4});
  return path;
}
function footing(body,q){
  // Stake: a split pole sharpened long ago, driven in and leaning away from the pull.
  const foot=[-.60,-.12,.02],head=[-.80,1.42,-.06],mid=[-.665,.62,.0];
  pole(body,q,[foot,mid,head],.070,.052,{kind:'grey',sides:9,knots:.16,step:.16,dark:.95});
  pole(body,q,[add(head,[.004,-.03,0]),add(head,[-.022,.10,-.012])],.052,.012,{kind:'grey',sides:9,dark:1.02,step:.05});
  // Earth and wedging stones at its foot.
  for(const [x,z,s] of [[-.74,.10,.13],[-.50,.12,.10],[-.55,-.14,.12],[-.72,-.13,.09]])boulder(body,q()*900|0,[x,.03,z],[s,s*.62,s*.85],{moss:.35,dark:.9,level:1});
  // The stone the other end is tied to.
  const stone=new Model();boulder(stone,226,[.57,.36,0],[.29,.50,.25],{yaw:.35,roll:-.08,moss:.40,dark:1.05,level:3,planes:11,round:.05,rough:.06,flat:.2,taper:.24});body.add(stone);
  boulder(body,37,[.86,.05,.20],[.19,.13,.15],{moss:.5,dark:.9});boulder(body,91,[.30,.03,.28],[.12,.08,.10],{moss:.4});
  return stone;
}
const stakeAt=y=>{const t=(y+.12)/1.54;return [lerp(-.60,-.80,t)-.01*Math.sin(t*3),y,lerp(.02,-.06,t)];};
function lashes(m,q,y,turns=3.2,r=.026){
  const a=stakeAt(y-.075),b=stakeAt(y+.075);bound(m,q,coil(a,b,.062+r,turns,12),r);
}
export function knot(){
  const body=new Model(),line=new Model(),q=rng(1101),stone=footing(body,q);
  const r=.033;lashes(line,q,1.12,3.2,r);
  const around=[girdle(stone,[.56,.50,0],{y:a=>.02*Math.sin(a),off:r}),girdle(stone,[.56,.565,0],{y:a=>.025*Math.sin(a+2),off:r})];
  for(const g of around)bound(line,q,g,r);
  // The line sags from stake to stone; three loops are drawn out of it and tied
  // off, as in the rite that unties grief knot by knot.
  const tie=add(stakeAt(1.10),[.085,-.01,.02]),hold=[.30,.545,.03],on=t=>{const p=mix(tie,hold,t);p[1]-=.075*Math.sin(t*Math.PI);p[2]+=.03*Math.sin(t*Math.PI);return p;};
  bound(line,q,range(9,i=>on(i/8)),r);
  for(const [t,l,w,yaw] of [[.20,.27,.070,.5],[.50,.44,.105,-.12],[.80,.24,.066,-.55]]){
    const c=on(t),turn=turner(yaw),P=(x,y,z)=>add(c,turn([x,y,z]));
    bound(line,q,[P(.012,-.02,.03),P(.03,-.09,.035),P(w,-l*.52,.04),P(w*.82,-l*.86,.045),P(0,-l,.05),P(-w*.82,-l*.86,.045),P(-w,-l*.52,.04),P(-.03,-.09,.035),P(-.012,-.02,.03)],r*.92);
    bound(line,q,coil(P(0,.045,.0),P(.0,-.085,.032),r*1.55,2.6,10),r*.86);
  }
  // Two ends hang from the middle knot, their lay come undone.
  for(const [s,l] of [[-1,.60],[1,.50]]){
    const c=on(.5),tail=[add(c,[s*.03,-.02,.05]),add(c,[s*.075,-.14,.085]),add(c,[s*.15,-l*.65,.07]),add(c,[s*.17,-l,.085])];
    bound(line,q,tail,r*.82);
    for(let k=0;k<7;k++){const a=k/7*TAU,e=tail[3];cord(line,q,[add(e,[Math.cos(a)*.012,.01,Math.sin(a)*.012]),add(e,[Math.cos(a)*.028,-.05,Math.sin(a)*.028]),add(e,[Math.cos(a)*.034+.01,-.11-.02*q(),Math.sin(a)*.034])],.0075,{mat:'cloth',tint:white,sides:4});}
  }
  const heart=on(.5);
  // The red thread alone runs on past the knot.
  cord(line,q,[add(heart,[0,-.03,.07]),add(heart,[.02,-.22,.10]),add(heart,[-.015,-.46,.085]),add(heart,[.03,-.66,.10])],.0085,{mat:'cloth',tint:red,sides:5});
  return {body,rope:line};
}
export function knotLoose(){
  const body=new Model(),line=new Model(),q=rng(1102);footing(body,q);
  // Untied, drawn in and laid down in rings at the foot of the stone.
  const c=[.02,0,.30],turns=5.3,pts=range(Math.round(turns*18),i=>{const a=i/18*TAU,k=i/18,R=.235-.012*k+.022*Math.sin(a*2.3+k);return add(c,[Math.cos(a)*R*1.12,.030+.036*k+.012*Math.sin(a*1.7),Math.sin(a)*R*.9]);});
  bound(line,q,[...pts,add(c,[.13,.21,.07]),add(c,[.02,.225,-.04]),add(c,[-.13,.175,.05]),add(c,[-.30,.06,.17]),add(c,[-.44,.028,.13])],.027);
  bound(line,q,[add(c,[-.05,.05,-.20]),add(c,[.03,.21,-.10]),add(c,[.045,.245,.03]),add(c,[.03,.17,.18]),add(c,[.0,.035,.29])],.026);
  cord(line,q,[add(c,[-.43,.04,.13]),add(c,[-.52,.012,.20]),add(c,[-.60,.012,.14]),add(c,[-.71,.012,.19])],.0085,{mat:'cloth',tint:red,sides:5});
  return {body,rope:line};
}

export function outerGate(){
  const body=new Model(),roof=new Model(),q=rng(1190),stones=new Model();
  // Wing walls of piled stone: one still whole, one fallen into its own rubble.
  dryWall(stones,q,[-3.05,0,0],[-1.42,0,0],{height:2.35,thick:.86,size:[.20,.58],top:t=>2.35-.65*smooth(1-t,.45,1),moss:.5,dark:.92});
  dryWall(stones,q,[1.42,0,0],[3.05,0,0],{height:2.1,thick:.86,size:[.20,.58],top:t=>lerp(2.0,.40,smooth(t,.18,.85))+.18*(noise(t*7,3,1)-.5),moss:.5,dark:.92});
  for(let i=0;i<17;i++){const x=q.in(1.7,3.3),z=q.sign()*q.in(.42,1.05),s=q.in(.10,.27);boulder(stones,300+i,[x,s*.42,z],[s*1.2,s*.66,s],{moss:.5,dark:q.in(.8,1.05),flat:.4,pitch:q.in(-.3,.3)});}
  for(const x of [-1.16,1.16])block(stones,q,[x,.13,0],[.30,.20,.32],{moss:.4,bevel:.2,chips:4});
  body.add(stones);
  // The post still standing, and the other that gave way above the shoulder.
  pole(body,q,[[-1.16,.28,0],[-1.15,1.7,0],[-1.12,3.08,0]],.185,.165,{kind:'grey',sides:12,step:.3,knots:.12,dark:.92});
  pole(body,q,[[1.16,.28,0],[1.18,1.0,.01],[1.20,1.66,.02]],.180,.172,{kind:'grey',sides:12,step:.3,knots:.12,dark:.90});
  for(let i=0;i<9;i++){const a=i/9*TAU,k=q.in(.05,.14);pole(body,q,[[1.20+Math.cos(a)*k,1.62,.02+Math.sin(a)*k],[1.21+Math.cos(a)*k*1.1,1.72+q.in(.05,.36),.02+Math.sin(a)*k*1.1]],q.in(.028,.05),.004,{kind:'brown',sides:5,dark:1.15});}
  // Main lintel, dropped at the broken side and hanging on the wall head.
  const L=[-1.62,3.12,0],R=[1.86,2.13,.05];beam(body,q,L,R,.27,.30,{kind:'grey',dark:.90,step:.35,hewn:.06,bevel:.16});
  beam(body,q,[-1.46,2.42,.02],[1.05,1.72,.04],.16,.19,{kind:'grey',dark:.84,step:.35,hewn:.05});
  for(const x of [-.78,-.26,.27,.72])pole(body,q,[[x,2.42-.28*(x+1.46),.02],[x,3.10-.285*(x+1.62),0]],.035,.035,{kind:'grey',dark:.85,sides:6});
  // Struts and cross heads.
  beam(body,q,[-1.10,3.32,-.92],[-1.10,3.32,.92],.17,.19,{kind:'grey',dark:.86});beam(body,q,[1.32,2.42,-.78],[1.32,2.46,.94],.17,.19,{kind:'grey',dark:.86});
  // Ridge and rafters: the right end of the roof has slid down.
  const ridge=[[-1.95,4.02,0],[1.9,2.92,0]];beam(body,q,...ridge,.15,.17,{kind:'grey',dark:.8,step:.4});for(const [x,h] of [[-1.1,3.98],[1.28,3.12]])pole(body,q,[[x,h-.62,0],[x,h,0]],.07,.06,{kind:'grey',dark:.8,sides:7});
  for(const s of [-1,1])for(let i=0;i<9;i++){const t=(i+.2)/8.6,x=lerp(-1.85,1.8,t),h=lerp(4.02,2.92,t);if(s>0&&i>6)continue;pole(body,q,[[x,h+.04,0],[x+q.in(-.03,.03),h-.60,s*(1.02+q.in(-.05,.05))]],.045,.038,{kind:'grey',dark:.74,sides:6});}
  const slope=(s,x0,x1)=>{const h=x=>lerp(4.02,2.92,(x+1.95)/3.85),o=[s>0?x0:x1,h(s>0?x0:x1)-.60,s*1.10],e=[s>0?x1:x0,h(s>0?x1:x0)-.60,s*1.10],x=unit(sub(e,o)),top=[o[0],o[1]+.64,0],S=unit(sub(top,o));shingles(roof,q,{o,x,s:S,width:x1-x0,run:len(sub(top,o))+.04,row:.44,over:.30,size:[.17,.30],thick:.030,name:'board',moss:.75,dark:.95,ragged:.08,sag:.05});};
  slope(-1,-2.05,1.95);slope(1,-2.05,.86);
  for(const [x,z] of [[-1.3,-.7],[-.3,-.45],[.6,-.75],[-1.5,.6],[-.5,.5],[.35,.72]]){const h=lerp(4.02,2.92,(x+1.95)/3.85)-Math.abs(z)*.57+.16;boulder(roof,Math.round(x*70+500),[x,h,z],[.13,.075,.11],{moss:.6,dark:.95,level:1});}
  for(const s of [-1,1])beam(roof,q,[-2.05,4.14,s*.10],[1.95,3.02,s*.10],.24,.04,{up:unit([.1,1,s*.55]),kind:'grey',dark:.85,moss:.6,step:.4});
  // Seen from behind: ledges, the bar's iron staples, one leaf open and sagging.
  const leaf=(hinge,yaw,dir,tilt,w=1.02,h=2.08)=>{const r=turner(yaw,0,tilt),P=(x,y,z=0)=>add([hinge,.16,.05],r([dir*x,y,z])),n=r([0,0,1]);
    for(let i=0;i<5;i++)beam(body,q,P((i+.5)/5*w,.0),P((i+.5)/5*w,h-(i===3?.22:0)-.03*q()),w/5*.97,.048,{up:n,kind:i%2?'grey':'brown',dark:q.in(.72,.92),step:.5,moss:.2});
    for(const y of [.32,1.72])beam(body,q,P(.02,y,.05),P(w-.03,y,.05),.13,.055,{up:n,kind:'grey',dark:.76});beam(body,q,P(.08,.42,.05),P(w-.08,1.62,.05),.11,.05,{up:n,kind:'grey',dark:.74});
    for(const y of [.32,1.72])iron(body,q,[P(-.06,y+.06,-.035),P(.34,y+.06,-.035)],.05,.012,{up:n});
    hoop(body,q,P(w*.80,1.05,.085),r([1,0,0]),.065,.03,.012,{sides:8,arc:[-1.6,1.6]});};
  leaf(-1.00,-.80,1,-.05);
  // Its fellow lies where it was pushed, half over the sill.
  {const r=turner(.42,-1.42,.05),P=(x,y,z=0)=>add([.12,.16,.62],r([x,y,z])),n=r([0,0,1]);for(let i=0;i<5;i++)beam(body,q,P((i+.5)*.20,.0),P((i+.5)*.20,2.0-(i===1?.7:0)-q()*.1),.195,.048,{up:n,kind:i%2?'grey':'brown',dark:q.in(.66,.86),moss:.5});for(const y of [.3,1.62])beam(body,q,P(.02,y,.05),P(.98,y,.05),.13,.055,{up:n,kind:'grey',dark:.7});}
  beam(body,q,[.72,.10,1.15],[2.55,.52,.74],.13,.13,{kind:'grey',dark:.80,step:.4,moss:.4});
  for(const x of [-1.02,1.02])beam(body,q,[x*1.02,.14,-.28],[x*1.02,.14,.28],.16,.10,{kind:'grey',dark:.7});beam(body,q,[-1.0,.12,-.02],[1.0,.12,-.02],.20,.13,{kind:'grey',dark:.72,moss:.4});
  return {body:reduceStone(body,.5),roof:reduceStone(roof,.62)};
}
export const reduceStone=(m,keep,error=.012)=>reduce(MeshoptSimplifier,m,keep,error);

export default {
  knot:{make:knot,bake:{reach:.5},},
  'knot-loose':{make:knotLoose,bake:{reach:.5}},
  'outer-gate':{make:outerGate,bake:{reach:1.3,rays:22,keep:.8}},
};
