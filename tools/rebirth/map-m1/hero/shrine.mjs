// The crest: a cone of stones carried up one by one, and the small house of
// the keeper spirit beside it.
import {add,bakeAO,clamp,cross,curve,dot,fbm,frame,len,lerp,mix,mul,Model,noise,rng,round,smooth,square,sub,sweep,TAU,unit} from './kit.mjs';
import {dress,granite,rock} from './stones.mjs';
import {MeshoptSimplifier,log,old,plank,pole,reduce,rope,tone} from './timber.mjs';
import {dyes,strip} from './tree-dress.mjs';

// Stones come to rest on a height field, big ones first and low.
export function heap(seed,{radius,height,count,big,small,fill=.80,level=2,moss=.55,crownStone=0,keep=1}){
  const shell=keep<1?new Model():null;
  const m=new Model(),q=rng(seed),cell=radius/26,N=70,H=new Float32Array(N*N),at=(x,z)=>{const i=Math.round(x/cell+N/2),j=Math.round(z/cell+N/2);return i<0||j<0||i>=N||j>=N?0:H[i+N*j];};
  const lump=a=>1+.10*Math.sin(a*2+seed)+.07*Math.sin(a*5+seed*3),goal=(x,z)=>{const r=Math.hypot(x,z)/(radius*lump(Math.atan2(z,x)));return r>=1?0:height*(1-r**1.35)*(1-.10*smooth(r,.0,.35)*0);};
  for(let j=0;j<N;j++)for(let i=0;i<N;i++)H[i+N*j]=Math.max(0,goal((i-N/2)*cell,(j-N/2)*cell)*fill-.05);
  // What little shows between the stones is earth and shadow.
  {const rows=[],R=9,S=20;for(let j=0;j<=R;j++)rows.push(Array.from({length:S+1},(_,i)=>{const a=i/S*TAU,r=radius*lump(a)*(1-j/R)*.97,p=[Math.cos(a)*r,Math.max(-.05,goal(Math.cos(a)*r,Math.sin(a)*r)*fill-.06),Math.sin(a)*r];return m.vertex('HR_rock',p,unit([Math.cos(a),.9,Math.sin(a)]),[a*1.2,j*.3],[.26,.22,.17]);}));for(let j=0;j<R;j++)for(let i=0;i<S;i++)m.face('HR_rock',rows[j][i],rows[j+1][i],rows[j+1][i+1],rows[j][i+1]);}
  for(let s=0;s<count;s++){
    const t=s/count,size=lerp(big,small,t**.72)*q.in(.80,1.22);let best=null;
    for(let k=0;k<26;k++){
      const a=q()*TAU,r=Math.sqrt(q())*radius*1.03,x=Math.cos(a)*r,z=Math.sin(a)*r,h=at(x,z),g=goal(x,z),need=g-h,tall=g/height;
      const rank=need*2.2-Math.abs(tall-lerp(.10,.72,t))*(.35+t*.2)+q()*.10;if(!best||rank>best.rank)best={rank,x,z,h,need};
    }
    if(!best||best.need<-.02&&t>.4)continue;
    const {x,z}=best,dims=[size*q.in(.85,1.25),size*q.in(.46,.78),size*q.in(.75,1.1)],yaw=q()*TAU,e=size*.45,gx=(at(x+e,z)-at(x-e,z))/(2*e),gz=(at(x,z+e)-at(x,z-e))/(2*e),n=unit([-clamp(gx,-1,1)*.42,1,-clamp(gz,-1,1)*.42]);
    let rest=0,k=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){rest+=at(x+i*size*.5,z+j*size*.5);k++;}rest/=k;
    const c=[x,Math.max(-dims[1]*.35,rest+dims[1]*.42),z],[X,Y,Z]=(()=>{const [a,b,d]=frame(n);const co=Math.cos(yaw),si=Math.sin(yaw);return [add(mul(a,co),d,si),b,add(mul(d,co),a,-si)];})();
    const turn=p=>[X[0]*p[0]+Y[0]*p[1]+Z[0]*p[2],X[1]*p[0]+Y[1]*p[1]+Z[1]*p[2],X[2]*p[0]+Y[2]*p[1]+Z[2]*p[2]];
    dress(shell??m,'HR_rock',rock(seed*100+s,dims,{level:size>small*1.5?level:Math.min(level,2),planes:10,round:.085,rough:.045,flat:.4}),{at:p=>add(c,turn(p)),direct:turn,scale:.72,shift:[q()*3,q()*3],tint:granite(q,{moss:moss*q.in(.3,1),dark:q.in(.78,1.12)})});
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const dx=(i-N/2)*cell-x,dz=(j-N/2)*cell-z,u=(dx*X[0]+dz*X[2])/dims[0],w=(dx*Z[0]+dz*Z[2])/dims[2],r=u*u+w*w;if(r<1)H[i+N*j]=Math.max(H[i+N*j],c[1]+dims[1]*Math.sqrt(1-r)*.92-(dx*n[0]+dz*n[2])/n[1]*.6);}
  }
  if(shell)m.add(reduce(MeshoptSimplifier,shell,keep,.02));
  const top=at(0,0);
  if(crownStone)dress(m,'HR_rock',rock(seed*77,[crownStone*.36,crownStone*.62,crownStone*.27],{level:3,planes:9,round:.07,rough:.04}),{at:p=>[p[0]+.02,p[1]+top+crownStone*.40,p[2]],scale:.72,tint:granite(rng(3),{moss:.3,dark:1.06})});
  m.top=top;m.lift=at;return m;
}

function board(m,q,at,yaw,lean,w,h,{tint=1}={}){ // a prayer board: pointed, foot in the stones
  const c=Math.cos(yaw),s=Math.sin(yaw),r=p=>{const y=p[1]*Math.cos(lean)-p[2]*Math.sin(lean),z=p[1]*Math.sin(lean)+p[2]*Math.cos(lean);return [at[0]+c*p[0]+s*z,at[1]+y,at[2]+c*z-s*p[0]];},d=.012;
  const outline=[[-w/2,0],[w/2,0],[w/2,h*.88],[0,h],[-w/2,h*.88]],u=q(),v=q(),t=tone(tint*q.in(.7,1.0));
  for(const o of [1,-1]){const nor=sub(r([0,0,o]),r([0,0,0])),ids=outline.map(([x,y])=>m.vertex('HR_wood',r([x,y,o*d]),nor,[u+x,v+y],t));m.face('HR_wood',...(o>0?ids:ids.toReversed()));}
  outline.forEach(([x,y],i)=>{const [a,b]=outline[(i+1)%5],nor=unit(sub(r([b-y,x-a,0]),r([0,0,0])));m.face('HR_wood',...[[x,y,-d],[a,b,-d],[a,b,d],[x,y,d]].map(p=>m.vertex('HR_wood',r(p),nor,[u+p[2]*2,v+p[1]],t)));});
}

export function seonang(){
  const q=rng(51),m=heap(5,{radius:1.74,height:2.08,count:620,big:.285,small:.088,crownStone:.42,keep:.34}),cloth=new Model();
  const ring=(y,lift=.05)=>Array.from({length:28},(_,i)=>{const a=i/28*TAU;let r=2.4;while(r>.1&&m.lift(Math.cos(a)*r,Math.sin(a)*r)<y)r-=.02;return [Math.cos(a)*(r+lift),y+.07*Math.sin(a*2+1)+.03*Math.sin(a*5),Math.sin(a)*(r+lift)];});
  // Rope spans the hollows between stones.
  const hull=pts=>{const c=pts.map((p,i)=>i).sort((a,b)=>pts[a][0]-pts[b][0]||pts[a][2]-pts[b][2]),t=(o,a,b)=>(pts[a][0]-pts[o][0])*(pts[b][2]-pts[o][2])-(pts[a][2]-pts[o][2])*(pts[b][0]-pts[o][0]),f=l=>{const h=[];for(const i of l){while(h.length>1&&t(h.at(-2),h.at(-1),i)<=0)h.pop();h.push(i);}h.pop();return h;};return [...f(c),...f(c.toReversed())].map(i=>pts[i]);};
  const band=hull(ring(1.18));rope(m,[...band,band[0],band[1]],.036,{q,turns:13,strands:3});
  const dense=curve([...band,band[0]],.12);
  for(let i=0;i<20;i++){const p=dense[(i+q())/20*dense.length|0]??dense[0],o=unit([p[0],.35,p[2]]),paper=i%4!==1;strip(cloth,add(p,o,.055),{yaw:Math.atan2(p[0],-p[2])+Math.PI/2*0+q.in(-.3,.3),width:paper?q.in(.04,.065):q.in(.06,.10),length:paper?q.in(.2,.42):q.in(.35,.75),dye:paper?[.93,.91,.85]:dyes[q.pick(['rust','indigo','wine','bone'])],phase:q(),q,slack:.6,worn:paper?.1:null,clear:(held=>v=>{const r=Math.hypot(v[0],v[2]);let k=Math.max(r,held);while(m.lift(v[0]/r*k,v[2]/r*k)>v[1]-.02&&k<2.6)k+=.02;held=k;return [v[0]/r*k,v[1],v[2]/r*k];})(0)});}
  // Boards and a staff with cloth, pushed between the stones over the years.
  for(const [a,r,h,w,l] of [[1.25,1.28,.56,.13,-.32],[1.62,1.46,.44,.11,-.42],[1.9,1.20,.62,.12,-.24],[2.35,1.5,.40,.12,-.5],[.62,1.45,.46,.12,-.36]]){const x=Math.cos(a)*r,z=Math.sin(a)*r;board(m,q,[x,m.lift(x,z)-.10,z],Math.PI/2-a,l,w,h);}
  const foot=[-.42,m.lift(-.42,.15)-.25,.15],tip=[-.62,3.02,.22];pole(m,[foot,mix(foot,tip,.5).map((v,i)=>v+(i?0:.05)),tip],.026,.016,{q});
  for(let i=0;i<6;i++)strip(cloth,add(mix(foot,tip,.985-i*.022),[0,0,.02]),{yaw:q()*TAU,width:q.in(.07,.12),length:q.in(.6,1.25),dye:dyes[['bone','rust','indigo','ochre','wine','bone'][i]],phase:q(),q});
  // An offering bowl on a flat stone at the front.
  dress(m,'HR_rock',rock(907,[.36,.09,.27],{level:3,planes:12,flat:1.2,rough:.03}),{at:p=>add([.05,.06,2.10],p),tint:granite(q,{moss:.4,dark:.95})});
  return {body:m,cloth};
}

// ------------------------------------------------------------- shrine house
export function dangjip(){
  const m=new Model(),q=rng(903),W=1.08,D=.94,H=1.42; // half width, half depth, wall height
  // Field stone laid in earth, leaning in as it rises.
  const faces=new Model();
  const wall=(a,b,out,thick=.24,faced=true)=>{
    const n=14,k=9,L=len(sub(b,a)),grid=(side)=>Array.from({length:k+1},(_,j)=>Array.from({length:n+1},(_,i)=>{const u=i/n,v=j/k,y=v*H-.12*(1-v),p=add(mix(a,b,u),out,side*(thick/2+.05*(1-v))+side*.055*(fbm(u*L*3.1+a[0],y*3.4,a[2]+side*3,3)-.45));return [p[0],y,p[2]];}));
    for(const side of [1,-1]){const g=grid(side),ids=g.map((row,j)=>row.map((p,i)=>{const e=(x,y)=>g[clamp(y,0,k)][clamp(x,0,n)],nor=unit(mul(cross(sub(e(i+1,j),e(i-1,j)),sub(e(i,j+1),e(i,j-1))),side)),low=smooth(p[1],0,.45);return m.vertex('HR_rock',p,dot(nor,mul(out,side))<0?mul(nor,-1):nor,[i/n*L*.85+a[0],p[1]*.85],mix([.52,.55,.38],[1.0,.95,.86],low).map(v=>v*(side<0?.62:1)));}));
      for(let j=0;j<k;j++)for(let i=0;i<n;i++){const f=[ids[j][i],ids[j][i+1],ids[j+1][i+1],ids[j+1][i]];const p=f.map(v=>g[0]&&v);m.face('HR_rock',...(side>0?f:f.toReversed()));}}
    // Faces of real stone stand proud of the daub, course by course.
    if(faced){
      const along=unit(sub(b,a)),turn=p=>add(add(mul(along,p[0]),[0,1,0],p[1]),out,p[2]);let y=.02,course=0;
      while(y<H-.06){
        const h=lerp(.27,.17,y/H)*q.in(.85,1.15);let x=course%2?-.08:.04;
        while(x<L-.05){
          const w=h*q.in(.95,1.9),cx=Math.min(L-w*.4,x+w/2),p=add(add(a,along,cx),out,thick/2+.05*(1-y/H)-.005),s=course*97+x*31+a[0]*7+a[2]*13;
          dress(faces,'HR_rock',rock(Math.round(s*10)+300,[w*.52,h*.52,.085],{level:2,planes:9,round:.10,rough:.04}),{at:v=>add([p[0],y+h/2,p[2]],turn(v)),direct:turn,scale:.75,shift:[q()*3,q()*3],tint:granite(q,{moss:.35*q()+.25*(1-y/H),dark:q.in(.74,1.08)})});
          x+=w*.93;
        }
        y+=h*.90;course++;
      }
    }
    // Ends and top in daubed earth.
    const o=mul(out,thick/2);for(const [p,s] of [[a,-1],[b,1]]){const d=mul(unit(sub(b,a)),s),c=[add(p,o,-1.25),add(p,o,1.25),add(add(p,o,1),[0,H,0]),add(add(p,o,-1),[0,H,0])].map((v,i)=>m.vertex('HR_mud',v,d,[i%3?thick:0,i>1?H:0],[.8,.76,.70]));m.face('HR_mud',...(s>0?c:c.toReversed()));m.face('HR_mud',...(s>0?c.toReversed():c));}
  };
  wall([W,0,-D],[-W,0,-D],[0,0,-1],.24,false);wall([W,0,D],[W,0,-D],[1,0,0]);wall([-W,0,-D],[-W,0,D],[-1,0,0]);
  // Stub walls beside the door frame.
  wall([-W,0,D],[-.50,0,D],[0,0,1],.20);wall([.50,0,D],[W,0,D],[0,0,1],.20);
  m.add(reduce(MeshoptSimplifier,faces,.24,.03));
  // Earth fills the ends up to the thatch.
  for(const s of [-1,1]){const n=8,rows=[0,1].map(e=>Array.from({length:n+1},(_,i)=>{const t=i/n*2-1;return m.vertex('HR_mud',[s*(W+.02-.03*e),e?H+.42*(1-Math.abs(t)**1.4)+.04:H-.06,t*D],[s,0,0],[t*D,e*.5],e?[.42,.38,.33]:[.78,.73,.66]);}));for(let i=0;i<n;i++){const f=[rows[0][i],rows[0][i+1],rows[1][i+1],rows[1][i]];m.face('HR_mud',...f);m.face('HR_mud',...f.toReversed());}}
  // Frame, threshold, plank door: one leaf stands open on the dark.
  for(const x of [-.50,.50])plank(m,[x,-.05,D+.02],[x,1.46,D+.02],.115,.115,{q,up:[0,0,1],dark:.86});
  plank(m,[-.78,1.40,D+.03],[.78,1.40,D+.03],.13,.12,{q,dark:.82});plank(m,[-.62,.10,D+.04],[.62,.10,D+.04],.15,.12,{q,dark:.74});
  const leaf=(hinge,yaw,dir)=>{const c=Math.cos(yaw)*dir,s=Math.sin(yaw);for(let i=0;i<3;i++){const u=.075+i*.148,x=hinge+c*u,z=D+.03+s*u;plank(m,[x,.17,z],[x,1.33+.01*i,z],.142,.028,{q,up:unit([-s*dir,0,Math.abs(c)]),dark:.80});}for(const y of [.36,1.12])plank(m,[hinge+c*.02,y,D+.03+s*.02+.03],[hinge+c*.43,y,D+.03+s*.43+.03],.07,.026,{q,dark:.66});};
  leaf(-.445,.06,1);leaf(.445,1.05,-1);
  // Inside: an earth floor, a shelf, a wrapped tablet, nothing more.
  for(const [p,n] of [[[[-W,.02,-D],[-W,.02,D],[W,.02,D],[W,.02,-D]],[0,1,0]],[[[-W,H,-D+.1],[W,H,-D+.1],[W,.0,-D+.1],[-W,.0,-D+.1]],[0,0,1]]])m.face('HR_mud',...p.map(v=>m.vertex('HR_mud',v,n,[v[0]+v[1],v[2]+v[1]],[.20,.17,.14])));
  plank(m,[-.72,.62,-.62],[.72,.62,-.62],.34,.045,{q,dark:.55});board(m,q,[0,.64,-.60],0,-.05,.20,.42,{tint:.75});
  // Corner posts and the plate that carries the roof.
  for(const x of [-W-.02,W+.02])for(const z of [-D-.02,D+.05])log(m,[x,-.15,z],[x*.99,H+.08,z*.99],.068,.058,{q,bark:'HR_heart',sides:8,bend:.012});
  for(const z of [-D,D+.05])log(m,[-W-.32,H+.09,z],[W+.32,H+.10,z],.062,.055,{q,bark:'HR_heart',sides:8,bend:.01});
  for(const x of [-W,W])log(m,[x,H+.12,-D-.30],[x,H+.12,D+.36],.055,.05,{q,bark:'HR_heart',sides:7,bend:.01});
  // Rafter tails under the eave.
  for(let i=0;i<7;i++){const x=lerp(-W-.12,W+.12,i/6);for(const s of [-1,1])pole(m,[[x,H+.26,s*.45],[x+q.in(-.03,.03),H-.06,s*(D+.40)]],.028,.024,{q,sides:6,dark:.8});}
  // Thatch: heavy, rounded, sagging, thicker at the ridge.
  const RX=W+.52,RZ=D+.50,peak=2.42,nx=20,nz=22,skin=(u,v)=>{ // u,v in -1..1
    const x=u*RX,z=v*RZ,end=Math.abs(u)**3.2,ridge=peak-.10*(1-Math.cos(u*1.2))-.03*Math.sin(u*2.2+1),a=Math.abs(v);
    const fall=Math.hypot(.96*a**1.22,.70*end),y=ridge-fall+.035*(fbm(x*2.2+4,z*2.2,1,3)-.5)*2-.05*smooth(a,.86,1);
    return [x*(1-.03*a),y,z*(1-.035*Math.abs(u)**3)];
  };
  const top=Array.from({length:nz+1},(_,j)=>Array.from({length:nx+1},(_,i)=>skin(i/nx*2-1,j/nz*2-1))),thick=.17,under=(p,u,v)=>[p[0]*(1-.05*Math.abs(u)),p[1]-thick*(1.15-.25*Math.abs(v)),p[2]*(1-.05*Math.abs(v))];
  const normal=(g,i,j,s)=>{const e=(x,y)=>g[clamp(y,0,nz)][clamp(x,0,nx)];return unit(mul(cross(sub(e(i,j+1),e(i,j-1)),sub(e(i+1,j),e(i-1,j))),s));};
  const age=p=>{const t=fbm(p[0]*2.4,p[1]*3,p[2]*2.4+7,3),v=.62+.5*t;return mix([v,v*.93,v*.82],[v*.52,v*.60,v*.30],.75*smooth(fbm(p[0]*1.7+9,1,p[2]*1.7,3),.52,.72));};
  const ids=top.map((row,j)=>row.map((p,i)=>m.vertex('HR_thatch',p,normal(top,i,j,1),[p[0]*.95+j*.01,(j/nz*2-1)*1.5+.13*i%1*0],age(p))));
  const low=top.map((row,j)=>row.map((p,i)=>under(p,i/nx*2-1,j/nz*2-1))),lids=low.map((row,j)=>row.map((p,i)=>m.vertex('HR_thatch',p,normal(low,i,j,-1),[p[0]*.95,(j/nz*2-1)*1.5],[.34,.29,.22])));
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){m.face('HR_thatch',ids[j][i],ids[j+1][i],ids[j+1][i+1],ids[j][i+1]);m.face('HR_thatch',lids[j][i],lids[j][i+1],lids[j+1][i+1],lids[j+1][i]);}
  const rim=[];for(let i=0;i<=nx;i++)rim.push([nz,i]);for(let j=nz-1;j>=0;j--)rim.push([j,nx]);for(let i=nx-1;i>=0;i--)rim.push([0,i]);for(let j=1;j<=nz;j++)rim.push([j,0]);
  let run=0,last=null;for(const [k,[j,i]] of rim.entries()){
    const a=top[j][i],b=low[j][i],o=unit([a[0]/RX,-.15,a[2]/RZ]);if(k)run+=len(sub(a,top[rim[k-1][0]][rim[k-1][1]]));
    const pair=[a,add(b,o,.015)].map((p,e)=>m.vertex('HR_thatch',p,o,[run*.95,e*.16],age(p).map(v=>v*(e?.62:.95))));if(last)m.face('HR_thatch',last[0],last[1],pair[1],pair[0]);last=pair;
  }
  // Cut ends hang ragged below the eave.
  for(let k=0;k<rim.length-1;k+=2){
    const [j,i]=rim[k],[y,x]=rim[Math.min(rim.length-1,k+2)],a=low[j][i],b=low[y][x],o=unit([(a[0]+b[0])/RX,0,(a[2]+b[2])/RZ]),cell=q()*4|0,drop=q.in(.15,.23),u0=cell*.25+.012,u1=u0+.226,c=mul([.62,.56,.45],q.in(.78,1.1));
    m.face('HR_fringe',...[[a,.02,0,u0,.02],[a,-drop,.06,u0,.235],[b,-drop,.06,u1,.235],[b,.02,0,u1,.02]].map(([p,dy,dz,u,v])=>m.vertex('HR_fringe',add(add(p,o,.03+dz),[0,dy,0]),unit(add(o,[0,.5,0])),[u,v],c)));
  }
  // Ridge braid and the ropes that hold it all down in winter.
  const crest=Array.from({length:13},(_,i)=>add(skin((i/12*2-1)*.99,0),[0,.035,0]));
  sweep(m,'HR_weave',crest,{up:[0,1,0],ring:round(8),size:t=>[.17+.02*Math.sin(t*40),.065],uv:(u,l)=>[l*.42,.135+Math.abs(u*2-1)*.10],tint:(t,j)=>tone(.62+.2*noise(t*20,j,1)),caps:{name:'HR_thatch',cell:[.5,.5,.12,.05],tint:[.5,.46,.38]}});
  const net=(f,n)=>rope(m,Array.from({length:n+1},(_,i)=>add(f(i/n*2-1),[0,.014,0])),.0135,{q,turns:24,strands:1,step:.16,dark:.72});
  for(const u of [-.72,-.36,.02,.38,.74])net(v=>skin(u+.02*Math.sin(v*4),v*1.0),14);
  for(const v of [-.74,-.40,.42,.76])net(u=>skin(u*.99,v+.015*Math.sin(u*5)),12);
  // Threshold stone.
  dress(m,'HR_rock',rock(611,[.52,.11,.24],{level:3,planes:12,flat:1.3,rough:.03}),{at:p=>add([.03,.0,D+.40],p),tint:granite(q,{moss:.35})});
  // A short straw rope over the door, white slips only.
  const cloth=new Model(),sag=Array.from({length:9},(_,i)=>{const t=i/8;return [lerp(-.70,.70,t),1.44-.16*Math.sin(t*Math.PI),D+.12+.03*Math.sin(t*Math.PI)];});
  rope(m,sag,.017,{q,turns:22,strands:2,step:.05});
  for(let i=0;i<6;i++){const t=(i+.5+q.in(-.2,.2))/6;strip(cloth,[lerp(-.66,.66,t),1.42-.16*Math.sin(t*Math.PI),D+.155],{yaw:q.in(-.2,.2),width:q.in(.04,.055),length:q.in(.18,.34),dye:[.93,.91,.85],phase:q(),q,slack:.6,worn:.1});}
  return {body:m,cloth};
}
