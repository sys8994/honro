import {TERRAIN_PRESETS} from './random-terrain.mjs';
import {CTE_TILESETS} from './terrain-edit.mjs';

export const MAP_DRAFT_VERSION='map-draft-v1';
export const MAP_DRAFT_LATEST_VERSION='map-draft-v2';
export const MAP_DRAFT_LAYERS=['terrain','materials','water','scatter'];
const presetDefaults=new Map(TERRAIN_PRESETS.map(item=>[item.id,item]));
const finite=Number.isFinite;
const idPattern=/^[a-z0-9][a-z0-9_-]{0,79}$/;
const ids=['regions','features','anchors','water','outlets','routes','protectedAreas','entities','locations'];
const rawKeys=new Set(['heights','heightmap','materials','cells','halves','cliffEdges','splitVertices','voidMask','script']);
const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
const bounded=(n,lo,hi)=>finite(n)&&n>=lo&&n<=hi;
const point=p=>Array.isArray(p)&&p.length===2&&p.every(finite);
const tuple=(n,p)=>Array.isArray(p)&&p.length===n&&p.every(finite);
const increasing=range=>point(range)&&range[1]>=range[0];
const rect=r=>tuple(4,r)&&r[2]>r[0]&&r[3]>r[1];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const fail=(path,message)=>{throw Error(path+' · '+message);};
const check=(condition,path,message)=>{if(!condition)fail(path,message);};
const optional=(value,predicate,path,message)=>{if(value!==undefined)check(predicate(value),path,message);};

export function draftSeed(seed,channel){
  let n=(seed>>>0)^0x811c9dc5;
  for(const c of String(channel))n=Math.imul(n^c.charCodeAt(0),0x01000193);
  n=Math.imul(n^(n>>>16),0x85ebca6b);
  return (n^(n>>>13))>>>0;
}

export function distanceToLine(points,x,y){
  let best=Infinity;
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[c,d]=points[i];
    const u=c-a,v=d-b,length=u*u+v*v;
    const t=length?clamp(((x-a)*u+(y-b)*v)/length,0,1):0;
    best=Math.min(best,Math.hypot(x-a-t*u,y-b-t*v));
  }
  return best;
}

export function shapeDistance(shape,x,y){
  if(shape.rect){
    const [a,b,c,d]=shape.rect;
    const min=Math.min(x-a,c-x,y-b,d-y);
    return min>=0?min:-Math.hypot(Math.max(a-x,0,x-c),Math.max(b-y,0,y-d));
  }
  if(shape.circle){
    const {center:[a,b],radius}=shape.circle;
    return radius-Math.hypot(x-a,y-b);
  }
  const vertices=shape.polygon;
  let inside=false,distance=Infinity;
  for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){
    const a=vertices[j],b=vertices[i];
    if((a[1]>y)!==(b[1]>y)&&x<a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]))inside=!inside;
    distance=Math.min(distance,distanceToLine([a,b],x,y));
  }
  return inside?distance:-distance;
}

export function shapeWeight(shape,x,y,feather=0){
  const distance=shapeDistance(shape,x,y);
  if(distance>=0)return 1;
  if(feather<=0)return 0;
  const t=clamp(1+distance/feather,0,1);
  return t*t*(3-2*t);
}

function checkShape(value,path){
  check(object(value),path,'rect, circle 또는 polygon 영역을 지정하세요.');
  const kinds=['rect','circle','polygon'].filter(key=>value[key]!==undefined);
  check(kinds.length===1,path,'영역 모양은 하나만 지정하세요.');
  const kind=kinds[0],shape=value[kind];
  const valid=kind==='rect'?rect(shape):kind==='circle'?object(shape)&&point(shape.center)&&bounded(shape.radius,.01,100000):
    Array.isArray(shape)&&shape.length>=3&&shape.length<=128&&shape.every(point)&&
    Math.abs(shape.reduce((sum,[x,y],i)=>{const [a,b]=shape[(i+1)%shape.length];return sum+x*b-y*a;},0))>1e-6;
  check(valid,path,'월드 m 단위의 유효한 영역 좌표를 입력하세요.');
}

function normalizeTerrain(raw={},fallback){
  check(object(raw),'terrain','지형 설정을 JSON 객체로 입력하세요.');
  const preset=raw.preset??fallback?.preset??'rolling',defaults=presetDefaults.get(preset);
  check(defaults,'terrain.preset','등록된 지형 프리셋을 입력하세요.');
  const {range,correlation,detail,direction}=raw.preset!==undefined||!fallback?defaults:fallback;
  const result={preset,base:fallback?.base??0,range,correlation,detail,direction,sharpness:50,...raw};
  for(const [key,lo,hi] of [['base',-98000,98000],['range',0,2000],['correlation',.4,500],
    ['detail',0,100],['direction',-36000,36000],['sharpness',0,100]])
    check(bounded(result[key],lo,hi),'terrain.'+key,'허용 범위의 유한한 값을 입력하세요.');
  return result;
}

function checkNumbers(row,path,rules){
  for(const [key,lo,hi] of rules)optional(row[key],value=>bounded(value,lo,hi),path+'.'+key,'허용 범위의 숫자를 입력하세요.');
}

function checkEcology(settings,path){
  if(settings===undefined||settings===false)return;
  check(object(settings),path,'자연물 설정을 JSON 객체로 입력하세요.');
  checkNumbers(settings,path,[['density',0,5],['clusterMeters',.4,80],['scaleMin',.55,1.6],['scaleMax',.55,1.6],
    ['minSpacing',0,30],['variation',0,1],['shoreMeters',0,32],['featherMeters',0,400]]);
  optional(settings.maxObjects,n=>Number.isInteger(n)&&bounded(n,0,1200),path,'자연물 한도는 0~1200개입니다.');
  for(const key of ['heightRange','slopeRange'])optional(settings[key],increasing,path+'.'+key,'오름차순 범위를 입력하세요.');
  for(const key of ['allowCliff','slopeAdapt'])optional(settings[key],v=>typeof v==='boolean',path+'.'+key,'불리언 값을 입력하세요.');
  optional(settings.assetWeights,v=>object(v)&&Object.values(v).every(n=>bounded(n,0,1000)),path+'.assetWeights','에셋 가중치는 0 이상입니다.');
}

function checkSurface(settings,path){
  if(settings===undefined)return;
  check(object(settings),path,'재질 설정을 JSON 객체로 입력하세요.');
  checkNumbers(settings,path,[['slopeDegrees',5,80],['shoreMeters',0,32],['transitionDegrees',0,20],['weight',0,1]]);
  optional(settings.material,v=>['grass','dirt','path','rock'].includes(v),path+'.material','CTE 재질을 입력하세요.');
}

function checkedRows(plan,key,max=256){
  const rows=plan[key]??[];
  check(Array.isArray(rows)&&rows.length<=max,key,`최대 ${max}개 항목을 입력할 수 있습니다.`);
  const seen=new Set();
  for(const row of rows){
    check(object(row)&&typeof row.id==='string'&&idPattern.test(row.id)&&!seen.has(row.id),key,'고유한 소문자 ID를 입력하세요.');
    seen.add(row.id);
  }
  return rows;
}

function checkRaw(value,path='plan'){
  if(Array.isArray(value)){
    for(const item of value)checkRaw(item,path);
  }else if(object(value)){
    for(const [key,child] of Object.entries(value)){
      if(rawKeys.has(key))fail(path+'.'+key,'Plan에는 배열 지형 대신 프리셋과 의미 기반 조건을 사용하세요.');
      checkRaw(child,path+'.'+key);
    }
  }
}

function atWorld(bounds,p){
  return point(p)&&p[0]>=bounds[0]&&p[1]>=bounds[1]&&p[0]<=bounds[2]&&p[1]<=bounds[3];
}

/** Canonical recipe accepted by both editor and CLI. All authored positions are world XY in metres. */
export function normalizeMapDraftPlan(input){
  const raw=typeof input==='string'?JSON.parse(input):input;
  check(object(raw),'plan','Plan JSON 객체를 입력하세요.');
  checkRaw(raw);
  check((raw.schemaVersion??1)===1,'schemaVersion','지원 판본은 1입니다.');
  const generatorVersion=raw.generatorVersion??MAP_DRAFT_VERSION;
  check([MAP_DRAFT_VERSION,MAP_DRAFT_LATEST_VERSION].includes(generatorVersion),'generatorVersion','지원하지 않는 생성기입니다.');
  const plan=structuredClone(raw),mapId=plan.mapId??'map-draft';
  check(typeof mapId==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(mapId),'mapId','소문자 지도 ID를 입력하세요.');
  const grid={width:48,height:36,cellMeters:1,origin:[0,0],...plan.grid};
  const {width,height,cellMeters:m,origin}=grid;
  check([width,height].every(n=>Number.isInteger(n)&&n>=4&&n<=256)&&width*height<=65536&&
    bounded(m,.4,8)&&point(origin)&&origin.every(v=>Math.abs(v)<=1e6),'grid','폭과 높이 4~256셀, 셀 0.4~8m, 월드 원점을 확인하세요.');
  const [x,y]=origin,bounds=[x,y,x+width*m,y+height*m];
  const seed=plan.seed??1;
  check(Number.isInteger(seed)&&bounded(seed,0,0xffffffff),'seed','32비트 부호 없는 정수를 입력하세요.');
  const inset=plan.playInsetMeters??0;
  check(bounded(inset,0,Math.min(width,height)*m/2),'playInsetMeters','플레이 여백을 확인하세요.');
  const playBounds=plan.playBounds??[x+inset,y+inset,bounds[2]-inset,bounds[3]-inset];
  check(rect(playBounds)&&atWorld(bounds,playBounds.slice(0,2))&&atWorld(bounds,playBounds.slice(2)),'playBounds','플레이 영역은 지형 내부여야 합니다.');
  optional(plan.cameraBounds,rect,'cameraBounds','월드 카메라 사각형을 입력하세요.');
  const tileset=plan.tileset??'yeonmok';
  check(CTE_TILESETS.some(theme=>theme.id===tileset),'tileset','등록된 타일셋을 입력하세요.');
  const terrain=normalizeTerrain(plan.terrain);
  Object.assign(plan,{schemaVersion:1,generatorVersion,mapId,grid,seed,playBounds,tileset,terrain,
    title:typeof plan.title==='string'?plan.title:mapId});
  if(plan.placements!==undefined){
    check(plan.entities===undefined,'placements','entities와 placements 중 하나만 지정하세요.');
    plan.entities=plan.placements;
    delete plan.placements;
  }
  for(const key of ids)plan[key]=checkedRows(plan,key);
  const allIds=new Set(['ground']);
  for(const key of ids)for(const row of plan[key]){
    check(!allIds.has(row.id),key+'.'+row.id,'다른 기획 항목과 ID가 겹칩니다.');
    allIds.add(row.id);
  }
  for(const region of plan.regions){
    const key='regions.'+region.id;
    checkShape(region.shape,key);
    region.terrain=normalizeTerrain(region.terrain,terrain);
    checkNumbers(region,key,[['priority',-1000,1000],['weight',0,1],['featherMeters',0,400]]);
    checkEcology(region.ecology,key+'.ecology');
    checkSurface(region.surface,key+'.surface');
  }
  plan.regions.sort((a,b)=>(a.priority??0)-(b.priority??0)||a.id.localeCompare(b.id,'en'));
  for(const area of plan.protectedAreas)checkShape(area.shape,'protectedAreas.'+area.id);
  const line=(points,id)=>check(Array.isArray(points)&&points.length>=2&&points.length<=128&&points.every(p=>atWorld(bounds,p)),
    id,'지형 안에 있는 월드 좌표 2개 이상을 입력하세요.');
  for(const f of plan.features){
    const key='features.'+f.id;
    check(['ridge','valley','cliff','escarpment','keep-out'].includes(f.kind),key,'지원하는 feature 종류를 확인하세요.');
    if(f.shape)checkShape(f.shape,key);
    if(!f.shape||!['cliff','escarpment','keep-out'].includes(f.kind))line(f.points,key);
    checkNumbers(f,key,[['width',.25,500],['amount',0,2000],['drop',.01,2000],['sharpness',0,100]]);
    optional(f.dropRange,r=>increasing(r)&&r[0]>0,key,'두 양의 낙차 범위를 입력하세요.');
    optional(f.mode,v=>['explicit','continuous'].includes(v),key+'.mode','지원하는 절벽 방식을 입력하세요.');
    optional(f.highSide,v=>['left','right','inside','outside'].includes(v),key+'.highSide','절벽의 높은 쪽을 입력하세요.');
  }
  for(const a of plan.anchors){
    const key='anchors.'+a.id;
    check(atWorld(bounds,a.xy)||a.shape&&!a.xy,key,'지형 안의 XY 또는 탐색 영역을 입력하세요.');
    if(a.shape)checkShape(a.shape,key);
    optional(a.heightRange,increasing,key,'절대 고도 범위를 입력하세요.');
    checkNumbers(a,key,[['height',-98000,98000],['searchRadius',0,250],['siteRadius',0,100],['maxSlope',1,35],['radius',.05,10]]);
  }
  for(const w of plan.water){
    const key='water.'+w.id;
    check(atWorld(bounds,w.seed)&&bounded(w.level,-98000,98000),key,'수원 XY와 절대 수위를 확인하세요.');
    checkNumbers(w,key,[['basinRadius',.4,250],['depth',.01,1000],['rim',.01,1000]]);
  }
  for(const o of plan.outlets){
    const key='outlets.'+o.id;
    check(plan.water.some(w=>w.id===o.from)&&(!o.to||o.to!==o.from&&plan.water.some(w=>w.id===o.to))&&atWorld(bounds,o.lip)&&
      point(o.direction)&&Math.hypot(...o.direction)>0,key,'수원·하류 ID, 입술 XY와 흐름 방향을 확인하세요.');
    const length=Math.hypot(...o.direction);
    o.direction=o.direction.map(n=>Math.round(n/length*1e10)/1e10);
    for(const name of ['widthRange','dropRange'])optional(o[name],r=>increasing(r)&&r[0]>0,key+'.'+name,'양의 범위를 입력하세요.');
    if(generatorVersion===MAP_DRAFT_LATEST_VERSION){
      optional(o.mode,v=>['auto','continuous','explicit'].includes(v),key+'.mode','auto, continuous 또는 explicit을 입력하세요.');
      if(o.guide!==undefined)line(o.guide,key+'.guide');
      optional(o.widths,v=>Array.isArray(v)&&v.length>0&&v.length<=32&&v.every((p,i)=>
        point(p)&&bounded(p[0],0,1)&&bounded(p[1],.25,500)&&(i===0||p[0]>v[i-1][0])),
        key+'.widths','폭은 진행 비율 0~1의 오름차순으로 [비율, m]을 입력하세요.');
    }
  }
  const anchorIds=new Set(plan.anchors.map(a=>a.id));
  for(const route of plan.routes){
    const key='routes.'+route.id;
    optional(route.guide,Array.isArray,key,'경유점 목록을 확인하세요.');
    if(route.guide)line(route.guide,key);
    const named=route.from!==undefined||route.to!==undefined;
    check(named?anchorIds.has(route.from)&&anchorIds.has(route.to):route.guide,key,'출발·도착 앵커 또는 경로 가이드를 지정하세요.');
    check(Array.isArray(route.via??[])&&(route.via??[]).every(id=>anchorIds.has(id)),key,'경유 앵커 ID를 확인하세요.');
    checkNumbers(route,key,[['corridorMeters',.4,250],['width',.4,40],['radius',.05,10],['actorRadius',.05,10],['maxSlope',1,35]]);
    if(route.corridor)checkShape(route.corridor,key+'.corridor');
    optional(route.allowFord,v=>typeof v==='boolean',key+'.allowFord','불리언 값을 입력하세요.');
    optional(route.pins,v=>Array.isArray(v)&&v.length<=64&&v.every(p=>
      (tuple(3,p)&&atWorld(bounds,p.slice(0,2)))||(object(p)&&atWorld(bounds,[p.x,p.y])&&finite(p.z))),
      key+'.pins','고정 고도 지점을 [x,y,z]로 입력하세요.');
    const c=route.crossing;
    if(c){
      check(['bridge','stairs','ramp'].includes(c.kind)&&[c.start,c.end].every(p=>atWorld(bounds,p)),
        key+'.crossing','연결 구조의 종류와 월드 양단을 확인하세요.');
      checkNumbers(c,key+'.crossing',[['width',.8,40],['drop',.01,1000]]);
      optional(c.required,v=>typeof v==='boolean',key+'.crossing.required','불리언 값을 입력하세요.');
    }
  }
  check(Array.isArray(plan.constraints??[])&&(plan.constraints??[]).length<=128,'constraints','조건 목록을 확인하세요.');
  plan.constraints??=[];
  for(const [i,c] of plan.constraints.entries()){
    check(object(c)&&typeof c.kind==='string'&&(c.hard===undefined||typeof c.hard==='boolean'),
      'constraints['+i+']','조건 종류와 hard 값을 확인하세요.');
  }
  if(plan.worldcraft!==undefined){
    const w=plan.worldcraft;
    check(object(w)&&w.version===1,'worldcraft','지원 판본은 1입니다.');
    check(!plan.anchors.length&&!plan.routes.length&&!plan.constraints.length&&!plan.water.length&&!plan.outlets.length,
      'worldcraft','거점과 경로 자동 조형 및 장별 조건은 분리하세요. 물길은 worldcraft.water에 지정하세요.');
    const fields=['version','allowThrough','archetype','backdrop','warp','unify','keep','rockThreshold',
      'modules','kits','water','routes','pads','clearances','structures','voids','apron'];
    for(const key of Object.keys(w))check(fields.includes(key),'worldcraft.'+key,'지원하지 않는 설정입니다. 키트는 kits, 시드는 Plan의 seed를 사용하세요.');
    optional(w.apron,v=>['rock','limestone-dry','rock-wet'].includes(v),'worldcraft.apron','암반 재질을 선택하세요.');
    checkNumbers(w.unify??{},'worldcraft.unify',[['thermal',0,64]]);
    checkNumbers(w.warp??{},'worldcraft.warp',[['scale',.1,2048]]);
    if(w.keep!==undefined){
      check(Array.isArray(w.keep),'worldcraft.keep','영역 목록이 필요합니다.');
      for(const keep of w.keep)checkShape(keep.shape,'worldcraft.keep');
    }
    const polyline=(points,key)=>check(Array.isArray(points)&&points.length>=2&&points.length<=128&&
      points.every(p=>(point(p)||tuple(3,p))&&p.every(v=>Math.abs(v)<=1e6)&&
        p[0]>=x-2048&&p[0]<=bounds[2]+2048&&p[1]>=y-2048&&p[1]<=bounds[3]+2048),key,'유효한 월드 좌표가 필요합니다.');
    if(w.archetype)polyline(w.archetype.axis,'worldcraft.archetype.axis');
    for(const name of ['kits','modules','water','routes','pads','clearances','structures','voids']){
      for(const row of checkedRows(w,name)){
        if(row.points||name==='routes'||name==='water')polyline(row.points,row.id);
        if(object(row.shape)||name==='voids')checkShape(row.shape,row.id);
        if(name==='water'){
          check(finite(row.level)&&bounded(row.width,.4,500),row.id,'물길 수위와 폭을 확인하세요.');
          check(row.points.some(p=>p[0]!==row.points[0][0]||p[1]!==row.points[0][1]),
            row.id,'물길에는 방향을 정할 수 있는 서로 다른 점이 필요합니다.');
          optional(row.seed,p=>atWorld(bounds,p),row.id,'물길 안쪽의 월드 XY를 사용하세요.');
        }
        if(name==='modules'){
          checkNumbers(row,row.id,[['lobes',1,32]]);
          if(row.use==='cliff-rim'){
            polyline(row.points,row.id);
            checkNumbers(row,row.id,[['face',.2,500],['reach',.2,2048],['variation',0,1],['taper',0,2048]]);
            optional(row.side,v=>v==='left'||v==='right',row.id,'left 또는 right를 선택하세요.');
          }
        }
      }
    }
    if(plan.ecology===undefined)plan.ecology=false;
  }
  checkEcology(plan.ecology,'ecology');
  optional(plan.ecology?.playBoundsOnly,v=>typeof v==='boolean','ecology.playBoundsOnly','플레이 영역 한정 설정은 불리언 값입니다.');
  checkSurface(plan.surface,'surface');
  return plan;
}
