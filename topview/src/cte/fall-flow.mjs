import {sampleFeature,conformCut} from './adaptive-features.mjs';
import {edgeAt,faceAt,wetPolygon,referenceIndex} from './water.mjs';

const eps=1e-7;
const xyz=p=>p.slice(0,3).map(v=>Math.round(v*1e7)).join(',');
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const unit=(x,y)=>{const d=Math.hypot(x,y)||1;return [x/d,y/d];};
export const streamSeed=id=>Array.from(id).reduce((s,c)=>(s*33+c.charCodeAt(0))&65535,0)/65536;

// Queue order in the drainage solver is not lateral distance. Walk each
// directed strand, sharing its station, normal and offset at every join.
function rails(spans){
  const nodes=new Map(),edges=[];
  function node(p){
    const key=xyz(p);
    if(!nodes.has(key))nodes.set(key,{p,in:[],out:[],drop:Infinity,x:0,y:0});
    return nodes.get(key);
  }
  for(const span of spans){
    const [a,b]=span.top.map(node),edge={a,b,span,width:length(a.p,b.p)};
    edges.push(edge);a.out.push(edge);b.in.push(edge);
    for(const [i,n] of [a,b].entries()){
      n.drop=Math.min(n.drop,n.p[2]-span.bottom[i][2]);
      n.x+=span.flow[0];n.y+=span.flow[1];
    }
  }
  let station=0;
  for(let edge of [...edges.filter(e=>!e.a.in.length),...edges]){
    while(edge&&edge.u===undefined){
      edge.u=station;station+=edge.width;
      edge=edge.b.out.length===1?edge.b.out[0]:null;
    }
  }
  return {nodes:[...nodes.values()],edges};
}

// Multi-source shortest wet paths. Clipped corners are linked only through
// an actual wet shared edge, never through rock, a dry point or another fan.
export function upstreamField(geometry,hydrology){
  const values=new Map();
  for(const basin of hydrology.water){
    const outlets=hydrology.outlets.filter(o=>o.from===basin.id);
    const drops=hydrology.falls.filter(f=>outlets.some(o=>o.id===f.id));
    if(!drops.length||!basin.halves)continue;
    const vertices=new Map(),faces=new Map(),queue=[];
    for(const ref of basin.halves){
      const i=referenceIndex(geometry,ref),points=wetPolygon(faceAt(geometry,i),basin.level);
      const nodes=points.map(p=>({p,i,d:Infinity,links:[]}));
      for(const n of nodes){
        const k=xyz(n.p);
        if(!vertices.has(k))vertices.set(k,[]);
        vertices.get(k).push(n);
        if(n.p[3]>eps)for(const m of nodes)if(m!==n)n.links.push(m);
      }
      faces.set(i,nodes);
    }
    for(const [i,nodes] of faces)for(let j=0;j<3;j++){
      const edge=edgeAt(geometry,i,j),others=faces.get(edge.index);
      if(edge.cliff||!others)continue;
      for(const n of nodes)if(n.p[3]>eps)for(const m of others)
        if(length(m.p,n.p)<eps)n.links.push(m);
    }
    for(const fall of drops){
      const seed=streamSeed(fall.id);
      const {edges}=rails(fall.spans);
      for(const {a,b,u,width,span} of edges)for(const [n,station] of [[a,u],[b,u+width]]){
        const flow=unit(n.x,n.y);
        for(const v of vertices.get(xyz(n.p))??[]){
          if(v.d===0)continue;
          Object.assign(v,{d:0,flow,station,seed,id:fall.id,origin:n.p,axis:span.flow});
          queue.push(v);
        }
      }
    }
    const range=5*geometry.grid.cellMeters;
    // Bounded relaxation. Zero-length links identify duplicates across
    // adjacent half faces. Only strictly shorter paths re-enter the queue.
    for(let i=0;i<queue.length;i++){
      const v=queue[i];
      for(const next of v.links){
        const step=length(v.p,next.p),d=v.d+step;
        if(d>=range||d>=next.d-eps)continue;
        const flow=step<eps?v.flow:unit((v.p[0]-next.p[0])/step+v.flow[0],(v.p[1]-next.p[1])/step+v.flow[1]);
        Object.assign(next,{d,flow,station:v.station,seed:v.seed,id:v.id,origin:v.origin,axis:v.axis});
        queue.push(next);
      }
    }
    for(const [key,rows] of vertices)for(const n of rows){
      if(!Number.isFinite(n.d))continue;
      const f=1-n.d/range,depth=Math.min(1,n.p[3]/.36);
      const gain=f*f*(.45+.55*depth);
      const across=n.station+(n.p[1]-n.origin[1])*n.axis[0]-(n.p[0]-n.origin[0])*n.axis[1];
      values.set(n.i+'/'+key,{flow:n.flow,speed:1.6*gain,roughness:.86*gain,
        ribbon:[across,-n.d,n.seed],reach:n.id});
    }
  }
  return (half,p)=>values.get(half+'/'+xyz(p));
}

// Clip the final footprint against the actual wet triangles. Each interval
// on one triangle has a linear water level even in a sloping channel.
const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
function crossing([a,b,c],p,q){
  const area=(u,v,w)=>(v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0]);
  const det=area(a,b,c);
  if(Math.abs(det)<1e-12)return;
  const bary=v=>[area(v,b,c)/det,area(v,c,a)/det,area(v,a,b)/det];
  const left=bary(p),right=bary(q);
  let lo=0,hi=1;
  for(let i=0;i<3;i++){
    const u=left[i],v=right[i];
    if(u< -eps&&v< -eps)return;
    if(u< -eps)lo=Math.max(lo,u/(u-v));
    if(v< -eps)hi=Math.min(hi,u/(u-v));
  }
  if(hi-lo<=eps)return;
  const z=w=>a[2]*w[0]+b[2]*w[1]+c[2]*w[2];
  const x=z(left),y=z(right);
  return {lo,hi,at:t=>x+t*(y-x)};
}

// Sparse local broad phase. Filter against the complete column, including
// embedded and independent rock. A connector owns its deck footprint even
// before the footing index is built.
export function fallDomain(falls,geometry,pool,collision,structures,reach=0){
  // A thrown fall (curvedSheet `thrown`) lands up to `reach` metres from its lip.
  const bins=new Map(),m=geometry.grid.cellMeters,pad=m+Math.max(0,reach);
  function visit(x,y,u,v,fn){
    for(let i=Math.floor(x/m);i<=Math.floor(u/m);i++)
      for(let j=Math.floor(y/m);j<=Math.floor(v/m);j++)fn(i+','+j);
  }
  const region=([a,b],fn)=>visit(Math.min(a[0],b[0])-pad,Math.min(a[1],b[1])-pad,
    Math.max(a[0],b[0])+pad,Math.max(a[1],b[1])+pad,fn);
  for(const fall of falls)for(const span of fall.spans)region(span.top,k=>bins.set(k,[]));
  for(const row of pool){
    const [a,b,c]=row.points;
    visit(Math.min(a[0],b[0],c[0]),Math.min(a[1],b[1],c[1]),Math.max(a[0],b[0],c[0]),Math.max(a[1],b[1],c[1]),k=>bins.get(k)?.push(row));
  }
  for(const {kind,points:p} of collision.values()){
    if(kind!=='terrainBody'&&kind!=='ground'&&kind!=='cliff')continue;
    for(let i=0;i<p.length;i+=9){
      const x=Math.min(p[i],p[i+3],p[i+6]),u=Math.max(p[i],p[i+3],p[i+6]);
      const y=Math.min(p[i+1],p[i+4],p[i+7]),v=Math.max(p[i+1],p[i+4],p[i+7]);
      let row;
      visit(x,y,u,v,k=>{
        if(!bins.has(k))return;
        row??={solid:true,kind,points:[p.slice(i,i+3),p.slice(i+3,i+6),p.slice(i+6,i+9)]};
        bins.get(k).push(row);
      });
    }
  }
  return span=>{
    const rows=new Set();
    region(span.top,k=>bins.get(k)?.forEach(r=>rows.add(r)));
    return {rows:[...rows],structures};
  };
}

// Project both polygons onto each edge normal. This also catches a
// vertical rock face or a narrow overhang between the lip and the tail.
function overlap(a,b){
  for(const poly of [a,b])for(const [i,p] of poly.entries()){
    const q=poly[(i+1)%poly.length],x=p[1]-q[1],y=q[0]-p[0];
    const scale=Math.hypot(x,y);
    if(scale<eps)continue;
    const project=v=>((v[0]-p[0])*x+(v[1]-p[1])*y)/scale;
    const u=a.map(project),v=b.map(project);
    if(Math.min(...u)>=Math.max(...v)-eps||Math.min(...v)>=Math.max(...u)-eps)return false;
  }
  return true;
}

function blocked(edge){
  const {a,b,domain,span:{top}}=edge;
  const p=[a.p[0]+a.dx,a.p[1]+a.dy],q=[b.p[0]+b.dx,b.p[1]+b.dy];
  const footprint=[a.p,b.p,q,p];
  const near=Math.min(...edge.stops.map(x=>x[2])),high=Math.max(...top.map(x=>x[2]));
  for(const {kind,start,end,width} of domain.structures){
    if(kind==='waterfall'||!start||!end)continue;
    const [x,y]=unit(end[0]-start[0],end[1]-start[1]),len=length(start,end);
    const corner=(u,v)=>[start[0]+x*u-y*v,start[1]+y*u+x*v];
    if(overlap(footprint,[corner(0,-width/2),corner(len,-width/2),corner(len,width/2),corner(0,width/2)]))return true;
  }
  for(const {solid,kind,points} of domain.rows){
    if(!solid||points.every(v=>v[2]<=near+eps)||points.every(v=>v[2]>=high+eps))continue;
    if((kind==='terrainBody'||kind==='cliff')&&overlap(footprint,points))return true;
    const hit=crossing(points,p,q);
    if(!hit)continue;
    for(const t of [hit.lo,hit.hi]){
      const z=hit.at(t);
      const i=edge.stops.findIndex((s,i)=>i&&s[3]>=t-eps);
      const l=edge.stops[i-1],r=edge.stops[i];
      const level=l[2]+(r[2]-l[2])*(t-l[3])/(r[3]-l[3]);
      if(z>level+eps&&z<high+eps)return true;
    }
  }
  return false;
}

function landing(edge){
  const {a,b,domain,span:{top,bottom,impact}}=edge;
  const p=[a.p[0]+a.dx,a.p[1]+a.dy],q=[b.p[0]+b.dx,b.p[1]+b.dy];
  const parts=[];
  if(domain&&impact!==false)for(const {solid,points} of domain.rows){
    if(solid)continue;
    const hit=crossing(points,p,q);
    if(hit)parts.push(hit);
  }
  const cuts=[...new Set([0,1,...parts.flatMap(r=>[r.lo,r.hi])])].sort((a,b)=>a-b);
  const stops=[];
  const point=(t,z)=>[...lerp(p,q,t),z,t];
  for(let i=1;i<cuts.length;i++){
    const l=cuts[i-1],r=cuts[i],mid=(l+r)/2;
    if(r-l<eps)continue;
    const level=lerp(bottom[0],bottom[1],mid)[2],crest=lerp(top[0],top[1],mid)[2];
    const row=parts.filter(s=>s.lo<=mid&&s.hi>=mid&&s.at(mid)<crest-eps)
      .sort((u,v)=>Math.abs(u.at(mid)-level)-Math.abs(v.at(mid)-level))[0];
    if(!row&&domain&&impact!==false)return;
    const at=t=>row?row.at(t):lerp(bottom[0],bottom[1],t)[2];
    if(stops.length&&Math.abs(stops.at(-1)[2]-at(l))>1e-5)return;
    if(!stops.length)stops.push(point(l,at(l)));
    if(at(l)>lerp(top[0],top[1],l)[2]+eps||at(r)>lerp(top[0],top[1],r)[2]+eps)return;
    const end=point(r,at(r));
    if(stops.length>=2){
      const [u,v]=stops.slice(-2);
      if(Math.abs(lerp(u,end,(v[3]-u[3])/(r-u[3]))[2]-v[2])<eps)stops.pop();
    }
    stops.push(end);
  }
  return stops;
}

export function curvedSheet(fall,geometry,opening,domain,thrown){
  const {nodes,edges}=rails(fall.spans),m=geometry.grid.cellMeters;
  const roof=opening?.fallId===fall.id?opening.bounds[5]:-Infinity;
  // Default: a short lip curl, then a vertical sheet. An authored throw follows
  // a ballistic arc over the whole drop and lands that far from the cliff foot.
  const ballistic=thrown>0&&!Number.isFinite(roof);
  // A thrown sheet leaves the lip as one body along the fall's mean direction.
  const mean=unit(nodes.reduce((s,n)=>s+n.x,0),nodes.reduce((s,n)=>s+n.y,0));
  for(const n of nodes){
    const [dx,dy]=ballistic?mean:unit(n.x,n.y);
    n.depth=ballistic?n.drop:Math.max(0,Math.min(n.drop*.45,.85*m,n.p[2]-roof-.02));
    const opposing=[...n.in,...n.out].some(({span:{flow}})=>dx*flow[0]+dy*flow[1]<-eps);
    const r=opposing?0:ballistic?thrown:Math.min(.32*m,n.depth*.48);
    n.dx=r*dx;n.dy=r*dy;
  }
  for(const e of edges)e.domain=domain?.(e.span);
  // Reduce reach at the source, never bend a rail back towards the cliff.
  for(let pass=0;pass<=6;pass++){
    const reduce=new Set();
    for(const e of edges){
      const {a,b,width}=e;
      e.stops=landing(e);
      if(Math.hypot(a.dx-b.dx,a.dy-b.dy)>width*.65||!e.stops||e.domain&&blocked(e)){
        for(const n of [a,b])if(n.dx||n.dy)reduce.add(n);
      }
    }
    if(!reduce.size)break;
    for(const n of reduce){n.dx*=pass>=5?0:.5;n.dy*=pass>=5?0:.5;}
  }
  function point(n,t){
    const k=ballistic?t:t*(2-t);
    return [n.p[0]+n.dx*k,n.p[1]+n.dy*k,n.p[2]-n.depth*t*t];
  }
  const samples=sampleFeature(t=>nodes.map(n=>point(n,t)),[0,1/16,1]);
  for(const [i,n] of nodes.entries()){
    let distance=0,prev;
    n.path=[];
    for(const sample of samples){
      const p=sample.rails[i];
      if(prev)distance+=Math.hypot(length(p,prev),p[2]-prev[2]);
      n.path.push([...p,distance]);prev=p;
    }
  }
  const rows=[],impacts=[];
  for(const {a,b,span:{bottom,impact},u,width,stops} of edges){
    const path=(n,s)=>n.path.map(([x,y,z,v])=>[x,y,z,s,v]);
    const left=path(a,u),right=path(b,u+width);
    for(let i=1;i<left.length;i++){
      const p=left[i-1],q=right[i-1],r=right[i],s=left[i];
      if(q[2]-r[2]>eps)rows.push({points:[p,q,r]});
      if(p[2]-s[2]>eps)rows.push({points:[p,r,s]});
    }
    const start=rows.length;
    const l=left.at(-1),r=right.at(-1);
    // A dry, unprojectable edge has already exhausted its reach.
    // Keep the authored bed contact but never spray across a gap.
    const rail=stops??bottom.map(([x,y,z],i)=>[x,y,z,i]);
    for(let i=1;i<rail.length;i++){
      const ends=rail.slice(i-1,i+1);
      const [p,q]=ends.map(v=>lerp(l,r,v[3]));
      const [s,t]=ends.map(([x,y,z],j)=>{
        const from=j?q:p;
        return [x,y,z,from[3],from[4]+from[2]-z];
      });
      if(q[2]-t[2]>eps)rows.push({points:[p,q,t]});
      if(p[2]-s[2]>eps)rows.push({points:[p,t,s]});
      const [x,y,z]=lerp(s,t,.5),mid=(ends[0][3]+ends[1][3])/2;
      const drop=lerp(a.p,b.p,mid)[2]-z;
      if(stops&&impact!==false&&drop>.17){
        const flow=unit(t[1]-s[1],s[0]-t[0]);
        if(flow[0]*(a.x+b.x)+flow[1]*(a.y+b.y)<0){flow[0]*=-1;flow[1]*=-1;}
        impacts.push({x,y,z,width:length(s,t),drop,flow});
      }
    }
    // Cut in source coordinates, carrying displaced positions and UVs
    // through the same interpolation. The fixed recess stays in the rock.
    if(Number.isFinite(roof))for(let i=start;i<rows.length;i++){
      rows[i].chart=rows[i].points.map(([x,y,z,s,v])=>{
        const [cx,cy]=lerp(a.p,b.p,(s-u)/width);
        return [cx,cy,z,x,y,s,v];
      });
    }
  }
  const {id,auto}=fall;
  const visual={id,auto,impacts,stream:id,curtain:[],uv:[]};
  let parts=[visual],pieces=rows.map(r=>({...r,part:visual}));
  if(opening?.fallId===id){
    const window={id:'waterfall-window',auto,stream:id,ritualWindow:true,impacts:[],curtain:[],uv:[]};
    parts.push(window);
    pieces=rows.flatMap(({points,chart})=>{
      if(!chart)return [{points,part:visual}];
      const {outside,inside}=opening.cut(chart);
      const emit=part=>tri=>({points:tri.map(([,,z,x,y,u,v])=>[x,y,z,u,v]),part});
      return [...outside.map(emit(visual)),...inside.map(emit(window))];
    });
    const [x,y,z]=opening.target;
    visual.target={x,y,z};
    const [x0,y0,,x1,y1]=opening.bounds;
    pieces=conformCut(pieces,[x0-m,y0-m,x1+m,y1+m]);
    if(!pieces.some(p=>p.part===window))throw Error('Ritual aperture misses the compiled waterfall');
  }
  return {parts,pieces};
}
