import {through} from './steps.mjs';
import {openIndex} from './world3d-collision-index.mjs';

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

function inside(triangle,x,y,z,margin=0) {
  const {a,ab,ac,ab2,ac2,abac,area2} = triangle;
  const dx=x-a.x,dy=y-a.y,dz=z-a.z;
  const alongAB=dx*ab.x+dy*ab.y+dz*ab.z,alongAC=dx*ac.x+dy*ac.y+dz*ac.z;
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

// The sweep AABB already covers the three coordinate axes. Test the
// remaining separating axes (direction crossed with X, Y and Z) against
// the expanded box. Doubled extents avoid division, including parallel rays.
function missesSweep({min,max},p,v,r){
  const x=min.x+max.x-2*p.x,y=min.y+max.y-2*p.y,z=min.z+max.z-2*p.z;
  const w=max.x-min.x,h=max.y-min.y,d=max.z-min.z;
  const pad=2*r+1e-6*(1+w+h+d);
  const vx=Math.abs(v.x),vy=Math.abs(v.y),vz=Math.abs(v.z);
  return Math.abs(x*v.y-y*v.x)>vy*(w+pad)+vx*(h+pad)||
    Math.abs(x*v.z-z*v.x)>vz*(w+pad)+vx*(d+pad)||
    Math.abs(y*v.z-z*v.y)>vz*(h+pad)+vy*(d+pad);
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
        if (inside(triangle,surface.x,surface.y,surface.z)) {
          best = {t,center,point:surface,normal:point(n.x*side,n.y*side,n.z*side),feature:'face'};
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
    best = {t,center,point:surface,normal,feature:'edge'};
    limit = t;
  }
  for (const surface of vertices) {
    const t = sphereTime(offset(start,surface),delta,radius2);
    if (t>=limit) continue;
    const center = along(start,delta,t), normal = normalize(offset(center,surface));
    if (!normal || dot(delta,normal)>=-EPS) continue;
    best = {t,center,point:surface,normal,feature:'vertex'};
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
  if(surfaceId!==undefined){triangle.surfaceId=surfaceId;triangle.material=material;triangle.triangleId=triangleId;}
  return triangle;
}

// Free triangles cross more columns than a grid half. An XY separating
// edge excludes the whole square only if even its nearest corner is out.
// Keep boundary contact and degenerate projections (vertical faces).
function missesColumn(triangle,x,y,pitch){
  const {vertices,n}=triangle;
  if(Math.abs(n.z)<EPS)return false;
  const sign=n.z>0?1:-1;
  for(let i=0;i<3;i++){
    const a=vertices[i],b=vertices[(i+1)%3];
    const dx=(b.x-a.x)*sign,dy=(b.y-a.y)*sign;
    const u=x+(dy<0?pitch:0),v=y+(dx>0?pitch:0);
    if(dx*(v-a.y)-dy*(u-a.x)<-1e-6*(1+Math.abs(dx)+Math.abs(dy)))return true;
  }
  return false;
}

// Ordinal cells for the adaptive index avoid allocating coordinate
// strings in repeated support and swept neighbourhood queries. Leave the
// original address available for outlying coordinates and legacy packets.
const address=(x,y)=>`${x},${y}`;
const ordinalCell=(x,y)=>Math.abs(x)<16384&&Math.abs(y)<16384 ? y*32768+x : address(x,y);

/** Whole-stage collision assembled from Tiled-derived XYZ shapes, independent of Three.js. */
export const buildWorldCollision=(...input)=>through(worldCollisionSteps(...input));
export function* worldCollisionSteps(packet,supportMargin=0,{prepareSweeps=!packet.cte,immutable=false}={}) {
  const collision = packet.collision;
  const empty=packet.cte&&collision?.emptyTerrain===true&&Array.isArray(collision.surfaces)&&collision.surfaces.length===0;
  if (collision?.version!==1 || (!collision.surfaces?.length&&!empty)) throw Error('Yeonmok is missing the baked M2 XYZ collision packet');
  // One world is too wide to be indexed while somebody waits: its columns come
  // with the packet (world3d-collision-index.mjs) and open one by one.
  const baked=collision.index?openIndex(collision):null;
  const cells = baked?.cells ?? new Map();
  const heights = baked?.heights ?? new Map();
  // Exact shared vertices, not XY proximity. Only coplanar, upward faces
  // of the same physical source can mark a triangulation-only edge.
  const planar=packet.cte?.terrainBodyIds?.length?new Map():null;
  // Bucket candidates without allocating decimal strings for every corner.
  // Only exact XYZ equality shares an edge, even for sub-micron gaps or a
  // hash collision. The bucket never changes the stored position.
  // Campaign packets keep the immutable XYZ and face IDs. Keep ordinal
  // references in untouched cells, expanding each queried face exactly once.
  // Editor/legacy callers may modify their input after indexing.
  const compact=!!baked||(immutable||!!packet.campaign?.manifest)&&!!packet.cte&&!prepareSweeps;
  const count=baked?baked.count:compact?collision.surfaces.reduce((size,s)=>size+Math.floor(s.points.length/9),0):0;
  const faces=new Array(count).fill(null),sources=baked?null:new Array(count),planarBits=baked?.planar??new Uint8Array(count);
  const sourceOf=baked?.sourceOf??(index=>sources[index]);
  let expanded=0;
  function decodeFace(index){
    const {source,start}=sourceOf(index);
    const {points,kind,id,landable,level,surfaceId,material,triangleIds,falls}=source;
    const local=index-start;
    const face=createTriangle(points,local*9,kind,id,landable,level,surfaceId,material,triangleIds?.[local]??(baked?(falls?.[local]?'fall/':'t/')+index:undefined),false);
    if(planarBits[index])face.planarEdges=planarBits[index];
    return face;
  }
  function expand(bucket){
    if(!compact||!bucket?.length||typeof bucket[0]!=='number')return bucket;
    for(let j=0;j<bucket.length;j++){
      const index=bucket[j];
      if(!faces[index]){
        faces[index]=decodeFace(index);
        expanded++;
      }
      bucket[j]=faces[index];
    }
    return bucket;
  }
  const vertices=new Map();
  let vertexCount=0;
  const vertexKey=p=>{
    const key=Math.imul(p.x*100003,73856093)^Math.imul(p.y*100003,19349663)^Math.imul(p.z*100003,83492791);
    const head=vertices.get(key);
    for(let row=head;row;row=row.next){
      const q=row.point;
      if(q.x===p.x&&q.y===p.y&&q.z===p.z)return row.id;
    }
    const id=vertexCount++;
    vertices.set(key,{point:p,id,next:head});
    return id;
  };
  // The existing column index remains exact; the local X3 mesh has
  // smaller triangles than the authored height cells. Use a smaller
  // bucket only for closed terrain, without changing actual geometry.
  const pitch=baked?.pitch??Math.min(CELL,packet.cte?.grid?.cellMeters??CELL,packet.cte?.terrainBodyIds?.length ? .5 : Infinity);
  const [originX,originY]=packet.cte?.grid?.origin??[0,0];
  const trim=!!packet.cte?.adaptiveVersion&&!supportMargin;
  const key=baked||trim||immutable?ordinalCell:address;
  const column=x=>Math.floor((x-originX)/pitch);
  const row=y=>Math.floor((y-originY)/pitch);
  let triangles=0, left=Infinity, top=Infinity, right=-Infinity, bottom=-Infinity,minZ=Infinity,bodyMaxZ=-Infinity;
  // Keep the baked packet immutable. A broken solid replaces only its own XY buckets.
  const propCells=new Map(),originals=new Map(),absent=new Set();
  let ordinal=0;
  if(baked)({triangles,left,top,right,bottom,minZ,bodyMaxZ}=baked);
  for (const source of baked?[]:collision.surfaces) {
    const {kind,id,landable,points,level,surfaceId,material,triangleIds}=source;
    const range={source,start:ordinal};
    let footprint;
    if(kind==='prop'||kind==='terrainBody'&&surfaceId?.includes('/solid/')){
      footprint=propCells.get(id);
      if(!footprint)propCells.set(id,footprint=new Set());
    }
    if (!points.length || points.length%9 || !points.every(Number.isFinite)) throw Error(`Invalid world collision shape ${id}`);
    let edges;
    if(planar&&landable&&(kind==='terrainBody'||kind==='ground')){
      const source=JSON.stringify([kind,id,surfaceId]);
      edges=planar.get(source);
      if(!edges)planar.set(source,edges=new Map());
    }
    for (let i=0;i<points.length;i+=9,ordinal++) {
      if(!(ordinal&511))yield;
      // Compiler indices cover immutable prefixes. No planar adjacency or
      // projected clipping is needed there. Defer expansion until queried.
      let triangle,min,max;
      if(compact&&!edges&&!trim){
        const ax=points[i],ay=points[i+1],az=points[i+2],bx=points[i+3],by=points[i+4],bz=points[i+5];
        const cx=points[i+6],cy=points[i+7],cz=points[i+8];
        const x=bx-ax,y=by-ay,z=bz-az,u=cx-ax,v=cy-ay,w=cz-az;
        if(!(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>EPS))continue;
        min=point(Math.min(ax,bx,cx),Math.min(ay,by,cy),Math.min(az,bz,cz));
        max=point(Math.max(ax,bx,cx),Math.max(ay,by,cy),Math.max(az,bz,cz));
      }else{
        triangle=createTriangle(points,i,kind,id,landable,level,surfaceId,material,triangleIds?.[i/9],prepareSweeps);
        if(!triangle)continue;
        min=triangle.min;max=triangle.max;
      }
      triangles++;
      if(compact)sources[ordinal]=range;
      if(edges&&triangle.n.z>0){
        const ids=triangle.vertices.map(vertexKey);
        const face=compact?{n:triangle.n,ordinal}:triangle;
        for(let j=0;j<3;j++){
          const a=ids[j],b=ids[(j+1)%3],lo=Math.min(a,b),hi=Math.max(a,b);
          const key=hi<67108864?lo*67108864+hi:lo+','+hi;
          const rows=edges.get(key);
          if(!rows)edges.set(key,[face,j]);
          else rows.push(face,j);
        }
      }
      minZ=Math.min(minZ,min.z);
      if(kind==='terrainBody')bodyMaxZ=Math.max(bodyMaxZ,max.z);
      const x0=column(min.x),x1=column(max.x),y0=row(min.y),y1=row(max.y);
      left=Math.min(left,x0); top=Math.min(top,y0);
      right=Math.max(right,x1); bottom=Math.max(bottom,y1);
      for (let x=x0;x<=x1;x++) for (let y=y0;y<=y1;y++) {
        if(trim&&x1>x0&&y1>y0&&missesColumn(triangle,originX+x*pitch,originY+y*pitch,pitch))continue;
        const bucketKey=key(x,y);
        if (!cells.has(bucketKey)){
          cells.set(bucketKey,[]);
          heights.set(bucketKey,{min:min.z,max:max.z});
        }else{
          const range=heights.get(bucketKey);
          range.min=Math.min(range.min,min.z);
          range.max=Math.max(range.max,max.z);
        }
        cells.get(bucketKey).push(compact?ordinal:triangle);
        footprint?.add(bucketKey);
      }
    }
  }
  if (!triangles&&!empty) throw Error('Empty world collision mesh');
  if(empty)minZ=0;
  if(planar){
    vertices.clear();
    for(const edges of planar.values())for(const rows of edges.values())if(rows.length===4){
      const [a,i,b,j]=rows;
      if(Math.hypot(a.n.x-b.n.x,a.n.y-b.n.y,a.n.z-b.n.z)<=EPS){
        if(compact){
          planarBits[a.ordinal]|=1<<i;
          planarBits[b.ordinal]|=1<<j;
        }else{
          a.planarEdges=(a.planarEdges??0)|(1<<i);b.planarEdges=(b.planarEdges??0)|(1<<j);
        }
      }
    }
    planar.clear();
  }

  const shortNeighborhoods=new Map();
  function nearby(x0,y0,x1,y1,start,delta,radius,volume=false) {
    const a=Math.max(left,column(x0)), b=Math.max(top,row(y0));
    const c=Math.min(right,column(x1)), d=Math.min(bottom,row(y1));
    if (a>c || b>d) return NO_TRIANGLES;
    if(a===c&&b===d){
      const cell=key(a,b);
      if(volume){
        const range=heights.get(cell),end=start.z+delta.z;
        if(!range||range.max<Math.min(start.z,end)-radius-EPS||range.min>Math.max(start.z,end)+radius+EPS)return NO_TRIANGLES;
      }
      return expand(cells.get(cell))??NO_TRIANGLES;
    }
    const short=(c-a+1)*(d-b+1)<=4;
    const firstCell=short?key(a,b):null;
    // A short rectangle has at most four cells on either axis.
    const region=typeof firstCell==='number'?firstCell*16+(c-a)*4+(d-b):short?firstCell+':'+key(c,d):null;
    // A short sweep often lies wholly above the terrain. An empty result
    // depends on Z, so never put it in the shared XY neighbourhood cache.
    if(short&&volume){
      const end=start.z+delta.z,low=Math.min(start.z,end)-radius-EPS,high=Math.max(start.z,end)+radius+EPS;
      let possible=false;
      for(let x=a;x<=c&&!possible;x++)for(let y=b;y<=d;y++){
        const range=heights.get(key(x,y));
        if(range&&range.max>=low&&range.min<=high){possible=true;break;}
      }
      if(!possible)return NO_TRIANGLES;
    }
    if(short&&shortNeighborhoods.has(region))return shortNeighborhoods.get(region);
    const found=new Set();
    const diagonal=start&&Math.abs(delta.x)>EPS&&c-a>=2&&d-b>=2;
    for (let x=a;x<=c;x++) {
      let first=b,last=d;
      let enter=0,exit=1;
      if(diagonal||volume&&!short&&Math.abs(delta.x)>EPS){
        const t0=(originX+x*pitch-radius-start.x)/delta.x,t1=(originX+(x+1)*pitch+radius-start.x)/delta.x;
        enter=Math.max(0,Math.min(t0,t1));
        exit=Math.min(1,Math.max(t0,t1));
        if(diagonal){
          // A long line of sight only visits the rows it can touch in this column.
          const y0=start.y+delta.y*enter,y1=start.y+delta.y*exit;
          first=Math.max(b,row(Math.min(y0,y1)-radius-EPS));
          last=Math.min(d,row(Math.max(y0,y1)+radius+EPS));
        }
      }
      const z0=volume&&!short?start.z+delta.z*enter:0,z1=volume&&!short?start.z+delta.z*exit:0;
      const low=Math.min(z0,z1)-radius-EPS,high=Math.max(z0,z1)+radius+EPS;
      for(let y=first;y<=last;y++){
        const bucket=key(x,y),range=volume&&!short?heights.get(bucket):null;
        if(range&&(range.max<low||range.min>high))continue;
        for (const triangle of expand(cells.get(bucket)) ?? NO_TRIANGLES) found.add(triangle);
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
    // Short body steps and vertical support probes rarely cut a corner.
    const diagonal=dot(delta,delta)>.25&&(delta.x!==0)+(delta.y!==0)+(delta.z!==0)>1;
    let best, time=1+EPS, approach=-Infinity;
    for (const triangle of nearby(min.x,min.y,max.x,max.y,start,delta,radius,true)) {
      if (triangle.min.x>max.x+EPS || triangle.max.x<min.x-EPS || triangle.min.y>max.y+EPS ||
          triangle.max.y<min.y-EPS || triangle.min.z>max.z+EPS || triangle.max.z<min.z-EPS ||
          (accept && !accept(triangle))) continue;
      if(diagonal&&missesSweep(triangle,start,delta,radius))continue;
      const hit=sweptTriangle(triangle,start,delta,radius,time+EPS);
      if (!hit || hit.t>1+EPS) continue;
      if(firstHit)return true;
      const facing=-dot(delta,hit.normal);
      if (hit.t>time-EPS && facing<=approach+EPS) continue;
      time=hit.t;
      approach=facing;
      best={t:Math.min(1,time),...hit.center,point:hit.point,normal:hit.normal,kind:triangle.kind,id:triangle.id,
        level:triangle.level,landable:triangle.landable && hit.normal.z>.35,
        feature:hit.feature,faceNormal:triangle.n,supporting:triangle.landable,
        ...(triangle.surfaceId===undefined?null:{surfaceId:triangle.surfaceId,triangleId:triangle.triangleId,material:triangle.material})};
    }
    return best;
  }

  // Highest physical upward surface at this horizontal point. The ceiling
  // distinguishes the water below a span from the deck above it.
  function columnAt(x,y){
    return expand(cells.get(key(column(x),row(y))))??NO_TRIANGLES;
  }
  function support(x,y,ceiling=Infinity,accept) {
    const candidates=supportMargin?nearby(x-supportMargin,y-supportMargin,x+supportMargin,y+supportMargin):columnAt(x,y);
    return highest(candidates,x,y,ceiling,accept);
  }
  // Scattering cover samples almost the whole map once. Leave cold columns
  // indexed, reusing any faces gameplay already owns. The XY test is the
  // same padded AABB as highest(), before allocating the triangle vectors.
  function sampleSupport(x,y){
    if(!compact||supportMargin)return support(x,y);
    const bucket=columnIdentity(x,y);
    if(!bucket?.length)return;
    if(typeof bucket[0]!=='number')return highest(bucket,x,y,Infinity);
    const candidates=[];
    for(const index of bucket){
      const {source,start}=sourceOf(index),p=source.points,i=(index-start)*9;
      if(x<Math.min(p[i],p[i+3],p[i+6])-EPS||x>Math.max(p[i],p[i+3],p[i+6])+EPS||
         y<Math.min(p[i+1],p[i+4],p[i+7])-EPS||y>Math.max(p[i+1],p[i+4],p[i+7])+EPS)continue;
      candidates.push(faces[index]??decodeFace(index));
    }
    return highest(candidates,x,y,Infinity);
  }
  function highest(candidates,x,y,ceiling,accept){
    let best,landable,height=-Infinity;
    const edge=EPS+supportMargin;
    for (const triangle of candidates) {
      const {a,n,min,max} = triangle;
      if (n.z<=EPS || x<min.x-edge || x>max.x+edge || y<min.y-edge || y>max.y+edge || min.z>ceiling+EPS || (accept&&!accept(triangle))) continue;
      // Curved sheets can face upwards on the return to a cliff. They
      // participate in sweeps, but never stand on a bed like pool water.
      if(triangle.kind==='water'&&triangle.triangleId?.startsWith('fall/'))continue;
      const z=a.z-(n.x*(x-a.x)+n.y*(y-a.y))/n.z;
      if (z>ceiling+EPS || z<height-EPS || !inside(triangle,x,y,z,supportMargin)) continue;
      const up=triangle.landable && n.z>.35;
      if (best && z<=height+EPS && (!up || landable)) continue;
      best=triangle;height=z;landable=up;
    }
    // Multiple floors can win in succession. Materialize only the final hit.
    if(!best)return;
    const {kind,id,level,n:normal,surfaceId,triangleId,material}=best;
    if(surfaceId===undefined)return {x,y,z:height,kind,id,level,normal,landable};
    return {x,y,z:height,kind,id,level,normal,landable,surfaceId,triangleId,material};
  }

  // Column-local support identity for static closed terrain. The ordinal is
  // valid at this XY and this collision revision only, never a persistent
  // component ID. Winding/solidAt decide free space; no synthetic floor.
  const spanNames=new Map();
  function spanName(surface,ordinal){
    let names=spanNames.get(surface);
    if(!names)spanNames.set(surface,names=[]);
    return names[ordinal]??=JSON.stringify([surface,ordinal]);
  }
  function supportSpans(x,y,accept,solidFilter) {
    const hits=[];
    let terrainOnly=true;
    for(const f of columnAt(x,y)){
      if(solidFilter&&!solidFilter(f))continue;
      if(f.kind!=='terrainBody'&&f.kind!=='water'&&!groundKinds.has(f.kind))terrainOnly=false;
      const {a,n,min,max}=f;
      if(f.kind==='water'||Math.abs(n.z)<=EPS||x<min.x-EPS||x>max.x+EPS||y<min.y-EPS||y>max.y+EPS)continue;
      const z=a.z-(n.x*(x-a.x)+n.y*(y-a.y))/n.z;
      if(inside(f,x,y,z))hits.push({f,z});
    }
    hits.sort((a,b)=>a.z-b.z);
    const spans=[],counts=hits.length>1?new Map():null,last=counts&&new Map();
    for(const {f,z} of hits){
      if(!f.landable||f.n.z<=.35||(accept&&!accept(f)))continue;
      const surface=f.surfaceId??f.kind+'/'+f.id;
      if(last&&Math.abs(z-(last.get(surface)??-Infinity))<=EPS)continue;
      // An upward face buried by another solid is not a free-space floor.
      if(terrainOnly?hits.length>1&&terrainColumnSolid(hits,z+1e-5):solidAt(point(x,y,z+1e-5),solidFilter))continue;
      last?.set(surface,z);
      const ordinal=counts?.get(surface)??0;
      counts?.set(surface,ordinal+1);
      const ceilingZ=hits.find(h=>h.z>z+EPS&&h.f.n.z<-EPS)?.z??Infinity;
      spans.push({x,y,z,kind:f.kind,id:f.id,level:f.level,normal:f.n,landable:true,
        surfaceId:f.surfaceId,triangleId:f.triangleId,material:f.material,
        spanId:spanName(surface,ordinal),ceilingZ,clearance:ceilingZ-z});
    }
    return spans;
  }

  const groundKinds=new Set(['ground','valley','cliff','bank','ramp','stairs','riser','riverbed']);
  // supportSpans already intersected the full vertical terrain column.
  // Reuse those intersections, with the same upward-ray reach, contact
  // cutoff, per-body winding and coincident-face rule as solidAt.
  // Non-terrain columns still use the complete general collision query.
  function addCrossing(bodies,face,z){
    let crossings=bodies.get(face.id);
    if(!crossings)bodies.set(face.id,crossings=new Map());
    // Adjacent faces can meet exactly halfway between rounded height keys.
    // Count that vertex once even if the two ray solutions differ by an ulp.
    for(const height of crossings.keys())if(Math.abs(height-z)<1e-7){
      z=height;
      break;
    }
    crossings.set(z,(crossings.get(z)??0)|(face.n.z>0?1:2));
  }
  function terrainColumnSolid(hits,z){
    const bodies=new Map(),rayLength=Math.max(1,bodyMaxZ-z+1);
    for(const {f,z:hitZ} of hits){
      const dz=hitZ-z;
      if(f.kind==='terrainBody'){
        if(z>=bodyMaxZ||dz<=rayLength*1e-8||dz>rayLength)continue;
        addCrossing(bodies,f,hitZ);
      }else if(groundKinds.has(f.kind)&&f.n.z>EPS&&dz>=100*1e-8&&dz<=100)return true;
    }
    for(const hits of bodies.values()){
      let winding=0;
      for(const v of hits.values())winding+=v===1?1:v===2?-1:0;
      if(winding>0)return true;
    }
    return false;
  }
  function outsideColumn({min,max},q){
    const pad=EPS*4*(1+Math.max(max.x-min.x,max.y-min.y));
    return q.x<min.x-pad||q.x>max.x+pad||q.y<min.y-pad||q.y>max.y+pad;
  }
  function solidAt(q,accept,candidates){
    // A closed terrain body uses its complete local XY column, even if the
    // caller supplied a truncated contact neighborhood. Outward winding
    // distinguishes a real roof from a solid heightmap column.
    if(Number.isFinite(bodyMaxZ)&&q.z<bodyMaxZ){
      const up={x:0,y:0,z:Math.max(1,bodyMaxZ-q.z+1)},bodies=new Map();
      for(const face of nearby(q.x,q.y,q.x,q.y)){
        if(face.kind!=='terrainBody'||outsideColumn(face,q)||accept&&!accept(face))continue;
        const hit=sweptTriangle(face,q,up,0,1);
        if(!hit||hit.t<=1e-8||Math.abs(face.n.z)<=EPS)continue;
        addCrossing(bodies,face,hit.point.z);
      }
      for(const hits of bodies.values())if([...hits.values()].reduce((sum,v)=>sum+(v===1?1:v===2?-1:0),0)>0)return true;
    }
    const ray={x:0,y:0,z:100},crossings=new Map();
    for(const face of candidates??nearby(q.x,q.y,q.x,q.y)){
      if(face.kind==='terrainBody'||outsideColumn(face,q)||accept&&!accept(face))continue;
      const hit=sweptTriangle(face,q,ray,0,1);
      if(!hit||hit.t<1e-8||face.kind==='water')continue;
      if(groundKinds.has(face.kind)){
        if(face.n.z>EPS)return true;
        continue;
      }
      if(Math.abs(face.n.z)<=EPS)continue;
      const id=(face.kind==='prop'?face.surfaceId??face.id:face.id)+'|'+face.kind,t=Math.round(hit.t*1e7);
      let times=crossings.get(id);
      if(!times)crossings.set(id,times=new Map());
      times.set(t,(times.get(t)??0)|(face.n.z>0?1:2));
    }
    // Two faces met at one height are one passage through their common edge.
    // Where one looks up and the other down the ray only grazes an outline:
    // whoever stands under the edge of a bough is not inside the tree.
    return [...crossings.values()].some(times=>[...times.values()].filter(v=>v!==3).length%2===1);
  }

  function freeSegments(a,b){
    const delta=offset(b,a),cuts=[0,1];
    // Use the same column walk as sight rays. A return path can cross
    // the entire map. Only pad the broad phase, never the zero-radius hit.
    for(const face of nearby(Math.min(a.x,b.x),Math.min(a.y,b.y),Math.max(a.x,b.x),Math.max(a.y,b.y),a,delta,1e-5)){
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
  function removeProp(id){
    if(baked&&!propCells.has(id)){const own=baked.footprint(id);if(own)propCells.set(id,own);}
    if(absent.has(id)||!propCells.has(id))return false;
    absent.add(id);
    for(const k of propCells.get(id)){
      const bucket=expand(cells.get(k));
      if(!originals.has(k))originals.set(k,bucket);
      cells.set(k,bucket.filter(f=>f.kind!=='prop'&&f.kind!=='terrainBody'||f.id!==id));
    }
    shortNeighborhoods.clear();
    return true;
  }
  function resetProps(){
    if(!absent.size)return false;
    for(const [k,bucket] of originals)cells.set(k,bucket);
    originals.clear();absent.clear();shortNeighborhoods.clear();
    return true;
  }
  const columnIdentity=(x,y)=>cells.get(key(column(x),row(y)));
  return {columnIdentity,/** Everything the loop above found, for world3d-collision-index.mjs. */
    index:()=>({cells,heights,planarBits,count,pitch,triangles,left,top,right,bottom,minZ,bodyMaxZ}),removed:id=>absent.has(id),removeProp,resetProps,sweep,occluded,support,sampleSupport,supportSpans,solidAt,freeSegments,faces:nearby,bounds:packet.bounds,stats:{triangles,cells:cells.size,minZ,get expanded(){return compact?expanded:triangles;}}};
}
