// A1 in-memory adapters. No cache/revision or published packet is written.
import {ritualGrotto} from './ritual-grotto.mjs';
import {recordFall,trimAutoFall} from './hydrology.mjs';
import {addCliffs,protectedGround,resolveCteHydrology,cteFoundationMask,cteTerrainTopology,cteVolumeRegions} from './map.mjs';
import {adaptivePolicy as P,adaptiveMesh} from './adaptive-mesh.mjs';
import {conformCut} from './adaptive-features.mjs';
import {outletProposals,displacement,constrainMoves} from './adaptive-chart.mjs';

const key=p=>p[0]+','+p[1];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const xyz=(points,i)=>[points.slice(i,i+3),points.slice(i+3,i+6),points.slice(i+6,i+9)];
const kinds=new Set(['ground','water','cliff']);
const cellOf=id=>Number(id.match(/\/cell\/(\d+)\//)?.[1]);

export function outletCandidate(source,packet,catalog={}){
  const {outlets,proposals}=outletProposals(source,packet,catalog,cteTerrainTopology(source),cteFoundationMask);
  const {weights,move}=displacement(source.grid,proposals);
  const nearby=[],m=source.grid.cellMeters;
  const candidates=[...proposals.values()];
  const mounts=new Set(source.entities.map(row=>row.terrainMount?.triangleId).filter(Boolean));
  for(const s of packet.collision.surfaces){
    if(!kinds.has(s.kind))continue;
    for(let i=0;i<s.points.length;i+=9){
      const points=xyz(s.points,i);
      if(!points.some(p=>candidates.some(({p:q})=>Math.abs(p[0]-q[0])<=m&&Math.abs(p[1]-q[1])<=m)))continue;
      const affected=new Set(points.flatMap(p=>weights(p).map(([row])=>row)));
      if(mounts.has(s.triangleIds[i/9]))for(const row of affected)row.factor=0;
      nearby.push({points,affected,s,i});
    }
  }
  constrainMoves(nearby,move);
  const patches=nearby.filter(({s})=>s.kind==='ground'||s.kind==='water'&&s.material).map(({points,s,i})=>({
    id:s.triangleIds[i/9],surface:s.id,kind:s.kind,material:s.material,points,after:points.map(move)
  }));
  for(const o of outlets){
    o.after=o.chain.map(move);
    o.retainedLength=0;
    for(let i=1;i<o.chain.length;i++)if(o.after[i]===o.chain[i]&&o.after[i-1]===o.chain[i-1])
      o.retainedLength+=distance(o.chain[i-1],o.chain[i]);
  }
  const geometry=rebuildDrops(source,packet,move,patches);
  return {outlets,patches,...geometry,move,moves:candidates};
}

// Reuse the compiler's split-fan wall winding, impact/UV emitter and Boolean
// cutter. Transforming already clipped triangles would move the aperture.
function rebuildDrops(source,packet,move,patches){
  const opening=source.campaign?.grotto&&ritualGrotto(source.campaign.grotto);
  const walls=[],falls=[];
  const wall=(id,points)=>walls.push({id,points});
  addCliffs(cteTerrainTopology(source),{triangle(kind,id,surfaceId,landable,face){
    const moved=face.map(move);
    for(const tri of opening?opening.cut(moved).outside:[moved])wall(id,tri);
  }});
  const overrides=packet.falls.flatMap(f=>f.segments??[]);
  for(const raw of resolveCteHydrology(source).falls){
    const {spans}=trimAutoFall(raw,overrides);
    if(!spans.length)continue;
    const fall={id:raw.id,auto:true,curtain:[],uv:[],impacts:[],spans:[]};
    let shift=0;
    for(const s of spans){
      const top=s.top.map(move),bottom=s.bottom.map(move),width=distance(...top);
      const flow=[(top[1][1]-top[0][1])/width,(top[0][0]-top[1][0])/width];
      if(flow[0]*s.flow[0]+flow[1]*s.flow[1]<0)flow.forEach((v,i)=>flow[i]=-v);
      recordFall(fall,top,bottom,s.across+shift,flow,s.impact);
      shift+=width-distance(...s.top);
    }
    const {id,auto,curtain,uv,impacts}=fall;
    const visual={id,auto,curtain,uv,impacts};
    if(opening?.fallId===raw.id)falls.push(...opening.waterfall(visual));
    else falls.push(visual);
  }
  // Include both sides of the aperture and all clipped lips in the
  // conforming pass. Keep the Boolean's own floor, roof and target fixed.
  opening?.walls({quad(kind,id,surfaceId,landable,[a,b,c,d]){
    wall(id,[a,b,c]);wall(id,[a,c,d]);
  }});
  const faces=patches.map(({after,kind,material,surface,id})=>({points:after,kind,material,surface,id}));
  const curtains=[];
  for(const f of falls){
    for(let i=0;i<f.curtain.length;i+=9){
      const points=[0,3,6].map(j=>{
        const k=i+j,u=k/3*2;
        return [f.curtain[k],f.curtain[k+2],f.curtain[k+1],f.uv[u],f.uv[u+1]];
      });
      curtains.push({f,points});
    }
    f.curtain=[];f.uv=[];
  }
  const ground=faces.filter(f=>f.kind==='ground'),water=faces.filter(f=>f.kind==='water');
  const box=source.campaign?.grotto?.bounds;
  const solid=box?conformCut([...walls,...ground],[box[0],box[1],box[3],box[4]]):[...walls,...ground];
  const liquid=water.length?conformCut([...curtains,...water],patchBounds(water)):curtains;
  for(const {f,points} of liquid)if(f)for(const [x,y,z,u,v] of points){
    f.curtain.push(x,z,y);f.uv.push(u,v);
  }
  return {walls:solid.filter(r=>!r.kind),falls,
    faces:[...solid.filter(r=>r.kind),...liquid.filter(r=>!r.f)]};
}

function patchBounds(rows){
  const result=[Infinity,Infinity,-Infinity,-Infinity];
  for(const {points} of rows)for(const p of points)for(let i=0;i<2;i++){
    result[i]=Math.min(result[i],p[i]);
    result[i+2]=Math.max(result[i+2],p[i]);
  }
  return result;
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
  const locked=bodyId?null:protectedGround(source,cteTerrainTopology(source),
    packet.hydrology?resolveCteHydrology(source):null,catalog);
  const mounts=new Set(source.entities.map(row=>row.terrainMount?.triangleId).filter(Boolean));
  const volume=cteVolumeRegions(source).some(v=>v.id===bodyId);
  const input=[],groups=new Map();
  for(const s of selected)for(let i=0;i<s.points.length;i+=9){
    const id=s.triangleIds[i/9],cell=cellOf(id),visual=source.terrain.visualMaterials?.[cell];
    const tag=JSON.stringify([s.id,s.surfaceId,s.landable,s.material,visual]);
    groups.set(tag,s);
    const points=xyz(s.points,i);
    const crease=!bodyId&&s.material==='rock'?packet.surfaceEffects?.rockCreases:null;
    const fixed=mounts.has(id)||touches(s.points,i)||(!bodyId&&(!Number.isInteger(cell)||locked[cell]||
      !!crease?.slice(i/3,i/3+3).some(Boolean)));
    input.push({id,tag,points,fixed});
  }
  const {faces,stats}=adaptiveMesh(input,{body:!!bodyId});
  const bySurface=new Map();
  for(const [i,{points,tag,sources}] of faces.entries()){
    const s=groups.get(tag);
    if(!bySurface.has(s))bySurface.set(s,{...s,points:[],triangleIds:[]});
    const out=bySurface.get(s);
    out.triangleIds.push(sources.length===1&&mounts.has(sources[0])?sources[0]:s.id+'/adaptive/'+i);
    for(const p of points)out.points.push(...p);
  }
  return {input,faces,stats:{...stats,fixed:input.filter(f=>f.fixed).length,volume},
    collision:{...packet.collision,surfaces:packet.collision.surfaces.map(s=>bySurface.get(s)??s)}};
}
