// 23장 · 물길을 낀 도심. Houses of one to four storeys that stand eave to eave, and what joins them up.
// One set of numbers makes the timber and the hulls (watersideHulls): a floor that is drawn can be stood on, a roof that is
// drawn can be walked. Storeys keep common heights, so that roofs, galleries and the upper street meet wherever they touch:
// the eave of one storey 2.9, a gallery 3.3, the next 6.2, the next 8.9 over the ground.
import {add,beam,block,boxHull,cord,jar,lerp,mix,Model,pole,range,rng,roundHull,sheet} from './lib.mjs';
import {ashlar,clampHull,granite,hall,hallHulls,lime} from './town.mjs';
import {joined,lifted,wallTop} from './castle.mjs';
import {lean,one,thatched} from './covers.mjs';
import {fired,laying,straw,weights} from './roofs.mjs';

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
  'two-board':{seed:3307,w:[1.8,1.8,1.8],depth:3.0,over:.7,wall:grey,lit:true,decks:[[.95,.95,.12,.12]],open:[['front',1.3,2.7],['front',-2.6,-1.1],['back',-2.45,-.75]],
    storeys:[{bays:['board','open','board'],back:['board','door','board'],sides:'board'},{bays:['slat','paper','slat'],back:['slat','door','slat'],sides:'board'}],roof:roof(pan,mix(fired.umber,fired.slate,.5),{age:{moss:.7,runs:.5}}),goods:'sacks',hang:'fish'},
  // 객주: the lane goes through under its upper rooms.
  'inn':{seed:3308,w:[2.0,2.45,1.9,1.55],depth:3.2,over:.95,hip:1.5,wall:lime,lit:true,landmark:true,decks:[[1.0,1.0,.12,.12],[.95,1.0,.12,.12]],open:[['front',-3.9,-2.7],['back',.55,2.0]],open2:[['back',-3.48,-2.55],['back',3.1,4.0],['front',1.9,3.1],['front',-2.1,-.9]],skirts:['left','right'],ends:['front-left','front-right'],way:1,
    storeys:[{bays:['open','open','board','window'],back:['window','open','door','plaster'],sides:['plaster','window']},{bays:['paper','open','window','paper'],back:['window','open','plaster','door'],sides:['window','plaster']},{bays:['paper','paper','paper','paper'],back:['paper','plaster','paper','plaster'],sides:'paper',w:[1.7,2.15,1.7,1.35],depth:2.5}],roof:roof(tight,mix(fired.ink,fired.slate,.3),{gable:'plaster',ridge:{w:.20,h:.06,style:'half'}},{lift:.36}),skirt:.95,goods:'jars',hang:'blind'},
  // 물목 누각: four storeys at the bend, the highest open to all sides.
  'tower':{seed:3309,w:[1.7,1.7],depth:3.5,over:1.1,hip:1.35,wall:lime,lit:true,landmark:true,decks:[[.95,.95,.95,.95],[.95,.95,.95,.95],[.80,.80,.80,1.15]],open:[['front',-2.65,-1.45],['right',.15,1.45],['back',1.55,2.46],['left',-1.7,.5]],open2:[['back',-2.46,-1.55],['right',1.43,2.36],['left',-1.3,.4]],open3:[['right',-2.28,-1.43],['front',-2.45,-1.45],['left',-.9,.5],['back',-.7,.7]],round:true,
    storeys:[{bays:['open','door'],back:'plaster',sides:['plaster','open']},{bays:['paper','paper'],back:'paper',sides:'paper'},{bays:['window','paper'],back:'paper',sides:'slat',w:[1.5,1.5],depth:3.1},{bays:['open','open'],back:'open',sides:'open',w:[1.35,1.35],depth:2.8}],roof:roof(tight,fired.ink,{gable:'plaster',ridge:{w:.21,h:.06,style:'half'}},{lift:.55}),goods:'jars'},
  // 삼층: a cloth merchant's house, one room deep; its middle room upstairs is open to the gallery and to the back stair.
  'three-loft':{seed:3311,w:[1.95,2.05,1.95],depth:3.1,over:.85,hip:1.25,wall:lime,lit:true,decks:[[1.0,1.0,.95,.95],[.92,1.35,.12,.92]],open:[['front',-3.02,-1.9],['back',-.6,.6],['left',-.6,.6],['right',-1.2,.6]],open2:[['front',1.9,3.02],['back',-.9,.9],['right',-.4,1.3]],skirt:.8,skirts:['left'],
    storeys:[{bays:['open','open','board'],back:['window','door','plaster'],sides:['window','plaster']},{bays:['paper','open','paper'],back:['window','open','plaster'],sides:['window','paper']},{bays:['slat','paper','slat'],back:['paper','window','paper'],sides:'paper',w:[1.7,1.8,1.7],depth:2.6}],roof:roof(tight,mix(fired.slate,fired.ink,.6),{gable:'plaster',ridge:{w:.19,h:.055,style:'half'}},{lift:.32}),goods:'sacks',hang:'line'},
  // 삼층 곳집: boards from foot to eave, goods go up by a beam in the gable, people by the stair at the side.
  'three-store':{seed:3312,w:[2.1,2.2],depth:3.5,over:.75,wall:grey,lit:true,decks:[[.95,.15,.12,.95],[.95,.15,.12,.95]],open:[['right',-1.86,-1.0],['right',1.78,2.66],['front',-.6,.6]],open2:[['right',-1.86,-1.1],['front',-1.7,-.5]],
    storeys:[{bays:['open','open'],back:'slat',sides:['board','open']},{bays:['open','slat'],back:'board',sides:['board','door']},{bays:['slat','open'],back:'board',sides:'board'}],roof:roof(pan,mix(fired.ash,fired.slate,.6),{ridge:{layers:8,w:.15},age:{moss:.7,runs:.6}},{lift:.12}),goods:'wood',hang:'fish',hoist:true},
  // 짐꾼 마을. 도가: one long room over an open floor for frames and loads; bark held down with stones.
  'two-porter':{seed:3314,w:[1.85,1.9,1.9,1.85],depth:3.1,over:.7,wall:grey,lit:true,decks:[[1.0,.12,.12,.12]],open:[['front',-3.55,-2.4],['front',1.0,2.2]],ends:['front-right'],
    storeys:[{bays:['open','open','open','board'],back:['board','plaster','door','board'],sides:'board'},{bays:['slat','paper','open','slat'],back:['plaster','window','plaster','window'],sides:['window','board']}],
    roof:roof(bark,[.62,.56,.50],{ridge:{layers:1,w:.16,h:.07,end:'none'},verge:'none',age:{moss:.7},more:(s,out,q,d)=>{if(!d)for(const f of ['front','back'])weights(out.roof,s.face(f),q,{poles:2,stones:9,lift:.10});}}),goods:'sacks',hang:'line'},
  // 다락 초가: clay to the eave, a loft under the straw that looks out over the lane.
  // The same plots, other people: a neighbour's house keeps the outline and nothing else.
  'low-hut-b':{seed:3317,w:[2.3],depth:2.3,over:.5,wall:clay,storeys:[{bays:['open'],back:'slat',sides:['plaster','board']}],roof:roof(pan,mix(fired.brown,fired.umber,.5),{age:{odd:.35,moss:.4}})},
  'low-hut-c':{seed:3318,w:[2.3],depth:2.3,over:.5,wall:lime,storeys:[{bays:['board'],back:'plaster',sides:['slat','window']}],lit:true,roof:roof(tight,fired.slate,{age:{moss:.9,runs:.5}})},
  'two-front-b':{seed:3321,w:[1.55,1.6,1.55],depth:2.9,over:.75,wall:clay,lit:true,decks:[[1.05,.12,.12,.12]],open:[['front',-2.45,-1.25]],pent:true,
    storeys:[{bays:['door','open','open'],back:'board',sides:['board','plaster']},{bays:['window','paper','board'],back:['paper','plaster','window'],sides:['plaster','window']}],roof:roof(tight,mix(fired.brown,fired.umber,.4),{gable:'plaster',ridge:{layers:3,w:.12}},{lift:.16}),goods:'wood',hang:'blind'},
  'two-round-b':{seed:3320,w:[1.9,1.9],depth:2.7,over:.8,hip:1.15,wall:lime,lit:true,decks:[[1.0,.12,.12,1.0]],ends:['front-left'],
    storeys:[{bays:['open','board'],back:'board',sides:['plaster','window']},{bays:['paper','slat'],back:['window','board'],sides:['board','paper']}],roof:roof(pan,mix(fired.umber,fired.ash,.5),{gable:'plaster',ridge:{layers:3,w:.12}},{lift:.24}),goods:'jars',hang:'line'},
  'two-straw':{seed:3315,w:[1.9,1.8],depth:2.7,over:.62,wall:clay,lit:true,thatch:true,decks:[[.95,.12,.12,.12]],open:[['front',-1.9,-.8]],ends:['front-left'],
    storeys:[{bays:['door','window'],back:'plaster',sides:['plaster','window']},{bays:['paper','board'],back:['plaster','window'],sides:['plaster','paper']}],roof:thatched({corner:.7},{base:straw.dry,fresh:.25,moss:.35,ruts:.5,net:'diamond'}),goods:'wood',hang:'line'},
  'low-straw':{seed:3316,w:[1.9,1.7],depth:2.4,over:.6,wall:clay,thatch:true,storeys:[{bays:['door','window'],back:'plaster',sides:['window','plaster']}],lit:true,roof:thatched({corner:.8},{base:straw.grey,moss:.5,ruts:.6,net:'lines'}),goods:'jars'},
  // 삼층 모퉁이집: two rooms by two, an eating house; the corner gallery goes round it on both floors.
  'three-corner':{seed:3313,w:[1.95,1.95],depth:3.5,over:.85,hip:1.2,wall:clay,lit:true,decks:[[1.0,.15,.12,1.0],[.95,.15,.12,.95]],ends:['front-left'],open:[['right',-1.86,-1.0],['right',1.78,2.7],['front',.1,1.4]],open2:[['right',-1.88,-1.1],['front',-1.4,-.2]],skirt:.8,skirts:['left','back'],
    storeys:[{bays:['open','open'],back:'plaster',sides:['window','door']},{bays:['open','paper'],back:['window','paper'],sides:['plaster','open']},{bays:['paper','window'],back:'paper',sides:['paper','paper'],w:[1.7,1.7],depth:2.9}],roof:roof(tight,fired.ink,{gable:'plaster',ridge:{w:.19,h:.055,style:'half'}},{lift:.30}),goods:'jars',hang:'blind'},
};
const wide=w=>w.reduce((s,v)=>s+v,0);
const spec=(h,i)=>{const s=h.storeys[i],last=i===h.storeys.length-1,w=s.w??h.w,depth=s.depth??h.depth,over=h.over;
  return {seed:h.seed+i*11,within:h.landmark?[2,5]:null,bays:s.bays,back:s.back,sides:s.sides,w,depth,base:i?.02:.22,sill:i?.02:.08,H:storey[i],hip:last?h.hip??0:0,over,rise:+((depth/2+over)*(h.hip?.60:.47)).toFixed(3),wall:h.wall??lime,floor:false,steps:false,plinth:!i,apron:.34,round:!!h.round,colours:false,cell:.5,...(h.thatch&&{thatch:true})};};
const deckAt=(h,i)=>{const s=spec(h,i-1),X=wide(s.w)/2,Z=s.depth/2,[f,b,l,r]=h.decks[i-1];return {y:level[i],x0:-X-l,x1:X+r,z0:-Z-b,z1:Z+f,X,Z,out:{front:f,back:b,left:l,right:r}};};
// The rail of a gallery: runs along its outer edge, less the places left open.
const rails=(h,i)=>{const d=deckAt(h,i),rows=[],gaps=(i===1?h.open:h['open'+i])??[];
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
function belongings(m,glow,q,h){
  const s=spec(h,0),X=wide(s.w)/2,Z=s.depth/2,F=.24,first=s.bays.findIndex((b,i)=>b==='open'&&i!==h.way),x0=-X+s.w.slice(0,Math.max(0,first)).reduce((a,v)=>a+v,0),w=s.w[Math.max(0,first)];
  if(first>=0){ // a counter of boards, a shelf on the back wall
    beam(m,q,[x0+.25,F+.62,Z-.42],[x0+w-.25,F+.62,Z-.42],.46,.06,{...frame,dark:.9});for(const x of [x0+.34,x0+w-.34])beam(m,q,[x,F,Z-.42],[x,F+.60,Z-.42],.34,.07,{...frame,up:[1,0,0]});
    for(const y of [.95,1.55])beam(m,q,[x0+.15,F+y,-Z+.28],[x0+w-.15,F+y,-Z+.28],.28,.04,{...frame,dark:.8});
    for(let i=0;i<7;i++){const x=lerp(x0+.35,x0+w-.35,i/6);if(q()<.8)jar(m,q,[x,F+(i%2?.97:1.57),-Z+.28],q.in(.18,.30),{sides:10,dark:q.in(.7,1)});}
    for(let i=0;i<3;i++)jar(m,q,[x0+.45+i*.38,F+.65,Z-.44],q.in(.14,.2),{sides:10,dark:q.in(.8,1.1)});
    for(let i=0;i<5;i++){const x=lerp(x0+.3,x0+w-.3,i/4),y=.3+storey[0]-.5;cord(m,q,[[x,y+.12,Z-.1],[x,y-.16,Z-.1]],.008);block(m,q,[x,y-.28,Z-.1],[.05,.13,.035],{name:i%2?'A2_wood':'A2_clay',bevel:.6,chips:1,n:[1,2,1],faces:16,tint:()=>i%2?[.7,.5,.34]:[1.0,.62,.36]});}
  }
  const sx=X+.10,at=-Z+.5;
  if(h.goods==='jars')for(let i=0;i<4;i++){const t=q.in(.36,.56);jar(m,q,[-sx-t*.44-.02,.20,at+i*.52],t,{sides:14,dark:q.in(.75,1)});} // clear of the wall they stand against
  if(h.goods==='wood')for(let j=0;j<4;j++)for(let i=0;i<8;i++)pole(m,q,[[-sx-.02,.30+j*.135,at+i*.16+(j%2)*.08],[-sx+.0-.30,.30+j*.135,at+i*.16+(j%2)*.08]],.068,.062,{kind:'brown',sides:6,step:3,dark:q.in(.7,1.1)});
  if(h.goods==='sacks')for(let i=0;i<4;i++)block(m,q,[x0+.5+(i%2)*.58,F+.16+(i>1?.28:0),-Z+.66],[.27,.15,.38],{name:'A2_straw',bevel:.6,chips:0,rough:.03,n:[2,2,2],faces:40,yaw:q.in(-.12,.12),tint:()=>[.95,.86,.66]});
  // The blind walls are where a household keeps what it has no room for.
  const end=(h.seed%3+1)%3,kinds=['mats','strings','ladder'];hung(m,q,[X+.10,0,0],[0,0,-1],[1,0,0],Z,kinds[end]);hung(m,q,[0,0,-Z-.10],[-1,0,0],[0,0,-1],X*.8,h.way===undefined&&s.back!=='slat'?kinds[(end+1)%3]:null);
  if(h.hoist){const y=level[2]+1.72,e=-X-1.55;beam(m,q,[-X+.6,y,-.5],[e,y+.04,-.5],.17,.20,{...frame,dark:.8});beam(m,q,[-X-.02,y-.85,-.5],[-X-.95,y-.10,-.5],.10,.12,{...frame,dark:.7});for(const o of [-.05,.05])cord(m,q,[[e+.18,y-.1,-.5+o],[e+.18,level[1]+1.3,-.5+o*.4]],.013);block(m,q,[e+.18,y-.20,-.5],[.13,.13,.05],{name:'A2_wood',bevel:.5,chips:0,n:[2,2,1],faces:18,tint:()=>[.5,.38,.28]});for(const [dy,w] of [[1.06,.30],[.72,.34]])block(m,q,[e+.18,level[1]+dy,-.5],[w,.17,.25],{name:'A2_straw',bevel:.6,chips:0,rough:.03,n:[2,2,2],faces:34,tint:()=>[.95,.86,.66]});}
  if(!h.decks)return;
  for(let i=1;i<h.storeys.length;i++)upstairs(m,glow,q,h,i);
  const d=deckAt(h,1),y=d.y;
  if(h.hang==='line'){const x0=-.6,x1=d.x1-.3,z=d.z1+.02;for(let i=0;i<3;i++){const x=lerp(x0,x1-.5,i/2),w=q.in(.42,.62),l=q.in(.5,.78);sheet(m,(u,v)=>[x+u*w,y+.84-v*l,z+.05+.03*Math.sin(u*9+i)+.05*v],{nu:5,nv:4,name:'A2_cloth',tint:()=>[[.94,.90,.80],[.48,.56,.60],[.86,.74,.56]][i%3]});}}
  if(h.hang==='blind')for(const [x,w] of [[-d.X+.95,1.35],[d.X-.95,1.25]])sheet(m,(u,v)=>[x+(u-.5)*w,y+storey[1]-.10-v*.92,d.Z+.16+.10*v*v],{nu:2,nv:9,name:'A2_straw',tint:(u,v)=>{const k=.66+.22*(Math.round((v??0)*9)%2);return [k,k*.86,k*.60];}});
  if(h.hang==='fish')for(let i=0;i<11;i++){const x=lerp(-d.X+.3,d.X-.3,i/10);cord(m,q,[[x,y+1.86,d.z1-.25],[x,y+1.66,d.z1-.25]],.006);block(m,q,[x,y+1.50,d.z1-.25],[.035,.17,.016],{name:'A2_clay',bevel:.5,chips:0,n:[1,2,1],faces:14,tint:()=>[.74,.66,.52]});if(i===10){pole(m,q,[[-d.X+.1,y+1.88,d.z1-.25],[d.X-.1,y+1.88,d.z1-.25]],.03,.026,{kind:'grey',sides:6,step:2});for(const e of [-1,1])beam(m,q,[e*(d.X-.15),y+1.9,d.Z],[e*(d.X-.15),y+1.9,d.z1-.15],.06,.07,frame);}}
  for(let i=0;i<2;i++)jar(m,q,[d.X-.35-i*.36,y,d.Z+.28],q.in(.24,.36),{sides:12,dark:.9});
}
// A paper lantern on a cord: a light like that of the windows.
function lantern(m,glow,q,[x,y,z]){cord(m,q,[[x,y,z],[x,y-.34,z]],.008);for(const e of [-.34,-.64])block(m,q,[x,y+e,z],[.085,.016,.085],{name:'A2_wood',bevel:.3,chips:0,n:[1,1,1],faces:12,tint:()=>[.4,.3,.24]});
  sheet(glow,(u,v)=>{const a=u*Math.PI*2,r=.075+.045*Math.sin(Math.PI*v);return [x+Math.cos(a)*r,y-.64+v*.30,z+Math.sin(a)*r];},{nu:8,nv:4,name:'A2_paper',scale:[1,1],flip:true});}
// A room upstairs that stands open: a mat, a low table with what is on it, a chest against the blind wall, a lamp under the beam.
function upstairs(m,glow,q,h,i){
  const s=spec(h,i),X=wide(s.w)/2,Z=s.depth/2,y=level[i];let x=-X;if(!s.bays.includes('open')||h.round)return;
  s.bays.forEach((bay,n)=>{const w=s.w[n],c=x+w/2,back=Array.isArray(s.back)?s.back[n]:s.back;x+=w;
    lantern(m,glow,q,[c,y+s.H-.05,0]);
    if(bay==='open'&&back==='open'){for(let j=0;j<2;j++)jar(m,q,[x-.24,y,-Z+.34+j*.36],q.in(.3,.46),{sides:12,dark:q.in(.8,1)});return;} // one goes through here
    for(const [dx,dz] of [[-.42,.1],[.42,-.05]])block(m,q,[c+dx,y+.03,dz],[.27,.03,.25],{name:'A2_cloth',bevel:.5,chips:0,rough:.01,n:[2,1,2],faces:16,yaw:q.in(-.2,.2),tint:()=>dx<0?[.52,.40,.30]:[.36,.44,.42]});
    beam(m,q,[c-.34,y+.26,-.30],[c+.34,y+.26,-.30],.44,.045,{...frame,dark:.9});for(const e of [-1,1])beam(m,q,[c+e*.28,y,-.30],[c+e*.28,y+.24,-.30],.36,.05,{...frame,up:[1,0,0]});
    for(let j=0;j<3;j++)jar(m,q,[c-.2+j*.2,y+.29,-.28+.08*(j%2)],q.in(.07,.15),{sides:9,dark:q.in(.9,1.3)});
    if(back!=='open'){block(m,q,[c+w*.16,y+.30,-Z+.34],[.42,.28,.20],{name:'A2_wood',bevel:.08,chips:1,rough:.004,n:[2,2,1],faces:20,tint:()=>[.62,.40,.27]});for(const e of [.10,.24])block(m,q,[c+w*.16,y+.60+e*.5,-Z+.34],[.40-e*.3,.05,.18],{name:'A2_cloth',bevel:.6,chips:0,rough:.01,n:[2,1,1],faces:16,tint:()=>e<.2?[.80,.72,.58]:[.56,.34,.30]});}
  });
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
const skirts=(h,i)=>{const s=spec(h,i-1),X=wide(s.w)/2,Z=s.depth/2,o=h.skirt,y=level[i]-.10;return o?[['front',0,Z,0,X],['back',0,-Z,Math.PI,X],['right',X,0,Math.PI/2,Z],['left',-X,0,-Math.PI/2,Z]].filter(r=>!h.skirts||h.skirts.includes(r[0])).map(([,x,z,yaw,half])=>({x,z,yaw,half,o,eave:y-.42,top:y})):[];};
const build=id=>()=>{const h=houses[id],n=h.storeys.length;let all=null;
  h.storeys.forEach((_,i)=>{const s=spec(h,i),last=i===n-1,parts=hall({...s,cover:last?h.roof:()=>null});if(!last)delete parts.roof;if(i)lifted(parts,level[i]-.04);all=all?joined(all,parts):parts;});
  const q=rng(h.seed+77);for(let i=1;i<n;i++)gallery(all.body,q,h,i);
  const tiles=[all.roof.model,...all.roof.far],under=i=>h.skirt?skirts(h,i):[];
  if(h.skirt)for(const i of [2])for(const s of under(i))tiles.forEach((m,d)=>lean({roof:m,frame:d?new Model():all.body,ends:null},rng(h.seed+d),{at:[s.x+Math.sin(s.yaw)*s.o/2,0,s.z+Math.cos(s.yaw)*s.o/2],yaw:s.yaw,W:s.half+s.o*.62,D:s.o/2+.04,eave:s.eave,top:s.top,seed:h.seed%89,detail:d,how:{lay:tight,rafter:.5,age:{base:fired.ink,spread:.12,moss:.3}}}));
  if(h.pent){const s=spec(h,0),X=wide(s.w)/2,Z=s.depth/2;tiles.forEach((m,d)=>lean({roof:m,frame:d?new Model():all.body,ends:null},rng(h.seed+d+5),{at:[0,0,-Z-.42],yaw:Math.PI,W:X+.2,D:.46,eave:2.55,top:2.95,seed:h.seed%83,detail:d,how:{lay:pan,rafter:.5,age:{base:fired.umber,spread:.2,odd:.15,moss:.7}}}));}
  belongings(all.body,all.window??(all.window=new Model()),q,h);if(!all.window.parts.size)delete all.window;return all;};

// Roof planes that follow the drawn curve (belly .44) on all four sides, so that a foot is on the tile wherever there is tile.
const planes=(s,y,stack=.14)=>{const X=wide(s.w)/2,W=X+s.over,D=s.depth/2+s.over,E=y+s.base+s.sill+s.H+.10+(s.thatch?.24:0),G=W-s.hip,out=[],f=t=>E+s.rise*((1-t)*.56+(1-t)**2*.44)+.05,foot=.46,cut=t=>s.hip&&t>foot?lerp(G,W,(t-foot)/(1-foot)):s.hip?G+.10:W;
  for(const z of [1,-1])for(const [a,b] of s.hip?[[1,.73],[.73,foot+1e-4],[foot,0]]:[[1,.5],[.5,0]]){const ring=o=>{const v=[[-cut(a),f(a)+o,z*D*a],[cut(a),f(a)+o,z*D*a],[cut(b),f(b)+o,z*D*b],[-cut(b),f(b)+o,z*D*b]];return z>0?v.reverse():v;};out.push(clampHull(ring(-.24),ring(0)));} // the same turn on both sides: the last ring is the floor
  if(s.hip)for(const x of [1,-1])for(const [a,b] of [[1,.73],[.73,foot+1e-4]]){const ring=o=>{const v=[[x*cut(a),f(a)+o,D*a],[x*cut(a),f(a)+o,-D*a],[x*(cut(b)-.02),f(b)+o,-D*b],[x*(cut(b)-.02),f(b)+o,D*b]];return x>0?v.reverse():v;};out.push(clampHull(ring(-.24),ring(0)));}
  out.push(boxHull(-cut(0),cut(0),-.11,.11,f(0)-.1,+(f(0)+stack).toFixed(3)));return out;};
export function watersideHulls(id,tools){const h=houses[id],n=h.storeys.length,out=[];
  h.storeys.forEach((_,i)=>{const s=spec(h,i),y=i?level[i]-.04:0,rows=hallHulls(s,tools);out.push(...rows.slice(i?1:0,-2).map(hull=>hull.map(ring=>ring.map(([a,b,c])=>[a,+(b+y).toFixed(3),c]))));if(i===n-1)out.push(...planes(s,y,n>2?.44:.14));});
  for(let i=1;i<n;i++){const d=deckAt(h,i);out.push(boxHull(d.x0,d.x1,d.z0,d.z1,d.y-.26,d.y));
    for(const [a,b] of rails(h,i)){const along=Math.abs(b[0]-a[0])>Math.abs(b[1]-a[1]);out.push(boxHull(Math.min(a[0],b[0])-(along?0:.045),Math.max(a[0],b[0])+(along?0:.045),Math.min(a[1],b[1])-(along?.045:0),Math.max(a[1],b[1])+(along?.045:0),d.y,d.y+.84));}}
  if(h.skirt)for(const s of skirts(h,2)){const c=Math.cos(s.yaw),v=Math.sin(s.yaw),P=(x,y,z)=>[s.x+x*c+z*v,y,s.z-x*v+z*c],o=s.o+.04,w=s.half+s.o*.55;out.push(clampHull([P(-s.half,s.top-.22,0),P(s.half,s.top-.22,0),P(w,s.eave+.18,o),P(-w,s.eave+.18,o)],[P(-s.half,s.top,0),P(s.half,s.top,0),P(w,s.eave+.04,o),P(-w,s.eave+.04,o)]));}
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
/** 가파른 계단: as steep as a house has room for. Each tread is stepped on, 21 to 24 cm over the last; it climbs from +x to -x.
 * `flight` ones run along a wall, the house on their +z side, with a landing at the head (and at the foot, when the foot is a gallery: `from`). */
export const steep={up33:{rise:3.3,n:14},up23:{rise:2.3,n:10},'flight-ground':{rise:3.3,n:14,head:true},'flight-upper':{rise:2.9,n:13,head:true,foot:true,from:3.3},'flight-top':{rise:2.7,n:12,head:true,foot:true,from:6.2},
  // inside a scaffold that stands on the ground nine metres down: from a gallery to the eave over it
  'flight-roof':{rise:2.1,n:9,head:true,foot:true,from:9,poles:true}},tread=.245,step=.85;
const steepStair=id=>()=>{const m=new Model(),{rise:H,n,head,foot,from=0,poles}=steep[id],q=rng(3330+n+(head?7:0)),R=n*tread,w=.44,at=t=>[R/2-t*R,t*H,0],lean=[H,R,0].map(v=>v/Math.hypot(H,R));
  for(const s of [-1,1]){beam(m,q,add(at(0),[.04,-.04,s*w]),add(at(1),[.02,-.12,s*w]),.075,.30,{...frame,up:lean});
    for(let j=0;j<=3;j++)beam(m,q,add(at(j/3),[0,-.1,s*w]),add(at(j/3),[0,.86,s*w]),.06,.06,{...frame,up:[0,0,1]});beam(m,q,add(at(0),[.05,.84,s*w]),add(at(1),[-.05,.84,s*w]),.055,.07,{...frame,step:2});}
  for(let i=0;i<n;i++){const x=R/2-(i+.5)*tread,y=(i+1)/n*H;beam(m,q,[x-.01,y-.03,-w],[x-.01,y-.03,w],tread+.05,.055,{kind:i%5===3?'grey':'brown',dark:q.in(.72,1.05),step:2,hewn:.006});}
  for(const [there,x0,x1,y,base] of [[head,-R/2-step,-R/2,H,0],[foot,R/2,R/2+step,0,0]]){if(!there)continue;const far=x0<-R/2?x0:x1;
    for(let i=0;i<5;i++){const z=lerp(-w,w+.06,(i+.5)/5);beam(m,q,[x0,y-.035,z],[x1,y-.035,z],.18,.07,{kind:i%3?'brown':'grey',dark:q.in(.7,1),step:2,hewn:.006});}
    for(const x of [x0+.06,x1-.06]){beam(m,q,[x,y-.16,-w-.05],[x,y-.16,w+.34],.10,.16,frame);beam(m,q,[x,y-.95,w+.30],[x,y-.22,-w+.14],.08,.09,{...frame,dark:.62});}
    for(const y1 of [.84,.44]){beam(m,q,[x0,y+y1,-w],[x1,y+y1,-w],.055,y1>.5?.07:.05,{...frame,step:2});beam(m,q,[far,y+y1,-w],[far,y+y1,w],.055,y1>.5?.07:.05,{...frame,step:2});}
    for(const z of [-w,w])beam(m,q,[far,y-.1,z],[far,y+.88,z],.07,.07,{...frame,up:[1,0,0]});
    if(!poles)pole(m,q,[[far*.985,-from-.3,-w],[far*.985,y-.05,-w]],.075,.065,{kind:'grey',sides:7,step:1,knots:.05,dark:.75});}
  if(poles)scaffold(m,q,R/2+step,from,H);
  for(const t of poles?[]:head?[.52]:[.5,.94])beam(m,q,[at(t)[0]-.1,t*H-1.15,w*.9+.35],[at(t)[0],t*H-.2,-w*.9],.075,.08,{...frame,dark:.6});
  return {body:m};};
export const steepHulls=(id,{roundHull:round})=>{const {rise:H,n,head,foot,from=0,poles}=steep[id],R=n*tread,w=.47,out=[],rail=(x0,x1,z0,z1,y)=>boxHull(Math.min(x0,x1),Math.max(x0,x1),z0,z1,y,y+.86);for(let i=0;i<n;i++){const x1=R/2-i*tread,y=(i+1)/n*H;out.push(boxHull(x1-tread,x1+.02,-w,w,y-(i?.34:y+.02),y));}
  for(const s of [-1,1])out.push(clampHull([[-R/2,H,s*w-.03],[R/2,.2,s*w-.03],[R/2,.2,s*w+.03],[-R/2,H,s*w+.03]],[[-R/2,H+.84,s*w-.03],[R/2,.86,s*w-.03],[R/2,.86,s*w+.03],[-R/2,H+.84,s*w+.03]]));
  for(const [there,x0,x1,y] of [[head,-R/2-step,-R/2,H],[foot,R/2,R/2+step,0]]){if(!there)continue;const far=x0<-R/2?x0:x1,e=Math.sign(far);out.push(boxHull(x0,x1,-w,w+.06,y-.16,y),rail(x0,x1,-w-.03,-w+.03,y),rail(far,far-e*.06,-w,w,y),round(far*(poles?1:.985),poles?-.56:-.44,[[.07,-from-.3],[.07,y-.16]],6));if(poles&&far>0)out.push(round(far,.62,[[.07,-from-.3],[.07,-.2]],6));}
  return out;};
/** 비계: poles lashed with straw rope, three stages of board one over and beside the other, tiles and clay on their way up. Base at y 0, its last stage a little under an eave 2.3 above. */
export const staging={w:3.6,depth:.95,stages:[[1.2,.72],[0,1.44],[-1.2,2.16]]};
const newTiles=(m,[x,y,z],n=7)=>{for(let i=0;i<n;i++)block(m,rng(3351+i),[x+i*.05,y+.13,z],[.018,.13,.14],{name:'A2_tile',bevel:.2,chips:1,n:[1,1,1],faces:12,roll:-.15,tint:()=>[.52,.58,.63]});};
const claytub=(m,[x,y,z])=>{const q=rng(3352);block(m,q,[x,y+.11,z],[.17,.11,.17],{name:'A2_wood',bevel:.2,chips:1,n:[1,1,1],faces:16,tint:()=>[.6,.45,.33]});block(m,q,[x,y+.21,z],[.13,.04,.13],{name:'A2_clay',bevel:.5,chips:3,rough:.04,n:[2,1,2],faces:20,tint:()=>[.74,.56,.38]});};
const tied=(m,q)=>(x,y,z)=>{for(let k=0;k<3;k++)cord(m,q,range(7,i=>{const a=i/6*Math.PI*2;return [x+Math.cos(a)*.062,y+(k-1)*.03+Math.sin(a)*.05,z+Math.sin(a)*.062];}),.011);};
// Poles in two rows from the ground to over the eave, spliced half way, with rails, braces and a stage of boards on the way.
function scaffold(m,q,X,down,rise){const tie=tied(m,q),rows=[-.56,.62],xs=[-X-.02,-X/3,X/3,X+.02],d=s=>rows[s<0?0:1];
  for(const [i,x] of xs.entries())for(const s of [-1,1]){const z=d(s),mid=-down*.52,top=rise+(i<2?1.75:.6)-(i%2)*.4;if(s>0&&i===0)continue; // the head is left open to the roof
    pole(m,q,[[x,-down-.25,z],[x+.03,mid+.6,z]],.062,.05,{kind:'grey',sides:7,step:.8,knots:.06});pole(m,q,[[x+.09,mid-.5,z],[x+q.in(-.03,.03),s>0?-.15:top,z]],.055,.040,{kind:'grey',sides:7,step:.8,knots:.06});tie(x+.05,mid,z);tie(x+.05,mid+.3,z);}
  for(const y of [-down*.33,-down*.68])for(const s of [-1,1]){pole(m,q,[[-X-.3,y,d(s)*1.1],[X+.3,y+.05,d(s)*1.1]],.045,.04,{kind:'grey',sides:6,step:1,knots:.05});for(const x of xs)tie(x,y,d(s));}
  for(const s of [-1,1])for(const [y0,y1] of [[-down+.3,-down*.5],[-down*.5,-.5]])pole(m,q,[[s*X,y0,rows[0]-.06],[-s*X,y1,rows[0]-.07]],.036,.03,{kind:'grey',sides:6,step:1});
  for(const x of [-X*.66,0,X*.66])for(let i=0;i<2;i++)beam(m,q,[x-.62,-down*.33+.07,-.2+i*.34],[x+.62,-down*.33+.07,-.2+i*.34],.28,.05,{kind:'grey',dark:q.in(.75,1.1),step:1,hewn:.008});
  pole(m,q,[[-X-.2,rise+1.55,rows[0]],[-X/3+.2,rise+1.2,rows[0]]],.035,.03,{kind:'grey',sides:6,step:1});
  cord(m,q,[[X-.3,.9,rows[0]-.05],[X-.28,-down+.9,rows[0]-.12]],.012);claytub(m,[X-.28,-down+.66,rows[0]-.14]);newTiles(m,[X-.42,0,-.28],6);}
const roofStaging=()=>{const m=new Model(),q=rng(3350),{depth:d,stages}=staging,tie=tied(m,q);
  for(const x of [-1.8,-.6,.6,1.8])for(const s of [-1,1]){const top=x<-1?3.05:x<0?2.55:x<1?1.9:1.3,X=x+q.in(-.04,.04);pole(m,q,[[X,-.06,s*d/2],[X+q.in(-.05,.05),top,s*d/2+q.in(-.04,.04)]],.048,.036,{kind:'grey',sides:7,step:.8,knots:.06});}
  for(const [x,y] of stages){for(const e of [-.58,.58]){pole(m,q,[[x+e,y-.10,-d/2-.14],[x+e,y-.10,d/2+.14]],.04,.036,{kind:'grey',sides:6,step:1,knots:.05});for(const s of [-1,1])tie(x+e,y-.1,s*d/2);}
    for(let i=0;i<4;i++)beam(m,q,[x-.66-q.in(0,.08),y-.03,lerp(-.34,.34,i/3)],[x+.66+q.in(0,.08),y-.03,lerp(-.34,.34,i/3)],.215,.05,{kind:i%3?'brown':'grey',dark:q.in(.75,1.1),step:1,hewn:.008});}
  pole(m,q,[[1.7,.15,d/2+.05],[-.5,2.3,d/2+.07]],.034,.03,{kind:'grey',sides:6,step:1});pole(m,q,[[-1.85,2.86,-d/2-.04],[.4,2.5,-d/2-.05]],.032,.028,{kind:'grey',sides:6,step:1});
  newTiles(m,[.24,1.44,-.22]);claytub(m,[1.55,.72,-.18]);cord(m,q,[[-1.2,2.9,d/2],[-1.15,1.6,d/2+.12],[-1.2,.3,d/2+.1]],.012);
  return {body:m};};
export const stagingHulls=({roundHull:round})=>[...staging.stages.map(([x,y])=>boxHull(x-.66,x+.66,-.47,.47,y-.09,y)),...[-1.8,1.8].flatMap(x=>[-1,1].map(s=>round(x,s*staging.depth/2,[[.05,0],[.05,x<0?3.0:1.25]],6)))];
/** 구름다리: a covered way from gallery to gallery, over a lane. Long way x; its floor is y 0, its own roof can be walked. */
export const skywalk={long:4.2,half:.66,eave:2.12,rise:.42,over:.42};
const skyWalk=()=>{const q=rng(3355),m=new Model(),roofs=[0,1,2].map(()=>new Model()),{long:L,half:w,eave:E,rise:H,over:o}=skywalk,X=L/2,n=Math.round(w*2/.24);
  for(let j=0;j<n;j++){const z=lerp(-w,w,(j+.5)/n);beam(m,q,[-X,-.035,z],[X,-.035,z],w*2/n-.008,.07,{kind:q()<.7?'brown':'grey',dark:q.in(.66,.95),step:2,hewn:.005,warp:.002});}
  for(const s of [-1,1]){ // two beams with a rise in the middle, struts back to the walls, rail, posts, plate
    beam(m,q,[-X-.12,-.20,s*(w-.06)],[X+.12,-.20,s*(w-.06)],.13,.26,{...frame,dark:.72});for(const e of [-1,1])beam(m,q,[e*(X-.03),-1.25,s*(w-.06)],[e*(X-1.25),-.30,s*(w-.06)],.10,.11,{...frame,dark:.64});
    for(const t of [0,1/3,2/3,1]){const x=lerp(-X+.07,X-.07,t);beam(m,q,[x,-.1,s*(w-.03)],[x,E+.02,s*(w-.03)],.10,.10,{...frame,up:[0,0,1]});}
    beam(m,q,[-X-.1,E,s*(w-.03)],[X+.1,E,s*(w-.03)],.11,.13,frame);for(const y of [.84,.44])beam(m,q,[-X,y,s*(w-.03)],[X,y,s*(w-.03)],.055,y>.5?.075:.05,{...frame,step:2});
    const k=Math.round(L/.2);for(let j=1;j<k;j++)beam(m,q,[lerp(-X,X,j/k),0,s*(w-.03)],[lerp(-X,X,j/k),.44,s*(w-.03)],.028,.028,{...frame,up:[0,0,1],step:3,dark:.66});
    roofs.forEach((r,d)=>lean({roof:r,frame:d?new Model():m,ends:null},rng(3356+d),{at:[0,0,s*(w+o)/2],yaw:s>0?0:Math.PI,W:X+.18,D:(w+o)/2+.03,eave:E+.07,top:E+.07+H,seed:s+5,detail:d,how:{lay:tight,rafter:.45,age:{base:mix(fired.slate,fired.ink,.5),spread:.14,moss:.35,lichen:.3}}}));}
  roofs.forEach(r=>beam(r,q,[-X-.2,E+.07+H+.05,0],[X+.2,E+.07+H+.05,0],.20,.16,{name:undefined,kind:'grey',dark:.5,step:1,hewn:.01}));
  const glow=new Model();for(const x of [-X*.5,X*.5])lantern(m,glow,q,[x,E+.05,0]);
  return {body:m,window:glow,roof:{model:roofs[0],far:roofs.slice(1)}};};
export const skywalkHulls=()=>{const {long:L,half:w,eave:E,rise:H,over:o}=skywalk,X=L/2,W=X+.18,out=[boxHull(-X,X,-w,w,-.30,0)];
  for(const s of [-1,1]){out.push(boxHull(-X,X,Math.min(s*w,s*(w-.08)),Math.max(s*w,s*(w-.08)),0,.88));const ring=u=>{const v=[[-W,E+.07+u,s*(w+o)],[W,E+.07+u,s*(w+o)],[W,E+.07+H+u,0],[-W,E+.07+H+u,0]];return s>0?v.reverse():v;};out.push(clampHull(ring(-.10),ring(.10)));}
  out.push(boxHull(-W,W,-.10,.10,E+H,E+.07+H+.14));return out;};
/** 구름다리 다리발: two posts and a tie, where two lengths meet; its top is y 0. */
const skyPier=()=>{const m=new Model(),q=rng(3358),w=skywalk.half;for(const s of [-1,1]){pole(m,q,[[q.in(-.05,.05),-6.5,s*(w+.10)],[0,-.28,s*(w-.06)]],.12,.10,{kind:'grey',sides:9,step:1,knots:.05,dark:.8});for(const e of [-1,1])beam(m,q,[0,-1.25,s*(w-.02)],[e*.95,-.32,s*(w-.05)],.09,.11,{...frame,dark:.64});}
  beam(m,q,[0,-.36,-w-.25],[0,-.36,w+.25],.18,.17,frame);beam(m,q,[0,-2.6,-w-.16],[0,-2.6,w+.16],.11,.14,frame);beam(m,q,[.0,-2.5,-w],[.0,-.5,w],.07,.09,{...frame,dark:.66});return {body:m};};
/** 널마루: a drying floor on short legs over a ridge; washing, persimmon, a mat to lie on and look from. Ridge of the roof at y -.35. */
export const perch={x:1.5,z:1.15};
const roofPerch=()=>{const m=new Model(),q=rng(3360),{x:X,z:Z}=perch;
  for(const sx of [-1,1])for(const sz of [-1,1]){pole(m,q,[[sx*(X-.12),-1.25,sz*(Z-.12)],[sx*(X-.12),sz<0?2.0:.90,sz*(Z-.12)]],.055,.045,{kind:'grey',sides:7,step:1,knots:.06});beam(m,q,[sx*(X-.12),-.75,sz*(Z-.12)],[sx*(X-.55),-.12,sz*(Z-.12)],.06,.06,{...frame,dark:.6});}
  for(const z of [-Z+.12,0,Z-.12])beam(m,q,[-X-.05,-.13,z],[X+.05,-.13,z],.09,.13,frame);for(let i=0,n=12;i<n;i++){const x=lerp(-X,X,(i+.5)/n);beam(m,q,[x,-.03,-Z-q.in(0,.07)],[x,-.03,Z+q.in(0,.07)],X*2/n-.014,.055,{kind:i%4?'brown':'grey',dark:q.in(.72,1.08),step:2,hewn:.008});}
  for(const s of [-1,1])for(const y of [.46,.84])pole(m,q,[[s*(X-.12),y,-Z+.05],[s*(X-.12),y,Z-.05]],.03,.027,{kind:'grey',sides:6,step:1});pole(m,q,[[-X+.05,.84,-Z+.12],[X-.05,.84,-Z+.12]],.03,.027,{kind:'grey',sides:6,step:1});
  cord(m,q,range(9,i=>{const t=i/8;return [lerp(-X+.12,X-.12,t),1.95-.16*Math.sin(Math.PI*t),-Z+.12];}),.010);
  for(const [x,w,l,c] of [[-.95,.52,.86,[.94,.90,.80]],[-.30,.40,.62,[.42,.52,.58]],[.28,.66,.98,[.90,.84,.70]]])for(const flip of [false,true])sheet(m,(u,v)=>[x+u*w,1.86-v*l,-Z+.12+.05*Math.sin(u*8+x*5)*v+.10*v*v+(flip?-.004:.004)],{nu:5,nv:5,name:'A2_cloth',flip,tint:()=>c});
  for(let r=0;r<3;r++)for(let i=0;i<7;i++)if(q()<.86)block(m,q,[.55+i*.11,.05,.35+r*.14],[.036,.032,.036],{name:'A2_clay',bevel:.6,chips:0,n:[1,1,1],faces:10,tint:()=>[1.2,.50,.20]});sheet(m,(u,v)=>[.46+u*.84,.022,.24+v*.46],{nu:3,nv:2,name:'A2_straw',flip:true,tint:()=>[.95,.86,.62]});
  for(let i=0;i<2;i++)jar(m,q,[-X+.38+i*.34,0,-Z+.42],q.in(.26,.4),{sides:12,dark:.9});return {body:m};};
export const perchHulls=({roundHull:round})=>{const {x:X,z:Z}=perch;return [boxHull(-X,X,-Z,Z,-.20,0),...[-1,1].map(s=>boxHull(s*(X-.12)-.035,s*(X-.12)+.035,-Z,Z,.02,.86)),boxHull(-X,X,-Z+.08,-Z+.16,.02,.86),...[-1,1].flatMap(a=>[-1,1].map(b=>round(a*(X-.12),b*(Z-.12),[[.05,-1.2],[.05,-.2]],6)))];};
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
  ...Object.fromEntries(Object.keys(steep).map(id=>['steep-'+id,{make:steepStair(id),bake:small}])),'roof-staging':{make:roofStaging,bake:small},'sky-pier':{make:skyPier,bake:small},'sky-walk':{make:skyWalk,bake:quick},'roof-perch':{make:roofPerch,bake:small},
  'gallery-stair':{make:woodStair,bake:small},'roof-plank':{make:plank,bake:small},'lane-awning':{make:awning,bake:small},'roof-mending':{make:mending,bake:small},'water-stair':{make:waterStair,bake:small}};
void [boxHull,roundHull,bark];
