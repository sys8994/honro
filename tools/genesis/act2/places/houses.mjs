// 3막 · 읍성의 집들. Every house of the town under its own roof (covers.mjs), and
// the ones the first workshop did not have: thatch, a bent house, sheds, a house
// that fell in, walls of earth, and the blocks of the town seen from its walls.
import {add,beam,block,jar,lerp,mix,Model,noise,pole,range,rng,smooth} from './lib.mjs';
import {hall} from './town.mjs';
import {archiveHigh,archiveLow,archiveUp,halls,joined,lifted} from './castle.mjs';
import {bent,covers,lean} from './covers.mjs';
import {cordOn,fired,laying,weights} from './roofs.mjs';

const mud=[.92,.80,.64],mudGrey=[.78,.72,.62];
// The numbers of the new ones; the catalogue makes hulls from the same rows.
Object.assign(halls,{
  'step-shop':{seed:2180,bays:['open','board','door'],w:2.1,depth:3.0,hip:0,rise:1.35,over:.75,base:.24,sill:.10,H:2.75,floor:false,back:'plaster'},
  'straw-house':{seed:2181,bays:['plaster','door','window'],w:2.1,depth:3.0,hip:0,rise:1.30,over:1.0,base:.26,sill:.24,H:1.95,wall:mud,floor:false,steps:false},
  'straw-house-b':{seed:2182,bays:['door','window'],w:2.2,depth:2.7,hip:0,rise:1.25,over:.85,base:.20,sill:.14,H:1.9,wall:mudGrey,floor:false,steps:false},
  'board-shed':{seed:2183,bays:['board','open'],w:2.2,depth:2.6,hip:0,rise:.95,over:.65,base:.16,sill:.06,H:1.95,wall:mudGrey,floor:false,steps:false,back:'board',sides:'board'},
  'slate-shed':{seed:2184,bays:['door','plaster'],w:2.2,depth:2.8,hip:0,rise:1.15,over:.60,base:.20,sill:.06,H:1.95,wall:mudGrey,floor:false,steps:false},
});
const quick={rays:14,reach:1.1,floors:{roof:.42},ratios:[.40,.12],errors:[.05,.16]},light={old:'A2_paper_dark',chill:'A2_paper_cold'},props={};
for(const [id,states] of Object.entries(covers))if(halls[id])for(const [state,cover] of Object.entries(states))props[id+(state==='lit'?'':'-'+state)]={make:()=>hall({...halls[id],cover,cell:.45,paper:light[state]}),bake:quick};
for(const [state,name] of [['lit','archive'],['old','archive-old']])props[name]={make:()=>joined(hall({...archiveLow,cover:covers['archive-low'][state],cell:.45,paper:light[state]}),lifted(hall({...archiveHigh,cover:covers['archive-high'][state],cell:.45,paper:light[state]}),archiveUp)),bake:quick};

// ㄱ자집: a second hall at right angles, one roof over both.
halls['bent-house']={seed:2185,bays:['window','paper','door'],w:2.15,depth:3.1,hip:0,rise:1.45,over:.95,base:.36,sill:.36,H:2.35,steps:false};
export const wing={seed:2186,bays:['paper','board'],w:2.0,depth:3.1,hip:0,rise:1.45,over:.95,base:.34,sill:.38,H:2.35,steps:false,back:'plaster',sides:['open','window']};
export const wingAt=[bent.cx,3.55];
const turnParts=(parts,yaw,[x,z])=>{const c=Math.cos(yaw),s=Math.sin(yaw),r=([a,b,d])=>[c*a+s*d,b,c*d-s*a],out={};for(const [k,p] of Object.entries(parts))out[k]=new Model().add(p.model??p,v=>add(r(v),[x,0,z]),r);return out;};
const bentHouse=state=>()=>{const main=hall({...halls['bent-house'],cover:covers['bent-house'][state],cell:.45,paper:light[state]}),side=turnParts(hall({...wing,cover:()=>null,cell:.45,paper:light[state]}),-Math.PI/2,wingAt);delete side.roof;main.body.add(side.body);main.window.add(side.window);return main;};
props['bent-house']={make:bentHouse('lit'),bake:quick};
props['bent-house-old']={make:bentHouse('old'),bake:quick};

// 무너진 기와집: open to the south and east, so that one sees in.
halls['fallen-house']={seed:2187,bays:['window','open','open'],w:2.2,depth:3.4,hip:0,rise:1.35,over:.95,base:.36,sill:.40,H:2.45,shade:.86,back:['plaster','plaster','open'],sides:['plaster','open'],wall:[.95,.88,.76],steps:true};
props['fallen-house']={make:()=>{const parts=hall({...halls['fallen-house'],cover:covers['fallen-house'].old,cell:.45,paper:'A2_paper_dark'}),b=parts.body,q=rng(2188),F=.76;
  for(let i=0;i<8;i++){const x=q.in(.4,3.3),z=q.in(-1.4,1.9),a=q()*3,l=q.in(.6,1.5),y=q.in(.05,.5);pole(b,q,[[x-Math.cos(a)*l,F+.06,z-Math.sin(a)*l],[x+Math.cos(a)*l,F+.06+y,z+Math.sin(a)*l]],.06,.045,{sides:5,step:4,knots:.04,dark:q.in(.5,.8),kind:q()<.5?'grey':'brown'});}
  beam(b,q,[.2,F+1.95,.1],[3.0,F+.16,.9],.17,.20,{kind:'brown',dark:.62,step:1.2});
  for(let i=0;i<64;i++){const out=i>40,x=out?q.in(-.5,4.6):q.in(.2,3.6),z=out?q.in(2.0,3.4):q.in(-1.6,2.0),on=Math.abs(x)<3.9&&z<2.3;block(b,q,[x,(on?(z<1.65?F:.36):0)+.03+q()*.07*(1+(i%3)),z],[.13,.022,.16],{name:'A2_tile',yaw:q()*6,pitch:q.in(-.35,.35),bevel:.2,rough:0,chips:0,n:[1,1,1],faces:12,tint:()=>[[.42,.45,.47],[.34,.30,.27],[.55,.57,.56]][i%3]});}
  for(let i=0;i<9;i++){const x=q.in(.6,3.4),z=q.in(-1.3,1.7),h=q.in(.10,.22);block(b,q,[x,F+h*.4,z],[q.in(.25,.5),h,q.in(.2,.4)],{name:'A2_clay',yaw:q()*6,bevel:.6,chips:5,rough:.09,n:[2,1,2],faces:22,tint:p=>{const v=.42+.3*noise(p[0]*5,p[1]*5,p[2]*5);return [v,v*.93,v*.80];}});}
  return parts;},bake:quick};

// 기댄 지붕: leans on a wall behind it (its high side is -z), on two posts of its own.
const leanTo=(seed,{W=1.75,D=.95,eave=1.95,top=2.62,how,wood='brown',stuff})=>()=>{const body=new Model(),roof=new Model(),far=[new Model(),new Model()],q=rng(seed);
  for(const x of [-W+.28,W-.28]){block(body,q,[x,.04,D-.36],[.17,.09,.16],{bevel:.3,chips:3,n:[1,1,1],faces:18});pole(body,q,[[x,.10,D-.36],[x+q.in(-.03,.03),eave-.12,D-.38]],.075,.062,{kind:'grey',sides:7,step:1,knots:.08,dark:.75});pole(body,q,[[x,.9,D-.37],[x*.72,eave-.18,D-.37]],.035,.03,{kind:'grey',sides:5,step:2,dark:.7});}
  pole(body,q,[[-W+.06,eave-.10,D-.37],[W-.06,eave-.13,D-.37]],.065,.058,{kind:wood,sides:7,step:1,knots:.06,dark:.75});beam(body,q,[-W+.08,top-.16,-D+.10],[W-.08,top-.16,-D+.10],.12,.12,{kind:wood,dark:.65,step:1});
  [roof,...far].forEach((m,d)=>lean({roof:m,frame:d?new Model():body,ends:null},d?rng(seed+d):q,{at:[0,0,0],W,D,eave,top,seed:seed%89,detail:d,how}));stuff(body,q,{W,D});
  return {body,roof:{model:roof,far}};};
export const leanSize={W:1.75,D:.95,eave:1.95,top:2.62};
props['lean-to']={make:leanTo(2189,{how:{skin:'plate',lay:laying.bark,rafter:.55,age:{moss:.3},more:(s,t,q,d)=>{if(!d)weights(t.roof,s.face('front'),q,{poles:3,stones:5,lift:.09});}},wood:'grey',stuff:(m,q,{W,D})=>{for(let j=0;j<5;j++)for(let i=0;i<9-(j>3?4:0);i++)pole(m,q,[[-W+.42+i*.17+(j%2)*.08,.10+j*.145,-D+.22],[-W+.42+i*.17+(j%2)*.08+q.in(-.02,.02),.10+j*.145,-D+.80+q.in(-.05,.05)]],.075,.070,{kind:'brown',sides:6,step:2,knots:.05,dark:q.in(.75,1.1)});jar(m,q,[W-.62,0,-D+.62],.74,{sides:14,dark:.8});jar(m,q,[W-.20,0,-D+1.0],.46,{sides:12,dark:.75,fat:1.1});}}),bake:quick};
props['lean-to-b']={make:leanTo(2190,{how:{lay:laying.pan,ridge:{},rafter:.5,age:{base:mix(fired.ash,fired.umber,.4),spread:.2,odd:.2,kiln:[fired.brown,fired.slate],moss:.7,lichen:.4,slips:[]}},stuff:(m,q,{W,D})=>{for(let i=0;i<7;i++){const x=lerp(-W+.35,W-.3,i/6);beam(m,q,[x,.04,-D+.24],[x+q.in(-.05,.05),q.in(1.3,1.8),-D+.10],.13,.04,{up:[0,0,1],kind:i%3?'grey':'brown',dark:q.in(.65,.95),step:2});}block(m,q,[.35,.22,.10],[.52,.20,.26],{bevel:.18,chips:3,n:[2,1,1],faces:30,moss:.2});jar(m,q,[-W+.65,0,.05],.58,{sides:14,dark:.8});}}),bake:quick};
delete props.workshop;delete props['tall-gate'];
void [cordOn,range,smooth];
export default props;
