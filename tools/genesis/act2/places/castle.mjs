// 3막 · the buildings of the river town, each a line or two of the workshop in town.mjs.
import {add,beam,block,boulder,clamp,cord,curve,dryWall,fbm,hoop,iron,jar,lerp,mix,Model,mul,noise,pole,range,rng,rope,sheet,smooth,stoneTint,sweep,TAU,turner,unit} from './lib.mjs';
import {ashlar,granite,green,hall,lime,pigment,red,tiledRoof} from './town.mjs';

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

// ------------------------------------------------------------------- 성문
// 진서문: a granite arch 4.4 m wide with a tiled gate tower on it. The road runs
// along Z; the field side is +Z. The deck is the wall's own height.
export const arch={half:2.2,spring:2.3,top:4.05,wide:5.2,deep:3.5};
const gate=()=>{
  const body=new Model(),q=rng(2130),{half:A,spring:S,top:T,wide:W,deep:D}=arch,H=wallTop,mural=new Model();
  const yAt=x=>S+(T-S)*Math.sqrt(Math.max(0,1-(x/A)**2));
  for(const s of [1,-1]){
    const z=s*D,flip=s>0;
    // Piers beside the opening, then the ring of voussoirs, then what lies on it.
    for(const [x0,x1] of [[-W,-A],[A,W]])ashlar(body,q,flip?[x0,-.5,z]:[x1,-.5,z],flip?[x1,-.5,z]:[x0,-.5,z],S+.5,{thick:.7,courses:5,size:[.8,1.5],batter:.03,damp:.3,moss:.08});
    const n=13;for(let i=0;i<n;i++){const a0=Math.PI*i/n,a1=Math.PI*(i+1)/n,a=(a0+a1)/2,x=-Math.cos(a)*(A+.30),y=S+Math.sin(a)*(T-S+.30),slope=Math.atan2(Math.cos(a)*(T-S+.3),Math.sin(a)*(A+.3));block(body,q,[x,y,z-s*.33],[(A+.3)*Math.PI/n*.46,.34,.36],{roll:slope,bevel:.12,chips:2,rough:.012,n:[2,2,1],dark:granite*q.in(.95,1.12),moss:.04});}
    const m=5,h0=S;for(let r=0;r<m;r++){const y0=lerp(h0,H,r/m),y1=lerp(h0,H,(r+1)/m),ym=(y0+y1)/2,k=ym<T+.58?(A+.60)*Math.sqrt(Math.max(0,1-((ym-S)/(T-S+.62))**2)):0;for(const side of k>.2?[-1,1]:[0]){const a=side<0?-W:side>0?k:-W,b=side<0?-k:W;ashlar(body,q,flip?[a,y0,z]:[b,y0,z],flip?[b,y0,z]:[a,y0,z],y1-y0,{thick:.62,courses:1,size:[.6,1.2],batter:.0,moss:.06});}}
  }
  // Inside: side walls, and a vault of boards with the painting on them.
  for(const s of [1,-1])ashlar(body,q,s>0?[-A,-.5,D-.4]:[A,-.5,-D+.4].map((v,i)=>v),s>0?[-A,-.5,-D+.4]:[A,-.5,D-.4],S+.5,{thick:.4,courses:5,size:[.8,1.4],batter:0,dark:granite*.85,moss:.02});
  {const nu=30,nv=16,id=range(nv+1,j=>range(nu+1,i=>{const a=Math.PI*i/nu,x=-Math.cos(a)*A,y=S+Math.sin(a)*(T-S),z=lerp(-D+.05,D-.05,j/nv);return mural.vertex('A2_mural',[x,y,z],unit([Math.cos(a)*(T-S),-Math.sin(a)*A,0]),[i/nu,1-j/nv],[1,1,1]);}));for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)mural.face('A2_mural',id[j][i],id[j][i+1],id[j+1][i+1],id[j+1][i]);}
  for(const [a,b] of [[[W,-.5,D],[W,-.5,-D]],[[-W,-.5,-D],[-W,-.5,D]]])ashlar(body,q,a,b,H+.5,{courses:9,thick:.5,size:[.7,1.3],moss:.12,damp:.2});
  for(let i=0;i<11;i++)for(let j=0;j<8;j++)block(body,q,[-W+(i+.5)*W*2/11,H-.05,-D+(j+.5)*D*2/8],[W/11-.005,.07,D/8-.005],{bevel:.10,chips:1,rough:.015,n:[1,1,1],faces:14,blind:[0,-1,0],dark:granite*q.in(.80,1),moss:.10});
  // Parapets: field side with merlons, street side low.
  for(const s of [1,-1]){const z=s*(D-.02);ashlar(body,q,s>0?[-W,H,z]:[W,H,z],s>0?[W,H,z]:[-W,H,z],s>0?.95:.42,{thick:.42,courses:s>0?2:1,size:[.7,1.2],batter:0,blind:false});for(let i=0;i<9;i++)block(body,q,[-W+(i+.5)*W*2/9,H+(s>0?1.02:.49),z-s*.21],[W/9-.004,.08,.30],{bevel:.25,chips:2,n:[2,1,1],faces:22,dark:granite*.92,moss:.2});}
  // The two leaves, iron-bound, pushed back against the passage walls.
  const leaves=new Model();for(const s of [-1,1]){const x=s*(A-.16);for(let i=0;i<6;i++)beam(leaves,q,[x,.05,-D+.65+i*.33],[x,3.0,-D+.65+i*.33],.32,.12,{up:[s,0,0],kind:'brown',dark:.62,step:1});for(let j=0;j<9;j++)for(let i=0;i<6;i++)block(leaves,q,[x-s*.075,.25+j*.33,-D+.65+i*.33],[.02,.15,.15],{name:'A2_iron',bevel:.1,rough:0,chips:0,n:[1,1,1],faces:12,tint:()=>[.72,.66,.60]});}
  // 문루: three bays by two, open all round.
  const tower=lifted(hall({seed:2131,bays:['open','open','open'],w:[2.1,2.7,2.1],depth:4.2,hip:1.8,rise:2.0,over:1.35,base:.16,sill:.05,H:2.75,colours:true,plaster:true,lift:.55,back:'open',sides:'open',steps:false,floor:false}),H-.02);
  {const g=new Model(),X=3.45,Z=2.1,F=H+.2;for(const [a,b] of [[[-X,Z],[X,Z]],[[X,Z],[X,-Z]],[[X,-Z],[1.2,-Z]],[[-1.2,-Z],[-X,-Z]],[[-X,-Z],[-X,Z]]]){const P=(t,y)=>[lerp(a[0],b[0],t),F+y,lerp(a[1],b[1],t)];for(const y of [.12,.74])beam(g,q,P(0,y),P(1,y),.07,.09,{kind:'brown',step:2});const n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.32);for(let i=1;i<n;i++)beam(g,q,P(i/n,.14),P(i/n,.72),.05,.05,{up:[0,0,1],kind:'brown',step:2});}tower.body.add(pigment(g,red));}
  tower.body.add(body);return {...tower,mural,leaves};
};
// 담장: three metres of yard wall under its own little roof.
const yardWall=(seed,{h=1.72,L=3,half=false}={})=>()=>{const body=new Model(),roof=new Model(),q=rng(seed);
  dryWall(body,q,[-L/2,0,.24],[L/2,0,.24],{height:.78,thick:.30,size:[.16,.42],moss:.18,dark:1.02,warm:.05,blind:true,faces:22,clay:[.62,.58,.50]});dryWall(body,q,[L/2,0,-.24],[-L/2,0,-.24],{height:.78,thick:.30,size:[.16,.42],moss:.18,dark:1.0,warm:.05,blind:true,faces:22,clay:[.62,.58,.50]});
  // Earth courses with broken tile laid between them.
  for(const s of [1,-1]){const n=8,m=5,z=s*.215,ids=range(m+1,j=>range(n+1,i=>{const x=lerp(-L/2,L/2,i/n),y=lerp(.68,h,j/m),k=.86+.26*fbm(x*1.7+seed,y*2,s,3);return body.vertex('A2_clay',[x,y,z+s*.02*(fbm(x*2,y*2,seed,2)-.5)],[0,0,s],[x*.42,y*.42],[1.12*k,1.02*k,.86*k]);}));for(let j=0;j<m;j++)for(let i=0;i<n;i++)body.face('A2_clay',...(s>0?[ids[j][i],ids[j][i+1],ids[j+1][i+1],ids[j+1][i]]:[ids[j][i],ids[j+1][i],ids[j+1][i+1],ids[j][i+1]]));
    for(const y of [.98,1.24,1.50])if(y<h-.1)for(let i=0;i<9;i++)if(q()<.86)block(body,q,[-L/2+(i+.5)*L/9,y+q.in(-.012,.012),z],[L/18*.86,.018,.035],{name:'A2_tile',bevel:.3,rough:0,chips:0,n:[1,1,1],faces:12,tint:()=>[.46,.50,.54]});}
  tiledRoof({roof,frame:body,ends:null},q,{W:L/2,D:.52,eave:h+.02,top:h+.36,hip:0,lift:0,gap:.30,rafter:9});
  return {body,roof};};
// 솟을대문: the gate of a house that once received guests.
const tallGate=()=>{const parts=hall({seed:2141,bays:['open'],w:2.9,depth:1.5,hip:0,rise:1.0,over:.85,base:.10,sill:.02,H:3.25,floor:false,steps:false,back:'open',sides:'plaster'}),q=rng(2142),b=parts.body;
  for(const s of [-1,1]){const r=turner(s*1.25);for(let i=0;i<4;i++){const o=r([s*-(.16+i*.30),0,0]);beam(b,q,[s*1.32+o[0],.16,-.35+o[2]],[s*1.32+o[0],2.72,-.35+o[2]],.29,.06,{up:r([0,0,1]),kind:'brown',dark:.66,step:1});}}
  beam(b,q,[-1.4,2.86,0],[1.4,2.86,0],.18,.26,{up:[0,1,0],kind:'brown',dark:.7});return parts;};

const quick={rays:14,reach:1.1};
const town={ratios:[.40,.12],errors:[.05,.16]};
export default {
  ...Object.fromEntries(Object.keys(halls).map(id=>[id,{make:plain(id),bake:{...quick,...town}}])),
  archive:{make:archive,bake:{...quick,...town}},
  workshop:{make:workshop,bake:{...quick,...town}},
  'town-wall':{make:()=>wall(),bake:quick},
  'town-wall-b':{make:()=>wall({seed:2121}),bake:quick},
  'town-wall-broken':{make:()=>wall({broken:true,seed:2122}),bake:quick},
  'wall-stair':{make:wallStair,bake:quick},
  'town-gate':{make:gate,bake:{...quick,...town}},
  'yard-wall':{make:yardWall(2140),bake:quick},
  'yard-wall-b':{make:yardWall(2143,{h:1.62}),bake:quick},
  'tall-gate':{make:tallGate,bake:quick},
};
