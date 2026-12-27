import {adaptiveMesh,adaptivePolicy as policy} from './adaptive-mesh.mjs';
import {conformCut} from './adaptive-features.mjs';

// Lock only overlapping XYZ envelopes, not everything in a shared metre
// bucket. Both sides are marked in one pass, including embedded roots.
function contacts(bodies,ground,walls){
  const bins=new Map(),margin=policy.height+policy.body;
  function visit(row,insert){
    const [a,b,c]=row.points;
    const x=Math.min(a[0],b[0],c[0]),u=Math.max(a[0],b[0],c[0]);
    const y=Math.min(a[1],b[1],c[1]),v=Math.max(a[1],b[1],c[1]);
    const z=Math.min(a[2],b[2],c[2]),w=Math.max(a[2],b[2],c[2]);
    const box=insert?{row,x,y,z,u,v,w}:null;
    for(let i=Math.floor(x-margin);i<=u+margin;i++)for(let j=Math.floor(y-margin);j<=v+margin;j++){
      const key=Math.abs(i)<16384&&Math.abs(j)<16384?i*32768+j:i+','+j;
      let bin=bins.get(key);
      // A body's rows arrive together. The tail cannot contact itself.
      if(bin&&insert&&bin.owner!==row.id){bin.owner=row.id;bin.prior=bin.length;}
      const end=bin?(insert?bin.prior:bin.length):0;
      for(let k=0;k<end;k++){
        const other=bin[k];
        if(other.row.id===row.id||other.x>u+margin||other.u<x-margin||
          other.y>v+margin||other.v<y-margin||other.z>w+margin||other.w<z-margin)continue;
        row.fixed=other.row.fixed=true;
      }
      if(insert){
        if(!bin){bin=[];bin.owner=row.id;bin.prior=0;bins.set(key,bin);}
        bin.push(box);
      }
    }
  }
  for(const rows of bodies.values())for(const row of rows)visit(row,true);
  if(!bins.size)return;
  for(const row of ground)visit(row,false);
  for(const row of walls)visit(row,false);
}

// Exact post-cut inputs without formatting nine decimals per triangle.
// Snapshots also cover edits that mutate authoring arrays in place.
function snapshot(rows){
  const xyz=new Float64Array(rows.length*9),tags=[],locks=[];
  let n=0;
  for(const row of rows){
    tags.push(row.tag);locks.push(row.fixed);
    for(const p of row.points){xyz[n++]=p[0];xyz[n++]=p[1];xyz[n++]=p[2];}
  }
  return {xyz,tags,locks};
}
function matches(rows,{xyz,tags,locks}){
  if(rows.length!==tags.length)return false;
  let n=0;
  for(let i=0;i<rows.length;i++){
    const row=rows[i];
    if(row.tag!==tags[i]||row.fixed!==locks[i])return false;
    for(const p of row.points)if(p[0]!==xyz[n++]||p[1]!==xyz[n++]||p[2]!==xyz[n++])return false;
  }
  return true;
}

// Collect the evaluator's actual, already cut faces. Emit once through the
// same builder as all other surfaces, before structure/placement queries.
export function terrainBatch(source,geometry,locked,stats,cache){
  // One generation per editor. Match the evaluated inputs *after* chart,
  // foundations and cross-body contact locks, including neighbouring edits.
  const previous=cache?.regions;
  if(cache)cache.regions=new Map();
  const ground=[],walls=[],bodies=new Map(),mounts=new Set(source.entities.map(e=>e.terrainMount?.triangleId).filter(Boolean));
  const {width}=geometry.grid;
  const banks=new Set([...geometry.edges.values()].flatMap(e=>e.cells));
  const add=(kind,id,surfaceId,landable,points,material,triangleId,apron)=>{
    const row={kind,id,surfaceId,landable,points,material,triangleId,apron,fixed:mounts.has(triangleId)};
    if(kind==='cliff')walls.push(row);
    else if(kind==='ground'){
      const cell=Number(triangleId.match(/\/cell\/(\d+)\//)[1]);
      row.cell=cell;
      row.fixed||=banks.has(cell)||locked[cell]||geometry.moved?.has(cell)||!!points.crease?.some(Boolean);
      row.tag=material+'/'+(source.terrain.visualMaterials?.[cell]??'');
      ground.push(row);
    }else{
      if(!bodies.has(id))bodies.set(id,[]);
      row.tag=Number(landable)+2*Number(!!apron);
      bodies.get(id).push(row);
    }
  };
  function simplify(rows,region,body,emit){
    if(!rows.length)return;
    const start=performance.now(),key=JSON.stringify([rows[0].id,region]);
    let result=previous?.get(key);
    const reused=!!result&&matches(rows,result.signature);
    if(!reused){
      const input=rows.map(({points,tag,fixed},id)=>({points,tag,fixed,id}));
      const mesh=adaptiveMesh(input,{body,scenic:region==='scenic'});
      const faces=mesh.faces.map(({points,sources})=>{
        const index=sources[0];
        return sources.length===1&&points.every((p,i)=>p===rows[index].points[i])?index:{index,points};
      });
      result={signature:cache&&snapshot(rows),faces,stats:mesh.stats};
    }
    cache?.regions.set(key,result);
    stats?.push({...result.stats,region,kind:rows[0].kind,volume:body&&rows[0].surfaceId===source.terrain.surfaceId,reused,fixed:rows.filter(r=>r.fixed).length,ms:performance.now()-start});
    let serial=0;
    for(const face of result.faces){
      if(typeof face==='number')emit(rows[face]);
      else {
        const row=rows[face.index];
        emit({...row,points:face.points,triangleId:row.id+'/a/'+region+'.'+serial++});
      }
    }
  }
  function finish(write){
    // Replacement fans used to sit at the tail of each mesh, far from
    // the neighbours traversed by the same support/sweep. Emit nearby
    // faces together. This also keeps runs in the packet compressible.
    const output=[];
    const emit=row=>{
      const [a,b,c]=row.points;
      row.tile=Math.floor((a[1]+b[1]+c[1])/6)*65536+Math.floor((a[0]+b[0]+c[0])/6);
      output.push(row);
    };
    function flush(){
      output.sort((a,b)=>a.tile-b.tile);
      for(const row of output)write(row);
      output.length=0;
    }
    contacts(bodies,ground,walls);
    const chunks=new Map(),local=[],bounds=source.campaign?.grotto?.bounds;
    for(const row of ground){
      // An omitted fixed triangle opens its neighbours' vertex links.
      // The boundary cannot collapse or split unilaterally.
      if(row.fixed){
        if(banks.has(row.cell)||bounds&&[0,1].every(i=>row.points.some(p=>p[i]>=bounds[i]-1e-8)&&row.points.some(p=>p[i]<=bounds[i+3]+1e-8)))local.push(row);
        else emit(row);
        continue;
      }
      const i=row.cell,chunk=Math.floor(i%width/24)+'-'+Math.floor(i/width/24);
      if(!chunks.has(chunk))chunks.set(chunk,[]);
      chunks.get(chunk).push(row);
    }
    stats?.push({kind:'ground',region:'protected',before:ground.length-[...chunks.values()].reduce((n,g)=>n+g.length,0)});
    for(const [region,rows] of chunks)simplify(rows,region,false,emit);
    const seen=new Map();
    for(const row of conformCut([...walls,...local])){
      const id=row.triangleId;
      if(id){
        const n=seen.get(id)??0;
        seen.set(id,n+1);
        if(n)row.triangleId=id.replace('/cell/',`/join/${n}/cell/`);
      }
      if(row.kind==='cliff')write(row);
      else emit(row);
    }
    flush();
    // A skin was built with exactly the faces it needs.
    const built=new Set(source.terrainBodies?.filter(b=>b.base?.shape==='skin').map(b=>b.id));
    for(const [id,rows] of bodies){
      if(built.has(id))rows.forEach(emit);else simplify(rows,'body',true,emit);
      flush();
    }
  }
  function scenic(id,faces,emit){
    simplify(faces.map(points=>({id,kind:'scenic',points})),'scenic',true,({points})=>emit(id,points));
  }
  return {add,finish,scenic};
}
