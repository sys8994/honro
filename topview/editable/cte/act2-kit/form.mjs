// Pure shapes: noise, curves, distance, the smooth surface through hand-set points.
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
/** 0 at a, 1 at b (b may be the smaller one). */
export const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export const round=(v,n=3)=>+v.toFixed(n);
export const hash=(i,j=0,s=0)=>{let h=Math.imul(i|0,374761393)^Math.imul(j|0,668265263)^Math.imul(s|0,2147483647);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,2246822519);return ((h^h>>>13)>>>0)/4294967296;};
export const seedOf=text=>{let h=2166136261;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
export function noise(x,y,s=0){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
  return lerp(lerp(hash(i,j,s),hash(i+1,j,s),u),lerp(hash(i,j+1,s),hash(i+1,j+1,s),u),v);}
/** 0..1, mean about .5. */
export function fbm(x,y,octaves=4,s=0){let a=.5,t=0,n=0;for(let k=0;k<octaves;k++){t+=a*noise(x,y,s+k*17);n+=a;a*=.5;x=x*2.03+11.3;y=y*2.03-7.7;}return t/n;}
/** 0..1 with sharp crests: ribs, arêtes, hanging blades. */
export const ridged=(x,y,octaves=3,s=0)=>1-Math.abs(2*fbm(x,y,octaves,s)-1);
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
export const smax=(a,b,k)=>-smin(-a,-b,k);

/** Smooth line through [x,y,...] rows; every further column runs along monotone. */
export function curve(points,step=.8){
  const out=[],P=points,n=P.length;
  for(let i=0;i<n-1;i++){
    const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(n-1,i+2)],len=Math.hypot(c[0]-b[0],c[1]-b[1]),k=Math.max(1,Math.round(len/step));
    for(let j=0;j<k;j++){
      const t=j/k,t2=t*t,t3=t2*t;
      const xy=[0,1].map(q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t2+(3*b[q]-a[q]-3*c[q]+d[q])*t3));
      out.push([...xy,...b.slice(2).map((v,q)=>lerp(v,c[q+2],t))]);
    }
  }
  out.push(P[n-1].slice());return out;
}
/** Nearest place on a polyline: d, row (interpolated), s (index), m (metres along), side (+ left of travel, y down). */
export function nearest(line,x,y){
  let best={d:Infinity},m=0;
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy||1,t=clamp(((x-a[0])*dx+(y-a[1])*dy)/l);
    const d=Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t);
    if(d<best.d)best={d,i,t,s:i-1+t,m:m+Math.sqrt(l)*t,side:Math.sign((x-a[0])*dy-(y-a[1])*dx)||1,dir:[dx,dy]};
    m+=Math.sqrt(l);
  }
  const a=line[best.i-1]??line[0],b=line[best.i]??line[0];
  best.row=a.map((v,q)=>lerp(v,b[q],best.t??0));best.total=m;return best;
}
/** Signed distance to a closed polygon, negative inside. */
export function polygonDistance(points,x,y){
  let d=Infinity,inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [ax,ay]=points[j],[bx,by]=points[i],dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1));
    d=Math.min(d,Math.hypot(x-ax-dx*t,y-ay-dy*t));
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside?-d:d;
}
/** One signed distance for a footprint: [x,y,r] discs and {line:[[x,y,r],...]} runs or {polygon} joined softly. */
export function footprint(parts,soft=6){
  const rows=(Array.isArray(parts)?parts:[parts]).map(p=>Array.isArray(p)?{disc:p}:p.line?{line:curve(p.line,1.6)}:p.polygon?{polygon:p.polygon}:p);
  return (x,y)=>{
    let d=Infinity;
    for(const p of rows){
      let e;
      if(p.disc)e=Math.hypot((x-p.disc[0])/(p.disc[3]??1),y-p.disc[1])-p.disc[2];
      else if(p.line){const q=nearest(p.line,x,y);e=q.d-q.row[2];}
      else e=polygonDistance(p.polygon,x,y);
      d=d===Infinity?e:smin(d,e,soft);
    }
    return d;
  };
}
/** Thin plate through hand-set [x,y,z] points. */
export function plate(points,stiff=.0006){
  const n=points.length,N=n+3,A=Array.from({length:N},()=>new Float64Array(N+1)),phi=r2=>r2<1e-9?0:.5*r2*Math.log(r2);
  if(n<3){const z=points.reduce((s,p)=>s+p[2],0)/(n||1);return ()=>z;}
  for(let i=0;i<n;i++){
    for(let j=0;j<n;j++){const dx=(points[i][0]-points[j][0])/40,dy=(points[i][1]-points[j][1])/40;A[i][j]=phi(dx*dx+dy*dy)+(i===j?stiff:0);}
    A[i][n]=A[n][i]=1;A[i][n+1]=A[n+1][i]=points[i][0]/40;A[i][n+2]=A[n+2][i]=points[i][1]/40;A[i][N]=points[i][2];
  }
  for(let c=0;c<N;c++){
    let p=c;for(let r=c+1;r<N;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;
    [A[c],A[p]]=[A[p],A[c]];const d=A[c][c];
    if(Math.abs(d)<1e-12)throw Error('mass 점이 한 줄로 놓였습니다. 옆으로 벌린 점을 더하세요.');
    for(let r=c+1;r<N;r++){const f=A[r][c]/d;if(f)for(let k=c;k<=N;k++)A[r][k]-=f*A[c][k];}
  }
  const w=new Float64Array(N);
  for(let c=N-1;c>=0;c--){let s=A[c][N];for(let k=c+1;k<N;k++)s-=A[c][k]*w[k];w[c]=s/A[c][c];}
  return (x,y)=>{let s=w[n]+w[n+1]*x/40+w[n+2]*y/40;for(let i=0;i<n;i++){const dx=(x-points[i][0])/40,dy=(y-points[i][1])/40;s+=w[i]*phi(dx*dx+dy*dy);}return s;};
}
