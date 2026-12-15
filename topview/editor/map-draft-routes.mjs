import {buildCtePacket} from '../src/cte/map.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {gradeTerrain} from './guide-terrain.mjs';
import {fitStructure} from './structure-fit.mjs';
import {createTerrainStroke} from './terrain-edit.mjs';
import {distanceToLine,shapeDistance} from './map-draft-plan.mjs';

const EPS=1e-5,RAD=Math.PI/180;
const xy=p=>Array.isArray(p)?p:[p.x,p.y];
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const distinct=(a,b)=>length(a,b)>EPS;
const round=x=>Math.round(x*1e4)/1e4;
const pointOf=(value)=>Array.isArray(value)?{x:value[0],y:value[1],z:value[2]}:{...value};
const named=(anchors,id)=>Array.isArray(anchors)?anchors.find(row=>row.id===id):anchors?.[id];
const publicPoint=({x,y,z,surfaceId})=>({x:round(x),y:round(y),z:round(z),surfaceId});

function segmentDistance(point,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1],s=dx*dx+dy*dy;
  const k=s?Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/s)):0;
  return Math.hypot(point[0]-a[0]-k*dx,point[1]-a[1]-k*dy);
}

function initRoute(route,anchors){
  const guide=route.guide??[],names=[route.from,...(route.via??[]),route.to];
  const stops=names.map((id,i)=>{
    if(id!==undefined)return named(anchors,id);
    if(i===0)return guide[0]&&pointOf(guide[0]);
    if(i===names.length-1)return guide.at(-1)&&pointOf(guide.at(-1));
  });
  const waypoint=stops.findIndex(row=>!row||row.ok===false);
  if(waypoint>=0)return {reason:'유효한 경유점을 찾을 수 없습니다. '+(names[waypoint]??(waypoint?'도착점':'출발점'))};
  if(stops.length<2||stops.some(p=>![p.x,p.y].every(Number.isFinite)))return {reason:'길의 양 끝 월드 좌표를 확인하세요.'};
  const intent=guide.length?[stops[0],...guide,stops.at(-1)]:stops;
  const aim=intent.map(xy).filter((p,i,ps)=>!i||distinct(p,ps[i-1]));
  if(aim.length<2)return {reason:'출발점과 도착점이 같은 위치에 있습니다.'};
  const width=route.width??3,actorRadius=route.actorRadius??route.radius??.36,maxSlope=route.maxSlope??22;
  if(![width,actorRadius,maxSlope].every(Number.isFinite)||width<2*actorRadius||actorRadius<=0||
    width>40||maxSlope<=0||maxSlope>35)return {reason:'길 폭은 유닛 지름 이상이어야 하며 목표 경사는 0° 초과 35° 이하여야 합니다.'};
  const corridor=route.corridorMeters??(typeof route.corridor==='number'?route.corridor:8);
  const shape=typeof route.corridor==='object'?route.corridor:undefined;
  if(!Number.isFinite(corridor)||corridor<width/2)return {reason:'허용 경로가 요청한 길 폭보다 좁습니다.'};
  const guidePins=[...guide.filter(p=>Number.isFinite(Array.isArray(p)?p[2]:p.height??p.z)),...route.pins??[]];
  for(const raw of guidePins){
    const p=pointOf(raw);
    p.z??=p.height;
    if(![p.x,p.y,p.z].every(Number.isFinite))return {reason:'고도 고정점에 유효한 월드 XYZ를 입력하세요.'};
    const same=stops.findIndex(q=>!distinct(xy(p),xy(q)));
    if(same>=0){
      if(Number.isFinite(stops[same].z)&&Math.abs(stops[same].z-p.z)>.035)
        return {reason:'높이 고정점이 같은 위치의 경유점 고도와 충돌합니다.'};
      stops[same]={...stops[same],...p,gradePin:true};
      continue;
    }
    const at=nearestLeg(stops,p,p);
    stops.splice(at,0,{...p,gradePin:true});
  }
  const deviation=p=>distanceToLine(aim,...xy(p));
  const allowed=(p,r=0)=>shape?shapeDistance(shape,...xy(p))+EPS>=r:deviation(p)+r<=corridor+EPS;
  return {stops,aim,allowed,deviation,width,actorRadius,maxSlope,corridor};
}

function nearestLeg(stops,start,end){
  let best=Infinity,at=1;
  for(let i=1;i<stops.length;i++){
    const score=length(xy(stops[i-1]),xy(start))+length(xy(stops[i]),xy(end))-length(xy(stops[i-1]),xy(stops[i]));
    if(score<best){best=score;at=i;}
  }
  return at;
}

function movementFor(packet){
  return packet.editorMovement??createCteMovement(packet,buildWorldCollision(packet));
}

function support(movement,target,grading=false){
  const at=movement.surfaceAt(target.x,target.y,Infinity,target.surfaceId);
  if(at&&grading&&target.gradePin)return {...at,gradePin:target.z};
  return at&&(!Number.isFinite(target.z)||Math.abs(at.z-target.z)<.036)?at:null;
}

function crossingSpec(route,width){
  const row=route.crossing;
  if(!row)return null;
  return {id:row.id??route.id+'-crossing',kind:row.kind,start:row.start,end:row.end,width:row.width??width,
    ...(row.style&&{style:row.style}),...(row.strength!==undefined&&{strength:row.strength}),...(row.drop!==undefined&&{drop:row.drop})};
}

function crossingStops(movement,packet,map,settings,spec){
  const link=packet.cte.links.find(row=>row.id===spec.id);
  if(!link||link.kind!==spec.kind||link.width+EPS<settings.width||
    length(link.start,spec.start)>EPS||length(link.end,spec.end)>EPS)return null;
  const [start,end]=[link.start,link.end],n=length(start,end);
  const offset=Math.min(map.grid.cellMeters,Math.max(.33,settings.width/2+.06));
  const dx=(end[0]-start[0])*offset/n,dy=(end[1]-start[1])*offset/n;
  let a=support(movement,{x:start[0]-dx,y:start[1]-dy,surfaceId:map.terrain.surfaceId}),
    b=support(movement,{x:end[0]+dx,y:end[1]+dy,surfaceId:map.terrain.surfaceId});
  if(!a||!b)return null;
  const i=nearestLeg(settings.stops,a,b),j=nearestLeg(settings.stops,b,a);
  const score=(k,first,last)=>length(xy(settings.stops[k-1]),xy(first))+length(xy(settings.stops[k]),xy(last));
  const reverse=score(j,b,a)<score(i,a,b),at=reverse?j:i;
  if(reverse)[a,b]=[b,a];
  return {points:[a,b],at,link};
}

function routeOptions(settings,{grading=false,allowedCrossing,allowFords=true}={}){
  const minNormal=Math.cos(settings.maxSlope*RAD),targetGrade=Math.tan(settings.maxSlope*RAD);
  const occupied=(p,r)=>!settings.allowed(p,r)||
    (p.kind==='ground'&&!allowFords&&settings.movement.waterDepth(p)>EPS)||
    (p.surfaceId!==settings.terrainSurfaceId&&p.surfaceId!==allowedCrossing)||
    (!grading&&p.kind==='ground'&&p.normal.z+EPS<minNormal);
  const edgeCost=(a,b,step,prev)=>{
    const dx=b.x-a.x,dy=b.y-a.y,span=Math.hypot(dx,dy);
    if(span<EPS)return 0;
    // Native cost is in walking metres. Penalties are nonnegative metres
    // per metre: cross-slope relative to target grade, radial deviation,
    // existing road preference, heading change and estimated vertical correction.
    const cross=Math.abs(b.normal.x*dy-b.normal.y*dx)/Math.max(.02,b.normal.z)/span;
    const deviation=(settings.deviation(a)+settings.deviation(b))/(2*settings.corridor);
    let turn=0;
    if(prev){
      const ux=a.x-prev.x,uy=a.y-prev.y,m=Math.hypot(ux,uy)*span;
      if(m)turn=1-Math.min(1,(ux*dx+uy*dy)/m);
    }
    const cut=grading?Math.max(0,Math.abs(a.z-b.z)-span*targetGrade):0;
    return step.cost+span*(.20*Math.min(2,cross/targetGrade)+.07*deviation+
      (a.material==='path'&&b.material==='path'?0:.055)+.08*turn)+3.2*cut;
  };
  return {occupied,edgeCost,ignoreSlope:grading,maxVisited:9000};
}

function walkBoth(movement,start,end,radius,options){
  return movement.walk(start,end,radius,options).complete&&movement.walk(end,start,radius,options).complete;
}

function walksCrossing(movement,a,b,settings,options,link){
  // Walk the planned character radius at the center and both edges of
  // the lane. A half-width disc is not an actor and can straddle water
  // behind the deck even when the usable width is entirely supported.
  const clear=Math.max(0,settings.width/2-settings.actorRadius-.008);
  return (clear?[0,-clear,clear]:[0]).every(offset=>{
    const [dx,dy]=link.across.map(n=>n*offset);
    const start=movement.surfaceAt(a.x+dx,a.y+dy,Infinity,a.surfaceId);
    const end=movement.surfaceAt(b.x+dx,b.y+dy,Infinity,b.surfaceId);
    return start&&end&&walkBoth(movement,start,end,settings.actorRadius,options);
  });
}

function dedupe(points){
  return points.filter((p,i)=>!i||distinct(xy(p),xy(points[i-1]))||p.surfaceId!==points[i-1].surfaceId);
}

function simplifyLeg(points,movement,radius,options){
  if(points.length<3)return points;
  // Keep the contour changes and channel entries found by the solver, even
  // though a cheaper straight shortcut can sometimes still be walked.
  return points.filter((p,i)=>{
    if(!i||i===points.length-1)return true;
    const a=points[i-1],b=points[i+1];
    return a.surfaceId!==p.surfaceId||b.surfaceId!==p.surfaceId||
      segmentDistance(xy(p),xy(a),xy(b))>EPS||!walkBoth(movement,a,b,radius,options);
  });
}

function findRoute(map,route,packet,settings,spec,{grading=false,includeCrossing=!!spec}={}){
  const movement=movementFor(packet),terrainSurfaceId=map.terrain.surfaceId;
  settings={...settings,movement,terrainSurfaceId};
  const supported=settings.stops.map(p=>support(movement,p,grading));
  const missing=supported.findIndex(row=>!row);
  if(missing>=0)return {reason:'경유점의 고도나 지지면이 바뀌었습니다.',xy:xy(settings.stops[missing]),legs:[]};
  const crossing=includeCrossing?crossingStops(movement,packet,map,settings,spec):null;
  if(includeCrossing&&!crossing)return {reason:'지정한 연결 구조를 찾을 수 없거나 폭·진입 지면이 부족합니다.',xy:spec?.start,legs:[]};
  if(crossing)supported.splice(crossing.at,0,...crossing.points);
  const stops=dedupe(supported),radius=Math.max(settings.actorRadius,settings.width/2-.008);
  const base=routeOptions(settings,{grading,allowFords:route.allowFord!==false});
  const mixed=routeOptions(settings,{grading,allowFords:route.allowFord!==false,allowedCrossing:crossing?.link.id});
  const legs=[];
  for(let i=1;i<stops.length;i++){
    const a=stops[i-1],b=stops[i],deck=a===crossing?.points[0]&&b===crossing?.points[1];
    // Adjacent bank connections can start within the connector's entrance
    // footprint. Actual movement, not proximity, selects the support.
    const options=deck||crossing?.points.includes(a)||crossing?.points.includes(b)?mixed:base;
    let points=[],limited=false;
    if(deck){
      if(walksCrossing(movement,a,b,settings,options,crossing.link)){
        const mid=movement.surfaceAt((a.x+b.x)/2,(a.y+b.y)/2,Infinity,crossing.link.id);
        if(mid)points=[a,mid,b];
      }
    }else if(distinct(xy(a),xy(b))){
      const trial=movement.route(a,b,radius,options);
      limited=!!trial.limited;
      if(trial.points.length)points=dedupe([a,...trial.points]);
      if(points.length&&points.some((p,i)=>i&&!walkBoth(movement,points[i-1],p,radius,options)))points=[];
      if(!points.length&&!grading){
        const backwards=movement.route(b,a,radius,options);
        limited||=!!backwards.limited;
        if(backwards.points.length){
          const alternative=dedupe([b,...backwards.points]).reverse();
          if(alternative.every((p,i)=>!i||walkBoth(movement,alternative[i-1],p,radius,options)))points=alternative;
        }
      }
    }
    if(points.length&&!deck)points=simplifyLeg(points,movement,radius,options);
    if(points.length&&b.gradePin!==undefined)points[points.length-1]=b;
    legs.push({a,b,deck,points,options,limited});
  }
  const failed=legs.find(leg=>!leg.points.length);
  return {legs,movement,radius,crossing:crossing?.link,
    ...(failed?{reason:failed.deck?'지정한 연결 구조의 양방향 보행을 확인하지 못했습니다.':
      failed.limited?'탐색 한도 안에서 허용 경로의 연결을 확인하지 못했습니다.':'허용 경로 안에서 양방향으로 걸을 수 있는 길을 찾지 못했습니다.',
    xy:xy(failed.a)}:{connected:legs.length>0})};
}

function xyFromVertex(grid,i){
  const columns=grid.width+1,m=grid.cellMeters;
  return [grid.origin[0]+i%columns*m,grid.origin[1]+Math.floor(i/columns)*m];
}

function checkChangedTerrain(before,after,allowed,protectedAt){
  const heights=before.terrain.heights;
  for(let i=0;i<heights.length;i++){
    if(Math.abs(heights[i]-after.terrain.heights[i])<=EPS)continue;
    const [x,y]=xyFromVertex(before.grid,i);
    if(!allowed([x,y])||protectedAt?.(x,y,'terrain'))return [x,y];
  }
}

function gradeWindows(leg,movement,radius,settings,prepared,map){
  const points=leg.points;
  if(leg.deck||!points.length)return [];
  const options=routeOptions({...settings,movement,terrainSurfaceId:map.terrain.surfaceId},{
    allowedCrossing:prepared.crossing?.id,
  });
  const spacing=map.grid.cellMeters,margin=settings.width/2+spacing;
  const distance=[0];
  for(let i=1;i<points.length;i++)distance.push(distance[i-1]+length(xy(points[i-1]),xy(points[i])));
  const windows=[];
  for(let i=1;i<points.length;i++){
    const pinMoves=[points[i-1],points[i]].some(p=>p.gradePin!==undefined&&Math.abs(p.z-p.gradePin)>.035);
    if(!pinMoves&&walkBoth(movement,points[i-1],points[i],radius,options))continue;
    let a=i-1,b=i;
    while(a>0&&distance[i-1]-distance[a]<margin)a--;
    while(b<points.length-1&&distance[b]-distance[i]<margin)b++;
    const last=windows.at(-1);
    if(last&&last[1]>=a)last[1]=Math.max(b,last[1]);
    else windows.push([a,b]);
  }
  return windows.map(([a,b])=>points.slice(a,b+1));
}

function paintFootprint(map,answer,settings,protectedAt){
  const {width,height,cellMeters:m,origin:[ox,oy]}=map.grid,half=settings.width/2;
  const cells=new Set(),paint=new Set();
  for(const leg of answer.legs){
    const points=leg.points;
    for(let i=1;i<points.length;i++){
      const a=xy(points[i-1]),b=xy(points[i]);
      const x0=Math.max(0,Math.floor((Math.min(a[0],b[0])-half-ox)/m)),
        y0=Math.max(0,Math.floor((Math.min(a[1],b[1])-half-oy)/m)),
        x1=Math.min(width-1,Math.floor((Math.max(a[0],b[0])+half-ox)/m)),
        y1=Math.min(height-1,Math.floor((Math.max(a[1],b[1])+half-oy)/m));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const id=y*width+x,wx=ox+(x+.5)*m,wy=oy+(y+.5)*m;
        if(map.terrain.voidMask[id]||segmentDistance([wx,wy],a,b)>half+EPS)continue;
        cells.add(id);
        if(!leg.deck&&!protectedAt?.(wx,wy,'terrain')&&!protectedAt?.(wx,wy,'materials')&&
          settings.allowed([wx,wy])&&map.terrain.materials[id]!=='path')paint.add(id);
      }
    }
  }
  const unpack=set=>[...set].sort((a,b)=>a-b).map(id=>[id%width,Math.floor(id/width)]);
  return {cells:unpack(cells),paint:unpack(paint)};
}

function earthwork(before,after){
  const {grid:{width,height,cellMeters:m}}=before,area=m*m,cells=new Set();
  const base=before.terrain.heights;
  let changedVertices=0,absolute=0,maxHeightChange=0,cut=0,fill=0;
  for(let i=0;i<base.length;i++){
    const delta=after.terrain.heights[i]-base[i];
    if(Math.abs(delta)<=EPS)continue;
    changedVertices++;absolute+=Math.abs(delta);maxHeightChange=Math.max(maxHeightChange,Math.abs(delta));
    const x=i%(width+1),y=Math.floor(i/(width+1));
    for(const dx of [-1,0])for(const dy of [-1,0]){
      const u=x+dx,v=y+dy;
      if(u<0||v<0||u>=width||v>=height)continue;
      cells.add(v*width+u);
      if(delta<0)cut-=delta*area/4;
      else fill+=delta*area/4;
    }
  }
  return {changedVertices,area:round(cells.size*area),meanHeightChange:round(changedVertices?absolute/changedVertices:0),
    maxHeightChange:round(maxHeightChange),cut:round(cut),fill:round(fill)};
}

function measurePath(answer,map){
  let meters=0,maxGrade=0,maxCrossSlope=0;
  const step=Math.min(.4,map.grid.cellMeters/3);
  for(const leg of answer.legs)for(let i=1;i<leg.points.length;i++){
    const a=leg.points[i-1],b=leg.points[i],dx=b.x-a.x,dy=b.y-a.y,span=Math.hypot(dx,dy);
    if(!span)continue;
    meters+=span;
    if(leg.deck)continue;
    for(let n=0,count=Math.max(1,Math.ceil(span/step));n<count;n++){
      const t=(n+.5)/count,x=a.x+t*dx,y=a.y+t*dy;
      for(const offset of [0,-answer.radius,answer.radius]){
        const wx=x-offset*dy/span,wy=y+offset*dx/span;
        const p=answer.movement.surfaceAt(wx,wy,Infinity,a.surfaceId)??answer.movement.surfaceAt(wx,wy,Infinity,b.surfaceId);
        if(!p?.normal||p.normal.z<=EPS)continue;
        const {normal:{x:nx,y:ny,z:nz}}=p;
        if(!offset)maxGrade=Math.max(maxGrade,Math.atan(Math.abs(nx*dx+ny*dy)/(nz*span))/RAD);
        maxCrossSlope=Math.max(maxCrossSlope,Math.atan(Math.abs(nx*dy-ny*dx)/(nz*span))/RAD);
      }
    }
  }
  if(answer.crossing){
    const {start,endZ,end}=answer.crossing;
    maxGrade=Math.max(maxGrade,Math.atan2(Math.abs(endZ[1]-endZ[0]),length(start,end))/RAD);
  }
  return {length:round(meters),maxGrade:round(maxGrade),maxCrossSlope:round(maxCrossSlope)};
}

function record(route,map,answer,settings,fields={}){
  const {reason,xy:failure}=answer;
  const parts=answer.legs.map(leg=>leg.points.map(publicPoint)).filter(rows=>rows.length);
  return {id:route.id,required:route.required!==false,connected:!!answer.connected,
    forward:!!answer.connected,backward:!!answer.connected,
    status:answer.connected?'pass':parts.length&&route.required===false?'partial':'fail',
    ...(reason&&{reason}),...(failure&&{xy:failure}),
    ...(answer.crossing&&{crossing:{id:answer.crossing.id,kind:answer.crossing.kind,width:answer.crossing.width}}),
    width:settings.width,actorRadius:settings.actorRadius,points:dedupe(parts.flat()),
    parts,skippedSpans:answer.legs.length-parts.length,
    ...measurePath(answer,map),...fields};
}

function noRoute(route,why){
  return {id:route.id,required:route.required!==false,connected:false,status:'fail',
    reason:why,points:[],parts:[],cells:[],skippedSpans:0};
}

export function draftRoutes(map,plan,report,{catalog={},anchors={},protectedAt,packet:initialPacket}={}){
  const routes=[];
  report.routes=routes;
  if(!plan.routes?.length)return map;
  let packet=initialPacket??buildCtePacket(map,catalog,{draft:true});
  for(const route of plan.routes){
    const settings=initRoute(route,anchors);
    if(settings.reason){routes.push(noRoute(route,settings.reason));continue;}
    const spec=crossingSpec(route,settings.width),startMap=map;
    let trial=map,compiled=packet;
    const hasCrossing=spec&&compiled.cte.links.some(row=>row.id===spec.id);
    const requiredCrossing=spec&&route.crossing.required!==false;
    // An incidental ground bypass cannot meet a required crossing. The
    // shared structure fitter tries paint-free placement before grading.
    let answer=requiredCrossing&&!hasCrossing?{legs:[]}:
      findRoute(trial,route,compiled,settings,spec,{includeCrossing:!!hasCrossing});
    const issues=[];
    let gradedSpans=0,skippedGradeSpans=0;
    if(spec&&!answer.connected){
      try{
        if(!trial.structures.some(row=>row.id===spec.id)){
          trial=fitStructure(trial,spec,catalog,compiled);
          const blocked=checkChangedTerrain(map,trial,settings.allowed,protectedAt);
          if(blocked)throw Error('연결 구조 진입로가 보호 영역이나 허용 경로 밖 지형을 바꿉니다. '+blocked.join(', '));
          compiled=buildCtePacket(trial,catalog,{draft:true});
        }
        answer=findRoute(trial,route,compiled,settings,spec);
      }catch(error){
        trial=map;compiled=packet;
        answer={legs:[],reason:String(error.message),xy:spec.start};
        issues.push({kind:'crossing',message:String(error.message)});
      }
    }
    if(!answer.connected&&(!spec||compiled.cte.links.some(row=>row.id===spec.id))){
      const soft=findRoute(trial,route,compiled,settings,spec,{grading:true,includeCrossing:!!spec});
      const windows=soft.legs.flatMap(leg=>gradeWindows(leg,soft.movement,soft.radius,settings,soft,trial));
      skippedGradeSpans+=Math.max(0,windows.length-8);
      for(const window of windows.slice(0,8)){
        const first=window[0],last=window.at(-1);
        const minimum=round(Math.abs((last.gradePin??last.z)-(first.gradePin??first.z))/Math.tan(settings.maxSlope*RAD));
        let actual=0;
        for(let i=1;i<window.length;i++)actual+=length(xy(window[i]),xy(window[i-1]));
        if(actual+EPS<minimum){
          issues.push({kind:'grade',message:'고정 고도 차를 목표 경사로 연결하기에는 길이 짧습니다.',xy:xy(first),minimumLength:minimum});
          skippedGradeSpans++;
          continue;
        }
        try{
          const guide=window.map((p,i)=>p.gradePin!==undefined||i===0||i===window.length-1?[p.x,p.y,p.gradePin??p.z]:xy(p));
          const grade=gradeTerrain(trial,guide,{width:settings.width,maxSlope:settings.maxSlope,
            actorRadius:settings.actorRadius,paint:false,catalog});
          const protectedXY=grade.map&&checkChangedTerrain(trial,grade.map,settings.allowed,protectedAt);
          if(protectedXY){
            issues.push({kind:'grade',message:'경사 조정이 보호 영역이나 허용 경로 밖 지형을 바꿉니다.',xy:protectedXY});
            skippedGradeSpans++;
          }else if(grade.map){
            trial=grade.map;
            gradedSpans+=grade.completedSpans??1;
            skippedGradeSpans+=grade.skippedSpans??0;
            for(const issue of grade.issues??[])issues.push({kind:'grade',message:issue.message,xy:issue.points?.[0]});
          }else{
            skippedGradeSpans+=Math.max(1,grade.skippedSpans??0);
            for(const issue of grade.issues??[])issues.push({kind:'grade',message:issue.message,xy:issue.points?.[0],minimumLength:grade.minLength});
          }
        }catch(error){
          issues.push({kind:'grade',message:String(error.message),xy:xy(first)});
          skippedGradeSpans++;
        }
      }
      if(trial!==map)compiled=buildCtePacket(trial,catalog,{draft:true});
      answer=findRoute(trial,route,compiled,settings,spec,{includeCrossing:!!spec});
    }
    if(!answer.connected&&route.required!==false){
      const failed=record(route,startMap,answer,settings,{cells:[],issues,gradedSpans:0,skippedGradeSpans,
        earthwork:earthwork(startMap,startMap)});
      routes.push({...failed,attempted:true});
      continue;
    }
    const {cells,paint}=paintFootprint(trial,answer,settings,protectedAt);
    if(paint.length){
      const painted={...trial,terrain:{...trial.terrain,materials:[...trial.terrain.materials]}};
      createTerrainStroke(painted).apply(paint,{tool:'material',material:'path'});
      trial=painted;
      compiled=buildCtePacket(trial,catalog,{draft:true});
    }
    routes.push(record(route,trial,answer,settings,{cells,paintedCells:paint.length,issues,gradedSpans,skippedGradeSpans,
      earthwork:earthwork(startMap,trial)}));
    map=trial;packet=compiled;
  }
  return map;
}

export function assessDraftRoutes(map,plan,packet,anchors,savedRoutes=[]){
  return (plan.routes??[]).map(route=>{
    const settings=initRoute(route,anchors);
    if(settings.reason)return noRoute(route,settings.reason);
    const spec=crossingSpec(route,settings.width);
    const useCrossing=!!spec&&(route.crossing.required!==false||packet.cte.links.some(row=>row.id===spec.id));
    const answer=findRoute(map,route,packet,settings,spec,{includeCrossing:useCrossing});
    const {cells}=paintFootprint(map,answer,settings),saved=savedRoutes?.find(row=>row.id===route.id);
    return record(route,map,answer,settings,{cells,paintedCells:saved?.paintedCells??0,issues:saved?.issues??[],
      gradedSpans:saved?.gradedSpans??0,skippedGradeSpans:saved?.skippedGradeSpans??0,
      ...(saved?.earthwork&&{earthwork:saved.earthwork})});
  });
}

export function assessForbiddenRoute(map,plan,packet,anchors,constraint){
  const route=(plan.routes??[]).find(item=>item.id===constraint.ref);
  const from=named(anchors,constraint.from??route?.from),to=named(anchors,constraint.to??route?.to);
  const movement=movementFor(packet),radius=constraint.actorRadius??route?.actorRadius??.36;
  const a=from&&support(movement,from),b=to&&support(movement,to);
  if(!a||!b||!movement.canStand(a,radius)||!movement.canStand(b,radius))
    return {status:'pending',message:'접근 차단을 확인할 양 끝에 유효한 보행 지지면이 필요합니다.'};
  const result=movement.route(a,b,radius,{maxVisited:12000});
  if(result.points.length)return {status:'fail',message:'접근 금지로 지정한 두 거점을 잇는 실제 보행 경로가 있습니다.',
    xy:xy(a),points:[a,...result.points].map(publicPoint)};
  return {status:'pending',message:result.limited?'탐색 한도 안에서 접근 차단을 확인하지 못했습니다.':
    '탐색 격자에서 길을 찾지 못했습니다. 연속 지형의 접근 차단은 확인되지 않았습니다.',xy:xy(a)};
}
