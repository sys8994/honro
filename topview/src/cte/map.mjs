import {buildWorldCollision} from '../world3d-collision.mjs';
import {createCteMovement, MAX_WALK_SLOPE} from './movement.mjs';

export const CTE_SCHEMA = 1;
export const GROUND_MATERIALS = ['grass', 'path', 'dirt', 'rock'];
const EPS = 1e-7;
const SCALE = 112.5;
const finite = Number.isFinite;
const pair = v => Array.isArray(v) && v.length === 2 && v.every(finite);
const key = (x, y) => x + ',' + y;
const fail = (at, why) => { throw new Error(`${at}: ${why}`); };
const check = (test, at, why) => { if (!test) fail(at, why); };
const signedArea = ([a,b,c]) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const mix = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.keys(value).sort().map(k => [k,stable(value[k])]));
  return value;
}
export const serializeCteMap = source => JSON.stringify(stable(source), null, 2) + '\n';
export const loadCteMap = text => JSON.parse(text);

function gridGeometry(source) {
  const {grid, terrain} = source;
  const {width:w,height:h,cellMeters:step,origin} = grid ?? {};
  check(Number.isInteger(w) && Number.isInteger(h) && w>0 && h>0 && w*h<=65536
    && finite(step) && step>=.4 && step<=8 && pair(origin) && origin.every(v=>Math.abs(v)<=1e6),
    'grid', 'invalid dimensions, origin or cell size');
  check(typeof terrain?.surfaceId === 'string' && terrain.surfaceId, 'terrain.surfaceId', 'required');
  const {heights,materials,voidMask,cliffEdges,splitVertices} = terrain;
  const validHeight=z=>finite(z)&&Math.abs(z)<=1e5;
  check(Array.isArray(heights) && heights.length===(w+1)*(h+1) && heights.every(validHeight),
    'terrain.heights', 'expected finite row-major vertex heights');
  check(Array.isArray(materials) && materials.length===w*h && materials.every(m=>GROUND_MATERIALS.includes(m)),
    'terrain.materials', 'expected one registered material per cell');
  check(Array.isArray(voidMask) && voidMask.length===w*h && voidMask.every(v=>typeof v==='boolean'),
    'terrain.voidMask', 'expected one boolean per cell');
  check(Array.isArray(cliffEdges) && Array.isArray(splitVertices), 'terrain', 'cliffEdges and splitVertices must be arrays');
  const cell = (x,y) => x>=0&&y>=0&&x<w&&y<h&&!voidMask[y*w+x] ? y*w+x : -1;
  const vertex = (x,y) => y*(w+1)+x;
  const xy = (x,y) => [origin[0]+x*step,origin[1]+y*step];
  const edges = new Map(), incident = new Map();
  for (const edge of cliffEdges) {
    const {x,y,axis} = edge ?? {};
    const at = `cliffEdges ${axis}(${x},${y})`;
    check(Number.isInteger(x)&&Number.isInteger(y)&&(axis==='x'||axis==='y'),at,'invalid grid edge');
    const horizontal = axis==='x';
    const cells = horizontal?[cell(x,y-1),cell(x,y)]:[cell(x-1,y),cell(x,y)];
    check(cells.every(c=>c>=0),at,'an explicit cliff needs two active cells');
    const end = [x+Number(horizontal),y+Number(!horizontal)];
    const id = `cliff:${axis}:${x}:${y}`;
    check(!edges.has(id),at,'duplicate edge');
    const row = {id,cells,ends:[[x,y],end],horizontal};
    edges.set(id,row);
    for (const point of row.ends) {
      const i = vertex(...point);
      if (!incident.has(i)) incident.set(i,[]);
      incident.get(i).push(row);
    }
  }
  const overrides = new Map();
  for (const split of splitVertices) {
    const {x,y,cellX,cellY,z} = split ?? {};
    const at = `splitVertices (${x},${y}) / (${cellX},${cellY})`;
    check([x,y,cellX,cellY].every(Number.isInteger) && validHeight(z)
      && x>=0 && x<=w && y>=0 && y<=h,at,'invalid vertex or height');
    const c = cell(cellX,cellY);
    const i = vertex(x,y);
    check(c>=0 && Math.abs(x-cellX-.5)===.5 && Math.abs(y-cellY-.5)===.5,
      at,'override must name an active incident cell');
    const address = key(i,c);
    check(!overrides.has(address),at,'duplicate override');
    overrides.set(address,{z,at});
  }
  const groups = new Map();
  for (const [i,seams] of incident) {
    const x=i%(w+1), y=Math.floor(i/(w+1));
    const ring=[cell(x-1,y-1),cell(x,y-1),cell(x,y),cell(x-1,y)];
    const components=new Map(ring.filter(c=>c>=0).map(c=>[c,c]));
    for (let j=0;j<4;j++) {
      const a=ring[j], b=ring[(j+1)%4];
      if (a<0||b<0||seams.some(e=>e.cells.includes(a)&&e.cells.includes(b))) continue;
      const from=components.get(b), to=Math.min(components.get(a),from);
      const other=Math.max(components.get(a),from);
      for (const [c,label] of components) if (label===other) components.set(c,to);
    }
    const values=new Map();
    for (const [c,group] of components) {
      const address=key(i,c), override=overrides.get(address);
      if (!override) continue;
      check(!values.has(group),override.at,'one height override per connected fan');
      values.set(group,override.z);
      overrides.delete(address);
    }
    const heightsByCell=new Map([...components].map(([c,g])=>[c,values.get(g)??heights[i]]));
    const junction=[...new Set(heightsByCell.values())].sort((a,b)=>a-b);
    for(let j=1;j<junction.length;j++){
      const z=(junction[j-1]+junction[j])/2;
      const wallCount=seams.filter(({cells:[a,b]})=>(heightsByCell.get(a)>z)!==(heightsByCell.get(b)>z)).length;
      check(wallCount<=2,`cliff vertex (${x},${y})`,'more than two wall faces share a vertical segment');
    }
    groups.set(i,heightsByCell);
  }
  for (const override of overrides.values()) fail(override.at,'vertex does not touch a cliff');
  const corner = (x,y,c) => [...xy(x,y),groups.get(vertex(x,y))?.get(c)??heights[vertex(x,y)]];
  const cells=[];
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const c=cell(x,y);
    if(c<0){cells.push(null);continue;}
    const a=corner(x,y,c),b=corner(x+1,y,c),c1=corner(x+1,y+1,c),d=corner(x,y+1,c);
    cells.push([[a,b,c1],[a,c1,d]]);
  }
  return {grid,xy,cell,vertex,groups,corner,edges,cells};
}

function wetPolygon(triangle, level) {
  const result=[];
  for (let j=0;j<3;j++) {
    const a=triangle[j],b=triangle[(j+1)%3],da=level-a[2],db=level-b[2];
    if(da>EPS) result.push([a[0],a[1],level,da]);
    if ((da>EPS)!==(db>EPS)) result.push([...mix(a,b,da/(da-db)).slice(0,2),level,0]);
  }
  return result;
}

function builder() {
  const collision=new Map(), surfaces={}, surfaceFields={}, surfaceEffects={};
  function triangle(kind,id,surfaceId,landable,points,material,water,triangleId) {
    const [a,b,c]=points;
    const ab=b.map((n,i)=>n-a[i]),ac=c.map((n,i)=>n-a[i]);
    if (Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],signedArea(points))<=EPS) return;
    const groupKey=JSON.stringify([kind,id,surfaceId,landable,material]);
    if (!collision.has(groupKey)) collision.set(groupKey,{kind,id,surfaceId,landable,material,points:[],triangleIds:[]});
    const group=collision.get(groupKey);
    group.triangleIds.push(triangleId??`${id}/${kind}/${Number(landable)}/${group.triangleIds.length}`);
    group.points.push(...points.flatMap(p=>p.slice(0,3)));
    if (!material) return;
    surfaces[material]??=[];
    surfaceFields[material]??=[];
    // XYZ -> Three XZY reverses winding.
    for (const [x,y,z,depth=0] of [a,c,b]) {
      surfaces[material].push(x,z,y);
      surfaceFields[material].push(0,water?.flow[0]??0,water?.flow[1]??0,depth);
      if(water)(surfaceEffects.water??=[]).push(Math.min(1,depth));
    }
  }
  function quad(kind,id,surfaceId,landable,[a,b,c,d],material) {
    triangle(kind,id,surfaceId,landable,[a,b,c],material);
    triangle(kind,id,surfaceId,landable,[a,c,d],material);
  }
  return {triangle,quad,surfaces,surfaceFields,surfaceEffects,collision};
}

function addCliffs(geometry, mesh) {
  const {edges,corner,groups,vertex}=geometry;
  return [...edges.values()].map(({id,cells,ends,horizontal})=>{
    const [a,b]=ends.map(p=>corner(...p,cells[0]));
    const [c,d]=ends.map(p=>corner(...p,cells[1]));
    const p=a[2]-c[2], q=b[2]-d[2];
    check(p*q>=0,id,'cliff drop reverses sign along the edge');
    // Split the vertical boundary at all incident heights. Adjacent walls
    // therefore share their boundary segments at bends and junctions.
    const columns=ends.map((point,i)=>{
      const low=Math.min([a,b][i][2],[c,d][i][2]), high=Math.max([a,b][i][2],[c,d][i][2]);
      const heights=[...new Set(groups.get(vertex(...point)).values())].filter(z=>z>=low&&z<=high).sort((u,v)=>u-v);
      return heights.map(z=>[a,b][i].slice(0,2).concat(z));
    });
    const [left,right]=columns;
    const forward=horizontal ? p+q<0 : p+q>0;
    const face=points=>mesh.triangle('cliff',id,id,false,forward?points:points.toReversed(),'cliff');
    let i=0,j=0;
    while(i+1<left.length||j+1<right.length) {
      if(j+1===right.length||i+1<left.length&&left[i+1][2]<=right[j+1][2]) {
        face([left[i],right[j],left[++i]]);
      } else face([left[i],right[j],right[++j]]);
    }
    return {id,ends:[a.slice(0,2),b.slice(0,2)],heights:[[a[2],b[2]],[c[2],d[2]]]};
  });
}

function addWater(water,geometry,mesh,claim) {
  const {grid,cells}=geometry;
  const owner=new Map(), regions=new Map();
  for(const row of water) {
    const id=claim(row,'water');
    check(finite(row.level)&&pair(row.flow)&&Array.isArray(row.cells)&&row.cells.length,id,'invalid water level, flow or cells');
    const members=new Set();
    for(const point of row.cells) {
      check(pair(point)&&point.every(Number.isInteger),id,'invalid water cell');
      const c=geometry.cell(...point);
      check(c>=0&&!owner.has(c),id,`water cell ${point} is void, outside the grid, or already assigned`);
      owner.set(c,row);
      members.add(c);
      let wet=false;
      for(const ground of cells[c]) {
        const polygon=wetPolygon(ground,row.level);
        for(let i=1;i+1<polygon.length;i++) {
          const face=[polygon[0],polygon[i],polygon[i+1]];
          if(Math.abs(signedArea(face))<=EPS)continue;
          wet=true;
          mesh.triangle('water',id,id,false,face,'water',row);
        }
      }
      check(wet,id,`water cell ${point} is dry at ${row.level} m`);
    }
    regions.set(id,{...row,members});
  }
  const {width:w}=grid;
  for (const [c,row] of owner) {
    const x=c%w,y=Math.floor(c/w);
    for(const [dx,dy,a,b] of [[-1,0,[x,y],[x,y+1]],[1,0,[x+1,y],[x+1,y+1]],
      [0,-1,[x,y],[x+1,y]],[0,1,[x,y+1],[x+1,y+1]]]) {
      const nx=x+dx,ny=y+dy,adjacent=geometry.cell(nx,ny);
      if(nx<0||ny<0||nx>=w||ny>=grid.height||owner.has(adjacent))continue;
      const closedByCliff=geometry.edges.has(`cliff:${dx?'y':'x'}:${a[0]}:${a[1]}`);
      check(closedByCliff||[a,b].every(p=>geometry.corner(...p,c)[2]>=row.level-EPS),
        row.id,`wet edge leaks into unassigned cell ${nx},${ny}`);
    }
    for(const [dx,dy] of [[1,0],[0,1]]) {
      const next=owner.get(geometry.cell(x+dx,y+dy));
      if(!next || next.level===row.level) continue;
      const axis=dx?'y':'x';
      check(geometry.edges.has(`cliff:${axis}:${x+dx}:${y+dy}`),row.id,
        `different water levels require a cliff at cell ${x},${y}`);
    }
  }
  return regions;
}

const groundFace = face => face.kind==='ground';
const waterFace = face => face.kind==='water';
const readFaces = mesh => ({version:1,surfaces:[...mesh.collision.values()]});
const collisionFor = (mesh,bounds) => buildWorldCollision({collision:readFaces(mesh),bounds});

function addStructures(rows,mesh,collision,water,cellMeters,claim) {
  const links=[],falls=[];
  const atGround=(x,y)=>collision.support(x,y,Infinity,groundFace);
  for (const row of rows) {
    const id=claim(row,'structures');
    if(row.kind==='waterfall') {
      const upper=water.get(row.from),lower=water.get(row.to);
      check(upper&&lower&&upper.level>lower.level&&pair(row.start)&&pair(row.end),id,'invalid waterfall or water region');
      const [a,b]=[row.start,row.end],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      check(len>EPS,id,'empty waterfall lip');
      const normal=[-(b[1]-a[1])/len,(b[0]-a[0])/len];
      for(let i=0,n=Math.ceil(len/.1);i<=n;i++) {
        const p=mix(a,b,i/n);
        const samples=[-1,1].map(f=>collision.support(p[0]+f*.025*normal[0],p[1]+f*.025*normal[1],Infinity,waterFace));
        check(samples.some(s=>s?.id===upper.id)&&samples.some(s=>s?.id===lower.id),id,
          `lip does not meet both water regions at ${p.join(',')}`);
      }
      const points=[[...a,lower.level],[...b,lower.level],[...b,upper.level],[...a,upper.level]];
      const curtain=[points[0],points[1],points[2],points[0],points[2],points[3]].flatMap(([x,y,z])=>[x,z,y]);
      mesh.quad('water',id,id,false,points);
      falls.push({id,curtain});
      continue;
    }
    check(['bridge','ramp','stairs'].includes(row.kind)&&pair(row.start)&&pair(row.end)&&finite(row.width)&&row.width>=.8,
      id,'invalid connector kind, endpoints or width');
    const [a,b]=[row.start,row.end],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    check(len>=cellMeters/2,id,'connector is too short');
    const dir=[(b[0]-a[0])/len,(b[1]-a[1])/len], across=[-dir[1],dir[0]], half=row.width/2;
    const xy=(t,u=0)=>[a[0]+t*dir[0]+u*across[0],a[1]+t*dir[1]+u*across[1]];
    const endZ=[atGround(...a)?.z,atGround(...b)?.z];
    const sampleCount=Math.ceil(row.width/.15);
    for (const [end,distance] of [0,len].entries()) {
      const outward=end?1:-1;
      for(let i=0;i<=sampleCount;i++) {
        const side=-half+row.width*i/sampleCount;
        const p=xy(distance,side),foot=atGround(...p);
        const outside=xy(distance+.025*outward,side),dry=atGround(...outside);
        const wet=collision.support(...outside,Infinity,waterFace);
        check(foot&&dry&&Math.abs(foot.z-endZ[end])<.025&&Math.abs(dry.z-endZ[end])<.05&&
          dry.normal.z>=Math.cos(MAX_WALK_SLOPE) && (!wet||wet.z<=dry.z+EPS),id,
          `endpoint ${end+1} lacks dry full-width support at ${p.join(',')}`);
      }
    }
    const [low,high]=endZ, dz=high-low;
    const count=row.kind==='stairs'?Math.max(1,Math.ceil(Math.abs(dz)/.24)+1):1;
    check(count===1?Math.abs(dz)/len<=Math.tan(MAX_WALK_SLOPE)+EPS:len/count>=.23,id,'connector grade or stair tread is unsafe');
    const kind=row.kind==='bridge'?'deck':row.kind, material=row.kind==='bridge'?'cteDeck':kind;
    let previous=low;
    for(let i=0;i<count;i++) {
      const from=len*i/count,to=len*(i+1)/count;
      const z0=count===1?low:low+dz*i/(count-1), z1=count===1?high:z0;
      const point=(t,u,z)=>[...xy(t,u),z];
      const tl=point(from,-half,z0),tr=point(from,half,z0),bl=point(to,-half,z1),br=point(to,half,z1);
      mesh.quad(kind,id,id,true,[tl,bl,br,tr],material);
      if(i)mesh.quad('riser',id,id,false,[tl,tr,point(from,half,previous),point(from,-half,previous)],'riser');
      if(row.kind==='bridge') {
        const down=([x,y,z])=>[x,y,z-.18];
        mesh.quad('deck',id,id,false,[down(tr),down(br),down(bl),down(tl)],material);
        for(const [u,v] of [[tl,bl],[bl,br],[br,tr],[tr,tl]]) mesh.quad('deck',id,id,false,[v,u,down(u),down(v)],material);
      }
      const n=Math.ceil((to-from)/.15);
      for(let j=1;j<=n;j++) for(let k=0;k<=sampleCount;k++) {
        const f=(j-.5)/n,p=xy(from+(to-from)*f,-half+row.width*k/sampleCount);
        const floor=atGround(...p),wet=collision.support(...p,Infinity,waterFace);
        const z=z0+(z1-z0)*f;
        check((!floor||floor.z<z-EPS)&&(!wet||wet.z<z-EPS),id,
          `connector intersects terrain or water at ${p.join(',')}`);
        for(const link of links) check(!linkContains(link,...p),id,`connector overlaps ${link.id}`);
      }
      previous=z1;
    }
    links.push({id,kind:row.kind,start:a,end:b,dir,across,width:row.width,length:len,endZ});
  }
  return {links,falls};
}

function linkContains(link,x,y) {
  const dx=x-link.start[0],dy=y-link.start[1];
  const t=dx*link.dir[0]+dy*link.dir[1],u=dx*link.across[0]+dy*link.across[1];
  return t>EPS&&t<link.length-EPS&&Math.abs(u)<link.width/2-EPS;
}

/** Resolve a draft anchor against the current geometry and catalog. */
export function resolveCtePlacement(row,{collision,movement,bounds,doodads={},placements=[]}) {
  const prop=row.kind==='doodad'&&Object.hasOwn(doodads,row.asset)?doodads[row.asset]:undefined;
  const {id,x:px,y:py}=row;
  check([px,py,row.zOffset??0].every(finite)&&(row.kind==='unit'||prop),id,'invalid actor coordinates or unregistered Doodad');
  const scale=row.scale??1;
  check(finite(scale)&&scale>0&&(row.rotation===undefined||finite(row.rotation)),id,'invalid scale or rotation');
  const radius=row.radius??(prop?Math.max(prop.rx/40,prop.ry/27.5)*scale:.36);
  check(finite(radius)&&radius>0,id,'invalid footprint radius');
  const surface=collision.support(px,py,row.ceiling??Infinity,f=>f.landable&&f.surfaceId===row.surfaceId);
  const z=row.airborne ? row.z : surface?.z+(row.zOffset??0);
  check(finite(z)&&px-radius>=bounds[0]-EPS&&py-radius>=bounds[1]-EPS&&px+radius<=bounds[2]+EPS&&py+radius<=bounds[3]+EPS,
    id,`invalid support ${row.surfaceId} at (${px}, ${py})`);
  if(!row.airborne) {
    const issue=movement.standIssue(surface,radius);
    check(!issue,id,`${issue} at (${px}, ${py})`);
    if(prop) check(movement.footprint(surface,radius).every(f=>f&&prop.surfaces.includes(f.material)),id,
      `Doodad footprint has an invalid material at (${px}, ${py})`);
  } else check(!collision.solidAt({x:px,y:py,z}),id,'airborne anchor lies inside terrain');
  for(const other of placements)
    if(other.id!==id)check(Math.abs(z-other.z)>2||Math.hypot(px-other.x,py-other.y)>=radius+other.radius,
      id,`footprint overlaps ${other.id} at (${px}, ${py})`);
  return {...row,z,radius,blocksMovement:!!prop?.movement,blocksProjectile:!!prop?.projectile,
    ...(prop?{visual:{width:prop.width*scale,height:prop.height*scale,anchor:prop.anchor}}:{})};
}

export function buildCtePacket(source,doodads={}) {
  check(source?.schemaVersion===CTE_SCHEMA,'schemaVersion','unsupported CTE schema');
  check(typeof source.mapId==='string'&&/^[a-z0-9][a-z0-9-]*$/.test(source.mapId),'mapId','expected a stable lowercase ID');
  const {terrain,water,structures,entities,locations,environment,campaign}=source;
  check([water,structures,entities,locations].every(Array.isArray),'source','water, structures, entities and locations must be arrays');
  const geometry=gridGeometry(source),{grid,cells}=geometry;
  const {width:w,height:h,origin:[x,y],cellMeters:m}=grid;
  const bounds=[x,y,x+w*m,y+h*m];
  const playBounds=source.playBounds??bounds,cameraBounds=environment?.cameraBounds??bounds;
  const rectangle=r=>Array.isArray(r)&&r.length===4&&r.every(finite)&&r[0]<r[2]&&r[1]<r[3];
  check(rectangle(playBounds)&&playBounds[0]>=bounds[0]&&playBounds[1]>=bounds[1]
    &&playBounds[2]<=bounds[2]&&playBounds[3]<=bounds[3],'playBounds','expected a rectangle inside the terrain grid');
  check(rectangle(cameraBounds),'environment.cameraBounds','expected a world XY rectangle');
  const ids=new Set([terrain.surfaceId]);
  const claim=(row,group)=>{
    const id=row?.id;
    check(typeof id==='string'&&id&&!ids.has(id),group,`missing or duplicate ID ${id}`);
    ids.add(id);
    return id;
  };
  const mesh=builder();
  for(const [i,faces] of cells.entries())
    for(const [half,face] of (faces??[]).entries())
      mesh.triangle('ground',terrain.surfaceId,terrain.surfaceId,true,face,terrain.materials[i],null,`${terrain.surfaceId}/cell/${i}/${half}`);
  const cliffs=addCliffs(geometry,mesh);
  for(const {id} of cliffs)claim({id},'terrain.cliffEdges');
  const regions=addWater(water,geometry,mesh,claim);
  const {links,falls}=addStructures(structures,mesh,collisionFor(mesh,bounds),regions,m,claim);
  for(const location of locations) {
    const id=claim(location,'locations'), r=location.rect;
    check(typeof location.name==='string'&&typeof location.note==='string'&&r&&[r.x,r.y,r.width,r.height].every(finite)
      &&r.width>0&&r.height>0&&r.x>=x&&r.y>=y&&r.x+r.width<=bounds[2]+EPS&&r.y+r.height<=bounds[3]+EPS,
      id,'invalid location rectangle, name or note');
  }
  const cte={schemaVersion:CTE_SCHEMA,mapId:source.mapId,grid:{width:w,height:h,cellMeters:m,origin:[x,y]},
    terrainSurfaceId:terrain.surfaceId,voidMask:terrain.voidMask,cliffs,links,playBounds};
  const collision=collisionFor(mesh,bounds);
  const movement=createCteMovement({cte,bounds},collision);
  const placements=[];
  for(const row of entities) {
    claim(row,'entities');
    placements.push(resolveCtePlacement(row,{collision,movement,bounds:playBounds,doodads,placements}));
  }
  for(const p of placements.filter(p=>p.blocksProjectile)) {
    const {x,y,z,radius:r,id}=p, height=p.asset.startsWith('pine')?3:p.asset.startsWith('rock')?.8:1.5;
    const points=Array.from({length:8},(_,i)=>[x+r*Math.cos(i*Math.PI/4),y+r*Math.sin(i*Math.PI/4),z-.15]);
    const top=points.map(([a,b])=>[a,b,z+height]);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      mesh.quad('prop',id,p.surfaceId,false,[points[i],points[j],top[j],top[i]]);
      if(i>0&&i<7){
        mesh.triangle('prop',id,p.surfaceId,false,[top[0],top[i],top[i+1]]);
        mesh.triangle('prop',id,p.surfaceId,false,[points[0],points[i+1],points[i]]);
      }
    }
  }
  return {version:2,cte,metersPerCell:m,bounds,cameraBounds,connectors:[],bridges:[],falls,placements,
    environment,campaign,collision:readFaces(mesh),surfaces:mesh.surfaces,
    surfaceFields:mesh.surfaceFields,surfaceEffects:mesh.surfaceEffects};
}

// Compatibility units are unprojected. Only the camera/minimap use pixel scaling.
export function cteRuntimeMap(packet) {
  const {width,height,cellMeters,origin}=packet.cte.grid;
  const cell=cellMeters*SCALE,tileWidth=64,tileHeight=44;
  const anchors=Object.fromEntries(packet.placements.filter(p=>p.kind==='unit').map(p=>[p.id,{
    x:(p.x-origin[0])/cellMeters,y:(p.y-origin[1])/cellMeters
  }]));
  anchors.crosswind??=anchors['p-archer']??{x:width/2,y:height/2};
  const objects=packet.placements.filter(p=>p.kind==='doodad').map(p=>({...p.visual,id:p.id,asset:p.asset,
    x:(p.x-origin[0])/cellMeters,y:(p.y-origin[1])/cellMeters,cteAnchor:p,size:p.scale??1}));
  return {width,height,cell,tileWidth,tileHeight,objects,anchors,decks:[],river:[],blockedWater:[],
    terrain:[],trails:[],meta:{cte:true,stage:packet.campaign?.stage??1,title:packet.environment?.title??packet.cte.mapId,
      climate:packet.environment?.climate??'pass',revision:packet.elevationRevision,
      visualHash:packet.elevationRevision,elevationRevision:packet.elevationRevision}};
}
