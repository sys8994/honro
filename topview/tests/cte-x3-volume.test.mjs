import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCtePacket,serializeCteMap,loadCteMap,cteRevisionPayload,cteRuntimeMap,previewCteVolumeSculpt,previewCteVolumeRecipe,createCteVolumeRegion,setCteVolumeRegion,previewCteFlood} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {createCteX3MixedLab,createCteX3CaveLab,createCteX3FloatingLab} from '../editor/terrain-x3-labs.mjs';
import {makeTerrainBody,faceKey} from '../src/cte/terrain-sculpt.mjs';

const p=(x,y,z)=>({x,y,z}),key=p=>p.map(n=>Math.round(n*1e8)).join(',');
function faces(packet){
  return packet.collision.surfaces.filter(s=>s.kind==='terrainBody'||s.kind==='ground').flatMap(s=>{
    const rows=[];for(let i=0;i<s.points.length;i+=9)rows.push([s.points.slice(i,i+3),s.points.slice(i+3,i+6),s.points.slice(i+6,i+9)]);
    return rows;
  });
}
function assertSeam(packet){
  const edges=new Map(),[x0,y0,x1,y1]=packet.bounds;
  for(const f of faces(packet))for(let i=0;i<3;i++){
    const a=f[i],b=f[(i+1)%3],k=[key(a),key(b)].sort().join('|'),row=edges.get(k)??{a,b,n:0,balance:0};
    row.n++;row.balance+=key(a)<key(b)?1:-1;edges.set(k,row);
  }
  for(const {a,b,n,balance} of edges.values()){
    const outside=n===1&&((a[0]===b[0]&&(a[0]===x0||a[0]===x1))||(a[1]===b[1]&&(a[1]===y0||a[1]===y1)));
    assert.ok(outside||n===2&&balance===0,JSON.stringify({a,b,n,balance}));
  }
}
test('X3 mixed region uses one Boolean geometry and exact outer edge incidence',()=>{
  const source=createCteX3MixedLab(),packet=buildCtePacket(source),c=buildWorldCollision(packet),m=createCteMovement(packet,c);
  assertSeam(packet);
  assert.deepEqual(buildCtePacket(loadCteMap(serializeCteMap(source))),packet);
  assert.ok(c.support(5,6).z<-2);
  assert.equal(c.solidAt(p(5,6,-1)),false);
  assert.equal(c.solidAt(p(3,6,-1)),true);
  assert.ok(c.support(8,6).z>1);
  assert.equal(c.sweep(p(8,6,-.1),p(8,6,.5)),undefined,'no internal ground/body face');
  const render=packet.surfaces.bodyRock,renderKeys=[];
  for(let i=0;i<render.length;i+=9)renderKeys.push(faceKey([0,3,6].map(j=>[render[i+j],render[i+j+2],render[i+j+1]])));
  const bodyFaces=packet.collision.surfaces.filter(s=>s.kind==='terrainBody').flatMap(s=>{
    const rows=[];for(let i=0;i<s.points.length;i+=9)rows.push(faceKey([s.points.slice(i,i+3),s.points.slice(i+3,i+6),s.points.slice(i+6,i+9)]));return rows;
  });
  assert.deepEqual(renderKeys.sort(),bodyFaces.sort());
  const a=m.surfaceAt(1.5,3.5),b=m.surfaceAt(3.5,3.5),opts={bodyHeight:1.75,bodyRadius:.2};
  assert.ok(m.walk(a,b,.15,opts).complete);
  assert.ok(m.walk(b,a,.15,opts).complete);
  const next=structuredClone(source);next.terrain.volumeSculpt.ops[0].depth=2.6;
  assert.notDeepEqual(cteRevisionPayload(buildCtePacket(next)),cteRevisionPayload(packet));
  console.log('X3 mixed compile',JSON.stringify({triangles:c.stats.triangles,region:packet.cte.volumeRegion}));
});
test('X3 rejects unsupported combinations and unsafely small/boundary geometry',()=>{
  const make=()=>createCteX3MixedLab();
  for(const alter of [s=>s.terrain.volumeSculpt.ops[0].radius=.2,s=>s.terrain.volumeSculpt.ops[0].center=[2.1,6,0],
    s=>s.terrain.materials[3*12+3]='path',s=>s.terrainBodies[0].ops.push({...s.terrain.volumeSculpt.ops[0],radius:.01}),
    s=>s.terrain.volumeSculpt.bodyIds=[],s=>s.terrain.voidMask[3*12+3]=true]){
    const s=make();alter(s);assert.throws(()=>buildCtePacket(s),/CTE-X3 height region/);
  }
});
test('X3 cave fixture has actual roof, free interior and terrain stalactite',()=>{
  const packet=buildCtePacket(createCteX3CaveLab()),c=buildWorldCollision(packet);
  assertSeam(packet);
  const spans=c.supportSpans(10,7.5,f=>f.landable);
  assert.ok(spans.length>=2);
  assert.ok(spans[0].clearance>1.75);
  assert.ok(spans.at(-1).z>6);
  assert.equal(c.solidAt(p(10,7.5,1.8)),false);
  assert.ok(c.sweep(p(10,7.5,1.8),p(10,7.5,5)));
  assert.ok(c.supportSpans(10,9)[0].clearance<spans[0].clearance);
  console.log('X3 cave compile',JSON.stringify({triangles:c.stats.triangles,region:packet.cte.volumeRegion,spans}));
});
test('X3 floating fixture has no synthetic floor, and separate real support surfaces',()=>{
  const packet=buildCtePacket(createCteX3FloatingLab()),c=buildWorldCollision(packet),m=createCteMovement(packet,c);
  assert.ok(!packet.collision.surfaces.some(s=>s.kind==='ground'));
  const spans=c.supportSpans(6,8);
  assert.deepEqual(spans.map(s=>s.surfaceId),['lower-island','upper-island']);
  assert.equal(c.support(10,8),undefined);
  assert.equal(c.solidAt(p(6,8,1)),false);
  assert.equal(m.walk(spans[0],spans[1],.15).complete,false);
  console.log('X3 floating compile',JSON.stringify({triangles:c.stats.triangles,spans}));
});

test('X3 common volume preview commits identical geometry and revision',()=>{
  const source=createCteX3MixedLab(),before=buildCtePacket(source),op={...source.terrain.volumeSculpt.ops[0],depth:2.6};
  const started=performance.now(),preview=previewCteVolumeSculpt(source,op,{},before),brushMs=performance.now()-started;
  assert.ok(preview.added.length&&preview.removed.length);
  const changed=structuredClone(source);changed.terrain.volumeSculpt=preview.candidate;
  const packet=buildCtePacket(loadCteMap(serializeCteMap(changed)));
  const emitted=packet.collision.surfaces.filter(s=>s.kind==='terrainBody').flatMap(s=>{
    const f=[];for(let i=0;i<s.points.length;i+=9)f.push([s.points.slice(i,i+3),s.points.slice(i+3,i+6),s.points.slice(i+6,i+9)]);return f;});
  assert.deepEqual(preview.after,emitted);
  assertSeam(packet);
  assert.notDeepEqual(cteRevisionPayload(before),cteRevisionPayload(packet));
  console.log('X3 common preview ms',brushMs);
});
test('X3 actual editor playtest entry compiles all three independent sources and revision changes',async()=>{
  const {loadCteEditorField}=await import('../src/cte/editor-playtest.mjs');
  for(const make of [createCteX3CaveLab,createCteX3FloatingLab,createCteX3MixedLab]){
    const source=make(),start=performance.now(),p=await loadCteEditorField({},serializeCteMap(source));
    assert.ok(p.editorActors.some(a=>a.team==='player'));
    assert.ok(p.elevationRevision);
    assert.deepEqual(p.placements,buildCtePacket(source).placements);
    console.log('X3 F5 compile',source.mapId,performance.now()-start,p.elevationRevision);
  }
});
function runtime(packet,start,createWorldCombat,createWorldBodies,sweepCapsule){
  const world=createWorldCombat(cteRuntimeMap(packet),packet),q=world.toLegacy(start,start);
  const u={id:'p-archer',cls:'archer',x:q.x,y:q.y+50,h:100,side:0,moveLeft:3000,maxHp:100,hp:100,walkSpeed:220};
  const host={b:{honroStage:1,round:1,units:[u],projectiles:[]},combat3d:world,authoredActorWorld:()=>start,
    actorShape:(_u,p)=>({x:p.x,y:p.y,low:p.z+.26,high:p.z+1.52,radius:.24}),
    sweepTerrain:(...a)=>world.collision.sweep(...a),face(){},emit(){},fx(){},hurt(unit,n){unit.hp-=n;},landUnit(unit){unit.jumping=false;}};
  const bodies=createWorldBodies(host,{passiveRank:()=>0,gearWallContact(){},gearJumpCost:(_b,_u,c)=>c,equipmentActor:()=>false},world,()=>false,sweepCapsule);
  return {u,bodies,world,host};
}

test('X3 actual HPX supports cave movement, ceiling sweep, lower island jump and unsupported gap fall',async()=>{
  const {createWorldCombat,sweepCapsule}=await import('../src/world3d-combat.mjs');
  const {createWorldBodies}=await import('../src/hpx-world.mjs');
  const runtimeFor=(packet,start)=>runtime(packet,start,createWorldCombat,createWorldBodies,sweepCapsule);
  const cave=buildCtePacket(createCteX3CaveLab()),c=buildWorldCollision(cave),start=c.support(6,8,1);
  const {u,bodies,world}=runtimeFor(cave,start);
  const goal=world.movement.surfaceAt(9,8,1,'ground');
  assert.ok(start&&goal);
  const routeStart=performance.now(),route=world.movement.route(start,goal,.15,{bodyHeight:1.75,bodyRadius:.24});
  assert.ok(route,JSON.stringify(route));
  const routeMs=performance.now()-routeStart;
  let before=performance.now(),frames=0;
  for(;frames<240;frames++){
    const at=bodies.get(u).position;
    if(Math.hypot(at.x-goal.x,at.y-goal.y)<.12)break;
    const from=world.toLegacy(at,u.hpx.ground??true),to=world.toLegacy(goal,goal);
    bodies.orderMotion(u,to.x-from.x,to.y-from.y,1/30,to,1.5);bodies.advance(1/30);
  }
  for(let i=0;i<45;i++)bodies.advance(1/30);
  const at=bodies.get(u).position;
  assert.ok(at.x>8.6&&at.z<.5&&u.hpx.ground,JSON.stringify(at));
  const ceiling=bodies.sweepActor({x:at.x,y:at.y,low:at.z+.26,high:at.z+1.52,radius:.24},at,{...at,z:at.z+5});
  assert.ok(ceiling&&ceiling.normal.z<-.5);
  console.log('X3 cave HPX route/advance',{routeMs,frames,advanceMs:performance.now()-before,at});
  const floating=buildCtePacket(createCteX3FloatingLab()),f=buildWorldCollision(floating);
  const lower=f.support(6,8,6),r=runtimeFor(floating,lower);
  assert.ok(r.bodies.get(r.u).ground);
  assert.ok(r.bodies.jump(r.u));
  let apex=lower.z;
  for(let i=0;i<120;i++){r.bodies.advance(1/60);apex=Math.max(apex,r.bodies.get(r.u).position.z);}
  assert.ok(apex>lower.z+.4);
  assert.ok(r.u.hpx.ground&&r.u.hpx.ground.surfaceId==='lower-island',JSON.stringify(r.u.hpx.position));
  assert.ok(Math.abs(r.u.hpx.position.z-lower.z)<.12);
  const gap=f.support(10,8);
  assert.equal(gap,undefined);
  // No invented route or landing surface in the empty gap.
  const q=r.world.toLegacy({x:10,y:8,z:lower.z},true);
  assert.equal(r.bodies.safeHop(r.u,q),null);
  console.log('X3 island real HPX jump',{start:lower.z,apex,end:r.u.hpx.position});
  // Same lab, separate physical island. Search only a few fixed launch
  // and landing probes inside the existing HPX limit; do not inject velocity
  // or teleport. Use the exact safeHop receipt, then run the real jump.
  let transfer;
  for(const sy of [9.25,9.4,9.55]){
    const start=f.support(6,sy,6,face=>face.surfaceId==='lower-island'&&face.landable);
    if(!start)continue;
    const hopRuntime=runtimeFor(floating,start);
    for(const gy of [10.9,11,11.1]){
      const target=f.support(6,gy,6,face=>face.surfaceId==='next-island'&&face.landable);
      if(!target)continue;
      const hop=hopRuntime.bodies.safeHop(hopRuntime.u,hopRuntime.world.toLegacy(target,target));
      if(hop){transfer={...hopRuntime,hop,target};break;}
    }
    if(transfer)break;
  }
  assert.ok(transfer,'a physically supported inter-island hop must be found');
  assert.ok(transfer.bodies.jump(transfer.u,transfer.hop.hpxJump));
  for(let i=0;i<150;i++)transfer.bodies.advance(1/60);
  assert.equal(transfer.u.hpx.ground?.surfaceId,'next-island',JSON.stringify(transfer.u.hpx.position));
  assert.ok(Math.abs(transfer.u.hpx.position.z-transfer.target.z)<.12);
  console.log('X3 actual island-to-island HPX landing',transfer.u.hpx.position);
  // Actual voluntary jump followed by a real HPX impulse into empty space.
  assert.ok(r.bodies.jump(r.u));
  r.bodies.impulse(r.u,{x:0,y:-r.bodies.profile(r.u).mass*7,z:0},{owner:'fixture',skill:'fixture'});
  let minZ=lower.z,unsupported=false;
  for(let i=0;i<100;i++){
    r.bodies.advance(1/60);
    const body=r.bodies.get(r.u);
    minZ=Math.min(minZ,body.position.z);
    if(body.position.y<5.4&&!body.ground)unsupported=true;
  }
  assert.ok(unsupported&&minZ<lower.z-1,JSON.stringify({unsupported,minZ,position:r.u.hpx.position}));
  console.log('X3 island actual unsupported fall',{minZ,unsupported});
});

test('X3 disjoint mixed regions and an independent body coexist on the same actual geometry',()=>{
  const source=createCteX3MixedLab();
  const w=32,h=16;source.grid.width=w;source.grid.height=h;source.playBounds=[0,0,w,h];
  source.terrain.heights=Array((w+1)*(h+1)).fill(0);
  source.terrain.materials=Array(w*h).fill('rock');source.terrain.voidMask=Array(w*h).fill(false);
  const second={...source.terrain.volumeSculpt,id:'second-volume',cells:[13,2,21,10],bodyIds:[],ops:[{...source.terrain.volumeSculpt.ops[0],center:[16,6,0]}]};
  const extended=setCteVolumeRegion(source,second);
  extended.terrainBodies.push(makeTerrainBody('free-island',[26,6,5],[1.3,1.3,1],{shape:'ellipsoid'}));
  extended.terrain.surfaceProfile={version:2,kind:'granite-fractured',rect:[24,11,5,3],seed:12};
  const packet=buildCtePacket(extended),c=buildWorldCollision(packet);
  assert.equal(packet.cte.volumeRegions.length,2);
  assert.deepEqual(packet.cte.terrainBodyIds,['local-volume','second-volume','free-island']);
  assert.ok(c.support(5,6).z<-2&&c.support(16,6).z<-2);
  assert.ok(c.support(26,6).z>5);
  assert.ok(packet.cte.surfaceProfileStats.eligibleCells>0);
  assertSeam(packet);
  assert.deepEqual(buildCtePacket(loadCteMap(serializeCteMap(extended))),packet);
  const preview=previewCteVolumeSculpt(extended,{...second.ops[0],depth:2.6},{},packet,second.id);
  assert.ok(preview.added.length&&preview.removed.length);
  const changed=buildCtePacket(setCteVolumeRegion(extended,preview.candidate));
  assert.deepEqual(changed.collision.surfaces.filter(s=>s.id==='local-volume'),packet.collision.surfaces.filter(s=>s.id==='local-volume'));
  const bad=setCteVolumeRegion(extended,{...second,cells:[9,2,17,10]});
  assert.throws(()=>buildCtePacket(bad),/overlap|untouched cell/);
});
test('X3 normal map region selection derives the same recipe without author-entered sampling parameters',()=>{
  const source=createCteX3MixedLab();
  delete source.terrain.volumeSculpt;source.terrainBodies=[];source.entities=[];
  source.terrain.materials.fill('grass');
  const {recipe,next}=createCteVolumeRegion(source,[5.5,5.5],1);
  assert.equal(source.terrain.materials[5*12+5],'grass');
  assert.equal(next.terrain.materials[5*12+5],'rock');
  assert.equal(next.terrain.materials[0],'grass');
  const packet=buildCtePacket(next);
  assert.equal(packet.cte.volumeRegion.id,recipe.id);
  assertSeam(packet);
});

test('X3 real cave passage connects chamber to roof without a special link',async()=>{
  const packet=buildCtePacket(createCteX3CaveLab()),raw=buildWorldCollision(packet),counts={},c={...raw};
  for(const key of ['supportSpans','support','faces','solidAt','sweep'])c[key]=(...args)=>{counts[key]=(counts[key]??0)+1;return raw[key](...args);};
  const m=createCteMovement(packet,c),diagnostics={};
  const a=m.surfaceAt(8,8,1,'ground'),b=m.surfaceAt(21.5,5.8,7,'ground');
  assert.ok(a&&b&&b.z>6,JSON.stringify({a,b}));
  const opts={bodyHeight:1.75,bodyRadius:.24,maxVisited:3000,diagnostics};
  for(const k of Object.keys(counts))counts[k]=0;
  const started=performance.now(),route=m.route(a,b,.15,opts);
  console.log('X3 cave connected route',JSON.stringify({ms:performance.now()-started,cost:route.cost,diagnostics,counts,points:route.points.map(({x,y,z})=>({x,y,z}))}));
  assert.ok(route.points.length>0&&Number.isFinite(route.cost));
  let prev=a;
  for(const point of route.points){assert.ok(m.walk(prev,point,.15,opts).complete);prev=point;}
  assert.ok(Math.abs(prev.z-b.z)<.025);
  for(const k of Object.keys(counts))counts[k]=0;
  const reverseStart=performance.now(),back=m.route(b,a,.15,opts);
  console.log('X3 cave reverse route',JSON.stringify({ms:performance.now()-reverseStart,cost:back.cost,count:back.points.length,diagnostics,counts}));
  assert.ok(back.points.length>0&&Number.isFinite(back.cost),'return through passage');
  prev=b;
  for(const point of back.points){assert.ok(m.walk(prev,point,.15,opts).complete);prev=point;}
  assert.ok(Math.abs(prev.z-a.z)<.025);
  const {createWorldCombat,sweepCapsule}=await import('../src/world3d-combat.mjs');
  const {createWorldBodies}=await import('../src/hpx-world.mjs');
  const r=runtime(packet,a,createWorldCombat,createWorldBodies,sweepCapsule);
  function follow(points,target,label){
    let frames=0;
    for(const goal of points){
      let reached=false;
      for(let i=0;i<240;i++){
        const at=r.bodies.get(r.u).position;
        if(Math.hypot(at.x-goal.x,at.y-goal.y)<.08&&Math.abs(at.z-goal.z)<.15){reached=true;break;}
        const from=r.world.toLegacy(at,r.u.hpx.ground??true),to=r.world.toLegacy(goal,goal);
        r.bodies.orderMotion(r.u,to.x-from.x,to.y-from.y,1/60,to,1.5);r.bodies.advance(1/60);frames++;
      }
      assert.ok(reached,JSON.stringify({label,goal,at:r.bodies.get(r.u).position,ground:r.u.hpx.ground,moveLeft:r.u.moveLeft,blocked:r.u.hpx.blocked}));
    }
    for(let i=0;i<45;i++)r.bodies.advance(1/60);
    const at=r.bodies.get(r.u).position;
    console.log('X3 actual cave HPX passage',JSON.stringify({label,frames,at,ground:r.u.hpx.ground?.z}));
    assert.ok(Math.hypot(at.x-target.x,at.y-target.y)<.2&&Math.abs(at.z-target.z)<.15&&r.u.hpx.ground);
  }
  follow(route.points,b,'up');
  r.host.b.round++;r.u.moveLeft=3000; // next turn, not a position/velocity reset
  follow(back.points,a,'down');
});
test('X3 mixed region preserves a real water channel and bridge outside the edit',()=>{
  const source=createCteX3MixedLab(),w=32,h=12;
  source.grid.width=w;source.grid.height=h;source.playBounds=[0,0,w,h];
  source.terrain.heights=Array((w+1)*(h+1)).fill(0);
  source.terrain.materials=Array(w*h).fill('rock');source.terrain.voidMask=Array(w*h).fill(false);
  for(let y=0;y<=h;y++)for(let x=24;x<=27;x++)source.terrain.heights[y*(w+1)+x]=-1.5;
  const level=-.5,{seed,cells,halves}=previewCteFlood(source,{x:25.5,y:6},level);
  source.water.push({id:'far-water',seed,cells,halves,level,flow:[0,0]});
  source.structures.push({id:'far-bridge',kind:'bridge',start:[23,6],end:[28,6],width:1});
  const packet=buildCtePacket(source),c=buildWorldCollision(packet),m=createCteMovement(packet,c);
  const deck=m.surfaceAt(25.5,6),bed=m.surfaceAt(25.5,6,-.5);
  assert.equal(deck.surfaceId,'far-bridge');assert.equal(m.waterDepth(deck),0);
  assert.ok(m.waterDepth(bed)>.5);assert.equal(m.canStand(bed,.18),false);
  assert.ok(m.walk(m.surfaceAt(22.6,6),m.surfaceAt(28.4,6),.18).complete);
  assert.ok(c.support(5,6).z<-2);
  assert.deepEqual(buildCtePacket(loadCteMap(serializeCteMap(source))),packet);
});

test('X3 automatic hydrology permits dry local region and body edits without changing water or bridge',()=>{
  const source=createCteX3MixedLab(),w=32,h=12;
  delete source.terrain.volumeSculpt;source.terrainBodies=[];source.entities=[];
  source.grid.width=w;source.grid.height=h;source.playBounds=[0,0,w,h];
  source.terrain.heights=Array((w+1)*(h+1)).fill(0);
  source.terrain.materials=Array(w*h).fill('grass');source.terrain.voidMask=Array(w*h).fill(false);
  source.hydrology={mode:'auto',flowVersion:2};
  for(let y=0;y<=h;y++)for(let x=24;x<=27;x++)source.terrain.heights[y*(w+1)+x]=-1.5;
  const level=-.5,{seed,cells,halves}=previewCteFlood(source,{x:25.5,y:6},level);
  assert.ok(cells.length>0);
  source.water.push({id:'far-water',seed,cells,halves,level,flow:[0,0]});
  source.structures.push({id:'far-bridge',kind:'bridge',start:[23,6],end:[28,6],width:1});
  const baseline=buildCtePacket(source);
  const wetGeometry=packet=>packet.collision.surfaces.filter(s=>s.kind==='water'||s.id==='far-bridge'||s.surfaceId==='far-bridge');
  assert.ok(wetGeometry(baseline).length>0);
  const {recipe,next}=createCteVolumeRegion(source,[5.5,5.5],1);
  assert.equal(next.hydrology.mode,'auto');
  const compiled=buildCtePacket(next);
  assert.equal(compiled.cte.volumeRegion.id,recipe.id);
  assert.deepEqual(wetGeometry(compiled),wetGeometry(baseline));
  assert.equal(source.terrain.materials[5*w+5],'grass');
  assert.equal(next.terrain.materials[5*w+5],'rock');
  assert.throws(()=>buildCtePacket(createCteVolumeRegion(source,[25.5,5.5],1).next),/CTE-X3 height region/);
  for(const mode of ['auto','authored']){
    const bodyOnly=structuredClone(source);
    if(mode==='authored')delete bodyOnly.hydrology;
    const before=buildCtePacket(bodyOnly);
    bodyOnly.terrainBodies=[makeTerrainBody('dry-island',[6,6,5],[1.3,1.3,1],{shape:'ellipsoid'})];
    const packet=buildCtePacket(bodyOnly),c=buildWorldCollision(packet);
    assert.ok(c.support(6,6).z>5);
    assert.deepEqual(wetGeometry(packet),wetGeometry(before));
    bodyOnly.terrainBodies=[makeTerrainBody('wet-island',[25.5,6,5],[1.3,1.3,1],{shape:'ellipsoid'})];
    assert.throws(()=>buildCtePacket(bodyOnly),/overlaps protected geometry or water/);
  }
});

function checkVolume(source,preview){
  const next=setCteVolumeRegion(source,preview.candidate);
  const count=map=>buildCtePacket(map,{}, {referenceGridForTests:true}).collision.surfaces
    .filter(s=>s.id===preview.candidate.id).reduce((n,s)=>n+s.points.length/9,0);
  assert.equal(count(source),count(next),'sign-preserving tetrahedron topology');
  const emitted=buildCtePacket(next).collision.surfaces.filter(s=>s.id===preview.candidate.id).flatMap(s=>s.points);
  assert.deepEqual(preview.after.flat(2),emitted);
}

test('X3 mixed volume smooth preserves sampled topology and shares exact preview/commit',()=>{
  const source=createCteX3MixedLab(),before=buildCtePacket(source);
  const op={...source.terrain.volumeSculpt.ops[0],tool:'smooth',center:[5.95,6,-.4],radius:1.2,depth:.25,softness:.8,allowThrough:false};
  const preview=previewCteVolumeSculpt(source,op,{},before);
  assert.ok(preview.added.length&&preview.removed.length);
  checkVolume(source,preview);
  const next=setCteVolumeRegion(source,preview.candidate),after=buildCtePacket(next),c=buildWorldCollision(after);
  assertSeam(after);
  assert.equal(c.solidAt(p(5,6,-1)),false);
  assert.equal(c.solidAt(p(3,6,-1)),true);
  assert.deepEqual(buildCtePacket(loadCteMap(serializeCteMap(next))),after);
  assert.deepEqual(previewCteVolumeRecipe(next,preview.candidate).after,preview.after);
});
test('X3 existing sculpted body joins the height region through the common field',()=>{
  const source=createCteX3MixedLab();
  source.terrainBodies[0].ops.push({...source.terrain.volumeSculpt.ops[0],center:[8,6,1.5],radius:.75,depth:.3});
  const packet=buildCtePacket(source),c=buildWorldCollision(packet);
  assertSeam(packet);
  assert.equal(c.solidAt(p(8,6,.25)),true);
  assert.equal(c.sweep(p(8,6,-.1),p(8,6,.25)),undefined,'union must have no hidden internal ground face');
  assert.ok(c.support(8,6).z>.5);
  assert.deepEqual(buildCtePacket(loadCteMap(serializeCteMap(source))),packet);
});
test('X3 optional directional profile changes real mixed geometry without breaking the seam',()=>{
  const source=createCteX3MixedLab(),before=buildCtePacket(source),body=source.terrain.volumeSculpt;
  const candidate={...body,surfaceProfile:{version:2,kind:'granite-fractured',seed:12,directionDeg:32}};
  const preview=previewCteVolumeRecipe(source,candidate,{},before);
  assert.ok(preview.added.length&&preview.removed.length);
  checkVolume(source,preview);
  const next=setCteVolumeRegion(source,candidate),packet=buildCtePacket(next);
  assertSeam(packet);
  assert.deepEqual(buildCtePacket(loadCteMap(serializeCteMap(next))),packet);
  const other=previewCteVolumeRecipe(source,{...candidate,surfaceProfile:{...candidate.surfaceProfile,directionDeg:110}}, {},before);
  assert.notDeepEqual(other.after,preview.after);
  assert.notDeepEqual(cteRevisionPayload(packet),cteRevisionPayload(before));
});
