import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {fitMapSize} from '../editor/map-size.mjs';
import {copyTerrain,pasteTerrain,transformMap,createMap,createTerrainStroke,brushCells,lineCells,createCteX1Lab,cteX1LabProfile} from '../editor/terrain-edit.mjs';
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
test('paint selects real default surfaces, with reversible overrides beyond the lab size',()=>{
  const sample=(material,surfaceSeed=351)=>{
    const map=createMap({width:18,height:14,cellMeters:1,material,surfaceSeed});
    map.terrain.heights=map.terrain.heights.map((_,i)=>.17*(i%19)+.43*Math.sin(i%19+.41*Math.floor(i/19)));
    return map;
  };
  const mesh=map=>hash(buildCtePacket(map).collision.surfaces.map(s=>s.points));
  const stone=sample('rock'),original=mesh(stone);
  assert.equal(new Set(['grass','dirt','path','rock','limestone-dry','rock-wet','cave-sediment']
    .map(id=>mesh(sample(id)))).size,6);
  assert.equal(mesh(sample('rock-wet')),original,'a wet finish keeps the granite faces');
  assert.equal(mesh(sample('path')),mesh(sample('slate-weathered')),'worn slabs keep path contact');
  assert.notEqual(mesh(sample('rock',352)),original);
  stone.terrain.surfaceProfile={version:2,kind:'vertical-joints',seed:14,rect:[1,2,15,11],directionDeg:20};
  const packet=buildCtePacket(stone);
  assert.equal(packet.cte.surfaceProfileStats.eligibleCells,165);
  assert.notEqual(mesh(stone),original);
  for(const {a,b,count} of edgesOf(packet).values()){
    const outer=[0,18].some(x=>a[0]===x&&b[0]===x)||[0,14].some(y=>a[1]===y&&b[1]===y);
    assert.equal(count,outer?1:2,'shared edge '+pkey(a)+' '+pkey(b));
  }
  const turned=transformMap(stone,'rotateCW');
  assert.deepEqual(turned.terrain.surfaceProfile.rect,[1,1,11,15]);
  assert.ok(Math.abs(turned.terrain.surfaceProfile.directionDeg-110)<1e-7);
  assert.deepEqual(fitMapSize(stone,36,28).map.terrain.surfaceProfile.rect,[2,4,30,22]);
  const clip=copyTerrain(stone,{x:0,y:1,width:10,height:9});
  const pasted=pasteTerrain(sample('grass'),clip,3,2);
  assert.deepEqual(pasted.terrain.surfaceProfile.rect,[4,3,9,8]);
  assert.throws(()=>pasteTerrain(stone,clip,3,2),/지표 결/);
  delete stone.terrain.surfaceProfile;
  assert.equal(mesh(stone),original);
});

test('X1 real compiler: author override, shared seam, bounded density, actual render/collision parity and cache',()=>{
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
  // The profile is evaluated before free triangulation. Verify its cell
  // restrictions there, then sample the actual emitted support below.
  const reference=profile=>buildCtePacket({...source,terrain:{...source.terrain,surfaceProfile:profile}}, {}, {referenceGridForTests:true});
  const initial=reference(undefined),profiled=reference(source.terrain.surfaceProfile);
  assert.deepEqual(profiled.surfaces.grass,initial.surfaces.grass);
  const a=cellsOf(initial),b=cellsOf(profiled);
  for(const [i,faces] of b){
    assert.ok(faces.length<=24);
    const x=i%14,y=Math.floor(i/14);
    if(x<3||x>=11||y<3||y>=7)assert.deepEqual(faces,a.get(i));
  }
  const evaluator=buildWorldCollision(profiled);
  for(let y=.25;y<10;y+=.5)for(let x=.25;x<14;x+=.5)
    assert.ok(Math.abs(evaluator.support(x,y).z-packet.editorCollision.support(x,y).z)<=.050001);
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
  const legacy=buildCtePacket(source,{}, {draft:true}),before=cellsOf(buildCtePacket(source,{}, {referenceGridForTests:true}));
  source.terrain.surfaceProfile=cteX1LabProfile();
  const packet=buildCtePacket(source,{}, {draft:true}),after=cellsOf(buildCtePacket(source,{}, {referenceGridForTests:true}));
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

const x1Catalog=JSON.parse((await import('node:fs')).readFileSync(new URL('../editable/terrain/doodads.json',import.meta.url),'utf8'));
const groundAt=(packet,x,y)=>buildWorldCollision(packet).support(x,y,Infinity,f=>f.kind==='ground');
test('X1 final: protected row changes refresh terrain, placement supports and strict/F5 parity',async()=>{
  const {loadCteEditorField}=await import('../src/cte/editor-playtest.mjs');
  const {indexMapRows}=await import('../editor/document.mjs');
  const {createEditorPlacements}=await import('../editor/placement-edit.mjs');
  const source=createCteX1Lab(),cache={};
  source.terrain.surfaceProfile=cteX1LabProfile();
  const actor={id:'p-archer',asset:'seolo',kind:'unit',team:'player',radius:21/112.5,x:6.35,y:5.6,surfaceId:'ground'};
  source.entities=[actor];
  const original=buildCtePacket(source,x1Catalog,{draft:true,cache});
  const baselineCount=original.cte.surfaceProfileStats.eligibleCells;
  assert.equal(baselineCount,32);
  async function checkState(label,protectedOn){
    const cached=buildCtePacket(source,x1Catalog,{draft:true,cache});
    const fresh=buildCtePacket(source,x1Catalog,{draft:true});
    assert.deepEqual(cached,fresh,label);
    assert.deepEqual(cached.diagnostics,[],label);
    const strict=buildCtePacket(source,x1Catalog);
    const f5=await loadCteEditorField(x1Catalog,serializeCteMap(source));
    for(const field of ['cte','collision','surfaces','surfaceFields','surfaceEffects','placements']){
      assert.deepEqual(cached[field],strict[field],label+' '+field);
      assert.deepEqual(f5[field],strict[field],label+' F5 '+field);
    }
    const ui=createEditorPlacements(cached,x1Catalog,indexMapRows(source));
    for(const placed of strict.placements)assert.deepEqual(ui.points.get(placed.id),placed,label);
    assert.equal(cached.cte.surfaceProfileStats.eligibleCells<baselineCount,protectedOn,label);
    return cached;
  }
  for(const entry of [
    {collection:'entities',row:{id:'prop-x1',kind:'doodad',asset:'rock_small',x:4.5,y:4.5,surfaceId:'ground'}},
    {collection:'entities',row:{id:'building-x1',kind:'doodad',asset:'lookout',editorBuilding:true,x:4.5,y:4.5,surfaceId:'ground'}},
    {collection:'entities',row:{id:'foundation-x1',kind:'doodad',asset:'jangseung-quiet',x:4.5,y:4.5,surfaceId:'ground'}},
    {collection:'locations',row:{id:'loc-x1',name:'보호',note:'X1',rect:{x:4,y:3,width:.8,height:.8}}}
  ]){
    const {collection,row}=entry,rows=source[collection];
    rows.push(row);
    const a=await checkState(row.id+' added',true);
    assert.notEqual(a.editorCollision,original.editorCollision);
    const moved=row.rect?{...row,rect:{...row.rect,x:9,y:5}}:{...row,x:9.5,y:5.5};
    rows[rows.length-1]=moved;
    const b=await checkState(row.id+' moved',true);
    assert.notDeepEqual(a.surfaces.rock,b.surfaces.rock);
    rows.pop();
    const c=await checkState(row.id+' deleted',false);
    assert.deepEqual(c,original);
  }
  console.log('X1 final protection',JSON.stringify({baselineCount,supportRuns:cache.stats.placementSupports.runs,geometryRuns:cache.stats.geometry.runs,groundRuns:cache.stats.groundSurface.runs}));
});

test('X1 final: real bridge and foundation keep dry protected support while nearby rock stays refined',()=>{
  const source=createCteX1Lab();
  source.terrain.heights.fill(0);
  // A shallow channel runs under the raised bridge; flat banks meet both ends.
  for(let y=0;y<=10;y++)for(let x=5;x<=7;x++)source.terrain.heights[y*15+x]=-.4;
  source.structures=[{id:'bridge-x1',kind:'bridge',start:[4,3],end:[9,3],width:1,deckLift:.03}];
  source.entities=[{id:'foundation-x1',kind:'doodad',asset:'jangseung-quiet',x:3.5,y:6.5,surfaceId:'ground'}];
  const legacy=buildCtePacket(source,x1Catalog);
  source.terrain.surfaceProfile=cteX1LabProfile();
  const packet=buildCtePacket(source,x1Catalog);
  assert.ok(packet.cte.surfaceProfileStats.facesAfter>packet.cte.surfaceProfileStats.facesBefore);
  assert.deepEqual(packet.cte.links,legacy.cte.links);
  assert.deepEqual(packet.placements,legacy.placements);
  assert.deepEqual(packet.surfaces.cteDeck,legacy.surfaces.cteDeck);
  const {createCteMovement}=awaitImportMovement;
  const collision=buildWorldCollision(packet),movement=createCteMovement(packet,collision);
  const [link]=packet.cte.links;
  for(const x of [4,9]){
    for(const y of [2.55,3,3.45]){
      const bank=collision.support(x,y,Infinity,f=>f.kind==='ground');
      const deck=collision.support(x,y,Infinity,f=>f.surfaceId===link.id&&f.landable);
      assert.ok(bank&&deck&&Math.abs(deck.z-bank.z-.03)<1e-6);
    }
  }
  const foundation=packet.placements[0];
  for(const p of foundation.foundations.flat()){
    assert.equal(groundAt(packet,p.x,p.y).z,groundAt(legacy,p.x,p.y).z);
  }
  const start=movement.surfaceAt(3.6,3,Infinity,'ground'),end=movement.surfaceAt(8.5,3,Infinity,link.id);
  assert.ok(movement.walk(start,end,.08).complete,'bridge entrance and deck route');
});
const awaitImportMovement=await import('../src/cte/movement.mjs');

test('X1 final: actual HPX world walking and native aim preview / cast on profiled rock',async()=>{
  const {createWorldCombat,sweepCapsule}=await import('../src/world3d-combat.mjs');
  const {createWorldBodies}=await import('../src/hpx-world.mjs');
  const {cteRuntimeMap}=await import('../src/cte/map.mjs');
  const {buildCore}=await import('../../game/engine/build.mjs');
  const {spatialEngine}=await import('../src/engine.mjs');
  const vm=await import('node:vm');
  const source=createCteX1Lab();source.terrain.surfaceProfile=cteX1LabProfile();
  const packet=buildCtePacket(source,x1Catalog),world=createWorldCombat(cteRuntimeMap(packet),packet);
  const start=world.movement.surfaceAt(4.2,5.5),goal=world.movement.surfaceAt(9.2,5.5);
  assert.ok(world.movement.walk(start,goal,.18).complete);
  const q=world.toLegacy(start,start);
  const u={id:'p-archer',cls:'archer',x:q.x,y:q.y+50,h:100,side:0,moveLeft:3000,maxHp:100,hp:100,walkSpeed:220};
  const host={b:{honroStage:1,units:[u],projectiles:[]},combat3d:world,authoredActorWorld:()=>start,
    actorShape:(_u,p)=>({x:p.x,y:p.y,low:p.z+.26,high:p.z+1.52,radius:.24}),
    sweepTerrain:(...a)=>world.collision.sweep(...a),face(){},emit(){},fx(){},hurt(unit,n){unit.hp-=n;},landUnit(unit){unit.jumping=false;}};
  const bodies=createWorldBodies(host,{passiveRank:()=>0,gearWallContact(){},gearJumpCost:(_b,_u,c)=>c,equipmentActor:()=>false},world,()=>false,sweepCapsule);
  let frames=0;
  for(;frames<300;frames++){
    const at=bodies.get(u).position;
    if(Math.hypot(at.x-goal.x,at.y-goal.y)<.12)break;
    const from=world.toLegacy(at,u.hpx.ground??true),to=world.toLegacy(goal,goal);
    bodies.orderMotion(u,to.x-from.x,to.y-from.y,1/30,to,1.5);bodies.advance(1/30);
  }
  for(let i=0;i<45;i++)bodies.advance(1/30);
  const at=bodies.get(u).position,support=world.support(at.x,at.y,Infinity,f=>f.kind==='ground');
  assert.ok(at.x>8.8&&Math.abs(at.y-goal.y)<.35&&u.hpx.ground);
  assert.ok(Math.abs(at.z-support.z)<.02);
  const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
  globalThis.HonroTopview={world3d:true};globalThis.HonroWorld={archetypes:{}};
  const Engine=spatialEngine(C,{legal:()=>true,nearest:()=>null,elevation:()=>0},{},world);
  const battle=C.createBattle(1,C.defaults(),'practice'),skill='A01';
  const make=(cls,side,id,x,y,extra={})=>{
    const legacy=world.toLegacy({x,y,z:0}),a=C.makeUnit(cls,side,legacy.x,legacy.y,{id,...extra});
    a.y+=a.h*.5;return a;
  };
  const owner=make('archer',0,'p-archer',4.2,5.5,{loadout:[skill],ranks:{[skill]:1},focus:10000,maxFocus:10000,critChance:0});
  const target=make('knight',1,'target',12.5,1.5,{hp:2000,maxHp:2000,armor:0,awake:true});
  Object.assign(battle,{honroTopview:true,active:owner.id,side:0,phase:'aim',units:[owner,target],projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
  const engine=new Engine(battle,()=>{}),hero=engine.unit(owner.id);
  const pitch=-30,power=.35,prediction=engine.predict(hero,C.SKILLS[skill],0,power,undefined,true,false,pitch);
  assert.ok(prediction.firstContact?.xyz&&prediction.terrain==='ground',JSON.stringify(prediction.firstContact));
  let hit;
  engine.onWorldContact=(p,h)=>{if(!hit&&h.terrain)hit=h;};
  assert.equal(engine.fire(skill,0,power,false,undefined,pitch),true);
  assert.deepEqual(battle.projectiles[0].launchXYZ,prediction.points[0].xyz);
  for(let i=0;i<400&&battle.projectiles.length;i++)for(const p of [...battle.projectiles])engine.stepProjectile(p,1/30);
  assert.ok(hit?.xyz,'actual terrain collision');
  const a=prediction.firstContact.xyz,b=hit.xyz,delta=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  assert.ok(delta<1e-5,JSON.stringify({a,b,delta}));
  assert.ok(b.x>3&&b.x<11&&b.y>3&&b.y<7,JSON.stringify(b));
  console.log('X1 final HPX/shot',JSON.stringify({walkFrames:frames,foot:at,supportZ:support.z,predicted:a,actual:b,errorM:delta}));
});

test('X1 final: repeat small lab A/B timings for compiler, brush, and indexed render finish',()=>{
  const {median}= {median:xs=>xs.sort((a,b)=>a-b)[Math.floor(xs.length/2)]};
  const results={};
  for(const on of [false,true]){
    const rows=[];
    for(let i=0;i<8;i++){
      const source=createCteX1Lab();
      if(on)source.terrain.surfaceProfile=cteX1LabProfile();
      let t=performance.now();
      const p=buildCtePacket(source,x1Catalog);
      const compile=performance.now()-t;
      t=performance.now();cteTerrainFinish(p);const renderFinish=performance.now()-t;
      t=performance.now();stamp(source,{...options,randomness:on?80:0},lineCells([4,4],[10,4]));const brush=performance.now()-t;
      if(i>1)rows.push({compile,renderFinish,brush});
    }
    results[on?'x1':'legacy']=Object.fromEntries(Object.keys(rows[0]).map(k=>[k,median(rows.map(r=>r[k]))]));
  }
  console.log('X1 final repeated milliseconds (6 samples after 2 warmups)',JSON.stringify(results));
});
