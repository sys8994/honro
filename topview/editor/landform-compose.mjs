// Composition pipeline: preset library → one natural terrain draft → game edits.
// Order: L1 archetype → L0 backdrop → L2 modules (blend) → water carve → unify
// (drainage incision + thermal talus) → route weaving (grade-limited cut/fill) →
// pads → keep zones (blend back to the source heights). Pure function of its inputs.
import {applyCteHydrology} from '../src/cte/map.mjs';
import {paintTerrainCell} from '../src/cte/environment-catalog.mjs';
import {ARCHETYPES,MODULES,archetypeField,backdropField,chaikin,clamp,fbm,meander,mix,nearest,resample,
  seedOf,shapeBox,shapeSigned,smax,smin,smooth,valueAt,warpPoint} from './landform-presets.mjs';

export const COMPOSE_VERSION='landform-compose-v1';

function gridOf({width,height,cellMeters:m,origin:[ox,oy]}){
  const W=width+1,H=height+1;
  return {W,H,m,ox,oy,count:W*H,xy:i=>[ox+(i%W)*m,oy+Math.floor(i/W)*m],
    index:(i,j)=>j*W+i,
    range([l,t,r,b]){
      return [clamp(Math.floor((l-ox)/m),0,W-1),clamp(Math.floor((t-oy)/m),0,H-1),
        clamp(Math.ceil((r-ox)/m),0,W-1),clamp(Math.ceil((b-oy)/m),0,H-1)];
    }};
}
export function sampleHeights(g,heights,x,y){
  const fx=clamp((x-g.ox)/g.m,0,g.W-1.0001),fy=clamp((y-g.oy)/g.m,0,g.H-1.0001);
  const i=Math.floor(fx),j=Math.floor(fy),u=fx-i,v=fy-j,k=j*g.W+i;
  return mix(mix(heights[k],heights[k+1],u),mix(heights[k+g.W],heights[k+g.W+1],u),v);
}
function forEach(g,box,fn){
  const [a,b,c,d]=g.range(box);
  for(let j=b;j<=d;j++)for(let i=a;i<=c;i++){const k=j*g.W+i;fn(k,g.ox+i*g.m,g.oy+j*g.m);}
}
function blend(mode,h,v,w,k){
  if(mode==='add')return h+v*w;
  if(mode==='replace')return mix(h,v,w);
  if(mode==='smax')return mix(h,smax(h,v,k??1),w);
  if(mode==='smin')return mix(h,smin(h,v,k??1),w);
  if(mode==='max')return mix(h,Math.max(h,v),w);
  if(mode==='min')return mix(h,Math.min(h,v),w);
  throw Error('Unknown blend '+mode);
}

function carveWater(g,h,rock,spec,seed,report){
  const path=meander(spec.points,{...spec.meander,seed:seedOf(seed,spec.id),step:.6});
  const hw=spec.width/2,bankW=spec.bankWidth??4,depth=spec.depth??1.2,level=spec.level,s=seedOf(seed,spec.id+'bank');
  const widths=spec.widths?path.map((_,i)=>valueAt(spec.widths,i/(path.length-1)*(spec.widths.length-1))/2):null;
  const box=[Math.min(...path.map(p=>p[0]))-hw-bankW-2,Math.min(...path.map(p=>p[1]))-hw-bankW-2,
    Math.max(...path.map(p=>p[0]))+hw+bankW+2,Math.max(...path.map(p=>p[1]))+hw+bankW+2];
  forEach(g,box,(k,x,y)=>{
    const {d,at}=nearest(path,x,y),half=(widths?valueAt(widths,at):hw)*(1+.12*fbm(s,x,y,6,2));
    if(d>half+bankW)return;
    if(d<half){
      const bed=level-depth*(1-Math.pow(d/half,2))-.15;
      h[k]=Math.min(h[k],bed);
    }else{
      const t=(d-half)/bankW,bank=level+.22+(spec.bankRise??1.4)*Math.pow(t,1.6)+.15*fbm(s,x,y,3,2);
      h[k]=mix(Math.min(h[k],bank),Math.max(h[k],level+.18),smooth((t-.05)/.3)*(h[k]<level+.18?1:0));
      if(t<.35)rock[k]=Math.max(rock[k],(spec.rockyBanks??0)*(1-t/.35));
    }
  });
  const center=Math.min(path.length-2,Math.floor(path.length/2));
  if(center<0)throw Error(spec.id+' · 물길의 시작점과 끝점을 확인하세요.');
  const mid=path[center],next=path[center+1];
  report.water.push({id:spec.id,level,length:Math.round(meanLength(path)*10)/10,seed:[mid[0],mid[1]],
    flow:[next[0]-mid[0],next[1]-mid[1]].map(v=>Math.round(v*1000)/1000),sinuosity:sinuosity(path)});
  return path;
}
const meanLength=p=>p.slice(1).reduce((s,q,i)=>s+Math.hypot(q[0]-p[i][0],q[1]-p[i][1]),0);
export const sinuosity=p=>Math.round(meanLength(p)/Math.max(1e-6,Math.hypot(p.at(-1)[0]-p[0][0],p.at(-1)[1]-p[0][1]))*1000)/1000;

function unify(g,h,rock,lock,spec,report){
  const {W,H,m,count}=g;
  // Drainage incision: steepest-descent flow accumulation cuts soft gullies into slopes.
  if(spec.drainage!==false){
    const k=spec.drainage?.k??.018,cap=spec.drainage?.cap??.7;
    const order=Array.from({length:count},(_,i)=>i).sort((a,b)=>h[b]-h[a]);
    const acc=new Float64Array(count).fill(m*m),to=new Int32Array(count).fill(-1),drop=new Float64Array(count);
    for(const i of order){
      const x=i%W,y=Math.floor(i/W);let best=0,target=-1;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        if(!dx&&!dy)continue;const a=x+dx,b=y+dy;if(a<0||b<0||a>=W||b>=H)continue;
        const j=b*W+a,s=(h[i]-h[j])/(m*Math.hypot(dx,dy));
        if(s>best){best=s;target=j;}
      }
      if(target>=0){acc[target]+=acc[i];to[i]=target;drop[i]=best;}
    }
    const cut=new Float64Array(count);
    for(let i=0;i<count;i++)if(to[i]>=0&&acc[i]>m*m*12)cut[i]=Math.min(cap,k*Math.sqrt(acc[i])*Math.min(drop[i],1.2))*(1-rock[i])*(1-lock[i]);
    const blurred=blur(g,cut,1);
    let total=0;
    for(let i=0;i<count;i++){h[i]-=blurred[i];total+=blurred[i];}
    report.unify.drainageCutMean=Math.round(total/count*1000)/1000;
  }
  // Thermal talus: soft ground relaxes to a repose angle; exposed rock keeps its faces.
  const talus=Math.tan((spec.talusDegrees??36)*Math.PI/180)*m,iterations=spec.thermal??8,c=.28;
  let moved=0;
  for(let it=0;it<iterations;it++){
    const delta=new Float64Array(count);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const i=y*W+x;if(rock[i]>.55||lock[i]>.5)continue;
      for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
        const a=x+dx,b=y+dy;if(a<0||b<0||a>=W||b>=H)continue;
        const j=b*W+a,diff=h[i]-h[j]-talus;
        if(diff>0){const t=c*diff*.25*(1-rock[i]*.8);delta[i]-=t;delta[j]+=t;moved+=t;}
      }
    }
    for(let i=0;i<count;i++)h[i]+=delta[i];
  }
  report.unify.thermalMoved=Math.round(moved);
  if(spec.soften){const b=blur(g,h,1);for(let i=0;i<count;i++)h[i]=mix(h[i],b[i],spec.soften*(1-rock[i])*(1-lock[i]));}
}
function blur(g,f,r){
  const {W,H}=g,out=new Float64Array(f.length);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let s=0,n=0;
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const a=x+dx,b=y+dy;if(a<0||b<0||a>=W||b>=H)continue;s+=f[b*W+a];n++;}
    out[y*W+x]=s/n;
  }
  return out;
}

function weaveRoute(g,h,lock,spec,report){
  const step=.5,path=resample(chaikin(spec.points.map(p=>[p[0],p[1]]),3),step),n=path.length;
  const natural=path.map(([x,y])=>sampleHeights(g,h,x,y));
  const grade=Math.tan((spec.maxSlope??22)*Math.PI/180)*step;
  const pins=new Map();
  for(const pin of spec.pins??[]){
    const {at}=nearest(path,pin[0],pin[1]),i=Math.round(at);
    pins.set(i,pin[2]==='keep'||pin[2]===undefined?natural[i]:pin[2]);
  }
  if(!pins.has(0)&&spec.pinEnds!==false)pins.set(0,natural[0]);
  if(!pins.has(n-1)&&spec.pinEnds!==false)pins.set(n-1,natural[n-1]);
  const win=Math.max(1,Math.round((spec.smoothMeters??6)/step));
  let p=natural.slice();
  for(let it=0;it<60;it++){
    const s=p.map((_,i)=>{let a=0,c=0;for(let j=Math.max(0,i-win);j<=Math.min(n-1,i+win);j++){a+=p[j];c++;}return a/c;});
    p=s.map((v,i)=>mix(v,natural[i],.12));
    for(const [i,z] of pins)p[i]=z;
    for(let i=1;i<n;i++)if(!pins.has(i))p[i]=clamp(p[i],p[i-1]-grade,p[i-1]+grade);
    for(let i=n-2;i>=0;i--)if(!pins.has(i))p[i]=clamp(p[i],p[i+1]-grade,p[i+1]+grade);
  }
  const skip=(spec.skip??[]).map(([a,b])=>[a*(n-1),b*(n-1)]);
  const hw=(spec.width??2.4)/2,maxShoulder=spec.shoulder??6.5,repose=Math.tan(28*Math.PI/180);
  let cut=0,fill=0,maxDelta=0,touched=0;
  const before=h.slice();
  forEach(g,[Math.min(...path.map(q=>q[0]))-hw-maxShoulder,Math.min(...path.map(q=>q[1]))-hw-maxShoulder,
    Math.max(...path.map(q=>q[0]))+hw+maxShoulder,Math.max(...path.map(q=>q[1]))+hw+maxShoulder],(k,x,y)=>{
    const {d,at}=nearest(path,x,y);
    if(skip.some(([a,b])=>at>=a&&at<=b))return;
    if(d>hw+maxShoulder)return;
    const z=valueAt(p,at),dz=before[k]-z,shoulder=clamp(Math.abs(dz)/repose,.8,maxShoulder);
    if(d>hw+shoulder)return;
    const w=d<=hw?1:1-smooth((d-hw)/shoulder);
    const next=mix(h[k],z,w);
    const delta=next-h[k];
    if(Math.abs(delta)>1e-6){touched++;if(delta<0)cut-=delta;else fill+=delta;maxDelta=Math.max(maxDelta,Math.abs(next-before[k]));}
    h[k]=next;lock[k]=Math.max(lock[k],w);
  });
  const slopes=p.slice(1).map((z,i)=>Math.atan(Math.abs(z-p[i])/step)*180/Math.PI);
  const earth=path.map((_,i)=>Math.abs(p[i]-natural[i]));
  report.routes.push({id:spec.id,length:Math.round(meanLength(path)*10)/10,sinuosity:sinuosity(path),
    zRange:[Math.min(...p),Math.max(...p)].map(v=>Math.round(v*100)/100),maxGradeDeg:Math.round(Math.max(...slopes)*10)/10,
    earthworkMean:Math.round(earth.reduce((a,b)=>a+b,0)/n*100)/100,earthworkMax:Math.round(Math.max(...earth)*100)/100,
    maxDelta:Math.round(maxDelta*100)/100,touched});
  return {id:spec.id,gate:spec.gate!==false,width:spec.width??2.4,points:path.filter((_,i)=>i%2===0).map(([x,y],i)=>({x,y,z:p[i*2]}))};
}

function pad(g,h,lock,spec,core){
  const feather=spec.feather??2.5,shape=spec.shape??{circle:{center:spec.center,radius:spec.radius}};
  let z=spec.z;
  if(z===undefined||z==='auto'){let s=0,c=0;forEach(g,shapeBox(shape),(k,x,y)=>{if(shapeSigned(shape,x,y)<=0){s+=h[k];c++;}});z=s/Math.max(1,c);}
  // Feather widens with the height difference so a pad never leaves a cliff at its rim.
  forEach(g,shapeBox(shape,feather+5),(k,x,y)=>{
    const sd=shapeSigned(shape,x,y),f=clamp(Math.abs(h[k]-z)/.55,feather,feather+5);
    // A rim never overrides the flat core of a larger pad applied before it.
    const w=sd<=0?1:(1-smooth(sd/f))*(1-core[k]);
    if(w<=0)return;h[k]=mix(h[k],z,w);lock[k]=Math.max(lock[k],w);
    if(sd<=0)core[k]=1;
  });
  return z;
}

/**
 * @param grid HMAP grid {width,height,cellMeters,origin}
 * @param base source heights (same grid) used for `keep` zones and `fromBase` starts
 * @param composition stage composition recipe (see docs: WORLD_3D_MAP_COMPOSE_SOP)
 */
export function composeTerrain({grid,base,playBounds,composition}){
  const g=gridOf(grid),seed=composition.seed>>>0,report={version:COMPOSE_VERSION,modules:[],water:[],routes:[],pads:[],unify:{}};
  const h=new Float64Array(g.count),rock=new Float64Array(g.count),lock=new Float64Array(g.count);
  const arch=composition.archetype;
  const field=arch?archetypeField(arch,seed):null;
  for(let k=0;k<g.count;k++){
    const [x,y]=g.xy(k);
    h[k]=field?field(x,y):base[k];
    if(field&&arch.fromBase)h[k]=mix(h[k],base[k],arch.fromBase);
  }
  if(composition.backdrop){
    const bf=backdropField(composition.backdrop,playBounds,seed);
    for(let k=0;k<g.count;k++){const [x,y]=g.xy(k),r=bf(x,y);if(r>0){h[k]+=r;rock[k]=Math.max(rock[k],clamp(r/40,0,composition.backdrop.rock??.25));}}
  }
  const warp=composition.warp??{amp:1.6,scale:9};
  const connectors={};
  for(const spec of composition.modules??[]){
    const make=MODULES[spec.use];
    if(!make)throw Error('Unknown landform module '+spec.use);
    const mod=make(spec,seed);
    let touched=0;
    const ws=seedOf(seed,'warp'+spec.id);
    forEach(g,mod.bounds,(k,x,y)=>{
      const [sx,sy]=spec.warp===false?[x,y]:warpPoint(ws,x,y,warp.amp,warp.scale);
      const r=mod.sample(sx,sy,h[k]);
      if(!r||r.w<=0)return;
      const next=blend(mod.blend,h[k],r.v,r.w*(spec.strength??1),mod.k);
      if(Math.abs(next-h[k])>1e-5)touched++;
      h[k]=next;
      if(r.rock)rock[k]=Math.max(rock[k],r.rock*r.w);
    });
    for(const [name,xy] of Object.entries(spec.connectors??{}))connectors[spec.id+'.'+name]=xy;
    report.modules.push({id:spec.id,use:spec.use,tags:mod.tags,touched});
  }
  const waterPaths=(composition.water??[]).map(w=>carveWater(g,h,rock,w,seed,report));
  unify(g,h,rock,lock,composition.unify??{},report);
  // Water banks may have been relaxed by talus; re-assert the bed so the flood stays in its channel.
  for(const [i,w] of (composition.water??[]).entries())carveWater(g,h,rock,{...w,bankRise:0,meander:w.meander},seed,{water:[]});
  // Keep zones first so routes weave from the preserved ground into the composed terrain;
  // the preserved cores are re-asserted exactly at the end.
  const applyKeep=(core)=>{let kept=0;
    for(const keep of composition.keep??[]){
      const feather=keep.feather??3;
      forEach(g,shapeBox(keep.shape,feather),(k,x,y)=>{
        // The exact re-assert skips woven route corridors so a route never meets a step at the keep edge.
        const sd=shapeSigned(keep.shape,x,y),w=sd<=0?(core&&!keep.exact&&lock[k]>.3?0:1):core?0:1-smooth(sd/feather);
        if(w<=0)return;h[k]=mix(h[k],base[k],w);rock[k]*=1-w;if(w>=1)kept++;
      });
    }
    return kept;};
  applyKeep(false);
  // Keep the old v1 math for archived stages. In Worldcraft only a named,
  // explicitly requested earthwork operation may grade the new surface.
  const grade=rows=>(rows??[]).filter(row=>!composition.worldcraft||row.grade===true);
  const paths=grade(composition.routes).map(r=>weaveRoute(g,h,lock,r,report));
  const core=new Float64Array(g.count);
  const pads=grade(composition.pads).sort((a,b)=>(b.radius??0)-(a.radius??0));
  for(const p of pads)report.pads.push({id:p.id,z:Math.round(pad(g,h,lock,p,core)*100)/100});
  // Structure clearance: terrain under a bridge span stays below its deck line.
  for(const c of grade(composition.clearances)){
    const [a,b]=[c.start,c.end],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),half=(c.width??4)/2,feather=c.feather??2;
    const za=sampleHeights(g,base,...a),zb=sampleHeights(g,base,...b);
    forEach(g,[Math.min(a[0],b[0])-half-feather,Math.min(a[1],b[1])-half-feather,Math.max(a[0],b[0])+half+feather,Math.max(a[1],b[1])+half+feather],(k,x,y)=>{
      const t=((x-a[0])*dx+(y-a[1])*dy)/(len*len),d=Math.abs((x-a[0])*dy-(y-a[1])*dx)/len;
      if(t*len<(c.inset??1.5)||(1-t)*len<(c.inset??1.5)||d>half+feather)return;
      const zmax=mix(za,zb,t)-(c.drop??1),w=d<=half?1:1-smooth((d-half)/feather);
      if(h[k]>zmax)h[k]=mix(h[k],zmax,w);
    });
  }
  report.keptVertices=applyKeep(true);
  for(const c of Object.keys(connectors)){const [x,y]=connectors[c];connectors[c]=[x,y,Math.round(sampleHeights(g,h,x,y)*100)/100];}
  report.connectors=connectors;
  const heights=Array.from(h,v=>Math.round(v*1e4)/1e4);
  return {heights,rock:Array.from(rock),lock:Array.from(lock),paths,waterPaths,report};
}
export {ARCHETYPES,MODULES};

/** Share the existing channel seeds and rock masks between stages and editor drafts. */
export function composeChannels(map,comp,result,dropWater=[]){
  if(result.report.water.length&&!map.hydrology)map.hydrology={mode:'auto',autoBasins:true,flowVersion:2};
  // Water: re-seed each source row inside its new channel; auto hydrology re-floods it.
  for(const w of result.report.water){
    const row=map.water.find(r=>r.id===w.id);
    const spec=comp.water.find(r=>r.id===w.id);
    const seedXY=spec.seed??w.seed;
    const next={...(row??{}),id:w.id,level:w.level,seed:{x:seedXY[0],y:seedXY[1]},flow:spec.flow??w.flow};
    const {width,cellMeters:m,origin:[ox,oy]}=map.grid,cell=[Math.floor((seedXY[0]-ox)/m),Math.floor((seedXY[1]-oy)/m)];
    next.cells=[cell];delete next.halves;
    if(row)map.water[map.water.indexOf(row)]=next;else map.water.push(next);
  }
  map.water=map.water.filter(r=>!dropWater.includes(r.id));
  if(map.water.length)map=applyCteHydrology(map);
  return map;
}

export function paintComposedRock(map,comp,result,keepAt){
  const {materials}=map.terrain,{width,cellMeters:m,origin:[ox,oy]}=map.grid,W=width+1;
  let rockCells=0;
  for(let i=0;i<materials.length;i++){
    const c=i%width,r=Math.floor(i/width),k=r*W+c;
    const x=ox+(c+.5)*m,y=oy+(r+.5)*m;
    if(keepAt(x,y))continue;
    const rock=(result.rock[k]+result.rock[k+1]+result.rock[k+W]+result.rock[k+W+1])/4;
    const lock=Math.max(result.lock[k],result.lock[k+1],result.lock[k+W],result.lock[k+W+1]);
    if(rock>(comp.rockThreshold??.42)&&lock<.3&&map.terrain.materials[i]!=='path'){paintTerrainCell(map.terrain,i,'rock');rockCells++;}
  }
  return rockCells;
}
