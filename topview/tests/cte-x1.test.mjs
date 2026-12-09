import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {createMap,createTerrainStroke,brushCells,lineCells,createCteX1Lab,cteX1LabProfile} from '../editor/terrain-edit.mjs';
import {mapHistory} from '../editor/document.mjs';
import {buildCtePacket,cteRevisionPayload,loadCteMap,serializeCteMap} from '../src/cte/map.mjs';
import {cteTerrainFinish} from '../src/cte/terrain-finish.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';

const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const stamp=(map,options,centers)=>{
  const stroke=createTerrainStroke(map);
  for(const [x,y] of centers)stroke.apply(brushCells(map,x,y,3),{...options,center:[x,y],brushSize:3});
  stroke.finish();
  return map;
};
const fresh=()=>createMap({width:12,height:10,cellMeters:1});
const path=lineCells([2,4],[9,4]);
const options={tool:'raise',amount:.5,falloff:'soft',randomness:80,variationMeters:2,seed:7781};

test('X1 brush: zero is legacy; field is bounded, replayable, event-idempotent, persisted and undoable',()=>{
  const legacy=stamp(fresh(),{...options,randomness:undefined},path);
  assert.deepEqual(stamp(fresh(),{...options,randomness:0,seed:99},path),legacy);
  const baseline=fresh(),a=stamp(fresh(),options,path);
  assert.notDeepEqual(a.terrain.heights,legacy.terrain.heights);
  assert.deepEqual(stamp(fresh(),options,path),a);
  assert.deepEqual(stamp(fresh(),options,path.flatMap(p=>[p,p,p])),a);
  assert.notDeepEqual(stamp(fresh(),{...options,seed:7782},path).terrain.heights,a.terrain.heights);
  assert.notDeepEqual(stamp(fresh(),{...options,variationMeters:4},path).terrain.heights,a.terrain.heights);
  assert.ok(a.terrain.heights.every(z=>z>=0&&z<=.900001));
  const lower=stamp(fresh(),{...options,tool:'lower',heightLimit:-.35},path);
  assert.ok(lower.terrain.heights.every(z=>z<=0&&z>=-.350001));
  const limit=stamp(fresh(),{...options,heightLimit:.3},path);
  assert.ok(limit.terrain.heights.every(z=>z>=0&&z<=.300001));
  assert.equal(a.terrain.heights[0],0);
  assert.equal(a.authoring.cteX1LastStroke.seed,options.seed);
  assert.equal(a.authoring.cteX1LastStroke.baked,true);
  const history=mapHistory();
  assert.ok(history.commit(baseline,a,'brush'));
  history.undo(a);assert.deepEqual(a,baseline);
  history.redo(a);assert.deepEqual(a,stamp(fresh(),options,path));
  assert.deepEqual(loadCteMap(serializeCteMap(a)),a);
  const cliff=fresh();
  createTerrainStroke(cliff).apply([[5,5]],{tool:'cliff',level:3});
  const before=structuredClone(cliff);
  const stroke=createTerrainStroke(cliff);
  stroke.apply([[5,5]],options);stroke.finish();
  assert.deepEqual(cliff.terrain.cliffEdges,before.terrain.cliffEdges);
  assert.ok(cliff.terrain.splitVertices.length>0);
  assert.doesNotThrow(()=>buildCtePacket(cliff));
});

const cellsOf=packet=>{
  const cells=new Map();
  for(const row of packet.collision.surfaces.filter(r=>r.kind==='ground'))for(const [j,id] of row.triangleIds.entries()){
    const cell=Number(id.split('/cell/')[1].split('/')[0]);
    if(!cells.has(cell))cells.set(cell,[]);
    cells.get(cell).push(row.points.slice(9*j,9*j+9));
  }
  return cells;
};
const xyz=p=>[p[0],p[2],p[1]];
const pkey=p=>p.map(v=>Math.round(v*1e6)).join(',');
function edgesOf(packet){
  const edges=new Map();
  for(const row of packet.collision.surfaces.filter(r=>r.kind==='ground'))for(let i=0;i<row.points.length;i+=9){
    const tri=[0,3,6].map(j=>row.points.slice(i+j,i+j+3));
    for(let j=0;j<3;j++){
      const a=tri[j],b=tri[(j+1)%3],key=[pkey(a),pkey(b)].sort().join('/');
      const entry=edges.get(key)??{a,b,count:0};entry.count++;edges.set(key,entry);
    }
  }
  return edges;
}
test('X1 real compiler: opt-in profile, shared seam, bounded density, actual render/collision parity and cache',()=>{
  const source=createCteX1Lab(),cache={};
  const start=performance.now(),legacy=buildCtePacket(source,{}, {draft:true,cache}),legacyMs=performance.now()-start;
  const before=hash(cteRevisionPayload(legacy));
  source.terrain.surfaceProfile=cteX1LabProfile();
  const t=performance.now(),packet=buildCtePacket(source,{}, {draft:true,cache}),profileMs=performance.now()-t;
  const stats=packet.cte.surfaceProfileStats;
  assert.ok(stats.eligibleCells>0&&stats.scale>0,JSON.stringify(stats));
  assert.ok(stats.facesAfter>stats.facesBefore);
  assert.ok(stats.facesAfter<=stats.eligibleCells*24);
  assert.notEqual(hash(cteRevisionPayload(packet)),before);
  assert.notEqual(packet.editorCollision,legacy.editorCollision);
  assert.deepEqual(packet,buildCtePacket(source,{}, {draft:true}));
  assert.deepEqual(packet,buildCtePacket(loadCteMap(serializeCteMap(source)),{}, {draft:true}));
  assert.equal(buildCtePacket(source,{}, {draft:true,cache}).editorCollision,packet.editorCollision);
  assert.deepEqual(packet.surfaces.grass,legacy.surfaces.grass);
  const a=cellsOf(legacy),b=cellsOf(packet);
  for(const [i,faces] of b){
    assert.ok(faces.length<=24);
    const x=i%14,y=Math.floor(i/14);
    if(x<3||x>=11||y<3||y>=7)assert.deepEqual(faces,a.get(i));
  }
  for(const {a,b,count} of edgesOf(packet).values()){
    const outer=[0,14].some(x=>a[0]===x&&b[0]===x)||[0,10].some(y=>a[1]===y&&b[1]===y);
    assert.equal(count,outer?1:2,'non-manifold or T-junction '+pkey(a)+' '+pkey(b));
  }
  const rock=packet.collision.surfaces.find(r=>r.kind==='ground'&&r.material==='rock');
  const expected=[];
  for(let i=0;i<rock.points.length;i+=9)for(const j of [0,6,3])expected.push(...xyz(rock.points.slice(i+j,i+j+3)));
  assert.deepEqual(packet.surfaces.rock,expected);
  assert.equal(packet.surfaceEffects.rockCreases.length,expected.length/3);
  assert.ok(new Set(packet.surfaceEffects.rockCreases.filter(Boolean)).size>1);
  const finish=cteTerrainFinish(packet),positions=[];
  for(const batch of [finish.ground,finish.steep]){
    for(const i of batch.indices)positions.push(pkey(batch.positions.slice(3*i,3*i+3)));
    for(let i=0;i<batch.normals.length;i+=3)assert.ok(Math.abs(Math.hypot(...batch.normals.slice(i,i+3))-1)<1e-6);
  }
  const expectedPositions=['grass','dirt','rock','path'].flatMap(k=>{
    const p=packet.surfaces[k]??[];return Array.from({length:p.length/3},(_,i)=>pkey(p.slice(i*3,i*3+3)));
  });
  assert.deepEqual(positions.sort(),expectedPositions.sort());
  const collision=buildWorldCollision(packet);
  for(let y=3.1;y<7;y+=.31)for(let x=3.1;x<11;x+=.37){
    const hit=collision.support(x,y),base=legacy.editorCollision.support(x,y);
    assert.ok(hit?.landable&&base?.landable);
    assert.equal(hit.normal.z>=Math.cos(35*Math.PI/180)-1e-7,base.normal.z>=Math.cos(35*Math.PI/180)-1e-7);
    const ray=collision.sweep({x,y,z:5},{x,y,z:-5});
    assert.ok(ray&&Math.abs(ray.point.z-hit.z)<1e-5);
  }
  const variant=structuredClone(source);
  variant.terrain.surfaceProfile.seed++;
  assert.notDeepEqual(buildCtePacket(variant).surfaces.rock,packet.surfaces.rock);
  variant.terrain.surfaceProfile={...source.terrain.surfaceProfile,directionDeg:105,weathering:.9};
  assert.notDeepEqual(buildCtePacket(variant).surfaces.rock,packet.surfaces.rock);
  delete source.terrain.surfaceProfile;
  const restored=buildCtePacket(source,{}, {draft:true,cache});
  assert.equal(hash(cteRevisionPayload(restored)),before);
  assert.deepEqual(restored,legacy);
  console.log('X1 A/B small lab',JSON.stringify({legacyMs,profileMs,stats,legacyRevision:before}));
});

test('X1 protected path, water and void neighborhood keeps exact legacy faces',()=>{
  const source=createCteX1Lab();
  source.terrain.materials[4*14+5]='path';
  source.terrain.voidMask[5*14+8]=true;
  createTerrainStroke(source).apply([[4,4]],{tool:'water',level:-.3});
  const legacy=buildCtePacket(source,{}, {draft:true}),before=cellsOf(legacy);
  source.terrain.surfaceProfile=cteX1LabProfile();
  const packet=buildCtePacket(source,{}, {draft:true}),after=cellsOf(packet);
  assert.deepEqual(packet.surfaces.water,legacy.surfaces.water);
  assert.deepEqual(packet.cte.cliffs,legacy.cte.cliffs);
  for(const [x,y] of [[4,4],[5,4],[8,5]])for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const i=(y+dy)*14+x+dx;assert.deepEqual(after.get(i),before.get(i));
  }
});

test('X1 HPX body lands and jumps on the same compiled rock faces',async()=>{
  const {makeBody,stepBody,jumpBody}=await import('../src/hpx-body.mjs');
  const {createWorldCombat}=await import('../src/world3d-combat.mjs');
  const {cteRuntimeMap}=await import('../src/cte/map.mjs');
  const source=createCteX1Lab();source.terrain.surfaceProfile=cteX1LabProfile();
  const packet=buildCtePacket(source);
  const {collision}=createWorldCombat(cteRuntimeMap(packet),packet);
  const world={support:collision.support,sweep:(from,to)=>collision.sweep(from,to)};
  const profile={mass:100,invMass:.01,grip:1,height:1.15,accel:7,damageScale:1};
  for(const dt of [1/30,1/60]){
    const x=6.37,y=5.26,ground=world.support(x,y);
    assert.ok(ground?.landable);
    const body=makeBody({x,y,z:ground.z+.8});
    for(let i=0;i<2/dt;i++)stepBody(body,profile,world,dt);
    assert.ok(body.ground,'HPX should establish a real support contact');
    let support=world.support(body.position.x,body.position.y);
    assert.ok(Math.abs(body.position.z-support.z)<.02);
    const start=body.position.z;
    assert.equal(jumpBody(body,profile),true);
    let apex=start;
    for(let i=0;i<2/dt;i++){stepBody(body,profile,world,dt);apex=Math.max(apex,body.position.z);}
    assert.ok(apex-start>.8,'actual jump clears rock surface');
    assert.ok(body.ground,'HPX should regain support after jump');
    support=world.support(body.position.x,body.position.y);
    assert.ok(Math.abs(body.position.z-support.z)<.02);
  }
});
