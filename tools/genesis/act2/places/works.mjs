// 13·15·17장 · what lifts, holds and shuts: hung stones, the water gate, the yard.
// 19장 · what the living set down for the dead.
import {add,beam,bent,block,boulder,chain,clamp,coil,cord,cross,curve,door,dress,fbm,frame,hoop,iron,jar,lathe,lerp,len,lighten,mix,Model,mul,noise,pole,range,Rays,rng,rock,rope,round,sheet,smooth,stoneTint,sub,sweep,TAU,tone,turner,unit,woods} from './lib.mjs';
import {girdle} from './passage.mjs';

// A great round stone of its own, finer than a field stone.
export function mass(m,seed,at,half,{turn=[0,0,0],keep=1100,moss=.3,dark=1,warm=0,flat=0,planes=10,rough=.045,round:soft=.05,scale=.42}={}){
  const q=rng(seed*17+3),r=turner(...turn),shape=lighten(rock(seed,half,{level:4,planes,round:soft,rough,flat}),keep,.006);
  dress(m,'A2_stone',shape,{at:p=>add(at,r(p)),direct:r,scale,shift:[q()*3,q()*3],tint:stoneTint(q,{moss,dark,warm})});
}
const hemp=[.70,.73,.72];
// ------------------------------------------------------------- 균형추
export function counterweight(){
  const body=new Model(),line=new Model(),stone=new Model(),q=rng(1301);
  mass(stone,17,[0,.92,0],[.86,.88,.80],{turn:[.4,.1,.05],moss:.30,planes:12});body.add(stone);
  // Net: hoops round it, cords from the pole beneath up to the ring.
  const c=[0,.92,0],knots=[];
  for(const [h,r] of [[-.42,.020],[.08,.026],[.50,.020]])rope(body,q,girdle(stone,add(c,[0,h,0]),{y:a=>.03*Math.sin(a*2+h*9),off:.022,n:30}),r,{tint:hemp,step:.09,sides:4});
  const W=new Rays([stone]),ring=[.02,2.36,0];
  for(let k=0;k<8;k++){
    const a=k/8*TAU+.2,pts=[];
    for(let i=0;i<=9;i++){const e=lerp(-1.45,1.05,i/9),b=a+.10*Math.sin(i*1.4+k),d=[Math.cos(e)*Math.cos(b),Math.sin(e),Math.cos(e)*Math.sin(b)],far=add(c,d,2.2),hit=W.hit(far,mul(d,-1),2.2),r=hit>=2.2?.2:2.2-hit;pts.push(add(c,d,r+.028));}
    pts.push(add(mix(pts[9],ring,.55),[Math.cos(a)*.02,0,Math.sin(a)*.02]),add(ring,[Math.cos(a)*.045,-.02,Math.sin(a)*.045]));
    rope(body,q,pts,.021,{tint:hemp,step:.10,sides:4,strands:2});
    if(k%2)knots.push(pts[5]);
  }
  for(const p of knots){const s=.045;rope(body,q,coil(add(p,[0,-.05,0]),add(p,[0,.05,0]),.03,1.6,8),.018,{tint:hemp,strands:1,sides:5});}
  hoop(body,q,add(ring,[0,.05,0]),[1,0,.2],.085,.034,.034,{sides:16});
  rope(body,q,coil(add(ring,[0,-.13,0]),add(ring,[0,.0,0]),.062,3.5,9),.020,{tint:hemp,strands:2,sides:4});
  // The haul line: doubled through the ring, whipped, then away up.
  const top=6.4,up=add(ring,[0,.09,0]);
  rope(line,q,[add(up,[.05,.42,0]),add(up,[.052,.10,.01]),add(up,[0,-.02,.0]),add(up,[-.05,.10,0]),add(up,[-.02,.45,0]),add(up,[.0,1.3,0]),[0,top,0]],.034,{tint:hemp,step:.12});
  rope(line,q,coil(add(up,[.012,.30,0]),add(up,[.012,.47,0]),.060,4,9),.014,{tint:hemp,strands:1,sides:4});
  // A strip of black cord: whoever hung it sealed it as well.
  return {body:{model:body,at:[0,top,0]},rope:{model:line,at:[0,top,0]}};
}
// ------------------------------------------------------------- 매달린 바위
export function hungRock(){
  const body=new Model(),line=new Model(),stone=new Model(),q=rng(1710);
  mass(stone,29,[0,.86,0],[1.02,.84,.80],{turn:[1.1,.12,-.10],moss:.16,dark:.96,planes:14,rough:.055,flat:.2});body.add(stone);
  const W=new Rays([stone]),c=[0,.86,0],ring=[.03,2.32,.0],sling=(yaw,lean)=>{const x=[Math.cos(yaw),0,Math.sin(yaw)],pts=[];for(let i=0;i<=20;i++){const e=lerp(.80,-Math.PI-.80,i/20),d=unit(add(mul(x,Math.cos(e)),[lean*.2,Math.sin(e),lean*.2])),hit=W.hit(add(c,d,2.4),mul(d,-1),2.4);pts.push(add(c,d,(hit>=2.4?.2:2.4-hit)+.03));}return [add(ring,x,.05),...pts,add(ring,x,-.05)];};
  for(const [y,l] of [[.35,.3],[1.95,-.4]])chain(body,q,sling(y,l),{link:.15,wire:.019,wide:.048});
  hoop(body,q,add(ring,[0,.06,0]),[.3,0,1],.10,.040,.040,{sides:16});
  const top=6.4;chain(line,q,[add(ring,[0,.16,0]),[.02,4.1,.01],[0,top,0]],{link:.18,wire:.022,wide:.055});
  // The hook that never quite closed.
  iron(line,q,[add(ring,[0,.42,0]),add(ring,[.01,.20,.0]),add(ring,[.055,.075,.0]),add(ring,[.0,.005,.0]),add(ring,[-.07,.05,.0]),add(ring,[-.075,.13,0])],.045,.045,{ring:round(7),step:.04});
  return {body:{model:body,at:[0,top,0]},chain:{model:line,at:[0,top,0]}};
}
// --------------------------------------------------------------- 수문
const strap=(m,q,a,b,w,up)=>{iron(m,q,[a,b],w,.018,{up});const n=Math.max(2,Math.round(len(sub(b,a))/.32));for(let i=0;i<=n;i++){const p=add(mix(a,b,lerp(.04,.96,i/n)),up,.012);sweep(m,'A2_iron',[p,add(p,up,.012),add(p,up,.022)],{ring:round(6),size:t=>lerp(.026,.012,t),uv:(u,l)=>[u*.1,l],tint:()=>[.9,.86,.82],caps:{cell:[.5,.5,.02,.02]}});}};
export function sluiceGate(){
  const body=new Model(),gate=new Model(),lines=new Model(),q=rng(1510),X=1.72;
  // Cheeks of hewn stone, wet to the knee, with timber let into their grooves.
  for(const s of [-1,1]){
    let y=-.12;for(const [h,w,d] of [[.92,1.24,1.48],[.78,1.10,1.38],[.70,1.16,1.30],[.56,.98,1.20]]){block(body,q,[s*(X+w/2+.05),y+h/2,q.in(-.03,.03)],[w/2,h/2,d/2],{yaw:q.in(-.03,.03),bevel:.13,chips:5,rough:.03,moss:.55,dark:q.in(.86,1.04),damp:.95,scale:.5});y+=h*.985;}
    for(const z of [-.27,.27])beam(body,q,[s*(X-.02),-.1,z],[s*(X-.02),5.62,z],.26,.24,{up:[0,0,1],kind:'grey',dark:.80,step:.5,hewn:.03,moss:.12,bevel:.1});
    beam(body,q,[s*(X+.72),2.70,0],[s*(X+.04),4.72,0],.20,.20,{up:[0,0,1],kind:'grey',dark:.78});
    for(const h of [1.05,3.35,5.15]){for(const z of [-.40,.40])strap(body,q,[s*(X+.12),h,z],[s*(X-.16),h,z],.085,[0,0,Math.sign(z)]);}
  }
  beam(body,q,[-2.42,3.30,.47],[2.42,3.30,.47],.26,.17,{up:[0,0,1],kind:'grey',dark:.82,step:.5,hewn:.04});beam(body,q,[-2.42,3.30,-.47],[2.42,3.30,-.47],.26,.17,{up:[0,0,1],kind:'grey',dark:.82,step:.5,hewn:.04});
  beam(body,q,[-2.30,5.66,0],[2.30,5.66,0],.30,.80,{up:[0,0,1],kind:'grey',dark:.86,step:.5,hewn:.03});
  pole(body,q,[[-1.98,5.98,0],[1.98,5.98,0]],.17,.17,{kind:'grey',sides:12,dark:.78,step:.4});for(const x of [-1.95,1.95])for(const z of [-.17,.17])beam(body,q,[x,5.78,z],[x,6.14,z],.12,.12,{up:[0,0,1],kind:'grey',dark:.8});
  for(const x of [-.92,.92]){rope(lines,q,coil([x-.12,5.98,0],[x+.12,5.98,0],.195,4,12),.024,{strands:2,sides:4,tint:hemp});}
  for(const x of [-1.30,0,1.30])hoop(body,q,[x,5.98,0],[1,0,0],.180,.05,.012,{sides:14});
  // The leaf: heavy planks laid across, two stiles, straps, and the scour of years.
  const H=2.90,rows=8;for(let i=0;i<rows;i++){const y=(i+.5)*H/rows+.01;beam(gate,q,[-X+.02,y,q.in(-.008,.008)],[X-.02,y,q.in(-.008,.008)],H/rows*.99,.17,{up:[0,0,1],kind:i%3===1?'brown':'grey',dark:lerp(.50,.95,smooth(i/rows,.0,.62))*q.in(.92,1.08),step:.5,bevel:.11,moss:lerp(.7,.05,i/rows)});}
  for(const x of [-1.02,1.02])for(const s of [-1,1])beam(gate,q,[x,.05,s*.125],[x,H+.20,s*.125],.24,.09,{up:[0,0,s],kind:'grey',dark:.74,step:.5});
  for(const y of [.42,1.45,2.52])for(const s of [-1,1])strap(gate,q,[-X+.10,y,s*.178],[X-.10,y,s*.178],.095,[0,0,s]);
  for(const x of [-.92,.92]){iron(gate,q,[[x,H-.22,.19],[x,H+.12,.10],[x,H+.24,0],[x,H+.12,-.10],[x,H-.22,-.19]],.075,.022,{up:[1,0,0],step:.08});rope(lines,q,[[x,H+.20,0],[x,4.4,.0],[x,5.80,.0]],.030,{tint:hemp,step:.16});rope(lines,q,coil([x,H+.23,0],[x,H+.42,0],.05,3,9),.02,{strands:1,sides:5,tint:hemp});}
  return {body,gate,rope:lines};
}
// 바깥 손바퀴: axle along z; the wheel turns about its own node.
export function sluiceWheel(){
  const body=new Model(),w=new Model(),q=rng(1520),C=[0,1.18,.30];
  block(body,q,[0,.10,-.12],[.98,.20,.62],{bevel:.12,moss:.5,chips:5,damp:.15});block(body,q,[.06,.62,-.40],[.70,.36,.30],{bevel:.12,moss:.55,chips:5});
  for(const x of [-.36,.36]){beam(body,q,[x,.22,.02],[x*.92,1.72,-.02],.21,.23,{up:[0,0,1],kind:'grey',dark:.86,step:.4,hewn:.03,bevel:.12});beam(body,q,[x*1.7,.26,-.05],[x*1.04,1.12,-.02],.12,.12,{up:[0,0,1],kind:'grey',dark:.8});}
  beam(body,q,[-.52,1.55,-.02],[.52,1.55,-.02],.17,.22,{up:[0,0,1],kind:'grey',dark:.82});beam(body,q,[-.42,1.18,-.02],[.42,1.18,-.02],.22,.20,{up:[0,0,1],kind:'grey',dark:.78});
  hoop(body,q,[0,1.18,.10],[0,0,1],.13,.04,.03,{sides:16});iron(body,q,[[0,1.18,-.50],[0,1.18,.12]],.12,.12,{ring:round(8)});
  // Iron pawl over the ratchet, and a chain going down through the stone.
  iron(body,q,[[-.22,1.48,.10],[-.10,1.40,.14],[-.02,1.31,.14]],.05,.03,{up:[0,0,1],step:.06});chain(body,q,[[.0,1.05,-.22],[.02,.75,-.22],[.0,.24,-.16]],{link:.13,wire:.016,wide:.042});
  // Wheel: two crossed arms let into a heavy rim; pegs stand out of its face.
  const R=.68,P=(a,r,z=0)=>[Math.cos(a)*r+C[0],Math.sin(a)*r+C[1],C[2]+z];
  for(let k=0;k<4;k++){const a0=k/4*TAU+.32;bent(w,q,range(9,i=>P(a0+(i/8)*(TAU/4-.012),R)),[0,0,1],.115,.165,{kind:k%2?'grey':'brown',dark:q.in(.82,.95)});for(const z of [-1,1])iron(w,q,range(4,i=>P(a0-.13+i*.087,R,z*.064)),.085,.012,{up:[0,0,z]});}
  for(const [a,z] of [[.32+TAU/8,.012],[.32+TAU/8+Math.PI/2,-.012]])beam(w,q,P(a,-R,z),P(a,R,z),.125,.070,{up:[0,0,1],kind:'grey',dark:.92,step:.3,hewn:.02});
  for(let i=0;i<6;i++){const a=i/6*TAU+.66,gone=i===1,z0=.05;if(!gone){pole(w,q,[P(a,R,z0),P(a,R,.17),P(a,R+.004,.275)],.034,.029,{kind:'grey',dark:1.02,sides:9,step:.08});hoop(w,q,P(a,R,.066),[0,0,1],.040,.016,.008,{sides:10});}
    else{pole(w,q,[P(a,R,z0),P(a,R,.085)],.034,.034,{kind:'brown',dark:1.5,sides:9});for(let k=0;k<7;k++){const b=k/7*TAU;pole(w,q,[P(a+Math.cos(b)*.03,R+Math.sin(b)*.020,.080),P(a+Math.cos(b)*.03,R+Math.sin(b)*.021,.10+.05*q())],.011,.002,{kind:'brown',dark:1.7,sides:4});}}}
  pole(w,q,[P(0,0,-.12),P(0,0,.0),P(0,0,.12)],.135,.125,{kind:'grey',dark:.8,sides:12});for(const z of [-.095,.095])hoop(w,q,[C[0],C[1],C[2]+z],[0,0,1],.134,.04,.014,{sides:16});iron(w,q,[P(0,0,-.2),P(0,0,.17)],.07,.07);
  // Ratchet behind it.
  for(let i=0;i<10;i++){const a=i/10*TAU;iron(w,q,[P(a,.08,-.155),P(a+.14,.165,-.155)],.05,.025,{up:[0,0,1]});}
  return {body,wheel:{model:w,at:C}};
}
// 안쪽 손잡이: snapped off clean and lately. The wood inside is still yellow.
export function brokenHandle(){
  const m=new Model(),q=rng(1530),fresh=1.7;
  block(m,q,[0,.44,-.34],[.46,.56,.20],{bevel:.10,moss:.25,damp:.5,chips:4});
  hoop(m,q,[0,.70,-.125],[0,0,1],.115,.05,.03,{sides:14});iron(m,q,[[0,.70,-.40],[0,.70,.02]],.095,.095,{ring:round(8)});
  // Socket on the shaft, and the stub that is left in it.
  iron(m,q,[[-.07,.62,.02],[.12,.83,.02]],.13,.085,{up:[0,0,1]});pole(m,q,[[.09,.80,.02],[.17,.89,.02]],.036,.036,{kind:'grey',sides:8,dark:.9});
  const splinters=(at,d,n)=>{const [x,,z]=frame(d);for(let k=0;k<n;k++){const a=k/n*TAU,r=.004+.028*((k*7%5)/5),o=add(mul(x,Math.cos(a)*r),z,Math.sin(a)*r);pole(m,q,[add(add(at,o),d,-.02),add(add(at,mul(o,1.1)),d,.02+.10*q())],.013,.0015,{kind:'brown',sides:4,dark:fresh*q.in(.85,1.1),warm:1.06});}};
  splinters([.17,.89,.02],unit([.66,.75,0]),11);
  // The rest of it lies where it fell.
  const a=[-.52,.045,.36],b=[.30,.042,.56],d=unit(sub(a,b));pole(m,q,[b,mix(a,b,.5),a],.034,.037,{kind:'grey',sides:8,dark:.95,step:.15});for(const t of [.10,.17])hoop(m,q,mix(b,a,t),d,.037,.03,.009,{sides:10});splinters(a,d,11);
  for(let i=0;i<7;i++){const x=q.in(-.55,.15),z=q.in(.05,.45),t=q()*3;pole(m,q,[[x,.008,z],[x+Math.cos(t)*.07,.010,z+Math.sin(t)*.07]],.007,.003,{kind:'brown',sides:4,dark:fresh});}
  return {body:m};
}
// ---------------------------------------------------------------- 17장
export function axle(){
  const m=new Model(),chocks=new Model(),q=rng(1700),y=.36,P=x=>[x,y,0];
  pole(m,q,[P(-1.02),P(-.5),P(0),P(.5),P(1.02)],.190,.186,{kind:'brown',sides:16,knots:.03,step:.22,dark:.86});
  for(const x of [-.93,-.62,.62,.93])hoop(m,q,P(x),[1,0,0],.194,.11,.020,{sides:22});for(const x of [-.14,.14])hoop(m,q,P(x),[1,0,0],.194,.07,.016,{sides:22});
  // Gudgeons, worn bright where they turned, and the square seat for the drum.
  for(const s of [-1,1]){iron(m,q,[P(s*1.0),P(s*1.08)],.25,.25,{ring:round(14),step:.05});iron(m,q,[P(s*1.05),P(s*1.27)],.135,.135,{ring:round(12),step:.06,dark:1.5});for(let k=0;k<4;k++){const a=k*Math.PI/2+.4,d=[0,Math.cos(a),Math.sin(a)];iron(m,q,[add(P(s*.60),d,.200),add(P(s*1.0),d,.200)],.055,.020,{up:d});}}
  for(let k=0;k<4;k++){const a=k*Math.PI/2+.4,d=[0,Math.cos(a),Math.sin(a)];beam(m,q,add(P(-.44),d,.195),add(P(.44),d,.195),.075,.055,{up:d,kind:'brown',dark:.7});}
  for(const x of [-.74,.78]){beam(chocks,q,[x,.075,-.42],[x+.03,.075,.42],.20,.15,{up:[0,1,0],kind:'grey',dark:.85});for(const s of [-1,1])beam(chocks,q,[x,.17,s*.31],[x,.23,s*.17],.14,.10,{up:unit([0,1,s*.6]),kind:'grey',dark:.8});}
  return {body:chocks,axle:{model:m,at:P(0)}};
}
const hammer=(m,q,P,{l=.62,head=.075,wrap=false,dark=.95}={})=>{ // P maps (along the haft, across, up)
  pole(m,q,[P(0,0,0),P(l*.5,.004,0),P(l,0,0)],.017,.020,{kind:'brown',sides:8,dark,step:.12,knots:.05});
  iron(m,q,[P(l-.028,-head*1.5,0),P(l-.028,-head*.5,0),P(l-.028,head*.5,0),P(l-.028,head*1.5,0)],head,head,{step:.06});
  if(wrap){const a=P(.05,0,0),b=P(.27,0,0),pts=coil(a,b,.022,8,9);rope(m,q,pts,.0115,{mat:'cloth',tint:[.80,.76,.66],strands:1,sides:5,step:.02,dark:.85});cord(m,q,[P(.27,.018,.012),P(.24,.055,.006),P(.20,.085,.0),P(.155,.082,-.004)],.0085,{mat:'cloth',tint:[.78,.74,.64],sides:4,step:.03});}
};
export function anvil(){
  const m=new Model(),q=rng(1720);
  pole(m,q,[[0,-.05,0],[.01,.24,0],[0,.50,0]],.30,.275,{kind:'grey',sides:16,dark:.80,step:.12,knots:.10});hoop(m,q,[0,.42,0],[0,1,0],.285,.05,.014,{sides:22});
  // Korean anvil: a plain waisted block, one end drawn to a blunt horn.
  iron(m,q,[[-.13,.52,0],[-.13,.56,0]],.19,.19,{up:[0,0,1]});iron(m,q,[[0,.50,0],[0,.56,0],[0,.62,0]],.30,.17,{up:[0,0,1],step:.05});iron(m,q,[[-.19,.665,0],[0,.668,0],[.17,.665,0]],.10,.175,{up:[0,1,0],dark:1.35});sweep(m,'A2_iron',[[.16,.668,0],[.25,.672,0],[.34,.685,0]],{ring:round(8),size:t=>lerp(.052,.016,t),uv:(u,l)=>[u*.4,l*1.4],tint:()=>[1.2,1.16,1.1],caps:{cell:[.5,.5,.03,.03]}});
  // Work left on it, tongs across the block, a hammer against the foot.
  iron(m,q,[[-.12,.728,.03],[.06,.727,-.02],[.20,.730,-.05]],.035,.012,{up:[0,1,0],dark:.8});
  {const d=unit([-.50,.80,-.26]),b=unit(cross(d,[0,1,0])),c=unit(cross(b,d));hammer(m,q,(x,y,z)=>add(add(add([.60,.05,.30],d,.60-.028-x),b,y),c,z),{l:.60});}
  for(const s of [-1,1])iron(m,q,[[-.40+s*.03,.02,.10],[-.355+s*.016,.30,.05],[-.315,.485,.02],[-.29-s*.022,.60,-.01],[-.285-s*.004,.66,-.02]],.018,.013,{ring:round(6),step:.05});
  // Quench trough: a hollowed half log with dark water.
  const T=[-.05,.0,.72];beam(m,q,add(T,[-.42,.13,0]),add(T,[.42,.13,0]),.30,.24,{kind:'grey',dark:.78,step:.3,hewn:.05,bevel:.2,moss:.2});sheet(m,(u,v)=>add(T,[lerp(-.33,.33,u),.257,lerp(.095,-.095,v)]),{nu:3,nv:2,name:'A2_ceramic',tint:()=>[.05,.05,.055],scale:[.2,.002],from:[.2,.62]});
  for(const s of [-1,1]){beam(m,q,add(T,[-.40,.275,s*.12]),add(T,[.40,.275,s*.12]),.055,.05,{kind:'grey',dark:.9});beam(m,q,add(T,[s*.37,.275,-.12]),add(T,[s*.37,.275,.12]),.07,.05,{kind:'grey',dark:.9});}
  return {body:m};
}
export function tools(){
  const m=new Model(),q=rng(1730);
  // A plank on two stones, everything put back in its place.
  boulder(m,41,[-.62,.13,0],[.17,.17,.22],{moss:.1,flat:.6});boulder(m,43,[.60,.13,.02],[.18,.17,.21],{moss:.1,flat:.6});
  beam(m,q,[-.88,.31,.10],[.88,.31,.10],.23,.055,{kind:'grey',dark:.92,step:.3,hewn:.03});beam(m,q,[-.84,.31,-.13],[.86,.31,-.13],.22,.055,{kind:'grey',dark:.86,step:.3,hewn:.03});
  const top=.345,flat=(x,z,yaw)=>{const r=turner(yaw);return (a,b,c)=>add([x,top,z],r([a,c,b]));};
  hammer(m,q,(a,b,c)=>flat(-.66,.12,.35)(a,b,c+.036),{l:.46,head:.060});hammer(m,q,(a,b,c)=>flat(-.10,-.16,-.10)(a,b,c+.030),{l:.40,head:.048});
  for(let i=0;i<4;i++){const P=flat(.28+i*.115,.17-.012*i,1.45+.08*i),l=.20+.035*i;iron(m,q,[P(0,0,.012),P(l,0,.012)],.020+.004*(i%2),.018);iron(m,q,[P(l,0,.012),P(l+.045,0,.010)],.036,.010,{up:[0,1,0]});}
  // Mallet, wedges, a coil of line and a saw with its cord twisted tight.
  {const P=flat(.60,-.10,2.7);pole(m,q,[P(0,0,.05),P(.30,0,.05)],.016,.018,{kind:'brown',sides:7});pole(m,q,[P(.27,-.10,.055),P(.27,.10,.055)],.055,.055,{kind:'brown',sides:12,dark:.85});}
  for(let i=0;i<3;i++){const x=-.70+i*.10;beam(m,q,[x,.05+.0*i,.42+.03*i],[x+.03,.05,.60+.02*i],.07,.055,{kind:'brown',dark:1.05,taper:.2});}
  rope(m,q,range(75,i=>{const a=i/18*TAU,k=i/18,r=.17-.012*(k%2);return [.12+Math.cos(a)*r,.018+.027*k,.50+Math.sin(a)*r];}),.016,{strands:2,sides:4,tint:hemp,step:.06});
  {const at=[.72,.015,.50],r=turner(-.5,-1.32,0),P=(x,y,z=0)=>add(at,r([x,y,z])),n=r([0,0,1]);iron(m,q,[P(-.42,.03),P(.42,.03)],.055,.005,{up:n,dark:1.3});for(const s of [-1,1])beam(m,q,P(s*.40,-.02),P(s*.36,.34),.035,.03,{up:n,kind:'brown'});beam(m,q,P(-.37,.19),P(.37,.19),.03,.028,{up:n,kind:'brown'});rope(m,q,[P(-.355,.33),P(0,.325),P(.355,.33)],.008,{strands:2,sides:4});pole(m,q,[P(.0,.33,.01),P(.02,.17,.02)],.008,.007,{kind:'brown',sides:5});}
  return {body:m};
}
export function propPost(){
  const m=new Model(),q=rng(1740);
  pole(m,q,[[0,.10,0],[.015,1.4,.0],[.0,2.76,.0]],.155,.135,{kind:'grey',sides:12,knots:.14,step:.25,dark:.92});
  beam(m,q,[-.40,.06,0],[.42,.06,.02],.36,.13,{kind:'grey',dark:.80,hewn:.04});beam(m,q,[-.74,2.90,0],[.74,2.93,.0],.30,.17,{kind:'grey',dark:.88,hewn:.05,step:.35});
  for(const [x,s] of [[-.11,1],[.10,-1]])beam(m,q,[x-.18*s,2.785,.02],[x+.20*s,2.80,-.02],.13,.055,{kind:'brown',dark:1.02});
  for(const s of [-1,1])beam(m,q,[s*.06,2.18,0],[s*.60,2.84,0],.095,.095,{up:[0,0,1],kind:'grey',dark:.82});
  for(const s of [-1,1])strap(m,q,[s*.16,2.05,.13],[s*.0,2.05,.155],.05,[0,0,1]);
  hoop(m,q,[.008,1.95,0],[0,1,0],.150,.055,.012,{sides:16});rope(m,q,coil([.01,1.30,0],[.012,1.46,0],.160,3.4,12),.016,{strands:2,sides:4,tint:hemp});
  // Tally of the shifts, cut in the wood.
  for(let i=0;i<9;i++){const y=1.02+.032*i+(i>4?.03:0);iron(m,q,[[-.045,y,.147],[.045,y+.004,.147]],.006,.006,{dark:.25});}
  boulder(m,55,[.22,.06,.24],[.15,.11,.12],{moss:.1});boulder(m,58,[-.24,.04,-.22],[.13,.09,.12],{moss:.1});
  return {body:m};
}
// ---------------------------------------------------------------- 19장
export const bowl=(m,q,at,r,h,{name='A2_brass',tint=[1,1,1],sides=22,tilt=null}={})=>{const t=p=>{const v=.75+.35*noise(p[0]*14,p[1]*14,p[2]*14);return tint.map(c=>c*v);},uv=u=>[u,.58];
  lathe(m,name,at,[[.001,0],[r*.44,0],[r*.46,h*.10],[r*.62,h*.18],[r*.92,h*.55],[r,h],[r*.965,h*1.005]],{sides,tint:t,uv,tilt});lathe(m,name,at,[[r*.965,h*1.005],[r*.88,h*.58],[r*.58,h*.24],[.001,h*.17]],{sides,tint:p=>t(p).map(c=>c*.62),uv,tilt});};
export const candle=(m,flame,q,at,h,r=.021)=>{const wax=()=>[1.25,1.16,.94];
  lathe(m,'A2_ceramic',at,[[r*1.9,0],[r*1.7,.006],[r*1.06,.012],[r,h*.6],[r*.98,h-.004],[r*.7,h]],{sides:10,uv:(u,i)=>[u*.4,.585],tint:wax,wobble:.10,seed:q()*9});lathe(m,'A2_ceramic',at,[[r*.7,h],[r*.3,h-.006],[.001,h-.007]],{sides:10,uv:u=>[u*.4,.585],tint:wax});
  for(let k=0;k<2;k++){const a=q()*TAU;sweep(m,'A2_ceramic',[add(at,[Math.cos(a)*r*.95,h-.004,Math.sin(a)*r*.95]),add(at,[Math.cos(a)*r*1.07,h*.7,Math.sin(a)*r*1.07]),add(at,[Math.cos(a)*r*1.05,h*q.in(.25,.5),Math.sin(a)*r*1.05])],{ring:round(5),size:t=>lerp(.003,.0055,t),uv:()=>[.2,.585],tint:wax});}
  cord(m,q,[add(at,[0,h-.008,0]),add(at,[.002,h+.014,0])],.0014,{dark:.12,sides:4});const f=add(at,[.002,h+.010,0]);lathe(flame,'A2_flame',f,[[.001,0],[.0052,.010],[.0062,.019],[.0036,.034],[.001,.050]],{sides:7,uv:u=>[u,.5]});};
export const folded=(m,q,at,yaw,w,d,h,tint)=>{const r=turner(yaw),L=2;for(let k=0;k<L;k++){const y=k*h/L,t=h/L,ww=w*(1-.05*k)*q.in(.97,1.03),dd=d*(1-.04*k),s=q()*20;
    // One fold: a flat tube of cloth, round at the near edge.
    const prof=[[-dd/2,0],[dd/2-t/2,0],[dd/2-t*.12,t*.18],[dd/2,t*.5],[dd/2-t*.12,t*.82],[dd/2-t/2,t],[-dd/2,t*.96]];
    sheet(m,(u,v)=>{const i=v*(prof.length-1),j=Math.min(prof.length-2,i|0),f=i-j,z=lerp(prof[j][0],prof[j+1][0],f),yy=lerp(prof[j][1],prof[j+1][1],f),x=(u-.5)*ww;return add(at,r([x+.006*noise(z*30,s,1),y+yy+(yy>t*.5?.006*(noise(x*22+s,z*22,2)-.5):0)-(yy>t*.5?.10*t*(2*u-1)**4:0),z]));},{nu:8,nv:12,tint:(u,v)=>{const g=.80+.28*noise(u*5+s,v*7,k);return tint.map(c=>c*g);},scale:[ww*7,dd*12],flip:true});}};
export function offerings(){
  const m=new Model(),flame=new Model(),q=rng(1900);
  // One flat stone, one low board; nothing here was made for show.
  block(m,q,[0,.055,-.02],[.78,.095,.47],{yaw:.06,bevel:.42,rough:.05,chips:9,n:[6,2,5],moss:.10,scale:.8});const y=.146;
  beam(m,q,[-.46,y+.012,-.20],[.50,y+.012,-.17],.24,.026,{kind:'grey',dark:.90,step:.2,hewn:.02});const b=y+.026;
  bowl(m,q,[-.13,b,-.19],.066,.058,{name:'A2_ceramic',tint:[1.25,1.22,1.12]});
  // Rice, heaped once and long since sunk.
  lathe(m,'A2_ceramic',[-.13,b+.034,-.19],[[.060,.010],[.050,.024],[.030,.034],[.001,.037]],{sides:14,uv:u=>[u*.3,.585],tint:p=>{const v=1.15+.5*(noise(p[0]*190,p[1]*190,p[2]*190)-.5);return [v,v*.97,v*.86];},wobble:.1});
  iron(m,q,[[-.035,b+.008,-.25],[-.025,b+.010,-.13]],.010,.004,{up:[0,1,0],dark:1.5});
  // Three empty bowls, one inside the lean of another.
  bowl(m,q,[.26,b,-.22],.072,.050);bowl(m,q,[.40,b,-.14],.068,.048);const lean=turner(.6,0,.62);bowl(m,q,[.315,b+.030,-.095],.066,.046,{tilt:lean});
  // His hammer, the haft bound in cloth that somebody's hand has worn dark.
  {const r=turner(.13,0,0);hammer(m,q,(a,bb,c)=>add([-.50,y+.052,.20],r([a,c,bb])),{l:.60,head:.080,wrap:true,dark:.85});}
  folded(m,q,[.42,y-.004,.13],-.20,.33,.26,.115,[.92,.90,.83]);folded(m,q,[.415,y+.110,.125],-.10,.28,.21,.070,[.50,.58,.66]);cord(m,q,[[.28,y+.186,.13],[.42,y+.190,.120],[.56,y+.184,.11]],.007,{mat:'cloth',tint:[.80,.78,.72],sides:5,step:.03});
  for(const [x,z,h] of [[-.40,-.22,.135],[-.30,-.29,.085],[.57,-.30,.105],[-.64,.06,.060]])candle(m,flame,q,[x,x<-.5?y-.004:x>.5?y:b,z],h);
  return {body:m,flame};
}
export function oldPlate(){
  const m=new Model(),q=rng(1910),W=.80,H=.56,th=.045,r=turner(0,-.22,.03),at=[0,.05,0],P=(x,y,z)=>add(at,r([x,y,z]));
  // Cast plate in two pieces, broken along one line; the seal survives as shallow strokes.
  const crack=y=>.16+.10*Math.sin(y*5+.6)+.05*Math.sin(y*17),N=16,K=14;
  for(const side of [-1,1]){
    const shift=side>0?[.035,-.018,.012]:[0,0,0],lean=side>0?turner(0,0,-.035):p=>p,spot=(i,j,z)=>{const y=j/K*2*H,c=crack(y-H),x=side<0?lerp(-W,c,i/N):lerp(c,W,i/N),e=.018*(noise(x*4,y*4,z)-.5),corner=Math.max(0,Math.abs(x)/W+Math.abs(y-H)/H-1.80)*.35;return [x-Math.sign(x)*corner,y-Math.sign(y-H)*corner+e*(j===0||j===K?1:0),z];};
    const put=(p,n,uv,t)=>m.vertex('A2_plate',P(...add(lean(p),shift)),r(lean(n)),uv,t),tint=p=>{const g=.80+.34*noise(p[0]*3,p[1]*3,7);return [g,g,g];};
    for(const z of [th/2,-th/2]){const s=Math.sign(z),ids=range(K+1,j=>range(N+1,i=>{const p=spot(i,j,z);return put(p,[0,0,s],[(p[0]+W)/(2*W),1-p[1]/(2*H)],tint(p));}));for(let j=0;j<K;j++)for(let i=0;i<N;i++){const f=[ids[j][i],ids[j][i+1],ids[j+1][i+1],ids[j+1][i]];m.face('A2_plate',...(s>0?f:f.reverse()));}}
    const rim=[...range(N,i=>[i,0]),...range(K,j=>[N,j]),...range(N,i=>[N-i,K]),...range(K,j=>[0,K-j]),[0,0]];
    for(let k=0;k<rim.length-1;k++){const a=rim[k],b=rim[k+1],A=spot(...a,th/2),B=spot(...b,th/2),d=unit(sub(B,A)),n=[d[1],-d[0],0],broken=(a[0]===(side<0?N:0)&&b[0]===a[0]),t=broken?[1.5,1.42,1.32]:[.72,.72,.72],ids=[[A,.02],[B,.05],[spot(...b,-th/2),.05],[spot(...a,-th/2),.02]].map(([p,u])=>put(p,n,[u,p[1]],t));m.face('A2_plate',ids[0],ids[3],ids[2],ids[1]);}
  }
  // Raised border bars and four bolt eyes that once held it to something.
  for(const [x,y] of [[-.70,.10],[-.70,1.02],[.735,.08],[.735,1.0]])hoop(m,q,P(x,y,th/2+.004),r([0,0,1]),.036,.016,.014,{sides:12});
  boulder(m,77,[-.42,.10,-.34],[.24,.20,.18],{moss:.15});boulder(m,79,[.38,.16,-.36],[.26,.30,.20],{moss:.15});boulder(m,83,[.62,.03,.14],[.10,.06,.08],{moss:.1});
  // A black cord, cut, still caught in one eye.
  cord(m,q,[P(-.70,1.055,.03),P(-.70,1.02,.055),P(-.72,.86,.045),P(-.67,.66,.05),P(-.70,.50,.045)],.011,{mat:'cloth',tint:[.045,.042,.045],sides:5});
  return {body:m};
}
export default {
  counterweight:{make:counterweight,bake:{reach:.6}},
  'hung-rock':{make:hungRock,bake:{reach:.6}},
  'sluice-gate':{make:sluiceGate,bake:{reach:1.0}},
  'sluice-wheel':{make:sluiceWheel,bake:{reach:.6}},
  'broken-handle':{make:brokenHandle,bake:{reach:.35}},
  axle:{make:axle,bake:{reach:.35}},
  anvil:{make:anvil,bake:{reach:.35}},
  tools:{make:tools,bake:{reach:.25}},
  'prop-post':{make:propPost,bake:{reach:.6}},
  offerings:{make:offerings,bake:{reach:.14,floor:.22,ratios:[.40,.12]}},
  'old-plate':{make:oldPlate,bake:{reach:.35}},
};
