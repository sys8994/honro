// Turns the plan into one height field. No brush history, no presets:
// a smooth mountain through hand-set points, broken by walls, cut by water,
// then trodden flat where people have walked for generations.
import {heroEntities} from '../../../topview/src/rebirth/m1/hero-layout.mjs';
import {PASS_SET,GRID,YARD,CLIMB,WALK,LOOK,BRIDGES,STREAM,MASS,WALLS,LOGS,LAMPS,POOLS,BAR} from './plan.mjs';

export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export const hash=(i,j,s=0)=>{let h=Math.imul(i|0,374761393)^Math.imul(j|0,668265263)^Math.imul(s|0,2147483647);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,2246822519);return ((h^h>>>13)>>>0)/4294967296;};
export function noise(x,y,s=0){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
  return lerp(lerp(hash(i,j,s),hash(i+1,j,s),u),lerp(hash(i,j+1,s),hash(i+1,j+1,s),u),v);}
export function fbm(x,y,o=4,s=0){let a=.5,t=0,n=0;for(let k=0;k<o;k++){t+=a*noise(x,y,s+k*17);n+=a;a*=.5;x=x*2.03+11.3;y=y*2.03-7.7;}return t/n;}

// Centripetal-ish Catmull-Rom in plan, monotone heights along it.
export function curve(points,step=.75){
  const out=[],P=points,n=P.length;
  for(let i=0;i<n-1;i++){
    const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(n-1,i+2)],len=Math.hypot(c[0]-b[0],c[1]-b[1]),k=Math.max(1,Math.round(len/step));
    for(let j=0;j<k;j++){
      const t=j/k,t2=t*t,t3=t2*t;
      const xy=[0,1].map(q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t2+(3*b[q]-a[q]-3*c[q]+d[q])*t3));
      const e=t*t*(3-2*t)*.5+t*.5;
      out.push([...xy,...b.slice(2).map((v,q)=>lerp(v,c[q+2],e))]);
    }
  }
  out.push(P[n-1].slice());return out;
}
export function nearest(line,x,y){
  let best={d:Infinity};
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy||1,t=clamp(((x-a[0])*dx+(y-a[1])*dy)/l);
    const px=a[0]+dx*t,py=a[1]+dy*t,d=Math.hypot(x-px,y-py);
    if(d<best.d)best={d,i,t,s:i-1+t,side:Math.sign((x-px)*-(-dy)*0+((x-a[0])*dy-(y-a[1])*dx)),row:a.map((v,q)=>lerp(v,b[q],t)),dir:[dx,dy]};
  }
  return best;
}
// Thin plate through the hand-set points.
export function plate(points){
  const n=points.length,N=n+3,A=Array.from({length:N},()=>new Float64Array(N+1)),phi=r2=>r2<1e-9?0:.5*r2*Math.log(r2);
  for(let i=0;i<n;i++){
    for(let j=0;j<n;j++){const dx=(points[i][0]-points[j][0])/40,dy=(points[i][1]-points[j][1])/40;A[i][j]=phi(dx*dx+dy*dy)+(i===j?.0006:0);}
    A[i][n]=A[n][i]=1;A[i][n+1]=A[n+1][i]=points[i][0]/40;A[i][n+2]=A[n+2][i]=points[i][1]/40;A[i][N]=points[i][2];
  }
  for(let c=0;c<N;c++){
    let p=c;for(let r=c+1;r<N;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;
    [A[c],A[p]]=[A[p],A[c]];const d=A[c][c];
    for(let r=c+1;r<N;r++){const f=A[r][c]/d;if(f)for(let k=c;k<=N;k++)A[r][k]-=f*A[c][k];}
  }
  const w=new Float64Array(N);
  for(let c=N-1;c>=0;c--){let s=A[c][N];for(let k=c+1;k<N;k++)s-=A[c][k]*w[k];w[c]=s/A[c][c];}
  return (x,y)=>{let s=w[n]+w[n+1]*x/40+w[n+2]*y/40;for(let i=0;i<n;i++){const dx=(x-points[i][0])/40,dy=(y-points[i][1])/40;s+=w[i]*phi(dx*dx+dy*dy);}return s;};
}

export function sculpt(old){
  const {cell,width:w,height:h,origin:[ox,oy]}=GRID,nx=w+1,ny=h+1;
  const byName=Object.fromEntries(CLIMB.filter(c=>c.name).map(c=>[c.name,c]));
  const cut=CLIMB.findIndex(c=>c.name==='bridgeWest');
  const row=c=>[...c.at.slice(0,3),c.w??1.6];
  const climb=[curve(CLIMB.slice(0,cut).map(row)),curve(CLIMB.slice(cut).map(row))];
  const walkFrom=WALK.findIndex(c=>c.at.length===3);
  const walk=curve(WALK.slice(walkFrom).map(row));
  const stream=curve(STREAM,.7);
  const look=curve(LOOK.map(row));
  const flats=[...CLIMB,...LOOK].filter(c=>c.flat).map(c=>[...c.at,c.flat]);
  const chutes=LOGS.map(l=>({...l,line:[l.xy,[l.xy[0]+l.dir[0]*l.run,l.xy[1]+l.dir[1]*l.run]]}));
  const inn=[];for(const [a,r] of [[0,0],[0,9],[1.05,9],[2.1,9],[3.14,9],[4.19,9],[5.24,9]]){const x=YARD.x+Math.cos(a)*r,y=YARD.y+Math.sin(a)*r;inn.push([x,y,old(x,y)]);}
  const body=plate([...MASS,...CLIMB.map(c=>c.at),...WALK.filter(c=>c.at.length===3&&!/undefined/.test(c.at)).map(c=>c.at),...inn]);
  const z=new Float64Array(nx*ny),trail=new Float32Array(nx*ny),water=new Float32Array(nx*ny),chute=new Float32Array(nx*ny).fill(99);
  const paths=[...climb,walk,look];
  const X=i=>ox+i*cell,Y=j=>oy+j*cell;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=X(i),y=Y(j),k=j*nx+i;
    z[k]=body(x,y);
    let d=Infinity;
    for(const p of paths)d=Math.min(d,nearest(p,x,y).d);
    for(const f of flats)d=Math.min(d,Math.max(0,Math.hypot(x-f[0],y-f[1])-f[3]*.8));
    trail[k]=d;water[k]=nearest(stream,x,y).d;
    for(const c of chutes)chute[k]=Math.min(chute[k],nearest(c.line,x,y).d);
  }
  // Stone bands between the legs of the climb.
  for(const wall of WALLS){
    const line=curve(wall.line,.8);
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const x=X(i),y=Y(j),k=j*nx+i,q=nearest(line,x,y);
      if(q.d>wall.reach+2)continue;
      const [dx,dy]=q.dir,l=Math.hypot(dx,dy)||1;
      // Positive to the north of the line.
      let s=((x-q.row[0])*dy-(y-q.row[1])*dx)/l;if(dx<0)s=-s;s=Math.abs(s)<1e-6?0:s;
      const end=Math.min(q.s,line.length-1-q.s)*.8,over=q.d-Math.abs(s);
      const fade=smooth(end,-.5,3.2)*(1-smooth(over,.2,2.4))*smooth(trail[k],.9,2.8);
      s+=(fbm(x*.42,y*.42,3,31)-.5)*2.0;
      z[k]+=wall.lift*fade*(smooth(s,-wall.soft,wall.soft)-smooth(s,-wall.reach,wall.reach));
    }
  }
  const slope=(f,i,j)=>{const a=Math.max(0,i-1),b=Math.min(nx-1,i+1),c=Math.max(0,j-1),d=Math.min(ny-1,j+1);return Math.hypot((f[j*nx+b]-f[j*nx+a])/((b-a)*cell),(f[d*nx+i]-f[c*nx+i])/((d-c)*cell));};
  // Weathering: swells on the turf, bedding steps where the hill is steep.
  const base=Float64Array.from(z);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=X(i),y=Y(j),k=j*nx+i,d=trail[k],s=slope(base,i,j),steep=smooth(s,.62,1.15);
    const home=smooth(Math.hypot(x-YARD.x,y-YARD.y),YARD.keep,YARD.keep+YARD.blend),far=home*Math.min(1,smooth(d,1.5,13));
    const swell=(fbm(x*.075,y*.075,4,5)-.5)*3.6+(fbm(x*.23,y*.23,3,9)-.5)*1.1;
    const rib=(1-Math.abs(2*fbm(x*.12+3,y*.05-2,3,13)-1))*2.6-1.4;
    z[k]+=far*(swell*(1-.45*steep)+rib*steep*1.25);
    const u=(z[k]+fbm(x*.06,y*.06,3,21)*5)/3.1,bed=(Math.floor(u)+smooth(u-Math.floor(u),.30,.70)-u)*3.1;
    z[k]+=far*steep*bed*.62;
  }
  // The way itself: level across, worn into the slope.
  const own=(line,x,y,shoulder)=>{const q=nearest(line,x,y);return {z:q.row[2],k:1-smooth(q.d,q.row[3]*.92,q.row[3]+shoulder)};};
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=X(i),y=Y(j),k=j*nx+i;
    let sum=0,total=0,most=0;
    const add=(v,q)=>{if(q>0){sum+=v*q*q;total+=q*q;most=Math.max(most,q);}};
    for(const p of paths){const q=own(p,x,y,2.6);add(q.z,q.k);}
    for(const [fx,fy,fz,r] of flats){const d=Math.hypot(x-fx,y-fy)+(fbm(x*.3,y*.3,2,41)-.5)*1.6;add(fz,1-smooth(d,r*.72,r*1.18));}
    if(total)z[k]=lerp(z[k],sum/total,most);
  }
  // A shelf for each thing people set down, at the height the hill has there.
  const shelf={dangsan:0,seonang_dol:2.0,dangjip:2.1,lean_to:2.3,cart_wreck:1.8,wood_rick_v1:1.6,wood_rick_v2:1.25};
  for(const [x0,y0,r] of [...LOGS.map(l=>[...l.xy,2.2]),...LAMPS.map(l=>[...l.xy,.95]),...heroEntities(PASS_SET).map(e=>[e.x,e.y,shelf[e.asset]??.9])]){
    if(!r)continue;let sum=0,n=0;const near=[];
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const d=Math.hypot(X(i)-x0,Y(j)-y0);if(d>r+1.7)continue;const k=j*nx+i;near.push([k,d]);if(d<r){sum+=z[k];n++;}}
    for(const [k,d] of near)z[k]=lerp(sum/n,z[k],smooth(d,r+.25,r+1.7));
  }
  // Log chutes: one even ramp from the lip under the stack to its foot, cut
  // and filled across the fall line, so a loosed log only ever gathers speed.
  for(const c of chutes){
    const at=(x,y)=>z[Math.round((y-oy)/cell)*nx+Math.round((x-ox)/cell)],p=d=>[c.xy[0]+c.dir[0]*d,c.xy[1]+c.dir[1]*d];
    const top=at(...c.xy),foot=at(...p(c.foot)),ramp=d=>d<.9?top:lerp(foot,top,Math.pow(clamp((c.foot-d)/(c.foot-.9)),1.18));
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const x=X(i)-c.xy[0],y=Y(j)-c.xy[1],d=x*c.dir[0]+y*c.dir[1],off=Math.abs(x*c.dir[1]-y*c.dir[0]),k=j*nx+i;
      if(d<.4||d>c.foot+1.6||off>4)continue;
      const hold=(1-smooth(off,1.5,3.9))*(1-smooth(d,c.foot,c.foot+1.6));
      z[k]=lerp(z[k],ramp(Math.min(d,c.foot))-.10*(1-smooth(off,.6,1.7)),hold);
    }
  }
  // Water cuts last.
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=X(i),y=Y(j),k=j*nx+i;if(water[k]>13)continue;
    const q=nearest(stream,x+(fbm(x*.35,y*.35,3,51)-.5)*1.3,y+(fbm(x*.35+5,y*.35,3,53)-.5)*1.3),[,,bed,half,reach]=q.row,d=q.d;
    if(d>half+reach)continue;
    const t=clamp((d-half)/reach),floor=bed+.3*Math.min(1,(d/half)**2)+(fbm(x*.9,y*.9,2,57)-.5)*.08;
    const wall=t<=0?0:smooth(Math.pow(t,.86),0,1);
    if(floor<z[k])z[k]=lerp(floor,z[k],wall);
  }
  const bar=curve(BAR,.7);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=X(i),y=Y(j),k=j*nx+i;if(water[k]>9)continue;const q=nearest(bar,x,y);if(q.d>2.6)continue;
    z[k]=lerp(z[k],q.row[2]+(fbm(x*.8,y*.8,2,59)-.5)*.12,1-smooth(q.d,.95,2.5));
  }
  // Keep the inn's own ground.
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=X(i),y=Y(j),d=Math.hypot(x-YARD.x,y-YARD.y),k=j*nx+i,q=1-smooth(d,YARD.keep,YARD.keep+YARD.blend);
    if(q>0)z[k]=lerp(z[k],old(x,y),q);
  }
  // Ease single-cell spikes, never the trail or the yard.
  for(let pass=0;pass<2;pass++){const src=Float64Array.from(z);
    for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i;if(trail[k]<1.2||Math.hypot(X(i)-YARD.x,Y(j)-YARD.y)<YARD.keep)continue;
      const m=(src[k-1]+src[k+1]+src[k-nx]+src[k+nx])/4,e=src[k]-m;if(Math.abs(e)>.55)z[k]=src[k]-(e-Math.sign(e)*.55)*.8;}}
  // Bridge heads need one level sill the full width of the deck.
  const decks=BRIDGES.map(b=>({...b,start:b.start??byName[b.from].at.slice(0,2),end:b.end??byName[b.to].at.slice(0,2),z:b.from?byName[b.from].at[2]:-3.0}));
  for(const b of decks){
    const L=Math.hypot(b.end[0]-b.start[0],b.end[1]-b.start[1]),u=[(b.end[0]-b.start[0])/L,(b.end[1]-b.start[1])/L];
    for(const [e,sgn] of [[b.start,-1],[b.end,1]])for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const dx=X(i)-e[0],dy=Y(j)-e[1],a=(dx*u[0]+dy*u[1])*sgn,c=Math.abs(dx*-u[1]+dy*u[0]),k=j*nx+i;
      if(a>-1.7&&a<2.6&&c<b.width/2+1.7){z[k]=b.z;continue;}
      // A worn ramp leads on to the sill from the land side.
      const d=Math.hypot(Math.max(0,a-2.6),Math.max(0,c-b.width/2-1.7));
      if(a>.2&&d<4.6&&Math.abs(z[k]-b.z)<1.9)z[k]=lerp(b.z,z[k],smooth(d,-.8,4.6));
    }
    // and nothing may rise into the deck
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const dx=X(i)-b.start[0],dy=Y(j)-b.start[1],a=dx*u[0]+dy*u[1],c=Math.abs(dx*-u[1]+dy*u[0]),k=j*nx+i;
      if(a>1.7&&a<L-1.7&&c<b.width/2+1.3)z[k]=Math.min(z[k],b.z-.42-.55*Math.min(1,Math.min(a-1.7,L-1.7-a)));
    }
  }
  // Every pool holds its own level: a rim all round, one low sill downstream.
  const pools={};
  for(const p of POOLS){
    const end=nearest(stream,...p.sill),first=nearest(stream,...p.at),wet=new Set();
    // Metres along the water, so the sill has one real thickness.
    const long=[0];for(let i=1;i<stream.length;i++)long.push(long[i-1]+Math.hypot(stream[i][0]-stream[i-1][0],stream[i][1]-stream[i-1][1]));
    const metre=n=>lerp(long[n.i-1],long[n.i],n.t),stop=metre(end),from=metre(first);
    const near=new Map(),part=k=>{let n=near.get(k);if(!n){n=nearest(stream,X(k%nx),Y((k/nx)|0));n.m=metre(n);near.set(k,n);}return n;};
    const reach=[];
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i;if(water[k]>9)continue;const n=part(k);if(n.m>from-28&&n.m<stop+5)reach.push(k);}
    for(const k of reach){const n=part(k),m=n.m-stop,half=n.row[3];
      if(m>-2.2&&m<=-.7&&n.d<half)z[k]=Math.min(z[k],p.level-.16);
      else if(Math.abs(m)<=.7)z[k]=n.d<half*.72?p.level-.035:Math.max(z[k],p.level+.10);
      else if(m>.7&&m<4&&n.d<half+1.6)z[k]=Math.min(z[k],p.level-.18-.16*(m-.7));}
    const start=reach.reduce((b,k)=>Math.hypot(X(k%nx)-p.at[0],Y((k/nx)|0)-p.at[1])<Math.hypot(X(b%nx)-p.at[0],Y((b/nx)|0)-p.at[1])?k:b);
    const allowed=new Set(reach),queue=[start];wet.add(start);
    while(queue.length){const k=queue.pop();
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const q=k+b*nx+a;
        if(wet.has(q)||!allowed.has(q)||z[q]>=p.level-.02||part(q).m>stop-.7||part(q).d>part(q).row[3]+3.2)continue;wet.add(q);queue.push(q);}}
    for(const k of wet)for(const a of [-1,0,1])for(const b of [-1,0,1]){const q=k+b*nx+a;
      if(!wet.has(q)&&!(Math.abs(part(q).m-stop)<=.7&&part(q).d<part(q).row[3]*.72))z[q]=Math.max(z[q],p.level+.10);}
    const cells=new Set();
    for(const k of wet)for(const [a,b] of [[0,0],[-1,0],[0,-1],[-1,-1]])cells.add((((k/nx)|0)+b)*w+k%nx+a);
    // The lip is one row of vertices; the very next row is already falling.
    const corner=new Set();for(const c of cells){const i=c%w,j=(c/w)|0;for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]])corner.add((j+b)*nx+i+a);}
    for(const k of reach){const n=part(k),m=n.m-stop;if(wet.has(k)||m<-.9||m>4.5)continue;
      if(corner.has(k))z[k]=n.d<n.row[3]*.8?p.level-.035:Math.max(z[k],p.level+.10);
      else if(n.d<n.row[3]+1.6)z[k]=Math.min(z[k],p.level-.22-.16*Math.max(0,m));}
    pools[p.id]=[...cells].sort((a,b)=>a-b).map(k=>[k%w,(k/w)|0]);
  }
  const at=(x,y)=>{const u=clamp((x-ox)/cell,0,w-1e-6),v=clamp((y-oy)/cell,0,h-1e-6),i=u|0,j=v|0,f=u-i,g=v-j,k=j*nx+i;return lerp(lerp(z[k],z[k+1],f),lerp(z[k+nx],z[k+nx+1],f),g);};
  return {z,trail,water,chute,pools,at,nx,ny,X,Y,climb,walk,look,stream,decks,slope:(i,j)=>slope(z,i,j),slopeAt:(x,y)=>Math.hypot(at(x+.5,y)-at(x-.5,y),at(x,y+.5)-at(x,y-.5))};
}
