// 3막 · the buildings of the river town, each a line or two of the workshop in town.mjs.
import {add,beam,block,boulder,clamp,cord,curve,dryWall,fbm,hoop,iron,jar,len,lerp,mix,Model,mul,noise,pole,range,rng,rope,sheet,smooth,stoneTint,sub,sweep,TAU,turner,unit} from './lib.mjs';
import {ashlar,granite,green,hall,lime,painted,paints,pigment,red,tiledRoof} from './town.mjs';

export const lifted=(parts,dy,[dx,dz]=[0,0])=>{for(const p of Object.values(parts))for(const g of (p.model??p).parts.values())for(let i=0;i<g.position.length;i+=3){g.position[i]+=dx;g.position[i+1]+=dy;g.position[i+2]+=dz;}return parts;};
const joined=(a,b)=>{const out={...a};for(const [k,m] of Object.entries(b))if(out[k])out[k].add(m);else out[k]=m;return out;};
// The numbers of each hall; the catalogue makes its hulls from the same row.
export const halls={
  'tile-house':{seed:2101,bays:['window','paper','open'],w:2.2,depth:3.4,hip:0,rise:1.35,over:.95,base:.36,sill:.40},
  'tile-house-b':{seed:2102,bays:['open','paper','paper','window'],w:2.1,depth:3.6,hip:1.3,rise:1.5,base:.48,sill:.42},
  'shop':{seed:2103,bays:['board','door'],w:2.3,depth:3.0,hip:0,rise:1.15,over:.9,base:.26,sill:.10,H:2.25,back:'plaster',floor:false},
  'storehouse':{seed:2104,bays:['board','door','board','door','board'],w:2.1,depth:4.4,hip:0,rise:1.75,over:1.0,base:.62,sill:.10,H:2.9,back:'slat',sides:'board',floor:false},
  'office':{seed:2105,bays:['paper','open','open','open','paper'],w:[2.3,2.4,2.8,2.4,2.3],depth:5.0,hip:1.9,rise:2.1,over:1.35,base:.86,sill:.44,H:2.9,colours:true,plaster:true,lift:.5,back:['plaster','paper','paper','paper','plaster']},
  'shrine-hall':{seed:2106,bays:['door','door','door'],w:1.9,depth:3.4,hip:0,rise:1.5,over:1.0,base:.72,sill:.08,H:2.5,colours:true,floor:false},
  'watch-room':{seed:2107,bays:['paper','open'],w:2.3,depth:3.2,hip:0,rise:1.25,over:.9,base:.30,sill:.36,H:2.3},
  'airing-hall':{seed:2108,bays:['open','open','open','open'],w:2.5,depth:4.6,hip:1.5,rise:1.8,over:1.15,base:.70,sill:.10,H:3.0,colours:false,round:true,back:['slat','slat','slat','slat'],sides:'open',floor:false},
  // The middle of the town: rows that run the length of a street, and the axis they lead to.
  'row-shops':{seed:2160,bays:['open','board','open','door','board','open'],w:2.4,depth:3.0,hip:0,rise:1.15,over:.72,base:.22,sill:.12,H:2.35,floor:false,steps:false},
  'row-rooms':{seed:2161,bays:['window','door','paper','plaster','window','door'],w:2.4,depth:3.0,hip:0,rise:1.15,over:.72,base:.22,sill:.30,H:2.25,floor:false,steps:false,sides:'plaster'},
  'cloister':{seed:2162,bays:['open','open','open','open','open','open'],w:2.4,depth:2.7,hip:0,rise:1.2,over:.80,base:.34,sill:.04,H:2.65,colours:true,floor:false,steps:false,sides:'open'},
  'inner-gate':{seed:2163,bays:['open','open','open'],w:[2.6,3.4,2.6],depth:3.8,hip:1.5,rise:2.0,over:1.25,base:.10,sill:.02,H:3.5,colours:true,plaster:true,lift:.5,floor:false,steps:false,back:'open',sides:'plaster'},
  'great-hall':{seed:2164,bays:['paper','paper','door','paper','paper'],w:[2.9,3.1,3.8,3.1,2.9],depth:7.4,hip:2.7,rise:3.3,over:1.8,base:1.5,sill:.10,H:3.9,colours:true,plaster:true,lift:.75,floor:false,back:'plaster',sides:['paper','paper']},
};
const plain=id=>()=>hall(halls[id]);

// 문서고: two storeys, the upper one shut. Its lower eave is a skirt of tiles.
export const archiveLow={seed:2110,bays:['board','door','board'],w:2.7,depth:5.4,hip:2.0,rise:1.15,over:1.1,base:.78,sill:.08,H:3.0,colours:true,floor:false,back:'slat',sides:'slat',lift:.4};
export const archiveHigh={seed:2111,bays:['slat','paper','slat'],w:2.05,depth:3.5,hip:1.5,rise:1.75,over:1.25,base:.02,sill:.02,H:1.75,colours:true,floor:false,steps:false,back:'slat',sides:'slat',lift:.5,plaster:true};
export const archiveUp=4.35;
const archive=()=>joined(hall(archiveLow),lifted(hall(archiveHigh),archiveUp));

// 불탄 공방: half its roof is down, and the timber that stands is charcoal.
const workshop=()=>{
  const parts=hall({seed:2112,bays:['open','open','open'],w:2.6,depth:4.4,hip:0,rise:1.7,over:1.0,base:.34,sill:.08,H:2.7,floor:false,back:['plaster','board','open'],sides:['plaster','open'],shade:.62,wall:[.66,.62,.56],
    gone:(x,z)=>x+1.1*Math.sin(z*1.7)+1.6*(fbm(x*.7+3,z*.7,2,3)-.5)*2>.2});
  const body=parts.body,q=rng(2113);
  // Char: black where fire climbed, grey ash on what faces up.
  for(const g of [body])for(const p of g.parts.values())for(let i=0;i<p.position.length;i+=3){const [x,y,z]=p.position.slice(i,i+3),k=smooth(fbm(x*.8,y*.8,z*.8,3)+.16*(x+1)/4+.06*y,.38,.62),up=Math.max(0,p.normal[i+1]);for(let c=0;c<3;c++)p.color[i+c]=lerp(p.color[i+c],lerp([.13,.115,.11][c],.42,up*.5*noise(x*4,y,z*4)),k*.92);}
  for(let i=0;i<9;i++){const x=q.in(.6,3.6),z=q.in(-2,2.4),a=q()*3,l=q.in(.7,1.5);pole(body,q,[[x-Math.cos(a)*l,.44+q.in(0,.12),z-Math.sin(a)*l],[x+Math.cos(a)*l,.44+q.in(0,.5),z+Math.sin(a)*l]],.07,.05,{sides:6,dark:.18});}
  for(let i=0;i<46;i++){const x=q.in(.2,4.4),z=q.in(-2.8,3.2);block(body,q,[x,(Math.abs(x)<4.4&&Math.abs(z)<2.7?.36:.03)+q()*.07,z],[.13,.025,.17],{name:'A2_tile',yaw:q()*6,pitch:q.in(-.3,.3),bevel:.2,rough:0,chips:1,n:[1,1,1],faces:12,tint:()=>[.34,.37,.40]});}
  return parts;
};

// ------------------------------------------------------------------- 성벽
// Six metres of town wall. The street side is -Z, the field side +Z; its walk is
// 4.8 m up. Merlons stand on the field side with one loophole each.
export const wallTop=4.8;
const wall=({broken=false,parapet=true,seed=2120}={})=>{
  const body=new Model(),q=rng(seed),top=broken?t=>wallTop*(1-.72*smooth(.5-Math.abs(t-.56),.04,.34))+q()*.1:null;
  ashlar(body,q,[-3,-.6,1.62],[3,-.6,1.62],wallTop+.6,{thick:.62,size:[.62,1.25],courses:9,batter:.10,damp:.3,moss:.16,top:top?t=>top(t)+.6:null});
  ashlar(body,q,[3,-.6,-1.5],[-3,-.6,-1.5],wallTop+.6,{thick:.55,size:[.5,1.0],courses:10,batter:.05,damp:.2,moss:.22,dark:granite*.90,top:top?t=>top(1-t)+.6:null});
  if(!broken)for(let i=0;i<7;i++)for(let j=0;j<4;j++)block(body,q,[-3+(i+.5)*6/7,wallTop-.07,-1.05+j*.70],[.42,.08,.34],{bevel:.12,chips:2,rough:.02,n:[1,1,1],faces:14,blind:[0,-1,0],dark:granite*q.in(.78,.98),moss:.26});
  else{const pile=(x,z,y,r)=>boulder(body,Math.round(q()*900),[x,y,z],[r,r*.7,r*.85],{dark:1.12,level:1,moss:.2});for(let i=0;i<34;i++){const t=q(),x=lerp(-2.7,2.9,t),h=wallTop*(1-.72*smooth(.5-Math.abs((x+3)/6-.56),.04,.34));pile(x,q.in(-1.1,1.2),h-.15-q()*.2,q.in(.22,.42));}for(let i=0;i<16;i++)pile(q.in(-1.6,2.6),q.sign()*q.in(1.8,2.9),.08,q.in(.18,.44));}
  if(parapet&&!broken){
    // Two merlons a length, the gaps between them low.
    ashlar(body,q,[-3,wallTop,1.56],[3,wallTop,1.56],.42,{thick:.46,courses:1,size:[.7,1.1],batter:0,dark:granite*.96,blind:false});
    for(const c of [-1.5,1.5]){for(const s of [-1,1])ashlar(body,q,[c+(s<0?-1.16:.14),wallTop+.42,1.56],[c+(s<0?-.14:1.16),wallTop+.42,1.56],.36,{thick:.44,courses:1,size:[.4,.62],batter:0,dark:granite*.98,blind:false});
      ashlar(body,q,[c-1.16,wallTop+.78,1.56],[c+1.16,wallTop+.78,1.56],.36,{thick:.44,courses:1,size:[.5,.85],batter:0,dark:granite,blind:false});
      for(let i=0;i<3;i++)block(body,q,[c+(i-1)*.80,wallTop+1.22,1.33],[.398,.085,.33],{bevel:.25,chips:2,rough:.02,n:[2,1,1],faces:22,dark:granite*.92,moss:.25});}
  }
  return {body};
};
// 성벽 안쪽 계단: up along the wall, from +X at the ground to -X at the walk.
export const stairRun=8.4;
const wallStair=()=>{const body=new Model(),q=rng(2125),n=20,rise=wallTop/n,run=stairRun/n;
  for(let i=0;i<n;i++){const x=stairRun/2-(i+.5)*run,y=(i+1)*rise;block(body,q,[x-.03,y-rise*.5,0],[run/2+.05,rise/2,.90],{bevel:.10,chips:2,rough:.014,n:[1,1,3],faces:26,dark:granite*q.in(.88,1.05),moss:.14});}
  const h=t=>wallTop*t+.02;for(const s of [1,-1])ashlar(body,q,s>0?[-stairRun/2,-.4,.92]:[stairRun/2,-.4,-.92],s>0?[stairRun/2,-.4,.92]:[-stairRun/2,-.4,-.92],wallTop+.38,{thick:.3,courses:9,size:[.5,.95],batter:.02,moss:.2,damp:.2,top:t=>h(s>0?1-t:t)+.30});
  for(let i=0;i<7;i++){const t=(i+.5)/7,x=stairRun/2-t*stairRun,a=Math.atan2(wallTop,stairRun);block(body,q,[x,wallTop*t+.22,.86],[stairRun/14/Math.cos(a)-.01,.11,.17],{roll:-a,bevel:.2,chips:2,n:[2,1,1],faces:24,dark:granite,moss:.2});}
  return {body};};

// ------------------------------------------------------------------- 전돌
// Laid brick: an upright face from a to b, seen from outside with b on the right.
function bricks(m,q,a,b,y0,y1,{run=0,shade=1,n=null}={}){
  const L=len(sub(b,a)),d=unit(sub(b,a)),out=n??[-d[2],0,d[0]],nu=Math.max(1,Math.round(L/1.1)),nv=Math.max(1,Math.round((y1-y0)/.9)),id=range(nv+1,j=>range(nu+1,i=>{const p=add(a,d,L*i/nu),y=lerp(y0,y1,j/nv),k=shade*(.92+.42*(fbm(p[0]*.5+p[2]*.3,y*.5,p[2]*.5+4,3)-.5)),damp=smooth(y,1.1,-.2),g=.10*fbm(p[0]+3,y,p[2],2);return m.vertex('A3_brick',[p[0],y,p[2]],out,[(run+L*i/nu)/1.6,-y/1.6],[k*(1-.40*damp-g),k*(1-.34*damp),k*(1-.42*damp-g)]);}));
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)m.face('A3_brick',id[j][i],id[j][i+1],id[j+1][i+1],id[j+1][i]);
}
const lid=(m,pts,shade=1)=>m.face('A3_brick',...pts.map(p=>m.vertex('A3_brick',p,[0,1,0],[p[0]/1.6,p[2]/1.6],[shade,shade,shade])));
// 여장: brick merlons on a line, three loopholes each, a row of tile along the top.
function parapet(m,q,a,b,y,{h=1.25,thick=.46,length=2.2,gap=.42,low=.42,solid=false}={}){
  const L=len(sub(b,a)),d=unit(sub(b,a)),out=[-d[2],0,d[0]],n=solid?1:Math.max(1,Math.round((L+gap)/(length+gap))),w=(L-gap*(n-1))/n,at=(t,o)=>add(add(a,d,t),out,o),box=(t0,t1,y0,y1,cap)=>{const [A,B,C,D]=[at(t0,0),at(t1,0),at(t1,-thick),at(t0,-thick)];bricks(m,q,A,B,y0,y1,{run:t0});bricks(m,q,C,D,y0,y1,{run:t0});bricks(m,q,B,C,y0,y1);bricks(m,q,D,A,y0,y1);if(cap)lid(m,[D,A,B,C].map(p=>[p[0],y1,p[2]]),.9);};
  if(low&&!solid)box(0,L,y,y+low,true);
  const yaw=Math.atan2(out[0],out[2]);
  for(let i=0;i<n;i++){const t=i*(w+gap);box(t,t+w,y+(solid?0:low),y+h,false);
    const k=Math.max(1,Math.round(w/.74));for(let c=0;c<k;c++)block(m,q,add(at(t+w*(c+.5)/k,-thick/2),[0,y+h+.05,0]),[w/k/2-.006,.075,thick/2+.09],{name:'A2_tile',yaw,bevel:.35,rough:0,chips:1,n:[1,1,1],faces:16,tint:()=>[.50,.54,.58].map(v=>v*q.in(.85,1.1))});
    if(!solid)for(const [f,yy] of [[.2,.80],[.5,.68],[.8,.80]])for(const s of [1,-1]){const c=at(t+w*f,s>0?.004:-thick-.004),dd=mul(d,s*.085),nn=mul(out,s);m.face('A2_clay',...[[-1,0],[1,0],[1,1],[-1,1]].map(([u,v])=>m.vertex('A2_clay',add(add(c,dd,u),[0,y+yy+v*.24,0]),nn,[.1,.1],[.045,.04,.04])));}
  }
}

// ------------------------------------------------------------------- 성문
// 진서문: a granite arch 4.4 m wide, and on it a gate tower of two storeys, all
// its woodwork painted. The road runs along Z; the field side is +Z. The deck is
// higher than the walk of the wall, and steps come up to it from both sides.
export const arch={half:2.2,spring:2.5,top:4.75,wide:7.2,deep:4.4,deck:6,step:2.6};
export const gateLow={seed:2133,bays:['open','open','open','open','open'],w:[1.8,2.2,2.8,2.2,1.8],depth:4.6,hip:2.4,rise:1.55,over:1.5,base:.16,sill:.05,H:3.0,colours:true,back:'open',sides:'open',floor:false,steps:false,lift:.55,plaster:true};
export const gateHigh={seed:2134,bays:['painted','painted','painted','painted','painted'],w:[1.45,1.75,2.3,1.75,1.45],depth:3.1,hip:1.75,rise:2.25,over:1.35,base:.02,sill:.02,H:2.45,colours:true,back:'painted',sides:'painted',floor:false,steps:false,lift:.72,plaster:true};
export const gateUp=4.05;
const gate=()=>{
  const body=new Model(),q=rng(2130),{half:A,spring:S,top:T,wide:W,deep:D,deck:H,step}=arch,mural=new Model();
  for(const s of [1,-1]){
    const z=s*D,flip=s>0;
    // Piers beside the opening, then the ring of voussoirs, then what lies on it.
    for(const [x0,x1] of [[-W,-A],[A,W]])ashlar(body,q,flip?[x0,-1.2,z]:[x1,-1.2,z],flip?[x1,-1.2,z]:[x0,-1.2,z],S+1.2,{thick:.7,courses:6,size:[.9,1.8],batter:.03,damp:.3,moss:.08});
    for(const [off,half,deep,k] of [[.30,.34,.40,13],[.86,.22,.30,19]])for(let i=0;i<k;i++){const a=Math.PI*(i+.5)/k,x=-Math.cos(a)*(A+off),y=S+Math.sin(a)*(T-S+off),slope=Math.atan2(Math.cos(a)*(T-S+off),Math.sin(a)*(A+off));block(body,q,[x,y,z-s*(deep-.07)],[(A+off)*Math.PI/k*.47,half*.98,deep],{roll:slope,bevel:.12,chips:2,rough:.012,n:[2,2,1],dark:granite*q.in(.98,1.14)*(off<.5?1.05:.9),moss:.04});}
    const m=6,h0=S;for(let r=0;r<m;r++){const y0=lerp(h0,H-.30,r/m),y1=lerp(h0,H-.30,(r+1)/m),ym=(y0+y1)/2,k=ym<T+1.0?(A+1.06)*Math.sqrt(Math.max(0,1-((ym-S)/(T-S+1.08))**2)):0;for(const side of k>.2?[-1,1]:[0]){const a=side<0?-W:side>0?k:-W,b=side<0?-k:W;ashlar(body,q,flip?[a,y0,z]:[b,y0,z],flip?[b,y0,z]:[a,y0,z],y1-y0,{thick:.62,courses:1,size:[.7,1.4],batter:.0,moss:.06});}}
    // 미석: one course stands out under the parapet, and beasts spit the rain clear of it.
    ashlar(body,q,flip?[-W-.06,H-.30,z+.16]:[W+.06,H-.30,z-.16],flip?[W+.06,H-.30,z+.16]:[-W-.06,H-.30,z-.16],.30,{thick:.7,courses:1,size:[1.2,2.0],batter:0,moss:.12,blind:false});
    for(const x of [-4.9,4.9]){block(body,q,[x,H-.52,z+s*.42],[.17,.15,.46],{bevel:.35,chips:4,rough:.03,n:[2,2,3],dark:granite*.95,moss:.3});block(body,q,[x,H-.42,z+s*.86],[.21,.20,.17],{bevel:.4,chips:5,rough:.04,n:[2,2,2],dark:granite*1.05,moss:.2});}
    // Goblin faces beside the arch, where the lamps cannot help seeing them.
    if(flip)for(const x of [-3.9,3.9])block(body,q,[x,3.9,z+.05],[.62,.62,.10],{bevel:.2,chips:2,n:[1,1,1],dark:granite*1.08,moss:.04});
    if(flip)for(const x of [-3.9,3.9])painted(body,[x-.50,0,z+.16],[x+.50,0,z+.16],3.40,4.40,paints.goblin,{shade:1.15});
  }
  // Inside: side walls, and a vault of boards with the painting on them.
  for(const s of [1,-1])ashlar(body,q,s>0?[-A,-.5,D-.4]:[A,-.5,-D+.4],s>0?[-A,-.5,-D+.4]:[A,-.5,D-.4],S+.5,{thick:.4,courses:5,size:[.8,1.4],batter:0,dark:granite*.85,moss:.02});
  {const nu=30,nv=16,id=range(nv+1,j=>range(nu+1,i=>{const a=Math.PI*i/nu,x=-Math.cos(a)*A,y=S+Math.sin(a)*(T-S),z=lerp(-D+.05,D-.05,j/nv);return mural.vertex('A2_mural',[x,y,z],unit([Math.cos(a)*(T-S),-Math.sin(a)*A,0]),[i/nu,1-j/nv],[1,1,1]);}));for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)mural.face('A2_mural',id[j][i],id[j][i+1],id[j+1][i+1],id[j+1][i]);}
  for(const [a,b] of [[[W,-1.2,D],[W,-1.2,-D]],[[-W,-1.2,-D],[-W,-1.2,D]]])ashlar(body,q,a,b,H+1.2,{courses:11,thick:.5,size:[.8,1.5],moss:.12,damp:.2});
  for(let i=0;i<14;i++)for(let j=0;j<8;j++)block(body,q,[-W+(i+.5)*W*2/14,H-.05,-D+(j+.5)*D*2/8],[W/14-.005,.07,D/8-.005],{bevel:.10,chips:1,rough:.015,n:[1,1,1],faces:14,blind:[0,-1,0],dark:granite*q.in(.80,1),moss:.10});
  // Up from the walk of the wall.
  {const n=6,rise=(H-wallTop)/n,run=step/n;for(const s of [-1,1])for(let i=0;i<n;i++)block(body,q,[s*(W+step-(i+.5)*run),wallTop+(i+.5)*rise-.02,-.24],[run/2+.03,rise/2+.02,1.22],{bevel:.10,chips:2,rough:.014,n:[1,1,2],faces:24,dark:granite*q.in(.86,1.04),moss:.12});}
  parapet(body,q,[-W,0,D],[W,0,D],H,{h:1.3});parapet(body,q,[W,0,-D],[-W,0,-D],H,{h:.72,solid:true});
  for(const s of [-1,1])for(const [z0,z1] of [[1.1,D-.46],[-D+.46,-1.6]])parapet(body,q,s>0?[W,0,z1]:[-W,0,z0],s>0?[W,0,z0]:[-W,0,z1],H,{h:s&&z0>0?1.3:.72,solid:true});
  const low=lifted(hall(gateLow),H-.02),high=lifted(hall(gateHigh),H-.02+gateUp),out=joined(low,high),F=H+.14,X=5.4,Z=2.3;
  // 계자난간 round the lower storey, open towards the steps; the name under the upper eave.
  for(const [a,b] of [[[-X,0,Z],[X,0,Z]],[[-1.4,0,-Z],[-X,0,-Z]],[[X,0,-Z],[1.4,0,-Z]]]){const L=len(sub(b,a)),d=unit(sub(b,a));painted(out.body,a,b,F+.08,F+.52,paints.cloud,{n:Math.round(L/1.8),off:.03,shade:1.15});painted(out.body,b,a,F+.08,F+.52,paints.cloud,{n:Math.round(L/1.8),off:.03,shade:.95});const rail=new Model();for(const [y,w] of [[.04,.10],[.55,.08],[.80,.075]])beam(rail,q,add(a,[0,F+y,0]),add(b,[0,F+y,0]),w,w,{kind:'brown',step:2,hewn:0});for(let i=0,k=Math.round(L/.9);i<=k;i++)beam(rail,q,add(add(a,d,L*i/k),[0,F+.5,0]),add(add(a,d,L*i/k),[0,F+.80,0]),.06,.06,{up:[0,0,1],kind:'brown',step:2,hewn:0});out.body.add(pigment(rail,red));}
  {const y=H+gateUp+1.62,z=2.42,board=new Model();beam(board,q,[-1.28,y+.42,z-.10],[1.28,y+.42,z-.10],.12,.98,{kind:'brown',step:1,dark:.6});out.body.add(board);painted(out.body,[-1.22,0,z],[1.22,0,z],y-.04,y+.90,paints.name,{shade:1.5});}
  // Lanterns nobody has put out.
  for(const x of [-3.0,3.0]){const y=H+2.55,w=out.window??=new Model();for(let i=0;i<8;i++){const a=i/8*TAU,b=(i+1)/8*TAU,P=(t,r,yy)=>[x+Math.cos(t)*r,yy,Z+.42+Math.sin(t)*r];for(const [r0,y0,r1,y1] of [[.13,y-.30,.21,y-.05],[.21,y-.05,.14,y+.20]])w.face('A2_paper',...[P(b,r0,y0),P(a,r0,y0),P(a,r1,y1),P(b,r1,y1)].map(p=>w.vertex('A2_paper',p,unit([p[0]-x,0,p[2]-Z-.42]),[.8,.8],[1,1,1])));}
    rope(out.body,q,[[x,y+.2,Z+.42],[x,y+.62,Z+.42]],.012);}
  body.add(out.body);
  return {body,roof:out.roof,mural,...(out.window?{window:out.window}:{})};
};
// 옹성: a quarter of a ring of brick before the gate, level with the wall it leaves.
export const ring={r:11.2,thick:2.6,to:80,from:1.55,foot:1.7};
const barbican=()=>{const m=new Model(),q=rng(2136),{r:R,thick:t,to,from,foot}=ring,n=10,P=(rr,i)=>{const a=i/n*to/180*Math.PI;return [-Math.cos(a)*rr,0,from+Math.sin(a)*rr];},Ro=R+t/2,Ri=R-t/2,T=wallTop,B=(p,y)=>[p[0],y,p[2]];
  let run=0;for(let i=0;i<n;i++){const a=P(Ro,i),b=P(Ro,i+1),c=P(Ri,i+1),e=P(Ri,i),o=unit(sub(P(1,i+.5),[0,0,from])),L=len(sub(b,a));
    ashlar(m,q,B(a,-foot),B(b,-foot),foot+1.35,{thick:.6,courses:5,size:[.6,1.2],batter:.02,damp:.35,moss:.24});ashlar(m,q,B(c,-foot),B(e,-foot),foot+1.0,{thick:.5,courses:4,size:[.6,1.1],batter:.02,damp:.3,moss:.2});
    const s=.96;bricks(m,q,[lerp(a[0],e[0],.03),0,lerp(a[2],e[2],.03)],[lerp(b[0],c[0],.03),0,lerp(b[2],c[2],.03)],1.3,T,{run});bricks(m,q,[lerp(c[0],b[0],.03),0,lerp(c[2],b[2],.03)],[lerp(e[0],a[0],.03),0,lerp(e[2],a[2],.03)],.95,T,{run,shade:s});
    lid(m,[B(a,T),B(b,T),B(c,T),B(e,T)],.82);
    ashlar(m,q,B(add(a,o,.05),T-.24),B(add(b,o,.05),T-.24),.22,{thick:.5,courses:1,size:[.7,1.2],batter:0,moss:.12,blind:false});
    parapet(m,q,add(a,o,-.02),add(b,o,-.02),T,{h:1.25,length:L-.36,gap:.36,low:.40});parapet(m,q,c,e,T,{h:.55,solid:true,thick:.34});run+=L;}
  {const a=P(Ro,n),b=P(Ri,n);ashlar(m,q,B(a,-foot),B(b,-foot),foot+1.35,{thick:.6,courses:5,size:[.6,1.1],damp:.3,moss:.2});bricks(m,q,a,b,1.3,T);parapet(m,q,a,b,T,{h:1.25,length:1.1,gap:.36,low:.40});}
  return {body:m};};
// 치성: a square stands out of the wall, so that the foot of the wall can be seen.
export const chi={half:3.1,from:1.5,to:7};
const bastion=()=>{const m=new Model(),q=rng(2137),{half:X,from,to}=chi,T=wallTop;for(const [a,b] of [[[-X,0,to],[X,0,to]],[[X,0,to],[X,0,from]],[[-X,0,from],[-X,0,to]]]){ashlar(m,q,[a[0],-1.7,a[2]],[b[0],-1.7,b[2]],4.6,{thick:.6,courses:8,size:[.7,1.4],damp:.3,moss:.18});const s=v=>[v[0]*.985,0,v[2]-(v[2]===to?.05:0)];bricks(m,q,s(a),s(b),2.85,T);const out=unit([-(b[2]-a[2]),0,b[0]-a[0]]),o=y=>v=>add([v[0],y,v[2]],out,.05);ashlar(m,q,o(T-.24)(a),o(T-.24)(b),.22,{thick:.5,courses:1,size:[.8,1.4],batter:0,moss:.12,blind:false});parapet(m,q,a,b,T,{h:1.25,length:1.7});}
  lid(m,[[-X,T,from],[-X,T,to],[X,T,to],[X,T,from]],.82);return {body:m};};
// 공심돈: a tower of brick with rooms inside and a watch house on its head.
export const donSize={half:2.6,mid:4.3,top:8.6};
const hollowRoof={seed:2139,bays:['open','open'],w:1.55,depth:2.6,hip:1.0,rise:1.3,over:.85,base:.10,sill:.02,H:2.1,colours:true,back:'open',sides:'open',floor:false,steps:false,lift:.4,plaster:true};
const hollowTower=()=>{const m=new Model(),q=rng(2138),{half:X,top:T}=donSize,c=.8,ringOf=(h)=>[[-h+c,0,h],[h-c,0,h],[h,0,h-c],[h,0,-h+c],[h-c,0,-h],[-h+c,0,-h],[-h,0,-h+c],[-h,0,h-c]];
  const faces=(h0,h1,y0,y1,fn)=>{const A=ringOf(lerp(h0,h1,.5));A.forEach((a,i)=>fn(a,A[(i+1)%8],y0,y1,i));};
  faces(X+.1,X+.1,-1.7,2.0,(a,b)=>ashlar(m,q,[a[0],-1.7,a[2]],[b[0],-1.7,b[2]],3.7,{thick:.6,courses:7,size:[.6,1.2],damp:.3,moss:.18}));
  faces(X,X,1.95,5.2,(a,b,y0,y1)=>bricks(m,q,a,b,y0,y1));faces(X-.12,X-.12,5.2,T,(a,b,y0,y1)=>bricks(m,q,a,b,y0,y1));
  faces(X+.03,X+.03,0,0,(a,b)=>{for(const y of [5.12,T-.2])ashlar(m,q,[a[0],y,a[2]],[b[0],y,b[2]],.2,{thick:.4,courses:1,size:[.5,1],batter:0,moss:.1,blind:false});});
  faces(X-.12,X-.12,0,0,(a,b,_,__,i)=>{const L=len(sub(b,a)),d=unit(sub(b,a)),o=[-d[2],0,d[0]];if(i%2)return;for(const [y,off] of [[3.4,.16],[6.5,.03]])for(const f of [.2,.5,.8]){const p=add(add(a,d,L*f),o,off),w=.17,h=.42,arcs=range(7,k=>[Math.cos(Math.PI*(1-k/6))*w,h+Math.sin(Math.PI*k/6)*w]),pts=[[-w,0],[w,0],...arcs.reverse()].map(([u,v])=>m.vertex('A2_clay',add(add(p,d,u),[0,y+v,0]),o,[.1,.1],[.05,.045,.045]));for(let k=1;k<pts.length-1;k++)m.face('A2_clay',pts[0],pts[k],pts[k+1]);}});
  const top=ringOf(X-.12),id=top.map(p=>m.vertex('A3_brick',[p[0],T,p[2]],[0,1,0],[p[0]/1.6,p[2]/1.6],[.8,.8,.8]));for(let i=1;i<7;i++)m.face('A3_brick',id[0],id[i],id[i+1]);
  top.forEach((a,i)=>parapet(m,q,a,top[(i+1)%8],T,{h:.95,length:1.5,low:.3,thick:.34,solid:i%2===1}));
  const h=lifted(hall(hollowRoof),T-.02);h.body.add(m);return h;};
// 석축: six metres of retaining wall. The ground it holds back is level with its cap.
const revet=(seed,H,wharf=false)=>()=>{const m=new Model(),q=rng(seed);
  ashlar(m,q,[-3,-.6,.84],[3,-.6,.84],H+.6-.24,{thick:.62,batter:.12,size:wharf?[.8,1.5]:[.55,1.25],warm:.05,moss:wharf?.34:.18,dark:granite*(wharf?.82:.94),damp:wharf?.5:null});
  let x=-3;while(x<2.99){let w=q.in(1.0,1.7);if(3-x-w<.6)w=3-x;block(m,q,[x+w/2,H-.12,.22],[w/2-.006,.12,.62+q.in(0,.03)],{bevel:q.in(.12,.2),chips:3,rough:.016,n:[3,1,2],dark:granite*q.in(.9,1.12),warm:q.in(0,.07),moss:.10});x+=w;}
  if(wharf)for(const px of [-2.2,1.9]){pole(m,q,[[px,H-.1,.56],[px+.02,H+.62,.58]],.11,.10,{kind:'grey',sides:9,step:1,knots:.03,dark:.7});rope(m,q,Array.from({length:22},(_,i)=>[px+Math.cos(i*.9)*.13,H+.30+i*.007,.57+Math.sin(i*.9)*.13]),.018);}
  return {body:m};};
// 월대 계단: a broad flight between two cheek stones. High end at -Z, level with a terrace of H.
const flight=(seed,H,W=2.9,run=6.2)=>()=>{const m=new Model(),q=rng(seed),n=Math.round(H/.2);
  for(let i=0;i<n;i++){const y=H*(n-i)/n,z=-run/2+run*(i+.5)/n;let x=-W;while(x<W-.01){let w=q.in(1.1,2.0);if(W-x-w<.7)w=W-x;block(m,q,[x+w/2,y-.13,z+.05],[w/2-.005,.13,run/n/2+.10],{bevel:q.in(.10,.18),chips:3,rough:.013,n:[3,1,1],dark:granite*q.in(.84,1.08),warm:q.in(0,.07),moss:i>n*.8?.16:.05});x+=w;}}
  for(const s of [-1,1]){const k=6;for(let i=0;i<k;i++){const t=(i+.5)/k,y=H*(1-t);block(m,q,[s*(W+.24),y*.5-.1,-run/2+run*t],[.23,y*.5+.34,run/k/2-.004],{bevel:.12,chips:3,rough:.02,n:[1,2,2],dark:granite*q.in(.86,1.04),warm:.04,moss:.12});}
    ashlar(m,q,s>0?[W,-.5,-run/2+.3]:[-W,-.5,-run/2+.6],s>0?[W,-.5,-run/2+.6]:[-W,-.5,-run/2+.3],H+.3,{thick:.3,moss:.1});}
  // The landing it comes up on: two courses let into the terrace.
  for(const row of [0,1]){let x=-W-.2;while(x<W+.19){let w=q.in(1.2,2.1);if(W+.2-x-w<.7)w=W+.2-x;block(m,q,[x+w/2,H-.125,-run/2-.35-row*.7],[w/2-.005,.13,.345],{bevel:.12,chips:2,rough:.012,n:[2,1,2],dark:granite*q.in(.86,1.04),warm:.05});x+=w;}}
  return {body:m};};
// 박석: broad worn flags, laid close, no two alike.
const paving=(seed,rise=0)=>()=>{const m=new Model(),q=rng(seed),rows=5;for(let r=0,z=-2;r<rows;r++){const d=4/rows;let x=-3+(r%2)*.2;while(x<2.7){const w=Math.min(q.in(.75,1.6),3-x),gone=q()<.06;if(!gone)block(m,q,[x+w/2,q.in(-.075,-.05)+rise*(x+w/2),z+d/2+q.in(-.02,.02)],[w/2-.02,.10,d/2-.02],{yaw:q.in(-.02,.02),pitch:q.in(-.010,.010),roll:Math.atan(rise)+q.in(-.006,.006),bevel:q.in(.2,.32),chips:3,rough:.014,n:[2,1,2],dark:granite*q.in(.74,1.04),warm:q.in(0,.08),moss:q.in(.02,.2)});x+=w;}z+=d;}return {body:m};};
// 담장: three metres of yard wall under its own little roof.
// 먼 지붕들: a whole block of the town for where nobody goes. Walls, roofs, a few lamps.
const quarter=seed=>()=>{const body=new Model(),roof=new Model(),win=new Model(),q=rng(seed),quad=(m,name,pts,n,tint)=>m.face(name,...pts.map((p,i)=>m.vertex(name,p,n,[i&1?.8:.1,i>1?.8:.1],tint)));
  const house=(x,z,W,D,H,R,turn)=>{const P=(a,y,b)=>turn?[x+b,y,z-a]:[x+a,y,z+b],N=(a,y,b)=>turn?[b,y,-a]:[a,y,b],lit=q()<.55,wall=mul([1.0,1.04,1.0],q.in(.55,.95)),tile=q.in(.62,.92),o=.75;
    for(const s of [1,-1]){quad(body,'A2_clay',s>0?[P(-W,-1.4,D),P(W,-1.4,D),P(W,H,D),P(-W,H,D)]:[P(W,-1.4,-D),P(-W,-1.4,-D),P(-W,H,-D),P(W,H,-D)],N(0,0,s),wall);quad(body,'A2_clay',s>0?[P(W,-1.4,D),P(W,-1.4,-D),P(W,H+R*.4,-D*.3),P(W,H+R*.4,D*.3)]:[P(-W,-1.4,-D),P(-W,-1.4,D),P(-W,H+R*.4,D*.3),P(-W,H+R*.4,-D*.3)],N(s,0,0),wall);}
    const prof=[[D+o,H-.22],[D*.5,H+R*.36],[0,H+R]];
    for(const s of [1,-1])for(let j=0;j<2;j++){const [z0,y0]=prof[j],[z1,y1]=prof[j+1],n=unit(N(0,Math.abs(z0-z1),s*(y1-y0))),k=Math.round(W*2.6);for(let i=0;i<k;i++){const a=lerp(-W-o,W+o,i/k),b=lerp(-W-o,W+o,(i+1)/k),m=(a+b)/2,rise=.08;for(const [u,v,hu,hv] of [[a,m,0,rise],[m,b,rise,0]]){const t=mul([.46,.50,.55],tile*(hu?0.82:1.08));quad(roof,'A2_tile',s>0?[P(u,y0+hu,s*z0),P(v,y0+hv,s*z0),P(v,y1+hv,s*z1),P(u,y1+hu,s*z1)]:[P(v,y0+hv,s*z0),P(u,y0+hu,s*z0),P(u,y1+hu,s*z1),P(v,y1+hv,s*z1)],n,t);}}}
    {const h=.34;for(const s of [1,-1])quad(roof,'A2_tile',s>0?[P(-W-o,H+R-.1,.16),P(W+o,H+R-.1,.16),P(W+o,H+R+h,.10),P(-W-o,H+R+h,.10)]:[P(W+o,H+R-.1,-.16),P(-W-o,H+R-.1,-.16),P(-W-o,H+R+h,-.10),P(W+o,H+R+h,-.10)],N(0,0,s),[.40,.43,.47]);quad(roof,'A2_tile',[P(-W-o,H+R+h,.10),P(W+o,H+R+h,.10),P(W+o,H+R+h,-.10),P(-W-o,H+R+h,-.10)],[0,1,0],[.52,.56,.60]);}
    if(lit)for(let i=0,n=1+(q()*2|0);i<n;i++){const a=q.in(-W*.7,W*.7-.8);quad(win,'A2_paper',[P(a,1.0,D+.03),P(a+.8,1.0,D+.03),P(a+.8,H-.5,D+.03),P(a,H-.5,D+.03)],N(0,0,1),[.8,.8,.8]);}};
  // Courtyard houses: a main wing to the south, one or two at right angles, a wall between neighbours.
  for(let r=0;r<3;r++)for(let c=0;c<3;c++){const x=-10+c*10+q.in(-.3,.3),z=-8+r*8+q.in(-.25,.25);house(x,z-1.6,q.in(3.5,4.2),q.in(1.5,1.8),q.in(2.6,3),q.in(1.4,1.9),false);if(q()<.85)house(x+(q()<.5?-2.9:2.9),z+1.9,q.in(1.4,1.8),1.2,q.in(2.2,2.5),q.in(1,1.3),true);
    for(const s of [1,-1])quad(body,'A2_clay',s>0?[[x-4.7,-1,z+3.8],[x+4.7,-1,z+3.8],[x+4.7,1.8,z+3.8],[x-4.7,1.8,z+3.8]]:[[x+4.7,-1,z+3.6],[x-4.7,-1,z+3.6],[x-4.7,1.8,z+3.6],[x+4.7,1.8,z+3.6]],[0,0,s],[.62,.66,.64]);quad(roof,'A2_tile',[[x-4.7,1.86,z+3.95],[x+4.7,1.86,z+3.95],[x+4.7,2.02,z+3.7],[x-4.7,2.02,z+3.7]],unit([0,1,.6]),[.42,.45,.5]);}
  return {body,roof,...(win.parts.size?{window:win}:{})};};
const yardWall=(seed,{h=1.72,L=3,half=false}={})=>()=>{const body=new Model(),roof=new Model(),q=rng(seed);
  dryWall(body,q,[-L/2,0,.24],[L/2,0,.24],{height:.78,thick:.30,size:[.16,.42],moss:.18,dark:1.02,warm:.05,blind:true,faces:22,clay:[.62,.58,.50]});dryWall(body,q,[L/2,0,-.24],[-L/2,0,-.24],{height:.78,thick:.30,size:[.16,.42],moss:.18,dark:1.0,warm:.05,blind:true,faces:22,clay:[.62,.58,.50]});
  // Earth courses with broken tile laid between them.
  for(const s of [1,-1]){const n=Math.round(L*2.67),m=5,z=s*.215,ids=range(m+1,j=>range(n+1,i=>{const x=lerp(-L/2,L/2,i/n),y=lerp(.68,h,j/m),k=.86+.26*fbm(x*1.7+seed,y*2,s,3);return body.vertex('A2_clay',[x,y,z+s*.02*(fbm(x*2,y*2,seed,2)-.5)],[0,0,s],[x*.42,y*.42],[1.12*k,1.02*k,.86*k]);}));for(let j=0;j<m;j++)for(let i=0;i<n;i++)body.face('A2_clay',...(s>0?[ids[j][i],ids[j][i+1],ids[j+1][i+1],ids[j+1][i]]:[ids[j][i],ids[j+1][i],ids[j+1][i+1],ids[j][i+1]]));
    for(const y of [.98,1.24,1.50,1.78,2.06])if(y<h-.1)for(let i=0,k=L*3;i<k;i++)if(q()<.86)block(body,q,[-L/2+(i+.5)*L/k,y+q.in(-.012,.012),z],[L/k*.43,.018,.035],{name:'A2_tile',bevel:.3,rough:0,chips:0,n:[1,1,1],faces:12,tint:()=>[.46,.50,.54]});}
  tiledRoof({roof,frame:body,ends:null},q,{W:L/2,D:.52,eave:h+.02,top:h+.36,hip:0,lift:0,gap:.30,rafter:9});
  return {body,roof};};
// 솟을대문: the gate of a house that once received guests.
const tallGate=()=>{const parts=hall({seed:2141,bays:['open'],w:2.9,depth:1.5,hip:0,rise:1.0,over:.85,base:.10,sill:.02,H:3.25,floor:false,steps:false,back:'open',sides:'plaster'}),q=rng(2142),b=parts.body;
  for(const s of [-1,1]){const r=turner(s*1.25);for(let i=0;i<4;i++){const o=r([s*-(.16+i*.30),0,0]);beam(b,q,[s*1.32+o[0],.16,-.35+o[2]],[s*1.32+o[0],2.72,-.35+o[2]],.29,.06,{up:r([0,0,1]),kind:'brown',dark:.66,step:1});}}
  beam(b,q,[-1.4,2.86,0],[1.4,2.86,0],.18,.26,{up:[0,1,0],kind:'brown',dark:.7});return parts;};

const quick={rays:14,reach:1.1},far={...quick,keep:.86};
const town={ratios:[.40,.12],errors:[.05,.16]};
export default {
  ...Object.fromEntries(Object.keys(halls).map(id=>[id,{make:plain(id),bake:{...quick,...town}}])),
  archive:{make:archive,bake:{...quick,...town}},
  workshop:{make:workshop,bake:{...quick,...town}},
  'town-wall':{make:()=>wall(),bake:far},
  'town-wall-b':{make:()=>wall({seed:2121}),bake:far},
  'town-wall-broken':{make:()=>wall({broken:true,seed:2122}),bake:far},
  'wall-stair':{make:wallStair,bake:far},
  'town-gate':{make:gate,bake:{...quick,...town,keep:.8}},barbican:{make:barbican,bake:far},bastion:{make:bastion,bake:far},'hollow-tower':{make:hollowTower,bake:{...quick,...town,keep:.8}},'town-wall-plain':{make:()=>wall({parapet:false,seed:2122}),bake:far},
  revet:{make:revet(2150,3.6),bake:far},'revet-low':{make:revet(2154,1.9,true),bake:far},paving:{make:paving(2158),bake:quick},'paving-rise':{make:paving(2159,.054),bake:quick},flight:{make:flight(2166,3.6),bake:quick},'flight-low':{make:flight(2168,1.8,2.9,3.4),bake:quick},
  ...Object.fromEntries(['row-shops','row-rooms','cloister','inner-gate','great-hall'].map(id=>[id,{make:plain(id),bake:{...quick,...town}}])),
  'quarter-a':{make:quarter(2170),bake:{rays:9,reach:1.2,ratios:[.6,.4]}},'quarter-b':{make:quarter(2177),bake:{rays:9,reach:1.2,ratios:[.6,.4]}},'long-wall':{make:yardWall(2146,{h:2.3,L:9}),bake:far},
  'yard-wall':{make:yardWall(2140),bake:far},
  'yard-wall-b':{make:yardWall(2143,{h:1.62}),bake:far},
  'tall-gate':{make:tallGate,bake:quick},
};
