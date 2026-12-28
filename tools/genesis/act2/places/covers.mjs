// 3막 · 어느 집이 어떤 지붕을 이는가. One entry for each house, and for each state
// it is met in: `lit` somebody lives there, `old` nobody has climbed up for years,
// `chill` a house where something else keeps the fire. Damage has a reason: the wet
// eave, the north side, the foot of a chimney, the line under a higher roof.
import {add,beam,block,lerp,mix,Model,mul,pole,range} from './lib.mjs';
import {fired,gableFace,growth,layBent,laying,layRoof,layStraw,openEnd,patchOn,quad,shapeOf,shifted,stoneOn,straw,weights} from './roofs.mjs';

// The plain case: one roof over the whole hall, then whatever lies on it.
export const one=(shape,how,more=null)=>(c,out,q,detail)=>{const s=shapeOf({W:c.W,D:c.D,eave:c.eave,top:c.top,hip:c.hip,lift:c.lift,seed:c.seed%97,...shape});layRoof(out,q,s,{shade:c.shade,seed:c.seed%97,detail,...how});ends(s,out,c,detail,how.age);more?.(s,out,q,detail,c);return s;};
/** The wall goes on up between plate and rafters at the two ends. */
const ends=(s,out,c,detail,age={})=>{if(detail||s.hip)return;for(const e of [-1,1])if(!openEnd(s,age,c.seed%97,e))gableFace(out.frame,s,e*(c.X-.02),e,c.eave-.16,{reach:(c.Z+.1)/s.D,tint:mul([.80,.75,.66],c.shade)});};
const {court,hall,house,tight,broad,poor,pan,panWide,boards,bark,slab}=laying,near=(d,f)=>{if(!d)f();};
const grow=(face,list)=>(s,out,q,d)=>near(d,()=>{for(const [u,v,n,r=.55,kind] of list)growth(out.roof,s.face(face),q,{u,s:v,n,r,kind});});
const all=(...fs)=>(...a)=>{for(const f of fs)f(...a);};
/** A chimney that comes up through a roof: brick below, a tile laid over its mouth. */
export function stack(m,q,[x,y0,z],y1,{r=.20,tint=[.60,.55,.50],cap=true}={}){const n=Math.max(2,Math.round((y1-y0)/.75));for(let i=0;i<n;i++)block(m,q,[x,lerp(y0,y1,(i+.5)/n),z],[r*(1-.02*i),(y1-y0)/n/2-.004,r*(1-.02*i)],{name:'A2_clay',bevel:.05,chips:1,rough:.01,n:[1,1,1],faces:12,tint:()=>mul(tint,q.in(.85,1.0)*(i===n-1?.5:1))});
  if(cap){for(const s of [-1,1])block(m,q,[x+s*r*.7,y1+.07,z],[.05,.08,r*.8],{name:'A2_tile',bevel:.2,chips:0,rough:0,n:[1,1,1],faces:12,tint:()=>[.3,.3,.32]});block(m,q,[x,y1+.17,z],[r*1.35,.03,r*1.25],{name:'A2_tile',bevel:.3,chips:1,rough:0,n:[1,1,1],faces:12,tint:()=>[.34,.36,.39]});}}
// A roof in several heights along one row of rooms. parts: [x0,x1,lift,how,shape]
const stepped=(parts,more=null)=>(c,out,q,d)=>{const made=parts.map(([x0,x1,up,how,shape={}],i)=>{const a=x0??-c.W,b=x1??c.W,at=[(a+b)/2,0,0];return {a,b,up,s:shifted(out,at,0,t=>{const s=shapeOf({W:(b-a)/2,D:c.D,eave:c.eave+up,top:c.top+up,lift:.04,seed:c.seed%97+i*7,...shape});(how.straw?layStrip:layRoof)(t,q,s,{shade:c.shade,seed:c.seed%97+i*7,detail:d,...how});return s;})};});
  // Between two heights stands a strip of wall; under the higher eaves too.
  for(const [i,p] of made.entries())for(const [e,n] of [[-1,made[i-1]],[1,made[i+1]]]){if(!n||p.up<=n.up)continue;const x=e<0?p.a:p.b,cx=(p.a+p.b)/2,m=new Model();gableFace(m,p.s,x-cx-e*.24,e,0,{lower:z=>n.s.front((x-e*.24)-(n.a+n.b)/2,z)-.10,tint:mul([.80,.75,.66],c.shade)});out.roof.add(m,v=>add(v,[cx,0,0]));}
  if(!d)for(const p of made)if(p.up>.1){const n=Math.round((p.b-p.a)/.3);for(const s of [1,-1])for(let i=0;i<n;i++){const x=lerp(p.a+.24,p.b-.24,(i+.5)/n);beam(out.frame,q,[x,c.eave-.1,s*(c.Z-.02)],[x,p.s.front(x-(p.a+p.b)/2,c.Z)-.14,s*(c.Z-.02)],(p.b-p.a-.48)/n*.97,.05,{up:[0,0,s],kind:q()<.7?'brown':'grey',dark:q.in(.6,.85)*c.shade,step:3});}}
  more?.(made,out,q,d,c);return made[0].s;};
/** One slope over a front or a back: laid with its high side at -z, then turned. */
export const lean=(out,q,{at,yaw=0,W,D,eave,top,how,seed=1,detail=0,shape={}})=>shifted(out,at,yaw,t=>{const s=shapeOf({W,D,back:D,eave,top,single:true,lift:0,settle:.02,seed,...shape});layRoof(t,q,s,{seed,detail,verge:'none',rafter:.5,...how});how.more?.(s,t,q,detail);return s;});
// Straw along a row that ends against its neighbours.
function layStrip(out,q,s,{age,seed,detail,straw:o}){layStraw(out,q,{W:s.W,D:s.D,eave:s.eave+.24,top:s.top+.22,half:s.W-.25,corner:.22,thick:.24,sag:.05,...o},{base:straw.grey,...age},seed,detail);}
/** A whole roof of thatch. */
export const thatched=(o,age,more=null)=>(c,out,q,d)=>{const g={W:c.W,D:c.D,eave:c.eave+.24,top:c.top+.30,half:c.W*.52,...o};layStraw(out,q,g,age,c.seed%97,d);more?.(g,out,q,d,c);return {front:()=>g.eave,W:c.W,D:c.D};};

const P=(face,u,s,tint)=>({face,u,s,tint}),F=(face,u,s,r)=>({face,u,s,r});
/** Where the ridges of the bent house meet, and how far each runs. */
export const bent={W:4.5,cx:2.0,Zend:6.35};
export const covers={
  // 세 칸 기와집: an ordinary roof, ash grey, one corner relaid last autumn.
  'tile-house':{
    lit:one({sag:.07,settle:.03},{lay:{...house,gap:.42,r:.064},ridge:{layers:3,w:.12},age:{base:fired.pale,spread:.16,odd:.06,kiln:[fired.slate,fired.umber],lichen:.6,moss:.25,runs:.4,patches:[P('front',[1.2,3.1],[-.1,1.7],fired.ink)]}}),
    old:one({lift:.06,sag:.24,settle:.07},{lay:{...house,loose:.018,wobble:.3},ridge:{layers:3,w:.12,gone:t=>t>.60&&t<.76,end:'none'},age:{base:mix(fired.ash,fired.umber,.45),spread:.2,odd:.12,kiln:[fired.umber,fired.brown],lichen:.5,moss:.8,slips:[P('front',[-2.7,-1.1],[-.4,1.5]),P('back',[.4,1.9],[.4,2.2])],holes:[F('front',1.6,1.5,[1.15,.80])]}},
      all(grow('front',[[-1.8,.4,16],[.3,.25,12],[3.2,.5,12],[-3.4,1.4,8]]),grow('back',[[1,.6,18,1.2]]))),
    chill:one({sag:.12,settle:.04},{lay:house,ridge:{layers:3,w:.12},age:{base:fired.coal,spread:.2,odd:.05,kiln:[fired.slate],moss:.8,drips:.8,soot:[{face:'front',u:-1.2,s:1.0,r:1.5}]}},all((s,out,q,d)=>patchOn(out.roof,s.face('front'),q,{u:[1.2,2.9],s:[.3,1.9],kind:'mat',stones:5},3,d),grow('front',[[-2.6,1.9,14,.5,'pine']]))),
  },
  // 네 칸 기와집: the best roof in the street, relaid from ridge to eave.
  'tile-house-b':{
    lit:one({lift:.30},{lay:{...house,gap:.33,r:.076,wobble:.06,loose:.003},ridge:{layers:5,w:.13,style:'half'},gable:'plaster',age:{base:fired.ink,spread:.10,odd:.03,kiln:[fired.slate],moss:.05}}),
    old:one({lift:.30,sag:.12,settle:.04},{lay:{...house,gap:.33,r:.076},ridge:{layers:5,w:.13,gone:t=>t<.14},gable:'plaster',age:{base:fired.brown,spread:.20,odd:.22,kiln:[fired.red,fired.umber,fired.ash],moss:.35,runs:.3,patches:[P('front',[-3.6,-1.5],[.8,3],fired.slate)],slips:[P('front',[1.4,2.3],[-.4,.9])]}},grow('front',[[2.9,.4,14],[-.4,2.1,8,.4,'pine']])),
    chill:one({lift:.30,sag:.05},{lay:{...house,gap:.33,r:.076},ridge:{layers:5,w:.13},gable:'plaster',age:{base:fired.ash,spread:.12,lichen:1,moss:.75,drips:.6,odd:.05,kiln:[fired.pale]}},all(grow('front',[[-3.2,.5,16,.6],[1.9,2.0,22,.6,'pine'],[.2,1.2,12,.5,'pine']]),grow('right',[[.4,.8,12]]))),
  },
  // 가겟집: pans only, no round rows. Poles and stones keep them down.
  shop:{lit:one({lift:.02,sag:.05,settle:.04},{lay:panWide,ridge:{layers:1,w:.15,h:.07,end:'none'},verge:'none',age:{base:fired.umber,spread:.2,odd:.2,kiln:[fired.brown,fired.ash,fired.slate],moss:.3,soot:[{face:'front',u:-2.0,s:1.5,r:1.0}]}},(s,out,q,d)=>{const f=s.face('front');near(d,()=>{weights(out.roof,f,q,{poles:2,stones:7,lift:.10});weights(out.roof,s.face('back'),q,{poles:2,stones:5,lift:.10});});patchOn(out.roof,f,q,{u:[.7,2.3],s:[.75,2.2],kind:'straw',stones:2,lift:.12,tint:[.5,.5,.47]},5,d);})},
  // 관창: heavy, wide rows; a raised vent along the ridge lets the grain breathe.
  storehouse:{lit:(c,out,q,d)=>{const g={shade:c.shade,detail:d},s=shapeOf({W:c.W,D:c.D,eave:c.eave,top:c.top,lift:.10,seed:4});layRoof(out,q,s,{...g,lay:broad,seed:4,ridge:{layers:4,w:.16,h:.05},verge:'boards',age:{base:mix(fired.slate,fired.ash,.45),spread:.13,odd:.05,kiln:[fired.umber],lichen:.4,runs:1,moss:.35}});
    shifted(out,[0,0,0],0,t=>{const v=shapeOf({W:2.6,D:.98,eave:c.top+.16,top:c.top+.72,lift:.05,seed:5});layRoof(t,q,v,{...g,lay:{...broad,course:.30},seed:5,ridge:{layers:3,w:.13},verge:'none',rafter:.7,age:{base:fired.slate,spread:.12,runs:.3}});for(const e of [-1,1])gableFace(t.roof,v,e*2.2,e,c.top-.6,{reach:.72,tint:[.60,.55,.47]});for(const z of [1,-1]){quad(t.roof,'A2_wood',[[-2.2,c.top-.45,z*.60],[2.2,c.top-.45,z*.60],[2.2,c.top+.30,z*.60],[-2.2,c.top+.30,z*.60]],[0,0,z],[[.42,0],[.42,2],[.7,2],[.7,0]],[.12,.09,.08]);if(!d)for(let i=0;i<=11;i++)beam(t.frame,q,[-2.2+i*.4,c.top-.40,z*.64],[-2.2+i*.4,c.top+.28,z*.64],.09,.05,{up:[0,0,z],kind:'brown',dark:.7,step:2});}return v;});return s;}},
  // 동헌: public work. Close rows, seals at the eave, ridges in white lime.
  office:{
    lit:one({},{lay:court,ridge:{layers:6,w:.17,style:'lime',side:{layers:3,w:.12}},gable:'plaster',age:{base:mix(fired.slate,fired.ash,.55),spread:.08,runs:.45,moss:.05}}),
    old:one({sag:.05,settle:.03},{lay:{...court,wobble:.12},ridge:{layers:6,w:.17,style:'lime',gone:t=>t>.70&&t<.80,side:{layers:3,w:.12}},gable:'plaster',age:{base:mix(fired.slate,fired.ash,.35),spread:.13,odd:.04,kiln:[fired.umber],runs:.9,drips:.7,lichen:.5,moss:.55,slips:[P('front',[2.4,4.1],[.9,2.9])]}},all(grow('front',[[-4.6,.5,20,.7],[1.0,.4,16,.6],[3.3,1.4,12],[-1.6,2.8,14,.5,'pine']]),grow('right',[[.2,.7,14]]))),
    chill:one({sag:.03},{lay:court,ridge:{layers:6,w:.17,style:'lime',side:{layers:3,w:.12}},gable:'plaster',age:{base:fired.coal,spread:.12,runs:1,drips:.5,moss:.3,soot:[{face:'front',u:0,s:1.8,r:2.6}]}}),
  },
  // 사당: steep, a ridge as tall as a man's arm, boards against the driving rain. Its back is green.
  'shrine-hall':{lit:one({lift:.12},{lay:{...tight,gap:.31,cap:'seal'},ridge:{layers:8,w:.15,h:.05},verge:'boards',age:{base:mix(fired.ink,fired.ash,.35),spread:.10,lichen:.5,moss:1.2,runs:.2}},grow('back',[[-1,.5,14],[1.6,1.2,14,.6,'pine']]))},
  // 수직방: hipped on all sides, small, brown tile bought cheap.
  'watch-room':{
    lit:one({hip:2.15,all:true,lift:.16},{lay:tight,ridge:{layers:3,w:.11},age:{base:fired.brown,spread:.18,odd:.25,kiln:[fired.umber,fired.slate,fired.red],moss:.15,soot:[{face:'right',u:-.6,s:.6,r:1.0}]}}),
    old:one({hip:2.15,all:true,lift:.12,sag:.10,settle:.06},{lay:{...tight,loose:.014,wobble:.3},ridge:{layers:3,w:.11,end:'none'},age:{base:mix(fired.brown,fired.ash,.5),spread:.2,odd:.2,kiln:[fired.umber,fired.slate],lichen:.6,moss:.9,slips:[P('front',[-.9,.3],[-.4,1.5])]}},all(grow('front',[[1.4,.4,14],[-1.8,.4,10]]),(s,out,q,d)=>patchOn(out.roof,s.face('left'),q,{u:[-.9,.7],s:[.2,1.5],kind:'mat',stones:3},4,d))),
    chill:one({hip:2.15,all:true,lift:.16,sag:.04},{lay:tight,ridge:{layers:3,w:.11},age:{base:fired.umber,spread:.16,odd:.12,kiln:[fired.coal,fired.brown],drips:.9,moss:.5,soot:[{face:'front',u:.8,s:1.2,r:1.3}]}},grow('front',[[-.7,1.6,14,.4,'pine']])),
  },
  // 누각: a broad quiet roof with a pattern of half tiles along its ridge.
  'airing-hall':{lit:one({hip:2.1,lift:.42},{lay:{...court,gap:.46,r:.074,pans:1.35},ridge:{layers:5,w:.16,h:.05,style:'half',side:{layers:3,w:.11}},age:{base:mix(fired.ash,fired.pale,.5),spread:.10,odd:.05,kiln:[fired.slate],lichen:.8,moss:.45,runs:.2}},all(grow('front',[[-4.9,.5,12],[5.0,.5,12]]),grow('back',[[-3,.5,18,1]])))},
  // 시전 행랑: three owners, three roofs. The middle one did well.
  'row-shops':{lit:stepped([
    [null,-2.52,0,{lay:poor,ridge:{layers:2,w:.11,end:'none'},age:{base:fired.ash,spread:.18,odd:.18,kiln:[fired.brown,fired.slate,fired.umber],lichen:.4,moss:.4,patches:[P('front',[-1.4,.2],[.5,2.6],fired.brown)]}},{sag:.08,settle:.04}],
    [-2.76,2.76,.46,{lay:{...house,gap:.32},ridge:{layers:4,w:.12},age:{base:fired.ink,spread:.12,odd:.05,kiln:[fired.slate],runs:.3}},{lift:.08}],
    [2.52,null,-.02,{straw:{},age:{base:straw.grey,moss:.35,net:'rows',ruts:.7}},{}],
  ],(made,out,q,d)=>{shifted(out,[(made[0].a+made[0].b)/2,0,0],0,t=>patchOn(t.roof,made[0].s.face('front'),q,{u:[1.0,2.3],s:[.1,1.3],kind:'mat',stones:4},9,d));})},
  // 행랑: servants. Wide gaps, thin tile from three kilns, a ridge that follows its rafters.
  'row-rooms':{
    lit:one({lift:.02,sag:.06,settle:.06},{lay:poor,ridge:{layers:1,w:.13,h:.08,end:'lime'},verge:'none',age:{base:mix(fired.umber,fired.ash,.4),spread:.22,odd:.22,kiln:[fired.brown,fired.slate,fired.ash],moss:.4,patches:[P('front',[-2.4,.6],[.8,2.6],fired.slate)],soot:[{face:'front',u:4.6,s:1.9,r:1.3},{face:'back',u:4.6,s:1.2,r:1.4}]}},(s,out,q,d,c)=>stack(out.roof,q,[4.6,c.eave-.2,-c.Z-.22],c.top+.55)),
    old:one({lift:.02,sag:.14,settle:.11},{lay:{...poor,loose:.03},ridge:{layers:1,w:.13,h:.08,end:'none',gone:t=>t>.2&&t<.34},verge:'none',age:{base:mix(fired.umber,fired.coal,.35),spread:.25,odd:.2,kiln:[fired.brown,fired.ash],moss:.9,slips:[P('front',[4.2,6.0],[-.4,1.6])],holes:[F('front',.6,1.3,[1.0,.75])]}},all((s,out,q,d)=>patchOn(out.roof,s.face('front'),q,{u:[-6.6,-3.1],s:[-.05,2.35],kind:'straw',stones:6,ropes:4,lift:.16},6,d),grow('front',[[2.4,.4,18,.8],[6.8,.5,12],[-1.6,.5,14]]),(s,out,q,d,c)=>stack(out.roof,q,[4.6,c.eave-.2,-c.Z-.22],c.top+.20,{cap:false}))),
    chill:one({lift:.02,sag:.09,settle:.08},{lay:pan,ridge:{layers:1,w:.14,h:.08,end:'none'},verge:'none',age:{base:fired.ash,spread:.18,odd:.12,kiln:[fired.umber,fired.slate],lichen:.8,moss:.6,drips:.8}},all((s,out,q,d)=>{patchOn(out.roof,s.face('front'),q,{u:[1.6,3.2],s:[.3,1.9],kind:'mat',stones:5},6,d);near(d,()=>weights(out.roof,s.face('front'),q,{poles:0,stones:9,lift:.09}));},grow('front',[[-4.8,.5,18,.8]]),(s,out,q,d,c)=>stack(out.roof,q,[4.6,c.eave-.2,-c.Z-.22],c.top+.55))),
  },
  // 회랑: the same for its whole length, as it should be.
  cloister:{
    lit:one({lift:0},{lay:{...court,gap:.40,r:.080,tongue:false},ridge:{layers:3,w:.13,curve:0,end:'none'},verge:'none',age:{base:fired.umber,spread:.12,odd:.05,kiln:[fired.brown],runs:.25,moss:.5}}),
    old:one({lift:0,settle:.02},{lay:{...court,gap:.40,r:.080,tongue:false,wobble:.14,loose:.01},ridge:{layers:3,w:.13,curve:0,end:'none',gone:t=>t>.40&&t<.50},verge:'none',age:{base:mix(fired.ash,fired.umber,.25),spread:.15,odd:.08,kiln:[fired.brown],runs:.5,lichen:.6,moss:.8,slips:[P('front',[-4.6,-3.4],[-.4,1.4]),P('back',[1.2,3],[.5,2.4])]}},grow('front',[[-2.6,.4,14],[2.4,.4,18,.9],[5.6,.9,10]])),
  },
  'inner-gate':{lit:one({},{lay:{...court,gap:.40},ridge:{layers:5,w:.15,style:'lime',side:{layers:3,w:.10}},age:{base:mix(fired.umber,fired.brown,.55),spread:.14,odd:.10,kiln:[fired.umber,fired.ash],runs:.5,moss:.2,patches:[P('front',[1.0,6],[-1,8],fired.pale),P('right',[-9,9],[-1,8],fired.pale)]}})},
  // 객사 정전: the largest tile in the town, and the most lime.
  'great-hall':{
    lit:one({},{lay:hall,ridge:{layers:8,w:.22,style:'lime',side:{layers:4,w:.15}},gable:'plaster',age:{base:fired.coal,spread:.10,runs:.45}}),
    old:one({sag:.08,settle:.04},{lay:{...hall,wobble:.12},ridge:{layers:8,w:.22,style:'lime',gone:t=>t>.26&&t<.36,side:{layers:4,w:.15}},gable:'plaster',age:{base:mix(fired.slate,fired.ash,.5),spread:.13,odd:.05,kiln:[fired.umber],runs:1,drips:.7,lichen:.5,moss:.5,slips:[P('front',[-5.4,-3.0],[1.6,4.4])],holes:[F('front',4.2,2.6,[1.5,1.1])]}},all(grow('front',[[-7,.6,22,.9],[1.8,.5,20,.9],[-4,2.2,16],[0,4.2,18,.7,'pine']]),grow('right',[[0,.7,20,1]]))),
    chill:one({},{lay:hall,ridge:{layers:8,w:.22,style:'lime',side:{layers:4,w:.15}},gable:'plaster',age:{base:fired.coal,spread:.12,runs:.9,drips:.8,moss:.35,soot:[{face:'front',u:-3,s:2.6,r:3.2},{face:'front',u:4,s:2.2,r:2.6}]}}),
  },
  // 문서고, 아래와 위. The lower roof is streaked where the upper one lets go its rain.
  'archive-low':{lit:one({},{lay:court,ridge:{layers:3,w:.12,side:{layers:3,w:.11}},age:{base:mix(fired.slate,fired.ash,.7),spread:.10,lichen:.4,moss:.55,drips:.7}}),old:one({settle:.03},{lay:{...court,wobble:.14},ridge:{layers:3,w:.12,side:{layers:3,w:.11}},age:{base:mix(fired.slate,fired.umber,.5),spread:.18,odd:.10,kiln:[fired.brown,fired.ash],lichen:.5,moss:1,drips:.8,slips:[P('front',[-3.4,-1.9],[-.4,1.4])]}},grow('front',[[1.6,.5,20,.9],[-2.4,.5,14],[4,.5,10]]))},
  'archive-high':{lit:one({},{lay:{...court,gap:.30},ridge:{layers:6,w:.15,style:'lime',side:{layers:3,w:.10}},gable:'plaster',age:{base:fired.ink,spread:.08,runs:.5}}),old:one({sag:.06},{lay:{...court,gap:.30},ridge:{layers:6,w:.15,style:'lime',gone:t=>t>.56&&t<.68,side:{layers:3,w:.10}},gable:'plaster',age:{base:mix(fired.slate,fired.ash,.4),spread:.13,runs:1,drips:.6,lichen:.5,moss:.4}},grow('front',[[-1,2,16,.5,'pine'],[2.6,.5,12]]))},
  // 불탄 공방: the fire took one half. Heat turned the tiles next to it red.
  workshop:{lit:one({lift:.08,sag:.16,settle:.06},{lay:{...house,gap:.40,loose:.018,wobble:.3},shade:.62,ridge:{layers:3,w:.12,end:'none',gone:t=>t>.50},age:{base:fired.coal,spread:.25,odd:.18,kiln:[fired.red,fired.umber,fired.ash],bare:.3,patches:[P('front',[-1.4,1.2],[-.5,4],fired.red),P('back',[-1.0,1.4],[-.5,4],fired.umber)],holes:[F('front',3.1,1.5,[2.9,3.4]),F('back',3.2,1.5,[3.2,3.6]),F('front',-2.9,1.7,[.7,.5])]}})},
  'tall-gate':{lit:one({lift:.14},{lay:tight,ridge:{layers:5,w:.12,style:'half'},age:{base:mix(fired.slate,fired.umber,.25),spread:.13,odd:.06,kiln:[fired.brown],moss:.3,lichen:.3}})},
  // 새로 지은 집들 (houses.mjs)
  'step-shop':{lit:one({lift:.05,settle:.03},{lay:tight,ridge:{layers:3,w:.12},age:{base:mix(fired.slate,fired.ash,.4),spread:.16,odd:.12,kiln:[fired.brown,fired.ink],lichen:.2,moss:.2}},(s,out,q,d,c)=>{
    // A second, lower slope of pans before the shop front, and boards over half of the first.
    const y=c.eave-.34;lean(out,q,{at:[-.75,0,c.Z+.98],W:c.W-1.0,D:.92,eave:y-.42,top:y+.06,seed:8,detail:d,how:{lay:pan,ridge:{},age:{base:fired.brown,spread:.2,odd:.3,kiln:[fired.umber,fired.ash,fired.red],moss:.2},more:(f,t,qq,dd)=>near(dd,()=>weights(t.roof,f.face('front'),qq,{poles:1,stones:4,lift:.09}))}});})},
  'straw-house':{lit:thatched({},{base:straw.grey,moss:.45,ruts:.8,net:'diamond',bald:[{x:2.0,z:1.6,r:.8}]},(g,out,q,d,c)=>stack(out.roof,q,[c.W-.62,0,-c.D+.75],g.eave+.95,{r:.23,tint:[.72,.66,.56]})),
    old:thatched({sag:.22},{base:mix(straw.grey,straw.rot,.45),moss:1,ruts:1,net:'rows',lump:.13,bald:[{x:-1.6,z:1.3,r:1.1},{x:2.2,z:.4,r:.9}],ropeTint:[.40,.36,.28]},(g,out,q,d,c)=>stack(out.roof,q,[c.W-.62,0,-c.D+.75],g.eave+.55,{r:.23,tint:[.62,.54,.44],cap:false}))},
  // The straw came in this autumn, but only enough for the upper half.
  'straw-house-b':{lit:thatched({half:2.55,corner:.45},{base:mix(straw.grey,straw.rot,.25),fresh:.52,ruts:.6,net:'stones',moss:.1})},
  'board-shed':{lit:one({lift:0,sag:.06,settle:.04,belly:.1},{skin:'plate',lay:boards,rafter:.6,age:{moss:.35,lichen:.2}},(s,out,q,d)=>{near(d,()=>{for(const f of s.faces)weights(out.roof,f,q,{poles:3,stones:9,lift:.09});});const y=s.top+.06;pole(out.roof,q,range(d?2:4,i=>[lerp(-s.W+.05,s.W-.05,i/(d?1:3)),y-.05*Math.sin(i),0]),.10,.085,{kind:'grey',sides:d?5:7,step:9,knots:.1,dark:.7});})},
  'slate-shed':{lit:one({lift:0,sag:.05,settle:.05,belly:.12},{skin:'plate',lay:slab,rafter:.5,age:{moss:.5,lichen:.7}},(s,out,q,d)=>{if(d<2)for(let i=0;i<9;i++)for(const z of [1,-1])block(out.roof,q,[lerp(-s.W+.25,s.W-.25,i/8),s.top+.03+q()*.02,z*.13],[s.W/9*1.04,.028,.20],{pitch:z*.45,bevel:.3,chips:3,n:[1,1,1],faces:14,moss:.4,dark:q.in(.55,.8)});near(d,()=>growth(out.roof,s.face('front'),q,{u:-1,s:.4,n:12}));})},
  // ㄱ자집: brown and black tile from two kilns, relaid where the wing was added. Moss runs down the valley.
  'bent-house':Object.fromEntries([['lit',false],['old',true]].map(([state,old])=>[state,(c,out,q,d)=>{const s=layBent(out,q,{...bent,D:c.D,eave:c.eave,top:c.top,seed:11},{shade:c.shade,seed:11,detail:d,lay:{...house,gap:.35,...(old?{loose:.018,wobble:.3}:{})},ridge:{layers:3,w:.12},age:{base:mix(fired.ash,fired.brown,.35),spread:.17,odd:.12,kiln:[fired.brown,fired.umber],moss:.75,lichen:.25,runs:.2,patches:[P('inner',[.4,6],[-.5,3.4],fired.ink),P('outer',[-.6,6],[-.5,3.4],fired.ink)],...(old?{lichen:.7,moss:1.2,drips:.5,slips:[P('front',[-3.6,-2.0],[-.4,1.7]),P('outer',[1.2,2.6],[.3,2.2])]}:{})}});near(d,()=>{growth(out.roof,s.face('front'),q,{u:-1.0,s:.5,n:16,r:.4});if(old)for(const [f,u,v] of [['front',-3.0,.5],['front',.4,2.1],['inner',3.4,.5]])growth(out.roof,s.face(f),q,{u,s:v,n:16,r:.6});const f={W:bent.W,D:c.D,back:c.D,front:(x,z)=>s.at(-c.X,z,Math.abs(z))[1]},g={W:bent.Zend,D:c.D,back:c.D,front:(x,z)=>s.at(bent.cx+z,bent.Zend-.9,Math.abs(z))[1]},tint=mul([.80,.75,.66],c.shade);gableFace(out.frame,f,-c.X+.02,-1,c.eave-.16,{reach:(c.Z+.1)/c.D,tint});shifted(out,[bent.cx,0,0],-Math.PI/2,t=>gableFace(t.frame,g,bent.Zend-c.D+c.Z-.12,1,c.eave-.16,{reach:(c.Z+.1)/c.D,tint}));});stack(out.roof,q,[-2.2,c.eave-.2,-c.Z-.24],c.top+.45);return s;}])),
  // 무너진 기와집: the ridge went in the middle and took the east rooms with it.
  'fallen-house':{old:(c,out,q,d)=>{const age={base:mix(fired.ash,fired.umber,.35),spread:.2,odd:.12,kiln:[fired.brown,fired.slate],lichen:.6,moss:1,bare:1,slips:[P('front',[-2.2,-.6],[-.4,2.6]),P('back',[-3,-1.6],[.6,2.6])],holes:[F('front',3.3,1.5,[3.3,4.4]),F('back',3.5,1.6,[3.1,4.6])]},s=shapeOf({W:c.W,D:c.D,eave:c.eave,top:c.top,lift:.06,sag:.30,settle:.10,seed:14});
    layRoof(out,q,s,{shade:c.shade,seed:14,detail:d,lay:{...house,loose:.026,wobble:.32},ridge:{layers:3,w:.12,end:'none',gone:t=>t>.52},verge:'none',age});
    // What came down lies in the room as it fell, still in its rows, one edge on the floor.
    lean(out,q,{at:[2.1,0,-.35],yaw:.16,W:1.25,D:1.05,eave:c.F+.12,top:c.F+1.55,seed:15,detail:d,how:{lay:{...house,loose:.03,wobble:.4},ridge:{},rafter:.6,age:{base:age.base,spread:.22,odd:.15,kiln:age.kiln,moss:.8,slips:[P('front',[-.3,1.4],[1.0,3])]}}});
    near(d,()=>{for(const [u,v,n,r] of [[-3.2,.4,16,.6],[-1.9,.5,20,.5],[-2.4,2.0,14,.5]])growth(out.roof,s.face('front'),q,{u,s:v,n,r});});return s;}},
};
void [all,Model,stoneOn,panWide,bark];
