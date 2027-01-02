// 3막 · what stands between the houses: the carriers' frames, stalls, lights on a rope, steps of a lane, a floor on posts over a bank.
import {add,beam,block,boxHull,cord,jar,lerp,Model,pole,range,rng,roundHull,sheet} from './lib.mjs';
import {bundle} from './craft.mjs';
import {clampHull,granite} from './town.mjs';

const frame={kind:'brown',step:1.2,hewn:.01,warp:.002,dark:.74},TAU=Math.PI*2;
// 지게: two forked poles that close towards the top, rungs, a plaited back, the stick that holds it up.
function packframe(m,q,[x,y,z],yaw,{load=null,lean=.20}={}){
  const c=Math.cos(yaw),s=Math.sin(yaw),P=(a,h,o)=>{const k=o-h*lean;return [x+a*c+k*s,y+h,z-a*s+k*c];};
  for(const e of [-1,1]){pole(m,q,[P(e*.30,0,0),P(e*.27,.5,0),P(e*.16,1.16,0),P(e*.13,1.34,.02)],.030,.022,{kind:'brown',sides:6,step:.5,knots:.06});pole(m,q,[P(e*.27,.46,0),P(e*.30,.62,.34),P(e*.31,.70,.50)],.022,.016,{kind:'brown',sides:5,step:.5});}
  for(const [h,w] of [[.30,.29],[.56,.26],[.84,.22],[1.10,.17]])pole(m,q,[P(-w,h,0),P(w,h,0)],.016,.016,{kind:'brown',sides:5,step:1});
  sheet(m,(u,v)=>P(lerp(-.20,.20,u)*(1-v*.25),.42+v*.52,-.035),{nu:3,nv:5,name:'A2_straw',tint:()=>[.9,.8,.56]});for(const e of [-1,1])cord(m,q,[P(e*.12,1.0,-.03),P(e*.20,.72,-.16),P(e*.26,.34,-.02)],.014);
  pole(m,q,[P(.02,1.02,.02),[P(.02,1.02,.02)[0]+.42*s+.05*c,y,P(.02,1.02,.02)[2]+.42*c-.05*s]],.018,.016,{kind:'grey',sides:5,step:1});
  if(load==='wood')for(let r=0;r<4;r++)for(let i=0;i<5;i++)pole(m,q,[P(-.52+q.in(-.05,.05),.64+r*.10,.10+i*.085),P(.52+q.in(-.05,.05),.64+r*.10,.10+i*.085)],.036,.03,{kind:i%2?'brown':'grey',sides:5,step:3,dark:q.in(.7,1.1)});
  if(load==='sacks')for(const [h,w] of [[.80,.42],[1.10,.36]])block(m,q,P(0,h,.24),[w,.15,.22],{name:'A2_straw',bevel:.6,chips:0,rough:.03,n:[2,2,2],faces:36,yaw,tint:()=>[.95,.86,.66]});
  if(load==='jars')for(const [a,h] of [[-.22,.52],[.22,.50]])jar(m,q,add(P(a,.64,.24),[0,0,0]),h,{sides:12,dark:q.in(.8,1)});
  if(load)for(const a of [-.24,.24])cord(m,q,[P(a,1.24,0),P(a,load==='jars'?1.24:1.30,.26),P(a,.66,.50)],.011);
}
const jige=load=>()=>{const m=new Model();packframe(m,rng(3401+(load?.length??0)),[0,0,0],0,{load});return {body:m};};
// 지게 세우는 데: a rail on posts, five frames leant on it, one of them loaded; sandals on the rail.
const jigeRow=()=>{const m=new Model(),q=rng(3405);for(const x of [-2,0,2])pole(m,q,[[x,-.15,-.40],[x+.02,1.10,-.42]],.06,.05,{kind:'grey',sides:7,step:.6,knots:.07});pole(m,q,[[-2.25,1.02,-.40],[2.25,1.0,-.42]],.045,.04,{kind:'grey',sides:7,step:.8,knots:.05});
  for(const [i,x] of [-1.65,-.85,-.05,.78,1.6].entries())packframe(m,q,[x,0,-.06],q.in(-.10,.10),{lean:.26,load:i===1?'wood':i===4?'sacks':null});
  for(let i=0;i<7;i++){const x=lerp(-1.9,1.9,i/6)+q.in(-.08,.08);cord(m,q,[[x,1.02,-.36],[x,.86,-.35]],.007);for(const e of [-.04,.05])block(m,q,[x+e,.76,-.34],[.036,.11,.02],{name:'A2_straw',bevel:.6,chips:0,n:[1,2,1],faces:12,tint:()=>[.95,.84,.56]});}return {body:m};};
// 좌판: a table of boards under a cloth on four poles. What lies on it is the trade.
const cloths={fish:[.50,.60,.64],cloth:[.84,.74,.56],brass:[.66,.40,.32]};
const stall=trade=>()=>{const m=new Model(),glow=new Model(),q=rng(3410+trade.length*7),W=1.25,D=.55;
  for(const sx of [-1,1])for(const sz of [-1,1])pole(m,q,[[sx*(W+.08),-.12,sz*(D+.26)],[sx*(W+.08)+q.in(-.04,.04),sz<0?2.34:2.02,sz*(D+.30)]],.045,.036,{kind:'grey',sides:7,step:.8,knots:.06});
  for(const z of [-1,1])pole(m,q,[[-W-.24,z<0?2.28:1.98,z*(D+.30)],[W+.24,z<0?2.30:1.96,z*(D+.30)]],.03,.026,{kind:'grey',sides:6,step:1});
  for(const flip of [false,true])sheet(m,(u,v)=>{const x=lerp(-W-.28,W+.28,u),sag=.13*Math.sin(Math.PI*v)*(.7+.3*Math.sin(u*9)),over=Math.max(0,v-.88)/.12;return [x,2.33-.33*Math.min(1,v/.88)-sag-over*.24*(.8+.2*Math.sin(u*31))+(flip?-.006:.006),lerp(-D-.34,D+.36,Math.min(1,v/.88))+over*.05];},{nu:12,nv:9,name:'A2_cloth',flip,tint:()=>cloths[trade].map(v=>v*(flip?.62:1))});
  for(let i=0;i<4;i++)beam(m,q,[-W,.70,lerp(-D+.12,D-.12,i/3)],[W,.70,lerp(-D+.12,D-.12,i/3)],.27,.045,{...frame,dark:q.in(.8,1.05)});for(const sx of [-1,1]){for(const sz of [-1,1])beam(m,q,[sx*(W-.18),-.05,sz*(D-.14)],[sx*(W-.14),.68,sz*(D-.14)],.07,.07,{...frame,up:[0,0,1]});beam(m,q,[sx*(W-.16),.30,-D+.1],[sx*(W-.16),.30,D-.1],.05,.06,frame);}
  const Y=.725;
  if(trade==='fish'){for(const [x,z,r] of [[-.82,.06,.34],[-.05,-.04,.36],[.74,.08,.33]]){sheet(m,(u,v)=>{const a=u*TAU,k=v*r;return [x+Math.cos(a)*k,Y+.02+.05*v**3,z+Math.sin(a)*k];},{nu:14,nv:3,name:'A2_straw',flip:true,tint:()=>[.9,.8,.56]});
      for(let i=0;i<7;i++){const a=i/7*TAU,k=i?r*.58:0;block(m,q,[x+Math.cos(a)*k,Y+.06,z+Math.sin(a)*k],[.13,.026,.040],{name:'A2_clay',bevel:.6,chips:0,n:[2,1,1],faces:14,yaw:a*.6+.3,tint:()=>x<0?[.70,.78,.84]:x>.5?[1.1,.52,.24]:[.50,.62,.34]});}}
    for(let i=0;i<9;i++){const x=lerp(-W+.1,W-.1,i/8);cord(m,q,[[x,2.24,-D-.2],[x,2.05,-D-.2]],.005);block(m,q,[x,1.90,-D-.2],[.03,.15,.014],{name:'A2_clay',bevel:.5,chips:0,n:[1,2,1],faces:12,tint:()=>[.74,.66,.52]});}}
  if(trade==='cloth'){for(let i=0;i<8;i++){const x=-W+.24+(i%4)*.60,z=i<4?-.22:.22,c=[[.90,.86,.76],[.34,.44,.56],[.62,.28,.26],[.74,.62,.36],[.44,.52,.40],[.86,.72,.60],[.40,.34,.48],[.92,.88,.80]][i];for(let j=0;j<2+(i%2);j++)block(m,q,[x,Y+.055+j*.105,z],[.24,.05,.15],{name:'A2_cloth',bevel:.5,chips:0,rough:.006,n:[2,1,2],faces:16,yaw:q.in(-.08,.08),tint:()=>c});}
    for(let i=0;i<4;i++){const x=lerp(-W+.3,W-.3,i/3);for(const flip of [false,true])sheet(m,(u,v)=>[x+(u-.5)*.44,2.24-v*.92,-D-.22+.03*Math.sin(u*8+i)*v+(flip?-.004:.004)],{nu:5,nv:5,name:'A2_cloth',flip,tint:()=>[[.62,.28,.26],[.90,.86,.76],[.34,.44,.56],[.74,.62,.36]][i]});}}
  if(trade==='brass'){for(let i=0;i<12;i++){const x=-W+.22+(i%6)*.40,z=i<6?-.20:.18,h=[.10,.16,.12,.22,.09,.14][i%6];jar(m,q,[x,Y,z],h,{sides:12,lid:i%3===1,dark:1.5});}for(let i=0;i<3;i++)jar(m,q,[-W+.3+i*.5,-.02,.25],q.in(.34,.5),{sides:14,dark:q.in(.7,1)});
    pole(m,q,[[-W+.1,1.72,-D-.22],[W-.1,1.70,-D-.22]],.018,.016,{kind:'brown',sides:5,step:2});for(let i=0;i<8;i++){const x=lerp(-W+.2,W-.2,i/7);block(m,q,[x,1.55,-D-.20],[.028,.13,.012],{name:'A2_wood',bevel:.5,chips:0,n:[1,2,1],faces:12,tint:()=>[1.5,1.1,.55]});}}
  paperLamp(m,glow,q,[W-.05,1.96,D+.28]);return {body:m,window:glow};};
function paperLamp(m,glow,q,[x,y,z],r=1){cord(m,q,[[x,y,z],[x,y-.16,z]],.006);for(const e of [-.16,-.46])block(m,q,[x,y+e*1,z],[.085*r,.015,.085*r],{name:'A2_wood',bevel:.3,chips:0,n:[1,1,1],faces:12,tint:()=>[.4,.3,.24]});
  sheet(glow,(u,v)=>{const a=u*TAU,k=(.075+.055*Math.sin(Math.PI*v))*r;return [x+Math.cos(a)*k,y-.46+v*.30,z+Math.sin(a)*k];},{nu:10,nv:5,name:'A2_paper',scale:[1,1],flip:true});}
// 등줄: a rope from eave to eave, paper lights on it. Its two ends are at y 0.
export const lampLine={long:6};
const lampRope=()=>{const m=new Model(),glow=new Model(),q=rng(3420),X=lampLine.long/2,y=x=>-.62*(1-(x/X)**2);cord(m,q,range(17,i=>{const x=lerp(-X,X,i/16);return [x,y(x),0];}),.013);
  for(let i=0;i<6;i++){const x=lerp(-X+.55,X-.55,i/5)+q.in(-.10,.10);paperLamp(m,glow,q,[x,y(x),0],i%2?1.12:.92);}return {body:m,window:glow};};
// 골목 돌계단: seven steps of field stone between two houses, 1.5 up over 2.45.
export const laneSteps={rise:1.5,run:2.45,half:.85,n:7};
const lane=()=>{const m=new Model(),q=rng(3424),{rise:H,run:R,half:w,n}=laneSteps;for(let i=0;i<n;i++){const x=R/2-(i+.5)*R/n,y=(i+1)*H/n,cut=q.in(-.22,.22);for(const [a,b] of [[-w,cut],[cut,w]])block(m,q,[x-.02,y-.30+q.in(-.012,.004),(a+b)/2],[R/n/2+.05+q.in(0,.03),.30,(b-a)/2-.008],{bevel:.16,chips:4,rough:.03,n:[1,2,2],faces:26,dark:granite*q.in(.80,1.02),warm:.06,moss:.28});}
  for(const s of [-1,1])for(let i=0;i<5;i++){const t=i/4;block(m,q,[lerp(R/2,-R/2,t),t*H-.06,s*(w+.14)],[.28,.24,.15],{bevel:.3,chips:5,rough:.05,n:[2,2,1],faces:24,dark:granite*q.in(.7,.95),moss:.4,yaw:q.in(-.2,.2)});}return {body:m};};
// 덧마루: a floor of boards on posts over a bank or over water, the house behind it on the -z side. Floor at y 0.
export const overhang={x:3.0,z:1.1,down:4.6};
const platform=()=>{const m=new Model(),q=rng(3430),{x:X,z:Z,down}=overhang,n=10;
  for(const x of [-X+.15,-1,1,X-.15]){pole(m,q,[[x+q.in(-.06,.06),-down,Z-.12],[x,-.2,Z-.14]],.11,.09,{kind:'grey',sides:8,step:.8,knots:.07,dark:.72,moss:.2});pole(m,q,[[x+q.in(-.05,.05),-down,-Z+.35],[x,-.2,-Z+.35]],.095,.085,{kind:'grey',sides:7,step:1,knots:.07,dark:.66});beam(m,q,[x,-.18,-Z],[x,-.18,Z+.12],.12,.17,frame);}
  for(const y of [-1.4,-2.9]){beam(m,q,[-X+.05,y,Z-.13],[X-.05,y+q.in(-.05,.05),Z-.13],.09,.12,{...frame,kind:'grey'});for(const x of [-X+.15,X-.15])beam(m,q,[x,y,Z-.13],[x,y,-Z+.35],.08,.11,{...frame,kind:'grey'});}for(const [a,b] of [[-X+.15,-1],[X-.15,1]])beam(m,q,[a,-2.7,Z-.05],[b,-.5,Z-.05],.07,.09,{...frame,dark:.6});
  for(let i=0;i<n;i++){const z=lerp(-Z,Z,(i+.5)/n);beam(m,q,[-X-q.in(0,.07),-.035,z],[X+q.in(0,.07),-.035,z],Z*2/n-.010,.065,{kind:q()<.6?'brown':'grey',dark:q.in(.66,1),step:1.5,hewn:.008});}
  for(const y of [.44,.82])pole(m,q,[[-X,y,Z-.08],[X*.42,y+.01,Z-.08]],.030,.028,{kind:'grey',sides:6,step:1,knots:.05});for(const x of [-X+.06,-X*.45,0,X*.42])pole(m,q,[[x,-.1,Z-.08],[x,.90,Z-.08]],.040,.034,{kind:'grey',sides:6,step:1});
  for(let i=0;i<3;i++)jar(m,q,[-X+.34+i*.42,0,-Z+.35],q.in(.34,.56),{sides:13,dark:q.in(.75,1)});bundle(m,q,[X-.5,0,-Z+.45],[.34,.20,.26],{yaw:.3});
  for(let i=0;i<5;i++){const a=i*.9;cord(m,q,[[X-.5+Math.cos(a)*.22,.02+i*.02,.45+Math.sin(a)*.22],[X-.5+Math.cos(a+.9)*.22,.03+i*.02,.45+Math.sin(a+.9)*.22]],.018);}return {body:m};};
// 평상: a low platform to sit on, a mat, a tray, somebody's jacket.
const bench=()=>{const m=new Model(),q=rng(3434);for(let i=0;i<7;i++)beam(m,q,[-1.05,.38,lerp(-.56,.56,i/6)],[1.05,.38,lerp(-.56,.56,i/6)],.17,.04,{...frame,dark:q.in(.8,1.1),kind:i%3?'brown':'grey'});for(const sx of [-1,1]){for(const sz of [-1,1])beam(m,q,[sx*.92,-.05,sz*.48],[sx*.92,.36,sz*.48],.09,.09,{...frame,up:[0,0,1]});beam(m,q,[sx*.92,.30,-.62],[sx*.92,.30,.62],.07,.09,frame);}
  sheet(m,(u,v)=>[-.95+u*1.25,.405,-.45+v*.9],{nu:4,nv:3,name:'A2_straw',flip:true,tint:()=>[.92,.84,.62]});beam(m,q,[-.55,.52,0],[-.08,.52,0],.34,.03,{...frame,dark:.95});for(const x of [-.46,-.17])beam(m,q,[x,.405,0],[x,.505,0],.26,.03,{...frame,up:[1,0,0]});for(let i=0;i<4;i++)jar(m,q,[-.48+i*.11,.535,.07*(i%2?1:-1)],q.in(.05,.11),{sides:9,lid:false,dark:1.2});
  block(m,q,[.72,.44,-.2],[.20,.05,.26],{name:'A2_cloth',bevel:.6,chips:0,rough:.03,n:[2,1,2],faces:24,yaw:.4,tint:()=>[.84,.80,.70]});return {body:m};};
const small={rays:16,reach:.6,ratios:[.42,.14],errors:[.03,.10]};
export default {'jige':{make:jige(null),bake:small},'jige-wood':{make:jige('wood'),bake:small},'jige-sacks':{make:jige('sacks'),bake:small},'jige-jars':{make:jige('jars'),bake:small},'jige-row':{make:jigeRow,bake:small},
  'stall-fish':{make:stall('fish'),bake:small},'stall-cloth':{make:stall('cloth'),bake:small},'stall-brass':{make:stall('brass'),bake:small},'lamp-line':{make:lampRope,bake:small},'lane-steps':{make:lane,bake:small},'overhang':{make:platform,bake:small},'bench':{make:bench,bake:small}};
export function streetlifeRows(yes){const post=(x,z,h=2.1)=>roundHull(x,z,[[.05,-.1],[.05,h]],6),legs=[-1.33,1.33].flatMap(x=>[-.82,.82].map(z=>post(x,z))),s=laneSteps,o=overhang,rows={};
  for(const [id,name] of [['jige','지게'],['jige-wood','나뭇짐 진 지게'],['jige-sacks','볏섬 진 지게'],['jige-jars','독 진 지게']])rows['act3-'+id]=[name,id,[1.0,.8,1.4],'wood',[boxHull(-.28,.28,-.12,id==='jige'?.12:.44,0,id==='jige'?1.1:1.25)],{search:'지게 짐꾼 나무 짐'}];
  rows['act3-jige-row']=['지게 세우는 데','jige-row',[4.5,1.0,1.4],'wood',[boxHull(-2.1,2.1,-.46,.10,0,1.15)],{search:'지게 짐꾼 쉼터'}];
  for(const [id,name] of [['fish','어물 좌판'],['cloth','피륙 좌판'],['brass','그릇 좌판']])rows['act3-stall-'+id]=[name,'stall-'+id,[3.1,1.8,2.4],'wood',[boxHull(-1.25,1.25,-.52,.52,.10,.74),...legs],{lit:true,search:'좌판 노점 장터 시장 차양'}];
  rows['act3-lamp-line']=['골목 등줄','lamp-line',[lampLine.long,.3,1.2],'wood',null,{girth:.05,lit:true,search:'등 등줄 등롱 골목 밤'}];
  rows['act3-lane-steps']=['골목 돌계단','lane-steps',[s.run,s.half*2+.5,s.rise],'stone',range(s.n,i=>{const x=s.run/2-i*s.run/s.n,y=(i+1)*s.rise/s.n;return boxHull(x-s.run/s.n,x+.01,-s.half,s.half,y-.6,y);}),{...yes,search:'계단 돌계단 골목 막돌'}];
  rows['act3-overhang']=['물가 덧마루','overhang',[o.x*2,o.z*2,.9],'wood',[boxHull(-o.x,o.x,-o.z,o.z,-.24,0),boxHull(-o.x,o.x*.42,o.z-.12,o.z-.04,.02,.86),...[-1,1].flatMap(e=>[o.z-.13,-o.z+.35].map(z=>roundHull(e*(o.x-.15),z,[[.1,-o.down],[.09,-.25]],6)))],{...yes,search:'마루 덧마루 물가 기둥 벼랑'}];
  rows['act3-bench']=['평상','bench',[2.1,1.2,.5],'wood',[boxHull(-1.05,1.05,-.6,.6,0,.40)],{...yes,search:'평상 쉼터'}];return rows;}
void clampHull;
