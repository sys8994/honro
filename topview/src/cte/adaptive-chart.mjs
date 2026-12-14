import {adaptivePolicy as P} from './adaptive-mesh.mjs';
import {featureChains,reconstructChain} from './adaptive-features.mjs';
import {MAX_WALK_SLOPE} from './movement.mjs';

const key=p=>p[0]+','+p[1];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// Use explicit continuous guides or actual clipped cliff outlet edges.
// Check fan degree, foundations, changes of paint, voids and partial ends.
export function outletProposals(source,packet,catalog,topology,cteFoundationMask){
  const {grid,cell,vertex,groups}=topology;
  // An authored opening is a continuous constraint. Fit the digital wall
  // against its front *before* cutting. Never displace the interior itself.
  const box=source.campaign?.grotto?.bounds;
  const foundations=box?{...source,campaign:{...source.campaign,grotto:null}}:source;
  const {cellMeters:m}=grid,locked=cteFoundationMask(foundations,topology,catalog);
  const gridXY=p=>p.slice(0,2).map((x,i)=>Math.round((x-grid.origin[i])/m));
  const aperture=new Set(),degree=new Map(),protectedEnds=new Set(),edges=new Set();
  const edge=(a,b)=>[key(a),key(b)].sort().join('|');
  for(const row of source.entities){
    const e=row.attachment?.edge;
    if(!e||row.attachment.chart)continue;
    const cliff=topology.edges.get('cliff:'+e.axis+':'+e.x+':'+e.y);
    for(const p of cliff?.ends??[])protectedEnds.add(key(topology.xy(...p)));
  }
  for(const {ends,heights} of packet.cte.cliffs){
    edges.add(edge(...ends));
    for(const p of ends)degree.set(key(p),(degree.get(key(p))??0)+1);
    const cut=box&&[0,1].every(i=>Math.max(...ends.map(p=>p[i]))>=box[i]&&Math.min(...ends.map(p=>p[i]))<=box[i+3]);
    if(cut)ends.forEach(p=>aperture.add(key(p)));
    if((heights[0][0]-heights[1][0])*(heights[0][1]-heights[1][1])<=0)
      ends.forEach(p=>protectedEnds.add(key(p)));
  }
  function fixed(p,i,points){
    const [x,y]=gridXY(p);
    if(degree.get(key(p))!==2||protectedEnds.has(key(p)))return 'junction or attachment';
    if(distance(p,topology.xy(x,y))>1e-7||!edges.has(edge(points[i-1],p))||
      !edges.has(edge(p,points[i+1])))return 'partial or non-cliff';
    const around=[cell(x-1,y-1),cell(x,y-1),cell(x,y),cell(x-1,y)];
    const fans=groups.get(vertex(x,y));
    if(!fans||new Set(fans.values()).size!==2||around.some(c=>c<0||locked[c]))return 'fan, void or foundation';
    const paint=c=>[source.terrain.materials[c],source.terrain.visualMaterials?.[c]].join('/');
    if(new Set(around.map(paint)).size!==1)return 'material';
  }
  const proposals=new Map(),outlets=[];
  for(const outlet of packet.hydrology?.outlets??[]){
    if(!packet.falls.some(f=>f.auto&&f.id===outlet.id))continue;
    const {chains,ambiguousLength}=featureChains(outlet.segments);
    for(const chain of chains){
      const {fit,diagnostics}=reconstructChain(chain,m);
      const pins=[];
      for(const [i,p] of chain.entries())if(distance(fit[i],p)>1e-8){
        const reason=fixed(p,i,chain);
        if(reason){pins.push({i,reason});continue;}
        const k=key(p);
        if(aperture.has(k)){
          const {mouth:[x0,x1],fallId}=source.campaign.grotto;
          if(outlet.id!==fallId)continue;
          const dx=x1-x0,dy=box[4]-box[1];
          const t=((p[0]-x0)*dx+(p[1]-box[1])*dy)/(dx*dx+dy*dy);
          fit[i]=[x0+dx*t,box[1]+dy*t,p[2]];
          if(distance(p,fit[i])>P.legacyCells*m)continue;
        }
        if(proposals.has(k))proposals.get(k).factor=0;
        else proposals.set(k,{p,delta:[fit[i][0]-p[0],fit[i][1]-p[1]],factor:1});
      }
      outlets.push({id:outlet.id,from:outlet.from,level:outlet.upperZ,chain,pins,diagnostics,ambiguousLength});
    }
  }
  // New drawing and MapPlan edges carry their original local world-space
  // guide. Use it only at unambiguous interior joins, ahead of a digital fit.
  const guided=new Map();
  for(const {ends,guide} of topology.edges.values())if(guide){
    for(const [j,end] of ends.entries()){
      const p=topology.xy(...end),k=key(p);
      if(!guided.has(k))guided.set(k,[]);
      guided.get(k).push({p,other:topology.xy(...ends[1-j]),guide});
    }
  }
  for(const [k,rows] of guided){
    if(rows.length!==2||aperture.has(k))continue;
    const [{p,other:a,guide:[u,v]},{other:b,guide:[c,d]}]=rows;
    if(fixed(p,1,[a,p,b]))continue;
    const dx=v[0]-u[0],dy=v[1]-u[1],l2=dx*dx+dy*dy;
    if(!l2||distance(u,c)>1e-6||distance(v,d)>1e-6)continue;
    const t=((p[0]-u[0])*dx+(p[1]-u[1])*dy)/l2;
    const delta=[u[0]+t*dx-p[0],u[1]+t*dy-p[1]];
    if(t<=0||t>=1||Math.hypot(...delta)>P.legacyCells*m)continue;
    proposals.set(k,{p,delta,factor:1});
  }
  return {outlets,proposals};
}

// A continuous piecewise-affine map on the source half triangles, applied
// to ALL layers at once, including clipped intermediate vertices. Keep Z,
// wet depth and the split fans distinct. No motion on the exterior ring.
export function displacement(grid,proposals){
  const {origin:[ox,oy],cellMeters:m}=grid;
  const offsets=new Map();
  for(const row of proposals.values()){
    const [x,y]=row.p;
    offsets.set(Math.round((x-ox)/m)+','+Math.round((y-oy)/m),row);
  }
  const at=(x,y)=>offsets.get(x+','+y);
  function weights([x,y]){
    const u=(x-ox)/m,v=(y-oy)/m,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    return [[at(i,j),1-Math.max(a,b)],[at(i+1,j+1),Math.min(a,b)],
      [a>=b?at(i+1,j):at(i,j+1),Math.abs(a-b)]].filter(([s,t])=>s&&t>1e-10);
  }
  function move(p){
    const terms=weights(p);
    if(!terms.length)return p;
    const q=p.slice();
    for(const [s,t] of terms)for(let k=0;k<2;k++)q[k]+=s.delta[k]*s.factor*t;
    return q;
  }
  return {weights,move};
}

function slope([a,b,c]){
  const [u,v,w]=b.map((x,i)=>x-a[i]),[x,y,z]=c.map((t,i)=>t-a[i]);
  const area=u*y-v*x,nz=area/Math.hypot(v*z-w*y,w*x-u*z,area);
  return {area,kind:nz>=Math.cos(MAX_WALK_SLOPE)?2:nz>.35?1:0};
}

export function constrainMoves(nearby,move){
  // Dampen only implicated moves. A slope threshold, inversion or pinched
  // triangle always wins over a line fit. A finite last pass restores pins.
  for(let pass=0;pass<=8;pass++){
    const bad=new Set();
    for(const {points,s,affected} of nearby){
      if(!affected.size||s.kind==='cliff'||s.kind==='water'&&!s.material)continue;
      const a=slope(points),b=slope(points.map(move));
      if(b.area/a.area<.25||s.kind==='ground'&&a.kind!==b.kind)
        affected.forEach(r=>bad.add(r));
    }
    if(!bad.size)break;
    if(pass===8)throw Error('Unsafe cliff reconstruction');
    for(const row of bad)row.factor=pass<4?row.factor/2:0;
  }
}

// Wet halves are charts with stable adjacency, not fixed Cartesian cells.
// Re-evaluate the graph on the final triangles before emitting any water.
export function restoreChart(source,geometry,ground,resolved,catalog,mask,cliffs){
  const {proposals}=outletProposals(source,{cte:{cliffs},hydrology:resolved,falls:resolved?.falls??[]},
    catalog,geometry,mask);
  if(!proposals.size)return;
  const {move,weights}=displacement(source.grid,proposals);
  const {origin:[ox,oy],cellMeters:m}=source.grid;
  const nearby=[],cells=new Set();
  for(const {p:[x,y]} of proposals.values()){
    for(const u of [-1,0])for(const v of [-1,0]){
      const i=geometry.cell(Math.round((x-ox)/m)+u,Math.round((y-oy)/m)+v);
      if(i>=0)cells.add(i);
    }
  }
  const mounted=new Set(source.entities.map(e=>Number(e.terrainMount?.triangleId?.match(/\/cell\/(\d+)\//)?.[1])));
  for(const i of cells)for(const points of ground[i].flat()){
    const affected=new Set(points.flatMap(p=>weights(p).map(([r])=>r)));
    if(mounted.has(i))for(const row of affected)row.factor=0;
    nearby.push({s:{kind:'ground'},points,affected});
  }
  constrainMoves(nearby,move);
  const chart=geometry.cells.slice();
  for(const i of cells){
    chart[i]=chart[i].map(face=>face.map(move));
    ground[i]=ground[i].map(half=>half.map(face=>{
      const next=face.map(move);
      if(face.crease)next.crease=face.crease;
      return next;
    }));
  }
  return {...geometry,cells:chart,corner:(...args)=>move(geometry.corner(...args)),moved:cells,
    displacement:[...proposals.values()].filter(r=>r.factor&&Math.hypot(...r.delta)>1e-9).map(({p})=>[p.slice(0,2),move(p).slice(0,2)])};
}
