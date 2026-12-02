import {readFile} from 'node:fs/promises';
import {compileFile,labSource} from './cte-map-cli.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {cteRuntimeMap,loadCteMap} from '../src/cte/map.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';

const data=new URL('../data/',import.meta.url);
const read=name=>readFile(new URL(name,data),'utf8').then(JSON.parse);
const bandLimits=[3,10,20,35];
const round=n=>Math.round(n*1e4)/1e4;

function metrics([a,b,c]) {
  const [ux,uy,uz]=b.map((v,i)=>v-a[i]),[vx,vy,vz]=c.map((v,i)=>v-a[i]);
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  return {area:Math.abs(nz)/2,trueArea:Math.hypot(nx,ny,nz)/2,
    slope:Math.atan2(Math.hypot(nx,ny),Math.abs(nz))*180/Math.PI,
    zs:[a[2],b[2],c[2]].sort((a,b)=>a-b)};
}

function dryPolygon(points,level) {
  if(level===undefined)return points;
  const result=[];
  for(let i=0;i<3;i++){
    const a=points[i],b=points[(i+1)%3];
    if(a[2]>=level)result.push(a);
    if((a[2]>=level)!==(b[2]>=level)){
      const t=(level-a[2])/(b[2]-a[2]);
      result.push(a.map((v,j)=>v+(b[j]-v)*t));
    }
  }
  return result;
}

function quantile(rows,area,fraction) {
  let lo=Infinity,hi=-Infinity;
  for(const {zs:[a,,c]} of rows){lo=Math.min(lo,a);hi=Math.max(hi,c);}
  for(let i=0;i<40;i++){
    const z=(lo+hi)/2;
    let covered=0;
    for(const {area:w,zs:[a,b,c]} of rows){
      if(z>=c)covered+=w;
      else if(z>a)covered+=w*(z<b?(z-a)**2/((b-a)*(c-a)):1-(c-z)**2/((c-a)*(c-b)));
    }
    if(covered>=area*fraction)hi=z;else lo=z;
  }
  return round(hi);
}

function connectivity(space,scale,withLinks) {
  const step=space.cell/2,r=.35*scale,w=space.map.width*2,h=space.map.height*2;
  const points=Array.from({length:w*h},(_,i)=>({x:(i%w+.5)*step,y:(Math.floor(i/w)+.5)*step}));
  for(const [i,p] of points.entries()){
    const contact=space.surface?.(p);
    if(!space.legal(p,r)||!withLinks&&contact&&contact.kind!=='ground')points[i]=null;
  }
  const seen=new Set(),components=[];
  for(const [i,p] of points.entries()){
    if(!p||seen.has(i))continue;
    const queue=[i];seen.add(i);
    for(let n=0;n<queue.length;n++){
      const index=queue[n],col=index%w,row=Math.floor(index/w),a=points[index];
      for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]]){
        const x=col+dx,y=row+dy,j=y*w+x,b=points[j];
        if(x<0||x>=w||y<0||y>=h||!b||seen.has(j))continue;
        if(space.walk?!space.walk(a,b,r).complete:space.nearest(a,b,r))continue;
        queue.push(j);seen.add(j);
      }
    }
    components.push(queue.length);
  }
  return {nodes:seen.size,components:components.length,largest:Math.max(0,...components)};
}

function report(packet,map,source) {
  const heights=[],slopeArea=[0,0,0,0,0],other={};
  const water=new Map(source?.water.flatMap(row=>row.cells.map(([x,y])=>[`${x},${y}`,row.level]))??[]);
  const [ox,oy]=packet.cte?.grid.origin??[0,0],step=packet.metersPerCell;
  let area=0;
  for(const {kind,points,landable} of packet.collision.surfaces){
    for(let i=0;i<points.length;i+=9){
      const xyz=[points.slice(i,i+3),points.slice(i+3,i+6),points.slice(i+6,i+9)];
      const m=metrics(xyz);
      if(kind!=='ground'||!landable){
        if(!['cliff','water','valley','deck','ramp','stairs','riverbed','bank'].includes(kind))continue;
        const group=kind==='deck'&&!landable?'deckBody':kind;
        const row=other[group]??={faces:0,projectedM2:0,surfaceM2:0};
        row.faces++;row.projectedM2+=m.area;row.surfaceM2+=m.trueArea;
        continue;
      }
      const q=axis=>xyz.reduce((a,p)=>a+p[axis]/3,0);
      const level=water.get(`${Math.floor((q(0)-ox)/step)},${Math.floor((q(1)-oy)/step)}`);
      const dry=dryPolygon(xyz,level);
      for(let j=1;j+1<dry.length;j++){
        const row=level===undefined?m:metrics([dry[0],dry[j],dry[j+1]]);
        if(row.area<1e-10)continue;
        area+=row.area;
        const band=bandLimits.findIndex(max=>row.slope<max-1e-5);
        slopeArea[band<0?4:band]+=row.area;
        heights.push(row);
      }
    }
  }
  const world=createWorldCombat(map,packet);
  const all=connectivity(terrainSpace(map,world),world.scale,true);
  return {map:packet.cte?.mapId??map.meta.stage,revision:packet.elevationRevision,dryGroundM2:round(area),
    slopePercent:slopeArea.map(w=>round(100*w/area)),zP05P50P95:[.05,.5,.95].map(f=>quantile(heights,area,f)),
    localReliefP50P95:[.5,.95].map(f=>quantile(heights.map(({area,zs:[a,,c]})=>({area,zs:[c-a,c-a,c-a]})),area,f)),
    connections:packet.cte?.links.length??packet.connectors.length+packet.bridges.length,walk:all,
    ...(packet.cte?{voidM2:round(source.terrain.voidMask.filter(Boolean).length*step**2)}:null),
    other:Object.fromEntries(Object.entries(other).map(([key,a])=>[key,
      {...a,projectedM2:round(a.projectedM2),surfaceM2:round(a.surfaceM2)}]))};
}

const rows=[];
if(!process.argv.includes('--lab-only')){
  for(let stage=1;stage<=10;stage++){
    const name=stage===1?'yeonmok':`act1-${String(stage).padStart(2,'0')}`;
    const [packet,map]=await Promise.all([read(name+'-world3d-map3.json'),read(name+'-map3.json')]);
    rows.push(report(packet,map));
  }
}
const lab=await compileFile(labSource),source=loadCteMap(await readFile(labSource,'utf8'));
rows.push(report(lab,cteRuntimeMap(lab),source));
console.log(JSON.stringify(rows,null,2));
