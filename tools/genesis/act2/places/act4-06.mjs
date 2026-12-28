// 36장 쇠가 없는 마을 · the smith's place after the iron was taken out of it, and the rock where the names were pecked with a stone,
// there being no chisel left. Rows: catalog.mjs `act4-smithy-bare`, `act4-name-rock`.
import {add,beam,block,boulder,clayPanel,cord,dryWall,fbm,jar,lerp,Model,noise,pole,range,rng,sheet,smooth} from './lib.mjs';

const V=(x,y,z)=>[x,y,z];
// A flat mark lying just off a face: four corners by place(u,v).
const mark=(m,place,corners,c)=>{const ids=corners.map(([u,v])=>m.vertex('A2_stone',place(u,v),place.normal(u,v),[u*.6,v*.6],c));m.face('A2_stone',ids[0],ids[1],ids[2]);m.face('A2_stone',ids[0],ids[2],ids[3]);};
const stroke=(m,place,[a,b],[c,d],w,tint)=>{const l=Math.hypot(c-a,d-b)||1,x=-(d-b)/l*w,y=(c-a)/l*w,p=[[a-x,b-y],[c-x,d-y],[c+x,d+y],[a+x,b+y]];mark(m,place,p[0][0]*p[1][1]-p[1][0]*p[0][1]+p[1][0]*p[2][1]-p[2][0]*p[1][1]+p[2][0]*p[3][1]-p[3][0]*p[2][1]+p[3][0]*p[0][1]-p[0][0]*p[3][1]>0?p:p.reverse(),tint);};

// The back wall keeps the soot, and in the soot, pale, the shape of every tool that hung there. The peg holes are empty.
const smithy=()=>{const m=new Model(),q=rng(4606);
  dryWall(m,q,V(-2.7,-.4,-1.5),V(2.7,-.4,-1.5),{height:1.35,thick:.5,size:[.34,.80],moss:.25,dark:.78,faces:16});
  const wall=(u,v)=>V(u,v,-1.42+.018*noise(u*3,v*3,2));wall.normal=()=>[0,0,1];const near=(u,v)=>V(u,v,-1.385);near.normal=wall.normal;
  sheet(m,(u,v)=>wall(lerp(-2.7,2.7,u),lerp(2.36,.86,v)),{nu:18,nv:7,name:'A2_stone',scale:[3,1],tint:(u,v)=>{const g=.20+.10*fbm(u*7,v*4,1,3)+.16*Math.abs(u-.36)**1.3;return [g*1.05,g*.98,g*.92];},flip:true});
  sheet(m,(u,v)=>V(lerp(-2.7,2.7,u),lerp(2.36,.86,v),-1.56),{nu:10,nv:4,name:'A2_stone',scale:[3,1],tint:()=>[.5,.47,.42]});
  const pale=[.95,.90,.80],hole=[.03,.03,.03],s=(a,b,w=.035)=>stroke(m,near,a,b,w,pale);
  // tongs, hammer, sickle, hoe, a pot lid, a knife
  s([-.30,1.95],[-.44,1.30]);s([-.30,1.95],[-.16,1.30]);s([-.36,2.08],[-.30,1.95],.03);s([-.24,2.08],[-.30,1.95],.03);
  s([.28,2.0],[.28,1.36],.028);s([.12,2.03],[.44,2.03],.075);
  for(let i=0;i<6;i++){const a=i/6*2.3+.2,b=(i+1)/6*2.3+.2;s([.98+Math.cos(a)*.24,1.80+Math.sin(a)*.24],[.98+Math.cos(b)*.24,1.80+Math.sin(b)*.24],.035-.003*i);}s([1.215,1.85],[1.23,1.36],.028);
  s([1.62,1.96],[1.62,1.34],.026);s([1.48,1.94],[1.70,2.04],.06);
  mark(m,near,range(4,i=>[2.16+[-.21,.21,.21,-.21][i],1.72+[-.21,-.21,.21,.21][i]]),pale);s([2.16,1.42],[2.16,1.18],.03);
  const holes=(u,v)=>V(u,v,-1.375);holes.normal=wall.normal;for(const u of [-.30,.28,.98,1.62,2.16])mark(m,holes,[[u-.03,2.14],[u+.03,2.14],[u+.03,2.20],[u-.03,2.20]],hole);
  // Posts, and what is left of the roof: thatch over the back third, bare rafters in front.
  for(const x of [-2.6,2.6]){pole(m,q,[V(x,-.2,-1.45),V(x,2.55,-1.45)],.10,.09,{kind:'grey',dark:.7,sides:7,step:.9});}pole(m,q,[V(-2.6,-.2,1.35),V(-2.55,2.1,1.3)],.10,.08,{kind:'grey',dark:.7,sides:7,step:.9});pole(m,q,[V(2.62,-.2,1.35),V(2.5,.95,1.42)],.10,.07,{kind:'grey',dark:.6});
  beam(m,q,V(-2.9,2.62,-1.45),V(2.9,2.60,-1.45),.15,.15,{kind:'grey',dark:.65});pole(m,q,[V(-2.55,2.12,1.3),V(.4,1.35,1.42),V(1.9,.12,1.7)],.085,.07,{kind:'grey',dark:.6});
  for(const [x,z,y] of [[-2.2,1.35,2.08],[-1.35,.95,2.0],[-.4,.1,2.3],[.7,-.3,2.42],[1.7,-.5,2.46]])pole(m,q,[V(x,2.74,-1.75),V(x+q.in(-.05,.05),y,z)],.05,.04,{kind:'grey',sides:5,step:1.4,dark:.6});
  for(let r=0;r<2;r++)for(let i=0;i<16;i++){const x=-2.85+i*.38,z0=-1.95+r*.42,z1=z0+q.in(.62,.86)*(i>11?.7:1);pole(m,q,[V(x,2.76+r*.07-(z0+1.7)*.12,z0),V(x+q.in(-.04,.04),2.70+r*.07-(z1+1.7)*.20,z1)],.225,.16,{name:'A2_straw',warm:.84,sides:5,step:2,dark:q.in(.55,.88),knots:.1,moss:.2});}
  // The hearth of clay, cold, its mouth broken wider to get at the grate.
  block(m,q,V(-1.75,.34,-.72),[.72,.42,.52],{chips:7,rough:.06,moss:.05,dark:.62,warm:.05,faces:90});block(m,q,V(-1.78,.98,-.86),[.50,.36,.36],{chips:7,rough:.07,moss:.05,dark:.50,warm:.05,faces:80});block(m,q,V(-1.72,.36,-.21),[.27,.19,.06],{moss:0,dark:.05,chips:0,n:[1,1,1]});
  for(const [x,z,r] of [[-1.15,.05,.16],[-2.2,.02,.12],[-1.5,.22,.10]])block(m,q,V(x,r*.6,z),[r*1.3,r*.7,r],{yaw:q()*5,chips:5,moss:0,dark:.45,faces:30});
  // The bellows box without its rod; the slack tub, dry and split.
  beam(m,q,V(-2.55,.36,.42),V(-1.05,.36,.62),.46,.50,{kind:'grey',dark:.55,step:.9});block(m,q,V(-1.02,.38,.625),[.02,.06,.06],{moss:0,dark:.05,chips:0,n:[1,1,1]});
  // The stump, the stone on it, and the square hole where the anvil sat.
  pole(m,q,[V(.45,-.2,.35),V(.45,.52,.35)],.40,.37,{sides:13,knots:.1,dark:.7});block(m,q,V(.45,.60,.35),[.36,.11,.30],{yaw:.12,chips:5,bevel:.2,moss:0,dark:.98,faces:60});block(m,q,V(.45,.712,.35),[.105,.006,.105],{yaw:.12,moss:0,dark:.02,chips:0,rough:0,n:[1,1,1]});
  for(let i=0;i<9;i++){const a=i*2.4,r=q.in(.6,1.15);block(m,q,V(.45+Math.cos(a)*r,.02,.35+Math.sin(a)*r),[q.in(.05,.11),.025,q.in(.04,.08)],{yaw:a,moss:0,dark:.16,chips:3,n:[1,1,1]});}
  jar(m,q,V(1.95,0,-.85),.62,{lid:false,dark:.8,sides:12});cord(m,q,[V(2.16,2.17,-1.36),V(2.20,1.9,-1.30),V(2.12,1.66,-1.31)],.013,{dark:.7,step:.3});
  return {body:m};};

// Granite leaning back out of the hill. The names go down it in columns, by many hands, and the last column stops half way.
const nameRock=()=>{const m=new Model(),q=rng(4636),W=2.75,H=3.3,lean=.52;
  const rim=(u,v)=>1-.10*smooth(Math.abs(u)/W,.55,1)-.0*v,at=(u,v)=>{const k=v/H;return V(u*lerp(1.04,.86,k)*rim(u,v),v*(1-.10*(u/W)**2)-.15,1.0-v*lean-.30*(u/W)**4-.42*smooth(k,.82,1.02)+.10*(fbm(u*.7+3,v*.7,2,3)-.5)+.05*(fbm(u*2.4,v*2.4,5,2)-.5));};
  const normal=()=>{const l=Math.hypot(1,lean);return [0,lean/l,1/l];};
  sheet(m,(s,t)=>at(lerp(-W,W,s),lerp(H,-.5,t)),{nu:26,nv:18,name:'A2_stone',scale:[3.2,2.2],tint:(s,t)=>{const g=.50+.34*fbm(s*6,t*4,2,3)-.22*smooth(fbm(s*2.2+4,t*7,8,2),.55,.7),mo=smooth(t+.25*fbm(s*5,t*5,4,2),.86,1.05);return [g*lerp(1,.62,mo),g*lerp(.985,.72,mo),g*lerp(.95,.42,mo)];},flip:true});
  boulder(m,4641,V(-.1,1.0,-1.35),[2.7,2.0,1.15],{yaw:0,pitch:-.34,moss:.45,dark:.86,level:2,flat:.3});boulder(m,4642,V(-2.75,.35,-.1),[1.0,.95,1.0],{moss:.5,dark:.8});boulder(m,4643,V(2.85,.25,.15),[.95,.75,.85],{moss:.5,dark:.82});boulder(m,4644,V(1.9,-.05,1.35),[.55,.34,.42],{moss:.4,dark:.75});
  const face=(u,v)=>{const p=at(u,v);return add(p,normal(),.022);};face.normal=normal;
  for(let c=0;c<7;c++){const u0=1.92-c*.62,rows=c===6?2:q()<.4?4:5,hand=q.in(.8,1.12),tone=.9+.25*q();
    for(let r=0;r<rows;r++)for(let g=0;g<3;g++){const s=.115*hand,u=u0+q.in(-.03,.03)+r*.008,v=2.72-r*.54-g*.165-c%2*.06,t=[1.7*tone,1.66*tone,1.5*tone],w=.015*hand;if(c===6&&r===1&&g===1)break;
      // Three or four pecked lines each; nobody is meant to read them from here, only to see that they are names.
      const pick=(q()*5)|0,L=(a,b,d,e)=>stroke(m,face,[u+a*s,v+b*s*.8],[u+d*s,v+e*s*.8],w,t);
      if(pick===0){L(-.6,.7,.6,.7);L(0,.7,0,-.8);L(-.6,-.1,.6,-.1);}else if(pick===1){L(-.6,.8,-.6,-.2);L(-.6,-.2,.2,-.2);L(.6,.9,.6,-.9);}else if(pick===2){L(-.5,.7,.5,.7);L(.5,.7,.5,.1);L(-.5,-.2,.6,-.2);L(0,-.2,0,-.9);}else if(pick===3){L(-.5,.6,.4,.6);L(.4,.6,-.5,-.6);L(.7,.9,.7,-.9);L(.7,0,1,0);}else{L(-.5,.8,.5,.8);L(-.5,.8,-.5,.1);L(.5,.8,.5,.1);L(-.5,.1,.5,.1);L(-.8,-.5,.8,-.5);}
    }}
  // The stone it was done with, on the ledge below, and an offering bowl of wood.
  boulder(m,4650,V(-.95,.03,1.30),[.11,.08,.09],{level:1,moss:0,dark:1});
  return {body:m};};
const stones={rays:20,reach:1,ratios:[.34,.08],errors:[.05,.15]};
export default {'smithy-bare':{make:smithy,bake:stones},'name-rock':{make:nameRock,bake:stones}};
