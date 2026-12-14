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

// Look into the neighbouring terrain at the scale of the proposed bend.
// A shallow step or opposite bank shortens the nose. The sheet returns to
// its authored wall above the aperture, leaving the landing rail unchanged.
function clearance(geometry,[x,y,z],dx,dy,radius,depth){
  const {origin,cellMeters:m}=geometry.grid;
  for(const f of [.25,.5,.75,1]){
    const u=x+dx*radius*f,v=y+dy*radius*f;
    const i=Math.floor((u-origin[0])/m),j=Math.floor((v-origin[1])/m);
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
      for(const [p,q,r] of geometry.cells[geometry.cell(a,b)]??[]){
        const area=(x,y)=> (x[0]-u)*(y[1]-v)-(x[1]-v)*(y[0]-u);
        const h=area(q,r),k=area(r,p),l=area(p,q);
        if(Math.min(h,k,l)<-eps)continue;
        if((h*p[2]+k*q[2]+l*r[2])/(h+k+l)>z-depth)return radius*(f-.25);
      }
    }
  }
  return radius;
}

export function curvedSheet(fall,geometry,opening){
  const {nodes,edges}=rails(fall.spans),m=geometry.grid.cellMeters;
  const roof=opening?.fallId===fall.id?opening.bounds[5]:-Infinity;
  for(const n of nodes){
    const [dx,dy]=unit(n.x,n.y);
    n.depth=Math.max(0,Math.min(n.drop*.55,1.85*m,n.p[2]-roof-.02));
    const limit=Math.min(.32*m,n.depth*.18);
    const r=n.depth>.04?clearance(geometry,n.p,dx,dy,limit,n.depth):0;
    n.dx=r*dx;n.dy=r*dy;
  }
  // Prevent converging normals folding the strip over a short partial end.
  for(const {a,b,width} of edges){
    const d=Math.hypot(a.dx-b.dx,a.dy-b.dy);
    if(d>width*.65)for(const n of [a,b]){
      n.dx*=width*.65/d;n.dy*=width*.65/d;
    }
  }
  function point(n,t){
    const k=6.75*t*(1-t)**2;
    return [n.p[0]+n.dx*k,n.p[1]+n.dy*k,n.p[2]-n.depth*t*t];
  }
  const samples=sampleFeature(t=>nodes.map(n=>point(n,t)),[0,1/16,1/3,1]);
  for(const [i,n] of nodes.entries()){
    let distance=0,prev;
    n.path=[];
    for(const sample of samples){
      const p=sample.rails[i];
      if(prev)distance+=Math.hypot(length(p,prev),p[2]-prev[2]);
      n.path.push([...p,distance]);prev=p;
    }
  }
  const rows=[];
  for(const {a,b,span:{bottom},u,width} of edges){
    const path=(n,i,s)=>{
      const end=bottom[i],prev=n.path.at(-1);
      return [...n.path,[...end.slice(0,3),prev[3]+prev[2]-end[2]]].map(([x,y,z,v])=>[x,y,z,s,v]);
    };
    const left=path(a,0,u),right=path(b,1,u+width);
    for(let i=1;i<left.length;i++){
      const p=left[i-1],q=right[i-1],r=right[i],s=left[i];
      if(q[2]-r[2]>eps)rows.push({points:[p,q,r]});
      if(p[2]-s[2]>eps)rows.push({points:[p,r,s]});
    }
  }
  const {id,auto,impacts}=fall;
  const visual={id,auto,impacts,stream:id,curtain:[],uv:[]};
  let parts=[visual],pieces=rows.map(r=>({...r,part:visual}));
  if(opening?.fallId===id){
    const window={id:'waterfall-window',auto,stream:id,ritualWindow:true,impacts:[],curtain:[],uv:[]};
    parts.push(window);
    pieces=rows.flatMap(({points})=>{
      const {outside,inside}=opening.cut(points);
      return [...outside.map(points=>({points,part:visual})),...inside.map(points=>({points,part:window}))];
    });
    const [x,y,z]=opening.target;
    visual.target={x,y,z};
    const [x0,y0,,x1,y1]=opening.bounds;
    pieces=conformCut(pieces,[x0,y0,x1,y1]);
    if(!pieces.some(p=>p.part===window))throw Error('Ritual aperture misses the compiled waterfall');
  }
  return {parts,pieces};
}
