// What stands on the terraces between the cutting and the threshing: sheaves set
// up to dry, a stack under its straw hat, men of straw, a carrying frame put down
// with its load, the mill and its wheel, a meal brought out to the field.
import {add,clamp,curve,fbm,lerp,mix,mul,Model,noise,rng,round,smooth,sub,sweep,TAU,turn,unit} from '../../map-m1/hero/kit.mjs';
import {log,pole,tone} from '../../map-m1/hero/timber.mjs';
import {bar,basket,beam,board,bucket,cobbles,cord,facet,fork,jar,lathe,litter,on,skin,terrace,thatch,wattle,wind} from './village.mjs';
import {sheet} from './rites.mjs';

// A bound sheaf of ripe rice, butt at the origin, along +y; the ears hang out over the band.
function sheaf(q,H=.92,R=.12,{dark=1,ears=1}={}){
  const m=new Model(),s=q()*20,gold=[1,.86,.52];
  lathe(m,'HR_thatch',[[.001,.0],[R*1.02,.0],[R*1.0,H*.12],[R*.74,H*.46],[R*.72,H*.56],[R*1.04,H*.80],[R*.86,H*.93],[.001,H*.95]],{sides:9,wob:.12,seed:s,uv:(u,v)=>[u*.8+s,v*H*1.05],tint:(y,t,j)=>mul(gold,dark*(.56+.40*noise(t*2,y*7,s))*(j<2?.62:j>5?.7:1))});
  const spray=(a,rows,w,shade,cell)=>{
    const o=[Math.cos(a),0,Math.sin(a)],t=[-o[2],0,o[0]],k0=cell*.25+.014;let last=null;
    for(const [r,y,v] of rows){
      const f=(v-.03)/.205,ids=[-1,1].map((i,k)=>m.vertex('HR_fringe',add([o[0]*r,y,o[2]*r],t,i*w*(1-.25*f)),unit(add(o,[0,.55,0])),[k0+k*.222,v],mul(gold,dark*shade*(1+.16*f))));
      if(last){m.face('HR_fringe',last[0],ids[0],ids[1],last[1]);m.face('HR_fringe',last[1],ids[1],ids[0],last[0]);}last=ids;
    }
  };
  const n=Math.round(11*ears);
  for(let k=0;k<n;k++){const a=(k+q.in(-.35,.35))/n*TAU,l=q.in(.85,1.2);spray(a,[[R*.62,H*.80,.03],[R*1.25,H*(.98+.05*l),.10],[R*(1.6+.35*l),H*(.93+.03*l),.17],[R*(1.9+.5*l),H*(.80-.06*l),.235]],R*q.in(.62,.95),q.in(.66,1.04),q()*4|0);}
  for(let k=0;k<7;k++){const a=(k+q.in(-.3,.3))/7*TAU;spray(a,[[R*.86,H*.16,.03],[R*1.10,H*q.in(-.02,.03),.235]],R*.85,q.in(.42,.62),q()*4|0);}
  cord(m,Array.from({length:12},(_,i)=>{const a=i/10*TAU;return [Math.cos(a)*R*.80,H*.51+i*.0016,Math.sin(a)*R*.80];}),.012,{q,sides:3,dark:.72,raw:true});
  return m;
}
const leanIn=(a,r,tilt)=>({at:[Math.cos(a)*r,0,Math.sin(a)*r],pitch:tilt,yaw:Math.atan2(-Math.cos(a),-Math.sin(a))});
// Five or six put head to head.
function stook(seed,n,{wide=.27,row=false}={}){
  const m=new Model(),q=rng(seed);
  if(row)for(let i=0;i<n;i++)for(const s of [-1,1])m.stand(sheaf(q,q.in(.86,.98),.115,{dark:q.in(.86,1.06),ears:.8}),{at:[(i-(n-1)/2)*.27+q.in(-.03,.03),0,s*.25],pitch:-s*.27+q.in(-.04,.04),yaw:q.in(-.12,.12),roll:q.in(-.05,.05)});
  else for(let i=0;i<n;i++)m.stand(sheaf(q,q.in(.88,1.0),.12,{dark:q.in(.86,1.06)}),leanIn((i+q.in(-.12,.12))/n*TAU,wide*q.in(.92,1.08),.25+q.in(-.03,.03)));
  for(let k=0;k<5;k++){const a=q()*TAU,r=q.in(.35,.62);litter(m,q,Math.cos(a)*r*(row?1.5:1),Math.sin(a)*r,.012,q.in(.12,.22),q()*6);}
  return m;
}
// 낟가리: butts outward, course on course, a hat of straw against the rain.
function rick(){
  const m=new Model(),q=rng(4141),rows=8,H=1.62,seed=4,R=t=>1.02+.17*Math.sin(Math.PI*(.12+.72*t));
  for(let c=0;c<rows;c++){
    const y=c/rows*H,h=H/rows,r=R(c/rows),v=q.in(.84,1.0);
    lathe(m,'HR_thatch',[[r-.05,y],[r+.035,y+h*.10],[r+.062,y+h*.52],[r+.02,y+h*.94],[r-.06,y+h*1.02]],{sides:30,wob:.030,seed:seed+c*3,uv:(u,vv)=>[u*7+c*.37,vv*.30+c*.21],tint:(yy,t,j)=>mul([1,.87,.58],v*(j===0||j===4?.34:.62+.42*noise(Math.cos(t)*4+c,Math.sin(t)*4,c)))});
    const n=26;for(let k=0;k<n;k++){const a=(k+(c%2)*.5+q.in(-.3,.3))/n*TAU,o=[Math.cos(a),0,Math.sin(a)],t=[-o[2],0,o[0]],k0=(q()*4|0)*.25+.014,w=q.in(.10,.16),col=mul([1,.87,.60],q.in(.55,.92)*v),d=q.in(.02,.09);
      m.face('HR_fringe',...[[-1,0],[1,0],[1,1],[-1,1]].map(([i,e])=>m.vertex('HR_fringe',add(add([0,y+h*(e?.12-d*3:.62),0],o,r+(e?.10:.05)),t,i*w),unit(add(o,[0,.3,0])),[k0+(i+1)/2*.222,e?.235:.03],col)));}
  }
  const cap=thatch(m,q,{RX:1.42,RZ:1.40,rx:.04,peak:2.60,eave:1.52,thick:.10,sag:0,courses:5,N:40,power:2.05,round:1.18,moss:.05,grey:.10,net:0,cap:0,rafters:0,lumps:.05,fringe:[.06,.16]});
  lathe(m,'HR_thatch',[[.21,2.44],[.135,2.60],[.065,2.68],[.085,2.74],[.125,2.83],[.07,2.90],[.001,2.88]],{sides:11,wob:.16,seed:3,uv:(u,v)=>[u*.9,v*.7],tint:(y,t)=>mul([1,.9,.7],(.62+.3*noise(t*2,y*9,4))*(y>2.66&&y<2.76?.55:1))});
  for(const t of [.42,.74])cord(m,Array.from({length:41},(_,k)=>cap.at(cap.edge(k%40/40),t+.012*Math.sin(k*1.7),.028)),.014,{q,sides:3,dark:.6,raw:true});
  for(let k=0;k<6;k++){const p=cap.edge(k/6+.04);cord(m,[.12,.42,.74,.99].map(t=>cap.at(p,t,.03)).concat([add(cap.at(p,1,-.16),[0,-.30,0])]),.012,{q,sides:3,dark:.6,raw:true});cobbles(m,q,[[...add(cap.at(p,1,-.14),[0,-.36,0]),.07,.05,.06,q()*3]],{keep:.3,level:2});}
  for(let k=0;k<9;k++){const a=q()*TAU;litter(m,q,Math.cos(a)*1.42,Math.sin(a)*1.42,.014,q.in(.16,.28),q()*6);}
  return m;
}
// A jacket on a cross of poles. Whoever made it had no face to spare for it.
function scarecrow(kind){
  const m=new Model(),cloth=new Model(),q=rng(5150+kind),hat=kind===1,lean=hat?.05:-.11,top=1.66,X=y=>lean*y,arm=hat?.02:-.05;
  pole(m,[[0,-.35,0],[X(.7)+.012,.7,0],[X(top),top,0]],.030,.022,{q,sides:7,dark:.9,step:.4});
  const a=[X(1.28)-.74,1.28-arm*2.2,.03],b=[X(1.28)+(hat?.72:.54),1.27+arm*2.6,.02];pole(m,[a,[X(1.28),1.29,.035],b],.020,.017,{q,sides:6,dark:.85,step:.4});wind(m,q,[X(1.28),1.285,.02],[1,.3,0],.040,{turns:4});
  // Straw round the pole, bound at the waist.
  lathe(m,'HR_thatch',[[.05,.50],[.150,.56],[.160,.72],[.112,.86],[.140,1.02],[.128,1.18],[.05,1.32]],{at:[X(1),0,.01],sides:11,wob:.12,seed:7+kind,uv:(u,v)=>[u*.9,v*.9],tint:(y,t,j)=>mul([1,.88,.62],(.55+.38*noise(t*2,y*6,kind))*(j===0||j===3?.62:1))});
  cord(m,Array.from({length:23},(_,i)=>{const w=i/11*TAU;return [X(1)+Math.cos(w)*.128,.862+i*.002,.01+Math.sin(w)*.128];}),.011,{q,sides:3,dark:.66,raw:true});
  const straw=(at,o,n,l,shade)=>{const y=unit(o),x=unit(Math.abs(y[1])>.8?[1,0,.2]:[0,1,.1]),t=unit([y[1]*x[2]-y[2]*x[1],y[2]*x[0]-y[0]*x[2],y[0]*x[1]-y[1]*x[0]]);for(let k=0;k<n;k++){const w=k/n*Math.PI,s=add(mul(t,Math.cos(w)),x,Math.sin(w)),e=q.in(.8,1.2)*l,c=(q()*4|0)*.25+.014,col=mul([1,.88,.62],q.in(.6,.95)*shade);m.face('HR_fringe',...[[-.35,0,0],[.35,0,1],[1,1,1],[-1,1,0]].map(([i,v,u])=>m.vertex('HR_fringe',add(add(at,s,i*l*.42),y,v*e),unit([s[2],.4,-s[0]]),[c+u*.222,v?.235:.03],col)));}};
  straw([X(.6),.62,.01],[0,-1,0],5,.24,.8);straw(add(a,[.05,0,0]),[-1,-.1,0],4,.17,1);straw(add(b,[-.05,0,0]),[1,-.12,0],4,.17,1);
  // Head: a hemp bag of straw, nothing on it.
  const h=[X(1.54)+(hat?.01:-.035),1.53,.03],s0=q()*9;
  lathe(m,'HR_hemp',[[.030,-.15],[.052,-.12],[.092,-.075],[.112,.0],[.104,.062],[.066,.108],[.001,.122]],{at:h,sides:12,wob:.10,seed:s0,uv:(u,v)=>[u*1.4,v*.8],tint:(y,t,j)=>mul([.98,.93,.80],(.62+.26*noise(t*3,y*16,s0))*(j<2?.62:1))});
  cord(m,Array.from({length:13},(_,i)=>{const w=i/8*TAU;return add(h,[Math.cos(w)*.046,-.122+i*.0015,Math.sin(w)*.046]);}),.009,{q,sides:3,dark:.6,raw:true});
  if(hat){const ax=[unit([1,.16,0]),unit([-.16,1,.20]),[0,0,0]];ax[2]=[ax[0][1]*ax[1][2]-ax[0][2]*ax[1][1],ax[0][2]*ax[1][0]-ax[0][0]*ax[1][2],ax[0][0]*ax[1][1]-ax[0][1]*ax[1][0]].map(v=>-v);const z=unit([ax[1][1]*ax[0][2]-ax[1][2]*ax[0][1],ax[1][2]*ax[0][0]-ax[1][0]*ax[0][2],ax[1][0]*ax[0][1]-ax[1][1]*ax[0][0]]);
    lathe(m,'HR_weave',[[.34,0],[.345,.012],[.235,.090],[.115,.172],[.001,.232],],{at:add(h,[-.01,.045,.01]),axes:[ax[0],ax[1],mul(z,-1)],sides:20,wob:.035,seed:9,uv:(u,v)=>[u*3.2,lerp(.744,.632,v)],tint:(y,t,j)=>tone((.60+.30*noise(t*5,y*20,3))*(j===0?.7:1),1.02)});
    lathe(m,'HR_weave',[[.001,.205],[.12,.150],[.235,.070],[.335,-.004]],{at:add(h,[-.01,.045,.01]),axes:[ax[0],ax[1],mul(z,-1)],sides:20,wob:.035,seed:9,uv:(u,v)=>[u*3.2,lerp(.744,.632,v)],tint:()=>[.24,.20,.15]});}
  else{ // a towel tied over the crown
    skin(m,'HR_hemp',14,3,(u,v)=>{const w=-u*TAU,r=[.116,.121,.105,.02][Math.round(v*3)],y=[-.005+.028*Math.cos(w-1.2),.045,.095,.132][Math.round(v*3)];return add(h,[Math.cos(w)*r,y,Math.sin(w)*r]);},{loop:true,uv:(p,u,v)=>[u*1.2,v*.3],tint:(p,u,v)=>mul([.98,.95,.86],.74+.22*noise(u*8,v*4,2))});}
  // The jacket: back and front from one yoke, two sleeves that hang from the bar.
  const old_=kind===1?[.80,.74,.60]:[.66,.66,.62],wear=(u,s,k)=>mix(mul(old_,.80+.30*noise(u*3+k*5,s*4,k)),[.30,.25,.17],.55*smooth(s,.25,.62)*noise(u*5+k,s*3,7)),cx=X(1.2);
  for(const z of [1,-1])sheet(cloth,(u_,s)=>{const u=z>0?u_:1-u_,w=(u-.5)*(.36+.26*smooth(s,0,.5)),x=cx+w-lean*s*.6,y=1.335-s-.05*Math.abs(u-.5)*2;return [x,y,.012+z*(.075+.130*smooth(s,.0,.20)*Math.sqrt(Math.max(0,1-(1.7*(u-.5))**2))+.012*Math.sin(u*17+s*4+z))];},{cols:6,rows:[0,.06,.18,.32,.48,.62],trim:u=>1-.12*noise(u*9,z,kind),dye:(u,s)=>wear(u,s,z+2),phase:.3+kind+z*.1,slack:.26});
  for(const [e,k] of [[a,-1],[b,1]])for(const z of [1,-1]){const from=[cx+k*.16,1.315,.02],to=add(e,[-k*.07,.022,0]);sheet(cloth,(u_,s)=>{const u=z*k>0?u_:1-u_,p=mix(from,to,u);return [p[0],p[1]-s,p[2]+z*(.020+.050*Math.sin(Math.PI*clamp(s/.30))+.012*Math.sin(u*13+z*2))];},{cols:5,rows:[0,.07,.16,.27],trim:u_=>{const u=z*k>0?u_:1-u_;return .72+.42*u-.20*noise(u*7,k,z);},dye:(u,s)=>wear(u*2,s,k+5),phase:.7+k*.3+z*.05+kind,slack:.55,share:u_=>.3+.9*(z*k>0?u_:1-u_)});}
  // Two ends of the breast tie.
  for(const [dx,l] of [[-.02,.30],[.03,.24]])sheet(cloth,(u,s)=>[cx+dx+(u-.5)*.032+.02*Math.sin(s*9),1.15-s,.226+.02*s],{cols:1,rows:[0,.10,.20,l],dye:(u,s)=>mul([.34,.10,.07],.9+.2*noise(s*8,1,1)),phase:dx*9,slack:.8});
  return {body:m,cloth};
}
// 지게 put down on its stick, the last load of the day still on it.
function jige(){
  const m=new Model(),q=rng(2718),P=(s,t)=>[s*lerp(.27,.095,t),1.34*t,.30*t-.02];
  for(const s of [-1,1]){pole(m,[P(s,-.03),add(P(s,.4),[s*.018,0,-.02]),P(s,1)],.034,.025,{q,sides:8,step:.25,dark:.98,name:'HR_heart'});pole(m,[P(s,.34),add(P(s,.40),[s*.02,.02,-.30]),add(P(s,.50),[s*.05,.06,-.62])],.028,.015,{q,sides:6,step:.18,dark:.92});wind(m,q,P(s,.345),[0,1,.2],.036,{turns:3});}
  for(const t of [.17,.36,.60,.82])board(m,add(P(-1,t),[-.03,0,0]),add(P(1,t),[.03,0,0]),.045,.026,{q,up:[0,.2,1],kind:'brown',dark:.82,segments:1,warp:.004});
  // Straps of plaited straw, and the back pad.
  for(const s of [-1,1])cord(m,[P(s*.75,.60),add(P(s*.75,.50),[s*.03,0,.17]),add(P(s*.80,.30),[s*.02,0,.20]),P(s*.95,.17)],.017,{q,dark:.86});
  skin(m,'HR_weave',4,3,(u,v)=>add(P(0,lerp(.34,.62,v)),[(u-.5)*.30,0,.030+.012*Math.sin(u*Math.PI)]),{uv:(p,u,v)=>[u*.5,lerp(.632,.744,Math.abs(v*4%2-1))],tint:()=>[.72,.66,.54],back:.7});
  pole(m,[[.02,-.03,.98],[.01,.62,.55],[0,1.10,.27]],.021,.017,{q,sides:6,dark:.8,step:.5});for(const s of [-1,1])pole(m,[[0,1.05,.30],[s*.035,1.13,.25],[s*.055,1.20,.21]],.013,.009,{q,sides:5,step:.1,dark:.8});
  for(const [x,y,z,r] of [[.02,.60,-.17,.1],[-.03,.64,-.38,-.06],[.03,.72,-.56,.05],[-.02,.80,-.24,.08],[.02,.86,-.45,-.1],[0,1.00,-.33,.04]]){const k=q()<.5?1:-1;m.stand(sheaf(q,.94,.115,{dark:q.in(.9,1.08)}),{at:[x-k*.47,y,z],roll:-k*(Math.PI/2+q.in(-.06,.06)),yaw:q.in(-.08,.08)});}
  return m;
}
// The mill: a roof on four posts by the race, a beam that lifts and drops, and nobody at the mortar.
function mill(){
  const m=new Model(),q=rng(6262),X=1.62,F=1.30,B=-1.30,y0=.10,{under}=thatch(m,q,{RX:2.12,RZ:1.74,z:.03,peak:3.18,eave:2.02,sag:.10,moss:.75,dark:.84,grey:.62,courses:6,N:56,net:.60,rings:[.36,.66,.9],cap:.22,rafters:.40}),top=(x,z)=>under(x,z,-.01);
  terrace(m,q,[-1.86,1.80],[-1.52,1.52],y0,{stone:.13,moss:.7});
  wattle(m,q,[-X,B],[-X,F-.2],y0,top,{mud:1.0,worn:.35});for(const [a,b] of [[X,0],[0,-X]])wattle(m,q,[a,B],[b,B],y0,top,{mud:1.05,worn:.3});
  for(const [x,z,b] of [[-X,F,.06],[X,F,-.05],[X,B,.04],[-X,B,0]]){pole(m,[[x+b*.4,-.05,z],[x-b*.5,.75,z],[x+b*.7,1.45,z],[x,under(x,z)-.03,z]],.095,.074,{q,sides:9,step:.35,dark:.92});cobbles(m,q,[[x+b*.4,.04,z,.18,.10,.17,q()]],{keep:.35,moss:.6});}
  for(const z of [B,F])pole(m,[[-X-.15,under(X,z)-.07,z],[0,under(0,z)-.09,z],[X+.15,under(X,z)-.07,z]],.070,.062,{q,sides:8,step:.6,dark:.82});
  // Bearings for the axle, black with grease.
  for(const x of [.30,1.50]){board(m,[x,y0,.0],[x,.62,.0],.20,.16,{q,up:[1,0,0],kind:'brown',dark:.55,segments:1,warp:0});}
  // The fork the beam turns on; the beam itself is a body of its own (mill_beam).
  for(const s of [-1,1])pole(m,[[.14+s*.10,.0,.18+s*.19],[.14+s*.09,.84,.18+s*.17]],.050,.044,{q,sides:7,step:9,dark:.85});
  cobbles(m,q,[[-.96,.05,.76,.38,.20,.36,.4]],{keep:.4,level:3,moss:.2,hide:p=>p[1]<-.2});lathe(m,'HR_rock',[[.205,.245],[.17,.20],[.10,.13],[.001,.12]],{at:[-.96,0,.76],sides:14,uv:(u,v)=>[u*1.2,v*.4],tint:()=>[.34,.33,.31]});
  bucket(m,q,[-1.28,y0,1.22],.14,.24);basket(m,[-.36,y0,1.16],.15,.23,.13,{q,dark:.85});for(let k=0;k<6;k++)litter(m,q,q.in(-1.3,-.2),q.in(.5,1.4),y0+.02,q.in(.14,.26),q()*6);
  jar(m,q,[-1.30,y0-.01,-.86],.56,.24,{shape:1,glaze:'brown',sides:16,dark:.6});
  return m;
}
// The beam round its pin (local [.14,.60,.18]): tail under the cams of the axle, pestle over the mortar.
function beamOfMill(){
  const m=new Model(),q=rng(6264),P=(x,y,z)=>[x-.14,y-.60,z-.18];
  pole(m,[P(.72,.66,-.10),P(-.10,.60,.32),P(-1.02,.56,.78)],.082,.092,{q,sides:9,step:.4,dark:.90});log(m,P(.02,.60,-.04),P(.26,.60,.40),.034,.034,{q,sides:6,bend:0,dark:.7});
  log(m,P(-.98,.60,.76),P(-.96,.16,.755),.070,.058,{q,bark:'HR_heart',sides:9,bend:0,dark:.85});
  return m;
}
// Two rims, seven pairs of spokes, fourteen floats; the axle lies along x through the origin.
function wheel(){
  const m=new Model(),q=rng(6363),R=1.24,W=.27,n=14;
  log(m,[-1.92,0,0],[.62,0,0],.115,.108,{q,bark:'HR_heart',sides:11,bend:0,dark:.62});for(const x of [-.34,.34,-1.55])wind(m,q,[x,0,0],[1,0,0],.118,{turns:3,thick:.013});
  const P=(a,r,x)=>[x,Math.sin(a)*r,Math.cos(a)*r];
  for(const s of [-1,1]){
    for(let i=0;i<n;i++)board(m,P(i/n*TAU,R,s*W),P((i+1.02)/n*TAU,R,s*W),.20,.050,{q,up:[1,0,0],kind:'grey',dark:.74,segments:1,warp:0});
    for(let i=0;i<7;i++){const a=(i+.25)/7*TAU;board(m,P(a,.08,s*W*.82),P(a,R-.06,s*W*.96),.095,.055,{q,up:[1,0,0],kind:'brown',dark:.62,segments:1,warp:.003});}
  }
  for(let i=0;i<n;i++){const a=(i+.5)/n*TAU,o=[0,Math.sin(a),Math.cos(a)],t=[0,Math.cos(a),-Math.sin(a)],c=add(mul(o,R+.045),t,.02);board(m,add(c,[-W-.055,0,0]),add(c,[W+.055,0,0]),.30,.032,{q,up:t,kind:q()<.6?'grey':'brown',dark:.70,segments:1,warp:.004});}
  // Wet through, and green where it never dries.
  for(const p of m.parts.values())for(let i=0;i<p.position.length;i+=3){const r=Math.hypot(p.position[i+1],p.position[i+2]),f=smooth(r,.7,1.25)*(.6+.4*noise(p.position[i]*5,p.position[i+1]*4,p.position[i+2]*4));p.color[i]*=lerp(1,.50,f);p.color[i+1]*=lerp(1,.62,f);p.color[i+2]*=lerp(1,.46,f);}
  return m;
}
// 새참: a basket under a cloth, bowls, a sickle laid on the bank.
function lunch(){
  const m=new Model(),cloth=new Model(),q=rng(3131);
  basket(m,[0,0,0],.17,.23,.17,{q,dark:.95});
  skin(m,'HR_hemp',12,4,(u,v)=>{const a=-u*TAU,r=[.268,.250,.18,.09,.001][Math.round(v*4)]*(1+.05*Math.sin(a*4+1)),y=[.128,.196,.222,.240,.243][Math.round(v*4)]+(v===0?.028*Math.sin(a*5):0);return [Math.cos(a)*r,y,Math.sin(a)*r];},{loop:true,uv:(p,u,v)=>[p[0]*1.8,p[2]*1.8],tint:(p,u,v)=>mul([.96,.92,.80],.72+.28*noise(p[0]*9,p[2]*9,3))});
  for(const [x,z,r,s] of [[.36,.10,.075,0],[.43,-.09,.070,0],[.335,.27,.072,1]])lathe(m,'HR_onggi',s?[[r*.98,.0],[r*.90,.03],[r*.5,.062],[r*.42,.072],[.001,.070]]:[[r*.44,0],[r*.50,.010],[r*.88,.036],[r,.064],[r*.93,.062],[r*.55,.022],[.001,.018]],{at:[x,.004,z],sides:16,uv:(u,v)=>[u*.6+x*3,on('white',.15+.7*v)],tint:()=>[.82,.80,.74]});
  jar(m,q,[-.33,0,.10],.27,.10,{shape:1,glaze:'dark',sides:14,dark:1,lid:null});
  pole(m,[[-.28,.02,.36],[-.12,.022,.40]],.014,.012,{q,sides:6,step:9,dark:.9});const c=[.66,.64,.64],u=()=>[.93,.90],P=(a,r)=>[.02+Math.sin(a)*r,.018,.30+Math.cos(a)*r*.62+.03];
  for(let i=0;i<7;i++){const a=lerp(-1.25,1.35,i/7),b=lerp(-1.25,1.35,(i+1)/7),w=k=>.030*Math.sin(Math.PI*clamp(.12+k*.88))+.004;facet(m,'HR_iron',[P(a,.155+w(i/7)),P(b,.155+w((i+1)/7)),P(b,.155),P(a,.155)],u,c);facet(m,'HR_iron',[P(a,.155),P(b,.155),P(b,.155+w((i+1)/7)),P(a,.155+w(i/7))],u,c);}
  return m;
}
// 감나무: every leaf is down and nobody has picked the fruit.
const KAKI=[1,.40,.080];
function kaki(m,q,p,r,shade=1){
  const c=mul(KAKI,shade*q.in(.80,1.06)),sides=6,rows=[[.001,-.84],[.80,-.52],[1,.02],[.78,.50],[.001,.56]];
  lathe(m,'HR_hemp',rows.map(([a,b])=>[a*r,b*r]),{at:p,sides,uv:(u,v)=>[u*.25+p[0],v*.2+p[1]],tint:(y,t,j)=>mul(c,[.72,.90,1,.94,.42][j])});
}
function persimmon(seed,{H=5.6,lean=.12,limbs=5,fruit=104}={}){
  const m=new Model(),q=rng(seed),ends=[],bough=(at,dir,long,r0,r1,bend,n)=>{
    const pts=[at];let d=unit(dir),p=at;
    for(let i=1;i<=n;i++){d=unit(add(d,[q.in(-bend,bend),q.in(-.04,.20),q.in(-bend,bend)]));p=add(p,d,long/n);pts.push(p);}
    pole(m,pts,r0,r1,{q,name:'HR_bark',sides:r0>.10?10:r0>.05?7:r0>.02?5:3,step:r0>.05?.22:.34,dark:.52});return {pts,d};
  };
  const trunk=bough([0,-.35,0],[lean,1,lean*.4],H*.40+.35,.185,.135,.10,6),head=trunk.pts.at(-1);
  for(let i=0;i<limbs;i++){
    const a=(i+q.in(-.22,.22))/limbs*TAU,from=i<2?trunk.pts.at(-2):head,up=q.in(.55,1.05),b=bough(add(from,[0,-.06,0]),[Math.cos(a),up,Math.sin(a)],H*q.in(.34,.44),.092,.034,.34,6);
    for(let k=2;k<b.pts.length;k++)for(let e=0;e<2;e++){
      if(k<3&&e)continue;
      const w=a+(e?-1:1)*q.in(.5,1.25)+(k%2?.2:-.2),c=bough(b.pts[k],[Math.cos(w),q.in(.15,.85),Math.sin(w)],H*q.in(.13,.21),lerp(.030,.020,k/6),.009,.42,4);
      for(let g=1;g<c.pts.length;g++){const z=w+q.in(-1.2,1.2),t=bough(c.pts[g],[Math.cos(z),q.in(-.10,.75),Math.sin(z)],H*q.in(.045,.085),.0085,.0045,.5,2);ends.push(t.pts.at(-1),t.pts[1]);}
    }
  }
  for(let k=0;k<fruit&&ends.length;k++){const p=ends.splice(q()*ends.length|0,1)[0];kaki(m,q,add(p,[q.in(-.03,.03),-.055,q.in(-.03,.03)]),q.in(.052,.068),lerp(.86,1.06,clamp((p[1]-2)/3.4)));}
  for(let k=0;k<7;k++){const a=q()*TAU,r=q.in(.5,1.9);kaki(m,q,[Math.cos(a)*r,.028,Math.sin(a)*r],.050,.66);}
  return m;
}
// 곶감: peeled, strung, hung from a pole under the eave; the lower ones have already gone dark.
function gotgam(){
  const m=new Model(),q=rng(7171),n=9,W=1.76;
  pole(m,[[-W/2-.12,.02,0],[0,-.012,0],[W/2+.12,.015,0]],.021,.017,{q,sides:6,dark:.8,step:.4});
  for(let i=0;i<n;i++){
    const x=(i/(n-1)-.5)*W+q.in(-.02,.02),k=7-(i*5%3),step=.118;
    cord(m,[[x,.03,.0],[x+.004,-.06,.012],[x,-.10-k*step,.006]],.0055,{q,sides:3,dark:.8,step:.4,raw:true});
    for(let j=0;j<k;j++){const y=-.115-j*step,dry=clamp((j+q.in(-1,1))/7);lathe(m,'HR_hemp',[[.001,.040],[.020,.034],[.038,.004],[.030,-.030],[.001,-.052]],{at:[x+q.in(-.006,.006),y,q.in(-.004,.012)],sides:6,uv:(u,v)=>[u*.2+i,v*.2+j],tint:(yy,t,r)=>mul(mix([.94,.30,.055],[.34,.098,.030],dry),[.55,.86,1,.86,.7][r])});}
  }
  return m;
}

// The men who came down from their posts, piece by piece round the joints of the body that moves them
// (possessed: hips .877 up, shoulders [±.176,.479], elbow .289, wrist .254, hip [±.096], knee and ankle .399).
const HEMP=[[.80,.74,.60],[.66,.66,.62]],aged=(kind,u,s,k=0)=>mix(mul(HEMP[kind-1],.78+.32*noise(u*3+k*5,s*4,k)),[.30,.25,.17],.55*noise(u*5+k,s*3,7)*smooth(s,.1,.6));
// A bundle of straw along -y from the joint, bound where asked.
function bundle(m,q,long,r0,r1,{at=[0,0,0],belt=[.5],seed=1,top=.02,shade=1}={}){
  const R=t=>lerp(r0,r1,t)*(1-.16*belt.reduce((v,b)=>v+Math.exp(-((((t-b)*long)/.030)**2)),0));
  lathe(m,'HR_thatch',Array.from({length:8},(_,j)=>{const t=1-j/7;return [j===7?r0*.55:R(t),top-t*(long+top)];}),{at,sides:9,wob:.10,seed,uv:(u,v)=>[u*.8+seed,v*1.1],tint:(y,t,j)=>mul([1,.88,.60],shade*(.52+.40*noise(t*2,y*7,seed))*(j===0||j===7?.6:1))});
  for(const b of belt)cord(m,Array.from({length:12},(_,i)=>{const w=i/10*TAU,r=R(b)+.006;return add(at,[Math.cos(w)*r,-b*long+i*.0014,Math.sin(w)*r]);}),.0095,{q,sides:3,dark:.62,raw:true});
}
// Loose ends of straw thrown out of a sleeve or a trouser leg.
function ends(m,q,at,dir,n,long,wide,shade=1){
  const y=unit(dir),x=unit(Math.abs(y[1])>.8?[1,0,.2]:[0,1,.1]),t=unit([y[1]*x[2]-y[2]*x[1],y[2]*x[0]-y[0]*x[2],y[0]*x[1]-y[1]*x[0]]),b=[t[1]*y[2]-t[2]*y[1],t[2]*y[0]-t[0]*y[2],t[0]*y[1]-t[1]*y[0]];
  for(let k=0;k<n;k++){
    const w=(k+q.in(-.3,.3))/n*Math.PI*2,o=add(mul(t,Math.cos(w)),b,Math.sin(w)),s=unit(add(mul(t,-Math.sin(w)),b,Math.cos(w))),l=long*q.in(.8,1.2),k0=(q()*4|0)*.25+.014,c=mul([1,.88,.56],shade*q.in(.66,1.0)),row=[[.018,0,.03],[.030,.45,.13],[.030+.09*wide,1,.235]].map(([r,f,v])=>[-1,1].map(i=>m.vertex('HR_fringe',add(add(add(at,o,r),y,l*f),s,i*(.030+.018*f)),unit(add(o,mul(y,-.3))),[k0+(i+1)/2*.222,v],c)));
    for(let i=0;i<2;i++){m.face('HR_fringe',row[i][0],row[i][1],row[i+1][1],row[i+1][0]);m.face('HR_fringe',row[i][0],row[i+1][0],row[i+1][1],row[i][1]);}
  }
}
// Torso and jacket round the hips; the skirt of the jacket is cloth.
function strawCore(kind){
  const m=new Model(),cloth=new Model(),q=rng(5250+kind);
  lathe(m,'HR_thatch',[[.05,-.12],[.125,-.10],[.136,.02],[.104,.10],[.128,.26],[.134,.40],[.100,.52],[.040,.60]],{sides:11,wob:.10,seed:17+kind,uv:(u,v)=>[u*.9,v*.9],tint:(y,t,j)=>mul([1,.88,.62],(.52+.38*noise(t*2,y*6,kind))*(j===0||j===7?.62:1))});
  cord(m,Array.from({length:23},(_,i)=>{const w=i/11*TAU;return [Math.cos(w)*.122,.095+i*.002,Math.sin(w)*.122];}),.011,{q,sides:3,dark:.62,raw:true});
  pole(m,[[-.25,.485,-.02],[0,.495,-.025],[.25,.485,-.02]],.019,.018,{q,sides:6,dark:.8,step:.3});
  for(const z of [1,-1])sheet(cloth,(u_,s)=>{const u=z>0?u_:1-u_,w=(u-.5)*(.40+.20*smooth(s,0,.5));return [w,.535-s-.05*Math.abs(u-.5)*2,z*(.080+.095*smooth(s,.0,.20)*Math.sqrt(Math.max(0,1-(1.7*(u-.5))**2))+.012*Math.sin(u*17+s*4+z))-.005];},{cols:6,rows:[0,.10,.24,.42,.60,.76],dye:(u,s)=>mul(aged(kind,u,s,z),z>0&&Math.abs(u-.5+s*.12)<.05?.72:1),phase:.3+z*.1,slack:.34});
  for(const [dx,l] of [[-.02,.30],[.03,.24]])sheet(cloth,(u,s)=>[dx+(u-.5)*.032+.02*Math.sin(s*9),.35-s,.205+.02*s],{cols:1,rows:[0,.10,.20,l],dye:(u,s)=>mul([.34,.10,.07],.9+.2*noise(s*8,1,1)),phase:dx*9,slack:.8});
  return {body:m,cloth};
}
// A hemp bag of straw for a head, and what somebody gave it against the rain.
function strawHead(kind){
  const m=new Model(),q=rng(5350+kind),h=[0,.075,.010],s0=q()*9;
  pole(m,[[0,-.12,-.01],[0,.0,0]],.030,.026,{q,sides:6,dark:.8,step:.2});
  lathe(m,'HR_hemp',[[.030,-.15],[.052,-.12],[.092,-.075],[.112,.0],[.104,.062],[.066,.108],[.001,.122]],{at:h,sides:12,wob:.10,seed:s0,uv:(u,v)=>[u*1.4,v*.8],tint:(y,t,j)=>mul([.98,.93,.80],(.62+.26*noise(t*3,y*16,s0))*(j<2?.62:1))});
  cord(m,Array.from({length:13},(_,i)=>{const w=i/8*TAU;return add(h,[Math.cos(w)*.046,-.122+i*.0015,Math.sin(w)*.046]);}),.009,{q,sides:3,dark:.6,raw:true});
  if(kind===1){
    const rows=[[.34,0],[.345,.012],[.235,.090],[.115,.172],[.001,.232]],at=add(h,[-.01,.045,.006]);
    lathe(m,'HR_weave',rows,{at,sides:20,wob:.035,seed:9,uv:(u,v)=>[u*3.2,lerp(.744,.632,v)],tint:(y,t,j)=>tone((.60+.30*noise(t*5,y*20,3))*(j===0?.7:1),1.02)});
    lathe(m,'HR_weave',[[.001,.205],[.12,.150],[.235,.070],[.335,-.004]],{at,sides:20,wob:.035,seed:9,uv:(u,v)=>[u*3.2,lerp(.744,.632,v)],tint:()=>[.24,.20,.15]});
  }else skin(m,'HR_hemp',14,3,(u,v)=>{const w=-u*TAU,r=[.116,.121,.105,.02][Math.round(v*3)],y=[-.005+.028*Math.cos(w-1.2),.045,.095,.132][Math.round(v*3)];return add(h,[Math.cos(w)*r,y,Math.sin(w)*r]);},{loop:true,uv:(p,u,v)=>[u*1.2,v*.3],tint:(p,u,v)=>mul([.98,.95,.86],.74+.22*noise(u*9,v*3,2))});
  return m;
}
// Sleeves are stiff with old rain: they turn with the arm.
function strawSleeve(kind,long,r0,r1,{hand=false}={}){
  const m=new Model(),q=rng(5450+kind*7+(hand?3:0));
  bundle(m,q,long+(hand?.05:.02),.046,.042,{belt:[hand?.86:.5],seed:21+kind});
  skin(m,'HR_hemp',11,5,(u,v)=>{const w=u*TAU,t=Math.max(0,v*1.25-.25),y=v===0?.072:lerp(.040,-long+(hand?.075:-.03),t),r=v===0?.018:lerp(r0,r1,t)*(1+.09*Math.sin(w*3+t*5+kind));return [Math.cos(w)*r,y,Math.sin(w)*r*.86];},{loop:true,uv:(p,u,v)=>[u*.5,v*.35+kind],tint:(p,u,v)=>mul(aged(kind,u,v*.4,3),v>.9?.66:1)});
  if(hand)ends(m,q,[0,-long+.03,0],[0,-1,.10],9,.19,.55);
  return m;
}
function strawLeg(kind,foot){
  const m=new Model(),q=rng(5550+kind*7+(foot?3:0));
  bundle(m,q,.399,foot?.066:.088,foot?.050:.066,{belt:foot?[.12,.84]:[.55],seed:31+kind+(foot?5:0),shade:.94});
  if(foot)ends(m,q,[0,-.33,0],[0,-1,.12],11,.095,1.25,.86);
  return m;
}
// What stays behind in the field: a post with a bar, and a turn of rope.
function strawPost(){
  const m=new Model(),q=rng(5650);
  pole(m,[[0,-.35,-.055],[.01,.7,-.06],[0,1.62,-.055]],.028,.022,{q,sides:7,dark:.86,step:.4});pole(m,[[-.70,1.335,-.075],[0,1.36,-.085],[.68,1.345,-.075]],.018,.015,{q,sides:6,dark:.82,step:.4});wind(m,q,[0,1.355,-.066],[1,.2,0],.040,{turns:4});
  return m;
}
// The whole man, to look at (kit/view.cjs through kit/build.mjs --only=straw_whole); the game never loads him.
export function strawWhole(kind,{arms=1.45,step=0}={}){
  const m=new Model(),core=strawCore(kind),put=(piece,at,o={})=>m.stand(piece,{at,...o});
  put(core.body,[0,.877,0]);put(strawHead(kind),[0,1.468,.014]);
  for(const s of [-1,1]){
    const a=s*arms;put(strawSleeve(kind,.289,.086,.078),[s*.176,1.356,0],{roll:a});put(strawSleeve(kind,.254,.078,.092,{hand:true}),[s*(.176+.289*Math.sin(arms)),1.356-.289*Math.cos(arms),0],{roll:a});
    const p=s*step;put(strawLeg(1,false),[s*.096,.877,0],{pitch:p});put(strawLeg(2,true),[s*.096,.877-.399*Math.cos(p),-.399*Math.sin(p)],{pitch:p});
  }
  const cloth=new Model();cloth.stand(core.cloth,{at:[0,.877,0]});return {body:m,cloth};
}
export const models={
  stook_v1:[()=>stook(1101,5),{mid:.45,far:.16}],
  stook_v2:[()=>stook(1202,6,{wide:.30}),{mid:.45,far:.16}],
  stook_v3:[()=>stook(1303,4,{row:true}),{mid:.42,far:.15}],
  rick:[rick,{mid:.45,far:.14}],
  scarecrow_v1:[()=>scarecrow(1),{mid:.55,far:.2}],
  scarecrow_v2:[()=>scarecrow(2),{mid:.55,far:.2}],
  jige_load:[jige,{mid:.5,far:.16}],
  mill:[mill,{reach:.8,mid:.42}],
  mill_wheel:[wheel,{mid:.6,far:.3}],
  mill_beam:[beamOfMill,{mid:.6,far:.3}],
  lunch:[lunch,{mid:.6,far:.25}],
  persimmon_v1:[()=>persimmon(8101),{reach:.7,mid:.42,far:.14}],
  persimmon_v2:[()=>persimmon(8202,{H:4.9,lean:-.20,limbs:4,fruit:86}),{reach:.7,mid:.42,far:.14}],
  gotgam:[gotgam,{mid:.5,far:.22}],
  straw_core_1:[()=>strawCore(1),{mid:.6,far:.3}],straw_core_2:[()=>strawCore(2),{mid:.6,far:.3}],
  straw_head_1:[()=>strawHead(1),{mid:.6,far:.3}],straw_head_2:[()=>strawHead(2),{mid:.6,far:.3}],
  straw_arm_1:[()=>strawSleeve(1,.289,.086,.078),{mid:.6,far:.3}],straw_arm_2:[()=>strawSleeve(2,.289,.086,.078),{mid:.6,far:.3}],
  straw_fore_1:[()=>strawSleeve(1,.254,.078,.092,{hand:true}),{mid:.6,far:.3}],straw_fore_2:[()=>strawSleeve(2,.254,.078,.092,{hand:true}),{mid:.6,far:.3}],
  straw_thigh:[()=>strawLeg(1,false),{mid:.6,far:.3}],straw_shin:[()=>strawLeg(2,true),{mid:.6,far:.3}],
  straw_post:[strawPost,{mid:.6,far:.3}],
};
