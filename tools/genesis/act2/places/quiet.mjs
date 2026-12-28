// Things met only by walking off the road: nobody asks after them, and the game
// says nothing about them.
import {add,beam,block,boulder,clamp,cord,coil,curve,dress,fbm,iron,jar,lathe,lerp,lighten,MeshoptSimplifier,mix,Model,noise,pole,range,rng,rope,round,sheet,smooth,stoneTint,sweep,TAU,turner,unit,woods} from './lib.mjs';
import {largest,meshField,Wood} from '../../../rebirth/map-m1/hero/sdf.mjs';
import {bowl,folded} from './works.mjs';

const hemp=[.70,.73,.72],ash=(p,n)=>{const g=.16+.26*noise(p[0]*9,p[1]*9,p[2]*9);return [g,g*.97,g*.94];};
// ------------------------------------------------------------- 숨어 살던 자리
// Straw laid for two to sleep on, a cloth folded where a head lay, a ring of
// stones with the fire long out, and a small bowl beside the big one.
export function hideaway(){
  const m=new Model(),q=rng(2101);
  for(let i=0;i<110;i++){const x=-.62+q.in(-.78,.78),z=-.18+q.in(-.52,.52),a=q.in(-.5,.5)+(q()<.2?1.3:0),l=q.in(.20,.42),e=1-Math.max(Math.abs(x+.62)/.86,Math.abs(z+.18)/.60)**3;if(e<.1)continue;const y=.012+.075*e*q.in(.5,1.1);
    cord(m,q,[[x-Math.cos(a)*l,Math.max(.006,y-.03),z-Math.sin(a)*l],[x,y,z],[x+Math.cos(a)*l,Math.max(.006,y-.025),z+Math.sin(a)*l]],q.in(.008,.014),{sides:4,step:.2,tint:[.62,.58,.47],dark:q.in(.62,1)});}
  // The mat over it, one corner turned up, worn through where two backs lay.
  sheet(m,(u,v)=>{const x=lerp(-1.36,.10,u),z=lerp(-.60,.26,v),dip=Math.exp(-(((u-.5)/.33)**2))*(.5+.5*Math.cos((v-.5)*TAU*2));return [x,.088-.030*dip+.012*noise(x*5,z*5,3)+.16*smooth(u+v,1.72,2),z-.10*smooth(u+v,1.75,2)];},{nu:14,nv:10,name:'A2_straw',tint:(u,v)=>{const g=(.62+.3*noise(u*9,v*7,2))*(1-.3*Math.exp(-(((u-.5)/.3)**2)));return [g*1.25,g*.98,g*.66];},scale:[.9,1.4],flip:true});
  folded(m,q,[-1.12,.085,-.36],.22,.36,.24,.085,[.52,.55,.58]);folded(m,q,[-1.10,.085,.02],-.16,.25,.18,.060,[.72,.62,.52]);
  // The fire: nine stones, black inside, half burnt ends pointing in.
  const F=[.92,0,.12];for(let i=0;i<9;i++){const a=i/9*TAU+q.in(-.12,.12);boulder(m,2110+i,add(F,[Math.cos(a)*.36,.05,Math.sin(a)*.34]),[q.in(.09,.14),q.in(.07,.10),q.in(.08,.12)],{moss:.12,dark:.62});}
  sheet(m,(u,v)=>{const a=-u*TAU,r=.30*v;return add(F,[Math.cos(a)*r,.045-.03*v+.012*noise(Math.cos(a)*r*20,Math.sin(a)*r*20,1),Math.sin(a)*r]);},{nu:16,nv:4,name:'A2_clay',tint:(u,v)=>{const g=.10+.42*noise(u*14,v*4,5)*(1-v*.5);return [g,g,g*1.02];},scale:[.6,.4]});
  for(const [a,l] of [[.4,.40],[1.9,.34],[3.3,.44],[4.9,.30]])pole(m,q,[add(F,[Math.cos(a)*(l+.06),.105,Math.sin(a)*(l+.06)]),add(F,[Math.cos(a)*l*.5,.075,Math.sin(a)*l*.5]),add(F,[Math.cos(a)*.05,.05,Math.sin(a)*.05])],.028,.016,{kind:'grey',sides:6,dark:.26,knots:.2,step:.12});
  bowl(m,q,[.40,.0,.42],.085,.060,{name:'A2_ceramic',tint:[.95,.88,.78]});bowl(m,q,[.56,.0,.50],.055,.040,{name:'A2_ceramic',tint:[1.05,.98,.86]});
  // A water jar with a cloth over it, and a child's top that stopped here.
  jar(m,q,[1.28,-.01,-.42],.46,{dark:.72,lid:false});sheet(m,(u,v)=>{const a=-u*TAU,r=.155*v;return [1.28+Math.cos(a)*r,.462-(v>.85?.05*(v-.85)/.15:0)+.012*Math.sin(a*5)*v,-.42+Math.sin(a)*r];},{nu:16,nv:6,tint:()=>[.60,.57,.50],scale:[.5,.2]});
  {const t=turner(.6,0,1.05);lathe(m,'A2_wood',[.18,.03,.60],[[.001,-.035],[.012,-.022],[.032,.006],[.034,.020],[.012,.030],[.001,.032]],{sides:12,tilt:t,uv:u=>[woods.brown[0]+u*.2,.3],tint:()=>[.95,.70,.48]});}
  return {body:m};
}
// ---------------------------------------------------------------- 두 바퀴째
// Little cairns, each one lap of the wood, a strip of the same cloth in each.
const small=(m,q,x,z,k,n)=>{let y=-.03;for(let i=0;i<n;i++){const s=k*lerp(1,.42,i/Math.max(1,n-1)),h=s*q.in(.36,.52);boulder(m,2200+Math.round(x*70+z*31)+i,[x+q.in(-.03,.03)*k*3,y+h*.82,z+q.in(-.03,.03)*k*3],[s,h,s*q.in(.8,1)],{moss:i?.12:.55,dark:q.in(.70,1.02),flat:.4});y+=h*1.52;}return y;};
const strip=(m,q,at,a,l,w=.05,tint=[.92,.90,.83])=>sheet(m,(u,v)=>{const d=[Math.cos(a),0,Math.sin(a)],s=[-d[2],0,d[0]],t=v*l;return add(add(add(at,d,.02+t*.62),s,(u-.5)*w*(1-.2*v)+.02*Math.sin(v*6+a)),[0,1,0],-.72*t*t/l-.01+.012*Math.sin(v*11+a*3));},{nu:2,nv:7,tint:(u,v)=>{const g=.95-.25*v;return tint.map(c=>c*g);},scale:[.4,1.2]});
export function tally(){
  const m=new Model(),q=rng(2202);
  for(const [x,z,k,n,a,l] of [[-1.35,.10,.20,4,.5,.34],[-.72,-.22,.23,5,.9,.38],[-.05,.02,.19,4,.7,.30],[.55,-.28,.24,5,.4,.42],[1.18,-.04,.18,3,.8,.27]]){const y=small(m,q,x,z,k,n);strip(m,q,[x,y*.70,z+.05],a,l);}
  // The last one was never finished: a base, and the stone meant to go on it.
  small(m,q,1.62,.44,.20,1);boulder(m,2290,[1.30,.05,.62],[.13,.07,.11],{moss:.2,flat:.4});strip(m,q,[1.50,.12,.52],2.0,.30);
  return {body:m};
}
export function tallyOne(){const m=new Model(),q=rng(2240),y=small(m,q,0,0,.20,4);strip(m,q,[0,y*.72,.05],1.2,.34);for(const [x,z] of [[.30,.16],[-.24,.22]])boulder(m,2246+Math.round(x*9),[x,.02,z],[.09,.05,.08],{moss:.5});return {body:m};}

// ---------------------------------------------------------------- 작은 부처들
// Sitting figures as high as a forearm. `done` 1: worn smooth by hands; lower: the
// chisel stopped earlier, and more of the block is still there.
const S=4;
export function figure(m,seed,at,h,{done=1,yaw=0,moss=.12,dark=1,lean=0,headless=false,tris=620}={}){
  const q=rng(seed),k=S*h,L=(pts,b=.05)=>({pts:curve(pts,.03).map(p=>p.map(v=>v*S)),tiles:1,k:b*S}),both=(f,b)=>[1,-1].map(s=>L(f(s),b)),thick=1+.22*(1-done);
  const strands=[L([[0,.10,-.02,.17],[0,.30,-.02,.165*thick],[0,.48,-.02,.150*thick],[0,.60,-.01,.085*thick]],.06),L([[-.36,.085,.10,.085],[-.20,.10,.20,.10],[0,.095,.23,.095],[.20,.10,.20,.10],[.36,.085,.10,.085]],.05),L([[-.21,.10,-.02,.13],[.21,.10,-.02,.13]],.07),L([[-.185,.515,-.02,.078*thick],[0,.56,-.02,.085],[.185,.515,-.02,.078*thick]],.05),
    ...both(s=>[[s*.215,.50,-.01,.070*thick],[s*.265,.35,.03,.062*thick],[s*.17,.225,.15,.052*thick],[0,.195,.205,.046]],.03)];
  if(!headless)strands.push(L([[0,.70,.005,.100*thick],[0,.77,.010,.108*thick],[0,.83,0,.098*thick]],.03),L([[0,.905,-.015,.050*thick],[0,.93,-.015,.040*thick]],.03));
  if(done>.8&&!headless)strands.push(...both(s=>[[s*.108,.79,-.005,.018],[s*.112,.70,.0,.020]],.02));
  const wear=(x,y,z,r)=>{const e=fbm(x*2.2+seed,y*2.2,z*2.2,3)-.5;return e*lerp(.34,.07,done)+(done<.6?.10*(Math.floor((y+x*.2)*2.4+noise(x,y,z)*1.2)%2):0)*(1-done);};
  const field=new Wood(strands,{relief:wear}),raw=largest(meshField((x,y,z,l)=>field.distance(x,y,z,l),(p,r)=>field.near(p,r),[[-.62*S,-.14*S,-.42*S],[.62*S,1.08*S,.46*S]],.085));
  const [index]=MeshoptSimplifier.simplify(raw.index,raw.position,3,Math.min(raw.index.length,tris*3),.02),map=new Map(),pts=[],faces=[];
  for(let i=0;i<index.length;i+=3)faces.push([0,1,2].map(j=>{const v=index[i+j];if(!map.has(v)){map.set(v,pts.length);pts.push([0,1,2].map(a=>raw.position[v*3+a]/S*h));}return map.get(v);}));
  const r=turner(yaw,0,lean),bright=done>.8?1.22:1;
  dress(m,'A2_stone',{pts,faces},{at:p=>add(at,r(p)),direct:r,scale:1.1,shift:[q()*3,q()*3],tint:stoneTint(q,{moss,dark:dark*bright,warm:done>.8?.02:-.02})});
}
const seat=(m,q,x,z,w,d,h=.10)=>block(m,q,[x,h/2-.03,z],[w,h/2+.03,d],{yaw:q.in(-.12,.12),bevel:.25,chips:5,n:[2,1,2],moss:.12,dark:q.in(.74,.95)});
// Finished ones, on their seats, a shell of oil before two of them.
export function smallBuddhas(){
  const m=new Model(),q=rng(2301);
  for(const [i,[x,z,h,y]] of [[-1.02,.04,.58,.06],[-.36,-.10,.70,-.03],[.36,.02,.62,.05],[1.03,-.06,.54,-.05]].entries()){seat(m,q,x,z,h*.50,h*.42);figure(m,2310+i,[x,.095,z],h,{yaw:y,done:1});}
  bowl(m,q,[-.36,.0,.44],.062,.036,{name:'A2_ceramic',tint:[.9,.85,.78]});bowl(m,q,[.40,.0,.50],.055,.034,{name:'A2_ceramic',tint:[.86,.82,.76]});
  return {body:m};
}
// Where the chisel stopped: one all but done, one with no more than shoulders, a
// block with a line drawn round it, chips where they fell.
export function smallBuddhasRough(){
  const m=new Model(),q=rng(2340);
  figure(m,2341,[-.98,.0,.02],.62,{done:.72,yaw:.10,dark:.95});figure(m,2342,[-.22,.0,-.08],.66,{done:.42,yaw:-.08,dark:.92});figure(m,2343,[.48,.0,.05],.64,{done:.20,headless:true,yaw:.05,dark:.9});
  block(m,q,[.38+.02,.50,.02],[.16,.17,.15],{yaw:.2,bevel:.3,rough:.05,chips:6,n:[2,2,2],dark:.95});
  block(m,q,[1.16,.30,-.02],[.27,.34,.23],{yaw:-.12,bevel:.18,rough:.05,chips:8,n:[2,3,2],dark:.95});
  for(let i=0;i<17;i++){const x=q.in(-1.1,1.4),z=q.in(.28,.62),s=q.in(.022,.055);boulder(m,2360+i,[x,s*.25,z],[s,s*.42,s*.8],{moss:0,dark:1.1,level:1,flat:.3});}
  iron(m,q,[[.92,.03,.46],[1.10,.035,.40]],.028,.024,{dark:1.2});
  return {body:m};
}

// ---------------------------------------------------------------- 넷이 앉던 상
export function setTable(){
  const m=new Model(),q=rng(2401),y=.27;
  for(let i=0;i<4;i++)beam(m,q,[-.50,y,-.285+i*.19],[.50,y,-.285+i*.19],.186,.028,{kind:'brown',dark:.78,step:.3,hewn:.01,warp:.002});
  for(const z of [-.385,.385])beam(m,q,[-.52,y+.012,z],[.52,y+.012,z],.030,.050,{kind:'brown',dark:.70,warp:.002});for(const x of [-.515,.515])beam(m,q,[x,y+.012,-.385],[x,y+.012,.385],.030,.050,{kind:'brown',dark:.70,warp:.002});
  for(const [x,z] of [[-.42,-.29],[.42,-.29],[-.42,.29],[.42,.29]])beam(m,q,[x*1.06,-.02,z*1.08],[x,y-.01,z],.060,.055,{kind:'brown',dark:.68,up:[0,0,1]});
  const t=y+.014,clay=[.98,.94,.84];
  // Four bowls turned mouth down, as for a meal still to come; four spoons.
  for(const [x,z,a] of [[-.31,-.20,0],[.31,-.20,.2],[-.31,.21,.1],[.31,.21,-.1]]){const f=p=>[p[0],.052-p[1],-p[2]];lathe(m,'A2_ceramic',[x,t,z],[[.072,0],[.070,.020],[.050,.044],[.034,.050],[.032,.058],[.001,.056]],{sides:20,uv:u=>[u,.58],tint:p=>{const v=.72+.35*noise(p[0]*14,p[1]*14,p[2]*14);return clay.map(c=>c*v);}});
    iron(m,q,[[x+.10,t+.006,z-.06],[x+.105,t+.008,z+.02]],.010,.004,{up:[0,1,0],dark:1.5});iron(m,q,[[x+.105,t+.007,z+.02],[x+.107,t+.006,z+.055]],.026,.005,{up:[0,1,0],dark:1.5});}
  jar(m,q,[0,t,.0],.20,{dark:.9});
  // Four round mats, one smaller than the rest.
  for(const [x,z,r] of [[-.98,0,.24],[.98,.02,.24],[-.04,-.72,.24],[.06,.74,.17]]){for(let k=0;k<5;k++)rope(m,q,coil([x,.018,z],[x,.019,z],r*(k+1)/5.2,1,18),r*.105,{strands:1,sides:5,tint:[.80,.76,.62],dark:q.in(.62,.85)});}
  return {body:m};
}
// ------------------------------------------------------------- 흘려보낸 등잔
// A lamp in a shell, on a chip of bark, set on water. Flame on its own.
export function sentLamp(){
  const m=new Model(),flame=new Model(),q=rng(2501);
  sheet(m,(u,v)=>{const x=lerp(-.17,.17,u),z=lerp(-.105,.105,v)*(1-.35*Math.abs(2*u-1)**3);return [x,.020+.030*(2*v-1)**2+.012*(2*u-1)**2+.006*noise(x*30,z*30,1),z];},{nu:10,nv:6,name:'A2_bark',tint:(u,v)=>{const g=.62+.4*noise(u*8,v*8,2);return [g,g*.92,g*.82];},scale:[.5,.3],flip:true});
  sheet(m,(u,v)=>{const x=lerp(-.17,.17,u),z=lerp(-.105,.105,v)*(1-.35*Math.abs(2*u-1)**3);return [x,.004+.030*(2*v-1)**2+.012*(2*u-1)**2,z];},{nu:10,nv:6,name:'A2_bark',tint:()=>[.40,.36,.32],scale:[.5,.3]});
  bowl(m,q,[0,.022,0],.052,.030,{name:'A2_ceramic',tint:[1.0,.90,.74],sides:16});
  lathe(m,'A2_ceramic',[0,.022,0],[[.044,.022],[.001,.022]],{sides:14,uv:u=>[u*.3,.585],tint:()=>[.95,.66,.30]});
  cord(m,q,[[-.012,.044,.004],[.020,.047,.010],[.047,.056,.014]],.0035,{dark:.4,sides:4,step:.02});
  lathe(flame,'A2_flame',[.049,.056,.015],[[.001,0],[.0095,.014],[.0115,.028],[.0065,.050],[.001,.076]],{sides:8,uv:u=>[u,.5]});
  return {body:m,flame};
}
// ---------------------------------------------------------------- 부러진 고정쇠
// Ten pins on a strip of sacking, laid by size and by how they broke.
export function failedPins(){
  const m=new Model(),q=rng(2601);
  sheet(m,(u,v)=>{const x=lerp(-.98,.98,u),z=lerp(-.30,.30,v);return [x,.012+.008*noise(x*6,z*6,1),z+.02*Math.sin(x*3)];},{nu:18,nv:5,tint:(u,v)=>{const g=.46+.26*noise(u*12,v*5,3);return [g,g*.92,g*.78];},scale:[2.6,.9],flip:true});
  for(let i=0;i<10;i++){
    const x=-.86+i*.191+q.in(-.012,.012),l=.17+q.in(0,.05),w=.050+q.in(-.006,.008),y=.020+w/2,kind=i%5,a=q.in(-.05,.05),P=(s,o=0,h=0)=>[x+a*s+o,y+h,s];
    const head=()=>iron(m,q,[P(-l-.028),P(-l+.028)],w*1.9,w*1.5,{dark:1.15});
    if(kind===0){head();iron(m,q,[P(-l),P(-l*.2),P(l)],w,w,{dark:1.1});}
    else if(kind===1){head();iron(m,q,[P(-l),P(-l*.1),P(l*.5,.03),P(l,.085)],w,w,{dark:1.05,step:.06});}
    else if(kind===2){head();iron(m,q,[P(-l),P(.01)],w,w);iron(m,q,[P(.055,.012),P(l,.03)],w,w,{dark:1.3});}
    else if(kind===3){head();iron(m,q,[P(-l),P(l*.4)],w,w);for(const s of [-1,1])iron(m,q,[P(l*.4,s*.012),P(l,s*.036)],w*.46,w,{dark:1.3});}
    else{iron(m,q,[P(-l*.8),P(l)],w,w,{dark:.95});iron(m,q,[P(-l-.05,.05,-.006),P(-l+.01,.055,-.006)],w*1.9,w*1.4,{dark:1.2});}
  }
  return {body:m};
}
// ---------------------------------------------------------------- 혀를 뺀 종들
// Seven little bells on a bar. `tongues` lie in a row on the board below; `inside`
// they hang where they belong.
export function bellRack(){
  const body=new Model(),tongues=new Model(),inside=new Model(),q=rng(2701),Y=1.28;
  for(const s of [-1,1]){pole(body,q,[[s*.94,-.08,-.02],[s*.92,.7,.01],[s*.90,1.46,0]],.050,.042,{kind:'grey',sides:8,dark:.72});beam(body,q,[s*.92,.03,-.30],[s*.92,.03,.34],.10,.09,{kind:'grey',dark:.66});pole(body,q,[[s*.92,.06,.26],[s*.915,.42,.03]],.024,.022,{kind:'grey',sides:6,dark:.7});}
  beam(body,q,[-1.06,Y+.06,0],[1.06,Y+.055,0],.075,.085,{kind:'brown',dark:.70});beam(body,q,[-.90,.20,.06],[.90,.20,.06],.30,.034,{kind:'grey',dark:.80,hewn:.02});for(const s of [-1,1])beam(body,q,[s*.80,-.02,.06],[s*.80,.19,.06],.07,.22,{up:[0,0,1],kind:'grey',dark:.66});
  for(let i=0;i<7;i++){
    const x=-.75+i*.25,h=.22-.012*i,r=h*.40,y=Y-.10-h,green=p=>{const g=.5+.5*noise(p[0]*9,p[1]*9,p[2]*9),k=smooth(g,.35,.72);return mix([1.0,.86,.52],[.36,.66,.52],k).map(c=>c*(.55+.35*g));};
    rope(body,q,[[x-.02,Y+.10,0],[x,Y-.01,.045],[x+.004,y+h+.02,0]],.007,{strands:1,sides:4,tint:hemp});
    lathe(body,'A2_brass',[x,y,0],[[r*1.02,0],[r*1.05,h*.06],[r*.98,h*.12],[r*.93,h*.5],[r*.82,h*.80],[r*.5,h*.96],[.001,h]],{sides:18,uv:u=>[u,.5],tint:green});
    lathe(body,'A2_brass',[x,y,0],[[r*1.02,0],[r*.86,h*.10],[r*.80,h*.55],[r*.5,h*.86],[.001,h*.9]].reverse(),{sides:18,uv:u=>[u,.5],tint:()=>[.10,.09,.06]});
    lathe(body,'A2_brass',[x,y+h,0],[[.014,-.004],[.016,.012],[.010,.026],[.001,.028]],{sides:8,uv:u=>[u,.5],tint:green});
    const t=(M,P)=>{iron(M,q,[P(0),P(h*.62)],.010,.010,{ring:round(6),dark:.9,step:.1});lathe(M,'A2_iron',P(h*.70),[[.001,-.022],[.018,-.010],[.018,.010],[.001,.022]],{sides:9,uv:u=>[u*.1,.4],tint:()=>[1,.95,.9]});};
    const bend=q.in(-.05,.05);t(tongues,k=>[x+bend*k,.236,-.03+k*.9]);t(inside,k=>[x,y+h*.86-k,0]);
  }
  return {body,tongues,inside};
}
export default {
  hideaway:{make:hideaway,bake:{reach:.30,floor:.20}},tally:{make:tally,bake:{reach:.28}},'tally-one':{make:tallyOne,bake:{reach:.28}},
  'small-buddhas':{make:smallBuddhas,bake:{reach:.30}},'small-buddhas-rough':{make:smallBuddhasRough,bake:{reach:.30}},
  'set-table':{make:setTable,bake:{reach:.26,floor:.20}},'sent-lamp':{make:sentLamp,bake:{reach:.08,floor:.25,ground:false}},
  'failed-pins':{make:failedPins,bake:{reach:.10}},'bell-rack':{make:bellRack,bake:{reach:.30}},
};
