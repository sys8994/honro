// 23장 · 물길을 낀 도심. Houses of one to four storeys that stand eave to eave, and what joins them up.
// One set of numbers makes the timber and the hulls (watersideHulls): a floor that is drawn can be stood on, a roof that is
// drawn can be walked. Storeys keep common heights, so that roofs, galleries and the upper street meet wherever they touch:
// the eave of one storey 2.9, a gallery 3.3, the next 6.2, the next 8.9 over the ground.
import {add,beam,block,boxHull,cord,jar,lerp,mix,Model,pole,range,rng,roundHull,sheet} from './lib.mjs';
import {ashlar,clampHull,granite,hall,hallHulls,lime} from './town.mjs';
import {joined,lifted,wallTop} from './castle.mjs';
import {lean,one} from './covers.mjs';
import {fired,laying,weights} from './roofs.mjs';

export const level=[0,3.3,6.2,8.9],storey=[2.5,2.18,2.0,2.1];
const {house,tight,poor,pan,panWide,bark}=laying,slatey=mix(fired.slate,fired.ink,.45);
const roof=(lay,base,o={},shape={})=>one({lift:.10,sag:.03,settle:.02,...shape},{lay,ridge:{layers:2,w:.11,h:.05},...o,age:{base,spread:.15,odd:.06,kiln:[fired.slate,fired.umber],moss:.3,lichen:.3,...o.age}},o.more);
const clay=[1.18,1.02,.78],grey=[1.02,.98,.88];

// Every house: bays of each storey (front, back, two sides), and how far its floor goes out past the walls: [front, back, left, right].
// open: places along a gallery without a rail [side, from, to] in metres. rise follows the roof's half depth: under 30 degrees.
export const houses={
  'low-shop':{seed:3301,w:[1.9,1.9,1.9],depth:2.5,over:.55,storeys:[{bays:['open','board','open'],back:'plaster',sides:'plaster'}],roof:roof(house,slatey),goods:'jars'},
  'low-row':{seed:3302,w:[1.75,1.75,1.75],depth:2.5,over:.55,wall:clay,storeys:[{bays:['window','door','plaster'],back:['plaster','window','plaster'],sides:['board','window']}],lit:true,roof:roof(panWide,fired.umber,{ridge:{layers:1,w:.15,h:.07,end:'none'},verge:'none',age:{odd:.2,kiln:[fired.brown,fired.ash,fired.slate]},more:(s,out,q,d)=>{if(!d){weights(out.roof,s.face('front'),q,{poles:1,stones:4,lift:.10});weights(out.roof,s.face('back'),q,{poles:1,stones:3,lift:.10});}}}),goods:'wood'},
  'low-store':{seed:3303,w:[2.4,2.5],depth:3.0,over:.6,storeys:[{bays:['open','open'],back:'slat',sides:['board','plaster']}],roof:roof(tight,mix(fired.ash,fired.slate,.5),{age:{moss:.6,runs:.4}}),goods:'sacks'},
  'low-hut':{seed:3304,w:[2.3],depth:2.3,over:.5,wall:grey,storeys:[{bays:['door'],back:'plaster',sides:['window','plaster']}],lit:true,roof:roof(poor??pan,mix(fired.umber,fired.ash,.4),{age:{odd:.2,moss:.8}})},
  'two-front':{seed:3305,w:[1.55,1.6,1.55],depth:2.9,over:.75,wall:lime,lit:true,decks:[[1.05,.12,.12,.12]],open:[['front',-2.45,-1.25]],pent:true,
    storeys:[{bays:['open','board','open'],back:'plaster',sides:['window','plaster']},{bays:['paper','paper','window'],back:['window','plaster','paper'],sides:['window','paper']}],roof:roof(house,slatey,{gable:'plaster',ridge:{layers:3,w:.12}},{lift:.16}),goods:'jars',hang:'line'},
  'two-round':{seed:3306,w:[1.9,1.9],depth:2.7,over:.8,hip:1.15,wall:clay,lit:true,decks:[[1.0,.12,.12,1.0]],ends:['front-left'],
    storeys:[{bays:['door','open'],back:'plaster',sides:['window','board']},{bays:['window','paper'],back:['paper','plaster'],sides:['window','paper']}],roof:roof(tight,fired.ink,{gable:'plaster',ridge:{layers:3,w:.12}},{lift:.24}),goods:'wood',hang:'blind'},
  'two-board':{seed:3307,w:[1.8,1.8,1.8],depth:3.0,over:.7,wall:grey,lit:true,decks:[[.95,.95,.12,.12]],open:[['front',1.3,2.7],['back',-.7,.7]],
    storeys:[{bays:['board','open','board'],back:['board','door','board'],sides:'board'},{bays:['slat','paper','slat'],back:['slat','door','slat'],sides:'board'}],roof:roof(pan,mix(fired.umber,fired.slate,.5),{age:{moss:.7,runs:.5}}),goods:'sacks',hang:'fish'},
  // 객주: the lane goes through under its upper rooms.
  'inn':{seed:3308,w:[2.0,2.45,1.9,1.55],depth:3.2,over:.95,hip:1.5,wall:lime,lit:true,landmark:true,decks:[[1.0,1.0,.12,.12],[.12,.12,.12,.12]],open:[['front',-3.9,-2.7]],ends:['front-left','front-right'],way:1,
    storeys:[{bays:['open','open','board','window'],back:['window','open','door','plaster'],sides:['plaster','window']},{bays:['paper','paper','window','paper'],back:['window','paper','plaster','door'],sides:['window','plaster']},{bays:['paper','paper','paper','paper'],back:['paper','plaster','paper','plaster'],sides:'paper',w:[1.7,2.15,1.7,1.35],depth:2.5}],roof:roof(tight,mix(fired.ink,fired.slate,.3),{gable:'plaster',ridge:{layers:5,w:.14,style:'half'}},{lift:.36}),skirt:.95,goods:'jars',hang:'blind'},
  // 물목 누각: four storeys at the bend, the highest open to all sides.
  'tower':{seed:3309,w:[1.7,1.7],depth:3.5,over:1.1,hip:1.35,wall:lime,lit:true,landmark:true,decks:[[.95,.95,.95,.95],[.12,.12,.12,.12],[.80,.80,.80,.80]],open:[['front',-2.65,-1.45],['right',.15,1.45]],skirt:1.0,round:true,
    storeys:[{bays:['open','door'],back:'plaster',sides:['plaster','open']},{bays:['paper','paper'],back:'paper',sides:'paper'},{bays:['window','paper'],back:'paper',sides:'slat',w:[1.5,1.5],depth:3.1},{bays:['open','open'],back:'open',sides:'open',w:[1.35,1.35],depth:2.8}],roof:roof(tight,fired.ink,{gable:'plaster',ridge:{layers:5,w:.14,style:'half'}},{lift:.55}),goods:'jars'},
};
const wide=w=>w.reduce((s,v)=>s+v,0);
const spec=(h,i)=>{const s=h.storeys[i],last=i===h.storeys.length-1,w=s.w??h.w,depth=s.depth??h.depth,over=h.over;
  return {seed:h.seed+i*11,within:h.landmark?[2,5]:null,bays:s.bays,back:s.back,sides:s.sides,w,depth,base:i?.02:.22,sill:i?.02:.08,H:storey[i],hip:last?h.hip??0:0,over,rise:+((depth/2+over)*(h.hip?.60:.47)).toFixed(3),wall:h.wall??lime,floor:false,steps:false,plinth:!i,apron:.34,round:!!h.round,colours:false,cell:.5};};
const deckAt=(h,i)=>{const s=spec(h,i-1),X=wide(s.w)/2,Z=s.depth/2,[f,b,l,r]=h.decks[i-1];return {y:level[i],x0:-X-l,x1:X+r,z0:-Z-b,z1:Z+f,X,Z,out:{front:f,back:b,left:l,right:r}};};
// The rail of a gallery: runs along its outer edge, less the places left open.
const rails=(h,i)=>{const d=deckAt(h,i),rows=[],gaps=i===1?h.open??[]:[];
  for(const [side,a,b,at] of [['front',d.x0,d.x1,x=>[x,d.z1-.07]],['back',d.x0,d.x1,x=>[x,d.z0+.07]],['left',d.z0,d.z1,z=>[d.x0+.07,z]],['right',d.z0,d.z1,z=>[d.x1-.07,z]]]){
    if(d.out[side]<.5)continue;let from=a+.07;for(const [,p,q] of [...gaps.filter(g=>g[0]===side).sort((m,n)=>m[1]-n[1]),[side,b-.07,b]]){if(p-from>.25)rows.push([at(from),at(p)]);from=q;}}
  // The two short ends of a gallery that does not go round.
  for(const side of ['front','back'])if(d.out[side]>.5)for(const [end,x] of [['left',d.x0+.07],['right',d.x1-.07]])if(d.out[end]<.5&&!(i===1&&h.ends?.includes(side+'-'+end)))rows.push(side==='front'?[[x,d.Z+.05],[x,d.z1-.07]]:[[x,d.z0+.07],[x,-d.Z-.05]]);
  return rows;};
const frame={kind:'brown',step:1.2,hewn:.01,warp:.002,dark:.74};
function gallery(body,q,h,i){
  const d=deckAt(h,i),n=Math.round((d.z1-d.z0)/.27);
  for(let j=0;j<n;j++){const z=lerp(d.z0,d.z1,(j+.5)/n);beam(body,q,[d.x0,d.y-.035,z],[d.x1,d.y-.035,z],(d.z1-d.z0)/n-.008,.07,{kind:q()<.7?'brown':'grey',dark:q.in(.62,.92),step:3,hewn:.005,warp:.002,bevel:.06});}
  for(const z of [d.z0+.05,d.z1-.05])beam(body,q,[d.x0-.03,d.y-.17,z],[d.x1+.03,d.y-.17,z],.10,.20,frame);for(const x of [d.x0+.05,d.x1-.05])beam(body,q,[x,d.y-.17,d.z0],[x,d.y-.17,d.z1],.10,.20,frame);
  // Joists come through the wall; a brace under each where the floor goes out far.
  const ends=(a,b,y)=>{beam(body,q,a,b,.13,.15,{...frame,dark:.66});};
  for(const x of range(Math.max(2,Math.round((d.x1-d.x0)/1.0)),(j,)=>lerp(d.x0+.35,d.x1-.35,j/Math.max(1,Math.round((d.x1-d.x0)/1.0)-1)))){ends([x,d.y-.30,d.z0-.08],[x,d.y-.30,d.z1+.08]);
    for(const [s,o] of [[1,d.out.front],[-1,d.out.back]])if(o>.5)beam(body,q,[x,d.y-.95,s*(d.Z+.04)],[x,d.y-.34,s*(d.Z+o-.16)],.09,.10,{...frame,dark:.62});}
  for(const [a,b] of rails(h,i)){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.round(L/.95)),P=(t,y)=>[lerp(a[0],b[0],t),d.y+y,lerp(a[1],b[1],t)];
    for(let j=0;j<=m;j++){beam(body,q,P(j/m,-.05),P(j/m,.86),.075,.075,{...frame,up:[0,0,1],step:3});block(body,q,P(j/m,.90),[.055,.045,.055],{name:'A2_wood',bevel:.4,chips:0,n:[1,1,1],faces:12,tint:()=>[.5,.36,.27]});}
    for(const y of [.80,.42])beam(body,q,P(0,y),P(1,y),.055,y>.5?.075:.05,{...frame,step:2});
    const k=Math.round(L/.24);for(let j=1;j<k;j++)beam(body,q,P(j/k,.02),P(j/k,.42),.030,.030,{...frame,up:[0,0,1],step:3,dark:.66});}
}
// What the people of the house leave in front of it, under it and on its rails.
function belongings(m,q,h){
  const s=spec(h,0),X=wide(s.w)/2,Z=s.depth/2,F=.24,first=s.bays.findIndex((b,i)=>b==='open'&&i!==h.way),x0=-X+s.w.slice(0,Math.max(0,first)).reduce((a,v)=>a+v,0),w=s.w[Math.max(0,first)];
  if(first>=0){ // a counter of boards, a shelf on the back wall
    beam(m,q,[x0+.25,F+.62,Z-.42],[x0+w-.25,F+.62,Z-.42],.46,.06,{...frame,dark:.9});for(const x of [x0+.34,x0+w-.34])beam(m,q,[x,F,Z-.42],[x,F+.60,Z-.42],.34,.07,{...frame,up:[1,0,0]});
    for(const y of [.95,1.55])beam(m,q,[x0+.15,F+y,-Z+.28],[x0+w-.15,F+y,-Z+.28],.28,.04,{...frame,dark:.8});
    for(let i=0;i<7;i++){const x=lerp(x0+.35,x0+w-.35,i/6);if(q()<.8)jar(m,q,[x,F+(i%2?.97:1.57),-Z+.28],q.in(.18,.30),{sides:10,dark:q.in(.7,1)});}
    for(let i=0;i<3;i++)jar(m,q,[x0+.45+i*.38,F+.65,Z-.44],q.in(.14,.2),{sides:10,dark:q.in(.8,1.1)});
    for(let i=0;i<5;i++){const x=lerp(x0+.3,x0+w-.3,i/4),y=.3+storey[0]-.5;cord(m,q,[[x,y+.12,Z-.1],[x,y-.16,Z-.1]],.008);block(m,q,[x,y-.28,Z-.1],[.05,.13,.035],{name:i%2?'A2_wood':'A2_clay',bevel:.6,chips:1,n:[1,2,1],faces:16,tint:()=>i%2?[.7,.5,.34]:[1.0,.62,.36]});}
  }
  const sx=X+.10,at=-Z+.5;
  if(h.goods==='jars')for(let i=0;i<4;i++)jar(m,q,[-sx-.02,.20,at+i*.52],q.in(.42,.68),{sides:14,dark:q.in(.75,1)});
  if(h.goods==='wood')for(let j=0;j<4;j++)for(let i=0;i<8;i++)pole(m,q,[[-sx-.02,.30+j*.135,at+i*.16+(j%2)*.08],[-sx+.0-.30,.30+j*.135,at+i*.16+(j%2)*.08]],.068,.062,{kind:'brown',sides:6,step:3,dark:q.in(.7,1.1)});
  if(h.goods==='sacks')for(let i=0;i<4;i++)block(m,q,[x0+.5+(i%2)*.58,F+.16+(i>1?.28:0),-Z+.66],[.27,.15,.38],{name:'A2_straw',bevel:.6,chips:0,rough:.03,n:[2,2,2],faces:40,yaw:q.in(-.12,.12),tint:()=>[.95,.86,.66]});
  // The blind walls are where a household keeps what it has no room for.
  const end=(h.seed%3+1)%3,kinds=['mats','strings','ladder'];hung(m,q,[X+.10,0,0],[0,0,-1],[1,0,0],Z,kinds[end]);hung(m,q,[0,0,-Z-.10],[-1,0,0],[0,0,-1],X*.8,h.way===undefined&&s.back!=='slat'?kinds[(end+1)%3]:null);
  if(!h.decks)return;
  const d=deckAt(h,1),y=d.y;
  if(h.hang==='line'){const x0=-.6,x1=d.x1-.3,z=d.z1+.02;for(let i=0;i<3;i++){const x=lerp(x0,x1-.5,i/2),w=q.in(.42,.62),l=q.in(.5,.78);sheet(m,(u,v)=>[x+u*w,y+.84-v*l,z+.05+.03*Math.sin(u*9+i)+.05*v],{nu:5,nv:4,name:'A2_cloth',tint:()=>[[.94,.90,.80],[.48,.56,.60],[.86,.74,.56]][i%3]});}}
  if(h.hang==='blind')for(const [x,w] of [[-d.X+.95,1.35],[d.X-.95,1.25]])sheet(m,(u,v)=>[x+(u-.5)*w,y+storey[1]-.10-v*.92,d.Z+.16+.10*v*v],{nu:2,nv:9,name:'A2_straw',tint:(u,v)=>{const k=.66+.22*(Math.round((v??0)*9)%2);return [k,k*.86,k*.60];}});
  if(h.hang==='fish')for(let i=0;i<11;i++){const x=lerp(-d.X+.3,d.X-.3,i/10);cord(m,q,[[x,y+1.86,d.z1-.25],[x,y+1.66,d.z1-.25]],.006);block(m,q,[x,y+1.50,d.z1-.25],[.035,.17,.016],{name:'A2_clay',bevel:.5,chips:0,n:[1,2,1],faces:14,tint:()=>[.74,.66,.52]});if(i===10){pole(m,q,[[-d.X+.1,y+1.88,d.z1-.25],[d.X-.1,y+1.88,d.z1-.25]],.03,.026,{kind:'grey',sides:6,step:2});for(const e of [-1,1])beam(m,q,[e*(d.X-.15),y+1.9,d.Z],[e*(d.X-.15),y+1.9,d.z1-.15],.06,.07,frame);}}
  for(let i=0;i<2;i++)jar(m,q,[d.X-.35-i*.36,y,d.Z+.28],q.in(.24,.36),{sides:12,dark:.9});
}
// Against a wall: `along` it, `out` from it, half its length free.
function hung(m,q,at,along,out,half,kind){
  if(!kind)return;const P=(u,y,o)=>[at[0]+along[0]*u+out[0]*o,y,at[2]+along[2]*u+out[2]*o],L=half-.35,straw=()=>[.92,.82,.58];
  if(kind==='mats'){ // rolled mats stood on end, a winnowing tray and a sieve on pegs
    for(let i=0;i<3;i++)pole(m,q,[P(-L+.12+i*.25,.16,.14),P(-L+.16+i*.25,1.5-i*.16,.05)],.095,.09,{kind:'grey',sides:9,step:.3,dark:1.35});
    for(const [u,y,z] of [[L*.35,1.86,.19],[L*.35+.52,1.66,.15]]){const ring=range(15,i=>{const a=i/14*Math.PI*2;return P(u+Math.cos(a)*z,y+Math.sin(a)*z,.07);});cord(m,q,ring,.018);sheet(m,(a,b)=>{const t=a*Math.PI*2,k=b*z;return P(u+Math.cos(t)*k,y+Math.sin(t)*k,.045);},{nu:12,nv:2,name:'A2_straw',tint:straw,flip:out[0]+out[2]<0});}
  }else if(kind==='strings'){ // a pole under the eave, strings of persimmon and garlic
    pole(m,q,[P(-L,2.30,.16),P(L,2.28,.16)],.028,.024,{kind:'grey',sides:6,step:1.5});
    for(let i=0,n=Math.round(L*2/.19);i<n;i++){const u=lerp(-L+.1,L-.1,i/(n-1)),k=3+Math.floor(q()*4),red=i%5<3;cord(m,q,[P(u,2.28,.16),P(u,2.22-k*.11,.16)],.005);for(let j=0;j<k;j++)block(m,q,P(u,2.18-j*.11,.16),[.034,.038,.034],{name:'A2_clay',bevel:.6,chips:0,n:[1,1,1],faces:10,tint:()=>red?[1.15,.46,.20]:[1.1,1.04,.9]});}
    for(let i=0;i<2;i++)jar(m,q,P(L-.3-i*.42,.05,.30),q.in(.34,.48),{sides:12,dark:q.in(.8,1)});
  }else{ // a ladder on its pegs, a yoke, wood split for the morning
    for(const y of [1.46,1.80])pole(m,q,[P(-L,y,.11),P(L*.7,y+.02,.11)],.030,.026,{kind:'brown',sides:6,step:1,knots:.04});
    for(let i=0,n=Math.round(L*1.7/.3);i<n;i++)pole(m,q,[P(lerp(-L+.1,L*.7-.1,i/(n-1)),1.44,.11),P(lerp(-L+.1,L*.7-.1,i/(n-1)),1.84,.11)],.018,.018,{kind:'brown',sides:5,step:1});
    for(let j=0;j<4;j++)for(let i=0;i<7-j%2;i++)pole(m,q,[P(-L+.12+i*.15+(j%2)*.07,.10+j*.13,.04),P(-L+.12+i*.15+(j%2)*.07,.10+j*.13,.34)],.066,.06,{kind:'brown',sides:6,step:3,dark:q.in(.7,1.15)});
  }
}
// A narrow roof along the foot of a storey, on the sides that have no gallery.
const skirts=(h,i)=>{const s=spec(h,i-1),X=wide(s.w)/2,Z=s.depth/2,o=h.skirt,y=level[i]-.10;return o?[[0,Z,0,X],[0,-Z,Math.PI,X],[X,0,Math.PI/2,Z],[-X,0,-Math.PI/2,Z]].map(([x,z,yaw,half])=>({x,z,yaw,half,o,eave:y-.42,top:y})):[];};
const build=id=>()=>{const h=houses[id],n=h.storeys.length;let all=null;
  h.storeys.forEach((_,i)=>{const s=spec(h,i),last=i===n-1,parts=hall({...s,cover:last?h.roof:()=>null});if(!last)delete parts.roof;if(i)lifted(parts,level[i]-.04);all=all?joined(all,parts):parts;});
  const q=rng(h.seed+77);for(let i=1;i<n;i++)gallery(all.body,q,h,i);
  const tiles=[all.roof.model,...all.roof.far],under=i=>h.skirt?skirts(h,i):[];
  if(h.skirt)for(const i of [2])for(const s of under(i))tiles.forEach((m,d)=>lean({roof:m,frame:d?new Model():all.body,ends:null},rng(h.seed+d),{at:[s.x+Math.sin(s.yaw)*s.o/2,0,s.z+Math.cos(s.yaw)*s.o/2],yaw:s.yaw,W:s.half+s.o*.62,D:s.o/2+.04,eave:s.eave,top:s.top,seed:h.seed%89,detail:d,how:{lay:tight,rafter:.5,age:{base:fired.ink,spread:.12,moss:.3}}}));
  if(h.pent){const s=spec(h,0),X=wide(s.w)/2,Z=s.depth/2;tiles.forEach((m,d)=>lean({roof:m,frame:d?new Model():all.body,ends:null},rng(h.seed+d+5),{at:[0,0,-Z-.42],yaw:Math.PI,W:X+.2,D:.46,eave:2.55,top:2.95,seed:h.seed%83,detail:d,how:{lay:pan,rafter:.5,age:{base:fired.umber,spread:.2,odd:.15,moss:.7}}}));}
  belongings(all.body,q,h);return all;};

// Roof planes that follow the drawn curve (belly .44), so that a foot is on the tile.
const planes=(s,y)=>{const X=wide(s.w)/2,W=X+s.over,D=s.depth/2+s.over,E=y+s.base+s.sill+s.H+.10,out=[],f=t=>E+s.rise*((1-t)*.56+(1-t)**2*.44)+.05,cut=t=>s.hip?W-(s.hip+.25)*(1-t):W;
  for(const z of [1,-1])for(const [a,b] of [[1,.5],[.5,0]]){const ring=o=>{const v=[[-cut(a),f(a)+o,z*D*a],[cut(a),f(a)+o,z*D*a],[cut(b),f(b)+o,z*D*b],[-cut(b),f(b)+o,z*D*b]];return z>0?v.reverse():v;};out.push(clampHull(ring(-.24),ring(0)));} // the same turn on both sides: the last ring is the floor
  out.push(boxHull(-cut(0),cut(0),-.11,.11,f(0)-.1,f(0)+.14));return out;};
export function watersideHulls(id,tools){const h=houses[id],n=h.storeys.length,out=[];
  h.storeys.forEach((_,i)=>{const s=spec(h,i),y=i?level[i]-.04:0,rows=hallHulls(s,tools);out.push(...rows.slice(i?1:0,-2).map(hull=>hull.map(ring=>ring.map(([a,b,c])=>[a,+(b+y).toFixed(3),c]))));if(i===n-1)out.push(...planes(s,y));});
  for(let i=1;i<n;i++){const d=deckAt(h,i);out.push(boxHull(d.x0,d.x1,d.z0,d.z1,d.y-.26,d.y));
    for(const [a,b] of rails(h,i)){const along=Math.abs(b[0]-a[0])>Math.abs(b[1]-a[1]);out.push(boxHull(Math.min(a[0],b[0])-(along?0:.045),Math.max(a[0],b[0])+(along?0:.045),Math.min(a[1],b[1])-(along?.045:0),Math.max(a[1],b[1])+(along?.045:0),d.y,d.y+.84));}}
  if(h.skirt)for(const s of skirts(h,2)){const c=Math.cos(s.yaw),v=Math.sin(s.yaw),P=(x,y,z)=>[s.x+x*c+z*v,y,s.z-x*v+z*c],o=s.o+.04,w=s.half+s.o*.55;out.push(clampHull([P(-s.half,s.top-.22,0),P(s.half,s.top-.22,0),P(w,s.eave-.18,o),P(-w,s.eave-.18,o)],[P(-s.half,s.top,0),P(s.half,s.top,0),P(w,s.eave+.04,o),P(-w,s.eave+.04,o)]));}
  return out;}
export const housePlan=id=>{const h=houses[id],s=spec(h,0),last=spec(h,h.storeys.length-1),r=v=>+v.toFixed(3);return [r(wide(s.w)+.68),r(s.depth+.68),r((h.storeys.length>1?level[h.storeys.length-1]:0)+last.base+last.sill+last.H+.1+last.rise)];};

// ------------------------------------------------------------- 오르내리는 것
/** 나무 계단: from +x at the ground to -x at a gallery. */
export const stair={rise:3.3,run:5.2,half:.58};
const woodStair=()=>{const m=new Model(),q=rng(3320),{rise:H,run:R,half:w}=stair,n=15,at=t=>[R/2-t*R,t*H,0];
  for(const s of [-1,1]){beam(m,q,add(at(0),[0,.02,s*w]),add(at(1),[0,-.06,s*w]),.09,.30,{...frame,up:[H,R,0].map(v=>v/Math.hypot(H,R))});
    for(let j=0;j<=4;j++)beam(m,q,add(at(j/4),[0,0,s*w]),add(at(j/4),[0,.88,s*w]),.07,.07,{...frame,up:[0,0,1]});beam(m,q,add(at(0),[0,.84,s*w]),add(at(1),[0,.84,s*w]),.06,.08,{...frame,step:2});
    for(const t of [.55,.97])pole(m,q,[[at(t)[0],-.3,s*w*.94],[at(t)[0],t*H-.16,s*w*.94]],.085,.075,{kind:'grey',sides:7,step:1.2,knots:.05,dark:.75});}
  for(let i=0;i<n;i++){const t=(i+.6)/n,[x,y]=at(t);beam(m,q,[x,(i+1)/n*H-.03,-w-.02],[x,(i+1)/n*H-.03,w+.02],.34,.055,{kind:i%4?'brown':'grey',dark:q.in(.72,1),step:2,hewn:.006});}
  return {body:m};};
/** 널: boards with cleats, laid from one roof to another. */
export const planks={long:3.6,half:.55};
const plank=()=>{const m=new Model(),q=rng(3321),L=planks.long/2;for(let i=0;i<4;i++){const z=lerp(-.41,.41,i/3);beam(m,q,[-L+q.in(-.08,.08),-.03,z],[L+q.in(-.08,.08),-.03,z],.262,.06,{kind:'brown',dark:q.in(.7,1),step:1,hewn:.008,warp:.002});}for(const x of [-1.3,-.65,0,.65,1.3])beam(m,q,[x,.015,-.5],[x,.015,.5],.07,.035,{...frame,step:3});for(const x of [-1.45,1.45])beam(m,q,[x,-.10,-.56],[x,-.10,.56],.10,.09,frame);return {body:m};};
/** 차양: cloth on two poles, over a lane. */
const awning=()=>{const m=new Model(),q=rng(3322);for(const x of [-1.5,1.5])pole(m,q,[[x,-.1,.95],[x+q.in(-.05,.05),2.35,1.0]],.05,.04,{kind:'grey',sides:7,step:1,knots:.05});pole(m,q,[[-1.65,2.3,1.0],[1.65,2.28,1.0]],.035,.03,{kind:'grey',sides:6,step:2});
  sheet(m,(u,v)=>[lerp(-1.55,1.55,u),2.75-v*.44-.16*Math.sin(Math.PI*v)*(.7+.3*Math.sin(u*7)),-1.05+v*2.1],{nu:10,nv:7,name:'A2_cloth',tint:(a)=>[.86,.78,.62]});sheet(m,(u,v)=>[lerp(-1.55,1.55,u),2.74-v*.44-.16*Math.sin(Math.PI*v)*(.7+.3*Math.sin(u*7)),-1.05+v*2.1],{nu:10,nv:7,name:'A2_cloth',flip:true,tint:(a)=>[.62,.55,.43]});
  for(const x of [-1.5,1.5])cord(m,q,[[x,2.3,1.0],[x*1.15,.02,1.55]],.011);return {body:m};};
/** 기와 손질하던 자리: new tiles in rows, a tub of clay, a mallet, a rope over the ridge. Lies on a slope of 1:2. */
const mending=()=>{const m=new Model(),q=rng(3323),on=(x,z)=>-z*.45;for(let r=0;r<3;r++)for(let i=0;i<9;i++)block(m,q,[-.7+i*.055,on(0,-.35+r*.34)+.13,-.35+r*.34],[.018,.13,.14],{name:'A2_tile',bevel:.2,chips:1,n:[1,1,1],faces:12,roll:-.22,tint:()=>[.52,.58,.63]});
  block(m,q,[.35,on(0,.1)+.12,.10],[.24,.13,.20],{name:'A2_wood',bevel:.15,chips:1,n:[1,1,1],faces:16,pitch:.42,tint:()=>[.6,.45,.33]});block(m,q,[.35,on(0,.1)+.24,.10],[.19,.05,.15],{name:'A2_clay',bevel:.5,chips:3,rough:.04,n:[2,1,2],faces:22,pitch:.42,tint:()=>[.74,.56,.38]});
  beam(m,q,[.72,on(0,.0)+.05,-.1],[.95,on(0,.25)+.05,.25],.035,.035,frame);return {body:m};};
/** 물가의 디딤돌 계단: eight steps of worn granite down to a mooring, 2.0 m of rise over 3.4. */
export const landing={rise:2.0,run:3.4,half:.95};
const waterStair=()=>{const m=new Model(),q=rng(3324),{rise:H,run:R,half:w}=landing,n=8;for(let i=0;i<n;i++){const x=R/2-(i+.5)*R/n,y=(i+1)*H/n;block(m,q,[x-.03,y-.40,0],[R/n/2+.07,.40,w],{bevel:.10,chips:3,rough:.018,n:[1,2,4],faces:34,dark:granite*lerp(.55,1,i/n)*q.in(.92,1.05),moss:lerp(.5,.1,i/n)});}
  for(const s of [-1,1])ashlar(m,q,s>0?[-R/2,-1.2,w+.28]:[R/2,-1.2,-w-.28],s>0?[R/2,-1.2,w+.28]:[-R/2,-1.2,-w-.28],H+1.3,{courses:6,thick:.30,size:[.5,.9],batter:.02,moss:.3,damp:.5,top:t=>1.24+H*(s>0?1-t:t)});
  pole(m,q,[[R/2-.1,-1.0,w+.12],[R/2-.06,1.0,w+.14]],.09,.08,{kind:'grey',sides:8,step:1,knots:.06,dark:.7});cord(m,q,range(9,i=>{const a=i*.9;return [R/2-.07+Math.cos(a)*.11,.62+i*.022,w+.13+Math.sin(a)*.11];}),.02);return {body:m};};

// --------------------------------------------------------------------- 성벽
// Six metres of the wall that go up or down `rise` metres with the rock. The courses lie along the slope and every length ends where
// the next begins, so the walk is one floor from gate to gate; where it is steep it has treads.
export const ramparts={r0:0,u1:.9,u2:1.8,u3:2.7,d1:-.9,d2:-1.8,d3:-2.7};
const rampart=(rise,seed)=>()=>{const m=new Model(),q=rng(seed),T=wallTop,deep=2.6,steep=Math.abs(rise)>1.5;
  ashlar(m,q,[-3,-deep,1.62],[3,-deep,1.62],T+deep,{thick:.62,size:[.62,1.25],courses:13,batter:.10,damp:.3,moss:.16});
  ashlar(m,q,[3,-deep,-1.5],[-3,-deep,-1.5],T+deep,{thick:.55,size:[.5,1.0],courses:14,batter:.05,damp:.2,moss:.22,dark:granite*.90});
  const n=steep?12:7;for(let i=0;i<n;i++)for(let j=0;j<4;j++)block(m,q,[-3+(i+.5)*6/n,T-.07,-1.05+j*.70],[3/n-.008,.08,.34],{bevel:.12,chips:2,rough:.02,n:[1,1,1],faces:14,blind:[0,-1,0],dark:granite*q.in(.78,.98),moss:.26});
  ashlar(m,q,[-3,T,1.56],[3,T,1.56],.42,{thick:.46,courses:1,size:[.7,1.1],batter:0,dark:granite*.96,blind:false});
  for(const c of [-1.5,1.5]){for(const s of [-1,1])ashlar(m,q,[c+(s<0?-1.16:.14),T+.42,1.56],[c+(s<0?-.14:1.16),T+.42,1.56],.36,{thick:.44,courses:1,size:[.4,.62],batter:0,dark:granite*.98,blind:false});
    ashlar(m,q,[c-1.16,T+.78,1.56],[c+1.16,T+.78,1.56],.36,{thick:.44,courses:1,size:[.5,.85],batter:0,dark:granite,blind:false});
    for(let i=0;i<3;i++)block(m,q,[c+(i-1)*.80,T+1.22,1.33],[.398,.085,.33],{bevel:.25,chips:2,rough:.02,n:[2,1,1],faces:22,dark:granite*.92,moss:.25});}
  if(!rise)for(const s of [1,-1])ashlar(m,q,[s*3,-deep,s*1.5],[s*3,-deep,-s*1.5],T+deep-.1,{thick:.3,size:[.5,1.1],courses:13,batter:0,damp:.25,moss:.2});
  for(const p of m.parts.values())for(let i=0;i<p.position.length;i+=3)p.position[i+1]+=p.position[i]*rise/6;
  if(steep)for(let i=0;i<12;i++){const x=-3+(i+.5)*.5,hi=Math.max((x-.25)*rise/6,(x+.25)*rise/6);block(m,q,[x,T+hi-.15,-.28],[.258,.15,1.02],{bevel:.10,chips:2,rough:.014,n:[1,1,3],faces:26,dark:granite*q.in(.86,1.04),moss:.14});}
  return {body:m};};
const shear=(rise,[x0,x1],[z0,z1],[y0,y1])=>clampHull(...[y0,y1].map(y=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z])=>[x,y+x*rise/6,z])));
export const rampartHulls=rise=>{const T=wallTop,k=Math.abs(rise)>1.5?.10:0;return [shear(rise,[-3.01,3.01],[-1.52,1.6],[-2.6,T+k]),shear(rise,[-3,3],[1.10,1.58],[T,T+.42]),...[-1.5,1.5].map(c=>shear(rise,[c-1.16,c+1.16],[1.10,1.58],[T+.42,T+1.3]))];};

const quick={rays:14,reach:1.1,floors:{roof:.42},ratios:[.40,.12],errors:[.05,.16]},small={rays:16,reach:.6,ratios:[.42,.14],errors:[.03,.10]};
export default {...Object.fromEntries(Object.keys(houses).map(id=>[id,{make:build(id),bake:quick}])),...Object.fromEntries(Object.entries(ramparts).map(([id,rise],i)=>['rampart-'+id,{make:rampart(rise,3340+i),bake:quick}])),
  'gallery-stair':{make:woodStair,bake:small},'roof-plank':{make:plank,bake:small},'lane-awning':{make:awning,bake:small},'roof-mending':{make:mending,bake:small},'water-stair':{make:waterStair,bake:small}};
void [boxHull,roundHull,bark];
