// 16장 · two things the carvers left round the great one: the cliff of niches along the pilgrims' ledge, cut row by row
// by whoever came, one of them cut for somebody who never sat down in it; and their stage, up to his shoulder once. Rows: catalog.mjs.
import {add,beam,block,clamp,coil,fbm,lerp,lighten,Model,noise,pole,range,rng,rope,smooth,TAU,dress,stoneTint} from './lib.mjs';
import {figure} from './quiet.mjs';

const V=(x,y,z)=>[x,y,z];
// The hall is grey rock out of the reach of day: the picture's own warmth is taken back.
const grey=tint=>(p,n)=>{const c=tint(p,n);return [c[0]*.70,c[1]*.82,c[2]*1.04];};
// [x, sill, half width, height, depth, who]: 1 finished, .4 begun, 0 nobody.
export const niches={half:3.7,tall:5.6,seat:[2.12,.02,.66,2.05,.92],
  rows:[[-2.92,.62,.40,1.02,.46,1],[-1.92,.50,.46,1.20,.52,1],[-.80,.64,.42,1.06,.48,1],[.28,.55,.40,.98,.44,.5],
    [-2.62,2.08,.34,.86,.40,1],[-1.70,2.16,.38,.94,.44,1],[-.74,2.02,.34,.84,.40,0],[.12,2.14,.36,.92,.42,1],[1.02,2.30,.30,.74,.36,1],
    [-2.16,3.40,.30,.74,.34,1],[-1.30,3.50,.32,.80,.36,1],[-.42,3.38,.28,.70,.32,.5],[.44,3.52,.30,.74,.34,1],[1.40,3.36,.27,.62,.30,0],[2.28,2.98,.26,.62,.28,1],
    [-.86,4.52,.22,.52,.24,1],[.02,4.60,.20,.48,.22,1]]};
function nicheCliff(){
  const m=new Model(),{half:X,tall:H,seat,rows}=niches,nu=150,nv=112,all=[...rows.map(r=>r.slice(0,5)),seat];
  const edge=(x,y)=>Math.min(X+(fbm(y*.5+3,1,2,2)-.5)*1.2-Math.abs(x),H-.35-.5*(x/X)**2+(fbm(x*.55,7,4,2)-.5)*1.4-y);
  const face=(x,y)=>{
    // The rock: beds that lean out a little over one another, and the dressed strip in front of every row.
    const bed=y*1.05+x*.05+fbm(x*.3,y*.3,3,2)*.7,k=Math.floor(bed),t=bed-k;
    let z=.10-.085*y+(noise(k*3.1,1,5)-.5)*.22-.13*smooth(t,.80,1)+(fbm(x*.9,y*.9,1,3)-.5)*.34+(fbm(x*3.4,y*3.4,9,2)-.5)*.07;
    for(const [cx,sill,w,h,d] of all){
      // Pointed at the crown, the way a flame stands.
      const v=(y-sill)/h,half=v<.52?w*(.92+.16*Math.max(0,v)):w*(1.0-.98*clamp((v-.52)/.48)**1.75),wob=(noise(x*4+cx*7,y*4,2)-.5)*.05,ins=Math.min(half-Math.abs(x-cx),(y-sill)*1.4)+wob;
      if(v>-.35&&v<1.12){z=lerp(z,.04-.08*y,smooth(ins,-.24,-.05)*.85);z-=d*smooth(ins,-.015,.075)*(1-.22*clamp((Math.abs(x-cx)/w)**2));}
    }
    const e=edge(x,y);return z-1.9*(1-smooth(e,-.25,.9));
  };
  const pts=[],faces=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const x=lerp(-X-.35,X+.35,i/nu),y=lerp(-.35,H+.1,j/nv);pts.push([x,y,face(x,y)]);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;faces.push([a,b,d],[a,d,c]);}
  // Oil and hands have darkened the sills; water has drawn white down one side.
  const own=stoneTint(rng(1601),{moss:0,dark:.80,warm:-.02}),tint=(p,n)=>{const c=own(p,n);return [c[0]*.94,c[1]*.93,c[2]*.92];};
  dress(m,'A2_stone',lighten({pts,faces},2150,.03),{scale:.55,tint:(p,n)=>{const c=tint(p,n),run=smooth(noise(p[0]*2.2+4,p[1]*.18,1),.60,.80)*smooth(p[1],.6,2.2),soot=all.reduce((s,[x,y,w,h])=>Math.max(s,smooth(Math.hypot((p[0]-x)/w,(p[1]-y-h*1.02)/(h*.30)),1.1,.2)),0);
    return c.map((v,i)=>v*lerp(1,[.42,.38,.34][i],soot*.75)*lerp(1,[1.5,1.44,1.32][i],run*.55));}});
  for(const [i,[x,y,w,h,d,who]] of rows.entries()){if(!who)continue;const z=face(x,y+.12)+d*.40;figure(m,1610+i,[x,y-.01,z],Math.min(h*.80,w*1.62),{done:who,yaw:(noise(i,3,3)-.5)*.2,moss:.02,dark:.74,headless:i===2||i===12,tris:i<4?170:i<9?120:85});}
  // The head of the third lies where it fell.
  const q=rng(1602);block(m,q,V(-.62,.07,.62),[.10,.09,.10],{yaw:.5,roll:.5,bevel:.8,chips:1,n:[2,2,2],moss:0,dark:1.2});
  for(let i=0;i<6;i++)block(m,q,V(q.in(-3,1.2),.02,q.in(.35,.75)),[q.in(.05,.13),q.in(.03,.06),q.in(.05,.10)],{yaw:q()*6,bevel:.4,chips:1,n:[1,1,1],moss:.05,dark:.9});
  return {body:m};
}

// 정 자리 비계: three lifts of round timber against the rock. The top one hangs by its ropes, and nobody has gone up since.
export const stage={xs:[-2.5,-.2,2.2],z:[-.55,1.05],decks:[2.5,4.9,7.3],tall:[[8.5,7.9],[8.9,5.6],[7.6,3.1]]};
function carverStage(){
  const m=new Model(),q=rng(1633),{xs,z:Z,decks,tall}=stage,w={dark:.66,hewn:.07},lean=y=>y*.025;
  xs.forEach((x,i)=>Z.forEach((z,j)=>{const h=tall[i][j];pole(m,q,[V(x,-.1,z),V(x+lean(h*.5)+q.in(-.05,.05),h*.5,z+.02),V(x+lean(h),h,z+q.in(-.06,.06))],.115,.07,{sides:6,step:2,...w});}));
  decks.forEach((y,d)=>{
    for(const z of Z){if(d===2&&z>0)continue;const x1=z>0&&d===1?.35:2.6;pole(m,q,[V(-2.95+lean(y),y-.10,z+.12),V(x1+lean(y),y-.04,z+.12)],.08,.065,{sides:6,step:2,...w});}
    for(const [i,x] of xs.entries()){if(tall[i][1]<y+.1)continue;pole(m,q,[V(x+.12+lean(y),y-.02,-.85),V(x+.12+lean(y),y,1.45)],.065,.055,{sides:5,step:2,...w});for(const z of Z)rope(m,q,coil(V(x+.03+lean(y),y-.18,z),V(x+.03+lean(y),y+.06,z),.12,2,5),.024,{sides:3,step:.3,dark:.55,strands:1});}
    for(let i=0;i<(d===0?5:d===1?4:2);i++){const z=-.6+i*.36,a=-2.9+lean(y)+q.in(-.15,.15),b=(d===0?2.5:d===1?(i>1?.2:2.3):-.3)+q.in(-.4,.2);beam(m,q,V(a,y+.09,z),V(b,y+.11,z+q.in(-.05,.05)),.32,.055,{...w,step:2.4,dark:q.in(.5,.8)});}
  });
  // What was the end of the top deck: two boards down across the second lift, one on the ground.
  beam(m,q,V(.4,7.25,.2),V(1.35,5.05,.7),.32,.055,{...w,step:2});beam(m,q,V(2.6,5.0,.95),V(3.0,1.1,1.55),.30,.055,{...w,step:2});beam(m,q,V(.3,.06,1.9),V(2.9,.10,2.3),.32,.055,{...w,step:2});
  // Braces and the ladder, short of a rung.
  pole(m,q,[V(-2.5,.1,1.2),V(-.15,2.6,1.2)],.06,.05,{sides:5,step:2,...w});pole(m,q,[V(2.25,.2,-.7),V(-.1,4.8,-.7)],.06,.05,{sides:5,step:2,...w});
  for(const [x,y0,y1] of [[-1.6,-.1,2.95],[-1.1,2.5,5.4]])for(const s of [0,.46])pole(m,q,[V(x+s,y0,2.0-(y0>0?.6:0)),V(x+s+.05,y1,1.35-(y0>0?.4:0))],.045,.038,{sides:5,step:3,...w});
  for(const [x,y0,y1] of [[-1.6,-.1,2.95],[-1.1,2.5,5.4]])for(let i=1;i<8;i++){if(i===5&&y0>0)continue;const t=i/8.4,o=y0>0?.6:0,z=lerp(2.0-o,1.35+(o?-.4:0),t);pole(m,q,[V(x-.05+.05*t,lerp(y0,y1,t),z),V(x+.51+.05*t,lerp(y0,y1,t)+.01,z)],.026,.024,{sides:4,step:2,...w});}
  // A basket line over the head beam, still swinging weight at the bottom: a stone on a rope.
  rope(m,q,[V(-2.75,7.45,1.25),V(-2.8,5,1.3),V(-2.78,1.35,1.28)],.022,{sides:3,strands:1,step:1.2,dark:.7});block(m,q,V(-2.78,1.12,1.28),[.17,.22,.15],{yaw:.4,bevel:.3,chips:3,n:[1,1,1],moss:0,dark:.9});
  return {body:m};
}
// 먼저 깎은 부처: the first of them, to the chest in water. Lime has come down over one side of his face; the other still
// has its eye shut. Origin at the floor of the pool; the crown stands out over the court behind.
export const drowned={tall:7.9,head:[1.62,2.30,1.72],at:[0,5.0,.05]};
function drownedBuddha(){
  const m=new Model(),q=rng(1660),{head:[A,B,C],at}=drowned,g=(x,s)=>Math.exp(-((x/s)**2)),mix3=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
  const stone=grey(stoneTint(q,{moss:0,dark:.40,damp:.9})),lime=(p,a)=>{const n=noise(p[0]*2.2,p[1]*.5,p[2]*2.2),r=noise(p[0]*7+3,p[1]*.4,p[2]*7);return mix3([1.30,1.42,1.62],[.80,.74,.70],smooth(n*.5+r*.5,.40,.70)*.8).map(v=>v*a);};
  // How far the lime has come: down over the brow in tongues, over one eye and that cheek, and off the jaw.
  const tongue=x=>.5+.5*Math.sin(x*7.3+1.1)*Math.sin(x*3.1+.4),edge=y=>.34+.55*smooth(y,-.2,1.5)*-1+.20*Math.sin(y*2.3+.6)+.16*(noise(y*2.6,4,2)-.5);
  const veil=(x,y)=>Math.max(smooth(x-edge(y),-.05,.12),smooth(y-(.98+.62*tongue(x)-.5*smooth(x,-.6,.2)),-.05,.12)*smooth(x,-1.3,-.9));
  const nu=96,nv=80,pts=[],faces=[],shade=new Map(),key=p=>p.map(v=>Math.round(v*1e4)).join();
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const a=i/nu*TAU,t=lerp(-.985,.995,j/nv),phi=Math.asin(clamp(t,-1,1)),c=Math.cos(phi)**.66,front=Math.cos(a),sx=Math.sin(a),y=t*B,jaw=1-.17*smooth(-y,.7,2.25);
    let x=A*sx*c*jaw,z=C*Math.sign(front)*Math.abs(front)**.88*c*(front<0?.86:1),dark=0;const ax=Math.abs(x);
    if(front>0){const f=front**.5,lid=.24-.10*(ax-.68)**2*4,brow=.74+.16*(1-(ax-.70)**2/.36)-.30*smooth(ax,.95,1.35);
      const nose=g(x,.15+.17*smooth(y,.1,-.68))*smooth(y,-.86,-.66)*(1-smooth(y,.55,1.0))*lerp(1,.42,smooth(y,-.62,.6)),mouth=-1.16+.10*ax**2;
      const socket=g(y-.42,.24)*g(ax-.66,.42),ball=g(y-.12,.24)*g(ax-.70,.40),slit=g(y-(-.06+.12*(ax-.66)**2),.035)*g(ax-.68,.40),line=g(y-mouth,.040)*g(x,.50),under=g(y+.90,.07)*g(x,.34);
      z+=f*(.66*nose+.20*g(y-brow,.12)*smooth(ax,.10,.30)*(1-smooth(ax,1.05,1.35))-.34*socket+.30*ball-.13*slit
        +.25*g(y+1.03,.10)*g(x,.40)+.28*g(y+1.31,.12)*g(x,.34)-.20*line-.08*under+.24*g(y+1.86,.24)*g(x,.44)+.16*g(y+.75,.46)*g(ax-.86,.34)-.10*g(y+1.0,.5)*g(ax-.58,.13));
      dark=clamp(.75*socket+.95*slit+1.0*line+.75*under+.45*g(ax-.36,.07)*g(y+.72,.16)+.4*g(y+1.58,.09)*g(x,.4))*f;}
    const hair=smooth(y-(1.30-.22*g(x,.5)+.10*ax-2.1*smooth(-front,-.12,.35)),-.02,.05),curl=.5+.5*Math.sin(a*17+(Math.floor(y*4.2)%2)*Math.PI)*Math.sin(y*4.2*Math.PI);
    const v=Math.max(veil(x,y)*smooth(front,-.6,-.1),smooth(-front,.5,.8)),pipe=.13+.13*(.5+.5*Math.sin(x*15+z*9+2*noise(y*.9,x*2,1)))+.16*(noise(x*3,y*.8,z*3)-.35)+.09*Math.sin(y*4.4+x*3);
    dark=lerp(Math.max(dark,hair*(.30+.40*(1-curl))),0,v);
    let k=1+hair*(.05+.045*curl)*(1-v)+(fbm(x*1.3+5,y*1.3,z*1.3,3)-.5)*.05+v*pipe/A*smooth(y,-2.35,-1.7);
    const p=add(at,[x*k,y*lerp(1,k,.3),z*k]);pts.push(p);shade.set(key(p),[dark,v]);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;faces.push([a,b,d],[a,d,c]);}
  const tint=(p,n)=>{const [d,v]=shade.get(key(p))??[.25,p[0]>.1?1:0],a=stone(p,n).map(c=>c*lerp(1.12,.30,d));return mix3(a,lime(p,1),v);};
  dress(m,'A2_stone',lighten({pts,faces},3500,.006),{scale:.34,tint});
  dress(m,'A2_stone',{...(()=>{const P=[],F=[];const N=16,R=[[.86,-.35],[.84,.10],[.66,.42],[.36,.60],[0,.66]];R.forEach(([r,y])=>{for(let i=0;i<N;i++){const a=i/N*TAU;P.push(add(at,[Math.sin(a)*r,B+y*.95-.12,Math.cos(a)*r-.10]));}});for(let j=0;j<R.length-1;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N;F.push([a,b,b+N],[a,b+N,a+N]);}return {pts:P,faces:F};})()},{scale:.34,tint:(p,n)=>mix3(stone(p,n).map(c=>c*.7),lime(p,1),smooth(p[0],-.5,.1))});
  // Ears down to the shoulders; one of them is inside the lime. And what hangs from the jaw on that side.
  const ear=(s,t)=>block(m,q,add(at,[s*1.70,-.35,-.05]),[.15,1.42,.36],{roll:s*.05,bevel:.7,chips:0,rough:.03,n:[1,4,2],scale:.34,tint:t});ear(-1,(p,n)=>stone(p,n).map(c=>c*lerp(1.1,.45,g(p[1]-5.0,.7)*g(p[2]-.05,.12))));ear(1,(p,n)=>lime(p,.92));
  for(const [x,z,l,r] of [[1.02,.86,1.0,.24],[1.34,.45,1.35,.27],[1.22,.70,.6,.20]]){const P=[],F=[],N=6;[[1,.25],[.8,-.15],[.45,-.6],[.06,-1]].forEach(([k,y])=>{for(let i=0;i<N;i++){const a=i/N*TAU;P.push(add(at,[x+Math.sin(a)*r*k,-2.0+y*l,z+Math.cos(a)*r*k]));}});for(let j=0;j<3;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N;F.push([a,a+N,b+N],[a,b+N,b]);}dress(m,'A2_stone',{pts:P,faces:F},{scale:.34,tint:p=>lime(p,1)});}
  // Shoulders and chest, no more than masses: the chisel had not come back to them.
  const body=(u,v)=>{const a=lerp(-1.75,1.75,u),y=lerp(3.35,-.4,v),w=lerp(1.05,3.72,smooth(y,3.3,1.55))+.10*Math.sin(y*2),d=lerp(.80,1.62,smooth(y,3.3,1.2)),fold=.09*Math.sin((y*1.9+Math.sin(a)*2.6)*3.1)*smooth(y,2.9,2.2),n=(fbm(a*1.3+3,y*.9,2,3)-.5)*.24,l=smooth(Math.sin(a)-.24-.13*(noise(y*1.6,9,1)-.5),-.05,.15)*(.10+.14*(.5+.5*Math.sin(a*26+2*noise(y,a,1)))),k=1+(fold+n+l)/w;return [Math.sin(a)*w*k,y,Math.cos(a)*d*k-.05];};
  {const P=[],F=[],U=44,V2=26;for(let j=0;j<=V2;j++)for(let i=0;i<=U;i++)P.push(body(i/U,j/V2));for(let j=0;j<V2;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i,b=a+1,c=a+U+1,d=c+1;F.push([a,c,d],[a,d,b]);}
    dress(m,'A2_stone',lighten({pts:P,faces:F},1300,.02),{scale:.34,tint:(p,n)=>mix3(stone(p,n).map(c=>c*(1-.35*(.5-.5*Math.sin((p[1]*1.9+(p[0]/3.7)*2.6)*3.1))*smooth(p[1],2.9,2.2))),lime(p,.95),smooth(p[0]-.9-(noise(p[1]*1.6,9,1)-.5),-.1,.35))});}
  return {body:m};
}
export default {'drowned-buddha':{make:drownedBuddha,bake:{rays:16,reach:.9}},'niche-cliff':{make:nicheCliff,bake:{rays:16,reach:.6}},'carver-stage':{make:carverStage,bake:{rays:12,reach:.8}}};
