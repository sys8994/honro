// 3막 · 담장과 먼 집들. Yard walls in the states a town keeps them, and whole
// blocks of roofs for where nobody goes: courts, trees, chimneys, a few lamps.
import {add,block,boulder,clamp,curve,dryWall,fbm,jar,lerp,mix,Model,mul,noise,pole,range,rng,smooth,sub,sweep,TAU,unit} from './lib.mjs';
import {bed,cordOn,fired,gableFace,growth,laying,layRoof,layStraw,quad,shapeOf,shifted,straw} from './roofs.mjs';

// ------------------------------------------------------------------- 담장
// L metres of wall on a stone foot. `gap` [t,width]: a stretch that fell, on both sides whole again.
// earth 'tile' (courses of broken tile between), 'plain' (rammed, layer on layer). cap 'tile' | 'straw'.
export const wallRun=(seed,{h=1.72,L=3,foot=.70,earth='tile',cap='tile',lay=laying.tight,age={},gap=null,tint=[.92,.87,.77],gone=[]}={})=>()=>{const body=new Model(),roof=new Model(),far=[new Model(),new Model()],q=rng(seed);
  // How much of its height is left at x.
  const left=x=>gap?lerp(1,.24+.12*noise(x*3,seed,1),smooth(gap[1]/2-Math.abs(x-gap[0]),-.12,.34)):1,top=x=>h*left(x)+(left(x)<.98?.10*(noise(x*5,seed,2)-.5):0),half=earth==='tile'?.215:.235;
  for(const s of [1,-1])dryWall(body,q,s>0?[-L/2,0,.24]:[L/2,0,-.24],s>0?[L/2,0,.24]:[-L/2,0,-.24],{height:foot+.08,thick:.30,size:[.20,.50],moss:.2,dark:1.02,warm:.05,blind:true,faces:18,clay:[.50,.47,.41],...(gap?{top:t=>Math.min(foot+.08,top(lerp(-L/2,L/2,s>0?t:1-t)))}:{})});
  // Rubble behind the faced stones; from afar it is the whole foot.
  for(const s of [1,-1])for(let i=0,k=Math.ceil(L/3);i<k;i++){const a=-L/2+i*L/k,b=a+L/k,top=Math.min(foot,gap?h*.24:foot);quad(body,'A2_stone',[[a,-.05,s*.27],[b,-.05,s*.27],[b,top,s*.27],[a,top,s*.27]],[0,.1,s],[[a*.4,0],[b*.4,0],[b*.4,.28],[a*.4,.28]],[.52,.51,.48]);}
  const nx=Math.round(L*(gap?4:2.4)),ny=5,P=(i,j,s)=>{const x=lerp(-L/2,L/2,i/nx),y=lerp(foot-.02,Math.max(foot,top(x)),j/ny),wear=earth==='plain'?.05*smooth(noise(x*1.3+seed,y*2.2,s),.45,.8)*Math.sin(Math.PI*j/ny)+.030*(1-j/ny)*0:0;return [x,y,s*(half*lerp(1.03,earth==='plain'?.86:1,j/ny)-wear+.02*(fbm(x*2,y*2,seed,2)-.5))];};
  for(const s of [1,-1])for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const c=[P(i,j,s),P(i+1,j,s),P(i+1,j+1,s),P(i,j+1,s)];if(c[2][1]-c[1][1]+c[3][1]-c[0][1]<.02)continue;
    quad(body,'A2_clay',c,[0,.08,s],c.map(p=>[p[0]*.42+seed,p[1]*.42]),c.map(p=>{const v=(.80+.30*fbm(p[0]*1.7+seed,p[1]*2,s,3))*(earth==='plain'?1-.20*smooth(Math.abs(((p[1]*3.4)%1)-.5),.30,.5):1)*lerp(.72,1,smooth(p[1],foot,foot+.35)),wet=smooth(noise(p[0]*2.2+seed,1,s),.55,.8)*smooth(p[1],foot+.3,h)*.35;return mix(tint.map(t=>t*v),[.36,.36,.30],wet);}));}
  if(gap)for(let i=0;i<nx;i++){const a=P(i,ny,1),b=P(i+1,ny,1),c=P(i+1,ny,-1),d=P(i,ny,-1);if(left((a[0]+b[0])/2)<.99)quad(body,'A2_clay',[a,b,c,d],[0,1,0],[[a[0]*.4,0],[b[0]*.4,0],[b[0]*.4,.2],[a[0]*.4,.2]],mul(tint,.62+.2*noise(a[0]*6,1,1)));}
  if(earth==='tile')for(const s of [1,-1])for(const y of [.98,1.24,1.50,1.78,2.06])if(y<h-.1)for(let i=0,k=Math.round(L*2.4);i<k;i++){const x=-L/2+(i+.5)*L/k;if(q()<.88&&y<top(x)-.10)quad(body,'A2_tile',[[x-L/k*.44,y-.018,s*.232],[x+L/k*.44,y-.018,s*.232],[x+L/k*.44,y+.018,s*.232],[x-L/k*.44,y+.018,s*.232]],[0,.3,s],[[0,0],[.1,0],[.1,.03],[0,.03]].map(v=>[v[0]+i*.13,v[1]+y]),mul([.46,.52,.58],q.in(.7,1.1)));}
  // Its little roof, in one run or two.
  const runs=gap?[[-L/2,gap[0]-gap[1]/2-.02],[gap[0]+gap[1]/2+.02,L/2]].filter(([a,b])=>b-a>.3):[[-L/2,L/2]];
  for(const [n,[a,b]] of runs.entries())[roof,...far].forEach((m,d)=>shifted({roof:m,frame:d?new Model():body,ends:null},[(a+b)/2,0,0],0,t=>{const W=(b-a)/2;
    if(cap==='straw'){const k=Math.round(W*2/(d>1?1.2:d?.6:.34))+1,y=x=>h+.02+.05*(noise(x*1.1+seed,2,n)-.5);sweep(t.roof,'A2_thatch',range(k,i=>{const x=lerp(-W-.01,W+.01,i/(k-1));return [x,y(x+(a+b)/2),0];}),{up:[0,1,0],ring:d?[[1,-.22],[.55,.62],[0,1],[-.55,.62],[-1,-.22],[0,-.1]]:[[.92,-.42],[1,-.10],[.72,.42],[.34,.86],[0,1],[-.34,.86],[-.72,.42],[-1,-.10],[-.92,-.42],[0,-.12]],soft:true,size:()=>[.56,.36],jitter:d?null:(tt,j)=>1+.10*(noise(tt*W*7+seed,j*1.7,n)-.5),uv:(u,l)=>[l*.5+seed*.1,u*1.5],tint:(tt,j,p)=>{const g=.72+.4*noise((p[0]+a)*2+seed,j*.8,3),base=mix(straw.grey,straw.dry,age.fresh??.3);return mul(mix(base,[.32,.37,.17],(age.moss??0)*smooth(noise(p[0]*1.3+seed,j*.5,5),.45,.72)),g*(j===0||j>7?.5:1));},caps:{name:'A2_thatch',cell:[.5,.5,.2,.1],tint:mul(straw.rot,.9)}});
      if(!d)for(let i=0;i<Math.round(W*2/.75);i++){const x=-W+.35+i*.75,Y=y(x+(a+b)/2);cordOn(t.roof,range(7,z=>{const A=lerp(-.25,Math.PI+.25,z/6);return [x+.04*Math.sin(z*2),Y+Math.sin(A)*.352,Math.cos(A)*.575];}),.017,[.42,.41,.36]);}return null;}
    const s=shapeOf({W,D:.54,eave:h+.02,top:h+.36,lift:0,sag:0,settle:0,seed:seed%61+n});layRoof(t,q,s,{lay,seed:seed%61+n,detail:d,rafters:false,ridge:{layers:2,w:.10,h:.05,curve:0,end:gap?'none':'none',gone:age.crown},verge:'none',age:{...age,slips:gone.map(([f,u,v])=>({face:f,u:[u-(a+b)/2,v-(a+b)/2],s:[-.3,.9]}))}});if(!d&&age.grass)for(const g of age.grass)if(g>a&&g<b)growth(t.roof,s.face('front'),q,{u:g-(a+b)/2,s:.15,n:9,r:.35});return s;}));
  if(gap){const [c,w]=gap;for(let i=0;i<20*w;i++){const x=c+q.in(-.62,.62)*w,z=q.sign()*q.in(.1,1.0)**1.0*q.in(.4,1.05),near=1-Math.abs(z)/1.1;boulder(body,Math.round(q()*900),[x,.02+.22*near*q(),z],[q.in(.09,.20),q.in(.06,.13),q.in(.08,.17)],{level:1,moss:.15,dark:q.in(.8,1.1)});}
    for(let i=0;i<7*w;i++){const z=q.in(-.55,.55);block(body,q,[c+q.in(-.5,.5)*w,.10+.12*(1-Math.abs(z)),z],[q.in(.2,.4),q.in(.10,.20),q.in(.16,.3)],{name:'A2_clay',yaw:q()*6,bevel:.6,chips:4,rough:.08,n:[2,1,1],faces:18,tint:p=>mul(tint,.5+.3*noise(p[0]*5,p[1]*5,p[2]*5))});}
    if(cap==='tile')for(let i=0;i<13*w;i++)block(body,q,[c+q.in(-.7,.7)*w,.05+.05*q(),q.sign()*q.in(.3,1.15)],[.12,.020,.15],{name:'A2_tile',yaw:q()*6,pitch:q.in(-.4,.4),bevel:.2,rough:0,chips:0,n:[1,1,1],faces:12,tint:()=>mul(age.base??fired.ash,q.in(.6,.95))});}
  return {body,roof:{model:roof,far}};};

const neat={base:mix(fired.slate,fired.ash,.3),spread:.12,moss:.2,runs:.2},worn={base:mix(fired.ash,fired.umber,.35),spread:.2,odd:.18,kiln:[fired.brown,fired.slate],lichen:.6,moss:.9,crown:t=>t>.55&&t<.72},wlay={...laying.tight,gap:.30,course:.29,cap:'lime'},plan={...laying.pan,gap:.33,course:.29};
export const walls={
  'yard-wall':{h:1.72,lay:wlay,age:neat},
  'yard-wall-b':{h:1.62,lay:plan,earth:'plain',age:{...worn,grass:[-.9,.7],crown:null},tint:[.92,.86,.75]},
  'yard-wall-worn':{h:1.72,lay:{...wlay,loose:.02,wobble:.3},age:{...worn,grass:[-.4,1.2]},gone:[['front',-1.0,.5],['back',-.6,1.1]]},
  'yard-wall-fallen':{h:1.72,lay:{...wlay,loose:.03,wobble:.3},age:{...worn,crown:null,grass:[-1.3]},gap:[.35,1.25]},
  'mud-wall':{h:1.55,foot:.46,earth:'plain',cap:'straw',age:{fresh:.45,moss:.2},tint:[1,.90,.74]},
  'mud-wall-fallen':{h:1.55,foot:.46,earth:'plain',cap:'straw',age:{fresh:0,moss:.8},tint:[.90,.82,.69],gap:[-.25,1.35]},
  'long-wall':{h:2.3,L:9,lay:wlay,age:neat},
  'long-wall-worn':{h:2.3,L:9,lay:{...wlay,loose:.016,wobble:.25},age:{...worn,patches:[{face:'front',u:[1.2,3.4],s:[-1,2],tint:fired.ink},{face:'back',u:[1.0,3.2],s:[-1,2],tint:fired.ink}],grass:[-3.6,-1.2,.4,4.1],crown:t=>t>.17&&t<.40},gone:[['front',-3.1,-1.1],['front',3.4,4.2],['back',-2.2,.4]]},
  'long-wall-mud':{h:2.0,L:9,foot:.52,earth:'plain',cap:'straw',age:{fresh:.3,moss:.45},tint:[.98,.88,.72]},
  'long-wall-fallen':{h:2.3,L:9,lay:{...wlay,loose:.022,wobble:.3},age:{...worn,crown:null,grass:[-3.2,3.6]},gone:[['front',-1.7,-.9],['back',2.4,3.4]],gap:[.6,2.3]},
};

// ----------------------------------------------------------------- 먼 집들
// Everything here is laid with the large pieces of the far tiers.
const block_=(seed,plan)=>()=>{const body=new Model(),roof=new Model(),win=new Model(),q=rng(seed);
  const place=(x,z,turn)=>{const c=Math.cos(turn),s=Math.sin(turn);return {p:([a,y,b])=>[x+c*a+s*b,y,z+c*b-s*a],d:([a,y,b])=>[c*a+s*b,y,c*b-s*a]};};
  const wood=[.36,.27,.20],Q=(m,name,g,pts,n,tint,k=.4)=>quad(m,name,pts.map(g.p),g.d(n),pts.map(p=>name==='A2_wood'?[.42+.25*Math.abs((p[0]+p[2])%1),p[1]*.5]:[(p[0]+p[2])*k,p[1]*k]),tint);
  /** W,D half sizes of the walls, H to the plate. */
  const house=({x,z,W=3.6,D=1.55,H=2.5,R=1.35,o=.75,turn=0,skin='tile',lay={},age={},ridge={},hip=0,all=false,lit=null,wall=[.80,.74,.63],smoke=null,net='lines',fresh=0})=>{const g=place(x,z,turn),sd=Math.round(q()*90),low=-1.4,plate=H+.12;
    for(const s of [1,-1]){Q(body,'A2_clay',g,[[-W,low,s*D],[W,low,s*D],[W,plate,s*D],[-W,plate,s*D]],[0,0,s],[0,0,1,1].map(k=>mul(wall,k?.62:.92)));Q(body,'A2_clay',g,[[s*W,low,-D],[s*W,low,D],[s*W,plate,D],[s*W,plate,-D]],[s,0,0],[0,0,1,1].map(k=>mul(wall,k?.60:.88)));
      // Under the eaves it is dark.
      Q(body,'A2_wood',g,[[-W-o,H-.10,s*D*.8],[W+o,H-.10,s*D*.8],[W+o,H-.10,s*(D+o-.03)],[-W-o,H-.10,s*(D+o-.03)]],[0,-1,0],[.20,.15,.12]);}
    const n=Math.max(2,Math.round(W*2/2.1)),doorAt=q()*n|0,lamp=lit??q()<.5;
    for(let i=0;i<=n;i++){const X=lerp(-W+.08,W-.08,i/n);Q(body,'A2_wood',g,[[X-.08,low,D+.03],[X+.08,low,D+.03],[X+.08,H,D+.03],[X-.08,H,D+.03]],[0,0,1],wood);if(i<n){const c=X+(W*2-.16)/n/2;if(i===doorAt)Q(body,'A2_wood',g,[[c-.5,.12,D+.025],[c+.5,.12,D+.025],[c+.5,H-.35,D+.025],[c-.5,H-.35,D+.025]],[0,0,1],[.30,.22,.17]);
      else if(lamp&&(i+doorAt)%2)for(const [a,b] of [[-.36,-.02],[.02,.36]])Q(win,'A2_paper',g,[[c+a,.95,D+.03],[c+b,.95,D+.03],[c+b,H-.55,D+.03],[c+a,H-.55,D+.03]],[0,0,1],[.75,.75,.75],1);else Q(body,'A2_wood',g,[[c-.42,.9,D+.025],[c+.42,.9,D+.025],[c+.42,H-.5,D+.025],[c-.42,H-.5,D+.025]],[0,0,1],[.16,.13,.11]);}}
    Q(body,'A2_wood',g,[[-W,H-.30,D+.035],[W,H-.30,D+.035],[W,H-.12,D+.035],[-W,H-.12,D+.035]],[0,0,1],wood);
    shifted({roof,frame:new Model(),ends:null},[x,0,z],turn,t=>{
      if(skin==='straw'){layStraw(t,q,{W:W+o,D:D+o,eave:H+.12,top:H+R+.15,half:W*.62,corner:.8,thick:.30,sag:.08},{base:mix(straw.grey,straw.rot,q()*.4),moss:q()*.7,ruts:.7,net,fresh},sd,2);return null;}
      const s=shapeOf({W:W+o,D:D+o,eave:H,top:H+R,hip,all,lift:hip?.26:.06,sag:.08,settle:.05,seed:sd});layRoof(t,q,s,{skin,lay:{...laying.house,gap:.44,r:.080,...lay},age:{spread:.18,odd:.10,kiln:[fired.umber,fired.ash,fired.brown],...age},ridge:{layers:4,w:.14,end:'none',...ridge},verge:hip?'ridge':'none',seed:sd,detail:2});
      if(!hip)for(const e of [-1,1])gableFace(t.roof,s,e*W,e,H-.05,{reach:D/(D+o),tint:mul(wall,.75)});return s;});
    if(smoke){const c=g.p([smoke[0],0,smoke[1]]),y=H+R+.35;for(const [y0,y1,r] of [[-1.2,y,.24],[y+.10,y+.18,.33]])for(let k=0;k<4;k++){const a=k*Math.PI/2+.78+turn,b=a+Math.PI/2,A=[c[0]+Math.cos(a)*r*1.4,0,c[2]+Math.sin(a)*r*1.4],B=[c[0]+Math.cos(b)*r*1.4,0,c[2]+Math.sin(b)*r*1.4];quad(body,'A2_clay',[[A[0],y0,A[2]],[B[0],y0,B[2]],[B[0],y1,B[2]],[A[0],y1,A[2]]],[Math.cos(a+.78),0,Math.sin(a+.78)],[[0,0],[.3,0],[.3,1],[0,1]],[[.6,.5,.4],[.6,.5,.4],[.26,.22,.2],[.26,.22,.2]]);if(k===0)quad(body,'A2_clay',range(4,j=>[c[0]+Math.cos(a+j*Math.PI/2)*r*1.4,y1,c[2]+Math.sin(a+j*Math.PI/2)*r*1.4]),[0,1,0],[[0,0],[.1,0],[.1,.1],[0,.1]],[.16,.15,.14]);}}};
  /** Yard wall from a to b under a cap of tile or straw. */
  const fence=(a,b,h=1.7,cap='tile')=>{const A=[a[0],0,a[1]],B=[b[0],0,b[1]],d=unit(sub(B,A)),n=[-d[2],0,d[0]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.round(L/3)),t=cap==='tile'?mix(fired.slate,fired.ash,q()):mix(straw.grey,straw.rot,q()*.5),name=cap==='tile'?'A2_tile':'A2_thatch';
    for(let i=0;i<k;i++){const P=(e,o,y)=>add(add(A,d,L*e),add(mul(n,o),[0,y,0])),e0=i/k,e1=(i+1)/k,v=q.in(.8,1.05);for(const s of [1,-1]){quad(body,'A2_clay',[P(e0,s*.2,-1.2),P(e1,s*.2,-1.2),P(e1,s*.2,h),P(e0,s*.2,h)],mul(n,s),[[e0*L*.4,0],[e1*L*.4,0],[e1*L*.4,1],[e0*L*.4,1]],mul([.74,.68,.57],v));quad(roof,name,[P(e0,s*.48,h-.02),P(e1,s*.48,h-.02),P(e1,0,h+.34),P(e0,0,h+.34)],unit(add(mul(n,s),[0,1.3,0])),[[e0*L*.5,0],[e1*L*.5,0],[e1*L*.5,.3],[e0*L*.5,.3]],mul(t,v));}
      if(cap==='tile')sweep(roof,'A2_tile',[P(e0,0,h+.34),P(e1,0,h+.34)],{up:[0,1,0],ring:[[1,-.4],[0,1],[-1,-.4]],soft:true,size:()=>[.10,.09],uv:(u,l)=>[u*.2,l*.3],tint:()=>mul(t,v*1.1)});}};
  /** A tree of the yard. Its leaves are down. */
  const tree=(x,z,h=5)=>{const grow=(p,d,l,r,k)=>{const e=add(add(p,d,l),[0,l*.1,0]),m=add(mix(p,e,.5),[q.in(-.1,.1)*l,0,q.in(-.1,.1)*l]);sweep(body,'A2_bark',[p,m,e],{ring:range(k>1?5:3,i=>[Math.cos(i*TAU/(k>1?5:3)),Math.sin(i*TAU/(k>1?5:3))]),size:t=>lerp(r,r*.62,t),uv:(u,s)=>[u,s*.6],tint:()=>[.55,.50,.46]});if(!k)return;const n=k>2?3:2+(q()<.4?1:0),a0=q()*TAU;for(let i=0;i<n;i++){const a=a0+i*TAU/n+q.in(-.4,.4),s=q.in(.55,.95);grow(e,unit([d[0]*.6+Math.cos(a)*s,.62,d[2]*.6+Math.sin(a)*s]),l*q.in(.62,.78),r*.6,k-1);}};
    grow([x,-1,z],unit([q.in(-.1,.1),1,q.in(-.1,.1)]),h*.42+.6,h*.036,3);};
  const pots=(x,z,n=5)=>{for(let i=0;i<n;i++)jar(body,q,[x+(i%3)*.62+q.in(-.05,.05),-.05,z+(i/3|0)*.6],q.in(.45,.8),{sides:8,lid:true,dark:.8});};
  plan({house,fence,tree,pots,q});return {body,roof,...(win.parts.size?{window:win}:{})};};
const E=Math.PI/2;
// 가 · merchants: tile, bent wings, one new black roof among the grey.
const quarterA=({house,fence,tree,pots})=>{
  house({x:-9.6,z:-8.4,W:4.0,D:1.7,hip:1.25,R:1.55,age:{base:fired.ink,odd:.02}});house({x:-13.0,z:-4.0,W:1.7,D:1.2,H:2.2,R:1.0,turn:E,age:{base:fired.ash,lichen:.5}});
  house({x:.6,z:-9.2,W:3.6,D:1.5,H:2.4,R:1.2,age:{base:fired.umber,moss:.4},lay:laying.pan,smoke:[2.4,-2.0]});house({x:3.0,z:-4.6,W:1.9,D:1.2,H:2.2,R:1.0,turn:E,skin:'straw'});
  house({x:10.6,z:-8.0,W:3.4,D:1.75,H:3.1,R:1.5,age:{base:mix(fired.slate,fired.ash,.5),lichen:.4},hip:0,ridge:{layers:6}});
  house({x:-10.4,z:2.0,W:3.4,D:1.45,H:2.4,R:1.15,age:{base:fired.brown,odd:.3,moss:.3}});house({x:-1.2,z:3.2,W:3.9,D:1.65,H:2.6,R:1.5,hip:1.2,age:{base:fired.slate,moss:.35}});house({x:2.6,z:7.6,W:2.0,D:1.2,H:2.2,R:1.0,turn:E,age:{base:fired.ash}});
  house({x:10.6,z:1.4,W:3.2,D:1.4,H:2.3,R:1.25,skin:'straw',fresh:.5});house({x:-9.4,z:9.4,W:4.3,D:1.4,H:2.3,R:1.1,age:{base:fired.ash,odd:.2,lichen:.6},lay:laying.poor,smoke:[-3.0,-1.9]});house({x:10.2,z:9.0,W:3.9,D:1.6,H:2.6,R:1.35,age:{base:mix(fired.umber,fired.slate,.4),moss:.5}});
  tree(-6.0,-2.4,6.0);tree(6.6,4.8,5.2);pots(-7.2,5.0);for(const [a,b,h,c] of [[[-14.8,-1.6],[-6.2,-1.6]],[[-4.6,-11.6],[-4.6,-1.4]],[[6.0,-11.6],[6.0,-.8],1.7],[[6.6,-1.6],[14.8,-1.6]],[[-5.6,.2],[-5.6,11.6]],[[5.6,.6],[5.6,11.8],1.5,'straw'],[[-14.9,6.0],[-6.4,6.0],1.5,'straw']])fence(a,b,h,c);};
// 나 · where craftsmen live: thatch and tile by turns, sheds, kitchen yards.
const quarterB=({house,fence,tree,pots})=>{
  house({x:-10.4,z:-8.8,W:3.3,D:1.5,H:2.2,R:1.35,skin:'straw'});house({x:-2.0,z:-8.2,W:3.7,D:1.6,H:2.5,R:1.3,age:{base:fired.slate,moss:.3}});house({x:-5.2,z:-4.4,W:1.5,D:1.1,H:2.1,R:.8,turn:E,skin:'plate',lay:laying.boards,age:{moss:.3}});
  house({x:9.0,z:-8.8,W:4.2,D:1.6,H:2.5,R:1.45,hip:1.2,age:{base:fired.ash,lichen:.5},smoke:[-3.2,-2.2]});house({x:12.6,z:-4.0,W:1.8,D:1.2,H:2.2,R:1.05,turn:E,skin:'straw',fresh:.6});
  house({x:-9.4,z:.6,W:4.0,D:1.6,H:2.6,R:1.3,age:{base:mix(fired.brown,fired.umber,.4),odd:.25}});house({x:1.4,z:1.6,W:3.0,D:1.45,H:2.2,R:1.3,skin:'straw'});house({x:10.4,z:2.4,W:3.6,D:1.5,H:2.4,R:1.2,lay:laying.panWide,age:{base:mix(fired.ash,fired.umber,.4),moss:.6}});
  house({x:-10.6,z:8.8,W:3.0,D:1.45,H:2.2,R:1.3,skin:'straw',fresh:.35});house({x:-1.4,z:9.0,W:4.1,D:1.6,H:2.6,R:1.45,all:true,hip:2.6,age:{base:fired.ink}});house({x:9.0,z:9.6,W:2.2,D:1.2,H:2.0,R:.9,skin:'plate',lay:{...laying.slab,size:[.5,.95],row:.6},age:{moss:.4,lichen:.5}});
  tree(4.4,-3.8,5.6);tree(-5.0,5.0,4.6);pots(5.0,5.2,6);for(const [a,b,h,c] of [[[-14.8,-5.4],[-7.0,-5.4],1.5,'straw'],[[3.6,-11.4],[3.6,-5.6]],[[-14.9,4.6],[-6.6,4.6],1.5,'straw'],[[-4.6,-1.6],[-4.6,6.2],1.5,'straw'],[[5.8,-1.0],[14.6,-1.0]],[[5.6,6.4],[14.8,6.4]]])fence(a,b,h,c);};
// 다 · the poor side under the wall: straw, bark, and one roof of tile gone green.
const quarterC=({house,fence,tree,pots})=>{
  for(const [x,z,W,turn,fresh,smoke] of [[-11.6,-9.0,2.8,0,0],[-4.0,-9.6,2.6,.12,.5,[2.0,-1.9]],[3.6,-8.4,3.0,-.08,0],[-8.4,-2.4,2.9,.06,.3],[11.4,-1.6,2.6,E,0],[-12.0,4.2,2.5,E,.6],[1.0,4.4,3.1,0,0,[-2.2,-2.0]],[8.6,9.4,3.0,-.10,.45],[-7.4,10.0,2.9,0,0]])house({x,z,W,D:1.4,H:2.1,R:1.3,turn,skin:'straw',fresh,smoke,wall:[.74,.66,.54]});
  house({x:11.2,z:-8.8,W:3.2,D:1.5,H:2.4,R:1.2,age:{base:mix(fired.ash,fired.umber,.5),moss:1,odd:.2},lay:laying.poor});house({x:.4,z:-2.6,W:2.2,D:1.2,H:2.0,R:.8,skin:'plate',lay:{...laying.bark,size:[.7,1.2],row:.8},age:{moss:.3}});house({x:-4.2,z:4.8,W:1.5,D:1.1,H:1.9,R:.7,skin:'plate',lay:laying.boards,age:{moss:.2},turn:E});house({x:1.6,z:10.4,W:2.2,D:1.2,H:2.0,R:.9,lay:laying.pan,age:{base:fired.brown,odd:.3}});
  tree(6.4,-2.6,6.2);tree(-2.0,.6,4.6);tree(13.0,5.4,5.0);pots(4.4,7.4,4);for(const [a,b] of [[[-14.8,-5.8],[-5.6,-5.8]],[[-.2,-11.6],[-.2,-5.4]],[[7.2,-11.8],[7.2,-5.2]],[[-5.8,1.4],[-14.4,1.4]],[[5.6,1.6],[5.6,7.0]],[[-2.4,7.4],[-14.0,7.4]]])fence(a,b,1.45,'straw');};
// 라 · one great house behind walls: a hall, rows of servants round it, an old tree.
const quarterD=({house,fence,tree,pots})=>{
  house({x:.4,z:-5.6,W:5.6,D:2.3,H:3.2,R:2.0,o:1.0,hip:1.7,age:{base:fired.ink,odd:.02,runs:.6},ridge:{layers:7,w:.18,style:'lime'},lay:{...laying.court,gap:.46,r:.092},wall:[.95,.90,.80],lit:true});
  house({x:-10.8,z:-3.6,W:4.6,D:1.5,H:2.5,R:1.25,turn:E,age:{base:fired.slate,moss:.3}});house({x:11.4,z:-3.8,W:4.6,D:1.5,H:2.5,R:1.25,turn:E,age:{base:mix(fired.slate,fired.ash,.6),lichen:.5}});
  house({x:-6.6,z:5.0,W:5.4,D:1.4,H:2.3,R:1.1,age:{base:mix(fired.umber,fired.ash,.4),odd:.2},lay:laying.poor,smoke:[3.8,-1.9]});house({x:7.6,z:5.2,W:4.4,D:1.4,H:2.3,R:1.1,age:{base:fired.ash,odd:.12,lichen:.4}});house({x:1.05,z:5.1,W:1.5,D:1.4,H:3.2,R:1.0,o:.7,age:{base:fired.ink},ridge:{layers:5},lit:false});
  house({x:-9.6,z:10.0,W:3.0,D:1.35,H:2.1,R:1.25,skin:'straw'});house({x:9.0,z:10.2,W:3.2,D:1.35,H:2.1,R:1.2,skin:'straw',fresh:.5});house({x:-10.4,z:-10.2,W:3.0,D:1.3,H:2.4,R:1.2,all:true,hip:2.0,age:{base:fired.brown,odd:.25}});
  tree(4.4,1.2,7.2);tree(-4.6,.6,5.0);tree(1.4,10.4,5.2);pots(-7.8,-7.2,6);for(const [a,b,h] of [[[-14.8,-11.9],[14.8,-11.9],2.1],[[14.6,-11.8],[14.6,3.6],2.1],[[-14.6,-8.4],[-14.6,3.6],2.1],[[-14.8,7.6],[-2.0,7.6],1.6],[[3.6,7.7],[14.8,7.7],1.6]])fence(a,b,h);};

const far={rays:14,reach:1.1,keep:.45,ratios:[.34,.12],errors:[.03,.06],floors:{roof:.36}},wide={rays:9,reach:1.2,floors:{roof:.42},ratios:[.6,.34],errors:[.004,.012]};
export default {
  ...Object.fromEntries(Object.entries(walls).map(([id,o],i)=>[id,{make:wallRun(2140+i*3,o),bake:far}])),
  ...Object.fromEntries(Object.entries({a:quarterA,b:quarterB,c:quarterC,d:quarterD}).map(([k,plan],i)=>['quarter-'+k,{make:block_(2170+i*7,plan),bake:wide}])),
};
void [bed,clamp,curve];
