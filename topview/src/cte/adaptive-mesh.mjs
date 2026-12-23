// Isolated CTE compiler primitives. Coordinates and all tolerances are world XYZ metres.
import {MAX_WALK_SLOPE} from './movement.mjs';

export const adaptivePolicy=Object.freeze({
  version:4, height:.05, groundError:.035, body:.015, normalDegrees:12, maxEdge:6, minQuality:.12,
  curve:.025, legacyCells:.75, maxRing:14, passes:8, clearance:.05
});
const P=adaptivePolicy,eps=1e-9;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=v=>Math.sqrt(dot(v,v));
const unit=v=>{const d=len(v);return v.map(x=>x/d);};
function area(a,b,c){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  return [y*w-z*v,z*u-x*w,x*v-y*u];
}
const distance=(a,b)=>len(sub(a,b));
// Strict separating-axis test in the edit plane, including the other
// triangle's axes. A shared edge/point alone is not an overlap.
function overlaps(a,b,n){
  function separates(t,u){
    for(let i=0;i<3;i++){
      const p=t[i],q=t[(i+1)%3],r=t[(i+2)%3];
      const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2];
      const l=n[1]*z-n[2]*y,m=n[2]*x-n[0]*z,h=n[0]*y-n[1]*x;
      if(l*l+m*m+h*h<eps*eps)continue;
      const project=v=>l*(v[0]-p[0])+m*(v[1]-p[1])+h*(v[2]-p[2]);
      const d=project(r),a=project(u[0]),b=project(u[1]),c=project(u[2]);
      if(Math.max(0,d)<=Math.min(a,b,c)+eps||Math.max(a,b,c)<=Math.min(0,d)+eps)return true;
    }
    return false;
  }
  return !separates(a,b)&&!separates(b,a);
}
const average=(a,b)=>a.map((x,i)=>(x+b[i])/2);
// map.mjs uses raw XY double area > EPS to mark an upward body face.
const normalClass=(n,z)=>z<=1e-7?0:n[2]>=Math.cos(MAX_WALK_SLOPE)?3:n[2]>.35?2:1;
const xy=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const vertical=[0,0,1];
function side(a,b,c,n){
  if(n===vertical)return xy(a,b,c);
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  return n[0]*(y*w-z*v)+n[1]*(z*u-x*w)+n[2]*(x*v-y*u);
}
function diagonal(poly,a,b,c,n){
  for(const f of a.faces)if(f.v[0]===c||f.v[1]===c||f.v[2]===c)return false;
  for(const p of poly){
    if(p===a||p===b||p===c)continue;
    if(side(c.p,a.p,p.p,n)>=-eps&&side(a.p,b.p,p.p,n)>=-eps&&side(b.p,c.p,p.p,n)>=-eps)return false;
  }
  return true;
}
const square=(a,b)=>{
  const x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2];
  return x*x+y*y+z*z;
};
const edge=(a,b)=>a<b?a+':'+b:b+':'+a;

// Only split an internal edge, always both sides, never move a sample off the
// actual surface. No invented micro relief on a source with no finer evaluator.
function refine(rows,diagnostics,body){
  // Ground is indexed and sampled in XY. Bisecting an already narrow
  // steep slope by its vertical drop alone does not shrink the footprint.
  const span=body?distance:(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(let pass=0;pass<16;pass++){
    const edges=new Map();
    for(const row of rows)for(let i=0;i<3;i++){
      const a=row.v[i],b=row.v[(i+1)%3],length=span(a.p,b.p);
      if(length<=P.maxEdge)continue;
      const key=edge(a.id,b.id);
      if(!edges.has(key))edges.set(key,{length,a,b,faces:[]});
      edges.get(key).faces.push(row);
    }
    // Longest-edge bisection on BOTH incident faces. If the longest
    // edge is a protected boundary, bisecting its spokes would converge
    // to an arbitrarily thin fan while never shortening that boundary.
    const pending=[...edges.values()].filter(e=>e.faces.length===2&&e.faces.every(f=>!f.fixed&&
      f.v.every((a,i)=>span(a.p,f.v[(i+1)%3].p)<=e.length)))
      .sort((a,b)=>b.length-a.length);
    if(!pending.length)return rows;
    const split=new Map();
    for(const {a,b,faces} of pending){
      if(faces.some(f=>split.has(f)))continue;
      const m={p:average(a.p,b.p),id:diagnostics.vertices++,faces:new Set(),fixed:true};
      for(const f of faces){
        const i=f.v.findIndex(p=>p!==a&&p!==b);
        const [c,u,w]=[0,1,2].map(j=>f.v[(i+j)%3]);
        const pieces=[[c,u,m],[c,m,w]].map(v=>{
          const raw=area(v[0].p,v[1].p,v[2].p),normal=unit(raw);
          if(len(raw)<=1e-7||normalClass(normal,raw[2])!==f.kind)throw Error('Unsafe edge refinement');
          return {...f,v,normal};
        });
        split.set(f,pieces);
      }
      diagnostics.splits++;
    }
    rows=rows.flatMap(f=>split.get(f)??[f]);
  }
  throw Error('CTE adaptive edge subdivision budget exceeded');
}

// Body interiors can fold back within one edit. Exclude any other sheet
// entering the swept slab, including a nearby roof, thin wall or open mouth.
function neighbourhood(){
  const buckets=new Map();
  let stamp=0;
  function visit(vertices,margin,fn){
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
    for(const {p} of vertices){
      x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);
      y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);
      z0=Math.min(z0,p[2]);z1=Math.max(z1,p[2]);
    }
    // Half-metre buckets reduce unrelated faces at sculpt resolution.
    x0=Math.floor((x0-margin)*2);x1=Math.floor((x1+margin)*2);
    y0=Math.floor((y0-margin)*2);y1=Math.floor((y1+margin)*2);
    z0=Math.floor((z0-margin)*2);z1=Math.floor((z1+margin)*2);
    for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)
      if(fn((z*65536+y)*65536+x))return true;
    return false;
  }
  return {
    add(f){f.xyz=f.v.map(v=>v.p);visit(f.v,0,key=>{
      if(!buckets.has(key))buckets.set(key,new Set());
      buckets.get(key).add(f);
    });},
    drop(f){visit(f.v,0,key=>{buckets.get(key).delete(f);});},
    blocked(center,ring,n,lo,hi){
      const base=dot(center.p,n),query=++stamp;
      for(const f of center.faces)f.seen=query;
      return visit([...ring,center],P.clearance,key=>{
        for(const f of buckets.get(key)??[]){
          if(f.seen===query)continue;
          f.seen=query;
          const xyz=f.xyz;
          const a=dot(xyz[0],n),b=dot(xyz[1],n),c=dot(xyz[2],n);
          if(Math.max(a,b,c)<base+lo-P.clearance||Math.min(a,b,c)>base+hi+P.clearance)continue;
          // A triangle entirely outside an edge of the projected star fan
          // cannot cut that triangle. Boundary-only contact is expected.
          for(const face of center.faces)if(overlaps(face.xyz,xyz,n))return true;
        }
      });
    }
  };
}

// Remove only the centre of an oriented disk. Fixed edges (including open
// volume aprons) survive unchanged. A disconnected or branched link is locked.
function link(center){
  const next=new Map();
  for(const f of center.faces){
    const i=f.v.indexOf(center),a=f.v[(i+1)%3],b=f.v[(i+2)%3];
    if(next.has(a))return;
    next.set(a,b);
  }
  const start=next.keys().next().value,ring=[];
  let v=start;
  while(v&&next.has(v)){
    ring.push(v);
    const w=next.get(v);next.delete(v);v=w;
  }
  if(v===start&&!next.size)return ring;
}

function triangulate(ring,n,kind,minDot){
  const result=[],poly=ring.slice();
  while(poly.length>2){
    let best;
    for(let i=0;i<poly.length;i++){
      const a=poly[(i+poly.length-1)%poly.length],b=poly[i],c=poly[(i+1)%poly.length];
      const raw=area(a.p,b.p,c.p),size=len(raw);
      if(dot(raw,n)<=eps||size<=1e-7)continue;
      const u=square(a.p,b.p),v=square(b.p,c.p),w=square(a.p,c.p);
      const quality=2*Math.sqrt(3)*size/(u+v+w);
      if(Math.max(u,v,w)>P.maxEdge*P.maxEdge||quality<P.minQuality||quality<=(best?.quality??0))continue;
      const normal=unit(raw);
      if(normalClass(normal,raw[2])!==kind||dot(normal,n)<minDot)continue;
      // No diagonal through another vertex or through a pre-existing edge
      // on the far side of a solid (e.g. the fourth face of a tetrahedron).
      if(poly.length>3&&!diagonal(poly,a,b,c,n))continue;
      best={v:[a,b,c],normal,quality,i};
      if(poly.length===3)break;
    }
    if(!best)return;
    result.push(best);
    poly.splice(best.i,1);
  }
  return result;
}

// For a near miss on ground, the plane slab can be much wider than
// the actual error. The difference of the two PL surfaces is affine on
// each overlay polygon. Its extrema are at the centre, ring (zero), or
// intersections of old spokes and new diagonals.
function projectedError(center,ring,faces,axis){
  const origin=center.p;
  // Scalar cross product in the projection plane, including overhangs.
  const det=(a,b)=>dot(cross(a,b),axis);
  const spokes=ring.map(v=>sub(v.p,origin));
  let error=0;
  for(const {v,normal:n} of faces){
    const delta=dot(sub(v[0].p,origin),n)/dot(n,axis);
    let inside=true;
    for(let i=0;i<3;i++){
      const p=v[i].p,q=v[(i+1)%3].p;
      const u=sub(p,origin),edge=sub(q,p),side=det(u,edge);
      if(side< -eps)inside=false;
      for(let j=0;j<ring.length;j++){
        if(ring[j].p===p||ring[j].p===q)continue;
        const r=spokes[j],den=det(r,edge);
        if(!den)continue;
        const t=side/den,f=det(u,r)/den;
        if(t>=0&&t<=1&&f>=0&&f<=1)
          error=Math.max(error,Math.abs(dot(u,axis)+f*dot(edge,axis)-t*dot(r,axis)));
      }
    }
    if(inside)error=Math.max(error,Math.abs(delta));
  }
  return error;
}

// In XY, the difference between two linear triangles is affine on
// their intersection. Check the extrema, including every edge crossing.
function groundOverlay(points,normal,src){
  const [a,b,c]=points,[u,v,w]=src.xyz;
  const side=xy;
  const separate=(p,q,a,b,c)=>side(p,q,a)<=eps&&side(p,q,b)<=eps&&side(p,q,c)<=eps;
  if(separate(u,v,a,b,c)||separate(v,w,a,b,c)||separate(w,u,a,b,c)||
     separate(a,b,u,v,w)||separate(b,c,u,v,w)||separate(c,a,u,v,w))return -1;
  if(dot(normal,src.normal)<cosLimit)return Infinity;
  const dz=(p,a,n)=>Math.abs(((p[0]-a[0])*n[0]+(p[1]-a[1])*n[1])/n[2]+(p[2]-a[2]));
  let error=0;
  for(let i=0;i<3;i++){
    const p=points[i],q=points[(i+1)%3],s=src.xyz[i];
    if(side(u,v,p)>=-eps&&side(v,w,p)>=-eps&&side(w,u,p)>=-eps)error=Math.max(error,dz(p,u,src.normal));
    if(side(a,b,s)>=-eps&&side(b,c,s)>=-eps&&side(c,a,s)>=-eps)error=Math.max(error,dz(s,a,normal));
    for(let j=0;j<3;j++){
      const l=src.xyz[j],r=src.xyz[(j+1)%3];
      const left=side(p,q,l),right=side(p,q,r);
      if(left*right>=0||side(l,r,p)*side(l,r,q)>=0)continue;
      const t=left/(left-right);
      error=Math.max(error,Math.abs((l[2]-a[2]+t*(r[2]-l[2]))+
        ((l[0]-a[0]+t*(r[0]-l[0]))*normal[0]+(l[1]-a[1]+t*(r[1]-l[1]))*normal[1])/normal[2]));
    }
  }
  return error;
}
const cosLimit=Math.cos(P.normalDegrees*Math.PI/180);
function groundRing(ring,kind,old,stats){
  const faces=triangulate(ring,vertical,kind,0);
  if(!faces)return 'quality';
  const refs=new Set();
  for(const f of old)if(f.refs)for(const r of f.refs)refs.add(r);else refs.add(f);
  let error=0,cos=1;
  for(const f of faces){
    f.xyz=f.v.map(v=>v.p); f.refs=[];
    for(const src of refs){
      const d=groundOverlay(f.xyz,f.normal,src);
      if(d<0)continue;
      if(d>P.groundError)return d===Infinity?'crease':'distance';
      cos=Math.min(cos,dot(f.normal,src.normal));
      error=Math.max(error,d);
      f.refs.push(src);
    }
    if(!f.refs.length)return 'hole';
    f.sources=f.refs.map(r=>r.sources[0]).sort();
    f.tag=old[0].tag;f.kind=kind;
  }
  stats.distanceBound=Math.max(stats.distanceBound,error);
  stats.normalBound=Math.max(stats.normalBound,Math.acos(cos)*180/Math.PI);
  return faces;
}

function replacement(center,index,stats){
  const old=[...center.faces],first=old[0],kind=first.kind;
  if(old.some(f=>f.fixed||f.tag!==first.tag||f.kind!==kind))return 'feature';
  const ring=link(center);
  if(!ring)return 'boundary';
  if(!index)return groundRing(ring,kind,old,stats);
  // Orthogonal projection onto the local patch for overhangs.
  const fit=unit([0,1,2].map(i=>old.reduce((s,f)=>s+f.normal[i],0)));
  const axis=fit,scale=dot(fit,axis);
  if(!(scale>eps)||old.some(f=>dot(f.normal,axis)<=eps))return 'fold';
  const residual=ring.map(v=>dot(sub(v.p,center.p),fit)/scale);
  const lo=Math.min(0,...residual),hi=Math.max(0,...residual);
  // Both triangulations are affine per cell, with all vertices in this slab.
  // At every projected point (also edge crossings) their separation is at
  // most its width, in *both* directions. Accumulate over successive edits.
  const prior=Math.max(...old.map(f=>f.error));
  let error=hi-lo+prior;
  const tolerance=P.body;
  if(error>4*tolerance)return 'distance';
  const remaining=P.normalDegrees*Math.PI/180-Math.max(...old.map(f=>f.angle));
  const limit=Math.cos(remaining);
  if(old.some(f=>dot(f.normal,fit)<limit))return 'crease';
  const faces=triangulate(ring,axis,kind,limit);
  if(!faces)return 'quality';
  if(error>tolerance){
    error=projectedError(center,ring,faces,axis)+prior;
    if(error>tolerance)return 'distance';
  }
  let angle=0;
  for(const f of faces)for(const prev of old){
    const cosine=dot(f.normal,prev.normal);
    if(cosine<limit)return 'crease';
    angle=Math.max(angle,prev.angle+Math.acos(Math.min(1,cosine)));
  }
  if(hi-lo>eps&&index.blocked(center,ring,axis,lo,hi))return 'clearance';
  stats.distanceBound=Math.max(stats.distanceBound,error);
  stats.normalBound=Math.max(stats.normalBound,angle*180/Math.PI);
  // Conservative coverage, never a synthetic source cell based on centroid.
  const sources=[...new Set(old.flatMap(f=>f.sources))].sort();
  return faces.map(({v,normal})=>({v,normal,kind,tag:first.tag,error,angle,sources}));
}

// Input rows {points:[a,b,c], tag, id, fixed?}. tag is the physical/visual
// region (fan, material, landability, body id). Process each solid separately.
// The caller supplies source identities, never stage IDs as optimisation hints.
export function adaptiveMesh(input,{body=false,scenic=false}={}){
  const order=[],vertices=new Map(),faces=new Set(),index=body?neighbourhood():null;
  const stats={before:input.length,vertices:0,splits:0,removed:0,distanceBound:0,normalBound:0,rejected:{}};
  function vertex(p){
    const key=Math.imul(p[0]*100003,73856093)^Math.imul(p[1]*100003,19349663)^Math.imul(p[2]*100003,83492791);
    const next=vertices.get(key);
    for(let v=next;v;v=v.next){
      if(v.p[0]===p[0]&&v.p[1]===p[1]&&v.p[2]===p[2])return v;
    }
    const v={id:stats.vertices++,p,faces:new Set(),next};
    vertices.set(key,v);order.push(v);
    return v;
  }
  function add(f){
    faces.add(f);if(!index)f.xyz??=f.v.map(v=>v.p);index?.add(f);
    for(const v of f.v)v.faces.add(f);
  }
  const initial=input.map(({points,id,tag,fixed=false},i)=>{
    const raw=area(points[0],points[1],points[2]);
    if(!(len(raw)>1e-7))throw Error('Degenerate CTE source '+(id??i));
    const normal=unit(raw);
    return {v:points.map(vertex),tag,fixed,normal,kind:normalClass(normal,raw[2]),angle:0,error:0,sources:[id??i]};
  });
  for(const f of scenic?initial:refine(initial,stats,body))add(f);
  // Mix the traversal to avoid a directional sweep on long planar strips.
  // It is deterministic and does not use art seeds, stages or global state.
  order.sort((a,b)=>(Math.imul(a.id,0x9e3779b1)>>>0)-(Math.imul(b.id,0x9e3779b1)>>>0));
  let pending=order;
  for(let pass=0;pass<P.passes&&pending.length;pass++){
    const dirty=new Set();
    for(const v of pending){
      if(v.fixed||v.faces.size<3||v.faces.size>P.maxRing)continue;
      const update=replacement(v,index,stats);
      if(typeof update==='string'){
        if(update==='feature')v.fixed=true;
        stats.rejected[update]=(stats.rejected[update]??0)+1;
        continue;
      }
      for(const f of v.faces){
        faces.delete(f);index?.drop(f);
        for(const u of f.v){u.faces.delete(f);dirty.add(u);}
      }
      for(const f of update)add(f);
      stats.removed++;
    }
    pending=order.filter(v=>dirty.has(v));
  }
  const output=[...faces].map(f=>({points:f.v.map(v=>v.p),tag:f.tag,sources:f.sources}));
  return {faces:output,stats:{...stats,after:output.length,verticesAfter:stats.vertices-stats.removed}};
}
