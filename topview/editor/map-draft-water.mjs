import {applyCteHydrology,cteTerrainTopology,previewCteFlood} from '../src/cte/map.mjs';
import {area} from '../src/cte/water.mjs';
import {distanceToLine,shapeDistance} from './map-draft-plan.mjs';
import {terrainFade,terrainNoise} from './terrain-noise.mjs';

const EPS=1e-7;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const delta=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const unit=p=>{const n=Math.hypot(...p);return n>EPS?p.map(v=>v/n):[0,0];};
const add=(a,b,t)=>a.map((v,i)=>v+b[i]*t);
const clamp=x=>Math.max(0,Math.min(1,x));
const fade=x=>terrainFade(clamp(x));
const midpoint=range=>(range[0]+range[1])/2;
const within=(n,range)=>!range||n>=range[0]-EPS&&n<=range[1]+EPS;
const edgeKey=({axis,x,y})=>`${axis}:${x}:${y}`;

function channelProfiles(plan,grid) {
  const pools=new Map((plan.water??[]).map(row=>[row.id,{...row,radius:row.basinRadius??5,legs:[]}]));
  const gates=[];
  for(const outlet of plan.outlets??[]) {
    const source=pools.get(outlet.from),direction=unit(outlet.direction);
    const tangent=[-direction[1],direction[0]];
    const width=outlet.widthRange?midpoint(outlet.widthRange):3*grid.cellMeters;
    // A diagonal opening is an actual grid-edge staircase. Convert its
    // edge-sum width to the perpendicular span before rasterizing the lip.
    const halfWidth=width/(Math.abs(tangent[0])+Math.abs(tangent[1]))/2;
    const drop=outlet.dropRange?midpoint(outlet.dropRange):1;
    const lower=outlet.to?pools.get(outlet.to):{id:outlet.id,level:source.level-drop,legs:[],
      radius:Math.max(halfWidth*1.3,2*grid.cellMeters),seed:add(outlet.lip,direction,3*grid.cellMeters)};
    if(!outlet.to)pools.set(lower.id,lower);
    const gate={...outlet,direction,tangent,halfWidth,source,lower};
    gates.push(gate);
    source.legs.push({gate,side:-1});
    lower.legs.push({gate,side:1});
  }
  return {pools:[...pools.values()],gates};
}

function poolWeight(point,pool,cell,step,seed) {
  const fromSeed=delta(point,pool.seed);
  const integral=distance(point,pool.seed)/pool.radius;
  let radial=integral;
  for(const {gate,side} of pool.legs) {
    const {direction,tangent,lip,halfWidth}=gate;
    const relative=delta(point,lip),along=dot(relative,direction);
    const axis=delta(lip,pool.seed);
    const t=clamp(dot(fromSeed,axis)/(dot(axis,axis)||1));
    // Wet source and receiving fans meet across the ledge. Farther away
    // the basin follows its own centre line and widens toward the seed.
    const width=halfWidth+(side>0?step*.85:0);
    const radius=pool.radius+(width-pool.radius)*fade(t);
    const cross=distance(point,add(pool.seed,axis,t))/radius;
    const opening=Math.abs(dot(relative,tangent))/width;
    const gateWeight=1-fade(Math.abs(along)/(step*2.5));
    radial=Math.min(radial,cross+(opening-cross)*gateWeight);
    if((dot(delta(cell,lip),direction)<0)!==(side<0)&&Math.abs(along)<step*3&&opening<1+2.5*step/width) {
      // Imprint only the correct side of a shared physical cliff. This
      // restriction uses the owner cell, not the vertex shared by fans.
      return Infinity;
    }
  }
  const lipProximity=pool.legs.reduce((nearest,{gate})=>Math.min(nearest,
    Math.abs(dot(delta(point,gate.lip),gate.direction))/step),Infinity);
  const shoreVariation=terrainNoise(seed+83,point[0]/4.5,point[1]/4.5)*.07*fade(lipProximity/3);
  return radial+shoreVariation;
}

function basinTarget(map,point,cell,previous,pools,seed) {
  const step=map.grid.cellMeters;
  let best=Infinity,z=previous;
  for(const pool of pools) {
    const radial=poolWeight(point,pool,cell,step,seed);
    const shore=(radial-1)*pool.radius;
    if(shore>=4.5*step||radial>=best)continue;
    const depth=pool.depth??1.2,rim=pool.level+(pool.rim??.48);
    const bed=pool.level-depth*(1-fade(Math.min(radial,1)));
    // Give the dry rim enough breadth to survive sampling on triangle
    // vertices when the surrounding terrain lies below the water level.
    const target=shore<=0?bed:pool.level+(rim-pool.level)*fade(shore/(step*.8));
    const weight=1-fade((shore-2.8*step)/(1.7*step));
    z=previous+(target-previous)*weight;
    best=radial;
  }
  return z;
}

function shapeWater(map,plan,protectedAt) {
  const {width,height,cellMeters:step,origin}=map.grid;
  const previous=cteTerrainTopology(map);
  const {pools,gates}=channelProfiles(plan,map.grid);
  const seams=new Map(map.terrain.cliffEdges.map(edge=>[edgeKey(edge),edge]));
  const baselineSplits=new Map();
  for(const row of map.terrain.splitVertices) {
    const key=previous.vertex(row.x,row.y);
    if(!baselineSplits.has(key))baselineSplits.set(key,[]);
    baselineSplits.get(key).push(row);
  }
  const cellPoint=(x,y)=>[origin[0]+(x+.5)*step,origin[1]+(y+.5)*step];
  const inside=(x,y)=>previous.cell(x,y)>=0;
  const marker=({x,y,axis},a,b) => {
    if(!inside(...a)||!inside(...b))return;
    const world=previous.xy(x,y);
    const arm=axis==='x'?[1,0]:[0,1];
    const middle=add(world,arm,step*.5);
    if([world,middle,add(world,arm,step)].some(p=>protectedAt?.(...p,'terrain')))return;
    const ca=cellPoint(...a),cb=cellPoint(...b);
    if(!gates.some(({lip,direction,tangent,halfWidth})=>
      Math.abs(dot(delta(middle,lip),tangent))<=halfWidth+step*2.5&&
      (dot(delta(ca,lip),direction)<0)!==(dot(delta(cb,lip),direction)<0)))return;
    seams.set(edgeKey({x,y,axis}),{x,y,axis});
  };
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    if(y)marker({x,y,axis:'x'},[x,y-1],[x,y]);
    if(x)marker({x,y,axis:'y'},[x-1,y],[x,y]);
  }
  map.terrain.cliffEdges=[...seams.values()];
  const next=cteTerrainTopology(map,{ignoreOverrides:true});
  const heights=map.terrain.heights,splits=[];
  for(let y=0;y<=height;y++)for(let x=0;x<=width;x++) {
    const world=previous.xy(x,y),i=next.vertex(x,y);
    // An uninterrupted corner uses its single physical height. If a
    // marked seam splits it, compute each support fan independently.
    const fans=next.fans(x,y).filter(fan=>fan.length);
    if(!fans.length)continue;
    const preserve=protectedAt?.(...world,'terrain');
    let changed=false;
    const zs=fans.map(fan=>{
      const center=fan.map(c=>cellPoint(c%width,Math.floor(c/width))).reduce((a,b)=>add(a,b,1/fan.length),[0,0]);
      const z=fan.reduce((sum,c)=>sum+previous.corner(x,y,c)[2]/fan.length,0);
      const target=preserve?z:basinTarget(map,world,center,z,pools,plan.seed);
      if(Math.abs(z-target)<=EPS)return z;
      changed=true;
      return Math.round(target*1e5)/1e5;
    });
    if(!changed) {
      splits.push(...(baselineSplits.get(i)??[]));
      continue;
    }
    heights[i]=zs[0];
    for(let j=1;j<fans.length;j++)if(Math.abs(zs[j]-zs[0])>EPS) {
      const cell=Math.min(...fans[j]);
      splits.push({x,y,cellX:cell%width,cellY:Math.floor(cell/width),z:zs[j]});
    }
  }
  map.terrain.splitVertices=splits;
}

export function seedDraftWater(map,plan) {
  if(!plan.water?.length)return map;
  // Static fills find the authored wet triangles on each side of the lip.
  // Auto Hydrology discovers the actual reaches and any additional basins.
  const staticMap={...map,hydrology:undefined};
  const rows=map.water.slice();
  for(const {id,seed:[x,y],level,flow,autoFlow} of plan.water??[]) {
    let fill;
    try {
      fill=previewCteFlood({...staticMap,water:rows},{x,y},level,{excludeId:id});
    }catch(error) {
      throw Error(`${id} · ${error.message}`,{cause:error});
    }
    const row={id,seed:fill.seed,level,flow:flow??[0,0],cells:fill.cells,halves:fill.halves,
      ...(autoFlow===false?{autoFlow:false}:null)};
    const index=rows.findIndex(old=>old.id===id);
    if(index<0)rows.push(row);else rows[index]=row;
  }
  return applyCteHydrology({...map,water:rows,waterPolicy:'depth',
    hydrology:{...map.hydrology,mode:'auto',autoBasins:true,flowVersion:2}});
}

export function draftWater(map,plan,_report,{protectedAt}={}) {
  if(!plan.water?.length)return map;
  const working={...map,terrain:{...map.terrain,heights:map.terrain.heights.slice()}};
  shapeWater(working,plan,protectedAt);
  return seedDraftWater(working,plan);
}

function describeOutlet(outlet,packet,openDrain) {
  const weighted=outlet.segments.reduce((total,segment)=>add(total,segment.flow,
    distance(segment.start,segment.end)),[0,0]);
  return {outletId:outlet.id,from:outlet.from,to:outlet.to,receivers:outlet.receivers,
    width:outlet.width,drop:outlet.upperZ-outlet.lowerZ,upperZ:outlet.upperZ,lowerZ:outlet.lowerZ,
    direction:unit(weighted),types:packet.hydrology?.reaches.find(row=>row.id===outlet.id)?.types??[],
    freefall:packet.falls.some(row=>row.id===outlet.id&&row.auto),openDrain};
}

function waterTriangles(packet) {
  const surfaces=new Map();
  for(const {kind,id,points} of packet.collision.surfaces) {
    if(kind!=='water')continue;
    if(!surfaces.has(id))surfaces.set(id,[]);
    const triangles=surfaces.get(id);
    for(let i=0;i<points.length;i+=9)triangles.push([points.slice(i,i+3),points.slice(i+3,i+6),points.slice(i+6,i+9)]);
  }
  return surfaces;
}

function outerWater(map,surfaces) {
  const [minX,minY]=map.grid.origin;
  const maxX=minX+map.grid.width*map.grid.cellMeters,maxY=minY+map.grid.height*map.grid.cellMeters;
  const onEdge=(a,b,value,axis)=>Math.abs(a[axis]-value)<=EPS&&Math.abs(b[axis]-value)<=EPS;
  const hits=new Map();
  for(const [id,triangles] of surfaces)for(const [a,b,c] of triangles) {
    const edge=[[a,b],[b,c],[c,a]].find(([p,q])=>distance(p,q)>EPS&&
      (onEdge(p,q,minX,0)||onEdge(p,q,maxX,0)||onEdge(p,q,minY,1)||onEdge(p,q,maxY,1)));
    if(!edge)continue;
    hits.set(id,add(edge[0].slice(0,2),delta(edge[1],edge[0]),.5));
    break;
  }
  return hits;
}

function floodOverlap(triangle,shape) {
  const [a,b,c]=triangle,edges=[[a,b],[b,c],[c,a]];
  const center=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3];
  const submerged=[...triangle,center].find(([x,y])=>shapeDistance(shape,x,y)>EPS);
  if(submerged)return submerged.slice(0,2);
  const inside=p=>edges.every(([u,v])=>cross(delta(v,u),delta(p,u))>EPS);
  if(shape.circle) {
    const {center:point,radius}=shape.circle;
    if(inside(point))return point;
    for(const [u,v] of edges) {
      const axis=delta(v,u),t=clamp(dot(delta(point,u),axis)/(dot(axis,axis)||1));
      const closest=add(u.slice(0,2),axis,t);
      if(distance(point,closest)<radius-EPS)return closest;
    }
    return;
  }
  const [x0,y0,x1,y1]=shape.rect??[];
  const points=shape.polygon??[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
  const enclosed=points.find(inside);
  if(enclosed)return enclosed;
  for(const [i,p] of points.entries())for(const [u,v] of edges) {
    const shore=delta(points[(i+1)%points.length],p),water=delta(v,u),offset=delta(u,p);
    const denominator=cross(shore,water);
    if(Math.abs(denominator)<=EPS)continue;
    const t=cross(offset,water)/denominator,s=cross(offset,shore)/denominator;
    if(t>EPS&&t<1-EPS&&s>EPS&&s<1-EPS)return add(p,shore,t);
  }
}

export function assessDraftWater(map,plan,packet) {
  const surfaces=waterTriangles(packet);
  const open=outerWater(map,surfaces);
  const actualOutlets=packet.hydrology?.outlets??[];
  const diagnostics=[...(packet.hydrology?.diagnostics??[])];
  const addDiagnostic=(id,code,message,xy,hard=true)=>diagnostics.push({id,kind:'hydrology',code,message,xy,hard});
  const basins=(plan.water??[]).map(row=>{
    const compiled=packet.editorWaters?.get(row.id),source=map.water.find(w=>w.id===row.id);
    const faces=surfaces.get(row.id)??[];
    const wetArea=faces.reduce((sum,triangle)=>sum+area(triangle),0);
    const level=faces[0]?.[0][2]??null;
    const ok=wetArea>EPS&&level!==null&&Math.abs(level-row.level)<=EPS;
    if(!ok)addDiagnostic(row.id,'missing-basin','기획 수위와 일치하는 실제 수면이 없습니다.',row.seed,row.required!==false);
    return {id:row.id,level,seed:compiled?.seed??source?.seed??null,
      cells:compiled?.members.size??source?.cells.length??0,area:wetArea,ok};
  });
  const claimed=new Set();
  const outlets=(plan.outlets??[]).map(expected=>{
    const xy=expected.lip,allowedDistance=Math.max(map.grid.cellMeters*2,(expected.widthRange?.[1]??0)/2);
    const candidates=actualOutlets.filter(row=>row.from===expected.from&&!claimed.has(row.id))
      .map(row=>({actual:describeOutlet(row,packet,open.has(row.id)),distance:Math.min(...row.segments.map(({start,end})=>
        distanceToLine([start,end],...xy)))})).filter(row=>row.distance<=allowedDistance+EPS);
    const connected=row=>expected.to?row.receivers.includes(expected.to):
      row.receivers.length>0||row.openDrain&&expected.allowOpen===true;
    candidates.sort((a,b)=>Number(connected(b.actual))-Number(connected(a.actual))||a.distance-b.distance);
    const actual=candidates[0]?.actual;
    if(!actual) {
      const reason='지정한 입술 근처에 실제 지형으로 연결된 유출구가 없습니다.';
      addDiagnostic(expected.id,'missing-outlet',reason,xy,expected.required!==false);
      return {id:expected.id,from:expected.from,to:expected.to??null,xy,connected:false,ok:false,reason};
    }
    const directionError=Math.acos(Math.max(-1,Math.min(1,dot(actual.direction,unit(expected.direction)))))*180/Math.PI;
    const linked=connected(actual);
    const ok=linked&&(!actual.openDrain||expected.allowOpen===true)&&directionError<=30+EPS&&
      within(actual.width,expected.widthRange)&&within(actual.drop,expected.dropRange);
    const reason=ok?undefined:'실제 하류 연결, 폭, 낙차, 방향 또는 외곽 유출이 기획 범위를 벗어났습니다.';
    if(ok)claimed.add(actual.outletId);
    else addDiagnostic(expected.id,'outlet-constraint',reason,xy,expected.required!==false);
    return {id:expected.id,...actual,xy,connected:linked,ok,directionError,reason};
  });
  const dry=[...(plan.protectedAreas??[]),...(plan.features??[]).filter(row=>row.kind==='keep-out'&&row.shape)];
  for(const zone of dry) {
    if(!zone.dry&&!zone.noWater&&!zone.layers?.includes('water')&&!(zone.kind==='keep-out'&&!zone.layers))continue;
    let hit;
    for(const faces of surfaces.values()) {
      for(const triangle of faces)if(area(triangle)>EPS&&(hit=floodOverlap(triangle,zone.shape)))break;
      if(hit)break;
    }
    if(hit)addDiagnostic(zone.id,'protected-flood','물을 금지한 보호 영역의 실제 수면이 검출됐습니다.',hit);
  }
  const traced=new Map(actualOutlets.map(row=>[row.id,row.from]));
  const generated=new Map(map.water.filter(row=>row.autoBasin).map(row=>[row.id,row.autoBasin.from]));
  const declared=new Map((plan.water??[]).map(row=>[row.id,row]));
  for(const [id,xy] of open) {
    let sourceId=traced.get(id)??id;
    const visited=new Set();
    while(generated.has(sourceId)&&!visited.has(sourceId)) {
      visited.add(sourceId);
      sourceId=generated.get(sourceId);
    }
    if(!declared.has(sourceId)||declared.get(sourceId).allowOpen===true||outlets.some(row=>row.outletId===id&&
      plan.outlets.find(expected=>expected.id===row.id)?.allowOpen===true))continue;
    addDiagnostic(id,'out-of-bounds','수면이 허용되지 않은 지형 외곽으로 열려 있습니다.',xy);
  }
  return {basins,outlets,diagnostics};
}
