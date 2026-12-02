import {cteTerrainTopology} from '../src/cte/map.mjs';
import {terrainFade as fade,terrainNoise as noise} from './terrain-noise.mjs';

const EPS=1e-7;
const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
const mix=(a,b,t)=>a+(b-a)*t;
const round=value=>Math.round(clamp(value,-1e5,1e5)*1e6)/1e6;
const directions=[[1,0],[0,1],[-1,0],[0,-1]];
const boundsOf=({origin,cellMeters,width,height})=>[...origin,origin[0]+width*cellMeters,origin[1]+height*cellMeters];
const inside=(x,y,box)=>x>=box[0]-EPS&&y>=box[1]-EPS&&x<=box[2]+EPS&&y<=box[3]+EPS;
const directionKey=(x,y,dx,dy)=>dx?`cliff:y:${x+(dx>0?1:0)}:${y}`:`cliff:x:${x}:${y+(dy>0?1:0)}`;

function quantile(values,p,otherwise=0) {
  if(!values.length)return otherwise;
  values.sort((a,b)=>a-b);
  return values[Math.round((values.length-1)*p)];
}

function gradient(points,upper) {
  const [a,b,c,d]=points;
  return upper?[b-a,c-b]:[c-d,d-a];
}

// Delimit preserved components before taking statistics. Cells across an
// explicit cliff or void cannot contribute samples to a component's rim.
function readContext(source,box,keepInside) {
  const topo=cteTerrainTopology(source),{width,height}=source.grid;
  const fixed=(x,y)=>inside(x+.5,y+.5,box)===keepInside;
  const component=new Int32Array(width*height).fill(-1),groups=[];
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const start=topo.cell(x,y);
    if(start<0||component[start]>=0||!fixed(x,y))continue;
    const index=groups.length,queue=[start],values=[],slopes=[],rough=[];
    let xx=0,xy=0,yy=0,gradients=0;
    component[start]=index;
    for(let i=0;i<queue.length;i++){
      const cell=queue[i],a=cell%width,b=Math.floor(cell/width);
      for(const [dx,dy] of directions){
        const n=topo.cell(a+dx,b+dy);
        if(n<0||component[n]>=0||!fixed(a+dx,b+dy)||topo.edges.has(directionKey(a,b,dx,dy)))continue;
        component[n]=index;queue.push(n);
      }
      const mx=a+.5,my=b+.5;
      const rim=keepInside?Math.min(mx-box[0],my-box[1],box[2]-mx,box[3]-my):
        Math.hypot(mx-clamp(mx,box[0],box[2]),my-clamp(my,box[1],box[3]));
      if(rim>6)continue;
      const points=[[a,b],[a+1,b],[a+1,b+1],[a,b+1]].map(([sx,sy])=>topo.corner(sx,sy,cell)[2]);
      values.push(...points);
      const first=gradient(points,true),second=gradient(points,false);
      for(const [gx,gy] of [first,second]){
        xx+=gx*gx;xy+=gx*gy;yy+=gy*gy;slopes.push(Math.hypot(gx,gy));gradients++;
      }
      rough.push(Math.hypot(first[0]-second[0],first[1]-second[1]));
    }
    const min=quantile(values,.05),max=quantile(values,.95),mean=quantile(values,.5);
    const slope=quantile(slopes,.95),roughness=quantile(rough,.65);
    const coherence=gradients>=8&&xx+yy>EPS?Math.hypot(xx-yy,2*xy)/(xx+yy):0;
    const tangent=.5*Math.atan2(2*xy,xx-yy)+Math.PI/2;
    // Estimate a relief wavelength from its range and observed slopes.
    // A flat or sparse rim uses the chosen length instead.
    const length=gradients>=8&&max-min>EPS?clamp((max-min)/(slope||1)*1.5,4,22):0;
    groups.push({min,max,mean,slope,roughness,coherence,tangent,length});
  }
  const none={min:0,max:0,mean:0,slope:0,roughness:0,coherence:0,tangent:0,length:0};
  function facing(x,y,towardX,towardY,fallback) {
    const a=Math.floor(x+towardX*1e-5),b=Math.floor(y+towardY*1e-5);
    for(const [cx,cy] of [[a,b],[a-1,b],[a,b-1],[a-1,b-1],[a+1,b],[a,b+1],[a+1,b+1]]){
      const cell=topo.cell(cx,cy),index=component[cell];
      if(cell<0||!fallback&&index<0||!inside(x,y,[cx,cy,cx+1,cy+1]))continue;
      const u=x-cx,v=y-cy;
      const points=[[cx,cy],[cx+1,cy],[cx+1,cy+1],[cx,cy+1]].map(([sx,sy])=>topo.corner(sx,sy,cell)[2]);
      const [dx,dy]=gradient(points,u>=v);
      return {x,y,z:points[0]+u*dx+v*dy,dx,dy,index,stats:groups[index]??none,material:source.terrain.materials[cell]};
    }
  }
  return {facing,none,width,height};
}

function rimPoints(x,y,[l,t,r,b],outside,angle) {
  const corners=outside?[[clamp(x,l,r),clamp(y,t,b)]]:[[l,y],[r,y],[x,t],[x,b]];
  if(angle!==undefined){
    const dx=Math.cos(angle),dy=Math.sin(angle);
    for(const edge of [l,r])if(Math.abs(dx)>EPS){
      const v=y+(edge-x)*dy/dx;
      if(v>=t-EPS&&v<=b+EPS)corners.push([edge,clamp(v,t,b)]);
    }
    for(const edge of [t,b])if(Math.abs(dy)>EPS){
      const u=x+(edge-y)*dx/dy;
      if(u>=l-EPS&&u<=r+EPS)corners.push([clamp(u,l,r),edge]);
    }
  }
  return corners;
}

function nearestRim(context,x,y,box,outside,angle,fallback) {
  const points=rimPoints(x,y,box,outside,angle),hits=[];
  for(const [bx,by] of points){
    const dx=bx-x,dy=by-y,distance=Math.hypot(dx,dy);
    if(distance<=EPS||hits.some(h=>Math.abs(h.x-bx)+Math.abs(h.y-by)<EPS))continue;
    if(outside){
      const entry=[bx+dx*1e-5,by+dy*1e-5];
      if(!inside(...entry,box))continue;
    }
    const mapEdge=bx<=EPS||by<=EPS||bx>=context.width-EPS||by>=context.height-EPS;
    const hit=context.facing(bx,by,dx/distance,dy/distance,fallback&&mapEdge);
    if(hit)hits.push({...hit,distance});
  }
  return hits.sort((a,b)=>a.distance-b.distance);
}

function fieldNoise(x,y,angle,length,{seed,preset,detail}) {
  const dx=Math.cos(angle),dy=Math.sin(angle),u=(x*dx+y*dy)/length,v=(y*dx-x*dy)/length;
  const broad=noise(seed,u*.55,v),fine=noise(seed+1,u*1.1,v*2)*detail/100*.45;
  const warped=noise(seed+2,u*.65,v+noise(seed+3,u*.45,v*.45)*.4);
  switch(preset){
    case 'plain':return broad*.22+fine*.25;
    case 'ridged':return ((1-Math.abs(warped))**2-.42)*1.25+fine;
    case 'valley':return (Math.abs(warped)-.42)*1.4+fine;
    case 'basin':return (broad<.1?broad*.45:broad)*.75+fine*.65;
    case 'pass':return (Math.abs(warped)-.4)*.75+broad*.65+fine;
    case 'mixed':return mix(broad,(1-Math.abs(warped))**2-.42,.42)+fine;
    default:return broad+fine;
  }
}

function editedRegion(source,rect) {
  const {width,height}=source.grid;
  const {x,y,width:w,height:h}=rect??{x:0,y:0,width,height};
  if(![x,y,w,h].every(Number.isInteger)||x<0||y<0||w<1||h<1||x+w>width||y+h>height)
    throw Error('생성할 지형 범위가 지도를 벗어났습니다.');
  return [x,y,x+w,y+h];
}

function normalizedOptions(options) {
  const {preset='auto',range,correlation,detail=30,seed=1,direction}=options;
  if(range!=null&&(!Number.isFinite(range)||range<0||range>2000)||correlation!=null&&(!Number.isFinite(correlation)||correlation<.4||correlation>500)||
    !Number.isFinite(detail)||detail<0||detail>100||!Number.isInteger(seed)||seed<0||seed>0xffffffff||
    direction!=null&&!Number.isFinite(direction))throw Error('고도차, 상관 길이, 세부 굴곡 또는 정수 Seed를 확인하세요.');
  return {preset,range,correlation,detail,seed,direction:direction==null?undefined:direction*Math.PI/180};
}

function applyContext(basis,target,box,mode,options) {
  const config=normalizedOptions(options),outside=mode==='extend'||mode==='exterior';
  const context=readContext(basis,box,outside),topo=cteTerrainTopology(target),map=structuredClone(target);
  const {width,height,cellMeters:m}=map.grid;
  const dx=(map.grid.origin[0]-basis.grid.origin[0])/m,dy=(map.grid.origin[1]-basis.grid.origin[1])/m;
  const entries=[],deltas=new Map(),initial=map.authoring?.initialHeight??0;
  const limitHeight=value=>Number.isFinite(value)?value:initial;
  for(let y=0;y<=height;y++)for(let x=0;x<=width;x++){
    const a=x+dx,b=y+dy;
    if(outside?inside(a,b,box):!(a>box[0]+EPS&&a<box[2]-EPS&&b>box[1]+EPS&&b<box[3]-EPS))continue;
    const index=topo.vertex(x,y),support=topo.fans(x,y).flat();
    if(!support.length)continue;
    // Leave interrupted terrain at its original height. On resize, tapered
    // extensions of an existing cliff may all receive the same height delta.
    const voidMargin=support.length<4&&x>0&&x<width&&y>0&&y<height;
    if(mode!=='extend'&&(voidMargin||topo.groups.has(index)))continue;
    let anchors=nearestRim(context,a,b,box,outside,undefined,!outside);
    const near=anchors[0],stats=near?.stats??context.none,shape=config.preset==='auto'?'rolling':config.preset;
    const angle=config.direction??stats.tangent;
    if(config.direction!==undefined||stats.coherence>.45){
      anchors=nearestRim(context,a,b,box,outside,angle,!outside);
      anchors=anchors.filter(item=>item.index===near?.index);
    }else if(near)anchors=anchors.filter(item=>item.index===near.index);
    // Blend longer extrapolations toward the surveyed range. The first ring
    // holds the boundary-plane slope unless that slope already exceeds the
    // robust range by a large margin.
    const gap=near?.distance??(outside?Math.hypot(a-clamp(a,box[0],box[2]),b-clamp(b,box[1],box[3])):
      Math.min(a-box[0],box[2]-a,b-box[1],box[3]-b));
    const ring=near?Math.max(Math.abs(a-near.x),Math.abs(b-near.y)):gap;
    const length=config.correlation??(stats.length?Math.max(6,stats.length*m):20);
    const [wx,wy]=topo.xy(x,y),old=map.terrain.heights[index];
    const relief=config.range??Math.max(.5,(stats.max-stats.min)*.8);
    const texture=fieldNoise(wx,wy,angle,Math.max(4*m,length),{...config,preset:shape});
    if(mode==='naturalize'){
      const weight=fade(Math.min(1,gap/3));
      const amplitude=Math.min(.65,relief*.22,Math.max(.07,stats.roughness*.7+m*.08));
      entries.push({index,old,delta:texture*amplitude*weight,weight});continue;
    }
    let sum=0,weight=0;
    for(const p of anchors){
      const ux=a-p.x,uy=b-p.y,align=Math.abs((ux*Math.cos(angle)+uy*Math.sin(angle))/p.distance);
      const anisotropy=config.direction===undefined?stats.coherence:1;
      const w=(1+anisotropy*align**4*12)/(1+p.distance*p.distance);
      const slopeLimit=Math.max(.12,stats.slope*1.45);
      const change=clamp((ux*p.dx+uy*p.dy)/p.distance,-slopeLimit,slopeLimit)*Math.min(p.distance,Math.max(6,length/m));
      sum+=w*(p.z+change);weight+=w;
    }
    let z=weight?sum/weight:limitHeight(options.base);
    if(near&&ring<=1+EPS){
      const grade=near.distance*Math.max(.12,stats.slope*1.45);
      const step=clamp((a-near.x)*near.dx+(b-near.y)*near.dy,-grade,grade);
      z=near.z+step;
    }
    const blend=fade(clamp((ring-1)/Math.max(5,length/m),0,1));
    if(near){
      const min=stats.length?stats.min:near.z,max=stats.length?stats.max:near.z;
      const spare=relief+Math.max(.2,stats.slope)*4;
      z=clamp(z,min-spare,max+spare);
      const median=stats.length?stats.mean:near.z;
      z=mix(z,median,blend*(outside?.24:.18)*(1-stats.coherence*.8));
    }
    z+=texture*relief*(outside?.65:.38)*blend;
    entries.push({index,old,delta:z-old,weight:1});
  }
  if(!entries.length){
    if(mode==='extend')return target;
    throw Error('경계를 남기고 편집할 내부 꼭짓점이 없습니다. 범위를 넓히세요.');
  }
  const correction=mode==='naturalize'?entries.reduce((sum,p)=>sum+p.delta,0)/(entries.reduce((sum,p)=>sum+p.weight,0)||1):0;
  for(const {index,old,delta,weight} of entries){
    const next=round(old+delta-correction*weight);
    map.terrain.heights[index]=next;
    deltas.set(index,next-old);
  }
  for(const split of map.terrain.splitVertices)split.z+=deltas.get(topo.vertex(split.x,split.y))??0;
  if(mode==='extend'&&options.material==='adjacent'){
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const a=x+dx+.5,b=y+dy+.5;
      if(inside(a,b,box))continue;
      const hit=nearestRim(context,a,b,box,true,undefined,false)[0];
      if(hit)map.terrain.materials[y*width+x]=hit.material;
    }
  }
  map.authoring={...map.authoring,terrainContext:{mode,seed:config.seed,preset:config.preset,detail:config.detail,
    ...(config.range==null?{}:{range:config.range}),...(config.correlation==null?{}:{correlation:config.correlation}),
    ...(options.direction==null?{}:{direction:options.direction})}};
  cteTerrainTopology(map);
  return map;
}

export function contextTerrain(source,{mode='context',rect,playBounds,...options}={}) {
  if(mode!=='context'&&mode!=='naturalize'&&mode!=='exterior')throw Error('지형 생성 방식을 확인하세요.');
  if(mode!=='exterior')return applyContext(source,source,editedRegion(source,rect),mode,options);
  const bounds=playBounds??source.playBounds??boundsOf(source.grid),{origin,cellMeters:m}=source.grid;
  const box=bounds.map((value,i)=>{
    const cell=(value-origin[i%2])/m;
    return i<2?Math.floor(cell+EPS):Math.ceil(cell-EPS);
  });
  return applyContext(source,source,box,mode,options);
}

export function extendTerrain(previous,resized,options={}) {
  const {origin,cellMeters:m}=previous.grid;
  if(Math.abs(m-resized.grid.cellMeters)>EPS)throw Error('확장에는 기존 셀 크기가 필요합니다.');
  const old=boundsOf(previous.grid),next=boundsOf(resized.grid);
  const overlap=old.map((value,i)=>i<2?Math.max(value,next[i]):Math.min(value,next[i]));
  if(overlap[0]>=overlap[2]||overlap[1]>=overlap[3])throw Error('이어갈 기존 영역이 없습니다.');
  if(next.every((value,i)=>i<2?value>=old[i]-EPS:value<=old[i]+EPS))return resized;
  const box=overlap.map((value,i)=>Math.round((value-origin[i%2])/m));
  return applyContext(previous,resized,box,'extend',options);
}
