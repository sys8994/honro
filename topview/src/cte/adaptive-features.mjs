import {adaptivePolicy as P} from './adaptive-mesh.mjs';

const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const key=p=>p[0]+','+p[1];

// Continuous recipe. All rails (bed on each side, wall, wet surfaces and
// curtain) use the same parameter breaks. Hard corners split the domain.
export function sampleFeature(evaluate,breaks=[0,1]){
  const points=[];
  function split(a,b,u,v,depth){
    const mid=(a+b)/2,m=evaluate(mid);
    const samples=[evaluate((a+mid)/2),m,evaluate((mid+b)/2)];
    const fine=u.every((p,i)=>length(p,v[i])<=P.maxEdge&&samples.every((s,j)=>{
      const q=mix(p,v[i],(j+1)/4);
      return Math.hypot(...q.map((x,k)=>x-s[i][k]))<=P.curve;
    }));
    if(fine){points.push({t:a,rails:u});return;}
    if(depth===16)throw Error('Unresolved continuous CTE feature');
    split(a,mid,u,m,depth+1);
    split(mid,b,m,v,depth+1);
  }
  for(let i=1;i<breaks.length;i++){
    const a=breaks[i-1],b=breaks[i];
    if(!(b>a))throw Error('Unordered feature parameters');
    split(a,b,evaluate(a),evaluate(b),0);
  }
  points.push({t:breaks.at(-1),rails:evaluate(breaks.at(-1))});
  return points;
}

// Each pair is an oriented constraint strip, not a smoothed heightfield.
// A shared rail index is the same vertex on both incident surfaces.
export function featureStrips(samples,pairs){
  const rows=[];
  for(let i=1;i<samples.length;i++){
    const a=samples[i-1].rails,b=samples[i].rails;
    for(const [tag,left,right] of pairs){
      rows.push({points:[a[left],b[left],b[right]],tag},{points:[a[left],b[right],a[right]],tag});
    }
  }
  return rows;
}

// Walk undirected edge chains. Stop at every junction. Preserve closed or
// ambiguous paths, independent of the order of hydrology's tracing queue.
export function featureChains(segments){
  const graph=new Map(),unused=new Set(segments);
  for(const s of segments)for(const p of [s.start,s.end]){
    if(!graph.has(key(p)))graph.set(key(p),[]);
    graph.get(key(p)).push(s);
  }
  const chains=[];
  for(const k of [...graph.keys()].sort()){
    const incident=graph.get(k);
    if(incident.length===2)continue;
    const other=s=>key(s.start)===k?key(s.end):key(s.start);
    incident.sort((a,b)=>other(a)<other(b)?-1:other(a)>other(b)?1:0);
    for(const first of incident){
      if(!unused.has(first))continue;
      let at=k,s=first;
      const chain=[];
      while(s&&unused.delete(s)){
        const forward=key(s.start)===at;
        if(!chain.length)chain.push(forward?s.start:s.end);
        const end=forward?s.end:s.start;
        chain.push(end);at=key(end);
        const next=graph.get(at);
        s=next.length===2?next.find(e=>unused.has(e)):null;
      }
      chains.push(chain);
    }
  }
  return {chains,ambiguousLength:[...unused].reduce((n,s)=>n+length(s.start,s.end),0)};
}

// Bounded digital-line recovery. Require a monotone run with repeated
// alternating steps. A solitary right angle is insufficient evidence.
// Split at the worst residual if a single chord cannot fit the run.
export function reconstructChain(points,cell,fixed=()=>false){
  const fit=points.slice(),diagnostics=[];
  function visit(i,j){
    const a=points[i],b=points[j],d=length(a,b);
    if(!d){
      const span=points.slice(i,j).reduce((sum,p,k)=>sum+length(p,points[i+k+1]),0);
      diagnostics.push({i,j,reason:'closed',span});return;
    }
    const dx=b[0]-a[0],dy=b[1]-a[1],nx=-dy/d,ny=dx/d;
    let turns=0,previous,span=0,max=0,cut,monotone=true;
    const values=[];
    for(let k=i+1;k<=j;k++){
      const p=points[k],q=points[k-1],x=p[0]-q[0],y=p[1]-q[1];
      const axis=Math.abs(x)>Math.abs(y)?0:1;
      if(Math.min(Math.abs(x),Math.abs(y))>1e-7||x*dx+y*dy<=0)monotone=false;
      if(previous!==undefined&&axis!==previous)turns++;
      previous=axis;span+=length(p,q);
      const r=(p[0]-a[0])*nx+(p[1]-a[1])*ny;
      values.push(r);
      if(Math.abs(r)>max){max=Math.abs(r);cut=k;}
    }
    if(j-i>=3&&max>P.legacyCells*cell&&cut>i&&cut<j){
      visit(i,cut);visit(cut,j);return;
    }
    const reason=!monotone?'ambiguous':turns<2?'straight or intentional corner':'digital line';
    diagnostics.push({i,j,reason,span});
    if(reason!=='digital line')return;
    // Centre the line in the digital band, keeping the endpoints fixed.
    const offset=(Math.min(0,...values)+Math.max(0,...values))/2;
    for(let k=i+1;k<j;k++){
      const p=points[k],delta=offset-values[k-i-1];
      if(Math.abs(delta)>P.legacyCells*cell)continue;
      fit[k]=[p[0]+nx*delta,p[1]+ny*delta,...p.slice(2)];
    }
  }
  let start=0;
  for(let i=1;i<points.length;i++)if(i===points.length-1||fixed(points[i],i)){
    visit(start,i);start=i;
  }
  return {fit,diagnostics};
}

// Boolean clipping can add an edge vertex to just one incident triangle.
// Conform both sides of the local cut, including interpolants (e.g. UV).
// Only inspect faces touching the opening, never the whole map.
export function conformCut(rows,box){
  const near=f=>!box||[0,1].every(i=>f.points.some(p=>p[i]>=box[i]-1e-8)&&f.points.some(p=>p[i]<=box[i+2]+1e-8));
  const local=rows.filter(near);
  const points=[...new Map(local.flatMap(f=>f.points.map(p=>[p.slice(0,3).join(','),p]))).values()];
  // Index only incident vertices. Wet banks and cliff chains can cross
  // many cells, but a single edge only needs its own XY neighbourhood.
  const bins=new Map();
  if(!box)for(const p of points){
    const k=Math.floor(p[0])+','+Math.floor(p[1]);
    if(!bins.has(k))bins.set(k,[]);
    bins.get(k).push(p);
  }
  function candidates([a,b,c]){
    if(box)return points;
    const nearby=[];
    const left=Math.floor(Math.min(a[0],b[0],c[0])-1e-8),right=Math.max(a[0],b[0],c[0])+1e-8;
    const top=Math.floor(Math.min(a[1],b[1],c[1])-1e-8),bottom=Math.max(a[1],b[1],c[1])+1e-8;
    for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++){
      const rows=bins.get(i+','+j);
      if(rows)nearby.push(...rows);
    }
    return nearby;
  }
  return rows.flatMap(f=>{
    if(!near(f))return [f];
    const pieces=[f];
    for(const p of candidates(f.points))for(let i=pieces.length-1;i>=0;i--){
      const face=pieces[i].points;
      for(let j=0;j<3;j++){
        const a=face[j],b=face[(j+1)%3],c=face[(j+2)%3];
        const k=[0,1,2].reduce((k,d)=>Math.abs(b[d]-a[d])>Math.abs(b[k]-a[k])?d:k,0);
        const t=(p[k]-a[k])/(b[k]-a[k]);
        if(!(t>1e-8&&t<1-1e-8)||[0,1,2].some(d=>Math.abs(a[d]+t*(b[d]-a[d])-p[d])>1e-8))continue;
        const v=[...p.slice(0,3),...mix(a,b,t).slice(3)];
        pieces.splice(i,1,{...f,points:[a,v,c]},{...f,points:[v,b,c]});
        break;
      }
    }
    return pieces;
  });
}
