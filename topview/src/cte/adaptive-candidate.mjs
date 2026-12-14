// A1 in-memory adapters. No cache/revision or published packet is written.
import {cteFoundationMask,cteTerrainTopology,cteVolumeRegions} from './map.mjs';
import {adaptivePolicy as P,adaptiveMesh} from './adaptive-mesh.mjs';
import {featureChains,reconstructChain} from './adaptive-features.mjs';
import {MAX_WALK_SLOPE} from './movement.mjs';

const key=p=>p[0]+','+p[1];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const xyz=(points,i)=>[points.slice(i,i+3),points.slice(i+3,i+6),points.slice(i+6,i+9)];
const kinds=new Set(['ground','water','cliff']);
const cellOf=id=>Number(id.match(/\/cell\/(\d+)\//)?.[1]);

// Only the actual clipped upper edges of cliff outlets are eligible here.
// Check fan degree, foundations, changes of paint, voids and partial ends.
function outletProposals(source,packet,catalog){
  const topology=cteTerrainTopology(source),{grid,cell,vertex,groups}=topology;
  // The aperture is a 3D cut. Pin every intersecting wall, including its
  // endpoints, instead of treating an entire XY cell above it as a footing.
  const box=source.campaign?.grotto?.bounds;
  const foundations=box?{...source,campaign:{...source.campaign,grotto:null}}:source;
  const {cellMeters:m}=grid,locked=cteFoundationMask(foundations,topology,catalog);
  const gridXY=p=>p.slice(0,2).map((x,i)=>Math.round((x-grid.origin[i])/m));
  const degree=new Map(),protectedEnds=new Set(),edges=new Set();
  const edge=(a,b)=>[key(a),key(b)].sort().join('|');
  for(const row of source.entities){
    const e=row.attachment?.edge;
    if(!e)continue;
    const cliff=topology.edges.get('cliff:'+e.axis+':'+e.x+':'+e.y);
    for(const p of cliff?.ends??[])protectedEnds.add(key(topology.xy(...p)));
  }
  for(const {ends,heights} of packet.cte.cliffs){
    edges.add(edge(...ends));
    for(const p of ends)degree.set(key(p),(degree.get(key(p))??0)+1);
    const cut=box&&[0,1].every(i=>Math.max(...ends.map(p=>p[i]))>=box[i]&&Math.min(...ends.map(p=>p[i]))<=box[i+3]);
    if(cut||(heights[0][0]-heights[1][0])*(heights[0][1]-heights[1][1])<=0)
      ends.forEach(p=>protectedEnds.add(key(p)));
  }
  function fixed(p,i,points){
    const [x,y]=gridXY(p);
    if(distance(p,topology.xy(x,y))>1e-7||degree.get(key(p))!==2||protectedEnds.has(key(p))||
      !edges.has(edge(points[i-1],p))||!edges.has(edge(p,points[i+1])))return true;
    const around=[cell(x-1,y-1),cell(x,y-1),cell(x,y),cell(x-1,y)];
    const fans=groups.get(vertex(x,y));
    if(!fans||new Set(fans.values()).size!==2||around.some(c=>c<0||locked[c]))return true;
    const paint=c=>[source.terrain.materials[c],source.terrain.visualMaterials?.[c]].join('/');
    return new Set(around.map(paint)).size!==1;
  }
  const proposals=new Map(),outlets=[];
  for(const outlet of packet.hydrology?.outlets??[]){
    if(!packet.falls.some(f=>f.auto&&f.id===outlet.id))continue;
    const {chains,ambiguousLength}=featureChains(outlet.segments);
    for(const chain of chains){
      const {fit,diagnostics}=reconstructChain(chain,m);
      for(const [i,p] of chain.entries())if(distance(fit[i],p)>1e-8&&!fixed(p,i,chain)){
        const k=key(p);
        if(proposals.has(k))proposals.get(k).factor=0;
        else proposals.set(k,{p,delta:[fit[i][0]-p[0],fit[i][1]-p[1]],factor:1});
      }
      outlets.push({id:outlet.id,from:outlet.from,level:outlet.upperZ,chain,diagnostics,ambiguousLength});
    }
  }
  return {outlets,proposals};
}

// A continuous piecewise-affine map on the source half triangles, applied
// to ALL layers at once, including clipped intermediate vertices. Keep Z,
// wet depth and the split fans distinct. No motion on the exterior ring.
function displacement(grid,proposals){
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

export function outletCandidate(source,packet,catalog={}){
  const {outlets,proposals}=outletProposals(source,packet,catalog);
  const {weights,move}=displacement(source.grid,proposals);
  const nearby=[],m=source.grid.cellMeters;
  const candidates=[...proposals.values()];
  for(const s of packet.collision.surfaces){
    if(!kinds.has(s.kind))continue;
    for(let i=0;i<s.points.length;i+=9){
      const points=xyz(s.points,i);
      if(!points.some(p=>candidates.some(({p:q})=>Math.abs(p[0]-q[0])<=m&&Math.abs(p[1]-q[1])<=m)))continue;
      const affected=new Set(points.flatMap(p=>weights(p).map(([row])=>row)));
      nearby.push({points,affected,s,i});
    }
  }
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
  const patches=nearby.map(({points,s,i})=>({
    id:s.triangleIds[i/9],surface:s.id,kind:s.kind,material:s.material,points,after:points.map(move)
  }));
  for(const o of outlets)o.after=o.chain.map(move);
  return {outlets,patches,move,moves:[...proposals.values()]};
}

// Keep actual embedded roots and intersections with other solids fixed.
// Bins cover every touched cell, not just the source face's centre.
function contacts(packet,selected){
  const bins=new Map(),margin=P.height+P.body;
  function visit(points,i,fn){
    const axis=k=>[points[i+k],points[i+k+3],points[i+k+6]];
    const [x,y,z]=[0,1,2].map(axis);
    const lo=a=>Math.floor(Math.min(...a)-margin),hi=a=>Math.floor(Math.max(...a)+margin);
    const left=lo(x),right=hi(x),top=lo(y),bottom=hi(y);
    const min=Math.min(...z)-margin,max=Math.max(...z)+margin;
    for(let j=top;j<=bottom;j++)for(let k=left;k<=right;k++)if(fn(k+','+j,min,max))return true;
    return false;
  }
  for(const s of packet.collision.surfaces)if(!selected.has(s)){
    for(let i=0;i<s.points.length;i+=9)visit(s.points,i,(k,a,b)=>{
      if(!bins.has(k))bins.set(k,[]);
      bins.get(k).push([a,b]);
    });
  }
  return (points,i)=>visit(points,i,(k,a,b)=>bins.get(k)?.some(([low,high])=>low<=b&&high>=a));
}

// Region input is an entire ground or physical solid selected from a strict
// packet. No manual rectangle, map name, tuning or change to the build path.
export function terrainCandidate(source,packet,catalog,bodyId){
  const selected=new Set(packet.collision.surfaces.filter(s=>bodyId?
    s.kind==='terrainBody'&&s.id===bodyId:s.kind==='ground'));
  if(!selected.size)throw Error('No such physical CTE surface');
  const touches=contacts(packet,selected);
  const locked=cteFoundationMask(source,cteTerrainTopology(source),catalog);
  const volume=cteVolumeRegions(source).some(v=>v.id===bodyId);
  const input=[],groups=new Map();
  for(const s of selected)for(let i=0;i<s.points.length;i+=9){
    const id=s.triangleIds[i/9],cell=cellOf(id),visual=source.terrain.visualMaterials?.[cell];
    const tag=JSON.stringify([s.id,s.surfaceId,s.landable,s.material,visual]);
    groups.set(tag,s);
    const points=xyz(s.points,i);
    const fixed=touches(s.points,i)||(!bodyId&&(!Number.isInteger(cell)||locked[cell]));
    input.push({id,tag,points,fixed});
  }
  const {faces,stats}=adaptiveMesh(input,{body:!!bodyId});
  const bySurface=new Map();
  for(const [i,{points,tag}] of faces.entries()){
    const s=groups.get(tag);
    if(!bySurface.has(s))bySurface.set(s,{...s,points:[],triangleIds:[]});
    const out=bySurface.get(s);
    out.triangleIds.push(s.id+'/adaptive/'+i);
    for(const p of points)out.points.push(...p);
  }
  return {input,faces,stats:{...stats,fixed:input.filter(f=>f.fixed).length,volume},
    collision:{...packet.collision,surfaces:packet.collision.surfaces.map(s=>bySurface.get(s)??s)}};
}
