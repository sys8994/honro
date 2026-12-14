// Run from the repository root: node --expose-gc topview/tests/cte-a-bench.mjs
// Actual HMAPs and shipping packets are read-only. No campaign build or export.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {THREE} from '../characters/world-api.mjs';
import {meshTerrainBody} from '../src/cte/terrain-sculpt.mjs';
import {buildCtePacket,cteBounds,cteVolumeRegions,outsideCteBounds} from '../src/cte/map.mjs';
import {adaptiveMesh,adaptivePolicy as P} from '../src/cte/adaptive-mesh.mjs';
import {outletCandidate,terrainCandidate} from '../src/cte/adaptive-candidate.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {auditMesh,hash,timed} from './fixtures/cte-a-metrics.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const catalog=JSON.parse(read('editable/terrain/doodads.json'));
const terrain=f=>['terrainBody','ground'].includes(f.kind);
const vec=p=>new THREE.Vector3(...p);
const tri=points=>new THREE.Triangle(...points.map(vec));
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function triangles(arr,xzy=false){
  const out=[];
  for(let i=0;i<arr.length;i+=9)out.push(tri([0,3,6].map(j=>{
    const [x,y,z]=arr.slice(i+j,i+j+3);
    return xzy?[x,z,y]:[x,y,z];
  })));
  return out;
}
const max=(values)=>values.reduce((a,b)=>Math.max(a,b),0);

function lip(points){
  let rightAngles=0,turn=0,span=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],c=points[i+1];
    span+=length(a,b);
    if(!c)continue;
    const u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]];
    const angle=Math.abs(Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]))*180/Math.PI;
    if(angle>89.999)rightAngles++;
    turn+=angle;
  }
  return {rightAngles,turn,span};
}

// Sample both edges of the wet crest against physical surfaces, including
// fractional span ends. The high bed and free surface have DIFFERENT z.
function seam(chain,level,ground,walls,water,fall){
  const gap=[0,0,0,0],q=new THREE.Vector3();
  const sets=[ground,walls,water,fall];
  for(let i=1;i<chain.length;i++)for(let j=0;j<=16;j++){
    const p=vec(chain[i-1]).lerp(vec(chain[i]),j/16);
    for(const [k,set] of sets.entries()){
      if(k===2)p.z=level;
      let best=Infinity;
      for(const t of set)best=Math.min(best,t.closestPointToPoint(p,q).distanceTo(p));
      gap[k]=Math.max(gap[k],best);
    }
  }
  return gap;
}

// A diagnostic camera, not an optimisation input. These are pixel centres
// on the two exposed roof and two floor triangles in the reference render.
function obstruction(packet,curtains){
  const camera=new THREE.PerspectiveCamera(39,940/640,.2,320);
  camera.position.set(69,21,49);camera.lookAt(60,12,35);camera.updateMatrixWorld(true);
  const room=packet.collision.surfaces.filter(s=>s.id==='ritual-grotto').flatMap(s=>triangles(s.points));
  const delays=[];
  for(const [x,y] of [[367,363],[431,354],[383,563],[435,555]]){
    const caster=new THREE.Raycaster();
    caster.setFromCamera(new THREE.Vector2(2*(x+.5)/940-1,1-2*(y+.5)/640),camera);
    const {ray}=caster;
    function nearest(list){
      let min=Infinity;
      for(const t of list){
        const [a,b,c]=[t.a,t.b,t.c].map(p=>vec([p.x,p.z,p.y]));
        const hit=ray.intersectTriangle(a,b,c,false,new THREE.Vector3());
        if(hit)min=Math.min(min,ray.origin.distanceTo(hit));
      }
      assert.ok(Number.isFinite(min));
      return min;
    }
    delays.push(nearest(curtains)-nearest(room));
  }
  return delays;
}

// A point strictly inside an unsplit edge is a T even if no pixel leaks.
// Restrict this audit to the affected XYZ neighbourhood, including the cut.
function junctions(tris){
  const vertices=new Map(),edges=new Map(),point=p=>p.toArray().map(x=>x.toFixed(8)).join(',');
  for(const {a,b,c} of tris)for(const [p,q] of [[a,b],[b,c],[c,a]]){
    const k=point(p),j=point(q),id=[k,j].sort().join('|');
    vertices.set(k,p);
    if(!edges.has(id))edges.set(id,new THREE.Line3(p,q));
  }
  let count=0;
  const tmp=new THREE.Vector3();
  for(const l of edges.values())for(const p of vertices.values()){
    if(p.distanceTo(l.start)<1e-7||p.distanceTo(l.end)<1e-7)continue;
    if(l.closestPointToPoint(p,true,tmp).distanceTo(p)<1e-8)count++;
  }
  return count;
}

function windowTest(packet,walls,falls){
  const {target:[x,y,z],bounds,mouth}=packet.campaign.grotto;
  const surfaces=[];
  function add(id,kind,landable,list){
    surfaces.push({id,kind,surfaceId:id,material:kind==='cliff'?'cliff':null,landable,
      points:list.flatMap(t=>[t.a,t.b,t.c].flatMap(p=>p.toArray()))});
  }
  for(const f of falls)add(f.id,'water',false,triangles(f.curtain,true));
  const room=walls.filter(f=>f.id==='ritual-grotto');
  add('ritual-grotto','cliff',false,room.map(f=>tri(f.points)));
  add('wall','cliff',false,walls.filter(f=>f.id!=='ritual-grotto').map(f=>tri(f.points)));
  const c=buildWorldCollision({...packet,collision:{version:1,surfaces}});
  const front={x:(mouth[0]+mouth[1])/2,y:(bounds[1]+bounds[4])/2,z};
  const a={x:2*front.x-x,y:2*front.y-y,z},b={x,y,z};
  assert.equal(c.sweep(a,b,0)?.id,'waterfall-window');
  assert.equal(c.sweep(a,b,0,f=>f.id!=='waterfall-window'),undefined);
  assert.equal(c.sweep(b,{x,y,z:bounds[2]-.5},0)?.id,'ritual-grotto');
}

function drops(source,packet,result){
  const {moves,patches,walls,falls,outlets,faces}=result;
  const old=packet.collision.surfaces.filter(s=>s.kind==='cliff').flatMap(s=>triangles(s.points));
  const current=walls.map(w=>tri(w.points));
  const sheets=list=>list.filter(f=>f.auto).flatMap(f=>triangles(f.curtain,true));
  const baseline=sheets(packet.falls),candidate=sheets(falls);
  assert.deepEqual(falls.map(f=>f.id),packet.falls.filter(f=>f.auto).map(f=>f.id));
  for(const t of [...current,...candidate])assert.ok(t.getArea()>5e-8,'degenerate wall or fall');
  for(const face of faces){
    const t=tri(face.points);
    assert.ok(t.getArea()>5e-8&&t.getNormal(new THREE.Vector3()).z>0,'patch fold');
  }
  const upper=outlets.filter(o=>o.chain.some((p,i)=>length(p,o.after[i])>1e-8));
  assert.ok(upper.length>=2);
  const rows=[];
  for(const {id,from,level,chain,after,diagnostics,pins,retainedLength} of upper){
    const before=lip(chain),now=lip(after);
    assert.ok(now.rightAngles<before.rightAngles&&now.turn<before.turn);
    assert.deepEqual(after[0],chain[0]);
    assert.deepEqual(after.at(-1),chain.at(-1));
    const select=(name,kind,owner)=>(name==='points'?patches:faces)
      .filter(r=>r.kind===kind&&(!owner||owner===r.surface)).map(r=>tri(r.points));
    const gaps=[seam(chain,level,select('points','ground'),old,select('points','water',from),baseline),
      seam(after,level,select('after','ground'),current,select('after','water',from),candidate)];
    assert.ok(max(gaps.flat())<1e-6,'crest seam '+JSON.stringify({id,gaps}));
    const moved=chain.map((p,i)=>length(p,after[i]));
    assert.ok(max(moved)<=P.legacyCells*source.grid.cellMeters);
    const sheet=falls.find(f=>f.id===id);
    assert.ok(sheet.uv.every(Number.isFinite)&&sheet.uv.length*3===sheet.curtain.length*2);
    assert.ok(Math.abs(max(sheet.uv.filter((_,i)=>i%2===0))-now.span)<1e-6);
    assert.equal(sheet.impacts.length,packet.falls.find(f=>f.id===id).impacts.length);
    rows.push({id,level,before,after:now,maxMove:max(moved),gaps,diagnostics,pins,retainedLength});
  }
  windowTest(packet,walls,falls);
  const near=list=>list.filter(t=>[t.a,t.b,t.c].some(p=>moves.some(({p:q})=>
    Math.abs(p.x-q[0])<=2*source.grid.cellMeters&&Math.abs(p.y-q[1])<=2*source.grid.cellMeters)));
  function joins(rows,wall,sheet){
    const subset=kind=>rows.filter(f=>f.kind===kind).map(f=>tri(f.points));
    return [junctions([...near(wall),...subset('ground')]),junctions([...near(sheet),...subset('water')])];
  }
  const tees=[joins(patches,old,baseline),joins(faces,current,candidate)];
  assert.deepEqual(tees[1],[0,0],'T junctions');
  const occlusion=[obstruction(packet,baseline),obstruction(packet,candidate)];
  assert.ok(occlusion[0].every(v=>v>0)&&occlusion[1].every(v=>v<0),'window obstruction '+occlusion);
  const count=list=>({triangles:list.length,vertices:new Set(list.flatMap(t=>[t.a,t.b,t.c].map(p=>p.toArray().join(',')))).size});
  const unchanged=outlets.filter(o=>!upper.includes(o)).map(({id,pins,retainedLength,diagnostics})=>
    ({id,pins,retainedLength,diagnostics}));
  return {rows,unchanged,occlusion,tees,moves:moves.length,local:[patches,faces].map(list=>count(list.map(r=>tri(r.points)))),
    walls:[count(old),count(current)],falls:[count(baseline),count(candidate)],
    hash:hash([P.version,walls,falls,faces])};
}

// Same samples as cte-x6-composite on the physical packet. The roof and
// free column must coexist. No scripted route or victory condition.
function openings(packet,collision){
  const c=buildWorldCollision({...packet,collision});
  const [bed,arch]=c.supportSpans(64,11,terrain);
  assert.equal(arch.surfaceId,'wind-window');
  assert.equal(c.sweep({...bed,z:bed.z+2},arch,.14)?.id,'wind-window');
  const overlap=c.supportSpans(72,11,terrain);
  assert.deepEqual(overlap.map(s=>s.surfaceId),['wind-window','blue-lip']);
  assert.equal(c.solidAt({x:72,y:11,z:overlap[0].z+1}),false);
  const floor=c.supportSpans(29,26,terrain).filter(f=>f.z<=14).at(-1);
  assert.equal(c.sweep({...floor,z:floor.z+1},{...floor,z:floor.z+9},.14)?.id,'breathing-stone');
  assert.equal(c.sweep({x:28,y:26,z:13.5},{x:28,y:26,z:27},.14),undefined);
  return [bed.z,arch.z,bed.clearance,floor.z,floor.clearance];
}

// Directional supports of the projected silhouettes in the principal views.
// The independent column and sweep probes cover openings inside the outline.
function outline(input,faces){
  let delta=0;
  for(let axis=0;axis<3;axis++)for(let k=0;k<16;k++){
    const a=k*Math.PI/8,x=Math.cos(a),y=Math.sin(a);
    function extent(mesh){
      let best=-Infinity;
      for(const f of mesh)for(const p of f.points)best=Math.max(best,x*p[axis]+y*p[(axis+1)%3]);
      return best;
    }
    delta=Math.max(delta,Math.abs(extent(input)-extent(faces)));
  }
  assert.ok(delta<=P.body);
  return delta;
}

function scenic(source,collision){
  const volume=b=>b.base.half.reduce((x,y)=>x*y);
  const body=source.terrainBodies.filter(b=>b.scenic).sort((a,b)=>volume(b)-volume(a))[0];
  const input=meshTerrainBody(body).map(points=>({points,tag:body.id}));
  const {result,ms,heapDeltaMB}=timed(()=>adaptiveMesh(input,{body:true}));
  const {terrainBounds}=cteBounds(source);
  assert.ok(result.faces.every(f=>outsideCteBounds(f.points,terrainBounds)));
  assert.ok(!collision.surfaces.some(s=>s.id===body.id));
  return {id:body.id,scenic:true,ms,heapDeltaMB,...result.stats,...auditMesh(input,result,true)};
}

const cases=['04','05','06'],prior=new Map();

function run(stage,pass){
  const source=JSON.parse(read('editable/cte/act1-'+stage+'/final.hmap.json')),sourceHash=hash(source);
  const {result:packet,ms:compileMs,heapDeltaMB}=timed(()=>buildCtePacket(source,catalog,{referenceGridForTests:true}));
  const geometry=hash(packet.collision);
  if(!pass){
    const shipped=JSON.parse(gunzipSync(read('data/cte-act1-'+stage+'-world3d.json.gz')));
    assert.equal(geometry,hash(shipped.collision),'strict vs shipped geometry');
  }
  const metrics={stage,pass,sourceHash,geometry,compileMs,heapDeltaMB,results:[]};
  const volume=cteVolumeRegions(source);
  if(packet.falls.some(f=>f.auto)&&packet.cte.cliffs.length){
    const {result,ms,heapDeltaMB}=timed(()=>outletCandidate(source,packet,catalog));
    metrics.results.push({ms,heapDeltaMB,...drops(source,packet,result)});
  }else{
    // Complete dry ground or the largest physical member of each type.
    const ids=packet.cte.embeddedBodyIds??[];
    const size=id=>packet.collision.surfaces.reduce((n,s)=>s.id===id?n+s.points.length:n,0);
    const largest=ids.slice().sort((a,b)=>size(b)-size(a))[0];
    const selection=volume.length?[largest,...volume.map(v=>v.id)]:[undefined];
    let collision=packet.collision;
    for(const id of selection){
      const {result,ms,heapDeltaMB}=timed(()=>terrainCandidate(source,{...packet,collision},catalog,id));
      assert.ok(result.stats.after<result.stats.before);
      collision=result.collision;
      const proof=pass?{hash:hash([P.version,result.faces])}:auditMesh(result.input,result,!!id);
      if(id&&!pass)proof.outline=outline(result.input,result.faces);
      metrics.results.push({id:id??'ground',ms,heapDeltaMB,...result.stats,...proof});
    }
    if(volume.length)metrics.results.push(scenic(source,collision));
    if(volume.length&&!pass){
      const a=openings(packet,packet.collision),b=openings(packet,collision);
      assert.ok(a.every((x,i)=>Math.abs(x-b[i])<.05));
      metrics.openings={a,b};
    }
  }
  assert.equal(hash(source),sourceHash);
  const revision=hash([P,sourceHash,geometry,metrics.results.map(r=>r.hash)]);
  if(pass)assert.equal(revision,prior.get(stage),'different batch order');
  prior.set(stage,revision);
  console.log(JSON.stringify({...metrics,revision}));
}
export {triangles,junctions,lip,seam,obstruction,openings};
if(import.meta.url===new URL(process.argv[1],'file://').href){
  const repeats=Number(process.argv[2]??2);
  assert.ok(Number.isInteger(repeats)&&repeats>=2);
  for(let i=0;i<repeats;i++)for(const stage of i%2?cases.toReversed():cases)run(stage,i);
}
