const CELL = 4;
const EPS = 1e-8;
const NO_TRIANGLES = [];

const point = (x,y,z) => ({x,y,z});
const dot = (a,b) => a.x*b.x+a.y*b.y+a.z*b.z;
const offset = (a,b) => point(a.x-b.x,a.y-b.y,a.z-b.z);
const along = (a,v,t) => point(a.x+v.x*t,a.y+v.y*t,a.z+v.z*t);
const cross = (a,b) => point(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);
function normalize(v) {
  const length = Math.hypot(v.x,v.y,v.z);
  return length>EPS ? point(v.x/length,v.y/length,v.z/length) : null;
}

function inside(triangle,p,margin=0) {
  const {a,ab,ac,ab2,ac2,abac,area2} = triangle;
  const ap = offset(p,a);
  const alongAB = dot(ap,ab), alongAC = dot(ap,ac);
  const v = (ac2*alongAB-abac*alongAC)/area2;
  const w = (ab2*alongAC-abac*alongAB)/area2;
  if(margin){
    const maxV=EPS+margin*Math.sqrt(ac2/area2);
    const maxW=EPS+margin*Math.sqrt(ab2/area2);
    const maxEdge=EPS+margin*Math.sqrt((ab2+ac2-2*abac)/area2);
    return v>=-maxV&&w>=-maxW&&v+w<=1+maxEdge;
  }
  return v>=-EPS && w>=-EPS && v+w<=1+EPS;
}

// Earliest incoming sphere contact. A start already touching and moving away
// must not immediately collide again after a reflection.
function sphereTime(p,v,radius2) {
  const a = dot(v,v), b = dot(p,v), c = dot(p,p)-radius2;
  if (a<=EPS*EPS || b>=-EPS*EPS) return Infinity;
  if (c<=EPS*EPS) return 0;
  const discriminant = b*b-a*c;
  return discriminant<0 ? Infinity : c/(-b+Math.sqrt(discriminant));
}

function sweptTriangle(triangle,start,delta,radius,limit) {
  const {a,n,vertices} = triangle;
  const speed = dot(delta,n);
  let best;
  if (Math.abs(speed)>EPS) {
    const side = speed<0 ? 1 : -1;
    const distance = dot(offset(start,a),n)*side;
    if (distance>=-EPS) {
      const t = Math.max(0,(distance-radius)/Math.abs(speed));
      if (t<=limit) {
        const center = along(start,delta,t);
        const surface = along(center,n,-dot(offset(center,a),n));
        if (inside(triangle,surface)) {
          best = {t,center,point:surface,normal:point(n.x*side,n.y*side,n.z*side)};
          limit = t;
        }
      }
    }
  }
  if (!radius) return best;

  const edges=triangle.edges??=shapeEdges(vertices);
  const radius2 = radius*radius;
  // The finite cylinders around each edge and spheres around each vertex
  // complete the triangle's swept radius, including grazing side contacts.
  for (const {a:base,d,inverse} of edges) {
    const relative = offset(start,base);
    const baseAlong = dot(relative,d)*inverse, advanceAlong = dot(delta,d)*inverse;
    const t = sphereTime(along(relative,d,-baseAlong),along(delta,d,-advanceAlong),radius2);
    if (t>=limit) continue;
    const alongEdge = baseAlong+t*advanceAlong;
    if (alongEdge<0 || alongEdge>1) continue;
    const center = along(start,delta,t), surface = along(base,d,alongEdge);
    const normal = normalize(offset(center,surface));
    if (!normal || dot(delta,normal)>=-EPS) continue;
    best = {t,center,point:surface,normal};
    limit = t;
  }
  for (const surface of vertices) {
    const t = sphereTime(offset(start,surface),delta,radius2);
    if (t>=limit) continue;
    const center = along(start,delta,t), normal = normalize(offset(center,surface));
    if (!normal || dot(delta,normal)>=-EPS) continue;
    best = {t,center,point:surface,normal};
    limit = t;
  }
  return best;
}

function shapeEdges(vertices) {
  return vertices.map((p,j)=>{
    const d=offset(vertices[(j+1)%3],p);
    return {a:p,d,inverse:1/dot(d,d)};
  });
}

function createTriangle(points,i,kind,id,landable,level,surfaceId,material,triangleId,prepareSweeps) {
  const a=point(points[i],points[i+1],points[i+2]),b=point(points[i+3],points[i+4],points[i+5]);
  const c=point(points[i+6],points[i+7],points[i+8]);
  const ab=offset(b,a), ac=offset(c,a), perpendicular=cross(ab,ac);
  const n=normalize(perpendicular);
  if (!n) return null;
  const vertices=[a,b,c];
  const edges=prepareSweeps?shapeEdges(vertices):undefined;
  const min=point(Math.min(a.x,b.x,c.x),Math.min(a.y,b.y,c.y),Math.min(a.z,b.z,c.z));
  const max=point(Math.max(a.x,b.x,c.x),Math.max(a.y,b.y,c.y),Math.max(a.z,b.z,c.z));
  const triangle={a,ab,ac,ab2:dot(ab,ab),ac2:dot(ac,ac),abac:dot(ab,ac),area2:dot(perpendicular,perpendicular),
    n,vertices,edges,min,max,kind,id,landable,level};
  if(surfaceId!==undefined)Object.assign(triangle,{surfaceId,material,triangleId});
  return triangle;
}

const cell = coordinate => Math.floor(coordinate/CELL);
const key = (x,y) => `${x},${y}`;

/** Whole-stage collision assembled from Tiled-derived XYZ shapes, independent of Three.js. */
export function buildWorldCollision(packet,supportMargin=0,{prepareSweeps=true}={}) {
  const collision = packet.collision;
  if (collision?.version!==1 || !collision.surfaces?.length) throw Error('Yeonmok is missing the baked M2 XYZ collision packet');
  const cells = new Map();
  let triangles=0, left=Infinity, top=Infinity, right=-Infinity, bottom=-Infinity;
  for (const {kind,id,landable,points,level,surfaceId,material,triangleIds} of collision.surfaces) {
    if (!points.length || points.length%9 || !points.every(Number.isFinite)) throw Error(`Invalid world collision shape ${id}`);
    for (let i=0;i<points.length;i+=9) {
      const triangle=createTriangle(points,i,kind,id,landable,level,surfaceId,material,triangleIds?.[i/9],prepareSweeps);
      if (!triangle) continue;
      triangles++;
      const {min,max}=triangle;
      left=Math.min(left,cell(min.x)); top=Math.min(top,cell(min.y));
      right=Math.max(right,cell(max.x)); bottom=Math.max(bottom,cell(max.y));
      for (let x=cell(min.x);x<=cell(max.x);x++) for (let y=cell(min.y);y<=cell(max.y);y++) {
        const bucketKey=key(x,y);
        if (!cells.has(bucketKey)) cells.set(bucketKey,[]);
        cells.get(bucketKey).push(triangle);
      }
    }
  }
  if (!triangles) throw Error('Empty world collision mesh');

  const shortNeighborhoods=new Map();
  function nearby(x0,y0,x1,y1,start,delta,radius) {
    const a=Math.max(left,cell(x0)), b=Math.max(top,cell(y0));
    const c=Math.min(right,cell(x1)), d=Math.min(bottom,cell(y1));
    if (a>c || b>d) return NO_TRIANGLES;
    if (a===c && b===d) return cells.get(key(a,b)) ?? NO_TRIANGLES;
    const short=(c-a+1)*(d-b+1)<=4;
    const region=short?key(a,b)+':'+key(c,d):null;
    if(short&&shortNeighborhoods.has(region))return shortNeighborhoods.get(region);
    const found=new Set();
    const diagonal=start&&Math.abs(delta.x)>EPS&&c-a>=2&&d-b>=2;
    for (let x=a;x<=c;x++) {
      let first=b,last=d;
      if(diagonal){
        // A long line of sight uses only the rows it can touch in this column.
        const t0=(x*CELL-radius-start.x)/delta.x,t1=((x+1)*CELL+radius-start.x)/delta.x;
        const y0=start.y+delta.y*Math.max(0,Math.min(t0,t1));
        const y1=start.y+delta.y*Math.min(1,Math.max(t0,t1));
        first=Math.max(b,cell(Math.min(y0,y1)-radius-EPS));
        last=Math.min(d,cell(Math.max(y0,y1)+radius+EPS));
      }
      for(let y=first;y<=last;y++){
        for (const triangle of cells.get(key(x,y)) ?? NO_TRIANGLES) found.add(triangle);
      }
    }
    if(!short)return found;
    if(shortNeighborhoods.size>=64)shortNeighborhoods.delete(shortNeighborhoods.keys().next().value);
    const ordered=[...found];
    shortNeighborhoods.set(region,ordered);
    return ordered;
  }

  function sweep(start,end,radius=0,accept,firstHit=false) {
    const min=point(Math.min(start.x,end.x)-radius,Math.min(start.y,end.y)-radius,Math.min(start.z,end.z)-radius);
    const max=point(Math.max(start.x,end.x)+radius,Math.max(start.y,end.y)+radius,Math.max(start.z,end.z)+radius);
    const delta=offset(end,start);
    let best, time=1+EPS, approach=-Infinity;
    for (const triangle of nearby(min.x,min.y,max.x,max.y,start,delta,radius)) {
      if (triangle.min.x>max.x+EPS || triangle.max.x<min.x-EPS || triangle.min.y>max.y+EPS ||
          triangle.max.y<min.y-EPS || triangle.min.z>max.z+EPS || triangle.max.z<min.z-EPS ||
          (accept && !accept(triangle))) continue;
      const hit=sweptTriangle(triangle,start,delta,radius,time+EPS);
      if (!hit || hit.t>1+EPS) continue;
      if(firstHit)return true;
      const facing=-dot(delta,hit.normal);
      if (hit.t>time-EPS && facing<=approach+EPS) continue;
      time=hit.t;
      approach=facing;
      best={t:Math.min(1,time),...hit.center,point:hit.point,normal:hit.normal,kind:triangle.kind,id:triangle.id,
        level:triangle.level,landable:triangle.landable && hit.normal.z>.35,
        ...(triangle.surfaceId===undefined?null:{surfaceId:triangle.surfaceId,triangleId:triangle.triangleId})};
    }
    return best;
  }

  // Highest physical upward surface at this horizontal point. The ceiling
  // distinguishes the water below a span from the deck above it.
  function support(x,y,ceiling=Infinity,accept) {
    let best;
    const edge=EPS+supportMargin;
    for (const triangle of nearby(x-supportMargin,y-supportMargin,x+supportMargin,y+supportMargin)) {
      const {a,n,min,max} = triangle;
      if ((accept&&!accept(triangle)) || n.z<=EPS || x<min.x-edge || x>max.x+edge || y<min.y-edge || y>max.y+edge || min.z>ceiling+EPS) continue;
      const z=a.z-(n.x*(x-a.x)+n.y*(y-a.y))/n.z;
      if (z>ceiling+EPS || z<(best?.z??-Infinity)-EPS || !inside(triangle,point(x,y,z),supportMargin)) continue;
      const landable=triangle.landable && n.z>.35;
      if (best && z<=best.z+EPS && (!landable || best.landable)) continue;
      best={x,y,z,kind:triangle.kind,id:triangle.id,level:triangle.level,normal:n,landable,
        ...(triangle.surfaceId===undefined?null:{surfaceId:triangle.surfaceId,triangleId:triangle.triangleId,material:triangle.material})};
    }
    return best;
  }

  const groundKinds=new Set(['ground','valley','cliff','bank','ramp','stairs','riser','riverbed']);
  function solidAt(q){
    const ray={x:0,y:0,z:100},crossings=new Map();
    for(const face of nearby(q.x,q.y,q.x,q.y)){
      const hit=sweptTriangle(face,q,ray,0,1);
      if(!hit||hit.t<1e-8||face.kind==='water')continue;
      if(groundKinds.has(face.kind)){
        if(face.n.z>EPS)return true;
        continue;
      }
      const id=face.id+'|'+face.kind;
      if(!crossings.has(id))crossings.set(id,new Set());
      crossings.get(id).add(Math.round(hit.t*1e7));
    }
    return [...crossings.values()].some(times=>times.size%2===1);
  }

  function freeSegments(a,b){
    const delta=offset(b,a),cuts=[0,1];
    for(const face of nearby(Math.min(a.x,b.x),Math.min(a.y,b.y),Math.max(a.x,b.x),Math.max(a.y,b.y))){
      const hit=sweptTriangle(face,a,delta,0,1);
      if(hit&&hit.t>EPS&&hit.t<1-EPS)cuts.push(hit.t);
    }
    cuts.sort((u,v)=>u-v);
    const spans=[];
    for(let i=1;i<cuts.length;i++){
      const lo=cuts[i-1],hi=cuts[i];
      if(hi-lo<=EPS||solidAt(along(a,delta,(lo+hi)/2)))continue;
      spans.push([along(a,delta,lo),along(a,delta,hi)]);
    }
    return spans;
  }

  const occluded=(start,end,radius=0,accept)=>sweep(start,end,radius,accept,true)===true;
  return {sweep,occluded,support,solidAt,freeSegments,faces:nearby,bounds:packet.bounds,stats:{triangles,cells:cells.size}};
}
