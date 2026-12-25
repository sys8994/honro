// 14장 · a village under the rock. No rain falls here and no sun: roofs are slate
// and board weighed down by habit, walls are what the digging left, and one window
// in each house has somebody behind it.
import {add,beam,bent,clayPanel,block,boulder,clamp,coil,cord,cross,door,dryWall,fbm,hoop,iron,jar,lathe,lerp,len,mix,Model,moss,mul,noise,pole,range,rng,rope,round,sheet,shingles,smooth,sub,sweep,TAU,turner,unit,window,woods} from './lib.mjs';

const mud=[.60,.57,.52];
const hemp=[.70,.73,.72];
// Rafters and roof planes over a ridge along x. half: eave distance from the ridge.
function gable(body,roof,q,{x0,x1,ridge,eave,front,back,name,size,row,over,thick,sag=.05,moss:green=.1,dark=1,weights=6,ends=.32}){
  const L=x1-x0+2*ends;
  for(const [s,z] of [[1,front],[-1,back]]){
    const n=Math.max(4,Math.round(L/.62));for(let i=0;i<n;i++){const x=lerp(x0-ends+.10,x1+ends-.10,i/(n-1))+q.in(-.04,.04);pole(body,q,[[x,ridge-.05,0],[x+q.in(-.03,.03),eave-.055,s*z]],.052,.044,{kind:'brown',sides:7,dark:.62});}
    // Boards closing the underside.
    const o=s>0?[x0-ends,eave,z+.10]:[x1+ends,eave,-z-.10],x=[s,0,0],top=[o[0],ridge+.02,s*.02],S=unit(sub(top,o)),run=len(sub(top,o)),nn=unit(cross(S,x)),N=nn[1]<0?mul(nn,-1):nn;
    for(let k=0;k<3;k++){const a=add(o,S,run*(k+.5)/3);beam(body,q,add(a,N,-.005),add(add(a,x,L),N,-.005),run/3*.99,.03,{up:N,kind:'brown',dark:.52,step:1.2});}
    shingles(roof,q,{o:add(o,N,.012),x,s:S,width:L,run,row,over,size,thick,name,sag:sag*.6,lift:sag*.6,moss:green,dark});
    for(let k=0;k<weights;k++){const u=q.in(.08,.92)*L,v=q.in(.12,.82)*run,p=add(add(add(o,x,u),S,v),N,thick*3.1);boulder(roof,Math.round(q()*900),p,[q.in(.10,.16),q.in(.06,.09),q.in(.09,.13)],{dark:q.in(.8,1.1),level:1,moss:green});}
  }
  // Ridge: long slabs or a log bound down.
  if(name==='slate'){let x=x0-ends;while(x<x1+ends-.05){const w=Math.min(q.in(.5,.95),x1+ends-x);for(const s of [-1,1])block(roof,q,[x+w/2,ridge+.115,s*.13],[w/2*.98,.028,.19],{pitch:s*.42,bevel:.3,chips:3,n:[2,1,1],faces:26,moss:green,dark:q.in(.52,.74)*dark});x+=w;}}
  else {for(const s of [-1,1])beam(roof,q,[x0-ends-.05,ridge+.13,s*.12],[x1+ends+.05,ridge+.13,s*.12],.27,.045,{up:unit([0,1,s*.45]),kind:'grey',dark:.85,step:.6});pole(roof,q,[[x0-ends,ridge+.20,0],[(x0+x1)/2,ridge+.17,.02],[x1+ends,ridge+.20,0]],.06,.05,{kind:'grey',dark:.8,sides:7});for(const t of [.12,.5,.88]){const x=lerp(x0,x1,t);rope(roof,q,range(12,i=>{const a=lerp(-.5,Math.PI+.5,i/11);return [x+.02*Math.sin(i),ridge+.17+Math.sin(a)*.10,Math.cos(a)*.17];}),.017,{strands:2,sides:4,tint:hemp});}}
}
const threshold=(m,q,x,z,w=.62)=>{block(m,q,[x,.07,z],[w,.10,.27],{bevel:.18,chips:5,dark:.92});};
// 집 가: low and long, slate over dry stone. The window beside the door is lit.
export function houseA(){
  const body=new Model(),roof=new Model(),win=new Model(),q=rng(1401),X=2.15,F=1.35,B=1.30,H=1.92;
  const doorAt=-.62,winAt=.92,hole=(x,y)=>Math.abs(x-(doorAt+X))<.56&&y<1.80||Math.abs(x-(winAt+X))<.55&&y>.86&&y<1.60;
  dryWall(body,q,[-X,0,F],[X,0,F],{height:H,thick:.40,blind:true,size:[.24,.66],moss:.08,dark:.80,skip:hole,warm:.04,clay:mud});
  dryWall(body,q,[X,0,-B],[-X,0,-B],{height:H,thick:.40,blind:true,size:[.30,.80],moss:.12,dark:.78,clay:mud});
  for(const s of [-1,1])dryWall(body,q,s>0?[X,0,F]:[-X,0,-B],s>0?[X,0,-B]:[-X,0,F],{height:H+.98,thick:.40,blind:true,size:[.27,.72],moss:.10,dark:.80,clay:mud,top:t=>H+.92*(1-Math.abs(t-.5)*2)});
  // Clay behind the openings; timber round them; a lintel that has settled.
  beam(body,q,[doorAt-.78,1.86,F+.06],[doorAt+.80,1.83,F+.06],.30,.17,{up:[0,0,1],kind:'grey',dark:.72,hewn:.05});beam(body,q,[winAt-.76,1.66,F+.08],[winAt+.74,1.68,F+.08],.24,.15,{up:[0,0,1],kind:'grey',dark:.74,hewn:.05});
  door(body,q,[doorAt,.08,F+.05],0,.86,1.62,{boards:4,dark:.66,kind:'brown'});window(body,win,q,[winAt,1.22,F+.09],0,.80,.62,{bars:[5,3],dark:.62});
  beam(body,q,[winAt-.62,.82,F+.19],[winAt+.62,.82,F+.19],.20,.06,{kind:'grey',dark:.82});
  beam(body,q,[-X-.05,H+.06,F+.02],[X+.05,H+.06,F+.02],.20,.20,{kind:'grey',dark:.7,step:.5});beam(body,q,[-X-.05,H+.06,-B],[X+.05,H+.06,-B],.20,.20,{kind:'grey',dark:.7,step:.5});
  pole(body,q,[[-X-.38,H+.86,0],[0,H+.82,0],[X+.38,H+.86,0]],.11,.10,{kind:'grey',dark:.7,sides:9});
  gable(body,roof,q,{x0:-X,x1:X,ridge:H+.98,eave:H-.04,front:F+.52,back:B+.42,name:'slate',size:[.30,.62],row:.40,over:.26,thick:.040,sag:.05,moss:.10,dark:.92,weights:5});
  threshold(body,q,doorAt,F+.52);
  // What the day left by the door: a jar, wood split small, a broom, shoes.
  jar(body,q,[-1.72,0,F+.52],.64,{dark:.85});jar(body,q,[-1.30,0,F+.46],.40,{dark:.8,fat:1.12});
  for(let i=0;i<17;i++){const r=i<7?0:i<12?1:2,k=i-(r?r>1?12:7:0),x=1.02+k*.155+r*.07+q.in(-.01,.01);pole(body,q,[[x,.085+r*.135,F+.24],[x+q.in(-.02,.02),.085+r*.135,F+.70]],.070,.068,{kind:'brown',sides:7,dark:q.in(.85,1.15),step:.6});}
  pole(body,q,[[.08,.05,F+.44],[.03,1.12,F+.27]],.014,.011,{kind:'brown',sides:5});for(let i=0;i<12;i++){const a=i/12*TAU;cord(body,q,[[.075,.40,F+.40],[.085+Math.cos(a)*.03,.22,F+.42+Math.sin(a)*.03],[.09+Math.cos(a)*.085,.02,F+.45+Math.sin(a)*.06]],.007,{sides:4,dark:.85});}
  return {body,roof,window:{model:win,at:[winAt,1.22,F+.09]}};
}
// 집 나: built against the slope of something; a deep eave over a work porch.
export function houseB(){
  const body=new Model(),roof=new Model(),win=new Model(),q=rng(1402),X=1.75,F=1.05,B=1.35,H=2.05;
  dryWall(body,q,[-X,0,-B],[-X,0,F],{height:H,thick:.42,blind:true,size:[.27,.72],dark:.82,moss:.08,top:t=>H+.75*Math.min(1,(1-Math.abs(t-.52)*2)*1.1)});
  dryWall(body,q,[X,0,F],[X,0,-B],{height:H,thick:.42,blind:true,size:[.27,.72],dark:.80,moss:.08,top:t=>H+.75*Math.min(1,(1-Math.abs(t-.52)*2)*1.1)});
  dryWall(body,q,[X,0,-B],[-X,0,-B],{height:H,thick:.40,blind:true,size:[.28,.76],dark:.78,moss:.1});
  // Front of posts and boards on a stone foot; window left, door right.
  const winAt=-.68,doorAt=.86;dryWall(body,q,[-X+.18,0,F],[.32,0,F],{height:.74,thick:.36,blind:true,size:[.25,.62],dark:.82});
  for(const x of [-X+.14,.30,X-.12])beam(body,q,[x,0,F],[x,H,F],.17,.17,{up:[0,0,1],kind:'grey',dark:.76,step:.5});
  beam(body,q,[-X+.1,.80,F+.02],[.32,.80,F+.02],.13,.20,{up:[0,1,0],kind:'grey',dark:.76});for(const y of [1.90])beam(body,q,[-X,y,F],[X,y,F],.17,.17,{up:[0,0,1],kind:'grey',dark:.72,step:.5});
  clayPanel(body,q,[-X+.2,0,F+.02],[.24,0,F+.02],.86,1.84,[0,0,1],{hole:(c,y)=>Math.abs(c[0]-winAt)<.36&&Math.abs(y-1.35)<.26});for(const x of [-1.22,-.14])beam(body,q,[x,.88,F+.035],[x,1.84,F+.035],.075,.07,{up:[0,0,1],kind:'grey',dark:.7});clayPanel(body,q,[.36,0,F+.02],[X-.18,0,F+.02],1.70,1.84,[0,0,1]);
  window(body,win,q,[winAt,1.35,F+.03],0,.78,.64,{bars:[6,2],dark:.62});door(body,q,[doorAt,.06,F+.01],0,.80,1.68,{boards:3,dark:.62,kind:'grey',frame:.09});
  // Porch: two leaning posts, a plate, a plank floor on stones.
  const E=F+1.15;for(const x of [-X+.02,X-.05]){block(body,q,[x,.05,E],[.20,.11,.18],{bevel:.3});pole(body,q,[[x,.12,E],[x+.02,1.0,E],[x*.985,1.80,E]],.082,.070,{kind:'grey',sides:9,dark:.80,knots:.16});}
  pole(body,q,[[-X-.30,1.86,E],[0,1.82,E],[X+.30,1.86,E]],.080,.075,{kind:'grey',sides:8,dark:.76});
  for(let i=0;i<4;i++){const z=F+.30+i*.17;beam(body,q,[-X+.12,.40+.004*(i%2),z],[.34,.40,z],.163,.045,{kind:i%2?'grey':'brown',dark:q.in(.72,.92),step:.5});}for(const x of [-X+.3,.12])for(const z of [F+.34,F+.76])block(body,q,[x,.17,z],[.13,.20,.10],{bevel:.25,n:[2,2,1]});
  // One long pitch forward, a short one behind, boards held by poles and stones.
  gable(body,roof,q,{x0:-X,x1:X,ridge:H+.86,eave:H-.30,front:E+.32,back:B+.40,name:'board',size:[.17,.32],row:.58,over:.42,thick:.032,sag:.07,moss:.06,dark:.95,weights:9});
  for(const t of [.30,.70]){const z=(E+.32)*(1-t)+.02,y=lerp(H-.30,H+.86,t)+.135;pole(roof,q,[[-X-.34,y,z],[0,y-.05,z],[X+.36,y,z]],.034,.030,{kind:'grey',sides:6,dark:.9});}
  // Work left on the porch: sieve, coiled straw rope, a mat, a hanging line of herbs.
  bent(body,q,range(23,i=>{const a=i/22*TAU;return [-.35+Math.cos(a)*.21,.455,F+.58+Math.sin(a)*.21];}),[0,1,0],.075,.010,{kind:'brown',dark:1.1});sheet(body,(u,v)=>{const a=u*TAU;return [-.35+Math.cos(a)*.205*v,.435,F+.58+Math.sin(a)*.205*v];},{nu:18,nv:2,name:'A2_straw',tint:()=>[.72,.72,.66],scale:[3,.0],flip:true});
  rope(body,q,range(49,i=>{const a=i/12*TAU,k=i/12;return [-1.12+Math.cos(a)*(.16-.01*(k%2)),.445+.030*k,F+.52+Math.sin(a)*(.16-.01*(k%2))];}),
.021,{strands:1,sides:5,step:.10});
  cord(body,q,[[-X+.05,1.62,E-.04],[-.4,1.50,E-.03],[.9,1.53,E-.03],[X-.08,1.62,E-.04]],.007);for(let i=0;i<9;i++){const x=-1.25+i*.30,y=1.52+.10*((x/1.7)**2);for(let k=0;k<4;k++){const a=k*1.6+i;cord(body,q,[[x,y,E-.03],[x+Math.cos(a)*.045,y-q.in(.22,.33),E-.03+Math.sin(a)*.04]],.014,{sides:4,step:.2,tint:i%3?[.52,.55,.36]:[.62,.44,.28]});}}
  jar(body,q,[1.42,0,F+.45],.52,{dark:.86});threshold(body,q,doorAt,F+.42,.50);
  return {body,roof,window:{model:win,at:[winAt,1.35,F+.03]}};
}
// 집 다: two rooms high, narrow, the upper one of timber where the light sits.
export function houseC(){
  const body=new Model(),roof=new Model(),win=new Model(),q=rng(1403),X=1.55,F=1.25,B=1.25,H=1.95,U=3.62,O=.30;
  const doorAt=.42,hole=(x,y)=>Math.abs(x-(doorAt+X))<.56&&y<1.76;
  dryWall(body,q,[-X,0,F],[X,0,F],{height:H,thick:.46,blind:true,size:[.26,.72],dark:.80,moss:.10,skip:hole});dryWall(body,q,[X,0,-B],[-X,0,-B],{height:H,thick:.46,blind:true,size:[.32,.84],dark:.78,moss:.10});
  for(const s of [-1,1])dryWall(body,q,s>0?[X,0,F]:[-X,0,-B],s>0?[X,0,-B]:[-X,0,F],{height:H,thick:.46,blind:true,size:[.28,.76],dark:.80,moss:.10});
  beam(body,q,[doorAt-.80,1.82,F+.09],[doorAt+.82,1.84,F+.09],.32,.17,{up:[0,0,1],kind:'grey',dark:.72,hewn:.05});door(body,q,[doorAt,.08,F+.06],0,.84,1.58,{boards:4,dark:.64,kind:'grey'});threshold(body,q,doorAt,F+.54);
  // Floor joists carry the upper room out over the street.
  for(let i=0;i<6;i++){const x=lerp(-X+.05,X-.05,i/5);beam(body,q,[x,H+.09,-B-.10],[x,H+.09,F+O+.22],.15,.17,{kind:'grey',dark:.72,step:.7});}
  const z1=F+O,z0=-B+.02,y0=H+.20;for(const z of [z1,z0])beam(body,q,[-X-.16,y0+.05,z],[X+.16,y0+.05,z],.19,.16,{kind:'grey',dark:.74,step:.5});
  for(const x of [-X,X])for(const z of [z1,z0])beam(body,q,[x,y0,z],[x,U,z],.17,.17,{up:[0,0,1],kind:'grey',dark:.76,step:.5});
  for(const z of [z1,z0])beam(body,q,[-X-.12,U,z],[X+.12,U,z],.18,.18,{kind:'grey',dark:.70,step:.5});for(const x of [-X,X])beam(body,q,[x,U,z0-.12],[x,U,z1+.12],.16,.16,{kind:'grey',dark:.7});
  const winAt=-.42,mid0=y0+.44,up=U-.10,rail=(a,b,n)=>beam(body,q,a,b,.12,.10,{up:n,kind:'grey',dark:.72,step:.6});
  for(const [a,b,n] of [[[-X+.06,0,z1],[X-.06,0,z1],[0,0,1]],[[X-.06,0,z0],[-X+.06,0,z0],[0,0,-1]],[[X,0,z1-.06],[X,0,z0+.06],[1,0,0]],[[-X,0,z0+.06],[-X,0,z1-.06],[-1,0,0]]]){
    clayPanel(body,q,a,b,y0+.12,up,n,{hole:n[2]>0?(c,y)=>Math.abs(c[0]-winAt)<.44&&Math.abs(y-y0-.80)<.2:null});const at=(t,y)=>add([lerp(a[0],b[0],t),y,lerp(a[2],b[2],t)],n,.022);
    rail(at(0,mid0),at(1,mid0),n);for(const t of n[2]>0?[.70]:[.36,.68])beam(body,q,at(t,y0+.12),at(t,up),.105,.09,{up:n,kind:'grey',dark:.74,step:.6});}
  for(const s of [-1,1]){const x=s*X;for(let y=U+.06;y<U+.80;y+=.20){const w=(1-(y-U)/.86)*(z1-z0)/2;beam(body,q,[x-s*.05,y+.09,(z0+z1)/2-w],[x-s*.05,y+.09,(z0+z1)/2+w],.195,.035,{up:[s,0,0],kind:'brown',dark:.42});}}
  window(body,win,q,[winAt,y0+.80,z1+.05],0,1.04,.60,{bars:[7,2],dark:.60});beam(body,q,[winAt-.70,y0+.44,z1+.13],[winAt+.70,y0+.44,z1+.13],.18,.05,{kind:'grey',dark:.82});
  const mid=(z0+z1)/2,shift=m=>{for(const p of m.parts.values())for(let i=2;i<p.position.length;i+=3)p.position[i]+=mid;return m;};
  const rb=new Model(),rr=new Model();gable(rb,rr,q,{x0:-X,x1:X,ridge:U+.88,eave:U-.02,front:(z1-z0)/2+.42,back:(z1-z0)/2+.34,name:'slate',size:[.28,.56],row:.38,over:.25,thick:.038,sag:.04,moss:.08,dark:.90,weights:4});body.add(shift(rb));roof.add(shift(rr));
  // A ladder to the upper door that is not used any more, washing on the joist ends.
  for(const x of [X+.34,X+.74])pole(body,q,[[x,.0,.55],[x-.05,1.4,.18],[x-.10,2.62,-.12]],.036,.030,{kind:'grey',sides:7});for(let i=0;i<8;i++){const t=(i+.6)/8.4;pole(body,q,[[X+.30-.10*t,lerp(0,2.62,t),lerp(.55,-.12,t)+.01],[X+.78-.10*t,lerp(0,2.62,t)+.01,lerp(.55,-.12,t)+.01]],.022,.022,{kind:'brown',sides:6});}
  pole(body,q,[[-X+.02,H-.16,F+.62],[X-.6,H-.20,F+.60]],.024,.022,{kind:'brown',sides:6});for(const x of [-X+.15,X-.75])cord(body,q,[[x,H+.02,F+.50],[x,H-.18,F+.61]],.008);
  for(const [x,w,l,t] of [[-1.12,.44,.72,[.92,.90,.84]],[-.62,.34,.52,[.44,.50,.56]]])sheet(body,(u,v)=>{const s=(v-.5)*2,drop=Math.abs(s)*l*(s<0?1:.72);return [x+(u-.5)*w+.012*Math.sin(v*9),H-.155-drop+.02*Math.sin(u*Math.PI)*0,F+.615+s*.035+Math.sin(u*9+x)*.018*Math.abs(s)];},{nu:7,nv:12,tint:(u,v)=>{const g=.80+.25*noise(u*4,v*6,x);return t.map(c=>c*g);},scale:[w*6,l*10]});
  jar(body,q,[-1.18,0,F+.62],.58,{dark:.86});boulder(body,331,[1.42,.14,F+.52],[.24,.18,.20],{moss:.05,flat:.6});
  return {body,roof,window:{model:win,at:[winAt,y0+.80,z1+.05]}};
}
// 곳간: raised off the wet floor on stones, boards laid level, barred.
export function granary(){
  const body=new Model(),roof=new Model(),q=rng(1410),X=1.32,Z=.95,y0=.52,U=2.02;
  for(const x of [-X,0,X])for(const z of [-Z,Z]){block(body,q,[x,.19,z],[.19,.25,.19],{bevel:.25,n:[2,2,2],moss:.12});block(body,q,[x,.455,z],[.25,.035,.25],{bevel:.3,n:[2,1,2],dark:.92});}
  for(const z of [-Z,Z])beam(body,q,[-X-.20,y0+.05,z],[X+.20,y0+.05,z],.20,.17,{kind:'grey',dark:.76,step:.5,hewn:.03});for(let i=0;i<4;i++){const x=lerp(-X,X,i/3);beam(body,q,[x,y0+.06,-Z-.14],[x,y0+.06,Z+.14],.15,.14,{kind:'grey',dark:.72});}
  for(const x of [-X,X])for(const z of [-Z,Z])beam(body,q,[x,y0+.12,z],[x,U,z],.16,.16,{up:[0,0,1],kind:'grey',dark:.76});
  const n=6;for(let i=0;i<n;i++){const y=lerp(y0+.17,U-.03,(i+.5)/n),h=(U-y0-.2)/n*.975;for(const s of [-1,1]){beam(body,q,[s*X,y,-Z+.07],[s*X,y,Z-.07],h,.05,{up:[s,0,0],kind:i%2?'grey':'brown',dark:q.in(.64,.9),step:.6});}
    beam(body,q,[-X+.07,y,-Z],[X-.07,y,-Z],h,.05,{up:[0,0,-1],kind:i%2?'brown':'grey',dark:q.in(.64,.88),step:.6});for(const s of [-1,1])beam(body,q,[s*(X-.07),y,Z],[s*.46,y,Z],h,.05,{up:[0,0,1],kind:i%2?'grey':'brown',dark:q.in(.64,.9),step:.6});}
  // Drop-boards in the doorway, each marked with strokes; a bar through staples.
  for(const s of [-1,1])beam(body,q,[s*.43,y0+.12,Z+.02],[s*.43,U,Z+.02],.10,.14,{up:[0,0,1],kind:'grey',dark:.7});
  for(let i=0;i<7;i++){const y=lerp(y0+.16,U-.02,(i+.5)/7);beam(body,q,[-.385,y,Z+.025],[.385,y,Z+.025],(U-y0-.2)/7*.96,.04,{up:[0,0,1],kind:'brown',dark:q.in(.78,.98)});for(let k=0;k<=i%7;k++)iron(body,q,[[-.05+k*.026,y-.055,Z+.048],[-.045+k*.026,y+.045,Z+.048]],.007,.004,{dark:.25});}
  beam(body,q,[-.62,1.30,Z+.11],[.62,1.30,Z+.11],.085,.06,{up:[0,0,1],kind:'grey',dark:.82});
  for(const z of [-Z,Z])beam(body,q,[-X-.18,U+.04,z],[X+.18,U+.04,z],.17,.17,{kind:'grey',dark:.7,step:.5});for(const s of [-1,1])for(let y=U+.12;y<U+.62;y+=.18){const w=(1-(y-U)/.72)*Z;beam(body,q,[s*X,y+.08,-w],[s*X,y+.08,w],.18,.035,{up:[s,0,0],kind:'brown',dark:.62});}
  gable(body,roof,q,{x0:-X,x1:X,ridge:U+.74,eave:U+.02,front:Z+.44,back:Z+.40,name:'board',size:[.16,.30],row:.44,over:.32,thick:.030,sag:.04,moss:.06,dark:.95,weights:5});
  // Two sacks nobody has opened, and the stone one steps up on.
  block(body,q,[0,.16,Z+.42],[.36,.18,.18],{bevel:.25,dark:.92});
  for(const [x,z,s] of [[.98,Z+.36,1],[1.38,Z+.44,.86]]){const c=q()*9;lathe(body,'A2_cloth',[x,0,z],[[.001,.01],[.17,.0],[.235,.07],[.245,.20],[.21,.36],[.12,.47],[.055,.52],[.085,.58],[.10,.615],[.001,.60]].map(([r,h])=>[r*s,h*s]),{sides:14,wobble:.24,seed:c,uv:(u,i,[,h])=>[u*6,h*6],tint:p=>{const g=.62+.28*noise(p[0]*7+c,p[1]*7,p[2]*7);return [g,g*.90,g*.74];}});rope(body,q,coil([x,.505*s,z],[x,.535*s,z],.068*s,2.2,9),.011,{strands:1,sides:4});}
  return {body,roof};
}
export function lanternPost(){
  const body=new Model(),paper=new Model(),q=rng(1420),L=[.52,1.72,0];
  pole(body,q,[[0,-.2,0],[-.03,.9,.01],[.015,1.75,0],[.01,2.34,.0]],.078,.062,{kind:'grey',sides:9,knots:.16,step:.2,dark:.88});
  pole(body,q,[[-.16,2.20,0],[.18,2.235,0],[.50,2.21,0],[.66,2.16,0]],.040,.030,{kind:'grey',sides:7,dark:.9});pole(body,q,[[.0,1.80,0],[.14,2.0,0],[.30,2.20,0]],.026,.024,{kind:'grey',sides:6});
  rope(body,q,coil([.005,2.14,0],[.01,2.31,0],.082,3,10),.013,{strands:2,sides:4,tint:hemp});cord(body,q,[[.52,2.20,0],[.53,2.10,.005],add(L,[0,.27,0])],.010);
  // Paper on four sticks under a scrap of board.
  const w=.115,h=.17;for(const a of [-1,1])for(const b of [-1,1])beam(body,q,add(L,[a*w,-h-.02,b*w]),add(L,[a*w*.96,h+.02,b*w*.96]),.020,.020,{kind:'brown',dark:.7});
  for(const y of [-h,h])for(const [d,e] of [[[1,0],[0,1]],[[0,1],[1,0]]])for(const s of [-1,1])beam(body,q,add(L,[-d[0]*w+e[0]*s*w,y,-d[1]*w+e[1]*s*w]),add(L,[d[0]*w+e[0]*s*w,y,d[1]*w+e[1]*s*w]),.022,.018,{kind:'brown',dark:.68});
  beam(body,q,add(L,[-.20,.215,0]),add(L,[.20,.215,0]),.40,.022,{kind:'grey',dark:.85});beam(body,q,add(L,[-.13,-h-.03,0]),add(L,[.13,-h-.03,0]),.25,.020,{kind:'grey',dark:.7});for(const s of [-1,1])cord(body,q,[add(L,[s*.10,.225,0]),add(L,[0,.29,0])],.006);
  for(let k=0;k<4;k++){const r=turner(k*Math.PI/2);sheet(paper,(u,v)=>add(L,r([lerp(-w,w,u)*.98,lerp(-h,h,v),w*(1.0-.06*Math.sin(u*Math.PI)*Math.sin(v*Math.PI))])),{nu:3,nv:3,name:'A2_paper',tint:()=>[1,1,1],scale:[1,1]});}
  for(const [x,z,s] of [[-.13,.10,.14],[.13,.09,.12],[.02,-.14,.13]])boulder(body,Math.round(x*100+400),[x,.03,z],[s,s*.6,s*.85],{moss:.08});
  return {body,window:{model:paper,at:L}};
}
export function well(){
  const body=new Model(),q=rng(1430),R=.72;
  // Three courses of curved stones, worn low where the rope runs.
  for(let r=0;r<3;r++){const n=9-r%2;for(let i=0;i<n;i++){const a=(i+(r%2)*.5)/n*TAU,w=TAU*R/n/2*.97,dip=r===2&&Math.abs(((a-.8+Math.PI)%TAU)-Math.PI)<.4?.055:0;block(body,q,[Math.cos(a)*R,.13+r*.245-dip/2,Math.sin(a)*R],[w,.135-dip/2,.155],{yaw:-a+Math.PI/2+q.in(-.04,.04),bevel:.26,chips:5,n:[2,2,2],moss:.18,dark:q.in(.78,1.02),damp:.25});}}
  lathe(body,'A2_stone',[0,0,0],[[.60,.66],[.58,.30],[.56,-.02]],{sides:18,inside:true,uv:(u,i)=>[u*3,i*.4],tint:(p)=>{const k=lerp(.10,.42,clamp(p[1]/.66));return [k,k,k];}});sheet(body,(u,v)=>{const a=-u*TAU;return [Math.cos(a)*.58*v,.08,Math.sin(a)*.58*v];},{nu:18,nv:2,name:'A2_ceramic',tint:()=>[.035,.040,.045],scale:[.2,.002],from:[.2,.62]});
  // Two forked posts and a roller; one bucket up, its line round the roller.
  for(const s of [-1,1]){pole(body,q,[[s*1.02,-.1,0],[s*1.0,.9,.01],[s*.98,1.62,0]],.075,.066,{kind:'grey',sides:9,knots:.16,dark:.85});for(const z of [-1,1])pole(body,q,[[s*.98,1.52,0],[s*.985,1.68,z*.085],[s*.99,1.82,z*.12]],.040,.026,{kind:'grey',sides:7,dark:.85});}
  pole(body,q,[[-1.14,1.68,0],[1.18,1.68,0]],.060,.056,{kind:'brown',sides:10,dark:.9});for(const z of [0,1])pole(body,q,[[1.10,1.68,0],z?[1.10,1.42,.12]:[1.10,1.94,-.12]],.020,.017,{kind:'brown',sides:6});
  rope(body,q,[...coil([-.05,1.68,0],[.14,1.68,0],.075,4,10),[.10,1.50,.075],[.12,1.16,.08],[.12,1.02,.08]],.014,{strands:2,sides:4,tint:hemp});
  const C=[.12,.70,.08];for(let i=0;i<11;i++){const a=i/11*TAU,p=(r,y)=>add(C,[Math.cos(a)*r,y,Math.sin(a)*r]);beam(body,q,p(.125,0),p(.150,.245),.088,.016,{up:[Math.cos(a),0,Math.sin(a)],kind:i%3?'brown':'grey',dark:q.in(.75,1)});}for(const [y,r] of [[.05,.138],[.19,.154]])hoop(body,q,add(C,[0,y,0]),[0,1,0],r,.020,.007,{sides:18});
  pole(body,q,[add(C,[-.155,.215,0]),add(C,[0,.33,0]),add(C,[.155,.215,0])],.010,.010,{kind:'brown',sides:5});sheet(body,(u,v)=>{const a=-u*TAU;return add(C,[Math.cos(a)*.125*v,.04,Math.sin(a)*.125*v]);},{nu:11,nv:2,name:'A2_wood',tint:()=>[.3,.28,.25],scale:[.1,.1]});
  // Flat stones to kneel on, always wet; a gourd left there.
  for(const [x,z,a,b] of [[-.35,1.12,.36,.26],[.42,1.18,.34,.28],[1.05,.80,.28,.22]])block(body,q,[x,.03,z],[a,.06,b],{yaw:q()*2,bevel:.4,chips:6,rough:.05,n:[3,1,3],dark:.72,damp:.2});
  lathe(body,'A2_ceramic',[.36,.105,1.16],[[.001,0],[.05,.008],[.072,.035],[.070,.052],[.060,.036],[.001,.014]],{sides:14,uv:u=>[u*.4,.62],tint:()=>[1.1,.95,.62]});
  return {body};
}
export function dryingRack(){
  const m=new Model(),q=rng(1440),X=1.05;
  for(const s of [-1,1]){for(const z of [-1,1])pole(m,q,[[s*X,-.05,z*.42],[s*(X-.03),.85,z*.17],[s*(X-.05),1.72,-z*.05]],.042,.032,{kind:'grey',sides:7,knots:.18});rope(m,q,coil([s*(X-.045),1.50,0],[s*(X-.05),1.62,0],.062,2.6,9),.011,{strands:1,sides:4,tint:hemp});}
  pole(m,q,[[-X-.22,1.66,0],[0,1.61,.01],[X+.22,1.66,0]],.038,.032,{kind:'brown',sides:7});for(const z of [-1,1])pole(m,q,[[-X-.12,.96,z*.165],[0,.92,z*.17],[X+.12,.96,z*.165]],.028,.026,{kind:'brown',sides:6});
  // Upper pole: greens and mushrooms strung by the root. Lower: split fish, few.
  for(let i=0;i<13;i++){const x=lerp(-.92,.92,i/12)+q.in(-.02,.02),y=1.615+.03*(x/X)**2,c=i%4===2?[.52,.33,.22]:[.44,.47,.27];cord(m,q,[[x,y+.035,0],[x,y-.05,.03]],.006);for(let k=0;k<5;k++){const a=k*1.26+i,l=q.in(.24,.42);cord(m,q,[[x,y-.03,.02],[x+Math.cos(a)*.03,y-.16,.02+Math.sin(a)*.03],[x+Math.cos(a)*.055,y-l,.02+Math.sin(a)*.05]],.012,{sides:4,tint:c,dark:q.in(.8,1.1)});}}
  for(const z of [-1,1])for(let i=0;i<8;i++){const x=lerp(-.85,.85,i/7);if(z>0&&(i===2||i===3||i===6))continue;const y=.93;sheet(m,(u,v)=>{const w=.042*Math.sin(clamp(v*1.05+.05)*Math.PI*.92)**.6*(1-.35*v);return [x+(u-.5)*2*w,y-.02-v*.27,z*.17+.022*Math.cos((u-.5)*3)+z*.02];},{nu:3,nv:6,tint:(u,v)=>{const g=.62+.3*Math.abs(u-.5)*2;return [g,g*.76,g*.52];},scale:[.4,1]});cord(m,q,[[x,y+.03,z*.17],[x,y-.03,z*.18]],.005);}
  // Shallow basket on the ground with the rest.
  const C=[.25,0,.72];lathe(m,'A2_straw',C,[[.001,.012],[.24,.010],[.31,.055],[.335,.105],[.325,.115],[.30,.060],[.22,.026],[.001,.026]],{sides:20,uv:(u,i)=>[u*2.5,lerp(...[.61,.89],i/7)],tint:()=>[.80,.80,.74]});for(let i=0;i<14;i++){const a=q()*TAU,r=q()*.21;boulder(m,600+i,add(C,[Math.cos(a)*r,.045,Math.sin(a)*r]),[.030,.022,.028],{moss:0,dark:.75,warm:.18,level:1});}
  return {body:m};
}
export function jars(){
  const m=new Model(),q=rng(1450);
  // The jar stand: a low kerb of stones, big ones behind, a cracked one in front.
  for(let i=0;i<7;i++)block(m,q,[-1.02+i*.34,.06,.60+q.in(-.03,.03)],[.165,.09,.12],{yaw:q.in(-.1,.1),bevel:.3,n:[2,1,1],moss:.12,dark:q.in(.8,1)});for(const s of [-1,1])for(let i=0;i<3;i++)block(m,q,[s*1.18,.06,.36-i*.36],[.12,.09,.17],{bevel:.3,n:[1,1,2],moss:.12,dark:q.in(.8,1)});
  const y=.09;sheet(m,(u,v)=>{const x=lerp(-1.12,1.12,u),z=lerp(.54,-.58,v);return [x,y-.02+.02*noise(x*4,z*4,1),z];},{nu:8,nv:5,name:'A2_stone',tint:()=>[.62,.58,.52],scale:[1.4,.7]});
  for(const [x,z,h,o] of [[-.72,-.22,.92,{}],[.02,-.26,1.02,{fat:.95}],[.74,-.20,.84,{}],[-.34,.26,.54,{}],[.38,.24,.60,{fat:1.08}]])jar(m,q,[x,y,z],h,{dark:q.in(.78,.98),...o});
  jar(m,q,[.86,y,.33],.40,{lid:false,broken:true,dark:.82});jar(m,q,[-.86,y,.32],.34,{dark:.9,fat:1.2});
  // One lid weighed down with a stone, one covered with cloth and a cord.
  boulder(m,511,[-.34,y+.61,.26],[.09,.055,.08],{moss:0,flat:.5});
  return {body:m};
}
// 닫힌 문: a door set in stone jambs, to be stood in a rock wall.
export function doorShut(){
  const m=new Model(),q=rng(1460);
  for(const s of [-1,1]){let y=-.05;for(const h of [.62,.55,.60,.36]){block(m,q,[s*.84,y+h/2,-.03],[.225+q.in(-.03,.03),h/2,.24],{bevel:.2,chips:4,n:[2,2,2],moss:.10,dark:q.in(.8,1)});y+=h*.985;}}
  block(m,q,[0,2.24,-.02],[1.18,.17,.27],{bevel:.16,chips:5,moss:.12,dark:.92});
  door(m,q,[0,.02,.06],0,1.08,1.92,{boards:5,dark:.68,kind:'grey',frame:.10});sheet(m,(u,v)=>[lerp(-.66,.66,u),lerp(0,2.1,v),-.10],{nu:3,nv:3,name:'A2_wood',tint:()=>[.12,.11,.10],scale:[.2,.2]});
  beam(m,q,[-.60,1.04,.17],[.60,1.02,.17],.115,.085,{up:[0,0,1],kind:'brown',dark:.82});for(const x of [-.42,.42])iron(m,q,[[x,1.13,.09],[x,1.12,.235],[x,.94,.235],[x,.93,.09]],.05,.014,{up:[1,0,0],step:.05});
  block(m,q,[0,.03,.42],[.62,.07,.22],{bevel:.25,chips:5,n:[3,1,2],dark:.88});
  // Wind-worn paper slip, no writing left, and a straw cord over the lintel.
  sheet(m,(u,v)=>[-.18+(u-.5)*.10,1.62-v*.28,.10+.008*Math.sin(v*6)],{nu:2,nv:5,tint:(u,v)=>{const g=.95-.30*v;return [g,g*.93,g*.76];},scale:[.4,1.1]});
  return {body:m};
}
const house={bake:{reach:1.0,rays:24,floor:.12},};
export default {
  'house-a':{make:houseA,...house},'house-b':{make:houseB,...house},'house-c':{make:houseC,...house},
  granary:{make:granary,bake:{reach:.8}},'lantern-post':{make:lanternPost,bake:{reach:.4}},well:{make:well,bake:{reach:.6}},
  'drying-rack':{make:dryingRack,bake:{reach:.35}},jars:{make:jars,bake:{reach:.5}},'door-shut':{make:doorShut,bake:{reach:.5}},
};
