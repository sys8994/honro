import {buildCtePacket,cteBounds,cteTerrainTopology} from '../src/cte/map.mjs';
import {containsFootprint} from '../src/cte/movement.mjs';
import {terrainGuide} from './guide-terrain.mjs';
import {draftSeed,shapeDistance,shapeWeight} from './map-draft-plan.mjs';
import {raiseCliffFans,terrainWorldField} from './random-terrain.mjs';
import {terrainFade,terrainNoise} from './terrain-noise.mjs';

const EPS=1e-7, clamp=(a,min,max)=>Math.min(max,Math.max(min,a));
const fade=value=>terrainFade(clamp(value,0,1));
const roundHeight=z=>Math.round(clamp(z,-1e5,1e5)*1e6)/1e6;
const lerp=(a,b,t)=>a+(b-a)*t;

function note(report,kind,row,message,xy,hard=row.hard??row.required??true){
  (report.diagnostics??=[]).push({kind,id:row.id,hard,status:'fail',message,...(xy?{xy}:{})});
}

function shapeBounds(shape){
  if(shape.rect)return shape.rect;
  if(shape.circle){
    const {center:[x,y],radius:r}=shape.circle;
    return [x-r,y-r,x+r,y+r];
  }
  const x=shape.polygon.map(p=>p[0]),y=shape.polygon.map(p=>p[1]);
  return [Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)];
}

function gridBox(grid,[left,top,right,bottom],reach=0){
  const {width,height,cellMeters:m,origin:[x,y]}=grid;
  const l=clamp(Math.floor((left-reach-x)/m),0,width);
  const t=clamp(Math.floor((top-reach-y)/m),0,height);
  const r=clamp(Math.ceil((right+reach-x)/m),0,width);
  const b=clamp(Math.ceil((bottom+reach-y)/m),0,height);
  return {x:l,y:t,width:r-l,height:b-t};
}

function visit(topo,box,apply,vertices=true){
  const {x,y,width,height}=box,edge=Number(!vertices);
  for(let row=y;row<=y+height-edge;row++)for(let col=x;col<=x+width-edge;col++){
    const [a,b]=topo.xy(col,row);
    apply(col,row,a,b);
  }
}

function baseTerrain(map,plan,topo,protectedAt){
  const {grid,terrain}=map,{width,height,cellMeters:m}=grid;
  const base=terrainWorldField(grid,{...plan.terrain,seed:plan.seed});
  const groups=[];
  const locked=plan.protectedAreas.filter(area=>area.layers?.includes('terrain')||
    (area.noTerrain??area.terrain));
  const featherLock=Math.max(m*2,plan.terrain.correlation*.19);
  for(const region of plan.regions.toReversed()){
    const priority=region.priority??0;
    if(groups.at(-1)?.priority!==priority)groups.push({priority,fields:[]});
    const {shape,terrain}=region,feather=region.featherMeters??Math.max(2*m,terrain.correlation*.40);
    const [a,b,c,d]=shapeBounds(shape);
    groups.at(-1).fields.push({region,shape,feather,weight:region.weight??1,
      bounds:[a-feather,b-feather,c+feather,d+feather],
      field:terrainWorldField(grid,{...terrain,seed:plan.seed}),
      seed:draftSeed(plan.seed,'region:'+region.id),points:0,weightSum:0});
  }
  const howMany=terrain.splitVertices.length;
  const shifts=howMany?new Float64Array(terrain.heights.length):null;
  let vertices=0;
  visit(topo,{x:0,y:0,width,height},(a,b,x,y)=>{
    if(protectedAt(x,y)||!topo.fans(a,b).some(fan=>fan.length))return;
    let remaining=1,result=0;
    // Regions of the same priority share normalized weights. Higher tiers
    // consume coverage first, including only the portion of their feather present.
    for(const {fields} of groups){
      let weighted=0,total=0;
      for(const field of fields){
        const [left,top,right,bottom]=field.bounds;
        if(x<left||x>right||y<top||y>bottom)continue;
        const w=field.weight*shapeWeight(field.shape,x,y,field.feather);
        if(w<=EPS)continue;
        const {terrain}=field.region,grain=Math.max(5*m,terrain.correlation*.49);
        const h=field.field(x,y)+terrain.range*.035*terrain.detail/100*
          terrainNoise(field.seed,x/grain,y/grain);
        weighted+=w*h;
        total+=w;
        field.points++;
        field.weightSum+=w;
      }
      if(total>EPS){
        const coverage=remaining*Math.min(1,total);
        result+=coverage*weighted/total;
        remaining-=coverage;
        if(remaining<=EPS)break;
      }
    }
    const i=topo.vertex(a,b),previous=terrain.heights[i];
    let cover=1;
    for(const row of locked)cover=Math.min(cover,fade(-shapeDistance(row.shape,x,y)/featherLock));
    const z=roundHeight(lerp(previous,result+remaining*base(x,y),cover));
    terrain.heights[i]=z;
    if(shifts)shifts[i]=z-previous;
    if(z!==previous)vertices++;
  });
  if(shifts)for(const split of terrain.splitVertices)split.z=roundHeight(split.z+shifts[topo.vertex(split.x,split.y)]);
  return {vertices,regions:groups.flatMap(({fields})=>fields.map(({region,points,weightSum})=>({
    id:region.id,preset:region.terrain.preset,vertices:points,blendWeight:roundHeight(weightSum),
  })))};
}

function addGuide(map,topo,feature,seed,protectedAt){
  const path=terrainGuide(feature.points),m=map.grid.cellMeters;
  const half=(feature.width??Math.max(6,m*3))/2,amount=feature.amount??3,sharpness=(feature.sharpness??45)/100;
  const grain=Math.max(m*3,half*1.4),ends=Math.min(path.length*.42,Math.max(m,half*.44));
  if(amount===0)return {id:feature.id,kind:feature.kind,vertices:0,amount};
  const format=feature.kind==='ridge'?1:-1,surface=map.terrain.heights;
  const updates=[];
  let blockedVertices=0,firstBlocked;
  visit(topo,gridBox(map.grid,path.bounds,half),(a,b,x,y)=>{
    const i=topo.vertex(a,b);
    const hit=path.closest(x,y);
    if(hit.distance>=half)return;
    const v=hit.distance/half;
    const profile=lerp((1-v*v)**2,(1-v)*fade((1-v)*3),sharpness);
    const weight=profile*fade(hit.s/ends)*fade((path.length-hit.s)/ends);
    const delta=format*amount*weight*(1+(feature.detail??.18)*terrainNoise(seed,x/grain,y/grain));
    if(Math.abs(delta)<EPS)return;
    if(topo.groups.has(i)||protectedAt(x,y)||!topo.fans(a,b).some(fan=>fan.length)){
      blockedVertices++;
      firstBlocked??=[x,y];
      return;
    }
    updates.push([i,roundHeight(surface[i]+delta)]);
  });
  if(firstBlocked&&feature.hard)
    throw Error('필수 능선·골짜기가 보호 지형이나 절벽·빈 지면에 닿습니다. ('+firstBlocked.join(', ')+')');
  for(const [i,z] of updates)surface[i]=z;
  return {id:feature.id,kind:feature.kind,vertices:updates.length,amount,blockedVertices};
}

function authoredCliff(map,topo,f,seed,protectedAt){
  const {grid,terrain}=map,m=grid.cellMeters;
  const path=f.points&&terrainGuide(f.points);
  const bounds=path?.bounds??shapeBounds(f.shape);
  const reach=f.width??Math.max(m*3,8);
  const [min,max]=f.dropRange??[f.drop??f.amount??5,f.drop??f.amount??5];
  const box=gridBox(grid,bounds,reach+m);
  const alongEnd=path?Math.min(path.length*.46,reach*.72):0;
  const vector=typeof f.direction==='number'?[Math.cos(f.direction*Math.PI/180),Math.sin(f.direction*Math.PI/180)]:f.direction;
  const mask=f.mask??(path?f.shape:undefined);
  const highSign=hit=>{
    if(f.highSide)return f.highSide==='right'?-1:1;
    if(vector)return (-hit.uy*vector[0]+hit.ux*vector[1])<0?-1:1;
    return 1;
  };
  function distanceAt(x,y){
    const hit=path?.closest(x,y);
    if(!hit){
      const inside=shapeDistance(f.shape,x,y);
      return f.highSide==='outside'?{signed:-inside,fade:fade(1-Math.max(0,-inside)/reach)}:
        {signed:inside,fade:1};
    }
    const signed=highSign(hit)*((y-hit.at[1])*hit.ux-(x-hit.at[0])*hit.uy);
    const shoulder=fade(1-hit.distance/reach);
    const end=fade(hit.s/alongEnd)*fade((path.length-hit.s)/alongEnd);
    return {signed,fade:shoulder*end};
  }
  const isExplicit=f.mode!=='continuous'&&f.explicit!==false;
  const rampWidth=Math.max(m*1.25,Math.min(reach*.52,Math.max(min,max)*.48));
  const drops=new Map();
  let protectedVertex;
  visit(topo,box,(a,b,x,y)=>{
    const at=distanceAt(x,y);
    const weight=at.fade*(mask?shapeWeight(mask,x,y,f.featherMeters??m*2):1);
    // Continuous walls blend across the guide. Discontinuous ones assign this
    // common offset to only the high fan on their rasterized boundary.
    const fraction=isExplicit?1:fade(.5+at.signed/rampWidth);
    const dz=lerp(min,max,.5+.5*terrainNoise(seed,x/(m*5),y/(m*5)))*weight*fraction;
    if(dz<=EPS||!path&&at.signed< -rampWidth/2||!topo.fans(a,b).some(fan=>fan.length))return;
    if(protectedAt(x,y)){
      if(!isExplicit||at.signed>=-m*Math.SQRT2)protectedVertex??=[x,y];
      return;
    }
    drops.set(topo.vertex(a,b),dz);
  });
  if(protectedVertex)throw Error('절벽 조형이 보호 지형에 닿습니다. 영향 폭이나 위치를 조정하세요. ('+protectedVertex.join(', ')+')');
  if(!isExplicit){
    for(const i of drops.keys())if(topo.groups.has(i))throw Error('연속 급경사가 기존 절벽에 닿습니다.');
    for(const [i,dz] of drops)terrain.heights[i]=roundHeight(terrain.heights[i]+dz);
    if(!drops.size)throw Error('연속 급경사를 그릴 활성 지형이 없습니다.');
    return {id:f.id,kind:'cliff',mode:'continuous',vertices:drops.size};
  }
  const high=new Set();
  visit(topo,box,(a,b,x,y)=>{
    const c=topo.cell(a,b);
    if(c>=0&&distanceAt(x+m/2,y+m/2).signed>0)high.add(c);
  },false);
  // Work on three small temporary arrays until the stitched fans are legal.
  const candidate={...map,terrain:{...terrain,heights:terrain.heights.slice(),
    cliffEdges:terrain.cliffEdges.slice(),splitVertices:terrain.splitVertices.map(row=>({...row}))}};
  const edges=raiseCliffFans(candidate,topo,high,box,(x,y)=>drops.get(topo.vertex(x,y))??0);
  const next=cteTerrainTopology(candidate),seams=candidate.terrain.cliffEdges.slice(-edges);
  let minDrop=Infinity,maxDrop=0;
  for(const edge of seams){
    const {axis,x,y}=edge;
    if(path){
      const [u,v]=topo.xy(x,y),hit=path.closest(u+(axis==='x'?m/2:0),v+(axis==='y'?m/2:0));
      const segment=path.segments.find(s=>hit.s<=s.s+s.length+EPS);
      if(segment)edge.guide=[segment.a,segment.b];
    }
    const {ends,cells}=next.edges.get(`cliff:${axis}:${x}:${y}`);
    for(const p of ends){
      const amount=Math.abs(next.corner(...p,cells[0])[2]-next.corner(...p,cells[1])[2]);
      minDrop=Math.min(minDrop,amount);
      maxDrop=Math.max(maxDrop,amount);
    }
  }
  map.terrain=candidate.terrain;
  return {id:f.id,kind:'cliff',mode:'explicit',edges,minDrop:roundHeight(minDrop),maxDrop:roundHeight(maxDrop)};
}

function escarpmentGuide(map,settings,id,seed,region){
  const {terrainBounds}=cteBounds(map),[a,b,c,d]=region?shapeBounds(region.shape):terrainBounds;
  const radius=Math.hypot(c-a,d-b)/2,m=map.grid.cellMeters,span=radius*1.36;
  const angle=settings.direction*Math.PI/180,ux=Math.cos(angle),uy=Math.sin(angle);
  const points=Array.from({length:7},(_,i)=>{
    const along=(i/3-1)*span,cross=terrainNoise(seed,i*.45,7.24)*Math.min(6,radius*.23);
    return [(a+c)/2+along*ux-cross*uy,(b+d)/2+along*uy+cross*ux];
  });
  return {id,kind:'cliff',mode:'explicit',points,width:Math.max(m*3,radius*.88),
    dropRange:[settings.range*.53,settings.range*.86],hard:false,
    ...(region?{mask:region.shape,featherMeters:region.featherMeters??Math.max(m*2,settings.correlation*.4)}:{})};
}

function pointSegmentSq(p,a,b){
  const dx=b.x-a.x,dy=b.y-a.y;
  const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
  return (p.x-a.x-dx*t)**2+(p.y-a.y-dy*t)**2;
}

function touchesSite(point,r,vertices){
  let left=false,right=false;
  for(let i=0;i<vertices.length;i++){
    const a=vertices[i],b=vertices[(i+1)%vertices.length];
    if(pointSegmentSq(point,a,b)<=(r+EPS)**2)return true;
    const side=(b.x-a.x)*(point.y-a.y)-(b.y-a.y)*(point.x-a.x);
    left||=side>EPS;
    right||=side< -EPS;
  }
  return !(left&&right);
}

export function inspectDraftAnchor(packet,proposal,spec){
  const {x,y}=proposal,siteRadius=proposal.siteRadius??spec.siteRadius??spec.radius??1.6;
  const movement=packet.editorSupportMovement??packet.editorMovement;
  const collision=packet.editorCollision,ground=packet.cte.terrainSurfaceId;
  const floor=movement.surfaceAt(x,y,Infinity,ground);
  if(!floor)return {...proposal,valid:false,issue:'앵커에 실제 지면 지지가 없습니다.'};
  const lower=spec.heightRange?.[0]??-Infinity,upper=spec.heightRange?.[1]??Infinity;
  const target=spec.height??clamp(floor.z,lower,upper),maxSlope=spec.maxSlope??22;
  const overlap=collision.faces(x-siteRadius,y-siteRadius,x+siteRadius,y+siteRadius);
  let steepest=0,wet=false,wrongMaterial=false;
  for(const face of overlap){
    if((face.kind!=='ground'&&face.kind!=='water')||!touchesSite(floor,siteRadius,face.vertices))continue;
    if(face.kind==='water'){
      wet=true;
      continue;
    }
    steepest=Math.max(steepest,Math.acos(clamp(face.n.z,-1,1))*180/Math.PI);
    if(spec.material&&face.material!==spec.material||spec.materials?.length&&!spec.materials.includes(face.material))wrongMaterial=true;
  }
  const blocked=movement.standIssue(floor,siteRadius,undefined,true);
  const targetInvalid=target<lower-EPS||target>upper+EPS;
  const heightWrong=Math.abs(floor.z-target)>1e-5||targetInvalid;
  const gradeIssue=heightWrong?`요청 고도와 실제 고도 ${floor.z.toFixed(2)}m가 다릅니다.`:
    steepest>maxSlope+EPS?`거점 경사 ${steepest.toFixed(1)}°가 제한 ${maxSlope}°를 넘습니다.`:undefined;
  const hardIssue=blocked??(wrongMaterial?'거점이 요청한 지지 재질을 벗어납니다.':
    spec.dry!==false&&wet?'건조한 거점이 실제 수면과 겹칩니다.':undefined);
  const issue=hardIssue??gradeIssue;
  return {...proposal,z:floor.z,surfaceId:floor.surfaceId,maxSlopeMeasured:steepest,siteRadius,target,wet,
    valid:!issue,gradable:!!gradeIssue&&!hardIssue&&!targetInvalid,issue};
}

export function draftAnchorCandidates(spec,playBounds){
  const {xy,shape}=spec,bounds=shape?shapeBounds(shape):undefined;
  const center=xy??[(bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2];
  const radius=spec.searchRadius??(xy?0:Infinity);
  const reach=Number.isFinite(radius)?radius:Math.hypot(bounds[2]-bounds[0],bounds[3]-bounds[1])/2;
  const points=[center],r=spec.siteRadius??spec.radius??1.6;
  if(reach>0){
    if(shape){
      const [a,b,c,d]=bounds;
      for(let row=0;row<9;row++)for(let col=0;col<9;col++)
        points.push([lerp(a,c,(col+.5)/9),lerp(b,d,(row+.5)/9)]);
    }
    for(let ring=1;ring<=3;ring++)for(let i=0;i<12;i++){
      const theta=i*Math.PI/6,offset=reach*ring/3;
      points.push([center[0]+offset*Math.cos(theta),center[1]+offset*Math.sin(theta)]);
    }
  }
  return points.map(([x,y])=>({id:spec.id,x,y,siteRadius:r,shift:Math.hypot(x-center[0],y-center[1])}))
    .filter(p=>p.shift<=radius+EPS&&(!shape||shapeDistance(shape,p.x,p.y)>=0)&&containsFootprint(playBounds,p,r))
    .sort((a,b)=>a.shift-b.shift||a.y-b.y||a.x-b.x);
}

function padSite(map,topo,point,protectedAt,reserved){
  const {x,y,siteRadius:r,target:z}=point,m=map.grid.cellMeters;
  if(!Number.isFinite(z)||Math.abs(z)>1e5)return;
  const core=r+m*Math.SQRT2,feather=Math.max(m*2.5,r*.76,Math.min(8,Math.abs(z-point.z)*1.7));
  const box=gridBox(map.grid,[x,y,x,y],core+feather);
  const changes=[];
  let blocked=false,maxChange=0,totalChange=0;
  visit(topo,box,(a,b,u,v)=>{
    const distance=Math.hypot(u-x,v-y),weight=fade(1-(distance-core)/feather);
    if(weight<=EPS)return;
    const i=topo.vertex(a,b),previous=map.terrain.heights[i];
    if(Math.abs(z-previous)<=EPS)return;
    if(topo.groups.has(i)||protectedAt(u,v)||reserved.some(site=>Math.hypot(u-site.x,v-site.y)<=site.radius)){
      blocked||=distance<=core+EPS;
      return;
    }
    const next=roundHeight(lerp(previous,z,weight)),change=Math.abs(next-previous);
    if(change===0)return;
    changes.push([i,next]);
    maxChange=Math.max(maxChange,change);
    totalChange+=change;
  });
  if(blocked||!changes.length)return;
  for(const [i,value] of changes)map.terrain.heights[i]=value;
  (map.terrain.supportPads??=[]).push([x,y,r]);
  return {affectedVertices:changes.length,meanChange:roundHeight(totalChange/changes.length),
    maxChange:roundHeight(maxChange),influence:core+feather};
}

function findAnchors(map,plan,report,protectedAt,catalog){
  if(!plan.anchors.length)return [];
  const packet=buildCtePacket(map,catalog,{draft:true}),topo=cteTerrainTopology(map);
  const anchors=[],protectedSites=[],{playBounds}=cteBounds(map);
  for(const spec of plan.anchors){
    const candidates=draftAnchorCandidates(spec,playBounds)
      .filter(point=>!protectedSites.some(site=>site.influence&&Math.hypot(point.x-site.x,point.y-site.y)<
        site.influence+point.siteRadius))
      .map(point=>inspectDraftAnchor(packet,point,spec));
    const natural=candidates.find(point=>point.valid);
    if(natural){
      anchors.push({...natural,reason:'existing-ground'});
      protectedSites.push({...natural,radius:natural.siteRadius+map.grid.cellMeters*Math.SQRT2});
      continue;
    }
    const work=candidates.filter(point=>point.gradable)
      .sort((a,b)=>a.shift-b.shift+(Math.abs(a.target-a.z)-Math.abs(b.target-b.z))*2);
    let site;
    for(const at of work){
      const extent=padSite(map,topo,at,protectedAt,protectedSites);
      if(!extent)continue;
      const {issue,gradable,...resolved}=at;
      site={...resolved,z:at.target,maxSlopeMeasured:0,initialMaxSlope:at.maxSlopeMeasured,
        valid:true,reason:'feathered-pad',...extent};
      anchors.push(site);
      protectedSites.push({...site,radius:site.siteRadius+map.grid.cellMeters*Math.SQRT2});
      break;
    }
    if(!site)note(report,'anchor',spec,candidates[0]?.issue?
      candidates[0].issue+' 보호 영역과 충돌하지 않는 거점 보정도 찾을 수 없습니다.':
      '앵커의 반경을 만족하는 지지 공간을 찾을 수 없습니다.',spec.xy);
  }
  return anchors;
}

export function draftTerrain(map,plan,report,{protectedAt=()=>false,catalog={},sculpt=true}={}){
  const protectedVertex=(x,y)=>protectedAt(x,y,'terrain');
  let topo=cteTerrainTopology(map);
  const initial=sculpt?baseTerrain(map,plan,topo,protectedVertex):{vertices:0,regions:[]};
  const presets=[];
  if(plan.terrain.preset==='escarpment'&&plan.terrain.range>EPS)
    presets.push(escarpmentGuide(map,plan.terrain,'preset-escarpment',draftSeed(plan.seed,'escarpment:base')));
  for(const region of plan.regions)if(region.terrain.preset==='escarpment'&&region.terrain.range>EPS&&region.weight!==0)
    presets.push(escarpmentGuide(map,region.terrain,'escarpment:'+region.id,draftSeed(plan.seed,'escarpment:'+region.id),region));
  const features=[];
  if(sculpt)for(const feature of [...plan.features.filter(f=>f.kind==='ridge'||f.kind==='valley'),
    ...presets,...plan.features.filter(f=>f.kind==='cliff'||f.kind==='escarpment')]){
    const seed=draftSeed(plan.seed,'feature:'+feature.id),isGuide=feature.kind==='ridge'||feature.kind==='valley';
    try{
      const result=isGuide?addGuide(map,topo,feature,seed,protectedVertex):authoredCliff(map,topo,feature,seed,protectedVertex);
      features.push(result);
      if(!isGuide)topo=cteTerrainTopology(map);
      else if(!result.vertices&&result.amount>0)note(report,'feature',feature,
        '가이드 폭 안에서 편집 가능한 지점을 찾을 수 없습니다.',feature.points[0],feature.hard??false);
    }catch(error){
      note(report,'feature',feature,error.message,feature.points?.[0],feature.hard??!isGuide);
    }
  }
  const anchors=findAnchors(map,plan,report,sculpt?protectedVertex:()=>true,catalog);
  let min=Infinity,max=-Infinity,sum=0,count=0;
  for(const value of map.terrain.heights.concat(map.terrain.splitVertices.map(row=>row.z))){
    min=Math.min(min,value);max=Math.max(max,value);sum+=value;count++;
  }
  report.terrain={...initial,features,heights:{min,max,mean:roundHeight(sum/count)},cliffEdges:map.terrain.cliffEdges.length};
  return anchors;
}
