// CTE-X6 (WORLDCRAFT Phase 1): heightmap + embedded rock + local volume region
// + water + bridges + void + non-colliding scenery in one ordinary CTE source.
// Real compiler, collision, movement and HPX only. No route graph, no layer or
// path counts: the checks are physical facts of the built geometry.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {makeTerrainBody} from '../src/cte/terrain-sculpt.mjs';
import {createCteX6Lab,x6Axis} from './fixtures/cte-x6-lab.mjs';

const terrain=f=>f.kind==='terrainBody'||f.kind==='ground';
const body={bodyHeight:1.75,bodyRadius:.24};
const packet=buildCtePacket(createCteX6Lab()),collision=buildWorldCollision(packet),movement=createCteMovement(packet,collision);
const spans=(x,y)=>collision.supportSpans(x,y,terrain);
const digest=p=>createHash('sha256').update(JSON.stringify(p)).digest('hex');
const triangles=(p,accept)=>p.collision.surfaces.filter(accept).reduce((n,s)=>n+s.points.length/9,0);

test('X6 composite source compiles strictly, deterministically, and scenery never collides',()=>{
  assert.deepEqual(packet.cte.embeddedBodyIds,['x6-arch','x6-overhang','x6-spire-a','x6-spire-b','x6-crag']);
  assert.ok(packet.cte.terrainBodyIds.includes('x6-cave')&&!packet.cte.terrainBodyIds.includes('x6-far-spire'));
  assert.equal(packet.collision.surfaces.some(s=>s.id==='x6-far-spire'),false,'scenic rock has no collision');
  assert.deepEqual(packet.cte.links.map(l=>l.id).sort(),['x6-stone-bridge','x6-wood-bridge']);
  assert.ok(triangles(packet,s=>s.kind==='water')>0&&packet.cte.voidMask.some(Boolean));
  // The same source, through JSON, is the same packet.
  assert.equal(digest(buildCtePacket(JSON.parse(JSON.stringify(createCteX6Lab())))),digest(packet));
  // Scenery adds rendered rock only.
  const plain=createCteX6Lab();
  plain.terrainBodies=plain.terrainBodies.filter(b=>!b.scenic);
  const bare=buildCtePacket(plain);
  assert.ok(packet.surfaces.bodyRock.length>bare.surfaces.bodyRock.length);
  assert.equal(digest(bare.collision),digest(packet.collision));
  // Scenery inside the playable terrain would be a wall one can walk through: refused.
  const inside=createCteX6Lab();
  Object.assign(inside.terrainBodies.find(b=>b.scenic),{domain:[[60,40,-8],[76,56,50]]}).base.center=[68,48,22];
  assert.throws(()=>buildCtePacket(inside),/scenic body must lie outside the terrain bounds/);
  // Rock lowered onto the stream no longer clears the water.
  const wet=createCteX6Lab(),arch=wet.terrainBodies.find(b=>b.id==='x6-arch');
  arch.base.center[2]=3;arch.domain=makeTerrainBody('x',arch.base.center,arch.base.half,{shape:'ellipsoid',step:arch.step}).domain;
  assert.throws(()=>buildCtePacket(wet),/clear protected ground/);
});

test('X6 the same XY carries the real floors: arch over stream, shelf, spire, crag on the cave, bridges, void',()=>{
  const ax=x6Axis(18),mid=spans(ax,18);
  assert.deepEqual(mid.map(s=>s.surfaceId),['ground','x6-arch']);
  assert.ok(mid[0].z<1.2&&mid[0].clearance>8&&mid[1].z>14.3,'stream bed under the arch, arch top above');
  // Rock buries the rim it grows out of: one free floor, not two.
  const root=spans(ax-15,18);
  assert.equal(root.length,1);
  const shelf=spans(x6Axis(36)+7,36);
  assert.ok(shelf.length===2&&shelf[1].surfaceId==='x6-overhang'&&shelf[0].clearance>2.2,JSON.stringify(shelf.map(s=>[s.surfaceId,s.z,s.clearance])));
  assert.equal(spans(x6Axis(44)-4.6,44).at(-1).surfaceId,'x6-spire-a');
  assert.equal(spans(33,31.5).at(-1).surfaceId,'x6-crag','embedded rock stands on the volume region');
  // Cave: a floor at gorge level with headroom, under the rim the player walks on.
  const chamber=spans(31,34);
  assert.ok(chamber.length===2&&Math.abs(chamber[0].z-2)<.05&&chamber[0].clearance>4&&chamber[1].z>14,JSON.stringify(chamber.map(s=>[s.z,s.clearance])));
  const skylight=spans(28.4,34);
  assert.ok(skylight.length===1&&skylight[0].z<3&&skylight[0].clearance===Infinity,'skylight shaft is open to the sky');
  assert.ok(Math.abs(movement.surfaceAt(50,24,Infinity,'x6-wood-bridge').z-14.1)<.01);
  assert.ok(Math.abs(movement.surfaceAt(50.5,8,Infinity,'x6-stone-bridge').z-2.6)<.01);
  assert.equal(collision.support(90,20),undefined,'void has no hidden floor');
  assert.equal(collision.solidAt({x:ax,y:18,z:13}),true,'inside the arch');
  assert.equal(collision.solidAt({x:ax,y:18,z:8}),false,'under the arch');
  assert.equal(collision.solidAt({x:31,y:34,z:4}),false,'inside the cave chamber');
  assert.equal(collision.solidAt({x:31,y:38.5,z:6}),true,'cave wall rock');
});

test('X6 walking crosses real ground-rock seams and never changes floor without a real surface',()=>{
  const ax=x6Axis(18),west=movement.surfaceAt(26,18),top=movement.surfaceAt(ax,18,Infinity,'x6-arch'),east=movement.surfaceAt(72,18);
  const over=movement.walk(west,east,.24,body);
  assert.ok(over.complete&&Math.abs(over.distance-46)<1e-6,'rim, arch, rim in one straight walk');
  assert.equal(movement.walk(west,top,.24,body).point.surfaceId,'x6-arch');
  // Under the arch on the gorge floor: same XY as the arch top, different floor.
  const under=movement.surfaceAt(ax-4,18,6);
  assert.ok(under&&under.z<2.2&&movement.canStand(under,.24,undefined,false,undefined,false,body));
  const topAbove=movement.surfaceAt(ax-4,18,Infinity,'x6-arch');
  assert.equal(movement.walk(under,{x:topAbove.x,y:topAbove.y,z:topAbove.z,surfaceId:'x6-arch'},.24,body).complete,false);
  // Floor to cave chamber through the mouth, staying at gorge level.
  const floor=movement.surfaceAt(x6Axis(34)-5.5,34,6),chamber=movement.surfaceAt(30,34,6);
  const entered=movement.walk(floor,chamber,.24,body);
  assert.ok(entered.complete&&Math.abs(entered.point.z-2)<.05);
  // The rim directly above the chamber is not the chamber.
  const rim=movement.surfaceAt(30,34);
  assert.ok(rim.z>14);
  assert.equal(movement.walk(rim,chamber,.24,body).complete,false);
  // A straight step off the rim into the void stops at the edge.
  const edge=movement.surfaceAt(83,20),gone=movement.walk(edge,{x:89,y:20},.24,body);
  assert.ok(!gone.complete&&gone.point.x<86.01);
});

test('X6 bounded pursuit finds the long way between floors; unguided search is unchanged',()=>{
  const ax=x6Axis(18),options={...body,maxVisited:1200,allowPartial:true};
  const cases=[
    ['arch top to gorge floor',movement.surfaceAt(ax,18,Infinity,'x6-arch'),movement.surfaceAt(x6Axis(34)-5.5,34,6)],
    ['west rim to cave chamber',movement.surfaceAt(26,30),movement.surfaceAt(30,34,6)],
    ['cave chamber to wooden bridge',movement.surfaceAt(30,34,6),movement.surfaceAt(50,24,Infinity,'x6-wood-bridge')]];
  for(const [label,from,to] of cases){
    const plain=movement.route(from,to,.24,options),diagnostics={};
    assert.ok(plain.partial&&plain.limited,label+': the straight-line estimate alone runs out of budget');
    const guided=movement.route(from,to,.24,{...options,guide:true,diagnostics});
    assert.ok(guided.points.length&&!guided.partial&&!guided.limited,label+': guided search reaches the goal');
    const end=guided.points.at(-1);
    assert.ok(Math.hypot(end.x-to.x,end.y-to.y,end.z-to.z)<.03&&end.surfaceId===to.surfaceId,label);
    assert.ok(diagnostics.visited<600,label+' visited '+diagnostics.visited);
    // Every leg of the answer is a real walk.
    let at=from;
    for(const p of guided.points){assert.ok(movement.walk(at,p,.24,body).complete,label+' leg');at=p;}
  }
  // A goal with no physical way up (spire top) yields no path, guided or not.
  const spire=movement.surfaceAt(x6Axis(44)-4.6,44),floor=movement.surfaceAt(x6Axis(34)-5.5,34,6);
  for(const guide of [false,true])assert.equal(movement.route(floor,spire,.24,{...options,guide}).points.at(-1)?.surfaceId==='x6-spire-a',false);
});

function runtime(start,createWorldCombat,createWorldBodies,sweepCapsule){
  const world=createWorldCombat(cteRuntimeMap(packet),packet),q=world.toLegacy(start,start);
  const u={id:'p-archer',cls:'archer',x:q.x,y:q.y+50,h:100,side:0,moveLeft:30000,maxHp:100,hp:100,walkSpeed:220};
  const host={b:{honroStage:1,round:1,units:[u],projectiles:[]},combat3d:world,authoredActorWorld:()=>start,
    actorShape:(_u,p)=>({x:p.x,y:p.y,low:p.z+.26,high:p.z+1.52,radius:.24}),
    sweepTerrain:(...a)=>world.collision.sweep(...a),face(){},emit(){},fx(){},hurt(unit,n){unit.hp-=n;},landUnit(unit){unit.jumping=false;}};
  const bodies=createWorldBodies(host,{passiveRank:()=>0,gearWallContact(){},gearJumpCost:(_b,_u,c)=>c,equipmentActor:()=>false},world,()=>false,sweepCapsule);
  return {u,bodies,world,host};
}

test('X6 real HPX: seam walk, jump and landing on rock, knock-off falls to the lower floor, ceilings and void',async()=>{
  const {createWorldCombat,sweepCapsule}=await import('../src/world3d-combat.mjs');
  const {createWorldBodies}=await import('../src/hpx-world.mjs');
  const make=start=>runtime(start,createWorldCombat,createWorldBodies,sweepCapsule);
  const ax=x6Axis(18);
  // Motor walk from the rim onto the arch across the seam.
  const r=make(movement.surfaceAt(28,18)),goal=movement.surfaceAt(ax,18,Infinity,'x6-arch');
  let frames=0;const started=performance.now();
  for(;frames<900;frames++){
    const at=r.bodies.get(r.u).position;
    if(Math.hypot(at.x-goal.x,at.y-goal.y)<.12)break;
    const from=r.world.toLegacy(at,r.u.hpx.ground??true),to=r.world.toLegacy(goal,goal);
    r.bodies.orderMotion(r.u,to.x-from.x,to.y-from.y,1/30,to,1.5);r.bodies.advance(1/30);
  }
  for(let i=0;i<30;i++)r.bodies.advance(1/30);
  const onArch=r.bodies.get(r.u);
  assert.equal(onArch.ground?.surfaceId,'x6-arch',JSON.stringify(onArch.position));
  assert.ok(Math.abs(onArch.position.z-goal.z)<.12);
  const msPerFrame=(performance.now()-started)/(frames+30);
  // Jump: leaves the rock and lands on the same rock.
  assert.ok(r.bodies.jump(r.u));
  let apex=onArch.position.z;
  for(let i=0;i<120;i++){r.bodies.advance(1/60);apex=Math.max(apex,r.bodies.get(r.u).position.z);}
  assert.ok(apex>goal.z+.4&&r.u.hpx.ground?.surfaceId==='x6-arch');
  // A real sideways impulse off the arch: free fall past the rock to the gorge.
  assert.ok(r.bodies.jump(r.u));
  r.bodies.impulse(r.u,{x:0,y:r.bodies.profile(r.u).mass*7,z:0},{owner:'fixture',skill:'fixture'});
  let airborne=false;
  for(let i=0;i<400;i++){r.bodies.advance(1/60);const b=r.bodies.get(r.u);if(!b.ground&&b.position.z<10)airborne=true;}
  const fallen=r.bodies.get(r.u);
  assert.ok(airborne&&fallen.position.z<3&&fallen.position.z>.5&&fallen.position.y>20,JSON.stringify(fallen.position));
  assert.ok(fallen.ground,'landed on the real lower floor');
  // Underside of the arch and the cave roof are real ceilings.
  const under=movement.surfaceAt(ax-4,18,6),u2=make(under).bodies;
  const lid=u2.sweepActor({x:under.x,y:under.y,low:under.z+.26,high:under.z+1.52,radius:.24},under,{...under,z:under.z+14});
  assert.ok(lid&&lid.normal.z<-.5,'arch underside');
  const chamber=movement.surfaceAt(30,34,6),c=make(chamber);
  assert.ok(c.bodies.get(c.u).ground&&Math.abs(c.bodies.get(c.u).position.z-2)<.05,'placed on the cave floor, not the rim above');
  const roof=c.bodies.sweepActor({x:chamber.x,y:chamber.y,low:chamber.z+.26,high:chamber.z+1.52,radius:.24},chamber,{...chamber,z:chamber.z+9});
  assert.ok(roof&&roof.normal.z<-.5&&roof.point.z<10,'cave roof');
  // Knocked off the rim into the void: no floor is invented.
  const edge=movement.surfaceAt(84,20),v=make(edge);
  assert.ok(v.bodies.jump(v.u));
  v.bodies.impulse(v.u,{x:v.bodies.profile(v.u).mass*7,y:0,z:0},{owner:'fixture',skill:'fixture'});
  let minZ=edge.z,unsupported=false;
  for(let i=0;i<150;i++){v.bodies.advance(1/60);const b=v.bodies.get(v.u);minZ=Math.min(minZ,b.position.z);if(b.position.x>86.5&&!b.ground)unsupported=true;}
  assert.ok(unsupported&&minZ<edge.z-5,JSON.stringify({unsupported,minZ}));
  console.log('X6 HPX',JSON.stringify({seamWalkFrames:frames,msPerFrame:+msPerFrame.toFixed(3),apex:+apex.toFixed(2),fallen:fallen.position,voidMinZ:+minZ.toFixed(1)}));
});

test('X6 official 06 source takes an arch, a spire and a cave beside its real stream and bridge (in memory)',async()=>{
  const read=async path=>JSON.parse(await readFile(new URL('../'+path,import.meta.url),'utf8'));
  const source=await read('editable/cte/act1-06/final.hmap.json'),catalog=await read('editable/terrain/doodads.json');
  const before=digest(source),[ox,oy]=source.grid.origin,W=source.grid.width;
  // Gorge at grid row 28: rims at x 70 and 90. Crown just above the rim, roots buried in it.
  const arch={...makeTerrainBody('o6-arch',[80+ox,28+oy,10.5-.76*2.2+.3],[10/.62,2.6,2.2],{shape:'ellipsoid',step:.8}),embed:true};
  const spire={...makeTerrainBody('o6-spire',[63+ox,36+oy,18.2],[2.2,1.9,8],{shape:'island',step:.6}),embed:true};
  spire.base={...spire.base,seed:611,variation:.75,features:[],artVersion:2};
  const brush=(center,radius,depth)=>({tool:'push',center,direction:[-1,0,0],normal:[1,0,0],radius,depth,shape:'square',
    softness:0,randomness:0,seed:611,variationMeters:2,allowThrough:true});
  const cave={version:1,id:'o6-cave',cells:[58,43,71,53],step:.5,layers:[28,26],bodyIds:[],
    ops:[brush([52.8,32,8.2726],1.7,6),brush([48,32,8.9726],2.4,3.5)]};
  // What production does where rock goes in: the site becomes rock and loses its shrubs.
  const materials=source.terrain.materials.slice();
  for(let y=cave.cells[1]-1;y<=cave.cells[3]+1;y++)for(let x=cave.cells[0]-1;x<=cave.cells[2]+1;x++)materials[y*W+x]='rock';
  const covered=e=>[arch,spire].some(b=>Math.abs(e.x-b.base.center[0])<=b.base.half[0]+1.5&&Math.abs(e.y-b.base.center[1])<=b.base.half[1]+1.5)||
    e.x-ox>=cave.cells[0]-2.5&&e.x-ox<=cave.cells[2]+2.5&&e.y-oy>=cave.cells[1]-2.5&&e.y-oy<=cave.cells[3]+2.5;
  const next={...source,entities:source.entities.filter(e=>!(String(e.id).startsWith('draft-veg')&&covered(e))),
    terrain:{...source.terrain,materials,volumeSculpt:cave},terrainBodies:[arch,spire]};
  const p=buildCtePacket(next,catalog),c=buildWorldCollision(p),m=createCteMovement(p,c);
  assert.equal(digest(source),before,'the official source object is not modified');
  assert.deepEqual(p.cte.embeddedBodyIds,['o6-arch','o6-spire']);
  assert.ok(p.cte.links.some(l=>l.id==='lower-stone-bridge')&&triangles(p,s=>s.kind==='water')>0,'06 stream and stone bridge are still there');
  const over=c.supportSpans(83+ox,28+oy,terrain);
  assert.ok(over.length===2&&over[1].surfaceId==='o6-arch'&&over[0].clearance>6,JSON.stringify(over.map(s=>[s.surfaceId,s.z,s.clearance])));
  const inside=c.supportSpans(48,32,terrain);
  assert.ok(inside.length===2&&inside[0].clearance>3&&inside[1].z-inside[0].z>5,'cave floor under the 06 rim');
  const west=m.surfaceAt(66+ox,28+oy),east=m.surfaceAt(94+ox,28+oy),diagnostics={};
  const route=m.route(west,east,.24,{...body,maxVisited:1200,allowPartial:true,guide:true,diagnostics});
  assert.ok(route.points.length&&!route.partial&&route.points.some(q=>q.surfaceId==='o6-arch'),'the arch is a real crossing of the 06 gorge');
  console.log('X6 on 06',JSON.stringify({triangles:triangles(p,()=>true),bodyTriangles:triangles(p,s=>s.kind==='terrainBody'),routePoints:route.points.length,cost:+route.cost.toFixed(1),visited:diagnostics.visited}));
});
