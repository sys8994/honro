// 16장 · two things the carvers left round the great one: the cliff of niches along the pilgrims' ledge, cut row by row
// by whoever came, one of them cut for somebody who never sat down in it; and their stage, up to his shoulder once. Rows: catalog.mjs.
import {add,beam,block,clamp,coil,fbm,lerp,lighten,Model,noise,pole,range,rng,rope,smooth,dress,stoneTint} from './lib.mjs';
import {figure} from './quiet.mjs';

const V=(x,y,z)=>[x,y,z];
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
    const e=edge(x,y);return z-1.35*(1-smooth(e,-.1,.75));
  };
  const pts=[],faces=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const x=lerp(-X-.35,X+.35,i/nu),y=lerp(-.35,H+.1,j/nv);pts.push([x,y,face(x,y)]);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;faces.push([a,b,d],[a,d,c]);}
  // Oil and hands have darkened the sills; water has drawn white down one side.
  const tint=stoneTint(rng(1601),{moss:.05,dark:.92});
  dress(m,'A2_stone',lighten({pts,faces},2150,.03),{scale:.55,tint:(p,n)=>{const c=tint(p,n),run=smooth(noise(p[0]*2.2+4,p[1]*.18,1),.60,.80)*smooth(p[1],.6,2.2),soot=all.reduce((s,[x,y,w,h])=>Math.max(s,smooth(Math.hypot((p[0]-x)/w,(p[1]-y-h*1.02)/(h*.30)),1.1,.2)),0);
    return c.map((v,i)=>v*lerp(1,[.42,.38,.34][i],soot*.75)*lerp(1,[1.55,1.48,1.34][i],run*.6));}});
  for(const [i,[x,y,w,h,d,who]] of rows.entries()){if(!who)continue;const z=face(x,y+.12)+d*.40;figure(m,1610+i,[x,y-.01,z],Math.min(h*.80,w*1.62),{done:who,yaw:(noise(i,3,3)-.5)*.2,moss:.03,dark:.98,headless:i===2||i===12,tris:i<4?200:i<9?150:100});}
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
export default {'niche-cliff':{make:nicheCliff,bake:{rays:16,reach:.6}},'carver-stage':{make:carverStage,bake:{rays:12,reach:.8}}};
