export const WATER_DEPTH_LIMIT = .5;
const EPS = 1e-7;
const finite = Number.isFinite;
const signedArea = (a,b,c) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const at = (a,b,t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const depth = (point,level) => level-point[2];

export function area(polygon) {
  let sum=0;
  for(let i=1;i+1<polygon.length;i++)sum+=signedArea(polygon[0],polygon[i],polygon[i+1]);
  return sum/2;
}

/** Exact plane clip of one authored triangle, in CCW world XY. */
export function wetPolygon(triangle,level) {
  if(!triangle?.some(p=>depth(p,level)>EPS))return [];
  const polygon=[];
  for(let i=0;i<3;i++){
    const a=triangle[i],b=triangle[(i+1)%3],da=depth(a,level),db=depth(b,level);
    if(da>=0)polygon.push([a[0],a[1],level,da]);
    if(da*db<0)polygon.push([...at(a,b,da/(da-db)),level,0]);
  }
  return area(polygon)>EPS?polygon:[];
}

export function segmentRange(a,b,level) {
  const da=depth(a,level),db=depth(b,level);
  if(Math.max(da,db)<=EPS)return;
  if(da>=0&&db>=0)return [0,1];
  const t=da/(da-db);
  return da>0?[0,t]:[t,1];
}

const neighbors=[[[0,-1,1,'x',0,0],[1,0,2,'y',1,0],[0,0,0]],
  [[0,0,2],[0,1,0,'x',0,1],[-1,0,1,'y',0,0]]];

const neighborHalf=[1,0];

export function edgeAt(geometry,index,edge) {
  const {width,height}=geometry.grid,c=index>>1,half=index%2;
  const x=c%width,y=Math.floor(c/width);
  const [dx,dy,side,axis,ex,ey]=neighbors[half][edge];
  const nx=x+dx,ny=y+dy,to=geometry.cell(nx,ny);
  const cliff=axis&&geometry.edges.has(`cliff:${axis}:${x+ex}:${y+ey}`);
  return {index:to<0?-1:to*2+neighborHalf[half],side,cliff,
    open:nx<0||ny<0||nx>=width||ny>=height};
}

export const faceAt=(geometry,index)=>geometry.cells[index>>1]?.[index%2];
export const refAt=(geometry,index)=>[Math.floor(index/2)%geometry.grid.width,
  Math.floor(index/2/geometry.grid.width),index%2];

export function waterHalfRefs(row) {
  return row.halves??row.cells.flatMap(p=>Array.isArray(p)&&p.length===2?[[...p,0],[...p,1]]:[]);
}

export function waterCells(halves) {
  return [...new Map(halves.map(([x,y])=>[`${x},${y}`,[x,y]])).values()]
    .sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
}

export function referenceIndex(geometry,reference) {
  if(!Array.isArray(reference)||reference.length!==3||!reference.every(Number.isInteger))return -1;
  const [x,y,half]=reference,cell=geometry.cell(x,y);
  return cell<0||half<0||half>1?-1:cell*2+half;
}

function contains(p,face) {
  return face.every((a,i)=>signedArea(a,face[(i+1)%face.length],p)>=-EPS);
}

export function seedIndex(geometry,seed,getPolygon,eligible=()=>true) {
  if(!seed||![seed.x,seed.y].every(finite))return -1;
  const {origin,cellMeters}=geometry.grid;
  const x=Math.floor((seed.x-origin[0])/cellMeters),y=Math.floor((seed.y-origin[1])/cellMeters);
  const point=[seed.x,seed.y],candidates=[];
  const target=seed.triangle===undefined?undefined:referenceIndex(geometry,seed.triangle);
  // Include both sides of an exact cell edge, but choose a single fan.
  for(const dy of [0,-1,1])for(const dx of [0,-1,1]){
    const cell=geometry.cell(x+dx,y+dy);
    if(cell<0)continue;
    for(let half=0;half<2;half++){
      const index=cell*2+half,face=faceAt(geometry,index);
      if(target!==undefined&&index!==target||!eligible(index)||!contains(point,face))continue;
      const z=face.reduce((sum,a,i)=>sum+a[2]*signedArea(point,face[(i+1)%3],face[(i+2)%3]),0)/
        signedArea(...face);
      candidates.push({index,z});
    }
  }
  // A top-view click exactly on a split belongs to the uppermost surface.
  candidates.sort((a,b)=>b.z-a.z||a.index-b.index);
  const first=candidates[0];
  if(!first||!getPolygon(first.index).length||!contains(point,getPolygon(first.index))||
    getPolygon(first.index)[0][2]-first.z<=EPS)return -1;
  return first.index;
}

function eachWetEdge(geometry,index,level,visit) {
  const face=faceAt(geometry,index);
  for(let edge=0;edge<3;edge++){
    const a=face[edge],b=face[(edge+1)%3],range=segmentRange(a,b,level);
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(range&&(range[1]-range[0])*length>EPS)visit(edgeAt(geometry,index,edge),range,a,b,length);
  }
}

function overlapsEdge(geometry,other,range,length,level) {
  const face=faceAt(geometry,other.index);
  if(!face)return false;
  const opposite=segmentRange(face[other.side],face[(other.side+1)%3],level);
  return opposite&&(Math.min(range[1],1-opposite[0])-Math.max(range[0],1-opposite[1]))*length>EPS;
}

function connected(geometry,start,level,getPolygon,eligible=()=>true) {
  const visited=new Set([start]),queue=[start];
  for(let i=0;i<queue.length;i++){
    eachWetEdge(geometry,queue[i],level,(other,range,a,b,length)=>{
      const next=other.index;
      if(next<0||other.cliff||visited.has(next)||!eligible(next)||!getPolygon(next).length||
        !overlapsEdge(geometry,other,range,length,level))return;
      visited.add(next);queue.push(next);
    });
  }
  return visited;
}

/** Read only. The caller decides when to commit this triangle membership. */
export function previewFlood(geometry,water,seed,level,{excludeId}={}) {
  if(!finite(level)||Math.abs(level)>1e5)throw Error('유효한 절대 수위를 입력하세요.');
  const cache=new Map();
  const polygon=index=>{
    if(!cache.has(index))cache.set(index,wetPolygon(faceAt(geometry,index),level));
    return cache.get(index);
  };
  const start=seedIndex(geometry,seed,polygon);
  if(start<0)throw Error('시작점이 수위 아래의 지면에 닿지 않습니다. 물에 잠길 지면을 클릭하세요.');
  const wet=connected(geometry,start,level,polygon);
  const own=new Map();
  for(const row of water){
    if(!row||row.id===excludeId||!finite(row.level)||!Array.isArray(row.cells)||
      row.halves!==undefined&&!Array.isArray(row.halves))continue;
    for(const ref of waterHalfRefs(row)){
      const index=referenceIndex(geometry,ref);
      if(index<0||!wetPolygon(faceAt(geometry,index),row.level).length)continue;
      if(!own.has(index))own.set(index,new Set());
      own.get(index).add(row);
    }
  }
  const openEdges=[],contactByKey=new Map();
  const contact=(row,kind)=>contactByKey.set(`${row.id}/${kind}`,{id:row.id,kind,level:row.level,
    differentLevel:Math.abs(row.level-level)>EPS});
  for(const index of wet){
    for(const row of own.get(index)??[])contact(row,'overlap');
    eachWetEdge(geometry,index,level,(other,range,a,b,length)=>{
      if(other.open)openEdges.push(range.map(t=>at(a,b,t)));
      for(const row of own.get(other.index)??[])
        if(overlapsEdge(geometry,other,range,length,row.level))contact(row,other.cliff?'cliff':'adjacent');
    });
  }
  const indices=[...wet].sort((a,b)=>a-b),halves=indices.map(index=>refAt(geometry,index));
  const polygons=indices.map(polygon);
  return {seed:{x:seed.x,y:seed.y,...(seed.triangle===undefined?null:{triangle:refAt(geometry,start)})},
    level,halves,cells:waterCells(halves),polygons,
    area:polygons.reduce((total,p)=>total+area(p),0),openEdges,contacts:[...contactByKey.values()]};
}

/** Materialize fixed membership over the current ground without adding new faces. */
export function compileWater(geometry,rows,{claim,attempt,issue,render,auto=false}) {
  const regions=new Map(),owners=new Map(),deepWater=[];
  for(const row of rows)attempt(row,'water',()=>{
    const id=claim(row,'water');
    if(!finite(row.level)||Math.abs(row.level)>1e5||!Array.isArray(row.flow)||row.flow.length!==2||!row.flow.every(finite)||
      !Array.isArray(row.cells)||!row.cells.length||row.halves!==undefined&&!Array.isArray(row.halves))
      throw Error(`${id}: invalid water level, flow or membership`);
    const region={...row,members:new Set(),triangleMembers:new Set(),wetFaces:new Map()};
    regions.set(id,region);
    const summaries=new Set();
    function report(key,message){
      if(!summaries.has(key)){summaries.add(key);issue(false,id,message);}
    }
    const cellKeys=new Set(),validCells=[];
    for(const p of row.cells){
      if(!Array.isArray(p)||p.length!==2||!p.every(Number.isInteger)||geometry.cell(...p)<0||cellKeys.has(p.join(','))){
        report('cell',`water cell ${p} is void, outside the grid, or duplicated`);continue;
      }
      cellKeys.add(p.join(','));validCells.push(p);
    }
    const indices=new Set(),ownedCells=new Set();
    const refs=row.halves??waterHalfRefs({cells:validCells});
    for(const ref of refs){
      const index=referenceIndex(geometry,ref);
      if(index<0||indices.has(index)){report('face',`water triangle ${ref} is void, outside the grid, or duplicated`);continue;}
      indices.add(index);ownedCells.add((index>>1));
      const ground=faceAt(geometry,index),polygon=wetPolygon(ground,row.level);
      if(!polygon.length){
        if(row.halves)report('dry',`water triangle ${ref} is dry at ${row.level} m`);
        continue;
      }
      const previous=owners.get(index);
      if(previous){report(`overlap:${previous.id}`,`water overlaps ${previous.id} at triangle ${ref}`);continue;}
      owners.set(index,region);
      region.members.add((index>>1));region.triangleMembers.add(index);region.wetFaces.set(index,polygon);
      render(row,polygon,index>>1,index);
      const limit=row.level-WATER_DEPTH_LIMIT;
      const deep=wetPolygon(ground,limit);
      if(deep.length)deepWater.push({id,points:deep.map(([x,y,z,d])=>[x,y,z-d])});
    }
    if(row.halves){
      if(ownedCells.size!==validCells.length||validCells.some(p=>!ownedCells.has(geometry.cell(...p))))
        report('membership','water cells must match the triangle membership');
      if(!row.seed)report('seed','triangle water requires its original fill seed');
      const polygon=index=>region.wetFaces.get(index)??[];
      if(row.seed){
        const start=seedIndex(geometry,row.seed,polygon,index=>indices.has(index));
        if(start<0)report('seed','water fill seed is dry or outside the owned wet triangles');
        else if(connected(geometry,start,row.level,polygon,index=>region.wetFaces.has(index)).size!==region.wetFaces.size)
          report('disconnected','owned wet triangles are disconnected from the seed');
      }
    }else for(const p of validCells)
      if(!region.members.has(geometry.cell(...p)))report('dry',`water cell ${p} is dry at ${row.level} m`);
  });

  const reported=new Set();
  if(!auto)for(const [index,row] of owners)eachWetEdge(geometry,index,row.level,(other,range,a,b,length)=>{
    if(other.index<0||other.cliff)return;
    const adjacent=owners.get(other.index);
    if(adjacent===row)return;
    const boundary=adjacent&&overlapsEdge(geometry,other,range,length,adjacent.level);
    const report=(key,message)=>{
      const code=`${row.id}/${key}`;
      if(!reported.has(code)){reported.add(code);issue(false,row.id,message);}
    };
    if(boundary&&Math.abs(adjacent.level-row.level)>EPS)
      report(`level:${adjacent.id}`,`different water levels require a cliff between ${row.id} and ${adjacent.id}`);
    else if(!boundary)
      report(`leak:${adjacent?.id??''}`,`wet edge leaks into unassigned triangle ${refAt(geometry,other.index)}`);
  });
  return {regions,deepWater};
}
